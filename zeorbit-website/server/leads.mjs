#!/usr/bin/env node
/**
 * Private lead-management API for ZeOrbit staff.
 * Not mounted on public marketing routes. Requires LEADS_ADMIN_PASSWORD.
 */
import { createServer } from 'node:http'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.LEADS_PORT || 5181)
const PASSWORD = (process.env.LEADS_ADMIN_PASSWORD || '').trim()
const SECRET = (process.env.LEADS_SESSION_SECRET || '').trim() || randomBytes(24).toString('hex')
const DATA_DIR = join(__dirname, 'data')
mkdirSync(DATA_DIR, { recursive: true })

const db = new DatabaseSync(join(DATA_DIR, 'leads.sqlite'))
db.exec(`
  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform_name TEXT NOT NULL,
    source_url TEXT,
    lead_name TEXT NOT NULL,
    company_name TEXT,
    email TEXT,
    phone TEXT,
    service_interest TEXT,
    lead_source TEXT,
    inquiry_details TEXT,
    status TEXT NOT NULL DEFAULT 'New',
    follow_up_date TEXT,
    internal_notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`)

const STATUSES = new Set([
  'New',
  'Contacted',
  'Interested',
  'Proposal Sent',
  'Converted',
  'Not Interested',
])

function json(res, status, body, extra = {}) {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extra,
  })
  res.end(payload)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function sign(value) {
  return createHmac('sha256', SECRET).update(value).digest('hex')
}

function makeToken() {
  const nonce = randomBytes(16).toString('hex')
  return `${nonce}.${sign(nonce)}`
}

function validToken(token) {
  if (!token || !token.includes('.')) return false
  const [nonce, mac] = token.split('.')
  const expected = sign(nonce)
  try {
    return timingSafeEqual(Buffer.from(mac), Buffer.from(expected))
  } catch {
    return false
  }
}

