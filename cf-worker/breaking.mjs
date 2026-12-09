// ── Nieuwswachter: groot ruimtenieuws binnen het kwartier zien ─────────────
//
// De nieuwsbot draait één keer per dag. Groot nieuws (de eerste beelden van
// een telescoop, een geslaagde Artemis-lancering) wil Crix binnen twee uur op
// de site en de socials. Deze wachter draait op de */15-cron van de worker:
//
//   1. Haalt de feeds van NASA, JPL en ESA op (alleen vrije bronnen).
//   2. Items van de laatste 3 uur krijgen een score op hun titel.
//   3. Boven de drempel: een korte check door Claude ("is dit groot nieuws?").
//   4. Groot: fetch-articles.yml start met dit ene item (bron=breaking) en
//      het item komt in het logboek. GET /breaking geeft dat logboek; de
//      LXC (nightgazer-social) leest het voor de carrousel en de reel.
//
// Hooguit MAX_PER_WEEK keer per week, anders is breaking niet bijzonder meer.
// Een item wordt maar één keer beoordeeld (KV-sleutel met TTL).

export const BRONNEN = [
  { naam: 'NASA', url: 'https://www.nasa.gov/rss/dyn/breaking_news.rss' },
  { naam: 'JPL',  url: 'https://www.jpl.nasa.gov/news.rss' },
  { naam: 'ESA',  url: 'https://www.esa.int/rssfeed/Our_Activities/Space_Science' },
]

export const DREMPEL      = 5
export const MAX_PER_WEEK = 2
export const MAX_LEEFTIJD = 3 * 3600000
export const KV_GEZIEN    = 'breaking:gezien:'
export const KV_LOG       = 'breaking:log'
export const KV_WEEK      = 'breaking:week:'
export const MODEL        = 'claude-haiku-4-5-20251001'

/* Score op de (Engelse) titel. Groot = een eerste keer, een vondst of een
   mijlpaal van een missie die mensen kennen. Aankondigingen ("sets
   coverage", "invites media") zijn geen nieuws maar een agenda. */
const SIGNALEN = [
  [/\bfirst (images?|light|look|photos?|pictures?|science)\b/i, 6],
  [/\b(launch(es|ed)?|lifts? off|liftoff|splash(es|ed)? ?down|lands?|landed|landing|docks?|docked|arrives?|arrived|enters? orbit)\b/i, 2],
  [/\b(discover(s|ed|y)?|detect(s|ed|ion)?|reveals?|finds?|found|confirms?|captures?|spots?)\b/i, 2],
  [/\b(record|historic|never before|breakthrough|unprecedented|milestone)\b/i, 2],
  [/\b(artemis|orion|webb|jwst|roman|hubble|euclid|juice|europa clipper|perseverance|curiosity|mars sample|dragonfly|psyche|osiris|new horizons|voyager|parker|starship|plato|lisa|ariane 6)\b/i, 3],
  [/\b(black hole|exoplanet|habitable|life|water|supernova|gravitational wave|asteroid|comet|interstellar|moon|mars|jupiter|saturn)\b/i, 1],
  [/\b(crew|astronauts?)\b/i, 1],
]
const RUIS = /\b(sets coverage|invites? (media|public)|media accreditation|to discuss|to host|teleconference|briefing|names? new|appoints?|budget|contract|award(s|ed)?|partnership|student|challenge|webinar|seeks? proposals|request for|anniversary|celebrates?|podcast|recap|this week)\b/i

export function scoor(titel) {
  const t = String(titel || '')
  let s = 0
  for (const [re, w] of SIGNALEN) if (re.test(t)) s += w
  if (RUIS.test(t)) s -= 6
  return s
}

