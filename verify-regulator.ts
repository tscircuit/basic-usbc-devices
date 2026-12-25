// XC6206 (C5446) in SOT-23 is 1 VSS, 2 VOUT, 3 VIN. EasyEDA lists VIN before
// VOUT, so an import that numbers pins by list order swaps the two supply pins.
// The rest of the checks cannot see that: both pads are still connected.
import {existsSync,readFileSync} from 'node:fs'
import easy from './imports/C5446.json'

// The printed pin numbers in the supplier symbol are the physical ones.
const printed=Object.fromEntries((easy as any).dataStr.shape.filter((s:string)=>s.startsWith('P~')).map((s:string)=>{
 const parts=s.split('^^');return [parts[3].split('~')[4],Number(parts[4].split('~')[4])]
}))
if(printed.GND!==1||printed.Vout!==2||printed.Vin!==3)throw new Error(`Unexpected C5446 symbol pinout ${JSON.stringify(printed)}`)

const boards=process.argv.slice(2).length?process.argv.slice(2):['display','distance','motor','resetter','panel','panel2','panel3','panel4']
const input=/^(.*_)?(VBUS|VUSB|VBUS_CTRL)$/,output=/^(.*_)?(V3V3|VCC)$/,ground=/^(.*_)?GND$/
let failed=false
for(const name of boards){
 const file=`output/${name}.circuit.json`
 if(!existsSync(file))throw new Error(`Missing ${file}`)
 const json:any[]=JSON.parse(readFileSync(file,'utf8'))
 const parent=new Map<string,string>()
 const root=(id:string):string=>parent.has(id)?root(parent.get(id)!):id
 for(const t of json)if(t.type==='source_trace'){
  const ids=[...t.connected_source_port_ids,...t.connected_source_net_ids]
  for(const id of ids.slice(1)){const a=root(ids[0]),b=root(id);if(a!==b)parent.set(b,a)}
 }
 const netAt=new Map(json.filter(e=>e.type==='source_net').map(e=>[root(e.source_net_id),e.name]))
 const portById=new Map(json.filter(e=>e.type==='source_port').map(e=>[e.source_port_id,e]))
 const parts=json.filter(e=>e.type==='source_component'&&e.manufacturer_part_number==='XC6206P332MR-G')
 if(!parts.length)throw new Error(`${name}: no XC6206 found`)
 for(const part of parts){
  // Follow each physical pad to its net, so labels alone cannot satisfy this.
  const pcb=json.find(e=>e.type==='pcb_component'&&e.source_component_id===part.source_component_id)
  const pads=json.filter(e=>e.type==='pcb_smtpad'&&e.pcb_component_id===pcb.pcb_component_id)
  const net=(pin:number)=>{
   const pad=pads.find(p=>p.port_hints.some((h:string)=>h.replace('pin','')===String(pin)))
   const pcbPort=json.find(e=>e.type==='pcb_port'&&e.pcb_port_id===pad?.pcb_port_id)
   return String(netAt.get(root(portById.get(pcbPort?.source_port_id)?.source_port_id)))
  }
  const [gnd,vout,vin]=[net(1),net(2),net(3)]
  const ok=ground.test(gnd)&&output.test(vout)&&input.test(vin)
  if(!ok)failed=true
  console.log(ok?'ok  ':'FAIL',name,part.name,{1:gnd,2:vout,3:vin})
 }
}
if(failed){console.error('XC6206 SOT-23 must be 1 GND, 2 VOUT (3.3 V), 3 VIN (5 V)');process.exitCode=1}
