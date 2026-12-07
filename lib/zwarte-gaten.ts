/* ══════════════════════════════════════════════════════════════════════════
   Leertool zwarte gaten — natuurkunde en gegevens (/leren/zwarte-gaten/)

   Alles hier rekent met een niet-draaiend (Schwarzschild) zwart gat. Echte
   zwarte gaten draaien bijna allemaal; waar dat het verhaal verandert, staat
   het in de tekst op de pagina. Getallen in de catalogus hebben een bron.
   ══════════════════════════════════════════════════════════════════════════ */

export const G = 6.674e-11          // m³ kg⁻¹ s⁻²
export const C = 299_792_458        // m/s
export const M_ZON = 1.989e30       // kg
export const HBAR = 1.0546e-34
export const KB = 1.3807e-23
export const JAAR = 3.156e7         // s
export const LJ = 9.4607e15         // m
export const AE = 1.496e11          // m
export const G_AARDE = 9.81         // m/s²

/** Schwarzschildstraal in meter. */
export const rs = (m: number) => (2 * G * m) / (C * C)

/** Ontsnappingssnelheid aan het oppervlak (Newton; bij R = rs precies c). */
export const vOntsnap = (m: number, r: number) => Math.sqrt((2 * G * m) / r)

/** Hoeveel trager een stilhangende klok op r loopt dan een klok ver weg. */
export const tijdFactor = (rOverRs: number) => Math.sqrt(Math.max(0, 1 - 1 / rOverRs))

/** Getijdenversnelling tussen hoofd en voeten (lengte L) op afstand r. */
export const getij = (m: number, r: number, L = 2) => (2 * G * m * L) / (r * r * r)

/** Afstand waarop het getijdenverschil a bereikt (m). */
export const getijAfstand = (m: number, a: number, L = 2) => Math.cbrt((2 * G * m * L) / a)

/** Hawking-temperatuur in kelvin. */
export const hawkingT = (m: number) => (HBAR * C ** 3) / (8 * Math.PI * G * m * KB)

/** Verdampingstijd in jaren (alleen fotonen en gravitonen; orde van grootte). */
export const verdampJaar = (m: number) => 2.1e67 * Math.pow(m / M_ZON, 3)

/* ── Getallen netjes in het Nederlands ─────────────────────────────────── */
export const nl = (n: number, d = 0) =>
  n.toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d })

const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' }
/** 1,2 × 10⁶ voor heel grote of heel kleine getallen, anders gewoon. */
export function wet(n: number, d = 1): string {
  if (n === 0 || !isFinite(n)) return String(n)
  const e = Math.floor(Math.log10(Math.abs(n)))
  if (e >= -2 && e < 6) return nl(n, e < 1 ? Math.max(d, 1 - e) : e < 3 ? d : 0)
  const m = n / Math.pow(10, e)
  return `${nl(m, d)} × 10${String(e).split('').map(c => SUP[c]).join('')}`
}

const WOORD: [number, string][] = [[1e12, 'biljoen'], [1e9, 'miljard'], [1e6, 'miljoen']]
/** "4,3 miljoen" / "6,5 miljard"; kleiner dan een miljoen gewoon met punten. */
export function woord(n: number, d = 1): string {
  for (const [v, w] of WOORD) if (n >= v && n < v * 1000) return `${nl(n / v, n / v < 10 ? d : 0)} ${w}`
  if (n >= 1e15) return wet(n, d)
  return nl(n, n < 10 ? d : 0)
}

/** Lengte in de handigste eenheid. */
export function lengte(m: number): string {
  if (m < 1e-6) return `${wet(m)} m`
  if (m < 0.01) return `${nl(m * 1000, m * 1000 < 1 ? 3 : 1)} mm`
  if (m < 1) return `${nl(m * 100, 1)} cm`
  if (m < 1000) return `${nl(m, m < 10 ? 1 : 0)} m`
  if (m < 0.05 * AE) return `${woord(m / 1000)} km`
  if (m < 0.5 * LJ) return `${nl(m / AE, m / AE < 10 ? 2 : 0)} AE`
  return `${woord(m / LJ)} lichtjaar`
}

