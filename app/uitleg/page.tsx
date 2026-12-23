import type { Metadata } from 'next'
import Uitleg from './Uitleg'
import { ogBeeld } from '@/lib/og'
import { nuInNederland } from '@/lib/dagmap'
import { leesUitleg } from '@/lib/uitleg'

/* /uitleg: alle uitlegpagina's bij de reels op één plek. /vandaag toont alleen
   de recente; hier blijven ze staan, voor wie een oudere reel zag en voor
   zoekmachines. De lijst komt uit content/bio-reels.json. */

export const metadata: Metadata = {
  title:       'Uitleg: de vragen uit onze reels, rustig beantwoord',
  description: 'Waarom twinkelen sterren? Waarom is Mars rood? Hoe lang duurt de langste nacht? Korte, heldere antwoorden op de vragen uit de NightGazer-reels, met wat je er zelf van kunt zien vanuit Nederland.',
  alternates:  { canonical: '/uitleg/' },
  openGraph: {
    images:      ogBeeld(),
    title:       'Uitleg bij onze reels · NightGazer',
    description: 'De vragen uit de reels, rustig beantwoord.',
    url:         '/uitleg/',
  },
}

export default function Page() {
  return <Uitleg items={leesUitleg()} gebouwd={nuInNederland()} />
}
