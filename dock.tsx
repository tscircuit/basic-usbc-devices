import { Fragment } from 'react'
import { TYPE_C_31_M_12 } from './imports/C165948'
import { Wiring } from './common'
import { savedRoutes } from './mini-routes'
import { SilkLogo, SilkText } from './silk'
import { Chip, Fet, Pads, Small, dockPads, minis, model } from './mini-displays'
import { modules } from './panel6'

/**
 * Dock: the programmer for USB-C panel 6.
 *
 * The panel lies on top, parts facing up. Spring pins touch the bare pads on the
 * back of all six boards. One USB-C cable then connects every board to the
 * computer through two USB hubs. A CH32X035 programs Marquee, Slate and Ticker
 * over their debug pins.
 *
 * Positions are panel positions in mm, seen from above, so a pin and its pad
 * have the same x and y.
 */
export const dockArea = { left: -39.5, right: 39.5, bottom: -44.6, top: 33 }
const X0 = (dockArea.left + dockArea.right) / 2, Y0 = (dockArea.bottom + dockArea.top) / 2
/** Bare pads on the back of the resetter and the motor driver, from their board centres. */
const pads: Record<string, [kind: string, x: number, y: number][]> = {
  'resetter-v3': [['VBUS', -6.2, 5.65], ['GND', 8.15, 8.6], ['DP', -0.55, 2.9], ['DM', 2.85, 4.95]],
  motor: [['VBUS', -6.45, -7.5], ['GND', -9.3, -10.2], ['DP', -6.2, 0.65], ['DM', -9.35, -2.95]],
}
export const boardNames: Record<string, string> = { A: 'RESETTER', B: 'RESETTER', C: 'MOTOR', D: 'SLATE', E: 'MARQUEE', F: 'TICKER' }
/** Every spring pin: which board it touches, the net on that board, the net here and the position. */
export const springPins = modules.flatMap(({ name, tag, x, y }) => {
  const mini = minis[name.replace('display-', '') as keyof typeof minis]
  const list = mini ? dockPads.map(([net, px, py]) => [net, px, py - (mini.top + 0.4) / 2] as [string, number, number]) : pads[name]
  return list.map(([kind, px, py]) => ({ tag, kind, x: +(x + px).toFixed(3), y: +(y + py).toFixed(3), net: kind === 'GND' ? 'GND' : kind === 'VBUS' ? (mini ? 'VT2' : 'VT1') : `${tag}_${kind}` }))
})
/** M2 screws. The first four go up through holes in the panel and line it up. The last two hold 4 mm spacers under its rail. */
export const guides: [number, number][] = [[-34.4, 29.9], [34.4, 29.9], [-3.9, -18.5], [8.3, -18.5]]
export const supports: [number, number][] = [[-36.5, -40.2], [36.5, -40.2]]

