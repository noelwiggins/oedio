/* AlgoPärt: tintinnabuli, the "little bells" style of Arvo Pärt, in which two kinds of voice are bound together: a
   melodic voice (M) that moves by step through the scale, and a triad voice (T) that only ever plays the notes of the tonic
   chord, the one nearest the melody note above it or below it.
   · Tintinnabuli: phrases that grow by a note each time, out of silence and back to it, an M voice and its T voice in
     the piano or the strings, a low tonic pedal struck now and then, bells.
   · Mensuration canon: the strings in five layers, each playing the same falling scale pattern (one note, then two, then
     three…) at half the speed of the layer above and an octave lower, each with its T voice, a bell tolling in threes;
     the fast voices finish first, and the piece ends when the slowest arrives.
   · Mirrors: a violin's long notes stepping outward from a central note, alternately above and below, further each time;
     a piano rising through the triad beneath, and a single bass and bell note in mirror.
   Everything is written by rule from the seed; no piece of his is quoted. */
(function () {
  'use strict';
  const C = window.Classic, { fold, near, mk } = C;
  const r = (R, a) => a[Math.floor(R() * a.length)];
  const PIECES = { tinti: 'Tintinnabuli', canon: 'Mensuration canon', mirrors: 'Mirrors' };
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));
  // the T voice: the nearest triad note above (pos 1) or below (pos -1) the M note, or the second nearest (pos 2, -2)
  const tvoice = (m, triad, pos) => { const cands = []; for (let x = m - 14; x <= m + 14; x++) if (triad.includes(((x % 12) + 12) % 12) && x !== m) cands.push(x); const up = cands.filter(x => x > m).sort((a, b) => a - b), dn = cands.filter(x => x < m).sort((a, b) => b - a); return pos === 1 ? up[0] : pos === 2 ? up[1] : pos === -1 ? dn[0] : dn[1]; };

  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const still = (ctl.still ?? 50) / 100, secs = [];
    const k = r(R, [9, 2, 4, 7, 5]), minor = piece !== 'mirrors' && R() < 0.75, scale = (minor ? C.NMIN : C.MAJ).map(x => (x + k) % 12), triad = (minor ? [0, 3, 7] : [0, 4, 7]).map(x => (x + k) % 12);
    const tonic = mk(k, minor ? [0, 3, 7] : [0, 4, 7], k, minor ? 'i' : 'I', minor ? C.NMIN : C.MAJ, k);
    const step = (m, s) => C.dia(m, s, k, minor ? C.NMIN : C.MAJ);
    if (piece === 'tinti') {
      const centre = fold(near(scale[r(R, [0, 2, 4])], 69), [64, 74]), ev = []; let t = 0;
      for (let p = 1; p <= 7; p++) {
        const dir = p % 2 ? -1 : 1, notes = []; let m = centre; for (let i = 0; i < p; i++) { notes.push(m); m = step(m, dir); }
        if (p % 2 === 0) notes.reverse();
        notes.forEach((mm, i) => { const d = i === notes.length - 1 ? 8 : 4; ev.push([t, 'm', mm, d - 0.2, 0.45, 'melody (M voice)']); ev.push([t, 't', tvoice(mm - 12, triad, i % 2 ? -1 : 1), d - 0.2, 0.36, 'triad (T voice)']); t += d; });
        if (p % 2 === 1) ev.push([t - 8, 'bass', fold(near(k, 33), [26, 40]), 16, 0.4, 'tonic pedal']);
        if (p === 4 || p === 7) ev.push([t - 8, 'bell', fold(near(k, 84), [76, 90]), 12, 0.32, 'bell']);
        t += Math.round(4 + 8 * still);                                            // silence between phrases
      }
      secs.push({ name: 'tinti', label: 'Phrases growing out of silence', bars: Math.ceil(t / 16), len: t + 8, chords: per([tonic], Math.ceil(t / 4) + 2), events: ev, keyPc: k, minor, tempoAt: tt => tt > t - 16 ? 0.75 : 1 });
      return { title: `Tintinnabuli in ${C.NAMEF[k]} ${minor ? 'minor' : 'major'}`, pieceName: PIECES.tinti, keyPc: k, minor, beats: 4, sub: 4, tempo: 48, secs };
    }
    if (piece === 'canon') {
      // the falling pattern: from the top note, one note, then two, then three… down the scale
      const top = fold(near(k, 81), [79, 86]), pat = []; for (let n = 1; n <= 7; n++) for (let i = 0; i < n; i++) { let m = top; for (let s = 0; s < i; s++) m = step(m, -1); pat.push([m, i === n - 1 ? 2 : 1]); }
      const ev = [], layers = [['v1', 1, 0, 'first violins'], ['v2', 2, -12, 'second violins'], ['vla', 4, -24, 'violas'], ['vc', 8, -36, 'cellos'], ['cb', 16, -48, 'basses']], unit = 2;
      for (let i = 0; i < 3; i++) ev.push([i * 6, 'bell', fold(near(k, 81), [72, 90]), 8, 0.4, 'bell']);
      let end = 0;
      layers.forEach(([role, mult, tr, part], li) => { let t = 18 + li * 2; for (const [m, d] of pat) { if (t > 18 + 90 * mult * 0.5 + 40 && li < 4) break; const len = d * unit * mult; ev.push([t, role, m + tr, len - 0.2, 0.34 + 0.06 * li, part]); if (li % 2 === 0) ev.push([t, role === 'v1' ? 'v2' : role, tvoice(m + tr, triad, -1), len - 0.2, 0.26, part + ' (T voice)']); t += len; } end = Math.max(end, t); });
      const L = Math.min(end, 360);
      [0, 3, 7, 12].forEach((x, j) => ev.push([L, ['cb', 'vc', 'vla', 'v1'][j], fold(near((k + (minor ? [0, 3, 7, 0][j] : [0, 4, 7, 0][j])) % 12, [36, 48, 60, 72][j]), [28, 90]), 24, 0.45, 'final chord']));
      ev.push([L, 'bell', fold(near(k, 81), [72, 90]), 24, 0.35, 'bell']);
      secs.push({ name: 'canon', label: 'Five layers, each half the speed', bars: Math.ceil((L + 24) / 16), len: L + 26, chords: per([tonic], Math.ceil((L + 26) / 4)), events: ev.filter(e => e[0] <= L), keyPc: k, minor, tempoAt: tt => tt > L - 8 ? 0.6 : 1 });
      return { title: `Canon in ${C.NAMEF[k]} ${minor ? 'minor' : 'major'}`, pieceName: PIECES.canon, keyPc: k, minor, beats: 4, sub: 4, tempo: 84, secs };
    }
    // mirrors: violin stepping outward from a centre; piano rising through the triad
    const centre = fold(near(scale[4], 69), [64, 72]), ev = []; let t = 0;
    for (let n = 1; n <= 9; n++) {
      const dir = n % 2 ? 1 : -1, path = []; let m = centre; for (let i = 0; i < Math.ceil(n / 2); i++) { m = step(m, dir); } path.push(m, centre);
      for (const mm of path) { ev.push([t, 'vln', mm, 11.5, 0.42 + 0.04 * Math.sin(n), 'violin (M voice)']);
        const tri = [0, 1, 2].map(j => fold(near(triad[j], 60 + j * 4), [55, 72])).sort((a, b) => a - b);
        for (let j = 0; j < 3; j++) ev.push([t + j * 4, 'pno', tri[j] + (n % 3 === 2 ? 12 : 0), 3.6, 0.32, 'piano triad (T voice)']);
        if (n % 2) ev.push([t, 'pno', fold(near(k, 36), [28, 44]), 11, 0.3, 'bass and bell']); else ev.push([t, 'bell', fold(near(k, 84), [76, 90]), 11, 0.26, 'bass and bell']);
        t += 12; }
    }
    secs.push({ name: 'mirrors', label: 'Stepping outward', bars: Math.ceil(t / 12), len: t + 12, chords: per([tonic], Math.ceil(t / 4) + 3), events: ev, keyPc: k, minor: false, tempoAt: tt => tt > t - 24 ? 0.8 : 1 });
    return { title: `Mirrors in ${C.NAMEF[k]} major`, pieceName: PIECES.mirrors, keyPc: k, minor: false, beats: 3, sub: 4, tempo: 52, secs };
  }

  C.register({
    cls: 'PartScore', name: 'algopart', salt: 0x1935, seed: 1935, sigKeys: ['piece', 'still'],
    defaultsCtl: { piece: 'auto', tempo: 0, still: 50 },
    build, cast: ens => ({ m: C.pick(ens, ['piano', 'violin', 'vlns']), t: C.pick(ens, ['piano', 'viola']), bass: C.pick(ens, ['piano', 'cb']), bell: C.pick(ens, ['chimes', 'glock']), vln: C.pick(ens, ['violin', 'vlns']), pno: C.pick(ens, ['piano']),
      v1: C.pick(ens, ['vlns', 'violin']), v2: C.pick(ens, ['vlns', 'violin']), vla: C.pick(ens, ['viola', 'vcs']), vc: C.pick(ens, ['vcs', 'cello']), cb: C.pick(ens, ['cb', 'vcs']) }),
    instruments: ['piano', 'violin', 'vlns', 'viola', 'vcs', 'cb', 'chimes', 'pipe', 'cello'],
    ens: ['piano', 'violin', 'vlns', 'viola', 'vcs', 'cb', 'chimes'],
    vol: { piano: 1.2, violin: 1.3, vlns: 1, viola: 0.95, vcs: 0.95, cb: 0.95, chimes: 0.95, pipe: 0.8, cello: 1 },
    lead: { parts: ['melody (M voice)', 'violin (M voice)', 'first violins'], inst: 'piano', note: 'the melodic (M) voice' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['tinti', 'Tintinnabuli'], ['canon', 'Mensuration canon'], ['mirrors', 'Mirrors']],
        info: 'Tintinnabuli: phrases growing out of silence, a melody and its triad voice. Mensuration canon: five string layers playing one falling pattern at five speeds. Mirrors: a violin stepping outward from a centre note over a rising piano triad.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 120, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'still', label: 'Silence', min: 0, max: 100, fmt: x => x + '%', info: 'How long the silences between phrases last. Pärt: "I have discovered that it is enough when a single note is beautifully played."' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Tintinnabuli, canons and mirrors' : PIECES[s.piece]}: a melody voice bound to a triad voice.`,
    look: { paper: '#101214', line: 'rgba(255,255,255,.08)', ink: '#f2f2f0', ink2: 'rgba(242,242,240,.55)', accent: '#d9c7a0', inks: ['#f2f2f0', '#d9c7a0', '#8fa3b8', '#a0a0a0', '#6f7d8c'],
      roles: [[['melody (M voice)', 'violin (M voice)', 'first violins', 'final chord'], 'M voice'], [['triad (T voice)', 'piano triad (T voice)', 'first violins (T voice)', 'second violins', 'violas (T voice)'], 'T voice'], [['violas', 'cellos', 'cellos (T voice)', 'basses', 'basses (T voice)'], 'Slower layers'], [['bell', 'tonic pedal', 'bass and bell'], 'Bell, pedal']], ranges: [[55, 90], [43, 84], [24, 66], [26, 92]], span: 12 },
  });
})();
