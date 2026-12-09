/* ══════════════════════════════════════════════════════════════════════════
   De gereedschapskist /leren/: één lijst met alle leertools.

   Elke tool woont op /leren/<onderwerp>/ in een eigen map onder app/leren/,
   met een eigen CSS-bestand en een eigen klasse-voorvoegsel (geen nieuwe
   .pl-* klassen). De hub (app/leren/Leren.tsx) en de sitemap lezen deze lijst.

   Aanmelden: zet bij je eigen tool `klaar: true` zodra de pagina in jouw PR
   staat. Verander alleen je eigen blok; elk blok staat los, zodat PR's van
   verschillende tools niet met elkaar botsen. Tools met klaar: false worden
   op de hub niet getoond.
   ══════════════════════════════════════════════════════════════════════════ */

export type Leertool = {
  /** Map onder app/leren/ en het laatste stuk van de URL. */
  pad: string
  titel: string
  /** Eén zin: wat je ermee doet. */
  zin: string
  /** Wat je ervan leert, in een paar woorden (voor de hub-regel). */
  leer: string
  /** Live data (NASA e.d.) of een uitleg-tool. */
  soort: 'data' | 'uitleg'
  klaar: boolean
  /** Tegelbeeld uit de NASA-beeldbank (images.nasa.gov, publiek domein): id + maat die echt bestaat. */
  beeld: { id: string; maat: 'medium' | 'orig'; alt: string; credit: string }
  /** Woorden in een nieuwsartikel waarbij het tipblok naar deze tool wijst. */
  past?: RegExp
}

/** Volledige URL van het tegelbeeld (gaat via de beeldproxy met img()). */
export const leertoolBeeld = (t: Leertool) =>
  `https://images-assets.nasa.gov/image/${t.beeld.id}/${t.beeld.id}~${t.beeld.maat}.jpg`

export const LEERTOOLS: Leertool[] = [
  {
    pad: 'exoplaneten',
    titel: 'Exoplaneetzoeker',
    zin: 'Zoek tussen alle bevestigde planeten bij andere sterren, vergelijk ze met de aarde en ontdek welke van hun sterren je zelf kunt zien.',
    leer: 'Transit- en wiebelmethode, bewoonbare zone, lichtjaren',
    soort: 'data',
    klaar: true,
    beeld: { id: 'PIA21423', maat: 'medium', alt: 'Illustratie van het oppervlak van TRAPPIST-1f met water en een rode ster aan de hemel', credit: 'NASA/JPL-Caltech' },
    past: /exoplane|trappist|bewoonbare zone|planeet bij een andere ster|tess\b|kepler/i,
  },

  {
    pad: 'asteroiden',
    titel: 'Asteroïdentracker',
    zin: 'Welke planetoïden scheren de komende weken langs de aarde, hoe groot zijn ze en hoe dichtbij komen ze?',
    leer: 'Maanafstanden, banen rond de zon, de Torinoschaal',
    soort: 'data',
    klaar: true,
    beeld: { id: 'PIA25329', maat: 'medium', alt: 'Illustratie van de DART-sonde vlak voor de planetoïde Dimorphos', credit: 'NASA/Johns Hopkins APL' },
    past: /astero[iï]de|planeto[iï]de|aardscheerder|apophis|bennu|dimorphos|\bdart\b|psyche/i,
  },

  {
    pad: 'zwarte-gaten',
    titel: 'Zwarte gaten',
    zin: 'Wat gebeurt er als je een zwart gat nadert, en waarom zie je het toch?',
    leer: 'Waarnemingshorizon, tijdrek, accretieschijven',
    soort: 'uitleg',
    klaar: true,
    beeld: { id: 'PIA22085', maat: 'medium', alt: 'Tekening van een zwart gat dat gas wegtrekt van een begeleidende ster, met een gloeiende schijf', credit: 'NASA/JPL-Caltech' },
    past: /zwart(e)? gat|black hole|sagittarius a|waarnemingshorizon|quasar/i,
  },

  {
    pad: 'wormgaten',
    titel: 'Wormgaten',
    zin: 'Vlieg door een doorgerekend wormgat en ontdek wat de natuurkunde er echt over zegt.',
    leer: 'Kromming van ruimte, exotische materie, tijdreizen',
    soort: 'uitleg',
    klaar: true,
    beeld: { id: 'GSFC_20171208_Archive_e000791', maat: 'orig', alt: 'Hubble-foto van sterrenstelsels met gebogen lichtbogen: licht dat door zwaartekracht om een cluster heen buigt', credit: 'ESA/Hubble & NASA' },
    past: /wormgat|gravitatielens|zwaartekrachtlens|einstein|ruimtetijd|zwaartekrachtgolf/i,
  },

  {
    pad: 'kwantum',
    titel: 'Kwantummechanica',
    zin: 'Waarom de kleinste dingen zich vreemd gedragen.',
    leer: 'Golven en deeltjes, onzekerheid, kwantumsprongen',
    soort: 'uitleg',
    klaar: true,
    beeld: { id: 'PIA04227', maat: 'orig', alt: 'Een stukje van de Orionnevel met een boeggolf rond de jonge ster LL Orionis', credit: 'NASA en het Hubble Heritage Team (STScI/AURA)' },
    past: /kwantum|quantum|spectrum|spectroscop|neutronenster/i,
  },

  {
    pad: 'snaartheorie',
    titel: 'Snaartheorie',
    zin: 'Wat als alles bestaat uit trillende snaartjes?',
    leer: 'Extra dimensies, trillingen, de zoektocht naar één theorie',
    soort: 'uitleg',
    klaar: true,
    beeld: { id: 'GSFC_20171208_Archive_e001651', maat: 'medium', alt: 'Duizenden verre sterrenstelsels in het eXtreme Deep Field van Hubble', credit: 'NASA, ESA, G. Illingworth e.a.' },
    past: /snaartheorie|donkere (materie|energie)|oerknal|big bang|deep field|kosmolog/i,
  },
]

export const KLARE_TOOLS = LEERTOOLS.filter(t => t.klaar)
