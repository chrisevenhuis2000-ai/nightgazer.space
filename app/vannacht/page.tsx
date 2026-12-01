import type { Metadata } from 'next'
import Vannacht from './Vannacht'
import { ogBeeld } from '@/lib/og'

/* /vannacht: waar de melding "vanavond helder" naartoe wijst. Eén scherm met
   het antwoord, en daaronder wat je vanavond echt kunt zien. */

export const metadata: Metadata = {
  title:       'Vanavond kijken',
  description: 'Wordt het vanavond helder bij jou, en wat kun je dan zien? De kans op een heldere hemel uit drie weermodellen, het beste moment, en een zoekkaart voor vanavond.',
  alternates:  { canonical: '/vannacht/' },
  openGraph: {
    images:      ogBeeld(),
    title:       'Vanavond kijken — NightGazer',
    description: 'De kans op een heldere hemel uit drie weermodellen, en wat je vanavond ziet.',
  },
}

export default function Page() {
  return <Vannacht />
}
