import {trim} from "./clearance"
import {Circuit} from 'tscircuit'
import {convertCircuitJsonToPcbSvg, convertCircuitJsonToSchematicSvg} from 'circuit-to-svg'
import {Module,parts} from './panel7'
for(const id of process.argv.slice(2).length?process.argv.slice(2):Object.keys(parts)){
 const c=new Circuit()
 c.add(<Module id={id}/>)
 await c.renderUntilSettled()
 const json=c.getCircuitJson()
 trim(json)
 const path='output/'+id
 const errors=json.filter(e=>e.type.endsWith('_error'))
 if(errors.length)throw new Error(id+' failed to render: '+JSON.stringify(errors))
 await Bun.write(path+'.circuit.json',JSON.stringify(json))
 await Bun.write(path+'.pcb.svg',convertCircuitJsonToPcbSvg(json))
 await Bun.write(path+'.schematic.svg',convertCircuitJsonToSchematicSvg(json))
}
