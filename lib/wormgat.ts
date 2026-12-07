/* ══════════════════════════════════════════════════════════════════════════
   Wormgaten: de rekenkern achter /leren/wormgaten/.

   Alles hier is gewone natuurkunde die in de browser draait:

   - Lichtstralen door een Ellis-wormgat (Ellis 1973; ook het uitgangspunt van
     het wormgat in Interstellar, James e.a. 2015). De ruimte is
         ds² = −c²dt² + dl² + (b₀² + l²)(dθ² + sin²θ dφ²)
     met l de afstand door de keel (l > 0: onze kant, l < 0: de overkant) en
     b₀ de straal van de keel. We rekenen in eenheden van b₀, dus b₀ = 1.
   - De ruwe schatting van de negatieve massa die een doorkruisbaar wormgat
     nodig heeft (Visser 1989: ordegrootte −c²·a/G voor een keel met straal a).
   - Tijdrek van een reizende opening (speciale relativiteit).
   - De Einstein-Rosenbrug die dichtknijpt (Fuller & Wheeler 1962): de straal
     van de keel volgt een cycloïde in de eigen tijd.
   ══════════════════════════════════════════════════════════════════════════ */

export const C = 299_792_458            // m/s
export const G = 6.674_30e-11           // m³ kg⁻¹ s⁻²
export const LICHTJAAR = 9.460_730_472_580_8e15 // m

/* ── 1. Lichtstralen ─────────────────────────────────────────────────────── */

/** Uitkomst van één lichtstraal, afhankelijk van de hoek met "vooruit". */
export type Straal = {
  /** Aan welke kant de straal uiteindelijk naar het oneindige gaat. */
  kant: 'hier' | 'daar' | 'gevangen'
  /** Totale draaihoek om de keel, tot in het oneindige (radialen). */
  phi: number
}

/**
 * Volg één lichtstraal vanaf een camera op plek `l0` (in keelstralen), die een
 * hoek `alfa` maakt met de kijkrichting "vooruit" (naar kleinere l, dus naar de
 * keel toe zolang je aan onze kant staat).
 *
 * Bewaard blijft de impactparameter b = r·sin(alfa). De straal volgt
 *   dl/dλ = p,  dp/dλ = b²·l / r⁴,  dφ/dλ = b / r²,  met r² = 1 + l².
 */
export function volgStraal(l0: number, alfa: number, lMax = 60): Straal {
  const r0 = Math.hypot(1, l0)
  const b = r0 * Math.sin(alfa)
  let l = l0
  let p = -Math.cos(alfa)
  let phi = 0
  const grens = Math.max(lMax, Math.abs(l0) * 2 + 20)

  const f = (l: number, p: number): [number, number, number] => {
    const r2 = 1 + l * l
    return [p, (b * b * l) / (r2 * r2), b / r2]
  }

  for (let stap = 0; stap < 4000; stap++) {
    if (Math.abs(l) > grens) {
      // Het laatste stukje naar het oneindige gaat (bijna) rechtdoor.
      phi += Math.asin(Math.min(1, b / Math.hypot(1, l)))
      return { kant: l > 0 ? 'hier' : 'daar', phi }
    }
    const h = 0.04 * Math.hypot(1, l)
    const [k1l, k1p, k1f] = f(l, p)
    const [k2l, k2p, k2f] = f(l + (h / 2) * k1l, p + (h / 2) * k1p)
    const [k3l, k3p, k3f] = f(l + (h / 2) * k2l, p + (h / 2) * k2p)
    const [k4l, k4p, k4f] = f(l + h * k3l, p + h * k3p)
    l   += (h / 6) * (k1l + 2 * k2l + 2 * k3l + k4l)
    p   += (h / 6) * (k1p + 2 * k2p + 2 * k3p + k4p)
    phi += (h / 6) * (k1f + 2 * k2f + 2 * k3f + k4f)
  }
  return { kant: 'gevangen', phi }
}

/**
 * Een tabel met de uitkomst voor elke hoek tussen 0 en π. Per beeldje is de
 * tabel genoeg: elke pixel hoeft dan alleen nog maar op te zoeken.
 */
export type Straaltabel = { n: number; kant: Int8Array; phi: Float32Array }

export function straaltabel(l0: number, n = 1200): Straaltabel {
  const kant = new Int8Array(n)
  const phi = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const alfa = (i / (n - 1)) * Math.PI
    const s = volgStraal(l0, alfa)
    kant[i] = s.kant === 'hier' ? 1 : s.kant === 'daar' ? -1 : 0
    phi[i] = s.phi
  }
  return { n, kant, phi }
}

