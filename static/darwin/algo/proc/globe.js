/* Two innovators from outside the Western and Indian traditions: Rahayu Supanggah (experimental Javanese gamelan) and
   Mohammed Abdel Wahab (modern Arabic orchestration). The sarons are recordings of a Javanese gamelan (Casa da Musica,
   CC BY 3.0) played in that gamelan's own measured pelog and slendro; maqamat are approximated in quarter tones. The
   library has no oud or Javanese gongs, so named stand-ins play them: Nepalese bells and the tam-tam for gongs, the dan
   tranh (a zither, like the celempung) and the frame drum for the kendang; the dan tranh also plays the oud and qanun. */
(function () {
  'use strict';
  const W = window.World, C = window.Classic, K = window.Rock, { fold, near } = C, r = W.r;

  // ── Rahayu Supanggah ──
  W.def({ cls: 'SupanggahScore', name: 'algosupanggah', salt: 0x5a9a, seed: 1990, idea: 'gamelan made new: the cyclic structure (a skeletal melody punctuated by gongs at the end of each cycle, bonang and saron interlocking two parts into one) opened up with sudden silences, layers in conflicting speeds, single instruments isolated, and the tempo stretched (irama) so the elaboration doubles.',
    describeAll: 'Gendhing and new pieces', pieces: { gendhing: 'Gendhing (cycle, irama change)', experimental: 'New piece (layers, silences)' },
    knob: { key: 'irama', label: 'Irama', info: 'How far the cycle slows down, with the elaborating instruments playing twice and four times as many notes.', def: 60 },
    instruments: ['saron', 'hand', 'gong', 'dantranh', 'flute', 'violin', 'chimes', 'marimba'], cast: { saron: ['saron'], demung: ['saron'], peking: ['saron'], bonang: ['chimes', 'marimba'], gong: ['gong'], kenong: ['hand'], kendang: ['hand'], celempung: ['dantranh'], suling: ['flute'], rebab: ['violin'] },
    vol: { saron: 1, hand: 1.1, gong: 0.9, dantranh: 0.9, flute: 0.9, violin: 1, chimes: 0.6, marimba: 0.8 }, lead: { parts: ['balungan', 'rebab'], inst: 'saron', note: 'the skeletal melody on the sarons (demung, barung and peking, recorded from a Javanese gamelan)' },
    roles: [[['balungan'], 'Balungan (skeletal melody)'], [['elaboration', 'rebab', 'suling'], 'Elaboration, rebab, suling'], [['gongs'], 'Gongs and kenong'], [['kendang'], 'Kendang (frame drum)']], ranges: [[48, 96], [48, 100], [35, 80], [55, 72]],
    look: { paper: '#1a0f05', line: 'rgba(255,200,120,.12)', ink: '#ffe8c2', ink2: 'rgba(255,232,194,.55)', accent: '#d4a017', inks: ['#d4a017', '#b5651d', '#7ec8a0', '#e9d8a6', '#ae2012'] },
    build(R, piece, k) {
      // the scale is the recorded gamelan's own (pelog bem 1 2 3 5 6, or slendro), so every blade sounds at its recorded pitch
      const T = W.GAMELAN_CDM, pel = R() < 0.5, deg = pel ? [0, 1, 2, 4, 5].map(i => T.pelog[i]) : T.slendro, key = deg[0] - 12, sc = deg.map(x => x - deg[0]), lad = W.ladder(key, sc, 67, 84);
      const bal = W.walk(R, lad, 16, { steps: [1, -1, 2, -2, 1, -1] });           // the balungan: one gatra = 4 beats; 16 beats = one gongan
      const colotomic = (ev, t0, beats, unit) => { for (let b = 0; b < beats; b++) { const t = t0 + b * unit; if ((b + 1) % 16 === 0) ev.push([t, 'gong', 52, unit * 4, 0.8, 'gongs']); if ((b + 1) % 4 === 0) ev.push([t, 'kenong', 74, unit * 2, 0.5, 'gongs']); if (b % 4 === 1) ev.push([t, 'kenong', 73, unit, 0.35, 'gongs']); } };
      const balungan = (ev, t0, unit, n) => { for (let b = 0; b < n; b++) { ev.push([t0 + b * unit, 'saron', bal[b % 16], unit * 0.9, 0.6, 'balungan']); ev.push([t0 + b * unit, 'demung', bal[b % 16] - 12, unit * 0.9, 0.55, 'balungan']); } };
      // imbal: two players share one fast line, alternating notes (as bonang barung and panerus, or two sarons)
      const imbal = (ev, t0, unit, n, mult) => { for (let b = 0; b < n; b++) { const a = bal[b % 16], nx = bal[(b + 1) % 16], st = unit / mult; for (let q = 0; q < mult; q++) { const m = q % 2 ? nx : a + (q % 4 === 2 ? lad[1] - lad[0] : 0); ev.push([t0 + b * unit + q * st, q % 2 ? 'peking' : 'bonang', fold(m + 12, [64, 96]), st * 0.9, 0.4, 'elaboration']); } } };
      const kendang = (ev, t0, unit, n, dens) => { for (let b = 0; b < n; b++) { ev.push([t0 + b * unit, 'kendang', b % 4 === 3 ? 65 : 67, 1, 0.55, 'kendang']); if (R() < dens) ev.push([t0 + b * unit + unit / 2, 'kendang', r(R, [66, 68, 69]), 1, 0.4, 'kendang']); } };
      const rebab = (ev, t0, L) => { const n = W.walk(R, W.ladder(key + 12, sc, 66, 88), Math.ceil(L / 6)); n.forEach((m, i) => ev.push([t0 + i * 6, 'rebab', m, 6, 0.4, 'rebab', 'gl+0.6:-0.6'])); };
      if (piece === 'experimental') return { title: r(R, ['Paragraph', 'Kaliyoga', 'Ilir-Ilir', 'Ladrang', 'Gong']) + ' ' + r(R, ['Baru', 'II', '(new piece)', 'Kontemporer']), keyPc: 1, minor: false, beats: 4, sub: 4, tempo: 84,
        secs: W.secs([['One gong, then silence', 2, (ev, L) => ev.push([0, 'gong', 52, 16, 0.9, 'gongs'])], ['Balungan alone, sparse', 4, (ev, L) => { for (let b = 0; b < 16; b++) if (R() < 0.6) ev.push([b * 4, r(R, ['saron', 'demung']), bal[b], 3, 0.6, 'balungan']); }],
          ['Layers at three speeds', 8, (ev, L) => { balungan(ev, 0, 8, 16); imbal(ev, 0, 4, 32, 2); for (let t = 0; t < L; t += 3) ev.push([t, 'celempung', fold(r(R, lad) + 12, [60, 88]), 2, 0.4, 'elaboration']); colotomic(ev, 0, 16, 8); kendang(ev, 0, 2, 64, 0.4); }],
          ['Sudden stop; the rebab alone', 4, (ev, L) => rebab(ev, 2, L - 2)], ['Everything, fast (imbal)', 8, (ev, L) => { balungan(ev, 0, 4, 32); imbal(ev, 0, 4, 32, 4); colotomic(ev, 0, 32, 4); kendang(ev, 0, 2, 64, 0.7); }], ['Gong', 1, (ev, L) => ev.push([0, 'gong', 52, 16, 0.9, 'gongs'])]], 4, 4, W.field(key % 12, sc)) };
      const slow = 1 + k;   // irama: the balungan stretched, the elaboration doubled within each beat
      return { title: 'Gendhing ' + r(R, ['Gambir Sawit', 'Ladrang Wilujeng', 'Lancaran Manyar Sewu', 'Ketawang Puspawarna']), keyPc: 1, minor: false, beats: 4, sub: 4, tempo: 96,
        secs: W.secs([['Buka (kendang and rebab)', 2, (ev, L) => { kendang(ev, 0, 4, 8, 0.3); rebab(ev, 0, L); }], ['Irama I', 8, (ev, L) => { balungan(ev, 0, 8, 16); imbal(ev, 0, 8, 16, 2); colotomic(ev, 0, 16, 8); kendang(ev, 0, 4, 32, 0.2); }],
          ['Irama II (slower, denser)', Math.round(8 * slow), (ev, L) => { const u = 8 * slow; balungan(ev, 0, u, 16); imbal(ev, 0, u, 16, Math.round(4 * slow)); colotomic(ev, 0, 16, u); kendang(ev, 0, u / 2, 32, 0.3); rebab(ev, 0, L); for (let t = 0; t < L; t += 4) ev.push([t, 'celempung', fold(bal[Math.floor(t / u) % 16] + 12, [60, 88]), 3, 0.35, 'elaboration']); }],
          ['Suwuk (slowing to the gong)', 4, (ev, L) => { balungan(ev, 0, 8, 8); colotomic(ev, 0, 8, 8); ev.push([L - 4, 'gong', 52, 16, 0.9, 'gongs']); for (let i = 0; i < 4; i++) ev.push([i * 8 + 4, 'suling', fold(r(R, lad) + 12, [70, 92]), 6, 0.4, 'suling', 'gl-0.6']); }, { tempoAt: t => 1 - 0.3 * t / 64 }]], 4, 4, W.field(key % 12, sc)) };
    } });

  // ── Mohammed Abdel Wahab ──
  W.def({ cls: 'AbdelWahabScore', name: 'algoabdelwahab', salt: 0xab0a, seed: 1960, idea: 'modern Arabic orchestration: the maqam (with its quarter tones) played by a takht (oud, qanun, ney, riq) and a large string orchestra in heterophony (one melody, each player decorating it), long orchestral introductions, a solo improvisation (taqsim), and Western colours (accordion, castanets, a tango or rumba rhythm) folded in.',
    describeAll: 'Songs and dances in maqam', pieces: { muqaddima: 'Orchestral introduction and song', taqsim: 'Taqsim (oud improvisation) and dulab', tango: 'Arabic tango (accordion, castanets)' },
    knob: { key: 'western', label: 'Western', info: 'How much of the Western orchestra and harmony is folded in (string chords, accordion, Latin rhythms).', def: 50 },
    instruments: ['dantranh', 'violin', 'vlns', 'vcs', 'cb', 'flute', 'hand', 'accordion', 'afro', 'piano', 'charp'], cast: { oud: ['dantranh'], qanun: ['charp', 'dantranh'], lead: ['violin'], str: ['vlns'], low: ['vcs'], cb: ['cb'], ney: ['flute'], riq: ['hand'], acc: ['accordion'], cast: ['afro'], piano: ['piano'] },
    vol: { dantranh: 1.1, violin: 1.2, vlns: 0.55, vcs: 0.65, cb: 0.6, flute: 1, hand: 1.2, accordion: 0.8, afro: 0.8, piano: 0.7, charp: 0.9 }, lead: { parts: ['melody', 'taqsim'], inst: 'violin', note: 'the sung melody (violin) and the oud\'s taqsim (dan tranh)' },
    roles: [[['melody', 'taqsim'], 'Melody and taqsim'], [['heterophony', 'qanun', 'ney'], 'Orchestra and takht'], [['bass'], 'Bass'], [['riq', 'castanets'], 'Riq, darbuka, castanets']], ranges: [[48, 96], [36, 96], [28, 52], [55, 77]],
    look: { paper: '#0f1a1c', line: 'rgba(212,175,55,.14)', ink: '#f4ecd6', ink2: 'rgba(244,236,214,.55)', accent: '#d4af37', inks: ['#d4af37', '#2a9d8f', '#e76f51', '#f4ecd6', '#8ab17d'] },
    build(R, piece, k) {
      const mq = r(R, Object.keys(W.MAQAM)), sc = W.MAQAM[mq], key = r(R, [60, 62, 57]), lad = W.ladder(key, sc, key - 5, key + 17), f = W.field(key % 12, sc);
      const maqsum = (ev, bars, dens) => { for (let b = 0; b < bars; b++) [[0, 60], [2, 61], [3, 61], [5, 60], [6, 61]].forEach(([s, m]) => { ev.push([b * 16 + s * 2, 'riq', m, 1, m === 60 ? 0.75 : 0.55, 'riq']); if (R() < dens) ev.push([b * 16 + s * 2 + 1, 'riq', 63, 1, 0.35, 'riq']); }); };
      const tune = (n) => { const d = W.cells(R, n * 16, [2, 2, 4, 1, 1, 6, 3, 1]); return [W.walk(R, lad, d.length, { home: [key, key + 7] }), d]; };
      // heterophony: everyone plays the same tune, each a little different (an ornament here, an octave there, slightly late)
      const hetero = (ev, [notes, durs], t0) => { let t = t0; notes.forEach((m, i) => { const d = durs[i % durs.length]; ev.push([t, 'lead', m + 12, d, 0.6, 'melody', d >= 4 && R() < 0.3 ? 'gl+0.5:-0.5' : undefined]); ev.push([t + 0.1, 'str', m + 12, d, 0.4, 'heterophony']); if (R() < 0.6) ev.push([t, 'oud', m, d * 0.6, 0.5, 'heterophony']); if (d <= 2 || R() < 0.4) ev.push([t, 'qanun', m + 12, d * 0.5, 0.4, 'qanun']); if (d >= 2 && R() < 0.4) { ev.push([t, 'qanun', m + 12, 0.25, 0.35, 'qanun']); ev.push([t + 0.25, 'qanun', m + 13, 0.25, 0.3, 'qanun']); } ev.push([t, 'low', m - 12, d, 0.35, 'heterophony']); t += d; }); };
      const westernChords = (ev, bars) => { if (k < 0.3) return; for (let b = 0; b < bars; b += 2) [0, 7, 12].forEach(x => ev.push([b * 16, 'str', fold(key + x, [55, 76]), 32, 0.25, 'heterophony', 'swell'])); };
      const taqsim = (ev, L) => { let t = 0, i = Math.floor(lad.length / 3); while (t < L - 4) { const run = R() < 0.4; if (run) for (let q = 0; q < 6; q++) { i = Math.max(0, Math.min(lad.length - 1, i + r(R, [1, -1, 1]))); ev.push([t, 'oud', lad[i], 0.5, 0.55, 'taqsim']); t += 0.5; } else { i = Math.max(0, Math.min(lad.length - 1, i + r(R, [-2, -1, 1, 2]))); ev.push([t, 'oud', lad[i], 3, 0.6, 'taqsim', 'gl+0.5:-0.5']); t += r(R, [3, 4, 6]); } if (R() < 0.2) t += 2; } ev.push([0, 'cb', key - 24, L, 0.3, 'bass']); };
      if (piece === 'tango') { const T = tune(4);
        const habanera = (ev, bars) => { for (let b = 0; b < bars; b++) { [[0, 2], [3, 1], [4, 2], [6, 2]].forEach(([s, l]) => ev.push([b * 8 + s, 'cb', key - 24 + (s === 4 ? 7 : 0), l, 0.6, 'bass'])); [0, 3, 4, 6].forEach(s => ev.push([b * 8 + s, 'cast', 75, 1, 0.5, 'castanets'])); } };
        return { title: r(R, ['Ahwak', 'Ya Msafer Wahdak', 'Cleopatra', 'Al Gondol', 'Ayadi', 'Ana wel Azab']) + ' (tango)', keyPc: key % 12, minor: true, beats: 2, sub: 4, tempo: 116,
          secs: W.secs([['Accordion introduction', 4, (ev, L) => { const [n, d] = T; let t = 0; n.forEach((m, i) => { if (t < L) ev.push([t, 'acc', m, d[i % d.length], 0.55, 'melody']); t += d[i % d.length]; }); habanera(ev, 4); }], ['Song (violin and strings)', 8, (ev, L) => { hetero(ev, T, 0); habanera(ev, 8); westernChords(ev, 8); }], ['Accordion and castanets', 4, (ev, L) => { const [n, d] = tune(2); let t = 0; n.forEach((m, i) => { ev.push([t, 'acc', m + 12, d[i % d.length], 0.55, 'melody']); t += d[i % d.length]; }); habanera(ev, 4); }], ['Song', 8, (ev, L) => { hetero(ev, T, 0); habanera(ev, 8); westernChords(ev, 8); }]], 2, 4, f) };
      }
      if (piece === 'taqsim') { const D = tune(2);
        return { title: 'Taqsim and dulab in maqam ' + mq[0].toUpperCase() + mq.slice(1), keyPc: key % 12, minor: true, beats: 4, sub: 4, tempo: 72,
          secs: W.secs([['Taqsim (oud, free)', 6, (ev, L) => taqsim(ev, L)], ['Ney answers', 3, (ev, L) => { const n = W.walk(R, lad, 8, {}); n.forEach((m, i) => ev.push([i * 6, 'ney', m + 12, 5, 0.45, 'ney', 'swell'])); }], ['Dulab (the orchestra, in rhythm)', 4, (ev, L) => { hetero(ev, D, 0); hetero(ev, D, 32); maqsum(ev, 4, 0.3); westernChords(ev, 4); }]], 4, 4, f) };
      }
      const intro = tune(4), song = tune(4), refrain = tune(2);
      return { title: r(R, ['Enta Omri', 'Fakarouni', 'Inta el Hob', 'Al Nahr al Khaled', 'Kol Da Kan Leh', 'Ahl el Hawa']), keyPc: key % 12, minor: true, beats: 4, sub: 4, tempo: 92,
        secs: W.secs([['Muqaddima (orchestral introduction)', 4, (ev, L) => { hetero(ev, intro, 0); maqsum(ev, 4, 0.3); westernChords(ev, 4); }], ['Taqsim', 3, (ev, L) => taqsim(ev, L)], ['Verse', 8, (ev, L) => { hetero(ev, song, 0); hetero(ev, song, 64); maqsum(ev, 8, 0.4); westernChords(ev, 8); if (k > 0.6) for (let t = 0; t < L; t += 16) ev.push([t, 'acc', key, 14, 0.3, 'heterophony']); }],
          ['Refrain (everyone)', 4, (ev, L) => { hetero(ev, refrain, 0); hetero(ev, refrain, 32); maqsum(ev, 4, 0.6); westernChords(ev, 4); }], ['Muqaddima returns', 4, (ev, L) => { hetero(ev, intro, 0); maqsum(ev, 4, 0.5); }]], 4, 4, f) };
    } });
})();
