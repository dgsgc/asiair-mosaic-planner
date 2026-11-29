// The Add page. The planner opens it with the plan after # in the link:
//   #p=<base64url JSON {v: 1, id, rig, items: [{label, panels, request}]}>
// Everything from the link is shown as text only, and nothing is added until
// you press Add.
'use strict';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k === 'class') n.className = v; else n[k] = v;
  for (const k of kids) n.append(k);
  return n;
};

function fromLink() {
  const m = /[#&]p=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (!m) return null;
  try {
    const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const plan = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (plan?.v !== 1 || !Array.isArray(plan.items) || !plan.items.length) return null;
    return plan;
  } catch {
    return null;
  }
}

async function api(path, body) {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const reply = await res.json();
  if (!reply.ok) throw new Error(reply.error || 'The bridge refused.');
  return reply;
}

const doneKey = (id) => `mpb-sent-${id}`;
function doneAt(id) {
  try { return localStorage.getItem(doneKey(id)); } catch { return null; }
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const exposureText = (e) => `${e.filter ? `${e.filter} ` : ''}${e.count} × ${e.exposure} s`;

async function start() {
  const plan = fromLink();
  let status;
  try {
    status = await api('/mpb/v1/status');
  } catch (e) {
    $('conn').textContent = `Can't read Target Scheduler: ${e.message}`;
    $('conn').className = 'sub bad';
    return;
  }
  const profile = status.profiles.find((p) => p.id === status.profileId)?.name ?? 'the active profile';
  $('conn').textContent = `N.I.N.A. profile “${profile}”${status.filters?.length ? `, filters ${status.filters.join(', ')}` : ''}`;
  if (!status.schemaOk) {
    $('intro').textContent = `Target Scheduler's database is a version this plugin doesn't know (${status.schema}), so it won't write to it. Update the Mosaic Planner Bridge plugin.`;
    $('intro').className = 'bad';
    return;
  }
  if (!plan) {
    $('intro').textContent = `The bridge is running. To add targets, press Send to N.I.N.A. in the planner's Send window; it opens this page with them. Target Scheduler has ${plural(status.projects.length, 'project')} on this profile.`;
    $('add').hidden = true;
    return;
  }

  $('intro').textContent = `${plan.rig ? `From the planner, for ${plan.rig}. ` : 'From the planner. '}Check the targets, then press Add.`;
  const selects = [];
  for (const item of plan.items) {
    const req = item.request || {};
    const exps = Array.isArray(req.exposures) ? req.exposures : [];
    const targets = Array.isArray(req.targets) ? req.targets : [];
    const into = el('select', { ariaLabel: `Project for ${item.label}` },
      el('option', { value: '' }, `New project “${req.projectName || item.label}”`),
      ...status.projects.map((p) => el('option', { value: String(p.id) }, `${p.name} (${plural(p.targets, 'target')}${p.isMosaic ? ', mosaic' : ''})`)));
    selects.push(into);
    const missing = status.filters
      ? [...new Set(exps.map((e) => e.filter).filter((f) => f && !status.filters.some((g) => g.toLowerCase() === String(f).toLowerCase())))]
      : [];
    $('items').append(el('section', { class: 'card' },
      el('p', { class: 'name' }, String(item.label || req.projectName || 'Target')),
      el('p', { class: 'meta' }, `${targets.length > 1 ? `Mosaic, ${plural(targets.length, 'panel')}` : 'Single target'} · ${exps.map(exposureText).join(', ') || 'no exposures'}${targets.length > 1 ? ' on each panel' : ''}`
        + (Number.isFinite(req.minimumAltitude) ? ` · minimum altitude ${req.minimumAltitude}°` : '')),
      el('label', { class: 'into' }, 'Into', into),
      ...(missing.length ? [el('p', { class: 'warn meta' }, `This profile has no ${missing.join(', ')} filter, so Target Scheduler can't shoot those lines until the filter wheel has it.`)] : [])));
  }

  const btn = $('add');
  btn.textContent = plan.items.length > 1 ? `Add ${plan.items.length} targets to Target Scheduler` : 'Add to Target Scheduler';
  let again = false;
  const earlier = doneAt(plan.id);
  if (earlier) {
    again = true;
    $('again').hidden = false;
    $('again').textContent = `You added these from this link on ${new Date(Number(earlier)).toLocaleString()}. Pressing Add again adds them a second time.`;
    btn.textContent = 'Add again';
  }
  btn.disabled = false;

  btn.addEventListener('click', async () => {
    btn.disabled = true;
    const out = $('result');
    out.hidden = false;
    out.replaceChildren(el('p', { class: 'meta' }, 'Adding…'));
    const lines = [];
    // A repeat of the same send (a double click, a reload) gets the first answer back;
    // "Add again" is a new send.
    const sendBase = again ? `${plan.id}-again-${Date.now()}` : plan.id;
    try {
      for (const [i, item] of plan.items.entries()) {
        const req = { ...item.request, profileId: status.profileId, sendId: `${sendBase}-${i}` };
        const projectId = selects[i].value ? Number(selects[i].value) : null;
        if (projectId) { req.projectId = projectId; delete req.projectName; } else delete req.projectId;
        const { result } = await api('/mpb/v1/add', req);
        lines.push(`${result.targetNames.length > 1 ? `${result.targetNames.length} panels of ${item.label}` : item.label} → ${result.newProject ? 'new project' : 'project'} “${result.projectName}”`
          + (result.newTemplates.length ? ` (new exposure template${result.newTemplates.length > 1 ? 's' : ''} ${result.newTemplates.join(', ')})` : ''));
      }
      try { localStorage.setItem(doneKey(plan.id), String(Date.now())); } catch { /* private window */ }
      // Tells the planner tab that opened this page, so it can clear Waiting to send.
      // Only this link's id goes back; the planner checks it came from this address.
      try { window.opener?.postMessage({ app: 'mosaic-planner-bridge', added: true, id: plan.id }, '*'); } catch { /* closed */ }
      out.replaceChildren(el('p', { class: 'ok' }, 'Added to Target Scheduler. It plans them from its next run; you can close this tab.'),
        el('ul', {}, ...lines.map((l) => el('li', {}, l))));
      btn.textContent = 'Added';
    } catch (e) {
      out.replaceChildren(
        ...(lines.length ? [el('p', {}, 'Added:'), el('ul', {}, ...lines.map((l) => el('li', {}, l)))] : []),
        el('p', { class: 'bad' }, `${lines.length ? 'Then: ' : ''}${e.message}`));
      btn.disabled = false;
      btn.textContent = 'Try again';
    }
  });
}

start();
