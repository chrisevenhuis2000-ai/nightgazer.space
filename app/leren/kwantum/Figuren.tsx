'use client'

/* ══════════════════════════════════════════════════════════════════════════
   Figuren bij de leertool kwantummechanica — /leren/kwantum

   Zes figuren, één per hoofdstuk. Elke figuur laat het kernidee zien in
   plaats van het te vertellen: je schuift, kiest of kijkt, en de natuurkunde
   reageert. Beweging is uitleg, geen versiering:
   - de klok loopt alleen als de figuur in beeld is (IntersectionObserver);
   - elke doorlopende beweging heeft een pauzeknop (WCAG 2.2.2);
   - bij prefers-reduced-motion start alles stil; de bediening werkt gewoon.
   Getallen zijn echt uitgerekend (fotonenergie, Rydberg, Heisenberg,
   tunnelkans, Chandrasekhar) of staan met "ongeveer" erbij.

   Kleur: de vaste paletwetten uit DESIGN.md gelden. Eén uitzondering, net
   als bij het noorderlicht: in de figuren over fotonen en spectra is de
   kleur van het licht zelf de informatie, dus daar tekenen we spectrale
   kleuren (golflengteNaarKleur).
   ══════════════════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

export type Level = 'beg' | 'ama' | 'pro'
type Caption = Record<Level, string>

const r1 = (n: number) => Math.round(n * 10) / 10

const nl = (n: number, d = 0) =>
  n.toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d })

/* Deterministisch "toeval" per index: dezelfde stip staat bij elke render
   op dezelfde plek, zodat de tekening niet flikkert. */
const hash = (k: number) => {
  const x = Math.sin(k * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/* ── Golflengte → zichtbare kleur (benadering van Bruton) ── */
export function golflengteNaarKleur(nm: number, alpha = 1): string {
  let r = 0, g = 0, b = 0
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1 }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1 }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20 }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1 }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65 }
  else if (nm <= 750) { r = 1 }
  let f = 1
  if (nm < 380 || nm > 750) f = 0
  else if (nm < 420) f = 0.3 + 0.7 * (nm - 380) / 40
  else if (nm > 700) f = 0.3 + 0.7 * (750 - nm) / 50
  const c = (v: number) => Math.round(255 * Math.pow(v * f, 0.8))
  /* Onzichtbaar licht (uv, ir) krijgt de stempelkleur: "er is wel iets". */
  if (f === 0) return `rgba(181, 212, 244, ${alpha})`
  return `rgba(${c(r)}, ${c(g)}, ${c(b)}, ${alpha})`
}

/* ── Klok: loopt alleen als de figuur in beeld is en niet gepauzeerd ── */
function useFigure(animated = true) {
  const ref = useRef<HTMLElement>(null)
  const [playing, setPlaying] = useState(animated)
  const [visible, setVisible] = useState(false)
  const [narrow, setNarrow] = useState(false)
  const [t, setT] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(false)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    const ro = new ResizeObserver(() => {
      setNarrow(el.getBoundingClientRect().width < 520)
      const svg = el.querySelector('svg')
      if (!svg) return
      const w = svg.getBoundingClientRect().width
      const vw = svg.viewBox.baseVal?.width || w
      el.style.setProperty('--fk', String(vw / Math.max(w, 1)))
    })
    ro.observe(el)
    return () => { io.disconnect(); ro.disconnect() }
  }, [])

  useEffect(() => {
    if (!animated || !playing || !visible) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      setT(x => x + dt)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [animated, playing, visible])

  return { ref, t, playing, setPlaying, narrow, visible }
}

function Frame({ title, figRef, playing, onToggle, level, caption, children, controls, readout }: {
  title: string
  figRef: React.RefObject<HTMLElement>
  playing?: boolean
  onToggle?: () => void
  level: Level
  caption: Caption
  children: ReactNode
  controls?: ReactNode
  readout?: ReactNode
}) {
  return (
    <figure className="pl-fig kw-fig" ref={figRef}>
      <div className="pl-fig__head">
        <span className="pl-label">{title}</span>
        {onToggle && (
          <button type="button" className="pl-fig__play" onClick={onToggle} aria-pressed={!playing}>
            {playing ? 'Pauzeer' : 'Speel af'}
          </button>
        )}
      </div>
      <div className="pl-fig__stage">{children}</div>
      {readout && <div className="pl-fig__read">{readout}</div>}
      {controls && <div className="pl-fig__ctrl">{controls}</div>}
      <figcaption key={level}>{caption[level]}</figcaption>
    </figure>
  )
}

function Read({ k, v }: { k: string; v: ReactNode }) {
  return (
    <span className="pl-fig__cell">
      <span className="pl-label">{k}</span>
      <span className="pl-num">{v}</span>
    </span>
  )
}

function Schuif({ id, label, value, min, max, step, onChange, shown }: {
  id: string; label: string; value: number; min: number; max: number; step: number
  onChange: (v: number) => void; shown: string
}) {
  return (
    <div className="kw-schuif">
      <label htmlFor={id} className="pl-label">{label}</label>
      <input id={id} type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(+e.target.value)} aria-valuetext={shown} />
      <span className="pl-num pl-fig__val">{shown}</span>
    </div>
  )
}

function Seg<T extends string | number>({ label, opts, value, onPick }: {
  label: string; opts: { v: T; t: string; off?: boolean }[]; value: T; onPick: (v: T) => void
}) {
  return (
    <div className="kw-segrij">
      <span className="pl-label">{label}</span>
      <div className="pl-seg pl-seg--tap" role="group" aria-label={label}>
        {opts.map(o => (
          <button key={String(o.v)} type="button" aria-pressed={value === o.v}
            disabled={o.off} onClick={() => onPick(o.v)}>{o.t}</button>
        ))}
      </div>
    </div>
  )
}

