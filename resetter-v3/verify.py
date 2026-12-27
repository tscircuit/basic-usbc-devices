"""Check actual connectivity and clearance on all four rendered copper layers."""

import csv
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
rules = {"clearance_mm": 0.12, "edge_mm": 0.25, "min_drill_mm": 0.30}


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
edge = rules["edge_mm"]
interior = box(-18 + edge, -15 + edge, 18 - edge, 15 - edge)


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
    if e["shape"] == "polygon":
        add(label, net, Polygon([(p["x"], p["y"]) for p in e["points"]]), [e["layer"]])
        continue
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
    add(
        e["pcb_via_id"],
        source_nets[e["source_net_id"]],
        center.buffer(e["outer_diameter"] / 2),
        layers,
    )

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


# Bare pads on the back for flashing with spring pins. They are never soldered.
spring_pads = {"TP7.1", "TP8.1", "TP9.1", "TP10.1"}
minimum = math.inf
tree = STRtree([m[2] for m in metal])
for i, (left, n1, a, faces) in enumerate(metal):
    for k in tree.query(a, predicate="dwithin", distance=0.5):
        right, n2, b, other = metal[k]
        if i >= k or not faces.intersection(other):
            continue
        distance = a.distance(b)
        if (
            left in pads
            and left not in spring_pads
            and right.startswith("pcb_via_")
            and distance < rules["clearance_mm"] - 1e-5
        ):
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
            findings.append(
                f"{name} to {drills[k][0]} drill gap {a.distance(drills[k][1]):.3f}"
            )

islands = defaultdict(lambda: defaultdict(list))
for i, (label, net, geometry, faces) in enumerate(metal):
    islands[net][root(i)].append(label)
for net, groups in islands.items():
    if len(groups) != 1:
        findings.append(
            f"{net} has disconnected islands " + str([g[:6] for g in groups.values()])
        )
print(
    len(pads),
    "lands,",
    len(source_nets),
    "nets, minimum unrelated copper gap",
    round(minimum, 4),
)
for issue in findings:
    print(issue)
assert not findings, f"{len(findings)} physical findings"

# Check the port roles, the two independent CC paths and the firmware board file.
assert len(pads) == 215 and len(source_nets) == 44
assert len(elements("pcb_via")) == 143
assert len(elements("pcb_plated_hole")) == 12 and len(elements("pcb_hole")) == 10
assert len(elements("pcb_solder_paste")) == 193
assert all(p["layer"] == "top" for p in elements("pcb_solder_paste"))
by_ref = {p["name"]: p for p in source_components.values()}
for ref, mpn, sku in [
    ("J1", "GT-USB-7010AN", "C963370"),
    ("J2", "GT-USB-7010AN", "C963370"),
    ("J3", "GT-USB-7010ASV", "C2988369"),
    ("D1", "ESTVS2200DRVR", "C42400188"),
    ("U6", "USBLC6-4SC6Y-ES", "C19170931"),
    ("Q2", "AO3400", "C20634976"),
]:
    assert by_ref[ref]["manufacturer_part_number"] == mpn
    assert by_ref[ref]["supplier_part_numbers"]["jlcpcb"] == [sku]
for ref in ("R6", "R7"):
    assert by_ref[ref]["resistance"] == 22000
# The ADC reference is the 4.5 V rail. These dividers keep the counts the
# firmware was written for (18k/2.2k and 22k/22k at 3.3 V) within 1%.
for top, bottom, scale in [("R2", "R3", 30300), ("R4", "R5", 30300), ("R26", "R27", 6600)]:
    a, b = by_ref[top]["resistance"], by_ref[bottom]["resistance"]
    assert abs((a + b) / b * 4500 / scale - 1) < 0.01, (top, bottom)
assert by_ref["R28"]["resistance"] == by_ref["R29"]["resistance"] == by_ref["R30"]["resistance"] == 22000
for ref in ("C5", "C27", "C28"):
    assert abs(by_ref[ref]["capacitance"] - 2.2e-9) < 1e-15


def assert_pins(ref, expected):
    for k, net in enumerate(expected.split(), 1):
        label = f"{ref}.{k}"
        assert pads[label] == (net if net != "-" else "NC_" + label), label