/** Tijd in jaren, als woorden waar dat kan. */
export function duur(jaar: number): string {
  const s = jaar * JAAR
  if (s < 1) return `${wet(s)} seconde`
  if (s < 120) return `${nl(s, 0)} seconden`
  if (s < 7200) return `${nl(s / 60, 0)} minuten`
  if (s < 2 * 86400) return `${nl(s / 3600, 0)} uur`
  if (jaar < 2) return `${nl(s / 86400, 0)} dagen`
  if (jaar < 1e15) return `${woord(jaar)} jaar`
  return `${wet(jaar)} jaar`
}

/* ── Station 1: wat pers je samen? ─────────────────────────────────────── */
export type Voorwerp = { key: string; naam: string; massa: number; straal: number; uitleg: string }
export const VOORWERPEN: Voorwerp[] = [
  { key: 'jij',   naam: 'Jijzelf',  massa: 75,        straal: 0.5,      uitleg: 'een mens van 75 kilo' },
  { key: 'maan',  naam: 'De maan',  massa: 7.342e22,  straal: 1.7374e6, uitleg: 'onze maan' },
  { key: 'aarde', naam: 'De aarde', massa: 5.972e24,  straal: 6.371e6,  uitleg: 'de aarde' },
  { key: 'zon',   naam: 'De zon',   massa: M_ZON,     straal: 6.957e8,  uitleg: 'de zon' },
]

/* ── Station 7: bekende zwarte gaten ───────────────────────────────────── */
export type BekendGat = {
  naam: string
  massa: number        // zonsmassa's
  afstand: number      // lichtjaar
  soort: 'stellair' | 'superzwaar'
  waar: string
  /** Hoe we weten dat het er is. */
  hoe: string
  bron: string
  bronUrl: string
}

export const BEKEND: BekendGat[] = [
  { naam: 'Gaia BH1', massa: 9.6, afstand: 1560, soort: 'stellair', waar: 'Slangendrager',
    hoe: 'Een zonachtige ster draait er in 186 dagen omheen; Gaia mat het wiebelen.',
    bron: 'El-Badry e.a. 2023', bronUrl: 'https://doi.org/10.1093/mnras/stac3140' },
  { naam: 'Gaia BH3', massa: 33, afstand: 1926, soort: 'stellair', waar: 'Arend',
    hoe: 'Het zwaarste stellaire zwarte gat in onze Melkweg, ontdekt in de Gaia-gegevens (2024).',
    bron: 'Gaia Collaboration 2024', bronUrl: 'https://doi.org/10.1051/0004-6361/202449763' },
  { naam: 'Gaia BH2', massa: 8.9, afstand: 3800, soort: 'stellair', waar: 'Centaur',
    hoe: 'Een rode reus beschrijft er een baan van 1277 dagen omheen.',
    bron: 'El-Badry e.a. 2023', bronUrl: 'https://doi.org/10.1093/mnras/stad799' },
  { naam: 'A0620-00', massa: 6.6, afstand: 3500, soort: 'stellair', waar: 'Eenhoorn',
    hoe: 'Lichtte in 1975 fel op in röntgenstraling toen het gas van zijn begeleider opslokte.',
    bron: 'Cantrell e.a. 2010', bronUrl: 'https://doi.org/10.1088/0004-637X/710/2/1127' },
  { naam: 'Cygnus X-1', massa: 21.2, afstand: 7240, soort: 'stellair', waar: 'Zwaan',
    hoe: 'De eerste bron die algemeen als zwart gat werd aanvaard (jaren 70). Een blauwe superreus voedt het.',
    bron: 'Miller-Jones e.a. 2021', bronUrl: 'https://doi.org/10.1126/science.abb3363' },
  { naam: 'V404 Cygni', massa: 9, afstand: 7800, soort: 'stellair', waar: 'Zwaan',
    hoe: 'Had in 2015 een uitbarsting die je met een kleine röntgentelescoop kon volgen.',
    bron: 'Miller-Jones e.a. 2009', bronUrl: 'https://doi.org/10.1088/0004-637X/706/2/L230' },
  { naam: 'Sgr A*', massa: 4.3e6, afstand: 26_700, soort: 'superzwaar', waar: 'Schutter (centrum Melkweg)',
    hoe: 'Sterren rond het centrum draaien er in jaren omheen. Nobelprijs 2020 voor Genzel en Ghez.',
    bron: 'GRAVITY Collaboration 2022', bronUrl: 'https://doi.org/10.1051/0004-6361/202142465' },
  { naam: 'M87*', massa: 6.5e9, afstand: 55e6, soort: 'superzwaar', waar: 'Maagd (stelsel M87)',
    hoe: 'Het eerste zwarte gat op de foto, door de Event Horizon Telescope (2019).',
    bron: 'EHT Collaboration 2019', bronUrl: 'https://doi.org/10.3847/2041-8213/ab0ec7' },
]

