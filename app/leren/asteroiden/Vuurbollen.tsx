'use client'

// Vuurbollen: kleine planetoïden die in de dampkring opbranden of ontploffen,
// zoals overheidssensoren ze meten (CNEOS Fireball Data).

import { useEffect, useRef, type ReactNode } from 'react'
import 'leaflet/dist/leaflet.css'
import type { Vuurbol } from './types'
import { datumKort, getal } from './opmaak'

export function ktTekst(kt: number): string {
  if (kt >= 1000) return `${getal(kt / 1000, kt >= 100_000 ? 0 : 1)} megaton`
  if (kt >= 1) return `${getal(kt, kt >= 10 ? 0 : 1)} kiloton`
  return `${getal(kt * 1000, 0)} ton`
}

export default function Vuurbollen({ lijst, foto }: { lijst: Vuurbol[]; foto?: ReactNode }) {
  const divRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<{ remove: () => void } | null>(null)
  const metPlek = lijst.filter(v => v.lat !== null && v.lon !== null)

  useEffect(() => {
    if (!divRef.current || mapRef.current) return
    let weg = false
    import('leaflet').then(L => {
      if (weg || !divRef.current) return
      const map = L.map(divRef.current, {
        center: [20, 0], zoom: 1, minZoom: 1, maxZoom: 6,
        scrollWheelZoom: false, worldCopyJump: true, attributionControl: true,
      })
      mapRef.current = map
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19, className: 'ng-tiles-dark',
      }).addTo(map)
      for (const v of metPlek) {
        const kt = v.kt ?? 0.05
        const px = Math.max(10, Math.min(34, 10 + Math.log10(kt / 0.05 + 1) * 10))
        const icon = L.divIcon({
          html: `<span class="as-vb" style="width:${px}px;height:${px}px"></span>`,
          className: '', iconSize: [px, px], iconAnchor: [px / 2, px / 2],
        })
        const tekst = `<strong>${datumKort(v.tijd)} ${new Date(v.tijd).getUTCFullYear()}</strong><br>`
          + `Energie: ${v.kt !== null ? ktTekst(v.kt) : 'onbekend'} TNT`
          + (v.hoogte !== null ? `<br>Op ${getal(v.hoogte, 0)} km hoogte` : '')
          + (v.kms !== null ? `<br>${getal(v.kms, 1)} km/s` : '')
        L.marker([v.lat!, v.lon!], { icon, keyboard: true, title: `Vuurbol ${datumKort(v.tijd)}` }).bindPopup(tekst).addTo(map)
      }
    })
    return () => { weg = true; mapRef.current?.remove(); mapRef.current = null }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const grootste = [...lijst].filter(v => v.kt !== null).sort((a, b) => b.kt! - a.kt!)[0]

  return (
    <div className="as-vbk">
      <div ref={divRef} className="as-vbk__kaart pl-plate" role="region" aria-label="Wereldkaart met recente vuurbollen" />
      <div className="as-vbk__zij">
        <p className="pl-body">
          Elke paar weken ontploft er ergens boven de aarde een rotsje van een paar meter. Bijna altijd boven zee
          en hoog in de lucht, dus niemand merkt het. Satellieten die naar raketlanceringen speuren, zien de lichtflits wel.
        </p>
        {grootste && (
          <p className="pl-body-s">
            De krachtigste van de laatste {lijst.length}: <span className="pl-num">{datumKort(grootste.tijd)} {new Date(grootste.tijd).getUTCFullYear()}</span>,
            {' '}zo’n{' '}<span className="pl-num">{ktTekst(grootste.kt!)}</span> TNT. Ter vergelijking: de bom op Hiroshima was 15 kiloton,
            de meteoor van Tsjeljabinsk in 2013 ongeveer 440 kiloton.
          </p>
        )}
        <p className="pl-body-s as-dim">Grotere stip = meer energie. Tik op een stip voor de details.</p>
        {foto}
      </div>
    </div>
  )
}
