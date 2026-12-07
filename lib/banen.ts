// lib/banen.ts — Kepler-banen in de browser voor /leren/asteroiden/.
//
// Twee-lichamenbenadering: goed genoeg om banen te tekenen en posities op
// een paar weken na de epoch te schatten. Niet bedoeld voor precieze
// voorspellingen (daar rekent JPL met storingen door planeten).

export type Baan = {
  a: number   // halve lange as (AE)
  e: number   // excentriciteit
  i: number   // inclinatie (graden)
  om: number  // lengte klimmende knoop (graden)
  w: number   // argument perihelium (graden)
  ma: number  // middelbare anomalie op epoch (graden)
  ep: number  // epoch (Juliaanse dag, TDB)
}

export type Vec = { x: number; y: number; z: number }

const RAD = Math.PI / 180
/** Gaussische zwaartekrachtconstante in graden per dag (voor a in AE). */
const K_GRAAD = 0.9856076686

export const AE_KM = 149_597_870.7
export const MAAN_KM = 384_400
export const AE_IN_MAAN = AE_KM / MAAN_KM // ≈ 389,2

export function jd(d: Date): number {
  return d.getTime() / 86_400_000 + 2_440_587.5
}
export function datumVanJd(j: number): Date {
  return new Date((j - 2_440_587.5) * 86_400_000)
}

/** Omlooptijd in dagen. */
export function periode(a: number): number {
  return 360 / (K_GRAAD / Math.pow(a, 1.5))
}

function kepler(M: number, e: number): number {
  // M in radialen; Newton-Raphson, start bij M (of π voor hoge e).
  let E = e < 0.8 ? M : Math.PI
  for (let k = 0; k < 30; k++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
    E -= d
    if (Math.abs(d) < 1e-12) break
  }
  return E
}

/** Draai een punt in het baanvlak naar heliocentrische ecliptica-coördinaten. */
function draai(xp: number, yp: number, b: Baan): Vec {
  const O = b.om * RAD, w = b.w * RAD, i = b.i * RAD
  const cO = Math.cos(O), sO = Math.sin(O), cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(i), si = Math.sin(i)
  return {
    x: (cO * cw - sO * sw * ci) * xp + (-cO * sw - sO * cw * ci) * yp,
    y: (sO * cw + cO * sw * ci) * xp + (-sO * sw + cO * cw * ci) * yp,
    z: (sw * si) * xp + (cw * si) * yp,
  }
}

/** Positie (AE) op Juliaanse dag t. */
export function positie(b: Baan, t: number): Vec {
  const n = K_GRAAD / Math.pow(b.a, 1.5)
  let M = (b.ma + n * (t - b.ep)) % 360
  if (M < 0) M += 360
  const E = kepler(M * RAD, b.e)
  const xp = b.a * (Math.cos(E) - b.e)
  const yp = b.a * Math.sqrt(1 - b.e * b.e) * Math.sin(E)
  return draai(xp, yp, b)
}

/** De hele baan als lijst punten (voor tekenen). */
export function baanPunten(b: Baan, stappen = 240): Vec[] {
  const uit: Vec[] = []
  for (let k = 0; k <= stappen; k++) {
    const E = (k / stappen) * 2 * Math.PI
    const xp = b.a * (Math.cos(E) - b.e)
    const yp = b.a * Math.sqrt(1 - b.e * b.e) * Math.sin(E)
    uit.push(draai(xp, yp, b))
  }
  return uit
}

export function afstand(p: Vec, q: Vec): number {
  return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)
}

/* ── Planeten ───────────────────────────────────────────────────────────
   Benaderde elementen van JPL (Standish, geldig 1800–2050), epoch J2000,
   met lineaire veranderingen per eeuw. Omgezet naar het Baan-formaat. */

type Planeetrij = [string, number, number, number, number, number, number, number, number, number, number, number, number]
// naam, a, e, I, L, ϖ, Ω, en de veranderingen per eeuw in dezelfde volgorde
const PLANEET_ELEMENTEN: Planeetrij[] = [
  ['Mercurius', 0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  ['Venus',     0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
  ['Aarde',     1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0],
  ['Mars',      1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  ['Jupiter',   5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
]

export type PlaneetNaam = 'Mercurius' | 'Venus' | 'Aarde' | 'Mars' | 'Jupiter'
export const PLANEETNAMEN = PLANEET_ELEMENTEN.map(r => r[0]) as PlaneetNaam[]

export function planeetBaan(naam: PlaneetNaam, t: number): Baan {
  const r = PLANEET_ELEMENTEN.find(p => p[0] === naam)!
  const T = (t - 2_451_545.0) / 36525
  const a = r[1] + r[7] * T, e = r[2] + r[8] * T, I = r[3] + r[9] * T
  const L = r[4] + r[10] * T, varpi = r[5] + r[11] * T, Om = r[6] + r[12] * T
  return { a, e, i: I, om: Om, w: varpi - Om, ma: L - varpi, ep: t }
}

export function planeetPositie(naam: PlaneetNaam, t: number): Vec {
  return positie(planeetBaan(naam, t), t)
}

/* ── Fysica ─────────────────────────────────────────────────────────────── */

/** Diameter (meter) uit absolute magnitude H en albedo p. */
export function diameterUitH(H: number, albedo = 0.14): number {
  return (1329 / Math.sqrt(albedo)) * Math.pow(10, -H / 5) * 1000
}

/** Bandbreedte: donker (0,05) tot licht (0,25) oppervlak. */
export function diameterBereik(H: number): [number, number] {
  return [diameterUitH(H, 0.25), diameterUitH(H, 0.05)]
}

/**
 * Schijnbare helderheid met het H,G-systeem (G = 0,15).
 * r = afstand tot de zon, d = afstand tot de aarde (beide AE), fase in graden.
 */
export function schijnbareMagnitude(H: number, r: number, d: number, faseGraden: number): number {
  const a = faseGraden * RAD
  const G = 0.15
  const t = Math.tan(a / 2)
  const phi1 = Math.exp(-3.33 * Math.pow(t, 0.63))
  const phi2 = Math.exp(-1.87 * Math.pow(t, 1.22))
  const fase = (1 - G) * phi1 + G * phi2
  return H + 5 * Math.log10(r * d) - 2.5 * Math.log10(Math.max(fase, 1e-6))
}

/** Hoek zon-object-aarde (graden) uit heliocentrische posities. */
export function faseHoek(obj: Vec, aarde: Vec): number {
  const naarZon = { x: -obj.x, y: -obj.y, z: -obj.z }
  const naarAarde = { x: aarde.x - obj.x, y: aarde.y - obj.y, z: aarde.z - obj.z }
  const dot = naarZon.x * naarAarde.x + naarZon.y * naarAarde.y + naarZon.z * naarAarde.z
  const n = Math.hypot(naarZon.x, naarZon.y, naarZon.z) * Math.hypot(naarAarde.x, naarAarde.y, naarAarde.z)
  return Math.acos(Math.min(1, Math.max(-1, dot / n))) / RAD
}

/** Inslagenergie in kiloton TNT. diameter in m, dichtheid in kg/m³, snelheid in km/s. */
export function inslagKiloton(diameterM: number, dichtheid: number, kms: number): number {
  const r = diameterM / 2
  const massa = dichtheid * (4 / 3) * Math.PI * r * r * r
  const joule = 0.5 * massa * (kms * 1000) ** 2
  return joule / 4.184e12
}
