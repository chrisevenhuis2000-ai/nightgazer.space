/* ══════════════════════════════════════════════════════════════════════════
   Hemelbronnen — drie weermodellen naast elkaar, plus wat er nú gemeten wordt.

   Waarom niet één model: één model zit er op een gewone avond net zo vaak
   naast als ernaast. Een melding "het wordt helder" moet je kunnen geloven,
   dus kijken we naar drie onafhankelijke voorspellingen voor dezelfde plek:

     · KNMI Harmonie  — het Nederlandse model, 2 km (via Open-Meteo)
     · DWD ICON       — het Duitse model (via Open-Meteo)
     · MET Norway     — de Noorse weerdienst achter yr.no (eigen API)

   En als controle Buienradar: wat het dichtstbijzijnde KNMI-weerstation op
   dit moment ziet. Als de modellen "dicht" zeggen terwijl het station
   "onbewolkt" meet, zeggen we dat eerlijk in plaats van "onmogelijk".

   De tweede verbetering zit in hoe we bewolking lezen. "Bewolking 100%" van
   een model telt een sluier hoge cirrus net zo zwaar als een dicht pak lage
   wolken. Door cirrus zie je de heldere sterren, de maan en de planeten nog
   prima. Daarom wegen we de lagen: laag telt vol, midden bijna vol, hoog
   maar voor 40%. Dat is het getal waarmee we rekenen ('effectief').

   Alles hier is puur: geen React, geen browser. Zo kan dezelfde code in de
   pagina draaien, in de worker die de meldingen verstuurt, en in de test.
   ══════════════════════════════════════════════════════════════════════════ */

export type BronId = 'knmi' | 'icon' | 'metno'

export const BRONNEN: { id: BronId; naam: string; kort: string; wie: string }[] = [
  { id: 'knmi',  naam: 'KNMI Harmonie', kort: 'KNMI',  wie: 'Nederlands model, 2 km' },
  { id: 'icon',  naam: 'DWD ICON',      kort: 'DWD',   wie: 'Duits model' },
  { id: 'metno', naam: 'MET Norway',    kort: 'yr.no', wie: 'Noorse weerdienst' },
]

const OM_MODEL: Record<Exclude<BronId, 'metno'>, string> = {
  knmi: 'knmi_seamless',
  icon: 'icon_seamless',
}

/** Bewolking van één bron in één uur, alles in procenten. */
export interface Wolken {
  totaal: number
  laag: number | null
  midden: number | null
  hoog: number | null
  /** Gewogen bewolking: wat er echt tussen jou en de sterren hangt. */
  effectief: number
}

/** Uurtijdstip (begin van het uur, ms sinds 1970, UTC) → bewolking. */
export type Reeks = Map<number, Wolken>

export interface Bronnen {
  reeksen: Partial<Record<BronId, Reeks>>
  /** Welke bronnen deze keer niet lukten, met reden. */
  fouten: Partial<Record<BronId, string>>
}

const UUR = 3600e3
const uurVan = (ms: number) => Math.floor(ms / UUR) * UUR
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const pct = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 100) : null

/**
 * De gewogen bewolking. De lagen overlappen willekeurig (de kans dat een
 * stukje hemel vrij is, is het product van de kansen per laag), en een
 * hoge sluier laat 60% van het licht door. Zonder lagen: het totaal.
 */
export function effectief(totaal: number, laag: number | null, midden: number | null, hoog: number | null): number {
  if (laag === null && midden === null && hoog === null) return Math.round(totaal)
  const vrij = (1 - (laag ?? 0) / 100) * (1 - 0.9 * (midden ?? 0) / 100) * (1 - 0.4 * (hoog ?? 0) / 100)
  return Math.round(clamp(100 * (1 - vrij), 0, 100))
}

function wolken(totaal: number | null, laag: number | null, midden: number | null, hoog: number | null): Wolken | null {
  if (totaal === null && laag === null) return null
  const t = totaal ?? Math.max(laag ?? 0, midden ?? 0, hoog ?? 0)
  return { totaal: Math.round(t), laag, midden, hoog, effectief: effectief(t, laag, midden, hoog) }
}

