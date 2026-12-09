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

/* Breaking nieuws gaat voor: de nieuwsbot zet public/breaking.json bij groot
   nieuws (cf-worker/breaking.mjs → scripts/fetch-articles.js). Die balk
   staat 48 uur; daarna valt hij terug op PROMO hierboven. */
import BREAKING from '@/public/breaking.json'

interface Breaking { actief?: boolean; slug?: string; href?: string; titel?: string; eind?: string }

function breakingPromo(b: Breaking): Promo | null {
  if (!b?.actief || !b.slug || !b.href || !b.titel || !b.eind) return null
  return { id: `breaking-${b.slug}`, href: b.href, label: 'Net binnen', tekst: b.titel, extra: '', eind: b.eind }
}

const STORE = 'nightgazer_promo_weg'
const NIEUWS = breakingPromo(BREAKING as Breaking)

/** De promo die nu geldt: breaking zolang die loopt, anders de vaste. */
export function kiesPromo(nu: number, nieuws: Promo | null = NIEUWS, vast: Promo | null = PROMO): Promo | null {
  if (nieuws && nu < Date.parse(nieuws.eind)) return nieuws
  return vast && nu < Date.parse(vast.eind) ? vast : null
}

export function PromoBalk() {
  const pad = usePathname() || ''
  // Eerst wat de build zag (gelijk op server en in de browser), daarna de klok.
  const [promo, setPromo] = useState<Promo | null>(NIEUWS ?? PROMO)
  const [weg, setWeg] = useState(false)

  useEffect(() => {
    const p = kiesPromo(Date.now())
    let gesloten = false
    try { gesloten = !!p && localStorage.getItem(STORE) === p.id } catch {}
    setPromo(p)
    setWeg(!p || gesloten)
  }, [])

  const PROMO_NU = promo
  if (!PROMO_NU || weg) return null
  if (pad.replace(/\/$/, '') === PROMO_NU.href.replace(/\/$/, '')) return null

  return (
    <div className="pl-promo" role="region" aria-label="Uitgelicht">
      <div className="pl-promo__in">
        <span className="pl-promo__lab">{PROMO_NU.label}</span>
        <Link href={PROMO_NU.href} className="pl-promo__tekst">
          <strong>{PROMO_NU.tekst}</strong>{PROMO_NU.extra && <> <span className="pl-promo__extra">{PROMO_NU.extra}</span></>}
        </Link>
        <Link href={PROMO_NU.href} className="pl-promo__pijl" tabIndex={-1} aria-hidden="true">Lees →</Link>
        <button
          type="button"
          className="pl-promo__x"
          aria-label="Melding sluiten"
          onClick={() => { try { localStorage.setItem(STORE, PROMO_NU!.id) } catch {}; setWeg(true) }}
        >
          ✕
        </button>
      </div>
    </div>
  )
}
