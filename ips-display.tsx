import { Fragment } from 'react'
import type { ConnectorProps } from '@tscircuit/props'
import { TYPE_C_31_M_12 } from './imports/C165948'
import { USBLC6_2SC6 } from './imports/C2687116'
import { XC6206P332MR_G } from './imports/C5446'
import { AO3400A } from './imports/C20917'
import { boardRules, R, C, Wiring, Mounts } from './common'

/**
 * One low-cost USB-C board for three BuyDisplay IPS panels. Only J2, its
 * position and the backlight switch change, so a mixed panel shares feeders.
 *
 * The screen faces up over the parts. Its cable leaves the top edge, folds
 * under and enters J2 from above. The contacts are on the front of the cable,
 * so after the fold they face the PCB. J2 is therefore a bottom-contact part.
 */
export interface Panel {
  id: string, title: string, controller: string
  /** Outline and cable length from the BuyDisplay datasheet, mm. */
  screen: { width: number, height: number, thickness: number, cable: number, round?: boolean }
  connector: { mpn: string, jlcpcb: string, model: { uuid: string, origin: [number, number], rotation?: number } }
  /** Net on each cable pin, pin 1 first. */
  cable: (string | null)[]
  fpc: [number, number]
  /** Parts around J2 and U1. The slim layout keeps the cable path clear of U1. */
  layout: 'side' | 'center'
  highSideBacklight?: boolean
}
const GND = 'GND', V = 'V3V3'
export const panels: Record<'round' | 'tall' | 'wide', Panel> = {
  round: {
    id: 'display-round-1p5', title: 'ER-TFT1.50-1  360 x 360 round', controller: 'ST77916 QSPI',
    screen: { width: 40.46, height: 41.96, thickness: 2.16, cable: 29.89, round: true },
    connector: { mpn: 'AFC07-S16FCC-00', jlcpcb: 'C11053', model: { uuid: '0aea30db7ae942ddb405485a5cff3bde', origin: [0, 1.3] } },
    cable: ['LEDK', 'LEDA', GND, 'CS', 'SCK', 'RESET', 'IO3', 'IO2', 'IO1', 'IO0', 'TE', V, V, GND, GND, GND],
    fpc: [-2.6, 0.5], layout: 'side',
  },
  tall: {
    id: 'display-ips-1p47', title: 'ER-TFT1.47-2  172 x 320', controller: 'ST7789P3 SPI',
    screen: { width: 19.65, height: 36.76, thickness: 1.56, cable: 21 },
    connector: { mpn: 'FPC 0.5MM 8P Pull type H2.0mm bottom contact', jlcpcb: 'C11049', model: { uuid: '3a501bcec9f84cc4983b600fbedb3780', origin: [-10.2, -6.91], rotation: 180 } },
    // The panel ties its LED cathode to GND, so the switch is on the anode.
    cable: ['LEDA', GND, 'RESET', 'IO1', 'IO0', 'SCK', V, 'CS'],
    fpc: [-0.8, 4], layout: 'side', highSideBacklight: true,
  },
  wide: {
    id: 'display-ips-2p0', title: 'ER-TFT020-7  240 x 320', controller: 'ST7789 SPI',
    screen: { width: 34.6, height: 47.8, thickness: 1.95, cable: 24.76 },
    connector: { mpn: 'AFC07-S22FCC-00', jlcpcb: 'C11056', model: { uuid: 'dbac3fee684f47799ca9159868854103', origin: [0, 1.2] } },
    // IM2:0 = 110 selects 4-wire SPI. The interfacing sheet grounds D7:0 and RD.
    cable: ['LEDA', 'LEDK', V, V, GND, V, ...Array(8).fill(GND), GND, 'IO1', 'SCK', 'CS', 'TE', 'RESET', 'IO0', GND],
    fpc: [0, 8], layout: 'center',
  },
}
// CH32X033F8P6 pins. IO0 is SPI MOSI. IO1 is DC on the SPI panels.
const mcu: Record<string, number> = { IO0: 2, BL: 3, DM: 5, DP: 6, GND: 7, V3V3: 9, CS: 11, RESET: 12, IO3: 14, IO2: 15, IO1: 16, TE: 17, SCK: 20 }
const mcuLabels = { 1: 'PA6', 2: 'PA7_MOSI', 3: 'PB1', 4: 'PB7', 5: 'UDM', 6: 'UDP_BOOT', 7: 'GND', 8: 'PC18', 9: 'VDD', 10: 'PA9', 11: 'PA11', 12: 'PA10', 13: 'PC3', 14: 'PA0', 15: 'PA1', 16: 'PA2', 17: 'PA3', 18: 'PC19', 19: 'PA4', 20: 'PA5_SCK' }

