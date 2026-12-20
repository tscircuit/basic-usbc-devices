# V3D assembly estimate

The final 36 × 30 mm layout has 50 placements and 29 JLCPCB part numbers. At 100 boards the modeled cost is **$5.97 per assembled board**, about 59% below the V3C comparison. The earlier design used 80 parts on 46 × 46 mm. Board area fell by 49%.

**Pricing assumption** — The GT-USB-7010AN drawing calls for a 0.8 mm board. The project's `tsci quote estimate` version 0.0.3288 only prices 1.6 mm FR4. The [quote helper](quote.py) tries the exported design first. On that specific error it changes only thickness in a temporary pricing copy. The PCB source and manufacturing data remain at **0.8 mm**. Obtain an actual quote for the specified stackup and assembly before ordering.

## Comparison in USD

All boards assembled, four layers, lead-free HASL. The estimator selected economic assembly at 5 and standard at 100. Totals exclude shipping, duties and tax. The CLI price table is dated 2026-11-12.

| Configuration | 5 total | Each | 100 total | Each |
|---|---:|---:|---:|---:|
| V3C, reconstructed catalog baseline | $208.22 | $41.64 | $1,471.35 | $14.71 |
| V3D with DYY package pricing for U2 | $119.40 | $23.88 | $968.45 | $9.68 |
| V3D with GCT pricing for J1–J3 | $103.48 | $20.70 | $752.13 | $7.52 |
| **V3D selected parts** | **$93.84** | **$18.77** | **$597.09** | **$5.97** |

Both alternate V3D rows change only one catalog choice at a time for price sensitivity. They are unsuitable as automatic substitutions. The DYY package has a different footprint. The design uses TMUX1574PWR (C2673443) at $0.5178 per 100-piece tier unit versus $4.2314 for TMUX1574DYYR (C1855769). The 3 × GT-USB-7010AN (C963370) choice saves another $155.04 per 100 boards compared with USB4105-GF-A-120 (C5184243). Component prices can change independently of the CLI's fabrication price table.

The [previous board](https://github.com/tscircuit/basic-usbc-devices/tree/4eff592352098d00fa4b2a33307c3e7b9af7dcd7) had no JLCPCB IDs. Its unmodified estimate excluded 40 BOM lines and assembled zero boards. The comparison assigns all 40 lines catalog numbers, including value/package matches for passives, a GCT plating variant, TS3USB221ERSER for TS3USB221ARSER and SOIC W25Q16JVSNIQ for USON W25Q16JVUXIQ. These are pricing proxies only. The estimator reported just 13 of the old eFuse available and used an estimated manual joint for the yellow LED. The comparison is approximate.

## Selected design

| Cost | 5 boards | 100 boards |
|---|---:|---:|
| Fabrication | $13.35 | $44.66 |
| Components | $30.69 | $394.74 |
| Remaining assembly costs | $49.80 | $157.69 |
| Total | $93.84 | $597.09 |
| CLI low–high range | $89.55–$96.91 | $503.81–$642.31 |

The CH552T eliminates the MCU's external flash, crystal and associated support parts. U2 replaces the CC relay, its driver and the separate data switch. The 0.30 mm via drill avoids the former small-via charge. The new eFuse trades a higher on-resistance for cost and availability. Include its dissipation in [thermal validation](README.md#power-path-and-layout).

Every [BOM](../output/resetter-v3-bom.csv) line matched its manufacturer part number with zero exclusions. Some stock fields are unknown. The estimator counts 185 SMT joints, while the plotted front paste has 189 lands including four polygonal corner lands. It has no separate hand-solder charge for the connector shell tabs. Confirm all 12 tabs, stencil, rotations, sourcing, 0.8 mm fabrication and any assembly minimums at checkout. Cable cost, programming, bench testing and rework are outside this estimate.

## Repeat the estimate

From the repository root with the project dependencies installed, run

```sh
bun run build:resetter-v3
python3 resetter-v3/quote.py 5
python3 resetter-v3/quote.py 100 --json
```

The underlying command for 100 assembled boards is `tsci quote estimate <file>.circuit.json --quantity 100 --assembled 100 --finish hasl_lead_free --json`. Use the helper for the thickness fallback. The reported figure is the CLI's `total` divided by quantity, before freight and tax.
