// Handing ASIAIR plans to a phone or tablet: the planner puts a short version of
// the send file in a link to hand.html (after the #, so it never goes over the
// network), shown as a QR code. hand.html reads it back and offers each plan's
// panels to copy into the ASIAIR app, with the exposure lines to add there.
//
// Link payload: "z" + base64url(deflate-raw(JSON)) where the browser can
// compress, else "j" + base64url(JSON). JSON: { v: 1, r: rig name,
// p: [{ n: plan name, a: ASIAIR angle or null, t: import text,
//       e: [[type, exposure s, gain or null, count, bin, filter or ""], …] }] }

function toB64url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(text) {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function pipe(bytes, stream) {
  const out = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

/** The compact payload from a send file (senderFile in mosaic.js). */
export function handPayload(file) {
  return {
    v: 1,
    r: file.rig?.name || '',
    p: file.plans.map((p) => ({
      n: p.name,
      a: Number.isFinite(p.angle) ? p.angle : null,
      t: p.importText,
      e: p.exposures.map((e) => [e.type, e.exposure, e.gain ?? null, e.count, e.bin, e.filter || '']),
    })),
  };
}

/** The text after "#p=" for a send file. */
export async function encodeHand(file) {
  const json = new TextEncoder().encode(JSON.stringify(handPayload(file)));
  if (typeof CompressionStream === 'function') {
    try { return 'z' + toB64url(await pipe(json, new CompressionStream('deflate-raw'))); } catch { /* fall through */ }
  }
  return 'j' + toB64url(json);
}

/** The plans from the text after "#p=", as { rig, plans: [{ name, angle, text, panels, lines: [{ type, exposure, gain, count, bin, filter }] }] }. */
export async function decodeHand(code) {
  const kind = code[0];
  let bytes = fromB64url(code.slice(1));
  if (kind === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
  else if (kind !== 'j') throw new Error('Not a planner link');
  const d = JSON.parse(new TextDecoder().decode(bytes));
  if (d.v !== 1 || !Array.isArray(d.p)) throw new Error('Not a planner link');
  return {
    rig: String(d.r || ''),
    plans: d.p.map((p) => ({
      name: String(p.n || 'Plan'),
      angle: Number.isFinite(p.a) ? p.a : null,
      text: String(p.t || ''),
      panels: Math.max(0, String(p.t || '').trim().split('\n').length - 1),
      lines: (p.e || []).map(([type, exposure, gain, count, bin, filter]) => ({ type, exposure, gain, count, bin, filter })),
    })),
  };
}
