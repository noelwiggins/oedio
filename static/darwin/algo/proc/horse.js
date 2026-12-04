/* AlgoHorse: songs written the way Sparklehorse (Mark Linkous) made them, 1995–2010, on recorded instruments.
   What is taken from the records is the method, never a melody, chord chart, lyric or recording:
   · Quiet and loud side by side. Fragile, slow lullabies (in three or four, a narrow melody that sighs downward by step)
     sit next to short, blown-out rockers on two or three power chords; a country waltz and a wide-screen string ballad
     complete the palette. An album side runs them in a row, with radio-and-music-box fragments between songs.
   · Borrowed chords: major keys darkened by chords from the minor (iv, ♭VII, ♭VI, ♭III); a descending bass under the
     tonic (I – I/♭7 – vi); suspended and added-ninth colours.
   · A home studio's instruments: a toy piano, a glockenspiel, a toy box (shakers, wind chimes, a toy train whistle), a
     finger-picked strumstick, a bowed psaltery for the eerie singing line, a pump organ drone, an upright piano, pedal
     steel, fuzz guitars, upright or electric bass, drums, cello and violin.
   · A four-track cassette: the Tape control puts wow, flutter, a worn top end and hiss on the whole mix; the radio
     fragments push it further.
   · No synthetic voices: the sung line is carried by the psaltery, the pedal steel, the fuzz guitar or the toy piano,
     and the voice recorder below the player lets you sing it yourself through his effects. */
