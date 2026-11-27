// news-image-20261127 — a code-drawn newspaper front page summing up the
// world news of Friday 27 November 2026. Node 22, standard library only.
// The program draws every pixel itself (hand-built 5x7 bitmap font, small
// PNG encoder with node:zlib) and writes entry.png. Fully deterministic:
// no clock, no randomness, no network, no files read.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// ---------------------------------------------------------------- canvas
const W = 1024;
const H = 1024;

const PAPER: [number, number, number] = [248, 243, 231];
const INK: [number, number, number] = [22, 20, 18];
const RED: [number, number, number] = [185, 28, 28];
const GREY: [number, number, number] = [107, 101, 88];
const WHITE: [number, number, number] = [255, 255, 255];
const SOFTRED: [number, number, number] = [232, 214, 205];

type RGB = [number, number, number];

class Canvas {
  data = Buffer.alloc(W * H * 3);

  constructor() {
    this.fill(PAPER);
  }

  fill(c: RGB): void {
    for (let i = 0; i < W * H; i++) {
      this.data[i * 3] = c[0];
      this.data[i * 3 + 1] = c[1];
      this.data[i * 3 + 2] = c[2];
    }
  }

  pixel(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
  }

  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.pixel(xx, yy, c);
    }
  }

  frame(x: number, y: number, w: number, h: number, t: number, c: RGB): void {
    this.rect(x, y, w, t, c);
    this.rect(x, y + h - t, w, t, c);
    this.rect(x, y, t, h, c);
    this.rect(x + w - t, y, t, h, c);
  }

  hline(x: number, y: number, w: number, t: number, c: RGB): void {
    this.rect(x, y, w, t, c);
  }

  // Bresenham line, thickness 1 (callers stack lines for thicker strokes).
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.pixel(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) this.pixel(x, y, c);
      }
    }
  }

  ring(cx: number, cy: number, r: number, t: number, c: RGB): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++) {
        this.pixel(Math.round(cx + (r + k) * Math.cos(rad)), Math.round(cy + (r + k) * Math.sin(rad)), c);
      }
    }
  }
}

// ------------------------------------------------------- 5x7 bitmap font
// Each glyph is 7 rows of 5 bits. Uppercase letters, digits and punctuation.
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '+': ['00000', '00100', '00100', '01110', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '*': ['00000', '10101', '01110', '10101', '00000', '00000', '00000'],
};

const GLYPH_W = 5;
const GLYPH_H = 7;
const ADVANCE = 6; // glyph width + 1 column of tracking, in font units

function textWidth(text: string, scale: number): number {
  const t = text.toUpperCase();
  if (t.length === 0) return 0;
  return (t.length * ADVANCE - 1) * scale;
}

