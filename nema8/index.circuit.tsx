import { Fragment } from "react"
import type { FanoutTracePath } from "@tscircuit/props"
import reviewedRouteJson from "./routing/reviewed-board.pcb-trace-paths.json"
import groundReturnPaths from "./routing/ground-return-paths.json"
import { assembly } from "tscircuit"
import { BAT54KFILM } from "./imports/BAT54KFILM"
import { BAT54WS } from "./imports/BAT54WS"
import { BM04B_SRSS_TB_LF__SN_ } from "./imports/BM04B_SRSS_TB_LF__SN_"
import { BSMD1206_110_16V } from "./imports/BSMD1206_110_16V"
import { CH32X035F8U6_ALT } from "./imports/CH32X035F8U6_ALT"
import { USB4145_03_0170_C } from "./imports/USB4145_03_0170_C"
import { HT7533_1 } from "./imports/HT7533_1"
import { PMEG6020ELRX } from "./imports/PMEG6020ELRX"
import { SMAJ16A } from "./imports/SMAJ16A"
import { PT1206FR_7W0R33L } from "./imports/PT1206FR_7W0R33L"
import { TMC2209_LA_T } from "./imports/TMC2209_LA_T"
import { TL3780AF100QG } from "./imports/TL3780AF100QG"
import { TMP102AIDRLR } from "./imports/TMP102AIDRLR"
import { USBLC6_2SC6 } from "./imports/USBLC6_2SC6"
import { A_1312020030000 } from "./imports/A_1312020030000"
import { MT6701QT_STD } from "./imports/MT6701QT_STD"

const resistorParts: Record<string, string> = {
  "27": "C25100",
  "1k": "C11702",
  "4.7k": "C25900",
  "5.1k": "C25905",
  "10k": "C25744",
  "12k": "C25752",
  "47k": "C25792",
  "100k": "C25741",
  "270k": "C25770",
}

const capacitorParts: Record<string, { part: string; footprint: string; voltage: string }> = {
  "22nF_50V": { part: "C1532", footprint: "0402", voltage: "50V" },
  "100nF": { part: "C1525", footprint: "0402", voltage: "16V" },
  "100nF_50V": { part: "C14663", footprint: "0603", voltage: "50V" },
  "100nF_50V_0402": { part: "C525226", footprint: "0402", voltage: "50V" },
  "2.2uF_10V": { part: "C107370", footprint: "0402", voltage: "10V" },
  "2.2uF_25V_0402": { part: "C6119765", footprint: "0402", voltage: "25V" },
  "2.2uF": { part: "C23630", footprint: "0603", voltage: "16V" },
  "10uF_25V": { part: "C96446", footprint: "0603", voltage: "25V" },
  "47uF_25V": { part: "C50767273", footprint: "1206", voltage: "25V" },
}

const R = ({ name, resistance, connections: _connections, ...props }: any) => (
  <resistor
    name={name}
    resistance={resistance}
    footprint="0402"
    supplierPartNumbers={{ jlcpcb: [resistorParts[resistance]] }}
    {...props}
  />
)

const C = ({ name, value, connections: _connections, ...props }: any) => {
  const item = capacitorParts[value]
  return (
    <capacitor
      name={name}
      capacitance={value.split("_")[0]}
      footprint={item.footprint}
      maxVoltageRating={item.voltage}
      maxDecouplingTraceLength="50mm"
      supplierPartNumbers={{ jlcpcb: [item.part] }}
      {...props}
    />
  )
}

const C1uF0201 = ({ name, ...props }: any) => (
  <capacitor
    name={name}
    capacitance="1uF"
    footprint="0201"
    maxVoltageRating="10V"
    maxDecouplingTraceLength="50mm"
    supplierPartNumbers={{ jlcpcb: ["C48986257"] }}
    {...props}
  />
)

const C100nF0201 = ({ name, ...props }: any) => (
  <capacitor
    name={name}
    capacitance="100nF"
    footprint="0201"
    maxVoltageRating="16V"
    maxDecouplingTraceLength="50mm"
    supplierPartNumbers={{ jlcpcb: ["C668346"] }}
    {...props}
  />
)

const nets = [
  "GND",
  "PD_VBUS_RAW",
  "PD_VBUS_FUSED",
  "VM",
  "USB_5V",
  "LOGIC_IN",
  "VIO",
  "PD_CC1",
  "PD_CC2",
  "DATA_CC1",
  "DATA_CC2",
  "USB_DM_CONN",
  "USB_DP_CONN",
  "USB_DM",
  "USB_DP",
  "BOOT_BIAS",
  "VBUS_ADC",
  "DIAG",
  "STEP",
  "DIR",
  "ENN",
  "STDBY",
  "UART_MCU",
  "UART_DRV",
  "V5_DRV",
  "VREF",
  "CP_HI",
  "CP_LO",
  "VCP",
  "SENSE_A",
  "SENSE_B",
  "MOTOR_A_POS",
  "MOTOR_A_NEG",
  "MOTOR_B_POS",
  "MOTOR_B_NEG",
  "TEMP_SCL",
  "TEMP_SDA",
  "STATUS_LED",
] as const

const sheets = {
  power: "power",
  control: "control",
  driver: "driver",
} as const

const sections = {
  pdInput: "pd_input",
  logicPower: "logic_power",
  usbData: "usb_data",
  controller: "controller",
  driverCore: "driver_core",
} as const

const driverX = 0
const driverY = -0.5
const mcuX = 5.6
const mcuY = 0
const thermalViaOffsets = [
  // Keep the driver's four thermal vias inside the overlapping exposed-pad
  // area shared by U_DRV (top) and U_ENC (bottom). Both pads are GND, so this
  // preserves the driver's thermal path without emerging through the
  // encoder's perimeter signal pads.
  [-0.4, 0.15], [-0.4, 0.85], [0.4, 0.15], [0.4, 0.85],
] as const

const motorMountingHoles = [
  { name: "MOTOR_M2_UPPER_LEFT", x: -7.7, y: 7.7 },
  { name: "MOTOR_M2_UPPER_RIGHT", x: 7.7, y: 7.7 },
  { name: "MOTOR_M2_LOWER_LEFT", x: -7.7, y: -7.7 },
  { name: "MOTOR_M2_LOWER_RIGHT", x: 7.7, y: -7.7 },
] as const

// Circular outer-copper exclusion for the M2 mounting hardware. The courtyard
// also reserves the complete component envelope on both sides of the board.
const motorMountingClearanceRadius = 2.1
const motorMountingCourtyardRadius = 2.3

const MotorMountingHole = ({ name, x, y }: { name: string; x: number; y: number }) => (
  <chip
    name={name}
    pcbX={x}
    pcbY={y}
    noSchematicRepresentation
    doNotPlace
    footprint={
      <footprint>
        <hole diameter="2.2mm" />
        <keepout
          shape="circle"
          radius={`${motorMountingClearanceRadius}mm`}
          layers={["top", "bottom"]}
          excludeRefs={[`.${name}`]}
        />
        <courtyardcircle layer="top" radius={`${motorMountingCourtyardRadius}mm`} />
        <courtyardcircle layer="bottom" radius={`${motorMountingCourtyardRadius}mm`} />
      </footprint>
    }
  />
)

// StepperOnline 8HS15-0604S mechanical envelope from drawing A1733.
// The rear screw pattern is shown so the assembly preview includes the
// hardware that the PCB standoffs must clear. The JST-SH-4 motor termination
// is rotated to the board's left edge so assembly.cable can model the harness
// to J_MOTOR without crossing the motor or PCB.
const motorModel = [
  "nema8",
  "bodywidth20.3mm",
  "bodylength39.3mm",
  "holespacing15.4mm",
  "holediameter2mm",
  "holedepth2.5mm",
  "shaftlength10mm",
  "shaftdiameter4mm",
  "dshaft",
  "flatdepth0.5mm",
  "flatlength7mm",
  "backfacescrews",
  "backholespacing15.4mm",
  "backholediameter2mm",
  "backholedepth2.5mm",
  "backscrewm2",
  "jstsh4",
  "wireangle0deg",
].join("_")

const motorToBoardMountGap = "4mm"

const verticalUsbShellPaths = [
  { pin: "GND1", x: -3.8475, y: 1.4299 },
  { pin: "GND2", x: 4.1525, y: 1.4299 },
  { pin: "GND3", x: -3.8475, y: -1.4299 },
  { pin: "GND4", x: 4.1525, y: -1.4299 },
] as const

const traceWidthForNet = (name: (typeof nets)[number]) => {
  if (name === "MOTOR_A_POS") return "0.45mm"
  if (name.startsWith("MOTOR_")) return "0.3mm"
  if (name.startsWith("SENSE_")) return "0.3mm"
  if (name === "PD_VBUS_RAW" || name === "PD_VBUS_FUSED") return "0.5mm"
  if (name === "VM") return "0.56mm"
  if (["USB_5V", "LOGIC_IN", "VIO", "V5_DRV", "VCP"].includes(name)) return "0.25mm"
  return "0.15mm"
}

