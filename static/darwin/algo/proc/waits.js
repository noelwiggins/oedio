/* AlgoWaits: songs built the way Tom Waits built his, in his two periods.
   Early (1973–80): the piano ballad of the late-night lounge, on Tin Pan Alley changes (ii–V–I, turnarounds, secondary
   dominants, a diminished passing chord), played on tenor sax over a two-feel bass and brushes with strings and a muted trumpet, played
   with rubato; and the "nighthawk" blues, a talking tenor over a walking bass, as in his beat-poetry pieces.
   Late (1983–2011): the junkyard stomp (brake drums, anvil, bass drum, a marimba and bass ostinato, low brass blasts, an
   angular guitar, the tune hollered on trumpet, a minor blues or a one-chord vamp); the cabaret waltz or tango after Kurt
   Weill (minor keys, oom-pah tuba, a chromatic lament in the bass, the Neapolitan chord); the sideshow march or sea
   shanty for a street band; and the parlor ballad on a tired upright piano and pump organ.
   All melodies, changes, riffs and solos are written by rule from the seed; nothing is taken from his records, and the
   titles are made up. A step is one beat. */
(function () {
  'use strict';
  const { rng } = window.Proc, J = window.Jazz, I = () => window.Proc.INSTRUMENTS;
  const NM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const fold = (m, r) => { while (m < r[0]) m += 12; while (m > r[1]) m -= 12; return m; };
  const fit = (m, inst) => fold(m, I()[inst].range);
  const pick = (ens, list) => list.find(x => ens.includes(x)) || null;
  const ROMAN = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
  // a chord from a degree, e.g. "ii7", "V7b9", "bVI", "#iv°7", "i/bVII" (a slash names the bass by degree)
  function deg(key, d) {
    const [main, bassD] = d.split('/'), m = main.match(/^([b#]?)(iii|ii|iv|vii|vi|v|i|III|II|IV|VII|VI|V|I)(.*)$/);
    if (!m) throw new Error('degree ' + d);
    const acc = m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0, lower = m[2] === m[2].toLowerCase(), root = ((key + ROMAN[m[2].toUpperCase()] + acc) % 12 + 12) % 12;
    let s = m[3], q;
    if (s === '°7' || s === 'o7') q = 'dim7'; else if (s === 'ø7') q = 'm7b5';
    else if (lower) q = s === '' ? 'm' : s === '7' ? 'm7' : s === '6' ? 'm6' : s === 'maj7' ? 'mMaj7' : 'm' + s;
    else q = s;
    let sym = NM[root] + q;
    if (bassD) { const b = bassD.match(/^([b#]?)(III|II|IV|VII|VI|V|I|iii|ii|iv|vii|vi|v|i)$/); const bp = ((key + ROMAN[b[2].toUpperCase()] + (b[1] === 'b' ? -1 : b[1] === '#' ? 1 : 0)) % 12 + 12) % 12; sym += '/' + NM[bp]; }
    const c = J.chord(sym); if (!c) throw new Error('chord ' + sym); return c;
  }
  // a form: bars of degrees (two chords to a bar when written "ii7 V7"), in a meter of 3 or 4 beats
  function form(key, list, meter) {
    const bars = list.map(b => { const d = b.split(' '); const n = d.length === 1 ? [meter] : meter === 3 ? [2, 1] : [2, 2]; return d.map((x, i) => [deg(key, x), n[i]]); });
    const beats = [], barStart = []; for (const bar of bars) { barStart.push(beats.length); for (const [c, n] of bar) for (let i = 0; i < n; i++) beats.push(c); }
    return { bars, beats, barStart, meter };
  }
  const W1 = ['Tin', 'Rusty', 'Midnight', 'Gravel', 'Neon', 'Sawdust', 'Paper', 'Crooked', 'Lonesome', 'Barrel', 'Cinder', 'Whiskey', 'Salt', 'Broken', 'Sixpenny', 'Flophouse', 'Lantern', 'Ragged', 'Velvet', 'Cold'];
  const W2 = ['Lullaby', 'Waltz', 'Parade', 'Boulevard', 'Hotel', 'Carnival', 'Harbor', 'Diner', 'Rain', 'Train', 'Moon', 'Railyard', 'Overcoat', 'Sailor', 'Tango', 'Hymn', 'Alley', 'Calliope', 'Freight', 'Serenade'];
  const PIECES = {
    ballad: { period: 'early', name: 'Piano ballad', tempo: 66 }, nighthawk: { period: 'early', name: 'Nighthawk blues', tempo: 126 },
    junkyard: { period: 'late', name: 'Junkyard stomp', tempo: 96 }, cabaret: { period: 'late', name: 'Cabaret waltz or tango', tempo: 120 },
    march: { period: 'late', name: 'Sideshow march', tempo: 112 }, parlor: { period: 'late', name: 'Parlor ballad', tempo: 76 },
  };
  // the changes
  const BALLAD_A = [['Imaj7', 'vi7', 'ii7 V7', 'Imaj7 vi7', 'ii7', 'V7', 'iii7 VI7', 'ii7 V7'], ['Imaj7', 'I7', 'IVmaj7', 'iv6', 'iii7', 'VI7', 'ii7 V7', 'I6'], ['Imaj7 vi7', 'ii7 V7', 'Imaj7 vi7', 'ii7 V7', 'IVmaj7', '#iv°7', 'Imaj7 VI7', 'ii7 V7'], ['Imaj7', '#i°7', 'ii7', 'V7', 'iii7', 'biii°7', 'ii7', 'V7']];
  const BALLAD_B = [['IVmaj7', 'iv6', 'Imaj7', 'VI7', 'II7', 'II7', 'ii7', 'V7'], ['iii7', 'VI7', 'ii7', 'V7', 'iii7', 'VI7', 'II7', 'V7sus V7']];
  const NIGHT = [['I7', 'IV7', 'I7', 'v7 I7', 'IV7', '#iv°7', 'I7', 'VI7', 'ii7', 'V7', 'I7 VI7', 'ii7 V7'], ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7']];
  const JUNK_V = [['i7', 'i7', 'i7', 'i7', 'iv7', 'iv7', 'i7', 'i7', 'bVI7', 'V7', 'i7', 'i7'], ['i7', 'i7', 'bVII', 'i7', 'i7', 'i7', 'bVII', 'i7', 'iv7', 'bVII', 'i7', 'i7']];
  const CAB_V = [['i', 'i/bVII', 'bVI', 'V7', 'i', 'i/bVII', 'bVI', 'V7', 'iv', 'i', 'bII', 'V7', 'i', 'iv', 'V7', 'i'], ['i', 'V7', 'V7', 'i', 'i', 'iv', 'V7', 'i', 'iv', 'i', 'V7', 'i', 'bVI', 'bII', 'V7', 'i']];
  const CAB_C = [['bVI', 'bVII', 'i', 'i', 'iv', 'V7', 'i', 'i'], ['iv', 'i', 'iv', 'i', 'bII', 'V7', 'i', 'V7']];
  const MARCH = { minor: [['i', 'i', 'iv', 'i', 'i', 'bVII', 'V7', 'i'], ['IV', 'IV', 'i', 'i', 'bVI', 'bVI', 'V7', 'V7']], major: [['I', 'I', 'V7', 'V7', 'V7', 'V7', 'I', 'I'], ['IV', 'IV', 'I', 'I', 'II7', 'II7', 'V7', 'V7']] };
  const PARLOR = [['I', 'IV', 'I', 'V', 'I', 'IV', 'V', 'I'], ['I', 'vi', 'IV', 'V', 'I', 'vi', 'ii', 'V'], ['IV', 'I', 'vi', 'IV', 'I', 'V', 'I', 'I'], ['IV', 'IV', 'I', 'vi', 'ii', 'V', 'I', 'I']];
  // rhythm cells for a two-bar phrase: [beat, length]
  const CELL = {
    4: [[[0, 1], [1, 1], [2, 1.5], [3.5, 0.5], [4, 3]], [[0.5, 0.5], [1, 1], [2, 0.5], [2.5, 1.5], [4, 1], [5, 2]], [[0, 2], [2, 1], [3, 1], [4, 4]], [[1, 0.5], [1.5, 0.5], [2, 1], [3, 1], [4, 2.5]], [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 1.5], [4, 0.5], [4.5, 0.5], [5, 2]], [[0, 1.5], [1.5, 0.5], [2, 2], [4.5, 0.5], [5, 0.5], [5.5, 2]]],
    3: [[[0, 1], [1, 1], [2, 1], [3, 3]], [[0, 2], [2, 1], [3, 2], [5, 1]], [[0, 1.5], [1.5, 0.5], [2, 1], [3, 3]], [[1, 1], [2, 1], [3, 2], [5, 1]]],
  };
  const PENTA = [0, 3, 5, 6, 7, 10];
  // a melody for a form: phrases of two bars, chord tones on the strong beats, steps between; a "holler" leans on the
  // blue notes of the minor pentatonic and lands long; a "croon" stays close and ends on the third or fifth
  function melody(R, F, range, style, tonic) {
    const out = [], meter = F.meter, cells = CELL[meter], memo = {};
    let m = Math.round((range[0] + range[1]) / 2), motif = cells[Math.floor(R() * cells.length)];
    for (let b0 = 0; b0 < F.bars.length; b0 += 2) {
      const key = F.bars.slice(b0, b0 + 2).map(b => b.map(([c]) => c.sym).join(',')).join('|') + (b0 + 2 >= F.bars.length ? 'end' : '');
      const start = F.barStart[b0];
      if (memo[key] && R() < 0.7) { for (const n of memo[key]) out.push([n[0] + start, n[1], n[2], n[3], n[4]]); continue; }
      const last = b0 + 2 >= F.bars.length, rh = last ? [[0, 1], [1, 1], [meter, meter * 2 - 1.5]] : (R() < 0.6 ? motif : cells[Math.floor(R() * cells.length)]);
      const notes = [];
      for (const [at, len] of rh) {
        const bi = Math.min(F.beats.length - 1, start + Math.floor(at)), c = F.beats[bi];
        if (bi >= F.beats.length || (b0 + 1 >= F.bars.length && at >= meter)) continue;
        const strong = at % 1 === 0 && (Math.floor(at) % meter === 0 || len >= 1.5);
        let pool;
        if (style === 'holler') pool = PENTA.map(x => (tonic + x) % 12);
        else pool = strong ? c.tones.slice(0, 3).map(x => (c.root + x) % 12) : c.scale.map(x => (c.root + x) % 12);
        if (last && at >= meter) pool = style === 'holler' ? [tonic % 12] : [(c.root + c.tones[style === 'croon' ? 1 : 0]) % 12];
        const cand = []; for (let x = range[0]; x <= range[1]; x++) if (pool.includes(x % 12)) cand.push(x);
        const leap = style === 'holler' ? 7 : style === 'hymn' ? 3 : 4;
        const near = cand.filter(x => Math.abs(x - m) <= leap && x !== m), choice = near.length ? near : cand;
        m = choice[Math.floor(R() * choice.length)] ?? m;
        notes.push([Math.floor(at), at % 1, len * 0.92, m, 0.62 + 0.15 * strong + 0.08 * R()]);
      }
      memo[key] = notes; for (const n of notes) out.push([n[0] + start, n[1], n[2], n[3], n[4]]);
    }
    return out;
  }

  class WaitsScore {
    constructor(seed) {
      this.seed = seed; this.R = rng(seed ^ 0x7a17); this.step = 0;
      this.ctl = { period: 'early', early: 'side', late: 'side', tempo: 0, grit: 50, rubato: 50, ens: [] };
      this.P = null; this.st = {}; this.imps = {};
    }
    sig() { return [this.ctl.period, this.ctl.early, this.ctl.late].join('|'); }
    // rubato: the ballads slow into the end of each phrase and breathe at the end of the song
    stepSec() {
      const P = this.P, base = 60 / Math.max(40, this.tempo()); if (!P) return base;
      const T = P.tune; if (!T || !T.rubato) return base;
      const [kind] = T.segs[P.si] || [''], F = T.forms[(T.segs[P.si] || [])[1]]; if (!F) return base;
      const r = this.ctl.rubato / 100, b = P.segT % F.beats.length, bar = F.barStart.filter(x => x <= b).length - 1, inBar = b - F.barStart[bar], meter = F.meter;
      let f = 1 + 0.05 * r * Math.sin(P.segT * 0.7);
      if (bar % 4 === 3 && inBar >= meter - 2) f += 0.22 * r * (inBar - meter + 3) / 2;     // the end of a four-bar phrase
      if (bar % 8 === 7 && inBar === meter - 1) f += 0.2 * r;
      if (kind === 'tag') f += 0.6 * r * (P.segT / T.segs[P.si][2] / F.beats.length);
      return base * f;
    }
    tempo() { const T = this.P && this.P.tune; return this.ctl.tempo || (T ? T.tempo : 90); }
    // no voices: the sung line goes to the horn or string that would carry it in that kind of song
    cast(kind) {
      const e = this.ctl.ens || [], late = this.ctl.period === 'late';
      const SING = { ballad: ['tenor', 'harmon', 'trumpet', 'clarinet'], junkyard: ['trumpet', 'clarinet', 'trombone'], cabaret: ['trumpet', 'clarinet', 'violin'],
        march: ['clarinet', 'trombone'], parlor: ['violin', 'harmon', 'clarinet'], nighthawk: ['tenor'] };
      return { piano: pick(e, late ? ['upiano', 'piano'] : ['piano', 'upiano']), bass: pick(e, ['upright']), drums: pick(e, ['kit']), junk: pick(e, ['junk']), voice: pick(e, SING[kind] || ['tenor', 'trumpet', 'clarinet']), crowd: null,
        mute: pick(e, ['harmon', 'trumpet']), trumpet: pick(e, ['trumpet', 'harmon']), tenor: pick(e, ['tenor']), clar: pick(e, ['clarinet']), bcl: pick(e, ['bassclar']), tbn: pick(e, ['trombone']), tuba: pick(e, ['tuba']),
        vln: pick(e, ['violin']), vc: pick(e, ['cello']), organ: pick(e, ['organ']), mar: pick(e, ['marimba']), glock: pick(e, ['glock']), gtr: pick(e, ['guitar']) };
    }
    build() {
      const c = this.ctl, R = this.R, choice = c.period === 'early' ? c.early : c.late;
      const kinds = choice !== 'side' ? [choice] : c.period === 'early' ? ['ballad', 'nighthawk', 'ballad'] : (() => { const k = ['junkyard', 'cabaret', 'parlor', 'march']; for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; } return k; })();
      this.P = { sig: this.sig(), tunes: kinds.map(k => this.tune(k)), ti: 0, si: 0, segT: 0, perf: this.P ? this.P.perf : 0 };
      this.P.tune = this.P.tunes[0]; this.imps = {};
    }
    title() { const R = this.R; return `${W1[Math.floor(R() * W1.length)]} ${W2[Math.floor(R() * W2.length)]}`; }
    tune(kind) {
      const R = this.R, g = this.ctl.grit / 100, P = PIECES[kind], title = this.title(), r = a => a[Math.floor(R() * a.length)];
      if (kind === 'ballad') {
        const key = r([0, 3, 5, 10, 7, 8]), A1 = form(key, r(BALLAD_A), 4), A2 = form(key, r(BALLAD_A), 4), B = form(key, r(BALLAD_B), 4), tag = form(key, ['ii7 V7', 'ii7 V7', 'Imaj7', 'Imaj7'], 4), intro = form(key, ['ii7 V7', 'iii7 VI7', 'ii7 V7', 'V7sus V7'], 4);
        const forms = { intro, A1, A2, B, tag }, mel = { A1: melody(R, A1, [55, 70], 'croon'), A2: melody(R, A2, [55, 70], 'croon'), B: melody(R, B, [57, 72], 'croon') };
        return { kind, title, key, minor: false, meter: 4, tempo: P.tempo, rubato: true, forms, mel, period: 'early',
          segs: [['intro', 'intro', 1, 'piano'], ['verse', 'A1', 1, 'voice'], ['verse', 'A2', 1, 'voice'], ['bridge', 'B', 1, 'voice'], ['verse', 'A1', 1, 'voice'], ['solo', 'A2', 1, 'mute'], ['bridge', 'B', 1, 'voice'], ['verse', 'A1', 1, 'voice'], ['tag', 'tag', 1, 'piano']] };
      }
      if (kind === 'nighthawk') {
        const key = r([5, 10, 0, 3]), Fm = form(key, r(NIGHT), 4), intro = form(key, ['ii7 V7', 'ii7 V7', 'I7', 'V7'], 4);
        return { kind, title, key, minor: false, meter: 4, tempo: P.tempo, forms: { blues: Fm, intro }, period: 'early',
          segs: [['intro', 'intro', 1, 'piano'], ['patter', 'blues', 2, 'tenor'], ['solo', 'blues', 2, 'tenor'], ['piano', 'blues', 1, 'piano'], ['patter', 'blues', 2, 'tenor'], ['tag', 'intro', 1, 'tenor']] };
      }
      if (kind === 'junkyard') {
        const key = r([4, 9, 2, 7, 0]), V = form(key, r(JUNK_V), 4), vamp = form(key, ['i7', 'i7', 'i7', 'bVII i7'], 4);
        const riff = []; let at = 0; while (at < 8) { riff.push([at, r([0, 0, 7, 10, 3, 12, 5]), r([0.5, 0.75, 1]), at % 4 === 0 ? 0.85 : 0.6]); at += r([0.75, 1, 1, 1.5, 0.5]); }
        const gtr = []; at = 0.5; while (at < 8) { gtr.push([at, r([0, 1, 6, 10, 13, 7, 18]), 0.25, 0.7]); at += r([0.75, 1.25, 1.5, 0.5, 1.75]); }
        return { kind, title, key, minor: true, meter: 4, tempo: P.tempo, forms: { vamp, verse: V }, mel: { verse: melody(R, V, [48, 67], 'holler', key) }, riff, gtr, pat: Math.floor(R() * 3), period: 'late',
          segs: [['intro', 'vamp', 1, 'junk'], ['vamp', 'vamp', 2, null], ['verse', 'verse', 1, 'voice'], ['break', 'vamp', 2, 'gtr'], ['verse', 'verse', 1, 'voice'], ['brass', 'vamp', 2, 'tbn'], ['verse', 'verse', 1, 'voice'], ['outro', 'vamp', 2, null]] };
      }
      if (kind === 'cabaret') {
        const tango = R() < 0.4, meter = tango ? 4 : 3, key = r([9, 2, 4, 0, 7]), V = form(key, r(CAB_V), meter), C = form(key, r(CAB_C), meter), intro = form(key, ['i', 'iv', 'V7', 'V7'], meter);
        return { kind, title: title + (tango ? ' Tango' : ''), key, minor: true, meter, tango, tempo: tango ? 108 : 132, forms: { intro, verse: V, chorus: C }, mel: { verse: melody(R, V, [52, 70], g > 0.5 ? 'holler' : 'croon', key), chorus: melody(R, C, [55, 72], 'croon') }, period: 'late',
          segs: [['intro', 'intro', 1, 'piano'], ['verse', 'verse', 1, 'voice'], ['chorus', 'chorus', 1, 'voice'], ['verse', 'verse', 1, 'voice'], ['interlude', 'verse', 1, 'clar'], ['chorus', 'chorus', 2, 'voice'], ['tag', 'intro', 1, 'piano']] };
      }
      if (kind === 'march') {
        const minor = R() < 0.6, key = r([0, 5, 7, 2, 10]), L = minor ? MARCH.minor : MARCH.major, A = form(key, L[0], 4), B = form(key, L[1], 4), intro = form(key, minor ? ['i', 'V7'] : ['I', 'V7'], 4);
        return { kind, title, key, minor, meter: 4, tempo: P.tempo, forms: { intro, A, B }, mel: { A: melody(R, A, [60, 76], 'hymn'), B: melody(R, B, [60, 76], 'hymn') }, period: 'late',
          segs: [['intro', 'intro', 1, 'junk'], ['tune', 'A', 2, 'trumpet'], ['trio', 'B', 1, 'glock'], ['shout', 'A', 1, 'voice'], ['trio', 'B', 1, 'clar'], ['shout', 'A', 2, 'voice'], ['tag', 'intro', 1, 'trumpet']] };
      }
      // parlor
      const meter = R() < 0.5 ? 3 : 4, key = r([0, 5, 7, 10, 2]), V = form(key, r(PARLOR.slice(0, 2)), meter), C = form(key, r(PARLOR.slice(2)), meter), intro = form(key, ['I', 'IV', 'I', 'V'], meter), tag = form(key, ['IV', 'IV', 'I', 'I'], meter);
      return { kind, title, key, minor: false, meter, tempo: meter === 3 ? 92 : 72, rubato: true, forms: { intro, verse: V, chorus: C, tag }, mel: { verse: melody(R, V, [52, 69], 'hymn'), chorus: melody(R, C, [55, 71], 'hymn') }, period: 'late',
        segs: [['intro', 'intro', 1, 'piano'], ['verse', 'verse', 1, 'voice'], ['chorus', 'chorus', 1, 'voice'], ['verse', 'verse', 1, 'voice'], ['interlude', 'verse', 1, 'clar'], ['chorus', 'chorus', 1, 'voice'], ['tag', 'tag', 1, 'piano']] };
    }
    imp(inst, style) { const k = inst + style + this.P.ti; if (!this.imps[k]) this.imps[k] = new J.Improviser(style, this.R, I()[inst].range); return this.imps[k]; }
    advance() {
      const c = this.ctl, R = this.R, g = c.grit / 100;
      if (!this.P || this.P.sig !== this.sig()) this.build();
      let P = this.P;
      if (P.si >= P.tune.segs.length) { P.ti++; P.si = 0; P.segT = 0; if (P.ti >= P.tunes.length) { const perf = P.perf + 1; this.build(); P = this.P; P.perf = perf; } else P.tune = P.tunes[P.ti]; }
      const T = P.tune, [kind, fname, reps, role] = T.segs[P.si], F = T.forms[fname], L = F.beats.length, segLen = L * reps, b = P.segT % L;
      const ch = F.beats[b], next = F.beats[(b + 1) % L], bar = F.barStart.filter(x => x <= b).length - 1, barLen = (F.barStart[bar + 1] ?? L) - F.barStart[bar], bib = b - F.barStart[bar];
      const chStart = b === 0 || F.beats[b - 1] !== ch, X = this.cast(T.kind), notes = [], D = this.st, prog = P.segT / segLen;
      const push = (inst, m, len, vel, part, off, pan, shape) => { if (inst && isFinite(m)) notes.push([inst, inst && !I()[inst].drum ? fit(m, inst) : m, len, Math.max(0.05, Math.min(1, vel)), part, off || 0, pan === undefined ? null : pan, shape]); };
      const tones = ch.tones.map(x => ch.root + x), vo = (lo, hi, n = 4) => { const v = J.rootless(ch, D.vo, lo, hi); D.vo = v; return v.slice(0, n); };
      const mel = T.mel && T.mel[fname], melHere = mel ? mel.filter(n => n[0] === b) : [], melBusy = mel && mel.some(n => n[0] === b || n[0] === (b + 1) % L);
      const pos = P.segT, lastBar = bar === F.bars.length - 1;
      const late = T.period === 'late';
      // ── early: the piano ballad ──
      if (T.kind === 'ballad') {
        if (X.piano) {
          if (chStart) { push(X.piano, fold(ch.bass, [33, 47]), 1.9, 0.5, 'piano', 0.02); vo(52, 70).forEach((m, i) => push(X.piano, m, kind === 'intro' || kind === 'tag' ? 1.9 : 1.6, 0.36 + 0.04 * i, 'piano', 0.06 + 0.05 * i)); }
          if ((kind === 'intro' || kind === 'tag' || !melBusy) && R() < 0.55) { const sc = J.scaleNotes(ch, 67, 84); let k = Math.floor(R() * (sc.length - 3)); for (let i = 0; i < 3; i++) push(X.piano, sc[k + i] || 72, 0.45, 0.3, 'fill', 0.5 + i * 0.167); }
          if (kind === 'intro' && bib === 0) { const sc = J.toneNotes(ch, 70, 84); push(X.piano, sc[Math.floor(R() * sc.length)] || 76, 1.8, 0.5, 'melody', 0); }
        }
        if (X.bass && kind !== 'intro') J.twoFeel(D, R, ch, bib, notes, X.bass);
        if (X.drums && !['intro', 'tag'].includes(kind) && P.si > 1) { if (bib % 2 === 1) { push(X.drums, 44, 0.5, 0.3, 'drums'); push(X.drums, 38, 0.6, 0.16, 'drums'); } push(X.drums, 51, 0.5, 0.18, 'drums'); }
        if (kind !== 'intro') for (const [, off, len, m, vel] of melHere) push(X.voice, m, len, vel * 0.85, 'vocal', off);
        if (X.mute && (kind === 'solo')) for (const [m, off, len, vel] of this.imp(X.mute, 'miles').beat(ch, next, bib, 0.45, 0.6)) push(X.mute, m, len * 1.2, vel * 0.85, 'solo', off);
        if (X.mute && kind === 'verse' && P.si > 1 && !melBusy && R() < 0.5) for (const [m, off, len, vel] of this.imp(X.mute, 'miles').beat(ch, next, bib, 0.3, 0.6)) push(X.mute, m, len, vel * 0.6, 'fill', off);
        if ((kind === 'bridge' || (kind === 'verse' && P.si >= 4) || kind === 'solo') && chStart) {   // the strings
          if (X.vln) push(X.vln, fold(ch.root + ch.tones[R() < 0.5 ? 1 : 3 % ch.tones.length], [69, 86]), Math.min(4, barLen) * 0.98, 0.4, 'strings', 0, null, 'swell');
          if (X.vc) push(X.vc, fold(ch.root + ch.tones[3 % ch.tones.length], [48, 62]), Math.min(4, barLen) * 0.98, 0.42, 'strings', 0, null, 'swell');
        }
      }
      // ── early: the nighthawk blues ──
      else if (T.kind === 'nighthawk') {
        if (X.bass && kind !== 'intro') J.walk(D, R, ch, next, bib, notes, X.bass, { skips: true });
        if (X.drums && kind !== 'intro') J.swingDrums(D, R, bib, bar, F.bars.length, notes, X.drums, { soft: true });
        if (X.piano) {
          if (kind === 'intro' || kind === 'piano') for (const [m, off, len, vel] of this.imp(X.piano, 'piano').beat(ch, next, bib, kind === 'piano' ? 0.6 : 0.4, 0.667)) push(X.piano, m, len, vel * 0.8, kind === 'piano' ? 'solo' : 'melody', off);
          if (kind !== 'intro') for (const [at, o] of (J.COMP.charleston || [[0, 0]])) if (at === bib && R() < 0.6) vo(50, 68).forEach((m, i) => push(X.piano, m, 0.5, 0.32, 'piano', o + 0.01 * i));
        }
        if (kind === 'patter' && X.tenor) {                        // talking: syllables on a reciting tone, rising into a line and falling off it
          const lineStart = bib === 0 && bar % 2 === 0, rest = bar % 2 === 1 && bib >= 2;
          if (!rest) {
            D.recite = D.recite || 56; if (lineStart) D.recite = fold(ch.root + ch.tones[R() < 0.5 ? 2 : 0], [52, 62]);
            const syl = R() < 0.5 ? [0, 0.25, 0.5, 0.75] : [0, 0.333, 0.667]; const fall = bar % 2 === 1 && bib === 1;
            syl.forEach((o, i) => { if (R() < 0.82) push(X.tenor, D.recite + (fall ? -i : (lineStart && i === 0 ? -2 : (R() < 0.15 ? 2 : 0))), 0.18, (i === 0 ? 0.68 : 0.45) + 0.1 * R(), 'patter', o); });
          }
        } else if ((kind === 'solo' || kind === 'tag') && X.tenor) for (const [m, off, len, vel] of this.imp(X.tenor, 'bop').beat(ch, next, bib, kind === 'tag' ? 0.4 : 0.6, 0.667)) push(X.tenor, m, len, vel, 'solo', off);
      }
      // ── late: the junkyard stomp ──
      else if (T.kind === 'junkyard') {
        const jk = X.junk, pat = T.pat, beat8 = (pos % 8) + 0, hit = (k, o, v) => push(jk, k, 0.5, v, 'junk', o);
        if (jk) {
          if (bib === 0) hit(35, 0, 0.85); if (bib === 2 && pat !== 1) hit(35, 0, 0.6);
          if (bib % 2 === 1) hit(pat === 2 ? 55 : 52, 0, 0.65 + 0.25 * g); else if (R() < 0.35 * g) hit(53, 0.5, 0.45);
          if (pat === 1) hit(76, 0.5, 0.35); if (pat !== 1 && R() < 0.5) hit(58, 0.5, 0.3 + 0.2 * g);
          if (g > 0.4 && R() < 0.4 * g) hit(54, 0.25 + 0.5 * (R() < 0.5), 0.35);
          if (lastBar && bib === 3 && R() < 0.6) hit(69, 0, 0.55);
          if ((kind === 'brass' || kind === 'break') && bib === 0 && bar % 2 === 0) hit(49, 0, 0.5);
          if (R() < 0.08 * g) hit(39, R() < 0.5 ? 0.75 : 0.5, 0.6);
        }
        const fade = kind === 'outro' ? 1 - prog : 1;
        for (const [at, iv, len, vel] of T.riff) if (Math.floor(at) === beat8 % 8 && kind !== 'intro') {
          const m = fold(ch.root + iv, [33, 50]); push(X.bass, m, len, vel * fade, 'bass', at % 1);
          if (kind !== 'verse' || R() < 0.6) push(X.mar, fold(ch.root + iv + 24, [57, 79]), len, Math.min(1, vel * 1.1) * fade, 'riff', at % 1);
        }
        if (X.organ && chStart && kind !== 'intro') push(X.organ, fold(ch.root, [40, 52]), 3.9, 0.35, 'drone', 0), push(X.organ, fold(ch.root + 7, [47, 59]), 3.9, 0.3, 'drone', 0);
        if (kind === 'verse') for (const [, off, len, m, vel] of melHere) push(X.voice, m, len, vel, 'vocal', off, null, len > 1.5 ? 'swell' : undefined);
        if (kind === 'break' && X.gtr) for (const [at, iv, len, vel] of T.gtr) if (Math.floor(at) === beat8 % 8) push(X.gtr, fold(ch.root + iv, [52, 76]), len, vel, 'riff', at % 1);
        if (kind === 'verse' && X.gtr && !melBusy && R() < 0.3 * g) push(X.gtr, fold(ch.root + [1, 6, 10][Math.floor(R() * 3)], [60, 76]), 0.3, 0.55, 'fill', 0.5);
        if ((kind === 'brass' || (bib === 0 && bar % 4 === 0 && kind !== 'intro')) && (bib === 0 || (kind === 'brass' && bib === 2 && R() < 0.5))) {
          const stab = [0, 7, 10].concat(g > 0.6 ? [13] : []); for (const iv of stab) { push(X.tbn, fold(ch.root + iv, [40, 60]), kind === 'brass' ? 0.9 : 0.6, 0.7, 'brass', 0); }
          push(X.bcl, fold(ch.root, [38, 50]), 0.8, 0.65, 'brass', 0);
        }
        if (kind === 'brass' && X.tbn && bib === 3 && R() < 0.5) for (const [m, off, len, vel] of this.imp(X.tbn, 'murmur').beat(ch, next, bib, 0.6, 0.5)) push(X.tbn, m, len, vel, 'solo', off);
      }
      // ── late: the cabaret waltz or tango (after Weill) ──
      else if (T.kind === 'cabaret') {
        const bassI = X.tuba || X.bass, alt = bar % 2 === 1;
        if (T.tango) {                                            // the habanera: long-short-long-long
          for (const [at, iv, v] of [[0, 0, 0.8], [1.5, 0, 0.55], [2, 7, 0.65], [3, 0, 0.6]]) if (Math.floor(at) === bib) push(bassI, fold(ch.bass + iv, [31, 50]), at === 1.5 ? 0.4 : 0.8, v, 'bass', at % 1);
          if (X.piano && (bib === 1 || bib === 3)) vo(52, 70, 3).forEach(m => push(X.piano, m, 0.3, 0.4, 'piano', 0));
          if (X.organ && chStart) vo(50, 68, 3).forEach(m => push(X.organ, m, barLen * 0.95, 0.35, 'keys', 0));
          if (X.junk && (bib === 0 || (bib === 1 && R() < 0.5))) push(X.junk, bib === 0 ? 35 : 37, 0.5, 0.45, 'junk', bib === 1 ? 0.5 : 0);
        } else {                                                  // oom-pah-pah
          if (bib === 0) push(bassI, fold((alt ? ch.root + 7 : ch.bass), [31, 50]), 0.9, 0.75, 'bass', 0);
          if (bib > 0 && X.piano) vo(53, 70, 3).forEach(m => push(X.piano, m, 0.35, 0.36 + 0.06 * (bib === 1), 'piano', 0));
          if (X.junk && bib > 0 && R() < 0.6) push(X.junk, 54, 0.3, 0.22, 'junk', 0);
        }
        // the chromatic lament in the trombone, a tenth above the bass
        if (X.tbn && chStart && kind !== 'intro') push(X.tbn, fold(ch.bass + 15, [46, 64]), barLen * 0.95, 0.62, 'counter', 0);
        if (kind === 'interlude' && X.clar) for (const [m, off, len, vel] of this.imp(X.clar, 'miles').beat(ch, next, bib, 0.55, 0.5)) push(X.clar, m, len, vel, 'solo', off);
        if (['verse', 'chorus'].includes(kind)) for (const [, off, len, m, vel] of melHere) { push(X.voice, m, len, vel, 'vocal', off); if (kind === 'chorus') push(X.vln, m + 12, len, vel * 0.55, 'strings', off); }
        if (kind === 'interlude' && X.vln && chStart) push(X.vln, fold(ch.root + ch.tones[1], [64, 81]), barLen * 0.9, 0.38, 'strings', 0, null, 'swell');
        if (X.clar && kind === 'verse' && !melBusy && R() < 0.35) push(X.clar, fold(tones[Math.floor(R() * tones.length)] + 12, [64, 82]), 0.5, 0.45, 'fill', 0.5);
      }
      // ── late: the sideshow march or shanty ──
      else if (T.kind === 'march') {
        const jk = X.junk;
        if (jk) {
          if (bib === 0 || bib === 2) { push(jk, 35, 0.5, 0.75, 'junk'); push(jk, 57, 0.5, 0.45 + 0.2 * g, 'junk'); }
          push(jk, 38, 0.3, 0.45, 'junk', 0); if (R() < 0.6) push(jk, 38, 0.2, 0.3, 'junk', 0.5);
          if (lastBar || kind === 'intro') for (let i = 0; i < 4; i++) push(jk, 38, 0.15, 0.28 + 0.1 * i, 'junk', i * 0.25);
          if (P.segT === 0) push(jk, 49, 1, 0.6, 'junk');
        }
        if (bib === 0) push(X.tuba || X.bass, fold(ch.bass, [31, 48]), 0.9, 0.78, 'bass', 0); if (bib === 2) push(X.tuba || X.bass, fold(ch.root + 7, [31, 50]), 0.9, 0.68, 'bass', 0);
        if (X.piano && (bib === 1 || bib === 3)) vo(53, 70, 3).forEach(m => push(X.piano, m, 0.3, 0.36, 'piano', 0));
        if (kind !== 'intro') for (const [, off, len, m, vel] of melHere) {
          const scale = (T.minor ? [0, 2, 3, 5, 7, 8, 11] : [0, 2, 4, 5, 7, 9, 11]).map(x => (T.key + x) % 12), pc = ((m % 12) + 12) % 12, k = scale.indexOf(pc), third = k >= 0 ? m - ((pc - scale[(k + 5) % 7] + 12) % 12) : m - 3;
          if (kind === 'tune' || kind === 'tag') { push(X.trumpet, m, len, vel, 'melody', off); push(X.tbn, third - 12, len, vel * 0.8, 'harmony', off); }
          if (kind === 'trio') { push(X.glock, m + 24, len * 0.5, vel * 0.7, 'melody', off); push(role === 'clar' ? X.clar : X.trumpet, m + (role === 'clar' ? 12 : 0), len, vel * 0.8, 'melody', off); }
          if (kind === 'shout') { push(X.voice, m - 12, len, vel, 'vocal', off); if (X.crowd && X.crowd !== X.voice) push(X.crowd, m, len, vel * 0.6, 'crowd', off); push(X.tbn, third - 12, len, vel * 0.6, 'harmony', off); }
        }
        if (X.clar && (kind === 'tune' || kind === 'shout') && R() < 0.1 * (0.5 + g)) { const sc = J.scaleNotes(ch, 70, 86); let k = Math.floor(R() * (sc.length - 4)); for (let i = 0; i < 4; i++) push(X.clar, sc[k + i] || 76, 0.22, 0.4, 'fill', i * 0.25); }
      }
      // ── late: the parlor ballad ──
      else {
        if (X.piano) {
          const arp = T.meter === 3 ? [[0, 'b'], [1, 'c'], [2, 'c']] : [[0, 'b'], [1, 'c'], [2, 'b5'], [3, 'c']];
          for (const [at, w] of arp) if (at === bib) {
            if (w === 'b') push(X.piano, fold(ch.bass, [36, 50]), 1.5, 0.5, 'piano', 0.02);
            else if (w === 'b5') push(X.piano, fold(ch.root + 7, [40, 55]), 1.2, 0.42, 'piano', 0);
            else vo(55, 72, 3).forEach((m, i) => push(X.piano, m, 0.8, 0.32, 'piano', 0.02 * i));
            if (g > 0.75 && w === 'c' && R() < 0.3) push(X.piano, fold(ch.root + 1, [60, 72]), 0.6, 0.3, 'piano', 0.03);   // a crushed note, the hand not quite landing
          }
        }
        if (X.organ && chStart && kind !== 'intro') vo(48, 67, 3).forEach(m => push(X.organ, m, barLen * 0.97, 0.3, 'keys', 0));
        if (X.vc && chStart && (kind === 'chorus' || kind === 'interlude')) push(X.vc, fold(ch.root + ch.tones[1], [43, 60]), barLen * 0.97, 0.42, 'strings', 0, null, 'swell');
        if (['verse', 'chorus'].includes(kind)) for (const [, off, len, m, vel] of melHere) push(X.voice, m, len, vel * 0.9, 'vocal', off);
        if (kind === 'interlude' && X.clar) { const mm = T.mel.verse.filter(n => n[0] === b); for (const [, off, len, m, vel] of mm) push(X.clar, m + 12, len, vel, 'melody', off); }
        if (X.bass && kind !== 'intro' && bib === 0) push(X.bass, fold(ch.bass, [31, 48]), barLen * 0.9, 0.5, 'bass', 0);
        if (X.junk && kind === 'chorus' && bib === 0 && P.si >= 4) push(X.junk, 35, 0.5, 0.35, 'junk', 0);
      }
      // move on
      P.segT++; if (P.segT >= segLen) { P.si++; P.segT = 0; }
      const who = role ? ({ piano: X.piano, voice: X.voice, mute: X.mute, tenor: X.tenor, junk: X.junk, gtr: X.gtr, tbn: X.tbn, clar: X.clar, trumpet: X.trumpet, glock: X.glock })[role] || null : null;
      const view = { title: T.title, kind: T.kind, period: T.period, section: kind, who, bars: F.bars, beatsL: F.beats, barStart: F.barStart, idx: b, bar, beat: bib, barLen, meter: T.meter, chord: ch.sym,
        key: NAME[T.key] + (T.minor ? ' minor' : ' major'), keyPc: T.key, minor: T.minor, tango: !!T.tango, rubato: !!T.rubato, grit: c.grit, piece: PIECES[T.kind].name,
        side: P.tunes.map(t => ({ title: t.title, kind: t.kind, key: NAME[t.key] + (t.minor ? ' minor' : ' major') })), ti: P.ti, perf: P.perf + 1 };
      this.step++;
      return { step: this.step - 1, notes, view };
    }
  }

  // ── the picture: early, a wet street under a streetlight and a neon sign; late, a junkyard under a bare bulb ──
  const JUNKS = [[35, 'bass drum', 'drum'], [52, 'brake drum', 'ring'], [53, 'brake drum', 'ring'], [55, 'anvil', 'block'], [56, 'cowbell', 'bell'], [58, 'cowbell', 'bell'], [39, 'slapstick', 'plank'], [76, 'woodblock', 'block'], [49, 'cymbals', 'disc'], [57, 'cymbals', 'disc'], [54, 'tambourine', 'ring'], [69, 'ratchet', 'plank'], [38, 'snare', 'drum'], [37, 'rim', 'drum']];
  function draw(cx, W, H, s) {
    const v = s.at && s.at.view, now = s.now, sc = W / 1000, late = v ? v.period === 'late' : s.settings.period === 'late';
    const bg = cx.createLinearGradient(0, 0, 0, H);
    if (late) { bg.addColorStop(0, '#1a120c'); bg.addColorStop(1, '#2b1d12'); } else { bg.addColorStop(0, '#05070d'); bg.addColorStop(1, '#0c1018'); }
    cx.fillStyle = bg; cx.fillRect(0, 0, W, H);
    // the light
    const lx = W * 0.78, ly = H * 0.12, glow = cx.createRadialGradient(lx, ly, 0, lx, ly, H * 0.9); glow.addColorStop(0, late ? 'rgba(255,214,150,.32)' : 'rgba(255,170,60,.28)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = glow; cx.fillRect(0, 0, W, H);
    // energy per instrument over the last moments
    const en = {}, hits = {};
    if (v) for (let i = s.timeline.length - 1; i >= 0; i--) { const e = s.timeline[i]; if (e.t < now - 2.5) break; if (e.t > now) continue; for (const n of e.notes) { const t = e.t + (n[5] || 0) * e.d; if (t > now) continue; const k = Math.exp(-(now - t) * 2.2); en[n[0]] = (en[n[0]] || 0) + n[3] * k; if (n[0] === 'junk') hits[n[1]] = Math.max(hits[n[1]] || 0, n[3] * Math.exp(-(now - t) * 7)); } }
    if (!late) {
      // rain, and the street's reflections of the notes
      cx.strokeStyle = 'rgba(160,190,230,.18)'; cx.lineWidth = 1;
      for (let i = 0; i < 90; i++) { const x = ((i * 137.5 + now * 60) % (W + 60)) - 30, y = ((i * 71.3 + now * 420 * (0.8 + (i % 5) * 0.1)) % (H * 1.1)) - 20; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - 4 * sc, y + 16 * sc); cx.stroke(); }
      const street = H * 0.72; cx.fillStyle = 'rgba(255,255,255,.04)'; cx.fillRect(0, street, W, H - street);
      Object.entries(en).forEach(([n, e], i) => { if (window.Proc.INSTRUMENTS[n] && window.Proc.INSTRUMENTS[n].drum) return; const x = W * (0.12 + 0.11 * i), r = 30 * sc * Math.min(2, e); cx.strokeStyle = `rgba(255,${150 + (i * 23) % 90},80,${Math.min(0.7, e * 0.5)})`; cx.lineWidth = 1.5 * sc; for (let k = 0; k < 3; k++) { cx.beginPath(); cx.ellipse(x, street + 40 * sc + k * 10 * sc, r * (1 + k * 0.5), r * 0.25 * (1 + k * 0.5), 0, 0, Math.PI * 2); cx.stroke(); } });
    } else {
      // the junk: each object shakes when struck
      const y0 = H * 0.62, n = JUNKS.length;
      JUNKS.forEach(([k, name, shape], i) => {
        const h = hits[k] || 0, x = W * (0.06 + 0.88 * i / (n - 1)) + (h ? (Math.sin(now * 90 + i) * 4 * sc * h) : 0), y = y0 + (i % 3) * 22 * sc - h * 8 * sc, r = (18 + (i * 7) % 12) * sc;
        cx.fillStyle = h > 0.05 ? `rgba(255,${170 + 60 * h},${90 + 80 * h},${0.5 + 0.5 * h})` : 'rgba(150,100,60,.55)'; cx.strokeStyle = 'rgba(40,20,8,.8)'; cx.lineWidth = 2 * sc;
        cx.beginPath(); if (shape === 'ring' || shape === 'drum') cx.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2); else if (shape === 'disc') cx.ellipse(x, y, r * 1.2, r * 0.25, -0.2, 0, Math.PI * 2); else if (shape === 'bell') { cx.moveTo(x - r * 0.5, y + r * 0.6); cx.lineTo(x - r * 0.3, y - r * 0.6); cx.lineTo(x + r * 0.3, y - r * 0.6); cx.lineTo(x + r * 0.5, y + r * 0.6); cx.closePath(); } else cx.rect(x - r, y - r * 0.35, r * 2, r * 0.7);
        cx.fill(); cx.stroke();
      });
      // the dust in the light
      cx.fillStyle = 'rgba(255,220,170,.25)'; for (let i = 0; i < 60; i++) { const x = (i * 97.3 + Math.sin(now * 0.3 + i) * 30) % W, y = (i * 53.1 + now * 8 * (1 + i % 3)) % (H * 0.55); cx.fillRect(x, y, 1.5 * sc, 1.5 * sc); }
    }
    // the sign: the title in neon (early) or painted on a board (late), flickering with the loudness
    const tot = Object.values(en).reduce((a, b) => a + b, 0), flick = v ? 0.65 + 0.35 * Math.min(1, tot / 4) * (0.85 + 0.15 * Math.sin(now * 23)) : 0.5;
    cx.textAlign = 'left'; cx.textBaseline = 'middle';
    if (v) {
      cx.font = `${late ? '700' : '600'} ${Math.round(30 * sc)}px ${late ? '"IBM Plex Serif", Georgia, serif' : '"IBM Plex Sans", sans-serif'}`;
      if (!late) { cx.shadowColor = `rgba(255,80,140,${flick})`; cx.shadowBlur = 24 * sc; cx.fillStyle = `rgba(255,140,190,${flick})`; } else cx.fillStyle = 'rgba(240,220,190,.9)';
      cx.fillText(v.title, 30 * sc, 50 * sc); cx.shadowBlur = 0;
      cx.font = `${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = 'rgba(255,255,255,.72)';
      cx.fillText(`${v.piece} · ${v.key}${v.meter === 3 ? ' · 3/4' : v.tango ? ' · tango' : ''} · ${v.section} · ${v.chord}`, 30 * sc, 82 * sc);
      cx.font = `${Math.round(11.5 * sc)}px "IBM Plex Sans", sans-serif`; let x = 30 * sc;
      v.side.forEach((t, i) => { const lab = `${i + 1}. ${t.title}`; cx.fillStyle = i === v.ti ? '#fff' : 'rgba(255,255,255,.45)'; cx.fillText(lab, x, H - 18 * sc); x += cx.measureText(lab).width + 18 * sc; });
      cx.textAlign = 'right'; cx.fillStyle = 'rgba(255,255,255,.55)'; cx.fillText(late ? 'Late period, 1983–2011' : 'Early period, 1973–80', W - 24 * sc, H - 18 * sc);
    } else { cx.font = `${Math.round(18 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = 'rgba(255,255,255,.6)'; cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H / 2); }
  }

  const INSTS = ['piano', 'upiano', 'upright', 'kit', 'junk', 'harmon', 'trumpet', 'tenor', 'clarinet', 'bassclar', 'trombone', 'tuba', 'violin', 'cello', 'organ', 'marimba', 'glock', 'guitar'];
  window.Proc.engine({
    name: 'algowaits', Score: WaitsScore, seed: 1973, instruments: INSTS,
    lead: { parts: ['vocal', 'melody', 'patter'], note: 'the song\'s melody, the band\'s tune in the march and the talking tenor of the nighthawk blues' },
    defaults: { period: 'early', early: 'side', late: 'side', tempo: 0, grit: 50, rubato: 50, ens: INSTS.slice(),
      vol: { piano: 0.9, upiano: 0.85, upright: 0.5, kit: 0.9, junk: 0.75, harmon: 0.8, trumpet: 0.75, tenor: 1, clarinet: 0.75, bassclar: 0.7, trombone: 0.8, tuba: 0.8, violin: 0.6, cello: 0.9, organ: 0.55, marimba: 1, glock: 0.5, guitar: 0.6 } },
    controls: [
      { type: 'seg', key: 'period', label: 'Period', options: [['early', '1973–80'], ['late', '1983–2011']],
        info: 'Which Tom Waits. 1973–80: the late-night piano man of the lounges and diners, on jazz and Tin Pan Alley changes, with strings, muted trumpet, a walking bass and brushes. 1983–2011: the songs rebuilt from the junkyard up, after Harry Partch, Kurt Weill, Captain Beefheart and the field holler: struck metal, marimba, brass bands, pump organ, a tired upright piano and horns hollering the tune. Record your own voice below and run it through his gravel.' },
      { type: 'select', key: 'early', label: 'Play', when: s => s.period === 'early', options: [['side', 'An album side'], ['ballad', 'Piano ballad'], ['nighthawk', 'Nighthawk blues']],
        info: 'Piano ballad: thirty-two bars in the AABA form of the standards, on Tin Pan Alley changes (ii–V–I, the I–vi–ii–V turnaround, secondary dominants, a diminished passing chord), the tune on tenor saxophone over a two-feel bass and brushes, a muted trumpet answering the tune and strings entering at the bridge, slowing at the end of every phrase.\n\nNighthawk blues: a jazz blues for the hour before dawn; the tenor sax "talks" in short syllables on one reciting tone, as the words did in his beat recitations, over a walking bass, brushes and spare piano; then a tenor solo.\n\nAn album side: three of these in a row.' },
      { type: 'select', key: 'late', label: 'Play', when: s => s.period === 'late', options: [['side', 'An album side'], ['junkyard', 'Junkyard stomp'], ['cabaret', 'Cabaret waltz or tango'], ['march', 'Sideshow march or shanty'], ['parlor', 'Parlor ballad']],
        info: 'Junkyard stomp: a minor blues or a one-chord vamp beaten out on brake drums, anvil, bass drum and a muted cowbell, a marimba and bass ostinato, low trombone and bass clarinet blasts, a guitar that picks tritones and flat ninths, and a trumpet hollering the tune over it.\n\nCabaret waltz or tango, after Kurt Weill: a minor key, an oom-pah tuba (or the habanera rhythm of the tango), a lament in the bass falling by step to the dominant, the Neapolitan flat-two chord, a trombone line a tenth above the bass, clarinet and violin.\n\nSideshow march or shanty: a street band in two, tuba on one and three, bass drum and cymbals, a rope snare, the tune in trumpet with trombone a third below, a glockenspiel trio, and a crowd shouting the last chorus.\n\nParlor ballad: a hymn-like song in three or four on an out-of-tune upright piano and a pump organ, with cello and clarinet.\n\nAn album side: all four, in an order the seed chooses.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute. At 0 each piece plays at its own tempo (a ballad slow, a march brisk).' },
      { type: 'range', key: 'grit', label: 'Grit', min: 0, max: 100, fmt: x => x < 34 ? 'clean' : x < 67 ? 'worn' : 'rusted', info: 'How rough the late band is: more junk percussion and harder strokes, flat ninths in the brass, the guitar\'s stray notes, and fingers that land between the upright\'s keys. The early ballads are not affected.' },
      { type: 'range', key: 'rubato', label: 'Rubato', min: 0, max: 100, fmt: x => x < 20 ? 'strict' : x < 60 ? 'breathing' : 'free', info: 'How freely the ballads take their time: slowing into the end of each phrase, broadening at the end of the song. 0 keeps strict time.' },
    ],
    linked: { period: v => ({ grit: v === 'late' ? 60 : 30 }) },
    onControl(key, value, kit, settings) { if (!kit) return; kit.driveOn = Object.assign(kit.driveOn || {}, { guitar: settings.period === 'late' }); },
    onStep: (r, t, d, kit) => { if (window.VoiceStudio) window.VoiceStudio.onStep(r, t, d, kit); },
    describe: s => s.period === 'early' ? 'Early Tom Waits: the piano ballad and the nighthawk blues, with rubato.' : 'Late Tom Waits: junkyard stomps, Weill cabaret, sideshow marches and parlor ballads.',
    draw,
  });
  window.WaitsScore = WaitsScore;
  window.WaitsLab = { PIECES, JUNKS };
})();
