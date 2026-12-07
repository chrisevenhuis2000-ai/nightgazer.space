'use client'

/* ══════════════════════════════════════════════════════════════════════════
   Figuren bij de leertool snaartheorie

   Elke figuur laat één idee zien dat je anders alleen zou lezen. Beweging is
   uitleg, geen versiering, dus:
   - de klok loopt alleen als de figuur in beeld is;
   - elke bewegende figuur heeft een pauzeknop;
   - bij "verminder beweging" begint alles stil, de bediening werkt gewoon.
   Het rekenwerk staat in lib/snaartheorie.ts en is getest.
   ══════════════════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  LADDER, tredeBij, macht, DINGEN, kwantumGrens, zwartGatGrens, kruispunt,
  openSnaar, geslotenSnaar, relatieveMassa, cassini, broekRand, calabiYau,
  THEORIEEN, BRUGGEN, type Vlak,
} from '@/lib/snaartheorie'

const INK = '#EEF2FB', INK2 = '#9AA6C8', INK3 = '#868EB4', STAMP = '#B5D4F4', ORBIT = '#185FA5'
const PLATE = '#15182F', GROUND = '#0E1022', RULE = '#272C50', WARN = '#E0685A', GOOD = '#4FD39B'

/* ── Gedeelde klok ─────────────────────────────────────────────────────── */

function useMinderBeweging() {
  const [minder, setMinder] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return
    setMinder(mq.matches)
    const f = () => setMinder(mq.matches)
    mq.addEventListener?.('change', f)
    return () => mq.removeEventListener?.('change', f)
  }, [])
  return minder
}

/** Loopt een functie per frame zolang `aan` en het element in beeld is. */
function useLus(ref: React.RefObject<HTMLElement>, aan: boolean, frame: (dt: number) => void) {
  const f = useRef(frame)
  f.current = frame
  const zicht = useRef(false)
  const [inBeeld, setInBeeld] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { zicht.current = e.isIntersecting; setInBeeld(e.isIntersecting) }, { rootMargin: '60px' })
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
  useEffect(() => {
    if (!aan || !inBeeld) return
    let raf = 0, vorige = performance.now()
    const tik = (nu: number) => {
      raf = requestAnimationFrame(tik)
      const dt = Math.min(0.05, (nu - vorige) / 1000)
      vorige = nu
      f.current(dt)
    }
    raf = requestAnimationFrame(tik)
    return () => cancelAnimationFrame(raf)
  }, [aan, inBeeld])
}

/** Canvas op echte pixels; geeft de css-breedte en -hoogte terug. */
function useCanvas(ref: React.RefObject<HTMLCanvasElement>, opnieuw: () => void) {
  const maat = useRef({ w: 0, h: 0, dpr: 1 })
  const f = useRef(opnieuw)
  f.current = opnieuw
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ro = new ResizeObserver(() => {
      const r = c.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      c.width = Math.round(r.width * dpr)
      c.height = Math.round(r.height * dpr)
      maat.current = { w: r.width, h: r.height, dpr }
      f.current()
    })
    ro.observe(c)
    return () => ro.disconnect()
  }, [ref])
  return maat
}

/* ── Lijst van een figuur ──────────────────────────────────────────────── */

export function Fig({ titel, children, bediening, uitlezing, onderschrift, pauze, figRef, breed }: {
  titel: string
  children: ReactNode
  bediening?: ReactNode
  uitlezing?: ReactNode
  onderschrift: ReactNode
  pauze?: { loopt: boolean; zet: (v: boolean) => void }
  figRef?: React.RefObject<HTMLElement>
  breed?: boolean
}) {
  return (
    <figure className={`st-fig pl-plate${breed ? ' st-fig--breed' : ''}`} ref={figRef}>
      <div className="st-fig__kop">
        <span className="pl-label">{titel}</span>
        {pauze && (
          <button type="button" className="st-knopje" onClick={() => pauze.zet(!pauze.loopt)} aria-pressed={!pauze.loopt}>
            {pauze.loopt ? 'Pauzeer' : 'Speel af'}
          </button>
        )}
      </div>
      <div className="st-fig__beeld">{children}</div>
      {uitlezing && <div className="st-fig__lees">{uitlezing}</div>}
      {bediening && <div className="st-fig__bed">{bediening}</div>}
      <figcaption className="st-fig__ond">{onderschrift}</figcaption>
    </figure>
  )
}

function Lees({ k, v, live }: { k: string; v: ReactNode; live?: boolean }) {
  return (
    <span className="st-lees">
      <span className="pl-label">{k}</span>
      <span className={`st-lees__v${live ? ' pl-live' : ''}`}>{v}</span>
    </span>
  )
}

function Keuze<T extends string | number>({ label, opties, waarde, zet }: {
  label: string; opties: { w: T; t: string }[]; waarde: T; zet: (w: T) => void
}) {
  return (
    <div className="st-keuze" role="group" aria-label={label}>
      <span className="pl-label">{label}</span>
      <div className="pl-seg st-seg">
        {opties.map(o => (
          <button key={String(o.w)} type="button" aria-pressed={o.w === waarde} onClick={() => zet(o.w)}>{o.t}</button>
        ))}
      </div>
    </div>
  )
}

