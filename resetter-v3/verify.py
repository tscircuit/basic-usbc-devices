"""Check actual connectivity and clearance on all four rendered copper layers."""

import json
import math
import re
from collections import defaultdict
from pathlib import Path

from shapely import STRtree, make_valid
from shapely.geometry import LineString, Point, Polygon, box

ROOT = Path(__file__).resolve().parents[1]
json_path = ROOT / "output/resetter-v3.circuit.json"
circuit = json.loads(json_path.read_text())
layers = ("top", "inner1", "inner2", "bottom")
rules = {"clearance_mm": 0.12, "edge_mm": 0.25, "min_drill_mm": 0.20}


def elements(kind):
    return [e for e in circuit if e["type"] == kind]


def by_id(kind):
    return {e[kind + "_id"]: e for e in elements(kind)}


source_nets = {key: value["name"] for key, value in by_id("source_net").items()}
source_ports = by_id("source_port")
source_components = by_id("source_component")
pcb_ports = by_id("pcb_port")
net_at_port = {}
for trace in elements("source_trace"):
    for port in trace["connected_source_port_ids"]:
        [net_id] = trace["connected_source_net_ids"]
        assert net_at_port.setdefault(port, source_nets[net_id]) == source_nets[net_id]

# One node per contiguous piece of metal. A barrel is shared across the stack.
metal = []
parent = []
pads = {}
findings = []
drills = []
extent = 23 - rules["edge_mm"]
interior = box(-extent, -extent, extent, extent)


def add(label, net, geometry, faces):
    if not geometry.is_valid:
        geometry = make_valid(geometry)
    if not interior.buffer(1e-6).covers(geometry):
        findings.append(f"{label} near board edge")
    parent.append(len(metal))
    metal.append((label, net, geometry, set(faces)))


def pill(e, prefix):
    w, h = e[prefix + "_width"], e[prefix + "_height"]
    x, y = e["x"], e["y"]
    if round(e.get("ccw_rotation", 0)) % 180:
        w, h = h, w
    r = min(w, h) / 2
    u, v = w / 2 - r, h / 2 - r
    return LineString([(x - u, y - v), (x + u, y + v)]).buffer(r)


for e in elements("pcb_smtpad") + elements("pcb_plated_hole"):
    source_id = pcb_ports[e["pcb_port_id"]]["source_port_id"]
    port = source_ports[source_id]
    ref = source_components[port["source_component_id"]]["name"]
    label = f"{ref}.{port['pin_number']}"
    assert label not in pads
    net = net_at_port.get(source_id, "NC_" + label)
    pads[label] = net
    x, y = e["x"], e["y"]
    if e["type"] == "pcb_plated_hole":
        assert e["shape"] == "pill"
        drills.append((label, pill(e, "hole")))
        add(label, net, pill(e, "outer"), e["layers"])
    elif e["shape"] == "circle":
        add(label, net, Point(x, y).buffer(e["radius"]), [e["layer"]])
    else:
        assert e["shape"] == "rect"
        u, v = e["width"] / 2, e["height"] / 2
        add(label, net, box(x - u, y - v, x + u, y + v), [e["layer"]])

for e in elements("pcb_via"):
    assert set(e["layers"]) == set(layers)
    assert e["hole_diameter"] >= rules["min_drill_mm"]
    assert e["outer_diameter"] - e["hole_diameter"] >= 0.19999
    center = Point(e["x"], e["y"])
    drills.append((e["pcb_via_id"], center.buffer(e["hole_diameter"] / 2)))
    add(e["pcb_via_id"], source_nets[e["source_net_id"]], center.buffer(e["outer_diameter"] / 2), layers)

for e in elements("pcb_hole"):
    drill = Point(e["x"], e["y"]).buffer(e["hole_diameter"] / 2)
    drills.append((e["pcb_hole_id"], drill))
    add(e["pcb_hole_id"], e["pcb_hole_id"], drill, layers)

for e in elements("pcb_trace"):
    net = source_nets[e["source_trace_id"]]
    for a, b in zip(e["route"], e["route"][1:]):
        if a["route_type"] == "via" or b["route_type"] == "via":
            continue
        assert a["layer"] == b["layer"] and a["width"] >= 0.15
        line = LineString([(a["x"], a["y"]), (b["x"], b["y"])])
        add(e["pcb_trace_id"], net, line.buffer(a["width"] / 2), [a["layer"]])


def ring(r):
    return [(v["x"], v["y"]) for v in r["vertices"]]


for e in elements("pcb_copper_pour"):
    shape = e["brep_shape"]
    assert e["layer"] != "bottom" or e["covered_with_solder_mask"]
    poly = Polygon(ring(shape["outer_ring"]), [ring(r) for r in shape["inner_rings"]])
    assert poly.is_valid, e["pcb_copper_pour_id"]
    add(e["pcb_copper_pour_id"], source_nets[e["source_net_id"]], poly, [e["layer"]])


def root(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]
        i = parent[i]
    return i


