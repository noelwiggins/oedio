/* AlgoTalkingHeads: the ideas of Talking Heads (New York, 1975–1991), made by rule.
   · Remain in Light: one chord, or two, for the whole song; the band as a machine of small interlocking parts learned from
     Fela Kuti's Afrobeat; each guitar plays a few muted notes of a sixteenth-note grid, the congas fill the gaps, the bass
     locks to the kick, and parts enter and leave instead of chords changing.
   · Early nervous songs: a clipped bass riff, two clean guitars, tight drums, a jerky melody.
   · Synth-funk: a bright synth hook over a disco-tight beat, the band in a groove that stays put.
   Everything is written by rule from the seed; no song or recording of theirs is used. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { chord, fold, near, pcs } = C, r = K.r;
  const PIECES = { remain: 'Afrofunk, one chord', nervous: 'Nervous song', synth: 'Synth-funk' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const k = r(R, [7, 9, 2, 4, 0]), lock = (ctl.layers ?? 70) / 100, I = chord(k, false, piece === 'remain' ? 'V7/IV' : 'I'), Alt = chord(k, false, r(R, ['bVII', 'IV', 'ii']));
    // a sixteenth grid shared out among the players: each takes a few cells, so the parts interlock
    const grid = n => { const g = new Array(16).fill(0); let c = 0; while (c < n) { const i = Math.floor(R() * 16); if (!g[i]) { g[i] = 1; c++; } } return g; };
    const g1 = grid(5), g2 = grid(4).map((x, i) => x && !g1[i] ? 1 : 0), cong = [...Array(16)].map((_, i) => i === 6 || i === 7 ? 63 : i === 14 || i === 15 ? 64 : i % 4 === 2 ? 62 : 0);
    const chop = (ev, c, g, role, part, hi) => c.forEach((ch, bi) => { const v = pcs(ch).map(p => fold(near(p, hi), [hi - 6, hi + 6])); g.forEach((x, i) => { if (x) ev.push([bi * 16 + i, role, v[i % v.length], 0.6, 0.45 + 0.1 * (i % 4 === 0), part]); }); });
    const bassL = (ev, c, riff) => c.forEach((ch, bi) => (riff || [[0, 0], [3, 0], [6, 12], [8, 0], [10, 7], [13, 10], [14, 12]]).forEach(([s, iv]) => ev.push([bi * 16 + s, 'bass', fold(near(ch.root, 38), [28, 45]) + iv, 1.2, 0.72 + 0.08 * (s === 0), 'bass'])));
    const congas = (ev, c) => c.forEach((_, bi) => cong.forEach((m, i) => { if (m && R() < 0.4 + 0.6 * lock) ev.push([bi * 16 + i, 'perc', m, 1, 0.45 + 0.2 * R(), 'congas']); }));
    const shaker = (ev, c) => c.forEach((_, bi) => { for (let i = 0; i < 16; i++) ev.push([bi * 16 + i, 'perc', 69, 1, 0.22 + 0.12 * (i % 4 === 2), 'congas']); });
    const chant = (ev, c, range) => C.melody(R, K.per(c, 4), { range: range || [60, 74], rhythms: [[2, 2, 2, 2], [1, 1, 2, 4], [2, 1, 1, 4], [4, 4]], rest: 0.3 }).forEach(([t, m, l, v]) => ev.push([t, 'voice', m, Math.min(l, 2), v, 'melody']));
    const call = (ev, c) => { const m = fold(near(k + 7, 72), [67, 79]); c.forEach((_, bi) => { if (bi % 2) [0, 4, 8].forEach((s, j) => ev.push([bi * 16 + s, 'voice2', m - j * 2, 3, 0.55, 'chorus'])); }); };
    const hook = K.riff(R, { scale: [0, 2, 4, 7, 9], durs: [1, 1, 2, 2, 4], rest: 0.25 });
    let plan;
    if (piece === 'remain') { const L = n => K.times([I], n), A = n => K.times([I, I, Alt, I], n / 4);
      plan = [['Groove', L(4), (ev, c) => { K.drums(ev, 0, c.length, 'funk', { vel: 0.85 }); bassL(ev, c); }], ['Guitars lock in', L(8), (ev, c) => { K.drums(ev, 0, c.length, 'funk', { vel: 0.85 }); bassL(ev, c); chop(ev, c, g1, 'g1', 'guitar 1', 66); if (lock > 0.3) chop(ev, c, g2, 'g2', 'guitar 2', 71); congas(ev, c); }],
        ['Chant', L(8), (ev, c) => { K.drums(ev, 0, c.length, 'funk'); bassL(ev, c); chop(ev, c, g1, 'g1', 'guitar 1', 66); chop(ev, c, g2, 'g2', 'guitar 2', 71); congas(ev, c); shaker(ev, c); chant(ev, c); call(ev, c); }],
        ['Horns', A(8), (ev, c) => { K.drums(ev, 0, c.length, 'funk'); bassL(ev, c); chop(ev, c, g1, 'g1', 'guitar 1', 66); congas(ev, c); c.forEach((ch, bi) => { if (bi % 2 === 0) [[0, 3], [4, 2], [10, 4]].forEach(([s, l]) => pcs(ch).slice(0, 2).forEach(p => ev.push([bi * 16 + s, 'horn', fold(near(p, 66), [58, 74]), l, 0.6, 'horns']))); }); }],
        ['Solo', L(8), (ev, c) => { K.drums(ev, 0, c.length, 'funk'); bassL(ev, c); chop(ev, c, g2, 'g2', 'guitar 2', 71); congas(ev, c); C.melody(R, K.per(c, 4), { range: [64, 88], rhythms: [[1, 1, 2], [2, 2], [4], [1, 1, 1, 1]], rest: 0.25, leap: 0.25 }).forEach(([t, m, l, v]) => ev.push([t, 'lead', m, l, v, 'lead guitar', R() < 0.25 ? 'gl' + r(R, ['+2', '-3', '+5']) : undefined])); }],
        ['Chant', L(8), (ev, c) => { K.drums(ev, 0, c.length, 'funk'); bassL(ev, c); chop(ev, c, g1, 'g1', 'guitar 1', 66); chop(ev, c, g2, 'g2', 'guitar 2', 71); congas(ev, c); shaker(ev, c); chant(ev, c); call(ev, c); }]]; }
    else if (piece === 'nervous') { const V = K.progOf(R, k, R() < 0.5, 'minor'), Ch = K.progOf(R, k, false, 'rock'), riff = [[0, 0], [2, 0], [4, 0], [6, 0], [8, 3], [10, 3], [12, 5], [14, 7]];
      plan = [['Bass riff', K.times([V[0]], 2), (ev, c) => bassL(ev, c, riff)], ['Verse', K.times(V, 2), (ev, c) => { K.drums(ev, 0, c.length, 'rock', { vel: 0.8 }); bassL(ev, c, riff); K.strum(ev, 0, c, '..D...D...D...D.', 'g1', 'guitar 1', { vel: 0.4, len: 0.5 }); chant(ev, c); }],
        ['Chorus', Ch, (ev, c) => { K.drums(ev, 0, c.length, 'rock', { fill: true }); K.bass(ev, 0, c, 'roots8', 'bass'); K.strum(ev, 0, c, 'D.DUD.DUD.DUD.DU', 'g2', 'guitar 2', { vel: 0.4 }); chant(ev, c, [64, 79]); call(ev, c); }],
        ['Verse', K.times(V, 2), (ev, c) => { K.drums(ev, 0, c.length, 'rock', { vel: 0.8 }); bassL(ev, c, riff); K.strum(ev, 0, c, '..D...D...D...D.', 'g1', 'guitar 1', { vel: 0.4, len: 0.5 }); chant(ev, c); }],
        ['Chorus', Ch, (ev, c) => { K.drums(ev, 0, c.length, 'rock', { fill: true }); K.bass(ev, 0, c, 'roots8', 'bass'); K.strum(ev, 0, c, 'D.DUD.DUD.DUD.DU', 'g2', 'guitar 2', { vel: 0.4 }); chant(ev, c, [64, 79]); call(ev, c); }]]; }
    else { const V = [I, I, Alt, Alt], Ch = K.progOf(R, k, false, 'rock');
      const syn = (ev, c) => K.playRiff(ev, 0, c.length, hook, fold(near(k, 72), [67, 76]), 'syn', 'synth hook', 0.55);
      plan = [['Synth hook', K.times(V, 1), (ev, c) => { K.drums(ev, 0, c.length, 'disco'); syn(ev, c); }], ['Verse', K.times(V, 2), (ev, c) => { K.drums(ev, 0, c.length, 'disco'); bassL(ev, c); chop(ev, c, g1, 'g1', 'guitar 1', 66); congas(ev, c); chant(ev, c); }],
        ['Chorus', K.times(Ch, 2), (ev, c) => { K.drums(ev, 0, c.length, 'disco', { fill: true }); K.bass(ev, 0, c, 'octaves', 'bass'); syn(ev, c); chop(ev, c, g2, 'g2', 'guitar 2', 71); chant(ev, c, [64, 79]); call(ev, c); }],
        ['Verse', K.times(V, 2), (ev, c) => { K.drums(ev, 0, c.length, 'disco'); bassL(ev, c); chop(ev, c, g1, 'g1', 'guitar 1', 66); congas(ev, c); chant(ev, c); }],
        ['Chorus', K.times(Ch, 2), (ev, c) => { K.drums(ev, 0, c.length, 'disco', { fill: true }); K.bass(ev, 0, c, 'octaves', 'bass'); syn(ev, c); chop(ev, c, g2, 'g2', 'guitar 2', 71); chant(ev, c, [64, 79]); call(ev, c); }], ['Synth hook', K.times(V, 1), (ev, c) => { K.drums(ev, 0, c.length, 'disco'); syn(ev, c); bassL(ev, c); }]]; }
    return { title: `${r(R, ['Once in a', 'Crosseyed', 'Houses in', 'Born Under', 'Life During', 'Burning', 'Psycho', 'The Great', 'Seen and'])} ${r(R, ['Lifetime', 'Motion', 'Punches', 'Wartime', 'Curve', 'Painless', 'Not Seen', 'Down'])}`, pieceName: PIECES[piece], keyPc: k, minor: false, beats: 4, sub: 4,
      tempo: { remain: 116, nervous: 124, synth: 112 }[piece], secs: K.sections(plan) };
  }
  C.register({
    cls: 'TalkingHeadsScore', name: 'algotalkingheads', salt: 0x7a1c, seed: 1980, sigKeys: ['piece', 'layers'],
    defaultsCtl: { piece: 'auto', tempo: 0, layers: 70 }, build,
    cast: ens => ({ g1: C.pick(ens, ['rgtr', 'guitar']), g2: C.pick(ens, ['guitar', 'rgtr']), lead: C.pick(ens, ['lgtr', 'guitar']), bass: C.pick(ens, ['ebass', 'moog']), drums: C.pick(ens, ['kit']), perc: C.pick(ens, ['afro']),
      voice: C.pick(ens, ['harmon', 'violin', 'soft']), voice2: C.pick(ens, ['vox', 'choir', 'flute']), horn: C.pick(ens, ['trumpet', 'trombone']), syn: C.pick(ens, ['lead', 'seq']) }),
    instruments: ['rgtr', 'guitar', 'lgtr', 'ebass', 'moog', 'kit', 'afro', 'harmon', 'violin', 'vox', 'choir', 'trumpet', 'trombone', 'lead', 'seq', 'soft', 'flute'], ens: ['rgtr', 'guitar', 'lgtr', 'ebass', 'kit', 'afro', 'harmon', 'choir', 'trumpet', 'lead'],
    vol: { rgtr: 0.9, guitar: 1.28, lgtr: 1.26, ebass: 0.17, moog: 0.6, kit: 2.07, afro: 1, harmon: 1.26, violin: 1.26, vox: 0.5, choir: 0.5, trumpet: 0.6, trombone: 0.35, lead: 0.7, seq: 0.7, soft: 0.8, flute: 0.6 },
    lead: { parts: ['melody', 'lead guitar'], inst: 'harmon', note: 'the sung line (a muted trumpet stands in for the voice)' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['remain', 'Afrofunk'], ['nervous', 'Nervous'], ['synth', 'Synth-funk']], info: 'Afrofunk: one chord, guitars and congas each taking a few cells of a sixteenth grid, chants and horns. Nervous: a clipped bass riff and jerky chords. Synth-funk: a synth hook over a disco beat.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'layers', label: 'Interlock', min: 0, max: 100, fmt: x => x + '%', info: 'How many of the interlocking parts play at once: the second guitar, how full the congas are.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Afrofunk, nervous songs and synth-funk' : PIECES[s.piece]}: small parts that lock together into one groove.`,
    look: { paper: '#f4f1e8', line: 'rgba(30,30,30,.14)', ink: '#141414', ink2: 'rgba(20,20,20,.6)', accent: '#e63b2e', inks: ['#e63b2e', '#1b5fa8', '#f0b429', '#141414', '#3fa34d'],
      roles: [[['melody', 'chorus', 'lead guitar'], 'Voices'], [['guitar 1', 'guitar 2', 'synth hook', 'horns'], 'Guitars and horns'], [['congas'], 'Congas'], [['bass'], 'Bass'], [['drums'], 'Drums']],
      ranges: [[56, 90], [56, 82], [55, 75], [26, 52], [35, 54]], span: 6 },
  });
})();
