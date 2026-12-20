"""Compare the four exported Gerber copper films to the routed Circuit JSON.
Run separately with gerbonara 1.6.3 installed. Also check mask-to-ink gaps.
"""

import re

from gerbonara import GerberFile
from shapely import make_valid
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from verify import ROOT, elements, layers, metal

base = ROOT / "output/resetter-v3-gerbers"


def geo(p):
    k = type(p).__name__
    if k == "Rectangle":
        return box(p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2)
    if k == "Line":
        return LineString([(p.x1, p.y1), (p.x2, p.y2)]).buffer(p.width / 2)
    if k == "Circle":
        return Point(p.x, p.y).buffer(p.r)
    if k == "ArcPoly":
        return make_valid(Polygon(p.outline))
    raise ValueError(k)


def film(path):
    objs = GerberFile.open(path)
    dark = True
    items = []
    result = Polygon()
    for o in objs.objects:
        for p in o.to_primitives():
            if p.polarity_dark != dark:
                g = unary_union(items)
                result = result.union(g) if dark else result.difference(g)
                items = []
                dark = p.polarity_dark
            items.append(geo(p))
    g = unary_union(items)
    return result.union(g) if dark else result.difference(g)


for k, layer in zip(["F_Cu", "In1_Cu", "In2_Cu", "B_Cu"], layers):
    plotted = film(base / (k + ".gbr"))
    actual = unary_union(
        [geom for label, n, geom, faces in metal if layer in faces and not label.startswith("pcb_hole")]
    )
    err = plotted.symmetric_difference(actual)
    print(k, "copper difference (mm²)", round(err.area, 6))
    assert err.area < 0.001, f"{k} mismatch in square mm {err.area}"
for side in ("F", "B"):
    mask = film(base / (side + "_Mask.gbr"))
    silk = film(base / (side + "_SilkScreen.gbr"))
    conflict = mask.buffer(0.10).intersection(silk)
    print(side, "ink to solder mask opening (mm)", round(silk.distance(mask), 4))
    assert conflict.is_empty, side

# A G85 slot begins at a coordinate and continues on the next record.
plated = (base / "drill-L1-L4.drl").read_text()
unplated = (base / "drill_npth.drl").read_text()
assert plated.count("G85") == len(elements("pcb_plated_hole"))
assert len(re.findall("^X", plated, re.M)) == len(elements("pcb_via")) + len(elements("pcb_plated_hole"))
assert len(re.findall("^X", unplated, re.M)) == len(elements("pcb_hole"))
