'use client'

/* Uitleg — /uitleg: de uitlegpagina's bij de reels, nieuwste eerst.
   Een reel die nog niet live is (datum + tijd in de toekomst) staat er nog niet. */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { SiteFooter } from '../components/SiteFooter'
import { archivo, FOOTER_COLS, PlateHead, editionLabel, img } from '@/app/_plate/shared'
import { Ico } from '@/app/_plate/Instruments'
import { moment, nuInNederland } from '@/lib/dagmap'

export interface UitlegItem { slug: string; datum: string; tijd?: string; title: string; excerpt: string; imageUrl?: string }

export default function Uitleg({ items, gebouwd }: { items: UitlegItem[]; gebouwd: string }) {
  const [nu, setNu] = useState(gebouwd)
  useEffect(() => { setNu(nuInNederland()) }, [])
  const lijst = items.filter(r => moment(r) <= nu)

  return (
    <div className={`pl ${archivo.variable}`}>
      <a href="#pl-main" className="skip-link">Ga naar hoofdinhoud</a>
      <PlateHead total={lijst.length} edition={editionLabel()} current="leren" totalLabel="vragen" />

      <main id="pl-main" tabIndex={-1} className="pl-stack">
        <section className="pl-wrap" aria-labelledby="pl-uitleg-kop">
          <div className="pl-uhero">
            <div className="pl-uhero__in">
              <span className="pl-label pl-label--stamp">Uitleg bij onze reels</span>
              <h1 id="pl-uitleg-kop" className="pl-h1">De vragen uit onze reels, rustig beantwoord</h1>
              <p className="pl-uhero__lede">
                Een reel duurt een kwartminuut. Hier staat het hele antwoord: eerst kort, dan met uitleg,
                en telkens wat je er zelf van kunt zien vanuit Nederland.
              </p>
            </div>
          </div>
        </section>

        <section className="pl-wrap" aria-label="Alle uitleg">
          <ol className="pl-vdg__lijst">
            {lijst.map(k => (
              <li key={k.slug}>
                <Link href={`/nieuws/${k.slug}/`} className="pl-vdg__rij">
                  <span className="pl-vdg__fig" aria-hidden="true">
                    {k.imageUrl && <span className="pl-emulsion pl-emulsion--sm"><img src={img(k.imageUrl, 320)} alt="" loading="lazy" onError={e => { e.currentTarget.style.visibility = 'hidden' }} /></span>}
                  </span>
                  <span className="pl-vdg__tekst">
                    <span className="pl-vdg__t">{k.title}</span>
                    <span className="pl-body-s">{k.excerpt}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section className="pl-wrap" aria-label="Verder kijken">
          <div className="pl-plate pl-uitr-ref">
            <div>
              <span className="pl-label">Elke dag een nieuwe vraag</span>
              <p className="pl-body">De reels staan op Instagram, YouTube en Facebook. Wil je weten wat er vanavond te zien is?</p>
            </div>
            <Link href="/sterrenkijken/" className="pl-read">
              <span>Naar sterrenkijken vanavond</span>
              <span className="pl-read__rule" aria-hidden="true" />
              <Ico.arrow />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter cols={FOOTER_COLS} />
    </div>
  )
}
