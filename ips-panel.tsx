import { Fragment } from 'react'
/**
 * Two PD resetters, the DC motor driver and the three IPS display boards.
 * The resetter needs four layers and 0.8 mm, so the whole panel uses both.
 */
export const panelSize = { width: 118, height: 87 }
export interface Module { name: string, tag: string, x: number, y: number, w: number, h: number, left: [number, number], right: [number, number] }
// Tabs sit on the side edges, clear of USB sockets and the MCU. Neighbours share them.
export const modules: Module[] = [
  { name: 'resetter-v3', tag: 'A', x: -33, y: 16.5, w: 36, h: 30, left: [-11, 9], right: [-11, 9] },
  { name: 'resetter-v3', tag: 'B', x: 6, y: 16.5, w: 36, h: 30, left: [-11, 9], right: [-11, 9] },
  { name: 'display-round-1p5', tag: 'C', x: 39, y: 18.5, w: 24, h: 34, left: [-13, 7], right: [-11, 12] },
  { name: 'motor', tag: 'D', x: -33, y: -19.5, w: 36, h: 30, left: [-8, 7.5], right: [-8, 7.5] },
  { name: 'display-ips-1p47', tag: 'E', x: 0, y: -18.5, w: 24, h: 34, left: [-9, 6.5], right: [-11, 12] },
  { name: 'display-ips-2p0', tag: 'F', x: 27, y: -18.5, w: 24, h: 34, left: [-11, 12], right: [-11, 12] },
]
const channel = 3, bite = 0.5
export function PanelFrame() {
  const { width: w, height: h } = panelSize
  return <board {...panelSize} layers={4} thickness={0.8} routingDisabled>
    {modules.map(m => {
      const rect = (key: string, x: number, y: number, width: number, height: number) => <Fragment key={key}><cutout shape="rect" pcbX={m.x + x} pcbY={m.y + y} width={width} height={height} /></Fragment>
      const gaps = (t: [number, number]) => [[-m.h / 2, t[0] - 2], [t[0] + 2, t[1] - 2], [t[1] + 2, m.h / 2]].filter(([a, z]) => z > a)
      const sides = [[-1, m.left], [1, m.right]] as const
      return <Fragment key={m.tag}>
        {[-1, 1].map(s => rect(`end${s}`, 0, s * (m.h / 2 + channel / 2), m.w + 2 * channel, channel))}
        {sides.flatMap(([s, t]) => gaps(t).map(([a, z]) => rect(`side${s}_${a}`, s * (m.w / 2 + channel / 2), (a + z) / 2, channel, z - a)))}
        {sides.flatMap(([s, t]) => t.flatMap(y => [-1.5, -0.75, 0, 0.75, 1.5].map(d => <Fragment key={`${s}_${y}_${d}`}><hole diameter={bite} pcbX={m.x + s * (m.w / 2 + 0.15)} pcbY={m.y + y + d} /></Fragment>)))}
      </Fragment>
    })}
    {[[-1, 1], [1, 1], [-1, -1]].map(([sx, sy], i) => <Fragment key={i}><hole name={`TOOL${i + 1}`} diameter={2} pcbX={sx * (w / 2 - 2.5)} pcbY={sy * (h / 2 - 2.5)} /></Fragment>)}
    {[[-1, 1], [1, 1], [1, -1]].map(([sx, sy], i) => <Fragment key={i}><fiducial name={`FID${i + 1}`} padDiameter={1} pcbX={sx * (w / 2 - 10)} pcbY={sy * (h / 2 - 2.5)} /></Fragment>)}
    <silkscreentext text="USB-C PANEL 6   4 LAYER   0.8 mm" pcbX={-15} pcbY={h / 2 - 2.5} fontSize={1.6} />
  </board>
}
