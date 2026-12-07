import fs from 'fs'
import path from 'path'
import type { Metadata } from 'next'
import Exoplaneten, { type Samenvatting } from './Exoplaneten'
import { ogBeeld } from '@/lib/og'
import {
  lees, lichtjaarTekst, lijktOpAarde, maxHoogte, methodeSleutel, nieuwsteJaar, perJaar, sorteer,
  type Dataset, type MethodeSleutel,
} from '@/lib/exoplaneten'

/* De samenvatting wordt tijdens de build uit de dataset gehaald: zo staan de
   kerncijfers en de tijdlijn al in de HTML, ook voor zoekmachines. */
function samenvatting(): Samenvatting {
  const data = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/data/exoplaneten.json'), 'utf8')) as Dataset
  const ps = lees(data)
  const nieuwJaar = nieuwsteJaar(ps)
  const dichtst = sorteer(ps, 'afstand')[0]
  const methodes = { transit: 0, wiebel: 0, lens: 0, foto: 0, overig: 0 } as Record<MethodeSleutel, number>
  for (const p of ps) methodes[methodeSleutel(p.methode)]++
  const oog = new Set(ps.filter(p => p.vmag != null && p.vmag <= 5.5 && (maxHoogte(p.dec) ?? -1) >= 15).map(p => p.ster))
  return {
    totaal: ps.length,
    bijgewerkt: data.bijgewerkt,
    nieuwJaar,
    nieuwAantal: ps.filter(p => p.jaar === nieuwJaar).length,
    dichtst: { naam: dichtst.naam, afstand: lichtjaarTekst(dichtst.parsec) },
    aardachtig: ps.filter(lijktOpAarde).length,
    bloteOog: oog.size,
    methodes,
    jaren: perJaar(ps),
  }
}

export const metadata: Metadata = {
  title:       'Exoplaneetzoeker: alle planeten bij andere sterren',
  description: 'Zoek tussen alle bevestigde exoplaneten uit het NASA Exoplanet Archive. Vergelijk ze met de aarde, zie hoe ze gevonden zijn en ontdek welke sterren met planeten je vanuit Nederland zelf kunt zien.',
  alternates:  { canonical: '/leren/exoplaneten/' },
  openGraph: {
    images:      ogBeeld(),
    title:       'Exoplaneetzoeker — NightGazer',
    description: 'Alle bevestigde planeten bij andere sterren, rustig uitgelegd. Met de sterren die je zelf kunt zien.',
    url:         '/leren/exoplaneten/',
  },
}

export default function Page() {
  return <Exoplaneten sv={samenvatting()} />
}
