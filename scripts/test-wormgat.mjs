// scripts/test-wormgat.mjs
// Leertool wormgaten (lib/wormgat.ts): kloppen de lichtstralen in de bekende
// grensgevallen, en de getallen die de pagina noemt?
import assert from 'assert/strict'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import ts from 'typescript'

const hier = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wormgat-'))
const js = ts.transpileModule(fs.readFileSync(path.join(hier, '../lib/wormgat.ts'), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText
fs.writeFileSync(path.join(tmp, 'wormgat.mjs'), js)
const W = await import(pathToFileURL(path.join(tmp, 'wormgat.mjs')).href)
const graad = r => r * 180 / Math.PI

// 1. Ver weg is de ruimte vlak: een straal gaat rechtdoor (φ∞ = π − α).
for (const a of [0.6, 1.0, 1.4]) {
  const s = W.volgStraal(2000, a)
  assert.equal(s.kant, 'hier')
  assert.ok(Math.abs(s.phi - (Math.PI - a)) < 0.01, `vlak bij α=${a}: φ=${s.phi}`)
}

// 2. Recht vooruit ga je erdoor, recht achteruit niet; φ blijft 0.
{
  const v = W.volgStraal(6, 0), a = W.volgStraal(6, Math.PI)
  assert.equal(v.kant, 'daar'); assert.ok(Math.abs(v.phi) < 1e-9)
  assert.equal(a.kant, 'hier'); assert.ok(Math.abs(a.phi) < 1e-9)
}

// 3. De grens tussen erdoor en terugkaatsen ligt bij b = 1 (de keelstraal).
{
  const l0 = 6, r0 = Math.hypot(1, l0), grens = Math.asin(1 / r0)
  assert.equal(W.volgStraal(l0, grens * 0.98).kant, 'daar')
  assert.equal(W.volgStraal(l0, grens * 1.02).kant, 'hier')
  assert.ok(Math.abs(W.keelHoek(l0) - grens) < 1e-12)
}

// 4. Afbuiging van een scherende straal neemt toe naar de keel toe.
{
  const l0 = 30, r0 = Math.hypot(1, l0)
  const buig = b => { const a = Math.asin(b / r0); return W.volgStraal(l0, a).phi - (Math.PI - a) }
  assert.ok(buig(1.1) > buig(2) && buig(2) > buig(5) && buig(5) > 0, 'afbuiging groeit naar de keel')
}

// 5. Tabel: in het midden erdoor, aan de rand terug, en snel genoeg.
{
  const t0 = performance.now()
  const t = W.straaltabel(6)
  const ms = performance.now() - t0
  assert.equal(t.kant[0], -1); assert.equal(t.kant[t.n - 1], 1)
  assert.ok(ms < 1500, `tabel duurt ${ms} ms`)
  console.log(`  tabel: ${Math.round(ms)} ms, keel op 6 b₀ lijkt ${graad(W.keelHoek(6)).toFixed(1)}° groot`)
}

// 6. Negatieve massa: een keel van 1 m vraagt ordegrootte een Jupiter.
{
  const m = W.negatieveMassa(1)
  assert.ok(m > 1.2e27 && m < 1.5e27, `${m}`)
  const v = W.vergelijk(m)
  assert.equal(v.naam, 'Jupiter'); assert.ok(v.keer > 0.6 && v.keer < 0.8)
  const blok = Math.cbrt(W.casimirVolume(m)) / W.LICHTJAAR
  assert.ok(blok > 0.4 && blok < 1.2, `casimirblok ${blok} lj`)
  console.log(`  1 m keel: ${W.wetenschappelijk(m)} kg (${v.keer.toFixed(2)}× ${v.naam}), Casimir-blok ${blok.toFixed(2)} lj`)
}

// 7. Klokken: bij 0,99c en 10 jaar loopt B ~8,6 jaar achter.
{
  const d = W.klokverschil(0.99, 10)
  assert.ok(Math.abs(d - 8.589) < 0.01, `${d}`)
  assert.ok(W.klokverschil(0.1, 10) < 0.06)
}

// 8. Einstein-Rosenbrug: dicht bij η = ±π, wijdst bij 0, τ loopt op.
{
  assert.ok(W.brugOpCycloide(Math.PI).r < 1e-12)
  assert.equal(W.brugOpCycloide(0).r, 1)
  const e = W.etaBijTau(0.3)
  assert.ok(Math.abs(W.brugOpCycloide(e).tau - 0.3) < 1e-9)
}

// 9. Hemels hebben de goede maat en zijn niet leeg.
{
  const h = W.maakHemel('hier', 256)
  assert.equal(h.px.length, 256 * 128)
  const uniek = new Set(h.px).size
  assert.ok(uniek > 100)
}

// 10. Tekstjes.
assert.equal(W.lengteTekst(0.01), '1 cm')
assert.equal(W.lengteTekst(W.LICHTJAAR), '1 lichtjaar')
assert.equal(W.wetenschappelijk(1.3e27), '1,3 × 10²⁷')

console.log('✓ wormgat: alle tests geslaagd')
