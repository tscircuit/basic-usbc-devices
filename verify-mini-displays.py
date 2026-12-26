"""Independent check of the small screen boards. Reads the built circuit JSON.

Connectivity is worked out from copper touching copper, not from net labels.
Usage: python3 verify-mini-displays.py [folder]   (default: output)
"""
import json, math, sys
from shapely.geometry import Point, LineString, Polygon, box
from shapely.affinity import rotate
from shapely.strtree import STRtree
ALL = ['top', 'inner1', 'inner2', 'bottom']
# Cable pin 1 first, typed from the BuyDisplay datasheets.
CABLE = {
 'marquee': ['NC/GND', 'VLSS', 'VSS', 'NC', 'VDD', 'BS1', 'BS2', 'CS', 'RES', 'DC', 'RW', 'ERD'] + [f'D{i}' for i in range(8)] + ['IREF', 'VCOMH', 'VCC', 'NC/GND'],
 'slate': ['LEDA', 'LEDK', 'IM2', 'IM1', 'IM0', 'VCC'] + [f'DB{i}' for i in range(7, -1, -1)] + ['RD', 'WR', 'DC', 'CS', 'TE', 'RES', 'SDIO', 'GND'],
 'ticker': ['SDA', 'SCL', 'RS', 'RES', 'CS', 'TE', 'VDD', 'LEDK', 'LEDA', 'GND'],
 'tile': ['GND', 'LEDK', 'LEDA', 'VDD', 'GND', 'GND', 'DC', 'CS', 'SCL', 'SDA', 'RST', 'GND'],
 'baton': ['SDA', 'SCL', 'RS', 'RES', 'CS', 'GND', 'VCC', 'LEDA', 'LEDK', 'GND'],
 'speck': ['NC', 'NC', 'NC', 'NC', 'LEDA', 'VSS', 'VDD', 'NC', 'CS', 'RES', 'DC', 'SCLK', 'SDIN', 'NC', 'NC', 'NC'],
}
SLOW = dict(SCL='U1.7', SCLK='U1.7', SDA='U1.9', SDIN='U1.9', CS='U1.6', DC='U1.8', RS='U1.8', RES='U1.5', RST='U1.5')
# CH32V305GBU6: PA5 is SPI1 clock and PA7 is SPI1 data out.
FAST = dict(SCL='U1.8', SDA='U1.10', CS='U1.7', DC='U1.9', RS='U1.9', RES='U1.11', RST='U1.11', TE='U1.12')
# Slate: IM2..IM0 are low for the 8-bit 8080 bus, the unused RD is high and the unused serial data pin is low.
BUS = dict(IM2='J1.13', IM1='J1.13', IM0='J1.13', SDIO='J1.13', RD='U2.5', WR='U1.25', DC='U1.10', CS='U1.9', TE='U1.8', RES='U1.7', DB0='U1.4', DB1='U1.5', DB2='U1.11', DB3='U1.12', DB4='U1.13', DB5='U1.14', DB6='U1.15', DB7='U1.16')
HS = {'slate', 'ticker', 'tile', 'baton'}
# These use a socket whose mouth faces the top edge, so cable pin 1 lands on the last contact.
SOCKET = {'marquee', 'slate', 'ticker'}
OLED = {'CS': 'U1.10', 'RES': 'U1.11', 'DC': 'U1.12', 'RW': 'U1.13', 'ERD': 'U1.15', **{f'D{i}': f'U1.{i+2}' for i in range(8)}, 'IREF': 'R6.1', 'VCOMH': 'C6.1', 'VCC': 'D2.2', 'BS1': 'U2.5', 'BS2': 'U2.5'}
GND = {'GND', 'VSS', 'VLSS', 'NC/GND'}
# Cable pin 1 side, seen from the parts side with the USB socket down.
# Baton and Speck fold their cable at the USB end, so their pin 1 swaps sides.
PIN1 = {'marquee': -1, 'slate': -1, 'ticker': -1, 'tile': 1, 'baton': -1, 'speck': 1}
COMMON = [('J1.6', 'R1.1'), ('J1.12', 'R2.1'), ('J1.7', 'J1.9'), ('J1.7', 'D1.1'), ('J1.7', 'D1.6'), ('J1.8', 'J1.10'), ('J1.8', 'D1.3'), ('J1.8', 'D1.4'), ('J1.15', 'J1.16'), ('J1.15', 'U2.1'), ('J1.15', 'U2.3'), ('J1.15', 'D1.5'), ('U2.2', 'J1.13'),
          ('R1.2', 'J1.13'), ('R2.2', 'J1.13'), ('D1.2', 'J1.13'), *[(f'J1.{p}', 'J1.13') for p in (1, 2, 3, 4, 14)], ('C1.1', 'J1.15'), ('C2.1', 'U2.5'), ('C3.1', 'U2.5'), ('C4.1', 'U2.5'), *[(f'C{i}.2', 'J1.13') for i in (1, 2, 3, 4)]]
