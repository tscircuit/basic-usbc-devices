import { Fragment } from 'react'
import { TYPE_C_31_M_12 } from './imports/C165948'
import { Wiring } from './common'
import { savedRoutes } from './mini-routes'
import { SilkLogo, SilkText } from './silk'

/**
 * USB-C boards for the four small BuyDisplay screens in order 100104548.
 *
 * Every part sits on one side. The screen lies on the empty side and hides the
 * board. The three colour screens have solder tails: the tail folds under the
 * screen and is soldered to pads on the screen side. The OLED tail wraps over
 * the top edge into a top-contact ZIF socket.
 *
 * Positions are in mm. y = 0 is the mouth of the USB-C socket.
 * Views are from the parts side, so left and right are swapped for the screen.
 */
type Spot = [x: number, y: number, rotation?: number]
export interface Mini {
  id: string, title: string, part: string, controller: string
  width: number, top: number
  screen: { width: number, height: number, thickness: number, bottom: number }
  holes: [number, number][]
  /** Net on each cable pin, pin 1 first. */
  cable: (string | null)[]
  /** Solder tail: pad pitch, pad size, centre y, and side of pin 1. */
  tail?: { pitch: number, width: number, length: number, y: number, pin1: 'left' | 'right', /** Print the 1 beside pad 1, not above it. */ markBeside?: boolean }
  /** CH32X035 pin for each screen signal. */
  mcu: Record<string, number>
  at: Record<string, Spot>
  highSideBacklight?: boolean, oled?: boolean
  service: { y: number, pitch: number }
  /** Printing: [text, or null for the tscircuit logo, side, x, y, size], from the board centre. */
  art: [text: string | null, side: 'top' | 'bottom', x: number, y: number, size: number][]
}
const G = 'GND', V = 'V3'
const spi = { BL: 4, RST: 5, CS: 6, SCK: 7, DC: 8, SDA: 9 }
// The two narrow boards share one layout. Only the tail and backlight differ.
const narrow: Record<string, Spot> = {
  D1: [0, 9.75], R1: [-1.6, 9.5, 90], R2: [1.6, 9.5, 90], C1: [-3.15, 9.05], C2: [-3.15, 10.2], C4: [4.85, 9.6, 90], R3: [3.15, 9.05],
  U2: [-3.7, 12.95, 90], U1: [0.05, 14.7, 180], C3: [2.6, 12.9, 90], Q1: [4.4, 11.6, 180], R4: [4.3, 13.05], R5: [4.3, 14.2],
}
export const minis: Record<'marquee' | 'tile' | 'baton' | 'speck', Mini> = {
  marquee: {
    id: 'marquee', title: '1.54 inch OLED', part: 'ER-OLED015-2W', controller: 'SSD1309, 8-bit 8080 bus', width: 28.6, top: 17.2,
    screen: { width: 42.04, height: 27.22, thickness: 1.45, bottom: 0 }, holes: [[-12.4, 14.9], [12.4, 14.9]],
    // BS1 = BS2 = 1 selects the 8080 bus. It is the fastest link the SSD1309 has.
    cable: [G, G, G, null, V, V, V, 'CS', 'RST', 'DC', 'WR', 'RD', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'IREF', 'VCOMH', 'VCC', G],
    // PA0..PA7 are the data bus, so one port write moves a whole byte.
    mcu: { D0: 2, D1: 3, D2: 4, D3: 5, D4: 6, D5: 7, D6: 8, D7: 9, CS: 10, RST: 11, DC: 12, WR: 13, RD: 15, EN: 19 },
    at: {
      J2: [0, 11.5, 180], U1: [-9.6, 5.9, 180], D1: [-6.45, 7.1], U2: [-7.4, 2.05], C1: [-10.6, 2.9], R1: [-10.6, 1.7], C3: [-6.7, 4.2], C2: [-12.7, 2.9], R2: [-12.7, 1.7], R3: [-12.9, 4.4], C4: [-12.9, 5.6],
      U3: [7.6, 6.3], L1: [7.3, 2.5], D2: [11.3, 1.5], C5: [11.6, 3.5], C6: [11.5, 5.3], R7: [10.7, 6.8], R8: [12.8, 6.8], C7: [11, 8.1], R6: [10.6, 10.2], R9: [12.9, 8.1],
    }, oled: true, service: { y: 8.6, pitch: 1.9 }, art: [
      [null, 'top', -12, 2.8, 3.6], ['MARQUEE', 'top', 11.5, 4, 1], [null, 'bottom', 9.5, 1, 5], ['MARQUEE', 'bottom', 9.3, -5.1, 1.7], ['ER-OLED015-2W', 'bottom', 3.8, -3.7, 1.2],
    ],
  },
  tile: {
    id: 'tile', title: '0.85 inch 128 x 128', part: 'ER-TFT0.85-1', controller: 'GC9107, 4-wire SPI', width: 17, top: 14,
    screen: { width: 17.58, height: 20.82, thickness: 1.46, bottom: 0 }, holes: [[-6.75, 3.4], [6.75, 3.4]],
    cable: [G, 'LEDK', 'LEDA', V, G, G, 'DC', 'CS', 'SCK', 'SDA', 'RST', G],
    // The pads sit between the two rows of USB shell tabs.
    tail: { pitch: 0.7, width: 0.4, length: 1.9, y: 4.65, pin1: 'right', markBeside: true }, mcu: spi,
    at: {
      D1: [1.9, 9.8], U1: [-2.2, 10.85, 180], C3: [0.35, 10, 90], R1: [-6.8, 6.4], R2: [6.8, 6.4], C1: [6.8, 7.7], U2: [6.4, 10.8, 180], C2: [2.2, 12.1], R3: [-6.8, 7.7],
      Q1: [-5.4, 9.7, 180], R4: [-7.3, 9.9, 90], R5: [-5.3, 12.1], C4: [-7.4, 12.1],
    }, service: { y: 9.5, pitch: 1.9 }, art: [
      ['TILE', 'top', 6.2, 5.9, 1.7], [null, 'bottom', -6.6, -0.9, 2.8], ['TILE', 'bottom', 0, -5.5, 1.7], ['ER-TFT0.85-1', 'bottom', 4.1, 5.2, 1],
    ],
  },
  baton: {
    id: 'baton', title: '0.72 inch 60 x 160', part: 'ER-TFT0.72-2', controller: 'GC9D01, 4-wire SPI', width: 11, top: 18.2,
    screen: { width: 8.52, height: 21.69, thickness: 1.47, bottom: 0.4 }, holes: [[-3.8, 16.5], [3.8, 16.5]],
    cable: ['SDA', 'SCK', 'DC', 'RST', 'CS', G, V, 'LEDA', 'LEDK', G],
    tail: { pitch: 0.7, width: 0.4, length: 2.1, y: 11.2, pin1: 'right' }, mcu: { ...spi, BL: 3 }, at: { ...narrow, D1: [0, 9.8], C4: [4.85, 9.45, 90], Q1: [4.4, 11.5, 180], R4: [4.4, 12.9], R5: [4.4, 14.1] }, service: { y: 13.9, pitch: 1.75 }, art: [
      ['BATON', 'top', 0, 8.2, 1.2], [null, 'bottom', 0, -5.6, 4], ['BATON', 'bottom', 0, -1.7, 1.7], ['TFT0.72-2', 'bottom', 1.2, -0.6, 1],
    ],
  },
  speck: {
    id: 'speck', title: '0.42 inch 96 x 54', part: 'ER-TFT0.42-1', controller: 'ST7735P3, 4-wire SPI', width: 11.9, top: 18.6,
    screen: { width: 12.32, height: 12.1, thickness: 1.5, bottom: 6.6 }, holes: [[-4.25, 16.9], [4.25, 16.9]],
    // The LED cathode is tied to ground inside the screen, so Q2 switches the anode.
    cable: [null, null, null, null, 'LEDA', G, V, null, 'CS', 'RST', 'DC', 'SCK', 'SDA', null, null, null],
    tail: { pitch: 0.65, width: 0.36, length: 1.9, y: 11.1, pin1: 'left' }, mcu: spi, highSideBacklight: true,
    at: { ...narrow, C1: [-3.6, 9.05], C2: [-3.6, 10.2], U2: [-4.05, 12.95, 90], U1: [-0.3, 14.9, 180], C3: [2.2, 12.6, 90], R3: [3.6, 9.05], C4: [3.6, 10.15], Q2: [4.75, 11.5, 180], R6: [3.35, 12.7, 90], Q1: [4.75, 13.1, 180], R4: [4.7, 14.45], R5: [2.75, 14.6] }, service: { y: 14.2, pitch: 1.85 }, art: [
      ['SPECK', 'top', 0, 8.3, 1.3], [null, 'bottom', 0, -5.4, 4], ['SPECK', 'bottom', 0, -1.9, 1.7], ['TFT0.42-1', 'bottom', 0.2, -8.2, 1.2],
    ],
  },
}

