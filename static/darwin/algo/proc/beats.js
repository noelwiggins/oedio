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

  // the hands: one theme and a library of movements, each in one innovator's manner (used by Automata)
  function hands(R, k, len) {
      const key = r(R, [2, 4, 7, 9, 11]), sc = [0, 2, 3, 5, 7, 8, 10].map(x => (x + key) % 12);
      const chs = [m7(key), M7(key + 8), M7(key + 3), m7(key + 10)];             // i – VI – III – VII, the theme's four chords
      const deg = [0, 2, 3, 7, 5, 3].map((d, i) => i === 3 ? r(R, [7, 8, 10]) : d);  // the motif, as semitones above the key
      const motif = deg.map(d => fold(key + d + 60, [60, 74]));
      const fifth = m => { const pc = ((m % 12) + 12) % 12; let i = sc.indexOf(pc); if (i < 0) return m + 7; const up = sc[(i + 4) % 7]; return m + ((up - pc + 12) % 12); };   // a fifth up, inside the key
      const hold = 2 + Math.round(4 * k);                                         // bars the last movement's layer stays
      const bars = len || 8, S = 16, P = K.times(chs, bars / 4);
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
        chorale: () => sec('chorale', 'A chorale for strings', 'vc', ev => {
          P.forEach((c, i) => { const v = pcs(c).slice(0, 3).map(p => fold(p + 60, [55, 70])).sort((a, b) => a - b), b0 = fold(c.root + 36, [36, 50]);
            [0, 8].forEach(h => { ev.push([i * S + h, 'vc', b0, 8, 0.5, 'bass']); v.forEach((m, q) => ev.push([i * S + h + (q === 2 && h === 0 && R() < 0.4 ? 2 : 0), q === 2 ? 'str' : 'va', m + (q === 2 ? 12 : 0), 8 - (q === 2 && h === 0 ? 0 : 0), 0.38, 'harmony'])); });
            ev.push([i * S, 'str', motif[i % 6] + 12, 8, 0.42, 'theme']); ev.push([i * S + 8, 'str', motif[(i + 1) % 6] + 12, 8, 0.4, 'theme']); }); }),
        impress: () => sec('impress', 'Parallel chords and a harp (after Debussy)', 'harp', ev => {
          const pent = [0, 2, 4, 7, 9].map(x => (key + 3 + x) % 12);
          P.forEach((c, i) => { for (let s0 = 0; s0 < S; s0++) ev.push([i * S + s0, 'harp', fold(pent[(s0 * 2 + i) % 5] + 60 + 12 * (Math.floor(s0 / 5) % 2), [55, 86]), 2, s0 % 4 ? 0.28 : 0.4, 'harmony']);
            const top = motif[i % 6] + 12; [0, 5, 9].forEach(d => { ev.push([i * S, 'pno', top - 2 - d, 8, 0.32, 'harmony']); ev.push([i * S + 8, 'pno', top - d, 8, 0.34, 'harmony']); });
            if (i % 2) motif.forEach((m, q) => ev.push([i * S + q * 2, 'fl', m + 12, 2, 0.45, 'theme'])); }); }),
        swing: () => sec('swing', 'Swing (after the bebop quintets)', 'up', ev => {
          P.forEach((c, i) => { const ch = pcs(c), nx = P[(i + 1) % P.length], r0 = fold(c.root + 36, [33, 48]);
            [0, 4, 8, 12].forEach((s0, q) => ev.push([i * S + s0, 'up', q === 0 ? r0 : q === 3 ? fold(nx.root + 35, [33, 50]) : fold(ch[q % ch.length] + 36, [33, 50]), 4, 0.6, 'bass']));
            for (let s0 = 0; s0 < S; s0 += 4) { ev.push([i * S + s0, 'kit', 51, 1, 0.45, 'drums']); if (s0 % 8 === 4) { ev.push([i * S + s0 + 2.66, 'kit', 51, 1, 0.32, 'drums']); ev.push([i * S + s0, 'kit', 44, 1, 0.4, 'drums']); } }
            [2.66, 10.66].forEach(s0 => [ch[1], ch[3] ?? ch[2]].forEach(p => ev.push([i * S + s0, 'pno', fold(p + 60, [55, 69]), 2, 0.36, 'harmony'])));
            motif.forEach((m, q) => { const t = q * 2 + (q % 2 ? 0.66 : 0); ev.push([i * S + t, 'sax', i % 2 ? fold(m + [0, 2, -1, 3, -2, 0][q], [55, 80]) : m, 1.5, 0.55, 'theme']); }); }); }),
        ballad: () => sec('ballad', 'A ballad, brushes and muted trumpet', 'ep', ev => {
          P.forEach((c, i) => { pcs(c).slice(0, 4).forEach(p => ev.push([i * S, 'ep', fold(p + 60, [55, 70]), 16, 0.34, 'harmony'])); ev.push([i * S, 'up', fold(c.root + 36, [33, 48]), 8, 0.55, 'bass']); ev.push([i * S + 8, 'up', fold(c.root + 43, [36, 52]), 8, 0.5, 'bass']);
            for (let s0 = 0; s0 < S; s0 += 2) ev.push([i * S + s0, 'kit', s0 % 8 === 4 ? 38 : 42, 1, s0 % 8 === 4 ? 0.18 : 0.12, 'drums']);
            if (i % 2 === 0) motif.forEach((m, q) => ev.push([i * S + q * 3, 'hmn', m, 3, 0.45, 'theme'])); }); }),
        acid: () => sec('acid', 'A sequencer line and a drum machine (acid house)', 'seq', ev => {
          const pat = Array.from({ length: 16 }, (_, q) => [motif[q % 6], R() < 0.3 ? 12 : 0, R() < 0.35]);
          for (let t = 0; t < bars * S; t++) { const [m, o, acc] = pat[t % 16]; if (t % 16 !== 15) ev.push([t, 'seq', m + o - 12, 1, acc ? 0.6 : 0.36, 'theme']);
            if (t % 4 === 0) ev.push([t, 'mpc', 36, 1, 0.85, 'drums']); if (t % 4 === 2) ev.push([t, 'mpc', 46, 0.5, 0.35, 'drums']); if (t % 8 === 4) ev.push([t, 'mpc', 39, 1, 0.55, 'drums']); }
          P.forEach((c, i) => [0, 2, 3, 6, 8, 10, 11, 14].forEach((s0, q) => ev.push([i * S + s0, 'bass', fold(c.root + 36, [28, 47]) + (q % 3 === 2 ? 12 : 0), 1.5, 0.6, 'bass']))); }),
        gamelan: () => sec('gamelan', 'Balungan and imbal on sarons (after Javanese gamelan)', 'saron', ev => {
          const bal = motif.concat([motif[4], motif[2]]);
          for (let t = 0; t < bars * S; t += 4) { const m = bal[(t / 4) % 8]; ev.push([t, 'saron', m, 4, 0.6, 'theme']); ev.push([t, 'saron', m - 12, 4, 0.45, 'harmony']); ev.push([t + 1, 'saron', m + 12, 1, 0.3, 'answer']); ev.push([t + 3, 'saron', bal[(t / 4 + 1) % 8] + 12, 1, 0.28, 'answer']); }
          for (let b = 0; b < bars; b++) { if (b % 2 === 1) ev.push([b * S + 15, 'gong', 52, 8, 0.6, 'drums']); [[0, 62], [3, 63], [6, 62], [10, 64], [12, 63], [14, 62]].forEach(([s0, n]) => ev.push([b * S + s0, 'hand', n, 1, 0.42, 'drums'])); } }),
        afro: () => sec('afro', 'Interlocking ostinatos over a bell (West and Central African)', 'mbira', ev => {
          const bell = 'x.x.x..x.x.x..x.';
          for (let t = 0; t < bars * S; t++) { if (bell[t % 16] === 'x') ev.push([t, 'perc', 67, 1, 0.38, 'drums']); if (t % 4 === 0) ev.push([t, 'perc', t % 8 ? 63 : 64, 1, 0.45, 'drums']); if (t % 3 === 0) ev.push([t, 'mbira', motif[(t / 3) % 6], 2, 0.42, 'theme']); if (t % 4 === 2) ev.push([t, 'bal', motif[(t / 2 + 3) % 6] + 12, 1, 0.34, 'answer']); }
          P.forEach((c, i) => [0, 3, 6, 10].forEach(s0 => ev.push([i * S + s0, 'bass', fold(c.root + 36, [28, 47]), 2, 0.55, 'bass']))); }),
        boom: () => sec('boom', 'Boom-bap with a chopped piano (after the golden era)', 'pno', ev => {
          mpc(ev, R, { pat: PATS.boom, bars, who: 'kit', swing: 0.58, drunk: 0.4, drop: true });
          const sl = record(R, chs, 55); pads(ev, R, sl, '0.....1...2...3.', { bars, who: 'pno', vel: 0.48, bass: (t, s0, len) => ev.push([t, 'up', fold(s0.root + 36, [28, 47]), Math.min(len, 4), 0.62, 'bass']) }); }),
        donut: () => sec('donut', 'Short chops that never sit still (after Donuts)', 'str', ev => {
          mpc(ev, R, { pat: PATS.donut, bars, who: 'mpc', swing: 0.55, drunk: 0.7, drop: true, repeat: 0.1 });
          const sl = record(R, chs, 58); pads(ev, R, sl, b => ['0..*1..*2..*3...', '01..2...0..1..3.', '0.1.0.2.0.1.0.3.'][b % 3], { bars, who: 'str', vel: 0.45, rotate: 1, bass: (t, s0, len) => ev.push([t, 'bass', fold(s0.root + 36, [28, 47]), Math.min(len, 2), 0.6, 'bass']) }); }),
        motorik: () => sec('motorik', 'Motorik: the straight road (after Neu! and Can)', 'g1', ev => {
          for (let t = 0; t < bars * S; t++) { if (t % 8 === 0 || t % 16 === 10) ev.push([t, 'kit', 36, 1, 0.75, 'drums']); if (t % 8 === 4) ev.push([t, 'kit', 38, 1, 0.7, 'drums']); if (t % 2 === 0) ev.push([t, 'kit', 42, 1, 0.35, 'drums']); }
          P.forEach((c, i) => { const r0 = fold(c.root + 36, [28, 47]); for (let s0 = 0; s0 < S; s0 += 2) { ev.push([i * S + s0, 'bass', r0, 1.5, 0.6, 'bass']); ev.push([i * S + s0, 'g1', fold(c.root + 55, [50, 62]), 2, 0.35, 'harmony']); ev.push([i * S + s0, 'g1', fold(c.root + 62, [57, 69]), 2, 0.3, 'harmony']); }
            ev.push([i * S, 'org', fold(c.root + 60, [55, 67]), 16, 0.3, 'harmony']); if (i >= 2) motif.forEach((m, q) => ev.push([i * S + q * 2 + 1, 'g2', m + 12, 2, 0.34, 'theme'])); }); }),
      };
      // the hand-over: the last movement's carrier layer stays for the first bars, fading, so no change is a cut
      const relay = list => list.map((x, i) => { if (!i) return x; const prev = list[i - 1], keep = prev.events.filter(e => e[1] === prev.carrier && e[0] < hold * S);
        x.events = x.events.concat(keep.map(e => [e[0], e[1], e[2], e[3], e[4] * 0.75 * (1 - e[0] / (hold * S)), e[5], e[6]])); return x; });
      const blend = (a, b, label) => { const A = M[a](), B = M[b](); A.events = A.events.concat(B.events.map(e => [e[0], e[1], e[2], e[3], e[4] * 0.8, e[5] === 'theme' ? 'answer' : e[5], e[6]])); A.label = label; A.name = a + '-' + b; return A; };
      return { M, relay, blend, key, motif, chs, P };
  }

  // ── Automata: compositions by rule, from each family of the library, and a mashup of them all ──
  // An automaton makes the choices a composer makes (which movements, in what order, a key, a motif, tempo, whether two
  // hands play at once, how long a hand-over lasts) by drawing on one family's techniques. Each performance is new.
  const FAM = {
    classical: { label: 'Classical and minimal', pool: ['reich', 'glass', 'bach', 'impress'], open: 'chorale', close: 'eno', tempo: [76, 84, 92], first: ['cello', 'viola', 'vlns'] },
    jazz: { label: 'Jazz', pool: ['swing', 'trane', 'swing'], open: 'ballad', close: 'ballad', tempo: [96, 104, 112], first: ['rhodes', 'upright', 'kit', 'harmon'] },
    electronic: { label: 'Electronic', pool: ['kraft', 'acid', 'reich', 'dilla'], open: 'eno', close: 'eno', tempo: [112, 118, 124], first: ['piano', 'drone'] },
    hiphop: { label: 'Hip-hop and beats', pool: ['dilla', 'donut', 'boom'], open: 'boom', close: 'donut', tempo: [86, 90, 94], first: ['kit', 'piano', 'upright'] },
    world: { label: 'Raga, gamelan and African', pool: ['raga', 'afro', 'gamelan'], open: 'raga', close: 'gamelan', tempo: [92, 100, 108], first: ['sitar', 'tabla'] },
    rock: { label: 'Rock and kraut', pool: ['radiohead', 'kraft', 'motorik'], open: 'motorik', close: 'radiohead', tempo: [118, 124, 132], first: ['kit', 'moog', 'guitar', 'hammond'] },
    mashup: { label: 'Mashup: every family', pool: ['reich', 'glass', 'bach', 'raga', 'dilla', 'kraft', 'radiohead', 'trane', 'gamelan', 'afro', 'acid', 'swing', 'impress', 'motorik'], open: 'eno', close: 'eno', tempo: [96], first: ['piano', 'drone'] },
  };
  const TITLES = { classical: ['Study in Shifting Light', 'Canon and Field', 'Chorale for an Empty Hall', 'Five Arrivals'], jazz: ['Late Set', 'Changes on a Rainy Street', 'Blue Relay', 'After Hours Automaton'],
    electronic: ['Machine Weather', 'Pattern Garden', 'Night Circuit', 'Signal and Bloom'], hiphop: ['Dust and Swing', 'Crate Logic', 'Pads at 4am', 'Loose Grid'],
    world: ['River of Cycles', 'Bells, Bronze and Strings', 'Three Shores', 'Tala and Balungan'], rock: ['Autobahn Dawn', 'Straight Road, Crooked Light', 'Interlock', 'Signal Fire'], mashup: ['The Whole Library', 'Hand to Hand', 'Every Room at Once', 'Relay for All Hands'] };
  const ALL_INSTS = ['piano', 'drone', 'marimba', 'vibes', 'hpsi', 'cello', 'viola', 'sitar', 'tabla', 'rhodes', 'edrums', 'moog', 'seq', 'tenorsax', 'upright', 'kit', 'guitar', 'acgtr', 'vlns', 'strings', 'charp', 'flute', 'harmon', 'saron', 'gong', 'hand', 'perc', 'mbira', 'balafon', 'hammond'];
  const HCAST = { pno: ['piano'], drone: ['drone'], mar: ['marimba'], mar2: ['vibes', 'marimba'], hpsi: ['hpsi', 'piano'], vc: ['cello'], va: ['viola', 'cello'], sitar: ['sitar'], tabla: ['tabla'], ep: ['rhodes'], mpc: ['edrums'], bass: ['moog'], seq: ['seq'], sax: ['tenorsax'], up: ['upright'], kit: ['kit'], g1: ['guitar'], g2: ['acgtr', 'guitar'], str: ['vlns'], sm: ['strings'],
    harp: ['charp', 'piano'], fl: ['flute'], hmn: ['harmon'], saron: ['saron', 'vibes'], gong: ['gong'], hand: ['hand'], perc: ['perc'], mbira: ['mbira', 'marimba'], bal: ['balafon', 'marimba'], org: ['hammond'] };
  const HVOL = { piano: 0.9, drone: 0.3, marimba: 0.9, vibes: 0.8, hpsi: 0.8, cello: 0.8, viola: 0.7, sitar: 1, tabla: 0.9, rhodes: 0.85, edrums: 0.9, moog: 0.8, seq: 0.6, tenorsax: 0.8, upright: 0.9, kit: 1.1, guitar: 0.7, acgtr: 0.8, vlns: 0.5, strings: 0.6, charp: 0.9, flute: 0.8, harmon: 0.8, saron: 0.9, gong: 0.7, hand: 0.9, perc: 0.9, mbira: 1, balafon: 1, hammond: 0.6 };
  W.def({ after: true, ownTitles: true, minSecs: 60, first: piece => (FAM[piece] || {}).first || null, cls: 'AutomataScore', name: 'algoautomata', salt: 0xa070, seed: 2026,
    idea: 'compositions by rule: an automaton chooses the movements, their order, a key, a motif, a tempo, which hands play together and how long each hand-over lasts, drawing on one family of the library\'s techniques, or on all of them at once.',
    describeAll: 'Any family', pieces: Object.fromEntries(Object.entries(FAM).map(([k, f]) => [k, f.label])),
    knob: { key: 'handover', label: 'Hand-over', info: 'How long each movement keeps the last one\'s layer before letting it go.', def: 55 },
    instruments: ALL_INSTS, ens: ALL_INSTS, cast: HCAST, vol: HVOL,
    lead: { parts: ['theme'], inst: 'piano', note: 'the theme, in whichever hand has it' },
    roles: [[['theme'], 'The theme'], [['answer', 'canon'], 'Answer and canon'], [['harmony', 'pad'], 'Harmony and drone'], [['bass'], 'Bass'], [['drums'], 'Drums']], ranges: [[55, 88], [48, 84], [36, 84], [24, 52], [35, 70]],
    look: { paper: '#0e1318', line: 'rgba(200,230,255,.08)', ink: '#e8f1f8', ink2: 'rgba(232,241,248,.5)', accent: '#7fe3c4', inks: ['#7fe3c4', '#f2b84b', '#e86f8a', '#8fb3ff', '#e8f1f8'] },
    build(R, piece, k) {
      const F = FAM[piece], H = hands(R, k, piece === 'mashup' ? 12 : 16), M = H.M;
      const n = piece === 'mashup' ? 7 + Math.floor(R() * 2) : 4 + Math.floor(R() * 2), pool = F.pool.slice().sort(() => R() - 0.5);
      let p2 = pool.filter(x => x !== F.open && x !== F.close); if (p2.length < 2) p2 = pool;
      let mids = []; for (let i = 0; mids.length < n - 2 && i < 60; i++) { const x = p2[i % p2.length], prev = mids.length ? mids[mids.length - 1] : F.open; if (prev !== x) mids.push(x); }
      if (mids.length > 1 && mids[mids.length - 1] === F.close) mids.pop();
      // the busiest movement goes just past the middle, so the piece builds and comes home
      const energy = { eno: 0, chorale: 1, ballad: 1, impress: 1, raga: 2, glass: 2, bach: 2, reich: 3, swing: 3, gamelan: 3, afro: 4, boom: 3, trane: 4, dilla: 4, donut: 4, kraft: 4, acid: 5, motorik: 5, radiohead: 5 };
      mids.sort((a, b) => energy[a] - energy[b]); const peak = mids.pop(); mids.splice(Math.ceil(mids.length * 0.62), 0, peak);
      let list = [F.open].concat(mids, [F.close]).map((x, i, a) => {
        if (i > 0 && i < a.length - 1 && R() < (piece === 'mashup' ? 0.45 : 0.2)) { const y = r(R, F.pool.filter(z => z !== x)); return H.blend(x, y, `${M[x]().label.replace(/ \(after .*\)$/, '')} with ${M[y]().label.toLowerCase().replace(/ \(after .*\)$/, '')}`); }
        return M[x](); });
      list = H.relay(list);
      return { title: r(R, TITLES[piece]), keyPc: H.key, minor: true, beats: 4, sub: 4, tempo: r(R, F.tempo), secs: list };
    } });

  // ── Magnum opus: a long composition built on a real mathematical or astronomical structure, chosen from many ──
  // Each principle fixes the form, the rhythms and the pitches; the automaton's choices (orchestration, phases, motif,
  // tempo) vary by seed. OpusSearch composes candidates, judges each on harmony, rhythm, narrative arc, unity and
  // sonic variety, and keeps the best; the house opus for each principle is the best of a long search run in advance.
  const TRAPPIST = [['h', 18.7729], ['g', 12.35294], ['f', 9.20669], ['e', 6.09965], ['d', 4.04961], ['c', 2.42182], ['b', 1.51087]];   // orbital periods, days (Agol et al. 2021)
  // Kepler, Harmonices Mundi (1619): each planet's slowest and fastest angular speed seen from the Sun, as a musical ratio
  const KEPLER = [['Saturn', 29.457, 4 / 5, 43], ['Jupiter', 11.862, 5 / 6, 47], ['Mars', 1.881, 2 / 3, 53], ['Earth', 1, 15 / 16, 67], ['Venus', 0.615, 24 / 25, 76], ['Mercury', 0.241, 5 / 12, 72]];
  const PHI = (1 + Math.sqrt(5)) / 2, GA = 2 * Math.PI * (1 - 1 / PHI);
  const euclid = (k, n) => { const out = []; for (let i = 0; i < n; i++) out.push(Math.floor((i + 1) * k / n) - Math.floor(i * k / n)); return out; };   // Bjorklund-equivalent
  const pisano7 = (n) => { const out = [0, 1]; while (out.length < n) out.push((out[out.length - 1] + out[out.length - 2]) % 7); return out; };
  function opusBuild(R, piece) {
    const S = 16, key = r(R, [0, 2, 5, 7, 9]), tempo = r(R, [72, 76, 80, 84]), ev = [], secs = [];
    const acts = { trappist: [['star', 'I. The star alone', 8], ['accretion', 'II. Accretion: the outer worlds', 14], ['resonance', 'III. Resonance: seven orbits locked', 18], ['alignment', 'IV. Alignment', 14], ['transit', 'V. Transit', 10]],
      golden: [['seed', 'I. Seed', 8], ['spiral', 'II. Spiral', 13], ['growth', 'III. Growth', 21], ['bloom', 'IV. Bloom at the golden section', 13], ['seed2', 'V. The seed again', 8]],
      kepler: [['sun', 'I. The Sun', 8], ['spheres', 'II. The spheres enter', 14], ['motion', 'III. Contrary motions', 16], ['harmonia', 'IV. Harmonia: the rare consonance', 12], ['earth', 'V. Mi, fa, mi: the Earth alone', 8]] }[piece];
    const total = acts.reduce((a, x) => a + x[2], 0) * S, starts = []; let acc = 0; for (const a of acts) { starts.push(acc); acc += a[2] * S; }
    const actAt = t => { let i = 0; while (i + 1 < starts.length && t >= starts[i + 1]) i++; return i; };
    const push = (t, role, m, len, vel, part, shape) => { if (t >= 0 && t < total) ev.push([t, role, m, len, vel, part, shape]); };
    const pick = (a) => a[Math.floor(R() * a.length)];
    const drumsAct = new Set([2, 3]);
    if (piece === 'trappist') {
      // pitch from orbital frequency (relative to planet h), rhythm from the orbits themselves: one note per orbit
      const base = 36 + key, sp = 2 / 1.51087 * (0.9 + 0.3 * R()), enter = [0, 1, 1, 1, 2, 2, 2];
      const insts = [pick(['vcs', 'cello']), pick(['cello', 'horn']), pick(['charp', 'marimba']), pick(['marimba', 'vibes']), pick(['vibes', 'saron']), pick(['glock', 'chimes', 'saron']), pick(['glock', 'vibes'])];
      const pl = TRAPPIST.map(([nm, P], i) => ({ nm, P: P * sp, m: base + 12 * Math.log2(TRAPPIST[0][1] / P), ph: R() * P * sp, inst: insts[i], i }));
      const chord = pl.map(p => p.m);
      // the star: a low drone on the outer planet's pitch and its fifth, all the way
      for (let t = 0; t < total; t += 64) { push(t, 'drone', base - 12, 64, actAt(t) === 4 ? 0.3 : 0.4, 'harmony', 'swell'); push(t + 8, 'drone', base - 5, 56, 0.22, 'harmony', 'swell'); }
      pl.forEach(p => { for (let t = p.ph; t < total; t += p.P) { const a = actAt(t); if (a < enter[p.i] || (a === 4 && p.i > 6 - Math.floor((t - starts[4]) / (acts[4][2] * S) * 7))) continue;
        const v = (a === 3 ? 0.55 : 0.42) * (0.85 + 0.3 * R()); push(t, p.inst, p.m + (p.i >= 5 ? 0 : 12 * (R() < 0.25)), Math.min(p.P, 8), v, p.i < 2 ? 'bass' : p.i < 4 ? 'harmony' : 'theme'); } });
      // conjunctions: moments when five or more planets are near the same orbital phase; the strongest in act IV is the climax
      const phase = (p, t) => (((t - p.ph) / p.P) % 1 + 1) % 1, conj = [];
      for (let t = 0; t < total; t += 1) { const ph = pl.map(p => phase(p, t)); let best = 0; for (const c of ph) best = Math.max(best, ph.filter(x => Math.min(Math.abs(x - c), 1 - Math.abs(x - c)) < 0.08).length); if (best >= 5) conj.push([t, best]); }
      const inIV = conj.filter(([t]) => actAt(t) === 3).sort((a, b) => b[1] - a[1]); const climax = inIV.length ? inIV[0][0] : starts[3] + 8 * S;
      conj.forEach(([t, n]) => { if (actAt(t) >= 1) push(t, 'gong', 52, 8, 0.25 + 0.08 * (n - 5), 'drums'); });
      push(climax, 'gong', 52, 16, 0.8, 'drums'); chord.forEach(m => push(climax - 16, 'choir', Math.max(48, Math.min(76, m + 12 * Math.round((62 - m) / 12))), 32, 0.5, 'harmony', 'swell'));
      // resonance rhythm (acts III–IV): the chain's integer ratios 8:5:3:2 as interlocking drum cycles
      for (let t = starts[2]; t < starts[4]; t++) { const a = actAt(t), x = t - starts[2]; if (x % 8 === 0) push(t, 'kit', 36, 1, 0.7, 'drums'); if (x % 5 === 0) push(t, 'perc', 63, 1, 0.45, 'drums'); if (x % 3 === 0) push(t, 'perc', 64, 1, 0.35, 'drums'); if (x % 16 === 12) push(t, 'kit', 38, 1, 0.6, 'drums'); if (a === 3 && x % 2 === 1) push(t, 'kit', 42, 1, 0.28, 'drums'); }
      // the narrative thread: a song made of the resonance chord, durations in the chain's ratios, in acts II, IV and V
      const song = [3, 4, 2, 5, 4, 3, 1, 2].map(i => chord[i] + (i < 3 ? 24 : 12)), dur = [8, 5, 3, 3, 5, 8, 3, 13];
      [[0, 'glass', 1], [1, 'horn', 1], [3, 'vlns', 0.5], [4, 'cello', 2]].forEach(([a, inst, aug]) => { let t = starts[a] + (a === 0 ? 3 : 2) * S; song.forEach((m, i) => { push(t, inst, inst === 'cello' ? m - 24 : m, dur[i] * aug, 0.5, 'theme'); t += dur[i] * aug; }); });
    } else if (piece === 'golden') {
      // Fibonacci everywhere: act lengths 8, 13, 21, 13, 8 bars; the climax at the golden section; melody from the
      // Fibonacci numbers mod 7 (a 16-step Pisano cycle) on the scale; Euclidean rhythms E(3,5), E(5,8), E(8,13), E(13,21)
      const sc = [0, 2, 3, 5, 7, 8, 10], deg = pisano7(16), mel = deg.map(d => 60 + key + sc[d] + (d > 4 ? -12 : 0));
      const layers = [[3, 5, pick(['marimba', 'charp']), 60, 0], [5, 8, pick(['vibes', 'saron']), 72, 1], [8, 13, pick(['piano', 'hpsi']), 55, 1], [13, 21, pick(['perc', 'hand']), 0, 2]];
      const chordsAt = i => { const d = deg[i % 16]; return [0, 2, 4].map(q => key + sc[(d + q) % 7] + 12 * Math.floor((d + q) / 7)); };
      for (let b = 0; b < total / S; b++) { const a = actAt(b * S), ch = chordsAt(b * 3); push(b * S, 'vcs', 36 + ((ch[0] % 12) + 12) % 12, 16, a === 3 ? 0.5 : 0.35, 'bass');
        if (a >= 1) ch.forEach((m, q) => push(b * S + q * 0.2, 'vlns', 60 + ((m % 12) + 12) % 12, 16, a === 3 ? 0.36 : 0.2, 'harmony', 'swell')); }
      layers.forEach(([k2, n, inst, reg, enterAct]) => { const pat = euclid(k2, n); let ni = 0;
        for (let t = 0; t < total; t++) { const a = actAt(t); if (a < enterAct || (a === 4 && enterAct > 0)) continue; if (!pat[t % n]) continue;
          if (inst === 'perc' || inst === 'hand') push(t, inst, inst === 'perc' ? [63, 64, 67][ni++ % 3] : [62, 63, 64][ni++ % 3], 1, 0.4, 'drums');
          else push(t, inst, mel[ni++ % 16] + (reg - 60), 2, (a === 3 ? 0.55 : 0.4) * (0.8 + 0.4 * R()), 'answer', undefined); } });
      // phyllotaxis: the theme's notes placed around the stereo field by the golden angle, entering at Fibonacci bars
      const fib = [1, 2, 3, 5, 8, 13, 21, 34, 55]; let n0 = 0;
      for (let a = 0; a < 5; a++) { const lead = [pick(['flute', 'oboe']), 'horn', pick(['cello', 'viola']), 'vlns', 'flute'][a]; let t = starts[a] + S;
        while (t < starts[a] + acts[a][2] * S - 4) { const m = mel[n0 % 16] + (a === 3 ? 12 : 0) + (a === 4 ? 0 : 0); push(t, lead, (lead === 'cello' ? m - 12 : m), fib[(n0 % 4) + 1], 0.5, 'theme'); t += fib[(n0 % 4) + 1] + (a === 2 ? 0 : 1); n0++; } }
      // the bloom: drums and choir at the golden section of the whole
      const gs = Math.round(total / PHI / S) * S; push(gs, 'gong', 52, 16, 0.75, 'drums'); push(gs, 'timp', 41, 2, 0.8, 'drums');
      chordsAt(7).forEach(m => push(gs - 8, 'choir', 60 + ((m % 12) + 12) % 12, 40, 0.5, 'harmony', 'swell'));
      for (let t = starts[3]; t < starts[4]; t++) { const x = t - starts[3], e8 = euclid(8, 13)[x % 13], e5 = euclid(5, 8)[x % 8]; if (e8) push(t, 'kit', 36, 1, 0.6, 'drums'); if (e5 && x % 2) push(t, 'kit', 38, 1, 0.45, 'drums'); push(t, 'kit', 42, 1, 0.2 + 0.1 * (x % 3 === 0), 'drums'); }
    } else {
      // Kepler: each planet sings between its slowest and fastest speed (Kepler's own ratios), its pitch following its
      // real angular speed round an eccentric orbit (Kepler's equation solved for each note); the Earth's semitone is mi-fa
      const yr = 32 * (0.9 + 0.25 * R()), pulse = [16, 8, 4, 2, 2, 1].map(p => p * r(R, [1, 1, 2])), insts = [pick(['vcs', 'tuba']), pick(['horn', 'cello']), pick(['charp', 'marimba']), pick(['vlns', 'flute']), pick(['glass', 'flute']), pick(['glock', 'vibes'])];
      const P = KEPLER.map(([nm, T, ratio, lo], i) => { const rr = 1 / ratio, e = (Math.sqrt(rr) - 1) / (Math.sqrt(rr) + 1); return { nm, T: T * yr, e, lo: lo + key - 7, span: 12 * Math.log2(rr), ph: R(), inst: insts[i], pulse: pulse[i], enter: [1, 1, 1, 1, 1, 1][i] + (i > 2 ? 0 : 0), i }; });
      const pitchAt = (p, t) => { const M = 2 * Math.PI * ((t / p.T + p.ph) % 1); let E = M; for (let q = 0; q < 6; q++) E = E - (E - p.e * Math.sin(E) - M) / (1 - p.e * Math.cos(E));
        const nu = 2 * Math.atan2(Math.sqrt(1 + p.e) * Math.sin(E / 2), Math.sqrt(1 - p.e) * Math.cos(E / 2)), w = (1 + p.e * Math.cos(nu)) ** 2, wmin = (1 - p.e) ** 2, wmax = (1 + p.e) ** 2;
        return p.lo + p.span * Math.log2(w / wmin) / Math.log2(wmax / wmin); };
      // the Sun: a drone throughout; planets enter one by one in act II, outermost first
      for (let t = 0; t < total; t += 64) push(t, 'drone', 36 + key, 64, 0.28, 'harmony', 'swell');
      P.forEach(p => { const tin = p.i === 0 ? starts[0] + 4 * S : starts[1] + p.i * 2 * S;
        for (let t = tin; t < total; t += p.pulse) { const a = actAt(t); if (a === 4 && p.nm !== 'Earth') continue; const m = pitchAt(p, t);
          push(t, p.inst, p.nm === 'Earth' && a === 4 ? (m - p.lo < p.span / 2 ? p.lo : p.lo + 1) : m, Math.max(p.pulse, 2), (a === 3 ? 0.5 : 0.36) * (0.85 + 0.3 * R()), p.i < 2 ? 'bass' : p.i < 4 ? 'harmony' : 'theme'); } });
      // harmonia: find the most consonant moment of the whole in act IV, and set the climax there
      const rough = [0, 1, 0.35, 0.12, 0.1, 0.05, 0.6, 0.04, 0.1, 0.12, 0.35, 0.8];
      let best = starts[3] + S, bv = 9; for (let t = starts[3]; t < starts[4] - 2 * S; t += 2) { const ms = P.map(p => pitchAt(p, t)); let s = 0; for (let x = 0; x < ms.length; x++) for (let y = x + 1; y < ms.length; y++) s += rough[Math.round(Math.abs(ms[x] - ms[y])) % 12]; if (s < bv) { bv = s; best = t; } }
      P.forEach(p => push(best - 12, 'choir', Math.max(48, Math.min(76, pitchAt(p, best) + 12 * Math.round((62 - pitchAt(p, best)) / 12))), 28, 0.5, 'harmony', 'swell'));
      push(best, 'gong', 52, 16, 0.8, 'drums'); push(best, 'timp', 41, 2, 0.75, 'drums');
      // contrary motions (act III): the planets' pulse ratios as drums, 16 against 8 against 3 (Mars to Earth, near 15:8)
      for (let t = starts[2]; t < starts[4]; t++) { const x = t - starts[2]; if (x % 16 === 0 || x % 16 === 6) push(t, 'kit', 36, 1, 0.65, 'drums'); if (x % 15 === 8) push(t, 'kit', 38, 1, 0.6, 'drums'); if (x % 3 === 0) push(t, 'perc', 63, 1, 0.32, 'drums'); if (x % 8 === 4) push(t, 'perc', 64, 1, 0.4, 'drums'); if (actAt(t) === 3 && x % 2 === 0) push(t, 'kit', 42, 1, 0.25, 'drums'); }
      // the thread: the Earth's mi-fa as a song on the cello, in acts II and V
      [[0, 'cello'], [1, 'cello'], [4, 'cello']].forEach(([a, inst]) => { let t = starts[a] + (a === 0 ? 3 * S : S); for (let q = 0; q < 6; q++) { push(t, inst, 55 + key - 7 + (q % 2), 6, 0.8, 'theme'); t += 8; } });
    }
    // cut the events into the acts (each act is a section with its own events, times from its start)
    const scD = [0, 2, 3, 5, 7, 8, 10], chordOf = d => [0, 3, 4].includes(d % 7) ? m7(key + scD[d % 7]) : M7(key + scD[d % 7]), fibD = pisano7(16);
    acts.forEach(([name, label, bars], i) => { const t0 = starts[i], t1 = t0 + bars * S, ch = Array.from({ length: bars }, (_, b) => piece === 'golden' ? chordOf(fibD[((t0 / S + b) * 3) % 16]) : m7(key));
      secs.push({ name, label, bars, chords: per(ch, 4), events: ev.filter(e => e[0] >= t0 && e[0] < t1).map(e => [e[0] - t0, ...e.slice(1)]), keyPc: key }); });
    const T = { trappist: 'Seven Worlds in Resonance (TRAPPIST-1)', golden: 'The Golden Section', kepler: 'Harmonices Mundi (after Kepler, 1619)' }[piece];
    return { title: 'Magnum Opus: ' + T, keyPc: key, minor: true, beats: 4, sub: 4, tempo, secs };
  }
  // judging a composition: harmony (roughness kept in a band), rhythm (syncopation and how many cycles run at once),
  // narrative (a density curve that rises to a climax near the golden section and falls), unity (the theme's intervals
  // recur), variety (how many instruments, and change between acts)
  function opusJudge(P) {
    const S = 16, rough = [0, 1, 0.35, 0.12, 0.1, 0.05, 0.6, 0.04, 0.1, 0.12, 0.35, 0.8]; let off = 0; const all = [];
    P.secs.forEach(x => { for (const e of x.events) all.push([e[0] + off, ...e.slice(1)]); off += x.bars * S; });
    const total = off, nb = Math.ceil(total / S), dens = new Array(nb).fill(0), on = [];
    for (const e of all) { const b = Math.floor(e[0] / S); if (b < nb) dens[b] += e[4]; }
    const mx = Math.max(...dens) || 1, cp = 0.62, arc = dens.map((d, i) => { const x = (i + 0.5) / nb; const target = x < cp ? 0.15 + 0.85 * Math.pow(x / cp, 1.3) : 1 - 0.85 * Math.pow((x - cp) / (1 - cp), 0.8); return 1 - Math.abs(d / mx - target); });
    const narrative = arc.reduce((a, b) => a + b, 0) / nb;
    let hs = 0, hn = 0; for (let t = 0; t < total; t += 4) { const ms = all.filter(e => e[0] <= t && e[0] + e[3] > t && typeof e[2] === 'number' && e[5] !== 'drums').map(e => e[2]); if (ms.length < 2) continue; let s = 0, c = 0; for (let x = 0; x < ms.length; x++) for (let y = x + 1; y < ms.length; y++) { s += rough[Math.round(Math.abs(ms[x] - ms[y])) % 12]; c++; } hs += Math.max(0, 1 - Math.abs(s / c - 0.22) * 3); hn++; }
    const harmony = hn ? hs / hn : 0;
    const dr = all.filter(e => e[5] === 'drums'), weak = dr.filter(e => Math.round(e[0]) % 4 !== 0).length / (dr.length || 1), rhythm = Math.max(0, 1 - Math.abs(weak - 0.45) * 2.2) * Math.min(1, dr.length / (total / 3));
    const th = all.filter(e => e[5] === 'theme').sort((a, b) => a[0] - b[0]).map(e => e[2]), iv = []; for (let i = 1; i < th.length; i++) iv.push(Math.round(th[i] - th[i - 1]));
    const grams = {}; for (let i = 2; i < iv.length; i++) { const g = iv.slice(i - 2, i + 1).join(','); grams[g] = (grams[g] || 0) + 1; } const rep = Object.values(grams).filter(v => v > 1).reduce((a, b) => a + b, 0) / (iv.length || 1), unity = Math.min(1, rep * 1.6);
    const perAct = P.secs.map(x => new Set(x.events.map(e => e[1])).size), variety = Math.min(1, Math.max(...perAct) / 9) * 0.6 + Math.min(1, new Set(all.map(e => e[1])).size / 12) * 0.4;
    const score = 0.3 * narrative + 0.25 * harmony + 0.2 * rhythm + 0.12 * unity + 0.13 * variety;
    return { score, narrative, harmony, rhythm, unity, variety, notes: all.length };
  }
  W.def({ after: true, ownTitles: true, first: piece => ({ trappist: ['drone', 'cello', 'vcs'], golden: ['marimba', 'charp', 'vcs', 'cello'], kepler: ['drone', 'vcs', 'tuba'] }[piece] || null), cls: 'OpusScore', name: 'algoopus', salt: 0x0905, seed: 1619, minSecs: 60,
    idea: 'a long composition whose form, rhythms and pitches come from a real structure in mathematics or astronomy: the resonant orbits of the seven TRAPPIST-1 planets, the golden ratio and the Fibonacci numbers, or Kepler\'s harmony of the planets (1619); the automaton composes many candidates, judges each on harmony, rhythm, narrative arc, unity and variety, and plays the best.',
    describeAll: 'Any principle', pieces: { trappist: 'Seven Worlds in Resonance (TRAPPIST-1)', golden: 'The Golden Section (Fibonacci)', kepler: 'Harmonices Mundi (Kepler)' },
    instruments: ['drone', 'cello', 'vcs', 'horn', 'charp', 'marimba', 'vibes', 'saron', 'glock', 'chimes', 'choir', 'gong', 'kit', 'perc', 'vlns', 'hpsi', 'piano', 'hand', 'flute', 'oboe', 'viola', 'timp', 'tuba', 'glass'],
    ens: ['drone', 'cello', 'vcs', 'horn', 'charp', 'marimba', 'vibes', 'saron', 'glock', 'chimes', 'choir', 'gong', 'kit', 'perc', 'vlns', 'hpsi', 'piano', 'hand', 'flute', 'oboe', 'viola', 'timp', 'tuba', 'glass'],
    cast: Object.fromEntries(['drone', 'cello', 'vcs', 'horn', 'charp', 'marimba', 'vibes', 'saron', 'glock', 'chimes', 'choir', 'gong', 'kit', 'perc', 'vlns', 'hpsi', 'piano', 'hand', 'flute', 'oboe', 'viola', 'timp', 'tuba', 'glass'].map(n => [n, [n]])),
    vol: { drone: 0.35, cello: 0.85, vcs: 0.8, horn: 1.2, charp: 0.9, marimba: 0.8, vibes: 0.5, saron: 0.7, glock: 0.45, chimes: 0.55, choir: 0.7, gong: 0.7, kit: 1.4, perc: 1.1, vlns: 0.6, hpsi: 0.8, piano: 0.8, hand: 0.9, flute: 0.9, oboe: 0.85, viola: 0.8, timp: 0.9, tuba: 1.2, glass: 1.6 },
    lead: { parts: ['theme'], inst: 'cello', note: 'the thread of the narrative' },
    roles: [[['theme'], 'The thread'], [['answer'], 'Patterns'], [['harmony'], 'Harmony and drone'], [['bass'], 'Low voices'], [['drums'], 'Rhythm and gong']], ranges: [[55, 96], [48, 96], [36, 84], [24, 60], [35, 70]],
    look: { paper: '#070a14', line: 'rgba(180,200,255,.07)', ink: '#eef2ff', ink2: 'rgba(238,242,255,.5)', accent: '#ffd36e', inks: ['#ffd36e', '#8fb3ff', '#c59bff', '#7fe3c4', '#ff8a6a'] },
    build(R, piece) { return opusBuild(R, piece); } });
  // the search: compose candidates for a principle for a while, judge each, keep the best (yields to the page often)
  window.OpusSearch = {
    // the house opus for each principle: the best of a long search run in advance (seed, candidates judged, scores)
    house: {"trappist": {"seed": 11050, "n": 17820, "score": 0.7939, "narrative": 0.824, "harmony": 0.653, "rhythm": 0.668, "unity": 1, "variety": 1}, "golden": {"seed": 11861, "n": 18532, "score": 0.7487, "narrative": 0.807, "harmony": 0.794, "rhythm": 0.29, "unity": 1, "variety": 1}, "kepler": {"seed": 13526, "n": 20943, "score": 0.8231, "narrative": 0.809, "harmony": 0.677, "rhythm": 0.805, "unity": 1, "variety": 1}},
    judge: opusJudge,
    async run(piece, ms, onProgress, from) {
      const t0 = performance.now(); let best = null, n = 0, seed = from || (1 + Math.floor(Math.random() * 1e9));
      while (performance.now() - t0 < ms) {
        const tSlice = performance.now();
        while (performance.now() - tSlice < 40) { const s = seed++; const S = new window.OpusScore(s); S.ctl.piece = piece; S.advance(); const j = opusJudge(S.P); n++; if (!best || j.score > best.score) best = Object.assign({ seed: s }, j); }
        if (onProgress) onProgress({ n, best, elapsed: performance.now() - t0 });
        await new Promise(r => setTimeout(r, 0));
      }
      return Object.assign({ n }, best);
    },
  };

  // ── Experiments: what makes tension and release, a hypnotic state, groove and chills, each built from the research ──
  const LAB = (() => {
    const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 11];        // harmonic minor: the raised seventh makes a leading tone
    const mkc = (root, ints, sym) => C.mk(((root % 12) + 12) % 12, ints, ((root % 12) + 12) % 12, sym, C.MAJ, ((root % 12) + 12) % 12);
    const NM = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
    // a chord by degree of a key: { root pitch class, the three or four pitch classes, its symbol }
    const deg = (key, scale, d, seventh, alter) => { const root = (key + scale[d % 7] + (alter || 0) + 12) % 12, th = (key + scale[(d + 2) % 7] + 12) % 12, fi = (key + scale[(d + 4) % 7] + 12) % 12, se = (key + scale[(d + 6) % 7] + 12) % 12;
      const q = (th - root + 12) % 12 === 3 ? 'm' : '', dim = (fi - root + 12) % 12 === 6 ? '°' : ''; return { root, p: seventh ? [root, th, fi, se] : [root, th, fi], sym: NM[root] + (dim ? '°' : q) + (seventh ? '7' : '') }; };
    const raw = (root, ints, sym) => ({ root: (root + 12) % 12, p: ints.map(i => (root + i + 12) % 12), sym });
    // voice leading: each upper voice moves to the nearest tone of the next chord (no doubled leaps), the bass takes the root
    function voices(prev, c, lo = 55, hi = 76) {
      const pool = []; for (let m = lo; m <= hi; m++) if (c.p.includes(m % 12)) pool.push(m);
      const up = []; const want = prev || [60, 64, 67];
      for (const w of want) { const cand = pool.filter(m => !up.includes(m)).sort((a, b) => Math.abs(a - w) - Math.abs(b - w)); up.push(cand[0] ?? w); }
      // every chord tone at least once (the third above all)
      for (const pc of c.p.slice(0, 3)) if (!up.some(m => m % 12 === pc)) { const i = up.findIndex(m => up.filter(x => x % 12 === m % 12).length > 1); if (i >= 0) up[i] = pool.filter(m => m % 12 === pc).sort((a, b) => Math.abs(a - up[i]) - Math.abs(b - up[i]))[0]; }
      return up.sort((a, b) => a - b);
    }
    const bassOf = (c, lo = 36, hi = 50) => fold(c.root + 36, [lo, hi]);
    const chordsFor = (list, bars) => per(list.flatMap(c => new Array(Math.max(1, Math.round(bars / list.length))).fill(mkc(c.root, c.p.map(p => (p - c.root + 12) % 12), c.sym))), 4);
    // syncopation of a 16-step pattern: Longuet-Higgins and Lee metrical weights (an onset on a weak position followed by
    // silence on a stronger one counts the difference)
    const LHL = [0, -4, -3, -4, -2, -4, -3, -4, -1, -4, -3, -4, -2, -4, -3, -4];
    const syncopation = pat => { let s = 0; for (let i = 0; i < 16; i++) if (pat[i]) for (let j = i + 1; j < i + 16; j++) { const jj = j % 16; if (pat[jj]) break; if (LHL[jj] > LHL[i]) { s += LHL[jj] - LHL[i]; break; } } return s; };
    return { MAJ, MIN, deg, raw, voices, bassOf, chordsFor, syncopation, NM };
  })();

  function labBuild(R, piece) {
    const S = 16, key = r(R, [0, 2, 5, 7, 9]), secs = [], L = LAB;
    const sec = (name, label, bars, chords, fill, extra) => { const ev = []; fill(ev); secs.push(Object.assign({ name, label, bars, chords: L.chordsFor(chords, bars), events: ev, keyPc: key }, extra || {})); };
    const pick = a => a[Math.floor(R() * a.length)];
    if (piece === 'tension') {
      // each section shows one way harmony makes tension and releases it; strings carry the chords, a solo line the melody
      const D = (d, sev, alt) => L.deg(key, L.MAJ, d, sev, alt), Dm = (d, sev) => L.deg(key, L.MIN, d, sev);
      const lead = pick(['violin', 'flute', 'oboe']);
      let vprev = null;
      // a progression played as string chords with a bass, a harp arpeggio, and (optionally) a melody over it
      const play = (ev, list, perBar, opts = {}) => { let t = 0; list.forEach((c, i) => { const len = (opts.lens ? opts.lens[i] : perBar) * S, v = L.voices(vprev, c); vprev = v; const vel = opts.vel ? opts.vel(i, list.length) : 0.42;
        ev.push([t, 'vcs', L.bassOf(c), len, vel + 0.05, 'bass']); v.forEach(m => ev.push([t, 'str', m, len, vel, 'harmony']));
        if (opts.sus && opts.sus[i]) { const third = v.find(m => (m - c.root + 12) % 12 === 3 || (m - c.root + 12) % 12 === 4); if (third !== undefined) { ev.push([t, 'vla', third + ((third - c.root + 12) % 12 === 4 ? 1 : 2), len / 2, vel + 0.12, 'tension']); ev.push([t + len / 2, 'vla', third, len / 2, vel + 0.05, 'tension']); } }
        for (let s0 = 0; s0 < len; s0 += 2) ev.push([t + s0, 'harp', v[(s0 / 2) % v.length] + 12, 2, 0.26 + (vel - 0.4) * 0.5, 'harmony']);
        if (opts.mel) opts.mel(ev, t, len, c, v, i);
        t += len; }); return t; };
      const sing = (ev, t, len, notes) => { const d = len / notes.length; notes.forEach((m, q) => ev.push([t + q * d, lead, m, d, 0.5, 'melody'])); };
      const I = D(0), ii = D(1), IV = D(3), V = D(4), V7 = D(4, true), vi = D(5), iii = D(2);
      sec('home', 'Home: the tonic, at rest', 4, [I], ev => play(ev, [I, I], 2, { vel: () => 0.34, mel: (ev, t, len, c, v) => sing(ev, t, len, [v[2] + 12, v[1] + 12]) }));
      sec('cadence', 'Away and home: IV, V, I (the authentic cadence)', 8, [I, IV, V, I], ev => play(ev, [I, IV, V7, I], 2, { vel: i => [0.36, 0.42, 0.5, 0.38][i], mel: (ev, t, len, c, v, i) => sing(ev, t, len, i === 3 ? [v[2] + 12] : [v[2] + 12, v[1] + 12]) }));
      sec('pedal', 'The dominant held back: four bars on V, the tension rising', 8, [V, V, V, I], ev => { const t = play(ev, [V, V7, V7, I], 2, { vel: i => [0.4, 0.5, 0.62, 0.4][i] }); for (let s0 = 0; s0 < 6 * S; s0 += 1) if (s0 >= 4 * S) ev.push([s0, 'timp', 41, 1, 0.2 + 0.5 * (s0 - 4 * S) / (2 * S), 'drums']); ev.push([6 * S, 'gong', 57, 8, 0.4, 'drums']); });
      sec('suspension', 'Suspensions: each chord\'s third delayed by a fourth that falls to it', 8, [I, vi, IV, V], ev => play(ev, [I, vi, IV, V], 2, { sus: [1, 1, 1, 1], vel: () => 0.42 }));
      sec('appoggiatura', 'Appoggiatura: a dissonance on the beat leaning onto the chord tone (the note that brings chills)', 8, [vi, IV, I, V], ev => play(ev, [vi, IV, I, V], 2, { vel: i => 0.42 + 0.04 * i, mel: (ev, t, len, c, v) => { const top = v[2] + 12; ev.push([t, lead, top + 2, len / 2, 0.62, 'melody']); ev.push([t + len / 2, lead, top, len / 2, 0.46, 'melody']); } }));
      sec('deceptive', 'The deceptive cadence: V goes to vi instead of home, then to ♭VI, and only then home', 12, [V, vi, V, I], ev => play(ev, [V7, vi, V7, L.raw((key + 8) % 12, [0, 4, 7], L.NM[(key + 8) % 12]), V7, I], 2, { vel: i => [0.48, 0.42, 0.55, 0.5, 0.6, 0.45][i] }));
      sec('borrowed', 'Borrowed from minor: IV becomes iv, the sad chord, before home', 8, [I, IV, IV, I], ev => play(ev, [I, IV, L.raw((key + 5) % 12, [0, 3, 7], L.NM[(key + 5) % 12] + 'm'), I], 2, { vel: () => 0.4 }));
      sec('minor', 'The same journey in minor: i, iv, V (harmonic minor\'s leading tone), i', 8, [Dm(0), Dm(3), Dm(4), Dm(0)], ev => play(ev, [Dm(0), Dm(3), Dm(4, true), Dm(0)], 2, { vel: i => [0.4, 0.44, 0.52, 0.4][i] }), { keyPc: key, minor: true });
      sec('mediant', 'Chromatic mediants: ♭VI and III, chords a third away that share one note (the film-score lift)', 8, [I, I, I, I], ev => play(ev, [I, L.raw((key + 8) % 12, [0, 4, 7], L.NM[(key + 8) % 12]), I, L.raw((key + 4) % 12, [0, 4, 7], L.NM[(key + 4) % 12])], 2, { vel: () => 0.46 }));
      sec('picardy', 'Picardy third: a minor ending that turns major on the last chord', 8, [Dm(0), Dm(3), Dm(4), I], ev => { play(ev, [Dm(0), Dm(3), Dm(4, true), I], 2, { lens: [2, 2, 2, 2], vel: i => [0.4, 0.44, 0.55, 0.5][i] }); ev.push([6 * S, 'choir', 60 + key + 4 - (key > 7 ? 12 : 0), 2 * S, 0.5, 'melody', 'swell']); });
      sec('rest', 'Rest', 4, [I], ev => play(ev, [I], 4, { vel: () => 0.32 }));
      return { title: 'Experiment: Tension and Release', keyPc: key, minor: false, beats: 4, sub: 4, tempo: r(R, [66, 72, 76]), secs };
    }
    if (piece === 'hypnosis') {
      // entrainment: the tempo glides from 72 (a calm pulse) to 60 (a resting heart) and below; a drone in each ear a few
      // hertz apart (a binaural beat: alpha at 10 Hz, then theta at 6 and 5 Hz; on speakers it is heard as a slow beating);
      // swells every ten seconds, the pace of resonant breathing (six breaths a minute); three ostinatos in 12, 15 and 16
      // steps that come back into line only every 240; a piano scale that seems to fall forever (Shepard's illusion)
      const root = key + 36 + (key > 5 ? 0 : 12), hz = m => 440 * Math.pow(2, (m - 69) / 12), plus = (m, d) => 69 + 12 * Math.log2((hz(m) + d) / 440);
      const pent = [0, 2, 4, 7, 9].map(x => (key + x) % 12), patt = n => Array.from({ length: n }, () => R() < 0.7 ? pick(pent) : null);
      const os = [[12, pick(['marimba', 'charp']), 67], [15, pick(['vibes', 'harp2']), 72], [16, 'mbira', 60]].map(([n, inst, reg]) => ({ n, inst, reg, p: patt(n) }));
      const plan = [['settle', 'Settling: 72 beats a minute; 10 Hz between the ears (alpha)', 8, 72, 66, 10, 0.9], ['slow', 'Slowing to a resting heart: 66 to 60', 8, 66, 60, 8, 0.8], ['breath', 'Breathing with the swells: six breaths a minute', 12, 60, 60, 7, 0.7],
        ['deeper', 'Deeper: the scale that falls forever', 12, 60, 58, 6, 0.6], ['theta', 'Theta: 5 Hz, the ostinatos almost still', 12, 58, 54, 5, 0.45], ['wake', 'Waking: the scale rises, the pulse returns to 72', 8, 54, 72, 10, 0.8]];
      plan.forEach(([name, label, bars, b0, b1, beat, dens], si) => {
        const len = bars * S, ev = [];
        // the binaural drone: left and right ear a few hertz apart, re-struck every four bars, swelling
        for (let t = 0; t < len; t += 4 * S) { ev.push([t, 'drn', root, 4 * S, 0.42, 'drone', 'swell', -1]); ev.push([t, 'drn', plus(root, beat), 4 * S, 0.42, 'drone', 'swell', 1]); ev.push([t + 8, 'drn', root + 7, 3 * S, 0.18, 'drone', 'swell', 0]); }
        // breathing: a swell every ten seconds (forty sixteenths at 60), on strings
        const breath = Math.round(10 * (b0 + b1) / 2 / 60 * 4); for (let t = 0; t < len; t += breath) [0, 7, 16].forEach(d => ev.push([t, 'pad', root + 12 + d, breath, 0.32, 'harmony', 'swell']));
        // the heartbeat at the tempo, lub-dub, softer as it slows
        for (let t = 0; t < len; t += 4) { ev.push([t, 'hb', 36, 1, 0.3 * dens, 'drums']); ev.push([t + 1, 'hb', 36, 1, 0.16 * dens, 'drums']); }
        // three ostinatos in 12, 15 and 16 steps, thinning as the trance deepens
        os.forEach((o, q) => { if (si === 0 && q === 2) return; let gidx = 0; for (let t = 0; t < len; t++) { const pc = o.p[(t + si * len) % o.n]; if (pc === null || R() > dens) continue; ev.push([t, o.inst, fold(pc + o.reg, [o.reg - 2, o.reg + 12]), 3, 0.3 + 0.1 * (gidx++ % 4 === 0), 'pattern']); } });
        // Shepard's scale on piano: the same pitch class in five octaves, loud in the middle and fading at the ends, one step a bar
        if (name === 'deeper' || name === 'theta' || name === 'wake') { const dir = name === 'wake' ? 1 : -1;
          for (let b = 0; b < bars; b++) { const pc = pent[((dir * b) % 5 + 5) % 5] + (dir < 0 ? -12 * Math.floor(b / 5) : 0); for (let o = 0; o < 5; o++) { const m = 36 + ((pc % 12) + 12) % 12 + 12 * o, w = Math.exp(-Math.pow((m - 66) / 14, 2)); ev.push([b * S, 'pno', m, 12, 0.08 + 0.4 * w, 'pattern']); } } }
        secs.push({ name, label, bars, chords: L.chordsFor([L.raw(key, [0, 7], L.NM[key] + '5')], bars), events: ev, keyPc: key, tf: 1, tempoAt: (t) => (b0 + (b1 - b0) * t / len) / 66 });
      });
      return { title: 'Experiment: Induction', keyPc: key, minor: false, beats: 4, sub: 4, tempo: 66, secs };
    }
    if (piece === 'groove') {
      // Witek et al. (2014): people want to move most, and enjoy it most, at a medium amount of syncopation; none is dull,
      // too much loses the beat. Each section's patterns are searched for a target syncopation (Longuet-Higgins and Lee)
      const target = [['none', 'No syncopation: everything on the beat', 0], ['little', 'A little syncopation', 8], ['sweet', 'The sweet spot: medium syncopation', 18], ['much', 'Too much: the beat gets lost', 44], ['sweet2', 'Back to the sweet spot', 18]];
      const chs = [L.deg(key, L.MIN, 0, true), L.deg(key, L.MIN, 5, true), L.deg(key, L.MIN, 3, true), L.deg(key, L.MIN, 4, true)];
      const findPat = (want, base) => { let best = null; for (let i = 0; i < 800; i++) { const p = i % 2 ? base.slice() : base.map(() => R() < 0.4 ? 1 : 0); if (i % 2 === 0) p[0] = 1; const nmv = Math.floor(R() * 6); for (let q = 0; q < nmv; q++) { const a = Math.floor(R() * 16); p[a] = p[a] ? 0 : 1; } const s = L.syncopation(p); if (!best || Math.abs(s - want) < Math.abs(best.s - want)) best = { p, s }; if (best.s === want) break; } return best; };
      target.forEach(([name, label, want]) => {
        const k1 = findPat(want * 0.45, [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), b1 = findPat(want * 0.35, [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), e1 = findPat(want * 0.4, [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
        const sx = k1.s + b1.s + e1.s, ev = [], bars = 8;
        for (let b = 0; b < bars; b++) { const c = chs[b % 4], t0 = b * S, vb = L.voices(null, c, 58, 72);
          for (let s0 = 0; s0 < 16; s0++) { if (k1.p[s0]) ev.push([t0 + s0, 'kit', 36, 1, 0.8, 'drums']); if (s0 % 8 === 4) ev.push([t0 + s0, 'kit', 38, 1, 0.75, 'drums']); ev.push([t0 + s0, 'kit', 42, 1, s0 % 2 ? 0.2 : 0.38, 'drums']);
            if (b1.p[s0]) ev.push([t0 + s0, 'eb', fold(c.root + 36, [28, 45]) + (s0 % 8 === 6 ? 12 : 0), 1.5, 0.7, 'bass']); if (e1.p[s0]) vb.forEach(m => ev.push([t0 + s0, 'ep', m, 1.5, 0.42, 'harmony'])); } }
        secs.push({ name, label: `${label} (syncopation ${sx})`, bars, chords: L.chordsFor(chs, bars), events: ev, keyPc: key, minor: true });
      });
      return { title: 'Experiment: The Groove Sweet Spot', keyPc: key, minor: true, beats: 4, sub: 4, tempo: r(R, [104, 108, 112]), secs };
    }
    // chills (frisson): the moments listeners report as giving them chills (Sloboda 1991; Grewe et al. 2007; Huron 2006):
    // a new voice entering, a sudden swell, an appoggiatura, an unexpected harmony, a high solo line, a hush, the theme's return
    const D = d => L.deg(key, L.MAJ, d), I = D(0), IV = D(3), V = D(4), vi = D(5), bVI = L.raw((key + 8) % 12, [0, 4, 7], L.NM[(key + 8) % 12]);
    const theme = [0, 2, 4, 7, 5, 4, 2, 4].map(d => 60 + key + L.MAJ[d % 7] + (d > 6 ? 12 : 0));
    let vp = null;
    const bed = (ev, list, vel, instr) => list.forEach((c, i) => { const v = L.voices(vp, c); vp = v; ev.push([i * 2 * S, 'vcs', L.bassOf(c), 2 * S, vel + 0.05, 'bass']); v.forEach(m => ev.push([i * 2 * S, instr || 'str', m, 2 * S, vel, 'harmony'])); });
    const tune = (ev, inst, t0, vel, up, app) => theme.forEach((m, q) => { const t = t0 + q * 4; if (app && q === 3) { ev.push([t, inst, m + up + 2, 2, vel + 0.12, 'melody']); ev.push([t + 2, inst, m + up, 2, vel, 'melody']); } else ev.push([t, inst, m + up, 4, vel, 'melody']); });
    sec('theme', 'The theme, alone on piano', 8, [I, vi, IV, V], ev => { [I, vi, IV, V].forEach((c, i) => L.voices(null, c, 48, 64).forEach(m => ev.push([i * 2 * S, 'pno', m, 2 * S, 0.3, 'harmony']))); tune(ev, 'pno', 0, 0.45, 12); tune(ev, 'pno', 4 * S, 0.42, 12); });
    sec('entrance', 'A new voice enters: the horn takes the theme', 8, [I, vi, IV, V], ev => { bed(ev, [I, vi, IV, V], 0.32); tune(ev, 'horn', 0, 0.5, 0); tune(ev, 'horn', 4 * S, 0.5, 0); });
    sec('swell', 'A sudden swell and an appoggiatura on the high violins', 8, [IV, V, vi, IV], ev => { bed(ev, [IV, V, vi, IV], 0.4); for (let t = 0; t < 4 * S; t++) ev.push([t, 'timp', 41, 1, 0.1 + 0.5 * t / (4 * S), 'drums']); ev.push([4 * S, 'gong', 57, 8, 0.45, 'drums']); tune(ev, 'vln', 4 * S, 0.6, 12, true); });
    sec('surprise', 'An unexpected harmony: ♭VI where V should be', 8, [I, IV, bVI, V], ev => { bed(ev, [I, IV, bVI, V], 0.48); ev.push([4 * S, 'choir', 60 + (key + 8) % 12, 2 * S, 0.5, 'melody', 'swell']); tune(ev, 'vln', 0, 0.55, 12, true); });
    sec('hush', 'A hush: everything drops to one quiet voice', 6, [vi, IV, V], ev => tune(ev, 'fl', 0, 0.35, 12));
    sec('return', 'The theme returns in full, choir above, after its absence', 12, [I, vi, IV, V, I, I], ev => { bed(ev, [I, vi, IV, V, I, I], 0.55); tune(ev, 'horn', 0, 0.6, 0); tune(ev, 'vln', 0, 0.6, 12, true); tune(ev, 'choir', 4 * S, 0.5, 0); ev.push([0, 'gong', 52, 16, 0.5, 'drums']); ev.push([8 * S, 'timp', 41, 2, 0.6, 'drums']); });
    return { title: 'Experiment: Chills', keyPc: key, minor: false, beats: 4, sub: 4, tempo: r(R, [72, 76, 80]), secs };
  }
  const LAB_INST = ['vcs', 'vlns', 'viola', 'violin', 'flute', 'oboe', 'charp', 'choir', 'timp', 'gong', 'drone', 'pad', 'kit', 'marimba', 'vibes', 'mbira', 'piano', 'ebass', 'rhodes', 'horn'];
  W.def({ after: true, ownTitles: true, minSecs: 60, first: piece => ({ tension: ['vcs', 'vlns', 'charp'], hypnosis: ['drone', 'pad', 'kit'], groove: ['kit', 'ebass', 'rhodes'], chills: ['piano'] }[piece] || null),
    cls: 'LabScore', name: 'algolab', salt: 0x1ab5, seed: 1991,
    idea: 'experiments in what music does to a listener, each built from the research: how harmony creates tension and releases it (cadences, a held dominant, suspensions, appoggiaturas, deceptive cadences, borrowed and chromatic chords, the Picardy third); a hypnotic induction (a tempo gliding from 72 to a resting heart\'s 60, a binaural beat, swells at six breaths a minute, ostinatos in 12, 15 and 16 steps, a scale that falls forever); the groove sweet spot (Witek et al. 2014: medium syncopation moves people most); and chills (the moments listeners report as giving them frisson).',
    describeAll: 'Any experiment', pieces: { tension: 'Tension and release (major and minor)', hypnosis: 'Induction (entrainment and binaural beats)', groove: 'The groove sweet spot (syncopation)', chills: 'Chills (frisson)' },
    instruments: LAB_INST, ens: LAB_INST,
    cast: { vcs: ['vcs', 'cello'], str: ['vlns'], vla: ['viola'], vln: ['violin', 'vlns'], violin: ['violin'], flute: ['flute'], fl: ['flute'], oboe: ['oboe'], harp: ['charp'], harp2: ['charp', 'vibes'], charp: ['charp'], choir: ['choir'], timp: ['timp'], gong: ['gong'], drn: ['drone'], pad: ['pad'], kit: ['kit'], hb: ['kit'], marimba: ['marimba'], vibes: ['vibes'], mbira: ['mbira', 'marimba'], pno: ['piano'], eb: ['ebass'], ep: ['rhodes'], horn: ['horn'] },
    vol: { vcs: 0.8, vlns: 0.6, viola: 0.8, violin: 0.8, flute: 0.85, oboe: 0.8, charp: 0.8, choir: 0.7, timp: 0.8, gong: 0.6, drone: 0.5, pad: 0.6, kit: 1.1, marimba: 0.8, vibes: 0.6, mbira: 0.9, piano: 0.85, ebass: 0.9, rhodes: 0.85, horn: 0.75 },
    lead: { parts: ['melody'], inst: 'violin', note: 'the melody' },
    roles: [[['melody'], 'Melody'], [['tension', 'pattern'], 'Tension and patterns'], [['harmony', 'drone'], 'Harmony and drone'], [['bass'], 'Bass'], [['drums'], 'Pulse']], ranges: [[55, 96], [48, 90], [36, 84], [24, 55], [35, 60]],
    look: { paper: '#0c0a14', line: 'rgba(220,200,255,.08)', ink: '#f1ecff', ink2: 'rgba(241,236,255,.5)', accent: '#c59bff', inks: ['#ffd36e', '#c59bff', '#7fe3c4', '#8fb3ff', '#ff8a6a'] },
    build(R, piece) { return labBuild(R, piece); } });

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
