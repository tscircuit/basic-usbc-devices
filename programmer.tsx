import { Fragment } from 'react'
import { TYPE_C_31_M_12 } from './imports/C165948'
import { Wiring } from './common'
import { SilkLogo, SilkText } from './silk'
import { Chip, Fet, Pads, Small, backPads, minis, model } from './mini-displays'
import { modules } from './panel6-layout'

/**
 * The programmer on the frame of USB-C panel 6.
 *
 * One USB-C cable connects the computer to all six boards while they are still
 * on the panel. Copper runs through the break-off tabs, so there is nothing to
 * plug in or solder. Two USB hubs give every board its own USB line. A CH32X035
 * programs Marquee, Slate and Ticker over their debug pins.
 *
 * All positions are panel positions in mm.
 */
/** Bare pads on the back of the resetter and the motor driver, from their board centres. */
const pads: Record<string, [kind: string, x: number, y: number, ref: string][]> = {
  'resetter-v3': [['VBUS', -6.2, 5.65, 'TP7'], ['GND', 8.15, 8.6, 'TP8'], ['DP', -11.6, 9.4, 'TP9'], ['DM', -9.9, 11.9, 'TP10']],
  motor: [['VBUS', -6.45, -7.5, 'TP3'], ['GND', -9.3, -10.2, 'TP4'], ['DP', -6.2, 0.65, 'TP5'], ['DM', -9.35, -2.95, 'TP6']],
}
export interface Link { tag: string, kind: string, net: string, x: number, y: number, ref: string, pin: number }
/** Every wire from the programmer to a board: its net here, and the back pad it belongs to on that board. */
export const links: Link[] = modules.flatMap(({ name, tag, x, y }) => {
  const mini = minis[name.replace('display-', '') as keyof typeof minis]
  const list = mini ? backPads.map(([net, px, py], i) => [net, px, py - (mini.top + 0.4) / 2, 'J4', i + 1] as const) : pads[name].map(p => [...p, 1] as const)
  return list.map(([kind, px, py, ref, pin]) => ({ tag, kind, ref, pin, x: +(x + px).toFixed(3), y: +(y + py).toFixed(3), net: kind === 'GND' ? 'GND' : kind === 'VBUS' ? (mini ? 'VT2' : 'VT1') : `${tag}_${kind}` }))
})

const at: Record<string, [x: number, y: number, rotation?: number]> = {
  J1: [-44.61, -36, 270], D1: [-40.3, -36, 270], R1: [-41.6, -29.6], R2: [-41.6, -42.4], C1: [-38, -31.6, 90],
  U2: [-29, -35.1, 90], Y2: [-23.55, -35.1, 90], C24: [-23.55, -38.25, 180], C25: [-23.55, -31.95], R3: [-26.3, -38.7, 270], C21: [-30.35, -38.95], C22: [-30.35, -40.15], C23: [-30.35, -41.35],
  U3: [-14.5, -33], C31: [-18.1, -35.4, 90], C32: [-19.3, -35.4, 90], SW1: [-15.5, -40.6], R6: [-15.5, -43.5], LED1: [-9.6, -43.5], R7: [-9.6, -41.7],
  U4: [-3.5, -35.5], C41: [-7.6, -32.6, 90], R8: [-8.8, -32.6, 90], R9: [-5.4, -41.2], R10: [-2.8, -41.2],
  U1: [9, -37.1, 90], Y1: [14.45, -37.1, 90], C14: [14.45, -40.25, 180], C15: [14.45, -33.95], R4: [11.7, -40.7, 270], C11: [7.65, -40.95], C12: [7.65, -42.15], C13: [7.65, -43.35],
  U5: [22.5, -39], C51: [26, -39.6, 90], C52: [19.4, -38.8, 90],
  Q1: [-34.8, -28], Q3: [-32.4, -28], R11: [-34.8, -26.3], R12: [-32.4, -29.7], C61: [-37, -28, 90],
  Q2: [31.2, -38], Q4: [33.6, -38], R13: [31.2, -36.3], R14: [33.6, -39.7], C62: [29, -38, 90],
  R21: [-30.4, -31, 90], R23: [-27.6, -31, 90], R22: [14.2, -31.6],
}
const sch: Record<string, [x: number, y: number, rotation?: number]> = {
  J1: [-16, 9], R1: [-17, 5.4, 270], R2: [-15.2, 5.4, 270], D1: [-12, 9], C1: [-10, 5.4, 270],
  U2: [-5.5, 8], Y2: [-6, 2.4], C24: [-8.2, 2, 270], C25: [-3.8, 2, 270], C21: [-2, 2.4, 270], C22: [-0.8, 2.4, 270], C23: [0.4, 2.4, 270], R3: [-9.4, 5, 270],
  U1: [5, 8], Y1: [4.5, 2.4], C14: [2.3, 2, 270], C15: [6.7, 2, 270], C11: [8.2, 2.4, 270], C12: [9.4, 2.4, 270], C13: [10.6, 2.4, 270], R4: [1.4, 5, 270],
  U3: [-14, -4.5], C31: [-17.6, -9, 270], C32: [-16.4, -9, 270], SW1: [-14, -9], R6: [-12, -8.6, 270], R7: [-9.4, -8.6, 270], LED1: [-8, -9],
  U4: [-6, -4.5], C41: [-3.2, -8.6, 270], R8: [-2, -8.6, 270], R9: [-0.8, -8.6, 270], R10: [0.4, -8.6, 270],
  U5: [3.6, -2.4], C51: [1.4, -4.8, 270], C52: [5.8, -4.8, 270],
  Q1: [9, -2], R11: [7.6, -2, 270], Q3: [9, -5.4], R12: [7.6, -6, 270], C61: [10.4, -2.6, 270],
  Q2: [13.2, -2], R13: [11.8, -2, 270], Q4: [13.2, -5.4], R14: [11.8, -6, 270], C62: [14.6, -2.6, 270],
  R21: [3, -8.6, 270], R22: [4.2, -8.6, 270], R23: [5.4, -8.6, 270],
}
const place = (ref: string) => { const [x, y, r = 0] = at[ref], [schX, schY, schRotation] = sch[ref]; return { pcbX: x, pcbY: y, pcbRotation: r, schX, schY, ...(schRotation ? { schRotation } : {}) } }
const pin = (ref: string, ...p: number[]) => p.map(i => `.${ref} > .pin${i}`)
const G = 'GND', V = 'V3'

