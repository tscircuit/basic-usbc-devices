import { boardRules, C, Mounts, R, Wiring } from './common'
import { TYPE_C_31_M_12 } from './imports/C165948'
import { USBLC6_2SC6 } from './imports/C2687116'
import { AO3400A } from './imports/C20917'
import { A_1N4148WS } from './imports/C2128'
import { HFD23_005_1ZS } from './imports/C399483'
import { KF350_3_5_3P } from './imports/C474893'
import { CH552E } from './imports/C967938'
import { ControllerCopper } from './relay-copper'
import { StatusLed } from './status-led'

// Keep the USB ground plane on the controller side of the coil/contact footprint.
const groundOutline = [
  { x: -11.4, y: -14.4 }, { x: 11.4, y: -14.4 },
  { x: 11.4, y: -1.6 }, { x: -11.4, y: -1.6 },
]

function BootPad() {
  return <footprint>
    <smtpad shape="circle" radius={0.425} portHints={['pin1']} noSolderPaste />
  </footprint>
}

function RelayContacts() {
  return <>
    <HFD23_005_1ZS name="K1" schX={7.25} schY={6.2} pcbX={0} pcbY={2.55} pinAttributes={{
      pin1:{isPassive:true}, pin2:{requiresPower:true}, pin3:{isPassive:true},
      pin4:{isPassive:true}, pin5:{requiresGround:true}, pin6:{isPassive:true},
    }} />
    <KF350_3_5_3P name="J2" schX={12.7} schY={4.6} pcbX={0} pcbY={11.35} pcbRotation={180} />

    <Wiring nets={{
      CONTACT_NC:['.J2 > .pin3'], CONTACT_NO:['.J2 > .pin1'],
      COMMON:['.J2 > .pin2','.K1 > .pin4'],
    }}/>
    <silkscreentext text="NC" pcbX={-3.5} pcbY={7.15} fontSize={1} />
    <silkscreentext text="COM" pcbX={0} pcbY={7.15} fontSize={1} />
    <silkscreentext text="NO" pcbX={3.5} pcbY={7.15} fontSize={1} />
    <silkscreentext text="NC" layer="bottom" pcbX={-3.5} pcbY={13.6} fontSize={1.25} />
    <silkscreentext text="COM" layer="bottom" pcbX={0} pcbY={13.6} fontSize={1.25} />
    <silkscreentext text="NO" layer="bottom" pcbX={3.5} pcbY={13.6} fontSize={1.25} />
  </>
}

