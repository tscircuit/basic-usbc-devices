import { assembly } from "@tscircuit/core"
import { CameraFlex, UsbPlug } from "./mating-assemblies"
import { CameraUsbRouting } from "./camera-usb-routing"
import { routeCamera } from "./fabrication-router"
import { viaLimits } from "./via-limits"
import { BoardSchematicSheet, schematicProps } from "./schematic-sheets"
import { BoardSystemDiagram } from "./system-diagrams"
import { CameraController } from "./controllers"
import { C, BoardEdgeKeepout, boardEdgeCopperMargin, LabelNet, Ldo, Mark, MountingHoles, Part, R, lands, type At, type Pad } from "./parts"
import { MediaUsb, usbFootprintOffset } from "./media-usb"

export const cameraSize = { width: 44, height: 39 }
const usbPort = { x: -11, y: -cameraSize.height / 2 + usbFootprintOffset }
const cameraPort = { x: 8.3, y: 15.5, rotation: 180 }
const dataTranslator = { x: 10.2, y: 8.3, rotation: 90 }
const dataBypass = { x: 6.95, y: 3.75, rotation: 90 }
const controlBus = { x: 2.95, y: 11.9 }
const controlBusBypass = { x: -1.3, y: 12.2 }
const [, translatorPinX, translatorPinY] = lands.tssop24[0]
const [, busSupplyPinX, busSupplyPinY] = lands.ssop8.find(([pin]) => pin === "7")!
const [, vbusPinX, vbusPinY] = lands.usb.find(([pin]) => pin === "A9")!

// Hirose FH19SC-24S-0.5SH(09) with the retainer pads opposite the signal row.
// Rotate the footprint so the flex enters from the board edge.
const cameraLands: Pad[] = [
  ...Array.from({ length: 24 }, (_, index): Pad => [String(index + 1), (index - 11.5) * 0.5, 1.25, 0.30, 0.8]),
  ["25", -6.75, -1.25, 0.60, 1.20],
  ["26", 6.75, -1.25, 0.60, 1.20],
]

function InputTranslator({ name, signals, x, y, rotation }: At & { name: string; signals: readonly string[] }) {
  const nets: Record<string, string> = {
    1: "V3V3", 2: "GND", 11: "GND", 12: "GND", 13: "GND", 22: "CAM_PWDN", 23: "CAM_1V8", 24: "CAM_1V8",
  }
  for (let index = 0; index < 8; index++) {
    const signal = signals[index]
    if (signal) nets[3 + index] = `CAM_${signal}`
    nets[21 - index] = signal ? `FPC_${signal}` : "GND"
  }
  return <Part name={name} mpn="SN74AXC8T245PWR" x={x} y={y} rotation={rotation}
    land={lands.tssop24} nets={nets} />
}

