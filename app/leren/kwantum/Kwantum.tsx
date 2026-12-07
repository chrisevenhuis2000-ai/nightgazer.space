'use client'

/* ══════════════════════════════════════════════════════════════════════════
   Leertool kwantummechanica — /leren/kwantum

   Compositie: een cursus in zes hoofdstukken, als een leesboek met een
   instrument ernaast. Links de tekst op jouw leesniveau (dezelfde ladder en
   dezelfde opgeslagen keuze als /educatie), rechts de figuur waar je aan
   schuift; op de telefoon staan ze onder elkaar. Elk hoofdstuk eindigt met
   "Aan de hemel" (waar zie je dit terug als sterrenkijker) en één rustige
   vraag om jezelf te toetsen. Geen punten, geen badges.

   Stijl: eigen klassen met voorvoegsel .kw- in kwantum.css; de .pl-*
   bouwstenen uit plate.css worden alleen hergebruikt, niet herdefinieerd.
   ══════════════════════════════════════════════════════════════════════════ */

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { SiteFooter } from '@/app/components/SiteFooter'
import { archivo, FOOTER_COLS, PlateHead, editionLabel, Ladder, img } from '@/app/_plate/shared'
import { Figuur, type Level } from './Figuren'
import './kwantum.css'

const LEVEL_STORE = 'nightgazer_leesniveau'
const NIVEAUS: { key: Level; label: string; uitleg: string }[] = [
  { key: 'beg', label: 'Beginner', uitleg: 'Geen voorkennis nodig: beeldspraak en gewone woorden.' },
  { key: 'ama', label: 'Amateur', uitleg: 'Met echte getallen en de namen die sterrenkundigen gebruiken.' },
  { key: 'pro', label: 'Pro', uitleg: 'Met de formules erbij, en waar het model vereenvoudigt.' },
]

/* Beelden: alleen NASA-beeldbank (images.nasa.gov), met de credit uit de
   metadata. Ze houden hun eigen kleur (.pl-emulsion--kleur): in een les over
   licht en spectra is de kleur zelf de informatie. */
type Beeld = { nasaId: string; maat: 'orig' | 'large' | 'medium'; titel: string; uitleg: string; credit: string }
type Vraag = { v: string; opties: string[]; goed: number; uitleg: string }
type Hoofdstuk = {
  id: string
  titel: string
  kort: string
  tekst: Record<Level, string[]>
  hemel: string[]
  beelden: Beeld[]
  vraag: Vraag
}

const nasaBeeld = (b: Beeld) => `https://images-assets.nasa.gov/image/${b.nasaId}/${b.nasaId}~${b.maat}.jpg`

