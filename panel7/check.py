"""Run from repo root with shapely 2.2.0 and gerbonara 1.6.3."""

import collections, csv, itertools, json, tempfile, zipfile
from pathlib import Path
import gerbonara as g
from shapely import Point, Polygon, LineString, box, union_all, STRtree, get_parts
from shapely.affinity import rotate

board = json.load(open("output/panel7.circuit.json"))


def records(t):
    return [e for e in board if e["type"] == t]


def rows(name):
    return list(csv.DictReader(open("output/panel7-" + name + ".csv")))


bom = [d for r in rows("bom") for d in r["Designator"].split(",")]
assert all(len(r["Designator"].split(",")) == int(r["Quantity"]) for r in rows("bom"))
assert sorted(bom) == sorted(r["Designator"] for r in rows("cpl"))
assert len(set(bom)) == len(bom) == 121 and "U303" in bom
assert all(r["Layer"] == "Top" for r in rows("cpl"))
assert all(r["Designator"] != "U303" for r in rows("manual"))
assert any(r["Designator"] == "U303" and r["JLCPCB Part #"] == "C509073" for r in rows("bom"))

tmp = tempfile.TemporaryDirectory()
folder = Path(tmp.name)
with zipfile.ZipFile("output/panel7-gerbers.zip") as z:
    assert len(z.namelist()) == 11 and not z.testzip()
    z.extractall(folder)


def layer(name):
    return g.GerberFile.open(folder / (name + ".gbr")).objects


def shape(p):
    if hasattr(p, "outline"):
        return Polygon(p.outline).buffer(0)
    if hasattr(p, "x1"):
        return LineString([(p.x1, p.y1), (p.x2, p.y2)]).buffer(
            p.width / 2, quad_segs=32
        )
    if hasattr(p, "r"):
        return Point(p.x, p.y).buffer(p.r, quad_segs=32)
    return rotate(
        box(p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2),
        p.rotation,
        use_radians=True,
    )


def ink(o):
    return union_all([shape(p) for p in o.to_primitives(unit=o.unit)])


def render(objects):
    result = Polygon()
    for dark, group in itertools.groupby(objects, key=lambda o: o.polarity_dark):
        patch = union_all([ink(o) for o in group])
        result = result.union(patch) if dark else result.difference(patch)
    return result


def drill(name):
    return g.ExcellonFile.open(folder / (name + ".drl")).objects


loops = []
points = []
for o in layer("Edge_Cuts"):
    if not points:
        points.append((o.x1, o.y1))
    assert points[-1] == (o.x1, o.y1)
    points.append((o.x2, o.y2))
    if points[-1] == points[0]:
        loops.append(Polygon(points))
        points = []
assert not points and len(loops) == 12 and all(p.is_valid for p in loops)
outline, *slots = loops
assert outline.bounds == (-36.75, -36, 36.75, 36)
assert min(a.distance(b) for a, b in itertools.combinations(slots, 2)) >= 5.19999
panel = outline.difference(union_all(slots))
assert len(panel.interiors) == 11
np = drill("drill_npth")
ph = drill("drill-L1-L2")
assert len(np) == 159 and len(ph) == 213
assert sum(hasattr(o, "x1") for o in ph) == 24
holes = render(np)
plated_centers = [ink(o).centroid for o in ph if o.aperture.diameter > 0.7]
assert holes.within(panel)
for x, y in itertools.product((-20.5, 0, 20.5), (-13.75, 13.75)):
    assert panel.covers(box(x - 9.25, y - 12.75, x + 9.25, y + 12.75))
    for s, t in itertools.product((-1, 1), repeat=2):
        assert any(
            o.x == x + s * 7.5 and o.y == y + t * 10.25 and o.aperture.diameter == 2.2
            for o in np
        )
        for i in range(-2, 3):
            assert any(
                abs(o.x - x - s * 9.45) < 1e-5
                and o.y == y + t * 6.375 + i * 0.75
                and o.aperture.diameter == 0.5
                for o in np
            )
assert len(layer("F_Paste")) == 496 and not layer("B_Paste")
paste = render(layer("F_Paste"))
mask = render(layer("F_Mask"))
assert paste.difference(mask).area < 0.001
assert paste.disjoint(render(ph))
for s, t in [(-1, 1), (1, 1), (1, -1)]:
    pt = Point(32.9 * s, 32.15 * t)
    assert mask.buffer(0.001).covers(pt.buffer(1)) and paste.disjoint(pt.buffer(1))

# Form connected copper islands from actual artwork, then link plated barrels.
parent = {}


def root(a):
    while a in parent:
        a = parent[a]
    return a


def join(a, b):
    if root(a) != root(b):
        parent[root(a)] = root(b)


copper = {}
trees = {}
features = []
for side in "FB":
    objects = layer(side + "_Cu")
    cu = copper[side] = render(objects)
    if side == "B":
        first = next(
            i
            for i, o in enumerate(objects)
            if type(o).__name__ != "Region" and o.polarity_dark
        )
        pour = render(objects[:first])
    assert panel.contains(cu)
    print(
        side,
        "profile",
        round(cu.distance(panel.boundary), 5),
        "NPTH",
        round(cu.distance(holes), 5),
    )
    assert cu.distance(panel.boundary) >= 0.2 and cu.distance(holes) >= 0.2
    for o in np:
        if cu.distance(ink(o)) < 0.2:
            print("close", o.x, o.y, o.aperture.diameter)
    trees[side] = STRtree(get_parts(cu))
    for o in objects:
        if not o.polarity_dark:
            continue
        geom = ink(o)
        kind = type(o).__name__
        if kind == "Region" and side == "B":
            geom = geom.intersection(pour)
            kind = "pour"
        elif kind == "Line":
            kind = "track"
        elif hasattr(o, "x") and abs(o.x) < 32 and abs(o.y) < 28:
            kind = (
                "via"
                if abs(geom.area - 0.28274) < 0.001 or abs(geom.area - 0.2642) < 0.001
                else (
                    "PTH"
                    if side == "B"
                    or any(geom.centroid.distance(pt) < 0.001 for pt in plated_centers)
                    else "pad"
                )
            )
        else:
            kind = "pad"
        for part in get_parts(geom):
            if part.area > 1e-8:
                features.append((side, kind, part))


