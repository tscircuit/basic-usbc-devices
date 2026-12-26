import { Circuit } from 'tscircuit'
import { writeFileSync } from 'node:fs'
import { convertCircuitJsonToPcbSvg, convertCircuitJsonToSchematicSvg } from 'circuit-to-svg'
import { runAllChecks } from '@tscircuit/checks'
import { Resvg } from '@resvg/resvg-js'
import { Dock, springPins } from './dock'

const circuit = new Circuit(); circuit.add(<Dock />); await circuit.renderUntilSettled()
// No paste on the back: the USB connector pegs are soldered from the top.
const json: any[] = (circuit.getCircuitJson() as any[]).filter(e => !(e.type === 'pcb_solder_paste' && e.layer === 'bottom')).map(e => e.type === 'pcb_copper_pour' && e.layer.startsWith('inner') ? { ...e, covered_with_solder_mask: true } : e)
writeFileSync('output/dock.circuit.json', JSON.stringify(json) + '\n')
writeFileSync('output/dock.pins.json', '[\n' + springPins.map((p, i) => ' ' + JSON.stringify({ pin: `P${i + 1}`, ...p })).join(',\n') + '\n]\n')
for (const [suffix, svg] of [['pcb', convertCircuitJsonToPcbSvg(json as any)], ['schematic', convertCircuitJsonToSchematicSvg(json as any)]] as const) {
  writeFileSync(`output/dock.${suffix}.svg`, svg)
  writeFileSync(`output/dock.${suffix}.png`, new Resvg(svg, { fitTo: { mode: 'width', value: 1800 }, font: { loadSystemFonts: true } }).render().asPng())
}
const found = [...json.filter(e => /_error$/.test(e.type)), ...(await runAllChecks(json as any)).filter((e: any) => /_error$/.test(e.type))] as any[]
console.log('dock traces', json.filter(e => e.type === 'pcb_trace').length, 'vias', json.filter(e => e.type === 'pcb_via').length, 'errors', found.length)
if (found.length) throw new Error([...new Set(found.map(e => e.type + ' ' + e.message))].slice(0, 12).join('\n'))
