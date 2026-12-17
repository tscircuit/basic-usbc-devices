// CH552E, 5 V. The mechanical input and LED run even with no USB host.
#include "src/userUsbCdc/USBCDC.h"
#include <string.h>
#include "logic.h"

extern __xdata volatile uint8_t UsbConfig, controlLineState;
extern volatile __bit UpPoint2BusyFlag;
extern __xdata uint16_t SerialDescriptor[9];
extern volatile __xdata uint8_t contactReset;
static __xdata char line[24];
static uint8_t used, invalid, reported, connected;
static uint32_t lastReport;
static Contact contact;

void setup(void) {
  static const __code char digits[] = "0123456789ABCDEF";
  const __code uint8_t *uid = (const __code uint8_t *)ROM_CHIP_ID_LO;
  uint8_t i;
  pinMode(14, INPUT);
  P1_5 = 1;
  pinMode(15, OUTPUT);
  // USB string 3 and the uid reply use the same factory bytes, in ROM order.
  SerialDescriptor[0] = 0x0312;
  for (i=0; i<4; ++i) {
    SerialDescriptor[1+2*i] = digits[uid[i] >> 4];
    SerialDescriptor[2+2*i] = digits[uid[i] & 15];
  }
  USBInit();
}

static void say(const char *s) {
  while (*s) USBSerial_write(*s++);
  USBSerial_write('\n');
  USBSerial_flush();
}

static void command(void) {
  uint8_t i;
  line[used] = 0;
  if (invalid) say("ERR command");
  else if (!strcmp(line,"id")) say("DEVICE tscircuit " CONTACT_NAME " 1.0.0");
  else if (!strcmp(line,"uid")) {
    USBSerial_write('U'); USBSerial_write('I'); USBSerial_write('D'); USBSerial_write(' ');
    for (i=1; i<=8; ++i) USBSerial_write((char)SerialDescriptor[i]);
    say("");
  } else if (!strcmp(line,"status")) reported = 0;
  else if (!strcmp(line,"led auto")) { contact.mode = FOLLOW; say("OK led=auto"); }
  else if (!strcmp(line,"led on")) { contact.mode = ON; say("OK led=on"); }
  else if (!strcmp(line,"led off")) { contact.mode = OFF; say("OK led=off"); }
  else if (used) say("ERR command");
  used = invalid = 0;
}

void loop(void) {
  uint32_t now = millis();
  uint8_t b;
  if (contactReset || UsbConfig != 1 || !(controlLineState & 1) || (USB_MIS_ST & bUMS_SUSPEND)) {
    connected = used = invalid = reported = 0;
    contact.mode = FOLLOW;
    contactReset = 0;
  } else connected = 1;
  sampleContact(&contact, P1_4 ? 1 : 0, now);
  P1_5 = !ledActive(&contact);
  // Never block the LED waiting for a host to read an IN endpoint.
  // Each response fits in one short packet. Consume one byte per iteration.
  if (!connected || UpPoint2BusyFlag) return;
  if (USBSerial_available()) {
    b = USBSerial_read();
    if (b == '\r' || b == '\n') command();
    else if (b < 32 || b > 126 || used >= sizeof(line)-1) invalid = 1;
    else line[used++] = b;
  } else if (!reported || reported != contact.active+1 || (uint32_t)(now-lastReport) >= 250) {
    reported = contact.active+1;
    lastReport = now;
    if (contact.active) say("STATE 1"); else say("STATE 0");
  }
}
