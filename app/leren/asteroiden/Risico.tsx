'use client'

// De Sentry-lijst van NASA: objecten waarvan een inslag in de komende eeuw(en)
// nog niet helemaal is uitgesloten. Gesorteerd op de Palermo-schaal.

import type { SentryRij } from './types'
import { getal, meterTekst, naamKort } from './opmaak'

function kansTekst(p: number): string {
  if (p <= 0) return '–'
  const n = 1 / p
  if (n >= 1e6) return `1 op ${getal(Math.round(n / 1e6))} miljoen`
  if (n >= 1e4) return `1 op ${getal(Math.round(n / 1000) * 1000)}`
  return `1 op ${getal(Math.round(n))}`
}

export default function Risico({ lijst }: { lijst: SentryRij[] }) {
  const hoogsteTorino = Math.max(0, ...lijst.map(r => r.ts ?? 0))
  return (
    <div className="as-risico">
      <div className="as-risico__uitleg">
        <div className="as-torino pl-plate" aria-label={`De hoogste Torino-waarde op dit moment is ${hoogsteTorino}`}>
          <span className="pl-label">Torinoschaal nu</span>
          <div className="as-torino__schaal" aria-hidden="true">
            {Array.from({ length: 11 }, (_, k) => (
              <span key={k} className="as-torino__vak" data-nu={k === hoogsteTorino ? '1' : undefined}>{k}</span>
            ))}
          </div>
          <p className="pl-body-s">
            {hoogsteTorino === 0
              ? 'Alles staat op 0: geen enkel bekend object vormt een reële dreiging.'
              : 'Een 1 betekent: verdient aandacht van sterrenkundigen, geen reden tot zorg. Meestal zakt zo’n object na nieuwe metingen terug naar 0.'}
          </p>
        </div>
        <p className="pl-body-s">
          De <strong>Torinoschaal</strong> (0 tot 10) is gemaakt om aan het publiek uit te leggen hoe ernstig een mogelijke inslag is.
          De <strong>Palermoschaal</strong> is voor de vakwereld: onder −2 is een object minder zorgwekkend dan de gewone achtergrond
          van inslagen die altijd kan gebeuren. Bijna alle objecten hieronder zitten daar ver onder.
        </p>
      </div>

      <div>
      <table className="as-tabel as-tabel--risico">
        <caption className="pl-label">Sentry-lijst van NASA/JPL, hoogste Palermo-waarde eerst</caption>
        <thead>
          <tr>
            <th scope="col" className="pl-label">Object</th>
            <th scope="col" className="pl-label">Jaren</th>
            <th scope="col" className="pl-label as-r">Kans</th>
            <th scope="col" className="pl-label as-r as-opt">Grootte</th>
            <th scope="col" className="pl-label as-r as-opt">Palermo</th>
          </tr>
        </thead>
        <tbody>
          {lijst.slice(0, 12).map(r => (
            <tr key={r.des}>
              <td>{naamKort(r.naam)}</td>
              <td className="pl-num">{r.jaren?.replace(/^(\d+)-\1$/, '$1').replace('-', '–') ?? '–'}</td>
              <td className="pl-num as-r">{r.kans !== null ? kansTekst(r.kans) : '–'}</td>
              <td className="pl-num as-r as-opt">{r.diam ? meterTekst(r.diam * 1000) : '–'}</td>
              <td className="pl-num as-r as-opt">{r.ps !== null ? getal(r.ps, 2) : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="pl-body-s as-risico__noot">
        Let bij een grote kans ook op de grootte. Een rots kleiner dan zo’n 25 meter valt in de dampkring uiteen
        en wordt hooguit een felle vuurbal, zoals hieronder.
      </p>
      </div>
    </div>
  )
}
