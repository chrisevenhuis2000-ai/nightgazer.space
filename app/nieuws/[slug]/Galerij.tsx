'use client'

/* Fotogalerij in een artikel (frontmatter `galerij`). Raster van kleine
   beelden; klik of tik opent ze in de vaste BeeldSpeler (inzoomen, bladeren).
   De focus gaat na sluiten terug naar het beeld waar je vandaan kwam. */

import { useEffect, useRef, useState } from 'react'
import type { GalerijBeeld } from '@/lib/article-data'
import { BeeldSpeler, type SpelerBeeld } from '@/app/components/BeeldSpeler'

export function Galerij({ beelden, credit }: { beelden: GalerijBeeld[]; credit: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const knoppen = useRef<(HTMLButtonElement | null)[]>([])
  const terug = useRef<number | null>(null)

  useEffect(() => {
    if (open === null && terug.current !== null) { knoppen.current[terug.current]?.focus(); terug.current = null }
  }, [open])

  const speler: SpelerBeeld[] = beelden.map(g => ({
    src: g.beeld, dzi: g.dzi, klein: g.klein, alt: g.alt, titel: g.titel, tekst: g.tekst,
    credit, bron: g.bron, bronLabel: 'Meer bij NASA', video: g.video,
  }))

  return (
    <section className="pl-galerij" aria-labelledby="pl-galerij-kop">
      <h2 id="pl-galerij-kop" className="pl-tkop">Alle {beelden.length} beelden</h2>
      <p className="pl-body-s pl-galerij__hint">Tik of klik op een beeld om het groot te bekijken. In de speler zoom je in tot op de volle NASA-resolutie.</p>
      <ol className="pl-galerij__raster">
        {beelden.map((g, i) => (
          <li key={g.id}>
            <button
              type="button"
              ref={el => { knoppen.current[i] = el }}
              className="pl-galerij__tegel"
              onClick={() => setOpen(i)}
              aria-label={`Bekijk groot: ${g.titel}`}
            >
              <span className="pl-galerij__beeld">
                <img src={g.klein} alt={g.alt} loading={i < 2 ? 'eager' : 'lazy'} />
                {g.video && <span className="pl-galerij__speel" aria-hidden="true">▶</span>}
              </span>
              <span className="pl-galerij__onder">
                <span className="pl-num pl-galerij__nr">{String(i + 1).padStart(2, '0')}</span>
                <span className="pl-galerij__titel">{g.titel}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      {credit && <p className="pl-galerij__credit">Beelden · {credit}</p>}

      {open !== null && (
        <BeeldSpeler
          beelden={speler}
          index={open}
          onIndex={setOpen}
          onSluit={() => { terug.current = open; setOpen(null) }}
        />
      )}
    </section>
  )
}
