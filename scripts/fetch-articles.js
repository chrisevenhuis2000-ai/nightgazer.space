#!/usr/bin/env node
/**
 * scripts/fetch-articles.js
 *
 * Run: npm run fetch-articles
 *
 * Pulls articles from free RSS feeds, passes them through Claude for
 * a Dutch summary + rewrite, and saves as markdown files in content/articles/.
 *
 * Regel: geen geldige Nederlandse herschrijving = niet publiceren (zie
 * scripts/nieuws-herschrijf.js). Een overgeslagen item krijgt geen bestand en
 * wordt dus de volgende run opnieuw geprobeerd. De run-samenvatting
 * ($GITHUB_STEP_SUMMARY) meldt "Claude-aanroepen: N" en gepubliceerd /
 * overgeslagen, met een ::warning:: per overgeslagen item.
 *
 * Feeds used (all free, no auth):
 *   - NASA News:       https://www.nasa.gov/rss/dyn/breaking_news.rss
 *   - SpaceFlightNow: https://spaceflightnow.com/feed/
 *   - ESA News:        https://www.esa.int/rssfeed/Our_Activities/Space_Science
 *
 * Images: extracted from RSS enclosure/media tags, with NASA Images API fallback.
 *
 * Tipfeeds (soort: 'tip'; sinds november 2026): SpaceNews, SpaceflightNow en
 * The Planetary Society zijn auteursrechtelijk beschermde journalistiek. Hun
 * tekst en beelden publiceren we niet. Hun artikel is een tip: de bot zoekt de
 * oorspronkelijke bron waar het naar linkt (N.primaireBron) en schrijft vanuit
 * die bron een eigen artikel. Geen oorspronkelijke bron = niet publiceren.
 * Beelden komen dan alleen van een vrije bron (NASA, ESA) of later uit
 * backfill-images.js.
 */

const fs      = require('fs')
const path    = require('path')
const Parser  = require('rss-parser')
const N       = require('./nieuws-herschrijf')

const ARTICLES_DIR  = path.join(__dirname, '..', 'content', 'articles')

const FEEDS = [
  {
    url:      'https://www.nasa.gov/rss/dyn/breaking_news.rss',
    source:   'NASA',
    category: 'missies',
  },
  {
    url:      'https://spaceflightnow.com/feed/',
    source:   'SpaceflightNow',
    soort:    'tip', // alleen aanleiding; zie primaireBron()
    category: 'missies',
  },
  {
    url:      'https://www.esa.int/rssfeed/Our_Activities/Space_Science',
    source:   'ESA',
    category: 'educatie',
  },
  {
    url:      'https://www.jpl.nasa.gov/news.rss',
    source:   'JPL',
    category: 'missies',
  },
  {
    url:      'https://www.planetary.org/rss/feed',
    source:   'The Planetary Society',
    soort:    'tip', // alleen aanleiding; zie primaireBron()
    category: 'educatie',
  },
  {
    url:      'https://spacenews.com/feed/',
    source:   'SpaceNews',
    soort:    'tip', // alleen aanleiding; zie primaireBron()
    category: 'missies',
  },
]

const CATEGORY_MAP = {
  'james webb': 'james-webb',
  'webb':       'james-webb',
  'jwst':       'james-webb',
  'mars':       'mars',
  'spacex':     'missies',
  'starship':   'missies',
  'rocket':     'missies',
  'black hole': 'zwarte-gaten',
  'exoplanet':  'exoplaneten',
  'moon':       'maan',
  'comet':      'kometen',
  'dark energy':'kosmologie',
  'galaxy':     'kosmologie',
}

function guessCategory(title, defaultCat) {
  const lower = title.toLowerCase()
  for (const [keyword, cat] of Object.entries(CATEGORY_MAP)) {
    if (lower.includes(keyword)) return cat
  }
  return defaultCat
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 60)
}

/**
 * Parse og:image / twitter:image from an HTML string.
 * Returns an absolute URL or null.
 */
