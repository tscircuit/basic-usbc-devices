"""Check C1 sensor identities, expander assignments and rendered board errors."""
import json
from pathlib import Path

output = Path('output')
expected = {
    'infrared': 'MLX90632', 'light': 'VEML7700', 'motion': 'BMI270',
    'field': 'TMAG5273A1', 'color': 'TCS34725', 'pir': 'AM312',
    'weight': 'NAU7802', 'power': 'INA260', 'angle': 'AS5600-ASOM',
    'thermocouple': 'MAX31856',
}
# Indexed by physical pin number, starting at one. A dash denotes no net.
pins = {
    'infrared': {'U3': 'SDA V3V3 GND SCL ADDR GND', 'R6': 'V3V3 ADDR'},
    'light': {'U3': 'SCL V3V3 GND SDA'},
    'motion': {'U3': 'GND - - - V3V3 GND GND V3V3 - - - V3V3 SCL SDA'},
    'field': {'U3': 'SCL GND GND V3V3 - SDA'},
    'weight': {'U3': 'AVDD AM AP GND GND CAP GND GND GND - - - SCL SDA V3V3 AVDD',
               'J2': 'AVDD GND MINUS PLUS'},
    'power': {'U3': 'IN IN IN GND GND GND - SDA SCL V3V3 GND LOAD - LOAD LOAD LOAD',
              'J2': 'IN LOAD GND'},
    'angle': {'U3': 'V3V3 V3V3 - GND - SDA SCL GND'},
    'color': {'U3': 'V3V3 SCL GND - - SDA'},
    'pir': {'U3': 'V3V3 OUT GND', 'U4': 'OUT - - GND - SCL SDA V3V3'},
    'thermocouple': {
        'U3': 'GND TCNEG TN TP V3V3 - - V3V3 CS SCK MISO MOSI - GND',
        'U4': 'CS SCK MISO GND MOSI SCL SDA V3V3', 'J2': 'TCNEG TCPOS',
        'R6': 'V3V3 CS', 'R7': 'TCNEG TN', 'R8': 'TCPOS TP',
        'C11': 'TN GND', 'C12': 'TN TP', 'C13': 'TP GND',
    },
}
layout = json.loads((output / 'panel7.layout.json').read_text())
assert [(m['id'], m['mpn']) for m in layout] == list(expected.items())
for m in layout:
    if m['id'] in ('infrared','angle'):
        assert m['address'] == {'infrared':'0x3B','angle':'0x36'}[m['id']]
for board, part in expected.items():
    items = json.loads((output / f'{board}.circuit.json').read_text())
    checks = json.loads((output / f'{board}.checks.json').read_text())
    errors = checks + [e for e in items if e["type"].endswith(("_error", "_warning"))]
    assert not errors, (board, errors[:2])
    components = {c['name']: c for c in items if c['type'] == 'source_component'}
    assert components['U3']['manufacturer_part_number'] == part, board
    key = 'subcircuit_connectivity_map_key'
    nets = {e[key]: e['name'] for e in items if e['type'] == 'source_net'}
    common = {
        'J1': 'GND GND GND GND - CC1 DM DP DM DP - CC2 GND GND VBUS VBUS',
        'D1': 'DP GND DM DM VBUS DP',
        'U1': 'MODE - - - - V3V3 DP DM XI XO GND GND V3V3 - SDA SCL - - - V3V3',
        'U2': 'GND V3V3 VBUS',
    }
    for ref, assignment in (common | pins[board]).items():
        cid = components[ref]['source_component_id']
        actual = {p['pin_number']: nets.get(p.get(key), '-') for p in items
                  if p['type'] == 'source_port' and p['source_component_id'] == cid}
        assert actual == dict(enumerate(assignment.split(), 1)), (board, ref, actual)
print('C1 lineup, USB, regulator and sensor pin assignments and module error checks passed')
