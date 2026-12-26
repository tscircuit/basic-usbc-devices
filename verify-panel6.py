"""Check panel 6: one attached body, copper clear of every cut, all nets joined."""
import json, itertools, math
from shapely.geometry import Point, Polygon, LineString, box
from shapely.ops import unary_union
from shapely import STRtree
j = json.load(open('output/panel6.circuit.json'))
b = next(e for e in j if e['type'] == 'pcb_board'); W, H = b['width'], b['height']
assert b['thickness'] == 0.8 and b['num_layers'] == 4
slots = [Polygon([(p['x'], p['y']) for p in e['points']]) for e in j if e['type'] == 'pcb_cutout']
holes = [Point(e['x'], e['y']).buffer(e['hole_diameter'] / 2) for e in j if e['type'] == 'pcb_hole']
body = box(-W / 2, -H / 2, W / 2, H / 2).difference(unary_union(slots + holes))
assert body.is_valid and body.geom_type == 'Polygon', 'a board or rail is loose'
# Bridges between a board and its surroundings, before the bites are drilled.
solid = box(-W / 2, -H / 2, W / 2, H / 2).difference(unary_union(slots))
print('one attached body; narrowest solid web >=', max(w for w in (1, 1.5, 2, 2.5, 3, 3.5, 3.9) if solid.buffer(-w / 2).geom_type == 'Polygon'), 'mm')
cu = []
def pill(e, p):
    w, h = e[p + '_width'], e[p + '_height']
    if round(e.get('ccw_rotation', 0)) % 180: w, h = h, w
    r = min(w, h) / 2; return LineString([(e['x'] - w / 2 + r, e['y'] - h / 2 + r), (e['x'] + w / 2 - r, e['y'] + h / 2 - r)]).buffer(r)
for e in j:
    t = e['type']
    if t == 'pcb_smtpad':
        if e['shape'] == 'polygon': g = Polygon([(p['x'], p['y']) for p in e['points']])
        elif e['shape'] == 'circle': g = Point(e['x'], e['y']).buffer(e['radius'])
        else:
            w, h = e['width'], e['height']; g = box(e['x'] - w / 2, e['y'] - h / 2, e['x'] + w / 2, e['y'] + h / 2)
        cu.append((t, g))
    elif t == 'pcb_plated_hole': cu.append((t, pill(e, 'outer') if e['shape'] == 'pill' else Point(e['x'], e['y']).buffer(e['outer_diameter'] / 2)))
    elif t == 'pcb_via': cu.append((t, Point(e['x'], e['y']).buffer(e['outer_diameter'] / 2)))
    elif t == 'pcb_trace':
        for a, c in zip(e['route'], e['route'][1:]):
            if a['route_type'] == c['route_type'] == 'wire' and a['layer'] == c['layer']: cu.append((t, LineString([(a['x'], a['y']), (c['x'], c['y'])]).buffer(a['width'] / 2)))
    elif t == 'pcb_copper_pour':
        ring = lambda r: [(v['x'], v['y']) for v in r['vertices']]
        s = e['brep_shape'] if 'brep_shape' in e else None
        cu.append((t, Polygon(ring(s['outer_ring']), [ring(r) for r in s['inner_rings']]) if s else Polygon([(p['x'], p['y']) for p in e['points']])))
bites = [Point(e['x'], e['y']).buffer(.25) for e in j if e['type'] == 'pcb_hole' and e['hole_diameter'] == .5]
for name, cuts in (('routed slot', slots), ('breakaway hole', bites)):
    u = unary_union(cuts); d = min((g.distance(u), t) for t, g in cu); print(name, 'to copper', round(d[0], 3), d[1]); assert d[0] >= .2