CHIP = {
 False: [('J1.7', 'U1.17'), ('J1.8', 'U1.18'), ('U2.5', 'U1.1'), ('U1.21', 'J1.13'), ('J3.1', 'R3.2'), ('J3.2', 'U1.18'), ('J3.3', 'J1.13')],
 True: [('J1.7', 'U1.27'), ('J1.8', 'U1.28'), ('U2.5', 'U1.21'), ('U2.5', 'U1.6'), ('U1.20', 'J1.13'), ('U1.29', 'J1.13'), ('J3.1', 'U1.19'), ('J3.2', 'U1.22'), ('J3.3', 'U2.5'), ('J3.4', 'J1.13'),
        ('Y1.1', 'U1.1'), ('Y1.3', 'U1.2'), ('Y1.2', 'J1.13'), ('Y1.4', 'J1.13'), ('C10.1', 'U1.1'), ('C11.1', 'U1.2'), ('C10.2', 'J1.13'), ('C11.2', 'J1.13'), ('C12.1', 'U1.3'), ('C12.2', 'J1.13'), ('C13.1', 'U2.5'), ('C13.2', 'J1.13')],
}
LOW_SIDE = [('Q1.1', 'U1.17'), ('R4.1', 'U1.17'), ('R4.2', 'J1.13'), ('Q1.2', 'J1.13'), ('R5.1', 'J1.15')]
EXTRA = {
 # Q2 cuts the 5 V input of the OLED supply, so VSW must not touch VBUS.
 'marquee': [('J3.4', 'U1.14'), ('J3.5', 'U1.16'), ('J3.6', 'U2.5'), ('Q2.2', 'J1.15'), ('Q2.3', 'L1.1'), ('Q2.3', 'U3.5'), ('Q2.3', 'U3.4'), ('Q2.3', 'C9.1'), ('R10.1', 'J1.15'), ('R10.2', 'Q2.1'), ('C8.1', 'J1.15'), ('C8.2', 'Q2.1'), ('R11.1', 'Q2.1'), ('R11.2', 'Q1.3'), ('Q1.1', 'U1.19'), ('R9.1', 'U1.19'), ('R9.2', 'J1.13'), ('Q1.2', 'J1.13'),
             ('L1.2', 'U3.1'), ('D2.1', 'U3.1'), ('D2.2', 'C5.1'), ('R12.1', 'D2.2'), ('R12.2', 'J1.13'), ('R7.1', 'D2.2'), ('R7.2', 'U3.3'), ('R8.1', 'U3.3'), ('R8.2', 'J1.13'), ('U3.2', 'J1.13')],
 'slate': LOW_SIDE + [('Q1.3', 'J2.21'), ('R5.2', 'J2.22'), ('R7.1', 'J1.15'), ('R7.2', 'J2.22'), ('J2.23', 'J1.13'), ('J2.24', 'J1.13')],
 'ticker': LOW_SIDE + [('Q1.3', 'J2.3'), ('R5.2', 'J2.2'), ('R7.1', 'J1.15'), ('R7.2', 'J2.2'), ('R8.1', 'J1.15'), ('R8.2', 'J2.2'), ('J2.11', 'J1.13'), ('J2.12', 'J1.13')],
 'tile': LOW_SIDE + [('Q1.3', 'J2.2'), ('R5.2', 'J2.3')],
 'baton': LOW_SIDE + [('Q1.3', 'J2.9'), ('R5.2', 'J2.8')],
 'speck': [('Q1.1', 'U1.4'), ('Q1.2', 'J1.13'), ('Q1.3', 'Q2.1'), ('R6.2', 'Q2.1'), ('R6.1', 'J1.15'), ('Q2.2', 'J1.15'), ('Q2.3', 'R5.1'), ('R5.2', 'J2.5')],
}
# Back pads for the Dock programmer: D-, D+, 5 V, ground, IO and CK. The debug pins depend on the chip.
DOCK = [('J4.1', 'J1.7'), ('J4.2', 'J1.8'), ('J4.3', 'J1.15'), ('J4.4', 'J1.13')]
# Folded cable: x0, y0, x1, y1 in mm from the middle of the USB mouth.
CABLE_AREA = {'ticker': (-7.4, 1.3, 8.1, 11.3), 'tile': (-6.3, 3.65, 6.3, 20.8), 'baton': (-4.3, 1.3, 4.3, 13.2), 'speck': (-5.6, 3.7, 5.6, 12.1)}
folder = sys.argv[1] if len(sys.argv) > 1 else 'output'; bad = 0
for k in CABLE:
    j = json.load(open(f'{folder}/display-{k}.circuit.json')); by = lambda t: [e for e in j if e['type'] == t]
    comp = {e['source_component_id']: e.get('name') for e in by('source_component')}
    sp = {e['source_port_id']: f"{comp.get(e.get('source_component_id'))}.{e.get('pin_number')}" for e in by('source_port')}
    port = {e['pcb_port_id']: sp.get(e['source_port_id']) for e in by('pcb_port')}
    items, holes = [], []
    def add(kind, name, layers, g):
        for l in layers: items.append((kind, name, l, g))
    for p in by('pcb_smtpad'):
        g = Polygon([(q['x'], q['y']) for q in p['points']]) if p['shape'] == 'polygon' else Point(p['x'], p['y']).buffer(p['radius'], 32) if p['shape'] == 'circle' else rotate(box(p['x']-p['width']/2, p['y']-p['height']/2, p['x']+p['width']/2, p['y']+p['height']/2), p.get('ccw_rotation') or 0)
        add('pad', port.get(p.get('pcb_port_id')), [p['layer']], g)
    for p in by('pcb_plated_hole'):
        w, h = p.get('outer_width') or p['outer_diameter'], p.get('outer_height') or p['outer_diameter']
        if (p.get('ccw_rotation') or 0) % 180 > 1: w, h = h, w
        r = min(w, h)/2; add('pad', port.get(p.get('pcb_port_id')), ALL, LineString([(p['x']-w/2+r, p['y']-h/2+r), (p['x']+w/2-r, p['y']+h/2-r)]).buffer(r) if w != h else Point(p['x'], p['y']).buffer(r))
    for p in by('pcb_hole'): holes.append(Point(p['x'], p['y']).buffer(p['hole_diameter']/2))
    vias = by('pcb_via')
    for i, v in enumerate(vias):
        assert v['hole_diameter'] >= .3 and v['outer_diameter'] >= .45
        add('via', f"via{i}", ALL, Point(v['x'], v['y']).buffer(v['outer_diameter']/2, 32))
    for t in by('pcb_trace'):
        r = t['route']
        for a, b in zip(r, r[1:]):
            if a['route_type'] == b['route_type'] == 'wire' and a['layer'] == b['layer']: add('trace', '', [a['layer']], LineString([(a['x'], a['y']), (b['x'], b['y'])]).buffer(a['width']/2, 16))
    par = list(range(len(items)))
    def f(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    tree = STRtree([i[3] for i in items]); first = {}
    for a, i in enumerate(items):
        if i[0] != 'trace' and i[1]:
            if i[1] in first and (i[0] == 'via' or items[first[i[1]]][3].equals(i[3])): par[f(a)] = f(first[i[1]])
            first.setdefault(i[1], a)
        for b in tree.query(i[3]):
            if b > a and items[b][2] == i[2] and i[3].intersects(items[b][3]): par[f(int(b))] = f(a)
    gap = {}
    for a, i in enumerate(items):
        for b in tree.query(i[3].buffer(.3)):
            if b > a and items[b][2] == i[2] and f(int(b)) != f(a):
                d = i[3].distance(items[b][3]); q = '-'.join(sorted((i[0], items[b][0])))
                if d < gap.get(q, (9,))[0]: gap[q] = (round(d, 3), i[1], items[b][1], i[2])
    groups = {}
    for a, i in enumerate(items):
        if i[0] == 'pad' and i[1]: groups.setdefault(f(a), set()).add(i[1])
    where = {n: g for g, ns in groups.items() for n in ns}
    want = COMMON + CHIP[k in HS] + EXTRA[k] + (DOCK if k in SOCKET else []); n = len(CABLE[k]); lone = []
    for i, name in enumerate(CABLE[k]):
        pin = f'J2.{n-i if k in SOCKET else i+1}'
        if name == 'NC':
            if len(groups[where[pin]]) > 1: print('  NC pin is wired', pin); bad += 1
            continue
        target = 'J1.13' if name in GND else 'U2.5' if name in ('VDD', 'VCC') and not (k == 'marquee' and name == 'VCC') else None if name in ('LEDA', 'LEDK') else (OLED if k == 'marquee' else BUS if k == 'slate' else FAST if k in HS else SLOW)[name]
        if target: want = want + [(pin, target)]
    for a, b in want:
        if where.get(a) != where.get(b): print('  OPEN', a, b); bad += 1
    if k in SOCKET:
        for a, b in (('J4.5', 'U1.19' if k in HS else 'U1.14'), ('J4.6', 'U1.22' if k in HS else 'U1.16')):
            if where.get(a) != where.get(b): print('  OPEN', a, b); bad += 1
    # Separate rails must stay separate.
    rails = {'GND': 'J1.13', 'VBUS': 'J1.15', '3V1': 'U2.5', 'D-': 'J1.7', 'D+': 'J1.8', 'CC1': 'J1.6', 'CC2': 'J1.12', **{f'U1.{p}': f'U1.{p}' for p in (set(range(1, 29)) - {6, 20, 21, 27, 28} if k in HS else set(range(2, 21)) - {17, 18})}}
    if k == 'marquee': rails.update(VSW='Q2.3', GATE='Q2.1', PULL='Q1.3', VCC='D2.2', SW='U3.1', FB='U3.3', IREF='R6.1', VCOMH='C6.1')
    else: rails.update(LEDA='R5.2')
    if k != 'speck' and k != 'marquee': rails.update(LEDK='Q1.3')
    ids = [where[v] for v in rails.values()]
    if len(set(ids)) != len(ids): print('  SHORT between rails'); bad += 1
    pads = {port.get(p.get('pcb_port_id')): p for p in by('pcb_smtpad')}; p1 = pads[f'J2.{n if k in SOCKET else 1}']; board = by('pcb_board')[0]
    if (p1['x'] - board['center']['x']) * PIN1[k] <= 0: print('  cable pin 1 is on the wrong side'); bad += 1
    # The folded cable is on the back. Screw heads must stay beside it: M2 heads are 3.8 mm wide, M1.6 heads 3.0 mm.
    tail = CABLE_AREA.get(k)
    for h in by('pcb_hole'):
        if tail and h['hole_diameter'] > 1:
            room = Point(h['x'] - board['center']['x'], h['y'] - board['center']['y'] + (board['height'] / 2 + .4)).distance(box(*tail)) - (1.5 if h['hole_diameter'] < 2 else 1.9)
            print(f'  screw head to cable {room:.2f} mm'); bad += room < .1
    low = [e for e in by('pcb_component') + by('pcb_solder_paste') if e['layer'] == 'bottom' and not e.get('do_not_place')]
    if any(e['type'] == 'pcb_component' for e in low): print('  a part sits on the bottom'); bad += 1
    if (p1['layer'] == 'bottom') == (k in SOCKET): print('  cable pads are on the wrong side of the board'); bad += 1
    hole = min((i[3].distance(h), i[0], i[1]) for i in items for h in holes); vh = [(v['x'], v['y']) for v in vias]
    drill = min(math.dist(a, b) for i, a in enumerate(vh) for b in vh[i+1:]) - .3
    e = board['outline'] if board.get('outline') else None
    x0, x1, y0, y1 = board['center']['x']-board['width']/2, board['center']['x']+board['width']/2, board['center']['y']-board['height']/2, board['center']['y']+board['height']/2
    edge = min(min(i[3].bounds[0]-x0, x1-i[3].bounds[2], i[3].bounds[1]-y0, y1-i[3].bounds[3]) for i in items if not (i[1] or '').startswith('J1.'))
    if any(v[0] < .099 for q, v in gap.items() if q != 'pad-pad') or gap['pad-pad'][0] < .1 or hole[0] < .19 or drill < .249 or edge < .24: print('  SPACING'); bad += 1
    errs = [e for e in j if e['type'].endswith('_error')]; bad += len(errs)
    print(k, f"{board['width']:.1f} x {board['height']:.1f} mm, vias {len(vias)}, holes {len(holes)}, connections checked {len(want)}, tscircuit errors {len(errs)}\n  min gaps {gap}\n  hole {hole[0]:.3f} drill {drill:.3f} edge {edge:.3f}")
print('FAILED' if bad else 'All checks passed', bad or ''); sys.exit(bool(bad))
