import type { Metadata } from 'next'
import Snaartheorie from './Snaartheorie'
import { ogBeeld } from '@/lib/og'

export const metadata: Metadata = {
  title:       'Snaartheorie: een rustige uitleg met figuren',
  description: 'Wat is snaartheorie, waarom zoeken natuurkundigen ernaar en wat weten we echt? Zeven platen met figuren om zelf aan te draaien: van de Plancklengte tot extra dimensies. Eerlijk over wat speculatief is.',
  alternates:  { canonical: '/leren/snaartheorie/' },
  openGraph: {
    images:      ogBeeld(),
    title:       'Snaartheorie — NightGazer',
    description: 'Van een trillende snaar tot zes opgerolde dimensies: snaartheorie in zeven platen, met eerlijk wat (nog) niet bewezen is.',
    url:         '/leren/snaartheorie/',
  },
}

export default function Page() {
  return <Snaartheorie />
}
