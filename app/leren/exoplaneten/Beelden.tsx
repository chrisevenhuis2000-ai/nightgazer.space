'use client'

/* Echte NASA-beelden op de exoplaneetpagina. Elk beeld zegt wat het is:
   illustratie, echte foto of echte meting, met de maker erbij. */

import { BEROEMD, ECHT, SOORT_LABEL, beeldUrl, type Beeld } from '@/lib/exoplaneet-beelden'

export function Bijschrift({ b }: { b: Beeld }) {
  return (
    <span className="ex-beeld__bij" data-soort={b.soort}>
      <b>{SOORT_LABEL[b.soort]}</b> · {b.credit}
    </span>
  )
}

export function BeeldVlak({ b, maat = 'medium', className = '' }: { b: Beeld; maat?: 'small' | 'medium' | 'large'; className?: string }) {
  return (
    <span className={`pl-emulsion ex-beeld ${b.soort === 'meting' ? 'ex-beeld--meting' : ''} ${className}`}>
      <img src={beeldUrl(b, maat)} alt={b.alt} loading="lazy" decoding="async" />
    </span>
  )
}

export function Beroemd({ onKies }: { onKies: (naam: string) => void }) {
  return (
    <ul className="ex-beroemd">
      {BEROEMD.map(x => (
        <li key={x.planeet}>
          <button type="button" className="ex-beroemd__k" onClick={() => onKies(x.planeet)}>
            <BeeldVlak b={x.beeld} />
            <span className="ex-beroemd__t">
              <Bijschrift b={x.beeld} />
              <span className="ex-beroemd__kop">{x.titel}</span>
              <span className="pl-body-s">{x.zin}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function EchtGezien({ onKies }: { onKies: (naam: string) => void }) {
  return (
    <div className="ex-echt">
      {ECHT.map(x => (
        <figure key={x.titel} className="ex-echt__f">
          <BeeldVlak b={x.beeld} maat="large" />
          <figcaption className="ex-echt__t">
            <Bijschrift b={x.beeld} />
            <span className="ex-echt__kop">{x.titel}</span>
            <span className="pl-body-s">{x.tekst}</span>
            {x.planeet && (
              <button type="button" className="ex-link ex-echt__knop" onClick={() => onKies(x.planeet!)}>
                Bekijk {x.planeet} in de zoeker →
              </button>
            )}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}
