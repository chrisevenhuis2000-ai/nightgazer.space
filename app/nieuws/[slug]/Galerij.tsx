'use client'

/* Fotogalerij in een artikel (frontmatter `galerij`). Raster van kleine
   beelden; klik of tik opent het grote beeld met uitleg. Pijltjestoetsen,
   vegen en Esc werken; de focus gaat terug naar het beeld waar je vandaan
   kwam. Video's (zoals de coronagraaf-test van Roman) spelen als stille,
   herhalende clip. */

import { useCallback, useEffect, useRef, useState } from 'react'
import type { GalerijBeeld } from '@/lib/article-data'
import { useScrollLock } from '@/app/components/useScrollLock'

export function Galerij({ beelden, credit }: { beelden: GalerijBeeld[]; credit: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const knoppen = useRef<(HTMLButtonElement | null)[]>([])
  const sluitKnop = useRef<HTMLButtonElement>(null)
  const terug = useRef<number | null>(null)
  const veeg = useRef<number | null>(null)
  useScrollLock(open !== null)

  const sluit = useCallback(() => setOpen(o => { terug.current = o; return null }), [])
  const stap = useCallback((d: number) => setOpen(o => o === null ? o : (o + d + beelden.length) % beelden.length), [beelden.length])

  useEffect(() => {
    if (open === null) {
      if (terug.current !== null) { knoppen.current[terug.current]?.focus(); terug.current = null }
      return
    }
    sluitKnop.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') sluit()
      else if (e.key === 'ArrowRight') stap(1)
      else if (e.key === 'ArrowLeft') stap(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, sluit, stap])

  const b = open !== null ? beelden[open] : null

  return (
    <section className="pl-galerij" aria-labelledby="pl-galerij-kop">
      <h2 id="pl-galerij-kop" className="pl-tkop">Alle {beelden.length} beelden</h2>
      <p className="pl-body-s pl-galerij__hint">Tik of klik op een beeld om het groot te bekijken.</p>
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

      {b && open !== null && (
        <div
          className="pl-licht"
          role="dialog"
          aria-modal="true"
          aria-label={`${b.titel}, beeld ${open + 1} van ${beelden.length}`}
          onClick={e => { if (e.target === e.currentTarget) sluit() }}
          onTouchStart={e => { veeg.current = e.touches[0].clientX }}
          onTouchEnd={e => {
            if (veeg.current === null) return
            const dx = e.changedTouches[0].clientX - veeg.current
            veeg.current = null
            if (Math.abs(dx) > 50) stap(dx < 0 ? 1 : -1)
          }}
        >
          <div className="pl-licht__balk">
            <span className="pl-num">{open + 1} / {beelden.length}</span>
            <button ref={sluitKnop} type="button" className="pl-licht__knop" onClick={sluit} aria-label="Sluiten">✕</button>
          </div>
          <figure className="pl-licht__fig">
            <div className="pl-licht__media">
              {b.video
                ? <video key={b.id} src={b.beeld} poster={b.klein} autoPlay muted loop playsInline controls aria-label={b.alt} />
                : <img key={b.id} src={b.beeld} alt={b.alt} />}
            </div>
            <figcaption>
              <strong>{b.titel}</strong>
              <span>{b.tekst}</span>
              <span className="pl-licht__bron">
                {credit && <>Beeld · {credit}</>}
                {b.bron && <> · <a href={b.bron} target="_blank" rel="noopener noreferrer">Meer bij NASA</a></>}
                {!b.video && <> · <a href={b.beeld} target="_blank" rel="noopener">Open los beeld</a></>}
              </span>
            </figcaption>
          </figure>
          <button type="button" className="pl-licht__pijl pl-licht__pijl--l" onClick={() => stap(-1)} aria-label="Vorig beeld">‹</button>
          <button type="button" className="pl-licht__pijl pl-licht__pijl--r" onClick={() => stap(1)} aria-label="Volgend beeld">›</button>
        </div>
      )}
    </section>
  )
}
