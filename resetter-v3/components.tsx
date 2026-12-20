import { labels, patterns, PatternPads, type Pattern } from "./patterns"

export const packages: Record<string, Pattern> = {
  "0402CG150J500NT": "0402",
  "150060GS75000": "LED0603",
  "150060RS75000": "LED0603",
  "150060YS75000": "LED0603",
  "1N4148WS-7-F": "SOD323",
  "ABM8-272-T3": "ABM8_3225",
  "AO3400A": "SOT23",
  "AP2112K-3.3TRG1": "LDO_SOT23_5",
  "B340B-13-F": "SMB",
  "C3225X7R1H225K200AB": "1210",
  "CL05A105KP5NNNC": "0402",
  "CL05B102KB5NNNC": "0402",
  "CL05B104KO5NNNC": "0402",
  "CL10B103KB8NNNC": "0603",
  "CL10B104KB8NNNC": "0603",
  "CL10B105KA8NNNC": "0603",
  "G6K-2F-Y DC5": "G6K-2F-Y",
  "GRM155R71H152KA01D": "0402",
  "RC0402FR-07100KL": "0402",
  "RC0402FR-0710KL": "0402",
  "RC0402FR-071KL": "0402",
  "RC0402FR-0727RL": "0402",
  "RC0402FR-0736KL": "0402",
  "RC0402FR-075K1L": "0402",
  "RC0402FR-07806RL": "0402",
  "RC0603FR-07100KL": "0603",
  "RC0603FR-0710KL": "0603",
  "RC0603FR-0712KL": "0603",
  "RC2512FK-07680RL": "2512",
  "RP2040": "RP2040_QFN56",
  "RT0603BRD0710KL": "0603",
  "RT0603BRD07174KL": "0603",
  "TMUX1072DGSR": "VSSOP10",
  "TPS259482LYWPR": "YWP0012A",
  "TS-1088-AR02016": "TACT_2P",
  "TS3USB221ARSER": "RSE0010A",
  "TVS2200DRVR": "DRV0006A",
  "USB4105-30-A": "USB4105",
  "USBLC6-2SC6": "ESD_SOT23_6",
  "W25Q16JVUXIQ": "USON8_2x3",
}

interface Position {
  name: string
  pcbX: number
  pcbY: number
  pcbRotation?: number
  schX: number
  schY: number
}

interface Component extends Position {
  mpn: string
  pins: (string | null)[]
  resistance?: string
  capacitance?: string
}

// Pins are ordered by package number. A null entry is intentionally open.
function Part({ mpn, pins, resistance, capacitance, ...position }: Component) {
  const pattern = packages[mpn]
  const names = labels[pattern]
  if (pins.length !== (names ?? patterns[pattern]).length) throw new Error(position.name + " pin count")
  const connections: Record<string, string> = {}
  const pinLabels: Record<string, string[]> = {}
  const noConnect: string[] = []
  pins.forEach((net, i) => {
    const pin = "pin" + (i + 1)
    if (net) connections[pin] = "net." + net
    else noConnect.push(pin)
    if (names) pinLabels[pin] = [names[i]]
  })
  const pinAttributes = Object.fromEntries(pins.map((net, i) => {
    const pin = "pin" + (i + 1)
    if (position.name === "D1" && net === "GND") return [pin, { requiresGround: true }]
    if (position.name === "K1" && i === 0) return [pin, { requiresPower: true }]
    if (!position.name.startsWith("U")) return [pin, { isPassive: true }]
    if (net === "GND") return [pin, { requiresGround: true }]
    if (net === "CTRL_3V3" && pattern === "LDO_SOT23_5") return [pin, { providesPower: true, providesVoltage: 3.3 }]
    if (pattern === "RP2040_QFN56" && i === 44) return [pin, { providesPower: true, providesVoltage: 1.1 }]
    if (net === "VBUS_OUT") return [pin, { providesPower: true }]
    if (net && ["CTRL_3V3", "CTRL_5V", "VBUS_IN", "CORE_1V1"].includes(net)) return [pin, { requiresPower: true }]
    return [pin, { isPassive: true }]
  }))
  const props = {
    ...position, manufacturerPartNumber: mpn, connections,
    footprint: <PatternPads pattern={pattern} />,
  }
  if (resistance) return <resistor {...props} resistance={resistance} />
  if (capacitance) return <capacitor {...props} capacitance={capacitance} />
  if (pattern === "SOT23") return <mosfet {...props} channelType="n" mosfetMode="enhancement"
    pinLabels={{pin1:"gate", pin2:"source", pin3:"drain"}} />
  if (pattern === "TACT_2P") return <pushbutton {...props} />
  const polarity = {pin1:"cathode", pin2:"anode"} as const
  if (pattern === "LED0603") return <led {...props} pinLabels={polarity}
    color={pins[0]?.replace("LED_", "").toLowerCase()} />
  if (pattern === "SOD323" || pattern === "SMB") return <diode {...props}
    pinLabels={polarity} schottky={pattern === "SMB"} />
  if (pattern === "ABM8_3225") return <crystal {...props} frequency="12MHz" loadCapacitance="10pF" pinVariant="four_pin" />
  if (pattern === "USB4105") return <connector {...props} pinAttributes={pinAttributes} pinLabels={pinLabels} noConnect={noConnect} />
  return <chip {...props} pinAttributes={pinAttributes} pinLabels={pinLabels} noConnect={noConnect} />
}

