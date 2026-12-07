'use client'

/* De planeetkaart: één planeet, uitgelegd zoals een sterrenkijker het wil
   weten. Hoe groot, hoe ver van haar ster, kan er water zijn, en kun je de
   ster vanuit Nederland zelf zien? Elke schatting staat er als schatting bij. */

import {
  METHODE_ZIN, THUIS, besteMaand, bewoonbareZone, celsius, getal, instraling, jaartalTekst,
  lichtjaarTekst, lijktOpAarde, maxHoogte, periodeTekst, soort, sterInBeeld, vertrekjaar, zicht,
  zwaartekracht, type Planeet,
} from '@/lib/exoplaneten'
import { beeldVoor } from '@/lib/exoplaneet-beelden'
import { BeeldVlak, Bijschrift } from './Beelden'

/* ── Grootte naast de aarde (en Jupiter als de planeet groot is) ─────────── */
function Grootte({ p }: { p: Planeet }) {
  const r = p.straal
  if (r == null) {
    return <p className="pl-body-s ex-kaart__leeg">De grootte van deze planeet is niet gemeten. Met de wiebelmethode weet je alleen hoe zwaar ze minstens is.</p>
  }
  const groot = r > 4
  const ref = groot ? { naam: 'Jupiter', r: 11.21 } : { naam: 'Aarde', r: 1 }
  const max = Math.max(r, ref.r)
  const R = 40 // px voor de grootste
  const rp = Math.max(2, (r / max) * R), rr = Math.max(2, (ref.r / max) * R)
  const b = Math.max(220, 2 * rp + 2 * rr + 60)
  return (
    <svg viewBox={`0 0 ${b} ${2 * R + 34}`} className="ex-kaart__grootte" role="img"
      aria-label={`${p.naam} is ${getal(r, 2)} keer zo groot als de aarde${groot ? ` en ${getal(r / 11.21, 2)} keer Jupiter` : ''}.`}>
      <circle cx={rr + 4} cy={R + 4 + (R - rr)} r={rr} className="ex-kaart__ref" />
      <text x={rr + 4} y={2 * R + 28} textAnchor="middle">{ref.naam}</text>
      <circle cx={2 * rr + 40 + rp} cy={R + 4 + (R - rp)} r={rp} className="ex-kaart__bol" />
      <text x={2 * rr + 40 + rp} y={2 * R + 28} textAnchor="middle" className="ex-kaart__bolnaam">{p.naam}</text>
    </svg>
  )
}

/* ── De baan, met de bewoonbare zone als band ───────────────────────────── */
function Baan({ p }: { p: Planeet }) {
  const a = p.afstandAE
  const zone = bewoonbareZone(p)
  if (a == null) return <p className="pl-body-s ex-kaart__leeg">De afstand tot de ster is niet bekend.</p>
  const buiten = Math.max(a, zone?.[1] ?? 0) * 1.12
  /* Toon de aardbaan alleen als die in hetzelfde beeld past; anders Mercurius. */
  const ref = THUIS.filter(t => t.a <= buiten && t.a >= buiten / 40).slice(-2)
  const S = 120, s = (x: number) => (x / buiten) * S
  return (
    <figure className="ex-kaart__baanfig">
      <svg viewBox={`${-S - 6} ${-S - 6} ${2 * S + 12} ${2 * S + 12}`} className="ex-kaart__baan" role="img"
        aria-label={`Baan van ${p.naam}: ${getal(a, 3)} AE van de ster${zone ? `, bewoonbare zone van ${getal(zone[0], 2)} tot ${getal(zone[1], 2)} AE` : ''}.`}>
        {zone && (
          <path className="ex-kaart__zone" fillRule="evenodd"
            d={`M ${s(zone[1])} 0 A ${s(zone[1])} ${s(zone[1])} 0 1 0 ${-s(zone[1])} 0 A ${s(zone[1])} ${s(zone[1])} 0 1 0 ${s(zone[1])} 0 Z M ${s(zone[0])} 0 A ${s(zone[0])} ${s(zone[0])} 0 1 1 ${-s(zone[0])} 0 A ${s(zone[0])} ${s(zone[0])} 0 1 1 ${s(zone[0])} 0 Z`} />
        )}
        {ref.map(t => (
          <g key={t.naam}>
            <circle r={s(t.a)} className="ex-kaart__refbaan" />
            <text x={0} y={-s(t.a) - 3} textAnchor="middle" className="ex-kaart__reftekst">{t.naam}</text>
          </g>
        ))}
        <circle r={s(a)} className="ex-kaart__planeetbaan" />
        <circle r={4} className="ex-kaart__ster" />
        <circle cx={s(a) * Math.cos(-0.7)} cy={s(a) * Math.sin(-0.7)} r={4.5} className="ex-kaart__bol" />
      </svg>
      <figcaption className="ex-kaart__baanlegenda">
        {zone && <span><i className="ex-kaart__zonestaal" aria-hidden="true" /> Bewoonbare zone (schatting)</span>}
        <span><i className="ex-kaart__baanstaal" aria-hidden="true" /> Baan van de planeet</span>
        {ref.length > 0 && <span><i className="ex-kaart__refstaal" aria-hidden="true" /> Ter vergelijking: banen in ons zonnestelsel</span>}
      </figcaption>
    </figure>
  )
}

