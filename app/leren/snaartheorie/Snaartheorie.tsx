'use client'

/* ══════════════════════════════════════════════════════════════════════════
   /leren/snaartheorie — een rustige tocht door snaartheorie

   Zeven platen, elk met een korte uitleg voor iedereen, een figuur om aan te
   draaien, een uitklapblok "Dieper" en één vraag om over na te denken. Geen
   punten, geen score. Eerlijk over wat speculatief is: snaartheorie is nooit
   door een meting bevestigd, en dat staat bovenaan en komt overal terug.
   ══════════════════════════════════════════════════════════════════════════ */

import type { ReactNode } from 'react'
import Link from 'next/link'
import { SiteFooter } from '../../components/SiteFooter'
import { archivo, FOOTER_COLS, PlateHead, editionLabel, img } from '@/app/_plate/shared'
import { FOTOS, fotoUrl, fotoPagina, type Foto as FotoT } from '@/lib/snaartheorie'
import { KopSnaar, Kaart, Machten, Snaar, Botsing, Tuinslang, CalabiYau, Web } from './figuren'
import './snaartheorie.css'

function Foto({ f, klein }: { f: FotoT; klein?: boolean }) {
  const url = fotoUrl(f)
  return (
    <figure className={`st-foto${klein ? ' st-foto--klein' : ''}`}>
      <a href={fotoPagina(f)} className="st-foto__beeld" style={{ aspectRatio: String(f.ratio) }} target="_blank" rel="noopener noreferrer" aria-label={`${f.alt} Bekijk het origineel bij NASA.`}>
        <img
          src={img(url, klein ? 480 : 900)}
          srcSet={klein ? `${img(url, 320)} 320w, ${img(url, 640)} 640w` : `${img(url, 640)} 640w, ${img(url, 1200)} 1200w`}
          sizes={klein ? '(max-width: 560px) 100vw, 220px' : '(max-width: 1000px) 100vw, 560px'}
          alt={f.alt}
          loading="lazy"
          decoding="async"
        />
      </a>
      <figcaption><span>{f.titel}.</span> <span className="st-foto__credit">{f.credit}</span></figcaption>
    </figure>
  )
}

const ROUTE = [
  { id: 'waarom',      t: 'Waarom zoeken we dit?' },
  { id: 'klein',       t: 'Hoe klein is klein?' },
  { id: 'snaar',       t: 'De trillende snaar' },
  { id: 'zwaartekracht', t: 'Waarom snaren zwaartekracht temmen' },
  { id: 'dimensies',   t: 'Extra dimensies' },
  { id: 'web',         t: 'Vijf theorieën, één web' },
  { id: 'hemel',       t: 'Wat heeft dit met de sterren te maken?' },
]

function Plaat({ nr, id, titel, children, figuur, dieper, vraag, antwoord, foto }: {
  nr: number
  id: string
  titel: string
  children: ReactNode
  figuur: ReactNode
  dieper?: ReactNode
  vraag?: string
  antwoord?: ReactNode
  foto?: FotoT
}) {
  return (
    <section className="pl-wrap st-plaat" id={id} aria-labelledby={`${id}-t`}>
      <div className="st-plaat__tekst">
        <p className="pl-label st-plaat__nr">Plaat {nr} van {ROUTE.length}</p>
        <h2 id={`${id}-t`} className="pl-h2">{titel}</h2>
        <div className="st-proza">{children}</div>
        {foto && <Foto f={foto} />}
        {dieper && (
          <details className="st-uitklap">
            <summary><span className="pl-label">Dieper</span><span className="st-uitklap__s">Formules, namen en jaartallen</span></summary>
            <div className="st-proza st-proza--klein">{dieper}</div>
          </details>
        )}
        {vraag && (
          <details className="st-uitklap st-uitklap--vraag">
            <summary><span className="pl-label">Denk mee</span><span className="st-uitklap__s">{vraag}</span></summary>
            <div className="st-proza st-proza--klein">{antwoord}</div>
          </details>
        )}
      </div>
      <div className="st-plaat__fig">{figuur}</div>
    </section>
  )
}