// Only accept URLs that are definitely images (not GIFs, not extensionless)
function isValidImageUrl(url) {
  if (!url) return false
  try {
    const path = new URL(url).pathname.toLowerCase()
    return /\.(jpg|jpeg|png|webp)(\?|$)/.test(path)
  } catch {
    return false
  }
}

function parseOgImage(html, baseUrl) {
  const patterns = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
  ]
  for (const re of patterns) {
    const m = html.match(re)
    if (m?.[1]) {
      const url = m[1].trim()
      if (url.startsWith('http')) return url
      if (url.startsWith('//')) return 'https:' + url
      if (url.startsWith('/') && baseUrl) {
        try { return new URL(url, baseUrl).href } catch {}
      }
      return url
    }
  }
  return null
}

/**
 * Fetch the source article page and return its og:image URL or null.
 */
async function fetchOgImage(sourceUrl) {
  if (!sourceUrl) return null
  try {
    const res = await fetch(sourceUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; NightGazerBot/1.0)' },
      signal:  AbortSignal.timeout(8000),
    })
    if (!res.ok) return null
    const html = await res.text()
    return parseOgImage(html, sourceUrl)
  } catch {
    return null
  }
}

/**
 * Extract image URL + credit from an RSS item.
 * Tries: enclosure → media tags → HTML content → og:image from source page.
 */
