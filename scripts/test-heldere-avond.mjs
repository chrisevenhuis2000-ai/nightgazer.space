// scripts/test-heldere-avond.mjs
// De melding "vanavond helder" (cf-worker/heldere-avond.mjs): wanneer, hoe vaak, en boven welke drempel.
import assert from 'assert/strict'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import ts from 'typescript'

const hier = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'heldere-avond-'))
fs.mkdirSync(path.join(tmp, 'lib')); fs.mkdirSync(path.join(tmp, 'cf-worker'))
for (const f of ['sky-chart', 'hemelbronnen']) {
  const bron = fs.readFileSync(path.join(hier, `../lib/${f}.ts`), 'utf8')
  const js = ts.transpileModule(bron, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText
  fs.writeFileSync(path.join(tmp, 'lib', `${f}.mjs`), js)
}
const w = fs.readFileSync(path.join(hier, '../cf-worker/heldere-avond.mjs'), 'utf8').replace(/\.ts'/g, ".mjs'")
fs.writeFileSync(path.join(tmp, 'cf-worker', 'heldere-avond.mjs'), w)
const A = await import(pathToFileURL(path.join(tmp, 'cf-worker', 'heldere-avond.mjs')).href)

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const UTRECHT = { lat: 52.09, lon: 5.12, plaats: 'Utrecht', seinen: ['helder'] }
const DAG = Date.UTC(2026, 11, 1, 12) // 1 december 2026

// ── Zonsondergang en het venster ─────────────────────────────────────────
const onder = A.zonOnder(UTRECHT.lat, UTRECHT.lon, DAG)
const onderNl = A.tijdNl(onder)
ok(onderNl >= '16:25' && onderNl <= '16:35', `zon onder Utrecht 1 dec rond 16:29 (kreeg ${onderNl})`)
ok(A.inMeldVenster(onder - 60 * 60000, onder) && A.inMeldVenster(onder - 74 * 60000, onder), 'venster: een uur ervoor')
ok(!A.inMeldVenster(onder - 30 * 60000, onder) && !A.inMeldVenster(onder - 90 * 60000, onder), 'venster: niet te laat, niet te vroeg')
const zomer = A.zonOnder(UTRECHT.lat, UTRECHT.lon, Date.UTC(2026, 5, 21, 12))
ok(A.tijdNl(zomer) > '21:55' && A.tijdNl(zomer) < '22:10', 'zon onder in juni rond 22:05')
// Een kwartiercron valt precies twee keer in het venster van een half uur.
let tikken = 0
for (let t = Date.UTC(2026, 11, 1, 13); t < Date.UTC(2026, 11, 1, 17); t += 15 * 60000) if (A.inMeldVenster(t, onder)) tikken++
ok(tikken === 2, 'cron: twee kansen per dag')

const uren = A.donkereUren(UTRECHT.lat, UTRECHT.lon, onder)
ok(uren.length >= 10 && uren[0] - onder < 2 * 3600e3, 'donker: begint kort na zonsondergang')

ok(A.drempelVan({}) === 60 && A.drempelVan({ helderDrempel: 70 }) === 70 && A.drempelVan({ helderDrempel: 13 }) === 60, 'drempel: standaard 60, alleen vaste keuzes')

// ── Met nepbronnen ───────────────────────────────────────────────────────
function nepHaal(wolk) {
  return async url => {
    if (url.includes('open-meteo')) {
      const t0 = Math.floor(DAG / 3600e3) * 3600
      const time = Array.from({ length: 48 }, (_, i) => t0 + i * 3600)
      const c = time.map(() => wolk)
      const z = time.map(() => 0)
      return new Response(JSON.stringify({ hourly: {
        time,
        cloud_cover_knmi_seamless: c, cloud_cover_low_knmi_seamless: c, cloud_cover_mid_knmi_seamless: z, cloud_cover_high_knmi_seamless: z,
        cloud_cover_icon_seamless: c, cloud_cover_low_icon_seamless: c, cloud_cover_mid_icon_seamless: z, cloud_cover_high_icon_seamless: z,
      } }))
    }
    if (url.includes('met.no')) {
      const ts = Array.from({ length: 48 }, (_, i) => ({ time: new Date(DAG + i * 3600e3).toISOString(),
        data: { instant: { details: { cloud_area_fraction: wolk, cloud_area_fraction_low: wolk, cloud_area_fraction_medium: 0, cloud_area_fraction_high: 0, fog_area_fraction: 0 } } } }))
      return new Response(JSON.stringify({ properties: { timeseries: ts } }))
    }
    return new Response('', { status: 404 })
  }
}

const nu = onder - 60 * 60000
{
  const laatst = {}
  const h = await A.heldereAvond(UTRECHT, laatst, nu, new Map(), nepHaal(5))
  ok(h.klaar && h.bericht && h.kans === 100, 'helder: melding bij een heldere avond')
  ok(h.bericht.title === 'Vanavond helder boven Utrecht', 'helder: titel met plaats')
  ok(/100% kans op een heldere hemel, het best van \d\d:\d\d tot \d\d:\d\d\. Zon onder om 16:\d\d\./.test(h.bericht.body), `helder: tekst (${h.bericht.body})`)
  ok(h.bericht.url.startsWith('/vannacht/?') && h.bericht.url.includes('lat=52.09') && h.bericht.url.includes('van=melding'), 'helder: link naar /vannacht met plek')
  ok(h.bericht.tag === 'helder' && h.bericht.image === '/meldingen/heldere-avond.jpg', 'helder: tag en foto')
}
{
  const h = await A.heldereAvond(UTRECHT, {}, nu, new Map(), nepHaal(90))
  ok(h.klaar && !h.bericht && h.kans === 0, 'bewolkt: beoordeeld, geen melding')
}
{
  // 45% effectief: kans (75-45)/55 = 55%. Onder 60, boven 50.
  const h60 = await A.heldereAvond(UTRECHT, {}, nu, new Map(), nepHaal(45))
  const h50 = await A.heldereAvond({ ...UTRECHT, helderDrempel: 50 }, {}, nu, new Map(), nepHaal(45))
  ok(!h60.bericht && h50.bericht, 'drempel: 55% haalt 50 wel en 60 niet')
}
{
  const vandaag = A.datumNl(nu)
  const h = await A.heldereAvond(UTRECHT, { helderDag: vandaag }, nu, new Map(), nepHaal(5))
  ok(!h.klaar && !h.bericht, 'eens per dag: al beoordeeld vandaag')
  const buiten = await A.heldereAvond(UTRECHT, {}, onder - 3 * 3600e3, new Map(), nepHaal(5))
  ok(!buiten.klaar && !buiten.bericht, 'buiten het venster: niets ophalen')
  const zonderPlek = await A.heldereAvond({ seinen: ['helder'] }, {}, nu, new Map(), nepHaal(5))
  ok(!zonderPlek.klaar, 'zonder plek: niets')
}
{
  const stuk = async () => { throw new Error('net weg') }
  const h = await A.heldereAvond(UTRECHT, {}, nu, new Map(), stuk)
  ok(!h.klaar && !h.bericht, 'geen enkele bron: niet als gedaan markeren, volgende kwartier opnieuw')
}
{
  let verzoeken = 0
  const tel = nepHaal(5)
  const haal = async (u, i) => { verzoeken++; return tel(u, i) }
  const cache = new Map()
  await A.heldereAvond(UTRECHT, {}, nu, cache, haal)
  await A.heldereAvond({ ...UTRECHT, lat: 52.11 }, {}, nu, cache, haal)
  ok(verzoeken === 2, 'cache: buren delen de bronnen (2 verzoeken, niet 4)')
}

fs.rmSync(tmp, { recursive: true, force: true })
console.log(`✓ heldere avond: ${n} keuringen geslaagd`)
