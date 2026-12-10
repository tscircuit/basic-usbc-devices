import { Circuit } from "tscircuit"
import {runAllChecks} from "@tscircuit/checks"
import {mkdir,writeFile} from "node:fs/promises"
import {addBoardBranding} from "./branding"
import placement from "./branding/variable-buzzer-placement.json"
import {BuzzerBoard} from "./variable-buzzer.circuit"
const circuit=new Circuit()
circuit.add(<BuzzerBoard/>)
await circuit.renderUntilSettled()
const data=addBoardBranding(circuit.getCircuitJson(),"variable-buzzer",placement)
const errors=data.filter(e=>e.type.endsWith("_error")||e.type.endsWith("_warning"))
const checks=await runAllChecks(data)
if(errors.length||checks.length) throw Error(JSON.stringify([...errors,...checks],null,2))
await mkdir("dist/new-devices",{recursive:true})
await writeFile("dist/new-devices/variable-buzzer.circuit.json",JSON.stringify(data))
