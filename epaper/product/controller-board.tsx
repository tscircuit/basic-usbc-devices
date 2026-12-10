import { supplierPartsEngine } from "./supplier-stock"
import { angleCleanupRouter } from "./route-angle-cleanup"
import { Fragment, type ComponentType, type ReactNode } from "react"
import type { CapacitorProps, ResistorProps } from "@tscircuit/props"
import { CL05B104KO5NNNC } from "../imports/CL05B104KO5NNNC"
import { CL10A105KB8NNNC } from "../imports/CL10A105KB8NNNC"
import { CC0603KRX7R9BB104 } from "../imports/CC0603KRX7R9BB104"
import { CL21A106KAYNNNE } from "../imports/CL21A106KAYNNNE"
import { A_0402CG150J500NT } from "../imports/A_0402CG150J500NT"
import { UMK212BBJ475KG_T } from "../imports/UMK212BBJ475KG_T"
import { CL31A106KBHNNNE } from "../imports/CL31A106KBHNNNE"
import { A_0603WAF5101T5E } from "../imports/A_0603WAF5101T5E"
import { A_0603WAF270JT5E } from "../imports/A_0603WAF270JT5E"
import { A_0402WGF1001TCE } from "../imports/A_0402WGF1001TCE"
import { A_0603WAF1002T5E } from "../imports/A_0603WAF1002T5E"
import { A_0603WAF1004T5E } from "../imports/A_0603WAF1004T5E"
import { TYPE_C_31_M_12 } from "../imports/TYPE_C_31_M_12"
import { FBF05FT_R470_00L } from "../imports/FBF05FT_R470_00L"
import { RP2040 } from "../imports/RP2040"
import { W25Q16JVUXIQ } from "../imports/W25Q16JVUXIQ"
import { TPS22918DBVR } from "../imports/TPS22918DBVR"
import { A_0603B103K500NT } from "../imports/A_0603B103K500NT"
import { AP2112K_3_3TRG1 } from "../imports/AP2112K_3_3TRG1"
import { ABM8_272_T3 } from "../imports/ABM8_272_T3"
import { AFC01_S24FCA_00 } from "../imports/AFC01_S24FCA_00"
import { USBLC6_2SC6 } from "../imports/USBLC6_2SC6"
import { SI1308EDL_T1_GE3 } from "../imports/SI1308EDL_T1_GE3"
import { A_1206L050_33NR } from "../imports/A_1206L050_33NR"
import { TS_1088_AR02016 } from "../imports/TS_1088_AR02016"
import { MBR0530T1G } from "../imports/MBR0530T1G"
import { FHD252012S_100MT } from "../imports/FHD252012S_100MT"


const capacitorParts: Record<string, ComponentType<Omit<CapacitorProps, "capacitance">>> = {
  C1525: CL05B104KO5NNNC,
  C15849: CL10A105KB8NNNC,
  C14663: CC0603KRX7R9BB104,
  C15850: CL21A106KAYNNNE,
  C1548: A_0402CG150J500NT,
  C412634: UMK212BBJ475KG_T,
  C13585: CL31A106KBHNNNE,
  C57112: A_0603B103K500NT,
}
const resistorParts: Record<string, ComponentType<Omit<ResistorProps, "resistance">>> = {
  C23186: A_0603WAF5101T5E,
  C25190: A_0603WAF270JT5E,
  C11702: A_0402WGF1001TCE,
  C25804: A_0603WAF1002T5E,
  C22935: A_0603WAF1004T5E,
  C382278: FBF05FT_R470_00L,
}

// RP2040 QFN-56 and external QSPI flash follow Raspberry Pi's minimal design:
// https://datasheets.raspberrypi.com/rp2040/hardware-design-with-rp2040.pdf
// Raw panel: Good Display GDEY075T7 / UC8179, 24 contacts at 0.5 mm pitch.
export const epaperSize = {width: 32, height: 42} as const
const net = (name: string) => `net.${name}`
const sheetOf = (section: string) => ["USB", "Inrush", "Power"].includes(section) ? "SHEET_POWER"
  : ["Flash", "Control"].includes(section) ? "SHEET_SERVICE"
  : ["Panel", "PanelPower", "Boost", "PanelCaps"].includes(section) ? "SHEET_DISPLAY" : "SHEET_MCU"

