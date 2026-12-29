"""Use tsci's CAM files, excluding its generic placement and BOM tables."""
import json
import re
import sys
from pathlib import Path
from zipfile import ZipFile

folder = Path("output/panel7-gerbers")
folder.mkdir(exist_ok=True)
layers = {side + "_" + layer + ".gbr" for side in "FB"
          for layer in ("Cu", "Mask", "SilkScreen", "Paste")}
layers.update(("F_Fab.gbr", "Edge_Cuts.gbr", "drill-L1-L2.drl", "drill_npth.drl"))
# tsci rounds G85 endpoints to three decimals. Match the original slot
# before restoring precision, without moving an unmatched hole.
slots = {}
for pad in json.loads(Path("output/panel7.circuit.json").read_text()):
    if pad["type"] == "pcb_plated_hole" and pad["shape"] == "pill":
        delta = (pad["hole_height"] - pad["hole_width"]) / 2
        slots[round(pad["x"], 4), round(pad["y"] - delta, 4)] = (pad["x"], pad["y"] + delta)

def slot_line(match):
    start = tuple(map(float, match.group(1, 2)))
    end = slots.pop(start)
    assert all(abs(float(value) - target) <= .000501
               for value, target in zip(match.group(3, 4), end))
    return f"X{start[0]:.4f}Y{start[1]:.4f}G85X{end[0]:.4f}Y{end[1]:.4f}"

with ZipFile(sys.argv[1]) as archive:
    for name in sorted(layers):
        data = archive.read(name).decode()
        if name == "drill-L1-L2.drl":
            # Some readers treat a standalone start point as a separate drill.
            data = re.sub(r"(?m)^X([-.0-9]+)Y([-.0-9]+)\n?G85X([-.0-9]+)Y([-.0-9]+)$",
                          slot_line, data)
            assert not slots and data.count("G85") == 40
        (folder / name).write_text(data)
