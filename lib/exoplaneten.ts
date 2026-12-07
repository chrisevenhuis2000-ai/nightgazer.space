/* ══════════════════════════════════════════════════════════════════════════
   Exoplaneten: het rekenwerk achter /leren/exoplaneten/

   De ruwe data komt uit public/data/exoplaneten.json (wekelijks ververst door
   scripts/update-exoplaneten.mjs). Alles hier is pure rekenkunde zonder DOM,
   zodat scripts/test-exoplaneten.mjs het kan nalopen.

   Waar een getal geschat wordt (bewoonbare zone, zichtbaarheid vanuit
   Nederland, zwaartekracht) staat dat erbij, en de pagina zegt het ook.
   ══════════════════════════════════════════════════════════════════════════ */

export type Planeet = {
  naam: string
  ster: string
  methode: string
  jaar: number | null
  faciliteit: string | null
  periode: number | null      // dagen
  straal: number | null       // aardstralen
  massa: number | null        // aardmassa's
  temp: number | null         // kelvin (evenwicht)
  afstandAE: number | null    // halve lange as in AE
  exc: number | null
  instraling: number | null   // aarde = 1
  spectrum: string | null
  sterTemp: number | null     // kelvin
  sterStraal: number | null   // zonnestralen
  parsec: number | null
  vmag: number | null
  ra: number | null           // graden
  dec: number | null          // graden
  aantal: number | null       // planeten in het stelsel
  publicatie: string | null   // JJJJ-MM
}

export type Dataset = { bron: string; bijgewerkt: string; velden: string[]; rijen: (string | number | null)[][] }

const SLEUTEL: Record<string, keyof Planeet> = {
  n: 'naam', h: 'ster', m: 'methode', j: 'jaar', f: 'faciliteit', p: 'periode', r: 'straal',
  ma: 'massa', t: 'temp', a: 'afstandAE', e: 'exc', s: 'instraling', sp: 'spectrum', st: 'sterTemp',
  sr: 'sterStraal', d: 'parsec', v: 'vmag', ra: 'ra', de: 'dec', np: 'aantal', pd: 'publicatie',
}

export function lees(data: Dataset): Planeet[] {
  const idx = data.velden.map(k => SLEUTEL[k])
  return data.rijen.map(rij => {
    const p = {} as Record<string, unknown>
    for (const k of Object.values(SLEUTEL)) p[k] = null
    rij.forEach((v, i) => { if (idx[i]) p[idx[i]] = v })
    return p as Planeet
  }).filter(p => typeof p.naam === 'string')
}

/* ── Eenheden ─────────────────────────────────────────────────────────────── */

export const LJ_PER_PC = 3.26156
export const lichtjaar = (pc: number | null) => (pc == null ? null : pc * LJ_PER_PC)

export function getal(v: number, dec = 1): string {
  return v.toLocaleString('nl-NL', { minimumFractionDigits: 0, maximumFractionDigits: dec })
}

/** "4,2 lichtjaar", "1.200 lichtjaar", "27.000 lichtjaar". */
export function lichtjaarTekst(pc: number | null): string {
  const lj = lichtjaar(pc)
  if (lj == null) return 'onbekend'
  if (lj < 10) return `${getal(lj, 1)} lichtjaar`
  if (lj < 1000) return `${getal(Math.round(lj), 0)} lichtjaar`
  return `${getal(Math.round(lj / 100) * 100, 0)} lichtjaar`
}

/** Omlooptijd leesbaar: uren, dagen of jaren. */
export function periodeTekst(dagen: number | null): string {
  if (dagen == null) return 'onbekend'
  if (dagen < 1) return `${getal(dagen * 24, 1)} uur`
  if (dagen < 700) return `${getal(dagen, dagen < 10 ? 1 : 0)} dagen`
  const jr = dagen / 365.25
  return jr < 1000 ? `${getal(jr, jr < 10 ? 1 : 0)} jaar` : `${getal(Math.round(jr), 0)} jaar`
}

export const celsius = (k: number | null) => (k == null ? null : Math.round(k - 273.15))

/* ── Methodes ─────────────────────────────────────────────────────────────── */

export type MethodeSleutel = 'transit' | 'wiebel' | 'lens' | 'foto' | 'overig'

export const METHODE_NAAM: Record<string, string> = {
  'Transit': 'Overgang (transit)',
  'Radial Velocity': 'Wiebelmethode',
  'Microlensing': 'Zwaartekrachtlens',
  'Imaging': 'Directe foto',
  'Transit Timing Variations': 'Verschoven overgangen',
  'Eclipse Timing Variations': 'Verschoven verduisteringen',
  'Orbital Brightness Modulation': 'Helderheidsgolf',
  'Pulsar Timing': 'Pulsartikken',
  'Pulsation Timing Variations': 'Pulsatieritme',
  'Astrometry': 'Astrometrie',
  'Disk Kinematics': 'Beweging in de stofschijf',
}

