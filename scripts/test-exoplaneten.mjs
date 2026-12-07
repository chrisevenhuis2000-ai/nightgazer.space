// scripts/test-exoplaneten.mjs
// Exoplaneetzoeker (lib/exoplaneten.ts): klopt het rekenwerk achter de
// planeetkaart, en geeft de echte dataset zinnige antwoorden?
import assert from 'assert/strict'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import ts from 'typescript'

const hier = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'exo-'))
const js = ts.transpileModule(fs.readFileSync(path.join(hier, '../lib/exoplaneten.ts'), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText
fs.writeFileSync(path.join(tmp, 'exoplaneten.mjs'), js)
const X = await import(pathToFileURL(path.join(tmp, 'exoplaneten.mjs')).href)
const { VELDEN, compact } = await import(pathToFileURL(path.join(hier, 'update-exoplaneten.mjs')).href)

// 1. De zon als ster: lichtkracht 1, bewoonbare zone rond 1 AE.
{
  const zon = { sterStraal: 1, sterTemp: 5772 }
  assert.equal(X.lichtkracht(zon), 1)
  const [b, u] = X.bewoonbareZone(zon)
  assert.ok(b < 1 && u > 1 && u < 2, `zone ${b}-${u}`)
}

// 2. Zichtbaarheid vanuit Nederland.
assert.equal(Math.round(X.maxHoogte(89.26)), 53)        // Poolster
assert.ok(X.maxHoogte(-60) < 0)                          // Alpha Centauri komt nooit op
assert.equal(X.zicht(4.7).k, 'oog')
assert.equal(X.zicht(8).k, 'kijker')
assert.equal(X.zicht(11).k, 'telescoop')
assert.equal(X.zicht(16).k, 'groot')

// 3. Beste maand: Orion (RA ~84°) is een winterbeeld, Lier/Wega (RA ~279°) een zomerbeeld.
assert.ok(['januari', 'februari'].includes(X.besteMaand(84)), X.besteMaand(84))
assert.ok(['juli', 'augustus'].includes(X.besteMaand(279)), X.besteMaand(279))

// 4. Teksten.
assert.equal(X.lichtjaarTekst(1.3), '4,2 lichtjaar')
assert.equal(X.periodeTekst(0.5), '12 uur')
assert.equal(X.periodeTekst(4333), '12 jaar'); assert.equal(X.periodeTekst(1000), '2,7 jaar')
assert.equal(X.jaartalTekst(-450), '450 v.Chr.')

// 5. De velden van het updatescript passen op lees().
const rij = { pl_name: 'Test b', hostname: 'Test', discoverymethod: 'Transit', disc_year: 2020, pl_rade: 1.1, pl_insol: 0.8 }
const p = X.lees({ bron: '', bijgewerkt: '', velden: VELDEN.map(v => v[0]), rijen: compact([rij]) })[0]
assert.equal(p.naam, 'Test b'); assert.equal(p.straal, 1.1); assert.ok(X.lijktOpAarde(p))

// 6. De echte dataset (als die er is).
const bestand = path.join(hier, '../public/data/exoplaneten.json')
if (fs.existsSync(bestand)) {
  const ps = X.lees(JSON.parse(fs.readFileSync(bestand, 'utf8')))
  assert.ok(ps.length > 5000, `${ps.length} planeten`)
  const dichtst = X.sorteer(ps, 'afstand')[0]
  assert.match(dichtst.ster, /Proxima|Barnard|Centauri/, dichtst.ster)
  const aarde = ps.filter(X.lijktOpAarde)
  assert.ok(aarde.length > 10 && aarde.length < 200, `${aarde.length} aardachtig`)
  const zelf = ps.filter(X.zelfTeZien)
  assert.ok(zelf.length > 50, `${zelf.length} zelf te zien`)
  console.log(`dataset: ${ps.length} planeten, dichtstbij ${dichtst.naam}, ${aarde.length} aardachtig (${aarde.slice(0, 6).map(p => p.naam).join(', ')}), ${zelf.length} met ster zelf te zien, ${ps.filter(p => p.vmag != null && p.vmag <= 5.5 && X.maxHoogte(p.dec) >= 15).length} met blote oog`)
}
console.log('exoplaneten: alle tests geslaagd')
assert.deepEqual(X.sterInBeeld('ups And'), { beeld: 'Andromeda', naam: 'Titawin' })
assert.deepEqual(X.sterInBeeld('tau Boo'), { beeld: 'Ossenhoeder', naam: 'Tau Boo' })
assert.equal(X.sterInBeeld('51 Peg').beeld, 'Pegasus')
assert.equal(X.sterInBeeld('HD 209458'), null)
assert.equal(X.sterInBeeld('Kepler-22'), null)
console.log('sterrenbeelden: ok')
