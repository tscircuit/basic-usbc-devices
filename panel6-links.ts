import { backPads, minis } from './mini-displays'
import { modules } from './panel6-layout'
import { outPads } from './programmer'

/** Bare pads on the back of the resetter and the motor driver, from their board centres. */
const pads: Record<string, [kind: string, x: number, y: number, ref: string][]> = {
  'resetter-v3': [['VBUS', -6.2, 5.65, 'TP7'], ['GND', 8.15, 8.6, 'TP8'], ['DP', -11.6, 9.4, 'TP9'], ['DM', -9.9, 11.9, 'TP10']],
  motor: [['VBUS', -6.45, -7.5, 'TP3'], ['GND', -9.3, -10.2, 'TP4'], ['DP', -6.2, 0.65, 'TP5'], ['DM', -9.35, -2.95, 'TP6']],
}
export interface Link { tag: string, kind: string, net: string, x: number, y: number, ref: string, pin: number, /** Default: a round pad on the back, radius 0.7. */ layer?: 'top', radius?: number }
/** Both ends of every wire between the programmer and the boards: the back pad and the net. */
export const links: Link[] = modules.flatMap(({ name, tag, x, y }) => {
  if (name === 'programmer') return outPads.map((p, i) => ({ tag, kind: p.net, ref: 'J2', pin: i + 1, x: +(x + p.x).toFixed(3), y: +(y + p.y).toFixed(3), net: p.net, radius: 0.6 }))
  if (name === 'display-baton-side') {
    // Baton has no back pads. Its programming pads and C1 are on the parts side, and the board lies on its left side.
    const { service: { x: sx, y: sy, dx, dy }, at, top } = minis.baton, mid = (top + 0.4) / 2
    return ([['DIO', sx, sy, 'J3', 1, 0.5], ['CLK', sx + dx, sy, 'J3', 2, 0.5], ['GND', sx + dx, sy + dy, 'J3', 4, 0.5], ['VBUS', at.C1[0] - 0.42, at.C1[1], 'C1', 1, 0.25]] as const)
      .map(([kind, px, py, ref, pin, radius]) => ({ tag, kind, ref, pin, radius, layer: 'top' as const, x: +(x - (py - mid)).toFixed(3), y: +(y + px).toFixed(3), net: kind === 'GND' ? 'GND' : kind === 'VBUS' ? 'VT2' : `${tag}_${kind}` }))
  }
  const mini = minis[name.replace('display-', '') as keyof typeof minis]
  const list = mini ? backPads.map(([net, px, py], i) => [net, px, py - (mini.top + 0.4) / 2, 'J4', i + 1] as const) : pads[name].map(p => [...p, 1] as const)
  return list.map(([kind, px, py, ref, pin]) => ({ tag, kind, ref, pin, x: +(x + px).toFixed(3), y: +(y + py).toFixed(3), net: kind === 'GND' ? 'GND' : kind === 'VBUS' ? (mini ? 'VT2' : 'VT1') : `${tag}_${kind}` }))
})
