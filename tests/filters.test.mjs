import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALIASES, matchFilter, mapFilters } from '../src/filters.js';

test('matches the planner filters to common wheel names', () => {
  const short = ['L', 'R', 'G', 'B', 'S', 'H', 'O', 'SA200'];
  assert.equal(matchFilter('Ha', short), 'H');
  assert.equal(matchFilter('OIII', short), 'O');
  assert.equal(matchFilter('SII', short), 'S');
  assert.equal(matchFilter('L', short), 'L');
  const long = ['Luminance', 'Red', 'Green', 'Blue', 'H-Alpha', 'O3', 'S2'];
  assert.equal(matchFilter('L', long), 'Luminance');
  assert.equal(matchFilter('Ha', long), 'H-Alpha');
  assert.equal(matchFilter('OIII', long), 'O3');
  assert.equal(matchFilter('SII', long), 'S2');
  assert.equal(matchFilter('Ha', ['Halpha', 'OIII']), 'Halpha');
  assert.equal(matchFilter('Ha', ['1: L', '5: Ha']), '5: Ha');
  assert.equal(matchFilter('ha', ['HA']), 'HA');
  // The ASIAIR allows four characters per slot name.
  const four = ['Lum', 'Red', 'Grn', 'Blu', 'SII', 'Ha', 'OIII', 'SA2'];
  for (const [f, w] of [['L', 'Lum'], ['R', 'Red'], ['G', 'Grn'], ['B', 'Blu'], ['SII', 'SII'], ['Ha', 'Ha'], ['OIII', 'OIII']]) assert.equal(matchFilter(f, four), w);
  assert.equal(matchFilter('SII', ['Sulf', 'Oxy']), 'Sulf');
  assert.equal(matchFilter('OIII', ['Sulf', 'Oxy']), 'Oxy');
});

test('leaves unclear or missing filters for the user', () => {
  assert.equal(matchFilter('Ha', ['L', 'R', 'G', 'B']), null);
  assert.equal(matchFilter('OIII', ['O', 'O3']), null);
  assert.equal(matchFilter('R', ['Red', 'Red']), null);
  assert.equal(matchFilter('L', ['L-Pro', 'UV/IR']), null);
  assert.equal(matchFilter('', ['L']), null);
  assert.equal(matchFilter('Ha', ['H', 'Ha']), 'Ha'); // the same name wins over an alias
});

test('mapFilters prefers a remembered choice the wheel still has', () => {
  const wheel = ['Lum', 'Ha 7nm', 'Ha 3nm', 'OIII'];
  assert.deepEqual(mapFilters(['Ha', 'OIII', 'Ha', ''], wheel), { map: { OIII: 'OIII' }, unresolved: ['Ha'] });
  assert.deepEqual(mapFilters(['Ha', 'OIII'], wheel, { Ha: 'Ha 3nm' }), { map: { Ha: 'Ha 3nm', OIII: 'OIII' }, unresolved: [] });
  assert.deepEqual(mapFilters(['Ha'], ['H'], { Ha: 'Ha 3nm' }).map, { Ha: 'H' }); // remembered filter gone: match again
});

test("the plugin's Add page uses the same aliases", () => {
  const page = readFileSync(new URL('../nina-plugin/src/web/add.js', import.meta.url), 'utf8');
  const m = /const ALIASES = (\{[\s\S]*?\});/.exec(page);
  assert.ok(m, 'add.js has an ALIASES table');
  assert.deepEqual(Function(`return (${m[1]})`)(), ALIASES);
});
