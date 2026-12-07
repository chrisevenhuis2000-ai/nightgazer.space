'use client'

/* De kaart van alle planeten: omlooptijd tegen grootte, allebei op een
   logaritmische schaal. Ruim 6000 punten, dus canvas in plaats van SVG; de
   assen, de planeten van ons eigen zonnestelsel en de gekozen planeet liggen
   als SVG eroverheen, zodat tekst scherp en toegankelijk blijft.

   Een methode krijgt een merkteken, geen eigen kleur (DESIGN.md): overgang is
   een gevulde stip, wiebel een open ring, lens een plusje, foto een ruitje. */

import { useEffect, useMemo, useRef, useState } from 'react'
import { THUIS, methodeSleutel, type MethodeSleutel, type Planeet } from '@/lib/exoplaneten'

const X_MIN = Math.log10(0.2), X_MAX = Math.log10(200000)   // dagen
const Y_MIN = Math.log10(0.3), Y_MAX = Math.log10(30)        // aardstralen
const RAND = { l: 46, r: 14, t: 14, b: 40 }

const X_TIKKEN: [number, string][] = [[1, '1 dag'], [10, '10 d'], [100, '100 d'], [365.25, '1 jaar'], [3652.5, '10 jr'], [36525, '100 jr']]
const Y_TIKKEN: [number, string][] = [[0.5, '½'], [1, '1'], [2, '2'], [4, '4'], [11.2, '11'], [25, '25']]

type Punt = { x: number; y: number; p: Planeet; m: MethodeSleutel }

function kleur(naam: string): string {
  if (typeof window === 'undefined') return '#fff'
  const el = document.querySelector('.pl') ?? document.documentElement
  return getComputedStyle(el).getPropertyValue(naam).trim() || '#fff'
}

function merk(ctx: CanvasRenderingContext2D, m: MethodeSleutel, x: number, y: number, r: number) {
  ctx.beginPath()
  switch (m) {
    case 'transit': ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); break
    case 'wiebel': ctx.arc(x, y, r + 0.6, 0, Math.PI * 2); ctx.stroke(); break
    case 'lens': ctx.moveTo(x - r - 1, y); ctx.lineTo(x + r + 1, y); ctx.moveTo(x, y - r - 1); ctx.lineTo(x, y + r + 1); ctx.stroke(); break
    case 'foto': ctx.moveTo(x, y - r - 1); ctx.lineTo(x + r + 1, y); ctx.lineTo(x, y + r + 1); ctx.lineTo(x - r - 1, y); ctx.closePath(); ctx.fill(); break
    default: ctx.rect(x - r * 0.7, y - r * 0.7, r * 1.4, r * 1.4); ctx.fill()
  }
}

export function Merk({ m }: { m: MethodeSleutel }) {
  const c = 'currentColor'
  return (
    <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" className="ex-merk">
      {m === 'transit' && <circle cx="6" cy="6" r="3.2" fill={c} />}
      {m === 'wiebel' && <circle cx="6" cy="6" r="3.6" fill="none" stroke={c} strokeWidth="1.3" />}
      {m === 'lens' && <path d="M1.5 6h9M6 1.5v9" stroke={c} strokeWidth="1.4" />}
      {m === 'foto' && <path d="M6 1.6 10.4 6 6 10.4 1.6 6Z" fill={c} />}
      {m === 'overig' && <rect x="3.6" y="3.6" width="4.8" height="4.8" fill={c} />}
    </svg>
  )
}

