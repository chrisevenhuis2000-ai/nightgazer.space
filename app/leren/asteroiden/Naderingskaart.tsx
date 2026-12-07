'use client'

// De maanafstandladder: elke nadering als stip op een liniaal van 0 tot 20
// maanafstanden, per dag een regel. Daaronder hetzelfde als grootboek.

import { useMemo, useState } from 'react'
import type { Nadering, Object_ } from './types'
import {
  dagSleutel, datumKort, getal, grootte, grootteMidden, grootteTekst, kmTekst, ldTekst, maanafstand, naamKort, tijdKort,
} from './opmaak'

export type Venster = 'week' | 'maand' | 'terug'

export const VENSTERS: { id: Venster; label: string }[] = [
  { id: 'week',  label: 'Komende 7 dagen' },
  { id: 'maand', label: 'Komende 30 dagen' },
  { id: 'terug', label: 'Afgelopen week' },
]

const MAX_LD = 20
/** Wortelschaal: de drukte vlak bij de aarde krijgt ruimte, 20 LD blijft in beeld. */
export const xVan = (ld: number) => Math.sqrt(Math.min(ld, MAX_LD) / MAX_LD) * 100

const STREPEN: { ld: number; label: string; kort: string }[] = [
  { ld: 35_786 / 384_400, label: 'Satellieten', kort: 'Sat.' },
  { ld: 1, label: 'De maan', kort: 'Maan' },
  { ld: 5, label: '5×', kort: '5×' },
  { ld: 10, label: '10×', kort: '10×' },
  { ld: 20, label: '20 maanafstanden', kort: '20×' },
]

export function inVenster(naderingen: Nadering[], venster: Venster, nu: Date): Nadering[] {
  const t = nu.getTime()
  const dag = 86_400_000
  const [van, tot] = venster === 'terug' ? [t - 7 * dag, t] : [t, t + (venster === 'week' ? 7 : 30) * dag]
  return naderingen.filter(n => { const x = Date.parse(n.tijd); return x >= van && x < tot })
}

function dagen(venster: Venster, nu: Date): string[] {
  const uit: string[] = []
  const n = venster === 'maand' ? 30 : 7
  for (let k = 0; k < n; k++) {
    const d = new Date(nu.getTime() + (venster === 'terug' ? -(n - 1 - k) : k) * 86_400_000)
    uit.push(dagSleutel(d))
  }
  return uit
}

function stipMaat(m: number | null): number {
  if (!m) return 8
  // 5 m → 7 px, 50 m → 13 px, 500 m → 22 px
  return Math.max(7, Math.min(24, 7 + Math.log10(Math.max(m, 5) / 5) * 7.5))
}