/** Voor in een zin: "ontdekt met de ...". */
export const METHODE_ZIN: Record<string, string> = {
  'Transit': 'overgangsmethode',
  'Radial Velocity': 'wiebelmethode',
  'Microlensing': 'zwaartekrachtlensmethode',
  'Imaging': 'directe fotografie',
  'Transit Timing Variations': 'methode van verschoven overgangen',
  'Eclipse Timing Variations': 'methode van verschoven verduisteringen',
  'Orbital Brightness Modulation': 'helderheidsgolf in de baan',
  'Pulsar Timing': 'tikken van een pulsar',
  'Pulsation Timing Variations': 'ritme van een pulserende ster',
  'Astrometry': 'astrometrie (de ster verschuift aan de hemel)',
  'Disk Kinematics': 'beweging van gas in de stofschijf',
}

export function methodeSleutel(m: string): MethodeSleutel {
  if (m === 'Transit') return 'transit'
  if (m === 'Radial Velocity') return 'wiebel'
  if (m === 'Microlensing') return 'lens'
  if (m === 'Imaging') return 'foto'
  return 'overig'
}

export const METHODE_GROEP: { k: MethodeSleutel; naam: string; kort: string }[] = [
  { k: 'transit', naam: 'Overgang', kort: 'De ster wordt heel even een fractie zwakker als de planeet ervoor schuift.' },
  { k: 'wiebel', naam: 'Wiebel', kort: 'De planeet trekt aan haar ster, die daardoor een klein beetje heen en weer gaat.' },
  { k: 'lens', naam: 'Lens', kort: 'Een ster met planeet buigt het licht van een verre achtergrondster en vergroot het even.' },
  { k: 'foto', naam: 'Foto', kort: 'De planeet zelf op de foto, met het felle sterlicht weggefilterd.' },
  { k: 'overig', naam: 'Overig', kort: 'Pulsartikken, verschoven overgangen en andere slimme trucs.' },
]

/* ── Soort planeet ────────────────────────────────────────────────────────── */

export function soort(p: Planeet): string {
  const r = p.straal
  const m = p.massa
  if (r != null) {
    if (r < 0.8) return 'Kleiner dan de aarde'
    if (r < 1.25) return 'Zo groot als de aarde'
    if (r < 2) return 'Superaarde'
    if (r < 4) return 'Mini-Neptunus'
    if (r < 8) return 'Neptunusachtig'
    return 'Gasreus'
  }
  if (m != null) {
    if (m < 2) return 'Aardachtig (op massa)'
    if (m < 10) return 'Superaarde (op massa)'
    if (m < 50) return 'Neptunusachtig (op massa)'
    return 'Gasreus (op massa)'
  }
  return 'Onbekend'
}

/* ── Ster en bewoonbare zone ──────────────────────────────────────────────── */

/** Lichtkracht ten opzichte van de zon uit straal en temperatuur (Stefan-Boltzmann). */
export function lichtkracht(p: Planeet): number | null {
  if (p.sterStraal == null || p.sterTemp == null) return null
  return p.sterStraal ** 2 * (p.sterTemp / 5772) ** 4
}

/** Ruime bewoonbare zone in AE: waar vloeibaar water misschien kán, uit de
 *  lichtkracht. Binnenrand bij 1,5 x de instraling van de aarde, buitenrand
 *  bij 0,28 x (de 'optimistische' zone die ook in de vakliteratuur gangbaar is). */
export function bewoonbareZone(p: Planeet): [number, number] | null {
  const L = lichtkracht(p)
  if (L == null || !(L > 0)) return null
  return [Math.sqrt(L / ZONE_BINNEN), Math.sqrt(L / ZONE_BUITEN)]
}

export const ZONE_BINNEN = 1.5
export const ZONE_BUITEN = 0.28

export function instraling(p: Planeet): number | null {
  if (p.instraling != null) return p.instraling
  const L = lichtkracht(p)
  if (L == null || p.afstandAE == null || p.afstandAE <= 0) return null
  return L / p.afstandAE ** 2
}

/** Een rotsachtige planeet in de bewoonbare zone: de "lijkt op de aarde"-zeef.
 *  Straal 0,5 tot 1,6 aardstraal (of massa tot 3 als de straal onbekend is),
 *  instraling binnen de ruime bewoonbare zone (0,28 tot 1,5 keer de aarde). */