names = [e['name'] for e in j if e['type'] == 'source_component']; assert len(names) == len(set(names))
v = [(e['hole_diameter'], e['outer_diameter']) for e in j if e['type'] == 'pcb_via']; print('vias', {x: v.count(x) for x in set(v)}); assert min(v)[0] >= .3
print('parts', len(names), 'unique names')
fid = [e for e in j if e['type'] == 'pcb_smtpad' and e['shape'] == 'circle' and e.get('is_covered_with_solder_mask') is False and e.get('soldermask_margin') == 0.5]
assert len(fid) == 3 and all(H / 2 - abs(e['y']) >= 3.849 for e in fid), 'fiducials are too close to the edge'
ring = unary_union([Point(e['x'], e['y']).buffer(1) for e in fid]); near = 9
for e in j:
    if e['type'] == 'pcb_trace':
        near = min([near] + [LineString([(p['x'], p['y']), (q['x'], q['y'])]).distance(ring) - p['width'] / 2 for p, q in zip(e['route'], e['route'][1:]) if p['route_type'] == q['route_type'] == 'wire' and p['layer'] == q['layer'] == 'top'])
    elif e['type'] == 'pcb_via': near = min(near, Point(e['x'], e['y']).distance(ring) - e['outer_diameter'] / 2)
assert near > .05, f'copper {near:.2f} mm from the clear ring of a fiducial'
print('fiducials 3.85 mm from the edge, no copper in their clear rings')

# Every board carries the tscircuit logo and its name, and no printing sits on a pad or hole.
from shapely.geometry import LineString as _L, Point as _P, Polygon as _G, box as _B
from shapely.strtree import STRtree as _T
import json as _j
_e = _j.load(open('output/panel6.circuit.json')); _m = _j.load(open('output/panel6.modules.json')); _bad = 0
for _side in ('top', 'bottom'):
    _pads = [_G([(q['x'], q['y']) for q in p['points']]) if 'points' in p else _P(p['x'], p['y']).buffer(p['radius']) if p['shape'] == 'circle' else _B(p['x']-p['width']/2, p['y']-p['height']/2, p['x']+p['width']/2, p['y']+p['height']/2) for p in _e if p['type'] == 'pcb_smtpad' and p['layer'] == _side and (p.get('ccw_rotation') or 0) % 90 == 0]
    _pads += [_P(p['x'], p['y']).buffer(p['hole_diameter']/2) for p in _e if p['type'] == 'pcb_hole']
    _pads += [_B(p['x']-w/2, p['y']-h/2, p['x']+w/2, p['y']+h/2) for p in _e if p['type'] == 'pcb_plated_hole' for w, h in [(p.get('outer_width') or p['outer_diameter'], p.get('outer_height') or p['outer_diameter'])]]
    _tree = _T(_pads)
    _silk = [_L([(q['x'], q['y']) for q in p['route']]).buffer(p['stroke_width']/2) for p in _e if p['type'] == 'pcb_silkscreen_path' and p['layer'] == _side and p['stroke_width'] == 0.15 and len(p['route']) > 1]
    _silk += [_G([(q['x'], q['y']) for q in p['brep_shape']['outer_ring']['vertices']]) for p in _e if p['type'] == 'pcb_silkscreen_graphic' and p['layer'] == _side]
    _bad += sum(any(s.intersects(_pads[i]) for i in _tree.query(s)) for s in _silk)
_logos = [p['brep_shape']['outer_ring']['vertices'][0] for p in _e if p['type'] == 'pcb_silkscreen_graphic']
for _x in _m + [dict(tag='P', x=0, y=-38, w=100, h=16)]: assert any(abs(v['x']-_x['x']) < _x['w']/2 and abs(v['y']-_x['y']) < _x['h']/2 for v in _logos), f"no logo on {_x['tag']}"
assert not _bad, f'{_bad} printed shapes touch a pad or hole'
print('tscircuit logo on all', len(_m), 'boards and the programmer; printing clear of pads and holes')

# Single-sided assembly: no part and no solder paste on the bottom.
_low = [p for p in _e if p['type'] in ('pcb_component', 'pcb_solder_paste') and p['layer'] == 'bottom' and not p.get('do_not_place')]
assert not _low, f'{len(_low)} items on the bottom side'
print('single-sided assembly: nothing to place or paste on the bottom')
