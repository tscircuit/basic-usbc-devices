"""Check both V3D BOMs against one JLCPCB snapshot, or refresh from public part pages."""

import argparse
import csv
import json
import math
import re
import time
from datetime import UTC, datetime
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = Path(__file__).with_name("supplier-prices.csv")


def bom(suffix):
    parts = {}
    refs = set()
    with (ROOT / f"output/resetter-v3{suffix}-bom.csv").open() as f:
        for row in csv.DictReader(f):
            sku = row["LCSC"]
            names = row["Designators"].split(",")
            if not re.fullmatch(r"C[0-9]+", sku) or sku in parts:
                raise ValueError(f"Invalid or repeated part number {sku}")
            if len(names) != int(row["Quantity"]) or len(set(names) - refs) != len(
                names
            ):
                raise ValueError(f"Check designators for {sku}")
            refs.update(names)
            parts[sku] = (row["MPN"], len(names))
    if len(refs) != 50:
        raise ValueError("Expected 50 placements")
    return parts


def product(sku):
    # The public part page also embeds recommendations. Only accept the
    # matching product record, never text near the first stock label.
    url = f"https://jlcpcb.com/partdetail/{sku}"
    with urlopen(url, timeout=20) as response:
        html = response.read().decode()
    chunks = []
    for block in re.findall(
        r"self\.__next_f\.push\((\[.*?\])\)</script>", html, re.DOTALL
    ):
        data = json.loads(block)
        if len(data) > 1 and isinstance(data[1], str):
            chunks.append(data[1])
    for line in "".join(chunks).splitlines():
        _, _, value = line.partition(":")
        if not value.startswith("{"):
            continue
        try:
            part = json.loads(value)
        except json.JSONDecodeError:
            continue
        if (
            part.get("componentCode") != sku
            or type(part.get("overseasStockCount")) is not int
        ):
            continue
        if part["assemblyMode"] != "smtWeld" or part["noBuyReason"]:
            raise ValueError(f"Check JLCPCB assembly availability for {sku}")
        return {
            "JLCPCB": sku,
            "MPN": part["componentModelEn"],
            "Manufacturer": part["componentBrandEn"],
            "Package": part["componentSpecificationEn"],
            "Stock": part["overseasStockCount"],
            "Minimum": part["leastPatchNumber"],
            "Loss": part["lossNumber"],
            "Initial USD": part["initialPrice"],
            "Observed UTC": datetime.now(UTC).isoformat(timespec="seconds"),
            "Reference": url,
        }
    raise ValueError(f"No verified stock for {sku}")


def audit(small, volume, rows):
    skus = {row["JLCPCB"] for row in rows}
    if len(skus) != len(rows) or skus != small.keys() | volume.keys():
        raise ValueError("Stock snapshot and assembly BOMs differ")
    for row in rows:
        sku = row["JLCPCB"]
        quantities = []
        for name, parts in [("Small", small), ("Volume", volume)]:
            mpn, count = parts.get(sku, (row["MPN"], 0))
            if row["MPN"] != mpn:
                raise ValueError(f"{sku} is {row['MPN']}, expected {mpn}")
            row[name] = count
            quantities.append(count)
        # Each batch uses the larger count across the two BOMs and a
        # reserve for attrition. This is a stock screen, not a billing rule.
        for n in (5, 50, 100):
            used = n * max(quantities)
            extra = max(20, math.ceil(used / 10), int(row["Loss"]))
            row[f"Check {n}"] = max(int(row["Minimum"]), used + extra)
        needed = max(row["Check 5"] + row["Check 50"], row["Check 100"])
        if int(row["Stock"]) < needed:
            raise ValueError(f"{sku} {row['MPN']} has {row['Stock']}, need {needed}")
    print(
        f"PASS  {len(small)} small and {len(volume)} volume lines, {len(rows)} unique SKUs"
    )
    print("Covered 5 and 50 together, or 100, with an allowance for spares")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--live", action="store_true", help="Read JLCPCB instead of the snapshot"
    )
    parser.add_argument("--save", action="store_true", help="Save a passing live check")
    args = parser.parse_args()
    small, volume = bom("-small"), bom("")
    if args.live:
        rows = []
        for sku in sorted(small.keys() | volume.keys()):
            rows.append(product(sku))
            time.sleep(0.5)
        audit(small, volume, rows)
        if args.save:
            with SNAPSHOT.open("w", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=rows[0], lineterminator="\n")
                writer.writeheader()
                writer.writerows(rows)
    else:
        if args.save:
            parser.error("--save requires --live")
        with SNAPSHOT.open() as f:
            rows = list(csv.DictReader(f))
        before = [dict(row) for row in rows]
        audit(small, volume, rows)
        if any(str(row[k]) != old[k] for row, old in zip(rows, before) for k in row):
            raise ValueError("Refresh snapshot quantities with --live --save")
        print("Saved snapshot only. Use --live for current stock.")


if __name__ == "__main__":
    main()
