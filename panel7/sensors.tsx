import { Fragment } from 'react'
import {cadModel} from './cad'
import { CH341T } from '../imports/C23971'
import { XC6206P332MR_G } from '../imports/C5446'
import { X322512MSB4SI } from '../imports/C9002'
import { TCA9536DGKR } from '../imports/C3194610'
import {boardRules,UsbInput,R,C,Wiring,Mounts} from '../common'
// Coordinates relative to the bridge. The USB edge is always at -15 mm.
export const parts: Record<string, { mpn: string, fp: string, h: number, signals: string, sy: number }> = {
 infrared: { mpn: 'MLX90632', fp: 'FIR6', h: 30, signals: 'SDA V3V3 GND SCL ADDR GND', sy: 10 },
 light: { mpn: 'VEML7700', fp: 'VEML', h: 30, signals: 'SCL V3V3 GND SDA', sy: 10 },
 motion: { mpn: 'BMI270', fp: 'BMI270', h: 30, signals: 'GND - - - V3V3 GND GND V3V3 - - - V3V3 SCL SDA', sy: 10 },
 field: { mpn: 'TMAG5273A1', fp: 'SOT23-6_DBV_TEX', h: 30, signals: 'SCL GND GND V3V3 - SDA', sy: 10 },
 color: { mpn: 'TCS34725', fp: 'FN6', h: 30, signals: 'V3V3 SCL GND - - SDA', sy: 10 },
 pir: { mpn: 'AM312', fp: 'HDR', h: 44, signals: 'V3V3 OUT GND', sy: 21 },
 weight: { mpn: 'NAU7802', fp: 'SO16', h: 44, signals: 'AVDD AM AP GND GND CAP GND GND GND - - - SCL SDA V3V3 AVDD', sy: 15 },
 power: { mpn: 'INA260', fp: 'PW16', h: 44, signals: 'IN IN IN GND GND GND - SDA SCL V3V3 GND LOAD - LOAD LOAD LOAD', sy: 15 },
 angle: { mpn: 'AS5600-ASOM', fp: 'SOIC8', h: 44, signals: 'V3V3 V3V3 - GND - SDA SCL GND', sy: 20 },
 thermocouple: { mpn: 'MAX31856', fp: 'PW14', h: 44, signals: 'GND TCNEG TN TP V3V3 - - V3V3 CS SCK MISO MOSI - GND', sy: 15 }
}

// Pads are numbered counterclockwise. The second half is rotated 180°.
function opposingPads(first: number[][]) {
 const second = first.map(([x, y, w, h]) => [-x, -y, w, h])
 return [...first, ...second].map((pad, i) => [i + 1, ...pad])
}
function tssop(pins: number) {
 const n = pins / 2
 return opposingPads(Array.from({ length: n }, (_, i) =>
   [-2.8625, ((n - 1) / 2 - i) * 0.65, 1.475, 0.4]))
}