export function lijktOpAarde(p: Planeet): boolean {
  const s = instraling(p)
  if (s == null || s < ZONE_BUITEN || s > ZONE_BINNEN) return false
  if (p.straal != null) return p.straal >= 0.5 && p.straal <= 1.6
  if (p.massa != null) return p.massa <= 3
  return false
}

/** Zwaartekracht aan het oppervlak, aarde = 1. Alleen als straal én massa bekend zijn. */
export function zwaartekracht(p: Planeet): number | null {
  if (p.straal == null || p.massa == null || p.straal <= 0) return null
  return p.massa / p.straal ** 2
}

/* ── Zelf zien vanuit Nederland ──────────────────────────────────────────── */

export const NL_BREEDTE = 52.09 // Utrecht

/** Hoogste stand boven de horizon vanuit Nederland, in graden. */
export function maxHoogte(dec: number | null): number | null {
  if (dec == null) return null
  return 90 - Math.abs(NL_BREEDTE - dec)
}

export type Zicht = { k: 'oog' | 'kijker' | 'telescoop' | 'groot' | 'onbekend'; tekst: string }

/** Wat heb je nodig om de ster zelf te zien, op een donkere plek? */
export function zicht(vmag: number | null): Zicht {
  if (vmag == null) return { k: 'onbekend', tekst: 'Helderheid van de ster onbekend' }
  if (vmag <= 5.5) return { k: 'oog', tekst: 'Met het blote oog te zien' }
  if (vmag <= 9) return { k: 'kijker', tekst: 'Met een verrekijker te zien' }
  if (vmag <= 13) return { k: 'telescoop', tekst: 'Met een amateurtelescoop te zien' }
  return { k: 'groot', tekst: 'Alleen met grote telescopen' }
}

const MAANDNAAM = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december']

/** De maand waarin de ster rond 22:00 uur op haar hoogst staat (in het zuiden).
 *  Rond 21 maart staat de zon op rechte klimming 0°; elke maand schuift dat
 *  30° op. Een ster staat om middernacht hoog als ze tegenover de zon staat,
 *  om 22:00 uur een halve maand later... dat is ongeveer een maand later. */
export function besteMaand(ra: number | null): string | null {
  if (ra == null) return null
  // Dagen na 21 maart waarop de zon op RA (ra - 180 + 30) staat.
  const zonRa = (((ra - 150) % 360) + 360) % 360
  const dag = 79 + zonRa / 0.9856 // 79 = 21 maart (dag van het jaar, 0-gebaseerd)
  const d = new Date(Date.UTC(2027, 0, 1) + (dag % 365) * 86400000)
  return MAANDNAAM[d.getUTCMonth()]
}

/** Het jaar waarin het licht vertrok dat je vanavond van de ster ziet. */
export function vertrekjaar(pc: number | null, nu = new Date().getFullYear()): number | null {
  const lj = lichtjaar(pc)
  if (lj == null) return null
  return Math.round(nu - lj)
}

export function jaartalTekst(j: number): string {
  if (j >= 0) return `${j}`
  return `${getal(-j, 0)} v.Chr.`
}

/* ── Zoeken en filteren ───────────────────────────────────────────────────── */

export type Zeef = 'alle' | 'aarde' | 'oog' | 'dichtbij' | 'nieuw'
export type Volgorde = 'afstand' | 'nieuw' | 'groot' | 'klein' | 'naam'

export const ZEVEN: { k: Zeef; label: string }[] = [
  { k: 'alle', label: 'Alle' },
  { k: 'aarde', label: 'Lijkt op de aarde' },
  { k: 'oog', label: 'Ster zelf te zien' },
  { k: 'dichtbij', label: 'Binnen 50 lichtjaar' },
  { k: 'nieuw', label: 'Nieuw ontdekt' },
]

export function nieuwsteJaar(ps: Planeet[]): number {
  return ps.reduce((m, p) => Math.max(m, p.jaar ?? 0), 0)
}

/** Zichtbaar vanuit Nederland met verrekijker of blote oog, en hoger dan 15°. */
export function zelfTeZien(p: Planeet): boolean {
  const h = maxHoogte(p.dec)
  return p.vmag != null && p.vmag <= 9 && h != null && h >= 15
}

export function normaliseer(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s\-_.]+/g, '')
}

