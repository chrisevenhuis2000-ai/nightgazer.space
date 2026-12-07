/* ══════════════════════════════════════════════════════════════════════════
   Snaartheorie — rekenwerk achter de figuren op /leren/snaartheorie/

   Alles hier is echte natuurkunde of echte wiskunde; de figuren tekenen het
   alleen. Getest in scripts/test-snaartheorie.mjs.
   - schaalladder: wat er op elke lengteschaal woont, van 1 m tot de Plancklengte;
   - kaart: massa tegen grootte, met de kwantumgrens (ħ/mc) en de
     zwart-gat-grens (2GM/c²), die elkaar bij de Planckschaal kruisen;
   - snaar: staande golven op een open en een gesloten snaar;
   - cassini: de doorsnede van een gesloten snaar die in tweeën splitst;
   - calabiYau: een tweedimensionale doorsnede van de quintische Calabi-Yau
     (de bekende figuur van Andrew Hanson), als driehoekjes in 3D.
   ══════════════════════════════════════════════════════════════════════════ */

/* ── Natuurconstanten (SI, CODATA 2018) ── */
export const C = 299_792_458
export const G = 6.674_30e-11
export const HBAR = 1.054_571_817e-34
export const PLANCK_LENGTE = Math.sqrt((HBAR * G) / C ** 3)   // ≈ 1,616e-35 m
export const PLANCK_MASSA = Math.sqrt((HBAR * C) / G)         // ≈ 2,176e-8 kg

/* ══ 1. Schaalladder ═══════════════════════════════════════════════════════ */

export type Trede = {
  /** log10 van de lengte in meter. */
  e: number
  naam: string
  tekst: string
  /** Is deze schaal ooit rechtstreeks gemeten of in een versneller afgetast? */
  gemeten: boolean
}

export const LADDER: Trede[] = [
  { e: 0,      naam: 'Een meter',          gemeten: true,  tekst: 'Ongeveer je arm, van schouder tot vingertoppen.' },
  { e: -3,     naam: 'Een zandkorrel',     gemeten: true,  tekst: 'Een millimeter. Het kleinste dat je zonder hulp nog goed ziet.' },
  { e: -5,     naam: 'Een cel',            gemeten: true,  tekst: 'Een menselijke cel is zo’n tien micrometer breed. Hier begint de microscoop.' },
  { e: -7,     naam: 'Een virus',          gemeten: true,  tekst: 'Ongeveer honderd nanometer. Kleiner dan de golflengte van zichtbaar licht.' },
  { e: -10,    naam: 'Een atoom',          gemeten: true,  tekst: 'Een tiende nanometer. Bijna helemaal leeg: de elektronen zitten ver van de kern.' },
  { e: -14,    naam: 'Een atoomkern',      gemeten: true,  tekst: 'Honderdduizend keer kleiner dan het atoom zelf. Ernest Rutherford vond hem in 1911.' },
  { e: -15,    naam: 'Een proton',         gemeten: true,  tekst: 'Ongeveer 0,84 femtometer. Opgebouwd uit drie quarks en de gluonen die ze bijeenhouden.' },
  { e: -19,    naam: 'Grens van de LHC',   gemeten: true,  tekst: 'Zo diep kijkt de Large Hadron Collider bij CERN. Quarks en elektronen gedragen zich hier nog steeds als punten.' },
  { e: -25,    naam: 'Onbekend gebied',    gemeten: false, tekst: 'Niemand heeft hier ooit gekeken. Er kan van alles zitten, of niets nieuws.' },
  { e: -35,    naam: 'De Plancklengte',    gemeten: false, tekst: 'Ongeveer 1,6 × 10⁻³⁵ m. Hier wordt de zwaartekracht net zo sterk als de kwantumeffecten. Als snaren bestaan, zijn ze volgens de meeste modellen ongeveer zo groot.' },
]

/** De trede die bij een (doorlopende) exponent hoort: de dichtstbijzijnde erboven. */
export function tredeBij(e: number): Trede {
  let beste = LADDER[0]
  for (const t of LADDER) if (t.e >= e - 0.5) beste = t
  return beste
}