export function RelayBoard() {
  return <board {...boardRules} name="relay" routeRemaining={false} schLayout={{layoutMode:'none'}} schMaxTraceDistance={0.5}
    schStyle={{defaultPassiveSize:'xs'}} pcbSx={{
      '& footprint silkscreentext':{visibility:'hidden'},
      '& capacitor silkscreentext':{visibility:'hidden'},
      '& resistor silkscreentext':{visibility:'hidden'},
      '& testpoint silkscreentext':{visibility:'hidden'},
    }}>
    <schematicsheet name="relay_sheet" displayName="USB-C relay / 24 V DC, 1 A resistive" sheetSize="A4">
      <copperpour name="GROUND" layer="bottom" connectsTo="net.GND" clearance={0.2} boardEdgeMargin={0.6} outline={groundOutline} />
      <net name="VBUS" /><net name="GND" />
      <schematictext text="USB-C   /   5 V, 100 mA" schX={-10} schY={9} fontSize={0.4} />
      <TYPE_C_31_M_12 name="J1" pcbX={0} pcbY={-9.2} schX={-12} schY={5}
        noConnect={['pin5','pin11']}
        pinAttributes={{pin13:{requiresGround:true},pin14:{requiresGround:true},
          pin15:{providesPower:true,providesVoltage:5},pin16:{providesPower:true,providesVoltage:5}}} />
      <USBLC6_2SC6 name="D1" pcbX={-0.5} pcbY={-3.85} schX={-6.7} schY={5}
        internallyConnectedPins={[['pin1','pin6'],['pin3','pin4']]} />
      <R name="R1" value="5.1k" x={-8} y={-7} rotation={180} schX={-12} schY={0.8} a="net.CC1" b="net.GND" />
      <R name="R2" value="5.1k" x={8.6} y={-8.6} schX={-8} schY={0.8} a="net.CC2" b="net.GND" />
      <C name="C1" value="1uF" x={-8} y={-5} rotation={180} schX={-12} schY={-2} a="net.VBUS" />
      <schematictext text="CH552E   /   USB CDC" schX={0} schY={9} fontSize={0.4} />
      <Mounts />
      <CH552E name="U1" schX={0} schY={5} pcbX={6.85} pcbY={-4.12} pcbRotation={90} noConnect={['pin3','pin4','pin5']} />
      <C name="C2" value="100nF" x={8.5} y={-6.85} schX={-2} schY={0.8} a="net.VBUS" />
      <C name="C3" value="100nF" x={6.1} y={-7.65} rotation={270} schX={3.8} schY={0.8} a="net.V33" />
      <C name="C4" value="4.7uF" x={-4.1} y={-2.95} rotation={180} schX={-8} schY={-2} a="net.VBUS" />
      <R name="R4" value="10k" x={-4.1} y={-5} schX={-2.7} schY={-5.8} a="net.VBUS" b="net.BOOT" />
      <testpoint name="TP1" doNotPlace footprint={<BootPad />} footprintVariant="pad" padDiameter={0.85}
        pcbX={3.1} pcbY={-2.15} schX={0.2} schY={-5.8} connections={{pin1:'net.BOOT'}} />
      <testpoint name="TP2" doNotPlace footprint={<BootPad />} footprintVariant="pad" padDiameter={0.85}
        pcbX={1.9} pcbY={-2.15} schX={2.7} schY={-6.8} />
      <silkscreentext text="BOOT" pcbX={2.5} pcbY={-0.8} layer="bottom" fontSize={1} />
      <schematictext text="Bridge TP1 to TP2 at power-up" schX={-1.65} schY={-3.4} fontSize={0.3} />
      <schematictext text="Host status LED" schX={-10} schY={-4.5} fontSize={0.35} />
      <StatusLed schX={-9} schY={-7.7} sink="net.STATUS_SINK" />

      <schematictext text="SPDT   /   24 V DC, 1 A resistive" schX={10} schY={9} fontSize={0.4} />
      <RelayContacts />
      <schematictext text="J2     3 NC     2 COM     1 NO" schX={12.65} schY={2.8} fontSize={0.32} />
      <schematictext text="5 V coil driver" schX={7.2} schY={-1.1} fontSize={0.35} />
      <AO3400A labelX={-0.68} name="MOSFET1" pcbX={9.25} pcbY={0.95} schX={9.4} schY={-6.2}
        pinAttributes={{pin1:{isPassive:true},pin2:{isPassive:true,requiresGround:true},pin3:{isPassive:true}}} />
      <A_1N4148WS name="D2" pcbX={9.25} pcbY={4} schX={12.45} schY={-3.5}
        connections={{cathode:'net.VBUS', anode:'net.COIL_LOW'}} />
      <R name="R3" value="2k" x={9.8} y={-1.55} schX={6.2} schY={-8} rotation={180} a="net.GATE" b="net.GND" />
      <R name="R5" value="220" x={10.95} y={-5.1} rotation={90} schX={6.2} schY={-5} a="net.RELAY_EN" b="net.GATE" />
      <ControllerCopper />
      <Wiring nets={{
        DM:['.J1 > .pin9','.D1 > .pin1','.D1 > .pin6','.U1 > .pin7'],
        DP:['.J1 > .pin10','.D1 > .pin3','.D1 > .pin4','.U1 > .pin6','.TP2 > .pin1'],
        VBUS:['.J1 > .pin16','.D1 > .pin5','.U1 > .pin9','.K1 > .pin2'],
        GND:['.J1 > .pin2','.J1 > .pin3','.J1 > .pin4','.J1 > .pin13','.J1 > .pin14','.D1 > .pin2','.U1 > .pin8','.MOSFET1 > .pin2'],
        COIL_LOW:['.MOSFET1 > .pin3'],
      }} />

      <silkscreentext text="RELAY" pcbX={-9.1} pcbY={7.9} fontSize={1.05} />
      <silkscreentext text="24V DC" pcbX={9.1} pcbY={7.9} fontSize={1.05} />
      <silkscreentext text="1A MAX" pcbX={9.1} pcbY={6.4} fontSize={1.05} />
    </schematicsheet>
  </board>
}
export default RelayBoard
