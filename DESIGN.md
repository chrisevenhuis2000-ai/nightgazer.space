# Design — NightGazer

<!-- Written from the /staging build, now live on all six surfaces. The
     shared chrome lives in app/_plate/ (shared.tsx, Instruments.tsx, plate.css). -->

## World

**The photographic plate archive.** Content is not a feed of cards; it is a
collection of plates, each with a number, an exposure date, and an archivist's
marks. The interface is the archive's own furniture: emulsion grounds,
hairline rules, printed envelope fields, edge fiducial rulers, corner
registration marks. Live instruments are readouts printed over the plate.

What this refuses: the dark-space hero photo with glowing neon accents, and
the card grid as page structure. 839 articles are a ruled ledger.

## Colour

The existing NightGazer palette, re-cast in archive roles.

| Token | Value | Role |
|---|---|---|
| `--pl-ground` | `#0E1022` | The archive drawer. Page ground; the void between sections. |
| `--pl-plate` | `#15182F` | The emulsion field. Every plate and cell. |
| `--pl-plate-2` | `#1A1D38` | Raised emulsion: hover, empty figures. |
| `--pl-plate-lift` | `#1F2340` | Pressed/active surface. |
| `--pl-rule` | `#272C50` | **The only elevation device.** 1px, no shadows. |
| `--pl-rule-soft` | `#1E2240` | Interior divisions inside one plate. |
| `--pl-ink` | `#EEF2FB` | Primary text. |
| `--pl-ink-2` | `#9AA6C8` | Body and secondary. 7.2:1. |
| `--pl-ink-3` | `#868EB4` | Printed field labels, timestamps, credits. 5.1:1 on the darkest hover ground. |
| `--pl-mark` | `#378ADD` | **Chinagraph blue. Reserved by law.** |
| `--pl-act` | `#3DCFDF` | **Interactive only. Reserved by law.** 9.3:1. |
| `--pl-orbit` | `#185FA5` | Structural brand blue: lit fiducials, meters, loupe. |
| `--pl-stamp` | `#B5D4F4` | Provenance: plate numbers, focus rings, action rules. |
| `--pl-good` | `#4FD39B` | Conditions good, answer correct. |
| `--pl-warn` | `#E0685A` | Conditions poor, answer wrong, launch failed. |

### Two reserved colours, two questions

The palette answers two different questions with two sibling blues, and
neither may answer the other's.

