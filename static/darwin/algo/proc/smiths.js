/* AlgoSmiths: the ideas of the Smiths (Manchester, 1982–1987), made by rule.
   · Johnny Marr's guitar: chords picked one string at a time with open strings ringing (added ninths, suspended notes),
     several guitar parts layered into one shimmering pattern instead of a solo; an acoustic strummed under it.
   · Andy Rourke's bass: busy and melodic, running between the chord tones.
   · A long, crooning melody that floats across the bar lines, higher and slower than the band under it.
   · Pieces: a jangle song, a slow ballad, and a fast rockabilly shuffle.
   Everything is written by rule from the seed; no song or recording of theirs is used. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { chord, fold, near, pcs } = C, r = K.r;
  const PIECES = { jangle: 'Jangle song', ballad: 'Ballad', rockabilly: 'Rockabilly shuffle' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const k = r(R, [4, 7, 2, 9]), shim = (ctl.shimmer ?? 60) / 100;
    const sus = c => Object.assign({}, c, { tones: c.tones.concat([14]) });            // the open ninth ringing on top
    const prog = () => r(R, [['I', 'vi', 'IV', 'V'], ['I', 'iii', 'vi', 'IV'], ['vi', 'IV', 'I', 'V'], ['I', 'IV', 'ii', 'V'], ['I', 'bVII', 'IV', 'I'], ['ii', 'V', 'I', 'vi']]).map(rn => chord(k, false, rn));
    const V = prog(), Ch = prog(), Br = prog();
    const ord1 = r(R, [[0, 3, 2, 4, 1, 3, 4, 2], [0, 2, 4, 3, 1, 4, 3, 2], [0, 4, 3, 2, 4, 3, 1, 2]]), ord2 = ord1.map(x => (x + 2) % 5);
    const marr = (ev, c, vel) => { K.arp(ev, 0, c.map(sus), ord1, 'gtr', 'Marr guitar', { step: 1, len: 3 + 3 * shim, vel: vel || 0.42, low: 50 }); if (shim > 0.45) K.arp(ev, 0.5, c.map(sus), ord2, 'gtr2', 'second guitar', { step: 2, len: 4, vel: 0.3, low: 57 }); };
    const croon = (ev, c, range) => C.melody(R, K.per(c, 4), { range: range || [57, 72], rhythms: [[12, 4], [8, 8], [6, 2, 8], [16], [4, 12]], rest: 0.2 }).forEach(([t, m, l, v]) => ev.push([t + (R() < 0.4 ? 2 : 0), 'voice', m, l, v, 'melody', l >= 8 && R() < 0.3 ? 'gl-1' : undefined]));
    const band = (ev, c, g, fill) => { K.drums(ev, 0, c.length, g, { fill, vel: piece === 'ballad' ? 0.6 : 0.8 }); K.bass(ev, 0, c, piece === 'rockabilly' ? 'walk' : 'melodic', 'bass'); };
    const strum = (ev, c) => K.strum(ev, 0, c, piece === 'rockabilly' ? 'D.UDD.UDD.UDD.UD' : 'D...D.U.D...D.U.', 'ac', 'acoustic', { vel: 0.32, low: 40 });
    const g = piece === 'rockabilly' ? 'shuffle' : piece === 'ballad' ? 'ballad' : 'rock';
    const plan = [['Intro', V, (ev, c) => marr(ev, c, 0.48)], ['Verse', K.times(V, 2), (ev, c) => { marr(ev, c); band(ev, c, g); strum(ev, c); croon(ev, c); }],
      ['Chorus', K.times(Ch, 2), (ev, c) => { marr(ev, c, 0.48); band(ev, c, g, true); strum(ev, c); croon(ev, c, [62, 76]); }],
      ['Verse', K.times(V, 2), (ev, c) => { marr(ev, c); band(ev, c, g); strum(ev, c); croon(ev, c); }], ['Middle eight', Br, (ev, c) => { marr(ev, c, 0.4); band(ev, c, 'half'); if (piece === 'ballad') c.forEach((ch, bi) => pcs(ch).forEach(p => ev.push([bi * 16, 'str', fold(near(p, 64), [57, 76]), 15, 0.3, 'strings']))); }],
      ['Chorus', K.times(Ch, 2), (ev, c) => { marr(ev, c, 0.48); band(ev, c, g, true); strum(ev, c); croon(ev, c, [62, 76]); }], ['Fade', K.times(V, 2), (ev, c) => { marr(ev, c, 0.4); band(ev, c, g); }]];
    return { title: `${r(R, ['There Is a', 'This Charming', 'How Soon', 'Heaven', 'Still', 'Hand in', 'Half a', 'Bigmouth', 'Panic on the'])} ${r(R, ['Light', 'Man', 'Is Now', 'Knows', 'Ill', 'Glove', 'Person', 'Strikes', 'Streets'])}`, pieceName: PIECES[piece], keyPc: k, minor: false, beats: 4, sub: 4,
      tempo: { jangle: 132, ballad: 84, rockabilly: 168 }[piece], secs: K.sections(plan) };
  }
  C.register({
    cls: 'SmithsScore', name: 'algosmiths', salt: 0x5a17, seed: 1984, sigKeys: ['piece', 'shimmer'],
    defaultsCtl: { piece: 'auto', tempo: 0, shimmer: 60 }, build,
    cast: ens => ({ gtr: C.pick(ens, ['guitar', 'rgtr']), gtr2: C.pick(ens, ['rgtr', 'acgtr']), ac: C.pick(ens, ['acgtr']), bass: C.pick(ens, ['ebass']), drums: C.pick(ens, ['kit']), str: C.pick(ens, ['vlns', 'strings']), voice: C.pick(ens, ['cello', 'violin', 'harmon']) }),
    instruments: ['guitar', 'rgtr', 'acgtr', 'ebass', 'kit', 'vlns', 'cello', 'violin', 'harmon'], ens: ['guitar', 'rgtr', 'acgtr', 'ebass', 'kit', 'vlns', 'cello'],
    vol: { guitar: 1.44, rgtr: 0.83, acgtr: 0.42, ebass: 0.16, kit: 1.89, vlns: 0.45, cello: 1.2, violin: 1.26, harmon: 1.26 },
    lead: { parts: ['melody'], inst: 'cello', note: 'the crooned line (a cello stands in for the voice)' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['jangle', 'Jangle'], ['ballad', 'Ballad'], ['rockabilly', 'Rockabilly']], info: 'Jangle: picked chords with open strings ringing, a busy bass, a crooned line. Ballad: slower, strings in the middle eight. Rockabilly: a fast shuffle with a walking bass.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 200, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'shimmer', label: 'Layers', min: 0, max: 100, fmt: x => x + '%', info: 'How long the picked strings ring, and whether a second guitar picks a counter-pattern over the first.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Jangle songs, ballads and shuffles' : PIECES[s.piece]}: guitars layered into one ringing pattern, a melody floating over it.`,
    look: { paper: '#d9e4e6', line: 'rgba(20,40,50,.15)', ink: '#14262e', ink2: 'rgba(20,38,46,.6)', accent: '#2f6f7e', inks: ['#7a2e3a', '#2f6f7e', '#9b7b3a', '#14262e', '#5b7f5a'],
      roles: [[['melody'], 'Voice'], [['Marr guitar', 'second guitar'], 'Guitars'], [['acoustic', 'strings'], 'Acoustic and strings'], [['bass'], 'Bass'], [['drums'], 'Drums']], ranges: [[52, 80], [48, 84], [40, 80], [26, 52], [35, 54]], span: 7 },
  });
})();