// Ground is carried by a dedicated inner-1 plane. Every outer-layer ground
// land gets a full-stack 0.30/0.45 mm through-via fanout into that plane.
const driverEpGroundPaths = [
  { from: ".U_DRV > .GND2", path: [
    { x: -0.5, y: -1.3 },
    { x: 0, y: 0 },
  ] },
  { from: ".U_DRV > .GND1", path: [
    { x: 0, y: 1.3 },
    { x: 0, y: 0 },
  ] },
  { from: ".U_DRV > .SPREAD", path: [
    { x: 1.6, y: -2.5 }, { x: 1.6, y: -1.4 }, { x: 0, y: 0 },
  ] },
  { from: ".U_DRV > .MS1_AD0", path: [
    { x: 1.4, y: -1.0 }, { x: 0, y: 0 },
  ] },
  { from: ".U_DRV > .MS2_AD1", path: [
    { x: 1.4, y: -0.5 }, { x: 0, y: 0 },
  ] },
  { from: ".U_DRV > .CLK", path: [
    { x: 1.4, y: 1.0 }, { x: 0, y: 0 },
  ] },
  { from: ".U_DRV > .UNUSED", path: [
    { x: -1.4, y: 0 }, { x: 0, y: 0 },
  ] },
] as const

const groundFanouts = [
  // Coordinates are local to each source component (the pcbPath convention).
  { from: ".C_VM_HF1 > .pin2", x: 1.4, y: 0, fromLayer: "top" },
  { from: ".C_VM_BULK1 > .pin2", x: -1.33, y: -0.6, fromLayer: "bottom" },
  { from: ".C_VM_BULK2 > .pin2", x: -1.0, y: 1.2, fromLayer: "bottom" },
  { from: ".R_PD_CC1 > .pin2", x: -1.1, y: 0, fromLayer: "bottom" },
  { from: ".R_PD_CC2 > .pin2", x: -1.1, y: 0, fromLayer: "bottom" },
  { from: ".R_DATA_CC1 > .pin2", x: -0.7, y: 0.75, fromLayer: "bottom" },
  { from: ".R_DATA_CC2 > .pin2", x: -0.51, y: -0.65, fromLayer: "bottom" },
  { from: ".U_3V3 > .GND", x: -0.6, y: -0.8, fromLayer: "bottom" },
  { from: ".C_3V3_BULK > .pin2", x: -0.4, y: 0.6, fromLayer: "bottom" },
  { from: ".C_MCU_HF > .pin2", x: -0.1, y: 0.3, fromLayer: "bottom" },
  { from: ".C_MCU_BULK > .pin2", x: -0.5, y: 0.2, fromLayer: "bottom" },
  { from: ".R_STDBY_PD > .pin2", x: 1.1, y: 0, fromLayer: "top" },
  { from: ".R_VBUS_BOTTOM > .pin2", x: 0.8, y: 0, fromLayer: "top" },
  { from: ".R_SENSE_A > .pin2", x: -2.2, y: 0, fromLayer: "bottom" },
  { from: ".R_SENSE_B > .pin2", x: -2.0, y: 1.0, fromLayer: "bottom" },
] as const

// Explicitly enumerate the signal/power routes so the default autorouter does
// not waste channels trying to duplicate the copper-pour ground network.
const routedConnections = [
  [".J_USB_PD > .VBUS1", ".F1 > .pin1"],
  [".J_USB_PD > .VBUS2", ".F1 > .pin1"],
  [".F1 > .pin2", ".D_BLOCK > .anode"],
  [".D_BLOCK > .cathode", ".D_VM_TVS > .cathode"],
  [".D_VM_TVS > .cathode", ".C_VM_BULK1 > .pin1"],
  [".C_VM_BULK1 > .pin1", ".C_VM_BULK2 > .pin1"],
  [".C_VM_BULK2 > .pin1", ".D_LOGIC_PD > .anode"],
  [".D_LOGIC_PD > .anode", ".R_VBUS_TOP > .pin1"],
  [".D_LOGIC_PD > .anode", ".C_VM_HF1 > .pin1"],
  [".C_VM_HF1 > .pin1", ".U_DRV > .VS1"],
  [".U_DRV > .VS1", ".U_DRV > .VS2"],
  [".C_VM_HF1 > .pin1", ".C_VCP > .pin2"],
  [".J_USB_DATA > .VBUS1", ".D_LOGIC_USB > .anode"],
  [".J_USB_DATA > .VBUS2", ".D_LOGIC_USB > .anode"],
  [".D_LOGIC_PD > .cathode", ".D_LOGIC_USB > .cathode"],
  [".D_LOGIC_USB > .cathode", ".U_3V3 > .VIN"],
  [".U_3V3 > .VIN", ".C_LDO_IN > .pin1"],
  [".U_3V3 > .VOUT", ".C_3V3_BULK > .pin1"],
  [".C_3V3_BULK > .pin1", ".U_MCU > .VDD"],
  [".U_MCU > .VDD", ".C_MCU_HF > .pin1"],
  [".C_MCU_HF > .pin1", ".C_MCU_BULK > .pin1"],
  [".C_MCU_HF > .pin1", ".R_BOOT > .pin1"],
  [".C_MCU_BULK > .pin1", ".R_EN_PU > .pin1"],
  [".R_EN_PU > .pin1", ".U_DRV > .VCC_IO"],
  [".U_DRV > .VCC_IO", ".C_VIO > .pin1"],
  [".U_DRV > .VCC_IO", ".U_USB_ESD > .VBUS"],
  [".J_USB_PD > .CC1", ".U_MCU > .CC1"],
  [".J_USB_PD > .CC2", ".U_MCU > .CC2"],
  [".J_USB_DATA > .CC1", ".R_DATA_CC1 > .pin1"],
  [".J_USB_DATA > .CC2", ".R_DATA_CC2 > .pin1"],
  [".J_USB_DATA > .DN1", ".U_USB_ESD > .DM_IN"],
  [".J_USB_DATA > .DN2", ".U_USB_ESD > .DM_IN"],
  [".J_USB_DATA > .DP1", ".U_USB_ESD > .DP_IN"],
  [".J_USB_DATA > .DP2", ".U_USB_ESD > .DP_IN"],
  [".U_USB_ESD > .DM_OUT", ".U_MCU > .USB_DM"],
  [".U_USB_ESD > .DP_OUT", ".U_MCU > .USB_DP"],
  [".U_MCU > .USB_DP", ".SW_BOOT > .pin2"],
  [".R_BOOT > .pin2", ".SW_BOOT > .pin1"],
  [".R_VBUS_TOP > .pin2", ".R_VBUS_BOTTOM > .pin1"],
  [".R_VBUS_BOTTOM > .pin1", ".U_MCU > .VBUS_ADC"],
  [".U_DRV > .DIAG", ".U_MCU > .DIAG_IN"],
  [".U_DRV > .STEP", ".U_MCU > .STEP_OUT"],
  [".U_DRV > .DIR", ".U_MCU > .DIR_OUT"],
  [".R_EN_PU > .pin2", ".U_MCU > .ENABLE_OUT"],
  [".U_DRV > .ENN", ".R_EN_PU > .pin2"],
  [".U_DRV > .STDBY", ".U_MCU > .STDBY_OUT"],
  [".U_DRV > .STDBY", ".R_STDBY_PD > .pin1"],
  [".U_MCU > .UART1", ".U_DRV > .PDN_UART"],
  [".U_MCU > .UART1", ".U_DRV > .PDN_UART"], // reserved duplicate; not rendered
  [".U_DRV > .5VOUT", ".C_5V > .pin1"],
  [".C_5V > .pin1", ".R_VREF_TOP > .pin1"],
  [".R_VREF_TOP > .pin2", ".R_VREF_BOTTOM > .pin1"],
  [".R_VREF_BOTTOM > .pin1", ".C_VREF > .pin1"],
  [".C_VREF > .pin1", ".U_DRV > .VREF"],
  [".U_DRV > .CPO", ".C_CP > .pin1"],
  [".U_DRV > .CPI", ".C_CP > .pin2"],
  [".U_DRV > .VCP", ".C_VCP > .pin1"],
  [".U_DRV > .BRA", ".R_SENSE_A > .pin1"],
  [".U_DRV > .BRB", ".R_SENSE_B > .pin1"],
  [".U_DRV > .OA2", ".J_MOTOR > .pin1"],
  [".U_DRV > .OA1", ".J_MOTOR > .pin2"],
  [".U_DRV > .OB1", ".J_MOTOR > .pin3"],
  [".U_DRV > .OB2", ".J_MOTOR > .pin4"],
  [".C_VM_HF1 > .pin2", ".U_DRV > .GND1"],
  [".D_VM_TVS > .anode", ".C_VM_BULK1 > .pin2"],
  [".D_VM_TVS > .anode", ".C_VM_BULK2 > .pin2"],
  [".U_DRV > .SPREAD", ".U_DRV > .EP"],
  [".U_DRV > .MS1_AD0", ".U_DRV > .EP"],
  [".U_DRV > .MS2_AD1", ".U_DRV > .EP"],
  [".U_DRV > .CLK", ".U_DRV > .EP"],
  [".U_DRV > .UNUSED", ".U_DRV > .EP"],
  [".R_DATA_CC1 > .pin2", ".R_DATA_CC2 > .pin2"],
  [".R_DATA_CC2 > .pin2", ".U_MCU > .GND"],
  [".U_USB_ESD > .GND", ".J_USB_DATA > .GND1"],
  [".C_LDO_IN > .pin2", ".U_3V3 > .GND"],
  [".C_3V3_BULK > .pin2", ".C_LDO_IN > .pin2"],
  [".U_3V3 > .GND", ".J_USB_DATA > .EH3"],
  [".C_MCU_HF > .pin2", ".U_MCU > .GND"],
  [".C_MCU_BULK > .pin2", ".U_MCU > .GND"],
  [".R_STDBY_PD > .pin2", ".U_DRV > .EP"],
  [".C_5V > .pin2", ".U_DRV > .EP"],
  [".C_VIO > .pin2", ".U_DRV > .EP"],
  [".R_VREF_BOTTOM > .pin2", ".U_DRV > .EP"],
  [".C_VREF > .pin2", ".U_DRV > .EP"],
  [".R_VBUS_BOTTOM > .pin2", ".U_MCU > .GND"],
  [".C_VM_BULK1 > .pin2", ".J_USB_PD > .GND1"],
  [".C_VM_BULK2 > .pin2", ".J_USB_PD > .GND2"],
  [".R_SENSE_A > .pin2", ".U_DRV > .EP"],
  [".R_SENSE_B > .pin2", ".U_DRV > .EP"],
] as const

