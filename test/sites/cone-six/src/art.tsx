import { useId, type CSSProperties } from 'react'
import { clayById, glazeById, hash, KINDS, longDate, type ClayId, type Firing, type Form, type Glaze, type Neighbour, type Placed, type Pot } from './data'

/* Every form stands on y=100 in a 100-wide box. Handles and spouts are drawn separately. */
const BODY: Record<Form, { top: number; d: string; extra?: string }> = {
  Mug: { top: 18, d: 'M18 18H72Q75 60 69 96Q68 100 64 100H26Q22 100 21 96Q15 60 18 18Z', extra: 'M72 36Q96 34 94 57Q92 80 69 80' },
  Bowl: { top: 48, d: 'M4 48H96Q93 86 64 93L62 100H38L36 93Q7 86 4 48Z' },
  Plate: { top: 80, d: 'M2 80H98Q92 91 68 95L66 100H34L32 95Q8 91 2 80Z' },
  Vase: { top: -70, d: 'M36 -70H64Q59 -52 60 -36Q62 -18 79 6Q95 34 80 72Q72 92 68 100H32Q28 92 20 72Q5 34 21 6Q38 -18 40 -36Q41 -52 36 -70Z' },
  Teapot: { top: 28, d: 'M32 34Q32 28 44 28L46 20Q50 13 54 20L56 28Q68 28 68 34Q86 46 82 72Q78 92 64 96L63 100H37L36 96Q22 92 18 72Q14 46 32 34Z', extra: 'M80 50Q99 34 99 58Q99 80 80 76M20 66Q9 62 6 42L1 38' },
  Planter: { top: 14, d: 'M6 14H94V30H89L80 100H20L11 30H6Z' },
  Jar: { top: -8, d: 'M44 -8Q50 -16 56 -8L58 -1Q76 3 78 12H76Q92 26 86 66Q82 92 72 100H28Q18 92 14 66Q8 26 24 12H22Q24 3 42 -1Z' },
}
const mix = (a: string, b: string, pct: number) => `color-mix(in oklab, ${a}, ${b} ${pct}%)`

export function PotArt({ pot, ghost }: { pot: Pick<Pot, 'form' | 'clay' | 'stage' | 'glaze'>; ghost?: number }) {
  const id = useId()
  const { d, top, extra } = BODY[pot.form]
  const clay = clayById(pot.clay)
  const glaze = pot.stage >= 3 ? glazeById(pot.glaze) : undefined
  const base = ghost !== undefined ? ['#b9a79b', '#a8968b', '#c8b8ac'][ghost]!
    : pot.stage === 0 ? mix(clay.raw, '#4c423c', 28)
    : pot.stage === 1 ? clay.raw
    : pot.stage === 4 ? clay.fired : mix(clay.fired, '#e8a27e', 45)
  // Unfired glaze is a pale, powdery version of the colour it becomes.
  const tone = (c: string) => pot.stage === 3 ? mix(c, '#efe9e4', 52) : mix(c, clay.fired, clay.tint)
  const line = ghost !== undefined ? '#8a776c' : '#1a2450'
  const foot = 88
  return (
    <g>
      {extra && <path d={extra} fill="none" stroke={line} strokeWidth="13" strokeLinecap="round" />}
      {extra && <path d={extra} fill="none" stroke={glaze ? tone(glaze.colours[1]) : base} strokeWidth="9" strokeLinecap="round" />}
      <clipPath id={id + 'c'}><path d={d} /></clipPath>
      {glaze && (
        <linearGradient id={id + 'g'} x1="0" x2="0" y1={top} y2={foot} gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: tone(glaze.colours[0]) }} />
          <stop offset={pot.form === 'Plate' ? 0.4 : 0.14} style={{ stopColor: tone(glaze.colours[1]) }} />
          <stop offset=".62" style={{ stopColor: tone(glaze.colours[1]) }} />
          <stop offset="1" style={{ stopColor: tone(glaze.colours[2]) }} />
        </linearGradient>
      )}
      <g clipPath={`url(#${id}c)`}>
        <rect x="0" y="-80" width="100" height="180" style={{ fill: base }} />
        {glaze && <path d={`M0 -80H100V${foot}Q92 ${foot + 5} 84 ${foot}T66 ${foot + 1}T48 ${foot}T30 ${foot + 2}T12 ${foot}T0 ${foot}Z`} fill={`url(#${id}g)`} />}
        {glaze?.speckle && <Specks seed={glaze.id} colour={glaze.speckle} box={[4, top, 92, foot - top]} n={26} />}
        {/* Throwing rings before glaze, and one soft shadow for volume. */}
        {!glaze && ghost === undefined && [0.3, 0.45, 0.6, 0.75].map((t) => (
          <path key={t} d={`M0 ${top + (100 - top) * t}Q50 ${top + (100 - top) * t + 5} 100 ${top + (100 - top) * t}`} stroke="#1a245022" strokeWidth="1.5" fill="none" />
        ))}
        <rect x="66" y="-80" width="40" height="180" fill="#0b123018" />
        {glaze && pot.stage === 4 && glaze.surface !== 'Matte' && (
          <path d={`M30 ${top + 12}Q${26} ${(top + foot) / 2} 32 ${foot - 14}`} stroke="#fff" strokeOpacity={glaze.surface === 'Gloss' ? 0.75 : 0.35} strokeWidth="4" strokeLinecap="round" fill="none" />
        )}
      </g>
      <path d={d} fill="none" stroke={line} strokeWidth="2.4" strokeLinejoin="round" />
    </g>
  )
}

