import { Fragment } from 'react'
import { TYPE_C_31_M_12 } from './imports/C165948'
import { Wiring } from './common'
import { savedRoutes } from './mini-routes'
import { SilkLogo, SilkText } from './silk'

/**
 * USB-C boards for small BuyDisplay screens.
 *
 * Every part sits on one side. The screen lies on the empty side and hides the
 * board. Marquee, Slate and Ticker have a socket: the screen cable comes over
 * the top edge and plugs in. Tile, Baton and Speck are for screens with solder
 * tails, which are soldered to pads on the screen side.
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
  /** Screw size. M1.6 only where an M2 head would touch the screen cable. */
  screw?: 'M1.6'
  /** Net on each cable pin, pin 1 first. */
  cable: (string | null)[]
  /** Solder tail: pad pitch, pad size, centre y, and side of pin 1. */
  tail?: { pitch: number, width: number, length: number, y: number, pin1: 'left' | 'right', /** Print the 1 beside pad 1, not above it. */ markBeside?: boolean }
  /** USB High Speed chip, CH32V305GBU6. The others use the CH32X035F8U6. */
  highSpeed?: boolean
  /** Microcontroller pin for each screen signal. */
  mcu: Record<string, number>
  at: Record<string, Spot>
  highSideBacklight?: boolean, oled?: boolean
  /** Socket with contacts on both sides, for the colour screens with a plug-in cable. */
  socket?: boolean
  /** Six bare pads on the back for flashing with spring pins. */
  backPads?: boolean
  /** Backlight resistors in parallel. Default: one 150 ohm 0402. */
  backlight?: { value: string, refs: string[] }
  /** Programming pads on the parts side: first pad, spacing, and pads per row. `debug` adds IO, CK and 3V. */
  service: { x: number, y: number, dx: number, dy: number, perRow: number, debug?: boolean }
  /** Printing: [text, or null for the tscircuit logo, side, x, y, size], from the board centre. */
  art: [text: string | null, side: 'top' | 'bottom', x: number, y: number, size: number][]
}
const G = 'GND', V = 'V3'
const spi = { BL: 4, RST: 5, CS: 6, SCK: 7, DC: 8, SDA: 9 }
const fastSpi = { CS: 7, SCK: 8, DC: 9, SDA: 10, RST: 11, BL: 17 }
export const minis: Record<'marquee' | 'slate' | 'ticker' | 'tile' | 'baton' | 'speck', Mini> = {
  marquee: {
    id: 'marquee', title: '1.54 inch OLED', part: 'ER-OLED015-2W', controller: 'SSD1309, 8-bit 8080 bus', width: 31.6, top: 17.2,
    screen: { width: 42.04, height: 27.22, thickness: 1.45, bottom: 0 }, holes: [[-13.9, 14.9], [13.9, 14.9]],
    // BS1 = BS2 = 1 selects the 8080 bus. It is the fastest link the SSD1309 has.
    cable: [G, G, G, null, V, V, V, 'CS', 'RST', 'DC', 'WR', 'RD', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'IREF', 'VCOMH', 'VCC', G],
    // PA0..PA7 are the data bus, so one port write moves a whole byte.
    mcu: { D0: 2, D1: 3, D2: 4, D3: 5, D4: 6, D5: 7, D6: 8, D7: 9, CS: 10, RST: 11, DC: 12, WR: 13, RD: 15, EN: 19 },
    at: {
      J2: [0, 11.5, 180], U1: [-9.8, 5.9, 180], D1: [-6.55, 7.1], U2: [-7.5, 2.1], C1: [-10.8, 2.9], R1: [-10.8, 1.7], C3: [-6.7, 4.35], C2: [-12.9, 2.9], R2: [-12.9, 1.7], R3: [-13.2, 4.4], C4: [-13.2, 5.6],
      U3: [7.5, 6.3], L1: [7.1, 2.5], D2: [10.7, 1.5], C5: [11, 3.4], C6: [10.8, 5.2], R7: [10.5, 6.6], R8: [12.5, 6.6], C7: [10.5, 7.8], R9: [12.5, 7.8], R6: [10.6, 10.2],
      Q2: [14.4, 1.7], Q1: [14.4, 3.4], R10: [14.6, 4.8], R11: [14.6, 5.9], C8: [14.6, 7], C9: [14.6, 8.1], R12: [12.6, 9.2],
    }, oled: true, backPads: true, service: { x: -14, y: 9.7, dx: 1.9, dy: 2.2, perRow: 3, debug: true }, art: [
      [null, 'top', 13.4, 2.6, 3.2], ['MARQUEE', 'top', 8.8, 0.3, 1.3], [null, 'bottom', 9, 5.2, 5], ['MARQUEE', 'bottom', 9.3, -5.6, 1.7], ['ER-OLED015-2W', 'bottom', 4, 1.6, 1.2],
    ],
  },
  slate: {
    id: 'slate', title: '2.0 inch 240 x 320', part: 'ER-TFT020-7', controller: 'ST7789, 8-bit 8080 bus', width: 16.6, top: 33,
    // The cable leaves the far end of the screen and is 24.8 mm long. A shorter board would put the socket out of reach.
    screen: { width: 34.6, height: 47.8, thickness: 1.95, bottom: 0 }, holes: [[-6.1, 12.4], [6.1, 12.4]],
    // IM2..IM0 = 000 selects the 8-bit bus. It is about twice as fast as the serial link. RD is not used.
    cable: ['LEDA', 'LEDK', G, G, G, V, 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0', V, 'WR', 'DC', 'CS', 'TE', 'RST', G, G],
    // D2..D7 are PB10..PB15. D0, D1 and WR share port C, so a byte needs three port writes. BL is a timer pin.
    socket: true, backPads: true, highSpeed: true, mcu: { D7: 16, D6: 15, D5: 14, D4: 13, D3: 12, D2: 11, D1: 5, D0: 4, WR: 25, DC: 10, CS: 9, TE: 8, RST: 7, BL: 17 },
    backlight: { value: '100/0603', refs: ['R5', 'R7'] },
    at: {
      J2: [0, 28.45, 180], U1: [0, 21.9, 90], D1: [0, 9.7], R1: [-6.9, 6.4], R2: [6.9, 6.4], C1: [-6.9, 7.7], U2: [-5.9, 16.6], C2: [-6.6, 19.2], C13: [-3.3, 19.9, 90], C4: [-3.3, 21.9, 90],
      Y1: [5.1, 21.1], C10: [4, 18.9], C11: [7.6, 21.6, 90], C12: [3.45, 23.25], C3: [5.6, 23.25], R5: [-6.2, 25.2], R7: [-6.2, 23.9], Q1: [-6.2, 22.2], R4: [-6.2, 20.8],
    }, service: { x: -2.6, y: 13.8, dx: 2.2, dy: 2.4, perRow: 2, debug: true }, art: [
      [null, 'top', 5.4, -0.2, 3], ['SLATE', 'top', 5, 8.35, 1.4], [null, 'bottom', 0, 8, 6], ['SLATE', 'bottom', 0, 2.6, 2], ['ER-TFT020-7', 'bottom', 0, 0.2, 1.2],
    ],
  },
  ticker: {
    id: 'ticker', title: '2.79 inch 142 x 428', part: 'ER-TFT2.79-1', controller: 'NV3007, 4-wire SPI', width: 23.4, top: 17.8,
    // The cable leaves at the USB end, runs up behind the screen, turns back and enters the socket.
    // The turn can sit anywhere above the board, so a long or a short cable both fit.
    screen: { width: 24.38, height: 69.43, thickness: 2.1, bottom: 1.3 }, holes: [[-10, 2.4], [10, 2.4]], screw: 'M1.6',
    cable: ['SDA', 'SCK', 'DC', 'RST', 'CS', 'TE', V, 'LEDK', 'LEDA', G],
    socket: true, backPads: true, highSpeed: true, mcu: { ...fastSpi, TE: 12 },
    backlight: { value: '82/0603', refs: ['R5', 'R7', 'R8'] },
    at: {
      J2: [0, 13.25, 180], D1: [0, 9.7], U1: [7.7, 13.6], Y1: [7.3, 9], C10: [6.4, 6.75], C11: [8.5, 6.75], R2: [6.3, 5.6], C12: [10.85, 9.6, 270], C3: [9.82, 9.6, 270], C13: [6.4, 16.7], C4: [8.6, 16.7],
      R1: [-6.3, 5.7], C1: [-6.6, 6.8], U2: [-7, 9], C2: [-10, 9.2, 90], R5: [-6.8, 16.5], R7: [-6.8, 15.2], R8: [-6.8, 13.9], Q1: [-9.7, 16.3], R4: [-9.7, 14.9],
    }, service: { x: -10.6, y: 11.6, dx: 1.65, dy: 0, perRow: 4, debug: true }, art: [
      ['TICKER', 'top', 8.2, -4.45, 0.9], [null, 'bottom', -6.8, 2.3, 5.5], ['TICKER', 'bottom', 3.4, 3.4, 2.2], ['ER-TFT2.79-1', 'bottom', 3.4, 1, 1.2],
    ],
  },
  tile: {
    id: 'tile', title: '0.85 inch 128 x 128', part: 'ER-TFT0.85-1', controller: 'GC9107, 4-wire SPI', width: 17, top: 18.8,
    screen: { width: 17.58, height: 20.82, thickness: 1.46, bottom: 0 }, holes: [[-6.95, 1.95], [6.95, 1.95]], screw: 'M1.6',
    cable: [G, 'LEDK', 'LEDA', V, G, G, 'DC', 'CS', 'SCK', 'SDA', 'RST', G],
    // The pads sit between the two rows of USB shell tabs. The cable ends above the screw heads.
    tail: { pitch: 0.7, width: 0.4, length: 1.9, y: 4.65, pin1: 'right', markBeside: true }, highSpeed: true, mcu: fastSpi,
    at: {
      D1: [1, 9.7], U1: [0, 13.4, 90], Y1: [5.1, 12.6], C10: [4, 10.4], C11: [7.6, 13.1, 90], C12: [3.45, 14.75], C3: [5.6, 14.75], C13: [-3.3, 11.4, 90], C4: [-3.3, 13.4, 90],
      U2: [-6, 11], R1: [-6.8, 6.4], R2: [6.8, 6.4], C1: [-6.8, 7.7], C2: [-6.8, 13.4], R4: [6.8, 7.6], Q1: [6.9, 9], R5: [6.8, 10.4],
    }, service: { x: -3.3, y: 17, dx: 2.2, dy: 0, perRow: 4 }, art: [
      [null, 'top', 5.6, 7.3, 3], ['TILE', 'top', -4.4, 6.3, 1.7], [null, 'bottom', -5, 6.7, 4], ['TILE', 'bottom', 0, -1.4, 1.7], ['ER-TFT0.85-1', 'bottom', 1.2, 2.9, 1.2],
    ],
  },
  baton: {
    id: 'baton', title: '0.72 inch 60 x 160', part: 'ER-TFT0.72-2', controller: 'GC9D01, 4-wire SPI', width: 11, top: 23,
    // The cable folds at the USB end, so it stays clear of the screws at the other end.
    screen: { width: 8.52, height: 21.69, thickness: 1.47, bottom: 1.3 }, holes: [[-3.7, 20.9], [3.7, 20.9]],
    cable: ['SDA', 'SCK', 'DC', 'RST', 'CS', G, V, 'LEDA', 'LEDK', G],
    tail: { pitch: 0.7, width: 0.4, length: 2.1, y: 12.1, pin1: 'left' }, highSpeed: true, mcu: fastSpi,
    at: {
      D1: [0, 9.7], R1: [-1.6, 9.5, 90], R2: [1.6, 9.5, 90], C1: [-3.2, 9.1], C2: [3.2, 9.1], U2: [-3.4, 12.12], R5: [4.2, 10.3], Q1: [4.3, 11.6], R4: [4.2, 12.9], C13: [-0.5, 11.9], C4: [-0.5, 13.1],
      U1: [-2.6, 16.3, 90], Y1: [1.95, 15.9, 90], C10: [4.15, 14.9, 90], C11: [4.15, 16.9, 90], C12: [2.95, 18.4], C3: [0.95, 18.4],
    }, service: { x: -0.85, y: 19.55, dx: 1.7, dy: 1.85, perRow: 2 }, art: [
      ['BATON', 'top', -3.5, -1.7, 0.9], [null, 'bottom', 0, -8.4, 5], ['BATON', 'bottom', -0.4, -3.7, 1.7], ['ER-TFT0.72-2', 'bottom', 0, 4.3, 1.1],
    ],
  },
  speck: {
    id: 'speck', title: '0.42 inch 96 x 54', part: 'ER-TFT0.42-1', controller: 'ST7735P3, 4-wire SPI', width: 11.9, top: 19.6,
    // The cable folds at the USB end. The screws sit past the screen, so they are always reachable.
    screen: { width: 12.32, height: 12.1, thickness: 1.5, bottom: 3.8 }, holes: [[-4.15, 17.9], [4.15, 17.9]],
    // The LED cathode is tied to ground inside the screen, so Q2 switches the anode.
    cable: [null, null, null, null, 'LEDA', G, V, null, 'CS', 'RST', 'DC', 'SCK', 'SDA', null, null, null],
    tail: { pitch: 0.65, width: 0.36, length: 1.9, y: 11.1, pin1: 'right', markBeside: true }, mcu: spi, highSideBacklight: true,
    at: {
      D1: [0, 9.75], R1: [-1.6, 9.5, 90], R2: [1.6, 9.5, 90], C1: [-3.6, 9.05], C2: [-3.6, 10.2], U2: [-4.05, 12.95, 90], U1: [-0.3, 14.9, 180], C3: [2.2, 12.6, 90],
      R3: [3.6, 9.05], C4: [3.6, 10.15], Q2: [4.75, 11.5, 180], R6: [3.35, 12.7, 90], Q1: [4.75, 13.1, 180], R4: [4.7, 14.45], R5: [2.75, 14.6],
    }, service: { x: -1.7, y: 17.9, dx: 1.7, dy: 0, perRow: 3 }, art: [
      ['SPECK', 'top', 3.7, 6.2, 1.1], [null, 'bottom', 0, -6.7, 5], ['SPECK', 'bottom', 0, -2.2, 1.7], ['TFT0.42-1', 'bottom', 2.2, -1.1, 1],
    ],
  },
}

export const model = (sku: string, uuid: string, rotation = 0, y = 0, z = 0) => {
  const url = `https://modelcdn.tscircuit.com/easyeda_models/assets/${sku}`
  return { objUrl: `${url}.obj?uuid=${uuid}`, stepUrl: `${url}.step?uuid=${uuid}`, pcbRotationOffset: rotation, modelOriginPosition: { x: 0, y, z } } as any
}
type Pad = [pin: number, x: number, y: number, width: number, height: number]
export const Pads = ({ pads, hints, court: [w, h, dy = 0] }: { pads: Pad[], hints?: string[][], court: [number, number, number?] }) => <footprint>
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
  // 3.1 V, 2 percent: 3.04 to 3.16 V. USB needs at least 3.0 V and the screens allow at most 3.3 V.
  U2: { mpn: 'LP5907MFX-3.1/NOPB', sku: 'C2860052', cad: model('C2860052', '8c971aea3af54c53b74baeb1f489d393', 90, 0, -0.7), court: [3.5, 3.2], names: ['VIN', 'GND', 'EN', 'NC', 'VOUT'], pads: [[1, 1.1, -0.95, 1, 0.6], [2, 1.1, 0, 1, 0.6], [3, 1.1, 0.95, 1, 0.6], [4, -1.1, 0.95, 1, 0.6], [5, -1.1, -0.95, 1, 0.6]] as Pad[] },
  /** USB High Speed. Pin 18 is PA8 and PC9 joined inside. The package has no BOOT0 pin. */
  U1HS: {
    mpn: 'CH32V305GBU6', sku: 'C19100608', cad: model('C19100608', 'c2a26005c0984d008dbcca2fbd02d6aa', 0, 0, -0.72), court: [4.9, 4.9],
    names: ['OSC_IN', 'OSC_OUT', 'NRST', 'PC2', 'PC3', 'VIO', 'PA4', 'PA5', 'PA6', 'PA7', 'PB10', 'PB11', 'PB12', 'PB13', 'PB14', 'PB15', 'PC8', 'PA8_PC9', 'PA13_DIO', 'VSS', 'VDD', 'PA14_CLK', 'PC10', 'PC11', 'PC12', 'PD2', 'PB6_UDM', 'PB7_UDP', 'GND'],
    pads: [
      ...[0, 1, 2, 3, 4, 5, 6].map(i => [i + 1, -1.2 + i * 0.4, -2, 0.2, 0.7] as Pad), ...[0, 1, 2, 3, 4, 5, 6].map(i => [i + 8, 2, -1.2 + i * 0.4, 0.7, 0.2] as Pad),
      ...[0, 1, 2, 3, 4, 5, 6].map(i => [i + 15, 1.2 - i * 0.4, 2, 0.2, 0.7] as Pad), ...[0, 1, 2, 3, 4, 5, 6].map(i => [i + 22, -2, 1.2 - i * 0.4, 0.7, 0.2] as Pad), [29, 0, 0, 2.8, 2.8] as Pad],
  },
  U3: { mpn: 'SX1308', sku: 'C78162', cad: model('C78162', '229b69761e2c45dba6a83d8866dec72d', 90), court: [3.3, 3.7], names: ['SW', 'GND', 'FB', 'EN', 'VIN', 'NC'], pads: ([[-0.95, -1.15], [0, -1.15], [0.95, -1.15], [0.95, 1.15], [0, 1.15], [-0.95, 1.15]] as const).map(([x, y], i) => [i + 1, x, y, 0.53, 1.07] as Pad) },
  D1: { mpn: 'USBLC6-2P6', sku: 'C2827693', cad: model('C2827693', '2f83ac3d23f34d74addd6042b9238491', 90), court: [1.9, 2.2], names: ['IO1', 'GND', 'IO2', 'IO2B', 'VBUS', 'IO1B'], pads: ([[-0.5, -0.75], [0, -0.75], [0.5, -0.75], [0.5, 0.75], [0, 0.75], [-0.5, 0.75]] as const).map(([x, y], i) => [i + 1, x, y, 0.3, 0.5] as Pad) },
} as const
type Place = { pcbX: number, pcbY: number, pcbRotation: number, schX: number, schY: number, schRotation?: number }
export function Chip({ name, chip = name, at, noConnect, internal, width, height }: { name: string, chip?: string, at: Place, noConnect?: string[], internal?: any, width?: number, height?: number }) {
  const { mpn, sku, cad, court, names, pads } = chips[chip as keyof typeof chips]
  const power = { VDD: { requiresPower: true }, VIO: { requiresPower: true }, VIN: { requiresPower: true }, VBUS: { requiresPower: true }, VOUT: { providesPower: true, providesVoltage: 3.1 }, GND: { requiresGround: true }, VSS: { requiresGround: true } } as Record<string, any>
  return <chip name={name} {...at} pinAttributes={Object.fromEntries(names.flatMap((n, i) => power[n] ? [[`pin${i + 1}`, power[n]]] : [])) as any} schWidth={width} schHeight={height} manufacturerPartNumber={mpn} supplierPartNumbers={{ jlcpcb: [sku] }} cadModel={cad} noConnect={noConnect as any} internallyConnectedPins={internal}
    pinLabels={Object.fromEntries(names.map((n, i) => [`pin${i + 1}`, [n]])) as any} footprint={<Pads pads={pads as any} court={court as any} />} />
}

