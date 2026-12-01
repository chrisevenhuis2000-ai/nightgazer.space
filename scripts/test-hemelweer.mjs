// scripts/test-hemelweer.mjs
// Hemelweer (lib/hemelweer.ts): maan, donker, uurscore, venster en kopzin.
import assert from 'assert/strict'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import ts from 'typescript'

process.env.TZ = 'Europe/Amsterdam' // de site rekent in Nederlandse tijd

const hier = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hemelweer-'))
for (const f of ['sky-chart', 'hemelbronnen', 'hemelweer']) {
  const bron = fs.readFileSync(path.join(hier, `../lib/${f}.ts`), 'utf8')
  const js = ts.transpileModule(bron, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText
  fs.writeFileSync(path.join(tmp, `${f}.mjs`), js.replace(/from '\.\/(sky-chart|hemelbronnen)'/g, "from './$1.mjs'"))
}
const H = await import(pathToFileURL(path.join(tmp, 'hemelweer.mjs')).href)
const B = await import(pathToFileURL(path.join(tmp, 'hemelbronnen.mjs')).href)

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }
const AMS = [52.37, 4.90]

// ── Maan ─────────────────────────────────────────────────────────────────
// Volle maan 24 nov 2026 15:53 CET, nieuwe maan 9 dec 2026 01:52 CET.
ok(H.moonIllumination(new Date('2026-11-24T14:53Z')) > 0.98, 'maan: vol op 24 nov')
ok(H.moonIllumination(new Date('2026-12-09T00:52Z')) < 0.02, 'maan: nieuw op 9 dec')
ok(H.moonWaxing(new Date('2026-11-20T12:00Z')), 'maan: wassend voor volle maan')
ok(!H.moonWaxing(new Date('2026-11-28T12:00Z')), 'maan: afnemend erna')
// Rond volle maan komt de maan op bij zonsondergang en staat hij om middernacht hoog.
ok(H.moonAltitude(...AMS, new Date('2026-11-24T23:00Z')) > 40, 'maan: hoog om middernacht bij volle maan')
ok(H.moonAltitude(...AMS, new Date('2026-11-24T11:00Z')) < 0, 'maan: onder om het middaguur bij volle maan')

// ── Donker ───────────────────────────────────────────────────────────────
const g = H.nachtgrenzen(...AMS, new Date(2026, 10, 17))
ok(g.zonOnder && g.zonOnder.getHours() === 16, 'donker: zon onder rond 16:40 in november')
ok(g.donkerVan && g.donkerVan < g.astroVan && g.astroTot < g.donkerTot && g.donkerTot < g.zonOp, 'donker: grenzen in volgorde')
const juni = H.nachtgrenzen(...AMS, new Date(2026, 5, 21))
ok(juni.astroVan === null && juni.donkerVan !== null, 'donker: geen astronomische nacht rond midzomer, wel -12°')

// ── Scores ───────────────────────────────────────────────────────────────
ok(H.doorzicht(60, 40000, 0) === 5 && H.doorzicht(97, 8000, 50) === 1, 'doorzicht: grenzen')
ok(H.seeing(30, 5) === 5 && H.seeing(200, 40) === 1 && H.seeing(null, 5) === 3, 'seeing: grenzen')

