/* The analysis panel shared by the process-music tabs: a card of views onto the performance as it plays, built from
   what the player already records (every note with its instrument, part, time and loudness; the state of the score at
   every step; the control changes and the step they were made at). Three views serve every tab (Form, Notes, Pitch);
   each tab adds its own through ProcLab.add() in its lab-*.js file. The card also adds a MusicXML export. Nothing here
   changes what is played. */
(function () {
  'use strict';
  const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const PAL = ['#e8a23a', '#7fb7d9', '#e06f6f', '#6fc2a6', '#b98be0', '#f2d16b', '#d98b4f', '#9ad7e8', '#f0b8d0', '#8fd16f', '#c8b6ff', '#ff9e7a', '#5fa8ff', '#d6c6a8'];
  const BG = '#0a0c0f', INK = 'rgba(255,255,255,.86)', DIM = 'rgba(255,255,255,.55)', FAINT = 'rgba(255,255,255,.08)';
  const nonPitch = I => !I || I.drum || ['edrum', 'kit', 'clap', 'fx', 'env'].includes(I.type);
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const noteName = m => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
  // Krumhansl–Kessler key profiles: how strongly each scale degree is felt to belong to a major or minor key
  const KK = { maj: [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], min: [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17] };
  function corr(a, b) { const n = a.length, ma = a.reduce((x, y) => x + y) / n, mb = b.reduce((x, y) => x + y) / n; let s = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return sa && sb ? s / Math.sqrt(sa * sb) : 0; }
  function keyEstimate(w) {
    if (!w.some(x => x > 0)) return [];
    const out = [];
    for (let k = 0; k < 12; k++) for (const mode of ['maj', 'min']) { const p = KK[mode].map((_, i) => KK[mode][((i - k) % 12 + 12) % 12]); out.push({ pc: k, mode, r: corr(w, p), name: NAMES[k] + (mode === 'maj' ? ' major' : ' minor') }); }
    return out.sort((a, b) => b.r - a.r);
  }

  const Lab = window.ProcLab = {
    panels: [], config: {}, opt: {}, frozen: null, sel: null,
    add(p) { this.panels.push(p); },
    util: { NAMES, PAL, BG, INK, DIM, FAINT, nonPitch, hash, mmss, noteName, keyEstimate, corr },
  };

  // ── the record, flattened: one object per note, in the order the score produced them ──
  let flat = [], flatN = 0, first = null;
  function sync(P) {
    const tl = P.timeline;
    if (tl.length < flatN || (tl.length && tl[0] !== first)) { flat = []; flatN = 0; first = tl[0] || null; Lab.frozen = null; Lab.sel = null; for (const p of Lab.panels) if (p.reset) p.reset(); }
    for (; flatN < tl.length; flatN++) {
      const e = tl[flatN];
      for (const n of e.notes) flat.push({ t: e.t + (n[5] || 0) * e.d, dur: n[2] * e.d, inst: n[0], m: n[1], vel: n[3], part: n[4], i: flatN, e, off: n[5] || 0, len: n[2] });
    }
  }
  // the notes sounding at some point between t0 and t1 (entries are in time order; a note can start a few steps after its entry)
  function notesIn(t0, t1) {
    let lo = 0, hi = flat.length; const T = t0 - 40;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (flat[mid].e.t < T) lo = mid + 1; else hi = mid; }
    const out = []; for (let i = lo; i < flat.length; i++) { const f = flat[i]; if (f.e.t > t1) break; if (f.t <= t1 && f.t + f.dur >= t0) out.push(f); }
    return out;
  }
  function entryAt(tl, t) { let lo = 0, hi = tl.length - 1; if (hi < 0) return -1; if (tl[0].t > t) return -1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (tl[mid].t <= t) lo = mid; else hi = mid - 1; } return lo; }

  // ── shared views ──
  // Form: the performance so far as a strip of sections, one row per aspect, with the control changes under it
  const formCache = { rows: null, n: 0 };
  Lab.add({
    id: 'form', label: 'Form',
    about: 'The whole performance so far, left to right: each row is one aspect of the form (sections, soloists, patterns…) as the score moved through it, and the marks underneath are the controls you changed, at the step they took effect. The white line is now.',
    reset() { formCache.rows = null; formCache.n = 0; },
    draw(cx, W, H, S) {
      const rows = Lab.config.form || [{ label: 'Section', get: v => v.section || v.stage || v.scene || v.piece || '' }];
      if (!formCache.rows) formCache.rows = rows.map(() => []);
      const tl = S.tl, upto = entryAt(tl, S.now);
      for (; formCache.n <= upto && formCache.n < tl.length; formCache.n++) {
        const e = tl[formCache.n];
        rows.forEach((r, k) => { const lab = String(r.get(e.view || {}, e) || ''), segs = formCache.rows[k], last = segs[segs.length - 1];
          if (last && last[2] === lab) last[1] = e.t + e.d; else segs.push([e.t, e.t + e.d, lab]); });
      }
      const sc = W / 1000, t0 = S.start0 ?? 0, span = Math.max(20, (S.now - t0) * 1.04), L = 120 * sc, R = W - 20 * sc, x = t => L + (t - t0) / span * (R - L);
      const top = 26 * sc, rh = Math.min(64 * sc, (H - 120 * sc) / rows.length);
      cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle';
      const segN = [];
      rows.forEach((r, k) => {
        const y = top + k * (rh + 8 * sc);
        cx.fillStyle = DIM; cx.textAlign = 'right'; cx.fillText(r.label, L - 10 * sc, y + rh / 2);
        cx.fillStyle = FAINT; cx.fillRect(L, y, R - L, rh);
        for (const [a, b, lab] of formCache.rows[k]) {
          if (!lab) continue; segN[k] = (segN[k] || 0) + 1;
          const xa = x(a), xb = x(Math.min(b, S.now)), col = (Lab.config.colorOf && Lab.config.colorOf(lab)) || PAL[hash(lab) % PAL.length];
          cx.globalAlpha = 0.42; cx.fillStyle = col; cx.fillRect(xa, y, Math.max(1, xb - xa - 1), rh); cx.globalAlpha = 1;
          cx.fillStyle = col; cx.fillRect(xa, y, Math.max(1, xb - xa - 1), 3 * sc);
          const tw = cx.measureText(lab).width; if (tw + 10 * sc < xb - xa) { cx.fillStyle = INK; cx.textAlign = 'left'; cx.fillText(lab, xa + 5 * sc, y + rh / 2); }
        }
      });
      // control changes
      const yC = top + rows.length * (rh + 8 * sc) + 10 * sc;
      cx.fillStyle = DIM; cx.textAlign = 'right'; cx.fillText('Your changes', L - 10 * sc, yC + 10 * sc);
      let lastX = -1e9, alt = 0, nCh = 0;
      for (const [step, key, val] of S.P.log) {
        const e = tl[step]; if (!e || e.t > S.now) continue; nCh++;
        const xx = x(e.t); cx.strokeStyle = '#7fd1c2'; cx.lineWidth = 1.5 * sc; cx.beginPath(); cx.moveTo(xx, yC); cx.lineTo(xx, yC + 8 * sc); cx.stroke();
        if (xx - lastX > 70 * sc || alt < 2) { if (xx - lastX > 70 * sc) alt = 0; const lab = ctlLabel(key, val, S); cx.fillStyle = '#7fd1c2'; cx.textAlign = 'left'; cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`;
          cx.fillText(lab.length > 22 ? lab.slice(0, 21) + '…' : lab, xx + 3 * sc, yC + (16 + 13 * alt) * sc); alt++; lastX = xx; }
      }
      // time axis and now
      cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM; cx.textAlign = 'center';
      const stepT = [10, 15, 30, 60, 120, 300, 600].find(s => span / s < 9) || 1200, yA = H - 14 * sc;
      for (let s = 0; s <= span; s += stepT) { cx.fillText(mmss(s), x(t0 + s), yA); cx.fillStyle = FAINT; cx.fillRect(x(t0 + s), top, 1, yA - top - 10 * sc); cx.fillStyle = DIM; }
      if (S.start0 !== null) { cx.strokeStyle = '#fff'; cx.lineWidth = 2 * sc; cx.beginPath(); cx.moveTo(x(S.now), top - 6 * sc); cx.lineTo(x(S.now), yA - 10 * sc); cx.stroke(); }
      const nSeg = Math.max(0, ...rows.map((r, k) => segN[k] || 0)), nr = rows.findIndex((r, k) => (segN[k] || 0) === nSeg);
      return S.start0 === null ? 'Press Play: the form is drawn as it unfolds.' : `${mmss(S.now - t0)} played · ${nSeg} part${nSeg === 1 ? '' : 's'} by ${(rows[nr] || rows[0]).label.toLowerCase()} · ${nCh} change${nCh === 1 ? '' : 's'} of the controls`;
    },
  });
  function ctlLabel(key, val, S) {
    if (Lab.config.ctlLabel) { const r = Lab.config.ctlLabel(key, val, S); if (r) return r; }
    const c = (S.cfg.controls || []).find(x => x.key === key), name = c ? c.label : key.startsWith('oct.') ? (S.I[key.slice(4)] || {}).label + ' octave' : key === 'lead' ? 'Lead' : key === 'ens' ? 'Instruments' : key;
    let v = val;
    if (Array.isArray(val)) v = val.length + ' on';
    else if (c && c.options) { const o = c.options.find(o => o[0] === val); if (o) v = o[1]; }
    else if (c && c.fmt) v = c.fmt(val);
    else if (key === 'lead') v = val === 'auto' ? 'Auto' : (S.I[val] || {}).label || val;
    else if (typeof val === 'boolean') v = val ? 'on' : 'off';
    else if (typeof val === 'string' && val.length > 14) v = 'edited';
    return `${name}: ${v}`;
  }

  // Notes: a piano roll of the last seconds (or the moment you clicked)
  Lab.add({
    id: 'roll', label: 'Notes',
    about: 'Every note, pitch up the screen and time across, coloured by instrument; the lead line is outlined in white and drums sit in the strip at the bottom. Click a note to stop the roll there and see what the note is and why the score chose it; "Follow" starts it moving again.',
    options: [{ key: 'win', label: 'Window', choices: [['8', '8 s'], ['20', '20 s'], ['60', '1 min']], def: '8' }],
    draw(cx, W, H, S, o) {
      const sc = W / 1000, win = +o.win, t1 = Lab.frozen ?? S.now, t0 = t1 - win, all = notesIn(t0, t1).filter(f => f.t <= t1);
      const pit = all.filter(f => !nonPitch(S.I[f.inst])), drm = all.filter(f => nonPitch(S.I[f.inst]));
      let lo = 127, hi = 0; for (const f of pit) { lo = Math.min(lo, f.m); hi = Math.max(hi, f.m); }
      if (lo > hi) { lo = 48; hi = 84; } if (hi - lo < 24) { const c = (hi + lo) / 2; lo = Math.floor(c - 12); hi = Math.ceil(c + 12); } lo -= 1; hi += 1;
      const L = 44 * sc, R = W - 10 * sc, top = 30 * sc, dH = drm.length ? H * 0.14 : 0, bot = H - 22 * sc - dH, x = t => L + (t - t0) / win * (R - L), y = m => bot - (m - lo + 0.5) / (hi - lo + 1) * (bot - top), rh = Math.max(2 * sc, (bot - top) / (hi - lo + 1) * 0.8);
      cx.font = `${Math.round(10 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle'; cx.textAlign = 'right';
      for (let m = Math.ceil(lo); m <= hi; m++) if (m % 12 === 0) { cx.fillStyle = FAINT; cx.fillRect(L, y(m), R - L, 1); cx.fillStyle = DIM; cx.fillText('C' + (m / 12 - 1), L - 6 * sc, y(m)); }
      const lead = (S.cfg.lead && S.cfg.lead.parts) || [], boxes = [];
      for (const f of pit) {
        const xa = Math.max(L, x(f.t)), xb = Math.min(R, x(Math.min(t1, f.t + f.dur))); if (xb < L) continue;
        cx.globalAlpha = 0.4 + 0.55 * Math.min(1, f.vel); cx.fillStyle = S.color(f.inst); cx.fillRect(xa, y(f.m) - rh / 2, Math.max(2 * sc, xb - xa), rh); cx.globalAlpha = 1;
        if (lead.includes(f.part)) { cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = 1; cx.strokeRect(xa, y(f.m) - rh / 2, Math.max(2 * sc, xb - xa), rh); }
        if (Lab.sel === f) { cx.strokeStyle = '#fff'; cx.lineWidth = 2.5 * sc; cx.strokeRect(xa - 3 * sc, y(f.m) - rh / 2 - 3 * sc, Math.max(2 * sc, xb - xa) + 6 * sc, rh + 6 * sc); }
        boxes.push([xa, y(f.m) - rh / 2 - 2, Math.max(4 * sc, xb - xa), rh + 4, f]);
      }
      if (drm.length) {
        const y0 = bot + 14 * sc; cx.fillStyle = FAINT; cx.fillRect(L, y0, R - L, dH - 6 * sc); cx.fillStyle = DIM; cx.fillText('drums', L - 6 * sc, y0 + dH / 2);
        const lane = m => m <= 36 ? 3 : m === 38 || m === 40 || m === 37 || m === 39 ? 2 : m === 42 || m === 44 || m === 46 ? 1 : 0;
        for (const f of drm) { const xx = x(f.t); if (xx < L) continue; const yy = y0 + (lane(f.m) + 0.5) / 4 * (dH - 6 * sc); cx.globalAlpha = 0.35 + 0.6 * f.vel; cx.fillStyle = S.color(f.inst); cx.fillRect(xx, yy - 2 * sc, 3 * sc, 4 * sc); boxes.push([xx - 3, yy - 5, 9, 10, f]); }
        cx.globalAlpha = 1;
      }
      // legend
      const seen = [...new Set(all.map(f => f.inst))]; let lx = L; cx.textAlign = 'left'; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`;
      for (const n of seen) { const lab = (S.I[n] || {}).label || n; cx.fillStyle = S.color(n); cx.fillRect(lx, 12 * sc, 10 * sc, 10 * sc); cx.fillStyle = DIM; cx.fillText(lab, lx + 14 * sc, 17 * sc); lx += cx.measureText(lab).width + 30 * sc; if (lx > R - 60 * sc) break; }
      cx.fillStyle = DIM; cx.textAlign = 'center'; cx.fillText(Lab.frozen !== null ? 'stopped at ' + mmss(t1 - (S.start0 || 0)) : 'now', R - 20 * sc, H - 9 * sc);
      this.boxes = boxes;
      return `${pit.length} notes in view${drm.length ? `, ${drm.length} drum strokes` : ''} · range ${noteName(Math.max(lo + 1, 0))}–${noteName(hi - 1)}`;
    },
    click(px, py, W, H, S) {
      if (Lab.frozen === null) Lab.frozen = S.now;
      let best = null, bd = 1e9;
      for (const [x, y, w, h, f] of this.boxes || []) { const dx = px < x ? x - px : px > x + w ? px - x - w : 0, dy = py < y ? y - py : py > y + h ? py - y - h : 0, d = dx + dy; if (d < bd) { bd = d; best = f; } }
      Lab.sel = bd < 14 * W / 1000 ? best : null;
      return Lab.sel ? whyNote(Lab.sel, S) : 'Click a note to see what it is.';
    },
  });
  function whyNote(f, S) {
    const I = S.I[f.inst] || {}, at = f.t - (S.start0 || 0), beats = f.len;
    let s = `<b>${nonPitch(I) ? (Lab.config.drumName ? Lab.config.drumName(f.m) : 'drum key ' + f.m) : noteName(f.m)}</b> on the ${I.label || f.inst}, part “${f.part || '—'}”, at ${mmss(at)} (step ${f.i}${f.off ? ' + ' + (+f.off.toFixed(3)) : ''}), lasting ${+beats.toFixed(2)} step${beats === 1 ? '' : 's'}, loudness ${Math.round(f.vel * 100)}%.`;
    const lead = (S.cfg.lead && S.cfg.lead.parts) || [];
    if (lead.includes(f.part)) s += ' Part of the lead line.';
    if (Lab.config.why) { const w = Lab.config.why(f, S); if (w) s += '<br>' + w; }
    return s;
  }

  // Pitch: the twelve pitch classes as a clock, with how much each has sounded and what sounds now
  Lab.add({
    id: 'pitch', label: 'Pitch',
    about: 'The twelve pitch classes round a circle (in semitone order, or round the circle of fifths). The spokes grow with how long and how loud each has sounded in the window; the lit dots, joined, are the notes sounding now. Under it, the key that best fits the window by the Krumhansl–Kessler key profiles, with how well it fits (r, from −1 to 1). Modal music fills a few neighbouring spokes; chromatic music fills them all.',
    options: [{ key: 'order', label: 'Order', choices: [['chrom', 'Semitones'], ['fifths', 'Fifths']], def: 'fifths' }, { key: 'win', label: 'Window', choices: [['10', '10 s'], ['60', '1 min'], ['all', 'All']], def: '60' }],
    draw(cx, W, H, S, o) {
      const sc = W / 1000, t1 = Lab.frozen ?? S.now, t0 = o.win === 'all' ? -1e9 : t1 - +o.win;
      const w = new Array(12).fill(0), on = new Set();
      for (const f of (o.win === 'all' ? flat : notesIn(t0, t1))) { if (nonPitch(S.I[f.inst]) || f.t > t1) continue; const a = Math.max(t0, f.t), b = Math.min(t1, f.t + f.dur); if (b > a) w[((f.m % 12) + 12) % 12] += (b - a) * (0.3 + f.vel); if (f.t <= t1 && f.t + f.dur > t1) on.add(((f.m % 12) + 12) % 12); }
      const pos = pc => o.order === 'fifths' ? (pc * 7) % 12 : pc, cxm = W * 0.36, cym = H * 0.52, R0 = Math.min(H * 0.36, W * 0.25), mx = Math.max(...w) || 1;
      const P = pc => { const a = pos(pc) / 12 * Math.PI * 2 - Math.PI / 2; return [Math.cos(a), Math.sin(a)]; };
      cx.strokeStyle = FAINT; cx.lineWidth = 1; cx.beginPath(); cx.arc(cxm, cym, R0, 0, Math.PI * 2); cx.stroke();
      for (let pc = 0; pc < 12; pc++) { const [c, s] = P(pc), r = R0 * (0.12 + 0.88 * w[pc] / mx); cx.strokeStyle = PAL[0]; cx.globalAlpha = 0.25 + 0.75 * w[pc] / mx; cx.lineWidth = 9 * sc; cx.beginPath(); cx.moveTo(cxm + c * R0 * 0.1, cym + s * R0 * 0.1); cx.lineTo(cxm + c * r, cym + s * r); cx.stroke(); }
      cx.globalAlpha = 1;
      const lit = [...on].sort((a, b) => pos(a) - pos(b));
      if (lit.length > 1) { cx.strokeStyle = '#7fd1c2'; cx.lineWidth = 2 * sc; cx.beginPath(); lit.forEach((pc, i) => { const [c, s] = P(pc); cx[i ? 'lineTo' : 'moveTo'](cxm + c * R0, cym + s * R0); }); cx.closePath(); cx.stroke(); }
      cx.font = `600 ${Math.round(14 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      for (let pc = 0; pc < 12; pc++) { const [c, s] = P(pc); cx.fillStyle = on.has(pc) ? '#7fd1c2' : '#1d232b'; cx.beginPath(); cx.arc(cxm + c * R0, cym + s * R0, 13 * sc, 0, Math.PI * 2); cx.fill(); cx.fillStyle = on.has(pc) ? '#06120f' : INK; cx.fillText(NAMES[pc], cxm + c * R0, cym + s * R0 + 1); }
      // the key estimate and the share of each pitch class
      const ks = keyEstimate(w), x0 = W * 0.66; cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = `600 ${Math.round(17 * sc)}px "IBM Plex Sans", sans-serif`;
      cx.fillText(ks.length ? ks[0].name : '—', x0, H * 0.2); cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM;
      if (ks.length) { cx.fillText(`best-fitting key, r = ${ks[0].r.toFixed(2)}`, x0, H * 0.2 + 22 * sc); cx.fillText(`then ${ks[1].name} (${ks[1].r.toFixed(2)}), ${ks[2].name} (${ks[2].r.toFixed(2)})`, x0, H * 0.2 + 40 * sc); }
      const tot = w.reduce((a, b) => a + b, 0) || 1, used = w.filter(x => x / tot > 0.01).length;
      cx.fillText(`${used} of 12 pitch classes in use`, x0, H * 0.2 + 64 * sc);
      const bw = (W - 30 * sc - x0) / 12, by = H * 0.82, bh = H * 0.36;
      for (let pc = 0; pc < 12; pc++) { const h = bh * w[pc] / mx; cx.fillStyle = on.has(pc) ? '#7fd1c2' : PAL[0]; cx.globalAlpha = 0.85; cx.fillRect(x0 + pc * bw + 2, by - h, bw - 4, h); cx.globalAlpha = 1; cx.fillStyle = DIM; cx.textAlign = 'center'; cx.font = `${Math.round(10 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(NAMES[pc], x0 + (pc + 0.5) * bw, by + 12 * sc); }
      return ks.length ? `Key estimate for the window: ${ks[0].name} (r = ${ks[0].r.toFixed(2)}) · sounding now: ${lit.map(pc => NAMES[pc]).join(' ') || 'nothing'}` : 'Nothing has sounded in the window yet.';
    },
  });

  // ── MusicXML: the performance as a score, one part per pitched instrument ──
  const STEP = [['C', 0], ['D', -1], ['D', 0], ['E', -1], ['E', 0], ['F', 0], ['F', 1], ['G', 0], ['A', -1], ['A', 0], ['B', -1], ['B', 0]];
  const DUR = [[16, 'whole', 0], [12, 'half', 1], [8, 'half', 0], [6, 'quarter', 1], [4, 'quarter', 0], [3, 'eighth', 1], [2, 'eighth', 0], [1, '16th', 0]];
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function pitchXML(m) { const [st, al] = STEP[((m % 12) + 12) % 12]; return `<pitch><step>${st}</step>${al ? `<alter>${al}</alter>` : ''}<octave>${Math.floor(m / 12) - 1}</octave></pitch>`; }
  function musicXML(P, cfg) {
    const conf = Lab.config, tl = P.timeline, I = P.INSTRUMENTS, q = conf.quarter || 4, DIV = 4, MEAS = 16;
    const parts = {}, harm = [];
    tl.forEach((e, i) => {
      if (conf.harmony) { const h = conf.harmony(e, i); if (h) harm.push([Math.round(i / q * DIV), h]); }
      for (const n of e.notes) {
        const inst = n[0]; if (nonPitch(I[inst])) continue;
        let off = n[5] || 0; if (conf.swing) { const fr = off - Math.floor(off); if (fr > 0.55 && fr < 0.8) off = Math.floor(off) + 0.5; }   // swung eighths written straight, as jazz is notated
        (parts[inst] = parts[inst] || []).push([Math.round((i + off) / q * DIV), Math.max(1, Math.round(n[2] / q * DIV)), n[1]]);
      }
    });
    const order = cfg.instruments.filter(n => parts[n]); if (!order.length) return null;
    const measures = {}; let nMeas = 1;
    for (const inst of order) {
      const ev = parts[inst].sort((a, b) => a[0] - b[0] || a[2] - b[2]), groups = [];
      for (const [on, d, m] of ev) { const g = groups[groups.length - 1]; if (g && g.on === on) { if (!g.ms.includes(m)) g.ms.push(m); g.d = Math.min(g.d, d); } else groups.push({ on, d, ms: [m] }); }
      const M = measures[inst] = [];
      const put = (start, len, ms) => {                    // split at bar lines and into written note values, tied
        let tieIn = false;
        while (len > 0) {
          const mi = Math.floor(start / MEAS), room = (mi + 1) * MEAS - start; let piece = Math.min(len, room);
          while (piece > 0) {
            const [d, type, dot] = DUR.find(x => x[0] <= piece), more = len - d > 0;
            (M[mi] = M[mi] || []).push(ms ? ms.map((m, k) => `<note>${k ? '<chord/>' : ''}${pitchXML(m)}<duration>${d}</duration>${tieIn ? '<tie type="stop"/>' : ''}${more ? '<tie type="start"/>' : ''}<voice>1</voice><type>${type}</type>${dot ? '<dot/>' : ''}${tieIn || more ? `<notations>${tieIn ? '<tied type="stop"/>' : ''}${more ? '<tied type="start"/>' : ''}</notations>` : ''}</note>`).join('')
              : `<note><rest/><duration>${d}</duration><voice>1</voice><type>${type}</type>${dot ? '<dot/>' : ''}</note>`);
            start += d; len -= d; piece -= d; tieIn = true;
          }
          nMeas = Math.max(nMeas, mi + 1);
        }
      };
      let cur = 0;
      groups.forEach((g, k) => { const next = groups[k + 1], d = Math.min(g.d, next ? next.on - g.on : g.d); if (g.on > cur) put(cur, g.on - cur, null); put(g.on, d, g.ms); cur = g.on + d; });
      M.cur = cur;
    }
    const tempo = Math.round(60 / ((tl[0] ? tl[0].d : 0.5) * q));
    const title = (conf.title && conf.title(P)) || cfg.name;
    let xml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n<score-partwise version="4.0"><work><work-title>${esc(title)}</work-title></work><identification><creator type="composer">${esc(cfg.name)} (written by rule, seed ${P.settings().seed})</creator><rights>© ${new Date().getFullYear()} Noel Wiggins. All rights reserved.</rights><encoding><software>Oedio DARWIN</software><encoding-date>${new Date().toISOString().slice(0, 10)}</encoding-date></encoding></identification><part-list>`;
    order.forEach((n, i) => { xml += `<score-part id="P${i + 1}"><part-name>${esc(I[n].label)}</part-name></score-part>`; });
    xml += '</part-list>';
    order.forEach((n, i) => {
      const M = measures[n], ms = parts[n].map(x => x[2]).sort((a, b) => a - b), low = ms[Math.floor(ms.length / 2)] < 57;
      // rests to the end of the last bar
      const end = nMeas * MEAS; if (M.cur < end) { const fill = []; let s = M.cur, l = end - M.cur; while (l > 0) { const mi = Math.floor(s / MEAS), room = (mi + 1) * MEAS - s, piece = Math.min(l, room); fill.push([s, piece]); s += piece; l -= piece; }
        for (const [s0, l0] of fill) { let s = s0, l = l0; while (l > 0) { const [d, type, dot] = DUR.find(x => x[0] <= l); const mi = Math.floor(s / MEAS); (M[mi] = M[mi] || []).push(d === 16 ? `<note><rest measure="yes"/><duration>16</duration><voice>1</voice></note>` : `<note><rest/><duration>${d}</duration><voice>1</voice><type>${type}</type>${dot ? '<dot/>' : ''}</note>`); s += d; l -= d; } } }
      xml += `<part id="P${i + 1}">`;
      for (let mi = 0; mi < nMeas; mi++) {
        xml += `<measure number="${mi + 1}">`;
        if (mi === 0) {
          xml += `<attributes><divisions>${DIV}</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>${low ? 'F' : 'G'}</sign><line>${low ? 4 : 2}</line></clef></attributes>`;
          if (i === 0) xml += `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${tempo}</per-minute></metronome></direction-type><sound tempo="${tempo}"/></direction>`;
        }
        if (i === 0) for (const [pos, h] of harm) if (Math.floor(pos / MEAS) === mi) xml += harmonyXML(h, pos % MEAS);
        xml += (M[mi] || []).join('') + '</measure>';
      }
      xml += '</part>';
    });
    return xml + '</score-partwise>\n';
  }
  const KIND = { maj7: ['major-seventh', 'maj7'], '6': ['major-sixth', '6'], '': ['major', ''], 'maj7♯11': ['major-seventh', 'maj7#11'], m7: ['minor-seventh', 'm7'], m6: ['minor-sixth', 'm6'], m: ['minor', 'm'], 'm7♭5': ['half-diminished', 'm7b5'], dim7: ['diminished-seventh', 'dim7'], 'm(maj7)': ['major-minor', 'm(maj7)'], '7': ['dominant', '7'], '7♭9': ['dominant', '7b9'], '7♯11': ['dominant', '7#11'], '7alt': ['dominant', '7alt'], sus: ['suspended-fourth', '7sus4'] };
  function harmonyXML(c, offset) {
    const [st, al] = STEP[c.root], q = c.sym.replace(/^[A-G][♭♯]?/, '').replace(/\/.*$/, ''), [kind, text] = KIND[q] || ['dominant', q];
    let x = `<harmony><root><root-step>${st}</root-step>${al ? `<root-alter>${al}</root-alter>` : ''}</root><kind text="${esc(text)}">${kind}</kind>`;
    if (c.bass !== c.root) { const [bs, ba] = STEP[c.bass]; x += `<bass><bass-step>${bs}</bass-step>${ba ? `<bass-alter>${ba}</bass-alter>` : ''}</bass>`; }
    return x + (offset ? `<offset>${offset}</offset>` : '') + '</harmony>';
  }
  Lab.musicXML = musicXML;

  // ── the card ──
  function init() {
    const P = window.ProcPlayer, card = document.getElementById('pr-lab'); if (!P || !card) return;
    const cfg = P.cfg, $ = s => card.querySelector(s), tabs = $('.lab-tabs'), opts = $('.lab-opts'), cv = $('canvas'), cx = cv.getContext('2d');
    const colorOf = {}; cfg.instruments.forEach((n, i) => { colorOf[n] = PAL[i % PAL.length]; });
    Object.assign(colorOf, Lab.config.colors || {});
    let cur = null, visible = true;
    const panelsNow = () => Lab.panels.filter(p => !p.when || p.when(P.settings()));
    function buildTabs() {
      const list = panelsNow(); if (!list.includes(cur)) cur = list[0];
      tabs.innerHTML = '';
      for (const p of list) { const b = document.createElement('button'); b.type = 'button'; b.className = 'lab-tab' + (p === cur ? ' on' : ''); b.textContent = p.label; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', p === cur); b.addEventListener('click', () => { cur = p; Lab.frozen = null; Lab.sel = null; $('#lab-note').hidden = true; buildTabs(); }); tabs.appendChild(b); }
      opts.innerHTML = '';
      for (const op of cur.options || []) {
        const o = Lab.opt[cur.id] = Lab.opt[cur.id] || {}; if (o[op.key] === undefined) o[op.key] = op.def;
        const g = document.createElement('div'); g.className = 'lab-seg'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', op.label);
        for (const [v, lab] of op.choices) { const b = document.createElement('button'); b.type = 'button'; b.textContent = lab; b.className = o[op.key] === v ? 'on' : ''; b.addEventListener('click', () => { o[op.key] = v; buildTabs(); }); g.appendChild(b); }
        opts.appendChild(g);
      }
      $('#lab-about').textContent = cur.about || '';
    }
    buildTabs();
    let lastKey = ''; setInterval(() => { const k = panelsNow().map(p => p.id).join(); if (k !== lastKey) { lastKey = k; buildTabs(); } }, 700);
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(cv);
    const state = () => {
      const kit = P.kit, now = kit ? kit.ctx.currentTime : 0;
      return { P, cfg, now, start0: P.start0, tl: P.timeline, flat, settings: P.settings(), I: P.INSTRUMENTS, notesIn, entryAt: t => entryAt(P.timeline, t), color: n => colorOf[n] || PAL[hash(n) % PAL.length], playing: P.playing };
    };
    let skip = 0;
    function frame() {
      requestAnimationFrame(frame);
      if (!visible || document.hidden || (skip++ & 1)) return;
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
      sync(P); const S = state();
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = BG; cx.fillRect(0, 0, cv.width, cv.height); cx.textBaseline = 'alphabetic'; cx.lineWidth = 1; cx.globalAlpha = 1;
      let cap = '';
      try { cap = cur.draw(cx, cv.width, cv.height, S, Lab.opt[cur.id] || {}) || ''; } catch (er) { cap = ''; console.error('analysis panel', cur.id, er); }
      cx.globalAlpha = 1;
      const capEl = $('#lab-cap'); if (capEl.textContent !== cap) capEl.textContent = cap;
    }
    requestAnimationFrame(frame);
    cv.addEventListener('pointerdown', e => {
      if (!cur.click) return;
      const r = cv.getBoundingClientRect(), k = cv.width / r.width; sync(P);
      const html = cur.click((e.clientX - r.left) * k, (e.clientY - r.top) * k, cv.width, cv.height, state(), Lab.opt[cur.id] || {});
      if (html) { $('#lab-note-text').innerHTML = html; $('#lab-note').hidden = false; }
    });
    $('#lab-follow').addEventListener('click', () => { Lab.frozen = null; Lab.sel = null; $('#lab-note').hidden = true; });
    // MusicXML next to the MIDI button
    const midi = document.getElementById('pr-midi');
    if (midi) {
      const b = document.createElement('button'); b.className = 'btn tonal'; b.id = 'pr-xml'; b.textContent = 'MusicXML'; midi.after(b);
      b.addEventListener('click', () => {
        const xml = musicXML(P, cfg); if (!xml) { b.textContent = 'Nothing played yet'; setTimeout(() => { b.textContent = 'MusicXML'; }, 1600); return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([xml], { type: 'application/vnd.recordare.musicxml+xml' })); a.download = `${cfg.name}-${P.settings().seed}.musicxml`; document.body.appendChild(a); a.click(); a.remove();
      });
      if (window.OedioExplain) window.OedioExplain.add(b, 'Downloads everything played so far as a MusicXML score, one part per pitched instrument (drums are left out), to open in MuseScore, Sibelius, Finale or Dorico, or to study with music21. Notes are written in 4/4 to the nearest sixteenth, tied across bar lines; where a part plays several notes at once they are written as chords and a note that is still sounding when the next begins is shortened to meet it. Swung eighths are written straight, as jazz is notated, and the jazz tabs write the chord symbols above the lead part.' + (Lab.config.xmlNote ? ' ' + Lab.config.xmlNote : ''), { label: 'MusicXML' });
    }
    if (window.OedioExplain) window.OedioExplain.add($('h3'), 'Views onto the performance as it plays, for listening analytically: the form so far, the notes, the pitch content and key, and views particular to this music. They are drawn from the notes the score has actually played (nothing is assumed), and they change nothing in the performance.', { label: 'Analysis' });
  }
  window.addEventListener('load', init);
})();
