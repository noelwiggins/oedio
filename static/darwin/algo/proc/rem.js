/* AlgoREM: the ideas of R.E.M. (Athens, Georgia, 1980–2011), made by rule.
   · Peter Buck's jangle: a Rickenbacker picked through open chords in steady eighths, never a strummed wall; the open top
     strings ringing over the changes.
   · Mike Mills's bass as a second melody, moving in counterpoint under the guitar instead of thumping the root.
   · Bill Berry's drums: straight, driving, unfussy. A mumbled melody high over it all, often answered by a harmony line.
   · Pieces: an early jangle song (Murmur, Reckoning), a mandolin-and-strings song (Out of Time; an acoustic guitar picks
     the mandolin's part), and a loud anthem (Document, Green).
   Everything is written by rule from the seed; no song or recording of theirs is used. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { chord, fold, near } = C, r = K.r;
  const PIECES = { jangle: 'Jangle song', mandolin: 'Mandolin and strings', anthem: 'Anthem' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const minor = piece === 'mandolin' && R() < 0.7, k = r(R, minor ? [9, 4, 2] : [9, 2, 7, 4, 0]), jang = (ctl.jangle ?? 60) / 100;
    const V = K.progOf(R, k, minor, minor ? 'minor' : 'rock'), Ch = K.progOf(R, k, minor, minor ? 'minor' : 'rock'), Br = K.progOf(R, k, false, 'modal').concat(K.progOf(R, k, false, 'modal')).slice(0, 4);
    const ord = r(R, [[0, 2, 3, 4, 1, 3, 2, 4], [0, 3, 2, 4, 3, 2, 1, 2], [0, 1, 2, 3, 4, 3, 2, 1]]);
    const jangle = (ev, c, role, part, vel) => K.arp(ev, 0, c, ord, role, part, { step: 2, add9: jang > 0.4, len: 2 + 3 * jang, vel, low: 45 });
    const mando = (ev, c) => c.forEach((ch, bi) => { const v = K.gvoice(ch, 55).slice(-3); for (let i = 0; i < 16; i++) ev.push([bi * 16 + i, 'mando', v[(i >> 1) % v.length] + (i % 2 ? 0 : 0), 0.5, 0.36 + 0.1 * (i % 4 === 0), 'mandolin part']); });
    const sing = (ev, c, range, part) => C.melody(R, K.per(c, 4), { range: range || [62, 76], rhythms: [[4, 2, 2], [2, 2, 4], [6, 2], [8], [4, 4]], rest: 0.2 }).forEach(([t, m, l, v]) => ev.push([t, 'voice', m, l, v, part || 'melody']));
    const harmony = (ev, c) => C.melody(R, K.per(c, 4), { range: [67, 81], rhythms: [[8], [16], [4, 4]], rest: 0.35 }).forEach(([t, m, l, v]) => ev.push([t, 'voice2', m, l, v * 0.8, 'harmony']));
    const band = (ev, c, groove, fill, bk) => { K.drums(ev, 0, c.length, groove, { fill, vel: piece === 'anthem' ? 0.9 : 0.75 }); K.bass(ev, 0, c, bk || 'melodic', 'bass'); };
    const strs = (ev, c) => c.forEach((ch, bi) => C.pcs(ch).forEach(p => ev.push([bi * 16, 'str', fold(near(p, 64), [57, 76]), 15, 0.32, 'strings'])));
    let plan;
    if (piece === 'mandolin') plan = [['Intro', V, (ev, c) => mando(ev, c)], ['Verse', K.times(V, 2), (ev, c) => { mando(ev, c); band(ev, c, 'ballad'); sing(ev, c); }], ['Chorus', Ch, (ev, c) => { mando(ev, c); strs(ev, c); band(ev, c, 'rock', true); sing(ev, c, [65, 79]); }],
      ['Verse', K.times(V, 2), (ev, c) => { mando(ev, c); strs(ev, c); band(ev, c, 'ballad'); sing(ev, c); }], ['Chorus', Ch, (ev, c) => { mando(ev, c); strs(ev, c); band(ev, c, 'rock', true); sing(ev, c, [65, 79]); harmony(ev, c); }], ['Strings', V, (ev, c) => { strs(ev, c); mando(ev, c); }]];
    else plan = [['Intro', V, (ev, c) => { jangle(ev, c, 'gtr', 'Rickenbacker', 0.5); if (piece === 'anthem') band(ev, c, 'rock'); }], ['Verse', K.times(V, 2), (ev, c) => { jangle(ev, c, 'gtr', 'Rickenbacker', 0.45); band(ev, c, 'rock'); sing(ev, c); }],
      ['Chorus', K.times(Ch, 2), (ev, c) => { jangle(ev, c, 'gtr', 'Rickenbacker', 0.5); if (piece === 'anthem') K.strum(ev, 0, c, 'D.D.D.D.D.D.D.D.', 'gtr2', 'second guitar', { vel: 0.4 }); band(ev, c, 'rock', true, piece === 'anthem' ? 'roots8' : 'melodic'); sing(ev, c, [65, 79]); harmony(ev, c); }],
      ['Verse', K.times(V, 2), (ev, c) => { jangle(ev, c, 'gtr', 'Rickenbacker', 0.45); band(ev, c, 'rock'); sing(ev, c); }], ['Middle eight', Br, (ev, c) => { jangle(ev, c, 'gtr', 'Rickenbacker', 0.45); band(ev, c, 'half'); harmony(ev, c); }],
      ['Chorus', K.times(Ch, 2), (ev, c) => { jangle(ev, c, 'gtr', 'Rickenbacker', 0.5); band(ev, c, 'rock', true); sing(ev, c, [65, 79]); harmony(ev, c); }], ['Outro', V, (ev, c) => { jangle(ev, c, 'gtr', 'Rickenbacker', 0.4); }]];
    return { title: `${r(R, ['Radio', 'Driver', 'Sitting', 'Perfect', 'Pilgrim', 'Fall', 'Talk', 'Harborcoat', 'Gardening'])} ${r(R, ['Free Europe', 'Eight', 'Still', 'Circle', 'Age', 'on Me', 'About', 'at Night', 'Station'])}`, pieceName: PIECES[piece], keyPc: k, minor, beats: 4, sub: 4,
      tempo: { jangle: 138, mandolin: 120, anthem: 132 }[piece], secs: K.sections(plan) };
  }
  C.register({
    cls: 'REMScore', name: 'algorem', salt: 0x4e4e, seed: 1983, sigKeys: ['piece', 'jangle'],
    defaultsCtl: { piece: 'auto', tempo: 0, jangle: 60 }, build,
    cast: ens => ({ gtr: C.pick(ens, ['guitar', 'rgtr', 'acgtr']), gtr2: C.pick(ens, ['rgtr', 'acgtr']), mando: C.pick(ens, ['acgtr', 'guitar']), bass: C.pick(ens, ['ebass']), drums: C.pick(ens, ['kit']), str: C.pick(ens, ['vlns', 'strings']),
      voice: C.pick(ens, ['violin', 'harmon', 'soft']), voice2: C.pick(ens, ['flute', 'viola', 'vlns']) }),
    instruments: ['guitar', 'rgtr', 'acgtr', 'ebass', 'kit', 'vlns', 'violin', 'harmon', 'flute', 'viola', 'soft'], ens: ['guitar', 'rgtr', 'acgtr', 'ebass', 'kit', 'vlns', 'violin', 'viola'],
    vol: { guitar: 1.44, rgtr: 0.9, acgtr: 0.48, ebass: 0.14, kit: 1.98, vlns: 0.45, violin: 1.35, harmon: 1.26, flute: 0.7, viola: 0.45, soft: 0.8 },
    lead: { parts: ['melody', 'harmony'], inst: 'violin', note: 'the sung line (a violin stands in for the voice)' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['jangle', 'Jangle'], ['mandolin', 'Mandolin'], ['anthem', 'Anthem']], info: 'Jangle: a picked guitar, a melodic bass, a harmony in the chorus. Mandolin: a minor-key song, a picked mandolin part (on acoustic guitar) and strings. Anthem: louder, a second guitar strumming.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'jangle', label: 'Jangle', min: 0, max: 100, fmt: x => x + '%', info: 'How long the picked strings ring into each other, and whether the open ninth rings over every chord.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Jangle songs, mandolin songs and anthems' : PIECES[s.piece]}: picked chords ringing, a bass that sings its own tune.`,
    look: { paper: '#f2ead8', line: 'rgba(60,50,30,.16)', ink: '#2a2418', ink2: 'rgba(42,36,24,.6)', accent: '#b8442a', inks: ['#b8442a', '#3c6e71', '#6b5b95', '#2a2418', '#a08030'],
      roles: [[['melody'], 'Voice'], [['harmony'], 'Harmony'], [['Rickenbacker', 'second guitar', 'mandolin part'], 'Guitars'], [['strings'], 'Strings'], [['bass'], 'Bass'], [['drums'], 'Drums']],
      ranges: [[58, 84], [62, 86], [40, 82], [55, 80], [26, 52], [35, 54]], span: 7 },
  });
})();
