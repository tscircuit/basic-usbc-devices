import { parts, SensorBoard } from './panel7/sensors'

export const panelSize = { width: 88, height: 83 }
const rows = [{ y: 19.5, h: 28 }, { y: -15.5, h: 36 }]
export const modules = rows.flatMap(({ y, h }) =>
  Object.entries(parts)
    .filter(([, part]) => part.h === h)
    .map(([id], i) => ({ id, x: 25 * (i - 1), y, w: 22, h }))
)

export default function Panel7() {
  return <panel name="panel7" {...panelSize} layoutMode="none" panelizationMethod="none">
    {modules.map(({id, x, y}) => <SensorBoard key={id} id={id} pcbX={x} pcbY={y} />)}
  </panel>
}

export function PanelFrame() {
  return <board {...panelSize} layers={2} thickness={1.6}>
    <schematicsheet name="mechanical_frame" />
    {[-35, 4, 35].map(y =>
      <cutout name={`channel_${y}`} shape="rect" pcbX={0} pcbY={y} width={78} height={3} />)}
    {rows.flatMap(({y, h}) => {
      const a = h / 4
      const slots = [[-h/2, -a-2.2], [-a+2.2, a-2.2], [a+2.2, h/2]]
      return [-37.5, -12.5, 12.5, 37.5].flatMap(x =>
        slots.map(([lo, hi]) => <cutout name={`slot_${x}_${y}_${lo}`} shape="rect"
          pcbX={x} pcbY={y+(lo+hi)/2} width={3} height={hi-lo} />))
    })}
    {modules.flatMap(({id, x, y, h}) => [-1, 1].flatMap(side =>
      [-h/4, h/4].flatMap(tab => [-2, -1, 0, 1, 2].map(i =>
        <hole name={`bite_${id}_${side}_${tab}_${i}`} diameter={0.5}
          pcbX={x+side*11.2} pcbY={y+tab+i*0.82} />))))}
    {[[-1,1],[1,1],[-1,-1]].map(([s,t],i) =>
      <hole name={`TOOL${i+1}`} diameter={2} pcbX={41.5*s} pcbY={39*t} />)}
    {[[-1,1],[1,1],[1,-1]].map(([s,t],i) =>
      <fiducial name={`FID${i+1}`} padDiameter={1} pcbX={35*s} pcbY={37.65*t} />)}
    <silkscreentext text="PANEL 7   /   USB-C SENSORS   /   D1   /   ENGINEERING SAMPLE" pcbY={39} fontSize={1} />
  </board>
}
