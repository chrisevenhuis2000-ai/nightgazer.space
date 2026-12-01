'use client'

/* ══════════════════════════════════════════════════════════════════════════
   /gidsen/noorderlicht: noorderlicht zien vanuit Nederland.

   Opbouw: een kop met een ISS-foto, dan de 3D-schets van hoe het ontstaat
   (met de Kp-schuif), de kleuren op een echte foto, wat je oog ziet, waar
   en wanneer je kijkt, en foto's maken. Zo min mogelijk lopende tekst: de
   schets en de beelden dragen het verhaal.

   De noorderlichtfoto's houden hun kleur (.pl-emulsion--kleur): bij dit
   onderwerp is de kleur zelf de informatie, net zoals een kaart een
   diagram is.
   ══════════════════════════════════════════════════════════════════════════ */

import Link from 'next/link'
import { SiteFooter } from '../../components/SiteFooter'
import { Hemelbrief } from '../../components/Hemelbrief'
import { archivo, FOOTER_COLS, PlateHead, editionLabel } from '@/app/_plate/shared'
import { Ico } from '@/app/_plate/Instruments'
import { nasaBeeld, nasaPagina } from '@/lib/uitrusting'
import Ontstaan3D from './Ontstaan3D'

type Beeld = { id: string; titel: string; credit: string }

const KOP: Beeld = { id: 'iss072e188141', titel: 'Groen noorderlicht boven de Stille Oceaan, 15 november 2024, gezien vanaf het ISS', credit: 'NASA' }
const ZON: Beeld = { id: 'GSFC_20171208_Archive_e001661', titel: 'Uitbarsting op de zon, 31 augustus 2012, gezien door SDO', credit: 'NASA/Goddard/SDO' }
const RING: Beeld = { id: 'iss072e709711', titel: 'De noorderlichtring boven Canada, 2 maart 2025, gezien vanaf het ISS', credit: 'NASA' }
const GLOED: Beeld = { id: 'iss072e725406', titel: 'Noorderlicht boven de lichtjes van Canada, 5 maart 2025, gezien vanaf het ISS', credit: 'NASA' }
const KLEUR: Beeld = { id: 'iss072e451060', titel: 'Rood en groen noorderlicht boven Canada, 4 januari 2025, gezien vanaf het ISS', credit: 'NASA' }
const OOG: Beeld = { id: 'KSC-20251111-PH-JBS01_0008', titel: 'Noorderlicht boven Kennedy Space Center in Florida, 11 november 2025', credit: 'NASA/Ben Smegelsky' }
const BEELDEN = [KOP, ZON, RING, GLOED, KLEUR, OOG]

const SPRONGEN = [
  { tekst: 'Hoe ontstaat het?', href: '#ontstaan' },
  { tekst: 'Waar en wanneer?', href: '#waar' },
  { tekst: 'Op de foto', href: '#foto' },
]

const STAPPEN = [
  { beeld: ZON, kop: 'De zon blaast', tekst: 'Bij een uitbarsting schiet een wolk geladen deeltjes de ruimte in. Na 1 tot 3 dagen bereikt die de aarde.' },
  { beeld: RING, kop: 'Het veld vangt', tekst: 'Het magnetisch veld buigt de meeste deeltjes om de aarde heen. Een deel loopt via de nachtzijde naar een ring rond de pool.' },
  { beeld: GLOED, kop: 'De lucht gloeit', tekst: 'Op 100 tot 300 km hoogte botsen de deeltjes op zuurstof en stikstof. Die gassen geven licht.' },
]

const KLEUREN = [
  { naam: 'Rood', bron: 'Zuurstof', hoogte: 'boven 250 km', toon: 'rood' },
  { naam: 'Groen', bron: 'Zuurstof', hoogte: '100 tot 250 km', toon: 'groen' },
  { naam: 'Paars', bron: 'Stikstof', hoogte: 'onder 100 km', toon: 'paars' },
]

const WAAR = [
  { label: 'Richting', waarde: 'Noord', toelichting: 'Met vrij zicht tot aan de horizon.' },
  { label: 'Plek', waarde: 'Zo donker mogelijk', toelichting: 'Waddenkust, Waddeneilanden, Lauwersmeer of een open polder.' },
  { label: 'Seizoen', waarde: 'September tot en met maart', toelichting: 'In de zomer wordt het hier niet echt donker.' },
  { label: 'Tijd', waarde: '22:00 tot 02:00', toelichting: 'Blijf bij een storm een paar uur kijken.' },
]

const FOTO = [
  { kop: 'Nachtmodus aan', tekst: 'Of kies in de pro-stand een sluitertijd van 3 tot 10 seconden.' },
  { kop: 'Telefoon stil', tekst: 'Op een statiefje, een paaltje of tegen je tas.' },
  { kop: 'Flitser uit, richt op het noorden', tekst: 'Houd een stukje horizon in beeld.' },
  { kop: 'Zie je niets? Maak toch een foto', tekst: 'De camera vangt vaak al kleur als jij alleen grijs ziet.' },
]

function Plaatje({ b, maat = 'large', className = '', pos }: { b: Beeld; maat?: 'medium' | 'large'; className?: string; pos?: string }) {
  return (
    <div className={`pl-emulsion pl-emulsion--kleur ${className}`}>
      <img src={nasaBeeld(b.id, maat)} alt={b.titel} loading="lazy" style={{ objectPosition: pos }}
           onError={e => { e.currentTarget.style.visibility = 'hidden' }} />
    </div>
  )
}

export default function Noorderlichtgids() {
  return (
    <div className={`pl ${archivo.variable}`}>
      <a href="#pl-main" className="skip-link">Ga naar hoofdinhoud</a>
      <PlateHead total={6} edition={editionLabel()} current="gidsen" totalLabel="onderdelen" />

      <main id="pl-main" tabIndex={-1} className="pl-stack">
        {/* ══ Kop ══ */}
        <section className="pl-wrap" aria-labelledby="pl-nl-kop">
          <div className="pl-uhero pl-nl-kop">
            <div className="pl-uhero__ground" aria-hidden="true">
              <div className="pl-emulsion pl-emulsion--kleur">
                <img src={nasaBeeld(KOP.id, 'large')} alt="" onError={e => { e.currentTarget.style.visibility = 'hidden' }} />
              </div>
            </div>
            <div className="pl-uhero__in">
              <h1 id="pl-nl-kop" className="pl-h1">Noorderlicht zien in Nederland</h1>
              <p className="pl-uhero__lede">
                Een paar keer per jaar kleurt de noordelijke hemel groen of rood, ook boven Nederland.
                Zo ontstaat het, en zo vergroot je de kans dat je het ziet.
              </p>
              <nav className="pl-nl-sprong" aria-label="Spring naar">
                {SPRONGEN.map(s => (
                  <a key={s.href} href={s.href} className="pl-read">
                    <span>{s.tekst}</span>
                    <span className="pl-read__rule" aria-hidden="true" />
                    <Ico.arrow />
                  </a>
                ))}
              </nav>
            </div>
            <p className="pl-uhero__credit">{KOP.titel} · {KOP.credit}</p>
          </div>
        </section>

        {/* ══ Hoe het ontstaat ══ */}
        <section className="pl-wrap pl-nl-sectie" id="ontstaan" aria-labelledby="pl-nl-ontstaan">
          <div className="pl-band">
            <div className="pl-band__t">
              <h2 id="pl-nl-ontstaan" className="pl-h2">Hoe ontstaat noorderlicht?</h2>
              <span className="pl-label">Schuif met de Kp-index en kijk waar de ring komt te liggen</span>
            </div>
          </div>
          <Ontstaan3D />
          <ol className="pl-nl-stappen">
            {STAPPEN.map((s, i) => (
              <li key={s.kop} className="pl-nl-stap">
                <span className="pl-nl-stap__nr pl-num" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3 className="pl-h3">{s.kop}</h3>
                  <p className="pl-body-s">{s.tekst}</p>
                </div>
                <Plaatje b={s.beeld} maat="medium" className="pl-nl-stap__beeld" />
              </li>
            ))}
          </ol>
        </section>

        {/* ══ Kleuren ══ */}
        <section className="pl-wrap pl-nl-sectie" aria-labelledby="pl-nl-kleuren">
          <div className="pl-band">
            <div className="pl-band__t">
              <h2 id="pl-nl-kleuren" className="pl-h2">Waar komen de kleuren vandaan?</h2>
            </div>
          </div>
          <figure className="pl-nl-kleur">
            <Plaatje b={KLEUR} className="pl-nl-kleur__beeld" pos="40% 50%" />
            <div className="pl-nl-kleur__uitleg">
              <p className="pl-body">De kleur hangt af van het gas en van de hoogte.</p>
              <dl className="pl-nl-kleur__lijst">
                {KLEUREN.map(k => (
                  <div key={k.naam} className="pl-nl-kleur__rij">
                    <dt><span className="pl-nl-staal" data-toon={k.toon} aria-hidden="true" />{k.naam}</dt>
                    <dd>{k.bron}, {k.hoogte}</dd>
                  </div>
                ))}
              </dl>
              <figcaption className="pl-nl-onder">{KLEUR.titel} · {KLEUR.credit}</figcaption>
            </div>
          </figure>
        </section>

        {/* ══ Met het blote oog ══ */}
        <section className="pl-wrap pl-nl-sectie" aria-labelledby="pl-nl-oog">
          <div className="pl-band">
            <div className="pl-band__t">
              <h2 id="pl-nl-oog" className="pl-h2">Wat zie je met je eigen ogen?</h2>
            </div>
          </div>
          <figure className="pl-nl-oog">
            <Plaatje b={OOG} className="pl-nl-oog__beeld" pos="50% 40%" />
            <div className="pl-nl-oog__tekst">
              <p className="pl-body">
                Minder dan op foto’s. Bij een gewone storm zie je vaak alleen een grijze of rozige gloed laag in
                het noorden, die op een wolk lijkt. Het verschil: sterren schijnen er gewoon doorheen.
              </p>
              <p className="pl-body">
                Een camera ziet meer kleur dan je oog. Deze rode gloed fotografeerde NASA in Florida, tijdens de
                zware storm van 11 november 2025.
              </p>
              <figcaption className="pl-nl-onder">{OOG.titel} · {OOG.credit}</figcaption>
            </div>
          </figure>
        </section>

        {/* ══ Waar en wanneer ══ */}
        <section className="pl-wrap pl-nl-sectie" id="waar" aria-labelledby="pl-nl-waar">
          <div className="pl-band">
            <div className="pl-band__t">
              <h2 id="pl-nl-waar" className="pl-h2">Waar en wanneer kijk je?</h2>
            </div>
          </div>
          <dl className="pl-nl-velden">
            {WAAR.map(w => (
              <div key={w.label} className="pl-nl-veld">
                <dt className="pl-label">{w.label}</dt>
                <dd>
                  <strong>{w.waarde}</strong>
                  <span>{w.toelichting}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="pl-body pl-nl-noot">
            De zon zit rond het maximum van haar cyclus van ongeveer 11 jaar. Op 10 mei en 10 oktober 2024 was
            het noorderlicht boven heel Nederland te zien. Zoek een donkere plek op de{' '}
            <Link href="/sterrenkijken/" className="pl-voorw__a">donkertekaart</Link>.
          </p>
        </section>

        {/* ══ Foto ══ */}
        <section className="pl-wrap pl-nl-sectie" id="foto" aria-labelledby="pl-nl-foto">
          <div className="pl-band">
            <div className="pl-band__t">
              <h2 id="pl-nl-foto" className="pl-h2">Noorderlicht op de foto met je telefoon</h2>
            </div>
          </div>
          <ol className="pl-nl-stappen pl-nl-stappen--vier">
            {FOTO.map((s, i) => (
              <li key={s.kop} className="pl-nl-stap">
                <span className="pl-nl-stap__nr pl-num" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3 className="pl-h3">{s.kop}</h3>
                  <p className="pl-body-s">{s.tekst}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="pl-body pl-nl-noot">
            Met een systeemcamera: groothoeklens, diafragma <span className="pl-num">f/2,8</span> of lager,
            ISO <span className="pl-num">1600–3200</span> en <span className="pl-num">5–15</span> seconden.
          </p>
        </section>

        {/* ══ Daarna ══ */}
        <section className="pl-wrap pl-gids__slot" aria-label="Live verwachting">
          <div className="pl-plate pl-uitr-ref">
            <div>
              <span className="pl-label">De verwachting klopt niet altijd</span>
              <p className="pl-body">
                Of een wolk van de zon ons raakt, weet je pas vlak voor aankomst. Kijk op de avond zelf naar
                de gemeten Kp en zet een melding aan.
              </p>
            </div>
            <Link href="/sterrenkijken/" className="pl-read">
              <span>Naar de live verwachting</span>
              <span className="pl-read__rule" aria-hidden="true" />
              <Ico.arrow />
            </Link>
          </div>
          <Hemelbrief />
          <p className="pl-gx__bron">
            Beelden:{' '}
            {BEELDEN.map((b, i) => (
              <span key={b.id}>
                <a href={nasaPagina(b.id)} target="_blank" rel="noopener" className="pl-voorw__a">{b.titel}</a>
                {' '}({b.credit}){i < BEELDEN.length - 1 ? ', ' : '.'}
              </span>
            ))}
            {' '}In de 3D-schets: de aarde uit{' '}
            <a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/" target="_blank" rel="noopener" className="pl-voorw__a">Blue Marble</a>
            {' '}en de stadslichten uit{' '}
            <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/" target="_blank" rel="noopener" className="pl-voorw__a">Black Marble 2012</a>
            {' '}(NASA Earth Observatory), de zon van SDO (NASA/Goddard/SDO).
          </p>
        </section>
      </main>

      <SiteFooter cols={FOOTER_COLS} note="Beelden: NASA (images.nasa.gov)" />
    </div>
  )
}
