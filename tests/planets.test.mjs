import test from 'node:test';
import assert from 'node:assert/strict';
import { solarSystem, moonOnSky, litOutline, magText } from '../src/planets.js';

// JPL Horizons, geocentric astrometric (J2000) for 2026-12-02 00:00 UT:
// RA, Dec (degrees), magnitude, size (arcsec), fraction lit.
const HORIZONS = {
  Moon: [168.70890, 2.51417, null, 1879.0, 0.4213],
  Mercury: [231.11396, -17.16583, -0.68, 5.45, 0.8607],
  Venus: [206.76398, -9.35370, -4.87, 38.52, 0.2859],
  Mars: [154.77918, 12.97358, 0.41, 8.01, 0.8993],
  Jupiter: [148.96046, 13.45778, -2.20, 39.29, 0.9918],
  Saturn: [8.02040, 0.65129, 0.61, 18.65, 0.9979],
  Uranus: [61.02464, 20.61779, 5.60, 3.82, 1],
  Neptune: [1.71819, -0.77907, 7.73, 2.32, 1],
};

const sep = (ra1, dec1, ra2, dec2) => {
  const r = Math.PI / 180;
  return Math.acos(Math.min(1, Math.sin(dec1 * r) * Math.sin(dec2 * r) + Math.cos(dec1 * r) * Math.cos(dec2 * r) * Math.cos((ra1 - ra2) * r))) / r;
};

test('the Moon and planets agree with JPL Horizons', () => {
  const bodies = solarSystem(new Date('2026-12-02T00:00:00Z'));
  assert.equal(bodies.length, 8);
  for (const b of bodies) {
    const [ra, dec, mag, size, lit] = HORIZONS[b.name];
    const off = sep(b.ra, b.dec, ra, dec) * 60;
    assert.ok(off < (b.name === 'Moon' ? 10 : 5), `${b.name} is ${off.toFixed(1)}′ out`);
    assert.ok(Math.abs(b.lit - lit) < 0.02, `${b.name} lit ${b.lit}`);
    const across = b.name === 'Moon' ? b.radius * 7200 : b.size;
    assert.ok(Math.abs(across / size - 1) < 0.02, `${b.name} size ${across}`);
    // Saturn's rings add brightness the formula leaves out.
    if (mag != null) assert.ok(Math.abs(b.mag - mag) < (b.name === 'Saturn' ? 0.5 : 0.25), `${b.name} magnitude ${b.mag}`);
  }
});

test('the Moon seen from a site is moved by its parallax', () => {
  const date = new Date('2026-12-02T00:00:00Z');
  const geo = moonOnSky(date);
  const here = moonOnSky(date, { lat: 51.5, lon: 0.3 });
  const shift = sep(geo.ra, geo.dec, here.ra, here.dec);
  assert.ok(shift > 0.3 && shift < 1, `parallax ${shift}`);
  // Seen from the north, the Moon sits further south.
  assert.ok(here.dec < geo.dec);
});

test('the lit side faces the sun', () => {
  // On 2 Dec 2026 the Moon is waning, with the sun to its east: its lit side
  // points roughly east (position angle near 90°).
  const m = moonOnSky(new Date('2026-12-02T00:00:00Z'));
  assert.ok(m.litPa > 60 && m.litPa < 130, `lit side at ${m.litPa}`);
  const pts = litOutline(m);
  assert.ok(pts.length > 20);
  for (const [ra, dec] of pts) assert.ok(sep(ra, dec, m.ra, m.dec) <= m.radius * 1.01);
  assert.deepEqual(litOutline({ ...m, lit: 0 }), []);
});

test('magnitudes with a true minus sign', () => {
  assert.equal(magText(-2.21), 'Magnitude −2.2');
  assert.equal(magText(0.97), 'Magnitude 1.0');
});

test('moon keep-away: the whole distance at full Moon, half of it width days away', async () => {
  const { keepAway, moonAge, skyCircle } = await import('../src/planets.js');
  // Full Moon on 24 Nov 2026 (about 14:53 UT), new Moon on 9 Dec 2026.
  const full = new Date('2026-11-24T14:53:00Z');
  assert.ok(Math.abs(moonAge(full) - 14.77) < 0.3, `age ${moonAge(full)}`);
  assert.ok(Math.abs(keepAway(full, { distance: 120, width: 14 }) - 120) < 1);
  const later = new Date(full.getTime() + 7 * 86400000);
  // The Moon's speed varies, so its age from its position drifts from the calendar by up to a day.
  assert.ok(Math.abs(keepAway(later, { distance: 120, width: 7 }) - 60) < 9, `${keepAway(later, { distance: 120, width: 7 })}`);
  // Near new Moon with the usual settings it's still about half.
  const nearNew = keepAway(new Date('2026-12-09T00:00:00Z'), { distance: 120, width: 14 });
  assert.ok(nearNew > 50 && nearNew < 65, `${nearNew}`);
  assert.equal(keepAway(full, { distance: 0, width: 14 }), 0);
  // The circle's points are all the radius from its centre.
  for (const [ra, dec] of skyCircle(170, 60, 40, 24)) assert.ok(Math.abs(sep(ra, dec, 170, 60) - 40) < 1e-6);
});

test('the old Moon & planets layer becomes the four Moon and planets choices', async () => {
  const { upgradeLayers } = await import('../src/layers.js');
  assert.deepEqual(
    (({ moon, planets, moonglow, moonkeep }) => ({ moon, planets, moonglow, moonkeep }))(upgradeLayers({ planets: true })),
    { moon: true, planets: true, moonglow: true, moonkeep: true });
  const off = upgradeLayers({ planets: false });
  assert.equal(off.moon, false);
  assert.equal(off.moonkeep, false);
  // Choices made since are kept.
  assert.equal(upgradeLayers({ moon: true, planets: false, moonglow: false, moonkeep: true }).moonglow, false);
});
