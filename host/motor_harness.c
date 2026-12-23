// Exercise the production sketch with a simulated PD source, GPIO and clock.
#include <assert.h>
#include <stdint.h>
#include <string.h>
#define USBInit() ((void)0)
#define pinMode(p, m) ((void)0)
#define USBSerial_available() 0
#define USBSerial_read() 0
#define USBSerial_write(v) ((void)0)
#define USBSerial_flush() ((void)0)
#define bPWM1_OUT_EN 1
#define bUMS_SUSPEND 2
#define bWAK_BY_USB 1
#define PD 1
#define MASK_UEP_R_RES 1
#define MASK_UEP_T_RES 2
#define UEP_R_RES_ACK 0
#define UEP_T_RES_NAK 2
static uint8_t UsbConfig = 1, USB_MIS_ST, USBByteCountEP2, UpPoint2BusyFlag;
static uint8_t P1_0, P1_1, P1_5, P3_0 = 1, P3_1, P3_2, P3_5, SDA, SCL;
static uint8_t PWM_CTRL, PWM_DATA1, UEP2_T_LEN, UEP2_CTRL, EA, SAFE_MOD, WAKE_CTRL, PCON;
static uint8_t regs[10], adc;
static uint32_t ticks;
static uint32_t millis(void) { return ticks; }
static void delay(uint16_t ms) { ticks += ms; }
static uint8_t analogRead(uint8_t pin) { assert(pin == 14); return adc; }
static uint8_t readPD(uint8_t reg) { return regs[reg]; }
static uint8_t writePD(uint8_t reg, uint8_t value) { regs[reg] = value; return 1; }
#include "motor.ino"

static uint8_t run(uint8_t volts) {
    uint8_t p[] = {volts, 1, 128, 20, 0};
    memcpy(payload, p, sizeof p);
    opcode = 0x52; length = sizeof p;
    return command();
}

int main(void) {
    const uint8_t volts[] = {5, 9, 12, 15, 20};
    const uint8_t codes[] = {1, 2, 3, 4, 6};
    const uint8_t selectors[] = {0x10, 0x20, 0x30, 0x80, 0xa0};
    setup();
    assert(!WAKE && !PWM_CTRL && run(5) == 4);
    assert(prepare(18) == 4);
    assert(prepare(5) == 5 && !POWER_LED);
    for (int i = 0; i < 5; ++i) {
        uint8_t v = volts[i], c = codes[i];
        adc = (v * 100 + 6) / 13;
        regs[1] = 0x48;
        regs[0] = (c << 4) | 3;
        regs[c + 1] = 0x83;
        ticks = UINT32_MAX - 50;
        assert(!prepare(v) && regs[8] == selectors[i] && regs[9] == 1);
        assert(!WAKE && run(18) == 4);
        assert(!run(v) && WAKE && PWM_CTRL && PHASE && PWM_DATA1 == 128);
        assert(prepare(v) == 4 && run(v) == 4);
        UpPoint2BusyFlag = 1;
        ticks += 19; loop(); assert(WAKE);
        ticks++; loop(); assert(!WAKE && !PWM_CTRL && !target);
        UpPoint2BusyFlag = 0;
    }
    regs[7] = 0x82; assert(prepare(20) == 6 && !PDO_LED);
    regs[7] = 0xff; assert(prepare(20) == 6);
    regs[7] = 0x83; regs[0] = 0x13; assert(prepare(20) == 6 && !WAKE);
    regs[0] = 0x63; regs[1] = 8; assert(prepare(20) == 6);
    regs[1] = 0x48; adc = 39; assert(prepare(20) == 6);
    adc = 153; assert(!prepare(20));
    ticks += 1500; assert(run(20) == 4 && !WAKE);
    assert(!prepare(20) && !run(20));
    FAULT_N = 0; loop(); assert(!DRIVER_LED && !WAKE);
    FAULT_N = 1; loop(); assert(!WAKE);
    assert(!prepare(20) && !run(20));
    regs[0] = 0xff; ticks += 6; loop(); assert(!WAKE && !PDO_LED);
    regs[0] = 0x63; assert(!prepare(20) && !run(20));
    relayUsbStop(); assert(!WAKE && !PWM_CTRL); loop(); assert(!target);
    assert(!prepare(20) && !run(20));
    USB_MIS_ST = bUMS_SUSPEND; loop(); assert(!WAKE && !target);
    USB_MIS_ST = 0; loop(); assert(!WAKE);
    assert(!prepare(20) && !run(20));
    opcode = 0x50; length = 0; assert(!command() && !WAKE);
}
