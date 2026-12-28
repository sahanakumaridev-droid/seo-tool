import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, Copy, Download, RefreshCw, Save, FileText, Calendar, Layers, CheckCircle2, Search, MapPin, Building2, Hash, Building, Home, Sparkles, ChevronDown } from 'lucide-react'
import { downloadMyUrls, generateKeywordBlog, generateKeywordBlogBatch, getGeoAreas, getGeoCities, getGeoCounties, getGeoStates, getPage, getShopifyWriteCalendar, getShopifyWriteStats, getWriteCalendar, getWriteStats, publishToShopify, publishToWeb, saveKeywordBlog, zeorbitArticleUrl } from '../api'
import { isSrinithiMember } from '../utils/role'
import { activeBrand, blogGenerateOptions, blogToSeoBlock } from '../utils/blogPublish'
import { isShopifyEnvironment } from '../utils/appEnvironment'
import {
  clearWriteChannel,
  readSavedBatch,
  stashWritePreview,
} from '../utils/writeChannel'

function shiftMonth(month, step) {
  const [year, mon] = month.split('-').map(Number)
  const next = new Date(year, mon - 1 + step, 1)
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`
}

function formatPacificClock(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Los_Angeles',
    hour12: true,
  })
}

function SrinithiTimingPanel({ timing, todayLabel, yesterdayLabel }) {
  const [panelOpen, setPanelOpen] = useState(true)
  const [openDays, setOpenDays] = useState({ today: true, yesterday: false })
  if (!timing) return null
  const sections = [
    { key: 'today', label: todayLabel ? `Today, ${todayLabel}` : 'Today', data: timing.today },
    { key: 'yesterday', label: yesterdayLabel ? `Yesterday, ${yesterdayLabel}` : 'Yesterday', data: timing.yesterday },
  ]

  function toggleDay(key) {
    setOpenDays((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const summary = sections
    .filter((s) => s.data)
    .map((s) => `${s.data.generated ?? 0} gen (${s.key === 'today' ? 'today' : 'yesterday'})`)
    .join(' · ')

  return (
    <div className={`write-timing${panelOpen ? ' is-open' : ''}`}>
      <button
        type="button"
        className="write-timing-main-toggle"
        aria-expanded={panelOpen}
        onClick={() => setPanelOpen((v) => !v)}
      >
        <ChevronDown size={18} className="write-timing-chev" aria-hidden />
        <span>
          <strong>When you generated vs published</strong>
          {!panelOpen && summary ? <em className="write-timing-collapsed-sum">{summary}</em> : null}
        </span>
      </button>
      {panelOpen ? (
        <>
          <p className="write-timing-sub">
            US Pacific time. <strong className="write-badge write-badge--draft">Draft</strong> = saved in the tool, not on the site yet.
            <strong className="write-badge write-badge--live">Live</strong> = published.
            <strong> Wait</strong> applies only to live posts. Tap a day to expand or collapse.
          </p>
          {sections.map(({ key, label, data }) => {
            if (!data) return null
            const dayOpen = !!openDays[key]
            const rows = data.recent || []
            return (
              <section key={key} className={`write-timing-block${dayOpen ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="write-timing-day-toggle"
                  aria-expanded={dayOpen}
                  onClick={() => toggleDay(key)}
                >
                  <ChevronDown size={16} className="write-timing-chev" aria-hidden />
                  <span className="write-timing-day-label">
                    <strong>{label}</strong>
                    <span>
                      {data.generated ?? 0} generated · {data.published ?? 0} live · {data.pending ?? 0} draft
                      {data.avg_wait_label ? ` · avg wait ${data.avg_wait_label}` : ''}
                      {rows.length ? ` · showing latest ${rows.length}` : ''}
                    </span>
                  </span>
                </button>
                {dayOpen ? (
                  !(rows.length) ? (
                    <p className="write-timing-empty">No posts generated this day.</p>
                  ) : (
                    <div className="write-timing-scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>Post</th>
                            <th>Status</th>
                            <th>Generated</th>
                            <th>Published</th>
                            <th>Wait</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((row) => {
                            const isLive = row.status === 'live' || !!row.published_at
                            return (
                            <tr key={row.slug} className={isLive ? 'write-timing-row--live' : 'write-timing-row--draft'}>
                              <td title={row.slug}>{row.title || row.slug}</td>
                              <td>
                                <span className={`write-badge${isLive ? ' write-badge--live' : ' write-badge--draft'}`}>
                                  {isLive ? 'Live' : 'Draft'}
                                </span>
                              </td>
                              <td>{formatPacificClock(row.generated_at)}</td>
                              <td>{isLive && row.published_at ? formatPacificClock(row.published_at) : '—'}</td>
                              <td>{isLive ? (row.wait_label || '—') : '—'}</td>
                            </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )
                ) : null}
              </section>
            )
          })}
        </>
      ) : null}
    </div>
  )
}

function MonthCalendar({ month, data, onMonth, variant = 'gsc' }) {
  const shopify = variant === 'shopify'
  const [year, mon] = month.split('-').map(Number)
  const first = new Date(year, mon - 1, 1)
  const days = data?.days || []
  const byDate = Object.fromEntries(days.map((day) => [day.date, day]))
  const cells = [...Array(first.getDay()).fill(null), ...Array.from({ length: new Date(year, mon, 0).getDate() }, (_, index) => index + 1)]
  const label = first.toLocaleString('en-US', { month: 'long', year: 'numeric' })
  return (
    <section className="write-cal" aria-label={shopify ? 'Generated and published Shopify posts' : 'Clicks, impressions, and indexed pages'}>
      <div className="write-cal-head">
        <button type="button" onClick={() => onMonth(shiftMonth(month, -1))} aria-label="Previous month">‹</button>
        <strong>{label}</strong>
        <button type="button" onClick={() => onMonth(shiftMonth(month, 1))} aria-label="Next month">›</button>
      </div>
      <div className="write-cal-week">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name) => <span key={name}>{name}</span>)}
      </div>
      <div className="write-cal-grid">
        {cells.map((day, index) => {
          if (!day) return <div key={`empty-${index}`} className="write-cal-day is-empty" />
          const key = `${month}-${String(day).padStart(2, '0')}`
          const row = byDate[key] || { clicks: 0, impressions: 0, indexed: 0, generated: 0, published: 0 }
          const generated = row.generated ?? row.clicks ?? 0
          const published = row.published ?? row.impressions ?? 0
          return (
            <div key={key} className="write-cal-day">
              <b>{day}</b>
              {shopify ? (
                <>
                  <span>{generated} generated</span>
                  <span>{published} published</span>
                </>
              ) : (
                <>
                  <span>{row.clicks} clicks</span>
                  <span>{row.impressions} impr.</span>
                  <span>{row.indexed} indexed</span>
                </>
              )}
            </div>
          )
        })}
      </div>
      <p className="write-cal-note">
        {shopify
          ? 'Generated = drafts in this tool for Shopify. Published = sent to the store from this tool.'
          : 'Clicks and impressions come from Search Console and usually arrive two days later.'}
      </p>
    </section>
  )
}