/* ── Zwaartekrachtgolven: vier mijlpalen ───────────────────────────────── */
export type Botsing = { naam: string; datum: string; m1: number; m2: number; eind: number; /** Hoe lang het signaal onderweg was. */ afstand: string; wat: string }
export const BOTSINGEN: Botsing[] = [
  { naam: 'GW150914', datum: '14 september 2015', m1: 36, m2: 29, eind: 62, afstand: '1,3 miljard jaar',
    wat: 'De allereerste meting. In een fractie van een seconde ging 3 zonsmassa aan energie op in golven.' },
  { naam: 'GW170817', datum: '17 augustus 2017', m1: 1.5, m2: 1.3, eind: 2.7, afstand: '130 miljoen jaar',
    wat: 'Twee neutronensterren. Ook telescopen zagen de flits: daar komt veel goud vandaan.' },
  { naam: 'GW190521', datum: '21 mei 2019', m1: 85, m2: 66, eind: 142, afstand: 'zo’n 7 miljard jaar',
    wat: 'Eén van de twee was te zwaar om uit een gewone ster te ontstaan. Misschien zelf al een botsingsproduct.' },
  { naam: 'GW231123', datum: '23 november 2023', m1: 140, m2: 100, eind: 225, afstand: 'enkele miljarden jaren',
    wat: 'De zwaarste botsing tot nu toe, met twee extreem snel draaiende zwarte gaten.' },
]

/* ── Cygnus X-1 boven Nederland ─────────────────────────────────────────── */
export const CYG_X1 = { ra: (19 + 58 / 60 + 21.68 / 3600) * 15, dec: 35 + 12 / 60 + 5.8 / 3600 }
export const UTRECHT = { lat: 52.09, lon: 5.12 }

/** Hoogte boven de horizon in graden voor een J2000-positie (precessie genegeerd: < 0,5°). */
export function hoogte(raDeg: number, decDeg: number, lat: number, lon: number, t: Date): number {
  const jd = t.getTime() / 86400000 + 2440587.5
  const d = jd - 2451545.0
  const gmst = (280.46061837 + 360.98564736629 * d) % 360
  const ha = ((gmst + lon - raDeg) % 360 + 360) % 360
  const r = Math.PI / 180
  const s = Math.sin(decDeg * r) * Math.sin(lat * r) + Math.cos(decDeg * r) * Math.cos(lat * r) * Math.cos(ha * r)
  return Math.asin(s) / r
}