minimum = math.inf
tree = STRtree([m[2] for m in metal])
for i, (left, n1, a, faces) in enumerate(metal):
    for k in tree.query(a, predicate="dwithin", distance=0.5):
        right, n2, b, other = metal[k]
        if i >= k or not faces.intersection(other):
            continue
        distance = a.distance(b)
        if left in pads and right.startswith("pcb_via_") and distance < rules["clearance_mm"] - 1e-5:
            findings.append(f"{right} too close to solderable land {left}")
        if n1 == n2:
            if distance < 1e-6:
                parent[root(i)] = root(k)
            continue
        minimum = min(minimum, distance)
        if distance < rules["clearance_mm"] - 1e-5:
            findings.append(f"{left} ({n1}) to {right} ({n2}) gap {distance:.5f} mm")

tree = STRtree([d[1] for d in drills])
for i, (name, a) in enumerate(drills):
    for k in tree.query(a, predicate="dwithin", distance=0.24999):
        if k > i:
            findings.append(f"{name} to {drills[k][0]} drill gap {a.distance(drills[k][1]):.3f}")

islands = defaultdict(lambda: defaultdict(list))
for i, (label, net, geometry, faces) in enumerate(metal):
    islands[net][root(i)].append(label)
for net, groups in islands.items():
    if len(groups) != 1:
        findings.append(f"{net} has disconnected islands " + str([g[:6] for g in groups.values()]))
print(len(pads), "lands,", len(source_nets), "nets, minimum unrelated copper gap", round(minimum, 4))
for issue in findings:
    print(issue)
assert not findings, f"{len(findings)} physical findings"

# Check the port roles, the two independent CC paths and the firmware board file.
assert len(pads) == 324 and len(source_nets) == 61
assert len(elements("pcb_via")) == 180
assert len(elements("pcb_plated_hole")) == 12 and len(elements("pcb_hole")) == 10
assert len(elements("pcb_solder_paste")) == 303
assert all(p["layer"] == "top" for p in elements("pcb_solder_paste"))
assert (
    len([p for p in source_components.values() if p.get("manufacturer_part_number") == "USB4105-30-A"])
    == 3
)


def assert_pins(ref, expected):
    for k, net in enumerate(expected.split(), 1):
        label = f"{ref}.{k}"
        assert pads[label] == (net if net != "-" else "NC_" + label), label


for ref, bus, cc1, cc2, dp, dm in [
    ("J1", "VBUS_IN", "CC1_IN", "CC2_IN", "DP_IN", "DM_IN"),
    ("J2", "VBUS_OUT", "CC1_OUT", "CC2_OUT", "DP_OUT", "DM_OUT"),
    ("J3", "CTRL_5V", "CTRL_CC1", "CTRL_CC2", "USB_P", "USB_N"),
]:
    assert_pins(ref, f"GND {bus} {cc1} {dp} {dm} - {bus} GND {cc2} {dp} {dm} - GND GND GND GND")
assert_pins("U1", "POWER_EN OV PG GND VBUS_IN VBUS_OUT RAMP GND ILIM - VBUS_OUT VBUS_IN")
assert_pins("U2", "DP_IN DM_IN - - GND DATA_OFF DM_OUT DP_OUT GND CTRL_3V3")
assert_pins("U7", "SEL_SRC CC2_IN GND CC2_OUT SEL_DST CC_DST CC1_OUT CTRL_3V3 CC1_IN CC_SRC")
assert_pins("K1", "CTRL_5V CC_SRC_TEST CC_SRC CC_JOIN CC_JOIN CC_DST CC_DST_TEST COIL_N")
assert_pins("R30", "CC_DST_TEST PROBE")
assert_pins("Q1", "LINK GND COIL_N")
assert_pins("Q2", "BLEED GND BLEED_N")
assert_pins("D2", "CTRL_5V COIL_N")
assert_pins("D3", "VBUS_OUT GND")
for net in ["XIN", "XTAL_OUT"]:
    tracks = [e for e in elements("pcb_trace") if source_nets[e["source_trace_id"]] == net]
    length = 0.0
    for track in tracks:
        path = track["route"]
        assert all(p["route_type"] == "wire" and p["layer"] == "top" for p in path)
        length += LineString([(p["x"], p["y"]) for p in path]).length
    assert 0 < length <= 10

header = (ROOT / "firmware/resetter-v3/resetter_v3c.h").read_text()
defines = dict(re.findall(r"^#define RESET_(\w+) (\d+)$", header, re.MULTILINE))
gp_pins = [*range(2, 10), *range(11, 19), *range(27, 33), *range(34, 42)]
signals = {
    "SEL_SRC": "SEL_SRC",
    "SEL_DST": "SEL_DST",
    "PROBE": "PROBE",
    "LINK": "LINK",
    "EN": "POWER_EN",
    "PG": "PG",
    "DATA_OFF": "DATA_OFF",
    "BLEED": "BLEED",
    "RED": "LED_RED",
    "GREEN": "LED_GREEN",
    "YELLOW": "LED_YELLOW",
    "ADC_VIN": "SENSE_IN",
    "ADC_VOUT": "SENSE_OUT",
    "ADC_SRC_CC": "CC_SRC_ADC",
    "ADC_DST_CC": "CC_DST_ADC",
}
for define, net in signals.items():
    gpio = int(defines[define]) + (26 if define.startswith("ADC_") else 0)
    assert pads[f"U3.{gp_pins[gpio]}"] == net, define
assert not [e for e in circuit if e["type"].endswith("_error")]
print("PASS  CC, power, data, crystal and RP2040 firmware pin checks")