// The schematic and saved PCB routes use the same functional net names.
const routeSchematicLabels = [
  "PD_VBUS_RAW", "PD_VBUS_RAW", "PD_VBUS_FUSED",
  "VM", "VM", "VM", "VM", "VM", "VM", "VM", "VM", "VM",
  "USB_5V", "USB_5V", "LOGIC_IN", "LOGIC_IN", "LOGIC_IN",
  "VIO", "VIO", "VIO", "VIO", "VIO", "VIO", "VIO", "VIO", "VIO",
  "PD_CC1", "PD_CC2", "DATA_CC1", "DATA_CC2",
  "USB_DM_CONN", "USB_DM_CONN", "USB_DP_CONN", "USB_DP_CONN",
  "USB_DM", "USB_DP", "USB_DP", "BOOT_BIAS",
  "VBUS_ADC", "VBUS_ADC", "DIAG", "STEP", "DIR", "ENN", "ENN",
  "STDBY", "STDBY", "UART", "UART",
  "V5_DRV", "V5_DRV", "VREF", "VREF", "VREF",
  "CP_HI", "CP_LO", "VCP", "SENSE_A", "SENSE_B",
  "MOTOR_A_POS", "MOTOR_A_NEG", "MOTOR_B_POS", "MOTOR_B_NEG",
  "GND", "GND", "GND", "GND", "GND", "GND", "GND", "GND", "GND",
  "GND", "GND", "GND", "GND", "GND", "GND", "GND", "GND", "GND",
  "GND", "GND", "GND", "GND", "GND", "GND", "GND", "GND",
] as const

// These are the actual source/PCB trace identifiers shown by the PCB
// inspector.  Keep them unique, but make every name describe the same
// electrical function shown by routeSchematicLabels above.
const routeTraceNames = [
  "PD_VBUS1_TO_FUSE", "PD_VBUS2_TO_FUSE", "PD_VBUS_FUSED_TO_BLOCK",
  "VM_BLOCK_TO_TVS", "VM_TVS_TO_BULK1", "VM_BULK1_TO_BULK2",
  "VM_BULK2_TO_LOGIC_DIODE", "VM_TO_ADC_DIVIDER", "VM_TO_DRIVER_BYPASS",
  "VM_BYPASS_TO_DRIVER_VS1", "VM_DRIVER_VS1_TO_VS2", "VM_TO_VCP_CAP",
  "USB_5V_VBUS1_TO_OR_DIODE", "USB_5V_VBUS2_TO_OR_DIODE",
  "LOGIC_IN_PD_OR_TO_USB_OR", "LOGIC_IN_OR_TO_LDO", "LOGIC_IN_LDO_BYPASS",
  "VIO_LDO_TO_BULK", "VIO_BULK_TO_MCU", "VIO_MCU_TO_HF_CAP",
  "VIO_HF_TO_MCU_BULK", "VIO_TO_BOOT_PULLUP", "VIO_TO_ENABLE_PULLUP",
  "VIO_ENABLE_PULLUP_TO_DRIVER", "VIO_DRIVER_TO_BYPASS", "VIO_DRIVER_TO_USB_ESD",
  "PD_CC1_TO_MCU", "PD_CC2_TO_MCU", "DATA_CC1_TO_RD", "DATA_CC2_TO_RD",
  "USB_DM1_TO_ESD", "USB_DM2_TO_ESD", "USB_DP1_TO_ESD", "USB_DP2_TO_ESD",
  "USB_DM_ESD_TO_MCU", "USB_DP_ESD_TO_MCU", "USB_DP_TO_BOOT_SWITCH",
  "BOOT_BIAS_TO_SWITCH", "VBUS_ADC_DIVIDER", "VBUS_ADC_TO_MCU",
  "DIAG_DRIVER_TO_MCU", "STEP_DRIVER_TO_MCU", "DIR_DRIVER_TO_MCU",
  "ENN_PULLUP_TO_MCU", "ENN_DRIVER_TO_PULLUP", "STDBY_DRIVER_TO_MCU",
  "STDBY_DRIVER_TO_PULLDOWN", "UART_MCU_TO_DRIVER", "UART_RESERVED_DUPLICATE",
  "V5_DRV_TO_BYPASS", "V5_DRV_TO_VREF_TOP", "VREF_DIVIDER",
  "VREF_DIVIDER_TO_CAP", "VREF_CAP_TO_DRIVER", "CP_HI_DRIVER_TO_CAP",
  "CP_LO_DRIVER_TO_CAP", "VCP_DRIVER_TO_CAP", "SENSE_A_DRIVER_TO_RESISTOR",
  "SENSE_B_DRIVER_TO_RESISTOR", "MOTOR_A_POS_DRIVER_TO_JST",
  "MOTOR_A_NEG_DRIVER_TO_JST", "MOTOR_B_POS_DRIVER_TO_JST",
  "MOTOR_B_NEG_DRIVER_TO_JST",
] as const

const traceWidthForRouteIndex = (index: number) => {
  if (index <= 2) return "0.5mm"
  if (index <= 11) return "0.56mm"
  if (index >= 57 && index <= 58) return "0.3mm"
  if (index === 59) return "0.45mm"
  if (index >= 60 && index <= 62) return "0.3mm"
  if (index === 63) return "0.3mm"
  if (index === 64 || index === 65) return "0.5mm"
  if (index >= 71 && index <= 73) return "0.2mm"
  if (index >= 74 && index <= 76) return "0.25mm"
  if (index >= 77 && index <= 83) return "0.2mm"
  if (index === 84) return "0.2mm"
  if (index === 85 || index === 86) return "0.5mm"
  if (index === 87 || index === 88) return "0.3mm"
  if ((index >= 12 && index <= 25) || index === 49 || index === 50 || index === 56) return "0.25mm"
  if (index === 54 || index === 55) return "0.2mm"
  return "0.15mm"
}

const routeNames = (start: number, end: number) =>
  routeTraceNames.slice(start, end + 1)


