import type { Metadata } from 'next'
import ZwarteGaten from './ZwarteGaten'
import { ogBeeld } from '@/lib/og'

export const metadata: Metadata = {
  title:       'Zwarte gaten: de leertool',
  description: 'Leer in acht stappen hoe zwarte gaten werken: pers de aarde samen, stuur licht langs de horizon, zie de tijd vertragen en bekijk de echte EHT-foto’s. Alles rekent in je browser.',
  alternates:  { canonical: '/leren/zwarte-gaten/' },
  openGraph: {
    images:      ogBeeld(),
    title:       'Zwarte gaten, stap voor stap — NightGazer',
    description: 'Interactieve uitleg over zwarte gaten, met echte natuurkunde en de foto’s van de Event Horizon Telescope.',
    url:         '/leren/zwarte-gaten/',
  },
}

export default function Page() {
  return <ZwarteGaten />
}
