import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePgc, pgcName, pgcQuery, parseSdss, sdssQuery } from '../src/layers.js';

// A trimmed answer from VizieR (VII/237) around NGC 4187.
const answer = [
  '#', '# VizieR Astronomical Server', '#',
  '_RAJ2000\t_DEJ2000\tPGC\tlogD25\tlogR25\tPA\tMType\tANames',
  'deg\tdeg\t \t[0.1arcmin]\t[---]\tdeg\t \t ',
  '----------\t----------\t-------\t-----\t-----\t----\t-----\t----------',
  '183.372083\t+50.741667\t  39004\t 1.20\t 0.18\t 148\tE    \tNGC4187               UGC7229               MCG9-20-117           CGCG269-42',
  '183.289583\t+50.760278\t  38982\t 0.75\t 0.40\t    \tE-SO \tMCG9-20-114           NPM1G+51.0198',
  '183.212500\t+50.614722\t2377854\t     \t     \t    \t     \t',
  '',
].join('\n');

test('PGC galaxies are read from a VizieR answer', () => {
  const g = parsePgc(answer);
  assert.equal(g.length, 3);
  assert.equal(g[0].name, 'NGC 4187');
  assert.equal(g[0].pgc, 39004);
  assert.ok(Math.abs(g[0].ra - 183.372083) < 1e-6 && Math.abs(g[0].dec - 50.741667) < 1e-6);
  const [major, minor, pa] = g[0].size;
  assert.ok(Math.abs(major - 1.585) < 0.01, `major ${major}`);   // 0.1 × 10^1.20 arcmin
  assert.ok(Math.abs(minor - major / 10 ** 0.18) < 1e-9);
  assert.equal(pa, 148);
  assert.equal(g[0].type, 'E');
  assert.equal(g[1].name, 'PGC 38982');
  assert.equal(g[1].size[2], null);                              // no angle: drawn as a circle
  assert.equal(g[2].size, null);                                 // no size: a mark only
});

test('the best-known name wins', () => {
  assert.equal(pgcName(1, 'UGC7229   MCG9-20-117'), 'UGC 7229');
  assert.equal(pgcName(2, 'IC3335   UGC7230'), 'IC 3335');
  assert.equal(pgcName(3, ''), 'PGC 3');
});

test('the query asks for the view’s circle', () => {
  const q = new URLSearchParams(pgcQuery(183.1946, 50.6397, 0.5));
  assert.equal(q.get('-source'), 'VII/237/pgc');
  assert.equal(q.get('-c'), '183.19460 +50.63970');
  assert.equal(q.get('-c.rd'), '0.500');
  assert.equal(new URLSearchParams(pgcQuery(10, -5.5, 1)).get('-c'), '10.00000 -5.50000');
});

const sdssAnswer = [
  '#', '_RAJ2000\t_DEJ2000\tSDSS16\trmag\tclass\tmode',
  'deg\tdeg\t \tmag\t \t ',
  '------------\t------------\t------------------------\t------\t-\t-',
  '206.57875748\t+23.37094004\tSDSS J134618.90+232215.3\t18.412\t3\t1',
  '206.30239791\t-1.44578805\tSDSS J134512.57-012644.8\t19.871\t3\t1',
  '206.30239791\t\tSDSS J134512.57+232644.8\t19.000\t3\t1',
  '',
].join('\n');

test('SDSS galaxies are read from a VizieR answer', () => {
  const g = parseSdss(sdssAnswer);
  assert.equal(g.length, 2);
  assert.deepEqual(g[0], { name: 'SDSS J134618.90+232215.3', ra: 206.57875748, dec: 23.37094004, mag: 18.412 });
  assert.equal(g[1].dec, -1.44578805);
});

test('the SDSS query asks for primary galaxies down to the limit', () => {
  const q = new URLSearchParams(sdssQuery(206.5, 23.1, 0.25, 19));
  assert.equal(q.get('-source'), 'V/154/sdss16');
  assert.equal(q.get('class'), '3');
  assert.equal(q.get('mode'), '1');
  assert.equal(q.get('rmag'), '14..19');
  assert.equal(q.get('-c.rd'), '0.250');
});
