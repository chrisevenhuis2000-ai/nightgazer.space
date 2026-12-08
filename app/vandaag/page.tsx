import type { Metadata } from 'next'
import fs from 'fs'
import path from 'path'
import Vandaag from './Vandaag'
import { leesIndex } from '@/lib/article-index'
import { nuInNederland, type BioReel, type DagmapItem, type DagmapRegel } from '@/lib/dagmap'

/* /vandaag: waar de Instagram-bio naartoe wijst. Bovenaan het artikel van de
   carrousel van vandaag, daaronder de vorige. Geen indexering: de pagina is
   een doorgang, de artikelen zelf zijn de inhoud. */

export const metadata: Metadata = {
  title:       'Vandaag op Instagram',
  description: 'Het artikel bij de NightGazer-post van vandaag, en de posts van de afgelopen dagen.',
  alternates:  { canonical: '/vandaag/' },
  robots:      { index: false, follow: true },
}

function leesJson<T>(naam: string): T[] {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content', naam), 'utf8'))
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export default function Page() {
  const index = leesIndex()
  const bySlug = new Map(index.map(a => [a.slug, a]))
  const items: DagmapItem[] = []
  for (const r of leesJson<DagmapRegel>('dagmap.json')) {
    const a = bySlug.get(r.slug)
    if (!a) continue // artikel verwijderd of hernoemd: niet naar een 404 sturen
    items.push({ ...r, title: a.title, excerpt: a.excerpt, imageUrl: a.imageUrl, gepubliceerd: a.publishedAt?.slice(0, 10) })
  }
  // Reels die naar de bio verwijzen: hun artikel staat een week bovenaan.
  const reels: (BioReel & DagmapItem)[] = []
  for (const r of leesJson<BioReel>('bio-reels.json')) {
    const a = bySlug.get(r.slug)
    if (!a) continue
    reels.push({ ...r, title: a.title, excerpt: a.excerpt, imageUrl: a.imageUrl, gepubliceerd: a.publishedAt?.slice(0, 10) })
  }
  // Valt terug op het nieuwste nieuws als er (nog) geen carrousel live is.
  const nieuwste = index.slice(0, 7).map(a => ({ slug: a.slug, title: a.title, excerpt: a.excerpt, imageUrl: a.imageUrl, datum: a.publishedAt?.slice(0, 10) }))
  return <Vandaag items={items} reels={reels} nieuwste={nieuwste} gebouwd={nuInNederland()} />
}
