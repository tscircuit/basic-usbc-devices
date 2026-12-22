import { C, Mounts, R, Wiring } from './common'
import { TYPE_C_31_M_12 } from './imports/C165948'
import { USBLC6_2SC6 } from './imports/C2687116'
import { AO3400A } from './imports/C20917'
import { CH552E } from './imports/C967938'
import { StatusLed } from './status-led'

// Keep the USB ground plane on the controller side of the coil/contact footprint.
const groundOutline = (dy: number) => [
  { x: -11.4, y: -14.4 }, { x: 11.4, y: -14.4 },
  { x: 11.4, y: -1.6 }, { x: -11.4, y: -1.6 },
].map(({x, y}) => ({x, y: y + dy}))

function BootPad() {
  return <footprint>
    <smtpad shape="circle" radius={0.425} portHints={['pin1']} noSolderPaste />
  </footprint>
}

// The bottom 15 mm have identical USB, programming and LED geometry on both boards.
export function UsbCoilController({height, current}: {height: number, current: number}) {
  const dy = (30 - height) / 2
  return <>
    <copperpour name="GROUND" layer="bottom" connectsTo="net.GND" clearance={0.2} boardEdgeMargin={0.6} outline={groundOutline(dy)} />
    <net name="VBUS" /><net name="GND" />
    <schematictext text={`USB-C   /   5 V, ${current} mA`} schX={-10} schY={9} fontSize={0.4} />
    <TYPE_C_31_M_12 name="J1" pcbX={0} pcbY={dy - 9.2} schX={-12} schY={5}
      noConnect={['pin5','pin11']}
      pinAttributes={{pin13:{requiresGround:true},pin14:{requiresGround:true},
        pin15:{providesPower:true,providesVoltage:5},pin16:{providesPower:true,providesVoltage:5}}} />
    <USBLC6_2SC6 name="D1" pcbX={-0.5} pcbY={dy - 3.85} schX={-6.7} schY={5}
      internallyConnectedPins={[['pin1','pin6'],['pin3','pin4']]} />
    <R name="R1" value="5.1k" x={-8} y={dy - 7} rotation={180} schX={-12} schY={0.8} a="net.CC1" b="net.GND" />
    <R name="R2" value="5.1k" x={8.6} y={dy - 8.6} schX={-8} schY={0.8} a="net.CC2" b="net.GND" />
    <C name="C1" value="1uF" x={-8} y={dy - 5} rotation={180} schX={-12} schY={-2} a="net.VBUS" />
    <schematictext text="CH552E   /   USB CDC" schX={0} schY={9} fontSize={0.4} />
    <Mounts height={height} />
    <CH552E name="U1" schX={0} schY={5} pcbX={6.85} pcbY={dy - 4.12} pcbRotation={90} noConnect={['pin3','pin4','pin5']} />
    <C name="C2" value="100nF" x={8.5} y={dy - 6.85} schX={-2} schY={0.8} a="net.VBUS" />
    <C name="C3" value="100nF" x={6.1} y={dy - 7.65} rotation={270} schX={3.8} schY={0.8} a="net.V33" />
    <C name="C4" value="4.7uF" x={-4.1} y={dy - 2.95} rotation={180} schX={-8} schY={-2} a="net.VBUS" />
    <R name="R4" value="10k" x={-4.1} y={dy - 5} schX={-2.7} schY={-5.8} a="net.VBUS" b="net.BOOT" />
    <testpoint name="TP1" doNotPlace footprint={<BootPad />} footprintVariant="pad" padDiameter={0.85}
      pcbX={3.1} pcbY={dy - 2.15} schX={0.2} schY={-5.8} connections={{pin1:'net.BOOT'}} />
    <testpoint name="TP2" doNotPlace footprint={<BootPad />} footprintVariant="pad" padDiameter={0.85}
      pcbX={1.9} pcbY={dy - 2.15} schX={2.7} schY={-6.8} />
    <silkscreentext text="BOOT" pcbX={2.5} pcbY={dy - 0.8} layer="bottom" fontSize={1} />
    <schematictext text="Bridge TP1 to TP2 at power-up" schX={-1.65} schY={-3.4} fontSize={0.3} />
    <schematictext text="Host status LED" schX={-10} schY={-4.5} fontSize={0.35} />
    <StatusLed y={dy - 9} ry={dy - 6.2} schX={-9} schY={-7.7} sink="net.STATUS_SINK" />
  </>
}

export function CoilDriver({dy, enable, children}: {
  dy: number, enable: string, children: React.ReactNode
}) {
  return <>
    <schematictext text="5 V coil driver" schX={7.2} schY={-1.1} fontSize={0.35} />
    <AO3400A labelX={-0.68} name="MOSFET1" pcbX={9.25} pcbY={dy + 0.95} schX={9.4} schY={-6.2}
      pinAttributes={{pin1:{isPassive:true},pin2:{isPassive:true,requiresGround:true},pin3:{isPassive:true}}} />
    {children}
    <R name="R3" value="2k" x={9.8} y={dy - 1.55} schX={6.2} schY={-8} rotation={180} a="net.GATE" b="net.GND" />
    <R name="R5" value="220" x={10.95} y={dy - 5.1} rotation={90} schX={6.2} schY={-5} a={`net.${enable}`} b="net.GATE" />
  </>
}

export function CoilWiring({positive}: {positive: string}) {
  return <Wiring nets={{
    DM:['.J1 > .pin9','.D1 > .pin1','.D1 > .pin6','.U1 > .pin7'],
    DP:['.J1 > .pin10','.D1 > .pin3','.D1 > .pin4','.U1 > .pin6','.TP2 > .pin1'],
    VBUS:['.J1 > .pin16','.D1 > .pin5','.U1 > .pin9',positive],
    GND:['.J1 > .pin2','.J1 > .pin3','.J1 > .pin4','.J1 > .pin13','.J1 > .pin14','.D1 > .pin2','.U1 > .pin8','.MOSFET1 > .pin2'],
    COIL_LOW:['.MOSFET1 > .pin3'],
  }} />
}
