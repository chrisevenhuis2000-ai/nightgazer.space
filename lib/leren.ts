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
}

export const LEERTOOLS: Leertool[] = [
  {
    pad: 'exoplaneten',
    titel: 'Exoplaneetzoeker',
    zin: 'Zoek tussen alle bevestigde planeten bij andere sterren, vergelijk ze met de aarde en ontdek welke van hun sterren je zelf kunt zien.',
    leer: 'Transit- en wiebelmethode, bewoonbare zone, lichtjaren',
    soort: 'data',
    klaar: true,
  },

  {
    pad: 'asteroiden',
    titel: 'Asteroïdentracker',
    zin: 'Welke planetoïden scheren de komende weken langs de aarde, hoe groot zijn ze en hoe dichtbij komen ze?',
    leer: 'Maanafstanden, banen rond de zon, de Torinoschaal',
    soort: 'data',
    klaar: false,
  },

  {
    pad: 'zwarte-gaten',
    titel: 'Zwarte gaten',
    zin: 'Wat gebeurt er als je een zwart gat nadert, en waarom zie je het toch?',
    leer: 'Waarnemingshorizon, tijdrek, accretieschijven',
    soort: 'uitleg',
    klaar: false,
  },

  {
    pad: 'wormgaten',
    titel: 'Wormgaten',
    zin: 'Vlieg door een doorgerekend wormgat en ontdek wat de natuurkunde er echt over zegt.',
    leer: 'Kromming van ruimte, exotische materie, tijdreizen',
    soort: 'uitleg',
    klaar: false,
  },

  {
    pad: 'kwantum',
    titel: 'Kwantummechanica',
    zin: 'Waarom de kleinste dingen zich vreemd gedragen.',
    leer: 'Golven en deeltjes, onzekerheid, kwantumsprongen',
    soort: 'uitleg',
    klaar: false,
  },

  {
    pad: 'snaartheorie',
    titel: 'Snaartheorie',
    zin: 'Wat als alles bestaat uit trillende snaartjes?',
    leer: 'Extra dimensies, trillingen, de zoektocht naar één theorie',
    soort: 'uitleg',
    klaar: false,
  },
]

export const KLARE_TOOLS = LEERTOOLS.filter(t => t.klaar)