export function filter(ps: Planeet[], opts: { zoek: string; zeef: Zeef; methode: MethodeSleutel | 'alle'; nieuwJaar: number }): Planeet[] {
  const q = normaliseer(opts.zoek.trim())
  return ps.filter(p => {
    if (q && !normaliseer(p.naam).includes(q) && !normaliseer(p.ster).includes(q)) return false
    if (opts.methode !== 'alle' && methodeSleutel(p.methode) !== opts.methode) return false
    switch (opts.zeef) {
      case 'aarde': return lijktOpAarde(p)
      case 'oog': return zelfTeZien(p)
      case 'dichtbij': return p.parsec != null && lichtjaar(p.parsec)! <= 50
      case 'nieuw': return (p.jaar ?? 0) >= opts.nieuwJaar - 1
      default: return true
    }
  })
}

export function sorteer(ps: Planeet[], v: Volgorde): Planeet[] {
  const n = (x: number | null, leeg: number) => (x == null ? leeg : x)
  const kopie = [...ps]
  switch (v) {
    case 'afstand': return kopie.sort((a, b) => n(a.parsec, 1e9) - n(b.parsec, 1e9))
    case 'nieuw': return kopie.sort((a, b) => (b.publicatie ?? `${b.jaar ?? 0}`).localeCompare(a.publicatie ?? `${a.jaar ?? 0}`) || n(a.parsec, 1e9) - n(b.parsec, 1e9))
    case 'groot': return kopie.sort((a, b) => n(b.straal, -1) - n(a.straal, -1))
    case 'klein': return kopie.sort((a, b) => n(a.straal, 1e9) - n(b.straal, 1e9))
    default: return kopie.sort((a, b) => a.naam.localeCompare(b.naam, 'nl', { numeric: true }))
  }
}

/** Ontdekkingen per jaar per methodegroep, voor de tijdlijn. */
export function perJaar(ps: Planeet[]): { jaar: number; n: Record<MethodeSleutel, number>; totaal: number }[] {
  const m = new Map<number, Record<MethodeSleutel, number>>()
  for (const p of ps) {
    if (!p.jaar) continue
    const r = m.get(p.jaar) ?? { transit: 0, wiebel: 0, lens: 0, foto: 0, overig: 0 }
    r[methodeSleutel(p.methode)]++
    m.set(p.jaar, r)
  }
  const jaren = [...m.keys()]
  const van = Math.min(...jaren), tot = Math.max(...jaren)
  const uit = []
  for (let j = van; j <= tot; j++) {
    const n = m.get(j) ?? { transit: 0, wiebel: 0, lens: 0, foto: 0, overig: 0 }
    uit.push({ jaar: j, n, totaal: Object.values(n).reduce((a, b) => a + b, 0) })
  }
  return uit
}

/** URL-vriendelijke sleutel voor ?planeet=. */
export const sleutelVan = (naam: string) => naam.replace(/\s+/g, '_')
export const naamVan = (sleutel: string) => sleutel.replace(/_/g, ' ')

/* ── Referentieplaneten uit ons eigen zonnestelsel ───────────────────────── */

export const THUIS = [
  { naam: 'Mercurius', periode: 88, straal: 0.383, a: 0.387 },
  { naam: 'Venus', periode: 224.7, straal: 0.949, a: 0.723 },
  { naam: 'Aarde', periode: 365.25, straal: 1, a: 1 },
  { naam: 'Mars', periode: 687, straal: 0.532, a: 1.524 },
  { naam: 'Jupiter', periode: 4333, straal: 11.21, a: 5.2 },
  { naam: 'Saturnus', periode: 10759, straal: 9.45, a: 9.58 },
  { naam: 'Neptunus', periode: 60190, straal: 3.88, a: 30.07 },
]

/* ── Sterrenbeeld uit de naam van de ster ─────────────────────────────────
   Veel heldere sterren met planeten heten naar hun sterrenbeeld: "ups And",
   "51 Peg", "tau Boo". De laatste drie letters zijn dan de officiële IAU-
   afkorting. Bij catalogusnamen (HD 209458, Kepler-22) lukt dat niet. */

