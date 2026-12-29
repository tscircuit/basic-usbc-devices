import {trim} from "./clearance"
import {Circuit} from 'tscircuit'
import {runAllChecks} from '@tscircuit/checks'
import {convertCircuitJsonToPcbSvg, convertCircuitJsonToSchematicSvg} from 'circuit-to-svg'
import {Module,parts} from './panel7'
for(const id of process.argv.slice(2).length?process.argv.slice(2):Object.keys(parts)){
 const c=new Circuit()
 c.add(<Module id={id}/>)
 await c.renderUntilSettled()
 const json=c.getCircuitJson()
 trim(json)
 const path='output/'+id
 const issues=[...json.filter(e=>/_error$|_warning$/.test(e.type)),...await runAllChecks(json)]
 await Bun.write(path+'.checks.json',JSON.stringify(issues,null,2))
 await Bun.write(path+'.circuit.json',JSON.stringify(json))
 if(issues.length)process.exitCode=1
 console.log(id,issues.length,issues.slice(0,3).map(i=>'message' in i ? i.message : i.type))
 await Bun.write(path+'.pcb.svg',convertCircuitJsonToPcbSvg(json))
 await Bun.write(path+'.schematic.svg',convertCircuitJsonToSchematicSvg(json))
}
