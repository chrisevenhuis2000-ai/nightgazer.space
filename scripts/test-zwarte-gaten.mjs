// scripts/test-zwarte-gaten.mjs
// Leertool zwarte gaten (lib/zwarte-gaten.ts): klopt de natuurkunde achter de
// figuren met bekende waarden uit de literatuur?
import assert from 'assert/strict'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import ts from 'typescript'

const hier = path.dirname(fileURLToPath(import.meta.url))
const bron = fs.readFileSync(path.join(hier, '../lib/zwarte-gaten.ts'), 'utf8')
const js = ts.transpileModule(bron, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText
const Z = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'))

let n = 0
const dicht = (a, b, rel, m) => { assert.ok(Math.abs(a - b) <= Math.abs(b) * rel, `${m}: ${a} ≉ ${b}`); n++ }
const ok = (c, m) => { assert.ok(c, m); n++ }

// Schwarzschildstraal: zon ≈ 2,95 km, aarde ≈ 8,87 mm
dicht(Z.rs(Z.M_ZON), 2954, 0.01, 'rs zon')
dicht(Z.rs(5.972e24), 0.00887, 0.01, 'rs aarde')
// Ontsnappingssnelheid aarde 11,2 km/s, en precies c op rs
dicht(Z.vOntsnap(5.972e24, 6.371e6), 11186, 0.01, 'v aarde')
dicht(Z.vOntsnap(Z.M_ZON, Z.rs(Z.M_ZON)), Z.C, 1e-9, 'v op rs')
// Tijdrek op de binnenste stabiele baan (3 rs): factor √(2/3)
dicht(Z.tijdFactor(3), Math.sqrt(2 / 3), 1e-9, 'tijd ISCO')
// Hawking: 1 zonsmassa ≈ 6,17e-8 K
dicht(Z.hawkingT(Z.M_ZON), 6.17e-8, 0.01, 'Hawking T')
// Afbuiging: zwak veld ≈ 2 rs / b (+ hogere orde), sterk veld bekend
dicht(Z.afbuiging(1000), 2 / 1000, 0.01, 'afbuiging zwak veld')
ok(Z.afbuiging(2.59) === null, 'binnen kritieke b wordt licht ingevangen')
ok(Z.afbuiging(2.6) > 2 * Math.PI, 'vlak bij de grens: meer dan een rondje')
dicht(Z.B_KRITIEK, 2.598, 0.001, 'kritieke b')
// Lichtbaan in x,y: vangt in en ontsnapt aan dezelfde kant van de grens
ok(Z.lichtbaan(2.4).gevangen, 'lichtbaan 2,4 gevangen')
ok(!Z.lichtbaan(2.8).gevangen, 'lichtbaan 2,8 ontsnapt')
// Beeld-tabel: een straal ver weg buigt na ~π terug naar oneindig
const t = Z.maakTabel(16, 0.02, 0.01, 3.4 * Math.PI)
ok(Z.uOp(t, 12, Math.PI / 2) > 0, 'b=12 is op φ=π/2 nog onderweg')
ok(Z.uOp(t, 12, 3.6) < 0, 'b=12 is na φ≈π weer weg')
ok(Z.uOp(t, 2, 3) === 1, 'b=2 is ingevangen')
// Catalogus: elke regel heeft een bron
ok(Z.BEKEND.every(b => b.bronUrl.startsWith('https://') && b.massa > 0 && b.afstand > 0), 'catalogus compleet')

console.log(`test-zwarte-gaten: ${n} controles geslaagd`)
