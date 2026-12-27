import { labels, patterns, PatternPads, type Pattern } from "./patterns"

export const packages: Record<string, Pattern> = {
  "0402WGF1001TCE": "0402",
  "0402WGF2201TCE": "0402",
  "0402WGF2202TCE": "0402",
  "0402WGF2702TCE": "0402",
  "0402WGF4701TCE": "0402",
  "0402WGF4702TCE": "0402",
  "0402WGF5101TCE": "0402",
  "0603WAF5600T5E": "0603",
  "FRC2512F6800TS": "2512",
  "AO3400": "SOT23",
  "AO3400A": "SOT23",
  "0402B222K500NT": "0402",
  "CH552T": "TSSOP20",
  "CL05A105KA5NQNC": "0402",
  "CL05B103KB5NNNC": "0402",
  "CL05B104KO5NNNC": "0402",
  "CL31B225KBHNNNE": "1206",
  "GT-USB-7010AN": "USBC",
  "GT-USB-7010ASV": "USBC",
  "KT-0603R": "LED0603",
  "ARG03BTC1002": "0603",
  "RT0603BRD07174KL": "0603",
  "SS54": "SMA",
  "TMUX1072DGSR": "VSSOP10",
  "TMUX1574PWR": "TSSOP16",
  "TPS259474LRPWR": "RPW10",
  "TS-1088-AR02016": "TACT_2P",
  "ESTVS2200DRVR": "DFN2020-6L",
  "USBLC6-4SC6Y-ES": "ESD_SOT23_6",
  "TLV70245DBVR": "LDO_SOT23_5",
  "XL-1608UGC-04": "LED0603"
}

export const supplier: Record<string, string> = {
  "0402WGF1001TCE": "C11702",
  "0402WGF2702TCE": "C25771",
  "0402WGF4701TCE": "C25900",
  "0402WGF4702TCE": "C25792",
  "0402WGF2201TCE": "C25879",
  "0402WGF2202TCE": "C25768",
  "0402WGF5101TCE": "C25905",
  "0603WAF5600T5E": "C23204",
  "FRC2512F6800TS": "C2999607",
  "AO3400": "C20634976",
  "AO3400A": "C20917",
  "0402B222K500NT": "C1531",
  "CH552T": "C111367",
  "CL05A105KA5NQNC": "C52923",
  "CL05B103KB5NNNC": "C15195",
  "CL05B104KO5NNNC": "C1525",
  "CL31B225KBHNNNE": "C50254",
  "GT-USB-7010AN": "C963370",
  "GT-USB-7010ASV": "C2988369",
  "KT-0603R": "C2286",
  "ARG03BTC1002": "C309083",
  "RT0603BRD07174KL": "C861163",
  "SS54": "C22452",
  "TMUX1072DGSR": "C2673257",
  "TMUX1574PWR": "C2673443",
  "TPS259474LRPWR": "C2864845",
  "TS-1088-AR02016": "C720477",
  "ESTVS2200DRVR": "C42400188",
  "USBLC6-4SC6Y-ES": "C19170931",
  "TLV70245DBVR": "C66350",
  "XL-1608UGC-04": "C965804"
}

