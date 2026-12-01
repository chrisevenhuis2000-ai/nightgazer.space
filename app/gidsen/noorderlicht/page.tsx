import type { Metadata } from 'next'
import Noorderlichtgids from './Noorderlichtgids'
import { ogBeeld } from '@/lib/og'

export const metadata: Metadata = {
  title:       'Noorderlicht zien in Nederland: zo ontstaat het, en waar en wanneer je kijkt',
  description: 'Draai zelf aan een 3D-schets van hoe noorderlicht ontstaat. Vanaf welke Kp-index je het ziet vanuit Nederland, waar en wanneer je kijkt, en hoe je het met je telefoon fotografeert.',
  alternates:  { canonical: '/gidsen/noorderlicht/' },
  openGraph: {
    images:      ogBeeld('iss072e188141', 'Groen noorderlicht gezien vanaf het ISS, november 2024 · NASA'),
    title:       'Noorderlicht zien in Nederland',
    description: 'Hoe het ontstaat, vanaf welke Kp-index je het ziet, en waar en wanneer je kijkt.',
    url:         '/gidsen/noorderlicht/',
  },
}

export default function Page() {
  return <Noorderlichtgids />
}
