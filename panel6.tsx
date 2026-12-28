import { SilkLogo, SilkText } from './silk'
import { Fragment } from 'react'
import { links } from './panel6-links'
import { Wiring } from './common'
import { savedRoutes } from './mini-routes'
import { modules, panelSize, programmerStep } from './panel6-layout'
const channel = 2.8, bite = 0.5
export const panelRules = { layers: 4, thickness: 1.6, isViaInPadAllowed: true, minTraceWidth: 0.105, minTraceToPadEdgeClearance: 0.1, minPadEdgeToPadEdgeClearance: 0.12, minViaEdgeToPadEdgeClearance: 0.1, minViaHoleDiameter: 0.3, minViaPadDiameter: 0.45,
  minViaHoleEdgeToViaHoleEdgeClearance: 0.25, minBoardEdgeClearance: 0.25, pcbStyle: { viaHoleDiameter: 0.3, viaPadDiameter: 0.45 }, schMaxTraceDistance: 2, schLayout: { layoutMode: 'none' }, schStyle: { defaultPassiveSize: 'xs' },
  pcbSx: Object.fromEntries(['footprint', 'capacitor', 'resistor'].map(k => [`& ${k} silkscreentext`, { visibility: 'hidden' }])) } as any
/** Hole edges are 0.32 mm apart: JLCPCB moves holes that are closer than 0.3 mm. It also wants no break-off holes next to traces, so a tab with copper has a free lane in the middle. */
const holes = (free: boolean, step = 0.82) => (free ? [-2, -1, 1, 2] : [-2, -1, 0, 1, 2]).map(n => n * step)
const neck = 2.3
/** Ground on the free parts of the frame, under the wires. */
const ground = [[-49.4, -45.3], [-5.8, -45.3], [-5.8, -26.9], [10, -26.9], [10, -44.9], [40.1, -44.9], [40.1, -11.1], [48.2, -11.1], [48.2, 49.4], [49.4, 49.4], [49.4, -49.4], [-49.4, -49.4]].map(([x, y]) => ({ x, y }))
/** The frame around the boards, with the wires from the programmer to the other boards. */
export function PanelFrame({ autorouter = savedRoutes('panel6') }: { autorouter?: any }) {
  const { width: w, height: h } = panelSize
  const mid = modules.find(m => m.flush)!.y, s = programmerStep.h / 2, back = -w / 2 + programmerStep.depth
  const outline = [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2], [-w / 2, mid - s], [back, mid - s], [back, mid + s], [-w / 2, mid + s]].reverse().map(([x, y]) => ({ x, y }))
  return <board name="panel6" {...panelSize} outline={outline} {...panelRules} autorouter={autorouter} routeRemaining>
    {modules.map(m => {
      const start = m.flush ? -m.w / 2 + neck : -m.w / 2 - channel
      const rect = (key: string, x: number, y: number, width: number, height: number) => <Fragment key={key}><cutout shape="rect" pcbX={m.x + x} pcbY={m.y + y} width={width} height={height} /></Fragment>
      // Half the width of a tab at the sides. A slot under 1 mm cannot be milled, so it stays closed.
      const tab = m.flush ? 2 : 2.2
      const gaps = (t: number[]) => [...t, m.h / 2 + tab].map((y, i) => [i ? t[i - 1] + tab : -m.h / 2, y - tab]).filter(([a, z]) => z > a + 0.99)
      const sides = ([[-1, m.left], [1, m.right]] as [number, number[]][]).filter(([s]) => !m.flush || s > 0)
      // The top hole of the programmer would touch the slot under Slate, so it is left out.
      return <Fragment key={m.tag}>
        {/* Tabs at the top and bottom are 3 mm wide and stand beside the USB socket. */}
        {/* The slot under the motor driver is also the top slot of the programmer. */}
        {([...(m.flush ? [] : [[1, m.top ?? []]]), [-1, m.bottom ?? []]] as [number, number[]][]).map(([s, t]) => <Fragment key={s}>
          {[...t, m.w / 2 + channel + 1.5].map((x, i, all) => [i ? all[i - 1] + 1.5 : start, x - 1.5]).map(([a, z]) => rect(`end${s}_${a}`, (a + z) / 2, s * (m.h / 2 + channel / 2), z - a, channel))}
          {t.flatMap(x => [-0.8, 0.8].map(d => <Fragment key={`${x}_${d}`}><hole diameter={bite} pcbX={m.x + x + d} pcbY={m.y + s * (m.h / 2 + 0.2)} /></Fragment>))}
        </Fragment>)}
        {m.notch && rect('notch', m.notch.x, -m.h / 2 + m.notch.depth / 2 - 0.05, m.notch.w, m.notch.depth + 0.1)}
        {m.flush && [[1, -0.7], [1, 0.7], [-1, -0.7], [-1, 0.7]].map(([s, d]) => <Fragment key={`n${s}_${d}`}><hole diameter={bite} pcbX={m.x - m.w / 2 + neck / 2 + d} pcbY={m.y + s * (m.h / 2 + 0.2)} /></Fragment>)}
        {sides.flatMap(([s, t]) => gaps(t).map(([a, z]) => rect(`side${s}_${a}`, s * (m.w / 2 + channel / 2), (a + z) / 2, channel, z - a)))}
        {sides.flatMap(([s, t]) => t.flatMap(y => holes(m.wired === (s < 0 ? 'left' : 'right'), m.flush ? 0.805 : 0.82).filter(d => !(m.flush && y + d > 6)).map(d => <Fragment key={`${s}_${y}_${d}`}><hole diameter={bite} pcbX={m.x + s * (m.w / 2 + 0.2)} pcbY={m.y + y + d} /></Fragment>)))}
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
    <copperpour name="GROUND_PLANE" layer="inner1" connectsTo="net.GND" clearance={0.25} outline={ground} />
    <copperpour name="GROUND" layer="bottom" connectsTo="net.GND" clearance={0.25} outline={ground} />
    {/* Stand-ins for the back pads of the boards. The real boards replace them when the panel is put together. */}
    {modules.map(({ tag }, i) => <Fragment key={tag}><chip name={`LINK_${tag}`} doNotPlace pcbX={0} pcbY={0} schX={-15 + i * 5} schY={0} schWidth={2} schHeight={5}
      pinLabels={Object.fromEntries(links.filter(l => l.tag === tag).map((l, n) => [`pin${n + 1}`, [l.kind]])) as any}
      footprint={<footprint>{links.filter(l => l.tag === tag).map((l, n) => <Fragment key={n}><smtpad layer={l.layer ?? 'bottom'} shape="circle" radius={l.radius ?? 0.7} pcbX={l.x} pcbY={l.y} portHints={[`pin${n + 1}`]} /></Fragment>)}</footprint>} /></Fragment>)}
    <Wiring nets={Object.fromEntries([...new Set(links.map(l => l.net))].map(net => [net, links.filter(l => l.net === net).map(l => `.LINK_${l.tag} > .pin${links.filter(q => q.tag === l.tag).indexOf(l) + 1}`)]))} />
    <SilkText text="PLUG IN ONE USB-C CABLE ABOVE. IT REACHES THE OTHER 7 BOARDS" x={-12} y={-47.4} size={1.3} />
    <silkscreentext text="USB-C PANEL 6   REV B   4 LAYER   1.6 mm" pcbX={0} pcbY={h / 2 - 2.5} fontSize={1.6} />
  </board>
}