type CapRow = readonly [string, string, string, string, string, number, number, number, string, number, number]
type ResRow = readonly [string, string, string, string, string, string, number, number, number, string, number, number]
type HvCapRow = readonly [string, string, string, string, string, string, number, number, string, number, number]

const caps: readonly CapRow[] = [
  // name, value, package, LCSC, rail, pcbX, pcbY, rotation, section, schX, schY
  ["C1", "1uF", "0603", "C15849", "VBUS", -8, -16, 0, "USB", -4, 3.5],
  ["C2", "100nF", "0603", "C14663", "VBUS", 7.2, -16, 0, "USB", -2.6, 3.5],
  ["C3", "1uF", "0603", "C15849", "VSYS", -12.5, -8, 0, "Power", 2, -5.5],
  ["C4", "10uF", "0805", "C15850", "V3V3", -12.5, -9.8, 0, "Power", 7, -5.5],
  ["C5", "1uF", "0603", "C15849", "VSYS", 12.6, 1, 0, "PanelPower", -11, -6],
  ["C6", "10uF", "0805", "C15850", "EPD_3V3", 12.6, 6.8, 0, "PanelPower", -7, -6],
  ["C7", "100nF", "0402", "C1525", "V3V3", 2.3, -6, 180, "Decoupling", 3.5, -1.5],
  ["C8", "100nF", "0402", "C1525", "V3V3", 2.3, -3, 180, "Decoupling", 4.9, -1.5],
  ["C9", "100nF", "0402", "C1525", "V3V3", -2.5, 1.2, 90, "Decoupling", 6.3, -1.5],
  ["C10", "100nF", "0402", "C1525", "V3V3", -8.1, -3.4, 180, "Decoupling", 7.699999999999999, -1.5],
  ["C11", "100nF", "0402", "C1525", "V3V3", -8.1, -6.6, 180, "Decoupling", 9.1, -1.5],
  ["C12", "100nF", "0402", "C1525", "V3V3", 0.8, -9.4, 270, "Decoupling", 10.5, -1.5],
  ["C13", "100nF", "0402", "C1525", "V3V3", -7.8, -9.2, 180, "Decoupling", 3.5, -3.0],
  ["C14", "100nF", "0402", "C1525", "V3V3", -1, -9.4, 270, "Decoupling", 4.9, -3.0],
  ["C15", "1uF", "0603", "C15849", "V3V3", -7, -11.2, 270, "Decoupling", 6.3, -3.0],
  ["C16", "1uF", "0603", "C15849", "VCORE", -4.6, -12.6, 270, "Decoupling", 3.5, -5],
  ["C17", "100nF", "0402", "C1525", "VCORE", -4.5, 1.1, 90, "Decoupling", 4.9, -5],
  ["C18", "100nF", "0402", "C1525", "VCORE", 2.7, -4.5, 180, "Decoupling", 6.3, -5],
  ["C19", "100nF", "0402", "C1525", "V3V3", 5.5, -11.2, 270, "Flash", 5, 1],
  ["C20", "15pF", "0402", "C1548", "XIN", 0.4, 3.6, 90, "Clock", 3.5, 2.8],
  ["C21", "15pF", "0402", "C1548", "XOSC_OUT", -5.5, 4.6, 0, "Clock", 7, 2.8],
  // Only C1, C2 and C37 are directly exposed to USB hot-plug. All bulk
  // capacitors are behind U6; C38 programs a roughly 26 ms rise at 5 V.
  ["C37", "1uF", "0603", "C15849", "USB_FUSED", -13.8, 1.6, 180, "Inrush", -6, 9],
  ["C38", "10nF", "0603", "C57112", "INRUSH_CT", -8.9, -1.4, 90, "Inrush", 2, 9],
  // Display high-voltage rail capacitors; selected parts are all rated 50 V.
  ["C22", "1uF", "0603", "C15849", "EPD_VSHR", 9.4, 12.8, 180, "PanelCaps", 1, -5],
  ["C23", "1uF", "0603", "C15849", "EPD_3V3", 5.8, 12.6, 180, "PanelPower", -5.6, -6],
  ["C24", "1uF", "0603", "C15849", "EPD_VDD", 2.3, 12.6, 0, "PanelCaps", 3, -5],
  ["C25", "1uF", "0603", "C15849", "EPD_VCOM", -1.1, 12.6, 180, "PanelCaps", 5, -5],
] as const