// Nepnacht: 17 nov, helder van 21:00 tot 02:00, daarna dicht.
function nep(heldere) {
  const time = [], wolk = []
  const start = new Date(2026, 10, 17)
  for (let i = 0; i < 48; i++) {
    const t = new Date(start.getTime() + i * 3600e3)
    time.push(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}T${String(t.getHours()).padStart(2, '0')}:00`)
    wolk.push(heldere(t.getHours(), i) ? 5 : 95)
  }
  const vul = v => time.map(() => v)
  return { hourly: {
    time, cloud_cover: wolk, cloud_cover_low: wolk, cloud_cover_mid: vul(0), cloud_cover_high: vul(0),
    temperature_2m: vul(4), relative_humidity_2m: vul(70), dew_point_2m: vul(-1), wind_speed_10m: vul(8),
    visibility: vul(40000), precipitation_probability: vul(0), wind_speed_250hPa: vul(40),
  } }
}
const avond = new Date(2026, 10, 17)
const uren = H.leesUren(nep((h, i) => (i >= 21 && i < 26)), ...AMS)
ok(uren.length === 48 && uren[12].licht === 'dag' && uren[23].licht === 'donker', 'uren: dag en donker')
const nt = H.nacht(uren, ...AMS, avond)
ok(nt.venster && nt.venster.van.getHours() === 21 && nt.venster.tot.getHours() === 2, 'venster: 21:00 tot 02:00')
ok(nt.score >= 60, 'nacht: score uit het beste blok')
ok(H.kopzin(nt) === 'Helder van 21:00 tot 02:00', 'kopzin: venster')
ok(nt.uren[0].licht === 'dag' && nt.uren[nt.uren.length - 1].licht === 'dag', 'lijn: een uur marge aan beide kanten')

// Om 23:30 telt 21:00 niet meer mee, het venster begint bij het huidige uur.
const laat = H.nacht(uren, ...AMS, avond, new Date(2026, 10, 17, 23, 30))
ok(laat.venster.van.getHours() === 23, 'venster: verleden uren tellen niet')
ok(H.huidigeAvond(new Date(2026, 10, 18, 3)).getDate() === 17, 'avond: 03:00 hoort bij gisteravond')

const dicht = H.nacht(H.leesUren(nep(() => false), ...AMS), ...AMS, avond)
ok(dicht.venster === null && H.kopzin(dicht) === 'Bewolkt, vannacht geen sterren', 'kopzin: dicht')
const hele = H.nacht(H.leesUren(nep(() => true), ...AMS), ...AMS, avond)
ok(H.kopzin(hele) === 'De hele nacht helder', 'kopzin: hele nacht')

assert.throws(() => H.leesUren({}, ...AMS), 'lezen: zonder uurdata een fout, geen verzonnen nacht')


// ── Drie bronnen ─────────────────────────────────────────────────────────
// Effectieve bewolking: hoge sluier telt licht, laag telt vol.
ok(B.effectief(100, 0, 0, 100) === 40, 'effectief: 100% cirrus is 40%, geen "onmogelijk"')
ok(B.effectief(100, 100, 0, 0) === 100, 'effectief: dicht laag pak blijft dicht')
ok(B.effectief(60, null, null, null) === 60, 'effectief: zonder lagen het totaal')
ok(B.kansUitWolk(10) === 1 && B.kansUitWolk(80) === 0 && Math.abs(B.kansUitWolk(47.5) - 0.5) < 1e-9, 'kans: 20% zeker, 75% niet, ertussen geleidelijk')

// Cirrus-nacht via leesUren: vroeger score ~0, nu redelijk.
{
  const time = [], vul = []
  for (let i = 0; i < 48; i++) { const t = new Date(2026, 10, 17, i); time.push(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}T${String(t.getHours()).padStart(2, '0')}:00`); vul.push(0) }
  const c = v => time.map(() => v)
  const cirrus = H.leesUren({ hourly: { time, cloud_cover: c(100), cloud_cover_low: c(0), cloud_cover_mid: c(0), cloud_cover_high: c(100),
    temperature_2m: c(4), relative_humidity_2m: c(70), dew_point_2m: c(-1), wind_speed_10m: c(8), visibility: c(40000), precipitation_probability: c(0), wind_speed_250hPa: c(40) } }, ...AMS)
  const n = H.nacht(cirrus, ...AMS, new Date(2026, 10, 17))
  ok(n.score >= 40 && n.kans > 50, `cirrus: kijkbaar (score ${n.score}, kans ${n.kans})`)
}

// Open-Meteo met twee modellen: velden met modelnaam erachter, unixtijd.
const t0 = Date.UTC(2026, 10, 17, 18) / 1000
const om = { hourly: {
  time: [t0, t0 + 3600, t0 + 7200],
  cloud_cover_knmi_seamless: [10, 90, 100], cloud_cover_low_knmi_seamless: [0, 90, 100], cloud_cover_mid_knmi_seamless: [0, 0, 0], cloud_cover_high_knmi_seamless: [10, 0, 0],
  cloud_cover_icon_seamless: [20, 30, null], cloud_cover_low_icon_seamless: [0, 0, null], cloud_cover_mid_icon_seamless: [0, 0, null], cloud_cover_high_icon_seamless: [50, 75, null],
} }
const lees = B.leesOpenMeteo(om)
ok(lees.knmi.size === 3 && lees.icon.size === 2, 'open-meteo: beide modellen, lege uren overgeslagen')
ok(lees.knmi.get(t0 * 1000).effectief === 4 && lees.icon.get((t0 + 3600) * 1000).effectief === 30, 'open-meteo: effectief per laag')
ok(B.openMeteoUrl(52.37, 4.9).includes('models=knmi_seamless,icon_seamless') && B.openMeteoUrl(52.37, 4.9).includes('timeformat=unixtime'), 'open-meteo: url')

