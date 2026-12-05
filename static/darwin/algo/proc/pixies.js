/* AlgoPixies: the ideas of the Pixies (Boston, 1986–1993), made by rule.
   · Loud-quiet-loud: verses with just a bass line, a clean guitar and a light beat; then the chorus hits with distorted
     guitars, crash cymbals and everything at once; then back down.
   · Kim Deal's bass: a simple, melodic figure on its own in the verse, the hook of the song.
   · Joey Santiago's lead guitar: surf-style single notes, tremolo picking, bends and noise; chords that jump by odd
     intervals (I to bII, I to bVI) instead of the usual ones.
   · Pieces: a surf-punk song (Surfer Rosa), a fast screamer, and a slow, hanging song with a falsetto line (Doolittle).
   Everything is written by rule from the seed; no song or recording of theirs is used. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { chord, fold, near } = C, r = K.r;
  const PIECES = { surf: 'Surf-punk song', scream: 'Fast screamer', slow: 'Slow hanging song' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const k = r(R, [4, 9, 2, 7, 11]), contrast = (ctl.contrast ?? 70) / 100;
    const odd = () => r(R, [['I', 'bII', 'I', 'bVI'], ['I', 'bVI', 'bVII', 'I'], ['I', 'bIII', 'IV', 'I'], ['vi', 'IV', 'I', 'bVII'], ['I', 'V', 'bVI', 'bVII'], ['I', 'bII', 'bVII', 'I']]).map(rn => chord(k, false, rn));
    const V = odd(), Ch = odd(), Br = odd();
    const scale = [0, 3, 5, 7, 10], hook = K.riff(R, { scale, durs: [2, 2, 4, 2, 1, 1], rest: 0.1 });
    const bassHook = (ev, c) => c.forEach((ch, bi) => hook.forEach(([s, iv, l]) => ev.push([bi * 16 + s, 'bass', fold(near(ch.root, 40), [28, 45]) + iv, l * 0.9, 0.72, 'bass'])));
    const clean = (ev, c) => c.forEach((ch, bi) => [0, 6, 10].forEach(s => K.gvoice(ch, 52).slice(1, 4).forEach((m, j) => ev.push([bi * 16 + s + j * 0.03, 'clean', m, 1.5, 0.36, 'clean guitar']))));
    const wall = (ev, c, dens) => c.forEach((ch, bi) => { const b = fold(near(ch.root, 45), [40, 52]); for (let s = 0; s < 16; s += dens) [b, b + 7, b + 12].forEach(m => ev.push([bi * 16 + s, 'dist', m, dens, 0.55 + 0.2 * contrast, 'distorted guitar'])); });
    const surf = (ev, c) => { const mel = C.melody(R, K.per(c, 4), { range: [64, 84], rhythms: [[4, 4], [8], [2, 2, 4]], rest: 0.15 }); mel.forEach(([t, m, l, v]) => { if (l >= 4 && R() < 0.6) for (let x = 0; x < l; x++) ev.push([t + x, 'lead', m, 0.9, v * 0.85, 'surf lead']); else ev.push([t, 'lead', m, l, v, 'surf lead', R() < 0.3 ? 'gl' + r(R, ['+2', '-1', '+1']) : undefined]); }); };
    const scream = (ev, c, hi) => C.melody(R, K.per(c, 4), { range: hi ? [69, 86] : [60, 74], rhythms: hi ? [[8, 8], [16], [4, 12]] : [[2, 2, 4], [4, 4], [2, 2, 2, 2]], rest: hi ? 0.1 : 0.3 }).forEach(([t, m, l, v]) => ev.push([t, 'voice', m, l, hi ? 0.9 : v * 0.75, hi ? 'scream' : 'melody', hi && R() < 0.3 ? 'gl-2' : undefined]));
    const quietDr = (ev, c) => K.drums(ev, 0, c.length, piece === 'scream' ? 'punk' : piece === 'slow' ? 'half' : 'surf', { vel: 0.55 + 0.35 * (1 - contrast) });
    const loudDr = (ev, c) => { K.drums(ev, 0, c.length, piece === 'scream' ? 'punk' : 'rock', { vel: 1, fill: true }); for (let b = 0; b < c.length; b += 2) ev.push([b * 16, 'drums', 49, 2, 0.85, 'drums']); };
    const dens = piece === 'scream' ? 1 : 2;
    const plan = [['Bass alone', V, (ev, c) => { bassHook(ev, c); if (piece !== 'slow') quietDr(ev, c); }], ['Quiet verse', K.times(V, 2), (ev, c) => { bassHook(ev, c); clean(ev, c); quietDr(ev, c); scream(ev, c, false); }],
      ['Loud chorus', K.times(Ch, 2), (ev, c) => { wall(ev, c, dens); K.bass(ev, 0, c, 'roots8', 'bass', { vel: 0.8 }); loudDr(ev, c); scream(ev, c, true); }],
      ['Quiet verse', K.times(V, 2), (ev, c) => { bassHook(ev, c); clean(ev, c); quietDr(ev, c); scream(ev, c, false); if (piece === 'slow') surf(ev, c); }],
      ['Loud chorus', K.times(Ch, 2), (ev, c) => { wall(ev, c, dens); K.bass(ev, 0, c, 'roots8', 'bass', { vel: 0.8 }); loudDr(ev, c); scream(ev, c, true); }],
      ['Surf break', K.times(Br, 2), (ev, c) => { surf(ev, c); bassHook(ev, c); K.drums(ev, 0, c.length, 'surf', { vel: 0.8, fill: true }); }],
      ['Loud chorus', K.times(Ch, 2), (ev, c) => { wall(ev, c, dens); surf(ev, c); K.bass(ev, 0, c, 'roots8', 'bass', { vel: 0.8 }); loudDr(ev, c); scream(ev, c, true); }]];
    return { title: `${r(R, ['Gouge', 'Monkey', 'Wave of', 'Debaser', 'Bone', 'Tame', 'Velouria', 'Cactus', 'Caribou'])} ${r(R, ['Away', 'Heaven', 'Mutilation', 'Machine', 'Dig', 'Planet', 'Rosa', 'Bam Thwok'])}`, pieceName: PIECES[piece], keyPc: k, minor: false, beats: 4, sub: 4,
      tempo: { surf: 150, scream: 176, slow: 84 }[piece], secs: K.sections(plan) };
  }
  C.register({
    cls: 'PixiesScore', name: 'algopixies', salt: 0x9e9e, seed: 1988, sigKeys: ['piece', 'contrast'],
    defaultsCtl: { piece: 'auto', tempo: 0, contrast: 70 }, build,
    cast: ens => ({ bass: C.pick(ens, ['ebass']), clean: C.pick(ens, ['guitar', 'rgtr']), dist: C.pick(ens, ['dgtr', 'rgtr']), lead: C.pick(ens, ['lgtr', 'guitar']), drums: C.pick(ens, ['kit']), voice: C.pick(ens, ['harmon', 'violin', 'soft']) }),
    instruments: ['ebass', 'guitar', 'rgtr', 'dgtr', 'lgtr', 'kit', 'harmon', 'violin', 'soft'], ens: ['ebass', 'guitar', 'dgtr', 'lgtr', 'kit', 'harmon'],
    vol: { ebass: 0.16, guitar: 1.28, rgtr: 1.05, dgtr: 0.34, lgtr: 1.26, kit: 2.16, harmon: 1.26, violin: 1.26, soft: 0.8 },
    lead: { parts: ['melody', 'scream', 'surf lead'], inst: 'harmon', note: 'the sung and screamed line (a muted trumpet stands in for the voice)' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['surf', 'Surf-punk'], ['scream', 'Screamer'], ['slow', 'Slow']], info: 'Surf-punk: a bass hook, quiet verses, loud choruses, a surf guitar break. Screamer: punk tempo, eighth-note walls. Slow: half-time verses with a hanging surf line.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 200, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'contrast', label: 'Loud-quiet', min: 0, max: 100, fmt: x => x + '%', info: 'How quiet the verses get and how hard the choruses hit.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Surf-punk, screamers and slow songs' : PIECES[s.piece]}: quiet verses on a bass hook, then everything at once.`,
    look: { paper: '#e9e2cf', line: 'rgba(40,30,20,.16)', ink: '#1d1712', ink2: 'rgba(29,23,18,.6)', accent: '#c21f1f', inks: ['#c21f1f', '#1d1712', '#3a7d44', '#7a5a2a'],
      roles: [[['melody', 'scream', 'surf lead'], 'Voice and lead'], [['clean guitar', 'distorted guitar'], 'Guitars'], [['bass'], 'Bass'], [['drums'], 'Drums']], ranges: [[58, 90], [40, 80], [26, 52], [35, 54]], span: 6 },
  });
})();