function Specks({ seed, colour, box, n }: { seed: string; colour: string; box: [number, number, number, number]; n: number }) {
  return <>{Array.from({ length: n }, (_, i) => {
    const h = hash(seed + i)
    return <circle key={i} cx={box[0] + (h % 1000) / 1000 * box[2]} cy={box[1] + ((h >>> 10) % 1000) / 1000 * box[3]} r={0.7 + (h >>> 20) % 10 / 9} fill={colour} />
  })}</>
}

export function PotPicture({ pot, className, style }: { pot: Pick<Pot, 'form' | 'clay' | 'stage' | 'glaze'>; className?: string; style?: CSSProperties }) {
  const top = Math.min(0, BODY[pot.form].top - 6)
  return <svg viewBox={`-6 ${top} 116 ${102 - top}`} className={className} style={style} aria-hidden="true"><PotArt pot={pot} /></svg>
}

/** A stamped test tile: raised lines where the glaze breaks thin, a pool at the foot, bare clay below. */
export function GlazeTile({ glaze, clay = 'white', className }: { glaze: Glaze; clay?: ClayId; className?: string }) {
  const id = useId()
  const body = clayById(clay)
  const [thin, main, pool] = glaze.colours.map((c) => mix(c, body.fired, body.tint))
  const drip = 96 + glaze.movement * 7
  // Alternate drips and gaps, joined with level tangents so the edge flows like liquid.
  const xs = [200, 178, 160, 131, 112, 84, 66, 38, 21, 0]
  const y = (i: number) => drip + (i % 2 ? 1 : -1) * glaze.movement * (2 + (hash(glaze.id + i) % 4))
  const edge = `H200V${y(0)}` + xs.slice(1).map((x, i) => {
    const mid = (x + xs[i]!) / 2
    return `C${mid} ${y(i)} ${mid} ${y(i + 1)} ${x} ${y(i + 1)}`
  }).join('') + 'Z'
  return (
    <svg viewBox="0 0 200 128" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" style={{ stopColor: thin }} />
        <stop offset=".12" style={{ stopColor: main }} />
        <stop offset=".6" style={{ stopColor: main }} />
        <stop offset="1" style={{ stopColor: pool }} />
      </linearGradient>
      <rect width="200" height="128" fill={body.fired} />
      <path d={`M0 0${edge}`} fill={`url(#${id})`} />
      {glaze.speckle && <Specks seed={glaze.id} colour={glaze.speckle} box={[0, 6, 200, 88]} n={70} />}
      <g fill="none" style={{ stroke: thin }} strokeLinecap="round">
        <path d="M22 74V40Q22 26 36 26T50 40V74M31 74V44Q31 36 36 36T41 44V74" strokeWidth="3.4" />
        <path d="M70 34Q80 24 90 34T110 34T130 34T150 34T170 34M70 50Q80 40 90 50T110 50T130 50T150 50T170 50M70 66Q80 56 90 66T110 66T130 66T150 66T170 66" strokeWidth="3" />
      </g>
      {glaze.surface !== 'Matte' && <path d="M0 0H200V7Q100 15 0 9Z" fill="#fff" opacity={glaze.surface === 'Gloss' ? 0.5 : 0.18} />}
      {glaze.surface === 'Gloss' && <path d="M184 20V72" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".55" />}
    </svg>
  )
}