const model = (sku: string, uuid: string, rotation = 0, y = 0, z = 0) => {
  const url = `https://modelcdn.tscircuit.com/easyeda_models/assets/${sku}`
  return { objUrl: `${url}.obj?uuid=${uuid}`, stepUrl: `${url}.step?uuid=${uuid}`, pcbRotationOffset: rotation, modelOriginPosition: { x: 0, y, z } } as any
}
type Pad = [pin: number, x: number, y: number, width: number, height: number]
const Pads = ({ pads, hints, court: [w, h, dy = 0] }: { pads: Pad[], hints?: string[][], court: [number, number, number?] }) => <footprint>
  {pads.map(([pin, x, y, width, height]) => <Fragment key={pin}><smtpad shape="rect" portHints={[`pin${pin}`, ...(hints?.[pin - 1] ?? [])]} pcbX={x} pcbY={y} width={width} height={height} /></Fragment>)}
  <courtyardrect width={w} height={h} pcbY={dy} />
</footprint>
/** Land patterns from the EasyEDA part of each SKU, mm. */
const chips = {
  U1: {
    mpn: 'CH32X035F8U6', sku: 'C42442062', cad: model('C42442062', '71760926877f42c6b0f5954e672bfe89', 270), court: [3.9, 3.9],
    names: ['VDD', 'PA0', 'PA1', 'PA2', 'PA3', 'PA4', 'PA5', 'PA6', 'PA7', 'PB0', 'PB1', 'PB3', 'PB11', 'PC18_DIO', 'PB12', 'PC19_DCK', 'PC16_UDM', 'PC17_UDP', 'PC14', 'PC15', 'GND'],
    pads: [
      ...[0, 1, 2, 3, 4].map(i => [i + 1, -1.4, 0.8 - i * 0.4, 0.6, 0.2] as Pad), ...[0, 1, 2, 3, 4].map(i => [i + 6, -0.8 + i * 0.4, -1.4, 0.2, 0.6] as Pad),
      ...[0, 1, 2, 3, 4].map(i => [i + 11, 1.4, -0.8 + i * 0.4, 0.6, 0.2] as Pad), ...[0, 1, 2, 3, 4].map(i => [i + 16, 0.8 - i * 0.4, 1.4, 0.2, 0.6] as Pad), [21, 0, 0, 1.7, 1.7] as Pad],
  },
  // 3.0 V keeps the rail under the 3.3 V limit of every screen, tolerance included.
  U2: { mpn: 'XC6206P302MR', sku: 'C5148691', cad: model('C5148691', 'cefd4596db214da394d9632b2b88f8f2', 90), court: [3.4, 3.2], names: ['VSS', 'VOUT', 'VIN'], pads: [[1, 1.1, -0.95, 1.04, 0.53], [2, 1.1, 0.95, 1.04, 0.53], [3, -1.1, 0, 1.04, 0.53]] as Pad[] },
  U3: { mpn: 'SX1308', sku: 'C78162', cad: model('C78162', '229b69761e2c45dba6a83d8866dec72d', 90), court: [3.3, 3.7], names: ['SW', 'GND', 'FB', 'EN', 'VIN', 'NC'], pads: ([[-0.95, -1.15], [0, -1.15], [0.95, -1.15], [0.95, 1.15], [0, 1.15], [-0.95, 1.15]] as const).map(([x, y], i) => [i + 1, x, y, 0.53, 1.07] as Pad) },
  D1: { mpn: 'USBLC6-2P6', sku: 'C2827693', cad: model('C2827693', '2f83ac3d23f34d74addd6042b9238491', 90), court: [1.9, 2.2], names: ['IO1', 'GND', 'IO2', 'IO2B', 'VBUS', 'IO1B'], pads: ([[-0.5, -0.75], [0, -0.75], [0.5, -0.75], [0.5, 0.75], [0, 0.75], [-0.5, 0.75]] as const).map(([x, y], i) => [i + 1, x, y, 0.3, 0.5] as Pad) },
} as const
type Place = { pcbX: number, pcbY: number, pcbRotation: number, schX: number, schY: number }
function Chip({ name, at, noConnect, internal, width, height }: { name: keyof typeof chips, at: Place, noConnect?: string[], internal?: any, width?: number, height?: number }) {
  const { mpn, sku, cad, court, names, pads } = chips[name]
  const power = { VDD: { requiresPower: true }, VIN: { requiresPower: true }, VBUS: { requiresPower: true }, VOUT: { providesPower: true, providesVoltage: 3 }, GND: { requiresGround: true }, VSS: { requiresGround: true } } as Record<string, any>
  return <chip name={name} {...at} pinAttributes={Object.fromEntries(names.flatMap((n, i) => power[n] ? [[`pin${i + 1}`, power[n]]] : [])) as any} schWidth={width} schHeight={height} manufacturerPartNumber={mpn} supplierPartNumbers={{ jlcpcb: [sku] }} cadModel={cad} noConnect={noConnect as any} internallyConnectedPins={internal}
    pinLabels={Object.fromEntries(names.map((n, i) => [`pin${i + 1}`, [n]])) as any} footprint={<Pads pads={pads as any} court={court as any} />} />
}

