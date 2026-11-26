import { useEffect, useState } from 'react'

const LIGHT_SURFACE = [
  '/zeorbit-logo-official.webp?v=10',
  '/zeorbit-logo-official.png?v=10',
  '/zeorbit-logo.png?v=10',
]

/** Cyan wordmark — `mix-blend-mode: lighten` drops the black matte on navy menus. */
const DARK_SURFACE = [
  '/zeorbit-logo-nav.webp?v=12',
  '/zeorbit-logo-nav.png?v=12',
  '/zeorbit-logo-official.webp?v=10',
  '/zeorbit-logo-official.png?v=10',
]

/**
 * Official ZeOrbit mark. Default: dark navy on light surfaces.
 * `onDark`: light/cyan mark for navy mobile menu + dark headers.
 */
export default function Logo({ size = 40, onDark = false, className = '' }) {
  const sources = onDark ? DARK_SURFACE : LIGHT_SURFACE
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    setIdx(0)
  }, [onDark])

  const src = sources[Math.min(idx, sources.length - 1)]
  const width = Math.round(size * 3.45)
  const classes = [className, onDark ? 'zo-logo-on-dark' : ''].filter(Boolean).join(' ')

  return (
    <img
      src={src}
      alt="ZeOrbit"
      className={classes || undefined}
      width={width}
      height={size}
      loading="eager"
      decoding="async"
      onError={() => setIdx((i) => (i + 1 < sources.length ? i + 1 : i))}
      style={{
        height: size,
        width,
        maxWidth: 'min(180px, 48vw)',
        display: 'block',
        objectFit: 'contain',
        objectPosition: 'left center',
      }}
    />
  )
}