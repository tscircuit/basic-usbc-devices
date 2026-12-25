import { verifyM3 } from './verify-m3'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {runAllChecks} from '@tscircuit/checks'
import {isHandInstalled} from './assembly-bom'
for(const name of ['display','buzzer','resetter','relay','electromagnet']){
 const j:any[]=JSON.parse(readFileSync(`output/${name}.circuit.json`,'utf8'))
 assert.deepEqual(await runAllChecks(j),[])
 const of=(t:string)=>j.filter(e=>e.type===t),b=of('pcb_board')[0]
 assert.equal(of('pcb_board').length,1);assert.equal(b.num_layers,2);assert.equal(b.thickness,1.6)
 const sheets=of('schematic_sheet');assert.equal(sheets.length,1)
 for(const c of of('schematic_component')){
  const sheet=sheets[0],u=10.16/1.1
  assert.equal(c.schematic_sheet_id,sheet.schematic_sheet_id)
  assert.ok(Math.abs(c.center.x-sheet.center.x)+c.size.width/2<sheet.sheet_width/u/2-.5,`${name}/${c.schematic_component_id} outside sheet width`)
  assert.ok(Math.abs(c.center.y-sheet.center.y)+c.size.height/2<sheet.sheet_height/u/2-.5,`${name}/${c.schematic_component_id} outside sheet height`)
 }
 if(name!=='electromagnet')assert.equal(of('pcb_hole').filter(e=>e.hole_diameter===(name==='resetter'?3.2:2.2)).length,4)
 for(const v of of('pcb_via')){assert.equal(v.hole_diameter,.3);assert.equal(v.outer_diameter,.6)}
 for(const c of of('source_component').filter(e=>!e.do_not_place&&!isHandInstalled(e)&&e.ftype!=='simple_test_point'))assert.ok(c.supplier_part_numbers?.jlcpcb?.length,`${name}/${c.name} has no JLCPCB part`)
 if(name!=='resetter' && name!=='electromagnet'){
  const pts=of('pcb_hole').filter(e=>e.hole_diameter===2.2).map(e=>[e.x,e.y]).sort()
  const y=12.5
  assert.deepEqual(pts,[[-9.5,-y],[-9.5,y],[9.5,-y],[9.5,y]].sort())
 }
 if(name==='electromagnet'){
  const mount=of('pcb_hole').find(h=>h.hole_diameter===4.5)
  verifyM3(j, 23, 40, 16.6, 33.6)
  assert.deepEqual([mount.x,mount.y],[0,6.35])
  for(const h of of('pcb_hole').filter(h=>h.hole_diameter===3.4))
   assert.ok(Math.hypot(h.x-mount.x,h.y-mount.y) >= 10.2 + 3.1, 'M3 hardware must clear the magnet')
  const parts=of('source_component')
  assert.deepEqual(parts.filter(isHandInstalled).map(c=>c.name),['EM1'])
  assert.equal(parts.find(c=>c.name==='D2').manufacturer_part_number,'SS14')
  const pins=new Map(of('source_port').map(p=>{
   const part=parts.find(c=>c.source_component_id===p.source_component_id)
   return [p.source_port_id,`${part.name}.${p.pin_number}`]
  }))
  const expected: Record<string,string[]> = {
   VBUS:['J1.15','J1.16','EM1.1','D2.1'],
   COIL_LOW:['EM1.2','D2.2','MOSFET1.3'],
   GND:['MOSFET1.2','R3.2','U1.8'],
   MAGNET_EN:['U1.1','R5.1'], GATE:['R5.2','R3.1','MOSFET1.1'],
   STATUS_SINK:['U1.2','LED_STATUS.2'],
  }
  for(const [net,required] of Object.entries(expected)){
   const id=of('source_net').find(n=>n.name===net).source_net_id
   const connected=of('source_trace').filter(t=>t.connected_source_net_ids.includes(id))
    .flatMap(t=>t.connected_source_port_ids.map((p:string)=>pins.get(p)))
   for(const pin of required)assert.ok(connected.includes(pin),`${pin} must connect to ${net}`)
  }
  // Check the USB power declaration in the firmware image shipped with this board.
  const rom=Buffer.alloc(14336)
  for(const line of readFileSync('firmware/build-electromagnet/electromagnet.ino.hex','utf8').trim().split(/\r?\n/)){
   const record=Buffer.from(line.slice(1),'hex')
   assert.equal(record.reduce((sum,b)=>sum+b,0)%256,0)
   if(record[3]===0)record.copy(rom,record.readUInt16BE(1),4,4+record[0])
  }
  assert.ok(rom.includes(Buffer.from('Electromagnet','utf16le')))
  assert.ok(rom.includes(Buffer.from([9,2,70,0,2,1,0,0x80,500/2])), 'Expected 500 mA USB CDC configuration')
 }
 for(const t of of('pcb_trace'))for(const p of t.route)if(p.route_type==='wire')assert.ok(p.width>=.1-1e-6,`${name} trace below fabrication minimum`)
 const report={name,width:b.width,height:b.height,layers:2,viaDrillMm:.3,viaPadMm:.6,schematicSheets:1,mountingHoles:4,traces:of('pcb_trace').length,vias:of('pcb_via').length,errors:0,warnings:0,hardwareTested:false}
 writeFileSync(`output/${name}.validation.json`,JSON.stringify(report,null,2)+'\n');console.log(report)
}
