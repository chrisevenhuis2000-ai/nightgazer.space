import type { Metadata } from 'next'
import Wormgaten from './Wormgaten'
import { ogBeeld } from '@/lib/og'

export const metadata: Metadata = {
  title:       'Wormgaten: een kortere weg door ruimte en tijd?',
  description: 'Leer stap voor stap wat een wormgat is, hoe het eruit zou zien en waarom niemand er ooit een heeft gezien. Met een echt doorgerekend uitzicht door een wormgat, in gewoon Nederlands.',
  alternates:  { canonical: '/leren/wormgaten/' },
  openGraph: {
    images:      ogBeeld(),
    title:       'Wormgaten — NightGazer',
    description: 'Vlieg door een doorgerekend wormgat en ontdek wat de natuurkunde er echt over zegt.',
    url:         '/leren/wormgaten/',
  },
}

export default function Page() {
  return <Wormgaten />
}