def island(side, p):
    ids = trees[side].query(p, predicate="intersects")
    assert len(ids) == 1, (side, p, ids)
    return side, int(ids[0])


for o in ph:
    p = ink(o).centroid
    join(island("F", p), island("B", p))
ports = {
    p["source_port_id"]: island("F", Point(p["x"], p["y"])) for p in records("pcb_port")
}
for e in records("source_component_internal_connection"):
    a, b = e["source_port_ids"]
    join(ports[a], ports[b])
nets = collections.defaultdict(set)
reverse = collections.defaultdict(set)
for p in records("source_port"):
    id = p["source_port_id"]
    net = p.get("subcircuit_connectivity_map_key") or id
    nets[net].add(root(ports[id]))
    reverse[root(ports[id])].add(net)
print(
    "ports",
    len(ports),
    "opens",
    [v for v in nets.items() if len(v[1]) > 1][:6],
    "shorts",
    [v for v in reverse.values() if len(v) > 1][:6],
)
clearance = {}
tree = STRtree([f[2] for f in features])
ids = [root(island(s, p.representative_point())) for s, k, p in features]
for i, (side, k, p) in enumerate(features):
    for j in tree.query(p, predicate="dwithin", distance=0.6):
        s, l, q = features[j]
        if i >= j or s != side or ids[i] == ids[j]:
            continue
        key = tuple(sorted([k, l]))
        value = (round(p.distance(q), 6), side, p.bounds, q.bounds)
        clearance[key] = min(value, clearance.get(key, value))
for k, v in sorted(clearance.items()):
    print(k, v[:2], v[2:] if v[0] < 0.15 else "")
assert all(len(v) == 1 for v in [*nets.values(), *reverse.values()])

for pair, (gap, *_) in clearance.items():
    assert gap >= (0.15 if pair in [("pad", "pad"), ("via", "via")] else 0.1)
for o in ph:
    p = ink(o)
    for i in tree.query(p, predicate="dwithin", distance=0.28):
        side, k, q = features[i]
        if k == "track" and root(island(side, p.centroid)) != ids[i]:
            assert p.distance(q) >= (0.2 if o.aperture.diameter < 0.4 else 0.28)

# USB routing must keep both connector orientations on the right data line.
components = {e["source_component_id"]: e["name"] for e in records("source_component")}
pins = {
    (components[p["source_component_id"]], p["pin_number"]): p.get(
        "subcircuit_connectivity_map_key"
    )
    for p in records("source_port")
}
for module in ["motion", "field", "color", "proximity", "infrared", "gas"]:
    for name, connections in {
        "DP": [("J1", 8), ("J1", 10), ("D1", 1), ("D1", 6), ("U1", 7)],
        "DM": [("J1", 7), ("J1", 9), ("D1", 3), ("D1", 4), ("U1", 8)],
        "CC1": [("J1", 6), ("R1", 1)],
        "CC2": [("J1", 12), ("R2", 1)],
        "GND": [("J1", i) for i in [1, 2, 3, 4, 13, 14]] + [("R1", 2), ("R2", 2)],
    }.items():
        (net,) = [
            n["subcircuit_connectivity_map_key"]
            for n in records("source_net")
            if n["name"] == name and n["source_net_id"].startswith(module + "_")
        ]
        assert all(pins[(ref + "_" + module, pin)] == net for ref, pin in connections)
# Check sensor and supply connections, including the SGP41 RC filter.
for module, ref, signals in [
    ("color", "U3", "GND SDA SCL V3V3"),
    ("infrared", "U3", "SDA V3V3 GND SCL GND GND"),
    ("gas", "U3", "FILTERED GND SDA GND V3V3 SCL GND"),
    ("gas", "R6", "V3V3 FILTERED"),
    ("gas", "C8", "FILTERED GND"),
    ("gas", "C9", "V3V3 GND"),
]:
    for i, name in enumerate(signals.split(), 1):
        (net,) = [n["subcircuit_connectivity_map_key"] for n in records("source_net")
                  if n["name"] == name and n["source_net_id"].startswith(module + "_")]
        assert pins[(ref + "_" + module, i)] == net
for ref, code in [("U503", "C7541116"), ("U603", "C3659325"), ("R606", "C23164")]:
    assert any(r["Designator"] == ref and r["JLCPCB Part #"] == code for r in rows("bom"))
for side in "FB":
    assert render(layer(side + "_SilkScreen")).disjoint(render(layer(side + "_Mask")))
assert len(ports) == 509 and len(records("pcb_component")) == 121
for s, t in [(-1, 1), (1, 1), (-1, -1)]:
    assert any(
        o.x == s * 27 and o.y == t * 32.15 and o.aperture.diameter == 2 for o in np
    )
for s, t in [(-1, 1), (1, 1), (1, -1)]:
    assert copper["F"].buffer(0.001).covers(Point(32.9 * s, 32.15 * t).buffer(0.5))
assert min(holes.distance(p) for p in slots) > 0.2
print("Panel 7 artwork and assembly checks passed")
