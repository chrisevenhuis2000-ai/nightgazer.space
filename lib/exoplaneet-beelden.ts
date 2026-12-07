/* Beelden bij de exoplaneetzoeker, met de hand gekozen uit de NASA Image and
   Video Library (images.nasa.gov, publiek domein). Alleen NASA/JPL/STScI/KSC.

   `soort` zegt eerlijk wat het is: een illustratie (artist's concept, want
   bijna geen exoplaneet is ooit als bolletje gefotografeerd), een echte foto
   of een echte meting. De pagina zet dat er altijd bij. */

export type BeeldSoort = 'illustratie' | 'foto' | 'meting'

/** `alleenOrig`: de bibliotheek heeft van dit beeld geen verkleinde versies. */
export type Beeld = { id: string; soort: BeeldSoort; credit: string; alt: string; alleenOrig?: boolean }

export const beeldUrl = (b: Beeld, maat: 'small' | 'medium' | 'large' = 'medium') =>
  `https://images-assets.nasa.gov/image/${b.id}/${b.id}~${b.alleenOrig ? 'orig' : maat}.jpg`

export const SOORT_LABEL: Record<BeeldSoort, string> = {
  illustratie: 'Illustratie',
  foto: 'Echte foto',
  meting: 'Echte meting',
}

/** Beroemde planeten voor de beeldstrook bovenaan, met één zin uitleg. */
export const BEROEMD: { planeet: string; titel: string; zin: string; beeld: Beeld }[] = [
  {
    planeet: 'TRAPPIST-1 f', titel: 'TRAPPIST-1 f',
    zin: 'Een van zeven aardachtige planeten rond één kleine rode ster, op 41 lichtjaar.',
    beeld: { id: 'PIA21423', soort: 'illustratie', credit: 'NASA/JPL-Caltech', alt: 'Illustratie van het oppervlak van TRAPPIST-1f met water en de rode ster aan de hemel' },
  },
  {
    planeet: 'Kepler-186 f', titel: 'Kepler-186 f',
    zin: 'De eerste planeet zo groot als de aarde in de bewoonbare zone (2014).',
    beeld: { id: 'PIA17999', soort: 'illustratie', credit: 'NASA Ames/SETI Institute/JPL-Caltech', alt: 'Illustratie van Kepler-186f, een blauwgroene planeet bij een rode ster' },
  },
  {
    planeet: 'Kepler-452 b', titel: 'Kepler-452 b',
    zin: 'De "grote, oudere neef" van de aarde, rond een ster als de zon.',
    beeld: { id: 'PIA19825', soort: 'illustratie', credit: 'NASA Ames/JPL-Caltech/T. Pyle', alt: 'Illustratie van Kepler-452b, een rotsachtige planeet met wolken' },
  },
  {
    planeet: '55 Cnc e', titel: '55 Cancri e',
    zin: 'Een superaarde zo heet dat het oppervlak waarschijnlijk deels gesmolten lava is.',
    beeld: { id: 'PIA20068', soort: 'illustratie', credit: 'NASA/JPL-Caltech', alt: 'Illustratie van 55 Cancri e met gloeiende lavastromen' },
  },
  {
    planeet: 'Kepler-16 b', titel: 'Kepler-16 b',
    zin: 'Een echte "Tatooine": deze planeet draait om twee sterren tegelijk.',
    beeld: { id: 'PIA14724', soort: 'illustratie', credit: 'NASA/JPL-Caltech/T. Pyle', alt: 'Illustratie van twee zonnen die ondergaan boven Kepler-16b' },
  },
  {
    planeet: 'HR 8799 e', titel: 'HR 8799',
    zin: 'Geen tekening: vier reuzenplaneten echt gefotografeerd, met het sterlicht weggefilterd.',
    beeld: { id: 'PIA17010', alleenOrig: true, soort: 'foto', credit: 'NASA/JPL-Caltech/Palomar Observatory', alt: 'Echte opname van vier lichtpuntjes rond de weggefilterde ster HR 8799' },
  },
]

/** Beeld voor de planeetkaart, op planeetnaam of op ster. */
const PER_PLANEET: Record<string, Beeld> = {
  'Kepler-22 b': { id: 'PIA14882', soort: 'illustratie', credit: 'NASA/Ames/JPL-Caltech', alt: 'Illustratie van Kepler-22b in de bewoonbare zone' },
  'Kepler-7 b': { id: 'PIA17445', soort: 'illustratie', credit: 'NASA/JPL-Caltech/MIT', alt: 'Illustratie van de half bewolkte gasreus Kepler-7b' },
  'Kepler-1649 c': { id: 'PIA23690', soort: 'illustratie', credit: 'NASA/Ames/JPL-Caltech/T. Pyle', alt: 'Illustratie van het oppervlak van Kepler-1649c' },
  'WASP-96 b': { id: 'wasp-96_b_transmission_spectrum', soort: 'meting', credit: 'NASA, ESA, CSA, STScI', alt: 'Webb-spectrum van WASP-96 b met de vingerafdruk van water' },
}
const PER_STER: Record<string, Beeld> = {
  'TRAPPIST-1': { id: 'PIA22094', soort: 'illustratie', credit: 'NASA/JPL-Caltech', alt: 'Illustratie van de zeven planeten van TRAPPIST-1 naast elkaar' },
  'HR 8799': BEROEMD[5].beeld,
}

export function beeldVoor(planeet: string, ster: string): Beeld | null {
  const b = BEROEMD.find(x => x.planeet === planeet)
  return PER_PLANEET[planeet] ?? b?.beeld ?? PER_STER[ster] ?? null
}

/** Echte waarnemingen en de instrumenten, voor het blok "Wat telescopen echt zien". */
export const ECHT: { titel: string; tekst: string; planeet?: string; beeld: Beeld }[] = [
  {
    titel: 'Vier planeten op de foto',
    tekst: 'Met de Palomar-telescoop is het licht van de ster HR 8799 weggefilterd. De vier stipjes eromheen zijn gasreuzen, zelf gefotografeerd. Dit lukt alleen bij jonge, hete planeten ver van hun ster.',
    planeet: 'HR 8799 e',
    beeld: BEROEMD[5].beeld,
  },
  {
    titel: 'Water in de lucht van een verre planeet',
    tekst: 'De James Webb-telescoop ving het sterlicht dat door de dampkring van WASP-96 b scheen. Bij bepaalde kleuren valt er meer weg: dat is de vingerafdruk van waterdamp.',
    planeet: 'WASP-96 b',
    beeld: PER_PLANEET['WASP-96 b'],
  },
  {
    titel: 'TESS, de planetenjager',
    tekst: 'De satelliet TESS (hier in 2018, vlak voor de lancering) meet de helderheid van honderdduizenden sterren en zoekt naar de kleine dipjes van de overgangsmethode.',
    beeld: { id: 'KSC-20180212-PH-JBS03_0088', soort: 'foto', credit: 'NASA/Kim Shiflett', alt: 'De TESS-satelliet in een cleanroom bij Kennedy Space Center' },
  },
]