**`--pl-mark` (#378ADD) — "is this changing?"** Live, perishable values only:
tonight's score, cloud cover, ISS coordinates, a countdown, today's APOD date,
the ring around the best night on `/sterrenkijken`. Never a link, a border, a hover state, or
decoration.

**`--pl-act` (#3DCFDF) — "does this respond to me?"** Interactive affordance
only: buttons, the active topic tab, the pressed quick filter, the read-link
rule, hovered row and card titles, the current nav item's underline, the focus
ring. Never a data value.

Both are mechanically checkable. No element outside `.pl-live` may compute to
`rgb(55, 138, 221)`; verified at 0. Every interactive element must reach
`rgb(61, 207, 223)` in at least one state; verified across buttons, tabs,
segmented controls, tags and read links.

`.pl button` must **not** set `color: inherit` — it out-specifies every
single-class button rule and silently strips the interactive colour.

Besides those two, exactly two semantic colours exist (`--pl-good`,
`--pl-warn`). A category, an agency, or a reading level never gets its own
colour — that is what marks are for.

### Contrast

Audited on the rendered page, not on intent: every text node in `.pl` is
checked against its composited background at its real font size and weight,
against 4.5:1 (3:1 for large text). **0 failures at both 1440px and 390px.**
Re-run it after any colour change. Three things it caught that intent missed:
`--pl-ink-3` at 4.17:1, white on `#378ADD` in the global skip link at 3.21:1,
and the chinagraph blue at 4.26:1 on a translucent tooltip ground.

## Type

- **Archivo** (400/500/600/700/800) carries everything. One face, because
  one condensed grotesk did all the work on a real plate envelope.
- **JetBrains Mono** for measurement only: coordinates, times, counts,
  magnitudes, plate numbers. `font-variant-numeric: tabular-nums`. Never as
  a costume for "technical".
- Printed label (`.pl-label`): 11px, 600, `0.2em` tracking, uppercase. Every
  region and every control carries one.
- Display: `clamp(1.85rem, 3.3vw, 2.95rem)`, weight 800, tracking `-0.032em`,
  `text-wrap: balance`. Tracking floor is `-0.04em`.
- Body measure 54–68ch, `text-wrap: pretty`.

## Form

- **Radius 0 everywhere.** A glass plate has square corners. Depth comes from
  corner registration marks (`.pl-plate::before/::after`), not rounding.
- **Elevation declared once.** A 1px rule or nothing. No card shadows, no
  border-plus-shadow ghost cards.
- **State is a mark, not a hue.** Reading level is a three-step ladder
  (`.pl-ladder`); mission status is a filled or open square (`.pl-status`).
- **No nested cards.** Sections sit in deliberate voids of ground. `.pl-stack`
  owns every vertical gap so no two paddings can add up.
- **Icons are authored SVG**, one 1.25 stroke, in `Instruments.tsx` (`Ico`).
  No icon library, no emoji standing in for an icon. Mission `icon` emoji
  from `missions.json` are deliberately not rendered.
- **Images get one art direction.** `.pl-emulsion` applies a silver-gelatin
  grade pulled toward the brand blue. Exception: `.pl-emulsion--map`, because
  a map is a diagram and legibility beats art direction. Second exception: `.pl-emulsion--kleur` on
  /gidsen/noorderlicht, because there the colour of the aurora is the information.

## The hero

Depth is one `.pl-firstview__glow` layer: two deep-blue radial fields
(`--pl-orbit` at 30%, `--pl-mark` at 13%) anchored where the headline sits,
painted under the dark overlay so the display type lifts without the text
contrast moving. **No purple** — a blue-to-purple hero gradient is the single
most common generated-UI fingerprint, and the palette does not contain it.

Two actions, one primary: `.pl-cta__primary` ("Vannacht kijken" →
`/sterrenkijken`) in solid `--pl-act` with **dark** ink `#06131A` at 10:1,
because white on that cyan is 1.88:1. Secondary is a quiet ruled link
("Laatste updates" → the archive anchor). Both are 44px tall. The primary
points at `/sterrenkijken` rather than the live bar, since that bar is already
visible 100px below — a CTA that scrolls to what you can already see is not a
next step.

## Wayfinding and entry points

- **Quick bar** under the header: a search trigger (dispatches
  `nightgazer:search-open`, which `useSearchModal` listens for, so the whole
  site now has a clickable search) plus hashtag quick filters. Every tag
  matches on category **or** title keywords, and a tag resolving to zero
  articles is not rendered — no decorative filters.
- The quick tag narrows the archive pool first; the topic tabs filter within
  it, and the tab counts follow the narrowed pool so no tab promises rows the
  active tag already excluded.
- **Ticker** between the lead plate and the mission rail, filling what was an
  empty band of ground. Fixed 46px lane, duplicated once for a seamless loop,
  paused on hover and focus, and degraded to a plain horizontal scroller under
  `prefers-reduced-motion`.
- **Band headers** (`.pl-band`) with a `border-top` rule mark every section
  boundary, and instrument cells sit on a cooler ground (`#171A32`) with a
  solid header strip so live instruments never read as editorial content.

## Tooltips

Data points that need interpretation carry a `.pl-tip`. The trigger is a real
`<button>`, so the explanation is reachable by keyboard, and the ISS marker is
a focusable `.pl-hotspot` with its full readout. On screens below 860px the
tooltip anchors to the instrument bar rather than its trigger, because
trigger-anchored tooltips in right-hand cells ran off the viewport.

## Layout stability

Measured, not assumed: **CLS 0.0076 desktop, 0 mobile** (budget 0.10).
Live values render into fixed-height `.pl-instr__slot` boxes, every figure has
an `aspect-ratio`, counts reserve their width with `min-width` plus
`tabular-nums`, and skeletons match the shape of what is loading.

## Motion

The budget grew from one authored moment to a small standing set, on request.
Every item is quiet enough to compose rather than compete, and each one earns
its place by carrying information.

**The authored moment**

1. **The light-box loupe** — a radial `--pl-orbit` glow follows the pointer
   across the archive ledger, lifting the emulsion locally. Gated on the
   event's `pointerType`, never on a `(pointer: fine)` media query.

**Signals — motion follows the chinagraph law: if it breathes, it is live**

2. **`.pl-dot`** breathes on a 3.4s ease, with an expanding hairline halo.
   Applied only where a value actually refreshes: the ISS feed and the
   forecast-backed instruments. Mission status stays a static mark, because
   "actief" is a state, not a ticking value.
3. **The continuous readout** (`.pl-readout`) sweeps under a live feed, so a
   live number never looks frozen.
4. **The ticker** scrolls at a constant **55 px/s**, with the duration derived
   in JS from the measured lane width (`--pl-ticker-dur`) — constant speed,
   not constant duration, so adding headlines does not speed it up. Pauses on
   hover and focus.

**Depth and place**

5. **The chinagraph ring** settles in once around the best night on
   `/sterrenkijken` — the only place the ring is used.
6. **`.pl-lift`** raises card-like surfaces exactly 2px on hover and focus,
   with a shadow tinted to the ground (`rgba(6,8,20,0.66)`) plus an
   orbit-blue rim — never generic black. Ledger rows are excluded on purpose:
   lifting a row would break the ruled grid, so rows answer with the loupe
   and a cyan title instead.
7. **`.pl-stars`** — two layers of silver grains drift across the hero on
   `translate3d` over 190s and 280s. Confined to that one block, never a
   page-wide canvas, `pointer-events: none`.

Two implementation traps, both of which bit once: a later `transition:
background` shorthand silently replaces `.pl-lift`'s transition list, and
`.pl a { color: inherit }` out-specifies `.pl-cta__primary` and turned its
dark ink white on cyan (1.88:1). Neither is visible without measuring.

No entry animation on any section: everything is visible at first paint.
`transform`, `opacity`, `box-shadow` only — no layout properties.
`prefers-reduced-motion: reduce` flattens all of it and removes the loupe.
Steady-state running animations with data loaded: 11.

## Browser surfaces

Themed, not left to the browser: `::selection`, `caret-color`, scrollbar
track and thumb (WebKit and `scrollbar-color`), focus ring
(`--pl-act`, 2px, 3px offset), tabular figures in every data column.

## Honesty rules

- A failed live feed says so (`.pl-instr__off`, `.pl-fail`) and shows no
  number. The ISS plate states outright why no last-known position is kept.
- Skeletons match the shape of what is loading.
- The advertising slot is a labelled field of the archive with its space
  reserved, not a hole punched into finished work.
- Illustrative content is labelled (the level-comparison plate says
  "voorbeeld"). No invented metrics, testimonials, or audience claims.

## Surfaces

Seven surfaces exist in this world. They share `app/_plate/shared.tsx`: the
plate header, the quick bar, the advertising field (`AdPlate`, which takes
each page's own AdSense slot and renders nothing without one), the `Ladder`
mark, `plateNo`/`img`, and `useArticles`. Anything used by more than one goes
there — a second copy is how they drift apart.

**`/` — the front page.** Mode Operate. The observer's live instruments
answer first, the reading layer follows, the ledger holds the volume.

**`/nieuws` and `/nieuws/onderwerp/[category]` — the news archive.** Mode Read. The drawer bank: the
archive is a cabinet and topics are drawers. A sticky rail on the left carries
the topic drawers and the reading-level drawers with their counts; the open
drawer fills the sheet beside it. Inside the sheet the plates step down: one
lead plate (no ring — that is reserved for `/sterrenkijken`), two half-size
plates, then the ledger.

**`/sterrenkijken` — the observing planner.** Mode Operate. The
exposure table: seven nights as rows, the factors as columns, read like an
ephemeris. A verdict panel for tonight sits beside it; the map and the
season's targets, the moon calendar and the meteor showers follow. Location
lives in its own sticky bar, in the slot the other surfaces give the quick
filters.

**`/missies` — the launch manifest.** Mode Read. The launch strip: a
time axis across 2026 where every flight with a real date is a mark. Flown
marks are shorter and quieter than planned ones; the today line divides them.
Month segments double as the window selector. Below the fleet, a register
lists every mission whose date has passed (or has no usable date), so no
detail page under `/missies/[slug]` is left without a link. It says "datum
voorbij", never "gevlogen", unless the status says more: the bot reads
`/launches/previous/` for passed dates, and then the row says "gelanceerd"
(a `lancering` delivered its payload), "afgerond" (a `missie` ended) or
"mislukt" in `--pl-warn`. Whether a success makes something `actief` is the
mission's `soort`, not its name: only a `missie` has an operational phase
and appears under "Wat er nu vliegt".

**`/missies/[slug]` — one plate from the manifest.** Mode Read. All 114
mission pages share one file, `app/missies/[slug]/MissionDetailClient.tsx`,
and until October 2026 it was the last page outside this world: its own
header with a dead mobile menu, Playfair, emoji, a page-wide star canvas and
`auto-fill` grids that left a rule-coloured filler cell beside the last item.
It now uses the shared chrome. The head is a plate with envelope fields
underneath; the description and the timeline read in `.pl-read-grid`, facts
in the margin. A field the data does not know (`Onbekend`, empty facts, a
Launch Library API address posing as "Officiële pagina") is not rendered:
an empty box reads as a fault. Envelope fields use `auto-fit`, never
`auto-fill`, so empty tracks collapse.

Every mission page carries pictures, and says where they come from. The
first image is the head's ground, the second is Fig. 1 in the reading column
after the lead paragraph, the rest form a numbered image plate (`.pl-mgal`).
Each figure has a Dutch caption, a credit and a link to its NASA source.
Curated sets live in `beeld` in `missions.json` (images.nasa.gov, handmade);
a mission without its own set borrows one from a mission with the same
vehicle and says "niet van deze vlucht zelf"; the rest get live mood images
from the NASA image search, headed "Sfeerbeeld". An artist's concept is
labelled "Impressie".

A mission with a test campaign (`campagne` in `missions.json`, Starship only)
leads with **the test log**: two lanes, booster and ship, one column per
flight, version boundaries ruled. Outcome is a mark like status: filled
`--pl-good` came back to the tower, open `--pl-good` landed controlled at sea,
filled `--pl-warn` was lost, dashed `--pl-ink-3` is not in the data yet. A
flight number missing between the log and the next planned flight is named
under the log rather than skipped. Beside the lanes sits the next flight
with the same vehicle; only a real day becomes a countdown (`.pl-live`), a
quarter stays a quarter.

**`/educatie` — learning.** Mode Read. The level ladder: the reading
level *is* the page. One choice in a sticky bar rewrites all six topics at
once, so a visitor reads across subjects at their own depth. The choice
persists in `localStorage` and matches the level switch on article pages.

Three additions (October 2026) keep a visitor on the page without turning it
into a game:

- **A figure per lesson** (`app/educatie/Figuren.tsx`, `.pl-fig`). One
  explorable per topic that shows the core idea: real orbital periods, a
  star's mass setting its life, a flat rotation curve, expansion with no
  centre, a transit dip, Newton's cannonball. Motion here is explanation.
  It ticks only while the figure is on screen, every figure has a pause
  button (WCAG 2.2.2), it starts paused under reduced motion, and SVG text
  is scaled back to real pixels with `--fk`. Below 520px a figure crops its
  own `viewBox` so the subject stays large. Data strokes use `--pl-stamp` and
  `--pl-orbit`, never `--pl-mark`: a simulation is not a live value.
- **A plate per lesson** (`lib/educatie-platen.ts`, `.pl-lplate`). One
  images.nasa.gov picture, *latent* (a dark negative) until that topic's
  question is answered right, then it develops over 1.4s. The reward is the
  content itself. This is the one delight-budget moment on the page.
- **Vandaag** (`app/educatie/Vandaag.tsx`, `.pl-today`). Daily question from
  the news, a forgiving streak (one missed day is allowed, two break it) and
  the six-plate strip. Deliberately no points, badges, confetti or
  leaderboard: there are no accounts, so a leaderboard would be fake, and
  points pull attention from the subject.

Questions refresh automatically: `scripts/educatie-quiz.js` writes
`content/educatie-quiz.json` (seven checked questions per topic per ISO week,
one per weekday, plus a daily news question). Without it the page falls back
to the fixed questions in `lib/home-content.ts`.

**`/nieuws/[slug]` — reading one plate.** Mode Read. The development strip:
the reading level is the exposure, and each paragraph comes into focus as its
rewrite lands. Marginalia carry the figures, facts and quote; progress fills a
rule under the bar; a contact strip of related plates closes the page.

One behaviour rule this surface adds:

> **Latent is a real state, not a decoration.** The rewrite calls the proxy
> per paragraph, so paragraphs genuinely arrive independently. A waiting
> paragraph is blurred but still readable in its original words; a failed one
> says so and keeps the original, because a paragraph that glows forever is a
> promise that never arrives. Three states, no fourth: developed, latent,
> failed.

One behaviour rule the education surface adds:

> **The ladder becomes the navigation.** Everywhere else the three-step
> ladder is a mark that reports a level. Here it is the control that sets
> one, and it carries the same three steps, so the mark a reader learned to
> recognise on a plate is the thing they press.

Two behaviour rules the missions surface adds:

> **Only a real date earns a position.** An axis places things, and a
> placement is a claim. Launch Library hands back "no earlier than December"
> as 31 December, so 37 of 51 upcoming flights share one day. Drawing them
> would invent a rush that does not exist. They are counted in the strip's
> foot and labelled in the list instead — the month is real, the day is not.

> **The strip answers the list.** Hovering a flight lights its mark on the
> axis, and hovering a mark lights its flight. The three dated flights lead
> the page, so they take part too — without them the link pointed at nothing,
> since the ledger rows are the ones with no fixed date and therefore no mark.

Two behaviour rules the mission plate adds:

> **A lane answers its row.** Hovering a flight row lights its column in the
> lanes and the reverse, the same contract as the strip and the list on
> `/missies`. It is set by a mouse only (`pointerType === 'mouse'`): on touch a
> hover sticks after a tap. On a narrow screen the lanes scroll and open at
> the newest flight, with the lane labels pinned.

> **"Onbekend" is not an outcome.** The test log says "nog niet ingevuld" for
> a flight whose result is not in the data. It never infers success from a
> status of `voltooid`, which for a launch only means it went up.

One behaviour rule the stargazing surface adds:

> **A moon mark sits on one day.** The calendar marks new and full moon only
> on the day the moment actually falls, not on every day that rounds to that
> phase — rounding to eight phases would mark four. The phase is the mean
> cycle, and the sheet says so: it can be a day off the almanac.

> **The best night wears the chinagraph ring.** A hand-drawn ellipse circles
> the winning row. This is the only ring on the site: the lead plates on `/`,
> `/nieuws` and `/missies` used to carry one too, and lost it — a ring on every
> lead stopped meaning anything. The ring marks the one thing that matters,
> never more than one.
> When no night clears "matig", nothing is ringed and the page says so —
> pointing at a best-of-bad would be a lie told with a mark.

One behaviour rule the news surface adds:

> **An open drawer slides out of the cabinet.** `padding-left` moves from 18px
> to 24px and a 2px `--pl-act` grip appears on the leading edge. It is a
> position and a grip, never a coloured badge — the same reason reading level
> is a ladder and mission status is a filled square.

Filters compose in one direction: the quick tag narrows the pool, then the
drawer and the level filter within it. Every count follows the narrowed pool,
so no drawer ever promises rows an active filter has already excluded. The
empty state names both active filters rather than shrugging.

## Measurement scales

Bortle class and meteor-shower quality are drawn as filled blocks
(`.pl-bortle`, `.pl-rate`), not stars or coloured badges — same reason
reading level is a ladder. The one exception is the dark-sky map's markers,
which keep a four-step colour ramp: a map with a legend is the single place
on this site where a colour scale carries a measurement rather than a
category, and `DarkSkyMap` is shared with the live page.

## Map tiles

`DarkSkyMap` renders OpenStreetMap tiles under `.ng-tiles-dark`
(`app/globals.css`), a CSS `invert + hue-rotate` that turns the light OSM
basemap into a dark one. CARTO's Dark Matter tiles, which this used before,
now stamp "API KEY REQUIRED" across every tile regardless of referer — the
map was broken in production and nobody had noticed. Do not go back without
a key.

The light-pollution overlay was broken too, and more quietly: its old path
404'd after the project moved, and the dataset stops at zoom 6 while the map
opens at zoom 7, so the layer had never rendered at the default view. It now
points at `image_tiles/tiles2025/tile_{z}_{x}_{y}.png` with
`maxNativeZoom: 6`, which lets Leaflet upscale the deepest real tile instead
of requesting ones that do not exist.

Its colour ramp is kept — that ramp *is* the answer to "waar is het donker",
and it is the second and last place a colour scale is allowed on this site.
But it is held at `opacity: 0.42` under `.ng-lp-overlay`
(`saturate(0.7) brightness(0.92)`), because at full strength it turned the
map into a rainbow poster in a world that is otherwise dark and quiet. The
data leads; it does not shout.

## Launch-date precision

`lib/mission-schedule.ts` splits every launch into `dag`, `maand` or `jaar`
precision. Of the 51 upcoming flights, 4 have a real day, 10 only a month,
37 only a year. Launch Library encodes an unscheduled flight as the last day
of its NET window, and `scripts/update-missions.js` was dropping the
`net_precision` field that says so. It now records it, so a later run can
read the real value instead of `inferPrecision()`'s month-end heuristic.

The axis reaches back to 1 January of the current year because the 32 flown
missions all carry exact dates — that is where the actual cadence lives.
Without them the strip showed four marks and implied nothing was happening,
in a year with 27 launches already behind it.

## Flat is usually opting out

The news sheet read as machine-made, and the reason was not that the system
is dull. It was that this one surface quietly skipped the system's strongest
moves: no lead plate, no chinagraph ring, no change of pace — row one weighed
exactly as much as row twenty. Every other surface leads with something.

The fix used nothing new: the homepage's lead-plate device, the existing
ladder, meta and read-link parts. (The ring it borrowed back then has since
gone from every lead plate; it now lives only on the best night.)
Only the arrangement changed — one lead, two seconds, then the ledger — plus
a cascade tied to the real act of pulling a drawer open. When a section reads
flat, check what its neighbours do that it does not before reaching for a new
effect.

## Scrims over light images

`.pl-emulsion::after` uses `mix-blend-mode: color`, which shifts hue but not
luminance. Many articles carry a logo on a white field rather than a
photograph, and those stayed blazing white in a dark page. Figures that can
receive any source image get a second layer — a plain dark gradient — so a
white logo sits down and the plate number has something to read against.
Small thumbnails also use `.pl-emulsion--sm`: the same grade at 0.26 grayscale
instead of 0.52, because the treatment that reads as art direction at 860px
turns a logo at 150px into grey mush.

## Specificity traps

Four times now a base rule has silently eaten a component rule, always the
same shape — the fourth was `.pl button { font: inherit }` making button
drawers 15px next to 13px link drawers, fixed with `.pl button.pl-drawer`.
The first three: `.pl a { color: inherit }` overrode `.pl-cta__primary`'s dark ink,
`.pl button { color: inherit }` overrode `.pl-btn` and `.pl-tag`, and
`.pl figure { margin: 0 }` overrode `.pl-read-fig`'s spacing so the headline
and its image touched. A two-class base selector beats a one-class component
selector, and nothing warns you. When a component rule appears not to apply,
check the base block first.

## Column balance

A two-column plate only works when the columns are within reach of each
other. On the education page the seven glossary terms sat stacked in the side
column, making it 639px tall against a 240px text column — 371 to 423px of
dead space at *every* level, because the Pro text is only 388 characters
against Beginner's 271. Longer prose was never going to fill it.

Glossary terms moved under the text as a chip row with one shared definition
panel; the side column kept the facts and sources. Dead space fell to 26–78px
and the plate from 639px to 363px. Measure both columns before assuming more
text will close a gap.

## Content truth the design depends on

`scripts/generate-index.js` derives an excerpt from the article body when the
frontmatter has none. Before this, 521 of 873 articles (60%) had an empty
`excerpt`, so most cards and every ledger row rendered a headline with no
context. The derivation is the first paragraph, markdown stripped, cut on a
word boundary — it invents nothing. Any surface showing an excerpt should
still guard on `excerpt?.trim()`, because an article with an empty body would
produce an empty one.

Known and unresolved: titles and excerpts arrive in English from the NASA and
ESA feeds while the product promises Dutch. Surfacing excerpts made this more
visible; it is a content-pipeline question, not a design one.

## Layout notes worth keeping

`.pl-stack` must declare `grid-template-columns: minmax(0, 1fr)` and `.pl-wrap`
must set `width: 100%`. With an implicit `auto` track, the items' min-content
floor (`width:100%` plus `max-width`) blew every section out to 1320px on all
viewports. Both lines are load-bearing.

Breakpoints: 1080 (instrument bar to 3 columns, banks collapse, lead plate
stacks), 860 (nav to hamburger, ledger rows to two columns), 620 (instrument
bar to 2 columns, banks to one).
