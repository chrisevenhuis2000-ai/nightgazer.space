'use client'

/* BeeldSpeler — de vaste beeldspeler (lichtbak) van NightGazer.

   Draait op OpenSeadragon, dezelfde techniek die NASA/STScI gebruiken voor
   hun zoombare beelden. Heeft een beeld een `dzi` (Deep Zoom-tegels, zie
   public/beeld/roman/dz/), dan zoom je tot op de volle resolutie van het
   origineel en laden alleen de tegels die je ziet. Zonder `dzi` opent het
   gewone beeld in dezelfde speler.

   Bediening: klik of tik = inzoomen op dat punt (Shift-klik = uit),
   scrollen/knijpen, slepen, zoomschuif onderaan, minikaart rechtsonder,
   filmstrip om te bladeren, ← → en Esc. De bibliotheek laadt pas als
   iemand de speler opent. */

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useScrollLock } from './useScrollLock'

export interface SpelerBeeld {
  /** Gewoon beeld (of .mp4 als `video`). */
  src: string
  /** Deep Zoom-beschrijving (.dzi) voor scherp inzoomen. */
  dzi?: string
  /** Klein beeld voor de filmstrip en als poster van een video. */
  klein?: string
  alt: string
  titel?: string
  tekst?: string
  credit?: string
  bron?: string
  bronLabel?: string
  video?: boolean
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type OSDViewer = any

export function BeeldSpeler({ beelden, index, onIndex, onSluit }: {
  beelden: SpelerBeeld[]
  index: number
  onIndex: (i: number) => void
  onSluit: () => void
}) {
  useScrollLock(true)
  const b = beelden[index]
  const meer = beelden.length > 1
  const kaartId = `pl-kaart-${useId().replace(/[^a-z0-9]/gi, '')}`

  const vlak = useRef<HTMLDivElement>(null)
  const viewer = useRef<OSDViewer>(null)
  const sluitKnop = useRef<HTMLButtonElement>(null)
  const [zoom, setZoom] = useState(1)       // t.o.v. heel beeld
  const [maxZoom, setMaxZoom] = useState(4)
  const [laden, setLaden] = useState(true)
  const [info, setInfo] = useState(true)

  const volgende = useCallback((d: number) => {
    if (meer) onIndex((index + d + beelden.length) % beelden.length)
  }, [meer, index, beelden.length, onIndex])
  // De OSD-handlers worden één keer gezet; via deze ref zien ze altijd de actuele functie.
  const volgendeRef = useRef(volgende)
  volgendeRef.current = volgende

  // Speler één keer opbouwen; de bibliotheek laadt pas bij openen.
  useEffect(() => {
    let weg = false
    import('openseadragon').then(({ default: OSD }) => {
      if (weg || !vlak.current) return
      const v = OSD({
        element: vlak.current,
        prefixUrl: '',
        showNavigationControl: false,
        showNavigator: true,
        navigatorId: kaartId,
        navigatorAutoFade: false,
        drawer: 'canvas',
        crossOriginPolicy: false,
        visibilityRatio: 1,
        constrainDuringPan: true,
        minZoomImageRatio: 1,
        maxZoomPixelRatio: 2,
        zoomPerClick: 2.2,
        zoomPerScroll: 1.25,
        animationTime: 0.45,
        springStiffness: 9,
        gestureSettingsMouse: { clickToZoom: true, dblClickToZoom: false, flickEnabled: true },
        gestureSettingsTouch: { clickToZoom: true, dblClickToZoom: false, pinchToZoom: true, flickEnabled: true },
        gestureSettingsPen: { clickToZoom: true },
      })
      const meet = () => {
        const vp = v.viewport
        if (!vp) return
        const thuis = vp.getHomeZoom()
        setZoom(vp.getZoom(true) / thuis)
        setMaxZoom(Math.max(1.5, vp.getMaxZoom() / thuis))
      }
      // Terug op heel beeld: weer netjes in het midden. OpenSeadragon laat een
      // beeld dat kleiner is dan het vak anders tegen een rand plakken (zwarte
      // strook aan één kant, minikaart scheef), bv. na uitzoomen op een punt
      // of als het vak van maat verandert (hint, uitleg, scherm draaien).
      const centreer = (direct?: boolean) => {
        const vp = v.viewport
        if (!vp || vp.getZoom() / vp.getHomeZoom() > 1.001) return
        const nu = vp.getCenter(), thuis = vp.getHomeBounds().getCenter()
        if (Math.abs(nu.x - thuis.x) + Math.abs(nu.y - thuis.y) > 1e-6) vp.goHome(direct)
      }
      v.addHandler('animation', meet)
      v.addHandler('animation-finish', () => { meet(); centreer() })
      v.addHandler('after-resize', () => { centreer(true); meet() })
      v.addHandler('open', () => { setLaden(false); meet() })
      v.addHandler('open-failed', () => setLaden(false))

      // Vegen op heel beeld = bladeren.
      let dx = 0
      v.addHandler('canvas-press', () => { dx = 0 })
      v.addHandler('canvas-drag', (e: { delta: { x: number } }) => { dx += e.delta.x })
      v.addHandler('canvas-release', () => {
        const vp = v.viewport
        if (vp && vp.getZoom() / vp.getHomeZoom() < 1.02 && Math.abs(dx) > 70) volgendeRef.current(dx < 0 ? 1 : -1)
        dx = 0
      })
      viewer.current = v
      openBeeld(v, beelden[index])
    })
    return () => { weg = true; viewer.current?.destroy(); viewer.current = null }
    // Eén keer per openen; bladeren gaat via het effect hieronder.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Bladeren: ander beeld in dezelfde speler.
  const eerste = useRef(true)
  useEffect(() => {
    if (eerste.current) { eerste.current = false; return }
    setZoom(1)
    if (viewer.current && !b?.video) { setLaden(true); openBeeld(viewer.current, b) }
  }, [b])

  // Op smalle schermen start de uitleg dicht: het beeld gaat voor.
  useEffect(() => { if (window.matchMedia('(max-width: 860px)').matches) setInfo(false) }, [])

  // Huidig beeld in de filmstrip in zicht houden.
  const strip = useRef<HTMLOListElement>(null)
  useEffect(() => {
    strip.current?.children[index]?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [index])

  // Toetsen: Esc sluit, ← → bladert (ingezoomd schuiven de pijltjes het beeld).
  useEffect(() => { sluitKnop.current?.focus() }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSluit()
      else if (zoom > 1.02 && !b?.video) return
      else if (e.key === 'ArrowRight') volgende(1)
      else if (e.key === 'ArrowLeft') volgende(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onSluit, volgende, zoom, b?.video])

  const zoomNaar = (z: number) => {
    const vp = viewer.current?.viewport
    if (!vp) return
    vp.zoomTo(vp.getHomeZoom() * Math.min(maxZoom, Math.max(1, z)))
  }
  // Schuif: logaritmisch, zodat elk stukje schuif even veel zoom geeft.
  const schuif = Math.round(100 * Math.log(zoom) / Math.log(maxZoom))

  if (!b) return null
  const ingezoomd = zoom > 1.02

  return (
    <div
      className="pl-licht"
      role="dialog"
      aria-modal="true"
      aria-label={`${b.titel || b.alt}${meer ? `, beeld ${index + 1} van ${beelden.length}` : ''}`}
    >
      <div className="pl-licht__balk">
        <div className="pl-licht__kop">
          {meer && <span className="pl-num">{index + 1} / {beelden.length}</span>}
          {b.titel && <strong>{b.titel}</strong>}
        </div>
        <div className="pl-licht__knoppen">
          {(b.tekst || b.credit) && (
            <button type="button" className="pl-licht__knop" aria-pressed={info} onClick={() => setInfo(i => !i)} aria-label={info ? 'Uitleg verbergen' : 'Uitleg tonen'}>i</button>
          )}
          <button ref={sluitKnop} type="button" className="pl-licht__knop" onClick={onSluit} aria-label="Sluiten">✕</button>
        </div>
      </div>

      <div className="pl-licht__midden" data-info={info && (b.tekst || b.credit) ? '1' : '0'}>
        <div className="pl-licht__media">
          {/* Vaste volgorde van kinderen: OpenSeadragon past de DOM in de
              speler- en kaartvakken zelf aan, React mag daar niets tussen
              voegen of verplaatsen. */}
          <div className="pl-licht__video">
            {b.video && <video key={b.src} src={b.src} poster={b.klein} autoPlay muted loop playsInline controls aria-label={b.alt} />}
          </div>
          <div className="pl-licht__osdvak" hidden={!!b.video}>
            <div
              ref={vlak}
              className="pl-licht__osd"
              role="img"
              aria-label={`${b.alt}. Klik om in te zoomen.`}
              data-zoom={ingezoomd ? '1' : '0'}
            />
          </div>
          <span className="pl-licht__laden pl-label" hidden={!!b.video || !laden}>Beeld laden…</span>
          <div className="pl-licht__kaart" data-aan={ingezoomd && !b.video ? '1' : '0'} aria-hidden="true">
            <div id={kaartId} className="pl-licht__kaartvak" />
          </div>
        </div>

        {(b.tekst || b.credit) && (
          <aside className="pl-licht__info" hidden={!info}>
            {b.tekst && <p>{b.tekst}</p>}
            <p className="pl-licht__bron">
              {b.credit && <>Beeld · {b.credit}</>}
              {b.bron && <> · <a href={b.bron} target="_blank" rel="noopener noreferrer">{b.bronLabel || 'Bron'}</a></>}
            </p>
          </aside>
        )}
      </div>

      <div className="pl-licht__onder">
        {!b.video && (
          <div className="pl-licht__zoombalk" role="group" aria-label="Zoom">
            <button type="button" className="pl-licht__knop" onClick={() => zoomNaar(zoom / 2)} disabled={!ingezoomd} aria-label="Uitzoomen">−</button>
            <input
              type="range" min={0} max={100} step={1} value={Math.max(0, Math.min(100, schuif))}
              onChange={e => zoomNaar(Math.exp(Number(e.target.value) / 100 * Math.log(maxZoom)))}
              aria-label="Zoomniveau" aria-valuetext={`${Math.round(zoom * 100)} procent`}
            />
            <button type="button" className="pl-licht__knop" onClick={() => zoomNaar(zoom * 2)} disabled={zoom >= maxZoom - 0.01} aria-label="Inzoomen">+</button>
            <span className="pl-num pl-licht__zoom" aria-hidden="true">{Math.round(zoom * 100)}%</span>
            <button type="button" className="pl-licht__knop pl-licht__knop--tekst" onClick={() => viewer.current?.viewport.goHome()} disabled={!ingezoomd}>Heel</button>
          </div>
        )}
        {/* Altijd in de opmaak (alleen onzichtbaar bij inzoomen): verdwijnt de
            regel echt, dan wordt het beeldvak groter en verspringt de zoom. */}
        {!b.video && <p className="pl-licht__hint" data-aan={ingezoomd ? '0' : '1'} aria-hidden={ingezoomd}>Klik of tik op het beeld om in te zoomen</p>}

        {meer && (
          <ol ref={strip} className="pl-licht__strip" aria-label="Alle beelden">
            {beelden.map((x, i) => (
              <li key={x.src}>
                <button type="button" aria-current={i === index ? 'true' : undefined} onClick={() => onIndex(i)} aria-label={x.titel || x.alt}>
                  <img src={x.klein || x.src} alt="" loading="lazy" />
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>

      {meer && !ingezoomd && (
        <>
          <button type="button" className="pl-licht__pijl pl-licht__pijl--l" onClick={() => volgende(-1)} aria-label="Vorig beeld">‹</button>
          <button type="button" className="pl-licht__pijl pl-licht__pijl--r" onClick={() => volgende(1)} aria-label="Volgend beeld">›</button>
        </>
      )}
    </div>
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function openBeeld(v: any, b?: SpelerBeeld) {
  if (!b || b.video) return
  v.open(b.dzi ? b.dzi : { type: 'image', url: b.src, buildPyramid: false })
}
