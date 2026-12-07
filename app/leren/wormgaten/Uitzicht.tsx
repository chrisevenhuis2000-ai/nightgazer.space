'use client'

/* ══════════════════════════════════════════════════════════════════════════
   Het uitzicht door een wormgat, echt doorgerekend.

   Voor elke afstand tot de keel volgen we ruim duizend lichtstralen door de
   gekromde ruimte (lib/wormgat.ts). Elke pixel zoekt daarna op waar zijn
   straal vandaan komt: van onze sterrenhemel of van die aan de overkant.
   Slepen = rondkijken, de schuif = vooruit of achteruit vliegen.
   ══════════════════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useRef, useState } from 'react'
import { maakHemel, straaltabel, tekenUitzicht, keelHoek, type Hemel, type Straaltabel } from '@/lib/wormgat'
import { telGebeurtenis } from '@/lib/tel'

/* De hemels kosten even rekenwerk; één keer per bezoek is genoeg. */
const hemels = new Map<string, Hemel>()
function hemel(kant: 'hier' | 'daar', raster: boolean): Hemel {
  const k = `${kant}-${raster ? 1 : 0}`
  let h = hemels.get(k)
  if (!h) { h = maakHemel(kant, 1024, raster); hemels.set(k, h) }
  return h
}

const NL1 = new Intl.NumberFormat('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const START = 3.5
const GRENS = 12

function plekTekst(l: number) {
  if (Math.abs(l) < 0.35) return 'in de keel'
  return l > 0 ? 'aan onze kant' : 'aan de overkant'
}

export default function Uitzicht({ stil = false, beginL = START, beginYaw = 0 }: {
  /** Alleen het beeld, zonder knoppen (voor bovenaan de pagina). */
  stil?: boolean
  beginL?: number
  beginYaw?: number
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [l, setL] = useState(beginL)
  const [raster, setRaster] = useState(false)
  const [vliegt, setVliegt] = useState(false)
  const [klaar, setKlaar] = useState(false)
  const kijk = useRef({ yaw: beginYaw, pitch: 0 })
  const tabel = useRef<{ l: number; t: Straaltabel } | null>(null)
  const vuil = useRef(true)
  const sleep = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null)
  const [, setTik] = useState(0)

  const instel = useRef({ l, raster })
  instel.current = { l, raster }

  /* Maat: het canvas rekent op ongeveer de helft van de schermpixels. */
  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const meet = () => {
      const css = el.parentElement!.clientWidth
      const w = Math.max(200, Math.min(stil ? 420 : 640, Math.round(css / 1.5)))
      const h = Math.round(w * (css < 560 ? 0.9 : 0.58))
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; vuil.current = true }
    }
    meet()
    const ro = new ResizeObserver(meet)
    ro.observe(el.parentElement!)
    return () => ro.disconnect()
  }, [stil])

  useEffect(() => { vuil.current = true }, [l, raster])

  /* Tekenen alleen als er iets veranderd is. */
  useEffect(() => {
    let raf = 0
    let zichtbaar = true
    const io = new IntersectionObserver(([e]) => { zichtbaar = e.isIntersecting; if (zichtbaar) vuil.current = true })
    if (canvas.current) io.observe(canvas.current)
    const lus = () => {
      raf = requestAnimationFrame(lus)
      if (!vuil.current || !zichtbaar) return
      const el = canvas.current
      const ctx = el?.getContext('2d')
      if (!el || !ctx) return
      vuil.current = false
      const { l: nu, raster: r } = instel.current
      if (!tabel.current || tabel.current.l !== nu) tabel.current = { l: nu, t: straaltabel(nu, 900) }
      const img = ctx.createImageData(el.width, el.height)
      tekenUitzicht(new Uint32Array(img.data.buffer), el.width, el.height, tabel.current.t,
        hemel('hier', r), hemel('daar', r), { ...kijk.current, fov: 0.62 })
      ctx.putImageData(img, 0, 0)
      setKlaar(true)
    }
    raf = requestAnimationFrame(lus)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [])

  /* Vlieg in acht seconden van onze kant naar de overkant. */
  useEffect(() => {
    if (!vliegt) return
    let raf = 0
    const t0 = performance.now(), van = instel.current.l > -GRENS + 1 ? instel.current.l : GRENS
    const duur = 9000 * (van + GRENS) / (2 * GRENS)
    const stap = (nu: number) => {
      const f = Math.min(1, (nu - t0) / duur)
      // Rustig op gang, rustig uit.
      const e = f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2
      setL(Math.round((van + (-GRENS - van) * e) * 20) / 20)
      if (f < 1) raf = requestAnimationFrame(stap); else setVliegt(false)
    }
    raf = requestAnimationFrame(stap)
    return () => cancelAnimationFrame(raf)
  }, [vliegt])

  const neer = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stil) return
    e.currentTarget.setPointerCapture(e.pointerId)
    sleep.current = { x: e.clientX, y: e.clientY, ...kijk.current }
  }, [stil])
  const beweeg = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = sleep.current
    if (!s) return
    const br = e.currentTarget.clientWidth || 1
    kijk.current = {
      yaw: s.yaw - ((e.clientX - s.x) / br) * 1.6,
      pitch: Math.max(-1.2, Math.min(1.2, s.pitch + ((e.clientY - s.y) / br) * 1.6)),
    }
    vuil.current = true
  }, [])
  const los = useCallback(() => {
    if (sleep.current) telGebeurtenis('wormgat-rondkijken')
    sleep.current = null
  }, [])

  function draai(hoek: number) {
    kijk.current = { yaw: kijk.current.yaw + hoek, pitch: kijk.current.pitch }
    vuil.current = true
    setTik(t => t + 1)
  }

  function toets(e: React.KeyboardEvent) {
    const stapje = 0.12
    if (e.key === 'ArrowLeft') { draai(stapje); e.preventDefault() }
    else if (e.key === 'ArrowRight') { draai(-stapje); e.preventDefault() }
    else if (e.key === 'ArrowUp') { kijk.current.pitch = Math.max(-1.2, kijk.current.pitch - stapje); vuil.current = true; e.preventDefault() }
    else if (e.key === 'ArrowDown') { kijk.current.pitch = Math.min(1.2, kijk.current.pitch + stapje); vuil.current = true; e.preventDefault() }
  }

  const vooruit = Math.abs(((kijk.current.yaw % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) < Math.PI / 2
  const hoek = keelHoek(l) * 2 * 180 / Math.PI

  if (stil) {
    return (
      <div className="wg-zicht wg-zicht--stil">
        <canvas ref={canvas} className="wg-zicht__canvas" role="img"
          aria-label="Berekend uitzicht op een wormgat: in een bol midden in onze sterrenhemel zie je een andere sterrenhemel, met een warme nevel en een spiraalstelsel." />
        {!klaar && <span className="wg-zicht__laad pl-label">Lichtstralen rekenen…</span>}
      </div>
    )
  }

  return (
    <div className="wg-zicht">
      <div className="wg-fig__kop wg-zicht__kop"><span className="pl-label">Fig. 6 · Het uitzicht</span><span className="wg-soort pl-label">Echte berekening</span></div>
      <div className="wg-zicht__vak">
        <canvas
          ref={canvas}
          className="wg-zicht__canvas"
          tabIndex={0}
          role="img"
          aria-label={`Uitzicht ${plekTekst(l)}, ${NL1.format(Math.abs(l))} keelstralen van de keel. Sleep of gebruik de pijltjestoetsen om rond te kijken.`}
          onPointerDown={neer}
          onPointerMove={beweeg}
          onPointerUp={los}
          onPointerCancel={los}
          onKeyDown={toets}
        />
        {!klaar && <span className="wg-zicht__laad pl-label">Lichtstralen rekenen…</span>}
        <div className="wg-hud" aria-hidden="true">
          <span><span className="wg-hud__k">Plek</span>{plekTekst(l)}</span>
          <span><span className="wg-hud__k">Tot de keel</span><span className="pl-num">{NL1.format(Math.abs(l))} b₀</span></span>
          <span><span className="wg-hud__k">Je kijkt</span>{vooruit ? 'vooruit' : 'achterom'}</span>
        </div>
      </div>

      <div className="wg-ctrl">
        <label className="sr-only" htmlFor="wg-l">Plek</label>
        <span className="pl-label" aria-hidden="true">onze kant</span>
        <input id="wg-l" type="range" min={-GRENS} max={GRENS} step={0.05} value={-l}
          aria-valuetext={`${NL1.format(Math.abs(l))} keelstralen ${plekTekst(l)}`}
          onChange={e => { setVliegt(false); setL(-Number(e.target.value)) }} />
        <span className="wg-ctrl__eind wg-ctrl__eind--l pl-label" aria-hidden="true">overkant</span>
      </div>
      <div className="wg-ctrl wg-ctrl--knoppen">
        <button type="button" className="pl-btn" onClick={() => { setVliegt(v => !v); telGebeurtenis('wormgat-vlieg') }}>
          {vliegt ? 'Stop' : l <= -GRENS + 0.5 ? 'Nog een keer' : 'Vlieg erdoorheen'}
        </button>
        <button type="button" className="wg-knop" onClick={() => draai(Math.PI)}>Kijk achterom</button>
        <button type="button" className="wg-knop" aria-pressed={raster} onClick={() => setRaster(r => !r)}>Raster</button>
        <button type="button" className="wg-knop" onClick={() => { setVliegt(false); setL(START); kijk.current = { yaw: 0, pitch: 0 }; vuil.current = true; setTik(t => t + 1) }}>Opnieuw</button>
      </div>
      <p className="wg-zicht__lees">
        {Math.abs(l) < 0.35
          ? 'Je zit precies in de keel. Vooruit en achterom zie je nu allebei een halve hemel.'
          : <>De opening beslaat vanaf hier <span className="pl-num">{NL1.format(hoek)}°</span> van je blikveld. {l > 0
              ? 'In de bol zie je de hemel van de overkant; de rand eromheen is onze eigen hemel, sterk vervormd.'
              : 'Kijk achterom: nu zit onze eigen hemel in de bol.'}</>}
      </p>
    </div>
  )
}