function cookieToken(req) {
  const header = req.headers.cookie || ''
  const match = header.match(/(?:^|;\s*)zo_leads=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : ''
}

function authorized(req) {
  return validToken(cookieToken(req))
}

function csvEscape(value) {
  const text = String(value ?? '')
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`)
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || 'http://127.0.0.1:5180')
  res.setHeader('Access-Control-Allow-Credentials', 'true')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS')
  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  try {
    if (url.pathname === '/health') {
      json(res, 200, { ok: true, authConfigured: Boolean(PASSWORD) })
      return
    }

    if (url.pathname === '/login' && req.method === 'POST') {
      if (!PASSWORD) {
        json(res, 503, { detail: 'LEADS_ADMIN_PASSWORD is not set' })
        return
      }
      const body = await readBody(req)
      const given = String(body.password || '')
      const a = Buffer.from(given)
      const b = Buffer.from(PASSWORD)
      const ok = a.length === b.length && timingSafeEqual(a, b)
      if (!ok) {
        json(res, 401, { detail: 'Invalid credentials' })
        return
      }
      const token = makeToken()
      json(res, 200, { ok: true }, {
        'Set-Cookie': `zo_leads=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800`,
      })
      return
    }

    if (url.pathname === '/logout' && req.method === 'POST') {
      json(res, 200, { ok: true }, {
        'Set-Cookie': 'zo_leads=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
      })
      return
    }

    if (!authorized(req)) {
      json(res, 401, { detail: 'Unauthorized' })
      return
    }

    if (url.pathname === '/leads' && req.method === 'GET') {
      const q = (url.searchParams.get('q') || '').trim().toLowerCase()
      const platform = (url.searchParams.get('platform') || '').trim()
      const status = (url.searchParams.get('status') || '').trim()
      let rows = db.prepare('SELECT * FROM leads ORDER BY datetime(updated_at) DESC').all()
      if (platform) rows = rows.filter((row) => row.platform_name === platform)
      if (status) rows = rows.filter((row) => row.status === status)
      if (q) {
        rows = rows.filter((row) =>
          [row.lead_name, row.company_name, row.email, row.phone, row.inquiry_details, row.platform_name]
            .join(' ')
            .toLowerCase()
            .includes(q),
        )
      }
      json(res, 200, { items: rows })
      return
    }

    if (url.pathname === '/leads' && req.method === 'POST') {
      const body = await readBody(req)
      const now = new Date().toISOString()
      const status = STATUSES.has(body.status) ? body.status : 'New'
      if (!String(body.platform_name || '').trim() || !String(body.lead_name || '').trim()) {
        json(res, 400, { detail: 'Platform name and lead name are required' })
        return
      }
      const result = db
        .prepare(
          `INSERT INTO leads (
            platform_name, source_url, lead_name, company_name, email, phone,
            service_interest, lead_source, inquiry_details, status, follow_up_date,
            internal_notes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          String(body.platform_name).trim(),
          String(body.source_url || '').trim(),
          String(body.lead_name).trim(),
          String(body.company_name || '').trim(),
          String(body.email || '').trim(),
          String(body.phone || '').trim(),
          String(body.service_interest || '').trim(),
          String(body.lead_source || '').trim(),
          String(body.inquiry_details || '').trim(),
          status,
          String(body.follow_up_date || '').trim(),
          String(body.internal_notes || '').trim(),
          now,
          now,
        )
      const row = db.prepare('SELECT * FROM leads WHERE id = ?').get(result.lastInsertRowid)
      json(res, 201, row)
      return
    }

    const patch = url.pathname.match(/^\/leads\/(\d+)$/)
    if (patch && req.method === 'PATCH') {
      const id = Number(patch[1])
      const existing = db.prepare('SELECT * FROM leads WHERE id = ?').get(id)
      if (!existing) {
        json(res, 404, { detail: 'Not found' })
        return
      }
      const body = await readBody(req)
      const next = {
        ...existing,
        ...body,
        status: STATUSES.has(body.status) ? body.status : existing.status,
        updated_at: new Date().toISOString(),
      }
      db.prepare(
        `UPDATE leads SET
          platform_name=?, source_url=?, lead_name=?, company_name=?, email=?, phone=?,
          service_interest=?, lead_source=?, inquiry_details=?, status=?, follow_up_date=?,
          internal_notes=?, updated_at=?
        WHERE id=?`,
      ).run(
        next.platform_name,
        next.source_url,
        next.lead_name,
        next.company_name,
        next.email,
        next.phone,
        next.service_interest,
        next.lead_source,
        next.inquiry_details,
        next.status,
        next.follow_up_date,
        next.internal_notes,
        next.updated_at,
        id,
      )
      json(res, 200, db.prepare('SELECT * FROM leads WHERE id = ?').get(id))
      return
    }

    if (url.pathname === '/export.csv' && req.method === 'GET') {
      const rows = db.prepare('SELECT * FROM leads ORDER BY id DESC').all()
      const headers = [
        'id',
        'platform_name',
        'source_url',
        'lead_name',
        'company_name',
        'email',
        'phone',
        'service_interest',
        'lead_source',
        'inquiry_details',
        'status',
        'follow_up_date',
        'internal_notes',
        'created_at',
        'updated_at',
      ]
      const csv = [headers.join(',')]
        .concat(rows.map((row) => headers.map((key) => csvEscape(row[key])).join(',')))
        .join('\n')
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="zeorbit-leads.csv"',
        'Cache-Control': 'no-store',
      })
      res.end(csv)
      return
    }

    json(res, 404, { detail: 'Not found' })
  } catch (err) {
    json(res, 500, { detail: String(err?.message || err).slice(0, 200) })
  }
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`ZeOrbit leads API on http://127.0.0.1:${PORT}`)
  if (!PASSWORD) console.log('LEADS_ADMIN_PASSWORD is not set — login is disabled')
})