// Real JLCPCB (EasyEDA) 3D model of each part: id, turn against our land pattern, and the model point that sits on the part center.
const models: Record<string, [uuid: string, turn: number, x?: number, y?: number, z?: number]> = {
  "0402WGF1001TCE": ["026a4a15ab5c4a92ac0e421d6d013717", 0],
  "0402WGF2702TCE": ["026a4a15ab5c4a92ac0e421d6d013717", 0],
  "0402WGF4701TCE": ["026a4a15ab5c4a92ac0e421d6d013717", 0],
  "0402WGF4702TCE": ["026a4a15ab5c4a92ac0e421d6d013717", 0],
  "0402WGF2201TCE": ["026a4a15ab5c4a92ac0e421d6d013717", 0],
  "0402WGF2202TCE": ["026a4a15ab5c4a92ac0e421d6d013717", 0],
  "0402WGF5101TCE": ["026a4a15ab5c4a92ac0e421d6d013717", 0],
  "0603WAF5600T5E": ["6bd5cd867e9542ebae21caaf5d2d4c4d", 270],
  "FRC2512F6800TS": ["311a5ea298274ff3b9740151e78a7465", 0],
  "AO3400": ["cefd4596db214da394d9632b2b88f8f2", 90],
  "AO3400A": ["d777607a152f4f3aac9bb0d0c14ed6fd", 0],
  "0402B222K500NT": ["32fe2cf9314f444ca2785a33c2db7189", 0, 0, 0, -0.25],
  "CH552T": ["f8ba5b4174b9490d8c445fbe2ed40b80", 180],
  "CL05A105KA5NQNC": ["32fe2cf9314f444ca2785a33c2db7189", 0, 0, 0, -0.25],
  "CL05B103KB5NNNC": ["32fe2cf9314f444ca2785a33c2db7189", 0, 0, 0, -0.25],
  "CL05B104KO5NNNC": ["32fe2cf9314f444ca2785a33c2db7189", 0, 0, 0, -0.25],
  "CL31B225KBHNNNE": ["c6790e9475e1483991d2c64340b24e96", 0, 0, 0, -0.65],
  "GT-USB-7010AN": ["b21d4b26239b4251983cacb06d047e3c", 0, 0, 0.035, -0.95],
  "GT-USB-7010ASV": ["be50d0558ed84d368584cedb268b51a8", 0, 0, -0.275],
  "KT-0603R": ["0da0275bf7a84667bce8747a921fb9e3", 0],
  "ARG03BTC1002": ["6bd5cd867e9542ebae21caaf5d2d4c4d", 270],
  "RT0603BRD07174KL": ["6bd5cd867e9542ebae21caaf5d2d4c4d", 270],
  "SS54": ["16f5f0e72b3e4f43a77ecac0b819c7f8", 0],
  "TMUX1072DGSR": ["854098f5cce54b6caab82164a7d3deef", 180],
  "TMUX1574PWR": ["534f03d8fe164fbab551f91e5a792e30", 180],
  "TPS259474LRPWR": ["262834a5342148ebb2da8f3848ec58ce", 0],
  "TS-1088-AR02016": ["2e35dca8e7854ed683469f8d54d1ef17", 0],
  "ESTVS2200DRVR": ["a5261195e68540a795b112c2b6cb8be5", 270],
  "USBLC6-4SC6Y-ES": ["222e8593009c495bb3d3af0c08fa5e6a", 0],
  "TLV70245DBVR": ["460193f9bf2d42e58cf3c2f675b07dc6", 0],
  "XL-1608UGC-04": ["6f130ed341a94a9faf4a4c2e249f3fd3", 0],
}
const cadModel = (mpn: string) => {
  const [uuid, turn, x = 0, y = 0, z = 0] = models[mpn]
  const file = "https://modelcdn.tscircuit.com/easyeda_models/assets/" + supplier[mpn]
  return { objUrl: file + ".obj?uuid=" + uuid, stepUrl: file + ".step?uuid=" + uuid, pcbRotationOffset: turn, modelOriginPosition: { x, y, z } } as any
}

