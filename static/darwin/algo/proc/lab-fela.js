/* Analysis views for AlgoFela (with the jazz tab's Harmony, Solos, Feel and Interplay): how the groove is built part by
   part; how the parts interlock on the sixteenth grid; the call and its response; and the vamp, whose notes the solos use. */
(function () {
  'use strict';
  const Lab = window.ProcLab, { INK, DIM, FAINT } = Lab.util, FL = window.FelaLab;
  const PARTS = [['drums', '#e2b13c'], ['bass', '#c0392b'], ['tenor guitar', '#2e8b57'], ['rhythm guitar', '#7fd1a4'], ['shekere', '#d9c29a'], ['clips', '#f2e6c9'], ['congas', '#c98a4b'], ['keys', '#7fb7d9'], ['horns', '#f0b44c'], ['stabs', '#f0b44c'], ['call', '#ff8a65'], ['response', '#ffcc80'], ['solo', '#c8b6ff']];
  const colOf = p => (PARTS.find(x => x[0] === p) || [0, '#999'])[1];
  Object.assign(Lab.config, {
    swing: false, soloSections: ['solo', 'keys'],
    keyHint: v => v.keyPc !== undefined ? { pc: v.keyPc, minor: true, mode: 'dorian' } : null,
    title: P => { const e = P.timeline[0]; return e && e.view ? e.view.title : 'AlgoFela'; },
    form: [{ label: 'Song', get: v => v.title || '' }, { label: 'Section', get: v => v.sectionName || '' }, { label: 'Band', get: v => v.eraName || '' }, { label: 'Vamp', get: v => (v.vamp || []).join(' – ') }],
    colorOf: lab => ({ 'Groove builds': '#e2b13c', 'Horn theme': '#f0b44c', Solo: '#c8b6ff', Break: '#c0392b', 'Call & response': '#ff8a65', 'Keyboard solo': '#7fb7d9', Ending: '#999' })[lab],
  });
  const baseWhy = Lab.config.why;
  Lab.config.why = (f, S) => [{ 'tenor guitar': 'The tenor guitar: two or three muted notes repeated round and round, high on the neck, a rhythm more than a tune.', 'rhythm guitar': 'The rhythm guitar\'s chop: a short chord on an offbeat sixteenth.', shekere: 'Shekere (here a cabasa): the gourd rattle\'s sixteenths, accented before the beat.', clips: 'The clips: two sticks, a fixed pattern that the whole band hangs on.', stabs: 'A horn stab under the solo.', call: 'The lead\'s call (in the songs, Fela\'s voice; here the trumpet).', response: 'The horn section\'s answer (in the songs, the chorus).' }[f.part], baseWhy(f, S)].filter(Boolean).join(' ');

  // ── Build-up: which parts are playing, bar by bar ──
  Lab.add({
    id: 'build', label: 'Build-up',
    about: 'An Afrobeat piece starts with one instrument and adds the others one by one, each with its own short repeating pattern, until the whole groove is running; then the horns come in. Each row is a part, each column a bar so far; a filled cell means that part played in that bar. Read across the opening to see the layers arrive, and look for the break where most rows go empty.',
    draw(cx, W, H, S) {
      const sc = W / 1000, bars = []; let cur = null;
      for (let i = 0; i < S.tl.length && S.tl[i].t <= S.now; i++) { const e = S.tl[i], v = e.view; if (v.beat === 0 || !cur) { cur = new Set(); bars.push({ set: cur, sec: v.sectionName }); } for (const n of e.notes) cur.add(n[4]); }
      if (!bars.length) return 'Press Play.';
      const show = bars.slice(-64), rows = PARTS.map(p => p[0]), x0 = 120 * sc, cw = (W - x0 - 20 * sc) / Math.max(24, show.length), rh = (H - 40 * sc) / rows.length;
      cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle'; cx.textAlign = 'right';
      rows.forEach((r, k) => { cx.fillStyle = DIM; cx.fillText(r, x0 - 8 * sc, 20 * sc + (k + 0.5) * rh); });
      show.forEach((b, i) => { rows.forEach((r, k) => { cx.fillStyle = b.set.has(r) ? colOf(r) : FAINT; cx.fillRect(x0 + i * cw + 1, 20 * sc + k * rh + 2, cw - 2, rh - 4); }); if (i === 0 || show[i - 1].sec !== b.sec) { cx.fillStyle = INK; cx.textAlign = 'left'; cx.fillText(b.sec, x0 + i * cw, 10 * sc); } });
      const last = show[show.length - 1]; return `${last.set.size} parts playing in this bar (${last.sec})`;
    },
  });

  // ── Interlock: the current bar on the sixteenth grid ──
  Lab.add({
    id: 'interlock', label: 'Interlock',
    about: 'The rhythm section of the bar just played, one row per part, on its sixteen sixteenth-notes. The parts rarely play together: each fills gaps the others leave, so the groove is a web rather than a stack. The bottom row counts how many parts strike on each sixteenth; a groove that interlocks well spreads its strokes evenly across all sixteen.',
    draw(cx, W, H, S) {
      const sc = W / 1000, i1 = S.entryAt(Lab.frozen ?? S.now); if (i1 < 0) return 'Press Play.';
      let i0 = i1; while (i0 > 0 && S.tl[i0].view.beat !== 0) i0--; const rows = ['drums', 'bass', 'tenor guitar', 'rhythm guitar', 'shekere', 'clips', 'congas', 'keys', 'horns'], grid = rows.map(() => new Array(16).fill(0)), count = new Array(16).fill(0);
      for (let i = i0; i < Math.min(S.tl.length, i0 + 4); i++) { const b = S.tl[i].view.beat; for (const n of S.tl[i].notes) { const r = rows.indexOf(n[4] === 'stabs' ? 'horns' : n[4]); if (r < 0) continue; const s = b * 4 + Math.round((n[5] || 0) * 4); if (s > 15) continue; grid[r][s] = Math.max(grid[r][s], n[3]); } }
      grid.forEach(row => row.forEach((v, s) => { if (v) count[s]++; }));
      const x0 = 120 * sc, cw = (W - x0 - 20 * sc) / 16, rh = (H - 70 * sc) / rows.length;
      cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle';
      rows.forEach((r, k) => { cx.textAlign = 'right'; cx.fillStyle = DIM; cx.fillText(r, x0 - 8 * sc, 14 * sc + (k + 0.5) * rh);
        for (let s = 0; s < 16; s++) { cx.fillStyle = s % 4 === 0 ? 'rgba(255,255,255,.08)' : FAINT; cx.fillRect(x0 + s * cw + 2, 14 * sc + k * rh + 2, cw - 4, rh - 4); if (grid[k][s]) { cx.fillStyle = colOf(r); cx.globalAlpha = 0.4 + 0.6 * grid[k][s]; cx.fillRect(x0 + s * cw + 2, 14 * sc + k * rh + 2, cw - 4, rh - 4); cx.globalAlpha = 1; } } });
      const yb = H - 44 * sc, mx = Math.max(1, ...count); cx.textAlign = 'right'; cx.fillStyle = DIM; cx.fillText('strokes', x0 - 8 * sc, yb + 14 * sc);
      count.forEach((c, s) => { cx.fillStyle = '#e2b13c'; const h = c / mx * 30 * sc; cx.fillRect(x0 + s * cw + 4, yb + 30 * sc - h, cw - 8, h); });
      const empty = count.filter(c => !c).length; return `${count.reduce((a, b) => a + b, 0)} strokes across the bar; ${16 - empty} of 16 sixteenths struck`;
    },
  });

  // ── Call and response ──
  Lab.add({
    id: 'callresp', label: 'Call & response',
    about: 'In the songs, Fela sings a line and the chorus answers; here the trumpet calls and the horn section responds, in two-bar turns. The top lane shows the calls, the bottom the responses, over the last sixteen bars, with each note as a bar at its pitch. Notice that the answer comes back in the gap the call leaves, and often in a different register.',
    draw(cx, W, H, S) {
      const sc = W / 1000, i1 = S.entryAt(Lab.frozen ?? S.now); if (i1 < 0) return 'Press Play.';
      const i0 = Math.max(0, i1 - 63), span = i1 - i0 + 1, lanes = [['call', 'Call'], ['response', 'Response']], lh = (H - 40 * sc) / 2;
      let nc = 0, nr = 0;
      lanes.forEach(([part, lab], k) => { const y0 = 20 * sc + k * lh; cx.fillStyle = FAINT; cx.fillRect(80 * sc, y0, W - 100 * sc, lh - 10 * sc); cx.fillStyle = DIM; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.fillText(lab, 72 * sc, y0 + lh / 2);
        for (let i = i0; i <= i1; i++) for (const n of S.tl[i].notes) { if (n[4] !== part) continue; if (k) nr++; else nc++; const x = 80 * sc + ((i - i0) + (n[5] || 0)) / span * (W - 100 * sc), y = y0 + (lh - 10 * sc) * (1 - (n[1] - 48) / 48); cx.fillStyle = colOf(part); cx.fillRect(x, y - 3 * sc, Math.max(3, n[2] / span * (W - 100 * sc)), 6 * sc); } });
      return nc + nr ? `${nc} call notes, ${nr} response notes in the last sixteen bars` : 'No call and response yet: it comes after the solo and the break.';
    },
  });

  // ── The vamp ──
  Lab.add({
    id: 'vamp', label: 'Vamp',
    about: 'The whole piece stands on one or two chords (here, a Dorian minor vamp). Top: the chords of the vamp, the current one lit. Bottom: every pitch class the solos and horns have played so far, as bars, with the Dorian scale marked; the raised sixth, the note that makes Dorian brighter than ordinary minor, is outlined.',
    draw(cx, W, H, S) {
      const sc = W / 1000, e = S.tl[S.entryAt(Lab.frozen ?? S.now)], v = e && e.view; if (!v) return 'Press Play.';
      const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], h = new Array(12).fill(0);
      for (let i = 0; i < S.tl.length && S.tl[i].t <= S.now; i++) for (const n of S.tl[i].notes) if (['solo', 'horns', 'call', 'response', 'stabs'].includes(n[4])) h[n[1] % 12] += n[2];
      const vw = (W - 40 * sc) / v.vamp.length; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      v.vamp.forEach((c, i) => { const now = c === v.chord; cx.fillStyle = now ? '#e2b13c' : FAINT; cx.fillRect(20 * sc + i * vw + 3, 16 * sc, vw - 6, 44 * sc); cx.fillStyle = now ? '#1a1208' : INK; cx.font = `600 ${Math.round(16 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(c, 20 * sc + i * vw + vw / 2, 38 * sc); });
      const dor = [0, 2, 3, 5, 7, 9, 10].map(x => (x + v.keyPc) % 12), mx = Math.max(1e-6, ...h), bw = (W - 40 * sc) / 12, y0 = H - 30 * sc, hh = H - 130 * sc;
      for (let k = 0; k < 12; k++) { const pc = (v.keyPc + k) % 12, x = 20 * sc + k * bw, hgt = h[pc] / mx * hh; cx.fillStyle = dor.includes(pc) ? '#c8b6ff' : 'rgba(224,111,111,.8)'; cx.fillRect(x + 4, y0 - hgt, bw - 8, hgt);
        if (k === 9) { cx.strokeStyle = '#fff'; cx.lineWidth = 2 * sc; cx.strokeRect(x + 4, y0 - hh, bw - 8, hh); }
        cx.fillStyle = dor.includes(pc) ? INK : DIM; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(NAMES[pc], x + bw / 2, y0 + 14 * sc); }
      const tot = h.reduce((a, b) => a + b, 0), out = h.reduce((a, x, pc) => a + (dor.includes(pc) ? 0 : x), 0);
      return `${v.key}: ${tot ? Math.round(100 * (1 - out / tot)) : 100}% of the lead lines inside the Dorian scale`;
    },
  });
})();
