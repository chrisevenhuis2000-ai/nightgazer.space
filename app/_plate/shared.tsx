'use client'

/* Gedeelde chrome voor de plaatarchief-surfaces (home, nieuws, artikel,
   missies, educatie, sterrenkijken). Alle pagina's lezen hier uit één bron,
   zodat de kop, de filterbalk, het advertentieveld en de markeringen niet
   uit elkaar kunnen lopen. De wereld staat in DESIGN.md. */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import Link from 'next/link'
import localFont from 'next/font/local'
import { AdUnit } from '../components/AdUnit'
import { ADVERTENTIES_AAN } from '../components/AdSenseScript'
import { type FooterCol } from '../components/SiteFooter'
import {
  PROXY, type Article,
} from '@/lib/home-content'
import { Ico } from './Instruments'
import { Bewaar } from './Bewaar'
import { useScrollLock } from '../components/useScrollLock'
import { KLARE_TOOLS } from '@/lib/leren'
import { PromoBalk } from '../components/PromoBalk'
import './plate.css'

/* Uit de repo, niet van Google bij elke build: zie app/layout.tsx. */
export const archivo = localFont({
  src: '../fonts/archivo-latin.woff2',
  weight: '400 800',
  variable: '--font-archivo',
  display: 'swap',
})

export const NAV: { href: string; label: string; key: string }[] = [
  { href: '/',              label: 'Home',          key: 'home' },
  { href: '/nieuws',        label: 'Nieuws',        key: 'nieuws' },
  { href: '/sterrenkijken', label: 'Sterrenkijken', key: 'sterrenkijken' },
  { href: '/gidsen',        label: 'Gidsen',        key: 'gidsen' },
  { href: '/spellen',       label: 'Spellen',       key: 'spellen' },
  { href: '/leren',         label: 'Leren',         key: 'leren' },
  { href: '/missies',       label: 'Missies',       key: 'missies' },
]

export const ROWS_PER_PAGE = 20

/* Ordered by how much the archive actually holds, so the strip is a real
   index rather than a wish list. 'Zonnestelsel' is gone (no articles carry
   it) and 'Educatie' and 'Kometen' are in, because they do. */
export const TOPICS = [
  'Alles', 'Missies', 'Educatie', 'Maan', 'Mars',
  'James Webb', 'Kosmologie', 'Kometen', 'Zwarte Gaten', 'Sterrenkijken',
]

/* Quick filters for the bar under the header. Each one matches on category
   OR on words in the title, so a tag like SpaceX works even though no
   article carries it as a category. Every tag here resolves to real
   articles — none are decorative. */
/* tag is de sleutel van het filter; label is wat de bezoeker leest. Geen
   hashtags en geen afkortingen die alleen liefhebbers kennen. */
export const QUICK_TAGS: { tag: string; label?: string; uitleg?: string; cat?: string; words?: string[] }[] = [
  { tag: 'Missies',   cat: 'missies' },
  { tag: 'JWST',      label: 'James Webb', uitleg: 'De James Webb-ruimtetelescoop', cat: 'james-webb', words: ['webb', 'jwst'] },
  { tag: 'SpaceX',    words: ['spacex', 'starship', 'falcon', 'starlink'] },
  { tag: 'Mars',      cat: 'mars', words: ['mars', 'perseverance', 'curiosity'] },
  { tag: 'Maan',      cat: 'maan', words: ['maan', 'lunar', 'moon', 'artemis'] },
  { tag: 'NASA',      uitleg: 'De Amerikaanse ruimtevaartorganisatie', words: ['nasa'] },
  { tag: 'ESA',       uitleg: 'De Europese ruimtevaartorganisatie', words: ['esa', 'ariane'] },
  { tag: 'Educatie',  label: 'Uitleg', cat: 'educatie' },
  { tag: 'Kosmologie', label: 'Heelal', uitleg: 'Kosmologie: hoe het heelal ontstond en groeit', cat: 'kosmologie' },
]

