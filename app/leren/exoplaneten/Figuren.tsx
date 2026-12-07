'use client'

/* Twee figuren die je zelf bedient, plus de ontdekkingstijdlijn.
   - Overgang: schuif een planeet voor een zonachtige ster en zie hoe weinig
     licht er wegvalt. Op schaal, dus de aarde is bijna niet te zien.
   - Wiebel: een planeet trekt haar ster rond een gezamenlijk zwaartepunt; de
     lijn in het spectrum schuift mee naar blauw en rood.
   Beweging draait alleen als de bezoeker dat wil (afspeelknop) en nooit bij
   prefers-reduced-motion. */

import { useEffect, useRef, useState } from 'react'
import { getal, type MethodeSleutel } from '@/lib/exoplaneten'

function useAnimatie(aan: boolean, stap: (dt: number) => void) {
  const ref = useRef(stap)
  ref.current = stap
  useEffect(() => {
    if (!aan) return
    let vorige = performance.now(), id = 0
    const lus = (t: number) => { ref.current(Math.min(0.05, (t - vorige) / 1000)); vorige = t; id = requestAnimationFrame(lus) }
    id = requestAnimationFrame(lus)
    return () => cancelAnimationFrame(id)
  }, [aan])
}

function useMinderBeweging() {
  const [m, setM] = useState(false)
  useEffect(() => { setM(window.matchMedia('(prefers-reduced-motion: reduce)').matches) }, [])
  return m
}

/** Bedekt oppervlak van een cirkel (straal R) door een cirkel (straal r) op afstand d. */
function overlap(R: number, r: number, d: number): number {
  if (d >= R + r) return 0
  if (d <= R - r) return Math.PI * r * r
  const a = r * r * Math.acos((d * d + r * r - R * R) / (2 * d * r))
  const b = R * R * Math.acos((d * d + R * R - r * r) / (2 * d * R))
  const c = 0.5 * Math.sqrt((-d + r + R) * (d + r - R) * (d - r + R) * (d + r + R))
  return a + b - c
}

const PLANEET_KEUZE = [
  { naam: 'Aarde', r: 1 },
  { naam: 'Superaarde', r: 2 },
  { naam: 'Neptunus', r: 3.88 },
  { naam: 'Jupiter', r: 11.21 },
]
const ZON_R = 109.1 // aardstralen