export default function Naderingskaart({
  naderingen, objecten, venster, nu, gekozen, kies,
}: {
  naderingen: Nadering[]
  objecten: Record<string, Object_>
  venster: Venster
  nu: Date
  gekozen: string | null
  kies: (des: string) => void
}) {
  const lijst = useMemo(() => inVenster(naderingen, venster, nu), [naderingen, venster, nu])
  const perDag = useMemo(() => {
    const m = new Map<string, Nadering[]>()
    for (const d of dagen(venster, nu)) m.set(d, [])
    for (const n of lijst) m.get(dagSleutel(n.tijd))?.push(n)
    return m
  }, [lijst, venster, nu])
  const vandaag = dagSleutel(nu)
  const [alles, setAlles] = useState(false)
  const gesorteerd = useMemo(() => [...lijst].sort((a, b) => a.au - b.au), [lijst])
  const zichtbaar = alles ? gesorteerd : gesorteerd.slice(0, 10)

  return (
    <div className="as-kaart">
      <div className="as-ladder pl-plate" role="group" aria-label="Naderingen op de maanafstandladder">
        <div className="as-ladder__kop" aria-hidden="true">
          <span className="as-ladder__aarde">Aarde</span>
          {STREPEN.map(s => (
            <span key={s.ld} className="as-ladder__streep-l" style={{ left: `${xVan(s.ld)}%` }}>
              <span className="as-lang">{s.label}</span><span className="as-kort">{s.kort}</span>
            </span>
          ))}
        </div>
        <div className="as-ladder__veld">
          {STREPEN.map(s => (
            <span key={s.ld} className="as-ladder__streep" style={{ left: `${xVan(s.ld)}%` }} aria-hidden="true" />
          ))}
          {[...perDag.entries()].map(([dag, rij]) => (
            <div key={dag} className="as-rij" data-vandaag={dag === vandaag ? '1' : undefined}>
              <span className="as-rij__dag pl-num">
                {dag === vandaag ? <span className="pl-live">vandaag</span> : datumKort(dag + 'T12:00:00Z')}
              </span>
              <div className="as-rij__baan">
                {rij.map(n => {
                  const g = grootte(n, objecten[n.des])
                  const px = stipMaat(grootteMidden(g))
                  const ld = maanafstand(n.au)
                  return (
                    <button
                      key={n.des + n.tijd}
                      type="button"
                      className="as-stip"
                      data-gekozen={gekozen === n.des ? '1' : undefined}
                      data-binnen={ld < 1 ? '1' : undefined}
                      data-rechts={xVan(ld) > 62 ? '1' : undefined}
                      style={{ left: `${xVan(ld)}%`, width: px, height: px }}
                      onClick={() => kies(n.des)}
                      aria-pressed={gekozen === n.des}
                      aria-label={`${naamKort(n.naam)}: ${ldTekst(n.au)} maanafstanden, ${grootteTekst(g)}, ${datumKort(n.tijd)} ${tijdKort(n.tijd)}`}
                    >
                      <span className="as-stip__naam">{naamKort(n.naam)}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="as-ladder__voet pl-body-s">
          Elke stip is een planetoïde op het moment dat hij het dichtst bij de aarde is. Hoe groter de stip, hoe groter de rots.
          De schaal loopt niet gelijkmatig: dichtbij de aarde is ze uitgerekt, zodat de scheervluchten niet op één hoop liggen.
        </p>
      </div>

      <div className="as-boek">
        {lijst.length === 0 ? (
          <p className="pl-body-s as-boek__leeg">In dit venster komt niets binnen twintig maanafstanden. Dat gebeurt zelden: kijk bij een ander venster.</p>
        ) : (
          <table className="as-tabel">
            <caption className="pl-label">Gesorteerd van dichtbij naar ver</caption>
            <thead>
              <tr>
                <th scope="col" className="pl-label">Moment</th>
                <th scope="col" className="pl-label">Planetoïde</th>
                <th scope="col" className="pl-label as-r">Afstand</th>
                <th scope="col" className="pl-label as-r as-opt">Grootte</th>
                <th scope="col" className="pl-label as-r as-opt">Snelheid</th>
              </tr>
            </thead>
            <tbody>
              {zichtbaar.map(n => {
                const g = grootte(n, objecten[n.des])
                return (
                  <tr key={n.des + n.tijd} data-gekozen={gekozen === n.des ? '1' : undefined} onClick={() => kies(n.des)}>
                    <td className="pl-num as-tabel__t">{datumKort(n.tijd)} <span className="as-dim">{tijdKort(n.tijd)}</span></td>
                    <td>
                      <button type="button" className="as-tabel__naam" aria-pressed={gekozen === n.des} onClick={e => { e.stopPropagation(); kies(n.des) }}>
                        {naamKort(n.naam)}
                      </button>
                      {objecten[n.des]?.pha && <span className="as-merk" title="Potentieel gevaarlijk object">PHA</span>}
                    </td>
                    <td className="pl-num as-r">{ldTekst(n.au)} <span className="as-dim">LD</span><span className="as-tabel__km">{kmTekst(n.au)}</span></td>
                    <td className="pl-num as-r as-opt">{grootteTekst(g)}</td>
                    <td className="pl-num as-r as-opt">{n.kms ? `${getal(n.kms, 1)} km/s` : '–'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
        {gesorteerd.length > 10 && (
          <button type="button" className="pl-btn as-boek__meer" onClick={() => setAlles(a => !a)} aria-expanded={alles}>
            {alles ? 'Toon alleen de tien dichtste' : `Toon alle ${gesorteerd.length}`}
          </button>
        )}
      </div>
    </div>
  )
}
