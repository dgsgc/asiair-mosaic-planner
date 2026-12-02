import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { readFits, readXisf, wcsFromHeader, pixelToSky, wcsFootprint, stretchToRgba, channelMap } from '../src/fits.js';

// A FITS file built here: 16-bit pixels whose value is 100·x + y (1-based), so we can
// check which pixel ends up where.
function fitsFile(cards, w, h, { bitpix = 16, c = 1, empty = false } = {}) {
  const card = (k, v) => `${k.padEnd(8)}= ${typeof v === 'string' ? `'${v}'`.padEnd(20) : String(v).padStart(20)}`.padEnd(80);
  const head = (list) => {
    let s = list.map(([k, v]) => card(k, v)).join('') + 'END'.padEnd(80);
    while (s.length % 2880) s += ' ';
    return Buffer.from(s, 'latin1');
  };
  const dims = c > 1 ? [['NAXIS', 3], ['NAXIS1', w], ['NAXIS2', h], ['NAXIS3', c]] : [['NAXIS', 2], ['NAXIS1', w], ['NAXIS2', h]];
  const size = Math.abs(bitpix) / 8;
  const data = Buffer.alloc(Math.ceil((w * h * c * size) / 2880) * 2880);
  let o = 0;
  for (let ch = 0; ch < c; ch++) for (let y = 1; y <= h; y++) for (let x = 1; x <= w; x++) {
    const v = 100 * x + y + 10000 * ch;
    if (bitpix === 16) data.writeInt16BE(v - 32768, o); else data.writeFloatBE(v, o);
    o += size;
  }
  const extra = bitpix === 16 ? [['BZERO', 32768], ['BSCALE', 1]] : [];
  if (empty) {
    return Buffer.concat([head([['SIMPLE', 'T'], ['BITPIX', 8], ['NAXIS', 0], ['EXTEND', 'T']]),
      head([['XTENSION', 'IMAGE'], ['BITPIX', bitpix], ...dims, ['PCOUNT', 0], ['GCOUNT', 1], ...extra, ...cards]), data]);
  }
  return Buffer.concat([head([['SIMPLE', 'T'], ['BITPIX', bitpix], ...dims, ...extra, ...cards]), data]);
}
const buf = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);

const solved = [['CTYPE1', 'RA---TAN'], ['CTYPE2', 'DEC--TAN'], ['CRVAL1', 83.82], ['CRVAL2', -5.39], ['CRPIX1', 400], ['CRPIX2', 300],
  ['CD1_1', -0.0010825592354035], ['CD1_2', -0.00062501586597391], ['CD2_1', -0.00062501586597391], ['CD2_2', 0.0010825592354035]];

test('reads FITS pixels in the file’s order, with BZERO', async () => {
  const img = await readFits(buf(fitsFile([], 6, 4)));
  assert.equal(img.width, 6);
  assert.equal(img.height, 4);
  assert.equal(img.channels.length, 1);
  assert.equal(img.channels[0][0], 101); // x 1, y 1
  assert.equal(img.channels[0][5 + 2 * 6], 603); // x 6, y 3
});

test('shrinks a big picture by averaging blocks', async () => {
  const img = await readFits(buf(fitsFile([], 10, 8)), 4);
  assert.equal(img.scale, 3);
  assert.equal(img.width, 3);
  assert.equal(img.height, 2);
  // Pixels x 1–3, y 1–3: mean x 2, mean y 2.
  assert.equal(img.channels[0][0], 202);
});

test('colour FITS, float pixels, and a picture in an extension', async () => {
  const rgb = await readFits(buf(fitsFile([], 4, 3, { c: 3, bitpix: -32 })));
  assert.equal(rgb.channels.length, 3);
  assert.equal(rgb.channels[2][0], 20101);
  const ext = await readFits(buf(fitsFile(solved, 4, 3, { empty: true })));
  assert.equal(ext.channels[0][1], 201);
  assert.equal(ext.header.CRVAL1, 83.82);
});