/* ══ Kopbeeld: een gesloten snaar, belicht als een fotografische plaat ═══ */

export function KopSnaar() {
  const fig = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const minder = useMinderBeweging()
  const t = useRef(0)

  const lus = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, tijd: number, alpha: number) => {
    const R = Math.min(w, h) * 0.3
    ctx.beginPath()
    for (let i = 0; i <= 240; i++) {
      const th = (i / 240) * Math.PI * 2
      const d = 0.16 * geslotenSnaar(2, th, tijd) + 0.11 * geslotenSnaar(3, th + 0.7, tijd * 0.9) + 0.06 * geslotenSnaar(5, th + 2, tijd * 0.8)
      const r = R * (1 + d)
      const x = w / 2 + r * Math.cos(th), y = h / 2 + r * Math.sin(th) * 0.92
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y)
    }
    ctx.strokeStyle = `rgba(181, 212, 244, ${alpha})`
    ctx.stroke()
  }, [])

  const teken = useCallback((nieuw: boolean) => {
    const c = cv.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const { w, h, dpr } = maat.current
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (nieuw || minder) {
      ctx.fillStyle = PLATE
      ctx.fillRect(0, 0, w, h)
    }
    ctx.lineWidth = 1.25
    if (minder) {
      /* Stil beeld: een meervoudige belichting van twaalf momenten. */
      for (let k = 0; k < 12; k++) lus(ctx, w, h, k * 0.32, 0.1 + (k === 11 ? 0.8 : 0))
      return
    }
    /* Elke frame wordt de plaat een beetje "ontwikkeld": oude sporen vervagen. */
    ctx.fillStyle = 'rgba(21, 24, 47, 0.07)'
    ctx.fillRect(0, 0, w, h)
    lus(ctx, w, h, t.current, 0.9)
  }, [lus, minder])

  const maat = useCanvas(cv, () => teken(true))
  useEffect(() => { teken(true) }, [teken])
  useLus(fig, !minder, dt => { t.current += dt * 0.6; teken(false) })

  return (
    <div className="st-kopbeeld" ref={fig} aria-hidden="true">
      <canvas ref={cv} />
    </div>
  )
}

/* ══ 1. Kaart: waar de twee theorieën elkaar raken ═══════════════════════ */

const KX0 = -32, KX1 = 56, KY0 = -38, KY1 = 30
const KW = 640, KH = 460, KM = { l: 56, r: 16, t: 16, b: 44 }
const kx = (lm: number) => KM.l + ((lm - KX0) / (KX1 - KX0)) * (KW - KM.l - KM.r)
const ky = (lr: number) => KH - KM.b - ((lr - KY0) / (KY1 - KY0)) * (KH - KM.t - KM.b)

