// Adafruit 3872 nominal envelope. Coordinates are relative to the two lead holes.
// The annular face and short lead paths are illustrative, not a fabrication drawing.
type Point = [number, number, number]

function magnetObj() {
  const obj: string[] = []
  let index = 1
  function material(name: string, rgb: string) {
    obj.push('newmtl ' + name, 'Kd ' + rgb, 'endmtl', 'usemtl ' + name)
  }
  function quad(...points: Point[]) {
    for (const p of points) obj.push('v ' + p.map(n => +n.toFixed(4)).join(' '))
    obj.push(`f ${index} ${index+1} ${index+2}`, `f ${index} ${index+2} ${index+3}`)
    index += 4
  }
  // Revolve the steel cup, resin and centre pole around the mounting axis.
  function ring(r1: number, z1: number, r2: number, z2: number) {
    const point = (r: number, z: number, i: number): Point => {
      const a = i * Math.PI / 36
      return [r*Math.cos(a), 14+r*Math.sin(a), z]
    }
    for (let i=0; i<72; i++) {
      quad(point(r1,z1,i), point(r1,z1,i+1), point(r2,z2,i+1), point(r2,z2,i))
    }
  }
  material('case', '0.61 0.64 0.68')
  ring(2,0,10,0)
  ring(10,0,10,14.8)
  ring(10,14.8,9.8,15)
  ring(9.8,15,9,15)
  ring(9,15,9,14.6)
  ring(4,14.6,4,15)
  ring(4,15,0,15)
  material('resin', '0.08 0.07 0.07')
  ring(9,14.6,4,14.6)

  for (const x of [-2.5,2.5]) {
    material(x < 0 ? 'positive' : 'return', x < 0 ? '0.85 0.04 0.03' : '0.06 0.06 0.06')
    // Sweep the insulated lead through a 90-degree bend above its through-hole.
    const point = (i: number, t: number, y=0, z=0): Point => {
      const a = i*Math.PI/8
      const r = 1.5+0.55*Math.sin(a)
      return [x+0.55*Math.cos(a), 1.5-r*Math.cos(t)+y, 1+r*Math.sin(t)+z]
    }
    const end = Math.PI/2
    for (let i=0; i<16; i++) {
      quad(point(i,0,0,-1),point(i,0),point(i+1,0),point(i+1,0,0,-1))
      for (let j=0; j<8; j++) {
        const a = j*end/8, b = (j+1)*end/8
        quad(point(i,a),point(i,b),point(i+1,b),point(i+1,a))
      }
      quad(point(i,end),point(i,end,4),point(i+1,end,4),point(i+1,end))
    }
  }
  return obj.join('\n')
}

export const electromagnetModel = {
  objUrl: 'data:text/plain;base64,' + btoa(magnetObj()),
  pcbRotationOffset: 0,
  modelOriginPosition: {x: 0, y: 0, z: 0},
}
