'use client'

/* ══════════════════════════════════════════════════════════════════════════
   Vannacht — de landingsplek van de melding "vanavond helder".

   Wie op de melding tikt, staat meestal buiten of op het punt om te gaan.
   Dus eerst het antwoord (kans, het beste moment, de maan), dan direct wat
   je kunt zoeken. Geen weekoverzicht, geen kaart van donkere plekken: dat
   staat op /sterrenkijken, één tik verder.

   De plek komt uit de link van de melding (?lat=&lon=&plaats=), anders uit
   de browser (zelfde sleutel als /sterrenkijken), anders Amsterdam.
   ══════════════════════════════════════════════════════════════════════════ */

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { SiteFooter } from '../components/SiteFooter'
import { archivo, FOOTER_COLS, PlateHead, editionLabel } from '@/app/_plate/shared'
import { Ico } from '@/app/_plate/Instruments'
import { type Location, hemelVoorMaand } from '@/lib/sky-data'
import { nacht, huidigeAvond, hhmm, kopzin, oordeel, moonName, moonWaxing } from '@/lib/hemelweer'
import { useHemelweer } from '@/lib/useHemelweer'
import { BronnenBlok, NuBlok, toon } from '../sterrenkijken/Hemelweer'
import ObjectVanDeNacht from '../sterrenkijken/ObjectVanDeNacht'
import IssOverkomsten from '../sterrenkijken/IssOverkomsten'
import { telGebeurtenis } from '@/lib/tel'

const LOC_KEY = 'nightgazer_stargazing_loc'
const STANDAARD: Location = { lat: 52.3676, lon: 4.9041, name: 'Amsterdam' }

function leesPlek(): { plek: Location; van: string | null } {
  const q = new URLSearchParams(window.location.search)
  const van = q.get('van')
  const lat = Number(q.get('lat')), lon = Number(q.get('lon'))
  if (q.has('lat') && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
    return { plek: { lat, lon, name: (q.get('plaats') || '').slice(0, 40) || 'jouw plek' }, van }
  }
  try {
    const l = JSON.parse(localStorage.getItem(LOC_KEY) || 'null')
    if (typeof l?.lat === 'number' && typeof l?.lon === 'number') return { plek: l, van }
  } catch { /* geen opgeslagen plek */ }
  return { plek: STANDAARD, van }
}

const maandSleutel = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

