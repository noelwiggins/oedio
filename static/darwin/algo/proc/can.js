/* AlgoCan: the krautrock of Can (Cologne, 1968–1979), made the way they made it.
   · The groove: Jaki Liebezeit's drumming, a tight, repeating funk loop played like a machine with a human pulse; Holger
     Czukay's bass on one or two notes for minutes; Michael Karoli's guitar in spidery fragments; Irmin Schmidt's organ and
     electric piano in stabs and drones. Long, hypnotic, built by adding and removing parts.
   · Tape edits: Czukay cut the long jams on tape, so sections end abruptly and a different take starts in the middle of a bar.
   · Pieces: a groove (Tago Mago, Ege Bamyasi), a floating piece (Future Days: cymbal shimmer, echo, sparse bass), and a
     frenzied jam (fast, a guitar soaring over a pounding beat).
   Everything is written by rule from the seed; no riff or recording of theirs is used. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { chord, fold, near, pcs } = C, r = K.r;
  const PIECES = { groove: 'Groove', floating: 'Floating', jam: 'Frenzied jam' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const edit = (ctl.edit ?? 50) / 100, k = r(R, [2, 4, 9, 7, 0]), minor = R() < 0.6, I = chord(k, minor, minor ? 'i' : 'I'), IV = chord(k, minor, 'IV'), VII = chord(k, false, 'bVII');
    const scale = minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9], rf = K.riff(R, { scale, durs: [1, 1, 1, 2], rest: 0.35 }), brf = [[0, 0], [6, 0], [10, 12], [14, 10]].map(([s, iv]) => [s, iv]);
    const groove = piece === 'jam' ? 'motorik' : piece === 'floating' ? { h: 'x.x.x.x.x.x.x.x.', r: 'x.......x.......', k: 'x.........x.....' } : 'can';
    const parts = (n, v) => { const out = []; for (let i = 0; i < n; i++) out.push(i); return out; };
    const plan = [];
    const blocks = piece === 'floating' ? 4 : 6;
    for (let b = 0; b < blocks; b++) {
      const bars = 8, chs = K.times(b % 3 === 2 && piece !== 'floating' ? [IV] : [I, I, VII, I].slice(0, piece === 'floating' ? 4 : 2 + (b % 2) * 2), bars).slice(0, bars), layers = Math.min(5, 1 + b);
      const cut = b > 0 && R() < edit * 0.8, cutAt = cut ? Math.floor(R() * 12) + 2 : 0;
      plan.push([`${['Loop', 'Bass enters', 'Guitar', 'Organ', 'Everything', 'Strip down'][b] || 'Loop'}${cut ? ' (tape edit)' : ''}`, chs, ev => {
        K.drums(ev, 0, bars, groove, { vel: 0.8 + 0.1 * (b > 2), fill: false });
        if (layers >= 2) for (let i = 0; i < bars; i++) brf.forEach(([s, iv]) => ev.push([i * 16 + s, 'bass', fold(near(chs[i].root + iv, 38), [28, 50]), 1.6, 0.75, 'bass']));
        if (layers >= 3) K.playRiff(ev, 0, bars, rf, fold(near(k, 64), [57, 69]), 'gtr', 'guitar', 0.55);
        if (layers >= 4) for (let i = 0; i < bars; i++) { if (piece === 'floating') pcs(chs[i]).forEach(p => ev.push([i * 16, 'keys', fold(near(p, 67), [58, 76]), 15, 0.32, 'organ'])); else [6, 14].forEach(s => pcs(chs[i]).forEach(p => ev.push([i * 16 + s, 'keys', fold(near(p, 66), [58, 76]), 1, 0.45, 'organ stabs']))); }
        if (layers >= 5 || piece === 'jam') { const sol = C.melody(R, K.per(chs, 4), { range: [64, 88], rhythms: piece === 'jam' ? [[1, 1, 1, 1], [2, 1, 1], [1, 1, 2], [4]] : [[4], [2, 2], [6, 2], [8]], leap: 0.2, rest: 0.25 }); sol.forEach(([t, m, l, v]) => ev.push([t, 'lead', m, l, v, 'lead guitar', R() < 0.15 ? 'gl+1' : undefined])); }
        if (piece === 'floating') for (let i = 0; i < bars * 4; i += r(R, [2, 3, 5])) ev.push([i * 4, 'perc', r(R, [51, 53, 46]), 4, 0.35, 'cymbal shimmer']);
      }, cut ? { len: (bars - 1) * 16 + cutAt } : {}]);
    }
    return { title: `${r(R, ['Mushroom', 'Halleluhwah', 'Oh Yeah', 'Spoon', 'Vitamin', 'Moonshake', 'Bel Air', 'Dizzy', 'Sing Swan'].map(x => x + ' ' + r(R, ['Days', 'Sky', 'Child', 'Mother', 'Tago', 'Dance', 'Machine'])))}`, pieceName: PIECES[piece], keyPc: k, minor, beats: 4, sub: 4,
      tempo: piece === 'jam' ? 152 : piece === 'floating' ? 96 : 116, secs: K.sections(plan) };
  }
  C.register({
    cls: 'CanScore', name: 'algocan', salt: 0xca11, seed: 1968, sigKeys: ['piece', 'edit'],
    defaultsCtl: { piece: 'auto', tempo: 0, edit: 50 }, build,
    cast: ens => ({ drums: C.pick(ens, ['kit']), bass: C.pick(ens, ['ebass']), gtr: C.pick(ens, ['guitar', 'rgtr']), lead: C.pick(ens, ['lgtr', 'guitar']), keys: C.pick(ens, ['organ', 'rhodes', 'piano']), perc: C.pick(ens, ['kit']) }),
    drive: (kit, s) => { kit.driveOn = Object.assign(kit.driveOn || {}, { lgtr: s.piece === 'jam' }); kit.driveTrim = Object.assign(kit.driveTrim || {}, { lgtr: 0.35 }); },
    instruments: ['kit', 'ebass', 'guitar', 'lgtr', 'rgtr', 'organ', 'rhodes', 'piano'], ens: ['kit', 'ebass', 'guitar', 'lgtr', 'organ', 'rhodes'],
    vol: { kit: 2.34, ebass: 0.14, guitar: 1.28, lgtr: 1.4, rgtr: 1.2, organ: 0.6, rhodes: 0.6, piano: 0.6 },
    lead: { parts: ['lead guitar', 'guitar'], inst: 'lgtr', note: 'the guitar' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['groove', 'Groove'], ['floating', 'Floating'], ['jam', 'Frenzied jam']], info: 'Groove: a funk loop, a bass on one or two notes, guitar fragments, organ stabs, parts added one by one. Floating: cymbal shimmer, held organ, sparse bass. Frenzied jam: a pounding motorik beat with a guitar soaring over it.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'edit', label: 'Tape edits', min: 0, max: 100, fmt: x => x + '%', info: 'How often a section is cut off mid-bar and spliced to the next, as Holger Czukay edited the band\'s long jams on tape.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Grooves, floating pieces and jams' : PIECES[s.piece]}: one loop, played for a long time, parts coming and going.`,
    look: { paper: '#1a1410', line: 'rgba(240,220,180,.12)', ink: '#f3e6c8', ink2: 'rgba(243,230,200,.6)', accent: '#e0a030', inks: ['#e0a030', '#d0603a', '#8fb07a', '#c9b089'],
      roles: [[['lead guitar', 'guitar'], 'Guitar'], [['organ', 'organ stabs'], 'Keys'], [['bass'], 'Bass'], [['drums', 'cymbal shimmer'], 'Drums']], ranges: [[55, 92], [55, 80], [26, 52], [35, 54]], span: 8 },
  });
})();