export function quickMatches(a: Article, spec: { cat?: string; words?: string[] }): boolean {
  if (spec.cat && a.category.toLowerCase() === spec.cat) return true
  if (!spec.words) return false
  const t = a.title.toLowerCase()
  return spec.words.some(w => t.includes(w))
}

export const FOOTER_COLS: FooterCol[] = [
  { title: 'Onderwerpen', links: [['James Webb', '/nieuws/onderwerp/james-webb'], ['Mars', '/nieuws/onderwerp/mars'], ['Maan', '/nieuws/onderwerp/maan'], ['Kosmologie', '/nieuws/onderwerp/kosmologie'], ['Sterrenkijken', '/sterrenkijken'], ['Educatie', '/educatie'], ['Uitleg bij de reels', '/uitleg']] },
  { title: 'Instrumenten', links: [['ISS-tracker', '/'], ['Sterrenkaart', '/sterrenkijken'], ['Lanceringskalender', '/missies'], ['Uitrusting', '/sterrenkijken/uitrusting'], ['Eerste telescoop', '/sterrenkijken/eerste-telescoop'], ['Cadeaugids', '/sterrenkijken/cadeaugids'], ['Hemelkalender 2027', '/sterrenkijken/hemelkalender'], ['Raad de hemelfoto', '/spellen/hemelfoto'], ['Teken het sterrenbeeld', '/spellen/sterrenbeeld'], ['Ruimtezandbak', '/spellen/zandbak']] },
  { title: 'Over ons', links: [['Redactie', '/over'], ['Contact', '/contact'], ['Privacy', '/privacy'], ['Voorwaarden', '/voorwaarden']] },
]

export const LEVEL_WORD = { beg: 'Beginner', ama: 'Amateur', pro: 'Pro' } as const
export const LEVEL_STEP = { beg: 1, ama: 2, pro: 3 } as const

export function plateNo(total: number, i: number) {
  return `Nr. ${Math.max(total - i, 1)}`
}

export function img(url: string, w: number) {
  // Eigen beelden (pad vanaf /) staan al op de site; niet via de proxy.
  if (url.startsWith('/')) return url
  return `${PROXY}/image-proxy?url=${encodeURIComponent(url)}&w=${w}`
}

/* ── Reading level as a mark, never a coloured badge ────────────────────── */
export function Ladder({ level }: { level: 'beg' | 'ama' | 'pro' }) {
  const on = LEVEL_STEP[level]
  return (
    <span className="pl-ladder" aria-hidden="true">
      {[1, 2, 3].map(i => <i key={i} data-on={i <= on ? '1' : '0'} />)}
    </span>
  )
}

