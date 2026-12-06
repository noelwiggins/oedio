/* AlgoHead: a performance built the way the Grateful Dead built theirs. Songs in the American vein (country, folk and
   rock changes, three-part vocal harmony, a pedal steel), long modal jams on two-chord vamps that build to a peak and
   drift away, the Bo Diddley beat, riffs in seven and ten, two drummers playing against each other, and Drums and
   Space: free, beatless sound. In a Show the pieces run into each other ("segues", written >), each new key chosen to
   share as many notes as possible with the last.
   The ways of playing are theirs: a lead guitar running eighth- and triplet-note lines through the mode, a rhythm guitar
   in high chord inversions, a bass playing counter-melodies rather than roots, a piano or organ, two drum kits.
   Every song, melody, riff and solo here is written by rule from the seed; nothing is taken from their records, and
   the titles are made up. A step is one beat. */
(function () {
  'use strict';
  const { rng } = window.Proc, J = window.Jazz, I = () => window.Proc.INSTRUMENTS;
  const NM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const chordOf = (root, q) => J.chord(NM[((root % 12) + 12) % 12] + q);
  const fold = (m, r) => { while (m < r[0]) m += 12; while (m > r[1]) m -= 12; return m; };
  const fit = (m, inst) => fold(m, I()[inst].range);
  const MODES = { Ionian: [0, 2, 4, 5, 7, 9, 11], Mixolydian: [0, 2, 4, 5, 7, 9, 10], Dorian: [0, 2, 3, 5, 7, 9, 10], Lydian: [0, 2, 4, 6, 7, 9, 11], Aeolian: [0, 2, 3, 5, 7, 8, 10] };
  const KEYS = [4, 9, 2, 7, 0, 11, 6];                       // guitar keys: E A D G C B F♯
  // song changes by degree in a major key
  const DEG = { I: [0, ''], IV: [5, ''], V: [7, ''], V7: [7, '7'], vi: [9, 'm'], ii: [2, 'm7'], iii: [4, 'm'], bVII: [10, ''], bIII: [3, ''], I7: [0, '7'], IV7: [5, '7'] };
  const VERSES = [['I', 'I', 'IV', 'I', 'I', 'I', 'V', 'V'], ['I', 'IV', 'I', 'V', 'I', 'IV', 'V', 'I'], ['I', 'bVII', 'IV', 'I', 'I', 'bVII', 'IV', 'I'], ['I', 'V', 'vi', 'IV', 'I', 'V', 'IV', 'I'], ['I', 'iii', 'IV', 'I', 'I', 'iii', 'IV V', 'I'], ['vi', 'IV', 'I', 'V', 'vi', 'IV', 'V', 'V']];
  const CHORUSES = [['IV', 'I', 'IV', 'I', 'IV', 'I', 'V', 'V'], ['IV', 'V', 'I', 'vi', 'IV', 'V', 'I', 'I'], ['bVII', 'IV', 'I', 'I', 'bVII', 'IV', 'V', 'V'], ['ii', 'V7', 'I', 'vi', 'ii', 'V7', 'I', 'I'], ['IV', 'IV', 'I', 'I', 'IV', 'IV', 'V', 'bVII IV']];
  // jam vamps: [quality, interval above the tonic, beats]; and the mode the lead plays in
  const VAMPS = [
    { mode: 'Mixolydian', ch: [['7', 0, 8], ['', 10, 8]], name: 'I7 – ♭VII' },
    { mode: 'Dorian', ch: [['m7', 0, 8], ['7', 5, 8]], name: 'i7 – IV7' },
    { mode: 'Mixolydian', ch: [['', 0, 4], ['', 10, 4], ['', 5, 4], ['', 0, 4]], name: 'I – ♭VII – IV – I' },
    { mode: 'Lydian', ch: [['maj7', 0, 8], ['', 2, 8]], name: 'I – II' },
    { mode: 'Dorian', ch: [['m7', 0, 16]], name: 'one chord, i7' },
    { mode: 'Aeolian', ch: [['m', 0, 8], ['', 8, 4], ['', 10, 4]], name: 'i – ♭VI – ♭VII' },
  ];
  const ODD = { '7': { groups: [2, 2, 3], ch: [['m7', 0], ['m7', 0], ['', 10], ['', 5]] }, '10': { groups: [3, 3, 2, 2], ch: [['', 0], ['', 10]] } };
  const W1 = ['Copper', 'Juniper', 'Lantern', 'Sparrow', 'Cypress', 'Harbor', 'Ember', 'Prairie', 'Thistle', 'Meadow', 'Cinder', 'Willow', 'Hollow', 'Marigold', 'Railroad', 'Lamplight', 'Driftwood', 'Bramble', 'Saltwater', 'Kettle'];
  const W2 = ['Morning', 'Waltz', 'Road', 'Blues', 'Ferry', 'Sky', 'Lullaby', 'Rider', 'Station', 'Ramble', 'Rain', 'Dance', 'Crossing', 'Shuffle', 'Hymn', 'Wheel', 'Moon', 'Garden', 'Ballad', 'River'];
  const KIND = { song: 'Song', jam: 'Jam', shuffle: 'Bo Diddley', odd: 'Odd meter', drums: 'Drums', space: 'Space' };
  const pick = (ens, list) => list.find(x => ens.includes(x)) || null;

  class HeadScore {
    constructor(seed) {
      this.seed = seed; this.R = rng(seed ^ 0xdead); this.step = 0;
      this.ctl = { piece: 'show', era: 'classic', tempo: 112, explore: 55, jam: 3, meter: '7', ens: [] };
      this.P = null; this.perf = 0; this.st = {}; this.imps = {};
    }
    stepSec() { const t = this.P && this.P.tune && this.P.tune.kind === 'space' ? Math.min(this.ctl.tempo, 70) : this.ctl.tempo; return 60 / Math.max(40, t); }
    sig() { return this.ctl.piece + '|' + this.ctl.meter; }
    cast() {
      const ens = this.ctl.ens || [], era = this.ctl.era;
      return { lead: pick(ens, ['lgtr', 'steel', 'piano', 'hammond']), rhythm: pick(ens, ['rgtr']), bass: pick(ens, ['ebass']), keys: pick(ens, era === 'primal' ? ['hammond', 'piano'] : ['piano', 'hammond']),
        steel: pick(ens, ['steel']), drumA: pick(ens, ['kit']), drumB: pick(ens, ['kit2']), perc: pick(ens, ['perc']), voice: pick(ens, ['steel', 'lgtr', 'piano']), beam: pick(ens, ['drone']), gong: pick(ens, ['gong']), timp: pick(ens, ['timp']) };
    }
    // ── the plan: the tunes of the performance, and each tune's sections ──
    build() {
      const c = this.ctl, R = this.R, kinds = c.piece === 'show' ? ['song', 'jam', 'drums', 'space', 'jam', 'song'] : c.piece === 'drums' ? ['drums', 'space'] : [c.piece];
      const tunes = []; let prev = null;
      for (const k of kinds) { const t = this.tune(k, prev); tunes.push(t); if (t.key !== undefined) prev = t; }
      tunes.forEach((t, i) => { t.next = tunes[i + 1] || null; });
      this.P = { sig: this.sig(), tunes, ti: 0, tune: tunes[0], si: 0, segT: 0, perf: (this.P ? this.P.perf : 0) };
    }
    // the next key: the one whose scale shares most notes with the last (a segue moves by common tones)
    nextKey(prev, modeName) {
      const R = this.R; if (!prev) return KEYS[Math.floor(R() * KEYS.length)];
      const pcs = (k, m) => MODES[m].map(x => (k + x) % 12), had = pcs(prev.key, prev.mode);
      const cands = KEYS.filter(k => k !== prev.key).map(k => [k, pcs(k, modeName).filter(p => had.includes(p)).length + R() * 0.9]);
      cands.sort((a, b) => b[1] - a[1]); return cands[0][0];
    }
    title(kind, key, mode) { const R = this.R; return kind === 'jam' ? `Jam in ${NAME[key]} ${mode}` : kind === 'drums' ? 'Drums' : kind === 'space' ? 'Space' : `${W1[Math.floor(R() * W1.length)]} ${W2[Math.floor(R() * W2.length)]}`; }
    chartFrom(list, key) {                                  // degrees (two to a bar when written "IV V") → bars of [chord, beats]
      return list.map(b => { const d = b.split(' '); return d.map(x => [chordOf(key + DEG[x][0], DEG[x][1]), 4 / d.length]); });
    }
    form(bars) { const beats = [], barStart = []; for (const bar of bars) { barStart.push(beats.length); for (const [ch, n] of bar) for (let i = 0; i < n; i++) beats.push(ch); } return { bars, beats, barStart }; }
    tune(kind, prev) {
      const c = this.ctl, R = this.R, J2 = Math.max(1, c.jam);
      if (kind === 'drums' || kind === 'space') {
        const t = { kind, title: this.title(kind), forms: {}, segs: kind === 'drums' ? [['drums', 48 + 16 * J2, 'drums']] : [['space', 40 + 8 * J2, null]] };
        if (prev) { t.key = prev.key; t.mode = prev.mode; }
        return t;
      }
      if (kind === 'song') {
        const mode = 'Ionian', key = this.nextKey(prev, mode), V = VERSES[Math.floor(R() * VERSES.length)], C = CHORUSES[Math.floor(R() * CHORUSES.length)];
        const verse = this.form(this.chartFrom(V, key)), chorus = this.form(this.chartFrom(C, key));
        const country = R() < 0.5, mel = r => J.compose(R, r.bars, [57, 72]);
        const vm = mel(verse), cm = mel(chorus);
        const solo = Math.max(1, Math.round(J2 / 2));
        const segs = [['intro', 8, 'lead'], ['verse', 32, 'voice'], ['chorus', 32, 'voice'], ['verse', 32, 'voice'], ['chorus', 32, 'voice'], ['solo', 32 * solo, 'lead'], ['chorus', 32, 'voice'], ['tag', 8, 'lead']];
        return { kind, key, mode, title: this.title(kind), country, groove: country ? 'two' : 'rock', forms: { verse, chorus, intro: verse, solo: verse, tag: chorus, transition: chorus }, mel: { verse: vm, chorus: cm }, segs, strum: Math.floor(R() * 4) };
      }
      if (kind === 'jam') {
        let vamp = VAMPS[Math.floor(R() * VAMPS.length)]; if (prev && prev.kind === 'jam' && vamp.mode === prev.mode) vamp = VAMPS[(VAMPS.indexOf(vamp) + 1) % VAMPS.length];
        const key = this.nextKey(prev, vamp.mode), bars = []; let cur = [], acc = 0;
        for (const [q, iv, n] of vamp.ch) for (let b = 0; b < n; b += 4) bars.push([[chordOf(key + iv, q), 4]]);
        const f = this.form(bars), L = f.beats.length, reps = n => Math.max(1, Math.round(n * 16 / L));
        const theme = J.compose(R, bars, [62, 79]);
        return { kind, key, mode: vamp.mode, vamp: vamp.name, title: this.title(kind, key, vamp.mode), groove: 'jam', forms: { theme: f, jam: f, peak: f, drift: f, transition: f }, theme,
          segs: [['theme', L * reps(1), 'lead'], ['jam', L * reps(J2 * 1.5), 'lead'], ['peak', L * reps(1 + J2 / 3), 'lead'], ['drift', L * reps(1), 'lead'], ['transition', L * reps(0.5), 'lead']] };
      }
      if (kind === 'shuffle') {
        const mode = 'Mixolydian', key = this.nextKey(prev, mode), f = this.form([[[chordOf(key, ''), 4]], [[chordOf(key, ''), 4]], [[chordOf(key, ''), 4]], [[chordOf(key + 10, ''), 2], [chordOf(key + 5, ''), 2]]]);
        const vf = this.form(f.bars.concat(f.bars)), vm = J.compose(R, vf.bars, [57, 72]), L = 16;
        return { kind, key, mode, title: this.title(kind), groove: 'bo', forms: { groove: f, verse: vf, jam: f, peak: f, tag: f, transition: f }, mel: { verse: vm },
          segs: [['groove', 16, 'lead'], ['verse', 32, 'voice'], ['verse', 32, 'voice'], ['jam', L * Math.max(2, J2 * 2), 'lead'], ['peak', L * 2, 'lead'], ['verse', 32, 'voice'], ['tag', 16, 'lead']] };
      }
      // odd meter: a riff in seven or ten
      const O = ODD[c.meter] || ODD['7'], mode = O.ch[0][0] === 'm7' ? 'Dorian' : 'Mixolydian', key = this.nextKey(prev, mode), n = O.groups.reduce((a, b) => a + b, 0);
      const bars = O.ch.map(([q, iv]) => [[chordOf(key + iv, q), n]]), f = this.form(bars), sc = MODES[mode];
      const riff = []; let at = 0; O.groups.forEach((g, gi) => { const d = gi === 0 ? 0 : [2, 4, 3, 1][Math.floor(R() * 4)]; riff.push([at, sc[d % 7] + 12 * Math.floor(d / 7), Math.min(g, 1.5), 0.85]); if (g >= 3 && R() < 0.7) riff.push([at + 1.5, sc[(d + 1) % 7], 0.5, 0.6]); at += g; });
      const L = f.beats.length;
      return { kind: 'odd', key, mode, title: this.title('odd'), groove: 'odd', groups: O.groups, meter: c.meter + '/4', riff, forms: { riff: f, jam: f, peak: f, transition: f },
        segs: [['riff', L, 'lead'], ['jam', L * Math.max(2, J2), 'lead'], ['peak', L, 'lead'], ['riff', L, 'lead'], ['transition', L, 'lead']] };
    }
    imp(inst, style, range) {
      const k = inst + ':' + style + ':' + this.P.ti + ':' + Math.round(this.ctl.explore / 10);
      if (!this.imps[k]) {
        const im = new J.Improviser(style, this.R, range || I()[inst].range), x = this.ctl.explore / 100;
        im.S.chroma = (im.S.chroma || 0) + 0.12 * x; im.S.leap = (im.S.leap || 0) + 0.15 * x; im.S.scream = (im.S.scream || 0) + 0.04 * x; im.S.blue = (im.S.blue || 0) * (1 - 0.4 * x);
        this.imps[k] = im;
      }
      return this.imps[k];
    }
    // ── one beat ──
    advance() {
      const c = this.ctl, R = this.R;
      if (!this.P || this.P.sig !== this.sig()) { this.build(); this.imps = {}; }
      let P = this.P;
      if (P.si >= P.tune.segs.length) {                    // the tune is over: segue into the next, or a new performance
        P.ti++; P.si = 0; P.segT = 0;
        if (P.ti >= P.tunes.length) { const perf = P.perf + 1; this.build(); this.imps = {}; P = this.P; P.perf = perf; }
        else P.tune = P.tunes[P.ti];
      }
      const T = P.tune, [kind, segLen, roleWho] = T.segs[P.si], prog = P.segT / segLen, notes = [], X = c.explore / 100, cast = this.cast();
      const F = T.forms[kind] || null, L = F ? F.beats.length : 4, b = F ? P.segT % L : P.segT % 4;
      const ch = F ? F.beats[b] : null, next = F ? F.beats[(b + 1) % L] : null;
      const bar = F ? F.barStart.filter(x => x <= b).length - 1 : Math.floor(P.segT / 4), barLen = F ? F.bars[bar].reduce((a, [, n]) => a + n, 0) : 4, bib = F ? b - F.barStart[bar] : P.segT % 4;
      // intensity: how hard the band is playing
      let inten = { intro: 0.45, verse: 0.5, chorus: 0.6, solo: 0.55 + 0.3 * prog, tag: 0.6, theme: 0.45, jam: 0.45 + 0.4 * prog * (0.6 + 0.4 * X), peak: 0.92, drift: 0.4 - 0.15 * prog, transition: 0.35 - 0.15 * prog, groove: 0.55, riff: 0.6, drums: 0.4 + 0.5 * Math.sin(Math.PI * Math.min(1, prog * 1.15)), space: 0.3 }[kind] || 0.5;
      if (c.era === 'primal') inten = Math.min(1, inten + 0.05);
      const swing = T.groove === 'bo' ? 0.5 : 0.5, D = this.st;
      const push = (inst, m, len, vel, part, off, pan, shape) => { if (inst) notes.push([inst, m, len, vel, part, off || 0, pan === undefined ? null : pan, shape]); };
      const lastBarOfPhrase = F && (bar % 4 === 3) && bib === barLen - 1;
      // ── Drums ──
      if (kind === 'drums' || kind === 'space') this.freeBeat(kind, prog, inten, cast, push, T);
      else {
        this.drumA(T.groove, kind, bib, barLen, bar, inten, cast, push, lastBarOfPhrase, P.segT === 0, T);
        this.drumB(T.groove, kind, bib, barLen, inten, cast, push, T);
      }
      if (F) {
        const tones = ch.tones.map(x => ch.root + x), key = T.key;
        // ── the bass: roots and walks in the songs, counter-melodies in the jams ──
        if (cast.bass) {
          const lo = [28, 45];
          if (T.groove === 'odd' && kind !== 'jam' && kind !== 'peak') { for (const [at, iv, len, vel] of T.riff) if (Math.floor(at) === bib) push(cast.bass, fold(ch.root + iv, [33, 52]), len, vel * 0.8, 'bass', at % 1); }
          else if (['jam', 'peak', 'drift', 'solo'].includes(kind) && (T.kind !== 'song' || R() < 0.5)) {
            const im = this.imp(cast.bass, 'phil', [28, 55]), lead = cast.lead && this.imps[Object.keys(this.imps).find(k => k.startsWith(cast.lead + ':jerry'))];
            if (lead) im.dir = -lead.dir;                       // counter-melody: move against the lead
            const out = im.beat(ch, next, bib, inten, swing);
            if (bib === 0 && R() < 0.5 && !out.some(n => n[1] === 0)) out.unshift([fold(ch.root, lo), 0, 0.9, 0.75]);
            for (const [m, off, len, vel] of out) push(cast.bass, m, len, vel * 0.95, 'bass', off);
          } else if (T.groove === 'bo') { for (const [at, iv] of [[0, 0], [0.75, 12], [1.5, 0], [2.5, 7], [3, 0]]) if (Math.floor(at) === bib) push(cast.bass, fold(ch.root + iv, [33, 52]), 0.4, 0.75, 'bass', at % 1); }
          else {
            const chStart = b === 0 || F.beats[b - 1] !== ch, toNext = next !== ch;
            if (chStart) push(cast.bass, fold(ch.root, lo), 0.95, 0.75, 'bass', 0);
            else if (toNext) { const tgt = fold(next.root, lo), app = R() < 0.5 ? tgt + (R() < 0.5 ? 1 : -1) : tgt + (tgt > fold(ch.root, lo) ? -2 : 2); push(cast.bass, app, 0.9, 0.62, 'bass', 0); if (R() < 0.3 * (0.5 + X)) push(cast.bass, app + (R() < 0.5 ? 1 : -1), 0.4, 0.5, 'bass', 0.5); }
            else push(cast.bass, fold(ch.root + (bib % 2 ? 7 : (R() < 0.5 ? 4 : 7)), lo), 0.9, 0.62, 'bass', 0);
          }
        }
        // ── the rhythm guitar: high inversions, moving as little as possible ──
        if (cast.rhythm && !(kind === 'space')) {
          const v = this.voicing(ch, kind === 'jam' || kind === 'peak');
          let hits = [];
          if (T.groove === 'two') hits = [[[1, 0.45], [3, 0.45]], [[0, 0.7], [1.5, 0.35], [3, 0.45]], [[1, 0.5], [2.5, 0.3], [3, 0.5]], [[0.5, 0.3], [1, 0.45], [3, 0.45], [3.5, 0.3]]][T.strum || 0];
          else if (T.groove === 'rock') hits = [[[0, 0.6], [1.5, 0.35], [2.5, 0.35], [3, 0.5]], [[0, 0.6], [0.5, 0.25], [1.5, 0.4], [3, 0.5]], [[0, 0.7], [2, 0.6], [2.5, 0.3]], [[1, 0.5], [1.5, 0.3], [3, 0.5], [3.5, 0.3]]][T.strum || 0];
          else if (T.groove === 'bo') hits = [[0.75, 0.3], [2.5, 0.3]];
          else if (T.groove === 'odd') hits = T.riff.map(([at, , , vel]) => [at, vel * 0.5]).filter(([at]) => at < barLen);
          else hits = [[0.5, 0.35], [1.75, 0.25], [2.5, 0.35], [3.5, 0.25]].filter(() => R() < 0.25 + 0.35 * inten);
          for (const [at, vel] of hits) if (Math.floor(at) === bib) v.forEach((m, k) => push(cast.rhythm, m, kind === 'peak' ? 0.3 : 0.45, vel * (0.85 + 0.3 * inten), 'guitar', at % 1 + k * 0.012));
        }
        // ── the keyboard: rolled piano chords and fills, or a held organ ──
        if (cast.keys) {
          const chStart = b === 0 || F.beats[b - 1] !== ch, vo = this.voicing(ch, true, [52, 72]);
          if (cast.keys === 'hammond') {
            if (chStart) { const dur = (() => { let n = 0; for (let k = b; k < L && F.beats[k] === ch; k++) n++; return n; })(); vo.forEach(m => push('hammond', m, Math.min(dur, 8) * 0.97, 0.4 + 0.2 * inten, 'keys', 0)); }
            if (kind === 'peak' && R() < 0.5) vo.forEach(m => push('hammond', m + 12, 0.3, 0.55, 'keys', 0.5));
          } else {
            if (chStart) vo.forEach((m, k) => push(cast.keys, m, T.groove === 'jam' ? 1.2 : 1.8, 0.33 + 0.15 * inten, 'piano', k * 0.025));
            else if (R() < (T.groove === 'jam' ? 0.35 : 0.25) * (0.6 + inten)) { const at = [0.5, 1.5, 0.75][Math.floor(R() * 3)] % 1; vo.slice(0, 3).forEach(m => push(cast.keys, m + 12, 0.35, 0.3, 'piano', at)); }
            if ((lastBarOfPhrase || (kind === 'jam' && R() < 0.12 * X)) && R() < 0.5) { const sc = J.scaleNotes(ch, 72, 88); let k = Math.floor(R() * (sc.length - 4)); for (let i = 0; i < 4; i++) push(cast.keys, sc[k + i], 0.22, 0.35, 'piano', i * 0.25); }
          }
        }
        // ── the pedal steel: long sliding notes in the songs ──
        if (cast.steel && cast.steel !== cast.lead && T.kind === 'song' && ['verse', 'chorus', 'intro', 'tag'].includes(kind) && (T.country || c.era === 'late') && bib === 0 && R() < 0.5) {
          const m = fold(tones[Math.floor(R() * tones.length)] + 12, [64, 84]); push(cast.steel, m, 6, 0.42, 'steel', 0.5, null, 'slide');
        }
        // ── the voices: the melody, and a third above it in harmony ──
        const mel = T.mel && T.mel[kind];
        if (mel && cast.voice && (kind === 'verse' || kind === 'chorus')) {
          const at = P.segT % L, sc = MODES.Ionian.map(x => (T.key + x) % 12);
          for (const [bi, off, len, m, vel] of mel) if (bi === at) {
            push(cast.voice, fit(m, cast.voice), len, vel * 0.9, 'vocal', off);
            if (kind === 'chorus' || c.era === 'late') { const pc = ((m % 12) + 12) % 12, k = sc.indexOf(pc), up = k >= 0 ? m + ((sc[(k + 2) % 7] - pc + 12) % 12) : m + 4; push(cast.voice, fit(up, cast.voice), len, vel * 0.65, 'harmony', off); }
          }
        }
        // ── the lead guitar ──
        if (cast.lead) {
          const at = P.segT % L;
          if (kind === 'intro' && T.mel) { for (const [bi, off, len, m, vel] of T.mel.verse) if (bi === at) push(cast.lead, fit(m + 12, cast.lead), len, vel, 'theme', off); }
          else if (kind === 'theme') { for (const [bi, off, len, m, vel] of T.theme) if (bi === at) push(cast.lead, fit(m, cast.lead), len, vel * 1.05, 'theme', off); }
          else if (kind === 'verse' || kind === 'chorus') {          // fills between the sung lines
            const busy = mel && mel.some(([bi]) => bi === at || bi === (at + 1) % L);
            if (!busy && R() < 0.6) for (const [m, off, len, vel] of this.imp(cast.lead, 'jerry').beat(ch, next, bib, 0.35, swing)) push(cast.lead, m, len, vel * 0.8, 'fill', off);
          } else if (kind === 'transition') {
            if (bib === 0 && R() < 0.7) { const nt = T.next, common = nt && nt.key !== undefined ? MODES[nt.mode].map(x => (nt.key + x) % 12).filter(p => MODES[T.mode].map(x => (T.key + x) % 12).includes(p)) : tones.map(x => x % 12); const pc = common[Math.floor(R() * common.length)]; push(cast.lead, fold(pc + 60, [62, 81]), barLen * 0.95, 0.55, 'solo', 0, null, 'swell'); }
          } else if (['solo', 'jam', 'peak', 'drift', 'tag', 'groove', 'riff'].includes(kind)) {
            const style = T.kind === 'song' || kind === 'tag' ? 'jerry' : 'jerryJam';
            if (kind === 'riff') { for (const [at2, iv, len, vel] of T.riff) if (Math.floor(at2) === bib) push(cast.lead, fold(ch.root + iv, [57, 74]), len, vel * 0.75, 'riff', at2 % 1); }
            else for (const [m, off, len, vel] of this.imp(cast.lead, style).beat(ch, next, bib, kind === 'drift' ? 0.3 : inten, swing)) push(cast.lead, m, kind === 'drift' ? len * 1.6 : len, vel, 'solo', off);
            if (kind === 'peak' && R() < 0.3) { const hi = fold(tones[Math.floor(R() * tones.length)] + 24, [74, 88]); for (let i = 0; i < 4; i++) push(cast.lead, hi, 0.22, 0.85, 'solo', i * 0.25); }
          }
        }
      }
      // move on
      P.segT++;
      if (P.segT >= segLen) { P.si++; P.segT = 0; }
      const show = P.tunes.map(t => ({ title: t.title, kind: t.kind, key: t.key !== undefined && t.kind !== 'drums' && t.kind !== 'space' ? NAME[t.key] + ' ' + (t.mode === 'Ionian' ? 'major' : t.mode) : '' }));
      const view = { title: T.title, kind: T.kind, section: kind, who: roleWho === 'lead' ? cast.lead : roleWho === 'voice' ? cast.voice : roleWho === 'drums' ? cast.drumA : null,
        bars: F ? F.bars : null, beatsL: F ? F.beats : null, barStart: F ? F.barStart : null, idx: F ? b : 0, bar, beat: bib, barLen, chord: ch ? ch.sym : '', free: !F,
        key: T.key !== undefined ? NAME[T.key] + ' ' + (T.mode === 'Ionian' ? 'major' : T.mode) : '', keyPc: T.key, mode: T.mode, vamp: T.vamp, meter: T.meter || '4/4', groove: T.groove || (T.kind === 'drums' ? 'drums' : 'free'),
        energy: inten, show, ti: P.ti, segue: T.next ? T.next.title : null, perf: P.perf + 1, era: c.era, cycles: D.cycles || null, prog };
      this.step++;
      return { step: this.step - 1, notes, view };
    }
    // the rhythm guitar's chord: a triad (with a seventh or a suspension in the jams) in the inversion nearest the last
    voicing(ch, rich, range = [57, 77]) {
      const R = this.R, pcs = [ch.root, ch.root + ch.tones[1], ch.root + ch.tones[2]].map(x => x % 12);
      if (rich && ch.tones[3] !== undefined && R() < 0.5) pcs[0] = (ch.root + ch.tones[3]) % 12;
      const key = range.join(), prev = (this.st.top = this.st.top || {})[key] || (range[0] + range[1]) / 2 + 4;
      let best = null, bd = 1e9;
      for (let base = range[0]; base <= range[1] - 7; base++) {
        if (!pcs.includes(base % 12)) continue;
        const v = [base]; for (let k = 1; k <= 2; k++) { let m = v[v.length - 1] + 1; while (!pcs.includes(m % 12) || v.some(x => x % 12 === m % 12)) m++; v.push(m); }
        if (v[2] > range[1]) continue; const d = Math.abs(v[2] - prev); if (d < bd) { bd = d; best = v; }
      }
      best = best || [range[0], range[0] + 4, range[0] + 7]; this.st.top[key] = best[2]; return best;
    }
    // ── drummer one: the groove ──
    drumA(groove, kind, bib, barLen, bar, inten, cast, push, fill, first, T) {
      const d = cast.drumA; if (!d) return; const R = this.R, D = (k, off, vel) => push(d, k, 0.5, Math.min(1, vel), 'drums', off);
      if (first && kind !== 'verse') D(49, 0, 0.6);
      if (groove === 'two') { if (bib % 2 === 0) D(36, 0, 0.55); else { D(37, 0, 0.45); D(44, 0, 0.3); } D(51, 0, 0.22); if (R() < 0.3) D(51, 0.5, 0.15); }
      else if (groove === 'rock') { D(42, 0, 0.32); D(42, 0.5, 0.2); if (bib % 2 === 0) { D(36, 0, 0.62); if (bib === 2 && R() < 0.4) D(36, 0.5, 0.45); } else D(38, 0, 0.55 + 0.2 * inten); if (bib === 3 && R() < 0.2) D(46, 0.5, 0.3); }
      else if (groove === 'bo') { for (const [at, k] of [[0, 45], [0.75, 48], [1.5, 45], [2.5, 48], [3, 45]]) if (Math.floor(at) === bib) D(k, at % 1, 0.55 + 0.25 * inten); if (bib === 0) D(36, 0, 0.6); if (bib === 2) D(36, 0, 0.5); }
      else if (groove === 'odd') { const G = T.groups; let acc = 0; G.forEach((g, i) => { if (acc === bib) D(i === 0 ? 36 : 38, 0, i === 0 ? 0.7 : 0.55); acc += g; }); D(42, 0, 0.3); D(42, 0.5, 0.18); }
      else {                                                   // jamming: the ride, a light kick, snare comments
        D(kind === 'peak' && R() < 0.4 ? 53 : 51, 0, 0.3 + 0.15 * inten); D(51, 0.5, 0.2 + 0.12 * inten);
        if (bib === 0) D(36, 0, 0.55); else if (R() < 0.2 * inten) D(36, 0.5, 0.4);
        if (inten > 0.6 && bib % 2 === 1) D(38, 0, 0.45 + 0.3 * (inten - 0.6));
        if (R() < 0.3 * inten) D(38, [0.25, 0.75, 0.5][Math.floor(R() * 3)], 0.18);
        if (kind === 'peak' && bib === 0) D(49, 0, 0.7);
      }
      if (fill && R() < 0.35 + 0.4 * inten) [38, 48, 45, 45].forEach((k, i) => D(k, i * 0.25, 0.45 + 0.3 * inten));
    }
    // ── drummer two: against the first (rhythms over the beat, toms, congas) ──
    drumB(groove, kind, bib, barLen, inten, cast, push, T) {
      const d = cast.drumB, pc = cast.perc, R = this.R, step = this.step;
      if (pc) {
        if (groove === 'bo') for (const off of [0, 0.25, 0.5, 0.75]) push(pc, 70, 0.2, off === 0 ? 0.4 : 0.25, 'perc', off);
        else if (groove === 'jam' || groove === 'odd') { if (R() < 0.6 * inten) push(pc, R() < 0.5 ? 63 : 64, 0.3, 0.35 + 0.3 * inten, 'perc', [0, 0.5, 0.75][Math.floor(R() * 3)]); }
        else if (bib % 2 === 1 && R() < 0.3) push(pc, 70, 0.2, 0.22, 'perc', 0.5);
      }
      if (!d) return;
      const D = (k, off, vel) => push(d, k, 0.5, Math.min(1, vel), 'drums2', off);
      if (groove === 'two' || groove === 'rock') { if (R() < 0.35) D(42, 0.25 + 0.5 * Math.floor(R() * 2), 0.14); if (bib === barLen - 1 && R() < 0.25) D(48, 0.5, 0.35); }
      else if (groove === 'bo') { if (bib === 1 || bib === 3) D(38, 0, 0.35); }
      else {                                                   // a figure every three eighth notes across the beat: three against two
        const cyc = kind === 'peak' ? 3 : 3; for (const h of [0, 1]) { const g = step * 2 + h; if (g % cyc === 0) D([45, 48, 45, 41][Math.floor(g / cyc) % 4] === 41 ? 45 : [45, 48][Math.floor(g / cyc) % 2], h * 0.5, 0.3 + 0.35 * inten); }
        if (kind === 'peak' && bib === 0) D(49, 0, 0.6);
      }
    }
    // ── Drums and Space ──
    freeBeat(kind, prog, inten, cast, push, T) {
      const R = this.R, D = this.st, step = this.step, key = T.key !== undefined ? T.key : 4, sc = MODES[T.mode || 'Dorian'];
      if (kind === 'drums') {
        // two drummers: one in four, the other in cycles of three, then five, of eighth notes: the accents meet and part
        const cyc = prog < 0.5 ? 3 : 5; D.cycles = [4, cyc];
        const a = cast.drumA, b = cast.drumB || cast.drumA, tp = cast.timp;
        if (a) { const bib = step % 4; if (bib === 0) push(a, 36, 0.5, 0.6 + 0.3 * inten, 'drums', 0); push(a, [45, 48][step % 2], 0.5, 0.35 + 0.4 * inten, 'drums', 0.5); if (bib === 2) push(a, 38, 0.5, 0.4 + 0.3 * inten, 'drums', 0); if (R() < 0.4 * inten) push(a, 45, 0.5, 0.3 + 0.3 * inten, 'drums', 0.75); }
        if (b) for (const h of [0, 1]) { const g = step * 2 + h; if (g % cyc === 0) push(b, [48, 45, 41][Math.floor(g / cyc) % 3] === 41 ? 45 : [48, 45][Math.floor(g / cyc) % 2], 0.5, 0.45 + 0.4 * inten, 'drums2', h * 0.5); else if (R() < 0.25 * inten) push(b, 42, 0.3, 0.2, 'drums2', h * 0.5); }
        if (cast.perc && R() < 0.5 * inten) push(cast.perc, R() < 0.5 ? 63 : 64, 0.3, 0.3 + 0.4 * inten, 'perc', [0, 0.25, 0.5, 0.75][Math.floor(R() * 4)]);
        if (tp && step % 16 === 0) push(tp, R() < 0.5 ? 41 : 43, 2, 0.5 + 0.3 * inten, 'timpani', 0);
        if (cast.gong && prog > 0.85 && R() < 0.15) push(cast.gong, 57, 6, 0.6, 'gong', 0);
        return;
      }
      D.cycles = null;
      // Space: no beat; feedback swells from the guitar, bass bombs, the beam's drone, a gong, a cluster on the piano
      if (cast.beam && step % 12 === 0) { push(cast.beam, fold(key, [28, 40]), 14, 0.55, 'beam', 0, null, 'swell'); if (R() < 0.5) push(cast.beam, fold(key + 7, [35, 47]), 12, 0.4, 'beam', 0.5, null, 'swell'); }
      if (cast.lead && R() < 0.22) { const m = fold(key + sc[Math.floor(R() * sc.length)] + (R() < 0.3 ? 1 : 0), [62, 86]); push(cast.lead, m, 4 + Math.floor(R() * 5), 0.45 + 0.3 * R(), 'feedback', R(), null, 'swell'); }
      if (cast.bass && R() < 0.07) push(cast.bass, fold(key + (R() < 0.5 ? 0 : 1), [26, 37]), 3, 0.85, 'bomb', 0);
      if (cast.gong && R() < 0.05) push(cast.gong, R() < 0.5 ? 57 : 52, 6, 0.5, 'gong', 0);
      if (cast.keys && R() < 0.05) { const base = fold(key + Math.floor(R() * 12), [40, 70]); for (const iv of [0, 1, 2, 6]) push(cast.keys, base + iv, 2, 0.35, 'cluster', 0.02 * iv); }
      if (cast.rhythm && R() < 0.06) push(cast.rhythm, fold(key + sc[Math.floor(R() * sc.length)], [52, 72]), 3, 0.35, 'harmonics', R(), null, 'swell');
    }
  }

  // ── the picture: an oil-and-water light show, one pool of colour for each instrument, swelling with what it plays ──
  const COL = { lgtr: [255, 120, 40], rgtr: [255, 210, 60], ebass: [200, 40, 120], piano: [120, 200, 255], hammond: [160, 90, 255], steel: [90, 255, 200], kit: [255, 70, 70], kit2: [255, 150, 200], perc: [255, 160, 90], choir: [120, 255, 140], drone: [80, 120, 255], gong: [255, 240, 200], timp: [210, 160, 120] };
  function draw(cx, W, H, s) {
    const v = s.at && s.at.view, now = s.now, sc = W / 1000;
    cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#07030d'; cx.fillRect(0, 0, W, H);
    if (!v) { cx.fillStyle = 'rgba(255,255,255,.6)'; cx.font = `${Math.round(18 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H / 2); return; }
    const en = {}; for (let i = s.timeline.length - 1; i >= 0; i--) { const e = s.timeline[i]; if (e.t < now - 3) break; if (e.t > now) continue; for (const n of e.notes) { const t = e.t + (n[5] || 0) * e.d; if (t > now) continue; en[n[0]] = (en[n[0]] || 0) + n[3] * Math.exp(-(now - t) * 1.6); } }
    cx.globalCompositeOperation = 'lighter';
    Object.keys(COL).forEach((n, i) => {
      const e = Math.min(1.6, en[n] || 0); if (e < 0.02) return;
      const x = W * (0.5 + 0.34 * Math.sin(now * 0.07 * (1 + i * 0.13) + i * 1.7)), y = H * (0.48 + 0.3 * Math.cos(now * 0.09 * (1 + i * 0.11) + i * 2.3)), r = H * (0.12 + 0.22 * e) * (1 + 0.08 * Math.sin(now * 2 + i));
      const [R, G, B] = COL[n], g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${R},${G},${B},${0.42 * Math.min(1, e)})`); g.addColorStop(0.6, `rgba(${R},${G},${B},${0.16 * Math.min(1, e)})`); g.addColorStop(1, `rgba(${R},${G},${B},0)`);
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); cx.fill();
    });
    cx.globalCompositeOperation = 'source-over';
    cx.textAlign = 'left'; cx.fillStyle = 'rgba(255,255,255,.9)'; cx.font = `600 ${Math.round(17 * sc)}px "IBM Plex Serif", Georgia, serif`; cx.fillText(v.title, 24 * sc, 36 * sc);
    cx.font = `${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = 'rgba(255,255,255,.7)';
    cx.fillText([v.section, v.key, v.chord, v.meter !== '4/4' ? v.meter : '', v.cycles ? `drummers in ${v.cycles[0]} against ${v.cycles[1]}` : ''].filter(Boolean).join(' · '), 24 * sc, 56 * sc);
    // the set, with segues
    cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; let x = 24 * sc; const y = H - 22 * sc;
    v.show.forEach((t, i) => { const lab = t.title + (i < v.show.length - 1 ? '  >  ' : ''); cx.fillStyle = i === v.ti ? '#fff' : i < v.ti ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.65)'; cx.font = `${i === v.ti ? '600 ' : ''}${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; if (x < W - 60 * sc) cx.fillText(lab, x, y); x += cx.measureText(lab).width; });
    // energy
    cx.fillStyle = 'rgba(255,255,255,.12)'; cx.fillRect(W - 140 * sc, 26 * sc, 110 * sc, 6 * sc); cx.fillStyle = '#ffb347'; cx.fillRect(W - 140 * sc, 26 * sc, 110 * sc * v.energy, 6 * sc);
    cx.fillStyle = 'rgba(255,255,255,.6)'; cx.textAlign = 'right'; cx.fillText('energy', W - 30 * sc, 48 * sc);
  }

  const INSTS = ['lgtr', 'rgtr', 'ebass', 'piano', 'hammond', 'steel', 'kit', 'kit2', 'perc', 'drone', 'gong', 'timp'];
  window.Proc.engine({
    onStep: (r, t, d, kit) => { if (window.VoiceStudio) window.VoiceStudio.onStep(r, t, d, kit); },
    name: 'algohead', Score: HeadScore, seed: 1977, instruments: INSTS,
    lead: { parts: ['vocal', 'theme'], note: 'the sung melody and the jam themes (the solos stay with the lead guitar)' },
    defaults: { piece: 'show', era: 'classic', tempo: 112, explore: 55, jam: 3, meter: '7', ens: INSTS.filter(n => n !== 'hammond'),
      vol: { lgtr: 1.4, rgtr: 0.7, ebass: 0.42, piano: 1, hammond: 0.6, steel: 0.7, kit: 1, kit2: 1, perc: 0.8, drone: 0.5, gong: 0.5, timp: 0.55 } },
    controls: [
      { type: 'select', key: 'piece', label: 'Play', options: [['show', 'A show (with segues)'], ['song', 'A song'], ['jam', 'A modal jam'], ['shuffle', 'The Bo Diddley beat'], ['odd', 'A jam in 7 or 10'], ['drums', 'Drums > Space']],
        info: 'What the band plays.\n\nA show: a set of pieces running into one another ("segues", written >): a song, a modal jam, Drums, Space, another jam, a closing song. Each new key is chosen to share as many notes as possible with the last, so the band can slide from one to the next.\n\nA song: verses and choruses on country, folk or rock changes, sung in three-part harmony, with guitar fills, a pedal steel and a guitar solo.\n\nA modal jam: a two-chord vamp (Mixolydian, Dorian, Lydian or Aeolian); a theme, then a long improvisation that builds to a peak and drifts away.\n\nThe Bo Diddley beat: the old rhythm on the toms and maracas, one chord, a long jam.\n\nA jam in 7 or 10: a riff in an odd meter (choose below) as the ground for a jam.\n\nDrums > Space: two drummers playing against each other, then free sound without a beat.' },
      { type: 'seg', key: 'era', label: 'Era', options: [['primal', '1968–70'], ['classic', '1972–74'], ['late', '1977–78']],
        info: 'Which band. 1968–70: rawer and faster, the organ in place of the piano (choosing it switches the organ on), the drummers at their busiest. 1972–74: the piano, long jams, the bass at its most melodic. 1977–78: slower tempos, a smoother sound, harmony vocals in the verses too. Changing the era sets a typical tempo, which you can then move.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 60, max: 180, fmt: x => x + ' BPM', info: 'Beats per minute. Space runs at no more than 70, as it has no beat to speak of.' },
      { type: 'range', key: 'explore', label: 'Exploration', min: 0, max: 100, fmt: x => x < 34 ? 'close to home' : x < 67 ? 'wandering' : 'far out', info: 'How far the jams go out: more chromatic notes and wider leaps from the lead guitar and the bass, more piano fills, a steeper climb to the peak. Applies from the next tune.' },
      { type: 'range', key: 'jam', label: 'Jam length', min: 1, max: 8, fmt: x => x + (x > 1 ? ' units' : ' unit'), info: 'How long the jams, the song solos and Drums last (a unit is about sixteen beats of jamming). Applies from the next tune.' },
      { type: 'seg', key: 'meter', label: 'Odd meter', options: [['7', '7/4'], ['10', '10/4']], when: s => s.piece === 'odd', info: 'The meter of the riff: seven beats grouped 2 + 2 + 3, or ten grouped 3 + 3 + 2 + 2. The drums accent the groups.' },
    ],
    linked: { era: (v, s) => ({ tempo: v === 'primal' ? 126 : v === 'classic' ? 112 : 98, ens: v === 'primal' ? [...new Set((s.ens || []).concat('hammond'))] : (s.ens || []).filter(n => n !== 'hammond') }) },
    onControl(key, value, kit, settings) { if (!kit) return; kit.driveOn = Object.assign(kit.driveOn || {}, { lgtr: true }); },
    describe: s => ({ show: 'A set: song > jam > Drums > Space > jam > song, each piece running into the next.', song: 'A song: verses, choruses in three-part harmony, a guitar solo.', jam: 'A modal jam on a two-chord vamp: theme, build, peak, drift, transition.', shuffle: 'The Bo Diddley beat: toms and maracas, one chord, a long jam.', odd: `A riff in ${s.meter}/4 and a jam over it.`, drums: 'Two drummers against each other, then Space: free sound with no beat.' })[s.piece],
    draw,
  });
  window.HeadScore = HeadScore;
})();
