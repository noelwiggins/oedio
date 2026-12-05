/* AlgoSatie: the plain, still music of Erik Satie.
   · Gymnopédie: a slow three; the left hand swings between a low bass note on the first beat and a soft seventh chord on
     the second, two such chords rocking back and forth; above them a long modal tune, gently falling, that never quite
     resolves.
   · Gnossienne: no bar lines; a left hand that sways between bass note and chord for a long while on one harmony; a
     winding tune in a minor mode with an augmented second, its turns repeated, marked (as Satie liked) with odd
     instructions to the player.
   · Furniture music: "musique d'ameublement", meant to be half heard like the wallpaper: a short loop played again and
     again without change by a small band.
   Option: the orchestral colours Debussy gave two of the Gymnopédies (harp, flute, oboe, strings).
   Everything is written by rule from the seed. */
(function () {
  'use strict';
  const C = window.Classic, { chord, fold, near, pcs, mk } = C;
  const r = (R, a) => a[Math.floor(R() * a.length)];
  const PIECES = { gymnopedie: 'Gymnopédie', gnossienne: 'Gnossienne', furniture: 'Furniture music' };
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));
  const MARKS = ['Très luisant', 'Questionnez', 'Du bout de la pensée', 'Postulez en vous-même', 'Sur la langue', 'Pas à pas', 'Seul, pendant un instant', 'Très perdu', 'Ouvrez la tête', 'Avec étonnement'];
  const seventh = (root, minor, key, scale) => { const c = mk(root % 12, minor ? [0, 3, 7, 10] : [0, 4, 7, 11], root % 12, minor ? 'm7' : 'maj7', scale, key); c.sym = C.NAME[root % 12] + (minor ? 'm7' : 'maj7'); return c; };

  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const orch = ctl.forces === 'orchestra', secs = [];
    if (piece === 'gymnopedie') {
      const k = r(R, [2, 7, 9, 4, 0]), mode = C.MODES[r(R, ['dorian', 'mixolydian', 'lydian', 'aeolian'])].map(x => (x + k) % 12);
      const A = [seventh(k + 5, false, k, C.MAJ), seventh(k, false, k, C.MAJ)], Bc = [seventh(k + 9, true, k, C.MAJ), seventh(k + 2, true, k, C.MAJ), seventh(k + 4, true, k, C.MAJ), seventh(k + 7, false, k, C.MAJ)];
      const rock = (chs, bars, ev, t0) => { for (let b = 0; b < bars; b++) { const c = chs[b % chs.length], t = t0 + b * 6, tones = pcs(c); ev.push([t, 'bass', fold(near(c.root, 38), [31, 45]), 5.6, 0.38, 'bass note']); tones.slice(1).forEach((p, j) => ev.push([t + 2, 'chord', fold(near(p, 62), [55, 70]), 3.6, 0.3, 'chord'])); } };
      const tune = (bars, t0, ev) => { let m = fold(near(mode[4], 78), [72, 84]), t = 0; const L = bars * 6; while (t < L) { const d = r(R, [6, 4, 2, 6, 3, 9, 12]); if (t + d > L) break; ev.push([t0 + t + (t % 6 === 0 ? 2 : 0) * (R() < 0.6 ? 1 : 0), 'mel', m, d - 0.3, 0.42, 'melody']); t += d; const i = mode.indexOf(((m % 12) + 12) % 12); m = near(mode[(i + r(R, [-1, -1, -1, 1, -2, 0]) + 7) % 7], m); m = fold(m, [64, 84]); } };
      for (const [label, chs, bars, withTune] of [['Introduction', A, 4, false], ['Tune', A, 12, true], ['Elsewhere', Bc, 8, true], ['Tune again', A, 12, true], ['Ending', [A[1]], 3, false]]) {
        const ev = []; rock(chs, bars, ev, 0); if (withTune) tune(bars, 0, ev);
        if (orch && withTune) for (let b = 0; b < bars; b += 2) ev.push([b * 6, 'pad', fold(near(pcs(chs[b % chs.length])[2], 64), [55, 72]), 11.5, 0.22, 'strings']);
        secs.push({ name: label.toLowerCase(), label, bars, chords: per(Array.from({ length: bars }, (_, b) => chs[b % chs.length]), 3), events: ev, keyPc: k, minor: false, tempoAt: label === 'Ending' ? (t => 0.8 - t / 60) : null });
      }
      return { title: `Gymnopédie in ${C.NAMEF[k]}`, pieceName: PIECES.gymnopedie, keyPc: k, minor: false, beats: 3, sub: 2, tempo: 72, secs };
    }
    if (piece === 'gnossienne') {
      const k = r(R, [5, 9, 2, 7]), scale = [0, 1, 4, 5, 7, 8, 10].map(x => (x + k) % 12);        // a Phrygian-dominant colour, with the augmented second
      const ch1 = chord(k, true, 'i'), ch2 = chord(k, true, 'iv'), ch3 = mk((k + 10) % 12, [0, 4, 7], (k + 10) % 12, 'VII', C.NMIN, k);
      const motif = Array.from({ length: 6 }, () => [r(R, [1, 1, 2, 2, 3, 4]), r(R, [-1, 1, -1, 2, -2, 1])]);
      const swing = (c, bars, ev) => { for (let b = 0; b < bars * 4; b++) { const t = b * 2; if (b % 2 === 0) ev.push([t, 'bass', fold(near(c.root, 41), [33, 47]), 1.8, 0.4, 'bass note']); else pcs(c).forEach(p => ev.push([t, 'chord', fold(near(p, 60), [53, 67]), 1.8, 0.3, 'chord'])); } };
      for (const [label, c, bars] of [[r(R, MARKS), ch1, 6], [r(R, MARKS), ch2, 4], [r(R, MARKS), ch1, 6], [r(R, MARKS), ch3, 3], [r(R, MARKS), ch1, 5]]) {
        const ev = []; swing(c, bars, ev);
        let m = fold(near(scale[R() < 0.5 ? 4 : 0], 74), [67, 82]), t = 0; const L = bars * 8;
        while (t < L - 4) { for (const [d, s] of motif) { if (t >= L - 2) break; ev.push([t, 'mel', m, d - 0.15, 0.45, 'melody']); if (d >= 2 && R() < 0.3) ev.push([t - 0.3, 'mel', near(scale[(scale.indexOf(((m % 12) + 12) % 12) + 1) % 7], m), 0.3, 0.32, 'grace note']); t += d; const i = scale.indexOf(((m % 12) + 12) % 12); m = fold(near(scale[((i + s) % 7 + 7) % 7], m), [65, 84]); } }
        secs.push({ name: label.toLowerCase().replace(/\W+/g, '-'), label: `"${label}"`, bars, chords: per([c], bars * 4), events: ev, keyPc: k, minor: true, tempoAt: t => 1 + 0.12 * Math.sin(t / 5) });
      }
      return { title: `Gnossienne in ${C.NAMEF[k]}`, pieceName: PIECES.gnossienne, keyPc: k, minor: true, beats: 4, sub: 2, tempo: 64, secs };
    }
    // furniture music: a short loop, unchanged
    const k = r(R, [0, 7, 5, 10]), loop = [r(R, ['I', 'vi', 'IV']), r(R, ['V', 'ii', 'iii']), r(R, ['IV', 'V7', 'vi']), 'I'].map(rn => chord(k, false, rn)), times = 4 + Math.round((ctl.rep ?? 60) / 10);
    const mel = C.melody(R, per(loop, 2), { sub: 4, range: [70, 84], rhythms: [[4, 4], [2, 2, 4], [8], [4, 2, 2]] });
    const ev = [];
    for (let n = 0; n < times; n++) { const t0 = n * 32;
      loop.forEach((c, i) => { const tones = pcs(c); ev.push([t0 + i * 8, 'bass', fold(near(c.bass, 40), [33, 50]), 3.5, 0.4, 'bass']); for (const j of [2, 6]) tones.forEach(p => ev.push([t0 + i * 8 + j, 'pizz', fold(near(p, 64), [56, 72]), 1.5, 0.3, 'pizzicato'])); });
      mel.forEach(([t, m, l, v]) => ev.push([t0 + t, n % 2 ? 'cl' : 'mel', m, l, v - 0.1, n % 2 ? 'answer' : 'tune'])); }
    secs.push({ name: 'loop', label: `The loop, ${times} times`, bars: times * 2, chords: per(Array.from({ length: times }, () => loop).flat(), 2), events: ev, keyPc: k, minor: false });
    return { title: `Furniture in ${C.NAMEF[k]}`, pieceName: PIECES.furniture, keyPc: k, minor: false, beats: 4, sub: 4, tempo: 92, secs };
  }

  C.register({
    cls: 'SatieScore', name: 'algosatie', salt: 0x1866, seed: 1866, sigKeys: ['piece', 'rep'],
    defaultsCtl: { piece: 'auto', forces: 'piano', tempo: 0, rep: 60 },
    build, cast: (ens, ctl) => {
      const o = ctl.forces === 'orchestra';
      return { bass: C.pick(ens, o ? ['charp', 'vcs', 'piano'] : ['piano', 'upiano']), chord: C.pick(ens, o ? ['charp', 'piano'] : ['piano', 'upiano']), mel: C.pick(ens, o ? ['oboe', 'flute', 'piano'] : ['piano', 'upiano']),
        pad: C.pick(ens, ['vlns', 'viola']), pizz: C.pick(ens, ['vpizz', 'charp', 'piano']), cl: C.pick(ens, ['clarinet', 'oboe', 'piano']) };
    },
    instruments: ['piano', 'upiano', 'charp', 'flute', 'oboe', 'clarinet', 'vlns', 'viola', 'vcs', 'vpizz'],
    ens: ['piano', 'charp', 'flute', 'oboe', 'clarinet', 'vlns', 'vpizz'],
    vol: { piano: 0.95, upiano: 0.9, charp: 0.85, flute: 0.8, oboe: 0.75, clarinet: 0.75, vlns: 0.45, viola: 0.45, vcs: 0.55, vpizz: 0.7 },
    lead: { parts: ['melody', 'tune', 'answer'], inst: 'piano', note: 'the tune' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['gymnopedie', 'Gymnopédie'], ['gnossienne', 'Gnossienne'], ['furniture', 'Furniture music']],
        info: 'Gymnopédie: a slow three, two chords rocking, a long falling modal tune. Gnossienne: no bar lines, one harmony held a long time, a winding tune marked with Satie-style instructions. Furniture music: a short loop repeated unchanged, music meant not to be listened to.' },
      { type: 'seg', key: 'forces', label: 'Played on', options: [['piano', 'Piano'], ['orchestra', 'Orchestra']],
        info: 'Piano, as written; or orchestral colours of the kind Debussy gave two of the Gymnopédies: harp for the chords, oboe for the tune, a haze of strings.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 140, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'rep', label: 'Repeats', min: 0, max: 100, fmt: x => (4 + Math.round(x / 10)) + ' times', info: 'How many times the furniture music\'s loop goes round before a new one starts.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Gymnopédies, gnossiennes and furniture music' : PIECES[s.piece]}, ${s.forces === 'orchestra' ? 'for orchestra' : 'for piano'}.`,
    look: { paper: '#f4f1ea', line: 'rgba(0,0,0,.1)', ink: '#1a1a1a', ink2: 'rgba(26,26,26,.55)', accent: '#9a9a9a', inks: ['#1a1a1a', '#7a7a7a', '#b0a089'], font: '"IBM Plex Serif", Georgia, serif',
      roles: [[['melody', 'tune', 'answer', 'grace note'], 'Tune'], [['chord', 'strings', 'pizzicato'], 'Chords'], [['bass note', 'bass'], 'Bass']], ranges: [[60, 90], [50, 76], [28, 52]], span: 10 },
  });
})();
