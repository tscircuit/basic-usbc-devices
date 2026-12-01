import type { AnyCircuitElement } from "circuit-json"
import type { ComponentProps } from "react"
import importedLands from "./controller-land-patterns.json"
import { C, LabelNet, Mark, Part, R, type Pad } from "./parts"

const lands = importedLands as unknown as Record<keyof typeof importedLands, readonly Pad[]>

function thermalFootprint(land: readonly Pad[], grid: number, pitch: number, aperture: number) {
  const elements: AnyCircuitElement[] = []
  for (const [pin, x, y, width, height] of land) {
    const id = `land-${pin}`
    const paste = { type: "pcb_solder_paste", layer: "top", shape: "rect", pcb_smtpad_id: id } as const
    elements.push({
      type: "pcb_smtpad", pcb_smtpad_id: id, layer: "top", shape: "rect",
      x, y, width, height, port_hints: [`pin${pin}`],
    })
    if (pin !== land.at(-1)![0]) {
      elements.push({ ...paste, pcb_solder_paste_id: `paste-${pin}`, x, y, width, height })
      continue
    }
    for (let row = 0; row < grid; row++) {
      for (let column = 0; column < grid; column++) {
        elements.push({
          ...paste, pcb_solder_paste_id: `paste-${pin}-${row}-${column}`,
          x: x + (column - (grid - 1) / 2) * pitch, y: y + (row - (grid - 1) / 2) * pitch,
          width: aperture, height: aperture,
        })
      }
    }
  }
  return elements as unknown as ComponentProps<"chip">["footprint"]
}

const audioLand = lands.RP2354A
const cameraLand = lands.CH32V317WCU6
const audioFootprint = thermalFootprint(audioLand, 2, 1.57, 1.25)
const cameraFootprint = thermalFootprint(cameraLand, 3, 1.94, 1.64)

export const audioGpio = { GP4: "I2S_BCLK", GP5: "I2S_WS", GP6: "AMP_DIN", GP7: "MIC_DOUT", GP8: "AMP_EN" }
export const cameraGpio = {
  PA0: "CAM_D0", PA1: "CAM_D1", PA2: "CAM_D2", PA3: "CAM_D3",
  PA4: "CAM_D4", PA5: "CAM_D5", PA6: "CAM_D6", PA7: "CAM_D7",
  PA8: "CAM_PCLK", PA9: "CAM_HREF", PA10: "CAM_VSYNC",
  PB8: "CAM_XCLK", PC0: "CAM_RESET", PC1: "CAM_PWDN", PB10: "CAM_SCL", PB11: "CAM_SDA",
}

