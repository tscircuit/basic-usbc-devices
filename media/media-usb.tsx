import { catalogProps } from "./jlcpcb-parts"
import { C, LabelNet, Ldo, Mark, Part, R, UsbReceptacle, lands, type Pad } from "./parts"

export const usbFootprintOffset = 3.65

// JLCPCB C131941, with the VIN and ON pins on the right at zero rotation.
const usbPowerLands: Pad[] = [
  ["1", 1.35, -0.95, 1.1, 0.6], ["2", 1.35, 0, 1.1, 0.6],
  ["3", 1.35, 0.95, 1.1, 0.6], ["4", -1.35, 0.95, 1.1, 0.6],
  ["5", -1.35, 0, 1.1, 0.6], ["6", -1.35, -0.95, 1.1, 0.6],
]

const usbPowerPinLabels = {
  1: ["VIN"], 2: ["GND"], 3: ["ON"], 4: ["CT"], 5: ["QOD"], 6: ["VOUT"],
}

export function MediaUsb({ usbX, bottom, supplyX, supplyY, bootX, bootY }: {
  usbX: number; bottom: number; supplyX: number; supplyY: number; bootX: number; bootY: number
}) {
  const powerX = usbX + 7.9
  const powerY = bottom + 5.85
  return <>
    <LabelNet name="USB_VBUS" width={0.40} />
    <LabelNet name="MEDIA_5V" width={0.45} />
    <LabelNet name="V3V3" width={0.35} />
    <UsbReceptacle x={usbX} y={bottom + usbFootprintOffset} />
    <Mark text="USB" x={usbX} y={bottom + 0.85} />
    <R name="R_CC1" value="5.1k" a="CC1" b="GND" x={usbX - 4.1} y={bottom + 10.2} />
    <R name="R_CC2" value="5.1k" a="CC2" b="GND" x={usbX + 4.1} y={bottom + 8.65} />
    <Part name="U_ESD" mpn="USBLC6-2SC6" land={lands.sot23_6}
      x={usbX} y={bottom + 9.8} nets={{ 1: "USB_DP", 2: "GND", 3: "USB_DM", 4: "USB_DM", 5: "USB_VBUS", 6: "USB_DP" }} />
    <R name="R_DP" value="22" a="USB_DP" b="MCU_DP" x={usbX - 0.85} y={bottom + 12.8} rotation={90} footprint="0402" />
    <R name="R_DM" value="22" a="USB_DM" b="MCU_DM" x={usbX + 0.85} y={bottom + 12.8} rotation={90} footprint="0402" />

    {/* Keep the bulk capacitance behind the controlled VBUS turn-on. */}
    <C name="C_USB_IN" value="1uF" a="USB_VBUS" b="GND" x={powerX - 0.25} y={powerY - 2.65} />
    <Part name="U_USB_PWR" mpn="TPS22918DBVR" x={powerX} y={powerY} rotation={180}
      land={usbPowerLands} pinLabelsByPad={usbPowerPinLabels}
      nets={{ 1: "USB_VBUS", 2: "GND", 3: "USB_VBUS", 4: "VBUS_RAMP", 6: "MEDIA_5V" }} />
    <C name="C_USB_RAMP" value="4.7nF" a="VBUS_RAMP" b="GND"
      x={powerX + 3.2} y={powerY - 1.0} footprint="0402" />
    <Ldo name="U_3V3" volts="33" input="MEDIA_5V" enable="MEDIA_5V" output="V3V3" x={supplyX} y={supplyY} />
    <C name="C_5V" value="4.7uF" a="MEDIA_5V" b="GND" x={supplyX - 4.25} y={supplyY + 0.1} footprint="0805" />
    <C name="C_3V3" value="10uF" a="V3V3" b="GND" x={supplyX + 3.85} y={supplyY + 0.15} footprint="0805" />

    {/* The Alps SKRPACE010 shorts its two terminal pairs when pressed. */}
    <pushbutton name="SW_BOOT" pcbX={bootX} pcbY={bootY}
      {...catalogProps("named", "SKRPACE010")}
      pinLabels={{ pin1: ["pin1"], pin2: ["pin2"], pin3: ["pin3"], pin4: ["pin4"] }}
      internallyConnectedPins={[[1, 2], [3, 4]]}
      connections={{ pin1: "net.GND", pin3: "net.BOOT_N" }}
      footprint={<footprint insertionDirection="from_above">
        <smtpad portHints={["pin1"]} pcbX={-2.1001} pcbY={1.0749} width={1.05} height={0.7} shape="rect" />
        <smtpad portHints={["pin2"]} pcbX={2.1001} pcbY={1.0749} width={1.05} height={0.7} shape="rect" />
        <smtpad portHints={["pin3"]} pcbX={-2.1001} pcbY={-1.0749} width={1.05} height={0.7} shape="rect" />
        <smtpad portHints={["pin4"]} pcbX={2.1001} pcbY={-1.0749} width={1.05} height={0.7} shape="rect" />
      </footprint>} />
    <Mark text="BOOT" x={bootX + 4.4} y={bootY} size={0.75} />
  </>
}

export function McuSupport({ x, y }: { x: number; y: number }) {
  return <>
    <C name="C_MCU_BULK" value="22uF" a="V3V3" b="GND" x={x} y={y} footprint="0805" />
    <C name="C_MCU_BYPASS" value="100nF" a="V3V3" b="GND" x={x} y={y - 2} />
    <R name="R_EN" value="10k" a="V3V3" b="MCU_EN" x={x} y={y - 4} />
    <C name="C_EN" value="1uF" a="MCU_EN" b="GND" x={x} y={y - 6} />
    <R name="R_BOOT" value="10k" a="V3V3" b="BOOT_N" x={x} y={y - 8} />
  </>
}
