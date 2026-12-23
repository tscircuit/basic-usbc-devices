"""Run one timed brushed-motor move, or put the bridge to sleep immediately."""
import argparse
import struct
import time

from module_transport import Module

VOLTAGES = (5, 9, 12, 15, 20)


def drive(module, volts, duty, ms, reverse=False):
    if volts not in VOLTAGES or not 1 <= duty <= 100 or not 20 <= ms <= 10000:
        raise ValueError('choose a supported voltage, 1–100% duty, and 20–10000 ms')
    pwm = (duty * 255 + 50) // 100
    packet = struct.pack('<BBBH', volts, reverse, pwm, ms)
    # An unavailable PDO or a lost negotiation ACK must never send RUN.
    module.command(0x51, bytes([volts]))
    module.command(0x52, packet)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('port', help='CTRL port, e.g. /dev/ttyACM0')
    commands = parser.add_subparsers(dest='action', required=True)
    commands.add_parser('stop')
    run = commands.add_parser('run')
    run.add_argument('--volts', type=int, choices=VOLTAGES, required=True)
    run.add_argument('--duty', type=int, required=True, help='PWM percent (1–100)')
    run.add_argument('--ms', type=int, required=True, help='duration (20–10000 ms)')
    run.add_argument('--reverse', action='store_true')
    args = parser.parse_args()
    import serial
    try:
        with serial.Serial(args.port, 115200, timeout=2, write_timeout=2) as port:
            time.sleep(.1)
            port.reset_input_buffer()
            device = Module(port)
            if args.action == 'stop':
                device.command(0x50)
                print('Bridge disabled')
            else:
                drive(device, args.volts, args.duty, args.ms, args.reverse)
                print(f'Run accepted at {args.volts} V, {args.duty}% for {args.ms} ms')
    except (ValueError, OSError) as exc:
        parser.exit(1, f'{exc}. Check PWR, PDO and DRV before another command.\n')


if __name__ == '__main__':
    main()
