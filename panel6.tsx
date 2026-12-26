import { SilkLogo, SilkText } from './silk'
import { Fragment } from 'react'
import { Programmer } from './programmer'
import { savedRoutes } from './mini-routes'
import { modules, panelSize } from './panel6-layout'
const channel = 2.8, bite = 0.5
export const panelRules = { layers: 4, thickness: 0.8, isViaInPadAllowed: true, minTraceWidth: 0.13, minTraceToPadEdgeClearance: 0.1, minPadEdgeToPadEdgeClearance: 0.12, minViaEdgeToPadEdgeClearance: 0.1, minViaHoleDiameter: 0.3, minViaPadDiameter: 0.45,
  minViaHoleEdgeToViaHoleEdgeClearance: 0.25, minBoardEdgeClearance: 0.25, pcbStyle: { viaHoleDiameter: 0.3, viaPadDiameter: 0.45 }, schMaxTraceDistance: 2, schLayout: { layoutMode: 'none' }, schStyle: { defaultPassiveSize: 'xs' },
  pcbSx: Object.fromEntries(['footprint', 'capacitor', 'resistor'].map(k => [`& ${k} silkscreentext`, { visibility: 'hidden' }])) } as any
/** JLCPCB wants no break-off holes next to traces, so a tab with copper has a free lane in the middle. */
const holes = (free: boolean) => free ? [-1.5, -0.75, 0.75, 1.5] : [-1.5, -0.75, 0, 0.75, 1.5]
/** The frame around the boards, with the programmer on it. */
export function PanelFrame({ autorouter = savedRoutes('programmer') }: { autorouter?: any }) {
  const { width: w, height: h } = panelSize
  return <board name="programmer" {...panelSize} {...panelRules} autorouter={autorouter} routeRemaining>
    {modules.map(m => {
      const rect = (key: string, x: number, y: number, width: number, height: number) => <Fragment key={key}><cutout shape="rect" pcbX={m.x + x} pcbY={m.y + y} width={width} height={height} /></Fragment>
      const gaps = (t: number[]) => [...t, m.h / 2 + 2].map((y, i) => [i ? t[i - 1] + 2 : -m.h / 2, y - 2]).filter(([a, z]) => z > a + 0.01)
      const sides = [[-1, m.left], [1, m.right]] as const
      return <Fragment key={m.tag}>
        {/* Tabs at the top and bottom are 3 mm wide and stand beside the USB socket. */}
        {([[1, m.top ?? []], [-1, m.bottom ?? []]] as const).map(([s, t]) => <Fragment key={s}>
          {[...t, m.w / 2 + channel + 1.5].map((x, i, all) => [i ? all[i - 1] + 1.5 : -m.w / 2 - channel, x - 1.5]).map(([a, z]) => rect(`end${s}_${a}`, (a + z) / 2, s * (m.h / 2 + channel / 2), z - a, channel))}
          {t.flatMap(x => [-0.8, 0.8].map(d => <Fragment key={`${x}_${d}`}><hole diameter={bite} pcbX={m.x + x + d} pcbY={m.y + s * (m.h / 2 + 0.2)} /></Fragment>))}
        </Fragment>)}
        {sides.flatMap(([s, t]) => gaps(t).map(([a, z]) => rect(`side${s}_${a}`, s * (m.w / 2 + channel / 2), (a + z) / 2, channel, z - a)))}
        {sides.flatMap(([s, t]) => t.flatMap(y => holes(m.wired === (s < 0 ? 'left' : 'right')).map(d => <Fragment key={`${s}_${y}_${d}`}><hole diameter={bite} pcbX={m.x + s * (m.w / 2 + 0.2)} pcbY={m.y + y + d} /></Fragment>)))}
      </Fragment>
    })}
    {[[-1, 1], [1, 1], [-1, -1]].map(([sx, sy], i) => <Fragment key={i}><hole name={`TOOL${i + 1}`} diameter={2} pcbX={sx * (w / 2 - 2.5)} pcbY={sy * (h / 2 - 2.5)} /></Fragment>)}
    {/* JLCPCB wants fiducials at least 3.85 mm from the edge. */}
    {[[-1, 1], [1, 1], [1, -1]].map(([sx, sy], i) => <Fragment key={i}><fiducial name={`FID${i + 1}`} padDiameter={1} pcbX={sx * (w / 2 - 10)} pcbY={sy * (h / 2 - 3.85)} /></Fragment>)}
    {/* Printing only. The resetter had no logo and the motor driver had no name. */}
    {modules.map(({ name, tag, x, y }) => <Fragment key={tag}>
      {name === 'resetter-v3' && <SilkLogo side="bottom" x={x - 10.4} y={y - 12} size={5} />}
      {name === 'motor' && <><SilkText text="DC MOTOR DRIVER" x={x - 11.6} y={y + 8.1} size={1} /><SilkText text="DC MOTOR DRIVER" side="bottom" x={x + 1.5} y={y - 9.5} size={1.9} /></>}
    </Fragment>)}
    <Programmer />
    <silkscreentext text="USB-C PANEL 6   4 LAYER   0.8 mm" pcbX={0} pcbY={h / 2 - 2.5} fontSize={1.6} />
  </board>
}
