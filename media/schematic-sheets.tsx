import { Fragment } from "react"

type Section = {
  title: string
  x: number
  y: number
  rows: readonly (readonly string[])[]
}

const usb: Section = {
  title: "USB-C interface and protection", x: -25, y: 17,
  rows: [["J_USB", "U_ESD"], ["R_CC1", "R_CC2", "R_DP", "R_DM"]],
}
const supply: Section = {
  title: "USB power and 3.3 V supply", x: 0, y: 17,
  rows: [["U_USB_PWR", "U_3V3"], ["C_USB_IN", "C_USB_RAMP", "C_5V", "C_3V3"]],
}
const controller: Section = {
  title: "ESP32-S3 and recovery", x: 25, y: 17,
  rows: [["U_MCU"], ["SW_BOOT", "R_EN", "C_EN"], ["C_MCU_BULK", "C_MCU_BYPASS", "R_BOOT"]],
}

const sheets = {
  camera: {
    name: "USB Camera", index: 0,
    sections: [
      usb, supply, controller,
      { title: "Camera rail sequencing", x: -25, y: -3,
        rows: [["U_IO", "C_IO_IN", "C_IO_OUT"], ["U_AVDD", "C_AVDD_IN", "C_AVDD_OUT"], ["R_AVDD_DELAY", "C_AVDD_DELAY"]] },
      { title: "Pixel data and sync translation", x: 0, y: -3,
        rows: [["U_DATA", "U_SYNC"], ["C_DATA_3V3", "C_DATA_1V8", "C_SYNC_3V3", "C_SYNC_1V8"], ["J_CAMERA", "C_CORE", "C_CORE_HF"]] },
      { title: "Camera clock and control", x: 25, y: -3,
        rows: [["U_CTRL", "U_SCCB"], ["C_CTRL", "R_XCLK", "R_PWDN", "R_RESET"], ["R_XCLK_BOOT", "C_SCCB_3V3", "C_SCCB_1V8"]] },
    ],
  },
  audio: {
    name: "USB Audio", index: 1,
    sections: [
      usb, supply, controller,
      { title: "I²S microphone", x: -19, y: -3,
        rows: [["U_MIC", "C_MIC", "R_MIC_DATA"]] },
      { title: "I²S amplifier and speaker output", x: 15, y: -3,
        rows: [["U_AMP", "J_SPK"], ["C_AMP_BULK", "C_AMP_HF", "R_AMP_SHDN", "R_AMP_GAIN"]] },
    ],
  },
} satisfies Record<string, { name: string; index: number; sections: Section[] }>

type BoardName = keyof typeof sheets

export function schematicProps(board: BoardName) {
  const { name, sections } = sheets[board]
  return {
    schSheetName: name,
    manualEdits: {
      schematic_placements: sections.flatMap(({ x, y, rows }) => rows.flatMap((row, rowIndex) =>
        row.map((ref, column) => ({
          selector: `.${ref}`,
          relative_to: "group_center",
          center: { x: x + (column - (row.length - 1) / 2) * 6.25, y: y - 5.3 - rowIndex * 5 },
        })),
      )),
    },
  }
}

export function BoardSchematicSheet({ board }: { board: BoardName }) {
  const { name, index, sections } = sheets[board]
  return <schematicsheet name={name} displayName={name} sheetIndex={index} sheetWidth={760} sheetHeight={450}>
    <schematictext schX={0} schY={21} text={name} fontSize={1.3} color="#174653" />
    {sections.map(({ title, x, y }) =>
      <Fragment key={title}><schematictext schX={x} schY={y} text={title} fontSize={0.86} color="#174653" /></Fragment>,
    )}
  </schematicsheet>
}
