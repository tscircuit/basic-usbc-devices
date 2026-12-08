import { Fragment, type ComponentProps } from "react"
import { catalogProps } from "./jlcpcb-parts"
import landPatterns from "./kicad-lands.json"

export type Pad = readonly [
  label: string, x: number, y: number, width: number, height: number,
  drill?: readonly [number, number], nonPlated?: boolean, polygon?: { x: number; y: number }[],
]

export type At = { x: number; y: number; rotation?: number }
type WireMap = Readonly<Record<string, string>>
const copperLayers = ["top", "inner1", "inner2", "bottom"] as const
export const boardEdgeCopperMargin = 0.60
type PartProps = At & {
  name: string
  mpn?: string
  land: readonly Pad[]
  nets: WireMap
  standard?: "usb_c"
  insertionDirection?: "from_bottom" | "from_above"
  pinLabelsByPad?: Readonly<Record<string, string[]>>
  footprint?: ComponentProps<"chip">["footprint"]
  schWidth?: number
}

export const lands = landPatterns as unknown as Record<string, readonly Pad[]>

export function Part({ name, mpn, land, nets, x, y, rotation, standard, insertionDirection, pinLabelsByPad, footprint, schWidth }: PartProps) {
  const part = mpn ? catalogProps("named", mpn) : { cadModel: null, doNotPlace: true }
  const pins = land.filter((pad) => !pad[6])
  const pinLabels = Object.fromEntries(pins.map(([label], index) => [index + 1, pinLabelsByPad?.[label] ?? label]))
  const seen = new Set<string>()
  for (const [label] of pins) {
    if (seen.has(label)) throw new Error(`${name} has duplicate pad label ${label}`)
    seen.add(label)
  }
  for (const label of Object.keys(nets)) {
    if (!seen.has(label)) throw new Error(`${name} has no pad ${label}`)
  }

  let pinNumber = 0
  const props = {
    ...part,
    name,
    pcbX: x,
    pcbY: y,
    pcbRotation: rotation,
    pinLabels,
    footprint: footprint ?? (
      <footprint insertionDirection={insertionDirection}>
        {land.map(([label, px, py, width, height, drill, nonPlated, polygon], index) => {
          if (nonPlated) {
            if (!drill || drill[0] !== drill[1]) throw new Error(`Unsupported hole on ${name}`)
            return <Fragment key={index}><hole pcbX={px} pcbY={py} diameter={drill[0]} /></Fragment>
          }
          const portHints = [`pin${++pinNumber}`]
          if (polygon) {
            return <Fragment key={index}><smtpad portHints={portHints} shape="polygon" points={polygon} pcbX={px} pcbY={py} noSolderPaste /></Fragment>
          }
          if (!drill) {
            return <Fragment key={index}><smtpad portHints={portHints} shape="rect" width={width} height={height} pcbX={px} pcbY={py} /></Fragment>
          }
          if (drill[0] === drill[1]) {
            return <Fragment key={index}><platedhole portHints={portHints} shape="circle" holeDiameter={drill[0]} outerDiameter={Math.min(width, height)} pcbX={px} pcbY={py} /></Fragment>
          }
          return <Fragment key={index}><platedhole portHints={portHints} shape="pill" holeWidth={drill[0]} holeHeight={drill[1]} outerWidth={width} outerHeight={height} pcbX={px} pcbY={py} /></Fragment>
        })}
      </footprint>
    ),
  }
  return (
    <>
      {standard ? (
        <connector {...props} standard={standard} schWidth={schWidth}
          noConnect={pins.filter(([label]) => !nets[label]).map(([label]) => label)} />
      ) : <chip {...props} />}
      {pins.map(([label], index) => nets[label] ? (
        <Fragment key={label}><trace from={`.${name} > .pin${index + 1}`} to={`net.${nets[label]}`} /></Fragment>
      ) : null)}
    </>
  )
}

type PassiveProps = At & { name: string; value: string; a: string; b: string; footprint?: string }

function PassiveTraces({ name, a, b }: Pick<PassiveProps, "name" | "a" | "b">) {
  return <>
    <trace from={`.${name} > .pin1`} to={`net.${a}`} />
    <trace from={`.${name} > .pin2`} to={`net.${b}`} />
  </>
}

