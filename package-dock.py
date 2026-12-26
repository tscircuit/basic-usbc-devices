"""BOM, pick-and-place and ZIP for the Dock programmer. Usage: package-dock.py GERBER_DIR OUT_ZIP"""
import csv, io, json, sys, zipfile
from pathlib import Path
O = Path('output'); gerbers, dest = Path(sys.argv[1]), Path(sys.argv[2])
j = json.loads((O / 'dock.circuit.json').read_text())
sources = {e['source_component_id']: e for e in j if e['type'] == 'source_component'}
# Our drawing angle minus the JLCPCB library angle. All other parts are drawn like the library.
library_turn = {'C2286': 180}
bom, cpl = {}, []
for e in j:
    if e['type'] != 'pcb_component' or e.get('do_not_place'): continue
    s = sources.get(e.get('source_component_id'))
    if not s or not (s.get('supplier_part_numbers') or {}).get('jlcpcb'): continue
    sku = s['supplier_part_numbers']['jlcpcb'][0]; assert e['layer'] == 'top'
    bom.setdefault(sku, [s['manufacturer_part_number'], []])[1].append(s['name'])
    cpl.append([s['name'], f"{e['center']['x']:.4f}mm", f"{e['center']['y']:.4f}mm", 'Top', f"{((e.get('rotation') or 0) + library_turn.get(sku, 0)) % 360:g}"])
def text(rows):
    f = io.StringIO(); csv.writer(f, lineterminator='\n').writerows(rows); return f.getvalue()
B = text([['Comment', 'Designator', 'Footprint', 'JLCPCB Part #', 'Quantity']] + [[m, ','.join(sorted(r)), '', k, len(r)] for k, (m, r) in sorted(bom.items())])
P = text([['Designator', 'Mid X', 'Mid Y', 'Layer', 'Rotation']] + sorted(cpl))
want = {e['source_component_id'] for e in j if e['type'] == 'pcb_component' and e.get('source_component_id') and sources[e['source_component_id']].get('ftype') != 'simple_test_point'}
assert len(cpl) == len({r[0] for r in cpl}) == len(want), (len(cpl), len(want))
(O / 'dock-bom.csv').write_text(B); (O / 'dock-cpl.csv').write_text(P)
dest.unlink(missing_ok=True)
with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(gerbers.iterdir()): z.write(f, 'gerber/' + f.name)
    z.writestr('bom.csv', B); z.writestr('pick_and_place.csv', P)
print(len(cpl), 'placements', len(bom), 'part numbers')