export function Kaart() {
  const [kies, setKies] = useState<number | null>(null)
  const k = kruispunt()
  const lijn = (f: (m: number) => number) => {
    const p: string[] = []
    for (let lm = KX0; lm <= KX1; lm += 1) p.push(`${kx(lm).toFixed(1)},${ky(Math.log10(f(10 ** lm))).toFixed(1)}`)
    return p
  }
  const kw = lijn(kwantumGrens), zg = lijn(zwartGatGrens)
  const hoek = { x: kx(k.lm), y: ky(k.lr) }
  const bodem = ky(KY0)
  const sel = kies === null ? null : DINGEN[kies]

  return (
    <Fig
      titel="Kaart van alles: massa tegen grootte"
      uitlezing={sel ? (
        <p className="st-kaartinfo"><b>{sel.naam}.</b> {sel.uitleg}</p>
      ) : (
        <p className="st-kaartinfo">Tik op een punt voor uitleg.</p>
      )}
      onderschrift={<>Echte massa&apos;s en groottes. Onder de blauwe lijn is iets te klein om nog op één plek te zitten (kwantummechanica). Onder de rode lijn zou het een zwart gat zijn (relativiteit). De lijnen kruisen bij de Planckschaal: daar heb je allebei tegelijk nodig, en daar houden ze allebei op te werken.</>}
    >
      <svg viewBox={`0 0 ${KW} ${KH}`} className="st-svg" role="img" aria-label="Grafiek van massa tegen grootte, met de kwantumgrens en de zwart-gat-grens die elkaar kruisen bij de Planckschaal.">
        {/* Raster per tien decaden */}
        {[-30, -20, -10, 0, 10, 20, 30, 40, 50].map(lm => (
          <g key={`x${lm}`}>
            <line x1={kx(lm)} x2={kx(lm)} y1={KM.t} y2={bodem} stroke={RULE} strokeWidth="1" />
            <text x={kx(lm)} y={KH - KM.b + 18} className="st-as" textAnchor="middle">{macht(lm)}</text>
          </g>
        ))}
        {[-30, -20, -10, 0, 10, 20].map(lr => (
          <g key={`y${lr}`}>
            <line x1={KM.l} x2={KW - KM.r} y1={ky(lr)} y2={ky(lr)} stroke={RULE} strokeWidth="1" />
            <text x={KM.l - 8} y={ky(lr) + 4} className="st-as" textAnchor="end">{macht(lr)}</text>
          </g>
        ))}
        <text x={(KW + KM.l) / 2} y={KH - 6} className="st-as st-as--t" textAnchor="middle">massa in kilogram →</text>
        <text x={14} y={(KH - KM.b) / 2} className="st-as st-as--t" textAnchor="middle" transform={`rotate(-90 14 ${(KH - KM.b) / 2})`}>grootte in meter →</text>

        <defs><clipPath id="st-kaartvak"><rect x={KM.l} y={KM.t} width={KW - KM.l - KM.r} height={bodem - KM.t} /></clipPath></defs>
        {/* Verboden gebieden */}
        <g clipPath="url(#st-kaartvak)">
        <polygon points={`${kw.join(' ')} ${kx(KX1)},${bodem} ${kx(KX0)},${bodem}`} fill={ORBIT} opacity="0.22" />
        <polygon points={`${zg.join(' ')} ${kx(KX1)},${bodem} ${kx(KX0)},${bodem}`} fill={WARN} opacity="0.13" />
        <polyline points={kw.join(' ')} fill="none" stroke={STAMP} strokeWidth="1.5" />
        <polyline points={zg.join(' ')} fill="none" stroke={WARN} strokeWidth="1.5" />
        </g>
        <text x={kx(-30)} y={ky(-35)} className="st-zone">te klein: kwantumwaas</text>
        <text x={kx(28)} y={ky(-16)} className="st-zone st-zone--warn">te zwaar: zwart gat</text>

        {/* Het kruispunt */}
        <circle cx={hoek.x} cy={hoek.y} r="9" fill="none" stroke={INK} strokeWidth="1.25" />
        <circle cx={hoek.x} cy={hoek.y} r="2.5" fill={INK} />
        <text x={hoek.x + 14} y={hoek.y + 4} className="st-hoek">Planckschaal</text>

        {DINGEN.map((d, i) => {
          const x = kx(Math.log10(d.m)), y = ky(Math.log10(d.r))
          const aan = kies === i
          const links = Math.log10(d.m) > 40 || d.naam === 'Aarde'
          return (
            <g key={d.naam} className="st-punt" role="button" tabIndex={0} aria-pressed={aan} aria-label={d.naam}
              onClick={() => setKies(aan ? null : i)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setKies(aan ? null : i) } }}>
              <rect x={x - 14} y={y - 14} width="28" height="28" fill="transparent" />
              <rect x={x - 4} y={y - 4} width="8" height="8" className="st-punt__m" data-aan={aan ? '1' : '0'} />
              <text x={links ? x - 9 : x + 9} y={y - 7} className="st-punt__t" textAnchor={links ? 'end' : 'start'}>{d.naam}</text>
            </g>
          )
        })}
      </svg>
    </Fig>
  )
}

/* ══ 2. Machten van tien: van een meter naar de Plancklengte ═════════════ */

