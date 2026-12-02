import test from 'node:test';
import assert from 'node:assert/strict';
import { solveHints, namesFromFile, headerPlace, rigsNamed, joinSearches } from '../src/solvehints.js';
import { rigScale, cameraFov } from '../src/mosaic.js';

test('names from a file name, kit and exposures left out', () => {
  assert.deepEqual(namesFromFile('NGC 7000 - IC 5070 - SH 2-119- North Americanm Nebula Mosaic - SQA55 2600mc.png').slice(0, 2), ['NGC 7000', 'IC 5070']);
  assert.deepEqual(namesFromFile('NGC 6960 - Veil Nebula SQA55 2600mc.png'), ['NGC 6960', 'Veil Nebula SQA55 2600mc']);
  assert.equal(namesFromFile('NGC 6888 - 2-2_174x300sec_52200s_2026-07-13_0931_og.jpg')[0], 'NGC 6888');
  assert.equal(namesFromFile('Sh 2-101 - Tulip Nebula - 102ed - 533mm pro.jpg')[0], 'Sh 2-101');
  assert.deepEqual(namesFromFile('Image08.jpg'), []);
  // Words after the name (panels, mosaic, filters, hours) are tried without too.
  assert.deepEqual(namesFromFile('Coal Sack 20 panel.jpg'), ['Coal Sack 20 panel', 'Coal Sack']);
  assert.deepEqual(namesFromFile('M31 Ha 100h.jpg'), ['M31 Ha 100h', 'M31']);
  assert.equal(namesFromFile('Eta Carina 19 panel mosaic HOO.jpg')[1], 'Eta Carina');
});

test('the mount position from a FITS header', () => {
  assert.deepEqual(headerPlace({ RA: 314.5, DEC: 44.2 }), { ra: 314.5, dec: 44.2 });
  assert.equal(headerPlace({ RA: '20 58 00', DEC: '+44 12' }), null);
  assert.equal(headerPlace({}), null);
});

test('searches: pixel scale and place first, then looser, then blind', () => {
  const tries = solveHints({ scales: [2.94, 1.01], fields: [{ width: 5.1, height: 3.4 }, { width: 1.0, height: 0.65 }], shrink: 3, place: { ra: 314.7, dec: 44.3 } });
  assert.equal(tries.length, 4);
  const [a, b, c, d] = tries;
  // Sent at a third of the size: 3× the arcsec per pixel, with room for drizzle or binning.
  assert.equal(a.scale_units, 'arcsecperpix');
  assert.ok(a.scale_lower < 1.01 * 3 && a.scale_upper > 2.94 * 3);
  assert.equal(a.center_ra, 314.7);
  assert.equal(a.radius, 10.2);
  assert.equal(b.scale_units, 'degwidth');
  assert.equal(b.radius, 20.4);
  assert.equal(c.center_ra, undefined);
  assert.equal(d, null);
});

test('searches without rigs or a place', () => {
  assert.deepEqual(solveHints({}), [null]);
  // A place alone still narrows the search.
  const [a, b] = solveHints({ place: { ra: 10, dec: 41 } });
  assert.deepEqual(a, { center_ra: 10, center_dec: 41, radius: 20 });
  assert.equal(b, null);
  // Rigs but the shrink unknown: the width hint, then blind.
  const t = solveHints({ scales: [2], fields: [{ width: 2, height: 1 }], shrink: null });
  assert.equal(t[0].scale_units, 'degwidth');
  assert.equal(t[1], null);
});

test('a rig’s scale, and a measured field wins', () => {
  const rig = { focalLength: 264, pixelSize: 3.76, sensorWidthPx: 6248, sensorHeightPx: 4176 };
  assert.ok(Math.abs(rigScale(rig) - 2.94) < 0.01);
  const w = cameraFov(rig).width;
  assert.ok(Math.abs(rigScale({ ...rig, fovWidth: w * 1.1, fovHeight: 3 }) - 2.94 * 1.1) < 0.01);
});

test('a rig named in the file name, and joined searches', () => {
  const names = ['102ED', 'SQA55', 'RC6', '60D + 17mm'];
  assert.deepEqual(rigsNamed('NGC 6960 - Veil Nebula SQA55 2600mc.png', names), [1]);
  assert.deepEqual(rigsNamed('M42 rc6 final.jpg', names), [2]);
  assert.deepEqual(rigsNamed('Image08.jpg', names), []);
  const a = { center_ra: 1, center_dec: 2, radius: 5 };
  assert.deepEqual(joinSearches([a, null], [a, { radius: 9 }, null]), [a, { radius: 9 }, null]);
});
