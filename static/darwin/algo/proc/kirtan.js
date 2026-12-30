/* The kirtan family: devotional singing in call and response, from the Sikh shabad to the American kirtan hall.
   A leader sings a line of a mantra or a hymn and the sangat (the gathering) sings it back; the harmonium plays the line
   with the singer and holds its drone stops under everything; tabla or dholak, and kartals (small cymbals), keep a light
   tala (keherwa, dadra) that quickens as the devotion builds, then falls away to a quiet last chant.
   Every sound is a recording: the harmonium (Euterpea Studio, Yale, CC0) with its own drone reeds, tabla strokes (Sonic Pi,
   CC0), finger cymbals (VCSL, CC0), a soft soprano voice and the choir (VocalSet singers, CC BY 4.0) for the leader and
   the gathering; a cello, violin or viola carries the line where the leader is a man. The texts are traditional; no recording or melody of the artists is used. */
(function () {
  'use strict';
  const W = window.World, C = window.Classic, r = W.r, { fold } = C;
  const idx = (lad, m) => lad.reduce((b, x, i) => Math.abs(x - m) < Math.abs(lad[b] - m) ? i : b, 0);

  // ── shared builders ──
  // a mantra line: a short tune of two halves, the first rising from Sa, the second coming home; repeated, it is the chant
  function mantra(R, sa, sc, len, o) {
    o = o || {}; const lad = W.ladder(sa, sc, sa - 5, sa + (o.top || 14)), h = len / 2;
    const d1 = W.cells(R, h, o.cells || [4, 4, 2, 2, 6, 8]), d2 = W.cells(R, h, o.cells || [4, 4, 2, 2, 6, 8]);
    const n1 = W.walk(R, lad, d1.length, { start: idx(lad, sa) + r(R, [0, 1, 2]), home: [sa + 7, sa + 4, sa + 12], steps: [1, 1, -1, 2, 0, 1, -1] });
    const n2 = W.walk(R, lad, d2.length, { start: idx(lad, n1[n1.length - 1]), home: [sa], steps: [-1, -1, 1, -2, 0, -1] });
    n2[n2.length - 1] = sa; if (d2[d2.length - 1] < 4 && d2.length > 1) { d2[d2.length - 2] += d2[d2.length - 1] - 4 > 0 ? 0 : 0; }
    return { notes: n1.concat(n2), durs: d1.concat(d2), len };
  }
  // the same line lifted: the antara, a fourth or fifth higher, touching upper Sa
  function lift(R, line, sa, sc) {
    const lad = W.ladder(sa, sc, sa - 5, sa + 19); return { notes: line.notes.map((m, i) => { const j = idx(lad, m) + (i < line.notes.length / 2 ? 3 : 1); return lad[Math.min(lad.length - 1, j)]; }).map((m, i, a) => i === a.length - 1 ? sa : m), durs: line.durs, len: line.len };
  }
  // call and response: the leader sings, the harmonium plays along, the gathering answers (an octave mix of choir and harmonium)
  function callResp(R, ev, t0, line, reps, o) {
    o = o || {}; let t = t0;
    for (let q = 0; q < reps; q++) {
      W.phrase(ev, t, line.notes, line.durs, 'lead', 'leader', { vel: (o.vel || 0.6) + 0.05 * Math.min(q, 3), shape: W.meend(R, o.meend ?? 0.45) });
      W.phrase(ev, t, line.notes, line.durs, 'harm', 'harmonium', { vel: 0.5 });
      t += line.len;
      if (o.answer !== false) {
        W.phrase(ev, t, line.notes.map(m => fold(m, [52, 74])), line.durs, 'chorus', 'sangat', { vel: (o.cvel || 0.5) + 0.04 * Math.min(q, 3) });
        W.phrase(ev, t, line.notes, line.durs, 'harm', 'harmonium', { vel: 0.46 });
        t += line.len;
      }
    }
    return t;
  }
  // the harmonium's drone stops: Sa and Pa (and Sa below) held under the section, re-pulled each cycle
  function drones(ev, t0, L, sa, step) { for (let t = t0; t < t0 + L; t += step) { [sa - 12, sa - 5].forEach((m, i) => ev.push([t, 'drone', m, step * 1.02, i ? 0.3 : 0.36, 'drone stops'])); } }
  // a light tala on tabla (or dholak strokes), with kartals on the beat; density rises with the devotion
  function groove(R, ev, t0, L, tala, sub, o) {
    o = o || {}; const T = W.TALA[tala], cyc = T.beats * sub, n = Math.floor(L / cyc);
    W.tala(ev, t0, tala, n, sub, { R, role: 'drums', density: o.density ?? 0.3, vel: o.vel || 0.6 });
    if (o.kartal !== false) for (let b = 0; b < n * T.beats; b++) { const acc = b % T.beats === 0; if (acc || b % 2 === 0 || (o.kartal || 0) > 0.6) ev.push([t0 + b * sub, 'bells', 72, 2, acc ? 0.5 : 0.32, 'kartals']); }
  }
  // the harmonium alone, unmetred, finding the raga before the chant begins
  function opening(R, ev, L, sa, sc, o) {
    o = o || {}; const lad = W.ladder(sa, sc, sa - 5, sa + 12); let i = idx(lad, sa), t = 0;
    while (t < L - 4) { const d = r(R, o.durs || [4, 6, 8, 3]); i = Math.max(0, Math.min(lad.length - 1, i + r(R, [1, -1, 1, 2, -1, 0]))); ev.push([t, 'harm', lad[i], Math.min(d, L - t) * 0.98, 0.42, 'harmonium', d >= 6 && R() < 0.4 ? W.meend(R, 1)(0, lad[i], d, lad[Math.max(0, i - 1)]) : undefined]); t += d; }
    ev.push([Math.max(0, L - 4), 'harm', sa, 4, 0.45, 'harmonium']); drones(ev, 0, L, sa, Math.min(L, 32));
  }
  // simple chords under a Western-style kirtan (guitar): I, IV, V, vi of the scale, one per half line
  function chordsFor(sa, sc, prog) { const lad = W.ladder(sa, sc, sa - 24, sa + 24); return prog.map(deg => { const root = sa + sc[deg % sc.length] + (deg >= sc.length ? 12 : 0); const third = lad[idx(lad, root) + 2], fifth = lad[idx(lad, root) + 4]; return [root - 12, third, fifth, root]; }); }
  function strums(R, ev, t0, L, chords, per, o) {
    o = o || {}; const pat = o.pat || [0, 3, 4, 6]; let c = 0;
    for (let t = t0; t < t0 + L; t += per) { const ch = chords[c++ % chords.length]; for (const s of pat) if (s < per) ch.forEach((m, j) => ev.push([t + s + j * 0.04, 'gtr', fold(m, [40, 72]), (per - s) * 0.9, (s === 0 ? 0.5 : 0.36) * (o.vel || 1), 'guitar'])); if (o.bass) ev.push([t, 'bass', fold(ch[0], [28, 50]), per * 0.7, 0.55, 'bass']); }
  }
  const accel = (from, to, span) => t => from + (to - from) * Math.min(1, t / span);

  // ── Snatam Kaur: Sikh mantra sung softly over drones, the voice floating in long held notes ──
  // What makes the sound: a soft, breathy voice; long notes that glide into each other (meend); the tanpura and the
  // harmonium's drone stops never stopping; ragas and modes rather than a plain major scale (a major scale on a light
  // lead sounds like a jig or an air); slow tempo; the tabla arriving late and softly, in keherwa, never six-eight.
  W.def({ cls: 'SnatamScore', name: 'algosnatam', salt: 0x5a7a, seed: 1972, after: true,
    idea: 'Sikh mantra and shabad sung softly in call and response: a breathy voice floating in long held notes over the tanpura and the harmonium\'s drones, a violin answering, the tabla arriving late and quietly, and a hushed last chant.',
    describeAll: 'Mantras and a morning shabad', pieces: { ongnamo: 'Ong Namo (in Kafi)', ramadasa: 'Ra Ma Da Sa (in Yaman)', aadguray: 'Aad Guray Nameh (in Desh)', amritvela: 'Amritvela (a morning shabad in Bhairav)' },
    pieceInfo: 'The mantra or shabad, and its raga. The texts are traditional; the tunes are new.',
    knob: { key: 'devotion', label: 'Devotion', info: 'How far the chant builds in the middle: more repeats, the tabla and the gathering joining in, a little faster.', def: 45 },
    instruments: ['vsoft', 'harmonium', 'choir', 'sitar', 'tabla', 'violin'], cast: { lead: ['vsoft'], harm: ['harmonium'], drone: ['harmonium'], chorus: ['choir'], tanpura: ['sitar'], drums: ['tabla'], bells: ['tabla'], vln: ['violin'] },
    vol: { vsoft: 1.9, harmonium: 0.4, choir: 0.5, sitar: 0.9, tabla: 0.8, violin: 1.2 }, lead: { parts: ['leader'], inst: 'vsoft', note: 'the singer\'s line (a recorded soft voice, sung on vowels)' },
    roles: [[['leader'], 'Voice'], [['sangat'], 'The gathering (choir)'], [['harmonium', 'drone stops'], 'Harmonium and its drones'], [['tanpura'], 'Tanpura (sitar)'], [['violin'], 'Violin'], [['tabla', 'kartals'], 'Tabla and kartals']],
    ranges: [[53, 79], [52, 74], [36, 76], [36, 72], [55, 88], [35, 76]],
    look: { paper: '#0f1420', line: 'rgba(220,230,255,.12)', ink: '#f3f6ff', ink2: 'rgba(243,246,255,.55)', accent: '#ffd27a', inks: ['#ffd27a', '#f6f1e7', '#9fc5ff', '#c9a0ff', '#ff9e7a'] },
    build(R, piece, k) {
      const sc = { ongnamo: W.RAGA.kafi, ramadasa: W.RAGA.yaman, aadguray: W.RAGA.desh, amritvela: W.RAGA.bhairav }[piece];
      const sub = 2, bpb = 16, sa = r(R, [60, 62, 63]);
      // long, gliding notes in a narrow range around Sa: the line breathes in two halves
      const slow = o => mantra(R, sa, sc, bpb * 2, Object.assign({ top: 9, cells: [8, 8, 6, 10, 12, 4, 16] }, o));
      const line = slow(), hi = lift(R, slow({ top: 12 }), sa, sc);
      const sing = (ev, t0, l, reps, o) => { o = o || {}; let t = t0;
        for (let q = 0; q < reps; q++) {
          W.phrase(ev, t, l.notes, l.durs, 'lead', 'leader', { vel: (o.vel || 0.55) + 0.03 * Math.min(q, 3), shape: W.meend(R, 0.85) });
          W.phrase(ev, t, l.notes.map(m => m - 12), l.durs, 'harm', 'harmonium', { vel: 0.3 });
          t += l.len;
          if (o.answer !== false) { W.phrase(ev, t, l.notes.map(m => fold(m, [55, 72])), l.durs, 'chorus', 'sangat', { vel: (o.cvel || 0.4) + 0.03 * Math.min(q, 3) }); W.phrase(ev, t, l.notes.map(m => m - 12), l.durs, 'harm', 'harmonium', { vel: 0.26 }); t += l.len; }
        } return t; };
      // the violin answers the voice in the gaps, low and slow, like a sarangi or an esraj
      const vln = (ev, t0, L, dens) => { const lad = W.ladder(sa, sc, sa - 5, sa + 12); for (let t = t0; t < t0 + L; t += bpb * 2) { if (R() > dens) continue; const d = W.cells(R, 12, [4, 6, 8]), n = W.walk(R, lad, d.length, { start: idx(lad, sa + 7), home: [sa + 7, sa] }); W.phrase(ev, t + bpb + 2, n, d, 'vln', 'violin', { vel: 0.3, shape: W.meend(R, 0.9) }); } };
      const ground = (ev, L) => { drones(ev, 0, L, sa - 12, 32); W.tanpura(ev, 0, L, sa - 12, 4, 'tanpura'); };
      const tabla = (ev, L, d) => W.tala(ev, 0, 'keherwa', Math.floor(L / bpb), sub, { R, role: 'drums', density: d, vel: 0.42 });
      const reps = 2 + Math.round(2 * k);
      return { title: { ongnamo: 'Ong Namo', ramadasa: 'Ra Ma Da Sa', aadguray: 'Aad Guray Nameh', amritvela: r(R, ['Amritvela', 'Ek Ong Kar', 'Guru Ram Das']) }[piece], keyPc: sa % 12, minor: piece === 'ongnamo', beats: 8, sub, tempo: 58,
        secs: W.secs([
          ['Tanpura and harmonium', 2, (ev, L) => { opening(R, ev, L, sa - 12, sc, { durs: [8, 12, 6] }); W.tanpura(ev, 0, L, sa - 12, 4, 'tanpura'); }],
          ['The mantra', 4 * reps, (ev, L) => { sing(ev, 0, line, reps, { vel: 0.5 }); ground(ev, L); vln(ev, 0, L, 0.4); }],
          ['The tabla comes in', 4 * reps, (ev, L) => { sing(ev, 0, line, Math.ceil(reps / 2)); sing(ev, line.len * 2 * Math.ceil(reps / 2), hi, Math.floor(reps / 2) || 1); ground(ev, L); tabla(ev, L, 0.08 + 0.15 * k); vln(ev, 0, L, 0.6); }, { tempoAt: accel(1, 1 + 0.08 * k, 256) }],
          ['Rising', 4 * reps, (ev, L) => { sing(ev, 0, hi, reps, { vel: 0.62, cvel: 0.5 }); ground(ev, L); tabla(ev, L, 0.15 + 0.3 * k); vln(ev, 0, L, 0.7); if (k > 0.5) for (let b = 0; b < L; b += 4) ev.push([b, 'bells', 72, 2, b % 16 ? 0.18 : 0.3, 'kartals']); }, { tf: 1 + 0.12 * k }],
          ['The last chant', 4, (ev, L) => { sing(ev, 0, line, 1, { vel: 0.4, cvel: 0.3 }); ground(ev, L); ev.push([L - 16, 'harm', sa - 12, 16, 0.3, 'harmonium']); }, { tf: 0.85 }]], 8, sub, W.field(sa, sc)) };
    } });

  // ── Krishna Das: Hindu kirtan in the American hall: a deep voice, the hall answering, from a slow start to a frenzy ──
  W.def({ cls: 'KrishnaDasScore', name: 'algokrishnadas', salt: 0x6b1d, seed: 1947, after: true,
    idea: 'chanting the names in call and response: a deep voice and harmonium, the whole hall singing back, starting slow and quickening, chant after chant, to a frenzy, then dropping to a slow, quiet close.',
    describeAll: 'Chants that race and fall', pieces: { sitaram: 'Sita Ram', harekrishna: 'Hare Krishna', govinda: 'Govinda Gopala', hanuman: 'Hanuman Chalisa (forty verses, fast)' },
    pieceInfo: 'Which chant. The texts are traditional; the tunes are new.',
    knob: { key: 'frenzy', label: 'Frenzy', info: 'How fast the chant races before it drops back: from a gentle lift to a gallop.', def: 65 },
    instruments: ['cello', 'harmonium', 'choir', 'tabla', 'hand'], cast: { lead: ['cello'], harm: ['harmonium'], drone: ['harmonium'], chorus: ['choir'], drums: ['tabla'], bells: ['hand'] },
    vol: { cello: 1.0, harmonium: 0.55, choir: 0.7, tabla: 1.2, hand: 0.9 }, lead: { parts: ['leader'], inst: 'cello', note: 'the singer\'s deep voice (a cello stands in)' },
    roles: [[['leader'], 'Leader (cello)'], [['sangat'], 'The hall (choir)'], [['harmonium', 'drone stops'], 'Harmonium and its drones'], [['tabla', 'kartals'], 'Tabla and kartals']],
    ranges: [[40, 70], [52, 74], [36, 72], [35, 76]],
    look: { paper: '#170d0a', line: 'rgba(255,200,150,.12)', ink: '#fff0e0', ink2: 'rgba(255,240,224,.55)', accent: '#ff8a3d', inks: ['#ff8a3d', '#ffd166', '#f6f1e7', '#9fd8c3'] },
    build(R, piece, k) {
      const sc = piece === 'harekrishna' ? W.RAGA.kafi : piece === 'govinda' ? W.RAGA.khamaj : piece === 'hanuman' ? W.RAGA.bhairavi : W.RAGA.desh;
      const sa = r(R, [53, 55, 56]), fast = piece === 'hanuman', line = mantra(R, sa, sc, fast ? 16 : 32, { top: 12, cells: fast ? [2, 2, 1, 1, 4] : [4, 4, 2, 2, 8] }), hi = lift(R, line, sa, sc);
      const lead = l => ({ notes: l.notes.map(m => fold(m, [43, 67])), durs: l.durs, len: l.len }), peak = 1 + 1.1 * k;
      const steady = (ev, L, ln, reps, dens) => { callResp(R, ev, 0, lead(ln), Math.max(1, Math.round(L / (2 * ln.len))), { vel: 0.62 }); groove(R, ev, 0, L, 'keherwa', 2, { density: dens }); drones(ev, 0, L, sa - 12, 32); };
      const reps = 2;
      return { title: { sitaram: 'Sita Ram', harekrishna: 'Hare Krishna', govinda: 'Govinda Gopala', hanuman: 'Hanuman Chalisa' }[piece], keyPc: sa % 12, minor: piece !== 'govinda', beats: 8, sub: 2, tempo: 60,
        secs: W.secs([
          ['Harmonium', 2, (ev, L) => opening(R, ev, L, sa - 12, sc, { durs: [6, 8, 4] })],
          ['Slow', 4 * reps, (ev, L) => { callResp(R, ev, 0, lead(line), L / (2 * line.len), { vel: 0.58 }); drones(ev, 0, L, sa - 12, 32); }],
          ['The drum comes in', 4 * reps, (ev, L) => steady(ev, L, line, reps, 0.2), { tempoAt: accel(1, 1 + 0.3 * k, 4 * reps * 16) }],
          ['Quicker', 4 * reps, (ev, L) => steady(ev, L, hi, reps, 0.35), { tempoAt: accel(1 + 0.3 * k, 1 + 0.7 * k, 4 * reps * 16) }],
          ['Racing', 4 * reps, (ev, L) => { steady(ev, L, line, reps, 0.55); for (let b = 0; b < L; b += 2) ev.push([b, 'bells', 72, 1, b % 8 ? 0.3 : 0.5, 'kartals']); }, { tempoAt: accel(1 + 0.7 * k, peak, 4 * reps * 16) }],
          ['Peak', 2 * reps, (ev, L) => { steady(ev, L, hi, Math.max(1, reps / 2), 0.7); for (let b = 0; b < L; b++) ev.push([b, 'bells', 72, 1, b % 4 ? 0.28 : 0.5, 'kartals']); }, { tf: peak }],
          ['Slow again', 4, (ev, L) => { callResp(R, ev, 0, lead(line), L / (2 * line.len), { vel: 0.5, cvel: 0.42 }); drones(ev, 0, L, sa - 12, L); }, { tf: 0.9 }]], 8, 2, W.field(sa, sc)) };
    } });

  // ── Jai Uttal: kirtan meeting world grooves: harmonium and voice over bass, drums, guitar and dholak ──
  W.def({ cls: 'JaiUttalScore', name: 'algojaiuttal', salt: 0x7a11, seed: 1951, after: true,
    idea: 'kirtan in a groove: chants in call and response over electric bass, drum kit, strummed guitar and dholak, in reggae, funk and six-eight feels, with the harmonium holding the raga.',
    describeAll: 'Chants in different grooves', pieces: { reggae: 'Ram chant, reggae', funk: 'Kali chant, funk', sixeight: 'Shiva chant, six-eight', bhajan: 'Bhajan, ballad' },
    pieceInfo: 'The groove under the chant. The texts are traditional; the tunes are new.',
    knob: { key: 'groove', label: 'Groove', info: 'How hard the band plays under the chant: from a light pulse to a full, driving band.', def: 60 },
    instruments: ['violin', 'harmonium', 'choir', 'ebass', 'kit', 'acgtr', 'tabla'], cast: { lead: ['violin'], harm: ['harmonium'], drone: ['harmonium'], chorus: ['choir'], bass: ['ebass'], kit: ['kit'], gtr: ['acgtr'], drums: ['tabla'], bells: ['tabla'] },
    vol: { violin: 2.2, harmonium: 0.5, choir: 0.6, ebass: 0.5, kit: 1.6, acgtr: 0.75, tabla: 1 }, lead: { parts: ['leader'], inst: 'violin', note: 'the singer (a violin stands in)' },
    roles: [[['leader'], 'Leader (violin)'], [['sangat'], 'The gathering (choir)'], [['harmonium', 'drone stops'], 'Harmonium'], [['guitar', 'bass'], 'Guitar and bass'], [['kit', 'tabla', 'kartals'], 'Drums, dholak, kartals']],
    ranges: [[55, 88], [52, 74], [36, 76], [28, 72], [35, 76]],
    look: { paper: '#0e1712', line: 'rgba(200,255,220,.12)', ink: '#eefff4', ink2: 'rgba(238,255,244,.55)', accent: '#7ee0a0', inks: ['#7ee0a0', '#ffd166', '#ff7a7a', '#9fc5ff', '#f6f1e7'] },
    build(R, piece, k) {
      const six = piece === 'sixeight', sc = piece === 'funk' ? W.RAGA.kafi : piece === 'sixeight' ? W.RAGA.bhairavi : piece === 'bhajan' ? W.RAGA.yaman : W.RAGA.khamaj;
      const sa = r(R, [60, 62, 64]), beats = six ? 6 : 8, sub = 2, cyc = beats * sub, line = mantra(R, sa, sc, cyc * 2, { top: 14 }), hi = lift(R, line, sa, sc);
      const prog = piece === 'funk' ? [0, 0, 6, 3] : piece === 'bhajan' ? [0, 3, 4, 0] : [0, 3, 0, 4], ch = chordsFor(sa - 12, sc, prog);
      const kit = (ev, L) => { for (let t = 0; t < L; t += cyc) for (let s = 0; s < cyc; s++) {
        if (piece === 'reggae') { if (s % 8 === 4) ev.push([t + s, 'kit', 36, 1, 0.65, 'kit']), ev.push([t + s, 'kit', 38, 1, 0.45, 'kit']); if (s % 2 === 0) ev.push([t + s, 'kit', 42, 1, 0.3 + 0.1 * k, 'kit']); }
        else if (piece === 'funk') { if ([0, 3, 10].includes(s)) ev.push([t + s, 'kit', 36, 1, 0.7, 'kit']); if (s % 8 === 4) ev.push([t + s, 'kit', 38, 1, 0.65, 'kit']); else if (R() < 0.25 * k) ev.push([t + s, 'kit', 38, 1, 0.22, 'kit']); ev.push([t + s, 'kit', 42, 1, s % 2 ? 0.2 : 0.34, 'kit']); }
        else if (six) { if (s === 0 || s === 6) ev.push([t + s, 'kit', 36, 1, 0.6, 'kit']); if (s === 4 || s === 10) ev.push([t + s, 'kit', 38, 1, 0.45, 'kit']); if (s % 2 === 0) ev.push([t + s, 'kit', 51, 1, 0.3, 'kit']); }
        else { if (s === 0) ev.push([t + s, 'kit', 36, 1, 0.45, 'kit']); if (s === 8) ev.push([t + s, 'kit', 37, 1, 0.35, 'kit']); if (s % 4 === 0) ev.push([t + s, 'kit', 42, 1, 0.22, 'kit']); } } };
      const band = (ev, L, full) => { strums(R, ev, 0, L, ch, cyc / 2, { pat: piece === 'reggae' ? [2, 6] : six ? [0, 3, 4] : [0, 3, 4, 6], bass: true, vel: full ? 1 : 0.7 }); if (full || piece !== 'bhajan') kit(ev, L); groove(R, ev, 0, L, six ? 'dadra' : 'keherwa', sub, { density: 0.25 + 0.35 * k, vel: 0.45 }); };
      const reps = 2;
      return { title: { reggae: 'Ram Ram', funk: 'Kali Durge', sixeight: 'Om Namah Shivaya', bhajan: r(R, ['Radhe Govinda', 'Hare Ram']) }[piece], keyPc: sa % 12, minor: piece !== 'bhajan' && piece !== 'reggae', beats, sub, tempo: piece === 'funk' ? 96 : piece === 'reggae' ? 74 : piece === 'bhajan' ? 68 : 84,
        secs: W.secs([
          ['Harmonium', 2, (ev, L) => opening(R, ev, L, sa - 12, sc)],
          ['Verse', 4 * reps, (ev, L) => { callResp(R, ev, 0, line, reps, {}); band(ev, L, k > 0.7); drones(ev, 0, L, sa - 12, cyc * 2); }],
          ['Up', 4 * reps, (ev, L) => { callResp(R, ev, 0, hi, reps, { vel: 0.68, cvel: 0.6 }); band(ev, L, true); drones(ev, 0, L, sa - 12, cyc * 2); }, { tf: 1 + 0.12 * k }],
          ['Chant', 4 * reps, (ev, L) => { callResp(R, ev, 0, line, reps, { vel: 0.7, cvel: 0.62 }); band(ev, L, true); drones(ev, 0, L, sa - 12, cyc * 2); }, { tf: 1 + 0.2 * k }],
          ['Close', 2, (ev, L) => { callResp(R, ev, 0, line, 1, { vel: 0.45, cvel: 0.4, answer: false }); drones(ev, 0, L, sa - 12, L); }, { tf: 0.9 }]], beats, sub, W.field(sa, sc)) };
    } });

  // ── Bhai Nirmal Singh Khalsa: gurbani kirtan in the old raga style: the shabad set in its raga, the rahao line returning ──
  W.def({ cls: 'NirmalSinghScore', name: 'algonirmalsingh', salt: 0xb4a1, seed: 1952, after: true, ownTitles: true,
    idea: 'a shabad sung by a ragi jatha (two singers at harmonium, a tabla player) in the raga the Guru Granth Sahib names for it: a short alap, the rahao (the refrain) returning after each verse higher up, partal (changes of tala), and a tihai to close.',
    describeAll: 'Shabads in their ragas', pieces: { asa: 'In Raag Asa (morning)', bilawal: 'In Raag Bilawal', basant: 'In Raag Basant (spring)', kalyan: 'In Raag Kalyan (evening)' },
    pieceInfo: 'The raga of the shabad, as the Guru Granth Sahib names it.',
    knob: { key: 'partal', label: 'Partal', info: 'How often the tala changes under the shabad (dadra, keherwa, teental), and how many fast taans the singers add.', def: 50 },
    instruments: ['viola', 'harmonium', 'cello', 'tabla'], cast: { lead: ['viola'], harm: ['harmonium'], drone: ['harmonium'], chorus: ['cello'], drums: ['tabla'], bells: ['tabla'] },
    vol: { viola: 2.0, harmonium: 0.55, cello: 0.7, tabla: 1.2 }, lead: { parts: ['leader'], inst: 'viola', note: 'the first singer (a viola, like the dilruba that accompanies gurbani, stands in)' },
    roles: [[['leader'], 'First singer (viola)'], [['sangat'], 'Second singer (cello)'], [['harmonium', 'drone stops'], 'Harmonium and its drones'], [['tabla'], 'Tabla']],
    ranges: [[55, 84], [43, 70], [36, 76], [35, 72]],
    look: { paper: '#0c0f1c', line: 'rgba(200,210,255,.12)', ink: '#eef1ff', ink2: 'rgba(238,241,255,.55)', accent: '#f2b84b', inks: ['#f2b84b', '#8fb3ff', '#f6f1e7', '#e07a5f'] },
    build(R, piece, k) {
      const sc = { asa: W.RAGA.desh, bilawal: [0, 2, 4, 5, 7, 9, 11], basant: W.RAGA.puriya, kalyan: W.RAGA.yaman }[piece];
      const sa = r(R, [60, 61, 62]), sub = 2, rahao = mantra(R, sa, sc, 32, { top: 12 }), verse = lift(R, mantra(R, sa, sc, 32, { top: 16 }), sa, sc);
      const second = l => ({ notes: l.notes.map(m => fold(m, [45, 69])), durs: l.durs, len: l.len });
      const talas = k > 0.6 ? ['dadra', 'keherwa', 'teental'] : k > 0.25 ? ['keherwa', 'dadra'] : ['keherwa'];
      const sing = (ev, l, reps, vel) => { let t = 0; for (let q = 0; q < reps; q++) { W.phrase(ev, t, l.notes, l.durs, 'lead', 'leader', { vel, shape: W.meend(R, 0.6) }); W.phrase(ev, t, l.notes, l.durs, 'harm', 'harmonium', { vel: 0.5 }); t += l.len; const s = second(l); W.phrase(ev, t, s.notes, s.durs, 'chorus', 'sangat', { vel: vel - 0.08 }); W.phrase(ev, t, l.notes, l.durs, 'harm', 'harmonium', { vel: 0.46 }); t += l.len; } return t; };
      const taan = (ev, t0, L) => { const lad = W.ladder(sa, sc, sa - 2, sa + 17); let j = idx(lad, sa); for (let t = t0; t < t0 + L; t++) { j = Math.max(0, Math.min(lad.length - 1, j + (Math.floor((t - t0) / 6) % 2 ? -1 : 1))); ev.push([t, 'lead', lad[j], 0.95, 0.55, 'leader']); } };
      const T = i => talas[i % talas.length], len = 64 * 2;
      const secsList = [['Alap', 2, (ev, L) => opening(R, ev, L, sa - 12, sc, { durs: [4, 6, 8] })],
        ['Rahao', 8, (ev, L) => { sing(ev, rahao, 2, 0.6); W.tala(ev, 0, 'keherwa', Math.floor(L / 16), sub, { R, density: 0.25 }); drones(ev, 0, L, sa - 12, 32); }]];
      for (let v = 0; v < 2; v++) {
        secsList.push(['Verse ' + (v + 1) + ' (' + T(v + 1) + ')', 8, (ev, L) => { const tl = T(v + 1), cyc = W.TALA[tl].beats * sub; sing(ev, verse, 2, 0.64); W.tala(ev, 0, tl, Math.floor(L / cyc), sub, { R, density: 0.3 + 0.3 * k }); drones(ev, 0, L, sa - 12, 32); if (R() < k) taan(ev, L - 24, 12); }, { tf: 1 + 0.08 * v }]);
        secsList.push(['Rahao again', 8, (ev, L) => { sing(ev, rahao, 2, 0.62 + 0.04 * v); W.tala(ev, 0, 'keherwa', Math.floor(L / 16), sub, { R, density: 0.3 + 0.2 * k }); drones(ev, 0, L, sa - 12, 32); }, { tf: 1 + 0.1 * v }]);
      }
      secsList.push(['Tihai', 2, (ev, L) => { W.tihai(ev, L - 4, rahao.notes.slice(-3), [2, 2, 4], 2, 'lead', 'leader', {}); W.tihai(ev, L - 4, rahao.notes.slice(-3), [2, 2, 4], 2, 'harm', 'harmonium', { vel: 0.5 }); W.tala(ev, 0, 'keherwa', Math.floor(L / 16), sub, { R, density: 0.5 }); ev.push([L - 4, 'drums', 60, 2, 0.8, 'tabla']); drones(ev, 0, L, sa - 12, L); }]);
      return { title: 'A shabad in Raag ' + { asa: 'Asa', bilawal: 'Bilawal', basant: 'Basant', kalyan: 'Kalyan' }[piece], keyPc: sa % 12, minor: false, beats: 8, sub, tempo: 76, secs: W.secs(secsList, 8, sub, W.field(sa, sc)) };
    } });
})();
