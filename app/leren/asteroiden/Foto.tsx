import { BEELD, type Beeld } from './beelden'

const BEELD_EERST = BEELD.populatie

/** Een NASA-beeld met de emulsie-art-direction van de site en een bijschrift. */
export default function Foto({ b, className = '', verhouding = '16 / 10' }: { b: Beeld; className?: string; verhouding?: string }) {
  return (
    <figure className={`as-foto ${className}`}>
      <div className={`pl-emulsion as-foto__beeld${b.passend ? ' as-foto__beeld--passend' : ''}${b.kleur ? ' pl-emulsion--kleur' : ''}`} style={{ aspectRatio: verhouding }}>
        <img src={b.src} alt={b.alt} loading={b === BEELD_EERST ? "eager" : "lazy"} decoding="async" />
      </div>
      <figcaption className="as-foto__bij">
        <span className="pl-body-s">{b.onderschrift}</span>
        <span className="as-foto__credit">Beeld: {b.credit}</span>
      </figcaption>
    </figure>
  )
}
