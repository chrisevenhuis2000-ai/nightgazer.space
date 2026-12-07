// scripts/update-asteroiden.mjs
// Haalt dagelijks asteroïdendata op bij NASA/JPL (Solar System Dynamics) en
// schrijft public/data/asteroiden.json voor /leren/asteroiden/.
//
// Bronnen (allemaal gratis, zonder sleutel):
//   - Close Approach Data (CNEOS)  ssd-api.jpl.nasa.gov/cad.api
//   - Small-Body Database          ssd-api.jpl.nasa.gov/sbdb.api   (baan + fysica)
//   - Sentry (inslagrisico)        ssd-api.jpl.nasa.gov/sentry.api
//   - Vuurbollen (CNEOS)           ssd-api.jpl.nasa.gov/fireball.api
//
// De JPL-API's sturen geen CORS-kop mee, dus de browser kan ze niet zelf
// vragen. Daarom draait dit in een GitHub Action en serveert de site een
// statisch bestand. Posities op een willekeurige datum rekent de pagina zelf
// uit met de baanelementen die hier worden meegeschreven.
//
// ASTEROIDEN_UIT  = ander uitvoerpad (voor de test)
// ASTEROIDEN_NU   = vaste "nu"-datum (ISO), voor de test

import fs from 'node:fs'
import path from 'node:path'

const API = 'https://ssd-api.jpl.nasa.gov'
const UIT = process.env.ASTEROIDEN_UIT || path.join(process.cwd(), 'public', 'data', 'asteroiden.json')

/** Bekende rotsen die altijd in de kaart staan (SBDB-zoekterm → korte uitleg). */
export const BEKEND = [
  { sstr: '99942',  uitleg: 'Scheert op 13 april 2029 op zo’n 32.000 km boven het aardoppervlak langs, dichter dan de satellieten voor tv en weer. Dan met het blote oog te zien vanuit Europa, ongeveer zo helder als de sterren van de Kleine Beer.' },
  { sstr: '101955', uitleg: 'NASA’s OSIRIS-REx haalde in 2020 gruis van Bennu en bracht het in 2023 naar de aarde.' },
  { sstr: '65803',  uitleg: 'In 2022 ramde NASA’s DART-sonde maantje Dimorphos. Zijn rondje om Didymos werd 33 minuten korter: de eerste test van planetaire verdediging.' },
  { sstr: '433',    uitleg: 'De eerste ontdekte aardscheerder (1898) en de eerste planetoïde waar een sonde op landde (NEAR Shoemaker, 2001).' },
  { sstr: '162173', uitleg: 'De Japanse sonde Hayabusa2 nam in 2019 monsters van Ryugu, een rots als een tol van losse brokken.' },
  { sstr: '3200',   uitleg: 'De bron van de Geminiden: het stof dat Phaethon achterlaat zie je elk jaar half december als vallende sterren.' },
]

/* ── Pure omzetting (ook bruikbaar met vaste testdata) ─────────────────── */

const num = v => (v === null || v === undefined || v === '' ? null : Number(v))
const rond = (v, n) => (v === null || !Number.isFinite(v) ? null : Number(v.toFixed(n)))

/** "2026-Dec-07 03:34" (TDB) → ISO-string in UTC (TDB ≈ UTC + 69 s; verwaarloosd). */
export function cadDatum(cd) {
  const M = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' }
  const m = /^(\d{4})-(\w{3})-(\d{2}) (\d{2}):(\d{2})/.exec(cd || '')
  if (!m) return null
  return `${m[1]}-${M[m[2]]}-${m[3]}T${m[4]}:${m[5]}:00Z`
}

/** Rijen uit een JPL-antwoord ({fields, data}) naar objecten. */
export function rijen(antwoord) {
  if (!antwoord || !Array.isArray(antwoord.data)) return []
  const f = antwoord.fields
  return antwoord.data.map(r => Object.fromEntries(f.map((k, i) => [k, r[i]])))
}

export function nadering(r) {
  return {
    des:      r.des,
    naam:     (r.fullname || r.des).trim(),
    tijd:     cadDatum(r.cd),
    au:       rond(num(r.dist), 7),
    auMin:    rond(num(r.dist_min), 7),
    auMax:    rond(num(r.dist_max), 7),
    kms:      rond(num(r.v_rel), 2),
    h:        rond(num(r.h), 2),
    diam:     num(r.diameter),            // km, alleen als gemeten
    onzeker:  r.t_sigma_f || null,         // onzekerheid in tijdstip
  }
}

/** SBDB-antwoord → compacte baan + kenmerken. */
export function sbdbObject(s) {
  if (!s || !s.object || !s.orbit) return null
  const el = {}
  for (const e of s.orbit.elements || []) el[e.name] = num(e.value)
  const fys = {}
  for (const p of s.phys_par || []) fys[p.name] = num(p.value)
  return {
    naam:   s.object.fullname?.trim() || s.object.des,
    des:    s.object.des,
    pha:    !!s.object.pha,
    klasse: s.object.orbit_class?.code || null,
    moid:   rond(num(s.orbit.moid), 5),
    baan: {
      a: rond(el.a, 7), e: rond(el.e, 7), i: rond(el.i, 5),
      om: rond(el.om, 5), w: rond(el.w, 5), ma: rond(el.ma, 5),
      ep: num(s.orbit.epoch),
    },
    h:      rond(fys.H ?? null, 2),
    diam:   fys.diameter ?? null,
    albedo: fys.albedo ?? null,
    rot:    fys.rot_per ?? null,
  }
}

