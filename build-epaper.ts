import {readFileSync,writeFileSync} from 'node:fs'
import {runAllChecks} from '@tscircuit/checks'
import {convertCircuitJsonToPcbSvg,convertCircuitJsonToStackedSchematicSheetsSvg} from 'circuit-to-svg'

// This file is freshly generated from epaper/index.circuit.tsx by build:epaper.
const j=JSON.parse(readFileSync('epaper/dist/index/circuit.json','utf8'))
// Drawing/system page coordinates are outside PCB space; keep them in the viewer JSON.
const views=j.filter((e:any)=>!e.type.startsWith('drawing_')&&!e.type.startsWith('system_')&&!e.type.startsWith('cad_'))
const render=j.filter((e:any)=>e.type.endsWith('_error')||e.type.endsWith('_warning'))
const checks=await runAllChecks(j)
writeFileSync('output/epaper.circuit.json',JSON.stringify(j))
writeFileSync('output/epaper.checks.json',JSON.stringify({render,checks},null,2))
writeFileSync('output/epaper.pcb.svg',convertCircuitJsonToPcbSvg(views,{
  layer:'top',showSolderMask:true,backgroundColor:'#15181b',
  colorOverrides:{copper:{top:'#c6a66b'},drill:'#15181b',substrate:'#1c2023',
    soldermask:{top:'#24282b'},soldermaskWithCopperUnderneath:{top:'#303639'},
    soldermaskOverCopper:{top:'#303639'},silkscreen:{top:'#efece1'}},
}))
writeFileSync('output/epaper.schematic.svg',convertCircuitJsonToStackedSchematicSheetsSvg(views))
console.log('epaper',render.length,'render findings',checks.length,'check findings')
if(render.length||checks.length)process.exitCode=1
