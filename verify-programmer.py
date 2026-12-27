"""Independent check of the programmer board on panel 6. Reads the built circuit JSON.

1. The wiring of the programmer, worked out from copper touching copper.
2. The whole path of every wire: programmer pin, break-off tab, frame, break-off tab, chip pin.
3. No copper from the programmer enters a board that it does not serve.
4. Every board works alone after it is snapped off: its own nets are still separate and complete.
"""
import json, math, re
from shapely.geometry import Point, LineString, Polygon, box
from shapely.affinity import rotate
from shapely.strtree import STRtree
ALL = ['top', 'inner1', 'inner2', 'bottom']
def copper(j, skip=lambda e: False):
    j = [e for e in j if not skip(e)]; by = lambda t: [e for e in j if e['type'] == t]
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
        q = min(w, h)/2; add('pad', port.get(p.get('pcb_port_id')), ALL, rotate(LineString([(p['x']-w/2+q, p['y']-h/2+q), (p['x']+w/2-q, p['y']+h/2-q)]).buffer(q, 32) if abs(w-h) > 1e-6 else Point(p['x'], p['y']).buffer(q, 32), p.get('ccw_rotation') or 0, origin=(p['x'], p['y'])))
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
data = json.load(open('output/panel6.circuit.json')); modules = json.load(open('output/panel6.modules.json'))
j, by, net, spot, comp, gap = copper(data)
same = lambda a, b: need(a in net and net.get(a) == net.get(b), f'{a} - {b}')
# ---- programmer wiring, typed from the CH334F, CH32X035 and 74HC4052 datasheets ----
for a, b in [('J1_P.6', 'R1_P.1'), ('J1_P.12', 'R2_P.1'), ('J1_P.7', 'J1_P.9'), ('J1_P.8', 'J1_P.10'), ('J1_P.7', 'D1_P.1'), ('J1_P.8', 'D1_P.3'), ('J1_P.7', 'U2_P.14'), ('J1_P.8', 'U2_P.15'), ('J1_P.15', 'J1_P.16'), ('J1_P.15', 'D1_P.5'), ('J1_P.15', 'U1_P.19'), ('J1_P.15', 'U2_P.19'), ('J1_P.15', 'U5_P.1'), ('J1_P.15', 'U5_P.3'),
             ('U2_P.5', 'U1_P.14'), ('U2_P.6', 'U1_P.15'), ('U5_P.5', 'U3_P.1'), ('U5_P.5', 'U4_P.16'), ('Q1_P.2', 'J1_P.15'), ('Q2_P.2', 'J1_P.15'), ('Q1_P.1', 'R15_P.2'), ('R15_P.1', 'Q3_P.3'), ('Q1_P.1', 'C63_P.2'), ('C63_P.1', 'J1_P.15'), ('Q2_P.1', 'R16_P.1'), ('R16_P.2', 'Q4_P.3'), ('Q2_P.1', 'C64_P.2'), ('C64_P.1', 'J1_P.15'), ('R11_P.2', 'Q1_P.1'), ('R13_P.2', 'Q2_P.1'), ('R11_P.1', 'J1_P.15'), ('R13_P.1', 'J1_P.15'), ('Q3_P.1', 'U3_P.8'), ('Q4_P.1', 'U3_P.5'), ('R12_P.2', 'Q3_P.1'), ('R14_P.2', 'Q4_P.1'), ('R12_P.1', 'U5_P.5'), ('R14_P.1', 'U5_P.5'),
             ('U3_P.14', 'U4_P.13'), ('U3_P.16', 'U4_P.3'), ('R8_P.2', 'U4_P.3'), ('R8_P.1', 'U5_P.5'), ('U3_P.2', 'U4_P.10'), ('U3_P.3', 'U4_P.9'), ('U3_P.17', 'U2_P.7'), ('U3_P.18', 'U2_P.8'), ('SW1_P.2', 'U3_P.18'), ('SW1_P.1', 'R6_P.2'), ('R6_P.1', 'U5_P.5'), ('U3_P.4', 'LED1_P.2'), ('LED1_P.1', 'R7_P.2'), ('R7_P.1', 'U5_P.5'), ('R21_P.1', 'U3_P.7'), ('R22_P.1', 'U3_P.7'), ('R23_P.1', 'U3_P.7'), ('J3_P.1', 'J1_P.1'), ('J3_P.2', 'U5_P.5'), ('J3_P.3', 'U4_P.1'), ('J3_P.4', 'U4_P.12')]: same(a, b)