/* ══ 1. Licht komt in pakketjes — het foto-elektrisch effect ══════════════ */
const UITTREE = 2.3          // eV, natrium (ongeveer)

function FotoElektrisch({ level }: { level: Level }) {
  const f = useFigure()
  const [nm, setNm] = useState(620)
  const [fel, setFel] = useState(4)
  const E = 1240 / nm
  const over = E - UITTREE
  const los = over > 0
  const vKms = los ? Math.sqrt((2 * over * 1.602e-19) / 9.109e-31) / 1000 : 0

  /* Fotonen vertrekken op vaste momenten k / rate; alles volgt uit t. */
  const rate = fel * 1.6
  const reis = 1.25
  const vlucht = 1.1
  const kNu = Math.floor(f.t * rate)
  const x0 = 92, x1 = 420
  const fot: ReactNode[] = []
  const el: ReactNode[] = []
  const kleur = golflengteNaarKleur(nm)
  for (let k = kNu; k > kNu - Math.ceil((reis + vlucht) * rate) - 2 && k >= 0; k--) {
    const age = f.t - k / rate
    const y = 72 + hash(k) * 96
    if (age < reis) {
      const x = x0 + (x1 - x0) * (age / reis)
      fot.push(
        <g key={'f' + k}>
          <line x1={x - 16} y1={y - 3.2} x2={x} y2={y} stroke={kleur} strokeWidth={1.4} opacity={0.5} />
          <circle cx={x} cy={y} r={3.2} fill={kleur} />
        </g>,
      )
    } else if (los && age < reis + vlucht) {
      const a = (age - reis) / vlucht
      const snel = 40 + Math.min(over, 3) * 75
      const ang = Math.PI + (hash(k + 7) - 0.5) * 1.3
      const x = x1 + Math.cos(ang) * snel * a * 1.6
      const yy = y + Math.sin(ang) * snel * a * 1.6
      el.push(<circle key={'e' + k} cx={x} cy={yy} r={2.6} className="kw-elektron" opacity={1 - a * 0.7} />)
    }
  }

  return (
    <Frame
      title="Licht op een plaatje natrium"
      figRef={f.ref} playing={f.playing} onToggle={() => f.setPlaying(p => !p)} level={level}
      caption={{
        beg: 'Schuif de kleur van rood naar blauw. Bij rood gebeurt er niets, hoe fel je de lamp ook zet. Vanaf groen springen er elektronen weg: elk pakketje heeft nu genoeg energie.',
        ama: 'Natrium laat een elektron los bij ongeveer 2,3 eV, dat is licht van 540 nm of korter. Zet de lamp feller en je ziet méér elektronen, maar niet snellere. Hun snelheid hangt alleen af van de kleur.',
        pro: 'E_k,max = hc/λ − W met W ≈ 2,3 eV. De weergegeven snelheid is v = √(2E_k/mₑ). Intensiteit schaalt alleen de fotonenstroom. De uittree-arbeid van natrium varieert per oppervlak met een paar tienden eV.',
      }}
      readout={<>
        <Read k="Energie per foton" v={`${nl(E, 2)} eV`} />
        <Read k="Drempel natrium" v={`≈ ${nl(UITTREE, 1)} eV`} />
        <Read k="Elektronen" v={los ? `ja, tot ${nl(Math.round(vKms / 10) * 10)} km/s` : 'geen enkele'} />
      </>}
      controls={<>
        <Schuif id="kw-nm" label="Kleur" value={nm} min={380} max={720} step={2} onChange={setNm}
          shown={`${nl(nm)} nm`} />
        <Schuif id="kw-fel" label="Helderheid" value={fel} min={1} max={10} step={1} onChange={setFel}
          shown={`${fel} / 10`} />
      </>}
    >
      <svg viewBox="0 0 560 240" role="img"
        aria-label={`Een lamp schijnt licht van ${Math.round(nm)} nanometer op een plaatje natrium. ${los ? 'Er springen elektronen uit het metaal.' : 'Er komen geen elektronen vrij.'}`}>
        {/* Lamp */}
        <rect x="30" y="92" width="44" height="56" className="kw-lamp" />
        <rect x="74" y="104" width="12" height="32" fill={kleur} opacity={0.35 + fel * 0.05} />
        <text x="52" y="172" textAnchor="middle" className="pl-fig__t">Lamp</text>
        {fot}
        {el}
        {/* Metaal */}
        <rect x={x1} y="46" width="22" height="148" className="kw-metaal" />
        <text x={x1 + 11} y="214" textAnchor="middle" className="pl-fig__t">Natrium</text>
        {/* Spectrumbalkje met de drempel */}
        <g transform="translate(470 52)">
          {Array.from({ length: 35 }, (_, i) => {
            const w = 380 + i * 10
            return <rect key={w} x={0} y={(w - 380) * 0.4} width={14} height={4.2} fill={golflengteNaarKleur(w)} />
          })}
          <line x1={-4} x2={20} y1={(539 - 380) * 0.4} y2={(539 - 380) * 0.4} className="kw-drempel" />
          {!f.narrow && <text x={24} y={(539 - 380) * 0.4 + 3.5} className="pl-fig__t">Drempel</text>}
          <polygon points={`-6,${(nm - 380) * 0.4 - 4} 0,${(nm - 380) * 0.4 + 2} -6,${(nm - 380) * 0.4 + 8}`} className="kw-wijzer" />
        </g>
      </svg>
    </Frame>
  )
}

