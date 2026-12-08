import { Fragment } from "react"

type Section = {
  title: string
  x: number
  y: number
  titleX?: number
  rows: readonly (readonly string[])[]
}

const usb: Section = {
  title: "USB-C interface and protection", x: -33, y: 28,
  rows: [["J_USB", "U_ESD"], ["R_CC1", "R_CC2"]],
}
const supply: Section = {
  title: "USB power and 3.3 V supply", x: 0, y: 28,
  rows: [["U_USB_PWR", "U_3V3"], ["C_USB_IN", "C_USB_RAMP", "C_5V", "C_3V3"]],
}
const sheets = {
  camera: {
    name: "USB Camera", index: 0,
    sections: [
      usb, supply,
      { title: "CH32V317WCU6 and USB boot", x: 33, y: 28,
        rows: [["U_MCU"], ["SW_BOOT", "R_BOOT0", "R_BOOT1"], ["R_RST", "C_RST"]] },
      { title: "8 MHz crystal and core supply", x: -33, y: 6,
        rows: [["Y_MCU", "C_XIN", "C_XOUT"], ["C_KERN", "C_VPHY"]] },
      { title: "Controller supply bypass", x: 0, y: 6,
        rows: [["C_VBAT", "C_VDDA", "C_VIO4", "C_VIO1"], ["C_VDD2", "C_VIO2", "C_VIO3", "C_VDD3"]] },
      { title: "Camera rail sequencing", x: 33, y: 6,
        rows: [["U_IO", "C_IO_IN", "C_IO_OUT"], ["U_AVDD", "C_AVDD_IN", "C_AVDD_OUT"], ["R_AVDD_DELAY", "C_AVDD_DELAY"]] },
      { title: "Pixel data and sync translation", x: -27, y: -16,
        rows: [["U_DATA", "U_SYNC"], ["C_DATA_3V3", "C_DATA_1V8", "C_SYNC_3V3", "C_SYNC_1V8"], ["J_CAMERA", "C_CORE", "C_CORE_HF"]] },
      { title: "Camera clock and control", x: 20, y: -16,
        rows: [["U_CTRL", "U_SCCB"], ["C_CTRL", "R_XCLK", "R_PWDN", "R_RESET"], ["R_XCLK_BOOT", "C_SCCB_3V3", "C_SCCB_1V8"]] },
    ],
  },
  audio: {
    name: "USB Audio", index: 1,
    sections: [
      { ...usb, rows: [...usb.rows, ["R_DP", "R_DM"]] }, supply,
      { title: "RP2354A and BOOTSEL", x: 33, y: 28,
        rows: [["U_MCU"], ["SW_BOOT", "R_RUN", "R_BOOT"]] },
      { title: "12 MHz crystal", x: -33, y: 6,
        rows: [["Y_MCU", "R_XOUT"], ["C_XIN", "C_XOUT"]] },
      { title: "1.1 V core regulator", x: 0, y: 6,
        rows: [["L_CORE", "C_REG_IN", "C_REG_OUT"], ["R_REG_AVDD", "C_REG_AVDD"], ["C_DV1", "C_DV2", "C_DV3"]] },
      { title: "Controller supply bypass", x: 33, y: 6,
        rows: [["C_VIO1", "C_VIO2", "C_VIO3"], ["C_VIO4", "C_VIO5", "C_VIO6"], ["C_VQSPI", "C_VUSB", "C_ADC"]] },
      { title: "I²S microphone", x: -26, y: -16,
        rows: [["U_MIC", "C_MIC", "R_MIC_DATA"]] },
      { title: "I²S amplifier and speaker output", x: 20, y: -16,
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
  return <schematicsheet name={name} displayName={name} sheetIndex={index} sheetWidth={1020} sheetHeight={750}>
    <schematictext schX={0} schY={35} text={name} fontSize={1.3} color="#174653" />
    {(sections as readonly Section[]).map(({ title, titleX, x, y }) =>
      <Fragment key={title}><schematictext schX={titleX ?? x} schY={y} text={title} fontSize={0.86} color="#174653" /></Fragment>,
    )}
  </schematicsheet>
}