export function AudioController() {
  return <>
    <LabelNet name="VCORE_1V1" width={0.26} />
    <Part name="U_MCU" mpn="RP2354A" x={-9.4} y={-0.8} rotation={180} land={audioLand} footprint={audioFootprint}
      nets={{
        1: "V3V3", 6: "VCORE_1V1", 7: audioGpio.GP4, 8: audioGpio.GP5, 9: audioGpio.GP6,
        10: audioGpio.GP7, 11: "V3V3", 12: audioGpio.GP8, 20: "V3V3", 21: "OSC_IN", 22: "OSC_DRIVE",
        23: "VCORE_1V1", 26: "MCU_RUN", 30: "V3V3", 38: "V3V3", 39: "VCORE_1V1",
        44: "V3V3", 45: "V3V3", 46: "VREG_AVDD", 47: "GND", 48: "VREG_LX",
        49: "V3V3", 50: "VCORE_1V1", 51: "MCU_DM", 52: "MCU_DP", 53: "V3V3",
        54: "V3V3", 60: "QSPI_SS", 61: "GND",
      }}
      pinLabelsByPad={{
        6: ["DVDD3"], 7: ["GP4"], 8: ["GP5"], 9: ["GP6"], 10: ["GP7"], 12: ["GP8"], 21: ["XIN"],
        22: ["XOUT"], 23: ["DVDD2"], 26: ["RUN"], 39: ["DVDD1"], 44: ["ADC_AVDD"],
        46: ["VREG_AVDD"], 47: ["VREG_PGND"], 48: ["VREG_LX"], 49: ["VREG_VIN"],
        50: ["VREG_FB"], 51: ["USB_DM"], 52: ["USB_DP"], 53: ["USB_OTP_VDD"],
        54: ["QSPI_IOVDD"], 60: ["QSPI_SS"], 61: ["GND_EP"],
      }} />
    <Part name="L_CORE" mpn="AOTA-B201610S3R3-101-T" land={lands["AOTA-B201610S3R3-101-T"]} x={-13.1} y={-6.8} rotation={180}
      nets={{ 1: "VREG_LX", 2: "VCORE_1V1" }} />
    <Mark text="•" x={-11.65} y={-7.6} size={0.8} />
    <C name="C_REG_IN" value="4.7uF" a="V3V3" b="GND" x={-11.0} y={-5.80} rotation={90} footprint="0402" />
    <C name="C_REG_OUT" value="4.7uF" a="VCORE_1V1" b="GND" x={-14.8} y={-8.3} footprint="0402" />
    <R name="R_REG_AVDD" value="33" a="V3V3" b="VREG_AVDD" x={-14.9} y={-4.15} />
    <C name="C_REG_AVDD" value="4.7uF" a="VREG_AVDD" b="GND" x={-17.1} y={-5.8} rotation={90} footprint="0402" />
    <Part name="Y_MCU" mpn="ABM8-272-T3" land={lands["ABM8-272-T3"]} x={-9.0} y={7.5}
      nets={{ 1: "OSC_IN", 2: "GND", 3: "OSC_OUT", 4: "GND" }} />
    <R name="R_XOUT" value="1k" a="OSC_DRIVE" b="OSC_OUT" x={-7.15} y={5.4} footprint="0402" />
    <C name="C_XIN" value="15pF" a="OSC_IN" b="GND" x={-11.4} y={6.45} rotation={90} footprint="0402" />
    <C name="C_XOUT" value="15pF" a="OSC_OUT" b="GND" x={-6.3} y={8.15} footprint="0402" />
    <R name="R_RUN" value="10k" a="V3V3" b="MCU_RUN" x={-14.3} y={5.6} />
    <R name="R_BOOT" value="1k" a="QSPI_SS" b="BOOT_SEL" x={-4.5} y={-5.45} footprint="0402" />
    <C name="C_VIO1" value="100nF" a="V3V3" b="GND" x={-14.35} y={-2.0} footprint="0402" />
    <C name="C_VIO2" value="100nF" a="V3V3" b="GND" x={-14.9} y={0.9} footprint="0402" />
    <C name="C_VIO3" value="100nF" a="V3V3" b="GND" x={-11.8} y={4.25} footprint="0402" />
    <C name="C_VIO4" value="100nF" a="V3V3" b="GND" x={-5.15} y={4.0} footprint="0402" />
    <C name="C_VIO5" value="100nF" a="V3V3" b="GND" x={-4.15} y={0.05} footprint="0402" />
    <C name="C_VIO6" value="100nF" a="V3V3" b="GND" x={-4.1} y={-3.0} footprint="0402" />
    <C name="C_VQSPI" value="100nF" a="V3V3" b="GND" x={-6.9} y={-7.3} footprint="0402" />
    <C name="C_VUSB" value="100nF" a="V3V3" b="GND" x={-7.9} y={-5.65} footprint="0402" />
    <C name="C_ADC" value="100nF" a="V3V3" b="GND" x={-16.6} y={-2.7} footprint="0402" />
    <C name="C_DV1" value="100nF" a="VCORE_1V1" b="GND" x={-14.6} y={2.45} footprint="0402" />
    <C name="C_DV2" value="100nF" a="VCORE_1V1" b="GND" x={-8.8} y={4.0} footprint="0402" />
    <C name="C_DV3" value="100nF" a="VCORE_1V1" b="GND" x={-4.35} y={1.95} footprint="0402" />
  </>
}

