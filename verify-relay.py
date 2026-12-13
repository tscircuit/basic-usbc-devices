"""Check the relay's wiring, assembly exports and dated JLCPCB quote. Use --refresh for live stock."""
import csv
import json
import re
import subprocess
import sys
import time
from datetime import datetime, timezone
from html import unescape
from pathlib import Path

snapshot = Path("references/relay/stock.json")
design = json.loads(Path("output/relay.circuit.json").read_text())
bom = list(csv.DictReader(Path("output/relay-bom.csv").open()))
placements = list(csv.DictReader(Path("output/relay-cpl.csv").open()))


def quote(code):
    # Parse the requested product itself. Recommendation cards and total warehouse
    # quantities can both give a false positive when no units can be ordered.
    assert re.fullmatch(r"C\d+", code)
    url = "https://jlcpcb.com/partdetail/" + code
    html = subprocess.check_output(["curl", "-fsSL", "--retry", "3", "--max-time", "30", url]).decode()
    chunks = []
    for raw in re.findall(r"self\.__next_f\.push\((\[.*?\])\)</script>", html, re.S):
        row = json.loads(raw)
        if len(row) > 1 and isinstance(row[1], str):
            chunks.append(row[1])
    for line in "".join(chunks).splitlines():
        if ":{" not in line:
            continue
        try:
            item = json.loads(line[line.index(":{")+1:])
        except ValueError:
            continue
        if item.get("componentCode") != code or not isinstance(item.get("canPresaleNumber"), int):
            continue
        visible = " ".join(unescape(re.sub(r"<[^>]+>", " ", html)).split())
        method = {"manualWeld": "Wave Soldering", "smtWeld": "SMT Assembly"}[item["assemblyMode"]]
        assert f"Assembly Type {method} PCBA Type Economic and Standard" in visible, code
        return {
            "url": url, "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "manufacturer": item["componentBrandEn"], "mpn": item["componentModelEn"],
            "package": item["componentSpecificationEn"], "assembly": method,
            "pcba": "Economic and Standard", "canPresaleNumber": item["canPresaleNumber"],
            "lossNumber": item.get("lossNumber") or 0, "leastPatchNumber": item.get("leastPatchNumber") or 0,
        }
    raise ValueError(f"No matching JLCPCB order quantity for {code}")


def elements(kind):
    return [e for e in design if e["type"] == kind]


sources = {c["source_component_id"]: c for c in elements("source_component")}
parts = {p["name"]: p for p in sources.values() if p["ftype"] != "simple_test_point"}
nets = {n["source_net_id"]: n["name"] for n in elements("source_net")}
ports = {p["source_port_id"]: f"{sources[p['source_component_id']]['name']}.{p['pin_number']}"
         for p in elements("source_port")}
expected = {
    "GND": "J1.1 J1.2 J1.3 J1.4 J1.13 J1.14 D1.2 R1.2 R2.2 C1.2 C2.2 C3.2 C4.2 U1.8 MOSFET1.2 R3.2",
    "VBUS": "J1.15 J1.16 D1.5 U1.9 C1.1 C2.1 C4.1 R4.1 K1.2 D2.1 R_STATUS.1",
    "CC1": "J1.6 R1.1", "CC2": "J1.12 R2.1",
    "DP": "J1.8 J1.10 D1.3 D1.4 TP2.1 U1.6", "DM": "J1.7 J1.9 D1.1 D1.6 U1.7",
    "V33": "C3.1 U1.10", "BOOT": "TP1.1 R4.2",
    "STATUS_ANODE": "LED_STATUS.1 R_STATUS.2", "STATUS_SINK": "LED_STATUS.2 U1.2",
    "COIL_LOW": "MOSFET1.3 K1.5 D2.2", "RELAY_EN": "U1.1 R5.1", "GATE": "MOSFET1.1 R3.1 R5.2",
    "CONTACT_NC": "K1.6 J2.3", "CONTACT_NO": "K1.1 J2.1", "COMMON": "K1.3 K1.4 J2.2",
}
actual = {}
traces = {}
for t in elements("source_trace"):
    net_id, = t["connected_source_net_ids"]
    name = nets[net_id]
    actual.setdefault(name, set()).update(ports[p] for p in t["connected_source_port_ids"])
    traces[t["source_trace_id"]] = name
assert actual == {name: set(pins.split()) for name, pins in expected.items()}, actual
assert {frozenset(ports[p] for p in c["source_port_ids"]) for c in elements("source_component_internal_connection")} == {
    frozenset(pair.split()) for pair in ("D1.1 D1.6", "D1.3 D1.4", "K1.3 K1.4")
}
for t in elements("pcb_trace"):
    name = traces[t["source_trace_id"]]
    if name in ("COMMON", "CONTACT_NC", "CONTACT_NO", "DP", "DM"):
        width = 0.2 if name in ("DP", "DM") else 0.8
        assert all(p["route_type"] == "wire" and p["layer"] == "top" and p["width"] >= width
                   for p in t["route"]), name
for p in elements("pcb_port"):
    if ports[p["source_port_id"]].startswith("J2."):
        assert p["x"] == {"J2.1": 3.5, "J2.2": 0, "J2.3": -3.5}[ports[p["source_port_id"]]]
        assert p["y"] == 11.35

boot_pads = {p["pcb_component_id"] for p in elements("pcb_component")
             if sources[p["source_component_id"]]["name"] in ("TP1", "TP2")}
assert len(boot_pads) == 2
assert not any(p.get("pcb_component_id") in boot_pads for p in elements("pcb_solder_paste"))
assert len(placements) == len(parts) == 18
assert {r["Designator"] for r in placements} == set(parts)
assert all(r["Layer"] == "Top" for r in placements)
assert next(r["Rotation"] for r in placements if r["Designator"] == "J2") == "180"
codes = {r["JLCPCB Part #"] for r in bom}
assert len(codes) == len(bom) == 15
refresh = "--refresh" in sys.argv
stock = {} if refresh else json.loads(snapshot.read_text())
refs = []
for row in bom:
    code = row["JLCPCB Part #"]
    if refresh:
        stock[code] = quote(code)
        time.sleep(1)
    item = stock[code]
    assert item["mpn"] == row["Comment"] and item["package"] == row["Footprint"], code
    names = row["Designator"].split(",")
    assert len(names) == int(row["Quantity"])
    for name in names:
        assert parts[name]["supplier_part_numbers"]["jlcpcb"] == [code]
        assert parts[name]["manufacturer_part_number"] == item["mpn"]
    refs.extend(names)
    needed = max(len(names) * 5 + item["lossNumber"], item["leastPatchNumber"])
    assert item["canPresaleNumber"] >= needed, (code, needed, item)
    print(code, item["mpn"], item["canPresaleNumber"], "available at", item["checkedAt"])
assert sorted(refs) == sorted(parts) and set(stock) == codes
if refresh:
    snapshot.write_text(json.dumps(stock, indent=2) + "\n")
print("Relay pin map, top-side load and USB traces, BOM, CPL and five-board stock check passed.")
