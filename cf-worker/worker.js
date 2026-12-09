import { APOD_FEED, parseFeed, bouwApod, apodDatum } from './apod.mjs'
import { magBeeld } from './beeldhosts.mjs'
import { WORKFLOW_CRONS, startWorkflow } from './workflows.mjs'
import { wacht as breakingWacht, startBreaking, KV_LOG as BREAKING_LOG } from './breaking.mjs'
import { maakDatapunt, statsSql, TEL_DATASET } from './teller.mjs'
import { GEM_PREFIX, keurTelling, telSleutel, uitslag } from './geminiden.mjs'
import { bouwVerzoek, snoeiAntwoord, MAX_TEKST } from './claude.mjs'
import { heldereAvond, drempelVan, HELDER_DREMPELS } from './heldere-avond.mjs'
import { BUIENRADAR_URL } from '../lib/hemelbronnen.ts'

const ALLOWED_ORIGINS = [
  'https://nightgazer.space',
  'https://www.nightgazer.space',
  // Local development: without this every proxied call (APOD, weer, NASA-beelden)
  // faalt op CORS zodra je `next dev` gebruikt.
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://stargazing.crixium.net',  // legacy — remove after migration
]

function getAllowedOrigin(request) {
  const origin = request.headers.get('Origin') || ''
  return ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]
}

function cors(request, body, status = 200, extra = {}) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': getAllowedOrigin(request),
      ...extra,
    },
  })
}


// ══════════════════════════════════════════════════════════════════════════
// Web Push
//
// Alles hieronder blijft slapen tot er een KV-binding SUBS en een VAPID-paar
// is ingesteld. Zonder die drie dingen antwoorden de routes netjes 'nog niet
// ingericht' en doet de cron niets — zodat een deploy nooit stukloopt op
// ontbrekende configuratie.
//
// De push gaat zonder inhoud de deur uit. De versleuteling van een payload
// (aes128gcm over ECDH) is het soort crypto dat stilletjes fout gaat, en een
// melding die pas bij het tonen zijn tekst ophaalt is bovendien nooit oud.
// ══════════════════════════════════════════════════════════════════════════

const VAPID_SUB = 'https://nightgazer.space'

function b64url(bytes) {
  let s = ''
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function sha256hex(tekst) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tekst))
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('')
}

/** Plek afronden op twee decimalen (ongeveer een kilometer): genoeg voor
 *  het weer en de ISS, en geen precieze locatie op de server. */
function rondAf(v) {
  const r = v && typeof v === 'object' ? { ...v } : {}
  if (typeof r.lat === 'number') r.lat = Math.round(r.lat * 100) / 100
  if (typeof r.lon === 'number') r.lon = Math.round(r.lon * 100) / 100
  return r
}

/** De privésleutel staat als JWK in een secret; importeren voor ES256. */
async function vapidKey(env) {
  const jwk = JSON.parse(env.VAPID_PRIVATE_KEY)
  return crypto.subtle.importKey(
    'jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'],
  )
}

/** Het Authorization-kopje voor één pushdienst (RFC 8292). */
async function vapidHeader(endpoint, env) {
  const aud = new URL(endpoint).origin
  const kop = b64url(new TextEncoder().encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const eis = b64url(new TextEncoder().encode(JSON.stringify({
    aud, exp: Math.floor(Date.now() / 1000) + 3600, sub: VAPID_SUB,
  })))
  const basis = `${kop}.${eis}`
  const sig = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' }, await vapidKey(env), new TextEncoder().encode(basis),
  )
  return `vapid t=${basis}.${b64url(sig)}, k=${env.VAPID_PUBLIC_KEY}`
}

/**
 * Stuurt een lege push. Antwoordt de dienst met 404 of 410, dan bestaat het
 * abonnement niet meer en ruimen we het op — anders blijft de lijst vollopen
 * met apparaten die nooit meer luisteren.
 */
async function stuurPush(rec, env, ttl = 900) {
  const res = await fetch(rec.endpoint, {
    method: 'POST',
    headers: {
      Authorization: await vapidHeader(rec.endpoint, env),
      TTL: String(ttl),
      Urgency: 'high',
      'Content-Length': '0',
    },
    redirect: 'manual',
  })
  if (res.status === 404 || res.status === 410) return 'weg'
  if (res.ok) return 'ok'
  /* Apple en Google zeggen waarom ({"reason":"BadJwtToken"}); dat hoort in de fout. */
  const t = (await res.text().catch(() => '')).replace(/\s+/g, ' ').trim()
  let reden = t
  try { reden = String(JSON.parse(t).reason ?? t) } catch { /* platte tekst */ }
  return `fout ${res.status}${reden ? `: ${reden.slice(0, 120)}` : ''}`
}

/* Alleen de pushdiensten van de browsers. Zo kan niemand de worker naar een
   willekeurig adres laten posten (overgenomen uit Crixium Control). */
const PUSHDIENSTEN = /^https:\/\/(([a-z0-9-]+\.)*push\.apple\.com|fcm\.googleapis\.com|android\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)\//

/** De voorkeur zoals de browser hem stuurt, gekeurd en afgerond. */
function leesVoorkeur(v) {
  const r = rondAf(v)
  const seinen = Array.isArray(r.seinen) ? r.seinen.filter(x => ['helder', 'noorderlicht', 'iss', 'lancering'].includes(x)) : []
  return {
    seinen,
    lat: typeof r.lat === 'number' && Math.abs(r.lat) <= 90 ? r.lat : undefined,
    lon: typeof r.lon === 'number' && Math.abs(r.lon) <= 180 ? r.lon : undefined,
    plaats: typeof r.plaats === 'string' ? r.plaats.slice(0, 40) : '',
    kpDrempel: [5, 6, 7].includes(Number(r.kpDrempel)) ? Number(r.kpDrempel) : 6,
    helderDrempel: HELDER_DREMPELS.includes(Number(r.helderDrempel)) ? Number(r.helderDrempel) : drempelVan(r),
  }
}