const at: Record<string, [x: number, y: number, rotation?: number]> = {
  D1: [14.05, -35.3], R1: [7.6, -37.4], R2: [20.5, -37.4], C1: [8.4, -33.6],
  U2: [14.05, -20.05, 180], Y2: [14.05, -14.6, 180], C21: [17.9, -21.4, 90], C22: [19.1, -21.4, 90], C23: [20.3, -21.4, 90], C24: [17.2, -14.6, 270], C25: [10.9, -14.6, 90], R3: [17.6, -17.4],
  U1: [-4.95, 10.05, 180], Y1: [-4.95, 15.5, 180], C11: [-1.1, 8.7, 90], C12: [0.1, 8.7, 90], C13: [1.3, 8.7, 90], C14: [-1.8, 15.5, 270], C15: [-8.1, 15.5, 90], R4: [-1.4, 12.7],
  U3: [-15, -3], C31: [-18.6, -5.4, 90], C32: [-19.8, -5.4, 90], SW1: [-24.5, 1.5], R6: [-24.5, -1.4], LED1: [-24.5, 5.2], R7: [-24.5, 6.9],
  U4: [-3.5, -5.5], C41: [-9.2, -8.2, 90], R8: [-9.6, -5.6], R9: [-8.2, -11.2], R10: [-5.6, -11.2],
  U5: [22.5, -14], C51: [26, -14.6, 90], C52: [19.4, -13.8, 90],
  Q1: [3.2, 0.4], Q3: [5.6, 0.4], R11: [3.2, 2.1], R12: [5.6, -1.3], C61: [1, 0.4, 90],
  Q2: [11.2, 0.4], Q4: [13.6, 0.4], R13: [11.2, 2.1], R14: [13.6, -1.3], C62: [9, 0.4, 90],
  R21: [-20.5, 17.6], R22: [18.4, 17.6], R23: [-28.5, -10.5],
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
const place = (ref: string) => { const [x, y, r = 0] = at[ref], [schX, schY, schRotation] = sch[ref]; return { pcbX: x - X0, pcbY: y - Y0, pcbRotation: r, schX, schY, ...(schRotation ? { schRotation } : {}) } }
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

export function Dock({ autorouter = savedRoutes('dock') }: { autorouter?: any }) {
  const wires: Record<string, string[]> = {}
  const add = (net: string, ...p: string[]) => (wires[net] ??= []).push(...p)
  add(G, ...pin('J1', 1, 2, 3, 4, 13, 14), ...pin('D1', 2)); add('VBUS', ...pin('J1', 15, 16), ...pin('D1', 5))
  add('CC1', ...pin('J1', 6)); add('CC2', ...pin('J1', 12)); add('PC_DM', ...pin('J1', 7, 9), ...pin('D1', 1, 6), ...pin('U2', 14)); add('PC_DP', ...pin('J1', 8, 10), ...pin('D1', 3, 4), ...pin('U2', 15))
  for (const [hub, crystal, n] of [['U1', 'Y1', 1], ['U2', 'Y2', 2]] as const) {
    add(G, ...pin(hub, 18, 25), ...pin(crystal, 2, 4)); add('VBUS', ...pin(hub, 19)); add(`V33_${n}`, ...pin(hub, 20)); add(`OVC_${n}`, ...pin(hub, 1)); add(`XO_${n}`, ...pin(hub, 3), ...pin(crystal, 1)); add(`XI_${n}`, ...pin(hub, 4), ...pin(crystal, 3))
  }
  // Hub U2 is on the cable. Its ports: Slate, hub U1, Marquee and Ticker. Hub U1: motor driver, programmer chip and the two resetters.
  add('D_DM', ...pin('U2', 11)); add('D_DP', ...pin('U2', 12)); add('LINK_DM', ...pin('U2', 9), ...pin('U1', 14)); add('LINK_DP', ...pin('U2', 10), ...pin('U1', 15))
  add('E_DM', ...pin('U2', 7)); add('E_DP', ...pin('U2', 8)); add('F_DM', ...pin('U2', 5)); add('F_DP', ...pin('U2', 6))
  add('C_DM', ...pin('U1', 11)); add('C_DP', ...pin('U1', 12)); add('P_DM', ...pin('U1', 9)); add('P_DP', ...pin('U1', 10))
  add('A_DM', ...pin('U1', 7)); add('A_DP', ...pin('U1', 8)); add('B_DM', ...pin('U1', 5)); add('B_DP', ...pin('U1', 6))
  // Programmer chip. PC19 and PC18 are the debug clock and data of the open WCH-Link firmware, PA3 its power switch.
  const mcu = { S0: 2, S1: 3, LAMP: 4, EN2: 5, LOADER: 7, EN1: 8, SWCLK: 14, SWDIO: 16, P_DM: 17, P_DP: 18 }
  for (const [net, p] of Object.entries(mcu)) add(net, ...pin('U3', p))
  add(V, ...pin('U3', 1), ...pin('U4', 16), ...pin('U5', 5)); add(G, ...pin('U3', 21), ...pin('U4', 6, 7, 8), ...pin('U5', 2)); add('VBUS', ...pin('U5', 1, 3))
  add('SWDIO', ...pin('U4', 3)); add('SWCLK', ...pin('U4', 13)); add('S1', ...pin('U4', 9)); add('S0', ...pin('U4', 10))
  add('D_DIO', ...pin('U4', 1)); add('E_DIO', ...pin('U4', 5)); add('F_DIO', ...pin('U4', 2)); add('D_CLK', ...pin('U4', 12)); add('E_CLK', ...pin('U4', 14)); add('F_CLK', ...pin('U4', 15))
  // Two switches for the power of the boards. Both are on by default, so every board shows up even before U3 has firmware.
  for (const [p, n, i] of [['Q1', 'Q3', 1], ['Q2', 'Q4', 2]] as const) { add(`GATE${i}`, ...pin(p, 1), ...pin(n, 3)); add('VBUS', ...pin(p, 2)); add(`VT${i}`, ...pin(p, 3)); add(`EN${i}`, ...pin(n, 1)); add(G, ...pin(n, 2)) }
  add('BOOT', ...pin('SW1', 1)); add('P_DP', ...pin('SW1', 2)); add('LIT', ...pin('LED1', 1)); add('LAMP', ...pin('LED1', 2))
  springPins.forEach((s, i) => add(s.net, ...pin(`P${i + 1}`, 1)))
  const used = new Set([1, 21, ...Object.values(mcu)]), power = ['VBUS', V, 'V33_1', 'V33_2', 'VT1', 'VT2'], hidden = { visibility: 'hidden' }
  const small = (name: string, value: string, a: string, b = G) => <Fragment key={name}><Small name={name} value={value} at={place(name)} a={a} b={b} /></Fragment>
  return <board name="dock" isViaInPadAllowed routeRemaining width={dockArea.right - dockArea.left} height={dockArea.top - dockArea.bottom} layers={4} thickness={1.6} fabricatorPreset="jlcpcb_standard"
    minTraceWidth={0.15} minTraceToPadEdgeClearance={0.1} minPadEdgeToPadEdgeClearance={0.13} minViaEdgeToPadEdgeClearance={0.1} minViaHoleDiameter={0.3} minViaPadDiameter={0.45} minViaHoleEdgeToViaHoleEdgeClearance={0.25} minBoardEdgeClearance={0.3}
    pcbStyle={{ viaHoleDiameter: 0.3, viaPadDiameter: 0.45 }} autorouter={autorouter} schMaxTraceDistance={2} schLayout={{ layoutMode: 'none' }} schStyle={{ defaultPassiveSize: 'xs' }}
    pcbSx={{ '& footprint silkscreentext': hidden, '& capacitor silkscreentext': hidden, '& resistor silkscreentext': hidden } as any}>
    <schematicsheet name="sheet" displayName="DOCK / programmer for USB-C panel 6">
      <copperpour name="GROUND_PLANE" layer="inner1" connectsTo="net.GND" clearance={0.2} boardEdgeMargin={0.5} />
      <copperpour name="GROUND" layer="bottom" connectsTo="net.GND" clearance={0.2} boardEdgeMargin={0.5} />
      {[...new Set([...Object.keys(wires)])].map(net => <Fragment key={net}><net name={net} isGroundNet={net === G || undefined} isPowerNet={power.includes(net) || undefined} /></Fragment>)}
      {[...guides, ...supports].map(([x, y], i) => <Fragment key={i}><hole name={`H${i + 1}`} diameter={2.2} pcbX={x - X0} pcbY={y - Y0} /><keepout shape="circle" radius={2.4} pcbX={x - X0} pcbY={y - Y0} layers={['top', 'inner1', 'inner2', 'bottom']} /></Fragment>)}
      <schematictext text="USB-C  /  one cable to the computer" schX={-14} schY={12.6} fontSize={0.4} />
      <schematictext text="Hub 1: Slate, Marquee, Ticker, hub 2" schX={-4.5} schY={12.6} fontSize={0.4} />
      <schematictext text="Hub 2: motor driver, both resetters, programmer" schX={6} schY={12.6} fontSize={0.4} />
      <schematictext text="Programmer chip" schX={-14} schY={-0.8} fontSize={0.4} />
      <schematictext text="Board select" schX={-6} schY={-0.8} fontSize={0.4} />
      <schematictext text="3.1 V" schX={3.6} schY={-0.8} fontSize={0.4} />
      <schematictext text="Power for the boards" schX={11} schY={-0.4} fontSize={0.4} />
      <schematictext text="Spring pins to the panel" schX={0} schY={-10.6} fontSize={0.4} />
      <TYPE_C_31_M_12 name="J1" allowOffBoard pcbX={14.05 - X0} pcbY={-45 + 5.39 - Y0} schX={sch.J1[0]} schY={sch.J1[1]} noConnect={['pin5', 'pin11']}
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
      {springPins.map((s, i) => <Fragment key={i}><chip name={`P${i + 1}`} pcbX={s.x - X0} pcbY={s.y - Y0} schX={-16 + (i % 15) * 2.3} schY={-11.8 - Math.floor(i / 15) * 1.6} schWidth={0.6} schHeight={0.4} manufacturerPartNumber="BWCD-L5.0W2.0H2.5" supplierPartNumbers={{ jlcpcb: ['C2826549'] }} cadModel={model('C2826549', '9cf0ee40749c486189cbcfa93967d3b0')}
        pinLabels={{ pin1: [`${s.tag}_${s.kind}`] } as any} footprint={<footprint><smtpad shape="circle" radius={1.15} pcbX={0} pcbY={0} portHints={['pin1']} /><courtyardcircle radius={1.29} pcbX={0} pcbY={0} /></footprint>} /></Fragment>)}
      {dockArt.map(([text, side, x, y, size], i) => <Fragment key={i}>{text ? <SilkText text={text} side={side} x={x - X0} y={y - Y0} size={size} /> : <SilkLogo side={side} x={x - X0} y={y - Y0} size={size} />}</Fragment>)}
      <Wiring nets={wires} />
    </schematicsheet>
  </board>
}
const dockArt: [text: string | null, side: 'top' | 'bottom', x: number, y: number, size: number][] = [
  [null, 'top', -30, -32, 6], ['DOCK', 'top', -19.5, -31.2, 4], ['PROGRAMMER FOR PANEL 6', 'top', -13.6, -35.2, 1.5], ['LAY THE PANEL ON TOP, PARTS UP', 'top', -15.6, -38.2, 1.2],
  ['RESETTER A', 'top', -22, 29, 1.4], ['RESETTER B', 'top', 17, 29, 1.4], ['MOTOR', 'top', -28.4, -17.6, 1.4], ['SLATE', 'top', 2.2, -20.8, 1.2], ['MARQUEE', 'top', 29.1, -4.9, 1.4], ['TICKER', 'top', 31.2, -30.1, 1.4], ['BOOT', 'top', -24.5, 3.6, 1],
  [null, 'bottom', 0, 6, 14], ['DOCK', 'bottom', 0, -7, 5], ['PROGRAMMER FOR USB-C PANEL 6', 'bottom', 0, -11.5, 1.8],
]
export default () => <Dock />