const resistors: readonly ResRow[] = [
  ["R1", "5.1k", "0603", "C23186", "CC1", "GND", -8.5, -13.5, 90, "USB", -4, -0.5],
  ["R2", "5.1k", "0603", "C23186", "CC2", "GND", 7, -13.5, 90, "USB", -2, -0.5],
  ["R3", "27", "0603", "C25190", "USB_DM", "USB_DM_MCU", -4.7, -9.7, 90, "USB", 3, 2],
  ["R4", "27", "0603", "C25190", "USB_DP", "USB_DP_MCU", -2.8, -9.7, 90, "USB", 3, 0.1],
  ["R5", "1k", "0402", "C11702", "QSPI_SS", "BOOT_N", 7.5, -8.5, 90, "Flash", -5.5, 2],
  ["R6", "10k", "0603", "C25804", "V3V3", "QSPI_SS", 7.5, -5.5, 90, "Flash", 4, 4.2],
  ["R7", "1k", "0402", "C11702", "XOUT", "XOSC_OUT", -6, 2.4, 90, "Clock", 8, 5],
  ["R8", "10k", "0603", "C25804", "V3V3", "RUN", -7.5, 1.7, 90, "Control", -9, -4],
  ["R9", "10k", "0603", "C25804", "EPD_EN", "GND", 9.5, 1.3, 270, "PanelPower", -11, -3.5],
  ["R10", "1M", "0603", "C22935", "EPD_GDR", "GND", 14, 11.8, 0, "Boost", -6, 2],
  ["R11", "0.47", "0805", "C382278", "EPD_RESE", "GND", 13.5, 14.1, 0, "Boost", -3, 2],
  ["R12", "10k", "0603", "C25804", "EPD_3V3", "EPD_CS", 10, 17, 90, "Panel", 3, 3],
  ["R13", "10k", "0603", "C25804", "EPD_3V3", "EPD_RST", -10, 17, 90, "Panel", 5, 3],
  ["R14", "27", "0603", "C25190", "SCK_MCU", "EPD_SCK", 3.5, 0.5, 0, "Panel", 4.5, -1.2],
  ["R15", "27", "0603", "C25190", "MOSI_MCU", "EPD_MOSI", 3.5, 2.5, 0, "Panel", 12, -1.2],
] as const

const highVoltageCaps: readonly HvCapRow[] = [
  ["C26", "4.7uF", "C412634", "0805", "EPD_3V3", "GND", 12.6, 9.3, "PanelPower", -4.2, -6],
  ["C27", "4.7uF", "C412634", "0805", "EPD_SW", "EPD_PUMP", 8.5, 7.8, "Boost", -4, 5.5],
  ["C28", "10uF", "C13585", "1206", "EPD_VGH", "GND", -5.7, 10.5, "PanelCaps", 1, -7],
  ["C29", "10uF", "C13585", "1206", "EPD_VSH", "GND", -11.2, 10.5, "PanelCaps", 3, -7],
  ["C30", "10uF", "C13585", "1206", "EPD_VSL", "GND", -11.2, 7.3, "PanelCaps", 5, -7],
  ["C31", "10uF", "C13585", "1206", "EPD_VGL", "GND", -5.7, 7.5, "PanelCaps", 7, -7],
] as const


