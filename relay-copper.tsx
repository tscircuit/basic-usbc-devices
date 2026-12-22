// Positions in mm in the relay frame. J1 pin 1 anchors the same routes
// seven mm lower on the taller electromagnet board.
type Point = string | [number, number] | [number, number, 'bottom' | 'top']
const port = (p: string) => '.' + p.replace('.', ' > .pin')
function paths(routes: Point[][]) {
  return routes.map(route => route.flatMap((p): (string | {
    x: number, y: number, via?: boolean, toLayer?: 'top'|'bottom',
  })[] => {
    if (typeof p === 'string') return [port(p)]
    const [x, y, layer] = p
    const point = { x, y: y + 9.2 }
    return layer ? [point, { ...point, via: true, toLayer: layer }, point] : [point]
  }))
}

function Copper({from, net, routes, width=0.2}: {
  from: string, net: string, routes: Point[][], width?: number
}) {
  return <trace from={port(from)} to={'net.'+net} width={width} pcbPaths={paths(routes)}
    pcbPathRelativeTo=".J1 > .pin1" />
}

export function ControllerCopper({magnet = false} = {}) {
  const coilSupply: Point[][] = magnet ? [
    ['D1.5',[-0.5,0.5],'EM1.1'],
    ['EM1.1',[0.3,5.3],'D2.1'],
  ] : [
    ['D1.5',[-0.5,0.6,'bottom'],[-0.5,3.05],'K1.2'],
    ['K1.2',[-0.6,3.15],[3.1,3.15,'bottom'],[6.9,3.15,'top'],[7.75,4],'D2.1'],
  ]
  return <>
    {/* Load copper runs only on top and has no vias. K1 pins 3 and 4
        are the same moving contact. J2 is rotated towards the upper edge. */}
    {!magnet && <>
      <Copper from="K1.6" net="CONTACT_NC" width={0.8} routes={[
        ['K1.6',[-7.18,2.11],[-7.18,7.67],'J2.3'],
      ]} />
      <Copper from="K1.1" net="CONTACT_NO" width={0.8} routes={[
        ['K1.1',[-5.08,6.49],[-3.28,8.29],[0.44,8.29],'J2.1'],
      ]} />
      <Copper from="K1.3" net="COMMON" width={0.8} routes={[
        ['K1.4','K1.3'],
        ['K1.3',[5.08,6.49],[5.8,7.21],[5.8,11.35],[3.6,13.55],[2.2,13.55],'J2.2'],
      ]} />
    </>}

    {/* Direct top-side USB routes use the two internal feedthroughs of D1. */}
    <Copper from="J1.7" net="DM" routes={[
      ['J1.7',[-0.75,-6.15],[-0.55,-5.95],[0.05,-5.95],[0.25,-6.15],'J1.9'],
      ['J1.7',[-0.75,-6.25],[-1.45,-5.55],'D1.1'],
      ['D1.6',[-1.45,-3.32],[-1.15,-3.62],'U1.7'],
    ]} />
    <Copper from="J1.8" net="DP" routes={[
      ['J1.8',[-0.25,-7.95],[-0.05,-8.15],[0.55,-8.15],[0.75,-7.95],'J1.10'],
      ['J1.10',[0.75,-5.9],[0.45,-5.6],'D1.3'],
      ['D1.4',[0.75,-2.7],[1.17,-3.12],'U1.6'],
      ['D1.4',[1.35,-2.7],'TP2.1'],
    ]} />
    <Copper from="J1.6" net="CC1" routes={[
      ['J1.6', [-1.25,-8.95], [-1.85,-9.55], [-5.9,-9.55], [-7.175,-8.275], 'R1.1'],
    ]} />
    <Copper from="J1.12" net="CC2" routes={[
      ['J1.12', [1.75,-7.7], [1.3,-8.15], [1.3,-8.95], [2.15,-9.8], [6.575,-9.8], 'R2.1'],
    ]} />
    <Copper from="U1.10" net="V33" routes={[
      ['U1.10',[5.2,-5.12],[6.1,-6.02],'C3.1'],
    ]} />
    <Copper from="U1.1" net={magnet ? "MAGNET_EN" : "RELAY_EN"} routes={[
      ['U1.1',[9.975,-5.12],[10.78,-5.925],'R5.1'],
    ]} />
    <Copper from="MOSFET1.1" net="GATE" routes={[
      ['R5.2',[10.95,-1.875],'R3.1'], ['R3.1',[10.625,-0.375],'MOSFET1.1'],
    ]} />
    {magnet ? <Copper from="EM1.2" net="COIL_LOW" width={0.5} routes={[
      ['EM1.2',[4.05,0.95],'MOSFET1.3'],
      ['MOSFET1.3',[8.25,2.25],[9.965,3.965],'D2.2'],
    ]} /> : <Copper from="K1.5" net="COIL_LOW" width={0.3} routes={[
      ['K1.5', [-0.1,2.45],[3.45,2.45],[3.7,2.2,'bottom'],[6.75,2.2,'top'],[8,0.95],'MOSFET1.3'],
      ['MOSFET1.3',[8.25,1.85],[10.4,4],'D2.2'],
    ]} />}
    <Copper from="U1.2" net="STATUS_SINK" routes={[
      ['LED_STATUS.2',[-11.1,-8.15,'bottom'],[-11.1,-4.65],[-8.25,-1.8],[5.3,-1.8],
        [7.35,-3.85],[7.35,-4.62,'top'],'U1.2'],
    ]} />
    <Copper from="R4.2" net="BOOT" routes={[
      ['R4.2',[-2.4,-4.125,'bottom'],[-0.82,-2.545],[3.955,-2.545],[4.05,-2.45,'top'],[3.75,-2.15],'TP1.1'],
    ]} />
    <Copper from="LED_STATUS.1" net="STATUS_ANODE" routes={[
      ['LED_STATUS.1',[-8.75,-8.3],[-9.55,-7.5],[-9.55,-6.4],[-10.575,-5.375],'R_STATUS.2'],
    ]} />
    <Copper from="J1.15" net="VBUS" width={0.25} routes={[
      ['J1.15',[2.4,-5.55],[3.33,-4.62],'U1.9'],
      ['U1.9',[5.63,-4.62],[7.675,-6.665],'C2.1'],
      ['J1.15',[2.4,-7.68],[2.05,-8.03],[2.05,-8.4,'bottom'],[-2.05,-8.4,'top'],[-2.05,-8.03],[-2.4,-7.68],'J1.16'],
      ['J1.16',[-2.4,-6.25],[-2.8,-5.85],[-4.075,-5.85],'R4.1'],
      ['R4.1','C1.1'],['R4.1',[-4.1,-4.175],[-4.1,-3.775],'C4.1'],
      ['C4.1',[-2.05,-1.725],[-0.5,-1.725],'D1.5'],
      ...coilSupply,
      ['C1.1',[-7.175,-4,'bottom'],[-7.175,-4.3],[-9.9,-7.025],[-10.15,-7.025,'top'],'R_STATUS.1'],
    ]} />
    <Copper from="J1.1" net="GND" width={0.24} routes={[
      ['J1.1',[3.55,-7.03],'J1.14'], ['J1.2','J1.3'],['J1.4','J1.13'],
      ['R1.2','C1.2'],['C1.2',[-8.825,-4,'bottom']],
      ['C4.2',[-5.975,-2.95,'bottom']],
      ['D1.2',[-0.5,-4.4],[-0.22,-4.12],'U1.8'],
      ['U1.8',[6.15,-4.12,'bottom']],
      ['C3.2',[5.005,-8.475],'J1.1'],
      ['C2.2','R2.2'],['R2.2',[10.45,-8.6,'bottom']],
      ['R3.2',[9.25,-1.275],[9.25,0.9],'MOSFET1.2'],
      ['R3.2',[8.575,-1.55],[7.725,-2.4,'bottom']],
    ]} />
  </>
}
