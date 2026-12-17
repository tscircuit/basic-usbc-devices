import {StatusLed} from './status-led'
import { buttonModel, toggleModel } from './mechanical/models'
import { CH552E } from './imports/C967938'
import { JL010 } from './imports/C2681582'
import { K2_1102SP_Q4SC_04 } from './imports/C2930544'
import { A_1MS1T1B1M1QES_5 } from './imports/C496154'
import { boardRules, UsbInput, R, C, Wiring, Mounts } from './common'
export function DigitalBoard({kind='limit',pcbX=0,pcbY=0,pcbRotation=0}:{kind?:'limit'|'button'|'toggle',pcbX?:number,pcbY?:number,pcbRotation?:number}){
 return <board {...boardRules} name={kind} pcbX={pcbX} pcbY={pcbY} pcbRotation={pcbRotation}>
 <schematicsheet name={kind+'_sheet'} displayName={kind==='limit'?'USB-C limit switch':kind==='toggle'?'USB-C toggle':'USB-C button'} sheetSize="A4"><UsbInput dial/><Mounts/>
 <CH552E name="U1" pcbX={0.5} pcbY={-0.8} pcbRotation={180} noConnect={["pin3","pin4","pin5"]}/>
 <C name="C2" value="100nF" x={3.8} y={-4.5} a="net.VBUS"/>
 <C name="C3" value="100nF" x={3.8} y={-2.5} a="net.V33"/>
 <R name="R3" value="10k" x={4.5} y={1} a="net.VBUS" b="net.SENSE"/>
 <R name="R4" value="220" x={0} y={3.3} a="net.SENSE" b="net.CONTACT"/>
 <C name="C4" value="100nF" x={-4} y={1.4} a="net.SENSE"/>
 <R name="R5" value="10k" x={-8} y={-2.6} a="net.VBUS" b="net.BOOT"/>
 <testpoint name="TP1" doNotPlace footprintVariant="pad" padDiameter={1} pcbX={-8} pcbY={-0.6} connections={{pin1:'net.BOOT'}}/>
 <testpoint name="TP2" doNotPlace footprintVariant="pad" padDiameter={1} pcbX={-6} pcbY={-0.6} connections={{pin1:'net.DP'}}/>
 {kind==='limit'? <JL010 name="SW1" pcbX={-0.3} pcbY={7.3} noConnect={["pin2"]}/>:
 kind==='toggle'?<A_1MS1T1B1M1QES_5 cadModel={toggleModel} name="SW1" pcbX={0} pcbY={8} pcbRotation={90} noConnect={["pin1"]}/>:<K2_1102SP_Q4SC_04 cadModel={buttonModel} name="SW1" pcbX={0} pcbY={8} internallyConnectedPins={[["pin1","pin3"],["pin2","pin4"]]}/>}
 <Wiring nets={{GND:['.U1 > .pin8',kind==='toggle'?'.SW1 > .pin2':'.SW1 > .pin1',...(kind==='button'?['.SW1 > .pin3']:[])],V33:['.U1 > .pin10'],VBUS:['.U1 > .pin9'],DP:['.U1 > .pin6'],DM:['.U1 > .pin7'],SENSE:['.U1 > .pin1'],CONTACT:[kind==='button'?'.SW1 > .pin2':'.SW1 > .pin3',...(kind==='button'?['.SW1 > .pin4']:[])]}}/>
 <silkscreentext text={kind==='limit'?'USB LIMIT / NC':kind==='toggle'?'USB TOGGLE':'BUTTON / 12mm'} pcbX={0} pcbY={13.5} fontSize={0.8}/>
 <silkscreentext text="CH552E" pcbX={0} pcbY={12.4} fontSize={0.6}/>
 <StatusLed rx={kind==='limit'?-10.8:-11} ry={kind==='limit'?-6.4:-6.2} sink=".U1 > .pin2"/></schematicsheet></board>
}
export default ()=> <DigitalBoard kind="limit"/>
