'use client'

/* ══════════════════════════════════════════════════════════════════════════
   Figuren bij de leertool zwarte gaten — /leren/zwarte-gaten/

   Elke figuur rekent met de natuurkunde uit lib/zwarte-gaten.ts. Beweging
   is uitleg, geen versiering: ze loopt alleen terwijl de figuur in beeld is,
   heeft een pauzeknop en start stil bij "verminderde beweging".
   De plaatopbouw (kop, podium, meetwaarden, bediening, onderschrift) leent de
   bestaande .pl-fig-klassen uit plate.css; alles wat nieuw is heet .zg-*.
   ══════════════════════════════════════════════════════════════════════════ */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  AE, B_KRITIEK, afbuiging, BEKEND, C, CYG_X1, G, G_AARDE, LJ, M_ZON, UTRECHT, VOORWERPEN,
  duur, getij, getijAfstand, hawkingT, hoogte, lengte, lichtbaan, maakTabel, nl,
  rs, tijdFactor, uOp, verdampJaar, vOntsnap, wet, woord, type Tabel,
} from '@/lib/zwarte-gaten'

/* ── Klok die alleen loopt als de figuur in beeld is en niet gepauzeerd ── */
export function useFiguur(animeer = true) {
  const ref = useRef<HTMLElement>(null)
  const [playing, setPlaying] = useState(animeer)
  const [visible, setVisible] = useState(false)
  const [t, setT] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(false)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!playing || !visible) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      setT(x => x + dt)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, visible])

  return { ref, t, playing, setPlaying }
}

/* SVG-tekst houdt een echte maat, wat de kolombreedte ook is (--fk). */
function useSchaal() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    const fig = el?.parentElement
    if (!el || !fig) return
    const ro = new ResizeObserver(() => {
      const svg = el.querySelector('svg')
      if (!svg) return
      const w = svg.getBoundingClientRect().width
      const vw = svg.viewBox.baseVal?.width || w
      fig.style.setProperty('--fk', String(Math.min(vw / Math.max(w, 1), 1.7)))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return ref
}

function Plaat({ nr, titel, figRef, playing, onToggle, children, controls, readout, onder }: {
  nr: string
  titel: string
  figRef?: React.RefObject<HTMLElement>
  playing?: boolean
  onToggle?: () => void
  children: ReactNode
  controls?: ReactNode
  readout?: ReactNode
  onder: ReactNode
}) {
  const podium = useSchaal()
  return (
    <figure className="pl-fig zg-fig" ref={figRef}>
      <div className="pl-fig__head">
        <span className="pl-label"><span className="pl-num zg-fig__nr">{nr}</span>{titel}</span>
        {onToggle && (
          <button type="button" className="pl-fig__play" onClick={onToggle} aria-pressed={!playing}>
            {playing ? 'Pauzeer' : 'Speel af'}
          </button>
        )}
      </div>
      <div className="pl-fig__stage" ref={podium}>{children}</div>
      {readout && <div className="pl-fig__read" aria-live="polite">{readout}</div>}
      {controls && <div className="pl-fig__ctrl">{controls}</div>}
      <figcaption>{onder}</figcaption>
    </figure>
  )
}

function Lees({ k, v }: { k: string; v: ReactNode }) {
  return (
    <span className="pl-fig__cell">
      <span className="pl-label">{k}</span>
      <span className="pl-num">{v}</span>
    </span>
  )
}

function Keuze<T extends string>({ label, opties, waarde, kies }: {
  label: string
  opties: { key: T; tekst: string }[]
  waarde: T
  kies: (k: T) => void
}) {
  return (
    <div className="pl-seg pl-seg--tap zg-seg" role="group" aria-label={label}>
      {opties.map(o => (
        <button key={o.key} type="button" aria-pressed={waarde === o.key} onClick={() => kies(o.key)}>{o.tekst}</button>
      ))}
    </div>
  )
}

/* Kleurverloop in de huisstijl: grond → baanblauw → stempel → inkt. */
const STOPS: [number, number, number][] = [
  [14, 16, 34], [24, 95, 165], [181, 212, 244], [250, 252, 255],
]
function verloop(t: number): [number, number, number] {
  const x = Math.min(Math.max(t, 0), 1) * (STOPS.length - 1)
  const i = Math.min(Math.floor(x), STOPS.length - 2)
  const f = x - i
  const a = STOPS[i], b = STOPS[i + 1]
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]
}

/* ══ 0. Het beeld: een zwart gat met schijf, berekend in je browser ═══════ */
let TABEL: Tabel | null = null