/** The club mark: three pyrometric cones, the last one bending as it reaches temperature. */
export const Cones = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 68 40" className={className} aria-hidden="true">
    <path d="M4 34 10 6h4l5 28z" fill="currentColor" />
    <path d="M23 34 29 6q3-1 5 1 5 12 5 27z" fill="currentColor" />
    <path d="M42 34 46 12Q50 2 60 12Q66 18 65 25Q56 15 56 34z" fill="#ff7a3d" />
    <path d="M0 34H68V39H0z" fill="currentColor" />
  </svg>
)

const U = 50
/** A cutaway of the kiln. The three shelves show what is booked and what is being chosen. */
export function KilnArt({ firing: f, others, own, chosen, className }: {
  firing: Firing
  others: Placed<Neighbour>[]
  own: Placed<Pot>[]
  chosen?: string[]
  className?: string
}) {
  const id = useId()
  const used = [...others, ...own].reduce((n, p) => n + p.units, 0)
  const label = `Kiln for ${longDate(f.date)}. ${used} of 24 shelf spaces taken. ${own.length ? 'Your pots: ' + own.map((p) => p.item.name).join(', ') + '.' : 'None of your pots are in it.'}`
  const spot = (p: Placed<unknown>, form: Form) => {
    // Wide enough to read, short enough to clear the shelf above.
    const tall = 100 - BODY[form].top
    const scale = Math.min((p.units * U - 8) / 100, 88 / tall)
    return `translate(${32 + p.at * U + (p.units * U - 100 * scale) / 2} ${152 + p.shelf * 112 - 100 * scale}) scale(${scale})`
  }
  return (
    <svg viewBox="0 0 464 432" className={className} role="img" aria-label={label}>
      <radialGradient id={id} cx=".5" cy=".62" r=".75">
        <stop offset="0" stopColor="#ffb469" /><stop offset=".45" stopColor="#ee6a2c" /><stop offset="1" stopColor="#8d2413" />
      </radialGradient>
      <path d="M4 428V70Q4 4 70 4H394Q460 4 460 70V428Z" fill="#dfe5ea" stroke="#14286f" strokeWidth="4" />
      {/* Firebrick courses */}
      <g stroke="#14286f" strokeOpacity=".28" strokeWidth="1.6">
        {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M4 ${60 + i * 28}H28M436 ${60 + i * 28}H460`} />)}
        {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${72 + i * 32} 4V28`} />)}
      </g>
      <path d="M26 408V74Q26 28 72 28H392Q438 28 438 74V408Z" fill={`url(#${id})`} stroke="#14286f" strokeWidth="3" />
      {[0, 1, 2].map((s) => (
        <g key={s}>
          <g stroke="#fff3e0" strokeOpacity=".4" strokeWidth="2" strokeDasharray="2 5">
            {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${32 + (i + 1) * U} ${151 + s * 112}v-12`} />)}
          </g>
          <rect x="26" y={152 + s * 112} width="412" height="10" fill="#f6ead9" stroke="#14286f" strokeWidth="2" />
          {s < 2 && [44, 226, 408].map((x) => <rect key={x} x={x} y={162 + s * 112} width="12" height="102" fill="#e9d3bb" fillOpacity=".55" />)}
        </g>
      ))}
      {others.map((p, i) => <g key={i} transform={spot(p, p.item.form)} opacity=".78"><PotArt pot={{ form: p.item.form, clay: 'white', stage: 1, glaze: null }} ghost={p.item.shade} /></g>)}
      {own.map((p) => (
        <g key={p.item.id}>
          <rect x={33 + p.at * U} y={58 + p.shelf * 112} width={p.units * U - 2} height="93" fill="#fffaf0" fillOpacity={chosen?.includes(p.item.id) ? 0.85 : 0.5} stroke="#fff" strokeWidth="2.5" strokeDasharray={chosen?.includes(p.item.id) ? '7 5' : undefined} />
          <g transform={spot(p, p.item.form)}><PotArt pot={p.item} /></g>
        </g>
      ))}
      <rect x="26" y="394" width="412" height="16" fill="#14286f" />
      <text x="232" y="406.5" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700" letterSpacing="1.5">{KINDS[f.kind].name.toUpperCase()} · {KINDS[f.kind].temp}</text>
    </svg>
  )
}
