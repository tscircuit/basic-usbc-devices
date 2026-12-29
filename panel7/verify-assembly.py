"""Compare supplier land references and actual CAM flashes with composed copper."""
from collections import Counter, defaultdict
import csv
import json
from math import cos, radians, sin, dist
from pathlib import Path
import re

out = Path("output")
cam = out / "panel7-gerbers"
data = json.loads((out / "panel7.circuit.json").read_text())
layout = json.loads((out / "panel7.layout.json").read_text())

def rows(path):
    with open(path) as file:
        return list(csv.DictReader(file))

refs = {r["SKU"]: r for r in rows("footprints.csv")}
sku = {ref: r["JLCPCB Part #"] for r in rows(out / "panel7-bom.csv")
       for ref in r["Designator"].split(",")}
names = {e["source_component_id"]: e["name"] for e in data if e["type"] == "source_component"}
components = {e["pcb_component_id"]: names[e["source_component_id"]]
              for e in data if e["type"] == "pcb_component"}
lands = defaultdict(dict)
pads = {}
fiducials = []
for e in data:
    if e["type"] != "pcb_smtpad":
        continue
    if "pcb_component_id" not in e:
        fiducials.append(e)
        continue
    pads[e["pcb_smtpad_id"]] = e
    if "x" in e:
        lands[components[e["pcb_component_id"]]]["pin"+e["port_hints"][0].removeprefix("pin")] = e["x"], e["y"]

placements = rows(out / "panel7-cpl.csv")
assert len(placements) == len(sku) == 213 and set(sku.values()) == set(refs)
origins = {components[e["pcb_component_id"]]: e.get("footprint_origin", e["center"])
           for e in data if e["type"] == "pcb_component"}
models = {components[e["pcb_component_id"]]: e for e in data if e["type"] == "cad_component"}
for row in placements:
    ref = row["Designator"]
    board, index = divmod(int(ref[1:]), 100)
    key = f"{ref[0]}{index}_{layout[board-1]['id']}"
    model = models[key]
    for fmt in ("obj", "step"):
        assert f"/{sku[ref]}.{fmt}?" in model[f"model_{fmt}_url"], (key, fmt)
    package = refs[sku[ref]]
    angle = radians(float(row["Rotation"]))
    cx, cy = (float(row[k].removesuffix("mm")) for k in ("Mid X", "Mid Y"))
    position = model["position"]
    assert dist((origins[key]["x"], origins[key]["y"]), (position["x"], position["y"])) < .001, key
    for j in (1, 2):
        x, y = float(package[f"X{j}"]), float(package[f"Y{j}"])
        target = cx+x*cos(angle)-y*sin(angle), cy+x*sin(angle)+y*cos(angle)
        # B8 and A5 are pins 5 and 6 in our USB symbol.
        assert lands[key], (key, list(lands)[:3])
        assert "pin1" in lands[key] or ref.startswith("J"), (key,lands[key])
        actual = lands[key][f"pin{j+4 if ref.startswith('J') else j}"]
        tolerance = .19 if ref[0] in "RC" else .09
        assert dist(target, actual) < tolerance, (ref, key, target, actual)
print("Supplier pad pairs aligned for all", len(placements), "placements")

def flashes(layer):
    apertures = {}
    for line in (cam / (layer + ".gbr")).read_text().splitlines():
        if match := re.fullmatch(r"%ADD(\d+)([A-Z]+),([\d.X]+)\*%", line):
            code, shape, dims = match.groups()
            apertures[code] = shape, tuple(map(float, dims.split("X")))
        if match := re.fullmatch(r"D(\d+)\*", line):
            aperture = apertures[match[1]]
        if match := re.fullmatch(r"X(-?\d+)Y(-?\d+)D03\*", line):
            yield (int(match[1])/1e6, int(match[2])/1e6), aperture

assert len(fiducials) == 3
for layer, diameter in (("F_Cu", 1), ("F_Mask", 2)):
    marks = dict(flashes(layer))
    for pad in fiducials:
        assert marks[pad["x"],pad["y"]] == ("C", (diameter,))

paste = list(flashes("F_Paste"))
content = (cam / "F_Paste.gbr").read_text()
assert "G36" not in content and "D01*" not in content
assert len(paste) == content.count("D03*") == 865
windows = Counter()
for e in data:
    if e["type"] != "pcb_solder_paste":
        continue
    pad = pads[e["pcb_smtpad_id"]]
    windows[e["pcb_smtpad_id"]] += 1
    target = e["x"], e["y"]
    flash = min(paste, key=lambda a: dist(a[0], target))
    paste.remove(flash)
    center, (shape, dims) = flash
    assert dist(center, target) < .000002
    assert shape in (("VERTPILL", "O") if e["shape"] == "pill" else ("R",))
    assert dist(dims[:2], (e["width"], e["height"])) < .000002
    if pad["shape"] == "polygon":
        xs, ys = zip(*[(p["x"], p["y"]) for p in pad["points"]])
        bounds = [(min(xs), max(xs)), (min(ys), max(ys))]
    else:
        bounds = [(pad[k]-pad[s]/2, pad[k]+pad[s]/2) for k,s in (("x","width"),("y","height"))]
    for c, size, (low, high) in zip(center, dims, bounds):
        assert low < c-size/2 < c+size/2 < high
assert not paste and windows.keys() == pads.keys()
assert Counter(windows.values()) == {1:861, 4:1}
print("3 exposed fiducials and 865 stencil apertures on 862 surface lands verified")

# Test the CAM strokes against mask openings, including USB polygon lands.
# Use the enclosing rectangle for obround pads to leave a conservative margin.
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon, box

openings = []
for (x,y), (kind, dims) in flashes("F_Mask"):
    if kind == "C":
        openings.append(Point(x,y).buffer(dims[0]/2))
    else:
        assert kind in ("O","R")
        w,h = dims
        openings.append(box(x-w/2,y-h/2,x+w/2,y+h/2))
for region in re.findall(r"G36\*(.*?)G37\*", (cam/"F_Mask.gbr").read_text(), re.S):
    openings.append(Polygon([(int(x)/1e6,int(y)/1e6)
                             for x,y in re.findall(r"X(-?\d+)Y(-?\d+)D0[12]",region)]))
assert len(openings) == 1180
tree = STRtree(openings)
silk = (cam/"F_SilkScreen.gbr").read_text()
widths = dict(re.findall(r"%ADD(\d+)C,([.\d]+)\*%",silk))
count = 0
for line in silk.splitlines():
    if match := re.fullmatch(r"D(\d+)\*",line):
        width = float(widths[match[1]])
    if match := re.fullmatch(r"X(-?\d+)Y(-?\d+)D0([12])\*",line):
        point = int(match[1])/1e6, int(match[2])/1e6
        if match[3] == "1":
            segment = LineString([previous,point])
            hits = tree.query(segment,predicate="dwithin",distance=width/2+.10)
            assert len(hits)==0, ("silk within 0.10 mm of mask opening",point,openings[hits[0]].bounds)
            count += 1
        previous = point
assert count == silk.count("D01*") > 0 and "D03*" not in silk and "G36*" not in silk
print(count, "legend strokes clear of",len(openings),"mask openings")
