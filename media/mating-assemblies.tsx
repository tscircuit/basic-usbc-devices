import { assembly } from "@tscircuit/core"
import type { Color, JscadOperation, Vector3D } from "jscad-planner"
import type { At } from "./parts"

type Shape = JscadOperation
type Point = Vector3D
type MateAt = At & { boardX?: number; boardY?: number }

const boardTop = 0.8
const ivory: Color = [0.93, 0.88, 0.76]
const black: Color = [0.10, 0.12, 0.15]
const red: Color = [0.78, 0.10, 0.12]
const amber: Color = [0.97, 0.62, 0.15]
const silver: Color = [0.64, 0.69, 0.74]
const gold: Color = [0.77, 0.51, 0.18]
const flexOrange: Color = [0.72, 0.34, 0.09]

function move(vector: Point, shape: Shape): Shape {
  return { type: "translate", vector, shape }
}

function paint(color: Color, shape: Shape): Shape {
  return { type: "colorize", color, shape }
}

function box(size: Point, center: Point, roundRadius = 0): Shape {
  return move(center, roundRadius
    ? { type: "roundedCuboid", size, roundRadius, segments: 12 }
    : { type: "cuboid", size })
}

function cylinder(radius: number, height: number, center: Point): Shape {
  return { type: "cylinder", radius, height, center, resolution: 40 }
}

function wire(radius: number, color: Color, points: Point[]): Shape {
  const shapes: Shape[] = points.map(center => ({ type: "sphere", radius, center, resolution: 12 }))
  return paint(color, { type: "hullChain", shapes })
}

function Accessory({ name, at, shapes }: { name: string; at: MateAt; shapes: Shape[] }) {
  const { x, y, rotation = 0, boardX = 0, boardY = 0 } = at
  return <assembly.subassembly name={name} cadModel={{
    jscad: { type: "union", shapes },
    positionOffset: { x: boardX + x, y: boardY + y, z: boardTop },
    rotationOffset: { x: 0, y: 0, z: rotation },
  }} />
}

// Local -Y points out of each header. Depth and height here come from
// the housing drawings and the mating opening in the board's catalog mesh.
type JstFit = {
  mouth: number
  tip: number
  width: number
  length: number
  height: number
  centerZ: number
  tongueWidth: number
  tongueHeight: number
  pinZ: number
  pitch: number
  pinClearance: number
}

const speakerJstFit: JstFit = {
  mouth: -2.68, tip: 0.1, width: 3, length: 5, height: 2.8,
  centerZ: 1.53, tongueWidth: 2.1, tongueHeight: 1.75, pinZ: 1.83, pitch: 1, pinClearance: 0.38,
}

function jstLead(fit: JstFit, colors: Color[], cableEnd: number, wireRadius: number): Shape[] {
  const { mouth, tip, width, length, height, centerZ, tongueWidth, tongueHeight, pinZ, pitch, pinClearance } = fit
  const back = tip - length
  const body = box([width, mouth - back + 0.02, height], [0, (mouth + back) / 2 + 0.01, centerZ], 0.18)
  const tongue = box([tongueWidth, tip - mouth, tongueHeight], [0, (mouth + tip) / 2, centerZ], 0.12)
  const pinCenters = colors.map((_, i) => (i - (colors.length - 1) / 2) * pitch)
  const channels = pinCenters.map(x => box([pinClearance, length + 0.1, pinClearance], [x, (back + tip) / 2, pinZ]))
  const housing: Shape = { type: "subtract", shapes: [{ type: "union", shapes: [body, tongue] }, ...channels] }
  const leads = colors.map((color, i) => {
    const x = pinCenters[i]
    return wire(wireRadius, color, [
      [x, back - 0.02, pinZ], [x, back - 3, pinZ],
      [x - 0.55, (back + cableEnd) / 2, pinZ - 0.45], [x - 0.55, cableEnd, pinZ - 0.65],
    ])
  })
  return [paint(ivory, housing), ...leads]
}

export function UsbPlug({ at }: { at: MateAt }) {
  // USB-IF Type-C plug interface. The overmold and lead are example cable geometry.
  const shellHeight = 2.4
  const shellCenter: Point = [0, -1.525, 1.58]
  const shell: Shape = { type: "subtract", shapes: [
    box([8.25, 6.65, shellHeight], shellCenter, 1.1),
    box([7.91, 6.82, shellHeight - 0.34], shellCenter, 0.94),
  ] }
  return <Accessory name="J_USB_Type_C_Cable" at={at} shapes={[
    paint(silver, shell),
    paint(black, box([11.6, 13.6, 6.2], [0, -11.5, 1.58], 1.4)),
    paint(black, box([5.6, 4.8, 4.6], [0, -20.2, 1.58], 1.3)),
    wire(1.68, black, [[0, -21.9, 1.58], [0, -26, 1.58], [-1.4, -31, 1.15], [-3, -35, 0.95]]),
  ]} />
}

export function CameraFlex({ at }: { at: MateAt }) {
  // Nominal Seeed 114993115 drawing. The contact side is down, with pin 1
  // at negative local X (right in the assembled board's top view).
  const tailZ = 0.43
  const contacts = Array.from({ length: 24 }, (_, i) =>
    paint(gold, box([0.31, 2.5, 0.025], [(i - 11.5) * 0.5, -0.77, tailZ - 0.151])),
  )
  return <Accessory name="J_CAMERA_Seeed_114993115_OV5640" at={at} shapes={[
    paint(flexOrange, box([12.5, 4, 0.3], [0, -1.52, tailZ])),
    ...contacts,
    paint(amber, box([0.43, 0.65, 0.03], [-5.9, -3.05, tailZ + 0.151])),
    paint(flexOrange, box([6, 62.33, 0.12], [0, -34.65, tailZ])),
    paint(black, box([8.5, 8.5, 2.55], [0, -65.77, tailZ + 1.29], 0.22)),
    paint(black, cylinder(3.5, 2.72, [0, -65.77, tailZ + 3.9])),
    paint([0.12, 0.26, 0.32], cylinder(2.25, 0.19, [0, -65.77, tailZ + 5.33])),
    paint(silver, box([7, 6, 1.15], [0, -65.77, tailZ - 0.64], 0.12)),
    ...[-2.7, -1.35, 0, 1.35, 2.7].map(x =>
      paint(silver, box([0.53, 6, 5.95], [x, -65.77, tailZ - 4.02], 0.12))),
  ]} />
}

export function SpeakerLead({ at }: { at: MateAt }) {
  // Same Sky CMS-2853-28L152 reference speaker, reterminated in the JST SH housing.
  return <Accessory name="J_SPK_SHR_02V_S_and_8_Ohm_Speaker" at={at} shapes={[
    ...jstLead(speakerJstFit, [red, black], -27.3, 0.29),
    paint(silver, cylinder(14, 1.65, [0, -39, 3.675])),
    paint(black, cylinder(12.7, 0.55, [0, -39, 4.5])),
    paint([0.22, 0.23, 0.24], cylinder(4.65, 0.75, [0, -39, 4.6])),
    paint(silver, cylinder(8, 4.08, [0, -39, 1.42])),
    paint(black, box([3.4, 3.3, 2.6], [0, -26.6, 1.7], 0.2)),
  ]} />
}
