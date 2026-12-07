import type { Metadata } from 'next'
import Kwantum from './Kwantum'
import { ogBeeld } from '@/lib/og'

export const metadata: Metadata = {
  title:       'Kwantummechanica: waarom de kleinste dingen zich vreemd gedragen',
  description: 'Leer kwantummechanica met zes figuren om zelf aan te schuiven: fotonen, de twee-spletenproef, spectraallijnen, onzekerheid, het tunneleffect dat de zon laat schijnen en witte dwergen. Op drie leesniveaus.',
  alternates:  { canonical: '/leren/kwantum/' },
  openGraph: {
    images:      ogBeeld(),
    title:       'Kwantummechanica — NightGazer',
    description: 'Waarom de zon alleen dankzij het tunneleffect schijnt, en waarom een witte dwerg kleiner wordt als hij zwaarder is. Zes hoofdstukken om zelf aan te schuiven.',
    url:         '/leren/kwantum/',
  },
}

export default function Page() {
  return <Kwantum />
}
