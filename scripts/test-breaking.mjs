// scripts/test-breaking.mjs
// Nieuwswachter (cf-worker/breaking.mjs) en de breaking-modus van de nieuwsbot:
//   1. scoor(): groot nieuws boven de drempel, aankondigingen eronder.
//   2. leesFeed(): RSS en Atom, CDATA en entities.
//   3. wacht(): alleen verse items boven de drempel, één keer beoordeeld,
//      Claude beslist, weeklimiet 2, workflow met bron=breaking, logboek.
//   4. fetch-articles in breaking-modus: bestaand artikel → public/breaking.json;
//      geen artikel → exitCode 1.
//   5. kiesPromo(): breaking gaat 48 uur voor, daarna de vaste promo.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import * as B from '../cf-worker/breaking.mjs'

const require = createRequire(import.meta.url)
let checks = 0
const ok = (c, m) => { assert.ok(c, m); checks++ }
const eq = (a, b, m) => { assert.deepEqual(a, b, m); checks++ }

// 1. Score
ok(B.scoor("NASA's Roman Space Telescope Releases First Images") >= B.DREMPEL, 'eerste beelden Roman is groot')
ok(B.scoor('Artemis II Crew Launches Around the Moon') >= B.DREMPEL, 'Artemis-lancering is groot')
ok(B.scoor('Webb Discovers Water in Exoplanet Atmosphere') >= B.DREMPEL, 'Webb-ontdekking is groot')
ok(B.scoor('NASA Sets Coverage for Artemis II Launch') < B.DREMPEL, 'aankondiging is niet groot')
ok(B.scoor('NASA Invites Media to View Roman First Images') < B.DREMPEL, 'media-uitnodiging is niet groot')
ok(B.scoor('NASA Awards Contract for Facilities Support') < B.DREMPEL, 'contract is niet groot')
ok(B.scoor('Sun Releases Strong Flare') < B.DREMPEL, 'gewone zonnevlam haalt de drempel niet')

// 2. Feed lezen
const rss = `<rss><channel><item><title><![CDATA[Roman&#8217;s First Images]]></title><link>https://www.nasa.gov/a/</link><pubDate>Mon, 07 Dec 2026 20:37:00 +0000</pubDate></item>
<item><title>Zonder link</title></item></channel></rss>`
eq(B.leesFeed(rss), [{ titel: "Roman's First Images", link: 'https://www.nasa.gov/a/', datum: Date.parse('2026-12-07T20:37:00Z') }], 'RSS met CDATA en entity')
const atom = `<feed><entry><title>ESA &amp; Euclid reveal</title><link href="https://www.esa.int/b"/><updated>2026-12-07T20:00:00Z</updated></entry></feed>`
eq(B.leesFeed(atom)[0].link, 'https://www.esa.int/b', 'Atom-link uit href')
eq(B.weekSleutel(Date.parse('2026-12-09T08:00:00Z')), '2026-W50', 'ISO-week')
eq(B.weekSleutel(Date.parse('2027-01-01T08:00:00Z')), '2026-W53', 'ISO-week over de jaargrens')

// 3. wacht()
const nu = Date.parse('2026-12-07T21:00:00Z')
const kv = () => {
  const m = new Map()
  return { m, get: async (k, t) => { const v = m.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v }, put: async (k, v) => { m.set(k, v) } }
}
const feedXml = items => `<rss>${items.map(([t, l, d]) => `<item><title>${t}</title><link>${l}</link><pubDate>${new Date(d).toUTCString()}</pubDate></item>`).join('')}</rss>`
const nasa = feedXml([
  ["NASA's Roman Telescope Releases First Images", 'https://www.nasa.gov/roman/', nu - 30 * 60000],
  ['NASA Sets Coverage for Artemis II Launch', 'https://www.nasa.gov/cov/', nu - 10 * 60000],
  ['Webb Discovers Old Black Hole', 'https://www.nasa.gov/oud/', nu - 5 * 3600000],
  ['Perseverance Finds Organic Molecules on Mars', 'https://www.nasa.gov/percy/', nu - 20 * 60000],
  ['Hubble Captures Record Supernova', 'https://www.nasa.gov/hubble/', nu - 25 * 60000],
])
let claudeVragen = []
const fetchFn = async (url, init) => {
  if (String(url).includes('anthropic')) {
    const titel = JSON.parse(init.body).messages[0].content.match(/Titel: (.*)/)[1]
    claudeVragen.push(titel)
    const groot = !/Perseverance/.test(titel)
    return new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify({ groot, reden: groot ? 'Groot.' : 'Klein.' }) }] }))
  }
  if (String(url).includes('nasa.gov/rss')) return new Response(nasa)
  return new Response('', { status: 500 })
}
const gestart = []
const startWf = async (env, bestand, inputs) => { gestart.push({ bestand, inputs }); return { ok: true, status: 204 } }
const env = { SUBS: kv(), ANTHROPIC_API_KEY: 'x' }
const uit = await B.wacht(env, startWf, { fetchFn, nu })
eq(claudeVragen.sort(), ['Hubble Captures Record Supernova', 'Perseverance Finds Organic Molecules on Mars', "NASA's Roman Telescope Releases First Images"].sort(), 'Claude alleen voor verse items boven de drempel')
eq(gestart.length, 2, 'twee workflows gestart (Perseverance niet groot)')
eq(gestart[0].bestand, 'fetch-articles.yml', 'fetch-articles.yml')
eq(gestart[0].inputs.bron, 'breaking', 'bron=breaking')
ok(gestart.some(g => g.inputs.breaking_url === 'https://www.nasa.gov/roman/' && g.inputs.breaking_bron === 'NASA'), 'Roman-link en bron mee')
eq(uit.map(u => u.status), ['artikel gestart', 'artikel gestart'], 'status in het logboek')
eq((await env.SUBS.get(B.KV_LOG, 'json')).length, 2, 'logboek heeft twee items')
eq(await env.SUBS.get(B.KV_WEEK + '2026-W50'), '2', 'weekteller')

