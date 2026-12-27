import type { TraceProps } from '@tscircuit/props'
import { boardRules, R, C, smallModel } from './common'
import { TYPE_C_31_M_12 as UsbC } from './imports/C165948'
import { USBLC6_2SC6 } from './imports/C2687116'
import { CH552T } from './imports/C111367'
import { TLV70245DBVR } from './imports/C66350'
import { HUSB238_002DD } from './imports/C7471904'
import { DRV8876PWPR } from './imports/C575551'
import { KF350_3_5_2P } from './imports/C474892'
import { SMBJ22A } from './imports/C353375'
import { KT_0603R } from './imports/C2286'
import { motorNotch } from './panel6-layout'
import { KT_0603Y } from './imports/C2287'
import { KT_0805B } from './imports/C2293'
import { M3Mounts } from './mounts-m3'
import paths from './motor-routes.json'

const nets: Record<string, string> = {
  GND: 'J1.1 J1.2 J1.3 J1.4 J1.13 J1.14 J2.1 J2.2 J2.3 J2.4 J2.13 J2.14 D1.2 U1.18 U2.8 U2.9 U2.11 U3.9 U3.15 U3.16 U3.17 U4.2 D2.2 C9.2 TP4.1',
  VUSB: 'J1.15 J1.16 U4.1 U4.3 D1.5 TP3.1',
  VCC: 'U4.5 U1.19 R6.1 R7.1 U3.7',
  // The CH552T makes this 3.3 V itself for USB. Flash writes need its supply in 5 V mode.
  V33: 'U1.20',
  CC1: 'J1.6', CC2: 'J1.12',
  DM: 'J1.7 J1.9 D1.1 D1.6 U1.15 TP6.1',
  DP: 'J1.8 J1.10 D1.3 D1.4 U1.14 TP2.1 TP5.1',
  BOOT: 'TP1.1',
  PD_CC1: 'J2.6 U2.4', PD_CC2: 'J2.12 U2.5',
  VM: 'J2.15 J2.16 U2.1 U3.11 D2.1 C9.1',
  SDA: 'U1.4 U2.6 R6.2', SCL: 'U1.5 U2.7 R7.2',
  VMON: 'U1.2',
  PWM: 'U1.3 U3.1', PHASE: 'U1.9 U3.2', WAKE: 'U1.1 U3.3',
  FAULT_N: 'U1.10 U3.4', VREF: 'U3.5', IPROPI: 'U3.6',
  CP: 'U3.13 C10.1', CN: 'U3.14 C10.2', VCP: 'U3.12',
  MOTOR_A: 'U3.8 J3.1', MOTOR_B: 'U3.10 J3.2',
  NO_PD: 'U1.7 LED1.2', CONTRACT: 'U1.8 LED2.2', DRIVER: 'U1.13 LED3.2',
  BLUE: 'LED1.1', YELLOW: 'LED2.1', RED: 'LED3.1',
}

// Each net owns one set of explicit paths, including all branches.
// Waypoints in motor-routes.json are millimetres relative to the J1 origin.
// The remaining traces declare net membership for the schematic and DRC.
const routed = paths as Record<string, {width:number, routes:TraceProps['pcbPaths']}>
function MotorCopper() {
  return <>{Object.entries(nets).flatMap(([net, pins]) =>
    pins.split(' ').map((pin, i) => {
      const copper = i === 0 ? routed[net] : undefined
      return <trace key={pin} from={'.'+pin.replace('.', ' > .pin')} to={'net.'+net}
        width={copper?.width} pcbPaths={copper?.routes} pcbPathRelativeTo=".J1 > .pin1" />
    })
  )}</>
}

