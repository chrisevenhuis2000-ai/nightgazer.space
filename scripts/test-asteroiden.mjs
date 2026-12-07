// Test voor scripts/update-asteroiden.mjs met nep-antwoorden (geen netwerk).
import assert from 'node:assert/strict'
import { bouw, cadDatum, vuurbol, sbdbObject } from './update-asteroiden.mjs'

assert.equal(cadDatum('2026-Dec-07 03:34'), '2026-12-07T03:34:00Z')
assert.equal(cadDatum('rommel'), null)

const v = vuurbol({ date: '2026-10-04 03:14:45', 'impact-e': '0.18', lat: '41.8', 'lat-dir': 'S', lon: '173.1', 'lon-dir': 'W', alt: '26.9', vel: null })
assert.deepEqual([v.lat, v.lon, v.kt, v.kms], [-41.8, -173.1, 0.18, null])

const sbdb = {
  object: { fullname: '99942 Apophis (2004 MN4)', des: '99942', pha: true, orbit_class: { code: 'ATE' } },
  orbit: { moid: '.000114', epoch: '2461200.5', elements: [
    { name: 'e', value: '.19' }, { name: 'a', value: '.922' }, { name: 'i', value: '3.34' },
    { name: 'om', value: '203.9' }, { name: 'w', value: '126.7' }, { name: 'ma', value: '175.3' }] },
  phys_par: [{ name: 'H', value: '19.09' }, { name: 'diameter', value: '.34' }],
}
const o = sbdbObject(sbdb)
assert.equal(o.klasse, 'ATE'); assert.equal(o.baan.a, 0.922); assert.equal(o.diam, 0.34); assert.equal(o.pha, true)

const cad = { fields: ['des', 'orbit_id', 'jd', 'cd', 'dist', 'dist_min', 'dist_max', 'v_rel', 'v_inf', 't_sigma_f', 'h', 'diameter', 'diameter_sigma', 'fullname'],
  data: [['2026 XF1', '2', '2461381.6', '2026-Dec-07 03:34', '0.0013', '0.0013', '0.0013', '10.4', '10.2', '< 00:01', '28.5', null, null, '       (2026 XF1)']] }
const gevraagd = []
const data = await bouw(async pad => {
  gevraagd.push(pad)
  if (pad.startsWith('/cad.api')) return cad
  if (pad.startsWith('/sbdb.api')) return sbdb
  if (pad.startsWith('/sentry.api')) return { data: [{ des: 'x', fullname: 'x', ip: '1e-4', ps_cum: '-3', ts_max: '0', h: '25', diameter: '0.03', range: '2030-2040', n_imp: '3', v_inf: '8' }] }
  if (pad.startsWith('/fireball.api')) throw new Error('HTTP 403')
}, new Date('2026-12-07T12:00:00Z'))

assert.equal(data.naderingen.length, 1)
assert.equal(data.naderingen[0].naam, '(2026 XF1)')
assert.equal(data.sentry.length, 1)
assert.deepEqual(data.vuurbollen, [], 'een falende bron breekt de rest niet')
assert.ok(data.objecten['2026 XF1'] && data.objecten['99942'])
assert.ok(gevraagd.some(p => p.includes('full-prec=true')), 'banen in volle precisie')
assert.ok(gevraagd[0].includes('date-min=2026-11-30') && gevraagd[0].includes('date-max=2027-01-18'))
console.log('test-asteroiden: alles goed')