export function Components() {
  return <>

    <schematictext text="Source, load and USB 2.0 data" schX={-22.784} schY={17.8} fontSize={0.43} />
    <Part name="J1" pcbX={19.325} pcbY={-5.5} pcbRotation={90} schX={-24.208} schY={12.104}
      mpn="USB4105-30-A" pins={["GND", "VBUS_IN", "CC1_IN", "DP_IN", "DM_IN", null, "VBUS_IN", "GND", "CC2_IN", "DP_IN", "DM_IN", null, "GND", "GND", "GND", "GND"]} />
    <Part name="J2" pcbX={-19.325} pcbY={-5.5} pcbRotation={270} schX={-16.376} schY={12.104}
      mpn="USB4105-30-A" pins={["GND", "VBUS_OUT", "CC1_OUT", "DP_OUT", "DM_OUT", null, "VBUS_OUT", "GND", "CC2_OUT", "DP_OUT", "DM_OUT", null, "GND", "GND", "GND", "GND"]} />
    <Part name="U2" pcbX={-1} pcbY={-5.625} pcbRotation={180} schX={-8.544} schY={12.104}
      mpn="TS3USB221ARSER" pins={["DP_IN", "DM_IN", null, null, "GND", "DATA_OFF", "DM_OUT", "DP_OUT", "GND", "CTRL_3V3"]} />
    <Part name="C3" pcbX={-2.6} pcbY={-7.75} schX={-2.848} schY={13.528}
      mpn="CL10B104KB8NNNC" capacitance="100nF" pins={["GND", "CTRL_3V3"]} />
    <Part name="R6" pcbX={9.25} pcbY={2.15} pcbRotation={270} schX={-2.848} schY={10.68}
      mpn="RC0603FR-0710KL" resistance="10k" pins={["DATA_OFF", "CTRL_3V3"]} />

    <schematictext text="Cable selection and CC disconnect" schX={4.984} schY={17.8} fontSize={0.43} />
    <Part name="U7" pcbX={-9.85} pcbY={-1.93} schX={4.272} schY={12.104}
      mpn="TMUX1072DGSR" pins={["SEL_SRC", "CC2_IN", "GND", "CC2_OUT", "SEL_DST", "CC_DST", "CC1_OUT", "CTRL_3V3", "CC1_IN", "CC_SRC"]} />
    <Part name="K1" pcbX={-14} pcbY={5.5} schX={12.104} schY={12.104}
      mpn="G6K-2F-Y DC5" pins={["CTRL_5V", "CC_SRC_TEST", "CC_SRC", "CC_JOIN", "CC_JOIN", "CC_DST", "CC_DST_TEST", "COIL_N"]} />
    <Part name="Q1" pcbX={-15} pcbY={13.96} schX={19.224} schY={14.952}
      mpn="AO3400A" pins={["LINK", "GND", "COIL_N"]} />
    <Part name="D2" pcbX={-14} pcbY={11.5} schX={24.92} schY={14.952}
      mpn="1N4148WS-7-F" pins={["CTRL_5V", "COIL_N"]} />
    <Part name="C1" pcbX={-19} pcbY={10.3} pcbRotation={270} schX={24.92} schY={12.104}
      mpn="CL10B105KA8NNNC" capacitance="1uF" pins={["GND", "CTRL_5V"]} />
    <Part name="R1" pcbX={-18.55} pcbY={13.3} pcbRotation={270} schX={19.224} schY={12.104}
      mpn="RC0603FR-07100KL" resistance="100k" pins={["LINK", "GND"]} />
    <Part name="C26" pcbX={-6.02} pcbY={-1.93} schX={2.848} schY={7.832}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["CTRL_3V3", "GND"]} />
    <Part name="R26" pcbX={-20.2} pcbY={6.1} pcbRotation={270} schX={7.12} schY={7.832}
      mpn="RC0402FR-07100KL" resistance="100k" pins={["CC_SRC_TEST", "CC_SRC_ADC"]} />
    <Part name="R27" pcbX={-20.2} pcbY={4.1} pcbRotation={270} schX={11.392} schY={7.832}
      mpn="RC0402FR-07100KL" resistance="100k" pins={["CC_SRC_ADC", "GND"]} />
    <Part name="C27" pcbX={-21.2} pcbY={4.1} pcbRotation={270} schX={15.664} schY={7.832}
      mpn="CL05B102KB5NNNC" capacitance="1nF" pins={["CC_SRC_ADC", "GND"]} />
    <Part name="R28" pcbX={6.85} pcbY={11} pcbRotation={270} schX={19.936} schY={7.832}
      mpn="RC0402FR-07100KL" resistance="100k" pins={["CC_DST_TEST", "CC_DST_ADC"]} />
    <Part name="R29" pcbX={6.85} pcbY={9} pcbRotation={270} schX={24.208} schY={7.832}
      mpn="RC0402FR-07100KL" resistance="100k" pins={["CC_DST_ADC", "GND"]} />
    <Part name="C28" pcbX={5.85} pcbY={9} pcbRotation={270} schX={24.208} schY={9.968}
      mpn="CL05B102KB5NNNC" capacitance="1nF" pins={["CC_DST_ADC", "GND"]} />
    <Part name="R30" pcbX={-8.4} pcbY={6.55} schX={19.224} schY={9.968}
      mpn="RC0402FR-0736KL" resistance="36k" pins={["CC_DST_TEST", "PROBE"]} />

    <schematictext text="Switched VBUS and monitoring" schX={-22.784} schY={6.408} fontSize={0.43} />
    <Part name="U1" pcbX={-1} pcbY={-12} pcbRotation={180} schX={-24.208} schY={2.136}
      mpn="TPS259482LYWPR" pins={["POWER_EN", "OV", "PG", "GND", "VBUS_IN", "VBUS_OUT", "RAMP", "GND", "ILIM", null, "VBUS_OUT", "VBUS_IN"]} />
    <Part name="D1" pcbX={7.5} pcbY={-11} schX={-17.088} schY={2.136}
      mpn="TVS2200DRVR" pins={["GND", "GND", "GND", "VBUS_IN", "VBUS_IN", "VBUS_IN", "GND"]} />
    <Part name="C5" pcbX={-4.2} pcbY={-10.95} schX={-11.392} schY={4.272}
      mpn="GRM155R71H152KA01D" capacitance="1.5nF" pins={["GND", "RAMP"]} />
    <Part name="R11" pcbX={-4.2} pcbY={-12.3} schX={-7.12} schY={4.272}
      mpn="RC0402FR-07806RL" resistance="806" pins={["GND", "ILIM"]} />
    <Part name="R7" pcbX={11} pcbY={2.15} pcbRotation={270} schX={-2.848} schY={4.272}
      mpn="RC0603FR-0710KL" resistance="10k" pins={["PG", "CTRL_3V3"]} />
    <Part name="R9" pcbX={3} pcbY={-12.3} schX={-11.392} schY={1.424}
      mpn="RT0603BRD07174KL" resistance="174k" pins={["OV", "VBUS_IN"]} />
    <Part name="R10" pcbX={3} pcbY={-10.65} schX={-7.12} schY={1.424}
      mpn="RT0603BRD0710KL" resistance="10k" pins={["OV", "GND"]} />
    <Part name="R8" pcbX={2.5} pcbY={-14.1} schX={-2.848} schY={1.424}
      mpn="RC0603FR-0710KL" resistance="10k" pins={["POWER_EN", "GND"]} />
    <Part name="C6" pcbX={2.65} pcbY={-8.6} schX={-19.936} schY={-2.848}
      mpn="C3225X7R1H225K200AB" capacitance="2.2uF" pins={["VBUS_IN", "GND"]} />
    <Part name="C7" pcbX={1.5} pcbY={-16.6} schX={-15.664} schY={-2.848}
      mpn="C3225X7R1H225K200AB" capacitance="2.2uF" pins={["VBUS_IN", "GND"]} />
    <Part name="C8" pcbX={-3.7} pcbY={-16.6} schX={-11.392} schY={-2.848}
      mpn="C3225X7R1H225K200AB" capacitance="2.2uF" pins={["GND", "VBUS_OUT"]} />
    <Part name="D3" pcbX={-8.7} pcbY={-11.7} pcbRotation={270} schX={-7.12} schY={-2.848}
      mpn="B340B-13-F" pins={["VBUS_OUT", "GND"]} />
    <Part name="Q2" pcbX={-15.1} pcbY={-12.3} schX={-24.208} schY={-6.408}
      mpn="AO3400A" pins={["BLEED", "GND", "BLEED_N"]} />
    <Part name="R12" pcbX={-17.7} pcbY={-12.2} pcbRotation={270} schX={-19.936} schY={-6.408}
      mpn="RC0603FR-07100KL" resistance="100k" pins={["BLEED", "GND"]} />
    <Part name="R13" pcbX={-13.2} pcbY={-17.2} schX={-15.664} schY={-6.408}
      mpn="RC2512FK-07680RL" resistance="680" pins={["BLEED_N", "VBUS_OUT"]} />
    <Part name="R14" pcbX={-13.2} pcbY={-21.05} schX={-11.392} schY={-6.408}
      mpn="RC2512FK-07680RL" resistance="680" pins={["BLEED_N", "VBUS_OUT"]} />
    <Part name="R2" pcbX={13.6} pcbY={11.35} schX={-24.208} schY={-9.256}
      mpn="RC0603FR-07100KL" resistance="100k" pins={["SENSE_IN", "VBUS_IN"]} />
    <Part name="R3" pcbX={10.55} pcbY={11.35} schX={-19.936} schY={-9.256}
      mpn="RC0603FR-0712KL" resistance="12k" pins={["GND", "SENSE_IN"]} />
    <Part name="C2" pcbX={10.55} pcbY={10} schX={-15.664} schY={-9.256}
      mpn="CL10B103KB8NNNC" capacitance="10nF" pins={["GND", "SENSE_IN"]} />
    <Part name="R4" pcbX={13.6} pcbY={7.9} schX={-11.392} schY={-9.256}
      mpn="RC0603FR-07100KL" resistance="100k" pins={["SENSE_OUT", "VBUS_OUT"]} />
    <Part name="R5" pcbX={10.55} pcbY={7.9} schX={-7.12} schY={-9.256}
      mpn="RC0603FR-0712KL" resistance="12k" pins={["GND", "SENSE_OUT"]} />
    <Part name="C4" pcbX={10.55} pcbY={6.55} schX={-2.848} schY={-9.256}
      mpn="CL10B103KB8NNNC" capacitance="10nF" pins={["GND", "SENSE_OUT"]} />

    <schematictext text="Control port and 3.3 V" schX={-22.784} schY={-11.392} fontSize={0.43} />
    <Part name="J3" pcbX={0.6} pcbY={19.325} pcbRotation={180} schX={-24.208} schY={-15.664}
      mpn="USB4105-30-A" pins={["GND", "CTRL_5V", "CTRL_CC1", "USB_P", "USB_N", null, "CTRL_5V", "GND", "CTRL_CC2", "USB_P", "USB_N", null, "GND", "GND", "GND", "GND"]} />
    <Part name="U6" pcbX={0.6} pcbY={12.55} pcbRotation={90} schX={-17.088} schY={-14.952}
      mpn="USBLC6-2SC6" pins={["USB_P", "GND", "USB_N", "USB_N", "CTRL_5V", "USB_P"]} />
    <Part name="U5" pcbX={11} pcbY={18.7} schX={-9.968} schY={-14.952}
      mpn="AP2112K-3.3TRG1" pins={["CTRL_5V", "GND", "CTRL_5V", null, "CTRL_3V3"]} />
    <Part name="R17" pcbX={3.4} pcbY={12.75} pcbRotation={270} schX={-3.56} schY={-13.528}
      mpn="RC0402FR-075K1L" resistance="5.1k" pins={["CTRL_CC1", "GND"]} />
    <Part name="R18" pcbX={-2.2} pcbY={12.75} pcbRotation={270} schX={-3.56} schY={-16.376}
      mpn="RC0402FR-075K1L" resistance="5.1k" pins={["CTRL_CC2", "GND"]} />
    <Part name="C9" pcbX={7.55} pcbY={18.7} pcbRotation={270} schX={-24.208} schY={-19.936}
      mpn="CL10B105KA8NNNC" capacitance="1uF" pins={["CTRL_5V", "GND"]} />
    <Part name="C10" pcbX={14.3} pcbY={18.7} pcbRotation={270} schX={-19.936} schY={-19.936}
      mpn="CL10B105KA8NNNC" capacitance="1uF" pins={["CTRL_3V3", "GND"]} />
    <Part name="C11" pcbX={4.7} pcbY={13.7} pcbRotation={270} schX={-15.664} schY={-19.936}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["CTRL_5V", "GND"]} />
    <Part name="R15" pcbX={0.15} pcbY={9.8} pcbRotation={270} schX={-11.392} schY={-19.936}
      mpn="RC0402FR-0727RL" resistance="27" pins={["USB_P", "MCU_P"]} />
    <Part name="R16" pcbX={1.05} pcbY={9.8} pcbRotation={270} schX={-7.12} schY={-19.936}
      mpn="RC0402FR-0727RL" resistance="27" pins={["USB_N", "MCU_N"]} />

    <schematictext text="RP2040, QSPI and clock" schX={4.984} schY={5.696} fontSize={0.43} />
    <Part name="U3" pcbX={-0.6} pcbY={4.55} schX={4.984} schY={-2.136}
      mpn="RP2040" pins={["CTRL_3V3", "SEL_SRC", "SEL_DST", "PROBE", null, null, null, "LINK", null, "CTRL_3V3", null, "BLEED", null, null, null, null, null, null, "GND", "XIN", "XOUT", "CTRL_3V3", "CORE_1V1", "SWCLK", "SWDIO", "RUN", null, null, "POWER_EN", "DATA_OFF", "PG", "LED_RED", "CTRL_3V3", "LED_GREEN", "LED_YELLOW", null, null, "SENSE_OUT", "SENSE_IN", "CC_SRC_ADC", "CC_DST_ADC", "CTRL_3V3", "CTRL_3V3", "CTRL_3V3", "CORE_1V1", "MCU_N", "MCU_P", "CTRL_3V3", "CTRL_3V3", "CORE_1V1", "QSPI_SD3", "QSPI_SCLK", "QSPI_SD0", "QSPI_SD2", "QSPI_SD1", "QSPI_SS", "GND"]} />
    <Part name="U4" pcbX={-5.65} pcbY={12.75} pcbRotation={90} schX={13.528} schY={2.136}
      mpn="W25Q16JVUXIQ" pins={["QSPI_SS", "QSPI_SD1", "QSPI_SD2", "GND", "QSPI_SD0", "QSPI_SCLK", "QSPI_SD3", "CTRL_3V3", "GND"]} />
    <Part name="R19" pcbX={-8.55} pcbY={11.35} schX={19.936} schY={2.848}
      mpn="RC0402FR-071KL" resistance="1k" pins={["BOOT", "QSPI_SS"]} />
    <Part name="R20" pcbX={-8.55} pcbY={12.65} schX={24.92} schY={2.848}
      mpn="RC0402FR-0710KL" resistance="10k" pins={["CTRL_3V3", "QSPI_SS"]} />
    <Part name="SW1" pcbX={-8.1} pcbY={19.95} schX={19.936} schY={0.0}
      mpn="TS-1088-AR02016" pins={["BOOT", "GND"]} />
    <Part name="SW2" pcbX={-14.35} pcbY={19.95} schX={24.92} schY={0.0}
      mpn="TS-1088-AR02016" pins={["RUN", "GND"]} />
    <Part name="Y1" pcbX={-3.1} pcbY={-1.65} pcbRotation={270} schX={13.528} schY={-4.272}
      mpn="ABM8-272-T3" pins={["XIN", "GND", "XTAL_OUT", "GND"]} />
    <Part name="C12" pcbX={-7.8} pcbY={14.65} schX={19.936} schY={4.984}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["GND", "CTRL_3V3"]} />
    <Part name="C13" pcbX={-5.65} pcbY={-0.55} schX={19.936} schY={-2.848}
      mpn="0402CG150J500NT" capacitance="15pF" pins={["GND", "XIN"]} />
    <Part name="C14" pcbX={-3.06} pcbY={-4.1} schX={24.92} schY={-2.848}
      mpn="0402CG150J500NT" capacitance="15pF" pins={["GND", "XTAL_OUT"]} />
    <Part name="R21" pcbX={-0.96} pcbY={-1.15} pcbRotation={270} schX={19.936} schY={-5.696}
      mpn="RC0402FR-071KL" resistance="1k" pins={["XOUT", "XTAL_OUT"]} />
    <Part name="R22" pcbX={7.65} pcbY={-0.35} schX={24.92} schY={-5.696}
      mpn="RC0402FR-0710KL" resistance="10k" pins={["RUN", "CTRL_3V3"]} />

    <schematictext text="Bypass and status" schX={4.984} schY={-8.544} fontSize={0.43} />
    <Part name="C15" pcbX={-5.7} pcbY={7.15} schX={2.848} schY={-10.68}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["GND", "CTRL_3V3"]} />
    <Part name="C16" pcbX={-5.7} pcbY={3.55} schX={6.586} schY={-10.68}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["GND", "CTRL_3V3"]} />
    <Part name="C17" pcbX={-0.15} pcbY={-0.92} pcbRotation={270} schX={10.324} schY={-10.68}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["CTRL_3V3", "GND"]} />
    <Part name="C18" pcbX={0.65} pcbY={-0.92} pcbRotation={270} schX={14.062} schY={-10.68}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["CORE_1V1", "GND"]} />
    <Part name="C19" pcbX={4.6} pcbY={3.55} schX={17.8} schY={-10.68}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["CTRL_3V3", "GND"]} />
    <Part name="C20" pcbX={4.6} pcbY={7.15} schX={21.538} schY={-10.68}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["CTRL_3V3", "GND"]} />
    <Part name="C21" pcbX={4.15} pcbY={9.8} pcbRotation={270} schX={25.276} schY={-10.68}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["GND", "CTRL_3V3"]} />
    <Part name="C22" pcbX={3.1} pcbY={9.8} pcbRotation={270} schX={2.848} schY={-12.958}
      mpn="CL05A105KP5NNNC" capacitance="1uF" pins={["GND", "CTRL_3V3"]} />
    <Part name="C23" pcbX={-0.64} pcbY={9.64} pcbRotation={270} schX={6.586} schY={-12.958}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["GND", "CTRL_3V3"]} />
    <Part name="C24" pcbX={-1.96} pcbY={11.53} schX={10.324} schY={-12.958}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["GND", "CORE_1V1"]} />
    <Part name="C25" pcbX={2.05} pcbY={9.8} pcbRotation={270} schX={14.062} schY={-12.958}
      mpn="CL05A105KP5NNNC" capacitance="1uF" pins={["GND", "CORE_1V1"]} />
    <Part name="D4" pcbX={9} pcbY={14.85} schX={17.8} schY={-12.958}
      mpn="150060RS75000" pins={["LED_RED", "A_RED"]} />
    <Part name="D5" pcbX={12.65} pcbY={14.85} schX={21.36} schY={-12.958}
      mpn="150060GS75000" pins={["LED_GREEN", "A_GREEN"]} />
    <Part name="D6" pcbX={16.3} pcbY={14.85} schX={24.92} schY={-12.958}
      mpn="150060YS75000" pins={["LED_YELLOW", "A_YELLOW"]} />
    <Part name="R23" pcbX={9.8} pcbY={16.3} schX={17.8} schY={-15.237}
      mpn="RC0402FR-071KL" resistance="1k" pins={["CTRL_3V3", "A_RED"]} />
    <Part name="R24" pcbX={13.45} pcbY={16.3} schX={21.36} schY={-15.237}
      mpn="RC0402FR-071KL" resistance="1k" pins={["CTRL_3V3", "A_GREEN"]} />
    <Part name="R25" pcbX={17.1} pcbY={16.3} schX={24.92} schY={-15.237}
      mpn="RC0402FR-071KL" resistance="1k" pins={["CTRL_3V3", "A_YELLOW"]} />

    <schematictext text="Inspection pads" schX={4.984} schY={-17.088} fontSize={0.43} />
    <testpoint doNotPlace name="TP1" pcbX={13.3} pcbY={-14.3} schX={2.136} schY={-19.58} footprintVariant="pad" padDiameter={1.5} connections={{ pin1: "net.VBUS_IN" }} />
    <testpoint doNotPlace name="TP2" pcbX={-6.5} pcbY={-19.9} schX={4.308} schY={-19.58} footprintVariant="pad" padDiameter={1.5} connections={{ pin1: "net.VBUS_OUT" }} />
    <testpoint doNotPlace name="TP3" pcbX={16} pcbY={-14.3} schX={6.479} schY={-19.58} footprintVariant="pad" padDiameter={1.5} connections={{ pin1: "net.GND" }} />
    <testpoint doNotPlace name="TP4" pcbX={10.5} pcbY={-15.7} schX={8.651} schY={-19.58} footprintVariant="pad" padDiameter={1.5} connections={{ pin1: "net.POWER_EN" }} />
    <testpoint doNotPlace name="TP5" pcbX={13.3} pcbY={-17.2} schX={10.822} schY={-19.58} footprintVariant="pad" padDiameter={1.5} connections={{ pin1: "net.PG" }} />
    <testpoint doNotPlace name="TP6" pcbX={10.5} pcbY={-18.6} schX={12.994} schY={-19.58} footprintVariant="pad" padDiameter={1.5} connections={{ pin1: "net.LINK" }} />
    <testpoint doNotPlace name="TP7" pcbX={2.3} pcbY={-2.8} schX={15.166} schY={-19.58} footprintVariant="pad" padDiameter={1.5} connections={{ pin1: "net.SWCLK" }} />
    <testpoint doNotPlace name="TP8" pcbX={4.23} pcbY={-2.8} schX={17.337} schY={-19.58} footprintVariant="pad" padDiameter={1.5} connections={{ pin1: "net.SWDIO" }} />
    <testpoint doNotPlace name="TP9" pcbX={6.16} pcbY={-2.8} schX={19.509} schY={-19.58} footprintVariant="pad" padDiameter={1.5} connections={{ pin1: "net.RUN" }} />
    <testpoint doNotPlace name="TP10" pcbX={8.09} pcbY={-2.8} schX={21.68} schY={-19.58} footprintVariant="pad" padDiameter={1.5} connections={{ pin1: "net.CTRL_3V3" }} />
    <testpoint doNotPlace name="TP11" pcbX={10.02} pcbY={-2.8} schX={23.852} schY={-19.58} footprintVariant="pad" padDiameter={1.5} connections={{ pin1: "net.CORE_1V1" }} />
    <testpoint doNotPlace name="TP12" pcbX={11.95} pcbY={-2.8} schX={26.024} schY={-19.58} footprintVariant="pad" padDiameter={1.5} connections={{ pin1: "net.GND" }} />

  </>
}
