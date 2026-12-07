// Echte beelden van NASA (images.nasa.gov, publiek domein) voor de tracker.

const A = 'https://images-assets.nasa.gov/image/'
const u = (id: string, maat: 'medium' | 'large' | 'small' | 'orig') => `${A}${id}/${id}~${maat}.jpg`

export type Beeld = { src: string; alt: string; onderschrift: string; credit: string; passend?: boolean; kleur?: boolean }

export const BEELD = {
  populatie: { src: u('PIA15627', 'medium'), alt: 'Een wolk van stipjes rond een gele zon, van opzij gezien', onderschrift: 'Aardscheerders van opzij gezien, zoals de NEOWISE-telescoop ze telde. Blauw: gewone aardscheerders, oranje: de potentieel gevaarlijke. De zon staat in het midden.', credit: 'NASA/JPL-Caltech', kleur: true },
  eros: { src: u('PIA02470', 'orig'), alt: 'De langwerpige, okergele planetoïde Eros', onderschrift: 'Eros, 34 km lang, gefotografeerd door de NEAR Shoemaker-sonde (2000).', credit: 'NASA/JPL/JHUAPL', passend: true },
  idaMathilde: { src: u('PIA02494', 'orig'), alt: 'Twee grijze planetoïden naast elkaar', onderschrift: 'Twee heel verschillende planetoïden: Mathilde (links) en Eros, allebei vastgelegd door NEAR Shoemaker.', credit: 'NASA/JPL/JHUAPL', passend: true },
  apophis: { src: u('PIA24168', 'medium'), alt: 'Korrelige radarbeelden van Apophis', onderschrift: 'Apophis in maart 2021, gezien met de radarschotel van Goldstone. Zo ‘zien’ we de meeste aardscheerders: als radarecho.', credit: 'NASA/JPL-Caltech, NSF/AUI/GBO', passend: true },
  phaethon: { src: u('PIA22185', 'small'), alt: 'Raster van radarbeelden van Phaethon', onderschrift: 'Phaethon draait rond, vastgelegd met de Arecibo-radar in december 2017.', credit: 'NASA/Arecibo/USRA/UCF', passend: true },
  bennu: { src: u('NHQ202309240003', 'medium'), alt: 'Een zwarte capsule in de woestijn van Utah', onderschrift: 'De capsule met gruis van Bennu, net geland in Utah op 24 september 2023.', credit: 'NASA/Keegan Barber' },
  dart: { src: u('PIA25329', 'medium'), alt: 'Illustratie van de DART-sonde vlak voor de planetoïde Dimorphos', onderschrift: 'Illustratie van DART vlak voor de inslag op Dimorphos, 26 september 2022.', credit: 'NASA/Johns Hopkins APL/Steve Gribben' },
  beringzee: { src: u('PIA22825', 'orig'), alt: 'Satellietbeelden van wolken met een donkere streep: de schaduw van een meteoorspoor', onderschrift: 'Een vuurbol boven de Beringzee op 18 december 2018, gezien door de NASA-satelliet Terra. Het donkere streepje is de schaduw van het spoor op de wolken. Energie: zo’n 173 kiloton.', credit: 'NASA/GSFC/LaRC/JPL-Caltech, MISR-team' },
  krater: { src: u('iss074e0208832', 'medium'), alt: 'Een ronde krater in de woestijn van Arizona, gezien vanuit de ruimte', onderschrift: 'Meteor Crater in Arizona, gezien vanuit het ISS: 1,2 km breed, geslagen door een ijzeren rots van ongeveer 50 meter.', credit: 'NASA' },
} satisfies Record<string, Beeld>

/** Foto per bekende planetoïde (sleutel = SBDB-nummer). */
export const BEELD_VAN: Record<string, Beeld> = {
  '99942': BEELD.apophis,
  '101955': BEELD.bennu,
  '65803': BEELD.dart,
  '433': BEELD.eros,
  '3200': BEELD.phaethon,
}