export function Machten() {
  const [e, setE] = useState(0)
  const nu = useRef(0)
  const doel = useRef<number | null>(null)
  const ref = useRef<HTMLElement>(null)
  const minder = useMinderBeweging()
  const [glijdt, setGlijdt] = useState(false)
  const zetE = (x: number) => { nu.current = x; setE(x) }

  useLus(ref, glijdt, dt => {
    if (doel.current === null) return
    const d = doel.current - nu.current
    if (Math.abs(d) < 0.02) { zetE(doel.current); doel.current = null; setGlijdt(false); return }
    zetE(nu.current + d * Math.min(1, dt * 4.5))
  })

  const ga = (naar: number) => {
    if (minder) { zetE(naar); return }
    doel.current = naar
    setGlijdt(true)
  }

  const trede = tredeBij(e)
  const fl = Math.floor(e)
  const W = 400
  const vierkanten = [fl - 1, fl, fl + 1].map(k => ({ k, s: W * 10 ** (k - e - 1) * 9.5 }))
  const gemeten = e >= -19.05

  return (
    <Fig
      titel="Inzoomen tot de Plancklengte"
      figRef={ref}
      uitlezing={<>
        <Lees k="Schaal" v={<>{macht(e)} m</>} />
        <Lees k="Hier" v={trede.naam} />
        <Lees k="Ooit gemeten" v={<span style={{ color: gemeten ? GOOD : WARN }}>{gemeten ? 'Ja' : 'Nee'}</span>} />
      </>}
      bediening={<>
        <label className="st-schuif">
          <span className="pl-label">Zoom in</span>
          <input type="range" min={0} max={35} step={0.1} value={-e} aria-valuetext={`${macht(e)} meter, ${trede.naam}`}
            onChange={ev => { doel.current = null; setGlijdt(false); zetE(-Number(ev.target.value)) }}
            />
        </label>
        <div className="st-treden" role="group" aria-label="Spring naar">
          {LADDER.map(t => (
            <button key={t.e} type="button" className="st-knopje" aria-pressed={trede.e === t.e} onClick={() => ga(t.e)}>{t.naam}</button>
          ))}
        </div>
      </>}
      onderschrift={<>{trede.tekst}</>}
    >
      <div className="st-machten">
        <svg viewBox={`0 0 ${W} ${W}`} className="st-svg st-machten__vak" role="img" aria-label={`Ingezoomd tot ${macht(e)} meter: ${trede.naam}.`}>
          {vierkanten.map(({ k, s }) => {
            if (s > W * 1.4 || s < 2) return null
            const t = LADDER.find(l => l.e === k)
            const ongemeten = k < -19
            const op = Math.min(1, Math.max(0, (s - 6) / 40))
            return (
              <g key={k} opacity={op}>
                <rect x={(W - s) / 2} y={(W - s) / 2} width={s} height={s} fill="none"
                  stroke={ongemeten ? INK3 : STAMP} strokeWidth="1.25" strokeDasharray={ongemeten ? '4 5' : undefined} />
                {s > 60 ? (
                  <text x={(W - s) / 2 + 8} y={(W - s) / 2 + 18} className="st-vak__t">{macht(k)} m{t ? ` · ${t.naam}` : ''}</text>
                ) : s > 24 && (
                  <text x={(W + s) / 2 + 6} y={(W - s) / 2 + 10} className="st-as">{macht(k)} m</text>
                )}
              </g>
            )
          })}
          <circle cx={W / 2} cy={W / 2} r="2" fill={INK} />
        </svg>
        {/* Liniaal over het hele bereik */}
        <svg viewBox="0 0 64 400" className="st-svg st-machten__lin" aria-hidden="true">
          <rect x="22" y={(19 / 35) * 380 + 10} width="8" height={(16 / 35) * 380} fill={WARN} opacity="0.18" />
          <line x1="26" x2="26" y1="10" y2="390" stroke={RULE} strokeWidth="1" />
          {LADDER.map(t => (
            <line key={t.e} x1="20" x2="32" y1={10 + (-t.e / 35) * 380} y2={10 + (-t.e / 35) * 380} stroke={INK3} strokeWidth="1" />
          ))}
          <text x="36" y="14" className="st-as">1 m</text>
          <text x="36" y={10 + (19 / 35) * 380 + 4} className="st-as">LHC</text>
          <text x="36" y="394" className="st-as">Planck</text>
          <rect x="16" y={10 + (-e / 35) * 380 - 2} width="20" height="4" fill={INK} />
        </svg>
      </div>
    </Fig>
  )
}

/* ══ 3. De trillende snaar ═══════════════════════════════════════════════ */

let audio: AudioContext | null = null
function tokkel(n: number) {
  try {
    audio ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const nu = audio.currentTime
    const g = audio.createGain()
    g.gain.setValueAtTime(0.0001, nu)
    g.gain.exponentialRampToValueAtTime(0.09, nu + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, nu + 1.6)
    g.connect(audio.destination)
    /* Grondtoon G3; trillingsniveau n klinkt als de n-de boventoon. */
    for (const [mult, vol] of [[1, 1], [2, 0.25]] as const) {
      const o = audio.createOscillator()
      const og = audio.createGain()
      og.gain.value = vol
      o.type = 'sine'
      o.frequency.value = 196 * n * mult
      o.connect(og).connect(g)
      o.start(nu)
      o.stop(nu + 1.7)
    }
  } catch { /* geen geluid, geen probleem */ }
}