export function sentryObject(r) {
  return {
    des:   r.des,
    naam:  (r.fullname || r.des).trim(),
    kans:  num(r.ip),           // cumulatieve inslagkans
    ps:    num(r.ps_cum),        // Palermo-schaal (cumulatief)
    ts:    num(r.ts_max),        // Torino-schaal (max)
    h:     num(r.h),
    diam:  num(r.diameter),      // km (schatting van JPL)
    jaren: r.range || null,      // bv. "2056-2113"
    n:     num(r.n_imp),
    vinf:  num(r.v_inf),
  }
}

export function vuurbol(r) {
  const lat = num(r.lat), lon = num(r.lon)
  return {
    tijd:  r.date ? r.date.replace(' ', 'T') + 'Z' : null,
    kt:    num(r['impact-e']),   // geschatte inslagenergie in kiloton TNT
    lat:   lat === null ? null : (r['lat-dir'] === 'S' ? -lat : lat),
    lon:   lon === null ? null : (r['lon-dir'] === 'W' ? -lon : lon),
    hoogte: num(r.alt),
    kms:   num(r.vel),
  }
}

/* ── Ophalen ───────────────────────────────────────────────────────────── */

const wacht = ms => new Promise(r => setTimeout(r, ms))

async function haal(pad, poging = 0) {
  const res = await fetch(API + pad, { headers: { 'User-Agent': 'nightgazer-asteroiden/1.0' } })
  if ([403, 429, 503].includes(res.status) && poging < 3) { await wacht(5000 * (poging + 1)); return haal(pad, poging + 1) }
  if (!res.ok) throw new Error(`${pad}: HTTP ${res.status}`)
  return res.json()
}

const dag = (d, n) => new Date(d.getTime() + n * 86400000).toISOString().slice(0, 10)

/**
 * Bouwt de hele dataset. `haalJson(pad)` geeft het JSON-antwoord van de API;
 * in de Action is dat fetch, in de test een nep-functie.
 */
export async function bouw(haalJson, nu = new Date()) {
  // 1. Naderingen: een week terug tot zes weken vooruit, binnen 0,05 AE (≈ 19,5 maanafstanden).
  const cad = rijen(await haalJson(`/cad.api?dist-max=0.05&date-min=${dag(nu, -7)}&date-max=${dag(nu, 42)}&sort=date&diameter=true&fullname=true&neo=true`))
  const naderingen = cad.map(nadering).filter(n => n.tijd && n.au !== null)

  // 2. De grote bezoekers van de komende tien jaar (H ≤ 22, dus vanaf ~140 m) binnen 0,02 AE (≈ 7,8 maanafstanden).
  const groot = rijen(await haalJson(`/cad.api?dist-max=0.02&h-max=22&date-min=${dag(nu, 0)}&date-max=${dag(nu, 3653)}&sort=date&diameter=true&fullname=true&neo=true`))
    .map(nadering).filter(n => n.tijd).slice(0, 40)

  // 4. Sentry: de objecten met de hoogste (nog altijd kleine) kans, gesorteerd op Palermo-schaal.
  let sentry = []
  try {
    const s = await haalJson('/sentry.api')
    sentry = (s.data || []).map(sentryObject).sort((a, b) => (b.ps ?? -99) - (a.ps ?? -99)).slice(0, 20)
  } catch (e) { console.warn(`Sentry: ${e.message}`) }

  // 5. Vuurbollen: de laatste 30 gemelde inslagen in de dampkring.
  let vuurbollen = []
  try {
    vuurbollen = rijen(await haalJson('/fireball.api?limit=30')).map(vuurbol).filter(v => v.tijd)
  } catch (e) { console.warn(`Vuurbollen: ${e.message}`) }

  // 3. Baan en kenmerken per object (één SBDB-vraag per uniek object).
  const nodig = new Map()
  for (const n of [...naderingen, ...groot]) nodig.set(n.des, null)
  for (const b of BEKEND) nodig.set(b.sstr, null)
  const objecten = {}
  for (const des of nodig.keys()) {
    try {
      const o = sbdbObject(await haalJson(`/sbdb.api?sstr=${encodeURIComponent(des)}&phys-par=true&full-prec=true`))
      if (o) objecten[des] = o
    } catch (e) {
      console.warn(`SBDB ${des}: ${e.message}`)
    }
  }

  return {
    bijgewerkt: nu.toISOString(),
    bron: 'NASA/JPL Center for Near Earth Object Studies (CNEOS) en Small-Body Database',
    naderingen,
    groot,
    bekend: BEKEND.map(b => ({ des: objecten[b.sstr]?.des ?? b.sstr, sleutel: b.sstr, uitleg: b.uitleg })),
    objecten,
    sentry,
    vuurbollen,
  }
}

/* ── Als script ────────────────────────────────────────────────────────── */

const isMain = import.meta.url === `file://${process.argv[1]}`
if (isMain) {
  const nu = process.env.ASTEROIDEN_NU ? new Date(process.env.ASTEROIDEN_NU) : new Date()
  const data = await bouw(async pad => { await wacht(400); return haal(pad) }, nu)
  if (data.naderingen.length === 0 && Object.keys(data.objecten).length === 0) {
    console.error('Geen data ontvangen; bestaand bestand blijft staan.')
    process.exit(1)
  }
  fs.mkdirSync(path.dirname(UIT), { recursive: true })
  fs.writeFileSync(UIT, JSON.stringify(data))
  console.log(`asteroiden.json: ${data.naderingen.length} naderingen, ${data.groot.length} grote bezoekers, ${Object.keys(data.objecten).length} banen, ${data.sentry.length} Sentry, ${data.vuurbollen.length} vuurbollen`)
}
