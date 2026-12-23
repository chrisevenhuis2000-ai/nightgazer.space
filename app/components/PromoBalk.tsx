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
  id: 'quadrantiden-2027',
  href: '/gidsen/quadrantiden/',
  label: 'Binnenkort',
  tekst: 'Vallende sterren op maandagochtend 4 januari',
  extra: '· zo zie je de Quadrantiden',
  // Tot de ochtend van de piek voorbij is.
  eind: '2027-01-04T08:00:00+01:00',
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
const GEBOUWD = Number(process.env.NEXT_PUBLIC_GEBOUWD) || Date.now()
const NIEUWS = breakingPromo(BREAKING as Breaking)

/** De promo die nu geldt: breaking zolang die loopt, anders de vaste. */
export function kiesPromo(nu: number, nieuws: Promo | null = NIEUWS, vast: Promo | null = PROMO): Promo | null {
  if (nieuws && nu < Date.parse(nieuws.eind)) return nieuws
  return vast && nu < Date.parse(vast.eind) ? vast : null
}

export function PromoBalk() {
  const pad = usePathname() || ''
  // Eerst wat op het moment van de build gold (gelijk op server en in de
  // browser), daarna de klok. Een verlopen balk staat zo niet meer in de HTML:
  // die verscheen eerst en verdween dan, waardoor elke pagina 89 px versprong.
  const [promo, setPromo] = useState<Promo | null>(() => kiesPromo(GEBOUWD))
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