for hub, y, n in (('U1', 'Y1', 1), ('U2', 'Y2', 2)):
    for a, b in ((f'{hub}_P.3', f'{y}_P.1'), (f'{hub}_P.4', f'{y}_P.3'), (f'{hub}_P.20', f'C{n}2_P.1'), (f'{hub}_P.20', f'C{n}3_P.1'), (f'{hub}_P.19', f'C{n}1_P.1'), (f'C{n}4_P.1', f'{y}_P.1'), (f'C{n}5_P.1', f'{y}_P.3'), (f'{hub}_P.1', f'R{4 if n == 1 else 3}_P.2')): same(a, b)
for p in ['U1_P.25', 'U2_P.25', 'U3_P.21', 'U4_P.6', 'U4_P.7', 'U4_P.8', 'U5_P.2', 'Q3_P.2', 'Q4_P.2', 'D1_P.2', 'Y1_P.2', 'Y1_P.4', 'Y2_P.2', 'Y2_P.4', 'R1_P.2', 'R2_P.2', 'R9_P.2', 'R10_P.2', *[f'J1_P.{i}' for i in (2, 3, 4, 13, 14)], *[f'C{i}_P.2' for i in (1, 11, 12, 13, 14, 15, 21, 22, 23, 24, 25, 31, 32, 41, 51, 52, 61, 62)]]: same(p, 'J1_P.1')
HUB = {'A': ('U2', 11, 12), 'C': ('U2', 9, 10), 'D': ('U1', 11, 12), 'F': ('U1', 9, 10), 'E': ('U1', 7, 8), 'B': ('U1', 5, 6)}
MUX = {'D': (1, 12), 'E': (5, 14), 'F': (2, 15), 'G': (4, 11)}; LOAD = {'A': 21, 'B': 22, 'C': 23}
# ---- chip pins on the boards. The hubs have no free port for Baton. ----
CHIP = {'A': dict(DM='U3.15', DP='U3.14', VBUS='J3.2', GND='J3.1'), 'C': dict(DM='U1.15', DP='U1.14', VBUS='U4.1', GND='U1.18'), 'D': dict(DM='U1.27', DP='U1.28', DIO='U1.19', CLK='U1.22', VBUS='U2.1', GND='U1.29'), 'E': dict(DM='U1.17', DP='U1.18', DIO='U1.14', CLK='U1.16', VBUS='U2.1', GND='U1.21')}
CHIP['B'], CHIP['F'] = CHIP['A'], CHIP['D']; CHIP['G'] = {k: v for k, v in CHIP['D'].items() if k not in ('DM', 'DP')}; name = dict(A='Resetter A', B='Resetter B', C='Motor driver', D='Slate', E='Marquee', F='Ticker', G='Baton', P='Programmer')
seen = {}
for t, chip in CHIP.items():
    at = lambda k: '_{}.'.format(t).join(chip[k].split('.'))
    want = {'DM': f'{HUB[t][0]}_P.{HUB[t][1]}', 'DP': f'{HUB[t][0]}_P.{HUB[t][2]}'} if t in HUB else {}
    want |= {'VBUS': 'Q1_P.3' if t in 'ABC' else 'Q2_P.3', 'GND': 'J1_P.1'}
    if t in MUX: want.update(DIO=f'U4_P.{MUX[t][0]}', CLK=f'U4_P.{MUX[t][1]}')
    for k, a in want.items(): same(a, at(k)); seen.setdefault(net.get(a), set()).add((t if k in ('DM', 'DP', 'DIO', 'CLK') else '', k if k != 'VBUS' else a))
    if t in LOAD: same(f'R{LOAD[t]}_P.2', at('DP'))
    print(f'  {name[t]:13} ' + ', '.join(f'{k} {a.replace("_P", "")} > {chip[k]}' for k, a in want.items()))