/* ══ Lichtbanen ═══════════════════════════════════════════════════════════
   Een lichtstraal rond een Schwarzschild-gat volgt u'' + u = 3/2 · rs · u²
   (u = 1/r, afgeleid naar de baanhoek φ). In eenheden rs = 1 is dat precies
   gelijk aan een vlakke baan met versnelling −(3/2) h² x / r⁵, met h het
   constante "impulsmoment" |x × v|. Zo kunnen we in gewone x,y rekenen. */
export type Punt = [number, number]

export function lichtbaan(b: number, x0 = -14, maxStap = 4000): { pad: Punt[]; gevangen: boolean; hoek: number } {
  let x = x0, y = b, vx = 1, vy = 0
  const h = Math.abs(x * vy - y * vx)
  const acc = (px: number, py: number): Punt => {
    const r2 = px * px + py * py
    const k = -1.5 * h * h / (r2 * r2 * Math.sqrt(r2))
    return [k * px, k * py]
  }
  const pad: Punt[] = [[x, y]]
  let gevangen = false
  for (let i = 0; i < maxStap; i++) {
    const r = Math.hypot(x, y)
    if (r <= 1.0005) { gevangen = true; break }
    if (r > 22 && x * vx + y * vy > 0) break
    const dt = Math.min(0.06, Math.max(0.004, (r - 1) * 0.03))
    // RK4
    const [a1x, a1y] = acc(x, y)
    const [a2x, a2y] = acc(x + vx * dt / 2, y + vy * dt / 2)
    const [a3x, a3y] = acc(x + (vx + a1x * dt / 2) * dt / 2, y + (vy + a1y * dt / 2) * dt / 2)
    const [a4x, a4y] = acc(x + (vx + a2x * dt / 2) * dt, y + (vy + a2y * dt / 2) * dt)
    const nx = x + dt * (vx + dt / 6 * (a1x + a2x + a3x))
    const ny = y + dt * (vy + dt / 6 * (a1y + a2y + a3y))
    vx += dt / 6 * (a1x + 2 * a2x + 2 * a3x + a4x)
    vy += dt / 6 * (a1y + 2 * a2y + 2 * a3y + a4y)
    x = nx; y = ny
    if (i % 2 === 0) pad.push([x, y])
  }
  pad.push([x, y])
  const hoek = Math.atan2(-vy, vx) * (b >= 0 ? 1 : -1)
  return { pad, gevangen, hoek }
}

/** Totale afbuiging (radialen) van een straal met impactparameter b, van
 *  oneindig tot oneindig; null als hij wordt ingevangen. */
export function afbuiging(b: number): number | null {
  let u = 0, du = 1 / b, phi = 0
  const h = 0.0005
  const f = (x: number) => -x + 1.5 * x * x
  while (phi < 60) {
    const k1u = du, k1v = f(u)
    const k2u = du + k1v * h / 2, k2v = f(u + k1u * h / 2)
    const k3u = du + k2v * h / 2, k3v = f(u + k2u * h / 2)
    const k4u = du + k3v * h, k4v = f(u + k3u * h)
    const nu = u + h / 6 * (k1u + 2 * k2u + 2 * k3u + k4u)
    du += h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v)
    if (nu >= 1) return null
    if (nu < 0) return phi + h * (u / (u - nu)) - Math.PI
    u = nu
    phi += h
  }
  return null
}

/** Kritische impactparameter: lichter dan dit dichtbij en het valt erin. */
export const B_KRITIEK = (3 * Math.sqrt(3)) / 2   // ≈ 2,598 rs

/* ══ Het beeld van een zwart gat met schijf (zoals Luminet 1979) ═════════
   Per impactparameter b rekenen we één keer u(φ) uit. Een pixel op het
   scherm hoort bij een b en een vlak; daaruit volgt bij welke hoek φ de
   straal het vlak van de schijf kruist en hoe ver hij dan van het gat is. */
export type Tabel = { bs: Float32Array; db: number; dphi: number; n: number; u: Float32Array[] }