export function CameraController() {
  return <>
    <Part name="U_MCU" mpn="CH32V317WCU6" x={-13.6} y={0} rotation={180} land={cameraLand} footprint={cameraFootprint}
      nets={{
        1: "V3V3", 5: "OSC_IN", 6: "OSC_OUT", 7: "MCU_RST", 8: cameraGpio.PC0, 9: cameraGpio.PC1,
        12: "GND", 13: "V3V3", 14: cameraGpio.PA0, 15: cameraGpio.PA1, 16: cameraGpio.PA2, 17: cameraGpio.PA3,
        18: "V3V3", 19: cameraGpio.PA4, 20: cameraGpio.PA5, 21: cameraGpio.PA6, 22: cameraGpio.PA7,
        27: "BOOT1", 30: "VDDK", 35: "V3V3", 36: "V3V3", 41: cameraGpio.PB11, 42: cameraGpio.PB10,
        43: cameraGpio.PA8, 44: cameraGpio.PA9, 45: cameraGpio.PA10, 49: "GND", 50: "V3V3", 51: "V3V3",
        61: "USB_DM", 62: "USB_DP", 63: "BOOT_SEL", 64: cameraGpio.PB8, 67: "V3V3", 68: "V3V3", 69: "GND",
      }}
      pinLabelsByPad={{
        1: ["VBAT"], 5: ["OSC_IN"], 6: ["OSC_OUT"], 7: ["NRST"], 8: ["PC0"], 9: ["PC1"],
        12: ["VSSA"], 13: ["VDDA"], 14: ["PA0"], 15: ["PA1"], 16: ["PA2"], 17: ["PA3"], 18: ["VIO4"],
        19: ["PA4"], 20: ["PA5"], 21: ["PA6"], 22: ["PA7"], 27: ["BOOT1"], 30: ["VDDK"], 35: ["VDD_ETH"],
        36: ["VIO1"], 41: ["PB11"], 42: ["PB10"], 43: ["PA8_T1CH1"], 44: ["PA9"], 45: ["PA10"],
        49: ["VSS2"], 50: ["VDD2"], 51: ["VIO2"], 61: ["USBHS_DM"], 62: ["USBHS_DP"],
        63: ["BOOT0"], 64: ["PB8_T4CH3"], 67: ["VIO3"], 68: ["VDD3"], 69: ["GND_EP"],
      }} />
    <Part name="Y_MCU" mpn="X32258MOB4SI" land={lands.X32258MOB4SI} x={-6.45} y={-1.35}
      nets={{ 1: "OSC_IN", 2: "GND", 3: "OSC_OUT", 4: "GND" }} />
    <C name="C_XIN" value="18pF" a="OSC_IN" b="GND" x={-7.5} y={-4.0} footprint="0402" />
    <C name="C_XOUT" value="18pF" a="OSC_OUT" b="GND" x={-3.55} y={-1.25} rotation={90} footprint="0402" />
    <R name="R_BOOT0" value="10k" a="BOOT_SEL" b="GND" x={-8.0} y={-6.65} footprint="0603" />
    <R name="R_BOOT1" value="10k" a="BOOT1" b="GND" x={-13.5} y={5.5} footprint="0603" />
    <R name="R_RST" value="10k" a="V3V3" b="MCU_RST" x={-3.9} y={2.4} />
    <C name="C_RST" value="100nF" a="MCU_RST" b="GND" x={-1.4} y={2.6} footprint="0402" />
    <C name="C_KERN" value="1uF" a="VDDK" b="GND" x={-16.2} y={5.85} rotation={90} />
    <C name="C_VBAT" value="100nF" a="V3V3" b="GND" x={-9.05} y={-5.05} footprint="0402" />
    <C name="C_VDDA" value="100nF" a="V3V3" b="GND" x={-7.1} y={2.7} footprint="0402" />
    <C name="C_VIO4" value="100nF" a="V3V3" b="GND" x={-8.25} y={4.0} footprint="0402" />
    <C name="C_VPHY" value="1uF" a="V3V3" b="GND" x={-18.9} y={3.7} rotation={90} />
    <C name="C_VIO1" value="100nF" a="V3V3" b="GND" x={-19.45} y={1.7} footprint="0402" />
    <C name="C_VDD2" value="100nF" a="V3V3" b="GND" x={-19.1} y={-2.0} footprint="0402" />
    <C name="C_VIO2" value="100nF" a="V3V3" b="GND" x={-19.55} y={-3.55} footprint="0402" />
    <C name="C_VIO3" value="100nF" a="V3V3" b="GND" x={-11.5} y={-5.9} footprint="0402" />
    <C name="C_VDD3" value="100nF" a="V3V3" b="GND" x={-10.55} y={-7.7} footprint="0402" />
  </>
}
