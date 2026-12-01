import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {runPanelChecks,checkPanelConnectorOrientation} from './check-panel'
import {modules,panelSize} from './panel4'
const output='output/panel4-build'
const read=(n:string,directory=output)=>JSON.parse(readFileSync(`${directory}/${n}`,'utf8'))
const j=read('panel4.viewer.circuit.json'), of=(type:string)=>j.filter((e:any)=>e.type===type)
const moduleBoards=read('panel4.design.json').filter((e:any)=>e.type==='pcb_board')
assert.deepEqual(await runPanelChecks(j,moduleBoards),[])
// A backwards-facing connector must still fail the board-scoped rule.
const reversed=structuredClone(j),connector=reversed.find((e:any)=>e.type==='pcb_component'&&e.cable_insertion_center)
connector.cable_insertion_center={x:2*connector.center.x-connector.cable_insertion_center.x,y:2*connector.center.y-connector.cable_insertion_center.y}
assert.equal(checkPanelConnectorOrientation(reversed,moduleBoards).length,1)
assert.deepEqual(read('panel4.checks.json'),{render:[],checks:[]})
const boards=of('pcb_board');assert.equal(boards.length,1)
assert.equal(boards[0].width,panelSize.width);assert.equal(boards[0].height,panelSize.height)
assert.equal(boards[0].thickness,1.6);assert.equal(boards[0].num_layers,4)
assert.equal(of('schematic_sheet').length,modules.length)
assert.equal(of('pcb_hole').filter((e:any)=>e.hole_diameter===2.2).length,44)
assert.equal(of('pcb_hole').filter((e:any)=>e.hole_diameter===3.2).length,4)
assert.equal(new Set(of('source_component').map((e:any)=>e.name)).size,of('source_component').length)
for(const v of of('pcb_via')){
 assert.equal(v.hole_diameter,.3)
 assert.equal(v.outer_diameter,/^(camera|audio)_/.test(v.pcb_via_id)?.45:.6)
}
for(const t of of('pcb_trace'))for(const p of t.route)if(p.route_type==='wire')assert.ok(p.width>=.1-1e-6)
for(const b of modules){
 const original=read(`${b.name}.circuit.json`,['audio','camera'].includes(b.name)?output:'output'),angle=b.rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
 assert.equal(original.find((e:any)=>e.type==='pcb_board').thickness,1.6)
 const point=(p:any,q:any)=>{assert.ok(Math.abs(q.x-(c*p.x-s*p.y+b.x))<1e-8);assert.ok(Math.abs(q.y-(s*p.x+c*p.y+b.y))<1e-8)}
 for(const t of original.filter((e:any)=>e.type==='pcb_trace')){
  const placed=j.find((e:any)=>e.pcb_trace_id===`${b.name}_${t.pcb_trace_id}`);assert.ok(placed);assert.equal(placed.route.length,t.route.length)
  t.route.forEach((p:any,k:number)=>{const q=placed.route[k];if('x'in p)point(p,q);else{point(p.start,q.start);point(p.end,q.end)}assert.equal(q.layer,p.layer);assert.equal(q.width,p.width)})
 }
 // Regress the quarter-turn pad and plated-slot transforms, not only routes.
 const quarter=Math.abs(Math.round(b.rotation/90))%2===1
 for(const pad of original.filter((e:any)=>e.type==='pcb_smtpad'||e.type==='pcb_plated_hole')){
  const key=pad.type+'_id',placed=j.find((e:any)=>e[key]===`${b.name}_${pad[key]}`);assert.ok(placed)
  if(pad.shape==='polygon')pad.points.forEach((p:any,i:number)=>point(p,placed.points[i]));else point(pad,placed)
  if(pad.type==='pcb_smtpad'&&['rect','pill'].includes(pad.shape)){
   assert.equal(placed.width,quarter?pad.height:pad.width);assert.equal(placed.height,quarter?pad.width:pad.height)
  }
  if(pad.type==='pcb_plated_hole')assert.equal(placed.ccw_rotation,((pad.ccw_rotation??0)+b.rotation)%360)
 }
 const sheet=of('schematic_sheet').find((e:any)=>e.schematic_sheet_id.startsWith(`${b.name}_`));assert.ok(sheet)
 assert.equal(of('schematic_component').filter((e:any)=>e.schematic_sheet_id===sheet.schematic_sheet_id).length,
  original.filter((e:any)=>e.type==='source_component'&&e.ftype!=='subassembly').length)
}
for(const name of ['camera','audio']){
 const original=read(`${name}.circuit.json`).filter((e:any)=>e.type==='pcb_copper_pour')
 assert.ok(original.some((e:any)=>e.layer==='inner1'))
 const panelPours=of('pcb_copper_pour').filter((e:any)=>e.pcb_copper_pour_id.startsWith(`${name}_`))
 assert.deepEqual(panelPours.map((e:any)=>[e.pcb_copper_pour_id,e.layer]),original.map((e:any)=>[`${name}_${e.pcb_copper_pour_id}`,e.layer]))
}
for(const layer of ['F_Cu','In1_Cu','In2_Cu','B_Cu'])
 assert.ok(readFileSync(`${output}/panel4-gerbers/${layer}.gbr`,'utf8').includes('%FSLAX'),layer)
const report={panel:'panel4',...panelSize,boards:modules.length,schematicSheets:modules.length,mountingHoles:48,traces:of('pcb_trace').length,vias:of('pcb_via').length,errors:0,warnings:0,layers:4,thicknessMm:1.6,viaDrillMm:.3,mediaViaPadMm:.45,legacyViaPadMm:.6,hardwareTested:false}
writeFileSync(`${output}/panel4.validation.json`,JSON.stringify(report,null,2)+'\n');console.log(report)