need(all(len(v) == 1 for v in seen.values()), 'two wires to the boards are joined')
rails = ['J1_P.1', 'J1_P.15', 'J1_P.6', 'J1_P.12', 'J1_P.7', 'J1_P.8', 'U5_P.5', 'U1_P.20', 'U2_P.20', 'Q1_P.3', 'Q2_P.3', 'Q1_P.1', 'Q2_P.1', 'Q3_P.3', 'Q4_P.3', 'U1_P.14', 'U1_P.15', 'U4_P.3', 'U4_P.13', 'U4_P.9', 'U4_P.10', 'U3_P.4', 'U3_P.5', 'U3_P.7', 'U3_P.8', 'U3_P.17', 'U3_P.18', 'SW1_P.1', 'U1_P.3', 'U1_P.4', 'U2_P.3', 'U2_P.4', *[f'{h}_P.{x}' for h, m, p in HUB.values() for x in (m, p)], *[f'U4_P.{x}' for v in MUX.values() for x in v]]
need(len({net[r] for r in rails}) == len(rails), 'two programmer nets are joined')
for h in ('U1', 'U2'): need(sum(net.get(f'{h}_P.18') == r for r in net.values()) == 1, f'{h} pin 18 must stay open, so the hub is self-powered')
print(f'{sum(len(CHIP[t]) for t in CHIP)} wires reach the correct chip pins; smallest gap between nets {gap:.3f} mm'); need(gap > .0999, 'spacing')
# ---- each board alone: the same nets as in its own project ----
own = {m['tag']: box(m['x'] - m['w']/2, m['y'] - m['h']/2, m['x'] + m['w']/2, m['y'] + m['h']/2) for m in modules}
frame_ids = lambda e: not any(str(e.get(k, '')).startswith(f'{t}_') for t in own for k in ('pcb_trace_id', 'pcb_via_id', 'pcb_copper_pour_id'))
serve = {}
for e in data:
    if e['type'] != 'pcb_trace' or not frame_ids(e): continue
    line = [(q['x'], q['y']) for q in e['route']]
    for t, area in own.items():
        if len(line) > 1 and LineString(line).intersects(area.buffer(-.01)): serve.setdefault(t, set()).add(e['source_trace_id'])
names = {e['source_net_id']: e['name'] for e in data if e['type'] == 'source_net' and not re.match('[A-G]_source', e['source_net_id'])}
for t, ids in sorted(serve.items()):
    got = {names.get(i, i) for i in ids}; ok = {n for n in names.values()} if t == 'P' else {'GND', 'VT1' if t in 'ABC' else 'VT2', *[f'{t}_{k}' for k in ('DM', 'DP', 'DIO', 'CLK')]}
    need(got <= ok, f'{got - ok} enters {name[t]}'); need(t == 'P' or got == {n for n in ok if (n[2:] not in ('DIO', 'CLK') or t in MUX) and (n[2:] not in ('DM', 'DP') or t in HUB)}, f'{name[t]} gets {got}')
# Every pin against the net that its own circuit declares, on the panel and on each board alone.
def declared(items):
    get = lambda k: [e for e in items if e['type'] == k]
    part = {e['source_component_id']: e.get('name') for e in get('source_component')}; label = {e['source_net_id']: e['name'] for e in get('source_net')}
    pins = {e['source_port_id']: f"{part.get(e.get('source_component_id'))}.{e.get('pin_number')}" for e in get('source_port')}; out = {}
    for e in get('source_trace'):
        for q in e['connected_source_port_ids']:
            for n in e['connected_source_net_ids']: out[pins[q]] = label[n]
    return out
# The USB protection chip D1 ties pins 1 and 6, and pins 3 and 4, inside the part.
def nets_ok(what, copper_of, nets_of):
    copper_of = dict(copper_of); d1 = [p.split('.')[0] for p in nets_of if p.split('.')[0] in ('D1', 'D1_C')]
    if d1 and 'Motor' in what:
        for x, y in ((1, 6), (3, 4)):
            keep, drop = copper_of[f'{d1[0]}.{x}'], copper_of[f'{d1[0]}.{y}']; copper_of = {p: keep if r == drop else r for p, r in copper_of.items()}
    groups, roots = {}, {}
    for p, n in nets_of.items():
        if p in copper_of: groups.setdefault(copper_of[p], set()).add(n); roots.setdefault(n, set()).add(copper_of[p])
    need(all(len(v) == 1 for v in groups.values()), f'{what}: joined nets {[sorted(v) for v in groups.values() if len(v) > 1][:4]}')
    need(all(len(v) == 1 for v in roots.values()), f'{what}: broken nets {[n for n, v in roots.items() if len(v) > 1][:6]}')
    return len(roots)
count = 0
for m in modules:
    t = m['tag']; items = json.load(open(f"output/{m['name']}.circuit.json")); nets = declared(items)
    nets_ok(f'{name[t]} alone', copper(items)[2], nets)
    count += nets_ok(f'{name[t]} on the panel', net, {p.replace('.', f'_{t}.'): n for p, n in nets.items()})
print(f'{count} nets of all eight boards are complete and separate, on the panel and alone')
low = [e for e in data if e['type'] in ('pcb_component', 'pcb_solder_paste') and e.get('layer') == 'bottom' and not e.get('do_not_place')]; need(not low, 'parts on the bottom')
b = by('pcb_board')[0]
for e in by('pcb_component'):
    if (comp.get(e.get('source_component_id')) or '').endswith('_P'): need(abs(e['center']['y']) + e['height']/2 <= b['height']/2 - 5, f"{comp[e['source_component_id']]} is on the rail")
print('no wire enters another board; nothing on the rails or the back')
print('FAILED' if bad else 'All checks passed', bad or ''); raise SystemExit(bool(bad))
