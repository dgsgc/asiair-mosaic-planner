// A short first-time tour: a spotlight on one part of the page at a time, with
// a card saying what it's for. Steps are { target (CSS selector or a function
// returning an element, or none for a card in the middle), title, text (HTML),
// before() (run first, e.g. to open a folded card) }.

let open = null;

export function tourOpen() { return !!open; }

/**
 * Run the tour. `finish` gets 'done' (the last step's button), 'skip' (closed
 * early) or the id of an extra button on the last step (`lastButtons`: [{ id, label }]).
 */
export function startTour(steps, { finish = () => {}, lastButtons = [] } = {}) {
  if (open) return;
  const back = el('div', 'tour-back');
  const shades = [0, 1, 2, 3].map(() => el('div', 'tour-shade'));
  back.append(...shades);
  const hole = el('div', 'tour-hole');
  const card = el('div', 'tour-card');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-labelledby', 'tour-title');
  document.body.append(back, hole, card);
  let i = 0;
  let target = null;

  const close = (how) => {
    if (!open) return;
    back.remove(); hole.remove(); card.remove();
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place, true);
    document.removeEventListener('keydown', key, true);
    open = null;
    finish(how);
  };

  function show(n) {
    i = n;
    const s = steps[i];
    s.before?.();
    target = typeof s.target === 'function' ? s.target() : s.target ? document.querySelector(s.target) : null;
    if (target && !target.getClientRects().length) target = null;   // hidden: show the card in the middle
    const last = i === steps.length - 1;
    card.innerHTML = `
      <div class="tour-step">${i + 1} of ${steps.length}</div>
      <h2 id="tour-title">${s.title}</h2>
      <div class="tour-text">${s.text}</div>
      <div class="tour-foot">
        <button type="button" class="ghost small" data-t="skip">${last ? 'Close' : 'Skip tour'}</button>
        <span class="tour-nav">
          ${i > 0 ? '<button type="button" class="ghost small" data-t="prev">Back</button>' : ''}
          ${last ? lastButtons.map((b) => `<button type="button" class="small" data-t="x:${b.id}">${b.label}</button>`).join('') : ''}
          ${last ? (lastButtons.length ? '' : '<button type="button" class="small" data-t="done">Done</button>') : `<button type="button" class="small" data-t="next">${i === 0 ? 'Show me round' : 'Next'}</button>`}
        </span>
      </div>`;
    if (target) target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    place();
    requestAnimationFrame(place);
    (card.querySelector('[data-t="next"], [data-t="done"], [data-t^="x:"]') || card.querySelector('button'))?.focus({ preventScroll: true });
  }

  function place() {
    const vw = innerWidth;
    const vh = innerHeight;
    const pad = 6;
    const gap = 12;
    const cw = Math.min(340, vw - 24);
    card.style.width = `${cw}px`;
    const ch = card.offsetHeight;
    if (!target) {
      hole.style.cssText = 'display:none';
      shade({ left: vw / 2, top: vh / 2, right: vw / 2, bottom: vh / 2 });
      card.style.left = `${(vw - cw) / 2}px`;
      card.style.top = `${Math.max(12, (vh - ch) / 2)}px`;
      return;
    }
    const r = target.getBoundingClientRect();
    const vw0 = document.documentElement.clientWidth;
    const t = { left: Math.max(4, r.left - pad), top: Math.max(4, r.top - pad), right: Math.min(vw0 - 4, r.right + pad), bottom: Math.min(vh - 4, r.bottom + pad) };
    hole.style.cssText = `left:${t.left}px;top:${t.top}px;width:${Math.max(0, t.right - t.left)}px;height:${Math.max(0, t.bottom - t.top)}px;`;
    shade(t);
    const clampX = (x) => Math.min(vw - cw - 12, Math.max(12, x));
    const clampY = (y) => Math.min(vh - ch - 12, Math.max(12, y));
    let x;
    let y;
    if (vw - t.right - gap >= cw + 12) { x = t.right + gap; y = clampY(t.top); }               // right
    else if (t.left - gap >= cw + 12) { x = t.left - gap - cw; y = clampY(t.top); }            // left
    else if (vh - t.bottom - gap >= ch + 12) { x = clampX(t.left); y = t.bottom + gap; }        // below
    else if (t.top - gap >= ch + 12) { x = clampX(t.left); y = t.top - gap - ch; }              // above
    else { x = clampX((vw - cw) / 2); y = vh - ch - 12; }                                        // over it, at the bottom
    card.style.left = `${x}px`;
    card.style.top = `${y}px`;
  }

  // Darken everything round the spotlight: above, below, left and right of it.
  function shade(t) {
    const [a, b, l, r] = shades;
    a.style.cssText = `left:0;top:0;right:0;height:${Math.max(0, t.top)}px;`;
    b.style.cssText = `left:0;top:${t.bottom}px;right:0;bottom:0;`;
    l.style.cssText = `left:0;top:${t.top}px;width:${Math.max(0, t.left)}px;height:${Math.max(0, t.bottom - t.top)}px;`;
    r.style.cssText = `left:${t.right}px;top:${t.top}px;right:0;height:${Math.max(0, t.bottom - t.top)}px;`;
  }

  function key(e) {
    if (e.key === 'Escape') { e.preventDefault(); close('skip'); }
    else if (e.key === 'ArrowRight' && i < steps.length - 1) { e.preventDefault(); show(i + 1); }
    else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); show(i - 1); }
    else if (e.key === 'Tab') {   // keep the keyboard inside the card
      const b = [...card.querySelectorAll('button')];
      const at = b.indexOf(document.activeElement);
      e.preventDefault();
      b[(at + (e.shiftKey ? -1 : 1) + b.length) % b.length]?.focus();
    }
  }

  card.addEventListener('click', (e) => {
    const t = e.target.closest('button')?.dataset.t;
    if (!t) return;
    if (t === 'next') show(i + 1);
    else if (t === 'prev') show(i - 1);
    else if (t === 'done') close('done');
    else if (t === 'skip') close('skip');
    else if (t.startsWith('x:')) close(t.slice(2));
  });
  back.addEventListener('click', () => card.querySelector('[data-t="next"], [data-t="done"], [data-t^="x:"]')?.focus());
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, true);
  document.addEventListener('keydown', key, true);
  open = { close };
  show(0);
}

function el(tag, cls) {
  const e = document.createElement(tag);
  e.className = cls;
  return e;
}
