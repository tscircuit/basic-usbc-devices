# USB-C resetter V3D assembly costs

**$567.20 for 100 boards, down $29.89 (5.01%)** from the [first V3D BOM](https://github.com/tscircuit/basic-usbc-devices/blob/c92e9f0b396905ec24fdf8dbcc65d57df592cc87/output/resetter-v3-bom.csv). The comparison uses the same 36 × 30 mm PCB, firmware, connector placement and 50 populated positions. The [volume BOM](../output/resetter-v3-bom.csv) uses 28 part numbers. The [small-run BOM](../output/resetter-v3-small-bom.csv) uses 27.

**Estimates only.** The PCB requires 0.8 mm FR4. The project's `tsci quote estimate` 0.0.3288 prices only 1.6 mm. The [helper](quote.py) tries the design first and falls back to a temporary 1.6 mm pricing copy only on that specific error. Confirm actual 0.8 mm fabrication and assembly with the vendor. [D1 has a sourcing issue](#supplier-check).

## Quantity comparison

USD on December 20, 2026. All boards assembled, four layers, lead-free HASL. The estimator used economic assembly at 5–50 and standard at 100–500. These are separate quotes for each batch size. The last column uses the lower of the two revised totals divided by the order quantity.

| Boards | First V3D | Small-run BOM | Volume BOM | Best each |
|---:|---:|---:|---:|---:|
| 5 | $93.84 | **$89.92** | $95.70 | $17.98 |
| 10 | $125.59 | **$120.31** | $124.92 | $12.03 |
| 25 | $217.34 | **$208.85** | $211.41 | $8.35 |
| 50 | $323.71 | **$312.62** | $314.15 | $6.25 |
| 100 | $597.09 | $579.45 | **$567.20** | $5.67 |
| 200 | $1,071.65 | $1,041.29 | **$1,014.40** | $5.07 |
| 500 | $2,259.49 | $2,200.34 | **$2,146.71** | $4.29 |

The small-run BOM repeats the 5 A connector at CTRL and keeps the basic AO3400A. At 5 boards this costs $0.40 more in parts but avoids two $3.09 feeder charges. In standard assembly, the lower parts cost outweighs feeder setup. Only J3 and Q2 differ. J1/J2 keep the 5 A GT-USB-7010AN in both builds.

## Breakdown for 100 boards

| Line | First V3D | Volume BOM | Per board |
|---|---:|---:|---:|
| U1 reverse-blocking eFuse | $78.52 | $78.52 | $0.7852 |
| U2 + U7 data and CC switches | $116.09 | $116.09 | $1.1609 |
| U3 CH552T | $36.23 | $36.23 | $0.3623 |
| D1 TI input protection | $35.41 | $35.41 | $0.3541 |
| J1, J2 and J3 receptacles | $47.19 | $38.39 | $0.3839 |
| U6 control USB protection | $14.26 | $3.06 | $0.0306 |
| Q2 discharge transistor | $7.22 | $2.25 | $0.0225 |
| Resistors and capacitors | $38.93 | $35.53 | $0.3553 |
| Regulator, Schottky, LEDs and button | $20.90 | $20.90 | $0.2090 |
| **Parts subtotal** | **$394.74** | **$366.38** | **$3.6638** |
| PCB, finish and file check | $44.66 | $44.66 | $0.4466 |
| Setup + stencil | $33.77 | $33.77 | $0.3377 |
| Feeder loading | $44.37 | $42.84 | $0.4284 |
| Placement | $29.60 | $29.60 | $0.2960 |
| X-ray | $49.00 | $49.00 | $0.4900 |
| Packaging and placement confirmation | $0.95 | $0.95 | $0.0095 |
| **Total** | **$597.09** | **$567.20** | **$5.6720** |

Rows are rounded individually. Totals include estimated spares. The CLI range for 100 is $476.74–$609.58. It cannot account for unavailable stock. Pricing excludes freight, duty, tax, programming, cables, test, rework and any additional shell soldering. The estimator counts 185 SMT joints, while the front paste has 189 lands including four polygonal corner lands. Confirm the 12 shell tabs, stencil, rotations, sourcing and minimums. Retain inspection of bottom-terminated power parts.

The common changes include a four-channel ESD array on the control pair, value consolidation for R6/R7 and C5/C27/C28, a 10 kΩ 0.1% thin-film R10, and a stocked 680 Ω 1 W R13. The first R13 had only 28 available. See the [electrical review](README.md#power-path-and-layout) for startup slew, discharge, default states and orientation timing.

## Supplier check

The [JLCPCB snapshot](supplier-prices.csv) records price tiers and stock separately from the estimator. The [TI TVS2200DRVR, C523793](https://jlcpcb.com/partdetail/C523793) had **zero stock** and a displayed price of $1.2504 at 100, versus $0.3541 in the CLI. With all supplier tiers substituted, the same BOM would model at $653.31 for 100 if that TI price held after restock. No inventory is reserved.

A [DigiKey listing for the same TI device](https://www.digikey.com/en/products/detail/texas-instruments/TVS2200DRVR/8567233) showed $44.93 for 100 pieces. Substituting that for the $35.41 allowance in the CLI estimate gives **$576.72** before extra pieces, shipping or consignment charges. Confirm the assembler can accept the supplied part and obtain firm pricing first.

A separate, **unqualified** candidate is [Wuxi Maxinmicro C55616459](https://jlcpcb.com/partdetail/C55616459), with 4,622 observed and $0.1563 at 104 pieces including four spares. Using all supplier tiers, replacing only D1, gives $343.71 in parts plus $200.82 fabrication and assembly, **$544.53 for 100**. Add the Extended USD column excluding the unavailable D1 row to reproduce this estimate. This is a supplier-price scenario outside the CLI. The CLI catalog has no price for C55616459.

Neither assembly BOM substitutes this part. The [candidate datasheet](https://datasheet.lcsc.com/datasheet/pdf/ad712bb9b47c5775b87dcf202837a7c6.pdf) shows the same pin functions and a 22 V standoff. Its maximum 8/20 µs clamp is 27.7 V at 25 A and 28.35 V at 40 A under the specified test conditions. [U1](https://www.ti.com/lit/ds/symlink/tps25947.pdf) has a 28 V absolute limit. Verify the exposed pad, paste, measured overshoot at U1 and temperature extremes before accepting either surge part. Never omit D1. The 20 V, 5 A target remains unqualified.

## Reproduce

```sh
bun run build:resetter-v3
python3 resetter-v3/quote.py 5 --small-run
python3 resetter-v3/quote.py 100 --json
python3 resetter-v3/quote.py 100 --csv > breakdown.csv
```

The helper runs `tsci quote estimate <file>.circuit.json --quantity 100 --assembled 100 --finish hasl_lead_free --json` for a batch of 100. It checks supplier numbers, part numbers, exclusions and the full population. CSV output includes billed quantities, price breaks applied, extended amounts and every non-component charge. The exporter rejects a breakdown that no longer matches the CLI total.

## Original size reduction

The [previous board](https://github.com/tscircuit/basic-usbc-devices/tree/4eff592352098d00fa4b2a33307c3e7b9af7dcd7) had no JLCPCB IDs. Its unmodified estimate excluded 40 BOM lines and assembled zero boards. The comparison assigns all 40 lines catalog numbers, including value/package matches for passives, a GCT plating variant, TS3USB221ERSER for TS3USB221ARSER and SOIC W25Q16JVSNIQ for USON W25Q16JVUXIQ. These are pricing proxies only. The estimator reported just 13 of the old eFuse available and used an estimated manual joint for the yellow LED. The comparison is approximate.

At 100 boards, V3C was modeled at $1,471.35. Moving from 46 × 46 mm and 80 parts to 36 × 30 mm and 50 parts reduced area by 49%. The first V3D estimate was $597.09. The new comparison above starts from that first V3D BOM.
