import type { Metadata } from 'next'
import Asteroiden from './Asteroiden'
import { ogBeeld } from '@/lib/og'

export const metadata: Metadata = {
  title:       'Asteroïdentracker: welke planetoïden scheren langs de aarde?',
  description: 'Elke dag vers van NASA/JPL: welke planetoïden komen de komende weken langs, hoe dichtbij en hoe groot zijn ze? Met baankaart, de risicolijst van NASA, recente vuurbollen en een inslagrekenaar.',
  alternates:  { canonical: '/leren/asteroiden/' },
  openGraph: {
    images:      ogBeeld(),
    title:       'Asteroïdentracker — NightGazer',
    description: 'Wie scheert er deze week langs de aarde? Live data van NASA/JPL, uitgelegd in gewoon Nederlands.',
    url:         '/leren/asteroiden/',
  },
}

export default function Page() {
  return <Asteroiden />
}
