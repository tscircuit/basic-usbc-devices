"""The value in each resistor and capacitor part number must match the value in the circuit.

The motor driver once had 0603WAF9103T5E (910k) where the circuit says 91k.
"""
import json, re
unit = {'p': 1e-12, 'n': 1e-9, 'u': 1e-6}
def value(mpn):
    """Ohms or farads from the part number, or None when the maker is not listed here."""
    if m := re.match(r'0[46]0[23]WG?A?F(\d{3})(\d|J|K)T[0-9A-Z]+', mpn): return int(m[1]) * {'J': .1, 'K': .01}.get(m[2], 10 ** int(m[2]) if m[2].isdigit() else 0)
    if m := re.match(r'(?:RT0[46]0[23]BRD0?7)([\d]+)(K?)(\d*)L', mpn): return float(f"{m[1]}.{m[3] or 0}") * (1e3 if m[2] else 1)
    if m := re.match(r'(?:FRC2512F|ARG03BTC)(\d{3})(\d)', mpn): return int(m[1]) * 10 ** int(m[2])
    if m := re.match(r'(?:CL\d\d[ABC]|0[46]0[23]B)(\d\d)(\d)|CC0603KRX7R9BB(\d\d)(\d)', mpn): return int(m[1] or m[3]) * 10 ** int(m[2] or m[4]) * 1e-12
bad = n = 0; unknown = set()
for e in json.load(open('output/panel6.circuit.json')):
    want = e.get('resistance') or e.get('capacitance')
    if e['type'] != 'source_component' or not want or not e.get('supplier_part_numbers'): continue
    have = value(e['manufacturer_part_number'])
    if have is None: unknown.add(e['manufacturer_part_number']); continue
    n += 1
    if abs(have / want - 1) > .02: print('  FAIL', e['name'], 'is', want, 'but', e['manufacturer_part_number'], 'is', have); bad += 1
print(f'{n} resistors and capacitors have the right part value' if not bad and not unknown else f'FAILED {bad}, cannot read {sorted(unknown)}'); raise SystemExit(bool(bad or unknown))
