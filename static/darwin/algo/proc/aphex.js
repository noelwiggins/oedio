/* AlgoAphex: the ideas of Aphex Twin (Richard D. James, Cornwall, 1991–), made by rule.
   · Ambient works: warm, slightly detuned pads and a soft, simple melody over a gentle machine beat; childlike tunes in
     a hazy room.
   · Drill'n'bass: breakbeats cut into tiny pieces and re-sequenced, snare rolls that speed up into buzzes, the beat
     changing every bar, under a calm, sad melody that ignores the chaos.
   · Piano pieces (Drukqs): a prepared-sounding piano in slow, rippling minor arpeggios, irregular and intimate.
   The drums and synths are modelled electronic voices (his instruments were machines too); the piano is the recorded
   grand. Everything is written by rule from the seed; no track or recording of his is used. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { chord, fold, near, pcs } = C, r = K.r;
  const PIECES = { ambient: 'Ambient work', drill: 'Drill\'n\'bass', piano: 'Piano piece' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const k = r(R, [0, 2, 9, 4, 5]), minor = piece !== 'ambient' || R() < 0.4, chaos = (ctl.chop ?? 60) / 100;
    const prog = () => r(R, minor ? [['i', 'VI', 'III', 'VII'], ['i', 'iv', 'VI', 'V'], ['i', 'VII', 'VI', 'iv'], ['i', 'III', 'iv', 'VI']] : [['I', 'IV', 'vi', 'V'], ['I', 'iii', 'IV', 'I'], ['IV', 'I', 'V', 'vi']]).map(rn => chord(k, minor, rn));
    const A = prog(), B = prog();
    const pads = (ev, c) => c.forEach((ch, bi) => pcs(ch).forEach(p => ev.push([bi * 16, 'pad', fold(near(p, 62), [52, 72]), 16, 0.42, 'pad'])));
    const tune = (ev, c, range) => C.melody(R, K.per(c, 4), { range: range || [69, 86], rhythms: [[4, 4], [2, 2, 4], [8], [4, 2, 2]], rest: 0.2 }).forEach(([t, m, l, v]) => ev.push([t, 'mel', m, l, v * 0.9, 'melody']));
    const soft = (ev, c) => c.forEach((_, bi) => { const t0 = bi * 16; [0, 8].forEach(s => ev.push([t0 + s, 'beat', 36, 1, 0.6, 'beat'])); [4, 12].forEach(s => ev.push([t0 + s, 'beat', 39, 1, 0.4, 'beat'])); for (let s = 2; s < 16; s += 4) ev.push([t0 + s, 'beat', 42, 1, 0.3, 'beat']); });
    // the break: a one-bar pattern of slices (kick, snare, hat) re-sequenced each bar; rolls of 32nds and 64ths
    const chop = (ev, c) => c.forEach((_, bi) => { const t0 = bi * 16, src = [36, 0, 42, 0, 38, 0, 42, 36, 0, 36, 42, 0, 38, 0, 42, 38];
      for (let s = 0; s < 16; s++) { const j = R() < chaos * 0.6 ? Math.floor(R() * 16) : s, m = src[j]; if (m) ev.push([t0 + s, 'beat', m, 1, 0.55 + 0.25 * (m === 38), 'breakbeat']);
        if (R() < chaos * 0.18) { const n = r(R, [2, 4, 4, 8]); for (let x = 0; x < n; x++) ev.push([t0 + s + x / n, 'beat', r(R, [38, 38, 37, 42]), 1 / n, 0.35 + 0.4 * x / n, 'breakbeat']); } } });
    const acid = (ev, c) => c.forEach((ch, bi) => { const b = fold(near(ch.root, 36), [28, 43]); for (let s = 0; s < 16; s += 2) if (R() < 0.7) ev.push([bi * 16 + s, 'bass', b + r(R, [0, 0, 12, 7, 10]), 1.5, 0.6, 'bass']); });
    const ripple = (ev, c) => c.forEach((ch, bi) => { const p = pcs(ch), lo = fold(near(ch.bass, 40), [33, 46]), up = [lo, lo + 7, near(p[1], lo + 15), near(p[0], lo + 19), near(p[2] ?? p[0], lo + 22), near(p[1], lo + 27)];
      let t = 0; for (const m of up.concat(up.slice(1, -1).reverse())) { ev.push([bi * 16 + t, 'pno', m, 4, 0.36 + 0.12 * (t === 0), 'piano']); t += r(R, [1, 1, 1.5, 2]) * (16 / 12); if (t >= 15.5) break; } });
    let plan, tempo;
    if (piece === 'ambient') { tempo = 100; plan = [['Haze', A, (ev, c) => pads(ev, c)], ['Beat', K.times(A, 2), (ev, c) => { pads(ev, c); soft(ev, c); acid(ev, c); }], ['Tune', K.times(A, 2), (ev, c) => { pads(ev, c); soft(ev, c); acid(ev, c); tune(ev, c); }],
      ['Turn', K.times(B, 2), (ev, c) => { pads(ev, c); soft(ev, c); tune(ev, c, [64, 81]); }], ['Tune', K.times(A, 2), (ev, c) => { pads(ev, c); soft(ev, c); acid(ev, c); tune(ev, c); }], ['Haze', A, (ev, c) => pads(ev, c)]]; }
    else if (piece === 'drill') { tempo = 168; plan = [['Melody alone', A, (ev, c) => { pads(ev, c); tune(ev, c); }], ['Breaks', K.times(A, 2), (ev, c) => { chop(ev, c); acid(ev, c); tune(ev, c); }], ['Rolls', K.times(B, 2), (ev, c) => { chop(ev, c); chop(ev, c); acid(ev, c); pads(ev, c); }],
      ['Breaks', K.times(A, 2), (ev, c) => { chop(ev, c); acid(ev, c); tune(ev, c); pads(ev, c); }], ['Melody alone', A, (ev, c) => { pads(ev, c); tune(ev, c); }]]; }
    else { tempo = 72; plan = [['First', K.times(A, 2), (ev, c) => ripple(ev, c)], ['Second', K.times(B, 2), (ev, c) => { ripple(ev, c); C.melody(R, K.per(c, 4), { range: [67, 84], rhythms: [[8], [6, 2], [16]], rest: 0.3 }).forEach(([t, m, l, v]) => ev.push([t, 'pno', m, l, v * 0.75, 'piano melody'])); }], ['First', K.times(A, 2), (ev, c) => ripple(ev, c)]]; }
    return { title: `${r(R, ['Xtal', 'Avril', 'Jynweythek', 'Vordhosbn', 'Tha', 'Heliosphan', 'Flim', 'Rhubarb', 'Girl/Boy', 'Hedphelym'])} ${r(R, ['14th', 'Ylow', 'Song', '#3', 'Ponty', 'Mix', '2', ''])}`.trim(), pieceName: PIECES[piece], keyPc: k, minor, beats: 4, sub: 4,
      tempo, secs: K.sections(plan).map(s => piece === 'piano' ? Object.assign(s, { tempoAt: t => 1 - 0.08 * Math.sin(t / 23) }) : s) };
  }
  C.register({
    cls: 'AphexScore', name: 'algoaphex', salt: 0xafe1, seed: 1992, sigKeys: ['piece', 'chop'],
    defaultsCtl: { piece: 'auto', tempo: 0, chop: 60 }, build,
    cast: ens => ({ pad: C.pick(ens, ['pad', 'strings']), mel: C.pick(ens, ['soft', 'glock', 'lead']), beat: C.pick(ens, ['edrums']), bass: C.pick(ens, ['moog', 'ebass']), pno: C.pick(ens, ['piano', 'upiano']) }),
    instruments: ['pad', 'strings', 'soft', 'glock', 'lead', 'edrums', 'moog', 'ebass', 'piano', 'upiano'], ens: ['pad', 'soft', 'edrums', 'moog', 'piano'],
    vol: { pad: 1, strings: 0.8, soft: 1, glock: 0.6, lead: 0.7, edrums: 0.6, moog: 0.6, ebass: 0.4, piano: 0.9, upiano: 0.7 },
    lead: { parts: ['melody', 'piano melody'], inst: 'soft', note: 'the melody' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['ambient', 'Ambient'], ['drill', 'Drill\'n\'bass'], ['piano', 'Piano']], info: 'Ambient: pads, a soft machine beat, a simple tune. Drill\'n\'bass: breakbeats cut up and re-sequenced every bar, rolls, a calm melody over it. Piano: slow rippling arpeggios, the tempo drifting.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 200, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'chop', label: 'Chop', min: 0, max: 100, fmt: x => x + '%', info: 'How much of each bar\'s break is cut up and moved, and how often a roll breaks out.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Ambient works, drill\'n\'bass and piano pieces' : PIECES[s.piece]}: calm tunes over machines, or over chopped-up breakbeats.`,
    look: { paper: '#0b0b0f', line: 'rgba(200,200,255,.1)', ink: '#eceaff', ink2: 'rgba(236,234,255,.55)', accent: '#9f7aea', inks: ['#9f7aea', '#5ee7df', '#f6ad55', '#e2e8f0'],
      roles: [[['melody', 'piano melody'], 'Melody'], [['pad', 'piano'], 'Pads and piano'], [['bass'], 'Bass'], [['beat', 'breakbeat'], 'Beats']], ranges: [[60, 92], [33, 80], [24, 48], [35, 46]], span: 6 },
  });
})();
