/**
 * Two PD resetters, the DC motor driver and four screen boards.
 * The programmer is a board of its own, wired to the other seven through the tabs.
 * Slate, Marquee and Ticker take screens with a plug-in cable. Baton is for testing: its screen is soldered on by hand.
 * Five panels give 10 resetters and 5 of each other board.
 * Four layers and 1.6 mm, so JLCPCB can use Economic assembly.
 */
/** The front edge of the motor driver steps back at its two USB sockets, so they stand 0.35 mm out like the ones of the screen boards. */
export const motorNotch = { x: 0, w: 27.2, depth: 0.8 }
/** The left edge of the panel steps back at the programmer socket. The board edge then sits 2.12 mm from the front legs. The socket drawing (TYPE-C-31-M-12) asks for 2.11 mm. */
export const programmerStep = { depth: 0.5, h: 14.4 }
export const panelSize = { width: 100, height: 100 }
export interface Module { name: string, tag: string, x: number, y: number, w: number, h: number, left: number[], right: number[], top?: number[], bottom?: number[], wired?: 'left' | 'right' | 'top' | 'bottom', flush?: boolean, notch?: { x: number, w: number, depth: number } }
// Tabs sit on the side edges, clear of USB sockets. Touching neighbours share them.
// `wired` is the side whose tabs carry copper from the programmer.
// `flush`: the left side is the edge of the panel, so its USB socket can be used. Narrow necks hold the two left corners.
export const modules: Module[] = [
  { name: 'resetter-v3', tag: 'A', x: -19.4, y: 26.9, w: 36, h: 30, left: [-11, 9], right: [-11, 9], top: [-10], wired: 'top' },
  { name: 'resetter-v3', tag: 'B', x: 19.4, y: 26.9, w: 36, h: 30, left: [-11, 9], right: [-11, 9], top: [-10], wired: 'top' },
  { name: 'motor', tag: 'C', x: -26.9, y: -5.9, w: 36, h: 30, left: [-8, 7.5], right: [-8, 7.5], wired: 'left', notch: motorNotch },
  { name: 'display-slate', tag: 'D', x: 2.2, y: -7.2, w: 16.6, h: 32.6, left: [-6.7, 8.8], right: [-8, 9.6], bottom: [-6.6, 6.6], wired: 'bottom' },
  { name: 'display-marquee', tag: 'E', x: 29.1, y: 0.7, w: 31.6, h: 16.8, left: [1.7], right: [-5.8, 1.7], wired: 'right' },
  { name: 'display-ticker', tag: 'F', x: 25, y: -19.2, w: 23.4, h: 17.4, left: [4], right: [-3, 4.5], wired: 'right' },
  { name: 'display-baton-side', tag: 'G', x: 24.6, y: -36.2, w: 22.6, h: 11, left: [0], right: [], bottom: [-7, 7], wired: 'left' },
  { name: 'programmer', tag: 'P', x: -29.5, y: -32.9, w: 41, h: 18.4, left: [], right: [-6, -0.6, 4.8], bottom: [6], wired: 'right', flush: true },
]