test('the plate solution from CD, PC or CROTA', () => {
  const w = wcsFromHeader(Object.fromEntries(solved));
  assert.equal(w.CRPIX1, 400);
  assert.ok(Math.abs(w.CD2_2 - 0.0010825592354035) < 1e-15);
  // The same solution written as PC with CDELT (as hips2fits writes it).
  const pc = wcsFromHeader({ CTYPE1: 'RA---TAN', CTYPE2: 'DEC--TAN', CRVAL1: 83.82, CRVAL2: -5.39, CRPIX1: 400, CRPIX2: 300,
    CDELT1: 1, CDELT2: 1, PC1_1: -0.0010825592354035, PC1_2: -0.00062501586597391, PC2_1: -0.00062501586597391, PC2_2: 0.0010825592354035 });
  for (const k of ['CD1_1', 'CD1_2', 'CD2_1', 'CD2_2']) assert.ok(Math.abs(pc[k] - w[k]) < 1e-15, k);
  // CDELT with CROTA2 = 0: no turn.
  const rot = wcsFromHeader({ CRVAL1: 10, CRVAL2: 41, CRPIX1: 1, CRPIX2: 1, CDELT1: -0.001, CDELT2: 0.001, CROTA2: 0 });
  assert.deepEqual([rot.CD1_1, rot.CD1_2, rot.CD2_1, rot.CD2_2].map((v) => v + 0), [-0.001, 0, 0, 0.001]);
  // TAN-SIP is drawn as plain TAN.
  assert.ok(wcsFromHeader({ ...Object.fromEntries(solved), CTYPE1: 'RA---TAN-SIP', CTYPE2: 'DEC--TAN-SIP' }));
  // No solution: the mount's RA/Dec alone isn't enough.
  assert.equal(wcsFromHeader({ RA: 83.8, DEC: -5.4, OBJCTRA: '05 35 17' }), null);
  assert.equal(wcsFromHeader({ CTYPE1: 'GLON-TAN', CTYPE2: 'GLAT-TAN', CRVAL1: 1, CRVAL2: 1, CRPIX1: 1, CRPIX2: 1, CD1_1: 1, CD2_2: 1 }), null);
});

test('a shrunk picture keeps the same sky', () => {
  const h = Object.fromEntries(solved);
  const full = wcsFromHeader(h);
  const half = wcsFromHeader(h, 2);
  // Full-size pixel centre 401.5 is the shrunk picture's pixel 201.
  const a = pixelToSky(full, 401.5, 301.5);
  const b = pixelToSky(half, 201, 151);
  assert.ok(Math.abs(a.ra - b.ra) < 1e-9 && Math.abs(a.dec - b.dec) < 1e-9);
  const c = pixelToSky(full, 400, 300);
  assert.ok(Math.abs(c.ra - 83.82) < 1e-9 && Math.abs(c.dec + 5.39) < 1e-9);
  const f = wcsFootprint(full, 800, 600);
  assert.ok(Math.abs(f.width - 1) < 1e-4 && Math.abs(f.height - 0.75) < 1e-4);
  assert.ok(Math.abs(f.ra - 83.82) < 0.01 && Math.abs(f.dec + 5.39) < 0.01);
});

