import { boardSize, parts, SensorBoard } from './panel7/sensors'

export const panelSize = { width: 73.5, height: 72 }
const rows = [13.75, -13.75]
export const modules = Object.keys(parts).map((id, i) => ({
  id, x: 20.5 * (i % 3 - 1), y: rows[Math.floor(i / 3)], w: boardSize.width, h: boardSize.height
}))

export default function Panel7() {
  return <panel name="panel7" {...panelSize} layoutMode="none" panelizationMethod="none">
    {modules.map(({id, x, y}) => <SensorBoard key={id} id={id} pcbX={x} pcbY={y} />)}
  </panel>
}

// Nominal tab and channel extents. Use the frozen routed JSON for the merged R1 contours and local copper edits.
export function PanelFrame() {
  return <board {...panelSize} layers={2} thickness={1.6}>
    <schematicsheet name="mechanical_frame" />
    {[-27.5, 0, 27.5].map(y =>
      <cutout name={`channel_${y}`} shape="rect" pcbX={0} pcbY={y} width={63.5} height={2} />)}
    {rows.flatMap(y => {
      const h = boardSize.height
      const a = h / 4
      const slots = [[-h/2, -a-2.6], [-a+2.6, a-2.6], [a+2.6, h/2]]
      return [-30.75, -10.25, 10.25, 30.75].flatMap(x =>
        slots.map(([lo, hi]) => <cutout name={`slot_${x}_${y}_${lo}`} shape="rect"
          pcbX={x} pcbY={y+(lo+hi)/2} width={2} height={hi-lo} />))
    })}
    {modules.flatMap(({id, x, y, h}) => [-1, 1].flatMap(side =>
      [-h/4, h/4].flatMap(tab => [-2, -1, 0, 1, 2].map(i =>
        <hole name={`bite_${id}_${side}_${tab}_${i}`} diameter={0.5}
          pcbX={x+side*9.45} pcbY={y+tab+i*0.75} />))))}
    {[[-1,1],[1,1],[-1,-1]].map(([s,t],i) =>
      <hole name={`TOOL${i+1}`} diameter={2} pcbX={27*s} pcbY={32.15*t} />)}
    {[[-1,1],[1,1],[1,-1]].map(([s,t],i) =>
      <fiducial name={`FID${i+1}`} padDiameter={1} pcbX={32.9*s} pcbY={32.15*t} />)}
    <silkscreentext text="PANEL 7   /   USB-C SENSORS   /   D6   /   ENGINEERING SAMPLE" pcbY={32.15} fontSize={1} />
  </board>
}