(function () {
  'use strict';
  const I = () => window.Proc.INSTRUMENTS, rng = window.Proc.rng;
  const NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const fold = (m, r) => { while (m < r[0]) m += 12; while (m > r[1]) m -= 12; return m; };
  const fit = (m, inst) => fold(m, I()[inst].range);
  const pick = (ens, list) => list.find(x => ens.includes(x)) || null;
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const ROMAN = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
  const QUAL = { '': [0, 4, 7], m: [0, 3, 7], sus2: [0, 2, 7], sus4: [0, 5, 7], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], maj7: [0, 4, 7, 11], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], 5: [0, 7, 12] };
  const QNAME = { '': '', m: 'm', sus2: 'sus2', sus4: 'sus4', add9: 'add9', madd9: 'm(add9)', maj7: 'maj7', 7: '7', m7: 'm7', 5: '5' };
  // a chord from a degree in a key: "I", "iv", "bVII", "IVadd9", "I/b7" (bass a minor seventh above the root), "V/3"
  function chord(key, minor, d) {
    const [main, slash] = d.split('/'), m = main.match(/^([b#]?)(iii|ii|iv|vii|vi|v|i|III|II|IV|VII|VI|V|I)(sus2|sus4|add9|maj7|m7|7|5)?$/);
    if (!m) throw new Error('degree ' + d);
    const acc = m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0, lower = m[2] === m[2].toLowerCase(), root = ((key + ROMAN[m[2].toUpperCase()] + acc) % 12 + 12) % 12;
    let q = m[3] || ''; if (lower) q = q === '' ? 'm' : q === '7' ? 'm7' : q === 'add9' ? 'madd9' : q;
    const tones = QUAL[q], bass = slash ? (root + ({ 3: tones[1], 5: 7, b7: 10, 7: 11 })[slash]) % 12 : root;
    // the scale under the chord: the key's, with any chord tone it lacks put in place of its neighbour (a borrowed chord brings its own notes)
    const base = (minor ? MIN : MAJ).map(x => (key + x) % 12);
    for (const t of tones) { const pc = (root + t) % 12; if (!base.includes(pc)) { const j = base.findIndex(x => Math.abs(((x - pc + 18) % 12) - 6) === 1); if (j >= 0) base[j] = pc; } }
    const home = (minor ? MIN : MAJ).map(x => (key + x) % 12), borrowed = tones.some(t => !home.includes((root + t) % 12));
    return { root, tones, scale: [...new Set(base.map(pc => (pc - root + 12) % 12))].sort((a, b) => a - b), bass, deg: d, borrowed,
      sym: NAME[root] + QNAME[q] + (bass !== root ? '/' + NAME[bass] : '') };
  }
  // a form: bars of degrees (two chords to a bar when written "I IV")
  function form(key, minor, list, meter) {
    const bars = list.map(b => { const d = b.split(' '); const n = d.length === 1 ? [meter] : meter === 3 ? [2, 1] : [2, 2]; return d.map((x, i) => [chord(key, minor, x), n[i]]); });
    const beats = [], barStart = []; for (const bar of bars) { barStart.push(beats.length); for (const [c, n] of bar) for (let i = 0; i < n; i++) beats.push(c); }
    return { bars, beats, barStart, meter };
  }
  const W1 = ['Paper', 'Sparrow', 'Spider', 'Saturday', 'Gasoline', 'Hollow', 'Ghost', 'Little', 'Painted', 'Cow', 'Rainmaker', 'Sunken', 'Shade', 'Honey', 'Tin', 'Dog', 'Maria', 'Pig', 'Weepy', 'Silver'];
  const W2 = ['Lullaby', 'Horse', 'Moth', 'Bird', 'Elbows', 'Wire', 'Fire', 'Radio', 'Queen', 'Pony', 'Mountain', 'Teeth', 'Ditch', 'Morning', 'Engine', 'Song', 'Star', 'Leaves', 'Sea', 'Kite'];
  const PIECES = {
    lullaby: { name: 'Toy lullaby', tempo: 72 }, fuzz: { name: 'Fuzz rocker', tempo: 152 }, waltz: { name: 'Country waltz', tempo: 104 },
    dream: { name: 'Wide-screen ballad', tempo: 86 }, radio: { name: 'Radio fragment', tempo: 60 },
  };
  // the changes
  const LULL_V = [['I', 'iii', 'IV', 'iv'], ['I', 'I/b7', 'vi', 'IV'], ['Isus2', 'I', 'IVadd9', 'iv'], ['I', 'vi', 'IV', 'I'], ['I', 'V/3', 'vi', 'IV'], ['I', 'bVII', 'IV', 'I']];
  const LULL_C = [['IV', 'iv', 'I', 'vi'], ['vi', 'IV', 'I', 'V'], ['IV', 'I', 'iv', 'I'], ['bVII', 'IV', 'I', 'I'], ['bVI', 'bVII', 'I', 'I']];
  const FUZZ_V = [['I5', 'I5', 'bVII5', 'IV5'], ['I5', 'bIII5', 'IV5', 'I5'], ['I5', 'bVI5', 'bVII5', 'I5'], ['I5', 'I5', 'IV5', 'bVII5']];
  const FUZZ_C = [['IV5', 'I5', 'bVII5', 'I5'], ['bVI5', 'bVII5', 'I5', 'I5'], ['IV5', 'IV5', 'I5', 'bVII5']];
  const WALTZ_V = [['I', 'IV', 'I', 'V', 'I', 'IV', 'V', 'I'], ['I', 'I', 'IV', 'I', 'II7', 'II7', 'V', 'V'], ['I', 'iii', 'IV', 'I', 'IV', 'iv', 'I', 'V']];
  const WALTZ_C = [['IV', 'IV', 'I', 'I', 'IV', 'iv', 'I', 'V'], ['IV', 'I', 'V', 'I', 'IV', 'I', 'V', 'I']];
  const DREAM_V = [['I', 'Imaj7', 'IV', 'iv'], ['vi', 'IV', 'I', 'V'], ['I', 'iii', 'vi', 'IV'], ['I', 'I/b7', 'IVadd9', 'iv']];
  const DREAM_C = [['IV', 'V', 'vi', 'I/3'], ['bVI', 'bVII', 'I', 'I'], ['IV', 'iv', 'I', 'vi']];
  const RADIO = [['I', 'IVadd9', 'I', 'iv'], ['Isus2', 'vi', 'IVadd9', 'I'], ['I', 'bVII', 'IV', 'I']];
  const CELL = {
    4: [[[0, 1], [1, 1], [2, 2]], [[0, 1.5], [1.5, 0.5], [2, 1], [3, 1], [4, 4]], [[0.5, 0.5], [1, 1], [2, 2], [4, 1], [5, 3]], [[0, 2], [2, 1], [3, 1], [4, 3]], [[1, 1], [2, 1], [3, 1], [4, 4]]],
    3: [[[0, 1], [1, 1], [2, 1], [3, 3]], [[0, 2], [2, 1], [3, 2], [5, 1]], [[1, 1], [2, 1], [3, 3]], [[0, 1.5], [1.5, 0.5], [2, 1], [3, 3]]],
  };
  // a melody: two-bar phrases, chord tones on the strong beats, scale tones between. A "sigh" stays low and close and
  // falls by step (the hushed lullabies); a "hook" repeats itself on few notes (the rockers); a "lilt" moves freely
  function melody(R, F, range, style) {
    const out = [], meter = F.meter, cells = CELL[meter], memo = {};
    let m = Math.round((range[0] + range[1]) / 2), motif = cells[Math.floor(R() * cells.length)];
    for (let b0 = 0; b0 < F.bars.length; b0 += 2) {
      const key = F.bars.slice(b0, b0 + 2).map(b => b.map(([c]) => c.sym).join(',')).join('|') + (b0 + 2 >= F.bars.length ? 'end' : '');
      const start = F.barStart[b0];
      if (memo[key] && R() < 0.75) { for (const n of memo[key]) out.push([n[0] + start, n[1], n[2], n[3], n[4]]); continue; }
      const last = b0 + 2 >= F.bars.length, rh = R() < (style === 'hook' ? 0.85 : 0.6) ? motif : cells[Math.floor(R() * cells.length)], notes = [];
      for (const [at, len] of rh) {
        const bi = start + Math.floor(at); if (bi >= F.beats.length || (b0 + 1 >= F.bars.length && at >= meter)) continue;
        const c = F.beats[bi], strong = at % 1 === 0 && (Math.floor(at) % meter === 0 || len >= 1.5);
        let pool = (strong ? c.tones.slice(0, 3) : c.scale).map(x => (c.root + x) % 12);
        if (last && at >= meter - 1 && len >= 1.5) pool = [c.root % 12];
        const cand = []; for (let x = range[0]; x <= range[1]; x++) if (pool.includes(x % 12)) cand.push(x);
        const leap = style === 'sigh' ? 3 : style === 'hook' ? 5 : 5, near = cand.filter(x => Math.abs(x - m) <= leap);
        let choice = near.length ? near : cand;
        if (style === 'sigh' && R() < 0.6) { const down = choice.filter(x => x < m); if (down.length) choice = [Math.max(...down)]; }   // the sigh: down by step
        if (style === 'hook' && R() < 0.35 && cand.includes(m)) choice = [m];
        m = choice[Math.floor(R() * choice.length)] ?? m;
        if (style === 'sigh' && m > range[1] - 3 && R() < 0.5) m -= 12 * (m - 12 >= range[0]);   // keep it low
        notes.push([Math.floor(at), at % 1, len * 0.92, m, (style === 'hook' ? 0.75 : 0.55) + 0.12 * strong + 0.08 * R()]);
      }
      memo[key] = notes; for (const n of notes) out.push([n[0] + start, n[1], n[2], n[3], n[4]]);
    }
    return out;
  }
  // close voicing of a chord in [lo, hi], n notes, kept near the last one
  function vo(D, ch, lo, hi, n = 3) {
    const pcs = ch.tones.slice(0, Math.max(3, n)).map(x => (ch.root + x) % 12), all = []; for (let m = lo; m <= hi; m++) if (pcs.includes(m % 12)) all.push(m);
    if (all.length <= n) return all;
    const c = D.vc || (lo + hi) / 2; let best = 0, bd = Infinity;
    for (let i = 0; i + n <= all.length; i++) { const mid = (all[i] + all[i + n - 1]) / 2, d = Math.abs(mid - c); if (d < bd) { bd = d; best = i; } }
    const v = all.slice(best, best + n); D.vc = (v[0] + v[v.length - 1]) / 2; return v;
  }

  class HorseScore {
    constructor(seed) {
      this.seed = seed; this.R = rng(seed ^ 0x5ba7); this.step = 0;
      this.ctl = { play: 'side', era: 'early', tempo: 0, tape: 55, toys: 60, fuzz: 60, ens: [] };
      this.P = null; this.st = {};
    }
    sig() { return [this.ctl.play, this.ctl.era].join('|'); }
    tempo() { const T = this.P && this.P.tune; return this.ctl.tempo || (T ? T.tempo : 80); }
    // the lullabies breathe, the coda slows like a music box running down, and the radio fragments wind down
    stepSec() {
      const P = this.P, base = 60 / Math.max(40, this.tempo()); if (!P || !P.tune) return base;
      const T = P.tune, seg = T.segs[P.si]; if (!seg) return base;
      const F = T.forms[seg[1]], prog = P.segT / (F.beats.length * seg[2]);
      if (T.kind === 'radio') return base * (1 + 0.9 * prog * prog);
      if (seg[0] === 'coda') return base * (1 + 0.7 * prog * prog);
      if (T.kind === 'lullaby' || T.kind === 'dream') { const b = P.segT % F.beats.length, bar = F.barStart.filter(x => x <= b).length - 1; return base * (1 + (bar % 4 === 3 && b - F.barStart[bar] === F.meter - 1 ? 0.12 : 0) + 0.025 * Math.sin(P.segT * 0.9)); }
      return base;
    }
    cast(kind) {
      const e = this.ctl.ens || [], late = this.ctl.era === 'late';
      const KEYS = ['upiano', 'piano'], SING = { lullaby: ['psaltery', 'toy', 'steel', 'violin', ...KEYS], fuzz: ['lgtr', 'steel', 'toy', 'rgtr', ...KEYS], waltz: ['steel', 'psaltery', 'violin', 'toy', ...KEYS], dream: ['steel', 'psaltery', 'violin', 'toy', ...KEYS], radio: ['toy', 'glock', ...KEYS] };
      return { voice: pick(e, SING[kind] || ['psaltery', 'steel']), toy: pick(e, ['toy', 'glock', ...KEYS]), glock: pick(e, ['glock', 'toy', 'vibes']), toys: pick(e, ['toys']),
        strum: pick(e, ['strum', 'guitar', 'rgtr', ...KEYS]), organ: pick(e, ['organ', 'cello']), piano: pick(e, late ? ['piano', 'upiano'] : ['upiano', 'piano']),
        bass: pick(e, kind === 'fuzz' || (late && kind === 'dream') ? ['ebass', 'upright'] : ['upright', 'ebass']), drums: pick(e, ['kit']),
        rgtr: pick(e, ['rgtr', 'guitar', 'lgtr']), lgtr: pick(e, ['lgtr', 'guitar', 'rgtr']), clean: pick(e, ['guitar', 'rgtr', 'strum', ...KEYS]), steel: pick(e, ['steel']),
        vln: pick(e, ['violin']), vc: pick(e, ['cello']), psal: pick(e, ['psaltery']) };
    }
    build() {
      const c = this.ctl, R = this.R, sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const kinds = c.play !== 'side' ? [c.play] : c.era === 'early' ? ['radio', ...sh(['lullaby', 'fuzz', 'waltz']), 'radio', 'lullaby'] : ['radio', ...sh(['dream', 'lullaby', 'waltz']), 'radio', 'dream', 'fuzz'];
      this.P = { sig: this.sig(), tunes: kinds.map(k => this.tune(k)), ti: 0, si: 0, segT: 0, perf: this.P ? this.P.perf : 0 };
      this.P.tune = this.P.tunes[0];
    }
    title() { const R = this.R; return `${W1[Math.floor(R() * W1.length)]} ${W2[Math.floor(R() * W2.length)]}`; }
    tune(kind) {
      const R = this.R, P = PIECES[kind], title = this.title(), r = a => a[Math.floor(R() * a.length)], late = this.ctl.era === 'late';
      const ost = (n, len) => { const o = []; for (let i = 0; i < n; i++) o.push([i * len, r([0, 1, 2, 1, 2, 3]), r([0, 12, 12, 24])]); return o; };   // a toy ostinato: chord-tone index and octave per slot
      if (kind === 'lullaby') {
        const meter = R() < 0.5 ? 3 : 4, key = r([0, 2, 7, 9, 4, 5]), v = r(LULL_V), V = form(key, false, [...v, ...v], meter), C = form(key, false, r(LULL_C), meter), intro = form(key, false, [v[0], v[1]], meter), coda = form(key, false, [v[0], v[0]], meter);
        return { kind, title, key, minor: false, meter, tempo: P.tempo + Math.round(R() * 10) - 4, forms: { intro, verse: V, chorus: C, coda }, mel: { verse: melody(R, V, [57, 69], 'sigh'), chorus: melody(R, C, [59, 72], 'sigh') }, ost: ost(meter * 2, 0.5),
          segs: [['intro', 'intro', 2, 'toy'], ['verse', 'verse', 1, 'voice'], ['chorus', 'chorus', 1, 'voice'], ['interlude', 'intro', 1, 'toy'], ['verse', 'verse', 1, 'voice'], ['chorus', 'chorus', 2, 'voice'], ['coda', 'coda', 1, 'toy']] };
      }
      if (kind === 'fuzz') {
        const key = r([4, 9, 2, 7]), v = r(FUZZ_V), V = form(key, false, [...v, ...v], 4), C = form(key, false, [...r(FUZZ_C), ...r(FUZZ_C)], 4), riff = form(key, false, v, 4), noise = form(key, false, ['I5', 'I5', 'bVII5', 'bVII5'], 4);
        const rf = []; let at = 0; while (at < 8) { rf.push([at, r([0, 0, 0, 7, 12, 10, 3])]); at += r([0.5, 0.5, 1, 1, 1.5]); }
        return { kind, title, key, minor: false, meter: 4, tempo: P.tempo + Math.round(R() * 16) - 8, forms: { riff, verse: V, chorus: C, noise }, mel: { verse: melody(R, V, [59, 71], 'hook'), chorus: melody(R, C, [62, 74], 'hook') }, rf,
          segs: [['intro', 'riff', 1, 'rgtr'], ['verse', 'verse', 1, 'voice'], ['chorus', 'chorus', 1, 'voice'], ['verse', 'verse', 1, 'voice'], ['chorus', 'chorus', 1, 'voice'], ['noise', 'noise', 2, 'lgtr'], ['chorus', 'chorus', 1, 'voice'], ['end', 'riff', 1, 'rgtr']] };
      }
      if (kind === 'waltz') {
        const key = r([7, 2, 9, 0]), V = form(key, false, r(WALTZ_V), 3), C = form(key, false, r(WALTZ_C), 3), intro = form(key, false, ['I', 'IV', 'V', 'I'], 3);
        return { kind, title, key, minor: false, meter: 3, tempo: P.tempo + Math.round(R() * 10) - 5, forms: { intro, verse: V, chorus: C }, mel: { verse: melody(R, V, [59, 74], 'lilt'), chorus: melody(R, C, [62, 76], 'lilt') },
          segs: [['intro', 'intro', 1, 'steel'], ['verse', 'verse', 1, 'voice'], ['chorus', 'chorus', 1, 'voice'], ['interlude', 'verse', 1, 'toy'], ['verse', 'verse', 1, 'voice'], ['chorus', 'chorus', 1, 'voice'], ['coda', 'intro', 1, 'steel']] };
      }
      if (kind === 'dream') {
        const key = r([0, 5, 10, 3, 7]), v = r(DREAM_V), V = form(key, false, [...v, ...v], 4), C = form(key, false, [...r(DREAM_C), ...r(DREAM_C)], 4), intro = form(key, false, v, 4), coda = form(key, false, [v[0], v[2], v[0], v[0]], 4);
        return { kind, title, key, minor: false, meter: 4, tempo: P.tempo + Math.round(R() * 8) - 4, forms: { intro, verse: V, chorus: C, coda }, mel: { verse: melody(R, V, [58, 71], 'sigh'), chorus: melody(R, C, [61, 74], 'lilt') },
          segs: [['intro', 'intro', 1, 'piano'], ['verse', 'verse', 1, 'voice'], ['chorus', 'chorus', 1, 'voice'], ['verse', 'verse', 1, 'voice'], ['chorus', 'chorus', 1, 'voice'], ['strings', 'intro', 1, 'vln'], ['chorus', 'chorus', 1, 'voice'], ['coda', 'coda', 1, 'piano']] };
      }
      // radio: a fragment of a music box and an organ, heard through the tape, winding down
      const key = r([0, 2, 5, 7, 9]), Fm = form(key, false, r(RADIO), 4);
      return { kind, title: 'Radio', key, minor: false, meter: 4, tempo: P.tempo + Math.round(R() * 12), forms: { frag: Fm }, mel: { frag: melody(R, Fm, [72, 86], 'lilt') }, ost: ost(8, 0.5),
        segs: [['radio', 'frag', late ? 1 : 2, 'toy']] };
    }
    advance() {
      const c = this.ctl, R = this.R, toys = c.toys / 100, fz = c.fuzz / 100;
      if (!this.P || this.P.sig !== this.sig()) this.build();
      let P = this.P;
      if (P.si >= P.tune.segs.length) { P.ti++; P.si = 0; P.segT = 0; if (P.ti >= P.tunes.length) { const perf = P.perf + 1; this.build(); P = this.P; P.perf = perf; } else P.tune = P.tunes[P.ti]; }
      const T = P.tune, [kind, fname, reps, role] = T.segs[P.si], F = T.forms[fname], L = F.beats.length, segLen = L * reps, b = P.segT % L;
      const ch = F.beats[b], bar = F.barStart.filter(x => x <= b).length - 1, barLen = (F.barStart[bar + 1] ?? L) - F.barStart[bar], bib = b - F.barStart[bar];
      const chStart = b === 0 || F.beats[b - 1] !== ch, X = this.cast(T.kind), notes = [], D = this.st, prog = P.segT / segLen, lastBar = bar === F.bars.length - 1 && P.segT >= segLen - L;
      const push = (inst, m, len, vel, part, off, pan, shape) => { if (inst && isFinite(m)) notes.push([inst, I()[inst].drum ? m : fit(m, inst), len, Math.max(0.05, Math.min(1, vel)), part, off || 0, pan === undefined ? null : pan, shape]); };
      const mel = T.mel && T.mel[fname], melHere = mel ? mel.filter(n => n[0] === b) : [], melBusy = mel && mel.some(n => n[0] === b || n[0] === (b + 1) % L);
      const tones = ch.tones.map(x => ch.root + x);
      const sing = (vel = 1, shape) => { for (const [, off, len, m, v] of melHere) push(X.voice, m, len, v * vel, 'vocal', off, null, shape || (len > 1.5 ? 'swell' : undefined)); };
      const toyOst = (vel, oct = 0) => { if (!X.toy) return; for (const [at, k, o] of T.ost) if (Math.floor(at) === bib) { const m = fold(ch.root + ch.tones[k % ch.tones.length] + o + oct, [64, 84]); push(X.toy, m, 0.5, vel * (0.75 + 0.25 * R()), 'toy', at % 1); } };
      // ── the toy lullaby ──
      if (T.kind === 'lullaby') {
        const fade = kind === 'coda' ? 1 - prog * 0.8 : 1;
        if (X.strum && kind !== 'intro') {                      // finger-picked: thumb on the bass, fingers on the eighths
          if (bib === 0) push(X.strum, fold(ch.bass, [50, 57]), 1.5, 0.55 * fade, 'strum', 0);
          const up = vo(D, ch, 59, 74, 3); push(X.strum, up[(bib * 2 + 1) % up.length], 0.9, 0.38 * fade, 'strum', 0.5); if (bib > 0) push(X.strum, up[(bib * 2) % up.length], 0.9, 0.34 * fade, 'strum', 0);
        }
        if (kind === 'intro' || kind === 'interlude' || kind === 'coda') toyOst(0.55 * fade);
        else if (R() < 0.5 * toys && !melBusy) toyOst(0.32);
        if (X.organ && chStart && kind !== 'intro') { push(X.organ, fold(T.key, [40, 52]), barLen * 0.98, 0.26 * fade, 'drone', 0); push(X.organ, fold(T.key + 7, [47, 59]), barLen * 0.98, 0.22 * fade, 'drone', 0); }
        if (X.bass && bib === 0 && ['verse', 'chorus'].includes(kind) && P.si > 1) push(X.bass, fold(ch.bass, [31, 45]), barLen * 0.9, 0.45, 'bass', 0);
        if (['verse', 'chorus'].includes(kind)) sing(0.95);
        if (kind === 'chorus' && X.glock && bib === 0 && R() < 0.4 + 0.5 * toys) push(X.glock, fold(ch.root + ch.tones[R() < 0.5 ? 1 : 2], [84, 98]), 1.5, 0.3, 'glock', 0);
        if (X.toys) { if (P.segT === 0 && (kind === 'chorus' || kind === 'coda')) push(X.toys, 84, 3, 0.4 + 0.3 * toys, 'toys', 0); if (kind === 'chorus' && R() < 0.7 * toys) push(X.toys, 70, 0.3, 0.3, 'toys', 0.5); }
        if (this.ctl.era === 'late' && X.drums && kind === 'chorus') { if (bib === 0) push(X.drums, 36, 0.5, 0.3, 'drums'); if (bib === T.meter - 1 || bib === 2) push(X.drums, 37, 0.3, 0.25, 'drums'); }
        if (X.vc && kind === 'chorus' && chStart && this.ctl.era === 'late') push(X.vc, fold(ch.root + ch.tones[1], [45, 60]), barLen * 0.97, 0.38, 'strings', 0, null, 'swell');
      }
      // ── the fuzz rocker ──
      else if (T.kind === 'fuzz') {
        const hard = 0.6 + 0.4 * fz, r0 = fold(ch.root, [40, 51]), pw = [r0, r0 + 7, r0 + 12];
        if (X.rgtr && kind !== 'noise') for (const o of [0, 0.5]) { if (kind === 'end' && bar > 0) break; pw.forEach(m => push(X.rgtr, m, 0.45, (o ? 0.55 : 0.7) * hard, 'power', o)); }
        if (kind === 'end' && bar > 0) { /* the song stops dead */ }
        else {
          if (X.bass && kind !== 'intro') for (const o of [0, 0.5]) push(X.bass, fold(ch.root, [28, 43]), 0.45, 0.7, 'bass', o);
          if (X.drums && kind !== 'intro') {
            if (bib === 0 || bib === 2) push(X.drums, 36, 0.5, 0.85, 'drums'); if (bib === 2 && R() < 0.5) push(X.drums, 36, 0.4, 0.6, 'drums', 0.5);
            if (bib === 1 || bib === 3) push(X.drums, 38, 0.5, 0.8, 'drums');
            for (const o of [0, 0.5]) push(X.drums, kind === 'chorus' ? 46 : 42, 0.3, 0.45, 'drums', o);
            if (P.segT === 0) push(X.drums, 49, 1, 0.8, 'drums');
            if (kind === 'noise' && R() < 0.5) for (let i = 0; i < 4; i++) push(X.drums, [50, 47, 45, 43][i], 0.25, 0.6, 'drums', i * 0.25);
          }
          if (['verse', 'chorus'].includes(kind)) sing(1);
          if (kind === 'chorus' && X.toy && X.toy !== X.voice && R() < 0.2 + 0.8 * toys) for (const [at, iv] of T.rf) if (Math.floor(at) === (P.segT % 8)) push(X.toy, fold(ch.root + iv + 24, [67, 84]), 0.4, 0.55, 'toy', at % 1);   // the toy piano doubling the riff
          if (kind === 'intro' && X.lgtr) for (const [at, iv] of T.rf) if (Math.floor(at) === (P.segT % 8)) push(X.lgtr, fold(ch.root + iv + 12, [52, 72]), 0.45, 0.7, 'riff', at % 1);
          if (kind === 'noise' && X.lgtr && chStart) {        // feedback: long notes left to howl
            push(X.lgtr, fold(ch.root + 19, [64, 86]), barLen * 0.98, 0.5 + 0.4 * fz, 'feedback', 0, null, 'swell');
            if (R() < fz) push(X.lgtr, fold(ch.root + 12, [55, 76]), barLen * 0.6, 0.45 + 0.3 * fz, 'feedback', 0.5);
          }
          if (kind === 'noise' && X.rgtr && bib === 0) pw.forEach(m => push(X.rgtr, m, barLen * 0.95, 0.6 * hard, 'power', 0));
        }
      }
      // ── the country waltz ──
      else if (T.kind === 'waltz') {
        if (X.bass && bib === 0) push(X.bass, fold(bar % 2 ? ch.root + 7 : ch.bass, [31, 47]), 0.9, 0.6, 'bass', 0);
        if (X.clean && bib > 0) vo(D, ch, 55, 69, 3).forEach((m, i) => push(X.clean, m, 0.4, 0.38 + 0.04 * (bib === 1), 'strum', 0.01 * i));
        if (X.strum && bib === 0 && kind !== 'intro' && R() < 0.6) push(X.strum, fold(ch.root + ch.tones[1] + 12, [62, 79]), 0.9, 0.35, 'strum', 0.5);
        if (X.drums && kind !== 'intro') { if (bib === 0) push(X.drums, 36, 0.5, 0.35, 'drums'); else push(X.drums, 38, 0.3, 0.2, 'drums'); }
        if (['verse', 'chorus'].includes(kind)) sing(0.95);
        if ((kind === 'intro' || kind === 'coda') && X.steel && chStart) push(X.steel, fold(ch.root + ch.tones[1] + 12, [64, 81]), barLen * 0.95, 0.55, 'melody', 0, null, 'swell');
        if (X.steel && X.steel !== X.voice && kind === 'verse' && !melBusy && chStart && R() < 0.5) push(X.steel, fold(tones[2] + 12, [64, 84]), barLen * 0.9, 0.4, 'fill', 0, null, 'swell');
        if (kind === 'interlude') { if (X.toy) for (const [, off, len, m, v] of (T.mel.verse.filter(n => n[0] === b))) push(X.toy, m + 12, len, v * 0.8, 'melody', off); if (X.glock && bib === 0 && R() < toys) push(X.glock, fold(ch.root, [84, 96]), 1, 0.3, 'glock', 0); }
        if (X.vln && kind === 'chorus' && chStart && P.si >= 4) push(X.vln, fold(ch.root + ch.tones[2], [64, 79]), barLen * 0.95, 0.35, 'strings', 0, null, 'swell');
      }
      // ── the wide-screen ballad ──
      else if (T.kind === 'dream') {
        if (X.piano) {                                         // eighths broken across the chord
          const up = vo(D, ch, 55, 72, 3);
          if (bib === 0) push(X.piano, fold(ch.bass, [36, 50]), 1.8, 0.48, 'piano', 0);
          push(X.piano, up[(bib * 2) % up.length], 0.6, 0.32, 'piano', bib === 0 ? 0.5 : 0); push(X.piano, up[(bib * 2 + 1) % up.length], 0.6, 0.3, 'piano', 0.5);
        }
        if (X.organ && chStart && kind !== 'intro') vo({ vc: 60 }, ch, 52, 67, 3).forEach(m => push(X.organ, m, barLen * 0.98, 0.18, 'keys', 0));
        if (X.bass && kind !== 'intro') { if (bib === 0) push(X.bass, fold(ch.bass, [28, 45]), 1.8, 0.58, 'bass', 0); if (bib === 2) push(X.bass, fold(ch.root + 7, [31, 47]), 0.9, 0.45, 'bass', 0); }
        if (X.drums && ['verse', 'chorus', 'strings'].includes(kind) && P.si > 1) { if (bib === 0) push(X.drums, 36, 0.5, 0.5, 'drums'); if (bib === 2) push(X.drums, 36, 0.4, 0.35, 'drums', 0.5); if (bib % 2 === 1) push(X.drums, 38, 0.5, 0.42, 'drums'); for (const o of [0, 0.5]) push(X.drums, 42, 0.3, 0.2, 'drums', o); }
        if (['verse', 'chorus'].includes(kind)) sing(0.95);
        if (chStart && (kind === 'chorus' || kind === 'strings' || kind === 'coda')) {
          if (X.vc) push(X.vc, fold(ch.bass + 12, [43, 60]), barLen * 0.97, 0.42, 'strings', 0, null, 'swell');
          if (X.vln) push(X.vln, fold(ch.root + ch.tones[kind === 'strings' ? 2 : 1] + 12, [67, 84]), barLen * 0.97, kind === 'strings' ? 0.5 : 0.34, kind === 'strings' ? 'melody' : 'strings', 0, null, 'swell');
        }
        if (X.glock && kind === 'chorus' && bib === 0 && R() < 0.6 * toys) push(X.glock, fold(ch.root + ch.tones[1], [84, 98]), 1, 0.28, 'glock', 0);
      }
      // ── the radio fragment ──
      else {
        toyOst(0.5);
        for (const [, off, len, m, v] of melHere) push(X.glock && X.glock !== X.toy ? X.glock : X.toy, m, len, v * 0.6, 'melody', off);
        if (X.organ && chStart) push(X.organ, fold(ch.root, [40, 55]), barLen * 0.98, 0.22, 'drone', 0);
        if (X.toys && P.segT === 0) push(X.toys, 84, 3, 0.35, 'toys', 0);
        if (X.toys && P.segT === segLen - 2 && R() < toys) push(X.toys, 73, 2, 0.35, 'toys', 0);
      }
      // move on
      P.segT++; if (P.segT >= segLen) { P.si++; P.segT = 0; }
      const who = role ? ({ toy: X.toy, voice: X.voice, rgtr: X.rgtr, lgtr: X.lgtr, steel: X.steel, piano: X.piano, vln: X.vln })[role] || null : null;
      const view = { title: T.title, kind: T.kind, piece: PIECES[T.kind].name, section: kind, who, bars: F.bars, beatsL: F.beats, barStart: F.barStart, idx: b, bar, beat: bib, barLen, meter: T.meter, chord: ch.sym, deg: ch.deg, borrowed: ch.borrowed,
        key: NAME[T.key] + ' major', keyPc: T.key, minor: false, era: c.era, tape: c.tape, toys: c.toys, fuzz: c.fuzz,
        side: P.tunes.map(t => ({ title: t.title, kind: t.kind, key: NAME[t.key] + ' major' })), ti: P.ti, perf: P.perf + 1 };
      this.step++;
      return { step: this.step - 1, notes, view };
    }
  }

  // ── the picture: a four-track cassette deck in a dark room; the reels turn (and wobble with the tape), four meters
  //    show the four tracks, fireflies drift, and the cassette's label carries the song ──
  const TRACKS = [['toys', ['toy', 'glock', 'toys', 'vibes', 'psaltery']], ['strings', ['strum', 'guitar', 'rgtr', 'lgtr', 'steel', 'violin', 'cello']], ['keys', ['piano', 'upiano', 'organ']], ['rhythm', ['kit', 'upright', 'ebass']]];
  function draw(cx, W, H, s) {
    const v = s.at && s.at.view, now = s.now, sc = W / 1000, tape = v ? v.tape / 100 : 0.5;
    const bg = cx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0b0d14'); bg.addColorStop(1, '#1a1410'); cx.fillStyle = bg; cx.fillRect(0, 0, W, H);
    const lamp = cx.createRadialGradient(W * 0.2, H * 0.1, 0, W * 0.2, H * 0.1, H); lamp.addColorStop(0, 'rgba(255,200,120,.16)'); lamp.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = lamp; cx.fillRect(0, 0, W, H);
    // energy per track over the last moments
    const en = [0, 0, 0, 0], hit = {};
    if (v) for (let i = s.timeline.length - 1; i >= 0; i--) { const e = s.timeline[i]; if (e.t < now - 2) break; if (e.t > now) continue; for (const n of e.notes) { const t = e.t + (n[5] || 0) * e.d; if (t > now) continue; const k = Math.exp(-(now - t) * 3); const ti = TRACKS.findIndex(([, l]) => l.includes(n[0])); if (ti >= 0) en[ti] += n[3] * k; if (n[0] === 'toy' || n[0] === 'glock') hit.toy = Math.max(hit.toy || 0, n[3] * Math.exp(-(now - t) * 5)); } }
    // fireflies: more when the toys sound
    for (let i = 0; i < 40; i++) { const x = (i * 211.7 + Math.sin(now * 0.4 + i) * 60 * sc + now * 6 * (i % 3)) % W, y = (i * 97.3 + Math.cos(now * 0.33 + i * 1.7) * 40 * sc) % (H * 0.5), a = 0.15 + 0.6 * Math.max(0, Math.sin(now * (1 + i % 4) + i)) * (0.4 + (hit.toy || 0)); cx.fillStyle = `rgba(255,230,140,${a})`; cx.beginPath(); cx.arc(x, y, 1.8 * sc, 0, Math.PI * 2); cx.fill(); }
    // the deck
    const dx = W * 0.14, dy = H * 0.4, dw = W * 0.72, dh = H * 0.46;
    cx.fillStyle = '#2a2622'; cx.strokeStyle = '#4a433b'; cx.lineWidth = 2 * sc; cx.beginPath(); cx.roundRect ? cx.roundRect(dx, dy, dw, dh, 14 * sc) : cx.rect(dx, dy, dw, dh); cx.fill(); cx.stroke();
    // the cassette window and label
    const cw = dw * 0.56, chh = dh * 0.62, cxx = dx + dw * 0.05, cy = dy + dh * 0.12;
    cx.fillStyle = '#d9cdb4'; cx.fillRect(cxx, cy, cw, chh); cx.fillStyle = '#1c1915'; cx.fillRect(cxx + cw * 0.12, cy + chh * 0.42, cw * 0.76, chh * 0.42);
    const wob = v ? 1 + 0.06 * tape * Math.sin(now * 0.6 * Math.PI * 2) : 0, ang = now * 2.2 * wob;
    for (const [rx, rr] of [[0.3, 0.5 + 0.3 * (v ? (v.ti + 1) / v.side.length : 0.5)], [0.7, 0.8 - 0.3 * (v ? (v.ti + 1) / v.side.length : 0.5)]]) {
      const x = cxx + cw * rx, y = cy + chh * 0.63, R = chh * 0.17;
      cx.fillStyle = '#5a3d24'; cx.beginPath(); cx.arc(x, y, R * rr * 1.25, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = '#eee8dc'; cx.beginPath(); cx.arc(x, y, R * 0.42, 0, Math.PI * 2); cx.fill();
      cx.strokeStyle = '#1c1915'; cx.lineWidth = 2.2 * sc; for (let k = 0; k < 6; k++) { const a = ang + k * Math.PI / 3; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + Math.cos(a) * R * 0.4, y + Math.sin(a) * R * 0.4); cx.stroke(); }
    }
    cx.textBaseline = 'middle'; cx.textAlign = 'left';
    if (v) {
      cx.fillStyle = '#2a2016'; cx.font = `italic ${Math.round(22 * sc)}px "IBM Plex Serif", Georgia, serif`; cx.fillText(v.title, cxx + cw * 0.06, cy + chh * 0.16);
      cx.font = `${Math.round(11 * sc)}px "IBM Plex Mono", monospace`; cx.fillText(`${v.piece.toLowerCase()} · ${v.key} · ${v.meter}/4 · ${v.section}`, cxx + cw * 0.06, cy + chh * 0.31);
    }
    // four meters, one per track
    const mx = dx + dw * 0.66, mw = dw * 0.3, mh = dh * 0.1;
    TRACKS.forEach(([name], i) => { const y = dy + dh * (0.14 + 0.18 * i), lv = Math.min(1, en[i] / 2.2); cx.fillStyle = '#14120f'; cx.fillRect(mx, y, mw, mh);
      for (let k = 0; k < 14; k++) { if (k / 14 > lv) break; cx.fillStyle = k > 11 ? '#e06f6f' : k > 8 ? '#f0b44c' : '#9bd17e'; cx.fillRect(mx + 3 * sc + k * (mw - 6 * sc) / 14, y + 3 * sc, (mw - 6 * sc) / 14 - 2 * sc, mh - 6 * sc); }
      cx.fillStyle = 'rgba(255,255,255,.6)'; cx.font = `${Math.round(10 * sc)}px "IBM Plex Mono", monospace`; cx.fillText(`${i + 1} ${name}`, mx, y - 7 * sc); });
    if (v) {
      cx.fillStyle = v.borrowed ? '#f0b44c' : 'rgba(255,255,255,.75)'; cx.font = `600 ${Math.round(16 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${v.chord}  (${v.deg}${v.borrowed ? ', borrowed' : ''})`, dx + dw * 0.05, dy + dh * 0.88);
      cx.font = `${Math.round(11.5 * sc)}px "IBM Plex Sans", sans-serif`; let x = 30 * sc;
      v.side.forEach((t, i) => { const lab = `${i + 1}. ${t.title}`; cx.fillStyle = i === v.ti ? '#fff' : 'rgba(255,255,255,.45)'; cx.fillText(lab, x, 26 * sc); x += cx.measureText(lab).width + 18 * sc; });
      cx.textAlign = 'right'; cx.fillStyle = 'rgba(255,255,255,.55)'; cx.fillText(v.era === 'late' ? '2001–2010: strings, piano, wide-screen' : '1995–1999: four-track, toys and fuzz', W - 24 * sc, H - 16 * sc);
    } else { cx.font = `${Math.round(18 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = 'rgba(255,255,255,.6)'; cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H * 0.2); }
  }

  let tapeNow = -1;
  const setTape = (kit, x) => { if (kit && kit.tape && Math.abs(x - tapeNow) > 0.01) { kit.tape(x); tapeNow = x; } };
  const INSTS = ['toy', 'glock', 'toys', 'strum', 'psaltery', 'organ', 'upiano', 'piano', 'steel', 'guitar', 'rgtr', 'lgtr', 'upright', 'ebass', 'kit', 'cello', 'violin'];
  window.Proc.engine({
    name: 'algohorse', Score: HorseScore, seed: 1995, instruments: INSTS,
    lead: { parts: ['vocal', 'melody'], note: 'the song\'s melody (no synthetic voices: the bowed psaltery, pedal steel, fuzz guitar or toy piano carries it; sing it yourself in the voice recorder)' },
    defaults: { play: 'side', era: 'early', tempo: 0, tape: 55, toys: 60, fuzz: 60, ens: INSTS.slice(),
      vol: { toy: 0.5, glock: 0.6, toys: 0.8, strum: 0.9, psaltery: 1, organ: 0.5, upiano: 0.8, piano: 1.1, steel: 1.3, guitar: 1, rgtr: 0.35, lgtr: 0.8, upright: 0.55, ebass: 0.35, kit: 1.3, cello: 1.3, violin: 1.5 } },
    controls: [
      { type: 'seg', key: 'era', label: 'Era', options: [['early', '1995–99'], ['late', '2001–10']],
        info: '1995–99 (Vivadixiesubmarinetransmissionplot, Good Morning Spider): a four-track at home, toy instruments, radio static between songs, fuzz rockers beside whispered lullabies. 2001–10 (It\'s a Wonderful Life, Dreamt for Light Years in the Belly of a Mountain, Dark Night of the Soul): wider and calmer, piano and strings, steadier drums, less tape.' },
      { type: 'select', key: 'play', label: 'Play', options: [['side', 'An album side'], ['lullaby', 'Toy lullaby'], ['fuzz', 'Fuzz rocker'], ['waltz', 'Country waltz'], ['dream', 'Wide-screen ballad'], ['radio', 'Radio fragment']],
        info: 'Toy lullaby: slow, in three or four, a finger-picked strumstick, a toy piano ostinato, a pump-organ drone and a hushed melody that sighs downward by step, over major chords darkened by the minor four (I – iii – IV – iv) or a falling bass (I – I/♭7 – vi).\n\nFuzz rocker: two or three power chords (I – ♭VII – IV), fuzz guitars, a hard backbeat, the toy piano doubling the riff two octaves up, and a break of guitar feedback; it stops dead.\n\nCountry waltz: three-four with bass on one and guitar on two and three, pedal steel carrying the tune, brushes.\n\nWide-screen ballad: the later records: piano in broken eighths, cello and violin swelling in, organ, a steady soft kit.\n\nRadio fragment: a music-box phrase and an organ heard through a worn tape, winding down, as between the songs of the early albums.\n\nAn album side: a run of these, with radio fragments between.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute. At 0 each song keeps its own tempo (the lullabies slow, the rockers fast).' },
      { type: 'range', key: 'tape', label: 'Tape', min: 0, max: 100, fmt: x => x < 20 ? 'clean' : x < 60 ? 'four-track' : 'worn cassette', info: 'How much of the four-track cassette is heard on the whole mix: the speed wavering (wow and flutter), the top end worn away, a little saturation and hiss. The radio fragments push it further.' },
      { type: 'range', key: 'toys', label: 'Toys', min: 0, max: 100, fmt: x => x + '%', info: 'How often the toy piano, glockenspiel and toy box (shakers, wind chimes, a toy train whistle) join in beyond their own parts.' },
      { type: 'range', key: 'fuzz', label: 'Fuzz', min: 0, max: 100, fmt: x => x < 30 ? 'clean' : x < 70 ? 'fuzz' : 'blown out', info: 'How hard the rockers are played: the guitars through distortion (rhythm and lead), harder strokes, and how long the feedback howls in the break.' },
    ],
    linked: { era: v => ({ tape: v === 'late' ? 25 : 55 }) },
    onControl(key, value, kit, settings) {
      if (!kit) return;
      const f = (settings.fuzz ?? 60) / 100; kit.driveOn = Object.assign(kit.driveOn || {}, { lgtr: f > 0.2, rgtr: f > 0.45, guitar: f > 0.75 });
      setTape(kit, (settings.tape ?? 55) / 100);
    },
    onStep: (r, t, d, kit) => {
      if (r.view) setTape(kit, Math.max(r.view.tape / 100, r.view.kind === 'radio' ? 0.85 : 0));
      if (window.VoiceStudio) window.VoiceStudio.onStep(r, t, d, kit);
    },
    describe: s => s.era === 'early' ? 'Sparklehorse, 1995–99: toy lullabies, fuzz rockers and radio fragments on a four-track.' : 'Sparklehorse, 2001–10: wide-screen ballads with piano and strings, lullabies and waltzes.',
    draw,
  });
  window.HorseScore = HorseScore;
  window.HorseLab = { PIECES, TRACKS };
})();
