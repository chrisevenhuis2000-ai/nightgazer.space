'use client'

/* ══════════════════════════════════════════════════════════════════════════
   De figuren van /leren/wormgaten/. Elk hoofdstuk heeft er één.
   Rekenwerk staat in lib/wormgat.ts; hier alleen tekenen en bedienen.
   ══════════════════════════════════════════════════════════════════════════ */

import { useEffect, useRef, useState } from 'react'
import {
  negatieveMassa, vergelijk, casimirVolume, MASSAS, klokverschil, gamma,
  brugOpCycloide, etaBijTau, wetenschappelijk, lengteTekst, LICHTJAAR,
} from '@/lib/wormgat'
import { telGebeurtenis } from '@/lib/tel'

/* Huisstijlkleuren voor canvas en SVG (zelfde waarden als plate.css). */
const K = {
  grond: '#0E1022', plaat: '#15182F', lijn: '#272C50', inkt: '#EEF2FB', inkt2: '#9AA6C8',
  inkt3: '#868EB4', orbit: '#185FA5', stempel: '#B5D4F4', goed: '#4FD39B', waarschuw: '#E0685A',
}

const NL = (d = 1) => new Intl.NumberFormat('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d })
const NL0 = NL(0), NL1 = NL(1), NL2 = NL(2)

function useMinderBeweging() {
  const [m, setM] = useState(false)
  useEffect(() => { setM(!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) }, [])
  return m
}

/** Een eenvoudige animatieklok die alleen loopt als `aan` waar is. */
function useLus(aan: boolean, stap: (dt: number) => void) {
  const ref = useRef(stap)
  ref.current = stap
  useEffect(() => {
    if (!aan) return
    let raf = 0, vorige = performance.now()
    const lus = (nu: number) => {
      raf = requestAnimationFrame(lus)
      const dt = Math.min(0.05, (nu - vorige) / 1000)
      vorige = nu
      ref.current(dt)
    }
    raf = requestAnimationFrame(lus)
    return () => cancelAnimationFrame(raf)
  }, [aan])
}

function Soort({ children }: { children: string }) {
  return <span className="wg-soort pl-label">{children}</span>
}

/* ══ 1. Het vel vouwen ═══════════════════════════════════════════════════ */

const VEL = 300          // lengte van het vel in figuur-eenheden
const VOUW = 64          // het stuk dat in de bocht gaat
const AFSTAND_LJ = 100   // zo ver liggen A en B uit elkaar, over het vel

function velPunt(u: number, theta: number): [number, number] {
  if (theta < 1e-4) return [u, 0]
  const R = VOUW / theta
  const half = VOUW / 2
  const a = Math.max(-half, Math.min(half, u))
  const psi = a / R
  let x = R * Math.sin(psi), y = R * (1 - Math.cos(psi))
  const rest = Math.abs(u) - half
  if (rest > 0) { const s = Math.sign(u); x += rest * s * Math.cos(psi); y += rest * s * Math.sin(psi) }
  return [x, y]
}

export function VouwFiguur() {
  const [f, setF] = useState(0.4)
  const theta = Math.PI * f
  const n = 90
  const pt: [number, number][] = []
  for (let i = 0; i <= n; i++) pt.push(velPunt(-VEL / 2 + (i / n) * VEL, theta))

  // In beeld: x naar rechts, y omhoog; diepte als schuine verschuiving.
  const D = { x: 26, y: -16 }
  const sch = 1.05, ox = 218, oy = 186
  const P = ([x, y]: [number, number], diep = 0): [number, number] => [ox + x * sch + D.x * diep, oy - y * sch + D.y * diep]
  const pad = (diep: number) => pt.map((p, i) => `${i ? 'L' : 'M'}${P(p, diep).map(v => v.toFixed(1)).join(' ')}`).join(' ')

  const uA = -VEL / 2 + 22, uB = VEL / 2 - 22
  const A = velPunt(uA, theta), B = velPunt(uB, theta)
  const koorde = Math.hypot(A[0] - B[0], A[1] - B[1])
  const overVel = uB - uA
  const ljPerEenheid = AFSTAND_LJ / overVel
  const route: string[] = []
  for (let i = 0; i <= 60; i++) {
    const u = uA + (i / 60) * overVel
    route.push(`${i ? 'L' : 'M'}${P(velPunt(u, theta), 0.5).map(v => v.toFixed(1)).join(' ')}`)
  }
  const pA = P(A, 0.5), pB = P(B, 0.5)

  return (
    <figure className="wg-fig pl-plate">
      <div className="wg-fig__kop"><span className="pl-label">Fig. 1 · Een vel ruimte</span><Soort>Schets</Soort></div>
      <svg className="wg-svg" viewBox="50 0 360 212" role="img"
        aria-label={`Een vel dat ${f < 0.05 ? 'plat ligt' : 'dubbelgevouwen wordt'}. Over het vel is het ${AFSTAND_LJ} lichtjaar van A naar B, door de tunnel ${NL0.format(koorde * ljPerEenheid)} lichtjaar.`}>
        {/* Het vel als lint: achterrand, zijkanten, voorrand. */}
        <path d={`${pad(0)} ${pt.slice().reverse().map(p => `L${P(p, 1).map(v => v.toFixed(1)).join(' ')}`).join(' ')} Z`}
          fill={K.orbit} fillOpacity={0.16} stroke="none" />
        <path d={pad(1)} fill="none" stroke={K.inkt3} strokeWidth={1} />
        <path d={pad(0)} fill="none" stroke={K.stempel} strokeWidth={1.4} />
        {[0, n].map(i => <line key={i} x1={P(pt[i])[0]} y1={P(pt[i])[1]} x2={P(pt[i], 1)[0]} y2={P(pt[i], 1)[1]} stroke={K.inkt3} />)}
        {/* De lange weg over het vel. */}
        <path d={route.join(' ')} fill="none" stroke={K.inkt2} strokeWidth={1.2} strokeDasharray="2 5" />
        {/* De tunnel. */}
        {f > 0.55 && (
          <line x1={pA[0]} y1={pA[1]} x2={pB[0]} y2={pB[1]} stroke={K.goed} strokeWidth={2} strokeDasharray="5 4"
            opacity={Math.min(1, (f - 0.55) / 0.2)} />
        )}
        <circle cx={pA[0]} cy={pA[1]} r={4.5} fill={K.inkt} />
        <circle cx={pB[0]} cy={pB[1]} r={4.5} fill={K.inkt} />
        <text x={pA[0] - 12} y={pA[1] + 4} textAnchor="end" className="wg-svg__t">A</text>
        <text x={pB[0] + 12} y={pB[1] + 4} className="wg-svg__t">B</text>
      </svg>
      <div className="wg-ctrl">
        <label className="pl-label" htmlFor="wg-vouw">Vouwen</label>
        <input id="wg-vouw" type="range" min={0} max={1} step={0.01} value={f}
          onChange={e => setF(Number(e.target.value))} onPointerUp={() => telGebeurtenis('wormgat-vouw')} />
      </div>
      <dl className="wg-lees">
        <div><dt className="pl-label">Over het vel</dt><dd className="pl-num">{AFSTAND_LJ} lichtjaar</dd></div>
        <div><dt className="pl-label">Door de tunnel</dt><dd className="pl-num">{f > 0.55 ? `${NL0.format(koorde * ljPerEenheid)} lichtjaar` : 'nog geen tunnel'}</dd></div>
      </dl>
      <figcaption>
        Het bekende plaatje uit films. Let op: echte ruimte hoeft nergens &lsquo;doorheen&rsquo; te vouwen. Er is
        geen buitenkant nodig; het vel is alleen een hulpbeeld om de kortere weg te laten zien.
      </figcaption>
    </figure>
  )
}

/* ══ 2. De trechter (inbeddingsdiagram) ══════════════════════════════════ */

export function TrechterFiguur() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [b0, setB0] = useState(0.8)
  const minder = useMinderBeweging()
  const stand = useRef({ yaw: 0.6, kantel: 0.32, reis: 0 })
  const sleep = useRef<{ x: number; y: number; yaw: number; kantel: number } | null>(null)
  const [reist, setReist] = useState(true)
  const b0Ref = useRef(b0)
  b0Ref.current = b0
  const vuil = useRef(true)

  useEffect(() => { vuil.current = true }, [b0])

  function teken() {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    const dpr = window.devicePixelRatio || 1
    const W = el.clientWidth, H = el.clientHeight
    if (el.width !== Math.round(W * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr) }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    const b = b0Ref.current
    const { yaw, kantel, reis } = stand.current
    const RMAX = 3
    const zMax = b * Math.acosh(RMAX / b)
    const sch = Math.min(W / 7.2, H / 5.6)
    const cy = Math.cos(yaw), sy = Math.sin(yaw), ck = Math.cos(kantel), sk = Math.sin(kantel)
    // 3D-punt → scherm. y = hoogte (z van het diagram), x/z = vlak.
    const proj = (x: number, y: number, z: number) => {
      const x1 = x * cy - z * sy, z1 = x * sy + z * cy
      const y2 = y * ck - z1 * sk, z2 = y * sk + z1 * ck
      const p = 9 / (9 + z2)
      return { sx: W / 2 + x1 * sch * p, sy: H / 2 - y2 * sch * p * 0.9, d: z2 }
    }
    const lijn = (pts: { sx: number; sy: number; d: number }[], kleur: string, breed: number) => {
      for (let i = 1; i < pts.length; i++) {
        const d = (pts[i].d + pts[i - 1].d) / 2
        ctx.globalAlpha = d > 0 ? 0.28 : 0.85
        ctx.strokeStyle = kleur
        ctx.lineWidth = breed
        ctx.beginPath(); ctx.moveTo(pts[i - 1].sx, pts[i - 1].sy); ctx.lineTo(pts[i].sx, pts[i].sy); ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
    const RINGEN = 15, MERID = 28
    for (let k = 0; k <= RINGEN; k++) {
      const z = -zMax + (2 * zMax * k) / RINGEN
      const r = b * Math.cosh(z / b)
      const pts = []
      for (let i = 0; i <= 64; i++) { const a = (i / 64) * 2 * Math.PI; pts.push(proj(r * Math.cos(a), z, r * Math.sin(a))) }
      lijn(pts, k === RINGEN / 2 || Math.abs(z) < 1e-6 ? K.stempel : K.orbit, Math.abs(z) < zMax / RINGEN ? 1.6 : 1)
    }
    for (let m = 0; m < MERID; m++) {
      const a = (m / MERID) * 2 * Math.PI
      const pts = []
      for (let i = 0; i <= 50; i++) {
        const z = -zMax + (2 * zMax * i) / 50
        const r = b * Math.cosh(z / b)
        pts.push(proj(r * Math.cos(a), z, r * Math.sin(a)))
      }
      lijn(pts, K.orbit, 1)
    }
    // De keel extra duidelijk.
    const keel = []
    for (let i = 0; i <= 64; i++) { const a = (i / 64) * 2 * Math.PI; keel.push(proj(b * Math.cos(a), 0, b * Math.sin(a))) }
    lijn(keel, K.stempel, 2)

    // De reiziger: over een meridiaan van boven naar beneden.
    const zR = zMax - (reis % 1) * 2 * zMax
    const rR = b * Math.cosh(zR / b)
    const aR = 0.35
    const p = proj(rR * Math.cos(aR), zR, rR * Math.sin(aR))
    ctx.fillStyle = K.goed
    ctx.beginPath(); ctx.arc(p.sx, p.sy, 4.5, 0, 2 * Math.PI); ctx.fill()
    ctx.globalAlpha = 0.3
    ctx.beginPath(); ctx.arc(p.sx, p.sy, 9, 0, 2 * Math.PI); ctx.fill()
    ctx.globalAlpha = 1

    ctx.font = `600 11px ${getComputedStyle(el).fontFamily}`
    ctx.fillStyle = K.inkt3
    ctx.textAlign = 'left'
    ctx.fillText('BOVEN: ONZE KANT', 14, 20)
    ctx.fillText('ONDER: DE OVERKANT', 14, H - 12)
    // Label bij de rechterkant van de keelring.
    let rechts = keel[0]
    for (const q of keel) if (q.sx > rechts.sx) rechts = q
    ctx.fillStyle = K.stempel
    ctx.fillText('KEEL', rechts.sx + 10, rechts.sy + 4)
  }

  useLus(true, dt => {
    if (reist && !minder && !sleep.current) { stand.current.reis += dt / 7; stand.current.yaw += dt * 0.08; vuil.current = true }
    if (vuil.current) { vuil.current = false; teken() }
  })

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const ro = new ResizeObserver(() => { vuil.current = true })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <figure className="wg-fig pl-plate">
      <div className="wg-fig__kop"><span className="pl-label">Fig. 2 · Ruimte met een keel</span><Soort>Inbeddingsdiagram</Soort></div>
      <div className="wg-fig__doek">
        <canvas ref={canvas} className="wg-trechter" role="img" tabIndex={0}
          aria-label={`Een trechter die bovenaan en onderaan wijd uitloopt en in het midden een keel heeft. Keelbreedte ${NL1.format(b0)}. Een stip reist van onze kant door de keel naar de overkant.`}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); sleep.current = { x: e.clientX, y: e.clientY, yaw: stand.current.yaw, kantel: stand.current.kantel } }}
          onPointerMove={e => {
            const s = sleep.current; if (!s) return
            stand.current.yaw = s.yaw + (e.clientX - s.x) / 120
            stand.current.kantel = Math.max(-0.2, Math.min(1.3, s.kantel + (e.clientY - s.y) / 160))
            vuil.current = true
          }}
          onPointerUp={() => { sleep.current = null }}
          onPointerCancel={() => { sleep.current = null }}
          onKeyDown={e => {
            if (e.key === 'ArrowLeft') stand.current.yaw -= 0.15
            else if (e.key === 'ArrowRight') stand.current.yaw += 0.15
            else if (e.key === 'ArrowUp') stand.current.kantel = Math.min(1.3, stand.current.kantel + 0.1)
            else if (e.key === 'ArrowDown') stand.current.kantel = Math.max(-0.2, stand.current.kantel - 0.1)
            else return
            e.preventDefault(); vuil.current = true
          }}
        />
      </div>
      <div className="wg-ctrl">
        <label className="pl-label" htmlFor="wg-keel">Keel</label>
        <input id="wg-keel" type="range" min={0.3} max={1.6} step={0.01} value={b0}
          aria-valuetext={b0 < 0.6 ? 'smal' : b0 > 1.2 ? 'breed' : 'gemiddeld'}
          onChange={e => setB0(Number(e.target.value))} onPointerUp={() => telGebeurtenis('wormgat-keel')} />
        <span className="wg-ctrl__eind pl-label">{b0 < 0.6 ? 'smal' : b0 > 1.2 ? 'breed' : 'gemiddeld'}</span>
        <button type="button" className="wg-knop" aria-pressed={!reist} onClick={() => setReist(r => !r)}>{reist ? 'Pauze' : 'Verder'}</button>
      </div>
      <figcaption>
        Sleep om de trechter te draaien. Elke ring is een bol in de echte ruimte, platgeslagen tot een cirkel.
        Wie van boven naar beneden reist, ziet de bollen eerst kleiner worden en na de keel weer groter: dat is
        het hele kunstje. De vorm is die van een Ellis-wormgat; de derde richting (omhoog) bestaat alleen in het
        plaatje.
      </figcaption>
    </figure>
  )
}