/** 10^e als leesbare tekst met superscript, bv. "10⁻¹⁵ m". */
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' }
export function macht(e: number): string {
  const r = Math.round(e)
  if (r === 0) return '1'
  return '10' + String(r).split('').map(c => SUP[c] ?? c).join('')
}

/* ══ 2. Kaart: massa tegen grootte ════════════════════════════════════════ */

export type Ding = { naam: string; m: number; r: number; uitleg: string }

/** Echte massa's (kg) en straal of halve grootte (m). */
export const DINGEN: Ding[] = [
  { naam: 'Proton',           m: 1.673e-27, r: 8.4e-16,  uitleg: 'Klein genoeg voor de kwantumwereld, veel te licht om de zwaartekracht te merken.' },
  { naam: 'Waterstofatoom',   m: 1.674e-27, r: 5.3e-11,  uitleg: 'Even zwaar als een proton, maar honderdduizend keer groter door het elektron eromheen.' },
  { naam: 'Mens',             m: 70,        r: 0.9,      uitleg: 'Ver van beide grenzen. Hier werkt de natuurkunde van Newton prima.' },
  { naam: 'Aarde',            m: 5.972e24,  r: 6.371e6,  uitleg: 'Zou een zwart gat zijn als je haar samenperst tot een knikker van nog geen 2 cm doorsnede.' },
  { naam: 'Zon',              m: 1.989e30,  r: 6.957e8,  uitleg: 'Als zwart gat zou ze een straal van ongeveer 3 km hebben.' },
  { naam: 'Sagittarius A*',   m: 8.26e36,   r: 1.22e10,  uitleg: 'Het zwarte gat in het hart van de Melkweg: precies op de zwart-gat-grens.' },
  { naam: 'Melkweg',          m: 2.3e42,    r: 4.7e20,   uitleg: 'Inclusief de donkere materie. Ruim binnen het gebied van de gewone zwaartekracht.' },
  { naam: 'Waarneembaar heelal', m: 1.5e53, r: 4.4e26,   uitleg: 'Verrassend dicht bij de zwart-gat-grens. Dat is geen toeval: het hangt samen met hoe snel het heelal uitdijt.' },
]

/** De kleinste plek waar je iets met massa m kunt "vastpinnen": ħ/(mc). */
export const kwantumGrens = (m: number) => HBAR / (m * C)
/** De straal waarbinnen massa m een zwart gat wordt: 2Gm/c². */
export const zwartGatGrens = (m: number) => (2 * G * m) / C ** 2

/** Waar de twee grenzen elkaar kruisen, in log10 (kg, m). */
export function kruispunt(): { lm: number; lr: number } {
  // ħ/(mc) = 2Gm/c²  →  m² = ħc/(2G)
  const m = Math.sqrt((HBAR * C) / (2 * G))
  return { lm: Math.log10(m), lr: Math.log10(kwantumGrens(m)) }
}

/* ══ 3. De trillende snaar ═══════════════════════════════════════════════ */

/** Uitwijking van een open snaar (vaste uiteinden) op plek x∈[0,1], tijd t (s). */
export function openSnaar(n: number, x: number, t: number, A = 1): number {
  return A * Math.sin(n * Math.PI * x) * Math.cos(n * 1.6 * t) / Math.sqrt(n)
}

/** Straalverandering van een gesloten snaar op hoek θ, tijd t. Een gesloten
 *  snaar heeft golven die linksom en rechtsom lopen; samen geven ze een
 *  staande golf met n buiken rond de lus. */
export function geslotenSnaar(n: number, theta: number, t: number, A = 1): number {
  return A * Math.cos(n * theta) * Math.cos(n * 1.6 * t) / Math.sqrt(n)
}

/** In snaartheorie groeit de massa in het kwadraat met het trillingsniveau:
 *  M² ∝ N. Relatief ten opzichte van niveau 1. */
