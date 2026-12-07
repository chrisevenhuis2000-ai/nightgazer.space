'use client'

// Rekenlab: hoeveel energie komt er vrij als een rots van een bepaalde
// grootte de aarde raakt? Bewegingsenergie = ½·m·v², omgerekend naar TNT.

import { useState } from 'react'
import { inslagKiloton } from '@/lib/banen'
import { getal, meterTekst } from './opmaak'
import { ktTekst } from './Vuurbollen'

const SOORTEN = [
  { id: 'ijs',   label: 'IJs en stof (komeet)', dichtheid: 1000 },
  { id: 'steen', label: 'Steen',                dichtheid: 3000 },
  { id: 'ijzer', label: 'IJzer',                dichtheid: 7800 },
] as const

/** Bekende gebeurtenissen om de uitkomst naast te leggen. */
const IJKPUNTEN: { kt: number; naam: string; kort: string }[] = [
  { kt: 15, naam: 'Atoombom Hiroshima (1945)', kort: 'Hiroshima' },
  { kt: 440, naam: 'Meteoor Tsjeljabinsk, Rusland (2013)', kort: 'Tsjeljabinsk' },
  { kt: 12_000, naam: 'Toengoeska, Siberië (1908)', kort: 'Toengoeska' },
  { kt: 100_000_000, naam: 'Chicxulub: einde van de dinosauriërs', kort: 'Chicxulub' },
]

/** Ruwe herhaaltijd per grootte (orde van grootte, naar NASA/CNEOS-schattingen). */
function hoeVaak(m: number): string {
  if (m < 4) return 'een paar keer per jaar'
  if (m < 10) return 'ongeveer eens per tien jaar'
  if (m < 30) return 'ongeveer eens per eeuw'
  if (m < 60) return 'ongeveer eens per duizend jaar'
  if (m < 200) return 'eens per tienduizenden jaren'
  if (m < 1000) return 'eens per honderdduizenden jaren'
  if (m < 5000) return 'eens per miljoen jaar of minder vaak'
  return 'eens per tientallen miljoenen jaren'
}

function watGebeurt(m: number, soort: string): string {
  const drempel = soort === 'ijzer' ? 10 : soort === 'ijs' ? 60 : 30
  if (m < drempel) return 'De rots breekt hoog in de lucht in stukken en ontploft als een vuurbal. Op de grond: een lichtflits en een drukgolf; misschien wat meteorieten.'
  if (m < 140) return 'Een ontploffing laag boven de grond of een krater. Genoeg om een stad zwaar te beschadigen, maar het gevolg blijft plaatselijk.'
  if (m < 1000) return 'Een regionale ramp: een krater van kilometers breed, verwoesting over een gebied zo groot als een land. Daarom worden deze rotsen zo goed gevolgd.'
  return 'Een ramp voor de hele aarde: stof en roet in de dampkring maken het jarenlang kouder en donkerder. Van deze grootte kennen we vrijwel alle aardscheerders, en geen ervan komt de komende eeuw op ons af.'
}

export default function Rekenlab() {
  const [stand, setStand] = useState(32)    // schuif 0–100 → 1 m tot 10 km (logaritmisch)
  const [kms, setKms] = useState(19)
  const [soort, setSoort] = useState<(typeof SOORTEN)[number]['id']>('steen')
  const meter = Math.pow(10, (stand / 100) * 4)
  const dichtheid = SOORTEN.find(s => s.id === soort)!.dichtheid
  const kt = inslagKiloton(meter, dichtheid, kms)
  const max = Math.log10(IJKPUNTEN[IJKPUNTEN.length - 1].kt * 10)
  const xVan = (k: number) => Math.max(0, Math.min(100, ((Math.log10(k) + 3) / (max + 3)) * 100))

  return (
    <div className="as-lab pl-plate">
      <div className="as-lab__invoer">
        <label className="as-schuif">
          <span className="pl-label">Doorsnede <span className="pl-num as-lab__w">{meterTekst(meter)}</span></span>
          <input type="range" min={0} max={100} step={1} value={stand} onChange={e => setStand(Number(e.target.value))}
            aria-valuetext={meterTekst(meter)} />
        </label>
        <label className="as-schuif">
          <span className="pl-label">Snelheid <span className="pl-num as-lab__w">{kms} km/s</span></span>
          <input type="range" min={11} max={72} step={1} value={kms} onChange={e => setKms(Number(e.target.value))}
            aria-valuetext={`${kms} kilometer per seconde`} />
        </label>
        <fieldset className="as-keuze">
          <legend className="pl-label">Waar is hij van gemaakt?</legend>
          {SOORTEN.map(s => (
            <button key={s.id} type="button" className="as-keuze__knop" aria-pressed={soort === s.id} onClick={() => setSoort(s.id)}>
              {s.label}
            </button>
          ))}
        </fieldset>
        <p className="pl-body-s as-dim">
          Geen rots komt langzamer aan dan 11 km/s: zo hard trekt de aarde hem zelf al aan. Een gemiddelde aardscheerder doet zo’n 19 km/s.
        </p>
      </div>

      <div className="as-lab__uit" aria-live="polite">
        <span className="pl-label">Energie bij een inslag</span>
        <span className="as-lab__kt pl-num">{ktTekst(kt)} <small>TNT</small></span>
        <div className="as-ijk" aria-hidden="true">
          <span className="as-ijk__lijn" />
          {IJKPUNTEN.map(p => (
            <span key={p.naam} className="as-ijk__punt" style={{ left: `${xVan(p.kt)}%` }}><i />{p.kort}</span>
          ))}
          <span className="as-ijk__nu" style={{ left: `${xVan(kt)}%` }} />
        </div>
        <p className="pl-body">{watGebeurt(meter, soort)}</p>
        <p className="pl-body-s">Een rots van {meterTekst(meter)} raakt de aarde {hoeVaak(meter)}.</p>
        <ul className="as-ijklijst pl-body-s">
          {IJKPUNTEN.map(p => <li key={p.naam}><span>{p.naam}</span><span className="pl-num">{ktTekst(p.kt)}</span></li>)}
        </ul>
        <p className="pl-body-s as-dim">
          Ruwe schatting: de rekenaar neemt een bol en rekent alleen met de bewegingsenergie (½ × massa × snelheid²). Hoe de
          rots onderweg breekt, rekent hij niet uit. Eén kiloton is de energie van een miljoen kilo TNT: {getal(4.184, 3)} biljoen joule.
        </p>
      </div>
    </div>
  )
}
