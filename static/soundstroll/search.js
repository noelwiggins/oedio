/* Soundstroll search: every artist record scored against the words typed. A word counts if it starts a word in a field
   (name, genres, techniques, moods, instruments, country, years, blurb), appears inside one, or is one typo away from a
   word there; fields weigh differently (a name match beats a blurb match). Every typed word must match somewhere.
   Runs in the browser over the catalogue (a few hundred records are instant); the header box shows the top five. */
(function () {
  'use strict';
  const CAT = window.SS_CATALOG || [], BASE = document.body.dataset.base || '';
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s-]/g, ' ');
  const FIELDS = [['name', 6], ['genres', 3.5], ['techniques', 3.5], ['moods', 2.5], ['instruments', 2.5], ['country', 1.5], ['years', 1.5], ['blurb', 1]];
  const decadesOf = a => { const m = String(a.years).match(/(\d{4})\D+(\d{4})?/); const lo = m ? +m[1] : 0, hi = m && m[2] ? +m[2] : lo + 9; const out = []; for (let d = Math.floor(lo / 10) * 10; d <= hi; d += 10) out.push(d + 's'); return out; };
  const IDX = CAT.map(a => ({ a, f: FIELDS.map(([k, w]) => { const v = Array.isArray(a[k]) ? a[k].join(' ') : a[k] || ''; const words = norm(v).split(/[\s-]+/).filter(Boolean); return { k, w, text: norm(v), words }; }), decades: decadesOf(a) }));
  function near(a, b) {                                     // at most one edit apart (for words of 4+ letters)
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  function score(rec, toks) {
    let total = 0; const hits = new Set();
    for (const t of toks) {
      let best = 0, where = null;
      for (const F of rec.f) {
        let s = 0;
        if (F.words.some(w => w.startsWith(t))) s = F.w; else if (F.text.includes(t)) s = F.w * 0.55; else if (t.length >= 4 && F.words.some(w => near(w.slice(0, t.length + 1), t) || near(w, t))) s = F.w * 0.4;
        if (s > best) { best = s; where = F.k; }
      }
      if (rec.decades.some(d => d.startsWith(t))) { if (2 > best) { best = 2; where = 'years'; } }
      if (!best) return null;
      total += best; hits.add(t);
    }
    return total;
  }
  function search(q, filters) {
    const toks = norm(q).split(/\s+/).filter(Boolean);
    const out = [];
    for (const r of IDX) {
      if (filters) { let ok = true; for (const [k, vals] of Object.entries(filters)) { if (!vals.size) continue; const have = k === 'decades' ? r.decades : r.a[k] || []; if (![...vals].every(v => have.includes(v))) { ok = false; break; } } if (!ok) continue; }
      const s = toks.length ? score(r, toks) : 1;
      if (s !== null) out.push({ a: r.a, s, decades: r.decades });
    }
    return out.sort((x, y) => y.s - x.s || x.a.name.localeCompare(y.a.name));
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const playUrl = a => `${BASE}/play/${a.slug}`;
  function card(a, toks) {
    const tags = [...a.genres.slice(0, 2), ...a.techniques.slice(0, 3)];
    const hit = t => toks && toks.some(k => norm(t).split(/\s+/).some(w => w.startsWith(k)));
    return `<a class="acard" href="${playUrl(a)}" style="--c:${a.color}"><div class="top"><i class="ball" style="--c:${a.color}"></i><div><b>${esc(a.name)}</b><small>${esc(a.years)} · ${esc(a.country)}</small></div></div><p>${esc(a.blurb)}</p><div class="tags">${tags.map(t => `<span class="${hit(t) ? 'hit' : ''}">${esc(t)}</span>`).join('')}</div></a>`;
  }
  window.SS = { search, card, esc, norm, playUrl, CAT, decadesOf };

  // the header box (and any [data-suggest] input): the five best as you type; Enter opens the full results
  document.querySelectorAll('input[data-suggest]').forEach(inp => {
    const box = inp.parentElement.querySelector('.ss-suggest'); let sel = -1, rows = [];
    const draw = () => {
      const q = inp.value.trim(); if (!q) { box.hidden = true; return; }
      rows = search(q).slice(0, 5); sel = -1;
      box.innerHTML = rows.map((r, i) => `<a href="${playUrl(r.a)}" data-i="${i}"><i class="ball" style="--c:${r.a.color}"></i><span>${esc(r.a.name)}<small>${esc(r.a.genres.slice(0, 2).join(', '))}</small></span></a>`).join('') +
        `<a class="all" href="${BASE}/artists?q=${encodeURIComponent(q)}">${rows.length ? 'See all results' : 'No artist matches yet. Browse all artists'}</a>`;
      box.hidden = false;
    };
    inp.addEventListener('input', draw);
    inp.addEventListener('focus', draw);
    inp.addEventListener('keydown', e => {
      const links = [...box.querySelectorAll('a')]; if (box.hidden || !links.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length; links.forEach((l, i) => l.classList.toggle('on', i === sel)); }
      else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); location.href = links[sel].href; }
      else if (e.key === 'Escape') box.hidden = true;
    });
    document.addEventListener('click', e => { if (!inp.parentElement.contains(e.target)) box.hidden = true; });
  });
})();
