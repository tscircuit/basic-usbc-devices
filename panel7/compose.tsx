import {Circuit} from 'tscircuit'
import {parts} from './panel7'
import polygonClipping from 'polygon-clipping'
import {convertCircuitJsonToPcbSvg} from 'circuit-to-svg'
import {Resvg} from '@resvg/resvg-js'
import assert from 'node:assert/strict'
const mods=Object.entries(parts).map(([id,[mpn,fp,h,,address]],i)=>({id,mpn,address:'0x'+address,x:27*(i%5-2),y:i<5?23.5:-16.5,w:24,h}))
const slots:any[]=[], holes:number[][]=[]
function slot(x:number,y:number,w:number,h:number){
 slots.push([[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2],[x-w/2,y-h/2]]])
}
for(const y of [-40,7,40])slot(0,y,138,3)
for(const {y,h} of [mods[0],mods[5]]){
 for(let i=0;i<6;i++){
  const x=27*i-67.5
  const a=h/4
  for(const s of [-1,1])slot(x,y+s*(a+2.2+h/2)/2,3,h/2-a-2.2)
  slot(x,y,3,2*a-4.4)
 }
}
for(const {x,y,h} of mods)for(const s of [-1,1])for(const t of [-1,1])
 for(let k=-2;k<=2;k++)holes.push([x+s*12.2,y+t*h/4+k*.82])
