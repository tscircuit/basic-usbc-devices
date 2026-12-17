import unittest
from digital import Debouncer, active_from_cts, identify, set_led
from unittest.mock import Mock, call

class InputTests(unittest.TestCase):
    def test_contact_identity(self):
        port=Mock()
        port.readline.side_effect=[b'STATE 0',b'DEVICE tscircuit toggle 1.0.0',b'UID 1234ABCD',b'STATE 1',b'OK led=auto']
        self.assertEqual(identify(port,'auto'),('toggle','1.0.0','1234ABCD'))
        set_led(port,'follow')
        self.assertEqual(port.write.call_args_list,[call(b'id\n'),call(b'uid\n'),call(b'led auto\n')])

    def test_rejects_wrong_type_and_blank_id(self):
        port=Mock()
        port.readline.side_effect=[b'DEVICE tscircuit limit 1.0.0',b'DEVICE tscircuit limit 1.0.0',b'UID FFFFFFFF']
        with self.assertRaises(OSError): identify(port,'toggle')
        with self.assertRaises(OSError): identify(port,'auto')

    def test_electrical_polarity(self):
        self.assertFalse(active_from_cts(True, 'limit'))
        self.assertTrue(active_from_cts(False, 'limit'))
        self.assertTrue(active_from_cts(True, 'button'))
        self.assertFalse(active_from_cts(False, 'button'))

    def test_bounce_and_initial_unknown(self):
        d = Debouncer()
        self.assertIsNone(d.update(False, 0))
        self.assertIsNone(d.update(True, .005))
        self.assertIsNone(d.update(False, .010))
        self.assertFalse(d.update(False, .031))
        self.assertFalse(d.update(True, .035))
        self.assertFalse(d.update(False, .040))
        self.assertFalse(d.update(True, .045))
        self.assertTrue(d.update(True, .066))

if __name__ == '__main__': unittest.main()
