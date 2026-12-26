import { Circuit } from 'tscircuit'
import { readFileSync, writeFileSync } from 'node:fs'
import { convertCircuitJsonToPcbSvg } from 'circuit-to-svg'
import polygonClipping from 'polygon-clipping'
import { Resvg } from '@resvg/resvg-js'
import { PanelFrame } from './panel6'
import { modules, panelSize } from './panel6-layout'
import { links } from './programmer'
const circuit = new Circuit(); circuit.add(<PanelFrame />); await circuit.renderUntilSettled()
const rendered = circuit.getCircuitJson() as any[]
// Wires to the boards end on copper that is not here yet. verify-programmer.py follows them after the boards are added.
const onBoard = (q?: { x: number, y: number }) => !!q && modules.some(m => Math.abs(q.x - m.x) < m.w / 2 && Math.abs(q.y - m.y) < m.h / 2)
const expected = (e: any) => /not_connected|missing/.test(e.type) && /LINK_|net \[([A-F]_|VT|GND)/.test(e.message) || /(disconnected|dangling) endpoint/.test(e.message) && onBoard(e.center)
const errors = rendered.filter(e => e.type.endsWith('_error') && !expected(e)); if (errors.length) throw new Error(JSON.stringify(errors.slice(0, 5).map(e => e.message)))
// The stand-in pads leave. The real back pads of the boards take over their connections.
const standIns = new Set(rendered.filter(e => e.type === 'source_component' && e.name.startsWith('LINK_')).map(e => e.source_component_id))
const standInParts = new Set(rendered.filter(e => e.type === 'pcb_component' && standIns.has(e.source_component_id)).map(e => e.pcb_component_id))
const realPort: Record<string, string> = {}
const frame: any[] = rendered.filter(e => !/warning|_error$/.test(e.type) && !/schematic/.test(e.type) && !standIns.has(e.source_component_id) && !standInParts.has(e.pcb_component_id))
// Overlapping channels become one closed slot each, so no slot edge is drawn twice.
const slots = frame.filter(e => e.type === 'pcb_cutout').map(({ center: { x, y }, width, height }) => { const w = width / 2, h = height / 2; return [[[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h], [x - w, y - h]]] }) as any[]
const merged = polygonClipping.union(slots[0], ...slots.slice(1))
if (merged.some(p => p.length > 1)) throw new Error('A channel encloses a loose board')
const all = ['top', 'inner1', 'inner2', 'bottom']
const covered = (e: any) => e.type === 'pcb_copper_pour' && e.layer.startsWith('inner') ? { ...e, covered_with_solder_mask: true } : e.type === 'source_component' && e.name && !/^(TOOL|FID)/.test(e.name) ? { ...e, name: `${e.name}_P` } : e.type === 'pcb_plated_hole' || e.type === 'pcb_via' ? { ...e, layers: all } : e
const out: any[] = frame.filter(e => e.type !== 'pcb_cutout' && !(e.type === 'pcb_solder_paste' && e.layer === 'bottom')).map(covered).map(e => e.type === 'pcb_board' ? { ...e, num_layers: 4, thickness: 0.8 } : e.type === 'pcb_smtpad' && !e.pcb_port_id && e.shape === 'circle' ? { ...e, is_covered_with_solder_mask: false, soldermask_margin: 0.5 } : e)
merged.forEach(([ring], i) => out.push({ type: 'pcb_cutout', pcb_cutout_id: `slot_${i}`, shape: 'polygon', points: ring.slice(0, -1).map(([x, y]) => ({ x, y })) }))
for (const m of modules) {
  const json: any[] = JSON.parse(readFileSync(`output/${m.name}.circuit.json`, 'utf8'))
  const made = json.find(e => e.type === 'pcb_board')
  if (Math.abs(made.width - m.w) + Math.abs(made.height - m.h) > 0.01) throw new Error(`${m.name} is ${made.width} x ${made.height}`)
  const walk = (v: any, key = ''): any => {
    if (Array.isArray(v)) return v.map(x => walk(x, key))
    if (v && typeof v === 'object') {
      const o: any = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)]))
      if (typeof o.x === 'number' && typeof o.y === 'number' && !['size', 'model_origin_position', 'rotation'].includes(key)) { o.x += m.x; o.y += m.y }
      return o
    }
    return typeof v === 'string' && /_ids?$/.test(key) ? `${m.tag}_${v}` : v
  }
  for (const e of json) {
    // Parts and paste go on the top only, so the order is single-sided assembly.
    if (e.type === 'pcb_solder_paste' && e.layer === 'bottom') continue
    if (/^pcb_(board|stackup)$|^source_(board|project_metadata)$|schematic|warning|_error$/.test(e.type)) continue
    const n = walk(e)
    if (n.type === 'source_component' && n.name) n.name += `_${m.tag}`
    if (n.type === 'pcb_via' || n.type === 'pcb_plated_hole') n.layers = all
    // The exporter otherwise asks for a solder mask film on a buried layer.
    if (n.type === 'pcb_copper_pour' && String(n.layer).startsWith('inner')) n.covered_with_solder_mask = true
    // Preserve offsets that are relative to their parent element.
    for (const k of ['anchor_offset', 'hole_offset']) if (e[k]) n[k] = e[k]
    out.push(n)
  }
}
for (const e of rendered) if (e.type === 'source_port' && standIns.has(e.source_component_id)) {
  const tag = rendered.find(c => c.type === 'source_component' && c.source_component_id === e.source_component_id).name.at(-1), link = links.find(l => l.tag === tag && [e.name, ...(e.port_hints ?? [])].includes(l.kind))!
  const part = out.find(c => c.type === 'source_component' && c.name === `${link.ref}_${tag}`)
  realPort[e.source_port_id] = out.find(q => q.type === 'source_port' && q.source_component_id === part.source_component_id && (q.pin_number ?? 1) === link.pin).source_port_id
}
for (const e of out) if (e.type === 'source_trace' && e.connected_source_port_ids) e.connected_source_port_ids = e.connected_source_port_ids.map((id: string) => realPort[id] ?? id)
writeFileSync('output/panel6.circuit.json', JSON.stringify(out) + '\n')
const svg = convertCircuitJsonToPcbSvg(out as any)
writeFileSync('output/panel6.pcb.svg', svg)
writeFileSync('output/panel6.pcb.png', new Resvg(svg, { fitTo: { mode: 'width', value: 1800 }, font: { loadSystemFonts: true } }).render().asPng())
writeFileSync('output/panel6.modules.json', JSON.stringify(modules.map(({ tag, name, x, y, w, h }) => ({ tag, name, x, y, w, h })), null, 1) + '\n')
console.log('panel', panelSize, 'elements', out.length, 'slots', merged.length)
