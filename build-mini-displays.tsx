import { Circuit } from 'tscircuit'
import { writeFileSync } from 'node:fs'
import { convertCircuitJsonToPcbSvg, convertCircuitJsonToSchematicSvg } from 'circuit-to-svg'
import { runAllChecks } from '@tscircuit/checks'
import { Resvg } from '@resvg/resvg-js'
import { MiniDisplay, minis } from './mini-displays'

const failed: string[] = []
for (const mini of Object.values(minis)) {
  const circuit = new Circuit(); circuit.add(<MiniDisplay mini={mini} />)
  await circuit.renderUntilSettled()
  // The Gerber exporter otherwise asks for a solder mask film on a buried layer.
  const json: any[] = (circuit.getCircuitJson() as any[]).map(e => e.type === 'pcb_copper_pour' && e.layer.startsWith('inner') ? { ...e, covered_with_solder_mask: true } : e), out = `output/display-${mini.id}`
  writeFileSync(out + '.circuit.json', JSON.stringify(json) + '\n')
  for (const [suffix, svg] of [['pcb', convertCircuitJsonToPcbSvg(json as any)], ['schematic', convertCircuitJsonToSchematicSvg(json as any)]] as const) {
    writeFileSync(`${out}.${suffix}.svg`, svg)
    writeFileSync(`${out}.${suffix}.png`, new Resvg(svg, { fitTo: { mode: 'width', value: 1300 }, font: { loadSystemFonts: true } }).render().asPng())
  }
  const found = [...json.filter(e => /_error$/.test(e.type)), ...(await runAllChecks(json as any)).filter((e: any) => /_error$/.test(e.type))] as any[]
  console.log(mini.id, 'traces', json.filter(e => e.type === 'pcb_trace').length, 'vias', json.filter(e => e.type === 'pcb_via').length, 'errors', found.length)
  failed.push(...found.map(e => `${mini.id}: ${e.message}`))
}
if (failed.length) throw new Error(failed.join('\n'))
