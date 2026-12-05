/* AlgoNeilYoung: the ideas of Neil Young (Toronto and California, 1966–), made by rule.
   · Country-folk: an acoustic guitar strummed in open chords, a harmonica on a neck rack answering the voice between
     lines, a pedal steel sighing in the gaps, brushed drums; three or four chords, a high, plaintive melody.
   · Crazy Horse: a slow, heavy stomp, two distorted guitars, a bass and drums that barely change; then a long solo of few
     notes, bent, sustained, repeated, the one note held into feedback, louder rather than faster.
   · Piano ballads: a plain, hymn-like piano, a melody that falls at the end of each line, the harmonica between verses.
   Everything is written by rule from the seed; no song or recording of his is used. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { chord, fold, near, pcs } = C, r = K.r;
  const PIECES = { harvest: 'Country-folk', horse: 'Crazy Horse', piano: 'Piano ballad' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const k = r(R, piece === 'horse' ? [4, 9, 2] : [2, 7, 4, 0]), minor = piece === 'horse' && R() < 0.6, grit = (ctl.grit ?? 60) / 100;
    const prog = () => r(R, minor ? [['i', 'VII', 'VI', 'VII'], ['i', 'III', 'VII', 'i'], ['i', 'VI', 'III', 'VII']] : [['I', 'IV', 'I', 'V'], ['I', 'V', 'vi', 'IV'], ['IV', 'I', 'V', 'I'], ['I', 'bVII', 'IV', 'I'], ['ii', 'IV', 'I', 'I']]).map(rn => chord(k, minor && !/^b/.test(rn), rn));
    const V = prog(), Ch = prog();
    const strum = (ev, c) => K.strum(ev, 0, c, 'D.D.DUD.D.DUDUD.', 'ac', 'acoustic', { vel: 0.38, low: 40 });
    const sing = (ev, c, range) => C.melody(R, K.per(c, 4), { range: range || [64, 79], rhythms: [[4, 4], [2, 2, 4], [6, 2], [8], [12, 4]], rest: 0.2 }).forEach(([t, m, l, v]) => ev.push([t, 'voice', m, l, v, 'melody']));
    // the harmonica answers in the bars the voice leaves: short phrases of draw-bends
    const harp = (ev, c) => c.forEach((ch, bi) => { if (bi % 2 === 0) return; const p = pcs(ch); [0, 2, 4, 8].forEach((s, j) => ev.push([bi * 16 + s, 'harp', fold(near(p[j % p.length], 74), [67, 86]), j === 3 ? 6 : 2, 0.6, 'harmonica', j === 0 && R() < 0.5 ? 'gl+1' : undefined])); });
    const steel = (ev, c) => c.forEach((ch, bi) => { if (R() < 0.5) return; const m = fold(near(pcs(ch)[r(R, [1, 2])], 72), [64, 82]); ev.push([bi * 16 + 8, 'steel', m - 2, 7, 0.45, 'pedal steel', 'gl+2']); });
    const brush = (ev, c) => K.drums(ev, 0, c.length, 'ballad', { vel: 0.55 });
    const horseWall = (ev, c) => c.forEach((ch, bi) => { const b = fold(near(ch.root, 45), [40, 52]); [0, 4, 8, 12].forEach(s => [b, b + 7, b + 12].forEach((m, j) => ev.push([bi * 16 + s + j * 0.03, 'dist', m, 3.8, 0.55 + 0.2 * grit, 'Old Black']))); });
    const rhythm2 = (ev, c) => K.strum(ev, 0, c, 'D...D...D...D.U.', 'gtr2', 'second guitar', { vel: 0.4, low: 40 });
    // the one-note solo: few pitches, held, bent, repeated, louder over time
    const solo = (ev, c) => { const L = c.length * 16, notes = [0, 3, 5, 7, 10].map(x => fold(k + x + (minor ? 0 : 0), [62, 74])); let t = 0, m = notes[0];
      while (t < L) { const d = r(R, [4, 6, 8, 2, 2, 12]), prog = t / L; ev.push([t, 'lead', m, d, 0.55 + 0.4 * prog * grit, 'solo', d >= 6 ? r(R, ['gl+2', 'gl+1', 'gl+2:-2']) : R() < 0.3 ? 'gl+1' : undefined]); t += d; if (R() < 0.45) m = r(R, notes) + (R() < 0.25 * prog ? 12 : 0); } };
    const hymn = (ev, c) => c.forEach((ch, bi) => { const v = C.satb(ch, null, 67); [0, 8].forEach(s => v.forEach(m => ev.push([bi * 16 + s, 'pno', m, 7, 0.42, 'piano']))); ev.push([bi * 16 + 4, 'pno', v[0] + 12, 3, 0.3, 'piano']); ev.push([bi * 16 + 12, 'pno', v[0] + 7, 3, 0.3, 'piano']); });
    let plan, tempo;
    if (piece === 'harvest') { tempo = 96; plan = [['Intro', V, (ev, c) => { strum(ev, c); harp(ev, c.concat([])); }], ['Verse', K.times(V, 2), (ev, c) => { strum(ev, c); brush(ev, c); K.bass(ev, 0, c, 'rootfifth', 'bass'); sing(ev, c); steel(ev, c); }],
      ['Chorus', Ch, (ev, c) => { strum(ev, c); brush(ev, c); K.bass(ev, 0, c, 'rootfifth', 'bass'); sing(ev, c, [67, 81]); steel(ev, c); }], ['Harmonica', V, (ev, c) => { strum(ev, c); brush(ev, c); K.bass(ev, 0, c, 'rootfifth', 'bass'); harp(ev, c.map((x, i) => x)); C.melody(R, K.per(c, 4), { range: [67, 84], rhythms: [[2, 2, 4], [4, 4], [8]], rest: 0.15 }).forEach(([t, m, l, v]) => ev.push([t, 'harp', m, l, v, 'harmonica'])); }],
      ['Verse', K.times(V, 2), (ev, c) => { strum(ev, c); brush(ev, c); K.bass(ev, 0, c, 'rootfifth', 'bass'); sing(ev, c); harp(ev, c); }], ['Chorus', Ch, (ev, c) => { strum(ev, c); brush(ev, c); K.bass(ev, 0, c, 'rootfifth', 'bass'); sing(ev, c, [67, 81]); steel(ev, c); }]]; }
    else if (piece === 'horse') { tempo = 76; plan = [['Stomp', V, (ev, c) => { horseWall(ev, c); K.drums(ev, 0, c.length, 'half', { vel: 1 }); K.bass(ev, 0, c, 'roots4', 'bass'); }], ['Verse', K.times(V, 2), (ev, c) => { horseWall(ev, c); rhythm2(ev, c); K.drums(ev, 0, c.length, 'half', { vel: 0.95 }); K.bass(ev, 0, c, 'roots4', 'bass'); sing(ev, c, [60, 74]); }],
      ['Chorus', Ch, (ev, c) => { horseWall(ev, c); rhythm2(ev, c); K.drums(ev, 0, c.length, 'rock', { vel: 1, fill: true, crash: true }); K.bass(ev, 0, c, 'roots8', 'bass'); sing(ev, c, [64, 77]); }],
      ['The long solo', K.times(V, 4), (ev, c) => { rhythm2(ev, c); K.drums(ev, 0, c.length, 'half', { vel: 1 }); K.bass(ev, 0, c, 'roots4', 'bass'); solo(ev, c); }], ['Chorus', Ch, (ev, c) => { horseWall(ev, c); rhythm2(ev, c); K.drums(ev, 0, c.length, 'rock', { vel: 1, fill: true, crash: true }); K.bass(ev, 0, c, 'roots8', 'bass'); sing(ev, c, [64, 77]); }],
      ['Feedback', [V[0], V[0]], (ev, c) => { horseWall(ev, [c[0]]); ev.push([16, 'lead', fold(k + 12, [64, 76]), 16, 0.8, 'solo', 'gl+1']); ev.push([0, 'drums', 49, 4, 0.9, 'drums']); }]]; }
    else { tempo = 72; plan = [['Piano', V, hymn], ['Verse', K.times(V, 2), (ev, c) => { hymn(ev, c); sing(ev, c); }], ['Chorus', Ch, (ev, c) => { hymn(ev, c); sing(ev, c, [67, 81]); K.bass(ev, 0, c, 'whole', 'bass'); }], ['Harmonica', V, (ev, c) => { hymn(ev, c); C.melody(R, K.per(c, 4), { range: [67, 84], rhythms: [[4, 4], [8], [2, 2, 4]], rest: 0.2 }).forEach(([t, m, l, v]) => ev.push([t, 'harp', m, l, v, 'harmonica'])); }],
      ['Verse', K.times(V, 2), (ev, c) => { hymn(ev, c); sing(ev, c); }], ['Chorus', Ch, (ev, c) => { hymn(ev, c); sing(ev, c, [67, 81]); K.bass(ev, 0, c, 'whole', 'bass'); }]]; }
    return { title: `${r(R, ['Heart of', 'Cortez the', 'Cinnamon', 'Old', 'After the', 'Down by the', 'Harvest', 'Helpless', 'Like a'])} ${r(R, ['Gold', 'Killer', 'Girl', 'Man', 'Gold Rush', 'River', 'Moon', 'Hurricane', 'Ohio'])}`, pieceName: PIECES[piece], keyPc: k, minor, beats: 4, sub: 4, tempo, secs: K.sections(plan) };
  }
  C.register({
    cls: 'NeilYoungScore', name: 'algoneilyoung', salt: 0x41ee, seed: 1972, sigKeys: ['piece', 'grit'],
    defaultsCtl: { piece: 'auto', tempo: 0, grit: 60 }, build,
    cast: ens => ({ ac: C.pick(ens, ['acgtr', 'guitar']), voice: C.pick(ens, ['violin', 'harmon', 'cello']), harp: C.pick(ens, ['harp']), steel: C.pick(ens, ['steel']), drums: C.pick(ens, ['kit']), bass: C.pick(ens, ['ebass', 'upright']),
      dist: C.pick(ens, ['dgtr', 'lgtr']), gtr2: C.pick(ens, ['rgtr', 'guitar']), lead: C.pick(ens, ['lgtr', 'dgtr']), pno: C.pick(ens, ['piano', 'upiano']) }),
    drive: (kit, s) => { kit.driveOn = Object.assign(kit.driveOn || {}, { lgtr: true, rgtr: s.piece === 'horse' }); kit.driveTrim = Object.assign(kit.driveTrim || {}, { lgtr: 0.35, rgtr: 0.3 }); },
    instruments: ['acgtr', 'guitar', 'violin', 'harmon', 'cello', 'harp', 'steel', 'kit', 'ebass', 'upright', 'dgtr', 'lgtr', 'rgtr', 'piano', 'upiano'], ens: ['acgtr', 'violin', 'harp', 'steel', 'kit', 'ebass', 'dgtr', 'lgtr', 'rgtr', 'piano'],
    vol: { acgtr: 0.5, guitar: 0.7, violin: 2, harmon: 1.2, cello: 1.2, harp: 1.1, steel: 1.2, kit: 2, ebass: 0.24, upright: 0.6, dgtr: 0.55, lgtr: 0.9, rgtr: 0.55, piano: 0.75, upiano: 0.7 },
    lead: { parts: ['melody', 'solo', 'harmonica'], inst: 'violin', note: 'the sung line (a violin stands in for the voice)' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['harvest', 'Country-folk'], ['horse', 'Crazy Horse'], ['piano', 'Piano ballad']], info: 'Country-folk: strummed acoustic, harmonica between lines, pedal steel, brushes. Crazy Horse: a slow heavy stomp, two distorted guitars, a long solo of a few bent, held notes ending in feedback. Piano ballad: a hymn-like piano, harmonica between verses.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 160, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'grit', label: 'Grit', min: 0, max: 100, fmt: x => x + '%', info: 'How hard the guitars hit, and how loud the long solo grows.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Country-folk, Crazy Horse and piano ballads' : PIECES[s.piece]}: three chords, a harmonica, or a few bent notes held into feedback.`,
    look: { paper: '#efe3c8', line: 'rgba(70,50,20,.16)', ink: '#2c2112', ink2: 'rgba(44,33,18,.6)', accent: '#8c3b1f', inks: ['#8c3b1f', '#2f5d50', '#b8892b', '#2c2112', '#6d4c8a'],
      roles: [[['melody', 'solo'], 'Voice and solo'], [['harmonica', 'pedal steel'], 'Harmonica and steel'], [['acoustic', 'Old Black', 'second guitar', 'piano'], 'Guitars and piano'], [['bass'], 'Bass'], [['drums'], 'Drums']],
      ranges: [[56, 90], [60, 90], [36, 80], [26, 52], [35, 54]], span: 7 },
  });
})();
