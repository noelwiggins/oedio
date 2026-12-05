/* AlgoMozart: the classical style the way Wolfgang Amadeus Mozart wrote it.
   · Sonata (piano): sonata form. A first theme in balanced phrases (a four-bar question ending on the dominant, a four-bar
     answer that starts the same way and closes on the tonic) over an Alberti bass; a transition of running scales that
     turns to the dominant; a gentler second theme there; closing cadences; a development that tosses the first theme
     through minor keys down a chain of fifths; the recapitulation with everything home in the tonic.
   · Serenade (strings, winds, horns): the tune in the violins, violas murmuring repeated notes, the bass on the beat.
   · Minuet and trio (orchestra): a courtly dance in three in two repeated halves, a trio for the winds, the minuet again.
   Every theme is written by rule from the seed. */
(function () {
  'use strict';
  const C = window.Classic, { chord, phrase, melody, fold, near, pcs, dia } = C;
  const r = (R, a) => a[Math.floor(R() * a.length)];
  const PIECES = { sonata: 'Piano sonata', serenade: 'Serenade', minuet: 'Minuet and trio' };
  const RH = [[4, 4], [6, 2], [2, 2, 4], [1, 1, 1, 1, 4], [8], [3, 1, 4], [2, 2, 2, 2]];
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));

  // a period: antecedent (ends on V) and consequent (same opening, ends on I); chords every half bar (beats per chord = bpc)
  function period(R, k, mi, bars, range, bpc, rh) {
    const half = bars / 2, a = phrase(R, mi, half * 2, 'half'), b = a.slice(0, half).concat(phrase(R, mi, half * 2, 'pac').slice(half));
    const chA = a.map(rn => chord(k, mi, rn)), chB = b.map(rn => chord(k, mi, rn));
    const m1 = melody(R, per(chA, bpc), { range, rhythms: rh || RH, end: false });
    const L = half * 2 * bpc * 4, mB2 = melody(R, per(chB.slice(half), bpc), { range, rhythms: rh || RH, start: m1.length ? m1[m1.length - 1][1] : undefined });
    return { chords: chA.concat(chB), mel: m1.concat(m1.filter(n => n[0] < L / 2).map(n => [n[0] + L, n[1], n[2], n[3]])).concat(mB2.map(n => [n[0] + L + L / 2, n[1], n[2], n[3]])) };
  }
  function alberti(ev, chords, bpc, role, part, vel) {
    chords.forEach((c, i) => { const t0 = i * bpc * 4, b = fold(near(c.bass, 48), [41, 55]), tones = pcs(c), hi = fold(near(tones[tones.length > 3 ? 3 : 2], b + 9), [b + 4, b + 14]), mid = fold(near(tones[1], b + 5), [b + 2, hi - 1]);
      for (let j = 0; j < bpc * 4; j++) ev.push([t0 + j, role, [b, hi, mid, hi][j % 4], 1, (vel || 0.42) + 0.06 * (j % 4 === 0), part]); });
  }
  function sec(name, label, chords, bpc, events, k, mi, extra) { return Object.assign({ name, label, bars: Math.ceil(chords.length * bpc / 4), chords: per(chords, bpc), events, keyPc: k, minor: mi }, extra || {}); }

  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const k = r(R, [0, 7, 2, 5, 10, 9, 3]), mi = R() < 0.2, dom = (k + 7) % 12, secs = [];
    if (piece === 'sonata') {
      const T1 = period(R, k, mi, 8, [67, 86], 2);
      const t1ev = (kk, tr) => { const ev = T1.mel.map(([t, m, l, v]) => [t, 'rh', m + tr, l, v, 'melody']); alberti(ev, T1.chords.map(c => chord((c.key + tr + 12) % 12, c.minor, c.deg)), 2, 'lh', 'Alberti bass'); return ev; };
      const trans = (kk, toKey) => { const ch = [chord(kk, mi, 'I'), chord(kk, mi, 'IV'), chord(toKey, false, 'V/V'), chord(toKey, false, 'V')], ev = []; ch.forEach((c, i) => { let m = fold(near(c.root, 72), [67, 79]); for (let j = 0; j < 8; j++) { ev.push([i * 8 + j, 'rh', m, 1, 0.6, 'scales']); m = dia(m, (i % 2 ? -1 : 1), c.key, c.minor ? C.HMIN : C.MAJ); } for (let j = 0; j < 4; j++) ev.push([i * 8 + j * 2, 'lh', fold(near(c.bass, 43), [36, 55]), 1.6, 0.55, 'Alberti bass']); }); return { ch, ev }; };
      const T2 = period(R, dom, false, 8, [64, 81], 2, [[8], [4, 4], [6, 2], [4, 2, 2], [12, 4]]);
      const t2ev = tr => { const ev = T2.mel.map(([t, m, l, v]) => [t, 'rh', m + tr, l, v - 0.06, 'melody']); T2.chords.forEach((c, i) => { const tones = pcs(c); for (let j = 0; j < 4; j++) ev.push([i * 8 + j * 2, 'lh', fold(near((c.root + 12 + tr) % 12 === 0 ? c.root + tr : (tones[[0, 2, 1, 2][j]] + tr + 12) % 12, 50), [40, 62]), 2, 0.4, 'broken chords']); }); return ev; };
      const closing = kk => { const ch = ['I64', 'V7', 'I', 'IV', 'I64', 'V7', 'I', 'I'].map(rn => chord(kk, false, rn)), ev = []; ch.forEach((c, i) => { const top = fold(near(pcs(c)[i % 2 ? 1 : 2], 76), [69, 84]); if (i % 4 === 1) for (let j = 0; j < 8; j++) ev.push([i * 8 + j, 'rh', j % 2 ? top + 2 : top, 1, 0.55, 'melody']); else ev.push([i * 8, 'rh', top, 6, 0.65, 'melody']); pcs(c).forEach((p, j) => ev.push([i * 8, 'lh', fold(near(p, 52), [43, 62]), 3, 0.5, 'chords'], [i * 8 + 4, 'lh', fold(near(p, 52), [43, 62]), 3, 0.42, 'chords'])); }); return { ch, ev }; };
      secs.push(sec('t1', 'First theme', T1.chords, 2, t1ev(k, 0), k, mi));
      const tr1 = trans(k, dom); secs.push(sec('tr', 'Transition', tr1.ch, 2, tr1.ev, dom, false));
      secs.push(sec('t2', 'Second theme', T2.chords, 2, t2ev(0), dom, false));
      const cl1 = closing(dom); secs.push(sec('cl', 'Closing', cl1.ch, 2, cl1.ev, dom, false));
      // development: the first theme's head through falling fifths in minor
      const dch = C.fifths(true, 8).map(rn => chord((k + 9) % 12, true, rn)), dev = [];
      const head = T1.mel.filter(n => n[0] < 8);
      dch.forEach((c, i) => { const tr = ((c.root - k + 18) % 12) - 6; head.forEach(([t, m, l, v]) => dev.push([i * 8 + t, i % 2 ? 'lh' : 'rh', m + tr - (i % 2 ? 24 : 0), l, v, i % 2 ? 'theme in the bass' : 'melody'])); for (let j = 0; j < 8; j++) dev.push([i * 8 + j, i % 2 ? 'rh' : 'lh', fold(near(pcs(c)[j % 3], i % 2 ? 70 : 50), i % 2 ? [62, 79] : [41, 60]), 1, 0.4, 'tremolo']); });
      secs.push(sec('dev', 'Development', dch.concat([chord(k, mi, 'V7')]), 2, dev.concat([[64, 'lh', near(dom, 43), 8, 0.6, 'chords'], [64, 'rh', fold(near(dom + 10, 74), [67, 82]), 8, 0.6, 'melody']]), (k + 9) % 12, true, { tempoAt: t => t > 64 ? 0.75 : 1 }));
      secs.push(sec('r1', 'Recapitulation', T1.chords, 2, t1ev(k, 0), k, mi));
      const shift = ((k - dom) + 12) % 12, sh = shift > 6 ? shift - 12 : shift;
      const T2h = T2.chords.map(c => chord(k, false, c.deg)); secs.push(sec('r2', 'Second theme, home', T2h, 2, t2ev(sh), k, false));
      const cl2 = closing(k); secs.push(sec('coda', 'Coda', cl2.ch, 2, cl2.ev, k, false, { tempoAt: t => t > 52 ? 0.8 : 1 }));
      return { title: `Sonata in ${C.NAMEF[k]} ${mi ? 'minor' : 'major'}, Allegro`, pieceName: PIECES.sonata, keyPc: k, minor: mi, beats: 4, sub: 4, tempo: 126, secs };
    }
    if (piece === 'serenade') {
      const A = period(R, k, false, 8, [69, 88], 2), B = period(R, dom, false, 8, [67, 86], 2);
      const orch = (P, kk, label, winds) => { const ev = P.mel.map(([t, m, l, v]) => [t, 'mel', m, l, v, 'violins']);
        if (winds) P.mel.forEach(([t, m, l, v]) => { if (l >= 4) ev.push([t, 'wind', m + 12 > 96 ? m : m + 12, l, v * 0.8, 'flute and oboe']); });
        P.chords.forEach((c, i) => { const tones = pcs(c); for (let j = 0; j < 4; j++) { ev.push([i * 8 + j * 2, 'vla', fold(near(tones[1], 62), [53, 69]), 1.4, 0.38, 'violas'], [i * 8 + j * 2 + 1, 'vla', fold(near(tones[2], 64), [55, 72]), 1, 0.32, 'violas']); }
          ev.push([i * 8, 'bass', fold(near(c.bass, 43), [33, 55]), 1.6, 0.58, 'bass'], [i * 8 + 4, 'bass', fold(near(c.bass + 7, 43), [33, 55]), 1.6, 0.48, 'bass']);
          if (i % 2 === 0) ev.push([i * 8, 'horn', fold(near(tones[0], 60), [48, 67]), 15, 0.36, 'horns']); });
        return sec(label.toLowerCase().replace(/\W+/g, '-'), label, P.chords, 2, ev, kk, false); };
      secs.push(orch(A, k, 'A', false), orch(B, dom, 'B, in the dominant', true), orch(A, k, 'A again', true));
      const cl = ['IV', 'I64', 'V7', 'I', 'IV', 'V7', 'I', 'I'].map(rn => chord(k, false, rn)), ev = [];
      cl.forEach((c, i) => { pcs(c).slice(0, 3).forEach((p, j) => ev.push([i * 8, ['bass', 'vla', 'mel'][j], fold(near(p, [43, 62, 76][j]), [[33, 55], [53, 69], [69, 88]][j]), i === 7 ? 16 : 7, 0.6, ['bass', 'violas', 'violins'][j]])); });
      secs.push(sec('coda', 'Coda', cl, 2, ev, k, false, { tempoAt: t => t > 48 ? 0.75 : 1 }));
      return { title: `Serenade in ${C.NAMEF[k]} major`, pieceName: PIECES.serenade, keyPc: k, minor: false, beats: 4, sub: 4, tempo: 116, secs };
    }
    // minuet and trio, in three
    const RH3 = [[4, 4, 4], [8, 4], [2, 2, 4, 4], [6, 2, 4], [12]];
    const M1 = period(R, k, false, 8, [69, 86], 3, RH3), M2 = period(R, dom, false, 8, [67, 84], 3, RH3), trioK = (k + 5) % 12, T = period(R, trioK, false, 8, [65, 81], 3, RH3);
    const dance = (P, kk, label, band) => { const ev = P.mel.map(([t, m, l, v]) => [t, band ? 'wind' : 'mel', m, l, v + (t % 12 === 0 ? 0.06 : 0), band ? 'oboe' : 'violins']);
      P.chords.forEach((c, i) => { const tones = pcs(c); ev.push([i * 12, 'bass', fold(near(c.bass, 43), [33, 55]), 3.6, 0.6, 'bass']); for (const j of [1, 2]) tones.slice(1, 3).forEach(p => ev.push([i * 12 + j * 4, band ? 'bsn' : 'vla', fold(near(p, 60), [50, 67]), 3, 0.38, band ? 'bassoon' : 'violas']));
        if (band && i % 2 === 0) ev.push([i * 12, 'horn', fold(near(tones[0], 60), [48, 67]), 22, 0.35, 'horns']); });
      return sec(label.toLowerCase().replace(/\W+/g, '-'), label, P.chords, 3, ev, kk, false); };
    secs.push(dance(M1, k, 'Minuet', false), dance(M1, k, 'Minuet (repeat)', false), dance(M2, dom, 'Minuet, second half', false), dance(M1, k, 'Minuet returns', false),
      dance(T, trioK, 'Trio', true), dance(T, trioK, 'Trio (repeat)', true), dance(M1, k, 'Minuet da capo', false));
    secs[secs.length - 1].tempoAt = t => t > 84 ? 0.75 : 1;
    return { title: `Minuet and Trio in ${C.NAMEF[k]} major`, pieceName: PIECES.minuet, keyPc: k, minor: false, beats: 3, sub: 4, tempo: 120, secs };
  }

  C.register({
    cls: 'MozartScore', name: 'algomozart', salt: 0x1756, seed: 1756, sigKeys: ['piece'],
    defaultsCtl: { piece: 'auto', tempo: 0 },
    build, cast: ens => ({ rh: C.pick(ens, ['piano', 'hpsi']), lh: C.pick(ens, ['piano', 'hpsi']), mel: C.pick(ens, ['vlns', 'violin', 'flute']), wind: C.pick(ens, ['oboe', 'flute', 'clarinet']),
      vla: C.pick(ens, ['viola', 'vlns']), bass: C.pick(ens, ['vcs', 'cello', 'cb']), horn: C.pick(ens, ['horn']), bsn: C.pick(ens, ['bassoon', 'vcs']) }),
    instruments: ['piano', 'vlns', 'viola', 'vcs', 'cb', 'flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'hpsi', 'violin', 'cello'],
    ens: ['piano', 'vlns', 'viola', 'vcs', 'flute', 'oboe', 'bassoon', 'horn'],
    vol: { piano: 0.8, vlns: 0.75, viola: 0.5, vcs: 0.6, cb: 0.5, flute: 0.7, oboe: 0.7, clarinet: 0.7, bassoon: 0.6, horn: 0.5, hpsi: 0.6, violin: 0.8, cello: 0.7 },
    lead: { parts: ['melody', 'violins', 'oboe'], inst: 'piano', note: 'the theme: the piano\'s right hand, the violins, the trio\'s oboe' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['sonata', 'Piano sonata'], ['serenade', 'Serenade'], ['minuet', 'Minuet and trio']],
        info: 'Piano sonata: a first movement in sonata form (exposition, development, recapitulation). Serenade: strings with winds and horns, the tune in the violins. Minuet and trio: a dance in three; the trio for oboe, bassoon and horns.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own, with the slowing before the recapitulation and at the end.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Sonatas, serenades and minuets' : PIECES[s.piece]}: balanced phrases, clear cadences.`,
    look: { paper: '#f7f1e6', line: 'rgba(40,50,80,.16)', ink: '#1f2a44', ink2: 'rgba(31,42,68,.6)', accent: '#b0485a', inks: ['#b0485a', '#3d6aa8', '#c08a2e', '#4f7a55', '#7a5aa8'],
      roles: [[['melody', 'violins', 'oboe', 'scales', 'theme in the bass'], 'Melody'], [['flute and oboe', 'horns'], 'Winds'], [['violas', 'bassoon', 'tremolo'], 'Inner'], [['Alberti bass', 'broken chords', 'chords', 'bass'], 'Bass']], ranges: [[55, 90], [48, 96], [48, 80], [30, 66]], span: 7 },
  });
})();
