/* Analysis views for the rock, punk, krautrock and electronic tabs: the groove (the last bars of drums on a step grid, one
   row per drum, so a motorik beat, a funk loop with ghost notes or a drifting euclidean pattern can be seen) and the
   dynamics (how loud the band is from moment to moment, so loud-quiet-loud, a build or a long climbing solo shows up). */
(function () {
  'use strict';
  const Lab = window.ProcLab, { INK, DIM, FAINT } = Lab.util;
  const ROWS = [[[49, 57, 52], 'Crash'], [[51, 53], 'Ride'], [[42, 44], 'Hat'], [[46], 'Open hat'], [[38, 39, 40], 'Snare, clap'], [[37], 'Rim, metal'], [[45, 48, 41, 43, 47, 50], 'Toms'], [[36, 35], 'Kick'], [[60, 61, 62, 63, 64, 65, 69, 70, 56, 67, 68, 75], 'Hand drums']];
  const at = (S, now) => { const out = []; for (let i = 0; i < S.tl.length && S.tl[i].t <= now; i++) out.push(S.tl[i]); return out; };

  Lab.add({
    id: 'groove', label: 'Groove',
    about: 'The drums of the last two bars on a grid of steps (sixteenths), one row per drum, the dot\'s size its loudness. A rock beat puts the kick on 1 and 3 and the snare on 2 and 4; a motorik beat runs the hats in an unbroken line; a funk loop scatters soft ghost notes on the snare; a euclidean pattern spreads its hits as evenly as it can, and patterns of different lengths drift.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, tl = at(S, now), I = window.Proc.INSTRUMENTS;
      const bars = []; let cur = null, step = 0, meter = 16;
      for (const e of tl) { const v = e.view; if (v && v.beatInBar === 0 && (!cur || step >= (v.meter || 16) - 1)) { cur = { hits: [], n: v.meter || 16 }; bars.push(cur); step = 0; meter = cur.n; } else step++;
        if (!cur) continue; for (const n of e.notes) if (I[n[0]] && I[n[0]].drum) cur.hits.push([step + (n[5] || 0), n[1], n[3]]); }
      const show = bars.slice(-3, -1).length ? bars.slice(-3, -1) : bars.slice(-1); if (!show.length || !show.some(b => b.hits.length)) return 'No drums yet.';
      const used = ROWS.filter(r => show.some(b => b.hits.some(h => r[0].includes(h[1])))), rh = Math.min(40 * sc, (H - 50 * sc) / Math.max(1, used.length));
      const x0 = 120 * sc, cols = show.reduce((a, b) => a + b.n, 0), cw = (W - x0 - 20 * sc) / cols;
      let off = 0; show.forEach((b, bi) => { for (let s = 0; s < b.n; s++) { cx.fillStyle = s % 4 === 0 ? FAINT : 'rgba(127,127,127,.06)'; cx.fillRect(x0 + (off + s) * cw + 1, 20 * sc, cw - 2, used.length * rh); }
        cx.fillStyle = DIM; cx.font = `${Math.round(10 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'left'; cx.fillText(`bar ${bi + 1}`, x0 + off * cw, 14 * sc); off += b.n; });
      used.forEach((r, i) => { const y = 20 * sc + i * rh + rh / 2; cx.fillStyle = INK; cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.font = `${Math.round(11.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(r[1], x0 - 10 * sc, y); });
      off = 0; let n = 0; show.forEach(b => { for (const [s, m, v] of b.hits) { const ri = used.findIndex(r => r[0].includes(m)); if (ri < 0) continue; n++;
        cx.fillStyle = ['#e0a030', '#7ec8e3', '#c7e86a', '#d87a6f', '#b48fd8'][ri % 5]; cx.beginPath(); cx.arc(x0 + (off + s + 0.5) * cw, 20 * sc + ri * rh + rh / 2, Math.max(2, Math.min(cw, rh) * 0.42 * (0.35 + 0.65 * v)), 0, 7); cx.fill(); } off += b.n; });
      return `${n} drum hits in ${show.length} bar${show.length > 1 ? 's' : ''} of ${meter / 4} beats`;
    },
  });

  Lab.add({
    id: 'dynamics', label: 'Dynamics',
    about: 'How loud the band is, second by second, over the last two minutes: the sum of every note\'s loudness. Loud-quiet-loud songs swing between a low verse and a high chorus; a krautrock groove climbs in steps as parts are added; a long solo rises toward its peak; the section names run along the bottom.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, all = at(S, now); if (!all.length) return 'Press Play.'; const span = Math.max(10, Math.min(120, now - all[0].t)), tl = all.filter(e => e.t > now - span);
      const bins = 120, h = new Array(bins).fill(0), marks = []; let lastSec = null;
      for (const e of tl) { const b = Math.min(bins - 1, Math.floor((e.t - (now - span)) / span * bins)); for (const n of e.notes) h[b] += n[3]; const v = e.view; if (v && v.sectionName !== lastSec) { marks.push([b, v.sectionName]); lastSec = v.sectionName; } }
      const sm = h.map((_, i) => (h[Math.max(0, i - 1)] + 2 * h[i] + h[Math.min(bins - 1, i + 1)]) / 4), mx = Math.max(1e-3, ...sm), x = i => 30 * sc + i * (W - 60 * sc) / bins, y = v => H - 50 * sc - v / mx * (H - 90 * sc);
      cx.fillStyle = 'rgba(224,160,48,.25)'; cx.beginPath(); cx.moveTo(x(0), y(0)); sm.forEach((v, i) => cx.lineTo(x(i), y(v))); cx.lineTo(x(bins - 1), y(0)); cx.closePath(); cx.fill();
      cx.strokeStyle = '#e0a030'; cx.lineWidth = 2 * sc; cx.beginPath(); sm.forEach((v, i) => i ? cx.lineTo(x(i), y(v)) : cx.moveTo(x(i), y(v))); cx.stroke();
      cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
      marks.forEach(([b, lab]) => { cx.strokeStyle = FAINT; cx.beginPath(); cx.moveTo(x(b), 20 * sc); cx.lineTo(x(b), H - 40 * sc); cx.stroke(); cx.fillStyle = DIM; cx.save(); cx.translate(x(b) + 3, H - 30 * sc); cx.fillText(lab, 0, 0); cx.restore(); });
      const lo = Math.min(...sm.filter(v => v > 0)), hi = mx;
      cx.fillStyle = INK; cx.fillText('quiet', 6 * sc, H - 52 * sc); cx.fillText('loud', 6 * sc, 44 * sc);
      return `loudest moment ${hi > 0 && lo > 0 ? (hi / lo).toFixed(1) + '× the quietest' : ''}, over the last ${Math.round(Math.min(span, now))} s`;
    },
  });
})();