export const relatieveMassa = (n: number) => Math.sqrt(n)

/* ══ 4. Splitsende snaar: Cassini-ovalen ══════════════════════════════════
   (x²+y²)² − 2a²(x²−y²) = b⁴ − a⁴. Bij a<b één lus, bij a=b een acht
   (lemniscaat), bij a>b twee lussen. De "broek" van een splitsende snaar is
   precies deze familie, gestapeld in de tijd. */

/** Punten op de Cassini-ovaal(en). Geeft één of twee gesloten lussen. */
export function cassini(a: number, b: number, n = 160): [number, number][][] {
  const lus = (teken: 1 | -1) => {
    const pts: [number, number][] = []
    for (let i = 0; i <= n; i++) {
      const th = (i / n) * 2 * Math.PI
      const c2 = Math.cos(2 * th), s2 = Math.sin(2 * th)
      const disc = b ** 4 - a ** 4 * s2 * s2
      if (disc < 0) continue
      const r2 = a * a * c2 + teken * Math.sqrt(disc)
      if (r2 < 0) continue
      const r = Math.sqrt(r2)
      pts.push([r * Math.cos(th), r * Math.sin(th)])
    }
    return pts
  }
  if (a < b) return [lus(1)]
  /* Twee lussen. In poolcoördinaten bestaat de rechterlus alleen voor
     |sin 2θ| ≤ (b/a)²; loop eerst de buitenste wortel af en dan de binnenste
     terug, met dichtere stappen bij de punten waar ze samenkomen. */
  const tmax = 0.5 * Math.asin(Math.min(1, (b / a) ** 2))
  const rechts: [number, number][] = []
  const half = Math.floor(n / 2)
  for (const teken of [1, -1] as const) {
    for (let i = 0; i <= half; i++) {
      const u = Math.cos((i / half) * Math.PI)            // 1 → −1, dicht bij de randen
      const th = teken * u * tmax * 0.99999
      const s2 = Math.sin(2 * th)
      const disc = Math.max(0, b ** 4 - a ** 4 * s2 * s2)
      const r2 = Math.max(0, a * a * Math.cos(2 * th) + teken * Math.sqrt(disc))
      const r = Math.sqrt(r2)
      rechts.push([r * Math.cos(th), r * Math.sin(th)])
    }
  }
  return [rechts, rechts.map(([x, y]) => [-x, y] as [number, number])]
}

/** Halve breedte van de broek op "hoogte" a: buitenrand en (bij twee
 *  pijpen) binnenrand. */
export function broekRand(a: number, b: number): { buiten: number; binnen: number | null } {
  return { buiten: Math.sqrt(a * a + b * b), binnen: a > b ? Math.sqrt(a * a - b * b) : null }
}

/* ══ 5. Calabi-Yau: quintische doorsnede z₁⁵ + z₂⁵ = 1 ═══════════════════ */

type Cx = [number, number]
const cmul = (p: Cx, q: Cx): Cx => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]]
const cexpi = (phi: number): Cx => [Math.cos(phi), Math.sin(phi)]
const ccosh = (x: number, y: number): Cx => [Math.cosh(x) * Math.cos(y), Math.sinh(x) * Math.sin(y)]
const csinh = (x: number, y: number): Cx => [Math.sinh(x) * Math.cos(y), Math.cosh(x) * Math.sin(y)]
function cpow(z: Cx, p: number): Cx {
  const r = Math.hypot(z[0], z[1])
  if (r === 0) return [0, 0]
  const th = Math.atan2(z[1], z[0])
  const rp = r ** p
  return [rp * Math.cos(p * th), rp * Math.sin(p * th)]
}