// Pin numbers are physical package pins, not GPIO indices. Keep the panel's
// GP8..GP14 assignment so the image protocol and SPI1 signals stay consistent.
const mcuConnections = {
  pin1: net("V3V3"), pin10: net("V3V3"), pin22: net("V3V3"), pin33: net("V3V3"),
  pin42: net("V3V3"), pin43: net("V3V3"), pin44: net("V3V3"), pin48: net("V3V3"), pin49: net("V3V3"),
  pin23: net("VCORE"), pin45: net("VCORE"), pin50: net("VCORE"),
  pin19: net("GND"), pin57: net("GND"),
  pin20: net("XIN"), pin21: net("XOUT"), pin24: net("SWCLK"), pin25: net("SWDIO"), pin26: net("RUN"),
  pin46: net("USB_DM_MCU"), pin47: net("USB_DP_MCU"),
  pin51: net("QSPI_SD3"), pin52: net("QSPI_SCLK"), pin53: net("QSPI_SD0"),
  pin54: net("QSPI_SD2"), pin55: net("QSPI_SD1"), pin56: net("QSPI_SS"),
  pin11: net("EPD_DC"), pin12: net("EPD_CS"), pin13: net("SCK_MCU"), pin14: net("MOSI_MCU"),
  pin15: net("EPD_RST"), pin16: net("EPD_BUSY"), pin17: net("EPD_EN"),
} as const
const panelConnections = {
  pin2: net("EPD_GDR"), pin3: net("EPD_RESE"), pin5: net("EPD_VSHR"),
  pin8: net("GND"), pin9: net("EPD_BUSY"), pin10: net("EPD_RST"), pin11: net("EPD_DC"),
  pin12: net("EPD_CS"), pin13: net("EPD_SCK"), pin14: net("EPD_MOSI"),
  pin15: net("EPD_3V3"), pin16: net("EPD_3V3"), pin17: net("GND"), pin18: net("EPD_VDD"),
  pin20: net("EPD_VSH"), pin21: net("EPD_VGH"), pin22: net("EPD_VSL"),
  pin23: net("EPD_VGL"), pin24: net("EPD_VCOM"), pin25: net("GND"), pin26: net("GND"),
} as const

