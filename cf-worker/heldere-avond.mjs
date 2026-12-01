// ══════════════════════════════════════════════════════════════════════════
// Heldere avond — de melding een uur voor zonsondergang.
//
// Eén keer per dag, per abonnee: rond een uur voor de zon ondergaat (op zijn
// eigen plek) kijken we naar de drie bronnen. Is de kans op een heldere
// hemel in het beste blok van drie donkere uren minstens zijn drempel
// (standaard 60%), dan krijgt hij een seintje. Anders niets: wie elke
// halfbewolkte avond een melding krijgt, zet hem binnen een week uit.
//
// De rekenregels zijn dezelfde als op de pagina (lib/hemelbronnen.ts), dus
// de melding en /sterrenkijken zeggen nooit iets anders. Wrangler bundelt
// de TypeScript mee.
// ══════════════════════════════════════════════════════════════════════════

import { haalBronnen, nachtKans } from '../lib/hemelbronnen.ts'
import { sunAltitude } from '../lib/sky-chart.ts'

const MIN = 60000
const UUR = 60 * MIN
const TZ = 'Europe/Amsterdam'

export const HELDER_DREMPELS = [50, 60, 70, 80]
export const HELDER_STANDAARD = 60

/** De drempel uit de voorkeur, alleen een van de vaste keuzes. */
export function drempelVan(v) {
  const d = Number(v?.helderDrempel)
  return HELDER_DREMPELS.includes(d) ? d : HELDER_STANDAARD
}

/** De kalenderdag in Nederland, als 2026-12-01. */
export function datumNl(ms) {
  return new Date(ms).toLocaleDateString('sv-SE', { timeZone: TZ })
}

export function tijdNl(ms) {
  return new Date(ms).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit', timeZone: TZ })
}

/** Zonsondergang (−0,833°) op de dag van `ms`, op deze plek. Zoekt van 12:00 tot 23:00 UTC. */
export function zonOnder(lat, lon, ms) {
  const d = new Date(ms)
  const van = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12)
  let vorige = sunAltitude(lat, lon, new Date(van))
  for (let t = van + 5 * MIN; t <= van + 11 * UUR; t += 5 * MIN) {
    const a = sunAltitude(lat, lon, new Date(t))
    if (vorige >= -0.833 && a < -0.833) return t
    vorige = a
  }
  return null
}

/**
 * Valt `nu` in het meldvenster: tussen 75 en 45 minuten voor zonsondergang?
 * Het cron loopt elk kwartier, dus elke plek valt er precies twee keer in;
 * de eerste keer telt, daarna staat de dag als gedaan.
 */
export function inMeldVenster(nu, onder) {
  return onder !== null && nu >= onder - 75 * MIN && nu < onder - 45 * MIN
}

/** De begintijden van de donkere uren (zon onder −6°) van deze avond en nacht. */
export function donkereUren(lat, lon, onder) {
  const uren = []
  const eerste = Math.ceil(onder / UUR) * UUR
  for (let t = eerste; t < onder + 12 * UUR; t += UUR) {
    if (sunAltitude(lat, lon, new Date(t + 30 * MIN)) < -6) uren.push(t)
  }
  return uren
}

/** Hoeveel procent van de maan verlicht is; zelfde som als lib/sky-data.ts. */
export function maanProcent(ms) {
  const NIEUW = Date.parse('2000-01-06T18:14:00Z')
  const SYN = 29.53059 * 86400000
  const fase = ((((ms - NIEUW) % SYN) + SYN) % SYN) / SYN
  return Math.round((1 - Math.abs(fase - 0.5) * 2) * 100)
}

/** De tekst van de melding. Kort genoeg voor een vergrendelscherm. */
export function helderBericht({ kans, van, tot }, onder, v, nu) {
  const plaats = typeof v.plaats === 'string' && v.plaats.trim() ? v.plaats.trim().slice(0, 40) : ''
  const maan = maanProcent(nu)
  const maanZin = maan >= 70 ? ` De maan is fel (${maan}%): mooi voor de maan zelf en de planeten.`
    : maan <= 25 ? ' Bijna geen maan: ook de Melkweg en zwakke sterren.' : ''
  const q = new URLSearchParams({ van: 'melding' })
  if (typeof v.lat === 'number') { q.set('lat', v.lat.toFixed(2)); q.set('lon', v.lon.toFixed(2)) }
  if (plaats) q.set('plaats', plaats)
  return {
    title: plaats ? `Vanavond helder boven ${plaats}` : 'Vanavond wordt het helder',
    body: `${kans}% kans op een heldere hemel, het best van ${tijdNl(van)} tot ${tijdNl(tot)}. `
      + `Zon onder om ${tijdNl(onder)}.${maanZin} Tik voor wat je vanavond ziet.`,
    url: `/vannacht/?${q}`,
    tag: 'helder',
    image: '/meldingen/heldere-avond.jpg',
  }
}

const MET_KOP = { 'User-Agent': 'nightgazer.space/1.0 (+https://nightgazer.space)' }

/**
 * Wat er voor deze abonnee te melden valt. Geeft { klaar, bericht } terug:
 * klaar = de dag is beoordeeld (ook als er niets te melden was), zodat we
 * niet elk kwartier opnieuw de bronnen ophalen.
 *
 * `cache` deelt de bronnen per afgeronde plek (0,1° ≈ 10 km) binnen één ronde.
 */
export async function heldereAvond(v, laatst, nu, cache, haal = fetch) {
  if (typeof v?.lat !== 'number' || typeof v?.lon !== 'number') return { klaar: false, bericht: null }
  const vandaag = datumNl(nu)
  if (laatst.helderDag === vandaag) return { klaar: false, bericht: null }
  const onder = zonOnder(v.lat, v.lon, nu)
  if (!inMeldVenster(nu, onder)) return { klaar: false, bericht: null }

  const sleutel = `${v.lat.toFixed(1)},${v.lon.toFixed(1)}`
  if (!cache.has(sleutel)) {
    cache.set(sleutel, haalBronnen(v.lat, v.lon, { haal, metNoKop: MET_KOP }).catch(() => null))
  }
  const bronnen = await cache.get(sleutel)
  /* Geen enkele bron: niet als beoordeeld markeren, het volgende kwartier
     ligt nog in het venster en mag het opnieuw proberen. */
  if (!bronnen || !Object.keys(bronnen.reeksen).length) return { klaar: false, bericht: null }

  const k = nachtKans(bronnen, donkereUren(v.lat, v.lon, onder))
  if (!k || k.kans < drempelVan(v)) return { klaar: true, bericht: null, kans: k?.kans ?? null }
  return { klaar: true, bericht: helderBericht(k, onder, v, nu), kans: k.kans }
}