for ref, bus, cc1, cc2, dp, dm in [
    ("J1", "VBUS_IN", "CC1_IN", "CC2_IN", "DP_IN", "DM_IN"),
    ("J2", "VBUS_OUT", "CC1_OUT", "CC2_OUT", "DP_OUT", "DM_OUT"),
    ("J3", "CTRL_5V", "CTRL_CC1", "CTRL_CC2", "USB_P", "USB_N"),
]:
    assert_pins(
        ref, f"GND {bus} {cc1} {dp} {dm} - {bus} GND {cc2} {dp} {dm} - GND GND GND GND"
    )
assert_pins("U1", "POWER_EN OV PG POWER_EN VBUS_IN VBUS_OUT RAMP GND ILIM -")
assert_pins(
    "U2",
    "LINK CC_DST_TEST CC_JOIN CC_DST - DM_IN DM_OUT GND DP_OUT DP_IN - CC_SRC CC_JOIN CC_SRC_TEST SW_OFF CTRL_4V5",
)
assert_pins(
    "U3",
    "SENSE_IN CC_SRC_ADC CC_DST_ADC PROBE BLEED - POWER_EN SENSE_OUT LED_RED LED_GREEN LINK SW_OFF PG USB_P USB_N SEL_DST SEL_SRC GND CTRL_4V5 V33",
)
# TLV70245 in SOT-23-5 is 1 IN, 2 GND, 3 EN, 4 NC, 5 OUT.
assert_pins("U5", "CTRL_5V GND CTRL_5V - CTRL_4V5")
# Flash writes need the CH552T in 5 V mode. V33 is then an output with its own
# capacitor and must never touch the supply.
assert_pins("C15", "GND V33")
assert_pins("C16", "CTRL_4V5 GND")
assert sorted(k for k, net in pads.items() if net == "V33") == ["C15.2", "SW1.1", "U3.20"]
assert_pins("C9", "GND CTRL_4V5")
assert_pins("C10", "CTRL_5V GND")
assert_pins("U6", "USB_N GND USB_P USB_P CTRL_5V USB_N")
assert_pins(
    "U7", "SEL_SRC CC2_IN GND CC2_OUT SEL_DST CC_DST CC1_OUT CTRL_4V5 CC1_IN CC_SRC"
)
assert_pins("R30", "PROBE CC_DST_TEST")
assert_pins("Q2", "BLEED GND BLEED_N")
assert_pins("D1", "GND GND GND VBUS_IN VBUS_IN VBUS_IN GND")
assert_pins("D3", "GND VBUS_OUT")
assert_pins("D4", "A_RED LED_RED")
assert_pins("D5", "LED_GREEN A_GREEN")
assert_pins("R8", "POWER_EN GND")
assert_pins("R6", "CTRL_4V5 SW_OFF")
assert_pins("R12", "BLEED GND")
assert_pins("R13", "BLEED_N VBUS_OUT")
assert_pins("SW1", "V33 BOOT")
assert_pins("R19", "BOOT USB_P")
for ref, net in zip(("TP7", "TP8", "TP9", "TP10"), ("CTRL_5V", "GND", "USB_P", "USB_N")):
    assert_pins(ref, net)

[board] = elements("pcb_board")
assert (board["width"], board["height"], board["num_layers"], board["thickness"]) == (
    36,
    30,
    4,
    0.8,
)
parts = [c for c in source_components.values() if c["ftype"] != "simple_test_point"]
assert len(parts) == 51
assert all(c.get("supplier_part_numbers", {}).get("jlcpcb") for c in parts)
locations = json.loads((ROOT / "resetter-v3/supplier-pin1.json").read_text())
fitted = {e["source_component_id"]: e for e in elements("pcb_component") if not e.get("do_not_place")}
for part in parts:
    pcb = fitted[part["source_component_id"]]
    [sku] = part["supplier_part_numbers"]["jlcpcb"]
    assert pcb.get("pin1_location"), part["name"]
    assert pcb["supplier_pin1_location_map"]["jlcpcb"] == locations[sku], part["name"]
assert not [e for e in circuit if e["type"].endswith("_error")]
print("PASS  Power, CC, data and assembly checks")

# Confirm JLCPCB rotations against the physical pin-1 quadrant. The catalog
# origin differs from the TSX pattern for several ICs. The catalog view is
# top-down, with positive angles counterclockwise and positive Y toward CTRL.
with (ROOT / "output/resetter-v3-jlc-cpl.csv").open() as f:
    placements = list(csv.DictReader(f))