// ── De seinen ─────────────────────────────────────────────────────────────

/** De hoogste gemeten Kp van dit moment. */
async function huidigeKp() {
  const r = await fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json')
  if (!r.ok) return null
  const rows = await r.json()
  if (!Array.isArray(rows)) return null
  const nu = Date.now()
  let laatste = null
  for (const x of rows) {
    const v = Number(x?.Kp ?? x?.kp)
    const t = Date.parse(`${x?.time_tag}Z`)
    if (Number.isFinite(v) && t <= nu) laatste = v
  }
  return laatste
}

/** Lanceringen met een echte dag, vandaag. */
async function lanceringenVandaag() {
  const r = await fetch(
    'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?format=json&limit=15'
    + '&mode=list&hide_recent_previous=true',
  )
  if (!r.ok) return []
  const d = await r.json()
  const vandaag = new Date().toISOString().slice(0, 10)
  return (d.results || [])
    .filter(l => l.net_precision?.name && /minute|hour|day/i.test(l.net_precision.name))
    .filter(l => (l.net || '').slice(0, 10) === vandaag)
    .map(l => ({ naam: l.mission?.name || l.name || 'Lancering', net: l.net }))
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    // ── CORS preflight ────────────────────────────────────────────────────
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin':  getAllowedOrigin(request),
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age':       '86400',
        },
      })
    }

    // ── GET /image-search?q=...&page=1&hash=12345&exclude=url1,url2 ──────
    if (request.method === 'GET' && url.pathname === '/image-search') {
      const q       = url.searchParams.get('q')    || 'space astronomy'
      const page    = Math.max(1, parseInt(url.searchParams.get('page') || '1'))
      const hash    = Math.abs(parseInt(url.searchParams.get('hash') || '0'))
      // Excluded URLs passed by client to prevent duplicate images across articles
      const exclude = new Set((url.searchParams.get('exclude') || '').split(',').filter(Boolean))

      // 1. NASA Images API (primary — most relevant for space/astronomy content)
      try {
        const res = await fetch(
          `https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=image&page_size=20&page=${page}`,
        )
        if (res.ok) {
          const data   = await res.json()
          const items  = data?.collection?.items || []
          const qTerms = q.toLowerCase().split(/\s+/).filter(t => t.length > 3)
          const start  = hash % (items.length || 1)
          for (let pass = 0; pass < 2; pass++) {
            for (let i = 0; i < items.length; i++) {
              const item = items[(start + i) % items.length]
              const href = item?.links?.[0]?.href ?? ''
              if (!href || !/\.(jpg|jpeg|png|webp)/i.test(href)) continue
              // Skip excluded URLs
              if (exclude.has(href)) continue
              if (pass === 0 && qTerms.length > 0) {
                const meta = [
                  item?.data?.[0]?.title ?? '',
                  item?.data?.[0]?.description ?? '',
                  (item?.data?.[0]?.keywords ?? []).join(' '),
                ].join(' ').toLowerCase()
                const matchCount = qTerms.filter(t => meta.includes(t)).length
                const threshold  = qTerms.length <= 2 ? 1 : 2
                if (matchCount < threshold) continue
              }
              const photographer = item?.data?.[0]?.photographer ?? ''
              const center       = item?.data?.[0]?.center ?? 'NASA'
              return cors(request, JSON.stringify({
                url:    href,
                credit: photographer ? `${photographer} / ${center}` : center,
                source: 'nasa',
              }))
            }
          }
        }
      } catch { /* fall through */ }

      // 2. Pexels (fallback — broader stock photo library)
      const pexelsKey = env.PEXELS_API_KEY
      if (pexelsKey) {
        try {
          const res = await fetch(
            `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=20&page=${page}&orientation=landscape`,
            { headers: { Authorization: pexelsKey } },
          )
          if (res.ok) {
            const data    = await res.json()
            const photos  = data?.photos || []
            if (photos.length > 0) {
              const qTerms = q.toLowerCase().split(/\s+/).filter(t => t.length > 3)
              const start  = hash % photos.length
              for (let pass = 0; pass < 2; pass++) {
                for (let i = 0; i < photos.length; i++) {
                  const photo = photos[(start + i) % photos.length]
                  const imgUrl = photo?.src?.large2x || photo?.src?.large
                  if (!imgUrl) continue
                  if (exclude.has(imgUrl)) continue
                  if (pass === 0 && qTerms.length > 0) {
                    const alt = (photo.alt || '').toLowerCase()
                    if (!qTerms.some(t => alt.includes(t))) continue
                  }
                  return cors(request, JSON.stringify({
                    url:    imgUrl,
                    credit: `${photo.photographer} / Pexels`,
                    source: 'pexels',
                  }))
                }
              }
            }
          }
        } catch { /* fall through */ }
      }

      return cors(request, JSON.stringify({ url: null, credit: null }))
    }

    // ── GET /apod ─────────────────────────────────────────────────────────
    // APOD uit science.nasa.gov (zie apod.mjs: api.nasa.gov geeft sinds de
    // verhuizing het NASA-logo terug). Zelfde JSON-vorm als vroeger.
    //
    // Cache per dag (oostkusttijd, zoals NASA dateert). Alleen een APOD van
    // vandaag gaat 24 uur de cache in; staat de feed nog op gisteren, of is
    // het beeld afgekeurd (media_type 'none'), dan 1 uur, zodat de nieuwe of
    // goede versie dezelfde dag nog doorkomt. Een fout wordt nooit gecachet.
    if (request.method === 'GET' && url.pathname === '/apod') {
      const vandaag  = apodDatum(Date.now())
      const cacheKey = new Request(`https://nasa-apod-cache/apod-v3?date=${vandaag}`)
      const cache    = caches.default

      const cached = await cache.match(cacheKey)
      if (cached) return cors(request, await cached.text())

      const kop = { 'User-Agent': 'Mozilla/5.0 (compatible; NightGazerBot/1.0; +https://nightgazer.space)' }
      let apod
      try {
        const feed = await fetch(APOD_FEED, { headers: { ...kop, Accept: 'application/rss+xml, application/xml, text/xml' } })
        if (!feed.ok) throw new Error(`feed ${feed.status}`)
        const item = parseFeed(await feed.text())[0]
        if (!item) throw new Error('feed zonder items')

        let html = ''
        if (item.link && /^https:\/\/science\.nasa\.gov\//.test(item.link)) {
          const art = await fetch(item.link, { headers: { ...kop, Accept: 'text/html' } })
          if (art.ok) html = await art.text()
        }
        apod = bouwApod(item, html)
      } catch (e) {
        return cors(request, JSON.stringify({ error: `APOD niet beschikbaar: ${e.message}` }), 502)
      }

      const ttl = apod.date === vandaag && apod.media_type === 'image' ? 86400 : 3600
      const body = JSON.stringify(apod)
      await cache.put(cacheKey, new Response(body, {
        headers: { 'Cache-Control': `public, max-age=${ttl}`, 'Content-Type': 'application/json' },
      }))
      return cors(request, body)
    }

    // ── GET /weather?lat=52.37&lon=4.90 ──────────────────────────────────
    // Proxies Open-Meteo and caches the result for 30 minutes via CF Cache API
    // so individual browser visits don't each hit Open-Meteo directly.
    if (request.method === 'GET' && url.pathname === '/weather') {
      const lat    = url.searchParams.get('lat')    ?? '52.3676'
      const lon    = url.searchParams.get('lon')    ?? '4.9041'
      const days   = url.searchParams.get('days')   ?? '1'
      const fields = url.searchParams.get('fields') ?? 'cloud_cover,temperature_2m,relative_humidity_2m,wind_speed_10m'

      const cacheKey = new Request(`https://open-meteo-cache/weather?lat=${lat}&lon=${lon}&days=${days}&fields=${fields}`)
      const cache    = caches.default

      const cached = await cache.match(cacheKey)
      if (cached) {
        const data = await cached.json()
        return cors(request, JSON.stringify(data))
      }

      const upstream = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=${fields}&forecast_days=${days}&timezone=auto`
      )
      if (!upstream.ok) {
        return cors(request, JSON.stringify({ error: 'upstream failed' }), 502)
      }
      const data = await upstream.json()

      // Store in CF cache for 30 minutes
      await cache.put(cacheKey, new Response(JSON.stringify(data), {
        headers: { 'Cache-Control': 'public, max-age=1800', 'Content-Type': 'application/json' },
      }))

      return cors(request, JSON.stringify(data))
    }

    // ── GET /image-proxy?url=...&w=900&q=82 ─────────────────────────────
    // Fetches an image server-side and re-serves it with proper CORS headers,
    // bypassing browser ORB restrictions on ESA/NASA cross-origin images.
    // When ?w= is provided, routes through images.weserv.nl for resize + WebP conversion.
    if (request.method === 'GET' && url.pathname === '/image-proxy') {
      const imageUrl = url.searchParams.get('url')
      if (!imageUrl) return cors(request, JSON.stringify({ error: 'No URL' }), 400)

      // Only allow http(s) URLs
      if (!/^https?:\/\//i.test(imageUrl)) {
        return cors(request, JSON.stringify({ error: 'Invalid URL' }), 400)
      }

      // Alleen hosts die de site echt gebruikt (beeldhosts.mjs); de rest 403.
      // Vóór de cache, zodat ook een eerder gecachet antwoord niet meer komt.
      if (!magBeeld(imageUrl)) {
        return cors(request, JSON.stringify({ error: 'Host niet toegestaan' }), 403)
      }

      // Normalize URL: re-encode any non-ASCII / bare special characters
      let safeUrl = imageUrl
      try { safeUrl = new URL(imageUrl).href } catch { /* use as-is */ }

      const w = url.searchParams.get('w')           // target width in px (optional)
      const q = url.searchParams.get('q') || '82'   // quality (default 82)

      // Check Cloudflare edge cache first — avoids upstream fetch on cache hit
      const cache    = caches.default
      const cacheKey = new Request(request.url)
      const cached   = await cache.match(cacheKey)
      if (cached) return cached

      const directHeaders = {
        'User-Agent': 'Mozilla/5.0 (compatible; NightGazerBot/1.0)',
        'Accept':     'image/webp,image/jpeg,image/png,image/*',
        'Referer':    new URL(safeUrl).origin + '/',
      }

      try {
        let upstream = null

        // Try weserv.nl for resize + WebP when width is requested
        if (w) {
          try {
            const weservUrl = `https://images.weserv.nl/?url=${encodeURIComponent(safeUrl)}&w=${w}&output=webp&q=${q}&we`
            const r = await fetch(weservUrl, {
              headers: { 'User-Agent': 'Mozilla/5.0 (compatible; NightGazerBot/1.0)', 'Accept': 'image/*' },
              redirect: 'follow',
            })
            if (r.ok) upstream = r
            // else fall through to direct fetch below
          } catch { /* weserv unavailable — fall through */ }
        }

        // Direct fetch (primary when no w=, or fallback when weserv fails).
        // Redirects volgen we zelf, met dezelfde hostcheck per stap: anders
        // kan een toegestane host doorsturen naar een willekeurige andere.
        if (!upstream) {
          let doel = safeUrl
          for (let stap = 0; stap < 5; stap++) {
            const r = await fetch(doel, { headers: directHeaders, redirect: 'manual' })
            const loc = r.status >= 300 && r.status < 400 ? r.headers.get('Location') : null
            if (!loc) { upstream = r; break }
            doel = new URL(loc, doel).href
            if (!magBeeld(doel)) {
              return cors(request, JSON.stringify({ error: 'Redirect naar een host die niet is toegestaan' }), 403)
            }
          }
          if (!upstream) return cors(request, JSON.stringify({ error: 'Te veel redirects' }), 502)
        }

        if (!upstream.ok) {
          return cors(request, JSON.stringify({ error: `Upstream ${upstream.status}` }), 502)
        }

        const ct = upstream.headers.get('Content-Type') || ''
        if (!ct.startsWith('image/')) {
          return cors(request, JSON.stringify({ error: 'Not an image' }), 415)
        }

        const imgHeaders = {
          'Content-Type':                 ct,
          'Cache-Control':                'public, max-age=86400, stale-while-revalidate=604800',
          'Access-Control-Allow-Origin':  '*',
          'Cross-Origin-Resource-Policy': 'cross-origin',
          'Vary':                         'Accept',
        }

        // Buffer body so we can both cache and return the same bytes
        const buffer   = await upstream.arrayBuffer()
        const response = new Response(buffer, { status: 200, headers: imgHeaders })

        // Store in edge cache — subsequent requests from same PoP skip the upstream fetch
        await cache.put(cacheKey, response.clone())

        return response
      } catch (e) {
        return cors(request, JSON.stringify({ error: 'Upstream fetch failed' }), 502)
      }
    }

    // ── GET /space-weather → NOAA KP-index (ruimteweer / aurora) ────────────
    // Proxiet NOAA SWPC realtime planetary K-index. Gecached 30 min.
    // KP ≥ 5 = aurora mogelijk zichtbaar vanuit Nederland.
    if (request.method === 'GET' && url.pathname === '/space-weather') {
      const cacheKey = new Request('https://noaa-kp-cache/kp-index')
      const cache    = caches.default

      const cached = await cache.match(cacheKey)
      if (cached) {
        const data = await cached.json()
        return cors(request, JSON.stringify(data))
      }

      try {
        const res = await fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', {
          headers: { 'User-Agent': 'NightGazer/1.0 (nightgazer.space)' },
        })
        if (!res.ok) return cors(request, JSON.stringify({ error: `NOAA ${res.status}` }), 502)

        const raw = await res.json()
        // raw = [[time_tag, kp, observed, noaa_scale], ...]
        // NOAA levert sinds kort objecten in plaats van arrays:
        //   nu:  [{ time_tag, Kp, a_running, station_count }, ...]
        //   was: [[time_tag, kp, observed, scale], ...] met een kopregel
        // De oude parser las rij[1] en dat bestaat niet meer, dus kp werd
        // NaN en kwam als null bij de client aan. Beide vormen worden nu
        // gelezen, zodat een terugdraai aan hun kant ons niet opnieuw breekt.
        const rows = Array.isArray(raw) ? raw : []
        const parsed = rows
          .map(r => {
            if (r && typeof r === 'object' && !Array.isArray(r)) {
              const v = r.Kp ?? r.kp ?? r.kp_index
              return { time: r.time_tag, kp: v === null || v === undefined ? NaN : parseFloat(v) }
            }
            if (Array.isArray(r)) return { time: r[0], kp: parseFloat(r[1]) }
            return { time: null, kp: NaN }
          })
          .filter(e => Number.isFinite(e.kp))

        // Laatste 8 metingen = 24 uur bij 3-uurs intervallen
        const entries = parsed.slice(-8)
        const latest  = entries[entries.length - 1]
        const kp      = latest ? latest.kp : null
        const data    = {
          kp,
          kpText:  kp === null ? 'Onbekend'
                 : kp >= 8 ? 'Extreem' : kp >= 6 ? 'Sterk' : kp >= 5 ? 'Matig' : kp >= 3 ? 'Laag' : 'Rustig',
          aurora:  kp !== null && kp >= 5,
          entries,
          updated: new Date().toISOString(),
        }

        const response = new Response(JSON.stringify(data), {
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=1800' },
        })
        await cache.put(cacheKey, response.clone())
        return cors(request, JSON.stringify(data))
      } catch (e) {
        return cors(request, JSON.stringify({ error: 'NOAA niet bereikbaar' }), 502)
      }
    }

    // ── GET /launches → Aankomende lanceringen (7 dagen, via Launch Library 2) ──
    // Cachet 1 uur in CF Cache API — LL2 free tier is max 15 req/uur.
    if (request.method === 'GET' && url.pathname === '/launches') {
      const cacheKey = new Request('https://ll2-launches-cache/launches-7d')
      const cache    = caches.default

      const cached = await cache.match(cacheKey)
      if (cached) {
        const data = await cached.json()
        return cors(request, JSON.stringify(data))
      }

      // Kleine lookup map: LL2 naam-prefix → missie-id op nightgazer.space
      const MISSION_ID_MAP = {
        'starship':       'starship',
        'artemis':        'artemis',
        'perseverance':   'perseverance',
        'james webb':     'jwst',
        'webb':           'jwst',
        'smile':          'smile',
        'juice':          'juice',
        'curiosity':      'curiosity',
        'voyager':        'voyager1',
        'europa clipper': 'europa-clipper',
      }

      function resolveMissionId(name) {
        const lower = (name || '').toLowerCase()
        for (const [key, id] of Object.entries(MISSION_ID_MAP)) {
          if (lower.includes(key)) return id
        }
        return null
      }

      try {
        const now    = new Date().toISOString()
        const plus7  = new Date(Date.now() + 7 * 86400 * 1000).toISOString()
        const ll2Res = await fetch(
          `https://ll.thespacedevs.com/2.3.0/launches/upcoming/?format=json&limit=10` +
          `&window_start__gte=${now}&window_start__lte=${plus7}&ordering=window_start`,
          { headers: { 'User-Agent': 'NightGazer/1.0 (nightgazer.space)' } }
        )

        if (!ll2Res.ok) {
          return cors(request, JSON.stringify({ error: `LL2 ${ll2Res.status}` }), 502)
        }

        const ll2Data = await ll2Res.json()
        const launches = (ll2Data.results || []).map(l => ({
          id:          l.id,
          name:        l.mission?.name || l.name || '',
          agency:      l.launch_service_provider?.name || '',
          vehicle:     l.rocket?.configuration?.name || '',
          pad:         l.pad?.name || '',
          windowStart: l.window_start,
          windowEnd:   l.window_end,
          status:      l.status?.name || 'Onbekend',
          missionId:   resolveMissionId(l.mission?.name || l.name || ''),
        }))

        const response = new Response(JSON.stringify(launches), {
          headers: {
            'Content-Type':  'application/json',
            'Cache-Control': 'public, max-age=3600',
          },
        })
        await cache.put(cacheKey, response.clone())
        return cors(request, JSON.stringify(launches))
      } catch (e) {
        return cors(request, JSON.stringify({ error: 'LL2 niet bereikbaar' }), 502)
      }
    }


    // ── Teller: paginaweergave of gebeurtenis (cf-worker/teller.mjs) ─────
    // De site stuurt dit met navigator.sendBeacon als text/plain, zodat er
    // geen CORS-preflight nodig is. Antwoord is altijd 204: een meting mag
    // nooit een foutmelding in de console van een bezoeker opleveren.
    if (request.method === 'POST' && url.pathname === '/tel') {
      if (env.TEL) {
        try {
          const body = JSON.parse((await request.text()).slice(0, 2000))
          const punt = maakDatapunt(body, {
            ua: request.headers.get('User-Agent') || '',
            land: request.cf?.country || '',
            origin: request.headers.get('Origin') || '',
          })
          if (punt) env.TEL.writeDataPoint(punt)
        } catch { /* kapotte meting: negeren */ }
      }
      return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': getAllowedOrigin(request) } })
    }

    // ── Breaking nieuws: logboek van de nieuwswachter (cf-worker/breaking.mjs)
    // GET: openbaar, de LXC leest hier welk groot nieuws er is.
    // POST { url, titel, bron }: handmatig groot nieuws melden, met secret
    // BREAKING_TOKEN als Bearer. Slaat score, Claude en de weeklimiet over.
    if (url.pathname === '/breaking' && (request.method === 'GET' || request.method === 'POST')) {
      if (!env.SUBS) return cors(request, JSON.stringify({ error: 'geen opslag' }), 503)
      if (request.method === 'GET') {
        const log = (await env.SUBS.get(BREAKING_LOG, 'json')) || []
        return cors(request, JSON.stringify({ items: log }), 200, { 'Cache-Control': 'no-store' })
      }
      const auth = request.headers.get('Authorization') || ''
      if (!env.BREAKING_TOKEN || auth !== `Bearer ${env.BREAKING_TOKEN}`) {
        return cors(request, JSON.stringify({ error: 'niet toegestaan' }), 401)
      }
      let body = {}
      try { body = await request.json() } catch {}
      const link = typeof body.url === 'string' ? body.url.trim() : ''
      if (!/^https:\/\/([a-z0-9-]+\.)*(nasa\.gov|esa\.int)\//i.test(link)) {
        return cors(request, JSON.stringify({ error: 'alleen een https-link van nasa.gov of esa.int' }), 400)
      }
      const titel = typeof body.titel === 'string' && body.titel.trim() ? body.titel.trim().slice(0, 200) : link
      const bron = /esa\.int/i.test(link) ? 'ESA' : /jpl\.nasa\.gov/i.test(link) ? 'JPL' : 'NASA'
      const rec = await startBreaking(env, { titel, link, bron }, { handmatig: true }, startWorkflow)
      return cors(request, JSON.stringify(rec))
    }

    // ── Teller: cijfers per dag ──────────────────────────────────────────
    // Alleen totalen, geen losse metingen. Vijf minuten gecachet, zodat
    // herhaald opvragen het SQL-budget van Analytics Engine niet opmaakt.
    // Nodig: secret CF_ANALYTICS_TOKEN (Account Analytics: Read).
    if (request.method === 'GET' && url.pathname === '/tel/stats') {
      if (!env.CF_ANALYTICS_TOKEN || !env.CF_ACCOUNT_ID) {
        return cors(request, JSON.stringify({ error: 'teller-cijfers nog niet ingericht' }), 503)
      }
      const dagen = parseInt(url.searchParams.get('dagen') || '30')
      const cache = caches.default
      const cacheKey = new Request(`https://cache.nightgazer/tel-stats-${dagen}`)
      const hit = await cache.match(cacheKey)
      if (hit) return cors(request, await hit.text())
      const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/analytics_engine/sql`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.CF_ANALYTICS_TOKEN}` },
        body: statsSql(dagen),
      })
      if (!res.ok) {
        const uitleg = (await res.text()).slice(0, 300)
        /* Nog geen enkel datapunt: dan bestaat de tabel nog niet. Dat is
           gewoon nul, geen fout. */
        if (/unknown table|does not exist|not found/i.test(uitleg)) {
          return cors(request, JSON.stringify({ dataset: TEL_DATASET, dagen: [], leeg: true }))
        }
        return cors(request, JSON.stringify({ error: `analytics engine ${res.status}`, uitleg }), 502)
      }
      const d = await res.json()
      const tekst = JSON.stringify({ dataset: TEL_DATASET, dagen: d.data || [] })
      await cache.put(cacheKey, new Response(tekst, { headers: { 'Cache-Control': 'public, max-age=300' } }))
      return cors(request, tekst)
    }

    // ── Tel de Geminiden (cf-worker/geminiden.mjs) ───────────────────────
    // POST bewaart één telling als KV-sleutel met metadata; GET telt ze op.
    // De uitslag is twee minuten gecachet, zodat KV-list binnen het gratis
    // dagbudget blijft, ook als de pagina die nacht vaak ververst.
    if (request.method === 'POST' && url.pathname === '/geminiden') {
      if (!env.SUBS) return cors(request, JSON.stringify({ fout: 'Telling nog niet ingericht.' }), 503)
      // Hooguit een paar tellingen per IP-adres per minuut (binding GEM_LIMIT):
      // zo kan niemand de uitslag volspammen of het KV-schrijfbudget opmaken,
      // waar de pushmeldingen ook van leven.
      if (env.GEM_LIMIT) {
        const ip = request.headers.get('CF-Connecting-IP') || 'onbekend'
        const { success } = await env.GEM_LIMIT.limit({ key: ip })
        if (!success) return cors(request, JSON.stringify({ fout: 'Je telling is al binnen. Probeer het over een minuut opnieuw.' }), 429)
      }
      let body = null
      try { body = JSON.parse((await request.text()).slice(0, 1000)) } catch { /* lege telling */ }
      const { meta, fout } = keurTelling(body)
      if (fout) return cors(request, JSON.stringify({ fout }), 400)
      await env.SUBS.put(telSleutel(), '1', { metadata: meta, expirationTtl: 60 * 60 * 24 * 120 })
      await caches.default.delete(new Request('https://cache.nightgazer/geminiden'))
      return cors(request, JSON.stringify({ ok: true }))
    }

    if (request.method === 'GET' && url.pathname === '/geminiden') {
      if (!env.SUBS) return cors(request, JSON.stringify(uitslag([])))
      const cache = caches.default
      const cacheKey = new Request('https://cache.nightgazer/geminiden')
      const hit = await cache.match(cacheKey)
      if (hit) return cors(request, await hit.text())
      const lijst = []
      let cursor
      do {
        const l = await env.SUBS.list({ prefix: GEM_PREFIX, cursor })
        for (const k of l.keys) lijst.push(k.metadata)
        cursor = l.list_complete ? undefined : l.cursor
      } while (cursor)
      const tekst = JSON.stringify(uitslag(lijst))
      await cache.put(cacheKey, new Response(tekst, { headers: { 'Cache-Control': 'public, max-age=120' } }))
      return cors(request, tekst)
    }

    // ── Push: hoeveel abonnees? ──────────────────────────────────────────
    // Alleen het aantal. Tien minuten gecachet: KV-list is op het gratis
    // plan beperkt tot duizend per dag.
    if (request.method === 'GET' && url.pathname === '/push/stats') {
      if (!env.SUBS) return cors(request, JSON.stringify({ abonnees: 0, actief: false }))
      const cache = caches.default
      const cacheKey = new Request('https://cache.nightgazer/push-stats')
      const hit = await cache.match(cacheKey)
      if (hit) return cors(request, await hit.text())
      let aantal = 0, cursor
      do {
        const l = await env.SUBS.list({ prefix: 'sub:', cursor })
        aantal += l.keys.length
        cursor = l.list_complete ? undefined : l.cursor
      } while (cursor)
      const tekst = JSON.stringify({ abonnees: aantal, actief: true })
      await cache.put(cacheKey, new Response(tekst, { headers: { 'Cache-Control': 'public, max-age=600' } }))
      return cors(request, tekst)
    }

    // ── Push: sleutel opvragen ───────────────────────────────────────────
    if (request.method === 'GET' && url.pathname === '/push/key') {
      return cors(request, JSON.stringify({
        publicKey: env.VAPID_PUBLIC_KEY || null,
        actief: Boolean(env.SUBS && env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY),
      }))
    }

    // ── Push: aanmelden ──────────────────────────────────────────────────
    if (request.method === 'POST' && url.pathname === '/push/subscribe') {
      if (!env.SUBS) return cors(request, JSON.stringify({ error: 'push nog niet ingericht' }), 503)
      let body
      try { body = await request.json() } catch { return cors(request, JSON.stringify({ error: 'geen json' }), 400) }
      const endpoint = body?.subscription?.endpoint
      if (typeof endpoint !== 'string' || endpoint.length > 1000 || !PUSHDIENSTEN.test(endpoint)) {
        return cors(request, JSON.stringify({ error: 'geen adres van een bekende pushdienst' }), 400)
      }
      const id = await sha256hex(endpoint)
      /* Een vervangen abonnement laat anders een dode sleutel achter. */
      if (body.vervangt) await env.SUBS.delete(`sub:${body.vervangt}`)
      const bestaand = await env.SUBS.get(`sub:${id}`, 'json')
      await env.SUBS.put(`sub:${id}`, JSON.stringify({
        endpoint,
        /* De pushsubscriptionchange in de service worker stuurt geen voorkeur
           mee: dan de bestaande houden. */
        voorkeur: body.voorkeur ? leesVoorkeur(body.voorkeur) : (bestaand?.voorkeur || leesVoorkeur({})),
        wekkers: Array.isArray(body.wekkers) ? body.wekkers.slice(0, 40) : (bestaand?.wekkers || []),
        laatst: bestaand?.laatst || {},
        bericht: bestaand?.bericht || null,
        bijgewerkt: Date.now(),
      }))
      return cors(request, JSON.stringify({ ok: true, id }))
    }

    // ── Push: afmelden ───────────────────────────────────────────────────
    if (request.method === 'POST' && url.pathname === '/push/unsubscribe') {
      if (!env.SUBS) return cors(request, JSON.stringify({ ok: true }))
      let body
      try { body = await request.json() } catch { return cors(request, JSON.stringify({ error: 'geen json' }), 400) }
      if (typeof body?.endpoint === 'string') await env.SUBS.delete(`sub:${await sha256hex(body.endpoint)}`)
      return cors(request, JSON.stringify({ ok: true }))
    }

    // ── Push: een proefmelding naar dit ene toestel ──────────────────────
    // Zoals in Crixium Control: na het aanzetten zie je meteen hoe hij eruitziet.
    // Hooguit één per minuut per toestel.
    if (request.method === 'POST' && url.pathname === '/push/proef') {
      if (!env.SUBS || !env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return cors(request, JSON.stringify({ error: 'push nog niet ingericht' }), 503)
      let body
      try { body = await request.json() } catch { return cors(request, JSON.stringify({ error: 'geen json' }), 400) }
      if (typeof body?.endpoint !== 'string') return cors(request, JSON.stringify({ error: 'geen toestel' }), 400)
      const sleutel = `sub:${await sha256hex(body.endpoint)}`
      const rec = await env.SUBS.get(sleutel, 'json')
      if (!rec) return cors(request, JSON.stringify({ error: 'Dit toestel staat niet aan voor meldingen.' }), 404)
      rec.laatst = rec.laatst || {}
      if (Date.now() - (rec.laatst.proef || 0) < 60000) return cors(request, JSON.stringify({ error: 'Even wachten, er is net een proef verstuurd.' }), 429)
      const p = rec.voorkeur?.plaats || ''
      rec.bericht = {
        title: p ? `Vanavond helder boven ${p}` : 'Vanavond wordt het helder',
        body: 'Dit is een proef. Zo ziet je seintje eruit als de kans op een heldere hemel boven je drempel komt.',
        url: '/vannacht/?van=proef', tag: 'proef', image: '/meldingen/heldere-avond.jpg',
      }
      rec.laatst.proef = Date.now()
      await env.SUBS.put(sleutel, JSON.stringify(rec))
      const uitkomst = await stuurPush(rec, env, 300).catch(e => `fout ${e?.message || e}`)
      if (uitkomst === 'weg') {
        await env.SUBS.delete(sleutel)
        return cors(request, JSON.stringify({ error: 'Dit toestel is niet meer bereikbaar; zet meldingen opnieuw aan.' }), 410)
      }
      if (uitkomst !== 'ok') return cors(request, JSON.stringify({ error: `De pushdienst weigerde de melding (${uitkomst}).` }), 502)
      return cors(request, JSON.stringify({ ok: true }))
    }

    // ── Hemel nu: wat de weerstations van Buienradar meten ───────────────
    // Voor als de browser Buienradar niet rechtstreeks mag lezen. Tien
    // minuten bewaard: de stations meten elke tien minuten.
    if (request.method === 'GET' && url.pathname === '/hemel/nu') {
      const cache = caches.default
      const sleutel = new Request('https://cache.nightgazer/hemel-nu')
      const bewaard = await cache.match(sleutel)
      if (bewaard) return cors(request, await bewaard.text(), 200, { 'Cache-Control': 'public, max-age=300' })
      const r = await fetch(BUIENRADAR_URL, { headers: { Accept: 'application/json' } }).catch(() => null)
      if (!r?.ok) return cors(request, JSON.stringify({ error: 'buienradar onbereikbaar' }), 502)
      const d = await r.json().catch(() => null)
      /* Alleen de stations, niet de hele feed met verwachtingen en teksten. */
      const st = (d?.actual?.stationmeasurements || []).map(x => ({
        stationname: x.stationname, lat: x.lat, lon: x.lon, weatherdescription: x.weatherdescription,
        timestamp: x.timestamp, visibility: x.visibility,
      }))
      const tekst = JSON.stringify({ actual: { stationmeasurements: st } })
      await cache.put(sleutel, new Response(tekst, { headers: { 'Cache-Control': 'max-age=600' } }))
      return cors(request, tekst, 200, { 'Cache-Control': 'public, max-age=300' })
    }

    // ── Push: de tekst bij de zojuist verstuurde melding ─────────────────
    // De id is de SHA-256 van het endpoint. Dat endpoint is zelf een lange
    // willekeurige URL, dus de hash is in de praktijk een geheim — niemand
    // kan andermans melding opvragen zonder die URL al te hebben.
    if (request.method === 'GET' && url.pathname === '/push/message') {
      if (!env.SUBS) return cors(request, JSON.stringify({}), 404)
      const id = (url.searchParams.get('id') || '').toLowerCase()
      if (!/^[0-9a-f]{64}$/.test(id)) return cors(request, JSON.stringify({}), 400)
      const rec = await env.SUBS.get(`sub:${id}`, 'json')
      if (!rec?.bericht) return cors(request, JSON.stringify({}), 404)
      const bericht = rec.bericht
      rec.bericht = null
      await env.SUBS.put(`sub:${id}`, JSON.stringify(rec))
      return cors(request, JSON.stringify(bericht))
    }

    // ── POST / → Claude, alleen voor de leesniveaus en de kantlijn ──────────
    // De browser stuurt een taak en een tekst (cf-worker/claude.mjs); model,
    // prompt en maximum kiest de worker. Alleen vanaf de site zelf, en per
    // IP-adres begrensd als de binding CLAUDE_LIMIT er is (wrangler.toml).
    if (request.method === 'POST' && url.pathname === '/') {
      const origin = request.headers.get('Origin') || ''
      if (!ALLOWED_ORIGINS.includes(origin)) {
        return cors(request, JSON.stringify({ error: 'Niet toegestaan' }), 403)
      }
      if (env.CLAUDE_LIMIT) {
        const ip = request.headers.get('CF-Connecting-IP') || 'onbekend'
        const { success } = await env.CLAUDE_LIMIT.limit({ key: ip })
        if (!success) return cors(request, JSON.stringify({ error: 'Even te veel verzoeken' }), 429)
      }
      let body = null
      try { body = JSON.parse((await request.text()).slice(0, MAX_TEKST + 500)) } catch { /* geen JSON */ }
      const { verzoek, fout } = bouwVerzoek(body)
      if (fout) return cors(request, JSON.stringify({ error: fout }), 400)
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type':      'application/json',
          'x-api-key':         env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(verzoek),
      })
      if (!response.ok) return cors(request, JSON.stringify({ error: `claude ${response.status}` }), 502)
      return cors(request, JSON.stringify(snoeiAntwoord(await response.json())))
    }

    return cors(request, JSON.stringify({ error: 'Not found' }), 404)
  },

  // ── Cron: wie moet er een melding krijgen? ──────────────────────────────
  async scheduled(event, env, ctx) {
    // 07:17 en 07:43 UTC: de GitHub-workflows starten (cf-worker/workflows.mjs).
    // Die crons zijn alleen daarvoor; de pushmeldingen lopen op */15.
    const workflow = WORKFLOW_CRONS[event.cron]
    if (workflow) {
      ctx.waitUntil(startWorkflow(env, workflow))
      return
    }

    // Nieuwswachter: groot nieuws in de feeds → los artikel (cf-worker/breaking.mjs)
    if (env.SUBS) ctx.waitUntil(breakingWacht(env, startWorkflow).catch(e => console.error('breaking:', e)))

    if (!env.SUBS || !env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return

    const nu = Date.now()
    const uurUtc = new Date(nu).getUTCHours()

    /* Kp en lanceringen zijn voor iedereen gelijk: één keer ophalen, niet
       per abonnee. Het weer verschilt per plek en wordt hieronder per
       afgeronde coördinaat gedeeld. */
    let kp = null, launches = []
    try { kp = await huidigeKp() } catch { /* geen Kp: dat sein slaat over */ }

    /* Launch Library knijpt een gedeeld Cloudflare-IP af rond vijftien
       aanvragen per uur, en /launches deelt datzelfde budget met de
       missiepagina. Elk kwartier vragen zou die pagina uithongeren voor een
       melding die maar één keer per dag hoeft. Dus: alleen de eerste tik van
       zeven uur, met acht uur als herkansing als het dan misging. */
    const minUtc = new Date(nu).getUTCMinutes()
    if ((uurUtc === 7 || uurUtc === 8) && minUtc < 15) {
      try { launches = await lanceringenVandaag() } catch { /* geen lijst: sein slaat over */ }
    }
    const weerCache = new Map()

    const lijst = await env.SUBS.list({ prefix: 'sub:' })
    for (const sleutel of lijst.keys) {
      const rec = await env.SUBS.get(sleutel.name, 'json')
      if (!rec?.endpoint) continue
      const v = rec.voorkeur || {}
      const seinen = Array.isArray(v.seinen) ? v.seinen : []
      const laatst = rec.laatst || {}
      let bericht = null

      // 1. ISS — de wekkerlijst die de browser heeft meegestuurd
      if (!bericht && seinen.includes('iss')) {
        const w = (rec.wekkers || [])
          .filter(x => x.soort === 'iss' && x.t > nu && x.t - nu <= 20 * 60000)
          .sort((a, b) => a.t - b.t)[0]
        if (w && (laatst.iss || 0) < w.t - 30 * 60000) {
          bericht = { title: w.titel, body: w.tekst, url: w.url, tag: 'iss' }
          laatst.iss = nu
        }
      }

      // 2. Noorderlicht — hooguit één melding per Kp-blok van drie uur
      if (!bericht && seinen.includes('noorderlicht') && kp !== null) {
        const drempel = Number(v.kpDrempel) || 6
        if (kp >= drempel && nu - (laatst.noorderlicht || 0) > 3 * 3600000) {
          bericht = {
            title: `Poollicht mogelijk — Kp ${kp.toFixed(1)}`,
            body: 'De poollichtovaal zakt tot boven Nederland. Zoek een donkere plek met vrij zicht naar het noorden.',
            url: '/sterrenkijken/', tag: 'aurora',
          }
          laatst.noorderlicht = nu
        }
      }

      // 3. Lancering — 's ochtends, één keer per dag
      if (!bericht && seinen.includes('lancering') && launches.length) {
        if (nu - (laatst.lancering || 0) > 20 * 3600000) {
          const l = launches[0]
          bericht = {
            title: `Vandaag een lancering: ${l.naam}`,
            body: l.net ? `Gepland om ${new Date(l.net).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' })} Nederlandse tijd.` : 'Datum staat vast, tijd nog niet.',
            url: '/missies/', tag: 'launch',
          }
          laatst.lancering = nu
        }
      }

      // 4. Heldere avond — een uur voor zonsondergang, één keer per dag,
      //    alleen boven de drempel (cf-worker/heldere-avond.mjs)
      let gewijzigd = false
      if (!bericht && seinen.includes('helder')) {
        try {
          const h = await heldereAvond(v, laatst, nu, weerCache)
          if (h.klaar) {
            laatst.helderDag = new Date(nu).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })
            laatst.helderKans = h.kans
            gewijzigd = true
          }
          if (h.bericht) { bericht = h.bericht; laatst.helder = nu }
        } catch { /* volgende kwartier opnieuw */ }
      }

      if (!bericht) {
        if (gewijzigd) { rec.laatst = laatst; await env.SUBS.put(sleutel.name, JSON.stringify(rec)) }
        continue
      }

      rec.bericht = bericht
      rec.laatst = laatst
      await env.SUBS.put(sleutel.name, JSON.stringify(rec))
      try {
        const uitkomst = await stuurPush(rec, env, bericht.tag === 'helder' ? 3600 : 900)
        if (uitkomst === 'weg') await env.SUBS.delete(sleutel.name)
      } catch { /* volgende ronde opnieuw */ }
    }
  },
}
