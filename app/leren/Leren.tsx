'use client'

/* /leren/: de gereedschapskist. Bovenaan de leertools zelf (uit lib/leren.ts)
   als tegels met een NASA-beeld (dec 2026: de lijst zonder beelden scoorde
   6,5 in de live test), daaronder wat er elders op de site al is om mee te
   oefenen. Elke tegel zegt wat je doet en wat je leert. */

import Link from 'next/link'
import { SiteFooter } from '../components/SiteFooter'
import { archivo, FOOTER_COLS, PlateHead, editionLabel } from '@/app/_plate/shared'
import { Ico } from '@/app/_plate/Instruments'
import { KLARE_TOOLS } from '@/lib/leren'
import { LerenBlok } from '@/app/_plate/LerenBlok'
import './leren.css'

const OOK = [
  { href: '/educatie/', titel: 'Lessen en vraag van de dag', zin: 'Korte lessen op drie niveaus, met elke dag een nieuwe vraag over het nieuws.' },
  { href: '/spellen/zandbak/', titel: 'Ruimtezandbak', zin: 'Bouw een zonnestelsel en kijk wat de zwaartekracht ermee doet.' },
  { href: '/sterrenkijken/', titel: 'Sterrenkijken vannacht', zin: 'Hemelweer per uur, de maan en wat er vanavond boven Nederland staat.' },
  { href: '/sterrenkijken/hemelkalender/', titel: 'Hemelkalender', zin: 'Meteorenregens, conjuncties en verduisteringen van het hele jaar.' },
  { href: '/gidsen/', titel: 'Gidsen', zin: 'Uitgebreide uitleg over noorderlicht, de Geminiden en je eerste telescoop.' },
]

export default function Leren() {
  return (
    <div className={`pl ${archivo.variable}`}>
      <a href="#pl-main" className="skip-link">Ga naar hoofdinhoud</a>
      <PlateHead total={KLARE_TOOLS.length} edition={editionLabel()} current="leren" totalLabel="leertools" />

      <main id="pl-main" tabIndex={-1} className="pl-stack">
        <section className="pl-wrap" aria-labelledby="lr-kop">
          <div className="pl-band">
            <div className="pl-band__t">
              <h1 id="lr-kop" className="pl-h1">Leren</h1>
            </div>
            <p className="pl-label">Gereedschapskist · <span className="pl-num">{KLARE_TOOLS.length}</span> {KLARE_TOOLS.length === 1 ? 'tool' : 'tools'}</p>
          </div>
          <p className="pl-body lr-lede">
            Sterrenkunde leer je het best door zelf te kijken en te rekenen. Hier staan tools die
            met echte gegevens van NASA werken, en uitleg die je in je eigen tempo doorloopt.
            Alles in het Nederlands, zonder account.
          </p>

          <LerenBlok kop={false} />
        </section>

        <section className="pl-wrap" aria-labelledby="lr-ook">
          <div className="pl-band pl-band--klein">
            <h2 id="lr-ook" className="pl-h3">Ook om mee te oefenen</h2>
          </div>
          <ul className="lr-ook">
            {OOK.map(o => (
              <li key={o.href}>
                <Link href={o.href} className="lr-ook__a">
                  <span className="lr-ook__kop">{o.titel}</span>
                  <span className="pl-body-s">{o.zin}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <SiteFooter cols={FOOTER_COLS} />
    </div>
  )
}
