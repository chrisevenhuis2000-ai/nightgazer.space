import type { Metadata } from 'next'
import Zwermgids from '../Zwermgids'
import { ogBeeld } from '@/lib/og'

export const metadata: Metadata = {
  title:       'Quadrantiden 2027: vallende sterren kijken op maandagochtend 4 januari',
  description: 'De Quadrantiden pieken in de vroege ochtend van maandag 4 januari 2027: rond de 25 meteoren per uur tussen half 5 en half 7, en de maan stoort niet. Zo zie je ze vanuit Nederland.',
  alternates:  { canonical: '/gidsen/quadrantiden/' },
  openGraph: {
    images:      ogBeeld('NHQ202108110001', 'Een meteoor tijdens de Perseïden van 2021 · NASA/Bill Ingalls'),
    title:       'Quadrantiden 2027: de ochtend van maandag 4 januari',
    description: 'Hoe laat, waar je kijkt en hoeveel vallende sterren je ziet, voor heel Nederland.',
    url:         '/gidsen/quadrantiden/',
  },
}

export default function Page() {
  return <Zwermgids slug="quadrantiden" />
}
