/* Analysis views for AlgoVelvet (with the jazz tab's Harmony, Key cycle and Interplay): the drone against the chords; how
   few chords a song uses; the speed-up; and Moe Tucker's beat against a rock drummer's. */
(function () {
  'use strict';
  const Lab = window.ProcLab, { INK, DIM, FAINT } = Lab.util;
  const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const SECCOL = { Intro: '#8a8d96', Verse: '#50c8ff', Chorus: '#ff50c8', 'Rave-up': '#ff4a3a', Solo: '#ffe066', Outro: '#8a8d96' };
  Object.assign(Lab.config, {
    swing: false, soloSections: ['solo', 'rave'],
    keyHint: v => v.keyPc !== undefined ? { pc: v.keyPc, minor: false, mode: 'major' } : null,
    title: P => { const e = P.timeline.find(x => x.view && x.view.title); return e ? e.view.title : 'AlgoVelvet'; },
    form: [{ label: 'Song', get: v => v.title || '' }, { label: 'Kind', get: v => v.kindName || '' }, { label: 'Section', get: v => v.sectionName || '' }, { label: 'Record', get: v => v.eraName || '' }],
    colorOf: lab => SECCOL[lab],
  });
  const baseWhy = Lab.config.why;
  Lab.config.why = (f, S) => [{ 'viola drone': 'The viola drone: root and fifth held for two bars at a time, sawed through an amp (John Cale, after La Monte Young).', viola: 'The viola\'s countermelody.', 'ostrich guitar': 'The "ostrich" guitar: every string tuned to the same note, so the strum is one pitch in three octaves.', 'rhythm guitar': 'The rhythm guitar: straight eighths, or a ballad\'s arpeggio.', piano: 'The piano: one chord hammered on every eighth, or a ballad\'s block chord.', organ: 'The organ held and leaned on, through the fuzz.', melody: 'The sung line, played (no synthetic voices): talk-sung, a few notes repeated, or a ballad\'s long line.', solo: 'The guitar solo' + (f.shape && f.shape.startsWith('gl') ? ', a held note bending as it howls.' : '.'), drums: 'The drums: ' + ([36, 41, 43, 45].includes(f.m) ? 'mallets on bass drum and toms, Moe Tucker\'s way.' : 'the rock kit\'s backbeat and hi-hat.'), tambourine: 'The tambourine.', bells: 'The bells (glockenspiel, standing in for the celesta).', bass: 'The bass.' }[f.part], baseWhy(f, S)].filter(Boolean).join(' ');

  // ── Drone ──
  Lab.add({
    id: 'drone', label: 'Drone',
    about: 'The drone stays on its notes while the chords move over it. Top: the last sixteen bars, each bar coloured by how the drone\'s notes sit in that bar\'s chord: inside it (the root or fifth of the chord), a colour note (sixth, ninth, fourth) or a rub (a half step from a chord note). Bottom: the share of the time so far that a drone (viola or ostrich guitar) was sounding.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now; let on = 0, tot = 0; const bars = [];
      for (let i = 0; i < S.tl.length && S.tl[i].t <= now; i++) { const e = S.tl[i], v = e.view; if (!v || v.stop) continue; tot++;
        const dr = e.notes.filter(n => n[4] === 'viola drone' || n[4] === 'ostrich guitar'); if (dr.length) on++;
        if (v.beatInBar === 0) bars.push({ ch: v.beatsL[v.idx], drone: [], sec: v.sectionName });
        if (bars.length) for (const n of dr) bars[bars.length - 1].drone.push(((n[1] % 12) + 12) % 12); }
      if (!tot) return 'Press Play.';
      const last = bars.slice(-16), w = (W - 40 * sc) / 16;
      let lastDrone = null;
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      last.forEach((b, i) => { const d = b.drone.length ? [...new Set(b.drone)] : lastDrone; if (b.drone.length) lastDrone = d; const x = 20 * sc + i * w;
        let col = 'rgba(255,255,255,.08)', lab = '';
        if (d && b.ch) { const rel = d.map(p => ((p - b.ch.root) % 12 + 12) % 12), inn = rel.every(r => b.ch.tones.includes(r)), rub = rel.some(r => b.ch.tones.some(t => { const d = ((r - t) % 12 + 12) % 12; return Math.min(d, 12 - d) === 1; }));
          col = inn ? '#50c8ff' : rub ? '#ff4a3a' : '#ffe066'; lab = inn ? 'in' : rub ? 'rub' : 'colour'; }
        cx.fillStyle = col; cx.fillRect(x + 2, 30 * sc, w - 4, 80 * sc);
        cx.fillStyle = '#111'; cx.font = `600 ${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(b.ch ? b.ch.sym : '', x + w / 2, 56 * sc);
        cx.font = `${Math.round(10 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(lab, x + w / 2, 80 * sc);
        if (d) { cx.fillStyle = DIM; cx.fillText(d.map(p => NAMES[p]).join(' '), x + w / 2, 124 * sc); } });
      const share = on / tot; cx.fillStyle = FAINT; cx.fillRect(20 * sc, H - 60 * sc, W - 40 * sc, 22 * sc); cx.fillStyle = '#ff50c8'; cx.fillRect(20 * sc, H - 60 * sc, (W - 40 * sc) * share, 22 * sc);
      cx.fillStyle = INK; cx.textAlign = 'left'; cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`a drone sounding ${Math.round(100 * share)}% of the time`, 20 * sc, H - 76 * sc);
      return last.length ? `${last.filter(b => b.drone.length).length} of the last ${last.length} bars had a drone` : 'No bars yet.';
    },
  });

  // ── Three chords ──
  Lab.add({
    id: 'chords', label: 'Three chords',
    about: 'How few chords each song uses, and how often each one is played. Most Velvet Underground songs live on two or three chords (I, IV and the flat seventh, ♭VII, borrowed from the blues and from rock and roll); a ballad may add a minor chord or the V. One row per song heard, its chords as bars sized by how many bars each was played.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, songs = [];
      for (let i = 0; i < S.tl.length && S.tl[i].t <= now; i++) { const v = S.tl[i].view; if (!v || v.stop || v.beatInBar !== 0) continue; let s = songs[songs.length - 1]; if (!s || s.title !== v.title || s.perf !== v.perf) songs.push(s = { title: v.title, perf: v.perf, kind: v.kindName, c: {} }); const ch = v.beatsL[v.idx]; s.c[ch.deg] = (s.c[ch.deg] || 0) + 1; }
      if (!songs.length) return 'Press Play.';
      const rows = songs.slice(-6), rh = Math.min(70 * sc, (H - 20 * sc) / rows.length), x0 = 230 * sc, COL = { I: '#50c8ff', IV: '#ff50c8', bVII: '#ff4a3a', V: '#ffe066', vi: '#9b7bff', iii: '#7fe0a0', bVI: '#ff9e5e', ii: '#aaa', bIII: '#ffb3e6' };
      cx.textBaseline = 'middle';
      rows.forEach((s, k) => { const y = 14 * sc + k * rh, ent = Object.entries(s.c).sort((a, b) => b[1] - a[1]), tot = ent.reduce((a, e) => a + e[1], 0); let x = x0;
        cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = `600 ${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(s.title, 20 * sc, y + rh * 0.35); cx.fillStyle = DIM; cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${s.kind}: ${ent.length} chords`, 20 * sc, y + rh * 0.68);
        for (const [d, n] of ent) { const w = (W - x0 - 20 * sc) * n / tot; cx.fillStyle = COL[d] || '#888'; cx.fillRect(x + 1, y + 6 * sc, w - 2, rh - 12 * sc); if (w > 30 * sc) { cx.fillStyle = '#111'; cx.textAlign = 'center'; cx.font = `600 ${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(d.replace('b', '♭'), x + w / 2, y + rh / 2); } x += w; } });
      const avg = songs.reduce((a, s) => a + Object.keys(s.c).length, 0) / songs.length;
      return `${songs.length} song${songs.length > 1 ? 's' : ''}, ${avg.toFixed(1)} chords each on average`;
    },
  });

  // ── Speed-up ──
  Lab.add({
    id: 'speed', label: 'Speed-up',
    about: 'The tempo through the current song, sampled bar by bar, with the sections shaded underneath. The pounders creep faster from verse to verse, the drone songs lurch into a faster rave-up, and the long jams accelerate the whole way through; the ballads hold still.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, i1 = S.entryAt(now), v1 = i1 >= 0 && S.tl[i1].view; if (!v1) return 'Press Play.';
      const pts = []; for (let i = 0; i <= i1; i++) { const v = S.tl[i].view; if (!v || v.perf !== v1.perf || v.title !== v1.title || v.beatInBar !== 0) continue; pts.push([S.tl[i].t, v.tempoNow, v.sectionName]); }
      if (pts.length < 2) return 'Waiting for a few bars.';
      const t0 = pts[0][0], t1 = pts[pts.length - 1][0], lo = Math.min(...pts.map(p => p[1])) - 6, hi = Math.max(...pts.map(p => p[1])) + 6, X = t => 50 * sc + (W - 70 * sc) * (t - t0) / Math.max(1, t1 - t0), Y = b => H - 40 * sc - (H - 70 * sc) * (b - lo) / (hi - lo);
      for (let k = 0; k < pts.length - 1; k++) { cx.fillStyle = SECCOL[pts[k][2]] || '#555'; cx.globalAlpha = 0.18; cx.fillRect(X(pts[k][0]), 20 * sc, X(pts[k + 1][0]) - X(pts[k][0]), H - 60 * sc); cx.globalAlpha = 1; }
      cx.strokeStyle = '#ff50c8'; cx.lineWidth = 2.5 * sc; cx.beginPath(); pts.forEach((p, k) => k ? cx.lineTo(X(p[0]), Y(p[1])) : cx.moveTo(X(p[0]), Y(p[1]))); cx.stroke();
      cx.fillStyle = DIM; cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Mono", monospace`; cx.textAlign = 'right'; cx.textBaseline = 'middle';
      for (const b of [lo + 6, hi - 6]) cx.fillText(Math.round(b), 44 * sc, Y(b));
      const first = pts[0][1], last = pts[pts.length - 1][1];
      return `${first} → ${last} BPM (${last >= first ? '+' : ''}${Math.round(100 * (last - first) / first)}%) over ${Math.round(t1 - t0)} s`;
    },
  });

  // ── Moe's beat ──
  Lab.add({
    id: 'moe', label: 'The beat',
    about: 'Every drum stroke so far, counted by where it falls in the bar (eighth notes) and what was struck. Maureen Tucker played standing, with mallets, on the bass drum and floor tom on every beat and hardly any cymbal: a steady, even pulse with no backbeat. A rock drummer (Loaded) splits the bar into kick on 1 and 3, snare on 2 and 4, hi-hat on every eighth.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, kinds = [['bass drum', [36]], ['toms', [41, 43, 45]], ['snare', [38]], ['hi-hat', [42, 46]], ['cymbals', [49, 51]], ['tambourine', [53, 54, 58, 69]]];
      let n = 0, meter = 8; const grid = kinds.map(() => new Array(8).fill(0));
      for (let i = 0; i < S.tl.length && S.tl[i].t <= now; i++) { const e = S.tl[i], v = e.view; if (!v || v.stop) continue; meter = v.meter; const pos = (v.idx % (v.meter / 2)) * 2 + (v.beatInBar === -1 ? 1 : 0);
        for (const x of e.notes) { if (x[4] !== 'drums' && x[4] !== 'tambourine') continue; const k = kinds.findIndex(kd => kd[1].includes(x[1])); if (k >= 0 && pos < 8) { grid[k][pos]++; n++; } } }
      if (!n) return 'No drums yet.';
      const x0 = 120 * sc, cw = (W - x0 - 20 * sc) / 8, rh = (H - 40 * sc) / kinds.length, mx = Math.max(1, ...grid.flat());
      cx.textBaseline = 'middle'; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`;
      kinds.forEach(([lab], k) => { cx.textAlign = 'right'; cx.fillStyle = DIM; cx.fillText(lab, x0 - 10 * sc, 14 * sc + (k + 0.5) * rh);
        for (let p = 0; p < 8; p++) { const a = grid[k][p] / mx; cx.fillStyle = FAINT; cx.fillRect(x0 + p * cw + 2, 14 * sc + k * rh + 3, cw - 4, rh - 6); cx.fillStyle = `rgba(255,80,200,${a})`; cx.fillRect(x0 + p * cw + 2, 14 * sc + k * rh + 3, cw - 4, rh - 6); } });
      cx.textAlign = 'center'; cx.fillStyle = DIM; for (let p = 0; p < 8; p++) cx.fillText(p % 2 ? '&' : String(p / 2 + 1), x0 + (p + 0.5) * cw, H - 14 * sc);
      const cym = grid[3].concat(grid[4]).reduce((a, b) => a + b, 0), back = grid[2].reduce((a, b) => a + b, 0);
      return `${n} strokes: ${Math.round(100 * cym / n)}% cymbal or hi-hat, ${Math.round(100 * back / n)}% snare${cym + back < n * 0.1 ? ' (Moe Tucker\'s way)' : ''}`;
    },
  });
})();