/**
 * Hoe groot de keel lijkt vanaf afstand l0: de hoek waaronder je de andere
 * kant ziet. Stralen met b < 1 gaan erdoor, dus sin(hoek) = 1 / r0.
 */
export function keelHoek(l0: number): number {
  return Math.asin(Math.min(1, 1 / Math.hypot(1, l0)))
}

/* ── 2. De twee sterrenhemels ───────────────────────────────────────────── */

export type Hemel = { w: number; h: number; px: Uint32Array }

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** RGBA-waarde in de bytevolgorde van ImageData (little endian). */
export function rgba(r: number, g: number, b: number): number {
  return (255 << 24) | (Math.min(255, b | 0) << 16) | (Math.min(255, g | 0) << 8) | Math.min(255, r | 0)
}

/** Vloeiende ruis op de bol (een paar sinusgolven), genoeg voor nevels. */
const golfCache = new Map<number, Float64Array>()
function golven(x: number, y: number, z: number, seed: number): number {
  let c = golfCache.get(seed)
  if (!c) {
    const r = rng(seed)
    c = new Float64Array(6 * 8)
    for (let q = 0; q < c.length; q++) c[q] = (q % 8 === 3 || q % 8 === 7) ? r() * 6.28 : r() * 2 - 1
    golfCache.set(seed, c)
  }
  let v = 0, a = 1, som = 0
  for (let k = 0; k < 6; k++) {
    const f = 1.5 * 2 ** k, o = k * 8
    v += a * (Math.sin(f * (c[o] * x + c[o + 1] * y + c[o + 2] * z) + c[o + 3])
            + Math.sin(f * (c[o + 4] * x + c[o + 5] * y + c[o + 6] * z) + c[o + 7])) / 2
    som += a
    a *= 0.55
  }
  return v / som
}

/**
 * Een sterrenhemel als equirectangulair beeld (lengte × breedte).
 * 'hier' is onze hemel: koel en blauw met een Melkweg-band.
 * 'daar' is de overkant: een warme nevel en een spiraalstelsel, zodat je in
 * één oogopslag ziet door welke kant je kijkt.
 */
