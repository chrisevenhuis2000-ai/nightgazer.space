'use client'

/* ══════════════════════════════════════════════════════════════════════════
   Leertool: Wormgaten (/leren/wormgaten/)

   Zeven korte hoofdstukken, elk met één figuur om aan te draaien. Eerlijk
   over de stand van de wetenschap: wormgaten zijn toegestaan door Einsteins
   vergelijkingen, maar er is er nooit een waargenomen. Geen punten of badges.
   ══════════════════════════════════════════════════════════════════════════ */

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { SiteFooter } from '../../components/SiteFooter'
import { archivo, FOOTER_COLS, PlateHead, editionLabel } from '@/app/_plate/shared'
import Uitzicht from './Uitzicht'
import { VouwFiguur, TrechterFiguur, BrugFiguur, MassaFiguur, KlokFiguur, CasimirFiguur, TijdlijnFiguur } from './Figuren'
import './wormgaten.css'

const HOOFDSTUKKEN = [
  { id: 'kortere-weg',  titel: 'Een kortere weg' },
  { id: 'keel',         titel: 'Ruimte met een keel' },
  { id: 'brug',         titel: 'De Einstein-Rosenbrug' },
  { id: 'exotisch',     titel: 'Exotische materie' },
  { id: 'vliegen',      titel: 'Vlieg erdoorheen' },
  { id: 'tijdmachine',  titel: 'Een tijdmachine?' },
  { id: 'echt',         titel: 'Is het echt?' },
] as const

function Hoofdstuk({ nr, children, natuurkunde }: { nr: number; children: ReactNode; natuurkunde?: ReactNode }) {
  const h = HOOFDSTUKKEN[nr - 1]
  return (
    <section id={h.id} className="wg-h" aria-labelledby={`${h.id}-t`}>
      <header className="wg-h__kop">
        <span className="wg-h__nr pl-num" aria-hidden="true">{nr}</span>
        <h2 id={`${h.id}-t`} className="pl-h2">{h.titel}</h2>
      </header>
      {children}
      {natuurkunde && (
        <details className="wg-diep">
          <summary><span>De natuurkunde erachter</span><span className="wg-diep__w" aria-hidden="true"><span>Open</span><span>Sluit</span></span></summary>
          <div className="wg-diep__in">{natuurkunde}</div>
        </details>
      )}
    </section>
  )
}

function Formule({ children }: { children: ReactNode }) {
  return <p className="wg-formule pl-num">{children}</p>
}