/* ══ 3. De Einstein-Rosenbrug knijpt dicht ═══════════════════════════════ */

export function BrugFiguur() {
  const minder = useMinderBeweging()
  const T = Math.PI / 2
  const [tau, setTau] = useState(-T)
  const [speelt, setSpeelt] = useState(false)

  useLus(speelt, dt => {
    setTau(t => {
      const n = t + dt * 0.32
      if (n >= T) { setSpeelt(false); return T }
      return n
    })
  })

  const eta = etaBijTau(tau)
  const a = brugOpCycloide(eta).r
  // Lichtflits: vertrekt op het wijdste moment (τ = 0) en loopt naar de keel.
  const START_Z = -1.6
  const flitsZ = tau < 0 ? null : START_Z + (tau / T) * (-START_Z)
  const gevangen = tau >= T - 1e-3

  const W = 460, H = 270, ox = W / 2, oy = 92, sx = 62, sy = 34
  const profiel = (teken: 1 | -1) => {
    const pts: string[] = []
    for (let i = 0; i <= 80; i++) {
      const z = -3.2 + (6.4 * i) / 80
      const r = a + (z * z) / 4
      pts.push(`${i ? 'L' : 'M'}${(ox + z * sx).toFixed(1)} ${(oy - teken * Math.min(2.1, r) * sy).toFixed(1)}`)
    }
    return pts.join(' ')
  }

  // Grafiekje: keelstraal tegen de tijd.
  const gx = (t: number) => 78 + ((t + T) / (2 * T)) * (W - 118)
  const gy = (r: number) => H - 16 - r * 46
  const kromme: string[] = []
  for (let i = 0; i <= 80; i++) {
    const e = -Math.PI + (2 * Math.PI * i) / 80
    const c = brugOpCycloide(e)
    kromme.push(`${i ? 'L' : 'M'}${gx(c.tau).toFixed(1)} ${gy(c.r).toFixed(1)}`)
  }

  return (
    <figure className="wg-fig pl-plate">
      <div className="wg-fig__kop"><span className="pl-label">Fig. 3 · De brug in de tijd</span><Soort>Schets op echte tijdlijn</Soort></div>
      <svg className="wg-svg" viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`Zijaanzicht van de Einstein-Rosenbrug. De keel is ${a < 0.02 ? 'dichtgeknepen' : `${NL0.format(a * 100)} procent open`}.${gevangen ? ' De lichtflits heeft de overkant niet gehaald.' : ''}`}>
        <path d={profiel(1)} fill="none" stroke={K.stempel} strokeWidth={1.5} />
        <path d={profiel(-1)} fill="none" stroke={K.stempel} strokeWidth={1.5} />
        <text x={ox - 3.2 * sx + 6} y={oy + 4} className="wg-svg__k">ONZE KANT</text>
        <text x={ox + 3.2 * sx - 6} y={oy + 4} textAnchor="end" className="wg-svg__k">DE OVERKANT</text>
        {a < 0.02 && <circle cx={ox} cy={oy} r={4} fill={K.waarschuw} />}
        {flitsZ !== null && (
          <g opacity={gevangen ? 0.9 : 1}>
            <circle cx={ox + flitsZ * sx} cy={oy} r={5} fill={gevangen ? K.waarschuw : K.goed} />
            <circle cx={ox + flitsZ * sx} cy={oy} r={11} fill={gevangen ? K.waarschuw : K.goed} opacity={0.25} />
          </g>
        )}
        {/* Grafiek */}
        <line x1={78} y1={gy(0)} x2={W - 40} y2={gy(0)} stroke={K.lijn} />
        <text x={78} y={gy(1) - 12} className="wg-svg__k">KEELSTRAAL IN DE TIJD</text>
        <path d={kromme.join(' ')} fill="none" stroke={K.orbit} strokeWidth={1.4} />
        <line x1={gx(tau)} y1={gy(0)} x2={gx(tau)} y2={gy(1) - 4} stroke={K.stempel} strokeWidth={1} />
        <circle cx={gx(tau)} cy={gy(a)} r={3.5} fill={K.stempel} />
        <text x={70} y={gy(1) + 3} textAnchor="end" className="wg-svg__k">OPEN</text>
        <text x={70} y={gy(0) + 3} textAnchor="end" className="wg-svg__k">DICHT</text>
      </svg>
      <div className="wg-ctrl">
        <button type="button" className="pl-btn" onClick={() => {
          if (minder) { setTau(T); return }
          if (tau >= T) setTau(-T)
          setSpeelt(s => !s); telGebeurtenis('wormgat-brug')
        }}>{speelt ? 'Pauze' : tau >= T ? 'Nog een keer' : 'Afspelen'}</button>
        <label className="sr-only" htmlFor="wg-brug">Tijd</label>
        <input id="wg-brug" type="range" min={-T} max={T} step={0.005} value={tau}
          aria-valuetext={a < 0.02 ? 'dicht' : `${NL0.format(a * 100)} procent open`}
          onChange={e => { setSpeelt(false); setTau(Number(e.target.value)) }} />
      </div>
      <p className="wg-fig__status" aria-live="polite">
        {tau < 0 ? 'De brug gaat open…' : gevangen ? 'Dichtgeknepen. De lichtflits zit vast en haalt de overkant nooit.' : 'Op het wijdste moment vertrekt een lichtflits.'}
      </p>
      <figcaption>
        De grafiek onderaan is echt: zo snel opent en sluit de keel volgens Fuller en Wheeler (1962). De vorm
        erboven is een schets. De les: zelfs licht, het snelste wat er is, komt niet aan de overkant.
      </figcaption>
    </figure>
  )
}

