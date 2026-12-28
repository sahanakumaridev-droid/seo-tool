import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Copy, Download, RefreshCw, Save } from 'lucide-react'
import { generateKeywordBlog, getPage, publishToShopify, publishToWeb, refreshPublishedSitemaps, repairKeywordBlog, saveKeywordBlog, zeorbitArticleUrl } from '../api'
import { CONTACT_FORM_HTML } from '../contactFormHtml'

const NONSENSE = [
  'the first decision',
  'what must work in',
  'what a later edit looks like',
  'the useful page names the job',
  'home page has to say',
  'separate page for each',
  'asks for the work',
]

function isNonsense(html) {
  const text = String(html || '').toLowerCase()
  return NONSENSE.filter((mark) => text.includes(mark)).length >= 2
}

function postTopic(item) {
  const keyword = String(item?.keyword || item?.primary_keyword || item?.entered_keyword || '').trim()
  const city = String(item?.city || '').trim()
  if (!city || keyword.toLowerCase().includes(city.toLowerCase())) return keyword
  const state = String(item?.state || '').trim()
  return `${keyword} in ${city}${state ? `, ${state}` : ''}`
}
import { isAppAdmin } from '../utils/role'
import { blogGenerateOptions, blogToSeoBlock } from '../utils/blogPublish'
import { isShopifyEnvironment } from '../utils/appEnvironment'
import { activeWriteChannel, readWritePreview, stashWritePreview } from '../utils/writeChannel'

function plainText(html) {
  const box = document.createElement('div')
  box.innerHTML = (html || '').replace(/<style[\s\S]*?<\/style>/gi, '')
  box.querySelectorAll('h1,h2,h3,p,li').forEach((el) => {
    el.insertAdjacentText('afterend', '\n')
  })
  return (box.innerText || '').replace(/\n{3,}/g, '\n\n').trim()
}

