import { assembly } from "@tscircuit/core"
import { SpeakerLead, UsbPlug } from "./mating-assemblies"
import { routeAudio } from "./fabrication-router"
import { viaLimits } from "./via-limits"
import { BoardSchematicSheet, schematicProps } from "./schematic-sheets"
import { BoardSystemDiagram } from "./system-diagrams"
import { AudioController } from "./controllers"
import { C, BoardEdgeKeepout, boardEdgeCopperMargin, LabelNet, Mark, MountingHoles, Part, R, lands } from "./parts"
import { microphoneFootprint, microphoneLands } from "./microphone-footprint"
import { speakerConnectorLands, speakerConnectorMpn } from "./speaker-connector"
import { MediaUsb, usbFootprintOffset } from "./media-usb"

export const audioSize = { width: 40, height: 40 }
const usbPort = { x: -10, y: -audioSize.height / 2 + usbFootprintOffset }
const speakerPort = { x: audioSize.width / 2 - 3.25, y: 6.5, rotation: 90 }
export function AudioBoard({ pcbX, pcbY, routing = true }: { pcbX?: number; pcbY?: number; routing?: boolean }) {
  return <board name="USB_AUDIO" title="USB Audio" {...audioSize} {...schematicProps("audio")} pcbX={pcbX} pcbY={pcbY} layers={4}
    thickness={1.6} {...viaLimits} solderMaskColor="blue"
    minViaHoleEdgeToViaHoleEdgeClearance={0.275} minViaEdgeToPadEdgeClearance={0.14}
    minTraceToPadEdgeClearance={0.14} minTraceToHoleEdgeClearance={0.20}
    autorouter={routing ? { local: true, algorithmFn: routeAudio } : undefined} routingDisabled={!routing}>
    <BoardSchematicSheet board="audio" />
    <BoardSystemDiagram board="audio" />
    <copperpour name="Ground reference" layer="inner1" connectsTo="net.GND" boardEdgeMargin={boardEdgeCopperMargin} clearance={0.25} />
    <BoardEdgeKeepout {...audioSize} />
    <MountingHoles {...audioSize} />
    <Mark text="USB AUDIO  /  REV G" x={-6.9} y={18.4} size={1.12} />
    <MediaUsb usbX={usbPort.x} bottom={-audioSize.height / 2} supplyX={2.2} supplyY={-10.2} bootX={-5.0} bootY={13.5} />
    <AudioController />
    <LabelNet name="SPK_P" width={0.25} />
    <LabelNet name="SPK_N" width={0.25} />

    <Part name="U_MIC" mpn="SPH0645LM4H-B-8" x={10.4} y={13.1} land={microphoneLands} footprint={microphoneFootprint}
      nets={{ 1: "I2S_WS", 2: "GND", 3: "GND", "3A": "GND", "3B": "GND", "3C": "GND",
        4: "I2S_BCLK", 5: "V3V3", 6: "MIC_DOUT" }} />
    <C name="C_MIC" value="100nF" a="V3V3" b="GND" x={12.9} y={14.1} footprint="0402" />
    <R name="R_MIC_DATA" value="100k" a="MIC_DOUT" b="GND" x={8} y={14.7} footprint="0402" />
    <Mark text="MIC PORT ON BACK" x={9.4} y={17.7} size={0.8} />

    <Part name="U_AMP" mpn="MAX98357AETE+T" land={lands.amplifier} x={11.7} y={3.4} rotation={90}
      nets={{ 1: "AMP_DIN", 2: "AMP_GAIN", 3: "GND", 4: "AMP_EN", 7: "MEDIA_5V",
        8: "MEDIA_5V", 9: "SPK_P", 10: "SPK_N", 11: "GND", 14: "I2S_WS", 15: "GND", 16: "I2S_BCLK", 17: "GND" }} />
    <C name="C_AMP_BULK" value="10uF" a="MEDIA_5V" b="GND" x={11.65} y={0.0} footprint="0805" />
    <C name="C_AMP_HF" value="100nF" a="MEDIA_5V" b="GND" x={8.45} y={0.0} footprint="0402" />
    <R name="R_AMP_SHDN" value="100k" a="AMP_EN" b="GND" x={6.8} y={-1.0} footprint="0402" />
    <R name="R_AMP_GAIN" value="100k" a="MEDIA_5V" b="AMP_GAIN" x={8.3} y={6.75} />
    <Part name="J_SPK" mpn={speakerConnectorMpn} land={speakerConnectorLands} insertionDirection="from_bottom"
      {...speakerPort} nets={{ 1: "SPK_P", 2: "SPK_N" }} />
    <Mark text="SPK" x={16.75} y={11.5} size={0.85} />
    <Mark text="+" x={14.6} y={4.9} size={0.8} />
  </board>
}

export default function AudioAssembly(props: Parameters<typeof AudioBoard>[0]) {
  const { pcbX, pcbY } = props
  return <assembly.device name="Audio connected">
    <AudioBoard {...props} />
    <UsbPlug at={{ ...usbPort, boardX: pcbX, boardY: pcbY }} />
    <SpeakerLead at={{ ...speakerPort, boardX: pcbX, boardY: pcbY }} />
  </assembly.device>
}
