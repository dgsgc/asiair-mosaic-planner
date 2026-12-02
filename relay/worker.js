// The plate-solve relay for Astro Target Planner.
//
// astrometry.net's API sends no CORS headers, so a web page can't call it.
// This Worker passes on exactly the requests the planner makes, and nothing
// else, from the planner's own address. It keeps nothing and logs nothing:
// each person's astrometry.net key and pictures go straight through to
// astrometry.net, in their own account.

const NOVA = 'https://nova.astrometry.net';

// Pages allowed to use it: the planner (its address since 3 Dec 2026, and the old
// github.io one), and a local copy for development.
const ORIGINS = new Set([
  'https://astroimagingtools.com',
  'https://www.astroimagingtools.com',
  'https://dgsgc.github.io',
  'http://localhost:8765',
  'http://127.0.0.1:8765',
]);

// The planner uploads pictures shrunk to at most 2048 pixels across.
const MAX_UPLOAD = 25 * 1024 * 1024;

// [method, pattern on the path] for every request passed on.
const ROUTES = [
  ['POST', /^\/api\/login\/?$/],
  ['POST', /^\/api\/upload\/?$/],
  ['POST', /^\/api\/myjobs\/?$/],
  ['GET', /^\/api\/submissions\/\d+\/?$/],
  ['GET', /^\/api\/jobs\/\d+\/?$/],
  ['GET', /^\/api\/jobs\/\d+\/info\/?$/],
  ['GET', /^\/wcs_file\/\d+\/?$/],
];

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '';
    if (!ORIGINS.has(origin)) return new Response('Not allowed', { status: 403 });
    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const { pathname } = new URL(request.url);
    if (!ROUTES.some(([m, re]) => m === request.method && re.test(pathname))) {
      return new Response('Not found', { status: 404, headers: cors });
    }
    const size = Number(request.headers.get('Content-Length') || 0);
    if (size > MAX_UPLOAD) return new Response('Too big', { status: 413, headers: cors });

    // myjobs only answers on its address with the slash.
    const path = pathname === '/api/myjobs' ? '/api/myjobs/' : pathname;
    const upstream = await fetch(NOVA + path, {
      method: request.method,
      headers: request.method === 'POST' ? { 'Content-Type': request.headers.get('Content-Type') || 'application/x-www-form-urlencoded' } : {},
      body: request.method === 'POST' ? request.body : undefined,
      redirect: 'manual',
    });
    const headers = new Headers(cors);
    headers.set('Content-Type', upstream.headers.get('Content-Type') || 'application/octet-stream');
    headers.set('Cache-Control', 'no-store');
    return new Response(upstream.body, { status: upstream.status, headers });
  },
};
