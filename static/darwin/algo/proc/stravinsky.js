/* AlgoStravinsky: rhythm and colour the way Igor Stravinsky used them.
   · Rite (ballet): a bassoon alone at the top of its range with a modal folk-like tune, other winds entering with their own
     lines until the texture teems; then a stamping chord (two keys at once) hammered in even eighths with the accents
     thrown irregularly; then a dance in constantly changing meters, the orchestra stabbing, timpani and bass drum.
   · Magic (octatonic): low strings murmuring in the octatonic scale (alternating half and whole steps), shimmering harp
     and pizzicato, then a broad modal tune in the horns over it, and a final hymn in augmented, stretched rhythm.
   · Neoclassical: a baroque-style piece, dry and staccato, with wrong notes on purpose: chords with an added second,
     a beat now and then dropped, bassoon and trumpet sharing the tune.
   Everything is written by rule from the seed; no tune or chord of his is quoted. */
(function () {
  'use strict';
  const C = window.Classic, { chord, phrase, melody, fold, near, pcs, mk } = C;
  const r = (R, a) => a[Math.floor(R() * a.length)];
  const PIECES = { rite: 'Rite', magic: 'Magic (octatonic)', neo: 'Neoclassical' };
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));
  const poly = (a, b, key) => { const d = ((b - a) % 12 + 12) % 12, c = mk(a % 12, [0, 4, 7, d, d + 4, d + 7], a % 12, 'polychord', C.MAJ, key); c.sym = `${C.NAME[b % 12]} / ${C.NAME[a % 12]}`; return c; };

  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const bite = (ctl.bite ?? 60) / 100, secs = [];
    if (piece === 'rite') {
      const k = r(R, [4, 9, 2, 7]), mode = C.MODES.aeolian.map(x => (x + k) % 12);
      // introduction: high bassoon, then winds piling in with their own lines
      { const ev = [], L = 96; const line = (role, part, lo, hi, start, dens) => { let m = fold(near(mode[r(R, [0, 2, 4])], (lo + hi) / 2), [lo, hi]), t = start; while (t < L) { const d = r(R, [1, 1, 2, 2, 3, 4, 6]); if (R() < dens) ev.push([t, role, m, d - 0.1, 0.45 + 0.1 * R(), part]); t += d; const i = mode.indexOf(((m % 12) + 12) % 12); m = fold(near(mode[(i + r(R, [-1, 1, -1, 0, 2, -2]) + 7) % 7], m), [lo, hi]); } };
        line('bsn', 'bassoon solo', 64, 75, 0, 0.92); line('cl', 'clarinet', 62, 82, 32, 0.6); line('ob', 'oboe', 66, 86, 48, 0.55); line('fl', 'flute', 74, 93, 64, 0.5); line('hn', 'horn', 50, 64, 72, 0.4);
        secs.push({ name: 'intro', label: 'Introduction', bars: 6, chords: per([mk(k, [0, 3, 7], k, 'i', C.NMIN, k)], 24), events: ev, keyPc: k, minor: true, tempoAt: t => 0.8 + 0.2 * Math.sin(t / 11) }); }
      // the stamping chord: even eighths, accents displaced
      { const ev = [], c = poly(k, k + 1, k), L = 128; const accents = new Set(); let t = 0; while (t < L / 2) { t += r(R, [2, 3, 3, 4, 5, 2, 7]); accents.add(t); }
        for (let i = 0; i < L / 2; i++) { const acc = accents.has(i), tt = i * 2; [0, 4, 7].forEach(x => ev.push([tt, 'str', fold(near((k + x) % 12, 50), [40, 58]), 1.4, acc ? 0.95 : 0.55, 'stamping strings']));
          [10, 14, 17].forEach(x => ev.push([tt, 'str2', fold(near((k + 1 + x) % 12, 64), [55, 74]), 1.4, acc ? 0.95 : 0.55, 'stamping strings']));
          if (acc) { ev.push([tt, 'hn', fold(near(k + 1 + 10, 60), [50, 70]), 1.4, 0.9 * bite + 0.1, 'horn accents']); ev.push([tt, 'timp', 41, 1, 0.8 * bite + 0.2, 'timpani']); } }
        { let m = fold(near(k + 3, 72), [67, 80]); for (let i = 64; i < L; i += 4) { ev.push([i, 'ob', m, 3.6, 0.5, 'oboe tune']); m = fold(near(mode[(mode.indexOf(((m % 12) + 12) % 12) + r(R, [1, -1, 0]) + 7) % 7], m), [67, 82]); } }
        secs.push({ name: 'augurs', label: 'Stamping chord', bars: 8, chords: per([c], 32), events: ev, keyPc: k, minor: true }); }
      // the dance in changing meters: groups of 2 and 3 sixteenths in an irregular chain
      { const ev = [], groups = []; let t = 0; const meters = []; while (t < 160) { const g = r(R, [2, 3, 3, 2, 5, 4]); meters.push(g); groups.push([t, g]); t += g; }
        groups.forEach(([gt, g], i) => { const strong = i % r(R, [2, 3]) === 0 || g >= 4, c = i % 4 < 2 ? poly(k, k + 1, k) : poly(k + 2, k + 8, k);
          if (strong) { pcs(c).forEach((p, j) => ev.push([gt, j < 3 ? 'brass' : 'str2', fold(near(p, j < 3 ? 52 : 70), j < 3 ? [40, 64] : [60, 84]), 1, 0.9 * bite + 0.1, j < 3 ? 'brass stabs' : 'string stabs'])); ev.push([gt, 'timp', 41, 1, 0.9 * bite + 0.1, 'timpani'], [gt, 'drum', 36, 1, 0.85 * bite + 0.1, 'bass drum']); }
          else ev.push([gt, 'str', fold(near(c.root, 45), [36, 55]), 0.8, 0.55, 'stamping strings']); });
        secs.push({ name: 'dance', label: 'Dance in changing meters', bars: 10, chords: per([poly(k, k + 1, k)], 40), len: t, events: ev, keyPc: k, minor: true, view: tt => ({ meters }) }); }
      return { title: `Rite in ${C.NAMEF[k]}`, pieceName: PIECES.rite, keyPc: k, minor: true, beats: 4, sub: 4, tempo: 92, secs };
    }
    if (piece === 'magic') {
      const k = r(R, [0, 1, 2]), oct = C.MODES.octatonic.map(x => (x + k) % 12), tuneMode = C.MODES.dorian.map(x => (x + k + 3) % 12);
      { const ev = [], L = 128; let m = fold(near(oct[0], 40), [33, 52]);
        for (let t = 0; t < L; t++) { ev.push([t, 'cb', m, 1, 0.3 + 0.15 * Math.sin(t / 10), 'murmuring basses']); const i = oct.indexOf(((m % 12) + 12) % 12); m = fold(near(oct[(i + r(R, [1, -1, 1, 2, -1]) + 8) % 8], m), [33, 52]); }
        for (let t = 8; t < L; t += r(R, [5, 6, 7, 9])) ev.push([t, 'harp', fold(near(oct[Math.floor(R() * 8)], 84), [76, 96]), 3, 0.3, 'shimmer'], [t + 1, 'pizz', fold(near(oct[Math.floor(R() * 8)], 72), [62, 84]), 1, 0.3, 'pizzicato']);
        secs.push({ name: 'murmur', label: 'Octatonic murmur', bars: 8, chords: per([mk(k, [0, 3, 6, 9], k, 'o7', oct.map(x => ((x - k) % 12 + 12) % 12), k)], 32), events: ev, keyPc: k, minor: true, tempoAt: () => 0.9 }); }
      { const ev = [], tchs = [0, 5, 3, 7, 0, 10, 5, 0].map(x => mk((k + 3 + x) % 12, [0, 4, 7], (k + 3 + x) % 12, 'I', C.MAJ, k + 3)); const tune = melody(R, per(tchs, 4), { range: [55, 70], rhythms: [[8, 8], [12, 4], [4, 4, 8], [16]] });
        tune.forEach(([t, m, l, v]) => ev.push([t, 'hn', m, l, v, 'horn tune'], [t, 'vln', m + 12, l, v - 0.15, 'violins']));
        tchs.forEach((c, i) => { pcs(c).forEach(p => ev.push([i * 16, 'str', fold(near(p, 55), [45, 64]), 15.5, 0.34, 'strings'])); ev.push([i * 16, 'cb', fold(near(c.root, 38), [28, 50]), 15.5, 0.38, 'murmuring basses']); });
        secs.push({ name: 'tune', label: 'Horn tune', bars: 8, chords: per(tchs, 4), events: ev, keyPc: (k + 3) % 12, minor: false }); }
      { const ev = [], hy = [0, 10, 5, 3, 0].map(x => mk((k + 3 + x) % 12, [0, 4, 7], (k + 3 + x) % 12, 'I', C.MAJ, k + 3)), lens = [10, 10, 12, 12, 24]; let t = 0;
        hy.forEach((c, i) => { pcs(c).forEach((p, j) => ['brass', 'str', 'str2'].forEach(role => ev.push([t, role, fold(near(p, role === 'brass' ? 55 : role === 'str' ? 50 : 70), role === 'str2' ? [62, 84] : [40, 66]), lens[i] - 0.5, 0.5 + 0.35 * bite * (i / 4), role === 'brass' ? 'brass hymn' : 'strings'])));
          ev.push([t, 'cb', fold(near(c.root, 36), [28, 50]), lens[i] - 0.5, 0.6, 'murmuring basses']); if (i === 4) ev.push([t, 'timp', 43, 24, 0.7, 'timpani roll']); t += lens[i]; });
        secs.push({ name: 'hymn', label: 'Hymn, stretched', bars: 5, chords: per(hy, 4), len: t, events: ev, keyPc: (k + 3) % 12, minor: false, tempoAt: tt => 0.75 - tt / 400 }); }
      return { title: `Magic in ${C.NAMEF[k]}`, pieceName: PIECES.magic, keyPc: k, minor: true, beats: 4, sub: 4, tempo: 66, secs };
    }
    // neoclassical: baroque lines, wrong notes, dropped beats
    const k = r(R, [2, 7, 0, 9]), secs2 = [];
    for (const [label, cad] of [['Sinfonia', 'half'], ['Sinfonia', 'pac'], ['Gavotta', 'pac'], ['Finale', 'pac']]) {
      const chs = phrase(R, false, 8, cad).map(rn => chord(k, false, rn)), ev = [];
      const tune = melody(R, per(chs, 2), { range: [62, 82], rhythms: [[2, 2], [1, 1, 2], [2, 1, 1], [4]], leap: 0.15 });
      tune.forEach(([t, m, l, v]) => ev.push([t, t % 16 < 8 ? 'bsn' : 'tpt', t % 16 < 8 ? m - 12 : m, Math.min(l, 1.4), v + 0.05, t % 16 < 8 ? 'bassoon tune' : 'trumpet tune']));
      chs.forEach((c, i) => { const t0 = i * 8, tones = pcs(c), wrong = R() < 0.4 + 0.4 * bite;
        for (const j of [0, 2, 4, 6]) { if (j === 6 && R() < 0.25) continue;     // a dropped beat
          tones.slice(0, 3).forEach(p => ev.push([t0 + j, 'pizz', fold(near(p, 64), [56, 76]), 0.8, 0.42, 'pizzicato']));
          if (wrong && j === 0) ev.push([t0, 'pizz', fold(near((c.root + 2) % 12, 66), [56, 76]), 0.8, 0.5, 'wrong note']); }
        ev.push([t0, 'cb', fold(near(c.bass, 40), [28, 52]), 1, 0.55, 'bass'], [t0 + 4, 'cb', fold(near(c.bass + 7, 40), [28, 52]), 1, 0.5, 'bass']); });
      secs2.push({ name: label.toLowerCase(), label, bars: 4, chords: per(chs, 2), events: ev, keyPc: k, minor: false });
    }
    return { title: `Pulcinella-style suite in ${C.NAMEF[k]}`, pieceName: PIECES.neo, keyPc: k, minor: false, beats: 4, sub: 4, tempo: 116, secs: secs2 };
  }

  C.register({
    cls: 'StravinskyScore', name: 'algostravinsky', salt: 0x1882, seed: 1882, sigKeys: ['piece', 'bite'],
    defaultsCtl: { piece: 'auto', tempo: 0, bite: 60 },
    build, cast: ens => ({ bsn: C.pick(ens, ['bassoon', 'clarinet']), cl: C.pick(ens, ['clarinet', 'oboe']), ob: C.pick(ens, ['oboe', 'clarinet']), fl: C.pick(ens, ['flute']), hn: C.pick(ens, ['horn', 'trombone']),
      tpt: C.pick(ens, ['trumpet', 'oboe']), brass: C.pick(ens, ['trombone', 'horn', 'tuba']), str: C.pick(ens, ['vcs', 'viola']), str2: C.pick(ens, ['vlns', 'viola']), vln: C.pick(ens, ['vlns', 'violin']),
      cb: C.pick(ens, ['cb', 'vcs']), timp: C.pick(ens, ['timp']), drum: C.pick(ens, ['orch', 'timp']), harp: C.pick(ens, ['charp', 'glock']), pizz: C.pick(ens, ['vpizz', 'cpizz']) }),
    instruments: ['bassoon', 'clarinet', 'oboe', 'flute', 'horn', 'trumpet', 'trombone', 'tuba', 'vlns', 'viola', 'vcs', 'cb', 'timp', 'orch', 'charp', 'vpizz', 'cpizz', 'glock', 'violin'],
    ens: ['bassoon', 'clarinet', 'oboe', 'flute', 'horn', 'trumpet', 'trombone', 'vlns', 'viola', 'vcs', 'cb', 'timp', 'orch', 'charp', 'vpizz'],
    vol: { bassoon: 0.9, clarinet: 0.75, oboe: 0.75, flute: 0.75, horn: 0.7, trumpet: 0.6, trombone: 0.6, tuba: 0.6, vlns: 0.6, viola: 0.55, vcs: 0.6, cb: 0.6, timp: 0.9, orch: 0.8, charp: 0.8, vpizz: 0.75, cpizz: 0.75, glock: 0.6, violin: 0.7 },
    lead: { parts: ['bassoon solo', 'oboe tune', 'horn tune', 'bassoon tune', 'trumpet tune'], inst: 'bassoon', note: 'the solo winds, the horn tune' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['rite', 'Rite'], ['magic', 'Magic'], ['neo', 'Neoclassical']],
        info: 'Rite: a high bassoon and teeming winds, a stamping chord in two keys with irregular accents, a dance in changing meters. Magic: an octatonic murmur, a broad horn tune, a stretched hymn. Neoclassical: baroque lines, dry and staccato, with wrong notes on purpose.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'bite', label: 'Bite', min: 0, max: 100, fmt: x => x + '%', info: 'How hard the accents hit, and how many wrong notes the neoclassical pieces let in.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Rites, magic and neoclassical suites' : PIECES[s.piece]}: ostinato, accents, colour.`,
    look: { paper: '#efe6d2', line: 'rgba(120,30,20,.18)', ink: '#2a0f08', ink2: 'rgba(42,15,8,.6)', accent: '#c0392b', inks: ['#c0392b', '#2c3e50', '#d68910', '#1e8449', '#6c3483'],
      roles: [[['bassoon solo', 'clarinet', 'oboe', 'flute', 'oboe tune', 'bassoon tune', 'trumpet tune', 'horn tune', 'violins'], 'Tunes'], [['horn', 'horn accents', 'brass stabs', 'brass hymn', 'string stabs', 'shimmer'], 'Accents, colour'], [['stamping strings', 'strings', 'pizzicato', 'wrong note'], 'Strings'], [['murmuring basses', 'bass', 'timpani', 'timpani roll', 'bass drum'], 'Bass, drums']], ranges: [[55, 96], [40, 96], [36, 84], [26, 60]], span: 6 },
  });
})();
