// What to tell astrometry.net about a picture, so it searches a small part of
// the sky at a narrow range of scales instead of everything. Its servers stop
// after 10 minutes of searching; a blind search of a wide or nebula-filled
// picture can run out of time where a hinted one is found in seconds.

/**
 * The searches to try, in order, each a set of astrometry.net upload settings
 * (null: a blind search). The next is sent when one isn't found.
 *
 * - scales: the rigs' arcsec per pixel. A stack or a stitched mosaic keeps the
 *   camera's pixels, so the copy sent (shrunk by `shrink`, original ÷ sent
 *   width) has about scale × shrink per pixel. The range allows for a drizzled
 *   (finer) or binned/resized (coarser) picture.
 * - fields: the rigs' fields { width, height } in degrees, for the looser width hint.
 * - place: { ra, dec } where the picture probably is (its name, or the mount's
 *   position in a FITS header), or null.
 */
export function solveHints({ scales = [], fields = [], shrink = null, place = null } = {}) {
  const ok = (v) => Number.isFinite(v) && v > 0;
  const sc = scales.filter(ok);
  const fl = fields.filter((f) => ok(f?.width) && ok(f?.height));
  const at = place && Number.isFinite(place.ra) && Number.isFinite(place.dec)
    ? (radius) => ({ center_ra: round(place.ra, 4), center_dec: round(place.dec, 4), radius })
    : null;
  // Mosaics can be several fields across, and the name gives the object, not the picture's centre.
  const widest = fl.length ? Math.max(...fl.map((f) => Math.max(f.width, f.height))) : 5;
  const radius = round(Math.min(30, Math.max(5, 2 * widest)), 1);

  let pixels = null;
  if (sc.length && ok(shrink)) {
    pixels = {
      scale_units: 'arcsecperpix', scale_type: 'ul',
      scale_lower: round(0.45 * Math.min(...sc) * shrink, 3),
      scale_upper: round(2.2 * Math.max(...sc) * shrink, 3),
    };
  }
  let width = null;
  if (fl.length) {
    width = {
      scale_units: 'degwidth', scale_type: 'ul',
      scale_lower: round(0.5 * Math.min(...fl.map((f) => Math.min(f.width, f.height))), 3),
      scale_upper: round(Math.min(180, 5 * Math.max(...fl.map((f) => Math.max(f.width, f.height)))), 2),
    };
  }
  const tries = [];
  const add = (h) => { if (h && !tries.some((t) => JSON.stringify(t) === JSON.stringify(h))) tries.push(h); };
  if (at) {
    add(pixels && { ...pixels, ...at(radius) });
    add({ ...(width || {}), ...at(Math.min(60, radius * 2)) });
  }
  add(pixels);
  if (!at) add(width);
  tries.push(null);
  return tries;
}

const round = (v, d) => Number(v.toFixed(d));

const squash = (t) => String(t).toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * The rigs named in a file name ("… SQA55 2600mc.png" → the rig "SQA55"), so its
 * scale is tried first. Names shorter than 3 letters or digits are ignored.
 */
export function rigsNamed(fileName, names) {
  const f = squash(String(fileName).replace(/\.[^.]+$/, ''));
  return names.map((n, i) => (squash(n).length >= 3 && f.includes(squash(n)) ? i : -1)).filter((i) => i >= 0);
}

/** Join lists of searches, each search once, at most four hinted ones, the blind one last. */
export function joinSearches(...lists) {
  const out = [];
  for (const t of lists.flat()) if (t && out.length < 4 && !out.some((o) => JSON.stringify(o) === JSON.stringify(t))) out.push(t);
  out.push(null);
  return out;
}

/**
 * Names to look up from a picture's file name, most likely first:
 * "NGC 7000 - IC 5070 - North America Mosaic - SQA55 2600mc" gives "NGC 7000",
 * "IC 5070", "North America Mosaic". Parts that are clearly about the kit or the
 * exposures (dates, "300sec", "174x300") are left out.
 */
export function namesFromFile(fileName) {
  const base = String(fileName).replace(/\.[^.]+$/, '');
  const parts = base.split(/\s+-\s*|\s*-\s+|_+|\(|\)|,/).map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const kit = /^\d+(\.\d+)?$|\d{4}-\d\d-\d\d|\d+\s*x\s*\d+|\d+\s*s(ec)?$|\bsec\b|^(image|img|dsc|stack|final|edit|copy|crop|mosaic|panel)\s*\d*$/i;
  // Words often added after the object's name: "Coal Sack 20 panel mosaic", "M31 Ha 100h".
  const tail = /\s+(\d+\s*-?\s*panels?|panels?|mosaic|region|area|field|wide\s*field|final|edit|crop|stack|starless|stars?|ha|h-?alpha|oiii|sii|hoo|sho|lrgb|rgb|narrowband|broadband|\d+(\.\d+)?\s*h(ours?|rs?)?)$/i;
  const out = [];
  const take = (p) => { if (p.length >= 2 && !kit.test(p) && !out.includes(p)) out.push(p); };
  for (const p of parts) {
    take(p);
    let short = p;
    while (tail.test(short)) short = short.replace(tail, '');
    if (short !== p) take(short);
    if (out.length >= 3) break;
  }
  return out.slice(0, 3);
}

/** The mount's position from a FITS header (RA and DEC in degrees, as ASIAIR and N.I.N.A. write them), or null. */
export function headerPlace(header = {}) {
  const ra = Number(header.RA);
  const dec = Number(header.DEC);
  if (typeof header.RA === 'number' && typeof header.DEC === 'number' && ra >= 0 && ra < 360 && Math.abs(dec) <= 90) return { ra, dec };
  return null;
}