const HOOFDSTUKKEN: Hoofdstuk[] = [
  {
    id: 'licht',
    titel: 'Licht komt in pakketjes',
    kort: 'Waarom fel rood licht niets doet en zwak blauw licht wel.',
    tekst: {
      beg: [
        'Licht lijkt een gelijkmatige stroom, maar het komt in piepkleine pakketjes: fotonen. Hoeveel energie zo’n pakketje heeft, hangt af van de kleur. Een blauw foton heeft meer energie dan een rood.',
        'Schijn je licht op een stukje metaal, dan kan één foton één elektron losschoppen. Maar alleen als dat ene pakketje genoeg energie heeft. Daarom doet fel rood licht niets, en zwak blauw licht wel.',
      ],
      ama: [
        'Een foton met golflengte λ draagt een energie van 1240 gedeeld door λ (in elektronvolt, met λ in nanometer). Rood licht van 650 nm: 1,9 eV. Blauw licht van 450 nm: 2,8 eV.',
        'Natrium laat een elektron los vanaf ongeveer 2,3 eV, dus bij licht van zo’n 540 nm en korter. Feller licht betekent méér fotonen en dus méér elektronen, maar niet snellere. Dat kon de oude golftheorie van licht niet verklaren.',
      ],
      pro: [
        'Einstein (1905): E = hf = hc/λ. De maximale bewegingsenergie van een losgemaakt elektron is E_k = hf − W, met W de uittree-arbeid van het metaal (natrium ≈ 2,3 eV).',
        'Intensiteit schaalt de fotonenstroom, niet de energie per foton. Er is ook geen vertraging bij zwak licht, terwijl een klassieke golf eerst energie zou moeten ophopen. Dit leverde Einstein in 1921 de Nobelprijs op, niet de relativiteitstheorie.',
      ],
    },
    hemel: [
      'De camerachip in je telefoon, in een astrocamera en in de James Webb-telescoop werkt op hetzelfde idee: elk foton dat de chip raakt maakt een elektron los, en de chip telt die elektronen.',
      'Bij een lange belichting van een zwak sterrenstelsel tel je dus letterlijk losse fotonen, die soms miljoenen jaren onderweg waren voordat ze in jouw pixel vielen.',
    ],
    beelden: [{
      nasaId: 'GSFC_20171208_Archive_e000368', maat: 'orig',
      titel: 'De gouden spiegel van de James Webb-telescoop, tijdens de bouw',
      uitleg: 'Goud weerkaatst infrarood licht bijna volledig. Achter deze spiegel tellen detectoren de fotonen één voor één.',
      credit: 'NASA · Goddard Space Flight Center',
    }],
    vraag: {
      v: 'Je zet een heel felle rode lamp op een plaatje natrium. Wat gebeurt er?',
      opties: ['Er komen veel elektronen vrij', 'Er komen langzame elektronen vrij', 'Er komt geen enkel elektron vrij'],
      goed: 2,
      uitleg: 'Elk rood foton heeft maar zo’n 1,9 eV, te weinig voor natrium. Meer fotonen helpen niet: één foton maakt één elektron los, of niet.',
    },
  },
  {
    id: 'spleten',
    titel: 'Eén deeltje, twee spleten',
    kort: 'Hoe losse stipjes samen een golfpatroon tekenen.',
    tekst: {
      beg: [
        'Stuur fotonen één voor één op een plaatje met twee smalle spleten. Elk foton komt als één stipje op het scherm aan, als een deeltje. Maar na duizenden stipjes zie je strepen: het patroon van een golf die door beide spleten tegelijk ging.',
        'Kijk je met een meter door welke spleet elk foton gaat, dan verdwijnen de strepen. Wat het foton doet, hangt af van of je de route vastlegt.',
      ],
      ama: [
        'Elk foton heeft een kansgolf die door beide spleten gaat en met zichzelf samenvalt. Waar de golven elkaar versterken, landen veel fotonen; waar ze elkaar uitdoven, geen enkel. Welk foton waar landt, is echt toeval; het patroon niet.',
        'Leg je de route vast, dan is er maar één golf per foton en geen streeppatroon. Dit werkt niet alleen met licht: ook met elektronen, atomen en zelfs moleculen van zo’n 2000 atomen.',
      ],
      pro: [
        'De kans om op plek y te landen is |ψ₁ + ψ₂|² = |ψ₁|² + |ψ₂|² + 2 Re(ψ₁*ψ₂). Die laatste kruisterm maakt de strepen, met onderlinge afstand Δy = λL/d.',
        'Padinformatie maakt de twee bijdragen onderscheidbaar; de kruisterm middelt dan weg (decoherentie) en je houdt |ψ₁|² + |ψ₂|² over. Het meetapparaat hoeft daarvoor niet "bewust" te kijken: elke vastgelegde route is genoeg.',
      ],
    },
    hemel: [
      'Sterrenkundigen gebruiken dezelfde interferentie heel bewust. Koppel je telescopen op grote afstand van elkaar, dan geven hun samengevoegde golven het detail van één reuzentelescoop zo groot als de afstand ertussen.',
      'Zo maakte de Event Horizon Telescope, met schotels verspreid over de aarde, de eerste foto van een zwart gat.',
    ],
    beelden: [{
      nasaId: 'PIA23122', maat: 'orig',
      titel: 'Sterrenstelsel M87 door de Spitzer-telescoop, met inzet het zwarte gat gezien door de Event Horizon Telescope',
      uitleg: 'Het kleine beeld van het zwarte gat bestaat alleen doordat radiogolven van schotels over de hele aarde samen interfereren.',
      credit: 'NASA/JPL-Caltech/IPAC · Event Horizon Telescope Collaboration',
    }],
    vraag: {
      v: 'Wat gebeurt er met de strepen als je meet door welke spleet elk foton gaat?',
      opties: ['Ze worden scherper', 'Ze verdwijnen', 'Ze schuiven een stukje op'],
      goed: 1,
      uitleg: 'Met een vastgelegde route is er per foton maar één golf, en zonder twee golven is er niets om samen strepen te maken. Probeer het in de figuur: zet de meter aan.',
    },
  },
  {
    id: 'treden',
    titel: 'Trappetjes in het atoom',
    kort: 'Waarom elk atoom zijn eigen streepjescode van kleuren heeft.',
    tekst: {
      beg: [
        'Een elektron in een atoom kan niet zomaar overal zitten. Het staat altijd op een vaste trede, net als op een trap. Valt het een trede omlaag, dan geeft het precies één foton af, met precies de kleur die bij die sprong hoort.',
        'Elk soort atoom heeft zijn eigen trap, en dus zijn eigen streepjescode van kleuren. Waterstof, het meest voorkomende atoom in het heelal, gloeit vooral dieprood.',
      ],
      ama: [
        'De treden van waterstof liggen op −13,6 eV gedeeld door n², met n = 1, 2, 3 enzovoort. Een val van trede 3 naar trede 2 levert 1,89 eV op: rood licht van 656 nm, de beroemde H-alfa-lijn.',
        'Vallen naar trede 1 geeft ultraviolet (de Lyman-reeks), naar trede 2 zichtbaar licht (Balmer), naar trede 3 infrarood (Paschen). Omgekeerd kan een atoom ook precies zo’n foton opslokken om een trede omhoog te gaan.',
      ],
      pro: [
        '1/λ = R_H (1/n₁² − 1/n₂²), met R_H ≈ 1,0968 × 10⁷ m⁻¹. Voor n₂ → ∞ vind je de ionisatie-energie van 13,6 eV.',
        'Het trappetjesmodel is het model van Bohr (1913). Het geeft de juiste energieën voor waterstof, maar het elektron draait niet echt in een baantje. In de volledige kwantummechanica is het een staande golf rond de kern (een orbitaal), en de treden volgen uit de Schrödingervergelijking.',
      ],
    },
    hemel: [
      'Het rode licht van de Orionnevel is H-alfa: waterstof die door ultraviolet licht van hete jonge sterren wordt aangeslagen en daarna terugvalt. Met een H-alfa-filter fotografeer je precies dat licht.',
      'Andersom slokt koeler gas in de buitenlaag van een ster juist die kleuren op, en zie je donkere lijnen in het sterlicht. Zo weten we waar sterren van gemaakt zijn, zonder er ooit te komen.',
      'En een heel kleine sprong in waterstof, het omklappen van de draairichting van het elektron, geeft radiostraling van 21 centimeter. Daarmee is de spiraalvorm van onze eigen Melkweg in kaart gebracht.',
    ],
    beelden: [{
      nasaId: 'PIA04227', maat: 'orig',
      titel: 'Een stukje van de Orionnevel door Hubble, met een boeggolf rond de jonge ster LL Orionis',
      uitleg: 'De kleuren in nevels komen van atomen die een trede terugvallen: waterstof, zuurstof en stikstof elk met hun eigen lijnen.',
      credit: 'NASA en het Hubble Heritage Team (STScI/AURA)',
    }],
    vraag: {
      v: 'Waarom heeft elk soort atoom zijn eigen patroon van kleuren?',
      opties: ['Omdat de treden bij elk atoom op andere hoogtes liggen', 'Omdat elk atoom een andere temperatuur heeft', 'Omdat het licht onderweg naar ons verkleurt'],
      goed: 0,
      uitleg: 'De kleur hoort bij de hoogte van de sprong, en elk atoom heeft zijn eigen trap. Daarom werkt een spectrum als een vingerafdruk.',
    },
  },
  {
    id: 'onzeker',
    titel: 'Je kunt niet alles tegelijk weten',
    kort: 'Waarom een elektron niet in de kern valt.',
    tekst: {
      beg: [
        'Hoe preciezer je weet wáár een elektron is, hoe minder je weet hoe snel het gaat. Dat ligt niet aan slechte meetinstrumenten: zo werkt de natuur.',
        'Een golf die op één puntje geperst zit, bestaat uit heel veel golflengtes door elkaar, en elke golflengte hoort bij een andere snelheid. Samendrukken in de ruimte betekent uitsmeren in snelheid.',
      ],
      ama: [
        'Pers je een elektron samen tot de maat van een atoom, zo’n 0,05 nanometer, dan is zijn snelheid onzeker tot ruim 1000 km/s. Hoe kleiner de ruimte, hoe wilder het beweegt.',
        'Daarom valt een elektron niet in de kern, ook al trekt die het aan. Dichterbij komen kost meer bewegingsenergie dan het oplevert. Die balans bepaalt hoe groot atomen zijn, en dus ook hoe groot jij bent.',
      ],
      pro: [
        'Heisenberg: Δx · Δp ≥ ħ/2. Voor een elektron is dat Δx · Δv ≥ ħ/(2mₑ) ≈ 57,9 nm·km/s. Een gaussisch golfpakket zit precies op die ondergrens.',
        'Het snelheidsspectrum is de fouriertransformatie van de golf in de ruimte. De onzekerheid is dus een eigenschap van golven, geen meetfout. Voor tijd en energie geldt een vergelijkbare relatie: ΔE · Δt ≳ ħ/2.',
      ],
    },
    hemel: [
      'Dezelfde onzekerheid geldt voor tijd en energie. Hoe korter een atoom ongestoord op een trede blijft, hoe minder scherp de energie van zijn foton vastligt, en hoe breder de spectraallijn.',
      'In de dichte atmosfeer van een ster botsen atomen voortdurend, en worden lijnen breder. In ijle nevels blijven ze smal. Uit de breedte van een lijn lezen sterrenkundigen zo af hoe dicht het gas is.',
    ],
    beelden: [{
      nasaId: 'iss057e106407', maat: 'large',
      titel: 'Het Cold Atom Lab in het ISS, november 2018',
      uitleg: 'Hier koelt NASA wolkjes atomen af tot een tienmiljardste graad boven het absolute nulpunt. Dan zijn de atomen zo traag dat hun golfkarakter zichtbaar wordt: een kwantumlab in de ruimte.',
      credit: 'NASA · ISS Expeditie 57',
    }],
    vraag: {
      v: 'Je perst een elektron in een steeds kleinere ruimte. Wat gebeurt er met zijn snelheid?',
      opties: ['Die wordt onzekerder, en gemiddeld groter', 'Die wordt nul, want het zit vast', 'Die verandert niet'],
      goed: 0,
      uitleg: 'Een smallere vlek in de ruimte geeft een bredere vlek in snelheid. Schuif in de figuur naar links en kijk hoe de onderste vlek uitwaaiert.',
    },
  },
  {
    id: 'tunnel',
    titel: 'Door een muur lopen',
    kort: 'Het kwantumeffect waardoor de zon schijnt.',
    tekst: {
      beg: [
        'Gooi je een bal tegen een muur, dan komt hij altijd terug. Een elektron niet altijd. Omdat het ook een golf is, lekt een klein stukje van die golf door de muur heen. Af en toe duikt het deeltje aan de andere kant op.',
        'Hoe dikker en hoger de muur, hoe kleiner die kans. Maar nul wordt hij nooit.',
      ],
      ama: [
        'De kans neemt ruwweg exponentieel af met de dikte. Een elektron van 5 eV tegen een muur van 6 eV en 0,5 nanometer dik komt er ongeveer 1 op de 75 keer doorheen. Maak de muur twee keer zo dik en het is nog maar 1 op de 12.700.',
        'Dit is geen theorie op papier: de tunnelmicroscoop, waarmee je losse atomen ziet, en het flashgeheugen in je telefoon werken op dit effect.',
      ],
      pro: [
        'In de barrière wordt de golf ψ ∝ e^(−κx), met κ = √(2m(V − E))/ħ. Voor een rechthoekige barrière met hoogte V en dikte a geldt exact T = [1 + V² sinh²(κa) / (4E(V − E))]⁻¹; voor dikke barrières is dat ongeveer e^(−2κa).',
        'In de zon gaat het om de Coulombbarrière tussen twee protonen; Gamow (1928) rekende uit dat de tunnelkans daar sterk afhangt van de botsingsenergie. Fusie gebeurt in een smal energievenster, de Gamow-piek.',
      ],
    },
    hemel: [
      'In de kern van de zon is het ongeveer 15 miljoen graden. Dat klinkt heet, maar het is lang niet genoeg om twee protonen zo hard op elkaar te laten botsen dat ze hun elektrische afstoting overwinnen. Daarvoor zou het in de orde van tien miljard graden moeten zijn.',
      'De protonen tunnelen door die afstotingsmuur heen. De kans per botsing is minuscuul, maar er zijn zóveel protonen dat de zon al 4,6 miljard jaar schijnt. Zonder tunneleffect: geen zonlicht, en geen jij om ernaar te kijken.',
    ],
    beelden: [{
      nasaId: 'GSFC_20171208_Archive_e000878', maat: 'orig',
      titel: 'De zon in extreem ultraviolet, met een zonnevlam op 4 december 2014',
      uitleg: 'Al dit licht begint diep in de kern, waar protonen door hun afstotingsmuur heen tunnelen en samensmelten tot helium.',
      credit: 'NASA/SDO',
    }],
    vraag: {
      v: 'Waarom kan de zon schijnen, terwijl het in haar kern “maar” 15 miljoen graden is?',
      opties: ['Omdat het toch heet genoeg is om de afstoting te overwinnen', 'Omdat protonen door de afstotingsmuur heen tunnelen', 'Omdat de zon nog nagloeit van haar ontstaan'],
      goed: 1,
      uitleg: 'Klassiek komen de protonen niet dicht genoeg bij elkaar. Door het tunneleffect lukt het af en toe toch, en met zoveel protonen is af en toe genoeg.',
    },
  },
  {
    id: 'dwerg',
    titel: 'Kwantumdruk houdt dode sterren overeind',
    kort: 'Witte dwergen, de grens van Chandrasekhar en wat daarna komt.',
    tekst: {
      beg: [
        'Als een ster als de zon is opgebrand, blijft er een witte dwerg over: zo zwaar als de zon, maar zo groot als de aarde. Wat houdt hem tegen om verder in te storten? Elektronen. Ze weigeren in dezelfde toestand te zitten en duwen elkaar weg.',
        'Raar maar waar: een zwaardere witte dwerg is kleiner. En boven ongeveer 1,4 keer de massa van de zon houdt het helemaal op.',
      ],
      ama: [
        'Volgens het uitsluitingsprincipe van Pauli kunnen twee elektronen nooit in precies dezelfde toestand zitten. Pers je ze samen, dan moeten ze uitwijken naar steeds hogere snelheden. Die beweging geeft een druk: ontaardingsdruk.',
        'Die druk hangt niet af van de temperatuur. Een witte dwerg kan dus miljarden jaren afkoelen zonder te krimpen. Een theelepel witte-dwergmaterie weegt meer dan tien ton.',
      ],
      pro: [
        'Niet-relativistisch geldt P ∝ ρ^(5/3) en R ∝ M^(−1/3). Bij hogere massa worden de elektronen relativistisch en groeit de druk nog maar als ρ^(4/3). Dan bestaat er een maximale massa: de Chandrasekhar-grens, ongeveer 1,44 M☉ (Chandrasekhar 1931, Nobelprijs 1983).',
        'De lijn in de figuur is de benadering van Nauenberg (1972): R ≈ 0,0112 R☉ · (M/M_Ch)^(−1/3) · √(1 − (M/M_Ch)^(4/3)), voor een koude dwerg van koolstof en zuurstof.',
      ],
    },
    hemel: [
      'Sirius, de helderste ster aan onze nachthemel, heeft een witte dwerg als begeleider: Sirius B, iets zwaarder dan de zon en kleiner dan de aarde. Door het felle licht van Sirius A is hij met een amateurtelescoop lastig te zien, maar 40 Eridani B in het Eridanus staat vrij en is bij goede omstandigheden wel te vinden.',
      'Gaat een sterkern over de grens, dan worden de elektronen in de protonen gedrukt en ontstaat een neutronenster, waar neutronen dezelfde kwantumtruc doen. Wordt ook die te zwaar, dan houdt niets het meer tegen: een zwart gat.',
    ],
    beelden: [{
      nasaId: 'southern_ring_nebula', maat: 'large',
      titel: 'De Zuidelijke Ringnevel door de James Webb-telescoop, in nabij- en midden-infrarood naast elkaar',
      uitleg: 'Zo eindigt een ster als de zon: hij blaast zijn buitenlagen weg en in het midden blijft een witte dwerg over. In het rechterbeeld, in midden-infrarood, zie je hem als het rode puntje in het hart.',
      credit: 'NASA, ESA, CSA, STScI',
    }],
    vraag: {
      v: 'Wat gebeurt er met een witte dwerg als je er massa bij doet?',
      opties: ['Hij wordt groter', 'Hij wordt kleiner', 'Hij blijft even groot'],
      goed: 1,
      uitleg: 'Meer massa drukt de elektronen dichter op elkaar; ze vinden pas evenwicht in een kleinere bol. Bij ongeveer 1,44 zonsmassa lukt dat helemaal niet meer.',
    },
  },
]

