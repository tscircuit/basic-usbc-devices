import { systemblock } from "tscircuit"

type Point = [x: number, y: number]
type Flow = "signal" | "power"
type Link = {
  from: string
  to: string
  path: string
  flow: Flow
  label?: string
  at?: Point
  bidirectional?: boolean
  bridge?: boolean
}
type Block = {
  name: string
  pcbComponentNames: string[]
  at: Point
  title: string
  reference: string
  detail: string
}
type Diagram = {
  title: string
  subtitle: string
  height: number
  blocks: Block[]
  links: Link[]
}

const diagrams: Record<"camera" | "audio", Diagram> = {
  camera: {
    title: "USB camera",
    subtitle: "OV5640 image data, camera control, and board power",
    height: 480,
    blocks: [
      { name: "usb", pcbComponentNames: ["J_USB", "U_ESD"],
        at: [48, 150], title: "USB-C host", reference: "J_USB · U_ESD", detail: "USB data and VBUS" },
      { name: "mcu", pcbComponentNames: ["U_MCU", "SW_BOOT"],
        at: [341, 150], title: "ESP32-S3", reference: "U_MCU", detail: "UVC target · USB boot recovery" },
      { name: "translation", pcbComponentNames: ["U_DATA", "U_SYNC", "U_CTRL", "U_SCCB"],
        at: [634, 150], title: "Level translation", reference: "U_DATA · U_SYNC · U_CTRL · U_SCCB", detail: "Pixels, sync, clock and control" },
      { name: "camera-flex", pcbComponentNames: ["J_CAMERA"],
        at: [927, 150], title: "OV5640 camera flex", reference: "J_CAMERA", detail: "24-pin flex · autofocus module" },
      { name: "soft-start", pcbComponentNames: ["U_USB_PWR"],
        at: [48, 336], title: "USB power soft-start", reference: "U_USB_PWR", detail: "Ramps the USB 5 V rail" },
      { name: "regulator", pcbComponentNames: ["U_3V3"],
        at: [341, 336], title: "3.3 V regulator", reference: "U_3V3", detail: "ESP32-S3 and camera rails" },
      { name: "camera-rails", pcbComponentNames: ["U_IO", "U_AVDD"],
        at: [634, 336], title: "Camera rail sequencing", reference: "U_IO · U_AVDD", detail: "1.8 V I/O, then 2.8 V analog and AF" },
    ],
    links: [
      { from: "usb", to: "mcu", path: "M273 197H341", flow: "signal", label: "USB FS", at: [307, 183], bidirectional: true },
      { from: "mcu", to: "translation", label: "GPIO", path: "M566 197H634", flow: "signal", bidirectional: true },
      { from: "translation", to: "camera-flex", label: "DVP / SCCB", path: "M859 197H927", flow: "signal", bidirectional: true },
      { from: "usb", to: "soft-start", path: "M160 244V336", flow: "power", label: "VBUS", at: [190, 289] },
      { from: "soft-start", to: "regulator", path: "M273 383H341", flow: "power", label: "5 V", at: [307, 369] },
      { from: "regulator", to: "mcu", path: "M453 336V244", flow: "power", label: "3.3 V", at: [486, 289] },
      { from: "regulator", to: "camera-rails", path: "M566 383H634", flow: "power", label: "3.3 V", at: [600, 369] },
      { from: "camera-rails", to: "camera-flex", path: "M859 383H1039V244", flow: "power", label: "1.8 V + 2.8 V", at: [950, 369] },
    ],
  },
  audio: {
    title: "USB audio",
    subtitle: "I²S capture, class-D playback, and board power",
    height: 600,
    blocks: [
      { name: "usb", pcbComponentNames: ["J_USB", "U_ESD"],
        at: [48, 150], title: "USB-C host", reference: "J_USB · U_ESD", detail: "USB data and VBUS" },
      { name: "mcu", pcbComponentNames: ["U_MCU", "SW_BOOT"],
        at: [341, 150], title: "ESP32-S3", reference: "U_MCU", detail: "USB Audio target · I²S master" },
      { name: "amplifier", pcbComponentNames: ["U_AMP"],
        at: [634, 150], title: "Class-D amplifier", reference: "U_AMP · MAX98357A", detail: "I²S playback and enable" },
      { name: "speaker", pcbComponentNames: ["J_SPK"],
        at: [927, 150], title: "8 Ω speaker", reference: "J_SPK", detail: "Floating speaker connection" },
      { name: "microphone", pcbComponentNames: ["U_MIC"],
        at: [634, 309], title: "Digital microphone", reference: "U_MIC · SPH0645", detail: "Left-slot data · bottom acoustic port" },
      { name: "soft-start", pcbComponentNames: ["U_USB_PWR"],
        at: [48, 472], title: "USB power soft-start", reference: "U_USB_PWR", detail: "Ramps the USB 5 V rail" },
      { name: "regulator", pcbComponentNames: ["U_3V3"],
        at: [341, 472], title: "3.3 V regulator", reference: "U_3V3", detail: "ESP32-S3 and microphone supply" },
    ],
    links: [
      { from: "usb", to: "mcu", path: "M273 197H341", flow: "signal", label: "USB FS", at: [307, 183], bidirectional: true },
      { from: "mcu", to: "amplifier", path: "M566 197H634", flow: "signal", label: "I²S", at: [600, 183] },
      { from: "amplifier", to: "speaker", path: "M859 197H927", flow: "signal", label: "SPK ±", at: [893, 183] },
      { from: "mcu", to: "microphone", path: "M510 244V345H634", flow: "signal", label: "I²S clocks", at: [574, 331] },
      { from: "microphone", to: "mcu", path: "M634 372H486V244", flow: "signal", label: "Mic data", at: [566, 387] },
      { from: "usb", to: "soft-start", path: "M160 244V472", flow: "power", label: "VBUS", at: [189, 354] },
      { from: "soft-start", to: "regulator", path: "M273 520H341", flow: "power", label: "5 V", at: [307, 506] },
      { from: "regulator", to: "mcu", path: "M423 472V244", flow: "power", label: "3.3 V", at: [391, 414] },
      { from: "regulator", to: "microphone", path: "M566 521H742V403", flow: "power", label: "3.3 V", at: [649, 507] },
      { from: "soft-start", to: "amplifier", path: "M273 490H302V430H415Q423 411 431 430H734Q742 411 750 430H888V268H785V244", bridge: true, flow: "power", label: "5 V amp supply", at: [817, 415] },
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

function escapeText(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
}

function renderLink({ path, flow, label, at, bidirectional, bridge }: Link) {
  const color = palette[flow]
  return `${bridge ? `<path d="${path}" fill="none" stroke="#f4f7fa" stroke-width="9"/>` : ""}
    <path d="${path}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"
    marker-end="url(#${flow}-end)" ${bidirectional ? `marker-start="url(#${flow}-start)"` : ""}/>
    ${label && at ? `<text class="link-label" x="${at[0]}" y="${at[1]}" fill="${color}">${escapeText(label)}</text>` : ""}`
}

function renderBlock({ at: [x, y], title, reference, detail }: Block) {
  return `<g transform="translate(${x} ${y})">
    <rect width="225" height="94" rx="8" fill="#fff" stroke="#becbd4" stroke-width="1.4"/>
    <text class="reference" x="15" y="24">${escapeText(reference)}</text>
    <text class="block-title" x="15" y="47">${escapeText(title)}</text>
    <text class="detail" x="15" y="70">${escapeText(detail)}</text>
  </g>`
}

export function systemDiagram(board: keyof typeof diagrams) {
  const { title, subtitle, height, blocks, links } = diagrams[board]
  const markers = Object.entries(palette).map(([flow, color]) => `
    <marker id="${flow}-end" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0L8 4L0 8Z" fill="${color}"/>
    </marker>
    <marker id="${flow}-start" viewBox="0 0 8 8" refX="1" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M8 0L0 4L8 8Z" fill="${color}"/>
    </marker>`).join("")
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${height}" width="1200" height="${height}" role="img" aria-labelledby="title description">
  <title id="title">${escapeText(title)} system diagram</title>
  <desc id="description">${escapeText(subtitle)}</desc>
  <defs>${markers}</defs>
  <style>
    text { font-family: Inter, Arial, sans-serif; fill: #172d43; }
    .subtitle, .detail { fill: #455970; }
    .reference { fill: #52687d; font-size: 10.5px; font-weight: 700; letter-spacing: .35px; }
    .block-title { font-size: 17px; font-weight: 700; }
    .detail, .link-label { font-size: 12px; }
    .link-label { text-anchor: middle; font-weight: 700; paint-order: stroke; stroke: #f4f7fa; stroke-width: 4px; }
  </style>
  <rect width="1200" height="${height}" fill="#f4f7fa"/>
  <text x="48" y="63" font-size="38" font-weight="700">${escapeText(title)}</text>
  <text class="subtitle" x="50" y="95" font-size="17">${escapeText(subtitle)}</text>
  <g font-size="13" font-weight="700">
    <path d="M910 58h32" stroke="${palette.signal}" stroke-width="2.5" marker-end="url(#signal-end)"/>
    <text x="953" y="63">Signal</text>
    <path d="M1028 58h32" stroke="${palette.power}" stroke-width="2.5" marker-end="url(#power-end)"/>
    <text x="1071" y="63">Power</text>
  </g>
  <path d="M48 116H1152" stroke="#d5e0e8"/>
  ${links.map(renderLink).join("\n  ")}
  ${blocks.map(renderBlock).join("\n  ")}
</svg>\n`
}
