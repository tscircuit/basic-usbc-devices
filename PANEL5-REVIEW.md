# Panel5 — USB-C replenishment and prototype review
Requested quantity: five assembled panels. This is a **review design, not an
assembly release or purchase authorization**. The previous Panel4 is left
unchanged. Panel5 consolidates the boards specified in the Dec 10 request.

| Module | PCB size (mm) | Qty/panel | Qty/5 panels | Source |
|---|---:|---:|---:|---|
| 7.5" GDEY075T7 e-paper, RP2354B | 100 × 60 | 1 | 5 | #17 Rev D |
| 3.5" ESP32-P4 video player, microSD | 56 × 48 | 1 | 5 | #4 / #10 stack |
| Variable-pitch USB piezo (CH552) | 24 × 30 | 1 | 5 | #6 |
| Existing 3.5" IPS | 32 × 42 | 1 | 5 | main |
| 2.8" IPS SPI carrier | 36 × 38 | 1 | 5 | #3 / #10 stack |
| USB speaker with JST-SH | 26 × 30 | 1 | 5 | #7 |
| Compact RGB USB resetter | 36 × 30 | 1 | 5 | #10 |

All seven boards use nominal 1.6 mm FR-4; common panel is **218 × 129 mm, four
copper layers**, because e-paper and the video player need four layers. Legacy
two-layer designs retain their exact top/bottom copper. Assembly placements are
top only. Display glass, speakers, enclosure/printed parts, and cables are
separate items. No camera/audio or other Panel4 modules are repeated here.
Seve should confirm whether additional devices or greater multiplicity of the IPS
variants should be added before release.

## Review build

From the repository root, run `bun install --frozen-lockfile` and
`python3 -m pip install -r requirements-routing.txt`. Then `bun run build:panel5`.
The module files and exact revision identifiers are in `panel5-layout.json`.
The e-paper controller artifact is the exact checked-in source-generated
Circuit JSON at the pinned #17 revision. It is not a reimplementation of its
routing; the original TSX source remains in `epaper/`. To regenerate it,
run `bun install --cwd epaper --frozen-lockfile && bun run --cwd epaper build
&& bun build-epaper.ts` first. Fresh upstream model-CDN access was unreliable in
the review environment, so the verified pinned snapshot was used for this
panel rather than claiming a fresh e-paper build.

The panel uses 3 mm slots, independently connected 4 mm breakaway tabs,
five 0.5 mm mouse-bite drills on 0.8 mm centers per tab, and 5 mm or wider
solid carrier webs. The irregular e-paper outline is preserved, including
its chamfers and USB notch. Preserve and inspect the stencil rotation fix
from #13; the selected modules are unrotated. The exporter uses the original
module geometry without rerouting. The full panel netlist and mechanical
checks run separately, and connector access is checked against each module
after depanelization rather than the outer carrier edge.

## Release gates — required before ordering

- Confirm that these are the intended seven revisions and screen quantities.
- Resolve exact MPN / JLCPCB IDs for 52 video-player placements (generic
  passives are deliberately not silently substituted) and the 2.8" IPS
  3.2 V TOREX XC6206P322MR-G regulator. LCSC C6359654 is an exact catalog
  candidate for the regulator; JLC assembly availability needs confirmation.
- Check the compact resetter's three exact LED SKUs C17291105, C17201313
  and C7436942; source #10 reported zero available-to-order stock on Nov 23.
  Verify the latest quote, including packages/stock and standard assembly.
- Review supplier footprint/correct placement angles, confirm current BOM
  sourcing and assembler DFM, panel milling radius, board stackup/impedance,
  stencil and through-hole shell-tab requirements. No order-specific DFM
  or physical hardware bring-up has been performed.
- Make sure the variable buzzer and compact resetter get their matching
  firmware; the review branch does not change the released legacy firmware.
- The e-paper glass and IPS screens are purchased separately. Validate
  device fit/USB bring-up and power/current on actual samples.

`panel5.review-bom.csv` is a per-placement sourcing review, **not** an
assembler upload BOM. `panel5.review-cpl.csv` is a coordinate preview and
requires supplier-angle verification. Review Gerbers are likewise not
approved for production. No PO or shipment has been requested.