/* ══ 4. Hoeveel exotische materie? ═══════════════════════════════════════ */

const LOG_MIN = -2, LOG_MAX = Math.log10(LICHTJAAR)

export function MassaFiguur() {
  const [lg, setLg] = useState(0) // log10 van de keelstraal in meter
  const a = 10 ** lg
  const m = negatieveMassa(a)
  const v = vergelijk(m)
  const blok = Math.cbrt(casimirVolume(m))

  const W = 460, H = 92, x0 = 24, x1 = W - 24
  const mLo = negatieveMassa(10 ** LOG_MIN), mHi = negatieveMassa(10 ** LOG_MAX)
  const lMin = Math.log10(mLo) - 1.2, lMax = Math.log10(mHi) + 0.3
  const X = (kg: number) => x0 + ((Math.log10(kg) - lMin) / (lMax - lMin)) * (x1 - x0)

  return (
    <figure className="wg-fig pl-plate">
      <div className="wg-fig__kop"><span className="pl-label">Fig. 4 · Negatieve massa</span><Soort>Ruwe schatting</Soort></div>
      <div className="wg-massa">
        <div className="wg-massa__groot">
          <span className="pl-label">Keel van</span>
          <span className="wg-massa__w pl-num">{lengteTekst(a)}</span>
        </div>
        <div className="wg-massa__groot">
          <span className="pl-label">Nodig</span>
          <span className="wg-massa__w pl-num">−{wetenschappelijk(m)} kg</span>
          <span className="wg-massa__s">ongeveer {v.keer >= 10 ? NL0.format(v.keer) : v.keer >= 1 ? NL1.format(v.keer) : NL2.format(v.keer)} × de massa van {v.naam}, maar dan negatief</span>
        </div>
      </div>
      <svg className="wg-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Logaritmische schaal met de Maan, de Aarde, Jupiter, de Zon en de Melkweg. De benodigde massa ligt bij ${v.naam}.`}>
        <line x1={x0} y1={40} x2={x1} y2={40} stroke={K.lijn} strokeWidth={1} />
        {MASSAS.filter(o => o.kg > 10 ** lMin && o.kg < 10 ** lMax).map((o, i) => (
          <g key={o.naam}>
            <line x1={X(o.kg)} y1={34} x2={X(o.kg)} y2={46} stroke={K.inkt3} />
            <text x={X(o.kg)} y={i % 2 ? 64 : 26} textAnchor="middle" className="wg-svg__k">{o.naam.replace(/^de /, '').toUpperCase()}</text>
          </g>
        ))}
        <line x1={x0} y1={40} x2={X(m)} y2={40} stroke={K.orbit} strokeWidth={3} />
        <circle cx={X(m)} cy={40} r={6} fill={K.stempel} />
        <text x={X(m)} y={84} textAnchor="middle" className="wg-svg__t wg-svg__t--klein">jouw wormgat</text>
      </svg>
      <div className="wg-ctrl">
        <label className="pl-label" htmlFor="wg-massa">Keel</label>
        <input id="wg-massa" type="range" min={LOG_MIN} max={LOG_MAX} step={0.01} value={lg}
          aria-valuetext={lengteTekst(a)}
          onChange={e => setLg(Number(e.target.value))} onPointerUp={() => telGebeurtenis('wormgat-massa')} />
        <span className="wg-ctrl__eind pl-num">{lengteTekst(a)}</span>
      </div>
      <dl className="wg-lees">
        <div>
          <dt className="pl-label">Met het Casimir-effect</dt>
          <dd>een blok spiegeltjes op een duizendste millimeter van elkaar, <span className="pl-num">{lengteTekst(blok)}</span> breed</dd>
        </div>
      </dl>
      <figcaption>
        Schatting naar Matt Visser (1989): de negatieve massa groeit gewoon mee met de keel, ongeveer
        c²·a/G. Een factor twee of drie zit er makkelijk naast; het gaat om de ordegrootte. Het Casimir-effect is
        de enige negatieve energie die ooit gemeten is, en het is piepklein.
      </figcaption>
    </figure>
  )
}

