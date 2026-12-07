'use client'

/* ══════════════════════════════════════════════════════════════════════════
   /leren/asteroiden/ — de asteroïdentracker.

   Data: public/data/asteroiden.json, dagelijks ververst door
   .github/workflows/update-asteroiden.yml uit de gratis API's van NASA/JPL
   (CNEOS Close Approach Data, Small-Body Database, Sentry, Fireball).
   Posities op andere datums rekent lib/banen.ts in de browser uit.

   Klassen beginnen met .as- en staan in asteroiden.css (geen nieuwe .pl-*).
   ══════════════════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { SiteFooter } from '../../components/SiteFooter'
import { archivo, FOOTER_COLS, PlateHead, editionLabel } from '@/app/_plate/shared'
import { telGebeurtenis } from '@/lib/tel'
import type { Dataset, Nadering } from './types'
import Naderingskaart, { VENSTERS, inVenster, type Venster } from './Naderingskaart'
import Baankaart from './Baankaart'
import Paspoort from './Paspoort'
import Risico from './Risico'
import Vuurbollen from './Vuurbollen'
import Rekenlab from './Rekenlab'
import { datumKort, datumLang, grootte, grootteTekst, ldTekst, maanafstand, naamKort, tijdKort } from './opmaak'
import { BEELD } from './beelden'
import Foto from './Foto'
import './asteroiden.css'

function Aftellen({ tot }: { tot: string }) {
  const [nu, setNu] = useState(() => Date.now())
  useEffect(() => { const id = setInterval(() => setNu(Date.now()), 1000); return () => clearInterval(id) }, [])
  const s = Math.max(0, Math.floor((Date.parse(tot) - nu) / 1000))
  const d = Math.floor(s / 86400), u = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  const p = (n: number) => String(n).padStart(2, '0')
  return <span className="pl-num pl-live">{d > 0 ? `${d}d ` : ''}{p(u)}:{p(m)}:{p(sec)}</span>
}

const WOORDEN: { term: string; uitleg: string }[] = [
  { term: 'Maanafstand (LD)', uitleg: 'De afstand van de aarde tot de maan: gemiddeld 384.400 km. Handig om scheervluchten voor te stellen. Alles onder 1 LD komt dichterbij dan de maan.' },
  { term: 'Astronomische eenheid (AE)', uitleg: 'De afstand van de aarde tot de zon: bijna 150 miljoen km, of zo’n 389 maanafstanden.' },
  { term: 'Absolute magnitude (H)', uitleg: 'Hoe helder een planetoïde zou zijn op een vaste afstand van de zon en de aarde. Een lager getal betekent een grotere rots. Uit H schatten sterrenkundigen de grootte, met een marge omdat de kleur van het oppervlak onbekend is.' },
  { term: 'Aardscheerder (NEO)', uitleg: 'Een planetoïde of komeet waarvan de baan binnen 1,3 AE van de zon komt. Er zijn er inmiddels meer dan 38.000 bekend.' },
  { term: 'PHA', uitleg: 'Potentially Hazardous Asteroid: groter dan zo’n 140 meter en met een baan die binnen 0,05 AE (7,5 miljoen km) van de aardbaan komt. Op de lijst staan betekent: goed in de gaten houden.' },
  { term: 'MOID', uitleg: 'De kleinste afstand tussen de baan van de planetoïde en die van de aarde. Ook als hij klein is, moeten beide wel tegelijk op dat punt zijn.' },
  { term: 'Apollo, Aten, Amor, Atira', uitleg: 'De vier families van aardscheerders, genoemd naar de eerste van elke soort. Ze verschillen in hoe hun baan ligt ten opzichte van die van de aarde.' },
  { term: 'Sentry', uitleg: 'Het automatische systeem van NASA dat voor elke nieuwe planetoïde honderd jaar vooruit rekent of een inslag uit te sluiten is.' },
]

export default function Asteroiden() {
  const [data, setData] = useState<Dataset | null>(null)
  const [fout, setFout] = useState(false)
  const [nu, setNu] = useState<Date | null>(null)
  const [venster, setVenster] = useState<Venster>('week')
  const [gekozen, setGekozen] = useState<string | null>(null)
  const pasRef = useRef<HTMLElement>(null)

  useEffect(() => {
    setNu(new Date())
    fetch('/data/asteroiden.json')
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .then((d: Dataset) => setData(d))
      .catch(() => setFout(true))
  }, [])

  const komend = useMemo(
    () => (data && nu ? data.naderingen.filter(n => Date.parse(n.tijd) >= nu.getTime()) : []),
    [data, nu],
  )
  const week = useMemo(() => (data && nu ? inVenster(data.naderingen, 'week', nu) : []), [data, nu])
  const dichtst = useMemo(() => [...week].sort((a, b) => a.au - b.au)[0] ?? null, [week])
  const volgende = komend[0] ?? null
  const grootsteMaand = useMemo(() => {
    if (!data || !nu) return null
    let best: { n: Nadering; m: number } | null = null
    for (const n of inVenster(data.naderingen, 'maand', nu)) {
      const g = grootte(n, data.objecten[n.des])
      const m = g ? Math.sqrt(g.min * g.max) : 0
      if (!best || m > best.m) best = { n, m }
    }
    return best?.n ?? null
  }, [data, nu])

  // Standaard: de dichtste scheervlucht van deze week, anders Apophis.
  useEffect(() => {
    if (!data || gekozen) return
    setGekozen(dichtst?.des ?? data.bekend[0]?.des ?? null)
  }, [data, dichtst, gekozen])

  const kies = useCallback((des: string, scroll = false) => {
    setGekozen(des)
    telGebeurtenis('asteroide', des)
    if (scroll && pasRef.current) {
      const r = pasRef.current.getBoundingClientRect()
      if (r.top < 0 || r.top > window.innerHeight * 0.6) {
        pasRef.current.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
      }
    }
  }, [])

  const obj = gekozen && data ? data.objecten[gekozen] : null
  const naderingVanGekozen = useMemo(() => {
    if (!data || !gekozen || !nu) return null
    const alle = [...data.naderingen, ...data.groot].filter(n => n.des === gekozen)
    // Liefst de eerstvolgende, anders de meest recente.
    const toekomst = alle.filter(n => Date.parse(n.tijd) >= nu.getTime() - 86_400_000).sort((a, b) => Date.parse(a.tijd) - Date.parse(b.tijd))
    return toekomst[0] ?? alle.sort((a, b) => Date.parse(b.tijd) - Date.parse(a.tijd))[0] ?? null
  }, [data, gekozen, nu])
  const uitleg = data?.bekend.find(b => b.des === gekozen)?.uitleg

  return (
    <div className={`pl ${archivo.variable}`}>
      <PlateHead total={data?.naderingen.length ?? 0} edition={editionLabel()} current="leren" totalLabel="naderingen" />

      <main id="pl-main" tabIndex={-1} className="pl-stack">
        {/* ── Kop ─────────────────────────────────────────────────────── */}
        <section className="pl-wrap as-intro" aria-labelledby="as-t">
          <div className="pl-band">
            <div className="pl-band__t">
              <h1 id="as-t" className="pl-h2">Asteroïdentracker</h1>
              <span className="pl-label">Aardscheerders, elke dag vers van NASA/JPL</span>
            </div>
            <Link href="/leren/" className="pl-btn">Alle leertools</Link>
          </div>
          <div className="as-kopraam">
          <p className="pl-hf__lede as-lede">
            Bijna elke dag schiet er een planetoïde tussen de aarde en de maan door. Meestal een rotsje zo groot als een bus,
            dat pas een paar dagen eerder is ontdekt. Hier zie je wie er deze weken langskomt, hoe groot ze zijn, hoe hun baan
            om de zon loopt, en waarom sterrenkundigen er rustig onder blijven.
          </p>
          <Foto b={BEELD.populatie} className="as-kopfoto" verhouding="16 / 9" />
          </div>

          <div className="as-instr" aria-label="Nu">
            <div className="as-instr__cel">
              <span className="pl-label">Volgende nadering</span>
              {volgende ? (
                <>
                  <Aftellen tot={volgende.tijd} />
                  <button type="button" className="as-instr__naam" onClick={() => kies(volgende.des, true)}>{naamKort(volgende.naam)}</button>
                  <span className="pl-body-s">{ldTekst(volgende.au)} maanafstanden · {datumKort(volgende.tijd)} {tijdKort(volgende.tijd)}</span>
                </>
              ) : <span className="pl-body-s">{fout ? 'Niet beschikbaar' : 'Laden…'}</span>}
            </div>
            <div className="as-instr__cel">
              <span className="pl-label">Dichtstbij deze week</span>
              {dichtst ? (
                <>
                  <span className="pl-num pl-live as-instr__groot">{ldTekst(dichtst.au)} <small>LD</small></span>
                  <button type="button" className="as-instr__naam" onClick={() => kies(dichtst.des, true)}>{naamKort(dichtst.naam)}</button>
                  <span className="pl-body-s">{maanafstand(dichtst.au) < 1 ? 'Dichterbij dan de maan' : 'Verder weg dan de maan'}</span>
                </>
              ) : <span className="pl-body-s">{data ? 'Niets binnen 20 LD' : fout ? 'Niet beschikbaar' : 'Laden…'}</span>}
            </div>
            <div className="as-instr__cel">
              <span className="pl-label">Langs in 7 dagen</span>
              <span className="pl-num pl-live as-instr__groot">{data ? week.length : '–'}</span>
              <span className="pl-body-s">binnen 20 maanafstanden, waarvan {week.filter(n => maanafstand(n.au) < 1).length} dichterbij dan de maan</span>
            </div>
            <div className="as-instr__cel">
              <span className="pl-label">Grootste deze maand</span>
              {grootsteMaand && data ? (
                <>
                  <span className="pl-num pl-live as-instr__groot">{grootteTekst(grootte(grootsteMaand, data.objecten[grootsteMaand.des]))}</span>
                  <button type="button" className="as-instr__naam" onClick={() => kies(grootsteMaand.des, true)}>{naamKort(grootsteMaand.naam)}</button>
                  <span className="pl-body-s">{datumKort(grootsteMaand.tijd)}, op {ldTekst(grootsteMaand.au)} LD</span>
                </>
              ) : <span className="pl-body-s">–</span>}
            </div>
          </div>
          {fout && (
            <p className="pl-body-s as-fout">De gegevens konden niet worden geladen. Probeer het later nog eens.</p>
          )}
        </section>

        {/* ── Maanafstandladder ───────────────────────────────────────── */}
        <section className="pl-wrap" aria-labelledby="as-ladder-t">
          <div className="pl-band">
            <div className="pl-band__t">
              <h2 id="as-ladder-t" className="pl-h2">Wie scheert er langs?</h2>
              <span className="pl-label">Binnen 20 maanafstanden</span>
            </div>
            <div className="pl-seg as-tabs" role="group" aria-label="Periode">
              {VENSTERS.map(v => (
                <button key={v.id} type="button" aria-pressed={venster === v.id} onClick={() => setVenster(v.id)}>
                  {v.label}
                </button>
              ))}
            </div>
          </div>
          {data && nu ? (
            <Naderingskaart naderingen={data.naderingen} objecten={data.objecten} venster={venster} nu={nu} gekozen={gekozen} kies={d => kies(d, true)} />
          ) : (
            <div className="as-leeg pl-plate"><span className="pl-label">{fout ? 'Geen gegevens' : 'Gegevens laden…'}</span></div>
          )}
        </section>

        {/* ── Paspoort + baankaart ────────────────────────────────────── */}
        <section className="pl-wrap as-detail" aria-labelledby="as-pas-t" ref={pasRef}>
          <div className="pl-band">
            <div className="pl-band__t">
              <h2 id="as-pas-t" className="pl-h2">Volg één rots</h2>
              <span className="pl-label">Kies een stip, een regel of een bekende naam</span>
            </div>
          </div>
          {data && (
            <div className="as-bekend" role="group" aria-label="Bekende planetoïden">
              <span className="pl-label">Bekende rotsen</span>
              {data.bekend.filter(b => data.objecten[b.des]).map(b => (
                <button key={b.des} type="button" className="as-chip" aria-pressed={gekozen === b.des} onClick={() => kies(b.des)}>
                  {naamKort(data.objecten[b.des].naam)}
                </button>
              ))}
            </div>
          )}
          {obj && nu ? (
            <div className="as-detail__rooster">
              <Baankaart baan={obj.baan} naam={naamKort(obj.naam)} nadering={naderingVanGekozen?.tijd ?? null} nu={nu} />
              <Paspoort o={obj} n={naderingVanGekozen} uitleg={uitleg} />
            </div>
          ) : (
            <div className="as-leeg pl-plate"><span className="pl-label">{fout ? 'Geen gegevens' : 'Laden…'}</span></div>
          )}
        </section>


        {/* ── Hoe zien we ze? ─────────────────────────────────────────── */}
        <section className="pl-wrap" aria-labelledby="as-zien-t">
          <div className="pl-band">
            <div className="pl-band__t">
              <h2 id="as-zien-t" className="pl-h2">Hoe zien we ze?</h2>
              <span className="pl-label">Sonde, radar of een stipje</span>
            </div>
          </div>
          <p className="pl-body as-sectie-lede">
            Bijna alle planetoïden uit de tracker hebben nog nooit iemand een foto opgeleverd. Telescopen zien ze als een
            bewegend stipje tussen de sterren. Komt er een dichtbij, dan kan een radarschotel er echo&apos;s van opvangen. Alleen de
            rotsen waar een sonde naartoe vloog, kennen we echt van dichtbij.
          </p>
          <div className="as-galerij">
            <Foto b={BEELD.eros} verhouding="4 / 3" />
            <Foto b={BEELD.idaMathilde} verhouding="4 / 3" />
            <Foto b={BEELD.apophis} verhouding="4 / 3" />
            <Foto b={BEELD.bennu} verhouding="4 / 3" />
          </div>
        </section>

        {/* ── Grote bezoekers ─────────────────────────────────────────── */}
        {data && data.groot.length > 0 && (
          <section className="pl-wrap" aria-labelledby="as-groot-t">
            <div className="pl-band">
              <div className="pl-band__t">
                <h2 id="as-groot-t" className="pl-h2">De grote bezoekers</h2>
                <span className="pl-label">Vanaf ~140 m, binnen 8 maanafstanden, de komende tien jaar</span>
              </div>
            </div>
            <p className="pl-body as-sectie-lede">
              Rotsen van deze maat kennen sterrenkundigen vaak al jaren, dus hun bezoek staat tot op de minuut in de agenda.
              Het hoogtepunt: op vrijdag 13 april 2029 scheert Apophis zo dicht langs dat je hem vanuit Nederland met het blote oog kunt zien.
            </p>
            <table className="as-tabel">
              <caption className="pl-label">In volgorde van datum</caption>
              <thead>
                <tr>
                  <th scope="col" className="pl-label">Datum</th>
                  <th scope="col" className="pl-label">Planetoïde</th>
                  <th scope="col" className="pl-label as-r">Afstand</th>
                  <th scope="col" className="pl-label as-r as-opt">Grootte</th>
                </tr>
              </thead>
              <tbody>
                {data.groot.slice(0, 16).map(n => (
                  <tr key={n.des + n.tijd} data-gekozen={gekozen === n.des ? '1' : undefined} onClick={() => kies(n.des, true)}>
                    <td className="pl-num as-tabel__t">{new Date(n.tijd).toLocaleDateString('nl-NL', { timeZone: 'Europe/Amsterdam', day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td>
                      <button type="button" className="as-tabel__naam" aria-pressed={gekozen === n.des} onClick={e => { e.stopPropagation(); kies(n.des, true) }}>
                        {naamKort(n.naam)}
                      </button>
                    </td>
                    <td className="pl-num as-r">{ldTekst(n.au)} <span className="as-dim">LD</span></td>
                    <td className="pl-num as-r as-opt">{grootteTekst(grootte(n, data.objecten[n.des]))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* ── Inslagrisico ────────────────────────────────────────────── */}
        {data && data.sentry.length > 0 && (
          <section className="pl-wrap" aria-labelledby="as-risico-t">
            <div className="pl-band">
              <div className="pl-band__t">
                <h2 id="as-risico-t" className="pl-h2">Moeten we ons zorgen maken?</h2>
                <span className="pl-label">De risicolijst van NASA</span>
              </div>
            </div>
            <p className="pl-body as-sectie-lede">
              Nee. Voor elke nieuwe planetoïde rekent NASA honderd jaar vooruit. Kan een inslag nog niet helemaal worden
              uitgesloten, dan komt hij op de Sentry-lijst. Dat zegt meer over hoe weinig metingen er nog zijn dan over gevaar:
              met elke nieuwe waarneming vallen de meeste kansen terug naar nul.
            </p>
            <Risico lijst={data.sentry} />
            <div className="as-verdediging">
              <Foto b={BEELD.dart} verhouding="16 / 9" />
              <div>
                <span className="pl-label">En als er toch één komt?</span>
                <h3 className="pl-h3 as-verdediging__t">Dan duwen we hem opzij</h3>
                <p className="pl-body">
                  In 2022 vloog NASA’s DART-sonde met 22.000 km per uur tegen Dimorphos, een maantje van 160 meter rond
                  planetoïde Didymos. Daarna deed Dimorphos 33 minuten korter over een rondje. Het bewijs dat een flinke tik,
                  jaren van tevoren, genoeg is om een rots langs de aarde te laten gaan. Daarom is vroeg ontdekken het belangrijkste.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ── Vuurbollen ──────────────────────────────────────────────── */}
        {data && data.vuurbollen.length > 0 && (
          <section className="pl-wrap" aria-labelledby="as-vb-t">
            <div className="pl-band">
              <div className="pl-band__t">
                <h2 id="as-vb-t" className="pl-h2">Ze komen wél binnen: vuurbollen</h2>
                <span className="pl-label">De laatste {data.vuurbollen.length} gemeten inslagen in de dampkring</span>
              </div>
            </div>
            <Vuurbollen lijst={data.vuurbollen} foto={<Foto b={BEELD.beringzee} verhouding="4 / 3" />} />
          </section>
        )}

        {/* ── Rekenlab ────────────────────────────────────────────────── */}
        <section className="pl-wrap" aria-labelledby="as-lab-t">
          <div className="pl-band">
            <div className="pl-band__t">
              <h2 id="as-lab-t" className="pl-h2">Rekenlab: wat als hij inslaat?</h2>
              <span className="pl-label">Grootte, snelheid en soort steen</span>
            </div>
          </div>
          <div className="as-kopraam as-kopraam--lab">
          <p className="pl-body as-sectie-lede">
            Een planetoïde is gevaarlijk door zijn snelheid, niet door zijn gewicht. Een steen van tien meter heeft bij 19 km/s meer
            energie dan een kernbom. Schuif en kijk hoe snel de getallen oplopen. Begin bijvoorbeeld bij 50 meter ijzer:
            zo ontstond Meteor Crater.
          </p>
          <Foto b={BEELD.krater} verhouding="16 / 10" />
          </div>
          <Rekenlab />
        </section>

        {/* ── Woordenlijst ────────────────────────────────────────────── */}
        <section className="pl-wrap" aria-labelledby="as-w-t">
          <div className="pl-band">
            <div className="pl-band__t">
              <h2 id="as-w-t" className="pl-h2">Zo lees je de tracker</h2>
              <span className="pl-label">Acht begrippen</span>
            </div>
          </div>
          <dl className="as-woorden">
            {WOORDEN.map(w => (
              <div key={w.term} className="as-woord">
                <dt className="pl-h3">{w.term}</dt>
                <dd className="pl-body-s">{w.uitleg}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="pl-wrap">
          <p className="pl-body-s as-bron">
            Bron: {data?.bron ?? 'NASA/JPL'}. Bijgewerkt {data ? `${datumLang(data.bijgewerkt)} om ${tijdKort(data.bijgewerkt)}` : '…'}.
            Banen en posities op andere datums rekent je browser uit met de wetten van Kepler; voor scheervluchten van jaren
            vooruit gebruikt JPL preciezere berekeningen. Meer leren?{' '}
            <Link href="/leren/" className="pl-voorw__a">Bekijk alle leertools</Link>.
          </p>
        </section>
      </main>

      <SiteFooter cols={FOOTER_COLS} note="Data: NASA/JPL CNEOS en Small-Body Database" />
    </div>
  )
}