/** CJ3134K and CJ3139K, SOT-723: 1 gate, 2 source, 3 drain. */
export function Fet({ name, p, at, ...rest }: { name: string, p?: boolean, at: Place, connections?: any }) {
  return <mosfet name={name} channelType={p ? 'p' : 'n'} mosfetMode="enhancement" {...at} {...rest} manufacturerPartNumber={p ? 'CJ3139K' : 'CJ3134K'} supplierPartNumbers={{ jlcpcb: [p ? 'C70022' : 'C62503'] }}
    pinLabels={{ pin1: 'gate', pin2: 'source', pin3: 'drain' } as any} cadModel={model(p ? 'C70022' : 'C62503', '68188f8082144610b58dbe133e9323ff', 180)}
    footprint={<Pads court={[1.7, 1.5]} pads={[[1, 0.53, -0.4, 0.49, 0.29], [2, 0.53, 0.4, 0.49, 0.29], [3, -0.53, 0, 0.49, 0.43]]} />} />
}

const cap = model('C1525', '32fe2cf9314f444ca2785a33c2db7189', 0, 0, -0.25), res = model('C11702', '026a4a15ab5c4a92ac0e421d6d013717')
const passives: Record<string, [sku: string, mpn: string]> = {
  '100nF': ['C1525', 'CL05B104KO5NNNC'], '1uF': ['C52923', 'CL05A105KA5NQNC'], '4.7uF': ['C23733', 'CL05A475MP5NRNC'], '15pF': ['C86285', 'CL05C150JB5NNNC'],
  '100/0603': ['C22775', '0603WAF1000T5E'], '82/0603': ['C23255', '0603WAF820JT5E'],
  '33pF/0603': ['C1663', 'CL10C330JB8NNNC'], '1k/0603': ['C21190', '0603WAF1001T5E'],
  '150': ['C25082', '0402WGF1500TCE'], '3.3k': ['C25890', '0402WGF3301TCE'], '5.1k': ['C25905', '0402WGF5101TCE'], '10k': ['C25744', '0402WGF1002TCE'], '18k': ['C25762', '0402WGF1802TCE'], '100k': ['C25741', '0402WGF1003TCE'], '910k': ['C25800', '0402WGF9103TCE'],
  // 0.1 percent parts for the OLED supply.
  '240k': ['C852659', 'RT0402BRD07240KL'], '12.1k': ['C281773', 'RT0402BRD0712K1L'],
}
/** Resistor or capacitor, 0402 unless the value says 0603. */
export function Small({ name, value, at, a, b = G }: { name: string, value: string, at: Place, a: string, b?: string }) {
  const [sku, mpn] = passives[value], [amount, big] = value.split('/'), c = amount.endsWith('F')
  const props = {
    ...at, name, manufacturerPartNumber: mpn, supplierPartNumbers: { jlcpcb: [sku] }, connections: { pin1: `net.${a}`, pin2: `net.${b}` }, cadModel: big && c ? model('C1663', 'ac9b32e974bc448eab36b1293f859dcb', 0, 0, -0.4) : big ? model('C22775', '6bd5cd867e9542ebae21caaf5d2d4c4d', 90) : c ? cap : res,
    footprint: big ? <Pads court={[2.7, 1.2]} pads={[[1, -0.753, 0, 0.806, 0.864], [2, 0.753, 0, 0.806, 0.864]]} /> : <Pads court={[1.8, 1]} pads={[[1, -0.42, 0, 0.5, 0.54], [2, 0.42, 0, 0.5, 0.54]]} />,
  }
  return c ? <capacitor {...props} capacitance={amount} /> : <resistor {...props} resistance={amount} />
}