/* ══ 6. Twee klokken uit de pas ══════════════════════════════════════════ */

function Klok({ jaren, naam, kleur }: { jaren: number; naam: string; kleur: string }) {
  const hoek = (jaren % 1) * 2 * Math.PI
  return (
    <div className="wg-klok">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx={50} cy={50} r={44} fill={K.grond} stroke={K.lijn} strokeWidth={1.5} />
        {Array.from({ length: 12 }, (_, i) => {
          const h = (i / 12) * 2 * Math.PI
          return <line key={i} x1={50 + 36 * Math.sin(h)} y1={50 - 36 * Math.cos(h)} x2={50 + 41 * Math.sin(h)} y2={50 - 41 * Math.cos(h)} stroke={K.inkt3} strokeWidth={1.2} />
        })}
        <line x1={50} y1={50} x2={50 + 32 * Math.sin(hoek)} y2={50 - 32 * Math.cos(hoek)} stroke={kleur} strokeWidth={2.4} strokeLinecap="square" />
        <circle cx={50} cy={50} r={3} fill={kleur} />
      </svg>
      <span className="pl-label">{naam}</span>
      <span className="wg-klok__j pl-num">{NL1.format(jaren)} jaar</span>
    </div>
  )
}

export function KlokFiguur() {
  const minder = useMinderBeweging()
  const [v, setV] = useState(0.9)
  const [T, setT] = useState(10)
  const [t, setTijd] = useState(0)
  const [speelt, setSpeelt] = useState(false)

  useLus(speelt, dt => {
    setTijd(x => {
      const n = x + dt * (T / 6)
      if (n >= T) { setSpeelt(false); return T }
      return n
    })
  })

  const g = gamma(v)
  const tB = t / g
  const verschil = klokverschil(v, T)
  const heen = t <= T / 2
  const pos = heen ? t / (T / 2) : 2 - t / (T / 2) // 0..1..0
  const klaar = t >= T - 1e-6

  return (
    <figure className="wg-fig pl-plate">
      <div className="wg-fig__kop"><span className="pl-label">Fig. 7 · Een reizende opening</span><Soort>Echte berekening</Soort></div>
      <div className="wg-reis" aria-hidden="true">
        <div className="wg-reis__baan">
          <span className="wg-reis__mond wg-reis__mond--a">A</span>
          <span className="wg-reis__mond wg-reis__mond--b" style={{ left: `calc(${pos} * (100% - 64px) + 48px)` }}>B</span>
        </div>
      </div>
      <div className="wg-klokken">
        <Klok jaren={t} naam="Klok bij A (thuis)" kleur={K.stempel} />
        <Klok jaren={tB} naam="Klok bij B (op reis)" kleur={K.goed} />
      </div>
      <div className="wg-ctrl">
        <label className="pl-label" htmlFor="wg-v">Snelheid</label>
        <input id="wg-v" type="range" min={0.5} max={0.999} step={0.001} value={v}
          aria-valuetext={`${NL1.format(v * 100)} procent van de lichtsnelheid`}
          onChange={e => { setV(Number(e.target.value)); setTijd(0); setSpeelt(false) }} />
        <span className="wg-ctrl__eind pl-num">{NL1.format(v * 100)}% c</span>
      </div>
      <div className="wg-ctrl">
        <label className="pl-label" htmlFor="wg-T">Reis</label>
        <input id="wg-T" type="range" min={1} max={40} step={1} value={T}
          aria-valuetext={`${T} jaar`}
          onChange={e => { setT(Number(e.target.value)); setTijd(0); setSpeelt(false) }} />
        <span className="wg-ctrl__eind pl-num">{T} jaar</span>
      </div>
      <div className="wg-ctrl">
        <button type="button" className="pl-btn" onClick={() => {
          telGebeurtenis('wormgat-klok')
          if (minder) { setTijd(T); return }
          if (klaar) setTijd(0)
          setSpeelt(s => !s)
        }}>{speelt ? 'Pauze' : klaar ? 'Nog een keer' : 'Stuur B op reis'}</button>
      </div>
      <p className="wg-fig__status" aria-live="polite">
        {klaar
          ? <>B is terug en loopt <span className="pl-num">{NL1.format(verschil)}</span> jaar achter. Stap je nu bij B naar binnen, dan kom je volgens de theorie bij A <span className="pl-num">{NL1.format(verschil)}</span> jaar in het verleden naar buiten.</>
          : 'Opening B vertrekt en komt terug. Door het wormgat zelf blijven de twee klokken gelijk lopen.'}
      </p>
      <figcaption>
        De tijdrek is gewone speciale relativiteit (dezelfde die GPS-satellieten moeten corrigeren). Het idee om er
        een tijdmachine mee te maken komt van Morris, Thorne en Yurtsever (1988).
      </figcaption>
    </figure>
  )
}