export function Overgang() {
  const [rAarde, setR] = useState(11.21)
  const [t, setT] = useState(0.5)          // 0..1 over de hele doorgang
  const [speelt, setSpeelt] = useState(false)
  const minder = useMinderBeweging()
  useAnimatie(speelt && !minder, dt => setT(v => (v + dt * 0.12) % 1))

  const W = 320, R = 64, cy = 86
  const rp = (rAarde / ZON_R) * R
  const x = -R - rp - 10 + t * (2 * R + 2 * rp + 20)
  const diepte = overlap(R, rp, Math.abs(x)) / (Math.PI * R * R)
  const maxDiepte = (rp / R) ** 2

  /* Lichtcurve: helderheid als functie van t, geschaald op de maximale dip. */
  const N = 120
  const as = Math.max(maxDiepte * 1.25, 0.0001)
  const pad = Array.from({ length: N + 1 }, (_, i) => {
    const ti = i / N
    const xi = -R - rp - 10 + ti * (2 * R + 2 * rp + 20)
    const d = overlap(R, rp, Math.abs(xi)) / (Math.PI * R * R)
    return `${i ? 'L' : 'M'} ${20 + ti * (W - 40)} ${230 + (d / as) * 70}`
  }).join(' ')

  return (
    <figure className="ex-fig pl-plate">
      <p className="pl-label">Probeer het: de overgangsmethode</p>
      <svg viewBox={`0 0 ${W} 316`} className="ex-fig__svg" role="img"
        aria-label={`Een planeet van ${getal(rAarde, 1)} aardstralen voor een zonachtige ster: de ster wordt ${getal(maxDiepte * 100, 3)} procent zwakker.`}>
        <g transform={`translate(${W / 2} ${cy})`}>
          <circle r={R} className="ex-fig__ster" />
          <circle cx={x} r={Math.max(rp, 0.8)} className="ex-fig__planeet" />
        </g>
        <line x1={20} x2={W - 20} y1={230} y2={230} className="ex-fig__nul" />
        <path d={pad} className="ex-fig__curve" />
        <line x1={20 + t * (W - 40)} x2={20 + t * (W - 40)} y1={214} y2={306} className="ex-fig__nu" />
        <text x={20} y={206} className="ex-fig__as">Helderheid van de ster</text>
        <text x={W - 20} y={314} textAnchor="end" className="ex-fig__as">tijd →</text>
      </svg>
      <div className="ex-fig__bedien">
        <div className="pl-seg pl-seg--tap ex-fig__seg" role="group" aria-label="Kies een planeet">
          {PLANEET_KEUZE.map(k => (
            <button key={k.naam} type="button" aria-pressed={rAarde === k.r} onClick={() => setR(k.r)}>{k.naam}</button>
          ))}
        </div>
        <label className="ex-fig__schuif">
          <span className="pl-label">Waar staat de planeet?</span>
          <input type="range" min={0} max={1} step={0.002} value={t} onChange={e => { setSpeelt(false); setT(+e.target.value) }} />
        </label>
        {!minder && (
          <button type="button" className="pl-btn ex-fig__speel" onClick={() => setSpeelt(s => !s)}>
            {speelt ? 'Pauze' : 'Laat bewegen'}
          </button>
        )}
      </div>
      <p className="ex-fig__uitkomst">
        De ster wordt nu <span className="pl-num">{getal(diepte * 100, diepte < 0.001 ? 4 : 3)}%</span> zwakker
        <span className="ex-fig__klein"> (hoogstens {getal(maxDiepte * 100, maxDiepte < 0.001 ? 4 : 2)}%)</span>.
      </p>
      <p className="pl-body-s">
        De aarde voor de zon haalt er maar 0,008% van af: één op de twaalfduizend. Daarom gebruiken
        Kepler en TESS telescopen in de ruimte, die tienduizenden sterren tegelijk jarenlang meten.
        De figuur is op schaal; daarom is de aarde bijna niet te zien.
      </p>
    </figure>
  )
}

const MASSA_KEUZE = [
  { naam: 'Aarde', m: 1 },
  { naam: 'Neptunus', m: 17.1 },
  { naam: 'Jupiter', m: 317.8 },
  { naam: '5 × Jupiter', m: 1589 },
]

function vergelijk(ms: number): string {
  const kmh = ms * 3.6
  if (kmh < 1) return 'trager dan een kruipende baby'
  if (kmh < 7) return 'ongeveer wandeltempo'
  if (kmh < 20) return 'zo snel als een fietser'
  if (kmh < 60) return 'zo snel als een auto in de stad'
  if (kmh < 140) return 'zo snel als een auto op de snelweg'
  return 'sneller dan een hogesnelheidstrein'
}

