/** Keep Generate Blog (ZeOrbit) and Shopify blog flows isolated in sessionStorage. */

import { isShopifyEnvironment } from './appEnvironment'

export function writeChannelFromSearch(publishParam) {
  if (publishParam === 'shopify' || isShopifyEnvironment()) return 'shopify'
  return 'zeorbit'
}

export function activeWriteChannel() {
  return isShopifyEnvironment() ? 'shopify' : 'zeorbit'
}

export function previewStorageKey(channel) {
  return `${channel || 'zeorbit'}-write-preview`
}

export function batchStorageKey(channel) {
  return `${channel || 'zeorbit'}-write-batch`
}

export function stashWritePreview(blog, batch, channel) {
  const ch = channel || activeWriteChannel()
  const previewKey = previewStorageKey(ch)
  const batchKey = batchStorageKey(ch)
  const payload = JSON.stringify({ blog, batch })
  try {
    sessionStorage.setItem(previewKey, payload)
  } catch {
    const slim = batch?.created
      ? { ...batch, created: batch.created.map(({ content_html, ...rest }) => rest) }
      : batch
    sessionStorage.setItem(previewKey, JSON.stringify({ blog, batch: slim }))
  }
  if (batch?.created?.length) {
    try {
      sessionStorage.setItem(batchKey, JSON.stringify({ keyword: batch.keyword || '', batch }))
    } catch {
      const slim = { ...batch, created: batch.created.map(({ content_html, ...rest }) => rest) }
      sessionStorage.setItem(batchKey, JSON.stringify({ keyword: batch.keyword || '', batch: slim }))
    }
  }
}

function migrateLegacy(channel) {
  if (channel !== 'zeorbit') return
  if (sessionStorage.getItem(batchStorageKey('zeorbit')) || sessionStorage.getItem(previewStorageKey('zeorbit'))) return
  const legacyBatch = sessionStorage.getItem('zeorbit-write-batch')
  const legacyPreview = sessionStorage.getItem('zeorbit-write-preview')
  if (legacyBatch) sessionStorage.setItem(batchStorageKey('zeorbit'), legacyBatch)
  if (legacyPreview) sessionStorage.setItem(previewStorageKey('zeorbit'), legacyPreview)
}

export function readSavedBatch(channel) {
  const ch = channel || activeWriteChannel()
  migrateLegacy(ch)
  const batchKey = batchStorageKey(ch)
  const previewKey = previewStorageKey(ch)
  try {
    const saved = JSON.parse(sessionStorage.getItem(batchKey) || 'null')
    if (saved?.batch?.created?.length) return { keyword: saved.keyword || saved.batch.keyword || '', batch: saved.batch }
  } catch {
    /* ignore */
  }
  try {
    const preview = JSON.parse(sessionStorage.getItem(previewKey) || 'null')
    if (preview?.batch?.created?.length) {
      return { keyword: preview.batch.keyword || '', batch: preview.batch }
    }
  } catch {
    /* ignore */
  }
  return { keyword: '', batch: null }
}

export function readWritePreview(channel) {
  const ch = channel || activeWriteChannel()
  migrateLegacy(ch)
  try {
    return JSON.parse(sessionStorage.getItem(previewStorageKey(ch)) || 'null')
  } catch {
    return null
  }
}

export function clearWriteChannel(channel) {
  const ch = channel || activeWriteChannel()
  sessionStorage.removeItem(batchStorageKey(ch))
  sessionStorage.removeItem(previewStorageKey(ch))
}