interface Position {
  schSectionName: string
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

// Assembly setup can include a fee per extended feeder. Reuse J1/J2 and a basic
// bleed FET for small runs. Neither substitution changes a land or a net.
export const smallRunParts: Record<string, string> = {
  J3: "GT-USB-7010AN",
  Q2: "AO3400A",
}

// The SS54 and red LED number the anode first. All three diode patterns
// keep the cathode on the left in the unrotated footprint.
export const anodeFirst = (mpn: string) => mpn === "SS54" || mpn === "KT-0603R"

// Pins are ordered by package number. A null entry is intentionally open.
function Part({ mpn, pins, resistance, capacitance, ...position }: Component) {
  const pattern = packages[mpn]
  const pin1IsAnode = anodeFirst(mpn)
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
    if (!position.name.startsWith("U")) return [pin, { isPassive: true }]
    if (net === "GND") return [pin, { requiresGround: true }]
    if (net === "CTRL_4V5" && pattern === "LDO_SOT23_5") return [pin, { providesPower: true, providesVoltage: 4.5 }]
    // The CH552T makes its own 3.3 V for USB on this pin.
    if (net === "V33") return [pin, { providesPower: true, providesVoltage: 3.3 }]
    if (net === "VBUS_OUT") return [pin, { providesPower: true }]
    if (net && ["CTRL_4V5", "CTRL_5V", "VBUS_IN"].includes(net)) return [pin, { requiresPower: true }]
    return [pin, { isPassive: true }]
  }))
  const props = {
    ...position, manufacturerPartNumber: mpn, connections,
    supplierPartNumbers: { jlcpcb: [supplier[mpn]] },
    cadModel: cadModel(mpn),
    footprint: <PatternPads pattern={pattern} anodeFirst={pin1IsAnode} />,
  }
  if (resistance) return <resistor {...props} resistance={resistance} />
  if (capacitance) return <capacitor {...props} capacitance={capacitance} />
  if (pattern === "SOT23") return <mosfet {...props} channelType="n" mosfetMode="enhancement"
    pinLabels={{pin1:"gate", pin2:"source", pin3:"drain"}} />
  if (pattern === "TACT_2P") return <pushbutton {...props} />
  const polarity = pin1IsAnode
    ? {pin1:"anode", pin2:"cathode"} as const
    : {pin1:"cathode", pin2:"anode"} as const
  if (pattern === "LED0603") return <led {...props} pinLabels={polarity}
    color={pins[pin1IsAnode ? 1 : 0]?.replace("LED_", "").toLowerCase()} />
  if (pattern === "SMA") return <diode {...props}
    pinLabels={polarity} schottky />
  if (pattern === "USBC") return <connector {...props} pinAttributes={pinAttributes} pinLabels={pinLabels} noConnect={noConnect} />
  // Input, enable and ground on the left, output on the right.
  const schPinArrangement = pattern === "LDO_SOT23_5" ? {
    leftSide: { pins: ["pin1", "pin3", "pin2"], direction: "top-to-bottom" as const },
    rightSide: { pins: ["pin5", "pin4"], direction: "top-to-bottom" as const },
  } : undefined
  return <chip {...props} pinAttributes={pinAttributes} pinLabels={pinLabels} noConnect={noConnect} schPinArrangement={schPinArrangement} />
}