export function Portret() {
  const doek = useRef<HTMLCanvasElement>(null)
  const [hoek, setHoek] = useState(80)          // kijkhoek t.o.v. de as van de schijf
  const [klaar, setKlaar] = useState(false)

  useEffect(() => {
    const cv = doek.current
    if (!cv) return
    let stop = false
    const teken = () => {
      if (stop) return
      if (!TABEL) TABEL = maakTabel()
      const tab = TABEL
      const W = cv.width, H = cv.height
      const ctx = cv.getContext('2d')
      if (!ctx) return
      const img = ctx.createImageData(W, H)
      const veld = 30 / W                         // rs per pixel: 30 rs over de breedte
      const inc = (hoek * Math.PI) / 180
      const si = Math.sin(inc), ci = Math.cos(inc)
      const rIn = 3, rUit = 13
      const fmax = Math.pow(1 / rIn, 3) * 0.32
      const g = [14, 16, 34]
      for (let py = 0; py < H; py++) {
        for (let px = 0; px < W; px++) {
          const a = (px - W / 2 + 0.5) * veld
          const bta = -(py - H / 2 + 0.5) * veld
          const b = Math.hypot(a, bta)
          const psi = Math.atan2(bta, a)
          const sp = Math.sin(psi)
          const phi0 = Math.atan2(ci, -sp * si)
          let I = 0
          let gevangen = false
          for (let n = 0; n < 3; n++) {
            const u = uOp(tab, b, phi0 + n * Math.PI)
            if (u >= 1) { gevangen = true; break }
            if (u < 0) break
            const r = 1 / u
            if (r >= rIn && r <= rUit) {
              const F = Math.pow(1 / r, 3) * (1 - Math.sqrt(rIn / r))
              const een = 1 + Math.sqrt(0.5 / (r * r * r)) * b * si * Math.cos(psi)
              const gf = Math.sqrt(Math.max(1 - 1.5 / r, 0.001)) / een
              const rand = Math.min(1, (rUit - r) / 2.5)
              I = (F / fmax) * Math.pow(gf, 4) * rand * rand * (n === 0 ? 1 : 0.9)
              break
            }
          }
          if (!I && !gevangen) {
            const uEind = uOp(tab, b, tab.dphi * (tab.n - 1))
            if (uEind >= 1) gevangen = true
          }
          const o = (py * W + px) * 4
          if (I > 0) {
            const [r, gg, bb] = verloop(Math.pow(I, 0.42))
            img.data[o] = r; img.data[o + 1] = gg; img.data[o + 2] = bb
          } else if (gevangen) {
            img.data[o] = 4; img.data[o + 1] = 5; img.data[o + 2] = 12
          } else {
            img.data[o] = g[0]; img.data[o + 1] = g[1]; img.data[o + 2] = g[2]
          }
          img.data[o + 3] = 255
        }
      }
      ctx.putImageData(img, 0, 0)
      setKlaar(true)
    }
    const id = window.setTimeout(teken, 30)
    return () => { stop = true; window.clearTimeout(id) }
  }, [hoek])

  return (
    <figure className="pl-fig zg-fig zg-portret">
      <div className="pl-fig__head">
        <span className="pl-label"><span className="pl-num zg-fig__nr">00</span>Berekend in je browser</span>
        <span className="pl-label zg-portret__status" aria-live="polite">{klaar ? '' : 'Lichtbanen rekenen…'}</span>
      </div>
      <div className="zg-portret__doek">
        <canvas
          ref={doek}
          width={720}
          height={400}
          role="img"
          aria-label={`Een zwart gat met een schijf van heet gas, bekeken onder ${hoek} graden. Door de gekromde ruimte zie je de achterkant van de schijf als een boog boven en onder het gat.`}
        />
      </div>
      <div className="pl-fig__read">
        <Lees k="Kijkhoek" v={`${hoek}°`} />
        <Lees k="Schijf" v="3 tot 13 rs" />
        <Lees k="Schaduw" v="5,2 rs breed" />
      </div>
      <div className="pl-fig__ctrl">
        <label className="pl-label" htmlFor="zg-hoek">Kijkhoek</label>
        <input id="zg-hoek" type="range" min="10" max="88" step="1" value={hoek}
          onChange={e => setHoek(+e.target.value)} aria-valuetext={`${hoek} graden`} />
        <span className="pl-num pl-fig__val">{hoek}°</span>
      </div>
      <figcaption>
        Elke pixel is een lichtstraal die we terugrekenen langs de gekromde ruimte, zoals Jean-Pierre Luminet in 1979 met de hand deed.
        De boog boven het gat is de achterkant van de schijf: dat licht buigt over het gat heen naar jou. De linkerkant is feller omdat
        het gas daar naar je toe beweegt. Vorm en helderheid zijn berekend; de blauwe kleuren zijn gekozen.
      </figcaption>
    </figure>
  )
}

/* ══ 1. Samenpersen tot het licht niet meer weg kan ═══════════════════════ */
export function Samenpersen() {
  const [key, setKey] = useState('aarde')
  const [p, setP] = useState(0)                   // 0 = ware grootte, 1 = zwart gat
  const v = VOORWERPEN.find(x => x.key === key)!
  const r0 = v.straal, rS = rs(v.massa)
  const R = Math.exp(Math.log(r0) + (Math.log(rS) - Math.log(r0)) * p)
  const ve = Math.min(vOntsnap(v.massa, R), C)
  const frac = ve / C
  const gat = p >= 0.999
  const rPx = 14 + 92 * (1 - p)
  const dichtheid = v.massa / ((4 / 3) * Math.PI * R ** 3)      // kg/m³
  return (
    <Plaat
      nr="01" titel="Pers het samen"
      readout={<>
        <Lees k="Straal" v={lengte(R)} />
        <Lees k="Ontsnappen kost" v={ve > 1000 ? `${woord(ve / 1000)} km/s` : `${nl(ve, 1)} m/s`} />
        <Lees k="Lichtsnelheid" v={`${nl(frac * 100, frac < 0.01 ? 4 : 1)} %`} />
        <Lees k="Eén theelepel weegt" v={`${wet(dichtheid * 5e-6)} kg`} />
      </>}
      controls={<>
        <Keuze label="Kies wat je samenperst" waarde={key} kies={k => { setKey(k); setP(0) }}
          opties={VOORWERPEN.map(o => ({ key: o.key, tekst: o.naam }))} />
        <label className="pl-label" htmlFor="zg-pers">Samenpersen</label>
        <input id="zg-pers" type="range" min="0" max="1" step="0.001" value={p}
          onChange={e => setP(+e.target.value)} aria-valuetext={`straal ${lengte(R)}`} />
      </>}
      onder={gat
        ? <>Nu is {v.uitleg} een zwart gat. Zelfs licht haalt de ontsnappingssnelheid niet meer. De grens heet de <strong>Schwarzschildstraal</strong>: {lengte(rS)}.</>
        : <>Schuif naar rechts. Dezelfde massa in een kleinere bol maakt de zwaartekracht aan het oppervlak sterker, tot ontsnappen sneller moet dan het licht. Voor {v.uitleg} gebeurt dat bij {lengte(rS)}.</>}
    >
      <svg viewBox="0 0 560 240" role="img" aria-label={`${v.naam} samengeperst tot een straal van ${lengte(R)}.`}>
        <circle cx="200" cy="120" r={rPx + 18} className="pl-fig__halo" style={{ opacity: gat ? 0 : 0.12 }} />
        {gat
          ? <circle cx="200" cy="120" r="14" className="pl-fig__hole" />
          : <circle cx="200" cy="120" r={rPx} className="zg-bol" />}
        <circle cx="200" cy="120" r="14" className="zg-rand" />
        <text x="200" y="232" textAnchor="middle" className="pl-fig__t">Niet op schaal</text>
        {/* Meter: ontsnappingssnelheid als deel van c, logaritmisch */}
        <g transform="translate(370 30)">
          <text x="0" y="0" className="pl-fig__t">Ontsnappen</text>
          <rect x="0" y="14" width="24" height="170" className="zg-meter" />
          <rect x="0" y={14 + 170 * (1 - logDeel(frac))} width="24" height={170 * logDeel(frac)} className="zg-meter__vul" />
          {[[1, 'licht'], [1e-2, '1 %'], [1e-4, ''], [1e-6, '']].map(([f, t]) => (
            <g key={String(f)}>
              <line x1="28" x2="36" y1={14 + 170 * (1 - logDeel(f as number))} y2={14 + 170 * (1 - logDeel(f as number))} className="pl-fig__axis" />
              {t && <text x="42" y={18 + 170 * (1 - logDeel(f as number))} className="pl-fig__t">{t}</text>}
            </g>
          ))}
        </g>
      </svg>
    </Plaat>
  )
}
const logDeel = (f: number) => Math.min(Math.max((Math.log10(Math.max(f, 1e-9)) + 9) / 9, 0), 1)

