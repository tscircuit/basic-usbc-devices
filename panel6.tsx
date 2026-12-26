import { SilkLogo, SilkText } from './silk'
import { Fragment } from 'react'
/**
 * Two PD resetters, the DC motor driver and the four small screen boards.
 * Five panels give 10 resetters and one board for every screen that was ordered.
 * The resetter needs four layers and 0.8 mm, so the whole panel uses both.
 */
export const panelSize = { width: 100, height: 100 }
export interface Module { name: string, tag: string, x: number, y: number, w: number, h: number, left: [number, number], right: [number, number] }
const small = { left: [-5.7, 3.7], right: [-5.7, 3.7] } as Pick<Module, 'left' | 'right'>
// Tabs sit on the side edges, clear of USB sockets. Touching neighbours share them.
export const modules: Module[] = [
  { name: 'resetter-v3', tag: 'A', x: -19.4, y: 26.9, w: 36, h: 30, left: [-11, 9], right: [-11, 9] },
  { name: 'resetter-v3', tag: 'B', x: 19.4, y: 26.9, w: 36, h: 30, left: [-11, 9], right: [-11, 9] },
  { name: 'motor', tag: 'C', x: -18.6, y: -5.9, w: 36, h: 30, left: [-8, 7.5], right: [-8, 7.5] },
  { name: 'display-marquee', tag: 'D', x: 22.3, y: -5.9, w: 28.6, h: 16.8, left: [-5.8, 1.7], right: [-5.8, 1.7] },
  { name: 'display-baton', tag: 'E', x: -34.4, y: -32.8, w: 11, h: 17.8, ...small },
  { name: 'display-baton', tag: 'F', x: -20.6, y: -32.8, w: 11, h: 17.8, ...small },
  { name: 'display-speck', tag: 'G', x: -6.35, y: -32.8, w: 11.9, h: 18.2, ...small },
  { name: 'display-speck', tag: 'H', x: 8.35, y: -32.8, w: 11.9, h: 18.2, ...small },
  { name: 'display-tile', tag: 'I', x: 31.4, y: -32.8, w: 17, h: 13.6, left: [-1.3, 4.5], right: [-1.3, 4.5] },
]
const channel = 2.8, bite = 0.5
export function PanelFrame() {
  const { width: w, height: h } = panelSize
  return <board {...panelSize} layers={4} thickness={0.8} routingDisabled>
    {modules.map(m => {
      const rect = (key: string, x: number, y: number, width: number, height: number) => <Fragment key={key}><cutout shape="rect" pcbX={m.x + x} pcbY={m.y + y} width={width} height={height} /></Fragment>
      const gaps = (t: [number, number]) => [[-m.h / 2, t[0] - 2], [t[0] + 2, t[1] - 2], [t[1] + 2, m.h / 2]].filter(([a, z]) => z > a + 0.01)
      const sides = [[-1, m.left], [1, m.right]] as const
      return <Fragment key={m.tag}>
        {[-1, 1].map(s => rect(`end${s}`, 0, s * (m.h / 2 + channel / 2), m.w + 2 * channel, channel))}
        {sides.flatMap(([s, t]) => gaps(t).map(([a, z]) => rect(`side${s}_${a}`, s * (m.w / 2 + channel / 2), (a + z) / 2, channel, z - a)))}
        {sides.flatMap(([s, t]) => t.flatMap(y => [-1.5, -0.75, 0, 0.75, 1.5].map(d => <Fragment key={`${s}_${y}_${d}`}><hole diameter={bite} pcbX={m.x + s * (m.w / 2 + 0.2)} pcbY={m.y + y + d} /></Fragment>)))}
      </Fragment>
    })}
    {[[-1, 1], [1, 1], [-1, -1]].map(([sx, sy], i) => <Fragment key={i}><hole name={`TOOL${i + 1}`} diameter={2} pcbX={sx * (w / 2 - 2.5)} pcbY={sy * (h / 2 - 2.5)} /></Fragment>)}
    {[[-1, 1], [1, 1], [1, -1]].map(([sx, sy], i) => <Fragment key={i}><fiducial name={`FID${i + 1}`} padDiameter={1} pcbX={sx * (w / 2 - 10)} pcbY={sy * (h / 2 - 2.5)} /></Fragment>)}
    {/* Printing only. The resetter had no logo and the motor driver had no name. */}
    {modules.map(({ name, tag, x, y }) => <Fragment key={tag}>
      {name === 'resetter-v3' && <SilkLogo side="bottom" x={x - 10.4} y={y - 12} size={5} />}
      {name === 'motor' && <><SilkText text="DC MOTOR DRIVER" x={x - 11.6} y={y + 8.1} size={1} /><SilkText text="DC MOTOR DRIVER" side="bottom" x={x + 1.5} y={y - 9.5} size={1.9} /></>}
    </Fragment>)}
    <silkscreentext text="USB-C PANEL 6   4 LAYER   0.8 mm" pcbX={0} pcbY={h / 2 - 2.5} fontSize={1.6} />
  </board>
}
