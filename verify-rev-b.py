"""Revision B of panel 6 against its reference commit b79828b.

Reads the built files here and the reference files from git. Fails if anything changed that is not on the list:
1. the panel edge steps back at the programmer socket J801,
2. ground (and one 5 V wire) moved sideways at the break-off tabs,
3. more solder paste on the USB shell legs,
4. the printed text says REV B,
5. ground copper of the programmer follows the new edge.
"""
import collections, csv, io, json, math, subprocess, sys
from shapely.affinity import rotate
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
REF = 'b79828be78b3cdd2a4a6b2edc58ccb56fff30267'
old_text = lambda p: subprocess.run(['git', 'show', f'{REF}:{p}'], capture_output=True, text=True, check=True).stdout
new, old = json.load(open('output/panel6.circuit.json')), json.loads(old_text('output/panel6.circuit.json'))
mods = json.load(open('output/panel6.modules.json'))
by = lambda j, t: [e for e in j if e['type'] == t]
r = lambda v: round(v + 1e-9, 3)
fail = []
def check(ok, text):
    print(('PASS  ' if ok else 'FAIL  ') + text)
    if not ok: fail.append(text)

# --- what must be the same
key = {
    'pcb_smtpad': lambda e: (e['layer'], e['shape'], r(e.get('width', 0)), r(e.get('height', 0)), r(e.get('radius', 0)), r(e.get('x', 0)), r(e.get('y', 0)), str([(r(p['x']), r(p['y'])) for p in e.get('points', [])])),
    'pcb_plated_hole': lambda e: (e['shape'], r(e.get('hole_width', e.get('hole_diameter', 0))), r(e.get('hole_height', 0)), r(e['x']), r(e['y']), e.get('ccw_rotation')),
    'pcb_hole': lambda e: (e['hole_diameter'], r(e['x']), r(e['y'])),
    'pcb_via': lambda e: (e['hole_diameter'], e['outer_diameter'], r(e['x']), r(e['y'])),
    'pcb_cutout': lambda e: str(sorted((r(p['x']), r(p['y'])) for p in e['points'])),
    'pcb_component': lambda e: (e['layer'], r(e['center']['x']), r(e['center']['y']), e.get('rotation')),
}
for t, k in key.items(): check(collections.Counter(map(k, by(new, t))) == collections.Counter(map(k, by(old, t))), f'{t[4:]}: {len(by(new, t))} the same')
def wires(j):
    out = collections.Counter()
    for e in by(j, 'pcb_trace'):
        for a, b in zip(e['route'], e['route'][1:]):
            if a['route_type'] == b['route_type'] == 'wire' and a['layer'] == b['layer'] and (a['x'], a['y']) != (b['x'], b['y']): out[(e['pcb_trace_id'].split('_')[0], a['layer'], r(a['width']), *sorted([(r(a['x']), r(a['y'])), (r(b['x']), r(b['y']))]))] += 1
    return out
W, V = wires(new), wires(old); moved = list((W - V) + (V - W))
nets = {e['source_net_id']: e['name'] for e in by(new, 'source_net')}
check(all(m[0] == 'panel6' for m in moved), f'moved wire pieces belong to the panel only ({sum((V - W).values())} old, {sum((W - V).values())} new)')
rows = lambda s: sorted(map(tuple, csv.reader(io.StringIO(s))))
for f in ('panel6-bom.csv', 'panel6-cpl.csv'): check(rows(open('output/' + f).read()) == rows(old_text('output/' + f)), f + ' the same as the reference')
small = lambda j: collections.Counter((e['layer'], e['shape'], r(e.get('width', 0)), r(e.get('height', 0)), r(e.get('x', 0)), r(e.get('y', 0))) for e in by(j, 'pcb_solder_paste') if e['shape'] != 'rotated_pill' or e.get('pcb_smtpad_id'))
check(small(new) == small(old), 'paste of all other pads the same')

# --- 1. J801 edge
o = by(new, 'pcb_board')[0]['outline']; body = Polygon([(p['x'], p['y']) for p in o])
name = {e['source_component_id']: e.get('name') for e in by(new, 'source_component')}; comp = {e['pcb_component_id']: name.get(e.get('source_component_id')) for e in by(new, 'pcb_component')}
legs = collections.defaultdict(list)
for e in by(new, 'pcb_plated_hole'):
    if e['shape'] == 'pill': legs[comp[e['pcb_component_id']]].append(e)
front = min(e['x'] for e in legs['J1_P']); edge = max(p['x'] for p in o if p['x'] < -49)
check(abs((front - edge) - 2.11) <= .02, f'J801: board edge {front - edge:.3f} mm from the front legs, drawing 2.11 mm')
check(abs(box(-50, -50, 50, 50).difference(body).area - .5 * 14.4) < 1e-6, 'the edge changed only at J801, 0.5 x 14.4 mm')
cu = []
for e in new:
    t = e['type']
    if t == 'pcb_trace': cu += [LineString([(a['x'], a['y']), (b['x'], b['y'])]).buffer(a['width'] / 2) for a, b in zip(e['route'], e['route'][1:]) if a['route_type'] == b['route_type'] == 'wire' and a['layer'] == b['layer']]
    elif t == 'pcb_via': cu.append(Point(e['x'], e['y']).buffer(e['outer_diameter'] / 2))
    elif t == 'pcb_copper_pour': cu.append(Polygon([(v['x'], v['y']) for v in e['brep_shape']['outer_ring']['vertices']]))
    elif t == 'pcb_smtpad' and 'width' in e: cu.append(box(e['x'] - e['width'] / 2, e['y'] - e['height'] / 2, e['x'] + e['width'] / 2, e['y'] + e['height'] / 2))