type Status = 'gemeten' | 'uitgewerkt' | 'speculatief' | 'ontoetsbaar'
const STATUS: Record<Status, { t: string; n: number }> = {
  gemeten:     { t: 'Gemeten',               n: 4 },
  uitgewerkt:  { t: 'Wiskundig uitgewerkt',  n: 3 },
  speculatief: { t: 'Speculatief',           n: 2 },
  ontoetsbaar: { t: 'Nu niet toetsbaar',     n: 1 },
}
const BEWERINGEN: { b: string; s: Status; u: string }[] = [
  { b: 'De relativiteitstheorie en de kwantummechanica kloppen, elk in hun eigen gebied.', s: 'gemeten', u: 'Van GPS-satellieten en zwaartekrachtgolven tot transistoren en lasers: beide zijn tot op vele decimalen getest.' },
  { b: 'Samen gaan ze stuk bij de Plancklengte, in zwarte gaten en bij de oerknal.', s: 'uitgewerkt', u: 'Dat is een rekenkundig probleem, geen meting: de sommen geven daar oneindigheden die je niet kunt wegwerken.' },
  { b: 'Elke snaartheorie bevat vanzelf een deeltje dat zich gedraagt als het graviton.', s: 'uitgewerkt', u: 'Niet ingebouwd, maar eruit gekomen. Dat is de belangrijkste reden dat natuurkundigen de theorie serieus nemen.' },
  { b: 'Snaartheorie telt de toestanden van bepaalde zwarte gaten goed.', s: 'uitgewerkt', u: 'Strominger en Vafa (1996), voor een speciaal, sterk vereenvoudigd soort zwart gat. Niet voor de zwarte gaten die we aan de hemel zien.' },
  { b: 'Er bestaan extra, opgerolde dimensies.', s: 'speculatief', u: 'Gezocht in versnellers en met precisieproeven op de zwaartekracht. Niets gevonden: een grote extra dimensie van meer dan ongeveer 0,04 millimeter is uitgesloten.' },
  { b: 'Supersymmetrie: elk deeltje heeft een zwaardere partner.', s: 'speculatief', u: 'Snaartheorie heeft het nodig, maar de LHC vond tot nu toe geen enkele partner. Ze kunnen zwaarder zijn dan de LHC kan maken.' },
  { b: 'Alles bestaat echt uit snaren.', s: 'ontoetsbaar', u: 'Om snaren rechtstreeks te zien heb je een versneller nodig die ongeveer een biljard keer krachtiger is dan de LHC.' },
  { b: 'Er is precies één oplossing die onze wereld geeft.', s: 'ontoetsbaar', u: 'Er zijn misschien 10⁵⁰⁰ manieren om de extra dimensies op te rollen. Welke de onze is, en of de theorie dan nog iets voorspelt, is een open vraag.' },
]

function Ladder({ n }: { n: number }) {
  return (
    <span className="st-ladder" aria-hidden="true">
      {[1, 2, 3, 4].map(i => <span key={i} data-aan={i <= n ? '1' : '0'} />)}
    </span>
  )
}