export function Wiebel() {
  const [m, setM] = useState(317.8)
  const [fase, setFase] = useState(0.6)
  const [speelt, setSpeelt] = useState(false)
  const minder = useMinderBeweging()
  useAnimatie(speelt && !minder, dt => setFase(f => (f + dt * 0.9) % (Math.PI * 2)))

  /* Zonachtige ster, planeet op 1 AE (omlooptijd één jaar). */
  const v = 28.43 * (m / 317.8)                    // m/s
  const W = 320, cx = 160, cy = 100
  const rBaan = 78
  const rSter = Math.min(22, 2 + (m / 1589) * 20)  // overdreven, zie bijschrift
  const px = cx + rBaan * Math.cos(fase), py = cy + rBaan * Math.sin(fase) * 0.42
  const sx = cx - rSter * Math.cos(fase), sy = cy - rSter * Math.sin(fase) * 0.42
  const radiaal = -Math.sin(fase)                  // naar ons toe (+) of van ons af (-)
  const lijn = 160 + radiaal * Math.min(1, v / 140) * 120

  return (
    <figure className="ex-fig pl-plate">
      <p className="pl-label">Probeer het: de wiebelmethode</p>
      <svg viewBox={`0 0 ${W} 300`} className="ex-fig__svg" role="img"
        aria-label={`Een planeet van ${getal(m, 0)} aardmassa's laat een zonachtige ster wiebelen met ${getal(v, 2)} meter per seconde.`}>
        <ellipse cx={cx} cy={cy} rx={rBaan} ry={rBaan * 0.42} className="ex-fig__baan" />
        <ellipse cx={cx} cy={cy} rx={rSter} ry={rSter * 0.42} className="ex-fig__baan" />
        <path d={`M ${cx - 5} ${cy} h 10 M ${cx} ${cy - 5} v 10`} className="ex-fig__zwaartepunt" />
        <circle cx={sx} cy={sy} r={20} className="ex-fig__ster" />
        <circle cx={px} cy={py} r={5} className="ex-fig__planeet" />
        <text x={cx} y={190} textAnchor="middle" className="ex-fig__as">↓ wij kijken van onderen</text>
        <rect x={40} y={222} width={240} height={34} className="ex-fig__spectrum" />
        <line x1={lijn} x2={lijn} y1={222} y2={256} className="ex-fig__lijn" />
        <line x1={160} x2={160} y1={216} y2={262} className="ex-fig__rust" />
        <text x={40} y={278} className="ex-fig__as">← naar blauw</text>
        <text x={280} y={278} textAnchor="end" className="ex-fig__as">naar rood →</text>
        <text x={160} y={210} textAnchor="middle" className="ex-fig__as">spectrum van de ster</text>
      </svg>
      <div className="ex-fig__bedien">
        <div className="pl-seg pl-seg--tap ex-fig__seg" role="group" aria-label="Kies hoe zwaar de planeet is">
          {MASSA_KEUZE.map(k => (
            <button key={k.naam} type="button" aria-pressed={m === k.m} onClick={() => setM(k.m)}>{k.naam}</button>
          ))}
        </div>
        <label className="ex-fig__schuif">
          <span className="pl-label">Waar in de baan?</span>
          <input type="range" min={0} max={Math.PI * 2} step={0.01} value={fase} onChange={e => { setSpeelt(false); setFase(+e.target.value) }} />
        </label>
        {!minder && (
          <button type="button" className="pl-btn ex-fig__speel" onClick={() => setSpeelt(s => !s)}>
            {speelt ? 'Pauze' : 'Laat bewegen'}
          </button>
        )}
      </div>
      <p className="ex-fig__uitkomst">
        De ster wiebelt met <span className="pl-num">{getal(v, v < 1 ? 2 : 1)} m/s</span>
        <span className="ex-fig__klein"> ({getal(v * 3.6, v < 1 ? 2 : 0)} km/u, {vergelijk(v)})</span>.
      </p>
      <p className="pl-body-s">
        Zo werkt het met een planeet op dezelfde afstand als de aarde van de zon. Telescopen meten
        die verschuiving in het sterlicht tot op een paar decimeter per seconde nauwkeurig, van een
        ster op tientallen lichtjaren. De wiebel van de ster is in de figuur sterk vergroot.
      </p>
    </figure>
  )
}

/* ── Tijdlijn: ontdekkingen per jaar, gestapeld per methode ──────────────── */

export type JaarTelling = { jaar: number; n: Record<MethodeSleutel, number>; totaal: number }

const LAGEN: { k: MethodeSleutel; naam: string; o: number }[] = [
  { k: 'transit', naam: 'Overgang', o: 0.9 },
  { k: 'wiebel', naam: 'Wiebel', o: 0.55 },
  { k: 'lens', naam: 'Lens', o: 0.32 },
  { k: 'foto', naam: 'Foto', o: 0.2 },
  { k: 'overig', naam: 'Overig', o: 0.12 },
]

