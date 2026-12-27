import { Fragment } from 'react'
import { TYPE_C_31_M_12 } from './imports/C165948'
import { Wiring } from './common'
import { SilkLogo, SilkText } from './silk'
import { Chip, Fet, Pads, Small, model } from './mini-displays'
import { savedRoutes } from './mini-routes'
import { programmerStep } from './panel6-layout'

/**
 * Programmer for the seven other boards of USB-C panel 6. It is a board of its own on that panel.
 *
 * One USB-C cable connects the computer to the boards while they are still
 * on the panel: copper runs from this board through the break-off tabs to every
 * other board. Two USB hubs give every board but Baton its own USB line. A CH32X035
 * programs Marquee, Slate, Ticker and Baton over their debug pins.
 */
export const programmerSize = { width: 41, height: 18.4 }
/** Bare pads on the back, one row for each board. The same lines leave through the tabs on the panel. */
const rows: [label: string, nets: string[]][] = [
  ['SLATE', ['D_DM', 'D_DP', 'D_DIO', 'D_CLK']], ['TICKER', ['F_DM', 'F_DP', 'F_DIO', 'F_CLK']], ['MARQUEE', ['E_DM', 'E_DP', 'E_DIO', 'E_CLK']],
  ['RESET B', ['B_DM', 'B_DP']], ['RESET A', ['A_DM', 'A_DP']], ['MOTOR', ['C_DM', 'C_DP']], ['BATON', ['', '', 'G_DIO', 'G_CLK']],
]
export const outPads: { net: string, x: number, y: number }[] = [
  ...rows.flatMap(([, nets], i) => nets.map((net, k) => ({ net, x: 8.6 + k * 2.1, y: 5.4 - i * 2.1 }))).filter(p => p.net),
  { net: 'VT2', x: 12.8, y: -3 }, { net: 'VT1', x: 14.9, y: -3 }, { net: 'GND', x: 12.8, y: -5.1 },
]

