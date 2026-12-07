/* The beats family: eleven innovators of dub, hip-hop and electronic dance music, each written by rule from their ideas.
   These are producers' innovations, so the pieces are instrumental: the "samples" they chop and loop are phrases played
   here by recorded instruments (electric piano, strings, horns, vibes) or by drum machines and synthesizers where theirs
   were electronic. No record of theirs is sampled and no voice is imitated. */
(function () {
  'use strict';
  const W = window.World, C = window.Classic, K = window.Rock, { chord, fold, near, pcs } = C, r = W.r;
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));
  const m7 = (root) => C.mk(((root % 12) + 12) % 12, [0, 3, 7, 10, 14], ((root % 12) + 12) % 12, 'm9', C.MODES.dorian, ((root % 12) + 12) % 12);
  const M7 = (root) => C.mk(((root % 12) + 12) % 12, [0, 4, 7, 11, 14], ((root % 12) + 12) % 12, 'maj9', C.MAJ, ((root % 12) + 12) % 12);
  const echo = (ev, e, n, gap, decay) => { for (let i = 1; i <= n; i++) ev.push([e[0] + i * gap, e[1], e[2], e[3], e[4] * Math.pow(decay, i), 'echo', e[6]]); };
  const BOOTH = { paper: '#0b0b0b', line: 'rgba(255,255,255,.08)', ink: '#eaeaea', ink2: 'rgba(234,234,234,.5)', accent: '#39ff14', inks: ['#39ff14', '#ff2079', '#00e5ff', '#ffe600', '#b388ff', '#bdbdbd'] };
  // a chop: a short phrase played on an instrument, cut into slices and re-sequenced (the producer's sampler, by hand)
  function chop(R, chs, who, lo, hi, n) { const src = C.melody(R, per(chs, 4), { range: [lo, hi], rhythms: [[2, 2], [1, 1, 2], [4], [3, 1]] }); const slices = []; for (let i = 0; i < (n || 8); i++) slices.push(src[Math.floor(R() * src.length)]); return slices; }
  const sliceOut = (ev, slices, t0, bars, who, part, grid, o) => { o = o || {}; for (let b = 0; b < bars; b++) grid.forEach((s, i) => { const sl = slices[(i + b * (o.rotate || 0)) % slices.length]; const c = o.chord && o.chord(b); if (c) pcs(c).slice(0, 3).forEach(p => ev.push([t0 + b * 16 + s + (o.late ? o.late() : 0), who, fold(p + 60, [52, 76]), o.len || 2, (o.vel || 0.45), part])); else ev.push([t0 + b * 16 + s + (o.late ? o.late() : 0), who, sl[1], o.len || 2, sl[3] * (o.vel || 0.8), part]); }); };

  // ── King Tubby ──
  W.def({ after: true, cls: 'TubbyScore', name: 'algotubby', salt: 0x7bb1, seed: 1975, idea: 'dub: a reggae rhythm track remixed live at the mixing desk as an instrument: instruments dropped out and thrown back in, a single snare hit sent into an echo that repeats and fades, the spring reverb shaken, the bass left alone.',
    describeAll: 'Dub versions', pieces: { dub: 'Dub version (rhythm remixed)', melodica: 'Melodica version' },
    knob: { key: 'echo', label: 'Echo', info: 'How often the engineer throws a hit into the echo, and how long it repeats.', def: 60 },
    instruments: ['kit', 'ebass', 'rgtr', 'organ', 'melodica', 'trumpet', 'trombone', 'objects', 'piano'], cast: { drums: ['kit'], bass: ['ebass'], skank: ['rgtr'], organ: ['organ'], melodica: ['melodica'], tpt: ['trumpet'], tbn: ['trombone'], spring: ['objects'], piano: ['piano'] },
    vol: { kit: 1.5, ebass: 0.3, rgtr: 0.9, organ: 0.6, melodica: 0.9, trumpet: 0.9, trombone: 0.8, objects: 0.5, piano: 0.8 }, lead: { parts: ['melodica', 'horns'], inst: 'melodica', note: 'the melodica and horns' },
    roles: [[['melodica', 'horns'], 'Melodica and horns'], [['skank', 'bubble', 'echo'], 'Guitar, organ, echo'], [['bass'], 'Bass'], [['drums', 'spring'], 'Drums and spring reverb']], ranges: [[55, 86], [48, 80], [24, 52], [35, 54]], look: { paper: '#0c1a0c', line: 'rgba(120,255,120,.1)', ink: '#e6ffe6', ink2: 'rgba(230,255,230,.5)', accent: '#ffd700', inks: ['#ffd700', '#ff3b3b', '#2ecc71', '#e6ffe6'] },
    build(R, piece, k) {
      const key = r(R, [7, 9, 2, 4]), i = chord(key, true, 'i'), iv = chord(key, true, 'iv'), prog = [i, i, iv, i], P = K.times(prog, 2);
      const riddim = { drums: true, bass: true, skank: true, organ: true, horns: piece === 'melodica' };
      const bassLine = [[0, 0, 3], [4, 7, 1], [6, 10, 1], [8, 12, 2], [11, 10, 1], [12, 7, 3]];
      const mix = (ev, chs, on) => chs.forEach((c, b) => { const t0 = b * 16;
        if (on.drums) { ev.push([t0 + 8, 'drums', 36, 1, 0.85, 'drums']); const sn = [t0 + 8, 'drums', 37, 1, 0.8, 'drums']; ev.push(sn); if (R() < 0.3 * k) echo(ev, sn, 5, 3, 0.6); for (let s = 0; s < 16; s += 2) ev.push([t0 + s + (s % 4 === 2 ? 0.67 : 0), 'drums', 42, 1, 0.3, 'drums']); }
        if (on.bass) bassLine.forEach(([s, x, l]) => ev.push([t0 + s, 'bass', fold(c.root + 36 + x, [28, 52]), l, 0.8, 'bass']));
        if (on.skank) [4, 12].forEach(s => { const e = [t0 + s, 'skank', 0, 0.5, 0.5, 'skank']; K.gvoice(c, 55).slice(1, 4).forEach(m => { const x = e.slice(); x[2] = m; ev.push(x); if (R() < 0.2 * k) echo(ev, x, 4, 1.5, 0.55); }); });
        if (on.organ) [2, 6, 10, 14].forEach(s => pcs(c).forEach(p => ev.push([t0 + s, 'organ', fold(p + 60, [55, 70]), 1, 0.3, 'bubble'])));
      });
      const melodica = (ev, chs) => C.melody(R, per(chs, 4), { range: [62, 81], rhythms: [[4, 4], [2, 2, 4], [6, 2], [8]] }).forEach(([t, m, l, v]) => { const e = [t, 'melodica', m, l, v, 'melodica', l >= 4 && R() < 0.3 ? 'gl-1' : undefined]; ev.push(e); if (R() < 0.25 * k) echo(ev, e, 3, 3, 0.5); });
      const spring = (ev, t) => ev.push([t, 'spring', r(R, [46, 48, 45]), 3, 0.5, 'spring']);
      const drops = () => { const on = Object.assign({}, riddim); for (const key2 of ['drums', 'skank', 'organ', 'horns']) if (R() < 0.45) on[key2] = false; on.bass = R() < 0.85; return on; };
      // each section: the riddim bar by bar, each bar mixed (instruments in or out) by the engineer
      const S = (label, mixFor, extra) => { const ev = []; P.forEach((c, b) => { const tmp = []; mix(tmp, [c], mixFor(b)); tmp.forEach(e => ev.push([e[0] + b * 16].concat(e.slice(1)))); }); if (extra) extra(ev); return { name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: P.length, chords: per(P, 4), events: ev }; };
      const throws = ev => { for (let b = 0; b < P.length; b++) if (R() < k) { const e = [b * 16 + 12, 'drums', 38, 1, 0.8, 'drums']; ev.push(e); echo(ev, e, 6, 2, 0.65); } };
      const mel = piece === 'melodica';
      return { title: r(R, ['King Tubby Meets', 'Dub of', 'Rockers', 'Satta', 'Dub Fi']) + ' ' + r(R, ['the Rockers Uptown', 'Rightful', 'Dub', 'Massagana', 'Gwan']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: 74,
        secs: [S('The riddim (as recorded)', () => riddim, ev => { if (mel) melodica(ev, P); }), S('Dub: drums and bass alone', () => ({ drums: true, bass: true }), ev => spring(ev, 0)),
          S('Echo throws', () => drops(), ev => { throws(ev); spring(ev, 64); }), S('Version', () => drops(), ev => { if (mel) melodica(ev, P); else P.forEach((c, b) => b % 4 === 0 && [['tpt', 12], ['tbn', 7]].forEach(([w, x]) => { const e = [b * 16 + 2, w, fold(c.root + 60 + x, [55, 79]), 4, 0.6, 'horns']; ev.push(e); echo(ev, e, 3, 3, 0.5); })); }),
          S('Bass alone, then all', b => (b < 4 ? { bass: true } : riddim), ev => spring(ev, 63))] };
    } });

  // ── Lee "Scratch" Perry ──
  W.def({ after: true, cls: 'PerryScore', name: 'algoperry', salt: 0x5c7a, seed: 1976, idea: 'psychedelic dub from the Black Ark: a slow, hazy rhythm thickened with layers of odd percussion and found sounds, everything swimming in echo and phasing, sounds that seem to come from another room.',
    describeAll: 'Black Ark productions', pieces: { ark: 'Black Ark haze', upsetter: 'Upsetter instrumental (organ lead)' },
    knob: { key: 'haze', label: 'Haze', info: 'How many odd percussion layers and how much echo smear.', def: 70 },
    instruments: ['kit', 'ebass', 'rgtr', 'organ', 'hand', 'objects', 'afro', 'piano', 'flute', 'harmon'], cast: { drums: ['kit'], bass: ['ebass'], skank: ['rgtr'], organ: ['organ'], hand: ['hand'], obj: ['objects'], perc: ['afro'], piano: ['piano'], fl: ['flute'], voice: ['harmon'] },
    vol: { kit: 1.4, ebass: 0.3, rgtr: 0.9, organ: 0.7, hand: 1, objects: 0.5, afro: 1, piano: 0.7, flute: 0.9, harmon: 0.9 }, lead: { parts: ['organ lead'], inst: 'organ', note: 'the organ lead' },
    roles: [[['organ lead', 'flute'], 'Leads'], [['skank', 'echo'], 'Guitar and echo'], [['bass'], 'Bass'], [['drums', 'percussion'], 'Drums and odd percussion']], ranges: [[55, 88], [48, 80], [24, 52], [35, 80]], look: { paper: '#120a06', line: 'rgba(255,190,120,.1)', ink: '#ffe9d6', ink2: 'rgba(255,233,214,.5)', accent: '#ff6b35', inks: ['#ff6b35', '#f7c59f', '#2ec4b6', '#efefd0'] },
    build(R, piece, k) {
      const key = r(R, [9, 2, 7]), i = chord(key, true, 'i'), VII = chord(key, false, 'bVII'), P = K.times([i, i, VII, i], 3);
      const base = (ev) => P.forEach((c, b) => { const t0 = b * 16; ev.push([t0 + 8, 'drums', 36, 1, 0.8, 'drums']); ev.push([t0 + 8, 'drums', 37, 1, 0.7, 'drums']); for (let s = 0; s < 16; s += 2) ev.push([t0 + s + 0.5, 'drums', 42, 1, 0.25, 'drums']); [[0, 0, 4], [6, 7, 2], [10, 10, 2], [12, 7, 4]].forEach(([s, x, l]) => ev.push([t0 + s, 'bass', fold(c.root + 36 + x, [28, 52]), l, 0.75, 'bass'])); [4, 12].forEach(s => K.gvoice(c, 55).slice(1, 4).forEach(m => { const e = [t0 + s, 'skank', m, 0.5, 0.45, 'skank']; ev.push(e); echo(ev, e, 3, 1.5, 0.5); })); });
      const odd = (ev, L) => { const layers = 1 + Math.round(4 * k); for (let j = 0; j < layers; j++) { const who = r(R, ['hand', 'perc', 'obj']), key2 = who === 'obj' ? r(R, [36, 37, 42, 44, 39]) : r(R, [60, 62, 64, 70, 72, 75, 69]), len = r(R, [3, 5, 6, 7]); for (let t = j; t < L; t += len) { const e = [t, who, key2, 1, 0.35, 'percussion']; ev.push(e); if (R() < k * 0.4) echo(ev, e, 3, 0.75, 0.55); } } };
      const organ = (ev) => C.melody(R, per(P, 4), { range: [60, 84], rhythms: [[4, 4], [2, 2, 4], [8]] }).forEach(([t, m, l, v]) => { const e = [t, 'organ', m, l, v, 'organ lead']; ev.push(e); if (R() < 0.3) echo(ev, e, 2, 3, 0.5); });
      const S = (label, f) => { const ev = []; f(ev); return { name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: P.length, chords: per(P, 4), events: ev }; };
      return { title: r(R, ['Super Ape', 'Return of the Super Ape', 'Party Time', 'Blackboard Jungle', 'Dreadlocks in Moonlight', 'Croaking Lizard']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: 68,
        secs: [S('The rhythm', ev => { base(ev); }), S('Haze (percussion layers)', ev => { base(ev); odd(ev, P.length * 16); }), S(piece === 'upsetter' ? 'Organ lead' : 'Flute in the distance', ev => { base(ev); odd(ev, P.length * 16); if (piece === 'upsetter') organ(ev); else C.melody(R, per(P, 4), { range: [70, 88], rhythms: [[8], [4, 4]] }).forEach(([t, m, l, v]) => { const e = [t, 'fl', m, l, v * 0.6, 'flute']; ev.push(e); echo(ev, e, 3, 3, 0.5); }); }), S('Dub out', ev => { P.forEach((c, b) => { if (b % 2) return; [[0, 0, 4], [12, 7, 4]].forEach(([s, x, l]) => ev.push([b * 16 + s, 'bass', fold(c.root + 36 + x, [28, 52]), l, 0.75, 'bass'])); }); odd(ev, P.length * 16); })] };
    } });

  // ── Public Enemy & The Bomb Squad ──
  W.def({ after: true, cls: 'BombSquadScore', name: 'algobombsquad', salt: 0xb0b5, seed: 1988, idea: 'dense sample-based composition: dozens of fragments stacked at once (sirens, horn stabs, guitar squeals, a funk break, a scratched noise, bass), each looping at its own length, so the track is a storm that never quite repeats.',
    describeAll: 'Walls of samples', pieces: { siren: 'Siren and break', stab: 'Horn stabs and noise' },
    knob: { key: 'density', label: 'Density', info: 'How many layers are stacked at once.', def: 70 },
    instruments: ['kit', 'edrums', 'objects', 'trumpet', 'trombone', 'tenor', 'dgtr', 'lead', 'moog', 'piano', 'hand'], cast: { drums: ['kit'], machine: ['edrums'], obj: ['objects'], tpt: ['trumpet'], tbn: ['trombone'], sax: ['tenor'], squeal: ['dgtr'], noise: ['lead'], bass: ['moog'], piano: ['piano'], hand: ['hand'] },
    vol: { kit: 1.5, edrums: 0.7, objects: 0.8, trumpet: 0.9, trombone: 0.9, tenor: 0.9, dgtr: 0.6, lead: 0.5, moog: 0.8, piano: 0.7, hand: 0.8 }, lead: { parts: ['stabs', 'squeal'], inst: 'trumpet', note: 'the stabs' },
    roles: [[['stabs', 'squeal', 'sirens'], 'Stabs, squeals, sirens'], [['noise', 'loops'], 'Noise and loops'], [['bass'], 'Bass'], [['break', '808'], 'Break and drum machine']], ranges: [[36, 96], [36, 96], [24, 50], [35, 80]], look: { paper: '#000000', line: 'rgba(255,255,255,.12)', ink: '#ffffff', ink2: 'rgba(255,255,255,.55)', accent: '#ff1f1f', inks: ['#ff1f1f', '#ffffff', '#ffd400', '#00b4ff', '#888888'] },
    build(R, piece, k) {
      const key = r(R, [9, 4, 7]);
      const brk = (ev, L) => { for (let t = 0; t < L; t += 16) { [0, 10, 11].forEach(s => ev.push([t + s, 'drums', 36, 1, 0.9, 'break'])); [4, 12].forEach(s => ev.push([t + s, 'drums', 38, 1, 0.9, 'break'])); for (let s = 0; s < 16; s += 2) ev.push([t + s, 'drums', 42, 1, 0.4, 'break']); ev.push([t + 7, 'drums', 38, 1, 0.3, 'break']); } };
      const loops = (ev, L, n) => { const pool = [['obj', [49, 50, 51, 52], 'sirens', 16, 12], ['tpt', [key + 72, key + 75], 'stabs', 1, 7], ['tbn', [key + 60, key + 66], 'stabs', 1, 9], ['squeal', [key + 76, key + 82], 'squeal', 3, 11], ['noise', [70, 84, 90], 'noise', 2, 13], ['hand', [70, 71, 64], 'loops', 1, 5], ['machine', [39, 37], 'loops', 1, 3], ['piano', [key + 36, key + 37], 'loops', 2, 17], ['obj', [39, 41, 43], 'noise', 2, 6]];
        for (let j = 0; j < n; j++) { const [who, keys, part, len, cyc] = pool[j % pool.length]; for (let t = j % 4; t < L; t += cyc) ev.push([t, who, r(R, keys), len, 0.55 + 0.25 * R(), part, part === 'noise' || part === 'squeal' ? 'gl' + r(R, ['-12', '+7', '-5', '+24']) : undefined]); } };
      const bass = (ev, L) => { for (let t = 0; t < L; t += 16) [[0, 0, 3], [6, 0, 1], [8, 3, 2], [11, 0, 1], [14, -2, 2]].forEach(([s, x, l]) => ev.push([t + s, 'bass', key + 24 + x, l, 0.8, 'bass'])); };
      const n = 3 + Math.round(6 * k);
      return { title: r(R, ['Rebel Without a Pause', 'Bring the Noise', 'Night of the Living Baseheads', 'Fight the Power', 'Welcome to the Terrordome', 'Brothers Gonna Work It Out']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: piece === 'siren' ? 108 : 104,
        secs: W.secs([['Siren', 2, (ev, L) => { ev.push([0, 'obj', 49, 16, 0.7, 'sirens']); ev.push([16, 'obj', 51, 16, 0.7, 'sirens']); }], ['Break and bass', 4, (ev, L) => { brk(ev, L); bass(ev, L); }], ['The storm', 16, (ev, L) => { brk(ev, L); bass(ev, L); loops(ev, L, n); }], ['Break down', 4, (ev, L) => { brk(ev, L); loops(ev, L, 2); }], ['The storm again', 16, (ev, L) => { brk(ev, L); bass(ev, L); loops(ev, L, n + 1); }]], 4, 4, W.field(key, C.NMIN)) };
    } });

  // ── J Dilla ──
  // ── the MPC: the hip-hop producer's sequencer, shared by the beat engines ──
  // Pads play 16-step patterns written as letters (X accent, x hit, g ghost, r a roll of 32nds, . rest). Each pad has its
  // own swing (the MPC's 50–75%: how late the second sixteenth of each eighth falls), its own lean (a kick pushed early, a
  // snare dragged late) and a drunk amount (hand-played looseness). Bars vary: a kick that wanders a step, a fill on the
  // fourth bar, a bar with the kick dropped out. Chops are slices of a "record" (chords with a top line, played on an
  // instrument) re-triggered on a grid like a sampler's pads, each slice cutting the last one off (a choke), with stutters.
  const VEL = { X: 0.95, x: 0.74, g: 0.3, r: 0.5 };
  const PATS = {
    boom:   { k: 'X.....x...X.....', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.' },
    ummah:  { k: 'X.......x.X.....', s: '....x.......x...', h: 'x.xgx.xgx.xgx.xg', rim: true },
    slum:   { k: 'X......x..X..x..', s: '....X.......X..g', h: 'x.xgx.x.xgx.x.xg', o: '..............x.', clap: true },
    drunk:  { k: 'X.x.......X.x...', s: '....X.....g.X...', h: 'xgx.xgx.xgx.xgx.' },
    live:   { k: 'X......x.x......', s: '..g.X..g..g.X.g.', h: 'x.x.x.x.x.x.x.xr' },
    detroit:{ k: 'X..x..X...x..x..', s: '....X.......X...', h: 'xxxxxxxxxxxxxxxx', clap: true },
    ruff:   { k: 'X.X.....X.......', s: '....X.......X...', h: '..x...x...x...x.' },
    donut:  { k: 'X.....X.X.......', s: '....X..g....X...', h: 'x.x.x.x.x.x.x.x.', o: '......x.......x.' },
  };
  function mpc(ev, R, o) {
    const pat = o.pat, bars = o.bars, t0 = o.t0 || 0, sw = ((o.swing ?? 0.58) - 0.5) * 2, dr = o.drunk ?? 0.5, lean = Object.assign({ k: -0.12, s: 0.22, h: 0.06, o: 0.06 }, o.lean || {});
    const pads = Object.assign({ k: [o.who, 36], s: [o.who, o.snare || (pat.rim ? 37 : 38)], h: [o.who, 42], o: [o.who, 46] }, o.pads || {});
    for (let b = 0; b < bars; b++) {
      const fill = b % 4 === 3 && R() < 0.7, noKick = o.drop && R() < 0.12;
      for (const pad of ['k', 's', 'h', 'o']) {
        let line = pat[pad]; if (!line) continue;
        if (pad === 'k' && noKick) continue;
        if (pad === 'k' && R() < 0.3) { const a = line.split(''), i = a.findIndex((c, q) => q > 4 && c !== '.'); if (i > 0 && a[i + 1] === '.') { a[i + 1] = a[i]; a[i] = '.'; } line = a.join(''); }
        if (pad === 's' && fill) line = line.slice(0, 12) + r(R, ['gXgr', '.gXg', 'X.rr', 'g.gX']);
        for (let st = 0; st < 16; st++) { const c = line[st]; if (c === '.') continue;
          const t = t0 + b * 16 + st + (st % 2 ? sw : 0) + lean[pad] * dr + (R() - 0.5) * 0.3 * dr * (pad === 'h' ? 1.4 : 1);
          const v = VEL[c] * (0.88 + 0.24 * R()) * (pad === 'h' && st % 4 === 2 ? 1.1 : 1);
          if (c === 'r') { for (let q = 0; q < 2; q++) ev.push([Math.max(0, t + q / 2), pads[pad][0], pads[pad][1], 0.5, v * (0.7 + 0.3 * q), 'drums']); continue; }
          ev.push([Math.max(0, t), pads[pad][0], pads[pad][1], 1, v, 'drums']);
          if (pad === 'h' && o.repeat && R() < o.repeat) ev.push([Math.max(0, t + 0.5), pads[pad][0], pads[pad][1], 0.5, v * 0.6, 'drums']);
        }
        if (pad === 's' && pat.clap && o.clapWho) for (const st of [4, 12]) ev.push([t0 + b * 16 + st + lean.s * dr * 1.3, o.clapWho[0], o.clapWho[1], 1, 0.6, 'drums']);
      }
    }
  }
  // a "record" to chop: a progression voiced as chords with a top line, cut into slices (chord + one top note each)
  function record(R, chs, lo) { const out = []; chs.forEach(c => { const v = pcs(c).slice(0, 4).map(p => fold(p + 60, [lo || 55, (lo || 55) + 14])).sort((a, b) => a - b); const top = fold(near(r(R, pcs(c)), 74), [67, 81]); out.push({ notes: v.concat([top]), root: c.root }, { notes: v.slice(1).concat([fold(top + r(R, [2, -1, 3, -2]), [66, 82])]), root: c.root }); }); return out; }
  // play slices on a grid: the letters 0-9 pick a slice, '*' stutters the last one, '.' lets it ring; each cuts off the last
  function pads(ev, R, sl, grid, o) {
    for (let b = 0; b < o.bars; b++) { const g = typeof grid === 'function' ? grid(b) : grid; let last = null, lastT = 0;
      const hits = []; for (let st = 0; st < 16; st++) { const c = g[st]; if (c === '.' || c === undefined) continue; hits.push([st, c]); }
      hits.forEach(([st, c], i) => { const next = i + 1 < hits.length ? hits[i + 1][0] : 16, len = Math.max(0.5, next - st);
        const idx = c === '*' ? last : (+c + (o.rotate ? b * o.rotate : 0)) % sl.length; if (idx === null) return; last = idx;
        const t = (o.t0 || 0) + b * 16 + st + (o.late ? o.late() : 0);
        sl[idx].notes.forEach((m, q) => ev.push([t + q * 0.03, o.who, m, c === '*' ? 0.5 : len * (o.hold ?? 0.95), (c === '*' ? 0.55 : 0.8) * (o.vel || 0.5) * (q === sl[idx].notes.length - 1 ? 1.15 : 0.9), o.part || 'chop']));
        if (o.bass && c !== '*') o.bass(t, sl[idx], len); });
    }
  }

  // ── J Dilla ──
  W.def({ after: true, cls: 'DillaScore', name: 'algodilla', salt: 0xd111, seed: 2006, idea: 'microtiming: drums played by hand on an MPC without quantizing, so the kick lands early, the snare drags late and the hats lean, a "drunk" feel; soul records chopped into slices and played back on the pads; basslines that lock to the kick; and a sound that changed across ten years, from soft Ummah loops to Detroit electronics to the short, restless beats of Donuts.',
    describeAll: 'Beats from every era', pieces: { ummah: 'The Ummah (soft electric piano, 1996)', slum: 'Fantastic Vol. 2 (drunk loop, 2000)', soulquarians: 'Soulquarians (live drums, horns, 2000)', welcome: 'Welcome 2 Detroit (electronic, 2001)', ruff: 'Ruff Draft (raw two-bar loop, 2003)', donuts: 'Donuts (a run of short beats, 2006)' },
    knob: { key: 'drunk', label: 'Drunk', info: 'How far the drums lean off the grid (early kicks, late snares, wandering hats) and how loose the chops sit.', def: 70 },
    instruments: ['edrums', 'kit', 'rhodes', 'moog', 'vlns', 'piano', 'vibes', 'harmon', 'strings', 'seq', 'ebass', 'upright', 'trumpet', 'charp', 'perc'],
    ens: ['edrums', 'kit', 'rhodes', 'moog', 'vlns', 'piano', 'vibes', 'harmon', 'strings', 'seq', 'ebass', 'upright', 'trumpet', 'charp', 'perc'],
    cast: { mpc: ['edrums'], kit: ['kit'], ep: ['rhodes'], bass: ['moog'], ebass: ['ebass', 'moog'], up: ['upright', 'moog'], str: ['vlns'], sm: ['strings', 'vlns'], piano: ['piano'], vib: ['vibes'], horn: ['harmon'], tpt: ['trumpet', 'harmon'], harp: ['charp', 'piano'], seq: ['seq'], perc: ['perc'] },
    vol: { edrums: 0.9, kit: 1.2, rhodes: 0.9, moog: 0.8, vlns: 0.5, piano: 0.8, vibes: 0.8, harmon: 0.8, strings: 0.7, seq: 0.6, ebass: 0.9, upright: 0.9, trumpet: 0.6, charp: 0.8, perc: 0.7 }, lead: { parts: ['chop'], inst: 'rhodes', note: 'the chopped phrase' },
    roles: [[['chop', 'horns'], 'Chopped record'], [['pad'], 'Strings and pad'], [['bass'], 'Bass'], [['drums'], 'Drums (unquantized)']], ranges: [[48, 88], [48, 84], [24, 52], [35, 54]], look: { paper: '#1a120b', line: 'rgba(255,220,160,.1)', ink: '#f8e7cf', ink2: 'rgba(248,231,207,.5)', accent: '#e9a03b', inks: ['#e9a03b', '#c0d6df', '#6e7e85', '#f8e7cf'] },
    build(R, piece, k) {
      const off = () => (R() - 0.5) * 0.5 * k, key = r(R, [2, 5, 9, 0, 7, 10]);
      const progs = { ummah: () => [M7(key), m7(key + 2), m7(key + 4), M7(key + 5)], slum: () => [m7(key), M7(key + 3), m7(key + 5), M7(key + 8)], soulquarians: () => [m7(key), m7(key + 5), M7(key + 10), M7(key + 3)],
        welcome: () => [m7(key), m7(key + 3)], ruff: () => [m7(key), M7(key + 8)], donuts: () => r(R, [[m7(key), M7(key + 3)], [M7(key), m7(key + 4), M7(key + 5), m7(key + 7)], [m7(key), m7(key + 10), M7(key + 8), M7(key + 7)]]) };
      const GRIDS = ['0..1..2...3..1..', '0...1.2...0...3.', '0.....1.2.....3.', '0..*1..*2..*3...', '01..2...0..1..3.', '0.1.0.2.0.1.0.3.', '0.......1...2.3.', '0..0..1...2.2..3'];
      // one beat: drums on the MPC, a chopped record, a bass on the kick, extras by era
      const beat = (label, era, bars, who, opt) => { opt = opt || {}; const chs = progs[era](), P = K.times(chs, Math.max(1, bars / chs.length)).slice(0, bars), sl = record(R, chs, opt.lo || 55), ev = [];
        const E = { ummah: { pat: PATS.ummah, swing: 0.6, d: 'mpc', bassWho: 'up' }, slum: { pat: PATS.slum, swing: 0.62, d: 'mpc', bassWho: 'bass', clap: true }, soulquarians: { pat: PATS.live, swing: 0.6, d: 'kit', bassWho: 'ebass' },
          welcome: { pat: PATS.detroit, swing: 0.52, d: 'mpc', bassWho: 'bass', clap: true }, ruff: { pat: PATS.ruff, swing: 0.56, d: 'mpc', bassWho: 'bass' }, donuts: { pat: r(R, [PATS.donut, PATS.boom, PATS.drunk, PATS.slum]), swing: r(R, [0.54, 0.6, 0.66]), d: 'mpc', bassWho: 'bass' } }[era];
        const drunkLean = { ummah: { k: -0.06, s: 0.12 }, slum: { k: -0.2, s: 0.32, h: 0.1 }, soulquarians: { k: -0.05, s: 0.35 }, welcome: { k: 0, s: 0.05, h: 0 }, ruff: { k: -0.15, s: 0.25 }, donuts: { k: -0.18, s: 0.28 } }[era];
        if (!opt.noDrums) mpc(ev, R, { pat: E.pat, bars, who: E.d, swing: E.swing, drunk: k, lean: drunkLean, drop: true, repeat: era === 'welcome' ? 0.15 : 0.05, clapWho: E.clap ? ['mpc', 39] : null });
        const grid = opt.grid || r(R, GRIDS), grid2 = r(R, GRIDS);
        const bassOn = era !== 'donuts' || R() < 0.7;
        pads(ev, R, sl, b => (b % 4 === 3 && R() < 0.5 ? grid2 : grid), { bars, who, vel: opt.vel || 0.5, late: () => off() * 0.25, rotate: era === 'donuts' ? 1 : 0, hold: era === 'welcome' ? 0.5 : 0.95,
          bass: bassOn ? (t, s, len) => ev.push([t + off() * 0.2, E.bassWho, fold(s.root + 36, [28, 47]), Math.min(len, era === 'ummah' ? 4 : 2.5), 0.72, 'bass']) : null });
        if (era === 'ummah' || era === 'soulquarians') P.forEach((c, i) => pcs(c).slice(1, 4).forEach(p => ev.push([i * 16, era === 'ummah' ? 'vib' : 'str', fold(p + 60, [62, 79]), era === 'ummah' ? 3 : 16, era === 'ummah' ? 0.3 : 0.22, 'pad', era === 'ummah' ? undefined : 'swell'])));
        if (era === 'soulquarians') P.forEach((c, i) => { if (i % 2) [[4, 2], [7, 1], [10, 4]].forEach(([s, l]) => pcs(c).slice(1, 3).forEach(p => ev.push([i * 16 + s + 0.3 * k, 'tpt', fold(p + 60, [60, 76]), l, 0.45, 'horns']))); });
        if (era === 'welcome') P.forEach((c, i) => { const ns = pcs(c); for (let s = 0; s < 16; s += 2) ev.push([i * 16 + s, 'seq', fold(ns[(s / 2) % ns.length] + 72, [62, 84]), 1, s % 8 === 0 ? 0.5 : 0.35, 'pad']); });
        if (era === 'slum' || era === 'donuts') for (let b = 0; b < bars; b++) if (R() < 0.4) ev.push([b * 16 + r(R, [6, 10, 14]), 'perc', r(R, [70, 68, 64]), 1, 0.35, 'drums']);
        return { name: label.toLowerCase().replace(/\W+/g, '-'), label, bars, chords: per(P, 4), events: ev, keyPc: key };
      };
      const W2 = { ep: 'electric piano', vib: 'vibraphone', piano: 'piano', harp: 'harp', sm: 'string machine', str: 'strings', horn: 'muted horn', tpt: 'trumpet' };
      if (piece === 'donuts') { const n = 7 + Math.floor(R() * 3), whos = ['ep', 'vib', 'piano', 'harp', 'sm', 'horn', 'str', 'tpt'];
        return { title: 'Donuts-style: ' + r(R, ['Workinonit', 'Waves', 'Light It Up', 'Time: The Donut of the Heart', 'Don\'t Cry', 'Last Donut of the Night', 'Stop!', 'Two Can Win']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: r(R, [88, 92, 96]),
          secs: Array.from({ length: n }, (_, i) => { const w = whos[(i * 3 + Math.floor(R() * 2)) % whos.length]; return beat(`Beat ${i + 1} (${W2[w]})`, 'donuts', r(R, [2, 4, 4, 6]), w, { lo: r(R, [52, 55, 58]) }); }) }; }
      const T = { ummah: [88, ['Runnin\'', 'Stakes Is High', 'Find a Way', 'Got \'Til It\'s Gone', 'Drop']], slum: [86, ['Fall in Love', 'Players', 'Climax', 'Get Dis Money', 'Raise It Up']], soulquarians: [84, ['The Light', 'Didn\'t Cry', 'Feel So Good', 'Untitled']],
        welcome: [100, ['Pause', 'Rico Suave Bossa Nova', 'B.B.E.', 'African Rhythms']], ruff: [90, ['Make\'em NV', 'Nothing Like This', 'Shake It Down', 'Wild']] }[piece];
      const lead = { ummah: 'ep', slum: 'ep', soulquarians: 'ep', welcome: 'sm', ruff: 'piano' }[piece], alt = { ummah: 'vib', slum: 'vib', soulquarians: 'horn', welcome: 'ep', ruff: 'ep' }[piece];
      const A = beat('Loop', piece, 8, lead), Bb = beat('Switch-up', piece, 4, alt);
      const intro = beat('Intro (the record alone)', piece, 4, lead, { noDrums: true, grid: '0.......1.......' });
      return { title: r(R, T[1]), keyPc: key, minor: true, beats: 4, sub: 4, tempo: T[0],
        secs: [intro, A, Object.assign({}, A, { name: 'loop-2', label: 'Loop', events: A.events.map(e => e.slice()) }), Bb, Object.assign({}, A, { name: 'loop-3', label: 'Loop', events: A.events.map(e => e.slice()) })] };
    } });

  // ── Frankenai: one theme passed from hand to hand ──
  // A single theme (a minor key, four chords, a six-note motif) travels through movements, each written with one
  // innovator's idea, and every movement keeps a layer of the one before for its first bars so the hand-over is heard
  // rather than cut: Eno's tape loops of unequal length, Reich's phasing, Glass's additive arpeggios, Bach's canon, a raga
  // over tanpura and tabla, Dilla's drunk drums under a chopped record, Kraftwerk's machine, Coltrane's sheets of sound,
  // Radiohead's interlocking guitars. One tempo and one key throughout; the arc goes calm, building, a peak, and home.
  W.def({ after: true, ownTitles: true, first: ['piano', 'drone'], cls: 'FrankenaiScore', name: 'algofrankenai', salt: 0xf4a1, seed: 2026, idea: 'one theme passed from hand to hand: a six-note motif and four chords carried through movements, each in one innovator\'s manner (Eno, Reich, Glass, Bach, a raga, J Dilla, Kraftwerk, Coltrane, Radiohead), each keeping a layer of the last so the music changes hands without a cut; one key, one tempo, an arc from calm to a peak and home.',
    describeAll: 'A journey through every hand', pieces: { journey: 'Journey (nine movements)', blend: 'Blends (two hands at once)', short: 'Short tour (five movements)' },
    knob: { key: 'handover', label: 'Hand-over', info: 'How long each movement keeps the last one\'s layer before letting it go.', def: 55 },
    instruments: ['piano', 'drone', 'marimba', 'vibes', 'hpsi', 'cello', 'viola', 'sitar', 'tabla', 'rhodes', 'edrums', 'moog', 'seq', 'tenorsax', 'upright', 'kit', 'guitar', 'acgtr', 'vlns', 'strings'],
    ens: ['piano', 'drone', 'marimba', 'vibes', 'hpsi', 'cello', 'viola', 'sitar', 'tabla', 'rhodes', 'edrums', 'moog', 'seq', 'tenorsax', 'upright', 'kit', 'guitar', 'acgtr', 'vlns', 'strings'],
    cast: { pno: ['piano'], drone: ['drone'], mar: ['marimba'], mar2: ['vibes', 'marimba'], hpsi: ['hpsi', 'piano'], vc: ['cello'], va: ['viola', 'cello'], sitar: ['sitar'], tabla: ['tabla'], ep: ['rhodes'], mpc: ['edrums'], bass: ['moog'], seq: ['seq'], sax: ['tenorsax'], up: ['upright'], kit: ['kit'], g1: ['guitar'], g2: ['acgtr', 'guitar'], str: ['vlns'], sm: ['strings'] },
    vol: { piano: 0.9, drone: 0.3, marimba: 0.9, vibes: 0.8, hpsi: 0.8, cello: 0.8, viola: 0.7, sitar: 1, tabla: 0.9, rhodes: 0.85, edrums: 0.9, moog: 0.8, seq: 0.6, tenorsax: 0.8, upright: 0.9, kit: 1.1, guitar: 0.7, acgtr: 0.8, vlns: 0.5, strings: 0.6 },
    lead: { parts: ['theme'], inst: 'piano', note: 'the theme, in whichever hand has it' },
    roles: [[['theme'], 'The theme'], [['answer', 'canon'], 'Answer and canon'], [['harmony', 'pad'], 'Harmony and drone'], [['bass'], 'Bass'], [['drums'], 'Drums and tabla']], ranges: [[55, 88], [48, 84], [36, 84], [24, 52], [35, 70]],
    look: { paper: '#10141a', line: 'rgba(200,230,255,.08)', ink: '#e8f1f8', ink2: 'rgba(232,241,248,.5)', accent: '#7fe3c4', inks: ['#7fe3c4', '#f2b84b', '#e86f8a', '#8fb3ff', '#e8f1f8'] },
    build(R, piece, k) {
      const key = r(R, [2, 4, 7, 9, 11]), sc = [0, 2, 3, 5, 7, 8, 10].map(x => (x + key) % 12);
      const chs = [m7(key), M7(key + 8), M7(key + 3), m7(key + 10)];             // i – VI – III – VII, the theme's four chords
      const deg = [0, 2, 3, 7, 5, 3].map((d, i) => i === 3 ? r(R, [7, 8, 10]) : d);  // the motif, as semitones above the key
      const motif = deg.map(d => fold(key + d + 60, [60, 74]));
      const fifth = m => { const pc = ((m % 12) + 12) % 12; let i = sc.indexOf(pc); if (i < 0) return m + 7; const up = sc[(i + 4) % 7]; return m + ((up - pc + 12) % 12); };   // a fifth up, inside the key
      const hold = 2 + Math.round(4 * k);                                         // bars the last movement's layer stays
      const bars = 8, S = 16, P = K.times(chs, 2);
      const sec = (name, label, carrier, fn) => { const ev = []; fn(ev); return { name, label, bars, chords: per(P, 4), events: ev, keyPc: key, carrier }; };
      const M = {
        eno: () => sec('eno', 'Loops of unequal length (after Eno)', 'drone', ev => {
          motif.forEach((m, i) => { const every = [7, 9, 11, 13, 10, 8][i] * 2; for (let t = i * 5; t < bars * S; t += every) ev.push([t, 'pno', m + (i % 2 ? 12 : 0), 10, 0.6, 'theme']); });
          for (let b = 0; b < bars; b += 4) { ev.push([b * S, 'drone', fold(key + 36, [36, 47]), 64, 0.22, 'pad']); ev.push([b * S + 8, 'drone', fold(key + 43, [43, 55]), 56, 0.14, 'pad']); } }),
        reich: () => sec('reich', 'Phasing (after Reich)', 'mar', ev => {
          const cell = motif.concat([motif[1], motif[3], motif[0], motif[4], motif[2], motif[5]]);
          for (let t = 0; t < bars * S; t += 1) { ev.push([t, 'mar', cell[t % 12], 1, t % 4 ? 0.42 : 0.55, 'theme']); const sh = Math.floor(t / 32); ev.push([t + 0.05, 'mar2', cell[(t + sh) % 12] + 12, 1, 0.34, 'answer']); }
          P.forEach((c, i) => ev.push([i * S, 'drone', fold(c.root + 36, [36, 47]), 16, 0.14, 'pad'])); }),
        glass: () => sec('glass', 'Additive arpeggios (after Glass)', 'pno', ev => {
          P.forEach((c, i) => { const v = pcs(c).slice(0, 4).map(p => fold(p + 60, [55, 72])).sort((a, b) => a - b), groups = [[2, 3], [2, 3, 3], [2, 2, 3, 3]][i % 3]; let t = 0;
            while (t < S) for (const g of groups) { for (let q = 0; q < g && t < S; q++, t += 1) ev.push([i * S + t, 'pno', v[q % v.length] + (q === g - 1 ? 12 : 0), 1, q ? 0.36 : 0.5, 'harmony']); }
            ev.push([i * S, 'vc', fold(c.root + 36, [36, 50]), 16, 0.45, 'bass']); if (i % 2) motif.slice(0, 4).forEach((m, q) => ev.push([i * S + q * 4, 'str', m + 12, 4, 0.3, 'theme'])); }); }),
        bach: () => sec('bach', 'A canon at the fifth (after Bach)', 'vc', ev => {
          const subj = []; motif.forEach((m, i) => subj.push([i * 2, m, 2])); [motif[5] - 1, motif[4], motif[3], motif[0]].forEach((m, i) => subj.push([12 + i, m, 1]));
          for (let b = 0; b < bars; b += 2) { subj.forEach(([t, m, l]) => ev.push([b * S + t * 2, 'hpsi', m, l * 2, 0.55, 'theme'])); if (b >= 2) subj.forEach(([t, m, l]) => ev.push([b * S + 8 + t * 2, 'va', fifth(m), l * 2, 0.42, 'canon'])); }
          P.forEach((c, i) => { const r0 = fold(c.root + 36, [36, 50]); [0, 4, 8, 12].forEach((t, q) => ev.push([i * S + t, 'vc', r0 + [0, 7, 12, 7][q], 4, 0.5, 'bass'])); }); }),
        raga: () => sec('raga', 'A raga over tanpura (after Shankar)', 'sitar', ev => {
          for (let t = 0; t < bars * S; t += 4) ev.push([t, 'sitar', [key + 43, key + 48, key + 48, key + 36][(t / 4) % 4] % 12 + 48, 4, 0.22, 'pad']);
          let t = 8; const lad = sc.map(p => fold(p + 60, [60, 72])).sort((a, b) => a - b);
          while (t < bars * S - 4) { const i = Math.floor(R() * 6), m = R() < 0.6 ? motif[i] : r(R, lad); ev.push([t, 'sitar', m, 3, 0.55, 'theme', R() < 0.4 ? 'slide' : undefined]); t += r(R, [2, 3, 4, 6]); }
          for (let b = 2; b < bars; b++) [[0, 60], [3, 61], [4, 62], [6, 63], [8, 60], [11, 64], [12, 62], [14, 61]].forEach(([s0, n]) => ev.push([b * S + s0, 'tabla', n, 1, s0 % 8 ? 0.4 : 0.6, 'drums'])); }),
        dilla: () => sec('dilla', 'Drunk drums under a chopped record (after J Dilla)', 'ep', ev => {
          mpc(ev, R, { pat: PATS.slum, bars, who: 'mpc', swing: 0.6, drunk: 0.7, lean: { k: -0.18, s: 0.3 }, drop: true, clapWho: ['mpc', 39] });
          const sl = record(R, chs, 55); pads(ev, R, sl, b => (b % 4 === 3 ? '0..1..2...3..1..' : '0...1.2...0...3.'), { bars, who: 'ep', vel: 0.5, late: () => (R() - 0.5) * 0.2, bass: (t, s0, len) => ev.push([t, 'bass', fold(s0.root + 36, [28, 47]), Math.min(len, 2.5), 0.7, 'bass']) });
          motif.forEach((m, i) => ev.push([4 * S + i * 3, 'ep', m + 12, 2, 0.4, 'theme'])); }),
        kraft: () => sec('kraft', 'The machine (after Kraftwerk)', 'seq', ev => {
          for (let t = 0; t < bars * S; t++) { if (t % 4 === 0) ev.push([t, 'mpc', 36, 1, 0.8, 'drums']); if (t % 8 === 4) ev.push([t, 'mpc', 38, 1, 0.7, 'drums']); if (t % 2 === 0) ev.push([t, 'mpc', 42, 0.5, 0.3, 'drums']); ev.push([t, 'seq', motif[t % 6] + (t % 12 < 6 ? 0 : 12), 1, t % 4 ? 0.34 : 0.5, 'theme']); }
          P.forEach((c, i) => [0, 3, 6, 8, 11, 14].forEach((s0, q) => ev.push([i * S + s0, 'bass', fold(c.root + 36, [28, 47]) + (q % 2 ? 12 : 0), 1.5, 0.65, 'bass']))); }),
        trane: () => sec('trane', 'Sheets of sound (after Coltrane)', 'sax', ev => {
          P.forEach((c, i) => { const tones = pcs(c).concat(sc).map(p => fold(p + 60, [58, 82])); let t = i * S;
            if (i % 2 === 0) motif.forEach((m, q) => ev.push([t + q * 2, 'sax', m, 2, 0.6, 'theme'])); else for (let q = 0; q < 16; q++) ev.push([t + q, 'sax', tones[(q * 3 + i) % tones.length] + (q > 8 ? 12 : 0) - 12 * (q > 12), 1, 0.45 + 0.02 * q, 'theme']);
            const r0 = fold(c.root + 36, [33, 48]); [0, 4, 8, 12].forEach((s0, q) => ev.push([i * S + s0, 'up', r0 + [0, 3, 7, 10][q], 4, 0.6, 'bass']));
            for (let s0 = 0; s0 < S; s0 += 4) { ev.push([i * S + s0, 'kit', 51, 1, 0.45, 'drums']); ev.push([i * S + s0 + 2.66, 'kit', 51, 1, 0.3, 'drums']); } ev.push([i * S + 4, 'kit', 44, 1, 0.4, 'drums']); ev.push([i * S + 12, 'kit', 44, 1, 0.4, 'drums']);
            pcs(c).slice(1, 4).forEach(p => ev.push([i * S + 6.66, 'pno', fold(p + 60, [55, 70]), 2, 0.35, 'harmony'])); }); }),
        radiohead: () => sec('radiohead', 'Guitars in three and five (after Radiohead)', 'g1', ev => {
          P.forEach((c, i) => { const v = pcs(c).slice(0, 4).map(p => fold(p + 55, [52, 69])).sort((a, b) => a - b).concat([motif[0] + 12]);
            for (let s0 = 0; s0 < S; s0 += 2) ev.push([i * S + s0, 'g1', v[((i * S + s0) / 2) % 3 + 1], 3, s0 % 6 ? 0.38 : 0.5, 'harmony']);
            for (let s0 = 0; s0 < S; s0++) if ((i * S + s0) % 5 !== 4) ev.push([i * S + s0, 'g2', v[((i * S + s0) % 5) % v.length] + 12, 1.5, 0.28, 'answer']);
            for (let s0 = 0; s0 < S; s0++) { if (s0 % 8 === 0 || s0 % 8 === 3) ev.push([i * S + s0, 'kit', 36, 1, 0.7, 'drums']); if (s0 % 8 === 4) ev.push([i * S + s0, 'kit', 38, 1, 0.75, 'drums']); ev.push([i * S + s0, 'kit', 42, 1, s0 % 2 ? 0.22 : 0.4, 'drums']); }
            ev.push([i * S, 'bass', fold(c.root + 36, [28, 47]), 6, 0.6, 'bass']); if (i >= 4) motif.forEach((m, q) => ev.push([i * S + q * 2 + 1, 'str', m + 12, 2, 0.32, 'theme'])); }); }),
      };
      // the hand-over: the last movement's carrier layer stays for the first bars, fading, so no change is a cut
      const relay = list => list.map((x, i) => { if (!i) return x; const prev = list[i - 1], keep = prev.events.filter(e => e[1] === prev.carrier && e[0] < hold * S);
        x.events = x.events.concat(keep.map(e => [e[0], e[1], e[2], e[3], e[4] * 0.75 * (1 - e[0] / (hold * S)), e[5], e[6]])); return x; });
      const blend = (a, b, label) => { const A = M[a](), B = M[b](); A.events = A.events.concat(B.events.map(e => [e[0], e[1], e[2], e[3], e[4] * 0.8, e[5] === 'theme' ? 'answer' : e[5], e[6]])); A.label = label; A.name = a + '-' + b; return A; };
      let list;
      if (piece === 'blend') list = [M.eno(), blend('reich', 'dilla', 'Phasing marimbas over drunk drums (Reich + Dilla)'), blend('bach', 'kraft', 'A canon on the machine (Bach + Kraftwerk)'), blend('raga', 'radiohead', 'A raga over guitars in three and five (Shankar + Radiohead)'), blend('trane', 'eno', 'Sheets of sound in a slow room (Coltrane + Eno)'), M.eno()];
      else if (piece === 'short') { const mid = ['reich', 'glass', 'bach', 'raga', 'dilla', 'kraft', 'trane', 'radiohead'].sort(() => R() - 0.5).slice(0, 3); list = [M.eno()].concat(mid.map(n => M[n]()), [M.eno()]); }
      else list = ['eno', 'reich', 'glass', 'bach', 'raga', 'dilla', 'kraft', 'radiohead', 'trane', 'eno'].map(n => M[n]());
      list = relay(list); list[list.length - 1].label = 'Home: the loops again';
      return { title: 'Frankenai: ' + r(R, ['One Theme, Many Hands', 'The Relay', 'Hand to Hand', 'Stitched', 'A Theme Walks Through the Library']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: 96, secs: list };
    } });

  // ── Flying Lotus ──
  W.def({ after: true, cls: 'FlyLoScore', name: 'algoflylo', salt: 0xf170, seed: 2010, idea: 'electronic jazz: jazz harmony (extended chords on electric piano, harp runs, upright bass) cut into fragmented, glitching hip-hop beats that stutter, half-time and dissolve into cosmic washes.',
    describeAll: 'Cosmic beats', pieces: { cosmo: 'Harp and strings over glitching beats', quiet: 'Live jazz drums and electric piano' },
    knob: { key: 'glitch', label: 'Glitch', info: 'How much the beat stutters, skips and repeats slices of itself.', def: 60 },
    instruments: ['edrums', 'kit', 'rhodes', 'charp', 'upright', 'moog', 'vlns', 'pad', 'soft'], cast: { beat: ['edrums'], kit: ['kit'], ep: ['rhodes'], harp: ['charp'], bass: ['upright'], sub: ['moog'], str: ['vlns'], pad: ['pad'], blip: ['soft'] },
    vol: { edrums: 0.9, kit: 1.2, rhodes: 0.9, charp: 1, upright: 0.9, moog: 0.8, vlns: 0.5, pad: 0.6, soft: 0.6 }, lead: { parts: ['electric piano', 'harp'], inst: 'rhodes', note: 'the electric piano and harp' },
    roles: [[['electric piano', 'harp'], 'Electric piano and harp'], [['strings', 'pad'], 'Strings and pad'], [['bass'], 'Bass'], [['beat'], 'Beat']], ranges: [[48, 96], [48, 84], [24, 52], [35, 54]], look: { paper: '#05030f', line: 'rgba(170,120,255,.14)', ink: '#efe6ff', ink2: 'rgba(239,230,255,.5)', accent: '#b388ff', inks: ['#b388ff', '#64ffda', '#ff80ab', '#ffd180', '#ffffff'] },
    build(R, piece, k) {
      const key = r(R, [1, 3, 8, 10]), prog = [M7(key), m7(key + 2), M7(key + 5), C.mk((key + 7) % 12, [0, 4, 10, 14, 21], (key + 7) % 12, '13', C.MODES.mixolydian, key)], P = K.times(prog, 2);
      const beat = (ev, bars, who) => { for (let b = 0; b < bars; b++) { const t0 = b * 16, stutter = R() < k * 0.5; [0, 10].forEach(s => ev.push([t0 + s, who, 36, 1, 0.85, 'beat'])); ev.push([t0 + 8, who, 38, 1, 0.8, 'beat']); for (let s = 0; s < 16; s += r(R, [1, 2, 3])) ev.push([t0 + s, who, 42, 1, 0.3, 'beat']); if (stutter) for (let q = 0; q < 6; q++) ev.push([t0 + 12 + q * 0.5, who, r(R, [38, 37, 39]), 0.5, 0.4 + 0.08 * q, 'beat']); if (R() < k * 0.3) ev.push([t0 + 14, who, 46, 2, 0.4, 'beat', 'gl-12']); } };
      const ep = (ev, chs) => chs.forEach((c, i) => r(R, [[0, 6, 10], [0, 3, 8, 14], [2, 10]]).forEach(s => pcs(c).slice(1).forEach(p => ev.push([i * 16 + s + (R() - 0.5) * 0.2, 'ep', fold(p + 60, [55, 79]), 3, 0.4, 'electric piano']))));
      const harp = (ev, chs) => chs.forEach((c, i) => { if (R() < 0.6) { const up = R() < 0.5; for (let q = 0; q < 12; q++) ev.push([i * 16 + 4 + q * 0.33, 'harp', fold(pcs(c)[q % pcs(c).length] + 60 + 12 * Math.floor(q / pcs(c).length), [55, 96]) + (up ? 0 : 0), 2, 0.35, 'harp']); } });
      const bass = (ev, chs) => chs.forEach((c, i) => [[0, 0, 3], [6, 7, 1.5], [10, 12, 2], [14, 10, 1.5]].forEach(([s, x, l]) => ev.push([i * 16 + s, 'bass', fold(c.root + 36 + x, [28, 52]), l, 0.65, 'bass', R() < 0.15 ? 'gl-2' : undefined])));
      const S = (label, chs, f) => { const ev = []; f(ev, chs); return { name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: chs.length, chords: per(chs, 4), events: ev }; };
      if (piece === 'quiet') return { title: r(R, ['Until the Quiet Comes', 'Getting There', 'See Thru to U', 'Sultan\'s Request']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 84,
        secs: [S('Electric piano', P, (ev, chs) => ep(ev, chs)), S('Jazz drums and bass', P, (ev, chs) => { ep(ev, chs); bass(ev, chs); for (let b = 0; b < chs.length; b++) [0, 4, 6, 8, 12, 14].forEach(s => ev.push([b * 16 + s + (s % 4 === 2 ? 0.67 : 0), 'kit', 51, 1, 0.35, 'beat'])) || [4, 12].forEach(s => ev.push([b * 16 + s, 'kit', 38, 1, 0.2 + 0.3 * R(), 'beat'])); }), S('Dissolve', P, (ev, chs) => { chs.forEach((c, i) => ev.push([i * 16, 'pad', fold(c.root + 60, [55, 72]), 16, 0.4, 'pad'])); harp(ev, chs); beat(ev, chs.length, 'beat'); })] };
      return { title: r(R, ['Zodiac Shit', 'Do the Astral Plane', 'Never Catch Me', 'Pickled!', 'Galaxy in Janaki', 'Mmmhmm']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 92,
        secs: [S('Harp and strings', P, (ev, chs) => { harp(ev, chs); chs.forEach((c, i) => pcs(c).slice(1, 4).forEach(p => ev.push([i * 16, 'str', fold(p + 60, [60, 79]), 16, 0.3, 'strings', 'swell']))); }), S('The beat glitches in', P, (ev, chs) => { beat(ev, chs.length, 'beat'); ep(ev, chs); bass(ev, chs); }), S('Cosmic', P, (ev, chs) => { beat(ev, chs.length, 'beat'); harp(ev, chs); chs.forEach((c, i) => ev.push([i * 16, 'sub', fold(c.root + 24, [24, 40]), 14, 0.6, 'bass', 'gl-1'])); for (let t = 0; t < chs.length * 16; t += 8) ev.push([t, 'blip', 72 + Math.floor(R() * 20), 2, 0.3, 'pad', 'gl' + r(R, ['+7', '-12'])]); }), S('Half-time', P, (ev, chs) => { for (let b = 0; b < chs.length; b++) { ev.push([b * 16, 'beat', 36, 1, 0.9, 'beat']); ev.push([b * 16 + 8, 'beat', 38, 1, 0.8, 'beat']); } ep(ev, chs); bass(ev, chs); })] };
    } });

  // ── Madvillain ──
  W.def({ after: true, cls: 'MadvillainScore', name: 'algomadvillain', salt: 0x3add, seed: 2004, idea: 'surreal collage: short, dusty loops from odd places (lounge organ, vibraphone, a string section, a horn) under loose boom-bap drums, each track a minute or two long, switching abruptly to the next strange loop with no chorus at all.',
    describeAll: 'Short strange loops', pieces: { loops: 'A string of short loops' },
    knob: { key: 'switch', label: 'Switches', info: 'How short each loop is before it cuts to the next one.', def: 60, sig: true },
    instruments: ['kit', 'organ', 'vibes', 'vlns', 'harmon', 'piano', 'upright', 'flute', 'toy', 'objects'], cast: { drums: ['kit'], organ: ['organ'], vib: ['vibes'], str: ['vlns'], horn: ['harmon'], piano: ['piano'], bass: ['upright'], fl: ['flute'], toy: ['toy'], obj: ['objects'] },
    vol: { kit: 1.3, organ: 0.6, vibes: 0.9, vlns: 0.5, harmon: 0.9, piano: 0.8, upright: 0.9, flute: 0.9, toy: 0.7, objects: 0.4 }, lead: { parts: ['loop'], inst: 'vibes', note: 'the loops' },
    roles: [[['loop'], 'The loop'], [['bass'], 'Bass'], [['drums'], 'Drums']], ranges: [[48, 96], [28, 52], [35, 54]], look: { paper: '#1c1a17', line: 'rgba(255,240,200,.1)', ink: '#efe6d2', ink2: 'rgba(239,230,210,.5)', accent: '#d64933', inks: ['#d64933', '#efe6d2', '#5c8a8a', '#e0a458'] },
    build(R, piece, k) {
      const n = 4 + Math.round(4 * k), bars = Math.max(2, Math.round(8 - 5 * k));
      const drums = (ev, b) => { for (let i = 0; i < b; i++) { [0, 10].forEach(s => ev.push([i * 16 + s + (R() - 0.5) * 0.2, 'drums', 36, 1, 0.8, 'drums'])); [4, 12].forEach(s => ev.push([i * 16 + s, 'drums', 38, 1, 0.75, 'drums'])); for (let s = 0; s < 16; s += 2) ev.push([i * 16 + s, 'drums', 42, 1, 0.3, 'drums']); } };
      const secs = Array.from({ length: n }, (_, j) => { const key = Math.floor(R() * 12), prog = r(R, [[m7(key), M7(key + 3)], [M7(key), m7(key + 4)], [m7(key)], [M7(key), M7(key + 1)]]), who = r(R, ['organ', 'vib', 'str', 'horn', 'piano', 'fl', 'toy']), sl = chop(R, prog, who, 55, 84, r(R, [4, 6]));
        const ev = []; drums(ev, bars); sliceOut(ev, sl, 0, bars, who, 'loop', r(R, [[0, 4, 8, 12], [0, 3, 6, 10], [0, 6, 8, 14]]), { len: 3, rotate: 0 }); K.times(prog, bars / prog.length).forEach((c, i) => [[0, 4], [8, 3]].forEach(([s, l]) => ev.push([i * 16 + s, 'bass', fold(c.root + 36, [28, 48]), l, 0.65, 'bass']))); if (R() < 0.3) for (let t = 0; t < bars * 16; t += 0.5) if (R() < 0.1) ev.push([t, 'obj', 40, 1, 0.08, 'loop']);
        return { name: 'l' + j, label: 'Loop ' + (j + 1) + ' (' + { organ: 'lounge organ', vib: 'vibraphone', str: 'strings', horn: 'muted horn', piano: 'piano', fl: 'flute', toy: 'toy piano' }[who] + ')', bars, chords: per(K.times(prog, bars / prog.length), 4), events: ev, keyPc: key }; });
      return { title: r(R, ['Accordion', 'Meat Grinder', 'Rhinestone Cowboy', 'Figaro', 'All Caps', 'Fancy Clown', 'Strange Ways']), keyPc: 0, minor: true, beats: 4, sub: 4, tempo: 90, secs };
    } });

  // ── Shabazz Palaces ──
  W.def({ after: true, cls: 'ShabazzScore', name: 'algoshabazz', salt: 0x5ba2, seed: 2011, idea: 'Afrofuturist hip-hop: sparse, off-kilter drums with hand percussion, a mbira or kalimba figure, a sub-bass that drops out and returns, voices pitched and smeared into instruments, and a lot of space.',
    describeAll: 'Black Up-style tracks', pieces: { black: 'Mbira and sub-bass', lese: 'Hazy and slow' },
    knob: { key: 'space', label: 'Space', info: 'How much is left out: rests, drop-outs, single sounds hanging.', def: 60 },
    instruments: ['edrums', 'hand', 'mbira', 'balafon', 'moog', 'pad', 'harmon', 'objects'], cast: { beat: ['edrums'], hand: ['hand'], mbira: ['mbira'], bal: ['balafon'], sub: ['moog'], pad: ['pad'], voice: ['harmon'], obj: ['objects'] },
    vol: { edrums: 0.9, hand: 1.1, mbira: 1.1, balafon: 1, moog: 0.9, pad: 0.6, harmon: 0.9, objects: 0.5 }, lead: { parts: ['mbira', 'voice'], inst: 'mbira', note: 'the mbira and the pitched voice (a muted trumpet stands in)' },
    roles: [[['mbira', 'voice'], 'Mbira and voice'], [['pad'], 'Haze'], [['sub-bass'], 'Sub-bass'], [['beat', 'hand'], 'Beat and hand drums']], ranges: [[44, 96], [48, 84], [24, 44], [35, 77]], look: { paper: '#050505', line: 'rgba(255,215,0,.12)', ink: '#f5e6b3', ink2: 'rgba(245,230,179,.5)', accent: '#ffd700', inks: ['#ffd700', '#9b5de5', '#00f5d4', '#f15bb5'] },
    build(R, piece, k) {
      const key = r(R, [1, 6, 8]), sc = [0, 3, 5, 7, 10], lad = W.ladder(key, sc, key + 55, key + 79);
      const fig = W.walk(R, lad, 6, {}), grid = [0, 3, 5, 8, 11, 13];
      const beat = (ev, bars) => { for (let b = 0; b < bars; b++) { const t0 = b * 16; ev.push([t0, 'beat', 36, 1, 0.85, 'beat']); if (R() > k * 0.5) ev.push([t0 + 9, 'beat', 36, 1, 0.7, 'beat']); ev.push([t0 + 6, 'beat', r(R, [38, 39]), 1, 0.7, 'beat']); ev.push([t0 + 14, 'beat', 39, 1, 0.6, 'beat']); for (let s = 1; s < 16; s += 3) if (R() > k * 0.6) ev.push([t0 + s, 'hand', r(R, [61, 62, 70, 72]), 1, 0.4, 'hand']); } };
      const mbira = (ev, bars) => { for (let b = 0; b < bars; b++) grid.forEach((s, i) => R() > k * 0.3 && ev.push([b * 16 + s, b % 2 ? 'bal' : 'mbira', fig[i], 2, 0.5, 'mbira'])); };
      const sub = (ev, bars) => { for (let b = 0; b < bars; b++) if (R() > k * 0.4) ev.push([b * 16, 'sub', key + 24 + r(R, [0, 0, 3, -2]), 12, 0.8, 'sub-bass', 'gl-1']); };
      const voice = (ev, L) => { for (let t = 4; t < L; t += r(R, [8, 12, 16])) ev.push([t, 'voice', r(R, lad) - 12, r(R, [2, 4]), 0.5, 'voice', 'gl' + r(R, ['-7', '+5', '-12', '+3:-3'])]); };
      return { title: r(R, ['Swerve...', 'An echo from the hosts', 'Are You... Can You...', 'Free Press and Curl', 'Recollections of the Wraith', 'Black Up']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: piece === 'lese' ? 72 : 86,
        secs: W.secs([['Mbira alone', 4, (ev, L) => mbira(ev, 4)], ['Beat and sub', 8, (ev, L) => { beat(ev, 8); mbira(ev, 8); sub(ev, 8); }], ['Voices pitched into the haze', 8, (ev, L) => { beat(ev, 8); sub(ev, 8); voice(ev, L); ev.push([0, 'pad', key + 60, L, 0.35, 'pad', 'gs-1']); }], ['Drop-out', 4, (ev, L) => { ev.push([0, 'sub', key + 24, 32, 0.8, 'sub-bass']); voice(ev, L); }], ['All', 8, (ev, L) => { beat(ev, 8); mbira(ev, 8); sub(ev, 8); voice(ev, L); }]], 4, 4, W.field(key, sc)) };
    } });

  // ── SOPHIE ──
  W.def({ after: true, cls: 'SophieScore', name: 'algosophie', salt: 0x5091, seed: 2015, idea: 'radical synthetic sound design: sounds that feel like latex, metal, bubbles and plastic, built from synthesis, hitting hard and dry, pitch-bending wildly; long silences, then huge bright chords that drop.',
    describeAll: 'Hyper-real tracks', pieces: { bounce: 'Bouncy (latex and metal)', drop: 'Silence and a huge drop' },
    knob: { key: 'hyper', label: 'Hyper', info: 'How far the sounds bend and how hard the drops hit.', def: 70 },
    instruments: ['edrums', 'lead', 'moog', 'seq', 'soft', 'pad', 'strings', 'objects'], cast: { beat: ['edrums'], latex: ['lead'], sub: ['moog'], bub: ['seq'], plastic: ['soft'], pad: ['pad'], saw: ['strings'], metal: ['objects'] },
    vol: { edrums: 1, lead: 0.6, moog: 0.9, seq: 0.6, soft: 0.6, pad: 0.6, strings: 0.6, objects: 0.6 }, lead: { parts: ['latex'], inst: 'lead', note: 'the bending lead' },
    roles: [[['latex', 'bubbles'], 'Latex and bubbles'], [['chords'], 'Huge chords'], [['sub'], 'Sub'], [['hits', 'metal'], 'Hits and metal']], ranges: [[48, 100], [48, 90], [24, 48], [35, 60]], look: { paper: '#fff0fa', line: 'rgba(255,0,150,.14)', ink: '#2b0030', ink2: 'rgba(43,0,48,.55)', accent: '#ff00a8', inks: ['#ff00a8', '#00c2ff', '#ffe600', '#7a00ff', '#2b0030'] },
    build(R, piece, k) {
      const key = r(R, [0, 2, 5, 7]), I = chord(key, false, 'I'), V = chord(key, false, 'V'), vi = chord(key, false, 'vi'), IV = chord(key, false, 'IV');
      const hits = (ev, L) => { for (let t = 0; t < L; t += 16) { [0, 6, 10].forEach(s => ev.push([t + s, 'beat', 36, 1, 0.95, 'hits'])); [4, 12].forEach(s => ev.push([t + s, 'beat', 39, 1, 0.9, 'hits'])); [2, 9, 14].forEach(s => ev.push([t + s, 'metal', r(R, [36, 37, 44, 45]), 1, 0.6, 'metal'])); } };
      const latex = (ev, L) => { for (let t = 0; t < L; t += r(R, [2, 3, 4])) ev.push([t, 'latex', 60 + Math.floor(R() * 24), r(R, [1, 2]), 0.6, 'latex', 'gl' + r(R, ['+12', '-12', '+24', '-7', '+19:-19']).replace(/\d+/g, x => Math.round(+x * (0.4 + 0.6 * k)))]); };
      const bubbles = (ev, L) => { for (let t = 0; t < L; t += 0.5) if (R() < 0.3) ev.push([t, 'bub', 72 + Math.floor(R() * 24), 0.4, 0.4, 'bubbles', 'gl+5']); };
      const chords = (ev, L, list) => list.forEach((c, i) => { const v = [0, 4, 7, 12, 16, 19, 24].map(x => fold(c.root + 48, [48, 60]) + x + (pcs(c)[1] - c.root === 3 && (x === 4 || x === 16) ? -1 : 0)); v.forEach(m => { ev.push([i * 16, 'saw', m, 15, 0.6, 'chords']); ev.push([i * 16, 'pad', m, 15, 0.4, 'chords']); }); ev.push([i * 16, 'sub', fold(c.root + 24, [24, 40]), 15, 0.9, 'sub']); });
      return { title: r(R, ['Bipp', 'Lemonade', 'Hard', 'Vyzee', 'Immaterial', 'Faceshopping', 'It\'s Okay to Cry']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: piece === 'drop' ? 120 : 128,
        secs: W.secs(piece === 'drop' ? [['A single sound', 4, (ev, L) => { ev.push([0, 'latex', key + 60, 8, 0.6, 'latex', 'gs+12']); ev.push([32, 'metal', 45, 1, 0.8, 'metal']); }], ['Silence', 2, () => {}], ['The drop: huge chords', 8, (ev, L) => { chords(ev, L, [I, V, vi, IV, I, V, IV, I]); hits(ev, L); }], ['Latex', 8, (ev, L) => { hits(ev, L); latex(ev, L); bubbles(ev, L); }], ['Drop again', 8, (ev, L) => { chords(ev, L, [vi, IV, I, V, vi, IV, V, I]); hits(ev, L); latex(ev, L); }]]
          : [['Bubbles', 2, (ev, L) => bubbles(ev, L)], ['Bounce (latex and metal)', 8, (ev, L) => { hits(ev, L); latex(ev, L); for (let t = 0; t < L; t += 8) ev.push([t, 'sub', key + 24, 3, 0.9, 'sub', 'gl-5']); }], ['Plastic', 4, (ev, L) => { for (let t = 0; t < L; t += 1) ev.push([t, 'plastic', key + 72 + [0, 7, 12, 7][t % 4], 0.5, 0.5, 'bubbles']); hits(ev, L); }], ['Chords', 8, (ev, L) => { chords(ev, L, [I, V, vi, IV, I, V, IV, I]); hits(ev, L); latex(ev, L); }]], 4, 4, I) };
    } });

  // ── Giorgio Moroder ──
  W.def({ after: true, cls: 'MoroderScore', name: 'algomoroder', salt: 0x3020, seed: 1977, idea: 'sequenced electronic dance music: a synthesizer bassline pulsing in sixteenths (an octave and a fifth), locked to a drum machine\'s four-on-the-floor, chords and a melody floating above, the sequence running unchanged for minutes while things are added around it.',
    describeAll: 'Sequenced disco', pieces: { love: 'Sequenced pulse and a floating melody', chase: 'The chase (faster, longer)' },
    knob: { key: 'seq', label: 'Sequence', info: 'How many notes the sequenced bass pattern cycles through.', def: 50 },
    instruments: ['moog', 'edrums', 'strings', 'lead', 'soft', 'pad', 'seq'], cast: { bass: ['moog'], beat: ['edrums'], str: ['strings'], lead: ['lead'], voice: ['soft'], pad: ['pad'], arp: ['seq'] }, vol: { moog: 0.9, edrums: 0.9, strings: 0.6, lead: 0.6, soft: 0.8, pad: 0.6, seq: 0.6 },
    lead: { parts: ['melody'], inst: 'soft', note: 'the floating melody (a soft synth; the voice is left out)' }, roles: [[['melody'], 'Melody'], [['chords', 'arp'], 'Chords and arpeggio'], [['sequence'], 'Sequenced bass'], [['beat'], 'Drum machine']], ranges: [[55, 92], [48, 90], [24, 60], [35, 50]],
    look: { paper: '#03030a', line: 'rgba(255,0,128,.12)', ink: '#f7eaff', ink2: 'rgba(247,234,255,.5)', accent: '#ff007f', inks: ['#ff007f', '#00f6ff', '#fffb00', '#c0c0c0'] },
    build(R, piece, k) {
      const key = r(R, [0, 2, 9, 4]), prog = [chord(key, false, 'I'), chord(key, false, 'I'), chord(key, false, 'bVII'), chord(key, false, 'IV')];
      const seqPat = [0, 12, 7, 12, 0, 12, 7, 10].slice(0, 4 + Math.round(4 * k));
      const seqBass = (ev, chs) => chs.forEach((c, i) => { for (let s = 0; s < 16; s++) ev.push([i * 16 + s, 'bass', fold(c.root + 36, [28, 40]) + seqPat[s % seqPat.length], 0.7, 0.6 + 0.15 * (s % 4 === 0), 'sequence']); });
      const four = (ev, bars, hats) => { for (let b = 0; b < bars; b++) for (let s = 0; s < 16; s++) { if (s % 4 === 0) ev.push([b * 16 + s, 'beat', 36, 1, 0.85, 'beat']); if (hats && s % 4 === 2) ev.push([b * 16 + s, 'beat', 46, 1, 0.4, 'beat']); if (hats && s % 8 === 4) ev.push([b * 16 + s, 'beat', 39, 1, 0.55, 'beat']); } };
      const pad = (ev, chs) => chs.forEach((c, i) => pcs(c).forEach(p => ev.push([i * 16, 'str', fold(p + 60, [55, 76]), 16, 0.35, 'chords', 'swell'])));
      const float = (ev, chs) => C.melody(R, per(chs, 4), { range: [67, 84], rhythms: [[8, 8], [12, 4], [16], [4, 4, 8]] }).forEach(([t, m, l, v]) => ev.push([t, 'voice', m, l, v * 0.8, 'melody', l >= 8 ? 'gl+1:-1' : undefined]));
      const P = K.times(prog, 4), chase = piece === 'chase';
      const S = (label, chs, f) => { const ev = []; f(ev, chs); return { name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: chs.length, chords: per(chs, 4), events: ev }; };
      return { title: r(R, ['I Feel Love', 'Chase', 'Love to Love', 'From Here to Eternity', 'E=MC²', 'The Apartment']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: chase ? 130 : 124,
        secs: [S('The sequence', K.times(prog, 2), (ev, chs) => seqBass(ev, chs)), S('Kick on every beat', P, (ev, chs) => { seqBass(ev, chs); four(ev, chs.length, false); }), S('Hats, claps, strings', P, (ev, chs) => { seqBass(ev, chs); four(ev, chs.length, true); pad(ev, chs); }),
          S(chase ? 'Synth lead' : 'The floating melody', P, (ev, chs) => { seqBass(ev, chs); four(ev, chs.length, true); pad(ev, chs); if (chase) C.melody(R, per(chs, 4), { range: [67, 88], rhythms: [[2, 2], [1, 1, 2], [4]] }).forEach(([t, m, l, v]) => ev.push([t, 'lead', m, l, v, 'melody'])); else float(ev, chs); }),
          S('Arpeggios on top', P, (ev, chs) => { seqBass(ev, chs); four(ev, chs.length, true); chs.forEach((c, i) => { for (let s = 0; s < 16; s += 1) ev.push([i * 16 + s, 'arp', fold(pcs(c)[s % 3] + 72, [72, 90]), 0.5, 0.35, 'arp']); }); float(ev, chs); })] };
    } });

  // ── Juan Atkins ──
  W.def({ after: true, cls: 'AtkinsScore', name: 'algoatkins', salt: 0x7ec0, seed: 1985, idea: 'the foundations of techno in Detroit: drum machines (an 808, a 909) as the band, syncopated robotic electro rhythms, futuristic synth stabs and string pads, a machine soul imagining the city of the future.',
    describeAll: 'Electro and techno', pieces: { techno: 'Techno (909, stabs, strings)', electro: 'Electro (808, syncopated, robotic)' },
    knob: { key: 'future', label: 'Futurism', info: 'How many synth layers and sequences pile up over the drums.', def: 60 },
    instruments: ['edrums', 'moog', 'seq', 'strings', 'lead', 'soft', 'pad'], cast: { beat: ['edrums'], bass: ['moog'], stab: ['seq'], str: ['strings'], lead: ['lead'], blip: ['soft'], pad: ['pad'] }, vol: { edrums: 0.95, moog: 0.85, seq: 0.6, strings: 0.6, lead: 0.55, soft: 0.6, pad: 0.6 },
    lead: { parts: ['lead'], inst: 'lead', note: 'the synth lead' }, roles: [[['lead', 'stabs'], 'Lead and stabs'], [['strings'], 'String pads'], [['bass'], 'Bass'], [['beat'], 'Drum machine']], ranges: [[55, 96], [48, 84], [24, 52], [35, 50]], look: { paper: '#000814', line: 'rgba(0,200,255,.14)', ink: '#e0f7ff', ink2: 'rgba(224,247,255,.5)', accent: '#00b4d8', inks: ['#00b4d8', '#ffc300', '#ff006e', '#caf0f8'] },
    build(R, piece, k) {
      const key = r(R, [9, 2, 5]), i = chord(key, true, 'i'), VI = chord(key, false, 'bVI'), VII = chord(key, false, 'bVII'), P = K.times([i, i, VI, VII], 4), electro = piece === 'electro';
      const drums = (ev, bars) => { for (let b = 0; b < bars; b++) { const t0 = b * 16; if (electro) { [0, 6, 10, 11].forEach(s => ev.push([t0 + s, 'beat', 36, 1, 0.85, 'beat'])); [4, 12].forEach(s => ev.push([t0 + s, 'beat', 39, 1, 0.75, 'beat'])); for (let s = 0; s < 16; s += 2) ev.push([t0 + s, 'beat', 42, 1, 0.3, 'beat']); if (b % 4 === 3) [13, 14, 15].forEach(s => ev.push([t0 + s, 'beat', 37, 1, 0.5, 'beat'])); }
        else { for (let s = 0; s < 16; s += 4) ev.push([t0 + s, 'beat', 36, 1, 0.9, 'beat']); for (let s = 2; s < 16; s += 4) ev.push([t0 + s, 'beat', 46, 1, 0.45, 'beat']); [4, 12].forEach(s => ev.push([t0 + s, 'beat', 39, 1, 0.6, 'beat'])); for (let s = 0; s < 16; s++) if (R() < 0.3) ev.push([t0 + s, 'beat', 42, 1, 0.25, 'beat']); } } };
      const bass = (ev, chs) => chs.forEach((c, b) => (electro ? [[0, 0, 1], [3, 0, 1], [6, 12, 1], [8, 0, 1], [10, 7, 1], [14, 10, 1]] : [[2, 0, 1], [6, 0, 1], [10, 0, 1], [14, 12, 1]]).forEach(([s, x, l]) => ev.push([b * 16 + s, 'bass', fold(c.root + 36, [28, 45]) + x, l * 0.9, 0.75, 'bass'])));
      const stabs = (ev, chs) => chs.forEach((c, b) => [3, 6, 11].forEach(s => R() < 0.7 && pcs(c).forEach(p => ev.push([b * 16 + s, 'stab', fold(p + 60, [55, 76]), 0.8, 0.5, 'stabs']))));
      const strings = (ev, chs) => chs.forEach((c, b) => pcs(c).forEach(p => ev.push([b * 16, 'str', fold(p + 60, [55, 79]), 16, 0.32, 'strings', 'swell'])));
      const lead = (ev, chs) => C.melody(R, per(chs, 4), { range: [67, 88], rhythms: [[2, 2, 4], [4, 4], [1, 1, 2, 4]] }).forEach(([t, m, l, v]) => ev.push([t, 'lead', m, l, v * 0.8, 'lead']));
      const S = (label, f) => { const ev = []; f(ev, P); return { name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: P.length, chords: per(P, 4), events: ev }; };
      return { title: electro ? r(R, ['Clear', 'Cosmic Cars', 'Techno City', 'Alleys of Your Mind']) : r(R, ['No UFOs', 'Night Drive', 'Ocean to Ocean', 'Jupiter Jazz', 'Future']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: electro ? 120 : 128,
        secs: [S('Drum machine', (ev, chs) => drums(ev, chs.length)), S('Bass', (ev, chs) => { drums(ev, chs.length); bass(ev, chs); }), S('Stabs and strings', (ev, chs) => { drums(ev, chs.length); bass(ev, chs); stabs(ev, chs); if (k > 0.3) strings(ev, chs); }), S('The future (lead)', (ev, chs) => { drums(ev, chs.length); bass(ev, chs); stabs(ev, chs); strings(ev, chs); lead(ev, chs); if (k > 0.6) for (let t = 0; t < chs.length * 16; t += 1) ev.push([t, 'blip', 84 + [0, 3, 7, 10][t % 4], 0.4, 0.3, 'stabs']); })] };
    } });

  // ── Antipop Consortium ──
  W.def({ after: true, cls: 'AntipopScore', name: 'algoantipop', salt: 0xa71, seed: 2002, idea: 'abstract hip-hop: beats assembled from clicks, glitches and odd synth blips placed off the expected grid, angular basslines, fragments of piano and noise, the groove implied rather than stated.',
    describeAll: 'Abstract beats', pieces: { arrhythmia: 'Clicks and blips', ping: 'Ping-pong (piano fragments)' },
    knob: { key: 'abstract', label: 'Abstraction', info: 'How far the hits wander from the grid and how fragmented the parts are.', def: 60 },
    instruments: ['edrums', 'objects', 'seq', 'soft', 'moog', 'piano', 'hand', 'lead'], cast: { beat: ['edrums'], click: ['objects'], blip: ['seq'], blip2: ['soft'], bass: ['moog'], piano: ['piano'], hand: ['hand'], noise: ['lead'] },
    vol: { edrums: 0.9, objects: 0.6, seq: 0.6, soft: 0.6, moog: 0.85, piano: 0.8, hand: 1, lead: 0.5 }, lead: { parts: ['blips', 'piano'], inst: 'seq', note: 'the blips and fragments' },
    roles: [[['blips', 'piano'], 'Blips and fragments'], [['noise'], 'Noise'], [['bass'], 'Bass'], [['beat', 'clicks'], 'Beat and clicks']], ranges: [[48, 100], [48, 100], [24, 52], [35, 77]], look: BOOTH,
    build(R, piece, k) {
      const key = r(R, [1, 4, 6]);
      const beat = (ev, L) => { const kk = K.euclid(r(R, [3, 5]), 16, r(R, [0, 2, 3])); for (let t = 0; t < L; t++) { if (kk[t % 16]) ev.push([t + (R() - 0.5) * k * 0.5, 'beat', 36, 1, 0.85, 'beat']); if (t % 16 === 8) ev.push([t, 'beat', r(R, [38, 39]), 1, 0.8, 'beat']); if (R() < 0.35) ev.push([t + (R() < k ? 0.5 : 0), 'click', r(R, [44, 42, 36, 37]), 1, 0.3 + 0.3 * R(), 'clicks']); if (R() < 0.15) ev.push([t, 'hand', r(R, [70, 72, 63]), 1, 0.4, 'clicks']); } };
      const blips = (ev, L) => { for (let t = 0; t < L; t += r(R, [1, 2, 3])) if (R() < 0.5) ev.push([t, r(R, ['blip', 'blip2']), 64 + Math.floor(R() * 36), 0.5, 0.45, 'blips', R() < 0.2 ? 'gl+12' : undefined]); };
      const bass = (ev, L) => { const rf = Array.from({ length: 6 }, () => [Math.floor(R() * 16), r(R, [0, 1, 6, -5, 3])]).sort((a, b) => a[0] - b[0]); for (let t = 0; t < L; t += 16) rf.forEach(([s, x]) => ev.push([t + s, 'bass', key + 24 + x, 1.5, 0.75, 'bass'])); };
      const piano = (ev, L) => { const frag = Array.from({ length: 3 }, () => 55 + Math.floor(R() * 30)); for (let t = 0; t < L; t += r(R, [6, 10, 12])) frag.forEach((m, i) => ev.push([t + i * 0.5, 'piano', m, 1, 0.5, 'piano'])); };
      return { title: r(R, ['Ping Pong', 'Human Shield', 'Arrhythmia', 'The Solution', 'NY to Tokyo', 'Silver Heat']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: 96,
        secs: W.secs([['Clicks', 4, (ev, L) => beat(ev, L)], ['Bass enters', 8, (ev, L) => { beat(ev, L); bass(ev, L); }], [piece === 'ping' ? 'Piano fragments' : 'Blips', 8, (ev, L) => { beat(ev, L); bass(ev, L); if (piece === 'ping') piano(ev, L); else blips(ev, L); }], ['Noise and all', 8, (ev, L) => { beat(ev, L); bass(ev, L); blips(ev, L); piano(ev, L); for (let t = 0; t < L; t += 16) ev.push([t + 12, 'noise', 84, 3, 0.4, 'noise', 'gl-24']); }]], 4, 4, W.field(key, C.NMIN)) };
    } });
})();
