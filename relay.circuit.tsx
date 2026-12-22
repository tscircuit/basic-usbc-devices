import { boardRules, Wiring } from './common'
import { UsbCoilController, CoilDriver, CoilWiring } from './coil-controller'
import { A_1N4148WS } from './imports/C2128'
import { HFD23_005_1ZS } from './imports/C399483'
import { KF350_3_5_3P } from './imports/C474893'
import { ControllerCopper } from './relay-copper'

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
      <UsbCoilController height={30} current={100} />
      <schematictext text="SPDT   /   24 V DC, 1 A resistive" schX={10} schY={9} fontSize={0.4} />
      <RelayContacts />
      <schematictext text="J2     3 NC     2 COM     1 NO" schX={12.65} schY={2.8} fontSize={0.32} />
      <CoilDriver dy={0} enable="RELAY_EN">
        <A_1N4148WS name="D2" pcbX={9.25} pcbY={4} schX={12.45} schY={-3.5}
          connections={{cathode:'net.VBUS', anode:'net.COIL_LOW'}} />
      </CoilDriver>
      <ControllerCopper />
      <CoilWiring positive=".K1 > .pin2" />

      <silkscreentext text="RELAY" pcbX={-9.1} pcbY={7.9} fontSize={1.05} />
      <silkscreentext text="24V DC" pcbX={9.1} pcbY={7.9} fontSize={1.05} />
      <silkscreentext text="1A MAX" pcbX={9.1} pcbY={6.4} fontSize={1.05} />
    </schematicsheet>
  </board>
}
export default RelayBoard
