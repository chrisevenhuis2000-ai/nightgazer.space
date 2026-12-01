'use client'

/* ══════════════════════════════════════════════════════════════════════════
   Hemelweer — het antwoord op "wordt het helder?" voor vannacht.

   Links het oordeel in één zin met de feiten eronder, rechts de uurstrook:
   elk uur van de avondschemer tot de ochtendschemer, met wolken per laag,
   doorzicht, seeing, dauw en de maan. Zo leest een sterrenkijker het weer.
   De rekenregels staan in lib/hemelweer.ts.
   ══════════════════════════════════════════════════════════════════════════ */

import { useEffect, useRef, useState } from 'react'
import { Ico, Tip } from '@/app/_plate/Instruments'
import { type Nacht, type Uur, hhmm, kopzin, moonName, moonWaxing, oordeel } from '@/lib/hemelweer'
import { type Bronnen, type NuMeting, BRONNEN, eensheid, nachtKans, tegenspraak } from '@/lib/hemelbronnen'

export function toon(score: number): string {
  /* zelfde grenzen voor kans en score: 60 en hoger is goed, onder 40 slecht */
  return score >= 60 ? 'var(--pl-good)' : score >= 40 ? 'var(--pl-stamp)' : 'var(--pl-warn)'
}

const tijd = (d: Date | null) => d ? hhmm(d) : '—'

function Staaf({ v, label }: { v: number; label: string }) {
  return (
    <span className="pl-rate" role="img" aria-label={`${label}: ${v} van 5`}>
      {[1, 2, 3, 4, 5].map(i => <i key={i} data-on={i <= v ? '1' : '0'} />)}
    </span>
  )
}

/* Een wolkenlaag als grijswaarde: hoe lichter de cel, hoe dichter de laag. */
function Laag({ v }: { v: number }) {
  return (
    <td className="pl-uur__wolk" style={{ background: `color-mix(in srgb, var(--pl-ink-2) ${Math.round(v * 0.55)}%, transparent)` }}>
      <span>{Math.round(v)}</span>
    </td>
  )
}

/* De nog komende donkere uren: daarover gaat de kans. */
const nogDonker = (n: Nacht, nu: Date) => n.donker.filter(u => u.t.getTime() + 3600e3 > nu.getTime())

/* Een uur als smal blokje: hoe lichter, hoe meer wolken. */
function Strookje({ uren, bron }: { uren: Uur[]; bron: keyof NonNullable<Uur['bron']>['per'] }) {
  return (
    <span className="pl-bron__strook" aria-hidden="true">
      {uren.map(u => {
        const w = u.bron?.per[bron]?.effectief
        return <i key={+u.t} data-leeg={w === undefined ? '1' : '0'} style={w === undefined ? undefined : { opacity: 0.12 + (w / 100) * 0.88 }} />
      })}
    </span>
  )
}