export function maakHemel(kant: 'hier' | 'daar', w = 1024, raster = false): Hemel {
  const h = w / 2
  const px = new Uint32Array(w * h)
  const rnd = rng(kant === 'hier' ? 7 : 1987)
  const R = new Float32Array(w * h), Gc = new Float32Array(w * h), B = new Float32Array(w * h)

  for (let j = 0; j < h; j++) {
    const lat = (0.5 - (j + 0.5) / h) * Math.PI
    for (let i = 0; i < w; i++) {
      const lon = ((i + 0.5) / w) * 2 * Math.PI - Math.PI
      const x = Math.cos(lat) * Math.cos(lon), y = Math.cos(lat) * Math.sin(lon), z = Math.sin(lat)
      const k = j * w + i
      if (kant === 'hier') {
        // Grondtoon: het archiefblauw van de site.
        R[k] = 12; Gc[k] = 15; B[k] = 32
        // Melkweg: een band rond een scheve grote cirkel, met donkere stofwolken.
        const nb = 0.36 * x - 0.2 * y + 0.91 * z
        const band = Math.exp(-(nb * nb) / 0.018)
        const stof = 0.55 + 0.45 * golven(x, y, z, 11)
        const gloed = band * Math.max(0, stof) * (0.75 + 0.25 * golven(x, y, z, 5))
        R[k] += 70 * gloed; Gc[k] += 88 * gloed; B[k] += 128 * gloed
      } else {
        R[k] = 22; Gc[k] = 12; B[k] = 20
        // Warme nevel rond één richting, rafelig door de ruis.
        const d = 0.8 * x + 0.35 * y + 0.48 * z
        const kern = Math.max(0, d - 0.1) / 0.9
        const n = 0.5 + 0.5 * golven(x, y, z, 21)
        const neb = Math.pow(kern, 1.6) * n * n
        R[k] += 290 * neb; Gc[k] += 120 * neb; B[k] += 80 * neb
        const n2 = Math.max(0, golven(x, y, z, 33))
        R[k] += 40 * n2 * kern; Gc[k] += 70 * n2 * kern; B[k] += 120 * n2 * kern
      }
    }
  }

  // Sterren: veel zwakke, een paar heldere. In de Melkweg dichter opeen.
  const aantal = kant === 'hier' ? 5200 : 6400
  for (let s = 0; s < aantal; s++) {
    const u = rnd() * 2 - 1, th = rnd() * 2 * Math.PI
    const x = Math.sqrt(1 - u * u) * Math.cos(th), y = Math.sqrt(1 - u * u) * Math.sin(th), z = u
    if (kant === 'hier') {
      const nb = 0.36 * x - 0.2 * y + 0.91 * z
      if (Math.abs(nb) > 0.25 && rnd() < 0.55) continue
    }
    const lat = Math.asin(z), lon = Math.atan2(y, x)
    const ci = Math.floor(((lon + Math.PI) / (2 * Math.PI)) * w) % w
    const cj = Math.min(h - 1, Math.floor((0.5 - lat / Math.PI) * h))
    const hel = Math.pow(rnd(), 7) * 255 + 30
    const tint = rnd()
    const [tr, tg, tb] = kant === 'hier'
      ? (tint < 0.7 ? [0.8, 0.88, 1] : tint < 0.92 ? [1, 1, 1] : [1, 0.85, 0.7])
      : (tint < 0.6 ? [1, 0.82, 0.62] : tint < 0.85 ? [1, 1, 0.95] : [0.75, 0.85, 1])
    // Breedte groeit naar de polen, zodat een ster op het beeld rond blijft.
    const sx = Math.max(1, Math.round(1 / Math.max(0.15, Math.cos(lat))))
    const groot = hel > 200 ? 1 : 0
    for (let dj = -groot; dj <= groot; dj++) {
      for (let di = -sx * (groot + 1) + 1; di <= sx * (groot + 1) - 1; di++) {
        const jj = cj + dj
        if (jj < 0 || jj >= h) continue
        const k = jj * w + ((ci + di + w) % w)
        const zwak = dj === 0 && Math.abs(di) < sx ? 1 : (dj === 0 || Math.abs(di) < sx) ? 0.3 : 0.06
        R[k] += hel * tr * zwak; Gc[k] += hel * tg * zwak; B[k] += hel * tb * zwak
      }
    }
  }

  // Een spiraalstelsel aan de overkant, als herkenningspunt.
  if (kant === 'daar') {
    const cx = 0.62, cy = -0.66, cz = -0.42 // richting van het stelsel
    for (let j = 0; j < h; j++) {
      const lat = (0.5 - (j + 0.5) / h) * Math.PI
      for (let i = 0; i < w; i++) {
        const lon = ((i + 0.5) / w) * 2 * Math.PI - Math.PI
        const x = Math.cos(lat) * Math.cos(lon), y = Math.cos(lat) * Math.sin(lon), z = Math.sin(lat)
        const dot = x * cx + y * cy + z * cz
        if (dot < 0.96) continue
        // Plat vlak rond de richting: twee assen loodrecht erop.
        const ux = -cy, uy = cx, uz = 0
        const un = Math.hypot(ux, uy, uz)
        const vx = cy * uz - cz * uy, vy = cz * ux - cx * uz, vz = cx * uy - cy * ux
        const a = (x * ux + y * uy + z * uz) / un / 0.2
        const bb = (x * vx + y * vy + z * vz) / un / 0.09
        const rr = Math.hypot(a, bb)
        const hoek = Math.atan2(bb, a)
        const arm = 0.5 + 0.5 * Math.cos(2 * hoek - 5 * rr)
        const licht = Math.exp(-rr * 3.2) * (0.6 + 0.4 * arm) + Math.exp(-rr * rr * 60)
        const k = j * w + i
        R[k] += 255 * licht; Gc[k] += 225 * licht; B[k] += 190 * licht
      }
    }
  }

  // Optioneel raster: lengte- en breedtelijnen, om de vervorming te zien.
  if (raster) {
    const [lr, lg, lb] = kant === 'hier' ? [120, 170, 220] : [230, 160, 90]
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const opLengte = i % (w / 24) < 1.2
        const opBreedte = j % (h / 12) < 1.2
        if (!opLengte && !opBreedte) continue
        const k = j * w + i
        R[k] = R[k] * 0.4 + lr * 0.6; Gc[k] = Gc[k] * 0.4 + lg * 0.6; B[k] = B[k] * 0.4 + lb * 0.6
      }
    }
  }

  for (let k = 0; k < w * h; k++) px[k] = rgba(R[k], Gc[k], B[k])
  return { w, h, px }
}