// MET Norway: UTC-tijden, mist telt als lage bewolking.
const met = { properties: { timeseries: [
  { time: '2026-11-17T18:00:00Z', data: { instant: { details: { cloud_area_fraction: 5, cloud_area_fraction_low: 0, cloud_area_fraction_medium: 0, cloud_area_fraction_high: 5, fog_area_fraction: 0 } } } },
  { time: '2026-11-17T19:00:00Z', data: { instant: { details: { cloud_area_fraction: 0, cloud_area_fraction_low: 0, cloud_area_fraction_medium: 0, cloud_area_fraction_high: 0, fog_area_fraction: 80 } } } },
] } }
const mr = B.leesMetNo(met)
ok(mr.get(t0 * 1000).effectief === 2 && mr.get((t0 + 3600) * 1000).effectief === 80, 'met: wolken en mist')
assert.throws(() => B.leesMetNo({}), 'met: zonder tijdreeks een fout')

// Samen: gemiddelde, kans, spreiding.
const bron = { reeksen: { ...lees, metno: mr }, fouten: {} }
const s0 = B.samenUur(bron, t0 * 1000)
ok(s0.aantal === 3 && s0.kans === 100 && s0.spreiding < 25, 'samen: drie bronnen eens over een heldere avond')
const s1 = B.samenUur(bron, (t0 + 3600) * 1000)
ok(s1.aantal === 3 && s1.spreiding >= 60 && B.eensheid(s1.spreiding, s1.aantal) === 'oneens', 'samen: oneens herkend')
ok(B.samenUur(bron, (t0 + 86400) * 1000) === null, 'samen: uur zonder bron is null')
const nk = B.nachtKans(bron, [t0 * 1000, (t0 + 3600) * 1000, (t0 + 7200) * 1000])
ok(nk && nk.van === t0 * 1000 && nk.kans > 0 && nk.kans < 100, 'nachtkans: beste blok van drie uur')

// Buienradar: dichtstbijzijnde station, klasse uit de omschrijving.
ok(B.klasseVan('Vrijwel onbewolkt (zonnig/helder)') === 'helder', 'buienradar: onbewolkt')
ok(B.klasseVan('Mix van opklaringen en hoge bewolking') === 'deels', 'buienradar: opklaringen')
ok(B.klasseVan('Zwaar bewolkt') === 'bewolkt', 'buienradar: zwaar bewolkt')
ok(B.klasseVan('Zwaar bewolkt met lichte regen') === 'neerslag', 'buienradar: regen')
const br = { actual: { stationmeasurements: [
  { stationname: 'Meetstation De Bilt', lat: 52.1, lon: 5.18, weatherdescription: 'Licht bewolkt', timestamp: '2026-11-17T21:50:00' },
  { stationname: 'Meetstation Schiphol', lat: 52.3, lon: 4.77, weatherdescription: 'Onbewolkt' },
  { stationname: 'Meetstation Maastricht', lat: 50.9, lon: 5.77, weatherdescription: 'Zwaar bewolkt' },
] } }
const m = B.leesBuienradar(br, ...AMS)
ok(m.station === 'Schiphol' && m.klasse === 'helder' && m.km < 15, 'buienradar: dichtstbijzijnde station')
ok(B.leesBuienradar(br, 53.4, 6.9) === null, 'buienradar: geen station dichtbij, geen meting')
ok(B.tegenspraak(90, m) === 'helderder' && B.tegenspraak(20, m) === null, 'tegenspraak: modellen dicht, station helder')

// metBronnen: de meting weegt mee in het uur van nu.
{
  const avond2 = new Date(2026, 10, 17)
  const dichtUren = H.leesUren(nep(() => false), ...AMS)
  const nu = new Date(2026, 10, 17, 21, 10)
  const met2 = H.metBronnen(dichtUren, null, m, nu)
  const uNu = met2.find(u => u.t.getHours() === 21 && u.t.getDate() === 17)
  const uLater = met2.find(u => u.t.getHours() === 23 && u.t.getDate() === 17)
  ok(uNu.wolk < 50 && uNu.kans > 0 && uLater.wolk === 95, 'meting: alleen nu en het uur erna')
  ok(H.nacht(met2, ...AMS, avond2, nu).kans > H.nacht(dichtUren, ...AMS, avond2, nu).kans, 'meting: tilt de kans als het nu helder is')
}

fs.rmSync(tmp, { recursive: true, force: true })
console.log(`✓ hemelweer: ${n} keuringen geslaagd`)