const merged=polygonClipping.union(slots[0],...slots.slice(1))
assert(merged.every(p=>p.length===1))
assert.equal(holes.length,200)
const c=new Circuit()
c.add(<board width={148} height={93} name="panel7" layers={2} thickness={1.6}>
{holes.map(([x,y],i)=><hole diameter={.5} pcbX={x} pcbY={y}/>)}
{[[-1,1],[1,1],[-1,-1]].map(([s,t],i)=><hole diameter={2} pcbX={71.5*s} pcbY={44*t}/>)}
{[[-1,1],[1,1],[1,-1]].map(([s,t],i)=><fiducial key={i} name={'FID'+i} padDiameter={1} pcbX={64*s} pcbY={42.65*t}/>)}
<silkscreentext text="PANEL 7   /   USB-C SENSORS   /   C2   /   ENGINEERING SAMPLE" pcbY={44} fontSize={1.2}/>
</board>)
await c.renderUntilSettled()
const result:any[]=c.getCircuitJson()
assert(!result.some(e=>e.type.endsWith('_error')))
// The rail has only fiducial pads here. Expose 1 mm copper with a 2 mm mask opening.
const fiducials=result.filter(e=>e.type==='pcb_smtpad')
assert(fiducials.length===3 && fiducials.every(p=>p.shape==='circle' && p.radius===.5))
for(const pad of fiducials)pad.is_covered_with_solder_mask=false
merged.forEach(([ring],i)=>result.push({type:'pcb_cutout',pcb_cutout_id:'slot_'+i,shape:'polygon',points:ring.slice(0,-1).map(([x,y])=>({x,y}))}))
const bom=['Module,Reference,Part,Value,Sourcing ID,X mm,Y mm,Rotation deg']
for(const m of mods){
 const items:any[]=await Bun.file('output/'+m.id+'.circuit.json').json()
 const b=items.find(e=>e.type==='pcb_board')
 assert(b.width===m.w&&b.height===m.h)
 const move=(v:any,key=''):any=>{
 if(Array.isArray(v))return v.map(w=>move(w,key))
 if(v&&typeof v==='object'){
 if(['size','model_origin_position','rotation','anchor_offset','hole_offset'].includes(key))return v
 const o=Object.fromEntries(Object.entries(v).map(([k,w])=>[k,move(w,k)]))
 if(typeof o.x==='number'&&typeof o.y==='number'){o.x+=m.x;o.y+=m.y}
 return o
 }
 return typeof v==='string'&&/_ids?$/.test(key)?m.id+'_'+v:v
 }
 const sourceNames=new Map(items.filter(e=>e.type==='source_component').map(e=>[e.source_component_id,e.name]))
 const designators=new Map(items.filter(e=>e.type==='pcb_component').map(e=>[e.pcb_component_id,sourceNames.get(e.source_component_id)]))
 for(const e of items){
 // Generate the single top stencil directly from SMD lands. USB shield
 // stakes and wired holes are soldered after reflow.
 if(e.type==='pcb_solder_paste')continue
 if(/^(pcb_board|pcb_stackup|source_board|source_project_metadata|schematic|cad_)|warning$|_error$/.test(e.type))continue
 // Keep reference text and optional component outlines off exposed pads.
 const ref=designators.get(e.pcb_component_id)
 if(e.type==='pcb_silkscreen_path' && (ref==='C7' || (m.id==='pir'&&ref==='C10')))continue
 const n=move(e)
 if(n.type==='pcb_silkscreen_text'){
   const originY=m.y+(30-m.h)/2
   const anchors:Record<string,number[]>={U2:[-10.95,0],D1:[5.85,-3.1],U4:[m.id==='pir'?8:10,12]}
   if(anchors[n.text]){
     const [x,y]=anchors[n.text]
     n.anchor_position={x:m.x+x,y:originY+y}
     n.font_size=.72
   }
 }
 if(n.type==='pcb_silkscreen_path' && ref==='Y1' && n.route.length===3){
   // Short pin-one bar between the crystal and C7.
   n.route=n.route.slice(0,2)
   n.route[1].x=m.x+8.25
 }
 if(n.type==='source_component'){
 const pc=items.find(p=>p.type==='pcb_component'&&p.source_component_id===e.source_component_id)
 if(pc)bom.push([m.id,n.name,n.manufacturer_part_number||n.ftype,n.resistance??n.capacitance??'',n.supplier_part_numbers?.jlcpcb?.[0]??'',(pc.center.x+m.x).toFixed(4),(pc.center.y+m.y).toFixed(4),pc.rotation].join(','))
 n.name+='_'+m.id
 }
 result.push(n)
 if(n.type==='pcb_smtpad'){
   assert(n.layer==='top')
   const paste={type:'pcb_solder_paste',layer:'top',pcb_smtpad_id:n.pcb_smtpad_id,
     pcb_component_id:n.pcb_component_id,subcircuit_id:n.subcircuit_id,
     pcb_solder_paste_id:'paste_'+n.pcb_smtpad_id,shape:n.shape,x:n.x,y:n.y}
   if(n.shape==='polygon'){
     // The four USB power and ground lands are rectangular polygons.
     const xs=n.points.map((p:any)=>p.x),ys=n.points.map((p:any)=>p.y)
     const w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys)
     assert(Math.abs(w-.6)<.001 && Math.abs(h-1.3)<.001)
     result.push({...paste,shape:'rect',x:Math.min(...xs)+w/2,y:Math.min(...ys)+h/2,width:.57,height:1.235})
   }else if(m.id==='infrared' && n.width===2.3 && n.height===2){
     // Four windows, 66% coverage on the MLX90632 exposed pad.
     for(const dx of [-.575,.575])for(const dy of [-.5,.5])
       result.push({...paste,pcb_solder_paste_id:paste.pcb_solder_paste_id+'_'+result.length,
         x:n.x+dx,y:n.y+dy,width:.95,height:.8})
   }else{
     assert(['rect','pill'].includes(n.shape))
     result.push({...paste,width:n.width*.95,height:n.height*.95,
       ...(n.shape==='pill'?{radius:n.radius*.95}:{})})
   }
 }
 }
}
await Bun.write('output/placement.csv',bom.join('\n'))
await Bun.write('output/panel7.layout.json',JSON.stringify(mods,null,2))
await Bun.write('output/panel7.circuit.json',JSON.stringify(result))
const svg=convertCircuitJsonToPcbSvg(result)
await Bun.write('output/panel7.svg',svg)
await Bun.write('output/panel7.png',new Resvg(svg,{fitTo:{mode:'width',value:2400}}).render().asPng())
