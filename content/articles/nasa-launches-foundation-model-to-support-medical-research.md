---
title: "NASA geeft AI-model vrij dat onderzoekt hoe de ruimte ons lichaam verandert"
excerpt: "NASA heeft BridgeRNA uitgebracht, een opensource foundation model dat is getraind op genetische gegevens van mensen en muizen, waaronder data van experimenten in de ruimte. Het model moet onderzoekers helpen voorspellen hoe astronauten reageren op ruimtevaart, maar is ook bruikbaar voor medisch onderzoek op aarde, bijvoorbeeld naar kanker."
category: "missies"
author: "Redactie NightGazer"
publishedAt: "2026-12-02T04:27:20.884Z"
featured: false
tags: []
source: "NASA"
sourceUrl: "https://science.nasa.gov/science-research/biological-foundation-model-open-source/"
imageUrl: "https://assets.science.nasa.gov/content/dam/science/cds/ai-for-science/Bridge-video-still.jpg/jcr:content/renditions/cq5dam.web.1280.1280.jpeg"
imageAlt: "NASA Launches Foundation Model to Support Medical Research"
imageCredit: "NASA"
kernpunten: ["NASA heeft BridgeRNA vrijgegeven, een opensource AI-model getraind op genexpressiedata van mensen en muizen, inclusief ruimtevaartexperimenten.","Het model moet helpen voorspellen hoe astronauten reageren op straling en gewichtloosheid tijdens missies naar de Maan en Mars.","In tests presteerde BridgeRNA beter dan andere modellen, ook bij het voorspellen van overlevingsrisico bij kanker."]
kerncijfers: [{"waarde":"70","eenheid":"procent","label":"weggelaten data in test"},{"waarde":"0,90","eenheid":"","label":"behaalde correlatie genexpressie"},{"waarde":"21 van de 32","eenheid":"kankersoorten","label":"betere overlevingsvoorspelling"}]
citaat: {"tekst":"Het geeft de data een nieuw leven.","wie":"Walter Alvarado, wetenschapper bij NASA Ames en maker van BridgeRNA"}
---

Wie maandenlang in de ruimte verblijft, krijgt te maken met spierafbraak, botverlies en straling. Om beter te begrijpen wat dat met het menselijk lichaam doet, heeft NASA een nieuw hulpmiddel gebouwd: BridgeRNA, een machine learning-model dat is getraind op enorme hoeveelheden biologische gegevens. Het model is vrij beschikbaar, zodat iedere onderzoeker ermee aan de slag kan, of het nu gaat om astronauten of om patiënten op aarde.

BridgeRNA is te downloaden via het platform Hugging Face en de volledige code staat op GitHub. Daarnaast heeft NASA een visualisatieportaal ingericht waar gebruikers het model op het niveau van afzonderlijke monsters kunnen verkennen.

## Wat is een foundation model?

Een foundation model is een AI-model dat eerst wordt getraind op een gigantische hoeveelheid ongelabelde gegevens. Daardoor leert het zelf patronen herkennen die mensen gemakkelijk over het hoofd zien. Vervolgens kan het met veel kleinere, wel gelabelde datasets worden bijgeschaafd voor een specifieke taak.

BridgeRNA draait om genexpressie: welke genen in een cel of weefsel actief zijn en in welke mate. Het model werd getraind op bijna een miljoen monsters van mensen en muizen. De gegevens kwamen uit NASA's Open Science Data Repository, met resultaten van biologische experimenten in de ruimte en van vergelijkbare proeven op aarde, uit de Gene Expression Omnibus van de Amerikaanse National Institutes of Health (bewerkt via ARCHS4) en uit andere openbare bronnen. De rekenkracht kwam van de NASA Advanced Supercomputing-faciliteit op het Ames Research Center in Californië.

Doordat zowel menselijke als muizengegevens zijn gebruikt, kan het model helpen bevindingen bij muizen te vertalen naar mensen. Dat is belangrijk, want proefdieronderzoek in de ruimte is veel vaker mogelijk dan onderzoek met astronauten.

## Sterke resultaten in tests

Het NASA-team zette BridgeRNA in een reeks proeven af tegen andere modellen. In één test kreeg het tumorprofielen voorgeschoteld waarvan bewust gegevens waren weggelaten. Zelfs toen 70 procent van de data ontbrak, bleef de correlatie tussen voorspelde en gemeten genexpressie bijna 0,90, waarbij 1,0 een perfecte overeenkomst betekent. Daarmee presteerde het beter dan de andere geteste modellen, waaronder een model dat meer dan drie keer zo groot was.

In een tweede test moest het model het overlevingsrisico van patiënten met verschillende vormen van kanker voorspellen. Vergeleken met twee andere methoden scoorde BridgeRNA bij 21 van de 32 kankersoorten beter dan minstens één van beide, en bij acht soorten beter dan allebei.

„BridgeRNA helpt patronen te vinden in datasets, ook al zijn die experimenten onafhankelijk van elkaar uitgevoerd, om betere inzichten boven water te krijgen”, zegt maker Walter Alvarado, wetenschapper bij NASA Ames. „Het geeft de data een nieuw leven.”

## Van ruimtestation naar ziekenhuis

NASA ziet het model vooral als hulpmiddel bij de voorbereiding op langdurige missies naar de Maan en Mars. Zo zou het onderzoek als AVATAR kunnen versnellen, waarin zogeheten organ chips, kleine kweeksystemen die menselijke organen nabootsen, worden blootgesteld aan straling en gewichtloosheid. Omdat er maar beperkt gelegenheid is voor experimenten in de ruimte, kan een model dat individuele reacties voorspelt veel tijd schelen.

Matt McClure, die bij NASA's Office of the Chief Science Data Officer verantwoordelijk is voor innovatie in datawetenschap, hoopt ook op toepassingen daarbuiten: „We hopen, op basis van wat we in onze tests hebben gezien, dat BridgeRNA mogelijk nuttig kan zijn bij het vinden van nieuwe therapieën of behandelingen voor andere aandoeningen, ziekten of vormen van kanker.”

## Wat betekent dit?

BridgeRNA is het nieuwste in een reeks opensource AI-modellen die NASA op eigen data heeft getraind. Eerder verschenen al de Prithvi-modellen voor aardwetenschappen, het Surya-model voor onderzoek naar de zon en een Lunar Foundation Model, alle drie ontwikkeld samen met IBM. Met BridgeRNA breidt NASA die aanpak uit naar de biologie van de mens in de ruimte.

De gezondheid van bemanningen is een van de grootste obstakels voor verre reizen in het zonnestelsel. Juist omdat het model openbaar is, kunnen ook Europese onderzoekers, die via ESA zelf veel biologische experimenten aan boord van het ISS uitvoeren, het gebruiken om hun gegevens nieuwe betekenis te geven.