const footprints: Record<string, number[][]> = {
 BMI270: opposingPads([
   ...[0.75, 0.25, -0.25, -0.75].map(y => [-1.1625, y, 0.475, 0.25]),
   ...[-0.5, 0, 0.5].map(x => [x, -0.9125, 0.25, 0.475]),
 ]),
 SO16: opposingPads([-4.445, -3.175, -1.905, -0.635, 0.635, 1.905, 3.175, 4.445].map(x => [x, -2.8, 0.6, 1.2])),
 'SOT23-6_DBV_TEX': opposingPads([0.95, 0, -0.95].map(y => [-1.3653, y, 0.9779, 0.5588])),
 PW14: tssop(14),
 PW16: tssop(16),
 VEML:[1,2,3,4].map(i=>[i,(i-2.5)*1.27,0,.7,1.6]),
 FN6:[[1,-.85,.65,1.2,.4],[2,-.95,0,1,.4],[3,-.95,-.65,1,.4],[4,.95,-.65,1,.4],[5,.95,0,1,.4],[6,.95,.65,1,.4]],
 // MLX90632 top view. Pad 6 is the grounded exposed pad.
 FIR6:[[1,-1,-1.5,.3,1],[2,-.5,-1.5,.3,1],[3,0,-1.5,.3,1],
       [4,.5,-1.5,.3,1],[5,1,-1.5,.3,1],[6,0,.25,2.3,2]],
 // C79815 top view. The two supply pins are tied together in 3.3 V mode.
 SOIC8: opposingPads([-1.5, -0.5, 0.5, 1.5].map(i => [i * 1.27, -2.7051, 0.5684, 1.9502])),
}
export function SensorBoard({id, pcbX=0, pcbY=0}:{id:string, pcbX?:number, pcbY?:number}){
 const { mpn, fp, h, signals, sy } = parts[id]
 const tall=h>30
 function chip(name:string,part:string,land:string,x:number,y:number,assignment:string){
   const nets=assignment.split(' ')
   const geo=land==='HDR'?nets.map((_,i)=>[i+1,(i-(nets.length-1)/2)*2.54,0,1.1]):footprints[land]
   if(geo.length!==nets.length)throw Error(part)
   const labels=Object.fromEntries(nets.map((n,i)=>['pin'+(i+1),[(n==='-'?'NC':n)+'_'+(i+1)]]))
   const attributes=Object.fromEntries(nets.map((n,i)=>['pin'+(i+1), n==='GND'?{requiresGround:true}:n==='V3V3'?{requiresPower:true}:{}]))
   const cw=Math.max(...geo.map(([,a,,w,l])=>Math.abs(a)+(l?w:2)/2),land==='VEML'?3.5:0)+.15
   const ch=Math.max(...geo.map(([,,b,,l])=>Math.abs(b)+(l||2)/2),land==='VEML'?2:0)+.15
   const Part = name === "J2" ? "connector" : "chip"
   return <Part cadModel={cadModel(part)} pinAttributes={attributes} name={name} manufacturerPartNumber={part} pcbX={x} pcbY={y} pinLabels={labels}
   connections={Object.fromEntries(nets.flatMap((n,i)=>n==='-'?[]:[['pin'+(i+1),'net.'+n]]))}
   noConnect={nets.flatMap((n,i)=>n==='-'?['pin'+(i+1)]:[])}
   footprint={<footprint insertionDirection={name==="J2"?"from_above":undefined}><courtyardoutline outline={[{x:-cw,y:-ch},{x:cw,y:-ch},{x:cw,y:ch},{x:-cw,y:ch}]}/>{geo.map(([k,a,b,w,l])=>
   <Fragment key={k}>{l ?
     <smtpad portHints={['pin'+k]} pcbX={a} pcbY={b} shape="rect" width={w} height={l}/>:
     <platedhole portHints={['pin'+k]} shape="circle" pcbX={a} pcbY={b} holeDiameter={w} outerDiameter={2}/>}
   </Fragment>)}</footprint>}/>
 }
 const cap=(name:string,x:number,y:number,v='100nF',a='V3V3',b='GND')=><capacitor cadModel={cadModel(v)} name={name} footprint="0603" capacitance={v} pcbX={x} pcbY={y} connections={{pin1:'net.'+a,pin2:'net.'+b}}/>
 const res=(name:string,x:number,y:number,v:string,a:string,b:string)=><resistor cadModel={cadModel(v)} name={name} footprint="0603" resistance={v} pcbX={x} pcbY={y} connections={{pin1:'net.'+a,pin2:'net.'+b}}/>
 return <board {...boardRules} name={id} pcbX={pcbX} pcbY={pcbY} height={h} minTraceWidth={0.15} minTraceToPadEdgeClearance={0.12} minPadEdgeToPadEdgeClearance={0.12}>
 <schematicsheet name={id+'_sheet'} displayName={'USB-C '+mpn} sheetSize="A4">
 <Mounts height={h}/><net name="V3V3"/>
 <group pcbY={(30 - h) / 2}>
   <UsbInput compactDistance />
   <CH341T name="U1" pcbX={0} pcbY={0}/>
   <XC6206P332MR_G name="U2" pcbX={-8.5} pcbY={0} connections={{pin1:'net.GND',pin2:'net.V3V3',pin3:'net.VBUS'}}/>
   <X322512MSB4SI name="Y1" loadCapacitance="20pF" pcbX={7} pcbY={0} pcbRotation={90}/>
   <C name="C2" value="1uF" x={-8} y={3} a="net.VBUS"/>
   <C name="C3" value="1uF" x={-8} y={5.5} a="net.V3V3"/>
   <C name="C4" value="100nF" x={-3} y={6} a="net.V3V3"/>
   <C name="C5" value="100nF" x={1} y={6.5} a="net.V3V3"/>
   <C name="C6" value="33pF" x={5.5} y={3} a="net.XI"/>
   <C name="C7" value="33pF" x={9.8} y={-2.8} a="net.XO"/>
   <R name="R3" value="2k" x={-8} y={8} a="net.MODE" b="net.GND"/>
   <R name="R4" value="2k" x={4.5} y={6} a="net.V3V3" b="net.SDA"/>
   <R name="R5" value="2k" x={8} y={6} a="net.V3V3" b="net.SCL"/>
   <Wiring nets={{MODE:['.U1 > .pin1'],GND:['.U1 > .pin11','.U1 > .pin12','.Y1 > .pin2','.Y1 > .pin4'],
   V3V3:['.U1 > .pin6','.U1 > .pin13','.U1 > .pin20'],DP:['.U1 > .pin7'],DM:['.U1 > .pin8'],XI:['.U1 > .pin9','.Y1 > .pin3'],XO:['.U1 > .pin10','.Y1 > .pin1'],
   SDA:['.U1 > .pin15'],SCL:['.U1 > .pin16']}}/>
   <trace name="CRYSTAL_0" from=".U1 > .pin9" to=".Y1 > .pin3" pcbPathRelativeTo=".U1 > .pin9" pcbPath={[{x:2.275078,y:-1.7},{x:4.5,y:-1.7},{x:4.5,y:1.1}]}/>
   <trace name="CRYSTAL_1" from=".U1 > .pin10" to=".Y1 > .pin1" pcbPathRelativeTo=".U1 > .pin10" pcbPath={[{x:4.2,y:-3.482086},{x:7.85,y:-3.482086}]}/>
   <trace name="CRYSTAL_2" from=".C6 > .pin1" to=".Y1 > .pin3" pcbPathRelativeTo=".C6 > .pin1" pcbPath={[{x:-0.825,y:-1.9}]}/>
   <trace name="CRYSTAL_3" from=".C7 > .pin1" to=".Y1 > .pin1" pcbPathRelativeTo=".C7 > .pin1" pcbPath={[{x:-1.95,y:0}]}/>
   {id==='infrared'&&res('R6',3.6,9,'10k','V3V3','ADDR')}
   {chip('U3',mpn,fp,0,sy,signals)}
   {!tall&&<>{cap('C8',id==='light'?-5.4:id==='infrared'?-3.6:-4.5,10,'100nF')}{cap('C9',id==='light'?5.4:4.5,id==='infrared'?11:10,id==='color'?'1uF':'100nF')}</>}
   {id==='angle'&&<>
     {cap('C8',-2,15.1)}{cap('C9',1.5,15.1,'1uF')}
     <silkscreentext text="+" pcbX={-4} pcbY={sy} fontSize={1.2}/>
     <silkscreentext text="+" pcbX={4} pcbY={sy} fontSize={1.2}/>
     <silkscreentext text="MAGNET AXIS" pcbY={sy+5} fontSize={.73}/>
   </>}
   {id==='pir'&&<>
   <TCA9536DGKR name="U4" pcbX={5} pcbY={12} noConnect={['pin2','pin3','pin5']} connections={{pin1:'net.OUT',pin4:'net.GND',pin8:'net.V3V3',pin6:'net.SCL',pin7:'net.SDA'}}/>
   {cap('C8',5,16)}{cap('C9',0,18,'4.7uF')}{cap('C10',4,19)}
   <silkscreentext text="3V3 OUT GND" pcbY={23.5} fontSize={.75}/>
   </>}
   {id==='thermocouple'&&<>
   {/* Software SPI via TCA9536. Preload CS high before enabling outputs. */}
   <TCA9536DGKR name="U4" pcbX={7} pcbY={12} connections={{pin1:'net.CS',pin2:'net.SCK',pin3:'net.MISO',pin4:'net.GND',pin5:'net.MOSI',pin6:'net.SCL',pin7:'net.SDA',pin8:'net.V3V3'}}/>
   {cap('C8',7,16)}{cap('C9',-5.5,13)}{cap('C10',3,11)}
   {res('R6',7,18,'10k','V3V3','CS')}
   {res('R7',-6,21,'100','TCNEG','TN')}{res('R8',-2,21,'100','TCPOS','TP')}
   {cap('C11',-6,17,'10nF','TN')}{cap('C12',-4,19,'100nF','TN','TP')}{cap('C13',0,19,'10nF','TP')}
   {chip('J2','Probe leads','HDR',-2,24,'TCNEG TCPOS')}
   <silkscreentext text="T-  T+" pcbX={-2} pcbY={26} fontSize={.72}/>
   </>}
   {id==='power'&&<>{cap('C8',6,14)}{chip('J2','Wire pads','HDR',0,23,'IN LOAD GND')}<silkscreentext text="IN OUT GND" pcbY={25.3} fontSize={.72}/></>}
   {id==='weight'&&<>
   {cap('C8',-3,10,'100nF','AM','AP')}{cap('C9',-7.5,16,'1uF','AVDD')}{cap('C10',2,10,'100nF','CAP')}{cap('C11',-3,19.6)}
   {cap('C12',-7.5,18,'100nF','AVDD')}
   {res('R6',-7.5,12,'47','AM','MINUS')}{res('R7',-7.5,14,'47','AP','PLUS')}
   {chip('J2','Wire pads','HDR',0,23,'AVDD GND MINUS PLUS')}<silkscreentext text="E+ E- A- A+" pcbY={25.3} fontSize={.75}/>
   </>}
 </group>
 <silkscreentext text={'P7 '+id.toUpperCase()} pcbY={h/2-1.4} fontSize={.83}/>
 </schematicsheet></board>
}