test('XISF, plain and zlib with byte shuffling', async () => {
  const w = 5;
  const h = 3;
  const px = new Float32Array(w * h).map((_, i) => 100 * ((i % w) + 1) + Math.floor(i / w) + 1);
  const raw = Buffer.from(px.buffer);
  const make = (data, comp) => {
    const kw = solved.map(([k, v]) => `<FITSKeyword name="${k}" value="${typeof v === 'string' ? `'${v}'` : v}" comment=""/>`).join('');
    let xml;
    let len = 0;
    // The attachment's position depends on the header's length: settle it in two passes.
    for (let pass = 0; pass < 4; pass++) {
      xml = `<?xml version="1.0" encoding="UTF-8"?><xisf version="1.0"><Image geometry="${w}:${h}:1" sampleFormat="Float32" colorSpace="Gray" location="attachment:${16 + len}:${data.length}"${comp ? ` compression="${comp}"` : ''}>${kw}</Image></xisf>`;
      len = Buffer.byteLength(xml);
    }
    const head = Buffer.alloc(16);
    head.write('XISF0100', 0, 'latin1');
    head.writeUInt32LE(len, 8);
    return Buffer.concat([head, Buffer.from(xml), data]);
  };
  const plain = await readXisf(buf(make(raw)));
  assert.equal(plain.channels[0][0], 101);
  assert.equal(plain.channels[0][4 + 2 * w], 503);
  assert.equal(wcsFromHeader(plain.header).CRVAL2, -5.39);
  // Shuffled: byte 0 of every sample, then byte 1, and so on.
  const n = w * h;
  const sh = Buffer.alloc(raw.length);
  for (let b = 0; b < 4; b++) for (let i = 0; i < n; i++) sh[b * n + i] = raw[i * 4 + b];
  const z = await readXisf(buf(make(deflateSync(sh), `zlib+sh:${raw.length}:4`)));
  assert.deepEqual([...z.channels[0]], [...plain.channels[0]]);
  await assert.rejects(readXisf(buf(make(raw, `lz4:${raw.length}`))), /lz4/);
});

test('stretching: data row 1 at the bottom, a dark background, missing pixels see-through', () => {
  // A dim, noisy background with one bright star.
  const w = 64;
  const h = 64;
  const d = new Float32Array(w * h);
  let seed = 1;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < d.length; i++) d[i] = 1000 + 20 * rnd();
  d[10 * w + 5] = 60000;
  d[0] = NaN;
  const rgba = stretchToRgba({ width: w, height: h, channels: [d] });
  const at = (x, y) => rgba[((h - y) * w + (x - 1)) * 4]; // FITS-style x, y (1-based, y up)
  assert.equal(at(6, 11), 255);
  const bg = [];
  for (let i = 1; i < w * h; i++) if (i !== 10 * w + 5) bg.push(rgba[((h - 1 - Math.floor(i / w)) * w + (i % w)) * 4]);
  bg.sort((a, b) => a - b);
  const med = bg[bg.length >> 1];
  assert.ok(med > 40 && med < 90, `background ${med}`);
  assert.equal(rgba[(h - 1) * w * 4 + 3], 0); // NaN at data row 1, x 1: bottom left
  // A finished (already stretched) picture is left much as it is.
  const done = new Float32Array(1000).map((_, i) => i / 999);
  const map = channelMap(done);
  assert.ok(Math.abs(map(0.5) - 128) <= 2);
});

test('an astrometry.net solution for a JPEG: rows counted from the top, and a resized copy', async () => {
  const { wcsForPicture } = await import('../src/fits.js');
  // The owner's Crescent (NGC 6888), 2000×1357, solved blind by astrometry.net.
  const h = { CTYPE1: 'RA---TAN-SIP', CTYPE2: 'DEC--TAN-SIP', CRVAL1: 303.198843291, CRVAL2: 38.5108575549, CRPIX1: 624.599865437, CRPIX2: 981.559829712,
    CD1_1: 1.87234365753e-05, CD1_2: 0.000413046060014, CD2_1: -0.000413063939529, CD2_2: 1.91680950565e-05, IMAGEW: 2000, IMAGEH: 1357 };
  // WR 136, the central star, is at column 985, row 637 from the top (about RA 303.027, Dec 38.355).
  const near = (p) => Math.hypot((p.ra - 303.0271) * Math.cos(38.36 * Math.PI / 180), p.dec - 38.3551) * 3600;
  const full = wcsForPicture(h, 2000, 1357);
  assert.ok(near(pixelToSky(full, 985, 1357 + 1 - 637)) < 6); // rows counted from the bottom now
  // A copy at half size: the same star at half the position.
  const half = wcsForPicture(h, 1000, 678.5);
  assert.ok(near(pixelToSky(half, (985 - 0.5) / 2 + 0.5, 678.5 + 1 - ((637 - 0.5) / 2 + 0.5))) < 6);
});
