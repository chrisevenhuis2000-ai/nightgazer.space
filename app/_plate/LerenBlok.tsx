'use client'

/* ══════════════════════════════════════════════════════════════════════════
   De leertools buiten /leren/ zichtbaar maken (dec 2026: de zes tools stonden
   alleen in het menu en hadden samen 6 weergaven in twee dagen).

   - LerenBlok: alle klare tools als tegels met een NASA-beeld. Op de
     voorpagina met een kop en een link naar /leren/, op /leren/ zelf zonder.
   - LeertoolVanDeDag: één tool, elke dag een andere, voor /vandaag (waar de
     Instagram-bio op uitkomt).

   Eigen voorvoegsel lb-: niets hier overschrijft een .pl-* klasse.
   ══════════════════════════════════════════════════════════════════════════ */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Ico } from './Instruments'
import { img } from './shared'
import { KLARE_TOOLS, leertoolBeeld, type Leertool } from '@/lib/leren'
import { nlDag } from '@/lib/hemelfoto'
import './leren-blok.css'

function Tegel({ t, groot = false, leer = false }: { t: Leertool; groot?: boolean; leer?: boolean }) {
  return (
    <Link href={`/leren/${t.pad}/`} className={`lb-tegel${groot ? ' lb-tegel--groot' : ''}`}>
      <span className="lb-tegel__img">
        <img src={img(leertoolBeeld(t), groot ? 900 : 600)} alt={t.beeld.alt} loading="lazy" decoding="async" />
        <span className="lb-tegel__soort">{t.soort === 'data' ? 'Met NASA-data' : 'Uitleg'}</span>
      </span>
      <span className="lb-tegel__t">
        <span className="lb-tegel__kop">{t.titel}</span>
        <span className="pl-body-s">{t.zin}</span>
        {leer && <span className="lb-tegel__leer">Je leert: {t.leer}</span>}
        <span className="lb-tegel__cta">Probeer het zelf <Ico.arrow /></span>
      </span>
    </Link>
  )
}

/** Alle leertools als tegels. `kop` = met eigen kopregel en link naar /leren/ (voorpagina); zonder kop (op /leren/ zelf) staat er ook wat je leert. */
export function LerenBlok({ kop = true }: { kop?: boolean }) {
  return (
    <div className="lb">
      {kop && (
        <div className="pl-band">
          <div className="pl-band__t">
            <h2 id="lb-kop" className="pl-h2">Zelf leren</h2>
            <span className="pl-label">Nieuw · <span className="pl-num">{KLARE_TOOLS.length}</span> leertools</span>
          </div>
          <Link href="/leren/" className="pl-read">
            <span>Alle leertools</span>
            <span className="pl-read__rule" aria-hidden="true" />
            <Ico.arrow />
          </Link>
        </div>
      )}
      <ul className="lb-raster" aria-label="Leertools">
        {KLARE_TOOLS.map(t => <li key={t.pad}><Tegel t={t} leer={!kop} /></li>)}
      </ul>
    </div>
  )
}

/** Dagnummer sinds 1 januari 2026, zodat elke dag een andere tool aan de beurt is. */
function dagIndex(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(2026, 0, 1)) / 86_400_000)
}

/** Eén leertool, elke dag een andere. Kiest pas in de browser, zodat de build-datum niet blijft hangen. */
export function LeertoolVanDeDag() {
  const [t, setT] = useState<Leertool | null>(null)
  useEffect(() => {
    const n = KLARE_TOOLS.length
    if (n) setT(KLARE_TOOLS[((dagIndex(nlDag()) % n) + n) % n])
  }, [])
  if (!t) return <div className="lb-dag" aria-hidden="true" style={{ minHeight: 160 }} />
  return (
    <div className="lb-dag">
      <p className="pl-label">Leertool van vandaag</p>
      <Tegel t={t} groot />
    </div>
  )
}