export function ControllerBoard({children}: {children?: ReactNode} = {}) {
  return <board name="epaper" {...epaperSize} thickness="1.6mm" layers={4}
    partsEngine={supplierPartsEngine} schTraceAutoLabelEnabled
    title="USB-C E-PAPER / RP2040 / GDEY075T7"
    fabricatorPreset="jlcpcb_standard" solderMaskColor="black" silkscreenColor="white"
    minTraceWidth="0.15mm" minTraceToPadEdgeClearance="0.15mm"
    minPadEdgeToPadEdgeClearance="0.15mm" minBoardEdgeClearance="0.3mm"
    minViaEdgeToPadEdgeClearance="0.15mm" minTraceToHoleEdgeClearance="0.35mm"
    minViaHoleEdgeToViaHoleEdgeClearance="0.4mm" minViaHoleDiameter="0.3mm" minViaPadDiameter="0.6mm"
    pcbStyle={{viaHoleDiameter: 0.3, viaPadDiameter: 0.6, silkscreenFontSize: 0.8}}
    defaultViaTenting="both_sides" allowBlindAndBuriedVias={false}
    autorouterVersion="beta_pipeline9" autorouterEffortLevel="2x" routeRemaining
    autorouter={{local: true, preset: "tscircuit", serverCacheEnabled: false}}>
    {/* Reserve 0.05 mm beyond the electrical edge rule for router repair. */}
    <autoroutingphase name="MAIN_ROUTE" phaseIndex={1} minBoardEdgeClearance="0.35mm" />
    <autoroutingphase name="ANGLE_CLEANUP" phaseIndex={2} autorouter="simplify"
      algorithmFn={angleCleanupRouter} reroute
      connections={[".U1 > .pin15", ".U1 > .pin12", ".U1 > .pin11", ".U1 > .pin25", ".U1 > .pin24"]} />
    <schematicsheet name="SHEET_POWER" displayName="USB-C and controlled-rise power" sheetIndex={1} />
    <schematicsheet name="SHEET_MCU" displayName="RP2040, internal core regulator and clock" sheetIndex={2} />
    <schematicsheet name="SHEET_DISPLAY" displayName="Raw panel and onboard boost supply" sheetIndex={3} />
    <schematicsheet name="SHEET_SERVICE" displayName="External QSPI flash, BOOTSEL, reset and SWD" sheetIndex={4} />
    {[
      ["USB", "USB-C / 5 V input"], ["Inrush", "Controlled-rise USB power"], ["Power", "3.3 V MCU supply"],
      ["MCU", "RP2040"], ["Decoupling", "Supply bypass and 1.1 V internal regulator"],
      ["Flash", "2 MB external QSPI flash / BOOTSEL"], ["Clock", "12 MHz reference"],
      ["Control", "Reset and debug"], ["Panel", "Raw 7.5-inch panel interface"],
      ["PanelPower", "Switched panel supply"], ["Boost", "Panel boost / charge pump"],
      ["PanelCaps", "50 V display rail reservoirs"],
    ].map(([name, displayName]) => <Fragment key={name}><schematicsection name={name} displayName={displayName} /></Fragment>)}

    <net name="GND" isGroundNet routingPhaseIndex={1} />
    {["VBUS", "USB_FUSED", "VSYS", "EPD_3V3"].map(name => <Fragment key={name}><net name={name} isPowerNet nominalTraceWidth="0.4mm" routingPhaseIndex={1} /></Fragment>)}
    <net name="V3V3" isPowerNet nominalTraceWidth="0.25mm" routingPhaseIndex={1} />
    <net name="VCORE" isPowerNet nominalTraceWidth="0.2mm" routingPhaseIndex={1} />

    {["CC1", "CC2", "USB_DP", "USB_DM", "INRUSH_CT", "EPD_EN", "XIN", "XOUT", "SWCLK", "SWDIO", "RUN",
      "USB_DM_MCU", "USB_DP_MCU", "QSPI_SD3", "QSPI_SCLK", "QSPI_SD0", "QSPI_SD2", "QSPI_SD1", "QSPI_SS",
      "EPD_DC", "EPD_CS", "SCK_MCU", "MOSI_MCU", "EPD_RST", "EPD_BUSY", "XOSC_OUT", "BOOT_N", "EPD_GDR",
      "EPD_RESE", "EPD_VSHR", "EPD_SCK", "EPD_MOSI", "EPD_VDD", "EPD_VSH", "EPD_VGH", "EPD_VSL", "EPD_VGL",
      "EPD_VCOM", "EPD_SW", "EPD_PUMP"].map(name => <Fragment key={name}><net name={name} routingPhaseIndex={1} /></Fragment>)}

    <TYPE_C_31_M_12 name="J1" standard="usb_c" allowOffBoard schWidth={1.771}
      pcbX={0} pcbY={-17.2} schX={-7} schY={2} schSectionName="USB" schSheetName="SHEET_POWER"
      connections={{VBUS1: net("VBUS"), VBUS2: net("VBUS"), GND1: net("GND"), GND2: net("GND"),
        SHELL1: net("GND"), SHELL2: net("GND"), SHELL3: net("GND"), SHELL4: net("GND"),
        CC1: net("CC1"), CC2: net("CC2"), DP1: net("USB_DP"), DP2: net("USB_DP"),
        DM1: net("USB_DM"), DM2: net("USB_DM")}} />
    <A_1206L050_33NR name="F1" pcbX={-12} pcbY={-12} pcbRotation={180}
      schX={-3} schY={6} schSectionName="USB" schSheetName="SHEET_POWER"
      connections={{pin1: net("VBUS"), pin2: net("USB_FUSED")}} />
    <USBLC6_2SC6 name="U2" pcbX={1.2} pcbY={-12.3} pcbRotation={90}
      schX={0} schY={1} schSectionName="USB" schSheetName="SHEET_POWER"
      connections={{pin1: net("USB_DP"), pin6: net("USB_DP"), pin3: net("USB_DM"), pin4: net("USB_DM"),
        pin2: net("GND"), pin5: net("VBUS")}} />
    <AP2112K_3_3TRG1 name="U3" pcbX={-12.5} pcbY={-5.2} pcbRotation={90}
      schX={5} schY={-3} schSectionName="Power" schSheetName="SHEET_POWER"
      connections={{pin1: net("VSYS"), pin2: net("GND"), pin3: net("VSYS"), pin5: net("V3V3")}} />
    <TPS22918DBVR name="U6" pcbX={-12.5} pcbY={-1} pcbRotation={180}
      schX={-2} schY={9} schSectionName="Inrush" schSheetName="SHEET_POWER"
      connections={{pin1:net("USB_FUSED"), pin2:net("GND"), pin3:net("USB_FUSED"),
        pin4:net("INRUSH_CT"), pin5:net("VSYS"), pin6:net("VSYS")}} />
    <AP2112K_3_3TRG1 name="U4" pcbX={12.5} pcbY={3.8} pcbRotation={90}
      schX={-8} schY={-3.5} schSectionName="PanelPower" schSheetName="SHEET_DISPLAY"
      connections={{pin1: net("VSYS"), pin2: net("GND"), pin3: net("EPD_EN"), pin5: net("EPD_3V3")}} />

    <RP2040 name="U1" pcbX={-3} pcbY={-4} pcbRotation={180}
      schX={-9} schY={0} schSectionName="MCU" schSheetName="SHEET_MCU" schWidth={2.8} schHeight={6}
      noConnect={["pin2","pin3","pin4","pin5","pin6","pin7","pin8","pin9","pin18",
        "pin27","pin28","pin29","pin30","pin31","pin32","pin34","pin35","pin36","pin37","pin38","pin39","pin40","pin41"]}
      connections={mcuConnections} />
    <W25Q16JVUXIQ name="U5" pcbX={4.8} pcbY={-8.5} pcbRotation={90}
      schX={1} schY={2} schSectionName="Flash" schSheetName="SHEET_SERVICE" schWidth={2.5}
      connections={{pin1:net("QSPI_SS"),pin2:net("QSPI_SD1"),pin3:net("QSPI_SD2"),pin4:net("GND"),
        pin5:net("QSPI_SD0"),pin6:net("QSPI_SCLK"),pin7:net("QSPI_SD3"),pin8:net("V3V3"),pin9:net("GND")}} />
    <ABM8_272_T3 name="Y1" pcbX={-2.3} pcbY={4.6} loadCapacitance="10pF"
      schX={5} schY={5} schSectionName="Clock" schSheetName="SHEET_MCU"
      connections={{pin1: net("XIN"), pin2:net("GND"), pin3: net("XOSC_OUT"), pin4:net("GND")}} />
    <TS_1088_AR02016 name="SW1" schRotation={-90} pcbX={9.5} pcbY={-2}
      schX={-8} schY={1} schSectionName="Flash" schSheetName="SHEET_SERVICE"
      connections={{pin1: net("BOOT_N"), pin2: net("GND")}} />
    <TS_1088_AR02016 name="SW2" schRotation={-90} pcbX={-11.5} pcbY={4.3}
      schX={-6} schY={-4} schSectionName="Control" schSheetName="SHEET_SERVICE"
      connections={{pin1: net("RUN"), pin2: net("GND")}} />

    <AFC01_S24FCA_00 name="J2" pcbX={0} pcbY={16.1} pcbRotation={180}
      schX={8} schY={0} schSectionName="Panel" schSheetName="SHEET_DISPLAY" schWidth={2.2} schHeight={2.8}
      connections={panelConnections} />
    <SI1308EDL_T1_GE3 name="Q1" pcbX={9} pcbY={10.5} pcbRotation={270}
      schX={-4} schY={3} schSectionName="Boost" schSheetName="SHEET_DISPLAY"
      connections={{pin1: net("EPD_GDR"), pin2: net("EPD_RESE"), pin3: net("EPD_SW")}} />
    <FHD252012S_100MT name="L1" pcbX={9} pcbY={4.7} pcbRotation={90}
      schX={-7} schY={5.5} schSectionName="Boost" schSheetName="SHEET_DISPLAY"
      connections={{pin1: net("EPD_3V3"), pin2: net("EPD_SW")}} />
    <MBR0530T1G name="D1" pcbX={-.5} pcbY={9} pcbRotation={270} schRotation={-90}
      schX={-3} schY={7} schSectionName="Boost" schSheetName="SHEET_DISPLAY"
      connections={{pin1: net("EPD_PUMP"), pin2: net("EPD_VGL")}} />
    <MBR0530T1G name="D2" pcbX={3.3} pcbY={6.7} pcbRotation={90} schRotation={-90}
      schX={-6} schY={7} schSectionName="Boost" schSheetName="SHEET_DISPLAY"
      connections={{pin1: net("GND"), pin2: net("EPD_PUMP")}} />
    <MBR0530T1G name="D3" pcbX={4.3} pcbY={10.6} pcbRotation={0} schRotation={90}
      schX={-0.5} schY={5.5} schSectionName="Boost" schSheetName="SHEET_DISPLAY"
      connections={{pin1: net("EPD_VGH"), pin2: net("EPD_SW")}} />

    {caps.map(([name, capacitance, footprint, sku, rail, pcbX, pcbY, pcbRotation, section, schX, schY]) => {
      const Part = capacitorParts[sku]
      return <Part key={name} name={name} pcbX={pcbX} pcbY={pcbY} pcbRotation={pcbRotation}
        schX={schX} schY={schY} schSectionName={section} schSheetName={sheetOf(section)} schOrientation="vertical"
        connections={{pin1: net(rail), pin2: net("GND")}} />
    })}
    {resistors.map(([name, resistance, footprint, sku, a, b, pcbX, pcbY, pcbRotation, section, schX, schY]) => {
      const Part = resistorParts[sku]
      return <Part key={name} name={name} pcbX={pcbX} pcbY={pcbY} pcbRotation={pcbRotation}
        schX={schX} schY={schY} schSectionName={section} schSheetName={sheetOf(section)}
        schRotation={name === "R15" ? 180 : b === "GND" || a === "V3V3" || a === "EPD_3V3" ? -90 : 0}
        connections={{pin1: net(a), pin2: net(b)}} />
    })}
    {highVoltageCaps.map(([name, capacitance, sku, footprint, a, b, pcbX, pcbY, section, schX, schY]) => {
      const Part = capacitorParts[sku]
      return <Part key={name} name={name} pcbX={pcbX} pcbY={pcbY} pcbRotation={name === "C26" ? 0 : 180}
        schX={schX} schY={schY} schSectionName={section} schSheetName={sheetOf(section)}
        schOrientation={name === "C27" ? "pos_bottom" : "vertical"} connections={{pin1: net(a), pin2: net(b)}} />
    })}

    <copperpour name="GND_REFERENCE" layer="inner1" connectsTo="net.GND" clearance={0.3} boardEdgeMargin={0.6} />
    {/* Rectangular module and M2 holes follow the other basic USB-C devices. */}
    {[-1,1].flatMap(sx => [-1,1].map(sy => <Fragment key={`${sx}/${sy}`}>
      <hole name={`H${sx}_${sy}`} diameter={2.2} pcbX={sx*13.5} pcbY={sy*18.5} />
      <keepout shape="circle" radius={2.3} pcbX={sx*13.5} pcbY={sy*18.5} layers={["top","inner1","inner2","bottom"]} />
    </Fragment>))}
    {["GND","V3V3","VCORE","SWDIO","SWCLK","RUN"].map((rail,i) =>
      <testpoint key={rail} name={`TP${i+1}`} padDiameter={1.2} footprintVariant="pad" doNotPlace
        pcbX={10+(i%2)*2.2} pcbY={-7.5-Math.floor(i/2)*2.2}
        schX={i === 5 ? -3.5 : -9+i*2} schY={i === 5 ? -3.33 : -7}
        schSectionName="Control" schSheetName="SHEET_SERVICE" connections={{pin1: net(rail)}} />)}
    <silkscreentext text="E-PAPER / RP2040" pcbX={15} pcbY={-10} pcbRotation={90} fontSize={0.8} />
    <silkscreentext text="BOOT" pcbX={9.5} pcbY={-4.3} fontSize={0.8} />
    <silkscreentext text="RESET" pcbX={-15.1} pcbY={4.3} pcbRotation={90} fontSize={0.7} />
    {children}
  </board>
}