/** USB 2.0 hub, four ports. Same chip and wiring as hub.circuit.tsx. */
const hubPins = ['OVCUR_N', 'NC2', 'XO', 'XI', 'DM4', 'DP4', 'DM3', 'DP3', 'DM2', 'DP2', 'DM1', 'DP1', 'LED3', 'DMU', 'DPU', 'RESET_N', 'NC17', 'PSELF', 'V5', 'VDD33', 'LED4', 'LED1', 'LED2', 'PWREN_N', 'GND']
const six = [0, 1, 2, 3, 4, 5], step = (i: number) => -1.25 + i * 0.5
const Hub = ({ name }: { name: string }) => <chip name={name} {...place(name)} schWidth={2.6} schHeight={5} manufacturerPartNumber="CH334F" supplierPartNumbers={{ jlcpcb: ['C5187527'] }} cadModel={model('C5187527', 'f4a3249710724deb990f62f343cd4553')}
  noConnect={[2, 13, 16, 17, 21, 22, 23, 24].map(p => `pin${p}`) as any} pinLabels={Object.fromEntries(hubPins.map((n, i) => [`pin${i + 1}`, [n]])) as any}
  pinAttributes={{ pin19: { requiresPower: true }, pin20: { providesPower: true, providesVoltage: 3.3 }, pin25: { requiresGround: true } } as any}
  footprint={<Pads court={[5, 5]} pads={[...six.map(i => [i + 1, step(i), -2, 0.28, 0.7] as any), ...six.map(i => [i + 7, 2, step(i), 0.7, 0.28] as any), ...six.map(i => [i + 13, -step(i), 2, 0.28, 0.7] as any), ...six.map(i => [i + 19, -2, -step(i), 0.7, 0.28] as any), [25, 0, 0, 2.8, 2.8]]} />} />

const Crystal = ({ name }: { name: string }) => <crystal name={name} {...place(name)} frequency="12MHz" loadCapacitance="20pF" pinVariant="four_pin" manufacturerPartNumber="X322512MSB4SI" supplierPartNumbers={{ jlcpcb: ['C9002'] }} cadModel={model('C9002', '02485e56ba8d4732a26526d2983fc729')}
  footprint={<Pads court={[3.8, 3.1]} pads={[[1, -1.1, -0.85, 1.4, 1.2], [2, 1.1, -0.85, 1.4, 1.2], [3, 1.1, 0.85, 1.4, 1.2], [4, -1.1, 0.85, 1.4, 1.2]]} />} />