export function R({ name, value, a, b, x, y, rotation, footprint = "0603" }: PassiveProps) {
  return <>
    <resistor name={name} resistance={value} footprint={footprint} pcbX={x} pcbY={y} pcbRotation={rotation}
      {...catalogProps("resistor", `${footprint}:${value}`)} />
    <PassiveTraces name={name} a={a} b={b}/>
  </>
}

export function C({ name, value, a, b, x, y, rotation, footprint = "0603" }: PassiveProps) {
  return <>
    <capacitor name={name} capacitance={value} footprint={footprint} pcbX={x} pcbY={y} pcbRotation={rotation}
      {...catalogProps("capacitor", `${footprint}:${value}`)} />
    <PassiveTraces name={name} a={a} b={b}/>
  </>
}

export function Mark({ text, x, y, size = 0.9 }: { text: string; x: number; y: number; size?: number }) {
  return <silkscreentext text={text} pcbX={x} pcbY={y} fontSize={size} />
}

export function MountingHoles({ width, height }: { width: number; height: number }) {
  return [-1, 1].flatMap((xx) => [-1, 1].map((yy) => {
    const pcbX = xx * (width / 2 - 3.1)
    const pcbY = yy * (height / 2 - 3.1)
    return <Fragment key={`${xx}:${yy}`}>
      <hole pcbX={pcbX} pcbY={pcbY} diameter={2.2} />
    </Fragment>
  }))
}

export function LabelNet({ name, width }: { name: string; width: number }) {
  return <net name={name} nominalTraceWidth={width} isGroundNet={name === "GND"} />
}

let usbShellCount = 0
const usbLand: Pad[] = lands.usb
  // Opposite contacts are internally joined and share these copper lands.
  .filter(([name]) => !["B1", "B4", "B9", "B12"].includes(name))
  .map(([name, x, y, width, height, drill, npth]) => {
    // Shorten the two outer ground lands within GCT's 0.05 mm layout tolerance.
    // The pad centers stay aligned with the leads and clear the locating drills.
    if (name === "A1" || name === "A12") return [name, x, y, width, height - 0.05]
    return [name === "SH" ? `SHELL${++usbShellCount}` : name, x, y, width, height, drill, npth]
  })

// Use tscircuit's USB-C names in the schematic and keep the physical contact
// names as aliases. The paired VBUS and ground contacts share package lands.
const usbPinLabels = {
  A1: ["GND1", "A1", "B12"],
  A4: ["VBUS1", "A4", "B9"],
  A5: ["CC1", "A5"],
  A6: ["DP1", "A6"],
  A7: ["DM1", "A7"],
  A8: ["SBU1", "A8"],
  A9: ["VBUS2", "A9", "B4"],
  A12: ["GND2", "A12", "B1"],
  B5: ["CC2", "B5"],
  B6: ["DP2", "B6"],
  B7: ["DM2", "B7"],
  B8: ["SBU2", "B8"],
}

export function UsbReceptacle({ x, y }: At) {
  const nets: Record<string, string> = {
    A1: "GND", A12: "GND", A4: "USB_VBUS", A9: "USB_VBUS", A5: "CC1", B5: "CC2",
    A6: "USB_DP", B6: "USB_DP", A7: "USB_DM", B7: "USB_DM",
  }
  for (const [name] of usbLand) if (name.startsWith("SHELL")) nets[name] = "GND"
  return <Part name="J_USB" mpn="USB4105-GF-A" x={x} y={y} land={usbLand} nets={nets}
    standard="usb_c" pinLabelsByPad={usbPinLabels} schWidth={1.9} />
}

export function Ldo({ name, output, input, enable, x, y, rotation, volts }:
  At & { name: string; input: string; output: string; enable: string; volts: "18" | "28" | "33" }) {
  return <Part name={name} mpn={`TLV755${volts}PDBVR`} x={x} y={y} rotation={rotation}
    land={lands.sot23_5} nets={{ 1: input, 2: "GND", 3: enable, 5: output }} />
}

export function BoardEdgeKeepout({ width, height }: { width: number; height: number }) {
  const margin = 0.45
  return <>
    <keepout shape="rect" width={width} height={margin} pcbY={(height - margin) / 2} layers={[...copperLayers]} />
    <keepout shape="rect" width={width} height={margin} pcbY={-(height - margin) / 2} layers={[...copperLayers]} />
    <keepout shape="rect" width={margin} height={height} pcbX={(width - margin) / 2} layers={[...copperLayers]} />
    <keepout shape="rect" width={margin} height={height} pcbX={-(width - margin) / 2} layers={[...copperLayers]} />
  </>
}
