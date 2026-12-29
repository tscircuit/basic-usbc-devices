"""Verify the manufactured outline and every drill position against the composed board."""
from collections import Counter
import json
from math import dist
from pathlib import Path
import re
from shapely.geometry import Polygon, box

out = Path("output")
folder = out / "panel7-gerbers"
data = json.loads((out / "panel7.circuit.json").read_text())
def elements(kind):
    return [e for e in data if e['type'] == 'pcb_' + kind]

# 4.6 coordinates in the pinned Gerber exporter.
rings = []
for x, y, command in re.findall(r'X(-?\d+)Y(-?\d+)D(0[12])\*', (folder / 'Edge_Cuts.gbr').read_text()):
    if command == '02':
        rings.append([])
    rings[-1].append((int(x)/1e6, int(y)/1e6))
assert len(rings) == 16 and all(r[0] == r[-1] for r in rings)
outline = Polygon(rings[0], rings[1:])
assert outline.is_valid and outline.bounds == (-74, -46.5, 74, 46.5)
layout = json.loads((out / "panel7.layout.json").read_text())
for m in layout:
    x,y,w,h = [m[k] for k in ('x','y','w','h')]
    assert outline.covers(box(x-w/2,y-h/2,x+w/2,y+h/2)), m
assert not re.search(r'^X|^G36', (folder / 'B_Paste.gbr').read_text(), re.M)
def drills(file):
    tools, holes = {}, []
    for line in (folder / file).read_text().splitlines():
        if line.startswith('T'):
            tool, *size = line.split('C')
            if size:
                tools[tool] = float(size[0])
        if line.startswith('X'):
            pts = [(float(x),float(y)) for x,y in re.findall(r'X([-\d.]+)Y([-\d.]+)',line)]
            holes.append((sum(p[0] for p in pts)/len(pts),sum(p[1] for p in pts)/len(pts),
                          tools[tool],tools[tool]+dist(pts[0],pts[-1])))
    return holes

def check(file, expected):
    remaining = drills(file)
    for e in expected:
        width = e.get('hole_diameter',e.get('hole_width'))
        size = sorted((width, e.get('hole_height',width)))
        target = (e['x'],e['y'],*size)
        closest = min(remaining,key=lambda q:dist(q,target))
        assert dist(closest,target)<.0002,(file,closest,target)
        remaining.remove(closest)
    assert not remaining, remaining[:2]
    print(file,len(expected),'drill positions and sizes verified')

check('drill-L1-L2.drl', elements('plated_hole') + elements('via'))
check('drill_npth.drl', elements('hole'))
assert Counter(round(h['hole_diameter'],3) for h in elements('hole')) == {.5:200,2:3,2.2:40,.6:20}
