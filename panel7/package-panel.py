"""Generate engineering BOM, manual assembly list and nominal top-side placements."""
from collections import defaultdict
import csv
import io
import sys
import json
from pathlib import Path

out = Path("output")
modules = [m["id"] for m in json.loads((out / "panel7.layout.json").read_text())]
# Candidate order codes, not a live stock guarantee. Existing imported parts
# already carry supplier IDs. Keep the alternate sensor package suffixes explicit.
parts = {
    "MLX90632": ("MLX90632SLD-DCB-000-RE", "C7541116"),
    "VEML7700": ("VEML7700-TT", "C1850416"),
    "BMI270": ("BMI270", "C2836813"),
    "TMAG5273A1": ("TMAG5273A1QDBVR", "C3716049"),
    "NAU7802": ("NAU7802SGI", "C2614351"),
    "INA260": ("INA260AIPWR", "C2155885"),
    "AS5600-ASOM": ("AS5600-ASOM", "C79815"),
    "MAX31856": ("MAX31856MUD+T", "C2653162"),
    "C1e-08": ("0603B103K500NT", "C57112"),
    "C1e-07": ("CC0603KRX7R9BB104", "C14663"),
    "C1e-06": ("CL10A105KB8NNNC", "C15849"),
    "C4.7e-06": ("CL10A475KO8NNNC", "C19666"),
    "R47": ("0603WAF470JT5E", "C23182"),
    "R100": ("0603WAF1000T5E", "C22775"),
    "R10000": ("0603WAF1002T5E", "C25804"),
}
with open("footprints.csv") as file:
    footprints = {row["SKU"]: row for row in csv.DictReader(file)}
# Counterclockwise correction from the supplier footprint to the PCB.
turn = {"C2836813": 180, "C3716049": 180, "C2155885": -90, "C2653162": -90}
bom = defaultdict(list)
cpl, manual = [], []
with (out / "placement.csv").open() as source:
    for row in csv.DictReader(source):
        ref, board = row["Reference"], row["Module"]
        if ref == "J2":  # unpopulated wire holes
            continue
        designator = ref[0] + str(100 * (modules.index(board) + 1) + int(ref[1:]))
        mpn, sku = row["Part"], row["Sourcing ID"]
        if mpn in ("TCS34725", "AM312"):
            manual.append([designator, board, mpn, ref, row["X mm"], row["Y mm"],
                           "Pin 1 upper left, optical face up" if board == "color"
                           else "3V3 OUT GND left to right, elevate above capacitors"])
            continue
        if not sku:
            key = ref[0] + str(float(row["Value"])).removesuffix(".0") if row["Value"] else mpn
            mpn, sku = parts[key]
        assert sku and mpn
        assert footprints[sku]["MPN"] == mpn, (sku, mpn)
        bom[mpn, sku].append(designator)
        x, y = float(row["X mm"]), float(row["Y mm"])
        if sku == "C165948":
            y += .126  # same socket and library origin as Panel 6
        if sku == "C7541116":
            y -= .375  # Align pins 1-5 with the extended SparkFun lands.
        rotation = (int(row["Rotation deg"]) + turn.get(sku, 0)) % 360
        cpl.append([designator, f"{x:.4f}mm", f"{y:.4f}mm", "Top", rotation])

refs = [row[0] for row in cpl]
assert len(refs) == len(set(refs)) and sorted(refs) == sorted(r for group in bom.values() for r in group)
assert {r[0] for r in manual} == {'U503', 'U603'}
def write(name, header, rows):
    path = out / f"panel7-{name}.csv"
    f = io.StringIO()
    writer = csv.writer(f, lineterminator="\n")
    writer.writerow(header.split(","))
    writer.writerows(rows)
    if "--check" in sys.argv:
        assert path.read_text() == f.getvalue(), f"stale {path}"
    else:
        path.write_text(f.getvalue())

write("bom", "Comment,Designator,Footprint,JLCPCB Part #,Quantity",
      [[m, ",".join(sorted(group)), footprints[s]["Package"], s, len(group)] for (m,s),group in sorted(bom.items())])
write("cpl", "Designator,Mid X,Mid Y,Layer,Rotation", sorted(cpl))
write("manual", "Designator,Module,Part,Local reference,X mm,Y mm,Assembly (USB down)", manual)
print(len(cpl), "candidate placements,", len(bom), "order codes,", len(manual), "separate parts")