/** Zacht uitlezen tussen vier beeldpunten, zodat sterren niet blokkerig worden. */
function bilineair(hemel: Hemel, fx: number, fy: number): number {
  const { w, h, px } = hemel
  const x0 = Math.floor(fx), y0 = Math.floor(fy)
  const tx = fx - x0, ty = fy - y0
  const xa = ((x0 % w) + w) % w, xb = (xa + 1) % w
  const ya = Math.max(0, Math.min(h - 1, y0)), yb = Math.max(0, Math.min(h - 1, y0 + 1))
  const a = px[ya * w + xa], b = px[ya * w + xb], c = px[yb * w + xa], d = px[yb * w + xb]
  const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty
  const r = (a & 255) * w00 + (b & 255) * w10 + (c & 255) * w01 + (d & 255) * w11
  const g = ((a >>> 8) & 255) * w00 + ((b >>> 8) & 255) * w10 + ((c >>> 8) & 255) * w01 + ((d >>> 8) & 255) * w11
  const bl = ((a >>> 16) & 255) * w00 + ((b >>> 16) & 255) * w10 + ((c >>> 16) & 255) * w01 + ((d >>> 16) & 255) * w11
  return rgba(r, g, bl)
}

/* ── 3. Het uitzicht tekenen ────────────────────────────────────────────── */

export type Kijk = {
  /** Draaiing om de verticale as (radialen); 0 = recht naar de keel. */
  yaw: number
  /** Omhoog of omlaag kijken (radialen). */
  pitch: number
  /** Halve beeldhoek in horizontale richting (radialen). */
  fov: number
}

/**
 * Teken het uitzicht in `uit` (breedte w, hoogte h). De wereld-x-as wijst
 * "vooruit" door de keel. Voor elke pixel: bereken de hoek met die as, zoek
 * in de tabel op waar de straal eindigt, en lees de hemel van die kant uit.
 */
export function tekenUitzicht(
  uit: Uint32Array, w: number, h: number,
  tabel: Straaltabel, hier: Hemel, daar: Hemel, kijk: Kijk,
) {
  const cy = Math.cos(kijk.yaw), sy = Math.sin(kijk.yaw)
  const cp = Math.cos(kijk.pitch), sp = Math.sin(kijk.pitch)
  const schaal = Math.tan(kijk.fov) / (w / 2)
  const n1 = tabel.n - 1
  const zwart = rgba(0, 0, 0)

  for (let j = 0; j < h; j++) {
    const vy = -(j - h / 2 + 0.5) * schaal
    for (let i = 0; i < w; i++) {
      const vx = (i - w / 2 + 0.5) * schaal
      // Camerastraal (vooruit = x, rechts = y, omhoog = z), eerst pitch dan yaw.
      let x = 1, y = vx, z = vy
      const n = Math.hypot(x, y, z)
      x /= n; y /= n; z /= n
      const x1 = x * cp - z * sp, z1 = x * sp + z * cp
      const x2 = x1 * cy - y * sy, y2 = x1 * sy + y * cy
      x = x2; y = y2; z = z1

      const alfa = Math.acos(Math.max(-1, Math.min(1, x)))
      const psi = Math.atan2(z, y)
      const f = (alfa / Math.PI) * n1
      const i0 = Math.min(n1 - 1, Math.floor(f)), t = f - i0
      const k0 = tabel.kant[i0], k1 = tabel.kant[i0 + 1]
      const k = t < 0.5 ? k0 : k1
      if (k === 0 || k0 !== k1 && (k0 === 0 || k1 === 0)) { uit[j * w + i] = zwart; continue }
      const phi = k0 === k1 ? tabel.phi[i0] * (1 - t) + tabel.phi[i0 + 1] * t : (t < 0.5 ? tabel.phi[i0] : tabel.phi[i0 + 1])

      // Aan onze kant ligt de bron op π − φ vanaf "vooruit", aan de overkant op φ.
      const theta = k === 1 ? Math.PI - phi : phi
      const st = Math.sin(theta)
      const dx = Math.cos(theta), dy = st * Math.cos(psi), dz = st * Math.sin(psi)
      const hemel = k === 1 ? hier : daar
      const lat = Math.asin(Math.max(-1, Math.min(1, dz)))
      const lon = Math.atan2(dy, dx)
      uit[j * w + i] = bilineair(hemel, ((lon + Math.PI) / (2 * Math.PI)) * hemel.w - 0.5, (0.5 - lat / Math.PI) * hemel.h - 0.5)
    }
  }
}

/* ── 4. Exotische materie ───────────────────────────────────────────────── */