/* ── Zelf zien ───────────────────────────────────────────────────────────── */
function ZelfZien({ p }: { p: Planeet }) {
  const z = zicht(p.vmag)
  const h = maxHoogte(p.dec)
  const maand = besteMaand(p.ra)
  const beeld = sterInBeeld(p.ster)
  const nooit = h != null && h < 0
  const laag = h != null && h >= 0 && h < 15
  return (
    <div className="ex-zien" data-k={z.k}>
      <p className="pl-label">Zelf de ster zien vanuit Nederland</p>
      <p className="ex-zien__oordeel">
        {nooit ? 'Komt in Nederland nooit boven de horizon' : z.tekst}
      </p>
      <ul className="ex-zien__feiten">
        {beeld && <li>Staat in het sterrenbeeld <b>{beeld.beeld}</b>{beeld.naam !== p.ster ? <> ({beeld.naam})</> : null}</li>}
        {p.vmag != null && <li>Helderheid <span className="pl-num">{getal(p.vmag, 1)}</span> magnitude <span className="ex-zien__klein">(hoe lager, hoe helderder; met het blote oog zie je tot ongeveer 5,5)</span></li>}
        {h != null && !nooit && <li>Komt hoogstens <span className="pl-num">{Math.round(h)}°</span> boven de horizon{laag ? ', dus laag en lastig' : ''}</li>}
        {maand && !nooit && !laag && <li>Rond 22:00 uur op haar hoogst in <b>{maand}</b></li>}
      </ul>
    </div>
  )
}

export function Planeetkaart({ p }: { p: Planeet }) {
  const g = zwaartekracht(p)
  const t = celsius(p.temp)
  const s = instraling(p)
  const jaar = vertrekjaar(p.parsec)
  const aardachtig = lijktOpAarde(p)
  const beeld = sterInBeeld(p.ster)
  const sterNaam = beeld && beeld.naam !== p.ster && !/ /.test(beeld.naam) ? `${beeld.naam} (${p.ster})` : p.ster
  const rijen: [string, React.ReactNode][] = [
    ['Soort', soort(p)],
    ['Grootte', p.straal != null ? <><span className="pl-num">{getal(p.straal, 2)}</span> × de aarde</> : 'Onbekend'],
    ['Massa', p.massa != null ? <><span className="pl-num">{getal(p.massa, p.massa < 10 ? 2 : 0)}</span> × de aarde</> : 'Onbekend'],
    ['Een jaar duurt', periodeTekst(p.periode)],
    ['Afstand tot de ster', p.afstandAE != null ? <><span className="pl-num">{getal(p.afstandAE, 3)}</span> AE <span className="ex-kaart__klein">(aarde–zon = 1)</span></> : 'Onbekend'],
    ['Licht van de ster', s != null ? <><span className="pl-num">{getal(s, s < 10 ? 2 : 0)}</span> × wat de aarde krijgt</> : 'Onbekend'],
    ['Temperatuur', t != null ? <>ongeveer <span className="pl-num">{t}</span> °C <span className="ex-kaart__klein">(zonder broeikaseffect)</span></> : 'Onbekend'],
    ['Zwaartekracht', g != null ? <>ongeveer <span className="pl-num">{getal(g, 1)}</span> × de aarde</> : 'Onbekend'],
  ]
  const foto = beeldVoor(p.naam, p.ster)
  return (
    <article className="ex-kaart pl-plate" aria-labelledby="ex-kaart-kop">
      {foto && (
        <figure className="ex-kaart__beeld">
          <BeeldVlak b={foto} maat="large" />
          <figcaption><Bijschrift b={foto} /></figcaption>
        </figure>
      )}
      <header className="ex-kaart__kop">
        <p className="pl-label">Planeetkaart</p>
        <h3 id="ex-kaart-kop" className="ex-kaart__naam">{p.naam}</h3>
        <p className="pl-body-s">
          Draait rond de ster {sterNaam}
          {p.aantal && p.aantal > 1 ? <>, samen met nog {p.aantal - 1} {p.aantal - 1 === 1 ? 'planeet' : 'planeten'}</> : null}.
          {' '}Afstand tot ons: <b>{lichtjaarTekst(p.parsec)}</b>.
          {aardachtig && <> <span className="ex-kaart__aarde">Klein en rotsachtig, in de bewoonbare zone.</span></>}
        </p>
      </header>

      <div className="ex-kaart__beelden">
        <div>
          <p className="pl-label">Grootte</p>
          <Grootte p={p} />
        </div>
        <div>
          <p className="pl-label">Baan</p>
          <Baan p={p} />
        </div>
      </div>

      <dl className="ex-kaart__feiten">
        {rijen.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>

      <ZelfZien p={p} />

      <footer className="ex-kaart__voet">
        <p className="pl-body-s">
          Ontdekt in <span className="pl-num">{p.jaar ?? '?'}</span> met de {METHODE_ZIN[p.methode] ?? p.methode.toLowerCase()}
          {p.faciliteit ? <> door {p.faciliteit}</> : null}.
          {jaar != null && <> Het licht dat je vanavond van deze ster zou zien, vertrok rond het jaar <span className="pl-num">{jaartalTekst(jaar)}</span>.</>}
        </p>
      </footer>
    </article>
  )
}
