import type { Metadata } from 'next'
import Leren from './Leren'
import { ogBeeld } from '@/lib/og'

export const metadata: Metadata = {
  title:       'Leren: de gereedschapskist voor sterrenkijkers',
  description: 'Leertools over sterrenkunde in gewoon Nederlands: zoek exoplaneten in de echte NASA-data, volg planetoïden en leer stap voor stap hoe het heelal werkt.',
  alternates:  { canonical: '/leren/' },
  openGraph: {
    images:      ogBeeld(),
    title:       'Leren — NightGazer',
    description: 'Leertools over sterrenkunde met echte NASA-data, rustig uitgelegd.',
    url:         '/leren/',
  },
}

export default function Page() {
  return <Leren />
}