export function Components() {
  return <>

    <schematicsection name="ports" displayName="Source, load and USB 2.0" sectionTitleFontSize={0.38} />
    <Part schSectionName="ports" name="J1" pcbX={14.325} pcbY={-2.5} pcbRotation={90} schX={-24.072} schY={12.036}
      mpn="GT-USB-7010AN" pins={["GND", "VBUS_IN", "CC1_IN", "DP_IN", "DM_IN", null, "VBUS_IN", "GND", "CC2_IN", "DP_IN", "DM_IN", null, "GND", "GND", "GND", "GND"]} />
    <Part schSectionName="ports" name="J2" pcbX={-14.325} pcbY={-2.5} pcbRotation={270} schX={-15.576} schY={12.036}
      mpn="GT-USB-7010AN" pins={["GND", "VBUS_OUT", "CC1_OUT", "DP_OUT", "DM_OUT", null, "VBUS_OUT", "GND", "CC2_OUT", "DP_OUT", "DM_OUT", null, "GND", "GND", "GND", "GND"]} />
    <Part schSectionName="ports" name="U2" pcbX={0.65} pcbY={-1.63} schX={-7.08} schY={12.036}
      mpn="TMUX1574PWR" pins={["LINK", "CC_DST_TEST", "CC_JOIN", "CC_DST", null, "DM_IN", "DM_OUT", "GND", "DP_OUT", "DP_IN", null, "CC_SRC", "CC_JOIN", "CC_SRC_TEST", "SW_OFF", "CTRL_4V5"]} />
    <Part schSectionName="ports" name="R6" pcbX={5.55} pcbY={0.35} pcbRotation={270} schX={-0.708} schY={13.452}
      mpn="0402WGF2202TCE" resistance="22k" pins={["CTRL_4V5", "SW_OFF"]} />
    <Part schSectionName="ports" name="C3" pcbX={3.3} pcbY={1.81} schX={-0.708} schY={10.62}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["CTRL_4V5", "GND"]} />

    <schematicsection name="orientation" displayName="CC selection and orientation check" sectionTitleFontSize={0.38} />
    <Part schSectionName="orientation" name="U7" pcbX={7.6} pcbY={4} schX={5.664} schY={12.036}
      mpn="TMUX1072DGSR" pins={["SEL_SRC", "CC2_IN", "GND", "CC2_OUT", "SEL_DST", "CC_DST", "CC1_OUT", "CTRL_4V5", "CC1_IN", "CC_SRC"]} />
    <Part schSectionName="orientation" name="C26" pcbX={11.7} pcbY={4} schX={12.036} schY={13.452}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["CTRL_4V5", "GND"]} />
    <Part schSectionName="orientation" name="R30" pcbX={-7.9} pcbY={1.5} schX={12.036} schY={10.62}
      mpn="0402WGF2202TCE" resistance="22k" pins={["PROBE", "CC_DST_TEST"]} />
    <Part schSectionName="orientation" name="R26" pcbX={6.35} pcbY={8.7} schX={16.284} schY={13.452}
      mpn="0402WGF2202TCE" resistance="22k" pins={["CC_SRC_TEST", "CC_SRC_ADC"]} />
    <Part schSectionName="orientation" name="R27" pcbX={8.35} pcbY={8.7} schX={20.532} schY={13.452}
      mpn="0402WGF4702TCE" resistance="47k" pins={["CC_SRC_ADC", "GND"]} />
    <Part schSectionName="orientation" name="C27" pcbX={8.35} pcbY={7.7} schX={24.78} schY={13.452}
      mpn="0402B222K500NT" capacitance="2.2nF" pins={["CC_SRC_ADC", "GND"]} />
    <Part schSectionName="orientation" name="R28" pcbX={-6.28} pcbY={0.2} schX={16.284} schY={10.62}
      mpn="0402WGF2202TCE" resistance="22k" pins={["CC_DST_TEST", "CC_DST_ADC"]} />
    <Part schSectionName="orientation" name="R29" pcbX={-4.28} pcbY={0.2} schX={20.532} schY={10.62}
      mpn="0402WGF2202TCE" resistance="22k" pins={["CC_DST_ADC", "GND"]} />
    <Part schSectionName="orientation" name="C28" pcbX={-4.28} pcbY={-0.8} schX={24.78} schY={10.62}
      mpn="0402B222K500NT" capacitance="2.2nF" pins={["CC_DST_ADC", "GND"]} />

    <schematicsection name="power" displayName="VBUS protection and discharge" sectionTitleFontSize={0.38} />
    <Part schSectionName="power" name="U1" pcbX={0} pcbY={-9.8} pcbRotation={180} schX={-24.072} schY={1.416}
      mpn="TPS259474LRPWR" pins={["POWER_EN", "OV", "PG", "POWER_EN", "VBUS_IN", "VBUS_OUT", "RAMP", "GND", "ILIM", null]} />
    <Part schSectionName="power" name="R7" pcbX={-3.65} pcbY={1.6} schX={-16.992} schY={3.54}
      mpn="0402WGF2202TCE" resistance="22k" pins={["PG", "CTRL_4V5"]} />
    <Part schSectionName="power" name="R8" pcbX={3.94} pcbY={-8.65} schX={-12.036} schY={3.54}
      mpn="0402WGF2201TCE" resistance="2.2k" pins={["POWER_EN", "GND"]} />
    <Part schSectionName="power" name="R9" pcbX={3.35} pcbY={-10} schX={-7.08} schY={3.54}
      mpn="RT0603BRD07174KL" resistance="174k" pins={["OV", "VBUS_IN"]} />
    <Part schSectionName="power" name="R10" pcbX={3.35} pcbY={-11.45} schX={-2.124} schY={3.54}
      mpn="ARG03BTC1002" resistance="10k" pins={["OV", "GND"]} />
    <Part schSectionName="power" name="C5" pcbX={-2.9} pcbY={-8.9} schX={-16.992} schY={0.708}
      mpn="0402B222K500NT" capacitance="2.2nF" pins={["GND", "RAMP"]} />
    <Part schSectionName="power" name="R11" pcbX={-3.35} pcbY={-10.2} schX={-12.036} schY={0.708}
      mpn="0603WAF5600T5E" resistance="560" pins={["GND", "ILIM"]} />
    <Part schSectionName="power" name="R12" pcbX={-9.1} pcbY={-6.65} schX={-7.08} schY={0.708}
      mpn="0402WGF2201TCE" resistance="2.2k" pins={["BLEED", "GND"]} />
    <Part schSectionName="power" name="Q2" pcbX={-10.1} pcbY={-9.1} schX={-2.124} schY={0}
      mpn="AO3400" pins={["BLEED", "GND", "BLEED_N"]} />
    <Part schSectionName="power" name="C6" pcbX={4.25} pcbY={-6.85} schX={-16.992} schY={-2.124}
      mpn="CL31B225KBHNNNE" capacitance="2.2uF" pins={["VBUS_IN", "GND"]} />
    <Part schSectionName="power" name="C7" pcbX={3.1} pcbY={-13.4} schX={-12.036} schY={-2.124}
      mpn="CL31B225KBHNNNE" capacitance="2.2uF" pins={["VBUS_IN", "GND"]} />
    <Part schSectionName="power" name="C8" pcbX={-3.1} pcbY={-13.4} schX={-7.08} schY={-2.124}
      mpn="CL31B225KBHNNNE" capacitance="2.2uF" pins={["GND", "VBUS_OUT"]} />
    <Part schSectionName="power" name="R13" pcbX={-9.45} pcbY={-12.95} schX={-2.124} schY={-3.54}
      mpn="FRC2512F6800TS" resistance="680" pins={["BLEED_N", "VBUS_OUT"]} />
    <Part schSectionName="power" name="D1" pcbX={8} pcbY={-8.25} schX={-24.072} schY={-4.248}
      mpn="ESTVS2200DRVR" pins={["GND", "GND", "GND", "VBUS_IN", "VBUS_IN", "VBUS_IN", "GND"]} />
    <Part schSectionName="power" name="D3" pcbX={-5.1} pcbY={-7} schX={-16.992} schY={-4.956}
      mpn="SS54" pins={["GND", "VBUS_OUT"]} />

    <schematicsection name="sense" displayName="VBUS sensing and test points" sectionTitleFontSize={0.38} />
    <Part schSectionName="sense" name="R2" pcbX={-16} pcbY={3.05} schX={6.372} schY={3.54}
      mpn="0402WGF2702TCE" resistance="27k" pins={["VBUS_OUT", "SENSE_OUT"]} />
    <Part schSectionName="sense" name="R3" pcbX={-14} pcbY={3.05} schX={12.036} schY={3.54}
      mpn="0402WGF4701TCE" resistance="4.7k" pins={["SENSE_OUT", "GND"]} />
    <Part schSectionName="sense" name="C2" pcbX={-14} pcbY={3.99} schX={17.7} schY={3.54}
      mpn="CL05B103KB5NNNC" capacitance="10nF" pins={["SENSE_OUT", "GND"]} />
    <Part schSectionName="sense" name="R4" pcbX={14.1} pcbY={3.05} schX={6.372} schY={0.708}
      mpn="0402WGF2702TCE" resistance="27k" pins={["VBUS_IN", "SENSE_IN"]} />
    <Part schSectionName="sense" name="R5" pcbX={16.1} pcbY={3.05} schX={12.036} schY={0.708}
      mpn="0402WGF4701TCE" resistance="4.7k" pins={["SENSE_IN", "GND"]} />
    <Part schSectionName="sense" name="C4" pcbX={16.1} pcbY={3.99} schX={17.7} schY={0.708}
      mpn="CL05B103KB5NNNC" capacitance="10nF" pins={["SENSE_IN", "GND"]} />
    <testpoint schSectionName="sense" doNotPlace footprintVariant="pad" name="TP1" pcbX={10.3} pcbY={-11} schX={4.956} schY={-3.54} padDiameter={1.1} connections={{ pin1: "net.VBUS_IN" }} />
    <testpoint schSectionName="sense" doNotPlace footprintVariant="pad" name="TP2" pcbX={-7.6} pcbY={-10} schX={8.496} schY={-3.54} padDiameter={1.1} connections={{ pin1: "net.VBUS_OUT" }} />
    <testpoint schSectionName="sense" doNotPlace footprintVariant="pad" name="TP3" pcbX={10.3} pcbY={-13.15} schX={12.036} schY={-3.54} padDiameter={1.1} connections={{ pin1: "net.GND" }} />
    <testpoint schSectionName="sense" doNotPlace footprintVariant="pad" name="TP4" pcbX={6.65} pcbY={-12.8} schX={15.576} schY={-3.54} padDiameter={1.1} connections={{ pin1: "net.POWER_EN" }} />
    <testpoint schSectionName="sense" doNotPlace footprintVariant="pad" name="TP5" pcbX={6.65} pcbY={-10.7} schX={19.116} schY={-3.54} padDiameter={1.1} connections={{ pin1: "net.PG" }} />
    <testpoint schSectionName="sense" doNotPlace footprintVariant="pad" name="TP6" pcbX={11.85} pcbY={6.85} schX={22.656} schY={-3.54} padDiameter={1.1} connections={{ pin1: "net.CTRL_4V5" }} />
    {/* Bare pads on the back for flashing with spring pins. */}
    <testpoint schSectionName="sense" doNotPlace footprintVariant="pad" layer="bottom" name="TP7" pcbX={-6.2} pcbY={5.65} schX={26.196} schY={-3.54} padDiameter={1.4} connections={{ pin1: "net.CTRL_5V" }} />
    <testpoint schSectionName="sense" doNotPlace footprintVariant="pad" layer="bottom" name="TP8" pcbX={8.15} pcbY={8.6} schX={29.736} schY={-3.54} padDiameter={1.4} connections={{ pin1: "net.GND" }} />
    <testpoint schSectionName="sense" doNotPlace footprintVariant="pad" layer="bottom" name="TP9" pcbX={-11.6} pcbY={9.4} schX={33.276} schY={-3.54} padDiameter={1.4} connections={{ pin1: "net.USB_P" }} />
    <testpoint schSectionName="sense" doNotPlace footprintVariant="pad" layer="bottom" name="TP10" pcbX={-9.9} pcbY={11.9} schX={36.816} schY={-3.54} padDiameter={1.4} connections={{ pin1: "net.USB_N" }} />

    <schematicsection name="control" displayName="Control port and 4.5 V supply" sectionTitleFontSize={0.38} />
    <Part schSectionName="control" name="J3" pcbX={0} pcbY={11.325} pcbRotation={180} schX={-24.072} schY={-14.868}
      mpn="GT-USB-7010ASV" pins={["GND", "CTRL_5V", "CTRL_CC1", "USB_P", "USB_N", null, "CTRL_5V", "GND", "CTRL_CC2", "USB_P", "USB_N", null, "GND", "GND", "GND", "GND"]} />
    <Part schSectionName="control" name="U6" pcbX={0} pcbY={3.82} pcbRotation={90} schX={-15.576} schY={-12.744}
      mpn="USBLC6-4SC6Y-ES" pins={["USB_N", "GND", "USB_P", "USB_P", "CTRL_5V", "USB_N"]} />
    <Part schSectionName="control" name="U5" pcbX={8.3} pcbY={11.5} pcbRotation={180} schX={-7.788} schY={-12.744}
      mpn="TLV70245DBVR" pins={["CTRL_5V", "GND", "CTRL_5V", null, "CTRL_4V5"]} />
    <Part schSectionName="control" name="R17" pcbX={2.5} pcbY={4.62} pcbRotation={270} schX={-16.284} schY={-16.992}
      mpn="0402WGF5101TCE" resistance="5.1k" pins={["CTRL_CC1", "GND"]} />
    <Part schSectionName="control" name="R18" pcbX={-2.45} pcbY={4.62} pcbRotation={270} schX={-12.036} schY={-16.992}
      mpn="0402WGF5101TCE" resistance="5.1k" pins={["CTRL_CC2", "GND"]} />
    <Part schSectionName="control" name="C9" pcbX={6} pcbY={11.5} pcbRotation={270} schX={-2.124} schY={-16.992}
      mpn="CL05A105KA5NQNC" capacitance="1uF" pins={["GND", "CTRL_4V5"]} />
    <Part schSectionName="control" name="C10" pcbX={10.75} pcbY={11.5} pcbRotation={270} schX={-7.08} schY={-16.992}
      mpn="CL05A105KA5NQNC" capacitance="1uF" pins={["CTRL_5V", "GND"]} />

    <schematicsection name="processor" displayName="CH552T, boot and status" sectionTitleFontSize={0.38} />
    <Part schSectionName="processor" name="U3" pcbX={-8.9} pcbY={5.9} schX={4.956} schY={-15.576}
      mpn="CH552T" pins={["SENSE_IN", "CC_SRC_ADC", "CC_DST_ADC", "PROBE", "BLEED", null, "POWER_EN", "SENSE_OUT", "LED_RED", "LED_GREEN", "LINK", "SW_OFF", "PG", "USB_P", "USB_N", "SEL_DST", "SEL_SRC", "GND", "CTRL_4V5", "V33"]} />
    <Part schSectionName="processor" name="C15" pcbX={-5.65} pcbY={10.02} schX={12.036} schY={-12.036}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["GND", "V33"]} />
    <Part schSectionName="processor" name="C16" pcbX={-5.6} pcbY={12.35} pcbRotation={90} schX={12.036} schY={-14.16}
      mpn="CL05B104KO5NNNC" capacitance="100nF" pins={["CTRL_4V5", "GND"]} />
    <Part schSectionName="processor" name="SW1" pcbX={-9} pcbY={12.35} schX={16.992} schY={-12.036}
      mpn="TS-1088-AR02016" pins={["V33", "BOOT"]} />
    <Part schSectionName="processor" name="R19" pcbX={-3.2} pcbY={3.1} schX={21.948} schY={-12.036}
      mpn="0402WGF1001TCE" resistance="1k" pins={["BOOT", "USB_P"]} />
    <Part schSectionName="processor" name="D4" pcbX={-16.55} pcbY={5.02} schX={15.576} schY={-15.576}
      mpn="KT-0603R" pins={["A_RED", "LED_RED"]} />
    <Part schSectionName="processor" name="R23" pcbX={-16.49} pcbY={6.2} schX={21.24} schY={-15.576}
      mpn="0402WGF1001TCE" resistance="1k" pins={["CTRL_4V5", "A_RED"]} />
    <Part schSectionName="processor" name="D5" pcbX={-14.015} pcbY={5.02} schX={15.576} schY={-18.408}
      mpn="XL-1608UGC-04" pins={["LED_GREEN", "A_GREEN"]} />
    <Part schSectionName="processor" name="R24" pcbX={-13.96} pcbY={6.2} schX={21.24} schY={-18.408}
      mpn="0402WGF1001TCE" resistance="1k" pins={["CTRL_4V5", "A_GREEN"]} />

  </>
}
