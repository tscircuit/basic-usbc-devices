#ifndef CONTACT_LOGIC_H
#define CONTACT_LOGIC_H
#include <stdint.h>

#if CONTACT_KIND == 1
#define CONTACT_NAME "toggle"
#elif CONTACT_KIND == 2
#define CONTACT_NAME "button"
#elif CONTACT_KIND == 3
#define CONTACT_NAME "limit"
#else
#error Select a contact board using firmware/build-contacts.sh
#endif

enum { FOLLOW, OFF, ON };
typedef struct {
  uint32_t since;
  uint8_t candidate, active, mode;
} Contact;

static void sampleContact(Contact *c, uint8_t high, uint32_t now) {
  // NC limit opens when pressed. NO button and toggle close to ground.
  uint8_t active = CONTACT_KIND == 3 ? high : !high;
  if (active != c->candidate) {
    c->candidate = active;
    c->since = now;
  } else if ((uint32_t)(now - c->since) >= 20) c->active = active;
}

static uint8_t ledActive(const Contact *c) {
  return c->mode == FOLLOW ? c->active : c->mode == ON;
}
#endif