/** z₁ en z₂ voor patch (k1,k2) op parameter (x,y). Voldoet aan z₁ⁿ + z₂ⁿ = 1. */
export function cyPunt(n: number, k1: number, k2: number, x: number, y: number): { z1: Cx; z2: Cx } {
  const z1 = cmul(cexpi((2 * Math.PI * k1) / n), cpow(ccosh(x, y), 2 / n))
  // (−i·sinh)² = −sinh², zodat z₁ⁿ + z₂ⁿ = cosh² − sinh² = 1.
  const s = csinh(x, y)
  const z2 = cmul(cexpi((2 * Math.PI * k2) / n), cpow([s[1], -s[0]], 2 / n))
  return { z1, z2 }
}

export type Vlak = { p: [number, number, number][]; k: number }

/** Het oppervlak als vierhoekjes in 3D (projectie van Hanson). */
export function calabiYau(n = 5, stappen = 9, alpha = 0.6): Vlak[] {
  const vlakken: Vlak[] = []
  const X = 1, Y = Math.PI / 2
  const pt = (k1: number, k2: number, x: number, y: number): [number, number, number] => {
    const { z1, z2 } = cyPunt(n, k1, k2, x, y)
    return [z1[0], z2[0], Math.cos(alpha) * z1[1] + Math.sin(alpha) * z2[1]]
  }
  for (let k1 = 0; k1 < n; k1++) for (let k2 = 0; k2 < n; k2++) {
    for (let i = 0; i < stappen; i++) for (let j = 0; j < stappen; j++) {
      const x0 = -X + (2 * X * i) / stappen, x1 = -X + (2 * X * (i + 1)) / stappen
      const y0 = (Y * j) / stappen, y1 = (Y * (j + 1)) / stappen
      vlakken.push({ k: k1 * n + k2, p: [pt(k1, k2, x0, y0), pt(k1, k2, x1, y0), pt(k1, k2, x1, y1), pt(k1, k2, x0, y1)] })
    }
  }
  return vlakken
}

/* ══ 6. Het web van theorieën ════════════════════════════════════════════ */

export type Theorie = { id: string; naam: string; kort: string; tekst: string }
export const THEORIEEN: Theorie[] = [
  { id: 'I',    naam: 'Type I',            kort: 'I',     tekst: 'Open én gesloten snaren. De enige van de vijf waarin snaren uiteinden hebben die vrij kunnen bewegen.' },
  { id: 'HO',   naam: 'Heterotisch SO(32)', kort: 'HO',   tekst: 'Een kruising: de golven die rechtsom lopen leven in 10 dimensies, die linksom in 26. De extra 16 rollen zich op tot een symmetrie die SO(32) heet.' },
  { id: 'HE',   naam: 'Heterotisch E₈×E₈', kort: 'HE',    tekst: 'Dezelfde kruising, met een andere symmetrie. Lang de favoriet om onze deeltjes uit te halen.' },
  { id: '11D',  naam: '11D-superzwaartekracht', kort: '11D', tekst: 'Geen snaartheorie, maar een veldtheorie in elf dimensies. Ze is wat M-theorie bij lage energie lijkt.' },
  { id: 'IIA',  naam: 'Type IIA',          kort: 'IIA',   tekst: 'Alleen gesloten snaren, met trillingen die links- en rechtsom anders van “hand” zijn. Bij sterke koppeling groeit er een elfde dimensie: dan wordt het M-theorie.' },
  { id: 'IIB',  naam: 'Type IIB',          kort: 'IIB',   tekst: 'Ook alleen gesloten snaren, maar links en rechtsom gelijk van hand. Bijzonder: de theorie is dual aan zichzelf (S-dualiteit).' },
]
export type Brug = { a: string; b: string; naam: string; tekst: string }
export const BRUGGEN: Brug[] = [
  { a: 'IIA', b: 'IIB', naam: 'T-dualiteit', tekst: 'Rol een dimensie op tot een cirkel met straal R. IIA op een cirkel R gedraagt zich precies als IIB op een cirkel met straal ℓ²/R. Groot en klein worden inwisselbaar.' },
  { a: 'HO',  b: 'HE',  naam: 'T-dualiteit', tekst: 'Hetzelfde trucje verbindt de twee heterotische theorieën.' },
  { a: 'I',   b: 'HO',  naam: 'S-dualiteit', tekst: 'Type I bij sterke koppeling is heterotisch SO(32) bij zwakke koppeling. Een moeilijke som in de ene is een makkelijke in de andere.' },
  { a: 'IIA', b: '11D', naam: 'Elfde dimensie', tekst: 'Bij sterke koppeling groeit er in IIA een opgerolde elfde dimensie. Witten liet dat in 1995 zien.' },
  { a: 'HE',  b: '11D', naam: 'Hořava-Witten', tekst: 'Elf dimensies tussen twee wanden: dat is heterotisch E₈×E₈ bij sterke koppeling.' },
  { a: 'IIB', b: 'I',   naam: 'Oriëntifold', tekst: 'Type I ontstaat uit IIB door snaren zonder vaste richting toe te laten, met “spiegels” erbij.' },
]