/** 0.5 mm slide-lock ZIF, contacts on top. Drawn with the mouth facing down. */
function Zif({ at, noConnect }: { at: Place, noConnect: string[] }) {
  const pins = Array.from({ length: 24 }, (_, i) => i + 1)
  return <connector name="J2" {...at} noConnect={noConnect as any} manufacturerPartNumber="AFC07-S24ECA-00" supplierPartNumbers={{ jlcpcb: ['C262643'] }} pinLabels={Object.fromEntries([...pins, 25, 26].map(p => [`pin${p}`, [`pin${p}`]])) as any}
    cadModel={model('C262643', 'ec271815632f4a7f80222270e9be74ee', 0, 1.48)}
    footprint={<Pads court={[17.9, 6.2, -1.1]} pads={[...pins.map(p => [p, -5.75 + (p - 1) * 0.5, 1.27, 0.3, 1.2] as Pad), [25, -7.4, -1.26, 2.2, 3.3], [26, 7.4, -1.26, 2.2, 3.3]]} />} />
}

/** 0.5 mm flip-lock ZIF with contacts on both sides, so it works whichever way the cable contacts face. Drawn with the mouth facing down. */
const sockets: Record<number, [sku: string, uuid: string]> = { 10: ['C6364659', 'da241f1a7d884fb195448ae927a98141'], 22: ['C6364665', '3816b3e94e7044b6b69db89ce42e3942'] }
function Socket({ n, at, noConnect }: { n: number, at: Place, noConnect: string[] }) {
  const pins = Array.from({ length: n }, (_, i) => i + 1), end = (n - 1) / 4, [sku, uuid] = sockets[n]
  return <connector name="J2" {...at} noConnect={noConnect as any} manufacturerPartNumber={`FPC 0.5-${n}P HYH2.0`} supplierPartNumbers={{ jlcpcb: [sku] }} pinLabels={Object.fromEntries([...pins, n + 1, n + 2].map(p => [`pin${p}`, [`pin${p}`]])) as any}
    cadModel={model(sku, uuid, 0, -1.6)}
    footprint={<Pads court={[2 * end + 5.4, 6.1, -0.7]} pads={[...pins.map(p => [p, -end + (p - 1) * 0.5, 1.58, 0.3, 1.2] as Pad), [n + 1, end + 1.65, -1.58, 1.8, 2], [n + 2, -end - 1.65, -1.58, 1.8, 2]]} />} />
}