claudeVragen = []
await B.wacht(env, startWf, { fetchFn, nu: nu + 15 * 60000 })
eq(claudeVragen, [], 'tweede ronde: niets opnieuw beoordeeld')
eq(gestart.length, 2, 'tweede ronde: niets opnieuw gestart')

const rec = await B.startBreaking(env, { titel: 'Derde', link: 'https://www.nasa.gov/3/', bron: 'NASA' }, {}, startWf, nu)
eq(rec.status, 'overgeslagen: weeklimiet', 'weeklimiet 2')
const hand = await B.startBreaking(env, { titel: 'Handmatig', link: 'https://www.nasa.gov/4/', bron: 'NASA' }, { handmatig: true }, startWf, nu)
eq(hand.status, 'artikel gestart', 'handmatig gaat voorbij de weeklimiet')

const zonderSleutel = await B.claudeOordeel({}, 'x', 'NASA', fetchFn)
eq(zonderSleutel.groot, false, 'zonder sleutel nooit groot')
eq(await B.wacht({}, startWf, { fetchFn, nu }), [], 'zonder KV: niets')

// 4. fetch-articles in breaking-modus
const { main, breakingFeed } = require('./fetch-articles.js')
eq(breakingFeed('https://www.esa.int/x', 'T', '').source, 'ESA', 'ESA-link → bron ESA')
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'breaking-'))
fs.writeFileSync(path.join(dir, 'roman-first-images.md'), '---\ntitle: "Roman opent zijn ogen"\n---\n\nTekst')
const breakingPad = path.join(dir, 'breaking.json')
const log0 = console.log; console.log = () => {}
let stats
try {
  stats = await main({ articlesDir: dir, breakingPad, breakingUrl: 'https://www.nasa.gov/roman/', breakingTitel: 'Roman First Images', breakingBron: 'NASA', samenvattingPad: '', now: () => new Date(nu) })
} finally { console.log = log0 }
const bj = JSON.parse(fs.readFileSync(breakingPad, 'utf-8'))
eq(bj.href, '/nieuws/roman-first-images/', 'breaking.json wijst naar het artikel')
eq(bj.titel, 'Roman opent zijn ogen', 'Nederlandse titel uit het artikel')
eq(bj.eind, new Date(nu + 48 * 3600000).toISOString(), 'promo 48 uur')
ok(stats.breaking && process.exitCode !== 1, 'bestaand artikel: geslaagd')

fs.rmSync(breakingPad)
const sleutel = process.env.ANTHROPIC_API_KEY; delete process.env.ANTHROPIC_API_KEY
console.log = () => {}
try {
  await main({ articlesDir: dir, breakingPad, breakingUrl: 'https://www.nasa.gov/nieuw/', breakingTitel: 'Brand New Thing', samenvattingPad: '', now: () => new Date(nu) })
} finally { console.log = log0; if (sleutel !== undefined) process.env.ANTHROPIC_API_KEY = sleutel }
eq(process.exitCode, 1, 'geen artikel: run wordt rood')
ok(!fs.existsSync(breakingPad), 'geen artikel: geen breaking.json')
process.exitCode = 0

// 5. kiesPromo (zelfde logica als app/components/PromoBalk.tsx)
const src = fs.readFileSync(new URL('../app/components/PromoBalk.tsx', import.meta.url), 'utf-8')
ok(/import BREAKING from '@\/public\/breaking.json'/.test(src) && /label: 'Net binnen'/.test(src), 'promobalk leest breaking.json')
const wf = fs.readFileSync(new URL('../.github/workflows/fetch-articles.yml', import.meta.url), 'utf-8')
ok(/breaking_url:/.test(wf) && /"\$BRON" = "breaking"/.test(wf) && /startswith\("Breaking - "\)/.test(wf) && /public\/breaking.json/.test(wf), 'workflow: inputs, altijd draaien, telt niet mee, commit breaking.json')
ok(JSON.parse(fs.readFileSync(new URL('../public/breaking.json', import.meta.url), 'utf-8')).actief === false, 'public/breaking.json bestaat en staat uit')

console.log(`✓ test-breaking: ${checks} checks`)