export function Grafiek({ alle, gefilterd, gekozen, onKies }: {
  alle: Planeet[]
  gefilterd: Planeet[]
  gekozen: Planeet | null
  onKies: (p: Planeet) => void
}) {
  const doos = useRef<HTMLDivElement>(null)
  const doek = useRef<HTMLCanvasElement>(null)
  const [maat, setMaat] = useState({ b: 0, h: 0 })
  const [zweef, setZweef] = useState<Punt | null>(null)

  useEffect(() => {
    const el = doos.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const b = Math.round(e.contentRect.width)
      setMaat({ b, h: b < 560 ? Math.round(b * 0.86) : Math.round(Math.min(460, b * 0.62)) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const schaal = useMemo(() => {
    const w = maat.b - RAND.l - RAND.r, h = maat.h - RAND.t - RAND.b
    return {
      x: (dagen: number) => RAND.l + ((Math.log10(dagen) - X_MIN) / (X_MAX - X_MIN)) * w,
      y: (r: number) => RAND.t + (1 - (Math.log10(r) - Y_MIN) / (Y_MAX - Y_MIN)) * h,
    }
  }, [maat])

  const inBeeld = (p: Planeet) => p.periode != null && p.straal != null && p.periode > 0 && p.straal > 0

  const punten = useMemo<Punt[]>(() => {
    if (!maat.b) return []
    return gefilterd.filter(inBeeld).map(p => ({
      x: schaal.x(Math.min(Math.max(p.periode!, 0.2), 200000)),
      y: schaal.y(Math.min(Math.max(p.straal!, 0.3), 30)),
      p, m: methodeSleutel(p.methode),
    }))
  }, [gefilterd, schaal, maat.b])

  /* Tekenen. Eerst alle planeten als grijze stof, dan de gefilterde met hun merk. */
  useEffect(() => {
    const c = doek.current
    if (!c || !maat.b) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    c.width = maat.b * dpr; c.height = maat.h * dpr
    const ctx = c.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, maat.b, maat.h)

    const stof = kleur('--pl-ink-3'), stempel = kleur('--pl-stamp')
    const alleenDeel = gefilterd.length < alle.length
    if (alleenDeel) {
      ctx.fillStyle = stof; ctx.globalAlpha = 0.16
      for (const p of alle) {
        if (!inBeeld(p)) continue
        ctx.fillRect(schaal.x(Math.min(Math.max(p.periode!, 0.2), 200000)) - 0.8, schaal.y(Math.min(Math.max(p.straal!, 0.3), 30)) - 0.8, 1.6, 1.6)
      }
    }
    const r = punten.length > 2500 ? 1.5 : punten.length > 400 ? 2 : 2.8
    ctx.globalAlpha = punten.length > 2500 ? 0.55 : 0.85
    ctx.fillStyle = stempel; ctx.strokeStyle = stempel; ctx.lineWidth = 1
    for (const pt of punten) merk(ctx, pt.m, pt.x, pt.y, r)
    ctx.globalAlpha = 1
  }, [alle, gefilterd, punten, maat, schaal])

  function dichtstbij(e: { clientX: number; clientY: number; pointerType?: string }): Punt | null {
    const rect = doek.current!.getBoundingClientRect()
    const mx = e.clientX - rect.left, my = e.clientY - rect.top
    let best: Punt | null = null, bd = e.pointerType === 'touch' ? 400 : 144
    for (const pt of punten) {
      const d = (pt.x - mx) ** 2 + (pt.y - my) ** 2
      if (d < bd) { bd = d; best = pt }
    }
    return best
  }

  const gk = gekozen && inBeeld(gekozen)
    ? { x: schaal.x(Math.min(Math.max(gekozen.periode!, 0.2), 200000)), y: schaal.y(Math.min(Math.max(gekozen.straal!, 0.3), 30)) }
    : null
  const zonderStraal = gefilterd.length - punten.length

  return (
    <figure className="ex-grafiek">
      <div ref={doos} className="ex-grafiek__doos" style={{ height: maat.h || 320 }}>
        <canvas
          ref={doek}
          className="ex-grafiek__doek"
          style={{ width: maat.b, height: maat.h }}
          onPointerMove={e => setZweef(dichtstbij(e))}
          onPointerLeave={() => setZweef(null)}
          onClick={e => { const pt = dichtstbij(e); if (pt) onKies(pt.p) }}
          role="img"
          aria-label={`Grafiek van ${punten.length} planeten: omlooptijd tegen grootte. Gebruik de lijst hieronder om een planeet te kiezen.`}
        />
        {maat.b > 0 && (
          <svg className="ex-grafiek__as" width={maat.b} height={maat.h} aria-hidden="true">
            {X_TIKKEN.filter(([v]) => maat.b >= 560 || v !== 365.25).map(([v, t]) => (
              <g key={t}>
                <line x1={schaal.x(v)} x2={schaal.x(v)} y1={RAND.t} y2={maat.h - RAND.b} className="ex-grafiek__raster" />
                <text x={schaal.x(v)} y={maat.h - RAND.b + 16} textAnchor="middle">{t}</text>
              </g>
            ))}
            {Y_TIKKEN.map(([v, t]) => (
              <g key={t}>
                <line x1={RAND.l} x2={maat.b - RAND.r} y1={schaal.y(v)} y2={schaal.y(v)} className="ex-grafiek__raster" />
                <text x={RAND.l - 8} y={schaal.y(v) + 4} textAnchor="end">{t}</text>
              </g>
            ))}
            <text x={RAND.l} y={maat.h - 6} className="ex-grafiek__titel">Omlooptijd →</text>
            <text x={12} y={RAND.t + 4} className="ex-grafiek__titel" transform={`rotate(-90 12 ${RAND.t + 4})`} textAnchor="end">Grootte, aarde = 1 →</text>
            {THUIS.map(t => {
              const x = schaal.x(t.periode), y = schaal.y(t.straal)
              /* Venus staat vlak naast de aarde, Neptunus tegen de rand: label links. */
              const links = t.naam === 'Venus' || x > maat.b - 80
              return (
                <g key={t.naam} className="ex-grafiek__thuis">
                  <circle cx={x} cy={y} r={4.5} />
                  <text x={links ? x - 8 : x + 8} y={y + 4} textAnchor={links ? 'end' : 'start'}>{t.naam}</text>
                </g>
              )
            })}
            {gk && (
              <g className="ex-grafiek__gekozen">
                <circle cx={gk.x} cy={gk.y} r={9} />
                <line x1={gk.x} x2={gk.x} y1={gk.y + 9} y2={maat.h - RAND.b} />
              </g>
            )}
            {zweef && (
              <g className="ex-grafiek__zweef">
                <circle cx={zweef.x} cy={zweef.y} r={6} />
              </g>
            )}
          </svg>
        )}
        {zweef && (
          <div className="ex-grafiek__tip" style={{ left: Math.min(zweef.x + 12, maat.b - 170), top: Math.max(zweef.y - 34, 0) }}>
            <b>{zweef.p.naam}</b>
            <span className="pl-num">{zweef.p.straal?.toLocaleString('nl-NL', { maximumFractionDigits: 1 })} × aarde</span>
          </div>
        )}
      </div>
      <figcaption className="ex-grafiek__legenda">
        <span><Merk m="transit" /> Overgang</span>
        <span><Merk m="wiebel" /> Wiebel</span>
        <span><Merk m="lens" /> Lens</span>
        <span><Merk m="foto" /> Foto</span>
        <span><Merk m="overig" /> Overig</span>
        <span className="ex-grafiek__thuislegenda"><svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4.2" /></svg> Ons zonnestelsel</span>
        {zonderStraal > 0 && <span className="ex-grafiek__noot">{zonderStraal.toLocaleString('nl-NL')} planeten zonder bekende grootte staan alleen in de lijst.</span>}
      </figcaption>
    </figure>
  )
}
