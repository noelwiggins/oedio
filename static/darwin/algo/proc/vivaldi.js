/* AlgoVivaldi: the concerto the way Antonio Vivaldi wrote it, for a soloist, strings and harpsichord continuo.
   · Allegro in ritornello form: the full band states a ritornello (hammered repeated notes, a rising arpeggio, a running
     scale, the bass drumming eighths), the soloist answers with virtuoso figuration over a sequence that moves to a new
     key, the ritornello returns there in fragments, and so on round the related keys until the full ritornello closes it.
   · Largo: a singing, ornamented solo line over pizzicato strings and a held bass.
   · Storm: tremolo strings, the soloist racing scales and broken chords up and down, in the minor.
   Everything is written by rule from the seed; no theme is taken from his concertos. */
(function () {
  'use strict';
  const C = window.Classic, { chord, phrase, melody, fold, near, pcs, dia } = C;
  const r = (R, a) => a[Math.floor(R() * a.length)];
  const PIECES = { allegro: 'Allegro (ritornello)', largo: 'Largo', storm: 'Storm' };
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));

  function ritornello(R, k, mi, bars, full, drama) {
    const rns = phrase(R, mi, bars * 2, 'pac'), ch = rns.map(rn => chord(k, mi, rn)), ev = [], scl = mi ? C.HMIN : C.MAJ;
    const figs = full ? ['hammer', 'arp', 'scale', 'hammer', 'arp', 'scale', 'cad', 'cad'] : ['arp', 'scale', 'hammer', 'cad'];
    for (let h = 0; h < bars * 2; h++) {
      const c = ch[h], t0 = h * 8, f = figs[h % figs.length], root = near(c.root, 69), tones = pcs(c);
      if (f === 'hammer') for (let i = 0; i < 4; i++) { const m = fold(near(tones[i % 2 ? 2 : 0], 72), [62, 84]); ev.push([t0 + i * 2, 'vln1', m, 1.6, 0.72 + 0.1 * (i === 0) * drama, 'ritornello']); ev.push([t0 + i * 2, 'vln2', m - (i % 2 ? 4 : 3), 1.6, 0.6, 'second violins']); }
      else if (f === 'arp') { const a = [0, 1, 2, 3, 4, 5, 6, 7].map(i => fold(near(tones[i % 3], 64), [55, 76]) + 12 * Math.floor(i / 3)); a.forEach((m, i) => ev.push([t0 + i, 'vln1', fold(m, [60, 88]), 1, 0.66, 'ritornello'])); ev.push([t0, 'vln2', fold(near(tones[1], 67), [57, 76]), 7.5, 0.55, 'second violins']); }
      else if (f === 'scale') { let m = fold(near(tones[0], 81), [74, 88]); for (let i = 0; i < 8; i++) { ev.push([t0 + i, 'vln1', m, 1, 0.66, 'ritornello']); ev.push([t0 + i, 'vln2', dia(m, -2, k, scl), 1, 0.52, 'second violins']); m = dia(m, -1, k, scl); } }
      else { ev.push([t0, 'vln1', fold(near(tones[h % 2 ? 0 : 2], 74), [64, 84]), 7.5, 0.75, 'ritornello']); ev.push([t0, 'vln2', fold(near(tones[1], 67), [57, 76]), 7.5, 0.6, 'second violins']); }
      for (let i = 0; i < 4; i++) ev.push([t0 + i * 2, 'bass', fold(near(c.bass, 43), [31, 55]), 1.6, 0.66 + 0.1 * (i === 0), 'bass']);
      ev.push([t0, 'vla', fold(near(tones[1], 60), [50, 67]), 3.6, 0.5, 'violas'], [t0 + 4, 'vla', fold(near(tones[2], 60), [50, 67]), 3.6, 0.5, 'violas']);
      for (let i = 0; i < 2; i++) pcs(c).forEach((p, j) => ev.push([t0 + i * 4, 'cont', fold(near(p, 62), [55, 72]), 3, 0.4, 'continuo']));
    }
    return { chords: per(ch, 2), events: ev };
  }
  function episode(R, k, mi, toKey, toMinor, bars, opt) {
    // a sequence of falling fifths that lands in the new key, under solo figuration
    const seq = C.fifths(mi, bars * 2 - 2).map(rn => chord(k, mi, rn)).concat([chord(toKey, toMinor, 'V7'), chord(toKey, toMinor, toMinor ? 'i' : 'I')]);
    const ev = [], pats = [[0, 2, 1, 2, 0, 2, 1, 2], [0, 1, 2, 3, 2, 1, 0, 1], [3, 2, 1, 0, 1, 2, 3, 2], [0, 2, 4, 2, 0, 2, 4, 2], [0, 3, 1, 3, 2, 3, 1, 3]];
    const pat = r(R, pats), pedalOpen = R() < 0.5;
    seq.forEach((c, h) => {
      const t0 = h * 8, tones = pcs(c), base = fold(near(c.root, opt.soloCentre - h), [opt.soloRange[0], opt.soloRange[1] - 10]);
      const notes = [base, fold(near(tones[1], base + 4), [base, base + 9]), fold(near(tones[2], base + 7), [base + 3, base + 12]), base + 12, fold(near(tones[1], base + 16), [base + 12, base + 21])];
      pat.forEach((k2, i) => ev.push([t0 + i, 'solo', pedalOpen && i % 2 ? notes[0] : notes[k2 % notes.length], 1, 0.68 + 0.08 * (i === 0), 'solo']));
      ev.push([t0, 'bass', fold(near(c.bass, 43), [31, 55]), 3.6, 0.55, 'bass'], [t0 + 4, 'bass', fold(near(c.bass, 43), [31, 55]), 3.6, 0.5, 'bass']);
      tones.forEach(p => ev.push([t0, 'cont', fold(near(p, 62), [55, 72]), 7, 0.38, 'continuo']));
      if (opt.pizz) tones.slice(0, 2).forEach((p, j) => ev.push([t0 + 2 + 4 * j, 'vln2', fold(near(p, 67), [57, 76]), 1, 0.35, 'second violins']));
    });
    return { chords: per(seq, 2), events: ev };
  }

  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, ['allegro', 'allegro', 'largo', 'storm']);
    const SOLO = { violin: [[62, 96], 76], flute: [[62, 94], 76], oboe: [[60, 88], 72], bassoon: [[36, 70], 52], cello: [[40, 74], 55] }[ctl.solo] || [[62, 96], 76];
    const opt = { soloRange: SOLO[0], soloCentre: SOLO[1], pizz: true }, drama = (ctl.drama ?? 50) / 50;
    if (piece === 'storm') {
      const k = r(R, [7, 2, 9, 4]), mi = true, secs = [];
      for (const [label, bars, kk, m2] of [['Thunder', 4, k, true], ['Lightning', 4, k, true], ['Rain', 4, (k + 3) % 12, false], ['Lightning', 4, (k + 7) % 12, true], ['Thunder', 4, k, true]]) {
        const rns = label === 'Rain' ? phrase(R, m2, bars * 2, 'half') : ['i', 'i', 'iv', 'iv', 'V', 'V', 'i', 'V7', 'i'].slice(0, bars * 2), ch = rns.map(rn => chord(kk, m2, rn)), ev = [];
        ch.forEach((c, h) => { const t0 = h * 8, tones = pcs(c);
          for (let i = 0; i < 8; i++) { ev.push([t0 + i, 'vln1', fold(near(tones[0], 69), [60, 84]), 1, 0.55 + 0.25 * (i % 4 === 0) * drama, 'tremolo strings']); ev.push([t0 + i, 'vln2', fold(near(tones[1], 64), [57, 76]), 1, 0.45, 'second violins']); ev.push([t0 + i, 'bass', fold(near(c.bass, 40), [31, 52]), 1, 0.6, 'bass']); }
          if (label === 'Lightning') { const up = h % 2 === 0; let m = up ? fold(near(tones[0], SOLO[0][0] + 4), SOLO[0]) : fold(near(tones[0], SOLO[0][1] - 6), SOLO[0]); for (let i = 0; i < 8; i++) { ev.push([t0 + i, 'solo', m, 1, 0.75, 'solo']); m = dia(m, up ? 1 : -1, kk, C.HMIN); } }
          else if (label === 'Rain') ev.push(...melody(R, [c, c], { range: SOLO[0], rhythms: [[2, 2], [1, 1, 2], [4]], end: false }).map(([t, m, l, v]) => [t0 + t, 'solo', m, l, v, 'solo']));
          else if (h % 2 === 1) for (let i = 0; i < 4; i++) ev.push([t0 + i * 2, 'solo', fold(near(tones[i % 3], SOLO[1]), SOLO[0]) + (i === 3 ? 12 : 0), 1, 0.8, 'solo']);
          tones.forEach(p => ev.push([t0, 'cont', fold(near(p, 62), [55, 72]), 7, 0.4, 'continuo']));
        });
        secs.push({ name: label.toLowerCase(), label, bars, chords: per(ch, 2), events: ev, keyPc: kk, minor: m2 });
      }
      return { title: `Concerto in ${C.NAMEF[k]} minor, "Storm"`, pieceName: PIECES.storm, keyPc: k, minor: true, beats: 4, sub: 4, tempo: 132, secs };
    }
    if (piece === 'largo') {
      const k = r(R, [9, 4, 2, 7, 0]), mi = R() < 0.6, secs = [];
      for (const [label, cad] of [['Introduction', 'half'], ['Cantilena', 'pac'], ['Cantilena', 'deceptive'], ['Cantilena', 'pac'], ['Close', 'pac']]) {
        const bars = label === 'Introduction' || label === 'Close' ? 2 : 4, rns = phrase(R, mi, bars * 2, cad), ch = rns.map(rn => chord(k, mi, rn)), ev = [];
        ch.forEach((c, h) => { const t0 = h * 8, tones = pcs(c);
          for (let i = 0; i < 4; i++) tones.slice(0, 2).forEach(p => ev.push([t0 + i * 2, 'pizz', fold(near(p, 66), [57, 79]), 1, 0.42 + 0.08 * (i === 0), 'pizzicato strings']));
          ev.push([t0, 'bass', fold(near(c.bass, 45), [33, 57]), 7.5, 0.5, 'bass'], [t0, 'vla', fold(near(tones[2] ?? tones[0], 60), [50, 67]), 7.5, 0.4, 'violas']);
          tones.forEach(p => ev.push([t0, 'cont', fold(near(p, 62), [55, 72]), 7, 0.32, 'continuo'])); });
        if (label === 'Cantilena') { const mel = melody(R, per(ch, 2), { sub: 4, range: SOLO[0], rhythms: [[6, 2], [8], [4, 2, 2], [12, 4], [2, 2, 4], [3, 1, 4]], start: SOLO[1] });
          for (const [t, m, l, v] of mel) { ev.push([t, 'solo', m, l, v + 0.06, 'solo']); if (l >= 3 && R() < 0.35) ev.push([t + l - 1, 'solo', m + r(R, [1, 2]), 0.5, v * 0.8, 'solo'], [t + l - 0.5, 'solo', m, 0.5, v * 0.8, 'solo']); } }
        secs.push({ name: label.toLowerCase(), label, bars, chords: per(ch, 2), events: ev, keyPc: k, minor: mi, tempoAt: label === 'Close' ? (t => t > 10 ? 0.7 : 1) : null });
      }
      return { title: `Largo in ${C.NAMEF[k]} ${mi ? 'minor' : 'major'}`, pieceName: PIECES.largo, keyPc: k, minor: mi, beats: 4, sub: 4, tempo: 50, secs };
    }
    // allegro: ritornello form round the related keys
    const k = r(R, [0, 2, 7, 4, 9, 5]), mi = R() < 0.35, rel = mi ? [(k + 3) % 12, false] : [(k + 9) % 12, true], dom = [(k + 7) % 12, mi];
    const plan = [['Ritornello', 'R', k, mi, 4, true], ['Solo', 'S', k, mi, 4, dom], ['Ritornello', 'R', ...dom, 2, false], ['Solo', 'S', ...dom, 4, rel], ['Ritornello', 'R', ...rel, 2, false], ['Solo', 'S', ...rel, 4, [k, mi]], ['Ritornello', 'R', k, mi, 4, true]];
    const secs = plan.map(([label, kind, kk, m2, bars, x]) => {
      const res = kind === 'R' ? ritornello(R, kk, m2, bars, x, drama) : episode(R, kk, m2, x[0], x[1], bars, opt);
      return { name: label.toLowerCase(), label: kind === 'R' ? `Ritornello (${C.NAMEF[kk]}${m2 ? ' minor' : ''})` : 'Solo', bars, chords: res.chords, events: res.events, keyPc: kk, minor: m2, tempoAt: label === 'Ritornello' && x === true && bars === 4 ? (t => t > 28 ? 0.85 : 1) : null };
    });
    return { title: `Concerto in ${C.NAMEF[k]} ${mi ? 'minor' : 'major'}, Allegro`, pieceName: PIECES.allegro, keyPc: k, minor: mi, beats: 4, sub: 4, tempo: 112, secs };
  }

  C.register({
    cls: 'VivaldiScore', name: 'algovivaldi', salt: 0x1678, seed: 1678, sigKeys: ['piece', 'solo'],
    defaultsCtl: { piece: 'auto', solo: 'violin', tempo: 0, drama: 50 },
    build, cast: (ens, ctl) => ({ solo: C.pick(ens, [{ violin: 'violin', flute: 'flute', oboe: 'oboe', bassoon: 'bassoon', cello: 'cello' }[ctl.solo] || 'violin', 'violin', 'flute']),
      vln1: C.pick(ens, ['vlns', 'violin']), vln2: C.pick(ens, ['vlns', 'violin']), vla: C.pick(ens, ['viola', 'vcs']), bass: C.pick(ens, ['vcs', 'cello', 'cb']), cont: C.pick(ens, ['hpsi', 'piano']), pizz: C.pick(ens, ['vpizz', 'vlns']) }),
    instruments: ['violin', 'flute', 'oboe', 'bassoon', 'cello', 'vlns', 'viola', 'vcs', 'cb', 'vpizz', 'hpsi'],
    ens: ['violin', 'vlns', 'viola', 'vcs', 'cb', 'vpizz', 'hpsi', 'flute', 'oboe', 'bassoon', 'cello'],
    vol: { violin: 2.2, flute: 0.9, oboe: 0.85, bassoon: 0.85, cello: 0.9, vlns: 0.6, viola: 0.5, vcs: 0.6, cb: 0.5, vpizz: 0.7, hpsi: 0.55 },
    lead: { parts: ['solo'], inst: 'violin', note: 'the soloist' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Movement', options: [['auto', 'Any'], ['allegro', 'Allegro'], ['largo', 'Largo'], ['storm', 'Storm']],
        info: 'Allegro: ritornello form, the full band and the soloist taking turns round the related keys. Largo: a singing ornamented solo over pizzicato strings. Storm: tremolo strings and racing scales in the minor.' },
      { type: 'seg', key: 'solo', label: 'Soloist', options: [['violin', 'Violin'], ['flute', 'Flute'], ['oboe', 'Oboe'], ['bassoon', 'Bassoon'], ['cello', 'Cello']],
        info: 'Vivaldi wrote hundreds of concertos: most for violin, dozens for bassoon, others for flute, oboe and cello. The solo part is rewritten for the range of each.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each movement\'s own.' },
      { type: 'range', key: 'drama', label: 'Attack', min: 0, max: 100, fmt: x => x + '%', info: 'How hard the downbeats of the ritornello and the storm are struck.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Allegros, largos and storms' : PIECES[s.piece]} for ${s.solo}, strings and harpsichord.`,
    look: { paper: '#efe3c8', line: 'rgba(90,50,20,.2)', ink: '#3a1f0e', ink2: 'rgba(58,31,14,.65)', accent: '#b5651d', inks: ['#b5651d', '#7a2e1a', '#5a6b2f', '#3d4d7a', '#6a4a2a'],
      roles: [[['solo'], 'Solo'], [['ritornello', 'tremolo strings'], 'Violins I'], [['second violins', 'pizzicato strings'], 'Violins II'], [['violas'], 'Violas'], [['bass', 'continuo'], 'Bass, continuo']], ranges: [[36, 96], [55, 90], [55, 80], [48, 70], [28, 72]], span: 7 },
  });
})();
