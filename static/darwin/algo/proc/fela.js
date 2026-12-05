/* AlgoFela: Afrobeat built the way Fela Anikulapo Kuti and his bands built it (Koola Lobitos, Africa 70, Egypt 80),
   on recorded instruments. What is taken is the method, never a melody, riff, lyric or recording:
   · A groove assembled part by part over a long instrumental opening: drums first (Tony Allen's way: hi-hat in
     sixteenths with open accents, a sparse, shifting kick, ghosted snare), then the bass ostinato, the "tenor guitar"
     (two or three muted single notes repeated), the rhythm guitar's chord chops, shekere, clips (sticks) and congas,
     then the keyboard. Every part repeats its own short cycle; they interlock rather than double each other.
   · One or two chords for the whole piece (a Dorian minor vamp such as i7–IV7), so the tension comes from rhythm,
     layering and dynamics, not from chord changes.
   · A horn section (trumpet, tenor sax, trombone, bass clarinet for the baritone) playing a riff theme in unison and
     octaves, punching stabs under solos, and answering a lead "call" (call and response, the vocal form of the songs,
     here carried by the horns: there are no synthetic voices; record your own in the voice recorder).
   · Long solos (saxophone, electric piano), built from short repeated motifs; a break where everything but the drums,
     percussion and bass drops out; the theme back; a hit to end. */