/* ══ 2. Vervang de zon door een zwart gat ═════════════════════════════════ */
export function ZonWeg() {
  const f = useFiguur()
  const [gat, setGat] = useState(false)
  const hoekA = f.t * 0.6
  const cx = 280, cy = 116, R = 92
  return (
    <Plaat
      nr="02" titel="De zon wordt een zwart gat"
      figRef={f.ref} playing={f.playing} onToggle={() => f.setPlaying(x => !x)}
      readout={<>
        <Lees k="Omlooptijd aarde" v="365,25 dagen" />
        <Lees k="Afstand" v="150 miljoen km" />
        <Lees k="Middelpunt" v={gat ? 'horizon 3 km' : 'zon 696.000 km'} />
      </>}
      controls={<Keuze label="Wat staat er in het midden?" waarde={gat ? 'gat' : 'zon'} kies={k => setGat(k === 'gat')}
        opties={[{ key: 'zon', tekst: 'De zon' }, { key: 'gat', tekst: 'Zwart gat, zelfde massa' }]} />}
      onder={gat
        ? 'De aarde draait gewoon door, even snel en even ver. Een zwart gat trekt niet harder dan de ster met dezelfde massa. Alleen het licht en de warmte zijn weg: binnen een paar weken bevriest het oppervlak.'
        : 'Zet de zon om in een zwart gat van precies dezelfde massa. Wat doet de baan van de aarde?'}
    >
      <svg viewBox="0 0 560 236" role="img" aria-label="De aarde draait om het midden van het zonnestelsel, met de zon of een zwart gat van dezelfde massa in het midden.">
        <circle cx={cx} cy={cy} r={R} className="pl-fig__orbit" />
        {gat ? (
          <>
            <circle cx={cx} cy={cy} r="5" className="pl-fig__hole" />
            <text x={cx} y={cy + 26} textAnchor="middle" className="pl-fig__t">3 km breed, hier sterk vergroot</text>
          </>
        ) : (
          <>
            <circle cx={cx} cy={cy} r="26" className="pl-fig__halo" />
            <circle cx={cx} cy={cy} r="13" className="pl-fig__sun" />
          </>
        )}
        <circle cx={cx + R * Math.cos(hoekA)} cy={cy - R * Math.sin(hoekA)} r="6" className="pl-fig__earth" />
      </svg>
    </Plaat>
  )
}

/* ══ 3. Ruimtetijd als trechter, met een knikker in een baan ══════════════ */
export function Trechter() {
  const f = useFiguur()
  const [r, setR] = useState(4)
  const cx = 280, top = 40, s = 23, k = 0.3
  const z = (x: number) => 2 * Math.sqrt(Math.max(x - 1, 0))        // Flamm, in rs
  const diep = (x: number) => top + (z(10) - z(x)) * 22                 // lager = dieper
  const ringen = [1, 1.25, 1.6, 2, 2.6, 3.4, 4.4, 5.6, 7, 8.5, 10]
  const soort = r >= 3 ? 'stabiel' : r > 1.5 ? 'wankel' : 'onmogelijk'
  const vLok = Math.min(Math.sqrt(1 / (2 * (r - 1))), 1)              // gemeten door stilstaande waarnemer
  const omega = Math.sqrt(0.5 / (r * r * r))                          // coördinaattijd, rs = 1
  const fi = f.t * omega * 9
  const mSgr = 4.3e6 * M_ZON
  const T = 2 * Math.PI * Math.sqrt(Math.pow(r * rs(mSgr), 3) / (G * mSgr))
  return (
    <Plaat
      nr="03" titel="Ruimtetijd als trechter"
      figRef={f.ref} playing={f.playing} onToggle={() => f.setPlaying(x => !x)}
      readout={<>
        <Lees k="Baan" v={soort} />
        <Lees k="Snelheid" v={`${nl(vLok * 100, 0)} % van licht`} />
        <Lees k="Rondje om Sgr A*" v={`${nl(T / 60, 0)} min`} />
      </>}
      controls={<>
        <label className="pl-label" htmlFor="zg-baan">Baanstraal</label>
        <input id="zg-baan" type="range" min="1.6" max="9" step="0.05" value={r}
          onChange={e => setR(+e.target.value)} aria-valuetext={`${nl(r, 1)} keer de Schwarzschildstraal`} />
        <span className="pl-num pl-fig__val">{nl(r, 1)} rs</span>
      </>}
      onder={soort === 'stabiel'
        ? <>Buiten 3 keer de horizonstraal kan een knikker eeuwig rondjes draaien. Dichterbij wordt elke baan wankel: het kleinste duwtje en hij valt erin. Rond Sgr A*, het zwarte gat in het hart van de Melkweg, duurt de binnenste stabiele baan ongeveer een halfuur.</>
        : <>Tussen 1,5 en 3 keer de horizonstraal is een rondje nog net mogelijk, maar wankel. Daarom heeft een schijf van gas rond een zwart gat een binnenrand: wat over die rand gaat, valt erin.</>}
    >
      <svg viewBox="0 0 560 250" role="img" aria-label={`Een trechter die laat zien hoe de ruimte rond een zwart gat gekromd is, met een knikker in een ${soort}e baan op ${nl(r, 1)} keer de horizonstraal.`}>
        {[0, 1, 2, 3, 4, 5].map(i => {
          const a = (i / 6) * Math.PI
          const d = ringen.map(x => `${cx + x * s * Math.cos(a)},${diep(x) + x * s * k * Math.sin(a)}`).join(' ')
          const d2 = ringen.map(x => `${cx - x * s * Math.cos(a)},${diep(x) - x * s * k * Math.sin(a)}`).join(' ')
          return <g key={i}><polyline points={d} className="zg-net" /><polyline points={d2} className="zg-net" /></g>
        })}
        {ringen.map(x => (
          <ellipse key={x} cx={cx} cy={diep(x)} rx={x * s} ry={x * s * k} className={x === 1 ? 'zg-horizon' : x === 3.4 ? 'zg-net zg-net--sterk' : 'zg-net'} />
        ))}
        <ellipse cx={cx} cy={diep(3)} rx={3 * s} ry={3 * s * k} className="zg-isco" />
        <ellipse cx={cx} cy={diep(1)} rx={s} ry={s * k} className="zg-gat" />
        <ellipse cx={cx} cy={diep(r)} rx={r * s} ry={r * s * k} className="pl-fig__curve pl-fig__curve--dim" />
        <circle cx={cx + r * s * Math.cos(fi)} cy={diep(r) + r * s * k * Math.sin(fi) - 5} r="6" className="pl-fig__dot" />
        <text x={cx + 3 * s + 8} y={diep(3) + 4} className="pl-fig__t">3 rs</text>
        <text x={cx} y={diep(1) + 30} textAnchor="middle" className="pl-fig__t">Horizon</text>
      </svg>
    </Plaat>
  )
}

