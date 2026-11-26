import { brandConfig, isHgBrand } from '../config/brand'

export default function Logo({ size = 40, onDark = false }) {
  if (isHgBrand()) {
    const width = Math.round(size * 3)
    return (
      <img
        src={brandConfig.logoDark}
        alt={brandConfig.logoAlt}
        width={width}
        height={size}
        loading="eager"
        decoding="async"
        style={{
          height: size,
          width: 'auto',
          maxWidth: 'min(200px, 48vw)',
          display: 'block',
          objectFit: 'contain',
        }}
      />
    )
  }
  const src = onDark ? '/zeorbit-logo-nav.png?v=8' : '/zeorbit-logo.png?v=9'
  const aspect = onDark ? 632 / 180 : 1010 / 293
  return (
    <img
      src={src}
      alt="ZeOrbit"
      width={Math.round(size * aspect)}
      height={size}
      loading="eager"
      decoding="async"
      style={{
        height: size,
        width: 'auto',
        display: 'block',
        maxWidth: 'min(220px, 48vw)',
        objectFit: 'contain',
      }}
    />
  )
}