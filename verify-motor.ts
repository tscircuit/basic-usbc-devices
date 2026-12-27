import { verifyM3 } from './verify-m3'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runAllChecks } from '@tscircuit/checks'
import { assemblyFiles } from './assembly-bom'
import snapshot from './references/motor/parts.json'

const read = (suffix: string) => readFileSync('output/motor' + suffix, 'utf8')
const circuit: any[] = JSON.parse(read('.circuit.json'))
verifyM3(circuit, 36, 30, 29.6, 23.6)
const of = (type: string) => circuit.filter(e => e.type === type)
assert.deepEqual(await runAllChecks(circuit), [])
assert.deepEqual(circuit.filter(e => /_(warning|error)$/.test(e.type)), [])
const components = new Map(of('source_component').map(c => [c.source_component_id, c.name]))
const labels = new Map(of('source_net').map(n => [n.subcircuit_connectivity_map_key, n.name]))
const nets = new Map<string, string[]>()
for (const port of of('source_port')) {
  const net = labels.get(port.subcircuit_connectivity_map_key)
  if (!net) continue
  if (!nets.has(net)) nets.set(net, [])
  nets.get(net)!.push(components.get(port.source_component_id) + '.' + port.pin_number)
}

function expect(net: string, pins: string) {
  assert.deepEqual(nets.get(net)?.sort(), pins.split(' ').sort(), net)
}

// The control cable must never supply the motor. Check the complete pin
// sets, including the capacitor voltage domains and the rail divider.
expect('VUSB', 'J1.15 J1.16 U4.1 U4.3 D1.5 C1.1 TP3.1')
expect('VM', 'J2.15 J2.16 U2.1 U3.11 D2.1 C5.1 C7.1 C8.2 C9.1 R4.1')
expect('VMON', 'U1.2 R4.2 R5.1 C6.1')
expect('VCC', 'U4.5 U1.19 R6.1 R7.1 R9.1 R10.1 R14.1 R15.1 R16.1 U3.7 C2.1 C3.1')
// 5 V mode: V33 is an output of the CH552T and must never touch its supply.
expect('V33', 'U1.20 C4.1 R3.1')
expect('CC1', 'J1.6 R1.1')
expect('CC2', 'J1.12 R2.1')
expect('PD_CC1', 'J2.6 U2.4')
expect('PD_CC2', 'J2.12 U2.5')
expect('SDA', 'U1.4 U2.6 R6.2')
expect('SCL', 'U1.5 U2.7 R7.2')
expect('PWM', 'U1.3 U3.1 R13.1')
expect('WAKE', 'U1.1 U3.3 R8.1')
expect('FAULT_N', 'U1.10 U3.4 R9.2')
expect('PHASE', 'U1.9 U3.2')
expect('VREF', 'U3.5 R10.2 R11.1')
expect('IPROPI', 'U3.6 R12.1')
expect('MOTOR_A', 'U3.8 J3.1')
expect('MOTOR_B', 'U3.10 J3.2')
expect('NO_PD', 'U1.7 LED1.2')
expect('CONTRACT', 'U1.8 LED2.2')
expect('DRIVER', 'U1.13 LED3.2')
for (const pin of 'U4.2 U2.8 U2.9 U2.11 U3.9 U3.15 U3.16 U3.17 R5.2 R8.2 R11.2 R12.2 R13.2'.split(' ')) {
  assert.ok(nets.get('GND')?.includes(pin), pin)
}

const ohms = (ref: string) => of('source_component').find(c => c.name === ref).resistance
// Same ADC counts as the 91k/10k divider at 3.3 V that the firmware was written for.
assert.ok(Math.abs((ohms('R4') + ohms('R5')) / ohms('R5') * 4.5 / (10.1 * 3.3) - 1) < 0.02)
assert.ok(Math.abs(4.5 * ohms('R11') / (ohms('R10') + ohms('R11')) - 1.65) < 0.05)
// BOOT must pass 2.4 V against a 15k pull-down in the host.
assert.ok(3.14 * 14.25 / (14.25 + ohms('R3') / 1000) > 2.4)

const files = assemblyFiles(circuit)
assert.equal(files.bom, read('-bom.csv'))
assert.equal(files.cpl, read('-cpl.csv'))
const refs = files.cpl.trim().split('\n').slice(1).map(row => row.split('"')[1])
assert.equal(new Set(refs).size, 38)
assert.deepEqual(snapshot.parts.flatMap(p => p.refs.split(',')).sort(), refs.sort())
for (const item of snapshot.parts) {
  for (const ref of item.refs.split(',')) {
    const part = of('source_component').find(c => c.name === ref)
    assert.equal(part.supplier_part_numbers.jlcpcb[0], item.code, ref)
    assert.equal(part.manufacturer_part_number, item.mpn, ref)
  }
}
console.log('Motor supply separation, control pins, indicators, BOM and placements verified')
