# Panel 6, revision B

Status: **candidate, on hold.** Reference: commit `b79828be78b3cdd2a4a6b2edc58ccb56fff30267` and its factory files, unchanged.
Nothing here was tested on hardware.

![Before and after](output/panel6-rev-b-before-after.png)

## Review findings

| Finding | Result | Evidence | Action |
|---|---|---|---|
| Shell legs end inside the board | Confirmed, and wider than reported | GT-USB-7010C legs 1.40 mm, TYPE-C-31-M-12 legs 1.01 mm, board 1.6 mm. 13 sockets, 52 legs | 1.38 to 1.77 times more paste per leg. JLCPCB must confirm the fill |
| J801 0.506 mm inboard | Confirmed | Drawing: board edge 2.11 mm from the front legs. Was 2.616 mm | Panel edge steps back 0.5 mm over 14.4 mm. Now 2.116 mm |
| J303 handling | Confirmed as an assembly step | Through-hole, 8.8 mm tall, JLCPCB type "Wave Soldering", Economic and Standard. The body stays inside the board outline | No design change. Wires fit only after the board is snapped off: the channel in front is 2.8 mm |
| Working copper through the break-off tabs | Confirmed. New: 5 V lay straight over ground at six break lines | 23 nets cross tabs | 5 V and ground now at least 0.135 mm apart sideways |
| BOM and CPL mapping | No fault found | 81 rows, 282 placements, 822 library pins on the right copper, 614 numbered pins agree | None. BOM and CPL are the same as the reference |
| OVLO 0.272 V at 5 V | Number right, not a fault | TI measures its electrical table with OVLO at 0 V and names the pin an active-low enable | No circuit change. Measure 5 V start-up |
| PG | Works with the firmware | PGTH is tied to EN, so PG means "ramp finished". The firmware checks both rails as well | None |
| ADC scale | Fits within 0.2 % | 27k / 4.7k on a 4.5 V reference | A weak control cable (4.3 V rail) can stop a 20 V run at 20.5 V. It fails safe. Check on the bench |

Run `python3 verify-rev-b.py` to compare this revision with the reference, and `python3 resetter-v3/efuse_margins.py` for the margins.

## Changes from the reference

1. `panel6.tsx`, `programmer.tsx`, `panel6-layout.ts`: edge step at J801. The programmer ground follows it.
2. `mini-routes.json`: six wires of the panel moved up to 0.4 mm at the tabs.
3. `leg-paste.ts` and the four build files: larger paste openings on shell legs. They keep 0.1 mm to via holes and 0.2 mm to other pads.
4. Printed text: `REV B`.
5. `verify-spacing.py`: paste shapes are now turned like the part. The old check looked at the wrong area for turned sockets.

Drills, pads, slots, parts, BOM, CPL, bottom mask, bottom print and inner layer 2 are the same.

## Questions for JLCPCB (not sent)

1. Panel: 4 layers, 1.6 mm, Economic, parts on one side. The shell legs of C2843967 (1.40 mm) and C165948 (1.01 mm) end inside the board. The paste layer has openings on these slots, larger than the pads. Will you keep them, and reach at least 75 % vertical fill?
2. If not, can you solder the 52 legs by hand from the back, and at what price?
3. J801 (C165948) sticks out 0.5 mm over the left edge of the panel. Is that acceptable with rails at the top and bottom only?
4. J303 (C474892) is through-hole. Please confirm hand or wave soldering in the Economic order.
5. Wires run through the break-off tabs on all layers, 0.2 mm or more from the 0.5 mm holes. Please confirm.
6. Would 1.2 mm boards be accepted with the same files?

## Physical gates, all open

| Gate | Pass when |
|---|---|
| Socket soldering | Solder seen from the back on all 52 legs. One cut or X-ray sample per socket type. No movement under a gentle cable pull |
| Mating | A full-size cable plug goes fully into all 13 sockets, both ways round |
| Separation | After snapping: more than 1 Mohm between 5 V and ground on every board and on the programmer, no loose copper, boards still work |
| CH552T | Write, read back and compare. Then five cold starts from the control cable only |
| 5 V start-up | U1 starts at 4.5, 5.0 and 5.5 V input. Record the OVLO pin, PG and output |
| Overvoltage | Trip between 21.7 and 22.6 V, with a current-limited supply |
| Control cable | Readings and the 20 V run with 4.4 V and 5.25 V on the control port |
| 5 A thermal | Temperatures of U1, sockets and vias steady for 30 minutes at 20 V, 5 A. Raise the current in steps |
| Transients | Voltage at U1 stays under 28 V when 5 A is cut, with short and long cables |

Build one board of each type first. Do not run 20 V, 5 A before the soldering gate passes.
