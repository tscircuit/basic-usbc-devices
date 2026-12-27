"""BOM, pick-and-place and ZIP for panel 6. Usage: package-panel6.py GERBER_DIR OUT_ZIP"""
import csv, io, json, math, sys, zipfile
from pathlib import Path
O = Path('output'); gerbers, dest = Path(sys.argv[1]), Path(sys.argv[2])
j = json.loads((O / 'panel6.circuit.json').read_text())
sources = {e['source_component_id']: e for e in j if e['type'] == 'source_component'}
modules = {m['tag']: (m['name'], m['x'], m['y']) for m in json.loads((O / 'panel6.modules.json').read_text())}
small = {'J3': ('GT-USB-7010AN', 'C963370'), 'Q2': ('AO3400A', 'C20917')}
# Our drawing angle minus the JLCPCB library angle. Other imported parts match.
library_turn = {'C19268290': -90, 'C11049': 180}
programmer_turn = {'C2286': 180}
# From the middle of our footprint to the placement centre in the JLCPCB library, in mm, at 0 degrees.
library_centre = {'C165948': (0, 0.126), 'C160390': (0, -0.062)}
checked = {r['Designator']: r for r in csv.DictReader((O / 'resetter-v3-small-jlc-cpl.csv').open())}
# JLCPCB takes R11_A and R11_B for two types of parts. So the order files use plain numbers:
# resetter A 101+, resetter B 201+, motor 301+, Slate 401+, Marquee 501+, Ticker 601+, Baton 701+, programmer 801+.
def order_name(ref, tag):
    letters = ref.rstrip('0123456789'); return f"{letters}{('ABCDEFGP'.index(tag) + 1) * 100 + int(ref[len(letters):])}"
bom, cpl, got = {}, [], dict.fromkeys(modules, 0)
for e in j:
    if e['type'] != 'pcb_component' or e.get('do_not_place'): continue
    s = sources.get(e.get('source_component_id'))
    if not s or not s.get('supplier_part_numbers') or not s['supplier_part_numbers'].get('jlcpcb'): continue
    if s['name'].startswith(('TOOL', 'FID')): continue
    ref, tag = s['name'].rsplit('_', 1); name, dx, dy = modules[tag]
    mpn, sku = s['manufacturer_part_number'], s['supplier_part_numbers']['jlcpcb'][0]
    if name == 'resetter-v3':
        if ref in small: mpn, sku = small[ref]
        r = checked[ref]; x, y, turn = float(r['Mid X'][:-2]) + dx, float(r['Mid Y'][:-2]) + dy, float(r['Rotation'])
    else:
        # J2 uses the supplier footprint origin, which is not the middle of its pads.
        o = e['footprint_origin'] if ref == 'J2' and name.startswith('display') and e.get('footprint_origin') else e['center']
        x, y, turn = o['x'], o['y'], (e.get('rotation') or 0) + library_turn.get(sku, 0) + (programmer_turn.get(sku, 0) if tag == 'P' else 0)
        cx, cy = library_centre.get(sku, (0, 0)); t = math.radians(turn); x, y = x + cx * math.cos(t) - cy * math.sin(t), y + cx * math.sin(t) + cy * math.cos(t)
    bom.setdefault(sku, [mpn, []])[1].append(order_name(ref, tag)); got[tag] += 1
    cpl.append([order_name(ref, tag), f'{x:.4f}mm', f'{y:.4f}mm', 'Top', f'{turn % 360:g}'])
def text(rows):
    f = io.StringIO(); csv.writer(f, lineterminator='\n').writerows(rows); return f.getvalue()
B = text([['Comment', 'Designator', 'Footprint', 'JLCPCB Part #', 'Quantity']] + [[m, ','.join(sorted(r)), '', k, len(r)] for k, (m, r) in sorted(bom.items())])
P = text([['Designator', 'Mid X', 'Mid Y', 'Layer', 'Rotation']] + sorted(cpl))
placed = [r[0] for r in cpl]; assert len(placed) == len(set(placed)) and sorted(placed) == sorted(x for _, r in bom.values() for x in r)
want = {'A': 51, 'B': 51}; assert all(got[t] == n for t, n in want.items()), got
(O / 'panel6-bom.csv').write_text(B); (O / 'panel6-cpl.csv').write_text(P)
dest.unlink(missing_ok=True)
with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(gerbers.iterdir()): z.write(f, 'gerber/' + f.name)
    z.writestr('bom.csv', B); z.writestr('pick_and_place.csv', P)
print(len(placed), 'placements', len(bom), 'part numbers', got)
