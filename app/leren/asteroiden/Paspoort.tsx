'use client'

// Het paspoort van één planetoïde: wanneer, hoe dichtbij, hoe groot, en of je
// hem zelf kunt zien.

import { AE_KM, faseHoek, jd, periode, planeetPositie, positie, schijnbareMagnitude } from '@/lib/banen'
import type { Nadering, Object_ } from './types'
import { BEELD_VAN } from './beelden'
import Foto from './Foto'
import Schaal from './Schaal'
import {
  KLASSEN, datumLang, getal, grootte, grootteMidden, grootteTekst, kmTekst, ldTekst, naamKort, tijdKort, vergelijking, zichtbaarheid,
} from './opmaak'

export default function Paspoort({ o, n, uitleg }: { o: Object_; n: Nadering | null; uitleg?: string }) {
  const g = grootte(n ?? { h: o.h, diam: null }, o)
  const midden = grootteMidden(g)
  const klasse = o.klasse ? KLASSEN[o.klasse] : null
  const jaren = periode(o.baan.a) / 365.25

  // Helderheid op het moment van de nadering.
  let mag: number | null = null
  const H = n?.h ?? o.h
  // Alleen voor naderingen dichtbij in de tijd: verder vooruit wordt de
  // tweelichamenbaan te onnauwkeurig voor de hoek zon-planetoïde-aarde.
  const binnenkort = n ? Math.abs(Date.parse(n.tijd) - Date.now()) < 90 * 86_400_000 : false
  if (n && binnenkort && H !== null && H !== undefined) {
    const t = jd(new Date(n.tijd))
    const p = positie(o.baan, t)
    const a = planeetPositie('Aarde', t)
    const r = Math.hypot(p.x, p.y, p.z)
    mag = schijnbareMagnitude(H, r, n.au, faseHoek(p, a))
  }

  const onzekerKm = n?.auMin && n?.auMax ? ((n.auMax - n.auMin) / 2) * AE_KM : null
  const sbdb = `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${encodeURIComponent(o.des)}`

  return (
    <article className="as-pas pl-plate" aria-live="polite">
      <header className="as-pas__kop">
        <span className="pl-label">Paspoort</span>
        <h3 className="pl-h2 as-pas__naam">{naamKort(o.naam)}</h3>
        <span className="pl-num as-dim">{o.naam}</span>
      </header>

      {BEELD_VAN[o.des] && <Foto b={BEELD_VAN[o.des]} className="as-pas__foto" />}
      {uitleg && <p className="pl-body as-pas__uitleg">{uitleg}</p>}
      {g && <Schaal min={g.min} max={g.max} />}

      <dl className="as-pas__velden">
        {n && (
          <div className="as-veld as-veld--breed">
            <dt className="pl-label">Dichtst bij de aarde</dt>
            <dd>
              <span className="as-pas__groot pl-num">{ldTekst(n.au)} <small>maanafstanden</small></span>
              <span className="pl-body-s">
                {kmTekst(n.au)} op {datumLang(n.tijd)} om {tijdKort(n.tijd)}
                {onzekerKm !== null && onzekerKm > 50 && <> (± {getal(Math.round(onzekerKm / 10) * 10)} km)</>}
              </span>
            </dd>
          </div>
        )}
        <div className="as-veld">
          <dt className="pl-label">Grootte</dt>
          <dd>
            <span className="pl-num">{grootteTekst(g)}</span>
            <span className="pl-body-s">{g?.gemeten ? 'gemeten' : 'geschat uit de helderheid'}{midden && vergelijking(midden) ? `, ${vergelijking(midden)}` : ''}</span>
          </dd>
        </div>
        {n?.kms && (
          <div className="as-veld">
            <dt className="pl-label">Snelheid</dt>
            <dd>
              <span className="pl-num">{getal(n.kms, 1)} km/s</span>
              <span className="pl-body-s">{getal(Math.round(n.kms * 3600 / 100) * 100)} km per uur ten opzichte van de aarde</span>
            </dd>
          </div>
        )}
        {mag !== null && (
          <div className="as-veld">
            <dt className="pl-label">Helderheid bij nadering</dt>
            <dd>
              <span className="pl-num">mag {getal(mag, 1)}</span>
              <span className="pl-body-s">Te zien {zichtbaarheid(mag)}. Een schatting; de echte helderheid hangt af van de vorm en het oppervlak.</span>
            </dd>
          </div>
        )}
        <div className="as-veld">
          <dt className="pl-label">Baan</dt>
          <dd>
            <span className="pl-num">{getal(jaren, jaren < 10 ? 2 : 0)} jaar per rondje</span>
            <span className="pl-body-s">
              {klasse ? <><strong>{klasse.naam}-familie.</strong> {klasse.uitleg}</> : 'Familie onbekend.'}
              {' '}Hij helt {getal(o.baan.i, 1)}° ten opzichte van de aardbaan.
            </span>
          </dd>
        </div>
        <div className="as-veld">
          <dt className="pl-label">Gevaarlijk?</dt>
          <dd>
            <span className="pl-num">{o.pha ? 'Op de PHA-lijst' : 'Nee'}</span>
            <span className="pl-body-s">
              {o.pha
                ? 'Groter dan zo’n 140 meter en zijn baan komt binnen 7,5 miljoen km van die van de aarde. Dat is een reden om hem te volgen, niet om je zorgen te maken.'
                : 'Te klein of zijn baan blijft ver genoeg van de aardbaan om op de lijst van potentieel gevaarlijke objecten te staan.'}
              {o.moid !== null && <> Kleinste afstand tussen beide banen: {ldTekst(o.moid)} maanafstanden.</>}
            </span>
          </dd>
        </div>
      </dl>

      <a className="as-pas__bron pl-body-s" href={sbdb} target="_blank" rel="noopener noreferrer">
        Alle meetgegevens in de Small-Body Database van NASA/JPL
      </a>
    </article>
  )
}