/**
 * 0.5 mm slide-lock, bottom-contact ZIF connectors, checked against EasyEDA.
 * Drawn with pin 1 on the right and the cable mouth facing down. C11049 comes
 * from another maker and uses different anchors.
 */
export function Zif({ positions, mpn, jlcpcb, model, ...props }: { positions: number } & Panel['connector'] & Partial<ConnectorProps>) {
  const pins = Array.from({ length: positions }, (_, i) => i + 1), end = (positions - 1) / 4
  const land = jlcpcb === 'C11049' ? { y: 0.937, anchor: 1.95, width: 2.4, height: 2.75, body: 5.2 } : { y: 1.13, anchor: 1.65, width: 2, height: 3, body: end + 3.05 }
  const url = `https://modelcdn.tscircuit.com/easyeda_models/assets/${jlcpcb}`
  const x = land.body + 0.1
  return <connector {...props} name={props.name!} manufacturerPartNumber={mpn} supplierPartNumbers={{ jlcpcb: [jlcpcb] }}
    pinLabels={Object.fromEntries([...pins, positions + 1, positions + 2].map(p => [`pin${p}`, [`pin${p}`]]))}
    cadModel={{ objUrl: `${url}.obj?uuid=${model.uuid}`, stepUrl: `${url}.step?uuid=${model.uuid}`, pcbRotationOffset: model.rotation ?? 0, modelOriginPosition: { x: model.origin[0], y: model.origin[1], z: 0 } } as any}
    footprint={<footprint>
      {pins.map(p => <Fragment key={p}><smtpad shape="rect" portHints={[`pin${p}`]} pcbX={end - (p - 1) * 0.5} pcbY={land.y} width={0.3} height={1.5} /></Fragment>)}
      {[-1, 1].map((side, i) => <Fragment key={side}><smtpad shape="rect" portHints={[`pin${positions + 1 + i}`]} pcbX={side * (end + land.anchor)} pcbY={-land.y} width={land.width} height={land.height} /></Fragment>)}
      <silkscreenpath route={[{ x: -land.body, y: -3.95 }, { x: land.body, y: -3.95 }]} />
      <courtyardoutline outline={[{ x: -x, y: 2 }, { x, y: 2 }, { x, y: -4.1 }, { x: -x, y: -4.1 }, { x: -x, y: 2 }]} />
    </footprint>} />
}

type Spot = [x: number, y: number, rotation?: number]
const spots: Record<Panel['layout'], Record<string, Spot>> = {
  side: { U1: [8.2, 7, 90], C3: [8.6, 1.15], C2: [-4.65, -3.2], C4: [-1.1, -2.65], R6: [2.4, -2.65], R7: [5.85, -2.65], Q1: [9.4, -4.8], R4: [8.6, -0.6], R3: [5, -5.4], TP1: [-4.6, -5.6], TP2: [2.5, -5.2] },
  center: { U1: [0, 1, 90], C3: [4.7, -4.6], C2: [-8.4, -1.9], C4: [8.2, 3.4], R6: [8.2, 1.7], R7: [8.2, 0], Q1: [8.7, -4.8], R4: [8.2, -2], R3: [-8.2, 0.4], TP1: [-4.6, -5.4], TP2: [2.4, -5.6] },
}

/** AO3401A. Same SOT-23 pads as AO3400A: 1 gate, 2 source, 3 drain. */
function HighSideSwitch(props: any) {
  return <mosfet channelType="p" mosfetMode="enhancement" manufacturerPartNumber="AO3401A" supplierPartNumbers={{ jlcpcb: ['C15127'] }}
    pinLabels={{ pin1: 'gate', pin2: 'source', pin3: 'drain' } as any}
    footprint={<footprint>
      <smtpad portHints={['pin1']} pcbX={1} pcbY={-0.95} width={1} height={0.65} shape="rect" />
      <smtpad portHints={['pin2']} pcbX={1} pcbY={0.95} width={1} height={0.65} shape="rect" />
      <smtpad portHints={['pin3']} pcbX={-1} pcbY={0} width={1} height={0.65} shape="rect" />
      <courtyardrect width={3.5} height={3.4} />
    </footprint>} {...props} />
}

/** View-only outline of the bought-in panel, from its datasheet. Never placed or fabricated. */
function ScreenOutline({ panel, gap }: { panel: Panel, gap: number }) {
  const { width, height, thickness, round } = panel.screen
  const slab = (name: string, w: number, h: number, t: number, z: number, color: number[], dy = 0) => <chip name={name} pcbX={panel.fpc[0]} pcbY={-17 + height / 2} schX={15} schY={8} allowOffBoard obstructsWithinBounds={false}
    footprint={<footprint><fabricationnotetext text={name} pcbX={0} pcbY={0} fontSize={1} /></footprint>}
    cadModel={{ jscad: { type: 'colorize', color, shape: { type: 'translate', vector: [0, dy, z], shape: round ? { type: 'cylinder', height: t, radius: w / 2, segments: 96 } : { type: 'cuboid', size: [w, h, t] } } } } as any} />
  return <>
    {slab('SCREEN', width, height, thickness, gap + thickness / 2, [0.07, 0.07, 0.08])}
    {slab('SCREEN_AREA', width - 2.3, height - (round ? 0 : 6), 0.1, gap + thickness + 0.05, [0.1, 0.4, 0.85], round ? 0 : -1.2)}
  </>
}