/* ══ 2. Eén deeltje, twee spleten ════════════════════════════════════════ */
const sinc = (x: number) => (Math.abs(x) < 1e-6 ? 1 : Math.sin(x) / x)
function kansOp(y: number, meet: boolean) {
  const env = sinc(Math.PI * 0.95 * y) ** 2
  if (meet) return 0.5 * (sinc(Math.PI * 0.95 * (y - 0.06)) ** 2 + sinc(Math.PI * 0.95 * (y + 0.06)) ** 2)
  return Math.cos(Math.PI * 4.2 * y) ** 2 * env
}
function trek(meet: boolean): number {
  for (let i = 0; i < 400; i++) {
    const y = Math.random() * 2 - 1
    if (Math.random() < kansOp(y, meet)) return y
  }
  return 0
}

const BINS = 60
function DubbeleSpleet({ level }: { level: Level }) {
  const f = useFigure()
  const [meet, setMeet] = useState(false)
  const [snel, setSnel] = useState(false)
  const hits = useRef<{ y: number; x: number }[]>([])
  const vlucht = useRef<{ start: number; y: number; spleet: number } | null>(null)
  const volgende = useRef(0)
  const [, rerender] = useState(0)

  const wis = useCallback(() => { hits.current = []; vlucht.current = null; volgende.current = 0; rerender(n => n + 1) }, [])
  useEffect(() => { wis() }, [meet, wis])

  /* Stap de simulatie naar de huidige t. */
  const t = f.t
  const FLY = 1.3
  if (snel) {
    vlucht.current = null
    if (volgende.current < t - 1) volgende.current = t
    while (volgende.current <= t && hits.current.length < 6000) {
      hits.current.push({ y: trek(meet), x: Math.random() })
      volgende.current += 1 / 90
    }
  } else {
    if (vlucht.current && t - vlucht.current.start >= FLY) {
      hits.current.push({ y: vlucht.current.y, x: Math.random() })
      vlucht.current = null
      volgende.current = t + 0.25
    }
    if (!vlucht.current && t >= volgende.current && hits.current.length < 6000) {
      vlucht.current = { start: t, y: trek(meet), spleet: Math.random() < 0.5 ? -1 : 1 }
    }
  }

  const H = 240, cy = 120, half = 92
  const bx = 190, sx = 400
  const sp = 30                      // halve afstand tussen de spleten
  const telling = new Array(BINS).fill(0)
  for (const h of hits.current) telling[Math.min(BINS - 1, Math.floor((h.y + 1) / 2 * BINS))]++
  const top = Math.max(4, ...telling)

  const v = vlucht.current
  let vliegend: ReactNode = null
  if (v) {
    const a = (t - v.start) / FLY
    if (a < 0.42) {
      const x = 40 + (bx - 40) * (a / 0.42)
      vliegend = <circle cx={x} cy={cy} r={3.4} className="kw-foton" />
    } else if (meet) {
      const b = (a - 0.42) / 0.58
      const y0 = cy + v.spleet * sp
      const y1 = cy + v.y * half
      vliegend = <>
        <circle cx={bx + (sx - bx) * b} cy={y0 + (y1 - y0) * b} r={3.4} className="kw-foton" />
        <circle cx={bx} cy={y0} r={9} className="kw-meter-flits" opacity={Math.max(0, 1 - b * 3)} />
      </>
    } else {
      /* Niet gemeten: we tekenen de kansgolf, geen baan. */
      const b = (a - 0.42) / 0.58
      const r = b * (sx - bx)
      vliegend = <>
        {[-1, 1].map(s => [0, 1, 2].map(i => {
          const rr = r - i * 16
          if (rr <= 2) return null
          return <path key={s + '-' + i}
            d={`M ${bx + rr * Math.cos(-1.1)} ${cy + s * sp + rr * Math.sin(-1.1)} A ${rr} ${rr} 0 0 1 ${bx + rr * Math.cos(1.1)} ${cy + s * sp + rr * Math.sin(1.1)}`}
            className="kw-golf" opacity={(1 - b) * (1 - i * 0.3)} />
        }))}
      </>
    }
  }

  return (
    <Frame
      title="Fotonen door twee spleten"
      figRef={f.ref} playing={f.playing} onToggle={() => f.setPlaying(p => !p)} level={level}
      caption={{
        beg: 'Kijk eerst een tijdje naar losse fotonen. Elk foton is één stipje. Zet daarna op "snel": uit al die losse stipjes groeien strepen. Zet dan de meter aan en kijk wat er met de strepen gebeurt.',
        ama: 'Zonder meter gaat de kansgolf van elk foton door beide spleten en interfereert met zichzelf: streepjes. Met meter weet je de route en houd je één brede vlek over. De stippen zijn hier willekeurig getrokken uit de echte kansverdeling.',
        pro: 'Zonder meting: P(y) ∝ cos²(πdy/λL) · sinc²(πay/λL). Met padinformatie verdwijnt de kruisterm en wordt P(y) ∝ |ψ₁|² + |ψ₂|². In het figuur zijn d, a, λ en L zo gekozen dat er zo’n negen strepen zichtbaar zijn.',
      }}
      readout={<>
        <Read k="Fotonen op het scherm" v={nl(hits.current.length)} />
        <Read k="Meter bij de spleten" v={meet ? 'aan' : 'uit'} />
      </>}
      controls={<>
        <Seg label="Tempo" value={snel ? 's' : 'l'} onPick={v => setSnel(v === 's')}
          opts={[{ v: 'l', t: 'Eén voor één' }, { v: 's', t: 'Snel' }]} />
        <Seg label="Meter" value={meet ? 'a' : 'u'} onPick={v => setMeet(v === 'a')}
          opts={[{ v: 'u', t: 'Uit' }, { v: 'a', t: 'Aan' }]} />
        <button type="button" className="pl-btn" onClick={wis}>Wis scherm</button>
      </>}
    >
      <svg viewBox={`0 0 560 ${H}`} role="img"
        aria-label={`Twee-spletenproef. ${hits.current.length} fotonen aangekomen. ${meet ? 'De meter staat aan: één brede vlek.' : 'Zonder meter ontstaat een streeppatroon.'}`}>
        <circle cx={34} cy={cy} r={9} className="kw-bron" />
        <text x={34} y={cy + 30} textAnchor="middle" className="pl-fig__t">Bron</text>
        {/* Wand met twee spleten */}
        <rect x={bx - 3} y={cy - half - 10} width={6} height={half + 10 - sp - 5} className="kw-wand" />
        <rect x={bx - 3} y={cy - sp + 5} width={6} height={2 * sp - 10} className="kw-wand" />
        <rect x={bx - 3} y={cy + sp + 5} width={6} height={half + 10 - sp - 5} className="kw-wand" />
        {meet && [-1, 1].map(s => <rect key={s} x={bx + 6} y={cy + s * sp - 6} width={9} height={12} className="kw-meter" />)}
        {vliegend}
        {/* Scherm met inslagen */}
        <rect x={sx} y={cy - half} width={40} height={half * 2} className="kw-scherm" />
        {hits.current.slice(-2500).map((h, i) => (
          <rect key={i} x={sx + 2 + h.x * 36} y={cy + h.y * half - 0.9} width={1.8} height={1.8} className="kw-inslag" />
        ))}
        <text x={sx + 20} y={cy + half + 20} textAnchor="middle" className="pl-fig__t">Scherm</text>
        {/* Telling per strookje */}
        {telling.map((n, i) => (
          <rect key={i} x={452} y={cy - half + (i / BINS) * half * 2} height={(half * 2) / BINS - 0.6}
            width={(n / top) * 92} className="kw-staaf" />
        ))}
        {!f.narrow && <text x={498} y={cy + half + 20} textAnchor="middle" className="pl-fig__t">Telling</text>}
      </svg>
    </Frame>
  )
}

