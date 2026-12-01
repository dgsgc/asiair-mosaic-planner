// Matching the planner's filter names (L, R, G, B, Ha, SII, OIII) to the names
// on a rig's own filter wheel (N.I.N.A.'s profile, or an ASIAIR's wheel), which
// people name themselves: Ha, H, H-Alpha, Halpha, O3, Lum, Red…
//
// The same rules are in nina-plugin/src/web/add.js (the plugin's Add page, which
// can't load this file) and helper/Sources/Core/FilterMatch.swift. A test checks
// the Add page's copy of ALIASES matches this one.

/** Each planner filter and the wheel names that mean the same (lower case, no spaces, dashes or dots). */
export const ALIASES = {
  L: ['l', 'lum', 'luminance', 'lumi', 'lu'],
  R: ['r', 'red'],
  G: ['g', 'green', 'grn', 'gr', 'gree'],
  B: ['b', 'blue', 'blu', 'bl'],
  Ha: ['ha', 'h', 'halpha', 'hα', 'hydrogenalpha', 'h_alpha', 'hal', 'halp'],
  OIII: ['oiii', 'o', 'o3', 'oxygen', 'oxygeniii', 'oxy'],
  SII: ['sii', 's', 's2', 'sulfur', 'sulphur', 'sulfurii', 'sulphurii', 'sul', 'sulf'],
};

/** A wheel name without a slot number ("1: L", "#2 Red", "L (1)"), lower case, without spaces, dashes, dots or "filter". */
export function filterKey(name) {
  return String(name ?? '').toLowerCase()
    .replace(/^\s*(slot\s*)?#?\d+\s*[:.)\-–]?\s*/, '')
    .replace(/\s*\(\s*\d+\s*\)\s*$/, '')
    .replace(/filter/g, '')
    .replace(/[\s.-]/g, '');
}

/** The wheel filter for a planner filter, or null when none matches or more than one does. */
export function matchFilter(wanted, options) {
  const w = filterKey(wanted);
  if (!w) return null;
  const same = options.filter((o) => filterKey(o) === w);
  if (same.length) return same.length === 1 ? same[0] : null;
  const group = Object.entries(ALIASES).find(([k, v]) => k.toLowerCase() === w || v.includes(w))?.[1];
  if (!group) return null;
  const hits = options.filter((o) => group.includes(filterKey(o)));
  return hits.length === 1 ? hits[0] : null;
}

/**
 * Picks a wheel filter for each planner filter: one remembered earlier (if the
 * wheel still has it), else a match. `unresolved` lists those left to choose.
 */
export function mapFilters(wanted, options, remembered = {}) {
  const map = {};
  const unresolved = [];
  for (const f of new Set(wanted.filter(Boolean))) {
    const pick = options.includes(remembered[f]) ? remembered[f] : matchFilter(f, options);
    if (pick) map[f] = pick; else unresolved.push(f);
  }
  return { map, unresolved };
}