/** CJ3134K and CJ3139K, SOT-723: 1 gate, 2 source, 3 drain. */
function Fet({ name, p, at, ...rest }: { name: string, p?: boolean, at: Place, connections?: any }) {
  return <mosfet name={name} channelType={p ? 'p' : 'n'} mosfetMode="enhancement" {...at} {...rest} manufacturerPartNumber={p ? 'CJ3139K' : 'CJ3134K'} supplierPartNumbers={{ jlcpcb: [p ? 'C70022' : 'C62503'] }}
    pinLabels={{ pin1: 'gate', pin2: 'source', pin3: 'drain' } as any} cadModel={model(p ? 'C70022' : 'C62503', '68188f8082144610b58dbe133e9323ff', 180)}
    footprint={<Pads court={[1.7, 1.5]} pads={[[1, 0.53, -0.4, 0.49, 0.29], [2, 0.53, 0.4, 0.49, 0.29], [3, -0.53, 0, 0.49, 0.43]]} />} />
}

const cap = model('C1525', '32fe2cf9314f444ca2785a33c2db7189', 0, 0, -0.25), res = model('C11702', '026a4a15ab5c4a92ac0e421d6d013717')
const passives: Record<string, [sku: string, mpn: string]> = {
  '100nF': ['C1525', 'CL05B104KO5NNNC'], '1uF': ['C52923', 'CL05A105KA5NQNC'], '4.7uF': ['C23733', 'CL05A475MP5NRNC'],
  '120': ['C25079', '0402WGF1200TCE'], '5.1k': ['C25905', '0402WGF5101TCE'], '10k': ['C25744', '0402WGF1002TCE'], '100k': ['C25741', '0402WGF1003TCE'], '200k': ['C25764', '0402WGF2003TCE'], '910k': ['C25800', '0402WGF9103TCE'],
}
/** 0402 resistor or capacitor. */
function Small({ name, value, at, a, b = G }: { name: string, value: string, at: Place, a: string, b?: string }) {
  const [sku, mpn] = passives[value], c = value.endsWith('F')
  const props = {
    ...at, name, manufacturerPartNumber: mpn, supplierPartNumbers: { jlcpcb: [sku] }, connections: { pin1: `net.${a}`, pin2: `net.${b}` }, cadModel: c ? cap : res,
    footprint: <Pads court={[1.8, 1]} pads={[[1, -0.42, 0, 0.5, 0.54], [2, 0.42, 0, 0.5, 0.54]]} />,
  }
  return c ? <capacitor {...props} capacitance={value} /> : <resistor {...props} resistance={value} />
}

