/* Analysis views for AlgoHead (with the jazz tab's Harmony, Key cycle, Solos, Feel and Interplay): the show as a set list
   with its segues and the notes each pair of keys share; the energy of the performance with its peaks and who was
   playing; the bass as a counter-melody to the lead; the two drummers against each other; and the modes of the jams,
   measured from the notes the lead guitar played. */
(function () {
  'use strict';
  const Lab = window.ProcLab, { NAMES, PAL, INK, DIM, FAINT, mmss, noteName } = Lab.util;
  const MODES = { Ionian: [0, 2, 4, 5, 7, 9, 11], Mixolydian: [0, 2, 4, 5, 7, 9, 10], Dorian: [0, 2, 3, 5, 7, 9, 10], Lydian: [0, 2, 4, 6, 7, 9, 11], Aeolian: [0, 2, 3, 5, 7, 8, 10] };
  const CHAR = { Mixolydian: [10, '♭7'], Dorian: [9, '♮6'], Lydian: [6, '♯4'], Aeolian: [8, '♭6'], Ionian: [11, '7'] };
  const SECTION = { intro: 'Intro', verse: 'Verse', chorus: 'Chorus', solo: 'Guitar solo', tag: 'Tag', theme: 'Theme', jam: 'Jam', peak: 'Peak', drift: 'Drift', transition: 'Transition', groove: 'Groove', riff: 'Riff', drums: 'Drums', space: 'Space' };
  const label = n => (window.Proc.INSTRUMENTS[n] || {}).label || n;
  const last = S => { const i = S.entryAt(Lab.frozen ?? S.now); return i >= 0 ? S.tl[i] : null; };
  Object.assign(Lab.config, {
    keyHint: v => v.kind && v.kind !== 'song' && v.keyPc !== undefined && v.mode ? { pc: v.keyPc, minor: v.mode === 'Dorian' || v.mode === 'Aeolian', mode: v.mode } : null,
    swing: false, soloSections: ['solo', 'jam', 'peak', 'drift'],
    title: P => { const e = P.timeline[0]; return e && e.view ? (e.view.show || []).map(t => t.title).join(' > ') : 'AlgoHead'; },
    form: [
      { label: 'Tune', get: v => v.title || '' },
      { label: 'Section', get: v => SECTION[v.section] || v.section || '' },
      { label: 'Key', get: v => v.key || (v.free ? 'free' : '') },
      { label: 'Lead', get: v => v.who && ['solo', 'jam', 'peak', 'drift', 'theme', 'intro'].includes(v.section) ? label(v.who) : v.section === 'verse' || v.section === 'chorus' ? 'voices' : '' },
    ],
    colorOf: lab => ({ Drums: '#e06f6f', Space: '#5fa8ff', Peak: '#ff9e7a', Jam: '#e8a23a', Verse: '#6fc2a6', Chorus: '#8fd16f' })[lab],
  });
  const baseWhy = Lab.config.why;
  Lab.config.why = (f, S) => {
    const v = f.e.view, extra = { vocal: 'The song\'s melody (written by rule over the changes), played where the singers would be: pedal steel, else lead guitar.', harmony: 'A harmony voice, a third above the melody in the key.', fill: 'A lead-guitar fill between the sung lines.', theme: 'The theme: a melody written over the vamp (or the song), stated before the jam.', feedback: 'Space: a guitar note swelled in with the volume pedal and left to feed back.', bomb: 'Space: a "bomb", a very low bass note dropped into the silence.', beam: 'Space: the drone.', cluster: 'Space: a cluster of neighbouring notes on the piano.', drums2: 'The second drummer, playing figures across the first one\'s beat.', riff: 'The riff the odd-meter jam is built on.' }[f.part];
    if (v.section === 'drums' && v.cycles) return `${label(f.inst)} in Drums: one drummer counts in ${v.cycles[0]}, the other in cycles of ${v.cycles[1]} eighth notes, so their accents keep meeting and parting.`;
    return [extra, v.free ? '' : baseWhy(f, S)].filter(Boolean).join(' ');
  };

  // ── Show: the set list, its segues and the notes each pair of keys share ──
  Lab.add({
    id: 'show', label: 'Show',
    about: 'The performance as a set list. The arrows are segues: the band plays from one piece into the next without stopping, and the next key is chosen to share as many notes as possible with the last (listed on each arrow, with the notes they share), so a long note held across the join belongs to both. The lit piece is playing now; under each, its kind, key and length so far.',
    draw(cx, W, H, S) {
      const e = last(S), v = e && e.view, sc = W / 1000;
      if (!v) return 'Press Play to see the set.';
      // how long each piece has played so far
      const dur = {}; for (let i = 0; i <= S.entryAt(S.now) && i < S.tl.length; i++) { const w = S.tl[i].view; if (w && w.perf === v.perf) dur[w.ti] = (dur[w.ti] || 0) + S.tl[i].d; }
      const n = v.show.length, cols = Math.min(n, 3), rows = Math.ceil(n / cols), bw = (W - 60 * sc) / cols, bh = Math.min(130 * sc, (H - 30 * sc) / rows - 30 * sc);
      const pos = i => [30 * sc + (i % cols) * bw, 20 * sc + Math.floor(i / cols) * (bh + 40 * sc)];
      const pcs = t => { const m = t.key.match(/^(\S+) (\S+)/); if (!m) return null; const k = NAMES.indexOf(m[1]); const mode = m[2] === 'major' ? 'Ionian' : m[2]; return MODES[mode] ? MODES[mode].map(x => (k + x) % 12) : null; };
      v.show.forEach((t, i) => {
        const [x, y] = pos(i), on = i === v.ti, done = i < v.ti;
        cx.fillStyle = on ? 'rgba(232,162,58,.22)' : 'rgba(255,255,255,.05)'; cx.strokeStyle = on ? '#e8a23a' : 'rgba(255,255,255,.15)'; cx.lineWidth = 1.5 * sc;
        cx.fillRect(x, y, bw - 50 * sc, bh); cx.strokeRect(x, y, bw - 50 * sc, bh);
        cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.fillStyle = done ? DIM : INK; cx.font = `600 ${Math.round(14 * sc)}px "IBM Plex Serif", Georgia, serif`; cx.fillText(t.title, x + 14 * sc, y + 28 * sc);
        cx.font = `${Math.round(11.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM;
        cx.fillText({ song: 'song', jam: 'modal jam', shuffle: 'Bo Diddley beat', odd: 'odd-meter jam', drums: 'two drummers', space: 'free, no beat' }[t.kind] || t.kind, x + 14 * sc, y + 48 * sc);
        if (t.key) cx.fillText(t.key, x + 14 * sc, y + 66 * sc);
        if (dur[i]) cx.fillText(mmss(dur[i]) + (on ? ' so far' : ''), x + 14 * sc, y + 84 * sc);
        if (on) { cx.fillStyle = '#e8a23a'; cx.fillRect(x + 14 * sc, y + bh - 16 * sc, 6 * sc, 6 * sc); cx.fillStyle = INK; cx.fillText('now: ' + (SECTION[v.section] || v.section), x + 26 * sc, y + bh - 10 * sc); }
        // the segue arrow to the next piece
        if (i < n - 1) {
          const [x2, y2] = pos(i + 1), a = pcs(t), b = pcs(v.show[i + 1]), common = a && b ? a.filter(p => b.includes(p)) : null;
          cx.strokeStyle = 'rgba(255,255,255,.45)'; cx.fillStyle = '#7fd1c2'; cx.font = `600 ${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`;
          if (y2 === y) { cx.fillText('>', x + bw - 38 * sc, y + bh / 2); if (common) { cx.font = `${Math.round(9.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(common.length + '/7', x + bw - 42 * sc, y + bh / 2 + 16 * sc); } }
          else { cx.fillText('>', x + bw - 38 * sc, y + bh - 10 * sc); }
        }
      });
      const cur = v.show[v.ti], nxt = v.show[v.ti + 1], a = cur && pcs(cur), b = nxt && pcs(nxt), common = a && b ? a.filter(p => b.includes(p)) : [];
      return nxt ? `Now: ${cur.title} > next: ${nxt.title}${common.length ? ` · ${common.length} notes in common (${common.map(p => NAMES[p]).join(' ')})` : ''}` : `Now: ${cur.title}, the last piece of the set`;
    },
  });

  // ── Energy: the build to the peaks ──
  const EN = { n: 0, bins: [], t0: null };
  Lab.add({
    id: 'energy', label: 'Energy',
    reset() { EN.n = 0; EN.bins = []; EN.t0 = null; },
    about: 'The energy of the whole performance so far, in two-second slices: how many notes, how loud, and how high, all together (the curve), with the peaks marked (the band\'s climaxes, where the energy tops the slices around it by a clear margin). Under it, a lane for each player, brighter where they played more: you can see who drives each build and who drops out for Space. The bands behind the curve are the pieces of the set.',
    draw(cx, W, H, S) {
      const sc = W / 1000; if (S.start0 === null) return 'Press Play: the energy is measured as the band plays.';
      if (EN.t0 === null) EN.t0 = S.start0;
      for (; EN.n < S.flat.length; EN.n++) { const f = S.flat[EN.n]; if (f.t > S.now) break; const k = Math.floor((f.t - EN.t0) / 2); const B = EN.bins[k] = EN.bins[k] || { e: 0, by: {}, ti: f.e.view.ti, title: f.e.view.title }; const w = f.vel * (1 + Math.max(0, f.m - 48) / 48); B.e += w; B.by[f.inst] = (B.by[f.inst] || 0) + w; }
      const N = Math.max(EN.bins.length, 30), x0 = 110 * sc, w = W - 20 * sc - x0, gy = 20 * sc, gh = H * 0.42, X = k => x0 + k / N * w;
      const mx = Math.max(1, ...EN.bins.map(B => B ? B.e : 0));
      // the pieces
      let prevTi = null, start = 0; for (let k = 0; k <= EN.bins.length; k++) { const B = EN.bins[k]; const ti = B ? B.ti : prevTi; if (ti !== prevTi || k === EN.bins.length) { if (prevTi !== null) { cx.fillStyle = PAL[prevTi % PAL.length]; cx.globalAlpha = 0.08; cx.fillRect(X(start), gy, X(k) - X(start), gh); cx.globalAlpha = 1; } prevTi = ti; start = k; } }
      const sm = EN.bins.map((B, k) => { let s = 0, c = 0; for (let j = k - 1; j <= k + 1; j++) if (EN.bins[j]) { s += EN.bins[j].e; c++; } return c ? s / c : 0; });
      cx.strokeStyle = '#ffb347'; cx.lineWidth = 2.2 * sc; cx.beginPath(); sm.forEach((e, k) => cx[k ? 'lineTo' : 'moveTo'](X(k + 0.5), gy + gh - e / mx * gh)); cx.stroke();
      const peaks = []; sm.forEach((e, k) => { const win = sm.slice(Math.max(0, k - 8), k + 9); if (e === Math.max(...win) && e > 0.75 * Math.max(...sm) && win.length > 8) peaks.push(k); });
      cx.fillStyle = '#fff'; cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center';
      for (const k of peaks) { const yy = gy + gh - sm[k] / mx * gh; cx.beginPath(); cx.arc(X(k + 0.5), yy, 4 * sc, 0, Math.PI * 2); cx.fill(); cx.fillText('peak ' + mmss(k * 2), X(k + 0.5), yy - 10 * sc); }
      // lanes per player
      const insts = S.cfg.instruments.filter(n => EN.bins.some(B => B && B.by[n])), ly = gy + gh + 20 * sc, lh = Math.min(20 * sc, (H - ly - 20 * sc) / Math.max(1, insts.length));
      const imx = {}; for (const n of insts) imx[n] = Math.max(...EN.bins.map(B => (B && B.by[n]) || 0));
      cx.textAlign = 'right'; cx.textBaseline = 'middle';
      insts.forEach((n, r) => { const y = ly + r * lh; cx.fillStyle = DIM; cx.fillText(label(n), x0 - 8 * sc, y + lh / 2); EN.bins.forEach((B, k) => { const val = B && B.by[n] ? B.by[n] / imx[n] : 0; if (!val) return; cx.fillStyle = S.color(n); cx.globalAlpha = 0.15 + 0.85 * val; cx.fillRect(X(k), y + 1, Math.max(1, w / N - 0.5), lh - 2); }); cx.globalAlpha = 1; });
      cx.textBaseline = 'alphabetic';
      return `${peaks.length} peak${peaks.length === 1 ? '' : 's'} so far${peaks.length ? ' at ' + peaks.map(k => mmss(k * 2)).join(', ') : ''}`;
    },
  });

  // ── Counterpoint: the bass against the lead ──
  Lab.add({
    id: 'counter', label: 'Bass & lead',
    options: [{ key: 'win', label: 'Window', choices: [['20', '20 s'], ['60', '1 min'], ['all', 'All']], def: '60' }],
    about: 'The bass as a second melody rather than a foundation. Above: the lead line and the bass line over the last seconds. Below, measured beat by beat in the window: how the two move against each other (contrary: one up, one down; similar: the same direction; oblique: one holds while the other moves; parallel: the same interval, a special case of similar), and which note of the chord the bass plays (a bass that only played roots would show 100% roots). The more contrary motion and the fewer roots, the more the bass is a counter-melody.',
    draw(cx, W, H, S, o) {
      const sc = W / 1000, t1 = Lab.frozen ?? S.now, t0 = o.win === 'all' ? (S.start0 || 0) : t1 - +o.win;
      const leadI = S.settings.ens.includes('lgtr') ? 'lgtr' : null, bassI = 'ebass', notes = (o.win === 'all' ? S.flat : S.notesIn(t0, t1)).filter(f => f.t >= t0 && f.t <= t1);
      const lead = notes.filter(f => f.inst === leadI && ['solo', 'theme', 'fill'].includes(f.part)), bass = notes.filter(f => f.inst === bassI);
      // beat by beat: the last note started by each in that beat
      const byBeat = {}; for (const f of lead) (byBeat[f.i] = byBeat[f.i] || {}).l = f.m; for (const f of bass) (byBeat[f.i] = byBeat[f.i] || {}).b = f.m;
      const idx = Object.keys(byBeat).map(Number).sort((a, b) => a - b); let pl = null, pb = null; const mot = { contrary: 0, similar: 0, oblique: 0, parallel: 0 };
      for (const i of idx) { const { l, b } = byBeat[i]; if (l !== undefined && b !== undefined && pl !== null && pb !== null) { const dl = Math.sign(l - pl), db = Math.sign(b - pb); if (!dl && !db) {} else if (!dl || !db) mot.oblique++; else if (dl !== db) mot.contrary++; else if (l - b === pl - pb) mot.parallel++; else mot.similar++; } if (l !== undefined) pl = l; if (b !== undefined) pb = b; }
      const fn = { root: 0, third: 0, fifth: 0, seventh: 0, other: 0 }; for (const f of bass) { const v = f.e.view; if (!v || !v.beatsL) continue; const c = v.beatsL[v.idx]; const rel = ((f.m - c.root) % 12 + 12) % 12; const t = c.tones.map(x => x % 12); fn[rel === 0 ? 'root' : rel === t[1] ? 'third' : rel === t[2] ? 'fifth' : rel === t[3] ? 'seventh' : 'other']++; }
      // the two lines
      const x0 = 30 * sc, w = W * 0.6 - x0, gy = 20 * sc, gh = H - 50 * sc, all = lead.concat(bass), lo = Math.min(28, ...all.map(f => f.m)), hi = Math.max(84, ...all.map(f => f.m)), X = t => x0 + (t - t0) / (t1 - t0) * w, Y = m => gy + gh - (m - lo) / (hi - lo) * gh;
      for (const [arr, col] of [[lead, S.color('lgtr')], [bass, S.color('ebass')]]) { cx.strokeStyle = col; cx.lineWidth = 1.8 * sc; cx.beginPath(); arr.forEach((f, k) => cx[k ? 'lineTo' : 'moveTo'](X(f.t), Y(f.m))); cx.stroke(); }
      cx.fillStyle = DIM; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'left'; cx.fillText('lead guitar (top) and bass (below)', x0, H - 12 * sc);
      // the numbers
      const x1 = W * 0.64, tm = Object.values(mot).reduce((a, b) => a + b, 0) || 1, tf = Object.values(fn).reduce((a, b) => a + b, 0) || 1, bwid = W - 30 * sc - x1;
      cx.fillStyle = INK; cx.font = `600 ${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText('How they move against each other', x1, 30 * sc);
      Object.entries(mot).forEach(([k, n], r) => { const y = 48 * sc + r * 22 * sc; cx.fillStyle = FAINT; cx.fillRect(x1 + 80 * sc, y, bwid - 80 * sc, 12 * sc); cx.fillStyle = k === 'contrary' ? '#7fd1c2' : '#e8a23a'; cx.fillRect(x1 + 80 * sc, y, (bwid - 80 * sc) * n / tm, 12 * sc); cx.fillStyle = DIM; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${k} ${Math.round(100 * n / tm)}%`, x1, y + 10 * sc); });
      cx.fillStyle = INK; cx.font = `600 ${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText('What the bass plays in the chord', x1, 160 * sc);
      Object.entries(fn).forEach(([k, n], r) => { const y = 178 * sc + r * 22 * sc; cx.fillStyle = FAINT; cx.fillRect(x1 + 80 * sc, y, bwid - 80 * sc, 12 * sc); cx.fillStyle = k === 'root' ? '#9aa0a6' : '#b98be0'; cx.fillRect(x1 + 80 * sc, y, (bwid - 80 * sc) * n / tf, 12 * sc); cx.fillStyle = DIM; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${k} ${Math.round(100 * n / tf)}%`, x1, y + 10 * sc); });
      return bass.length ? `Bass: ${Math.round(100 * fn.root / tf)}% roots · contrary motion to the lead ${Math.round(100 * mot.contrary / tm)}% of moves` : 'Waiting for the bass.';
    },
  });

  // ── Drummers: two kits ──
  Lab.add({
    id: 'drummers', label: 'Drummers',
    about: 'The two drummers side by side over the last two bars: the first kit (left) keeping the groove, the second (right) playing figures across it, often in threes against the beat. Each dot is a stroke, sized by how hard. Under them, how many strokes of the two fall together (within a sixteenth note): high in a plain groove, lower when the second drummer plays across the beat. In Drums, the counts each drummer is playing in.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, i1 = S.entryAt(now), i0 = Math.max(0, i1 - 7), e = i1 >= 0 ? S.tl[i1] : null, v = e && e.view;
      if (!v) return 'Press Play to see the drummers.';
      const ROWS = [['crash/ride', [49, 51, 53, 57]], ['hi-hat', [42, 44, 46]], ['snare', [38, 37, 40]], ['high tom', [48, 50]], ['low tom', [45, 41, 43, 47]], ['kick', [36, 35]]];
      const kits = [['kit', 'First drummer'], ['kit2', 'Second drummer']], gw = (W - 180 * sc) / 2, rh = (H - 100 * sc) / ROWS.length, strokes = { kit: [], kit2: [] };
      kits.forEach(([kn, title], k) => {
        const gx = 110 * sc + k * (gw + 40 * sc), gy = 40 * sc;
        cx.fillStyle = INK; cx.font = `600 ${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.fillText(title, gx, 20 * sc);
        ROWS.forEach(([lab], r) => { if (k === 0) { cx.fillStyle = DIM; cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'right'; cx.fillText(lab, gx - 8 * sc, gy + (r + 0.5) * rh); } cx.fillStyle = FAINT; cx.fillRect(gx, gy + (r + 0.5) * rh, gw, 1); });
        for (let b = 0; b <= 8; b++) { cx.fillStyle = b % 4 === 0 ? 'rgba(255,255,255,.3)' : FAINT; cx.fillRect(gx + b / 8 * gw, gy, 1, rh * ROWS.length); }
        for (let i = i0; i <= i1; i++) for (const n of S.tl[i].notes) { if (n[0] !== kn) continue; const r = ROWS.findIndex(([, ks]) => ks.includes(n[1])); if (r < 0) continue; const pos = i - i0 + (n[5] || 0); strokes[kn].push(pos); cx.fillStyle = S.color(kn); cx.globalAlpha = 0.5 + 0.5 * n[3]; cx.beginPath(); cx.arc(gx + pos / 8 * gw, gy + (r + 0.5) * rh, (2 + 6 * n[3]) * sc, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = 1; }
      });
      const a = strokes.kit, b = strokes.kit2, together = b.filter(q => a.some(p => Math.abs(p - q) < 0.13)).length, pct = a.length && b.length ? Math.round(100 * together / b.length) : 0;
      cx.fillStyle = INK; cx.textAlign = 'left'; cx.font = `${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`;
      cx.fillText(b.length ? `Strokes together: ${pct}% of the second drummer's strokes land with the first's.` : 'The second drummer is not playing here.', 110 * sc, H - 40 * sc);
      if (v.cycles) cx.fillText(`Drums: the first drummer counts in ${v.cycles[0]} beats, the second in cycles of ${v.cycles[1]} eighth notes; they line up every ${lcm(v.cycles[0] * 2, v.cycles[1])} eighths.`, 110 * sc, H - 20 * sc);
      return v.cycles ? `Drums: ${v.cycles[0]} against ${v.cycles[1]}` : `${v.groove === 'two' ? 'Country two-beat' : v.groove === 'rock' ? 'Rock beat' : v.groove === 'bo' ? 'Bo Diddley beat' : v.groove === 'odd' ? 'Odd-meter groove' : v.groove === 'jam' ? 'Jamming: the ride, with the second drummer in threes' : v.groove} · ${pct}% together`;
    },
  });
  const gcd = (a, b) => b ? gcd(b, a % b) : a, lcm = (a, b) => a / gcd(a, b) * b;

  // ── Modes: what the lead guitar plays, degree by degree ──
  const MD = { n: 0, by: {} };
  Lab.add({
    id: 'modes', label: 'Modes',
    reset() { MD.n = 0; MD.by = {}; },
    about: 'The jams are modal: one or two chords, and a mode the lead plays in. The wheel shows the twelve degrees above the tonic of the piece now, with the notes the lead guitar has played in it (longer spokes for more), the mode\'s seven notes ringed, and its characteristic note (the one that tells it from the major scale: Mixolydian\'s flat seventh, Dorian\'s natural sixth over a minor third, Lydian\'s sharp fourth) lit. Notes outside the mode are the chromatic passing notes. On the right, each piece so far with its mode and how much of the lead\'s playing stayed inside it.',
    draw(cx, W, H, S) {
      const sc = W / 1000;
      for (; MD.n < S.flat.length; MD.n++) { const f = S.flat[MD.n]; if (f.t > S.now) break; const v = f.e.view; if (!v || v.keyPc === undefined || f.inst !== 'lgtr' || !['solo', 'theme', 'fill'].includes(f.part)) continue; const k = v.perf + ':' + v.ti; const B = MD.by[k] = MD.by[k] || { title: v.title, mode: v.mode, key: v.keyPc, deg: new Array(12).fill(0), n: 0 }; B.deg[((f.m - v.keyPc) % 12 + 12) % 12] += f.len; B.n++; }
      const e = last(S), v = e && e.view; if (!v) return 'Press Play.';
      const B = MD.by[v.perf + ':' + v.ti], mode = v.mode && MODES[v.mode], cxm = W * 0.3, cym = H * 0.5, R = Math.min(H * 0.38, W * 0.22);
      if (!mode || !B) { cx.fillStyle = DIM; cx.font = `${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'left'; cx.fillText(v.free ? 'Drums and Space have no mode.' : 'Waiting for the lead guitar.', 30 * sc, 40 * sc); }
      else {
        const mx = Math.max(...B.deg) || 1, DN = ['1', '♭2', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7'], ch = CHAR[v.mode];
        cx.strokeStyle = FAINT; cx.beginPath(); cx.arc(cxm, cym, R, 0, Math.PI * 2); cx.stroke();
        for (let d = 0; d < 12; d++) {
          const a = d / 12 * Math.PI * 2 - Math.PI / 2, inMode = mode.includes(d), isChar = ch && ch[0] === d, r = R * (0.1 + 0.9 * B.deg[d] / mx);
          cx.strokeStyle = isChar ? '#7fd1c2' : inMode ? '#e8a23a' : '#e06f6f'; cx.lineWidth = 9 * sc; cx.globalAlpha = 0.9; cx.beginPath(); cx.moveTo(cxm + Math.cos(a) * R * 0.08, cym + Math.sin(a) * R * 0.08); cx.lineTo(cxm + Math.cos(a) * r, cym + Math.sin(a) * r); cx.stroke(); cx.globalAlpha = 1;
          const lx = cxm + Math.cos(a) * (R + 22 * sc), ly = cym + Math.sin(a) * (R + 22 * sc);
          if (inMode) { cx.strokeStyle = isChar ? '#7fd1c2' : 'rgba(255,255,255,.6)'; cx.lineWidth = 1.5 * sc; cx.beginPath(); cx.arc(lx, ly, 13 * sc, 0, Math.PI * 2); cx.stroke(); }
          cx.fillStyle = inMode ? INK : DIM; cx.font = `600 ${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(DN[d], lx, ly - 5 * sc); cx.font = `${Math.round(8.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM; cx.fillText(NAMES[(v.keyPc + d) % 12], lx, ly + 6 * sc);
        }
      }
      // the pieces so far
      const x1 = W * 0.6; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.fillStyle = INK; cx.font = `600 ${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText('The lead guitar, piece by piece', x1, 30 * sc);
      Object.values(MD.by).slice(-8).forEach((P, r) => { const y = 56 * sc + r * 38 * sc, md = MODES[P.mode], tot = P.deg.reduce((a, b) => a + b, 0) || 1, inside = md ? md.reduce((a, d) => a + P.deg[d], 0) / tot : 0;
        cx.fillStyle = INK; cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${P.title}: ${NAMES[P.key]} ${P.mode === 'Ionian' ? 'major' : P.mode}`, x1, y);
        cx.fillStyle = FAINT; cx.fillRect(x1, y + 7 * sc, W - 40 * sc - x1, 8 * sc); cx.fillStyle = '#e8a23a'; cx.fillRect(x1, y + 7 * sc, (W - 40 * sc - x1) * inside, 8 * sc); cx.fillStyle = DIM; cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${Math.round(inside * 100)}% inside the mode · ${P.n} notes`, x1, y + 28 * sc); });
      if (!B || !mode) return v.free ? 'No mode in Drums and Space.' : '';
      const tot = B.deg.reduce((a, b) => a + b, 0) || 1, ch = CHAR[v.mode];
      return `${NAMES[v.keyPc]} ${v.mode === 'Ionian' ? 'major' : v.mode}${v.vamp ? ' (vamp ' + v.vamp + ')' : ''} · characteristic ${ch ? ch[1] : ''} ${ch ? Math.round(100 * B.deg[ch[0]] / tot) + '% of the lead' : ''} · ${Math.round(100 * mode.reduce((a, d) => a + B.deg[d], 0) / tot)}% inside the mode`;
    },
  });
})();
