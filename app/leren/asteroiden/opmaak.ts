import { AE_KM, AE_IN_MAAN, diameterBereik } from '@/lib/banen'
import type { Nadering, Object_ } from './types'

const NL = 'nl-NL'
const TZ = 'Europe/Amsterdam'

export const getal = (v: number, d = 0) =>
  v.toLocaleString(NL, { minimumFractionDigits: d, maximumFractionDigits: d })

export function maanafstand(au: number): number {
  return au * AE_IN_MAAN
}

export function ldTekst(au: number): string {
  const ld = maanafstand(au)
  return ld < 1 ? getal(ld, 2) : ld < 10 ? getal(ld, 1) : getal(ld, 0)
}

export function kmTekst(au: number): string {
  const km = au * AE_KM
  if (km >= 1e6) return `${getal(km / 1e6, 1)} mln km`
  return `${getal(Math.round(km / 100) * 100)} km`
}

export function datumKort(iso: string): string {
  return new Date(iso).toLocaleDateString(NL, { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' })
}
export function datumLang(iso: string): string {
  return new Date(iso).toLocaleDateString(NL, { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}
export function tijdKort(iso: string): string {
  return new Date(iso).toLocaleTimeString(NL, { timeZone: TZ, hour: '2-digit', minute: '2-digit' })
}
/** Sleutel per kalenderdag in Nederlandse tijd (YYYY-MM-DD). */
export function dagSleutel(d: Date | string): string {
  return new Date(d).toLocaleDateString('sv-SE', { timeZone: TZ })
}

export function meterTekst(m: number): string {
  if (m >= 1000) return `${getal(m / 1000, m >= 10000 ? 0 : 1)} km`
  if (m >= 100) return `${getal(Math.round(m / 10) * 10)} m`
  return `${getal(Math.max(1, Math.round(m)))} m`
}

/** Grootte in meters: gemeten (als JPL die heeft) of een bandbreedte uit H. */
export function grootte(n: { h: number | null; diam: number | null }, o?: Object_): { min: number; max: number; gemeten: boolean } | null {
  const d = o?.diam ?? n.diam
  if (d) return { min: d * 1000, max: d * 1000, gemeten: true }
  const h = n.h ?? o?.h
  if (h === null || h === undefined) return null
  const [min, max] = diameterBereik(h)
  return { min, max, gemeten: false }
}

export function grootteTekst(g: { min: number; max: number; gemeten: boolean } | null): string {
  if (!g) return 'onbekend'
  if (g.gemeten) return meterTekst(g.min)
  return `${meterTekst(g.min)} – ${meterTekst(g.max)}`
}

/** Middelste schatting in meters (meetkundig gemiddelde van de band). */
export function grootteMidden(g: { min: number; max: number } | null): number | null {
  return g ? Math.sqrt(g.min * g.max) : null
}

const VERGELIJK: [number, string][] = [
  [3, 'een auto'],
  [12, 'een bus'],
  [25, 'een tennisbaan'],
  [45, 'een flatgebouw van tien verdiepingen'],
  [105, 'een voetbalveld'],
  [112, 'de Domtoren in Utrecht'],
  [185, 'de Euromast'],
  [330, 'de Eiffeltoren'],
  [800, 'de Burj Khalifa'],
  [3000, 'een flink dorp'],
  [10000, 'de hele stad Utrecht'],
]

export function vergelijking(m: number | null): string | null {
  if (!m) return null
  let best = VERGELIJK[0]
  for (const v of VERGELIJK) if (Math.abs(Math.log(v[0] / m)) < Math.abs(Math.log(best[0] / m))) best = v
  const r = m / best[0]
  if (r > 0.8 && r < 1.25) return `ongeveer zo groot als ${best[1]}`
  return r < 1 ? `iets kleiner dan ${best[1]}` : `iets groter dan ${best[1]}`
}

export const KLASSEN: Record<string, { naam: string; uitleg: string }> = {
  APO: { naam: 'Apollo', uitleg: 'Een grote baan die die van de aarde kruist. De meeste aardscheerders horen in deze familie.' },
  ATE: { naam: 'Aten', uitleg: 'Een kleine baan die die van de aarde kruist: hij is meestal dichter bij de zon dan wij.' },
  AMO: { naam: 'Amor', uitleg: 'Komt van buitenaf dicht bij de baan van de aarde, maar kruist hem niet.' },
  IEO: { naam: 'Atira', uitleg: 'Blijft helemaal binnen de baan van de aarde. Lastig te vinden, want hij staat altijd dicht bij de zon aan de hemel.' },
  MCA: { naam: 'Marskruiser', uitleg: 'Kruist de baan van Mars, maar komt niet bij de aarde.' },
  MBA: { naam: 'Hoofdgordel', uitleg: 'Draait rond tussen Mars en Jupiter, in de planetoïdengordel.' },
}

export function zichtbaarheid(mag: number): string {
  if (mag <= 6) return 'met het blote oog, onder een donkere hemel'
  if (mag <= 9.5) return 'met een verrekijker'
  if (mag <= 13) return 'met een kleine telescoop (80–150 mm)'
  if (mag <= 16) return 'met een grotere telescoop en een camera'
  if (mag <= 20) return 'alleen op foto’s met een flinke telescoop'
  return 'alleen voor grote sterrenwachten'
}

export function naamKort(n: string): string {
  // "99942 Apophis (2004 MN4)" → "Apophis"; "(2026 XF1)" → "2026 XF1"
  const m = /^\d+\s+([^\s(]+)/.exec(n)
  if (m) return m[1]
  const v = /\(([^)]+)\)/.exec(n)
  if (v) return v[1].trim()
  return n.trim()
}

export function naderingVan(n: Nadering, objecten: Record<string, Object_>) {
  return { n, o: objecten[n.des] }
}