export function Snaar() {
  const fig = useRef<HTMLElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const minder = useMinderBeweging()
  const [loopt, setLoopt] = useState(true)
  const [soort, setSoort] = useState<'open' | 'dicht'>('dicht')
  const [n, setN] = useState(2)
  const t = useRef(0.4)
  useEffect(() => { if (minder) setLoopt(false) }, [minder])

  const teken = useCallback(() => {
    const ctx = cv.current?.getContext('2d')
    if (!ctx) return
    const { w, h, dpr } = maat.current
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = PLATE
    ctx.fillRect(0, 0, w, h)
    const tijd = t.current
    /* Twee belichtingen: de uiterste standen zwak, het nu helder. */
    const lagen: [number, string, number][] = [
      [0, 'rgba(134, 142, 180, 0.35)', 1],
      [Math.PI / (n * 1.6), 'rgba(134, 142, 180, 0.35)', 1],
      [tijd, INK, 2],
    ]
    if (soort === 'open') {
      const x0 = w * 0.12, x1 = w * 0.88, A = h * 0.28
      ctx.strokeStyle = RULE; ctx.lineWidth = 1
      for (const x of [x0, x1]) { ctx.beginPath(); ctx.moveTo(x, h * 0.1); ctx.lineTo(x, h * 0.9); ctx.stroke() }
      ctx.fillStyle = INK3; ctx.font = '12px var(--font-archivo), sans-serif'; ctx.textAlign = 'center'
      ctx.fillText('braan', x0, h * 0.97); ctx.fillText('braan', x1, h * 0.97)
      for (const [tt, kleur, dik] of lagen) {
        ctx.beginPath()
        for (let i = 0; i <= 200; i++) {
          const u = i / 200
          const y = h / 2 - A * openSnaar(n, u, tt)
          const x = x0 + u * (x1 - x0)
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y)
        }
        ctx.strokeStyle = kleur; ctx.lineWidth = dik; ctx.stroke()
      }
      ctx.fillStyle = STAMP
      for (const x of [x0, x1]) { ctx.fillRect(x - 3, h / 2 - 3, 6, 6) }
    } else {
      const R = Math.min(w, h) * 0.3
      for (const [tt, kleur, dik] of lagen) {
        ctx.beginPath()
        for (let i = 0; i <= 260; i++) {
          const th = (i / 260) * Math.PI * 2
          const r = R * (1 + 0.32 * geslotenSnaar(n, th, tt))
          const x = w / 2 + r * Math.cos(th), y = h / 2 + r * Math.sin(th)
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y)
        }
        ctx.strokeStyle = kleur; ctx.lineWidth = dik; ctx.stroke()
      }
    }
  }, [n, soort])

  const maat = useCanvas(cv, teken)
  useEffect(() => { teken() }, [teken])
  useLus(fig, loopt, dt => { t.current += dt; teken() })

  const kies = (k: number) => { setN(k) }

  return (
    <Fig
      titel="Eén snaar, veel tonen"
      figRef={fig}
      pauze={{ loopt, zet: setLoopt }}
      uitlezing={<>
        <Lees k="Trilling" v={<>niveau {n}</>} />
        <Lees k="Buiken" v={soort === 'open' ? n : 2 * n} />
        <Lees k="Massa t.o.v. niveau 1" v={<>× {relatieveMassa(n).toLocaleString('nl-NL', { maximumFractionDigits: 2 })}</>} />
      </>}
      bediening={<>
        <Keuze label="Soort snaar" waarde={soort} zet={setSoort} opties={[{ w: 'dicht', t: 'Gesloten lus' }, { w: 'open', t: 'Open snaar' }]} />
        <Keuze label="Trillingswijze" waarde={n} zet={kies} opties={[1, 2, 3, 4, 5, 6].map(k => ({ w: k, t: String(k) }))} />
        <button type="button" className="pl-btn st-luister" onClick={() => tokkel(n)}>Laat horen</button>
      </>}
      onderschrift={<>Hoe meer buiken, hoe meer energie de snaar heeft, en energie is massa (E = mc²). Zo zou één soort snaar zich voordoen als verschillende deeltjes. Dit is een schets: echte snaren bewegen in negen ruimtelijke richtingen tegelijk, en niemand heeft nog laten zien welke trilling bij welk bekend deeltje hoort.</>}
    >
      <canvas ref={cv} className="st-canvas" role="img" aria-label={`${soort === 'open' ? 'Open snaar tussen twee branen' : 'Gesloten snaar'} in trillingswijze ${n}.`} />
    </Fig>
  )
}

/* ══ 4. Punten botsen hard, snaren zacht ═════════════════════════════════ */

const smooth = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }
const aVan = (tau: number) => 1.7 * smooth((tau - 0.1) / 0.8)

