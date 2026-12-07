#!/usr/bin/env node
/* Haalt alle bevestigde exoplaneten op uit het NASA Exoplanet Archive
   (tabel pscomppars: één rij per planeet, de best passende waarden) en
   schrijft ze compact naar public/data/exoplaneten.json.

   Waarom niet live in de browser? Het archief stuurt geen CORS-kopjes mee en
   een volledige query duurt seconden. Eén keer per week ophalen in een
   GitHub Action is sneller voor de bezoeker en vraagt geen API-sleutel:
   het archief is openbaar.

   Veiligheid: geeft het archief minder dan 4000 planeten terug (storing,
   half antwoord), dan blijft het oude bestand staan en faalt de run. */

import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const UIT = join(ROOT, 'public/data/exoplaneten.json')
const TAP = 'https://exoplanetarchive.ipac.caltech.edu/TAP/sync'
const MIN_PLANETEN = 4000

/* Volgorde = volgorde in elke rij van het uitvoerbestand. Korte sleutels
   houden het bestand klein (~6000 rijen). */
export const VELDEN = [
  ['n',   'pl_name'],          // naam planeet
  ['h',   'hostname'],         // naam ster
  ['m',   'discoverymethod'],  // ontdekkingsmethode
  ['j',   'disc_year'],        // jaar van ontdekking
  ['f',   'disc_facility'],    // telescoop of observatorium
  ['p',   'pl_orbper'],        // omlooptijd (dagen)
  ['r',   'pl_rade'],          // straal (aardstralen)
  ['ma',  'pl_bmasse'],        // massa (aardmassa's)
  ['t',   'pl_eqt'],           // evenwichtstemperatuur (K)
  ['a',   'pl_orbsmax'],       // halve lange as (AE)
  ['e',   'pl_orbeccen'],      // excentriciteit
  ['s',   'pl_insol'],         // instraling (aarde = 1)
  ['sp',  'st_spectype'],      // spectraaltype ster
  ['st',  'st_teff'],          // temperatuur ster (K)
  ['sr',  'st_rad'],           // straal ster (zonnestralen)
  ['d',   'sy_dist'],          // afstand (parsec)
  ['v',   'sy_vmag'],          // visuele helderheid ster (magnitude)
  ['ra',  'ra'],               // rechte klimming (graden)
  ['de',  'dec'],              // declinatie (graden)
  ['np',  'sy_pnum'],          // aantal planeten in het stelsel
  ['pd',  'disc_pubdate'],     // publicatiemaand ontdekking (JJJJ-MM)
]

/* Getallen afronden op 4 significante cijfers: genoeg voor elke grafiek en
   uitleg, en het bestand wordt de helft kleiner. Coördinaten op 3 decimalen. */
export function rond(sleutel, v) {
  if (v === null || v === undefined || v === '') return null
  if (typeof v !== 'number') return String(v).trim() || null
  if (!Number.isFinite(v)) return null
  if (sleutel === 'ra' || sleutel === 'de') return Math.round(v * 1000) / 1000
  if (sleutel === 'j' || sleutel === 'np' || sleutel === 'st') return Math.round(v)
  if (v === 0) return 0
  return Number(v.toPrecision(4))
}

export function compact(rijen) {
  return rijen.map(r => VELDEN.map(([k, kol]) => rond(k, r[kol])))
}

async function query(kolommen) {
  const adql = `select ${kolommen.join(',')} from pscomppars`
  const url = `${TAP}?query=${encodeURIComponent(adql)}&format=json`
  const res = await fetch(url, { headers: { 'User-Agent': 'nightgazer.space exoplaneten-update' } })
  if (!res.ok) throw new Error(`Archief antwoordde ${res.status}: ${(await res.text()).slice(0, 300)}`)
  return res.json()
}

async function main() {
  let velden = VELDEN
  let rijen
  try {
    rijen = await query(VELDEN.map(v => v[1]))
  } catch (e) {
    /* disc_pubdate is het enige veld dat niet in elke versie van de tabel
       staat; zonder die kolom gaat het ook, alleen zonder "nieuw ontdekt". */
    console.warn('Volledige query mislukt, opnieuw zonder disc_pubdate:', e.message)
    velden = VELDEN.filter(v => v[0] !== 'pd')
    rijen = (await query(velden.map(v => v[1]))).map(r => ({ ...r, disc_pubdate: null }))
  }

  if (!Array.isArray(rijen) || rijen.length < MIN_PLANETEN) {
    throw new Error(`Maar ${rijen?.length ?? 0} planeten ontvangen (minimaal ${MIN_PLANETEN}); oud bestand blijft staan.`)
  }

  const data = {
    bron: 'NASA Exoplanet Archive, tabel pscomppars (exoplanetarchive.ipac.caltech.edu)',
    bijgewerkt: new Date().toISOString().slice(0, 10),
    velden: VELDEN.map(v => v[0]),
    rijen: compact(rijen).sort((x, y) => String(x[0]).localeCompare(String(y[0]))),
  }

  const json = JSON.stringify(data)
  if (existsSync(UIT)) {
    const oud = JSON.parse(readFileSync(UIT, 'utf8'))
    if (JSON.stringify(oud.rijen) === JSON.stringify(data.rijen)) {
      console.log(`Geen wijzigingen (${data.rijen.length} planeten).`)
      return
    }
  }
  mkdirSync(dirname(UIT), { recursive: true })
  writeFileSync(UIT, json + '\n')
  console.log(`${data.rijen.length} planeten geschreven (${(json.length / 1024).toFixed(0)} kB).`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(e => { console.error(e); process.exit(1) })
}
