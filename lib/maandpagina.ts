/* De pagina "Sterrenhemel <maand>" die nu geldt, voor een link vanaf
   /sterrenkijken en de hemelkalender. Gekozen op het moment van de build
   (gelijk op server en in de browser), zodat er na de maand geen oude link
   blijft staan. Nieuwe maand: regel toevoegen. */
const PAGINAS = [
  { slug: 'sterrenhemel-januari-2027', titel: 'Sterrenhemel januari 2027', tot: '2027-02-01T00:00:00+01:00' },
]

export function maandpagina(): { slug: string; titel: string } | null {
  const nu = Number(process.env.NEXT_PUBLIC_GEBOUWD) || Date.now()
  return PAGINAS.find(p => nu < Date.parse(p.tot)) ?? null
}
