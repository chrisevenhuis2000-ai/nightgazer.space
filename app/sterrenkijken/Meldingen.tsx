'use client'

/* ══════════════════════════════════════════════════════════════════════════
   Meldingen

   De service worker wordt pas geregistreerd als iemand meldingen áánzet.
   Een bezoeker die dit nooit gebruikt krijgt dus geen achtergrondproces dat
   hij niet gevraagd heeft.

   De ISS-overkomsten gaan als kant-en-klare wekkers mee naar de server. De
   baanberekening staat al in de browser en is daar nagemeten; hem ook in de
   worker bouwen zou betekenen dat dezelfde som op twee plekken kan afwijken.
   ══════════════════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  SEINEN, HELDER_DREMPELS, omgeving, serverSleutel, huidigAbonnement, abonneer, zegOp, stuurProef,
  type Sein, type Wekker,
} from '@/lib/push'
import { MeldingVoorbeeld } from './MeldingVoorbeeld'
import { telGebeurtenis } from '@/lib/tel'
import { haalTle, vindPassages, helderheid } from '@/lib/iss'
import { compass, KOMPAS_VOLUIT } from '@/lib/sky-chart'
import { Ico } from '@/app/_plate/Instruments'

const KEUZE_KEY = 'nightgazer_meldingen'
/* Wanneer de ISS-wekkers voor het laatst zijn bijgewerkt. Er gaan er vijf
   mee; zonder verversen houden de ISS-meldingen na een paar dagen op. */
const VERVERST_KEY = 'nightgazer_meldingen_ververst'
const VERVERS_NA = 12 * 3600 * 1000

type Staat = 'kijken' | 'kan-niet' | 'in-app' | 'ios-beginscherm' | 'niet-ingericht' | 'uit' | 'aan' | 'geweigerd'

