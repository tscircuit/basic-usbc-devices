#!/usr/bin/env python3
"""Identify CH552E switches or read a legacy CH340C CTS input. USB failures are distinct from switch states."""
import argparse
import json
import time
import os
import re

class Debouncer:
    def __init__(self, interval=0.020):
        self.interval = interval
        self.candidate = None
        self.since = 0.0
        self.state = None

    def update(self, value, now):
        if value != self.candidate:
            self.candidate, self.since = value, now
        if now - self.since >= self.interval:
            self.state = self.candidate
        return self.state

def active_from_cts(cts, kind):
    # CTS# is asserted LOW. NC limit opens on trigger; NO button closes on press.
    return not cts if kind == 'limit' else cts

def legacy_port(path):
    from serial.tools.list_ports import comports
    return any((p.vid,p.pid)==(0x1a86,0x7523) and
               os.path.realpath(p.device)==os.path.realpath(path) for p in comports())

def query(port, command, pattern):
    port.write((command+'\n').encode())
    until = time.monotonic()+2
    while time.monotonic()<until:
        found = re.fullmatch(pattern,port.readline().decode('ascii','replace').strip())
        if found:
            return found.groups()
    raise OSError('No valid response to '+command)

def identify(port, expected):
    kind, version = query(port,'id',r'DEVICE tscircuit (limit|button|toggle) ([\w.-]+)')
    if expected not in ('auto',kind):
        raise OSError('Selected '+expected+' but device reports '+kind)
    uid, = query(port,'uid',r'UID ([0-9A-F]{8})')
    if uid in ('00000000','FFFFFFFF'):
        raise OSError('Invalid switch ID')
    return kind, version, uid

def set_led(port, mode):
    if mode=='follow':
        mode='auto'
    query(port,'led '+mode,'OK led='+mode)

def read_native(port, args):
    kind, version, uid = identify(port,args.kind)
    set_led(port,args.led or 'auto')
    states={'toggle':('off','on'), 'button':('released','pressed'), 'limit':('not_triggered','triggered')}
    last=time.monotonic()
    while True:
        line=port.readline().strip()
        if line in (b'STATE 0', b'STATE 1'):
            last=time.monotonic()
            print(json.dumps(dict(module=kind, uid=uid, firmware=version,
                state=states[kind][int(line[-1:])], timestamp=time.time())),flush=True)
        elif time.monotonic()-last>2:
            raise OSError('Switch heartbeat stopped')

def main():
    import serial
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('kind', choices=['auto','limit', 'button', 'toggle'])
    parser.add_argument('port', help='/dev/serial/by-path/... or COM3')
    parser.add_argument('--led',choices=['off','on','follow'],help='CH552E defaults to follow, legacy CH340C defaults to off')
    args = parser.parse_args()
    previous = None
    try:
        if not legacy_port(args.port):
            with serial.Serial(args.port,115200,timeout=.25,write_timeout=2) as port:
                port.dtr=True
                return read_native(port,args)
        if args.kind=='auto':
            raise OSError('Legacy CH340C requires an explicit switch type')
        with serial.Serial(args.port, 9600, timeout=0.1, rtscts=False,
                           dsrdtr=False, xonxoff=False) as port:
            port.dtr=args.led=='on'
            debounce = Debouncer()
            while True:
                active = debounce.update(active_from_cts(port.cts, args.kind), time.monotonic())
                if args.led=='follow':port.dtr=active is True
                state = ('unknown' if active is None else
                         ('triggered' if active else 'not_triggered') if args.kind == 'limit' else
                         ('on' if active else 'off') if args.kind == 'toggle' else
                         ('pressed' if active else 'released'))
                # Heartbeat enables the consumer to detect stale data.
                if state != previous or time.monotonic() - last_report >= 0.25:
                    print(json.dumps({'module': args.kind, 'state': state,
                                      'timestamp': time.time()}), flush=True)
                    previous, last_report = state, time.monotonic()
                time.sleep(0.005)
    except (serial.SerialException, OSError) as error:
        print(json.dumps({'module': args.kind, 'state': 'disconnected',
                          'error': str(error), 'timestamp': time.time()}), flush=True)
        return 1
    except KeyboardInterrupt:
        return 0
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
