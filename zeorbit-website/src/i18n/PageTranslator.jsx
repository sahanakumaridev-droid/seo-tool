import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useLanguage } from './LanguageContext'
import { translatePhrase } from './phrases'

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA', 'INPUT'])
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt']

function collectTextNodes(root) {
  const nodes = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement
      if (!parent || SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT
      if (parent.closest('[data-no-translate]')) return NodeFilter.FILTER_REJECT
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    },
  })
  while (walker.nextNode()) nodes.push(walker.currentNode)
  return nodes
}

const ORIGINAL_ATTRS = new WeakMap()

function applyAttrTranslations(root, lang) {
  root.querySelectorAll('*').forEach((el) => {
    if (el.closest('[data-no-translate]')) return
    ATTRS.forEach((attr) => {
      const value = el.getAttribute(attr)
      if (!value) return
      let stored = ORIGINAL_ATTRS.get(el)
      if (!stored) {
        stored = {}
        ORIGINAL_ATTRS.set(el, stored)
      }
      if (!stored[attr]) stored[attr] = value
      const original = stored[attr]
      el.setAttribute(attr, lang === 'es' ? translatePhrase(original, 'es') : original)
    })
  })
}

export default function PageTranslator() {
  const { lang } = useLanguage()
  const { pathname } = useLocation()

  useEffect(() => {
    const root = document.getElementById('root')
    if (!root) return undefined
    const originals = new WeakMap()

    const restore = () => {
      collectTextNodes(root).forEach((node) => {
        if (originals.has(node)) node.nodeValue = originals.get(node)
      })
      applyAttrTranslations(root, 'en')
    }

    const run = () => {
      if (lang !== 'es') {
        restore()
        return
      }

      collectTextNodes(root).forEach((node) => {
        const current = node.nodeValue
        if (!originals.has(node)) originals.set(node, current)
        const original = originals.get(node)
        node.nodeValue = translatePhrase(original, 'es')
      })
      applyAttrTranslations(root, 'es')
    }

    const observe = () => {
      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ATTRS,
      })
    }

    const timer = window.setTimeout(run, 40)
    const observer = new MutationObserver(() => {
      if (lang !== 'es') return
      window.clearTimeout(observer._t)
      observer._t = window.setTimeout(() => {
        observer.disconnect()
        run()
        observe()
      }, 40)
    })
    observe()

    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [lang, pathname])

  return null
}
