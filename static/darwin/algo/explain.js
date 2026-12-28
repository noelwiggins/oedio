/* Explainer buttons: a small ⓘ next to a control opens a short card saying what the control does.
   OedioExplain.add(target, text[, {label, inside}]) — target is an element or a selector; the button goes right after it
   (or at the end of it, with inside: true, for headings and captions). OedioExplain.addAll({selector: text, ...}).
   One card is open at a time; it closes on a second tap, a tap elsewhere, or Escape. */
(function () {
  'use strict';
  const css = `
  .ox-btn { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; margin: 0 2px 0 6px;
    border-radius: 50%; border: 1px solid var(--md-sys-color-outline, #8a8f98); background: transparent; color: var(--md-sys-color-on-surface-variant, #c4c7cf);
    font: 600 12px/1 "IBM Plex Serif", Georgia, serif; font-style: italic; cursor: pointer; vertical-align: middle; flex: 0 0 auto;
    text-transform: none; letter-spacing: 0; position: relative; }
  .ox-btn::after { content: ''; position: absolute; inset: -11px; }          /* 44 px touch target */
  .ox-btn:hover { background: color-mix(in srgb, var(--md-sys-color-on-surface, #fff) 8%, transparent); }
  .ox-btn:focus-visible { outline: 2px solid var(--md-sys-color-primary, #9ecaff); outline-offset: 2px; }
  .ox-btn[aria-expanded="true"] { background: var(--md-sys-color-secondary-container, #3b4858); color: var(--md-sys-color-on-secondary-container, #d7e3f7); border-color: transparent; }
  .ox-card { position: absolute; z-index: 60; max-width: min(320px, calc(100vw - 24px)); padding: 12px 16px 14px; border-radius: 12px;
    background: var(--md-sys-color-surface-container-highest, #33363b); color: var(--md-sys-color-on-surface, #e2e2e6);
    box-shadow: 0 2px 6px rgba(0,0,0,.3), 0 6px 20px rgba(0,0,0,.25); font: 400 14px/1.45 "IBM Plex Sans", system-ui, sans-serif;
    text-transform: none; letter-spacing: 0; text-align: left; }
  .ox-card b { display: block; font-weight: 500; margin-bottom: 4px; color: var(--md-sys-color-on-surface, #e2e2e6); }
  .ox-card p { margin: 0; color: var(--md-sys-color-on-surface-variant, #c4c7cf); }
  .ox-card p + p { margin-top: 6px; }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  let open = null, n = 0;
  function close() {
    if (!open) return;
    open.btn.setAttribute('aria-expanded', 'false'); open.card.remove(); open = null;
  }
  function place(btn, card) {
    const Z = window.SSHandy ? SSHandy.zoom() : 1, q = btn.getBoundingClientRect(), w = card.offsetWidth, vw = document.documentElement.clientWidth / (window.SSHandy && Z > 1 ? Z : 1);   // Z: Soundstroll enlarges the page on an unfolded phone
    const r = { left: q.left / Z, top: q.top / Z, width: q.width / Z, bottom: q.bottom / Z }, sx = window.scrollX / Z, sy = window.scrollY / Z;
    let x = r.left + r.width / 2 - 24 + sx; x = Math.max(12 + sx, Math.min(x, sx + vw - w - 12));
    let y = r.bottom + 8 + sy;
    if (r.bottom + card.offsetHeight + 16 > window.innerHeight / Z && r.top > card.offsetHeight + 16) y = r.top - card.offsetHeight - 8 + sy;
    card.style.left = x + 'px'; card.style.top = y + 'px';
  }
  function show(btn, title, text) {
    if (open && open.btn === btn) { close(); return; }
    close();
    const card = document.createElement('div'); card.className = 'ox-card'; card.id = btn.getAttribute('aria-controls'); card.setAttribute('role', 'note');
    const b = document.createElement('b'); b.textContent = title; card.appendChild(b);
    for (const para of String(text).split('\n\n')) { const p = document.createElement('p'); p.textContent = para; card.appendChild(p); }
    document.body.appendChild(card); place(btn, card);
    btn.setAttribute('aria-expanded', 'true'); open = { btn, card };
  }
  document.addEventListener('click', e => { if (open && !open.card.contains(e.target) && !open.btn.contains(e.target)) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { const b = open.btn; close(); b.focus(); } });
  window.addEventListener('resize', () => open && place(open.btn, open.card));

  function labelOf(el) {
    const t = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
    return t.length > 40 ? t.slice(0, 40) + '…' : t;
  }
  function add(target, text, opt = {}) {
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el || !text) return null;
    const title = opt.label || labelOf(el) || 'About this control';
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ox-btn'; btn.textContent = 'i';
    btn.setAttribute('aria-label', 'What does ' + title + ' do?'); btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'ox-card-' + (++n)); btn.title = 'What does this do?';
    btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); show(btn, title, text); });
    if (opt.inside) el.appendChild(btn); else el.insertAdjacentElement('afterend', btn);
    return btn;
  }
  function addAll(map, opt) { for (const [sel, v] of Object.entries(map)) Array.isArray(v) ? add(sel, v[1], Object.assign({ label: v[0] }, opt, v[2])) : add(sel, v, opt); }
  window.OedioExplain = { add, addAll, close };
})();