async function extractImage(item, title, source) {
  // 1. RSS enclosure
  if (item.enclosure?.url && /\.(jpg|jpeg|png|webp)/i.test(item.enclosure.url)) {
    return { imageUrl: item.enclosure.url, imageAlt: title, imageCredit: source }
  }

  // 2. media:thumbnail
  const thumb = item.mediaThumbnail?.['$']?.url || item.mediaThumbnail?.url
  if (thumb) return { imageUrl: thumb, imageAlt: title, imageCredit: source }

  // 3. media:content
  const mediaUrl = item.mediaContent?.['$']?.url || item.mediaContent?.url
  if (mediaUrl && /\.(jpg|jpeg|png|webp)/i.test(mediaUrl)) {
    return { imageUrl: mediaUrl, imageAlt: title, imageCredit: source }
  }

  // 4. media:group first item
  const groupItems = item.mediaGroup?.['media:content']
  if (Array.isArray(groupItems) && groupItems[0]?.['$']?.url) {
    return { imageUrl: groupItems[0]['$'].url, imageAlt: title, imageCredit: source }
  }

  // 5. Image inside content/description HTML
  const html = item.content || item['content:encoded'] || item.description || ''
  const imgMatch = html.match(/<img[^>]+src=["']([^"']+\.(jpg|jpeg|png|webp))[^"']*["']/i)
  if (imgMatch) return { imageUrl: imgMatch[1], imageAlt: title, imageCredit: source }

  // 6. Scrape og:image from the source article page (skip GIFs and extensionless URLs)
  const ogImage = await fetchOgImage(item.link)
  if (ogImage && isValidImageUrl(ogImage)) return { imageUrl: ogImage, imageAlt: title, imageCredit: source }

  return { imageUrl: '', imageAlt: '', imageCredit: '' }
}

/** Beeld bij een oorspronkelijke bron: alleen het og:image van een vrije bron (NASA, ESA). */
async function beeldVanBron(url, title, naam) {
  if (!N.isVrijeBron(url)) return { imageUrl: '', imageAlt: '', imageCredit: '' }
  const og = await fetchOgImage(url)
  return og && isValidImageUrl(og) && N.isVrijBeeld(og)
    ? { imageUrl: og, imageAlt: title, imageCredit: naam }
    : { imageUrl: '', imageAlt: '', imageCredit: '' }
}

/**
 * Bij een APOD hoort de foto bij de fotograaf, niet bij NASA. Lees de credit
 * uit de feedtekst of de APOD-pagina (zelfde parser als de /apod-route van de
 * worker). Geen credit gevonden → null, dan blijft de bron staan.
 */
const isApod = url => /science\.nasa\.gov\/image-(article|detail)\/apod-\d{4}-/i.test(url || '')
async function apodCredit(item, url, fetchPagina = N.haalPagina) {
  try {
    const A = await import(path.join(__dirname, '..', 'cf-worker', 'apod.mjs'))
    const feedTekst = item['content:encoded'] || item.content || item.description || ''
    let html = ''
    try { html = await fetchPagina(url) } catch { /* alleen de feedtekst */ }
    return A.vindCredit(feedTekst, html).credit || null
  } catch { return null }
}

const yaml = s => String(s || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ')
const melding = s => String(s).replace(/\r?\n/g, ' ').replace(/::/g, ': :')

/**
 * @param {object} [opts] alleen voor de tests: feeds, articlesDir, laadFeed
 *   (feed → items), fetchPagina, client, now, samenvattingPad
 */
/* Breaking: de nieuwswachter (cf-worker/breaking.mjs) start deze workflow
   met één link. Dan schrijven we alleen dat ene artikel, markeren het met
   `breaking: true` en zetten public/breaking.json, waar de promobalk
   ("Net binnen", 48 uur) en de LXC (carrousel en reel) op lezen. */
const BREAKING_UUR = 48
const BREAKING_PAD = path.join(__dirname, '..', 'public', 'breaking.json')

function breakingFeed(url, titel, bron) {
  let origin = ''
  try { origin = new URL(url).origin + '/' } catch { return null }
  const naam = ['NASA', 'JPL', 'ESA'].includes(bron) ? bron : (/esa\.int/i.test(url) ? 'ESA' : 'NASA')
  return {
    url: origin, source: naam, category: naam === 'ESA' ? 'educatie' : 'missies', breaking: true,
    items: [{ title: titel || url, link: url }],
  }
}

function schrijfBreaking(pad, { slug, titel, nu }) {
  const rec = {
    actief: true,
    slug,
    href: `/nieuws/${slug}/`,
    url: `https://nightgazer.space/nieuws/${slug}/`,
    titel,
    sinds: nu.toISOString(),
    eind: new Date(nu.getTime() + BREAKING_UUR * 3600000).toISOString(),
  }
  fs.writeFileSync(pad, JSON.stringify(rec, null, 2) + '\n')
  return rec
}

async function main(opts = {}) {
  const articlesDir = opts.articlesDir || ARTICLES_DIR
  const now         = opts.now || (() => new Date())
  const breakingUrl = opts.breakingUrl ?? process.env.BREAKING_URL ?? ''
  const breaking    = breakingUrl ? breakingFeed(breakingUrl, opts.breakingTitel ?? process.env.BREAKING_TITEL, opts.breakingBron ?? process.env.BREAKING_BRON) : null
  if (breakingUrl && !breaking) throw new Error(`BREAKING_URL is geen geldige link: ${breakingUrl}`)
  const feeds       = breaking ? [breaking] : (opts.feeds || FEEDS)
  const breakingPad = opts.breakingPad || BREAKING_PAD
  if (!fs.existsSync(articlesDir)) fs.mkdirSync(articlesDir, { recursive: true })

  const parser = new Parser({
    timeout: 10000,
    customFields: {
      item: [
        ['media:thumbnail',  'mediaThumbnail'],
        ['media:content',    'mediaContent'],
        ['media:group',      'mediaGroup'],
      ],
    },
  })
  const laadFeed = breaking ? (async feed => feed.items) : (opts.laadFeed || (async feed => (await parser.parseURL(feed.url)).items))

  const heeftSleutel = !!(opts.client || process.env.ANTHROPIC_API_KEY)
  const client = opts.client || (heeftSleutel ? N.maakClient() : null)
  const stats = { aanroepen: 0, gepubliceerd: 0, overgeslagen: 0 }
  const overgeslagen = []
  const sla = (titel, reden) => {
    stats.overgeslagen++
    overgeslagen.push({ titel, reden })
    console.log(`::warning title=Niet gepubliceerd::${melding(titel)} — ${melding(reden)}`)
  }

  // Niet-relevante items (slug → titel, reden, datum). Staat in de
  // artikelmap, zodat de workflow hem met de artikelen meecommit; alleen
  // .md-bestanden daar worden artikelen.
  const nietRelevantPad = opts.nietRelevantPad || path.join(articlesDir, '.niet-relevant.json')
  let nietRelevant = {}
  try { nietRelevant = JSON.parse(fs.readFileSync(nietRelevantPad, 'utf-8')) || {} } catch { /* nog geen lijst */ }
  const onthoudNietRelevant = (slug, titel, reden) => {
    nietRelevant[slug] = { titel, reden, datum: now().toISOString().slice(0, 10) }
    const gesorteerd = Object.fromEntries(Object.entries(nietRelevant).sort(([a], [b]) => a.localeCompare(b)))
    fs.writeFileSync(nietRelevantPad, JSON.stringify(gesorteerd, null, 2) + '\n')
  }

  if (!heeftSleutel) console.log('::warning title=Geen ANTHROPIC_API_KEY::zonder sleutel wordt er niets gepubliceerd (geen ruwe RSS-tekst meer)')

  for (const feed of feeds) {
    console.log(`\n📡 Fetching: ${feed.source}`)

    let items
    try {
      items = await laadFeed(feed)
    } catch (e) {
      console.log(`::warning title=Feed niet bereikbaar::${feed.source} (${feed.url}): ${melding(e.message)}`)
      continue
    }

    // Take only the 3 most recent items per feed
    for (const item of (items || []).slice(0, 3)) {
      const title    = item.title?.trim() || 'Untitled'
      const slug     = slugify(title)
      const filePath = path.join(articlesDir, `${slug}.md`)

      // Al gepubliceerd. Een eerder overgeslagen item heeft geen bestand en
      // komt dus vanzelf opnieuw aan de beurt.
      if (fs.existsSync(filePath)) {
        console.log(`  ⏭  Already exists: ${title}`)
        if (feed.breaking) {
          const bestaand = (fs.readFileSync(filePath, 'utf-8').match(/^title: "(.*)"$/m) || [])[1] || title
          stats.breaking = schrijfBreaking(breakingPad, { slug, titel: bestaand.replace(/\\"/g, '"'), nu: now() })
        }
        continue
      }

      // Eerder als niet relevant beoordeeld: niet elke dag opnieuw laten
      // beoordelen (kost een aanroep, en een ander oordeel zou het alsnog
      // publiceren).
      if (nietRelevant[slug] && !feed.breaking) {
        console.log(`  ⏭  Eerder niet relevant: ${title} (${nietRelevant[slug].reden})`)
        continue
      }

      console.log(`  ✍  Processing: ${title}`)
      const vooraf = feed.breaking ? null : N.voorfilter(title)
      if (vooraf) {
        sla(title, `niet relevant: ${vooraf} (geen Claude-aanroep)`)
        onthoudNietRelevant(slug, title, vooraf)
        continue
      }
      if (!client) { sla(title, 'geen ANTHROPIC_API_KEY'); continue }

      const isTip = feed.soort === 'tip'
      let bron, bronNaam = feed.source, bronUrl = item.link || ''
      if (isTip) {
        const p = await N.primaireBron(item.link, opts.fetchPagina, item.content || item['content:encoded'] || item.description || '')
        if (!p.ok) { sla(title, `tip zonder oorspronkelijke bron: ${p.reden} (geen Claude-aanroep)`); continue }
        bron = p; bronNaam = p.naam; bronUrl = p.url
      } else {
        bron = await N.brontekst(item, feed.url, opts.fetchPagina)
      }
      if (bron.woorden < N.MIN_WOORDEN_BRON) {
        sla(title, `brontekst te kort (${bron.woorden} woorden, minimaal ${N.MIN_WOORDEN_BRON}; geen Claude-aanroep)`)
        continue
      }

      // Beeld: bij een tip nooit uit de tipfeed, alleen van een vrije bron.
      const beeld = isTip
        ? (opts.beeldVanBron ? opts.beeldVanBron(bronUrl, title, bronNaam) : beeldVanBron(bronUrl, title, bronNaam))
        : (opts.extractImage ? opts.extractImage(item, title, feed.source) : extractImage(item, title, feed.source))
      const [r, { imageUrl, imageAlt, imageCredit }] = await Promise.all([
        N.herschrijf(client, { titel: title, tekst: bron.tekst, bron: bronNaam, bronUrl, tip: isTip ? { bron: feed.source, titel: title } : null }),
        beeld,
      ])
      if (r.aanroep) stats.aanroepen++
      if (!r.ok) {
        sla(title, r.reden)
        if (r.nietRelevant) onthoudNietRelevant(slug, title, r.reden.replace(/^niet relevant: /, ''))
        continue
      }

      const fotoCredit = imageUrl && isApod(bronUrl)
        ? (await apodCredit(item, bronUrl, opts.fetchPagina)) || imageCredit
        : imageCredit

      const category = guessCategory(title, feed.category)
      const frontmatter = `---
title: "${yaml(r.data.title)}"
excerpt: "${yaml(r.data.excerpt)}"
category: "${category}"
author: "Redactie NightGazer"
publishedAt: "${now().toISOString()}"
featured: ${feed.breaking ? 'true' : 'false'}
${feed.breaking ? 'breaking: true\n' : ''}tags: []
source: "${yaml(bronNaam)}"
sourceUrl: "${yaml(bronUrl)}"
${isTip ? `tipSource: "${yaml(feed.source)}"\ntipUrl: "${yaml(item.link || '')}"\n` : ''}imageUrl: "${yaml(imageUrl)}"
imageAlt: "${yaml(imageAlt)}"
imageCredit: "${yaml(fotoCredit)}"
${N.structuurFrontmatter(r.data)}---

${r.data.body}
`
      fs.writeFileSync(filePath, frontmatter)
      stats.gepubliceerd++
      if (feed.breaking) stats.breaking = schrijfBreaking(breakingPad, { slug, titel: r.data.title, nu: now() })
      console.log(`  ✅ Saved: ${slug}.md (${N.woorden(r.data.body)} woorden, bron ${bron.woorden} woorden${bron.uitPagina ? ' uit de artikelpagina' : ' uit de feed'})`)

      // Rate limit: wait 1s between API calls
      if (!opts.client) await new Promise(res => setTimeout(res, 1000))
    }
  }

  if (breaking && !stats.breaking) {
    // Geen artikel: de run moet rood worden, zodat het opvalt.
    console.log(`::error title=Breaking niet gelukt::${melding(breaking.items[0].title)}: ${melding(overgeslagen.map(o => o.reden).join('; ') || 'onbekend')}`)
    process.exitCode = 1
  }
  const regels = [
    ...(stats.breaking ? [`Breaking: ${stats.breaking.url} (promobalk tot ${stats.breaking.eind})`] : []),
    `Claude-aanroepen: ${stats.aanroepen}`,
    `Gepubliceerd: ${stats.gepubliceerd} / overgeslagen: ${stats.overgeslagen}`,
    ...overgeslagen.map(o => `- overgeslagen: ${o.titel} — ${o.reden}`),
  ]
  console.log('\n' + regels.join('\n'))
  const pad = opts.samenvattingPad ?? process.env.GITHUB_STEP_SUMMARY
  if (pad) {
    try { fs.appendFileSync(pad, `### Nieuwsbot\n\n${regels.join('\n')}\n`) } catch (e) { console.warn(`⚠️  Run-samenvatting niet geschreven: ${e.message}`) }
  }
  return stats
}

module.exports = { main, FEEDS, isApod, apodCredit, breakingFeed, schrijfBreaking }

if (require.main === module) {
  main().catch(err => { console.error(err); process.exit(1) })
}