/* ══ 4. Licht buigt af ════════════════════════════════════════════════════ */
const WAAIER = [0.8, 1.6, 2.3, 2.58, 2.62, 3.1, 4, 5.2, 6.6]
export function Lichtbuiging() {
  const f = useFiguur()
  const [b, setB] = useState(3.2)
  const waaier = useMemo(() => WAAIER.flatMap(x => [lichtbaan(x), lichtbaan(-x)]), [])
  const eigen = useMemo(() => lichtbaan(b), [b])
  const S = 19, ox = 290, oy = 130
  const pt = ([x, y]: [number, number]) => `${(ox + x * S).toFixed(1)},${(oy - y * S).toFixed(1)}`
  const lijn = (p: [number, number][]) => p.map(pt).join(' ')
  const n = eigen.pad.length
  const fase = (f.t * 0.35) % 1.3
  const foton = eigen.pad[Math.min(Math.floor(fase * n), n - 1)]
  const totaal = useMemo(() => afbuiging(b), [b])
  const graden = totaal === null ? 0 : (totaal * 180) / Math.PI
  const rondjes = graden / 360
  return (
    <Plaat
      nr="04" titel="Licht langs een zwart gat"
      figRef={f.ref} playing={f.playing} onToggle={() => f.setPlaying(x => !x)}
      readout={<>
        <Lees k="Afstand tot lijn" v={`${nl(b, 2)} rs`} />
        <Lees k="Afbuiging" v={totaal === null ? 'ingevangen' : `${nl(graden, 0)}°`} />
        {totaal !== null && rondjes > 0.6 && <Lees k="Rondjes om het gat" v={nl(rondjes, 1)} />}
      </>}
      controls={<>
        <label className="pl-label" htmlFor="zg-b">Lichtstraal</label>
        <input id="zg-b" type="range" min="0.5" max="7" step="0.005" value={b}
          onChange={e => setB(+e.target.value)} aria-valuetext={`${nl(b, 2)} keer de Schwarzschildstraal naast het midden`} />
        <span className="pl-num pl-fig__val">{nl(b, 2)} rs</span>
      </>}
      onder={totaal === null
        ? <>Deze straal komt binnen {nl(B_KRITIEK, 2)} rs van de middellijn en valt erin. Alle stralen binnen die grens verdwijnen. Daarom zie je op de foto van een zwart gat een donkere vlek die ruim twee keer zo breed is als de horizon zelf.</>
        : Math.abs(b - B_KRITIEK) < 0.1
          ? <>Vlak bij de grens draait licht een of meer rondjes om het gat voordat het ontsnapt. Op 1,5 keer de horizonstraal ligt de <strong>fotonsfeer</strong>: daar kan licht (wankel) in een cirkel rondgaan. Die rondjes vormen de dunne heldere ring op de EHT-foto’s.</>
          : <>Ver weg buigt licht een beetje af, zoals rond de zon bij de zonsverduistering van 1919, het eerste bewijs voor Einstein. Schuif de straal dichter naar het gat.</>}
    >
      <svg viewBox="0 0 580 260" role="img" aria-label="Lichtstralen komen van links en buigen af rond een zwart gat; stralen die te dichtbij komen vallen erin.">
        {waaier.map((w, i) => <polyline key={i} points={lijn(w.pad)} className="zg-straal" />)}
        <circle cx={ox} cy={oy} r={1.5 * S} className="zg-foton" />
        <circle cx={ox} cy={oy} r={S} className="pl-fig__hole" />
        <line x1="0" x2={ox - 40} y1={oy - B_KRITIEK * S} y2={oy - B_KRITIEK * S} className="zg-grens" />
        <line x1="0" x2={ox - 40} y1={oy + B_KRITIEK * S} y2={oy + B_KRITIEK * S} className="zg-grens" />
        <text x="6" y={oy - B_KRITIEK * S - 6} className="pl-fig__t">Grens 2,6 rs</text>
        <polyline points={lijn(eigen.pad)} className="zg-straal zg-straal--eigen" />
        {fase < 1 && <circle cx={ox + foton[0] * S} cy={oy - foton[1] * S} r="4" className="pl-fig__dot" />}
        <text x={ox} y={oy + 1.5 * S + 16} textAnchor="middle" className="pl-fig__t">Fotonsfeer</text>
      </svg>
    </Plaat>
  )
}

/* ══ 5. Tijd loopt trager ═════════════════════════════════════════════════ */
function golfkleur(nm: number): string {
  // Ruwe omzetting golflengte → kleur; boven 700 nm wordt het infrarood (donker).
  let r = 0, g = 0, b = 0
  if (nm < 440) { r = (440 - nm) / 60; b = 1 } else if (nm < 490) { g = (nm - 440) / 50; b = 1 }
  else if (nm < 510) { g = 1; b = (510 - nm) / 20 } else if (nm < 580) { r = (nm - 510) / 70; g = 1 }
  else if (nm < 645) { r = 1; g = (645 - nm) / 65 } else { r = 1 }
  const fade = nm > 700 ? Math.max(0, 1 - (nm - 700) / 120) : 1
  const c = (v: number) => Math.round(255 * Math.pow(v * fade, 0.8))
  return `rgb(${c(r)}, ${c(g)}, ${c(b)})`
}

