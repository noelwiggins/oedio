/* Expand: more variety from a piece's own material, in three steps, shared by both players (proc/core.js and glass/ui.js).
   Only pitch classes the piece has just played are used (a slowly fading count of them), and every choice comes from a hash
   of the step and the seed, so a performance with Expand replays exactly.
     1  ornaments (passing notes, turns) and soft echoes of the tune a beat and a half later
     2  + octave leaps, repeated-note figures, a harmony a third or sixth under the tune
     3  + a phasing copy of the line that slips further behind every two bars (Reich's technique), a pedal note at bar
        starts, a little air in the inner parts
   Expand.make(o) → function (notes, view, d) → notes, where notes are [inst, midi, len, vel, part, off, …] in steps and
   o = { seed() → [seed, variant], step() → score step, level() → 0..3, pitched(inst), range(inst) → [lo, hi],
         pan: index of the pan slot or null, skip(note) → leave alone (an added instrument) } */
(function () {
  'use strict';
  function make(o) {
    const st = { step: -1, pcs: new Float32Array(12), last: null, max: 1 };
    const has = m => { const v = st.pcs[((Math.round(m) % 12) + 12) % 12]; return v > 0.6 && v >= 0.3 * st.max; };   // in use now, not only a while ago
    const hash = (a, b) => { const [sd, v] = o.seed(); let h = (a * 2654435761 ^ b * 2246822519 ^ sd * 3266489917 ^ v * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
    const scaleStep = (m, dir) => { for (let k = 1; k <= 7; k++) if (has(m + dir * k)) return m + dir * k; return m; };   // the next pitch up or down the piece has been using
    const third = (m, dir) => { const a = scaleStep(m, dir), b = scaleStep(a, dir); return b !== m ? b : a; };          // two of its steps away
    return function (notes, view, d) {
      const L = Math.max(0, Math.min(3, o.level() | 0)); if (!L) return notes;
      const now = o.step(); if (now < st.step) { st.pcs.fill(0); st.last = null; } st.step = now;
      const tones = notes.filter(n => !o.skip(n) && o.pitched(n[0]));
      for (let i = 0; i < 12; i++) st.pcs[i] *= 0.94; for (const n of tones) st.pcs[((Math.round(n[1]) % 12) + 12) % 12] += 1; st.max = Math.max(...st.pcs);   // a short memory: it follows chord changes
      if (!tones.length) return notes;
      const unit = (view && view.unit) || Math.max(1, Math.round(0.5 / (d || 0.125))), out = notes.slice(), P = o.pan;
      const groups = {}; for (const n of tones) { const k = Math.round((n[5] || 0) * 50); (groups[k] = groups[k] || []).push(n); }
      const tops = Object.values(groups).map(g => g.reduce((a, b) => b[1] > a[1] ? b : a));
      const fit = (n, m) => { const r = o.range(n[0]) || [24, 100]; while (m < r[0]) m += 12; while (m > r[1]) m -= 12; return m; };
      const add = (n, m, off, len, vel, pan) => { if (!has(m)) return; const x = n.slice(); x[1] = fit(n, m); x[5] = Math.max(0, off); x[2] = Math.max(0.25, len);
        x[3] = Math.max(0.05, Math.min(1, vel)); if (P !== null && P !== undefined && pan !== undefined) x[P] = pan; x[4] = 'x:' + (n[4] ?? ''); out.push(x); };
      const panOf = n => (P !== null && P !== undefined ? n[P] || 0 : 0);
      tops.forEach((n, i) => {
        const off = n[5] || 0, len = Math.max(0.5, n[2] || 1), u = k => hash(now * 31 + i, k);
        if (st.last !== null && Math.abs(n[1] - st.last) >= 3 && u(1) < 0.35) add(n, scaleStep(st.last, n[1] > st.last ? 1 : -1), off - Math.min(0.5, len / 2), Math.min(0.5, len / 2), n[3] * 0.7);
        if (len >= 2 && u(2) < 0.3) { const h = len / 4; add(n, scaleStep(n[1], 1), off + h, h, n[3] * 0.65); add(n, scaleStep(n[1], -1), off + 2 * h, h, n[3] * 0.6); add(n, n[1], off + 3 * h, h, n[3] * 0.7); }
        if (u(3) < 0.3) add(n, n[1], off + 1.5 * unit, len, n[3] * 0.42, -panOf(n) || 0.45);
        if (L >= 2) {
          if (u(4) < 0.16) { const k = out.indexOf(n); if (k >= 0) { const x = n.slice(); x[1] = fit(n, n[1] + (u(5) < 0.5 ? 12 : -12)); out[k] = x; } }
          if (len <= 2 && u(6) < 0.22) add(n, n[1], off + len / 2, len / 2, n[3] * 0.75);
          if (u(7) < 0.28) add(n, u(8) < 0.4 ? third(n[1], 1) - 12 : third(n[1], -1), off, len, n[3] * 0.55);
        }
        if (L >= 3) { const drift = (Math.floor(now / (unit * 8)) % 8) * unit / 4; if (drift > 0) add(n, n[1], off + drift, len, n[3] * 0.4, panOf(n) > 0 ? -0.6 : 0.6); }
        st.last = n[1];
      });
      if (L >= 3) {
        if (now % (unit * 4) === 0 && hash(now, 9) < 0.7) {
          let pc = 0; for (let i = 1; i < 12; i++) if (st.pcs[i] > st.pcs[pc]) pc = i;
          const low = tones.reduce((a, b) => b[1] < a[1] ? b : a); add(low, 36 + pc, 0, unit * 4, 0.45);
        }
        for (let i = out.length - 1; i >= 0; i--) { const n = out[i]; if (tones.includes(n) && !tops.includes(n) && hash(now * 7 + i, 10) < 0.12) out.splice(i, 1); }
      }
      return out;
    };
  }
  window.Expand = { make };
})();