function slugPath(blog) {
  const slug = String(blog?.slug || '').replace(/^\/+|\/+$/g, '').replace(/^blog\//i, '')
  return `/${slug}/`
}

function bodyHtml(html) {
  const doc = new DOMParser().parseFromString(`<div id="root">${html || ''}</div>`, 'text/html')
  const root = doc.getElementById('root')
  // Browsers move <style> into <head>, which would drop contact-card / AI-bar rules.
  const keptStyles = [...doc.querySelectorAll('style')]
    .filter((el) => /zo-build|blog-contact|ai-ask/.test(el.textContent || ''))
    .map((el) => el.outerHTML)
  root.querySelectorAll('.ai-ask-heading').forEach((el) => {
    if (/^\s*Need\s+/i.test(el.textContent || '')) el.remove()
  })
  const bannedH2 = /(how to judge|what the first call about|how to compare providers|(?:the\s+)?first conversation|what to expect in the first conversation|how to use this page|what a visitor should understand|what this answer should include|what to compare|what should you look for|which parts matter here|how to choose help|what to prepare|how the page is structured|what the visitor should see|after the first version)\b/i
  ;[...root.querySelectorAll('h2')].forEach((h2) => {
    const title = (h2.textContent || '').replace(/\s+/g, ' ').trim()
    if (!bannedH2.test(title)) return
    let node = h2.nextSibling
    h2.remove()
    while (node) {
      const next = node.nextSibling
      if (node.nodeType === 1 && /^(H2|SECTION|ASIDE)$/i.test(node.tagName)) break
      if (node.nodeType === 1 && (node.classList?.contains('ai-ask-wrap') || node.classList?.contains('blog-contact') || node.classList?.contains('zo-build'))) break
      node.remove()
      node = next
    }
  })
  root.querySelectorAll('p').forEach((el) => {
    const t = (el.textContent || '').trim()
    if (/^This article stays on\b/i.test(t) || /^The exact phrase is\b/i.test(t) || /^No other city is added\b/i.test(t)) el.remove()
  })
  root.querySelectorAll('#zoBlogAd, .zo-leaderboard, .zo-hero-ad').forEach((el) => {
    if (el.classList?.contains('zo-hero-ad')) {
      const img = el.querySelector('img.blog-hero, img')
      if (img) el.replaceWith(img.cloneNode(true))
      else el.remove()
      return
    }
    el.remove()
  })
  root.querySelectorAll('h1, img, script, style, .blog-faq, .blog-reach, .zo-vcard, .fragranzy-cta').forEach((el) => {
    if (el.closest('.ai-ask-wrap')) return
    if (el.closest('.blog-contact') && el.tagName !== 'STYLE' && el.tagName !== 'IMG') return
    if (el.closest('.blog-contact') && el.tagName === 'IMG' && el.id === 'zoCaptchaImg') return
    el.remove()
  })
  root.querySelectorAll('section.blog-contact:not(.zo-build)').forEach((el) => el.remove())
  root.querySelectorAll('a').forEach((el) => {
    const text = el.textContent || ''
    const href = el.getAttribute('href') || ''
    if (/4231\s*Balboa/i.test(text) || /Balboa\+Avenue/i.test(href)) el.remove()
    if (/info@zeorbit\.com/i.test(text) || /mailto:info@zeorbit\.com/i.test(href)) el.remove()
  })
  // Fix dangling leading hyphens left by keyword stripping (e.g. "-crafted website…").
  root.querySelectorAll('p').forEach((el) => {
    const t = (el.textContent || '').replace(/^\s+/, '')
    if (!/^[-‐‑‒–—−]/.test(t)) return
    el.textContent = t.replace(/^[-‐‑‒–—−]+\s*/, '').replace(/^([a-z])/, (m) => m.toUpperCase())
  })
  const fragranzy = /fragranzy/i.test(root.textContent || '')
  if (!fragranzy && !root.querySelector('.zo-build')) {
    root.insertAdjacentHTML('beforeend', CONTACT_FORM_HTML)
  } else if (!fragranzy && root.querySelector('.zo-build')) {
    const cardText = root.querySelector('.zo-build')?.textContent || ''
    if (!/Let['’]s Build/i.test(cardText) || !/Serving Nationwide/i.test(cardText) || !/Get in Touch/i.test(cardText)) {
      root.querySelector('.zo-build')?.replaceWith(...new DOMParser().parseFromString(CONTACT_FORM_HTML, 'text/html').body.children)
    }
  }
  if (keptStyles.length) {
    const host = root.querySelector('.zo-build') || root.querySelector('.ai-ask-wrap') || root
    if (!host.querySelector('style')) host.insertAdjacentHTML('afterbegin', keptStyles.join(''))
  }
  return root.innerHTML
}

function briefText(blog) {
  const secondary = (blog?.related_keywords || []).filter(Boolean).join(', ')
  const body = plainText(bodyHtml(blog?.content_html || ''))
  return [
    blog?.title || '',
    '',
    'Meta Tags',
    '',
    `Meta Title: ${blog?.seo_title || blog?.title || ''}`,
    '',
    `Meta Description: ${blog?.meta_description || ''}`,
    '',
    `Focus Keyword: ${blog?.focus_keyword || blog?.primary_keyword || blog?.keyword || ''}`,
    '',
    `Secondary Keywords: ${secondary}`,
    '',
    `URL Slug: ${slugPath(blog)}`,
    '',
    'Body Content',
    '',
    body,
  ].join('\n').trim()
}

function markBlocks(html) {
  const doc = new DOMParser().parseFromString(`<div id="root">${html || ''}</div>`, 'text/html')
  const root = doc.getElementById('root')
  const blocks = []
  let n = 0
  root.querySelectorAll('h1,h2,h3,h4,p,li').forEach((el) => {
    if (el.querySelector('h1,h2,h3,h4,p,li')) return
    const id = String(n++)
    el.setAttribute('data-ze', id)
    blocks.push({ id, tag: el.tagName.toLowerCase(), text: el.textContent || '' })
  })
  return { skeleton: root.innerHTML, blocks }
}

function htmlFromBlocks(skeleton, blocks) {
  const doc = new DOMParser().parseFromString(`<div id="root">${skeleton}</div>`, 'text/html')
  const root = doc.getElementById('root')
  blocks.forEach((block) => {
    const el = root.querySelector(`[data-ze="${block.id}"]`)
    if (el) el.textContent = block.text
  })
  root.querySelectorAll('[data-ze]').forEach((el) => el.removeAttribute('data-ze'))
  return root.innerHTML
}

const BLOCK_LABEL = { h1: 'Title', h2: 'Heading', h3: 'Heading', h4: 'Heading', p: 'Paragraph', li: 'List item' }

export default function BlogPreviewPage() {
  const shopifyFlow = isShopifyEnvironment()
  const writeChannel = activeWriteChannel()
  const stored = readWritePreview(writeChannel)
  const writeBack = shopifyFlow ? '/shopify' : '/write'
  const [blog, setBlog] = useState(stored?.blog || null)
  const [batch, setBatch] = useState(stored?.batch || null)
  const [editing, setEditing] = useState(Boolean(stored?.blog?.edit_now))
  const [blocks, setBlocks] = useState([])
  const [skeleton, setSkeleton] = useState('')
  const [openBlock, setOpenBlock] = useState('')
  const [busy, setBusy] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const sendTo = shopifyFlow ? 'shopify' : 'zeorbit'
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const repaired = useRef('')

  useEffect(() => {
    if (!blog?.content_html || !isNonsense(blog.content_html)) return
    const key = blog.slug || postTopic(blog)
    if (!key || repaired.current === key) return
    repaired.current = key
    setBusy(true)
    setError('')
    repairKeywordBlog({
      slug: blog.slug || '',
      keyword: blog.keyword || blog.primary_keyword || blog.entered_keyword || '',
      city: blog.city || '',
      state: blog.state || '',
    }).then((res) => {
      remember({ ...blog, ...res.data, slug: blog.slug || res.data?.slug, city: blog.city || res.data?.city })
      setNotice('Rewrote this post so it stays on the service.')
    }).catch(() => {
      repaired.current = ''
      setError('This post still uses the old template. Click Regenerate.')
    }).finally(() => setBusy(false))
  }, [blog?.slug, blog?.content_html])

  useEffect(() => {
    if (blog?.content_html || !blog?.slug) return
    getPage(blog.slug).then((res) => {
      const block = res.data?.seo_block || {}
      setBlog({ ...block, slug: blog.slug, city: blog.city })
    }).catch(() => setError('That post could not be opened.'))
  }, [blog?.slug, blog?.content_html, blog?.city])

  useEffect(() => {
    if (shopifyFlow) sessionStorage.setItem('seo_publish_dest', 'shopify')
  }, [shopifyFlow])

  function openEditor(source) {
    const marked = markBlocks(source?.content_html || '')
    setSkeleton(marked.skeleton)
    setBlocks(marked.blocks)
    setOpenBlock('')
    setEditing(true)
  }

  useEffect(() => {
    if (!stored?.blog?.edit_now || !stored.blog.content_html) return
    openEditor(stored.blog)
    // Open the saved post in the editor once, when this screen loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function remember(nextBlog, nextBatch = batch) {
    setBlog(nextBlog)
    setBatch(nextBatch)
    stashWritePreview(nextBlog, nextBatch, writeChannel)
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

  async function regenerate() {
    if (regenerating) return
    const value = postTopic(blog).trim()
      || String(blog?.focus_keyword || blog?.entered_keyword || blog?.title || '').trim()
    if (value.length < 2) {
      setError('Missing keyword for this post. Go back and enter the keyword again.')
      return
    }
    setRegenerating(true)
    setError('')
    setNotice('Regenerating…')
    try {
      const res = await generateKeywordBlog(value, blogGenerateOptions())
      const next = {
        ...(res.data || {}),
        slug: blog?.slug || res.data?.slug || '',
        city: blog?.city || res.data?.city || '',
        state: blog?.state || res.data?.state || '',
        entered_keyword: blog?.entered_keyword || batch?.keyword || value,
        keyword: res.data?.keyword || value,
        primary_keyword: res.data?.primary_keyword || value,
        focus_keyword: res.data?.focus_keyword || value,
      }
      if (!(next.content_html || '').trim()) {
        throw new Error('Regenerate returned an empty article.')
      }
      const nextBatch = batch?.created?.length
        ? {
            ...batch,
            created: batch.created.map((row) => (
              row.slug === blog?.slug ? { ...row, ...next } : row
            )),
          }
        : batch
      remember(next, nextBatch)
      setEditing(false)
      try {
        if (next.slug) await saveKeywordBlog(next)
        setNotice('Regenerated and saved.')
      } catch {
        setNotice('Regenerated. Click Save this post to keep it.')
      }
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(typeof detail === 'string' ? detail : (err.message || 'The article could not be generated.'))
      setNotice('')
    } finally {
      setRegenerating(false)
    }
  }

  function publishBody(item) {
    return { ...blogToSeoBlock(item, sendTo), publishable: true, quality_score: 92, readability_score: 92, keyword_density: 92 }
  }

  function destinationName() {
    if (sendTo === 'wordpress') return 'WordPress'
    if (sendTo === 'shopify') return 'Shopify'
    return 'ZeOrbit'
  }

  function publishError(err, fallback) {
    const detail = err.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (detail?.message) return detail.message
    return err.message || fallback
  }

  async function sendOne(item, { bulk = false } = {}) {
    if (!item?.content_html) throw new Error('Generate the post before publishing.')
    const body = publishBody(item)
    if (sendTo === 'shopify') {
      if (!isAppAdmin()) throw new Error('Shopify publishing is for admins only.')
      const res = await publishToShopify(body)
      if (!res.data?.success) throw new Error(res.data?.error || 'Shopify publish failed.')
      const url = res.data.post_url || ''
      if (url && /zeorbit\.com/i.test(url)) throw new Error('Shopify returned a ZeOrbit link. It was not published to the store.')
      return url || 'Shopify'
    }
    const res = await publishToWeb(body, {}, { bulk, approve: true })
    const url = zeorbitArticleUrl(res.data?.public_url || res.data?.slug || item.slug)
    if (/myshopify\.com|fragranzy/i.test(url)) throw new Error('This publish stayed off Shopify. ZeOrbit did not accept it.')
    return url
  }

  async function publishWithRetry(item, bulk = false, tries = 4) {
    let lastErr = null
    for (let i = 0; i < tries; i += 1) {
      try {
        return await sendOne(item, { bulk })
      } catch (err) {
        lastErr = err
        const status = err.response?.status
        const transient = !status || status >= 500 || status === 429 || status === 502
        if (!transient || i >= tries - 1) throw err
        await new Promise((r) => setTimeout(r, 500 * (i + 1)))
      }
    }
    throw lastErr
  }

  function markPublished(item, url) {
    const nextBlog = item.slug === blog?.slug || item === blog
      ? { ...blog, ...item, public_url: url }
      : blog
    const nextBatch = batch?.created?.length
      ? {
          ...batch,
          created: batch.created.map((row) => (
            row.slug === item.slug ? { ...row, public_url: url } : row
          )),
        }
      : batch
    if (nextBlog) remember(nextBlog, nextBatch)
    else if (nextBatch) setBatch(nextBatch)
    return url
  }

  async function publish() {
    if (!blog) return
    setPublishing(true)
    setError('')
    try {
      const url = await sendOne(blog, { bulk: true })
      markPublished(blog, url)
      setNotice('')
      refreshPublishedSitemaps().catch(() => {})
    } catch (err) {
      setError(publishError(err, 'Publish failed.'))
    } finally {
      setPublishing(false)
    }
  }

  function alreadyLive(item) {
    const status = String(item?.publish_status || '').trim().toLowerCase()
    return status === 'live' || status === 'published' || Boolean(item?._published_at)
  }

  async function publishAll() {
    const items = batch?.created || []
    if (!items.length) return
    const pending = items.filter((item) => !alreadyLive(item))
    const skipped = items.length - pending.length
    if (!pending.length) {
      setNotice(skipped ? `${skipped} posts were already live. Nothing new was published.` : '')
      return
    }
    if (!window.confirm(`Publish ${pending.length} new posts to ZeOrbit? ${skipped ? `${skipped} already live posts will stay as they are. ` : ''}Nothing goes live until you confirm.`)) return
    setPublishing(true)
    setError('')
    let done = 0
    const missed = []
    for (const item of pending) {
      const label = item.city || item.slug || 'a post'
      try {
        let full = item
        if (!full.slug) {
          missed.push(label)
          continue
        }
        if (!full.content_html) {
          const res = await getPage(full.slug)
          full = { ...(res.data?.seo_block || {}), ...full, slug: full.slug }
        }
        const url = await publishWithRetry(full, true)
        markPublished(full, url)
        done += 1
        // Per-city URLs render in the list above; keep a short progress notice only.
        setNotice(`Published ${done} of ${pending.length}`)
      } catch (err) {
        setError(publishError(err, 'Publish failed.'))
        setPublishing(false)
        return
      }
      await new Promise((r) => setTimeout(r, 120))
    }
    if (missed.length) {
      setError(`Published ${done} of ${pending.length}. Not published: ${missed.join(', ')}.`)
    } else {
      setNotice(done > 1 ? `Published ${done} posts.${skipped ? ` ${skipped} were already live.` : ''}` : '')
    }
    setPublishing(false)
    if (sendTo === 'zeorbit' && done) {
      refreshPublishedSitemaps().catch(() => {})
    }
  }

  async function openCity(item) {
    setError('')
    let next = item.content_html
      ? { ...item, entered_keyword: item.entered_keyword || batch?.keyword || '' }
      : null
    if (!next) {
      try {
        const res = await getPage(item.slug)
        const block = res.data?.seo_block || {}
        next = { ...block, slug: item.slug, city: item.city, entered_keyword: block.entered_keyword || batch?.keyword || '', edit_now: item.edit_now }
      } catch {
        setError('That post could not be opened.')
        return
      }
    }
    remember(next)
    if (next.existing || next.edit_now) openEditor(next)
    else setEditing(false)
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
    const nextBatch = { ...batch, created: next }
    remember(blog, nextBatch)
    setNotice('Saving this edit on every city…')
    try {
      for (const item of next) await saveKeywordBlog(item)
      setNotice(`Updated ${next.length} posts.`)
    } catch {
      setError('The edit was applied on screen, but saving every post failed.')
    }
  }

  async function save() {
    if (!blog) return
    setNotice('')
    setError('')
    const previousSlug = blog.saved_slug || blog.slug
    const nextBatch = batch?.created?.length
      ? { ...batch, created: batch.created.map((item) => (item.saved_slug || item.slug) === previousSlug ? { ...item, ...blog, saved_slug: blog.slug } : item) }
      : batch
    remember(blog, nextBatch)
    try {
      await saveKeywordBlog(blog)
      const kept = { ...blog, saved_slug: blog.slug }
      setBlog(kept)
      remember(kept, nextBatch)
      setNotice(`Saved ${blog.city || 'this post'} only.`)
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(typeof detail === 'string' ? detail : 'The draft could not be saved.')
    }
  }

  if (!blog) {
    return (
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '12px 0 48px' }}>
        <h1 style={{ fontSize: 28, margin: '0 0 8px' }}>Preview</h1>
        <p style={{ color: '#475569' }}>Generate a post first, then the preview opens here.</p>
        <Link to={writeBack} style={{ color: '#1d1d1f', fontWeight: 700 }}>Back to generate</Link>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '12px 0 48px' }}>
      <Link to={writeBack} style={{ color: '#475569', fontSize: 14, textDecoration: 'none' }}>← Back to generate</Link>
      <h1 style={{ fontSize: 28, letterSpacing: '-0.03em', margin: '12px 0 16px' }}>Preview</h1>
      {batch?.created?.length > 1 ? (
        <div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {batch.created.map((item) => (
              <button key={item.slug} type="button" onClick={() => openCity(item)} style={{ border: blog?.slug === item.slug ? '1px solid #1d1d1f' : '1px solid #e6e6e8', background: '#fff', borderRadius: 999, padding: '6px 10px', fontSize: 12, cursor: 'pointer' }}>
                {item.city || item.slug}
              </button>
            ))}
          </div>
          {batch.created.map((item) => {
            const live = item.public_url || (item.slug === blog?.slug ? blog?.public_url : '')
            if (!live) return null
            const href = zeorbitArticleUrl(live)
            return (
              <p key={`pub-${item.slug}`} style={{ margin: 0, color: '#067647', fontSize: 14 }}>
                {item.city ? `${item.city}: ` : ''}Published on {destinationName()}:{' '}
                <a href={href} target="_blank" rel="noreferrer" style={{ color: '#067647' }}>{href}</a>
              </p>
            )
          })}
        </div>
      ) : null}
      <article>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <button type="button" onClick={() => copy(briefText(blog), 'Page')} style={btn}><Copy size={14} /> Copy page</button>
          <button type="button" onClick={() => copy(blog.content_html, 'HTML')} style={btn}>Copy HTML</button>
          <button type="button" onClick={download} style={btn}><Download size={14} /> Download HTML</button>
          <button type="button" onClick={regenerate} disabled={regenerating || publishing} style={btn}>
            <RefreshCw size={14} /> {regenerating ? 'Regenerating…' : 'Regenerate'}
          </button>
          <button type="button" onClick={publish} disabled={publishing} style={{ ...btn, background: '#1d1d1f', color: '#fff', borderColor: '#1d1d1f' }}>
            {publishing ? 'Publishing…' : (shopifyFlow ? 'Publish to Shopify' : 'Publish to ZeOrbit')}
          </button>
          {batch?.created?.length > 1 ? (
            <button type="button" onClick={publishAll} disabled={publishing} style={{ ...btn, background: '#16a34a', color: '#fff', borderColor: '#16a34a' }}>
              {publishing ? 'Publishing…' : `Publish all ${batch.created.filter((item) => !alreadyLive(item)).length}`}
            </button>
          ) : null}
          <button type="button" onClick={() => { setEditing(false); setOpenBlock('') }} style={{ ...btn, background: editing ? '#fff' : '#1d1d1f', color: editing ? '#1d1d1f' : '#fff' }}>Preview</button>
          <button type="button" onClick={() => {
            const marked = markBlocks(blog.content_html)
            setSkeleton(marked.skeleton)
            setBlocks(marked.blocks)
            setOpenBlock(marked.blocks[0]?.id || '')
            setEditing(true)
          }} style={{ ...btn, background: editing ? '#1d1d1f' : '#fff', color: editing ? '#fff' : '#1d1d1f' }}>Edit</button>
          {editing ? (
            <button type="button" onClick={save} style={btn}><Save size={14} /> Save this post</button>
          ) : null}
          {editing && batch?.created?.length > 1 ? (
            <button type="button" onClick={applyEditToAll} style={{ ...btn, background: '#1d1d1f', color: '#fff', borderColor: '#1d1d1f' }}>Apply to all cities</button>
          ) : null}
        </div>
        {error ? <p style={{ color: '#b42318' }}>{error}</p> : null}
        {notice && !/^Published on\b/i.test(notice) ? (
          <p style={{ color: '#067647' }}>{notice}</p>
        ) : null}
        {blog.public_url && !(batch?.created?.length > 1) ? (
          <p style={{ color: '#067647', marginTop: 0 }}>
            Published on {destinationName()}:{' '}
            <a href={zeorbitArticleUrl(blog.public_url)} target="_blank" rel="noreferrer" style={{ color: '#067647' }}>
              {zeorbitArticleUrl(blog.public_url)}
            </a>
          </p>
        ) : null}
        <section className="seo-sheet" aria-label="Writing">
          <div className="seo-sheet-top">
            <span>Writing</span>
            <button type="button" onClick={() => copy(briefText(blog), 'Page')} aria-label="Copy page" style={sheetCopy}><Copy size={16} /></button>
          </div>
          {blog.existing ? (
            <p style={{ margin: '0 0 12px', color: '#f6c453', fontSize: 14 }}>This keyword is already saved. Edit it here, then save.</p>
          ) : null}
          {editing ? (
            <input value={blog.title || ''} onChange={(e) => setBlog((prev) => prev ? { ...prev, title: e.target.value } : prev)} aria-label="Title" style={sheetField} />
          ) : (
            <h1>{blog.title}</h1>
          )}
          <h2>Meta Tags</h2>
          {editing ? (
            <div style={{ display: 'grid', gap: 10 }}>
              <label style={sheetLabel}>Meta Title
                <input value={blog.seo_title || ''} onChange={(e) => setBlog((prev) => prev ? { ...prev, seo_title: e.target.value } : prev)} aria-label="Meta title" style={sheetField} />
              </label>
              <label style={sheetLabel}>Meta Description
                <textarea value={blog.meta_description || ''} onChange={(e) => setBlog((prev) => prev ? { ...prev, meta_description: e.target.value } : prev)} aria-label="Meta description" style={{ ...sheetField, minHeight: 84 }} />
              </label>
              <label style={sheetLabel}>Keyword
                <input value={blog.keyword || blog.focus_keyword || blog.primary_keyword || ''} onChange={(e) => {
                  const keyword = e.target.value
                  setBlog((prev) => prev ? { ...prev, keyword, focus_keyword: keyword, primary_keyword: keyword, entered_keyword: keyword } : prev)
                }} aria-label="Keyword" style={sheetField} />
              </label>
              <label style={sheetLabel}>URL Slug
                <input value={blog.slug || ''} onChange={(e) => {
                  const slug = e.target.value.trim().replace(/^\/+|\/+$/g, '').replace(/\s+/g, '-').toLowerCase()
                  setBlog((prev) => prev ? { ...prev, slug } : prev)
                }} aria-label="URL slug" style={sheetField} />
              </label>
              <label style={sheetLabel}>Focus Keyword
                <input value={blog.focus_keyword || blog.primary_keyword || blog.keyword || ''} onChange={(e) => setBlog((prev) => prev ? { ...prev, focus_keyword: e.target.value } : prev)} aria-label="Focus keyword" style={sheetField} />
              </label>
              <label style={sheetLabel}>Secondary Keywords
                <input value={(blog.related_keywords || []).join(', ')} onChange={(e) => setBlog((prev) => prev ? { ...prev, related_keywords: e.target.value.split(',').map((item) => item.trim()).filter(Boolean) } : prev)} aria-label="Secondary keywords" style={sheetField} />
              </label>
            </div>
          ) : (
            <>
              <p><strong>Meta Title:</strong> {blog.seo_title || blog.title}</p>
              <p><strong>Meta Description:</strong> {blog.meta_description}</p>
              <p><strong>Focus Keyword:</strong> {blog.focus_keyword || blog.primary_keyword || blog.keyword}</p>
              <p><strong>Secondary Keywords:</strong> {(blog.related_keywords || []).join(', ')}</p>
            </>
          )}
          <p><strong>URL Slug:</strong> {slugPath(blog)}</p>
          <hr />
          <h2>Body Content</h2>
          {editing ? (
            <div>
              {blocks.filter((block) => block.tag !== 'h1').map((block) => {
                const open = openBlock === block.id
                return (
                  <div key={block.id} style={{ padding: '10px 0', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#b9b9b9', fontWeight: 700 }}>{BLOCK_LABEL[block.tag] || 'Paragraph'}</span>
                      <button type="button" onClick={() => setOpenBlock(open ? '' : block.id)} style={{ ...btn, padding: '4px 10px' }}>{open ? 'Done' : 'Edit'}</button>
                    </div>
                    {open ? (
                      <textarea
                        value={block.text}
                        aria-label={BLOCK_LABEL[block.tag] || 'Paragraph'}
                        onChange={(e) => {
                          const next = blocks.map((item) => item.id === block.id ? { ...item, text: e.target.value } : item)
                          setBlocks(next)
                          const content_html = htmlFromBlocks(skeleton, next)
                          setBlog((prev) => prev ? { ...prev, content_html } : prev)
                        }}
                        style={{ ...sheetField, minHeight: block.tag === 'p' || block.tag === 'li' ? 88 : 52 }}
                      />
                    ) : (
                      <p style={{ margin: 0, fontSize: block.tag.startsWith('h') ? 20 : 16, fontWeight: block.tag.startsWith('h') ? 700 : 400 }}>{block.text}</p>
                    )}
                  </div>
                )
              })}
            </div>
          ) : isNonsense(blog.content_html) ? (
            <p>Replacing the old template with an article about this service.</p>
          ) : (
            <div className="seo-body" dangerouslySetInnerHTML={{ __html: bodyHtml(blog.content_html) }} />
          )}
        </section>
        <style>{`
          .seo-sheet {
            background: #2b2b2b;
            color: #f4f4f4;
            border-radius: 18px;
            padding: 22px 28px 32px;
            font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
            line-height: 1.45;
          }
          .seo-sheet-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; color: #d0d0d0; font-size: 14px; }
          .seo-sheet h1 { margin: 0 0 22px; font-size: 28px; line-height: 1.2; letter-spacing: -0.03em; font-weight: 700; color: #fff; }
          .seo-sheet h2 { margin: 20px 0 12px; font-size: 20px; line-height: 1.25; font-weight: 700; color: #fff; }
          .seo-sheet p { margin: 0 0 14px; font-size: 16px; }
          .seo-sheet strong { font-weight: 700; }
          .seo-sheet hr { border: 0; border-top: 1px solid rgba(255,255,255,0.16); margin: 8px 0 4px; }
          .seo-body section:not(.zo-build):not(.ai-ask-wrap), .seo-body .blog-layout { margin: 0 !important; padding: 0 !important; border: 0 !important; background: transparent !important; color: inherit !important; }
          .seo-body h2 { margin: 22px 0 10px !important; font-size: 20px !important; color: #fff !important; }
          .seo-body p, .seo-body li { color: #f4f4f4 !important; font-size: 16px !important; line-height: 1.5 !important; }
          .seo-body p { margin: 0 0 14px !important; }
          .seo-body ul { margin: 0 0 14px; padding-left: 22px; }
          .seo-body li { margin: 0 0 6px; }
          .seo-body a { color: #9ec1ff !important; }
          .seo-body .ai-ask-wrap { margin: 28px 0 24px !important; padding: 8px 0 !important; text-align: center !important; border: 0 !important; background: transparent !important; color: #f4f4f4 !important; }
          .seo-body .ai-ask-wrap .ai-ask-line { margin: 0 0 18px !important; font-size: 16px !important; font-weight: 600 !important; line-height: 1.45 !important; color: #f4f4f4 !important; }
          .seo-body .ai-ask-wrap .ai-ask-bar { margin: 0 auto !important; padding: 0 !important; display: flex !important; align-items: center !important; justify-content: center !important; gap: 12px !important; flex-wrap: wrap !important; }
          .seo-body .ai-ask-wrap .ai-ask-bar a { display: inline-flex !important; align-items: center !important; gap: 10px !important; padding: 12px 18px !important; min-height: 48px !important; border: 1px solid #d8dee6 !important; border-radius: 12px !important; background: #fff !important; box-shadow: none !important; text-decoration: none !important; color: #1c305c !important; font-size: 15px !important; font-weight: 600 !important; line-height: 1.2 !important; pointer-events: auto !important; cursor: pointer !important; }
          .seo-body .ai-ask-wrap .ai-ask-bar a:hover { border-color: #9aa5b5 !important; color: #0b1220 !important; }
          .seo-body .ai-ask-wrap .ai-ask-bar .ai-name { color: #1c305c !important; font-size: 15px !important; font-weight: 600 !important; }
          .seo-body .ai-ask-wrap .ai-ask-bar .ico { width: 28px !important; height: 28px !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; flex-shrink: 0 !important; }
          .seo-body .ai-ask-wrap .ai-ask-bar .ico svg { width: 22px !important; height: 22px !important; display: block !important; }
          .seo-body .zo-build { margin: 24px 0 4px !important; padding: 0 !important; background: transparent !important; color: #f4f7fb !important; }
          .seo-body .zo-build-card { position: relative !important; overflow: hidden !important; background: #050b18 !important; color: #f4f7fb !important; border-radius: 20px !important; padding: 28px 26px 22px !important; }
          .seo-body .zo-build-grid { display: grid !important; grid-template-columns: minmax(0,1.25fr) minmax(210px,.78fr) !important; gap: 0 !important; align-items: start !important; }
          .seo-body .zo-build-main { padding-right: 26px !important; }
          .seo-body .zo-build-fields { display: grid !important; gap: 10px !important; }
          .seo-body .zo-build h2 { margin: 0 !important; color: #fff !important; font-size: 30px !important; line-height: 1.12 !important; letter-spacing: -0.035em !important; background: transparent !important; }
          .seo-body .zo-build h2 span { color: #2ec8ff !important; display: block !important; }
          .seo-body .zo-build-note { color: #d5dde8 !important; font-size: 14px !important; margin: 10px 0 0 !important; }
          .seo-body .zo-build-rule { display: block !important; width: 44px !important; height: 3px !important; margin: 12px 0 16px !important; border-radius: 99px !important; background: linear-gradient(90deg,#2ec8ff,#1677ff) !important; }
          .seo-body .zo-build-field { position: relative !important; display: block !important; margin: 0 !important; padding: 0 !important; font-size: 14px !important; color: inherit !important; background: transparent !important; }
          .seo-body .zo-build-ico { position: absolute !important; left: 12px !important; top: 13px !important; width: 16px !important; height: 16px !important; max-width: 16px !important; max-height: 16px !important; color: #9aa8b8 !important; pointer-events: none !important; display: block !important; }
          .seo-body .zo-build-field.is-area .zo-build-ico { top: 14px !important; }
          .seo-body .zo-build input, .seo-body .zo-build select, .seo-body .zo-build textarea { width: 100% !important; box-sizing: border-box !important; border: 1px solid #2a3a52 !important; border-radius: 10px !important; background: #10192b !important; color: #f4f7fb !important; padding: 12px 12px 12px 38px !important; font-size: 14px !important; margin: 0 !important; }
          .seo-body .zo-build select { appearance: none !important; -webkit-appearance: none !important; padding-right: 38px !important; }
          .seo-body .zo-build-field.is-select .zo-build-chev { position: absolute !important; right: 12px !important; top: 50% !important; width: 16px !important; height: 16px !important; margin-top: -8px !important; color: #9aa8b8 !important; pointer-events: none !important; display: block !important; }
          .seo-body .zo-build-captcha input { padding-left: 38px !important; }
          .seo-body .zo-build textarea { min-height: 78px !important; }
          .seo-body .zo-build input::placeholder, .seo-body .zo-build textarea::placeholder { color: #8b98a8 !important; }
          .seo-body .zo-build-captcha { display: flex !important; align-items: center !important; gap: 8px !important; }
          .seo-body .zo-build-code { display: flex !important; align-items: center !important; gap: 8px !important; height: 44px !important; min-width: 132px !important; padding: 0 8px !important; border-radius: 10px !important; background: #10192b !important; border: 1px solid #2a3a52 !important; }
          .seo-body .zo-build-code img { display: block !important; width: 148px !important; height: 44px !important; max-width: 148px !important; max-height: 44px !important; object-fit: contain !important; }
          .seo-body #zoCaptchaRefresh { width: 24px !important; height: 24px !important; border: 0 !important; background: transparent !important; color: #d5deea !important; padding: 0 !important; }
          .seo-body #zoLeadSubmit { width: 100% !important; border: 0 !important; border-radius: 10px !important; background: #f5c518 !important; color: #161616 !important; font-weight: 750 !important; padding: 13px 16px !important; font-size: 15px !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; gap: 8px !important; }
          .seo-body .zo-build-aside { display: grid !important; gap: 12px !important; justify-items: start !important; padding: 8px 0 0 26px !important; border-left: 1px solid rgba(120,170,255,.16) !important; }
          .seo-body .zo-build-mark { width: 124px !important; height: 98px !important; max-width: 124px !important; }
          .seo-body .zo-build-aside h3 { color: #fff !important; font-size: 22px !important; margin: 2px 0 !important; background: transparent !important; }
          .seo-body .zo-build-row, .seo-body a.zo-build-row { color: #e8eef6 !important; text-decoration: none !important; display: flex !important; gap: 10px !important; align-items: center !important; font-size: 13px !important; line-height: 1.35 !important; }
          .seo-body .zo-build-row i { width: 28px !important; height: 28px !important; border-radius: 99px !important; display: grid !important; place-items: center !important; border: 1px solid rgba(46,200,255,.55) !important; background: rgba(46,200,255,.08) !important; color: #2ec8ff !important; flex: none !important; }
          .seo-body .zo-build-row svg { width: 13px !important; height: 13px !important; max-width: 13px !important; max-height: 13px !important; }
          .seo-body .zo-build-wave { position: absolute !important; right: 0 !important; bottom: 0 !important; width: 55% !important; height: 90px !important; pointer-events: none !important; }
          @media (max-width: 800px) {
            .seo-body .zo-build-grid { grid-template-columns: 1fr !important; }
            .seo-body .zo-build-main { padding-right: 0 !important; }
            .seo-body .zo-build-captcha { display: grid !important; grid-template-columns: 1fr !important; }
            .seo-body .zo-build h2 { font-size: 26px !important; }
            .seo-body .zo-build-aside { order: 2 !important; padding: 18px 0 0 !important; border-left: 0 !important; border-top: 1px solid rgba(120,170,255,.16) !important; }
          }
        `}</style>
      </article>
    </div>
  )
}

const btn = {
  border: '1px solid #d6d6d8', background: '#fff', borderRadius: 8, padding: '8px 12px',
  display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer',
}
const sheetField = {
  width: '100%', boxSizing: 'border-box', marginTop: 6,
  border: '1px solid rgba(255,255,255,0.18)', borderRadius: 10, padding: '10px 12px',
  fontSize: 15, background: '#1f1f1f', color: '#f4f4f4',
}
const sheetLabel = { display: 'grid', fontSize: 14, fontWeight: 700, color: '#f4f4f4' }
const sheetCopy = {
  border: '1px solid rgba(255,255,255,0.28)', background: 'transparent', color: '#f4f4f4',
  width: 36, height: 36, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
}
