'use client'

/* ══════════════════════════════════════════════════════════════════════════
   useHemelweer — alles wat de pagina's over het weer van vannacht weten.

   Drie verzoeken tegelijk, rechtstreeks vanuit de browser (alle drie staan
   CORS toe, zodat ook de PR-voorbeeldsites live data krijgen):
     1. Open-Meteo, het hoofdmodel: vocht, zicht, wind, straalstroom, regen
     2. de drie bronnen voor de bewolking (lib/hemelbronnen.ts)
     3. Buienradar: wat het dichtstbijzijnde weerstation nu ziet

   Faalt 2 of 3, dan blijft 1 gewoon werken. Faalt 1, dan is er geen oordeel:
   een verzonnen score zou je de nacht in sturen op niets.
   ══════════════════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { type Uur, hemelUrl, leesUren, metBronnen } from './hemelweer'
import { type Bronnen, type NuMeting, BUIENRADAR_URL, haalBronnen, leesBuienradar } from './hemelbronnen'
import { PROXY } from './home-content'

export interface Hemelweer {
  uren: Uur[]
  bronnen: Bronnen | null
  meting: NuMeting | null
  status: 'loading' | 'ok' | 'failed'
  bijgewerkt: Date | null
  laden: boolean
  ververs: () => void
}

async function hoofdmodel(lat: number, lon: number, dagen: number, signal: AbortSignal): Promise<unknown> {
  const url = hemelUrl(lat, lon, dagen)
  let r = await fetch(url, { signal })
  /* Een onbekend veld geeft bij Open-Meteo een 400 voor alles; dan nog één
     keer zonder de straalstroom, en wordt seeing 'redelijk' in plaats van leeg. */
  if (r.status === 400) r = await fetch(url.replace(',wind_speed_250hPa', ''), { signal })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}

/* Buienradar eerst rechtstreeks; lukt dat niet (CORS, storing), dan via de
   eigen worker, die het tien minuten bewaart. */
async function nuGemeten(lat: number, lon: number, signal: AbortSignal): Promise<NuMeting | null> {
  for (const url of [BUIENRADAR_URL, `${PROXY}/hemel/nu`]) {
    try {
      const r = await fetch(url, { signal })
      if (!r.ok) continue
      return leesBuienradar(await r.json(), lat, lon)
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') throw e
    }
  }
  return null
}

export function useHemelweer(lat: number, lon: number, dagen = 8): Hemelweer {
  const [ruw, setRuw] = useState<Uur[]>([])
  const [bronnen, setBronnen] = useState<Bronnen | null>(null)
  const [meting, setMeting] = useState<NuMeting | null>(null)
  const [status, setStatus] = useState<Hemelweer['status']>('loading')
  const [bijgewerkt, setBijgewerkt] = useState<Date | null>(null)
  const [laden, setLaden] = useState(false)
  const [ronde, setRonde] = useState(0)

  /* Andere plaats: oude uren weg, zodat een mislukte haal nooit het weer van
     de vorige plaats onder de nieuwe naam laat staan. */
  useEffect(() => { setRuw([]); setBronnen(null); setMeting(null); setStatus('loading') }, [lat, lon])

  useEffect(() => {
    /* Nog geen plaats (de pagina leest hem eerst uit de browser): wachten. */
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return
    const ac = new AbortController()
    let alive = true
    setLaden(true)
    const hoofd = hoofdmodel(lat, lon, dagen, ac.signal)
    const bron = haalBronnen(lat, lon, { signal: ac.signal }).catch(() => null)
    const nu = nuGemeten(lat, lon, ac.signal).catch(() => null)
    Promise.all([hoofd, bron, nu])
      .then(([data, b, m]) => {
        if (!alive) return
        setRuw(leesUren(data as Parameters<typeof leesUren>[0], lat, lon))
        setBronnen(b && Object.keys(b.reeksen).length ? b : null)
        setMeting(m)
        setBijgewerkt(new Date())
        setStatus('ok')
      })
      /* Bij een mislukte verversing blijft de vorige stand staan. */
      .catch(() => { if (alive) setStatus(st => st === 'loading' ? 'failed' : st) })
      .finally(() => { if (alive) setLaden(false) })
    return () => { alive = false; ac.abort() }
  }, [lat, lon, dagen, ronde])

  /* Live blijven: elk half uur (of bij terugkomen in het tabblad na een half
     uur) nieuwe data. De modellen rekenen elk uur opnieuw. */
  useEffect(() => {
    const vers = () => {
      if (document.visibilityState === 'visible' && bijgewerkt && Date.now() - bijgewerkt.getTime() > 30 * 60000) {
        setRonde(r => r + 1)
      }
    }
    const t = setInterval(vers, 60000)
    document.addEventListener('visibilitychange', vers)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vers) }
  }, [bijgewerkt])

  const ververs = useCallback(() => setRonde(r => r + 1), [])
  const uren = useMemo(
    () => ruw.length ? metBronnen(ruw, bronnen, meting, bijgewerkt ?? new Date()) : ruw,
    [ruw, bronnen, meting, bijgewerkt],
  )
  return { uren, bronnen, meting, status, bijgewerkt, laden, ververs }
}