/** Welk hoofdstuk staat nu in beeld, voor de inhoudsrail. */
function useHuidig() {
  const [huidig, setHuidig] = useState<string>(HOOFDSTUKKEN[0].id)
  useEffect(() => {
    const els = HOOFDSTUKKEN.map(h => document.getElementById(h.id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(items => {
      const zicht = items.filter(i => i.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      if (zicht[0]) setHuidig(zicht[0].target.id)
    }, { rootMargin: '-20% 0px -65% 0px' })
    els.forEach(e => io.observe(e))
    return () => io.disconnect()
  }, [])
  return huidig
}

export default function Wormgaten() {
  const huidig = useHuidig()

  return (
    <div className={`pl ${archivo.variable}`}>
      <a href="#pl-main" className="skip-link">Ga naar hoofdinhoud</a>
      <PlateHead total={HOOFDSTUKKEN.length} edition={editionLabel()} current="leren" totalLabel="hoofdstukken" />

      <main id="pl-main" tabIndex={-1} className="pl-stack">
        {/* ── Opening ─────────────────────────────────────────────── */}
        <section className="pl-wrap wg-open" aria-labelledby="wg-t">
          <div className="wg-open__tekst">
            <nav className="wg-kruimel pl-label" aria-label="Kruimelpad">
              <Link href="/leren/">Leren</Link><span aria-hidden="true">/</span><span>Wormgaten</span>
            </nav>
            <h1 id="wg-t" className="pl-h1">Wormgaten</h1>
            <p className="wg-lede">
              Een tunnel door ruimte en tijd, van hier naar een ster ver weg. Klinkt als science fiction, maar het
              komt rechtstreeks uit de natuurkunde van Einstein. In zeven korte hoofdstukken ontdek je wat een
              wormgat is, hoe het eruit zou zien, en waarom niemand er ooit een heeft gezien.
            </p>
            <dl className="wg-stand">
              <div><dt className="pl-label">Mag van Einstein</dt><dd className="wg-stand__ja">Ja</dd></div>
              <div><dt className="pl-label">Ooit gezien</dt><dd className="wg-stand__nee">Nee</dd></div>
              <div><dt className="pl-label">Leestijd</dt><dd className="pl-num">± 15 min</dd></div>
            </dl>
          </div>
          <figure className="wg-open__beeld">
            <Uitzicht stil beginL={4.2} beginYaw={0.12} />
            <figcaption>
              <span className="pl-label">Berekend in je browser</span>
              <span>
                Zo zou een wormgat eruitzien van dichtbij: een bol met de sterrenhemel van de overkant erin.
                In <a href="#vliegen">hoofdstuk 5</a> vlieg je er zelf doorheen.
              </span>
            </figcaption>
          </figure>
        </section>

        {/* ── Inhoud + hoofdstukken ───────────────────────────────── */}
        <div className="pl-wrap wg-boek">
          <nav className="wg-rail" aria-label="Hoofdstukken">
            <span className="pl-label">Hoofdstukken</span>
            <ol>
              {HOOFDSTUKKEN.map((h, i) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} aria-current={huidig === h.id ? 'true' : undefined}>
                    <span className="pl-num">{i + 1}</span>{h.titel}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="wg-tekst">
            <Hoofdstuk nr={1}
              natuurkunde={<>
                <p>
                  Het woord &lsquo;wormgat&rsquo; is van de Amerikaanse natuurkundige John Wheeler (1957). Hij dacht
                  aan een worm die dwars door een appel kruipt in plaats van over de schil: dat is korter.
                </p>
                <p>
                  Een wormgat is een <em>oplossing</em> van Einsteins veldvergelijkingen: een vorm van ruimte en tijd
                  die aan de regels voldoet. Dezelfde vergelijkingen voorspelden zwarte gaten en zwaartekrachtgolven,
                  en die zijn allebei gevonden. Een oplossing is dus een serieuze kandidaat, maar geen bewijs.
                </p>
              </>}>
              <p>
                De dichtstbijzijnde ster, Proxima Centauri, staat 4,2 lichtjaar van ons. Met de snelste sonde die we
                hebben ben je daar duizenden jaren naar onderweg. Maar wat als er een binnendoorweg was?
              </p>
              <p>
                Dat is het idee van een wormgat: een tunnel die twee plekken in het heelal verbindt, zodat de weg
                erdoor korter is dan de weg eromheen. Schuif het vel hieronder dubbel en kijk hoe de afstand
                verandert.
              </p>
              <VouwFiguur />
              <p>
                Wormgaten zijn geen verzinsel van schrijvers. Ze volgen uit de algemene relativiteitstheorie, dezelfde
                theorie die verklaart waarom GPS werkt en waarom licht om de zon buigt. Maar &lsquo;de vergelijkingen
                staan het toe&rsquo; is iets anders dan &lsquo;het bestaat&rsquo;. Dat verschil loopt als een rode draad
                door deze pagina.
              </p>
            </Hoofdstuk>

            <Hoofdstuk nr={2}
              natuurkunde={<>
                <p>De eenvoudigste vorm, het Ellis-wormgat (Homer Ellis, 1973), beschrijf je zo:</p>
                <Formule>ds² = −c²dt² + dl² + (b₀² + l²) dΩ²</Formule>
                <p>
                  Hier is <i>l</i> de afstand door het wormgat (positief aan onze kant, negatief aan de overkant) en
                  b₀ de straal van de keel. Een bol op afstand <i>l</i> heeft straal r = √(b₀² + l²). Bij l = 0 is
                  r het kleinst: dat is de keel. Ver weg aan beide kanten is de ruimte gewoon vlak.
                </p>
                <p>
                  De trechter krijg je door r tegen een verzonnen hoogte z uit te zetten, zó dat afstanden langs het
                  oppervlak kloppen. Voor dit wormgat geldt r = b₀·cosh(z / b₀).
                </p>
              </>}>
              <p>
                Einstein leerde ons dat ruimte kan krommen. Normaal merk je daar niets van: hoe verder je van een
                punt weg loopt, hoe groter de bol om dat punt wordt. Bij een wormgat gaat dat anders. Loop je erheen,
                dan worden de bollen om je heen eerst <em>kleiner</em>, tot een kleinste bol: de keel. Loop je door,
                dan worden ze weer groter, maar je bent dan ergens anders.
              </p>
              <p>
                Omdat niemand zich gekromde driedimensionale ruimte kan voorstellen, tekenen natuurkundigen er een
                trechter van. Eén richting laten ze weg, en de kromming tekenen ze als hoogte.
              </p>
              <TrechterFiguur />
              <p className="wg-zie">
                Kromming van ruimtetijd rond een zwart gat, met een eigen trechter, vind je in de leertool{' '}
                <Link href="/leren/zwarte-gaten/">Zwarte gaten</Link>.
              </p>
            </Hoofdstuk>

            <Hoofdstuk nr={3}
              natuurkunde={<>
                <p>
                  In de volledige Schwarzschild-oplossing (in zogenoemde Kruskal-coördinaten) zitten twee
                  buitengebieden, verbonden door de brug. Op het wijdste moment is de keel precies even groot als de
                  horizon, de Schwarzschildstraal r<sub>s</sub>. Daarna volgt de keelstraal een cycloïde:
                </p>
                <Formule>r = ½ r<sub>s</sub> (1 + cos η)   τ = ½ (r<sub>s</sub>/c) (η + sin η)</Formule>
                <p>
                  Bij η = π is de keel dicht. Fuller en Wheeler toonden in 1962 aan dat geen signaal, ook geen licht,
                  in die tijd van het ene buitengebied naar het andere komt.
                </p>
              </>}>
              <p>
                Al in 1916, een paar maanden na Einsteins theorie, zag de Oostenrijker Ludwig Flamm iets vreemds in de
                oplossing voor een zwart gat: die had twee kanten. In 1935 werkten Albert Einstein en Nathan Rosen het
                uit. Sindsdien heet het de <strong>Einstein-Rosenbrug</strong>: een verbinding tussen twee zwarte gaten,
                misschien wel tussen twee heelallen.
              </p>
              <p>
                Klinkt als een tunnel, maar dat is het niet. De brug staat niet stil: hij gaat open en knijpt meteen weer
                dicht. Druk op afspelen en kijk wat er gebeurt met een lichtflits die op het beste moment vertrekt.
              </p>
              <BrugFiguur />
              <p>
                Wie erin gaat, haalt de overkant niet en eindigt in het midden van het zwarte gat. Bovendien bestaat de
                &lsquo;overkant&rsquo; alleen bij een wiskundig ideaal zwart gat dat er altijd al was. Bij een echt zwart
                gat, ontstaan uit een ingestorte ster, is er waarschijnlijk geen tweede kant.
              </p>
              <p className="wg-zie">
                Wat er bij de horizon van een zwart gat gebeurt, lees je in de leertool{' '}
                <Link href="/leren/zwarte-gaten/">Zwarte gaten</Link>.
              </p>
            </Hoofdstuk>

            <Hoofdstuk nr={4}
              natuurkunde={<>
                <p>
                  Morris en Thorne lieten zien dat de energiedichtheid bij de keel negatief moet zijn, gezien door
                  een lichtstraal die erdoor gaat. Dat schendt de zogeheten nul-energievoorwaarde, waar alle gewone
                  materie zich aan houdt.
                </p>
                <p>
                  Matt Visser (1989) maakte een eenvoudig model: plak twee stukken vlakke ruimte aan elkaar langs een
                  bol met straal a. Alle exotische materie zit dan in een dun laagje op die bol, met in totaal
                  ongeveer
                </p>
                <Formule>M ≈ − c² a / G</Formule>
                <p>
                  Voor a = 1 meter is dat −1,3 × 10²⁷ kg. Kwantumtheorie maakt het nog lastiger: volgens de
                  &lsquo;kwantumongelijkheden&rsquo; van Larry Ford en Thomas Roman mag negatieve energie maar heel kort
                  of in heel dunne laagjes bestaan.
                </p>
              </>}>
              <p>
                In 1988 stelden Michael Morris en Kip Thorne de omgekeerde vraag: als je een wormgat <em>wilt</em> waar
                je doorheen kunt, wat heb je dan nodig? Aanleiding was Carl Sagan, die voor zijn roman <em>Contact</em>{' '}
                een geloofwaardige manier zocht om zijn hoofdpersoon naar de ster Wega te sturen.
              </p>
              <p>
                Het antwoord was ontnuchterend. Zwaartekracht trekt altijd, en dus wil een keel dichtvallen. Om hem open
                te houden heb je iets nodig dat <strong>afstoot</strong>: materie met negatieve energie, door
                natuurkundigen <em>exotische materie</em> genoemd. Alles wat je kent, van stenen tot sterren, heeft
                positieve energie.
              </p>
              <MassaFiguur />
              <p>
                Negatieve energie bestaat wel, in piepkleine hoeveelheden. Twee spiegeltjes vlak bij elkaar worden
                naar elkaar toe geduwd, omdat het lege vacuüm ertussen net iets minder energie heeft dan erbuiten. Dat
                Casimir-effect is gemeten, voor het eerst nauwkeurig in 1997. Schuif de spiegels maar eens naar elkaar
                toe.
              </p>
              <CasimirFiguur />
              <p>
                Echt, maar minuscuul. Zoals je bij Fig. 4 zag: voor een wormgat waar een mens doorheen past, kom je
                astronomisch veel tekort.
              </p>
            </Hoofdstuk>

            <Hoofdstuk nr={5}
              natuurkunde={<>
                <p>
                  Licht volgt in gekromde ruimte de kortste route. Voor dit wormgat blijft per lichtstraal één getal
                  gelijk: b = r·sin α, met α de hoek tussen de straal en de richting naar de keel. Is b kleiner dan
                  de keelstraal b₀, dan gaat de straal erdoor; is hij groter, dan buigt hij om de keel heen en
                  vliegt hij terug onze kant op.
                </p>
                <Formule>dl/dλ = p   dp/dλ = b² l / r⁴   dφ/dλ = b / r²</Formule>
                <p>
                  Je browser lost deze vergelijkingen op voor ongeveer 900 lichtstralen tegelijk en kleurt daarna elke
                  pixel met de hemel waar zijn straal eindigt. Het team van <em>Interstellar</em> deed hetzelfde, met een
                  iets ingewikkelder wormgat dat ook massa heeft (James, von Tunzelmann, Franklin en Thorne, 2015).
                </p>
              </>}>
              <p>
                Hoe zou een wormgat eruitzien? Niet als een zwart gat, maar als een <strong>bol</strong>: een glazen
                knikker in de lucht, met daarin de sterrenhemel van de overkant. Omdat licht om de keel heen buigt, zie
                je in die kleine bol de hele overkant, samengeperst. Eromheen zie je onze eigen hemel, vervormd, alsof
                hij om de bol heen gezogen wordt.
              </p>
              <p>
                Dit beeld is echt uitgerekend. Alleen de twee sterrenhemels zijn verzonnen, zodat je ze makkelijk uit
                elkaar houdt: onze kant is koel en blauw met een melkwegband, de overkant warm met een nevel en een
                spiraalstelsel.
              </p>
              <Uitzicht />
              <ul className="wg-tips">
                <li>Sleep over het beeld om rond te kijken, of gebruik de pijltjestoetsen.</li>
                <li>Zet het <strong>raster</strong> aan: dan zie je hoe de keel de hemel uitrekt en omkeert.</li>
                <li>Vlieg erdoorheen en kijk daarna <strong>achterom</strong>: nu zit onze eigen hemel in de bol.</li>
              </ul>
            </Hoofdstuk>

            <Hoofdstuk nr={6}
              natuurkunde={<>
                <p>
                  Een klok die met snelheid v reist, tikt langzamer met de factor γ = 1 / √(1 − v²/c²). Na een reis
                  van T jaar (thuis gemeten) loopt de reizende klok achter met
                </p>
                <Formule>Δt = T · (1 − 1/γ)</Formule>
                <p>
                  Zodra dat verschil groter is dan de tijd die licht nodig heeft om van de ene opening naar de andere
                  te reizen, ontstaat er een gesloten tijdlus: een route die in zijn eigen verleden eindigt.
                </p>
              </>}>
              <p>
                Een doorkruisbaar wormgat heeft een vreemde bijwerking, ontdekt door Morris, Thorne en Ulvi Yurtsever
                (1988). Neem één opening mee op een reis met bijna de lichtsnelheid en breng hem terug. Door de
                tijdrek is die reizende opening minder oud geworden dan de thuisopening. Door het wormgat zelf zijn ze
                al die tijd even oud gebleven.
              </p>
              <KlokFiguur />
              <p>
                Het gevolg: wie bij de reizende opening naar binnen stapt, komt bij de thuisopening in het verleden
                naar buiten. Een tijdmachine, op papier. Stephen Hawking vond dat zo verdacht dat hij in 1992 het
                <strong> vermoeden van de chronologiebescherming</strong> opstelde: de natuurwetten zorgen er
                waarschijnlijk voor dat zo&rsquo;n tijdlus zichzelf vernietigt, bijvoorbeeld doordat kwantumtrillingen
                die steeds opnieuw door het wormgat rondgaan, onbeperkt sterker worden. Bewezen is het niet. Weerlegd
                ook niet.
              </p>
            </Hoofdstuk>

            <Hoofdstuk nr={7}>
              <p>
                Wormgaten zijn ruim honderd jaar oud, als idee. In die eeuw kwamen er veel berekeningen bij, een paar
                metingen van iets wat erop lijkt, en een film. Een wormgat zelf zat er nooit tussen.
              </p>
              <TijdlijnFiguur />
              <p>Even op een rij, zonder opsmuk.</p>
              <dl className="wg-feiten">
                <div>
                  <dt>Toegestaan door Einsteins theorie?</dt>
                  <dd><span className="wg-stand__ja">Ja.</span> Als oplossing van de vergelijkingen.</dd>
                </div>
                <div>
                  <dt>Ooit gezien?</dt>
                  <dd><span className="wg-stand__nee">Nee.</span> Er is geen enkele waarneming van een wormgat.</dd>
                </div>
                <div>
                  <dt>Kun je erdoorheen zonder exotische materie?</dt>
                  <dd><span className="wg-stand__nee">Nee,</span> niet in de gewone relativiteitstheorie.</dd>
                </div>
                <div>
                  <dt>Is er in 2022 een wormgat gemaakt in een quantumcomputer?</dt>
                  <dd>
                    <span className="wg-stand__nee">Nee.</span> Onderzoekers simuleerden op de Sycamore-chip van Google
                    (9 qubits) een sterk vereenvoudigd model dat wiskundig op een wormgat lijkt. Er ging geen ruimte of
                    tijd doorheen. In 2023 lieten anderen zien dat het model zich bij nader inzien niet eens goed als
                    wormgat gedroeg.
                  </dd>
                </div>
              </dl>

              <h3 className="pl-h3 wg-tussen">Hoe zou je er een vinden?</h3>
              <ul className="wg-lijst">
                <li>
                  <strong>Lichtafbuiging.</strong> Een wormgat buigt het licht van sterren erachter op een eigen manier
                  af. Een wormgat met negatieve massa zou een ster eerst laten dimmen en dan opflitsen, precies omgekeerd
                  aan een gewoon zwaartekrachtlens (Cramer en anderen, 1995). Gezocht is er, gevonden niet.
                </li>
                <li>
                  <strong>Sterren rond het centrum van de Melkweg.</strong> Als het zwarte gat Sagittarius A* een
                  wormgat was, zou zwaartekracht van de overkant de baan van de ster S2 een heel klein beetje kunnen
                  verstoren (Dai en Stojkovic, 2019). Tot nu toe past alles bij een gewoon zwart gat.
                </li>
                <li>
                  <strong>ER = EPR.</strong> Juan Maldacena en Leonard Susskind opperden in 2013 dat verstrengelde
                  deeltjes verbonden zijn door piepkleine wormgaten waar niets doorheen kan. Een prikkelend idee aan de
                  grens van kwantummechanica en zwaartekracht, maar nog volop speculatie. Over verstrengeling lees je
                  meer in de leertool <Link href="/leren/kwantum/">Kwantummechanica</Link>.
                </li>
              </ul>

              <p className="wg-slot">
                Kortom: wormgaten zijn serieuze wiskunde en een prachtig gereedschap om te ontdekken waar Einsteins
                theorie ophoudt. Voorlopig horen de tunnels naar andere sterren bij de science fiction. Wie vanavond
                naar Wega kijkt, kijkt nog altijd 25 lichtjaar ver, langs de lange weg.
              </p>
            </Hoofdstuk>

            {/* ── Begrippen ───────────────────────────────────────── */}
            <section className="wg-begrip" aria-labelledby="wg-begrip-t">
              <h2 id="wg-begrip-t" className="pl-h3">Begrippen</h2>
              <dl>
                <div><dt>Keel</dt><dd>Het smalste deel van een wormgat, waar je van de ene kant naar de andere gaat.</dd></div>
                <div><dt>Inbeddingsdiagram</dt><dd>Een tekening waarin kromme ruimte als trechter wordt weergegeven. Een hulpmiddel, geen foto.</dd></div>
                <div><dt>Einstein-Rosenbrug</dt><dd>De verbinding tussen twee kanten van een ideaal zwart gat. Knijpt dicht voordat iets erdoorheen kan.</dd></div>
                <div><dt>Doorkruisbaar wormgat</dt><dd>Een wormgat waar je in principe doorheen kunt reizen. Vraagt exotische materie.</dd></div>
                <div><dt>Exotische materie</dt><dd>Materie of energie met negatieve energiedichtheid. In het klein gemeten (Casimir-effect), in het groot nooit.</dd></div>
                <div><dt>Tijdrek</dt><dd>Een klok die snel beweegt, tikt langzamer. Gemeten met atoomklokken in vliegtuigen en satellieten.</dd></div>
                <div><dt>Chronologiebescherming</dt><dd>Hawkings vermoeden dat de natuur tijdmachines onmogelijk maakt.</dd></div>
              </dl>
            </section>

            {/* ── Bronnen ─────────────────────────────────────────── */}
            <section className="wg-bron" aria-labelledby="wg-bron-t">
              <h2 id="wg-bron-t" className="pl-h3">Bronnen</h2>
              <ul>
                <li>Einstein &amp; Rosen (1935), <a href="https://doi.org/10.1103/PhysRev.48.73" rel="noopener" target="_blank">The Particle Problem in the General Theory of Relativity</a>, Physical Review 48.</li>
                <li>Fuller &amp; Wheeler (1962), <a href="https://doi.org/10.1103/PhysRev.128.919" rel="noopener" target="_blank">Causality and Multiply Connected Space-Time</a>, Physical Review 128.</li>
                <li>Ellis (1973), <a href="https://doi.org/10.1063/1.1666161" rel="noopener" target="_blank">Ether flow through a drainhole</a>, Journal of Mathematical Physics 14.</li>
                <li>Morris &amp; Thorne (1988), <a href="https://doi.org/10.1119/1.15620" rel="noopener" target="_blank">Wormholes in spacetime and their use for interstellar travel</a>, American Journal of Physics 56.</li>
                <li>Morris, Thorne &amp; Yurtsever (1988), <a href="https://doi.org/10.1103/PhysRevLett.61.1446" rel="noopener" target="_blank">Wormholes, Time Machines, and the Weak Energy Condition</a>, Physical Review Letters 61.</li>
                <li>Visser (1989), <a href="https://doi.org/10.1103/PhysRevD.39.3182" rel="noopener" target="_blank">Traversable wormholes: Some simple examples</a>, Physical Review D 39.</li>
                <li>Hawking (1992), <a href="https://doi.org/10.1103/PhysRevD.46.603" rel="noopener" target="_blank">Chronology protection conjecture</a>, Physical Review D 46.</li>
                <li>Cramer e.a. (1995), <a href="https://arxiv.org/abs/astro-ph/9409051" rel="noopener" target="_blank">Natural wormholes as gravitational lenses</a>, Physical Review D 51.</li>
                <li>Lamoreaux (1997), <a href="https://doi.org/10.1103/PhysRevLett.78.5" rel="noopener" target="_blank">Demonstration of the Casimir Force in the 0.6 to 6 μm Range</a>, Physical Review Letters 78.</li>
                <li>Maldacena &amp; Susskind (2013), <a href="https://arxiv.org/abs/1306.0533" rel="noopener" target="_blank">Cool horizons for entangled black holes</a>.</li>
                <li>James, von Tunzelmann, Franklin &amp; Thorne (2015), <a href="https://arxiv.org/abs/1502.03809" rel="noopener" target="_blank">Visualizing Interstellar&rsquo;s Wormhole</a>, American Journal of Physics 83.</li>
                <li>Dai &amp; Stojkovic (2019), <a href="https://arxiv.org/abs/1910.00429" rel="noopener" target="_blank">Observing a wormhole</a>, Physical Review D 100.</li>
                <li>Jafferis e.a. (2022), <a href="https://doi.org/10.1038/s41586-022-05424-3" rel="noopener" target="_blank">Traversable wormhole dynamics on a quantum processor</a>, Nature 612; kritiek: <a href="https://www.quantamagazine.org/wormhole-experiment-called-into-question-20230323/" rel="noopener" target="_blank">Quanta Magazine (2023)</a>.</li>
              </ul>
            </section>

            <nav className="wg-verder" aria-label="Verder leren">
              <span className="pl-label">Verder leren</span>
              <div className="wg-verder__rij">
                <Link href="/leren/zwarte-gaten/" className="pl-btn">Zwarte gaten</Link>
                <Link href="/leren/kwantum/" className="pl-btn">Kwantummechanica</Link>
                <Link href="/leren/snaartheorie/" className="pl-btn">Snaartheorie</Link>
                <Link href="/leren/" className="wg-knop">Alle leertools</Link>
              </div>
            </nav>
          </article>
        </div>
      </main>

      <SiteFooter cols={FOOTER_COLS} note="Lichtstralen berekend in je browser" />
    </div>
  )
}
