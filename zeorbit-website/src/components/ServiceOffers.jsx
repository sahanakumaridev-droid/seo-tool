import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Reveal } from './premium/Reveal'

export default function ServiceOffers({ items, onCta }) {
  return (
    <div className="wds-offers">
      {items.map((item, index) => (
        <section
          key={item.id}
          id={item.id}
          className={`wds-offer${index % 2 ? ' is-flip is-snow' : ''}`}
          aria-labelledby={`${item.id}-title`}
        >
          <div className="cz-rail wds-offer-grid">
            <Reveal className="wds-offer-copy" eager>
              <p className="cz-kicker">{item.kicker || item.title}</p>
              <h2 id={`${item.id}-title`}>{item.title}</h2>
              <p>{item.copy}</p>
              {item.points?.length ? (
                <ul className="wds-offer-points">
                  {item.points.map((point) => (
                    <li key={point}>
                      <CheckCircle2 size={16} strokeWidth={2.2} />
                      {point}
                    </li>
                  ))}
                </ul>
              ) : null}
              {item.link ? (
                <Link
                  to={item.link.href}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    marginTop: 16,
                    maxWidth: 420,
                    padding: '14px 16px',
                    borderRadius: 16,
                    border: '1px solid #e6e6e8',
                    background: '#fff',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <span>
                    <strong style={{ display: 'block' }}>{item.link.label}</strong>
                    <span style={{ display: 'block', marginTop: 4, color: '#6b7280', fontSize: 14 }}>{item.link.blurb}</span>
                  </span>
                  <ArrowRight size={16} />
                </Link>
              ) : null}
              {item.note ? (
                <p style={{ margin: '14px 0 0', color: '#6b7280', fontSize: 14 }}>{item.note}</p>
              ) : null}
              {item.href ? (
                <Link className="cz-btn-solid" to={item.href}>
                  {item.cta}
                  <ArrowRight size={16} strokeWidth={2.4} />
                </Link>
              ) : (
                <button type="button" className="cz-btn-solid" onClick={onCta}>
                  {item.cta}
                  <ArrowRight size={16} strokeWidth={2.4} />
                </button>
              )}
            </Reveal>
            <Reveal className={`wds-offer-media${item.id === 'platforms' ? ' is-dashboard' : ''}`} eager>
              <img src={item.image} alt="" width={item.id === 'platforms' ? 1024 : undefined} height={item.id === 'platforms' ? 771 : undefined} loading="lazy" decoding="async" />
            </Reveal>
          </div>
        </section>
      ))}
    </div>
  )
}