/* ══ 5. Het Casimir-effect ═══════════════════════════════════════════════ */

const HBAR_C = 1.054_571_817e-34 * 299_792_458
/** Druk van een vel printpapier (80 g/m²) dat plat op tafel ligt, in pascal. */
const PAPIER_PA = 0.08 * 9.81

export function CasimirFiguur() {
  const minder = useMinderBeweging()
  const [d, setD] = useState(0.5) // afstand in micrometer
  const [fase, setFase] = useState(0)
  useLus(!minder, dt => setFase(f => (f + dt * 1.4) % (2 * Math.PI)))

  const druk = (Math.PI ** 2 * HBAR_C) / (240 * (d * 1e-6) ** 4) // Pa
  const keerPapier = druk / PAPIER_PA

  const W = 460, H = 210, ox = W / 2, boven = 30, onder = 170
  const gat = 34 + ((d - 0.1) / (1.5 - 0.1)) * 150
  const L = ox - gat / 2, R = ox + gat / 2
  const golf = (x0: number, x1: number, y: number, lambda: number, amp: number, f: number) => {
    const pts: string[] = []
    for (let x = x0; x <= x1; x += 2) pts.push(`${x === x0 ? 'M' : 'L'}${x.toFixed(1)} ${(y + amp * Math.sin((2 * Math.PI * x) / lambda + f)).toFixed(1)}`)
    return pts.join(' ')
  }
  const buiten = [9, 13, 18, 24, 31, 40, 52]
  const s = Math.cos(fase)

  return (
    <figure className="wg-fig pl-plate">
      <div className="wg-fig__kop"><span className="pl-label">Fig. 5 · Het Casimir-effect</span><Soort>Schets met echte formule</Soort></div>
      <svg className="wg-svg" viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`Twee spiegels op ${NL2.format(d)} micrometer. Buiten passen golfjes van elke lengte, ertussen maar een paar. De druk van buiten is ${wetenschappelijk(druk)} pascal.`}>
        {/* Buiten: golfjes van elke lengte. */}
        {buiten.map((l, i) => {
          const y = boven + 10 + (i * (onder - boven - 20)) / (buiten.length - 1)
          return (
            <g key={l} opacity={0.55}>
              <path d={golf(14, L - 10, y, l, 4, fase * (1 + i * 0.2))} fill="none" stroke={K.orbit} strokeWidth={1.2} />
              <path d={golf(R + 10, W - 14, y, l, 4, -fase * (1 + i * 0.2))} fill="none" stroke={K.orbit} strokeWidth={1.2} />
            </g>
          )
        })}
        {/* Ertussen: alleen golven die precies passen. */}
        {[1, 2, 3].map((n, i) => {
          const y = boven + 30 + i * 46
          const pts: string[] = []
          for (let k = 0; k <= 40; k++) {
            const x = L + (k / 40) * gat
            pts.push(`${k ? 'L' : 'M'}${x.toFixed(1)} ${(y + 13 * s * Math.sin((n * Math.PI * k) / 40)).toFixed(1)}`)
          }
          return <path key={n} d={pts.join(' ')} fill="none" stroke={K.stempel} strokeWidth={1.5} />
        })}
        {/* Spiegels */}
        <rect x={L - 5} y={boven - 6} width={5} height={onder - boven + 12} fill={K.inkt2} />
        <rect x={R} y={boven - 6} width={5} height={onder - boven + 12} fill={K.inkt2} />
        {/* Duwpijlen */}
        {[L - 18, R + 18].map((x, i) => (
          <g key={i} stroke={K.goed} strokeWidth={2} fill="none">
            <line x1={x + (i ? 22 : -22)} y1={onder + 22} x2={x} y2={onder + 22} />
            <path d={i ? `M${x + 6} ${onder + 17} L${x} ${onder + 22} L${x + 6} ${onder + 27}` : `M${x - 6} ${onder + 17} L${x} ${onder + 22} L${x - 6} ${onder + 27}`} />
          </g>
        ))}
        <text x={14} y={18} className="wg-svg__k">BUITEN: ELKE GOLF PAST</text>
        <text x={W - 14} y={18} textAnchor="end" className="wg-svg__k">ERTUSSEN: MAAR EEN PAAR</text>
      </svg>
      <div className="wg-ctrl">
        <label className="pl-label" htmlFor="wg-cas">Afstand</label>
        <input id="wg-cas" type="range" min={0.1} max={1.5} step={0.01} value={d}
          aria-valuetext={`${NL2.format(d)} micrometer`}
          onChange={e => setD(Number(e.target.value))} onPointerUp={() => telGebeurtenis('wormgat-casimir')} />
        <span className="wg-ctrl__eind pl-num">{NL2.format(d)} µm</span>
      </div>
      <dl className="wg-lees">
        <div><dt className="pl-label">Druk op de spiegels</dt><dd className="pl-num">{wetenschappelijk(druk)} Pa</dd></div>
        <div>
          <dt className="pl-label">Vergeleken met</dt>
          <dd>{keerPapier >= 1
            ? <>{NL0.format(keerPapier)} × een vel papier op tafel</>
            : <>1/{NL0.format(1 / keerPapier)} van een vel papier op tafel</>}</dd>
        </div>
      </dl>
      <figcaption>
        Ook &lsquo;leeg&rsquo; vacuüm trilt een beetje. Tussen twee spiegels passen minder trillingen dan erbuiten,
        dus is daar iets minder energie: minder dan niets. De druk volgt π²ħc / 240d⁴; halveer de afstand en hij wordt
        zestien keer zo groot. Een duizendste millimeter is al heel dichtbij, en toch is het effect nauwelijks te meten.
      </figcaption>
    </figure>
  )
}