export function IpsDisplay({ panel, screenGap }: { panel: Panel, screenGap?: number }) {
  const at = spots[panel.layout], n = panel.cable.length, high = panel.highSideBacklight
  const pos = (ref: string) => { const [pcbX, pcbY, pcbRotation = 0] = at[ref]; return { pcbX, pcbY, pcbRotation } }
  const xy = (ref: string) => ({ x: at[ref][0], y: at[ref][1] })
  const wires: Record<string, string[]> = {
    CC1: ['.J1 > .pin6'], CC2: ['.J1 > .pin12'],
    DM: ['.J1 > .pin7', '.J1 > .pin9', '.D1 > .pin1', '.D1 > .pin6'],
    DP: ['.J1 > .pin8', '.J1 > .pin10', '.D1 > .pin3', '.D1 > .pin4'],
    VBUS: ['.J1 > .pin15', '.J1 > .pin16', '.D1 > .pin5', '.U2 > .pin3'],
    // XC6206 in SOT-23 is 1 VSS, 2 VOUT, 3 VIN.
    V3V3: ['.U2 > .pin2'],
    GND: ['.J1 > .pin1', '.J1 > .pin2', '.J1 > .pin3', '.J1 > .pin4', '.J1 > .pin13', '.J1 > .pin14', '.D1 > .pin2', '.U2 > .pin1', '.Q1 > .pin2', `.J2 > .pin${n + 1}`, `.J2 > .pin${n + 2}`],
    BL: ['.Q1 > .pin1'], [high ? 'BL_GATE' : 'LEDK']: ['.Q1 > .pin3'],
  }
  // Cable pin 1 lands on the last contact because J2 sits with its mouth up.
  const open: string[] = []
  panel.cable.forEach((net, i) => { const pin = `pin${n - i}`; if (net) (wires[net] ??= []).push(`.J2 > .${pin}`); else open.push(pin) })
  const used = new Set<number>()
  for (const [net, pin] of Object.entries(mcu)) if (net === 'BL' || wires[net]) { (wires[net] ??= []).push(`.U1 > .pin${pin}`); used.add(pin) }
  const spare = Array.from({ length: 20 }, (_, i) => i + 1).filter(p => !used.has(p)).map(p => `pin${p}`)
  const sx = (x: number, y: number) => ({ schX: x, schY: y })
  return <board {...boardRules} height={34} name={panel.id} minTraceWidth={0.15} schMaxTraceDistance={1} schLayout={{ layoutMode: 'none' }} schStyle={{ defaultPassiveSize: 'xs' }}
    pcbSx={{ '& footprint silkscreentext': { visibility: 'hidden' }, '& capacitor silkscreentext': { visibility: 'hidden' }, '& resistor silkscreentext': { visibility: 'hidden' }, '& testpoint silkscreentext': { visibility: 'hidden' } } as any}>
    <schematicsheet name="sheet" displayName={`USB-C display / ${panel.title}`} sheetSize="A4">
      <copperpour name="GROUND" layer="bottom" connectsTo="net.GND" clearance={0.2} boardEdgeMargin={0.6} />
      {[...new Set([...Object.keys(wires), 'BOOT'])].map(net => <Fragment key={net}><net name={net} /></Fragment>)}
      <Mounts height={34} />
      <schematictext text="USB-C  /  5 V" schX={-10} schY={9} fontSize={0.4} />
      <schematictext text="CH32X033F8P6  /  3.3 V" schX={0} schY={9} fontSize={0.4} />
      <schematictext text={`${panel.title}  /  ${panel.controller}`} schX={9.5} schY={9} fontSize={0.35} />
      <TYPE_C_31_M_12 name="J1" pcbX={0} pcbY={-11.2} {...sx(-11.5, 5)} noConnect={['pin5', 'pin11']}
        pinAttributes={{ pin13: { requiresGround: true }, pin14: { requiresGround: true }, pin15: { providesPower: true, providesVoltage: 5 }, pin16: { providesPower: true, providesVoltage: 5 } }} />
      <USBLC6_2SC6 name="D1" pcbX={-0.5} pcbY={-5.85} {...sx(-6.5, 5)} internallyConnectedPins={[['pin1', 'pin6'], ['pin3', 'pin4']]} />
      <R name="R1" value="5.1k" x={-8} y={-9.6} {...sx(-12, 1)} a="net.CC1" b="net.GND" />
      <R name="R2" value="5.1k" x={8} y={-9.6} {...sx(-9, 1)} a="net.CC2" b="net.GND" />
      <C name="C1" value="1uF" x={-8} y={-7.6} {...sx(-6, 1)} a="net.VBUS" />
      <XC6206P332MR_G name="U2" pinLabels={{ pin1: ['GND'], pin2: ['VOUT'], pin3: ['VIN'] } as any} pinAttributes={{ pin1: { requiresGround: true }, pin2: { providesPower: true, providesVoltage: 3.3 }, pin3: { requiresPower: true } } as any} pcbX={-8.4} pcbY={-4.6} {...sx(-11, -3)} />
      <C name="C2" value="4.7uF" {...xy('C2')} {...sx(-8, -3)} a="net.V3V3" />
      <chip name="U1" manufacturerPartNumber="CH32X033F8P6" supplierPartNumbers={{ jlcpcb: ['C19268290'] }} footprint="tssop20_p0.65mm_w6.4mm"
        cadModel={{ objUrl: 'https://modelcdn.tscircuit.com/easyeda_models/assets/C19268290.obj?uuid=f8ba5b4174b9490d8c445fbe2ed40b80', stepUrl: 'https://modelcdn.tscircuit.com/easyeda_models/assets/C19268290.step?uuid=f8ba5b4174b9490d8c445fbe2ed40b80', pcbRotationOffset: 0, modelOriginPosition: { x: 0, y: 0, z: 0 } } as any}
        pinLabels={Object.fromEntries(Object.entries(mcuLabels).map(([p, l]) => [`pin${p}`, [l]])) as any} noConnect={spare as any}
        pinAttributes={{ pin7: { requiresGround: true }, pin9: { requiresPower: true } } as any} {...pos('U1')} {...sx(0, 4)} />
      <C name="C3" value="100nF" {...xy('C3')} {...sx(0, -1)} a="net.V3V3" />
      <C name="C4" value="1uF" {...xy('C4')} {...sx(3, -1)} a="net.V3V3" />
      <Zif name="J2" positions={n} {...panel.connector} pcbX={panel.fpc[0]} pcbY={panel.fpc[1]} pcbRotation={180} {...sx(10, 3.5)} noConnect={open.length ? open as any : undefined} />
      {/* Two 100 ohm in parallel give about 40 mA at Vf 3.0 V. Panel maximum is 60 mA. */}
      {(['R6', 'R7'] as const).map((name, i) => <resistor key={name} name={name} resistance="100" footprint="0603" {...pos(name)} manufacturerPartNumber="0603WAF1000T5E" supplierPartNumbers={{ jlcpcb: ['C22775'] }} {...sx(7 + i * 3, -3)}
        connections={{ pin1: 'net.LEDA', pin2: high ? 'net.BL_5V' : 'net.VBUS' }} />)}
      <AO3400A name="Q1" {...pos('Q1')} {...sx(9, -6)} pinAttributes={{ pin1: { isPassive: true }, pin2: { isPassive: true, requiresGround: true }, pin3: { isPassive: true } }} />
      <R name="R4" value="10k" {...xy('R4')} {...sx(5, -6)} a="net.BL" b="net.GND" />
      <R name="R3" value="10k" {...xy('R3')} {...sx(-4, -6)} a="net.V3V3" b="net.BOOT" />
      {high && <>
        <HighSideSwitch name="Q2" pcbX={-9} pcbY={6} {...sx(13, -6)} connections={{ pin1: 'net.BL_GATE', pin2: 'net.VBUS', pin3: 'net.BL_5V' }} />
        <R name="R5" value="10k" x={-8.6} y={3} {...sx(12, -3)} a="net.VBUS" b="net.BL_GATE" />
      </>}
      <testpoint name="TP1" doNotPlace footprintVariant="pad" padDiameter={1} pcbX={at.TP1[0]} pcbY={at.TP1[1]} {...sx(-1, -6)} connections={{ pin1: 'net.BOOT' }} />
      <testpoint name="TP2" doNotPlace footprintVariant="pad" padDiameter={1} pcbX={at.TP2[0]} pcbY={at.TP2[1]} {...sx(1, -6)} connections={{ pin1: 'net.DP' }} />
      <Wiring nets={wires} />
      {screenGap !== undefined && <ScreenOutline panel={panel} gap={screenGap} />}
      <silkscreentext text="BOOT" pcbX={at.TP1[0]} pcbY={at.TP1[1] - 1.1} fontSize={0.7} />
      <silkscreentext text={panel.title.split('  ')[0]} pcbX={0} pcbY={15.6} fontSize={0.9} />
    </schematicsheet>
  </board>
}