export default function Nema8FourLayerController() {
  return (
    <assembly.device name="NEMA8_CONTROLLER_ASSEMBLY">
      <assembly.motor
        name="MOTOR_8HS15_0604S"
        displayName="StepperOnline 8HS15-0604S"
        model={motorModel}
        shaftFacingDirection="z-"
      />
      <assembly.cable
        name="MOTOR_HARNESS"
        from="MOTOR_8HS15_0604S.wireside"
        to=".CONTROLLER_PCB > .J_MOTOR"
      />
      <board
      name="CONTROLLER_PCB"
      mountedTo="MOTOR_8HS15_0604S.backface"
      mountGap={motorToBoardMountGap}
      width="20mm"
      height="20mm"
      layers={4}
      thickness="1.6mm"
      fabricatorPreset="jlcpcb_standard_20260912"
      autorouterEffortLevel="2x"
      minTraceWidth="0.15mm"
      minTraceToPadEdgeClearance="0.1mm"
      minTraceToHoleEdgeClearance="0.2mm"
      minViaEdgeToPadEdgeClearance="0.1mm"
      minViaHoleEdgeToViaHoleEdgeClearance="0.2mm"
      minPlatedHoleDrillEdgeToDrillEdgeClearance="0.3mm"
      minPadEdgeToPadEdgeClearance="0.1mm"
      minBoardEdgeClearance="0.2mm"
      minViaHoleDiameter="0.3mm"
      minViaPadDiameter="0.45mm"
      allowBlindAndBuriedVias={false}
      isViaInPadAllowed
      routeRemaining={false}
      autorouterVersion="latest"
      autorouter={{
        preset: "default",
        allowViaInPad: false,
      }}
      pcbStyle={{ viaHoleDiameter: "0.3mm", viaPadDiameter: "0.45mm" }}
    >
      <schematicsheet name={sheets.power} displayName="1. USB-C PD and power" sheetSize="A4" sheetIndex={1}>
        <schematicsection name={sections.pdInput} displayName="USB-C PD input and motor supply" />
        <schematicsection name={sections.logicPower} displayName="3.3 V logic power" />
        <schematictext schX={-13} schY={8.5} anchor="top_left" fontSize={0.22}
          text="PWR / PD — vertical USB-C; CH32X035 negotiates motor voltage on the dedicated input." />
        <schematictext schX={-13} schY={8} anchor="top_left" fontSize={0.19}
          text="F1 protects the input; D_BLOCK limits reverse current; D_VM_TVS clamps VM transients." />
        <schematictext schX={-13} schY={7.5} anchor="top_left" fontSize={0.19}
          text="R_PD_CC1 and R_PD_CC2 provide independent 5.1 kΩ Rd pull-downs while CC1/CC2 remain connected to U_MCU." />
        <schematictext schX={1} schY={8.5} anchor="top_left" fontSize={0.22}
          text="LOGIC POWER — diode-ORed VM or DATA USB 5 V is regulated to 3.3 V." />
      </schematicsheet>

      <schematicsheet name={sheets.control} displayName="2. USB programming and controller" sheetSize="A4" sheetIndex={2}>
        <schematicsection name={sections.usbData} displayName="USB-C data/programming" />
        <schematicsection name={sections.controller} displayName="CH32X035 controller" />
        <schematictext schX={-13} schY={8.5} anchor="top_left" fontSize={0.22}
          text="DATA / PROG — vertical USB-C for USB 2.0 programming/data and optional 5 V logic power." />
        <schematictext schX={-13} schY={8} anchor="top_left" fontSize={0.19}
          text="Hold BOOT while connecting DATA / PROG to enter the ROM USB bootloader." />
        <schematictext schX={1} schY={8.5} anchor="top_left" fontSize={0.22}
          text="U_MCU negotiates PD and controls STEP, DIR, ENN, UART, and STDBY." />
      </schematicsheet>

      <schematicsheet name={sheets.driver} displayName="3. TMC2209 motor stage" sheetSize="A4" sheetIndex={3}>
        <schematicsection name={sections.driverCore} displayName="TMC2209 driver and current regulation" />
        <schematictext schX={-13} schY={8.5} anchor="top_left" fontSize={0.22}
          text="U_DRV — top-side TMC2209 with a plated-through thermal-via field." />
        <schematictext schX={-13} schY={8} anchor="top_left" fontSize={0.19}
          text="UART changes run/hold current; the VREF network provides a hardware current ceiling." />
        <schematictext schX={1} schY={8.5} anchor="top_left" fontSize={0.22}
          text="MOTOR — 8HS15-0604S; JST pins 1-4: A+/BLK, A-/GRN, B+/RED, B-/BLU." />
      </schematicsheet>

      {nets.map((name) => (
        <Fragment key={name}>
          <net
            name={name}
            nominalTraceWidth={traceWidthForNet(name)}
            isGroundNet={name === "GND"}
            routingPhaseIndex={name === "GND" ? null : undefined}
          />
        </Fragment>
      ))}

      <copperpour name="GND_PLANE" layer="inner1" connectsTo="net.GND"
        padMargin="0.3mm" traceMargin="0.3mm" boardEdgeMargin="0.25mm" useThermalReliefs />
      <copperpour name="GND_PLANE_2" layer="inner2" connectsTo="net.GND"
        padMargin="0.3mm" traceMargin="0.3mm" boardEdgeMargin="0.25mm" useThermalReliefs />

      {routedConnections.map(([from, to], index) => index === 40 || index === 48 || index >= 63 ? null : (
        <Fragment key={`route-${index}`}>
          <trace name={routeTraceNames[index]} from={from} to={to}
            schDisplayLabel={routeSchematicLabels[index]}
            thickness={traceWidthForRouteIndex(index)}
            routingPhaseIndex={1} />
        </Fragment>
      ))}

      <bus name="PD_INPUT_BUS" connections={routeNames(0, 2)} routingPhaseIndex={1}
        pcbTraceWidth="0.5mm" pcbAllowedLayers={["top", "bottom"]} preferredLayers={["top", "bottom"]} />
      <bus name="VM_POWER_BUS" connections={routeNames(3, 11)} routingPhaseIndex={1}
        pcbTraceWidth="0.56mm" pcbAllowedLayers={["top", "bottom"]} preferredLayers={["top", "bottom"]} />
      <bus name="LOGIC_POWER_POLICY" connections={routeNames(12, 25)} routingPhaseIndex={1}
        pcbAllowedLayers={["top", "inner2", "bottom"]} />
      <bus name="PD_CC_SIGNAL_POLICY" connections={routeNames(26, 27)} routingPhaseIndex={1}
        pcbAllowedLayers={["top", "inner2", "bottom"]} />
      <bus name="PD_RD_SIGNAL_POLICY" connections={["PD_CC1_RD", "PD_CC2_RD"]} routingPhaseIndex={1}
        pcbAllowedLayers={["top", "inner2", "bottom"]} />
      <bus name="USB_SIGNAL_POLICY" connections={routeNames(28, 39)} routingPhaseIndex={1}
        pcbAllowedLayers={["top", "inner2", "bottom"]} />
      <bus name="STEP_SIGNAL_POLICY" connections={[routeTraceNames[41]]} routingPhaseIndex={1}
        pcbAllowedLayers={["top", "inner2", "bottom"]} />
      {routeNames(42, 47).map((routeName, offset) => (
        <Fragment key={`control-signal-policy-${routeName}`}>
          <bus name={`CONTROL_SIGNAL_POLICY_${offset + 1}`} connections={[routeName]}
            routingPhaseIndex={1} pcbAllowedLayers={["top", "inner2", "bottom"]} />
        </Fragment>
      ))}
      {routeNames(49, 56).map((routeName, offset) => (
        <Fragment key={`driver-local-policy-${routeName}`}>
          <bus name={`DRIVER_LOCAL_POLICY_${offset + 1}`} connections={[routeName]}
            routingPhaseIndex={1} pcbAllowedLayers={["top", "inner2", "bottom"]} />
        </Fragment>
      ))}
      <bus name="SENSE_BUS" connections={routeNames(57, 58)} routingPhaseIndex={1}
        pcbTraceWidth="0.3mm" pcbAllowedLayers={["top", "bottom"]} preferredLayers={["top", "bottom"]} />
      <bus name="MOTOR_A_POS_BUS" connections={[routeTraceNames[59]]} routingPhaseIndex={1}
        pcbTraceWidth="0.45mm" pcbAllowedLayers={["top", "bottom"]} preferredLayers={["top", "bottom"]} />
      <bus name="MOTOR_BUS" connections={routeNames(60, 62)} routingPhaseIndex={1}
        pcbTraceWidth="0.3mm" pcbAllowedLayers={["top", "bottom"]} preferredLayers={["top", "bottom"]} />
      <autoroutingphase name="DEFAULT_BOARD_ROUTING" phaseIndex={1}
        pcbTracePaths={reviewedRouteJson as FanoutTracePath[]}
        connections={[
          ...routeNames(0, 39),
          "PD_CC1_RD",
          "PD_CC2_RD",
          ...routeNames(41, 47),
          ...routeNames(49, 56),
          ...routeNames(57, 62),
          "TEMP_SCL_MCU_FINAL",
          "TEMP_SCL_SENSOR_FINAL",
          "TEMP_SDA_MCU_FINAL",
          "TEMP_SDA_PULLUP_FINAL",
          "TEMP_SDA_PULLUP_VIO_FINAL",
          "TEMP_SENSOR_LOCAL_VIO_FINAL",
          "TEMP_SENSOR_PULLUP_VIO_LOCAL_FINAL",
          "TEMP_SCL_PULLUP_VIO_FINAL",
          "STATUS_LED_DECOUPLING_FINAL",
          "STATUS_LED_SIGNAL_FINAL",
          "STATUS_LED_VIO_FINAL",
          "ENCODER_SCL_FINAL",
          "ENCODER_SDA_FINAL",
        ]} />

      <USB4145_03_0170_C
      name="J_USB_PD"
        layer="top"
        pcbX={0}
        pcbY={-7.2}
        pcbRotation={0}
        schSectionName={sections.pdInput}
        schSheetName={sheets.power}
        schX={-11}
        schY={3}
        schWidth={1.771}
        noConnect={["DP1", "DP2", "DN1", "DN2", "SBU1", "SBU2"]}
        connections={{ GND1: "net.GND", GND2: "net.GND", GND3: "net.GND", GND4: "net.GND",
          SHELL1: "net.GND", SHELL2: "net.GND", SHELL3: "net.GND", SHELL4: "net.GND" }}
      />

      <USB4145_03_0170_C
        name="J_USB_DATA"
        layer="top"
        pcbX={0}
        pcbY={7.2}
        pcbRotation={180}
        schSectionName={sections.usbData}
        schSheetName={sheets.control}
        schX={-12.41}
        schY={3}
        schWidth={1.771}
        noConnect={["SBU1", "SBU2"]}
        connections={{ GND1: "net.GND", GND2: "net.GND", GND3: "net.GND", GND4: "net.GND",
          SHELL1: "net.GND", SHELL2: "net.GND", SHELL3: "net.GND", SHELL4: "net.GND" }}
      />

      {(["J_USB_PD", "J_USB_DATA"] as const).flatMap((connector) => ([
        { from: "VBUS1", to: "VBUS3", x: -1.0975, y: -1.48 },
        { from: "VBUS2", to: "VBUS4", x: 1.4025, y: -1.48 },
      ] as const).map(({ from, to, x, y }) => (
        <Fragment key={`${connector}-${from}-${to}`}>
          <trace name={`${connector}_${from}_TO_${to}`}
            from={`.${connector} > .${from}`} to={`.${connector} > .${to}`}
            thickness="0.3mm" pcbPathRelativeTo={`.${connector} > .${from}`}
            pcbPath={[{ x, y }]} routingPhaseIndex={null} />
        </Fragment>
      )))}

      <BM04B_SRSS_TB_LF__SN_
        name="J_MOTOR"
        layer="top"
        pcbX={-7.6}
        pcbY={0}
        pcbRotation={270}
        schSectionName={sections.driverCore}
        schSheetName={sheets.driver}
        schX={10}
        schY={0}
        noConnect={["pin5"]}
        pcbPinLabels={{ pin1: "A+", pin2: "A-", pin3: "B+", pin4: "B-" }}
      />

      <TMC2209_LA_T
        name="U_DRV"
        layer="top"
        pcbX={driverX}
        pcbY={driverY}
        pcbRotation={0}
        schSectionName={sections.driverCore}
        schSheetName={sheets.driver}
        schX={0}
        schY={1}
        schWidth={2.53}
        schHeight={3.2}
        noConnect={["INDEX", "DIAG"]}
      />

      {thermalViaOffsets.map(([x, y]) => (
        <Fragment key={`thermal-${x}-${y}`}>
          <via
            name={`U_DRV_THERMAL_${x}_${y}`}
            pcbX={driverX + x}
            pcbY={driverY + y}
            fromLayer="top"
            toLayer="bottom"
            holeDiameter="0.3mm"
            outerDiameter="0.45mm"
            connectsTo="net.GND"
            tented="bottom_tented"
          />
        </Fragment>
      ))}

      <CH32X035F8U6_ALT
        name="U_MCU"
        layer="bottom"
        pcbX={mcuX}
        pcbY={mcuY}
        pcbRotation={180}
        schSectionName={sections.controller}
        schSheetName={sheets.control}
        schX={4.5}
        schY={2}
        schWidth={1.865}
        schHeight={2.4}
        noConnect={["PA0", "PA6", "PB0", "PB3", "DIO", "DCK"]}
      />

      <R name="R_PD_CC1" resistance="5.1k" layer="bottom" pcbX={-1.0} pcbY={-7.2} pcbRotation={0}
        schSectionName={sections.pdInput} schSheetName={sheets.power} schX={-10} schY={-2} schRotation={-90}
        connections={{ pin1: "net.PD_CC1", pin2: "net.GND" }} />
      <R name="R_PD_CC2" resistance="5.1k" layer="bottom" pcbX={1.0} pcbY={-7.2} pcbRotation={180}
        schSectionName={sections.pdInput} schSheetName={sheets.power} schX={-7} schY={-2} schRotation={-90}
        connections={{ pin1: "net.PD_CC2", pin2: "net.GND" }} />
      <trace name="PD_CC1_RD" from=".J_USB_PD > .CC1" to=".R_PD_CC1 > .pin1"
        thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="PD_CC2_RD" from=".J_USB_PD > .CC2" to=".R_PD_CC2 > .pin1"
        thickness="0.15mm" routingPhaseIndex={1} />
      <R name="R_DATA_CC1" resistance="5.1k" layer="bottom" pcbX={-1.75} pcbY={7.2} pcbRotation={90}
        schSectionName={sections.usbData} schSheetName={sheets.control} schX={-10} schY={-2} schRotation={-90}
        connections={{ pin1: "net.DATA_CC1", pin2: "net.GND" }} />
      <R name="R_DATA_CC2" resistance="5.1k" layer="bottom" pcbX={1.75} pcbY={7.2} pcbRotation={90}
        schSectionName={sections.usbData} schSheetName={sheets.control} schX={-7.95} schY={-2} schRotation={-90}
        connections={{ pin1: "net.DATA_CC2", pin2: "net.GND" }} />
      <USBLC6_2SC6 name="U_USB_ESD" layer="bottom" pcbX={0} pcbY={7.2} pcbRotation={90}
        schSectionName={sections.usbData} schSheetName={sheets.control} schX={-3.32} schY={3} />

      <BAT54KFILM name="D_LOGIC_PD" layer="bottom" pcbX={6.3} pcbY={-4.9} pcbRotation={0}
        schSectionName={sections.logicPower} schSheetName={sheets.power} schX={-4} schY={-3} schRotation={90} />
      <BAT54WS name="D_LOGIC_USB" layer="bottom" pcbX={-6.6} pcbY={3.5} pcbRotation={90}
        schSectionName={sections.logicPower} schSheetName={sheets.power} schX={0} schY={-3} schRotation={90} />
      <HT7533_1 name="U_3V3" layer="bottom" pcbX={8.075} pcbY={3.62} pcbRotation={90}
        schSectionName={sections.logicPower} schSheetName={sheets.power} schX={5} schY={-3}
        schWidth={1.8} schHeight={1.0}
        schPinArrangement={{
          leftSide: { pins: [3], direction: "top-to-bottom" },
          rightSide: { pins: [2], direction: "top-to-bottom" },
          bottomSide: { pins: [1], direction: "left-to-right" },
        }}
      />
      <C name="C_LDO_IN" value="2.2uF" layer="bottom" pcbX={8.5} pcbY={-3.9} pcbRotation={270}
        schSectionName={sections.logicPower} schSheetName={sheets.power} schX={3} schY={-5.5} schRotation={-90}
        connections={{ pin1: "net.LOGIC_IN", pin2: "net.GND" }} />
      <C name="C_3V3_BULK" value="2.2uF_10V" layer="bottom" pcbX={-5.5} pcbY={-4.7} pcbRotation={0}
        schSectionName={sections.logicPower} schSheetName={sheets.power} schX={8} schY={-5.5} schRotation={-90}
        connections={{ pin1: "net.VIO", pin2: "net.GND" }} />

      <C name="C_MCU_HF" value="100nF" layer="bottom" pcbX={4.0} pcbY={-3.6} pcbRotation={180}
        schSectionName={sections.controller} schSheetName={sheets.control} schX={10} schY={4.5} schRotation={-90}
        connections={{ pin1: "net.VIO", pin2: "net.GND" }} />
      <C name="C_MCU_BULK" value="2.2uF_10V" layer="bottom" pcbX={6.6} pcbY={-3.2} pcbRotation={180}
        schSectionName={sections.controller} schSheetName={sheets.control} schX={10} schY={3} schRotation={-90}
        connections={{ pin1: "net.VIO", pin2: "net.GND" }} />
      <R name="R_VBUS_TOP" resistance="270k" layer="top" pcbX={8.3} pcbY={-1.3} pcbRotation={0}
        schSectionName={sections.controller} schSheetName={sheets.control} schX={1.31} schY={-0.5} schRotation={-90}
        connections={{ pin1: "net.VM", pin2: "net.VBUS_ADC" }} />
      <R name="R_VBUS_BOTTOM" resistance="47k" layer="top" pcbX={8.3} pcbY={0} pcbRotation={0}
        schSectionName={sections.controller} schSheetName={sheets.control} schX={1.31} schY={-2} schRotation={-90}
        connections={{ pin1: "net.VBUS_ADC", pin2: "net.GND" }} />
      <R name="R_BOOT" resistance="4.7k" layer="top" pcbX={5.0} pcbY={1.4} pcbRotation={0}
        schSectionName={sections.controller} schSheetName={sheets.control} schX={7} schY={-4} schRotation={-90}
        connections={{ pin1: "net.VIO", pin2: "net.BOOT_BIAS" }} />
      <TL3780AF100QG name="SW_BOOT" layer="top" pcbX={8.68} pcbY={3.3} pcbRotation={90}
        schSectionName={sections.controller} schSheetName={sheets.control} schX={11} schY={-4} />
      <R name="R_EN_PU" resistance="100k" layer="top" pcbX={-4.2} pcbY={-3.0} pcbRotation={0}
        schSectionName={sections.controller} schSheetName={sheets.control} schX={7.6} schY={1.7} schRotation={-90}
        connections={{ pin1: "net.VIO", pin2: "net.ENN" }} />
      <R name="R_STDBY_PD" resistance="100k" layer="top" pcbX={-8.0} pcbY={4.8} pcbRotation={180}
        schSectionName={sections.controller} schSheetName={sheets.control} schX={1.5} schY={-4} schRotation={-90}
        connections={{ pin1: "net.STDBY", pin2: "net.GND" }} />
      <BSMD1206_110_16V name="F1" layer="top" pcbX={7.6} pcbY={-4.2} pcbRotation={0}
        schSectionName={sections.pdInput} schSheetName={sheets.power} schX={-6} schY={4} />
      <PMEG6020ELRX name="D_BLOCK" layer="bottom" pcbX={0} pcbY={-8.6} pcbRotation={0}
        schSectionName={sections.pdInput} schSheetName={sheets.power} schX={-2} schY={4} schRotation={90} />
      <SMAJ16A name="D_VM_TVS" layer="bottom" pcbX={-0.3} pcbY={3.5} pcbRotation={180}
        schSectionName={sections.pdInput} schSheetName={sheets.power} schX={1} schY={1} schRotation={-90}
        connections={{ anode: "net.GND" }} />
      {[
        { x: -8.4, y: -2.92, rotation: 90 },
        { x: -8.85, y: 1.83, rotation: 270 },
      ].map(({ x, y, rotation }, index) => (
        <Fragment key={`bulk-${index}`}>
          <C name={`C_VM_BULK${index + 1}`} value="47uF_25V"
            layer="bottom" pcbX={x} pcbY={y} pcbRotation={rotation}
            schSectionName={sections.pdInput} schSheetName={sheets.power}
            schX={4 + index * 1.8} schY={1} schRotation={-90}
            connections={{ pin1: "net.VM", pin2: "net.GND" }} />
        </Fragment>
      ))}
      <C name="C_VM_HF1" value="100nF_50V" layer="top" pcbX={4.2} pcbY={3.4} pcbRotation={90}
        schSectionName={sections.driverCore} schSheetName={sheets.driver} schX={-10} schY={3} schRotation={-90}
        connections={{ pin1: "net.VM", pin2: "net.GND" }} />
      <C name="C_CP" value="22nF_50V" layer="top" pcbX={0.25} pcbY={-4.3} pcbRotation={0}
        schSectionName={sections.driverCore} schSheetName={sheets.driver} schX={-6} schY={4}
        connections={{ pin1: "net.CP_HI", pin2: "net.CP_LO" }} />
      <capacitor name="C_VCP" capacitance="100nF" footprint="0402" maxVoltageRating="50V"
        supplierPartNumbers={{ jlcpcb: ["C525226"] }} layer="top" pcbX={2.7} pcbY={-4.3} pcbRotation={0}
        schSectionName={sections.driverCore} schSheetName={sheets.driver} schX={-6} schY={2}
        schOrientation="vertical" schRotation={180} />
      <C name="C_5V" value="2.2uF_10V" layer="top" pcbX={3.95} pcbY={-3.3} pcbRotation={0}
        schSectionName={sections.driverCore} schSheetName={sheets.driver} schX={-6} schY={0} schRotation={-90}
        connections={{ pin1: "net.V5_DRV", pin2: "net.GND" }} />
      <C name="C_VIO" value="100nF" layer="top" pcbX={6.0} pcbY={3.5} pcbRotation={90}
        schSectionName={sections.driverCore} schSheetName={sheets.driver} schX={-6} schY={-2} schRotation={-90}
        connections={{ pin1: "net.VIO", pin2: "net.GND" }} />

      <PT1206FR_7W0R33L name="R_SENSE_A" layer="bottom" pcbX={-4.5} pcbY={0.2} pcbRotation={0}
        schSectionName={sections.driverCore} schSheetName={sheets.driver} schX={4} schY={-3} schRotation={-90} />
      <PT1206FR_7W0R33L name="R_SENSE_B" layer="bottom" pcbX={-4.9} pcbY={-2.1} pcbRotation={0}
        schSectionName={sections.driverCore} schSheetName={sheets.driver} schX={7} schY={-3} schRotation={-90} />
      <R name="R_VREF_TOP" resistance="12k" layer="bottom" pcbX={2.5} pcbY={-2.7} pcbRotation={270}
        schSectionName={sections.driverCore} schSheetName={sheets.driver} schX={4} schY={4}
        connections={{ pin1: "net.V5_DRV", pin2: "net.VREF" }} />
      <R name="R_VREF_BOTTOM" resistance="10k" layer="bottom" pcbX={2.5} pcbY={-0.7} pcbRotation={270}
        schSectionName={sections.driverCore} schSheetName={sheets.driver} schX={7} schY={4} schRotation={-90}
        connections={{ pin1: "net.VREF", pin2: "net.GND" }} />
      <C name="C_VREF" value="100nF" layer="top" pcbX={1.73} pcbY={2.96} pcbRotation={180}
        schSectionName={sections.driverCore} schSheetName={sheets.driver} schX={10} schY={4} schRotation={-90}
        supplierPartNumbers={{ jlcpcb: ["C668346"] }}
        connections={{ pin1: "net.VREF", pin2: "net.GND" }}
        footprint={
          <footprint>
            <smtpad portHints={["pin1"]} pcbX="0.33mm" pcbY="0mm"
              width="0.32mm" height="0.28mm" shape="rect" />
            <smtpad portHints={["pin2"]} pcbX="-0.33mm" pcbY="0mm"
              width="0.32mm" height="0.28mm" shape="rect" />
            <courtyardoutline outline={[
              { x: -0.56, y: 0.14 }, { x: 0.56, y: 0.14 },
              { x: 0.56, y: -0.14 }, { x: -0.56, y: -0.14 },
              { x: -0.56, y: 0.14 },
            ]} />
          </footprint>
        } />

      {groundFanouts.map(({ from, x, y, fromLayer }, index) => (
        <Fragment key={`ground-fanout-${index}`}>
          <trace name={`GROUND_FANOUT_${index + 1}`} from={from} to="net.GND"
            thickness={from.includes("R_DATA_CC") ? "0.15mm" : "0.2mm"}
            pcbPath={[{ x, y }, {
              x, y, via: true, fromLayer,
              toLayer: fromLayer === "top" ? "bottom" : "top",
            }]}
            routingPhaseIndex={null} />
        </Fragment>
      ))}

      <trace name="USB_ESD_GND_FANOUT" from=".U_USB_ESD > .GND" to="net.GND" thickness="0.2mm"
        pcbPathRelativeTo=".U_USB_ESD > .GND"
        pcbPath={[{ x: 0, y: 0, via: true, fromLayer: "bottom", toLayer: "top" }]}
        routingPhaseIndex={null} />

      <trace name="C_LDO_IN_GND_FANOUT" from=".C_LDO_IN > .pin2" to="net.GND" thickness="0.2mm"
        pcbPath={[{ x: -1.2, y: 0.7 },
          { x: -1.2, y: 0.7, via: true, fromLayer: "bottom", toLayer: "top" }]}
        routingPhaseIndex={null} />

      <trace name="C_VREF_GND_FANOUT" from=".C_VREF > .pin2" to="net.GND"
        thickness="0.2mm" pcbPath={[
          { x: -0.47, y: -0.19 }, { x: -0.67, y: -0.44 },
        ]} routingPhaseIndex={null} />

<trace name="R_VREF_BOTTOM_GND_FANOUT" from=".R_VREF_BOTTOM > .pin2" to=".U_ENC > .GND"
        thickness="0.15mm"
        pcbPaths={groundReturnPaths.R_VREF_BOTTOM_GND_FANOUT} routingPhaseIndex={null} />

      <trace name="C_5V_GND_FANOUT" from=".C_5V > .pin2" to="net.GND" thickness="0.2mm"
        pcbPath={[{ x: 2.81, y: 0.4 }, { x: 3.3, y: 0.8 },
          { x: 3.3, y: 0.8, via: true, fromLayer: "top", toLayer: "bottom" }]}
        routingPhaseIndex={null} />

      <trace name="C_VIO_GND_FANOUT" from=".C_VIO > .pin2" to="net.GND" thickness="0.2mm"
        pcbPathRelativeTo=".C_VIO > .pin2"
        pcbPath={[
          { x: 0.51, y: -0.3 },
          { x: 0.51, y: -0.3, via: true, fromLayer: "top", toLayer: "bottom" },
        ]}
        routingPhaseIndex={null} />

      {(["J_USB_PD", "J_USB_DATA"] as const).flatMap((connector) =>
        verticalUsbShellPaths.map(({ pin, x, y }) => {
          const port = `.${connector} > .${pin}`
          return (
            <Fragment key={`${connector}-${pin}-shell`}>
              <trace name={`${connector}_${pin}_SHELL_GROUND`}
                from={port} to="net.GND" thickness="0.2mm"
                pcbPathRelativeTo={port} pcbPath={[{ x, y }]}
                routingPhaseIndex={null} />
            </Fragment>
          )
        }),
      )}

      {driverEpGroundPaths.map(({ from, path }, index) => (
        <Fragment key={`driver-ground-via-${index}`}>
          <trace name={`U_DRV_GND_VIA_${index + 1}`} from={from} to="net.GND" thickness="0.15mm"
            pcbPath={[...path]}
            routingPhaseIndex={null} />
        </Fragment>
      ))}

      <trace name="U_DRV_EP_GND" from=".U_DRV > .EP" to="net.GND" thickness="0.15mm"
        pcbPathRelativeTo=".U_DRV > .EP"
        pcbPath={[{ x: 0.4, y: 0.85 }]}
        routingPhaseIndex={null} />
      <trace name="U_MCU_EP_GND" from=".U_MCU > .GND" to="net.GND" thickness="0.15mm"
        pcbPathRelativeTo=".U_MCU > .GND"
        pcbPath={[{ x: 0, y: 0, via: true, fromLayer: "bottom", toLayer: "top" }]}
        routingPhaseIndex={null} />

      <TMP102AIDRLR
        name="U_TEMP"
        layer="top"
        pcbX={-3.0}
        pcbY={3.5}
        pcbRotation={0}
        schSectionName={sections.controller}
        schSheetName={sheets.control}
        schX={-4.37}
        schY={-1.5}
        noConnect={["ALERT"]}
      />
      <R name="R_TEMP_SCL" resistance="4.7k" layer="bottom"
        pcbX={-4.5} pcbY={4.36} pcbRotation={0}
        schSectionName={sections.controller} schSheetName={sheets.control}
        schX={-6.67} schY={-4.5} schRotation={-90} />
      <R name="R_TEMP_SDA" resistance="4.7k" layer="top"
        pcbX={-4.75} pcbY={3.85} pcbRotation={90}
        schSectionName={sections.controller} schSheetName={sheets.control}
        schX={-4} schY={-4.5} schRotation={-90} />
      <C name="C_TEMP" value="100nF" layer="bottom" pcbX={-4.6} pcbY={3.3} pcbRotation={180}
        schSectionName={sections.controller} schSheetName={sheets.control}
        schX={10} schY={1.5} schRotation={-90} />

      <A_1312020030000
        name="D_STATUS"
        layer="top"
        pcbX={5.5}
        pcbY={-0.65}
        pcbRotation={180}
        schSectionName={sections.controller}
        schSheetName={sheets.control}
        schX={7.6}
        schY={-1}
        noConnect={["DOUT"]}
      />
      <C name="C_STATUS" value="100nF" layer="top" pcbX={8.0} pcbY={-2.7} pcbRotation={180}
        schSectionName={sections.controller} schSheetName={sheets.control}
        schX={10} schY={0} schRotation={-90} />



      <trace name="TEMP_SCL_MCU_FINAL" from=".U_MCU > .I2C_SCL" to=".R_TEMP_SCL > .pin1"
        schDisplayLabel="TEMP_SCL" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="TEMP_SCL_SENSOR_FINAL" from=".U_TEMP > .SCL" to=".R_TEMP_SCL > .pin1"
        schDisplayLabel="TEMP_SCL" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="TEMP_SDA_MCU_FINAL" from=".U_MCU > .I2C_SDA" to=".U_TEMP > .SDA"
        schDisplayLabel="TEMP_SDA" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="TEMP_SDA_PULLUP_FINAL" from=".R_TEMP_SDA > .pin1" to=".U_MCU > .I2C_SDA"
        schDisplayLabel="TEMP_SDA" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="TEMP_SDA_PULLUP_VIO_FINAL" from=".R_TEMP_SDA > .pin2" to=".R_BOOT > .pin1"
        schDisplayLabel="VIO" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="TEMP_SENSOR_LOCAL_VIO_FINAL" from=".C_TEMP > .pin1" to=".U_TEMP > .V_POS"
        schDisplayLabel="VIO" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="TEMP_SENSOR_PULLUP_VIO_LOCAL_FINAL" from=".C_TEMP > .pin1" to=".R_TEMP_SCL > .pin2"
        schDisplayLabel="VIO" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="TEMP_SCL_PULLUP_VIO_FINAL" from=".R_TEMP_SCL > .pin2" to=".C_VIO > .pin1"
        schDisplayLabel="VIO" thickness="0.15mm" routingPhaseIndex={1} />
<trace name="TEMP_SENSOR_GND_FINAL" from=".U_TEMP > .GND" to="net.GND"
        schDisplayLabel="GND" thickness="0.15mm"
        pcbPaths={groundReturnPaths.TEMP_SENSOR_GND_FINAL} routingPhaseIndex={null} />
<trace name="TEMP_ADD0_GND_FINAL" from=".U_TEMP > .ADD0" to=".C_TEMP > .pin2"
        schDisplayLabel="GND" thickness="0.15mm" routingPhaseIndex={null} />
<trace name="TEMP_CAP_GND_FINAL" from=".C_TEMP > .pin2" to=".U_MCU > .GND"
        schDisplayLabel="GND" thickness="0.15mm" routingPhaseIndex={null} />
      <trace name="STATUS_LED_DECOUPLING_FINAL" from=".D_STATUS > .VDD" to=".C_STATUS > .pin1"
        schDisplayLabel="VIO" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="STATUS_LED_SIGNAL_FINAL" from=".U_MCU > .STATUS_LED" to=".D_STATUS > .DIN"
        schDisplayLabel="STATUS_LED" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="STATUS_LED_VIO_FINAL" from=".D_STATUS > .VDD" to=".C_3V3_BULK > .pin1"
        schDisplayLabel="VIO" thickness="0.15mm" routingPhaseIndex={1} />
<trace name="STATUS_LED_GND_LOCAL_FINAL" from=".D_STATUS > .VSS" to="net.GND"
        schDisplayLabel="GND" thickness="0.15mm"
        pcbPaths={groundReturnPaths.STATUS_LED_GND_LOCAL_FINAL} routingPhaseIndex={null} />
<trace name="STATUS_LED_GND_FINAL" from=".C_STATUS > .pin2" to="net.GND"
        schDisplayLabel="GND" thickness="0.15mm"
        pcbPaths={groundReturnPaths.STATUS_LED_GND_FINAL} routingPhaseIndex={null} />

      {/* This local VM bypass shares the nearby
          full-stack VS via and returns to the existing ground-plane fanout. */}
      <C name="C_VM_LOCAL" value="100nF_50V_0402" layer="bottom"
        pcbX={-3.0} pcbY={-4.5} pcbRotation={0}
        schSectionName={sections.driverCore} schSheetName={sheets.driver}
        schX={-8.2} schY={3} schRotation={-90} />
      <trace name="VM_LOCAL_BYPASS" from=".U_DRV > .VS1" to=".C_VM_LOCAL > .pin1"
        thickness="0.28mm" pcbPathRelativeTo=".U_DRV > .VS1"
        pcbPath={[
          { x: -2.5, y: -1.86 },
          { x: -2.2, y: -2.6 },
          { x: -2.2, y: -2.6, via: true, fromLayer: "top", toLayer: "bottom" },
          { x: -2.2, y: -2.6 },
        ]} routingPhaseIndex={null} />
      <trace name="VM_LOCAL_GND" from=".C_VM_LOCAL > .pin2" to="net.GND"
        thickness="0.2mm" pcbPathRelativeTo=".C_VM_LOCAL > .pin2"
        pcbPath={[
          { x: -0.51, y: -0.7 },
          { x: 1.0, y: -0.7 },
          { x: 1.0, y: -0.7, via: true, fromLayer: "bottom", toLayer: "top" },
        ]} routingPhaseIndex={null} />

      <C100nF0201 name="C_VIO_LOCAL" layer="bottom"
        pcbX={2.7} pcbY={1.3} pcbRotation={270}
        schSectionName={sections.driverCore} schSheetName={sheets.driver}
        schX={-4.2} schY={-2} schRotation={-90}
        footprint={
          <footprint>
            <smtpad portHints={["pin1"]} pcbX="0.33mm" pcbY="0mm"
              width="0.46mm" height="0.4mm" shape="rect" />
            <smtpad portHints={["pin2"]} pcbX="-0.33mm" pcbY="0mm"
              width="0.46mm" height="0.4mm" shape="rect" />
            <courtyardoutline outline={[
              { x: -0.61, y: 0.24 }, { x: 0.61, y: 0.24 },
              { x: 0.61, y: -0.24 }, { x: -0.61, y: -0.24 },
              { x: -0.61, y: 0.24 },
            ]} />
          </footprint>
        } />
      <trace name="VIO_LOCAL_BYPASS" from=".U_DRV > .VCC_IO" to=".C_VIO_LOCAL > .pin1"
        thickness="0.2mm" pcbPathRelativeTo=".U_DRV > .VCC_IO"
        pcbPath={[
          { x: 2.0205090550127656, y: 2.3370002596467976 },
          { x: 2.0205090550127656, y: 2.3370002596467976, via: true, fromLayer: "top", toLayer: "bottom" },
          { x: 2.0205090550127656, y: 2.3370002596467976 },
          ".C_VIO_LOCAL > .pin1",
        ]} routingPhaseIndex={null} />
<trace name="VIO_LOCAL_GND" from=".C_VIO_LOCAL > .pin2" to=".U_ENC > .GND"
        thickness="0.15mm"
        pcbPaths={groundReturnPaths.VIO_LOCAL_GND} routingPhaseIndex={null} />

      <C name="C_LDO_IN_LOCAL" value="2.2uF_25V_0402" layer="top"
        pcbX={6.95} pcbY={4.6} pcbRotation={90}
        schSectionName={sections.logicPower} schSheetName={sheets.power}
        schX={4.8} schY={-5.5} schRotation={-90} />
      <trace name="LDO_IN_LOCAL_BYPASS" from=".C_LDO_IN_LOCAL > .pin1" to=".U_3V3 > .VIN"
        thickness="0.25mm" routingPhaseIndex={1} />
<trace name="LDO_IN_LOCAL_GND" from=".C_LDO_IN_LOCAL > .pin2" to="net.GND"
        thickness="0.2mm"
        pcbPaths={groundReturnPaths.LDO_IN_LOCAL_GND} routingPhaseIndex={null} />
      <C1uF0201 name="C_LDO_OUT" layer="bottom"
        pcbX={6.0} pcbY={4.72} pcbRotation={180}
        schSectionName={sections.logicPower} schSheetName={sheets.power}
        schX={9.8} schY={-5.5} schRotation={-90} />
      <trace name="LDO_OUT_BYPASS" from=".C_LDO_OUT > .pin1" to=".U_3V3 > .VOUT"
        thickness="0.25mm" pcbPathRelativeTo=".C_LDO_OUT > .pin1"
        pcbPath={[
          { x: 0.3, y: 0.09 },
          { x: 0.19, y: 1.72 },
          { x: -0.45, y: 1.72 },
          ".U_3V3 > .VOUT",
        ]} routingPhaseIndex={null} />
<trace name="LDO_OUT_GND" from=".C_LDO_OUT > .pin2" to="net.GND"
        thickness="0.2mm" pcbPathRelativeTo=".C_LDO_OUT > .pin2"
        pcbPaths={groundReturnPaths.LDO_OUT_GND} routingPhaseIndex={null} />

      {/* This through-via sits wholly inside the
          large TVS anode land and connects it directly to the GND plane. */}
      <via name="D_VM_TVS_GND_VIA" pcbX={2.4} pcbY={3.4}
        fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.45mm"
        connectsTo="net.GND" />
      <via name="C_LDO_IN_LOCAL_GND_VIA" pcbX={6.3} pcbY={5.1}
        fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.45mm"
        connectsTo="net.GND" />

      {motorMountingHoles.map(({ name, x, y }) => (
        <MotorMountingHole key={name} name={name} x={x} y={y} />
      ))}

      <silkscreentext text="PWR" layer="top" pcbX={-5.3} pcbY={-7.2} pcbRotation={90}
        fontSize="0.75mm" isKnockout knockoutPadding="0.12mm" />
      <silkscreentext text="DATA" layer="top" pcbX={-5.3} pcbY={7.2} pcbRotation={270}
        fontSize="0.75mm" isKnockout knockoutPadding="0.12mm" />
      <silkscreentext text="MOTOR" layer="top" pcbX={-8.8} pcbY={0} pcbRotation={270} fontSize="0.5mm" />
      <silkscreentext text="A+ A- B+ B-" layer="top" pcbX={-5.8} pcbY={0} pcbRotation={270} fontSize="0.4mm" />
      <silkscreentext text="BOOT" layer="top" pcbX={8.8} pcbY={5.0} fontSize="0.45mm" />
      <silkscreentext text="NEMA8 20x20 4L" layer="bottom" pcbX={0} pcbY={-8.8} pcbRotation={180} fontSize="0.5mm" />
      <silkscreentext text="0.60A MAX" layer="bottom" pcbX={0} pcbY={8.8} fontSize="0.5mm" />

      {/* Assembly orientation marks. These are placed just outside the body
          outline so they remain visible after placement. Round marks identify
          pin 1 on ICs/connectors; K and + identify two-terminal polarity. */}
      <silkscreencircle layer="top" pcbX={-2.72} pcbY={-3.25} radius="0.22mm" strokeWidth="0.15mm" />
      <silkscreencircle layer="top" pcbX={-1.9} pcbY={3.0} radius="0.18mm" strokeWidth="0.15mm" />
      <silkscreencircle layer="top" pcbX={7.15} pcbY={0.8} radius="0.2mm" strokeWidth="0.15mm" />
      <silkscreencircle layer="top" pcbX={-8.925} pcbY={2.2} radius="0.18mm" strokeWidth="0.15mm" />
      <silkscreencircle layer="top" pcbX={-3.2} pcbY={-5.25} radius="0.18mm" strokeWidth="0.15mm" />
      <silkscreencircle layer="top" pcbX={3.2} pcbY={5.25} radius="0.18mm" strokeWidth="0.15mm" />

      <silkscreencircle layer="bottom" pcbX={3.45} pcbY={-1.35} radius="0.22mm" strokeWidth="0.15mm" />
      <silkscreencircle layer="bottom" pcbX={1.55} pcbY={5.25} radius="0.18mm" strokeWidth="0.15mm" />
      <silkscreencircle layer="bottom" pcbX={9.6} pcbY={1.75} radius="0.18mm" strokeWidth="0.15mm" />
      <silkscreentext text="K" layer="bottom" pcbX={7.5} pcbY={-5.2} fontSize="0.42mm" />
      <silkscreentext text="K" layer="bottom" pcbX={-6.6} pcbY={5.05} fontSize="0.42mm" />
      <silkscreentext text="K" layer="bottom" pcbX={2.45} pcbY={-8.6} fontSize="0.42mm" />
      <silkscreentext text="K" layer="bottom" pcbX={-3.75} pcbY={3.5} fontSize="0.42mm" />
      <silkscreentext text="+" layer="bottom" pcbX={-7.2} pcbY={-1.46} fontSize="0.48mm" />
      <silkscreentext text="+" layer="bottom" pcbX={-7.65} pcbY={0.37} fontSize="0.48mm" />


      {/* Populated MT6701 encoder. A and B become its I2C SDA/SCL pins
          when MODE is tied high. */}
      <MT6701QT_STD
        name="U_ENC"
        layer="bottom"
        pcbX={0}
        pcbY={0}
        pcbRotation={0}
        schSectionName={sections.controller}
        schSheetName={sheets.control}
        schX={4.19}
        schY={-2}
        noConnect={["PUSH", "Z", "W", "U", "V", "OUT"]}
      />
      <C100nF0201 name="C_ENC" layer="bottom" pcbX={-1.3} pcbY={2.3} pcbRotation={180}
        schSectionName={sections.controller} schSheetName={sheets.control}
        schX={10} schY={-1.5} schRotation={-90}
        footprint={
          <footprint>
            <smtpad portHints={["pin1"]} pcbX="0.33mm" pcbY="0mm"
              width="0.32mm" height="0.28mm" shape="rect" />
            <smtpad portHints={["pin2"]} pcbX="-0.33mm" pcbY="0mm"
              width="0.32mm" height="0.28mm" shape="rect" />
            {/* The 0201 body and 0.32 x 0.28 mm pads fit in the gap
                between the encoder and TVS. */}
            <courtyardoutline outline={[
              { x: -0.51, y: 0.17 },
              { x: 0.51, y: 0.17 },
              { x: 0.51, y: -0.17 },
              { x: -0.51, y: -0.17 },
              { x: -0.51, y: 0.17 },
            ]} />
          </footprint>
        } />

      <trace name="ENCODER_SCL_FINAL" from=".U_ENC > .B" to=".U_MCU > .I2C_SCL"
        schDisplayLabel="I2C_SCL" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="ENCODER_SDA_FINAL" from=".U_ENC > .A" to=".U_MCU > .I2C_SDA"
        schDisplayLabel="I2C_SDA" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="ENCODER_LOCAL_VIO_FINAL" from=".U_ENC > .VDD" to=".C_ENC > .pin1"
        schDisplayLabel="VIO" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="ENCODER_MODE_VIO_FINAL" from=".U_ENC > .MODE" to=".U_ENC > .VDD"
        schDisplayLabel="VIO" thickness="0.15mm"
        pcbPath={[".U_ENC > .VDD"]} routingPhaseIndex={null} />
      <trace name="ENCODER_VIO_FEED_FINAL" from=".U_ENC > .VDD" to=".C_VIO_LOCAL > .pin1"
        schDisplayLabel="VIO" thickness="0.15mm" routingPhaseIndex={1} />
      <trace name="ENCODER_GND_LINK" from=".U_ENC > .GND" to=".U_ENC > .EP"
        schDisplayLabel="GND" thickness="0.15mm" pcbPathRelativeTo=".U_ENC > .GND"
        pcbPath={[
          { x: 0.75, y: 0.8 },
          ".U_ENC > .EP",
        ]} routingPhaseIndex={null} />
      <trace name="ENCODER_EP_GND_FINAL" from=".U_ENC > .EP" to="net.GND"
        schDisplayLabel="GND" thickness="0.15mm" pcbPathRelativeTo=".U_ENC > .EP"
        pcbPath={[{ x: 0.4, y: 0.35 }]}
        routingPhaseIndex={null} />
      <trace name="ENCODER_CAP_GND_FINAL" from=".C_ENC > .pin2" to="net.GND"
        schDisplayLabel="GND" thickness="0.15mm" pcbPath={[
          { x: 0, y: -0.25 },
          { x: -0.2, y: -0.4 },
          { x: -0.2, y: -0.77, via: true, fromLayer: "bottom", toLayer: "top" },
        ]} routingPhaseIndex={null} />

      <trace name="VM_NET_IDENTITY" from=".D_BLOCK > .cathode" to="net.VM"
        schDisplayLabel="VM" pcbPath={[]} routingPhaseIndex={null} />
      <trace name="VIO_NET_IDENTITY" from=".U_3V3 > .VOUT" to="net.VIO"
        schDisplayLabel="VIO" pcbPath={[]} routingPhaseIndex={null} />
      <trace name="LOGIC_IN_NET_IDENTITY" from=".U_3V3 > .VIN" to="net.LOGIC_IN"
        schDisplayLabel="LOGIC_IN" pcbPath={[]} routingPhaseIndex={null} />
      <trace name="TVS_GROUND_FANOUT" from=".D_VM_TVS > .anode" to="net.GND"
        thickness="0.5mm" pcbPath={[{ x: -2.7, y: 0.1 }]} routingPhaseIndex={null} />

      </board>
    </assembly.device>
  )
}