/** Picks which screen board gets the debug pins: S1 S0 = 00 Slate, 01 Marquee, 10 Ticker. */
const muxPins = ['IO0', 'IO2', 'IO_COM', 'IO3', 'IO1', 'E_N', 'VEE', 'GND', 'S1', 'S0', 'CK3', 'CK0', 'CK_COM', 'CK1', 'CK2', 'VCC']

/** Free frame around the boards: the block at the bottom and the strips at the sides. */
const ground = [[-49.4, 49.4], [-48.2, 49.4], [-48.2, -24.3], [-8.4, -24.3], [-8.4, -26.9], [10, -26.9], [10, -31.3], [40.1, -31.3], [40.1, -11.1], [48.2, -11.1], [48.2, 49.4], [49.4, 49.4], [49.4, -49.4], [-49.4, -49.4]].map(([x, y]) => ({ x, y }))

/** Goes inside the panel board. On a panel made of subcircuits, boardPin gives the selector of a board's back pad. */
export function Programmer({ boardPin }: { boardPin?: (link: Link) => string }) {
  const wires: Record<string, string[]> = {}
  const add = (net: string, ...p: string[]) => (wires[net] ??= []).push(...p)
  add(G, ...pin('J1', 1, 2, 3, 4, 13, 14), ...pin('D1', 2)); add('VBUS', ...pin('J1', 15, 16), ...pin('D1', 5))
  add('CC1', ...pin('J1', 6)); add('CC2', ...pin('J1', 12)); add('PC_DM', ...pin('J1', 7, 9), ...pin('D1', 1, 6), ...pin('U2', 14)); add('PC_DP', ...pin('J1', 8, 10), ...pin('D1', 3, 4), ...pin('U2', 15))
  for (const [hub, crystal, n] of [['U1', 'Y1', 1], ['U2', 'Y2', 2]] as const) {
    add(G, ...pin(hub, 18, 25), ...pin(crystal, 2, 4)); add('VBUS', ...pin(hub, 19)); add(`V33_${n}`, ...pin(hub, 20)); add(`OVC_${n}`, ...pin(hub, 1)); add(`XO_${n}`, ...pin(hub, 3), ...pin(crystal, 1)); add(`XI_${n}`, ...pin(hub, 4), ...pin(crystal, 3))
  }
  // Hub U2 is on the cable. Its ports: resetter A, motor driver, programmer chip and hub U1. Hub U1: Slate, Ticker, Marquee and resetter B.
  add('A_DM', ...pin('U2', 11)); add('A_DP', ...pin('U2', 12)); add('C_DM', ...pin('U2', 9)); add('C_DP', ...pin('U2', 10)); add('P_DM', ...pin('U2', 7)); add('P_DP', ...pin('U2', 8))
  add('LINK_DM', ...pin('U2', 5), ...pin('U1', 14)); add('LINK_DP', ...pin('U2', 6), ...pin('U1', 15))
  add('D_DM', ...pin('U1', 11)); add('D_DP', ...pin('U1', 12)); add('F_DM', ...pin('U1', 9)); add('F_DP', ...pin('U1', 10)); add('E_DM', ...pin('U1', 7)); add('E_DP', ...pin('U1', 8)); add('B_DM', ...pin('U1', 5)); add('B_DP', ...pin('U1', 6))
  // Programmer chip. PC19 and PC18 are the debug clock and data of the open WCH-Link firmware, PA3 its power switch.
  const mcu = { S0: 2, S1: 3, LAMP: 4, EN2: 5, LOADER: 7, EN1: 8, SWCLK: 14, SWDIO: 16, P_DM: 17, P_DP: 18 }
  for (const [net, p] of Object.entries(mcu)) add(net, ...pin('U3', p))
  add(V, ...pin('U3', 1), ...pin('U4', 16), ...pin('U5', 5)); add(G, ...pin('U3', 21), ...pin('U4', 6, 7, 8), ...pin('U5', 2)); add('VBUS', ...pin('U5', 1, 3))
  add('SWDIO', ...pin('U4', 3)); add('SWCLK', ...pin('U4', 13)); add('S1', ...pin('U4', 9)); add('S0', ...pin('U4', 10))
  add('D_DIO', ...pin('U4', 1)); add('E_DIO', ...pin('U4', 5)); add('F_DIO', ...pin('U4', 2)); add('D_CLK', ...pin('U4', 12)); add('E_CLK', ...pin('U4', 14)); add('F_CLK', ...pin('U4', 15))
  // Two switches for the power of the boards. Both are on by default, so every board shows up even before U3 has firmware.
  for (const [p, n, i] of [['Q1', 'Q3', 1], ['Q2', 'Q4', 2]] as const) { add(`GATE${i}`, ...pin(p, 1), ...pin(n, 3)); add('VBUS', ...pin(p, 2)); add(`VT${i}`, ...pin(p, 3)); add(`EN${i}`, ...pin(n, 1)); add(G, ...pin(n, 2)) }
  add('BOOT', ...pin('SW1', 1)); add('P_DP', ...pin('SW1', 2)); add('LIT', ...pin('LED1', 1)); add('LAMP', ...pin('LED1', 2))
  links.forEach(l => add(l.net, boardPin ? boardPin(l) : `.LINK_${l.tag} > .${l.kind}`))
  const used = new Set([1, 21, ...Object.values(mcu)]), power = ['VBUS', V, 'V33_1', 'V33_2', 'VT1', 'VT2'], hidden = { visibility: 'hidden' }
  const small = (name: string, value: string, a: string, b = G) => <Fragment key={name}><Small name={name} value={value} at={place(name)} a={a} b={b} /></Fragment>
  return <schematicsheet name="programmer_sheet" displayName="PROGRAMMER / one USB-C for the whole panel">
      <copperpour name="GROUND_PLANE" layer="inner1" connectsTo="net.GND" clearance={0.25} outline={ground} />
      <copperpour name="GROUND" layer="bottom" connectsTo="net.GND" clearance={0.25} outline={ground} />
      {Object.keys(wires).map(net => <Fragment key={net}><net name={net} isGroundNet={net === G || undefined} isPowerNet={power.includes(net) || undefined} /></Fragment>)}
      <schematictext text="USB-C  /  one cable to the computer" schX={-14} schY={12.6} fontSize={0.4} />
      <schematictext text="Hub 1: resetter A, motor driver, programmer, hub 2" schX={-4.5} schY={12.6} fontSize={0.4} />
      <schematictext text="Hub 2: Slate, Ticker, Marquee, resetter B" schX={6} schY={12.6} fontSize={0.4} />
      <schematictext text="Programmer chip" schX={-14} schY={-0.8} fontSize={0.4} />
      <schematictext text="Board select" schX={-6} schY={-0.8} fontSize={0.4} />
      <schematictext text="3.1 V" schX={3.6} schY={-0.8} fontSize={0.4} />
      <schematictext text="Power for the boards" schX={11} schY={-0.4} fontSize={0.4} />
      <schematictext text="Wires to the boards" schX={0} schY={-10.6} fontSize={0.4} />
      <TYPE_C_31_M_12 name="J1" allowOffBoard pcbX={at.J1[0]} pcbY={at.J1[1]} pcbRotation={at.J1[2]} schX={sch.J1[0]} schY={sch.J1[1]} noConnect={['pin5', 'pin11']}
        pinAttributes={{ pin13: { requiresGround: true }, pin14: { requiresGround: true }, pin15: { providesPower: true, providesVoltage: 5 }, pin16: { providesPower: true, providesVoltage: 5 } }} />
      <Chip name="D1" at={place('D1')} internal={[['pin1', 'pin6'], ['pin3', 'pin4']]} />
      <Hub name="U1" /><Hub name="U2" /><Crystal name="Y1" /><Crystal name="Y2" />
      <Chip name="U3" chip="U1" at={place('U3')} noConnect={Array.from({ length: 21 }, (_, i) => i + 1).filter(p => !used.has(p)).map(p => `pin${p}`)} width={3} height={5} />
      <chip name="U4" {...place('U4')} schWidth={2.4} schHeight={3.6} manufacturerPartNumber="74HC4052PW,118" supplierPartNumbers={{ jlcpcb: ['C5646'] }} cadModel={model('C5646', '534f03d8fe164fbab551f91e5a792e30', 90)} noConnect={['pin4', 'pin11']}
        pinLabels={Object.fromEntries(muxPins.map((n, i) => [`pin${i + 1}`, [n]])) as any} pinAttributes={{ pin16: { requiresPower: true }, pin8: { requiresGround: true } } as any}
        footprint={<Pads court={[5.4, 7.6]} pads={muxPins.map((_, i) => [i + 1, i < 8 ? -2.275 + i * 0.65 : 2.275 - (i - 8) * 0.65, i < 8 ? -2.87 : 2.87, 0.36, 1.5]) as any} />} />
      <Chip name="U5" chip="U2" at={place('U5')} noConnect={['pin4']} />
      <Fet name="Q1" p at={place('Q1')} /><Fet name="Q2" p at={place('Q2')} /><Fet name="Q3" at={place('Q3')} /><Fet name="Q4" at={place('Q4')} />
      <pushbutton name="SW1" {...place('SW1')} manufacturerPartNumber="TS-1088-AR02016" supplierPartNumbers={{ jlcpcb: ['C720477'] }} cadModel={model('C720477', '2e35dca8e7854ed683469f8d54d1ef17')} footprint={<Pads court={[6, 3.4]} pads={[[1, -2.185, 0, 1.23, 1.86], [2, 2.185, 0, 1.23, 1.86]]} />} />
      <led name="LED1" color="red" {...place('LED1')} manufacturerPartNumber="KT-0603R" supplierPartNumbers={{ jlcpcb: ['C2286'] }} cadModel={model('C2286', '0da0275bf7a84667bce8747a921fb9e3', 180)} footprint={<Pads hints={[['anode', 'pos'], ['cathode', 'neg']]} court={[2.7, 1.2]} pads={[[1, -0.75, 0, 0.8, 0.8], [2, 0.75, 0, 0.8, 0.8]]} />} />
      {small('R1', '5.1k', 'CC1')}{small('R2', '5.1k', 'CC2')}{small('C1', '1uF', 'VBUS')}
      {[1, 2].map(n => <Fragment key={n}>{small(`C${n}1`, '1uF', 'VBUS')}{small(`C${n}2`, '1uF', `V33_${n}`)}{small(`C${n}3`, '100nF', `V33_${n}`)}{small(`C${n}4`, '33pF/0603', `XO_${n}`)}{small(`C${n}5`, '33pF/0603', `XI_${n}`)}{small(n === 1 ? 'R4' : 'R3', '10k', `V33_${n}`, `OVC_${n}`)}</Fragment>)}
      {small('C31', '100nF', V)}{small('C32', '1uF', V)}{small('R6', '10k', V, 'BOOT')}{small('R7', '1k/0603', V, 'LIT')}
      {/* The CH32X035 needs a pull-up on its debug data pin. */}
      {small('C41', '100nF', V)}{small('R8', '5.1k', V, 'SWDIO')}{small('R9', '10k', 'S0')}{small('R10', '10k', 'S1')}
      {small('C51', '1uF', 'VBUS')}{small('C52', '1uF', V)}
      {small('R11', '100k', 'VBUS', 'GATE1')}{small('R12', '10k', V, 'EN1')}{small('R14', '10k', V, 'EN2')}{small('C61', '1uF', 'VT1')}{small('R13', '100k', 'VBUS', 'GATE2')}{small('C62', '1uF', 'VT2')}
      {/* LOADER high, then power on: the CH552T boards start their USB loader. New chips start it on their own. */}
      {small('R21', '10k', 'LOADER', 'A_DP')}{small('R22', '10k', 'LOADER', 'B_DP')}{small('R23', '10k', 'LOADER', 'C_DP')}
      {/* Stand-ins for the back pads of the boards. The real boards replace them when the panel is put together. */}
      {!boardPin && modules.map(({ tag }, i) => <Fragment key={tag}><chip name={`LINK_${tag}`} doNotPlace pcbX={0} pcbY={0} schX={-13 + i * 5} schY={-13} schWidth={1.6} schHeight={1.6}
        pinLabels={Object.fromEntries(links.filter(l => l.tag === tag).map((l, n) => [`pin${n + 1}`, [l.kind]])) as any}
        footprint={<footprint>{links.filter(l => l.tag === tag).map((l, n) => <Fragment key={n}><smtpad layer="bottom" shape="circle" radius={0.7} pcbX={l.x} pcbY={l.y} portHints={[`pin${n + 1}`]} /></Fragment>)}</footprint>} /></Fragment>)}
      {art.map(([text, side, x, y, size], i) => <Fragment key={i}>{text ? <SilkText text={text} side={side} x={x} y={y} size={size} /> : <SilkLogo side={side} x={x} y={y} size={size} />}</Fragment>)}
      <Wiring nets={wires} />
    </schematicsheet>
}
const art: [text: string | null, side: 'top' | 'bottom', x: number, y: number, size: number][] = [
  [null, 'top', 44.6, -35, 5], ['PROGRAMMER', 'top', 41, -40.6, 1.8], ['PLUG IN ONE USB-C CABLE HERE', 'top', -30, -47.4, 1.4], ['IT REACHES ALL 6 BOARDS', 'top', 0, -47.4, 1.4], ['BOOT', 'top', -20.6, -40.6, 1],
  [null, 'bottom', 0, -36, 9], ['PROGRAMMER', 'bottom', -22, -36, 3],
]