const ground = 'net.GND', logic = 'net.VCC', vm = 'net.VM'
function Control() {
  return <>
    <schematictext text="USB control   /   5 V to 4.5 V" schX={-7.5} schY={9.36} fontSize={0.45} />
    <UsbC name="J1" allowOffBoard pcbX={-6.4} pcbY={-9.2} schX={-12.75} schY={6.24}
      noConnect={['pin5','pin11']} pinAttributes={{pin15:{providesPower:true}, pin16:{providesPower:true}}} />
    <USBLC6_2SC6 name="D1" pcbX={-6.9} pcbY={-3.85} schX={-8.62} schY={6.24}
      internallyConnectedPins={[['pin1','pin6'],['pin3','pin4']]} />
    <R name="R1" value="5.1k" x={-13.6} y={-6.55} schX={-12.75} schY={3.12} a="net.CC1" b={ground} />
    <R name="R2" value="5.1k" x={-0.25} y={-8.1} rotation={90} schX={-9.75} schY={3.12} a="net.CC2" b={ground} />
    <TLV70245DBVR name="U4" pcbX={-14.3} pcbY={-2} schX={-12.2} schY={0} noConnect={['pin4']} />
    <C name="C1" value="1uF" x={-14.3} y={-4.7} schX={-9.75} schY={0} a="net.VUSB" />
    <C name="C2" value="1uF" x={-14.3} y={0.6} schX={-6.75} schY={0} a={logic} />
    <CH552T name="U1" pcbX={-5.4} pcbY={3.65} pcbRotation={180} schX={-4.05} schY={6.24}
      noConnect={['pin6','pin11','pin12','pin16','pin17']} />
    <C name="C3" value="1uF" x={-0.9} y={1.25} rotation={90} schX={-6.75} schY={3.12} a={logic} />
    <C name="C4" value="100nF" x={-1.65} y={-1.8} schX={-3.75} schY={3.12} a="net.V33" />
    <R name="R3" value="2k" x={-2.65} y={-4} schX={-3.75} schY={0} a="net.V33" b="net.BOOT" />
    {[1,2].map(i => <testpoint key={i} name={'TP'+i} doNotPlace footprintVariant="pad"
      footprint={<footprint><smtpad shape="circle" radius={0.5} portHints={['pin1']} noSolderPaste /></footprint>}
      padDiameter={1} pcbX={-3.2-i*1.5} pcbY={-1.35} schX={-1.6+i*1.6} schY={0} />)}
    {/* Bare pads on the back for flashing with spring pins: 5 V, ground, D+ and D-. */}
    {[[-6.45,-7.5],[-9.3,-10.2],[-6.2,0.65],[-9.35,-2.95]].map(([x,y],i) => <testpoint key={i} name={'TP'+(i+3)} doNotPlace footprintVariant="pad" layer="bottom"
      footprint={<footprint><smtpad shape="circle" radius={0.7} portHints={['pin1']} noSolderPaste /></footprint>}
      padDiameter={1.4} pcbX={x} pcbY={y} schX={-13+i*1.6} schY={-1.5} />)}
    <silkscreentext text="BOOT" pcbX={-9.8} pcbY={-1.2} fontSize={0.9} />
  </>
}

function Power() {
  return <>
    <schematictext text="USB PD sink   /   5, 9, 12, 15 or 20 V" schX={7.5} schY={9.36} fontSize={0.45} />
    <UsbC name="J2" allowOffBoard pcbX={6.4} pcbY={-9.2} schX={1.5} schY={6.24}
      noConnect={['pin5','pin7','pin8','pin9','pin10','pin11']}
      pinAttributes={{pin15:{providesPower:true},pin16:{providesPower:true}}} />
    <HUSB238_002DD name="U2" pcbX={7.1} pcbY={-3.1} schX={6} schY={6.24} noConnect={['pin2','pin3','pin10']} />
    <C name="C5" value="1uF" x={4.3} y={-4.3} rotation={90} schX={9.75} schY={6.24} a={vm} />
    <SMBJ22A name="D2" pcbX={14.7} pcbY={-4.5} pcbRotation={90} schX={12.75} schY={6.24} />
    {/* 82k and 13k with a 4.5 V ADC reference give the counts that 91k and 10k gave at 3.3 V. */}
    <R name="R4" value="82k" x={1.8} y={-3.3} rotation={90} schX={9.75} schY={3.12} a={vm} b="net.VMON" />
    <R name="R5" value="13k" x={1.05} y={0} rotation={90} schX={12.75} schY={3.12} a="net.VMON" b={ground} />
    <C name="C6" value="100nF" x={-0.05} y={3.6} schX={12.75} schY={0} a="net.VMON" />
    {[6,7].map(i => <resistor key={i} name={'R'+i} resistance="4.7k" footprint="0603" cadModel={smallModel('C23162', 'R0603')}
      manufacturerPartNumber="0603WAF4701T5E" supplierPartNumbers={{jlcpcb:['C23162']}}
      pcbX={-11.5} pcbY={i===6?5.6:3.6} schX={i===6?2.5:6} schY={3.12} />)}
  </>
}

