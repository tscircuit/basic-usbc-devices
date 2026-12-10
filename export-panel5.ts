import assert from "node:assert/strict"
import {readFileSync,writeFileSync,mkdirSync} from "node:fs"
import {topSideGerbers} from "./top-side-gerbers"
import {convertCircuitJsonToPcbSvg} from "circuit-to-svg"
import {composePanel} from "./compose-panel"
import {runAllChecks,checkConnectorAccessibleOrientation} from "@tscircuit/checks"
import {csv} from "./assembly-bom"
import sourcing from "./sourcing.json"
import layout from "./panel5-layout.json"

const output="output/panel5-build"
const modules=layout.modules
const raw=composePanel(modules)
const boards=raw.filter(e=>e.type==="pcb_board")
assert.equal(boards.length,modules.length)
const notes:any[]=[]
const sourceAdvisories:any[]=[]
for (const [i,b] of boards.entries()){
  const m=modules[i]
  assert.equal(b.width,m.w)
  assert.equal(b.height,m.h)
  assert.equal(b.thickness,1.6)
  assert.equal(b.center.x,m.x)
  assert.equal(b.center.y,m.y)
  const source=JSON.parse(readFileSync(m.file,"utf8"))
  sourceAdvisories.push(...source.filter((e:any)=>e.type.endsWith("_warning")).map((e:any)=>({module:m.name,...e})))
  const native=source.find((e:any)=>e.type==="pcb_board")
  if(native.outline) b.outline=native.outline.map((p:any)=>({x:p.x+m.x,y:p.y+m.y}))
  const placed=new Map(raw.filter(e=>e.type==="pcb_smtpad"||e.type==="pcb_solder_paste"||e.type==="pcb_plated_hole").map(e=>[e[e.type+"_id"],e]))
  for(const e of source.filter((e:any)=>["pcb_smtpad","pcb_solder_paste","pcb_plated_hole"].includes(e.type))){
    const p=placed.get(m.name+"_"+e[e.type+"_id"])
    assert.ok(p,m.name+" missing pad "+e[e.type+"_id"])
    if(typeof e.x==="number"){
      assert.ok(Math.abs(p.x-e.x-m.x)<1e-6)
      assert.ok(Math.abs(p.y-e.y-m.y)<1e-6)
    }
    if(typeof e.ccw_rotation==="number"){
      const angle=((e.ccw_rotation%360)+360)%360
      if(p.shape==="rect"&&e.shape==="rotated_rect"&&angle%90===0){
        assert.ok(Math.abs(p.width-(angle%180===0?e.width:e.height))<1e-6)
        assert.ok(Math.abs(p.height-(angle%180===0?e.height:e.width))<1e-6)
      } else assert.equal(((p.ccw_rotation%360)+360)%360,angle,m.name+" "+e.type+" "+e.shape)
    }
  }
  // Mechanical geometry is checked independently. Keep the connector check board-scoped.
  const local=raw.filter(e=>e.subcircuit_id===b.subcircuit_id&&e.type!=="pcb_board")
  notes.push(...checkConnectorAccessibleOrientation([b,...local]).map((e:any)=>({module:m.name,...e})))
}
const mechanical=JSON.parse(readFileSync(output+"/mechanics.json","utf8"))
const refs=new Map<string,{old:string,ref:string}>(),counts:Record<string,number>={}
for(const e of raw.filter(e=>e.type==="source_component")){
 const prefix=e.name.match(/^[A-Za-z]+/)?.[0]??"U"
 const n=counts[prefix]=(counts[prefix]??0)+1
 refs.set(e.source_component_id,{old:e.name,ref:prefix+n})
}
const pcToSc=new Map(raw.filter(e=>e.type==="pcb_component").map(e=>[e.pcb_component_id,e.source_component_id]))
const nets=new Map(boards.map((b,i)=>[b.subcircuit_id,modules[i].name]))
const fab=structuredClone(raw).filter(e=>e.type!=="pcb_board"&&e.type!=="pcb_panel"&&!e.type.startsWith("schematic_"))
fab.unshift({type:"pcb_board",pcb_board_id:"pcb_board_panel5",center:{x:0,y:0},...layout.panelSize,thickness:1.6,
 num_layers:4,material:"fr4",solder_mask_color:"black",silkscreen_color:"white",min_trace_width:.1,
 min_via_hole_diameter:.2,min_via_pad_diameter:.45,min_trace_to_pad_edge_clearance:.1,min_pad_edge_to_pad_edge_clearance:.1,min_board_edge_clearance:.2})