/* ── De ladder (zelfde opmaak en opslag als /educatie) ── */
function LadderBar({ level, onPick }: { level: Level; onPick: (l: Level) => void }) {
  return (
    <div className="pl-ladderbar">
      <div className="pl-ladderbar__in">
        <span className="pl-ladderbar__lab pl-label">Leesniveau</span>
        <div style={{ display: 'flex', flex: 1, minWidth: 0 }} role="group" aria-label="Kies je leesniveau">
          {NIVEAUS.map(l => (
            <button key={l.key} type="button" className="pl-rung" aria-pressed={level === l.key} onClick={() => onPick(l.key)}>
              <Ladder level={l.key} />
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ── Toets jezelf: één vraag, opnieuw proberen mag ── */
function Toets({ id, vraag }: { id: string; vraag: Vraag }) {
  const [keus, setKeus] = useState<number | null>(null)
  const goed = keus === vraag.goed
  return (
    <div className="kw-toets" role="group" aria-labelledby={`kw-v-${id}`}>
      <p className="pl-label">Toets jezelf</p>
      <p id={`kw-v-${id}`} className="kw-toets__v">{vraag.v}</p>
      <div className="kw-toets__opties">
        {vraag.opties.map((o, i) => (
          <button key={o} type="button" className="kw-optie" aria-pressed={keus === i}
            data-uit={keus === i ? (i === vraag.goed ? 'goed' : 'fout') : undefined}
            onClick={() => setKeus(i)}>
            {o}
          </button>
        ))}
      </div>
      <p className="kw-toets__uitleg" aria-live="polite">
        {keus !== null && (
          <><strong data-uit={goed ? 'goed' : 'fout'}>{goed ? 'Klopt.' : 'Niet helemaal. Probeer het nog eens.'}</strong>{goed && <> {vraag.uitleg}</>}</>
        )}
      </p>
    </div>
  )
}

function Hemel({ h }: { h: Hoofdstuk }) {
  return (
    <aside className="kw-hemel" aria-label={`Aan de hemel: ${h.titel}`}>
      <p className="pl-label">Aan de hemel</p>
      {h.hemel.map((p, i) => <p key={i} className="pl-body-s">{p}</p>)}
    </aside>
  )
}

function Platen({ beelden }: { beelden: Beeld[] }) {
  return (
    <div className="kw-platen">
      {beelden.map(b => (
        <figure key={b.nasaId} className="kw-beeld">
          <a href={`https://images.nasa.gov/details/${b.nasaId}`} target="_blank" rel="noopener noreferrer"
            aria-label={`${b.titel} (opent NASA-beeldbank)`}>
            <span className="pl-emulsion pl-emulsion--kleur kw-beeld__img">
              <img src={img(nasaBeeld(b), 1100)} alt={b.titel} loading="lazy" decoding="async" />
            </span>
          </a>
          <figcaption>
            <span className="kw-beeld__t">{b.titel}</span>
            <span className="kw-beeld__u">{b.uitleg}</span>
            <span className="kw-beeld__c">{b.credit}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

function Sectie({ h, i, level }: { h: Hoofdstuk; i: number; level: Level }) {
  return (
    <section id={h.id} className="pl-wrap kw-hfst" aria-labelledby={`kw-t-${h.id}`}>
      <div className="kw-hfst__kop">
        <span className="pl-label">Hoofdstuk <span className="pl-num">{i + 1}</span> van 6</span>
        <h2 id={`kw-t-${h.id}`} className="pl-h2">{h.titel}</h2>
      </div>
      <div className="kw-hfst__grid">
        <div className="kw-hfst__tekst">
          <div key={level} className="kw-lees">
            {h.tekst[level].map((p, j) => <p key={j} className="pl-body">{p}</p>)}
          </div>
          <Platen beelden={h.beelden} />
          <Hemel h={h} />
          <Toets id={h.id} vraag={h.vraag} />
        </div>
        <div className="kw-hfst__fig">
          <Figuur id={h.id} level={level} />
        </div>
      </div>
    </section>
  )
}

function Bronnen() {
  const items: [string, ReactNode][] = [
    ['Fotonen', <>A. Einstein, <i>Über einen die Erzeugung und Verwandlung des Lichtes betreffenden heuristischen Gesichtspunkt</i>, Annalen der Physik 17 (1905)</>],
    ['Waterstoflijnen', <>NIST Atomic Spectra Database, waterstof (H I)</>],
    ['Onzekerheid', <>W. Heisenberg, Zeitschrift für Physik 43 (1927)</>],
    ['Tunnelen in de zon', <>G. Gamow, Zeitschrift für Physik 51 (1928); NASA, <i>The Sun’s core</i></>],
    ['Witte dwergen', <>S. Chandrasekhar, ApJ 74 (1931); M. Nauenberg, ApJ 175 (1972); H. Bond e.a., ApJ 840 (2017) voor Sirius B</>],
    ['Moleculen door spleten', <>Y. Fein e.a., Nature Physics 15 (2019)</>],
  ]
  return (
    <section className="pl-wrap" aria-labelledby="kw-bronnen">
      <div className="pl-band"><h2 id="kw-bronnen" className="pl-label">Bronnen</h2></div>
      <dl className="kw-bronnen">
        {items.map(([k, v]) => (
          <div key={k}><dt className="pl-label">{k}</dt><dd className="pl-body-s">{v}</dd></div>
        ))}
      </dl>
    </section>
  )
}

export default function Kwantum() {
  const [level, setLevel] = useState<Level>('beg')

  useEffect(() => {
    try {
      const s = localStorage.getItem(LEVEL_STORE)
      if (s === 'beg' || s === 'ama' || s === 'pro') setLevel(s)
    } catch { /* privémodus */ }
  }, [])
  const kies = (l: Level) => {
    setLevel(l)
    try { localStorage.setItem(LEVEL_STORE, l) } catch { /* privémodus */ }
  }
  const niveau = NIVEAUS.find(n => n.key === level)!

  return (
    <div className={`pl ${archivo.variable}`}>
      <a href="#pl-main" className="skip-link">Ga naar hoofdinhoud</a>
      <PlateHead total={HOOFDSTUKKEN.length} edition={editionLabel()} current="leren" totalLabel="hoofdstukken" />
      <LadderBar level={level} onPick={kies} />

      <main id="pl-main" tabIndex={-1} className="pl-stack">
        <section className="pl-wrap kw-intro" aria-labelledby="kw-kop">
          <div className="pl-band">
            <div className="pl-band__t">
              <h1 id="kw-kop" className="pl-h1">Kwantummechanica</h1>
            </div>
            <p className="pl-label"><Link href="/leren/" className="kw-terug">Leren</Link> · leertool</p>
          </div>
          <div className="kw-intro__grid">
            <div className="kw-intro__tekst">
              <p className="kw-lead">Waarom de kleinste dingen zich vreemd gedragen, en waarom de sterren daardoor kunnen schijnen.</p>
              <p className="pl-body">
                Licht dat in pakketjes komt, deeltjes die door twee spleten tegelijk gaan, elektronen die door muren lopen. Het klinkt als sciencefiction, maar zonder deze regels zou de zon niet branden en zou geen enkele sterrenkijker weten waar sterren van gemaakt zijn. Zes korte hoofdstukken, elk met een figuur om zelf aan te schuiven.
              </p>
              <p className="pl-levelnote">Je leest op niveau <strong>{niveau.label}</strong>: {niveau.uitleg.toLowerCase()} Kies bovenin een ander niveau; je keuze geldt ook op Educatie.</p>
            </div>
            <nav aria-label="Hoofdstukken" className="kw-inhoud">
              <p className="pl-label">Inhoud</p>
              <ol>
                {HOOFDSTUKKEN.map((h, i) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`}>
                      <span className="pl-num">{i + 1}</span>
                      <span className="kw-inhoud__t">{h.titel}</span>
                      <span className="kw-inhoud__k">{h.kort}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        </section>

        {HOOFDSTUKKEN.map((h, i) => <Sectie key={h.id} h={h} i={i} level={level} />)}

        <section className="pl-wrap" aria-labelledby="kw-verder">
          <div className="pl-band"><h2 id="kw-verder" className="pl-h2">Verder kijken</h2></div>
          <ul className="kw-verder">
            <li><Link href="/leren/">Alle leertools<span>Exoplaneten, zwarte gaten, wormgaten en meer.</span></Link></li>
            <li><Link href="/educatie/">Educatie<span>Zes onderwerpen over sterren en het heelal, ook op drie niveaus.</span></Link></li>
            <li><Link href="/sterrenkijken/">Vannacht kijken<span>Zoek Sirius op en denk aan zijn kleine, zware begeleider.</span></Link></li>
          </ul>
        </section>

        <Bronnen />
      </main>

      <SiteFooter cols={FOOTER_COLS} note="Figuren rekenen met echte formules; vereenvoudigingen staan in het bijschrift" />
    </div>
  )
}
