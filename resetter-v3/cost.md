# USB-C resetter V3D R3 assembly costs

> These estimates are from before R4: 0.8 mm board, Standard assembly and the GT-USB-7010AN/ASV sockets. The board is now 1.6 mm with GT-USB-7010C on all three ports, and the helper prices Economic assembly.

**All parts in both BOMs had stock at the time of the [JLCPCB check](supplier-prices.csv).** Both use the revised ElecSuper D1 footprint and 50 placements. J1 and J2 remain 5 A connectors. The [small-run BOM](../output/resetter-v3-small-bom.csv) repeats that connector on J3 and uses AO3400A on Q2. The [volume BOM](../output/resetter-v3-bom.csv) uses the 3 A control connector and AO3400. See the [assembly notes](README.md#assembly-choice).

## Quantity comparison

USD before freight, customs, tax, coupons, programming, test, rework and additional shell soldering. These are separate estimates for fully populated boards. JLCPCB required Standard assembly for this 0.8 mm stack. The [helper](quote.py) uses `tsci quote estimate` 0.0.3288 with Standard assembly, four layers and lead-free HASL. The CLI cannot price 0.8 mm FR4, so the helper changes only a temporary pricing copy to 1.6 mm after the specific thickness error. **Fabricate at 0.8 mm.** Confirm vendor charges, panel rails and depaneling separately.

| Boards | Small-run BOM | Volume BOM | Lower estimate per board |
|---:|---:|---:|---:|
| 5 | **$127.52** | $128.65 | $25.50 |
| 10 | $165.14 | **$165.11** | $16.51 |
| 25 | $254.12 | **$252.03** | $10.08 |
| 50 | $373.38 | **$370.26** | $7.41 |
| 100 | $561.80 | **$549.55** | $5.50 |
| 200 | $1,005.99 | **$979.10** | $4.90 |
| 500 | $2,138.29 | **$2,084.66** | $4.17 |

The earlier 5–50 estimates used Economic assembly. The new table uses Standard at every quantity. At 100 boards, both revisions use Standard. Changing D1 reduces the estimated part cost from $35.41 to $17.76 and the batch total from $567.20 to $549.55. The old estimate included an unavailable TI suppressor.

## Estimated breakdown

| Item | 5 small-run | 50 volume | 100 volume |
|---|---:|---:|---:|
| USB-C receptacles | $3.38 | $21.37 | $38.39 |
| U2 and U7 switches | $8.52 | $65.04 | $116.09 |
| Resistors and capacitors | $3.14 | $19.41 | $35.53 |
| U1 eFuse | $6.43 | $46.47 | $78.52 |
| Q2 discharge transistor | $0.45 | $1.19 | $2.25 |
| D1 input protection | $1.50 | $10.54 | $17.76 |
| Regulator, Schottky, LEDs and button | $1.34 | $11.38 | $20.90 |
| U6 control USB protection | $0.58 | $1.62 | $3.06 |
| U3 CH552T | $3.12 | $21.88 | $36.23 |
| **Parts subtotal** | $28.46 | $198.90 | $348.73 |
| PCB, finish and file check | $13.35 | $38.00 | $44.66 |
| Setup and stencil | $33.77 | $33.77 | $33.77 |
| Feeder loading | $41.31 | $42.84 | $42.84 |
| Placement | $1.48 | $14.80 | $29.60 |
| X-ray | $8.20 | $41.00 | $49.00 |
| Packaging and placement confirmation | $0.95 | $0.95 | $0.95 |
| **Total** | $127.52 | $370.26 | $549.55 |

The estimator counts 185 SMT joints. The front paste has 189 lands including four polygonal corner lands. Review bottom-terminated parts, stencil, rotations and the 12 shell tabs. Pricing includes the estimator’s spares. Rows round independently. Run `python3 resetter-v3/quote.py 50 --csv` to see every part and fee, or add `--small-run` for the other BOM.

## Supplier check

The [snapshot](supplier-prices.csv) taken December 21, 2026 UTC covers all 29 distinct JLCPCB numbers across the 27-line and 28-line BOMs. The [ElecSuper D1](https://jlcpcb.com/partdetail/ElecSuper-ESTVS2200DRVR/C42400188) had 7,280 pieces. The smallest inventory was 881 [CH552T controllers](https://jlcpcb.com/partdetail/C111367). No parts are reserved.

`Small` and `Volume` show usage per board. Each check uses the larger count across both BOMs plus the largest of 20 pieces, 10% rounded up or the catalog loss allowance. The catalog minimum also applies. Inventory must cover separate batches of 5 and 50 together or a single batch of 100, whichever needs more. This buffer is for screening stock. The cost model uses its own spare and pricing rules. Initial USD is the supplier's starting price at the time checked.

Run `python3 resetter-v3/stock.py --live` before ordering. It reads the public product records and fails on a missing SKU, mismatched MPN or insufficient stock. Add `--save` to refresh the checked-in table after a passing run. The normal offline test checks the saved snapshot. Availability can change before the next parts match.
