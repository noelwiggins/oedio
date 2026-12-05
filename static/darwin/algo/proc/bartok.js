/* AlgoBartók: folk music and night sounds the way Béla Bartók heard them.
   · Night music: a cluster of close notes held by the high strings at the edge of hearing; out of it, little calls (trills,
     chirps, flecks of celesta-like bells, a pizzicato tick), and in the middle a lonely chant-like tune.
   · Folk dance: an "aksak" (limping) meter of 2+2+3, a drone of open fifths in the cellos, a fiddle tune in the folk modes
     (Lydian, Dorian, the "acoustic" scale with its raised fourth and flat seventh) with grace notes, the piano struck like
     a drum on the group starts, getting faster.
   · Mirror canon: a tune in the violins answered a bar later by the cellos upside down, every interval inverted around a
     central note, building to a climax placed at the golden section (about 62% of the way through), then fading.
   Everything is written by rule from the seed; no folk tune or theme of his is quoted. */
(function () {
  'use strict';
  const C = window.Classic, { fold, near, mk } = C;
  const r = (R, a) => a[Math.floor(R() * a.length)];
  const PIECES = { night: 'Night music', dance: 'Folk dance', mirror: 'Mirror canon' };
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));
  const drone = (k, sc) => { const c = mk(k, [0, 7], k, 'drone', sc, k); c.sym = C.NAME[k] + '5 (drone)'; return c; };

  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const wild = (ctl.wild ?? 50) / 100, secs = [];
    if (piece === 'night') {
      const k = r(R, [4, 9, 1, 6]), L = 192, ev = [], base = fold(near(k, 74), [70, 80]);
      for (let t = 0; t < L; t += 32) [0, 1, 2, 3].slice(0, 3 + (t / 32) % 2).forEach(d => ev.push([t, 'cl', base + d, 31.5, 0.18 + 0.04 * Math.sin(t / 40), 'cluster']));
      let t = 6; while (t < L) { const kind = r(R, ['trill', 'chirp', 'bell', 'tick', 'tick', 'chirp', 'low']);
        if (kind === 'trill') { const m = fold(near(k + r(R, [1, 6, 11]), 86), [80, 93]); for (let i = 0; i < 6; i++) ev.push([t + i * 0.5, 'fl', i % 2 ? m + 1 : m, 0.5, 0.35, 'bird calls']); }
        else if (kind === 'chirp') { const m = fold(near(k + r(R, [3, 8, 10]), 84), [76, 93]); [0, -3, 2, -6].slice(0, 2 + Math.floor(R() * 3)).forEach((d, i) => ev.push([t + i * 0.35, 'ww', m + d, 0.35, 0.33, 'bird calls'])); }
        else if (kind === 'bell') ev.push([t, 'bell', fold(near(k + r(R, [1, 4, 6, 9]), 88), [80, 100]), 3, 0.3, 'bells']);
        else if (kind === 'low') { [0, 1, 6].forEach(d => ev.push([t, 'pno', fold(near(k + d, 36), [28, 46]), 6, 0.3, 'low piano'])); }
        else ev.push([t, 'pizz', fold(near(k + r(R, [0, 2, 5, 7]), 72), [60, 86]), 1, 0.3, 'pizzicato']);
        t += r(R, [3, 5, 7, 2, 9, 4]) * (1.4 - wild * 0.7); }
      // the chant in the middle third: a narrow modal tune with tritones, in the violas
      { const mode = [0, 1, 3, 6, 7, 10].map(x => (x + k) % 12); let m = fold(near(k, 60), [55, 67]), tt = 64; while (tt < 128) { const d = r(R, [4, 4, 8, 6, 2]); ev.push([tt, 'vla', m, d - 0.2, 0.42, 'chant']); tt += d; m = fold(near(mode[(mode.indexOf(((m % 12) + 12) % 12) + r(R, [1, -1, -1, 2]) + 6) % 6], m), [53, 69]); } }
      secs.push({ name: 'night', label: 'Night music', bars: L / 16, chords: per([mk(k, [0, 1, 2], k, 'cluster', C.MODES.phrygian, k)], L / 4), events: ev, keyPc: k, minor: true, tempoAt: tt => tt > L - 24 ? 0.7 : 1 });
      return { title: `Night music in ${C.NAMEF[k]}`, pieceName: PIECES.night, keyPc: k, minor: true, beats: 4, sub: 4, tempo: 50, secs };
    }
    if (piece === 'dance') {
      const k = r(R, [2, 9, 4, 7]), modes = { Lydian: C.MODES.lydian, Dorian: C.MODES.dorian, Acoustic: C.MODES.acoustic, Mixolydian: C.MODES.mixolydian };
      const groups = [[0, 4], [4, 4], [8, 6]];          // 2+2+3 eighths in sixteenths: a bar of 14 steps
      for (const [label, mname, speed] of [['Slow', 'Dorian', 0.85], ['Turning', 'Lydian', 1], ['Faster', 'Acoustic', 1.12], ['Fastest', 'Mixolydian', 1.25]]) {
        const sc = modes[mname].map(x => (x + k) % 12), bars = 8, ev = [], c = drone(k, modes[mname]);
        for (let b = 0; b < bars; b++) { const t0 = b * 14; ev.push([t0, 'vc', fold(near(k, 38), [36, 48]), 13.5, 0.42, 'drone fifths'], [t0, 'vc', fold(near(k + 7, 45), [40, 55]), 13.5, 0.36, 'drone fifths']);
          groups.forEach(([g, d], gi) => { [0, 5, 10].forEach(x => ev.push([t0 + g, 'pno', fold(near(k + x + (gi === 2 ? 2 : 0), 52), [45, 62]), 1, gi === 0 ? 0.62 : 0.48, 'piano, struck'])); ev.push([t0 + g + 2, 'pizz', fold(near(sc[(gi * 2 + b) % 7], 62), [55, 72]), 1, 0.4, 'pizzicato']); }); }
        let m = fold(near(sc[4], 76), [69, 86]), t = 0; const L = bars * 14;
        while (t < L) { const d = r(R, [2, 2, 1, 1, 4, 3, 2]); ev.push([t, 'vln', m, d - 0.1, 0.55 + 0.15 * (t % 14 === 0 || t % 14 === 4 || t % 14 === 8), 'fiddle tune']); if (d >= 2 && R() < 0.3 + 0.3 * wild) ev.push([t - 0.25, 'vln', near(sc[(sc.indexOf(((m % 12) + 12) % 12) + 1) % 7], m), 0.25, 0.4, 'grace note']);
          t += d; const i = sc.indexOf(((m % 12) + 12) % 12); m = fold(near(sc[(i + r(R, [1, -1, -1, 1, 2, -2, 0]) + 7) % 7], m), [67, 88]); }
        secs.push({ name: label.toLowerCase(), label: `${label} (${mname})`, bars, len: bars * 14, chords: per([c], bars * 7), events: ev, keyPc: k, minor: mname === 'Dorian', tf: speed });
      }
      return { title: `Dance in ${C.NAMEF[k]}, in 2+2+3`, pieceName: PIECES.dance, keyPc: k, minor: false, beats: 7, sub: 2, tempo: 150, secs };
    }
    // mirror canon by inversion, climax at the golden section
    const k = r(R, [0, 2, 9, 4]), axis = fold(near(k, 62), [60, 64]), L = 256, golden = Math.round(L * 0.618), ev = [];
    let m = axis + r(R, [3, 5, 7]), t = 0; const lead = [];
    while (t < L - 16) { const d = r(R, [2, 2, 4, 4, 1, 1, 6, 8]); lead.push([t, m, d]); t += d; m += r(R, [1, -1, 2, -2, 3, -3, 1, -1, 5, -4, 6]); m = Math.max(axis - 2, Math.min(axis + 16, m)); }
    const vel = tt => 0.32 + 0.6 * (tt < golden ? Math.pow(tt / golden, 1.6) : Math.max(0, 1 - (tt - golden) / (L - golden) * 1.1));
    for (const [tt, mm, d] of lead) { ev.push([tt, 'vln', mm + 12, d - 0.15, vel(tt), 'tune']); const inv = 2 * axis - mm; ev.push([tt + 16, 'vc', inv - 12, d - 0.15, vel(tt + 16), 'tune inverted']); }
    for (let tt = 0; tt < L; tt += 16) { if (Math.abs(tt - golden) < 24) { ev.push([tt, 'timp', 43, 16, vel(tt), 'timpani']); ev.push([tt, 'pno', fold(near(k, 36), [28, 44]), 15, vel(tt) * 0.8, 'piano, struck']); } ev.push([tt, 'cb', fold(near(k, 36), [28, 44]), 15.5, 0.3, 'pedal']); }
    ev.push([golden, 'timp', 41, 2, 0.95, 'timpani']);
    secs.push({ name: 'canon', label: 'Mirror canon', bars: L / 16, chords: per([mk(k, [0, 7], k, 'axis', C.MAJ, k)], L / 4), events: ev, keyPc: k, minor: false, view: () => ({ axis, golden }) });
    return { title: `Mirror canon around ${C.NAMEF[axis % 12]}`, pieceName: PIECES.mirror, keyPc: k, minor: false, beats: 4, sub: 4, tempo: 84, secs };
  }

  C.register({
    cls: 'BartokScore', name: 'algobartok', salt: 0x1881, seed: 1881, sigKeys: ['piece'],
    defaultsCtl: { piece: 'auto', tempo: 0, wild: 50 },
    build, cast: ens => ({ cl: C.pick(ens, ['vlns', 'viola']), fl: C.pick(ens, ['flute', 'oboe']), ww: C.pick(ens, ['clarinet', 'oboe', 'flute']), bell: C.pick(ens, ['glock', 'chimes', 'charp']), pno: C.pick(ens, ['piano']),
      pizz: C.pick(ens, ['vpizz', 'cpizz']), vla: C.pick(ens, ['viola', 'vcs']), vc: C.pick(ens, ['vcs', 'cello']), vln: C.pick(ens, ['violin', 'vlns']), cb: C.pick(ens, ['cb', 'vcs']), timp: C.pick(ens, ['timp']) }),
    instruments: ['violin', 'vlns', 'viola', 'vcs', 'cb', 'vpizz', 'cpizz', 'piano', 'glock', 'chimes', 'flute', 'clarinet', 'oboe', 'timp', 'charp', 'cello'],
    ens: ['violin', 'vlns', 'viola', 'vcs', 'cb', 'vpizz', 'piano', 'glock', 'flute', 'clarinet', 'timp'],
    vol: { violin: 0.9, vlns: 0.6, viola: 0.65, vcs: 0.65, cb: 0.6, vpizz: 0.75, cpizz: 0.75, piano: 0.75, glock: 0.55, chimes: 0.6, flute: 0.7, clarinet: 0.7, oboe: 0.7, timp: 0.85, charp: 0.7, cello: 0.75 },
    lead: { parts: ['fiddle tune', 'tune', 'chant', 'bird calls'], inst: 'violin', note: 'the fiddle tune, the canon\'s leader, the night chant' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['night', 'Night music'], ['dance', 'Folk dance'], ['mirror', 'Mirror canon']],
        info: 'Night music: a held cluster at the edge of hearing, little calls, a lonely chant. Folk dance: 2+2+3, a drone, a fiddle tune in the folk modes, getting faster. Mirror canon: a tune and its upside-down answer, building to a climax at the golden section.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 200, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own (and the dance\'s acceleration).' },
      { type: 'range', key: 'wild', label: 'Wildness', min: 0, max: 100, fmt: x => x + '%', info: 'How busy the night creatures are and how many grace notes the fiddler throws in.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Night music, folk dances and mirror canons' : PIECES[s.piece]}.`,
    look: { paper: '#e9e4d8', line: 'rgba(30,40,30,.18)', ink: '#1d241c', ink2: 'rgba(29,36,28,.6)', accent: '#b8862b', inks: ['#b8862b', '#3e6b4a', '#8a3b2e', '#4a5a8a'],
      roles: [[['fiddle tune', 'tune', 'chant', 'grace note'], 'Tune'], [['tune inverted'], 'Mirror'], [['bird calls', 'bells', 'pizzicato', 'cluster'], 'Night, pizzicato'], [['drone fifths', 'piano, struck', 'low piano', 'pedal', 'timpani'], 'Drone, drums']], ranges: [[53, 96], [24, 64], [55, 100], [26, 64]], span: 7 },
  });
})();
