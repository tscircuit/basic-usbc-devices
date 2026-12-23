import { electromagnetModel } from './mechanical/electromagnet-model'
import { boardRules } from './common'
import { UsbCoilController, CoilDriver, CoilWiring } from './coil-controller'
import { ControllerCopper } from './relay-copper'
import { SS14 } from './imports/C2480'

// The KK-P20/15 bolts to the top face. Its two flying leads solder directly
// into the board after assembly. Keep the steel base clear of exposed copper.
function Electromagnet() {
  return <>
    <chip name="EM1" manufacturerPartNumber="KK-P20/15" cadModel={electromagnetModel}
      schX={10} schY={5} pcbX={0} pcbY={-4.5}
      pinLabels={{pin1:['PLUS'], pin2:['MINUS']}}
      pinAttributes={{pin1:{requiresPower:true},pin2:{requiresGround:true}}}
      footprint={<footprint>
        <courtyardoutline outline={[{x:-4,y:-1.5},{x:4,y:-1.5},{x:4,y:1.5},{x:-4,y:1.5}]} />
        <platedhole shape="circle" pcbX={-2.5} holeDiameter={1.2} outerDiameter={2.6} portHints={['pin1']} />
        <platedhole shape="circle" pcbX={2.5} holeDiameter={1.2} outerDiameter={2.6} portHints={['pin2']} />
      </footprint>} />
    <hole name="H_MAGNET" diameter={4.5} pcbX={0} pcbY={9.5} />
    <keepout shape="circle" radius={10.2} pcbX={0} pcbY={9.5} layers={['top','bottom']} />
    <silkscreencircle radius={10.2} pcbX={0} pcbY={9.5} strokeWidth={0.16} />
    <silkscreentext text="KK-P20/15" pcbY={14.5} fontSize={1.5} />
    <silkscreentext text="M4" pcbY={5} fontSize={1.2} />
    <silkscreentext text="+" pcbX={-2.5} pcbY={-2.2} fontSize={1.5} />
    <silkscreentext text="-" pcbX={2.5} pcbY={-2.2} fontSize={1.5} />
    <silkscreentext text="MAGNET" pcbX={-8} pcbY={-7} fontSize={1.2} />
    <silkscreentext text="5V" pcbX={-2.5} pcbY={-6.9} fontSize={1.1} />
    <schematictext text="KK-P20/15   /   5 V, 12.5 ohm min" schX={10} schY={9} fontSize={0.4} />
    <schematictext text="EM1   /   KAKCOM, hand solder" schX={8.7} schY={2} fontSize={0.32} />
  </>
}

export function ElectromagnetBoard() {
  return <board {...boardRules} name="electromagnet" height={44} routeRemaining={false}
    schLayout={{layoutMode:'none'}} schMaxTraceDistance={0.5} schStyle={{defaultPassiveSize:'xs'}}
    pcbSx={{
      '& footprint silkscreentext':{visibility:'hidden'},
      '& capacitor silkscreentext':{visibility:'hidden'},
      '& resistor silkscreentext':{visibility:'hidden'},
      '& testpoint silkscreentext':{visibility:'hidden'},
    }}>
    <schematicsheet name="electromagnet_sheet" displayName="USB-C electromagnet / 5 V" sheetSize="A4">
      <UsbCoilController height={44} current={500} />
      <Electromagnet />
      <CoilDriver dy={-7} enable="MAGNET_EN">
        <SS14 name="D2" pcbX={8} pcbY={-1.7} schX={12.45} schY={-3.5}
          connections={{cathode:'net.VBUS', anode:'net.COIL_LOW'}} />
      </CoilDriver>
      <ControllerCopper magnet />
      <CoilWiring positive=".EM1 > .pin1" />
    </schematicsheet>
  </board>
}
export default ElectromagnetBoard
