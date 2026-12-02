// A link to one target: name, place, mosaic and angle, and the field it was
// planned with, in the address after #share=. Nothing else from the planner
// (rigs, exposures, notes) goes with it.

const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

/** The #share= part of a link for a target, planned with a frame `fov` ({ width, height } in degrees). */
export function shareHash(t, angle, fov) {
  const data = {
    n: String(t.name || '').slice(0, 60),
    ra: round(t.ra, 5), dec: round(t.dec, 5),
    c: t.cols, r: t.rows, o: round(t.overlap, 3), a: round(angle, 1),
    w: round(fov.width, 4), h: round(fov.height, 4),
  };
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
  return `#share=${b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

/** The shared target in an address's hash, checked, or null. */
export function readShare(hash) {
  const m = String(hash || '').match(/[#&]share=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
    const d = JSON.parse(decodeURIComponent(escape(atob(b64 + '==='.slice((b64.length + 3) % 4)))));
    const num = (v, lo, hi) => (Number.isFinite(v) && v >= lo && v <= hi ? v : null);
    const ra = num(d.ra, 0, 360);
    const dec = num(d.dec, -90, 90);
    if (ra == null || dec == null) return null;
    const whole = (v) => (Number.isInteger(v) && v >= 1 && v <= 12 ? v : 1);
    const w = num(d.w, 0.001, 180);
    const h = num(d.h, 0.001, 180);
    return {
      name: String(d.n || 'Shared target').slice(0, 60),
      ra, dec,
      cols: whole(d.c), rows: whole(d.r),
      overlap: num(d.o, 0, 0.5) ?? 0.15,
      angle: num(d.a, 0, 360) ?? 0,
      fov: w && h ? { width: w, height: h } : null,
    };
  } catch {
    return null;
  }
}
