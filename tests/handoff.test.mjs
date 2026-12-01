import test from 'node:test';
import assert from 'node:assert/strict';
import { senderFile } from '../src/mosaic.js';
import { encodeHand, decodeHand } from '../src/handoff.js';

const fov = { width: 0.74, height: 0.56 };
const file = senderFile([
  {
    name: 'Soul Nebula',
    target: { name: 'Soul Nebula', centre: { ra: 42.85, dec: 60.42 }, pa: 0, cols: 3, rows: 2, overlap: 0.15, order: 'rows', fov },
    exposures: [{ type: 'Light', exp: 300, gain: 139, repeat: 30, bin: 1, filter: 'Ha' }, { type: 'Light', exp: 300, gain: '', repeat: 20, bin: 1, filter: 'SII' }],
    angle: 90,
  },
  {
    name: 'M31',
    target: { name: 'M31', centre: { ra: 10.68, dec: 41.27 }, pa: 0, cols: 1, rows: 1, overlap: 0.15, order: 'rows', fov },
    exposures: [{ type: 'Light', exp: 120, gain: 100, repeat: 40, bin: 2 }],
  },
], { rig: { name: 'RC6' } });

test('a send file survives the trip through a copy-page link', async () => {
  const code = await encodeHand(file);
  assert.match(code, /^[zj][A-Za-z0-9_-]+$/);
  const back = await decodeHand(code);
  assert.equal(back.rig, 'RC6');
  assert.equal(back.plans.length, 2);
  const [soul, m31] = back.plans;
  assert.equal(soul.name, 'Soul Nebula');
  assert.equal(soul.panels, 6);
  assert.equal(soul.text, file.plans[0].importText);
  assert.equal(soul.angle, 90);
  assert.deepEqual(soul.lines[0], { type: 'Light', exposure: 300, gain: 139, count: 30, bin: 1, filter: 'Ha' });
  assert.equal(soul.lines[1].gain, null);
  assert.equal(m31.panels, 1);
  assert.equal(m31.angle, null);
  assert.equal(m31.lines[0].filter, '');
});

test('compressed links stay short enough for a QR code', async () => {
  const code = await encodeHand(file);
  assert.equal(code[0], 'z');
  assert.ok(code.length < 700, `link part is ${code.length} characters`);
});

test('a damaged link is refused', async () => {
  await assert.rejects(decodeHand('xabc'));
  await assert.rejects(decodeHand('zAAAA'));
});