const at: Record<string, [x: number, y: number, rotation?: number]> = {
  J1: [-15.11, 0, 270], D1: [-10.75, 0, 270], R1: [-11.4, 3.3, 90], R2: [-11.4, -3.3, 90], C1: [-11.4, 5.3, 90],
  U2: [-5.6, 3.4, 90], Y2: [-0.15, 3.4, 90], C24: [-0.15, 0.25, 180], C25: [-0.15, 6.55], R3: [-2.95, -0.2, 270], C21: [-6.95, -0.45], C22: [-6.95, -1.65], C23: [-6.95, -2.85],
  U1: [5.4, 3.4, 90], Y1: [10.85, 3.4, 90], C14: [10.85, 0.25, 180], C15: [10.85, 6.55], R4: [8.05, -0.2, 270], C11: [4.05, -0.45], C12: [4.05, -1.65], C13: [4.05, -2.85],
  Q1: [-8.9, -5.1], Q3: [-6.5, -5.1], R11: [-8.9, -6.8], R12: [-6.5, -6.8], C61: [-6.4, -8.3], C63: [-10.38, -4.7, 90], R15: [-8.9, -3.4, 270],
  SW1: [-13.4, -7.4], R6: [-8.6, -8.3], LED1: [-15, 7.6], R7: [-12.2, 7.6],
  U3: [-1.4, -5.6], C31: [1.4, -4.4, 90], C32: [1.4, -6.8, 90],
  U4: [7.2, -6.3, 90], C41: [2.6, -4.4, 90], R8: [2.6, -6.8, 90], R9: [11.8, -7.6, 90], R10: [11.8, -5.1, 90],
  U5: [17.4, -1.2], C51: [15, -1.6, 90], C52: [19.75, -1.4, 90],
  J3: [16.35, 3.4],
  Q2: [14.8, -5.2], Q4: [17.2, -5.2], R13: [14.8, -3.5], R14: [17.2, -6.9], C62: [19.2, -5.3, 90], C64: [13.1, -2.7, 90], R16: [15.2, -6.5],
  R21: [-7.8, 7.7, 90], R23: [-5.4, 7.7, 90], R22: [15.6, 8.2],
}
/** M2 holes. */
const holes: [x: number, y: number][] = [[-18.4, -7.2], [18.5, 7.2]]
const sch: Record<string, [x: number, y: number, rotation?: number]> = {
  J1: [-16, 9], R1: [-17, 5.4, 270], R2: [-15.2, 5.4, 270], D1: [-12, 9], C1: [-10, 5.4, 270],
  U2: [-5.5, 8], Y2: [-6, 2.4], C24: [-8.2, 2, 270], C25: [-3.8, 2, 270], C21: [-2, 2.4, 270], C22: [-0.8, 2.4, 270], C23: [0.4, 2.4, 270], R3: [-9.4, 5, 270],
  U1: [5, 8], Y1: [4.5, 2.4], C14: [2.3, 2, 270], C15: [6.7, 2, 270], C11: [8.2, 2.4, 270], C12: [9.4, 2.4, 270], C13: [10.6, 2.4, 270], R4: [1.4, 5, 270],
  U3: [-14, -4.5], C31: [-17.6, -9, 270], C32: [-16.4, -9, 270], SW1: [-14, -9], R6: [-12, -8.6, 270], R7: [-9.4, -8.6, 270], LED1: [-8, -9],
  U4: [-6, -4.5], C41: [-3.2, -8.6, 270], R8: [-2, -8.6, 270], R9: [-0.8, -8.6, 270], R10: [0.4, -8.6, 270],
  U5: [3.6, -2.4], C51: [1.4, -4.8, 270], C52: [5.8, -4.8, 270],
  Q1: [9, -2], R11: [7.6, -2, 270], Q3: [9, -5.4], R12: [7.6, -6, 270], C61: [10.4, -2.6, 270],
  Q2: [13.2, -2], R13: [11.8, -2, 270], Q4: [13.2, -5.4], R14: [11.8, -6, 270], C62: [14.6, -2.6, 270],
  C63: [6.3, -2, 270], C64: [16.6, -5.8, 270], R15: [7.6, -4, 270], R16: [11.8, -4, 270],
  J3: [17.6, -2.6], R21: [3, -8.6, 270], R22: [4.2, -8.6, 270], R23: [5.4, -8.6, 270],
}
const place = (ref: string) => { const [x, y, r = 0] = at[ref], [schX, schY, schRotation] = sch[ref]; return { pcbX: x, pcbY: y, pcbRotation: r, schX, schY, ...(schRotation ? { schRotation } : {}) } }
const pin = (ref: string, ...p: number[]) => p.map(i => `.${ref} > .pin${i}`)
const G = 'GND', V = 'V3'

/** USB 2.0 hub, four ports. PSELF (pin 18) stays open: a built-in pull-up makes the hub report itself as self-powered. A computer refuses a bus-powered hub behind another bus-powered hub. */
const hubPins = ['OVCUR_N', 'NC2', 'XO', 'XI', 'DM4', 'DP4', 'DM3', 'DP3', 'DM2', 'DP2', 'DM1', 'DP1', 'LED3', 'DMU', 'DPU', 'RESET_N', 'NC17', 'PSELF', 'V5', 'VDD33', 'LED4', 'LED1', 'LED2', 'PWREN_N', 'GND']
const six = [0, 1, 2, 3, 4, 5], step = (i: number) => -1.25 + i * 0.5
const Hub = ({ name }: { name: string }) => <chip name={name} {...place(name)} schWidth={2.6} schHeight={5} manufacturerPartNumber="CH334F" supplierPartNumbers={{ jlcpcb: ['C5187527'] }} cadModel={model('C5187527', 'f4a3249710724deb990f62f343cd4553')}
  noConnect={[2, 13, 16, 17, 18, 21, 22, 23, 24].map(p => `pin${p}`) as any} pinLabels={Object.fromEntries(hubPins.map((n, i) => [`pin${i + 1}`, [n]])) as any}
  pinAttributes={{ pin19: { requiresPower: true }, pin20: { providesPower: true, providesVoltage: 3.3 }, pin25: { requiresGround: true } } as any}
  footprint={<Pads court={[5, 5]} pads={[...six.map(i => [i + 1, step(i), -2, 0.28, 0.7] as any), ...six.map(i => [i + 7, 2, step(i), 0.7, 0.28] as any), ...six.map(i => [i + 13, -step(i), 2, 0.28, 0.7] as any), ...six.map(i => [i + 19, -2, -step(i), 0.7, 0.28] as any), [25, 0, 0, 2.8, 2.8]]} />} />