export const STERRENBEELD: Record<string, string> = {
  And: 'Andromeda', Ant: 'Luchtpomp', Aps: 'Paradijsvogel', Aqr: 'Waterman', Aql: 'Arend', Ara: 'Altaar',
  Ari: 'Ram', Aur: 'Voerman', Boo: 'Ossenhoeder', Cae: 'Graveerstift', Cam: 'Giraffe', Cnc: 'Kreeft',
  CVn: 'Jachthonden', CMa: 'Grote Hond', CMi: 'Kleine Hond', Cap: 'Steenbok', Car: 'Kiel', Cas: 'Cassiopeia',
  Cen: 'Centaur', Cep: 'Cepheus', Cet: 'Walvis', Cha: 'Kameleon', Cir: 'Passer', Col: 'Duif',
  Com: 'Hoofdhaar', CrA: 'Zuiderkroon', CrB: 'Noorderkroon', Crv: 'Raaf', Crt: 'Beker', Cru: 'Zuiderkruis',
  Cyg: 'Zwaan', Del: 'Dolfijn', Dor: 'Goudvis', Dra: 'Draak', Equ: 'Veulen', Eri: 'Eridanus',
  For: 'Oven', Gem: 'Tweelingen', Gru: 'Kraanvogel', Her: 'Hercules', Hor: 'Slingeruurwerk', Hya: 'Waterslang',
  Hyi: 'Kleine Waterslang', Ind: 'Indiaan', Lac: 'Hagedis', Leo: 'Leeuw', LMi: 'Kleine Leeuw', Lep: 'Haas',
  Lib: 'Weegschaal', Lup: 'Wolf', Lyn: 'Lynx', Lyr: 'Lier', Men: 'Tafelberg', Mic: 'Microscoop',
  Mon: 'Eenhoorn', Mus: 'Vlieg', Nor: 'Winkelhaak', Oct: 'Octant', Oph: 'Slangendrager', Ori: 'Orion',
  Pav: 'Pauw', Peg: 'Pegasus', Per: 'Perseus', Phe: 'Feniks', Pic: 'Schilder', Psc: 'Vissen',
  PsA: 'Zuidervis', Pup: 'Achtersteven', Pyx: 'Kompas', Ret: 'Net', Sge: 'Pijl', Sgr: 'Schutter',
  Sco: 'Schorpioen', Scl: 'Beeldhouwer', Sct: 'Schild', Ser: 'Slang', Sex: 'Sextant', Tau: 'Stier',
  Tel: 'Telescoop', Tri: 'Driehoek', TrA: 'Zuiderdriehoek', Tuc: 'Toekan', UMa: 'Grote Beer', UMi: 'Kleine Beer',
  Vel: 'Zeilen', Vir: 'Maagd', Vol: 'Vliegende Vis', Vul: 'Vosje',
}

const GRIEKS: Record<string, string> = {
  alf: 'Alfa', bet: 'Bèta', gam: 'Gamma', del: 'Delta', eps: 'Epsilon', zet: 'Zèta', eta: 'Èta',
  tet: 'Thèta', iot: 'Jota', kap: 'Kappa', lam: 'Lambda', mu: 'My', nu: 'Ny', ksi: 'Xi', omi: 'Omikron',
  pi: 'Pi', rho: 'Rho', sig: 'Sigma', tau: 'Tau', ups: 'Ypsilon', phi: 'Phi', chi: 'Chi', psi: 'Psi', ome: 'Omega',
}

/** Eigennamen (IAU) van heldere sterren met planeten, voor wie ze aan de hemel zoekt. */
export const EIGENNAAM: Record<string, { naam: string; beeld: string }> = {
  'alf Tau': { naam: 'Aldebaran', beeld: 'Stier' },
  'HD 62509': { naam: 'Pollux', beeld: 'Tweelingen' },
  'gam1 Leo': { naam: 'Algieba', beeld: 'Leeuw' },
  'alf Ari': { naam: 'Hamal', beeld: 'Ram' },
  'bet UMi': { naam: 'Kochab', beeld: 'Kleine Beer' },
  'HD 6860': { naam: 'Mirach', beeld: 'Andromeda' },
  'gam Cep': { naam: 'Errai', beeld: 'Cepheus' },
  'iot Dra': { naam: 'Edasich', beeld: 'Draak' },
  'eps Tau': { naam: 'Ain', beeld: 'Stier' },
  'bet Cnc': { naam: 'Tarf', beeld: 'Kreeft' },
  'eps Eri': { naam: 'Ran', beeld: 'Eridanus' },
  'ups And': { naam: 'Titawin', beeld: 'Andromeda' },
  '51 Peg': { naam: 'Helvetios', beeld: 'Pegasus' },
}

/** Sterrenbeeld en een leesbare naam, of null bij een catalogusnaam. */
export function sterInBeeld(ster: string): { beeld: string; naam: string } | null {
  if (EIGENNAAM[ster]) return EIGENNAAM[ster]
  const m = ster.match(/^(\S+)(?:\s+(\d))?\s+([A-Z][A-Za-z]{2})(?:\s+[A-C])?$/)
  if (!m || !STERRENBEELD[m[3]]) return null
  const [, voor] = m
  const grieks = GRIEKS[voor.replace(/\d+$/, '')]
  const naam = grieks ? `${grieks}${m[2] ? ` ${m[2]}` : ''} ${m[3]}` : ster
  return { beeld: STERRENBEELD[m[3]], naam }
}
