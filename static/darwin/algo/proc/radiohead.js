/* AlgoRadiohead: the ideas of Radiohead (Oxford, 1985–), made by rule.
   · Guitars that pick through chords instead of strumming them: arpeggios that keep the same top note while the harmony
     moves under it, chords borrowed from the parallel minor, a quiet verse that bursts into distorted guitar.
   · Odd meters and shifting pulses: pieces in 5/4 and 7/4, drums that play across the bar.
   · Electronic records made by a rock band: drum machines, pads and an electric piano, a melody sung through an ondes
     Martenot (here a gliding lead synth), strings in close, rubbing clusters.
   · Rhythm as the idea: cut-up breakbeats (a drum loop sliced and put back in a new order, Airbag and Amnesiac), floor-tom
     grooves in threes against the bar (There There), handclaps in 5/4 (15 Step), a four-on-the-floor kick under rattling
     hi-hats and chopped chord stabs (Idioteque), chords grouped 3+3+4+6 so the beat floats (Pyramid Song), two guitars
     arpeggiating in cycles of three and five against four (Weird Fishes), syncopated electric-piano stabs.
   · Layering: echoes that repeat the lead a dotted eighth later, swelling pads that sound reversed, strings that rub.
   · Pieces: a guitar song (The Bends), an arpeggio song with strings (OK Computer), an electronic piece in 5/4 (Kid A),
     a busy, interlocking piece in 7/4 (In Rainbows), a cut-up (Amnesiac), a dance-floor stab piece (Idioteque), a
     floating piano piece (Pyramid Song), interlocking arpeggios (Weird Fishes) and a tom-driven build (There There).
   Everything is written by rule from the seed; no song or recording of theirs is used. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { chord, fold, near, pcs } = C, r = K.r;
  const PIECES = { bends: 'Guitar song', computer: 'Arpeggio song', kida: 'Electronic, in 5/4', rainbows: 'Interlocking, in 7/4', amnesiac: 'Cut-up', idioteque: 'Stabs over a dance kick', pyramid: 'Floating piano', weird: 'Arpeggios in three and five', there: 'Tom groove build' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const k = r(R, [7, 2, 9, 4, 11, 0]), beats = piece === 'kida' ? 5 : piece === 'rainbows' ? 7 : 4, steps = beats * 4, gloom = (ctl.gloom ?? 50) / 100;
    // major key songs that turn to the minor: I, then iv or bVI or bVII borrowed from the parallel minor
    const prog = () => { const a = [['I', 'iii', 'vi', 'IV'], ['vi', 'IV', 'I', 'V'], ['I', 'bVI', 'IV', 'iv'], ['i', 'bVII', 'bVI', 'V'], ['I', 'II', 'iv', 'I'], ['vi', 'iii', 'IV', 'iv']];
      return r(R, a).map(rn => R() < gloom * 0.4 && rn === 'IV' ? chord(k, false, 'iv') : chord(k, rn === 'i' || rn === 'iv', rn === 'i' ? 'i' : rn)); };
    const V = prog(), Ch = prog(), B = prog();
    const top = fold(near(k + r(R, [4, 7, 11, 2]), 74), [70, 79]);   // the arpeggios keep one top note while the chords move
    const pickArp = (ev, chs, role, part, vel, low) => chs.forEach((c, bi) => { const v = K.gvoice(c, low || 47).slice(0, 4).concat([top]), ord = beats === 4 ? [0, 2, 1, 3, 4, 3, 2, 1] : [0, 2, 4, 1, 3, 4, 2];
      for (let i = 0; i < steps; i += 2) ev.push([bi * steps + i, role, v[ord[(i / 2) % ord.length] % v.length], 3, vel + 0.08 * (i === 0), part]); });
    const groove = (ev, chs, kind, vel) => { for (let b = 0; b < chs.length; b++) { const t0 = b * steps;
      if (kind === 'rock') { [0, 10].concat(beats > 4 ? [steps - 4] : []).forEach(s => ev.push([t0 + s, 'drums', 36, 1, 0.85 * vel, 'drums'])); for (let s = 4; s < steps; s += 8) ev.push([t0 + s, 'drums', 38, 1, 0.8 * vel, 'drums']); for (let s = 0; s < steps; s += 2) ev.push([t0 + s, 'drums', 42, 1, (s % 4 ? 0.4 : 0.6) * vel, 'drums']); }
      else if (kind === 'machine') { const kk = K.euclid(r(R, [3, 5]), steps, b % 3), sn = K.euclid(2, beats, 1), hh = K.euclid(r(R, [7, 9, 11]), steps, 0);
        for (let s = 0; s < steps; s++) { if (kk[s]) ev.push([t0 + s, 'beat', 36, 1, 0.8, 'drum machine']); if (hh[s]) ev.push([t0 + s, 'beat', 42, 1, 0.35 + 0.2 * R(), 'drum machine']); if (s % 4 === 0 && sn[s / 4]) ev.push([t0 + s, 'beat', R() < 0.5 ? 39 : 38, 1, 0.6, 'drum machine']); if (R() < 0.06) ev.push([t0 + s + 0.5, 'beat', 37, 1, 0.3, 'drum machine']); } }
      else { const hits = K.euclid(r(R, [5, 7]), steps, 0); for (let s = 0; s < steps; s++) { if (s === 0 || (hits[s] && R() < 0.5)) ev.push([t0 + s, 'drums', 36, 1, 0.7, 'drums']); if (s % 2 === 0) ev.push([t0 + s, 'drums', s % 4 ? 42 : 44, 1, 0.4 + 0.2 * R(), 'drums']); if (s === 8 || s === 20 || (R() < 0.12)) ev.push([t0 + s, 'drums', 38, 1, s === 8 || s === 20 ? 0.75 : 0.3, 'drums']); if (hits[(s + 3) % steps] && R() < 0.3) ev.push([t0 + s, 'perc', r(R, [45, 48]), 1, 0.45, 'drums']); } } } };
    const bassL = (ev, chs, kind) => chs.forEach((c, bi) => { const b = fold(near(c.bass, 40), [28, 47]);
      if (kind === 'pulse') for (let s = 0; s < steps; s += 2) ev.push([bi * steps + s, 'bass', b, 1.6, 0.66, 'bass']);
      else [0, 6, 10, 14, 20, 24].filter(s => s < steps).forEach((s, i) => ev.push([bi * steps + s, 'bass', i === 2 ? b + 7 : i === 4 ? b + 12 : b, 2.5, 0.68, 'bass'])); });
    const strings = (ev, chs, cluster) => chs.forEach((c, bi) => { const p = pcs(c).map(x => fold(near(x, 64), [57, 76])); if (cluster) p.push(p[0] + 1, p[1] + 2); p.forEach(m => ev.push([bi * steps, 'str', m, steps - 1, 0.35 + 0.1 * cluster, 'strings', 'swell'])); });
    const pads = (ev, chs) => chs.forEach((c, bi) => pcs(c).forEach(p => ev.push([bi * steps, 'pad', fold(near(p, 60), [52, 72]), steps, 0.4, 'pad'])));
    const ep = (ev, chs) => chs.forEach((c, bi) => { const v = pcs(c).map(p => fold(near(p, 62), [55, 72])); [0, 6, 12, 22].filter(s => s < steps).forEach(s => v.forEach(m => ev.push([bi * steps + s, 'ep', m, 4, 0.42, 'electric piano']))); });
    const sing = (ev, chs, role, part, range, glide) => C.melody(R, K.per(chs, beats), { range: range || [62, 79], rhythms: [[8, 4, 4], [4, 4], [12, 4], [6, 2], [16]], rest: 0.25 }).forEach(([t, m, l, v]) => ev.push([t, role, m, l, v, part, glide && l >= 4 && R() < 0.4 ? 'gl' + r(R, ['+2', '-2', '+1', '+3:-3']) : undefined]));
    const loud = (ev, chs) => chs.forEach((c, bi) => { const b = fold(near(c.root, 45), [40, 52]); for (let s = 0; s < steps; s += 2) [b, b + 7, b + 12].forEach(m => ev.push([bi * steps + s, 'dist', m, 2, 0.6 + 0.1 * (s % 8 === 0), 'distorted guitar'])); });
    // ── rhythm and layering ──
    const S = steps, bars = chs => chs.length;
    // a drum loop sliced into two-step pieces and put back in a new order; the last slice of some bars rolls
    const chop = (ev, chs, role, part, vel) => { const base = [];
      for (let s = 0; s < S; s++) { if (s === 0 || s === 6 || (s === 10 && S >= 16) || (s === S - 3)) base.push([s, 36, 0.85]); if (s % 8 === 4) base.push([s, 38, 0.8]); if (s % 2 === 0) base.push([s, s % 4 ? 42 : 44, s % 4 ? 0.35 : 0.5]); if (s % 8 === 7) base.push([s, 38, 0.22]); if (s % 16 === 14) base.push([s, 46, 0.4]); }
      for (let b = 0; b < bars(chs); b++) { const slices = Math.ceil(S / 2), map = Array.from({ length: slices }, (_, i) => R() < 0.32 ? Math.floor(R() * slices) : i);
        map.forEach((src, i) => { if (i === slices - 1 && b % 2 === 1 && R() < 0.6) { for (let k = 0; k < 6; k++) ev.push([b * S + i * 2 + k / 3, role, 38, 0.3, 0.3 + 0.08 * k, part]); return; }
          base.filter(h => h[0] >= src * 2 && h[0] < src * 2 + 2).forEach(h => ev.push([b * S + i * 2 + (h[0] - src * 2), role, h[1], 1, h[2] * vel, part])); }); } };
    // floor toms in threes against the bar, a stick on the backbeat (There There)
    const toms = (ev, chs, vel) => { for (let b = 0; b < bars(chs); b++) { const t0 = b * S;
      for (let s = 0; s < S; s += 3) ev.push([t0 + s, 'drums', (s / 3) % 2 ? 48 : 45, 1.5, (s % 6 ? 0.55 : 0.75) * vel, 'drums']);
      for (let s = 0; s < S; s += 8) ev.push([t0 + s, 'drums', 36, 1, 0.7 * vel, 'drums']); for (let s = 4; s < S; s += 8) ev.push([t0 + s, 'drums', 37, 1, 0.45 * vel, 'drums']);
      if (b % 4 === 3) for (let k = 0; k < 4; k++) ev.push([t0 + S - 4 + k, 'drums', k < 2 ? 48 : 45, 1, 0.5 + 0.12 * k, 'drums']); } };
    // a dance kick on every beat, rattling hi-hats that sometimes roll in 32nds, a handclap on the backbeat (Idioteque, 15 Step)
    const dance = (ev, chs, clapAt) => { for (let b = 0; b < bars(chs); b++) { const t0 = b * S;
      for (let s = 0; s < S; s += 4) ev.push([t0 + s, 'beat', 36, 1, 0.85, 'drum machine']);
      for (let s = 0; s < S; s++) { ev.push([t0 + s, 'beat', 42, 0.5, 0.18 + 0.25 * R() + (s % 4 === 2 ? 0.15 : 0), 'drum machine']); if (R() < 0.08) ev.push([t0 + s + 0.5, 'beat', 42, 0.5, 0.25, 'drum machine']); }
      (clapAt || [4, 12]).filter(s => s < S).forEach(s => ev.push([t0 + s, 'beat', 39, 1, 0.65, 'drum machine']));
      if (R() < 0.35) for (let k = 0; k < 8; k++) ev.push([t0 + S - 2 + k / 4, 'beat', 42, 0.25, 0.2 + 0.06 * k, 'drum machine']); } };
    // chords cut into stabs grouped 3+3+3+3+4 (or as given), so the accents fall across the beat
    const stabs = (ev, chs, role, part, groups, vel, len) => chs.forEach((c, bi) => { const v = pcs(c).map(p => fold(near(p, 62), [55, 74])); let t = 0;
      for (const g of groups || [3, 3, 3, 3, 4]) { if (t >= S) break; v.forEach(m => ev.push([bi * S + t, role, m, len || 1.5, vel || 0.45, part])); t += g; } });
    // two guitars arpeggiating in cycles of three eighths and five sixteenths against the bar (Weird Fishes)
    const interlock = (ev, chs, vel) => chs.forEach((c, bi) => { const v = K.gvoice(c, 50).slice(0, 4).concat([top]);
      for (let s = 0; s < S; s += 2) ev.push([bi * S + s, 'gtr', v[((bi * S + s) / 2) % 3 + 1], 3, (s % 6 === 0 ? 0.52 : 0.4) * vel, 'guitar']);
      for (let s = 0; s < S; s++) if ((bi * S + s) % 5 !== 4) ev.push([bi * S + s, 'gtr2', v[((bi * S + s) % 5) % v.length] + 12, 1.5, (s % 5 === 0 ? 0.38 : 0.26) * vel, 'second guitar']); });
    // a busy straight sixteenth groove with a tom fill closing every fourth bar
    const drive = (ev, chs, vel) => { for (let b = 0; b < bars(chs); b++) { const t0 = b * S;
      for (let s = 0; s < S; s++) { if (s % 8 === 0 || s % 8 === 3 || (s % 16 === 11)) ev.push([t0 + s, 'drums', 36, 1, 0.75 * vel, 'drums']); if (s % 8 === 4) ev.push([t0 + s, 'drums', 38, 1, 0.8 * vel, 'drums']); ev.push([t0 + s, 'drums', 42, 1, (s % 2 ? 0.25 : 0.45) * vel, 'drums']); }
      if (b % 4 === 3) [S - 4, S - 3, S - 2, S - 1].forEach((s, k) => ev.push([t0 + s, 'drums', [48, 48, 45, 45][k], 1, 0.6 + 0.1 * k, 'drums'])); } };
    // the lead repeated a dotted eighth and three eighths later, quieter each time
    const echo = (ev, from) => { for (const e of ev.slice(from)) if (e[1] === 'voice' || e[1] === 'ondes' || e[1] === 'lead') { ev.push([e[0] + 3, e[1], e[2], Math.min(e[3], 3), e[4] * 0.38, e[5]]); ev.push([e[0] + 6, e[1], e[2], Math.min(e[3], 3), e[4] * 0.16, e[5]]); } };
    const swell = (ev, chs) => chs.forEach((c, bi) => pcs(c).forEach(p => ev.push([bi * S, 'pad', fold(near(p, 60), [50, 72]), S, 0.45, 'pad', 'swell'])));
    const riffBass = (ev, chs) => chs.forEach((c, bi) => { const b = fold(near(c.root, 40), [28, 47]); [[0, 0, 3], [3, 0, 1], [6, 12, 2], [10, 7, 2], [13, 10, 3]].filter(x => x[0] < S).forEach(([s, d, l]) => ev.push([bi * S + s, 'bass', b + d, l, 0.7, 'bass'])); });
    const piano = (ev, chs, groups, vel) => chs.forEach((c, bi) => { const v = K.gvoice(c, 48).slice(0, 4); let t = 0; for (const g of groups) { if (t >= S) break; v.forEach((m, i) => ev.push([bi * S + t + i * 0.12, 'pno', m, g, vel - 0.04 * i, 'piano'])); t += g; } });
    const singE = (ev, chs, role, part, range, glide) => { const n = ev.length; sing(ev, chs, role, part, range, glide); echo(ev, n); };
    let plan;
    if (piece === 'bends') plan = [['Intro', V, (ev, c) => pickArp(ev, c, 'gtr', 'guitar', 0.5)], ['Verse', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.45); bassL(ev, c); groove(ev, c, 'rock', 0.7); sing(ev, c, 'voice', 'melody'); }],
      ['Chorus', K.times(Ch, 2), (ev, c) => { loud(ev, c); bassL(ev, c, 'pulse'); groove(ev, c, 'rock', 1); ev.push([0, 'drums', 49, 2, 0.8, 'drums']); sing(ev, c, 'voice', 'melody', [67, 84]); }],
      ['Verse', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.45); bassL(ev, c); groove(ev, c, 'rock', 0.7); sing(ev, c, 'voice', 'melody'); }],
      ['Chorus', K.times(Ch, 2), (ev, c) => { loud(ev, c); bassL(ev, c, 'pulse'); groove(ev, c, 'rock', 1); sing(ev, c, 'voice', 'melody', [67, 84]); }],
      ['Bridge', B, (ev, c) => { strings(ev, c, true); pickArp(ev, c, 'gtr', 'guitar', 0.4); }], ['Last chorus', K.times(Ch, 2), (ev, c) => { loud(ev, c); bassL(ev, c, 'pulse'); groove(ev, c, 'rock', 1); sing(ev, c, 'lead', 'lead guitar', [69, 88]); }]];
    else if (piece === 'computer') plan = [['Intro', V, (ev, c) => pickArp(ev, c, 'gtr', 'guitar', 0.5)], ['Verse', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.42); pickArp(ev, c, 'ac', 'acoustic', 0.3, 52); bassL(ev, c); groove(ev, c, 'busy', 0.7); sing(ev, c, 'voice', 'melody'); }],
      ['Strings', K.times(Ch, 2), (ev, c) => { strings(ev, c, gloom > 0.5); pickArp(ev, c, 'gtr', 'guitar', 0.42); bassL(ev, c); groove(ev, c, 'busy', 0.8); singE(ev, c, 'voice', 'melody', [66, 81], true); }],
      ['Verse', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.42); ep(ev, c); bassL(ev, c); groove(ev, c, 'busy', 0.7); sing(ev, c, 'voice', 'melody'); }],
      ['Climax', K.times(Ch, 2), (ev, c) => { strings(ev, c, true); loud(ev, c); bassL(ev, c, 'pulse'); groove(ev, c, 'rock', 1); sing(ev, c, 'lead', 'lead guitar', [69, 88]); }], ['Outro', V, (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.35); strings(ev, c, false); }]];
    else if (piece === 'kida') plan = [['Pad', V, (ev, c) => { pads(ev, c); }], ['Machine', K.times(V, 2), (ev, c) => { pads(ev, c); groove(ev, c, 'machine'); chop(ev, c, 'beat', 'drum machine', 0.45); bassL(ev, c, 'pulse'); }],
      ['Ondes', K.times(Ch, 2), (ev, c) => { ep(ev, c); groove(ev, c, 'machine'); bassL(ev, c); singE(ev, c, 'ondes', 'ondes Martenot', [64, 84], true); }],
      ['Machine', K.times(V, 2), (ev, c) => { pads(ev, c); ep(ev, c); groove(ev, c, 'machine'); bassL(ev, c, 'pulse'); sing(ev, c, 'voice', 'melody', [60, 76]); }], ['Dissolve', B, (ev, c) => { pads(ev, c); strings(ev, c, true); sing(ev, c, 'ondes', 'ondes Martenot', [64, 84], true); }]];
    else if (piece === 'amnesiac') plan = [['Loop', V, (ev, c) => { chop(ev, c, 'beat', 'drum machine', 0.9); swell(ev, c); }], ['Verse', K.times(V, 2), (ev, c) => { chop(ev, c, 'beat', 'drum machine', 1); riffBass(ev, c); stabs(ev, c, 'ep', 'electric piano', [3, 3, 4, 3, 3], 0.42, 2); singE(ev, c, 'voice', 'melody', [60, 76]); }],
      ['Break', B, (ev, c) => { swell(ev, c); strings(ev, c, true); singE(ev, c, 'ondes', 'ondes Martenot', [64, 84], true); }],
      ['Verse', K.times(V, 2), (ev, c) => { chop(ev, c, 'beat', 'drum machine', 1); chop(ev, c, 'drums', 'drums', 0.55); riffBass(ev, c); stabs(ev, c, 'ep', 'electric piano', [3, 3, 4, 3, 3], 0.42, 2); singE(ev, c, 'voice', 'melody', [60, 76]); }],
      ['Dissolve', V, (ev, c) => { chop(ev, c, 'beat', 'drum machine', 0.6); swell(ev, c); }]];
    else if (piece === 'idioteque') plan = [['Stabs', V, (ev, c) => stabs(ev, c, 'pad', 'pad', [3, 3, 3, 3, 4], 0.5, 1.2)], ['Beat', K.times(V, 2), (ev, c) => { stabs(ev, c, 'pad', 'pad', [3, 3, 3, 3, 4], 0.5, 1.2); dance(ev, c); }],
      ['Verse', K.times(V, 2), (ev, c) => { stabs(ev, c, 'pad', 'pad', [3, 3, 3, 3, 4], 0.45, 1.2); dance(ev, c); bassL(ev, c, 'pulse'); sing(ev, c, 'voice', 'melody', [62, 79]); }],
      ['Panic', K.times(Ch, 2), (ev, c) => { stabs(ev, c, 'pad', 'pad', [2, 3, 2, 3, 2, 4], 0.5, 1); dance(ev, c, [4, 10, 12]); strings(ev, c, true); bassL(ev, c, 'pulse'); sing(ev, c, 'voice', 'melody', [67, 84]); }],
      ['Verse', K.times(V, 2), (ev, c) => { stabs(ev, c, 'pad', 'pad', [3, 3, 3, 3, 4], 0.45, 1.2); dance(ev, c); bassL(ev, c, 'pulse'); singE(ev, c, 'voice', 'melody', [62, 79]); }],
      ['Stabs', V, (ev, c) => stabs(ev, c, 'pad', 'pad', [3, 3, 3, 3, 4], 0.4, 1.2)]];
    else if (piece === 'pyramid') plan = [['Piano', K.times(V, 2), (ev, c) => piano(ev, c, [3, 3, 4, 6], 0.5)], ['Verse', K.times(V, 2), (ev, c) => { piano(ev, c, [3, 3, 4, 6], 0.48); singE(ev, c, 'voice', 'melody', [60, 74], true); }],
      ['Strings', K.times(Ch, 2), (ev, c) => { piano(ev, c, [3, 3, 4, 6], 0.48); strings(ev, c, false); singE(ev, c, 'ondes', 'ondes Martenot', [64, 84], true); }],
      ['Drums', K.times(V, 2), (ev, c) => { piano(ev, c, [3, 3, 4, 6], 0.5); strings(ev, c, gloom > 0.4); toms(ev, c, 0.55); bassL(ev, c); singE(ev, c, 'voice', 'melody', [62, 77], true); }],
      ['Float', V, (ev, c) => { piano(ev, c, [3, 3, 4, 6], 0.4); swell(ev, c); }]];
    else if (piece === 'weird') plan = [['Arpeggios', K.times(V, 2), (ev, c) => interlock(ev, c, 1)], ['Verse', K.times(V, 2), (ev, c) => { interlock(ev, c, 0.9); drive(ev, c, 0.7); bassL(ev, c); sing(ev, c, 'voice', 'melody', [62, 77]); }],
      ['Rise', K.times(Ch, 2), (ev, c) => { interlock(ev, c, 1); drive(ev, c, 0.9); strings(ev, c, false); bassL(ev, c, 'pulse'); singE(ev, c, 'voice', 'melody', [66, 81], true); }],
      ['Break', B, (ev, c) => { interlock(ev, c, 0.6); swell(ev, c); }],
      ['Climax', K.times(Ch, 2), (ev, c) => { interlock(ev, c, 1.1); loud(ev, c); drive(ev, c, 1); ev.push([0, 'drums', 49, 2, 0.8, 'drums']); strings(ev, c, true); bassL(ev, c, 'pulse'); singE(ev, c, 'lead', 'lead guitar', [69, 88]); }]];
    else if (piece === 'there') plan = [['Toms', K.times(V, 2), (ev, c) => { toms(ev, c, 0.8); bassL(ev, c); }], ['Verse', K.times(V, 2), (ev, c) => { toms(ev, c, 0.85); bassL(ev, c); pickArp(ev, c, 'gtr', 'guitar', 0.42); sing(ev, c, 'voice', 'melody', [60, 76]); }],
      ['Verse', K.times(Ch, 2), (ev, c) => { toms(ev, c, 0.95); riffBass(ev, c); pickArp(ev, c, 'gtr', 'guitar', 0.45); pickArp(ev, c, 'gtr2', 'second guitar', 0.3, 57); singE(ev, c, 'voice', 'melody', [64, 79], true); }],
      ['Break', B, (ev, c) => { toms(ev, c, 0.5); swell(ev, c); }],
      ['Release', K.times(Ch, 2), (ev, c) => { loud(ev, c); groove(ev, c, 'rock', 1); ev.push([0, 'drums', 49, 2, 0.85, 'drums']); bassL(ev, c, 'pulse'); singE(ev, c, 'lead', 'lead guitar', [69, 88]); }],
      ['Toms', V, (ev, c) => { toms(ev, c, 0.6); pickArp(ev, c, 'gtr', 'guitar', 0.35); }]];
    else plan = [['Interlock', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.45); groove(ev, c, 'busy', 0.8); dance(ev, c, [3, 7, 10, 14, 17, 21, 24]); }], ['Verse', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.42); pickArp(ev, c, 'gtr2', 'second guitar', 0.35, 55); bassL(ev, c); groove(ev, c, 'busy', 0.85); sing(ev, c, 'voice', 'melody'); }],
      ['Swell', K.times(Ch, 2), (ev, c) => { strings(ev, c, false); pickArp(ev, c, 'gtr', 'guitar', 0.42); ep(ev, c); bassL(ev, c); groove(ev, c, 'busy', 0.9); sing(ev, c, 'voice', 'melody', [66, 81], true); }],
      ['Verse', K.times(V, 2), (ev, c) => { pickArp(ev, c, 'gtr', 'guitar', 0.42); pickArp(ev, c, 'gtr2', 'second guitar', 0.35, 55); bassL(ev, c); groove(ev, c, 'busy', 0.85); sing(ev, c, 'voice', 'melody'); }], ['Outro', K.times(B, 2), (ev, c) => { strings(ev, c, true); pickArp(ev, c, 'gtr', 'guitar', 0.38); groove(ev, c, 'busy', 0.6); }]];
    return { title: `${r(R, ['Paranoid', 'Lucky', 'Airbag', 'Reckoner', 'Nude', 'Idioteque', 'Bodysnatch', 'Pyramid', 'Videotape', 'Lift'])} ${r(R, ['Android', 'Song', 'Wolf', 'Light', 'Electioneering', 'Tape', 'Blue', 'Hill'])}`, pieceName: PIECES[piece], keyPc: k, minor: false, beats, sub: 4,
      tempo: { bends: 100, computer: 84, kida: 120, rainbows: 112, amnesiac: 96, idioteque: 136, pyramid: 76, weird: 118, there: 126 }[piece], secs: K.sections(plan, beats) };
  }
  C.register({
    cls: 'RadioheadScore', name: 'algoradiohead', salt: 0x0c0c, seed: 1997, sigKeys: ['piece', 'gloom'],
    defaultsCtl: { piece: 'auto', tempo: 0, gloom: 50 }, build,
    cast: ens => ({ gtr: C.pick(ens, ['guitar', 'rgtr', 'acgtr']), gtr2: C.pick(ens, ['rgtr', 'acgtr', 'guitar']), ac: C.pick(ens, ['acgtr', 'rgtr']), dist: C.pick(ens, ['dgtr', 'lgtr']), lead: C.pick(ens, ['lgtr', 'dgtr']), bass: C.pick(ens, ['ebass', 'moog']),
      pno: C.pick(ens, ['piano', 'rhodes']), drums: C.pick(ens, ['kit']), perc: C.pick(ens, ['kit']), beat: C.pick(ens, ['edrums', 'kit']), str: C.pick(ens, ['vlns', 'strings']), pad: C.pick(ens, ['pad', 'strings']), ep: C.pick(ens, ['rhodes', 'piano']), ondes: C.pick(ens, ['lead', 'soft']), voice: C.pick(ens, ['violin', 'soft', 'lead', 'rhodes']) }),
    instruments: ['guitar', 'rgtr', 'acgtr', 'dgtr', 'lgtr', 'ebass', 'kit', 'edrums', 'vlns', 'violin', 'pad', 'rhodes', 'piano', 'lead', 'soft', 'moog', 'strings'],
    ens: ['guitar', 'rgtr', 'acgtr', 'dgtr', 'lgtr', 'ebass', 'kit', 'edrums', 'vlns', 'violin', 'pad', 'rhodes', 'piano', 'lead'],
    vol: { guitar: 1.28, rgtr: 0.9, acgtr: 0.48, dgtr: 0.32, lgtr: 1.26, ebass: 0.14, kit: 1.98, edrums: 0.55, vlns: 0.5, violin: 1.44, pad: 0.6, rhodes: 0.45, piano: 0.7, lead: 0.5, soft: 0.9, moog: 0.6, strings: 0.8 },
    lead: { parts: ['melody', 'ondes Martenot', 'lead guitar'], inst: 'violin', note: 'the sung line (a violin stands in for the voice)' },
    controls: [
      { type: 'select', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['bends', 'Guitar song'], ['computer', 'Arpeggios'], ['kida', 'Electronic 5/4'], ['rainbows', 'Interlock 7/4'], ['amnesiac', 'Cut-up'], ['idioteque', 'Stabs over a dance kick'], ['pyramid', 'Floating piano'], ['weird', 'Arpeggios in 3 and 5'], ['there', 'Tom groove build']], info: 'Cut-up: a drum loop sliced and reordered under syncopated electric piano. Stabs: chopped chords across a four-on-the-floor kick and rattling hats. Floating piano: chords grouped 3+3+4+6 so the beat floats. Arpeggios in 3 and 5: two guitars cycling against the bar. Tom groove: floor toms in threes, building to a loud release. Guitar song: picked verses, distorted choruses. Arpeggios: guitars and strings over a busy beat. Electronic: a drum machine in 5/4, pads, electric piano and a gliding ondes Martenot. Interlock: two guitars picking against each other in 7/4.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'gloom', label: 'Minor turn', min: 0, max: 100, fmt: x => x + '%', info: 'How often a major chord is swapped for its minor (the IV becomes iv), and whether the strings rub in clusters.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Guitar songs, arpeggios and electronic pieces' : PIECES[s.piece]}: picked chords under a fixed top note, borrowed minor chords, odd meters.`,
    look: { paper: '#0f1418', line: 'rgba(190,220,235,.12)', ink: '#e6f0f4', ink2: 'rgba(230,240,244,.55)', accent: '#ff5a36', inks: ['#ff5a36', '#7ec8e3', '#c7e86a', '#d7d7d7', '#a98bd6'],
      roles: [[['melody', 'ondes Martenot', 'lead guitar'], 'Voice'], [['guitar', 'second guitar', 'acoustic', 'distorted guitar'], 'Guitars'], [['strings', 'pad', 'electric piano', 'piano'], 'Keys and strings'], [['bass'], 'Bass'], [['drums', 'drum machine'], 'Drums']],
      ranges: [[58, 90], [40, 82], [50, 80], [26, 52], [35, 54]], span: 7 },
  });
})();
