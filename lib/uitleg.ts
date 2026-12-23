/* De uitlegpagina's bij de reels, tijdens de build gelezen (alleen server).
   content/bio-reels.json koppelt elke reel aan zijn uitlegartikel; hier komen
   titel, samenvatting en beeld uit de artikelindex erbij. Nieuwste eerst.
   Gebruikt door /uitleg, de voorpagina en /leren. */
import fs from 'fs'
import path from 'path'
import { leesIndex } from './article-index'
import type { BioReel } from './dagmap'

export interface UitlegItem { slug: string; datum: string; tijd?: string; title: string; excerpt: string; imageUrl?: string }

export function leesUitleg(): UitlegItem[] {
  let reels: BioReel[] = []
  try {
    const data = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content', 'bio-reels.json'), 'utf8'))
    if (Array.isArray(data)) reels = data
  } catch { /* geen bestand: lege lijst */ }
  const bySlug = new Map(leesIndex().map(a => [a.slug, a]))
  const gezien = new Set<string>()
  const items: UitlegItem[] = []
  const sleutel = (r: BioReel) => `${r.datum} ${r.tijd || '12:00'}`
  for (const r of reels.sort((a, b) => (sleutel(a) < sleutel(b) ? 1 : -1))) {
    const a = bySlug.get(r.slug)
    if (!a || gezien.has(r.slug)) continue
    gezien.add(r.slug)
    items.push({ slug: r.slug, datum: r.datum, tijd: r.tijd, title: a.title, excerpt: a.excerpt, imageUrl: a.imageUrl })
  }
  return items
}