function drawText(cv: Canvas, text: string, x: number, y: number, scale: number, c: RGB): void {
  const t = text.toUpperCase();
  let cx = x;
  for (const ch of t) {
    const g = FONT[ch] ?? FONT['?'];
    for (let row = 0; row < GLYPH_H; row++) {
      for (let col = 0; col < GLYPH_W; col++) {
        if (g[row][col] === '1') {
          cv.rect(cx + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
    cx += ADVANCE * scale;
  }
}

function drawCentered(cv: Canvas, text: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(cv, text, cx - Math.floor(textWidth(text, scale) / 2), y, scale, c);
}

// ------------------------------------------------------------- PNG encoder
const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePNG(cv: Canvas): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    cv.data.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------ small icons
// Each icon is drawn in a 64x64 box at (x, y). Simple flat pictograms.

function iconGaza(cv: Canvas, x: number, y: number): void {
  // City skyline, one building cracked and leaning.
  cv.rect(x + 2, y + 30, 16, 30, INK);
  cv.rect(x + 22, y + 24, 16, 36, INK);
  cv.rect(x + 42, y + 34, 16, 26, INK);
  // Jagged, broken top on the middle building: stepped paper-coloured notches.
  cv.rect(x + 22, y + 18, 5, 6, PAPER);
  cv.rect(x + 32, y + 20, 6, 4, PAPER);
  // Windows in paper colour.
  for (const [wx, wy] of [[6, 36], [11, 36], [6, 46], [26, 26], [31, 26], [26, 38], [46, 40], [51, 40]] as const) {
    cv.rect(x + wx, y + wy, 3, 3, PAPER);
  }
  // Small red sun.
  cv.disc(x + 52, y + 10, 6, RED);
}

function iconStorm(cv: Canvas, x: number, y: number): void {
  // Storm cloud with rain and a lightning bolt.
  cv.disc(x + 18, y + 22, 11, INK);
  cv.disc(x + 32, y + 16, 13, INK);
  cv.disc(x + 44, y + 24, 10, INK);
  cv.rect(x + 10, y + 24, 44, 10, INK);
  // Rain.
  for (const rx of [14, 26, 38, 50]) {
    cv.line(x + rx, y + 42, x + rx - 3, y + 52, RED);
    cv.line(x + rx, y + 42, x + rx - 3, y + 52, RED);
  }
}

function iconMigration(cv: Canvas, x: number, y: number): void {
  // Falling bars with a big red down arrow.
  const heights = [34, 26, 18, 10];
  for (let i = 0; i < 4; i++) {
    cv.rect(x + 4 + i * 11, y + 56 - heights[i], 7, heights[i], INK);
  }
  // Down arrow shaft + head, in red, above the bars.
  cv.rect(x + 40, y + 2, 8, 26, RED);
  cv.rect(x + 32, y + 22, 24, 6, RED);
  cv.rect(x + 36, y + 28, 16, 6, RED);
  cv.rect(x + 40, y + 34, 8, 6, RED);
}

function iconChess(cv: Canvas, x: number, y: number): void {
  // 8x8 board, 7 px a square, with one red square marking the draw.
  const s = 7;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 0) cv.rect(x + c * s, y + r * s, s, s, INK);
    }
  }
  cv.frame(x, y, 56, 56, 2, INK);
  cv.rect(x + 3 * s, y + 3 * s, s, s, RED);
  cv.rect(x + 4 * s, y + 4 * s, s, s, RED);
}

function drawGlobe(cv: Canvas, cx: number, cy: number, r: number): void {
  cv.ring(cx, cy, r, 3, INK);
  // Meridian and equator.
  cv.line(cx, cy - r, cx, cy + r, INK);
  cv.line(cx - r, cy, cx + r, cy, INK);
  // Two latitude chords.
  const dy = Math.floor(r * 0.55);
  const dx = Math.floor(Math.sqrt(r * r - dy * dy));
  cv.line(cx - dx, cy - dy, cx + dx, cy - dy, INK);
  cv.line(cx - dx, cy + dy, cx + dx, cy + dy, INK);
}

// -------------------------------------------------------------- the page
function drawCard(
  cv: Canvas,
  x: number,
  y: number,
  w: number,
  h: number,
  kicker: string,
  headline: string[],
  sub: string[],
  icon: (cv: Canvas, x: number, y: number) => void,
): void {
  cv.frame(x, y, w, h, 2, INK);
  cv.rect(x + 2, y + 2, w - 4, 4, RED); // thin red top rule
  drawText(cv, kicker, x + 18, y + 20, 2, RED);
  icon(cv, x + w - 82, y + 14);
  let hy = y + 56;
  for (const line of headline) {
    drawText(cv, line, x + 18, hy, 3, INK);
    hy += 30;
  }
  let sy = y + 56 + headline.length * 30 + 12;
  for (const line of sub) {
    drawText(cv, line, x + 18, sy, 2, INK);
    sy += 22;
  }
}

function buildPage(): Canvas {
  const cv = new Canvas();

  // Outer frame.
  cv.frame(14, 14, W - 28, H - 28, 5, INK);

  // ---- Masthead ----
  drawGlobe(cv, 150, 74, 24);
  drawGlobe(cv, 874, 74, 24);
  drawCentered(cv, 'THE WORLD TODAY', W / 2, 40, 7, INK);
  cv.hline(64, 108, W - 128, 3, INK);
  drawCentered(cv, 'FRIDAY 27 NOVEMBER 2026', W / 2, 122, 5, RED);
  cv.hline(64, 168, W - 128, 3, INK);
  cv.hline(64, 175, W - 128, 2, INK);

  // ---- Lead story ----
  const leadY = 192;
  cv.rect(32, leadY, 960, 38, RED);
  drawText(cv, 'LEAD STORY: KUWAIT', 52, leadY + 9, 2, WHITE);
  drawText(cv, 'TOP STORY OF THE DAY', 700, leadY + 9, 2, WHITE);
  drawCentered(cv, 'DRONES KILL TWO', W / 2, 250, 5, INK);
  drawCentered(cv, 'IN KUWAIT', W / 2, 310, 5, INK);
  drawCentered(cv, 'ITALIAN TECHNICIANS DEAD AT AIR-DEFENCE SITE', W / 2, 372, 2, INK);
  drawCentered(cv, 'ITALY AND KUWAIT BLAME IRAN - IRAN DENIES ROLE', W / 2, 396, 2, INK);
  cv.hline(32, 428, 960, 3, INK);

  // ---- Section label ----
  drawCentered(cv, 'MORE FROM AROUND THE WORLD', W / 2, 444, 2, GREY);

  // ---- 2x2 grid of story cards ----
  const cw = 464;
  const ch = 220;
  const gx = [32, 528];
  const gy = [472, 700];

  drawCard(cv, gx[0], gy[0], cw, ch, 'GAZA', ['GAZA: 10 KILLED AS', 'HAMAS WEIGHS REPLY'], [
    'ISRAEL KILLED 10 PEOPLE IN GAZA;',
    'HAMAS WEIGHS ITS RESPONSE.',
  ], iconGaza);

  drawCard(cv, gx[1], gy[0], cw, ch, 'UNITED STATES', ["STORM GROUNDS", "MACY'S PARADE"], [
    'FIRST POSTPONEMENT IN 100 YEARS;',
    '900,000 HOMES WITHOUT POWER;',
    'HUNDREDS OF FLIGHTS CANCELLED.',
  ], iconStorm);

  drawCard(cv, gx[0], gy[1], cw, ch, 'UNITED KINGDOM', ['UK MIGRATION LOWEST', 'SINCE 1997'], [
    'NET MIGRATION AT ITS LOWEST',
    'SINCE 1997, EXCLUDING THE',
    'PANDEMIC YEARS.',
  ], iconMigration);

  drawCard(cv, gx[1], gy[1], cw, ch, 'SPORT: CHESS', ['CHESS: GUKESH HOLDS', 'SINDAROV IN GAME 3'], [
    'MARATHON DRAW IN GAME 3;',
    'NOTHING SEPARATES THEM AFTER',
    'THREE GAMES.',
  ], iconChess);

  // ---- Ticker strip ----
  const ty = 936;
  cv.rect(32, ty, 960, 52, INK);
  drawCentered(cv, 'ALSO: TANKER CAPSIZES OFF IBIZA, ONE DEAD - DEPARDIEU TO STAND TRIAL', W / 2, ty + 7, 2, WHITE);
  drawCentered(cv, 'BLACK FRIDAY OPENS - TRUMP URGES PUTIN TO PULL BACK', W / 2, ty + 29, 2, WHITE);

  return cv;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG(buildPage());
  writeFileSync(join(outDir, 'entry.png'), png);
}

main();
