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
const ZON_RITME = 11           // seconden tussen twee uitbarstingen in de schets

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
  const staat = useRef({ kp: 6, loopt: true, yaw: -0.62, pitch: 0.34, theta: 1.9, tijd: 0, sleep: null as null | { x: number; y: number; theta: number; pitch: number } })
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

    /* NASA-kaarten: Blue Marble (december 2004) voor de dag, Black Marble 2012 voor de nacht.
       Lokaal in /public, omdat we hun pixels lezen (dat mag niet van een ander domein). */
    const TW = 1024, TH = 512
    let dag: Uint8ClampedArray | null = null, nacht: Uint8ClampedArray | null = null
    const laad = (src: string, klaar: (d: Uint8ClampedArray) => void) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = TW; c.height = TH
        const x = c.getContext('2d', { willReadFrequently: true })
        if (!x) return
        x.drawImage(img, 0, 0, TW, TH)
        klaar(x.getImageData(0, 0, TW, TH).data)
        teken.current()
      }
      img.src = src
    }
    laad('/img/noorderlicht/aarde-dag.jpg', d => { dag = d })
    laad('/img/noorderlicht/aarde-nacht.jpg', d => { nacht = d })
    /* De SDO-opname krijgt een ronde, zachte rand, zodat de zwarte achtergrond
       van de foto niet als vierkant in beeld komt. */
    const zonBeeld = document.createElement('canvas')
    zonBeeld.width = zonBeeld.height = 0
    {
      const img = new Image()
      img.onload = () => {
        const n = img.naturalWidth
        zonBeeld.width = zonBeeld.height = n
        const x = zonBeeld.getContext('2d')
        if (!x) return
        x.drawImage(img, 0, 0, n, n)
        x.globalCompositeOperation = 'destination-in'
        const m = x.createRadialGradient(n / 2, n / 2, n * 0.36, n / 2, n / 2, n * 0.5)
        m.addColorStop(0, 'rgba(0,0,0,1)')
        m.addColorStop(0.35, 'rgba(0,0,0,0.75)')
        m.addColorStop(1, 'rgba(0,0,0,0)')
        x.fillStyle = m
        x.fillRect(0, 0, n, n)
        teken.current()
      }
      img.src = '/img/noorderlicht/zon-sdo.jpg'
    }

    /* Zachte lichtpuntjes, één keer getekend en daarna alleen gestempeld. */
    const maakSprite = (rgb: string) => {
      const c = document.createElement('canvas'); c.width = c.height = 32
      const x = c.getContext('2d')
      if (x) {
        const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16)
        gr.addColorStop(0, `rgba(${rgb},1)`)
        gr.addColorStop(0.28, `rgba(${rgb},0.5)`)
        gr.addColorStop(1, `rgba(${rgb},0)`)
        x.fillStyle = gr; x.fillRect(0, 0, 32, 32)
      }
      return c
    }
    const SPR = { wind: maakSprite('255,214,150'), gevangen: maakSprite('200,228,255'), groen: maakSprite(kleur.groen), rood: maakSprite(kleur.rood) }

    const bol = document.createElement('canvas')
    const bolCtx = bol.getContext('2d')
    let bolData: ImageData | null = null, bolN = 0
    const sterren = document.createElement('canvas')

    /* De bol pixel voor pixel: elke pixel terug naar breedte en lengte op de kaart. */
    const tekenBol = () => {
      if (!bolCtx || !bolData || !dag || !nacht) return false
      const N = bolN, px = bolData.data, kd = dag, kn = nacht
      const cyw = Math.cos(st.yaw), syw = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch)
      const ck = Math.cos(KANTEL), sk = Math.sin(KANTEL), ct = Math.cos(st.theta), stt = Math.sin(st.theta)
      for (let j = 0; j < N; j++) {
        const vy = 1 - (2 * (j + 0.5)) / N
        for (let i = 0; i < N; i++) {
          const vx = (2 * (i + 0.5)) / N - 1
          const o = (j * N + i) * 4
          const rr = vx * vx + vy * vy
          if (rr > 1) { px[o + 3] = 0; continue }
          const vz = Math.sqrt(1 - rr)
          const y1 = vy * cp + vz * sp, z1 = -vy * sp + vz * cp
          const wx = vx * cyw - z1 * syw, wz = vx * syw + z1 * cyw
          const ex0 = wx * ck - y1 * sk, ey = wx * sk + y1 * ck
          const ex = ex0 * ct - wz * stt, ez = ex0 * stt + wz * ct
          const lat = Math.asin(Math.max(-1, Math.min(1, ey))), lon = Math.atan2(-ez, ex)
          let u = ((lon / Math.PI + 1) * 0.5 * TW) | 0; if (u >= TW) u = TW - 1
          let v = ((0.5 - lat / Math.PI) * TH) | 0; if (v >= TH) v = TH - 1
          const t = (v * TW + u) * 4
          const licht = -wx
          const d = Math.min(1, Math.max(0, (licht + 0.08) / 0.26))
          const helder = (0.2 + 0.9 * Math.max(0, licht)) * d
          const nl = (1 - d) * 1.5
          const rand = (1 - vz) ** 3
          px[o] = kd[t] * helder + kn[t] * nl + 30 * rand * d
          px[o + 1] = kd[t + 1] * helder + kn[t + 1] * nl * 0.9 + 80 * rand * d
          px[o + 2] = kd[t + 2] * helder + kn[t + 2] * nl * 0.7 + 150 * rand * (0.3 + 0.7 * d)
          px[o + 3] = rr > 0.97 ? 255 * (1 - rr) / 0.03 : 255
        }
      }
      bolCtx.putImageData(bolData, 0, 0)
      return true
    }

    const maat = () => {
      const rect = cv.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = rect.width; H = rect.height
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
      const smal = W < 620
      Rpx = smal ? Math.min(W * 0.17, H * 0.16) : Math.min(W * 0.1, H * 0.19)
      cx = W * (smal ? 0.56 : 0.6); cy = H * (smal ? 0.56 : 0.54)
      font = getComputedStyle(cv).fontFamily || 'sans-serif'
      bolN = Math.max(16, Math.ceil(2 * Rpx * Math.min(dpr, 1.5)))
      bol.width = bol.height = bolN
      bolData = bolCtx ? bolCtx.createImageData(bolN, bolN) : null
      /* Vaste sterrenhemel, met een vast zaadje zodat hij niet verspringt. */
      sterren.width = Math.round(W * dpr); sterren.height = Math.round(H * dpr)
      const sc = sterren.getContext('2d')
      if (sc) {
        let zaad = 7
        const rnd = () => { zaad = (zaad * 16807) % 2147483647; return zaad / 2147483647 }
        sc.scale(dpr, dpr)
        for (let i = 0; i < Math.round(W * H / 2600); i++) {
          const a = 0.15 + rnd() * 0.5, r = rnd() < 0.08 ? 1.2 : 0.7
          sc.fillStyle = `rgba(220,230,255,${a})`
          sc.beginPath(); sc.arc(rnd() * W, rnd() * H, r, 0, Math.PI * 2); sc.fill()
        }
      }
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
      /* Donkere rand om de letters, zodat een label leesbaar blijft boven de gloed. */
      ctx.lineJoin = 'round'
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(8,10,24,0.85)'
      ctx.strokeText(tekst.toUpperCase(), x, y)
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

      /* Sterren en de zon: een echte SDO-opname. */
      ctx.drawImage(sterren, 0, 0, W, H)
      /* De zon staat recht tegenover de aarde, op de lijn zon-aarde. Het middelpunt
         ligt net buiten de linkerrand, zodat een rustige sikkel in beeld blijft. */
      const zs = Math.max(Math.min(H * 0.7, W * 0.42), 150)
      const zx = -zs * 0.16, zy = cy, zr = zs * 1.1
      /* De zon leeft: de gloed ademt, de schijf draait langzaam, en om de
         ZON_RITME seconden volgt een uitbarsting richting de aarde. */
      const fase = (st.tijd % ZON_RITME) / ZON_RITME
      const uitbarsting = fase < 0.16 ? Math.sin((fase / 0.16) * Math.PI) : 0
      const adem = 0.45 * (1 + 0.12 * Math.sin(st.tijd * 1.1)) + 0.2 * uitbarsting
      const g = ctx.createRadialGradient(zx, zy, zs * 0.3, zx, zy, zr)
      g.addColorStop(0, `rgba(255,190,110,${adem.toFixed(3)})`)
      g.addColorStop(0.3, 'rgba(240,130,60,0.12)')
      g.addColorStop(1, 'rgba(200,90,40,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      if (zonBeeld.width) {
        ctx.save()
        ctx.translate(zx, zy)
        ctx.rotate(Math.sin(st.tijd * 0.05) * 0.35)
        ctx.drawImage(zonBeeld, -zs / 2, -zs / 2, zs, zs)
        ctx.restore()
      }
      if (uitbarsting > 0) {
        /* Uitbarsting aan de rand van de zon, aan de kant van de aarde. */
        const ux = zx + zs * 0.38, ur = zs * (0.12 + 0.35 * (fase / 0.16))
        const u = ctx.createRadialGradient(ux, zy, 0, ux, zy, ur)
        u.addColorStop(0, `rgba(255,235,180,${(0.85 * uitbarsting).toFixed(3)})`)
        u.addColorStop(0.4, `rgba(255,150,70,${(0.35 * uitbarsting).toFixed(3)})`)
        u.addColorStop(1, 'rgba(255,120,50,0)')
        ctx.globalCompositeOperation = 'lighter'
        ctx.fillStyle = u
        ctx.fillRect(ux - ur, zy - ur, ur * 2, ur * 2)
        ctx.globalCompositeOperation = 'source-over'
      }
      label('Zon', 16, Math.max(26, zy - zs * 0.39 - 14), '255,226,160')

      /* Magnetisch schild: de grens waar de zonnewind omheen buigt. */
      const rs = schildStraal(kpNu)
      const schild: V[] = []
      for (let a = 100; a <= 260; a += 4) schild.push([Math.cos(a * RAD) * rs, Math.sin(a * RAD) * rs, 0])
      ctx.setLineDash([3, 5])
      lijn(schild, 'rgba(181,212,244,0.28)', 1)
      ctx.setLineDash([])
      const sl = scherm([Math.cos(128 * RAD) * rs, Math.sin(128 * RAD) * rs, 0])
      if (W >= 620) label('Magnetisch schild', sl.x - 6, sl.y - 8, kleur.inkt3, 'right')

      /* De aarde: Blue Marble aan de dagkant, Black Marble (stadslichten) aan de nachtkant. */
      if (tekenBol()) {
        ctx.drawImage(bol, cx - Rpx, cy - Rpx, Rpx * 2, Rpx * 2)
      } else {
        ctx.fillStyle = '#16264a'
        ctx.beginPath(); ctx.arc(cx, cy, Rpx, 0, Math.PI * 2); ctx.fill()
      }
      /* Dampkring: een dunne blauwe rand. */
      const atm = ctx.createRadialGradient(cx, cy, Rpx * 0.97, cx, cy, Rpx * 1.1)
      atm.addColorStop(0, 'rgba(110,170,255,0.32)')
      atm.addColorStop(1, 'rgba(110,170,255,0)')
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = atm
      ctx.beginPath(); ctx.arc(cx, cy, Rpx * 1.1, 0, Math.PI * 2); ctx.fill()
      ctx.globalCompositeOperation = 'source-over'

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
          lijn(pts, `rgba(90,150,220,${L > 5 ? 0.22 : 0.32})`, 1)
        }
      }

      /* Deeltjes van de zonnewind. */
      ctx.globalCompositeOperation = 'lighter'
      for (const d of deeltjes) {
        const s = scherm(d.p)
        if (s.verborgen) continue
        if (d.pad) {
          const m = 9 * s.k
          ctx.drawImage(SPR.gevangen, s.x - m / 2, s.y - m / 2, m, m)
          continue
        }
        const staart = scherm(add(d.p, mul(d.v, -0.3)))
        ctx.strokeStyle = `rgba(${kleur.wind},0.18)`
        ctx.lineWidth = 1 * s.k
        ctx.beginPath(); ctx.moveTo(staart.x, staart.y); ctx.lineTo(s.x, s.y); ctx.stroke()
        const m = 6 * s.k
        ctx.drawImage(SPR.wind, s.x - m / 2, s.y - m / 2, m, m)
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
          const midden = scherm(naarRuimte(magPunt(h * rand, psi, 1.05 + 0.007 * kpNu), st.theta))
          const m = (7 + 7 * sterkte) * laag.k
          ctx.globalAlpha = Math.min(1, 0.75 * sterkte)
          ctx.drawImage(SPR.groen, laag.x - m / 2, laag.y - m / 2, m, m)
          ctx.globalAlpha = Math.min(1, 0.4 * sterkte)
          ctx.drawImage(SPR.groen, midden.x - m / 2, midden.y - m / 2, m, m)
          ctx.globalAlpha = Math.min(1, (kpNu >= 5 ? 0.5 : 0.2) * sterkte)
          ctx.drawImage(SPR.rood, hoog.x - m * 0.6, hoog.y - m * 0.6, m * 1.2, m * 1.2)
          ctx.globalAlpha = 1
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
      label('Zonnewind', Math.max(16, zx + zs * 0.5, wl.x), Math.max(48, wl.y), '242,196,109')
      const pool = scherm(naarRuimte(mul(M, 1.3), st.theta))
      label('Noorderlichtovaal', pool.x - 14, Math.max(20, pool.y - 26), kleur.groen, 'right')
    }

    const stap = (dt: number) => {
      const kpNu = st.kp
      st.theta += (dt / OMWENTELING) * Math.PI * 2
      const voor = st.tijd % ZON_RITME
      st.tijd += dt
      /* Bij het begin van een uitbarsting vertrekt een dichte wolk deeltjes. */
      if (st.tijd % ZON_RITME < voor) {
        let n = 0
        for (let i = 0; i < deeltjes.length && n < 70; i++) {
          if (deeltjes[i].pad || deeltjes[i].p[0] < -6) continue
          const d = nieuwDeeltje(kpNu, -11.5 - Math.random() * 1.5)
          d.p = [d.p[0], d.p[1] * 0.55, d.p[2] * 0.55]
          deeltjes[i] = d; n++
        }
      }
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

    /* Slepen draait de aarde om haar as en kantelt het beeld een beetje.
       De zon blijft links staan, dus de zonnewind komt altijd van de zon. */
    const neer = (e: PointerEvent) => {
      st.sleep = { x: e.clientX, y: e.clientY, theta: st.theta, pitch: st.pitch }
      cv.setPointerCapture(e.pointerId)
    }
    const beweeg = (e: PointerEvent) => {
      if (!st.sleep) return
      st.theta = st.sleep.theta + (e.clientX - st.sleep.x) * 0.008
      st.pitch = Math.max(0.05, Math.min(0.75, st.sleep.pitch + (e.clientY - st.sleep.y) * 0.004))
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
