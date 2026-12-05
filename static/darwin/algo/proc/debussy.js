/* AlgoDebussy: harmony as colour, the way Claude Debussy used it.
   · Prelude (piano): whole chords sliding in parallel (ninths and sevenths moving as blocks, "planing") over a pedal note
     held in the bass; a pentatonic tune in octaves; a middle section in the whole-tone scale, augmented chords and runs
     with no pull to any key; the opening again, dissolving.
   · Arabesque (harp, flute, piano): flowing triplet arpeggios on added-sixth and ninth chords that drift by thirds rather
     than by fifths, a flute line arching above.
   · Faun (orchestra): a solo flute alone, winding in free time; then muted strings holding soft ninth chords, harp
     glissandi, a horn's answer, an oboe, the flute again.
   Chords are chosen for their colour and moved by rule from the seed; nothing is quoted. */
(function () {
  'use strict';
  const C = window.Classic, { fold, near, mk } = C;
  const r = (R, a) => a[Math.floor(R() * a.length)];
  const PIECES = { prelude: 'Prelude', arabesque: 'Arabesque', faun: 'Faun' };
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));
  const T = { '9': [0, 4, 7, 10, 14], m9: [0, 3, 7, 10, 14], add6: [0, 4, 7, 9], maj9: [0, 4, 7, 11, 14], aug: [0, 4, 8], m7: [0, 3, 7, 10], q: [0, 5, 10, 15], sus: [0, 5, 7, 10] };
  const SYM = { '9': '9', m9: 'm9', add6: '6', maj9: 'maj9', aug: '+', m7: 'm7', q: ' (fourths)', sus: '7sus4' };
  const ch = (root, type, key, scale, bass) => { const c = mk(root % 12, T[type], (bass ?? root) % 12, type, scale, key); c.sym = C.NAME[root % 12] + SYM[type]; c.deg = SYM[type].trim(); return c; };
  const voicing = (c, around) => c.tones.map(t => fold(near((c.root + t) % 12, around + t * 0.6), [around - 8, around + 20])).sort((a, b) => a - b);

  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const haze = (ctl.haze ?? 50) / 100, secs = [];
    const drift = (len, amt) => t => 1 + amt * Math.sin(t / 9) * 0.5 - (t > len - 12 ? (t - len + 12) / 30 : 0);
    if (piece === 'prelude') {
      const k = r(R, [1, 6, 8, 3, 10]), penta = C.MODES.penta.map(x => (x + k) % 12), whole = C.MODES.whole.map(x => (x + k) % 12);
      const plane = (label, scale, type, bars, tune, low) => {
        const ev = [], chords = []; let idx = Math.floor(R() * scale.length);
        for (let b = 0; b < bars; b++) for (let h = 0; h < 2; h++) {
          const root = scale[idx], c = ch(root, typeof type === 'function' ? type(b, h) : type, k, scale.map(x => ((x - root) % 12 + 12) % 12), low);
          chords.push(c, c); const t0 = b * 16 + h * 8, vv = voicing(c, 60);
          vv.forEach((m, j) => ev.push([t0 + j * 0.12, 'rh', m, 7.5, 0.34 + 0.12 * Math.sin(Math.PI * (b * 2 + h) / (bars * 2)), 'parallel chords']));
          idx = (idx + r(R, [1, 1, -1, 1, 2, -1]) + scale.length) % scale.length;
        }
        if (low !== undefined) for (let b = 0; b < bars; b++) ev.push([b * 16, 'lh', fold(near(low, 33), [26, 40]), 15.5, 0.42, 'pedal note'], [b * 16, 'lh', fold(near(low + 7, 40), [33, 47]), 15.5, 0.32, 'pedal note']);
        if (tune) { let m = fold(near(scale[0], 76), [70, 84]), t = 0; while (t < bars * 16) { const d = r(R, [4, 4, 8, 6, 2, 12]); if (R() < 0.82) { ev.push([t, 'rh', m, d - 0.3, 0.5, 'melody'], [t, 'rh', m + 12 > 100 ? m - 12 : m + 12, d - 0.3, 0.4, 'melody']); } t += d; const i = scale.indexOf(((m % 12) + 12) % 12); const ni = i + r(R, [1, -1, -1, 2, -2, 0]); m = near(scale[((ni % scale.length) + scale.length) % scale.length], m); m = fold(m, [68, 86]); } }
        return { name: label.toLowerCase().replace(/\W+/g, '-'), label, bars, chords, events: ev, keyPc: k, minor: false, tempoAt: drift(bars * 16, 0.2 + 0.2 * haze) };
      };
      secs.push(plane('Pentatonic, over a pedal', penta, (b, h) => r(R, ['9', 'm7', 'add6', 'q']), 6, true, k));
      const wt = plane('Whole-tone', whole, 'aug', 4, false);
      { let m = fold(near(k, 64), [58, 70]); for (let i = 0; i < 64; i += 1) { if (i % 16 < 12) wt.events.push([i, 'lh', fold(m, [43, 88]), 1, 0.38 + 0.2 * haze, 'whole-tone run']); m += (Math.floor(i / 16) % 2 ? -2 : 2); } }
      secs.push(wt);
      secs.push(plane('Pentatonic again', penta, '9', 4, true, k));
      const last = ch(k, 'add6', k, C.MODES.penta); const ev = [...voicing(last, 64), ...voicing(last, 76)].map((m, j) => [j * 0.4, 'rh', m, 30, 0.3, 'parallel chords']); ev.push([0, 'lh', fold(near(k, 33), [26, 40]), 30, 0.36, 'pedal note']);
      secs.push({ name: 'dissolve', label: 'Dissolving', bars: 2, chords: per([last], 8), events: ev, keyPc: k, minor: false, tempoAt: () => 0.7 });
      return { title: `Prélude in ${C.NAMEF[k]}`, pieceName: PIECES.prelude, keyPc: k, minor: false, beats: 4, sub: 4, tempo: 54, secs };
    }
    if (piece === 'arabesque') {
      const k = r(R, [4, 9, 2, 7]), sc = C.MAJ;
      for (const [label, path] of [['A', [0, 9, 5, 2, 7, 0, 5, 7]], ['Drifting by thirds', [0, 4, 8, 3, 7, 11, 2, 7]], ['A again', [0, 9, 5, 2, 7, 4, 7, 0]]]) {
        const ev = [], chords = [];
        path.forEach((off, i) => { const root = (k + off) % 12, type = r(R, ['add6', 'maj9', '9', 'add6', 'm9']), c = ch(root, i === path.length - 1 ? 'add6' : type, k, sc.map(x => ((x + k - root) % 12 + 12) % 12)); chords.push(c, c);
          const notes = voicing(c, 52).concat(voicing(c, 64)).sort((a, b) => a - b); const up = notes.concat(notes.slice(1, -1).reverse());
          for (let j = 0; j < 12; j++) ev.push([i * 12 + j, 'harp', up[j % up.length], 2.5, 0.42 + 0.08 * (j % 3 === 0), 'harp arpeggios']); });
        const mel = C.melody(R, chords, { sub: 6, range: [72, 91], rhythms: [[6], [12], [3, 3], [9, 3], [18, 6]] });
        mel.forEach(([t, m, l, v]) => ev.push([t, 'fl', m, l, v, 'flute']));
        secs.push({ name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: path.length / 2, chords, events: ev, keyPc: k, minor: false, tempoAt: drift(path.length * 12, 0.15 + 0.15 * haze) });
      }
      return { title: `Arabesque in ${C.NAMEF[k]} major`, pieceName: PIECES.arabesque, keyPc: k, minor: false, beats: 2, sub: 6, tempo: 66, secs };
    }
    // faun: the flute alone, then the orchestra in soft colours
    const k = r(R, [4, 1, 6, 9]), sc = C.MAJ, chroma = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];
    const flute = (t0, len, hi) => { const ev = []; let t = 0, m = fold(near(k + 1, hi), [74, 92]), dir = -1; while (t < len) { const d = r(R, [2, 1, 1, 3, 4, 6, 2]); ev.push([t0 + t, 'fl', m, d - 0.1, 0.5 + 0.12 * Math.sin(t / 6), 'flute']); t += d; m += dir * r(R, [1, 1, 2, 1, 3]); if (m < hi - 7) dir = 1; if (m > hi + 2) dir = -1; m = fold(m, [72, 93]); } return ev; };
    secs.push({ name: 'flute-alone', label: 'Flute alone', bars: 3, chords: per([ch(k, 'add6', k, sc)], 12), events: flute(0, 40, 85), keyPc: k, minor: false, tempoAt: t => 0.75 + 0.25 * Math.sin(t / 7) * haze });
    const path = [[k, 'maj9'], [(k + 10) % 12, '9'], [(k + 3) % 12, 'm9'], [(k + 8) % 12, 'maj9'], [(k + 1) % 12, '9'], [(k + 6) % 12, 'm7'], [k, 'add6'], [k, 'maj9']];
    { const ev = [], chords = [];
      path.forEach(([root, type], i) => { const c = ch(root, type, k, sc.map(x => ((x + k - root) % 12 + 12) % 12)); chords.push(c, c, c, c); const t0 = i * 16;
        voicing(c, 60).forEach((m, j) => ev.push([t0, j % 2 ? 'vla' : 'vln', m + (j % 2 ? 0 : 12), 15.5, 0.3 + 0.1 * Math.sin(Math.PI * i / path.length), 'muted strings']));
        ev.push([t0, 'bass', fold(near(root, 40), [33, 52]), 15.5, 0.3, 'cellos']);
        if (i % 2 === 0) { const g = voicing(c, 60).concat(voicing(c, 72), voicing(c, 84)).sort((a, b) => a - b); g.forEach((m, j) => ev.push([t0 + j * 0.28, 'harp', m, 4, 0.36, 'harp glissando'])); }
        if (i === 2 || i === 5) { const hc = C.melody(R, [c, c, c, c], { range: [55, 70], rhythms: [[8], [4, 4], [6, 2]] }); hc.forEach(([t, m, l, v]) => ev.push([t0 + t, i === 2 ? 'horn' : 'ob', i === 2 ? m : m + 12, l, v - 0.1, i === 2 ? 'horn' : 'oboe'])); } });
      ev.push(...flute(96, 32, 82));
      secs.push({ name: 'orchestra', label: 'Strings, harp, horn', bars: path.length, chords, events: ev, keyPc: k, minor: false, tempoAt: drift(path.length * 16, 0.25 * haze) }); }
    secs.push({ name: 'flute-again', label: 'Flute again, fading', bars: 2, chords: per([ch(k, 'maj9', k, sc)], 8), events: flute(0, 24, 80).concat(voicing(ch(k, 'maj9', k, sc), 60).map((m, j) => [0, 'vln', m + 12, 30, 0.22, 'muted strings'])), keyPc: k, minor: false, tempoAt: () => 0.7 });
    return { title: `Afternoon in ${C.NAMEF[k]}`, pieceName: PIECES.faun, keyPc: k, minor: false, beats: 4, sub: 4, tempo: 52, secs };
  }

  C.register({
    cls: 'DebussyScore', name: 'algodebussy', salt: 0x1862, seed: 1862, sigKeys: ['piece', 'haze'],
    defaultsCtl: { piece: 'auto', tempo: 0, haze: 50 },
    build, cast: ens => ({ rh: C.pick(ens, ['piano']), lh: C.pick(ens, ['piano']), harp: C.pick(ens, ['charp', 'piano']), fl: C.pick(ens, ['flute', 'oboe']), vln: C.pick(ens, ['vlns', 'violin']), vla: C.pick(ens, ['viola', 'vlns']),
      bass: C.pick(ens, ['vcs', 'cello']), horn: C.pick(ens, ['horn']), ob: C.pick(ens, ['oboe', 'clarinet']) }),
    instruments: ['piano', 'charp', 'flute', 'oboe', 'clarinet', 'horn', 'vlns', 'viola', 'vcs', 'violin', 'cello'],
    ens: ['piano', 'charp', 'flute', 'oboe', 'horn', 'vlns', 'viola', 'vcs'],
    vol: { piano: 0.9, charp: 0.85, flute: 0.85, oboe: 0.7, clarinet: 0.7, horn: 0.55, vlns: 0.55, viola: 0.5, vcs: 0.55, violin: 0.7, cello: 0.7 },
    lead: { parts: ['melody', 'flute'], inst: 'piano', note: 'the pentatonic tune, the flute' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['prelude', 'Piano prelude'], ['arabesque', 'Arabesque'], ['faun', 'Faun']],
        info: 'Piano prelude: parallel chords over a pedal, a pentatonic tune, a whole-tone middle. Arabesque: harp arpeggios drifting by thirds under a flute. Faun: a flute alone in free time, then muted strings, harp and horn.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 120, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own, which floats.' },
      { type: 'range', key: 'haze', label: 'Haze', min: 0, max: 100, fmt: x => x + '%', info: 'How freely the time floats and how far the whole-tone runs and the flute wander.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Preludes, arabesques and a faun' : PIECES[s.piece]}: chords as colour, sliding in parallel.`,
    look: { paper: '#e7eef0', line: 'rgba(40,80,100,.15)', ink: '#163240', ink2: 'rgba(22,50,64,.6)', accent: '#5a8fa8', inks: ['#3f7f9a', '#9a6aa8', '#c08a5a', '#5a9a7a'],
      ground: (cx, W, H, now) => { cx.save(); cx.globalAlpha = 0.18; for (let i = 0; i < 5; i++) { const y = H * (0.3 + i * 0.13); cx.strokeStyle = ['#7fb6c9', '#b9a3d1', '#a9cfc0', '#e2c79f', '#8fb0d6'][i]; cx.lineWidth = 18; cx.beginPath(); for (let x = 0; x <= W; x += 20) cx.lineTo(x, y + 14 * Math.sin(x / 90 + now * 0.4 + i)); cx.stroke(); } cx.restore(); },
      roles: [[['melody', 'flute', 'horn', 'oboe'], 'Melody'], [['parallel chords', 'harp arpeggios', 'harp glissando', 'whole-tone run', 'muted strings'], 'Colour'], [['pedal note', 'cellos'], 'Pedal']], ranges: [[55, 96], [43, 96], [24, 56]], span: 9 },
  });
})();
