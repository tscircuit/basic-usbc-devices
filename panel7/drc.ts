import {runAllPlacementChecks,runAllRoutingChecks,runAllNetlistChecks} from '@tscircuit/checks'
import {readFileSync} from 'node:fs'
const board = JSON.parse(readFileSync('output/panel7.circuit.json','utf8'))
for (const check of [runAllPlacementChecks,runAllNetlistChecks,runAllRoutingChecks]) {
  for (const item of await check(board)) {
    console.log(item.type, item.message)
    if (!['source_confusing_net_name_warning','pcb_connector_not_in_accessible_orientation_warning'].includes(item.type)) process.exitCode=1
  }
}
