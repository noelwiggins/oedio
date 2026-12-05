/* AlgoBeethoven: music built from a motif, the way Ludwig van Beethoven built it.
   · Symphony: a three- to five-note motif hurled by the whole orchestra and held on a fermata, then passed from violins to
     violas to cellos, piling up into a crescendo; a horn call opens a lyrical second theme in the relative major; in the
     development the motif is cut down to its last two notes and driven up a sequence over diminished sevenths, falls to
     a sudden hush, builds again; the recapitulation; a coda that hammers the tonic chord again and again.
   · Pathétique-style sonata (piano): slow heavy chords in dotted rhythm, then an Allegro over a rumbling octave tremolo
     in the bass, accents off the beat.
   · Adagio and variations (strings): a hymn-like theme, then varied in eighths, then in sixteenths over pizzicato, then a
     quiet coda.
   Every motif and theme is written by rule from the seed. */
(function () {
  'use strict';
  const C = window.Classic, { chord, phrase, melody, fold, near, pcs, dia } = C;
  const r = (R, a) => a[Math.floor(R() * a.length)];
  const PIECES = { symphony: 'Symphony', sonata: 'Pathétique-style sonata', adagio: 'Adagio and variations' };
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));
  // motif: rhythm (steps of a sixteenth) and scale-step contour
  function motif(R) {
    const rhythms = [[2, 2, 2, 8], [1, 1, 2, 8], [3, 1, 4, 8], [2, 2, 4, 4, 8], [4, 2, 2, 8], [2, 1, 1, 4, 8]];
    const rh = r(R, rhythms), cont = [0]; for (let i = 1; i < rh.length; i++) cont.push(cont[i - 1] + r(R, i === rh.length - 1 ? [-2, -3, 2, -4, 3] : [0, 0, 1, -1, 2]));
    return rh.map((d, i) => [d, cont[i]]);
  }
  const play = (mo, t0, m0, keyPc, scale, role, part, vel, ev, opts) => { let t = t0; mo.forEach(([d, s], i) => { const last = i === mo.length - 1; ev.push([t, role, dia(m0, s, keyPc, scale), d * (opts && opts.stretch || 1) - 0.2, vel + (last ? 0.05 : 0), part]); t += d * (opts && opts.stretch || 1); }); return t; };

  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const storm = (ctl.storm ?? 60) / 100, ff = 0.72 + 0.26 * storm, pp = 0.5 - 0.25 * storm, secs = [];
    if (piece === 'symphony') {
      const k = r(R, [0, 7, 2, 9, 4, 5]), mi = R() < 0.65, sc = mi ? C.HMIN : C.MAJ, rel = mi ? (k + 3) % 12 : (k + 7) % 12, M = motif(R), mlen = M.reduce((a, x) => a + x[0], 0);
      // exposition: motif tutti twice (second a step lower) with fermatas, then stacked entries, crescendo to tutti chords
      { const ev = [], ch = []; let t = 0;
        for (const [shift, rn] of [[0, mi ? 'i' : 'I'], [-1, 'V']]) { const c = chord(k, mi, rn); for (const [role, base] of [['vln', 79], ['vla', 67], ['vc', 55], ['ww', 79]]) play(M, t, fold(dia(near(k, base), shift + 4, k, sc), [40, 90]), k, sc, role, role === 'ww' ? 'winds' : 'tutti motif', ff, ev);
          t += mlen + 8; ch.push(c, c); }
        const fermataEnd = t;
        const cs = phrase(R, mi, 8, 'half').map(rn => chord(k, mi, rn));
        cs.forEach((c, i) => { const role = ['vln', 'vla', 'vc', 'vln'][i % 4], base = { vln: 76, vla: 64, vc: 52 }[role]; play(M, t + i * 8, fold(near(c.root, base) , [40, 88]), k, sc, role, 'motif', pp + (ff - pp) * i / 8, ev); ev.push([t + i * 8, 'cb', fold(near(c.bass, 38), [28, 50]), 7, pp + (ff - pp) * i / 8, 'basses']); ch.push(c, c); });
        t += 64;
        for (let i = 0; i < 4; i++) { const c = chord(k, mi, i % 2 ? 'V7' : (mi ? 'i' : 'I')); pcs(c).forEach((p, j) => ['vln', 'vla', 'vc', 'ww', 'brass'].forEach((role, q) => ev.push([t + i * 4, role, fold(near(p, [79, 67, 52, 84, 60][q]), [36, 92]), 3, ff, role === 'brass' ? 'horns and trumpets' : role === 'ww' ? 'winds' : 'tutti chords']))); ev.push([t + i * 4, 'timp', 41, 2, ff, 'timpani']); ch.push(c); }
        t += 16;
        secs.push({ name: 'exp1', label: 'First theme', chords: ch, len: t, events: ev, keyPc: k, minor: mi, tempoAt: tt => (tt >= mlen - 8 && tt < mlen + 8) || (tt >= 2 * mlen + 8 && tt < fermataEnd) ? 0.45 : 1 }); }
      // second theme: horn call, lyrical tune in the relative key, motif muttering in the basses
      { const ev = [], ch = phrase(R, false, 8, 'pac').map(rn => chord(rel, false, rn)); const call = [[4, 0], [4, 4], [8, 3], [4, 0], [4, -3], [8, 0]];
        let t = 0; for (const [d, s] of call) { ev.push([t, 'brass', dia(near(rel, 62), s, rel, C.MAJ), d - 0.3, ff - 0.05, 'horn call']); t += d; }
        const tune = melody(R, per(ch, 2), { range: [67, 86], rhythms: [[8], [4, 4], [6, 2], [12, 4]] });
        tune.forEach(([tt, m, l, v]) => ev.push([32 + tt, 'vln', m, l, v - 0.1, 'second theme']));
        ch.forEach((c, i) => { ev.push([32 + i * 8, 'vla', fold(near(pcs(c)[1], 64), [55, 72]), 7.5, 0.4, 'violas']); if (i % 2) play(M, 32 + i * 8, fold(near(c.root, 43), [36, 55]), rel, C.MAJ, 'cb', 'motif in the basses', 0.45, ev); else ev.push([32 + i * 8, 'cb', fold(near(c.bass, 40), [28, 50]), 7, 0.45, 'basses']); });
        secs.push({ name: 'exp2', label: 'Second theme', chords: per([ch[0], ch[0], ch[0], ch[0]], 2).concat(per(ch, 2)), len: 32 + 64, events: ev, keyPc: rel, minor: false }); }
      // development: the motif's tail, up a sequence over diminished sevenths; sudden hush; crescendo
      { const ev = [], ch = [], tail = M.slice(-2), tl = tail.reduce((a, x) => a + x[0], 0); let t = 0, m0 = near(k, 64);
        for (let i = 0; i < 12; i++) { const c = i % 3 === 2 ? chord((k + i) % 12, true, 'viio7') : chord((k + 2 * Math.floor(i / 3) + 12) % 12, true, i % 3 ? 'V7' : 'i'); const vel = i < 6 ? ff - 0.1 : i < 8 ? pp - 0.1 : pp + (ff - pp) * (i - 8) / 4;
          play(tail, t, fold(m0 + Math.floor(i / 2), [55, 86]), c.root, C.HMIN, i % 2 ? 'vln' : 'ww', 'motif fragment', vel, ev); play(tail, t + tl / 2, fold(m0 + Math.floor(i / 2) - 12, [40, 72]), c.root, C.HMIN, i % 2 ? 'vc' : 'vla', 'motif fragment', vel - 0.05, ev);
          pcs(c).slice(1).forEach(p => ev.push([t, 'vla', fold(near(p, 62), [53, 72]), tl - 0.2, vel - 0.12, 'violas'])); ev.push([t, 'cb', fold(near(c.bass, 38), [28, 50]), tl - 0.2, vel, 'basses']); if (i >= 9) ev.push([t, 'timp', 43, tl, vel, 'timpani roll']);
          for (let q = 0; q < tl / 4; q++) ch.push(c); t += tl; }
        secs.push({ name: 'dev', label: 'Development', chords: ch, len: t, events: ev, keyPc: k, minor: true }); }
      // recapitulation (the opening again) and a coda hammering the tonic
      secs.push(Object.assign({}, secs[0], { name: 'recap', label: 'Recapitulation' }));
      { const ev = [], ch = []; let t = 0;
        for (let i = 0; i < 10; i++) { const c = chord(k, mi, i % 2 && i < 7 ? 'V7' : mi ? 'i' : 'I'), d = i < 7 ? 8 : 4; pcs(c).forEach(p => ['vln', 'vla', 'vc', 'ww', 'brass'].forEach((role, q) => ev.push([t, role, fold(near(p, [79, 67, 52, 84, 60][q]), [36, 92]), d - 1, ff, role === 'brass' ? 'horns and trumpets' : role === 'ww' ? 'winds' : 'tutti chords'])));
          ev.push([t, 'cb', fold(near(c.bass, 38), [28, 50]), d - 1, ff, 'basses'], [t, 'timp', 41, 2, ff, 'timpani']); for (let q = 0; q < d / 4; q++) ch.push(c); t += d; }
        ev.push([t, 'timp', 43, 16, ff, 'timpani roll']); pcs(chord(k, mi, mi ? 'i' : 'I')).forEach(p => ['vln', 'vla', 'vc', 'ww', 'brass'].forEach((role, q) => ev.push([t, role, fold(near(p, [79, 67, 52, 84, 60][q]), [36, 92]), 15, ff, 'tutti chords']))); for (let q = 0; q < 4; q++) ch.push(chord(k, mi, mi ? 'i' : 'I')); t += 16;
        secs.push({ name: 'coda', label: 'Coda', chords: ch, len: t, events: ev, keyPc: k, minor: mi, tempoAt: tt => tt > t - 16 ? 0.5 : 1 }); }
      return { title: `Symphony in ${C.NAMEF[k]} ${mi ? 'minor' : 'major'}`, pieceName: PIECES.symphony, keyPc: k, minor: mi, beats: 4, sub: 4, tempo: 108, secs: secs.map(s => Object.assign(s, { bars: Math.ceil(s.len / 16) })) };
    }
    if (piece === 'sonata') {
      const k = r(R, [0, 5, 7, 2, 9]), mi = true;
      { const ev = [], ch = ['i', 'viio7', 'i6', 'iv', 'Ger6', 'V', 'viio7/V', 'V7'].map(rn => chord(k, mi, rn));
        ch.forEach((c, i) => { const t0 = i * 8, v = C.satb(c, null); [v[0] - 12, v[0], v[1], v[2], v[3] + 12].forEach(m => ev.push([t0, m < 60 ? 'lh' : 'rh', m, 2.5, i % 2 ? pp + 0.1 : ff, 'grave chords'])); [v[2], v[3] + 12].forEach(m => ev.push([t0 + 3, 'rh', m, 1, pp + 0.05, 'grave chords'], [t0 + 4, 'rh', m, 3.5, pp + 0.1, 'grave chords'])); });
        secs.push({ name: 'grave', label: 'Grave', chords: per(ch, 2), bars: 4, events: ev, keyPc: k, minor: mi, tf: 0.42, tempoAt: t => t > 56 ? 0.6 : 1 }); }
      for (const [label, kk, m2] of [['Allegro', k, true], ['Second theme', (k + 3) % 12, false], ['Development', (k + 7) % 12, true], ['Allegro returns', k, true]]) {
        const ch = (label === 'Development' ? C.fifths(true, 8) : phrase(R, m2, 8, label === 'Second theme' ? 'pac' : 'half')).map(rn => chord(kk, m2, rn)), ev = [];
        const tune = melody(R, per(ch, 2), { range: label === 'Second theme' ? [65, 82] : [67, 88], rhythms: label === 'Second theme' ? [[4, 2, 2], [6, 2], [8]] : [[2, 2, 2, 2], [4, 4], [1, 1, 2, 4], [2, 2, 4]], leap: label === 'Second theme' ? 0 : 0.12 });
        tune.forEach(([t, m, l, v]) => ev.push([t, 'rh', m, l, (t % 8 === 6 ? ff : v) - (label === 'Second theme' ? 0.1 : 0), 'melody']));
        ch.forEach((c, i) => { const b = fold(near(c.bass, 40), [33, 47]); for (let j = 0; j < 8; j++) ev.push([i * 8 + j, 'lh', j % 2 ? b + 12 : b, 1, label === 'Second theme' ? 0.35 : 0.5, 'octave tremolo']); if (i % 2 === 1) pcs(c).forEach(p => ev.push([i * 8 + 2, 'rh', fold(near(p, 64), [57, 72]), 1, ff, 'sforzando'])); });
        secs.push({ name: label.toLowerCase().replace(/\W+/g, '-'), label, chords: per(ch, 2), bars: 4, events: ev, keyPc: kk, minor: m2 });
      }
      return { title: `Sonata in ${C.NAMEF[k]} minor, "Pathétique" style`, pieceName: PIECES.sonata, keyPc: k, minor: true, beats: 4, sub: 4, tempo: 144, secs };
    }
    // adagio and variations
    const k = r(R, [5, 0, 7, 3, 10]), ch = phrase(R, false, 8, 'half').concat(phrase(R, false, 8, 'pac')).map(rn => chord(k, false, rn));
    let prev = null; const V = ch.map(c => (prev = C.satb(c, prev)));
    const theme = V.map(v => v[3] + 12);
    for (const [label, kind] of [['Theme', 0], ['Variation 1', 1], ['Variation 2', 2], ['Coda', 3]]) {
      const ev = [], cs = kind === 3 ? ch.slice(-6) : ch;
      cs.forEach((c, i) => { const v = V[kind === 3 ? ch.length - 6 + i : i], t0 = i * 8, top = theme[kind === 3 ? ch.length - 6 + i : i], nxt = theme[Math.min(theme.length - 1, (kind === 3 ? ch.length - 6 + i : i) + 1)];
        if (kind === 2) for (let j = 0; j < 4; j++) pcs(c).slice(0, 2).forEach(p => ev.push([t0 + j * 2, 'pizz', fold(near(p, 64), [55, 79]), 1, 0.36, 'pizzicato']));
        else { ev.push([t0, 'vla', v[1], 7.6, 0.42, 'violas'], [t0, 'vc', v[0], 7.6, 0.45, 'cellos']); if (kind !== 1) ev.push([t0, 'vln2', v[2] + 12 > 84 ? v[2] : v[2] + 12, 7.6, 0.4, 'second violins']); }
        ev.push([t0, 'cb', fold(v[0] - 12, [28, 52]), 7.6, 0.4, 'basses']);
        if (kind === 0 || kind === 3) ev.push([t0, 'vln', top, 7.6, kind === 3 ? 0.4 : 0.55, 'theme']);
        else if (kind === 1) { const steps = [top, dia(top, 1, k, C.MAJ), top, (top + nxt) / 2 | 0]; steps.forEach((m, j) => ev.push([t0 + j * 2, 'vln', m, 2, 0.5 + 0.06 * (j === 0), 'theme in eighths'])); }
        else for (let j = 0; j < 8; j++) ev.push([t0 + j, 'vln', j % 4 === 0 ? top : dia(top, [0, 1, 2, 1, 0, -1, 0, 1][j], k, C.MAJ), 1, 0.5 + 0.08 * (j % 4 === 0), 'theme in sixteenths']);
        if (kind === 2 && i % 4 === 0) ev.push([t0, 'ww', top - 12, 15, 0.4, 'clarinet']); });
      secs.push({ name: label.toLowerCase().replace(/\W+/g, '-'), label, chords: per(cs, 2), bars: cs.length / 2, events: ev, keyPc: k, minor: false, tempoAt: kind === 3 ? (t => t > 32 ? 0.6 : 0.85) : null });
    }
    return { title: `Adagio and Variations in ${C.NAMEF[k]} major`, pieceName: PIECES.adagio, keyPc: k, minor: false, beats: 4, sub: 4, tempo: 54, secs };
  }

  C.register({
    cls: 'BeethovenScore', name: 'algobeethoven', salt: 0x1770, seed: 1770, sigKeys: ['piece', 'storm'],
    defaultsCtl: { piece: 'auto', tempo: 0, storm: 60 },
    build, cast: ens => ({ vln: C.pick(ens, ['vlns', 'violin']), vln2: C.pick(ens, ['vlns', 'violin']), vla: C.pick(ens, ['viola', 'vlns']), vc: C.pick(ens, ['vcs', 'cello']), cb: C.pick(ens, ['cb', 'vcs']),
      ww: C.pick(ens, ['oboe', 'clarinet', 'flute']), brass: C.pick(ens, ['horn', 'trumpet']), timp: C.pick(ens, ['timp']), rh: C.pick(ens, ['piano']), lh: C.pick(ens, ['piano']), pizz: C.pick(ens, ['vpizz', 'vlns']) }),
    instruments: ['vlns', 'viola', 'vcs', 'cb', 'oboe', 'clarinet', 'flute', 'horn', 'trumpet', 'timp', 'piano', 'vpizz', 'violin', 'cello', 'bassoon'],
    ens: ['vlns', 'viola', 'vcs', 'cb', 'oboe', 'clarinet', 'horn', 'trumpet', 'timp', 'piano', 'vpizz'],
    vol: { vlns: 0.75, viola: 0.55, vcs: 0.65, cb: 0.6, oboe: 0.7, clarinet: 0.7, flute: 0.7, horn: 0.6, trumpet: 0.5, timp: 0.9, piano: 0.85, vpizz: 0.7, violin: 0.8, cello: 0.7, bassoon: 0.6 },
    lead: { parts: ['motif', 'tutti motif', 'theme', 'melody', 'second theme', 'horn call'], inst: 'piano', note: 'the motif and the themes' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['symphony', 'Symphony'], ['sonata', 'Piano sonata'], ['adagio', 'Adagio and variations']],
        info: 'Symphony: a motif driven through a whole movement for orchestra. Piano sonata: a slow heavy introduction, then a stormy Allegro over a rumbling bass. Adagio and variations: a hymn for strings, varied twice, and a quiet coda.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own, fermatas and all.' },
      { type: 'range', key: 'storm', label: 'Contrast', min: 0, max: 100, fmt: x => x + '%', info: 'How far apart the loud and the soft are: Beethoven\'s sudden fortissimos, subito pianos and long crescendos.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Symphonies, sonatas and variations' : PIECES[s.piece]} built from a motif.`,
    look: { paper: '#ecebe6', line: 'rgba(30,30,30,.18)', ink: '#151515', ink2: 'rgba(21,21,21,.6)', accent: '#a3201e', inks: ['#a3201e', '#203a6b', '#6b4a20', '#2f5a3a', '#555'],
      roles: [[['tutti motif', 'motif', 'theme', 'theme in eighths', 'theme in sixteenths', 'melody', 'second theme', 'motif fragment'], 'Theme'], [['winds', 'horn call', 'horns and trumpets', 'clarinet', 'grave chords', 'sforzando'], 'Winds, chords'], [['violas', 'second violins', 'pizzicato', 'tutti chords'], 'Inner strings'], [['basses', 'cellos', 'motif in the basses', 'octave tremolo', 'timpani', 'timpani roll'], 'Bass']], ranges: [[40, 92], [48, 92], [48, 84], [26, 60]], span: 7 },
  });
})();
