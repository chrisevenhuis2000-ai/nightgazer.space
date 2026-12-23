'use client'

/* De uitleg bij de reels buiten /uitleg zichtbaar maken: een korte lijst met
   de nieuwste vragen en een link naar het overzicht. Staat op de voorpagina
   en op /leren. Een reel die nog niet live is, staat er nog niet tussen. */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Ico } from './Instruments'
import { img } from './shared'
import { moment, nuInNederland } from '@/lib/dagmap'
import type { UitlegItem } from '@/lib/uitleg'

export function UitlegBlok({ items, gebouwd, aantal = 4 }: { items: UitlegItem[]; gebouwd: string; aantal?: number }) {
  const [nu, setNu] = useState(gebouwd)
  useEffect(() => { setNu(nuInNederland()) }, [])
  const lijst = items.filter(r => moment(r) <= nu).slice(0, aantal)
  if (!lijst.length) return null

  return (
    <div>
      <div className="pl-band">
        <div className="pl-band__t">
          <h2 id="pl-uitlegblok" className="pl-h2">Vragen uit onze reels</h2>
          <span className="pl-label">Kort antwoord, met uitleg</span>
        </div>
        <Link href="/uitleg/" className="pl-read">
          <span>Alle uitleg</span>
          <span className="pl-read__rule" aria-hidden="true" />
          <Ico.arrow />
        </Link>
      </div>
      <ol className="pl-vdg__lijst">
        {lijst.map(k => (
          <li key={k.slug}>
            <Link href={`/nieuws/${k.slug}/`} className="pl-vdg__rij">
              <span className="pl-vdg__fig" aria-hidden="true">
                {k.imageUrl && <span className="pl-emulsion pl-emulsion--sm"><img src={img(k.imageUrl, 320)} alt="" loading="lazy" decoding="async" onError={e => { e.currentTarget.style.visibility = 'hidden' }} /></span>}
              </span>
              <span className="pl-vdg__tekst">
                <span className="pl-vdg__t">{k.title}</span>
                <span className="pl-body-s">{k.excerpt}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}
