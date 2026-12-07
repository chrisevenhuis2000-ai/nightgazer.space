// scripts/test-snaartheorie.mjs
// Leertool snaartheorie (lib/snaartheorie.ts): kloppen de getallen die de
// pagina noemt, en tekenen de figuren wat de tekst belooft?
import assert from 'assert/strict'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import ts from 'typescript'

const hier = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'snaar-'))
const bron = fs.readFileSync(path.join(hier, '../lib/snaartheorie.ts'), 'utf8')
const js = ts.transpileModule(bron, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText
fs.writeFileSync(path.join(tmp, 'snaartheorie.mjs'), js)
const S = await import(pathToFileURL(path.join(tmp, 'snaartheorie.mjs')).href)

let n = 0
const t = (naam, f) => { f(); n++; console.log('  ok', naam) }

t('Plancklengte en -massa', () => {
  assert.ok(Math.abs(S.PLANCK_LENGTE / 1.616e-35 - 1) < 0.002)
  assert.ok(Math.abs(S.PLANCK_MASSA / 2.176e-8 - 1) < 0.002)
})

t('ladder loopt van groot naar klein en stopt bij Planck', () => {
  for (let i = 1; i < S.LADDER.length; i++) assert.ok(S.LADDER[i].e < S.LADDER[i - 1].e)
  assert.equal(S.LADDER.at(-1).e, -35)
  assert.equal(S.tredeBij(-15).naam, 'Een proton')
  assert.equal(S.tredeBij(-34.8).naam, 'De Plancklengte')
  assert.equal(S.tredeBij(0).naam, 'Een meter')
  assert.equal(S.macht(-15), '10⁻¹⁵')
})

t('grenzen kruisen bij de Planckschaal', () => {
  const k = S.kruispunt()
  assert.ok(Math.abs(k.lm - Math.log10(S.PLANCK_MASSA)) < 0.3, `massa ${k.lm}`)
  assert.ok(Math.abs(k.lr - Math.log10(S.PLANCK_LENGTE)) < 0.3, `lengte ${k.lr}`)
})

t('alle dingen op de kaart liggen in het toegestane gebied', () => {
  for (const d of S.DINGEN) {
    assert.ok(d.r >= S.kwantumGrens(d.m) * 0.9, `${d.naam} in kwantumzone`)
    assert.ok(d.r >= S.zwartGatGrens(d.m) * 0.9, `${d.naam} in zwart-gat-zone`)
  }
  // Sgr A* ligt op de zwart-gat-grens (binnen 10%)
  const sgr = S.DINGEN.find(d => d.naam.startsWith('Sagittarius'))
  assert.ok(Math.abs(sgr.r / S.zwartGatGrens(sgr.m) - 1) < 0.1)
  // Aarde als zwart gat ≈ 9 mm, zon ≈ 3 km (genoemd in de uitleg)
  assert.ok(Math.abs(S.zwartGatGrens(5.972e24) - 0.00887) < 0.0005)
  assert.ok(Math.abs(S.zwartGatGrens(1.989e30) - 2954) < 30)
})

t('Calabi-Yau-punten voldoen aan z1^5 + z2^5 = 1', () => {
  const p5 = ([a, b]) => { let r = [1, 0]; for (let i = 0; i < 5; i++) r = [r[0] * a - r[1] * b, r[0] * b + r[1] * a]; return r }
  for (let k1 = 0; k1 < 5; k1++) for (let k2 = 0; k2 < 5; k2++) for (const [x, y] of [[-0.9, 0.1], [0, 0.7], [0.5, 1.4], [0.99, 1.5]]) {
    const { z1, z2 } = S.cyPunt(5, k1, k2, x, y)
    const a = p5(z1), b = p5(z2)
    assert.ok(Math.abs(a[0] + b[0] - 1) < 1e-9 && Math.abs(a[1] + b[1]) < 1e-9, `patch ${k1},${k2} @ ${x},${y}`)
  }
  assert.equal(S.calabiYau(5, 9).length, 25 * 81)
})

t('Cassini: één lus, dan twee', () => {
  assert.equal(S.cassini(0.5, 1).length, 1)
  const twee = S.cassini(1.3, 1)
  assert.equal(twee.length, 2)
  for (const lus of twee) {
    assert.ok(lus.length > 40)
    // geen grote sprongen tussen opeenvolgende punten: de lus is netjes gesloten
    for (let i = 1; i < lus.length; i++) assert.ok(Math.hypot(lus[i][0] - lus[i - 1][0], lus[i][1] - lus[i - 1][1]) < 0.35)
  }
  assert.equal(S.broekRand(0.5, 1).binnen, null)
  assert.ok(S.broekRand(1.3, 1).binnen > 0)
})

t('snaren: vaste uiteinden en de juiste buiken', () => {
  for (let k = 1; k <= 6; k++) {
    assert.ok(Math.abs(S.openSnaar(k, 0, 0.3)) < 1e-12 && Math.abs(S.openSnaar(k, 1, 0.3)) < 1e-9)
    // gesloten snaar: n buiken rond de lus → cos(nθ) heeft 2n tekenwisselingen
    let w = 0, v = S.geslotenSnaar(k, 0.001, 0)
    for (let i = 1; i <= 720; i++) { const x = S.geslotenSnaar(k, 0.001 + i * Math.PI / 360, 0); if (Math.sign(x) !== Math.sign(v)) w++; v = x }
    assert.equal(w, 2 * k)
  }
})

t('bruggen verwijzen naar bestaande theorieën', () => {
  const ids = new Set(S.THEORIEEN.map(t => t.id))
  for (const b of S.BRUGGEN) assert.ok(ids.has(b.a) && ids.has(b.b))
})

console.log(`\n${n} tests geslaagd`)
