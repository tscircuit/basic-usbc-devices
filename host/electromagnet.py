"""Pulse the USB-C electromagnet or release it early. The board times each pulse."""
import argparse
import struct
import time

from module_transport import Module


def request(action, ms=None):
    if action == 'off' and ms is None:
        return 0x40, b'\x00\x00'
    if action == 'pulse' and isinstance(ms, int) and 20 <= ms <= 10000:
        return 0x40, struct.pack('<H', ms)
    raise ValueError('use off or pulse --ms N (20 to 10000 milliseconds)')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('port')
    parser.add_argument('action', choices=['pulse', 'off'])
    parser.add_argument('--ms', type=int)
    args = parser.parse_args()
    try:
        command = request(args.action, args.ms)
    except ValueError as error:
        parser.error(str(error))
    import serial
    with serial.Serial(args.port, 115200, timeout=2, write_timeout=2) as port:
        time.sleep(.3)
        port.reset_input_buffer()
        Module(port).command(*command)
    print(f'Electromagnet acknowledged {args.action}' + (f' {args.ms} ms' if args.ms else ''))


if __name__ == '__main__':
    main()