export default function Snaartheorie() {
  return (
    <div className={`pl ${archivo.variable}`}>
      <a href="#pl-main" className="skip-link">Ga naar hoofdinhoud</a>
      <PlateHead total={ROUTE.length} edition={editionLabel()} current="leren" totalLabel="platen" />

      <main id="pl-main" tabIndex={-1} className="pl-stack st">
        {/* ── Kop ── */}
        <section className="pl-wrap st-kop" aria-labelledby="st-t">
          <div className="st-kop__tekst">
            <nav className="st-kruimel pl-body-s" aria-label="Kruimelpad">
              <Link href="/leren/">Leren</Link> <span aria-hidden="true">/</span> Snaartheorie
            </nav>
            <h1 id="st-t" className="pl-h1">Snaartheorie</h1>
            <p className="st-lede">
              Wat als alles om ons heen, van een proton tot een ster, gemaakt is van piepkleine trillende snaartjes?
              Een rustige tocht door het grootste open vraagstuk van de natuurkunde, met figuren om zelf aan te draaien.
            </p>
            <div className="st-eerlijk">
              <span className="pl-label pl-label--stamp">Eerlijk vooraf</span>
              <p className="pl-body-s">
                Snaartheorie is nog nooit door een meting bevestigd. Het is een wiskundig sterk idee, geen vastgestelde
                natuurkunde. Op deze pagina staat steeds wat we weten en wat (nog) speculatie is.
              </p>
            </div>
            <p className="pl-body-s st-duur">Leestijd ongeveer 15 minuten. Je hebt geen voorkennis nodig.</p>
          </div>
          <KopSnaar />
        </section>

        {/* ── Route ── */}
        <nav className="pl-wrap st-route" aria-label="De route door deze pagina">
          <p className="pl-label">De route</p>
          <ol>
            {ROUTE.map((r, i) => (
              <li key={r.id}><a href={`#${r.id}`}><span className="pl-num">{i + 1}</span>{r.t}</a></li>
            ))}
            <li><a href="#eerlijk"><span className="pl-num">✓</span>Wat weten we wel en niet?</a></li>
          </ol>
        </nav>

        <Plaat nr={1} id="waarom" titel="Waarom zoeken natuurkundigen dit?" figuur={<Kaart />} foto={FOTOS.webb}
          dieper={<>
            <p>De kwantumgrens op de kaart is de gereduceerde comptongolflengte, <i>ħ/mc</i>: kleiner kun je iets met massa <i>m</i> niet vastpinnen zonder dat er nieuwe deeltjes ontstaan. De zwart-gat-grens is de schwarzschildstraal, <i>2Gm/c²</i>.</p>
            <p>Ze kruisen bij ongeveer de Planckmassa (2,2 × 10⁻⁸ kg, zo zwaar als een heel klein zandkorreltje) en de Plancklengte (1,6 × 10⁻³⁵ m). Max Planck rekende deze eenheden al in 1899 uit, uit niets dan <i>G</i>, <i>ħ</i> en <i>c</i>.</p>
            <p>Probeer je de zwaartekracht op dezelfde manier als de andere krachten tot een kwantumtheorie te maken, dan krijg je bij elke stap nieuwe oneindigheden. In de vaktaal: de theorie is niet renormaliseerbaar.</p>
          </>}
          vraag="Waarom merken we in het dagelijks leven niets van dit probleem?"
          antwoord={<p>Omdat bijna alles ver van allebei de lijnen ligt. Een mens, de aarde en de zon zitten midden in het veilige gebied, waar je de ene of de andere theorie gebruikt en nooit allebei tegelijk. Alleen in het hart van een zwart gat en in de eerste fractie van een seconde na de oerknal kom je bij het kruispunt.</p>}
        >
          <p>De natuurkunde staat op twee pijlers. De <b>algemene relativiteitstheorie</b> van Einstein beschrijft het grote: zwaartekracht, sterren, zwarte gaten en het uitdijende heelal. De <b>kwantummechanica</b> beschrijft het kleine: atomen, licht en elementaire deeltjes.</p>
          <p>Allebei zijn ze honderden keren getest en allebei kloppen ze. Maar ze spreken een andere taal. Op de foto hieronder zie je de relativiteit aan het werk: zware clusters buigen licht. Op de kaart bij deze plaat zie je waar het wringt: er is één hoek waar iets tegelijk heel klein en heel zwaar is. Daar heb je beide theorieën nodig, en daar geven hun formules onzin.</p>
          <p>Natuurkundigen zoeken daarom een theorie van <b>kwantumzwaartekracht</b>. Snaartheorie is de bekendste kandidaat, maar niet de enige.</p>
        </Plaat>

        <Plaat nr={2} id="klein" titel="Hoe klein is klein?" figuur={<Machten />} foto={FOTOS.zand}
          dieper={<>
            <p>Hoe kleiner je wilt kijken, hoe meer energie je nodig hebt: de golflengte van je &ldquo;sonde&rdquo; moet kleiner zijn dan wat je bekijkt. De LHC botst protonen met 13,6 TeV en tast daarmee afstanden van ongeveer 10⁻¹⁹ m af.</p>
            <p>Om de Plancklengte te bereiken heb je ongeveer 10¹⁹ GeV nodig, een biljard (10¹⁵) keer meer. Een versneller die dat kan, zou volgens ruwe schattingen zo groot moeten zijn als een melkwegstelsel.</p>
          </>}
          vraag="Als we snaren nooit direct kunnen zien, hoe zou je ze dan toch kunnen testen?"
          antwoord={<p>Via sporen die ze achterlaten op grotere schaal. Bijvoorbeeld in het oudste licht van het heelal (de kosmische achtergrondstraling), in zwaartekrachtgolven, of door nieuwe deeltjes die de theorie voorspelt en die wel binnen bereik liggen. Tot nu toe heeft geen van die zoektochten iets opgeleverd dat alleen snaartheorie verklaart.</p>}
        >
          <p>Snaren zouden onvoorstelbaar klein zijn. Begin bij de zandkorrels op de foto hieronder, en zoom dan in de figuur verder in, stap voor stap. Elke stap is tien keer kleiner.</p>
          <p>Tot ongeveer 10⁻¹⁹ meter hebben we echt gekeken, met de grootste deeltjesversneller ter wereld. Daaronder is het onbekend gebied. De snaren zitten, als ze bestaan, nog zestien stappen dieper.</p>
          <p>Een vergelijking: blaas een proton op tot hij zo breed is als Nederland. Dan is de Plancklengte nog steeds maar zo groot als een paar protonen.</p>
        </Plaat>

        <Plaat nr={3} id="snaar" titel="De trillende snaar" figuur={<Snaar />}
          dieper={<>
            <p>Een snaar heeft een spanning <i>T</i> en beweegt zo dat de oppervlakte die hij in ruimte en tijd doorloopt zo klein mogelijk is (de Nambu-Gotowerking). De massa van een trillingstoestand volgt uit <i>M² ∝ N/α′</i>, met <i>N</i> het trillingsniveau en <i>α′</i> het kwadraat van de snaarlengte.</p>
            <p>Bij de gesloten snaar levert het eerste niveau zonder massa onder meer een deeltje met spin 2. Dat is precies wat een graviton moet zijn, het deeltje van de zwaartekracht. Daarom kreeg snaartheorie in 1974 (Scherk en Schwarz, en los daarvan Yoneya) de rol van kandidaat voor kwantumzwaartekracht.</p>
            <p>Bijna alle bekende deeltjes zouden uit de laagste, massaloze trillingen komen. De hogere trillingen in de figuur zouden deeltjes zijn die vele malen zwaarder zijn dan alles wat we kunnen maken.</p>
          </>}
          vraag="Waarom heeft een gesloten lus twee keer zoveel buiken als een open snaar?"
          antwoord={<p>Een lus heeft geen vaste uiteinden. Er lopen golven linksom en rechtsom die samen een staande golf vormen, en die moet precies passen als je één keer rond bent. Bij trillingswijze <i>n</i> past de golf <i>n</i> keer rond de lus, met telkens een buik naar buiten en een naar binnen.</p>}
        >
          <p>Het kernidee is eenvoudig. Volgens snaartheorie zijn de kleinste bouwstenen geen puntjes, maar kleine snaartjes. Er zijn twee soorten: <b>open snaren</b> met twee uiteinden en <b>gesloten snaren</b> die een lus vormen.</p>
          <p>Net als een gitaarsnaar kan zo&apos;n snaartje op verschillende manieren trillen. Een gitaarsnaar geeft zo verschillende tonen. Een snaartje zou zo verschillende <b>deeltjes</b> geven: een elektron, een quark of een foton zou dezelfde snaar zijn, alleen anders trillend.</p>
          <p>Kies in de figuur een trillingswijze en druk op &ldquo;Laat horen&rdquo;. De toon is natuurlijk verzonnen, maar de verhouding klopt: elke hogere trilling is een boventoon van de grondtoon.</p>
        </Plaat>

        <Plaat nr={4} id="zwaartekracht" titel="Waarom snaren de zwaartekracht temmen" figuur={<Botsing />}
          dieper={<>
            <p>In de quantumveldentheorie teken je botsingen als Feynmandiagrammen: lijnen die in punten samenkomen. Elk punt is een plek waar de som oneindig kan worden. Voor de elektromagnetische kracht kun je die oneindigheden netjes wegpoetsen; voor de zwaartekracht lukt dat niet.</p>
            <p>In snaartheorie worden de lijnen buizen en de punten verdwijnen. Een botsing is een glad oppervlak, het <i>wereldvlak</i>. In de figuur is dat de &ldquo;broek&rdquo;; de doorsneden zijn Cassini-ovalen. Daardoor zijn de sommen (voor zover we ze kunnen doen) eindig.</p>
            <p>Dat werkt alleen als de ruimtetijd tien dimensies heeft (bij de bosonische snaar zelfs 26). Dat volgt uit de wiskunde, en is zo ontdekt door Green en Schwarz in 1984: de eerste &ldquo;snaarrevolutie&rdquo;.</p>
          </>}
          vraag="Is &ldquo;de formules geven geen oneindig meer&rdquo; een bewijs dat de theorie klopt?"
          antwoord={<p>Nee. Het laat zien dat de theorie wiskundig samenhangt, en dat is bijzonder. Maar of de natuur zo werkt, bepalen alleen metingen. Er bestaan ook andere theorieën die het probleem op hun eigen manier aanpakken, zoals luskwantumzwaartekracht.</p>}
        >
          <p>Waarom zou je deeltjes vervangen door snaartjes? Het antwoord zit in botsingen.</p>
          <p>Als twee puntdeeltjes botsen of als één deeltje in tweeën splitst, gebeurt dat op één exact punt. Met de zwaartekracht erbij wordt de som op dat punt oneindig, en dat kun je niet repareren.</p>
          <p>Een snaar die in tweeën gaat, knijpt geleidelijk in, zoals een zeepbel die zich afsplitst. Er is geen scherp punt meer. Speel de figuur af en kijk naar de doorsneden onderaan.</p>
        </Plaat>

        <Plaat nr={5} id="dimensies" titel="Extra dimensies" figuur={<div className="st-figstapel"><Tuinslang /><CalabiYau /></div>}
          dieper={<>
            <p>Supersnaartheorie werkt alleen in 10 dimensies: 9 van ruimte en 1 van tijd. M-theorie heeft er 11. Zes (of zeven) daarvan moeten dus heel klein zijn opgerold. Het idee is ouder dan snaartheorie: Theodor Kaluza en Oskar Klein stelden in de jaren 1920 al een vijfde dimensie voor.</p>
            <p>Om de bekende natuurkunde over te houden, moeten de zes extra dimensies de vorm hebben van een <i>Calabi-Yau-ruimte</i> (Eugenio Calabi vermoedde ze in 1954, Shing-Tung Yau bewees in 1977 dat ze bestaan). Het aantal &ldquo;gaten&rdquo; in zo&apos;n vorm bepaalt onder meer hoeveel families deeltjes er zijn. Wij kennen er drie.</p>
            <p>De figuur is een doorsnede van de vergelijking z₁⁵ + z₂⁵ = 1 in twee complexe dimensies, geprojecteerd naar drie. De echte ruimte heeft zes dimensies; dit is maar een schaduw ervan.</p>
          </>}
          vraag="Als er extra dimensies zijn, waarom vallen we er dan niet in?"
          antwoord={<p>Omdat ze veel kleiner zijn dan een atoom. Een atoom past er niet in, zoals een olifant niet om een tuinslang heen kan lopen. Alleen iets dat zelf zo klein is als de opgerolde dimensie kan er &ldquo;rond&rdquo; bewegen.</p>}
        >
          <p>Er is een verrassende eis: de wiskunde van snaartheorie werkt alleen als de ruimte <b>meer dan drie richtingen</b> heeft. Negen in totaal, plus de tijd.</p>
          <p>Dat klinkt vreemd, want we zien er maar drie: links-rechts, voor-achter, op-neer. Het idee is dat de andere zes zo klein zijn opgerold dat niemand ze opmerkt. Schuif bij de tuinslang dichterbij en je ziet hoe een opgerolde richting zich verstopt.</p>
          <p>De vorm van die opgerolde ruimte is niet zomaar iets. Hij bepaalt welke deeltjes en krachten er in onze wereld bestaan. Dat maakt de theorie mooi, maar ook lastig: er zijn ontelbaar veel vormen mogelijk.</p>
        </Plaat>

        <Plaat nr={6} id="web" titel="Vijf theorieën, één web" figuur={<Web />}
          dieper={<>
            <p>T-dualiteit: een snaar op een cirkel met straal <i>R</i> kan erlangs bewegen (impuls, energie ∝ 1/<i>R</i>) of eromheen gewikkeld zijn (energie ∝ <i>R</i>). Wissel je die twee om, dan is straal <i>R</i> niet te onderscheiden van straal ℓ²/<i>R</i>. Er is dus een kleinste zinvolle afstand.</p>
            <p>S-dualiteit verbindt sterke en zwakke koppeling. De sterke kant van een theorie is normaal onberekenbaar; via de dualiteit wordt het de zwakke, makkelijke kant van een andere.</p>
            <p>Branen zijn vlakken waarop open snaren kunnen eindigen (Joseph Polchinski, 1995). Ze maakten de tweede snaarrevolutie mogelijk en de beroemde dualiteit tussen zwaartekracht en kwantumtheorie (AdS/CFT, Juan Maldacena, 1997).</p>
          </>}
          vraag="Waarom zou je blij zijn als vijf theorieën eigenlijk één zijn?"
          antwoord={<p>Omdat vijf verschillende &ldquo;theorieën van alles&rdquo; er vier te veel zijn. Als ze allemaal hoeken van één geheel zijn, hoef je niet te kiezen. Wel blijft de vraag welke oplossing van dat ene geheel onze wereld beschrijft.</p>}
        >
          <p>Halverwege de jaren tachtig was er een gênant probleem: er bleken <b>vijf</b> verschillende snaartheorieën te bestaan, allemaal wiskundig in orde. Welke was de echte?</p>
          <p>In 1995 kwam het antwoord van Edward Witten: het zijn vijf gezichten van één onderliggende theorie, die hij <b>M-theorie</b> noemde. Ze zijn met elkaar verbonden door <i>dualiteiten</i>: vertalingen waarbij een moeilijke som in de ene theorie een makkelijke wordt in de andere.</p>
          <p>M-theorie zelf kennen we nog steeds niet volledig. We zien alleen de hoeken van het web.</p>
        </Plaat>

        <section className="pl-wrap st-plaat st-plaat--hemel" id="hemel" aria-labelledby="hemel-t">
          <div className="st-plaat__tekst">
            <p className="pl-label st-plaat__nr">Plaat 7 van {ROUTE.length}</p>
            <h2 id="hemel-t" className="pl-h2">Wat heeft dit met de sterren te maken?</h2>
            <div className="st-proza">
              <p>Snaartheorie lijkt ver weg van een avond met een telescoop. Toch zijn de plekken waar ze ertoe zou doen precies de plekken waar sterrenkundigen naar kijken.</p>
            </div>
          </div>
          <ul className="st-hemel">
            <li>
              <Foto f={FOTOS.m87} klein />
              <div>
              <h3 className="pl-h3">Zwarte gaten</h3>
              <p className="pl-body-s">Een zwart gat heeft een temperatuur en een entropie (Hawking en Bekenstein, jaren zeventig). Maar waar zit die entropie in? In 1996 telden Strominger en Vafa met snaartheorie de toestanden van een speciaal soort zwart gat en kwamen precies op het goede getal uit. Dat is een van de sterkste resultaten van de theorie, al geldt het nog niet voor de zwarte gaten die we in de Melkweg zien.</p>
              </div>
            </li>
            <li>
              <Foto f={FOTOS.planck} klein />
              <div>
              <h3 className="pl-h3">De oerknal</h3>
              <p className="pl-body-s">In de allereerste fractie van een seconde was het heelal zo heet en dicht dat kwantumzwaartekracht ertoe deed. Sporen daarvan kunnen bewaard zijn in de kosmische achtergrondstraling. Satellieten als Planck hebben die tot in detail gemeten; een duidelijk snaarspoor zat er niet in.</p>
              </div>
            </li>
            <li>
              <Foto f={FOTOS.krab} klein />
              <div>
              <h3 className="pl-h3">Kosmische snaren</h3>
              <p className="pl-body-s">Sommige modellen voorspellen snaren die zijn uitgerekt tot lichtjaren lang. Ze zouden zwaartekrachtgolven uitzenden. Pulsarwaarnemers (NANOGrav en anderen) zagen in 2023 een achtergrond van zulke golven. De meest waarschijnlijke bron is een groot aantal paren superzware zwarte gaten; kosmische snaren zijn een van de minder waarschijnlijke alternatieven.</p>
              </div>
            </li>
          </ul>
          <p className="pl-body-s st-verder">
            Verder leren in de <Link href="/leren/">gereedschapskist</Link>: over <Link href="/leren/zwarte-gaten/">zwarte gaten</Link>,{' '}
            <Link href="/leren/kwantum/">kwantummechanica</Link> en <Link href="/leren/wormgaten/">wormgaten</Link>.
          </p>
        </section>

        {/* ── Eerlijkheidsplaat ── */}
        <section className="pl-wrap st-eerlijkplaat" id="eerlijk" aria-labelledby="eerlijk-t">
          <div className="pl-band">
            <div className="pl-band__t">
              <h2 id="eerlijk-t" className="pl-h2">Wat weten we wel, en wat niet?</h2>
            </div>
          </div>
          <p className="pl-body st-eerlijkplaat__in">
            Vier vakjes vol betekent: gemeten. Hoe minder vakjes, hoe verder we van een meting af zitten.
            Dit is de stand van zaken eind 2026.
          </p>
          <div className="st-tabel" role="table" aria-label="Wat we weten over snaartheorie">
            <div className="st-tabel__kop" role="row">
              <span role="columnheader" className="pl-label">Bewering</span>
              <span role="columnheader" className="pl-label">Status</span>
            </div>
            {BEWERINGEN.map(r => (
              <div key={r.b} className="st-tabel__rij" role="row">
                <div role="cell">
                  <p className="st-tabel__b">{r.b}</p>
                  <p className="pl-body-s">{r.u}</p>
                </div>
                <div role="cell" className="st-tabel__s">
                  <Ladder n={STATUS[r.s].n} />
                  <span>{STATUS[r.s].t}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="st-kritiek">
            <h3 className="pl-h3">Er is ook kritiek</h3>
            <p className="pl-body-s">
              Niet iedereen is overtuigd. Natuurkundigen als Lee Smolin en Peter Woit wijzen erop dat de theorie na
              vijftig jaar nog geen enkele toetsbare voorspelling heeft gedaan. Anderen werken aan heel andere routes
              naar kwantumzwaartekracht, zoals <b>luskwantumzwaartekracht</b>, waarin de ruimte zelf uit kleine
              korreltjes bestaat. Ook die is nog niet getoetst. Het eerlijke antwoord op de vraag &ldquo;klopt
              snaartheorie?&rdquo; is: dat weet nog niemand.
            </p>
          </div>
        </section>

        <section className="pl-wrap st-bronnen">
          <details className="st-uitklap">
            <summary><span className="pl-label">Bronnen</span><span className="st-uitklap__s">Waar de feiten op deze pagina vandaan komen</span></summary>
            <ul className="pl-body-s">
              <li>CODATA 2018: natuurconstanten (Plancklengte en -massa zijn hier uit <i>G</i>, <i>ħ</i> en <i>c</i> uitgerekend).</li>
              <li>CERN: de LHC en de zoektocht naar supersymmetrie en extra dimensies.</li>
              <li>Stanford Encyclopedia of Philosophy, &ldquo;Quantum Gravity&rdquo; en &ldquo;String Theory&rdquo;.</li>
              <li>A. Strominger en C. Vafa, &ldquo;Microscopic origin of the Bekenstein-Hawking entropy&rdquo;, 1996.</li>
              <li>E. Witten, &ldquo;String theory dynamics in various dimensions&rdquo;, 1995.</li>
              <li>A. J. Hanson, &ldquo;A construction for computer visualization of certain complex curves&rdquo;, 1994 (de Calabi-Yau-figuur).</li>
              <li>Lee e.a., Eöt-Wash-groep, 2020: proeven op de zwaartekracht op korte afstand.</li>
              <li>NANOGrav, 15-jaarsdataset, 2023: achtergrond van zwaartekrachtgolven.</li>
            </ul>
          </details>
        </section>
      </main>

      <SiteFooter cols={FOOTER_COLS} note="Alle figuren worden in je browser berekend" />
    </div>
  )
}
