/* AlgoBach: counterpoint the way Johann Sebastian Bach wrote it, on harpsichord, organ or a small baroque band.
   · Invention: a short subject in one hand, answered by the other an octave lower; episodes that spin a fragment of the
     subject down a sequence of fifths; the subject again in the dominant and the relative minor; home for the cadence.
   · Fugue: three voices enter one by one with the subject (tonic, then the answer a fifth higher, then the bass), a
     countersubject against each entry, episodes between, middle entries in related keys, a pedal point before the end.
   · Chorale: a hymn tune in four parts, each voice moving as little as it can, passing notes in the inner voices, a
     pause (fermata) at the end of every line.
   · Prelude: one broken-chord figure, the same shape every bar, carried through a long chain of harmonies.
   Subjects, tunes and harmonies are all written by rule from the seed. */
(function () {
  'use strict';
  const C = window.Classic, { chord, satb, phrase, melody, fold, near, pcs, dia } = C;
  const r = (R, a) => a[Math.floor(R() * a.length)];
  const per = (list, beats) => list.flatMap(c => new Array(beats).fill(c));
  const KEYS = [[0, false], [2, false], [7, false], [5, false], [9, true], [2, true], [4, true], [0, true]];
  const PIECES = { invention: 'Invention', fugue: 'Fugue', chorale: 'Chorale', prelude: 'Prelude' };

  // a subject: two beats of sixteenths (a run, a turn, a leap) and a beat or two of longer notes; scale steps from the tonic
  function subject(R) {
    const shapes = [[0, 1, 2, 3, 4, 2, 5, 4], [0, -1, 0, 2, 4, 3, 2, 1], [4, 3, 2, 1, 0, 1, 2, 4], [0, 2, 1, 3, 2, 4, 3, 5], [0, 4, 3, 2, 1, 2, 0, -1], [2, 1, 0, 4, 7, 6, 5, 4]];
    const head = r(R, shapes).map((d, i) => [i, d, 1]);
    const tail = R() < 0.5 ? [[8, r(R, [5, 4, 7]), 2], [10, r(R, [4, 3, 2]), 2], [12, r(R, [2, 0, 1]), 4]] : [[8, r(R, [7, 5]), 4], [12, r(R, [6, 4]), 2], [14, r(R, [5, 3]), 2]];
    return head.concat(tail);                                // [step, scale degree, length]
  }
  const sing = (sub, keyPc, scale, base) => sub.map(([t, d, l]) => [t, dia(base, d, keyPc, scale), l]);

  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const [keyPc, minor] = r(R, KEYS), sc = minor ? C.HMIN : C.MAJ, secs = [];
    const orn = (ctl.orn ?? 50) / 100;
    const VL = { v1: 'upper voice', v2: 'middle voice', v3: 'middle voice', bass: 'lower voice' }, poly = piece === 'invention' || piece === 'fugue';
    const ev = (arr, t0, role, notes, vel, part0, tr) => { const part = poly ? VL[role] : part0; for (const [t, m, l, v] of notes) { arr.push([t0 + t, role, m + (tr || 0), l, v ?? vel, part]); if (orn > 0.3 && l >= 4 && R() < orn * 0.25) arr.push([t0 + t + 0.0, role, m + 2, 0.5, (v ?? vel) * 0.8, part], [t0 + t + 0.5, role, m, 0.5, (v ?? vel) * 0.8, part]); } };
    if (piece === 'invention' || piece === 'fugue') {
      const sub = subject(R), voices = piece === 'fugue' ? ['v1', 'v2', 'bass'] : ['v1', 'bass'];
      const base = { v1: 72, v2: 65, bass: 50 }, P = 16;          // a bar of sixteenths
      const plan = piece === 'fugue'
        ? [['Exposition', [['v1', 0, 0], ['v2', 7, 1], ['bass', 0, 2]], keyPc, minor], ['Episode', 'seq', keyPc, minor], ['Middle entry', [['v2', 0, 0], ['v1', 0, 1]], minor ? (keyPc + 3) % 12 : (keyPc + 9) % 12, !minor],
          ['Episode', 'seq', keyPc, minor], ['Middle entry', [['bass', 0, 0], ['v1', 7, 1]], (keyPc + 5) % 12, minor], ['Stretto', [['v1', 0, 0], ['v2', 0, 0.5], ['bass', 0, 1]], keyPc, minor], ['Pedal and cadence', 'cad', keyPc, minor]]
        : [['Exposition', [['v1', 0, 0], ['bass', 0, 1]], keyPc, minor], ['Episode', 'seq', keyPc, minor], ['In the dominant', [['v1', 0, 0], ['bass', 0, 1]], (keyPc + 7) % 12, minor],
          ['Episode', 'seq', (keyPc + 7) % 12, minor], [minor ? 'In the relative major' : 'In the relative minor', [['bass', 0, 0], ['v1', 0, 1]], minor ? (keyPc + 3) % 12 : (keyPc + 9) % 12, !minor], ['Return', [['v1', 0, 0], ['bass', 0, 1]], keyPc, minor], ['Cadence', 'cad', keyPc, minor]];
      for (const [label, what, k, mi] of plan) {
        const events = [], scl = mi ? C.HMIN : C.MAJ;
        let bars, chords;
        if (what === 'seq') {
          bars = 4; const ch = C.fifths(mi, 8).map(rn => chord(k, mi, rn)); chords = per(ch, 2);
          const frag = sub.slice(0, 4);
          for (let h = 0; h < 8; h++) { const c = ch[h], top = near(c.root, base.v1 - 2 * h * 0), lo = near(c.root, base.bass);
            ev(events, h * 8, 'v1', frag.map(([t, d, l]) => [t, dia(fold(near(c.root, 74 - h), [62, 84]), d, k, scl), l]), 0.62, 'subject');
            ev(events, h * 8 + 4, 'v1', [[0, fold(near((c.root + c.tones[2]) % 12, 72 - h), [60, 84]), 4]], 0.55, 'countersubject');
            ev(events, h * 8, 'bass', [[0, fold(lo, [36, 57]), 4], [4, fold(lo + c.tones[2], [36, 60]), 4]], 0.6, 'bass');
            if (voices.includes('v2')) ev(events, h * 8 + 2, 'v2', [[0, fold(near((c.root + c.tones[1]) % 12, 64), [55, 72]), 2], [2, fold(near((c.root + c.tones[1]) % 12, 64) - 1, [55, 72]), 2], [4, fold(near(c.root, 64), [55, 72]), 2]], 0.5, 'countersubject');
          }
        } else if (what === 'cad') {
          bars = 3; const rns = minor ? ['iv6', 'V7', 'i', 'i'] : ['IV', 'ii6', 'V7', 'I']; const ch = rns.map(rn => chord(k, mi, rn));
          chords = per([ch[0], ch[1], ch[2], ch[2], ch[3], ch[3]], 2);
          const pedal = near((k + 7) % 12, 43); ev(events, 0, 'bass', [[0, pedal, 16, 0.6], [16, near(k, 43), 16, 0.7]], 0.6, 'pedal point');
          let prev = null; ch.forEach((c, i) => { const v = satb(c, prev); prev = v; const t0 = [0, 8, 16, 24][i]; ev(events, t0, 'v1', [[0, v[3] + 12, i === 3 ? 16 : 8, 0.7]], 0.7, 'subject'); if (voices.includes('v2')) ev(events, t0, 'v2', [[0, v[2], i === 3 ? 16 : 8]], 0.55, 'inner'); });
          ev(events, 0, 'v1', melody(R, per(ch.slice(0, 2), 4), { range: [67, 86], rhythms: [[1, 1, 1, 1], [2, 1, 1]], end: false }).map(([t, m, l, v]) => [t, m, l, v]), 0.6, 'subject');
        } else {
          bars = 2 + Math.max(...what.map(w => w[2])); bars = Math.ceil(bars);
          const rns = phrase(R, mi, bars * 2, 'pac'); const ch = rns.map(rn => chord(k, mi, rn)); chords = per(ch, 2);
          for (const [vo, tr, at] of what) {
            const t0 = Math.round(at * P), m0 = near(k, base[vo]) + (tr === 7 ? 7 : 0), kk = (k + tr) % 12;
            ev(events, t0, vo, sing(sub, kk, scl, m0), vo === 'bass' ? 0.66 : 0.64, 'subject');
            // the countersubject: the voice that just stated the subject goes on against the next entry
            const cs = melody(R, chords.slice(Math.floor((t0 + 16) / 4), Math.floor((t0 + 32) / 4)), { range: vo === 'bass' ? [38, 57] : vo === 'v2' ? [55, 72] : [65, 86], rhythms: [[2, 2], [1, 1, 2], [2, 1, 1], [4]], end: false });
            ev(events, t0 + 16, vo, cs, 0.52, 'countersubject');
          }
          // a free bass under the first bar when the bass has not come in yet
          if (!what.some(w => w[0] === 'bass' && w[2] === 0)) for (let b = 0; b < bars * 2; b++) if (!events.some(e => e[1] === 'bass' && e[0] >= b * 8 && e[0] < b * 8 + 8) && b * 8 >= 16) ev(events, b * 8, 'bass', [[0, fold(near(chords[b * 2].bass, 45), [36, 57]), 4], [4, fold(near(chords[b * 2].root + 7, 45), [36, 57]), 4]], 0.55, 'bass');
        }
        secs.push({ name: label.toLowerCase().replace(/\W+/g, '-'), label, bars, chords, events, keyPc: k, minor: mi, tempoAt: what === 'cad' ? (t => t > 32 ? 0.75 : t > 24 ? 0.88 : 1) : null });
      }
      return { title: `${piece === 'fugue' ? 'Fugue' : 'Invention'} in ${C.NAMEF[keyPc]} ${minor ? 'minor' : 'major'}`, pieceName: PIECES[piece], keyPc, minor, beats: 4, sub: 4, tempo: piece === 'fugue' ? 72 : 84, secs };
    }
    if (piece === 'chorale') {
      const lines = 4 + Math.floor(R() * 2), cads = ['half', 'pac', 'deceptive', 'pac', 'half', 'pac'];
      let prev = null, sop = 67;
      for (let L = 0; L < lines; L++) {
        const k = L === 2 ? (minor ? (keyPc + 3) % 12 : (keyPc + 7) % 12) : keyPc, mi = L === 2 ? false : minor;
        const rns = phrase(R, mi, 8, L === lines - 1 ? 'pac' : cads[L]); const ch = rns.map(rn => chord(k, mi, rn));
        const events = [];
        ch.forEach((c, i) => {
          sop = fold(sop + r(R, [-2, -1, -1, 0, 1, 1, 2]), [62, 74]); const v = satb(c, prev, sop); const prevV = prev; prev = v; const last = i === ch.length - 1, len = last ? 8 : 4;
          ['bass', 'v3', 'v2', 'v1'].forEach((role, j) => {
            const m = v[j];
            if (!last && prevV && j > 0 && j < 3 && Math.abs(m - prevV[j]) >= 3 && R() < 0.35 + orn * 0.3) { events.push([i * 4 - 2, role, Math.round((m + prevV[j]) / 2), 2, 0.5, ['bass', 'tenor', 'alto', 'soprano'][j]]); }
            events.push([i * 4, role, m, len - 0.2, j === 3 ? 0.7 : 0.58, ['bass', 'tenor', 'alto', 'soprano'][j]]);
          });
        });
        secs.push({ name: 'line' + (L + 1), label: `Line ${L + 1}`, bars: 2, chords: per(ch, 1), events, len: 36, keyPc: k, minor: mi, tempoAt: t => t >= 28 ? 0.55 : 1 });
      }
      return { title: `Chorale in ${C.NAMEF[keyPc]} ${minor ? 'minor' : 'major'}`, pieceName: PIECES.chorale, keyPc, minor, beats: 4, sub: 4, tempo: 66, secs };
    }
    // prelude: a broken-chord figure, the same shape each bar, through a long chain of harmonies
    const shape = r(R, [[0, 1, 2, 3, 4, 2, 3, 4], [0, 2, 3, 4, 3, 2, 3, 4], [0, 1, 3, 4, 2, 3, 4, 3], [0, 4, 3, 2, 1, 2, 3, 4]]);
    const chain = minor ? ['i', 'iv6', 'viio7', 'i', 'VI', 'iio6', 'V7', 'i', 'iv', 'VII', 'III', 'VI', 'iio', 'V', 'V7', 'i', 'i']
                        : ['I', 'ii42', 'V65', 'I', 'vi6', 'V/V', 'V6', 'I6', 'IV', 'viio7', 'iii', 'vi', 'ii', 'V', 'V7', 'I', 'I'];
    let prev = null; const chs = chain.map(rn => chord(keyPc, minor, rn.replace('42', '7').replace('65', '7')));
    const groups = [[0, 4, 'Opening'], [4, 8, 'Wandering'], [8, 13, 'Sequence'], [13, 17, 'Pedal and close']];
    for (const [a, b, label] of groups) {
      const events = [], cs = chs.slice(a, b);
      cs.forEach((c, i) => { const v = satb(c, prev); prev = v; const notes = [v[0], v[1], v[2] + 12, v[3] + 12, v[3] + 24 > 88 ? v[3] + 12 : v[3] + 12];
        const five = [v[0], v[1], v[2] + 12, v[3] + 12, fold(v[2] + 24, [60, 86])];
        for (let h = 0; h < 2; h++) shape.forEach((k, j) => { const t = i * 16 + h * 8 + j; const m = five[k]; events.push([t, k < 2 ? (k === 0 ? 'bass' : 'v2') : 'v1', m, k === 0 ? 8 - j : k === 1 ? 7 - j : 1, k === 0 ? 0.6 : 0.5 + 0.06 * (j % 4 === 0), k === 0 ? 'bass' : k === 1 ? 'inner' : 'figure']); });
      });
      secs.push({ name: label.toLowerCase(), label, bars: cs.length, chords: per(cs, 4), events, keyPc, minor, tempoAt: label.startsWith('Pedal') ? (t => t > cs.length * 16 - 10 ? 0.7 : 1) : null });
    }
    return { title: `Prelude in ${C.NAMEF[keyPc]} ${minor ? 'minor' : 'major'}`, pieceName: PIECES.prelude, keyPc, minor, beats: 4, sub: 4, tempo: 72, secs };
  }

  const FORCES = { keyboard: { v1: ['hpsi', 'piano'], v2: ['hpsi', 'piano'], v3: ['hpsi', 'piano'], bass: ['hpsi', 'piano'] },
    organ: { v1: ['pipe', 'organ'], v2: ['pipe', 'organ'], v3: ['pipe', 'organ'], bass: ['pipe', 'organ'] },
    band: { v1: ['violin', 'flute', 'oboe'], v2: ['oboe', 'flute', 'vlns', 'viola'], v3: ['viola', 'bassoon', 'vcs'], bass: ['cello', 'vcs', 'bassoon', 'cb'] } };
  C.register({
    cls: 'BachScore', name: 'algobach', salt: 0xbac4, seed: 1685, sigKeys: ['piece', 'orn'],
    defaultsCtl: { piece: 'auto', forces: 'keyboard', tempo: 0, orn: 50 },
    build, cast: (ens, ctl) => { const F = FORCES[ctl.forces] || FORCES.keyboard, out = {}; for (const k in F) out[k] = C.pick(ens, F[k]) || C.pick(ens, ['hpsi', 'piano', 'pipe']); if (ctl.forces === 'band' && ens.includes('hpsi')) out.cont = 'hpsi'; return out; },
    instruments: ['hpsi', 'pipe', 'piano', 'violin', 'flute', 'oboe', 'viola', 'bassoon', 'cello', 'vlns', 'vcs', 'cb', 'organ'],
    ens: ['hpsi', 'pipe', 'violin', 'flute', 'oboe', 'viola', 'bassoon', 'cello'],
    vol: { hpsi: 0.8, pipe: 0.7, piano: 0.7, violin: 1.4, flute: 0.8, oboe: 0.75, viola: 0.75, bassoon: 0.75, cello: 0.8, vlns: 0.7, vcs: 0.7, cb: 0.7, organ: 0.6 },
    lead: { parts: ['upper voice', 'soprano', 'figure'], inst: 'hpsi', note: 'the upper voice, the chorale tune, the prelude\'s figure' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['invention', 'Invention'], ['fugue', 'Fugue'], ['chorale', 'Chorale'], ['prelude', 'Prelude']],
        info: 'Invention: two voices, one imitating the other. Fugue: three voices entering one by one with the same subject. Chorale: a hymn in four parts with a pause at each line\'s end. Prelude: one broken-chord figure through a long chain of chords.' },
      { type: 'seg', key: 'forces', label: 'Played on', options: [['keyboard', 'Harpsichord'], ['organ', 'Organ'], ['band', 'Baroque band']],
        info: 'Harpsichord (a Flemish double-manual), pipe organ, or a small band: violin, flute and oboe on top, viola and bassoon inside, cello in the bass.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 140, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own tempo, with the slowing at cadences and fermatas.' },
      { type: 'range', key: 'orn', label: 'Ornaments', min: 0, max: 100, fmt: x => x + '%', info: 'Trills on long notes and passing notes in the inner voices of the chorales.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Inventions, fugues, chorales and preludes' : PIECES[s.piece] + 's'}, on ${{ keyboard: 'harpsichord', organ: 'organ', band: 'a baroque band' }[s.forces]}.`,
    look: { paper: '#f3ead6', line: 'rgba(60,40,20,.22)', ink: '#2b1d10', ink2: 'rgba(43,29,16,.65)', accent: '#8a2a1e', inks: ['#8a2a1e', '#2d4a7a', '#2f6b3a', '#5a3c1a'],
      roles: [[['upper voice', 'soprano', 'figure'], 'Upper'], [['middle voice', 'alto', 'inner'], 'Middle'], [['tenor'], 'Tenor'], [['lower voice', 'bass'], 'Lower']], ranges: [[60, 90], [52, 78], [45, 70], [28, 60]], span: 8 },
  });
})();
