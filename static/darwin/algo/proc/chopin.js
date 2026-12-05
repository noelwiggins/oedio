/* AlgoChopin: the piano the way Frédéric Chopin wrote for it.
   · Nocturne: the left hand rolls wide arpeggios across two octaves under a singing right-hand line in the bel canto style,
     decorated more each time it returns (turns, appoggiaturas, a cascade of fast notes squeezed into one beat), the time
     breathing (rubato), an agitated middle section, a quiet coda over a held bass.
   · Waltz: oom-pah-pah in the left hand, a lilting tune with leaps and leaning appoggiaturas above.
   · Mazurka: the Polish dance in three, the accent thrown onto the second or third beat, a dotted lilt, the folk sharpened
     fourth, a drone of open fifths in the middle.
   · Prelude: one idea held from start to finish: a repeated note tolling under slow chords.
   Every tune is written by rule from the seed. */
(function () {
  'use strict';
  const C = window.Classic, { chord, phrase, melody, fold, near, pcs, dia } = C;
  const r = (R, a) => a[Math.floor(R() * a.length)];
  const PIECES = { nocturne: 'Nocturne', waltz: 'Waltz', mazurka: 'Mazurka', prelude: 'Prelude' };
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));
  const breathe = (len, sub, beats, amount, endSlow) => t => { const bar = sub * beats, x = (t % bar) / bar; let f = 1 + amount * Math.sin(Math.PI * 2 * x - 0.6) * 0.5; if (t > len - bar) f *= 1 - endSlow * (t - (len - bar)) / bar; return f; };

  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const rub = (ctl.rubato ?? 50) / 100, orn = (ctl.orn ?? 50) / 100, secs = [];
    const decorate = (ev, t, m, l, v, k, sc, level) => {
      ev.push([t, 'rh', m, l, v, 'melody']);
      if (l >= 3 && R() < level * 0.5) { const up = dia(m, 1, k, sc), dn = dia(m, -1, k, sc); [up, m, dn, m].forEach((x, i) => ev.push([t + l - 1 + i * 0.22, 'rh', x, 0.22, v * 0.75, 'ornament'])); }
      else if (l >= 2 && R() < level * 0.35) ev.push([t - 0.3, 'rh', dia(m, 1, k, sc), 0.3, v * 0.8, 'ornament']);
    };
    if (piece === 'nocturne') {
      const k = r(R, [3, 8, 1, 6, 11, 4]), mi = R() < 0.35, sc = mi ? C.HMIN : C.MAJ, sub = 3, beats = 4, A = phrase(R, mi, 8, 'half').concat(phrase(R, mi, 8, 'pac')).map(rn => chord(k, mi, rn));
      const mel = melody(R, per(A, 2), { sub, range: [65, 86], rhythms: [[6], [3, 3], [4, 1, 1], [9, 3], [12], [2, 1, 3]], leap: 0.1 });
      const lh = (ev, chs, vel) => chs.forEach((c, i) => { const t0 = i * 6, b = fold(near(c.bass, 38), [31, 46]), tones = pcs(c); const pat = [b, b + 7, fold(near(tones[1], b + 16), [b + 12, b + 19]), b + 12, fold(near(tones[2], b + 19), [b + 14, b + 24]), fold(near(tones[1], b + 16), [b + 12, b + 19])]; pat.forEach((m, j) => ev.push([t0 + j, 'lh', m, j === 0 ? 6 : 2.5, vel - 0.06 * (j > 0), 'left-hand arpeggios'])); });
      for (const [label, level, chs, extra] of [['A', 0.15, A], ['A, ornamented', 0.6, A], ['Middle section', 0, null], ['A, with a cascade', 1, A], ['Coda', 0, null]]) {
        const ev = []; let cs = chs, len;
        if (label === 'Middle section') {
          const kk = mi ? (k + 3) % 12 : (k + 9) % 12, mm = !mi; cs = phrase(R, mm, 8, 'half').concat(phrase(R, mm, 8, 'half')).map(rn => chord(kk, mm, rn));
          cs.forEach((c, i) => { const v = C.satb(c, null); for (let j = 0; j < 4; j++) [v[1] + 12, v[2] + 12, v[3] + 12].forEach(m => ev.push([i * 6 + j * 1.5, 'rh', fold(m, [60, 88]), 1.2, 0.5 + 0.3 * (i / cs.length), 'agitated chords'])); for (let j = 0; j < 6; j++) ev.push([i * 6 + j, 'lh', j % 2 ? fold(near(c.bass, 38), [31, 46]) + 12 : fold(near(c.bass, 38), [31, 46]), 1, 0.55, 'left-hand arpeggios']); });
          len = cs.length * 6; secs.push({ name: 'middle', label, chords: per(cs, 2), len, events: ev, keyPc: kk, minor: mm, tempoAt: t => 1.08 + 0.1 * Math.sin(t / 12) * rub });
          continue;
        }
        if (label === 'Coda') { cs = ['IV', 'iv', 'I', 'I'].map(rn => chord(k, mi, mi ? rn.toLowerCase() : rn)); const b = fold(near(k, 38), [31, 46]);
          cs.forEach((c, i) => { pcs(c).forEach((p, j) => ev.push([i * 6 + j * 0.25, 'rh', fold(near(p, 72), [62, 84]), 5.5, 0.4, 'chords'])); ev.push([i * 6, 'lh', b, 6, 0.42, 'held bass']); });
          len = 24; secs.push({ name: 'coda', label, chords: per(cs, 2), len, events: ev, keyPc: k, minor: mi, tempoAt: t => 0.8 - t / 80 }); continue; }
        lh(ev, cs, 0.42);
        mel.forEach(([t, m, l, v]) => decorate(ev, t, m, l, v + 0.08, k, sc, level * orn));
        if (label.includes('cascade')) { const t = 6 * 9; let m = fold(near(k, 86), [80, 90]); for (let i = 0; i < 16; i++) { ev.push([t + i * 0.37, 'rh', m, 0.4, 0.55 - i * 0.01, 'cascade']); m = dia(m, -1, k, sc); } }
        len = cs.length * 6; secs.push({ name: label.toLowerCase().replace(/\W+/g, '-'), label, chords: per(cs, 2), len, events: ev, keyPc: k, minor: mi, tempoAt: breathe(len, sub, beats, 0.22 * rub, 0.35) });
      }
      return { title: `Nocturne in ${C.NAMEF[k]} ${mi ? 'minor' : 'major'}`, pieceName: PIECES.nocturne, keyPc: k, minor: mi, beats, sub, tempo: 52, secs: secs.map(s => Object.assign(s, { bars: Math.ceil(s.len / 12) })) };
    }
    if (piece === 'waltz' || piece === 'mazurka') {
      const maz = piece === 'mazurka', k = r(R, maz ? [9, 4, 1, 6, 11, 0] : [3, 8, 6, 1, 10, 4]), mi = maz ? R() < 0.7 : R() < 0.4, sub = 2, beats = 3;
      const sect = (kk, mm, label, drone, level) => {
        const ch = phrase(R, mm, 8, 'half').concat(phrase(R, mm, 8, 'pac')).map(rn => chord(kk, mm, rn)), ev = [], sc = mm ? C.HMIN : C.MAJ;
        const rh = maz ? [[3, 1, 2], [3, 1, 1, 1], [2, 2, 2], [4, 2], [3, 1, 2]] : [[6], [2, 2, 2], [4, 2], [2, 4], [1, 1, 4]];
        const mel = melody(R, per(ch, beats), { sub, range: [67, 88], rhythms: rh, leap: maz ? 0.08 : 0.22 });
        for (const [t, m0, l, v] of mel) { let m = m0; if (maz && !mm && ((m - kk + 120) % 12) === 5 && R() < 0.6) m += 1;           // the Lydian sharpened fourth
          const acc = maz ? (t % 6 === (R() < 0.5 ? 2 : 4) ? 0.15 : 0) : (t % 6 === 0 ? 0.1 : 0); decorate(ev, t, m, l, v + acc, kk, sc, level * orn); if (!maz && l >= 2 && R() < 0.25) ev.push([t - 0.25, 'rh', dia(m, 1, kk, sc), 0.25, v * 0.8, 'appoggiatura']); }
        ch.forEach((c, i) => { const t0 = i * 6, b = fold(near(c.bass, 40), [33, 50]), tones = pcs(c);
          if (drone) { ev.push([t0, 'lh', fold(near(kk, 38), [31, 45]), 6, 0.48, 'drone fifths'], [t0, 'lh', fold(near(kk + 7, 45), [38, 52]), 6, 0.42, 'drone fifths']); return; }
          ev.push([t0, 'lh', b, 1.8, 0.52, maz ? 'mazurka bass' : 'oom']);
          for (const j of [2, 4]) tones.slice(0, 3).forEach(p => ev.push([t0 + j, 'lh', fold(near(p, 57), [50, 66]), 1.6, maz && j === 4 ? 0.5 : 0.36, maz ? 'mazurka bass' : 'pah-pah'])); });
        return { name: label.toLowerCase().replace(/\W+/g, '-'), label, chords: per(ch, beats), bars: ch.length, events: ev, keyPc: kk, minor: mm, tempoAt: breathe(ch.length * 6, sub, beats, (maz ? 0.25 : 0.15) * rub, 0.3) };
      };
      const B = maz ? [k, mi, 'Trio, over a drone', true] : [(k + 5) % 12, false, 'B', false];
      const A1 = sect(k, mi, 'A', false, 0.2); secs.push(A1, sect(B[0], B[1], B[2], B[3], 0.3), Object.assign(sect(k, mi, 'A again', false, 0.7), {}));
      const cod = ['V7', mi ? 'i' : 'I', 'V7', mi ? 'i' : 'I', mi ? 'i' : 'I'].map(rn => chord(k, mi, rn)), ev = [];
      cod.forEach((c, i) => { pcs(c).forEach(p => ev.push([i * 6, 'rh', fold(near(p, 74), [64, 86]), i === 4 ? 6 : 1.5, 0.6, 'chords'])); ev.push([i * 6, 'lh', fold(near(c.bass, 40), [33, 50]), 2, 0.55, 'oom']); });
      secs.push({ name: 'coda', label: 'Coda', chords: per(cod, 3), bars: 5, events: ev, keyPc: k, minor: mi, tempoAt: t => t > 18 ? 0.65 : 1 });
      return { title: `${maz ? 'Mazurka' : 'Waltz'} in ${C.NAMEF[k]} ${mi ? 'minor' : 'major'}`, pieceName: PIECES[piece], keyPc: k, minor: mi, beats, sub, tempo: maz ? 132 : 168, secs };
    }
    // prelude: a tolling repeated note under slow chords
    const k = r(R, [8, 1, 3, 6, 11]), mi = false, toll = (k + 7) % 12;
    for (const [label, kk, mm] of [['Calm', k, false], ['Darker', (k + 8) % 12, true], ['Calm again', k, false]]) {
      const ch = phrase(R, mm, 8, label === 'Darker' ? 'half' : 'pac').map(rn => chord(kk, mm, rn)), ev = []; let prev = null;
      const mel = label === 'Darker' ? [] : melody(R, per(ch, 2), { sub: 2, range: [67, 82], rhythms: [[4], [3, 1], [2, 2], [6, 2]] });
      ch.forEach((c, i) => { const v = (prev = C.satb(c, prev)); for (let j = 0; j < 8; j++) ev.push([i * 8 + j, label === 'Darker' ? 'lh' : 'rh', fold(near(toll, label === 'Darker' ? 44 : 63), label === 'Darker' ? [36, 52] : [56, 68]), 1, 0.32 + 0.06 * (j % 2 === 0), 'tolling note']);
        if (label === 'Darker') [v[1], v[2], v[3]].forEach(m => ev.push([i * 8, 'rh', m + 12, 7.5, 0.45 + 0.25 * Math.sin(Math.PI * i / ch.length), 'chorale']));
        ev.push([i * 8, 'lh', fold(v[0] - 12, [29, 48]), 7.5, 0.4, 'bass']); });
      mel.forEach(([t, m, l, v]) => ev.push([t, 'rh', m, l, v, 'melody']));
      secs.push({ name: label.toLowerCase().replace(/\W+/g, '-'), label, chords: per(ch, 2), bars: ch.length / 2, events: ev, keyPc: kk, minor: mm, tempoAt: breathe(ch.length * 8, 2, 4, 0.12 * rub, 0.4) });
    }
    return { title: `Prelude in ${C.NAMEF[k]} major`, pieceName: PIECES.prelude, keyPc: k, minor: false, beats: 4, sub: 2, tempo: 60, secs };
  }

  C.register({
    cls: 'ChopinScore', name: 'algochopin', salt: 0x1810, seed: 1810, sigKeys: ['piece', 'orn'],
    defaultsCtl: { piece: 'auto', tempo: 0, rubato: 55, orn: 55 },
    build, cast: ens => ({ rh: C.pick(ens, ['piano', 'upiano', 'hpsi']), lh: C.pick(ens, ['piano', 'upiano', 'hpsi']) }),
    instruments: ['piano', 'upiano'], ens: ['piano'], vol: { piano: 1, upiano: 0.9 },
    lead: { parts: ['melody', 'ornament', 'cascade'], inst: 'piano', note: 'the right hand\'s song' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['nocturne', 'Nocturne'], ['waltz', 'Waltz'], ['mazurka', 'Mazurka'], ['prelude', 'Prelude']],
        info: 'Nocturne: a night song over rolling left-hand arpeggios. Waltz: oom-pah-pah and a lilting tune. Mazurka: the Polish dance with its displaced accent and sharpened fourth. Prelude: a single tolling note through slow chords.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 200, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'rubato', label: 'Rubato', min: 0, max: 100, fmt: x => x + '%', info: 'How much the time breathes: pressing forward into a phrase, holding back at its end. Chopin taught that the left hand keeps time while the right hand sings freely over it.' },
      { type: 'range', key: 'orn', label: 'Ornaments', min: 0, max: 100, fmt: x => x + '%', info: 'Turns, leaning appoggiaturas and fast cascades, borrowed from the bel canto singers Chopin loved; more of them each time a theme returns.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Nocturnes, waltzes, mazurkas and preludes' : PIECES[s.piece] + 's'} for piano.`,
    look: { paper: '#0f1424', line: 'rgba(200,210,255,.14)', ink: '#eef0ff', ink2: 'rgba(220,225,255,.6)', accent: '#c9a96e', inks: ['#e8cf8a', '#9fb4ff', '#c9a96e'],
      roles: [[['melody', 'ornament', 'cascade', 'appoggiatura', 'agitated chords', 'chords', 'chorale'], 'Right hand'], [['tolling note'], 'The tolling note'], [['left-hand arpeggios', 'oom', 'pah-pah', 'mazurka bass', 'drone fifths', 'held bass', 'bass'], 'Left hand']], ranges: [[55, 92], [36, 70], [28, 66]], span: 7 },
  });
})();