export function maakTabel(bMax = 16, db = 0.02, dphi = 0.01, phiMax = 3.4 * Math.PI): Tabel {
  const nb = Math.ceil(bMax / db) + 1
  const n = Math.ceil(phiMax / dphi) + 1
  const bs = new Float32Array(nb)
  const u: Float32Array[] = []
  for (let i = 0; i < nb; i++) {
    const b = Math.max(i * db, 0.001)
    bs[i] = b
    const rij = new Float32Array(n).fill(-1)
    // u'' = -u + 1,5 u², u(0) = 0, u'(0) = 1/b
    let uu = 0, du = 1 / b
    const f = (x: number) => -x + 1.5 * x * x
    for (let k = 0; k < n; k++) {
      rij[k] = uu
      if (uu >= 1 || uu < 0) { // gevangen of weer weg naar oneindig
        for (let j = k; j < n; j++) rij[j] = uu >= 1 ? 1 : -1
        break
      }
      const k1u = du, k1v = f(uu)
      const k2u = du + k1v * dphi / 2, k2v = f(uu + k1u * dphi / 2)
      const k3u = du + k2v * dphi / 2, k3v = f(uu + k2u * dphi / 2)
      const k4u = du + k3v * dphi, k4v = f(uu + k3u * dphi)
      uu += dphi / 6 * (k1u + 2 * k2u + 2 * k3u + k4u)
      du += dphi / 6 * (k1v + 2 * k2v + 2 * k3v + k4v)
    }
    u.push(rij)
  }
  return { bs, db, dphi, n, u }
}

/** u op hoek φ voor impactparameter b (lineair geïnterpoleerd in b). */
export function uOp(t: Tabel, b: number, phi: number): number {
  const fi = b / t.db
  const i = Math.min(Math.floor(fi), t.u.length - 2)
  const fk = phi / t.dphi
  const k = Math.floor(fk)
  if (k >= t.n - 1 || k < 0) return -1
  const w = fk - k
  const lees = (rij: Float32Array) => {
    const a = rij[k], c = rij[k + 1]
    if (a < 0 || c < 0) return a < 0 ? -1 : c
    if (a >= 1 || c >= 1) return 1
    return a + (c - a) * w
  }
  const a = lees(t.u[i]), c = lees(t.u[i + 1])
  if (a < 0 || c < 0) return a < 0 && c < 0 ? -1 : (fi - i < 0.5 ? a : c)
  if (a >= 1 || c >= 1) return fi - i < 0.5 ? a : c
  return a + (c - a) * (fi - i)
}

/* ══ Beelden uit de NASA Image Library (images.nasa.gov) ══════════════════
   Elk beeld met maker en of het een waarneming of een tekening is: bij
   zwarte gaten is dat verschil precies waar het om gaat. */
export type Beeld = {
  id: string
  soort: 'Waarneming' | 'Illustratie' | 'Foto'
  alt: string
  bij: string
  credit: string
  pagina: string
  /** Verhouding breedte/hoogte van het beeld zelf. */
  ratio: number
  /** Niet elk NASA-beeld heeft een ~medium-versie; dan het origineel. */
  maat?: 'medium' | 'orig'
}
const asset = (id: string, maat = 'medium') => `https://images-assets.nasa.gov/image/${id}/${id}~${maat}.jpg`
export const beeldUrl = (b: Beeld) => asset(b.id, b.maat)

