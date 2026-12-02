// A tiny PNG writer for the art tools (contact sheets), so they need no image library.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Raster } from '../../src/art/raster';

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, c]);
}

/** write a raster as a PNG, scaled up by whole pixels, over a background colour */
export function writePng(path: string, r: Raster, scale = 1, bg: [number, number, number] = [200, 216, 200]): void {
  const w = r.w * scale;
  const h = r.h * scale;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  const src = r.bytes();
  for (let y = 0; y < h; y++) {
    const row = y * (w * 4 + 1);
    raw[row] = 0;
    const sy = Math.floor(y / scale);
    for (let x = 0; x < w; x++) {
      const i = (sy * r.w + Math.floor(x / scale)) * 4;
      const a = src[i + 3]! / 255;
      const o = row + 1 + x * 4;
      raw[o] = Math.round(src[i]! * a + bg[0] * (1 - a));
      raw[o + 1] = Math.round(src[i + 1]! * a + bg[1] * (1 - a));
      raw[o + 2] = Math.round(src[i + 2]! * a + bg[2] * (1 - a));
      raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