assert len(placements) == len(parts)
assert {r["Designator"] for r in placements} == {p["name"] for p in parts}
lands = {label: shape for label, _, shape, _ in metal if label in pads}
for ref, cathode in [("D3", 2), ("D4", 2), ("D5", 1)]:
    ports = {p["pin_number"]: p["name"] for p in source_ports.values()
             if p["source_component_id"] == by_ref[ref]["source_component_id"]}
    assert ports == {cathode: "cathode", 3 - cathode: "anode"}, ref
    assert lands[f"{ref}.{cathode}"].centroid.x < lands[f"{ref}.{3 - cathode}"].centroid.x, ref
    assert next(row["Rotation"] for row in placements if row["Designator"] == ref) == "0", ref

library_corner = {
    "D1": (-1, -1),
    "U1": (-1, 1),
    "U2": (-1, -1),
    "U3": (-1, -1),
    "U5": (-1, -1),
    "U6": (1, -1),
    "U7": (-1, -1),
    "Q2": (1, -1),
}
for row in placements:
    ref = row["Designator"]
    assert row["Layer"] == "Top"
    if ref not in library_corner:
        continue
    x, y = library_corner[ref]
    turns, remainder = divmod(int(row["Rotation"]), 90)
    assert remainder == 0 and 0 <= turns < 4
    for _ in range(turns):
        x, y = -y, x
    center = lands[ref + ".1"].centroid
    assert x * (center.x - float(row["Mid X"].removesuffix("mm"))) > 0, ref
    assert y * (center.y - float(row["Mid Y"].removesuffix("mm"))) > 0, ref

# Transform the library's two shell-slot rows and signal row back onto
# the Gerber lands. J3 uses C2988369 for volume and C963370 for small runs.
with (ROOT / "output/resetter-v3-small-jlc-cpl.csv").open() as f:
    small_placements = list(csv.DictReader(f))
assert len(small_placements) == len(placements)
for volume, small in zip(placements, small_placements):
    ref = volume["Designator"]
    assert small["Designator"] == ref
    if ref != "J3":
        assert small == volume
    if ref not in {"J1", "J2", "J3"}:
        continue
    for row in (volume, small):
        asv = ref == "J3" and row is volume
        rear, front, contact = (
            (1.780, -2.400, 2.400) if asv else (1.8075, -2.3725, 2.3725)
        )
        angle = math.radians(float(row["Rotation"]))
        dx = float(row["Mid X"].removesuffix("mm"))
        dy = float(row["Mid Y"].removesuffix("mm"))
        for pin, x, y in [
            (1, -3.2, contact),
            (8, 3.2, contact),
            (13, 4.32, rear),
            (14, 4.32, front),
            (15, -4.32, rear),
            (16, -4.32, front),
        ]:
            expected = Point(
                dx + x * math.cos(angle) - y * math.sin(angle),
                dy + x * math.sin(angle) + y * math.cos(angle),
            )
            target = lands[f"{ref}.{pin}"].centroid
            assert expected.distance(target) < (0.05 if pin <= 12 else 0.001), (
                ref,
                pin,
            )
print("PASS  Both JLCPCB connector placement files align with the shell slots and pads")

# ElecSuper rev 1.1 page 8, rotated with the VBUS row on the right.
for k in range(1, 8):
    shape = lands[f"D1.{k}"]
    x0, y0, x1, y1 = shape.bounds
    size = (0.30, 0.35) if k < 7 else (1.10, 1.65)
    assert (round(x1 - x0, 3), round(y1 - y0, 3)) == size
    if k < 7:
        assert round(shape.centroid.x - lands["D1.7"].centroid.x, 3) == (
            -1.05 if k <= 3 else 1.05
        )
print("PASS  JLCPCB IC rotations and D1 land dimensions")

# CH552T TSSOP20, digital pin numbering used by CH55xDuino
header = (ROOT / "firmware/resetter-v3/pins.h").read_text()
defines = dict(re.findall(r"^#define PIN_(\w+) (\d+)$", header, re.MULTILINE))
gpio = [32, 14, 15, 16, 17, None, 10, 11, 31, 30, 33, 34, 35, 36, 37, 13, 12]
for k, pin in enumerate(gpio, 1):
    if pin not in [None, 36, 37]:
        net = pads[f"U3.{k}"]
        assert int(defines[net]) == pin, net
print("PASS  CH552T firmware GPIO and ADC mapping")
