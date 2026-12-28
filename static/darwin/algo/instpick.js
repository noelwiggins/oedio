/* InstPick: one instrument chooser for the whole site (the Band panel's "+ Add instrument", the keyboard's screen).
   A panel under the button that opened it (a sheet from the bottom on a phone): a search box, then one section per
   family with a header you open with +. Sections start closed, except the one holding the current choice, so the list
   is a short column of headers rather than a long scroll; typing searches every section at once.
   InstPick.open(anchor, { title, groups: [{ label, items: [{ id, label, note }], open }], current, onPick(id) }) → close() */
(function () {
  'use strict';
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  const CSS = `.ip-scrim{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.18)}
.ip-panel{position:fixed;z-index:9999;display:flex;flex-direction:column;background:var(--md-sys-color-surface-container-high,#23262e);color:var(--md-sys-color-on-surface,#eef0f4);border:1px solid var(--md-sys-color-outline-variant,rgba(255,255,255,.16));border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.45);overflow:hidden;font:15px/1.35 "IBM Plex Sans",system-ui,sans-serif}
.ip-panel.sheet{left:0;right:0;bottom:0;top:auto;width:auto;max-height:78vh;max-height:78dvh;border-radius:20px 20px 0 0;padding-bottom:env(safe-area-inset-bottom)}
.ip-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 6px}
.ip-head b{font-size:16px}
.ip-x{width:36px;height:36px;border-radius:50%;border:0;background:transparent;color:inherit;font-size:22px;cursor:pointer}
.ip-x:hover{background:rgba(127,127,127,.18)}
.ip-q{margin:4px 14px 10px;padding:10px 12px;border-radius:10px;border:1px solid var(--md-sys-color-outline-variant,rgba(255,255,255,.2));background:var(--md-sys-color-surface,#1a1c22);color:inherit;font:inherit}
.ip-body{flex:1 1 auto;min-height:0;overflow-y:auto;padding:0 8px 10px;overscroll-behavior:contain}
.ip-g{border-top:1px solid var(--md-sys-color-outline-variant,rgba(255,255,255,.1))}
.ip-g:first-child{border-top:0}
.ip-h{display:flex;align-items:center;gap:10px;width:100%;min-height:46px;padding:8px 8px;border:0;background:transparent;color:inherit;font:600 15px/1.2 inherit;text-align:left;cursor:pointer;border-radius:10px}
.ip-h:hover{background:rgba(127,127,127,.12)}
.ip-h span{flex:1}
.ip-h small{font-weight:500;opacity:.6;min-width:2em;text-align:right}
.ip-h i{position:relative;width:24px;height:24px;border-radius:50%;background:rgba(127,127,127,.18);flex:none}
.ip-h i::before,.ip-h i::after{content:"";position:absolute;left:6px;right:6px;top:11px;height:2px;background:currentColor;border-radius:1px}
.ip-h i::after{transform:rotate(90deg);transition:transform .15s}
.ip-g.open .ip-h i::after{transform:rotate(0)}
.ip-l{list-style:none;margin:0 0 8px;padding:0 0 0 6px;display:none}
.ip-g.open .ip-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:4px}
.ip-i{display:flex;flex-direction:column;align-items:flex-start;width:100%;min-height:40px;padding:7px 10px;border:1px solid transparent;border-radius:10px;background:rgba(127,127,127,.08);color:inherit;font:inherit;text-align:left;cursor:pointer}
.ip-i:hover,.ip-i:focus-visible{background:rgba(127,127,127,.2)}
.ip-i.cur{border-color:var(--md-sys-color-primary,#e8b931);background:color-mix(in srgb,var(--md-sys-color-primary,#e8b931) 18%,transparent)}
.ip-i small{opacity:.65;font-size:12px}
.ip-none{padding:16px;opacity:.7}
@media (prefers-reduced-motion:reduce){.ip-h i::after{transition:none}}`;
  if (!document.getElementById('ip-css')) { const st = document.createElement('style'); st.id = 'ip-css'; st.textContent = CSS; document.head.appendChild(st); }
  let live = null;
  function close() { if (!live) return; const l = live; live = null; l.panel.remove(); l.scrim.remove(); document.removeEventListener('keydown', l.key, true); window.removeEventListener('resize', l.place); if (l.anchor && l.anchor.focus) l.anchor.focus({ preventScroll: true }); if (l.anchor) l.anchor.setAttribute('aria-expanded', 'false'); }
  function open(anchor, o) {
    close();
    const groups = (o.groups || []).filter(g => g.items && g.items.length), cur = o.current;
    const scrim = document.createElement('div'); scrim.className = 'ip-scrim';
    const panel = document.createElement('div'); panel.className = 'ip-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', o.title || 'Choose an instrument');
    panel.innerHTML = `<div class="ip-head"><b>${esc(o.title || 'Choose an instrument')}</b><button type="button" class="ip-x" aria-label="Close">×</button></div>
      <input type="search" class="ip-q" placeholder="Search ${groups.reduce((a, g) => a + g.items.length, 0)} instruments" aria-label="Search instruments" autocomplete="off">
      <div class="ip-body">${groups.map((g, gi) => { const has = g.items.some(x => x.id === cur), op = g.open || has || groups.length === 1;
        return `<section class="ip-g${op ? ' open' : ''}" data-g="${gi}"><button type="button" class="ip-h" aria-expanded="${op}"><span>${esc(g.label)}</span><small>${g.items.length}</small><i aria-hidden="true"></i></button>
          <ul class="ip-l">${g.items.map(x => `<li><button type="button" class="ip-i${x.id === cur ? ' cur' : ''}" data-id="${esc(x.id)}"${x.id === cur ? ' aria-current="true"' : ''}><span>${esc(x.label)}</span>${x.note ? `<small>${esc(x.note)}</small>` : ''}</button></li>`).join('')}</ul></section>`; }).join('')}
        <p class="ip-none" hidden>Nothing matches.</p></div>`;
    document.body.append(scrim, panel);
    const place = () => {
      if (innerWidth <= 640 || (window.SSHandy && SSHandy.phone())) { panel.classList.add('sheet'); panel.style.cssText = ''; return; }
      panel.classList.remove('sheet'); const r = anchor.getBoundingClientRect(), w = Math.min(440, innerWidth - 16), x = Math.max(8, Math.min(r.left, innerWidth - w - 8));
      const below = innerHeight - r.bottom - 12, above = r.top - 12, up = below < 320 && above > below, h = Math.max(240, Math.min(innerHeight * 0.7, up ? above : below));
      panel.style.cssText = `left:${x}px;width:${w}px;max-height:${h}px;` + (up ? `bottom:${innerHeight - r.top + 6}px` : `top:${r.bottom + 6}px`);
    };
    place();
    const q = panel.querySelector('.ip-q'), body = panel.querySelector('.ip-body');
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    live = { panel, scrim, key, place, anchor }; if (anchor) anchor.setAttribute('aria-expanded', 'true');
    document.addEventListener('keydown', key, true); window.addEventListener('resize', place);
    scrim.addEventListener('pointerdown', e => { e.preventDefault(); close(); });
    panel.addEventListener('click', e => {
      if (e.target.closest('.ip-x')) return close();
      const h = e.target.closest('.ip-h'); if (h) { const s = h.parentElement, on = !s.classList.contains('open'); s.classList.toggle('open', on); h.setAttribute('aria-expanded', String(on)); return; }
      const it = e.target.closest('.ip-i'); if (it) { const id = it.dataset.id; close(); o.onPick && o.onPick(id); }
    });
    q.addEventListener('input', () => {                    // a search opens every section with a match and hides the rest
      const t = q.value.trim().toLowerCase(); let any = false;
      for (const s of body.querySelectorAll('.ip-g')) {
        let n = 0; for (const li of s.querySelectorAll('li')) { const m = !t || li.textContent.toLowerCase().includes(t) || s.querySelector('.ip-h span').textContent.toLowerCase().includes(t); li.hidden = !m; if (m) n++; }
        s.hidden = !n; if (t) { s.classList.toggle('open', n > 0); s.querySelector('.ip-h').setAttribute('aria-expanded', String(n > 0)); } if (n) any = true;
      }
      body.querySelector('.ip-none').hidden = any;
    });
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { const f = [...body.querySelectorAll('.ip-g:not([hidden]) li:not([hidden]) .ip-i')][0]; if (f) { e.preventDefault(); f.click(); } } });
    const c = body.querySelector('.ip-i.cur'); if (c) c.scrollIntoView({ block: 'center' });
    if (innerWidth > 640 && !(window.SSHandy && SSHandy.phone())) q.focus({ preventScroll: true }); else panel.querySelector('.ip-x').focus({ preventScroll: true });
    return close;
  }
  window.InstPick = { open, close };
})();
