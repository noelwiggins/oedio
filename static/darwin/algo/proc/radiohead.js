/* AlgoRadiohead: the ideas of Radiohead (Oxford, 1985–), made by rule.
   · Guitars that pick through chords instead of strumming them: arpeggios that keep the same top note while the harmony
     moves under it, chords borrowed from the parallel minor, a quiet verse that bursts into distorted guitar.
   · Odd meters and shifting pulses: pieces in 5/4 and 7/4, drums that play across the bar.
   · Electronic records made by a rock band: drum machines, pads and an electric piano, a melody sung through an ondes
     Martenot (here a gliding lead synth), strings in close, rubbing clusters.
   · Pieces: a guitar song (The Bends), an arpeggio song with strings (OK Computer), an electronic piece in 5/4 (Kid A),
     and a busy, interlocking piece in 7/4 (In Rainbows).
   Everything is written by rule from the seed; no song or recording of theirs is used. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { chord, fold, near, pcs } = C, r = K.r;
  const PIECES = { bends: 'Guitar song', computer: 'Arpeggio song', kida: 'Electronic, in 5/4', rainbows: 'Interlocking, in 7/4' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const k = r(R, [7, 2, 9, 4, 11, 0]), beats = piece === 'kida' ? 5 : piece === 'rainbows' ? 7 : 4, steps = beats * 4, gloom = (ctl.gloom ?? 50) / 100;
    // major key songs that turn to the minor: I, then iv or bVI or bVII borrowed from the parallel minor
    const prog = () => { const a = [['I', 'iii', 'vi', 'IV'], ['vi', 'IV', 'I', 'V'], ['I', 'bVI', 'IV', 'iv'], ['i', 'bVII', 'bVI', 'V'], ['I', 'II', 'iv', 'I'], ['vi', 'iii', 'IV', 'iv']];
      return r(R, a).map(rn => R() < gloom * 0.4 && rn === 'IV' ? chord(k, false, 'iv') : chord(k, rn === 'i' || rn === 'iv', rn === 'i' ? 'i' : rn)); };
    const V = prog(), Ch = prog(), B = prog();
    const top = fold(near(k + r(R, [4, 7, 11, 2]), 74), [70, 79]);   // the arpeggios keep one top note while the chords move
    const pickArp = (ev, chs, role, part, vel, low) => chs.forEach((c, bi) => { const v = K.gvoice(c, low || 47).slice(0, 4).concat([top]), ord = beats === 4 ? [0, 2, 1, 3, 4, 3, 2, 1] : [0, 2, 4, 1, 3, 4, 2];
      for (let i = 0; i < steps; i += 2) ev.push([bi * steps + i, role, v[ord[(i / 2) % ord.length] % v.length], 3, vel + 0.08 * (i === 0), part]); });
    const groove = (ev, chs, kind, vel) => { for (let b = 0; b < chs.length; b++) { const t0 = b * steps;
      if (kind === 'rock') { [0, 10].concat(beats > 4 ? [steps - 4] : []).forEach(s => ev.push([t0 + s, 'drums', 36, 1, 0.85 * vel, 'drums'])); for (let s = 4; s < steps; s += 8) ev.push([t0 + s, 'drums', 38, 1, 0.8 * vel, 'drums']); for (let s = 0; s < steps; s += 2) ev.push([t0 + s, 'drums', 42, 1, (s % 4 ? 0.4 : 0.6) * vel, 'drums']); }
      else if (kind === 'machine') { const kk = K.euclid(r(R, [3, 5]), steps, b % 3), sn = K.euclid(2, beats, 1), hh = K.euclid(r(R, [7, 9, 11]), steps, 0);
        for (let s = 0; s < steps; s++) { if (kk[s]) ev.push([t0 + s, 'beat', 36, 1, 0.8, 'drum machine']); if (hh[s]) ev.push([t0 + s, 'beat', 42, 1, 0.35 + 0.2 * R(), 'drum machine']); if (s % 4 === 0 && sn[s / 4]) ev.push([t0 + s, 'beat', R() < 0.5 ? 39 : 38, 1, 0.6, 'drum machine']); if (R() < 0.06) ev.push([t0 + s + 0.5, 'beat', 37, 1, 0.3, 'drum machine']); } }
      else { const hits = K.euclid(r(R, [5, 7]), steps, 0); for (let s = 0; s < steps; s++) { if (s === 0 || (hits[s] && R() < 0.5)) ev.push([t0 + s, 'drums', 36, 1, 0.7, 'drums']); if (s % 2 === 0) ev.push([t0 + s, 'drums', s % 4 ? 42 : 44, 1, 0.4 + 0.2 * R(), 'drums']); if (s === 8 || s === 20 || (R() < 0.12)) ev.push([t0 + s, 'drums', 38, 1, s === 8 || s === 20 ? 0.75 : 0.3, 'drums']); if (hits[(s + 3) % steps] && R() < 0.3) ev.push([t0 + s, 'perc', r(R, [45, 48]), 1, 0.45, 'drums']); } } } };
    const bassL = (ev, chs, kind) => chs.forEach((c, bi) => { const b = fold(near(c.bass, 40), [28, 47]);
      if (kind === 'pulse') for (let s = 0; s < steps; s += 2) ev.push([bi * steps + s, 'bass', b, 1.6, 0.66, 'bass']);
      else [0, 6, 10, 14, 20, 24].filter(s => s < steps).forEach((s, i) => ev.push([bi * steps + s, 'bass', i === 2 ? b + 7 : i === 4 ? b + 12 : b, 2.5, 0.68, 'bass'])); });
    const strings = (ev, chs, cluster) => chs.forEach((c, bi) => { const p = pcs(c).map(x => fold(near(x, 64), [57, 76])); if (cluster) p.push(p[0] + 1, p[1] + 2); p.forEach(m => ev.push([bi * steps, 'str', m, steps - 1, 0.35 + 0.1 * cluster, 'strings', 'swell'])); });
    const pads = (ev, chs) => chs.forEach((c, bi) => pcs(c).forEach(p => ev.push([bi * steps, 'pad', fold(near(p, 60), [52, 72]), steps, 0.4, 'pad'])));
    const ep = (ev, chs) => chs.forEach((c, bi) => { const v = pcs(c).map(p => fold(near(p, 62), [55, 72])); [0, 6, 12, 22].filter(s => s < steps).forEach(s => v.forEach(m => ev.push([bi * steps + s, 'ep', m, 4, 0.42, 'electric piano']))); });
    const sing = (ev, chs, role, part, range, glide) => C.melody(R, K.per(chs, beats), { range: range || [62, 79], rhythms: [[8, 4, 4], [4, 4], [12, 4], [6, 2], [16]], rest: 0.25 }).forEach(([t, m, l, v]) => ev.push([t, role, m, l, v, part, glide && l >= 4 && R() < 0.4 ? 'gl' + r(R, ['+2', '-2', '+1', '+3:-3']) : undefined]));
    const loud = (ev, chs) => chs.forEach((c, bi) => { const b = fold(near(c.root, 45), [40, 52]); for (let s = 0; s < steps; s += 2) [b, b + 7, b + 12].forEach(m => ev.push([bi * steps + s, 'dist', m, 2, 0.6 + 0.1 * (s % 8 === 0), 'distorted guitar'])); });
    let plan;
    if (piece === 'bends') plan = [['Intro', V, (ev, c) => pickArp(ev, c, 'gtr', 'guitar', 0.5)], ['Verse', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.45); bassL(ev, c); groove(ev, c, 'rock', 0.7); sing(ev, c, 'voice', 'melody'); }],
      ['Chorus', K.times(Ch, 2), (ev, c) => { loud(ev, c); bassL(ev, c, 'pulse'); groove(ev, c, 'rock', 1); ev.push([0, 'drums', 49, 2, 0.8, 'drums']); sing(ev, c, 'voice', 'melody', [67, 84]); }],
      ['Verse', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.45); bassL(ev, c); groove(ev, c, 'rock', 0.7); sing(ev, c, 'voice', 'melody'); }],
      ['Chorus', K.times(Ch, 2), (ev, c) => { loud(ev, c); bassL(ev, c, 'pulse'); groove(ev, c, 'rock', 1); sing(ev, c, 'voice', 'melody', [67, 84]); }],
      ['Bridge', B, (ev, c) => { strings(ev, c, true); pickArp(ev, c, 'gtr', 'guitar', 0.4); }], ['Last chorus', K.times(Ch, 2), (ev, c) => { loud(ev, c); bassL(ev, c, 'pulse'); groove(ev, c, 'rock', 1); sing(ev, c, 'lead', 'lead guitar', [69, 88]); }]];
    else if (piece === 'computer') plan = [['Intro', V, (ev, c) => pickArp(ev, c, 'gtr', 'guitar', 0.5)], ['Verse', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.42); pickArp(ev, c, 'ac', 'acoustic', 0.3, 52); bassL(ev, c); groove(ev, c, 'busy', 0.7); sing(ev, c, 'voice', 'melody'); }],
      ['Strings', K.times(Ch, 2), (ev, c) => { strings(ev, c, gloom > 0.5); pickArp(ev, c, 'gtr', 'guitar', 0.42); bassL(ev, c); groove(ev, c, 'busy', 0.8); sing(ev, c, 'voice', 'melody', [66, 81], true); }],
      ['Verse', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.42); ep(ev, c); bassL(ev, c); groove(ev, c, 'busy', 0.7); sing(ev, c, 'voice', 'melody'); }],
      ['Climax', K.times(Ch, 2), (ev, c) => { strings(ev, c, true); loud(ev, c); bassL(ev, c, 'pulse'); groove(ev, c, 'rock', 1); sing(ev, c, 'lead', 'lead guitar', [69, 88]); }], ['Outro', V, (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.35); strings(ev, c, false); }]];
    else if (piece === 'kida') plan = [['Pad', V, (ev, c) => { pads(ev, c); }], ['Machine', K.times(V, 2), (ev, c) => { pads(ev, c); groove(ev, c, 'machine'); bassL(ev, c, 'pulse'); }],
      ['Ondes', K.times(Ch, 2), (ev, c) => { ep(ev, c); groove(ev, c, 'machine'); bassL(ev, c); sing(ev, c, 'ondes', 'ondes Martenot', [64, 84], true); }],
      ['Machine', K.times(V, 2), (ev, c) => { pads(ev, c); ep(ev, c); groove(ev, c, 'machine'); bassL(ev, c, 'pulse'); sing(ev, c, 'voice', 'melody', [60, 76]); }], ['Dissolve', B, (ev, c) => { pads(ev, c); strings(ev, c, true); sing(ev, c, 'ondes', 'ondes Martenot', [64, 84], true); }]];
    else plan = [['Interlock', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.45); groove(ev, c, 'busy', 0.8); }], ['Verse', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.42); pickArp(ev, c, 'gtr2', 'second guitar', 0.35, 55); bassL(ev, c); groove(ev, c, 'busy', 0.85); sing(ev, c, 'voice', 'melody'); }],
      ['Swell', K.times(Ch, 2), (ev, c) => { strings(ev, c, false); pickArp(ev, c, 'gtr', 'guitar', 0.42); ep(ev, c); bassL(ev, c); groove(ev, c, 'busy', 0.9); sing(ev, c, 'voice', 'melody', [66, 81], true); }],
      ['Verse', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.42); pickArp(ev, c, 'gtr2', 'second guitar', 0.35, 55); bassL(ev, c); groove(ev, c, 'busy', 0.85); sing(ev, c, 'voice', 'melody'); }], ['Outro', K.times(B, 2), (ev, c) => { strings(ev, c, true); pickArp(ev, c, 'gtr', 'guitar', 0.38); groove(ev, c, 'busy', 0.6); }]];
    return { title: `${r(R, ['Paranoid', 'Lucky', 'Airbag', 'Reckoner', 'Nude', 'Idioteque', 'Bodysnatch', 'Pyramid', 'Videotape', 'Lift'])} ${r(R, ['Android', 'Song', 'Wolf', 'Light', 'Electioneering', 'Tape', 'Blue', 'Hill'])}`, pieceName: PIECES[piece], keyPc: k, minor: false, beats, sub: 4,
      tempo: { bends: 100, computer: 84, kida: 120, rainbows: 112 }[piece], secs: K.sections(plan, beats) };
  }
  C.register({
    cls: 'RadioheadScore', name: 'algoradiohead', salt: 0x0c0c, seed: 1997, sigKeys: ['piece', 'gloom'],
    defaultsCtl: { piece: 'auto', tempo: 0, gloom: 50 }, build,
    cast: ens => ({ gtr: C.pick(ens, ['guitar', 'rgtr', 'acgtr']), gtr2: C.pick(ens, ['rgtr', 'acgtr', 'guitar']), ac: C.pick(ens, ['acgtr', 'rgtr']), dist: C.pick(ens, ['dgtr', 'lgtr']), lead: C.pick(ens, ['lgtr', 'dgtr']), bass: C.pick(ens, ['ebass', 'moog']),
      drums: C.pick(ens, ['kit']), perc: C.pick(ens, ['kit']), beat: C.pick(ens, ['edrums', 'kit']), str: C.pick(ens, ['vlns', 'strings']), pad: C.pick(ens, ['pad', 'strings']), ep: C.pick(ens, ['rhodes', 'piano']), ondes: C.pick(ens, ['lead', 'soft']), voice: C.pick(ens, ['violin', 'soft', 'lead', 'rhodes']) }),
    instruments: ['guitar', 'rgtr', 'acgtr', 'dgtr', 'lgtr', 'ebass', 'kit', 'edrums', 'vlns', 'violin', 'pad', 'rhodes', 'piano', 'lead', 'soft', 'moog', 'strings'],
    ens: ['guitar', 'rgtr', 'acgtr', 'dgtr', 'lgtr', 'ebass', 'kit', 'edrums', 'vlns', 'violin', 'pad', 'rhodes', 'lead'],
    vol: { guitar: 1.28, rgtr: 0.9, acgtr: 0.48, dgtr: 0.32, lgtr: 1.26, ebass: 0.14, kit: 1.98, edrums: 0.55, vlns: 0.5, violin: 1.44, pad: 0.6, rhodes: 0.45, piano: 0.7, lead: 0.5, soft: 0.9, moog: 0.6, strings: 0.8 },
    lead: { parts: ['melody', 'ondes Martenot', 'lead guitar'], inst: 'violin', note: 'the sung line (a violin stands in for the voice)' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['bends', 'Guitar song'], ['computer', 'Arpeggios'], ['kida', 'Electronic 5/4'], ['rainbows', 'Interlock 7/4']], info: 'Guitar song: picked verses, distorted choruses. Arpeggios: guitars and strings over a busy beat. Electronic: a drum machine in 5/4, pads, electric piano and a gliding ondes Martenot. Interlock: two guitars picking against each other in 7/4.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'gloom', label: 'Minor turn', min: 0, max: 100, fmt: x => x + '%', info: 'How often a major chord is swapped for its minor (the IV becomes iv), and whether the strings rub in clusters.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Guitar songs, arpeggios and electronic pieces' : PIECES[s.piece]}: picked chords under a fixed top note, borrowed minor chords, odd meters.`,
    look: { paper: '#0f1418', line: 'rgba(190,220,235,.12)', ink: '#e6f0f4', ink2: 'rgba(230,240,244,.55)', accent: '#ff5a36', inks: ['#ff5a36', '#7ec8e3', '#c7e86a', '#d7d7d7', '#a98bd6'],
      roles: [[['melody', 'ondes Martenot', 'lead guitar'], 'Voice'], [['guitar', 'second guitar', 'acoustic', 'distorted guitar'], 'Guitars'], [['strings', 'pad', 'electric piano'], 'Keys and strings'], [['bass'], 'Bass'], [['drums', 'drum machine'], 'Drums']],
      ranges: [[58, 90], [40, 82], [50, 80], [26, 52], [35, 54]], span: 7 },
  });
})();
