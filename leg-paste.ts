/**
 * More solder paste on the shell legs of the USB sockets.
 *
 * All sockets are top-mounted and their legs end inside the 1.6 mm board
 * (GT-USB-7010C 1.40 mm, TYPE-C-31-M-12 1.01 mm). Printing past the pad gives the slot more solder.
 * The opening grows away from the contacts and along the leg, never towards the contacts.
 * It stops 0.1 mm before a via hole and 0.2 mm before other pads, so no solder runs away.
 */
export const extra = { out: 0.4, along: 0.25, viaGap: 0.1, padGap: 0.2 }
export function addLegPaste(json: any[]): any[] {
  const legs = json.filter(e => e.type === 'pcb_plated_hole' && e.shape === 'pill'), vias = json.filter(e => e.type === 'pcb_via').map(q => ({ x: q.x, y: q.y, hw: q.hole_diameter / 2, hh: q.hole_diameter / 2, gap: extra.viaGap }))
  const pads = json.filter(e => e.type === 'pcb_smtpad' && e.layer === 'top').map(p => {
    const xs = p.points ? p.points.map((q: any) => q.x) : [p.x - (p.radius && !p.width ? p.radius : p.width / 2), p.x + (p.radius && !p.width ? p.radius : p.width / 2)]
    const ys = p.points ? p.points.map((q: any) => q.y) : [p.y - (p.radius && !p.width ? p.radius : p.height / 2), p.y + (p.radius && !p.width ? p.radius : p.height / 2)]
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], turned = Math.round(p.ccw_rotation ?? 0) % 180 === 90, hw = (x1 - x0) / 2, hh = (y1 - y0) / 2
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, hw: turned ? hh : hw, hh: turned ? hw : hh, gap: extra.padGap }
  })
  return json.map(e => {
    if (e.type !== 'pcb_solder_paste' || e.shape !== 'rotated_pill' || e.pcb_smtpad_id) return e
    const mine = legs.filter(l => l.pcb_component_id === e.pcb_component_id)
    if (mine.length !== 4) throw new Error('A USB socket has four shell legs')
    const mid = { x: mine.reduce((s, l) => s + l.x, 0) / 4, y: mine.reduce((s, l) => s + l.y, 0) / 4 }
    const r = (e.ccw_rotation ?? 0) * Math.PI / 180, side = Math.sign((e.x - mid.x) * Math.cos(r) + (e.y - mid.y) * Math.sin(r))
    // u points away from the contacts, v along the leg.
    const u = { x: side * Math.cos(r), y: side * Math.sin(r) }, v = { x: -Math.sin(r), y: Math.cos(r) }
    const w = e.width / 2, h = e.height / 2, grow = { out: extra.out, up: extra.along, down: extra.along }
    for (const q of [...vias, ...pads]) {
      const quarter = Math.abs(u.x) < 0.5, qa = quarter ? q.hh : q.hw, qb = quarter ? q.hw : q.hh
      const a = (q.x - e.x) * u.x + (q.y - e.y) * u.y, b = (q.x - e.x) * v.x + (q.y - e.y) * v.y, along = b > 0 ? 'up' : 'down'
      // Free room between the old opening and the thing to avoid, away from the contacts and along the leg.
      const roomOut = a - qa - q.gap - w, roomLen = Math.abs(b) - qb - q.gap - h
      if (a + qa + q.gap <= -w || roomOut >= grow.out || roomLen >= grow[along]) continue
      // Take back the side that costs the least paste.
      if (roomOut >= 0 && (roomLen < 0 || (grow.out - roomOut) * 2 * h <= (grow[along] - roomLen) * 2 * w)) grow.out = roomOut
      else if (roomLen >= 0) grow[along] = roomLen
      else { grow.out = 0; grow[along] = 0 }
    }
    const width = e.width + grow.out, height = e.height + grow.up + grow.down, du = grow.out / 2, dv = (grow.up - grow.down) / 2
    return { ...e, width, height, radius: Math.min(width, height) / 2, x: e.x + u.x * du + v.x * dv, y: e.y + u.y * du + v.y * dv }
  })
}