/** 0.5 mm slide-lock ZIF, contacts on top. Drawn with the mouth facing down. */
function Zif({ at, noConnect }: { at: Place, noConnect: string[] }) {
  const pins = Array.from({ length: 24 }, (_, i) => i + 1)
  return <connector name="J2" {...at} noConnect={noConnect as any} manufacturerPartNumber="AFC07-S24ECA-00" supplierPartNumbers={{ jlcpcb: ['C262643'] }} pinLabels={Object.fromEntries([...pins, 25, 26].map(p => [`pin${p}`, [`pin${p}`]])) as any}
    cadModel={model('C262643', 'ec271815632f4a7f80222270e9be74ee', 0, 1.48)}
    footprint={<Pads court={[17.9, 6.2, -1.1]} pads={[...pins.map(p => [p, -5.75 + (p - 1) * 0.5, 1.27, 0.3, 1.2] as Pad), [25, -7.4, -1.26, 2.2, 3.3], [26, 7.4, -1.26, 2.2, 3.3]]} />} />
}

/** Pads for a solder tail, on the screen side. Soldered by hand after assembly. */
function Tail({ mini, y }: { mini: Mini, y: number }) {
  const t = mini.tail!, n = mini.cable.length, dir = t.pin1 === 'left' ? 1 : -1, w = (n - 1) * t.pitch + 1.2
  return <connector name="J2" doNotPlace pcbX={0} pcbY={y} schX={13} schY={4} pinLabels={Object.fromEntries(mini.cable.map((net, i) => [`pin${i + 1}`, [`${net ?? 'NC'}_${i + 1}`]])) as any}
    noConnect={mini.cable.flatMap((net, i) => net ? [] : [`pin${i + 1}`]) as any}
    footprint={<footprint insertionDirection="from_above">
      {mini.cable.map((_, i) => <Fragment key={i}><smtpad layer="bottom" shape="rect" noSolderPaste portHints={[`pin${i + 1}`]} pcbX={dir * (i - (n - 1) / 2) * t.pitch} pcbY={0} width={t.width} height={t.length} /></Fragment>)}
      <courtyardrect layer="bottom" width={w} height={t.length + 0.3} />
    </footprint>} />
}

