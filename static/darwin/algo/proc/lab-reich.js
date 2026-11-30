/* Analysis views for AlgoReich: the phase process as two rings turning against each other with the patterns that
   result between them and the shape of the process over time, and the build-up as a chart of beats filled in. */
(function () {
  'use strict';
  const Lab = window.ProcLab, { NAMES, PAL, INK, DIM, FAINT, mmss, noteName } = Lab.util;
  const PIECE = { phase: 'Phase', clapping: 'Clapping', buildup: 'Build-up', pulses: 'Pulses' };
  const last = S => { const i = S.entryAt(Lab.frozen ?? S.now); return i >= 0 ? S.tl[i] : null; };
  Lab.config = {
    quarter: 4,
    form: [
      { label: 'Process', get: v => PIECE[v.piece] || '' },
      { label: 'Stage', get: v => v.piece === 'phase' ? (v.mode === 'lock' ? `in step, B ${Math.round(v.phi)} ahead` : 'drifting') + ` · ${v.L}-note pattern`
        : v.piece === 'clapping' ? `shift ${v.shift}` : v.piece === 'buildup' ? v.stage : v.piece === 'pulses' ? `chord ${v.ci + 1}: ${v.name}` : '' },
    ],
    why(f) {
      const v = f.e.view;
      if (v.piece === 'phase') { const k = f.part === 'A' ? v.posA : Math.floor(((f.i + f.off + v.phi) % v.L + v.L) % v.L); return `Player ${f.part}'s note ${k + 1} of the ${v.L}-note pattern. ${f.part === 'B' ? `Player B is ${v.phi.toFixed(2)} sixteenths ahead of A${v.mode === 'drift' ? ' and drifting further' : ', held there'}.` : 'Player A keeps the steady tempo.'}`; }
      if (v.piece === 'clapping') return `Player ${f.part} on sixteenth ${v.k + 1} of the 12-beat pattern${f.part === 'B' ? `, shifted ${v.shift} beat${v.shift === 1 ? '' : 's'} against A` : ''}.`;
      if (v.piece === 'buildup') return f.part === 'voice' ? 'A voice singing one of the melodies the two patterns make together.' : `Player ${f.part}: one of the beats added so far (${f.part === 'A' ? v.a : v.b} of ${v.order.length}), stage “${v.stage}”.`;
      if (v.piece === 'pulses') return `Chord ${v.ci + 1} of the cycle (${v.name}): ${f.part === 'breath' ? 'a breathing instrument, one swell per breath' : 'the pulsing instruments, louder at the top of each breath'}.`;
      return '';
    },
  };

  // ── Phase: two rings ──
  const hist = { n: 0, pts: [] };
  Lab.add({
    id: 'phase', label: 'Phase', when: s => s.piece === 'phase' || s.piece === 'clapping',
    reset() { hist.n = 0; hist.pts = []; },
    about: 'Phase: the pattern twice, as two rings. The outer ring is player A, steady; the inner ring is player B, turned by how far ahead B has drifted, so the notes lined up vertically are the ones that sound together. The white hand is where A is now. Right: the "resulting pattern", the pair of notes sounding at each of A\'s steps, which the ear hears as new melodies; below it, the shape of the whole process: B\'s lead over time, flat while the players hold in step, rising while B drifts. Clapping: the same picture for the rhythm, with B shifted a whole beat at a time.',
    draw(cx, W, H, S) {
      const e = last(S), v = e && e.view, sc = W / 1000;
      if (!v || (v.piece !== 'phase' && v.piece !== 'clapping')) return 'Press Play with Phase or Clapping chosen.';
      const tl = S.tl, upto = S.entryAt(S.now);
      for (; hist.n <= upto && hist.n < tl.length; hist.n++) { const w = tl[hist.n].view; if (w && (w.piece === 'phase' || w.piece === 'clapping')) hist.pts.push([tl[hist.n].t, w.piece === 'phase' ? w.phi : w.shift, w.piece === 'phase' ? w.L : 12]); }
      const L = v.piece === 'phase' ? v.L : 12, phi = v.piece === 'phase' ? v.phi : v.shift, pos = v.piece === 'phase' ? v.posA : v.k;
      const hasA = j => v.piece === 'phase' ? true : !!v.r[j], pitA = j => v.piece === 'phase' ? v.pat[j] : 64;
      const cxm = W * 0.27, cym = H * 0.5, R1 = Math.min(H * 0.4, W * 0.22), R2 = R1 * 0.68, ang = x => x / L * Math.PI * 2 - Math.PI / 2;
      cx.strokeStyle = FAINT; cx.lineWidth = 1; for (const r of [R1, R2]) { cx.beginPath(); cx.arc(cxm, cym, r, 0, Math.PI * 2); cx.stroke(); }
      const pitches = v.piece === 'phase' ? [...new Set(v.pat)].sort((a, b) => a - b) : [64];
      const col = m => PAL[pitches.indexOf(m) % PAL.length];
      cx.font = `600 ${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      for (let j = 0; j < L; j++) {
        // A at position j
        const a = ang(j); if (hasA(j)) { cx.fillStyle = col(pitA(j)); cx.globalAlpha = j === pos ? 1 : 0.75; cx.beginPath(); cx.arc(cxm + Math.cos(a) * R1, cym + Math.sin(a) * R1, (j === pos ? 15 : 11) * sc, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = 1; if (v.piece === 'phase') { cx.fillStyle = '#0a0c0f'; cx.fillText(NAMES[pitA(j) % 12], cxm + Math.cos(a) * R1, cym + Math.sin(a) * R1); } }
        else { cx.strokeStyle = 'rgba(255,255,255,.25)'; cx.beginPath(); cx.arc(cxm + Math.cos(a) * R1, cym + Math.sin(a) * R1, 5 * sc, 0, Math.PI * 2); cx.stroke(); }
        // B's note j sits where it sounds against A: at A's position j - phi
        const b = ang(j - phi), onB = v.piece === 'phase' ? true : !!v.r[j];
        if (onB) { cx.fillStyle = col(pitA(j)); cx.globalAlpha = 0.85; cx.beginPath(); cx.arc(cxm + Math.cos(b) * R2, cym + Math.sin(b) * R2, 9 * sc, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = 1; if (v.piece === 'phase') { cx.fillStyle = '#0a0c0f'; cx.font = `600 ${Math.round(9 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(NAMES[pitA(j) % 12], cxm + Math.cos(b) * R2, cym + Math.sin(b) * R2); cx.font = `600 ${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; } }
      }
      const a = ang(pos); cx.strokeStyle = '#fff'; cx.lineWidth = 2 * sc; cx.beginPath(); cx.moveTo(cxm, cym); cx.lineTo(cxm + Math.cos(a) * (R1 + 22 * sc), cym + Math.sin(a) * (R1 + 22 * sc)); cx.stroke();
      cx.fillStyle = DIM; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText('A', cxm, cym - R1 - 30 * sc); cx.fillText('B', cxm, cym - R2 + 22 * sc);
      // the resulting pattern: what sounds at each of A's steps
      const x0 = W * 0.56, w = W - 30 * sc - x0, cw = w / L, y0 = 40 * sc, hh = H * 0.36; cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = `600 ${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`;
      cx.fillText(`B is ${phi.toFixed(2)} ${v.piece === 'phase' ? 'sixteenths' : 'beats'} ahead of A${v.piece === 'phase' ? (v.mode === 'drift' ? ' · drifting' : ' · in step') : ''}`, x0, 20 * sc);
      const all = v.piece === 'phase' ? v.pat : [60], lo = Math.min(...all) - 2, hi = Math.max(...all) + 2, yP = m => y0 + hh - (m - lo) / (hi - lo) * hh;
      const top = [];
      for (let j = 0; j < L; j++) {
        const xx = x0 + (j + 0.5) * cw, jb = Math.round(j + phi) % L, ma = hasA(j) ? pitA(j) : null, mb = (v.piece === 'phase' || v.r[(j + Math.round(phi)) % 12]) ? pitA(jb) : null;
        if (j === pos) { cx.fillStyle = 'rgba(255,255,255,.08)'; cx.fillRect(xx - cw / 2, y0 - 6 * sc, cw, hh + 12 * sc); }
        if (ma !== null) { cx.fillStyle = col(ma); cx.fillRect(xx - cw * 0.32, yP(ma) - 3 * sc, cw * 0.3, 6 * sc); }
        if (mb !== null) { cx.fillStyle = col(mb); cx.globalAlpha = 0.6; cx.fillRect(xx + cw * 0.02, yP(mb) - 3 * sc, cw * 0.3, 6 * sc); cx.globalAlpha = 1; }
        top.push(Math.max(ma ?? 0, mb ?? 0));
      }
      if (v.piece === 'phase') { cx.strokeStyle = '#7fd1c2'; cx.lineWidth = 1.5 * sc; cx.beginPath(); top.forEach((m, j) => { const xx = x0 + (j + 0.5) * cw; cx[j ? 'lineTo' : 'moveTo'](xx, yP(m) - 8 * sc); }); cx.stroke(); }
      cx.fillStyle = DIM; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(v.piece === 'phase' ? 'each step: A (left), B (right); teal: the top line the two make together' : 'each beat: A (left) and B (right)', x0, y0 + hh + 18 * sc);
      // the process over time
      const gy = H * 0.62, gh = H * 0.3, pts = hist.pts, t0 = pts.length ? pts[0][0] : 0, span = Math.max(20, S.now - t0), maxY = Math.max(...pts.map(p => p[2]), 12);
      cx.fillStyle = FAINT; cx.fillRect(x0, gy, w, gh);
      cx.strokeStyle = '#e8a23a'; cx.lineWidth = 2 * sc; cx.beginPath(); pts.forEach(([t, p], i) => { const xx = x0 + (t - t0) / span * w, yy = gy + gh - p / maxY * gh; cx[i ? 'lineTo' : 'moveTo'](xx, yy); }); cx.stroke();
      cx.fillStyle = DIM; cx.fillText(`B's lead over the performance (0 to ${maxY}) · ${mmss(span)}`, x0, gy + gh + 16 * sc);
      return v.piece === 'phase' ? `${L}-note pattern · B ${phi.toFixed(2)} sixteenths ahead · ${v.mode === 'drift' ? 'drifting' : 'holding in step'}` : `Clapping · B shifted ${v.shift} of 12 beats`;
    },
  });

  // ── Build-up: beats filled in ──
  const bh = { n: 0, rows: [] };
  Lab.add({
    id: 'buildup', label: 'Build-up', when: s => s.piece === 'buildup',
    reset() { bh.n = 0; bh.rows = []; },
    about: 'The build-up, one row each time the pattern changes: twelve beats across, player A\'s notes in the top half of each cell and player B\'s (the same pattern, shifted) in the bottom half, numbered in the order they were added. Notes are added one at a time to A, then to B, until both patterns are whole; then voices pick out melodies from the combination (the teal marks), and notes are taken away again. The lit row is now.',
    draw(cx, W, H, S) {
      const tl = S.tl, upto = S.entryAt(S.now), sc = W / 1000;
      for (; bh.n <= upto && bh.n < tl.length; bh.n++) { const v = tl[bh.n].view; if (!v || v.piece !== 'buildup' || !v.order) continue; const key = [v.a, v.b, v.stage, v.sh, v.order.join()].join('|'), l = bh.rows[bh.rows.length - 1]; if (!l || l.key !== key) bh.rows.push({ key, t: tl[bh.n].t, a: v.a, b: v.b, stage: v.stage, sh: v.sh, order: v.order, r: v.r, voice: v.voice || [] }); }
      if (!bh.rows.length) return 'Press Play with Build-up chosen.';
      const rows = bh.rows.slice(-14), x0 = 150 * sc, w = W - 30 * sc - x0, cw = w / 12, rh = Math.min(40 * sc, (H - 60 * sc) / rows.length);
      cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle';
      for (let k = 0; k < 12; k++) { cx.fillStyle = DIM; cx.textAlign = 'center'; cx.fillText(k + 1, x0 + (k + 0.5) * cw, 22 * sc); }
      rows.forEach((R, ri) => {
        const y = 36 * sc + ri * rh, now = ri === rows.length - 1;
        cx.fillStyle = now ? 'rgba(232,162,58,.14)' : 'transparent'; cx.fillRect(0, y, W, rh - 2);
        cx.fillStyle = DIM; cx.textAlign = 'right'; cx.fillText(`${mmss(R.t - (S.start0 || 0))} · ${R.stage}`, x0 - 10 * sc, y + rh / 2);
        const hasA = R.order.slice(0, R.a), hasB = R.order.slice(0, R.b);
        for (let k = 0; k < 12; k++) {
          const xx = x0 + k * cw; cx.strokeStyle = FAINT; cx.strokeRect(xx + 1, y + 1, cw - 2, rh - 4);
          if (hasA.includes(k)) { cx.fillStyle = '#e8a23a'; cx.fillRect(xx + 2, y + 2, cw - 4, rh / 2 - 3); cx.fillStyle = '#0a0c0f'; cx.textAlign = 'center'; cx.fillText(R.order.indexOf(k) + 1, xx + cw / 2, y + rh / 4); }
          const kb = (k - R.sh + 12) % 12; if (hasB.includes(kb)) { cx.fillStyle = '#7fb7d9'; cx.fillRect(xx + 2, y + rh / 2, cw - 4, rh / 2 - 4); }
          if (R.stage === 'voices' && R.voice.includes(k)) { cx.fillStyle = '#7fd1c2'; cx.beginPath(); cx.arc(xx + cw - 7 * sc, y + 7 * sc, 4 * sc, 0, Math.PI * 2); cx.fill(); }
        }
      });
      const R = bh.rows[bh.rows.length - 1];
      return `Stage: ${R.stage} · A has ${R.a} of ${R.order.length} notes, B ${R.b} · B is shifted ${R.sh} beats`;
    },
  });

  // ── Pulses: the cycle of chords and the breath ──
  Lab.add({
    id: 'cycle', label: 'Cycle', when: s => s.piece === 'pulses',
    about: 'Pulses: the cycle of chords, each held for a number of breaths, with the pulsing instruments swelling and fading over each breath (the curve). The lit chord is now; the bar under it is how far through the chord the music is.',
    draw(cx, W, H, S) {
      const e = last(S), v = e && e.view, sc = W / 1000;
      if (!v || v.piece !== 'pulses') return 'Press Play with Pulses chosen.';
      const n = v.names.length, x0 = 30 * sc, w = W - 60 * sc, cw = w / n;
      cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      v.names.forEach((nm, i) => { const xx = x0 + i * cw, on = i === v.ci; cx.fillStyle = on ? 'rgba(232,162,58,.3)' : FAINT; cx.fillRect(xx + 2, H * 0.12, cw - 4, H * 0.22); cx.fillStyle = on ? '#fff' : DIM; cx.fillText(nm, xx + cw / 2, H * 0.23); if (on) { cx.fillStyle = '#e8a23a'; cx.fillRect(xx + 2, H * 0.36, (cw - 4) * v.t / v.secLen, 4 * sc); } });
      // the breaths of the current chord
      const B = 24, nb = v.secLen / B, gy = H * 0.5, gh = H * 0.36;
      cx.strokeStyle = '#7fb7d9'; cx.lineWidth = 2 * sc; cx.beginPath();
      for (let s = 0; s <= v.secLen; s++) { const xx = x0 + s / v.secLen * w, env = Math.sin(Math.PI * ((s % B) + 0.5) / B); cx[s ? 'lineTo' : 'moveTo'](xx, gy + gh - env * gh); } cx.stroke();
      cx.fillStyle = '#fff'; cx.fillRect(x0 + v.t / v.secLen * w, gy, 2 * sc, gh);
      cx.fillStyle = DIM; cx.textAlign = 'left'; cx.fillText(`${nb} breaths on each chord; the curve is the pulse's loudness`, x0, gy + gh + 18 * sc);
      return `Chord ${v.ci + 1} of ${n}: ${v.name} · breath ${Math.floor(v.t / B) + 1} of ${nb}`;
    },
  });
})();
