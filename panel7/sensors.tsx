import { TYPE_C_31_M_12 } from '../imports/C165948'
import { USBLC6_2SC6 } from '../imports/C7519'
import { Fragment } from 'react'
import {cadModel} from './cad'
import { CH341T } from '../imports/C23971'
import { XC6206P332MR_G } from '../imports/C5446'
import { X322512MSB4SI } from '../imports/C9002'
import {boardRules,R,C,Wiring,Mounts} from '../common'
// Coordinates relative to the bridge. The USB edge is always at -15 mm.
export const boardSize = { width: 18.5, height: 25.5 }
export const parts: Record<string, { mpn: string, fp: string, signals: string, sy: number }> = {
 motion: { mpn: 'BMI270', fp: 'BMI270', signals: 'GND - - - V3V3 GND GND V3V3 - - - V3V3 SCL SDA', sy: 8.65 },
 field: { mpn: 'TMAG5273A1', fp: 'SOT23-6_DBV_TEX', signals: 'SCL GND GND V3V3 - SDA', sy: 8.65 },
 color: { mpn: 'VEML3328', fp: 'VEML3328', signals: 'GND SDA SCL V3V3', sy: 8.65 },
 proximity: { mpn: 'VCNL4040M3OE', fp: 'VCNL8', signals: 'GND IRK V3V3 V3V3 IRK - SDA SCL', sy: 8.55 },
 power: { mpn: 'INA260', fp: 'PW16', signals: 'IN IN IN GND GND GND - SDA SCL V3V3 GND LOAD - LOAD LOAD LOAD', sy: 7.6 },
 angle: { mpn: 'AS5600-ASOM', fp: 'SOIC8', signals: 'V3V3 V3V3 - GND - SDA SCL GND', sy: 7.55 },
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
 'SOT23-6_DBV_TEX': opposingPads([0.95, 0, -0.95].map(y => [-1.3653, y, 0.9779, 0.5588])),
 VCNL8: opposingPads([-1.6124, -0.5375, 0.5375, 1.6124].map(x => [x, -1.0381, 0.602, 1.126])),
 PW16: tssop(16),
 VEML3328: [
   [1,-1, .35,.9,.35], [2,-1,-.35,.9,.35],
   [3,.95,-.35,1,.35], [4,1,.35,.9,.35],
 ],
 // C79815 top view. The two supply pins are tied together in 3.3 V mode.
 SOIC8: opposingPads([-1.5, -0.5, 0.5, 1.5].map(i => [i * 1.27, -2.7051, 0.5684, 1.9502])),
}
export function SensorBoard({id, pcbX=0, pcbY=0}:{id:string, pcbX?:number, pcbY?:number}){
 const { mpn, fp, signals, sy } = parts[id]
 const h = boardSize.height
 const dense = id === 'angle' || id === 'power'
 const power=id==='power'
 function chip(name:string,part:string,land:string,x:number,y:number,assignment:string){
   const nets=assignment.split(' ')
   const geo=land==='HDR'?[[1,-4.68,1.56,.8],[2,4.68,1.56,.8],[3,-4.68,-1.56,.8]]:footprints[land]
   if(geo.length!==nets.length)throw Error(part)
   const labels=Object.fromEntries(nets.map((n,i)=>['pin'+(i+1),[(n==='-'?'NC':n)+'_'+(i+1)]]))
   const attributes=Object.fromEntries(nets.map((n,i)=>['pin'+(i+1), n==='GND'?{requiresGround:true}:n==='V3V3'?{requiresPower:true}:{}]))
   const cw=Math.max(...geo.map(([,a,,w,l])=>Math.abs(a)+(l?w:1.45)/2))+.15
   const ch=Math.max(...geo.map(([,,b,,l])=>Math.abs(b)+(l||1.45)/2))+.15
   const Part = name === "J2" ? "connector" : "chip"
   return <Part supplierPartNumbers={land==="VEML3328"?{jlcpcb:["C509073"]}:undefined} cadModel={cadModel(part)} pinAttributes={attributes} name={name} manufacturerPartNumber={part} pcbX={x} pcbY={y} pcbRotation={land==="SOIC8"?90:0} pinLabels={labels}
   connections={Object.fromEntries(nets.flatMap((n,i)=>n==='-'?[]:[['pin'+(i+1),'net.'+n]]))}
   noConnect={nets.flatMap((n,i)=>n==='-'?['pin'+(i+1)]:[])}
   footprint={<footprint insertionDirection={name==="J2"?"from_above":undefined}>{land!=="HDR"&&<courtyardoutline outline={[{x:-cw,y:-ch},{x:cw,y:-ch},{x:cw,y:ch},{x:-cw,y:ch}]}/>}{geo.map(([k,a,b,w,l])=>
   <Fragment key={k}>
     {!l && <courtyardoutline outline={Array.from({length:24}, (_,i) => ({
       x:a+.81*Math.cos(i*Math.PI/12), y:b+.81*Math.sin(i*Math.PI/12)
     }))}/>}
     {l ?
     <smtpad portHints={['pin'+k]} pcbX={a} pcbY={b} shape="rect" width={w} height={l}/>:
     <platedhole portHints={['pin'+k]} shape="circle" pcbX={a} pcbY={b} holeDiameter={w} outerDiameter={1.45}/>}
   </Fragment>)}</footprint>}/>
 }
 // The vertical 0603 parts use the same lands with a 0.15 mm courtyard.
 const cap=(name:string,x:number,y:number,v='100nF',rotation=0)=><capacitor cadModel={cadModel(v)} name={name}
   footprint={dense ? <footprint>
     <smtpad portHints={["pin1"]} pcbX={-.825} pcbY={0} shape="rect" width={.8} height={.95}/>
     <smtpad portHints={["pin2"]} pcbX={.825} pcbY={0} shape="rect" width={.8} height={.95}/>
     <courtyardoutline outline={[{x:-1.375,y:-.625},{x:1.375,y:-.625},{x:1.375,y:.625},{x:-1.375,y:.625}]}/>
   </footprint> : "0603"}
   capacitance={v} pcbRotation={rotation} pcbX={x} pcbY={y} connections={{pin1:'net.V3V3',pin2:'net.GND'}}/>
 return <board {...boardRules} name={id} pcbX={pcbX} pcbY={pcbY} {...boardSize} minTraceWidth={0.15} minTraceToPadEdgeClearance={0.12} minPadEdgeToPadEdgeClearance={0.12}>
 <schematicsheet name={id+'_sheet'} displayName={'USB-C '+mpn} sheetSize="A4">
 {/* Preserve the 15 mm mounting pitch on the narrower boards. */}
 <Mounts width={20} height={h}/><net name="V3V3"/>
 <group pcbY={(30 - h) / 2}>
   <copperpour name="GROUND" layer="bottom" connectsTo="net.GND" clearance={0.2} boardEdgeMargin={0.6}/><net name="VBUS"/><net name="GND"/>
   <TYPE_C_31_M_12 name="J1" pcbX={0} pcbY={-9.2} pcbRotation={0} noConnect={["pin5","pin11"]} pinAttributes={{pin13:{requiresGround:true},pin14:{requiresGround:true},pin15:{providesPower:true,providesVoltage:5},pin16:{providesPower:true,providesVoltage:5}}}/>
   <USBLC6_2SC6 name="D1" pcbX={dense ? 7 : 7.25} pcbY={-6} pinAttributes={{pin1:{},pin2:{requiresGround:true},pin3:{},pin4:{},pin5:{requiresPower:true},pin6:{}}} internallyConnectedPins={[["pin1","pin6"],["pin3","pin4"]]}/>
   <R name="R1" value="5.1k" x={-7.25} y={-7.3} a="net.CC1" b="net.GND" />
   <R name="R2" value="5.1k" x={7.25} y={dense ? -9.1 : -8.8} a="net.CC2" b="net.GND" />
   <C name="C1" value="1uF" x={dense ? -7 : -7.25} y={-5.3} a="net.VBUS"/>
   <Wiring nets={{CC1:['.J1 > .pin6'],CC2:['.J1 > .pin12'],GND:['.J1 > .pin1','.J1 > .pin2','.J1 > .pin3','.J1 > .pin4','.J1 > .pin13','.J1 > .pin14','.D1 > .pin2'],VBUS:['.J1 > .pin15','.J1 > .pin16','.D1 > .pin5'],DP:['.J1 > .pin8','.J1 > .pin10','.D1 > .pin1','.D1 > .pin6'],DM:['.J1 > .pin7','.J1 > .pin9','.D1 > .pin3','.D1 > .pin4']}}/>
   <CH341T name="U1" pcbX={0} pcbY={0}/>
   <XC6206P332MR_G name="U2" pcbX={-6.9} pcbY={0} connections={{pin1:'net.GND',pin2:'net.V3V3',pin3:'net.VBUS'}}/>
   <X322512MSB4SI name="Y1" loadCapacitance="20pF" pcbX={7} pcbY={0} pcbRotation={90}/>
   <C name="C2" value="1uF" x={-7.25} y={3} a="net.VBUS"/>
   <C name="C3" value="1uF" x={-7.25} y={4.8} a="net.V3V3"/>
   <C name="C4" value="100nF" x={dense?-4.68:-3} y={dense?3.55:id==="proximity"?5.85:6} rotation={dense?90:0} a="net.V3V3"/>
   <C name="C5" value="100nF" x={dense?4.68:1} y={dense?3.6:5.85} rotation={dense?90:0} a="net.V3V3"/>
   <C name="C6" value="33pF" x={dense?7.2:5.5} y={3} a="net.XI"/>
   <C name="C7" value="33pF" x={7.5} y={-2.8} a="net.XO"/>
   <R name="R3" value="2k" x={dense?-7.35:-7} y={-3} a="net.MODE" b="net.GND"/>
   <R name="R4" value="2k" x={dense?-4.68:4} y={dense?-3.6:6} rotation={dense?90:0} a="net.V3V3" b="net.SDA"/>
   <R name="R5" value="2k" x={7.25} y={4.85} a="net.V3V3" b="net.SCL"/>
   <Wiring nets={{MODE:['.U1 > .pin1'],GND:['.U1 > .pin11','.U1 > .pin12','.Y1 > .pin2','.Y1 > .pin4'],
   V3V3:['.U1 > .pin6','.U1 > .pin13','.U1 > .pin20'],DP:['.U1 > .pin7'],DM:['.U1 > .pin8'],XI:['.U1 > .pin9','.Y1 > .pin3'],XO:['.U1 > .pin10','.Y1 > .pin1'],
   SDA:['.U1 > .pin15'],SCL:['.U1 > .pin16']}}/>
   <trace name="CRYSTAL_0" from=".U1 > .pin9" to=".Y1 > .pin3" pcbPathRelativeTo=".U1 > .pin9" pcbPath={[{x:2.275078,y:-1.7},{x:4.5,y:-1.7},{x:4.5,y:1.1}]}/>
   <trace name="CRYSTAL_1" from=".U1 > .pin10" to=".Y1 > .pin1" pcbPathRelativeTo=".U1 > .pin10" pcbPath={[{x:4.2,y:-3.482086},{x:7,y:-3.482086}]}/>
   <trace name="CRYSTAL_2" from=".C6 > .pin1" to=".Y1 > .pin3" pcbPathRelativeTo=".C6 > .pin1" pcbPath={[{x:dense?-2.525:-0.825,y:-1.9}]}/>
   <trace name="CRYSTAL_3" from=".C7 > .pin1" to=".Y1 > .pin1" pcbPathRelativeTo=".C7 > .pin1" pcbPath={[{x:-0.5,y:0}]}/>
   {chip('U3',mpn,fp,0,sy,signals)}
   {!dense && id!=='proximity'&&<>{cap('C8',-3.6,8.45,id==='color'?'1uF':'100nF')}{cap('C9',3.6,8.45)}</>}
   {id==='proximity'&&<>
     {/* Tie pins 2 and 5 for the integrated IR emitter. Poll over I2C. */}
     {cap('C8',-3.6,8.5)}
     <C name="C9" value="4.7uF" x={3.6} y={8.5} a="net.V3V3"/>
     <silkscreentext text="IR" pcbX={3.8} pcbY={9.8} fontSize={.6}/>
   </>}
   {id==='angle'&&<>
     {cap('C8',-4.52,7.3,'100nF',90)}{cap('C9',4.52,7.3,'1uF',90)}
     <silkscreentext text="+" layer="bottom" pcbX={0} pcbY={sy} fontSize={1.6}/>
   </>}
   {power&&<>
     {cap('C8',4.52,6.7,'100nF',90)}
     {chip('J2','Wire pads','HDR',0,7.8,'IN LOAD GND')}
     <silkscreentext text="IN" layer="bottom" pcbX={-3} pcbY={9.36} fontSize={.7}/>
     <silkscreentext text="OUT" layer="bottom" pcbX={2.9} pcbY={9.36} fontSize={.7}/>
     <silkscreentext text="GND" layer="bottom" pcbX={-2.9} pcbY={6.2} fontSize={.7}/>
   </>}
 </group>
 {!dense && id!=='proximity' && <silkscreentext text={id==='motion'?'IMU':id==='color'?'RGB':'FIELD'} pcbX={-3.6} pcbY={h/2-0.73} fontSize={.72}/>}
 </schematicsheet></board>
}