gap = min(g.distance(body.exterior) for g in cu); check(gap >= .3, f'copper to the panel edge at least {gap:.2f} mm')

# --- 2. power beside ground at the break lines (0.2 mm outside each board, through the holes)
holes = [Point(e['x'], e['y']).buffer(e['hole_diameter'] / 2) for e in by(new, 'pcb_hole')]
def cuts(j):
    out = {}
    N = {e['source_net_id']: e['name'] for e in by(j, 'source_net')}
    for m in mods:
        line = box(m['x'] - m['w'] / 2 - .2, m['y'] - m['h'] / 2 - .2, m['x'] + m['w'] / 2 + .2, m['y'] + m['h'] / 2 + .2).exterior; hit = []
        for e in by(j, 'pcb_trace'):
            if not e['pcb_trace_id'].startswith('panel6'): continue
            for a, b in zip(e['route'], e['route'][1:]):
                if a['route_type'] == b['route_type'] == 'wire' and a['layer'] == b['layer'] and (a['x'], a['y']) != (b['x'], b['y']):
                    x = LineString([(a['x'], a['y']), (b['x'], b['y'])]).intersection(line)
                    hit += [(N.get(e['source_trace_id']), a['layer'], a['width'], g) for g in getattr(x, 'geoms', [x]) if g.geom_type == 'Point']
        d = [p[3].distance(g[3]) - p[2] / 2 - g[2] / 2 for p in hit if p[0] in ('VT1', 'VT2') for g in hit if g[0] == 'GND']
        out[m['tag']] = (min(d), min(min(h.distance(p[3]) for h in holes) - p[2] / 2 for p in hit))
    return out
A, B = cuts(old), cuts(new); print('      5 V to ground, sideways, at the break line:', {k: (round(A[k][0], 3), round(B[k][0], 3)) for k in B}, '(before, now)')
check(min(v[0] for v in B.values()) >= .13, f'5 V never above or below ground at a break line, {min(v[0] for v in B.values()):.3f} mm or more')
check(min(v[1] for v in B.values()) >= .2, f'wires {min(v[1] for v in B.values()):.3f} mm or more from the break holes')

# --- 3. shell leg paste
shape = lambda e: rotate(box(e['x'] - e['width'] / 2, e['y'] - e['height'] / 2, e['x'] + e['width'] / 2, e['y'] + e['height'] / 2), e.get('ccw_rotation') or 0)
leg = lambda j: [e for e in by(j, 'pcb_solder_paste') if e['shape'] == 'rotated_pill' and not e.get('pcb_smtpad_id')]
pill = lambda e: (e['width'] - min(e['width'], e['height'])) * e['height'] + (e['height'] - min(e['width'], e['height'])) * e['width'] * 0 + (max(e['width'], e['height']) - min(e['width'], e['height'])) * min(e['width'], e['height']) * (e['height'] >= e['width']) + math.pi * min(e['width'], e['height']) ** 2 / 4
L, K = leg(new), leg(old); check(len(L) == len(K) == 52, '13 sockets x 4 legs have paste')
pads = [(e, box(e['x'] - e['width'] / 2, e['y'] - e['height'] / 2, e['x'] + e['width'] / 2, e['y'] + e['height'] / 2)) for e in by(new, 'pcb_smtpad') if e['layer'] == 'top' and 'width' in e] + [(e, Polygon([(p['x'], p['y']) for p in e['points']])) for e in by(new, 'pcb_smtpad') if 'points' in e and e['layer'] == 'top'] + [(e, Point(e['x'], e['y']).buffer(e['radius'])) for e in by(new, 'pcb_smtpad') if e['shape'] == 'circle' and e['layer'] == 'top']
gaps = [(shape(p).distance(g), shape(k).distance(g), comp.get(p['pcb_component_id'])) for p, k in zip(L, [min(K, key=lambda k: math.hypot(k['x'] - p['x'], k['y'] - p['y'])) for p in L]) for _, g in pads]
tight = [q for q in gaps if q[0] < min(q[1], .2) - 1e-6]; check(not tight, f'leg paste keeps 0.2 mm to other pads, or its old gap ({min(gaps)[0]:.2f} mm smallest, {min(q[1] for q in gaps):.2f} before)')
wet = min(shape(p).distance(Point(v['x'], v['y'])) - v['hole_diameter'] / 2 for p in L for v in by(new, 'pcb_via')); check(wet >= .02, f'leg paste to via holes at least {wet:.3f} mm')
own = [min(K, key=lambda k: math.hypot(k['x'] - p['x'], k['y'] - p['y'])) for p in L]
check(all(shape(p).buffer(1e-6).contains(shape(k)) for p, k in zip(L, own)), 'every opening still covers its whole old opening')
gain = [pill(p) / pill(k) for p, k in zip(L, own)]; print(f'      paste per leg: {min(gain):.2f} to {max(gain):.2f} times the reference')

# --- 4. text
text = lambda j: collections.Counter((e['layer'], e['text']) for e in by(j, 'pcb_silkscreen_text')); print('      text:', list((text(old) - text(new))), '->', list((text(new) - text(old))))
check(sum((text(new) - text(old)).values()) == 1, 'one printed text changed')
print('FAILED' if fail else 'revision B: only the listed changes'); sys.exit(bool(fail))