export function Tijdrek() {
  const f = useFiguur()
  const [p, setP] = useState(0.45)
  const r = 1 + Math.pow(10, 1.5 - p * 4.5)             // 32 rs tot 1,00003 rs
  const fac = tijdFactor(r)
  const z = 1 / fac - 1
  const nm = 530 * (1 + z)
  const hand = (t: number) => {
    const a = (t * Math.PI) / 3                           // één rondje per 6 seconden
    return [Math.sin(a), -Math.cos(a)]
  }
  const [jx, jy] = hand(f.t)
  const [sx, sy] = hand(f.t * fac)
  const uurHier = 1 / fac
  return (
    <Plaat
      nr="05" titel="Twee klokken"
      figRef={f.ref} playing={f.playing} onToggle={() => f.setPlaying(x => !x)}
      readout={<>
        <Lees k="Afstand" v={`${nl(r, r < 1.01 ? 5 : 2)} rs`} />
        <Lees k="1 uur bij de sonde" v={uurHier < 48 ? `${nl(uurHier, 2)} uur bij jou` : duur(uurHier / 8766) + ' bij jou'} />
        <Lees k="Groen licht komt aan als" v={nm > 760 ? `${woord(nm / 1000, 1)} µm, infrarood` : `${nl(nm, 0)} nm`} />
      </>}
      controls={<>
        <label className="pl-label" htmlFor="zg-tijd">Sonde laten zakken</label>
        <input id="zg-tijd" type="range" min="0" max="1" step="0.001" value={p}
          onChange={e => setP(+e.target.value)} aria-valuetext={`${nl(r, 3)} keer de Schwarzschildstraal`} />
      </>}
      onder={r < 1.5
        ? <>Zo dicht bij de horizon staat de klok van de sonde voor jou bijna stil, en zijn groene lamp is rood en daarna onzichtbaar geworden. Voor de sonde zelf loopt alles normaal: tijd is niet kapot, hij is relatief.</>
        : <>Je laat een sonde met een klok en een groene lamp aan een kabel naar het gat zakken. Hoe dieper, hoe trager zijn klok tikt, gezien vanaf jouw ruimteschip. Ook de aarde doet dit: GPS-satellieten lopen 45 microseconde per dag vóór op klokken op de grond.</>}
    >
      <svg viewBox="0 0 560 230" role="img" aria-label={`Twee klokken: die van jou ver weg en die van de sonde, die ${nl(uurHier, 2)} keer trager loopt.`}>
        {[[150, 'Jij, ver weg', jx, jy, '#EEF2FB'], [410, 'De sonde', sx, sy, golfkleur(nm)]].map(([x, t, hx, hy, kleur]) => (
          <g key={String(t)}>
            <circle cx={x as number} cy="104" r="66" className="zg-klok" />
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * 2 * Math.PI
              return <line key={i} x1={(x as number) + 58 * Math.sin(a)} y1={104 - 58 * Math.cos(a)} x2={(x as number) + 64 * Math.sin(a)} y2={104 - 64 * Math.cos(a)} className="pl-fig__axis" />
            })}
            <line x1={x as number} y1="104" x2={(x as number) + 54 * (hx as number)} y2={104 + 54 * (hy as number)} className="zg-wijzer" />
            <circle cx={x as number} cy="104" r="5" style={{ fill: kleur as string }} className="zg-lamp" />
            <text x={x as number} y="204" textAnchor="middle" className="pl-fig__t">{t as string}</text>
          </g>
        ))}
      </svg>
    </Plaat>
  )
}

/* ══ 6. Spaghettificatie ══════════════════════════════════════════════════ */
const MASSA_KNOPPEN = [
  { key: 'cyg', tekst: 'Cygnus X-1', m: 21.2 },
  { key: 'sgr', tekst: 'Sgr A*', m: 4.3e6 },
  { key: 'm87', tekst: 'M87*', m: 6.5e9 },
]
export function Spaghetti() {
  const [lm, setLm] = useState(Math.log10(21.2))
  const mZ = Math.pow(10, lm)
  const m = mZ * M_ZON
  const rS = rs(m)
  const pijn = getijAfstand(m, 10 * G_AARDE)                  // 10 g verschil hoofd-voeten
  const buiten = pijn > rS
  const opHorizon = getij(m, rS) / G_AARDE
  // Tekening: as van midden (links) naar 1,4 × de grootste van de twee
  const max = Math.max(rS, pijn) * 1.35
  const X = (r: number) => 40 + (r / max) * 480
  const rek = buiten ? 1 : 0
  return (
    <Plaat
      nr="06" titel="Uitgerekt als spaghetti"
      readout={<>
        <Lees k="Horizon" v={lengte(rS)} />
        <Lees k="Dodelijk uitrekken vanaf" v={lengte(pijn)} />
        <Lees k="Op de horizon" v={opHorizon < 0.01 ? `${wet(opHorizon * 1000, 1)} milli-g` : opHorizon < 1e4 ? `${nl(opHorizon, opHorizon < 1 ? 2 : 0)} g` : `${wet(opHorizon, 1)} g`} />
      </>}
      controls={<>
        <label className="pl-label" htmlFor="zg-massa">Massa</label>
        <input id="zg-massa" type="range" min="0.5" max="10" step="0.01" value={lm}
          onChange={e => setLm(+e.target.value)} aria-valuetext={`${woord(mZ)} zonsmassa`} />
        <span className="pl-num pl-fig__val">{woord(mZ)} M☉</span>
        <div className="pl-seg pl-seg--tap zg-seg" role="group" aria-label="Kies een bekend zwart gat">
          {MASSA_KNOPPEN.map(k => (
            <button key={k.key} type="button" aria-pressed={Math.abs(lm - Math.log10(k.m)) < 0.005} onClick={() => setLm(Math.log10(k.m))}>{k.tekst}</button>
          ))}
        </div>
      </>}
      onder={buiten
        ? <>Bij een zwart gat van {woord(mZ)} zonsmassa’s word je al {lengte(pijn - rS)} vóór de horizon uit elkaar getrokken: het verschil in zwaartekracht tussen je hoofd en je voeten wordt meer dan tien keer je eigen gewicht.</>
        : <>Bij een superzwaar gat merk je op de horizon niets bijzonders: het verschil tussen hoofd en voeten is daar {opHorizon < 0.01 ? 'kleiner dan een duizendste' : `zo’n ${nl(opHorizon, 2)} keer`} je gewicht. Pas diep binnen de horizon word je uitgerekt, en dan is er geen weg terug.</>}
    >
      <svg viewBox="0 0 560 200" role="img" aria-label={`Afstand tot het midden: de horizon ligt op ${lengte(rS)}, dodelijk uitrekken begint op ${lengte(pijn)}.`}>
        <rect x="40" y="50" width={X(rS) - 40} height="80" className="zg-binnen" />
        <line x1={X(rS)} x2={X(rS)} y1="40" y2="140" className="zg-horizonlijn" />
        <text x={X(rS) + (X(rS) < 120 ? 6 : -6)} y="34" textAnchor={X(rS) < 120 ? 'start' : 'end'} className="pl-fig__t">Horizon</text>
        <line x1={X(pijn)} x2={X(pijn)} y1="40" y2="140" className="zg-pijnlijn" />
        <text x={X(pijn) + (X(pijn) > 400 ? -6 : 6)} y="156" textAnchor={X(pijn) > 400 ? 'end' : 'start'} className="pl-fig__t">10 g verschil</text>
        <line x1="40" x2="540" y1="170" y2="170" className="pl-fig__axis" />
        <text x="40" y="190" className="pl-fig__t">Midden</text>
        <text x="540" y="190" textAnchor="end" className="pl-fig__t">{lengte(max)}</text>
        {/* Een poppetje op de pijngrens, uitgerekt langs de valrichting */}
        <g transform={`translate(${X(pijn) + 22} 90) scale(${1 + rek * 0.9} ${1 - rek * 0.35})`}>
          <circle cx="-14" cy="0" r="5" className="zg-pop" />
          <line x1="-9" x2="10" y1="0" y2="0" className="zg-poplijn" />
          <line x1="10" x2="18" y1="0" y2="-6" className="zg-poplijn" />
          <line x1="10" x2="18" y1="0" y2="6" className="zg-poplijn" />
          <line x1="-2" x2="4" y1="0" y2="-8" className="zg-poplijn" />
          <line x1="-2" x2="4" y1="0" y2="8" className="zg-poplijn" />
        </g>
      </svg>
    </Plaat>
  )
}

