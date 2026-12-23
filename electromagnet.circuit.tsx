import { SS14 } from './imports/C2480'
import { electromagnetModel } from './mechanical/electromagnet-model'
import { boardRules } from './common'
import { UsbCoilController, CoilDriver, CoilWiring } from './coil-controller'
import type { TraceProps } from '@tscircuit/props'
import paths from './electromagnet-routes.json'

// Each net declares its first pin and all copper, including branches.
// Route waypoints are in millimetres relative to J1.
const anchors: Record<string, string> = {
  DM:'J1.7', DP:'J1.8', CC1:'J1.6', CC2:'J1.12', V33:'U1.10',
  MAGNET_EN:'U1.1', GATE:'MOSFET1.1', COIL_LOW:'EM1.2', STATUS_SINK:'U1.2',
  BOOT:'R4.2', STATUS_ANODE:'LED_STATUS.1', VBUS:'J1.15', GND:'J1.1',
}
const routed = paths as Record<string, {width:number, routes:TraceProps['pcbPaths']}>
function MagnetCopper() {
  return <>{Object.entries(anchors).map(([net, pin]) =>
    <trace key={net} from={'.'+pin.replace('.', ' > .pin')} to={'net.'+net}
      width={routed[net]?.width} pcbPaths={routed[net]?.routes} pcbPathRelativeTo=".J1 > .pin1" />
  )}</>
}

// The KK-P20/15 bolts to the top face. Its two flying leads solder directly
// into the board after assembly. Keep the steel base clear of exposed copper.
function Electromagnet() {
  return <>
    <chip name="EM1" manufacturerPartNumber="KK-P20/15" cadModel={electromagnetModel}
      schX={10} schY={5} pcbX={0} pcbY={-5.39}
      pinLabels={{pin1:['PLUS'], pin2:['MINUS']}}
      pinAttributes={{pin1:{requiresPower:true},pin2:{requiresGround:true}}}
      footprint={<footprint>
        <courtyardoutline outline={[{x:-4,y:-1.5},{x:4,y:-1.5},{x:4,y:1.5},{x:-4,y:1.5}]} />
        <platedhole shape="circle" pcbX={-2.5} holeDiameter={1.2} outerDiameter={2.6} portHints={['pin1']} />
        <platedhole shape="circle" pcbX={2.5} holeDiameter={1.2} outerDiameter={2.6} portHints={['pin2']} />
      </footprint>} />
    <hole name="H_MAGNET" diameter={4.5} pcbX={0} pcbY={6.35} />
    <keepout shape="circle" radius={10.2} pcbX={0} pcbY={6.35} layers={['top','bottom']} />
    <silkscreencircle radius={10.2} pcbX={0} pcbY={6.35} strokeWidth={0.16} />
    <silkscreentext text="KK-P20/15" pcbY={11.35} fontSize={1.5} />
    <silkscreentext text="M4" pcbY={1.8} fontSize={1.2} />
    <silkscreentext text="+" pcbX={-0.57} pcbY={-5.39} fontSize={1.05} />
    <silkscreentext text="-" pcbX={0.57} pcbY={-5.39} fontSize={1.05} />
    <silkscreentext text="MAGNET" layer="bottom" pcbX={-7.4} pcbY={-4.75} fontSize={1.1} />
    <silkscreentext text="5V" layer="bottom" pcbX={-7.4} pcbY={-6.3} fontSize={1.1} />
    <schematictext text="KK-P20/15   /   5 V, 12.5 ohm min" schX={10} schY={9} fontSize={0.4} />
    <schematictext text="EM1   /   KAKCOM, hand solder" schX={8.7} schY={2} fontSize={0.32} />
  </>
}

export function ElectromagnetBoard() {
  return <board {...boardRules} name="electromagnet" width={23} height={40} routeRemaining={false}
    schLayout={{layoutMode:'none'}} schMaxTraceDistance={0.5} schStyle={{defaultPassiveSize:'xs'}}
    pcbSx={{
      '& footprint silkscreentext':{visibility:'hidden'},
      '& capacitor silkscreentext':{visibility:'hidden'},
      '& resistor silkscreentext':{visibility:'hidden'},
      '& testpoint silkscreentext':{visibility:'hidden'},
    }}>
    <schematicsheet name="electromagnet_sheet" displayName="USB-C electromagnet / 5 V" sheetSize="A4">
      <UsbCoilController />
      <Electromagnet />
      <CoilDriver>
        <SS14 name="D2" pcbX={-7.45} pcbY={-4.85} schX={12.45} schY={-3.5}
          connections={{cathode:'net.VBUS', anode:'net.COIL_LOW'}} />
      </CoilDriver>
      <MagnetCopper />
      <CoilWiring positive=".EM1 > .pin1" />
    </schematicsheet>
  </board>
}
export default ElectromagnetBoard
