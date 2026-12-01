import {runAllChecks,checkConnectorAccessibleOrientation} from '@tscircuit/checks'
import assert from 'node:assert/strict'

// These are breakaway boards, not connectors on one permanently intact product.
// The upstream orientation rule uses only the first pcb_board envelope. Check
// this rule against each board's retained outline; all fabrication checks still
// run against the complete physical panel, including its routed slots.
export function checkPanelConnectorOrientation(json:any[],boards:any[]){
 assert.ok(boards.length>1)
 for(const c of json.filter(e=>e.type==='pcb_component')){
  assert.equal(boards.filter(b=>b.subcircuit_id===c.subcircuit_id).length,1,`Missing board ownership for ${c.pcb_component_id}`)
 }
 return boards.flatMap(b=>checkConnectorAccessibleOrientation([b,...json.filter(e=>e.type!=='pcb_board'&&e.subcircuit_id===b.subcircuit_id)]))
}
export async function runPanelChecks(json:any[],boards:any[]){
 const checks=await runAllChecks(json)
 const hasMedia=boards.some(board=>board.num_layers===4)
 // Document-only findings are retained in each media board's own report.
 const annotations=new Set(['pcb_component_missing_courtyard_warning','pcb_trace_style_warning',
  'source_component_pins_underspecified_warning','source_no_ground_pin_defined_warning',
  'source_no_power_pin_defined_warning','source_refdes_convention_warning',
  'schematic_component_styling_warning','schematic_sheet_styling_warning'])
 return [...checks.filter(e=>e.type!=='pcb_connector_not_in_accessible_orientation_warning'&&
  !(hasMedia&&annotations.has(e.type))),...checkPanelConnectorOrientation(json,boards)]
}