const ontsnap = s => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;|&#8217;/g, "'").replace(/&#8216;/g, "'")
  .replace(/&#822[01];/g, '"').replace(/&#8211;/g, '–').replace(/&#8212;/g, '—')
  .trim()

/** RSS (item) of Atom (entry) → [{ titel, link, datum }]. */
export function leesFeed(xml) {
  const uit = []
  const blokken = String(xml || '').match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || []
  for (const b of blokken) {
    const titel = ontsnap((b.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1])
    let link = ontsnap((b.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i) || [])[1])
    if (!link) link = (b.match(/<link\b[^>]*href=["']([^"']+)["']/i) || [])[1] || ''
    const ruw = ontsnap((b.match(/<(pubDate|published|updated|dc:date)\b[^>]*>([\s\S]*?)<\/\1>/i) || [])[2])
    const datum = Date.parse(ruw)
    if (titel && /^https?:\/\//.test(link)) uit.push({ titel, link, datum: Number.isFinite(datum) ? datum : null })
  }
  return uit
}

export function weekSleutel(nu) {
  const d = new Date(nu)
  const dag = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - dag + 3)
  const jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4))
  const week = 1 + Math.round(((d - jan4) / 86400000 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7)
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

export function sleutelVan(link) {
  let h = 0
  for (const c of String(link)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h.toString(36)
}

const PROMPT = (titel, bron) => `Je bent eindredacteur van Nightgazer, een Nederlandse site en Instagram over sterrenkunde en ruimtevaart voor hobby-sterrenkijkers.
Is dit bericht van ${bron} GROOT nieuws: iets waar ruimteliefhebbers vandaag over praten en waarvoor we binnen twee uur een extra post maken?
Groot is bijvoorbeeld: eerste beelden van een nieuwe telescoop, een geslaagde bemande of grote lancering, een landing, een ontdekking die de wereldpers haalt.
Niet groot: routine-updates, aankondigingen, persconferenties vooraf, personeel, contracten, kleine resultaten.

Titel: ${titel}

Antwoord ALLEEN met JSON: {"groot": true of false, "reden": "één korte zin in het Nederlands"}`

/** Claude beslist. Zonder sleutel of bij een fout: niet groot (liever niets dan ruis). */
export async function claudeOordeel(env, titel, bron, fetchFn = fetch) {
  if (!env.ANTHROPIC_API_KEY) return { groot: false, reden: 'geen ANTHROPIC_API_KEY' }
  try {
    const res = await fetchFn('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 150, messages: [{ role: 'user', content: PROMPT(titel, bron) }] }),
    })
    if (!res.ok) return { groot: false, reden: `claude ${res.status}` }
    const d = await res.json()
    const tekst = d?.content?.find?.(c => c?.type === 'text')?.text || ''
    const j = JSON.parse((tekst.match(/\{[\s\S]*\}/) || ['{}'])[0])
    return { groot: j.groot === true, reden: typeof j.reden === 'string' ? j.reden.slice(0, 200) : '' }
  } catch (e) {
    return { groot: false, reden: `claude fout: ${String(e?.message || e).slice(0, 100)}` }
  }
}

async function voegToeAanLog(env, rec) {
  const log = (await env.SUBS.get(KV_LOG, 'json')) || []
  log.unshift(rec)
  await env.SUBS.put(KV_LOG, JSON.stringify(log.slice(0, 20)))
}

/**
 * Start de breaking-route voor één item (ook voor de handmatige POST /breaking).
 * → het logrecord.
 */
export async function startBreaking(env, item, extra, startWorkflow, nu = Date.now()) {
  const week = weekSleutel(nu)
  const aantal = Number(await env.SUBS.get(KV_WEEK + week)) || 0
  const rec = {
    id: sleutelVan(item.link), titel: item.titel, url: item.link, bron: item.bron,
    gevonden: new Date(nu).toISOString(), ...extra,
  }
  if (aantal >= MAX_PER_WEEK && !extra.handmatig) {
    rec.status = 'overgeslagen: weeklimiet'
  } else {
    const r = await startWorkflow(env, 'fetch-articles.yml', {
      bron: 'breaking', breaking_url: item.link, breaking_titel: item.titel.slice(0, 200), breaking_bron: item.bron,
    })
    rec.status = r.ok ? 'artikel gestart' : `workflow niet gestart: ${r.melding}`
    if (r.ok) await env.SUBS.put(KV_WEEK + week, String(aantal + 1), { expirationTtl: 14 * 86400 })
  }
  await voegToeAanLog(env, rec)
  console.log(`breaking: ${rec.titel} → ${rec.status}`)
  return rec
}

/** Eén ronde van de wachter. Gooit nooit. → lijst met gestarte/overgeslagen items. */
export async function wacht(env, startWorkflow, { fetchFn = fetch, nu = Date.now() } = {}) {
  if (!env.SUBS) return []
  const uit = []
  for (const bron of BRONNEN) {
    let items = []
    try {
      const res = await fetchFn(bron.url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; NightGazerBot/1.0)' } })
      if (!res.ok) continue
      items = leesFeed(await res.text())
    } catch { continue }

    for (const it of items.slice(0, 10)) {
      if (!it.datum || nu - it.datum > MAX_LEEFTIJD || it.datum - nu > 3600000) continue
      const score = scoor(it.titel)
      if (score < DREMPEL) continue
      const sleutel = KV_GEZIEN + sleutelVan(it.link)
      if (await env.SUBS.get(sleutel)) continue
      await env.SUBS.put(sleutel, '1', { expirationTtl: 14 * 86400 })

      const oordeel = await claudeOordeel(env, it.titel, bron.naam, fetchFn)
      if (!oordeel.groot) {
        console.log(`breaking: niet groot (${score}) ${it.titel}: ${oordeel.reden}`)
        continue
      }
      uit.push(await startBreaking(env, { ...it, bron: bron.naam }, { score, reden: oordeel.reden }, startWorkflow, nu))
    }
  }
  return uit
}
