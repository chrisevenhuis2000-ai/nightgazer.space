import type { Baan } from '@/lib/banen'

/** Eén nadering uit de CNEOS Close Approach Data. */
export type Nadering = {
  des: string
  naam: string
  tijd: string          // ISO, UTC
  au: number
  auMin: number | null
  auMax: number | null
  kms: number | null
  h: number | null
  diam: number | null   // km, alleen als gemeten
  onzeker: string | null
}

export type Object_ = {
  naam: string
  des: string
  pha: boolean
  klasse: string | null
  moid: number | null
  baan: Baan
  h: number | null
  diam: number | null
  albedo: number | null
  rot: number | null
}

export type SentryRij = {
  des: string
  naam: string
  kans: number | null
  ps: number | null
  ts: number | null
  h: number | null
  diam: number | null
  jaren: string | null
  n: number | null
  vinf: number | null
}

export type Vuurbol = {
  tijd: string
  kt: number | null
  lat: number | null
  lon: number | null
  hoogte: number | null
  kms: number | null
}

export type Dataset = {
  bijgewerkt: string
  bron: string
  naderingen: Nadering[]
  groot: Nadering[]
  bekend: { des: string; sleutel: string; uitleg: string }[]
  objecten: Record<string, Object_>
  sentry: SentryRij[]
  vuurbollen: Vuurbol[]
}