export function CameraBoard({ pcbX, pcbY, routing = true }: { pcbX?: number; pcbY?: number; routing?: boolean }) {
  const boardPoint = (x: number, y: number) => ({ x: (pcbX ?? 0) + x, y: (pcbY ?? 0) + y })
  const bypassRouter = routeCamera([
    {
      pads: [boardPoint(dataTranslator.x - translatorPinY, dataTranslator.y + translatorPinX),
        boardPoint(dataBypass.x, dataBypass.y - 0.51)],
      maxWidth: 0.15,
    },
    {
      pads: [boardPoint(controlBus.x + busSupplyPinX, controlBus.y + busSupplyPinY),
        boardPoint(controlBusBypass.x - 0.51, controlBusBypass.y)],
      maxWidth: 0.24,
    },
    // Preserve clearance from the receptacle's right locating drill.
    { pads: [boardPoint(usbPort.x + vbusPinX, usbPort.y + vbusPinY)], maxWidth: 0.35 },
  ])
  return <board name="USB_CAMERA" title="USB Camera" {...cameraSize} {...schematicProps("camera")} pcbX={pcbX} pcbY={pcbY} layers={4}
    thickness={1.6} {...viaLimits} solderMaskColor="blue"
    minViaHoleEdgeToViaHoleEdgeClearance={0.275} minViaEdgeToPadEdgeClearance={0.14}
    minTraceToPadEdgeClearance={0.14} minTraceToHoleEdgeClearance={0.20}
    routeRemaining={routing} autorouter={routing ? { local: true, algorithmFn: bypassRouter } : undefined} routingDisabled={!routing}>
    <BoardSchematicSheet board="camera" />
    <BoardSystemDiagram board="camera" />
    <copperpour name="Ground reference" layer="inner1" connectsTo="net.GND" boardEdgeMargin={boardEdgeCopperMargin} clearance={0.25} />
    <BoardEdgeKeepout {...cameraSize} />
    <MountingHoles {...cameraSize} />
    {/* Keep the bottom VBUS route clear of the left USB4105 locating drill. */}
    <keepout shape="circle" radius={0.53} pcbX={usbPort.x - 2.89} pcbY={usbPort.y + 2.605} layers={["bottom"]} />
    <Mark text="USB CAMERA" x={-8} y={17.7} size={1.15}/>
    <MediaUsb usbX={usbPort.x} bottom={-cameraSize.height / 2} supplyX={1.2} supplyY={-10} bootX={-17} bootY={-7.2} highSpeed />
    <CameraController />
    {/* Translate the hand-routed pair with the receptacle and controller. */}
    {routing && <CameraUsbRouting x={(pcbX ?? 0) + 2} y={(pcbY ?? 0) + 2} />}
    <LabelNet name="CAM_1V8" width={0.25} />
    <LabelNet name="CAM_2V8" width={0.28} />

    <Part name="J_CAMERA" mpn="FH19SC-24S-0.5SH(09)"
      {...cameraPort} land={cameraLands} nets={{
        2: "GND", 3: "FPC_SDA", 4: "CAM_2V8", 5: "FPC_SCL", 6: "FPC_RESET",
        7: "FPC_VSYNC", 8: "FPC_PWDN", 9: "FPC_HREF", 10: "CAM_CORE_INTERNAL",
        11: "CAM_1V8", 12: "FPC_D7", 13: "FPC_XCLK", 14: "FPC_D6", 15: "GND",
        16: "FPC_D5", 17: "FPC_PCLK", 18: "FPC_D4", 19: "FPC_D0", 20: "FPC_D3",
        21: "FPC_D1", 22: "FPC_D2", 23: "GND", 24: "CAM_2V8", 25: "GND", 26: "GND",
      }} />
    <Mark text="CAMERA FLEX" x={8.3} y={18.8} size={0.8} />
    <Mark text="1" x={14.05} y={18.8} size={0.8} />
    <C name="C_CORE" value="2.2uF" a="CAM_CORE_INTERNAL" b="GND" x={6.65} y={12.65} footprint="0402" />
    <C name="C_CORE_HF" value="100nF" a="CAM_CORE_INTERNAL" b="GND" x={8.9} y={12.65} footprint="0402" />

    <Ldo name="U_IO" volts="18" input="V3V3" enable="V3V3" output="CAM_1V8" x={18.6} y={5.6} rotation={90} />
    <C name="C_IO_IN" value="2.2uF" a="V3V3" b="GND" x={20.2} y={2.4} rotation={90} />
    <C name="C_IO_OUT" value="2.2uF" a="CAM_1V8" b="GND" x={20.55} y={7.65} rotation={90} />
    <Ldo name="U_AVDD" volts="28" input="V3V3" enable="AVDD_DELAY" output="CAM_2V8" x={19.2} y={12.8} />
    <C name="C_AVDD_IN" value="2.2uF" a="V3V3" b="GND" x={18.5} y={9.95} rotation={90} />
    <C name="C_AVDD_OUT" value="4.7uF" a="CAM_2V8" b="GND" x={16.35} y={13.45} rotation={90} footprint="0805"/>
    <R name="R_AVDD_DELAY" value="10k" a="CAM_1V8" b="AVDD_DELAY" x={15.8} y={9.9} />
    <C name="C_AVDD_DELAY" value="1uF" a="AVDD_DELAY" b="GND" x={15.85} y={6.2} />

    <InputTranslator name="U_DATA" signals={["D7", "D6", "D5", "D4", "D0", "D3", "D1", "D2"]}
      {...dataTranslator} />
    <InputTranslator name="U_SYNC" signals={["VSYNC", "HREF", "PCLK"]} x={11} y={-1.3} rotation={90} />
    <C name="C_DATA_3V3" value="100nF" a="V3V3" b="GND" {...dataBypass} footprint="0402" />
    <C name="C_DATA_1V8" value="100nF" a="CAM_1V8" b="GND" x={15.1} y={7.95} footprint="0402" />
    <C name="C_SYNC_3V3" value="100nF" a="V3V3" b="GND" x={15.65} y={-6.4} footprint="0402" />
    <C name="C_SYNC_1V8" value="100nF" a="CAM_1V8" b="GND" x={16.3} y={2.6} footprint="0402" />

    <Part name="U_CTRL" mpn="SN74LVC125APWR" land={lands.tssop14} x={1.9} y={3.5}
      nets={{ 1: "GND", 2: "CAM_XCLK", 3: "XCLK_BUF", 4: "GND", 5: "CAM_RESET", 6: "FPC_RESET",
        7: "GND", 8: "FPC_PWDN", 9: "CAM_PWDN", 10: "GND", 12: "GND", 13: "CAM_1V8", 14: "CAM_1V8" }} />
    <C name="C_CTRL" value="100nF" a="CAM_1V8" b="GND" x={4.9} y={6.75} footprint="0402" />
    <R name="R_XCLK" value="33" a="XCLK_BUF" b="FPC_XCLK" x={2.7} y={8.4} />
    <R name="R_PWDN" value="47k" a="V3V3" b="CAM_PWDN" x={1.0} y={-5.3} footprint="0402"/>
    <R name="R_RESET" value="47k" a="CAM_RESET" b="GND" x={3.1} y={-5.3} footprint="0402" />
    <R name="R_XCLK_BOOT" value="47k" a="CAM_XCLK" b="GND" x={5.2} y={-5.3} footprint="0402" />

    <Part name="U_SCCB" mpn="TXS0102DCTR" land={lands.ssop8} {...controlBus}
      nets={{ 1: "CAM_SCL", 2: "GND", 3: "CAM_1V8", 4: "FPC_SCL", 5: "FPC_SDA",
        6: "FPC_RESET", 7: "V3V3", 8: "CAM_SDA" }} />
    <C name="C_SCCB_3V3" value="100nF" a="V3V3" b="GND" {...controlBusBypass} footprint="0402" />
    <C name="C_SCCB_1V8" value="100nF" a="CAM_1V8" b="GND" x={0.1} y={14.4} footprint="0402" />
  </board>
}

export default function CameraAssembly(props: Parameters<typeof CameraBoard>[0]) {
  const { pcbX, pcbY } = props
  return <assembly.device name="Camera connected">
    <CameraBoard {...props} />
    <UsbPlug at={{ ...usbPort, boardX: pcbX, boardY: pcbY }} />
    <CameraFlex at={{ ...cameraPort, boardX: pcbX, boardY: pcbY }} />
  </assembly.device>
}
