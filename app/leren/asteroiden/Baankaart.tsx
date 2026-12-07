'use client'

// Bovenaanzicht van het binnenste zonnestelsel met de baan van de gekozen
// planetoïde. De schuif verzet de datum; alles wordt in de browser met de
// wetten van Kepler uitgerekend.

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AE_IN_MAAN, PLANEETNAMEN, afstand, baanPunten, datumVanJd, jd, planeetBaan, planeetPositie, positie, type Baan, type Vec,
} from '@/lib/banen'
import { datumKort, getal, ldTekst } from './opmaak'

const BEREIK = 90 // dagen voor en na het middenpunt

export default function Baankaart({ baan, naam, nadering, nu }: {
  baan: Baan
  naam: string
  /** Moment van de nadering (ISO), om naartoe te springen. */
  nadering: string | null
  nu: Date
}) {
  const midden = useMemo(() => jd(nu), [nu])
  const [dag, setDag] = useState(0) // dagen t.o.v. nu
  const [speelt, setSpeelt] = useState(false)
  const [blik, setBlik] = useState<'zon' | 'aarde'>('zon')
  const rafRef = useRef<number | null>(null)

  // Nieuwe planetoïde: begin bij vandaag.
  useEffect(() => { setDag(0); setSpeelt(false) }, [baan])

  useEffect(() => {
    if (!speelt) return
    let vorig = performance.now()
    const stap = (t: number) => {
      const dt = (t - vorig) / 1000
      vorig = t
      setDag(d => {
        const n = d + dt * (blik === 'aarde' ? 1.5 : 12) // dagen per seconde
        return n > BEREIK ? -BEREIK : n
      })
      rafRef.current = requestAnimationFrame(stap)
    }
    rafRef.current = requestAnimationFrame(stap)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [speelt, blik])

  const t = midden + dag
  const aphelium = baan.a * (1 + baan.e)
  const R = aphelium > 4 ? 5.6 : aphelium > 1.7 ? Math.min(Math.max(aphelium * 1.12, 1.8), 4.2) : 1.8
  const planeten = useMemo(
    () => PLANEETNAMEN.filter(p => p !== 'Jupiter' || R > 4).map(p => ({ naam: p, punten: baanPunten(planeetBaan(p, midden), 180) })),
    [midden, R],
  )
  const baanLijn = useMemo(() => baanPunten(baan, 360), [baan])

  const ast = positie(baan, t)
  const aarde = planeetPositie('Aarde', t)
  const dAarde = afstand(ast, aarde)
  const dZon = Math.hypot(ast.x, ast.y, ast.z)

  const S = 100 / R // schaal: AE → viewBox-eenheden (viewBox ±100)
  const px = (v: Vec) => `${(v.x * S).toFixed(2)},${(-v.y * S).toFixed(2)}`

  // Baan in stukken boven (z ≥ 0) en onder (z < 0) het vlak van de aardbaan.
  const stukken = useMemo(() => {
    const uit: { boven: boolean; d: string }[] = []
    let huidig: { boven: boolean; pts: string[] } | null = null
    for (const p of baanLijn) {
      const boven = p.z >= 0
      const s = `${(p.x * S).toFixed(2)},${(-p.y * S).toFixed(2)}`
      if (!huidig || huidig.boven !== boven) {
        if (huidig) { huidig.pts.push(s); uit.push({ boven: huidig.boven, d: 'M' + huidig.pts.join('L') }) }
        huidig = { boven, pts: [s] }
      } else huidig.pts.push(s)
    }
    if (huidig) uit.push({ boven: huidig.boven, d: 'M' + huidig.pts.join('L') })
    return uit
  }, [baanLijn, S])

  // Rond de aarde: het spoor van de planetoïde gezien vanaf de aarde (in maanafstanden),
  // vier dagen voor en na de gekozen datum, geprojecteerd op het vlak van de aardbaan.
  const spoor = useMemo(() => {
    if (blik !== 'aarde') return null
    const pts: Vec[] = []
    for (let k = -96; k <= 96; k++) {
      const tt = t + k / 24
      const a = positie(baan, tt), e = planeetPositie('Aarde', tt)
      pts.push({ x: (a.x - e.x) * AE_IN_MAAN, y: (a.y - e.y) * AE_IN_MAAN, z: (a.z - e.z) * AE_IN_MAAN })
    }
    return pts
  }, [blik, baan, t])
  const geo = { x: (ast.x - aarde.x) * AE_IN_MAAN, y: (ast.y - aarde.y) * AE_IN_MAAN, z: 0 }
  const geoR = spoor ? Math.max(2.2, Math.min(400, Math.hypot(geo.x, geo.y) * 1.35, Math.max(...spoor.map(p => Math.hypot(p.x, p.y))) * 1.05)) : 1
  const G = 100 / geoR
  const gx = (v: Vec) => `${(v.x * G).toFixed(2)},${(-v.y * G).toFixed(2)}`
  const ringen = [0.093, 1, 2, 5, 10, 20, 50, 100, 200].filter(r => r < geoR * 0.97 && r * G > 6)

  const sprongDag = nadering ? (Date.parse(nadering) - nu.getTime()) / 86_400_000 : null
  const kanSpringen = sprongDag !== null && Math.abs(sprongDag) <= BEREIK

  return (
    <figure className="as-baan pl-plate">
      <figcaption className="as-baan__kop">
        <span className="pl-seg as-blik" role="group" aria-label="Gezichtspunt">
          <button type="button" aria-pressed={blik === 'zon'} onClick={() => setBlik('zon')}>Rond de zon</button>
          <button type="button" aria-pressed={blik === 'aarde'} onClick={() => { setBlik('aarde'); if (kanSpringen && Math.abs(dag) < 1) setDag(sprongDag!) }}>Rond de aarde</button>
        </span>
        <span className="pl-num as-baan__datum">{datumKort(datumVanJd(t).toISOString())} {datumVanJd(t).getFullYear()}</span>
      </figcaption>

      <svg className="as-baan__svg" viewBox="-100 -100 200 200" role="img"
        aria-label={blik === 'aarde' ? `Spoor van ${naam} gezien vanaf de aarde, vier dagen voor en na deze datum.` : `Baan van ${naam} rond de zon, met de banen van de planeten. Op deze datum staat hij ${ldTekst(dAarde)} maanafstanden van de aarde.`}>
        {blik === 'aarde' && spoor ? (
          <g>
            {ringen.map(r => (
              <g key={r}>
                <circle r={r * G} className={r === 1 ? 'as-baan__maanbaan' : 'as-baan__pbaan'} />
                <text x={r * G * 0.707 + 1.5} y={-r * G * 0.707 - 1.5} className="as-baan__lbl">
                  {r === 1 ? 'Baan van de maan' : r < 0.1 ? 'Satellieten' : `${r} LD`}
                </text>
              </g>
            ))}
            <path d={'M' + spoor.map(gx).join('L')} className="as-baan__boven" />
            <circle r="2.8" className="as-baan__aarde" />
            <text y={-5} className="as-baan__lbl" textAnchor="middle">Aarde</text>
            <line x1={0} y1={0} x2={geo.x * G} y2={-geo.y * G} className="as-baan__lijn" />
            <g transform={`translate(${gx(geo)})`}>
              <circle r="4.2" className="as-baan__ast-ring" />
              <circle r="1.9" className="as-baan__ast" />
            </g>
          </g>
        ) : (<g>
        {/* Planeetbanen */}
        {planeten.map(p => (
          <path key={p.naam} d={'M' + p.punten.map(px).join('L')} className={p.naam === 'Aarde' ? 'as-baan__aardbaan' : 'as-baan__pbaan'} />
        ))}
        {/* Planetoïdebaan */}
        {stukken.map((s, k) => <path key={k} d={s.d} className={s.boven ? 'as-baan__boven' : 'as-baan__onder'} />)}
        {/* Zon */}
        <circle r="2.6" className="as-baan__zon" />
        {/* Planeten op deze datum */}
        {planeten.map(p => {
          const q = planeetPositie(p.naam, t)
          return (
            <g key={p.naam} transform={`translate(${px(q)})`}>
              <circle r={p.naam === 'Aarde' ? 2.2 : 1.5} className={p.naam === 'Aarde' ? 'as-baan__aarde' : 'as-baan__planeet'} />
              <text y={-4} className="as-baan__lbl" textAnchor="middle">{p.naam}</text>
            </g>
          )
        })}
        {/* Lijn aarde–planetoïde */}
        <line x1={aarde.x * S} y1={-aarde.y * S} x2={ast.x * S} y2={-ast.y * S} className="as-baan__lijn" />
        <g transform={`translate(${px(ast)})`}>
          <circle r="4.2" className="as-baan__ast-ring" />
          <circle r="1.9" className="as-baan__ast" />
        </g>
        </g>)}
      </svg>

      <div className="as-baan__lezing">
        <div><span className="pl-label">Tot de aarde</span><span className="pl-num pl-live">{ldTekst(dAarde)} LD</span></div>
        <div><span className="pl-label">Tot de zon</span><span className="pl-num pl-live">{getal(dZon, 2)} AE</span></div>
        <div><span className="pl-label">Ten opzichte van vandaag</span><span className="pl-num">{dag >= 0 ? '+' : '−'}{getal(Math.abs(Math.round(dag)))} dagen</span></div>
      </div>

      <div className="as-baan__bedien">
        <button type="button" className="pl-btn as-baan__speel" onClick={() => setSpeelt(s => !s)} aria-pressed={speelt}>
          {speelt ? 'Pauze' : 'Afspelen'}
        </button>
        <label className="as-schuif">
          <span className="pl-label">Datum</span>
          <input
            type="range" min={-BEREIK} max={BEREIK} step={1} value={Math.round(dag)}
            onChange={e => { setSpeelt(false); setDag(Number(e.target.value)) }}
            aria-valuetext={datumKort(datumVanJd(t).toISOString())}
          />
        </label>
        <div className="as-baan__sprong">
          <button type="button" className="pl-btn" onClick={() => { setSpeelt(false); setDag(0) }}>Vandaag</button>
          {kanSpringen && (
            <button type="button" className="pl-btn" onClick={() => { setSpeelt(false); setDag(sprongDag!) }}>Naar de nadering</button>
          )}
        </div>
      </div>

      {blik === 'aarde' ? (
        <p className="as-baan__legenda pl-body-s">
          De aarde staat stil in het midden; de lijn is de route van {naam} vier dagen voor en na deze datum.
          Zo zie je hoe hij binnen of buiten de baan van de maan blijft. Een schets: de aantrekkingskracht van de aarde zelf
          buigt het echte spoor nog iets.
        </p>
      ) : (
      <p className="as-baan__legenda pl-body-s">
        <span className="as-sw as-sw--boven" aria-hidden="true" /> boven het vlak van de aardbaan
        <span className="as-sw as-sw--onder" aria-hidden="true" /> eronder. Waar de stippellijn en de doorgetrokken lijn wisselen,
        steekt de planetoïde het vlak over: alleen daar kan hij de aarde echt dicht naderen.
      </p>
      )}
    </figure>
  )
}