fab.push(...mechanical)
for(const e of fab){
 if(e.type==="source_net")e.name=(nets.get(e.subcircuit_id)??"P")+"_"+e.name
 if(e.type==="source_component")e.name=refs.get(e.source_component_id)!.ref
 if(e.type==="pcb_silkscreen_text"){
  const r=refs.get(pcToSc.get(e.pcb_component_id))
  if(r&&e.text===r.old)e.text=r.ref
 }
 if(e.pcb_board_id)e.pcb_board_id="pcb_board_panel5"
 if(e.positioned_relative_to_pcb_board_id)e.positioned_relative_to_pcb_board_id="pcb_board_panel5"
 delete e.pcb_panel_id
}
const cpl:unknown[][]=[["Designator","Mid X","Mid Y","Layer","Rotation"]]
const bill:unknown[][]=[["Designator","Module","Original ref","MPN","JLCPCB part #","Value","Voltage rating (V)","Package (catalog)","Status"]]
const unresolved:string[]=[]
for(const e of fab.filter(e=>e.type==="source_component")){
 if(e.ftype==="simple_test_point"&&e.footprint_variant==="pad")continue
 const pcb=fab.find(p=>p.type==="pcb_component"&&p.source_component_id===e.source_component_id)
 assert.ok(pcb,e.name+" missing placement")
 const id=e.supplier_part_numbers?.jlcpcb?.[0]??""
 const source=sourcing.parts.find(p=>p.lcsc===id&&p.mpn===e.manufacturer_part_number)
 const old=refs.get(e.source_component_id)!
 const module=modules.find(m=>e.source_component_id.startsWith(m.name+"_"))!.name
 const exact=e.manufacturer_part_number&&id
 const status=exact?(source?.package?"Exact part / cached catalog":"Exact source ID / package and stock review required"):"Unresolved exact part / sourcing required"
 if(!exact)unresolved.push(module+" "+old.old)
 bill.push([e.name,module,old.old,e.manufacturer_part_number??"",id,e.display_resistance??e.display_capacitance??"",e.max_voltage_rating??"",source?.package??"",status])
 // Preview only: imported supplier rotation conventions outside the legacy source
 // must be checked with the assembler, never silently resolved by arbitrary offsets.
 const offset=id==="C7469982"||id==="C189700"?180:0
 cpl.push([e.name,pcb.center.x.toFixed(4)+"mm",pcb.center.y.toFixed(4)+"mm",pcb.layer==="bottom"?"Bottom":"Top",((pcb.rotation??0)+offset+360)%360])
}
assert.ok(cpl.slice(1).every(row=>row[3]==="Top"),"Panel5 must be top-side assembly")
const allChecks=await runAllChecks(fab as any)
// The panel is not a permanently intact PCB: edge access is evaluated for
// each depanelized module using its own outline. Retain the full-panel
// orientation advisories separately rather than misreport DRC as a failure.
const panelOrientationAdvisories=allChecks.filter(e=>e.type==="pcb_connector_not_in_accessible_orientation_warning")
const checks=allChecks.filter(e=>e.type!=="pcb_connector_not_in_accessible_orientation_warning")
const report={panel:"panel5",...layout.panelSize,modules:modules.map(m=>({name:m.name,revision:m.revision})),layers:4,thicknessMm:1.6,placementCount:cpl.length-1,unresolved,checks,connectorChecks:notes,sourceAdvisories,panelOrientationAdvisories,assemblyReleaseReady:false}
writeFileSync(output+"/panel5.circuit.json",JSON.stringify(fab))
writeFileSync(output+"/panel5.pcb.svg",convertCircuitJsonToPcbSvg(fab))
writeFileSync(output+"/panel5.review-bom.csv",csv(bill))
writeFileSync(output+"/panel5.review-cpl.csv",csv(cpl))
writeFileSync(output+"/panel5.validation.json",JSON.stringify(report,null,2))
mkdirSync(output+"/review-gerbers",{recursive:true})
for(const [file,data] of Object.entries(topSideGerbers(fab)))writeFileSync(output+"/review-gerbers/"+file,data)
assert.equal(checks.length,0,JSON.stringify(checks,null,2))
assert.equal(notes.length,0,JSON.stringify(notes,null,2))
console.log(JSON.stringify({boards:boards.length,placements:cpl.length-1,unresolved:unresolved.length,checkTypes:checks.reduce((a:any,e:any)=>(a[e.type]=(a[e.type]??0)+1,a),{}),connectorChecks:notes.length},null,2))
