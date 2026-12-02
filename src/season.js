// A target over the coming nights and through the year: how many clear nights
// its exposures take, and which months it's best placed in. Built on one
// night's summary (sky.js), with the site's own horizon if it has one.

import { nightSamples, nightSummary, moonPosition } from './sky.js';
import { keepAway } from './planets.js';
import { separation } from './mosaic.js';
import { zonedTime } from './zone.js';

const DAY = 86400000;
// A night with less than this much usable time isn't worth setting up for.
const SHORT_NIGHT = 0.5;

/**
 * One night for a target: usable hours, and whether the Moon is up and inside
 * the keep-away (`keep`: { distance, width }, or null for no keep-away) for
 * most of that time.
 */
export function nightUse({ ra, dec, lat, lon, noon, minAlt, horizon = null, keep = null, step = 10 }) {
  const samples = nightSamples({ ra, dec, lat, lon, noon, step });
  const n = nightSummary(samples, { minAlt, horizon });
  let moonClose = false;
  if (keep && keep.distance > 0 && n.usableHours > 0) {
    const mid = new Date((n.usableStart.getTime() + n.usableEnd.getTime()) / 2);
    const m = moonPosition(mid);
    if (separation(m.ra, m.dec, ra, dec) < keepAway(mid, keep)) {
      const limit = n.neverDark ? -12 : -18;
      const used = samples.filter((s) => s.sun < limit && s.time >= n.usableStart && s.time <= n.usableEnd);
      moonClose = used.filter((s) => s.moon > 0).length >= used.length / 2;
    }
  }
  return { hours: n.usableHours, moonClose, summary: n };
}

/**
 * Night by night from `noon` (the start of the first night), using every one
 * with enough usable time and the Moon out of the way, until `needHours` are
 * gathered or `maxNights` have gone by.
 * Returns { done, nights (used), moonSkipped, last (noon of the last night used), got }.
 */
export function finishPlan({ ra, dec, lat, lon, noon, minAlt, horizon = null, keep = null, needHours, maxNights = 120 }) {
  let got = 0;
  let nights = 0;
  let moonSkipped = 0;
  let last = null;
  let done = false;
  for (let i = 0; i < maxNights && !done; i++) {
    const night = new Date(noon.getTime() + i * DAY);
    const u = nightUse({ ra, dec, lat, lon, noon: night, minAlt, horizon, keep });
    if (u.hours < SHORT_NIGHT) continue;
    if (u.moonClose) { moonSkipped++; continue; }
    got += u.hours;
    nights++;
    last = night;
    // Within a few minutes of the last night counts as done, as "about N nights like this" does.
    done = got >= needHours - 0.05 * u.hours;
  }
  return { done, nights, moonSkipped, last, got };
}

/**
 * Usable hours on the night of the 15th of each month of a year, in the site's
 * time zone: [{ month (1–12), hours, noon, start, end }].
 */
export function monthHours({ ra, dec, lat, lon, tz, year, minAlt, horizon = null }) {
  return Array.from({ length: 12 }, (_, i) => {
    const noon = zonedTime(year, i + 1, 15, 12, 0, tz);
    const n = nightSummary(nightSamples({ ra, dec, lat, lon, noon, step: 10 }), { minAlt, horizon });
    return { month: i + 1, hours: n.usableHours, noon, start: n.usableStart, end: n.usableEnd };
  });
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * The best stretch of months in words: the months within 80% of the best
 * night, joined round the year's end. "Nov–Feb (5–7 h a night)".
 */
export function bestMonths(months) {
  const top = Math.max(...months.map((m) => m.hours));
  if (!(top >= SHORT_NIGHT)) return null;
  const good = months.map((m) => m.hours >= top * 0.8);
  // The longest run of good months, wrapping from December to January.
  let best = null;
  for (let s = 0; s < 12; s++) {
    if (!good[s] || good[(s + 11) % 12]) continue;   // a run starts here
    let len = 0;
    while (len < 12 && good[(s + len) % 12]) len++;
    if (!best || len > best.len) best = { s, len };
  }
  if (!best) best = { s: 0, len: 12 };   // good all year
  const run = Array.from({ length: best.len }, (_, k) => months[(best.s + k) % 12]);
  const low = Math.min(...run.map((m) => m.hours));
  const span = best.len === 12 ? 'all year' : best.len === 1 ? MONTHS[best.s] : `${MONTHS[best.s]}–${MONTHS[(best.s + best.len - 1) % 12]}`;
  const h = (v) => Math.round(v);
  const hours = h(low) === h(top) ? `about ${h(top)} h` : `${h(low)}–${h(top)} h`;
  return { text: `${span} (${hours} a night)`, start: best.s + 1, length: best.len, top };
}