/* ══ 7a. Op schaal: de EHT-zwarte gaten naast ons zonnestelsel ════════════ */
const BANEN_AE = [
  { n: 'Mercurius', a: 0.387 }, { n: 'Aarde', a: 1 }, { n: 'Mars', a: 1.524 },
  { n: 'Neptunus', a: 30.07 }, { n: 'Voyager 1', a: 170 },
]
export function OpSchaal() {
  const [wie, setWie] = useState<'sgr' | 'm87'>('m87')
  const m = (wie === 'm87' ? 6.5e9 : 4.3e6) * M_ZON
  const rH = rs(m) / AE                                     // straal horizon in AE
  const rSch = rH * B_KRITIEK                               // straal schaduw
  const zicht = wie === 'm87' ? 42 : 52                     // µas, ringdiameter
  const max = wie === 'm87' ? 360 : 1.7
  const S = 108 / max
  const banen = BANEN_AE.filter(b => b.a < max * 1.02 && b.a * S > 4)
  return (
    <Plaat
      nr="07" titel="Op schaal naast het zonnestelsel"
      readout={<>
        <Lees k="Horizon, middellijn" v={`${nl(rH * 2, rH < 1 ? 2 : 0)} AE`} />
        <Lees k="Schaduw" v={`${nl(rSch * 2, rSch < 1 ? 2 : 0)} AE`} />
        <Lees k="Ring aan de hemel" v={`${zicht} µboogsec`} />
      </>}
      controls={<Keuze label="Kies een zwart gat" waarde={wie} kies={setWie}
        opties={[{ key: 'm87', tekst: 'M87*' }, { key: 'sgr', tekst: 'Sgr A*' }]} />}
      onder={wie === 'm87'
        ? 'De horizon van M87* is ruim vier keer zo groot als de baan van Neptunus. Alle planeten zouden er ruim in passen, en Voyager 1, het verste ruimtevaartuig, ook.'
        : 'De horizon van Sgr A* past binnen de baan van Mercurius. Toch weegt dit gat 4,3 miljoen keer zoveel als de zon.'}
    >
      <svg viewBox="0 0 560 240" role="img" aria-label={`Het zwarte gat ${wie === 'm87' ? 'M87*' : 'Sgr A*'} op schaal naast de banen van planeten.`}>
        {banen.map(b => (
          <g key={b.n}>
            <circle cx="280" cy="120" r={b.a * S} className="pl-fig__orbit" />
            <text x={280 + b.a * S * 0.71 + 4} y={120 - b.a * S * 0.71 - 4} className="pl-fig__t">{b.n}</text>
          </g>
        ))}
        <circle cx="280" cy="120" r={rSch * S} className="zg-foton" />
        <circle cx="280" cy="120" r={rH * S} className="pl-fig__hole" />
        <text x="280" y="236" textAnchor="middle" className="pl-fig__t">Stippellijn: de schaduw · zwart: de horizon</text>
      </svg>
    </Plaat>
  )
}

/* ══ 7b. De eerste zwaartekrachtgolf als geluid ═══════════════════════════ */
/* GW150914 benaderd met de chirp-formule uit de algemene relativiteit (eerste
   orde): f(τ) = (1/π) · (5 / 256τ)^(3/8) · (G𝓜/c³)^(-5/8), met een
   chirpmassa van 30 zonsmassa’s zoals de detectoren hem zagen. */
const TM = 30 * 4.925e-6
const fVan = (tau: number) => (1 / Math.PI) * Math.pow(5 / (256 * tau), 3 / 8) * Math.pow(TM, -5 / 8)
const tauVan = (f: number) => (5 / 256) * Math.pow(Math.PI * f, -8 / 3) * Math.pow(TM, -5 / 3)
const F0 = 32, F1 = 250
const DUUR = tauVan(F0) - tauVan(F1)