/* ══ Header ═══════════════════════════════════════════════════════════════ */
export function PlateHead({ total, edition, current, totalLabel = 'artikelen' }: {
  total: number
  edition: string
  current: string
  /** Niet elke surface telt platen; sterrenkijken telt donkere plekken. */
  totalLabel?: string
}) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, close])
  useScrollLock(open)

  return (
    <>
      <PromoBalk />
      <header className="pl-head">
        <div className="pl-head__in">
          <Link href="/" className="pl-head__logo" aria-label="NightGazer — naar de homepage">
            <img src="/logo-transparent.png" alt="NightGazer" />
          </Link>

          <nav aria-label="Hoofdnavigatie">
            <ul className="pl-nav">
              {NAV.map(({ href, label, key }) => (
                <li key={key}>
                  <Link href={href} aria-current={key === current ? 'page' : undefined}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="pl-prov">
            <span>{edition}</span>
            <span className="pl-prov__tick" aria-hidden="true" />
            <span className="pl-num"><span className="pl-prov__n">{total}</span> {totalLabel}</span>
          </div>

          <Bewaar />

          <button
            className="pl-burger"
            aria-expanded={open}
            aria-controls="pl-mobnav"
            aria-label={open ? 'Menu sluiten' : 'Menu openen'}
            onClick={() => setOpen(o => !o)}
          >
            <span /><span /><span />
          </button>
        </div>

        {/* Inside the sticky header, so the menu opens right under it at the
            current scroll position instead of at the top of the page. */}
        {open && (
          <>
            <div className="pl-mobnav__veil" aria-hidden="true" onClick={close} />
            <nav id="pl-mobnav" className="pl-mobnav" aria-label="Mobiele navigatie">
              {NAV.map(({ href, label, key }) => (
                <Link key={key} href={href} onClick={close} aria-current={key === current ? 'page' : undefined}>
                  {label}
                </Link>
              ))}
            </nav>
          </>
        )}
      </header>
    </>
  )
}


/* ══ Quick bar: search plus one-click personalisation of the feed ═════════ */
export function QuickBar({ articles, active, onPick }: {
  articles: Article[]
  active: string | null
  onPick: (tag: string | null) => void
}) {
  const counts = useMemo(() => {
    const out: Record<string, number> = {}
    for (const q of QUICK_TAGS) out[q.tag] = articles.filter(a => quickMatches(a, q)).length
    return out
  }, [articles])

  const openSearch = useCallback(() => {
    window.dispatchEvent(new Event('nightgazer:search-open'))
  }, [])

  return (
    <div className="pl-quick">
      <div className="pl-quick__in">
        <button type="button" className="pl-search" onClick={openSearch} aria-label="Zoeken in het archief">
          <Ico.search />
          <span className="pl-search__word">Zoeken</span>
          <kbd aria-hidden="true">⌘K</kbd>
        </button>

        <span className="pl-quick__rule" aria-hidden="true" />

        <div className="pl-tags" role="group" aria-label="Snelfilters">
          {QUICK_TAGS.map(({ tag, label, uitleg }) => {
            const n = counts[tag] ?? 0
            if (n === 0) return null
            const on = active === tag
            return (
              <button
                key={tag}
                type="button"
                className="pl-tag"
                aria-pressed={on}
                onClick={() => onPick(on ? null : tag)}
                title={uitleg}
              >
                {label ?? tag}
                <span className="pl-tag__n pl-num">{n}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}


/* ══ Labelled advertising field ═══════════════════════════════════════════
   Elke pagina geeft zijn eigen AdSense-slot mee. Zonder slot, of zolang
   ADVERTENTIES_AAN uit staat (AdSense nog niet goedgekeurd), rendert het veld
   niets: geen gereserveerde ruimte voor een advertentie die niet komt. */
export function AdPlate({ slot }: { slot?: string }) {
  if (!slot || !ADVERTENTIES_AAN) return null
  return <AdField slot={slot} />
}

function AdField({ slot }: { slot: string }) {
  return (
    <aside className="pl-ad" aria-label="Advertentie">
      <div className="pl-ad__head">
        <span className="pl-label">Advertentie</span>
        <span className="pl-label" style={{ marginLeft: 'auto', letterSpacing: '0.14em' }}>
          Houdt het archief gratis
        </span>
      </div>
      <div className="pl-ad__body">
        <AdUnit slot={slot} style={{ width: '100%' }} />
      </div>
    </aside>
  )
}



/* ══ Article loading ══════════════════════════════════════════════════════
   The index plus the NASA image backfill for plates that carry no image.
   Every plate surface uses this, so the fetch behaviour cannot drift. */

const CAT_Q: Record<string, string> = {
  missies: 'rocket launch spacecraft', missions: 'rocket launch spacecraft',
  'james-webb': 'james webb space telescope infrared',
  kosmologie: 'galaxy nebula deep space cosmos', cosmology: 'galaxy nebula cosmos',
  mars: 'mars red planet surface', sterrenkijken: 'night sky stars milky way',
  observing: 'telescope observatory night sky',
  educatie: 'astronaut earth orbit space station', education: 'astronaut earth orbit space station',
  maan: 'moon lunar surface craters', kometen: 'comet astronomy solar system',
  komeet: 'comet astronomy solar system', zon: 'sun solar flare corona',
  planeten: 'planet solar system', 'zwarte-gaten': 'black hole accretion disk',
}
const NOUNS = ['starship', 'falcon', 'artemis', 'starlink', 'spacex', 'hubble', 'webb', 'jwst', 'perseverance', 'curiosity', 'voyager', 'cassini', 'dragon', 'orion', 'iss', 'saturn', 'jupiter', 'venus', 'neptune', 'uranus', 'mars', 'moon', 'lunar', 'comet', 'asteroid', 'nebula', 'galaxy', 'aurora', 'rocket', 'launch', 'orbit', 'astronaut', 'satellite', 'telescope', 'solar']
const NL_EN: Record<string, string> = {
  lancering: 'launch', lanceert: 'launch', raket: 'rocket', satelliet: 'satellite',
  ruimtestation: 'space station', maan: 'moon', zon: 'sun', sterrenstelsel: 'galaxy',
  melkweg: 'milky way', komeet: 'comet', astronaut: 'astronaut', telescoop: 'telescope',
  nevel: 'nebula', planeet: 'planet', missie: 'mission', heelal: 'cosmos',
}

function imageQuery(title: string, cat: string): string {
  const low = title.toLowerCase()
  const hit = NOUNS.filter(n => low.includes(n))
  if (hit.length) return hit.slice(0, 3).join(' ')
  const words = low.replace(/[^a-z\s]/g, ' ').split(/\s+/)
  const nl = [...new Set(words.map(w => NL_EN[w]).filter(Boolean))].slice(0, 3)
  if (nl.length) return nl.join(' ')
  return CAT_Q[(cat || '').toLowerCase()] || 'space astronomy cosmos'
}

/** `initial`: tijdens de build uit de index gelezen, zodat de statische HTML
 *  de echte nieuwste platen toont in plaats van de fallback-lijst. De volledige
 *  index komt daarna client-side. */
export function useArticles(backfill = 24, initial?: Article[]): Article[] {
  const [articles, setArticles] = useState<Article[]>(initial ?? [])
  const fetched = useRef<Set<string>>(new Set())

  useEffect(() => {
    fetch('/content/articles-index.json')
      .then(r => r.json())
      .then((data: Article[]) => { if (Array.isArray(data) && data.length) setArticles(data) })
      .catch(() => { /* de startlijst uit de build blijft staan */ })
  }, [])

  useEffect(() => {
    const todo = articles.filter(a => !a.imageUrl && !fetched.current.has(a.slug)).slice(0, backfill)
    if (!todo.length) return
    todo.forEach(a => fetched.current.add(a.slug))

    todo.forEach(async (a, i) => {
      await new Promise(r => setTimeout(r, i * 140))
      const hash = a.slug.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) & 0xffff, 0)
      const page = (hash % 8) + 1
      const q = imageQuery(a.title, a.category)
      for (const pg of [page, (page % 8) + 1]) {
        try {
          const res = await fetch(`${PROXY}/image-search?q=${encodeURIComponent(q)}&page=${pg}&hash=${hash}`)
          if (!res.ok) continue
          const data = await res.json()
          if (!data?.url) continue
          setArticles(prev => prev.map(p => (p.slug === a.slug ? { ...p, imageUrl: data.url } : p)))
          return
        } catch { /* try the next page, then give up quietly */ }
      }
    })
  }, [articles, backfill])

  return articles
}

export function editionLabel(): string {
  const s = new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}


/* ══ Missiebeeld ══════════════════════════════════════════════════════════
   De missiedata draagt geen enkele afbeelding — 0 van de 84. In een wereld
   die op emulsie en zilverkorrel draait is dat de reden dat die pagina
   vlakker leest dan zijn buren. Hier wordt hetzelfde middel ingezet dat de
   artikelen al gebruiken: de NASA-beeldbank via de proxy, met een vraag die
   uit voertuig, agentschap en bestemming wordt opgebouwd. */

const VEHICLE_Q: Record<string, string> = {
  'falcon 9': 'falcon 9 launch',
  'falcon heavy': 'falcon heavy launch',
  starship: 'starship super heavy',
  'new glenn': 'new glenn rocket',
  sls: 'space launch system rocket',
  atlas: 'atlas v launch', vulcan: 'vulcan centaur rocket',
}

const BODY_Q: Record<string, string> = {
  Mars: 'mars planet surface', Maan: 'moon lunar surface',
  Jupiter: 'jupiter planet', 'L2-punt': 'space telescope deep space',
  Interstellair: 'voyager interstellar space',
  Poolbaan: 'earth from orbit polar', 'Lage aardbaan': 'earth from orbit',
  Geostationair: 'satellite earth orbit', Suborbitaal: 'rocket launch',
}

function missionQuery(vehicle: string, agency: string, body: string): string {
  const v = (vehicle || '').toLowerCase()
  for (const key of Object.keys(VEHICLE_Q)) if (v.includes(key)) return VEHICLE_Q[key]
  if (BODY_Q[body]) return BODY_Q[body]
  if (/nasa/i.test(agency)) return 'nasa spacecraft launch'
  if (/esa|ariane/i.test(agency)) return 'esa rocket launch'
  return 'rocket launch spacecraft'
}

/** Vaste lanceerfoto per voertuig uit de NASA-beeldbank (gecontroleerd
 *  19-11-2026). Voor raketten zonder goede NASA-foto (Ariane, Vega, Electron)
 *  valt de kaart terug op de bestemming, nooit op een willekeurige treffer. */
const NASA = (id: string) => `https://images-assets.nasa.gov/image/${id}/${id}~medium.jpg`
const VOERTUIG_BEELD: [string, string[]][] = [
  ['falcon heavy', ['KSC-20180206-PH_KLS02_0040', 'KSC-20180206-PH_KLS02_0046', 'KSC-20180206-PH_KLS02_0036']],
  ['falcon 9', ['KSC-20190302-PH_KLS01_0022', 'KSC-20190302-PH_AWG06_0008', 'KSC-20190302-PH_RAR01_0004']],
  ['sls', ['KSC-20221116-PH-ILW01_0008']],
  ['atlas', ['KSC-20160322-PH-AWG02_0025']],
]
/** `sleutel` (de missie-id) kiest een vaste foto uit de reeks, zodat drie
 *  Falcon 9-vluchten naast elkaar niet drie keer hetzelfde beeld tonen. */
export function voertuigBeeld(vehicle?: string, sleutel = ''): string | undefined {
  const v = (vehicle || '').toLowerCase()
  const reeks = VOERTUIG_BEELD.find(([k]) => v.includes(k))?.[1]
  if (!reeks) return undefined
  const h = sleutel.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) & 0xffff, 0)
  return NASA(reeks[h % reeks.length])
}

/** Haalt beeld op voor de meegegeven missies. Faalt stil: geen beeld is
 *  beter dan een verkeerd beeld bij een missie. */
export function useMissionImages(
  items: { id: string; vehicle?: string; agency: string; body: string; beeld?: string }[],
  limit = 8,
): Record<string, string> {
  const [images, setImages] = useState<Record<string, string>>({})
  const asked = useRef<Set<string>>(new Set())

  useEffect(() => {
    // Een gecureerde foto of een vaste voertuigfoto gaat voor: de zoekvraag
    // op voertuig gaf soms een spreker of een directeur in plaats van een raket.
    const vast = items.filter(m => !asked.current.has(m.id) && (m.beeld || voertuigBeeld(m.vehicle, m.id)))
    if (vast.length) {
      vast.forEach(m => asked.current.add(m.id))
      setImages(prev => ({ ...prev, ...Object.fromEntries(vast.map(m => [m.id, (m.beeld || voertuigBeeld(m.vehicle, m.id)) as string])) }))
    }
    const todo = items.filter(m => !asked.current.has(m.id)).slice(0, limit)
    if (!todo.length) return
    todo.forEach(m => asked.current.add(m.id))

    todo.forEach(async (m, i) => {
      await new Promise(r => setTimeout(r, i * 160))
      const hash = m.id.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) & 0xffff, 0)
      const q = missionQuery(m.vehicle ?? '', m.agency, m.body)
      try {
        const res = await fetch(`${PROXY}/image-search?q=${encodeURIComponent(q)}&page=${(hash % 5) + 1}&hash=${hash}`)
        if (!res.ok) return
        const data = await res.json()
        if (data?.url) setImages(prev => ({ ...prev, [m.id]: data.url }))
      } catch { /* zonder beeld valt de plaat terug op zijn emulsiegrond */ }
    })
  }, [items, limit])

  return images
}

export type Sfeerbeeld = { url: string; credit: string }

/** Meerdere beelden voor één missie zonder eigen gecureerde set. Na elkaar
 *  gevraagd, met de eerder gevonden adressen als `exclude`, zodat dezelfde
 *  foto niet twee keer op de pagina staat. Het zijn sfeerbeelden bij het
 *  voertuig of de bestemming, niet van deze vlucht: de pagina zegt dat ook. */
export function useMissionGallery(
  m: { id: string; vehicle?: string; agency: string; body: string } | null,
  count = 4,
): Sfeerbeeld[] {
  const [found, setFound] = useState<Sfeerbeeld[]>([])

  useEffect(() => {
    setFound([])
    if (!m) return
    let stop = false
    const hash = m.id.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) & 0xffff, 0)
    const q = missionQuery(m.vehicle ?? '', m.agency, m.body)
    ;(async () => {
      const seen: Sfeerbeeld[] = []
      for (let i = 0; i < count && !stop; i++) {
        const exclude = seen.map(s => s.url).join(',')
        try {
          const res = await fetch(`${PROXY}/image-search?q=${encodeURIComponent(q)}&page=${((hash + i) % 5) + 1}&hash=${hash + i * 7}&exclude=${encodeURIComponent(exclude)}`)
          if (!res.ok) break
          const data = await res.json()
          if (!data?.url || seen.some(s => s.url === data.url)) continue
          seen.push({ url: data.url, credit: data.credit || 'NASA' })
          if (!stop) setFound([...seen])
        } catch { break }
      }
    })()
    return () => { stop = true }
  }, [m, count])

  return found
}