// ── Open-Meteo: KNMI en ICON in één verzoek ──────────────────────────────

/** Eén verzoek voor beide modellen. Unix-tijd, zodat browser en worker hetzelfde lezen. */
export function openMeteoUrl(lat: number, lon: number, dagen = 7): string {
  return `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}`
    + '&hourly=cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high'
    + `&models=${Object.values(OM_MODEL).join(',')}`
    + `&forecast_days=${dagen}&timezone=GMT&timeformat=unixtime`
}

type Rij = (number | null)[] | undefined

/** Open-Meteo zet bij meerdere modellen de modelnaam achter elk veld. */
export function leesOpenMeteo(data: unknown): Partial<Record<BronId, Reeks>> {
  const h = (data as { hourly?: Record<string, Rij> })?.hourly
  const tijden = h?.time as unknown as number[] | undefined
  if (!h || !Array.isArray(tijden)) throw new Error('geen uurdata')
  const uit: Partial<Record<BronId, Reeks>> = {}
  for (const [id, model] of Object.entries(OM_MODEL) as [BronId, string][]) {
    const veld = (v: string): Rij => h[`${v}_${model}`]
    const tot = veld('cloud_cover'), lg = veld('cloud_cover_low'), md = veld('cloud_cover_mid'), hg = veld('cloud_cover_high')
    if (!Array.isArray(tot)) continue
    const reeks: Reeks = new Map()
    tijden.forEach((t, i) => {
      const w = wolken(pct(tot[i]), pct(lg?.[i]), pct(md?.[i]), pct(hg?.[i]))
      if (w) reeks.set(uurVan(t * 1000), w)
    })
    if (reeks.size) uit[id] = reeks
  }
  return uit
}

// ── MET Norway (yr.no) ───────────────────────────────────────────────────

/* MET wil afgeronde coördinaten (beter voor hun cache) en hooguit vier
   decimalen. 'complete' heeft de wolkenlagen, 'compact' niet. */
export function metNoUrl(lat: number, lon: number): string {
  return `https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`
}

export function leesMetNo(data: unknown): Reeks {
  const ts = (data as { properties?: { timeseries?: unknown[] } })?.properties?.timeseries
  if (!Array.isArray(ts)) throw new Error('geen tijdreeks')
  const reeks: Reeks = new Map()
  for (const r of ts as { time?: string; data?: { instant?: { details?: Record<string, number> } } }[]) {
    const t = Date.parse(r?.time ?? '')
    const d = r?.data?.instant?.details
    if (!Number.isFinite(t) || !d) continue
    /* Mist telt als lage bewolking: door mist zie je ook niets. */
    const mist = pct(d.fog_area_fraction) ?? 0
    const laag = pct(d.cloud_area_fraction_low)
    const w = wolken(pct(d.cloud_area_fraction), laag === null ? null : Math.max(laag, mist),
      pct(d.cloud_area_fraction_medium), pct(d.cloud_area_fraction_high))
    if (w) reeks.set(uurVan(t), w)
  }
  /* Na een dag of twee geeft MET alleen elke zes uur een stand. Die vullen we
     niet aan: een gat is eerlijker dan een verzonnen tussenstand. */
  return reeks
}

// ── Ophalen ──────────────────────────────────────────────────────────────

type Haal = (url: string, init?: RequestInit) => Promise<Response>

async function json(haal: Haal, url: string, signal?: AbortSignal): Promise<unknown> {
  const r = await haal(url, { signal, headers: { Accept: 'application/json' } })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}

/**
 * Alle drie tegelijk. Een bron die faalt houdt de andere niet tegen: met
 * twee van de drie is er nog steeds een eerlijk oordeel, en de pagina zegt
 * welke ontbrak.
 */
