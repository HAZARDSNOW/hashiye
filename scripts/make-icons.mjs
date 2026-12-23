// Generates the PWA icons in public/icons/ without any image dependency.
// Run with: node scripts/make-icons.mjs
// The drawing mirrors the app's own "note" icon on the terracotta accent colour.

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const BG = [197, 83, 44]; // --accent (light paper look)
const FG = [255, 250, 243]; // --on-accent

// The note glyph from engine/core.js icon "note", in a 24x24 box (strokes).
const SEGMENTS = [
  [6, 4, 15, 4], [15, 4, 19, 8], [19, 8, 19, 20], [19, 20, 6, 20], [6, 20, 6, 4],
  [14, 4, 14, 9], [14, 9, 19, 9],
  [9, 13, 15, 13], [9, 17, 13, 17],
];
const HALF_STROKE = 1.02;

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx, cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function insideRounded(sampleX, sampleY, size, radius) {
  const x = Math.min(sampleX, size - sampleX);
  const y = Math.min(sampleY, size - sampleY);
  if (x >= radius || y >= radius) return true;
  const dx = radius - x, dy = radius - y;
  return dx * dx + dy * dy <= radius * radius;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function encodePng(width, height, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  header[10] = 0; header[11] = 0; header[12] = 0;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function renderIcon(size, { radiusRatio = 0.22, glyphRatio = 0.62, fullBleed = false } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = (size * glyphRatio) / 24;
  const offset = (size - 24 * scale) / 2;
  const radius = fullBleed ? 0 : size * radiusRatio;
  const SS = 4;
  const per = 1 / (SS * SS);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let bgCov = 0;
      let fgCov = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS;
          const py = y + (sy + 0.5) / SS;
          if (!fullBleed && !insideRounded(px, py, size, radius)) continue;
          bgCov += per;
          const gx = (px - offset) / scale;
          const gy = (py - offset) / scale;
          let hit = false;
          for (const [x1, y1, x2, y2] of SEGMENTS) {
            if (distToSegment(gx, gy, x1, y1, x2, y2) <= HALF_STROKE) { hit = true; break; }
          }
          if (hit) fgCov += per;
        }
      }
      const index = (y * size + x) * 4;
      const alpha = Math.round(bgCov * 255);
      if (alpha === 0) continue;
      const mix = bgCov > 0 ? Math.min(1, fgCov / bgCov) : 0;
      rgba[index] = Math.round(BG[0] + (FG[0] - BG[0]) * mix);
      rgba[index + 1] = Math.round(BG[1] + (FG[1] - BG[1]) * mix);
      rgba[index + 2] = Math.round(BG[2] + (FG[2] - BG[2]) * mix);
      rgba[index + 3] = alpha;
    }
  }
  return encodePng(size, size, rgba);
}

const targets = [
  { file: "icon-192.png", size: 192, options: { radiusRatio: 0.22, glyphRatio: 0.62 } },
  { file: "icon-512.png", size: 512, options: { radiusRatio: 0.22, glyphRatio: 0.62 } },
  { file: "icon-maskable-512.png", size: 512, options: { fullBleed: true, glyphRatio: 0.5 } },
  { file: "apple-touch-icon.png", size: 180, options: { fullBleed: true, glyphRatio: 0.6 } },
];

const outDir = resolve(root, "public/icons");
mkdirSync(outDir, { recursive: true });
for (const target of targets) {
  const png = renderIcon(target.size, target.options);
  writeFileSync(resolve(outDir, target.file), png);
  console.log(`ساخته شد: public/icons/${target.file} (${target.size}×${target.size}, ${png.length} بایت)`);
}
