import { deflateSync } from 'node:zlib';

const WIDTH = 1200;
const HEIGHT = 630;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(type: Buffer, data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < type.length; i += 1) c = CRC_TABLE[(c ^ type[i]) & 0xff] ^ (c >>> 8);
  for (let i = 0; i < data.length; i += 1) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, 'ascii');
  const out = Buffer.allocUnsafe(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  typeBuf.copy(out, 4);
  data.copy(out, 8);
  out.writeUInt32BE(crc32(typeBuf, data), 8 + data.length);
  return out;
}

function buildDefaultOgPng(): Buffer {
  const stride = 1 + WIDTH * 3;
  const raw = Buffer.alloc(HEIGHT * stride);
  const barX0 = 460;
  const barX1 = 740;

  for (let y = 0; y < HEIGHT; y += 1) {
    const row = y * stride;
    raw[row] = 1; // PNG Sub filter
    const t = y / (HEIGHT - 1);
    const glow = Math.max(0, 1 - Math.abs(y - 315) / 48);
    const gf = glow * glow * 0.16;
    const bgR = Math.round(11 + 8 * t + 48 * gf);
    const bgG = Math.round(17 + 10 * t + 113 * gf);
    const bgB = Math.round(32 + 14 * t + 214 * gf);
    raw[row + 1] = bgR;
    raw[row + 2] = bgG;
    raw[row + 3] = bgB;

    if (y >= 312 && y < 318) {
      const p0 = row + 1 + barX0 * 3;
      const p1 = row + 1 + barX1 * 3;
      raw[p0] = (59 - bgR) & 0xff;
      raw[p0 + 1] = (130 - bgG) & 0xff;
      raw[p0 + 2] = (246 - bgB) & 0xff;
      raw[p1] = (bgR - 59) & 0xff;
      raw[p1 + 1] = (bgG - 130) & 0xff;
      raw[p1 + 2] = (bgB - 246) & 0xff;
    }
  }

  const ihdr = Buffer.from([
    0, 0, (WIDTH >> 8) & 0xff, WIDTH & 0xff,
    0, 0, (HEIGHT >> 8) & 0xff, HEIGHT & 0xff,
    8, 2, 0, 0, 0,
  ]);
  return Buffer.concat([
    PNG_SIGNATURE,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', deflateSync(raw, { level: 6 })),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

let cachedOgPng: Buffer | null = null;

export function getDefaultOgPngBuffer(): Buffer {
  if (!cachedOgPng) cachedOgPng = buildDefaultOgPng();
  return cachedOgPng;
}
