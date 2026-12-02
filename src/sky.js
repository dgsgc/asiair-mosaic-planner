// Where things are in the sky from a site on a given night: the target's
// altitude, the sun (for darkness) and the moon. Low-precision formulas (the
// Astronomical Almanac's for the sun, the main terms of Meeus chapter 47 for the
// moon), good to a few tenths of a degree, which is plenty for planning.
// Times are JavaScript Dates; RA, Dec, latitude and longitude are degrees
// (longitude east positive).

import { horizonAt } from './horizon.js';

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const sin = (d) => Math.sin(d * D2R);
const cos = (d) => Math.cos(d * D2R);
const norm = (d) => ((d % 360) + 360) % 360;

/** Days since J2000.0 (2000-01-01 12:00 UT). */
export const daysJ2000 = (date) => date.getTime() / 86400000 + 2440587.5 - 2451545;

/** Local sidereal time in degrees. */
export function siderealTime(date, lon) {
  const d = daysJ2000(date);
  return norm(280.46061837 + 360.98564736629 * d + lon);
}

/** Altitude and azimuth (degrees, azimuth from north through east). */
export function altAz(ra, dec, lat, lon, date) {
  const h = siderealTime(date, lon) - ra;
  const sinAlt = sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(h);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt))) * R2D;
  const az = Math.atan2(-cos(dec) * sin(h), sin(dec) * cos(lat) - cos(dec) * sin(lat) * cos(h)) * R2D;
  return { alt, az: norm(az) };
}

/** RA and Dec (degrees, equinox of the date) of a point at an altitude and azimuth. */
export function raDecAt(alt, az, lat, lon, date) {
  const sinDec = sin(lat) * sin(alt) + cos(lat) * cos(alt) * cos(az);
  const dec = Math.asin(Math.max(-1, Math.min(1, sinDec))) * R2D;
  const h = Math.atan2(-sin(az) * cos(alt), sin(alt) * cos(lat) - cos(alt) * sin(lat) * cos(az)) * R2D;
  return { ra: norm(siderealTime(date, lon) - h), dec };
}

/** From the equinox of the date back to J2000 (the sky pictures' frame), by the usual yearly rates; near the poles it's held a little short. */
export function toJ2000(ra, dec, date) {
  const years = daysJ2000(date) / 365.25;
  const d = Math.max(-89.5, Math.min(89.5, dec));
  const dra = (0.0128117 + 0.0055664 * sin(ra) * Math.tan(d * D2R)) * years;
  const ddec = 0.0055664 * cos(ra) * years;
  return { ra: norm(ra - dra), dec: dec - ddec };
}

/** From J2000 to the equinox of the date: the exact reverse of toJ2000, by refining a guess. */
export function fromJ2000(ra, dec, date) {
  let r = ra;
  let d = dec;
  for (let i = 0; i < 4; i++) {
    const q = toJ2000(r, d, date);
    r += ((ra - q.ra + 540) % 360) - 180;
    d += dec - q.dec;
  }
  return { ra: norm(r), dec: d };
}

/** Hour angle in degrees, −180..180 (0 on the meridian, negative while rising). */
export function hourAngle(ra, lon, date) {
  return ((siderealTime(date, lon) - ra + 540) % 360) - 180;
}

function eclipticToEquatorial(lambda, beta, d) {
  const e = 23.439 - 0.0000004 * d;
  const ra = Math.atan2(sin(lambda) * cos(e) - Math.tan(beta * D2R) * sin(e), cos(lambda)) * R2D;
  const dec = Math.asin(sin(beta) * cos(e) + cos(beta) * sin(e) * sin(lambda)) * R2D;
  return { ra: norm(ra), dec };
}

/** The sun's RA and Dec. */
export function sunPosition(date) {
  const d = daysJ2000(date);
  const g = 357.528 + 0.9856003 * d;
  const lambda = 280.46 + 0.9856474 * d + 1.915 * sin(g) + 0.02 * sin(2 * g);
  return { ...eclipticToEquatorial(norm(lambda), 0, d), lambda: norm(lambda) };
}

/** The moon's RA and Dec (geocentric, equinox of the date), ecliptic longitude and latitude, and distance in km. */
export function moonPosition(date) {
  const d = daysJ2000(date);
  const Lp = 218.316 + 13.176396 * d; // mean longitude
  const Mp = 134.963 + 13.064993 * d; // mean anomaly
  const M = 357.529 + 0.98560028 * d; // sun's mean anomaly
  const D = 297.85 + 12.190749 * d; // mean elongation
  const F = 93.272 + 13.22935 * d; // argument of latitude
  const lambda = Lp + 6.289 * sin(Mp) + 1.274 * sin(2 * D - Mp) + 0.658 * sin(2 * D)
    + 0.214 * sin(2 * Mp) - 0.186 * sin(M) - 0.114 * sin(2 * F)
    + 0.059 * sin(2 * D - 2 * Mp) + 0.057 * sin(2 * D - M - Mp) + 0.053 * sin(2 * D + Mp);
  const beta = 5.128 * sin(F) + 0.281 * sin(Mp + F) + 0.278 * sin(Mp - F) + 0.173 * sin(2 * D - F);
  // Distance from the earth's centre, km (Meeus 47, the largest terms).
  const dist = 385000.56 - 20905.36 * cos(Mp) - 3699.11 * cos(2 * D - Mp) - 2955.97 * cos(2 * D) - 569.93 * cos(2 * Mp);
  return { ...eclipticToEquatorial(norm(lambda), beta, d), lambda: norm(lambda), beta, dist };
}