/** View-only outline of the screen, from its datasheet. Never placed or fabricated. */
function Screen({ mini, y, gap }: { mini: Mini, y: (v: number) => number, gap: number }) {
  const { width, height, thickness, bottom } = mini.screen
  const slab = (name: string, w: number, h: number, t: number, z: number, color: number[]) => <chip name={name} pcbX={0} pcbY={y(bottom + height / 2)} schX={13} schY={-9} allowOffBoard obstructsWithinBounds={false}
    footprint={<footprint><fabricationnotetext text={name} pcbX={0} pcbY={0} fontSize={1} /></footprint>}
    cadModel={{ jscad: { type: 'colorize', color, shape: { type: 'translate', vector: [0, 0, z], shape: { type: 'cuboid', size: [w, h, t] } } } } as any} />
  return <>{slab('SCREEN', width, height, thickness, -0.8 - gap - thickness / 2, [0.07, 0.07, 0.08])}{slab('SCREEN_AREA', width - 2, height - 4, 0.1, -0.85 - gap - thickness, [0.1, 0.4, 0.85])}</>
}

export function MiniDisplay({ mini, screenGap, autorouter = savedRoutes(mini.id) }: { mini: Mini, screenGap?: number, autorouter?: any }) {
  const bottom = 0.4, mid = (mini.top + bottom) / 2, y = (v: number) => v - mid
  const { oled, highSideBacklight: high, cable } = mini, n = cable.length
  const sch: Record<string, [number, number]> = {
    U1: [0, 4], U2: [-12, -2], D1: [-8, 5], R1: [-14, 0.5], R2: [-11, 0.5], C1: [-9, -4.5], C2: [-14.5, -4.5], C3: [-3, -1.5], C4: [0, -1.5], R3: [-5, -4.5],
    Q1: [6, -4], Q2: [10, -4], R4: [3.5, -5], R5: [12.5, -2.5], R6: [8, -2], J2: [13, 4], U3: [4, -5], L1: [4, -2.5], D2: [8, -4], C5: [11, -5.5], C6: [13.5, -5.5], C7: [1.5, -7], R7: [8, -6], R8: [8, -8], R6o: [16, -5.5], R9: [1.5, -5],
  }
  const at = (ref: string): Place => { const [x, v, r = 0] = mini.at[ref], [schX, schY] = sch[ref]; return { pcbX: x, pcbY: y(v), pcbRotation: r, schX, schY } }
  const pin = (ref: string, ...p: number[]) => p.map(i => `.${ref} > .pin${i}`)
  const wires: Record<string, string[]> = {
    CC1: pin('J1', 6), CC2: pin('J1', 12), DM: [...pin('J1', 7, 9), ...pin('D1', 1, 6), ...pin('U1', 17)], DP: [...pin('J1', 8, 10), ...pin('D1', 3, 4), ...pin('U1', 18)],
    VBUS: [...pin('J1', 15, 16), ...pin('D1', 5), ...pin('U2', 3)], [V]: [...pin('U2', 2), ...pin('U1', 1)],
    [G]: [...pin('J1', 1, 2, 3, 4, 13, 14), ...pin('D1', 2), ...pin('U2', 1), ...pin('U1', 21)], DIO: pin('U1', 14), CLK: pin('U1', 16),
  }
  const add = (net: string, ...p: string[]) => (wires[net] ??= []).push(...p)
  const used = new Set([1, 14, 16, 17, 18, 21])
  for (const [net, p] of Object.entries(mini.mcu)) { add(net, ...pin('U1', p)); used.add(p) }
  // The ZIF sits with its mouth up, so cable pin 1 lands on its last contact.
  const open: string[] = []
  cable.forEach((net, i) => { const p = oled ? n - i : i + 1; if (net) add(net, ...pin('J2', p)); else open.push(`pin${p}`) })
  if (oled) { add(G, ...pin('J2', 25, 26), ...pin('U3', 2)); add('VBUS', ...pin('U3', 5), ...pin('L1', 1)); add('SW', ...pin('U3', 1), ...pin('L1', 2), ...pin('D2', 1)); add('FB', ...pin('U3', 3)); add('EN', ...pin('U3', 4)); add('VCC', ...pin('D2', 2)) }
  else { add('BL', ...pin('Q1', 1)); add(G, ...pin('Q1', 2)); add(high ? 'GATE' : 'LEDK', ...pin('Q1', 3)) }
  const spare = Array.from({ length: 21 }, (_, i) => i + 1).filter(p => !used.has(p)).map(p => `pin${p}`)
  const power = ['VBUS', V, 'VCC', 'SW', 'LEDA', 'LEDK', 'LED5'], hidden = { visibility: 'hidden' }
  const small = (name: string, value: string, a: string, b = G) => <Fragment key={name}><Small name={name} value={value} at={at(name)} a={a} b={b} /></Fragment>
  const service: [string, string][] = [['BT', 'BOOT'], ['D+', 'DP'], ['IO', 'DIO'], ['CK', 'CLK'], ['3V', V], ['G', G]]
  return <board name={mini.id} width={mini.width} height={mini.top - bottom} layers={4} thickness={0.8} fabricatorPreset="jlcpcb_standard"
    minTraceWidth={0.13} minTraceToPadEdgeClearance={0.1} minPadEdgeToPadEdgeClearance={0.13} minViaEdgeToPadEdgeClearance={0.1} minViaHoleDiameter={0.3} minViaPadDiameter={0.45} minViaHoleEdgeToViaHoleEdgeClearance={0.25} minBoardEdgeClearance={0.25} isViaInPadAllowed
    pcbStyle={{ viaHoleDiameter: 0.3, viaPadDiameter: 0.45 }} autorouter={autorouter} schMaxTraceDistance={1} schLayout={{ layoutMode: 'none' }} schStyle={{ defaultPassiveSize: 'xs' }}
    pcbSx={{ '& footprint silkscreentext': hidden, '& capacitor silkscreentext': hidden, '& resistor silkscreentext': hidden, '& testpoint silkscreentext': hidden } as any}>
    <schematicsheet name="sheet" displayName={`${mini.id.toUpperCase()} / ${mini.part}`} sheetSize="ANSI_B">
      <copperpour name="GROUND_PLANE" layer="inner1" connectsTo="net.GND" clearance={0.2} boardEdgeMargin={0.4} />
      <copperpour name="GROUND" layer="bottom" connectsTo="net.GND" clearance={0.2} boardEdgeMargin={0.4} />
      {[...new Set([...Object.keys(wires), 'BOOT', ...(oled ? ['IREF', 'VCOMH'] : ['LEDA']), ...(high ? ['LED5'] : [])])].map(net => <Fragment key={net}><net name={net} isGroundNet={net === G || undefined} isPowerNet={power.includes(net) || undefined} /></Fragment>)}
      {mini.holes.map(([x, v], i) => <Fragment key={i}><hole name={`H${i + 1}`} diameter={2.2} pcbX={x} pcbY={y(v)} /><keepout shape="circle" radius={1.4} pcbX={x} pcbY={y(v)} layers={['top', 'inner1', 'inner2', 'bottom']} /></Fragment>)}
      <schematictext text="USB-C  /  5 V to 3.0 V" schX={-12} schY={9.5} fontSize={0.4} />
      <schematictext text="CH32X035F8U6" schX={0} schY={9.5} fontSize={0.4} />
      <schematictext text={`${mini.part}  /  ${mini.controller}`} schX={11} schY={9.5} fontSize={0.35} />
      <TYPE_C_31_M_12 name="J1" allowOffBoard pcbX={0} pcbY={y(5.39)} schX={-13.5} schY={5} noConnect={['pin5', 'pin11']}
        pinAttributes={{ pin13: { requiresGround: true }, pin14: { requiresGround: true }, pin15: { providesPower: true, providesVoltage: 5 }, pin16: { providesPower: true, providesVoltage: 5 } }} />
      <Chip name="D1" at={at('D1')} internal={[['pin1', 'pin6'], ['pin3', 'pin4']]} /><Chip name="U2" at={at('U2')} />
      <Chip name="U1" at={at('U1')} noConnect={spare} width={3} height={5} />
      {small('R1', '5.1k', 'CC1')}{small('R2', '5.1k', 'CC2')}{small('C1', '1uF', 'VBUS')}{small('C2', '1uF', V)}{small('C3', '100nF', V)}{small('C4', '1uF', V)}{small('R3', '10k', V, 'BOOT')}
      {oled ? <>
        <Zif at={at('J2')} noConnect={open} />
        <Chip name="U3" at={at('U3')} noConnect={['pin6']} />
        <inductor name="L1" {...at('L1')} inductance="10uH" manufacturerPartNumber="FHD252012S-100MT" supplierPartNumbers={{ jlcpcb: ['C602018'] }} cadModel={model('C602018', 'ad5e75685c10499c98bee356614f63c6', 90, 0, -0.025)} footprint={<Pads court={[3.1, 2.4]} pads={[[1, -0.95, 0, 1, 2.2], [2, 0.95, 0, 1, 2.2]]} />} />
        <diode name="D2" schottky {...at('D2')} manufacturerPartNumber="B5819WS" supplierPartNumbers={{ jlcpcb: ['C7420331'] }} cadModel={model('C7420331', 'b0e9999aadcd493d83877471dcbb85ca', 180)} footprint={<Pads hints={[['anode', 'pos'], ['cathode', 'neg']]} court={[3.1, 1.6]} pads={[[1, -1.04, 0, 0.78, 0.5], [2, 1.04, 0, 0.78, 0.5]]} />} />
        {/* 0.6 V x (1 + 200k / 10k) = 12.6 V. The panel wants 12.0 to 13.0 V. */}
        <capacitor name="C5" {...at('C5')} capacitance="10uF" maxVoltageRating="25V" manufacturerPartNumber="CL21A106KAYNNNE" supplierPartNumbers={{ jlcpcb: ['C15850'] }} footprint={<Pads court={[3.6, 1.6]} pads={[[1, -1, 0, 1.41, 1.35], [2, 1, 0, 1.41, 1.35]]} />} cadModel={model('C15850', 'b87ab0c5465a48b3a1c9a6dac8d30bc5', 0, 0, -0.65)} connections={{ pin1: 'net.VCC', pin2: 'net.GND' }} />
        <capacitor name="C6" {...at('C6')} capacitance="4.7uF" maxVoltageRating="25V" manufacturerPartNumber="CL10A475KA8NQNC" supplierPartNumbers={{ jlcpcb: ['C69335'] }} footprint={<Pads court={[2.7, 1.2]} pads={[[1, -0.75, 0, 0.8, 0.86], [2, 0.75, 0, 0.8, 0.86]]} />} cadModel={model('C69335', 'ac9b32e974bc448eab36b1293f859dcb', 0, 0, -0.4)} connections={{ pin1: 'net.VCOMH', pin2: 'net.GND' }} />
        {small('C7', '4.7uF', 'VBUS')}{small('R7', '200k', 'VCC', 'FB')}{small('R8', '10k', 'FB')}{small('R9', '100k', 'EN')}{small('R6', '910k', 'IREF')}
      </> : <>
        <Tail mini={mini} y={y(mini.tail!.y)} />
        <SilkText text="1" side="bottom" x={(mini.tail!.pin1 === 'left' ? -1 : 1) * ((n - 1) * mini.tail!.pitch + (mini.tail!.markBeside ? 1.5 : 0.9)) / 2} y={y(mini.tail!.y) + (mini.tail!.markBeside ? 0 : mini.tail!.length / 2 + 0.6)} size={1} />
        {/* 120 ohm from 5 V gives about 17 mA at Vf 3.0 V. The LEDs are rated 15 mA typical, 20 mA maximum. */}
        {small('R5', '120', high ? 'LED5' : 'VBUS', 'LEDA')}{small('R4', '10k', 'BL')}<Fet name="Q1" at={at('Q1')} />
        {high && <><Fet name="Q2" p at={at('Q2')} connections={{ pin1: 'net.GATE', pin2: 'net.VBUS', pin3: 'net.LED5' }} />{small('R6', '10k', 'VBUS', 'GATE')}</>}
      </>}
      {/* Bare service pads on the screen side. Use them before the screen is stuck down. Nothing is placed there. */}
      <connector name="J3" doNotPlace pcbX={0} pcbY={y(mini.service.y)} schX={-3} schY={-9} pinLabels={Object.fromEntries(service.map(([label], i) => [`pin${i + 1}`, [label]])) as any}
        connections={Object.fromEntries(service.map(([, net], i) => [`pin${i + 1}`, `net.${net}`])) as any}
        footprint={<footprint insertionDirection="from_above">
          {service.map((_, i) => <Fragment key={i}><smtpad layer="bottom" shape="circle" radius={0.5} noSolderPaste portHints={[`pin${i + 1}`]} pcbX={(i - 2.5) * mini.service.pitch} pcbY={0} /></Fragment>)}
          <courtyardrect layer="bottom" width={5 * mini.service.pitch + 1.2} height={1.2} />
        </footprint>} />
      {service.map(([label], i) => <Fragment key={label}><SilkText text={label} side="bottom" x={(i - 2.5) * mini.service.pitch} y={y(mini.service.y) + 1.05} size={1} /></Fragment>)}
      {mini.art.map(([text, side, x, v, size], i) => <Fragment key={i}>{text ? <SilkText text={text} side={side} x={x} y={v} size={size} /> : <SilkLogo side={side} x={x} y={v} size={size} />}</Fragment>)}
      <Wiring nets={wires} />
      {screenGap !== undefined && <Screen mini={mini} y={y} gap={screenGap} />}
    </schematicsheet>
  </board>
}
