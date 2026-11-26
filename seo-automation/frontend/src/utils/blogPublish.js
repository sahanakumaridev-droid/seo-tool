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

/** Map /blog/generate response → SEOBlock for Shopify Admin API. */
export function blogToSeoBlock(blog) {
  if (!blog) return null
  const brand = activeBrand()
  const featured = (blog.image_url || blog.featured_image_url || heroFromHtml(blog.content_html) || '').trim()
  const keyword = blog.primary_keyword || blog.keyword || blog.focus_keyword || blog.title || ''
  const related = blog.related_keywords || []
  return {
    title: blog.seo_title || blog.title,
    h1: blog.title || blog.h1,
    slug: blog.slug,
    meta_description: blog.meta_description || blog.title || '',
    intro: blog.introduction || blog.intro || '',
    content: typeof blog.content === 'string' ? blog.content : '',
    content_html: blog.content_html || '',
    content_type: 'blog',
    city: blog.city || '',
    state: blog.state || '',
    business_type: blog.detected_industry || brand.businessType || 'Blog',
    focus_keyword: keyword,
    h2s: Array.isArray(blog.h2s) ? blog.h2s : ['Guide'],
    h3s: Array.isArray(blog.h3s) ? blog.h3s : [],
    cta: brand.button.label || 'Learn more',
    keywords: {
      primary: keyword,
      secondary: related,
      long_tail: [],
      near_me: [],
      user_questions: [],
    },
    schema_markup: blog.schema_markup || {},
    faqs: Array.isArray(blog.faqs) ? blog.faqs : [],
    featured_image_url: featured,
    in_content_images: featured ? [{ url: featured, alt: blog.image_alt || blog.title || keyword, is_featured: true }] : [],
  }
}