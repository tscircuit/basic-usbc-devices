import { systemblock } from "tscircuit"

type Flow = "signal" | "power"
type Link = {
  from: string
  to: string
  flow: Flow
  label?: string
  bidirectional?: boolean
}
type Block = {
  name: string
  pcbComponentNames: string[]
  title: string
  detail: string
}
type Diagram = {
  title: string
  subtitle: string
  blocks: Block[]
  links: Link[]
}

const diagrams: Record<"camera" | "audio", Diagram> = {
  camera: {
    title: "USB camera",
    subtitle: "OV5640 image data, camera control, and board power",
    blocks: [
      { name: "usb", pcbComponentNames: ["J_USB", "U_ESD"],
        title: "USB-C host", detail: "USB data and VBUS" },
      { name: "mcu", pcbComponentNames: ["U_MCU", "SW_BOOT"],
        title: "CH32V317WCU6", detail: "Planned timer-triggered GPIO capture" },
      { name: "translation", pcbComponentNames: ["U_DATA", "U_SYNC", "U_CTRL", "U_SCCB"],
        title: "Level translation", detail: "Pixels, sync, clock and control" },
      { name: "camera-flex", pcbComponentNames: ["J_CAMERA"],
        title: "OV5640 camera flex", detail: "24-pin flex · autofocus module" },
      { name: "soft-start", pcbComponentNames: ["U_USB_PWR"],
        title: "USB power soft-start", detail: "Ramps the USB 5 V rail" },
      { name: "regulator", pcbComponentNames: ["U_3V3"],
        title: "3.3 V regulator", detail: "Controller and camera rails" },
      { name: "camera-rails", pcbComponentNames: ["U_IO", "U_AVDD"],
        title: "Camera rail sequencing", detail: "1.8 V I/O, then 2.8 V analog and AF" },
    ],
    links: [
      { from: "usb", to: "mcu", flow: "signal", label: "USB 2.0", bidirectional: true },
      { from: "mcu", to: "translation", label: "GPIO", flow: "signal", bidirectional: true },
      { from: "translation", to: "camera-flex", label: "DVP / SCCB", flow: "signal", bidirectional: true },
      { from: "usb", to: "soft-start", flow: "power", label: "VBUS" },
      { from: "soft-start", to: "regulator", flow: "power", label: "5 V" },
      { from: "regulator", to: "mcu", flow: "power", label: "3.3 V" },
      { from: "regulator", to: "camera-rails", flow: "power", label: "3.3 V" },
      { from: "camera-rails", to: "camera-flex", flow: "power", label: "1.8 V + 2.8 V" },
    ],
  },
  audio: {
    title: "USB audio",
    subtitle: "I²S capture, class-D playback, and board power",
    blocks: [
      { name: "usb", pcbComponentNames: ["J_USB", "U_ESD"],
        title: "USB-C host", detail: "USB data and VBUS" },
      { name: "mcu", pcbComponentNames: ["U_MCU", "SW_BOOT"],
        title: "RP2354A", detail: "USB Audio target · PIO I²S" },
      { name: "amplifier", pcbComponentNames: ["U_AMP"],
        title: "Class-D amplifier", detail: "I²S playback and enable" },
      { name: "speaker", pcbComponentNames: ["J_SPK"],
        title: "8 Ω speaker", detail: "1.25 mm PicoBlade" },
      { name: "microphone", pcbComponentNames: ["U_MIC"],
        title: "Digital microphone", detail: "Left-slot data · bottom acoustic port" },
      { name: "soft-start", pcbComponentNames: ["U_USB_PWR"],
        title: "USB power soft-start", detail: "Ramps the USB 5 V rail" },
      { name: "regulator", pcbComponentNames: ["U_3V3"],
        title: "3.3 V regulator", detail: "RP2354A and microphone supply" },
    ],
    links: [
      { from: "usb", to: "mcu", flow: "signal", label: "USB FS", bidirectional: true },
      { from: "mcu", to: "amplifier", flow: "signal", label: "I²S" },
      { from: "amplifier", to: "speaker", flow: "signal", label: "SPK ±" },
      { from: "mcu", to: "microphone", flow: "signal", label: "I²S clocks" },
      { from: "microphone", to: "mcu", flow: "signal", label: "Mic data" },
      { from: "usb", to: "soft-start", flow: "power", label: "VBUS" },
      { from: "soft-start", to: "regulator", flow: "power", label: "5 V" },
      { from: "regulator", to: "mcu", flow: "power", label: "3.3 V" },
      { from: "regulator", to: "microphone", flow: "power", label: "3.3 V" },
      { from: "soft-start", to: "amplifier", flow: "power", label: "5 V amp supply" },
    ],
  },
}

const palette = { signal: "#235fa5", power: "#9b541b" }

export function BoardSystemDiagram({ board }: { board: keyof typeof diagrams }) {
  const { title, subtitle, blocks, links } = diagrams[board]
  return (
    <systemblock.page name={board} displayName={title} description={subtitle} direction="down">
      {blocks.map(({ name, title, detail, pcbComponentNames }) => (
        <systemblock.component key={name} name={name} displayName={title}
          description={detail} pcbComponentNames={pcbComponentNames} />
      ))}
      {links.map(({ from, to, label, flow, bidirectional }) => (
        <systemblock.connection key={`${from}:${to}`} from={from} to={to}
          label={label} kind={flow} color={palette[flow]} direction={bidirectional ? "both" : "forward"} />
      ))}
    </systemblock.page>
  )
}