/* ══ 7. Echte foto's bij de platen ════════════════════════════════════════
   Alle id's, varianten en makers komen uit de metadata van images-api.nasa.gov
   (opgevraagd 2026-12-07). Vrij te gebruiken met bronvermelding. */

export type Foto = {
  nasaId: string
  variant: 'medium' | 'orig'
  /** Breedte / hoogte van het origineel, tegen verspringen tijdens laden. */
  ratio: number
  titel: string
  credit: string
  alt: string
}

export const FOTOS = {
  webb: {
    nasaId: 'webb_first_deep_field', variant: 'medium', ratio: 4 / 3,
    titel: 'Webbs eerste diepe veld: de zwaartekracht van cluster SMACS 0723 buigt het licht van stelsels erachter tot bogen',
    credit: 'NASA, ESA, CSA, STScI · James Webb, 2022',
    alt: 'Duizenden sterrenstelsels; rond een heldere cluster in het midden zijn sommige uitgerekt tot dunne bogen.',
  },
  zand: {
    nasaId: 'PIA20171', variant: 'orig', ratio: 640 / 476,
    titel: 'Zandkorrels op een duin op Mars, van heel dichtbij. Het beeld is 3,6 cm breed; een korrel is zo\u2019n millimeter',
    credit: 'NASA/JPL-Caltech/MSSS · Curiosity (MAHLI), 2015',
    alt: 'Close-up van grijsbruine zandkorrels, met hier en daar een lichtere korrel.',
  },
  m87: {
    nasaId: 'PIA23122', variant: 'medium', ratio: 640 / 359,
    titel: 'Sterrenstelsel M87 door Spitzer, met in het kader de eerste foto van een zwart gat (Event Horizon Telescope, 2019)',
    credit: 'NASA/JPL-Caltech/IPAC/Event Horizon Telescope Collaboration',
    alt: 'Een wazig, rond sterrenstelsel; een uitvergroot kader toont een oranje ring rond een donker midden.',
  },
  planck: {
    nasaId: 'PIA16873', variant: 'medium', ratio: 2,
    titel: 'Het oudste licht van het heelal, uitgezonden toen het 370.000 jaar oud was, in kaart gebracht door Planck',
    credit: 'ESA en de Planck Collaboration · 2013',
    alt: 'Een ovale hemelkaart vol fijne blauwe en oranje vlekjes.',
  },
  krab: {
    nasaId: 'GSFC_20171208_Archive_e000273', variant: 'orig', ratio: 640 / 625,
    titel: 'Het hart van de Krabnevel, met een pulsar die 30 keer per seconde ronddraait. Nog snellere pulsars gebruiken sterrenkundigen als klokken om zwaartekrachtgolven op te sporen',
    credit: 'NASA/ESA · Hubble',
    alt: 'Blauwige gloed met oranje draden van gas rond een heldere ster in het midden.',
  },
} satisfies Record<string, Foto>

export const fotoUrl = (f: Foto) => `https://images-assets.nasa.gov/image/${f.nasaId}/${f.nasaId}~${f.variant}.jpg`
export const fotoPagina = (f: Foto) => `https://images.nasa.gov/details/${f.nasaId}`
