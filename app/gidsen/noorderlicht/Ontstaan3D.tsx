'use client'

/* ══════════════════════════════════════════════════════════════════════════
   Ontstaan3D: hoe noorderlicht ontstaat, als draaibare 3D-schets.

   Zon links, de aarde rechts met haar magnetisch veld. Deeltjes uit de
   zonnewind buigen om het magnetisch schild heen; een deel wordt gevangen,
   loopt via de nachtzijde langs een veldlijn naar de pool en laat daar de
   ovaal oplichten. De Kp-schuif verplaatst de ovaal met dezelfde formule als
   de live verwachting (lib/aurora.ts), dus wat je hier ziet, klopt met wat
   /sterrenkijken zegt.

   Eigen canvas, geen 3D-bibliotheek: een draaiende bol, veldlijnen van een
   dipool en een paar honderd deeltjes passen ruim in 2D met een simpele
   projectie. Niet op schaal: het schild ligt in werkelijkheid zo'n tien
   aardstralen ver.
   ══════════════════════════════════════════════════════════════════════════ */

import { useEffect, useRef, useState } from 'react'
import { oordeel, ovaalRand, afstandTotOvaal, GEOMAG_NOORD_NL } from '@/lib/aurora'

type V = [number, number, number]

const RAD = Math.PI / 180
const KANTEL = 20 * RAD                 // aardas van de zon af: noordelijke winter
const POOL: [number, number] = [80.65, -72.68] // geomagnetische noordpool
const NL: [number, number] = [53.2, 6.6]       // Groningen
const OMWENTELING = 48                  // seconden per rondje
const DEELTJES = 240

const kleur = {
  wind: '242,196,109',
  gevangen: '181,212,244',
  veld: '24,95,165',
  groen: '124,255,176',
  rood: '255,96,110',
  inkt: '238,242,251',
  inkt3: '134,142,180',
}

/* ── Vectoren ── */
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const len = (a: V) => Math.hypot(a[0], a[1], a[2])
const norm = (a: V): V => mul(a, 1 / (len(a) || 1))
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

/** Punt op de aarde (breedte, lengte in graden), in het eigen assenstelsel van de aarde. */
const opAarde = (lat: number, lon: number, r = 1): V => {
  const b = lat * RAD, l = lon * RAD
  return [r * Math.cos(b) * Math.cos(l), r * Math.sin(b), -r * Math.cos(b) * Math.sin(l)]
}

/* Basis van de dipool: m is de magnetische as, e1/e2 staan erop loodrecht. */
const M = opAarde(POOL[0], POOL[1])
const E1 = norm(cross(M, [0, 0, 1]))
const E2 = cross(M, E1)

/** Punt in magnetische coördinaten (breedte λ, richting ψ, straal r) naar het aardstelsel. */
const magPunt = (lam: number, psi: number, r: number): V =>
  add(mul(add(mul(E1, Math.cos(psi)), mul(E2, Math.sin(psi))), r * Math.cos(lam)), mul(M, r * Math.sin(lam)))

/** Aardstelsel naar ruimte: eerst de dagelijkse draaiing, dan de kanteling van de as. */
const naarRuimte = (p: V, theta: number): V => {
  const c = Math.cos(theta), s = Math.sin(theta)
  const x = p[0] * c + p[2] * s, z = -p[0] * s + p[2] * c, y = p[1]
  const ck = Math.cos(-KANTEL), sk = Math.sin(-KANTEL)
  return [x * ck - y * sk, x * sk + y * ck, z]
}

/** De zonnewind drukt het veld aan de dagkant in en rekt het aan de nachtkant uit. */
const vervorm = (p: V, kp: number): V => {
  const r = len(p)
  if (r <= 1) return p
  const t = Math.min(1, (r - 1) / 3)
  const f = p[0] < 0 ? 1 - 0.34 * t * (1 + kp / 18) : 1 + 0.9 * t
  return [p[0] * f, p[1], p[2]]
}

const schildStraal = (kp: number) => 3.7 - 0.13 * kp

interface Deeltje { p: V; v: V; vangen: boolean; pad?: { p0: V; psi: number; h: number; lam: number; u: number } }
interface Flits { psi: number; h: number; leven: number }