/** Pads for a solder tail, on the screen side. Soldered by hand after assembly. */
function Tail({ mini, at }: { mini: Mini, at: Partial<Place> }) {
  const t = mini.tail!, n = mini.cable.length, dir = t.pin1 === 'left' ? 1 : -1, w = (n - 1) * t.pitch + 1.2
  return <connector name="J2" doNotPlace {...at} schX={13} schY={4} pinLabels={Object.fromEntries(mini.cable.map((net, i) => [`pin${i + 1}`, [`${net ?? 'NC'}_${i + 1}`]])) as any}
    noConnect={mini.cable.flatMap((net, i) => net ? [] : [`pin${i + 1}`]) as any}
    footprint={<footprint insertionDirection="from_above">
      {mini.cable.map((_, i) => <Fragment key={i}><smtpad layer="bottom" shape="rect" noSolderPaste portHints={[`pin${i + 1}`]} pcbX={dir * (i - (n - 1) / 2) * t.pitch} pcbY={0} width={t.width} height={t.length} /></Fragment>)}
      <courtyardrect layer="bottom" width={w} height={t.length + 0.3} />
    </footprint>} />
}

/** Same place under the USB socket on every board: [net, x, y, label]. y = 0 is the USB mouth. */
export const backPads: [net: string, x: number, y: number, label: string][] = [
  ['DM', -1.3, 7.8, 'D-'], ['DP', 1.3, 7.8, 'D+'], ['VBUS', -1.3, 5.2, '5V'], ['GND', 1.3, 5.2, 'G'], ['DIO', -1.3, 2.6, 'IO'], ['CLK', 1.3, 2.6, 'CK'],
]
function BackPads({ y }: { y: (v: number) => number }) {
  return <>
    <connector name="J4" doNotPlace pcbX={0} pcbY={0} schX={-13.2} schY={-5} pinLabels={Object.fromEntries(backPads.map(([net], i) => [`pin${i + 1}`, [net]])) as any}
      connections={Object.fromEntries(backPads.map(([net], i) => [`pin${i + 1}`, `net.${net}`])) as any}
      footprint={<footprint insertionDirection="from_above">
        {backPads.map(([, x, v], i) => <Fragment key={i}><smtpad layer="bottom" shape="circle" radius={0.7} noSolderPaste portHints={[`pin${i + 1}`]} pcbX={x} pcbY={y(v)} /></Fragment>)}
      </footprint>} />
    {backPads.map(([net, x, v, label]) => <Fragment key={net}><SilkText text={label} side="bottom" x={x * 2.2} y={y(v)} size={0.8} /></Fragment>)}
  </>
}