export function Botsing() {
  const fig = useRef<HTMLElement>(null)
  const minder = useMinderBeweging()
  const [loopt, setLoopt] = useState(true)
  const [tau, setTau] = useState(0.2)
  useEffect(() => { if (minder) { setLoopt(false); setTau(0.55) } }, [minder])
  useLus(fig, loopt, dt => setTau(x => (x + dt * 0.12) % 1))

  const H = 260, W = 220, mid = W / 2
  const yv = (t: number) => H - 14 - t * (H - 28)
  const S = 34 // pixels per eenheid van a en b
  /* Broek-omtrek */
  const rand = useMemo(() => {
    const buiten: string[] = [], buitenR: string[] = [], binnen: string[] = []
    for (let i = 0; i <= 80; i++) {
      const t = i / 80
      const r = broekRand(aVan(t), 1)
      buiten.push(`${(mid - r.buiten * S).toFixed(1)},${yv(t).toFixed(1)}`)
      buitenR.push(`${(mid + r.buiten * S).toFixed(1)},${yv(t).toFixed(1)}`)
      if (r.binnen !== null) binnen.push(`${(mid - r.binnen * S).toFixed(1)},${yv(t).toFixed(1)}`)
    }
    const binnenR = binnen.map(p => { const [x, y] = p.split(','); return `${(2 * mid - Number(x)).toFixed(1)},${y}` })
    return { buiten, buitenR, binnen, binnenR }
  }, [mid])

  const a = aVan(tau)
  const lussen = cassini(a, 1)
  const gesplitst = tau >= 0.5
  const dx = gesplitst ? (tau - 0.5) * 2 * 80 : 0
  const opHetPunt = Math.abs(tau - 0.5) < 0.035

  return (
    <Fig
      titel="Botsen: punt tegen snaar"
      figRef={fig}
      pauze={{ loopt, zet: setLoopt }}
      breed
      bediening={
        <label className="st-schuif">
          <span className="pl-label">Tijd</span>
          <input type="range" min={0} max={0.999} step={0.001} value={tau} onChange={ev => { setLoopt(false); setTau(Number(ev.target.value)) }} aria-valuetext={gesplitst ? 'na de splitsing' : 'voor de splitsing'} />
        </label>
      }
      onderschrift={<>Links: één puntdeeltje splitst in twee op één exact punt in ruimte en tijd. Daar delen de formules door nul en komt er &ldquo;oneindig&rdquo; uit, zodra je de zwaartekracht meeneemt. Rechts: een snaar die in tweeën gaat. Er is geen bijzonder punt; de lus knijpt vloeiend in. Onderaan zie je de doorsnede op het moment van de witte lijn.</>}
    >
      <div className="st-botsing">
        <div className="st-botsing__kol">
          <span className="pl-label">Puntdeeltjes</span>
          <svg viewBox={`0 0 ${W} ${H}`} className="st-svg" role="img" aria-label="Wereldlijnen van puntdeeltjes: een Y-vorm met een scherpe splitsing.">
            <polyline points={`${mid},${yv(0)} ${mid},${yv(0.5)}`} stroke={STAMP} strokeWidth="2" fill="none" />
            <polyline points={`${mid},${yv(0.5)} ${mid - 80},${yv(1)}`} stroke={STAMP} strokeWidth="2" fill="none" />
            <polyline points={`${mid},${yv(0.5)} ${mid + 80},${yv(1)}`} stroke={STAMP} strokeWidth="2" fill="none" />
            <circle cx={mid} cy={yv(0.5)} r={opHetPunt ? 9 : 5} fill="none" stroke={WARN} strokeWidth="1.5" />
            <line x1="8" x2={W - 8} y1={yv(tau)} y2={yv(tau)} stroke={INK} strokeWidth="1" strokeDasharray="3 4" />
            <text x={mid + 12} y={yv(0.5) + 4} className="st-zone st-zone--warn">∞</text>
          </svg>
          <svg viewBox="0 0 220 90" className="st-svg st-doorsnede" aria-hidden="true">
            {gesplitst
              ? [-1, 1].map(z => <rect key={z} x={110 + z * dx - 4} y={41} width="8" height="8" fill={INK} />)
              : <rect x={106} y={41} width="8" height="8" fill={INK} />}
            {opHetPunt && <text x="110" y="82" className="st-zone st-zone--warn" textAnchor="middle">hier breekt de som</text>}
          </svg>
        </div>
        <div className="st-botsing__kol">
          <span className="pl-label">Snaren</span>
          <svg viewBox={`0 0 ${W} ${H}`} className="st-svg" role="img" aria-label="Wereldvlak van een snaar: een broekvorm die vloeiend in twee buizen splitst.">
            <polygon points={[...rand.buiten, ...rand.buitenR.slice().reverse()].join(' ')} fill={ORBIT} opacity="0.32" />
            {rand.binnen.length > 1 && (
              <polygon points={[...rand.binnen, ...rand.binnenR.slice().reverse()].join(' ')} fill={PLATE} />
            )}
            <polyline points={rand.buiten.join(' ')} stroke={STAMP} strokeWidth="1.5" fill="none" />
            <polyline points={rand.buitenR.join(' ')} stroke={STAMP} strokeWidth="1.5" fill="none" />
            {rand.binnen.length > 1 && <polyline points={[...rand.binnen.slice().reverse(), ...rand.binnenR].join(' ')} stroke={STAMP} strokeWidth="1.5" fill="none" />}
            <line x1="8" x2={W - 8} y1={yv(tau)} y2={yv(tau)} stroke={INK} strokeWidth="1" strokeDasharray="3 4" />
          </svg>
          <svg viewBox="0 0 220 90" className="st-svg st-doorsnede" aria-hidden="true">
            {lussen.map((lus, i) => (
              <polygon key={i} points={lus.map(([x, y]) => `${(110 + x * 34).toFixed(1)},${(45 + y * 30).toFixed(1)}`).join(' ')} fill="none" stroke={INK} strokeWidth="1.5" />
            ))}
          </svg>
        </div>
      </div>
    </Fig>
  )
}

/* ══ 5a. De tuinslang ════════════════════════════════════════════════════ */

