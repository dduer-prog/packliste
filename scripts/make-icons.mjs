// Erzeugt die App-Icons (Öse: Altrosa-Ring auf Sand) ohne Zusatzpakete. Aufruf: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [0xf3, 0xef, 0xe8], RING = [0x9a, 0x5f, 0x6a], HOLE = [0xfd, 0xfb, 0xf7];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}

function icon(size) {
  const cx = size / 2, cy = size / 2, r = size * 0.2, w = size * 0.075;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      // Kantenglättung über den Abstand zum Ring
      const ring = Math.max(0, Math.min(1, w / 2 + 0.5 - Math.abs(d - r)));
      const inside = Math.max(0, Math.min(1, r - w / 2 + 0.5 - d));
      const o = y * (size * 3 + 1) + 1 + x * 3;
      for (let i = 0; i < 3; i++) {
        const base = BG[i] * (1 - inside) + HOLE[i] * inside;
        raw[o + i] = Math.round(base * (1 - ring) + RING[i] * ring);
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  writeFileSync(new URL(`../public/icons/${name}.png`, import.meta.url), icon(size));
}
console.log('Icons geschrieben');
