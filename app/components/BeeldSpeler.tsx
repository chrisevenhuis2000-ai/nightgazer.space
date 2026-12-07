'use client'

/* BeeldSpeler — de vaste beeldspeler (lichtbak) van NightGazer.
   Eén component voor elk beeld dat je groot wilt kunnen bekijken: een
   artikelbeeld, een galerij, later ook missie- of gidsbeelden.

   Inzoomen: scrollwiel/trackpad, knijpen (twee vingers), dubbelklik of
   dubbeltik, de knoppen − en +, of de toetsen + − 0. Ingezoomd sleep je het
   beeld rond. Niet ingezoomd: vegen of ← → bladert, Esc sluit.
   Heeft een beeld een `zoom`-versie (groter bestand), dan laadt die pas
   als je inzoomt, zodat de eerste weergave snel blijft. */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useScrollLock } from './useScrollLock'

export interface SpelerBeeld {
  /** Weergavebeeld (of .mp4 als `video`). */
  src: string
  /** Optioneel groter bestand voor inzoomen. */
  zoom?: string
  /** Stilstaand beeld voor een video. */
  poster?: string
  alt: string
  titel?: string
  tekst?: string
  credit?: string
  bron?: string
  bronLabel?: string
  video?: boolean
}

const MIN = 1
const MAX = 4
const STAP = 1.6

type Punt = { x: number; y: number }

