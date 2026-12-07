// Grootte op schaal: de planetoïde naast bekende bouwwerken.

import { meterTekst } from './opmaak'

type Ref = { naam: string; h: number; b: number; pad: (s: number) => string }

// Silhouetten als eenvoudige SVG-paden, getekend vanaf (0,0) = linksonder, omhoog negatief.
const REFS: Ref[] = [
  { naam: 'Mens', h: 1.8, b: 0.5, pad: s => `M${0.12 * s},0 L${0.18 * s},${-0.95 * s} L${0.08 * s},${-1.45 * s} A${0.17 * s},${0.17 * s} 0 1 1 ${0.42 * s},${-1.45 * s} L${0.32 * s},${-0.95 * s} L${0.38 * s},0 Z` },
  { naam: 'Bus', h: 3.2, b: 12, pad: s => `M0,0 L0,${-3.2 * s} L${12 * s},${-3.2 * s} L${12 * s},0 Z` },
  { naam: 'Tienhoog-flat', h: 30, b: 14, pad: s => `M0,0 L0,${-30 * s} L${14 * s},${-30 * s} L${14 * s},0 Z` },
  { naam: 'Domtoren', h: 112, b: 18, pad: s => `M0,0 L0,${-70 * s} L${2 * s},${-70 * s} L${3 * s},${-96 * s} L${6 * s},${-96 * s} L${9 * s},${-112 * s} L${12 * s},${-96 * s} L${15 * s},${-96 * s} L${16 * s},${-70 * s} L${18 * s},${-70 * s} L${18 * s},0 Z` },
  { naam: 'Euromast', h: 185, b: 16, pad: s => `M${6 * s},0 L${6.6 * s},${-96 * s} L${0},${-98 * s} L${0},${-104 * s} L${16 * s},${-104 * s} L${16 * s},${-98 * s} L${9.4 * s},${-96 * s} L${9.4 * s},${-110 * s} L${8.6 * s},${-185 * s} L${7.4 * s},${-185 * s} L${6.6 * s},${-110 * s} L${10 * s},0 Z` },
  { naam: 'Eiffeltoren', h: 330, b: 125, pad: s => `M0,0 Q${40 * s},${-40 * s} ${52 * s},${-115 * s} L${58 * s},${-200 * s} L${61 * s},${-330 * s} L${64 * s},${-330 * s} L${67 * s},${-200 * s} L${73 * s},${-115 * s} Q${85 * s},${-40 * s} ${125 * s},0 L${100 * s},0 Q${62.5 * s},${-55 * s} ${25 * s},0 Z` },
  { naam: 'Burj Khalifa', h: 828, b: 70, pad: s => `M0,0 L${8 * s},${-300 * s} L${20 * s},${-520 * s} L${30 * s},${-700 * s} L${34 * s},${-828 * s} L${36 * s},${-828 * s} L${40 * s},${-700 * s} L${50 * s},${-520 * s} L${62 * s},${-300 * s} L${70 * s},0 Z` },
]

function rots(cx: number, cy: number, r: number): string {
  // Vaste onregelmatige vorm (geen toeval: elke keer hetzelfde).
  const k = [1, 0.86, 0.97, 0.8, 0.93, 1.05, 0.88, 0.99, 0.84, 0.95, 1.02, 0.9]
  return k.map((f, i) => {
    const a = (i / k.length) * Math.PI * 2
    return `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r * f * 1.12).toFixed(1)},${(cy + Math.sin(a) * r * f * 0.86).toFixed(1)}`
  }).join('') + 'Z'
}

export default function Schaal({ min, max }: { min: number; max: number }) {
  const mid = Math.sqrt(min * max)
  // Kies twee of drie bouwwerken rond de grootte van de rots.
  const gekozen = REFS.filter(r => r.h >= mid / 6 && r.h <= Math.max(mid * 2.2, 2)).slice(-3)
  const refs = gekozen.length ? gekozen : [REFS[0]]
  const hoogste = Math.max(max, ...refs.map(r => r.h))
  const H = 120, s = H / hoogste
  let x = 10
  const rotsX = x + (max * s) / 2
  x += max * s * 1.12 + 18
  const vormen = refs.map(r => { const v = { r, x }; x += r.b * s + 16; return v })
  const W = Math.max(x, 160)

  return (
    <figure className="as-schaal">
      <svg viewBox={`0 ${-H - 22} ${W} ${H + 40}`} role="img"
        aria-label={`De planetoïde (${meterTekst(min)} tot ${meterTekst(max)}) naast ${refs.map(r => r.naam).join(', ')}`}>
        <line x1={0} y1={0} x2={W} y2={0} className="as-schaal__grond" />
        {max > min * 1.05 && <path d={rots(rotsX, -(max * s) / 2, (max * s) / 2)} className="as-schaal__max" />}
        <path d={rots(rotsX, -(mid * s) / 2, (mid * s) / 2)} className="as-schaal__rots" />
        <text x={rotsX} y={16} textAnchor="middle" className="as-schaal__lbl as-schaal__lbl--rots">Planetoïde</text>
        {vormen.map(({ r, x }) => (
          <g key={r.naam} transform={`translate(${x} 0)`}>
            <path d={r.pad(s)} className="as-schaal__ref" />
            <text x={(r.b * s) / 2} y={16} textAnchor="middle" className="as-schaal__lbl">{r.naam}</text>
          </g>
        ))}
      </svg>
      <figcaption className="pl-body-s as-dim">
        Op schaal. {max > min * 1.05 ? 'De stippellijn is de grootste mogelijke maat: een donkere rots is groter dan een lichte met dezelfde helderheid.' : 'Gemeten maat.'}
      </figcaption>
    </figure>
  )
}