export async function haalBronnen(lat: number, lon: number, opties: { haal?: Haal; signal?: AbortSignal; metNoKop?: Record<string, string> } = {}): Promise<Bronnen> {
  const haal: Haal = opties.haal ?? ((u, i) => fetch(u, i))
  const [om, met] = await Promise.allSettled([
    json(haal, openMeteoUrl(lat, lon), opties.signal),
    /* MET vraagt een herkenbare User-Agent; de worker stuurt die mee, een
       browser mag hem niet zetten en wordt herkend aan de Origin. */
    haal(metNoUrl(lat, lon), { signal: opties.signal, headers: { Accept: 'application/json', ...(opties.metNoKop ?? {}) } })
      .then(r => r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))),
  ])
  const reeksen: Bronnen['reeksen'] = {}
  const fouten: Bronnen['fouten'] = {}
  const reden = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 80)
  if (om.status === 'fulfilled') {
    try { Object.assign(reeksen, leesOpenMeteo(om.value)) } catch (e) { fouten.knmi = fouten.icon = reden(e) }
  } else fouten.knmi = fouten.icon = reden(om.reason)
  for (const id of ['knmi', 'icon'] as const) if (!reeksen[id] && !fouten[id]) fouten[id] = 'model gaf geen bewolking'
  if (met.status === 'fulfilled') {
    try { reeksen.metno = leesMetNo(met.value) } catch (e) { fouten.metno = reden(e) }
  } else fouten.metno = reden(met.reason)
  return { reeksen, fouten }
}

// ── Samenvoegen ──────────────────────────────────────────────────────────

/**
 * Kans dat het in dit uur helder genoeg is om te kijken, volgens één bron.
 * Tot 20% effectieve bewolking: zeker. Vanaf 75%: niet. Daartussen loopt
 * het geleidelijk af, want bij 40% heb je flinke gaten.
 */
export function kansUitWolk(effectiefPct: number): number {
  return clamp((75 - effectiefPct) / 55, 0, 1)
}

export interface Samen {
  /** Gemiddelde effectieve bewolking van de bronnen die dit uur hebben. */
  wolk: number
  /** Kans op een heldere hemel in dit uur, 0–100. */
  kans: number
  /** Verschil tussen de natste en de droogste bron, in procentpunten. */
  spreiding: number
  per: Partial<Record<BronId, Wolken>>
  aantal: number
}

/** Eén uur, alle bronnen. null als geen enkele bron dit uur kent. */
export function samenUur(b: Bronnen, t: number): Samen | null {
  const per: Samen['per'] = {}
  const ws: number[] = []
  for (const { id } of BRONNEN) {
    const w = b.reeksen[id]?.get(uurVan(t))
    if (w) { per[id] = w; ws.push(w.effectief) }
  }
  if (!ws.length) return null
  const wolk = Math.round(ws.reduce((a, v) => a + v, 0) / ws.length)
  const kans = Math.round(100 * ws.reduce((a, v) => a + kansUitWolk(v), 0) / ws.length)
  return { wolk, kans, spreiding: Math.max(...ws) - Math.min(...ws), per, aantal: ws.length }
}

/** Hoe eens de bronnen het zijn, in woorden. */
export function eensheid(spreiding: number, aantal: number): string {
  if (aantal < 2) return 'één bron'
  if (spreiding <= 20) return 'eens'
  if (spreiding <= 45) return 'verschillen wat'
  return 'oneens'
}

/**
 * De kans op een heldere avond: het beste blok van drie donkere uren.
 * Dezelfde maat als het oordeel op de pagina, zodat de melding en de pagina
 * nooit iets anders zeggen. `uren` zijn de begintijden (ms) van de donkere
 * uren van de nacht, in volgorde.
 */
export function nachtKans(b: Bronnen, uren: number[]): { kans: number; van: number; tot: number } | null {
  const k = uren.map(t => ({ t, s: samenUur(b, t) })).filter(x => x.s) as { t: number; s: Samen }[]
  if (!k.length) return null
  let best = { kans: -1, van: 0, tot: 0 }
  for (let i = 0; i < k.length; i++) {
    const blok = k.slice(i, i + 3)
    const kans = Math.round(blok.reduce((a, x) => a + x.s.kans, 0) / blok.length)
    if (kans > best.kans) best = { kans, van: blok[0].t, tot: blok[blok.length - 1].t + UUR }
  }
  return best
}