/**
 * Ruwe schatting van de negatieve massa voor een doorkruisbaar wormgat met
 * keelstraal a (meter): |M| ≈ c²·a / G (Visser 1989, ordegrootte). Voor een
 * meter is dat ongeveer 1,3 × 10²⁷ kg: zo'n 0,7 keer de massa van Jupiter.
 */
export function negatieveMassa(a: number): number {
  return (C * C * a) / G
}

/** Hemellichamen om de massa mee te vergelijken (kg). */
export const MASSAS: { naam: string; kg: number }[] = [
  { naam: 'de Mount Everest', kg: 1.6e14 },
  { naam: 'de Maan',          kg: 7.342e22 },
  { naam: 'de Aarde',         kg: 5.972e24 },
  { naam: 'Jupiter',          kg: 1.898e27 },
  { naam: 'de Zon',           kg: 1.989e30 },
  { naam: 'de Melkweg',       kg: 1.5e12 * 1.989e30 },
]

/** Het dichtstbijzijnde vergelijkingsobject en de verhouding ermee. */
export function vergelijk(kg: number): { naam: string; keer: number } {
  let beste = MASSAS[0]
  for (const m of MASSAS) if (m.kg <= kg * 3) beste = m
  return { naam: beste.naam, keer: kg / beste.kg }
}

/**
 * Het Casimir-effect is de enige negatieve energie die ooit is gemeten.
 * Tussen twee spiegels op afstand d is de energiedichtheid −π²ħc / (720 d⁴).
 * Geeft het volume (m³) aan zulke spiegelparen dat nodig is voor massa kg.
 */
export function casimirVolume(kg: number, d = 1e-6): number {
  const HBAR = 1.054_571_817e-34
  const dichtheid = (Math.PI ** 2 * HBAR * C) / (720 * d ** 4) // J/m³
  return (kg * C * C) / dichtheid
}

/* ── 5. Tijdreizen met een reizende opening ─────────────────────────────── */

export function gamma(v: number): number {
  return 1 / Math.sqrt(1 - v * v)
}

/**
 * Opening B reist met snelheid v (fractie van c) heen en terug, in totaal T
 * jaar volgens de klok bij opening A. B is daarna 'verschil' jaar jonger. Door
 * het wormgat zelf lopen de klokken gelijk, dus wie bij B naar binnen stapt,
 * komt zoveel jaar eerder bij A naar buiten.
 */
export function klokverschil(v: number, T: number): number {
  return T * (1 - 1 / gamma(v))
}

/* ── 6. De Einstein-Rosenbrug knijpt dicht ──────────────────────────────── */

/**
 * Straal van de keel in eenheden van de Schwarzschildstraal, als functie van
 * de parameter η ∈ [0, π] (Fuller & Wheeler 1962): r = ½(1 + cos η) bij
 * eigen tijd τ = ½(η + sin η). De brug gaat open bij η = −π, is op zijn
 * wijdst bij η = 0 en knijpt dicht bij η = π.
 */
export function brugOpCycloide(eta: number): { r: number; tau: number } {
  return { r: 0.5 * (1 + Math.cos(eta)), tau: 0.5 * (eta + Math.sin(eta)) }
}

/** Zoek η bij een eigen tijd τ ∈ [−π/2, π/2] (bisectie; τ stijgt met η). */
export function etaBijTau(tau: number): number {
  let lo = -Math.PI, hi = Math.PI
  for (let k = 0; k < 50; k++) {
    const m = (lo + hi) / 2
    if (brugOpCycloide(m).tau < tau) lo = m; else hi = m
  }
  return (lo + hi) / 2
}

/* ── Tekst ──────────────────────────────────────────────────────────────── */

const NL = new Intl.NumberFormat('nl-NL', { maximumSignificantDigits: 2 })

/** 1,3 × 10²⁷ in nette Nederlandse notatie. */
export function wetenschappelijk(x: number): string {
  if (x === 0) return '0'
  const e = Math.floor(Math.log10(Math.abs(x)))
  if (e >= -2 && e < 6) return NL.format(x)
  const m = x / 10 ** e
  const sup = String(e).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)] ?? '⁻').join('')
  return `${NL.format(m)} × 10${sup}`
}

/** Een lengte in meters als leesbare tekst. */
export function lengteTekst(m: number): string {
  if (m < 1) return `${NL.format(m * 100)} cm`
  if (m < 1000) return `${NL.format(m)} m`
  if (m < 1e9) return `${NL.format(m / 1000)} km`
  if (m < 0.05 * LICHTJAAR) return `${NL.format(m / 1.496e11)} AE`
  return `${NL.format(m / LICHTJAAR)} lichtjaar`
}