/* ══ 3. Trappetjes in het atoom — waterstof ══════════════════════════════ */
const RYD = 1.0968e7 // m⁻¹, waterstof
const REEKS: Record<number, string> = { 1: 'Lyman', 2: 'Balmer', 3: 'Paschen', 4: 'Brackett', 5: 'Pfund' }
const lijnNm = (hoog: number, laag: number) => 1e9 / (RYD * (1 / (laag * laag) - 1 / (hoog * hoog)))

function Waterstof({ level }: { level: Level }) {
  const f = useFigure(false)
  const [van, setVan] = useState(3)
  const [naar, setNaar] = useState(2)
  const [modus, setModus] = useState<'em' | 'abs'>('em')
  const [lijnen, setLijnen] = useState<number[]>([656.3])
  const [sprong, setSprong] = useState<{ van: number; naar: number; t0: number } | null>(null)
  const [now, setNow] = useState(0)

  useEffect(() => {
    if (!sprong) return
    let raf = 0
    const tick = () => {
      const n = performance.now()
      setNow(n)
      if (n - sprong.t0 < 1400) raf = requestAnimationFrame(tick)
      else setSprong(null)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [sprong])

  const laat = () => {
    const nmv = lijnNm(van, naar)
    setLijnen(l => (l.some(x => Math.abs(x - nmv) < 0.5) ? l : [...l, nmv]))
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduce) setSprong({ van, naar, t0: performance.now() })
  }

  const E = (n: number) => -13.6 / (n * n)
  /* Niveaus: n = 1 onderaan, n = ∞ bovenaan. */
  /* Vervormde schaal (∝ −1/n in plaats van −1/n²), anders kleven de hoge
     treden op elkaar. Het bijschrift zegt dat erbij. */
  const yE = (e: number) => r1(196 - (1 - Math.sqrt(-e / 13.6)) * 176)
  const nm = lijnNm(van, naar)
  const dE = E(van) - E(naar)
  const zicht = nm >= 380 && nm <= 750

  /* Spectrum: 380–750 nm op x 150–520; uv links, ir rechts. */
  const sx = (w: number) => r1(150 + ((w - 380) / 370) * 370)
  const plek = (w: number) => (w < 380 ? 104 + Math.max(0, (w - 90) / 290) * 34 : w > 750 ? 530 + Math.min(1, (w - 750) / 7000) * 22 : sx(w))

  let anim: ReactNode = null
  if (sprong) {
    const a = Math.min(1, (now - sprong.t0) / 1400)
    const b = Math.min(1, a / 0.35)
    const y = yE(E(sprong.van)) + (yE(E(sprong.naar)) - yE(E(sprong.van))) * (1 - (1 - b) ** 3)
    const c = golflengteNaarKleur(lijnNm(sprong.van, sprong.naar))
    anim = <>
      <circle cx={70} cy={y} r={5} className="kw-elektron" />
      {a > 0.3 && (() => {
        const p = (a - 0.3) / 0.7
        const x0 = 84, x = x0 + p * 360
        const pts = Array.from({ length: 24 }, (_, i) => {
          const xx = x - 60 + i * 2.6
          return `${xx},${yE(E(sprong.naar)) - 4 + Math.sin(i * 0.9) * 4}`
        }).join(' ')
        return <polyline points={pts} fill="none" stroke={c} strokeWidth={1.8} opacity={1 - p * 0.5} />
      })()}
    </>
  }

  return (
    <Frame
      title="Waterstof: treden en lijnen"
      figRef={f.ref} level={level}
      caption={{
        beg: 'Kies een trede om vanaf te vallen en een trede om op te landen, en druk op "Laat vallen". Er komt één foton uit, en op het spectrum verschijnt een streep in precies die kleur.',
        ama: 'Vallen naar trede 2 geeft zichtbaar licht (de Balmer-reeks: 656, 486, 434 en 410 nm). Naar trede 1 is het ultraviolet, naar trede 3 infrarood. Zet het spectrum op "ster" om de donkere lijnen te zien die sterrenkundigen meten.',
        pro: '1/λ = R_H (1/n₁² − 1/n₂²), R_H = 1,0968·10⁷ m⁻¹. Golflengtes in vacuüm; luchtgolflengtes liggen ongeveer 0,03% korter (H-alfa: 656,5 → 656,3 nm). De treden zijn het Bohr-model: juiste energieën, maar geen echte baantjes. De hoogteschaal is vervormd zodat de bovenste treden uit elkaar blijven.',
      }}
      readout={<>
        <Read k="Sprong" v={`${van} → ${naar}`} />
        <Read k="Energie" v={`${nl(dE, 2)} eV`} />
        <Read k="Golflengte" v={`${nl(nm, nm < 1000 ? 1 : 0)} nm`} />
        <Read k="Reeks" v={`${REEKS[naar]}${zicht ? ', zichtbaar' : nm < 380 ? ', ultraviolet' : ', infrarood'}`} />
      </>}
      controls={<>
        <Seg label="Van trede" value={van} onPick={v => { setVan(v); if (naar >= v) setNaar(v - 1) }}
          opts={[2, 3, 4, 5, 6].map(n => ({ v: n, t: String(n) }))} />
        <Seg label="Naar trede" value={naar} onPick={setNaar}
          opts={[1, 2, 3, 4, 5].map(n => ({ v: n, t: String(n), off: n >= van }))} />
        <button type="button" className="pl-btn" onClick={laat}>Laat vallen</button>
        <Seg label="Spectrum" value={modus} onPick={setModus}
          opts={[{ v: 'em', t: 'Gloeiend gas' }, { v: 'abs', t: 'Ster' }]} />
      </>}
    >
      <svg viewBox="0 0 560 290" role="img"
        aria-label={`Energietreden van waterstof. Sprong van trede ${van} naar ${naar} geeft licht van ${Math.round(nm)} nanometer. Het spectrum toont ${lijnen.length} lijnen.`}>
        {/* Kern */}
        <circle cx={30} cy={196} r={6} className="pl-fig__sun" />
        <text x={30} y={220} textAnchor="middle" className="pl-fig__t">Kern</text>
        {[1, 2, 3, 4, 5, 6].map(n => {
          const y = yE(E(n))
          const actief = n === van || n === naar
          return (
            <g key={n}>
              <line x1={44} x2={n > 3 ? 150 : 150} y1={y} y2={y} className={actief ? 'kw-trede kw-trede--aan' : 'kw-trede'} />
              {n <= (f.narrow ? 3 : 4) && <text x={158} y={y + 3.5} className="pl-fig__t kw-t-laag">{`n = ${n}   ${nl(E(n), 2)} eV`}</text>}
            </g>
          )
        })}
        <line x1={44} x2={150} y1={yE(0)} y2={yE(0)} className="kw-trede kw-trede--los" />
        <text x={158} y={yE(0) + 3.5} className="pl-fig__t kw-t-laag">los   0 eV</text>
        {!sprong && <circle cx={70} cy={yE(E(van))} r={5} className="kw-elektron" />}
        {anim}

        {/* Spectrum */}
        <g>
          {modus === 'abs'
            ? Array.from({ length: 74 }, (_, i) => {
              const w = 380 + i * 5
              return <rect key={w} x={sx(w)} y={240} width={5.4} height={28} fill={golflengteNaarKleur(w, 0.9)} />
            })
            : <rect x={150} y={240} width={370} height={28} className="kw-spectrum-leeg" />}
          <rect x={100} y={240} width={44} height={28} className="kw-spectrum-rand" />
          <rect x={526} y={240} width={30} height={28} className="kw-spectrum-rand" />
          <text x={122} y={284} textAnchor="middle" className="pl-fig__t">UV</text>
          <text x={541} y={284} textAnchor="middle" className="pl-fig__t">IR</text>
          <text x={150} y={284} className="pl-fig__t">380 nm</text>
          <text x={520} y={284} textAnchor="end" className="pl-fig__t">750 nm</text>
          {lijnen.map(w => (
            <rect key={w} x={plek(w) - 1.3} y={240} width={2.6} height={28}
              fill={modus === 'abs' && w >= 380 && w <= 750 ? '#0E1022' : golflengteNaarKleur(w)} />
          ))}
        </g>
      </svg>
    </Frame>
  )
}

/* ══ 4. Onzekerheid ═════════════════════════════════════════════════════ */
const HBAR_2M = 57.9 // nm·km/s  (ħ / 2mₑ)

function Onzekerheid({ level }: { level: Level }) {
  const f = useFigure()
  const [log, setLog] = useState(-1.3)       // log10(Δx in nm)
  const dx = Math.pow(10, log)
  const dv = HBAR_2M / dx                    // km/s

  /* Bovenste paneel: plek, ±1,5 nm. Onderste: snelheid, ±4000 km/s. */
  const X = 1.5, V = 4000
  const W0 = 40, W1 = 520
  const px = (x: number) => W0 + ((x + X) / (2 * X)) * (W1 - W0)
  const pv = (v: number) => W0 + ((v + V) / (2 * V)) * (W1 - W0)
  const N = 260
  const kGolf = 9                            // zichtbare draaggolf
  let dichtP = `M ${W0} 100`, golf = ''
  for (let i = 0; i <= N; i++) {
    const x = -X + (2 * X * i) / N
    const env = Math.exp(-(x * x) / (4 * dx * dx))
    dichtP += ` L ${r1(px(x))} ${r1(100 - env * env * 66)}`
    golf += `${i ? ' L' : 'M'} ${r1(px(x))} ${r1(100 - env * Math.cos(kGolf * x * 6 - f.t * 4) * 32)}`
  }
  dichtP += ` L ${W1} 100 Z`
  let dichtV = `M ${W0} 250`
  for (let i = 0; i <= N; i++) {
    const v = -V + (2 * V * i) / N
    const g = Math.exp(-(v * v) / (2 * dv * dv))
    dichtV += ` L ${r1(pv(v))} ${r1(250 - g * 62)}`
  }
  dichtV += ` L ${W1} 250 Z`

  const fmtDx = dx < 0.1 ? `${nl(dx, 3)} nm` : `${nl(dx, 2)} nm`
  return (
    <Frame
      title="Plek tegen snelheid van een elektron"
      figRef={f.ref} playing={f.playing} onToggle={() => f.setPlaying(p => !p)} level={level}
      caption={{
        beg: 'Schuif naar links: je weet steeds preciezer wáár het elektron is (bovenste vlek smal), maar de onderste vlek, hoe snel het gaat, wordt breed. Je kunt ze nooit allebei smal maken.',
        ama: 'Bij de maat van een atoom (zo’n 0,05 nm) is de snelheid onzeker tot boven de 1000 km/s. Dat is de reden dat een elektron niet in de kern valt: opgesloten in een kleinere ruimte zou het nog wilder gaan bewegen.',
        pro: 'Δx · Δv = ħ/(2mₑ) ≈ 57,9 nm·km/s voor een gaussisch pakket (de ondergrens). Getekend: |ψ(x)|² en Re ψ(x) boven, |φ(v)|² onder. De draaggolf is voor de zichtbaarheid niet op schaal.',
      }}
      readout={<>
        <Read k="Onzekerheid plek" v={fmtDx} />
        <Read k="Onzekerheid snelheid" v={`${nl(Math.round(dv))} km/s`} />
        <Read k="Samen" v={`≥ ${nl(HBAR_2M, 1)} nm·km/s`} />
      </>}
      controls={<>
        <Schuif id="kw-dx" label="Plek" value={log} min={-1.7} max={0} step={0.01} onChange={setLog}
          shown={dx < 0.1 ? `${nl(dx, 3)} nm` : `${nl(dx, 2)} nm`} />
      </>}
    >
      <svg viewBox="0 0 560 276" role="img"
        aria-label={`Plaats onzeker tot ${fmtDx}, snelheid onzeker tot ${Math.round(dv)} kilometer per seconde.`}>
        <text x={W0} y={22} className="pl-fig__t">Waar is het?</text>
        <line x1={W0} x2={W1} y1={100} y2={100} className="pl-fig__axis" />
        <path d={dichtP} className="kw-vlak" />
        <path d={golf} className="pl-fig__curve" fill="none" />
        {/* Atoomgrootte ter vergelijking */}
        <line x1={px(-0.05)} x2={px(0.05)} y1={148} y2={148} className="kw-maat" />
        <line x1={px(-0.05)} x2={px(-0.05)} y1={144} y2={152} className="kw-maat" />
        <line x1={px(0.05)} x2={px(0.05)} y1={144} y2={152} className="kw-maat" />
        <text x={px(0.05) + 8} y={151.5} className="pl-fig__t">Een atoom breed</text>
        {!f.narrow && <text x={W1} y={151.5} textAnchor="end" className="pl-fig__t">± 1,5 nm</text>}

        <text x={W0} y={176} className="pl-fig__t">Hoe snel gaat het?</text>
        <line x1={W0} x2={W1} y1={250} y2={250} className="pl-fig__axis" />
        <path d={dichtV} className="kw-vlak kw-vlak--v" />
        <text x={W1} y={268} textAnchor="end" className="pl-fig__t">± 4000 km/s</text>
      </svg>
    </Frame>
  )
}

/* ══ 5. Door een muur lopen — tunnelen ═══════════════════════════════════ */
const E_ELEK = 5 // eV
function tunnelKans(V: number, aNm: number) {
  const kappa = Math.sqrt(2 * 9.109e-31 * (V - E_ELEK) * 1.602e-19) / 1.0546e-34
  const s = Math.sinh(kappa * aNm * 1e-9)
  return 1 / (1 + (V * V * s * s) / (4 * E_ELEK * (V - E_ELEK)))
}
function kansTekst(T: number) {
  if (T >= 0.1) return `${nl(T * 100, 0)}%`
  if (T >= 0.01) return `${nl(T * 100, 1)}%`
  const n = 1 / T
  if (n < 1e6) return `1 op ${nl(Math.round(n / (n > 1000 ? 100 : 1)) * (n > 1000 ? 100 : 1))}`
  if (n < 1e9) return `1 op ${nl(n / 1e6, 0)} miljoen`
  if (n < 1e12) return `1 op ${nl(n / 1e9, 0)} miljard`
  return `1 op ${nl(n / 1e12, 0)} biljoen`
}

function Tunnel({ level }: { level: Level }) {
  const f = useFigure()
  const [V, setV] = useState(6)
  const [a, setA] = useState(0.5)
  const T = tunnelKans(V, a)
  const tel = useRef({ k0: 0, door: 0, terug: 0, laatst: -1, sleutel: '' })

  const rate = 5, reis = 2.4
  const sleutel = `${V}|${a}`
  const kNu = Math.floor(f.t * rate)
  if (tel.current.sleutel !== sleutel) tel.current = { k0: kNu + 1, door: 0, terug: 0, laatst: kNu, sleutel }
  /* Een deeltje beslist bij de muur (halverwege de reis). */
  const kMuur = Math.floor((f.t - reis / 2) * rate)
  while (tel.current.laatst < kMuur) {
    tel.current.laatst++
    if (tel.current.laatst < tel.current.k0) continue
    if (hash(tel.current.laatst * 3.1) < T) tel.current.door++
    else tel.current.terug++
  }

  const mx = 280, bw = 30 + a * 90
  const yE = 150
  const ySch = (e: number) => yE - e * 9
  const hoog = ySch(V)
  const deeltjes: ReactNode[] = []
  for (let k = kNu; k > kNu - reis * rate - 1 && k >= 0; k--) {
    const age = f.t - k / rate
    if (age < 0 || age > reis) continue
    const door = hash(k * 3.1) < T
    const p = age / reis
    let x: number
    if (p < 0.5) x = 30 + (mx - bw / 2 - 30) * (p / 0.5)
    else x = door ? mx + bw / 2 + (p - 0.5) / 0.5 * (530 - mx - bw / 2) : mx - bw / 2 - (p - 0.5) / 0.5 * (mx - bw / 2 - 30)
    const y = ySch(E_ELEK) - 6 - hash(k) * 10
    deeltjes.push(<circle key={k} cx={x} cy={y} r={3.2} className={door && p >= 0.5 ? 'kw-elektron kw-elektron--door' : 'kw-elektron'} />)
  }

  /* De golf: links invallend, in de muur exponentieel weg, rechts kleiner. */
  const kappaNm = Math.sqrt(2 * 9.109e-31 * (V - E_ELEK) * 1.602e-19) / 1.0546e-34 * 1e-9
  const amp = 24
  let pad = ''
  for (let x = 30; x <= 530; x += 2) {
    let y: number
    const fase = x * 0.12 - f.t * 5
    if (x < mx - bw / 2) y = Math.cos(fase) * amp
    else if (x <= mx + bw / 2) {
      const d = ((x - (mx - bw / 2)) / bw) * a
      y = Math.exp(-kappaNm * d) * amp * Math.cos((mx - bw / 2) * 0.12 - f.t * 5)
    } else y = Math.sqrt(T) * amp * Math.cos(fase)
    pad += `${pad ? ' L' : 'M'} ${x} ${r1(yE + 58 + y)}`
  }

  return (
    <Frame
      title="Een elektron tegen een muur"
      figRef={f.ref} playing={f.playing} onToggle={() => f.setPlaying(p => !p)} level={level}
      caption={{
        beg: 'Elk stipje is een elektron dat net niet genoeg energie heeft om over de muur te komen. Toch komt er af en toe eentje doorheen. Maak de muur dikker of hoger en kijk hoe snel die kans krimpt.',
        ama: 'Het elektron heeft 5 eV energie. Bij een muur van 6 eV en 0,5 nm komt ongeveer 1 op de 75 erdoor; maak hem 1 nm dik en het is nog 1 op de 12.700. De onderste lijn is de golf: in de muur sterft hij exponentieel uit.',
        pro: 'Exact voor een rechthoekige barrière: T = [1 + V² sinh²(κa) / (4E(V − E))]⁻¹, κ = √(2mₑ(V − E))/ħ, E = 5 eV. De doorgelaten golf heeft amplitude √T. Wie erdoor gaat is per deeltje willekeurig; alleen de kans ligt vast.',
      }}
      readout={<>
        <Read k="Kans erdoorheen" v={kansTekst(T)} />
        <Read k="Erdoor" v={nl(tel.current.door)} />
        <Read k="Teruggekaatst" v={nl(tel.current.terug)} />
      </>}
      controls={<>
        <Schuif id="kw-v" label="Hoogte" value={V} min={5.5} max={12} step={0.1} onChange={setV}
          shown={`${nl(V, 1)} eV`} />
        <Schuif id="kw-a" label="Dikte" value={a} min={0.1} max={1.2} step={0.05} onChange={setA}
          shown={`${nl(a, 2)} nm`} />
      </>}
    >
      <svg viewBox="0 0 560 250" role="img"
        aria-label={`Elektronen van 5 elektronvolt tegen een muur van ${V.toFixed(1)} elektronvolt en ${a.toFixed(2)} nanometer. Kans om erdoor te komen: ${kansTekst(T)}.`}>
        <rect x={mx - bw / 2} y={hoog} width={bw} height={yE - hoog} className="kw-muur" />
        <line x1={30} x2={530} y1={yE} y2={yE} className="pl-fig__axis" />
        <line x1={30} x2={530} y1={ySch(E_ELEK)} y2={ySch(E_ELEK)} className="kw-niveau" />
        <text x={530} y={ySch(E_ELEK) + 18} textAnchor="end" className="pl-fig__t">Elektron 5 eV</text>
        <text x={mx} y={hoog - 8} textAnchor="middle" className="pl-fig__t">Muur</text>
        {deeltjes}
        <path d={pad} className="pl-fig__curve" fill="none" />
        <text x={30} y={yE + 98} className="pl-fig__t">Golf</text>
      </svg>
    </Frame>
  )
}

/* ══ 6. Witte dwerg — Chandrasekhar ══════════════════════════════════════ */
const MCH = 1.44
const RZON_KM = 695_700
const RAARDE = 6371
function straalKm(m: number) {
  if (m >= MCH) return 0
  const q = m / MCH
  return 0.0112 * RZON_KM * Math.pow(q, -1 / 3) * Math.sqrt(1 - Math.pow(q, 4 / 3))
}
const ECHT = [
  { n: '40 Eridani B', m: 0.573, r: 0.01308 * RZON_KM },
  { n: 'Sirius B', m: 1.018, r: 0.00864 * RZON_KM },
]

function WitteDwerg({ level }: { level: Level }) {
  const f = useFigure(false)
  const [m, setM] = useState(1.0)
  const R = straalKm(m)
  const weg = m >= MCH
  const dicht = weg ? 0 : (m * 1.989e30) / ((4 / 3) * Math.PI * Math.pow(R * 1000, 3))
  const theelepel = dicht * 5e-6 / 1000 // ton

  /* Links: vergelijking met de aarde. Schaal: 15.000 km = 96 px. */
  const sch = 96 / 15000
  /* Rechts: massa–straalkromme. */
  const gx = (mm: number) => r1(300 + ((mm - 0.2) / 1.35) * 230)
  const gy = (r: number) => r1(200 - (r / 16000) * 170)
  let kromme = ''
  for (let mm = 0.2; mm < MCH; mm += 0.01) kromme += `${kromme ? ' L' : 'M'} ${r1(gx(mm))} ${r1(gy(straalKm(mm)))}`
  kromme += ` L ${gx(MCH)} ${gy(0)}`

  return (
    <Frame
      title="Hoe groot is een witte dwerg?"
      figRef={f.ref} level={level}
      caption={{
        beg: 'Schuif de massa omhoog. De witte dwerg wordt kleiner in plaats van groter. Bij ongeveer 1,4 keer de massa van de zon houden de elektronen het niet meer en stort hij in.',
        ama: 'De gestippelde cirkel is de aarde. Een witte dwerg van één zonsmassa is kleiner dan onze planeet; een theelepel ervan weegt meer dan tien ton. De twee punten zijn echte witte dwergen die je met een telescoop kunt vinden.',
        pro: 'Lijn: Nauenberg (1972), R ≈ 0,0112 R☉ · (M/M_Ch)^(−1/3) · √(1 − (M/M_Ch)^(4/3)), M_Ch = 1,44 M☉ (μₑ = 2). Echte dwergen liggen iets boven de lijn door hun temperatuur en samenstelling. Sirius B: 1,018 M☉, 0,0086 R☉ (Bond e.a. 2017).',
      }}
      readout={<>
        <Read k="Massa" v={`${nl(m, 2)} zon`} />
        <Read k="Straal" v={weg ? 'ingestort' : `${nl(Math.round(R / 10) * 10)} km`} />
        <Read k="Theelepel weegt" v={weg ? '—' : `≈ ${nl(theelepel, theelepel < 10 ? 1 : 0)} ton`} />
      </>}
      controls={<>
        <Schuif id="kw-m" label="Massa" value={m} min={0.2} max={1.5} step={0.01} onChange={setM}
          shown={`${nl(m, 2)} M☉`} />
      </>}
    >
      <svg viewBox="0 0 560 240" role="img"
        aria-label={weg
          ? 'Boven de Chandrasekhar-grens van ongeveer 1,4 zonsmassa stort de witte dwerg in tot een neutronenster.'
          : `Een witte dwerg van ${m.toFixed(2)} zonsmassa heeft een straal van ongeveer ${Math.round(R)} kilometer; de aarde heeft 6371 kilometer.`}>
        <circle cx={130} cy={110} r={r1(RAARDE * sch)} className="kw-aarde" />
        <text x={130} y={r1(110 - RAARDE * sch - 8)} textAnchor="middle" className="pl-fig__t">Aarde</text>
        {!weg && <>
          <circle cx={130} cy={110} r={r1(R * sch + 6)} className="pl-fig__halo" />
          <circle cx={130} cy={110} r={r1(R * sch)} className="kw-dwerg" />
        </>}
        {weg && <>
          <circle cx={130} cy={110} r={2.5} className="kw-dwerg" />
          <text x={130} y={214} textAnchor="middle" className="pl-fig__t">Neutronenster: 12 km</text>
        </>}
        {!weg && <text x={130} y={214} textAnchor="middle" className="pl-fig__t">Witte dwerg</text>}

        {/* Grafiek */}
        <line x1={300} x2={540} y1={200} y2={200} className="pl-fig__axis" />
        <line x1={300} x2={300} y1={26} y2={200} className="pl-fig__axis" />
        <path d={kromme} className="pl-fig__curve" fill="none" />
        <line x1={gx(MCH)} x2={gx(MCH)} y1={26} y2={200} className="kw-grens" />
        <text x={gx(MCH) - 4} y={22} textAnchor="end" className="pl-fig__t">Grens 1,44</text>
        {ECHT.map(s => (
          <g key={s.n}>
            <rect x={gx(s.m) - 3} y={gy(s.r) - 3} width={6} height={6} className="kw-echt" />
            <text x={gx(s.m) + 7} y={gy(s.r) - 6} className="pl-fig__t">{s.n}</text>
          </g>
        ))}
        {!weg && <circle cx={gx(m)} cy={gy(R)} r={5} className="kw-elektron" />}
        <text x={300} y={220} className="pl-fig__t">Massa →</text>
        {!f.narrow && <text x={306} y={40} className="pl-fig__t">Straal</text>}
      </svg>
    </Frame>
  )
}

export function Figuur({ id, level }: { id: string; level: Level }) {
  switch (id) {
    case 'licht': return <FotoElektrisch level={level} />
    case 'spleten': return <DubbeleSpleet level={level} />
    case 'treden': return <Waterstof level={level} />
    case 'onzeker': return <Onzekerheid level={level} />
    case 'tunnel': return <Tunnel level={level} />
    case 'dwerg': return <WitteDwerg level={level} />
    default: return null
  }
}