function nieuwDeeltje(kp: number, x = -11): Deeltje {
  const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 3.6
  return {
    p: [x, Math.cos(a) * r, Math.sin(a) * r],
    v: [1, 0, 0],
    vangen: Math.random() < 0.05 + 0.035 * kp,
  }
}

export default function Ontstaan3D() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [kp, setKp] = useState(6)
  const [loopt, setLoopt] = useState(true)
  const staat = useRef({ kp: 6, loopt: true, yaw: -0.62, pitch: 0.34, theta: 1.9, sleep: null as null | { x: number; y: number; yaw: number; pitch: number } })
  const teken = useRef<() => void>(() => {})

  useEffect(() => { staat.current.kp = kp; teken.current() }, [kp])
  useEffect(() => { staat.current.loopt = loopt }, [loopt])

  useEffect(() => {
    const cv = canvas.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    const st = staat.current
    const stil = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (stil) { st.loopt = false; setLoopt(false) }

    let W = 0, H = 0, dpr = 1, Rpx = 60, cx = 0, cy = 0
    let deeltjes: Deeltje[] = Array.from({ length: DEELTJES }, () => nieuwDeeltje(st.kp, -11 + Math.random() * 7))
    let flitsen: Flits[] = []
    let font = 'sans-serif'

    const maat = () => {
      const rect = cv.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = rect.width; H = rect.height
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
      const smal = W < 620
      Rpx = smal ? Math.min(W * 0.17, H * 0.16) : Math.min(W * 0.1, H * 0.19)
      cx = W * (smal ? 0.56 : 0.6); cy = H * (smal ? 0.56 : 0.54)
      font = getComputedStyle(cv).fontFamily || 'sans-serif'
      teken.current()
    }

    /* ── Kijkrichting en projectie ── */
    const kijk = (p: V): V => {
      const cy_ = Math.cos(st.yaw), sy = Math.sin(st.yaw)
      const x = p[0] * cy_ + p[2] * sy, z = -p[0] * sy + p[2] * cy_
      const cp = Math.cos(st.pitch), sp = Math.sin(st.pitch)
      return [x, p[1] * cp - z * sp, p[1] * sp + z * cp]
    }
    const D = 18
    const proj = (q: V) => {
      const k = D / (D - q[2])
      return { x: cx + q[0] * k * Rpx, y: cy - q[1] * k * Rpx, k, verborgen: q[2] < 0 && q[0] * q[0] + q[1] * q[1] < 1 }
    }
    const scherm = (p: V) => proj(kijk(p))

    const label = (tekst: string, x: number, y: number, kl = kleur.inkt3, uitlijn: CanvasTextAlign = 'left') => {
      ctx.font = `600 ${W < 620 ? 9.5 : 10.5}px ${font}`
      ctx.textAlign = uitlijn
      ctx.fillStyle = `rgb(${kl})`
      if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '1.6px'
      ctx.fillText(tekst.toUpperCase(), x, y)
    }

    const lijn = (pts: V[], stijl: string, breed: number) => {
      ctx.strokeStyle = stijl; ctx.lineWidth = breed
      ctx.beginPath()
      let aan = false
      for (const p of pts) {
        const s = scherm(p)
        if (s.verborgen) { aan = false; continue }
        if (!aan) { ctx.moveTo(s.x, s.y); aan = true } else ctx.lineTo(s.x, s.y)
      }
      ctx.stroke()
    }

    const tekenFrame = () => {
      const kpNu = st.kp
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)

      /* Zon: een gloed aan de linkerrand. */
      const zon = scherm([-13, 0, 0])
      const zx = Math.min(zon.x, W * 0.06), zr = Math.max(H * 0.42, 120)
      const g = ctx.createRadialGradient(zx, zon.y, 0, zx, zon.y, zr)
      g.addColorStop(0, 'rgba(255,226,160,0.95)')
      g.addColorStop(0.18, 'rgba(242,170,80,0.55)')
      g.addColorStop(0.55, 'rgba(200,110,50,0.10)')
      g.addColorStop(1, 'rgba(200,110,50,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      label('Zon', 16, 26, '255,226,160')

      /* Magnetisch schild: de grens waar de zonnewind omheen buigt. */
      const rs = schildStraal(kpNu)
      const schild: V[] = []
      for (let a = 100; a <= 260; a += 4) schild.push([Math.cos(a * RAD) * rs, Math.sin(a * RAD) * rs, 0])
      ctx.setLineDash([3, 5])
      lijn(schild, 'rgba(181,212,244,0.28)', 1)
      ctx.setLineDash([])
      const sl = scherm([Math.cos(128 * RAD) * rs, Math.sin(128 * RAD) * rs, 0])
      if (W >= 620) label('Magnetisch schild', sl.x - 6, sl.y - 8, kleur.inkt3, 'right')

      /* De aarde: dag links, nacht rechts, met een graadnet. */
      const zonRichting = kijk([-1, 0, 0])
      const gx = zonRichting[0], gy = -zonRichting[1]
      const gl = Math.hypot(gx, gy) || 1
      const ag = ctx.createLinearGradient(cx + (gx / gl) * Rpx, cy + (gy / gl) * Rpx, cx - (gx / gl) * Rpx, cy - (gy / gl) * Rpx)
      ag.addColorStop(0, '#355a8f')
      ag.addColorStop(0.45, '#1c2f55')
      ag.addColorStop(0.62, '#0f1832')
      ag.addColorStop(1, '#0a1026')
      ctx.fillStyle = ag
      ctx.beginPath(); ctx.arc(cx, cy, Rpx, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = 'rgba(181,212,244,0.25)'; ctx.lineWidth = 1
      ctx.stroke()
      for (let lat = -60; lat <= 60; lat += 30) {
        const pts: V[] = []
        for (let lon = 0; lon <= 360; lon += 6) pts.push(naarRuimte(opAarde(lat, lon), st.theta))
        lijn(pts, 'rgba(181,212,244,0.10)', 1)
      }
      for (let lon = 0; lon < 360; lon += 30) {
        const pts: V[] = []
        for (let lat = -90; lat <= 90; lat += 6) pts.push(naarRuimte(opAarde(lat, lon), st.theta))
        lijn(pts, 'rgba(181,212,244,0.10)', 1)
      }

      /* Veldlijnen van de dipool, vervormd door de zonnewind. */
      for (const L of [2.2, 3.4, 5.2]) {
        const lamMax = Math.acos(Math.sqrt(1 / L))
        for (let psi = Math.PI / 6; psi < Math.PI * 2; psi += Math.PI / 3) {
          const pts: V[] = []
          for (let i = 0; i <= 48; i++) {
            const lam = -lamMax + (2 * lamMax * i) / 48
            const r = L * Math.cos(lam) ** 2
            pts.push(vervorm(naarRuimte(magPunt(lam, psi, r), st.theta), kpNu))
          }
          lijn(pts, `rgba(${kleur.veld},${L > 5 ? 0.42 : 0.58})`, 1)
        }
      }

      /* Deeltjes van de zonnewind. */
      ctx.globalCompositeOperation = 'lighter'
      for (const d of deeltjes) {
        const s = scherm(d.p)
        if (s.verborgen) continue
        if (d.pad) {
          ctx.fillStyle = `rgba(${kleur.gevangen},0.95)`
          ctx.beginPath(); ctx.arc(s.x, s.y, 1.9 * s.k, 0, Math.PI * 2); ctx.fill()
          continue
        }
        const staart = scherm(add(d.p, mul(d.v, -0.22)))
        ctx.strokeStyle = `rgba(${kleur.wind},0.7)`
        ctx.lineWidth = 1.4 * s.k
        ctx.beginPath(); ctx.moveTo(staart.x, staart.y); ctx.lineTo(s.x, s.y); ctx.stroke()
      }

      /* De ovaal, in beide halfronden, met flitsen waar deeltjes binnenkomen. */
      const rand = ovaalRand(kpNu) * RAD
      const basis = Math.min(1, Math.max(0.14, (kpNu - 1) / 7))
      for (const h of [1, -1]) {
        for (let i = 0; i < 90; i++) {
          const psi = (i / 90) * Math.PI * 2
          let extra = 0
          for (const f of flitsen) {
            if (f.h !== h) continue
            const dpsi = Math.atan2(Math.sin(psi - f.psi), Math.cos(psi - f.psi))
            extra += f.leven * Math.exp(-(dpsi * dpsi) / 0.05)
          }
          const sterkte = Math.min(1, basis * (h > 0 ? 1 : 0.6) + extra * 0.9)
          const laag = scherm(naarRuimte(magPunt(h * rand, psi, 1.015), st.theta))
          if (laag.verborgen) continue
          const hoog = scherm(naarRuimte(magPunt(h * rand, psi, 1.09 + 0.014 * kpNu), st.theta))
          const gr = ctx.createLinearGradient(laag.x, laag.y, hoog.x, hoog.y)
          gr.addColorStop(0, `rgba(${kleur.groen},${0.6 * sterkte})`)
          gr.addColorStop(0.5, `rgba(${kleur.groen},${0.22 * sterkte})`)
          gr.addColorStop(1, `rgba(${kleur.rood},${(kpNu >= 5 ? 0.45 : 0.18) * sterkte})`)
          ctx.strokeStyle = gr
          ctx.lineWidth = 2 * laag.k
          ctx.beginPath(); ctx.moveTo(laag.x, laag.y); ctx.lineTo(hoog.x, hoog.y); ctx.stroke()
        }
      }
      ctx.globalCompositeOperation = 'source-over'

      /* Nederland op de bol. */
      const nl = scherm(naarRuimte(opAarde(NL[0], NL[1], 1.002), st.theta))
      if (!nl.verborgen) {
        ctx.fillStyle = `rgb(${kleur.inkt})`
        ctx.beginPath(); ctx.arc(nl.x, nl.y, 3, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = `rgba(${kleur.inkt},0.55)`; ctx.lineWidth = 1
        ctx.beginPath(); ctx.arc(nl.x, nl.y, 7, 0, Math.PI * 2); ctx.stroke()
        label('Nederland', nl.x + 11, nl.y + 4, kleur.inkt)
      }

      /* Labels voor zonnewind en ovaal. */
      const wl = scherm([-8.4, 3.9, 0])
      label('Zonnewind', Math.max(16, wl.x), Math.max(48, wl.y), '242,196,109')
      const pool = scherm(naarRuimte(mul(M, 1.3), st.theta))
      label('Noorderlichtovaal', pool.x - 14, Math.max(20, pool.y - 26), kleur.groen, 'right')
    }

    const stap = (dt: number) => {
      const kpNu = st.kp
      st.theta += (dt / OMWENTELING) * Math.PI * 2
      const snel = (2.3 + 0.32 * kpNu) * dt
      const rs = schildStraal(kpNu)
      const rand = ovaalRand(kpNu) * RAD
      for (let i = 0; i < deeltjes.length; i++) {
        const d = deeltjes[i]
        if (d.pad) {
          const pd = d.pad
          pd.u += dt / 2.4
          if (pd.u >= 1) {
            flitsen.push({ psi: pd.psi, h: pd.h, leven: 1 })
            deeltjes[i] = nieuwDeeltje(kpNu)
            continue
          }
          const L = 1 / Math.cos(pd.lam) ** 2
          const evenaar = vervorm(naarRuimte(magPunt(0, pd.psi, L), st.theta), kpNu)
          if (pd.u < 0.35) {
            const t = pd.u / 0.35
            d.p = add(mul(pd.p0, 1 - t), mul(evenaar, t))
          } else {
            const w = (pd.u - 0.35) / 0.65
            const lam = pd.h * w * pd.lam
            d.p = vervorm(naarRuimte(magPunt(lam, pd.psi, L * Math.cos(lam) ** 2), st.theta), kpNu)
          }
          continue
        }
        d.p = add(d.p, mul(d.v, snel))
        const r = len(d.p)
        if (r < rs) {
          if (d.vangen && d.p[0] < 0.6) {
            /* Gevangen: via de nachtzijde langs een veldlijn naar een pool. */
            const nacht = Math.atan2(dot(naarRuimte(E2, st.theta), [1, 0, 0]), dot(naarRuimte(E1, st.theta), [1, 0, 0]))
            d.pad = { p0: d.p, psi: nacht + (Math.random() - 0.5) * 2.4, h: Math.random() < 0.72 ? 1 : -1, lam: rand, u: 0 }
            continue
          }
          const n = mul(d.p, 1 / r)
          const vn = dot(d.v, n)
          if (vn < 0) d.v = norm(add(d.v, mul(n, -vn * 1.05)))
          d.p = mul(n, rs)
        } else if (d.p[0] > 1.5) {
          d.v = norm(add(d.v, mul([1, 0, 0], 0.04)))
        }
        if (d.p[0] > 12 || Math.abs(d.p[1]) > 9 || Math.abs(d.p[2]) > 9) deeltjes[i] = nieuwDeeltje(kpNu)
      }
      flitsen = flitsen.map(f => ({ ...f, leven: f.leven - dt * 0.9 })).filter(f => f.leven > 0)
    }

    teken.current = () => { if (W > 0) tekenFrame() }

    /* Bij minder beweging: een stilstaand beeld dat al even gelopen heeft. */
    if (stil) for (let i = 0; i < 240; i++) stap(1 / 60)

    const ro = new ResizeObserver(maat)
    ro.observe(cv)
    maat()

    let zichtbaar = true
    const io = new IntersectionObserver(es => { zichtbaar = es[0]?.isIntersecting ?? true })
    io.observe(cv)

    let vorige = performance.now(), raf = 0
    const lus = (nu: number) => {
      const dt = Math.min(0.05, (nu - vorige) / 1000)
      vorige = nu
      if (st.loopt && zichtbaar && !document.hidden) { stap(dt); tekenFrame() }
      raf = requestAnimationFrame(lus)
    }
    raf = requestAnimationFrame(lus)

    /* Slepen draait de kijkrichting. */
    const neer = (e: PointerEvent) => {
      st.sleep = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch }
      cv.setPointerCapture(e.pointerId)
    }
    const beweeg = (e: PointerEvent) => {
      if (!st.sleep) return
      st.yaw = Math.max(-1.3, Math.min(0.9, st.sleep.yaw - (e.clientX - st.sleep.x) * 0.006))
      st.pitch = Math.max(-0.7, Math.min(0.85, st.sleep.pitch + (e.clientY - st.sleep.y) * 0.006))
      tekenFrame()
    }
    const op = () => { st.sleep = null }
    cv.addEventListener('pointerdown', neer)
    cv.addEventListener('pointermove', beweeg)
    cv.addEventListener('pointerup', op)
    cv.addEventListener('pointercancel', op)

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      cv.removeEventListener('pointerdown', neer)
      cv.removeEventListener('pointermove', beweeg)
      cv.removeEventListener('pointerup', op)
      cv.removeEventListener('pointercancel', op)
      deeltjes = []
    }
  }, [])

  const o = oordeel(kp)
  const rand = ovaalRand(kp)
  const km = afstandTotOvaal(kp)
  const ligging = km > 20
    ? `${km.toLocaleString('nl-NL')} km ten noorden van Groningen`
    : km < -20 ? `${(-km).toLocaleString('nl-NL')} km ten zuiden van Groningen` : 'vrijwel boven Groningen'

  return (
    <figure className="pl-nl3d">
      <div className="pl-nl3d__doek">
        <canvas
          ref={canvas}
          className="pl-nl3d__canvas"
          role="img"
          aria-label={`Schets: deeltjes van de zon worden door het magnetisch veld van de aarde naar de polen geleid. Bij Kp ${kp} ligt de noorderlichtovaal ${ligging}.`}
        />
        <p className="pl-nl3d__hint" aria-hidden="true">Sleep om te draaien · niet op schaal</p>
      </div>

      <div className="pl-nl3d__bedien">
        <label className="pl-nl3d__schuif">
          <span className="pl-label">Kp-index</span>
          <input
            type="range" min={0} max={9} step={1} value={kp}
            onChange={e => setKp(Number(e.target.value))}
            aria-valuetext={`Kp ${kp}: ${o.kort}`}
          />
          <span className="pl-nl3d__kp">{kp}</span>
        </label>
        <button type="button" className="pl-btn pl-nl3d__knop" aria-pressed={!loopt} onClick={() => setLoopt(l => !l)}>
          {loopt ? 'Pauzeer' : 'Speel af'}
        </button>
      </div>

      <figcaption className="pl-nl3d__uit" aria-live="polite">
        <strong className="pl-nl3d__oordeel" data-toon={o.toon}>{o.kort}</strong>
        <span>{o.uitleg}</span>
        <span className="pl-nl3d__maat">
          Rand van de ovaal: {rand.toLocaleString('nl-NL', { maximumFractionDigits: 1 })}° geomagnetisch, {ligging}
          {' '}(Noord-Nederland ligt op {GEOMAG_NOORD_NL.toLocaleString('nl-NL', { minimumFractionDigits: 1 })}°).
        </span>
      </figcaption>
    </figure>
  )
}
