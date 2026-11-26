import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import './faq-accordion.css'

function faqText(item) {
  return {
    q: (item.q || item.question || '').trim(),
    a: item.a || item.answer || '',
  }
}

/** One FAQ row — tap anywhere (question or chevron) to toggle that answer only. */
export function FaqItem({ item, open, onToggle, renderAnswer, answerId }) {
  const { q, a } = faqText(item)
  if (!q) return null

  const panelId = answerId || undefined

  return (
    <div className={`wds-faq-item${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="wds-faq-q"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
      >
        <span>{q}</span>
        <ChevronDown size={18} className="wds-faq-caret" aria-hidden />
      </button>
      {open ? (
        <div className="wds-faq-a" id={panelId} role="region" aria-labelledby={panelId ? `${panelId}-label` : undefined}>
          {renderAnswer ? renderAnswer({ q, a, raw: item }) : <p>{a}</p>}
        </div>
      ) : null}
    </div>
  )
}

/**
 * @param {boolean} singleOpen — when true, only one answer visible at a time (service pages).
 * When false, each question toggles independently (area / blog FAQs).
 */
export default function FaqAccordion({
  items = [],
  singleOpen = false,
  className = '',
  renderAnswer,
}) {
  const [openIndex, setOpenIndex] = useState(-1)
  const [openSet, setOpenSet] = useState(() => new Set())

  if (!items.length) return null

  function isOpen(i) {
    return singleOpen ? openIndex === i : openSet.has(i)
  }

  function toggle(i) {
    if (singleOpen) {
      setOpenIndex((prev) => (prev === i ? -1 : i))
      return
    }
    setOpenSet((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })
  }

  return (
    <div className={`wds-faq-list ${className}`.trim()}>
      {items.map((item, i) => {
        const { q } = faqText(item)
        const panelId = `faq-answer-${i}-${q.slice(0, 24).replace(/\W+/g, '-').toLowerCase()}`
        return (
          <FaqItem
            key={q || i}
            item={item}
            open={isOpen(i)}
            onToggle={() => toggle(i)}
            renderAnswer={renderAnswer}
            answerId={panelId}
          />
        )
      })}
    </div>
  )
}