const Crystal = ({ name }: { name: string }) => <crystal name={name} {...place(name)} frequency="12MHz" loadCapacitance="20pF" pinVariant="four_pin" manufacturerPartNumber="X322512MSB4SI" supplierPartNumbers={{ jlcpcb: ['C9002'] }} cadModel={model('C9002', '02485e56ba8d4732a26526d2983fc729')}
  footprint={<Pads court={[3.8, 3.1]} pads={[[1, -1.1, -0.85, 1.4, 1.2], [2, 1.1, -0.85, 1.4, 1.2], [3, 1.1, 0.85, 1.4, 1.2], [4, -1.1, 0.85, 1.4, 1.2]]} />} />

/** Picks which screen board gets the debug pins: S1 S0 = 00 Slate, 01 Marquee, 10 Ticker, 11 Baton. */
const muxPins = ['IO0', 'IO2', 'IO_COM', 'IO3', 'IO1', 'E_N', 'VEE', 'GND', 'S1', 'S0', 'CK3', 'CK0', 'CK_COM', 'CK1', 'CK2', 'VCC']

export function ProgrammerBoard({ autorouter = savedRoutes('programmer') }: { autorouter?: any }) {
  const wires: Record<string, string[]> = {}
  const add = (net: string, ...p: string[]) => (wires[net] ??= []).push(...p)
  add(G, ...pin('J1', 1, 2, 3, 4, 13, 14), ...pin('D1', 2)); add('VBUS', ...pin('J1', 15, 16), ...pin('D1', 5))
  add('CC1', ...pin('J1', 6)); add('CC2', ...pin('J1', 12)); add('PC_DM', ...pin('J1', 7, 9), ...pin('D1', 1, 6), ...pin('U2', 14)); add('PC_DP', ...pin('J1', 8, 10), ...pin('D1', 3, 4), ...pin('U2', 15))
  for (const [hub, crystal, n] of [['U1', 'Y1', 1], ['U2', 'Y2', 2]] as const) {
    add(G, ...pin(hub, 25), ...pin(crystal, 2, 4)); add('VBUS', ...pin(hub, 19)); add(`V33_${n}`, ...pin(hub, 20)); add(`OVC_${n}`, ...pin(hub, 1)); add(`XO_${n}`, ...pin(hub, 3), ...pin(crystal, 1)); add(`XI_${n}`, ...pin(hub, 4), ...pin(crystal, 3))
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
  add('D_DIO', ...pin('U4', 1)); add('E_DIO', ...pin('U4', 5)); add('F_DIO', ...pin('U4', 2)); add('D_CLK', ...pin('U4', 12)); add('E_CLK', ...pin('U4', 14)); add('F_CLK', ...pin('U4', 15)); add('G_DIO', ...pin('U4', 4)); add('G_CLK', ...pin('U4', 11))
  // Plug for single boards. It shares the lines of Slate, the board that is picked when S0 and S1 are low.
  add(G, ...pin('J3', 1)); add(V, ...pin('J3', 2)); add('D_DIO', ...pin('J3', 3)); add('D_CLK', ...pin('J3', 4))
  // Two switches for the power of the boards. Both are on by default, so every board shows up even before U3 has firmware.
  for (const [p, n, i] of [['Q1', 'Q3', 1], ['Q2', 'Q4', 2]] as const) { add(`GATE${i}`, ...pin(p, 1)); add('VBUS', ...pin(p, 2)); add(`VT${i}`, ...pin(p, 3)); add(`EN${i}`, ...pin(n, 1)); add(G, ...pin(n, 2)) }
  add('BOOT', ...pin('SW1', 1)); add('P_DP', ...pin('SW1', 2)); add('LIT', ...pin('LED1', 1)); add('LAMP', ...pin('LED1', 2))
  for (const i of [1, 2]) add(`PULL${i}`, ...pin(`Q${i + 2}`, 3))
  outPads.forEach(({ net }, i) => add(net, ...pin('J2', i + 1)))
  const used = new Set([1, 21, ...Object.values(mcu)]), power = ['VBUS', V, 'V33_1', 'V33_2', 'VT1', 'VT2'], hidden = { visibility: 'hidden' }
  const small = (name: string, value: string, a: string, b = G) => <Fragment key={name}><Small name={name} value={value} at={place(name)} a={a} b={b} /></Fragment>
  const e = programmerSize.width / 2, t = programmerSize.height / 2, s = programmerStep.h / 2, back = -e + programmerStep.depth
  // The edge steps back at the USB socket, as the socket drawing asks.
  const outline = [[-e, t], [e, t], [e, -t], [-e, -t], [-e, -s], [back, -s], [back, s], [-e, s]].reverse().map(([x, y]) => ({ x, y }))
  return <board name="programmer" width={programmerSize.width} height={programmerSize.height} outline={outline} layers={4} thickness={1.6} fabricatorPreset="jlcpcb_standard"
    minTraceWidth={0.13} minTraceToPadEdgeClearance={0.1} minPadEdgeToPadEdgeClearance={0.13} minViaEdgeToPadEdgeClearance={0.1} minViaHoleDiameter={0.3} minViaPadDiameter={0.45} minViaHoleEdgeToViaHoleEdgeClearance={0.25} minBoardEdgeClearance={0.25} isViaInPadAllowed
    pcbStyle={{ viaHoleDiameter: 0.3, viaPadDiameter: 0.45 }} autorouter={autorouter} schMaxTraceDistance={2} schLayout={{ layoutMode: 'none' }} schStyle={{ defaultPassiveSize: 'xs' }}
    pcbSx={{ '& footprint silkscreentext': hidden, '& capacitor silkscreentext': hidden, '& resistor silkscreentext': hidden } as any} routeRemaining>
    <schematicsheet name="programmer_sheet" displayName="PROGRAMMER / one USB-C for all boards of panel 6">
      <copperpour name="GROUND_PLANE" layer="inner1" connectsTo="net.GND" clearance={0.2} boardEdgeMargin={0.4} />
      {/* The back stays free near the tabs, for the wires to the other boards, and around the screw hole in the corner. */}
      <copperpour name="GROUND" layer="bottom" connectsTo="net.GND" clearance={0.2} outline={[[-16.9, -8.8], [7, -8.8], [7, 6.4], [-11, 6.4], [-11, 5.4], [-19.8, 5.4], [-19.8, -5.7], [-16.9, -5.7]].map(([x, y]) => ({ x, y }))} />
      {holes.map(([x, y], i) => <Fragment key={i}><hole name={`H${i + 1}`} diameter={2.2} pcbX={x} pcbY={y} /><keepout shape="circle" radius={1.4} pcbX={x} pcbY={y} layers={['top', 'inner1', 'inner2', 'bottom']} /></Fragment>)}
      {Object.keys(wires).map(net => <Fragment key={net}><net name={net} isGroundNet={net === G || undefined} isPowerNet={power.includes(net) || undefined} /></Fragment>)}
      <schematictext text="USB-C  /  one cable to the computer" schX={-14} schY={12.6} fontSize={0.4} />
      <schematictext text="Hub 1: resetter A, motor driver, programmer, hub 2" schX={-4.5} schY={12.6} fontSize={0.4} />
      <schematictext text="Hub 2: Slate, Ticker, Marquee, resetter B" schX={6} schY={12.6} fontSize={0.4} />
      <schematictext text="Programmer chip" schX={-14} schY={-0.8} fontSize={0.4} />
      <schematictext text="Board select" schX={-6} schY={-0.8} fontSize={0.4} />
      <schematictext text="3.1 V" schX={3.6} schY={-0.8} fontSize={0.4} />
      <schematictext text="Power for the boards" schX={11} schY={-0.4} fontSize={0.4} />
      <schematictext text="Lines to the boards" schX={0} schY={-10.6} fontSize={0.4} />
      <TYPE_C_31_M_12 name="J1" allowOffBoard pcbX={at.J1[0]} pcbY={at.J1[1]} pcbRotation={at.J1[2]} schX={sch.J1[0]} schY={sch.J1[1]} noConnect={['pin5', 'pin11']}
        pinAttributes={{ pin13: { requiresGround: true }, pin14: { requiresGround: true }, pin15: { providesPower: true, providesVoltage: 5 }, pin16: { providesPower: true, providesVoltage: 5 } }} />
      <Chip name="D1" at={place('D1')} internal={[['pin1', 'pin6'], ['pin3', 'pin4']]} />
      <Hub name="U1" /><Hub name="U2" /><Crystal name="Y1" /><Crystal name="Y2" />
      <Chip name="U3" chip="U1" at={place('U3')} noConnect={Array.from({ length: 21 }, (_, i) => i + 1).filter(p => !used.has(p)).map(p => `pin${p}`)} width={3} height={5} />
      <chip name="U4" {...place('U4')} schWidth={2.4} schHeight={3.6} manufacturerPartNumber="74HC4052PW,118" supplierPartNumbers={{ jlcpcb: ['C5646'] }} cadModel={model('C5646', '534f03d8fe164fbab551f91e5a792e30', 90)}
        pinLabels={Object.fromEntries(muxPins.map((n, i) => [`pin${i + 1}`, [n]])) as any} pinAttributes={{ pin16: { requiresPower: true }, pin8: { requiresGround: true } } as any}
        footprint={<Pads court={[5.4, 7.6]} pads={muxPins.map((_, i) => [i + 1, i < 8 ? -2.275 + i * 0.65 : 2.275 - (i - 8) * 0.65, i < 8 ? -2.87 : 2.87, 0.36, 1.5]) as any} />} />
      <Chip name="U5" chip="U2" at={place('U5')} noConnect={['pin4']} />
      <Fet name="Q1" p at={place('Q1')} /><Fet name="Q2" p at={place('Q2')} /><Fet name="Q3" at={place('Q3')} /><Fet name="Q4" at={place('Q4')} />
      <pushbutton name="SW1" {...place('SW1')} manufacturerPartNumber="TS-1088-AR02016" supplierPartNumbers={{ jlcpcb: ['C720477'] }} cadModel={model('C720477', '2e35dca8e7854ed683469f8d54d1ef17')} footprint={<Pads court={[6, 3.4]} pads={[[1, -2.185, 0, 1.23, 1.86], [2, 2.185, 0, 1.23, 1.86]]} />} />
      <led name="LED1" color="red" {...place('LED1')} manufacturerPartNumber="KT-0603R" supplierPartNumbers={{ jlcpcb: ['C2286'] }} cadModel={model('C2286', '0da0275bf7a84667bce8747a921fb9e3', 180)} footprint={<Pads hints={[['anode', 'pos'], ['cathode', 'neg']]} court={[2.7, 1.2]} pads={[[1, -0.75, 0, 0.8, 0.8], [2, 0.75, 0, 0.8, 0.8]]} />} />
      {/* JST SH, 4 pins, upright. Same plug and pin order as Qwiic cables: ground, 3 V, data, clock. */}
      <connector name="J3" {...place('J3')} noConnect={['pin5', 'pin6']} manufacturerPartNumber="BM04B-SRSS-TB(LF)(SN)" supplierPartNumbers={{ jlcpcb: ['C160390'] }} cadModel={{ ...model('C160390', '9af647057cdd4d60966c8713812af180'), modelOriginPosition: { x: 1.5, y: -0.432, z: 0 } }}
        pinLabels={{ pin1: ['GND'], pin2: ['V3'], pin3: ['IO'], pin4: ['CK'], pin5: ['TAB1'], pin6: ['TAB2'] }} pinAttributes={{ pin1: { requiresGround: true } } as any}
        footprint={<Pads court={[7, 4.4]} pads={[...[0, 1, 2, 3].map(i => [i + 1, i - 1.5, -1.325, 0.6, 1.55] as any), [5, -2.8, 1.2, 1.2, 1.8], [6, 2.8, 1.2, 1.2, 1.8]]} />} />
      {small('R1', '5.1k', 'CC1')}{small('R2', '5.1k', 'CC2')}{small('C1', '1uF', 'VBUS')}
      {[1, 2].map(n => <Fragment key={n}>{small(`C${n}1`, '1uF', 'VBUS')}{small(`C${n}2`, '1uF', `V33_${n}`)}{small(`C${n}3`, '100nF', `V33_${n}`)}{small(`C${n}4`, '33pF/0603', `XO_${n}`)}{small(`C${n}5`, '33pF/0603', `XI_${n}`)}{small(n === 1 ? 'R4' : 'R3', '10k', `V33_${n}`, `OVC_${n}`)}</Fragment>)}
      {small('C31', '100nF', V)}{small('C32', '1uF', V)}{small('R6', '10k', V, 'BOOT')}{small('R7', '1k/0603', V, 'LIT')}
      {/* The CH32X035 needs a pull-up on its debug data pin. */}
      {small('C41', '100nF', V)}{small('R8', '5.1k', V, 'SWDIO')}{small('R9', '10k', 'S0')}{small('R10', '10k', 'S1')}
      {small('C51', '1uF', 'VBUS')}{small('C52', '1uF', V)}
      {small('R11', '100k', 'VBUS', 'GATE1')}{small('R12', '10k', V, 'EN1')}{small('R14', '10k', V, 'EN2')}{small('C61', '1uF', 'VT1')}{small('R13', '100k', 'VBUS', 'GATE2')}{small('C62', '1uF', 'VT2')}
      {/* Slow start: the gates follow the 5 V line at plug-in, so the switches stay off, then open over about a millisecond. The screens come after the other boards. */}
      {small('C63', '1uF', 'VBUS', 'GATE1')}{small('R15', '10k', 'PULL1', 'GATE1')}{small('C64', '1uF', 'VBUS', 'GATE2')}{small('R16', '18k', 'GATE2', 'PULL2')}
      {/* LOADER high, then power on: the CH552T boards start their USB loader. New chips start it on their own. 3.3k gives 2.54 V against the 15k pull-down of the hub (2.4 V in the worst case). The CH552T needs 2.4 V in 5 V mode. */}
      {small('R21', '3.3k', 'LOADER', 'A_DP')}{small('R22', '3.3k', 'LOADER', 'B_DP')}{small('R23', '3.3k', 'LOADER', 'C_DP')}
      <connector name="J2" doNotPlace pcbX={0} pcbY={0} schX={0} schY={-13.4} pinLabels={Object.fromEntries(outPads.map(({ net }, i) => [`pin${i + 1}`, [net]])) as any}
        footprint={<footprint insertionDirection="from_above">
          {outPads.map(({ x, y }, i) => <Fragment key={i}><smtpad layer="bottom" shape="circle" radius={0.6} noSolderPaste portHints={[`pin${i + 1}`]} pcbX={x} pcbY={y} /></Fragment>)}
        </footprint>} />
      {rows.map(([label], i) => <Fragment key={label}><SilkText text={label} side="bottom" x={4.6} y={5.4 - i * 2.1} size={1} /></Fragment>)}
      {['D-', 'D+', 'IO', 'CK'].map((label, k) => <Fragment key={label}><SilkText text={label} side="bottom" x={8.6 + k * 2.1} y={7} size={0.9} /></Fragment>)}
      {([['5V', 12.8, -4.05 + 2.1 - 0.05], ['5V', 14.9, -4.05 + 2.1 - 0.05], ['G', 14.3, -5.1]] as const).map(([label, x, y], i) => <Fragment key={i}><SilkText text={label} side="bottom" x={x} y={y} size={0.9} /></Fragment>)}
      {art.map(([text, side, x, y, size], i) => <Fragment key={i}>{text ? <SilkText text={text} side={side} x={x} y={y} size={size} /> : <SilkLogo side={side} x={x} y={y} size={size} />}</Fragment>)}
      <Wiring nets={wires} />
    </schematicsheet>
  </board>
}
const art: [text: string | null, side: 'top' | 'bottom', x: number, y: number, size: number][] = [
  [null, 'bottom', -6, 3.8, 6], ['PROGRAMMER', 'bottom', -6, -2.6, 1.8], ['USB-C PANEL 6', 'bottom', -6, -5.2, 1.2], ['PROGRAMMER', 'top', 16.4, -8.5, 1], ['BOOT', 'top', -13.4, -5.4, 0.8],
  ['G', 'top', 14.5, 0.75, 0.8], ['3V', 'top', 15.7, 0.75, 0.8], ['IO', 'top', 16.95, 0.75, 0.8], ['CK', 'top', 18.2, 0.75, 0.8],
]