/* De drie bronnen naast elkaar, elk met zijn eigen kans voor vannacht. */
export function BronnenBlok({ n, bronnen, nu }: { n: Nacht; bronnen: Bronnen | null; nu: Date }) {
  const uren = nogDonker(n, nu)
  const tijden = uren.map(u => u.t.getTime())
  const spreidingen = uren.map(u => u.bron).filter(Boolean) as NonNullable<Uur['bron']>[]
  const maxSpr = spreidingen.length ? Math.max(...spreidingen.map(s => s.spreiding)) : 0
  const aantal = spreidingen.length ? Math.max(...spreidingen.map(s => s.aantal)) : 0
  return (
    <div className="pl-bron">
      <div className="pl-bron__kop">
        <Tip label={
          <>
            <span className="pl-label" style={{ display: 'block', marginBottom: 6 }}>Waarom drie bronnen</span>
            Eén weermodel zit er op een gewone avond vaak naast. We leggen drie onafhankelijke
            voorspellingen naast elkaar en rekenen met het gemiddelde. Hoge sluierbewolking
            telt minder zwaar: daardoor zie je de heldere sterren nog.
          </>
        }>
          <span className="pl-label">Drie bronnen</span>
        </Tip>
        {aantal > 0 && <span className="pl-bron__eens" data-oneens={maxSpr > 45 ? '1' : '0'}>{eensheid(maxSpr, aantal)}</span>}
      </div>
      <ul>
        {BRONNEN.map(b => {
          const reeks = bronnen?.reeksen[b.id]
          const k = reeks && tijden.length ? nachtKans({ reeksen: { [b.id]: reeks }, fouten: {} }, tijden) : null
          return (
            <li key={b.id}>
              <span className="pl-bron__naam">{b.naam}<small>{b.wie}</small></span>
              {k ? <Strookje uren={uren} bron={b.id} /> : <span className="pl-bron__strook" aria-hidden="true" />}
              <span className="pl-num pl-live pl-bron__pct" style={{ color: k ? toon(k.kans) : 'var(--pl-ink-3)' }}>
                {k ? `${k.kans}%` : bronnen?.fouten[b.id] ? 'n.b.' : '—'}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* Wat het weerstation in de buurt op dit moment ziet. */
export function NuBlok({ meting, n, nu }: { meting: NuMeting; n: Nacht; nu: Date }) {
  const uurNu = n.uren.find(u => nu >= u.t && nu.getTime() < u.t.getTime() + 3600e3)
  const modellen = uurNu?.bron?.wolk ?? null
  const strijd = modellen !== null && uurNu?.licht !== 'dag' ? tegenspraak(modellen, meting) : null
  return (
    <div className="pl-nu">
      <p>
        <span className="pl-dot pl-live" aria-hidden="true" />
        <span className="pl-label">Nu gemeten · {meting.station}{meting.km > 3 ? ` (${meting.km} km)` : ''}</span>
      </p>
      <strong className="pl-live">{meting.beschrijving}</strong>
      {strijd === 'helderder' && (
        <span className="pl-body-s">
          De modellen zien meer wolken dan het station nu meet. Kijk zelf even omhoog: er zitten
          gaten in. Dit uur en het volgende rekenen we daarom gunstiger.
        </span>
      )}
      {strijd === 'bewolkter' && (
        <span className="pl-body-s">
          Het station meet nu meer wolken dan voorspeld. Geef het een uur: de modellen zien het
          daarna opklaren.
        </span>
      )}
    </div>
  )
}

export function Oordeel({ n, plaats, kp, bijgewerkt, laden, verversen, bronnen, meting, nu }: {
  n: Nacht
  plaats: string
  kp: number | null
  bijgewerkt: Date | null
  laden: boolean
  verversen: () => void
  bronnen: Bronnen | null
  meting: NuMeting | null
  nu: Date
}) {
  const g = n.grenzen
  const midden = new Date(n.avond.getFullYear(), n.avond.getMonth(), n.avond.getDate() + 1)
  const maan = Math.round(n.verlicht * 100)
  const best = n.donker.length ? n.donker.reduce((a, u) => (u.score > a.score ? u : a)) : null
  const dauw = n.donker.some(u => u.dauw)

  return (
    <div className="pl-verdict">
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        <Tip label={
          <>
            <span className="pl-label" style={{ display: 'block', marginBottom: 6 }}>Hoe het oordeel ontstaat</span>
            De kans op een heldere hemel komt uit drie weermodellen samen, over het beste blok
            van drie donkere uren dat nog komt. De kijkscore telt daar regen, doorzicht, seeing
            en maanlicht bij op.
          </>
        }>
          <span className="pl-label">Vannacht · {plaats}</span>
        </Tip>
      </div>

      <p className="pl-verdict__zin">{kopzin(n)}</p>

      <div className="pl-verdict__score">
        <span className="pl-verdict__n pl-num pl-live" style={{ color: toon(n.kans) }}>{n.kans}<small>%</small></span>
        <span className="pl-verdict__wat">kans op een<br />heldere hemel</span>
      </div>
      <div className="pl-meter" style={{ color: toon(n.kans) }} aria-hidden="true">
        <i style={{ transform: `scaleX(${n.kans / 100})` }} />
      </div>
      <p className="pl-verdict__kijk">
        <span className="pl-label">Kijkscore</span>
        <span className="pl-num">{Math.round(n.score / 10)}/10</span>
        <strong style={{ color: toon(n.score) }}>{oordeel(n.score)}</strong>
        {n.verlicht > 0.6 && n.kans >= 60 && <span className="pl-body-s">felle maan</span>}
      </p>

      <BronnenBlok n={n} bronnen={bronnen} nu={nu} />
      {meting && <NuBlok meting={meting} n={n} nu={nu} />}

      <dl className="pl-verdict__rows">
        {([
          ['Beste venster', n.venster ? `${hhmm(n.venster.van)} – ${hhmm(n.venster.tot)}` : best && best.score >= 40 ? `rond ${hhmm(best.t)}` : 'geen', true],
          ['Zon onder · donker', `${tijd(g.zonOnder)} · ${tijd(g.donkerVan)}`, false],
          ['Maan', `${maan}% · ${moonName(n.verlicht, moonWaxing(midden))}`, false],
          ['Maan op / onder', `${tijd(g.maanOp)} / ${tijd(g.maanOnder)}`, false],
          ['Dauw', dauw ? 'kans op dauw, lens afdekken' : 'droog', true],
          ['Kp-index', kp === null ? '—' : `${kp.toFixed(1)}${kp >= 5 ? ' · poollicht mogelijk' : ''}`, kp !== null],
        ] as [string, string, boolean][]).map(([t, v, live]) => (
          <div key={t}>
            <dt className="pl-label">{t}</dt>
            <dd className={`pl-num${live ? ' pl-live' : ''}`} style={{ margin: 0, fontSize: '0.8125rem', textAlign: 'right', color: live ? undefined : 'var(--pl-ink-2)' }}>{v}</dd>
          </div>
        ))}
      </dl>

      <p className="pl-verdict__ververs">
        <span className="pl-dot pl-live" aria-hidden="true" />
        <span className="pl-label pl-num">
          {bijgewerkt ? `Bijgewerkt ${hhmm(bijgewerkt)}` : 'Ophalen…'}
        </span>
        <button type="button" className="pl-loc" onClick={verversen} disabled={laden} style={{ marginLeft: 'auto', height: 30 }}>
          {laden ? 'Bezig…' : 'Ververs'}
        </button>
      </p>

      <a href="#pl-meld" className="pl-read pl-verdict__uitr">
        <span>Seintje als het helder wordt</span>
        <span className="pl-read__rule" aria-hidden="true" />
        <Ico.arrow />
      </a>
    </div>
  )
}

const RIJEN: [string, (u: Uur) => React.ReactNode][] = [
  ['Regen', u => u.regen >= 10 ? `${Math.round(u.regen)}%` : '·'],
  ['Doorzicht', u => <Staaf v={u.doorzicht} label="Doorzicht" />],
  ['Seeing', u => <Staaf v={u.seeing} label="Seeing" />],
  ['Dauw', u => u.dauw ? 'ja' : '·'],
  ['Maan', u => u.maan > 0 ? `${Math.round(u.maan)}°` : '·'],
  ['Temp.', u => `${Math.round(u.temp)}°`],
  ['Wind', u => Math.round(u.wind)],
]

const DETAIL_KEY = 'nightgazer_uur_details'

export function Uurstrook({ n, nu }: { n: Nacht; nu: Date }) {
  const uurNu = (u: Uur) => nu >= u.t && nu.getTime() < u.t.getTime() + 3600e3
  const ref = useRef<HTMLDivElement>(null)
  const [details, setDetails] = useState(false)
  useEffect(() => {
    /* Zelf gekozen telt; anders open op een breed scherm (daar is plek) en
       dicht op de telefoon, waar de kern al lang genoeg is. */
    let k: string | null = null
    try { k = localStorage.getItem(DETAIL_KEY) } catch { /* geen voorkeur */ }
    setDetails(k ? k === '1' : window.matchMedia('(min-width: 1100px)').matches)
  }, [])
  const wissel = () => setDetails(d => {
    try { localStorage.setItem(DETAIL_KEY, d ? '0' : '1') } catch { /* niet erg */ }
    return !d
  })
  /* Op een smal scherm begint de strook bij het huidige uur, niet bij 17:00. */
  const nuIdx = n.uren.findIndex(uurNu)
  useEffect(() => {
    const el = ref.current, th = el?.querySelector<HTMLElement>('thead th[data-nu="1"]')
    if (el && th) el.scrollLeft = Math.max(0, th.offsetLeft - 140)
  }, [nuIdx])
  const heeftBronnen = n.uren.some(u => u.bron)
  return (
    <div className="pl-eph pl-uur" ref={ref}>
      <table>
        <caption>
          <span className="pl-label">Per uur · vannacht</span>
          <span className="pl-uur__legenda" aria-hidden="true">
            <i data-licht="schemer" /> schemer <i data-licht="donker" /> donker
          </span>
          <button type="button" className="pl-uur__meer" aria-expanded={details} onClick={wissel}>
            {details ? 'Minder details' : 'Alle details'}
          </button>
        </caption>
        <thead>
          <tr>
            <th scope="col">Uur</th>
            {n.uren.map(u => (
              <th key={+u.t} scope="col" data-licht={u.licht} data-nu={uurNu(u) ? '1' : '0'}>
                {String(u.t.getHours()).padStart(2, '0')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="pl-uur__score">
            <th scope="row">Kans helder</th>
            {n.uren.map(u => (
              <td key={+u.t} data-nu={uurNu(u) ? '1' : '0'}>
                {u.licht === 'dag' ? <span className="pl-uur__dag">dag</span> : (
                  <span className="pl-uur__blok" style={{ color: toon(u.kans) }} aria-label={`${u.kans}% kans op helder`}>
                    <i style={{ height: `${Math.max(8, u.kans)}%` }} />
                    <b>{u.kans}</b>
                  </span>
                )}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Kijkscore</th>
            {n.uren.map(u => <td key={+u.t} className="pl-live" style={{ color: u.licht === 'dag' ? undefined : toon(u.score) }}>{u.licht === 'dag' ? '·' : Math.round(u.score / 10)}</td>)}
          </tr>
          <tr>
            <th scope="row">Bewolking</th>
            {n.uren.map(u => <Laag key={+u.t} v={u.wolk} />)}
          </tr>
          {heeftBronnen && BRONNEN.map(b => (
            <tr key={b.id} className="pl-uur__bron">
              <th scope="row">{b.kort}</th>
              {n.uren.map(u => {
                const w = u.bron?.per[b.id]?.effectief
                return w === undefined ? <td key={+u.t}>·</td> : <Laag key={+u.t} v={w} />
              })}
            </tr>
          ))}
          {details && (
            <>
              <tr><th scope="row">laag</th>{n.uren.map(u => <Laag key={+u.t} v={u.laag} />)}</tr>
              <tr><th scope="row">midden</th>{n.uren.map(u => <Laag key={+u.t} v={u.midden} />)}</tr>
              <tr><th scope="row">hoog</th>{n.uren.map(u => <Laag key={+u.t} v={u.hoog} />)}</tr>
              {RIJEN.map(([t, f]) => (
                <tr key={t}>
                  <th scope="row">{t}</th>
                  {n.uren.map(u => <td key={+u.t}>{f(u)}</td>)}
                </tr>
              ))}
            </>
          )}
        </tbody>
      </table>
      <p className="pl-uur__voet">
        Bewolking is wat er echt tussen jou en de sterren hangt: het gemiddelde van KNMI, DWD en
        MET Norway, met hoge sluierbewolking minder zwaar geteld, want daardoor zie je de heldere
        sterren nog.{details && ' Laag (onder 2 km) houdt alles tegen, hoog (cirrus) maakt de hemel melkig. Seeing is een schatting uit de straalstroom. Wind in km/u, maan in graden boven de horizon.'}
      </p>
    </div>
  )
}
