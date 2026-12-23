import assert from 'node:assert/strict'

// Dimensions and mounting centers are part of the mechanical interface.
export function verifyM3(circuit: any[], width: number, height: number, pitchX: number, pitchY: number) {
  const board = circuit.find(e => e.type === 'pcb_board')
  assert.deepEqual([board.width, board.height], [width, height])
  const holes = circuit.filter(e => e.type === 'pcb_hole' && e.hole_diameter === 3.4)
  assert.equal(holes.length, 4)
  for (const x of [-pitchX/2, pitchX/2]) for (const y of [-pitchY/2, pitchY/2]) {
    assert.ok(holes.some(h => h.x === x && h.y === y), `Missing M3 through hole at ${x},${y}`)
    const clearance = circuit.find(e => e.type === 'pcb_keepout' && e.shape === 'circle'
      && e.center.x === x && e.center.y === y)
    assert.ok(clearance?.radius >= 3.1 && clearance.layers.includes('top') && clearance.layers.includes('bottom'))
    assert.ok(width/2 - Math.abs(x) >= 3.1 && height/2 - Math.abs(y) >= 3.1)
  }
}