export const BEELDEN: Record<string, Beeld> = {
  straalstroom: {
    id: 'PIA22085', soort: 'Illustratie', ratio: 1280 / 720,
    alt: 'Tekening van een zwart gat dat gas wegtrekt van een begeleidende ster, met een schijf en een straalstroom.',
    bij: 'Zo stellen sterrenkundigen zich een zwart gat met een begeleidende ster voor, zoals Cygnus X-1. Het gas van de ster vormt een gloeiende schijf; een deel wordt als straalstroom weggeschoten.',
    credit: 'NASA/JPL-Caltech', pagina: 'https://photojournal.jpl.nasa.gov/catalog/PIA22085',
  },
  lens: {
    id: 'GSFC_20171208_Archive_e000791', soort: 'Waarneming', ratio: 640 / 631, maat: 'orig',
    alt: 'Hubble-foto van een groep sterrenstelsels met twee heldere stelsels en gebogen lichtbogen die samen een lachend gezicht vormen.',
    bij: 'Zwaartekracht als lens, echt gefotografeerd. De bogen in deze “lachende” cluster SDSS J1038+4849 zijn verre sterrenstelsels waarvan het licht om de cluster heen buigt.',
    credit: 'ESA/Hubble & NASA', pagina: 'https://images.nasa.gov/details/GSFC_20171208_Archive_e000791',
  },
  getij: {
    id: 'PIA22355', soort: 'Illustratie', ratio: 1280 / 724,
    alt: 'Tekening van een ster die door een superzwaar zwart gat tot een lange sliert wordt uitgerekt, met een straalstroom.',
    bij: 'Een ster die te dicht bij een superzwaar zwart gat komt, wordt tot een sliert uitgerekt. Telescopen zien zo’n “getijdenverstoring” als een flits die maanden aanhoudt.',
    credit: 'NRAO/AUI/NSF/NASA', pagina: 'https://photojournal.jpl.nasa.gov/catalog/PIA22355',
  },
  m87: {
    id: 'PIA23122', soort: 'Waarneming', ratio: 1280 / 719,
    alt: 'Infraroodfoto van het elliptische sterrenstelsel M87 met een vage straalstroom naar rechts.',
    bij: 'M87 door de Spitzer-telescoop: het stelsel waar M87* in woont. De uitvergroting toont schokgolven in het gas, gemaakt door de straalstromen die het zwarte gat duizenden lichtjaren ver wegschiet.',
    credit: 'NASA/JPL-Caltech/IPAC', pagina: 'https://photojournal.jpl.nasa.gov/catalog/PIA23122',
  },
  centrum: {
    id: 'PIA19334', soort: 'Waarneming', ratio: 1280 / 720,
    alt: 'Het drukke centrum van de Melkweg, met een uitvergroting in röntgenstraling in paars.',
    bij: 'Het hart van onze Melkweg, met in de cirkel de röntgenblik van de NuSTAR-telescoop. Daar, in de Schutter, zit Sgr A*. Het röntgenlicht kreeg de kleur paars.',
    credit: 'NASA/JPL-Caltech', pagina: 'https://photojournal.jpl.nasa.gov/catalog/PIA19334',
  },
  ligo: {
    id: 'PIA24129', soort: 'Waarneming', ratio: 1200 / 400, maat: 'orig',
    alt: 'Drie satellietbeelden van zwaartekrachtgolfdetectoren met twee lange armen in een rechte hoek.',
    bij: 'De detectoren vanuit de ruimte: LIGO bij Livingston en Hanford (VS) en Virgo bij Pisa. Elke arm is kilometers lang; een golf rekt hem minder op dan de breedte van een proton.',
    credit: 'NASA/METI/AIST/Japan Space Systems, ASTER Science Team', pagina: 'https://photojournal.jpl.nasa.gov/catalog/PIA24129',
  },
  hawking: {
    id: '200804210001HQ', soort: 'Foto', ratio: 1026 / 1280,
    alt: 'Stephen Hawking in zijn rolstoel op een podium, met de aarde en Mars op het scherm achter hem.',
    bij: 'Stephen Hawking in 2008 bij een lezing ter ere van vijftig jaar NASA. In 1974 rekende hij uit dat zwarte gaten heel zwak stralen.',
    credit: 'NASA/Paul E. Alers', pagina: 'https://images.nasa.gov/details/200804210001HQ',
  },
}
