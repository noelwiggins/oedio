/* Analysis views for AlgoRiley: In C as a tracker of where each player is in the book of patterns, the time-lag
   accumulator as the saxophone line with its echoes stacked, and New Albion's just intonation in cents. */
(function () {
  'use strict';
  const Lab = window.ProcLab, { NAMES, PAL, INK, DIM, FAINT, mmss, noteName } = Lab.util;
  const PIECE = { inc: 'In C', rainbow: 'Time-lag', albion: 'New Albion' };
  const LAGS = [3.1, 4.9], FB = 0.62;                       // the two tape loops of the accumulator (core Kit.accumulate)
  const JI = [[1, 1], [16, 15], [9, 8], [6, 5], [5, 4], [4, 3], [45, 32], [3, 2], [8, 5], [5, 3], [9, 5], [15, 8]];
  const last = S => { const i = S.entryAt(Lab.frozen ?? S.now); return i >= 0 ? S.tl[i] : null; };
  Lab.config = {
    quarter: 2,
    form: [
      { label: 'Process', get: v => PIECE[v.piece] || '' },
      { label: 'Where', get: v => v.piece === 'inc' ? `patterns ${v.lo + 1}–${v.hi + 1}` : v.piece === 'rainbow' ? v.mode : v.piece === 'albion' ? 'chord on ' + NAMES[v.chord[0] % 12] : '' },
    ],
    why(f) {
      const v = f.e.view;
      if (v.piece === 'inc') { if (f.part === 'pulse') return 'The pulse: the high C on every eighth note that keeps the ensemble together.'; const p = +f.part.slice(1), pl = v.players[p]; return pl ? `Player ${p + 1} (${(window.Proc.INSTRUMENTS[pl.inst] || {}).label}) playing pattern ${pl.idx + 1} of ${v.book.length}. The ensemble now spans patterns ${v.lo + 1} to ${v.hi + 1}.` : ''; }
      if (v.piece === 'rainbow') return f.part === 'sax' ? `The saxophone line, in ${v.mode}. It goes into two tape loops, returning after ${LAGS[0]} s and ${LAGS[1]} s and again and again, a little fainter each time (×${FB}), so each phrase becomes a canon with itself.` : f.part === 'ostinato' ? `The organ ostinato: ${v.ost.length} notes of ${v.mode}, one of which changes every 24 beats.` : f.part === 'drone' ? 'The drone: the tonic and fifth, held.' : '';
      if (v.piece === 'albion') { const pc = ((f.m - v.tonic) % 12 + 12) % 12, [a, b] = JI[pc]; return `${v.just ? 'Just-tuned' : 'Equal-tempered'}: the ${a}/${b} above ${NAMES[v.tonic % 12]}${v.just ? `, ${cents(pc) >= 0 ? '+' : ''}${cents(pc).toFixed(1)} cents from equal temperament` : ''}.`; }
      return '';
    },
  };
  const cents = pc => 1200 * Math.log2(JI[pc][0] / JI[pc][1]) - 100 * pc;

  // ── In C: the tracker ──
  const tr = { n: 0, pts: [] };
  Lab.add({
    id: 'inc', label: 'In C tracker', when: s => s.piece === 'inc',
    reset() { tr.n = 0; tr.pts = []; },
    about: 'Each line is one player working through the book of patterns over the performance: flat while they repeat a pattern, a step up when they move on; dotted while resting. The shaded band at the right is the spread of the ensemble now (Riley asks the players to stay within a few patterns of each other), so you can watch the band spread out and pull together. The list gives each player\'s pattern now.',
    draw(cx, W, H, S) {
      const tl = S.tl, upto = S.entryAt(S.now), sc = W / 1000;
      for (; tr.n <= upto && tr.n < tl.length; tr.n++) { const v = tl[tr.n].view; if (v && v.piece === 'inc') tr.pts.push([tl[tr.n].t, v.players.map(p => p.done ? -1 : p.rest ? -p.idx - 2 : p.idx), v.book.length, v.players.map(p => p.inst)]); }
      if (!tr.pts.length) return 'Press Play with In C chosen.';
      const t0 = tr.pts[0][0], span = Math.max(30, S.now - t0), Nb = tr.pts[tr.pts.length - 1][2], hiAll = Math.max(...tr.pts[tr.pts.length - 1][1].map(v => v < -1 ? -v - 2 : v)), N = Math.min(Nb, Math.max(10, Math.ceil((hiAll + 6) / 5) * 5)), x0 = 50 * sc, w = W * 0.7 - x0, y0 = 20 * sc, h = H - 50 * sc;
      const X = t => x0 + (t - t0) / span * w, Y = i => y0 + h - (i + 0.5) / N * h;
      for (let i = 0; i < N; i += 5) { cx.fillStyle = FAINT; cx.fillRect(x0, Y(i), w, 1); cx.fillStyle = DIM; cx.font = `${Math.round(10 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.fillText(i + 1, x0 - 6 * sc, Y(i)); }
      const lastP = tr.pts[tr.pts.length - 1], np = lastP[1].length;
      for (let p = 0; p < np; p++) {
        cx.strokeStyle = S.color(lastP[3][p]); cx.lineWidth = 2 * sc; cx.globalAlpha = 0.85;
        let prev = null; const stride = Math.max(1, Math.floor(tr.pts.length / 1500));
        for (let k = 0; k < tr.pts.length; k += stride) { const [t, ids] = tr.pts[k]; const v = ids[p]; if (v === undefined || v === -1) { prev = null; continue; } const rest = v < -1, idx = rest ? -v - 2 : v; cx.setLineDash(rest ? [3 * sc, 3 * sc] : []);
          if (prev) { cx.beginPath(); cx.moveTo(X(prev[0]), Y(prev[1])); cx.lineTo(X(t), Y(prev[1])); cx.lineTo(X(t), Y(idx)); cx.stroke(); } prev = [t, idx]; }
        cx.setLineDash([]); cx.globalAlpha = 1;
      }
      const ids = lastP[1].filter(v => v !== -1).map(v => v < -1 ? -v - 2 : v), lo = Math.min(...ids), hi = Math.max(...ids);
      if (ids.length) { cx.fillStyle = 'rgba(232,162,58,.18)'; cx.fillRect(X(S.now) - 6 * sc, Y(hi) - h / N / 2, 12 * sc, (hi - lo + 1) * h / N); }
      // the list
      const lx = W * 0.74; cx.textAlign = 'left'; cx.font = `${Math.round(11.5 * sc)}px "IBM Plex Sans", sans-serif`;
      lastP[1].forEach((v, p) => { const yy = 26 * sc + p * Math.min(26 * sc, (H - 40 * sc) / np), inst = lastP[3][p]; cx.fillStyle = S.color(inst); cx.fillRect(lx, yy - 5 * sc, 10 * sc, 10 * sc); cx.fillStyle = INK;
        cx.fillText(`Player ${p + 1} · ${(S.I[inst] || {}).label}: ${v === -1 ? 'finished' : v < -1 ? `pattern ${-v - 1} (resting)` : `pattern ${v + 1}`}`, lx + 16 * sc, yy); });
      return ids.length ? `${np} players across patterns ${lo + 1}–${hi + 1} of ${Nb} (spread ${hi - lo}) · ${mmss(S.now - t0)}` : 'All players have finished.';
    },
  });

  // ── Time-lag: the line and its echoes ──
  Lab.add({
    id: 'lag', label: 'Time-lag', when: s => s.piece === 'rainbow',
    options: [{ key: 'win', label: 'Window', choices: [['20', '20 s'], ['40', '40 s']], def: '20' }],
    about: 'The time-lag accumulator: the saxophone line (top) goes into two tape loops, one returning it after 3.1 seconds and one after 4.9, each feeding back into itself, so every phrase comes round again and again, fainter each time (here to the fourth return). The rows show the line and the returns of each loop; the curve at the bottom is how many copies are sounding at once, weighted by loudness: the accumulation that turns one improviser into a canon.',
    draw(cx, W, H, S, o) {
      const sc = W / 1000, win = +o.win, t1 = Lab.frozen ?? S.now, t0 = t1 - win, src = S.notesIn(t0 - LAGS[1] * 4, t1).filter(f => f.part === 'sax' && f.t <= t1);
      const rows = [['the line', 0, 1]]; for (const T of LAGS) for (let k = 1; k <= 4; k++) rows.push([`${T} s loop, return ${k}`, T * k, Math.pow(FB, k - 1)]);
      const x0 = 150 * sc, w = W - 20 * sc - x0, rh = (H * 0.72 - 20 * sc) / rows.length, X = t => x0 + (t - t0) / win * w;
      const ms = src.map(f => f.m), lo = Math.min(...ms, 60) - 1, hi = Math.max(...ms, 72) + 1;
      cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle';
      rows.forEach(([lab, lag, g], r) => {
        const y = 14 * sc + r * rh; cx.fillStyle = r === 0 ? INK : DIM; cx.textAlign = 'right'; cx.fillText(lab, x0 - 8 * sc, y + rh / 2); cx.fillStyle = FAINT; cx.fillRect(x0, y + rh - 1, w, 1);
        for (const f of src) { const a = f.t + lag, b = Math.min(t1, a + f.dur); if (b < t0 || a > t1) continue; const yy = y + rh - 3 - (f.m - lo) / (hi - lo) * (rh - 6); cx.fillStyle = r === 0 ? '#e8a23a' : r <= 4 ? '#7fb7d9' : '#c8b6ff'; cx.globalAlpha = 0.25 + 0.75 * g; cx.fillRect(X(Math.max(t0, a)), yy - 2, Math.max(2, X(b) - X(Math.max(t0, a))), 3 * sc); cx.globalAlpha = 1; }
      });
      // the accumulation curve
      const gy = H * 0.78, gh = H * 0.17, N = 200, dens = new Array(N).fill(0);
      for (let i = 0; i < N; i++) { const t = t0 + i / N * win; for (const f of src) for (const [, lag, g] of rows) if (t >= f.t + lag && t < f.t + lag + f.dur) dens[i] += g; }
      const mx = Math.max(2, ...dens); cx.strokeStyle = '#7fd1c2'; cx.lineWidth = 2 * sc; cx.beginPath(); dens.forEach((d, i) => cx[i ? 'lineTo' : 'moveTo'](x0 + i / N * w, gy + gh - d / mx * gh)); cx.stroke();
      cx.fillStyle = DIM; cx.textAlign = 'right'; cx.fillText('copies sounding', x0 - 8 * sc, gy + gh / 2);
      const nowD = dens[N - 1];
      return `${src.filter(f => f.t >= t0).length} notes of the line in view · about ${nowD.toFixed(1)} loudness-weighted copies sounding now (most ${mx.toFixed(1)})`;
    },
  });

  // ── New Albion: just intonation ──
  Lab.add({
    id: 'tuning', label: 'Tuning', when: s => s.piece === 'albion',
    about: 'New Albion is played on a piano retuned in just intonation: every interval a ratio of small whole numbers above the tonic, as in Riley\'s The Harp of New Albion. The bars show how far each degree sits from equal temperament, in cents (a hundredth of a semitone): the major third 5/4 is about 14 cents flat, the minor seventh 9/5 about 18 cents sharp. The notes of the chord sounding now are lit. With Tuning set to equal, every bar is zero.',
    draw(cx, W, H, S) {
      const e = last(S), v = e && e.view, sc = W / 1000;
      if (!v || v.piece !== 'albion') return 'Press Play with New Albion chosen.';
      const on = new Set(v.chord.map(m => ((m - v.tonic) % 12 + 12) % 12)), x0 = 60 * sc, w = W - 100 * sc, bw = w / 12, mid = H * 0.48, k = H * 0.32 / 20;
      cx.fillStyle = FAINT; cx.fillRect(x0, mid, w, 1); cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      for (const c of [-20, -10, 10, 20]) { cx.fillStyle = FAINT; cx.fillRect(x0, mid - c * k, w, 1); cx.fillStyle = DIM; cx.textAlign = 'right'; cx.fillText((c > 0 ? '+' : '') + c, x0 - 6 * sc, mid - c * k); }
      for (let pc = 0; pc < 12; pc++) {
        const c = v.just ? cents(pc) : 0, xx = x0 + pc * bw, lit = on.has(pc);
        cx.fillStyle = lit ? '#7fd1c2' : '#e8a23a'; cx.globalAlpha = lit ? 1 : 0.6; cx.fillRect(xx + bw * 0.2, Math.min(mid, mid - c * k), bw * 0.6, Math.max(2, Math.abs(c * k))); cx.globalAlpha = 1;
        cx.textAlign = 'center'; cx.fillStyle = lit ? '#fff' : INK; cx.fillText(NAMES[(v.tonic + pc) % 12], xx + bw / 2, H * 0.84); cx.fillStyle = DIM; cx.fillText(`${JI[pc][0]}/${JI[pc][1]}`, xx + bw / 2, H * 0.84 + 16 * sc); cx.fillText(v.just ? (c >= 0 ? '+' : '') + c.toFixed(1) : '0', xx + bw / 2, H * 0.84 + 32 * sc);
      }
      return `${v.just ? 'Just intonation' : 'Equal temperament'} on ${NAMES[v.tonic % 12]} · chord now: ${[...on].sort((a, b) => a - b).map(pc => NAMES[(v.tonic + pc) % 12]).join(' ')}`;
    },
  });
})();