export default function Meldingen({ lat, lon, plaats, kans, venster, zonOnder }: {
  lat: number; lon: number; plaats: string
  /** Voor het voorbeeld: de echte kans en het venster van vanavond, als die er zijn. */
  kans?: number | null; venster?: string | null; zonOnder?: string | null
}) {
  const [staat, setStaat] = useState<Staat>('kijken')
  const [sleutel, setSleutel] = useState<string | null>(null)
  const [gekozen, setGekozen] = useState<Sein[]>(['helder', 'noorderlicht', 'iss'])
  const [kpDrempel, setKpDrempel] = useState(6)
  const [helderDrempel, setHelderDrempel] = useState(60)
  const [proef, setProef] = useState<'' | 'bezig' | 'ok' | string>('')
  const [bezig, setBezig] = useState(false)
  const [fout, setFout] = useState<string | null>(null)
  const [gekopieerd, setGekopieerd] = useState(false)

  useEffect(() => {
    let leeft = true
    const ac = new AbortController()

    ;(async () => {
      try {
        const raw = localStorage.getItem(KEUZE_KEY)
        if (raw) {
          const k = JSON.parse(raw)
          if (Array.isArray(k?.seinen)) setGekozen(k.seinen)
          if (typeof k?.kpDrempel === 'number') setKpDrempel(k.kpDrempel)
          if (HELDER_DREMPELS.includes(k?.helderDrempel)) setHelderDrempel(k.helderDrempel)
        }
      } catch { /* voorkeuren niet beschikbaar */ }

      const omg = omgeving()
      if (omg !== 'ok') { if (leeft) setStaat(omg); return }

      const k = await serverSleutel(ac.signal)
      if (!leeft) return
      if (!k) { setStaat('niet-ingericht'); return }
      setSleutel(k)

      if (Notification.permission === 'denied') { setStaat('geweigerd'); return }
      const sub = await huidigAbonnement()
      if (!leeft) return
      setStaat(sub && Notification.permission === 'granted' ? 'aan' : 'uit')
    })()

    return () => { leeft = false; ac.abort() }
  }, [])

  /* Eén meting per bezoek van wat het blok liet zien: zo is te zien hoeveel
     bezoekers push niet eens konden aanzetten, en waarom. */
  useEffect(() => {
    if (staat !== 'kijken') telGebeurtenis('push-staat', staat)
  }, [staat])

  const bewaar = useCallback((seinen: Sein[], drempel: number, helder: number) => {
    try { localStorage.setItem(KEUZE_KEY, JSON.stringify({ seinen, kpDrempel: drempel, helderDrempel: helder })) }
    catch { /* niet erg */ }
  }, [])

  /** De ISS-overkomsten als wekkers: een kwartier van tevoren. */
  const maakWekkers = useCallback(async (): Promise<Wekker[]> => {
    if (!gekozen.includes('iss')) return []
    try {
      const tle = await haalTle()
      return vindPassages(tle, lat, lon, 5).map(p => {
        const h = helderheid(p.mag)
        return {
          t: p.start.getTime() - 15 * 60000,
          soort: 'iss' as const,
          titel: `ISS over ${plaats} om ${p.start.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}`,
          tekst: `Over een kwartier, ${Math.round(p.duurSec / 60)} minuten lang, ${h.woord}. `
            + `Komt op in ${KOMPAS_VOLUIT[compass(p.startAz)]}.`,
          url: '/sterrenkijken/',
        }
      })
    } catch {
      return []
    }
  }, [gekozen, lat, lon, plaats])

  const zetAan = useCallback(async () => {
    if (!sleutel) return
    setBezig(true); setFout(null)
    telGebeurtenis('push-klik', gekozen.join(','))
    try {
      const toestemming = await Notification.requestPermission()
      if (toestemming !== 'granted') {
        telGebeurtenis('push-geweigerd', toestemming)
        setStaat(toestemming === 'denied' ? 'geweigerd' : 'uit')
        return
      }
      const wekkers = await maakWekkers()
      await abonneer({ seinen: gekozen, lat, lon, plaats, kpDrempel, helderDrempel }, wekkers, sleutel)
      bewaar(gekozen, kpDrempel, helderDrempel)
      try { localStorage.setItem(VERVERST_KEY, String(Date.now())) } catch { /* niet erg */ }
      telGebeurtenis('push-aan', gekozen.join(','))
      setStaat('aan')
    } catch (e) {
      const melding = e instanceof Error ? e.message : 'aanmelden mislukt'
      telGebeurtenis('push-fout', melding.slice(0, 40))
      setFout(melding)
    } finally {
      setBezig(false)
    }
  }, [sleutel, gekozen, kpDrempel, helderDrempel, lat, lon, plaats, maakWekkers, bewaar])

  /* Bij een wijziging terwijl het aanstaat: meteen doorgeven, anders denkt
     de bezoeker dat hij iets heeft uitgezet wat nog gewoon binnenkomt. */
  const wijzig = useCallback(async (seinen: Sein[], drempel: number, helder: number = helderDrempel) => {
    setGekozen(seinen); setKpDrempel(drempel); setHelderDrempel(helder); bewaar(seinen, drempel, helder)
    if (staat !== 'aan' || !sleutel) return
    try {
      const wekkers = seinen.includes('iss') ? await maakWekkers() : []
      await abonneer({ seinen, lat, lon, plaats, kpDrempel: drempel, helderDrempel: helder }, wekkers, sleutel)
    } catch { /* volgende poging opnieuw */ }
  }, [staat, sleutel, lat, lon, plaats, helderDrempel, maakWekkers, bewaar])

  /* Staat het al aan, dan bij elk bezoek (hooguit twee keer per dag) de
     ISS-wekkers en de plek opnieuw doorgeven. */
  useEffect(() => {
    if (staat !== 'aan' || !sleutel) return
    let vorige = 0
    try { vorige = Number(localStorage.getItem(VERVERST_KEY)) || 0 } catch { /* onbekend */ }
    if (Date.now() - vorige < VERVERS_NA) return
    ;(async () => {
      try {
        const wekkers = await maakWekkers()
        await abonneer({ seinen: gekozen, lat, lon, plaats, kpDrempel, helderDrempel }, wekkers, sleutel)
        localStorage.setItem(VERVERST_KEY, String(Date.now()))
      } catch { /* volgende bezoek opnieuw */ }
    })()
  }, [staat, sleutel, gekozen, kpDrempel, helderDrempel, lat, lon, plaats, maakWekkers])

  const doeProef = useCallback(async () => {
    setProef('bezig')
    try { await stuurProef(); setProef('ok'); telGebeurtenis('push-proef') }
    catch (e) { setProef(e instanceof Error ? e.message : 'proef mislukt') }
  }, [])

  const zetUit = useCallback(async () => {
    setBezig(true)
    try { await zegOp(); telGebeurtenis('push-uit'); setStaat('uit') } finally { setBezig(false) }
  }, [])

  const kopieer = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(location.href.split('#')[0] + '#pl-meld')
      setGekopieerd(true)
    } catch { /* klembord niet beschikbaar: de uitleg staat er nog */ }
  }, [])

  const uitleg = useMemo(() => {
    switch (staat) {
      case 'in-app':
        return 'Je kijkt nu in de browser van Instagram (of Facebook/TikTok). Die kan geen meldingen tonen. '
          + 'Tik rechtsboven op ⋯ en kies "Openen in browser" (of "Openen in Safari"), '
          + 'en zet de meldingen daar aan.'
      case 'ios-beginscherm':
        return 'Op een iPhone werken meldingen alleen vanaf je beginscherm. '
          + 'Tik in Safari op het deel-icoon (vierkant met pijl), kies "Zet op beginscherm", '
          + 'open NightGazer vanaf dat icoon en kom hier terug.'
      case 'kan-niet':
        return 'Deze browser kan geen meldingen op de achtergrond tonen. '
          + 'Probeer Chrome, Edge, Firefox of Safari.'
      case 'niet-ingericht':
        return 'De meldingsdienst staat nog niet aan op de server. Zodra dat gebeurt verschijnt hier een knop.'
      case 'geweigerd':
        return 'Je hebt meldingen voor deze site geblokkeerd. Dat kun je terugdraaien via het slotje in de adresbalk.'
      default:
        return null
    }
  }, [staat])

  return (
    <div className="pl-meldw">
    <div className="pl-meldk" data-staat={staat}>
      <div className="pl-meldk__kop">
        <div>
          <span className="pl-label">Waarschuw me</span>
          <p className="pl-meldk__zin">
            Een melding op je telefoon als er iets te zien is — ook als deze
            pagina dicht is.
          </p>
        </div>
        {staat === 'aan' && (
          <span className="pl-meldk__aan">
            <Ico.check size={13} />staat aan
          </span>
        )}
      </div>

      {/* Kan het hier niet, dan eerst zeggen waarom en wat je moet doen,
          niet pas onder de lijst. */}
      {uitleg && <p className="pl-body-s pl-meldk__uitleg">{uitleg}</p>}
      {staat === 'in-app' && (
        <button type="button" className="pl-btn pl-btn--act" onClick={kopieer}>
          {gekopieerd ? 'Gekopieerd: plak de link in je browser' : 'Kopieer de link'}
        </button>
      )}

      <ul className="pl-meldk__lijst">
        {SEINEN.map(s => {
          const aan = gekozen.includes(s.id)
          const bruikbaar = staat === 'uit' || staat === 'aan'
          return (
            <li key={s.id}>
              <button
                type="button"
                className="pl-meldk__sein"
                aria-pressed={aan}
                disabled={!bruikbaar}
                onClick={() => wijzig(
                  aan ? gekozen.filter(x => x !== s.id) : [...gekozen, s.id],
                  kpDrempel,
                )}
              >
                <span className="pl-meldk__vink" aria-hidden="true">{aan ? <Ico.check size={13} /> : null}</span>
                <span>
                  <span className="pl-meldk__naam">{s.naam}</span>
                  <span className="pl-body-s">{s.uitleg}</span>
                </span>
              </button>

              {s.id === 'helder' && aan && (
                <div className="pl-meldk__drempel">
                  <span className="pl-label">vanaf kans</span>
                  <div className="pl-seg pl-seg--smal" role="group" aria-label="Drempel voor een heldere avond">
                    {HELDER_DREMPELS.map(n => (
                      <button
                        key={n}
                        aria-pressed={helderDrempel === n}
                        disabled={!bruikbaar}
                        onClick={() => wijzig(gekozen, kpDrempel, n)}
                      >{n}%</button>
                    ))}
                  </div>
                </div>
              )}

              {s.id === 'noorderlicht' && aan && (
                <div className="pl-meldk__drempel">
                  <span className="pl-label">vanaf Kp</span>
                  <div className="pl-seg pl-seg--smal" role="group" aria-label="Drempel voor noorderlicht">
                    {[5, 6, 7].map(n => (
                      <button
                        key={n}
                        aria-pressed={kpDrempel === n}
                        disabled={!bruikbaar}
                        onClick={() => wijzig(gekozen, n)}
                      >{n}</button>
                    ))}
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {fout && <p className="pl-body-s pl-meldk__fout">Er ging iets mis: {fout}</p>}

      <div className="pl-meldk__voet">
        {staat === 'uit' && (
          <button type="button" className="pl-btn pl-btn--act" onClick={zetAan} disabled={bezig || gekozen.length === 0}>
            {bezig ? 'Bezig…' : 'Zet meldingen aan'}
          </button>
        )}
        {staat === 'aan' && (
          <>
            <button type="button" className="pl-btn pl-btn--act" onClick={doeProef} disabled={proef === 'bezig'}>
              {proef === 'bezig' ? 'Versturen…' : 'Stuur een proefmelding'}
            </button>
            <button type="button" className="pl-btn" onClick={zetUit} disabled={bezig}>
              {bezig ? 'Bezig…' : 'Zet meldingen uit'}
            </button>
          </>
        )}
        {staat === 'kijken' && <span className="pl-label">even kijken…</span>}


        <span className="pl-label pl-meldk__plaats">
          {staat === 'aan' || staat === 'uit' ? `gebaseerd op ${plaats}` : ''}
        </span>
      </div>
      {proef && proef !== 'bezig' && (
        <p className={`pl-body-s ${proef === 'ok' ? 'pl-meldk__ok' : 'pl-meldk__fout'}`} role="status">
          {proef === 'ok' ? 'Verstuurd. Hij kan een paar seconden onderweg zijn.' : proef}
        </p>
      )}
    </div>
    <MeldingVoorbeeld
      plaats={plaats}
      kans={kans != null && kans >= helderDrempel ? kans : Math.max(helderDrempel + 8, 72)}
      venster={venster ?? '19:00 tot 23:00'}
      zonOnder={zonOnder ?? '16:31'}
      drempel={helderDrempel}
    />
    </div>
  )
}
