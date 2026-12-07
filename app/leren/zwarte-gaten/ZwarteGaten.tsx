'use client'

/* ══════════════════════════════════════════════════════════════════════════
   Leertool zwarte gaten — /leren/zwarte-gaten/

   Compositie: een rustige leesroute van acht stations, van "hoe klein moet
   je worden?" tot Hawking-straling. Elk station is tekst links, een plaat
   met een interactieve figuur rechts (op de telefoon eronder), en een kort
   kader met wat we zeker weten en wat nog open is. Bovenaan een zwart gat
   dat in je browser wordt doorgerekend; halverwege de echte EHT-foto's.
   Wereld en kleurwetten: DESIGN.md. Nieuwe klassen heten .zg-*.
   ══════════════════════════════════════════════════════════════════════════ */

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { SiteFooter } from '../../components/SiteFooter'
import { archivo, FOOTER_COLS, PlateHead, editionLabel } from '@/app/_plate/shared'
import { BEELDEN, BOTSINGEN, beeldUrl, nl, type Beeld } from '@/lib/zwarte-gaten'
import type { Article } from '@/types'
import {
  Portret, Samenpersen, ZonWeg, Trechter, Lichtbuiging, Tijdrek, Spaghetti,
  OpSchaal, Chirp, Kaart, Hawking, CygnusNu,
} from './Figuren'
import './zwarte-gaten.css'

const STATIONS = [
  { id: 'samenpersen', kop: 'Hoe klein moet je worden?' },
  { id: 'zuigen', kop: 'Zuigt een zwart gat alles op?' },
  { id: 'trechter', kop: 'Ruimtetijd als trechter' },
  { id: 'licht', kop: 'Licht buigt af' },
  { id: 'tijd', kop: 'Tijd loopt trager' },
  { id: 'spaghetti', kop: 'Uitgerekt als spaghetti' },
  { id: 'gezien', kop: 'Hoe we ze toch zien' },
  { id: 'hawking', kop: 'Verdampen zwarte gaten?' },
]

