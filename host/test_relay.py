"""Run actual relay firmware and frame parser as native C with stub USB and GPIO."""
import ctypes
from pathlib import Path
import subprocess
import tempfile
import unittest

from module_transport import frame
from relay import request
from electromagnet import request as magnet_request


class CoilFirmware(unittest.TestCase):
    flags = []

    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(__file__).resolve().parents[1]
            stub = Path(tmp) / 'src/userUsbCdc/USBCDC.h'
            stub.parent.mkdir(parents=True)
            stub.write_text("""
#include <stdint.h>
#define __xdata
#define __bit uint8_t
enum {OUTPUT, PD, bWAK_BY_USB, bUMS_SUSPEND, MASK_UEP_R_RES, MASK_UEP_T_RES,
      UEP_T_RES_NAK, UEP_R_RES_ACK};
volatile uint8_t UsbConfig, UpPoint2BusyFlag, USBByteCountEP2;
uint8_t EA, P1_4, P1_5, SAFE_MOD, WAKE_CTRL, PCON, USB_MIS_ST, UEP2_T_LEN, UEP2_CTRL;
uint32_t now;
int ack, rx;
void pinMode(int pin, int mode) {}
void USBInit(void) {}
uint32_t millis(void) { return now; }
int USBSerial_available(void) { return USBByteCountEP2; }
int USBSerial_read(void) { USBByteCountEP2 = 0; return rx; }
void USBSerial_write(uint8_t b) { ack = ack * 256 + b; }
void USBSerial_flush(void) { UpPoint2BusyFlag = 1; }
""")
            source = Path(tmp) / 'fixture.c'
            source.write_text("""
#include "relay.ino"
void start(void) { setup(); UsbConfig = 1; USB_MIS_ST = 0; relayUsbStop(); loop(); }
int coil(void) { return P1_4; }
int led(void) { return !P1_5; }
void tick(uint32_t t) { now = t; loop(); }
int feed(int b) {
    UpPoint2BusyFlag = 0; ack = 0;
    rx = b; USBByteCountEP2 = 1; loop(); return ack;
}
void suspend(void) { USB_MIS_ST = bUMS_SUSPEND; loop(); USB_MIS_ST = 0; loop(); }
void disconnect(void) { UsbConfig = 0; loop(); UsbConfig = 1; loop(); }
""")
            lib = Path(tmp) / 'relay.so'
            subprocess.run(['cc', '-shared', '-fPIC', '-O2', *cls.flags, '-I', tmp,
                            '-I', str(root/'firmware/shared'), '-I', str(root/'firmware/relay'),
                            str(source), '-o', str(lib)], check=True)
            cls.board = ctypes.CDLL(str(lib))
            cls.board.tick.argtypes = [ctypes.c_uint32]

    def setUp(self):
        self.board.start()
        self.board.tick(0)
        self.assertFalse(self.board.coil())

    def feed(self, data, ack=0xac0700):
        results = [self.board.feed(b) for b in data]
        self.assertEqual(results, [0] * (len(data)-1) + [ack])


class RelayTests(CoilFirmware):
    def command(self, action, ms=None):
        opcode, data = request(action, ms)
        self.feed(frame(opcode, 7, data))

    def test_latch_and_independent_led(self):
        self.command('on')
        self.feed(frame(0x20, 7, b'\x01'))
        self.board.tick(100000)
        self.assertTrue(self.board.coil())
        self.command('off')
        self.assertFalse(self.board.coil())
        self.assertTrue(self.board.led())

    def test_wrap_and_unread_ack(self):
        for ms in (20, 250, 60000):
            self.board.tick(0xfffffff8)
            self.command('pulse', ms)
            self.board.tick(ms-9)
            self.assertTrue(self.board.coil())
            self.board.tick(ms-8)
            self.assertFalse(self.board.coil())

    def test_replace_and_cancel_pulse(self):
        self.command('pulse', 250)
        self.command('on')
        self.board.tick(1000)
        self.assertTrue(self.board.coil())
        self.command('pulse', 400)
        self.command('off')
        self.assertFalse(self.board.coil())

    def test_usb_events_and_incomplete_frames(self):
        data = frame(0x30, 7, b'\x01')
        for event in (self.board.suspend, self.board.disconnect, self.board.relayUsbStop):
            self.command('on')
            self.feed(data[:-1], 0)
            event()
            self.assertFalse(self.board.coil())
            self.board.tick(1)
            self.feed(data[-1:], 0)
            self.assertFalse(self.board.coil())
        self.feed(data[:-1], 0)
        self.board.tick(252)
        self.feed(data[-1:], 0)
        self.assertFalse(self.board.coil())

    def test_invalid_commands(self):
        for action, ms in [('pulse', None), ('pulse', 19), ('pulse', 60001), ('on', 1), ('toggle', None)]:
            with self.assertRaises(ValueError):
                request(action, ms)
        for op, data in [(0x31, b'\x13\x00'), (0x31, b'\x61\xea'), (0x30, b'\x02'),
                         (0x30, b''), (0x31, b'\x80'), (0x10, b'\x01\x00')]:
            self.feed(frame(op, 7, data), 0xac0704)
        bad = bytearray(frame(0x30, 7, b'\x01'))
        bad[-1] ^= 1
        self.feed(bad, 0xac0702)
        self.assertFalse(self.board.coil())


class ElectromagnetTests(CoilFirmware):
    flags = ['-DUSB_RELAY', '-DUSB_ELECTROMAGNET']

    def command(self, action, ms=None, ack=0xac0700):
        opcode, data = magnet_request(action, ms)
        self.feed(frame(opcode, 7, data), ack)

    def test_deadline_with_wrap_and_unread_ack(self):
        for ms in (20, 250, 10000):
            self.board.tick(0xfffffff8)
            self.command('pulse', ms)
            self.board.tick(ms-9)
            self.assertTrue(self.board.coil())
            self.board.tick(ms-8)
            self.assertFalse(self.board.coil())

    def test_no_extension_and_early_release(self):
        self.command('pulse', 500)
        self.board.tick(400)
        self.command('pulse', 500, ack=0xac0704)
        self.feed(frame(0x20, 7, b'\x01'))
        self.assertTrue(self.board.coil())
        self.board.tick(500)
        self.assertFalse(self.board.coil())
        self.command('pulse', 10000)
        self.command('off')
        self.assertFalse(self.board.coil())
        self.assertTrue(self.board.led())

    def test_usb_shutdown_discards_partial_commands(self):
        data = frame(0x40, 7, b'\xfa\x00')
        for event in (self.board.suspend, self.board.disconnect, self.board.relayUsbStop):
            self.command('pulse', 500)
            self.feed(data[:-1], 0)
            event()
            self.assertFalse(self.board.coil())
            self.board.tick(1)
            self.feed(data[-1:], 0)
            self.assertFalse(self.board.coil())

    def test_invalid_pulses_and_relay_commands(self):
        for action, ms in [('on', None), ('pulse', None), ('pulse', 19), ('pulse', 10001), ('off', 1)]:
            with self.assertRaises(ValueError):
                magnet_request(action, ms)
        for op, data in [(0x40, b'\x13\x00'), (0x40, b'\x11\x27'), (0x40, b'\x00'),
                         (0x30, b'\x01'), (0x31, b'\xfa\x00')]:
            self.feed(frame(op, 7, data), 0xac0704)
        bad = bytearray(frame(0x40, 7, b'\xfa\x00'))
        bad[-1] ^= 1
        self.feed(bad, 0xac0702)
        self.assertFalse(self.board.coil())