// ── Buienradar: wat er nu gemeten wordt ──────────────────────────────────

export const BUIENRADAR_URL = 'https://data.buienradar.nl/2.0/feed/json'

export type NuKlasse = 'helder' | 'deels' | 'bewolkt' | 'mist' | 'neerslag'

export interface NuMeting {
  station: string
  km: number
  beschrijving: string
  klasse: NuKlasse
  /** Wat dat ongeveer is als effectieve bewolking, om mee te wegen. */
  wolk: number
  tijd: string | null
  zicht: number | null
}

/** De weeromschrijving van het station in een klasse. Volgorde telt. */
export function klasseVan(tekst: string): NuKlasse {
  const t = tekst.toLowerCase()
  if (/regen|bui|onweer|sneeuw|hagel|motregen|natte/.test(t)) return 'neerslag'
  if (/mist|nevel/.test(t) && !/opklaring/.test(t)) return 'mist'
  if (/onbewolkt|zonnig|helder|vrijwel wolkenloos|wolkenloos/.test(t)) return 'helder'
  if (/opklaring|licht bewolkt|half bewolkt|hoge bewolking|wisselend|afwisselend|enkele wolken/.test(t)) return 'deels'
  return 'bewolkt'
}

const KLASSE_WOLK: Record<NuKlasse, number> = { helder: 10, deels: 45, bewolkt: 90, mist: 95, neerslag: 100 }

function km(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371, r = Math.PI / 180
  const a = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lon2 - lon1) * r / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

/** Het dichtstbijzijnde station met een omschrijving, binnen `maxKm`. */
export function leesBuienradar(data: unknown, lat: number, lon: number, maxKm = 45): NuMeting | null {
  const st = (data as { actual?: { stationmeasurements?: unknown[] } })?.actual?.stationmeasurements
  if (!Array.isArray(st)) return null
  let best: NuMeting | null = null
  for (const s of st as Record<string, unknown>[]) {
    const la = Number(s.lat), lo = Number(s.lon)
    const tekst = typeof s.weatherdescription === 'string' ? s.weatherdescription.trim() : ''
    if (!Number.isFinite(la) || !Number.isFinite(lo) || !tekst) continue
    const d = km(lat, lon, la, lo)
    if (d > maxKm || (best && d >= best.km)) continue
    const klasse = klasseVan(tekst)
    best = {
      station: String(s.stationname ?? '').replace(/^Meetstation\s+/i, '') || 'weerstation',
      km: Math.round(d),
      beschrijving: tekst,
      klasse,
      wolk: KLASSE_WOLK[klasse],
      tijd: typeof s.timestamp === 'string' ? s.timestamp : null,
      zicht: typeof s.visibility === 'number' ? s.visibility : null,
    }
  }
  return best
}

/**
 * De meting weegt mee in het uur van nu (60%) en het uur erna (30%). Verder
 * niet: een gat in de wolken nu zegt weinig over drie uur later.
 */
export function metMeting(wolk: number, meting: NuMeting | null, urenVanafNu: number): number {
  if (!meting) return wolk
  const g = urenVanafNu <= 0 ? 0.6 : urenVanafNu === 1 ? 0.3 : 0
  return Math.round(wolk * (1 - g) + meting.wolk * g)
}

/** Zeggen de modellen en het station iets anders? Dan zeggen wij dat. */
export function tegenspraak(wolkModellen: number, meting: NuMeting | null): 'helderder' | 'bewolkter' | null {
  if (!meting) return null
  if (wolkModellen >= 60 && (meting.klasse === 'helder' || meting.klasse === 'deels')) return 'helderder'
  if (wolkModellen <= 30 && (meting.klasse === 'bewolkt' || meting.klasse === 'mist' || meting.klasse === 'neerslag')) return 'bewolkter'
  return null
}
