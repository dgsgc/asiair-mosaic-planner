// Time zones for rigs: each rig's When chart reads in its own local time.
// A rig's zone is chosen in its settings, or guessed from its site: the IANA
// zone whose main city is nearest (data/zones.json, from tools/build_zones.py).
// Everything else here is the browser's own time zone support (Intl).

const R = Math.PI / 180;

/** The zone whose main city is nearest a latitude and longitude: zones is [[name, lat, lon], …]. */
export function nearestZone(zones, lat, lon) {
  let best = null;
  let bestD = Infinity;
  for (const [name, zl, zn] of zones) {
    const c = Math.sin(lat * R) * Math.sin(zl * R) + Math.cos(lat * R) * Math.cos(zl * R) * Math.cos((lon - zn) * R);
    const d = Math.acos(Math.max(-1, Math.min(1, c)));
    if (d < bestD) { bestD = d; best = name; }
  }
  return best;
}

/** Whether the browser knows a zone name. */
export function validZone(tz) {
  if (!tz) return false;
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; }
}

/** Year, month (1–12), day, hour and minute of a moment in a zone. */
export function zoneParts(date, tz) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(date);
  const get = (t) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), min: get('minute') };
}

/** Minutes the zone is ahead of UTC at a moment. */
export function zoneOffset(date, tz) {
  const p = zoneParts(date, tz);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min);
  return Math.round((asUtc - Math.floor(date.getTime() / 60000) * 60000) / 60000);
}

/** The moment it is a given local date and time in a zone (day may overflow: 32 Jan is 1 Feb). */
export function zonedTime(y, m, d, h, min, tz) {
  const guess = Date.UTC(y, m - 1, d, h, min);
  let t = guess - zoneOffset(new Date(guess), tz) * 60000;
  // Once more, in case the offset differs at the answer (a clock change between).
  t = guess - zoneOffset(new Date(t), tz) * 60000;
  return new Date(t);
}

/** Local noon on the day a night begins at a site (before noon there, it's last night's). */
export function siteNoon(now, tz, offsetDays = 0) {
  const p = zoneParts(now, tz);
  return zonedTime(p.y, p.m, p.d + (p.h < 12 ? -1 : 0) + offsetDays, 12, 0, tz);
}

/** The zone's name as people say it, e.g. "South Africa Standard Time" or "British Time", else "UTC+2". */
export function zoneLabel(tz, date = new Date()) {
  // The generic name first ("British Time": the long one calls London's winter time "GMT+00:00").
  for (const style of ['longGeneric', 'long']) {
    try {
      const name = new Intl.DateTimeFormat('en-GB', { timeZone: tz, timeZoneName: style }).formatToParts(date)
        .find((p) => p.type === 'timeZoneName')?.value;
      if (name && !/^GMT([+-]|$)/.test(name)) return name;
    } catch { /* try the next */ }
  }
  return utcText(tz, date);
}

/** "UTC+2", "UTC−3:30", "UTC" for a zone at a moment. */
export function utcText(tz, date = new Date()) {
  const off = zoneOffset(date, tz);
  if (!off) return 'UTC';
  const h = Math.floor(Math.abs(off) / 60);
  const m = Math.abs(off) % 60;
  return `UTC${off < 0 ? '−' : '+'}${h}${m ? `:${String(m).padStart(2, '0')}` : ''}`;
}