/* ══ 8. Honderd jaar wormgaten ═══════════════════════════════════════════ */

const TIJDLIJN: { jaar: number; soort: string; wie: string; wat: string }[] = [
  { jaar: 1916, soort: 'Berekening', wie: 'Ludwig Flamm',                 wat: 'ziet dat de oplossing voor een zwart gat twee kanten heeft.' },
  { jaar: 1935, soort: 'Berekening', wie: 'Einstein en Rosen',            wat: 'beschrijven de brug tussen die twee kanten.' },
  { jaar: 1957, soort: 'Idee',       wie: 'John Wheeler',                 wat: 'bedenkt het woord wormgat.' },
  { jaar: 1962, soort: 'Berekening', wie: 'Fuller en Wheeler',            wat: 'laten zien dat de brug dichtknijpt voordat iets erdoor kan.' },
  { jaar: 1973, soort: 'Berekening', wie: 'Homer Ellis',                  wat: 'vindt een wormgat zonder horizon.' },
  { jaar: 1988, soort: 'Berekening', wie: 'Morris en Thorne',             wat: 'zetten op een rij wat een doorkruisbaar wormgat nodig heeft. Met Yurtsever: het kan een tijdmachine worden.' },
  { jaar: 1989, soort: 'Berekening', wie: 'Matt Visser',                  wat: 'schat hoeveel exotische materie dat kost.' },
  { jaar: 1992, soort: 'Idee',       wie: 'Stephen Hawking',              wat: 'vermoedt dat de natuur tijdmachines tegenhoudt.' },
  { jaar: 1997, soort: 'Meting',     wie: 'Steve Lamoreaux',              wat: 'meet het Casimir-effect nauwkeurig: negatieve energie bestaat, in het klein.' },
  { jaar: 2013, soort: 'Idee',       wie: 'Maldacena en Susskind',        wat: 'opperen ER = EPR: verstrengeling als piepklein wormgat.' },
  { jaar: 2014, soort: 'Film',       wie: 'Interstellar',                 wat: 'laat een doorgerekend wormgat zien in de bioscoop.' },
  { jaar: 2022, soort: 'Simulatie',  wie: 'Google Sycamore',              wat: 'simuleert een speelgoedmodel op 9 qubits. Geen echt wormgat.' },
]

export function TijdlijnFiguur() {
  return (
    <figure className="wg-fig pl-plate">
      <div className="wg-fig__kop"><span className="pl-label">Fig. 8 · Honderd jaar wormgaten</span><Soort>Tijdlijn</Soort></div>
      <ol className="wg-tijd">
        {TIJDLIJN.map(t => (
          <li key={`${t.jaar}-${t.wie}`} data-soort={t.soort}>
            <span className="wg-tijd__jaar pl-num">{t.jaar}</span>
            <span className="wg-tijd__punt" aria-hidden="true" />
            <span className="wg-tijd__tekst"><strong>{t.wie}</strong> {t.wat}</span>
            <span className="wg-tijd__soort pl-label">{t.soort}</span>
          </li>
        ))}
        <li className="wg-tijd__open">
          <span className="wg-tijd__jaar pl-num">…</span>
          <span className="wg-tijd__punt" aria-hidden="true" />
          <span className="wg-tijd__tekst"><strong>Eerste waarneming van een wormgat</strong> nog niet. Misschien nooit.</span>
          <span className="wg-tijd__soort pl-label">Open</span>
        </li>
      </ol>
    </figure>
  )
}
