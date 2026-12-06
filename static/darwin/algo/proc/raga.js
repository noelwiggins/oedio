/* The raga family: fourteen innovators from Indian classical, film and devotional music, each written by rule from the
   ideas they are known for. Instruments the library does not have are played by named stand-ins: a Vietnamese dan tranh
   (zither) for sitar, sarod, veena and tanpura (its glides are close to meend); a darbuka and a frame drum for tabla,
   mridangam and pakhawaj; an accordion for the harmonium (both are free-reed instruments); a violin or cello for voices.
   No recording or composition of theirs is used. */
(function () {
  'use strict';
  const W = window.World, C = window.Classic, K = window.Rock, { fold, near } = C, r = W.r;
  const idx = (lad, m) => lad.reduce((b, x, i) => Math.abs(x - m) < Math.abs(lad[b] - m) ? i : b, 0);

  // ── shared builders ──
  // alap: slow, unmetred, rising through the registers over the section, each phrase coming home to Sa or Pa
  function alap(R, ev, t0, L, sa, scale, role, part, o) {
    o = o || {}; const lad = W.ladder(sa, scale, sa - 12, sa + 24), home = idx(lad, sa); let i = home - 1, t = t0, n = 0;
    const pool = o.durs || [6, 8, 8, 12, 16, 4];
    while (t < t0 + L - 4) {
      const prog = (t - t0) / L, top = home + 2 + Math.floor(prog * (o.span || 9)), bottom = home - 4 + Math.floor(prog * 3);
      let st = r(R, [-1, 1, 1, -1, 2, -2, 0]); if (n % 6 === 5) st = Math.sign(home + (prog > 0.6 ? 4 : 0) - i);
      i = Math.max(bottom, Math.min(top, i + st)); const d = Math.min(r(R, pool), t0 + L - t), nx = lad[Math.max(0, Math.min(lad.length - 1, i + r(R, [-1, 1])))];
      const sh = d >= 4 && R() < (o.meend ?? 0.5) ? 'gl' + ((nx - lad[i]) >= 0 ? '+' : '') + (nx - lad[i]).toFixed(1) : (d >= 6 && R() < 0.3 ? 'gl+1:-1' : undefined);
      ev.push([t, role, lad[i], d * 0.98, (o.vel || 0.55) + 0.15 * prog, part, sh]); t += d; n++;
      if (n % 6 === 0) t += r(R, [2, 4, 6]);
    }
  }
  // jor and jhala: a steady pulse; the melody note, then the chikari (high Sa) strokes between
  function jor(R, ev, t0, L, sa, scale, role, chik, part, fast) {
    const lad = W.ladder(sa, scale, sa - 5, sa + 19); let i = idx(lad, sa), hold = 0; const step = fast ? 1 : 2;
    for (let t = t0; t < t0 + L; t += step) {
      const beat = ((t - t0) / step) % 4;
      if (beat === 0) { if (--hold <= 0) { i = Math.max(0, Math.min(lad.length - 1, i + r(R, [-1, 1, 2, -2, 1, 0]))); hold = r(R, [1, 2, 2, 3]); } ev.push([t, role, lad[i], step * 2, 0.62, part]); }
      else ev.push([t, chik, sa + 12, step * 0.8, fast ? 0.32 + 0.1 * (beat === 2) : 0.38, 'chikari']);
    }
  }
  // a gat (composition) in a tala, repeated, broken by fast tans, ending with a tihai on sam
  function gat(R, ev, t0, cycles, talaName, sa, scale, role, part, o) {
    o = o || {}; const T = W.TALA[talaName], sub = 4, cyc = T.beats * sub, lad = W.ladder(sa, scale, sa - 5, sa + 19);
    const durs = W.cells(R, cyc, o.cells || [2, 2, 4, 2, 2, 1, 1, 4]), notes = W.walk(R, lad, durs.length, { start: idx(lad, sa) + 2, home: [sa, sa + 7] });
    notes[notes.length - 1] = sa; const mukhda = Math.max(1, Math.floor(durs.length / 3));
    for (let c = 0; c < cycles; c++) {
      const t = t0 + c * cyc, last = c === cycles - 1, tan = !last && c > 0 && R() < (o.tan ?? 0.45);
      if (tan) {                                         // a fast run (tan): up the raga and back, in sixteenths, then the mukhda again
        const run = []; let j = idx(lad, sa) - 2; const up = 8 + Math.floor(R() * 6); const at = x => lad[Math.max(0, Math.min(lad.length - 1, x))]; for (let k = 0; k < up; k++) run.push(at(j + k)); for (let k = up; k > 0; k--) run.push(at(j + k));
        W.phrase(ev, t, run.slice(0, cyc - durs.slice(-mukhda).reduce((a, b) => a + b, 0)), [1], role, part, { vel: 0.55, accent: 4 });
        const mt = t + cyc - durs.slice(-mukhda).reduce((a, b) => a + b, 0); W.phrase(ev, mt, notes.slice(-mukhda), durs.slice(-mukhda), role, part, { vel: 0.66 });
      } else if (last && o.tihai !== false) { const ph = notes.slice(-3), pd = [2, 2, 4]; W.tihai(ev, t + cyc, ph, pd, 2, role, part, {}); }
      else W.phrase(ev, t, notes, durs, role, part, { vel: 0.64, shape: W.meend(R, o.meend) });
    }
    return t0 + cycles * cyc;
  }
  const drone = (ev, t0, L, sa, role, first, step) => W.tanpura(ev, t0, L, sa, step || 8, role, first);
  const roles = (list) => list;
  const LOOK = { paper: '#1c120c', line: 'rgba(255,220,170,.12)', ink: '#f6e7d2', ink2: 'rgba(246,231,210,.55)', accent: '#e8a33d', inks: ['#e8a33d', '#d0603a', '#8fb07a', '#c9a0ff', '#7ec8e3', '#e0d0b0'] };
  const STD_RANGES = [[52, 92], [40, 70], [55, 90], [55, 80]];

  // ── Tyagaraja: the Carnatic kriti (pallavi, anupallavi, charanam), sangatis, swara kalpana ──
  W.def({ cls: 'TyagarajaScore', name: 'algotyagaraja', salt: 0x7a9a, seed: 1767, idea: 'a kriti: a pallavi, its sangatis (each repeat more ornamented), anupallavi and charanam, then improvised swaras that land back on the pallavi.',
    describeAll: 'Kritis in different ragas', pieces: { kalyani: 'Kriti in Kalyani', shankarabharanam: 'Kriti in Shankarabharanam', kharaharapriya: 'Kriti in Kharaharapriya', hanumatodi: 'Kriti in Todi' },
    pieceInfo: 'The raga of the kriti. Each kriti: pallavi with sangatis (variations that grow more ornamented), anupallavi (higher), charanam, then kalpana swaras (fast improvised solfa) returning to the pallavi.',
    knob: { key: 'sangati', label: 'Sangatis', info: 'How many variations each line gets, and how ornamented (gamaka) they grow.', def: 60, sig: true },
    instruments: ['violin', 'dantranh', 'tabla', 'viola'], cast: { lead: ['violin'], vina: ['dantranh'], tanp: ['dantranh'], drums: ['tabla'] },
    vol: { violin: 1.3, dantranh: 0.9, tabla: 1.4, viola: 1 }, lead: { parts: ['kriti'], inst: 'violin', note: 'the sung line (a violin, as in Carnatic accompaniment, stands in for the voice)' },
    roles: [[['kriti', 'swaras'], 'Voice (violin)'], [['tanpura'], 'Tanpura (dan tranh)'], [['tabla'], 'Mridangam (tabla stands in)']], ranges: [[52, 90], [36, 72], [55, 72]], look: LOOK,
    build(R, piece, k) {
      const sa = r(R, [60, 62, 61]), sc = W.RAGA[piece], cyc = 8 * 4, lad = W.ladder(sa, sc, sa - 5, sa + 17);
      const line = (lo, n) => { const durs = W.cells(R, cyc * 2, [4, 4, 2, 2, 8, 6, 2]); const notes = W.walk(R, lad.filter(x => x >= lo), durs.length, { home: [sa, sa + 7] }); notes[notes.length - 1] = sa + (lo > sa ? 12 : 0); return [notes, durs]; };
      const P = line(sa - 3), A = line(sa + 5), Ch = line(sa - 5), nS = 1 + Math.round(k * 3);
      const sing = (ev, t, [n, d], g) => W.phrase(ev, t, n, d, 'lead', 'kriti', { vel: 0.62, shape: W.meend(R, 0.2 + 0.5 * g) });
      const sangati = ([n, d], g) => [n.map((m, i) => i % 3 === 1 && R() < g ? lad[Math.max(0, Math.min(lad.length - 1, idx(lad, m) + r(R, [1, -1])))] : m), d];   // each repeat moves some notes and ornaments more (gamaka grows with g)
      const sec = (label, src, reps) => [label, 2 * reps, (ev, L) => { let t = 0; for (let q = 0; q < reps; q++) { const v = q ? sangati(src, Math.min(1, 0.2 + q * 0.25 * (0.5 + k))) : src; sing(ev, t, v, q / reps); t += cyc * 2; } W.tala(ev, 0, 'adi', reps * 2, 4, { R, density: 0.25 + 0.2 * k }); drone(ev, 0, L, sa - 12, 'tanp'); }];
      const swaras = ['Kalpana swaras', 4, (ev, L) => { const n = W.walk(R, lad, 48, { home: [sa] }); W.phrase(ev, 0, n, W.cells(R, L - 16, [1, 1, 2, 2, 1]), 'lead', 'swaras', { vel: 0.58, accent: 4 }); W.tihai(ev, L, [sa + 7, sa + 4, sa], [2, 2, 4], 2, 'lead', 'swaras'); W.tala(ev, 0, 'adi', 4, 4, { R, density: 0.5 }); drone(ev, 0, L, sa - 12, 'tanp'); }];
      return { title: r(R, ['Endaro', 'Nidhi', 'Samaja', 'Rama', 'Bantu', 'Nagumomu', 'Sobhillu', 'Marugelara']) + ' ' + r(R, ['Mahanubhavulu', 'Chala Sukhama', 'Varagamana', 'Nannu Palimpa', 'Reethi', 'Saptaswara', 'O Raghava']), keyPc: sa % 12, minor: false, beats: 8, sub: 4, tempo: 70 + Math.round(R() * 16),
        secs: W.secs([['Alapana', 4, (ev, L) => { alap(R, ev, 0, L, sa, sc, 'lead', 'kriti', { span: 8 }); drone(ev, 0, L, sa - 12, 'tanp'); }], sec('Pallavi', P, nS + 1), sec('Anupallavi', A, nS), sec('Charanam', Ch, nS), swaras, sec('Pallavi', P, 1)], 8, 4, W.field(sa, sc)) };
    } });

  // ── Muthuswami Dikshitar: slow (chowka kala) kritis on the veena, heavy gamakas, a madhyama kala passage at double speed ──
  W.def({ cls: 'DikshitarScore', name: 'algodikshitar', salt: 0xd15c, seed: 1775, idea: 'slow, weighty kritis (chowka kala) on the veena with deep gamakas on nearly every note, closing each section with a madhyama kala passage at double speed.',
    describeAll: 'Slow kritis in several ragas', pieces: { mayamalavagowla: 'Mayamalavagowla, rupaka tala', kalyani: 'Kalyani, adi tala', shanmukhapriya: 'Shanmukhapriya, adi tala' },
    knob: { key: 'gamaka', label: 'Gamaka', info: 'How deeply the notes are shaken and slid into (on the veena, here a dan tranh).', def: 70 },
    instruments: ['dantranh', 'violin', 'tabla'], cast: { lead: ['dantranh'], voice: ['violin'], tanp: ['dantranh'], drums: ['tabla'] }, vol: { dantranh: 1.1, violin: 1.1, tabla: 1.2 },
    lead: { parts: ['veena', 'sahitya'], inst: 'dantranh', note: 'the veena (a dan tranh stands in) and the sung line (violin)' },
    roles: [[['veena'], 'Veena (dan tranh)'], [['sahitya'], 'Voice (violin)'], [['tanpura'], 'Tanpura'], [['tabla'], 'Mridangam (tabla stands in)']], ranges: [[48, 86], [55, 86], [36, 70], [55, 72]], look: Object.assign({}, LOOK, { paper: '#20140a' }),
    build(R, piece, k) {
      const sa = r(R, [57, 59, 60]), sc = W.RAGA[piece], tl = piece === 'mayamalavagowla' ? 'rupak' : 'adi', T = W.TALA[tl], cyc = T.beats * 4, lad = W.ladder(sa, sc, sa - 7, sa + 17);
      const gam = (i, m, d) => d >= 4 && R() < 0.3 + 0.6 * k ? r(R, ['gl+1:-1', 'gl+2:-2', 'gl-1:+1', 'gl+1']) : undefined;
      const slow = (ev, L, hi) => { const durs = W.cells(R, L, [8, 8, 4, 12, 4]); const n = W.walk(R, lad.filter(x => x >= (hi ? sa + 2 : sa - 7)), durs.length, { home: [sa, sa + 7], pull: 0.35 }); W.phrase(ev, 0, n, durs, 'lead', 'veena', { vel: 0.6, shape: gam }); W.phrase(ev, 0, n.map(x => x + 12), durs, 'voice', 'sahitya', { vel: 0.5, shape: gam }); };
      const madhyama = (ev, L) => { const t0 = L - cyc; const n = W.walk(R, lad, cyc / 2, { home: [sa] }); n[n.length - 1] = sa; W.phrase(ev, t0, n, [2], 'lead', 'veena', { vel: 0.6, accent: 4 }); W.phrase(ev, t0, n.map(x => x + 12), [2], 'voice', 'sahitya', { vel: 0.5 }); };
      const sec = (label, cycles, hi) => [label, cycles, (ev, L) => { slow(ev, L - cyc, hi); madhyama(ev, L); W.tala(ev, 0, tl, cycles, 4, { R, density: 0.15 }); drone(ev, 0, L, sa - 12, 'tanp', 7, 12); }];
      return { title: r(R, ['Vatapi', 'Sri Subramanyaya', 'Meenakshi', 'Akshaya', 'Balagopala', 'Kamalamba', 'Sri Nathadi']) + ' ' + r(R, ['Ganapatim', 'Namaste', 'Memudam', 'Linga', 'Navavarana', 'Guruguha']), keyPc: sa % 12, minor: false, beats: T.beats, sub: 4, tempo: 52 + Math.round(R() * 10),
        secs: W.secs([['Alapana', 3, (ev, L) => { alap(R, ev, 0, L, sa, sc, 'lead', 'veena', { span: 10, meend: 0.7, durs: [8, 12, 16, 6] }); drone(ev, 0, L, sa - 12, 'tanp', 7, 12); }], sec('Pallavi', 4), sec('Anupallavi', 4, true), sec('Samashti charanam', 4)], T.beats, 4, W.field(sa, sc)) };
    } });

  // ── Ravi Shankar: alap, jor, jhala, gat with tabla; and the meeting of East and West ──
  W.def({ cls: 'ShankarScore', name: 'algoshankar', salt: 0x5a17, seed: 1920, idea: 'the full raga performance (alap, jor, jhala, a gat in teental with tabla, tans, tihais) and its meeting with Western ensembles.',
    describeAll: 'Raga performances and East–West pieces', pieces: { yaman: 'Raga Yaman, alap to gat', kafi: 'Raga Kafi, alap to gat', jog: 'Raga Jog, gat', eastwest: 'East meets West (with flute and strings)' },
    knob: { key: 'laya', label: 'Laya', info: 'How fast the performance climbs: longer alap and slower gat, or a quicker rise into jhala and fast tans.', def: 50, sig: true },
    instruments: ['dantranh', 'tabla', 'flute', 'vlns', 'vcs', 'violin'], cast: { lead: ['dantranh'], chik: ['dantranh'], tanp: ['dantranh'], drums: ['tabla'], flute: ['flute'], str: ['vlns'], low: ['vcs'] },
    vol: { dantranh: 1.1, tabla: 1.4, flute: 1, vlns: 0.5, vcs: 0.6, violin: 1 }, lead: { parts: ['sitar'], inst: 'dantranh', note: 'the sitar (a dan tranh stands in)' },
    roles: [[['sitar'], 'Sitar (dan tranh)'], [['chikari', 'tanpura'], 'Chikari and tanpura'], [['flute', 'strings'], 'Flute and strings'], [['tabla'], 'Tabla']], ranges: STD_RANGES.concat([[55, 72]]), look: LOOK,
    build(R, piece, k) {
      const ew = piece === 'eastwest', raga = ew ? r(R, ['yaman', 'kirwani', 'jog']) : piece, sc = W.RAGA[raga], sa = r(R, [61, 62, 60]), cyc = 64;
      const tab = (ev, cycles, d) => W.tala(ev, 0, 'teental', cycles, 4, { R, density: d });
      const plan = [];
      if (piece !== 'jog') plan.push(['Alap', Math.round(4 + 3 * (1 - k)), (ev, L) => { alap(R, ev, 0, L, sa, sc, 'lead', 'sitar'); drone(ev, 0, L, sa - 12, 'tanp'); if (ew) W.phrase(ev, L / 2, W.walk(R, W.ladder(sa, sc, sa + 5, sa + 24), 8, {}), [8], 'flute', 'flute', { vel: 0.45 }); }],
        ['Jor', 3, (ev, L) => { jor(R, ev, 0, L, sa, sc, 'lead', 'chik', 'sitar'); drone(ev, 0, L, sa - 12, 'tanp'); }], ['Jhala', 2, (ev, L) => { jor(R, ev, 0, L, sa, sc, 'lead', 'chik', 'sitar', true); }]);
      plan.push(['Gat in teental', Math.round(6 + 4 * k), (ev, L) => { gat(R, ev, 0, L / cyc, 'teental', sa, sc, 'lead', 'sitar', { tan: 0.3 + 0.4 * k }); tab(ev, L / cyc, 0.25 + 0.3 * k); if (ew) { const lad = W.ladder(sa, sc, sa - 12, sa + 12); for (let c = 0; c < L / cyc; c += 2) { [0, 4, 7].forEach(x => ev.push([c * cyc, 'str', fold(sa + x, [60, 76]), cyc * 2, 0.3, 'strings', 'swell'])); ev.push([c * cyc, 'low', sa - 12, cyc * 2, 0.3, 'strings', 'swell']); } } }],
        ['Drut and tihai', 3, (ev, L) => { gat(R, ev, 0, L / cyc, 'teental', sa, sc, 'lead', 'sitar', { tan: 0.8, cells: [1, 1, 2, 2, 1, 1] }); tab(ev, L / cyc, 0.6); if (ew) W.phrase(ev, 0, W.walk(R, W.ladder(sa, sc, sa + 5, sa + 24), 40, {}), [2, 2, 4], 'flute', 'flute', { vel: 0.5 }); }]);
      return { title: 'Raga ' + raga[0].toUpperCase() + raga.slice(1) + (ew ? ', East and West' : ''), keyPc: sa % 12, minor: false, beats: 16, sub: 4, tempo: ew ? 92 : 80 + Math.round(30 * k), secs: W.secs(plan, 16, 4, W.field(sa, sc)) };
    } });

  // ── Allauddin Khan: the sarod's gat and the sawal-jawab with tabla; the Maihar band ──
  W.def({ cls: 'AllauddinScore', name: 'algoallauddin', salt: 0xa11a, seed: 1862, idea: 'the sarod in jhaptal with sawal-jawab (the sarod asks, the tabla answers) and fierce jhala; and the Maihar band, his orchestra of Indian and Western instruments playing a raga in unison and canon.',
    describeAll: 'Sarod recitals and the Maihar band', pieces: { sarod: 'Sarod in jhaptal', band: 'The Maihar band' },
    knob: { key: 'jawab', label: 'Sawal-jawab', info: 'How much of the gat becomes question and answer between the sarod and the drums.', def: 60 },
    instruments: ['dantranh', 'tabla', 'vlns', 'vcs', 'accordion', 'glass', 'flute', 'piano'], cast: { lead: ['dantranh'], chik: ['dantranh'], tanp: ['dantranh'], drums: ['tabla'], str: ['vlns'], low: ['vcs'], harm: ['accordion'], jal: ['glass'], flute: ['flute'] },
    vol: { dantranh: 1.1, tabla: 1.4, vlns: 0.55, vcs: 0.6, accordion: 0.7, glass: 0.8, flute: 1, piano: 0.8 }, lead: { parts: ['sarod', 'band'], inst: 'dantranh', note: 'the sarod (a dan tranh stands in) and the band\'s tune' },
    roles: [[['sarod', 'band'], 'Sarod and band tune'], [['chikari', 'tanpura'], 'Chikari and tanpura'], [['strings', 'harmonium', 'jaltarang'], 'Maihar band'], [['tabla', 'answer'], 'Tabla (darbuka)']], ranges: STD_RANGES.concat([[55, 72]]), look: LOOK,
    build(R, piece, k) {
      const sa = r(R, [59, 60, 62]), raga = r(R, ['malkauns', 'bhupali', 'yaman', 'desh']), sc = W.RAGA[raga], cyc = 40;
      if (piece === 'band') {
        const lad = W.ladder(sa, sc, sa - 5, sa + 17), durs = W.cells(R, cyc * 2, [4, 4, 2, 2, 8]), tune = W.walk(R, lad, durs.length, { home: [sa, sa + 7] });
        const play = (ev, who, part, tr, d) => W.phrase(ev, d || 0, tune.map(x => x + tr), durs, who, part, { vel: 0.55 });
        return { title: 'Maihar Band: Raga ' + raga, keyPc: sa % 12, minor: false, beats: 10, sub: 4, tempo: 100,
          secs: W.secs([['Harmonium and drone', 2, (ev, L) => { play(ev, 'harm', 'harmonium', 0); drone(ev, 0, L, sa - 12, 'tanp'); }], ['Strings in unison', 2, (ev, L) => { play(ev, 'str', 'strings', 0); play(ev, 'low', 'strings', -12); W.tala(ev, 0, 'jhaptal', 2, 4, { R }); }],
            ['Canon', 4, (ev, L) => { play(ev, 'str', 'strings', 0); play(ev, 'flute', 'band', 12, cyc / 2); play(ev, 'jal', 'jaltarang', 12, cyc); play(ev, 'low', 'strings', -12, cyc * 1.5); W.tala(ev, 0, 'jhaptal', 4, 4, { R, density: 0.4 }); drone(ev, 0, L, sa - 12, 'tanp'); }],
            ['Tutti', 2, (ev, L) => { ['str', 'flute', 'harm', 'jal'].forEach((w, i) => play(ev, w, w === 'harm' ? 'harmonium' : w === 'jal' ? 'jaltarang' : w === 'flute' ? 'band' : 'strings', i === 1 || i === 3 ? 12 : 0)); play(ev, 'low', 'strings', -12); W.tala(ev, 0, 'jhaptal', 2, 4, { R, density: 0.6 }); }]], 10, 4, W.field(sa, sc)) };
      }
      return { title: 'Raga ' + raga[0].toUpperCase() + raga.slice(1) + ' on sarod', keyPc: sa % 12, minor: false, beats: 10, sub: 4, tempo: 96,
        secs: W.secs([['Alap', 4, (ev, L) => { alap(R, ev, 0, L, sa, sc, 'lead', 'sarod', { durs: [4, 6, 8, 3], meend: 0.65 }); drone(ev, 0, L, sa - 12, 'tanp'); }], ['Jor', 3, (ev, L) => jor(R, ev, 0, L, sa, sc, 'lead', 'chik', 'sarod')],
          ['Gat in jhaptal', 6, (ev, L) => { gat(R, ev, 0, 6, 'jhaptal', sa, sc, 'lead', 'sarod', { tan: 0.4 }); W.tala(ev, 0, 'jhaptal', 6, 4, { R, density: 0.3 }); }],
          ['Sawal-jawab', 6, (ev, L) => { const lad = W.ladder(sa, sc, sa - 5, sa + 17); for (let c = 0; c < 6; c++) { const half = cyc / 2, q = W.walk(R, lad, 8, {}), len = Math.round(half * (1 - 0.4 * k * (c / 6))); W.phrase(ev, c * cyc, q, W.cells(R, len, [2, 2, 1, 1, 4]), 'lead', 'sarod', { vel: 0.66 }); for (let t = c * cyc + half; t < (c + 1) * cyc - 2; t += r(R, [1, 1, 2])) ev.push([t, 'drums', r(R, [60, 61, 62, 63, 64]), 1, 0.55, 'answer']); ev.push([c * cyc, 'drums', 60, 1, 0.8, 'tabla']); } }],
          ['Jhala and tihai', 3, (ev, L) => { jor(R, ev, 0, L - 16, sa, sc, 'lead', 'chik', 'sarod', true); W.tihai(ev, L, [sa + 7, sa + 3, sa], [1, 1, 2], 1, 'lead', 'sarod'); W.tala(ev, 0, 'jhaptal', 3, 4, { R, density: 0.7 }); }]], 10, 4, W.field(sa, sc)) };
    } });

  // ── Vilayat Khan: gayaki ang, the sitar singing like a khayal voice: long meend, few frets, vocal phrasing ──
  W.def({ cls: 'VilayatScore', name: 'algovilayat', salt: 0x5117, seed: 1928, idea: 'gayaki ang: the sitar phrased like a khayal singer, with long glides pulled across several notes on one fret, breath-like pauses, a slow vilambit gat and fast taans.',
    describeAll: 'Khayal-style sitar in several ragas', pieces: { darbari: 'Darbari Kanada', yaman: 'Yaman', bhairavi: 'Bhairavi' },
    knob: { key: 'gayaki', label: 'Gayaki', info: 'How far each glide is pulled (how many notes in one stroke) and how long the vocal phrases breathe.', def: 70 },
    instruments: ['dantranh', 'tabla', 'accordion'], cast: { lead: ['dantranh'], chik: ['dantranh'], tanp: ['dantranh'], drums: ['tabla'], harm: ['accordion'] }, vol: { dantranh: 1.15, tabla: 1.3, accordion: 0.5 },
    lead: { parts: ['sitar'], inst: 'dantranh', note: 'the sitar (a dan tranh stands in)' }, roles: [[['sitar'], 'Sitar (dan tranh)'], [['chikari', 'tanpura'], 'Chikari and tanpura'], [['tabla'], 'Tabla (darbuka)']], ranges: [[48, 90], [36, 76], [55, 72]], look: LOOK,
    build(R, piece, k) {
      const sa = r(R, [60, 61, 62]), sc = W.RAGA[piece], lad = W.ladder(sa, sc, sa - 7, sa + 17), cyc = 64;
      const sing = (ev, t0, L) => { let t = t0, i = idx(lad, sa); while (t < t0 + L - 6) { const d = r(R, [8, 12, 6, 16]), j = Math.max(0, Math.min(lad.length - 1, i + r(R, [-3, -2, 2, 3, 1, -1]))), span = lad[j] - lad[i];
          ev.push([t, 'lead', lad[i], d, 0.6, 'sitar', Math.abs(span) >= 2 && R() < 0.4 + 0.5 * k ? 'gs' + (span > 0 ? '+' : '') + span.toFixed(1) : 'gl+1:-1']); i = j; t += d + (R() < 0.3 ? r(R, [2, 4]) : 0); } };
      return { title: 'Raga ' + piece[0].toUpperCase() + piece.slice(1), keyPc: sa % 12, minor: false, beats: 16, sub: 4, tempo: 40,
        secs: W.secs([['Alap', 4, (ev, L) => { sing(ev, 0, L); drone(ev, 0, L, sa - 12, 'tanp', 7, 12); }],
          ['Vilambit gat', 4, (ev, L) => { sing(ev, 0, L); W.tala(ev, 0, 'teental', 4, 4, { R, density: 0.1, vel: 0.5 }); drone(ev, 0, L, sa - 12, 'tanp', 7, 12); }],
          ['Drut gat', 6, (ev, L) => { gat(R, ev, 0, 6, 'teental', sa, sc, 'lead', 'sitar', { tan: 0.6 }); W.tala(ev, 0, 'teental', 6, 4, { R, density: 0.45 }); }, { tf: 2.6 }],
          ['Jhala', 2, (ev, L) => jor(R, ev, 0, L, sa, sc, 'lead', 'chik', 'sitar', true), { tf: 2.6 }]], 16, 4, W.field(sa, sc)) };
    } });

  // ── Tansen: dhrupad, the old court style: slow nom-tom alap, then a composition in chautal with the pakhawaj ──
  W.def({ cls: 'TansenScore', name: 'algotansen', salt: 0x7a45, seed: 1500, idea: 'dhrupad: a long, grave alap on syllables (nom-tom) that slowly finds a pulse, then a composition in chautal (12 beats) with the barrel drum, sung in rhythmic layers (layakari).',
    describeAll: 'Dhrupad in the ragas he is credited with', pieces: { darbari: 'Darbari Kanada', todi: 'Miyan ki Todi', malkauns: 'Malkauns' },
    knob: { key: 'laya', label: 'Layakari', info: 'How many times the composition is doubled and tripled in speed against the steady tala.', def: 50 },
    instruments: ['cello', 'dantranh', 'hand'], cast: { lead: ['cello'], veena: ['dantranh'], tanp: ['dantranh'], drums: ['hand'] }, vol: { cello: 1.3, dantranh: 1, hand: 1.4 },
    lead: { parts: ['dhrupad'], inst: 'cello', note: 'the singer (a cello stands in) and the rudra veena (dan tranh)' }, roles: [[['dhrupad'], 'Voice (cello)'], [['veena', 'tanpura'], 'Rudra veena and tanpura'], [['tabla'], 'Pakhawaj (frame drum)']], ranges: [[40, 72], [36, 72], [55, 72]],
    look: Object.assign({}, LOOK, { paper: '#120d08' }),
    build(R, piece, k) {
      const sa = r(R, [48, 50, 47]), sc = W.RAGA[piece], cyc = 48, lad = W.ladder(sa, sc, sa - 5, sa + 15);
      const pakh = (ev, cycles) => { for (let c = 0; c < cycles; c++) W.TALA.chautal.bols.forEach((b, i) => ev.push([c * cyc + i * 4, 'drums', b.startsWith('dh') || b === 'ge' ? 65 : r(R, [67, 66, 69]), 1, i === 0 ? 0.8 : 0.5, 'tabla'])); };
      const durs = W.cells(R, cyc * 2, [4, 4, 8, 4, 4, 8, 12]), comp = W.walk(R, lad, durs.length, { home: [sa, sa + 7], pull: 0.35 });
      const lay = (ev, f, t0, n) => { let t = t0; for (let q = 0; q < n; q++) t = W.phrase(ev, t, comp, durs.map(d => d / f), 'lead', 'dhrupad', { vel: 0.6 }); };
      return { title: 'Dhrupad in ' + piece[0].toUpperCase() + piece.slice(1), keyPc: sa % 12, minor: piece !== 'malkauns', beats: 12, sub: 4, tempo: 54,
        secs: W.secs([['Alap: nom-tom', 5, (ev, L) => { alap(R, ev, 0, L, sa, sc, 'lead', 'dhrupad', { durs: [12, 16, 8, 20], span: 7 }); alap(R, ev, 6, L - 8, sa + 12, sc, 'veena', 'veena', { durs: [16, 24], span: 4, vel: 0.35 }); drone(ev, 0, L, sa, 'tanp', 7, 16); }],
          ['Jor: the pulse appears', 3, (ev, L) => { jor(R, ev, 0, L, sa, sc, 'lead', 'veena', 'dhrupad'); drone(ev, 0, L, sa, 'tanp', 7, 16); }],
          ['Composition in chautal', 4, (ev, L) => { lay(ev, 1, 0, 2); pakh(ev, 4); drone(ev, 0, L, sa, 'tanp', 7, 16); }],
          ['Layakari', 4, (ev, L) => { lay(ev, 1, 0, 1); lay(ev, 2 + Math.round(k), cyc * 2, k > 0.5 ? 3 : 2); pakh(ev, 4); drone(ev, 0, L, sa, 'tanp', 7, 16); }]], 12, 4, W.field(sa, sc)) };
    } });

  // ── M. Balamuralikrishna: new ragas of three and four notes, unusual talas ──
  W.def({ cls: 'BalamuraliScore', name: 'algobalamurali', salt: 0xba1a, seed: 1930, idea: 'compositions in the ragas he invented with only three or four notes (Lavangi, Mahati, Sarvashri, Ganapati), in talas of five and seven, on viola (an instrument he played) with mridangam.',
    describeAll: 'His few-note ragas', pieces: { lavangi: 'Lavangi (four notes)', mahati: 'Mahati (four notes)', sarvashri: 'Sarvashri (three notes)', ganapati: 'Ganapati (three notes)' },
    knob: { key: 'tala', label: 'Odd tala', info: 'How much of the piece is in khanda chapu (5) and misra chapu (7) rather than adi (8).', def: 60, sig: true },
    instruments: ['viola', 'violin', 'dantranh', 'tabla'], cast: { lead: ['viola'], echo: ['violin'], tanp: ['dantranh'], drums: ['tabla'] }, vol: { viola: 1.3, violin: 0.9, dantranh: 0.9, tabla: 1.3 },
    lead: { parts: ['viola'], inst: 'viola', note: 'the viola' }, roles: [[['viola'], 'Viola'], [['echo'], 'Violin'], [['tanpura'], 'Tanpura'], [['tabla'], 'Mridangam (tabla stands in)']], ranges: [[48, 84], [55, 90], [36, 72], [55, 72]], look: LOOK,
    build(R, piece, k) {
      const sa = r(R, [55, 57, 58]), sc = W.RAGA[piece], talas = k > 0.6 ? ['khandachapu', 'misrachapu'] : k > 0.25 ? ['khandachapu', 'adi'] : ['adi'], tl = r(R, talas), T = W.TALA[tl], cyc = T.beats * 4, lad = W.ladder(sa, sc, sa - 5, sa + 19);
      const theme = W.cells(R, cyc * 2, [2, 2, 4, 1, 1, 2]), notes = W.walk(R, lad, theme.length, { home: [sa], steps: [-1, 1, 2, -2, 1, -1, 0] });
      return { title: r(R, ['Omkara', 'Thillana', 'Varnam', 'Kriti']) + ' in ' + piece[0].toUpperCase() + piece.slice(1), keyPc: sa % 12, minor: false, beats: T.beats, sub: 4, tempo: 84,
        secs: W.secs([['Alapana', 3, (ev, L) => { alap(R, ev, 0, L, sa, sc, 'lead', 'viola', { span: 8 }); drone(ev, 0, L, sa - 12, 'tanp'); }],
          ['Theme in ' + tl, 6, (ev, L) => { for (let c = 0; c < 3; c++) { W.phrase(ev, c * cyc * 2, notes, theme, 'lead', 'viola', { vel: 0.62, shape: W.meend(R, 0.4) }); if (c) W.phrase(ev, c * cyc * 2 + cyc / 2, notes.map(x => x + 12), theme, 'echo', 'echo', { vel: 0.4 }); } W.tala(ev, 0, tl, 6, 4, { R, density: 0.3 }); drone(ev, 0, L, sa - 12, 'tanp'); }],
          ['Swaras and tihai', 4, (ev, L) => { W.phrase(ev, 0, W.walk(R, lad, 60, { home: [sa] }), W.cells(R, L - 20, [1, 1, 2]), 'lead', 'viola', { vel: 0.6, accent: T.beats }); W.tihai(ev, L, notes.slice(-3), [2, 2, 4], 2, 'lead', 'viola'); W.tala(ev, 0, tl, 4, 4, { R, density: 0.55 }); }]], T.beats, 4, W.field(sa, sc)) };
    } });

  // ── Zakir Hussain: tabla solo over a lehra: peshkar, kayda and its variations, rela, chakradar tihai ──
  W.def({ cls: 'ZakirScore', name: 'algozakir', salt: 0x2a41, seed: 1951, idea: 'a tabla solo over a repeating melody (lehra): peshkar, a kayda theme and its permutations, a fast rela, and a chakradar tihai that lands on sam; or a world percussion ensemble.',
    describeAll: 'Tabla solos and percussion ensembles', pieces: { solo: 'Tabla solo in teental', ensemble: 'Percussion ensemble' },
    knob: { key: 'laya', label: 'Laya', info: 'How fast the solo climbs, and how dense the relas get.', def: 60 },
    instruments: ['tabla', 'accordion', 'dantranh', 'objects'], cast: { drums: ['tabla'], lehra: ['accordion'], tanp: ['dantranh'], obj: ['objects'] }, vol: { tabla: 1.6, accordion: 0.45, dantranh: 0.7, objects: 0.6 },
    lead: { parts: ['tabla'], inst: 'tabla', note: 'the drums' }, roles: [[['tabla', 'kayda'], 'Tabla'], [['lehra'], 'Lehra (accordion for harmonium)'], [['bells'], 'Bells']], ranges: [[55, 77], [48, 80], [36, 60]], look: Object.assign({}, LOOK, { paper: '#161008' }),
    build(R, piece, k) {
      const sa = r(R, [60, 62]), sc = W.RAGA.kafi, cyc = 64, lad = W.ladder(sa, sc, sa - 5, sa + 12);
      const lehra = (ev, cycles) => { const durs = W.cells(R, cyc, [4, 4, 8, 4]), n = W.walk(R, lad, durs.length, { home: [sa] }); for (let c = 0; c < cycles; c++) W.phrase(ev, c * cyc, n, durs, 'lehra', 'lehra', { vel: 0.4 }); };
      const kayda = (ev, t0, cycles, speed) => { const theme = Array.from({ length: 8 }, () => r(R, [60, 61, 62, 63, 64, 65])); const unit = 4 / speed;
        for (let c = 0; c < cycles; c++) { const perm = c === 0 ? theme : c % 2 ? theme.slice(4).concat(theme.slice(0, 4)) : theme.map((x, i) => i % 3 === c % 3 ? r(R, [63, 64]) : x); let t = t0 + c * cyc;
          while (t < t0 + (c + 1) * cyc - 1e-6) for (const b of perm) { if (t >= t0 + (c + 1) * cyc - 1e-6) break; ev.push([t, 'drums', b, 1, b === 60 ? 0.75 : 0.55, 'kayda']); t += unit; } } };
      if (piece === 'ensemble') {
        return { title: 'Planet Drum ' + r(R, ['Suite', 'Mela', 'Circle']), keyPc: sa % 12, minor: false, beats: 16, sub: 4, tempo: 108,
          secs: W.secs([['Bells and drone', 2, (ev, L) => { drone(ev, 0, L, sa - 12, 'tanp'); for (let t = 0; t < L; t += r(R, [8, 12, 16])) ev.push([t, 'drums', r(R, [73, 74, 75, 72]), 1, 0.5, 'bells']); }],
            ['Cycles', 4, (ev, L) => { W.tala(ev, 0, 'teental', 4, 4, { R, density: 0.5 }); const eu = K.euclid(7, 16); for (let t = 0; t < L; t++) if (eu[t % 16]) ev.push([t, 'drums', r(R, [70, 71]), 1, 0.55, 'tabla']); for (let t = 0; t < L; t += 8) ev.push([t, 'drums', 65, 1, 0.7, 'tabla']); }],
            ['Rela', 3, (ev, L) => { kayda(ev, 0, 3, 4); W.tala(ev, 0, 'teental', 3, 4, { R, density: 0.2 }); }], ['Tihai', 1, (ev, L) => { W.tihai(ev, L, [60, 63, 64, 60], [1, 1, 1, 2], 2, 'drums', 'tabla'); ev.push([L - 1, 'drums', 76, 1, 0.8, 'bells']); }]], 16, 4, W.field(sa, sc)) };
      }
      return { title: 'Tabla solo in teental', keyPc: sa % 12, minor: false, beats: 16, sub: 4, tempo: 76 + Math.round(30 * k),
        secs: W.secs([['Peshkar', 3, (ev, L) => { lehra(ev, 3); W.tala(ev, 0, 'teental', 3, 4, { R, density: 0.35 }); }], ['Kayda and variations', 5, (ev, L) => { lehra(ev, 5); kayda(ev, 0, 5, 2); }],
          ['Rela', 4, (ev, L) => { lehra(ev, 4); kayda(ev, 0, 4, 3 + Math.round(k)); }, { tf: 1 + 0.3 * k }], ['Chakradar tihai', 2, (ev, L) => { lehra(ev, 2); const ph = [60, 63, 64, 61, 60]; for (let q = 0; q < 3; q++) W.tihai(ev, L - (2 - q) * 22, ph, [1, 1, 1, 1, 2], 1, 'drums', 'tabla'); }]], 16, 4, W.field(sa, sc)) };
    } });

  // ── Shakti: Indian-jazz: fast unison lines in odd meters, acoustic guitar and violin, konnakol, tabla and ghatam ──
  W.def({ cls: 'ShaktiScore', name: 'algoshakti', salt: 0x5a47, seed: 1975, idea: 'acoustic guitar and violin racing through long unison lines in odd meters (7, 9, 11) over tabla and ghatam, trading solos, then a konnakol-like rhythmic climax.',
    describeAll: 'Unison flights and ballads', pieces: { joy: 'Fast, in seven', mind: 'Faster, in eleven', lotus: 'A slow raga ballad' },
    knob: { key: 'unison', label: 'Unison', info: 'How much of the piece the guitar and violin play together, note for note, rather than trading.', def: 60 },
    instruments: ['acgtr', 'violin', 'tabla', 'dantranh'], cast: { gtr: ['acgtr'], vln: ['violin'], drums: ['tabla'], tanp: ['dantranh'] }, vol: { acgtr: 0.9, violin: 1.3, tabla: 1.4, dantranh: 0.8 },
    lead: { parts: ['guitar', 'violin'], inst: 'violin', note: 'the guitar and violin' }, roles: [[['guitar'], 'Acoustic guitar'], [['violin'], 'Violin'], [['tanpura'], 'Drone'], [['tabla'], 'Tabla and ghatam (slit drum)']], ranges: [[45, 88], [55, 96], [36, 72], [55, 72]],
    look: { paper: '#0e1a1a', line: 'rgba(160,240,230,.12)', ink: '#e6fbf8', ink2: 'rgba(230,251,248,.55)', accent: '#ffb347', inks: ['#ffb347', '#6fe3d4', '#e0e0e0', '#ff6f61'] },
    build(R, piece, k) {
      const sa = r(R, [57, 62, 64]), sc = W.RAGA[r(R, ['kirwani', 'charukesi', 'hamsadhwani', 'jog'])], meter = piece === 'mind' ? 11 : piece === 'joy' ? 7 : 8, cyc = meter * 4, lad = W.ladder(sa, sc, sa - 7, sa + 19);
      const groupings = { 7: [2, 2, 3], 11: [3, 3, 2, 3], 8: [3, 3, 2] }[meter];
      const perc = (ev, n, d) => { for (let c = 0; c < n; c++) { let t = c * cyc; groupings.forEach((g, i) => { ev.push([t, 'drums', i === 0 ? 60 : 61, 1, i === 0 ? 0.8 : 0.6, 'tabla']); for (let q = 1; q < g * 2; q++) if (R() < d) ev.push([t + q * 2, 'drums', r(R, [62, 63, 64, 70, 71]), 1, 0.45, 'tabla']); t += g * 4; }); } };
      const line = n => { const notes = W.walk(R, lad, n, { steps: [1, 1, -1, 2, -2, 1, -1, 3] }); return notes; };
      const flight = (ev, cycles, uni) => { const n = line(cycles * meter * 2); W.phrase(ev, 0, n, [2], 'vln', 'violin', { vel: 0.6, accent: 4 }); if (uni) W.phrase(ev, 0, n.map(x => x - 12), [2], 'gtr', 'guitar', { vel: 0.55, accent: 4 }); };
      if (piece === 'lotus') return { title: r(R, ['Lotus Feet', 'Isis', 'Two Sisters']), keyPc: sa % 12, minor: false, beats: 8, sub: 4, tempo: 60,
        secs: W.secs([['Alap', 4, (ev, L) => { alap(R, ev, 0, L, sa + 12, sc, 'vln', 'violin'); drone(ev, 0, L, sa - 12, 'tanp'); }], ['Guitar answers', 4, (ev, L) => { alap(R, ev, 0, L, sa, sc, 'gtr', 'guitar', { durs: [4, 6, 2, 8] }); drone(ev, 0, L, sa - 12, 'tanp'); perc(ev, 4, 0.1); }], ['Together', 4, (ev, L) => { alap(R, ev, 0, L, sa + 12, sc, 'vln', 'violin'); alap(R, ev, 2, L - 2, sa, sc, 'gtr', 'guitar', { durs: [4, 6, 8] }); drone(ev, 0, L, sa - 12, 'tanp'); perc(ev, 4, 0.15); }]], 8, 4, W.field(sa, sc)) };
      return { title: r(R, ['Joy', 'La Danse du Bonheur', 'Mind Ruler', 'Kriti', 'Bridge of Sighs']), keyPc: sa % 12, minor: false, beats: meter, sub: 4, tempo: piece === 'mind' ? 168 : 150,
        secs: W.secs([['Head in unison', 4, (ev, L) => { flight(ev, 4, true); perc(ev, 4, 0.3); }], ['Violin solo', 6, (ev, L) => { flight(ev, 6, R() < k * 0.5); perc(ev, 6, 0.45); }],
          ['Guitar solo', 6, (ev, L) => { W.phrase(ev, 0, line(6 * meter * 2), [2], 'gtr', 'guitar', { vel: 0.6, accent: 4 }); perc(ev, 6, 0.45); }],
          ['Trading', 4, (ev, L) => { for (let c = 0; c < 4; c++) W.phrase(ev, c * cyc, line(meter * 2), [2], c % 2 ? 'gtr' : 'vln', c % 2 ? 'guitar' : 'violin', { vel: 0.62 }); perc(ev, 4, 0.5); }],
          ['Konnakol and unison coda', 4, (ev, L) => { perc(ev, 4, 0.9); flight(ev, 4, true); W.tihai(ev, L, [sa + 7, sa + 4, sa], [1, 1, 2], 1, 'vln', 'violin'); }]], meter, 4, W.field(sa, sc)) };
    } });

  // ── Charanjit Singh: Synthesizing: Ten Ragas to a Disco Beat (1982): a TB-303, a TR-808 and a Jupiter-8 playing ragas ──
  W.def({ cls: 'CharanjitScore', name: 'algocharanjit', salt: 0xc303, seed: 1982, idea: 'ragas played on a synthesizer over a drum machine\'s four-on-the-floor and a squelching, sliding acid bassline sequenced in the raga\'s notes, years before acid house.',
    describeAll: 'Ragas to a disco beat', pieces: { bhairavi: 'Raga Bhairavi', yaman: 'Raga Kalyan', todi: 'Raga Todi', malkauns: 'Raga Malkauns' },
    knob: { key: 'acid', label: 'Acid', info: 'How many of the bassline\'s steps slide and accent (the 303\'s squelch).', def: 60 },
    instruments: ['moog', 'edrums', 'lead', 'pad'], cast: { bass: ['moog'], beat: ['edrums'], lead: ['lead'], pad: ['pad'] }, vol: { moog: 0.9, edrums: 0.7, lead: 0.7, pad: 0.5 },
    lead: { parts: ['synth raga'], inst: 'lead', note: 'the synthesizer' }, roles: [[['synth raga'], 'Jupiter-8 (lead synth)'], [['pad'], 'Drone'], [['acid'], 'TB-303 (bass synth)'], [['808'], 'TR-808']], ranges: [[60, 92], [48, 72], [28, 52], [35, 46]],
    look: { paper: '#0a0a14', line: 'rgba(255,100,200,.14)', ink: '#ffe9f7', ink2: 'rgba(255,233,247,.55)', accent: '#ff4fa3', inks: ['#ff4fa3', '#4fd6ff', '#f9f871', '#bdbdbd'] },
    build(R, piece, k) {
      const sa = r(R, [57, 60, 62]), sc = W.RAGA[piece], lad = W.ladder(sa - 24, sc, sa - 26, sa - 7), mlad = W.ladder(sa, sc, sa, sa + 24);
      const seq = Array.from({ length: 16 }, () => R() < 0.8 ? lad[Math.floor(R() * lad.length)] : null), acc = seq.map(() => R() < 0.3 + 0.4 * k), slide = seq.map(() => R() < 0.2 + 0.5 * k);
      const bass = (ev, bars) => { for (let b = 0; b < bars; b++) seq.forEach((m, i) => { if (m !== null) ev.push([b * 16 + i, 'bass', m + (i === 8 && b % 4 === 3 ? 12 : 0), slide[i] ? 1.6 : 0.8, acc[i] ? 0.85 : 0.55, 'acid', slide[i] && seq[(i + 1) % 16] ? 'gl' + ((seq[(i + 1) % 16] - m) >= 0 ? '+' : '') + (seq[(i + 1) % 16] - m) : undefined]); }); };
      const beat = (ev, bars, full) => { for (let b = 0; b < bars; b++) for (let i = 0; i < 16; i++) { if (i % 4 === 0) ev.push([b * 16 + i, 'beat', 36, 1, 0.85, '808']); if (full && i % 8 === 4) ev.push([b * 16 + i, 'beat', 39, 1, 0.6, '808']); if (full && i % 2 === 0) ev.push([b * 16 + i, 'beat', i % 4 === 2 ? 46 : 42, 1, 0.35, '808']); } };
      const tune = (ev, bars) => { const durs = W.cells(R, bars * 16, [2, 2, 4, 1, 1, 6]), n = W.walk(R, mlad, durs.length, { home: [sa, sa + 12] }); W.phrase(ev, 0, n, durs, 'lead', 'synth raga', { vel: 0.6, shape: W.meend(R, 0.3) }); };
      return { title: 'Raga ' + { bhairavi: 'Bhairavi', yaman: 'Kalyan', todi: 'Todi', malkauns: 'Malkauns' }[piece], keyPc: sa % 12, minor: piece !== 'yaman', beats: 4, sub: 4, tempo: 120,
        secs: W.secs([['Drone and 808', 4, (ev, L) => { beat(ev, 4, false); ev.push([0, 'pad', sa - 12, L, 0.4, 'pad']); }], ['Acid bass', 8, (ev, L) => { beat(ev, 8, true); bass(ev, 8); }], ['Raga on top', 16, (ev, L) => { beat(ev, 16, true); bass(ev, 16); tune(ev, 16); }], ['Break', 4, (ev, L) => { bass(ev, 4); ev.push([0, 'pad', sa - 12, L, 0.4, 'pad']); }], ['Raga on top', 16, (ev, L) => { beat(ev, 16, true); bass(ev, 16); tune(ev, 16); }]], 4, 4, W.field(sa, sc)) };
    } });

  // ── Ilaiyaraaja: Carnatic melody with Western counterpoint ──
  W.def({ cls: 'IlaiyaraajaScore', name: 'algoilaiyaraaja', salt: 0x11a1, seed: 1976, idea: 'film songs where a Carnatic raga melody meets Western counterpoint: string fugues and Bach-like bass lines in the interludes, flute and veena answering, mridangam and bass guitar underneath.',
    describeAll: 'Songs and symphonic pieces', pieces: { song: 'Film song', symphonic: 'Symphonic (strings in counterpoint)' },
    knob: { key: 'counter', label: 'Counterpoint', info: 'How many independent lines the strings add under the raga melody in the interludes.', def: 60 },
    instruments: ['violin', 'vlns', 'vcs', 'flute', 'dantranh', 'tabla', 'ebass', 'acgtr'], cast: { lead: ['violin'], str: ['vlns'], low: ['vcs'], flute: ['flute'], vina: ['dantranh'], drums: ['tabla'], bass: ['ebass'], gtr: ['acgtr'] },
    vol: { violin: 1.3, vlns: 0.55, vcs: 0.6, flute: 1.1, dantranh: 0.9, tabla: 1.3, ebass: 0.2, acgtr: 0.4 }, lead: { parts: ['melody'], inst: 'violin', note: 'the sung melody (violin)' },
    roles: [[['melody'], 'Melody (violin)'], [['counterpoint', 'flute'], 'Strings and flute'], [['veena', 'guitar'], 'Veena and guitar'], [['bass'], 'Bass'], [['tabla'], 'Mridangam (tabla stands in)']], ranges: [[55, 92], [43, 90], [45, 86], [28, 52], [55, 72]], look: LOOK,
    build(R, piece, k) {
      const sa = r(R, [62, 60, 64]), raga = r(R, ['kalyani', 'kharaharapriya', 'mohanam', 'charukesi']), sc = W.RAGA[raga], f = W.field(sa, sc, [0, 4, 7]), lad = W.ladder(sa, sc, sa - 5, sa + 17);
      const durs = W.cells(R, 64, [4, 2, 2, 4, 8, 6, 2]), mel = W.walk(R, lad, durs.length, { home: [sa, sa + 7] });
      const voices = n => { const lines = []; for (let v = 0; v < n; v++) { const lo = sa - 12 - 7 * v + 12, l2 = W.ladder(sa, sc, lo - 5, lo + 12); lines.push(W.walk(R, l2, 32, { steps: [1, -1, 1, -1, 2, -2] })); } return lines; };
      const counter = (ev, bars, n) => { voices(n).forEach((ln, v) => W.phrase(ev, v * 4, ln.slice(0, (bars * 16 - v * 4) / 2), [2], v === 0 ? 'str' : 'low', 'counterpoint', { vel: 0.45 })); };
      const groove = (ev, bars) => { for (let b = 0; b < bars; b++) { [0, 6, 8, 12].forEach(s => ev.push([b * 16 + s, 'drums', s === 0 ? 60 : r(R, [61, 62, 63]), 1, 0.6, 'tabla'])); [0, 3, 8, 11].forEach((s, i) => ev.push([b * 16 + s, 'bass', fold(sa + [0, 7, 0, 5][i], [33, 48]), 2, 0.6, 'bass'])); } };
      const song = (ev, bars) => { W.phrase(ev, 0, mel, durs, 'lead', 'melody', { vel: 0.64, shape: W.meend(R, 0.35) }); if (bars > 4) W.phrase(ev, 64, mel, durs, 'lead', 'melody', { vel: 0.66, shape: W.meend(R, 0.35) }); };
      if (piece === 'symphonic') return { title: r(R, ['How to Name It', 'Nothing But Wind', 'Thiruvasagam']) + ' ' + r(R, ['I', 'II', 'III']), keyPc: sa % 12, minor: false, beats: 4, sub: 4, tempo: 92,
        secs: W.secs([['Raga on violin', 4, (ev, L) => { alap(R, ev, 0, L, sa + 12, sc, 'lead', 'melody'); }], ['Fugue', 8, (ev, L) => counter(ev, 8, 2 + Math.round(2 * k))], ['Raga over the fugue', 8, (ev, L) => { counter(ev, 8, 2 + Math.round(k)); W.phrase(ev, 0, W.walk(R, lad, 40, {}).map(x => x + 12), [4, 2, 2, 4, 4], 'lead', 'melody', { vel: 0.6, shape: W.meend(R) }); }]], 4, 4, f) };
      return { title: r(R, ['Ilaya', 'Raja', 'Poongatru', 'Thendral', 'Ninnukori']) + ' ' + r(R, ['Paadal', 'Vanthu', 'Neeye', 'Kaatru']), keyPc: sa % 12, minor: false, beats: 4, sub: 4, tempo: 96,
        secs: W.secs([['Prelude: strings', 4, (ev, L) => counter(ev, 4, 1 + Math.round(2 * k))], ['Pallavi', 8, (ev, L) => { song(ev, 8); groove(ev, 8); }],
          ['Interlude: flute and fugue', 4, (ev, L) => { W.phrase(ev, 0, W.walk(R, lad, 24, {}).map(x => x + 12), [2, 2, 4], 'flute', 'flute', { vel: 0.55 }); counter(ev, 4, 1 + Math.round(2 * k)); groove(ev, 4); }],
          ['Charanam', 8, (ev, L) => { song(ev, 8); groove(ev, 8); for (let b = 0; b < 8; b += 2) ev.push([b * 16 + 8, 'vina', sa + 7, 6, 0.5, 'veena', 'gl+2']); }], ['Pallavi', 4, (ev, L) => { song(ev, 4); groove(ev, 4); counter(ev, 4, 1); }]], 4, 4, f) };
    } });

  // ── R. D. Burman: psychedelic Bollywood: fuzz and wah, Latin percussion, brass, found sounds ──
  W.def({ cls: 'RDBurmanScore', name: 'algordburman', salt: 0x4db0, seed: 1971, idea: 'film songs as psychedelic pop: fuzz guitar riffs, wah, a sitar line, Latin percussion and congas, brass stabs, and odd sounds (a comb, bottles, a whistle) used as instruments.',
    describeAll: 'Psychedelic and cabaret numbers', pieces: { psych: 'Psychedelic (fuzz and sitar)', cabaret: 'Cabaret (brass and Latin percussion)' },
    knob: { key: 'psych', label: 'Psychedelia', info: 'How much fuzz, wah and found-sound play goes into the arrangement.', def: 60 },
    instruments: ['dgtr', 'dantranh', 'ebass', 'kit', 'afro', 'trumpet', 'trombone', 'tenor', 'objects', 'organ', 'harmon'], cast: { fuzz: ['dgtr'], sitar: ['dantranh'], bass: ['ebass'], drums: ['kit'], perc: ['afro'], tpt: ['trumpet'], tbn: ['trombone'], sax: ['tenor'], obj: ['objects'], org: ['organ'], voice: ['harmon'] },
    vol: { dgtr: 0.5, dantranh: 1, ebass: 0.2, kit: 1.6, afro: 1.2, trumpet: 0.9, trombone: 0.7, tenor: 1, objects: 0.6, organ: 0.5, harmon: 1.1 }, lead: { parts: ['melody'], inst: 'harmon', note: 'the sung melody (a muted trumpet stands in)' },
    roles: [[['melody'], 'Voice (muted trumpet)'], [['fuzz', 'sitar', 'organ'], 'Fuzz, sitar (dan tranh), organ'], [['brass'], 'Brass'], [['bass'], 'Bass'], [['drums', 'congas', 'objects'], 'Drums, congas, objects']], ranges: [[55, 86], [40, 84], [48, 84], [28, 52], [35, 77]],
    look: { paper: '#1a0a20', line: 'rgba(255,180,255,.12)', ink: '#fdeaff', ink2: 'rgba(253,234,255,.55)', accent: '#ff6ad5', inks: ['#ff6ad5', '#ffd166', '#06d6a0', '#118ab2', '#ef476f'] },
    build(R, piece, k) {
      const key = r(R, [62, 64, 57]), minor = piece === 'psych', sc = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 10], f = C.chord(key % 12, minor, minor ? 'i' : 'I'), lad = W.ladder(key, sc, key - 5, key + 15);
      const riff = K.riff(R, { scale: minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9], durs: [1, 1, 2], rest: 0.25 });
      const latin = (ev, bars) => { for (let b = 0; b < bars; b++) { [0, 3, 6, 10, 12].forEach(s => ev.push([b * 16 + s, 'perc', r(R, [62, 63, 64]), 1, 0.55, 'congas'])); [0, 6, 10].forEach(s => ev.push([b * 16 + s, 'perc', 75, 1, 0.45, 'congas'])); } K.drums(ev, 0, bars, minor ? 'funk' : 'disco', { vel: 0.8 }); };
      const sing = (ev, bars) => { const durs = W.cells(R, bars * 16, [2, 2, 4, 1, 1, 6]); W.phrase(ev, 0, W.walk(R, lad, durs.length, { home: [key] }), durs, 'voice', 'melody', { vel: 0.62 }); };
      const brass = (ev, bars) => { for (let b = 0; b < bars; b += 2) [[0, 'tpt', 12], [0, 'sax', 7], [0, 'tbn', 0]].forEach(([s, w, x]) => [6, 7, 14].forEach(st => ev.push([b * 16 + st, w, key + x + (minor ? 3 : 4), 1, 0.7, 'brass']))); };
      const fuzz = (ev, bars) => K.playRiff(ev, 0, bars, riff, key - 12, 'fuzz', 'fuzz', 0.6);
      const weird = (ev, bars) => { for (let t = 0; t < bars * 16; t += r(R, [8, 12, 16, 24])) if (R() < k) ev.push([t, 'obj', r(R, [42, 43, 44, 41, 49]), 2, 0.45, 'objects']); };
      return { title: r(R, ['Dum Maro', 'Piya Tu', 'Mehbooba', 'Chura Liya', 'Duniya Mein']) + ' ' + r(R, ['Dum', 'Ab Toh Aaja', 'Mehbooba', 'Hai Tumne', 'Logon Ko']), keyPc: key % 12, minor, beats: 4, sub: 4, tempo: minor ? 112 : 132,
        secs: W.secs([['Intro', 4, (ev, L) => { if (minor) { W.phrase(ev, 0, W.walk(R, lad, 16, {}), [4], 'sitar', 'sitar', { vel: 0.55, shape: W.meend(R) }); } else brass(ev, 4); latin(ev, 4); weird(ev, 4); }],
          ['Verse', 8, (ev, L) => { sing(ev, 8); latin(ev, 8); K.bass(ev, 0, K.times([f], 8), 'funk', 'bass'); if (minor) fuzz(ev, 8); else { for (let b = 0; b < 8; b++) [4, 12].forEach(s => C.pcs(f).forEach(p => ev.push([b * 16 + s, 'org', fold(p, [55, 72]), 2, 0.4, 'organ']))); } weird(ev, 8); }],
          ['Hook', 8, (ev, L) => { sing(ev, 8); latin(ev, 8); K.bass(ev, 0, K.times([f], 8), 'octaves', 'bass'); brass(ev, 8); fuzz(ev, 8); weird(ev, 8); }],
          ['Freak-out', 4, (ev, L) => { fuzz(ev, 4); latin(ev, 4); weird(ev, 4); weird(ev, 4); if (k > 0.4) W.phrase(ev, 0, W.walk(R, lad, 24, {}), [2, 2, 4], 'sitar', 'sitar', { vel: 0.55, shape: W.meend(R) }); }], ['Hook', 8, (ev, L) => { sing(ev, 8); latin(ev, 8); K.bass(ev, 0, K.times([f], 8), 'octaves', 'bass'); brass(ev, 8); fuzz(ev, 8); }]], 4, 4, f) };
    } });

  // ── A. R. Rahman: layered electronic and acoustic film scoring ──
  W.def({ cls: 'RahmanScore', name: 'algorahman', salt: 0xa2a2, seed: 1992, idea: 'film music built in layers: synth pads and sequenced beats under Carnatic melody, strings and choir, hand drums and bass, each section adding a layer until it lifts.',
    describeAll: 'Anthems and dream songs', pieces: { anthem: 'Anthem (builds to a choir)', dream: 'Dream song (pads and flute)' },
    knob: { key: 'layers', label: 'Layers', info: 'How many layers are stacked by the last chorus: pads, beat, strings, choir, hand drums.', def: 70 },
    instruments: ['pad', 'edrums', 'vlns', 'vcs', 'choir', 'tabla', 'ebass', 'flute', 'violin', 'seq'], cast: { pad: ['pad'], beat: ['edrums'], str: ['vlns'], low: ['vcs'], choir: ['choir'], drums: ['tabla'], bass: ['ebass'], flute: ['flute'], lead: ['violin'], seq: ['seq'] },
    vol: { pad: 0.6, edrums: 0.6, vlns: 0.5, vcs: 0.6, choir: 0.6, tabla: 1.2, ebass: 0.2, flute: 1, violin: 1.3, seq: 0.5 }, lead: { parts: ['melody'], inst: 'violin', note: 'the sung melody (violin)' },
    roles: [[['melody', 'flute'], 'Melody'], [['choir'], 'Choir'], [['strings', 'pad', 'sequence'], 'Strings, pads, sequence'], [['bass'], 'Bass'], [['beat', 'tabla'], 'Beat and hand drums']], ranges: [[55, 92], [48, 80], [36, 92], [28, 52], [35, 72]],
    look: { paper: '#0b1220', line: 'rgba(150,200,255,.12)', ink: '#eaf2ff', ink2: 'rgba(234,242,255,.55)', accent: '#ffb000', inks: ['#ffb000', '#59c3ff', '#d36bff', '#9cff8a', '#ff7272'] },
    build(R, piece, k) {
      const key = r(R, [62, 64, 60]), sc = W.RAGA[r(R, ['kharaharapriya', 'charukesi', 'mohanam'])], prog = [C.chord(key % 12, true, 'i'), C.chord(key % 12, false, 'bVI'), C.chord(key % 12, false, 'bVII'), C.chord(key % 12, true, 'iv')], lad = W.ladder(key, sc, key - 5, key + 17);
      const layer = (ev, bars, n) => { for (let b = 0; b < bars; b++) { const c = prog[b % 4]; C.pcs(c).forEach(p => ev.push([b * 16, 'pad', fold(p, [52, 72]), 16, 0.4, 'pad']));
          if (n >= 2) { for (let i = 0; i < 16; i++) { if (i % 4 === 0) ev.push([b * 16 + i, 'beat', 36, 1, 0.75, 'beat']); if (i % 8 === 4) ev.push([b * 16 + i, 'beat', 39, 1, 0.55, 'beat']); if (i % 2) ev.push([b * 16 + i, 'beat', 42, 1, 0.3, 'beat']); } for (let i = 0; i < 16; i += 2) ev.push([b * 16 + i, 'seq', fold(C.pcs(c)[(i / 2) % 3], [64, 79]), 1.5, 0.35, 'sequence']); }
          if (n >= 3) { [0, 8].forEach(s => ev.push([b * 16 + s, 'bass', fold(c.root, [33, 45]), 7, 0.6, 'bass'])); C.pcs(c).forEach(p => ev.push([b * 16, 'str', fold(p, [60, 79]), 16, 0.35, 'strings', 'swell'])); }
          if (n >= 4) C.pcs(c).forEach(p => ev.push([b * 16, 'choir', fold(p, [55, 76]), 16, 0.45, 'choir']));
          if (n >= 5) [0, 3, 6, 10, 12].forEach(s => ev.push([b * 16 + s, 'drums', r(R, [60, 61, 62, 65]), 1, 0.55, 'tabla'])); } };
      const sing = (ev, bars, who) => { const durs = W.cells(R, bars * 16, [4, 2, 2, 8, 6, 2]); W.phrase(ev, 0, W.walk(R, lad, durs.length, { home: [key] }), durs, who || 'lead', who === 'flute' ? 'flute' : 'melody', { vel: 0.62, shape: W.meend(R, 0.3) }); };
      const top = 2 + Math.round(3 * k), dream = piece === 'dream';
      return { title: r(R, ['Roja', 'Jai', 'Kun Faya', 'Dil Se', 'Vande', 'Chaiyya']) + ' ' + r(R, ['Janeman', 'Ho', 'Kun', 'Re', 'Mataram', 'Chaiyya']), keyPc: key % 12, minor: true, beats: 4, sub: 4, tempo: dream ? 84 : 104,
        secs: W.secs([['Pads', 4, (ev, L) => { layer(ev, 4, 1); if (dream) sing(ev, 4, 'flute'); }], ['Verse', 8, (ev, L) => { layer(ev, 8, dream ? 1 : 2); sing(ev, 8); }], ['Chorus', 8, (ev, L) => { layer(ev, 8, Math.min(top, dream ? 3 : 4)); sing(ev, 8); }],
          ['Bridge', 4, (ev, L) => { layer(ev, 4, 1); sing(ev, 4, 'flute'); }], ['Last chorus', 8, (ev, L) => { layer(ev, 8, top); sing(ev, 8); }]], 4, 4, prog[0]) };
    } });

  // ── Nusrat Fateh Ali Khan: qawwali: harmonium, tabla, handclaps, call and response, sargam improvisation, accelerating to ecstasy ──
  W.def({ cls: 'NusratScore', name: 'algonusrat', salt: 0x9a11, seed: 1971, idea: 'qawwali: harmonium and tabla, the party\'s handclaps, the lead singer\'s improvised sargam flights answered by the chorus, the tempo rising and rising toward ecstasy.',
    describeAll: 'Qawwalis in several ragas', pieces: { bhairavi: 'In Bhairavi', kafi: 'In Kafi', darbari: 'In Darbari' },
    knob: { key: 'ecstasy', label: 'Ecstasy', info: 'How far the tempo climbs from the first verse to the end, and how wild the sargam flights get.', def: 70 },
    instruments: ['violin', 'choir', 'accordion', 'tabla', 'claps', 'cello'], cast: { lead: ['violin'], chorus: ['choir'], harm: ['accordion'], drums: ['tabla'], claps: ['claps'], low: ['cello'] },
    vol: { violin: 1.4, choir: 0.7, accordion: 0.6, tabla: 1.4, claps: 0.6, cello: 0.8 }, lead: { parts: ['lead voice', 'sargam'], inst: 'violin', note: 'the lead singer (a violin stands in)' },
    roles: [[['lead voice', 'sargam'], 'Lead voice (violin)'], [['chorus'], 'Chorus'], [['harmonium'], 'Harmonium (accordion)'], [['tabla', 'claps'], 'Tabla and claps']], ranges: [[55, 92], [48, 76], [48, 80], [35, 72]],
    look: { paper: '#130f0a', line: 'rgba(255,230,180,.12)', ink: '#fff4de', ink2: 'rgba(255,244,222,.55)', accent: '#ffcc33', inks: ['#ffcc33', '#ff7f50', '#9ad1b4', '#e0d0b0'] },
    build(R, piece, k) {
      const sa = r(R, [60, 61, 62]), sc = W.RAGA[piece], lad = W.ladder(sa, sc, sa - 5, sa + 19), cyc = 32;
      const verse = W.cells(R, cyc * 2, [4, 4, 2, 2, 8]), vn = W.walk(R, lad, verse.length, { home: [sa, sa + 7] });
      const groove = (ev, bars) => { for (let b = 0; b < bars; b++) { [0, 6, 8, 12].forEach(s => ev.push([b * 16 + s, 'drums', s === 0 || s === 8 ? 60 : 61, 1, 0.65, 'tabla'])); [4, 12].forEach(s => ev.push([b * 16 + s, 'claps', 39, 1, 0.6, 'claps'])); if (R() < 0.3) ev.push([b * 16 + 14, 'claps', 39, 1, 0.4, 'claps']); } };
      const harmo = (ev, L) => { const d = W.cells(R, L, [4, 4, 8]); W.phrase(ev, 0, W.walk(R, W.ladder(sa, sc, sa - 5, sa + 12), d.length, { home: [sa] }), d, 'harm', 'harmonium', { vel: 0.45 }); };
      const call = (ev, t0, n) => { for (let q = 0; q < n; q++) { W.phrase(ev, t0 + q * cyc * 4, vn, verse, 'lead', 'lead voice', { vel: 0.66, shape: W.meend(R, 0.5) }); W.phrase(ev, t0 + q * cyc * 4 + cyc * 2, vn, verse, 'chorus', 'chorus', { vel: 0.55 }); } };
      const sargam = (ev, L) => { const n = W.walk(R, lad, Math.round(L / (2 - k)), { steps: [1, -1, 2, -2, 1, 1, -1, 3] }); W.phrase(ev, 0, n, W.cells(R, L, k > 0.5 ? [1, 1, 2] : [2, 2, 1, 1]), 'lead', 'sargam', { vel: 0.62, accent: 4 }); };
      const accel = (from, to) => t => from + (to - from) * Math.min(1, t / 512);
      return { title: r(R, ['Allah Hoo', 'Mast Qalandar', 'Tumhe Dillagi', 'Yeh Jo Halka', 'Dum Mast']) + ' ' + r(R, ['Allah Hoo', 'Qalandar', 'Bhool Jani', 'Saroor Hai', 'Qalandar']), keyPc: sa % 12, minor: piece !== 'kafi' ? true : false, beats: 4, sub: 4, tempo: 72,
        secs: W.secs([['Harmonium alap', 4, (ev, L) => { alap(R, ev, 0, L, sa, sc, 'harm', 'harmonium', { durs: [4, 6, 8], span: 6 }); }],
          ['Verse and chorus', 16, (ev, L) => { call(ev, 0, 2); groove(ev, 16); harmo(ev, L); }, { tempoAt: accel(1, 1 + 0.25 * k) }],
          ['Sargam', 8, (ev, L) => { sargam(ev, L); groove(ev, 8); harmo(ev, L); }, { tf: 1 + 0.25 * k }],
          ['Verse, faster', 16, (ev, L) => { call(ev, 0, 2); groove(ev, 16); harmo(ev, L); }, { tempoAt: accel(1 + 0.25 * k, 1 + 0.6 * k) }],
          ['Ecstasy', 8, (ev, L) => { sargam(ev, L); groove(ev, 8); for (let b = 0; b < 8; b++) C.pcs(W.field(sa, sc, [0, 7, 12])).forEach(p => ev.push([b * 16, 'chorus', fold(p, [55, 72]), 16, 0.5, 'chorus'])); }, { tf: 1 + 0.7 * k }]], 4, 4, W.field(sa, sc)) };
    } });
})();
