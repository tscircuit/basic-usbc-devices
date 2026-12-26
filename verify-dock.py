"""Independent check of the Dock programmer and its fit on panel 6. Reads the built circuit JSON.

1. The wiring of the Dock, worked out from copper touching copper.
2. Every spring pin: the pad above it on the panel, and the net of that pad traced through the panel copper.
3. The whole USB path: computer, hub, spring pin, chip on the board.
4. Room: guide holes line up, tall parts stay below the panel, no part under a lead that sticks out.
"""
import json, math, re
from shapely.geometry import Point, LineString, Polygon, box
from shapely.affinity import rotate
from shapely.strtree import STRtree
ALL = ['top', 'inner1', 'inner2', 'bottom']
def copper(path):
    j = json.load(open(path)); by = lambda t: [e for e in j if e['type'] == t]
    comp = {e['source_component_id']: e.get('name') for e in by('source_component')}
    sp = {e['source_port_id']: f"{comp.get(e.get('source_component_id'))}.{e.get('pin_number')}" for e in by('source_port')}
    port = {e['pcb_port_id']: sp.get(e['source_port_id']) for e in by('pcb_port')}
    items, spot = [], {}
    def add(kind, name, layers, g):
        for l in layers: items.append((kind, name, l, g))
    for p in by('pcb_smtpad'):
        g = Polygon([(q['x'], q['y']) for q in p['points']]) if 'points' in p else Point(p['x'], p['y']).buffer(p['radius'], 32) if p['shape'] == 'circle' else rotate(box(p['x']-p['width']/2, p['y']-p['height']/2, p['x']+p['width']/2, p['y']+p['height']/2), p.get('ccw_rotation') or 0)
        n = port.get(p.get('pcb_port_id')); add('pad', n, [p['layer']], g); spot.setdefault(n, []).append((p['layer'], g))
    for p in by('pcb_plated_hole'):
        w, h = p.get('outer_width') or p['outer_diameter'], p.get('outer_height') or p['outer_diameter']
        add('pad', port.get(p.get('pcb_port_id')), ALL, rotate(box(p['x']-w/2, p['y']-h/2, p['x']+w/2, p['y']+h/2), p.get('ccw_rotation') or 0))
    for i, v in enumerate(by('pcb_via')): add('via', f'via{i}', ALL, Point(v['x'], v['y']).buffer(v['outer_diameter']/2, 32))
    for t in by('pcb_trace'):
        for a, b in zip(t['route'], t['route'][1:]):
            if a['route_type'] == b['route_type'] == 'wire' and a['layer'] == b['layer']: add('trace', '', [a['layer']], LineString([(a['x'], a['y']), (b['x'], b['y'])]).buffer(a['width']/2, 16))
    for p in by('pcb_copper_pour'):
        s = p.get('brep_shape'); ring = lambda r: [(v['x'], v['y']) for v in r['vertices']]
        add('pour', '', [p['layer']], Polygon(ring(s['outer_ring']), [ring(r) for r in s['inner_rings']]) if s else Polygon([(q['x'], q['y']) for q in p['points']]))
    par = list(range(len(items)))
    def f(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    tree, first = STRtree([i[3] for i in items]), {}
    for a, i in enumerate(items):
        if i[0] in ('pad', 'via') and i[1]:
            if i[1] in first and (i[0] == 'via' or items[first[i[1]]][3].equals(i[3])): par[f(a)] = f(first[i[1]])
            first.setdefault(i[1], a)
        for b in tree.query(i[3]):
            if b > a and items[b][2] == i[2] and i[3].intersects(items[b][3]): par[f(int(b))] = f(a)
    where = {}
    for a, i in enumerate(items):
        if i[0] == 'pad' and i[1]: where.setdefault(i[1], f(a))
    gap = 9
    for a, i in enumerate(items):
        for b in tree.query(i[3].buffer(.3)):
            if b > a and items[b][2] == i[2] and f(int(b)) != f(a): gap = min(gap, i[3].distance(items[b][3]))
    return j, by, where, spot, comp, gap
bad = 0
def need(ok, text):
    global bad
    if not ok: print('  FAIL', text); bad += 1
dj, dby, dock, dspot, dcomp, gap = copper('output/dock.circuit.json')
pj, pby, panel, pspot, pcomp, _ = copper('output/panel6.circuit.json')
pins = json.load(open('output/dock.pins.json')); board = dby('pcb_board')[0]
X0, Y0 = 0, -5.8  # Middle of the Dock in panel positions.
same = lambda a, b: need(a in dock and dock.get(a) == dock.get(b), f'dock {a} - {b}')
P = {(p['tag'], p['kind']): p['pin'] + '.1' for p in pins}
# ---- Dock wiring, typed from the CH334F, CH32X035 and 74HC4052 datasheets ----
for a, b in [('J1.6', 'R1.1'), ('J1.12', 'R2.1'), ('J1.7', 'J1.9'), ('J1.8', 'J1.10'), ('J1.7', 'D1.1'), ('J1.8', 'D1.3'), ('J1.7', 'U2.14'), ('J1.8', 'U2.15'), ('J1.15', 'J1.16'), ('J1.15', 'D1.5'), ('J1.15', 'U1.19'), ('J1.15', 'U2.19'), ('J1.15', 'U5.1'), ('J1.15', 'U5.3'),
             ('U2.9', 'U1.14'), ('U2.10', 'U1.15'), ('U5.5', 'U3.1'), ('U5.5', 'U4.16'), ('Q1.2', 'J1.15'), ('Q2.2', 'J1.15'), ('Q1.1', 'Q3.3'), ('Q2.1', 'Q4.3'), ('R11.2', 'Q1.1'), ('R13.2', 'Q2.1'), ('R11.1', 'J1.15'), ('R13.1', 'J1.15'), ('Q3.1', 'U3.8'), ('Q4.1', 'U3.5'), ('R12.2', 'Q3.1'), ('R14.2', 'Q4.1'), ('R12.1', 'U5.5'), ('R14.1', 'U5.5'),
             ('U3.14', 'U4.13'), ('U3.16', 'U4.3'), ('R8.2', 'U4.3'), ('R8.1', 'U5.5'), ('U3.2', 'U4.10'), ('U3.3', 'U4.9'), ('U3.17', 'U1.9'), ('U3.18', 'U1.10'), ('SW1.2', 'U3.18'), ('SW1.1', 'R6.2'), ('R6.1', 'U5.5'), ('U3.4', 'LED1.2'), ('LED1.1', 'R7.2'), ('R7.1', 'U5.5'), ('R21.1', 'U3.7'), ('R22.1', 'U3.7'), ('R23.1', 'U3.7')]: same(a, b)
for hub, y, n in (('U1', 'Y1', 1), ('U2', 'Y2', 2)):
    for a, b in ((f'{hub}.3', f'{y}.1'), (f'{hub}.4', f'{y}.3'), (f'{hub}.20', f'C{n}2.1'), (f'{hub}.20', f'C{n}3.1'), (f'{hub}.19', f'C{n}1.1'), (f'C{n}4.1', f'{y}.1'), (f'C{n}5.1', f'{y}.3'), (f'{hub}.1', f'R{5-n if n == 1 else 3}.2')): same(a, b)
for p in ['U1.18', 'U1.25', 'U2.18', 'U2.25', 'U3.21', 'U4.6', 'U4.7', 'U4.8', 'U5.2', 'Q3.2', 'Q4.2', 'D1.2', 'Y1.2', 'Y1.4', 'Y2.2', 'Y2.4', 'R1.2', 'R2.2', 'R9.2', 'R10.2', *[f'J1.{i}' for i in (2, 3, 4, 13, 14)], *[f'C{i}.2' for i in (1, 11, 12, 13, 14, 15, 21, 22, 23, 24, 25, 31, 32, 41, 51, 52, 61, 62)], *[v for (t, k), v in P.items() if k == 'GND']]: same(p, 'J1.1')
HUB = {'D': ('U2.11', 'U2.12'), 'E': ('U2.7', 'U2.8'), 'F': ('U2.5', 'U2.6'), 'C': ('U1.11', 'U1.12'), 'A': ('U1.7', 'U1.8'), 'B': ('U1.5', 'U1.6')}
MUX = {'D': ('U4.1', 'U4.12'), 'E': ('U4.5', 'U4.14'), 'F': ('U4.2', 'U4.15')}
LOAD = {'A': 'R21.2', 'B': 'R22.2', 'C': 'R23.2'}
for t, (m, p) in HUB.items(): same(P[t, 'DM'], m); same(P[t, 'DP'], p); same(P[t, 'VBUS'], ('Q1.3' if t in 'ABC' else 'Q2.3'))
for t, (d, c) in MUX.items(): same(P[t, 'DIO'], d); same(P[t, 'CLK'], c)
for t, r in LOAD.items(): same(P[t, 'DP'], r)
rails = ['J1.1', 'J1.15', 'J1.6', 'J1.12', 'J1.7', 'J1.8', 'U5.5', 'U1.20', 'U2.20', 'Q1.3', 'Q2.3', 'Q1.1', 'Q2.1', 'U1.14', 'U1.15', 'U4.3', 'U4.13', 'U4.9', 'U4.10', 'U3.4', 'U3.5', 'U3.7', 'U3.8', 'U3.17', 'U3.18', 'SW1.1', 'U1.3', 'U1.4', 'U2.3', 'U2.4', *[x for v in HUB.values() for x in v], *[x for v in MUX.values() for x in v]]
need(len({dock[r] for r in rails}) == len(rails), 'two dock nets are joined')
print(f'dock wiring checked; smallest gap {gap:.3f} mm'); need(gap > .099, 'spacing')
# ---- spring pin to panel pad to chip ----
CHIP = {'A': dict(DM='U3.15', DP='U3.14', VBUS='J3.2', GND='J3.1'), 'C': dict(DM='U1.15', DP='U1.14', VBUS='U4.3', GND='U1.18'), 'D': dict(DM='U1.27', DP='U1.28', DIO='U1.19', CLK='U1.22', VBUS='U2.1', GND='U1.29'), 'E': dict(DM='U1.17', DP='U1.18', DIO='U1.14', CLK='U1.16', VBUS='U2.1', GND='U1.21')}
CHIP['B'], CHIP['F'] = CHIP['A'], CHIP['D']; name = dict(A='Resetter A', B='Resetter B', C='Motor driver', D='Slate', E='Marquee', F='Ticker'); worst = 9
for p in pins:
    x, y = p['x'], p['y']; g = dspot[p['pin'] + '.1'][0][1].centroid
    need(math.dist((g.x + X0, g.y + Y0), (x, y)) < .01, f"{p['pin']} is not where the list says")
    hit = [(n, a) for n, v in pspot.items() for l, a in v if l == 'bottom' and a.distance(Point(x, y)) < .01]
    if len(hit) != 1: need(False, f"{p['pin']} touches {len(hit)} pads"); continue
    n, area = hit[0]; worst = min(worst, area.boundary.distance(Point(x, y)))
    ref, num = CHIP[p['tag']][p['kind']].split('.'); need(panel[n] == panel[f"{ref}_{p['tag']}.{num}"], f"{p['pin']} pad {n} does not reach {ref}.{num} on {name[p['tag']]}")
    others = [v for k, v in CHIP[p['tag']].items() if k != p['kind']]
    need(all(panel[n] != panel[f"{o.split('.')[0]}_{p['tag']}.{o.split('.')[1]}"] for o in others), f"{p['pin']} is shorted to another line")
for t in 'ABCDEF': print(f"  {name[t]:13} " + ', '.join(f"{p['kind']} {p['pin']}" for p in pins if p['tag'] == t))
print(f'{len(pins)} spring pins land on the right pads, {worst:.2f} mm from the pad edge or more'); need(worst > .6, 'a pin is too close to a pad edge')
# Other bare metal on the back of the panel must stay away from the pins.
metal = [(n, a) for n, v in pspot.items() for l, a in v if l == 'bottom'] + [(None, Point(e['x'], e['y']).buffer(max(e.get('outer_width') or e['outer_diameter'], e.get('outer_height') or e['outer_diameter'])/2)) for e in pby('pcb_plated_hole')]
near = min(a.distance(Point(p['x'], p['y'])) for p in pins for n, a in metal if a.distance(Point(p['x'], p['y'])) > .01); print(f'nearest other bare metal {near:.2f} mm from a pin'); need(near > .75, 'pin can touch other metal')
# ---- fit ----
holes = [e for e in dby('pcb_hole') if e['hole_diameter'] == 2.2]; ph = [e for e in pby('pcb_hole') if e['hole_diameter'] > 1.9]
guide = [h for h in holes if any(math.dist((h['x']+X0, h['y']+Y0), (q['x'], q['y'])) < .01 for q in ph)]; rest = [h for h in holes if h not in guide]
need(len(guide) == 4 and len(rest) == 2, f'{len(guide)} guide holes line up'); W, H = pby('pcb_board')[0]['width'], pby('pcb_board')[0]['height']
slots = [Polygon([(q['x'], q['y']) for q in e['points']]) for e in pby('pcb_cutout')]
for h in rest:
    r = Point(h['x']+X0, h['y']+Y0).buffer(2); need(box(-W/2, -H/2, W/2, H/2).contains(r) and not any(s.intersects(r) for s in slots), 'a support has no panel above it')
low = [e for e in dby('pcb_component') + dby('pcb_solder_paste') if e['layer'] == 'bottom']; need(not low, 'parts on the bottom')
leads = [Point(e['x'], e['y']) for e in pby('pcb_plated_hole') if e.get('hole_diameter') and e['hole_diameter'] > .9]  # screw terminal, about 2.7 mm below the panel
for c in dby('pcb_component'):
    n = dcomp.get(c['source_component_id'], ''); a = box(c['center']['x']+X0-c['width']/2, c['center']['y']+Y0-c['height']/2, c['center']['x']+X0+c['width']/2, c['center']['y']+Y0+c['height']/2)
    need(n == 'J1' or all(a.distance(l) > 1 for l in leads), f'{n} is under a screw terminal lead')
need(not [e for e in dj if e['type'].endswith('_error')], 'tscircuit errors')
print(f"{board['width']:.1f} x {board['height']:.1f} mm, {len(guide)} guide holes line up, {len(rest)} supports under the rail, all parts on top")
print('FAILED' if bad else 'All checks passed', bad or ''); raise SystemExit(bool(bad))
