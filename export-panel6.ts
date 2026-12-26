/** Gerber and drill files for panel 6. Usage: bun export-panel6.ts [output/panel6] [folder] */
// This release writes each routed slot as one closed outline and accepts a polygon slot. The pinned one splits them.
import { convertCircuitJsonToGerberFiles } from 'gerber-panel6'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
const name = process.argv[2] ?? 'output/panel6', folder = process.argv[3] ?? `${name}-gerbers`
rmSync(folder, { recursive: true, force: true }); mkdirSync(folder, { recursive: true })
const files = await convertCircuitJsonToGerberFiles(JSON.parse(readFileSync(`${name}.circuit.json`, 'utf8')))
for (const [file, content] of Object.entries(files)) writeFileSync(`${folder}/${file}`, content as string)
console.log(folder, Object.keys(files).length, 'files')
