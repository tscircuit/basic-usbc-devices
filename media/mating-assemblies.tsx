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
  // Local -Y is the insertion side. The 51021 shoulder seats at the lip of the
  // C189700 mesh. The speaker and 120 mm lead use the Same Sky drawing.
  const shoulder = box([4.25, 1.06, 3.2], [0, -3.72, 1.6], 0.10)
  const tongue = box([2.95, 2.97, 1.50], [0, -1.73, 1.33], 0.08)
  const pinOffsets = [-0.625, 0.625]
  const channels = pinOffsets.map(x => box([0.45, 4.1, 0.62], [x, -2.25, 1.42]))
  const housing: Shape = {
    type: "subtract", shapes: [{ type: "union", shapes: [shoulder, tongue] }, ...channels],
  }

  const cable: Point[] = [
    [0, -4.25, 1.42], [0, -9, 1.42], [7, -14, 1.42], [22, -19, 1.42],
    [25, -25, 1.42], [19, -32, 1.42], [3, -36, 1.42], [-15, -37, 1.42],
    [-22, -43, 1.42], [-18, -48, 1.42], [-6, -52, 1.42], [0, -58, 2.30], [0, -62, 3.20],
  ]
  const wires = pinOffsets.map((offset, i) => wire(0.28, i === 0 ? red : black,
    cable.map(([x, y, z], j) => {
      const before = cable[Math.max(0, j - 1)]
      const after = cable[Math.min(cable.length - 1, j + 1)]
      const dx = after[0] - before[0]
      const dy = after[1] - before[1]
      const length = Math.hypot(dx, dy)
      return [x - offset * dy / length, y + offset * dx / length, z]
    }),
  ))
  return <Accessory name="J_SPK_Same_Sky_CES_30207_158L120_67" at={at} shapes={[
    paint(ivory, housing),
    ...wires,
    paint(black, { type: "hull", shapes: [
      cylinder(10, 6.5, [0, -72, 3.45]), cylinder(10, 6.5, [0, -82, 3.45]),
    ] }),
    paint([0.22, 0.23, 0.24], { type: "hull", shapes: [
      cylinder(8.7, 0.35, [0, -72, 6.7]), cylinder(8.7, 0.35, [0, -82, 6.7]),
    ] }),
    paint(black, cylinder(5.1, 0.55, [0, -77, 6.75])),
  ]} />
}
