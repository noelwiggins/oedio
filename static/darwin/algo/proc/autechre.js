/* AlgoAutechre: the ideas of Autechre (Rob Brown and Sean Booth, Rochdale, 1987–), made by rule.
   · Generative rhythm: each drum voice is a Euclidean pattern (k hits spread as evenly as possible over n steps) of its own
     length, so the voices drift against each other and the bar never quite repeats; the patterns mutate a little each bar.
   · Timing that slips: hits pushed or pulled off the grid by small, growing amounts, as if the clock were melting.
   · Harmony from cold, ambiguous chords (stacked fourths, clusters) on pads and a pinging sequencer; a bass that answers the kick.
   · Pieces: a warm early piece (Amber, Tri Repetae), a mutating system (Confield), and a fractured slow piece (Oversteps).
   The voices are modelled electronic ones, as theirs were. Everything is written by rule from the seed. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { fold, near, mk } = C, r = K.r;
  const PIECES = { amber: 'Warm, early', confield: 'Mutating system', oversteps: 'Fractured, slow' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const k = Math.floor(R() * 12), mutate = (ctl.mutate ?? 50) / 100;
    const quart = root => mk(root % 12, [0, 5, 10, 15], root % 12, 'q4', C.MODES.dorian, k), clus = root => mk(root % 12, [0, 2, 3, 7], root % 12, 'cl', C.MODES.aeolian, k);
    const chords = [0, r(R, [5, 3, 8]), r(R, [10, 7, 1]), r(R, [3, 6])].map((x, i) => (piece === 'amber' ? quart : i % 2 ? clus : quart)(k + x));
    // the voices: [key, hits, length, rotation]
    let V = { kick: [36, r(R, [3, 5]), r(R, [16, 13, 15]), 0], snare: [r(R, [38, 39]), r(R, [2, 3]), r(R, [16, 12, 14]), 4], hat: [42, r(R, [7, 9, 11]), r(R, [16, 17, 11]), 0], metal: [37, r(R, [2, 3, 5]), r(R, [7, 9, 10]), 1], tom: [45, r(R, [3, 4]), r(R, [11, 13]), 2] };
    let slip = 0;
    const rhythm = (ev, c) => { let pos = {}; c.forEach((_, bi) => { const t0 = bi * 16;
      if (R() < mutate * 0.5) { const key = r(R, Object.keys(V)), v = V[key].slice(); if (R() < 0.5) v[1] = Math.max(1, Math.min(v[2] - 1, v[1] + r(R, [-1, 1]))); else v[3] = (v[3] + 1) % v[2]; V[key] = v; }
      if (piece !== 'amber') slip = Math.min(0.45, slip + mutate * 0.02 * R());
      for (const [name, [m, h, n, rot]] of Object.entries(V)) { if (piece === 'oversteps' && name === 'hat' && bi % 2) continue; const pat = K.euclid(h, n, rot); pos[name] = pos[name] || 0;
        for (let s = 0; s < 16; s++) { const p = pat[(pos[name] + s) % n]; if (p) { const off = name === 'kick' ? 0 : (R() - 0.5) * slip * 2; ev.push([Math.max(0, t0 + s + off), 'beat', m, 1, (name === 'kick' ? 0.75 : name === 'hat' ? 0.3 + 0.2 * R() : 0.5) * (piece === 'oversteps' ? 0.75 : 1), name === 'kick' ? 'kick' : 'machines']); } }
        pos[name] += 16; } }); };
    const pad = (ev, c) => c.forEach((ch, bi) => ch.tones.forEach(t => ev.push([bi * 16, 'pad', fold(near((ch.root + t) % 12, 60 + t * 0.4), [50, 76]), 16, 0.38, 'pad'])));
    const ping = (ev, c) => { const len = r(R, [5, 7, 9]), cells = K.euclid(r(R, [3, 4]), len, 0); let i = 0; c.forEach((ch, bi) => { for (let s = 0; s < 16; s++, i++) if (cells[i % len]) ev.push([bi * 16 + s, 'ping', fold(near((ch.root + ch.tones[i % ch.tones.length]) % 12, 74), [67, 86]), 1.5, 0.4 + 0.1 * R(), 'sequencer']); }); };
    const bass = (ev, c) => c.forEach((ch, bi) => { const pat = K.euclid(V.kick[1], V.kick[2], V.kick[3]); for (let s = 0; s < 16; s++) if (pat[s % V.kick[2]] && R() < 0.8) ev.push([bi * 16 + s + 0.5, 'bass', fold(near(ch.root, 34), [28, 41]) + r(R, [0, 0, 12, 7]), 1.2, 0.55, 'bass']); });
    const P = n => K.times(chords, n);
    let plan, tempo;
    if (piece === 'amber') { tempo = 104; plan = [['Pad', P(1), pad], ['Pulse', P(2), (ev, c) => { pad(ev, c); rhythm(ev, c); }], ['Sequencer', P(2), (ev, c) => { pad(ev, c); rhythm(ev, c); ping(ev, c); bass(ev, c); }], ['Sequencer', P(2), (ev, c) => { pad(ev, c); rhythm(ev, c); ping(ev, c); bass(ev, c); }], ['Pad', P(1), (ev, c) => { pad(ev, c); ping(ev, c); }]]; }
    else if (piece === 'confield') { tempo = 120; plan = [['System', P(2), (ev, c) => rhythm(ev, c)], ['System grows', P(3), (ev, c) => { rhythm(ev, c); bass(ev, c); ping(ev, c); }], ['System mutates', P(3), (ev, c) => { rhythm(ev, c); bass(ev, c); ping(ev, c); pad(ev, c); }], ['System decays', P(2), (ev, c) => { rhythm(ev, c); ping(ev, c); }]]; }
    else { tempo = 78; plan = [['Shards', P(1), (ev, c) => { ping(ev, c); }], ['Fracture', P(2), (ev, c) => { rhythm(ev, c); pad(ev, c); }], ['Fracture', P(2), (ev, c) => { rhythm(ev, c); pad(ev, c); ping(ev, c); bass(ev, c); }], ['Shards', P(1), (ev, c) => { pad(ev, c); ping(ev, c); }]]; }
    const syl = ['ae', 'kli', 'gan', 'tre', 'ost', 'rae', 'cep', 'drop', 'vi', 'xn', 'pen', 'ula', 'eg', 'bin', 'nil'];
    return { title: [0, 1, 2].map(() => r(R, syl)).join('') + (R() < 0.4 ? ' ' + Math.floor(R() * 90 + 2) : ''), pieceName: PIECES[piece], keyPc: k, minor: true, beats: 4, sub: 4, tempo, secs: K.sections(plan) };
  }
  C.register({
    cls: 'AutechreScore', name: 'algoautechre', salt: 0xae0e, seed: 1995, sigKeys: ['piece', 'mutate'],
    defaultsCtl: { piece: 'auto', tempo: 0, mutate: 50 }, build,
    cast: ens => ({ beat: C.pick(ens, ['edrums']), pad: C.pick(ens, ['pad', 'strings', 'drone']), ping: C.pick(ens, ['seq', 'soft', 'glock']), bass: C.pick(ens, ['moog']) }),
    instruments: ['edrums', 'pad', 'strings', 'drone', 'seq', 'soft', 'glock', 'moog'], ens: ['edrums', 'pad', 'seq', 'moog'],
    vol: { edrums: 0.55, pad: 1, strings: 0.7, drone: 0.8, seq: 0.9, soft: 0.9, glock: 0.5, moog: 0.6 },
    lead: { parts: ['sequencer'], inst: 'seq', note: 'the sequencer' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['amber', 'Warm, early'], ['confield', 'Mutating'], ['oversteps', 'Fractured']], info: 'Warm, early: pads in fourths, a steady euclidean pulse, a pinging sequencer. Mutating: the rhythm system alone, changing every bar, timing slipping off the grid. Fractured: slow, sparse, broken.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'mutate', label: 'Mutation', min: 0, max: 100, fmt: x => x + '%', info: 'How often a drum voice changes its number of hits or rotates, and how far the hits slip off the grid.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Warm, mutating and fractured pieces' : PIECES[s.piece]}: drum voices of different lengths drifting against each other.`,
    look: { paper: '#101010', line: 'rgba(255,255,255,.08)', ink: '#d8d8d8', ink2: 'rgba(216,216,216,.5)', accent: '#ff9f1c', inks: ['#ff9f1c', '#9ad1d4', '#cfcfcf', '#6f6f6f'], font: '"IBM Plex Mono", monospace',
      roles: [[['sequencer'], 'Sequencer'], [['pad'], 'Pad'], [['bass'], 'Bass'], [['kick', 'machines'], 'Machines']], ranges: [[64, 90], [48, 80], [26, 44], [35, 46]], span: 5 },
  });
})();
