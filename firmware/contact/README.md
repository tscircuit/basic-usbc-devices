# CH552E contact inputs · firmware 1.0.0

Use these images only on the revised 24 × 30 mm boards marked CH552E. The original CH340C boards cannot run this firmware. The mounting pattern and switch locations are unchanged. This revision still needs bench validation.

| Board | Image in firmware/build-contacts | USB product | id type | LED lit when |
| --- | --- | --- | --- | --- |
| Maintained toggle | toggle-1.0.0.hex | tscircuit Toggle Switch | toggle | Selected throw closed |
| Pushbutton | button-1.0.0.hex | tscircuit Button | button | Pressed |
| NC limit switch | limit-1.0.0.hex | tscircuit Limit Switch | limit | Pressed or contact open |

## Program and check a board

1. Match the image to the physical mechanism. The firmware determines type and polarity. The MCU cannot detect the installed mechanism by itself.
2. With the board unplugged, bridge TP1 and TP2 (D+ pulled high through R5). Plug into a computer with a data cable and remove the bridge. Use the WCH ISP bootloader or CH55xDuino uploader to write and verify the matching HEX.
3. Reconnect with TP1 and TP2 open. In the dashboard choose **Add device → Auto Detect**. Check the reported type and ID. Alternatively run `python3 host/digital.py auto /dev/ttyACM0` in the hardware repository with pyserial installed. Substitute the actual port.
4. Operate the switch and check both states. Power-cycle and verify the same ID. Test with a USB power supply alone and confirm the LED follows the contact. Then connect two boards of the same kind and confirm that reconnecting in reverse order restores each card.

The chip retains the firmware across power cycles. Its four factory ID bytes supply the eight-character USB serial number and the same value in the UID reply. The shared USB VID/PID alone cannot distinguish these boards. The ID is for pairing, not authentication.

## Serial protocol

Open USB CDC at 115200 baud, assert DTR and send ASCII lines ending in LF. State messages can arrive between replies.

| Request | Reply |
| --- | --- |
| `id` | `DEVICE tscircuit toggle 1.0.0` (type varies) |
| `uid` | `UID A1B2C3D4` (example) |
| `status` | `STATE 0` or `STATE 1` |
| `led auto`, `led on`, `led off` | `OK led=auto`, `OK led=on`, `OK led=off` |

P1.4 is debounced for 20 ms. The board reports logical activity on changes and every 250 ms. P1.5 drives the active-low LED independently of USB enumeration. Manual LED overrides end when DTR drops, USB resets or suspends, or the board loses power. The browser can reapply a saved preference when it reconnects.

## Rebuild from the hardware repository

Install Arduino CLI and CH55xDuino 0.0.26 as described in firmware/README.md. From the repository root run:

```sh
./firmware/build-contacts.sh
python3 firmware/contact/check.py
```

The script stages the shared CDC driver from firmware/buzzer/src and builds three native images. The check exercises the sketch with simulated pins and USB, then validates HEX checksums, address range and identity strings. It cannot test USB enumeration or physical switch behavior.
