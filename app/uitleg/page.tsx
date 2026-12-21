import type { Metadata } from 'next'
import fs from 'fs'
import path from 'path'
import Uitleg, { type UitlegItem } from './Uitleg'
import { leesIndex } from '@/lib/article-index'
import { ogBeeld } from '@/lib/og'
import { nuInNederland, type BioReel } from '@/lib/dagmap'

/* /uitleg: alle uitlegpagina's bij de reels op één plek. /vandaag toont alleen
   de recente; hier blijven ze staan, voor wie een oudere reel zag en voor
   zoekmachines. De lijst komt uit content/bio-reels.json. */

export const metadata: Metadata = {
  title:       'Uitleg: de vragen uit onze reels, rustig beantwoord',
  description: 'Waarom twinkelen sterren? Waarom is Mars rood? Hoe lang duurt de langste nacht? Korte, heldere antwoorden op de vragen uit de NightGazer-reels, met wat je er zelf van kunt zien vanuit Nederland.',
  alternates:  { canonical: '/uitleg/' },
  openGraph: {
    images:      ogBeeld(),
    title:       'Uitleg bij onze reels · NightGazer',
    description: 'De vragen uit de reels, rustig beantwoord.',
    url:         '/uitleg/',
  },
}

function leesReels(): BioReel[] {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content', 'bio-reels.json'), 'utf8'))
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export default function Page() {
  const bySlug = new Map(leesIndex().map(a => [a.slug, a]))
  const gezien = new Set<string>()
  const items: UitlegItem[] = []
  for (const r of leesReels().sort((a, b) => (a.datum < b.datum ? 1 : -1))) {
    const a = bySlug.get(r.slug)
    if (!a || gezien.has(r.slug)) continue
    gezien.add(r.slug)
    items.push({ slug: r.slug, datum: r.datum, tijd: r.tijd, title: a.title, excerpt: a.excerpt, imageUrl: a.imageUrl })
  }
  return <Uitleg items={items} gebouwd={nuInNederland()} />
}