/* ══ Verwijzing naar de Hemelkalender ══════════════════════════════════════
   Wijst naar de productpagina, niet rechtstreeks naar Ko-fi: daar staat
   eerst wat je koopt. */
export function KalenderVerwijzing({ tekst }: { tekst: string }) {
  return (
    <div className="pl-plate pl-uitr-ref">
      <div>
        <span className="pl-label">Hemelkalender 2027</span>
        <p className="pl-body">{tekst}</p>
      </div>
      <Link href="/sterrenkijken/hemelkalender/" className="pl-read">
        <span>Bekijk de kalender</span>
        <span className="pl-read__rule" aria-hidden="true" />
        <Ico.arrow />
      </Link>
    </div>
  )
}

/* ══ Vaste balk onderin, alleen op de telefoon ══════════════════════════
   Op de lange gidsen raakte je op mobiel de weg kwijt (de prijsklassen
   staan bovenaan, de kalender halverwege). Twee vaste links onderin. */
export function GidsBalk({ links }: { links: { href: string; tekst: string }[] }) {
  return (
    <nav className="pl-balk" aria-label="Snel naar">
      {links.map(l => <Link key={l.href} href={l.href}>{l.tekst}</Link>)}
    </nav>
  )
}

/* ══ Verwijzing naar de gidsen ═══════════════════════════════════════════
   Eén regel naar /gidsen: onder artikelen die je zelf aan de hemel kunt
   zien, en buiten het cadeauseizoen op home en /vandaag. */
export function GidsenVerwijzing({ tekst, onClick }: { tekst: string; onClick?: () => void }) {
  return (
    <div className="pl-plate pl-uitr-ref">
      <div>
        <span className="pl-label">Gidsen</span>
        <p className="pl-body">{tekst}</p>
      </div>
      <Link href="/gidsen/" className="pl-read" onClick={onClick}>
        <span>Naar de gidsen</span>
        <span className="pl-read__rule" aria-hidden="true" />
        <Ico.arrow />
      </Link>
    </div>
  )
}

/* ══ Gidstip onder een nieuwsartikel ══════════════════════════════════════
   Eén gids die past bij het onderwerp van het artikel, met een linktekst die
   zegt wat je er vindt. Zo leidt het nieuwsbezoek uit Google naar de gidsen
   waar mensen iets willen doen of kopen. */
export type Gidstip = { href: string; label: string; tekst: string }

const GIDS_METEOREN: Gidstip = {
  href: '/gidsen/quadrantiden/',
  label: 'Quadrantiden: vallende sterren kijken op maandagochtend 4 januari',
  tekst: 'Zelf vallende sterren zien? Hoe laat je kijkt, waar en hoeveel je er ziet, voor heel Nederland.',
}
const GIDS_NOORDERLICHT: Gidstip = {
  href: '/gidsen/noorderlicht/',
  label: 'Noorderlicht zien in Nederland',
  tekst: 'Vanaf welke Kp-index je het ziet, waar en wanneer je kijkt, en hoe je het met je telefoon fotografeert.',
}
const GIDS_TELESCOOP: Gidstip = {
  href: '/sterrenkijken/eerste-telescoop/',
  label: 'Welke telescoop kopen als beginner?',
  tekst: 'Zelf de maan, planeten en nevels zien? Wat je echt ziet per opening, en welke telescoop bij je past.',
}

export function kiesGids(tekst: string): Gidstip {
  const t = tekst.toLowerCase()
  if (/meteor|vallende ster|geminid|leonid|perse[iï]d|quadrantid|vuurbol/.test(t)) return GIDS_METEOREN
  if (/noorderlicht|aurora|zonnestorm|zonnevlam|geomagneti|kp-index|poollicht/.test(t)) return GIDS_NOORDERLICHT
  // Gaat het artikel over iets waar een leertool over is, dan wijst het
  // tipblok naar die tool (zwart gat, exoplaneet, planetoïde, ...).
  const tool = KLARE_TOOLS.find(l => l.past?.test(t))
  if (tool) return { href: `/leren/${tool.pad}/`, label: `Probeer het zelf: ${tool.titel}`, tekst: tool.zin }
  return GIDS_TELESCOOP
}

export function GidsTip({ gids, onClick }: { gids: Gidstip; onClick?: () => void }) {
  return (
    <div className="pl-plate pl-uitr-ref">
      <div>
        <span className="pl-label">Gids</span>
        <p className="pl-body">{gids.tekst}</p>
      </div>
      <Link href={gids.href} className="pl-read" onClick={onClick}>
        <span>{gids.label}</span>
        <span className="pl-read__rule" aria-hidden="true" />
        <Ico.arrow />
      </Link>
    </div>
  )
}

/* ══ Verwijzing naar de uitrusting ════════════════════════════════════════
   Eén blok, gedeeld door /sterrenkijken en /educatie, dat naar de pagina met
   aanraders wijst. Het blok zelf bevat geen winkellinks. */
export function UitrustingVerwijzing({ tekst }: { tekst: string }) {
  return (
    <div className="pl-plate pl-uitr-ref">
      <div>
        <span className="pl-label">Uitrusting</span>
        <p className="pl-body">{tekst}</p>
      </div>
      <Link href="/sterrenkijken/uitrusting/" className="pl-read">
        <span>Wat heb je nodig?</span>
        <span className="pl-read__rule" aria-hidden="true" />
        <Ico.arrow />
      </Link>
    </div>
  )
}
