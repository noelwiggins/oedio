/* Analysis views for AlgoBeefheart (with the jazz tab's Harmony, Key cycle and Interplay): the knots (each part's
   cycle length and when they line up again); the cut-up form, block by block; the angles (the intervals the lines leap
   by); and the blues underneath (which notes of the scale get played). */
(function () {
  'use strict';
  const Lab = window.ProcLab, { INK, DIM, FAINT } = Lab.util;
  const COL = { slide: '#e0a046', 'second guitar': '#d8d2c4', bass: '#c0504a', drums: '#7f9bd6', marimba: '#f2e6c8', harmonica: '#7fc28d', squall: '#ff6b5b', horns: '#f2c14e' };
  const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const gcd = (a, b) => b ? gcd(b, a % b) : a, lcm = (a, b) => a / gcd(a, b) * b;
  Object.assign(Lab.config, {
    swing: false, soloSections: [],
    keyHint: v => v.keyPc !== undefined ? { pc: v.keyPc, minor: false, mode: 'blues' } : null,
    title: P => { const e = P.timeline.find(x => x.view && x.view.title); return e ? e.view.title : 'AlgoBeefheart'; },
    form: [{ label: 'Piece', get: v => v.title || '' }, { label: 'Part', get: v => v.part ? `${v.part} in ${v.meter}/16${v.cut ? ' (cut)' : ''}` : '' }, { label: 'Key', get: v => v.key || '' }, { label: 'Record', get: v => v.eraName || '' }],
    colorOf: lab => ['#e0a046', '#c0504a', '#7f9bd6', '#7fc28d', '#ff6b5b', '#f2e6c8', '#f2c14e', '#d8d2c4'][('ABCDEFGH'.indexOf(String(lab).slice(-1)) + 8) % 8],
  });
  const baseWhy = Lab.config.why;
  Lab.config.why = (f, S) => [{ slide: 'The slide guitar: its own phrase on its own cycle' + (f.shape && f.shape.startsWith('gl') ? ', bending into the note with the slide.' : '.'), 'second guitar': 'The second guitar: another phrase on another cycle, sometimes doubled a tritone, a fourth or a seventh away.', bass: 'The bass: a boogie in the blues parts, its own angular line in the knotted ones.', drums: 'The drums: composed toms, snare and kick rather than a backbeat, except in the blues.', marimba: 'The marimba line (Art Tripp on the 1970 band, and the 1980 band).', harmonica: 'The harmonica, bending the note' + (f.shape ? '' : ' (held straight)') + '.', squall: 'A free squall on sax or bass clarinet: Van Vliet\'s own playing was overblown and bent, not changes-based.', horns: 'The horn section\'s stab (1972).' }[f.part], baseWhy(f, S)].filter(Boolean).join(' ');

  // ── Knots ──
  Lab.add({
    id: 'knots', label: 'Knots',
    about: 'Every part repeats a phrase of its own length. When the lengths differ (seven against nine against the bar\'s sixteen), the parts slip against each other and only meet again after the least common multiple of their lengths. Each row is a part: its cycle drawn as boxes, the current step lit. On the right: how long until all the parts line up again, and how many times each must repeat to get there.',
    draw(cx, W, H, S) {
      const sc = W / 1000, e = S.tl[S.entryAt(Lab.frozen ?? S.now)], v = e && e.view; if (!v) return 'Press Play.'; if (!v.cycles || !v.cycles.length) return 'A dead stop between pieces.';
      const rows = v.cycles, x0 = 130 * sc, cw = Math.min(26 * sc, (W * 0.66 - x0) / Math.max(...rows.map(r => r[1]))), rh = Math.min(44 * sc, (H - 40 * sc) / rows.length);
      cx.textBaseline = 'middle'; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`;
      rows.forEach(([lab, len, pos], k) => { const y = 20 * sc + k * rh; cx.textAlign = 'right'; cx.fillStyle = DIM; cx.fillText(lab, x0 - 10 * sc, y + rh / 2);
        for (let s = 0; s < len; s++) { cx.fillStyle = s === pos ? '#e0a046' : s === 0 ? 'rgba(255,255,255,.2)' : FAINT; cx.fillRect(x0 + s * cw + 1, y + 4 * sc, cw - 2, rh - 8 * sc); }
        cx.fillStyle = INK; cx.textAlign = 'left'; cx.fillText(len, x0 + len * cw + 8 * sc, y + rh / 2); });
      const L = rows.reduce((a, r) => lcm(a, r[1]), v.meter || 16), xr = W * 0.7;
      cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = `600 ${Math.round(15 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`Together again every ${L} steps`, xr, 34 * sc);
      cx.font = `${Math.round(11.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM; cx.fillText(`= ${(L / (v.meter || 16)).toFixed(L % (v.meter || 16) ? 1 : 0)} bars of ${v.meter}/16, about ${Math.round(L * e.d)} s`, xr, 56 * sc);
      rows.forEach(([lab, len], k) => cx.fillText(`${lab}: ${L / len} times round`, xr, 86 * sc + k * 20 * sc));
      const distinct = new Set(rows.map(r => r[1])).size;
      return distinct > 1 ? `${distinct} different cycle lengths in play` : 'All the parts in step with the bar';
    },
  });

  // ── Cut-ups ──
  Lab.add({
    id: 'cutups', label: 'Cut-ups',
    about: 'The piece as a row of blocks, one per section, sewn together with no transitions. Each block is labelled with its part (A, B, C…), its meter and its tempo; parts come back out of order, and a block marked ✂ is cut off before its last bar finishes. The width of each block is its length in steps.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, i1 = S.entryAt(now), v = i1 >= 0 && S.tl[i1].view; if (!v) return 'Press Play.';
      // the blocks heard so far in this piece, measured from the timeline
      const segs = []; for (let i = 0; i <= i1; i++) { const w = S.tl[i].view; if (!w || w.perf !== v.perf) continue; const last = segs[segs.length - 1]; if (!last || last.bi !== w.blockIdx || last.stop !== !!w.stop) segs.push({ bi: w.blockIdx, part: w.part, meter: w.meter, tempo: w.tempoNow, cut: w.cut, stop: !!w.stop, n: 1 }); else last.n++; }
      const tot = Math.max(1, segs.reduce((a, s) => a + s.n, 0)), x0 = 20 * sc, ww = W - 40 * sc; let x = x0;
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      segs.forEach((s, k) => { const w = ww * s.n / tot; cx.fillStyle = s.stop ? '#333' : Lab.config.colorOf(s.part); cx.globalAlpha = k === segs.length - 1 ? 1 : 0.55; cx.fillRect(x + 1, 30 * sc, w - 2, 70 * sc); cx.globalAlpha = 1;
        if (w > 28 * sc) { cx.fillStyle = '#111'; cx.font = `600 ${Math.round(14 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(s.part + (s.cut ? ' ✂' : ''), x + w / 2, 52 * sc); cx.font = `${Math.round(9.5 * sc)}px "IBM Plex Mono", monospace`; cx.fillText(`${s.meter}/16`, x + w / 2, 72 * sc); if (s.tempo) cx.fillText(`${s.tempo}`, x + w / 2, 87 * sc); }
        x += w; });
      cx.textAlign = 'left'; cx.fillStyle = DIM; cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`;
      cx.fillText(`The whole plan: ${v.blocks ? v.blocks.map((b, i) => b + (v.cutFlags[i] ? '✂' : '')).join(' → ') : ''}`, 20 * sc, 130 * sc);
      const cuts = segs.filter(s => s.cut).length, meters = new Set(segs.filter(s => !s.stop).map(s => s.meter)).size;
      return `${segs.length} blocks so far in this piece · ${meters} meters · ${cuts} cut short`;
    },
  });

  // ── Angles ──
  Lab.add({
    id: 'angles', label: 'Angles',
    about: 'Every interval the guitars, marimba and harmonica have leapt by, from one note to their next, counted by size. Blues lines move mostly by small steps (seconds and minor thirds); the knotted style leaps by tritones (6), major sevenths (11) and minor ninths (13), the intervals tonal melody avoids. The red bars are those.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, last = {}, hist = new Array(25).fill(0);
      for (let i = 0; i < S.tl.length && S.tl[i].t <= now; i++) for (const n of S.tl[i].notes) { if (!['slide', 'second guitar', 'marimba', 'harmonica'].includes(n[4])) continue; if (last[n[4]] !== undefined) hist[Math.min(24, Math.abs(n[1] - last[n[4]]))]++; last[n[4]] = n[1]; }
      const tot = hist.reduce((a, b) => a + b, 0); if (!tot) return 'No lines yet.';
      const mx = Math.max(...hist), x0 = 40 * sc, bw = (W - 60 * sc) / 25, y0 = H - 40 * sc, hh = H - 80 * sc, odd = [6, 11, 13, 1];
      cx.textAlign = 'center'; cx.textBaseline = 'top'; cx.font = `${Math.round(10 * sc)}px "IBM Plex Mono", monospace`;
      hist.forEach((n, k) => { const h = hh * n / mx; cx.fillStyle = odd.includes(k) ? '#ff6b5b' : '#e0a046'; cx.fillRect(x0 + k * bw + 2, y0 - h, bw - 4, h); cx.fillStyle = DIM; cx.fillText(k, x0 + (k + 0.5) * bw, y0 + 6 * sc); });
      cx.textAlign = 'left'; cx.fillStyle = DIM; cx.fillText('semitones leapt →', x0, y0 + 22 * sc);
      const angular = odd.reduce((a, k) => a + hist[k], 0), wide = hist.slice(8).reduce((a, b) => a + b, 0);
      return `${tot} intervals: ${Math.round(100 * angular / tot)}% tritones, sevenths, ninths or half steps; ${Math.round(100 * wide / tot)}% wider than a fifth`;
    },
  });

  // ── Blues root ──
  Lab.add({
    id: 'bluesroot', label: 'Blues root',
    about: 'Under the knots the music is still the Delta blues Van Vliet grew up on. Each note played is counted by its distance from the part\'s centre note; the blues scale (root, minor third, fourth, flat fifth, fifth, minor seventh) is drawn bright. The share that falls on the blues scale shows how far the angles have bent it.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, cnt = new Array(12).fill(0), BL = [0, 3, 5, 6, 7, 10];
      for (let i = 0; i < S.tl.length && S.tl[i].t <= now; i++) { const e = S.tl[i]; if (!e.view || e.view.keyPc === undefined) continue; for (const n of e.notes) { if (n[4] === 'drums') continue; cnt[((n[1] - e.view.keyPc) % 12 + 12) % 12]++; } }
      const tot = cnt.reduce((a, b) => a + b, 0); if (!tot) return 'No notes yet.';
      const cxx = W * 0.32, cyy = H / 2, R = Math.min(H * 0.38, W * 0.25), mx = Math.max(...cnt), REL = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      for (let k = 0; k < 12; k++) { const a = -Math.PI / 2 + k / 12 * Math.PI * 2, r = R * (0.15 + 0.85 * cnt[k] / mx); cx.fillStyle = BL.includes(k) ? '#e0a046' : 'rgba(255,255,255,.28)';
        cx.beginPath(); cx.moveTo(cxx, cyy); cx.arc(cxx, cyy, r, a - Math.PI / 12 + 0.03, a + Math.PI / 12 - 0.03); cx.closePath(); cx.fill();
        cx.fillStyle = INK; cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(REL[k], cxx + Math.cos(a) * (R + 18 * sc), cyy + Math.sin(a) * (R + 18 * sc)); }
      const inB = BL.reduce((a, k) => a + cnt[k], 0), v = S.tl[S.entryAt(now)].view;
      cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = `600 ${Math.round(16 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${Math.round(100 * inB / tot)}% on the blues scale`, W * 0.62, H * 0.4);
      cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM; cx.fillText(v && v.keyPc !== undefined ? `centre now: ${NAMES[v.keyPc]}` : '', W * 0.62, H * 0.4 + 26 * sc); cx.fillText('(six of the twelve notes: half would be chance)', W * 0.62, H * 0.4 + 46 * sc);
      return `${tot} notes counted`;
    },
  });
})();