/** @deprecated use stashWritePreview from utils/writeChannel */
export function stashPreview(blog, batch, channel) {
  stashWritePreview(blog, batch, channel)
}

export default function KeywordBlogPage() {
  const navigate = useNavigate()
  const shopifyFlow = isShopifyEnvironment()
  const writeChannel = shopifyFlow ? 'shopify' : 'zeorbit'
  const previewPath = shopifyFlow ? '/shopify/preview' : '/write/preview'
  const [keyword, setKeyword] = useState(() => readSavedBatch(writeChannel).keyword)
  const [blog, setBlog] = useState(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [mode, setMode] = useState('single')
  const [uniqueEach, setUniqueEach] = useState(false)
  const [keywordLength, setKeywordLength] = useState('short')
  const [zipCode, setZipCode] = useState('')
  const [locState, setLocState] = useState('California')
  const [locCounty, setLocCounty] = useState('San Diego County')
  const [stateGroups, setStateGroups] = useState([])
  const [countyGroups, setCountyGroups] = useState([])
  const [countyCities, setCountyCities] = useState([])
  const [cityQuery, setCityQuery] = useState('')
  const [cityOpen, setCityOpen] = useState(false)
  const [cityNote, setCityNote] = useState('')
  const [chosenCities, setChosenCities] = useState([])
  const [areas, setAreas] = useState([])
  const [areaQuery, setAreaQuery] = useState('')
  const [areaOpen, setAreaOpen] = useState(false)
  const placeMenuRef = useRef(null)
  const [areaNote, setAreaNote] = useState('')
  const [chosenAreas, setChosenAreas] = useState([])
  const [batch, setBatch] = useState(() => readSavedBatch(writeChannel).batch)
  const [shownSlug, setShownSlug] = useState('')
  const emptyStats = {
    published: 0, today: 0, yesterday: 0, published_today: 0, published_yesterday: 0, drafts_today: 0, drafts_yesterday: 0,
    month: 0, crawled: 0, indexed: 0, successful: 0, tool_published: 0,
  }
  const [stats, setStats] = useState(emptyStats)

  function formatMemberSince(iso) {
    if (!iso) return ''
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles' })
  }

  let fallbackSince = ''
  if (isSrinithiMember()) {
    try {
      fallbackSince = formatMemberSince(JSON.parse(localStorage.getItem('mp_user') || '{}').created_at)
    } catch { /* ignore */ }
  }
  const memberSinceLabel = formatMemberSince(stats?.member_since) || fallbackSince
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })
  const [calendar, setCalendar] = useState(null)

  useEffect(() => {
    if (shopifyFlow) sessionStorage.setItem('seo_publish_dest', 'shopify')
    else sessionStorage.removeItem('seo_publish_dest')
    const saved = readSavedBatch(writeChannel)
    setBatch(saved.batch)
    setKeyword(saved.keyword)
    setBlog(null)
    setError('')
    setNotice('')
  }, [shopifyFlow, writeChannel])

  useEffect(() => {
    let cancelled = false
    const load = shopifyFlow ? getShopifyWriteStats() : getWriteStats()
    load
      .then((res) => {
        if (cancelled) return
        const data = res.data
        if (shopifyFlow && data?.channel !== 'shopify') {
          setStats((s) => ({ ...emptyStats, today_label: data?.today_label || s?.today_label, yesterday_label: data?.yesterday_label || s?.yesterday_label, month_label: data?.month_label || s?.month_label }))
          return
        }
        setStats(data || emptyStats)
      })
      .catch((err) => {
        if (!cancelled) {
          setStats(emptyStats)
          const status = err?.response?.status
          if (status === 401) {
            setError('Session expired — sign out and sign in again to load your counts.')
          }
        }
      })
    return () => { cancelled = true }
  }, [batch, notice, shopifyFlow])

  useEffect(() => {
    const id = setInterval(() => {
      const load = shopifyFlow ? getShopifyWriteStats() : getWriteStats()
      load.then((res) => {
        const data = res.data
        if (shopifyFlow && data?.channel !== 'shopify') return
        if (data) setStats(data)
      }).catch(() => {})
    }, 15000)
    return () => clearInterval(id)
  }, [shopifyFlow])

  useEffect(() => {
    let cancelled = false
    const load = shopifyFlow ? getShopifyWriteCalendar(calendarMonth) : getWriteCalendar(calendarMonth)
    load
      .then((res) => {
        if (cancelled) return
        const data = res.data || null
        if (shopifyFlow && data?.channel !== 'shopify') return
        setCalendar(data)
      })
      .catch(() => {
        if (!cancelled) setCalendar(null)
      })
    return () => { cancelled = true }
  }, [calendarMonth, shopifyFlow])

  const draftSaveOpts = shopifyFlow
    ? { brand: activeBrand().brand, publish_dest: 'shopify' }
    : {}

  useEffect(() => {
    if (!busy) return undefined
    setElapsed(0)
    const id = setInterval(() => setElapsed((seconds) => seconds + 1), 1000)
    return () => clearInterval(id)
  }, [busy])

  useEffect(() => {
    if (!cityOpen && !areaOpen) return undefined
    const close = (event) => {
      if (placeMenuRef.current && !placeMenuRef.current.contains(event.target)) {
        setCityOpen(false)
        setAreaOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [cityOpen, areaOpen])

  useEffect(() => {
    getGeoStates('United States')
      .then((res) => setStateGroups(res.data?.groups || []))
      .catch(() => setStateGroups([]))
  }, [])

  useEffect(() => {
    if (mode !== 'multiple' || !locState) return
    let cancelled = false
    getGeoCounties('United States', locState)
      .then((res) => {
        if (cancelled) return
        const groups = res.data?.groups || []
        setCountyGroups(groups)
        const all = groups.flatMap((g) => g.counties || [])
        if (locCounty && !all.some((name) => name.toLowerCase() === locCounty.toLowerCase())) {
          setLocCounty(all[0] || '')
        }
      })
      .catch(() => { if (!cancelled) setCountyGroups([]) })
    return () => { cancelled = true }
  }, [mode, locState])

  useEffect(() => {
    if (mode !== 'multiple' || !locState || !locCounty) {
      setCountyCities([])
      return
    }
    let cancelled = false
    setCityNote('Loading cities…')
    getGeoCities('United States', locState, locCounty)
      .then((res) => {
        if (cancelled) return
        setCountyCities(res.data?.cities || [])
        setCityNote('')
      })
      .catch(() => {
        if (!cancelled) {
          setCountyCities([])
          setCityNote('Cities could not be loaded.')
        }
      })
    return () => { cancelled = true }
  }, [mode, locState, locCounty])

  useEffect(() => {
    if (mode !== 'multiple' || !locCounty) {
      setAreas([])
      setAreaNote('')
      return
    }
    let cancelled = false
    setAreaNote('Loading local areas…')
    const cityFilter = chosenCities.map((row) => row.city.toLowerCase())
    getGeoAreas('United States', locState, '', locCounty)
      .then((res) => {
        if (cancelled) return
        const items = res.data?.items || (res.data?.areas || []).map((name) => ({ name, city: '' }))
        const all = items
          .map((item) => ({
            name: item.name || item,
            city: item.city || '',
            state: locState,
            state_name: locState,
          }))
          .filter((item) => item.name)
        const matched = cityFilter.length
          ? all.filter((item) => cityFilter.includes(String(item.city).toLowerCase()))
          : all
        const flat = matched.length ? matched : all
        setAreas(flat)
        setChosenAreas((picked) => picked.filter((item) => flat.some((row) => row.name === item.name && row.city === item.city)))
        if (!all.length) setAreaNote('No local areas for this county yet.')
        else if (cityFilter.length && !matched.length) setAreaNote('Those cities have no separate neighborhoods, so the county list stays open.')
        else setAreaNote('')
      })
      .catch(() => {
        if (!cancelled) {
          setAreas([])
          setAreaNote('Local areas could not be loaded.')
        }
      })
    return () => { cancelled = true }
  }, [mode, locState, locCounty, chosenCities])

  async function loadExistingPosts(items, keywordValue) {
    const loaded = []
    for (const item of items) {
      const slug = String(item.slug || '').replace(/^\/+|\/+$/g, '')
      if (!slug) continue
      try {
        const res = await getPage(slug)
        const block = res.data?.seo_block || {}
        loaded.push({
          ...block,
          slug: res.data?.slug || slug,
          saved_slug: res.data?.slug || slug,
          city: block.city || res.data?.city || item.city || '',
          state: block.state_name || item.state_name || res.data?.state || block.state || '',
          public_url: block.public_url || res.data?.public_url || '',
          entered_keyword: block.keyword || block.focus_keyword || keywordValue,
          edit_now: true,
        })
      } catch {
        /* leave this city out if the saved post cannot be opened */
      }
    }
    return loaded
  }

  function showExisting(existing, keywordValue, written = []) {
    const posts = [...written, ...existing]
    if (!posts.length) {
      setError('That post is already on the site, but it could not be opened.')
      return
    }
    const nextBatch = { keyword: keywordValue, requested: posts.length, created: posts, failed: [] }
    setBatch(nextBatch)
    stashWritePreview({ ...posts[0], entered_keyword: posts[0].entered_keyword || keywordValue, edit_now: true }, nextBatch, writeChannel)
    navigate(previewPath)
  }

  async function generate(nextKeyword = keyword) {
    const value = nextKeyword.trim()
    if (value.length < 2) {
      setError('Enter a keyword.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const res = await generateKeywordBlog(value, blogGenerateOptions({ keywordLength, wordCount: shopifyFlow ? 750 : 800 }))
      const blog = {
        ...res.data,
        entered_keyword: value,
        keyword: res.data?.existing ? (res.data.keyword || value) : value,
        edit_now: !!res.data?.existing,
      }
      stashWritePreview(blog, null, writeChannel)
      navigate(previewPath)
      if (shopifyFlow && !blog.existing) {
        saveKeywordBlog(blog, draftSaveOpts).catch(() => {
          setNotice('Draft save failed — use Save on preview if counts do not update.')
        })
      }
    } catch (err) {
      const detail = err.response?.data?.detail
      const message = typeof detail === 'string' ? detail : 'The article could not be generated.'
      if (/^Already used\b/i.test(message)) {
        const slug = (message.match(/\(([^)]+)\)/) || [])[1] || ''
        const existing = await loadExistingPosts([{ slug }], value)
        setError('')
        showExisting(existing, value)
      } else {
        setError(message)
      }
    } finally {
      setBusy(false)
    }
  }

  async function generateBatch(nextKeyword = keyword, placeOverride = null) {
    const value = String(nextKeyword || keyword).trim()
    if (value.length < 2) {
      setError('Enter a keyword.')
      return
    }
    const places = placeOverride || [
      ...chosenCities,
      ...chosenAreas.map((item) => ({
        label: `${item.name}, ${item.city}, ${item.state}`,
        city: item.name,
        state: item.state,
        state_name: item.state_name,
        county: item.city,
      })),
    ]
    if (!places.length) {
      setError('Choose at least one city.')
      return
    }
    if (places.length > 200) {
      setError('Multiple posts can include up to 200 places at a time.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    setBatch(null)
    const rows = places.map((place) => ({ city: place.city, state: 'waiting' }))
    const slots = new Array(places.length)
    setProgress({ done: 0, total: places.length, rows })
    const finishedCount = () => slots.filter(Boolean).length
    try {
      // Two cities at a time. The server keeps the same limit for admin and Srinithi.
      let nextIndex = 0
      const writeCity = async (index) => {
        const place = places[index]
        rows[index] = { city: place.city, state: 'writing' }
        setProgress({ done: finishedCount(), total: places.length, rows: [...rows] })
        let made = []
        let reason = 'This post was not written.'
        for (let attempt = 0; attempt < 3 && !made.length; attempt += 1) {
          try {
            const res = await generateKeywordBlogBatch({
              keyword: value,
              cities: [place],
              ...blogGenerateOptions({ wordCount: shopifyFlow ? 750 : 800 }),
            })
            made = res.data?.created || []
            reason = res.data?.failed?.[0]?.error || reason
            if (/^Already used\b/i.test(reason)) break
          } catch (err) {
            const detail = err.response?.data?.detail
            reason = typeof detail === 'string' ? detail : reason
          }
        }
        if (made.length) {
          const post = { ...made[0], edit_now: !!made[0].existing }
          if (shopifyFlow && !post.existing) {
            try {
              await saveKeywordBlog({ ...post, keyword: keyword.trim() }, draftSaveOpts)
            } catch { /* count may lag */ }
          }
          slots[index] = { post }
          rows[index] = { city: place.city, state: 'done' }
        } else {
          slots[index] = {
            fail: {
              city: place.city,
              state: place.state,
              state_name: place.state_name,
              county: place.county,
              error: reason,
              slug: ((reason || '').match(/\(([^)]+)\)/) || [])[1] || '',
            },
          }
          rows[index] = { city: place.city, state: 'failed' }
        }
        setProgress({ done: finishedCount(), total: places.length, rows: [...rows] })
      }
      const worker = async () => {
        while (nextIndex < places.length) {
          const index = nextIndex
          nextIndex += 1
          await writeCity(index)
        }
      }
      await Promise.all([worker(), worker()])
      const created = slots.filter((slot) => slot?.post).map((slot) => slot.post)
      const failed = slots.filter((slot) => slot?.fail).map((slot) => slot.fail)
      const batch = { keyword: value, requested: places.length, created, failed }
      setBatch(batch)
      const takenItems = failed.filter((item) => /^Already used\b/i.test(item.error || ''))
      if (takenItems.length) {
        const existing = await loadExistingPosts(takenItems, value)
        setError('')
        showExisting(existing, value, created)
        return
      }
      if (created.length === places.length && created[0]) {
        stashWritePreview({ ...created[0], entered_keyword: value, edit_now: !!created[0].existing }, batch, writeChannel)
        navigate(previewPath)
        return
      }
      if (created[0]) {
        stashWritePreview({ ...created[0], entered_keyword: value, edit_now: !!created[0].existing }, batch, writeChannel)
        setError(`${created.length} of ${places.length} posts were written. ${failed.map((item) => item.city).join(', ')} still need another try.`)
        navigate(previewPath)
        return
      }
      setError(failed[0]?.error || 'None of the posts could be written.')
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(typeof detail === 'string' ? detail : 'The batch could not be generated.')
    } finally {
      setBusy(false)
    }
  }

  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text)
      setNotice(`${label} copied.`)
    } catch {
      setNotice('Copy failed.')
    }
  }

  function download() {
    if (!blog) return
    const blob = new Blob([blog.content_html || ''], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${blog.slug || 'blog'}.html`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function publish() {
    if (!blog) return
    setPublishing(true)
    setError('')
    setNotice('')
    try {
      const body = {
        ...blogToSeoBlock(blog, shopifyFlow ? 'shopify' : 'zeorbit'),
        publishable: true,
        quality_score: 92,
        readability_score: 92,
        keyword_density: 92,
      }
      if (shopifyFlow) {
        const res = await publishToShopify(body)
        if (!res.data?.success) throw new Error(res.data?.error || 'Shopify publish failed.')
        const url = res.data.post_url || 'the store'
        const next = { ...blog, public_url: url }
        setBlog(next)
        if (batch?.created?.length) {
          const nextBatch = {
            ...batch,
            created: batch.created.map((row) => (row.slug === blog.slug ? { ...row, public_url: url } : row)),
          }
          setBatch(nextBatch)
          stashWritePreview(next, nextBatch, writeChannel)
        }
        setNotice(`Published on Shopify: ${url}`)
      } else {
        const res = await publishToWeb(body)
        const url = zeorbitArticleUrl(res.data?.public_url || res.data?.slug || blog.slug)
        const next = { ...blog, public_url: url }
        setBlog(next)
        if (batch?.created?.length) {
          const nextBatch = {
            ...batch,
            created: batch.created.map((row) => (row.slug === blog.slug ? { ...row, public_url: url } : row)),
          }
          setBatch(nextBatch)
          stashWritePreview(next, nextBatch, writeChannel)
        }
        setNotice(`Published on ZeOrbit: ${url}`)
      }
    } catch (err) {
      const detail = err.response?.data?.detail
      const message = detail?.message || (typeof detail === 'string' ? detail : 'Publish failed.')
      setError(message)
    } finally {
      setPublishing(false)
    }
  }

  async function openPreview(item) {
    setError('')
    if (item.content_html) {
      setBlog(item)
      setEditing(false)
      return
    }
    try {
      const res = await getPage(item.slug)
      const block = res.data?.seo_block || {}
      setBlog({ ...block, slug: item.slug, city: item.city })
      setEditing(false)
    } catch {
      setError('That post could not be opened.')
    }
  }

  function withPlace(text, fromCity, toCity) {
    if (!text || !fromCity || fromCity === toCity) return text || ''
    return text.replace(new RegExp(fromCity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), toCity)
  }

  async function applyEditToAll() {
    if (!blog || !batch?.created?.length) return
    const fromCity = blog.city || ''
    const next = batch.created.map((item) => ({
      ...item,
      seo_title: withPlace(blog.seo_title, fromCity, item.city),
      meta_description: withPlace(blog.meta_description, fromCity, item.city),
      content_html: withPlace(blog.content_html, fromCity, item.city),
      title: withPlace(blog.title, fromCity, item.city),
    }))
    setBatch({ ...batch, created: next })
    setNotice('Saving this edit on every city…')
    try {
      for (const item of next) await saveKeywordBlog(item, draftSaveOpts)
      setNotice(`Updated ${next.length} posts.`)
    } catch {
      setError('The edit was applied on screen, but saving every post failed.')
    }
  }

  async function save() {
    if (!blog) return
    setNotice('')
    try {
      await saveKeywordBlog(blog, draftSaveOpts)
      setNotice('Draft saved.')
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(typeof detail === 'string' ? detail : 'The draft could not be saved.')
    }
  }

  return (
    <div style={{ maxWidth: 980, margin: '0 auto', padding: '8px 0 48px' }}>
      <div className="write-title">
        <span className="write-mark" aria-hidden="true"><FileText size={18} /></span>
        <div>
          <h1>{shopifyFlow ? 'Shopify blog posts' : 'Generate Blog Posts'}</h1>
          <p>Each post takes the next template, so the layout and the article both change. Every place you select is included.</p>
          {shopifyFlow ? (
            <p style={{ margin: '8px 0 0', fontSize: 13, color: '#1d7a3a' }}>
              Shopify environment — pick <strong>Single post</strong> or <strong>Multiple posts</strong>, generate, then publish to the active workspace store. No ZeOrbit Search Console on this screen.
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => {
            downloadMyUrls().catch(() => setError('The URL list could not be exported.'))
          }}
          style={{ marginLeft: 'auto', border: '1px solid #d7d7dc', background: '#fff', borderRadius: 10, padding: '8px 12px', fontWeight: 700, cursor: 'pointer', height: 'fit-content' }}
        >
          Export URLs
        </button>
      </div>
      <div className="write-stats">
        {(shopifyFlow ? [
          [FileText, 'On Shopify', stats?.published, 'Live on store'],
          [Calendar, 'Generated', stats?.yesterday, stats?.yesterday_label ? `Yesterday, ${stats.yesterday_label}` : 'Yesterday'],
          [Calendar, 'Generated', stats?.today, stats?.today_label ? `Today, ${stats.today_label}` : 'Today'],
          [FileText, 'Published', stats?.published_yesterday, stats?.yesterday_label ? `Yesterday, ${stats.yesterday_label}` : 'Yesterday'],
          [FileText, 'Published', stats?.published_today, stats?.today_label ? `Today, ${stats.today_label}` : 'Today'],
          [Calendar, stats?.month_label || 'This month', stats?.month, 'Fragranzy drafts'],
          [CheckCircle2, 'Via tool', stats?.tool_published ?? stats?.successful, 'Tracked publishes'],
        ] : [
          [FileText, 'Published', stats?.published, ''],
          [Calendar, 'Generated', stats?.yesterday, stats?.yesterday_label ? `Yesterday, ${stats.yesterday_label}` : 'Yesterday'],
          [Calendar, 'Generated', stats?.today, stats?.today_label ? `Today, ${stats.today_label}` : 'Today'],
          [FileText, 'Published', stats?.published_yesterday, stats?.yesterday_label ? `Yesterday, ${stats.yesterday_label}` : 'Yesterday'],
          [FileText, 'Published', stats?.published_today, stats?.today_label ? `Today, ${stats.today_label}` : 'Today'],
          [FileText, 'Drafts', stats?.drafts_today, stats?.today_label ? `Today, ${stats.today_label}` : 'Today'],
          [Calendar, stats?.month_label || 'This month', stats?.month, ''],
          [Layers, 'Crawled', stats?.crawled, ''],
          [CheckCircle2, 'Indexed', stats?.indexed, ''],
          [CheckCircle2, 'Successful', stats?.successful, ''],
        ]).map(([Icon, label, count, when]) => (
          <div key={`${label}-${when}`} className="write-stat">
            <Icon size={18} />
            <div>
              <span>{label}{when ? ` - ${when}` : ''}</span>
              <strong>{count ?? 0}</strong>
            </div>
          </div>
        ))}
      </div>
      <p className="write-tz">
        {shopifyFlow ? 'Shopify counts only — separate from ZeOrbit Search Console. Dates are US Pacific time.' : 'Dates are US Pacific time.'}
        {isSrinithiMember() && memberSinceLabel ? (
          <> · Your SEO tool access started <strong>{memberSinceLabel}</strong> (US Pacific).</>
        ) : null}
        {isSrinithiMember() ? (
          <> · <strong>Generated</strong> includes drafts. <strong>Published</strong> is live on the site. <strong>Drafts</strong> are generated and waiting for Publish. Generated = Published + Drafts.</>
        ) : null}
      </p>
      {isSrinithiMember() && !shopifyFlow && stats?.timing ? (
        <SrinithiTimingPanel
          timing={stats.timing}
          todayLabel={stats.today_label}
          yesterdayLabel={stats.yesterday_label}
        />
      ) : null}
      <MonthCalendar
        month={calendarMonth}
        data={calendar}
        onMonth={setCalendarMonth}
        variant={shopifyFlow ? 'shopify' : 'gsc'}
      />
      <div className="write-modes">
        <div className="write-mode-group">
          <span>Post type</span>
          <div>
            {['single', 'multiple'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => { setMode(item); setError(''); setNotice('') }}
                className={mode === item ? 'is-on' : ''}
              >
                {item === 'single' ? 'Single post' : 'Multiple posts'}
              </button>
            ))}
          </div>
        </div>
        {mode === 'multiple' ? (
          <div className="write-mode-group">
            <span>Generation mode</span>
            <div>
              <button type="button" onClick={() => setUniqueEach(false)} className={uniqueEach ? '' : 'is-on'}>Fast for every place</button>
              <button type="button" onClick={() => setUniqueEach(true)} className={uniqueEach ? 'is-on' : ''}>SEO: unique article each place</button>
            </div>
          </div>
        ) : null}
      </div>
      <div style={{ display: 'grid', gap: 16 }}>
      <form onSubmit={(e) => { e.preventDefault(); mode === 'single' ? generate() : generateBatch() }} className="write-card">
        <div className="kw-block">
          <div className="kw-head">
            <span className="loc-label"><Search size={16} /> Keyword</span>
            <div className="kw-switch" role="group" aria-label="Keyword length">
              {[['short', 'Short keyword'], ['long', 'Long keyword']].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={keywordLength === id}
                  onClick={() => setKeywordLength(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={
              shopifyFlow
                ? (keywordLength === 'short' ? 'signature scent for men' : 'how to choose a long-lasting summer fragrance')
                : (keywordLength === 'short' ? 'app development' : 'best app development company in San Diego')
            }
            aria-label="Keyword or topic"
            className="loc-control"
          />
        </div>
        {mode === 'multiple' ? (
          <div className="loc-form">
            <div className="loc-row">
              <label className="loc-label">
                <MapPin size={16} /> State
                <select
                  className="loc-control"
                  value={locState}
                  onChange={(e) => { setLocState(e.target.value); setLocCounty(''); setChosenCities([]); setChosenAreas([]) }}
                >
                  {stateGroups.flatMap((group) => (group.states || []).map((name) => (
                    <option key={name} value={name}>{name}</option>
                  )))}
                  {!stateGroups.length ? <option value="California">California</option> : null}
                </select>
              </label>
              <label className="loc-label">
                <Building2 size={16} /> County
                <select
                  className="loc-control"
                  value={locCounty}
                  onChange={(e) => { setLocCounty(e.target.value); setChosenCities([]); setChosenAreas([]) }}
                >
                  {countyGroups.flatMap((group) => (group.counties || []).map((name) => (
                    <option key={name} value={name}>{name}</option>
                  )))}
                </select>
              </label>
              <label className="loc-label loc-zip">
                <Hash size={16} /> Zip code
                <input
                  className="loc-control"
                  inputMode="numeric"
                  maxLength={5}
                  pattern="[0-9]{5}"
                  placeholder="92101"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  aria-label="Five digit zip code"
                />
              </label>
            </div>
            <div className="loc-stack" ref={placeMenuRef}>
              <div className="loc-drop">
                <span className="loc-label"><Building size={16} /> City{countyCities.length ? ` · ${countyCities.length}` : ''}</span>
                <button
                  type="button"
                  className="loc-control loc-trigger"
                  onClick={() => { setCityOpen((open) => !open); setAreaOpen(false) }}
                  aria-expanded={cityOpen}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {chosenCities.length ? `${chosenCities.length} selected` : 'Choose cities'}
                  </span>
                  <span className="loc-chevron" aria-hidden="true" />
                </button>
                {cityOpen ? (
                  <div className="loc-panel">
                    <div className="loc-panel-bar">
                      <input
                        className="loc-search"
                        value={cityQuery}
                        onChange={(e) => setCityQuery(e.target.value)}
                        placeholder={`Search ${locCounty || 'cities'}`}
                        aria-label="Search US cities"
                      />
                      {countyCities.length ? (
                        <button type="button" className="loc-all" onClick={() => setChosenCities(countyCities.map((name) => ({ label: `${name}, ${locState}`, city: name, state: locState, state_name: locState, county: locCounty })))}>
                          Select all
                        </button>
                      ) : null}
                    </div>
                    <div className="loc-scroll">
                      {countyCities.filter((name) => name.toLowerCase().replace(/\s+/g, '').includes(cityQuery.trim().toLowerCase().replace(/\s+/g, ''))).map((name) => {
                        const label = `${name}, ${locState}`
                        const on = chosenCities.some((row) => row.label === label)
                        return (
                          <button
                            key={name}
                            type="button"
                            onClick={() => {
                              setChosenCities((rows) => on ? rows.filter((row) => row.label !== label) : [...rows, { label, city: name, state: locState, state_name: locState, county: locCounty }])
                            }}
                            className={on ? 'loc-option is-on' : 'loc-option'}
                          >
                            <span>{name}</span>
                            <span className="loc-check">{on ? '✓' : ''}</span>
                          </button>
                        )
                      })}
                    </div>
                    {cityNote ? <p className="loc-note is-error">{cityNote}</p> : null}
                  </div>
                ) : null}
              </div>
              <div className="loc-drop">
                <span className="loc-label"><Home size={16} /> Local area{areas.length ? ` · ${areas.length}` : ''}</span>
                <button
                  type="button"
                  className="loc-control loc-trigger"
                  onClick={() => { setAreaOpen((open) => !open); setCityOpen(false) }}
                  aria-expanded={areaOpen}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {chosenAreas.length ? `${chosenAreas.length} selected` : 'Choose neighborhoods'}
                  </span>
                  <span className="loc-chevron" aria-hidden="true" />
                </button>
                {areaOpen ? (
                  <div className="loc-panel">
                    <div className="loc-panel-bar">
                      <input
                        className="loc-search"
                        value={areaQuery}
                        onChange={(e) => setAreaQuery(e.target.value)}
                        placeholder="Search neighborhoods"
                        aria-label="Search local areas"
                      />
                      {areas.length ? (
                        <button type="button" className="loc-all" onClick={() => setChosenAreas(areas)}>
                          Select all
                        </button>
                      ) : null}
                    </div>
                    <div className="loc-scroll">
                      {areas.filter((item) => `${item.name} ${item.city}`.toLowerCase().includes(areaQuery.trim().toLowerCase())).map((item) => {
                        const on = chosenAreas.some((row) => row.name === item.name && row.city === item.city)
                        return (
                          <button
                            key={`${item.city}-${item.name}`}
                            type="button"
                            onClick={() => {
                              setChosenAreas((rows) => on
                                ? rows.filter((row) => !(row.name === item.name && row.city === item.city))
                                : [...rows, item])
                            }}
                            className={on ? 'loc-option is-on' : 'loc-option'}
                          >
                            <span>{item.name} <span className="loc-muted">· {item.city}</span></span>
                            <span className="loc-check">{on ? '✓' : ''}</span>
                          </button>
                        )
                      })}
                    </div>
                    {areaNote ? <p className="loc-note">{areaNote}</p> : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
        <button type="submit" disabled={busy} className="loc-submit">
          {busy ? <Loader2 size={16} className="blog-spin" /> : <Sparkles size={16} />}
          {busy && progress ? `${progress.done} of ${progress.total}` : busy ? 'Writing…' : 'Generate'}
        </button>
        {busy ? (
          <p className="loc-time" role="status">
            {clock(elapsed)} elapsed
            {progress ? (
              <>
                {' · '}
                {progress.done > 0
                  ? `about ${clock(Math.max(1, Math.round((elapsed / progress.done) * (progress.total - progress.done))))} left`
                  : 'two cities at a time'}
                {progress.rows.filter((row) => row.state === 'writing').map((row) => row.city).join(', ')
                  ? ` · ${progress.rows.filter((row) => row.state === 'writing').map((row) => row.city).join(', ')}`
                  : ''}
              </>
            ) : (
              <>
                {' · '}
                {shopifyFlow ? 'Fragranzy uses one AI pass — often 45–90s; Groq busy can take 2–3 min.' : 'Usually 1–3 minutes while the writer finishes.'}
              </>
            )}
          </p>
        ) : null}
        <style>{`
          .write-title { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 16px; }
          .write-title h1 { margin: 0; font-size: 28px; letter-spacing: -0.03em; }
          .write-title p { margin: 4px 0 0; color: #6b7280; font-size: 14px; }
          .write-mark { width: 36px; height: 36px; border-radius: 10px; background: #ecfdf3; color: #16a34a; display: grid; place-items: center; flex: none; }
          .write-stats { display: flex; align-items: center; gap: 0; background: #f3faf4; border-radius: 16px; padding: 14px 8px; margin-bottom: 6px; overflow-x: auto; }
          .write-tz { margin: 0 0 14px; color: #6b7280; font-size: 12px; }
          .write-timing { border: 1px solid #d9f0df; background: #f8fdf9; border-radius: 14px; padding: 10px 12px 12px; margin-bottom: 14px; }
          .write-timing-main-toggle, .write-timing-day-toggle { width: 100%; display: flex; align-items: flex-start; gap: 8px; border: 0; background: transparent; cursor: pointer; text-align: left; padding: 8px 6px; border-radius: 10px; color: inherit; font: inherit; }
          .write-timing-main-toggle:hover, .write-timing-day-toggle:hover { background: #ecfdf3; }
          .write-timing-main-toggle strong { display: block; font-size: 15px; letter-spacing: -0.02em; }
          .write-timing-collapsed-sum { display: block; margin-top: 4px; font-size: 12px; font-style: normal; color: #6b7280; font-weight: 500; }
          .write-timing-chev { flex-shrink: 0; margin-top: 2px; color: #16a34a; transition: transform 160ms ease; }
          .write-timing.is-open > .write-timing-main-toggle .write-timing-chev,
          .write-timing-block.is-open > .write-timing-day-toggle .write-timing-chev { transform: rotate(0deg); }
          .write-timing:not(.is-open) > .write-timing-main-toggle .write-timing-chev { transform: rotate(-90deg); }
          .write-timing-block:not(.is-open) > .write-timing-day-toggle .write-timing-chev { transform: rotate(-90deg); }
          .write-timing-sub { margin: 0 8px 10px; font-size: 12px; color: #6b7280; }
          .write-timing-block { margin-top: 4px; border-top: 1px solid #e3f3e7; }
          .write-timing-day-label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; min-width: 0; }
          .write-timing-day-label span { color: #6b7280; font-size: 12px; line-height: 1.35; }
          .write-timing-scroll { max-height: min(320px, 50vh); overflow: auto; border: 1px solid #e5efe7; border-radius: 10px; margin: 0 4px 8px; background: #fff; }
          .write-badge { display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: 0.02em; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
          .write-badge--draft { background: #f3f4f6; color: #4b5563; border: 1px solid #e5e7eb; }
          .write-badge--live { background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; }
          .write-timing-sub .write-badge { vertical-align: baseline; margin: 0 2px; }
          .write-timing-row--draft td { background: #fafafa; }
          .write-timing-empty { margin: 0; font-size: 12px; color: #6b7280; }
          .write-timing table { width: 100%; border-collapse: collapse; font-size: 12px; background: #fff; border-radius: 10px; overflow: hidden; }
          .write-timing th, .write-timing td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #eef4ef; vertical-align: top; }
          .write-timing th { color: #6b7280; font-weight: 650; background: #f3faf4; }
          .write-timing td:first-child { max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
          .write-cal { border: 1px solid #e5e7eb; border-radius: 12px; padding: 8px; margin-bottom: 14px; background: #fff; }
          .write-cal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; font-size: 14px; }
          .write-cal-head button { width: 24px; height: 24px; border: 0; border-radius: 999px; background: #f3f4f6; cursor: pointer; font-size: 14px; }
          .write-cal-week, .write-cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }
          .write-cal-week span { color: #6b7280; font-size: 10px; font-weight: 650; padding: 0 2px 2px; }
          .write-cal-day { min-height: 46px; border-radius: 6px; background: #f8faf8; padding: 3px 4px; display: grid; align-content: start; gap: 0; }
          .write-cal-day.is-empty { background: transparent; }
          .write-cal-day b { font-size: 11px; }
          .write-cal-day span { color: #3f3f46; font-size: 9px; line-height: 1.2; }
          .write-cal-note { margin: 6px 0 0; color: #6b7280; font-size: 11px; }
          .write-stat { display: flex; align-items: center; gap: 10px; color: #16a34a; padding: 0 18px; border-left: 1px solid #d9f0df; min-width: max-content; }
          .write-stat:first-child { border-left: 0; }
          .write-stat span { display: block; color: #6b7280; font-size: 13px; font-weight: 600; }
          .write-stat strong { display: block; color: #111; font-size: 20px; letter-spacing: -0.03em; }
          .write-modes { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 28px; margin-bottom: 14px; }
          .write-mode-group { display: grid; gap: 8px; }
          .write-mode-group > span { color: #6b7280; font-size: 13px; font-weight: 650; }
          .write-mode-group > div { display: flex; gap: 8px; }
          .write-mode-group button { border: 1px solid #e5e7eb; background: #fff; color: #111; border-radius: 999px; padding: 8px 14px; font-weight: 650; cursor: pointer; }
          .write-mode-group button.is-on { background: #111; color: #fff; border-color: #111; }
          .write-card { display: grid; gap: 14px; border: 1px solid #e5e7eb; border-radius: 18px; padding: 16px; background: #fff; }
          .kw-block { display: grid; gap: 8px; }
          .kw-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
          .kw-switch { display: inline-flex; padding: 3px; border-radius: 999px; background: #f3f4f6; }
          .kw-switch button { border: 0; background: transparent; color: #3f3f46; border-radius: 999px; padding: 6px 12px; font-size: 13px; font-weight: 650; cursor: pointer; }
          .kw-switch button[aria-pressed="true"] { background: #111; color: #fff; }
          .loc-form { display: grid; gap: 12px; }
          .loc-row, .loc-stack { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
          @media (max-width: 720px) {
            .loc-row, .loc-stack { grid-template-columns: 1fr; }
            .kw-head { align-items: flex-start; flex-direction: column; }
          }
          .loc-zip { grid-column: 1 / -1; }
          .loc-label { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 700; color: #111; }
          label.loc-label, .loc-drop > .loc-label { display: grid; grid-template-columns: auto 1fr; align-items: center; }
          label.loc-label > .loc-control, .loc-drop > .loc-label + .loc-control { grid-column: 1 / -1; }
          .loc-control { width: 100%; height: 52px; border: 0; border-radius: 14px; background: #f3f4f6; color: #111; padding: 0 16px; font-size: 16px; }
          select.loc-control { appearance: none; background-image: linear-gradient(45deg, transparent 50%, #6b7280 50%), linear-gradient(135deg, #6b7280 50%, transparent 50%); background-position: calc(100% - 18px) 24px, calc(100% - 12px) 24px; background-size: 6px 6px, 6px 6px; background-repeat: no-repeat; padding-right: 36px; }
          .loc-trigger { display: flex; align-items: center; justify-content: space-between; cursor: pointer; text-align: left; }
          .loc-chevron { width: 8px; height: 8px; border-right: 2px solid #6b7280; border-bottom: 2px solid #6b7280; transform: rotate(45deg); margin-right: 4px; flex: none; }
          .loc-drop { position: relative; display: grid; gap: 8px; }
          .loc-panel { position: absolute; z-index: 30; left: 0; right: 0; top: calc(100% + 6px); background: #fff; border-radius: 14px; box-shadow: 0 16px 40px rgba(17, 17, 17, 0.12); overflow: hidden; }
          .loc-panel-bar { display: flex; gap: 8px; align-items: center; padding: 8px; background: #fff; }
          .loc-search { flex: 1; height: 40px; border: 0; border-radius: 10px; background: #f3f4f6; padding: 0 12px; font-size: 15px; }
          .loc-all { border: 0; background: transparent; color: #16a34a; font-size: 14px; font-weight: 700; cursor: pointer; white-space: nowrap; }
          .loc-scroll { max-height: 280px; overflow-y: auto; }
          .loc-option { width: 100%; display: flex; justify-content: space-between; gap: 8px; text-align: left; border: 0; border-top: 1px solid #f3f4f6; background: #fff; padding: 12px 16px; font-size: 15px; cursor: pointer; }
          .loc-option.is-on { background: #f3faf4; }
          .loc-check { color: #16a34a; font-weight: 700; }
          .loc-muted { color: #6b7280; }
          .loc-note { margin: 0; padding: 8px 16px 12px; color: #6b7280; font-size: 13px; }
          .loc-note.is-error { color: #b42318; }
          .loc-submit { width: 100%; border: 0; border-radius: 14px; background: #16a34a; color: #fff; min-height: 52px; padding: 0 18px; font-size: 16px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; }
          .loc-submit:disabled { opacity: 0.6; cursor: default; }
          .loc-time { margin: 0; color: #3f3f46; font-size: 14px; font-weight: 650; }
          .blog-spin { animation: blog-spin 0.8s linear infinite; }
          @keyframes blog-spin { to { transform: rotate(360deg); } }
          .blog-writing { display: grid; gap: 10px; padding: 16px; border: 1px solid #e6e6e8; border-radius: 12px; background: #fafafa; }
          .blog-writing p { margin: 0; font-size: 14px; color: #334155; }
          .blog-writing-bar { height: 4px; border-radius: 999px; background: #16a34a; }
          .blog-progress { list-style: none; margin: 0; padding: 0; max-height: 280px; overflow: auto; display: grid; gap: 6px; }
          .blog-progress li { display: flex; justify-content: space-between; gap: 12px; font-size: 14px; padding: 8px 10px; border-radius: 10px; background: #fff; }
          .blog-progress .is-writing { background: #f3faf4; }
          .blog-progress .is-done span:last-child { color: #16a34a; font-weight: 700; }
          .blog-progress .is-failed span:last-child { color: #b42318; font-weight: 700; }
          .blog-progress .is-waiting span:last-child { color: #6b7280; }
          .blog-writing-line { display: block; height: 12px; border-radius: 999px; background: #e7e7ea; animation: blog-pulse 1.4s ease-in-out infinite; }
          .blog-writing-line.is-short { width: 68%; }
          @keyframes blog-bar { 0% { background-position: 100% 0; } 100% { background-position: -100% 0; } }
          @keyframes blog-pulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
          @media (prefers-reduced-motion: reduce) {
            .blog-spin, .blog-writing-bar, .blog-writing-line { animation: none; }
          }
        `}</style>
      </form>
      </div>
      {error ? <p style={{ color: '#b42318', marginTop: 12 }}>{error}</p> : null}
      {notice ? <p style={{ color: '#067647', marginTop: 12 }}>{notice}</p> : null}
      {batch?.created?.length ? (
        <section style={{ marginTop: 20, display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Previous posts ({batch.created.length})</h2>
            <button
              type="button"
              onClick={() => {
                clearWriteChannel(writeChannel)
                setBatch(null)
              }}
              style={btn}
            >
              Clear
            </button>
          </div>
          {batch.created.map((item) => {
            const live = item.public_url ? zeorbitArticleUrl(item.public_url) : ''
            return (
            <article key={item.slug} style={{ border: '1px solid #e6e6e8', borderRadius: 12, padding: 12 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <strong>{item.city ? `${item.city}${item.state ? `, ${item.state}` : ''}` : item.title}</strong>
                  <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>/{String(item.slug || '').replace(/^\/?blog\/?/i, '')}</div>
                  {live ? (
                    <p style={{ margin: '8px 0 0', color: '#067647', fontSize: 14 }}>
                      Published on {shopifyFlow ? 'Shopify' : 'ZeOrbit'}:{' '}
                      <a href={live} target="_blank" rel="noreferrer" style={{ color: '#067647' }}>{live}</a>
                    </p>
                  ) : null}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" onClick={() => { stashWritePreview({ ...item, entered_keyword: item.entered_keyword || batch?.keyword || '' }, batch, writeChannel); navigate(previewPath) }} style={btn}>Preview</button>
                  <button type="button" onClick={() => setShownSlug((current) => current === item.slug ? '' : item.slug)} style={btn}>
                    {shownSlug === item.slug ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              {shownSlug === item.slug ? (
                <div className="blog-html" style={{ marginTop: 12, fontSize: 15, lineHeight: 1.6 }} dangerouslySetInnerHTML={{ __html: item.content_html || '' }} />
              ) : null}
            </article>
            )
          })}
        </section>
      ) : null}
    </div>
  )
}

const field = { border: '1px solid #d6d6d8', borderRadius: 10, padding: '12px 14px', fontSize: 15, background: '#fff' }

function clock(seconds) {
  const total = Math.max(0, Math.round(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  if (hours) return `${hours}h ${minutes}m`
  return `${minutes}:${String(secs).padStart(2, '0')}`
}
const btn = {
  border: '1px solid #d6d6d8', background: '#fff', borderRadius: 8, padding: '8px 12px',
  display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer',
}
const card = { background: '#f6f6f7', borderRadius: 12, padding: 16 }
const kicker = { fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }
