'use client'

/* ══════════════════════════════════════════════════════════════════════════
   Exoplaneetzoeker /leren/exoplaneten/

   Alle bevestigde planeten bij andere sterren, uit het NASA Exoplanet Archive
   (public/data/exoplaneten.json, wekelijks ververst). De zoeker draait helemaal
   in de browser: zoeken, zeven, sorteren en de planeetkaart. De samenvatting
   bovenaan en de tijdlijn komen al uit de build (page.tsx), zodat de pagina
   ook zonder JavaScript iets vertelt.

   Een gekozen planeet staat in de URL (?planeet=Proxima_Cen_b), zodat je een
   link kunt delen.
   ══════════════════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { SiteFooter } from '../../components/SiteFooter'
import { archivo, FOOTER_COLS, PlateHead, editionLabel } from '@/app/_plate/shared'
import { Ico } from '@/app/_plate/Instruments'
import { telGebeurtenis } from '@/lib/tel'
import {
  METHODE_GROEP, ZEVEN, besteMaand, filter, getal, lees, lichtjaarTekst, maxHoogte, methodeSleutel,
  naamVan, nieuwsteJaar, periodeTekst, sleutelVan, soort, sorteer, sterInBeeld, zelfTeZien,
  type Dataset, type MethodeSleutel, type Planeet, type Volgorde, type Zeef,
} from '@/lib/exoplaneten'
import { Grafiek, Merk } from './Grafiek'
import { Planeetkaart } from './Planeetkaart'
import { Overgang, Tijdlijn, Wiebel, type JaarTelling } from './Figuren'
import { Beroemd, EchtGezien } from './Beelden'
import './exoplaneten.css'

export type Samenvatting = {
  totaal: number
  bijgewerkt: string
  nieuwJaar: number
  nieuwAantal: number
  dichtst: { naam: string; afstand: string }
  aardachtig: number
  bloteOog: number
  methodes: Record<MethodeSleutel, number>
  jaren: JaarTelling[]
}

const PER_PAGINA = 20
const START = 'Proxima Cen b'

const VOLGORDES: { k: Volgorde; label: string }[] = [
  { k: 'afstand', label: 'Dichtstbij eerst' },
  { k: 'nieuw', label: 'Nieuwste eerst' },
  { k: 'groot', label: 'Grootste eerst' },
  { k: 'klein', label: 'Kleinste eerst' },
  { k: 'naam', label: 'Op naam' },
]

const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december']
const datumTekst = (iso: string) => `${+iso.slice(8, 10)} ${MAANDEN[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`

/* ── Sterren die je zelf kunt zien ─────────────────────────────────────── */
function ZelfZienLijst({ ps, onKies }: { ps: Planeet[]; onKies: (p: Planeet) => void }) {
  const [oog, setOog] = useState(true)
  const sterren = useMemo(() => {
    const per = new Map<string, Planeet[]>()
    for (const p of ps) {
      if (!zelfTeZien(p)) continue
      if (oog && (p.vmag ?? 99) > 5.5) continue
      per.set(p.ster, [...(per.get(p.ster) ?? []), p])
    }
    return [...per.values()].sort((a, b) => (a[0].vmag ?? 99) - (b[0].vmag ?? 99))
  }, [ps, oog])
  const toon = sterren.slice(0, oog ? 24 : 30)

  return (
    <div>
      <div className="ex-zelf__bedien">
        <div className="pl-seg pl-seg--tap" role="group" aria-label="Waarmee kijk je?">
          <button type="button" aria-pressed={oog} onClick={() => setOog(true)}>Blote oog</button>
          <button type="button" aria-pressed={!oog} onClick={() => setOog(false)}>Verrekijker</button>
        </div>
        <p className="pl-body-s"><span className="pl-num">{sterren.length}</span> sterren met planeten, hoger dan 15° vanuit Nederland. {oog ? 'De helderste eerst.' : `De ${toon.length} helderste eerst.`}</p>
      </div>
      <table className="ex-zelf">
        <thead>
          <tr>
            <th scope="col">Ster</th>
            <th scope="col" className="ex-weg">Sterrenbeeld</th>
            <th scope="col" className="ex-r">Helderheid</th>
            <th scope="col" className="ex-r ex-weg">Hoogste stand</th>
            <th scope="col">Op z&apos;n best</th>
            <th scope="col" className="ex-r ex-weg">Planeten</th>
          </tr>
        </thead>
        <tbody>
          {toon.map(groep => {
            const p = groep[0]
            const beeld = sterInBeeld(p.ster)
            return (
              <tr key={p.ster}>
                <th scope="row">
                  <button type="button" className="ex-link" onClick={() => onKies(groep[0])}>
                    {beeld && beeld.naam !== p.ster ? <>{beeld.naam} <span className="ex-zelf__cat">{p.ster}</span></> : p.ster}
                  </button>
                  {beeld && <span className="ex-zelf__mob">{beeld.beeld}</span>}
                </th>
                <td className="ex-weg">{beeld?.beeld ?? <span className="ex-zelf__cat">—</span>}</td>
                <td className="ex-r pl-num">{p.vmag!.toLocaleString('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td>
                <td className="ex-r pl-num ex-weg">{Math.round(maxHoogte(p.dec)!)}°</td>
                <td>{besteMaand(p.ra)}</td>
                <td className="ex-r pl-num ex-weg">{groep.length}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function Exoplaneten({ sv }: { sv: Samenvatting }) {
  const [ps, setPs] = useState<Planeet[] | null>(null)
  const [fout, setFout] = useState(false)
  const [zoek, setZoek] = useState('')
  const [zeef, setZeef] = useState<Zeef>('alle')
  const [methode, setMethode] = useState<MethodeSleutel | 'alle'>('alle')
  const [volgorde, setVolgorde] = useState<Volgorde>('afstand')
  const [pagina, setPagina] = useState(0)
  const [gekozen, setGekozen] = useState<Planeet | null>(null)
  const kaartRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let weg = false
    fetch('/data/exoplaneten.json')
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Dataset> })
      .then(d => {
        if (weg) return
        const lijst = lees(d)
        setPs(lijst)
        const q = new URLSearchParams(location.search).get('planeet')
        const uitUrl = q ? lijst.find(p => p.naam === naamVan(q)) : undefined
        setGekozen(uitUrl ?? lijst.find(p => p.naam === START) ?? lijst[0])
      })
      .catch(() => { if (!weg) setFout(true) })
    return () => { weg = true }
  }, [])

  const nieuwJaar = useMemo(() => (ps ? nieuwsteJaar(ps) : sv.nieuwJaar), [ps, sv.nieuwJaar])
  const gefilterd = useMemo(() => (ps ? sorteer(filter(ps, { zoek, zeef, methode, nieuwJaar }), zeef === 'nieuw' && volgorde === 'afstand' ? 'nieuw' : volgorde) : []), [ps, zoek, zeef, methode, volgorde, nieuwJaar])
  useEffect(() => { setPagina(0) }, [zoek, zeef, methode, volgorde])

  const kies = useCallback((p: Planeet, scroll = true) => {
    setGekozen(p)
    const url = new URL(location.href)
    url.searchParams.set('planeet', sleutelVan(p.naam))
    history.replaceState(null, '', url)
    telGebeurtenis('exo-kies', p.naam)
    if (scroll && kaartRef.current) {
      const r = kaartRef.current.getBoundingClientRect()
      if (r.top < 0 || r.top > innerHeight * 0.6) kaartRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [])

  /* Kies op naam (beeldstrook, echte waarnemingen); zet zeven terug zodat de planeet in de lijst staat. */
  const kiesNaam = useCallback((naam: string) => {
    const p = ps?.find(x => x.naam === naam)
    if (!p) return
    setZoek(''); setZeef('alle'); setMethode('alle')
    kies(p)
  }, [ps, kies])

  /* Eerste zoekopdracht één keer tellen, niet elke toetsaanslag. */
  const geteld = useRef(false)
  useEffect(() => {
    if (zoek.length >= 3 && !geteld.current) { geteld.current = true; telGebeurtenis('exo-zoek', zoek) }
  }, [zoek])

  const zichtbaar = gefilterd.slice(pagina * PER_PAGINA, (pagina + 1) * PER_PAGINA)
  const paginas = Math.ceil(gefilterd.length / PER_PAGINA)

  return (
    <div className={`pl ${archivo.variable}`}>
      <a href="#pl-main" className="skip-link">Ga naar hoofdinhoud</a>
      <PlateHead total={sv.totaal} edition={editionLabel()} current="leren" totalLabel="planeten" />

      <main id="pl-main" tabIndex={-1} className="pl-stack">
        {/* ── Kop ── */}
        <section className="pl-wrap" aria-labelledby="ex-kop">
          <Link href="/leren/" className="pl-crumb">
            <span className="pl-crumb__arrow" aria-hidden="true"><Ico.arrow size={12} /></span>
            Leren
          </Link>
          <div className="pl-band">
            <div className="pl-band__t">
              <h1 id="ex-kop" className="pl-h1">Exoplaneten</h1>
            </div>
            <p className="pl-label">Bijgewerkt <span className="pl-num">{datumTekst(sv.bijgewerkt)}</span> · NASA Exoplanet Archive</p>
          </div>
          <div className="ex-intro">
            <p className="pl-body ex-intro__lede">
              Rond andere sterren zijn <b className="pl-num">{sv.totaal.toLocaleString('nl-NL')}</b> planeten
              bevestigd. Geen enkele daarvan zie je met een telescoop als een bolletje: bijna allemaal zijn ze
              gevonden doordat hun ster zich net iets anders gedraagt. Zoek ze hieronder op, vergelijk ze met de
              aarde, en ontdek welke van hun sterren je vanuit je eigen tuin kunt zien.
            </p>
            <dl className="ex-feiten">
              <div><dt className="pl-label">Ontdekt in {sv.nieuwJaar}</dt><dd className="pl-num">{sv.nieuwAantal.toLocaleString('nl-NL')}</dd></div>
              <div><dt className="pl-label">Dichtstbij</dt><dd><span className="ex-feiten__naam">{sv.dichtst.naam}</span> <span className="pl-num ex-feiten__klein">{sv.dichtst.afstand}</span></dd></div>
              <div><dt className="pl-label">Klein en in de bewoonbare zone</dt><dd className="pl-num">{sv.aardachtig}</dd></div>
              <div><dt className="pl-label">Ster met het blote oog te zien</dt><dd className="pl-num">{sv.bloteOog}</dd></div>
            </dl>
          </div>
        </section>

        {/* ── Beroemde planeten ── */}
        <section className="pl-wrap" aria-labelledby="ex-beroemd-kop">
          <div className="pl-band pl-band--klein">
            <h2 id="ex-beroemd-kop" className="pl-h3">Zes bekende werelden</h2>
            <p className="pl-label">Beelden: NASA</p>
          </div>
          <Beroemd onKies={kiesNaam} />
          <p className="pl-body-s ex-beroemd__noot">
            Bijna alle beelden van exoplaneten zijn illustraties: tekeningen van kunstenaars op basis van
            de metingen. Alleen bij HR 8799 zie je een echte foto. Tik op een planeet om haar in de zoeker te openen.
          </p>
        </section>

        {/* ── Zoeker ── */}
        <section className="pl-wrap" aria-labelledby="ex-zoek-kop">
          <div className="pl-band pl-band--klein">
            <h2 id="ex-zoek-kop" className="pl-h2">Zoek een planeet</h2>
            <p className="pl-label">{ps ? <><span className="pl-num">{gefilterd.length.toLocaleString('nl-NL')}</span> gevonden</> : 'Laden'}</p>
          </div>

          <div className="ex-bedien">
            <label className="ex-bedien__zoek">
              <span className="pl-label">Naam van planeet of ster</span>
              <input className="pl-field-in" type="search" value={zoek} onChange={e => setZoek(e.target.value)}
                placeholder="Bijvoorbeeld TRAPPIST, 51 Peg of Kepler-22" autoComplete="off" spellCheck={false} />
            </label>
            <div className="ex-bedien__groep">
              <span className="pl-label" id="ex-zeef-l">Laat zien</span>
              <div className="ex-chips" role="group" aria-labelledby="ex-zeef-l">
                {ZEVEN.map(z => (
                  <button key={z.k} type="button" className="ex-chip" aria-pressed={zeef === z.k} onClick={() => { setZeef(z.k); telGebeurtenis('exo-zeef', z.k) }}>{z.label}</button>
                ))}
              </div>
            </div>
            <div className="ex-bedien__groep">
              <span className="pl-label" id="ex-methode-l">Gevonden met</span>
              <div className="ex-chips" role="group" aria-labelledby="ex-methode-l">
                <button type="button" className="ex-chip" aria-pressed={methode === 'alle'} onClick={() => setMethode('alle')}>Elke methode</button>
                {METHODE_GROEP.map(m => (
                  <button key={m.k} type="button" className="ex-chip" aria-pressed={methode === m.k} onClick={() => setMethode(m.k)}><Merk m={m.k} /> {m.naam}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="ex-werk">
            <div className="ex-werk__links">
              {fout ? (
                <p className="pl-body ex-fout">De planetenlijst kon niet geladen worden. Ververs de pagina om het opnieuw te proberen.</p>
              ) : ps ? (
                <Grafiek alle={ps} gefilterd={gefilterd} gekozen={gekozen} onKies={p => kies(p)} />
              ) : (
                <div className="ex-skelet" aria-hidden="true" />
              )}
              <p className="pl-body-s ex-werk__uitleg">
                Elke stip is een planeet. Naar rechts duurt een jaar langer, naar boven is de planeet groter.
                Linksboven zitten de &lsquo;hete Jupiters&rsquo;: reuzen die in een paar dagen om hun ster
                razen. De planeten van ons eigen zonnestelsel staan er als open rondjes tussen.
                Tik op een stip om de planeet te bekijken.
              </p>
            </div>
            <div className="ex-werk__rechts" ref={kaartRef}>
              {gekozen ? <Planeetkaart p={gekozen} /> : <div className="ex-skelet ex-skelet--kaart" aria-hidden="true" />}
            </div>
          </div>

          {/* ── Resultatenlijst ── */}
          {ps && (
            <div className="ex-lijst">
              <div className="ex-lijst__kop">
                <label className="ex-lijst__sorteer">
                  <span className="pl-label">Sorteer</span>
                  <select className="pl-field-in" value={volgorde} onChange={e => setVolgorde(e.target.value as Volgorde)}>
                    {VOLGORDES.map(v => <option key={v.k} value={v.k}>{v.label}</option>)}
                  </select>
                </label>
              </div>
              {gefilterd.length === 0 ? (
                <p className="pl-body ex-leeg">
                  Niets gevonden. Kijk of de naam goed gespeld is (sterren heten vaak naar een catalogus, zoals
                  HD 209458 of Kepler-452), of zet &lsquo;Laat zien&rsquo; terug op Alle.
                </p>
              ) : (
                <table className="ex-tabel">
                  <thead>
                    <tr>
                      <th scope="col">Planeet</th>
                      <th scope="col" className="ex-weg">Soort</th>
                      <th scope="col" className="ex-r">Jaar duurt</th>
                      <th scope="col" className="ex-r">Afstand</th>
                      <th scope="col" className="ex-r ex-weg">Ontdekt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {zichtbaar.map(p => (
                      <tr key={p.naam} data-gekozen={gekozen?.naam === p.naam ? '1' : '0'}>
                        <th scope="row">
                          <button type="button" className="ex-link" onClick={() => kies(p)} aria-current={gekozen?.naam === p.naam ? 'true' : undefined}>
                            <span className="ex-tabel__merk" title={p.methode}><Merk m={methodeSleutel(p.methode)} /></span>
                            {p.naam}
                          </button>
                        </th>
                        <td className="ex-weg">{soort(p)}</td>
                        <td className="ex-r">{periodeTekst(p.periode)}</td>
                        <td className="ex-r">{lichtjaarTekst(p.parsec)}</td>
                        <td className="ex-r pl-num ex-weg">{p.jaar ?? '–'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {paginas > 1 && (
                <nav className="ex-pagina" aria-label="Pagina's">
                  <button type="button" className="pl-btn" disabled={pagina === 0} onClick={() => setPagina(p => p - 1)}>Vorige</button>
                  <span className="pl-num ex-pagina__n">{pagina + 1} / {paginas}</span>
                  <button type="button" className="pl-btn" disabled={pagina >= paginas - 1} onClick={() => setPagina(p => p + 1)}>Volgende</button>
                </nav>
              )}
            </div>
          )}
        </section>

        {/* ── Zelf zien ── */}
        <section className="pl-wrap" aria-labelledby="ex-zelf-kop">
          <div className="pl-band pl-band--klein">
            <h2 id="ex-zelf-kop" className="pl-h2">Sterren met planeten die je zelf kunt zien</h2>
          </div>
          <p className="pl-body ex-sectie-lede">
            De planeten zelf zie je nooit, maar hun ster soms wel. Aldebaran, het rode oog van de Stier,
            heeft waarschijnlijk een reuzenplaneet (al twijfelen sommige onderzoekers nog). Kies hieronder een ster en zoek hem op een heldere
            avond op: dan weet je dat daar een andere wereld omheen draait.
          </p>
          {ps ? <ZelfZienLijst ps={ps} onKies={p => kies(p)} /> : <div className="ex-skelet ex-skelet--laag" aria-hidden="true" />}
        </section>

        {/* ── Methodes ── */}
        <section className="pl-wrap" aria-labelledby="ex-hoe-kop">
          <div className="pl-band pl-band--klein">
            <h2 id="ex-hoe-kop" className="pl-h2">Hoe vind je een planeet die je niet kunt zien?</h2>
          </div>
          <p className="pl-body ex-sectie-lede">
            Een planeet is miljoenen tot miljarden keren zwakker dan haar ster en staat er vlak naast.
            Daarom kijken sterrenkundigen niet naar de planeet, maar naar wat ze met haar ster doet. Twee
            trucs leveren samen bijna alle planeten op. Probeer ze zelf.
          </p>
          <div className="ex-figuren">
            <Overgang />
            <Wiebel />
          </div>
          <div className="pl-band pl-band--klein ex-echt__band">
            <h3 className="pl-h3">Wat telescopen echt zien</h3>
          </div>
          <EchtGezien onKies={kiesNaam} />
          <ul className="ex-methodes">
            {METHODE_GROEP.map(m => (
              <li key={m.k}>
                <span className="ex-methodes__kop"><Merk m={m.k} /> {m.naam}</span>
                <span className="pl-num ex-methodes__n">{sv.methodes[m.k].toLocaleString('nl-NL')}</span>
                <span className="pl-body-s">{m.kort}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Tijdlijn ── */}
        <section className="pl-wrap" aria-labelledby="ex-tijd-kop">
          <div className="pl-band pl-band--klein">
            <h2 id="ex-tijd-kop" className="pl-h2">Dertig jaar planeten zoeken</h2>
          </div>
          <p className="pl-body ex-sectie-lede">
            In 1995 vonden Michel Mayor en Didier Queloz met de wiebelmethode de eerste planeet bij een
            gewone ster, 51 Pegasi b. Ze kregen er in 2019 de Nobelprijs voor. Sinds de ruimtetelescopen
            Kepler en TESS met de overgangsmethode werken, komen er elk jaar honderden bij.
          </p>
          <Tijdlijn jaren={sv.jaren} />
        </section>

        {/* ── Verder ── */}
        <section className="pl-wrap" aria-labelledby="ex-verder-kop">
          <div className="pl-band pl-band--klein">
            <h2 id="ex-verder-kop" className="pl-h3">Verder leren</h2>
          </div>
          <ul className="ex-verder">
            <li><Link href="/spellen/zandbak/" className="pl-read">Bouw zelf een zonnestelsel in de ruimtezandbak <span className="pl-read__rule" aria-hidden="true" /></Link></li>
            <li><Link href="/leren/" className="pl-read">Alle leertools <span className="pl-read__rule" aria-hidden="true" /></Link></li>
            <li><Link href="/sterrenkijken/" className="pl-read">Is het vannacht helder genoeg om te kijken? <span className="pl-read__rule" aria-hidden="true" /></Link></li>
          </ul>
          <p className="pl-body-s ex-bron">
            Bron: NASA Exoplanet Archive (tabel &lsquo;Planetary Systems Composite Parameters&rsquo;), elke
            maandag opnieuw opgehaald. De bewoonbare zone, de temperatuur, de zwaartekracht en de
            zichtbaarheid vanuit Nederland zijn door NightGazer uit die gegevens berekend en zijn schattingen.
          </p>
        </section>
      </main>

      <SiteFooter cols={FOOTER_COLS} note="Data: NASA Exoplanet Archive" />
    </div>
  )
}
