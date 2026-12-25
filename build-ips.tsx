import { Circuit } from 'tscircuit'
import { mkdirSync, writeFileSync } from 'node:fs'
import { convertCircuitJsonToPcbSvg, convertCircuitJsonToSchematicSvg } from 'circuit-to-svg'
import { runAllChecks } from '@tscircuit/checks'
import { Resvg } from '@resvg/resvg-js'
import { IpsDisplay, panels } from './ips-display'
const names = process.argv.slice(2)
for (const [key, panel] of Object.entries(panels)) {
  if (names.length && !names.includes(key)) continue
  const circuit = new Circuit(); circuit.add(<IpsDisplay panel={panel} />)
  await circuit.renderUntilSettled()
  const json: any[] = circuit.getCircuitJson() as any, out = `output/${panel.id}`
  writeFileSync(out + '.circuit.json', JSON.stringify(json) + '\n')
  for (const [suffix, svg] of [['pcb', convertCircuitJsonToPcbSvg(json as any)], ['schematic', convertCircuitJsonToSchematicSvg(json as any)]] as const) {
    writeFileSync(`${out}.${suffix}.svg`, svg)
    writeFileSync(`${out}.${suffix}.png`, new Resvg(svg, { fitTo: { mode: 'width', value: 1300 }, font: { loadSystemFonts: true } }).render().asPng())
  }
  const found = [...json.filter(e => /_(error|warning)$/.test(e.type)), ...await runAllChecks(json as any)] as any[]
  console.log(key, 'traces', json.filter(e => e.type === 'pcb_trace').length, 'vias', json.filter(e => e.type === 'pcb_via').length, 'findings', found.length)
  for (const f of [...new Set(found.map(f => f.type + ': ' + String(f.message).slice(0, 170)))].slice(0, 14)) console.log('  ', f)
}
