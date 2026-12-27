import type { ChipProps } from "@tscircuit/props"

// SOT-23-5 pinout from the TI TLV702 datasheet: 1 IN, 2 GND, 3 EN, 4 NC, 5 OUT.
// Land pattern and pin 1 side from the JLCPCB part page.
const pinLabels = {
  pin1: ["IN"],
  pin2: ["GND"],
  pin3: ["EN"],
  pin4: ["NC"],
  pin5: ["OUT"]
} as const

const pinAttributes = {
  pin1: {requiresPower: true},
  pin2: {requiresGround: true},
  pin5: {providesPower: true, providesVoltage: 4.5}
} as const

export const TLV70245DBVR = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      pinAttributes={pinAttributes}
      supplierPartNumbers={{ jlcpcb: ["C66350"] }}
      manufacturerPartNumber="TLV70245DBVR"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX={-0.95} pcbY={-1.15} width={0.49} height={1.16} shape="rect" />
        <smtpad portHints={["pin2"]} pcbX={0} pcbY={-1.15} width={0.49} height={1.16} shape="rect" />
        <smtpad portHints={["pin3"]} pcbX={0.95} pcbY={-1.15} width={0.49} height={1.16} shape="rect" />
        <smtpad portHints={["pin4"]} pcbX={0.95} pcbY={1.15} width={0.49} height={1.16} shape="rect" />
        <smtpad portHints={["pin5"]} pcbX={-0.95} pcbY={1.15} width={0.49} height={1.16} shape="rect" />
        <silkscreenpath route={[{x: -1.55, y: -0.6}, {x: -1.55, y: 0.6}]} />
        <silkscreenpath route={[{x: 1.55, y: -0.6}, {x: 1.55, y: 0.6}]} />
        <silkscreencircle pcbX={-1.5} pcbY={-1.2} radius={0.12} isFilled />
        <courtyardrect width={3.3} height={3.6} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C66350.obj?uuid=460193f9bf2d42e58cf3c2f675b07dc6",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C66350.step?uuid=460193f9bf2d42e58cf3c2f675b07dc6",
        pcbRotationOffset: 90,
        modelOriginPosition: { x: 0, y: 0, z: -0.049 },
      }}
      {...props}
    />
  )
}
