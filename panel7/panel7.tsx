import { CH341T } from '../imports/C23971'
import { XC6206P332MR_G } from '../imports/C5446'
import { X322512MSB4SI } from '../imports/C9002'
import { TCA9536DGKR } from '../imports/C3194610'
import {boardRules,UsbInput,R,C,Wiring,Mounts} from '../common'
import pads from './pads.json'
// Coordinates relative to the bridge. The USB edge is always at -15 mm.
export const parts:Record<string,[string,string,number,string,string,number]>={
 weather:['BME280','LGA-8-2.5X2.5',30,'GND V3V3 SDA SCL GND V3V3 GND V3V3','76',10],
 light:['VEML7700','VEML',30,'SCL V3V3 GND SDA','10',10],
 motion:['BMI270','BMI270',30,'GND - - - V3V3 GND GND V3V3 - - - V3V3 SCL SDA','68',10],
 field:['TMAG5273A1','SOT23-6_DBV_TEX',30,'SCL GND GND V3V3 - SDA','35',10],
 gesture:['APDS-9960','APDS-9960',30,'SDA - IR IR V3V3 GND SCL V3V3','39',10],
 touch:['AT42QT1010-MA','UDFN/USON_8_PAD',44,'SNS - - GND OUT GND V3V3 SNSK -','41',12],
 weight:['NAU7802','SO16',44,'AVDD AM AP GND GND CAP GND GND GND - - - SCL SDA V3V3 AVDD','2A',15],
 power:['INA260','PW16',44,'IN IN IN GND GND GND - SDA SCL V3V3 GND LOAD - LOAD LOAD LOAD','40',15],
 co2:['SCD41','SCD4X',44,'- - - - - GND V3V3 - SCL SDA - - - - - - - - V3V3 GND GND','62',17],
 thermal:['MLX90640','IR4',44,'SDA V3V3 GND SCL','33',17]
}
const footprints:Record<string,number[][]>={
 ...pads,
 VEML:[1,2,3,4].map(i=>[i,(i-2.5)*1.27,0,.7,1.6]),
 PW16:Array.from({length:16},(_,i)=>[i+1,i<8?-2.8625:2.8625,(i<8?3.5-i:i-11.5)*.65,1.475,.4]),
 IR4:[ [1,-1.117,2.698,.85],[2,-1.117,-2.698,.85],[3,1.117,-2.698,1],[4,1.117,2.698,.85] ],
 LDO:[[1,-1.3,.95,1.1,.6],[2,-1.3,0,1.1,.6],[3,-1.3,-.95,1.1,.6],[4,1.3,-.95,1.1,.6],[5,1.3,.95,1.1,.6]],
 PAD:[[1,0,0,10,10]]
}
footprints['UDFN/USON_8_PAD'].push([9,0,0,1.3,.8])
export function Module({id}:{id:string}){
 const [mpn,fp,h,signals,address,sy]=parts[id]
 const dy=(30-h)/2
 const tall=h>30
 function chip(name:string,part:string,land:string,x:number,y:number,assignment:string){
 const nets=assignment.split(' ')
 const geo=land==='HDR'?nets.map((_,i)=>[i+1,(i-(nets.length-1)/2)*2.54,0,1.1]):footprints[land]
 if(geo.length!==nets.length)throw Error(part)
 const labels=Object.fromEntries(nets.map((n,i)=>['pin'+(i+1),[(n==='-'?'NC':n)+'_'+(i+1)]]))
 const attributes=Object.fromEntries(nets.map((n,i)=>['pin'+(i+1), n==='GND'?{requiresGround:true}:n==='V3V3'?(land==='LDO'?{providesPower:true,providesVoltage:3.3}:{requiresPower:true}):n==='VBUS'?{requiresPower:true}:{}]))
 const cw=Math.max(...geo.map(([,a,,w,l])=>Math.abs(a)+(l?w:2)/2),land==='IR4'?5.1:land==='SCD4X'?5.1:land==='VEML'?3.5:0)+.15
 const ch=Math.max(...geo.map(([,,b,,l])=>Math.abs(b)+(l||2)/2),land==='IR4'?5.1:land==='SCD4X'?5.1:land==='VEML'?2:0)+.15
 return <chip pinAttributes={attributes} name={name} manufacturerPartNumber={part} pcbX={x} pcbY={dy+y} pinLabels={labels}
 connections={Object.fromEntries(nets.flatMap((n,i)=>n==='-'?[]:[['pin'+(i+1),'net.'+n]]))}
 noConnect={nets.flatMap((n,i)=>n==='-'?['pin'+(i+1)]:[])}
 footprint={<footprint><courtyardoutline outline={[{x:-cw,y:-ch},{x:cw,y:-ch},{x:cw,y:ch},{x:-cw,y:ch}]}/>{geo.map(([k,a,b,w,l])=>l?
 <smtpad portHints={['pin'+k]} pcbX={a} pcbY={b} shape="rect" width={w} height={l} coveredWithSolderMask={land==='PAD'} noSolderPaste={land==='PAD'||(land==='UDFN/USON_8_PAD'&&k===9)}/>:
 <platedhole portHints={['pin'+k]} shape="circle" pcbX={a} pcbY={b} holeDiameter={w} outerDiameter={land==='HDR'?2:1.65}/>)}</footprint>}/>
 }
 const cap=(name:string,x:number,y:number,v='100nF',a='V3V3',b='GND')=><capacitor name={name} footprint="0603" capacitance={v} pcbX={x} pcbY={dy+y} connections={{pin1:'net.'+a,pin2:'net.'+b}}/>
 const res=(name:string,x:number,y:number,v:string,a:string,b:string)=><resistor name={name} footprint="0603" resistance={v} pcbX={x} pcbY={dy+y} connections={{pin1:'net.'+a,pin2:'net.'+b}}/>
 return <board {...boardRules} name={id} height={h} minTraceWidth={0.15} minTraceToPadEdgeClearance={0.12} minPadEdgeToPadEdgeClearance={0.12}>
 <schematicsheet name={id+'_sheet'} displayName={'USB-C '+mpn} sheetSize="A4">
 <UsbInput compactDistance offset={dy}/><Mounts height={h}/><net name="V3V3"/>
 <CH341T name="U1" pcbX={0} pcbY={dy}/>
 {['co2','gesture'].includes(id)?chip('U2','AP2112K-3.3','LDO',-8.5,0,'VBUS GND VBUS - V3V3'):<XC6206P332MR_G name="U2" pcbX={-8.5} pcbY={dy} connections={{pin1:'net.GND',pin2:'net.V3V3',pin3:'net.VBUS'}}/>}
 <X322512MSB4SI name="Y1" loadCapacitance="20pF" pcbX={7} pcbY={dy} pcbRotation={90}/>
 <C name="C2" value="1uF" x={-8} y={dy+3} a="net.VBUS"/>
 <C name="C3" value="1uF" x={-8} y={dy+5.5} a="net.V3V3"/>
 <C name="C4" value="100nF" x={-3} y={dy+6} a="net.V3V3"/>
 <C name="C5" value="100nF" x={1} y={dy+6.5} a="net.V3V3"/>
 <C name="C6" value="33pF" x={5.5} y={dy+3} a="net.XI"/>
 <C name="C7" value="33pF" x={9.8} y={dy-2.8} a="net.XO"/>
 <R name="R3" value="2k" x={-8} y={dy+8} a="net.MODE" b="net.GND"/>
 <R name="R4" value="2k" x={4.5} y={dy+6} a="net.V3V3" b="net.SDA"/>
 <R name="R5" value="2k" x={8} y={dy+6} a="net.V3V3" b="net.SCL"/>
 <Wiring nets={{MODE:['.U1 > .pin1'],GND:['.U1 > .pin11','.U1 > .pin12','.Y1 > .pin2','.Y1 > .pin4'],
 V3V3:['.U1 > .pin6','.U1 > .pin13','.U1 > .pin20'],DP:['.U1 > .pin7'],DM:['.U1 > .pin8'],XI:['.U1 > .pin9','.Y1 > .pin3'],XO:['.U1 > .pin10','.Y1 > .pin1'],
 SDA:['.U1 > .pin15'],SCL:['.U1 > .pin16']}}/>
 <trace name="CRYSTAL_0" from=".U1 > .pin9" to=".Y1 > .pin3" pcbPathRelativeTo=".U1 > .pin9" pcbPath={[{x:2.275078,y:-1.7},{x:4.5,y:-1.7},{x:4.5,y:1.1}]}/>
 <trace name="CRYSTAL_1" from=".U1 > .pin10" to=".Y1 > .pin1" pcbPathRelativeTo=".U1 > .pin10" pcbPath={[{x:4.2,y:-3.482086},{x:7.85,y:-3.482086}]}/>
 <trace name="CRYSTAL_2" from=".C6 > .pin1" to=".Y1 > .pin3" pcbPathRelativeTo=".C6 > .pin1" pcbPath={[{x:-0.825,y:-1.9}]}/>
 <trace name="CRYSTAL_3" from=".C7 > .pin1" to=".Y1 > .pin1" pcbPathRelativeTo=".C7 > .pin1" pcbPath={[{x:-1.95,y:0}]}/>
 {chip('U3',mpn,fp,0,sy,signals)}
 {!tall&&<>{cap('C8',id==='light'?-5.4:-4.5,10,id==='gesture'?'1uF':'100nF')}{cap('C9',id==='light'?5.4:4.5,10,id==='gesture'?'4.7uF':'100nF')}</>}
 {id==='co2'&&<>{cap('C8',-7,14)}{cap('C9',-7,16,'4.7uF')}</>}
 {id==='thermal'&&cap('C8',-2,11)}
 {id==='touch'&&<>
 <TCA9536DGKR name="U4" pcbX={-7} pcbY={dy+14} noConnect={['pin2','pin3','pin5']} connections={{pin1:'net.OUT',pin4:'net.GND',pin8:'net.V3V3',pin6:'net.SCL',pin7:'net.SDA'}}/>
 {cap('C8',0,9,'10nF','SNS','SNSK')}{cap('C9',-7,10)}{cap('C10',3.5,13)}
 {res('R6',0,15,'10k','SNS','TOUCH')}{chip('E1','Touch electrode','PAD',0,21.5,'TOUCH')}
 </>}
 {id==='power'&&<>{cap('C8',6,14)}{chip('J2','Wire pads','HDR',0,23,'IN LOAD GND')}<silkscreentext text="IN OUT GND" pcbY={dy+25.3} fontSize={.72}/></>}
 {id==='weight'&&<>
 {cap('C8',-3,10,'100nF','AM','AP')}{cap('C9',-7.5,16,'1uF','AVDD')}{cap('C10',2,10,'100nF','CAP')}{cap('C11',-3,19.6)}
 {cap('C12',-7.5,18,'100nF','AVDD')}
 {res('R6',-7.5,12,'47','AM','MINUS')}{res('R7',-7.5,14,'47','AP','PLUS')}
 {chip('J2','Wire pads','HDR',0,23,'AVDD GND MINUS PLUS')}<silkscreentext text="E+ E- A- A+" pcbY={dy+25.3} fontSize={.75}/>
 </>}
 <silkscreentext text={'P7 '+id.toUpperCase()} pcbY={h/2-1.4} fontSize={.83}/>
 </schematicsheet></board>
}