/* Een beeld uit de NASA Image Library, met eerlijk etiket: waarneming of tekening. */
function Plaatje({ b, klein = false }: { b: Beeld; klein?: boolean }) {
  return (
    <figure className={`zg-beeld${klein ? ' zg-beeld--klein' : ''}`}>
      <a href={b.pagina} target="_blank" rel="noopener noreferrer" className="pl-emulsion pl-emulsion--sm zg-beeld__img" style={{ aspectRatio: String(b.ratio) }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={beeldUrl(b)} alt={b.alt} loading="lazy" decoding="async" />
      </a>
      <figcaption className="zg-beeld__onder">
        <span className="pl-label zg-beeld__soort">{b.soort}</span>
        <span>{b.bij}</span>
        <span className="zg-beeld__credit">Beeld: {b.credit}</span>
      </figcaption>
    </figure>
  )
}

function Station({ nr, id, kop, children, figuur, zeker, open, beeld }: {
  nr: number
  id: string
  kop: string
  children: ReactNode
  figuur: ReactNode
  zeker: string
  open: string
  beeld?: Beeld
}) {
  return (
    <section id={id} className="pl-wrap zg-station" aria-labelledby={`${id}-kop`}>
      <div className="zg-station__tekst">
        <p className="pl-label zg-station__nr">Station <span className="pl-num">{String(nr).padStart(2, '0')}</span> van 08</p>
        <h2 id={`${id}-kop`} className="pl-h2">{kop}</h2>
        <div className="zg-proza">{children}</div>
        {beeld && <Plaatje b={beeld} />}
        <dl className="zg-weten">
          <div><dt className="pl-label">Zeker</dt><dd>{zeker}</dd></div>
          <div><dt className="pl-label">Nog open</dt><dd>{open}</dd></div>
        </dl>
      </div>
      <div className="zg-station__fig">{figuur}</div>
    </section>
  )
}

/* EHT-foto's: live van ESO, met een nette terugval als ze niet laden. */
const EHT = [
  { key: 'm87', naam: 'M87*', jaar: 'april 2019', src: 'https://cdn.eso.org/images/screen/eso1907a.jpg', pagina: 'https://www.eso.org/public/images/eso1907a/',
    tekst: '55 miljoen lichtjaar ver, 6,5 miljard zonsmassa’s. De ring is 42 microboogseconde breed: een donut op de maan, gezien vanaf de aarde.' },
  { key: 'sgr', naam: 'Sgr A*', jaar: 'mei 2022', src: 'https://cdn.eso.org/images/screen/eso2208-eht-mwa.jpg', pagina: 'https://www.eso.org/public/images/eso2208-eht-mwa/',
    tekst: 'Het zwarte gat in het hart van onze eigen Melkweg, 27.000 lichtjaar ver. Lastiger te fotograferen: het gas eromheen draait in minuten rond.' },
]
function EhtFoto({ f }: { f: typeof EHT[number] }) {
  const [fout, setFout] = useState(false)
  const beeld = useRef<HTMLImageElement>(null)
  /* Mislukt het laden al vóór React meeluistert, dan mist onError het. */
  useEffect(() => {
    const el = beeld.current
    if (el && el.complete && el.naturalWidth === 0) setFout(true)
  }, [])
  return (
    <figure className="pl-plate zg-eht">
      <div className="zg-eht__beeld">
        {fout ? (
          <a href={f.pagina} target="_blank" rel="noopener noreferrer" className="zg-eht__leeg">
            <span className="pl-label">Foto laadt niet</span>
            <span>Bekijk hem bij ESO</span>
          </a>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={beeld} src={f.src} alt={`De foto van zwart gat ${f.naam} door de Event Horizon Telescope: een oranje ring rond een donkere schaduw.`}
            loading="lazy" decoding="async" onError={() => setFout(true)} />
        )}
      </div>
      <figcaption className="zg-eht__onder">
        <span className="pl-label pl-label--stamp">{f.naam} · {f.jaar}</span>
        <span className="pl-body-s">{f.tekst}</span>
        <a href={f.pagina} target="_blank" rel="noopener noreferrer" className="zg-bron">Beeld: EHT Collaboration (CC BY 4.0)</a>
      </figcaption>
    </figure>
  )
}

/* Nieuws over zwarte gaten uit het eigen archief. */
const ZOEK = /zwart(e)? gat|zwarte gaten|black hole|event horizon|waarnemingshorizon|sgr a\*|m87\*/i
function Nieuws() {
  const [lijst, setLijst] = useState<Article[]>([])
  useEffect(() => {
    fetch('/content/articles-index.json')
      .then(r => r.json())
      .then((d: Article[]) => {
        if (!Array.isArray(d)) return
        setLijst(d
          .filter(a => a.category === 'zwarte-gaten' || ZOEK.test(`${a.title} ${a.excerpt} ${(a.tags || []).join(' ')}`))
          .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
          .slice(0, 5))
      })
      .catch(() => { /* dan geen nieuwsblok */ })
  }, [])
  if (!lijst.length) return null
  return (
    <section className="pl-wrap" aria-labelledby="zg-nieuws">
      <div className="pl-band pl-band--klein">
        <h2 id="zg-nieuws" className="pl-h3">Nieuws over zwarte gaten</h2>
        <Link href="/nieuws/" className="zg-meer">Alle nieuws</Link>
      </div>
      <ul className="zg-nieuws">
        {lijst.map(a => (
          <li key={a.slug}>
            <Link href={`/nieuws/${a.slug}/`} className="zg-nieuws__a">
              <span className="pl-num pl-label">{new Date(a.publishedAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              <span className="zg-nieuws__t">{a.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function ZwarteGaten() {
  return (
    <div className={`pl ${archivo.variable}`}>
      <a href="#pl-main" className="skip-link">Ga naar hoofdinhoud</a>
      <PlateHead total={8} edition={editionLabel()} current="leren" totalLabel="stations" />

      <main id="pl-main" tabIndex={-1} className="pl-stack zg">
        {/* ── Opening ── */}
        <section className="pl-wrap zg-open" aria-labelledby="zg-kop">
          <div className="zg-open__tekst">
            <p className="pl-label"><Link href="/leren/" className="zg-kruimel">Leren</Link> · Leertool</p>
            <h1 id="zg-kop" className="pl-h1">Zwarte gaten</h1>
            <p className="pl-body zg-lede">
              Een zwart gat is geen gat en zuigt niets op. Het is massa die zo klein is samengeperst dat
              zelfs licht er niet meer vandaan komt. In acht stappen draai je zelf aan de knoppen:
              van de aarde samenpersen tot de eerste foto’s en het geluid van twee botsende zwarte gaten.
            </p>
            <p className="pl-body-s zg-meta">Ongeveer 20 minuten · geen voorkennis nodig · alles rekent in je browser</p>
          </div>
          <Portret />
        </section>

        {/* ── Inhoud ── */}
        <nav className="pl-wrap" aria-label="Stations">
          <ol className="zg-inhoud">
            {STATIONS.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="zg-inhoud__a">
                  <span className="pl-num zg-inhoud__nr">{String(i + 1).padStart(2, '0')}</span>
                  <span>{s.kop}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <Station nr={1} id="samenpersen" kop="Hoe klein moet je worden?" figuur={<Samenpersen />} beeld={BEELDEN.straalstroom}
          zeker="Elke massa wordt een zwart gat als je haar binnen haar Schwarzschildstraal perst. Voor de zon is dat 3 km."
          open="Wat er in het midden gebeurt. Volgens de formules wordt de dichtheid daar oneindig, en dat betekent vooral dat de theorie daar ophoudt.">
          <p>
            Gooi een bal omhoog en hij valt terug. Gooi hem harder dan 11,2 km per seconde en hij ontsnapt
            aan de aarde. Dat getal, de <strong>ontsnappingssnelheid</strong>, hangt af van hoeveel massa
            er is en hoe dicht je bij het midden staat.
          </p>
          <p>
            Pers je de aarde kleiner, dan sta je dichter bij al die massa en wordt ontsnappen moeilijker.
            Bij een straal van 9 millimeter, een knikker, zou je sneller moeten dan het licht. Dat kan niet.
            Dan is de aarde een zwart gat.
          </p>
          <p>
            In het echt lukt dit alleen zware sterren. Als een ster van meer dan zo’n twintig zonsmassa’s
            opgebrand is, stort de kern in onder zijn eigen gewicht en houdt niets dat nog tegen.
          </p>
        </Station>

        <Station nr={2} id="zuigen" kop="Zuigt een zwart gat alles op?" figuur={<ZonWeg />}
          zeker="Op afstand trekt een zwart gat precies zo hard als elk ander voorwerp met dezelfde massa."
          open="Niets voor dit station: dit is gewone zwaartekracht, al sinds Newton bekend.">
          <p>
            Nee. Dat is het hardnekkigste misverstand. Een zwart gat is geen stofzuiger: van een afstand
            trekt het niet harder dan een ster met dezelfde massa. Het verschil is dat je bij een
            zwart gat veel dichter bij al die massa kunt komen, omdat er geen oppervlak in de weg zit.
          </p>
          <p>
            Pas binnen een paar keer de horizonstraal wordt het anders. Daar heb je wel echt de
            algemene relativiteit van Einstein nodig, en daar gaan de volgende stations over.
          </p>
        </Station>

        <Station nr={3} id="trechter" kop="Ruimtetijd als trechter" figuur={<Trechter />}
          zeker="Gas dat rond een zwart gat draait, heeft een binnenrand rond 3 keer de horizonstraal. Röntgensatellieten meten die rand."
          open="Hoe hard de meeste zwarte gaten draaien. Een draaiend zwart gat schuift die binnenrand naar binnen, en dat verandert de metingen.">
          <p>
            Einstein zag zwaartekracht niet als een kracht, maar als een kromming van ruimte en tijd.
            Massa buigt de ruimte, en alles beweegt zo recht mogelijk door die kromme ruimte. Een
            trechter is daar een handig plaatje van: een knikker die rondrolt, blijft in zijn baan
            zolang hij snel genoeg gaat.
          </p>
          <p>
            Vlak bij een zwart gat is de trechter zo steil dat er een grens komt. Binnen 3 keer de
            horizonstraal bestaat geen stabiele baan meer. Wil je weten wat er gebeurt als zo’n trechter
            aan de onderkant weer open zou gaan? Dat is een wormgat: <Link href="/leren/wormgaten/">zie de leertool wormgaten</Link>.
          </p>
        </Station>

        <Station nr={4} id="licht" kop="Licht buigt af" figuur={<Lichtbuiging />} beeld={BEELDEN.lens}
          zeker="Licht buigt af door zwaartekracht. Gemeten in 1919 bij de zon, en nu dagelijks gebruikt als zwaartekrachtlens."
          open="Of de dunste ringen, van licht dat meer dan één keer rond is gegaan, apart te zien zijn. Daar is een telescoop in de ruimte voor nodig.">
          <p>
            Ook licht volgt de kromming. Een straal die op ruime afstand langs een zwart gat gaat, buigt
            een beetje af. Komt hij dichterbij, dan buigt hij meer, tot hij een rondje om het gat maakt.
            Nog iets dichterbij en hij valt erin.
          </p>
          <p>
            Daarom zie je een zwart gat als een donkere vlek die groter is dan de horizon zelf: de
            <strong> schaduw</strong>. Eromheen ligt een dunne ring van licht dat net niet werd
            ingevangen. Dat is precies wat de Event Horizon Telescope heeft gefotografeerd.
          </p>
        </Station>

        <Station nr={5} id="tijd" kop="Tijd loopt trager" figuur={<Tijdrek />}
          zeker="Klokken lopen trager waar de zwaartekracht sterker is. Op aarde meetbaar tussen twee verdiepingen van een gebouw."
          open="Wat een invallende waarnemer ziet bij het passeren van de horizon van een draaiend gat. De wiskunde daar is nog volop onderzoek.">
          <p>
            Zwaartekracht vertraagt de tijd. Hoe dichter bij een zwart gat, hoe langzamer een klok tikt,
            gezien van ver weg. Licht verliest onderweg naar boven energie en schuift naar rood.
          </p>
          <p>
            In de film <em>Interstellar</em> is één uur op een planeet zeven jaar op aarde. Kan dat?
            Bij een niet-draaiend zwart gat niet: op de binnenste stabiele baan loopt de tijd maar zo’n
            1,2 keer trager. Alleen een zwart gat dat bijna op topsnelheid draait, maakt zoiets mogelijk.
            De makers lieten het uitrekenen door natuurkundige Kip Thorne.
          </p>
        </Station>

        <Station nr={6} id="spaghetti" kop="Uitgerekt als spaghetti" figuur={<Spaghetti />} beeld={BEELDEN.getij}
          zeker="Sterren die te dicht bij een superzwaar gat komen, worden uit elkaar getrokken. Telescopen zien die flitsen tientallen keren per jaar."
          open="Waar de grens precies ligt voor een mens. De 10 g die we hier gebruiken is een ruwe schatting, geen gemeten waarde.">
          <p>
            Je voeten zijn dichter bij het gat dan je hoofd, en trekken dus net iets harder. Dat verschil
            heet de <strong>getijdenkracht</strong>; het is ook wat de zee bij ons laat rijzen door de maan.
          </p>
          <p>
            Het verrassende: bij een klein zwart gat is dat verschil al dodelijk ver buiten de horizon,
            maar bij een reus als M87* merk je bij de horizon niets. Hoe zwaarder het gat, hoe vriendelijker
            de rand.
          </p>
        </Station>

        {/* ── Station 7 is breder: foto's, geluid en kaart ── */}
        <section id="gezien" className="pl-wrap zg-station zg-station--breed" aria-labelledby="gezien-kop">
          <div className="zg-station__tekst">
            <p className="pl-label zg-station__nr">Station <span className="pl-num">07</span> van 08</p>
            <h2 id="gezien-kop" className="pl-h2">Hoe we ze toch zien</h2>
            <div className="zg-proza">
              <p>
                Een zwart gat zendt zelf niets uit. We zien het aan wat het met zijn omgeving doet: gas dat
                eromheen gloeit, sterren die er in een baan omheen draaien, en de trillingen in de ruimte
                als twee zwarte gaten botsen. Sinds 2019 kunnen we er zelfs een foto van maken.
              </p>
            </div>
          </div>

          <div className="zg-eht-rij">
            {EHT.map(f => <EhtFoto key={f.key} f={f} />)}
          </div>
          <p className="pl-body-s zg-eht-uitleg">
            De Event Horizon Telescope is geen losse telescoop, maar acht radiotelescopen verspreid over de
            aarde die samen werken als één schotel zo groot als onze planeet. De donkere vlek in het midden
            is de schaduw uit station 4. Vergelijk de foto’s met het berekende beeld bovenaan deze pagina.
          </p>

          <div className="zg-drieluik">
            <Plaatje b={BEELDEN.m87} klein />
            <Plaatje b={BEELDEN.centrum} klein />
          </div>

          <div className="zg-drie">
            <OpSchaal />
            <Chirp />
          </div>

          <div className="zg-breed-beeld"><Plaatje b={BEELDEN.ligo} /></div>

          <div className="zg-tabel-wrap">
            <table className="zg-tabel">
              <caption className="pl-label">Vier mijlpalen in zwaartekrachtgolven</caption>
              <thead>
                <tr><th scope="col">Signaal</th><th scope="col">Massa’s</th><th scope="col">Na de botsing</th><th scope="col">Onderweg</th><th scope="col">Waarom bijzonder</th></tr>
              </thead>
              <tbody>
                {BOTSINGEN.map(b => (
                  <tr key={b.naam}>
                    <th scope="row"><span className="pl-num">{b.naam}</span><span className="zg-tabel__sub">{b.datum}</span></th>
                    <td className="pl-num" data-k="Massa’s">{nl(b.m1, b.m1 < 10 ? 1 : 0)} + {nl(b.m2, b.m2 < 10 ? 1 : 0)}</td>
                    <td className="pl-num" data-k="Na de botsing">{nl(b.eind, b.eind < 10 ? 1 : 0)}</td>
                    <td data-k="Onderweg">{b.afstand}</td>
                    <td className="zg-tabel__wat">{b.wat}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="pl-body-s zg-tabel-voet">
              Massa’s in zonsmassa’s, afgerond. Inmiddels staan er ruim 200 botsingen in de catalogus van
              LIGO, Virgo en KAGRA (GWTC-4.0, augustus 2025).
            </p>
          </div>

          <div className="zg-kaart-rij">
            <Kaart />
            <aside className="pl-plate zg-zelf" aria-labelledby="zg-zelf-kop">
              <p className="pl-label pl-label--stamp">Zelf de plek zien</p>
              <h3 id="zg-zelf-kop" className="pl-h3">Cygnus X-1 in de Zwaan</h3>
              <p className="pl-body-s">
                Het zwarte gat zelf zie je niet, maar zijn begeleider wel: de blauwe superreus HDE 226868,
                magnitude 8,9. Met een verrekijker vind je hem een halve graad van Eta Cygni, de ster halverwege
                de hals van de zwaan. In december staat de Zwaan ’s avonds in het westen en zakt hij voor middernacht.
              </p>
              <CygnusNu />
              <p className="pl-body-s zg-zelf__tip">
                Wat is het weer vanavond? <Link href="/sterrenkijken/">Bekijk het hemelweer</Link>.
              </p>
            </aside>
          </div>

          <dl className="zg-weten zg-weten--breed">
            <div><dt className="pl-label">Zeker</dt><dd>Zwarte gaten bestaan: we zien sterren eromheen draaien, horen ze botsen en hebben er twee op de foto.</dd></div>
            <div><dt className="pl-label">Nog open</dt><dd>Hoe de superzware zwarte gaten zo snel na de oerknal al zo groot werden. De James Webb-telescoop vindt er steeds meer.</dd></div>
          </dl>
        </section>

        <Station nr={8} id="hawking" kop="Verdampen zwarte gaten?" figuur={<Hawking />} beeld={BEELDEN.hawking}
          zeker="De berekening van Stephen Hawking (1974) is door veel natuurkundigen nagerekend en volgt uit de kwantumtheorie."
          open="Alles wat je hier ziet is nooit gemeten. En als een zwart gat verdampt: waar blijft dan de informatie over wat erin viel? Dat raadsel is na vijftig jaar nog niet opgelost.">
          <p>
            Volgens de kwantumtheorie is een zwart gat niet helemaal zwart. Het straalt heel zwak, alsof het
            een temperatuur heeft, en verliest daardoor langzaam massa. Hoe kleiner het gat, hoe warmer en hoe
            sneller het verdampt.
          </p>
          <p>
            Voor echte zwarte gaten is dat effect absurd klein. Een gat van één zonsmassa is zo’n zestig
            miljardste graad boven het absolute nulpunt en heeft meer dan 10⁶⁷ jaar nodig. Het heelal is
            nog maar 13,8 miljard jaar oud.
          </p>
          <p>
            Het raakt wel aan de grootste vraag van de natuurkunde: hoe passen zwaartekracht en kwantumtheorie
            samen? Wie daar verder in wil duiken: <Link href="/leren/">bekijk de andere leertools</Link>.
          </p>
        </Station>

        <Nieuws />

        {/* ── Bronnen ── */}
        <section className="pl-wrap" aria-labelledby="zg-bronnen">
          <div className="pl-band pl-band--klein">
            <h2 id="zg-bronnen" className="pl-h3">Bronnen en rekenwerk</h2>
          </div>
          <div className="zg-bronnen pl-body-s">
            <p>
              Alle figuren rekenen met een niet-draaiend zwart gat (de Schwarzschild-oplossing uit 1916).
              Lichtbanen volgen de baanvergelijking voor licht en zijn stap voor stap numeriek uitgerekend.
              Het beeld bovenaan gebruikt een dunne schijf met de helderheid van Page en Thorne (1974) en
              de rood- en blauwverschuiving uit Luminet (1979). De chirp is de formule voor de eerste orde,
              niet de volledige meting.
            </p>
            <ul>
              <li>Overige beelden: <a href="https://images.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA Image Library</a>, maker per beeld vermeld. Een illustratie is een tekening, geen foto.</li>
              <li>Foto’s M87* en Sgr A*: <a href="https://www.eso.org/public/images/eso1907a/" target="_blank" rel="noopener noreferrer">EHT Collaboration via ESO</a>, CC BY 4.0</li>
              <li>Zwaartekrachtgolven: <a href="https://www.ligo.caltech.edu/news/ligo20250826" target="_blank" rel="noopener noreferrer">LIGO, GWTC-4.0 (2025)</a> en <a href="https://www.ligo.caltech.edu/news/ligo20250715" target="_blank" rel="noopener noreferrer">GW231123 (2025)</a></li>
              <li>Massa’s en afstanden: per zwart gat vermeld in de kaart van station 7</li>
              <li>J.-P. Luminet, <a href="https://ui.adsabs.harvard.edu/abs/1979A%26A....75..228L" target="_blank" rel="noopener noreferrer">Image of a spherical black hole with thin accretion disk</a>, A&amp;A 75, 228 (1979)</li>
            </ul>
          </div>
        </section>
      </main>

      <SiteFooter cols={FOOTER_COLS} note="Zwarte gaten doorgerekend in je browser · beelden NASA, ESA, EHT/ESO" />
    </div>
  )
}
