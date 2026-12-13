"""USB-C relay control. Select a serial port explicitly. Closing the port leaves ON set."""
import argparse
import struct
import time
from module_transport import Module


def request(action, ms=None):
    if action == 'pulse':
        if not isinstance(ms, int) or not 20 <= ms <= 60000:
            raise ValueError('pulse requires --ms from 20 to 60000')
        return 0x31, struct.pack('<H', ms)
    if action not in ('on', 'off') or ms is not None:
        raise ValueError('use on, off or pulse --ms N')
    return 0x30, bytes([action == 'on'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('port')
    parser.add_argument('action', choices=['on', 'off', 'pulse'])
    parser.add_argument('--ms', type=int, help='pulse duration in milliseconds')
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
    print(f'Relay acknowledged {args.action}' + (f' {args.ms} ms' if args.ms else ''))


if __name__ == '__main__':
    main()
