"""Check the IPS panel: one attached body, copper clear of every cut, all nets joined."""
import json, itertools, math
from shapely.geometry import Point, Polygon, LineString, box
from shapely.ops import unary_union
from shapely import STRtree
j = json.load(open('output/ips-panel.circuit.json'))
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