export function Tuinslang() {
  const fig = useRef<HTMLElement>(null)
  const minder = useMinderBeweging()
  const [z, setZ] = useState(0.08)
  const [t, setT] = useState(0)
  useLus(fig, !minder, dt => setT(x => x + dt))

  const W = 600, H = 220, cy = H / 2
  const dik = 2 + 150 * z * z
  const ringen = dik > 18
  const ring = 90 * (0.4 + z)
  const ringOffset = (t * 26) % ring
  /* De mier loopt in een schroeflijn om de slang. */
  const fase = t * 1.4
  const mx = ((t * 34) % (W + 40)) - 20
  const my = cy + (dik / 2) * Math.sin(fase)
  const voor = Math.cos(fase) > 0
  const richtingen = dik > 18 ? 2 : 1

  return (
    <Fig
      titel="De tuinslang"
      figRef={fig}
      uitlezing={<Lees k="Je ziet" v={richtingen === 1 ? '1 richting: heen en terug' : '2 richtingen: ook rondom'} />}
      bediening={
        <label className="st-schuif">
          <span className="pl-label">Kom dichterbij</span>
          <input type="range" min={0} max={1} step={0.01} value={z} onChange={ev => setZ(Number(ev.target.value))} aria-valuetext={richtingen === 1 ? 'van ver: een lijn' : 'dichtbij: een buis'} />
        </label>
      }
      onderschrift={<>Van ver is een tuinslang een lijn: je kunt maar één kant op. Van dichtbij blijkt er een tweede, opgerolde richting te zijn waar een mier omheen loopt. Snaartheorie stelt dat onze ruimte zo zes extra richtingen heeft, alleen veel kleiner opgerold dan we ooit kunnen zien.</>}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="st-svg" role="img" aria-label={richtingen === 1 ? 'Een tuinslang van ver: een dunne lijn.' : 'Een tuinslang van dichtbij: een buis met een mier die eromheen loopt.'}>
        <defs>
          <linearGradient id="st-slang" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={GROUND} />
            <stop offset="0.38" stopColor={ORBIT} />
            <stop offset="0.55" stopColor="#3A7FC4" />
            <stop offset="1" stopColor={GROUND} />
          </linearGradient>
        </defs>
        <rect x="0" y={cy - dik / 2} width={W} height={dik} fill={ringen ? 'url(#st-slang)' : STAMP} />
        {ringen && Array.from({ length: Math.ceil(W / ring) + 2 }, (_, i) => {
          const x = i * ring - ringOffset
          return <ellipse key={i} cx={x} cy={cy} rx={Math.max(2, dik * 0.16)} ry={dik / 2} fill="none" stroke={STAMP} strokeOpacity="0.35" strokeWidth="1" />
        })}
        {ringen && (
          <g opacity={voor ? 1 : 0.35}>
            <rect x={mx - 4} y={my - 3} width="8" height="6" fill={INK} />
            <rect x={mx + 3} y={my - 2} width="4" height="4" fill={INK} />
          </g>
        )}
        {!ringen && <rect x={mx - 3} y={cy - 3} width="6" height="6" fill={INK} />}
      </svg>
    </Fig>
  )
}

/* ══ 5b. Calabi-Yau ══════════════════════════════════════════════════════ */

export function CalabiYau() {
  const fig = useRef<HTMLElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const minder = useMinderBeweging()
  const [loopt, setLoopt] = useState(true)
  useEffect(() => { if (minder) setLoopt(false) }, [minder])
  const vlakken = useMemo<Vlak[]>(() => calabiYau(5, 8, 0.65), [])
  const hoek = useRef({ y: 0.6, x: 0.35 })
  const sleep = useRef<{ x: number; y: number } | null>(null)

  const teken = useCallback(() => {
    const ctx = cv.current?.getContext('2d')
    if (!ctx) return
    const { w, h, dpr } = maat.current
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = PLATE
    ctx.fillRect(0, 0, w, h)
    const { x: ax, y: ay } = hoek.current
    const cyy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax)
    const sc = Math.min(w, h) * 0.24
    const rot = ([x, y, z]: [number, number, number]): [number, number, number] => {
      const x1 = x * cyy + z * sy, z1 = -x * sy + z * cyy
      const y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx
      return [x1, y1, z2]
    }
    const lijst = vlakken.map(v => {
      const p = v.p.map(rot)
      const d = (p[0][2] + p[1][2] + p[2][2] + p[3][2]) / 4
      /* Normaal voor licht van linksboven-voor. */
      const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]]
      const q = [p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]]
      const nx = u[1] * q[2] - u[2] * q[1], ny = u[2] * q[0] - u[0] * q[2], nz = u[0] * q[1] - u[1] * q[0]
      const nl = Math.hypot(nx, ny, nz) || 1
      const licht = Math.abs((-0.4 * nx - 0.5 * ny + 0.77 * nz) / nl)
      return { p, d, licht }
    }).sort((a, b) => a.d - b.d)
    ctx.lineWidth = 0.6
    ctx.strokeStyle = 'rgba(14, 16, 34, 0.55)'
    for (const { p, licht } of lijst) {
      /* Van orbit-blauw (schaduw) naar stempelblauw (licht). */
      const l = 0.08 + 0.72 * licht
      const r = Math.round(24 + (181 - 24) * l), g = Math.round(95 + (212 - 95) * l), b = Math.round(165 + (244 - 165) * l)
      ctx.fillStyle = `rgb(${r},${g},${b})`
      ctx.beginPath()
      p.forEach(([x, y], i) => { const X = w / 2 + x * sc, Y = h / 2 - y * sc; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y) })
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
  }, [vlakken])

  const maat = useCanvas(cv, teken)
  useEffect(() => { teken() }, [teken])
  useLus(fig, loopt, dt => { if (!sleep.current) { hoek.current.y += dt * 0.25; teken() } })

  return (
    <Fig
      titel="Zes opgerolde dimensies, in doorsnede"
      figRef={fig}
      pauze={{ loopt, zet: setLoopt }}
      onderschrift={<>Een tweedimensionale doorsnede van een Calabi-Yau-ruimte (de &ldquo;quintic&rdquo;), hier uitgerekend en in 3D geprojecteerd zoals de wiskundige Andrew Hanson het voordeed. Sleep om te draaien. In snaartheorie zou op elk punt van onze ruimte zo&apos;n vorm zitten, ongeveer 10⁻³⁵ m groot. De vorm bepaalt welke deeltjes er bestaan. Welke vorm de echte is, weet niemand: er zijn er ontelbaar veel.</>}
    >
      <canvas ref={cv} className="st-canvas st-canvas--sleep" role="img" aria-label="Een draaiende, ingewikkeld gevouwen blauwe vorm: een doorsnede van een Calabi-Yau-ruimte."
        onPointerDown={e => { sleep.current = { x: e.clientX, y: e.clientY }; (e.target as Element).setPointerCapture(e.pointerId) }}
        onPointerMove={e => {
          if (!sleep.current) return
          hoek.current.y += (e.clientX - sleep.current.x) * 0.01
          hoek.current.x += (e.clientY - sleep.current.y) * 0.01
          sleep.current = { x: e.clientX, y: e.clientY }
          teken()
        }}
        onPointerUp={() => { sleep.current = null }}
        onPointerCancel={() => { sleep.current = null }}
      />
    </Fig>
  )
}