export function BeeldSpeler({ beelden, index, onIndex, onSluit }: {
  beelden: SpelerBeeld[]
  index: number
  onIndex: (i: number) => void
  onSluit: () => void
}) {
  useScrollLock(true)
  const b = beelden[index]
  const meer = beelden.length > 1

  const vlak = useRef<HTMLDivElement>(null)
  const sluitKnop = useRef<HTMLButtonElement>(null)
  const [s, setS] = useState(1)
  const [t, setT] = useState<Punt>({ x: 0, y: 0 })
  const [slepen, setSlepen] = useState(false)
  const [scherp, setScherp] = useState(false) // zoom-versie geladen
  const stand = useRef({ s: 1, t: { x: 0, y: 0 } })
  stand.current = { s, t }

  // Nieuw beeld: terug naar heel.
  useEffect(() => { setS(1); setT({ x: 0, y: 0 }); setScherp(false) }, [index])

  // Het grotere bestand pas laden bij inzoomen, en pas tonen als het binnen is.
  useEffect(() => {
    if (s <= 1.3 || scherp || !b?.zoom || b.video) return
    const img = new Image()
    img.onload = () => setScherp(true)
    img.src = b.zoom
    return () => { img.onload = null }
  }, [s, scherp, b])

  /** Begrens zodat het beeld het vlak niet uit kan schuiven. */
  const klem = useCallback((ns: number, nt: Punt): [number, Punt] => {
    const el = vlak.current
    const z = Math.min(MAX, Math.max(MIN, ns))
    if (!el || z === 1) return [z, { x: 0, y: 0 }]
    const mx = (z - 1) * el.clientWidth / 2
    const my = (z - 1) * el.clientHeight / 2
    return [z, { x: Math.max(-mx, Math.min(mx, nt.x)), y: Math.max(-my, Math.min(my, nt.y)) }]
  }, [])

  /** Zoom rond punt p (schermcoördinaten); zonder p rond het midden. */
  const zoomNaar = useCallback((ns: number, p?: Punt) => {
    const el = vlak.current
    const { s: os, t: ot } = stand.current
    let c = { x: 0, y: 0 }
    if (el && p) {
      const r = el.getBoundingClientRect()
      c = { x: p.x - r.left - r.width / 2, y: p.y - r.top - r.height / 2 }
    }
    const z = Math.min(MAX, Math.max(MIN, ns))
    const f = z / os
    const [ks, kt] = klem(z, { x: c.x - (c.x - ot.x) * f, y: c.y - (c.y - ot.y) * f })
    setS(ks); setT(kt)
  }, [klem])

  const volgende = useCallback((d: number) => { if (meer) onIndex((index + d + beelden.length) % beelden.length) }, [meer, index, beelden.length, onIndex])

  // Toetsen. Focus bij openen op Sluiten.
  useEffect(() => { sluitKnop.current?.focus() }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSluit()
      else if (e.key === '+' || e.key === '=') zoomNaar(stand.current.s * STAP)
      else if (e.key === '-' || e.key === '_') zoomNaar(stand.current.s / STAP)
      else if (e.key === '0') zoomNaar(1)
      else if (stand.current.s > 1) return
      else if (e.key === 'ArrowRight') volgende(1)
      else if (e.key === 'ArrowLeft') volgende(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onSluit, zoomNaar, volgende])

  // Scrollwiel / trackpad-knijp (ctrlKey). Niet-passief, anders scrolt de pagina.
  useEffect(() => {
    const el = vlak.current
    if (!el || b?.video) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const k = e.ctrlKey ? 0.01 : 0.002
      zoomNaar(stand.current.s * Math.exp(-e.deltaY * k), { x: e.clientX, y: e.clientY })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomNaar, b?.video])

  // Aanwijzers: één = slepen (ingezoomd) of vegen (heel), twee = knijpen.
  const wijzers = useRef(new Map<number, Punt>())
  const gebaar = useRef<{ start: Punt; t: Punt; s: number; afstand: number; midden: Punt } | null>(null)
  const laatsteTik = useRef(0)

  const opnieuw = () => {
    const ps = [...wijzers.current.values()]
    const midden = ps.length === 2 ? { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 } : ps[0]
    const afstand = ps.length === 2 ? Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) : 0
    gebaar.current = midden ? { start: midden, t: stand.current.t, s: stand.current.s, afstand, midden } : null
  }

  const onDown = (e: React.PointerEvent) => {
    if (b?.video || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.currentTarget.setPointerCapture(e.pointerId)
    wijzers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    opnieuw()
    setSlepen(true)
  }

  const onMove = (e: React.PointerEvent) => {
    if (!wijzers.current.has(e.pointerId) || !gebaar.current) return
    wijzers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gebaar.current
    const ps = [...wijzers.current.values()]
    if (ps.length === 2 && g.afstand) {
      const afstand = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y)
      const midden = { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 }
      stand.current = { s: g.s, t: g.t }
      zoomNaar(g.s * afstand / g.afstand, midden)
    } else if (ps.length === 1 && stand.current.s > 1) {
      const [ks, kt] = klem(stand.current.s, { x: g.t.x + ps[0].x - g.start.x, y: g.t.y + ps[0].y - g.start.y })
      setS(ks); setT(kt)
    }
  }

  const onUp = (e: React.PointerEvent) => {
    if (!wijzers.current.has(e.pointerId)) return
    const g = gebaar.current
    const eenVinger = wijzers.current.size === 1
    wijzers.current.delete(e.pointerId)
    if (wijzers.current.size) { opnieuw(); return }
    setSlepen(false)
    gebaar.current = null
    if (!g || !eenVinger) return
    const dx = e.clientX - g.start.x
    const dy = e.clientY - g.start.y
    const tik = Math.abs(dx) < 8 && Math.abs(dy) < 8
    if (tik) {
      const nu = Date.now()
      if (nu - laatsteTik.current < 320) {
        laatsteTik.current = 0
        zoomNaar(stand.current.s > 1 ? 1 : 2.5, { x: e.clientX, y: e.clientY })
      } else laatsteTik.current = nu
    } else if (stand.current.s === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      volgende(dx < 0 ? 1 : -1)
    }
  }

  if (!b) return null
  const ingezoomd = s > 1
  const src = scherp && b.zoom ? b.zoom : b.src

  return (
    <div
      className="pl-licht"
      role="dialog"
      aria-modal="true"
      aria-label={`${b.titel || b.alt}${meer ? `, beeld ${index + 1} van ${beelden.length}` : ''}`}
    >
      <div className="pl-licht__balk">
        <span className="pl-num">{meer ? `${index + 1} / ${beelden.length}` : ''}</span>
        <div className="pl-licht__knoppen">
          {!b.video && (
            <>
              <button type="button" className="pl-licht__knop" onClick={() => zoomNaar(s / STAP)} disabled={!ingezoomd} aria-label="Uitzoomen">−</button>
              <span className="pl-num pl-licht__zoom" aria-live="polite">{Math.round(s * 100)}%</span>
              <button type="button" className="pl-licht__knop" onClick={() => zoomNaar(s * STAP)} disabled={s >= MAX} aria-label="Inzoomen">+</button>
              <button type="button" className="pl-licht__knop pl-licht__knop--tekst" onClick={() => zoomNaar(1)} disabled={!ingezoomd} aria-label="Heel beeld">Heel</button>
            </>
          )}
          <button ref={sluitKnop} type="button" className="pl-licht__knop" onClick={onSluit} aria-label="Sluiten">✕</button>
        </div>
      </div>

      <figure className="pl-licht__fig">
        <div
          ref={vlak}
          className="pl-licht__media"
          data-zoom={ingezoomd ? '1' : '0'}
          data-sleep={slepen ? '1' : '0'}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {b.video
            ? <video key={b.src} src={b.src} poster={b.poster} autoPlay muted loop playsInline controls aria-label={b.alt} />
            : <img
                key={b.src}
                src={src}
                alt={b.alt}
                draggable={false}
                style={{ transform: `translate3d(${t.x}px, ${t.y}px, 0) scale(${s})` }}
              />}
        </div>
        {(b.titel || b.tekst || b.credit) && (
          <figcaption data-weg={ingezoomd ? '1' : '0'}>
            {b.titel && <strong>{b.titel}</strong>}
            {b.tekst && <span>{b.tekst}</span>}
            <span className="pl-licht__bron">
              {b.credit && <>Beeld · {b.credit}</>}
              {b.bron && <> · <a href={b.bron} target="_blank" rel="noopener noreferrer">{b.bronLabel || 'Bron'}</a></>}
              {!b.video && <> · <a href={b.zoom || b.src} target="_blank" rel="noopener">Open los beeld</a></>}
            </span>
          </figcaption>
        )}
        {!b.video && <p className="pl-licht__hint" data-weg={ingezoomd ? '1' : '0'}>Knijp, scroll of dubbeltik om in te zoomen</p>}
      </figure>

      {meer && !ingezoomd && (
        <>
          <button type="button" className="pl-licht__pijl pl-licht__pijl--l" onClick={() => volgende(-1)} aria-label="Vorig beeld">‹</button>
          <button type="button" className="pl-licht__pijl pl-licht__pijl--r" onClick={() => volgende(1)} aria-label="Volgend beeld">›</button>
        </>
      )}
    </div>
  )
}
