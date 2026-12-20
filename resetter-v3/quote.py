"""Price the populated V3D with the project's tsci. The input circuit stays untouched."""

import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TSCI = ROOT / "node_modules/.bin/tsci"
SOURCE = ROOT / "output/resetter-v3.circuit.json"


def estimate(path, quantity):
    args = [
        str(TSCI),
        "quote",
        "estimate",
        str(path.relative_to(ROOT)),
        "--quantity",
        str(quantity),
        "--assembled",
        str(quantity),
        "--finish",
        "hasl_lead_free",
        "--json",
    ]
    return subprocess.run(args, cwd=ROOT, text=True, capture_output=True)


def quote(quantity):
    result = estimate(SOURCE, quantity)
    if (
        result.returncode
        and "No JLCPCB price for 0.8mm FR4; only 1.6mm is priced" in result.stderr
    ):
        print(
            "tsci lacks 0.8 mm FR4 pricing. Estimating at 1.6 mm in a temporary copy. "
            "Fabricate V3D at 0.8 mm only after engineering review.",
            file=sys.stderr,
        )
        elements = json.loads(SOURCE.read_text())
        [board] = [e for e in elements if e["type"] == "pcb_board"]
        assert board["thickness"] == 0.8
        board["thickness"] = 1.6
        with tempfile.TemporaryDirectory(dir=ROOT) as folder:
            path = Path(folder) / "pricing-only.circuit.json"
            path.write_text(json.dumps(elements))
            result = estimate(path, quantity)
    if result.returncode:
        sys.exit(result.stderr)
    price = json.loads(result.stdout)
    if price["order"]["assembledQuantity"] != quantity or price["excludedBomLines"]:
        sys.exit("Incomplete assembly quote. Check quantities and supplier IDs.")
    for item in price["bom"]:
        if item["comment"] != item["part"]["mfr"]:
            sys.exit(f"Unexpected catalog match for {item['comment']}")
    if sum(item["quantity"] for item in price["bom"]) != 50:
        sys.exit("Expected 50 populated components per board.")
    return price


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("quantity", type=int, nargs="?", default=100)
    parser.add_argument(
        "--json", action="store_true", help="Print the full tsci result"
    )
    args = parser.parse_args()
    d = quote(args.quantity)
    if args.json:
        print(json.dumps(d, indent=2))
    else:
        print(
            f"{args.quantity} assembled boards, {d['features']['thicknessMm']} mm pricing, "
            f"{len(d['bom'])} BOM lines, {d['order']['assembly']} assembly"
        )
        print(
            f"USD {d['total']:.2f} before freight and taxes, "
            f"USD {d['total'] / args.quantity:.2f} each"
        )
        for warning in d["warnings"]:
            print(warning, file=sys.stderr)
