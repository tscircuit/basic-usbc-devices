import { Fragment } from 'react'
import font from './branding/font-metrics.json'
import logo from './branding/logo-polygons.json'

type Side = 'top' | 'bottom'
type Point = { x: number, y: number }
/** JLCPCB prints lines of 0.15 mm and up. The built-in text is thinner at small sizes. */
export const silkStroke = 0.15

/** Strokes of a text line, centred on x, y. Bottom text is mirrored. Capitals are 0.7 x size tall. */
export function textStrokes(text: string, x: number, y: number, size: number, side: Side): Point[][] {
  const f = font as any, gap = size * f.letterSpacingRatio
  const advance = (c: string) => size * (c === ' ' ? f.spaceWidthRatio : f.glyphAdvanceRatio[c] ?? f.glyphWidthRatio)
  let at = -([...text].reduce((sum, c) => sum + advance(c), 0) + (text.length - 1) * gap) / 2
  const flip = side === 'bottom' ? -1 : 1, strokes: Point[][] = []
  for (const c of text) {
    for (const l of f.lineAlphabet[c] ?? []) {
      const [a, b] = [[l.x1, l.y1], [l.x2, l.y2]].map(([px, py]) => ({ x: x + flip * (at + px * size * 0.7), y: y + (py - 0.5) * size * 0.7 }))
      const last = strokes.at(-1)?.at(-1)
      if (last && Math.hypot(last.x - a.x, last.y - a.y) < 1e-6) strokes.at(-1)!.push(b)
      else strokes.push([a, b])
    }
    at += advance(c) + gap
  }
  return strokes
}

export const SilkText = ({ text, x, y, size, side = 'top' }: { text: string, x: number, y: number, size: number, side?: Side }) =>
  <>{textStrokes(text, x, y, size, side).map((route, i) => <Fragment key={i}><silkscreenpath layer={side} strokeWidth={silkStroke} route={route} /></Fragment>)}</>

/** The official tscircuit logo from branding/, as one printed shape. */
export const SilkLogo = ({ x, y, size, side = 'top' }: { x: number, y: number, size: number, side?: Side }) => {
  const d = (logo as number[][][][]).flat().map(ring => 'M' + ring.map(([px, py]) => `${((side === 'bottom' ? -px : px) * 153 + 76.5).toFixed(2)} ${(76.5 - py * 153).toFixed(2)}`).join('L') + 'Z').join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 153 153"><path fill="black" fill-rule="evenodd" d="${d}"/></svg>`
  return <silkscreengraphic layer={side} pcbX={x} pcbY={y} width={size} height={size} imageUrl={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} />
}
