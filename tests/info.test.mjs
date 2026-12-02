import test from 'node:test';
import assert from 'node:assert/strict';
import {
  typeText, galaxyType, sizeText, lightYears, distanceText, lookbackGyr, newestDistance, otherNames, tidyId, wikiTitles, infoLinks,
} from '../src/info.js';

test('types come from the planner’s lists before SIMBAD', () => {
  assert.equal(typeText({ code: 's', morph: 'SA(s)b LINER' }, { otype: 'AGN' }), 'Spiral galaxy (SA(s)b)');
  assert.equal(typeText({ code: 'en' }, { otype: 'Cl*' }), 'Emission nebula');
  assert.equal(typeText({ layer: 'pgc', morph: 'E' }), 'Elliptical galaxy');
  assert.equal(typeText({ layer: 'pgc', morph: 'Sc' }), 'Spiral galaxy (Sc)');
  assert.equal(typeText({ layer: 'sh2' }), 'Emission nebula (HII region)');
  assert.equal(typeText({ layer: 'sdss' }), 'Galaxy');
  assert.equal(typeText({}, { otype: 'Bla', morph: '-1' }), 'Galaxy');
  assert.equal(typeText({}, { otype: 'PN' }), 'Planetary nebula');
  assert.equal(typeText({}, { otype: 'xyz' }), null);
  assert.equal(typeText({}), null);
});

test('Hubble types in words', () => {
  assert.equal(galaxyType('E3'), 'Elliptical galaxy');
  assert.equal(galaxyType('S0-a'), 'Lenticular galaxy');
  assert.equal(galaxyType('SB(r)c'), 'Spiral galaxy');
  assert.equal(galaxyType('Sbc'), 'Spiral galaxy');
  assert.equal(galaxyType('IBm'), 'Irregular galaxy');
  assert.equal(galaxyType(''), null);
});

test('sizes in degrees or arcminutes', () => {
  assert.equal(sizeText(199.5, 70.8), '3.3° × 1.2°');
  assert.equal(sizeText(1.66, 1.16), '1.7′ × 1.2′');
  assert.equal(sizeText(120, 120), '2°');
  assert.equal(sizeText(25, 12), '25′ × 12′');
  assert.equal(sizeText(0), null);
});

test('distances in words', () => {
  assert.equal(lightYears(2640), 'About 2,600 light years');
  assert.equal(lightYears(2.54e6), 'About 2.5 million light years');
  assert.equal(lightYears(4.37e8), 'About 440 million light years');
  assert.equal(distanceText({ z: 0.03076 }), 'About 430 million light years');
  assert.equal(distanceText({ z: 0.2039, photometric: true }), 'Light left it about 2.5 billion years ago (estimated from its colours)');
  assert.equal(distanceText({ z: -0.001 }), null);
  assert.ok(Math.abs(lookbackGyr(1) - 7.7) < 0.1, `lookback ${lookbackGyr(1)}`);
});

test('the newest distance measurement wins', () => {
  const ly = newestDistance([[580, 'pc  ', '1993BaltA...2..171S'], [809, 'pc  ', '2020A&A...633A..51Z']]);
  assert.ok(Math.abs(ly - 809 * 3.26156) < 1);
  assert.ok(Math.abs(newestDistance([[0.78, 'Mpc', '2012X'], [779, 'kpc ', '2012Y']]) - 779.5e3 * 3.26156) < 1e3);
  assert.equal(newestDistance([]), null);
});

test('other names: best known first, none repeated, none from coordinates', () => {
  const ids = ['M  31', 'NAME Andromeda', 'NGC   224', 'UGC   454', '2MASX J00424433+4116074'];
  assert.deepEqual(otherNames(ids, ['Andromeda Galaxy', 'M 31']), ['NGC 224', 'UGC 454']);
  assert.deepEqual(otherNames(['LBN 085.75-01.48', 'LBN   373', 'NGC  7000'], ['North America Nebula', 'NGC 7000']), ['LBN 373']);
  assert.equal(tidyId('Sh  2-155'), 'Sh2-155');
});

test('Wikipedia titles to try', () => {
  assert.deepEqual(wikiTitles('Andromeda Galaxy', ['M 31', 'NGC 224']), ['Andromeda Galaxy', 'Messier 31', 'NGC 224']);
  assert.deepEqual(wikiTitles('NGC 4187', ['UGC 7229']), ['NGC 4187', 'UGC 7229']);
  assert.deepEqual(wikiTitles('Sh2-155'), ['Sh 2-155']);
  assert.deepEqual(wikiTitles('SDSS J134607.23+230829.9'), []);
});

test('links: Wikipedia when found, SIMBAD, SDSS, and NED for galaxies', () => {
  const links = infoLinks({ wiki: 'https://en.wikipedia.org/wiki/Andromeda_Galaxy', simbadId: 'M 31', galaxy: true, nedName: 'M 31', ra: 10.68, dec: 41.27 });
  assert.deepEqual(links.map((l) => l.label), ['Wikipedia', 'SIMBAD', 'NED']);
  assert.equal(links[2].href, 'https://ned.ipac.caltech.edu/cgi-bin/objsearch?objname=M+31&extend=no');
  assert.match(links[1].href, /^https:\/\/simbad\.cfa\.harvard\.edu\/simbad\/sim-id\?Ident=M%2031$/);
  const sdss = infoLinks({ galaxy: true, sdss: true, ra: 206.53013, dec: 23.14164 });
  assert.deepEqual(sdss.map((l) => l.label), ['Legacy viewer', 'NED']);
  assert.match(sdss[0].href, /^https:\/\/www\.legacysurvey\.org\/viewer\?ra=206\.53013&dec=23\.14164&layer=ls-dr10&zoom=16&mark=206\.53013,23\.14164$/);
  assert.match(sdss[1].href, /objsearch\?.*lon=206\.53013d&lat=23\.14164d&radius=0\.1$/);
  assert.deepEqual(infoLinks({ simbadId: 'NGC 7000', galaxy: false, ra: 1, dec: 2 }).map((l) => l.label), ['SIMBAD']);
});

test('AstroBin: a search for the object by name', async () => {
  const { astrobinUrl } = await import('../src/info.js');
  assert.equal(astrobinUrl('NGC 7000'), 'https://www.astrobin.com/search/?q=NGC%207000');
  assert.equal(astrobinUrl(' Sh2-155 '), 'https://www.astrobin.com/search/?q=Sh2-155');
  const links = infoLinks({ wiki: 'https://en.wikipedia.org/wiki/X', simbadId: 'NGC 7000', astrobin: 'NGC 7000', ra: 1, dec: 2 });
  assert.deepEqual(links.map((l) => l.label), ['Wikipedia', 'AstroBin images', 'SIMBAD']);
});