/* ══ 6. Het web: vijf theorieën en M-theorie ═════════════════════════════ */

export function Web() {
  const [kies, setKies] = useState<{ soort: 'theorie' | 'brug' | 'm'; i: number }>({ soort: 'm', i: 0 })
  const W = 520, H = 440, cx = W / 2, cy = H / 2, R = 168
  const pos = Object.fromEntries(THEORIEEN.map((t, i) => {
    const a = -Math.PI / 2 + (i / THEORIEEN.length) * Math.PI * 2
    return [t.id, { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) * 0.9 }]
  })) as Record<string, { x: number; y: number }>

  const info = kies.soort === 'm'
    ? { kop: 'M-theorie', tekst: 'In 1995 liet Edward Witten zien dat de vijf snaartheorieën en 11-dimensionale superzwaartekracht hoeken zijn van één groter geheel. Dat geheel noemde hij M-theorie. Wat de M betekent, liet hij open. Hoe M-theorie er in het midden uitziet, weet nog niemand: we kennen alleen de hoeken.' }
    : kies.soort === 'theorie'
      ? { kop: THEORIEEN[kies.i].naam, tekst: THEORIEEN[kies.i].tekst }
      : { kop: BRUGGEN[kies.i].naam, tekst: BRUGGEN[kies.i].tekst }

  const druk = (f: () => void) => ({
    role: 'button', tabIndex: 0,
    onClick: f,
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f() } },
  })

  return (
    <Fig
      titel="Eén web, zes hoeken"
      uitlezing={<p className="st-kaartinfo"><b>{info.kop}.</b> {info.tekst}</p>}
      onderschrift={<>Tik op een hoek of op een verbindingslijn. Elke lijn is een &ldquo;dualiteit&rdquo;: een vertaling waarmee een moeilijke som in de ene theorie een makkelijke wordt in de andere.</>}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="st-svg" role="group" aria-label="Het web van snaartheorieën rond M-theorie">
        {THEORIEEN.map(t => (
          <line key={`m-${t.id}`} x1={cx} y1={cy} x2={pos[t.id].x} y2={pos[t.id].y} stroke={RULE} strokeWidth="1" />
        ))}
        {BRUGGEN.map((b, i) => {
          const p = pos[b.a], q = pos[b.b]
          const aan = kies.soort === 'brug' && kies.i === i
          return (
            <g key={i} className="st-brug" data-aan={aan ? '1' : '0'} aria-label={`${b.naam}: ${b.a} en ${b.b}`} aria-pressed={aan} {...druk(() => setKies({ soort: 'brug', i }))}>
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="transparent" strokeWidth="18" />
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="st-brug__l" />
            </g>
          )
        })}
        <g className="st-knoop st-knoop--m" data-aan={kies.soort === 'm' ? '1' : '0'} aria-label="M-theorie" aria-pressed={kies.soort === 'm'} {...druk(() => setKies({ soort: 'm', i: 0 }))}>
          <circle cx={cx} cy={cy} r="40" />
          <text x={cx} y={cy + 6} textAnchor="middle">M</text>
        </g>
        {THEORIEEN.map((t, i) => {
          const p = pos[t.id]
          const aan = kies.soort === 'theorie' && kies.i === i
          return (
            <g key={t.id} className="st-knoop" data-aan={aan ? '1' : '0'} aria-label={t.naam} aria-pressed={aan} {...druk(() => setKies({ soort: 'theorie', i }))}>
              <rect x={p.x - 30} y={p.y - 20} width="60" height="40" />
              <text x={p.x} y={p.y + 5} textAnchor="middle">{t.kort}</text>
            </g>
          )
        })}
      </svg>
    </Fig>
  )
}
