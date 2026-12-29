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
<silkscreentext text="PANEL 7   /   USB-C SENSORS   /   C0   /   ENGINEERING SAMPLE" pcbY={44} fontSize={1.2}/>
</board>)
await c.renderUntilSettled()
const result:any[]=c.getCircuitJson()
assert(!result.some(e=>e.type.endsWith('_error')))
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
 for(const e of items){
 // Single-sided stencil, as on Panel 6.
 if(e.type==="pcb_solder_paste" && e.layer==="bottom")continue
 if(/^(pcb_board|pcb_stackup|source_board|source_project_metadata|schematic|cad_)|warning$|_error$/.test(e.type))continue
 const n=move(e)
 if(n.type==='source_component'){
 const pc=items.find(p=>p.type==='pcb_component'&&p.source_component_id===e.source_component_id)
 if(pc)bom.push([m.id,n.name,n.manufacturer_part_number||n.ftype,n.resistance??n.capacitance??'',n.supplier_part_numbers?.jlcpcb?.[0]??'',(pc.center.x+m.x).toFixed(4),(pc.center.y+m.y).toFixed(4),pc.rotation].join(','))
 n.name+='_'+m.id
 }
 result.push(n)
 }
}
await Bun.write('output/placement.csv',bom.join('\n'))
await Bun.write('output/panel7.layout.json',JSON.stringify(mods,null,2))
await Bun.write('output/panel7.circuit.json',JSON.stringify(result))
const svg=convertCircuitJsonToPcbSvg(result)
await Bun.write('output/panel7.svg',svg)
await Bun.write('output/panel7.png',new Resvg(svg,{fitTo:{mode:'width',value:2400}}).render().asPng())
