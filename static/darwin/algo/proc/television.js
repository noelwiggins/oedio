/* AlgoTelevision: the twin guitars of Television (New York, 1973–1978), made the way Tom Verlaine and Richard Lloyd made them.
   · Two clean, trebly guitars that interlock: each plays a few notes of one figure, so the riff only exists between them.
   · Staccato, clipped chords on the off-beat; a melodic bass; drums that drive but stay light on the cymbals.
   · The long solo: over a two-chord vamp, a lead guitar line that climbs, repeats notes in ever faster rhythms and keeps
     rising toward a peak, then falls back into the song.
   · Pieces: an epic (intro riff, verses, choruses, the long solo, a return), a mid-tempo song, and a fast punk song.
   Everything is written by rule from the seed; no riff or recording of theirs is used. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { chord, fold, near } = C, r = K.r;
  const PIECES = { epic: 'Epic', song: 'Song', fast: 'Fast song' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, ['epic', 'epic', 'song', 'fast']);
    const k = r(R, [4, 9, 2, 7]), heat = (ctl.heat ?? 60) / 100;
    const vamp = [chord(k, false, 'I'), chord(k, false, r(R, ['IV', 'bVII', 'ii']))], verse = K.progOf(R, k, false, 'rock'), chorus = K.progOf(R, k, false, 'rock');
    // the interlocking riff: one line of eighths split between two guitars, alternate notes to each
    const sc = [0, 2, 4, 7, 9, 11, 12, 14], line = Array.from({ length: 8 }, (_, i) => sc[(i * r(R, [1, 2, 3]) + Math.floor(R() * 2)) % sc.length]);
    const inter = (ev, chs) => chs.forEach((c, bi) => line.forEach((iv, i) => ev.push([bi * 16 + i * 2, i % 2 ? 'gtr2' : 'gtr1', fold(near(c.root + iv, 67), [59, 79]), 1.6, 0.58, i % 2 ? 'Lloyd guitar' : 'Verlaine guitar'])));
    const stab = (ev, chs) => chs.forEach((c, bi) => [2, 6, 10, 14].forEach(s => K.gvoice(c, 52).slice(1, 4).forEach((m, j) => ev.push([bi * 16 + s + j * 0.03, 'gtr2', m, 0.6, 0.5, 'Lloyd guitar']))));
    const sing = (ev, chs) => C.melody(R, K.per(chs, 4), { range: [62, 79], rhythms: [[4, 4], [2, 2, 4], [6, 2], [8]], rest: 0.2 }).forEach(([t, m, l, v]) => ev.push([t, 'gtr1', m, l, v, 'Verlaine guitar']));
    const rhythm = (ev, chs, g, fill) => { K.drums(ev, 0, chs.length, g, { fill, vel: 0.8 }); K.bass(ev, 0, chs, piece === 'fast' ? 'roots8' : 'melodic', 'bass'); };
    const solo = (ev, bars) => { let m = fold(near(k + 7, 64), [60, 68]), t = 0; const L = bars * 16;
      while (t < L) { const prog = t / L, d = prog < 0.4 ? r(R, [4, 2, 2, 6]) : prog < 0.75 ? r(R, [2, 1, 1, 2]) : 1, rep = prog > 0.6 && R() < 0.5;
        ev.push([t, 'lead', m, d, 0.6 + 0.3 * prog * heat, 'solo', !rep && d >= 2 && R() < 0.3 ? 'gl+1' : undefined]); t += d;
        if (!rep) { m += r(R, [2, -1, 3, -2, 2, 1, 5, -3]) + (R() < 0.35 * prog ? 2 : 0); const top = 72 + Math.round(16 * prog * (0.6 + 0.4 * heat)); m = Math.max(60, Math.min(top, m)); m = near([0, 2, 4, 7, 9, 11].map(x => (x + k) % 12).reduce((a, p) => Math.abs(near(p, m) - m) < Math.abs(near(a, m) - m) ? p : a), m); } } };
    let plan;
    if (piece === 'epic') plan = [['Intro riff', K.times(vamp, 2), (ev, c) => { inter(ev, c); K.drums(ev, 8, 3, 'rock', {}); }], ['Verse', K.times(verse, 2), (ev, c) => { rhythm(ev, c, 'rock'); stab(ev, c); sing(ev, c); }], ['Chorus', chorus, (ev, c) => { rhythm(ev, c, 'rock', true); inter(ev, c); }],
      ['Verse', K.times(verse, 2), (ev, c) => { rhythm(ev, c, 'rock'); stab(ev, c); sing(ev, c); }], ['Chorus', chorus, (ev, c) => { rhythm(ev, c, 'rock', true); inter(ev, c); }],
      ['The long solo', K.times(vamp, 12), (ev, c) => { rhythm(ev, c, 'rock2'); stab(ev, c); solo(ev, c.length); }], ['Intro riff again', K.times(vamp, 4), (ev, c) => { inter(ev, c); rhythm(ev, c, 'rock', true); }]];
    else plan = [['Intro', K.times(vamp, 2), (ev, c) => { inter(ev, c); rhythm(ev, c, piece === 'fast' ? 'punk' : 'rock'); }], ['Verse', K.times(verse, 2), (ev, c) => { rhythm(ev, c, piece === 'fast' ? 'punk' : 'rock'); stab(ev, c); sing(ev, c); }],
      ['Chorus', chorus, (ev, c) => { rhythm(ev, c, piece === 'fast' ? 'punk' : 'rock', true); inter(ev, c); }], ['Solo', K.times(vamp, 4), (ev, c) => { rhythm(ev, c, piece === 'fast' ? 'punk' : 'rock'); solo(ev, c.length); }],
      ['Verse', K.times(verse, 2), (ev, c) => { rhythm(ev, c, piece === 'fast' ? 'punk' : 'rock'); stab(ev, c); sing(ev, c); }], ['Chorus', chorus, (ev, c) => { rhythm(ev, c, piece === 'fast' ? 'punk' : 'rock', true); inter(ev, c); }]];
    return { title: `${r(R, ['Marble', 'Venus', 'Friction', 'Elevation', 'Torn', 'Guiding', 'Prove', 'Glory'])} ${r(R, ['Moon', 'Curtain', 'Light', 'Hunt', 'Days', 'Avenue', 'It'])}`, pieceName: PIECES[piece], keyPc: k, minor: false, beats: 4, sub: 4, tempo: piece === 'fast' ? 168 : piece === 'epic' ? 124 : 112, secs: K.sections(plan) };
  }
  C.register({
    cls: 'TelevisionScore', name: 'algotelevision', salt: 0x7e1e, seed: 1977, sigKeys: ['piece', 'heat'],
    defaultsCtl: { piece: 'auto', tempo: 0, heat: 60 }, build,
    cast: ens => ({ gtr1: C.pick(ens, ['guitar', 'lgtr']), gtr2: C.pick(ens, ['rgtr', 'guitar']), lead: C.pick(ens, ['lgtr', 'guitar']), bass: C.pick(ens, ['ebass']), drums: C.pick(ens, ['kit']) }),
    instruments: ['guitar', 'rgtr', 'lgtr', 'ebass', 'kit'], ens: ['guitar', 'rgtr', 'lgtr', 'ebass', 'kit'],
    vol: { guitar: 1.44, rgtr: 1.2, lgtr: 1.54, ebass: 0.13, kit: 1.98 },
    lead: { parts: ['solo', 'Verlaine guitar'], inst: 'lgtr', note: 'Verlaine\'s guitar and the long solo' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['epic', 'Epic'], ['song', 'Song'], ['fast', 'Fast song']], info: 'Epic: interlocking intro, verses, choruses, then a long climbing solo over a two-chord vamp. Song: the same parts, shorter. Fast song: punk tempo.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 200, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'heat', label: 'Solo climb', min: 0, max: 100, fmt: x => x + '%', info: 'How high and how hard the long solo climbs before it falls back.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Epics and songs' : PIECES[s.piece]}: two guitars that make one riff between them.`,
    look: { paper: '#0e0e10', line: 'rgba(255,255,255,.1)', ink: '#f5f5f5', ink2: 'rgba(245,245,245,.55)', accent: '#e8e8e8', inks: ['#ffffff', '#9fd0ff', '#ffb070', '#888'],
      roles: [[['Verlaine guitar', 'solo'], 'Verlaine'], [['Lloyd guitar'], 'Lloyd'], [['bass'], 'Bass'], [['drums'], 'Drums']], ranges: [[55, 92], [50, 82], [26, 52], [35, 54]], span: 6 },
  });
})();