const MIJLPALEN: { jaar: number; tekst: string }[] = [
  { jaar: 1995, tekst: '51 Pegasi b, eerste planeet bij een zonachtige ster' },
  { jaar: 2009, tekst: 'Kepler gelanceerd' },
  { jaar: 2016, tekst: 'Grote Kepler-oogst' },
  { jaar: 2018, tekst: 'TESS gelanceerd' },
]

export function Tijdlijn({ jaren }: { jaren: JaarTelling[] }) {
  const [actief, setActief] = useState<JaarTelling | null>(null)
  const lijst = jaren.filter(j => j.jaar >= 1992)
  const max = Math.max(...lijst.map(j => j.totaal))
  const W = 760, H = 240, L = 34, B = 26, T = 18
  const bw = (W - L - 6) / lijst.length
  const y = (v: number) => H - B - (v / max) * (H - B - T)
  const toon = actief ?? lijst.reduce((a, b) => (b.totaal > a.totaal ? b : a), lijst[0])

  return (
    <figure className="ex-tijd">
      <div className="ex-tijd__doos">
        <svg viewBox={`0 0 ${W} ${H}`} className="ex-tijd__svg" role="img"
          aria-label={`Ontdekte planeten per jaar van ${lijst[0].jaar} tot ${lijst[lijst.length - 1].jaar}. Topjaar ${toon.jaar} met ${toon.totaal} planeten.`}>
          {[0.25, 0.5, 0.75, 1].map(f => (
            <g key={f}>
              <line x1={L} x2={W} y1={y(max * f)} y2={y(max * f)} className="ex-tijd__raster" />
              <text x={L - 6} y={y(max * f) + 4} textAnchor="end" className="ex-tijd__as">{Math.round(max * f)}</text>
            </g>
          ))}
          {lijst.map((j, i) => {
            let basis = 0
            return (
              <g key={j.jaar}
                className="ex-tijd__jaar" data-actief={toon.jaar === j.jaar ? '1' : '0'}
                tabIndex={0} role="button" aria-label={`${j.jaar}: ${j.totaal} planeten`}
                onMouseEnter={() => setActief(j)} onFocus={() => setActief(j)} onClick={() => setActief(j)}>
                <rect x={L + i * bw} y={T} width={bw} height={H - B - T} className="ex-tijd__vang" />
                {LAGEN.map(l => {
                  const n = j.n[l.k]
                  if (!n) return null
                  const y0 = y(basis), y1 = y(basis + n)
                  basis += n
                  return <rect key={l.k} x={L + i * bw + 1} y={y1} width={Math.max(bw - 2, 1)} height={Math.max(y0 - y1, 0.5)} className="ex-tijd__balk" style={{ fillOpacity: l.o }} />
                })}
                {j.jaar % 5 === 0 && <text x={L + i * bw + bw / 2} y={H - 8} textAnchor="middle" className="ex-tijd__as">{j.jaar}</text>}
              </g>
            )
          })}
          {MIJLPALEN.map(mp => {
            const i = lijst.findIndex(j => j.jaar === mp.jaar)
            if (i < 0) return null
            return <path key={mp.jaar} d={`M ${L + i * bw + bw / 2} ${T - 6} v 6`} className="ex-tijd__mijl" />
          })}
        </svg>
      </div>
      <figcaption className="ex-tijd__uitleg">
        <p className="ex-tijd__stand">
          <span className="pl-num ex-tijd__jaartal">{toon.jaar}</span>
          <span><span className="pl-num">{toon.totaal.toLocaleString('nl-NL')}</span> planeten ontdekt
            {MIJLPALEN.find(m => m.jaar === toon.jaar) && <> · {MIJLPALEN.find(m => m.jaar === toon.jaar)!.tekst}</>}
          </span>
        </p>
        <ul className="ex-tijd__legenda">
          {LAGEN.map(l => (
            <li key={l.k}><i style={{ opacity: l.o }} aria-hidden="true" />{l.naam} <span className="pl-num">{toon.n[l.k]}</span></li>
          ))}
        </ul>
      </figcaption>
    </figure>
  )
}
