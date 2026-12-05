/* AlgoMingus: the ideas of Charles Mingus (bassist and composer, 1922–1979), made by rule.
   · The Jazz Workshop: a small band taught its parts by ear, so the horns play loose lines that overlap; collective
     improvisation, everyone soloing at once, as in New Orleans and the Holiness churches Mingus heard as a boy.
   · Tempo that moves: a section doubles its speed, then falls back to half; an accelerando into a shout chorus.
   · The bass leads: it walks hard, then breaks into the foreground with its own solo; shouts, hand claps, gospel
     call-and-response between trombone and saxophone.
   · Pieces: a gospel shout (6/8 feel, swinging hard), a slow blues elegy for tenor saxophone, and a fight song with an
     opening bass solo and collective improvisation that speeds up.
   Everything is written by rule from the seed; no composition or recording of his is used. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { chord, fold, near, pcs } = C, r = K.r;
  const PIECES = { gospel: 'Gospel shout', elegy: 'Blues elegy', fight: 'Fight song' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const k = r(R, [5, 10, 3, 0]), minor = piece === 'elegy', loose = (ctl.loose ?? 60) / 100, sw = 0.33;
    const blues = minor ? ['i7', 'iv7', 'i7', 'i7', 'iv7', 'iv7', 'i7', 'bVI7', 'V7', 'bVI7', 'i7', 'V7'] : ['I7', 'IV7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'];
    const dom = (rn) => { const c = chord(k, minor, rn.replace('7', '')); return /^[iv]/.test(rn) ? Object.assign({}, c, { tones: [0, 3, 7, 10] }) : Object.assign({}, c, { tones: [0, 4, 7, 10] }); };
    const B = blues.map(dom), vamp = [dom(minor ? 'i7' : 'I7'), dom(minor ? 'iv7' : 'IV7')];
    const swing = t => (Math.abs(t % 4 - 2) < 1e-6 ? t + 2 * sw : t);   // the off-beat eighth lands two thirds into the beat
    const kit = (ev, c, dens) => c.forEach((_, bi) => { const t0 = bi * 16; [0, 4, 6, 8, 12, 14].forEach(s => ev.push([swing(t0 + s), 'drums', 51, 1, s % 4 ? 0.4 : 0.55, 'drums'])); [4, 12].forEach(s => ev.push([t0 + s, 'drums', 44, 1, 0.45, 'drums']));
      for (let s = 0; s < 16; s += 2) if (R() < 0.12 * dens) ev.push([swing(t0 + s), 'drums', r(R, [38, 38, 36]), 1, 0.35 + 0.4 * R(), 'drums']); if (bi % 4 === 3) ev.push([t0 + 14, 'drums', 38, 1, 0.75, 'drums']); });
    const walk = (ev, c, heavy) => c.forEach((ch, bi) => { const b = fold(near(ch.root, 40), [31, 45]), nx = c[bi + 1] || c[0], nb = fold(near(nx.root, b), [31, 47]);
      [b, b + r(R, [4, 3, 7, 12]), b + 7, nb + (nb > b ? -1 : 1)].forEach((m, j) => ev.push([bi * 16 + j * 4, 'bass', fold(m, [31, 50]), 3.6, (heavy ? 0.85 : 0.72) + 0.06 * (j === 0), 'bass'])); });
    const comp = (ev, c) => c.forEach((ch, bi) => r(R, [[0, 10], [6], [2, 12], [14]]).forEach(s => { const v = [ch.root + ch.tones[1], ch.root + ch.tones[3], ch.root + 14].map(m => fold(m, [55, 74])); v.forEach(m => ev.push([swing(bi * 16 + s), 'pno', m, 2, 0.4, 'piano'])); }));
    const line = (ev, c, role, part, range, dens, vel) => C.melody(R, K.per(c, 4), { range, rhythms: dens > 0.6 ? [[2, 2, 2, 2], [1, 1, 2, 4], [2, 2, 4], [6, 2]] : [[4, 4], [8], [6, 2], [12, 4]], rest: 0.15 + 0.2 * (1 - dens), leap: 0.12 }).forEach(([t, m, l, v]) => {
      const tt = swing(t) + (R() - 0.5) * 0.35 * loose; ev.push([Math.max(0, tt), role, m, l, (vel || 1) * v, part, l >= 6 && R() < 0.3 ? 'gl-1' : R() < 0.1 ? 'gl+1' : undefined]); });
    const shout = (ev, c) => c.forEach((ch, bi) => { if (bi % 2) return; [0, 6].forEach(s => pcs(ch).slice(0, 3).forEach((p, j) => ev.push([swing(bi * 16 + s), ['tpt', 'ten', 'tbn'][j], fold(near(p, [74, 66, 58][j]), [[64, 82], [52, 74], [44, 66]][j]), 3, 0.75, 'shout']))); });
    const call = (ev, c) => c.forEach((ch, bi) => { const who = bi % 2 ? 'ten' : 'tbn', base = bi % 2 ? 66 : 56; [0, 3, 6].forEach((s, j) => ev.push([swing(bi * 16 + s), who, fold(near(ch.root + [0, 3, 5][j] + 12 * (j === 2 && R() < 0.4), base), [base - 8, base + 10]), 2.5, 0.7, bi % 2 ? 'response' : 'call', j === 2 ? 'gl-1' : undefined])); });
    const bassSolo = (ev, c) => C.melody(R, K.per(c, 4), { range: [31, 55], rhythms: [[2, 2, 2, 2], [1, 1, 2], [4, 2, 2], [3, 1, 4]], rest: 0.15, leap: 0.2 }).forEach(([t, m, l, v]) => ev.push([swing(t), 'bass', m, l, 0.85, 'bass solo', R() < 0.2 ? 'gl+1' : undefined]));
    const claps = (ev, c) => c.forEach((_, bi) => [4, 12].forEach(s => ev.push([bi * 16 + s, 'clap', 39, 1, 0.5, 'claps'])));
    let plan, tempo;
    if (piece === 'gospel') { tempo = 160; plan = [['Call and response', K.times(vamp, 2), (ev, c) => { walk(ev, c); kit(ev, c, 0.6); call(ev, c); claps(ev, c); }], ['Head', B, (ev, c) => { walk(ev, c); kit(ev, c, 0.8); comp(ev, c); line(ev, c, 'ten', 'tenor', [56, 76], 0.5); line(ev, c, 'tbn', 'trombone', [46, 64], 0.3, 0.8); }],
      ['Trombone solo', B, (ev, c) => { walk(ev, c); kit(ev, c, 1); comp(ev, c); line(ev, c, 'tbn', 'trombone', [44, 68], 0.7); claps(ev, c); }], ['Collective', B, (ev, c) => { walk(ev, c, true); kit(ev, c, 1.4); line(ev, c, 'tpt', 'trumpet', [62, 82], 0.8); line(ev, c, 'ten', 'tenor', [52, 76], 0.8); line(ev, c, 'tbn', 'trombone', [44, 66], 0.6); claps(ev, c); }],
      ['Shout chorus', B, (ev, c) => { walk(ev, c, true); kit(ev, c, 1.2); shout(ev, c); comp(ev, c); }], ['Call and response', K.times(vamp, 2), (ev, c) => { walk(ev, c); kit(ev, c, 0.6); call(ev, c); claps(ev, c); }]]; }
    else if (piece === 'elegy') { tempo = 58; plan = [['Theme', B, (ev, c) => { walk(ev, c); kit(ev, c, 0.2); comp(ev, c); line(ev, c, 'ten', 'tenor', [53, 74], 0.35); }], ['Tenor', B, (ev, c) => { walk(ev, c); kit(ev, c, 0.3); comp(ev, c); line(ev, c, 'ten', 'tenor', [50, 78], 0.65); }],
      ['Piano', B, (ev, c) => { walk(ev, c); kit(ev, c, 0.2); line(ev, c, 'pno', 'piano solo', [58, 84], 0.6); }], ['Theme', B, (ev, c) => { walk(ev, c); kit(ev, c, 0.2); comp(ev, c); line(ev, c, 'ten', 'tenor', [53, 74], 0.35); line(ev, c, 'tbn', 'trombone', [46, 62], 0.2, 0.6); }]]; }
    else { tempo = 140; plan = [['Bass solo', K.times(vamp, 2), (ev, c) => bassSolo(ev, c)], ['Head', B, (ev, c) => { walk(ev, c); kit(ev, c, 0.8); comp(ev, c); line(ev, c, 'ten', 'tenor', [56, 76], 0.5); line(ev, c, 'tpt', 'trumpet', [62, 80], 0.4, 0.8); }],
      ['Collective, speeding up', K.times(B, 2), (ev, c) => { walk(ev, c, true); kit(ev, c, 1.5); line(ev, c, 'tpt', 'trumpet', [62, 84], 0.9); line(ev, c, 'ten', 'tenor', [52, 78], 0.9); line(ev, c, 'tbn', 'trombone', [44, 68], 0.8); comp(ev, c); }, { tempoAt: t => 1 + 0.5 * Math.min(1, t / 380) * loose }],
      ['Half time', B, (ev, c) => { walk(ev, c); kit(ev, c, 0.4); line(ev, c, 'tbn', 'trombone', [44, 64], 0.4); }, { tf: 0.6 }], ['Head', B, (ev, c) => { walk(ev, c); kit(ev, c, 0.8); comp(ev, c); shout(ev, c); line(ev, c, 'ten', 'tenor', [56, 76], 0.5); }]]; }
    return { title: `${r(R, ['Better Git It', 'Haitian', 'Fables of', 'Pithecanthropus', 'Goodbye', 'Moanin\'', 'Boogie Stop', 'Wednesday Night', 'Hora'])} ${r(R, ['in Your Soul', 'Fight Song', 'Faubus', 'Erectus', 'Pork Pie Hat', 'Shuffle', 'Prayer Meeting', 'Decubitus', 'Blues'])}`, pieceName: PIECES[piece], keyPc: k, minor, beats: 4, sub: 4, tempo, secs: K.sections(plan) };
  }
  C.register({
    cls: 'MingusScore', name: 'algomingus', salt: 0x3141, seed: 1959, sigKeys: ['piece', 'loose'],
    defaultsCtl: { piece: 'auto', tempo: 0, loose: 60 }, build,
    cast: ens => ({ bass: C.pick(ens, ['upright']), drums: C.pick(ens, ['kit']), pno: C.pick(ens, ['piano']), ten: C.pick(ens, ['tenor', 'tenorsax']), tbn: C.pick(ens, ['trombone']), tpt: C.pick(ens, ['trumpet']), clap: C.pick(ens, ['claps', 'edrums']) }),
    instruments: ['upright', 'kit', 'piano', 'tenor', 'trombone', 'trumpet', 'claps'], ens: ['upright', 'kit', 'piano', 'tenor', 'trombone', 'trumpet', 'claps'],
    vol: { upright: 0.25, kit: 2.2, piano: 1.4, tenor: 1.6, trombone: 1.5, trumpet: 1.2, claps: 0.5 },
    lead: { parts: ['tenor', 'bass solo'], inst: 'tenor', note: 'the tenor saxophone' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['gospel', 'Gospel shout'], ['elegy', 'Blues elegy'], ['fight', 'Fight song']], info: 'Gospel shout: trombone and sax in call and response, hand claps, everyone soloing at once, a shout chorus. Blues elegy: a slow minor blues for tenor. Fight song: an opening bass solo, then collective improvisation that speeds up and falls to half time.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 260, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own (which then moves).' },
      { type: 'range', key: 'loose', label: 'Looseness', min: 0, max: 100, fmt: x => x + '%', info: 'How far the horns drift off the beat against each other, and how much the collective section speeds up.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Gospel shouts, elegies and fight songs' : PIECES[s.piece]}: a hard-walking bass, horns in loose overlapping lines, tempos that move.`,
    look: { paper: '#1b1712', line: 'rgba(240,220,190,.12)', ink: '#f2e4cc', ink2: 'rgba(242,228,204,.6)', accent: '#d9822b', inks: ['#d9822b', '#e0c068', '#b0573a', '#8fb3a1', '#c9b08a', '#7a6a58'],
      roles: [[['trumpet', 'shout'], 'Trumpet'], [['tenor', 'response'], 'Tenor'], [['trombone', 'call'], 'Trombone'], [['piano', 'piano solo'], 'Piano'], [['bass', 'bass solo'], 'Bass'], [['drums', 'claps'], 'Drums']],
      ranges: [[58, 86], [48, 80], [40, 70], [52, 88], [28, 58], [35, 54]], span: 7 },
  });
})();
