/** Workspace-aware blog generate + Shopify publish payloads. */

import { isShopifyEnvironment } from './appEnvironment'

export function activeBrand() {
  if (!isShopifyEnvironment()) {
    return { brand: 'zeorbit', button: { label: '', url: '' }, businessType: 'ZeOrbit' }
  }
  try {
    const p = JSON.parse(localStorage.getItem('seo_project') || '{}')
    const slug = String(p.workspace_slug || '').toLowerCase()
    if (slug === 'fragranzy') {
      const url = (p.website || 'https://www.fragranzy.com').trim()
      return {
        brand: 'fragranzy',
        button: { label: 'Explore at Fragranzy', url },
        businessType: p.business_type || 'Ecommerce / fragrance',
      }
    }
  } catch { /* ignore */ }
  return { brand: 'zeorbit', button: { label: '', url: '' }, businessType: 'ZeOrbit' }
}

export function blogGenerateOptions(extra = {}) {
  const { brand, button } = activeBrand()
  return { brand, button_label: button.label, button_url: button.url, ...extra }
}

function heroFromHtml(html) {
  if (!html) return ''
  const m = String(html).match(/<img[^>]*class="[^"]*blog-hero[^"]*"[^>]*src="([^"]+)"/i)
    || String(html).match(/<img[^>]*src="([^"]+)"[^>]*class="[^"]*blog-hero/i)
  return m ? m[1].trim() : ''
}

/** Map a generated post to the payload for one destination. ZeOrbit and Shopify stay separate. */
export function blogToSeoBlock(blog, destination = 'zeorbit') {
  if (!blog) return null
  const shopify = destination === 'shopify'
  const brand = activeBrand()
  const featured = (blog.image_url || blog.featured_image_url || heroFromHtml(blog.content_html) || '').trim()
  const focus = blog.focus_keyword || blog.primary_keyword || blog.keyword || blog.title || ''
  const related = Array.isArray(blog.related_keywords) ? blog.related_keywords : []
  const headline = blog.title || blog.h1 || focus
  const metaTitle = blog.seo_title || headline
  return {
    title: shopify ? headline : metaTitle,
    h1: headline,
    slug: blog.slug,
    meta_description: blog.meta_description || headline,
    intro: blog.introduction || blog.intro || '',
    content: typeof blog.content === 'string' && blog.content ? blog.content : (blog.content_html || ''),
    content_html: blog.content_html || '',
    content_type: 'blog',
    city: blog.city || '',
    state: blog.state || '',
    business_type: shopify ? (brand.businessType || 'Fragrance') : (blog.detected_industry || 'ZeOrbit'),
    focus_keyword: focus,
    secondary_keywords: related,
    h2s: Array.isArray(blog.h2s) && blog.h2s.length ? blog.h2s : ['Guide'],
    h3s: Array.isArray(blog.h3s) ? blog.h3s : [],
    cta: shopify ? (brand.button.label || 'Shop at Fragranzy') : 'Talk with ZeOrbit',
    keywords: {
      primary: focus,
      secondary: related,
      long_tail: [],
      near_me: [],
      user_questions: [],
    },
    schema_markup: blog.schema_markup || {},
    faqs: [],
    featured_image_url: featured,
    in_content_images: featured ? [{ url: featured, alt: blog.image_alt || headline, is_featured: true }] : [],
  }
}