function chirpSample(t: number): number {
  // t van 0 tot DUUR + 0,03 (uitsterven)
  const tauEnd = tauVan(F1)
  if (t <= DUUR) {
    const tau = tauVan(F0) - t
    const f = fVan(tau)
    // fase: ∫2πf dt = -2 (5 TM)^(-5/8) τ^(5/8) · …; we gebruiken de gesloten vorm
    const fase = -2 * Math.pow(tau / (5 * TM), 5 / 8)
    return Math.pow(f / F1, 2 / 3) * Math.cos(fase)
  }
  const d = t - DUUR
  const fase = -2 * Math.pow(tauEnd / (5 * TM), 5 / 8) + 2 * Math.PI * F1 * d
  return Math.exp(-d / 0.004) * Math.cos(fase)
}

export function Chirp() {
  const [speelt, setSpeelt] = useState<null | 'echt' | 'traag'>(null)
  const pad = useMemo(() => {
    const N = 900, tot = DUUR + 0.02
    const pts: string[] = []
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * tot
      pts.push(`${(20 + (i / N) * 520).toFixed(1)},${(95 - 70 * chirpSample(t)).toFixed(1)}`)
    }
    return pts.join(' ')
  }, [])

  const speel = (wijze: 'echt' | 'traag') => {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const rek = wijze === 'traag' ? 8 : 1
    const sr = ctx.sampleRate
    const tot = DUUR + 0.03
    const len = Math.ceil(tot * rek * sr) + Math.ceil(0.3 * sr)
    const buf = ctx.createBuffer(1, len, sr)
    const d = buf.getChannelData(0)
    // tijd uitrekken met behoud van toonhoogte: de fase loopt op de echte frequentie
    let fase = 0
    for (let i = 0; i < len; i++) {
      const t = i / sr / rek
      let f: number, amp: number
      if (t <= DUUR) { f = fVan(tauVan(F0) - t); amp = Math.pow(f / F1, 2 / 3) }
      else if (t <= tot) { f = F1; amp = Math.exp(-(t - DUUR) / 0.004) }
      else { f = F1; amp = 0 }
      fase += (2 * Math.PI * f) / sr
      const inzet = Math.min(1, i / (0.01 * sr))
      d[i] = 0.5 * amp * inzet * Math.sin(fase)
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.connect(ctx.destination)
    src.start()
    setSpeelt(wijze)
    src.onended = () => { setSpeelt(null); ctx.close() }
  }

  return (
    <Plaat
      nr="08" titel="GW150914: twee zwarte gaten botsen"
      readout={<>
        <Lees k="Massa’s" v="36 + 29 M☉" />
        <Lees k="Toon" v={`${F0} → ${F1} Hz`} />
        <Lees k="Duur" v={`${nl(DUUR, 2)} s`} />
      </>}
      controls={<>
        <button type="button" className="pl-btn" onClick={() => speel('echt')} disabled={!!speelt}>
          {speelt === 'echt' ? 'Speelt…' : 'Laat horen'}
        </button>
        <button type="button" className="pl-btn" onClick={() => speel('traag')} disabled={!!speelt}>
          {speelt === 'traag' ? 'Speelt…' : '8 keer zo traag'}
        </button>
      </>}
      onder={<>Op 14 september 2015 trilde de ruimte zelf door de detectoren van LIGO: een golf die in 0,2 seconde steeg in toon, een <strong>chirp</strong>. Wat je hoort en ziet is nagebootst met Einsteins formule en de gemeten massa’s. De ruwe meting zit vol ruis; deze lijn laat zien wat erin verstopt zat.</>}
    >
      <svg viewBox="0 0 560 180" role="img" aria-label="De golfvorm van GW150914: een trilling die sneller en sterker wordt en dan plots stopt.">
        <line x1="20" x2="540" y1="95" y2="95" className="pl-fig__axis" />
        <polyline points={pad} className="pl-fig__curve" />
        <text x="20" y="170" className="pl-fig__t">0 s</text>
        <text x="540" y="170" textAnchor="end" className="pl-fig__t">{nl(DUUR + 0.02, 2)} s · botsing</text>
      </svg>
    </Plaat>
  )
}

/* ══ 7c. Kaart van bekende zwarte gaten ═══════════════════════════════════ */
export function Kaart() {
  const [sel, setSel] = useState(4)
  const X = (lj: number) => 78 + ((Math.log10(lj) - 3) / (8 - 3)) * 450
  const Y = (m: number) => 200 - ((Math.log10(m) - 0.5) / (10 - 0.5)) * 170
  const g = BEKEND[sel]
  return (
    <Plaat
      nr="09" titel="Bekende zwarte gaten"
      readout={<>
        <Lees k={g.naam} v={`${woord(g.massa)} M☉`} />
        <Lees k="Afstand" v={`${woord(g.afstand)} lichtjaar`} />
        <Lees k="Sterrenbeeld" v={g.waar} />
      </>}
      controls={
        <div className="zg-kies" role="group" aria-label="Kies een zwart gat">
          {BEKEND.map((b, i) => (
            <button key={b.naam} type="button" className="zg-kies__k" aria-pressed={i === sel} onClick={() => setSel(i)}>{b.naam}</button>
          ))}
        </div>
      }
      onder={<>{g.hoe} <a href={g.bronUrl} target="_blank" rel="noopener noreferrer" className="zg-bron">Bron: {g.bron}</a></>}
    >
      <svg viewBox="0 0 560 254" role="img" aria-label="Grafiek van bekende zwarte gaten: afstand tegen massa, allebei logaritmisch.">
        {[3, 4, 5, 6, 7, 8].map(e => (
          <g key={e}>
            <line x1={X(10 ** e)} x2={X(10 ** e)} y1="24" y2="204" className="zg-raster" />
            <text x={X(10 ** e)} y="222" textAnchor="middle" className="pl-fig__t">{['1000', '10.000', '100.000', '1 mln', '10 mln', '100 mln'][e - 3]}</text>
          </g>
        ))}
        {[1, 4, 7, 10].map(e => (
          <g key={e}>
            <line x1="78" x2="528" y1={Y(10 ** e)} y2={Y(10 ** e)} className="zg-raster" />
            <text x="70" y={Y(10 ** e) + 4} textAnchor="end" className="pl-fig__t">{['10', '10.000', '10 mln', '10 mld'][[1, 4, 7, 10].indexOf(e)]}</text>
          </g>
        ))}
        <text x="528" y="246" textAnchor="end" className="pl-fig__t">Afstand in lichtjaar →</text>
        <text x="78" y="16" className="pl-fig__t">↑ Massa (zon = 1)</text>
        {BEKEND.map((b, i) => (
          <g key={b.naam} className="zg-stip" onClick={() => setSel(i)}>
            <circle cx={X(b.afstand)} cy={Y(b.massa)} r={i === sel ? 7 : 4.5} className={i === sel ? 'zg-stip__aan' : 'zg-stip__uit'} />
          </g>
        ))}
        <text x={X(g.afstand) + (g.afstand > 1e6 ? -10 : 10)} y={Y(g.massa) - 10} textAnchor={g.afstand > 1e6 ? 'end' : 'start'} className="zg-stip__naam">{g.naam}</text>
      </svg>
    </Plaat>
  )
}