export default function Vannacht() {
  const [plek, setPlek] = useState<Location | null>(null)
  const [van, setVan] = useState<string | null>(null)
  const [nu, setNu] = useState(() => new Date())

  useEffect(() => {
    const r = leesPlek()
    setPlek(r.plek); setVan(r.van)
    if (r.van) telGebeurtenis('vannacht-via', r.van)
    const t = setInterval(() => setNu(new Date()), 60000)
    return () => clearInterval(t)
  }, [])

  const hw = useHemelweer(plek?.lat ?? NaN, plek?.lon ?? NaN, 2)
  useEffect(() => { if (hw.bijgewerkt) setNu(new Date()) }, [hw.bijgewerkt])

  const n = useMemo(
    () => plek && hw.uren.length ? nacht(hw.uren, plek.lat, plek.lon, huidigeAvond(nu), nu) : null,
    [hw.uren, plek, nu],
  )
  /* Pas na het laden: de statische HTML weet niet op welke dag hij gelezen wordt. */
  const doelen = useMemo(() => plek ? hemelVoorMaand(maandSleutel(nu)).slice(0, 6) : [], [nu, plek])
  const plaats = plek?.name ?? '…'
  const maan = n ? Math.round(n.verlicht * 100) : null
  const midden = n ? new Date(n.avond.getFullYear(), n.avond.getMonth(), n.avond.getDate() + 1) : null
  const vandaag = plek ? nu.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }) : ''

  return (
    <div className={`pl ${archivo.variable}`}>
      <a href="#pl-main" className="skip-link">Ga naar hoofdinhoud</a>
      <PlateHead total={doelen.length} edition={editionLabel()} current="sterrenkijken" totalLabel="doelen vanavond" />

      <main id="pl-main" tabIndex={-1} className="pl-stack">
        <section className="pl-wrap" aria-labelledby="vn-kop">
          <div className="pl-vn">
            <div className="pl-vn__antwoord">
              <p className="pl-label">
                {van === 'melding' || van === 'proef' ? 'Je seintje · ' : ''}Vanavond · {plaats}{vandaag ? ` · ${vandaag}` : ''}
              </p>
              <h1 id="vn-kop" className="pl-vn__kop">
                {n ? kopzin(n) : hw.status === 'failed' ? 'Het weer kwam niet binnen' : 'Even kijken naar de lucht…'}
              </h1>

              {hw.status === 'failed' && (
                <p className="pl-fail">
                  Geen weerdata voor {plaats}. Kijk zelf even omhoog, of probeer het zo opnieuw.
                </p>
              )}

              {n ? (
                <>
                  <dl className="pl-vn__cijfers">
                    <div>
                      <dt className="pl-label">Kans helder</dt>
                      <dd className="pl-num pl-live" style={{ color: toon(n.kans) }}>{n.kans}%</dd>
                    </div>
                    <div>
                      <dt className="pl-label">Beste moment</dt>
                      <dd className="pl-num pl-live">{n.venster ? `${hhmm(n.venster.van)}–${hhmm(n.venster.tot)}` : '—'}</dd>
                    </div>
                    <div>
                      <dt className="pl-label">Donker vanaf</dt>
                      <dd className="pl-num">{n.grenzen.donkerVan ? hhmm(n.grenzen.donkerVan) : '—'}</dd>
                    </div>
                    <div>
                      <dt className="pl-label">Maan</dt>
                      <dd className="pl-num">{maan}%<small>{midden ? moonName(n.verlicht, moonWaxing(midden)).toLowerCase() : ''}</small></dd>
                    </div>
                  </dl>
                  <p className="pl-vn__zin">
                    Kijkscore <strong style={{ color: toon(n.score) }}>{oordeel(n.score).toLowerCase()}</strong>
                    {n.verlicht > 0.7
                      ? '. De maan is fel: mooi voor de maan zelf, de planeten en heldere sterren. Zwakke nevels laat je vanavond liggen.'
                      : n.verlicht < 0.25
                        ? '. Bijna geen maan: een goede avond voor de Melkweg en zwakke sterrenhopen, op een donkere plek.'
                        : '. Ga na het donker worden naar buiten en geef je ogen een kwartier om te wennen.'}
                    {(van === 'melding') && n.kans < 40 && ' Let op: sinds je melding is de verwachting slechter geworden.'}
                  </p>
                </>
              ) : hw.status !== 'failed' && (
                <div className="pl-vn__cijfers" aria-hidden="true">
                  {[0, 1, 2, 3].map(i => <div key={i}><span className="pl-skel" style={{ display: 'block', height: 52 }} /></div>)}
                </div>
              )}
            </div>

            <div className="pl-vn__bronnen">
              {n ? (
                <>
                  <BronnenBlok n={n} bronnen={hw.bronnen} nu={nu} />
                  {hw.meting && <NuBlok meting={hw.meting} n={n} nu={nu} />}
                  <Link href="/sterrenkijken/" className="pl-read">
                    <span>Alle uren en zeven nachten</span>
                    <span className="pl-read__rule" aria-hidden="true" />
                    <Ico.arrow />
                  </Link>
                </>
              ) : <span className="pl-skel" style={{ display: 'block', height: 180 }} />}
            </div>
          </div>
        </section>

        {plek && (
          <section className="pl-wrap pl-gap-lg" aria-labelledby="vn-zoek">
            <div className="pl-band">
              <div className="pl-band__t">
                <h2 id="vn-zoek" className="pl-h2">Zoek dit vanavond op</h2>
                <span className="pl-label">met zoekkaart</span>
              </div>
              <p className="pl-label">{plaats}</p>
            </div>
            <ObjectVanDeNacht lat={plek.lat} lon={plek.lon} plaats={plaats} maanVerlicht={maan ?? 50} nacht={nu} />
          </section>
        )}

        {doelen.length > 0 && (
          <section className="pl-wrap pl-gap-lg" aria-labelledby="vn-ook">
            <div className="pl-band">
              <div className="pl-band__t">
                <h2 id="vn-ook" className="pl-h2">Ook aan de hemel</h2>
                <span className="pl-label">{nu.toLocaleDateString('nl-NL', { month: 'long' })}</span>
              </div>
            </div>
            <div className="pl-targets">
              {doelen.map(o => (
                <article key={o.obj} className="pl-target pl-lift">
                  <span className="pl-target__t">{o.obj}</span>
                  <span className="pl-meta">
                    <span>{o.where}</span>
                    {o.mag && <><span className="pl-meta__tick" aria-hidden="true" /><span className="pl-num">mag {o.mag}</span></>}
                  </span>
                  <p className="pl-body-s">{o.tip}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {plek && (
          <section className="pl-wrap pl-gap-lg" aria-labelledby="vn-iss">
            <div className="pl-band">
              <div className="pl-band__t">
                <h2 id="vn-iss" className="pl-h2">Vliegt het ISS over?</h2>
                <span className="pl-label">zichtbaar met het blote oog</span>
              </div>
              <p className="pl-label">{plaats}</p>
            </div>
            <IssOverkomsten lat={plek.lat} lon={plek.lon} plaats={plaats} />
          </section>
        )}

        <div className="pl-wrap">
          <div className="pl-plate pl-steun">
            <div className="pl-steun__t">
              <h2 className="pl-h3">Elke heldere avond een seintje</h2>
              <p className="pl-body-s">
                Een uur voor zonsondergang, alleen als de kans op een heldere hemel boven je drempel ligt.
                Geen dagelijkse ruis.
              </p>
            </div>
            <Link href="/sterrenkijken/#pl-meld" className="pl-btn pl-btn--act">Meldingen instellen</Link>
          </div>
        </div>
      </main>

      <SiteFooter cols={FOOTER_COLS} note="Weer: KNMI Harmonie en DWD ICON via Open-Meteo, MET Norway, metingen Buienradar" />
    </div>
  )
}