/** The moon's altitude as seen from the ground (its parallax lowers it by up to ~1°). */
export function moonAltitude(lat, lon, date) {
  const m = moonPosition(date);
  const { alt } = altAz(m.ra, m.dec, lat, lon, date);
  return alt - 0.95 * cos(alt);
}

/** Fraction of the moon's disc lit, 0..1. */
export function moonIllumination(date) {
  const s = sunPosition(date);
  const m = moonPosition(date);
  const cosPsi = sin(s.dec) * sin(m.dec) + cos(s.dec) * cos(m.dec) * cos(s.ra - m.ra);
  return (1 - cosPsi) / 2;
}

/** Waxing (true) or waning: the moon is less than 180° east of the sun. */
export function moonWaxing(date) {
  return norm(moonPosition(date).lambda - sunPosition(date).lambda) < 180;
}

/**
 * Darkness levels by the sun's altitude: day, civil, nautical and
 * astronomical twilight, then full night (sun below −18°).
 */
export function darkness(sunAlt) {
  if (sunAlt > -0.833) return 'day';
  if (sunAlt > -6) return 'civil';
  if (sunAlt > -12) return 'nautical';
  if (sunAlt > -18) return 'astro';
  return 'night';
}

/**
 * The night that begins on a date (local), sampled every `step` minutes from
 * local noon to the next noon. Each sample: time, target altitude, sun
 * altitude, moon altitude, and the target's hour angle.
 */
export function nightSamples({ ra, dec, lat, lon, noon, step = 5 }) {
  const out = [];
  for (let m = 0; m <= 24 * 60; m += step) {
    const time = new Date(noon.getTime() + m * 60000);
    const sun = sunPosition(time);
    const at = altAz(ra, dec, lat, lon, time);
    out.push({
      time,
      alt: at.alt,
      az: at.az,
      sun: altAz(sun.ra, sun.dec, lat, lon, time).alt,
      moon: moonAltitude(lat, lon, time),
      ha: hourAngle(ra, lon, time),
    });
  }
  return out;
}

// Where a sampled value crosses a level, by straight-line interpolation.
function crossing(a, b, key, level) {
  const f = (level - a[key]) / (b[key] - a[key]);
  return new Date(a.time.getTime() + f * (b.time.getTime() - a.time.getTime()));
}

/** Times a sampled value goes below (`down`) and back above (`up`) a level. */
export function crossings(samples, key, level) {
  const down = [];
  const up = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1];
    const b = samples[i];
    if (a[key] >= level && b[key] < level) down.push(crossing(a, b, key, level));
    if (a[key] < level && b[key] >= level) up.push(crossing(a, b, key, level));
  }
  return { down, up };
}

/** The lowest usable altitude for a sample: the rig's lowest altitude, or the horizon there if higher. */
export function floorAt(sample, minAlt, horizon) {
  return horizon && Number.isFinite(sample.az) ? Math.max(minAlt, horizonAt(horizon, sample.az)) : minAlt;
}

/**
 * Summary of a night for a target: sunset and sunrise, astronomical dark,
 * when it's on the meridian and highest, and the time it is both above
 * `minAlt` (and the site's own `horizon`, if given: see horizon.js) and in
 * darkness (sun below `sunLimit`, default −18°: astronomical night; −12° if
 * the sky never gets fully dark, as in a UK summer).
 */
export function nightSummary(samples, { minAlt = 30, horizon = null } = {}) {
  const sunDown = crossings(samples, 'sun', -0.833);
  const dark = crossings(samples, 'sun', -18);
  const neverDark = !samples.some((s) => s.sun < -18);
  const sunLimit = neverDark ? -12 : -18;
  const stepMs = samples.length > 1 ? samples[1].time - samples[0].time : 0;
  let best = null;
  let usableMs = 0;
  let start = null;
  let end = null;
  for (const s of samples) {
    const ok = s.sun < sunLimit && s.alt >= floorAt(s, minAlt, horizon);
    if (ok) {
      usableMs += stepMs;
      start ??= s.time;
      end = s.time;
    }
    if (s.sun < sunLimit && (!best || s.alt > best.alt)) best = s;
  }
  // On the meridian: the hour angle passes from negative to positive.
  let meridian = null;
  for (let i = 1; i < samples.length && !meridian; i++) {
    const a = samples[i - 1];
    const b = samples[i];
    if (a.ha < 0 && b.ha >= 0 && b.ha - a.ha < 90) meridian = { time: crossing(a, b, 'ha', 0), alt: Math.max(a.alt, b.alt) };
  }
  return {
    sunset: sunDown.down[0] ?? null,
    sunrise: sunDown.up.at(-1) ?? null,
    darkStart: dark.down[0] ?? null,
    darkEnd: dark.up.at(-1) ?? null,
    neverDark,
    usableHours: usableMs / 3600000,
    usableStart: start,
    usableEnd: end,
    best,
    meridian,
  };
}

/** Local noon on the date a night begins: before noon, it's last night's. */
export function nightNoon(now = new Date(), offsetDays = 0) {
  const n = new Date(now);
  if (n.getHours() < 12) n.setDate(n.getDate() - 1);
  n.setDate(n.getDate() + offsetDays);
  n.setHours(12, 0, 0, 0);
  return n;
}