/* ══ 8. Hawking-straling ══════════════════════════════════════════════════ */
const LEEFTIJD_HEELAL = 1.38e10
const MAAN = 7.342e22
export function Hawking() {
  const [lm, setLm] = useState(Math.log10(M_ZON))
  const m = Math.pow(10, lm)
  const T = hawkingT(m)
  const t = verdampJaar(m)
  const kouder = T < 2.725
  const X = (jaar: number) => 30 + ((Math.log10(jaar) + 20) / (110)) * 500
  const vergelijk = m > 1e29 ? `${woord(m / M_ZON)} zonsmassa` : m > 1e21 ? `${nl(m / MAAN, m / MAAN < 10 ? 2 : 0)} maanmassa` : `${wet(m, 1)} kg`
  return (
    <Plaat
      nr="10" titel="Verdampende zwarte gaten"
      readout={<>
        <Lees k="Massa" v={vergelijk} />
        <Lees k="Temperatuur" v={T < 1 ? `${wet(T, 1)} K` : `${wet(T, 1)} K`} />
        <Lees k="Verdampt na" v={duur(t)} />
      </>}
      controls={<>
        <label className="pl-label" htmlFor="zg-hawk">Massa</label>
        <input id="zg-hawk" type="range" min="8" max="40" step="0.05" value={lm}
          onChange={e => setLm(+e.target.value)} aria-valuetext={vergelijk} />
      </>}
      onder={kouder
        ? <>Een zwart gat van deze massa is kouder dan de nagloed van de oerknal (2,7 K). Het vangt dus meer straling op dan het uitzendt en groeit nog. Verdampen begint pas als het heelal verder is afgekoeld.</>
        : t < LEEFTIJD_HEELAL
          ? <>Zo’n klein zwart gat zou al verdampt zijn binnen de leeftijd van het heelal en eindigen in een flits van gammastraling. Mochten er in de oerknal zulke kleine gaten ontstaan zijn, dan zoeken telescopen naar die flitsen. Gevonden is er nog geen.</>
          : <>Warmer dan de achtergrondstraling, dus het verliest langzaam massa. Maar nog steeds veel te traag om ooit te meten.</>}
    >
      <svg viewBox="0 0 560 130" role="img" aria-label={`Tijdlijn: dit zwarte gat verdampt na ${duur(t)}.`}>
        <line x1="30" x2="530" y1="64" y2="64" className="pl-fig__axis" />
        {[-10, 10, 30, 50, 70, 90].map(e => (
          <g key={e}>
            <line x1={X(10 ** e)} x2={X(10 ** e)} y1="58" y2="70" className="pl-fig__axis" />
            <text x={X(10 ** e)} y="88" textAnchor="middle" className="pl-fig__t">10{e < 0 ? '⁻' : ''}{String(Math.abs(e)).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')}</text>
          </g>
        ))}
        <line x1={X(LEEFTIJD_HEELAL)} x2={X(LEEFTIJD_HEELAL)} y1="30" y2="64" className="zg-pijnlijn" />
        <text x={X(LEEFTIJD_HEELAL)} y="24" textAnchor="middle" className="pl-fig__t">Leeftijd heelal</text>
        <circle cx={Math.min(Math.max(X(t), 30), 530)} cy="64" r="7" className="pl-fig__dot" />
        <text x="530" y="118" textAnchor="end" className="pl-fig__t">Jaren tot verdampt</text>
      </svg>
    </Plaat>
  )
}

/* ══ Zelf de plek zien: Cygnus X-1 boven Nederland ═══════════════════════ */
export function CygnusNu() {
  const [nu, setNu] = useState<Date | null>(null)
  useEffect(() => {
    setNu(new Date())
    const id = window.setInterval(() => setNu(new Date()), 60_000)
    return () => window.clearInterval(id)
  }, [])
  if (!nu) return <p className="pl-body-s">Hoogte boven Nederland wordt berekend…</p>
  const h = hoogte(CYG_X1.ra, CYG_X1.dec, UTRECHT.lat, UTRECHT.lon, nu)
  const avond = [18, 20, 22, 0].map(u => {
    const d = new Date(nu)
    // uren in Nederlandse tijd: neem het uur in Amsterdam en zet het op u
    const ams = Number(new Intl.DateTimeFormat('nl-NL', { hour: 'numeric', hour12: false, timeZone: 'Europe/Amsterdam' }).format(d))
    d.setMinutes(0, 0, 0)
    let delta = u - ams
    if (u === 0 && delta < 0) delta += 24
    d.setTime(d.getTime() + delta * 3600_000)
    return { u, h: hoogte(CYG_X1.ra, CYG_X1.dec, UTRECHT.lat, UTRECHT.lon, d) }
  })
  return (
    <div className="zg-cyg">
      <p className="zg-cyg__nu">
        <span className="pl-label">Nu boven Utrecht</span>
        <span className="pl-num pl-live zg-cyg__h">{h > 0 ? `${nl(h, 0)}°` : 'onder de horizon'}</span>
      </p>
      <ul className="zg-cyg__rij" aria-label="Hoogte van Cygnus X-1 vanavond">
        {avond.map(a => (
          <li key={a.u}>
            <span className="pl-label">{String(a.u).padStart(2, '0')}:00</span>
            <span className="pl-num">{a.h > 0 ? `${nl(a.h, 0)}°` : 'onder'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* Lichtjaar en AE ook uitlenen aan de pagina */
export { LJ, AE }