function Bridge() {
  return <>
    <schematictext text="PH / EN  /  0.80 A trip" schX={5.2} schY={-1.56} fontSize={0.43} />
    <DRV8876PWPR name="U3" pcbX={7.6} pcbY={4.5} pcbRotation={90} schX={6} schY={-4.68} />
    <KF350_3_5_2P name="J3" pcbX={6.7} pcbY={11.3} pcbRotation={180} schX={12.75} schY={-3.9} />
    <C name="C7" value="100nF" x={2.6} y={5.8} rotation={90} schX={9.75} schY={-3.12} a={vm} />
    <C name="C8" value="100nF" x={2.6} y={2.4} rotation={90} schX={9.75} schY={-5.46} a="net.VCP" b={vm} />
    <capacitor name="C9" capacitance="4.7uF" footprint="1206" cadModel={smallModel('C51205', 'C1206')} pcbX={-0.3} pcbY={6.65}
      pcbRotation={90} schX={12.75} schY={-6.24} manufacturerPartNumber="CL31B475KBHNNNE" supplierPartNumbers={{jlcpcb:['C51205']}} />
    <capacitor name="C10" capacitance="22nF" footprint="0603" cadModel={smallModel('C77571', 'C0603')} pcbX={5.5} pcbY={0.6} pcbRotation={180}
      schX={9.75} schY={-7.8} manufacturerPartNumber="0603B223K500NT" supplierPartNumbers={{jlcpcb:['C77571']}} />
    <R name="R8" value="2k" x={10} y={-4} rotation={90} schX={0} schY={-3.12} a="net.WAKE" b={ground} />
    <R name="R9" value="10k" x={14.8} y={0.3} schX={0} schY={-5.46} a={logic} b="net.FAULT_N" />
    <R name="R10" value="18k" x={14.8} y={2.35} schX={2.25} schY={-7.8} a={logic} b="net.VREF" />
    <R name="R11" value="10k" x={14.8} y={4.45} schX={-0.75} schY={-7.8} a="net.VREF" b={ground} />
    <R name="R12" value="2k" x={14.8} y={6.55} schX={6} schY={-7.8} a="net.IPROPI" b={ground} />
    <R name="R13" value="2k" x={11.35} y={-1.0} rotation={90} schX={12.75} schY={-8.58} a="net.PWM" b={ground} />
    <silkscreentext text="B" pcbX={2.35} pcbY={11.3} fontSize={1.1} />
    <silkscreentext text="A" pcbX={11.1} pcbY={11.3} fontSize={1.1} />
  </>
}

function Indicators() {
  return <>
    <schematictext text="No PD   /   contract   /   bridge fault" schX={-9} schY={-2.34} fontSize={0.4} />
    {[KT_0805B, KT_0603Y, KT_0603R].map((Led, i) => {
      const x=-9.8+4.4*i, sx=-13+3.8*i, color=['BLUE','YELLOW','RED'][i]
      return <group key={color}>
        <Led name={'LED'+(i+1)} pcbX={x} pcbY={11.8} schX={sx} schY={-7.8} />
        <R name={'R'+(14+i)} value={i===0?'1k':'2k'} x={x} y={9.75} schX={sx} schY={-4.68} a={logic} b={'net.'+color} />
        <silkscreentext text={['PWR','PDO','DRV'][i]} pcbX={x} pcbY={13.55} fontSize={1} />
      </group>
    })}
  </>
}

// The front edge steps back at the USB sockets, so a cable plug never meets the board.
const n = motorNotch.w / 2, step = -15 + motorNotch.depth
const outline = [[-18,15],[18,15],[18,-15],[n,-15],[n,step],[-n,step],[-n,-15],[-18,-15]].map(([x,y]) => ({x,y}))

export function MotorBoard() {
  return <board {...boardRules} width={36} height={30} outline={outline} name="motor" routeRemaining={false}
    schLayout={{layoutMode:'none'}} schMaxTraceDistance={0.5} schStyle={{defaultPassiveSize:'xs'}}
    pcbSx={{'& footprint silkscreentext':{visibility:'hidden'},'& capacitor silkscreentext':{visibility:'hidden'},
      '& resistor silkscreentext':{visibility:'hidden'},'& testpoint silkscreentext':{visibility:'hidden'}}}>
    <schematicsheet name="motor_sheet" displayName="USB PD brushed motor" sheetSize="A4">
      <copperpour name="GROUND" layer="bottom" connectsTo="net.GND" clearance={0.2} boardEdgeMargin={0.6}/>
      <M3Mounts width={36} height={30}/>
      <Control/><Power/><Bridge/><Indicators/><MotorCopper/>
      <silkscreentext text="CTRL" pcbX={-6.4} pcbY={-12.5} layer="bottom" fontSize={1.25} />
      <silkscreentext text="PD" pcbX={6.4} pcbY={-12.5} layer="bottom" fontSize={1.25} />
    </schematicsheet>
  </board>
}
