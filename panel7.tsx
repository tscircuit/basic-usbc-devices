import { parts, SensorBoard } from './panel7/sensors'

export const panelSize = { width: 73.5, height: 71.5 }
const rows = [{ y: 16, h: 25.5 }, { y: -13.75, h: 30 }]
export const modules = rows.flatMap(({ y, h }) =>
  Object.entries(parts)
    .filter(([, part]) => part.h === h)
    .map(([id], i) => ({ id, x: 20.5 * (i - 1), y, w: 18.5, h }))
)

export default function Panel7() {
  return <panel name="panel7" {...panelSize} layoutMode="none" panelizationMethod="none">
    {modules.map(({id, x, y}) => <SensorBoard key={id} id={id} pcbX={x} pcbY={y} />)}
  </panel>
}

export function PanelFrame() {
  return <board {...panelSize} layers={2} thickness={1.6}>
    <schematicsheet name="mechanical_frame" />
    {[-29.75, 2.25, 29.75].map(y =>
      <cutout name={`channel_${y}`} shape="rect" pcbX={0} pcbY={y} width={63.5} height={2} />)}
    {rows.flatMap(({y, h}) => {
      const a = h / 4
      const slots = [[-h/2, -a-2.2], [-a+2.2, a-2.2], [a+2.2, h/2]]
      return [-30.75, -10.25, 10.25, 30.75].flatMap(x =>
        slots.map(([lo, hi]) => <cutout name={`slot_${x}_${y}_${lo}`} shape="rect"
          pcbX={x} pcbY={y+(lo+hi)/2} width={2} height={hi-lo} />))
    })}
    {modules.flatMap(({id, x, y, h}) => [-1, 1].flatMap(side =>
      [-h/4, h/4].flatMap(tab => [-2, -1, 0, 1, 2].map(i =>
        <hole name={`bite_${id}_${side}_${tab}_${i}`} diameter={0.5}
          pcbX={x+side*9.45} pcbY={y+tab+i*0.82} />))))}
    {[[-1,1],[1,1],[-1,-1]].map(([s,t],i) =>
      <hole name={`TOOL${i+1}`} diameter={2} pcbX={34.25*s} pcbY={33.25*t} />)}
    {[[-1,1],[1,1],[1,-1]].map(([s,t],i) =>
      <fiducial name={`FID${i+1}`} padDiameter={1} pcbX={28*s} pcbY={32.15*t} />)}
    <silkscreentext text="PANEL 7   /   USB-C SENSORS   /   D4   /   ENGINEERING SAMPLE" pcbY={33.25} fontSize={1} />
  </board>
}
