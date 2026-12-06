/* The avant-garde family: seventeen composers who changed what music could be made of (electronic sound, chance, noise,
   number, silence, tuning, space), each written by rule from their ideas. Electronic voices are modelled where the
   composers' own instruments were electronic (Stockhausen's generators, Carlos's Moog, Derbyshire's oscillators,
   Subotnick's Buchla); everything acoustic is recorded. No score or recording of theirs is used. */
(function () {
  'use strict';
  const W = window.World, C = window.Classic, K = window.Rock, { fold, near } = C, r = W.r;
  const ch = (c, m) => C.chord(c, m, m ? 'i' : 'I');
  const NEUTRAL = (k) => W.field(k || 0, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], [0, 6]);
  const DARK = { paper: '#0f0f12', line: 'rgba(255,255,255,.09)', ink: '#ececec', ink2: 'rgba(236,236,236,.5)', accent: '#ff5f3a', inks: ['#ff5f3a', '#7fd1ff', '#e7e36a', '#c08cff', '#9fe0a8', '#dcdcdc'] };
  const PAPER = { paper: '#f2efe8', line: 'rgba(0,0,0,.12)', ink: '#151515', ink2: 'rgba(21,21,21,.6)', accent: '#c0392b', inks: ['#c0392b', '#1f5f8b', '#2d6a4f', '#7b2cbf', '#151515', '#b08900'] };
  // points scattered in time and register (pointillism), with a density over the section
  function points(R, ev, t0, L, role, part, lo, hi, dens, o) {
    o = o || {}; for (let t = t0; t < t0 + L; t += r(R, o.gaps || [1, 1, 2, 3, 5])) if (R() < dens(t - t0, L)) ev.push([t + (o.jitter ? R() * 0.5 : 0), role, o.pc ? fold(near(r(R, o.pc), lo + R() * (hi - lo)), [lo, hi]) : lo + Math.floor(R() * (hi - lo)), o.len ? r(R, o.len) : 1, (o.vel || 0.5) + 0.4 * R(), part, o.shape ? o.shape() : undefined, o.pan ? o.pan(t) : undefined]);
  }
  const band = (ev, t, len, lo, hi, role, part, vel, shape, step) => { for (let m = lo; m <= hi; m += step || 1) ev.push([t, role, m, len, vel, part, shape || 'swell']); };
  const rot = (speed, phase) => t => Math.sin(phase + t * speed * 0.05);   // a sound circling the listener: pan swings with time

  // ── Karlheinz Stockhausen ──
  W.def({ after: true, cls: 'StockhausenScore', name: 'algostockhausen', salt: 0x5701, seed: 1960, idea: 'moment form, electronic impulses that become pitches and rhythms, sounds rotating in space, pointillist piano, and overtone singing on one chord.',
    describeAll: 'Electronic, piano and vocal pieces', pieces: { kontakte: 'Contacts (electronics, piano, percussion)', klavier: 'Piano piece', stimmung: 'Tuning (overtone chord)' },
    knob: { key: 'space', label: 'Space', info: 'How fast and how wide the sounds rotate around you, left to right.', def: 60 },
    instruments: ['seq', 'lead', 'moog', 'piano', 'orch', 'gong', 'objects', 'choir', 'pad'], cast: { blip: ['seq'], swoop: ['lead'], low: ['moog'], piano: ['piano'], perc: ['orch'], gong: ['gong'], obj: ['objects'], voices: ['choir'], pad: ['pad'] },
    vol: { seq: 0.6, lead: 0.5, moog: 0.6, piano: 1, orch: 0.9, gong: 0.8, objects: 0.6, choir: 0.7, pad: 0.5 }, lead: { parts: ['electronics', 'piano'], inst: 'seq', note: 'the electronics and the piano' },
    roles: [[['electronics', 'swoops'], 'Electronic sounds'], [['piano'], 'Piano'], [['voices'], 'Voices'], [['percussion'], 'Percussion']], ranges: [[24, 108], [21, 108], [40, 84], [35, 80]], look: DARK,
    build(R, piece, k) {
      const sp = rot(1 + 4 * k, R() * 6);
      if (piece === 'stimmung') {          // six voices on the overtones of one low B flat, each moment a different vowel colour
        const f0 = 34, harm = [2, 3, 4, 5, 6, 7, 9].map(h => f0 + 12 * Math.log2(h));
        return { title: 'Stimmung, moment ' + (1 + Math.floor(R() * 51)), keyPc: 10, minor: false, beats: 4, sub: 4, tempo: 60,
          secs: W.secs(Array.from({ length: 6 }, (_, m) => ['Moment ' + (m + 1), 4, (ev, L) => { harm.slice(2 + (m % 2), 6 + (m % 2)).forEach((x, i) => ev.push([i * 2, 'voices', fold(x, [45, 72]), L - i * 2, 0.4, 'voices', 'swell', sp(i * 16)]));
            for (let t = 4; t < L; t += r(R, [6, 8, 10])) ev.push([t, 'voices', fold(r(R, harm), [55, 76]), r(R, [3, 4, 6]), 0.5, 'voices', 'gl+1:-1', sp(t)]); ev.push([0, 'pad', fold(f0 + 12, [36, 60]), L, 0.3, 'drone']); }]), 4, 4, NEUTRAL(10)) };
      }
      if (piece === 'klavier') {
        const rw = W.row(R), F = W.forms(rw, r(R, [0, 3, 7]));
        const group = (ev, t0, L, dens) => { let t = t0, i = 0; const seq = F.P.concat(F.RI, F.I, F.R); while (t < t0 + L) { const n = r(R, [1, 1, 1, 2, 3, 5]); for (let q = 0; q < n; q++) ev.push([t + q * 0.25, 'piano', fold(seq[i++ % 48] + 12 * Math.floor(2 + R() * 6), [24, 104]), 1, r(R, [0.2, 0.35, 0.9, 0.55, 1]), 'piano']); t += r(R, [1, 2, 3, 5, 8, 13].filter(x => R() < dens || x > 2)); } };
        return { title: 'Klavierstück ' + r(R, ['I', 'II', 'III', 'IX', 'X', 'XI']), keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 72,
          secs: W.secs([['Group A', 4, (ev, L) => group(ev, 0, L, 0.7)], ['Cluster', 1, (ev, L) => { for (let m = 36; m < 96; m += 1) ev.push([0, 'piano', m, 12, 0.9, 'piano']); }], ['Repeated chord (decaying)', 4, (ev, L) => { const c = [rw[0], rw[1], rw[2], rw[3]].map((x, i) => 48 + x + 12 * i); let v = 1; for (let t = 0; t < L; t += r(R, [2, 3, 5]), v *= 0.88) c.forEach(m => ev.push([t, 'piano', m, 2, Math.max(0.08, v), 'piano'])); }], ['Group B', 4, (ev, L) => group(ev, 0, L, 0.4)]], 4, 4, NEUTRAL()) };
      }
      const moment = (ev, L, kind) => {
        if (kind === 0) points(R, ev, 0, L, 'blip', 'electronics', 60, 104, (t, L) => 0.2 + 0.7 * t / L, { gaps: [1, 1, 2], len: [0.5, 1], pan: sp });          // impulses speeding into pitch
        if (kind === 1) for (let t = 0; t < L; t += r(R, [4, 6, 8])) ev.push([t, 'swoop', 48 + Math.floor(R() * 40), r(R, [3, 4, 6]), 0.5, 'swoops', 'gl' + r(R, ['+12', '-12', '+7', '-19', '+24']), sp(t)]);
        if (kind === 2) { points(R, ev, 0, L, 'piano', 'piano', 30, 100, () => 0.35, { len: [1, 2, 4] }); points(R, ev, 0, L, 'perc', 'percussion', 36, 50, () => 0.12, { pc: [0, 2, 3, 1, 1] }); }
        if (kind === 3) { ev.push([0, 'gong', 52, L, 0.7, 'percussion']); ev.push([0, 'low', 31, L, 0.5, 'electronics', 'gs-7']); points(R, ev, 0, L, 'obj', 'percussion', 36, 48, () => 0.15, { pan: sp }); }
      };
      return { title: 'Kontakte, moment ' + (1 + Math.floor(R() * 30)), keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 96,
        secs: W.secs(Array.from({ length: 7 }, (_, m) => { const kind = m === 0 ? 0 : Math.floor(R() * 4); return ['Moment ' + (m + 1), r(R, [2, 3, 4, 6]), (ev, L) => { moment(ev, L, kind); if (R() < 0.5) moment(ev, L, (kind + 2) % 4); }]; }), 4, 4, NEUTRAL()) };
    } });

  // ── John Cage ──
  W.def({ after: true, cls: 'CageScore', name: 'algocage', salt: 0xca9e, seed: 1952, idea: 'the prepared piano (bolts, screws and rubber between the strings), pieces whose every note is chosen by chance operations, and silence as part of the music.',
    describeAll: 'Prepared piano, chance and landscape pieces', pieces: { prepared: 'Sonata for prepared piano', chance: 'Music of Changes (chance)', landscape: 'In a Landscape' },
    knob: { key: 'silence', label: 'Silence', info: 'How much of the time is left empty: the sounds of the room are the music too.', def: 40, sig: true },
    instruments: ['piano', 'objects', 'hand', 'charp'], cast: { piano: ['piano'], prep: ['objects'], bell: ['hand'], harp: ['charp'] }, vol: { piano: 1, objects: 0.7, hand: 0.8, charp: 1 },
    lead: { parts: ['piano'], inst: 'piano', note: 'the piano' }, roles: [[['piano'], 'Piano'], [['preparations'], 'Preparations (bolts, rubber: struck metal and wood)']], ranges: [[21, 108], [35, 77]], look: PAPER,
    build(R, piece, k) {
      // the prepared piano: each key is "prepared" once (a fixed choice per key): plain, muted, metal, or wood
      const prep = {}; for (let m = 36; m < 96; m++) prep[m] = r(R, ['plain', 'mute', 'metal', 'metal', 'wood']);
      const strike = (ev, t, m, v) => { const p = prep[m] || 'plain'; if (p !== 'metal' && p !== 'wood') ev.push([t, 'piano', m, p === 'mute' ? 0.4 : 3, v * (p === 'mute' ? 0.7 : 1), 'piano']);
        if (p === 'metal') ev.push([t, 'prep', r(R, [45, 46, 72, 36]), 1, v * 0.7, 'preparations']); if (p === 'wood') ev.push([t, 'prep', r(R, [70, 71]), 1, v * 0.8, 'preparations']); if (p === 'metal') ev.push([t, 'piano', m, 0.6, v * 0.4, 'piano']); };
      if (piece === 'landscape') { const sc = [0, 2, 4, 7, 9], lad = W.ladder(r(R, [55, 57]), sc, 50, 86);
        return { title: 'In a Landscape', keyPc: 7, minor: false, beats: 3, sub: 4, tempo: 76, secs: W.secs([['Landscape', 24, (ev, L) => { let t = 0; const n = W.walk(R, lad, 200, { steps: [1, -1, 2, -2, 0] }); let i = 0; while (t < L) { ev.push([t, 'harp', n[i % n.length], 10, 0.4, 'piano']); ev.push([t, 'piano', n[i++ % n.length], 10, 0.35, 'piano']); t += r(R, [3, 3, 6, 6, 9]) + (R() < k * 0.4 ? 6 : 0); } }]], 3, 4, W.field(7, sc)) };
      }
      if (piece === 'chance') {           // the I Ching: each event's pitch, duration, loudness and the silence after it are drawn (six coins)
        const coin = () => [0, 1, 2, 3, 4, 5].map(() => R() < 0.5 ? 2 : 3).reduce((a, b) => a + b, 0);
        const sec = (ev, L) => { let t = 0; while (t < L) { const h = coin(); if (R() < k * 0.8) { t += h; continue; } const n = 1 + (h % 4); for (let q = 0; q < n; q++) ev.push([t + q * 0.33, 'piano', 24 + (coin() * 7 + q * 11) % 80, r(R, [0.5, 1, 4, 8]), [0.15, 0.3, 0.55, 0.85, 1][h % 5], 'piano']); t += r(R, [1, 2, 3, 5, 8]); } };
        return { title: 'Music of Changes, book ' + r(R, ['I', 'II', 'III', 'IV']), keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 69, secs: W.secs([['Part 1', 6, sec], ['Part 2', 6, sec], ['Part 3', 6, sec]], 4, 4, NEUTRAL()) };
      }
      // the sonata: a short rhythmic cell, repeated with small changes, in the square-root structure (the parts' lengths in fixed proportions)
      const prop = r(R, [[1, 1, 3, 3, 2, 2], [3, 3, 4, 4, 2, 2], [1, 1, 4, 1, 3]]), keys = Array.from({ length: 7 }, () => 40 + Math.floor(R() * 50));
      const cell = W.cells(R, 16, [1, 1, 2, 3, 2, 4]);
      return { title: 'Sonata ' + r(R, ['I', 'II', 'V', 'XII', 'XVI']), keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 84,
        secs: W.secs(prop.map((p, i) => ['Part ' + (i + 1), p, (ev, L) => { let t = 0, j = i; while (t < L) { for (const d of cell) { if (t >= L) break; if (R() > k * 0.5) strike(ev, t, keys[j++ % keys.length], 0.5 + 0.4 * R()); t += d; } if (R() < k) t += 4; } }]), 4, 4, NEUTRAL()) };
    } });

  // ── Edgard Varèse ──
  W.def({ after: true, cls: 'VareseScore', name: 'algovarese', salt: 0x7a2e, seed: 1931, idea: 'organized sound: sound masses that collide like geological layers, sirens sliding through pitch, an orchestra of percussion alone, dissonant brass crystals that hold and explode.',
    describeAll: 'Percussion and sound-mass pieces', pieces: { ionisation: 'Ionisation (percussion only)', masses: 'Sound masses (brass, strings, sirens)' },
    knob: { key: 'siren', label: 'Sirens', info: 'How often the sirens rise and fall through the texture.', def: 60 },
    instruments: ['objects', 'orch', 'gong', 'hand', 'kit', 'trumpet', 'trombone', 'tuba', 'horn', 'vlns', 'vcs', 'cb', 'piano', 'chimes'], cast: { obj: ['objects'], perc: ['orch'], gong: ['gong'], hand: ['hand'], kit: ['kit'], tpt: ['trumpet'], tbn: ['trombone'], tuba: ['tuba'], horn: ['horn'], str: ['vlns'], low: ['vcs'], cb: ['cb'], piano: ['piano'], bells: ['chimes'] },
    vol: { objects: 0.9, orch: 1, gong: 0.9, hand: 1, kit: 1, trumpet: 1, trombone: 0.9, tuba: 0.8, horn: 0.9, vlns: 0.5, vcs: 0.6, cb: 0.6, piano: 1, chimes: 0.6 },
    lead: { parts: ['brass', 'sirens'], inst: 'trumpet', note: 'the brass and sirens' }, roles: [[['sirens', 'metals'], 'Sirens and metals'], [['brass'], 'Brass'], [['strings'], 'Strings'], [['drums', 'piano'], 'Drums and piano']], ranges: [[35, 60], [30, 90], [28, 96], [21, 80]], look: DARK,
    build(R, piece, k) {
      const siren = (ev, L) => { for (let t = 0; t < L; t += r(R, [16, 24, 32])) if (R() < k) ev.push([t, 'obj', r(R, [49, 50, 51, 52, 53]), r(R, [8, 12, 16]), 0.6, 'sirens']); };
      const drums = (ev, L, d) => { const cells = [[0, 3, 6], [0, 2, 3, 5, 7], [0, 1, 4, 6]]; for (let b = 0; b < L / 8; b++) { const c = r(R, cells); c.forEach(s => R() < d && ev.push([b * 8 + s, r(R, ['perc', 'kit', 'hand']), r(R, [38, 39, 36, 60, 61, 65, 67]), 1, 0.5 + 0.4 * R(), 'drums'])); } for (let t = 0; t < L; t += r(R, [6, 10, 14])) ev.push([t, 'obj', r(R, [36, 37, 38, 45, 39, 41]), 1, 0.7, 'metals']); };
      const crystal = () => { const base = 40 + Math.floor(R() * 10); return [0, 11, 13, 22, 23, 26].map(x => base + x + (R() < 0.3 ? 1 : 0)); };
      const blast = (ev, t, len, c) => { const who = ['tuba', 'tbn', 'tbn', 'horn', 'tpt', 'tpt']; c.forEach((m, i) => ev.push([t, who[i], m, len, 0.85, 'brass', i === 5 && R() < 0.4 ? 'swell' : undefined])); };
      if (piece === 'ionisation') return { title: 'Ionisation ' + r(R, ['I', 'II']), keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 76,
        secs: W.secs([['Sirens and gong', 3, (ev, L) => { siren(ev, L); ev.push([0, 'gong', 52, L, 0.6, 'metals']); drums(ev, L, 0.3); }], ['Snare and bongos', 6, (ev, L) => { drums(ev, L, 0.75); siren(ev, L); }], ['Metals', 3, (ev, L) => { for (let t = 0; t < L; t += r(R, [2, 3, 4])) ev.push([t, 'obj', r(R, [36, 37, 38, 45, 46, 48]), 1, 0.6, 'metals']); siren(ev, L); }],
          ['Tutti', 4, (ev, L) => { drums(ev, L, 0.9); siren(ev, L); siren(ev, L); }], ['Coda: piano clusters and bells', 3, (ev, L) => { for (let t = 0; t < L; t += 8) { for (let m = 21; m < 40; m++) ev.push([t, 'piano', m, 6, 0.8, 'piano']); ev.push([t, 'bells', r(R, [67, 72, 74]), 6, 0.6, 'metals']); } ev.push([0, 'gong', 52, L, 0.5, 'metals']); }]], 4, 4, NEUTRAL()) };
      return { title: r(R, ['Amériques', 'Déserts', 'Arcana', 'Intégrales', 'Hyperprism']) + ' ' + r(R, ['I', 'II', 'III']), keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 66,
        secs: W.secs([['Strings in a thin band', 3, (ev, L) => { band(ev, 0, L, 84, 89, 'str', 'strings', 0.25); siren(ev, L); }], ['Crystals', 4, (ev, L) => { for (let t = 0; t < L; t += r(R, [8, 12, 16])) blast(ev, t, r(R, [2, 4, 8]), crystal()); drums(ev, L, 0.3); }],
          ['Masses collide', 4, (ev, L) => { band(ev, 0, L, 40, 46, 'low', 'strings', 0.4, 'gs+7'); band(ev, 0, L, 70, 76, 'str', 'strings', 0.4, 'gs-9'); for (let t = 4; t < L; t += 12) blast(ev, t, 6, crystal()); siren(ev, L); drums(ev, L, 0.6); }],
          ['Explosion', 2, (ev, L) => { blast(ev, 0, L, crystal()); band(ev, 0, L, 30, 96, 'str', 'strings', 0.5, 'swell', 5); ev.push([0, 'gong', 52, L, 0.9, 'metals']); drums(ev, L, 1); }], ['Silence and a held note', 2, (ev, L) => { ev.push([4, 'tpt', 76, L - 4, 0.3, 'brass', 'swell']); }]], 4, 4, NEUTRAL()) };
    } });

  // ── Pierre Schaeffer ──
  W.def({ after: true, cls: 'SchaefferScore', name: 'algoschaeffer', salt: 0x5c4a, seed: 1948, idea: 'musique concrète: music made from recorded sounds (trains, saucepans, a piano heard without its attack), cut into fragments, looped in locked grooves, slowed and layered.',
    describeAll: 'Studies in recorded sound', pieces: { railway: 'Railway study', pans: 'Saucepan study', piano: 'Piano study (attacks removed)' },
    knob: { key: 'loop', label: 'Locked grooves', info: 'How much of each study is a fragment repeated (a record\'s locked groove) rather than a single sound.', def: 60 },
    instruments: ['road', 'objects', 'hand', 'piano', 'gong'], cast: { rail: ['road'], obj: ['objects'], hand: ['hand'], piano: ['piano'], gong: ['gong'] }, vol: { road: 1, objects: 0.9, hand: 1, piano: 1, gong: 0.7 },
    lead: { parts: ['fragments'], inst: 'objects', note: 'the fragments' }, roles: [[['fragments', 'loops'], 'Fragments and loops'], [['trains'], 'Trains'], [['piano'], 'Piano']], ranges: [[35, 80], [0, 127], [21, 108]], look: PAPER,
    build(R, piece, k) {
      const loop = (ev, t0, L, cell, role, part, pitchShift) => { let t = t0, rep = 0; while (t < t0 + L) { for (const [dt, m] of cell) { if (t + dt >= t0 + L) break; ev.push([t + dt, role, m + (pitchShift ? Math.floor(rep / 4) % 3 * 0 : 0), 1, 0.6 + 0.2 * (dt === 0), part]); } t += cell.span; rep++; } };
      const mkcell = (keys, span) => { const c = Array.from({ length: r(R, [2, 3, 4, 5]) }, () => [Math.floor(R() * span), r(R, keys)]).sort((a, b) => a[0] - b[0]); c.span = span; return c; };
      if (piece === 'railway') { const keys = [36, 37, 38, 39, 40, 41, 45, 46, 48];
        return { title: 'Étude aux chemins de fer', keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 100,
          secs: W.secs([['Departure', 3, (ev, L) => { for (let t = 0; t < L; t += 16) ev.push([t, 'rail', r(R, [60, 62, 64]), 16, 0.6, 'trains']); }],
            ['Locked groove 1', 4, (ev, L) => { loop(ev, 0, L, mkcell(keys, r(R, [3, 5, 7])), 'obj', 'loops'); if (R() < k) loop(ev, 0, L, mkcell(keys, r(R, [4, 6])), 'obj', 'loops'); }],
            ['Wheels on rails', 4, (ev, L) => { for (let t = 0; t < L; t += r(R, [2, 3])) ev.push([t, 'obj', r(R, [39, 40, 41]), 1, 0.5, 'fragments']); for (let t = 0; t < L; t += 16) ev.push([t, 'rail', 64, 16, 0.5, 'trains']); }],
            ['Locked groove 2', 4, (ev, L) => { loop(ev, 0, L, mkcell(keys, r(R, [3, 5])), 'obj', 'loops'); loop(ev, 0, L, mkcell([60, 61, 65, 66], 4), 'hand', 'loops'); }], ['Whistles and arrival', 3, (ev, L) => { ev.push([0, 'obj', 49, 12, 0.6, 'fragments']); ev.push([16, 'obj', 51, 12, 0.5, 'fragments']); for (let t = 0; t < L; t += 16) ev.push([t, 'rail', 60, 16, 0.4, 'trains']); }]], 4, 4, NEUTRAL()) };
      }
      if (piece === 'pans') { const keys = [45, 46, 48, 36, 37, 72, 73, 74, 75];
        return { title: 'Étude aux casseroles', keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 92,
          secs: W.secs([['Spinning lids', 3, (ev, L) => { for (let t = 0; t < L; t += r(R, [3, 5, 8])) ev.push([t, 'obj', r(R, [48, 46]), 1, 0.5, 'fragments']); }], ['Loops', 6, (ev, L) => { for (let i = 0; i < 1 + Math.round(2 * k); i++) loop(ev, i * 4, L - i * 4, mkcell(keys, r(R, [3, 4, 5, 7])), i % 2 ? 'hand' : 'obj', 'loops'); }],
            ['A gong slowed down', 3, (ev, L) => { ev.push([0, 'gong', 57, L, 0.6, 'fragments']); ev.push([8, 'obj', 47, 12, 0.5, 'fragments']); }], ['Loops, faster', 4, (ev, L) => { for (let i = 0; i < 3; i++) loop(ev, i * 2, L - i * 2, mkcell(keys, r(R, [2, 3])), 'obj', 'loops'); }]], 4, 4, NEUTRAL()) };
      }
      const frag = () => Array.from({ length: r(R, [2, 3, 4]) }, () => 36 + Math.floor(R() * 50));
      return { title: 'Étude violette', keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 80,
        secs: W.secs([['Notes without attack', 4, (ev, L) => { for (let t = 0; t < L; t += r(R, [4, 6, 8])) frag().forEach(m => ev.push([t, 'piano', m, 6, 0.6, 'piano', 'swell'])); }], ['Locked groove', 4, (ev, L) => { const c = frag(); for (let t = 0; t < L; t += 3) c.forEach((m, i) => ev.push([t + i * 0.5, 'piano', m, 0.6, 0.6, 'loops'])); }],
          ['Slowed and layered', 4, (ev, L) => { for (let t = 0; t < L; t += 8) frag().forEach(m => ev.push([t, 'piano', m - 12, 8, 0.5, 'piano', 'swell'])); if (k > 0.3) { const c = frag(); for (let t = 0; t < L; t += 4) c.forEach((m, i) => ev.push([t + i, 'piano', m + 12, 0.5, 0.4, 'loops'])); } }]], 4, 4, NEUTRAL()) };
    } });

  // ── Arnold Schoenberg ──
  W.def({ after: true, cls: 'SchoenbergScore', name: 'algoschoenberg', salt: 0x5c40, seed: 1923, idea: 'atonality and the twelve-tone method: every melody and chord drawn from one row of all twelve notes, in its four forms (prime, inversion, retrograde, retrograde inversion), and tone colour as melody.',
    describeAll: 'Twelve-tone and atonal pieces', pieces: { suite: 'Piano suite (twelve-tone)', pierrot: 'Moonstruck (chamber ensemble, speech-song)', farben: 'Colours (a chord changing instruments)' },
    knob: { key: 'density', label: 'Density', info: 'How many row notes sound at once: a single line, or the row folded into chords.', def: 50 },
    instruments: ['piano', 'flute', 'clarinet', 'violin', 'cello', 'viola', 'oboe', 'bassoon', 'horn', 'vlns', 'vcs'], cast: { piano: ['piano'], fl: ['flute'], cl: ['clarinet'], vn: ['violin'], vc: ['cello'], voice: ['viola'], ob: ['oboe'], bn: ['bassoon'], hn: ['horn'], str: ['vlns'], low: ['vcs'] },
    vol: { piano: 1, flute: 1, clarinet: 0.9, violin: 1, cello: 1, viola: 1, oboe: 0.9, bassoon: 0.9, horn: 0.9, vlns: 0.5, vcs: 0.6 }, lead: { parts: ['row', 'speech-song'], inst: 'viola', note: 'the row\'s lines and the speech-song (a viola, gliding between pitches, stands in for the voice)' },
    roles: [[['row', 'speech-song'], 'Melody (the row)'], [['chords', 'colour'], 'Chords and colour'], [['piano'], 'Piano']], ranges: [[48, 96], [36, 90], [21, 108]], look: PAPER,
    build(R, piece, k) {
      const rw = W.row(R), F = W.forms(rw, 0), fname = ['P', 'I', 'R', 'RI'];
      const line = (ev, t0, L, who, part, lo, hi, o) => { let t = t0, i = 0, f = F.P; while (t < t0 + L) { if (i % 12 === 0) f = F[r(R, fname)]; const pc = f[i % 12], d = r(R, o && o.durs || [1, 2, 2, 3, 4, 6]);
          if (k > 0.5 && R() < k - 0.4 && i % 12 < 9) { [0, 1, 2].forEach(j => ev.push([t, who, fold(f[(i + j) % 12] + 48, [lo, hi]) + 12 * j, d, 0.5, 'chords'])); i += 3; }
          else { ev.push([t, who, fold(near(pc, lo + (hi - lo) * R()), [lo, hi]), d * 0.9, 0.45 + 0.4 * R(), part, o && o.speech && d >= 2 ? r(R, ['gl-3', 'gl+2', 'gl-5', 'gl+4']) : undefined]); i++; } t += d; } };
      if (piece === 'farben') { const chord = [rw[0], rw[3], rw[5], rw[8], rw[10]].map((p, i) => 48 + p + 7 * i), who = [['fl', 'cl', 'ob', 'hn', 'bn'], ['str', 'vn', 'ob', 'vc', 'low'], ['cl', 'hn', 'fl', 'bn', 'vc']];
        return { title: 'Farben (after the Five Orchestral Pieces)', keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 52,
          secs: W.secs(Array.from({ length: 6 }, (_, s) => ['Colour ' + (s + 1), 2, (ev, L) => { const w = who[s % 3]; chord.forEach((m, i) => ev.push([i * 0.5, w[i], fold(m + (s % 2 && i === 2 ? 1 : 0), [40, 88]), L - 1, 0.32, 'colour', 'swell'])); }]), 4, 4, NEUTRAL(rw[0])) };
      }
      if (piece === 'pierrot') return { title: r(R, ['Mondestrunken', 'Der kranke Mond', 'Nacht', 'Columbine']) + ' (after Pierrot lunaire)', keyPc: rw[0], minor: false, beats: 4, sub: 4, tempo: 76,
        secs: W.secs([['Speech-song', 6, (ev, L) => { line(ev, 0, L, 'voice', 'speech-song', 55, 79, { speech: true, durs: [2, 2, 3, 4, 6] }); line(ev, 0, L, 'piano', 'piano', 36, 84); }], ['Flute and clarinet', 4, (ev, L) => { line(ev, 0, L, 'fl', 'row', 67, 96); line(ev, 2, L - 2, 'cl', 'row', 52, 82); }],
          ['All five', 6, (ev, L) => { line(ev, 0, L, 'voice', 'speech-song', 55, 79, { speech: true }); line(ev, 0, L, 'vn', 'row', 60, 90); line(ev, 1, L - 1, 'vc', 'row', 40, 64); line(ev, 0, L, 'piano', 'piano', 30, 90); }]], 4, 4, NEUTRAL(rw[0])) };
      return { title: 'Suite for Piano: ' + r(R, ['Präludium', 'Gavotte', 'Musette', 'Intermezzo', 'Menuett', 'Gigue']), keyPc: rw[0], minor: false, beats: 4, sub: 4, tempo: 96,
        secs: W.secs([['Row in the right hand', 4, (ev, L) => line(ev, 0, L, 'piano', 'row', 60, 96)], ['Two hands', 6, (ev, L) => { line(ev, 0, L, 'piano', 'row', 62, 96); line(ev, 1, L - 1, 'piano', 'piano', 30, 60); }], ['Chords', 4, (ev, L) => { for (let t = 0, i = 0; t < L; t += r(R, [2, 4]), i += 4) [0, 1, 2, 3].forEach(j => ev.push([t, 'piano', fold(F.RI[(i + j) % 12] + 48, [36, 84]) + 12 * (j % 2), 2, 0.6, 'chords'])); }]], 4, 4, NEUTRAL(rw[0])) };
    } });

  // ── Iannis Xenakis ──
  W.def({ after: true, cls: 'XenakisScore', name: 'algoxenakis', salt: 0x7e4a, seed: 1955, idea: 'music from mathematics: masses of string glissandi drawn as straight lines between pitches (ruled surfaces), clouds of plucked notes placed by probability (stochastic music), percussion by sieves.',
    describeAll: 'Glissando masses, stochastic clouds and percussion', pieces: { metastasis: 'Glissando masses', pithoprakta: 'Stochastic clouds (pizzicato, col legno)', psappha: 'Percussion by sieves' },
    knob: { key: 'density', label: 'Density', info: 'How many events per second (the cloud\'s density, set by its probability law).', def: 60 },
    instruments: ['vlns', 'vcs', 'cb', 'vpizz', 'cpizz', 'hand', 'objects', 'orch', 'trombone'], cast: { str: ['vlns'], low: ['vcs'], cb: ['cb'], vp: ['vpizz'], cp: ['cpizz'], hand: ['hand'], obj: ['objects'], perc: ['orch'], tbn: ['trombone'] },
    vol: { vlns: 0.6, vcs: 0.8, cb: 1, vpizz: 0.9, cpizz: 0.9, hand: 1.2, objects: 0.8, orch: 1, trombone: 0.8 }, lead: { parts: ['glissandi'], inst: 'vlns', note: 'the strings' },
    roles: [[['glissandi'], 'Glissandi'], [['pizzicato'], 'Pizzicato cloud'], [['percussion', 'brass'], 'Percussion and brass']], ranges: [[28, 100], [30, 96], [30, 80]], look: DARK,
    build(R, piece, k) {
      const poisson = (rate) => -Math.log(1 - R()) / rate;     // waiting times of a Poisson process
      const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += R(); return s / 6; };
      if (piece === 'psappha') { const sieve = (m, r0) => Array.from({ length: 64 }, (_, i) => i % m === r0); const S1 = sieve(r(R, [3, 5]), 0), S2 = sieve(r(R, [4, 7]), 1), S3 = sieve(r(R, [11, 13]), 2);
        return { title: 'Psappha ' + r(R, ['A', 'B', 'C']), keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 132,
          secs: W.secs([['Sieve A', 4, (ev, L) => { for (let t = 0; t < L; t++) { if (S1[t % 64] || (S2[t % 64] && R() < k)) ev.push([t, 'hand', r(R, [65, 67, 70, 71]), 1, 0.7, 'percussion']); } }], ['Sieve A or B', 4, (ev, L) => { for (let t = 0; t < L; t++) if (S1[t % 64] || S2[t % 64]) ev.push([t, S2[t % 64] ? 'obj' : 'hand', S2[t % 64] ? r(R, [36, 37, 45]) : r(R, [60, 61, 65]), 1, 0.65, 'percussion']); }],
            ['All three sieves', 4, (ev, L) => { for (let t = 0; t < L; t++) if (S1[t % 64] || S2[t % 64] || S3[t % 64]) ev.push([t, r(R, ['hand', 'obj', 'perc']), r(R, [36, 38, 60, 65, 70, 45]), 1, 0.5 + 0.4 * R(), 'percussion']); }], ['Stochastic', 4, (ev, L) => { let t = 0; while (t < L) { ev.push([t, r(R, ['hand', 'obj']), r(R, [60, 61, 62, 65, 36, 37, 45, 70]), 1, 0.4 + 0.5 * R(), 'percussion']); t += poisson(0.5 + 2 * k); } }]], 4, 4, NEUTRAL()) };
      }
      if (piece === 'pithoprakta') return { title: 'Pithoprakta, cloud ' + (1 + Math.floor(R() * 9)), keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 90,
        secs: W.secs([['Col legno taps', 3, (ev, L) => { let t = 0; while (t < L) { ev.push([t, r(R, ['vp', 'cp']), 36 + Math.round(gauss() * 60), 1, 0.4, 'pizzicato']); t += poisson(0.6 + 1.5 * k); } }],
          ['Cloud thickens', 4, (ev, L) => { let t = 0; while (t < L) { const p = t / L, rate = 0.5 + (1 + 4 * k) * p; ev.push([t, r(R, ['vp', 'cp']), 30 + Math.round(gauss() * 70), 1, 0.35 + 0.4 * p, 'pizzicato']); t += poisson(rate); } }],
          ['Glissandi through the cloud', 4, (ev, L) => { let t = 0; while (t < L) { ev.push([t, r(R, ['vp', 'cp']), 40 + Math.round(gauss() * 50), 1, 0.4, 'pizzicato']); t += poisson(1 + 2 * k); } for (let i = 0; i < 8; i++) ev.push([i * 4, r(R, ['str', 'low']), 45 + Math.floor(R() * 40), 12, 0.35, 'glissandi', 'gs' + (R() < 0.5 ? '+' : '-') + Math.floor(3 + R() * 12)]); }], ['Thinning', 3, (ev, L) => { let t = 0; while (t < L) { ev.push([t, r(R, ['vp', 'cp']), 36 + Math.round(gauss() * 60), 1, 0.3, 'pizzicato']); t += poisson(1.5 * (1 - t / L) + 0.2); } }]], 4, 4, NEUTRAL()) };
      // Metastasis: start on one unison, each player glides on a straight line to their own pitch: the ruled surface
      const n = 12 + Math.round(24 * k), start = 55 + Math.floor(R() * 6);
      return { title: 'Metastaseis ' + r(R, ['A', 'B']), keyPc: start % 12, minor: false, beats: 4, sub: 4, tempo: 60,
        secs: W.secs([['Unison', 2, (ev, L) => { for (let i = 0; i < 6; i++) ev.push([0, i % 2 ? 'str' : 'low', start, L, 0.35, 'glissandi', 'swell']); }],
          ['The surface opens', 4, (ev, L) => { for (let i = 0; i < n; i++) { const target = 28 + Math.floor(R() * 66), who = target > 64 ? 'str' : target > 42 ? 'low' : 'cb'; ev.push([i * 0.3, who, start, L, 0.3, 'glissandi', 'gs' + (target - start >= 0 ? '+' : '') + (target - start)]); } }],
          ['Cluster held', 2, (ev, L) => { for (let i = 0; i < n; i++) { const m = 28 + Math.floor(R() * 66); ev.push([0, m > 64 ? 'str' : m > 42 ? 'low' : 'cb', m, L, 0.3, 'glissandi']); } }],
          ['The surface closes', 4, (ev, L) => { for (let i = 0; i < n; i++) { const m = 28 + Math.floor(R() * 66), target = start + 12; ev.push([i * 0.3, m > 64 ? 'str' : m > 42 ? 'low' : 'cb', m, L, 0.3, 'glissandi', 'gs' + (target - m >= 0 ? '+' : '') + (target - m)]); } ev.push([L - 4, 'tbn', start - 12, 4, 0.6, 'brass']); }]], 4, 4, NEUTRAL()) };
    } });

  // ── György Ligeti ──
  W.def({ after: true, cls: 'LigetiScore', name: 'algoligeti', salt: 0x1611, seed: 1961, idea: 'micropolyphony: dozens of lines in canon, each a slightly different speed, packed so close in pitch that they fuse into a shimmering cloud; and machines (metronomes) running down at their own tempos.',
    describeAll: 'Clouds, metronomes and études', pieces: { atmospheres: 'Clouds (micropolyphony)', metronomes: 'Symphonic poem for metronomes', etude: 'Piano étude (disorder)' },
    knob: { key: 'density', label: 'Voices', info: 'How many lines move inside the cloud, or how many metronomes are set going.', def: 60 },
    instruments: ['vlns', 'vcs', 'cb', 'flute', 'clarinet', 'horn', 'objects', 'hand', 'piano'], cast: { str: ['vlns'], low: ['vcs'], cb: ['cb'], fl: ['flute'], cl: ['clarinet'], hn: ['horn'], obj: ['objects'], click: ['hand'], piano: ['piano'] },
    vol: { vlns: 0.45, vcs: 0.6, cb: 0.8, flute: 0.8, clarinet: 0.8, horn: 0.7, objects: 0.7, hand: 1, piano: 1 }, lead: { parts: ['cloud'], inst: 'vlns', note: 'the cloud' },
    roles: [[['cloud'], 'Lines in the cloud'], [['ticks'], 'Metronomes'], [['piano'], 'Piano']], ranges: [[30, 100], [55, 75], [21, 108]], look: { paper: '#0b0e14', line: 'rgba(170,200,255,.1)', ink: '#e8efff', ink2: 'rgba(232,239,255,.5)', accent: '#89b4ff', inks: ['#89b4ff', '#c3a6ff', '#ffd27f', '#a0ffd0', '#ffffff'] },
    build(R, piece, k) {
      if (piece === 'metronomes') { const n = 6 + Math.round(24 * k);
        return { title: 'Poème symphonique (' + n + ' metronomes)', keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 120,
          secs: W.secs([['All running', 16, (ev, L) => { for (let i = 0; i < n; i++) { const per = 0.8 + R() * 6, stop = L * (0.25 + 0.75 * R()), key = r(R, [70, 71, 63, 64]); for (let t = R() * per; t < stop; t += per) ev.push([t, 'click', key, 1, 0.35 + 0.1 * R(), 'ticks']); } }], ['The last one', 4, (ev, L) => { const per = 3 + R() * 4; for (let t = 0; t < L - 4; t += per) ev.push([t, 'click', 70, 1, 0.4, 'ticks']); }]], 4, 4, NEUTRAL()) };
      }
      if (piece === 'etude') {            // Désordre: the right hand on white keys, the left on black, the same pattern; one hand gains a beat every few bars
        const white = [0, 2, 4, 5, 7, 9, 11], black = [1, 3, 6, 8, 10], rh = W.ladder(0, white, 60, 96), lh = W.ladder(0, black, 36, 72);
        const pat = [3, 5, 3, 5, 5, 3, 5, 3], pitches = W.walk(R, rh, 40, { steps: [1, 2, -1, 1, 3, -2] }), lp = W.walk(R, lh, 40, { steps: [1, 2, -1, 1, 3, -2] });
        return { title: 'Étude: Désordre', keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 150,
          secs: W.secs([['Together', 4, (ev, L) => { let t = 0, i = 0; while (t < L) { const d = pat[i % 8]; ev.push([t, 'piano', pitches[i % 40], d, 0.7, 'piano']); ev.push([t, 'piano', lp[i % 40], d, 0.6, 'piano']); for (let q = 1; q < d; q++) { ev.push([t + q, 'piano', pitches[i % 40] + r(R, [-3, 4, 7]), 1, 0.35, 'piano']); } t += d; i++; } }],
            ['Drifting apart', 12, (ev, L) => { let t1 = 0, t2 = 0, i = 0; while (t1 < L) { const d = pat[i % 8]; ev.push([t1, 'piano', pitches[i % 40], d, 0.7, 'piano']); t1 += d - (i % 8 === 7 ? 1 : 0) * (0.5 + k * 0.5); ev.push([t2, 'piano', lp[i % 40], d, 0.6, 'piano']); t2 += d; i++; } }]], 4, 4, NEUTRAL()) };
      }
      const voices = 8 + Math.round(24 * k), center = 60 + Math.floor(R() * 12);
      const cloud = (ev, L, lo, hi, who) => { for (let v = 0; v < voices; v++) { const ladder = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), notes = W.walk(R, ladder, 200, { steps: [1, -1, 1, -1, 0, 2, -2] }), dur = 1 + (v % 5) * 0.37 + R() * 0.3; let t = v * 0.7, i = 0;
          const w = who[v % who.length]; while (t < L) { ev.push([t, w, notes[i++ % 200], dur * 1.1, 0.25, 'cloud']); t += dur; } } };
      return { title: r(R, ['Atmosphères', 'Lontano', 'Lux aeterna', 'Apparitions']), keyPc: center % 12, minor: false, beats: 4, sub: 4, tempo: 56,
        secs: W.secs([['A cluster appears', 3, (ev, L) => { for (let m = center - 6; m <= center + 6; m++) ev.push([0, m > 62 ? 'str' : 'low', m, L, 0.25, 'cloud', 'swell']); }], ['Micropolyphony', 6, (ev, L) => cloud(ev, L, center - 4, center + 4, ['str', 'fl', 'cl', 'low'])],
          ['The cloud rises', 6, (ev, L) => cloud(ev, L, center + 6, center + 14, ['str', 'fl', 'cl'])], ['Deep register', 4, (ev, L) => { cloud(ev, L, center - 30, center - 20, ['cb', 'low', 'hn']); }], ['Silence and a high cluster', 3, (ev, L) => { for (let m = 88; m <= 94; m++) ev.push([4, 'str', m, L - 4, 0.15, 'cloud', 'swell']); }]], 4, 4, NEUTRAL()) };
    } });

  // ── Olivier Messiaen ──
  W.def({ after: true, cls: 'MessiaenScore', name: 'algomessiaen', salt: 0x3e55, seed: 1941, idea: 'modes of limited transposition (scales that repeat within the octave), rhythms with added values and palindromes (non-retrogradable rhythms), and birdsong transcribed for instruments.',
    describeAll: 'Birdsong, modal chorales and Turangalîla dances', pieces: { birds: 'Birdsong (catalogue of birds)', modes: 'Modal chorale (organ)', turangalila: 'Love song (piano, ondes, gamelan)' },
    knob: { key: 'birds', label: 'Birds', info: 'How many birds sing at once over the chords.', def: 60 },
    instruments: ['flute', 'clarinet', 'piano', 'glock', 'marimba', 'pipe', 'vlns', 'vcs', 'lead', 'vibes', 'chimes', 'gong'], cast: { fl: ['flute'], cl: ['clarinet'], piano: ['piano'], glock: ['glock'], xyl: ['marimba'], organ: ['pipe'], str: ['vlns'], low: ['vcs'], ondes: ['lead'], vib: ['vibes'], bells: ['chimes'], gong: ['gong'] },
    vol: { flute: 1, clarinet: 0.9, piano: 1, glock: 0.8, marimba: 0.9, pipe: 0.7, vlns: 0.5, vcs: 0.6, lead: 0.6, vibes: 0.8, chimes: 0.7, gong: 0.7 }, lead: { parts: ['birds', 'ondes'], inst: 'flute', note: 'the birds and the ondes Martenot (a gliding synth)' },
    roles: [[['birds'], 'Birds'], [['chords', 'organ'], 'Mode chords'], [['ondes', 'strings'], 'Ondes and strings'], [['gamelan'], 'Gamelan (keyed percussion)']], ranges: [[60, 104], [36, 90], [48, 96], [48, 96]], look: { paper: '#170f24', line: 'rgba(255,210,255,.12)', ink: '#fff0ff', ink2: 'rgba(255,240,255,.55)', accent: '#ff9de2', inks: ['#ff9de2', '#8be9fd', '#f1fa8c', '#50fa7b', '#bd93f9', '#ffb86c'] },
    build(R, piece, k) {
      const mode = W.MESSIAEN[r(R, ['m2', 'm3', 'm4', 'm6', 'm7'])], key = r(R, [0, 1, 2, 4, 6]), lad = W.ladder(key, mode, 40, 96);
      const added = d => d + (R() < 0.4 ? 0.5 : 0);      // added values: a short note slipped into a rhythm
      const palin = cells => cells.concat(cells.slice(0, -1).reverse());   // a non-retrogradable rhythm: the same both ways
      const chordsOf = (ev, L, who, part) => { const rh = palin(W.cells(R, 12, [2, 3, 1, 4])).map(added); let t = 0, i = 0; while (t < L) { const d = rh[i++ % rh.length], base = W.walk(R, lad.filter(x => x > 52 && x < 72), 1)[0]; [0, 3, 6, 10, 14].forEach(x => ev.push([t, who, fold(base + x, [40, 90]), d, 0.45, part])); t += d; } };
      const bird = (ev, L, who, lo) => { let t = R() * 4; while (t < L) { const call = r(R, ['trill', 'repeat', 'swoop', 'chatter']), p = lo + Math.floor(R() * 20); if (call === 'trill') for (let q = 0; q < 8; q++) ev.push([t + q * 0.25, who, p + (q % 2) * r(R, [1, 2]), 0.3, 0.5, 'birds']);
          if (call === 'repeat') for (let q = 0; q < r(R, [3, 4, 5]); q++) ev.push([t + q * 0.5, who, p, 0.4, 0.55, 'birds']); if (call === 'swoop') ev.push([t, who, p, 2, 0.5, 'birds', 'gl' + r(R, ['-5', '+7', '-9'])]); if (call === 'chatter') for (let q = 0; q < 6; q++) ev.push([t + q * 0.33, who, p + Math.floor(R() * 9), 0.3, 0.5, 'birds']); t += r(R, [3, 5, 8, 12]); } };
      if (piece === 'birds') return { title: 'Catalogue d\'oiseaux: ' + r(R, ['Le Merle bleu', 'La Grive musicienne', 'L\'Alouette lulu', 'Le Loriot', 'Le Courlis cendré']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 72,
        secs: W.secs([['Night (piano chords)', 4, (ev, L) => chordsOf(ev, L, 'piano', 'chords')], ['Dawn chorus', 8, (ev, L) => { const birds = 1 + Math.round(3 * k); ['fl', 'cl', 'piano', 'glock', 'xyl'].slice(0, birds + 1).forEach((w, i) => bird(ev, L, w, [76, 70, 84, 88, 72][i])); }], ['Chorale and birds', 6, (ev, L) => { chordsOf(ev, L, 'piano', 'chords'); bird(ev, L, 'fl', 78); }]], 4, 4, W.field(key, mode)) };
      if (piece === 'modes') return { title: r(R, ['La Nativité', 'Apparition de l\'église éternelle', 'L\'Ascension', 'Méditations']) + ' ' + r(R, ['I', 'III', 'IX']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 48,
        secs: W.secs([['Chorale', 8, (ev, L) => chordsOf(ev, L, 'organ', 'organ')], ['Birds on the organ', 4, (ev, L) => { chordsOf(ev, L, 'organ', 'organ'); bird(ev, L, 'fl', 80); }], ['Final chord', 2, (ev, L) => [0, 4, 7, 11, 14, 18].forEach(x => ev.push([0, 'organ', key + 48 + x, L, 0.55, 'organ']))]], 4, 4, W.field(key, mode)) };
      const gamelan = (ev, L) => { const cyc = W.walk(R, lad.filter(x => x > 64 && x < 90), 8); for (let t = 0; t < L; t += 2) ev.push([t, (t / 2) % 2 ? 'vib' : 'glock', cyc[(t / 2) % 8], 2, 0.4, 'gamelan']); for (let t = 0; t < L; t += 16) ev.push([t, 'gong', 52, 8, 0.5, 'gamelan']); };
      return { title: 'Turangalîla: ' + r(R, ['Chant d\'amour', 'Joie du sang des étoiles', 'Jardin du sommeil d\'amour']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 92,
        secs: W.secs([['Statue theme (brass-like strings)', 2, (ev, L) => { [0, 1, 3, 6].forEach((x, i) => ev.push([i * 4, 'low', key + 36 + x, 4, 0.7, 'strings'])); }], ['Love theme on the ondes', 8, (ev, L) => { const n = W.walk(R, W.ladder(key, [0, 2, 4, 6, 7, 9, 11], 62, 90), 16); W.phrase(ev, 0, n, [8], 'ondes', 'ondes', { vel: 0.55, shape: () => 'gl+1:-1' }); chordsOf(ev, L, 'str', 'strings'); }],
          ['Gamelan and piano birds', 6, (ev, L) => { gamelan(ev, L); bird(ev, L, 'piano', 80); }], ['Joy', 6, (ev, L) => { gamelan(ev, L); chordsOf(ev, L, 'piano', 'chords'); bird(ev, L, 'fl', 78); W.phrase(ev, 0, W.walk(R, lad.filter(x => x > 60), 24), [4], 'ondes', 'ondes', { vel: 0.5 }); }]], 4, 4, W.field(key, mode)) };
    } });

  // ── Charles Ives ──
  W.def({ after: true, cls: 'IvesScore', name: 'algoives', salt: 0x14e5, seed: 1906, idea: 'several musics at once in different keys and tempos: two marching bands colliding, a hymn under dissonant layers, strings holding a quiet chord while a trumpet asks the same question over and over.',
    describeAll: 'Collisions, hymns and questions', pieces: { question: 'The question (strings, trumpet, flutes)', bands: 'Two bands meet', hymn: 'A hymn through the fog' },
    knob: { key: 'collide', label: 'Collision', info: 'How far apart the simultaneous layers are, in key and in tempo.', def: 60, sig: true },
    instruments: ['vlns', 'vcs', 'trumpet', 'flute', 'clarinet', 'trombone', 'tuba', 'kit', 'orch', 'piano', 'pipe'], cast: { str: ['vlns'], low: ['vcs'], tpt: ['trumpet'], fl: ['flute'], cl: ['clarinet'], tbn: ['trombone'], tuba: ['tuba'], drum: ['orch', 'kit'], piano: ['piano'], organ: ['pipe'] },
    vol: { vlns: 0.5, vcs: 0.6, trumpet: 1, flute: 1, clarinet: 0.9, trombone: 0.9, tuba: 0.8, kit: 1, orch: 1, piano: 1, pipe: 0.6 }, lead: { parts: ['question', 'band A'], inst: 'trumpet', note: 'the trumpet and the bands\' tunes' },
    roles: [[['question', 'band A', 'hymn'], 'Tunes'], [['answers', 'band B'], 'Other layer'], [['strings', 'organ'], 'Strings and organ'], [['drums'], 'Drums']], ranges: [[55, 96], [48, 96], [36, 84], [35, 50]], look: PAPER,
    build(R, piece, k) {
      const key = r(R, [0, 5, 7, 10]);
      if (piece === 'question') { const q = [0, 3, 1, 4, 2].map(x => 64 + x * 2 + (R() < 0.5 ? 1 : 0));
        const answers = (ev, t, n) => { for (let i = 0; i < n; i++) ev.push([t + i * 0.6 * (1 - k * 0.5), r(R, ['fl', 'cl']), 64 + Math.floor(R() * 26), 0.6, 0.4 + 0.1 * n, 'answers']); };
        return { title: 'The Unanswered Question', keyPc: 7, minor: false, beats: 4, sub: 4, tempo: 50,
          secs: W.secs(Array.from({ length: 6 }, (_, i) => ['Question ' + (i + 1), 4, (ev, L) => { const c = [C.chord(7, false, 'I'), C.chord(7, false, 'vi'), C.chord(7, false, 'IV'), C.chord(7, false, 'I')][i % 4]; C.pcs(c).forEach(p => ev.push([0, 'str', fold(p, [55, 79]), L, 0.2, 'strings', 'swell'])); ev.push([0, 'low', fold(c.root, [36, 52]), L, 0.2, 'strings', 'swell']);
            if (i < 5) { W.phrase(ev, 4, q, [3, 3, 2, 4, 4], 'tpt', 'question', { vel: 0.45 }); answers(ev, 22, 2 + i * 2); } }]), 4, 4, C.chord(7, false, 'I')) };
      }
      const tune = (key0, n) => { const sc = C.MAJ, lad = W.ladder(key0, sc, key0 + 5, key0 + 21); return W.walk(R, lad, n, { home: [key0 + 12] }); };
      const march = (ev, L, f, who, part, key0, drum) => { const n = tune(key0, Math.ceil(L / (2 * f))); W.phrase(ev, 0, n, [2 * f], who, part, { vel: 0.6, accent: 2 }); if (drum) for (let t = 0; t < L; t += 4 * f) { ev.push([t, 'drum', 36, 1, 0.7, 'drums']); ev.push([t + 2 * f, 'drum', 38, 1, 0.6, 'drums']); } for (let t = 0; t < L; t += 4 * f) ev.push([t, 'tuba', fold(key0, [36, 48]), 2 * f, 0.5, part]); };
      if (piece === 'bands') { const f2 = 1 + 0.33 * k, key2 = (key + (k > 0.5 ? 6 : 2)) % 12;
        return { title: r(R, ['Putnam\'s Camp', 'Decoration Day', 'Washington\'s Birthday', 'The Fourth of July']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 116,
          secs: W.secs([['Band A', 6, (ev, L) => march(ev, L, 1, 'tpt', 'band A', key + 60, true)], ['Band B approaches', 6, (ev, L) => { march(ev, L, 1, 'tpt', 'band A', key + 60, true); march(ev, L, f2, 'cl', 'band B', key2 + 60, false); }],
            ['Collision', 6, (ev, L) => { march(ev, L, 1, 'tpt', 'band A', key + 60, true); march(ev, L, f2, 'cl', 'band B', key2 + 60, true); march(ev, L, 1.5, 'tbn', 'band B', key2 + 48, false); for (let t = 0; t < L; t += 8) for (let m = 30; m < 60; m += 2) ev.push([t, 'piano', m, 2, 0.6, 'drums']); }], ['Band A alone, far away', 3, (ev, L) => march(ev, L, 1, 'fl', 'band A', key + 72, false)]], 4, 4, C.chord(key, false, 'I')) };
      }
      const hymnChords = ['I', 'IV', 'I', 'V', 'vi', 'IV', 'V', 'I'].map(rn => C.chord(key, false, rn));
      return { title: r(R, ['Concord', 'The Alcotts', 'At the River', 'General Booth']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 66,
        secs: W.secs([['Hymn on the organ', 8, (ev, L) => hymnChords.forEach((c, i) => C.satb(c, null, 64).forEach(m => ev.push([i * 16, 'organ', m, 15, 0.45, 'hymn'])))],
          ['Hymn through the fog', 8, (ev, L) => { hymnChords.forEach((c, i) => C.satb(c, null, 64).forEach(m => ev.push([i * 16, 'organ', m, 15, 0.35, 'hymn']))); const other = (key + 6) % 12; for (let t = 0; t < L; t += r(R, [2, 3])) ev.push([t, 'piano', fold(other + r(R, [0, 1, 4, 6, 8, 10]) + 60, [48, 96]), 2, 0.3 + 0.3 * k, 'band B']); for (let t = 0; t < L; t += 16) for (let m = 36; m < 50; m++) if (R() < k) ev.push([t, 'piano', m, 8, 0.4, 'band B']); }],
          ['The hymn alone', 4, (ev, L) => hymnChords.slice(4).forEach((c, i) => C.satb(c, null, 64).forEach(m => ev.push([i * 16, 'str', m, 15, 0.3, 'strings', 'swell'])))]], 4, 4, C.chord(key, false, 'I')) };
    } });

  // ── Halim El-Dabh ──
  W.def({ after: true, cls: 'ElDabhScore', name: 'algoeldabh', salt: 0xe1da, seed: 1944, idea: 'some of the earliest tape music (Cairo, 1944): a zaar ceremony recorded on a wire recorder and transformed (echoes, reverberation, slowed voices) into something new; later, electronic tones with Egyptian melody.',
    describeAll: 'Zaar transformations and electronic tales', pieces: { zaar: 'The expression of zaar', leiyla: 'Leiyla and the poet' },
    knob: { key: 'process', label: 'Processing', info: 'How much of the ceremony is echoed, stretched and transformed rather than heard plainly.', def: 60 },
    instruments: ['hand', 'objects', 'dantranh', 'accordion', 'seq', 'lead', 'drone', 'flute'], cast: { drums: ['hand'], obj: ['objects'], oud: ['dantranh'], reed: ['accordion'], tone: ['seq'], glide: ['lead'], drone: ['drone'], ney: ['flute'] },
    vol: { hand: 1.4, objects: 0.7, dantranh: 1, accordion: 0.6, seq: 0.5, lead: 0.5, drone: 0.5, flute: 1 }, lead: { parts: ['chant', 'melody'], inst: 'flute', note: 'the chant and melody' },
    roles: [[['chant', 'melody'], 'Chant and melody'], [['tones'], 'Electronic tones'], [['drums', 'echoes'], 'Drums and echoes']], ranges: [[55, 90], [36, 96], [35, 77]], look: { paper: '#1a140a', line: 'rgba(255,220,160,.12)', ink: '#fbecd0', ink2: 'rgba(251,236,208,.55)', accent: '#d4a017', inks: ['#d4a017', '#8bc6a8', '#d1603d', '#cfcfcf'] },
    build(R, piece, k) {
      const key = r(R, [60, 62]), sc = W.MAQAM[r(R, ['hijaz', 'bayati', 'saba'])], lad = W.ladder(key, sc, key - 5, key + 14);
      const echo = (ev, e, n, gap, decay) => { for (let i = 1; i <= n; i++) ev.push([e[0] + i * gap, e[1], e[2], e[3], e[4] * Math.pow(decay, i), 'echoes', e[6]]); };
      const zaar = (ev, L, proc) => { const pat = [[0, 65], [3, 60], [4, 61], [6, 60], [8, 65], [11, 61], [12, 60], [14, 63]]; for (let b = 0; b < L / 16; b++) pat.forEach(([s, m]) => { const e = [b * 16 + s, 'drums', m, 1, 0.65, 'drums']; ev.push(e); if (R() < proc) echo(ev, e, 3, 0.75 + proc, 0.6); }); };
      const chant = (ev, L, proc) => { const d = W.cells(R, L, [4, 6, 8, 2]), n = W.walk(R, lad, d.length, { home: [key] }); let t = 0; n.forEach((m, i) => { const e = [t, 'ney', m, d[i] * (1 + proc), 0.55, 'chant', R() < 0.4 ? 'gl+1.5:-1.5' : undefined]; ev.push(e); if (R() < proc) echo(ev, [e[0], e[1], e[2] - 12 * (R() < proc * 0.5), e[3], e[4]], 2, 3, 0.55); t += d[i]; }); };
      if (piece === 'leiyla') return { title: 'Leiyla and the Poet', keyPc: key % 12, minor: true, beats: 4, sub: 4, tempo: 88,
        secs: W.secs([['Tones', 4, (ev, L) => { for (let t = 0; t < L; t += r(R, [2, 3, 4])) ev.push([t, 'tone', 60 + Math.floor(R() * 30), 1, 0.4, 'tones']); ev.push([0, 'drone', key - 12, L, 0.35, 'tones']); }], ['The poet (oud and tones)', 6, (ev, L) => { const d = W.cells(R, L, [2, 2, 4, 1, 1]); W.phrase(ev, 0, W.walk(R, lad, d.length, {}), d, 'oud', 'melody', { vel: 0.6, shape: W.meend(R, 0.4) }); for (let t = 0; t < L; t += 6) ev.push([t, 'glide', 70 + Math.floor(R() * 12), 4, 0.35, 'tones', 'gl' + r(R, ['+5', '-7', '+12'])]); }],
          ['Leiyla (chant and drums)', 6, (ev, L) => { chant(ev, L, k); zaar(ev, L, k * 0.6); }]], 4, 4, W.field(key, sc)) };
      return { title: 'The Expression of Zaar', keyPc: key % 12, minor: true, beats: 4, sub: 4, tempo: 104,
        secs: W.secs([['The ceremony, plain', 4, (ev, L) => { zaar(ev, L, 0); chant(ev, L, 0); ev.push([0, 'reed', key - 12, L, 0.3, 'tones']); }], ['Echoes', 6, (ev, L) => { zaar(ev, L, k); chant(ev, L, k); }],
          ['Slowed and reverberant', 4, (ev, L) => { chant(ev, L, Math.min(1, k + 0.3)); for (let t = 0; t < L; t += 4) { const e = [t, 'drums', r(R, [65, 66]), 1, 0.5, 'drums']; ev.push(e); echo(ev, e, 4, 1.5, 0.7); } ev.push([0, 'obj', 59, L, 0.3, 'echoes']); }], ['Ceremony returns', 4, (ev, L) => { zaar(ev, L, k * 0.5); chant(ev, L, k * 0.3); }]], 4, 4, W.field(key, sc)) };
    } });

  // ── Wendy Carlos ──
  W.def({ after: true, cls: 'CarlosScore', name: 'algocarlos', salt: 0xca21, seed: 1968, idea: 'the synthesizer as an expressive instrument: Bach-style counterpoint (an invention, a fugue) played voice by voice on the Moog, each line its own patch, phrased and articulated by hand.',
    describeAll: 'Switched-on counterpoint', pieces: { invention: 'Two-part invention', fugue: 'Three-voice fugue', concerto: 'Concerto movement (fast, ritornello)' },
    knob: { key: 'timbre', label: 'Timbre', info: 'How bright and buzzy the patches are, and how much the lines glide (portamento).', def: 50 },
    instruments: ['lead', 'moog', 'seq', 'soft', 'edrums'], cast: { hi: ['lead'], lo: ['moog'], mid: ['seq'], pad: ['soft'], perc: ['edrums'] }, vol: { lead: 0.7, moog: 0.8, seq: 0.7, soft: 0.6, edrums: 0.5 },
    lead: { parts: ['upper voice'], inst: 'lead', note: 'the upper voice' }, roles: [[['upper voice'], 'Upper voice'], [['middle voice'], 'Middle voice'], [['lower voice'], 'Lower voice']], ranges: [[60, 96], [52, 84], [28, 60]],
    look: { paper: '#0c1610', line: 'rgba(160,255,190,.12)', ink: '#e9fff0', ink2: 'rgba(233,255,240,.55)', accent: '#7cff9b', inks: ['#7cff9b', '#ffd166', '#6ec6ff', '#ffffff'] },
    build(R, piece, k) {
      const key = r(R, [0, 2, 7, 9]), minor = R() < 0.4, prog = (minor ? ['i', 'iv', 'V', 'i', 'VI', 'iv', 'V', 'i'] : ['I', 'IV', 'V', 'I', 'vi', 'ii', 'V', 'I']).map(rn => C.chord(key, minor, rn));
      const per = C.per || K.per, beats = K.per(prog, 4);
      const subject = C.melody(R, beats.slice(0, 8), { range: [62, 79], rhythms: [[1, 1, 1, 1], [2, 1, 1], [1, 1, 2], [2, 2]], leap: 0.15 });
      const transpose = (mel, x, t0) => mel.map(([t, m, l, v]) => [t + t0, m + x, l, v]);
      const play = (ev, mel, who, part, lo, hi) => mel.forEach(([t, m, l, v]) => ev.push([t, who, fold(m, [lo, hi]), l * (0.8 + 0.2 * k), v, part, k > 0.6 && l >= 2 && R() < 0.3 ? 'gl+1:-1' : undefined]));
      const counter = (t0, chs, lo, hi) => transpose(C.melody(R, chs, { range: [lo, hi], rhythms: [[2, 2], [1, 1, 2], [4], [2, 1, 1]] }), 0, t0);
      if (piece === 'invention') return { title: 'Invention ' + (1 + Math.floor(R() * 15)) + ' (switched on)', keyPc: key, minor, beats: 4, sub: 4, tempo: 92,
        secs: [{ name: 'a', label: 'Subject and answer', bars: 8, chords: beats, events: (() => { const ev = []; play(ev, subject, 'hi', 'upper voice', 60, 96); play(ev, transpose(subject, -12, 32), 'lo', 'lower voice', 36, 60); play(ev, counter(32, beats.slice(8, 16), 64, 84), 'hi', 'upper voice', 60, 96); play(ev, counter(64, beats.slice(16, 32), 40, 58), 'lo', 'lower voice', 36, 60); play(ev, transpose(subject, 7, 64), 'hi', 'upper voice', 60, 96); return ev; })() },
          { name: 'b', label: 'Episode and return', bars: 8, chords: beats, events: (() => { const ev = []; play(ev, counter(0, beats, 62, 86), 'hi', 'upper voice', 60, 96); play(ev, counter(0, beats, 38, 58), 'lo', 'lower voice', 36, 60); play(ev, transpose(subject, 0, 96), 'hi', 'upper voice', 60, 96); return ev; })() }] };
      const voices = (ev) => { play(ev, subject, 'hi', 'upper voice', 60, 96); play(ev, transpose(subject, -5, 32), 'mid', 'middle voice', 52, 84); play(ev, counter(32, beats.slice(8, 16), 66, 86), 'hi', 'upper voice', 60, 96); play(ev, transpose(subject, -24, 64), 'lo', 'lower voice', 28, 60); play(ev, counter(64, beats.slice(16, 24), 55, 72), 'mid', 'middle voice', 52, 84); play(ev, counter(64, beats.slice(16, 24), 66, 86), 'hi', 'upper voice', 60, 96); play(ev, counter(96, beats.slice(24), 40, 56), 'lo', 'lower voice', 28, 60); play(ev, transpose(subject, 0, 96), 'hi', 'upper voice', 60, 96); play(ev, counter(96, beats.slice(24), 55, 72), 'mid', 'middle voice', 52, 84); };
      return { title: piece === 'fugue' ? 'Fugue in ' + C.NAME[key] + (minor ? ' minor' : ' major') + ' (switched on)' : 'Concerto, allegro (switched on)', keyPc: key, minor, beats: 4, sub: 4, tempo: piece === 'fugue' ? 84 : 112,
        secs: [{ name: 'expo', label: 'Exposition', bars: 8, chords: beats, events: (() => { const ev = []; voices(ev); if (piece === 'concerto') for (let t = 0; t < 128; t += 4) ev.push([t, 'perc', t % 8 ? 42 : 36, 1, 0.4, 'lower voice']); return ev; })() },
          { name: 'epi', label: 'Episode', bars: 8, chords: beats, events: (() => { const ev = []; play(ev, counter(0, beats, 64, 86), 'hi', 'upper voice', 60, 96); play(ev, counter(0, beats, 52, 70), 'mid', 'middle voice', 52, 84); play(ev, counter(0, beats, 32, 52), 'lo', 'lower voice', 28, 60); return ev; })() },
          { name: 'ret', label: 'Subject returns', bars: 8, chords: beats, events: (() => { const ev = []; voices(ev); return ev; })() }] };
    } });

  // ── Delia Derbyshire ──
  W.def({ after: true, cls: 'DerbyshireScore', name: 'algoderbyshire', salt: 0xde1a, seed: 1963, idea: 'electronic sound built by hand from oscillators and tape: a galloping bassline spliced note by note, swooping sine-wave melodies, loops of a single struck object pitched into a scale.',
    describeAll: 'Radiophonic pieces', pieces: { theme: 'Galloping theme', loops: 'Tape loops (a struck lampshade, pitched)', voices: 'Electronic voices (Inventions for radio)' },
    knob: { key: 'loops', label: 'Loops', info: 'How many tape loops run at once, each a different length.', def: 50 },
    instruments: ['moog', 'lead', 'seq', 'soft', 'drone', 'mbira', 'objects', 'edrums'], cast: { bass: ['moog'], swoop: ['lead'], blip: ['seq'], sine: ['soft'], drone: ['drone'], shade: ['mbira'], obj: ['objects'], noise: ['edrums'] },
    vol: { moog: 0.8, lead: 0.6, seq: 0.6, soft: 0.8, drone: 0.5, mbira: 1, objects: 0.6, edrums: 0.5 }, lead: { parts: ['melody'], inst: 'lead', note: 'the melody' },
    roles: [[['melody'], 'Melody'], [['loops', 'tones'], 'Loops and tones'], [['bass'], 'Bass'], [['noise'], 'Noise']], ranges: [[55, 96], [44, 96], [24, 52], [35, 50]], look: { paper: '#06121c', line: 'rgba(120,220,255,.12)', ink: '#dff6ff', ink2: 'rgba(223,246,255,.55)', accent: '#33ddff', inks: ['#33ddff', '#ff3399', '#ffee33', '#bbbbbb'] },
    build(R, piece, k) {
      const key = r(R, [4, 9, 2, 7]), sc = C.NMIN, lad = W.ladder(key, sc, 60, 88);
      const gallop = (ev, L) => { const roots = [0, 0, 3, 5].map(x => key + 24 + x); for (let b = 0; b < L / 16; b++) { const rt = roots[Math.floor(b / 2) % 4]; for (let s = 0; s < 16; s += 4) { ev.push([b * 16 + s, 'bass', rt, 1.5, 0.75, 'bass']); ev.push([b * 16 + s + 1.5, 'bass', rt + 12, 1, 0.55, 'bass']); ev.push([b * 16 + s + 3, 'bass', rt, 1, 0.6, 'bass']); } } };
      const swoop = (ev, L) => { const n = W.walk(R, lad, Math.ceil(L / 8)); n.forEach((m, i) => ev.push([i * 8, 'swoop', m, 7.5, 0.55, 'melody', 'gl' + r(R, ['+2', '-3', '+5', '+1:-1', '-2'])])); };
      const loops = (ev, L, n) => { for (let j = 0; j < n; j++) { const len = r(R, [3, 5, 7, 9, 11]), cell = Array.from({ length: r(R, [2, 3]) }, () => [Math.floor(R() * len), fold(key + r(R, [0, 3, 5, 7, 10]) + 60, [48, 84])]); for (let t = j * 2; t < L; t += len) cell.forEach(([dt, m]) => t + dt < L && ev.push([t + dt, j % 2 ? 'shade' : 'blip', m, 1, 0.5, 'loops'])); } };
      const nLoops = 1 + Math.round(4 * k);
      if (piece === 'loops') return { title: 'Blue Veils and Golden Sands', keyPc: key, minor: true, beats: 4, sub: 4, tempo: 76,
        secs: W.secs([['One loop', 4, (ev, L) => loops(ev, L, 1)], ['Loops layered', 8, (ev, L) => { loops(ev, L, nLoops); ev.push([0, 'drone', key + 36, L, 0.3, 'tones']); }], ['Sine tones', 4, (ev, L) => { swoop(ev, L); loops(ev, L, 2); }]], 4, 4, W.field(key, sc)) };
      if (piece === 'voices') return { title: 'Inventions for Radio: ' + r(R, ['The Dreams', 'Amor Dei']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: 70,
        secs: W.secs([['Underwater', 6, (ev, L) => { ev.push([0, 'drone', key + 24, L, 0.4, 'tones', 'gs+5']); for (let t = 0; t < L; t += r(R, [3, 5, 7])) ev.push([t, 'sine', 60 + Math.floor(R() * 30), r(R, [2, 4]), 0.4, 'tones', 'gl' + r(R, ['-12', '+7', '-5'])]); }], ['Falling', 4, (ev, L) => { for (let t = 0; t < L; t += 2) ev.push([t, 'swoop', 96 - t, 2, 0.4, 'melody', 'gl-4']); loops(ev, L, nLoops); }], ['Noise and breath', 4, (ev, L) => { for (let t = 0; t < L; t += r(R, [1, 2, 4])) ev.push([t, 'noise', r(R, [42, 46, 38]), 1, 0.3, 'noise']); swoop(ev, L); }]], 4, 4, W.field(key, sc)) };
      return { title: r(R, ['Radiophonic', 'Ziwzih', 'Pot au Feu', 'Delian']) + ' Theme', keyPc: key, minor: true, beats: 4, sub: 4, tempo: 132,
        secs: W.secs([['Gallop', 4, (ev, L) => gallop(ev, L)], ['Swoops over the gallop', 8, (ev, L) => { gallop(ev, L); swoop(ev, L); for (let t = 0; t < L; t += 4) ev.push([t + 2, 'noise', 46, 1, 0.3, 'noise']); }], ['Middle: loops', 4, (ev, L) => { loops(ev, L, nLoops); ev.push([0, 'drone', key + 36, L, 0.35, 'tones']); }], ['Gallop again', 8, (ev, L) => { gallop(ev, L); swoop(ev, L); loops(ev, L, Math.max(1, nLoops - 2)); }]], 4, 4, W.field(key, sc)) };
    } });

  // ── Pauline Oliveros ──
  W.def({ after: true, cls: 'OliverosScore', name: 'algooliveros', salt: 0x011e, seed: 1988, idea: 'deep listening: long tones played into a huge reverberant space (a 2-million-gallon cistern), each player entering only after listening to what the room gives back; accordion, trombone, voices and glass.',
    describeAll: 'Deep listening pieces', pieces: { cistern: 'In the cistern (accordion, trombone, voice)', meditation: 'Sonic meditation (tones join and leave)' },
    knob: { key: 'stillness', label: 'Stillness', info: 'How long each tone is held and how long the silences between entries are.', def: 70 },
    instruments: ['accordion', 'trombone', 'cello', 'glass', 'objects', 'hand'], cast: { acc: ['accordion'], tbn: ['trombone'], voice: ['cello'], glass: ['glass'], obj: ['objects'], bells: ['hand'] }, vol: { accordion: 0.8, trombone: 0.8, cello: 1, glass: 0.9, objects: 0.5, hand: 0.8 },
    lead: { parts: ['tones'], inst: 'accordion', note: 'the long tones' }, roles: [[['tones'], 'Long tones'], [['glass', 'bells'], 'Glass and bells'], [['drone'], 'The room']], ranges: [[36, 92], [60, 96], [30, 70]], look: { paper: '#0d0f16', line: 'rgba(200,220,255,.08)', ink: '#e4ecff', ink2: 'rgba(228,236,255,.45)', accent: '#9fb4ff', inks: ['#9fb4ff', '#ffd6a5', '#caffbf', '#ffadad'] },
    build(R, piece, k) {
      const key = r(R, [57, 55, 60]), sc = r(R, [[0, 2, 7, 9], [0, 5, 7, 10], [0, 3, 7, 10]]), lad = W.ladder(key, sc, key - 19, key + 19);
      const tones = (ev, L, who) => { let t = R() * 4; while (t < L) { const w = r(R, who), d = (8 + 24 * k) * (0.6 + R() * 0.8), m = r(R, lad); ev.push([t, w, w === 'glass' ? fold(m + 12, [62, 92]) : m, d, 0.3 + 0.15 * R(), w === 'glass' ? 'glass' : 'tones', 'swell']); t += d * (0.25 + 0.5 * (1 - k)) + (R() < k ? r(R, [4, 8]) : 0); } };
      return { title: piece === 'cistern' ? r(R, ['Lear', 'Ione', 'Suiren', 'Nike']) + ' (deep listening)' : 'Sonic Meditation ' + r(R, ['I', 'V', 'XIV']), keyPc: key % 12, minor: false, beats: 4, sub: 4, tempo: 56,
        secs: W.secs([['Listening', 4, (ev, L) => { ev.push([2, 'bells', r(R, [73, 74, 75]), 1, 0.4, 'bells']); tones(ev, L, piece === 'cistern' ? ['acc'] : ['voice', 'glass']); }], ['Joining', 8, (ev, L) => tones(ev, L, piece === 'cistern' ? ['acc', 'tbn', 'voice'] : ['voice', 'glass', 'acc'])], ['Many', 8, (ev, L) => { tones(ev, L, ['acc', 'tbn', 'voice', 'glass']); tones(ev, L, ['acc', 'voice']); }], ['Leaving', 6, (ev, L) => tones(ev, L, ['glass', 'acc'])]], 4, 4, W.field(key, sc)) };
    } });

  // ── La Monte Young ──
  W.def({ after: true, cls: 'LaMonteScore', name: 'algolamonte', salt: 0x1a3e, seed: 1964, idea: 'sustained tones in just intonation, held for so long that you hear inside them: the beating and combination tones of pure intervals; and the piano retuned to whole-number ratios, played in clouds.',
    describeAll: 'Drones and the well-tuned piano', pieces: { dreamhouse: 'Dream house (drones in just intonation)', piano: 'The well-tuned piano (clouds)' },
    knob: { key: 'sustain', label: 'Sustain', info: 'How long the tones are held before a new one is added or taken away (long: hours in his own performances; minutes here).', def: 80 },
    instruments: ['organ', 'vcs', 'cb', 'accordion', 'piano', 'drone', 'tenor'], cast: { organ: ['organ'], low: ['vcs'], cb: ['cb'], acc: ['accordion'], piano: ['piano'], drone: ['drone'], sax: ['tenor'] }, vol: { organ: 0.6, vcs: 0.6, cb: 0.8, accordion: 0.6, piano: 1, drone: 0.5, tenor: 0.8 },
    lead: { parts: ['drones', 'piano'], inst: 'organ', note: 'the drones' }, roles: [[['drones'], 'Drones (just intonation)'], [['piano', 'sax'], 'Piano and saxophone']], ranges: [[24, 84], [24, 96]], look: { paper: '#13001a', line: 'rgba(255,80,255,.12)', ink: '#ffd6ff', ink2: 'rgba(255,214,255,.5)', accent: '#ff3cf0', inks: ['#ff3cf0', '#7a5cff', '#ff9f43', '#e0e0e0'] },
    build(R, piece, k) {
      const root = r(R, [0, 2, 7]);       // the just intervals of the JI table, from the root: 1/1, 3/2, 7/4 (approx), 9/8, 5/4
      const P = { title: '', keyPc: root, minor: false, beats: 4, sub: 4, tempo: 60, tuning: root };
      const stack = [0, 7, 12, 19, 10, 14, 4];
      if (piece === 'piano') { P.title = 'The Well-Tuned Piano: ' + r(R, ['The Opening Chord', 'The Magic Chord', 'The Romantic Chord', 'The Gamelan Chord']); P.tempo = 104;
        const chord = stack.slice(0, 5).map(x => 36 + root + x), cloud = (ev, L, dens) => { for (let t = 0; t < L; t += 0.5) if (R() < dens) ev.push([t, 'piano', fold(r(R, chord) + 12 * r(R, [1, 2, 3]), [36, 100]), 1, 0.3 + 0.3 * R(), 'piano']); };
        P.secs = W.secs([['Chord', 4, (ev, L) => chord.forEach(m => ev.push([0, 'piano', m, L, 0.5, 'piano']))], ['Clouds', 8, (ev, L) => cloud(ev, L, 0.6)], ['Thicker clouds', 8, (ev, L) => cloud(ev, L, 0.95)], ['Chord rings', 4, (ev, L) => chord.forEach(m => ev.push([0, 'piano', m, L, 0.4, 'piano']))]], 4, 4, W.field(root, [0, 4, 7, 10]));
        return P; }
      P.title = r(R, ['The Second Dream of the High-Tension Line Stepdown Transformer', 'Map of 49\'s Dream', 'Dream House', 'The Tortoise, His Dreams and Journeys']);
      const hold = 4 + Math.round(8 * k), who = ['cb', 'low', 'organ', 'acc', 'organ', 'acc', 'sax'];
      P.secs = W.secs(stack.map((x, i) => ['Tone ' + (i + 1) + ' joins', hold, (ev, L) => { for (let j = 0; j <= i; j++) ev.push([0, who[j], 24 + root + stack[j], L, 0.35, 'drones']); }]).concat([['All held', hold, (ev, L) => stack.forEach((x, j) => ev.push([0, who[j], 24 + root + x, L, 0.35, 'drones']))]]), 4, 4, W.field(root, [0, 4, 7, 10]));
      return P;
    } });

  // ── Morton Subotnick ──
  W.def({ after: true, cls: 'SubotnickScore', name: 'algosubotnick', salt: 0x5b07, seed: 1967, idea: 'music composed directly on a modular synthesizer (the Buchla): sequencer patterns that bounce and mutate, gated bursts, sweeping filters, rhythms no player would choose.',
    describeAll: 'Sequencer pieces', pieces: { silver: 'Silver apples (sequencer dance)', bull: 'The wild bull (dark, slow)' },
    knob: { key: 'seq', label: 'Sequencer', info: 'How often the sequencer\'s steps are rewired: pitches swapped, lengths changed, a stage skipped.', def: 60 },
    instruments: ['seq', 'moog', 'lead', 'soft', 'edrums', 'drone'], cast: { seq: ['seq'], bass: ['moog'], hi: ['lead'], blip: ['soft'], perc: ['edrums'], drone: ['drone'] }, vol: { seq: 0.7, moog: 0.8, lead: 0.5, soft: 0.7, edrums: 0.6, drone: 0.5 },
    lead: { parts: ['sequencer'], inst: 'seq', note: 'the sequencer' }, roles: [[['sequencer'], 'Sequencer'], [['bursts'], 'Bursts and sweeps'], [['bass'], 'Bass'], [['percussion'], 'Percussion']], ranges: [[48, 96], [40, 100], [24, 52], [35, 50]], look: { paper: '#101418', line: 'rgba(255,255,255,.1)', ink: '#f0f4ff', ink2: 'rgba(240,244,255,.5)', accent: '#ffb100', inks: ['#ffb100', '#00d2ff', '#ff4d6d', '#c0c0c0'] },
    build(R, piece, k) {
      const stages = Array.from({ length: r(R, [5, 7, 8, 10]) }, () => ({ m: 48 + Math.floor(R() * 36), d: r(R, [1, 1, 2, 0.5]), on: R() < 0.85 }));
      const run = (ev, L, oct) => { let t = 0, i = 0; while (t < L) { const s = stages[i % stages.length]; if (s.on) ev.push([t, 'seq', s.m + oct, s.d * 0.8, 0.5 + 0.3 * (i % stages.length === 0), 'sequencer']); t += s.d; i++; if (i % stages.length === 0 && R() < k) { const a = stages[Math.floor(R() * stages.length)]; a.m = 48 + Math.floor(R() * 36); a.d = r(R, [0.5, 1, 2]); a.on = R() < 0.8; } } };
      const bursts = (ev, L) => { for (let t = 0; t < L; t += r(R, [4, 6, 8, 12])) { const m = 60 + Math.floor(R() * 36); for (let q = 0; q < r(R, [3, 5, 8]); q++) ev.push([t + q * 0.25, 'blip', m + q * r(R, [1, 2, -1]), 0.25, 0.4, 'bursts']); if (R() < 0.4) ev.push([t, 'hi', m, 3, 0.4, 'bursts', 'gl' + r(R, ['+12', '-24', '+7'])]); } };
      const perc = (ev, L) => { for (let t = 0; t < L; t += r(R, [1, 2, 3, 0.5])) if (R() < 0.5) ev.push([t, 'perc', r(R, [36, 38, 39, 42, 37]), 1, 0.4, 'percussion']); };
      if (piece === 'bull') return { title: 'The Wild Bull, part ' + r(R, ['A', 'B']), keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 60,
        secs: W.secs([['Growl', 4, (ev, L) => { ev.push([0, 'drone', 30, L, 0.5, 'bass', 'gs+5']); bursts(ev, L); }], ['Slow sequence', 8, (ev, L) => { run(ev, L, -12); ev.push([0, 'bass', 31, L, 0.4, 'bass']); }], ['Cries', 6, (ev, L) => { for (let t = 0; t < L; t += 6) ev.push([t, 'hi', 72 + Math.floor(R() * 12), 5, 0.5, 'bursts', 'gl-7']); run(ev, L, -12); }]], 4, 4, NEUTRAL()) };
      return { title: 'Silver Apples of the Moon, part ' + r(R, ['A', 'B']), keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 120,
        secs: W.secs([['Bursts', 3, (ev, L) => bursts(ev, L)], ['Sequencer', 8, (ev, L) => { run(ev, L, 0); perc(ev, L); }], ['Two sequences', 8, (ev, L) => { run(ev, L, 0); run(ev, L, 12); perc(ev, L); for (let t = 0; t < L; t += 4) ev.push([t, 'bass', 36 + stages[0].m % 12, 2, 0.6, 'bass']); }], ['Rewired', 6, (ev, L) => { run(ev, L, 0); bursts(ev, L); perc(ev, L); }]], 4, 4, NEUTRAL()) };
    } });

  // ── Tōru Takemitsu ──
  W.def({ after: true, cls: 'TakemitsuScore', name: 'algotakemitsu', salt: 0x7a3e, seed: 1967, idea: 'Japanese and Western sound together: ma (the charged silence between sounds), a plucked biwa and a breathy shakuhachi against an orchestra of soft, sensuous chords, pentatonic lines and impressionist colour.',
    describeAll: 'Steps and gardens', pieces: { steps: 'November steps (biwa, shakuhachi, orchestra)', garden: 'A garden (orchestra, harp, celesta)' },
    knob: { key: 'ma', label: 'Ma', info: 'How long the silences between sounds are allowed to ring.', def: 60 },
    instruments: ['dantranh', 'flute', 'vlns', 'vcs', 'charp', 'glock', 'horn', 'clarinet', 'gong', 'hand'], cast: { biwa: ['dantranh'], shaku: ['flute'], str: ['vlns'], low: ['vcs'], harp: ['charp'], cel: ['glock'], hn: ['horn'], cl: ['clarinet'], gong: ['gong'], bells: ['hand'] },
    vol: { dantranh: 1.1, flute: 1.1, vlns: 0.45, vcs: 0.55, charp: 1, glock: 0.6, horn: 0.7, clarinet: 0.8, gong: 0.7, hand: 0.8 }, lead: { parts: ['shakuhachi', 'biwa', 'melody'], inst: 'flute', note: 'the shakuhachi (a flute, breathy and bending, stands in) and the biwa (dan tranh)' },
    roles: [[['shakuhachi', 'melody'], 'Shakuhachi and melody'], [['biwa', 'harp'], 'Biwa and harp'], [['strings', 'winds'], 'Orchestra'], [['bells'], 'Bells and gong']], ranges: [[55, 96], [36, 90], [36, 90], [35, 80]], look: { paper: '#f4f1ea', line: 'rgba(0,0,0,.1)', ink: '#1d1d1b', ink2: 'rgba(29,29,27,.55)', accent: '#b23a48', inks: ['#b23a48', '#3c6e71', '#5e548e', '#1d1d1b', '#b08968'] },
    build(R, piece, k) {
      const key = r(R, [2, 4, 9]), pent = [0, 1, 5, 7, 8], lad = W.ladder(key, pent, 52, 90), chord = () => { const b = 48 + key + r(R, [0, 2, 5]); return [0, 4, 11, 14, 18, 21].map(x => b + x); };
      const ma = () => (R() < k ? r(R, [4, 8, 12]) : 0);
      const shaku = (ev, L) => { let t = 0; while (t < L) { const d = r(R, [4, 6, 8]), m = r(R, lad); ev.push([t, 'shaku', m, d, 0.5, 'shakuhachi', r(R, ['gl-1', 'gl+1:-1', 'swell', 'gl-2'])]); t += d + ma(); } };
      const biwa = (ev, L) => { let t = 1; while (t < L) { const m = r(R, lad.filter(x => x < 72)); ev.push([t, 'biwa', m, 4, 0.7, 'biwa', R() < 0.4 ? 'gl+1' : undefined]); if (R() < 0.4) ev.push([t + 0.25, 'biwa', m + 7, 3, 0.6, 'biwa']); t += r(R, [3, 5, 8]) + ma(); } };
      const orch = (ev, L) => { let t = 0; while (t < L) { const c = chord(), d = r(R, [8, 12, 16]); c.forEach((m, i) => ev.push([t, i < 2 ? 'low' : i < 4 ? 'str' : r(R, ['cl', 'hn', 'str']), m, d, 0.28, i < 4 ? 'strings' : 'winds', 'swell'])); t += d + ma(); } };
      if (piece === 'steps') return { title: 'November Steps: step ' + (1 + Math.floor(R() * 11)), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 56,
        secs: W.secs([['Orchestra', 4, (ev, L) => orch(ev, L)], ['Biwa and shakuhachi alone', 8, (ev, L) => { biwa(ev, L); shaku(ev, L); }], ['Orchestra answers', 4, (ev, L) => { orch(ev, L); ev.push([0, 'gong', 52, L, 0.4, 'bells']); }], ['All', 6, (ev, L) => { orch(ev, L); biwa(ev, L); shaku(ev, L); }]], 4, 4, W.field(key, pent)) };
      return { title: r(R, ['A Flock Descends into the Pentagonal Garden', 'Rain Tree', 'Garden Rain', 'Dream/Window', 'Toward the Sea']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 60,
        secs: W.secs([['Harp and celesta', 4, (ev, L) => { for (let t = 0; t < L; t += r(R, [2, 3, 4]) + ma()) ev.push([t, R() < 0.5 ? 'harp' : 'cel', r(R, lad) + 12 * (R() < 0.3), 4, 0.4, 'harp']); }], ['Strings bloom', 8, (ev, L) => { orch(ev, L); shaku(ev, L); }], ['Rain', 6, (ev, L) => { for (let t = 0; t < L; t += 0.5) if (R() < 0.35) ev.push([t, r(R, ['harp', 'cel', 'bells']), r(R, [r(R, lad) + 12, 73, 74]), 1, 0.3, 'bells']); orch(ev, L); }]], 4, 4, W.field(key, pent)) };
    } });

  // ── Isang Yun ──
  W.def({ after: true, cls: 'IsangYunScore', name: 'algoisangyun', salt: 0x15a9, seed: 1966, idea: 'the Hauptton (main tone): every note a living thing, approached with grace notes, swelled, bent with vibrato and glissando, and ended with a flourish, as in Korean court music; the orchestra built from such tones.',
    describeAll: 'Hauptton pieces', pieces: { reak: 'Réak (orchestra, court music)', glissees: 'Glissées (solo cello)', garak: 'Garak (flute and piano)' },
    knob: { key: 'ornament', label: 'Ornament', info: 'How much each main tone is decorated: grace notes before it, bends during it, a flourish after.', def: 60 },
    instruments: ['cello', 'flute', 'oboe', 'clarinet', 'horn', 'vlns', 'vcs', 'piano', 'hand', 'gong'], cast: { vc: ['cello'], fl: ['flute'], ob: ['oboe'], cl: ['clarinet'], hn: ['horn'], str: ['vlns'], low: ['vcs'], piano: ['piano'], bak: ['hand'], gong: ['gong'] },
    vol: { cello: 1.2, flute: 1, oboe: 0.9, clarinet: 0.9, horn: 0.8, vlns: 0.5, vcs: 0.6, piano: 1, hand: 1, gong: 0.7 }, lead: { parts: ['hauptton'], inst: 'cello', note: 'the main tones' },
    roles: [[['hauptton'], 'Main tones'], [['graces'], 'Grace notes and flourishes'], [['strings', 'piano'], 'Ground'], [['clapper'], 'Bak (clapper) and gong']], ranges: [[36, 96], [36, 96], [24, 96], [35, 80]], look: PAPER,
    build(R, piece, k) {
      const tone = (ev, t, who, m, d) => { if (R() < k) [3, 2, 1].forEach((x, i) => ev.push([t - 0.75 + i * 0.25, who, m + r(R, [x, -x]), 0.25, 0.4, 'graces'])); ev.push([t, who, m, d, 0.55, 'hauptton', r(R, ['swell', 'gl+1:-1', 'gl-1', 'gs+2', 'gs-3'])]); if (R() < k * 0.7) for (let q = 0; q < 4; q++) ev.push([t + d - 1 + q * 0.25, who, m + r(R, [2, 3, -2, 5]), 0.25, 0.35, 'graces']); };
      const line = (ev, L, who, lo, hi) => { let t = 1; while (t < L - 4) { const d = r(R, [4, 6, 8, 12]); tone(ev, t, who, lo + Math.floor(R() * (hi - lo)), Math.min(d, L - t)); t += d + r(R, [1, 2]); } };
      const bak = (ev, L) => { ev.push([0, 'bak', 70, 1, 0.8, 'clapper']); ev.push([L - 2, 'bak', 70, 1, 0.8, 'clapper']); };
      if (piece === 'glissees') return { title: 'Glissées pour violoncelle seul, ' + r(R, ['I', 'II', 'III', 'IV']), keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 60, secs: W.secs([['Main tones', 8, (ev, L) => line(ev, L, 'vc', 38, 70)], ['Higher', 6, (ev, L) => line(ev, L, 'vc', 50, 80)], ['Low', 4, (ev, L) => line(ev, L, 'vc', 36, 52)]], 4, 4, NEUTRAL()) };
      if (piece === 'garak') return { title: 'Garak', keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 66, secs: W.secs([['Flute tones', 6, (ev, L) => { line(ev, L, 'fl', 64, 92); for (let t = 0; t < L; t += 8) [0, 6, 11].forEach(x => ev.push([t, 'piano', 36 + x + Math.floor(R() * 4), 6, 0.35, 'piano'])); }], ['Dialogue', 8, (ev, L) => { line(ev, L, 'fl', 64, 92); line(ev, L, 'piano', 48, 84); }]], 4, 4, NEUTRAL()) };
      return { title: 'Réak', keyPc: 0, minor: false, beats: 4, sub: 4, tempo: 52,
        secs: W.secs([['Bak and a cluster', 3, (ev, L) => { bak(ev, L); for (let m = 60; m < 67; m++) ev.push([1, 'str', m, L - 2, 0.25, 'strings', 'swell']); }], ['Winds\' main tones', 8, (ev, L) => { line(ev, L, 'ob', 62, 84); line(ev, L, 'fl', 70, 92); line(ev, L, 'cl', 52, 74); }],
          ['Brass and strings', 6, (ev, L) => { line(ev, L, 'hn', 48, 70); line(ev, L, 'low', 40, 60); line(ev, L, 'str', 64, 88); ev.push([0, 'gong', 52, L, 0.5, 'clapper']); }], ['Bak', 2, (ev, L) => bak(ev, L)]], 4, 4, NEUTRAL()) };
    } });
})();
