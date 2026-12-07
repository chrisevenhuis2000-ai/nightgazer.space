'use client'

/* Tijdelijke promobalk boven de kop van elke plaatpagina.
   Staat vast in de code met een einddatum: na EIND verdwijnt hij vanzelf,
   zonder dat iemand iets hoeft te doen. Bij een nieuwe actie: PROMO
   aanpassen (of op null zetten). Wegklikken onthoudt de browser per actie. */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface Promo {
  id: string
  href: string
  label: string
  tekst: string
  extra: string
  /** Einde, als ISO-tijd met tijdzone. */
  eind: string
}

export const PROMO: Promo | null = {
  id: 'roman-eerste-beelden',
  href: '/nieuws/roman-eerste-beelden/',
  label: 'Nieuw',
  tekst: 'De Roman-telescoop opent zijn ogen',
  extra: '· bekijk de eerste 7 beelden',
  // Een week: tot en met maandag 14 december 2026.
  eind: '2026-12-15T00:00:00+01:00',
}

const STORE = 'nightgazer_promo_weg'

export function PromoBalk() {
  const pad = usePathname() || ''
  const [weg, setWeg] = useState(false)

  useEffect(() => {
    if (!PROMO) return
    let gesloten = false
    try { gesloten = localStorage.getItem(STORE) === PROMO.id } catch {}
    if (gesloten || Date.now() >= Date.parse(PROMO.eind)) setWeg(true)
  }, [])

  if (!PROMO || weg) return null
  if (pad.replace(/\/$/, '') === PROMO.href.replace(/\/$/, '')) return null

  return (
    <div className="pl-promo" role="region" aria-label="Uitgelicht">
      <div className="pl-promo__in">
        <span className="pl-promo__lab">{PROMO.label}</span>
        <Link href={PROMO.href} className="pl-promo__tekst">
          <strong>{PROMO.tekst}</strong> <span className="pl-promo__extra">{PROMO.extra}</span>
        </Link>
        <Link href={PROMO.href} className="pl-promo__pijl" tabIndex={-1} aria-hidden="true">Lees →</Link>
        <button
          type="button"
          className="pl-promo__x"
          aria-label="Melding sluiten"
          onClick={() => { try { localStorage.setItem(STORE, PROMO!.id) } catch {}; setWeg(true) }}
        >
          ✕
        </button>
      </div>
    </div>
  )
}
