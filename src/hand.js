// hand.html: shows plans handed over from the planner (see handoff.js) for
// copying into the ASIAIR app on a phone or tablet.
import { decodeHand } from './handoff.js';

const $ = (s) => document.querySelector(s);
const FILTER_LABELS = { Ha: 'Hα', SII: 'SII', OIII: 'OIII' };
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return e;
};
const secs = (s) => (s >= 1 ? `${Math.round(s * 100) / 100} s` : `${s} s`);

async function copyText(text, area) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers: select the hidden text and copy it.
    area.closest('details').open = true;
    area.focus();
    area.select();
    try { return document.execCommand('copy'); } catch { return false; }
  }
}

function step(n, ...kids) {
  return el('div', { class: 'step' }, el('span', { class: 'n' }, String(n)), el('div', {}, ...kids));
}

function planCard(p, many) {
  const area = el('textarea', { rows: '5', readonly: '', spellcheck: 'false', 'aria-label': `Panels of ${p.name} as text` });
  area.value = p.text;
  const status = el('p', { class: 'status', role: 'status' });
  const what = p.panels === 1 ? '1 panel' : `${p.panels} panels`;
  const btn = el('button', { class: 'copy', type: 'button' }, `Copy ${what}`);
  btn.addEventListener('click', async () => {
    const ok = await copyText(p.text, area);
    btn.classList.toggle('done', ok);
    btn.textContent = ok ? `Copied ${what}` : `Copy ${what}`;
    status.textContent = ok
      ? 'Now in the ASIAIR app: open Plan, make a new plan, tap Import and paste.'
      : 'Copying was blocked. Select the text under “Show the text” and copy it.';
    status.classList.toggle('warn', !ok);
  });
  const hasFilter = p.lines.some((l) => l.filter);
  // With the camera's default gain on every line, leave the column out and say so once.
  const hasGain = p.lines.some((l) => l.gain !== null && l.gain !== undefined);
  const rows = p.lines.map((l) => el('tr', {},
    el('td', {}, l.type),
    hasFilter ? el('td', { class: 'filter' }, FILTER_LABELS[l.filter] ?? (l.filter || '–')) : null,
    el('td', {}, secs(l.exposure)),
    hasGain ? el('td', {}, l.gain === null || l.gain === undefined ? 'Default' : String(l.gain)) : null,
    el('td', {}, `× ${l.count}`),
    el('td', {}, `Bin${l.bin}`)));
  const table = p.lines.length
    ? el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Type'), hasFilter ? el('th', {}, 'Filter') : null,
        el('th', {}, 'Exposure'), hasGain ? el('th', {}, 'Gain') : null, el('th', {}, 'Repeat'), el('th', {}, 'Bin'))), el('tbody', {}, ...rows))
    : el('p', { class: 'warn' }, 'No exposure lines were planned for this target: add them in the ASIAIR app.');
  return el('section', { class: 'card' },
    el('h2', {}, p.name),
    el('p', { class: 'meta' }, `${what}${many ? ' · its own ASIAIR plan' : ''}`),
    step(1, el('p', {}, 'Copy the panels:'), btn, status),
    step(2, el('p', {}, 'In the ASIAIR app, open ', el('b', {}, 'Plan'), ', make a new plan, tap ', el('b', {}, 'Import'), ' and paste. Each panel becomes a target.')),
    step(3, el('p', {}, 'Open one panel and add these lines', hasGain || !p.lines.length ? ':' : ' (gain: leave it at Default Gain):'), table),
    step(4, el('p', {}, 'Tap that panel’s copy button, then ', el('b', {}, 'Copy Schedule to All'), ' and OK: every panel gets the same lines, gain and filters included. When you go back, the app may ask to apply to all importing targets; either answer is fine.')),
    p.angle !== null
      ? el('p', { class: 'angle' }, `Camera angle ${p.angle}°, as the ASIAIR shows it after a plate solve. Set it before the first night: pasted targets don’t carry an angle.`)
      : null,
    el('details', {}, el('summary', {}, 'Show the text'), area));
}

async function show() {
  const m = /[#&]p=([^&]+)/.exec(location.hash);
  if (!m) {
    $('#lead').textContent = 'This page shows plans from the planner. Open it from the planner’s Send window (Paste into the ASIAIR app by hand), or scan its QR code.';
    return;
  }
  let data;
  try {
    data = await decodeHand(m[1]);
  } catch {
    $('#lead').textContent = 'This link’s plan couldn’t be read. Make a new QR code or link in the planner’s Send window.';
    $('#lead').classList.add('warn');
    return;
  }
  const n = data.plans.length;
  $('#lead').textContent = `${n === 1 ? 'One plan' : `${n} plans`}${data.rig ? ` for ${data.rig}` : ''}. `
    + (n > 1 ? 'Each target becomes its own plan in the ASIAIR app: do them one at a time.' : 'Copy the panels here, then three steps in the ASIAIR app.');
  $('#plans').replaceChildren(...data.plans.map((p) => planCard(p, n > 1)));
  document.title = n === 1 ? `${data.plans[0].name}: into the ASIAIR app` : 'Plans for the ASIAIR app';
}

show();
window.addEventListener('hashchange', show);
