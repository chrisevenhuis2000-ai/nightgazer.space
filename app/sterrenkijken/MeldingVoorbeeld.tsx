'use client'

/* ══════════════════════════════════════════════════════════════════════════
   MeldingVoorbeeld — zo ziet het seintje eruit, vóór je het aanzet.

   Een vergrendelscherm met de melding zoals hij echt binnenkomt: het
   NightGazer-oog als profielfoto, de titel, de tekst en de foto. De getallen
   zijn die van vanavond als die er zijn, anders een gewone heldere avond.
   De afgeronde hoeken horen bij het telefoonscherm dat hier nagetekend wordt,
   niet bij de site: de plaat eromheen blijft recht.
   ══════════════════════════════════════════════════════════════════════════ */

export function MeldingVoorbeeld({ plaats, kans, venster, zonOnder, drempel }: {
  plaats: string; kans: number; venster: string; zonOnder: string; drempel: number
}) {
  const klok = zonOnder.split(':').map(Number)
  const eerder = new Date(2026, 0, 1, klok[0] || 16, (klok[1] || 31) - 60)
  const tijd = `${String(eerder.getHours()).padStart(2, '0')}:${String(eerder.getMinutes()).padStart(2, '0')}`
  return (
    <figure className="pl-meldv" aria-label="Voorbeeld van de melding">
      <div className="pl-meldv__scherm">
        <p className="pl-meldv__klok" aria-hidden="true">{tijd}</p>
        <p className="pl-meldv__dag" aria-hidden="true">een uur voor zonsondergang</p>
        <div className="pl-meldv__kaart">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/meldingen/icoon-192.png" alt="" width={38} height={38} className="pl-meldv__ico" />
          <div className="pl-meldv__tekst">
            <p className="pl-meldv__app"><span>NightGazer</span><span>nu</span></p>
            <p className="pl-meldv__titel">Vanavond helder boven {plaats}</p>
            <p className="pl-meldv__body">
              {kans}% kans op een heldere hemel, het best van {venster}. Zon onder om {zonOnder}. Tik voor wat je vanavond ziet.
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/meldingen/heldere-avond.jpg" alt="" className="pl-meldv__foto" width={512} height={256} loading="lazy" />
          <p className="pl-meldv__actie">Wat zie ik vanavond?</p>
        </div>
      </div>
      <figcaption>
        <ol className="pl-meldv__stappen">
          <li><span><b>Een uur voor zonsondergang</b> kijken we op jouw plek naar KNMI, DWD en MET Norway.</span></li>
          <li><span><b>Boven {drempel}%?</b> Dan krijg je één seintje. Daaronder: niets, ook geen &lsquo;helaas&rsquo;.</span></li>
          <li><span><b>Tik erop</b> en je ziet wat je vanavond kunt zoeken, met een zoekkaart.</span></li>
        </ol>
      </figcaption>
    </figure>
  )
}