(function () {
  'use strict';
  const I = () => window.Proc.INSTRUMENTS, rng = window.Proc.rng;
  const NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const fold = (m, r) => { while (m < r[0]) m += 12; while (m > r[1]) m -= 12; return m; };
  const fit = (m, inst) => fold(m, I()[inst].range);
  const pick = (ens, list) => list.find(x => ens.includes(x)) || null;
  const DOR = [0, 2, 3, 5, 7, 9, 10], MIXO = [0, 2, 4, 5, 7, 9, 10];
  const ROMAN = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
  const QUAL = { m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], 7: [0, 4, 7, 10], 9: [0, 4, 7, 10, 14], '': [0, 4, 7], m: [0, 3, 7] };
  // a chord of the vamp: "i7", "IV7", "bVII", "iv7", "i9" (lower case = minor)
  function chord(key, d) {
    const m = d.match(/^([b#]?)(iii|ii|iv|vii|vi|v|i|III|II|IV|VII|VI|V|I)(7|9)?$/); if (!m) throw new Error('degree ' + d);
    const lower = m[2] === m[2].toLowerCase(), root = ((key + ROMAN[m[2].toUpperCase()] + (m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0)) % 12 + 12) % 12;
    const q = (lower ? 'm' : '') + (m[3] || ''), tones = QUAL[q] || QUAL[''];
    // the scale under it: Dorian over minor chords, Mixolydian over dominant ones (the key's own notes in a Dorian vamp)
    const scale = (lower ? DOR : MIXO).slice();
    return { root, bass: root, tones, scale, sym: NAME[root] + (lower ? 'm' : '') + (m[3] || ''), deg: d, minor: lower };
  }
  const ERAS = {
    koola: { name: 'Koola Lobitos, 1965–69', tempo: [126, 140], solo: 8, theme: 1, call: 2, horns: 0.7, ghost: 0.25, keys: ['rhodes'] },
    africa70: { name: 'Africa 70, 1970–78', tempo: [106, 118], solo: 16, theme: 2, call: 4, horns: 0.85, ghost: 0.5, keys: ['rhodes'] },
    egypt80: { name: 'Egypt 80, 1979–92', tempo: [94, 104], solo: 32, theme: 2, call: 6, horns: 1, ghost: 0.6, keys: ['rhodes'] },
  };
  const VAMPS = [['i7', 'i7', 'IV7', 'IV7'], ['i7'], ['i7', 'i7', 'iv7', 'iv7'], ['i7', 'i7', 'bVII', 'bVII'], ['i9', 'i9', 'IV9', 'IV9'], ['i7', 'IV7']];
  const W1 = ['Lagos', 'Market', 'Harmattan', 'Palm', 'Highway', 'Danfo', 'Lagoon', 'Ikeja', 'Yaba', 'Midnight', 'Sunday', 'Ojuelegba'];
  const W2 = ['Groove', 'Road', 'Blues', 'Talk', 'Movement', 'Fire', 'Story', 'Dance', 'Time', 'Shuffle', 'Wahala', 'Matter'];
  const SECTIONS = { intro: 'Groove builds', theme: 'Horn theme', solo: 'Solo', break: 'Break', call: 'Call & response', keys: 'Keyboard solo', out: 'Ending' };

  class FelaScore {
    constructor(seed) { this.seed = seed; this.R = rng(seed ^ 0xfe1a); this.step = 0; this.ctl = { era: 'africa70', tempo: 0, pocket: 60, horns: 70, length: 'full', ens: [] }; this.P = null; }
    sig() { return [this.ctl.era, this.ctl.length].join('|'); }
    tempo() { return this.ctl.tempo || (this.P ? this.P.tune.tempo : 110); }
    stepSec() { return 60 / Math.max(50, this.tempo()); }
    cast() {
      const e = this.ctl.ens || [];
      return { drums: pick(e, ['kit']), bass: pick(e, ['ebass', 'upright']), tgtr: pick(e, ['guitar', 'lgtr', 'rgtr']), rgtr: pick(e, ['rgtr', 'guitar', 'lgtr']),
        perc: pick(e, ['afro', 'perc']), keys: pick(e, ['rhodes', 'piano', 'vibes']), tpt: pick(e, ['trumpet', 'soprano']), ten: pick(e, ['tenor', 'soprano', 'trumpet']),
        tbn: pick(e, ['trombone', 'bassclar']), bari: pick(e, ['bassclar', 'trombone']), solo: pick(e, ['tenor', 'soprano', 'trumpet', 'rhodes', 'guitar']) };
    }
    build() {
      const R = this.R, era = ERAS[this.ctl.era], r = a => a[Math.floor(R() * a.length)], short = this.ctl.length === 'short';
      const key = r([2, 5, 9, 7, 0, 4]), vamp = r(VAMPS).map(d => chord(key, d));
      // the parts' own cycles, on a sixteenth grid
      const grid = (n, p) => { const g = []; for (let i = 0; i < n; i++) g.push(R() < p); return g; };
      const hat = [...Array(16)].map((_, i) => i % 2 === 0 || R() < 0.75), hatOpen = [...Array(16)].map((_, i) => (i === 6 || i === 14) ? R() < 0.8 : i % 4 === 3 && R() < 0.15);
      const kick = [0, ...[3, 6, 7, 10, 11, 13].filter(() => R() < 0.4)], snare = [4, 12].map(x => R() < 0.25 ? x + 1 : x), ghost = grid(16, 0.3);
      const bassR = []; let b = 0; while (b < 32) { bassR.push([b, r([0, 0, 0, 7, 10, 12, 5, 3, 7])]); b += r([2, 2, 3, 3, 4, 1, 6]); }
      const tg = [r([0, 7]), r([3, 5, 10]), r([7, 10])].map(x => x + 12), tgR = [...Array(16)].map((_, i) => R() < (i % 2 === 0 ? 0.8 : 0.45) ? tg[Math.floor(R() * 2) + (i % 4 === 3 ? 1 : 0)] : null);
      const chop = [...Array(16)].map((_, i) => i % 4 === 2 ? R() < 0.85 : i % 2 === 1 ? R() < 0.3 : false);
      const clave = r([[0, 3, 6, 10, 12], [0, 2, 4, 6, 8, 10, 12, 14], [2, 6, 10, 14], [0, 3, 7, 10, 14]]);
      const conga = [...Array(16)].map((_, i) => i === 6 || i === 7 ? 63 : i === 14 || i === 15 ? 64 : i % 4 === 2 && R() < 0.5 ? 62 : i % 2 === 1 && R() < 0.25 ? 65 : 0);
      const keysR = [...Array(16)].map((_, i) => i % 4 === 2 ? R() < 0.7 : i % 4 === 3 && R() < 0.3);
      // the horn theme: a two-bar riff, punchy, from the Dorian scale, answered by a second two bars
      const riff = () => { const out = []; let at = 0, m = 0; while (at < 32) { const len = r([1, 1, 2, 2, 3, 4]); if (R() < 0.72) { m = Math.max(-5, Math.min(12, m + r([-3, -2, 0, 2, 3, 5, -5]))); out.push([at, len, m]); } at += len + r([0, 0, 1, 2]); } return out; };
      const theme = [riff(), riff()], call = riff().filter(n => n[0] < 14), answer = riff().filter(n => n[0] < 14).map(n => [n[0] + 16, n[1], n[2]]);
      const tempo = era.tempo[0] + Math.floor(R() * (era.tempo[1] - era.tempo[0]));
      const k = short ? 0.5 : 1, solo = Math.max(8, Math.round(era.solo * k / 4) * 4);
      const segs = [['intro', 12], ...Array(era.theme).fill(['theme', 8]), ['solo', solo], ['break', short ? 4 : 8], ['call', Math.max(8, era.call * 4 * k)], ['keys', Math.max(8, solo / 2)], ['theme', 8], ['out', 2]];
      this.P = { sig: this.sig(), tune: { title: `${r(W1)} ${r(W2)}`, key, vamp, tempo, hat, hatOpen, kick, snare, ghost, bassR, tgR, chop, clave, conga, keysR, theme, call, answer, segs }, si: 0, segT: 0, perf: this.P ? this.P.perf : 0, motif: null };
    }
    // a solo: short motifs repeated and moved, the way Fela's saxophone builds (riffs more than long lines), denser as it goes
    solo(T, ch, bar, bib, prog, inst, X, push) {
      const R = this.R, P = this.P, lo = inst === 'rhodes' || inst === 'piano' ? 60 : 55, hi = lo + 19;
      if (bib === 0 && (bar % 2 === 0 || !P.motif)) {
        if (!P.motif || R() < 0.4) { const n = 3 + Math.floor(R() * 4), mot = []; let at = R() < 0.5 ? 0 : 1, d = 0; for (let i = 0; i < n && at < 14; i++) { mot.push([at, d]); at += [1, 1, 2, 2, 3][Math.floor(R() * 5)]; d += [-2, -1, 1, 2, 3, -3, 0][Math.floor(R() * 7)]; } P.motif = mot; P.mbase = lo + 5 + Math.floor(R() * 8); }
        else P.mbase += [-2, 2, 3, 5][Math.floor(R() * 4)];
        if (P.mbase > hi - 5) P.mbase -= 7;
      }
      const sc = ch.scale.map(x => (ch.root + x) % 12), snap = m => { for (let d = 0; d < 6; d++) for (const s of [0, -1, 1]) if (sc.includes((((m + s * d) % 12) + 12) % 12)) return m + s * d; return m; };
      for (const [at, d] of P.motif) {
        const bt = Math.floor(at / 4) + (bar % 2) * 4; if (bt !== bib + (bar % 2) * 4) continue;
        if (R() > 0.55 + 0.4 * prog) continue;
        const m = snap(P.mbase + d * 2 - (d > 2 ? 1 : 0)), len = 0.25 * (R() < 0.6 ? 1 : 2);
        push(inst, fold(m, [lo, hi]), len, 0.62 + 0.25 * prog + 0.1 * R(), 'solo', (at % 4) / 4, null, R() < 0.12 ? 'gl-1' : undefined);
      }
    }
    advance() {
      const c = this.ctl, R = this.R, era = ERAS[c.era], pocket = c.pocket / 100, hornAmt = (c.horns / 100) * era.horns;
      if (!this.P || this.P.sig !== this.sig()) this.build();
      let P = this.P; if (P.si >= P.tune.segs.length) { const perf = P.perf + 1; this.build(); P = this.P; P.perf = perf; }
      const T = P.tune, [kind, bars] = T.segs[P.si], segLen = bars * 4, bar = Math.floor(P.segT / 4), bib = P.segT % 4, prog = P.segT / segLen;
      const vi = bar % T.vamp.length, ch = T.vamp[vi], X = this.cast(), notes = [];
      const push = (inst, m, len, vel, part, off, pan, shape) => { if (inst && isFinite(m)) notes.push([inst, I()[inst].drum ? m : fit(m, inst), len, Math.max(0.05, Math.min(1, vel)), part, off || 0, pan === undefined ? null : pan, shape]); };
      const on = name => { if (kind !== 'intro') return kind === 'break' ? ['drums', 'perc', 'bass'].includes(name) && !(name === 'bass' && bar < 2) : kind === 'out' ? bar === 0 && bib === 0 : true;
        const order = ['drums', 'bass', 'tgtr', 'rgtr', 'perc', 'keys']; return bar >= order.indexOf(name) * 2; };
      const sixteenths = (fn) => { for (let s = 0; s < 4; s++) fn(bib * 4 + s, s / 4); };
      const ending = kind === 'out';
      if (ending && bar === 0 && bib === 0) {                // the hit
        for (const [inst, m] of [[X.bass, ch.root + 24], [X.tpt, ch.root + 64], [X.ten, ch.root + 55], [X.tbn, ch.root + 48], [X.bari, ch.root + 36], [X.keys, ch.root + 60]]) push(inst, m, 2, 0.9, 'hit', 0);
        if (X.drums) { push(X.drums, 36, 1, 1, 'drums'); push(X.drums, 49, 2, 1, 'drums'); }
      } else if (!ending) {
        // drums: Tony Allen's kit
        if (X.drums && on('drums')) sixteenths((s, o) => {
          if (T.hat[s]) push(X.drums, T.hatOpen[s] ? 46 : 42, 0.2, (s % 4 === 0 ? 0.7 : s % 2 ? 0.42 : 0.55) + 0.1 * R(), 'drums', o);
          if (T.kick.includes(s) || (s === 8 && R() < 0.3)) push(X.drums, 36, 0.3, 0.88 + 0.12 * R(), 'drums', o);
          if (T.snare.includes(s)) push(X.drums, kind === 'intro' && bar < 4 ? 37 : 38, 0.3, 0.85, 'drums', o);
          else if (T.ghost[s] && R() < 0.4 + 0.5 * pocket * era.ghost) push(X.drums, 38, 0.15, 0.12 + 0.1 * R(), 'drums', o);
          if (P.segT === 0 && s === 0 && kind !== 'intro') push(X.drums, 49, 1, 0.65, 'drums', 0);
        });
        // bass: a two-bar ostinato moved with the chord
        if (X.bass && on('bass')) for (const [at, iv] of T.bassR) if (Math.floor(at / 4) === (bar % 2) * 4 + bib) push(X.bass, fold(ch.root + iv, [28, 47]), 0.22 + 0.2 * R(), 0.72 + 0.1 * (at % 4 === 0), 'bass', (at % 4) / 4);
        // tenor guitar: two or three muted notes, round and round
        if (X.tgtr && on('tgtr')) sixteenths((s, o) => { const iv = T.tgR[s]; if (iv !== null) push(X.tgtr, fold(ch.root + iv + (ch.minor ? 0 : (iv % 12 === 3 ? 1 : 0)), [62, 79]), 0.12, 0.42 + 0.12 * (s % 4 === 0), 'tenor guitar', o); });
        // rhythm guitar: chord chops
        if (X.rgtr && on('rgtr')) sixteenths((s, o) => { if (T.chop[s]) [ch.tones[1], ch.tones[3] || 10, ch.tones[0] + 12].forEach((x, i) => push(X.rgtr, fold(ch.root + x, [55, 72]) + (i === 2 ? 0 : 0), 0.1, 0.45, 'rhythm guitar', o + 0.005 * i)); });
        // percussion: shekere sixteenths, the clips, congas
        if (X.perc && on('perc')) sixteenths((s, o) => {
          if (X.perc === 'afro') { push(X.perc, s % 2 === 1 ? 70 : 69, 0.15, s % 4 === 3 ? 0.75 : 0.45, 'shekere', o);
            if (T.clave.includes(s + (bar % 2) * 16) || T.clave.includes(s)) push(X.perc, 75, 0.1, 0.7, 'clips', o);
            if (T.conga[s] && R() < 0.5 + 0.5 * pocket) push(X.perc, T.conga[s], 0.2, 0.5 + 0.2 * R(), 'congas', o); }
          else if (s % 2 === 1) push(X.perc, 70, 0.15, 0.3, 'shekere', o);
        });
        // keyboard: syncopated comping (quartal: third, seventh, ninth)
        if (X.keys && on('keys') && kind !== 'keys') sixteenths((s, o) => { if (T.keysR[s] && R() < 0.85) [3, 10, 14].map(x => ch.root + (ch.minor ? x : x === 3 ? 4 : x)).forEach((m, i) => push(X.keys, fold(m, [58, 76]), 0.18, 0.36, 'keys', o + 0.004 * i)); });
        // horns: the theme in unison and octaves, stabs under the solo, call and response
        const horns = (list, vel, part) => { for (const [at, len, iv] of list) { if (Math.floor(at / 4) !== (bar % 2) * 4 + bib) continue; const m = ch.root + 62 + (ch.scale.map(x => x).includes(((iv % 12) + 12) % 12) ? iv : iv - 1);
          push(X.tpt, m + 12, len * 0.24, vel, part, (at % 4) / 4); push(X.ten, m, len * 0.24, vel * 0.95, part, (at % 4) / 4);
          if (hornAmt > 0.35) push(X.tbn, m - 5, len * 0.24, vel * 0.85, part, (at % 4) / 4); if (hornAmt > 0.5) push(X.bari, m - 12, len * 0.24, vel * 0.8, part, (at % 4) / 4); } };
        if (kind === 'theme') horns(T.theme[bar % 4 < 2 ? 0 : 1].map(n => [n[0] % 32, n[1], n[2]]).filter(n => Math.floor(n[0] / 16) === Math.floor((bar % 2) / 1) * 0 || true), 0.7 + 0.2 * hornAmt, 'horns');
        if ((kind === 'solo' || kind === 'keys') && prog > 0.45 && bar % 4 === 3 && bib === 2 && R() < hornAmt) for (const [inst, d] of [[X.tpt, 67], [X.ten, 58], [X.tbn, 51]]) push(inst, ch.root + d + ch.tones[1], 0.4, 0.62, 'stabs', 0.5);
        if (kind === 'call') { const half = bar % 4 < 2; if (half) { for (const [at, len, iv] of T.call) if (Math.floor(at / 4) === (bar % 2) * 4 + bib) push(X.tpt, ch.root + 74 + iv, len * 0.24, 0.8, 'call', (at % 4) / 4); } else horns(T.answer.map(n => [n[0] - 16, n[1], n[2]]), 0.75, 'response'); }
        if (kind === 'solo' && X.solo) this.solo(T, ch, bar, bib, prog, X.solo, X, push);
        if (kind === 'keys' && X.keys) this.solo(T, ch, bar, bib, prog, X.keys, X, push);
      }
      P.segT++; if (P.segT >= segLen) { P.si++; P.segT = 0; }
      const view = { title: T.title, era: c.era, eraName: era.name, section: kind, sectionName: SECTIONS[kind], bar: vi, segBar: bar, beat: bib, beatInBar: bib, meter: 4, chord: ch.sym, deg: ch.deg, keyPc: T.key, minor: true, key: NAME[T.key] + ' Dorian',
        bars: T.vamp.map(x => [[x, 4]]), beatsL: T.vamp.flatMap(x => [x, x, x, x]), barStart: T.vamp.map((_, i) => i * 4), idx: vi * 4 + bib, barIdx: vi, vamp: T.vamp.map(x => x.sym), segs: T.segs.map(s => s[0]), si: P.si >= T.segs.length ? T.segs.length - 1 : P.si, perf: P.perf + 1 };
      this.step++;
      return { step: this.step - 1, notes, view };
    }
  }

  // ── the picture: a club stage at night, each section under its own light, brighter as it plays; a band of woven pattern ──
  const SEC = [['drums', ['kit'], 0.5, 0.42], ['bass', ['ebass', 'upright'], 0.27, 0.5], ['guitars', ['guitar', 'rgtr', 'lgtr'], 0.15, 0.62], ['percussion', ['afro', 'perc'], 0.36, 0.7],
    ['keys', ['rhodes', 'piano', 'vibes'], 0.73, 0.5], ['horns', ['trumpet', 'tenor', 'soprano', 'trombone', 'bassclar'], 0.75, 0.72]];
  function draw(cx, W, H, s) {
    const v = s.at && s.at.view, now = s.now, sc = W / 1000;
    const bg = cx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#120a06'); bg.addColorStop(1, '#2a160b'); cx.fillStyle = bg; cx.fillRect(0, 0, W, H);
    const en = SEC.map(() => 0);
    if (v) for (let i = s.timeline.length - 1; i >= 0; i--) { const e = s.timeline[i]; if (e.t < now - 1.5) break; if (e.t > now) continue; for (const n of e.notes) { const t = e.t + (n[5] || 0) * e.d; if (t > now) continue; const k = Math.exp(-(now - t) * 4); const si = SEC.findIndex(([, l]) => l.includes(n[0])); if (si >= 0) en[si] += n[3] * k; } }
    // woven band across the top: zigzags and diamonds
    const cols = ['#e2b13c', '#c0392b', '#2e8b57', '#f2e6c9'];
    for (let x = 0, i = 0; x < W; x += 28 * sc, i++) { cx.fillStyle = cols[i % 4]; cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x + 14 * sc, 22 * sc); cx.lineTo(x + 28 * sc, 0); cx.fill(); cx.fillStyle = cols[(i + 2) % 4]; cx.beginPath(); cx.moveTo(x + 14 * sc, 22 * sc); cx.lineTo(x + 21 * sc, 30 * sc); cx.lineTo(x + 14 * sc, 38 * sc); cx.lineTo(x + 7 * sc, 30 * sc); cx.fill(); }
    // the stage
    cx.fillStyle = '#3b2414'; cx.beginPath(); cx.ellipse(W / 2, H * 0.9, W * 0.48, H * 0.2, 0, Math.PI, 0); cx.fill();
    SEC.forEach(([name], i) => {
      const [, , px, py] = SEC[i], x = W * px, y = H * py, lv = Math.min(1, en[i] / (name === 'drums' || name === 'percussion' ? 3.5 : 2));
      const g = cx.createRadialGradient(x, y - 70 * sc, 0, x, y, 150 * sc); g.addColorStop(0, `rgba(255,210,140,${0.05 + 0.45 * lv})`); g.addColorStop(1, 'rgba(255,210,140,0)');
      cx.fillStyle = g; cx.beginPath(); cx.moveTo(x - 10 * sc, 40 * sc); cx.lineTo(x - 110 * sc, y + 40 * sc); cx.lineTo(x + 110 * sc, y + 40 * sc); cx.lineTo(x + 10 * sc, 40 * sc); cx.fill();
      const n = name === 'horns' ? 4 : name === 'guitars' ? 2 : name === 'percussion' ? 2 : 1;
      for (let k = 0; k < n; k++) { const fx = x + (k - (n - 1) / 2) * 34 * sc, bob = Math.sin(now * 6 + i + k) * 3 * sc * lv; cx.fillStyle = `rgba(20,10,4,${0.75 + 0.25 * lv})`; cx.beginPath(); cx.arc(fx, y - 34 * sc + bob, 10 * sc, 0, Math.PI * 2); cx.fill(); cx.beginPath(); cx.ellipse(fx, y + bob, 13 * sc, 24 * sc, 0, 0, Math.PI * 2); cx.fill(); }
      cx.fillStyle = `rgba(242,230,201,${0.4 + 0.5 * lv})`; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText(name, x, y + 42 * sc);
    });
    cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
    if (v) {
      cx.fillStyle = '#f2e6c9'; cx.font = `600 ${Math.round(24 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(v.title, 24 * sc, 72 * sc);
      cx.font = `${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = 'rgba(242,230,201,.75)'; cx.fillText(`${v.eraName} · ${v.key} · vamp ${v.vamp.join(' – ')}`, 24 * sc, 94 * sc);
      // the form, as a strip: where we are
      const n = v.segs.length, w = (W - 48 * sc) / n;
      v.segs.forEach((k, i) => { cx.fillStyle = i === v.si ? '#e2b13c' : 'rgba(242,230,201,.18)'; cx.fillRect(24 * sc + i * w, H - 30 * sc, w - 4 * sc, 8 * sc); });
      cx.fillStyle = '#f2e6c9'; cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${v.sectionName} · ${v.chord}`, 24 * sc, H - 38 * sc);
    } else { cx.fillStyle = 'rgba(242,230,201,.7)'; cx.font = `${Math.round(18 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H * 0.3); }
  }

  const INSTS = ['kit', 'ebass', 'guitar', 'rgtr', 'afro', 'rhodes', 'trumpet', 'tenor', 'trombone', 'bassclar', 'soprano', 'upright', 'piano', 'perc'];
  window.Proc.engine({
    name: 'algofela', Score: FelaScore, seed: 1970, instruments: INSTS,
    lead: { parts: ['solo', 'call', 'horns'], note: 'the solo, the lead call and the horn theme (no synthetic voices: the horns carry the call; record your own voice below)' },
    defaults: { era: 'africa70', tempo: 0, pocket: 60, horns: 70, length: 'full', ens: ['kit', 'ebass', 'guitar', 'rgtr', 'afro', 'rhodes', 'trumpet', 'tenor', 'trombone', 'bassclar'],
      vol: { kit: 1.5, ebass: 0.25, guitar: 1.4, rgtr: 0.45, afro: 1.5, rhodes: 0.35, trumpet: 0.55, tenor: 1.4, trombone: 1.1, bassclar: 0.7, soprano: 0.8, upright: 0.3, piano: 0.5, perc: 1.2 } },
    controls: [
      { type: 'seg', key: 'era', label: 'Band', options: [['koola', 'Koola Lobitos'], ['africa70', 'Africa 70'], ['egypt80', 'Egypt 80']],
        info: 'Koola Lobitos (1965–69): highlife and jazz, faster and shorter, a lighter horn section. Africa 70 (1970–78), with Tony Allen on drums: the classic Afrobeat groove, long build-ups, the full horn section. Egypt 80 (1979–92): slower, darker and longer, bigger horns, extended solos.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 150, fmt: x => x ? x + ' BPM' : 'as the band plays it', info: 'Beats per minute; at 0 each band keeps its own tempo.' },
      { type: 'range', key: 'pocket', label: 'Pocket', min: 0, max: 100, fmt: x => x < 30 ? 'straight' : x < 70 ? 'deep' : 'deepest', info: 'How much detail the rhythm section plays inside the groove: the drummer\'s ghosted snare notes and the congas\' extra strokes.' },
      { type: 'range', key: 'horns', label: 'Horns', min: 0, max: 100, fmt: x => x + '%', info: 'How full and how often the horn section plays: below half, trumpet and tenor only; above, trombone and baritone (bass clarinet) join, and the stabs under the solos come more often.' },
      { type: 'seg', key: 'length', label: 'Length', options: [['full', 'Full'], ['short', 'Short']], info: 'Full: the long form, solos running 16 or 32 bars. Short: solos and call and response halved.' },
    ],
    onStep: (r, t, d, kit) => { if (window.VoiceStudio) window.VoiceStudio.onStep(r, t, d, kit); },
    describe: s => `${ERAS[s.era].name}: a groove built part by part, a horn theme, solos, a break and call and response.`,
    draw,
  });
  window.FelaScore = FelaScore;
  window.FelaLab = { ERAS, SECTIONS, SEC };
})();