/** View-only outline of the screen, from its datasheet. Never placed or fabricated. */
function Screen({ mini, y, gap }: { mini: Mini, y: (v: number) => number, gap: number }) {
  const { width, height, thickness, bottom } = mini.screen
  const slab = (name: string, w: number, h: number, t: number, z: number, color: number[]) => <chip name={name} pcbX={0} pcbY={y(bottom + height / 2)} schX={13} schY={-9} allowOffBoard obstructsWithinBounds={false}
    footprint={<footprint><fabricationnotetext text={name} pcbX={0} pcbY={0} fontSize={1} /></footprint>}
    cadModel={{ jscad: { type: 'colorize', color, shape: { type: 'translate', vector: [0, 0, z], shape: { type: 'cuboid', size: [w, h, t] } } } } as any} />
  return <>{slab('SCREEN', width, height, thickness, -0.8 - gap - thickness / 2, [0.07, 0.07, 0.08])}{slab('SCREEN_AREA', width - 2, height - 4, 0.1, -0.85 - gap - thickness, [0.1, 0.4, 0.85])}</>
}

/** `turned` lays the board on its left side, with the USB socket to the right. The panel uses it where an upright board does not fit. */
export function MiniDisplay({ mini, screenGap, turned = false, autorouter = savedRoutes(mini.id, turned) }: { mini: Mini, screenGap?: number, turned?: boolean, autorouter?: any }) {
  const bottom = 0.4, mid = (mini.top + bottom) / 2, y = (v: number) => v - mid
  const { oled, highSideBacklight: high, highSpeed: fast, socket, cable } = mini, light = mini.backlight ?? { value: '150', refs: ['R5'] }, n = cable.length, debug = fast || mini.service.debug
  // Drawing positions. A third value turns the part: 270 puts pin 1 on top.
  const sch: Record<string, [x: number, y: number, rotation?: number]> = {
    D1: [-6.9, 5], R1: [-11.4, 2, 270], R2: [-9.8, 2, 270], C1: [-12.2, -1.7, 270], U2: [-9.7, -1.4], C2: [-7.2, -1.7, 270],
    U1: [-1.6, 3.6], R3: [-4.8, -1.7, 270], C3: [-3.2, -1.7, 270], C4: [-1.6, -1.7, 270], C13: [0, -1.7, 270], C12: [1.6, -1.7, 270], Y1: [-2.2, -4.8], C10: [-4.6, -5.2, 270], C11: [0.2, -5.2, 270], J2: [9, 4],
    ...(oled ? {
      R10: [2.2, -1.3, 270], C8: [3.6, -1.3, 270], Q2: [5.3, -1.3], C9: [6.9, -1.7, 270], L1: [8.4, -0.8], D2: [10.3, -0.8], C5: [11.9, -1.7, 270], R12: [13.2, -1.7, 270],
      R11: [3.2, -3.4, 270], Q1: [3, -5.2], R9: [1.4, -5.8, 270], C7: [5.4, -5.2, 270], U3: [7.9, -4.9], R7: [10.6, -4.2, 270], R8: [10.6, -6.2, 270], C6: [12, -5.2, 270], R6: [13.3, -5.2, 270],
    } : high ? { Q1: [6.4, -3.4], R4: [4.8, -4, 270], R6: [6.5, -1.3, 270], Q2: [8.6, -1.8], R5: [10.8, -1.8] } : { R5: [8, -0.9, 270], R7: [9.4, -0.9, 270], R8: [10.8, -0.9, 270], Q1: [7.9, -3.2], R4: [6.2, -3.9, 270] }) as Record<string, [number, number, number?]>,
  }
  const put = (x: number, v: number, r = 0) => turned ? { pcbX: -v, pcbY: x, pcbRotation: r + 90 } : { pcbX: x, pcbY: v, pcbRotation: r }
  const at = (ref: string): Place => { const [x, v, r = 0] = mini.at[ref], [schX, schY, schRotation] = sch[ref]; return { ...put(x, y(v), r), schX, schY, ...(schRotation ? { schRotation } : {}) } }
  const pin = (ref: string, ...p: number[]) => p.map(i => `.${ref} > .pin${i}`)
  const wires: Record<string, string[]> = {
    CC1: pin('J1', 6), CC2: pin('J1', 12), DM: [...pin('J1', 7, 9), ...pin('D1', 1, 6), ...pin('U1', fast ? 27 : 17)], DP: [...pin('J1', 8, 10), ...pin('D1', 3, 4), ...pin('U1', fast ? 28 : 18)],
    VBUS: [...pin('J1', 15, 16), ...pin('D1', 5), ...pin('U2', 1, 3)], [V]: [...pin('U2', 5), ...pin('U1', ...(fast ? [6, 21] : [1]))],
    [G]: [...pin('J1', 1, 2, 3, 4, 13, 14), ...pin('D1', 2), ...pin('U2', 2), ...pin('U1', ...(fast ? [20, 29] : [21]))], ...(debug ? { DIO: pin('U1', fast ? 19 : 14), CLK: pin('U1', fast ? 22 : 16) } : {}),
  }
  const add = (net: string, ...p: string[]) => (wires[net] ??= []).push(...p)
  const used = new Set(fast ? [1, 2, 3, 6, 19, 20, 21, 22, 27, 28, 29] : [1, 17, 18, 21, ...(debug ? [14, 16] : [])])
  if (fast) { add('XI', ...pin('U1', 1), ...pin('Y1', 1)); add('XO', ...pin('U1', 2), ...pin('Y1', 3)); add(G, ...pin('Y1', 2, 4)); add('NRST', ...pin('U1', 3)) }
  for (const [net, p] of Object.entries(mini.mcu)) { add(net, ...pin('U1', p)); used.add(p) }
  // The ZIF sits with its mouth up, so cable pin 1 lands on its last contact.
  const open: string[] = []
  cable.forEach((net, i) => { const p = oled || socket ? n - i : i + 1; if (net) add(net, ...pin('J2', p)); else open.push(`pin${p}`) })
  if (oled) { add(G, ...pin('J2', 25, 26), ...pin('U3', 2)); add('VBUS', ...pin('Q2', 2)); add('VSW', ...pin('Q2', 3), ...pin('U3', 4, 5), ...pin('L1', 1)); add('GATE', ...pin('Q2', 1)); add('PULL', ...pin('Q1', 3)); add('EN', ...pin('Q1', 1)); add(G, ...pin('Q1', 2)); add('SW', ...pin('U3', 1), ...pin('L1', 2), ...pin('D2', 1)); add('FB', ...pin('U3', 3)); add('VCC', ...pin('D2', 2)) }
  else { add('BL', ...pin('Q1', 1)); add(G, ...pin('Q1', 2)); add(high ? 'GATE' : 'LEDK', ...pin('Q1', 3)) }
  if (socket) add(G, ...pin('J2', n + 1, n + 2))
  const spare = Array.from({ length: fast ? 29 : 21 }, (_, i) => i + 1).filter(p => !used.has(p)).map(p => `pin${p}`)
  const power = ['VBUS', 'VSW', V, 'VCC', 'SW', 'LEDA', 'LEDK', 'LED5'], hidden = { visibility: 'hidden' }
  const small = (name: string, value: string, a: string, b = G) => <Fragment key={name}><Small name={name} value={value} at={at(name)} a={a} b={b} /></Fragment>
  // The CH32X035 starts its USB loader when BT touches D+ at power-up. The CH32V305 needs a WCH-LinkE on IO and CK.
  const service: [string, string][] = fast ? [['IO', 'DIO'], ['CK', 'CLK'], ['3V', V], ['G', G]] : [['BT', 'BOOT'], ['D+', 'DP'], ['G', G], ...(debug ? [['IO', 'DIO'], ['CK', 'CLK'], ['3V', V]] as [string, string][] : [])]
  const spot = (i: number) => ({ x: mini.service.x + (i % mini.service.perRow) * mini.service.dx, y: y(mini.service.y + Math.floor(i / mini.service.perRow) * mini.service.dy) })
  const [drill, clear] = mini.screw === 'M1.6' ? [1.8, 1.2] : [2.2, 1.4]
  return <board name={mini.id} width={turned ? mini.top - bottom : mini.width} height={turned ? mini.width : mini.top - bottom} layers={4} thickness={0.8} fabricatorPreset="jlcpcb_standard"
    minTraceWidth={0.105} minTraceToPadEdgeClearance={0.1} minPadEdgeToPadEdgeClearance={0.13} minViaEdgeToPadEdgeClearance={0.1} minViaHoleDiameter={0.3} minViaPadDiameter={0.45} minViaHoleEdgeToViaHoleEdgeClearance={0.25} minBoardEdgeClearance={0.25} isViaInPadAllowed
    pcbStyle={{ viaHoleDiameter: 0.3, viaPadDiameter: 0.45 }} autorouter={autorouter} schMaxTraceDistance={3} schLayout={{ layoutMode: 'none' }} schStyle={{ defaultPassiveSize: 'xs' }}
    pcbSx={{ '& footprint silkscreentext': hidden, '& capacitor silkscreentext': hidden, '& resistor silkscreentext': hidden, '& testpoint silkscreentext': hidden } as any}>
    <schematicsheet name="sheet" displayName={`${mini.id.toUpperCase()} / ${mini.part}`}>
      <copperpour name="GROUND_PLANE" layer="inner1" connectsTo="net.GND" clearance={0.2} boardEdgeMargin={0.4} />
      <copperpour name="GROUND" layer="bottom" connectsTo="net.GND" clearance={0.2} boardEdgeMargin={0.4} />
      {[...new Set([...Object.keys(wires), ...(fast ? [] : ['BOOT']), ...(oled ? ['IREF', 'VCOMH'] : ['LEDA']), ...(high ? ['LED5'] : [])])].map(net => <Fragment key={net}><net name={net} isGroundNet={net === G || undefined} isPowerNet={power.includes(net) || undefined} /></Fragment>)}
      {mini.holes.map(([x, v], i) => <Fragment key={i}><hole name={`H${i + 1}`} diameter={drill} pcbX={put(x, y(v)).pcbX} pcbY={put(x, y(v)).pcbY} /><keepout shape="circle" radius={clear} pcbX={put(x, y(v)).pcbX} pcbY={put(x, y(v)).pcbY} layers={['top', 'inner1', 'inner2', 'bottom']} /></Fragment>)}
      <schematictext text="USB-C  /  5 V to 3.1 V" schX={-9.5} schY={8} fontSize={0.4} />
      <schematictext text={fast ? 'CH32V305GBU6  /  USB High Speed' : 'CH32X035F8U6'} schX={-1.6} schY={8} fontSize={0.4} />
      <schematictext text={`${mini.part}  /  ${mini.controller}`} schX={8} schY={8} fontSize={0.35} />
      <TYPE_C_31_M_12 name="J1" allowOffBoard {...put(0, y(5.39))} schX={-11} schY={5} noConnect={['pin5', 'pin11']}
        pinAttributes={{ pin13: { requiresGround: true }, pin14: { requiresGround: true }, pin15: { providesPower: true, providesVoltage: 5 }, pin16: { providesPower: true, providesVoltage: 5 } }} />
      <Chip name="D1" at={at('D1')} internal={[['pin1', 'pin6'], ['pin3', 'pin4']]} /><Chip name="U2" at={at('U2')} noConnect={['pin4']} />
      <Chip name="U1" chip={fast ? 'U1HS' : 'U1'} at={at('U1')} noConnect={spare} width={3} height={fast ? 6 : 5} />
      {small('R1', '5.1k', 'CC1')}{small('R2', '5.1k', 'CC2')}{small('C1', '1uF', 'VBUS')}{small('C2', '1uF', V)}{small('C3', '100nF', V)}{small('C4', '1uF', V)}{!fast && small('R3', '10k', V, 'BOOT')}
      {fast && <>
        <crystal name="Y1" {...at('Y1')} frequency="8MHz" loadCapacitance="12pF" pinVariant="four_pin" manufacturerPartNumber="X32258MOB4SI" supplierPartNumbers={{ jlcpcb: ['C2682775'] }} cadModel={model('C2682775', '02485e56ba8d4732a26526d2983fc729')}
          footprint={<Pads court={[3.8, 3.1]} pads={[[1, -1.1, -0.85, 1.4, 1.2], [2, 1.1, -0.85, 1.4, 1.2], [3, 1.1, 0.85, 1.4, 1.2], [4, -1.1, 0.85, 1.4, 1.2]]} />} />
        {small('C10', '15pF', 'XI')}{small('C11', '15pF', 'XO')}{small('C12', '100nF', 'NRST')}{small('C13', '100nF', V)}
      </>}
      {oled ? <>
        <Zif at={at('J2')} noConnect={open} />
        <Chip name="U3" at={at('U3')} noConnect={['pin6']} />
        <inductor name="L1" {...at('L1')} inductance="10uH" manufacturerPartNumber="FHD252012S-100MT" supplierPartNumbers={{ jlcpcb: ['C602018'] }} cadModel={model('C602018', 'ad5e75685c10499c98bee356614f63c6', 90, 0, -0.025)} footprint={<Pads court={[3.1, 2.4]} pads={[[1, -0.95, 0, 1, 2.2], [2, 0.95, 0, 1, 2.2]]} />} />
        <diode name="D2" schottky {...at('D2')} manufacturerPartNumber="B5819WS" supplierPartNumbers={{ jlcpcb: ['C7420331'] }} cadModel={model('C7420331', 'b0e9999aadcd493d83877471dcbb85ca', 180)} footprint={<Pads hints={[['anode', 'pos'], ['cathode', 'neg']]} court={[3.1, 1.6]} pads={[[1, -1.04, 0, 0.78, 0.5], [2, 1.04, 0, 0.78, 0.5]]} />} />
        {/* 0.6 V x (1 + 240k / 12.1k) = 12.5 V, 12.2 to 12.8 V with all tolerances. The panel wants 12.0 to 13.0 V. */}
        <capacitor name="C5" {...at('C5')} capacitance="10uF" maxVoltageRating="25V" manufacturerPartNumber="CL21A106KAYNNNE" supplierPartNumbers={{ jlcpcb: ['C15850'] }} footprint={<Pads court={[3.6, 1.6]} pads={[[1, -1, 0, 1.41, 1.35], [2, 1, 0, 1.41, 1.35]]} />} cadModel={model('C15850', 'b87ab0c5465a48b3a1c9a6dac8d30bc5', 0, 0, -0.65)} connections={{ pin1: 'net.VCC', pin2: 'net.GND' }} />
        <capacitor name="C6" {...at('C6')} capacitance="4.7uF" maxVoltageRating="25V" manufacturerPartNumber="CL10A475KA8NQNC" supplierPartNumbers={{ jlcpcb: ['C69335'] }} footprint={<Pads court={[2.7, 1.2]} pads={[[1, -0.75, 0, 0.8, 0.86], [2, 0.75, 0, 0.8, 0.86]]} />} cadModel={model('C69335', 'ac9b32e974bc448eab36b1293f859dcb', 0, 0, -0.4)} connections={{ pin1: 'net.VCOMH', pin2: 'net.GND' }} />
        {small('C7', '4.7uF', 'VBUS')}{small('R7', '240k', 'VCC', 'FB')}{small('R8', '12.1k', 'FB')}{small('R9', '100k', 'EN')}{small('R6', '910k', 'IREF')}
        {/* Q2 cuts the 5 V input, so no current reaches the panel through L1 and D2 while the supply is off.
            Firmware order: 3.1 V is up, reset the panel, set EN high, wait, then send display on (AFh).
            C8 with R11 turns Q2 on slowly. R12 empties VCC in about 0.3 s after EN goes low. */}
        <Fet name="Q2" p at={at('Q2')} /><Fet name="Q1" at={at('Q1')} />
        {small('R10', '100k', 'VBUS', 'GATE')}{small('R11', '10k', 'GATE', 'PULL')}{small('C8', '100nF', 'VBUS', 'GATE')}{small('C9', '1uF', 'VSW')}{small('R12', '10k', 'VCC')}
      </> : <>
        {socket ? <Socket n={n} at={at('J2')} noConnect={open} /> : <Tail mini={mini} at={put(0, y(mini.tail!.y))} />}
        {!socket && <SilkText turned={turned} text="1" side="bottom" x={(mini.tail!.pin1 === 'left' ? -1 : 1) * ((n - 1) * mini.tail!.pitch + (mini.tail!.markBeside ? 1.2 : 0.9)) / 2} y={y(mini.tail!.y) + (mini.tail!.markBeside ? 0 : mini.tail!.length / 2 + 0.6)} size={1} />}
        {/* 150 ohm from 5 V gives about 13 mA at Vf 3.0 V, and at most 18 mA at 5.5 V and Vf 2.8 V. The LED limit is 20 mA.
            Slate: 50 ohm, about 38 mA. Ticker: 27 ohm, about 73 mA, for a backlight rated 100 mA. */}
        {light.refs.map(ref => small(ref, light.value, high ? 'LED5' : 'VBUS', 'LEDA'))}{small('R4', '10k', 'BL')}<Fet name="Q1" at={at('Q1')} />
        {high && <><Fet name="Q2" p at={at('Q2')} connections={{ pin1: 'net.GATE', pin2: 'net.VBUS', pin3: 'net.LED5' }} />{small('R6', '10k', 'VBUS', 'GATE')}</>}
      </>}
      {/* Bare programming pads on the parts side, so they can still be reached with the screen in place. */}
      <connector name="J3" doNotPlace {...put(0, 0)} schX={-9.7} schY={-5} pinLabels={Object.fromEntries(service.map(([label], i) => [`pin${i + 1}`, [label.replace('+', 'P')]])) as any}
        connections={Object.fromEntries(service.map(([, net], i) => [`pin${i + 1}`, `net.${net}`])) as any}
        footprint={<footprint insertionDirection="from_above">
          {service.map((_, i) => <Fragment key={i}><smtpad shape="circle" radius={0.5} noSolderPaste portHints={[`pin${i + 1}`]} pcbX={spot(i).x} pcbY={spot(i).y} /></Fragment>)}
        </footprint>} />
      {mini.backPads && <BackPads y={y} />}
      {service.map(([label], i) => <Fragment key={label}><SilkText turned={turned} text={label} x={spot(i).x} y={spot(i).y + 0.93} size={0.85} /></Fragment>)}
      {mini.art.map(([text, side, x, v, size], i) => <Fragment key={i}>{text ? <SilkText turned={turned} text={text} side={side} x={x} y={v} size={size} /> : <SilkLogo turned={turned} side={side} x={x} y={v} size={size} />}</Fragment>)}
      <Wiring nets={wires} />
      {screenGap !== undefined && <Screen mini={mini} y={y} gap={screenGap} />}
    </schematicsheet>
  </board>
}
