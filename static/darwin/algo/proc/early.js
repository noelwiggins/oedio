/* The canon family: seven composers from 1200 to 1930 who changed what Western music could do (polyphony, expressive
   dissonance, chromaticism, form, orchestration), each written by rule from their ideas. Voices are sung by the recorded
   choir or played by strings; a lute or theorbo by the acoustic guitar. No score of theirs is quoted; the Dies irae
   (a 13th-century chant) appears in the Berlioz as he used it. */
(function () {
  'use strict';
  const W = window.World, C = window.Classic, K = window.Rock, { chord, fold, near, satb, pcs } = C, r = W.r;
  const PAPER = { paper: '#f4efe4', line: 'rgba(60,40,20,.14)', ink: '#2a2116', ink2: 'rgba(42,33,22,.6)', accent: '#8b2e16', inks: ['#8b2e16', '#2f4b7c', '#3f6e3a', '#7d4e9e', '#2a2116', '#a5761c'] };
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));
  const PH = (R, key, minor, n, cad) => C.phrase(R, minor, n, cad || 'pac').map(rn => chord(key, minor, rn));
  // a chord progression into four (or five) voices, each on its own instrument
  function choral(ev, t0, chords, dur, who, part, o) {
    o = o || {}; let prev = null;
    chords.forEach((c, i) => { const v = satb(c, prev, o.top || 67); prev = v; v.forEach((m, j) => ev.push([t0 + i * dur, who[j % who.length], m + (o.lift || 0), dur * (o.legato || 0.95), (o.vel || 0.5) + (o.swell ? 0.15 * Math.sin(Math.PI * i / chords.length) : 0), part || 'voices', o.shape])); });
  }

  // ── Pérotin: organum quadruplum ──
  W.def({ after: true, cls: 'PerotinScore', name: 'algoperotin', salt: 0x9e40, seed: 1198, idea: 'organum for four voices (Notre-Dame, around 1200): the chant stretched out under the voices into notes many bars long, while three voices above dance in the rhythmic modes (long-short), swapping figures and hocketing.',
    describeAll: 'Organum and conductus', pieces: { organum: 'Organum quadruplum', conductus: 'Conductus (all voices together)' },
    knob: { key: 'hocket', label: 'Hocket', info: 'How often the upper voices break a line between them, one note each, like hiccups (hoquetus).', def: 40 },
    instruments: ['choir', 'pipe', 'vcs', 'viola', 'cello', 'chimes'], cast: { up1: ['choir'], up2: ['viola'], up3: ['cello'], tenor: ['pipe', 'vcs'], bell: ['chimes'] }, vol: { choir: 0.8, pipe: 0.7, vcs: 0.7, viola: 0.8, cello: 0.9, chimes: 0.6 },
    lead: { parts: ['duplum'], inst: 'choir', note: 'the upper voices' }, roles: [[['duplum', 'triplum', 'quadruplum'], 'Upper voices'], [['tenor'], 'Tenor (the chant, held)']], ranges: [[48, 80], [36, 60]], look: Object.assign({}, PAPER, { paper: '#efe6cf' }),
    build(R, piece, k) {
      const fin = r(R, [2, 4, 7]), mode = r(R, [C.MODES.dorian, C.MODES.phrygian, C.MODES.mixolydian]), f = W.field(fin, mode, [0, 7]);
      const chant = W.walk(R, W.ladder(fin, mode, 48, 60), 8, { steps: [1, -1, 1, 2, -1, -2], home: [48 + fin] });
      const modal = (lo, hi, tenorNote, L) => { const out = []; let t = 0; while (t < L) { const pat = r(R, [[2, 1], [2, 1], [1, 2], [3]]); for (const d of pat) { const cons = [0, 7, 12, 19].map(x => tenorNote + x).filter(x => x >= lo && x <= hi); const m = (t % 3 === 0 || R() < 0.5) && cons.length ? r(R, cons) : lo + Math.floor(R() * (hi - lo)); out.push([t, m, d]); t += d; } } return out; };
      if (piece === 'conductus') { const chs = chant.map(m => W.field(m % 12, mode, [0, 7, 12]));
        return { title: r(R, ['Salvatoris hodie', 'Dum sigillum', 'Beata viscera']), keyPc: fin, minor: false, beats: 3, sub: 4, tempo: 60,
          secs: W.secs([['Conductus', 8, (ev, L) => { chant.forEach((m, i) => { const t = i * 12; ev.push([t, 'tenor', m, 11.5, 0.45, 'tenor']); ev.push([t, 'up3', m + 7, 6, 0.4, 'quadruplum']); ev.push([t, 'up2', m + 12, 6, 0.45, 'triplum']); ev.push([t, 'up1', m + 19, 6, 0.5, 'duplum']); ev.push([t + 6, 'up1', m + 17, 6, 0.45, 'duplum']); ev.push([t + 6, 'up2', m + 14, 6, 0.4, 'triplum']); }); }]], 3, 4, f) };
      }
      return { title: r(R, ['Viderunt omnes', 'Sederunt principes', 'Alleluia nativitas']), keyPc: fin, minor: false, beats: 3, sub: 4, tempo: 108,
        secs: W.secs(chant.slice(0, 5).map((tn, i) => ['Tenor note ' + (i + 1), 6, (ev, L) => { ev.push([0, 'tenor', tn, L - 0.5, 0.45, 'tenor']);
          const parts = [['up1', 'duplum', 65, 79], ['up2', 'triplum', 60, 74], ['up3', 'quadruplum', 53, 67]];
          parts.forEach(([who, part, lo, hi], j) => modal(lo, hi, tn + 12, L).forEach(([t, m, d], q) => { if (k > 0.3 && R() < k * 0.5 && q % 2 === j % 2) return; ev.push([t, who, m, d * 0.95, 0.42 + 0.1 * (t % 6 === 0), part]); }));
          if (i === 0) ev.push([0, 'bell', 60 + fin, 4, 0.3, 'tenor']); }]), 3, 4, f) };
    } });

  // ── Claudio Monteverdi ──
  W.def({ after: true, cls: 'MonteverdiScore', name: 'algomonteverdi', salt: 0x3e7e, seed: 1607, idea: 'the seconda pratica: dissonance used for the words\' sake (unprepared, struck on the beat, resolved late), over a basso continuo; the opera\'s brass toccata and ritornellos; the agitated style (stile concitato), rapid repeated notes for anger and battle.',
    describeAll: 'Madrigals, opera and battle pieces', pieces: { madrigal: 'Madrigal (five voices, expressive dissonance)', orfeo: 'Opera: toccata, recitative, ritornello', concitato: 'The agitated style (a battle)' },
    knob: { key: 'dissonance', label: 'Dissonance', info: 'How often a voice strikes a dissonance against the bass, unprepared, before resolving.', def: 60 },
    instruments: ['choir', 'violin', 'viola', 'cello', 'hpsi', 'acgtr', 'cb', 'trumpet', 'trombone', 'vlns', 'vcs', 'pipe'], cast: { sop: ['violin'], alto: ['choir'], ten: ['viola'], bass: ['cello'], hpsi: ['hpsi'], lute: ['acgtr'], cb: ['cb'], tpt: ['trumpet'], tbn: ['trombone'], str: ['vlns'], low: ['vcs'], organ: ['pipe'] },
    vol: { choir: 0.7, violin: 1.1, viola: 0.9, cello: 1, hpsi: 0.9, acgtr: 0.6, cb: 0.7, trumpet: 0.9, trombone: 0.8, vlns: 0.55, vcs: 0.6, pipe: 0.5 }, lead: { parts: ['canto', 'recitative'], inst: 'violin', note: 'the top voice' },
    roles: [[['canto', 'recitative'], 'Top voice'], [['voices', 'strings'], 'Voices and strings'], [['continuo'], 'Basso continuo'], [['toccata'], 'Brass']], ranges: [[55, 88], [40, 80], [28, 64], [48, 84]], look: PAPER,
    build(R, piece, k) {
      const key = r(R, [2, 7, 9, 0]), minor = R() < 0.6, prog = () => PH(R, key, minor, 8);
      const continuo = (ev, chs, d) => chs.forEach((c, i) => { ev.push([i * d, 'cb', fold(c.bass, [28, 45]), d, 0.5, 'continuo']); ev.push([i * d, 'hpsi', fold(c.bass, [36, 52]), d, 0.45, 'continuo']); pcs(c).forEach(p => ev.push([i * d + 0.1, 'hpsi', fold(p, [55, 72]), d * 0.8, 0.35, 'continuo'])); ev.push([i * d, 'lute', fold(c.root, [45, 60]), d, 0.4, 'continuo']); });
      const madrigal = (ev, chs, d) => { let prev = null; chs.forEach((c, i) => { const v = satb(c, prev, 72); prev = v; const sus = R() < k; v.forEach((m, j) => { const who = ['sop', 'alto', 'ten', 'bass'][3 - j]; if (sus && j === 3) { ev.push([i * d, who, m + r(R, [1, 2, -1]), d / 2, 0.6, 'canto']); ev.push([i * d + d / 2, who, m, d / 2, 0.5, 'canto']); } else ev.push([i * d, who, m, d * 0.95, 0.5, j === 3 ? 'canto' : 'voices']); }); }); };
      if (piece === 'orfeo') { const I = chord(key, false, 'I');
        return { title: 'L\'Orfeo: ' + r(R, ['Toccata and prologue', 'Tu se\' morta', 'Possente spirto']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 92,
          secs: [{ name: 'toccata', label: 'Toccata (one chord, brass)', bars: 4, chords: per([I], 16), events: (() => { const ev = []; for (let t = 0; t < 64; t += 2) { ev.push([t, 'tpt', fold(I.root + r(R, [0, 4, 7, 12]), [64, 82]), t % 4 ? 1 : 2, 0.7, 'toccata']); ev.push([t, 'tbn', fold(I.root, [43, 55]), 2, 0.6, 'toccata']); } return ev; })() },
            (() => { const chs = prog(); const ev = []; continuo(ev, chs, 8); const mel = C.melody(R, per(chs, 2), { range: [62, 79], rhythms: [[2, 2, 4], [1, 1, 2, 4], [4, 4]] }); mel.forEach(([t, m, l, v]) => ev.push([t, 'sop', m, l, v, 'recitative', l >= 4 && R() < 0.3 ? 'gl-1' : undefined])); return { name: 'rec', label: 'Recitative over continuo', bars: 4, chords: per(chs, 2), events: ev }; })(),
            (() => { const chs = prog(); const ev = []; choral(ev, 0, chs, 8, ['bass', 'ten', 'alto', 'sop'], 'strings'); continuo(ev, chs, 8); return { name: 'rit', label: 'Ritornello', bars: 4, chords: per(chs, 2), events: ev }; })()] };
      }
      if (piece === 'concitato') { const I = chord(key, minor, minor ? 'i' : 'I'), V = chord(key, minor, 'V');
        return { title: 'Il combattimento di Tancredi e Clorinda', keyPc: key, minor, beats: 4, sub: 4, tempo: 120,
          secs: [{ name: 'gallop', label: 'Galloping (concitato)', bars: 8, chords: per([I, I, V, I], 8), events: (() => { const ev = []; for (let t = 0; t < 128; t++) { const c = Math.floor(t / 32) % 4 === 2 ? V : I; ev.push([t, 'str', fold(c.root + 12, [55, 72]), 0.8, 0.5 + 0.2 * (t % 4 === 0), 'strings']); if (t % 4 === 0) ev.push([t, 'low', fold(c.root, [36, 50]), 3, 0.6, 'strings']); } return ev; })() },
            { name: 'pizz', label: 'The blows (pizzicato)', bars: 4, chords: per([I], 16), events: (() => { const ev = []; for (let t = 0; t < 64; t += r(R, [1, 2, 3])) ev.push([t, 'hpsi', fold(I.root + r(R, [0, 7, 12]), [48, 72]), 1, 0.7, 'strings']); return ev; })() }] };
      }
      const chs = prog(), chs2 = prog();
      return { title: r(R, ['Cruda Amarilli', 'Ecco mormorar l\'onde', 'Sì ch\'io vorrei morire', 'Lamento della ninfa']), keyPc: key, minor, beats: 4, sub: 4, tempo: 72,
        secs: [(() => { const ev = []; madrigal(ev, chs, 8); continuo(ev, chs, 8); return { name: 'a', label: 'First line', bars: 4, chords: per(chs, 2), events: ev }; })(), (() => { const ev = []; madrigal(ev, chs2, 8); continuo(ev, chs2, 8); return { name: 'b', label: 'Second line', bars: 4, chords: per(chs2, 2), events: ev }; })(), (() => { const ev = []; madrigal(ev, chs, 8); continuo(ev, chs, 8); return { name: 'a2', label: 'First line again', bars: 4, chords: per(chs, 2), events: ev }; })()] };
    } });

  // ── Carlo Gesualdo ──
  W.def({ after: true, cls: 'GesualdoScore', name: 'algogesualdo', salt: 0x6e5a, seed: 1611, idea: 'radical chromaticism around 1600: chords that slide by semitones and leap to distant chords a third away, every voice bending chromatically on words of pain, cut against sudden quick diatonic passages.',
    describeAll: 'Madrigals and responsories', pieces: { madrigal: 'Madrigal (chromatic and diatonic in turns)', tenebrae: 'Tenebrae responsory (slow, dark)' },
    knob: { key: 'chroma', label: 'Chromaticism', info: 'How far each chord slides away (by semitone or to a chord a third away) instead of moving within the key.', def: 70 },
    instruments: ['choir', 'violin', 'viola', 'cello', 'vcs', 'pipe'], cast: { sop: ['violin'], alto: ['choir'], ten: ['viola'], bass: ['cello'], low: ['vcs'], organ: ['pipe'] }, vol: { choir: 0.8, violin: 1, viola: 0.9, cello: 1, vcs: 0.6, pipe: 0.5 },
    lead: { parts: ['canto'], inst: 'violin', note: 'the top voice' }, roles: [[['canto'], 'Top voice'], [['voices'], 'Inner voices'], [['bassus'], 'Bass']], ranges: [[55, 84], [45, 76], [36, 60]], look: Object.assign({}, PAPER, { paper: '#e9e0d0', accent: '#5b1a18' }),
    build(R, piece, k) {
      const start = r(R, [2, 7, 9, 4]);
      const chromatic = n => { const out = []; let root = start, minor = true; for (let i = 0; i < n; i++) { out.push(C.mk(((root % 12) + 12) % 12, minor ? [0, 3, 7] : [0, 4, 7], ((root % 12) + 12) % 12, 'chr', minor ? C.NMIN : C.MAJ, ((root % 12) + 12) % 12, minor));
        if (R() < k) { const mv = r(R, [1, -1, 4, -4, 3, -3, 8]); root += mv; minor = R() < 0.6; } else { root += r(R, [5, 7, -5, 2]); minor = R() < 0.5; } } return out; };
      const sing = (ev, chs, d, slow) => { let prev = null; chs.forEach((c, i) => { const v = satb(c, prev, 70); prev = v; v.forEach((m, j) => ev.push([i * d, ['bass', 'ten', 'alto', 'sop'][j], m, d * 0.97, slow ? 0.42 : 0.5, j === 3 ? 'canto' : j === 0 ? 'bassus' : 'voices', slow && j === 3 && R() < 0.3 ? 'gl-1' : undefined])); }); };
      const diatonic = (ev, d) => { const chs = PH(R, start, false, 8); sing(ev, chs, d); return chs; };
      if (piece === 'tenebrae') { const a = chromatic(8), b = chromatic(8);
        return { title: r(R, ['Tenebrae factae sunt', 'O vos omnes', 'Tristis est anima mea']), keyPc: start, minor: true, beats: 4, sub: 4, tempo: 48,
          secs: [{ name: 'a', label: 'Darkness', bars: 4, chords: per(a, 2), events: (() => { const ev = []; sing(ev, a, 8, true); a.forEach((c, i) => ev.push([i * 8, 'low', fold(c.bass, [36, 50]), 8, 0.35, 'bassus'])); return ev; })() }, { name: 'b', label: 'Deeper', bars: 4, chords: per(b, 2), events: (() => { const ev = []; sing(ev, b, 8, true); return ev; })() }] };
      }
      const a = chromatic(8), b = chromatic(6);
      return { title: r(R, ['Moro, lasso, al mio duolo', 'Io parto', 'Beltà, poi che t\'assenti', 'Ardita zanzaretta']), keyPc: start, minor: true, beats: 4, sub: 4, tempo: 60,
        secs: [{ name: 'a', label: 'Moro (chromatic)', bars: 4, chords: per(a, 2), events: (() => { const ev = []; sing(ev, a, 8, true); return ev; })() },
          { name: 'b', label: 'Sudden quick diatonic', bars: 2, chords: per(PH(R, start, false, 8), 1), events: (() => { const ev = []; diatonic(ev, 4); return ev; })(), tf: 1.8 },
          { name: 'c', label: 'Chromatic again', bars: 3, chords: per(b, 2), events: (() => { const ev = []; sing(ev, b, 8, true); return ev; })() }] };
    } });

  // ── Joseph Haydn ──
  W.def({ after: true, cls: 'HaydnScore', name: 'algohaydn', salt: 0x4a7d, seed: 1791, idea: 'the architecture of the symphony and string quartet: sonata form (a theme, a second theme in a new key, development, return), every idea grown from a small motif, and wit: a sudden loud chord in a quiet movement, false endings.',
    describeAll: 'Quartets and symphonies', pieces: { quartet: 'String quartet (sonata form)', surprise: 'Symphony andante (with the surprise)', minuet: 'Minuet and trio' },
    knob: { key: 'wit', label: 'Wit', info: 'How many surprises: sudden loud chords, silences, false endings.', def: 60 },
    instruments: ['violin', 'viola', 'cello', 'vlns', 'vcs', 'cb', 'flute', 'oboe', 'bassoon', 'horn', 'trumpet', 'timp'], cast: { v1: ['violin'], v2: ['vlns'], va: ['viola'], vc: ['cello'], low: ['vcs'], cb: ['cb'], fl: ['flute'], ob: ['oboe'], bn: ['bassoon'], hn: ['horn'], tpt: ['trumpet'], timp: ['timp'] },
    vol: { violin: 1.1, viola: 0.9, cello: 1, vlns: 0.5, vcs: 0.6, cb: 0.6, flute: 0.9, oboe: 0.9, bassoon: 0.8, horn: 0.8, trumpet: 0.8, timp: 1 }, lead: { parts: ['theme'], inst: 'violin', note: 'the theme' },
    roles: [[['theme'], 'Theme'], [['accompaniment', 'winds'], 'Accompaniment and winds'], [['bass'], 'Bass'], [['timpani'], 'Timpani']], ranges: [[55, 92], [43, 84], [28, 60], [36, 50]], look: PAPER,
    build(R, piece, k) {
      const key = r(R, [7, 2, 0, 9]), I = chord(key, false, 'I'), V = chord(key, false, 'V'), dom = (key + 7) % 12;
      const motif = C.melody(R, per([I, I], 4), { range: [67, 79], rhythms: [[2, 2], [1, 1, 2], [3, 1]] }).slice(0, 5);
      const theme = (ev, t0, chs, who, tr) => { const mel = C.melody(R, per(chs, 4), { range: [64 + (tr || 0), 84 + (tr || 0)], rhythms: [[2, 2], [1, 1, 2], [4], [3, 1]], start: motif[0][1] + (tr || 0) }); motif.forEach(([t, m, l, v], i) => { if (mel[i]) mel[i] = [t, m + (tr || 0), l, v]; }); mel.forEach(([t, m, l, v]) => ev.push([t0 + t, who, m, l, v, 'theme'])); };
      const acc = (ev, t0, chs, alberti) => chs.forEach((c, i) => { const v = satb(c, null, 64); for (let s = 0; s < 16; s += alberti ? 2 : 4) { ev.push([t0 + i * 16 + s, 'v2', v[1 + (s / 2) % 2], 1.8, 0.35, 'accompaniment']); ev.push([t0 + i * 16 + s, 'va', v[1], 1.8, 0.3, 'accompaniment']); } ev.push([t0 + i * 16, 'vc', fold(c.bass, [36, 52]), 3, 0.5, 'bass']); ev.push([t0 + i * 16 + 8, 'vc', fold(c.bass, [36, 52]), 3, 0.45, 'bass']); });
      const phr = (kk, mn) => PH(R, kk, mn, 4);
      if (piece === 'surprise') { const a = phr(key, false), b = phr(key, false);
        return { title: 'Symphony No. ' + (88 + Math.floor(R() * 16)) + ', Andante', keyPc: key, minor: false, beats: 2, sub: 4, tempo: 72,
          secs: [{ name: 'p', label: 'The theme, very quietly', bars: 8, chords: per(a, 4), events: (() => { const ev = []; a.forEach((c, i) => [0, 2, 4, 6].forEach(s => ev.push([i * 8 + s, 'v1', fold(pcs(c)[s % 3] + 12, [67, 84]), 1, 0.25, 'theme'])) || ev.push([i * 8, 'vc', fold(c.bass, [36, 52]), 2, 0.25, 'bass']));
              if (k > 0.2) { const t = 7 * 8 - 2; satb(V, null, 70).concat([fold(V.root, [36, 48])]).forEach(m => ev.push([t, r(R, ['v2', 'ob', 'hn', 'fl']), m, 2, 1, 'winds'])); ev.push([t, 'timp', 36, 1, 1, 'timpani']); ev.push([t, 'tpt', fold(V.root + 12, [60, 76]), 2, 1, 'winds']); } return ev; })() },
            { name: 'v', label: 'Variation', bars: 8, chords: per(b, 4), events: (() => { const ev = []; b.forEach((c, i) => { for (let s = 0; s < 8; s++) ev.push([i * 8 + s, 'v1', fold(pcs(c)[s % 3] + 12 + (s % 2 ? 2 : 0), [67, 88]), 0.9, 0.4, 'theme']); ev.push([i * 8, 'vc', fold(c.bass, [36, 52]), 2, 0.4, 'bass']); ev.push([i * 8, 'fl', fold(pcs(c)[0] + 24, [72, 90]), 4, 0.35, 'winds']); }); return ev; })() }] };
      }
      if (piece === 'minuet') { const a = phr(key, false), b = phr((key + 5) % 12, false);
        const dance = (ev, chs, trio) => chs.forEach((c, i) => { ev.push([i * 12, 'vc', fold(c.bass, [36, 52]), 3, 0.55, 'bass']); [4, 8].forEach(s => pcs(c).forEach(p => ev.push([i * 12 + s, 'va', fold(p, [55, 70]), 2, 0.35, 'accompaniment']))); });
        return { title: 'Minuet and Trio', keyPc: key, minor: false, beats: 3, sub: 4, tempo: 132,
          secs: [{ name: 'm', label: 'Minuet', bars: 8, chords: per(a, 6), events: (() => { const ev = []; dance(ev, a.concat(a)); C.melody(R, per(a.concat(a), 3), { sub: 4, range: [67, 84], rhythms: [[4, 4, 4], [8, 4], [4, 2, 2, 4]] }).forEach(([t, m, l, v]) => ev.push([t, 'v1', m, l, v, 'theme'])); if (k > 0.5) ev.push([90, 'timp', 36, 1, 0.9, 'timpani']); return ev; })() },
            { name: 't', label: 'Trio (winds)', bars: 8, chords: per(b, 6), events: (() => { const ev = []; dance(ev, b.concat(b), true); C.melody(R, per(b.concat(b), 3), { sub: 4, range: [65, 82], rhythms: [[4, 4, 4], [12], [8, 4]] }).forEach(([t, m, l, v]) => ev.push([t, 'ob', m, l, v, 'theme'])); return ev; })() }] };
      }
      // sonata form: exposition (theme 1 in the tonic, transition, theme 2 in the dominant), development (sequences, minor), recapitulation (both in the tonic)
      const t1 = phr(key, false), t2 = phr(dom, false), dev = [phr((key + 9) % 12, true), phr((key + 2) % 12, true)].flat();
      const sec = (label, chs, fn) => { const ev = []; fn(ev, chs); return { name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: chs.length, chords: per(chs, 4), events: ev }; };
      const secs = [sec('First theme', t1, (ev, chs) => { theme(ev, 0, chs, 'v1'); acc(ev, 0, chs); }), sec('Second theme (in the dominant)', t2, (ev, chs) => { theme(ev, 0, chs, 'v1', -2); acc(ev, 0, chs, true); }),
        sec('Development', dev, (ev, chs) => { chs.forEach((c, i) => motif.forEach(([t, m, l, v]) => ev.push([i * 16 + t, i % 2 ? 'va' : 'v1', fold(m + (c.root - key), [55, 88]), l, v, 'theme']))); acc(ev, 0, chs, true); if (k > 0.5) ev.push([chs.length * 16 - 8, 'v1', 0, 0.1, 0.01, 'theme']); }),
        sec('Recapitulation', t1, (ev, chs) => { theme(ev, 0, chs, 'v1'); acc(ev, 0, chs); }), sec('Second theme (now in the tonic)', phr(key, false), (ev, chs) => { theme(ev, 0, chs, 'v1'); acc(ev, 0, chs, true); })];
      if (k > 0.4) secs.push(sec('False ending, then the real one', [I, V, I], (ev, chs) => { satb(I, null, 70).forEach(m => ev.push([0, 'v1', m, 4, 0.7, 'theme'])); satb(V, null, 70).forEach(m => ev.push([24, 'v2', m, 4, 0.4, 'accompaniment'])); satb(I, null, 70).forEach(m => ev.push([32, 'v1', m, 12, 0.6, 'theme'])); }));
      for (const s of secs) s.events = s.events.filter(e => e[2] > 0);
      return { title: 'String Quartet, Op. ' + r(R, [33, 50, 64, 76]) + ' No. ' + (1 + Math.floor(R() * 6)), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 120, secs };
    } });

  // ── Hector Berlioz ──
  W.def({ after: true, cls: 'BerliozScore', name: 'algoberlioz', salt: 0xbe21, seed: 1830, idea: 'the orchestra as a palette nobody had used: an idée fixe (one theme for the beloved) transformed in every movement, harps, bells, an offstage oboe, col legno strings, brass and timpani for the march to the scaffold, and the Dies irae chant parodied.',
    describeAll: 'Movements of a fantastic symphony', pieces: { reveries: 'Reveries (the idée fixe appears)', march: 'March to the scaffold', sabbath: 'Witches\' sabbath (bells, Dies irae)' },
    knob: { key: 'orchestra', label: 'Orchestra', info: 'How big the orchestra gets: strings alone, or with harps, brass, bells and percussion.', def: 70 },
    instruments: ['violin', 'vlns', 'vcs', 'cb', 'flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'trombone', 'tuba', 'timp', 'orch', 'chimes', 'charp', 'vpizz'], cast: { v1: ['vlns'], solo: ['violin'], low: ['vcs'], cb: ['cb'], fl: ['flute'], ob: ['oboe'], cl: ['clarinet'], bn: ['bassoon'], hn: ['horn'], tpt: ['trumpet'], tbn: ['trombone'], tuba: ['tuba'], timp: ['timp'], drum: ['orch'], bells: ['chimes'], harp: ['charp'], pizz: ['vpizz'] },
    vol: { violin: 1, vlns: 0.55, vcs: 0.6, cb: 0.6, flute: 1, oboe: 0.9, clarinet: 0.9, bassoon: 0.8, horn: 0.8, trumpet: 0.9, trombone: 0.9, tuba: 0.8, timp: 1, orch: 1, chimes: 0.8, charp: 1, vpizz: 0.8 }, lead: { parts: ['idée fixe'], inst: 'flute', note: 'the idée fixe' },
    roles: [[['idée fixe', 'dies irae'], 'Idée fixe and Dies irae'], [['strings', 'harps'], 'Strings and harps'], [['brass', 'winds'], 'Brass and winds'], [['percussion', 'bells'], 'Timpani, drums, bells']], ranges: [[55, 96], [28, 96], [36, 84], [35, 80]], look: PAPER,
    build(R, piece, k) {
      const key = r(R, [0, 7, 9]), minor = piece !== 'reveries', I = chord(key, minor, minor ? 'i' : 'I');
      const idee = C.melody(R, per(PH(R, key, minor, 8), 4), { range: [67, 88], rhythms: [[4, 4], [8], [2, 2, 4], [6, 2], [12, 4]] });
      const fixe = (ev, t0, who, tr, stretch, shape) => idee.forEach(([t, m, l, v]) => ev.push([t0 + t * (stretch || 1), who, m + (tr || 0), l * (stretch || 1), v, 'idée fixe', shape]));
      const big = k > 0.5;
      if (piece === 'reveries') { const chs = PH(R, key, false, 8);
        return { title: 'Symphonie fantastique: Rêveries, passions', keyPc: key, minor: false, beats: 4, sub: 4, tempo: 76,
          secs: [{ name: 'r', label: 'Reveries (strings)', bars: 8, chords: per(chs, 4), events: (() => { const ev = []; choral(ev, 0, chs, 16, ['low', 'v1', 'v1', 'v1'], 'strings', { vel: 0.3, shape: 'swell' }); return ev; })() },
            { name: 'i', label: 'The idée fixe', bars: 8, chords: per(chs, 4), events: (() => { const ev = []; fixe(ev, 0, 'fl'); fixe(ev, 0, 'v1', 0); chs.forEach((c, i) => { for (let s = 0; s < 16; s += 2) ev.push([i * 16 + s, 'low', fold(pcs(c)[(s / 2) % 3], [48, 62]), 1.5, 0.35, 'strings']); if (big) [0, 4, 8, 12].forEach(s => ev.push([i * 16 + s, 'harp', fold(pcs(c)[s / 4 % 3] + 12, [60, 84]), 4, 0.4, 'harps'])); }); return ev; })() }] };
      }
      if (piece === 'march') return { title: 'Symphonie fantastique: Marche au supplice', keyPc: key, minor: true, beats: 4, sub: 4, tempo: 72,
        secs: W.secs([['Timpani and pizzicato', 4, (ev, L) => { for (let t = 0; t < L; t += 2) ev.push([t, 'timp', t % 8 ? 36 : 38, 1, 0.6, 'percussion']); for (let t = 0; t < L; t += 4) ev.push([t, 'pizz', fold(key + 12 * 5 + r(R, [0, 7, 3]), [48, 72]), 1, 0.5, 'strings']); }],
          ['The march (descending scale)', 8, (ev, L) => { const sc = W.ladder(key, C.NMIN, 36, 64).reverse(); sc.forEach((m, i) => i * 4 < L && ev.push([i * 4, 'low', m, 4, 0.7, 'strings'])); sc.forEach((m, i) => i * 4 < L && ev.push([i * 4, 'bn', m, 4, 0.6, 'winds'])); for (let t = 0; t < L; t += 8) { ev.push([t, 'timp', 36, 1, 0.7, 'percussion']); if (big) ev.push([t, 'drum', 38, 1, 0.6, 'percussion']); } }],
          ['Brass fanfare', 8, (ev, L) => { for (let t = 0; t < L; t += 8) { [0, 4, 7].forEach((x, i) => ev.push([t, ['tbn', 'hn', 'tpt'][i], fold(key + x + 48 + 12 * i, [40, 82]), 2, 0.85, 'brass'])); ev.push([t + 3, 'tpt', fold(key + 67, [62, 82]), 1, 0.8, 'brass']); ev.push([t + 4, 'tuba', fold(key + 36, [36, 48]), 4, 0.7, 'brass']); } for (let t = 0; t < L; t += 2) ev.push([t, 'drum', t % 4 ? 38 : 39, 1, 0.6, 'percussion']); }],
          ['The idée fixe, cut off', 2, (ev, L) => { fixe(ev, 0, 'cl'); for (let t = 0; t < L; t++) if (t > 16) { ev.push([20, 'v1', fold(key + 60, [55, 72]), 2, 1, 'strings']); ev.push([20, 'drum', 49, 2, 1, 'percussion']); ev.push([20, 'timp', 36, 2, 1, 'percussion']); break; } }]], 4, 4, I) };
      // the Dies irae (13th-century chant, as Berlioz used it), in long notes on tuba and bells
      const dies = [0, -2, 0, -3, -2, -5, -3, -3, 0, -2, 0, -3, -2, -5, -3, -3].map(x => x + key + 48);
      return { title: 'Symphonie fantastique: Songe d\'une nuit du sabbat', keyPc: key, minor: true, beats: 4, sub: 4, tempo: 104,
        secs: W.secs([['Witches gather (tremolo, glissandi)', 4, (ev, L) => { for (let i = 0; i < 6; i++) ev.push([i * 2, 'v1', 72 + i, 6, 0.3, 'strings', 'gs-12']); ev.push([0, 'low', key + 36, L, 0.3, 'strings', 'swell']); }],
          ['The idée fixe, grotesque (E-flat clarinet)', 4, (ev, L) => fixe(ev, 0, 'cl', 12, 0.5, undefined)],
          ['Bells and the Dies irae', 8, (ev, L) => { for (let t = 0; t < L; t += 16) [60, 55].forEach(m => ev.push([t, 'bells', key + m, 8, 0.7, 'bells'])); dies.forEach((m, i) => { ev.push([i * 8, 'tuba', fold(m - 12, [33, 52]), 8, 0.75, 'dies irae']); if (big) ev.push([i * 8, 'bn', fold(m, [40, 60]), 8, 0.6, 'dies irae']); }); }],
          ['Round dance and Dies irae together', 8, (ev, L) => { const fug = C.melody(R, per(PH(R, key, true, 8), 4), { range: [60, 79], rhythms: [[1, 1, 2], [2, 2], [1, 1, 1, 1]] }); fug.forEach(([t, m, l, v]) => ev.push([t, 'v1', m, l, v, 'strings'])); dies.forEach((m, i) => ev.push([i * 8, 'tbn', fold(m, [43, 60]), 8, 0.7, 'dies irae'])); for (let t = 0; t < L; t += 4) ev.push([t, 'timp', 36, 1, 0.7, 'percussion']); }]], 4, 4, I) };
    } });

  // ── Richard Wagner ──
  W.def({ after: true, cls: 'WagnerScore', name: 'algowagner', salt: 0x3a9e, seed: 1859, idea: 'chromatic harmony that never comes to rest (the yearning half-diminished chord, resolutions dodged into new keys), leitmotifs (short themes that stand for characters) woven through an endless orchestral melody, and an immense orchestral sound.',
    describeAll: 'Preludes and leitmotifs', pieces: { tristan: 'Prelude of yearning (unresolved)', rhine: 'Prelude from the depths (one chord, rising)', valkyries: 'Ride (brass leitmotif over string figures)' },
    knob: { key: 'chroma', label: 'Chromatic', info: 'How often a resolution is dodged: the expected chord replaced by a new tension a semitone away.', def: 70 },
    instruments: ['vlns', 'vcs', 'cb', 'violin', 'cello', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'trombone', 'tuba', 'charp', 'timp'], cast: { str: ['vlns'], low: ['vcs'], cb: ['cb'], vn: ['violin'], vc: ['cello'], ob: ['oboe'], cl: ['clarinet'], bn: ['bassoon'], hn: ['horn'], tpt: ['trumpet'], tbn: ['trombone'], tuba: ['tuba'], harp: ['charp'], timp: ['timp'] },
    vol: { vlns: 0.55, vcs: 0.65, cb: 0.7, violin: 1, cello: 1.1, oboe: 0.9, clarinet: 0.9, bassoon: 0.8, horn: 0.9, trumpet: 0.9, trombone: 0.9, tuba: 0.8, charp: 1, timp: 1 }, lead: { parts: ['leitmotif'], inst: 'cello', note: 'the leitmotifs' },
    roles: [[['leitmotif'], 'Leitmotifs'], [['harmony'], 'Harmony'], [['brass'], 'Brass'], [['figures'], 'String figures']], ranges: [[40, 92], [36, 88], [28, 84], [48, 96]], look: { paper: '#1a1410', line: 'rgba(255,220,180,.1)', ink: '#f5e6cf', ink2: 'rgba(245,230,207,.55)', accent: '#c9302c', inks: ['#c9302c', '#e0b04c', '#7aa6c2', '#9fb57c', '#d4c4a8'] },
    build(R, piece, k) {
      const key = r(R, [9, 4, 3, 10]);
      if (piece === 'rhine') { const E = chord(key, false, 'I');      // one chord, arpeggiated by more and more horns and strings, rising out of a low drone
        return { title: 'Das Rheingold: Vorspiel', keyPc: key, minor: false, beats: 3, sub: 4, tempo: 76,
          secs: W.secs([['The drone', 3, (ev, L) => { ev.push([0, 'cb', key + 24, L, 0.5, 'harmony']); ev.push([4, 'bn', key + 31, L - 4, 0.4, 'harmony']); }], ['Horns, one by one', 6, (ev, L) => { ev.push([0, 'cb', key + 24, L, 0.5, 'harmony']); for (let t = 0, i = 0; t < L; t += 6, i++) [0, 7, 12, 16, 19, 24].slice(0, 1 + i % 6).forEach((x, j) => ev.push([t + j, 'hn', key + 36 + x, 5, 0.45, 'leitmotif'])); }],
            ['Waters (strings)', 6, (ev, L) => { ev.push([0, 'cb', key + 24, L, 0.5, 'harmony']); const arp = [0, 4, 7, 12, 16, 19, 24, 19, 16, 12, 7, 4]; for (let t = 0; t < L; t++) { ev.push([t, 'low', key + 48 + arp[t % 12] - 12, 1, 0.35, 'figures']); if (t > L / 3) ev.push([t, 'str', key + 60 + arp[(t + 6) % 12], 1, 0.3, 'figures']); } }],
            ['The whole orchestra in one chord', 6, (ev, L) => { ev.push([0, 'cb', key + 24, L, 0.6, 'harmony']); const arp = [0, 4, 7, 12, 16, 19]; for (let t = 0; t < L; t++) { ev.push([t, 'str', key + 60 + arp[t % 6] + 12 * (t % 12 >= 6), 1, 0.4, 'figures']); ev.push([t, 'low', key + 48 + arp[(t + 3) % 6], 1, 0.4, 'figures']); } for (let t = 0; t < L; t += 6) ev.push([t, 'hn', key + 48 + r(R, [0, 4, 7]), 6, 0.55, 'leitmotif']); }]], 3, 4, E) };
      }
      // the yearning chord: a half-diminished seventh resolving into a dominant seventh, then the resolution dodged
      const yearn = root => [C.mk(root % 12, [0, 3, 6, 10], root % 12, 'ø', C.NMIN, key), C.mk((root + 4) % 12, [0, 4, 7, 10], (root + 4) % 12, 'V7', C.MAJ, key)];
      const chain = n => { const out = []; let root = key + 5; for (let i = 0; i < n; i++) { out.push(...yearn(root)); root += R() < k ? r(R, [1, 3, -2]) : 5; } return out; };
      if (piece === 'valkyries') { const chs = chain(4), motif = [[0, 0, 3], [3, 0, 1], [4, 5, 2], [6, 3, 2], [8, 7, 6]];
        return { title: 'Die Walküre: Ride', keyPc: key, minor: true, beats: 3, sub: 4, tempo: 96,
          secs: W.secs([['String figures', 4, (ev, L) => { for (let t = 0; t < L; t++) ev.push([t, 'str', key + 72 + [0, 3, 7, 12, 7, 3][t % 6] - (t % 24 > 12 ? 1 : 0), 0.9, 0.35 + 0.1 * (t % 6 === 0), 'figures']); }], ['Horns: the leitmotif', 8, (ev, L) => { for (let t = 0; t < L; t++) ev.push([t, 'str', key + 72 + [0, 3, 7, 12, 7, 3][t % 6], 0.9, 0.35, 'figures']); for (let b = 0; b < L / 12; b += 2) motif.forEach(([dt, x, l]) => ev.push([b * 12 + dt, b % 4 ? 'tbn' : 'hn', key + 50 + x + (b % 4 ? -12 : 0), l, 0.8, 'leitmotif'])); }],
            ['Full brass', 8, (ev, L) => { for (let t = 0; t < L; t++) ev.push([t, 'str', key + 72 + [0, 3, 7, 12, 7, 3][t % 6], 0.9, 0.4, 'figures']); for (let b = 0; b < L / 12; b += 2) motif.forEach(([dt, x, l]) => { ev.push([b * 12 + dt, 'tpt', key + 62 + x, l, 0.85, 'brass']); ev.push([b * 12 + dt, 'tbn', key + 50 + x, l, 0.8, 'brass']); }); for (let t = 0; t < L; t += 12) ev.push([t, 'timp', 36, 1, 0.7, 'brass']); }]], 3, 4, W.field(key, C.NMIN)) };
      }
      const chs = chain(6), sigh = [[0, 0, 4], [4, 1, 4], [8, 2, 2], [10, 3, 6]];
      return { title: 'Tristan und Isolde: Vorspiel', keyPc: key, minor: true, beats: 4, sub: 4, tempo: 54,
        secs: [{ name: 'y', label: 'Yearning (cellos, then oboes)', bars: chs.length, chords: per(chs, 4), events: (() => { const ev = []; chs.forEach((c, i) => { const t = i * 16; if (i % 2 === 0) { sigh.forEach(([dt, x, l]) => ev.push([t + dt, i % 4 ? 'ob' : 'vc', fold(c.root + 12 + x, [55, 84]), l, 0.55, 'leitmotif', 'swell'])); }
              satb(c, null, 64).forEach((m, j) => ev.push([t, ['low', 'cl', 'bn', 'str'][j], m, 15, 0.32, 'harmony', 'swell'])); if (i % 2) ev.push([t, 'harp', fold(c.root, [48, 60]), 4, 0.3, 'harmony']); });
              ev.push([chs.length * 16 - 16, 'cb', fold(key, [28, 40]), 16, 0.5, 'harmony']); return ev; })() }] };
    } });

  // ── Maurice Ravel ──
  W.def({ after: true, cls: 'RavelScore', name: 'algoravel', salt: 0x2a7e, seed: 1928, idea: 'orchestral colour and texture as the subject: one melody repeated over a snare-drum ostinato, each time in a new instrumental colour, in one long crescendo; and dawn painted by murmuring flutes and harps under a rising string melody.',
    describeAll: 'Crescendos and dawns', pieces: { bolero: 'One melody, ever-changing colour (crescendo)', dawn: 'Daybreak (murmuring flutes and harps)' },
    knob: { key: 'crescendo', label: 'Crescendo', info: 'How far the orchestra grows from the first statement to the last.', def: 80 },
    instruments: ['flute', 'clarinet', 'bassoon', 'oboe', 'saxello', 'tenorsax', 'trumpet', 'horn', 'trombone', 'vlns', 'vcs', 'cb', 'vpizz', 'charp', 'glock', 'orch', 'gong'], cast: { fl: ['flute'], cl: ['clarinet'], bn: ['bassoon'], ob: ['oboe'], ssx: ['saxello'], tsx: ['tenorsax'], tpt: ['trumpet'], hn: ['horn'], tbn: ['trombone'], str: ['vlns'], low: ['vcs'], cb: ['cb'], pizz: ['vpizz'], harp: ['charp'], cel: ['glock'], snare: ['orch'], gong: ['gong'] },
    vol: { flute: 1, clarinet: 0.9, bassoon: 0.8, oboe: 0.9, saxello: 0.9, tenorsax: 0.9, trumpet: 0.8, horn: 0.8, trombone: 0.8, vlns: 0.55, vcs: 0.6, cb: 0.6, vpizz: 0.9, charp: 1, glock: 0.6, orch: 0.9, gong: 0.6 }, lead: { parts: ['melody'], inst: 'flute', note: 'the melody' },
    roles: [[['melody'], 'Melody'], [['accompaniment', 'harps'], 'Accompaniment'], [['bass'], 'Bass'], [['snare'], 'Snare drum']], ranges: [[48, 96], [40, 96], [28, 52], [35, 55]], look: { paper: '#f6f1ea', line: 'rgba(0,0,0,.1)', ink: '#14213d', ink2: 'rgba(20,33,61,.55)', accent: '#c1121f', inks: ['#c1121f', '#14213d', '#fca311', '#2a9d8f', '#7b2cbf'] },
    build(R, piece, k) {
      const key = r(R, [0, 2, 9]);
      if (piece === 'dawn') { const prog = PH(R, key, false, 8);
        return { title: 'Daphnis et Chloé: Lever du jour', keyPc: key, minor: false, beats: 4, sub: 4, tempo: 66,
          secs: [{ name: 'm', label: 'Murmuring', bars: 8, chords: per(prog, 4), events: (() => { const ev = []; prog.forEach((c, i) => { const p = pcs(c); for (let s = 0; s < 16; s += 0.5) ev.push([i * 16 + s, s % 1 ? 'cl' : 'fl', fold(p[Math.floor(s * 2) % 3] + 12 * (1 + (Math.floor(s) % 2)), [62, 92]), 0.5, 0.25, 'accompaniment']); [0, 4, 8, 12].forEach(s => ev.push([i * 16 + s, 'harp', fold(p[s / 4 % 3], [48, 84]) + 12 * (s % 8 ? 1 : 0), 4, 0.35, 'harps'])); ev.push([i * 16, 'cb', fold(c.bass, [28, 45]), 16, 0.35, 'bass']); });
              C.melody(R, per(prog, 4), { range: [48, 72], rhythms: [[8], [4, 4], [12, 4]] }).forEach(([t, m, l, v]) => ev.push([t, 'low', m, l, v * 0.8, 'melody', 'swell'])); return ev; })() }] };
      }
      const prog = [C.chord(key, false, 'I'), C.chord(key, false, 'I'), C.chord(key, false, 'V7'), C.chord(key, false, 'I')], beats = per(prog.concat(prog), 3);
      const mel = C.melody(R, beats, { sub: 4, range: [62, 79], rhythms: [[4, 2, 2, 4], [1, 1, 2, 8], [6, 2, 4], [12]] });
      const voices = [['fl'], ['cl'], ['bn'], ['ob'], ['ssx'], ['tsx'], ['tpt', 'fl'], ['hn', 'cel', 'fl'], ['tbn', 'ob', 'cl'], ['str', 'fl', 'ob'], ['str', 'tpt', 'hn', 'tsx']];
      const stmt = (ev, i) => { const n = Math.min(voices.length, Math.round(1 + i * (voices.length - 1) / 6)), vs = voices[Math.min(voices.length - 1, i)], loud = 0.25 + 0.6 * k * i / 6;
        vs.forEach((w, j) => mel.forEach(([t, m, l]) => ev.push([t, w, m + (j === 1 ? 12 : j === 2 ? -12 : j === 3 ? 7 : 0), l, loud, 'melody'])));
        for (let b = 0; b < 8; b++) { const t = b * 12; [[0, 1], [1.33, 0.5], [1.67, 0.5], [2, 1], [4, 1], [5.33, 0.5], [5.67, 0.5], [6, 1], [7.33, 0.5], [7.67, 0.5], [8, 1], [9.33, 0.5], [9.67, 0.5], [10, 0.5], [10.33, 0.5], [10.67, 0.5], [11, 0.5], [11.33, 0.5], [11.67, 0.5]].forEach(([s]) => ev.push([t + s, 'snare', 38, 1, 0.25 + 0.5 * k * i / 6, 'snare'])); }
        for (let b = 0; b < 8; b++) { const c = prog[b % 4]; ev.push([b * 12, 'pizz', fold(c.root, [40, 55]), 2, 0.4 + 0.3 * k * i / 6, 'bass']); ev.push([b * 12 + 8, 'pizz', fold(c.root + 7, [40, 60]), 2, 0.35 + 0.3 * k * i / 6, 'bass']); if (i >= 3) pcs(c).forEach(p => ev.push([b * 12 + 4, 'harp', fold(p, [55, 72]), 2, 0.35, 'harps'])); if (i >= 5) ev.push([b * 12, 'low', fold(c.root, [36, 50]), 12, 0.4, 'accompaniment']); } };
      const secs = Array.from({ length: 7 }, (_, i) => ({ name: 's' + i, label: 'Statement ' + (i + 1) + ': ' + voices[Math.min(voices.length - 1, i)].join(', ').replace(/\bfl\b/, 'flute').replace(/\bcl\b/, 'clarinet').replace(/\bbn\b/, 'bassoon').replace(/\bob\b/, 'oboe').replace(/\bssx\b/, 'soprano sax').replace(/\btsx\b/, 'tenor sax').replace(/\btpt\b/, 'trumpet').replace(/\bhn\b/, 'horn').replace(/\bcel\b/, 'celesta').replace(/\btbn\b/, 'trombone').replace(/\bstr\b/, 'strings'), bars: 8, chords: beats, events: (() => { const ev = []; stmt(ev, i); return ev; })() }));
      secs.push({ name: 'mod', label: 'The sudden modulation and collapse', bars: 2, chords: per([C.chord((key + 4) % 12, false, 'I')], 6), events: (() => { const ev = []; for (let m = 48; m < 84; m += 4) ev.push([0, r(R, ['str', 'tpt', 'tbn', 'hn']), m + 4, 12, 0.9, 'melody']); ev.push([12, 'gong', 52, 12, 0.9, 'snare']); for (let m = 40; m < 80; m += 3) ev.push([12, r(R, ['tbn', 'str', 'hn']), m, 8, 0.9, 'melody', 'gl-3']); return ev; })() });
      return { title: 'Boléro', keyPc: key, minor: false, beats: 3, sub: 4, tempo: 72, secs };
    } });
})();
