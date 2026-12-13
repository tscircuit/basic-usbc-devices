// Nominal Hongfa HFD23/1Z envelope in mm. The EasyEDA asset for C399483
// depicts a different part. Keep the preview tied to the six actual pads.
import { lineAlphabet } from '@tscircuit/alphabet'

type Vertex = [number, number, number]
function relayObj() {
  const obj: string[] = []
  let index = 1
  function material(name: string, rgb: string) {
    obj.push('newmtl ' + name, 'Kd ' + rgb, 'endmtl', 'usemtl ' + name)
  }
  function face(...points: Vertex[]) {
    for (const p of points) obj.push('v ' + p.map(n => +n.toFixed(4)).join(' '))
    for (let i = 2; i < points.length; i++) obj.push(['f', index, index+i-1, index+i].join(' '))
    index += points.length
  }
  function box(x: number, y: number, w: number, h: number, bottom: number, top: number, bevel = 0) {
    const rim = (z: number, d = 0): Vertex[] => [
      [x-w/2+d,y-h/2+d,z], [x+w/2-d,y-h/2+d,z],
      [x+w/2-d,y+h/2-d,z], [x-w/2+d,y+h/2-d,z],
    ]
    const base = rim(bottom), edge = rim(top-bevel), lid = rim(top, bevel)
    for (let i = 0; i < 4; i++) {
      const j = (i+1)%4
      face(base[i],base[j],edge[j],edge[i])
      if (bevel) face(edge[i],edge[j],lid[j],lid[i])
    }
    face(...lid)
    face(...base.reverse())
  }
  material('pins', '0.72 0.74 0.76')
  for (const x of [-5.08,-2.54,5.08]) {
    for (const y of [-2.54,2.54]) box(x,y,0.3,0.5,-3.5,0.5)
  }
  material('case', '0.075 0.23 0.45')
  box(0,0,12.5,7.5,0.5,10,0.18)
  for (const x of [-3.7,3.7]) {
    for (const y of [-3.5,3.5]) box(x,y,1,0.5,0,0.5)
  }
  material('ink', '0.96 0.97 1')
  function label(text: string, y: number, scale: number) {
    let x = -0.4 * scale * text.length
    for (const c of text) {
      for (const {x1,y1,x2,y2} of lineAlphabet[c]) {
        const length = Math.hypot(x2-x1,y2-y1)
        if (!length) continue
        const dx = (x2-x1)*0.037/length, dy = (y2-y1)*0.037/length
        const v = (u: number, t: number): Vertex => [x+u*scale, y+t*scale, 10.01]
        face(v(x1-dx+dy,y1-dy-dx),v(x2+dx+dy,y2+dy-dx),
          v(x2+dx-dy,y2+dy+dx),v(x1-dx-dy,y1-dy+dx))
      }
      x += 0.8 * scale
    }
  }
  label('HFD23', 0.15, 2.25)
  label('005-1ZS', -1.95, 1.5)
  return obj.join('\n')
}

export const relayModel = {
  objUrl: 'data:text/plain;base64,' + btoa(relayObj()),
  pcbRotationOffset: 0,
  modelOriginPosition: { x: 0, y: 0, z: 0 },
}
