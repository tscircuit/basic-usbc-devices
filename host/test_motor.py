import pathlib
import subprocess
import tempfile
import unittest
from unittest.mock import Mock, call

from motor import drive, VOLTAGES


class MotorTests(unittest.TestCase):
    def test_voltage_and_run_frames(self):
        for volts in VOLTAGES:
            device = Mock()
            drive(device, volts, 50, 1000, reverse=True)
            self.assertEqual(device.command.call_args_list, [
                call(0x51, bytes([volts])),
                call(0x52, bytes([volts, 1, 128, 232, 3])),
            ])

    def test_failed_negotiation_cannot_start(self):
        device = Mock()
        device.command.side_effect = IOError('missing 12 V')
        with self.assertRaises(IOError):
            drive(device, 12, 20, 200)
        device.command.assert_called_once_with(0x51, bytes([12]))

    def test_validation_precedes_io(self):
        device = Mock()
        for args in [(18, 10, 20), (5, 0, 20), (5, 101, 20), (9, 20, 19), (15, 20, 10001)]:
            with self.assertRaises(ValueError):
                drive(device, *args)
        device.command.assert_not_called()

    def test_firmware_interlocks(self):
        root = pathlib.Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as folder:
            exe = pathlib.Path(folder) / 'motor'
            subprocess.run(['cc', '-std=c99', '-I', root/'firmware/motor',
                            '-I', root/'firmware/shared', root/'host/motor_harness.c',
                            '-o', exe], check=True)
            subprocess.run([exe], check=True, timeout=5)
