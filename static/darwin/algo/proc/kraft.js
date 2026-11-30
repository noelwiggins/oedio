/* AlgoKraft: three ways Kraftwerk built a track in the 1970s, as a deterministic score. The ways of building are theirs;
   every bass line, riff, chord sequence and melody here is written from rules by the seed, not taken from their records.
   · Autobahn (1974): a long drive. A Minimoog bass bouncing between root and octave, a plain motor beat, slow major chords
     a couple of bars each, a simple tune repeated like a hook, flute verses, cars passing and a horn; the key lifts
     each time round.
   · Trans-Europe Express (1977): a journey by rail. A clattering metal rhythm on the rail joints, a riff that walks down
     the minor scale, block chords that slide in parallel, long-held synth tones, and at each station a whistle and a new
     key, with the station's name.
   · Neon Lights (1978): a slow glow. Sixteenth-note sequencer arpeggios through a gentle major progression, a soft bass,
     a string machine, a sung line of long notes on the vox machine and the lead synth, and neon flickers of glockenspiel. */
(function () {
  'use strict';
  const { rng } = window.Proc;
  const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
  const fold = (m, inst) => { const r = window.Proc.INSTRUMENTS[inst].range; while (m < r[0]) m += 12; while (m > r[1]) m -= 12; return m; };
  // who plays each part: the first chosen instrument in the part's list (drums and road noise have no stand-ins)
  const ROLE = {
    bass: ['moog', 'seq', 'piano', 'strings'], lead: ['lead', 'flute', 'vox', 'glock', 'piano', 'seq'], pad: ['strings', 'vox', 'piano', 'lead'],
    seq: ['seq', 'piano', 'glock', 'vibes', 'lead', 'moog'], voice: ['vox', 'strings', 'flute', 'lead', 'piano'], flute: ['flute', 'lead', 'vox', 'glock', 'piano'],
    bell: ['glock', 'vibes', 'seq', 'piano'], drums: ['edrums'], road: ['road'],
  };
  const STATIONS = ['Paris', 'Vienna', 'Düsseldorf', 'Salzburg', 'Cologne', 'Brussels', 'Basel', 'Munich', 'Zürich', 'Milan', 'Amsterdam', 'Hamburg', 'Strasbourg', 'Innsbruck'];
  // chord progressions by scale degree (0 = I); each chord holds two bars
  const PROG_DRIVE = [[0, 3], [0, 3, 0, 4], [0, 5, 3, 4], [0, 3, 5, 4], [0, 4, 3, 3], [0, 0, 3, 4]];
  const PROG_GLOW = [[0, 2, 3, 3], [0, 4, 5, 3], [0, 5, 3, 4], [0, 2, 5, 3], [3, 4, 0, 0], [0, 3, 1, 4]];
  // Trans-Europe: one chord shape slid in parallel by these semitone offsets
  const SLIDES = [[0, -2], [0, -2, -4, -2], [0, 1, 0, -2], [0, 3, 0, -2], [0, -1, -3, -1], [0, 5, 3, 0]];
  // rail-joint rhythms (sixteenths in a bar) for the metal
  const RAILS = [[0, 3, 6, 8, 11, 14], [0, 2, 6, 8, 10, 14], [0, 3, 4, 8, 11, 12], [0, 3, 6, 10, 12, 14]];
  // Autobahn bass shapes: [sixteenth, interval above the root, length]
  const BASSES = [
    [[0, 0, 2], [2, 12, 2], [4, 0, 2], [6, 12, 2], [8, 0, 2], [10, 12, 2], [12, 0, 2], [14, 12, 2]],
    [[0, 0, 3], [3, 0, 3], [6, 12, 2], [8, 7, 2], [10, 12, 2], [12, 0, 2], [14, 7, 2]],
    [[0, 0, 2], [2, 0, 2], [4, 7, 2], [6, 0, 2], [8, 12, 2], [10, 0, 2], [12, 7, 2], [14, 10, 2]],
    [[0, 0, 4], [4, 12, 2], [6, 0, 2], [8, 0, 4], [12, 12, 2], [14, 7, 2]],
  ];
  const PLANS = {
    autobahn: [['start', 4], ['drive', 8], ['theme', 16], ['road', 8], ['flute', 16], ['theme', 16], ['coast', 8]],
    tee: [['departure', 4], ['rails', 8], ['riff', 8], ['blocks', 16], ['theme', 16], ['riff', 8], ['station', 4]],
    neon: [['glow', 8], ['song', 16], ['lights', 16], ['song', 16], ['night', 16]],
  };

  class KraftScore {
    constructor(seed) {
      this.seed = seed; this.R = rng(seed ^ 0x7e1f); this.step = 0;
      this.ctl = { piece: 'autobahn', tempo: 120, energy: 70, echo: true, journey: true, ens: [] };
      this.st = {};
    }
    stepSec() { return 15 / this.ctl.tempo; }              // a sixteenth note
    pick(role) { const ens = this.ctl.ens || []; return ROLE[role].find(x => ens.includes(x)) || null; }
    advance() {
      const P = this.ctl.piece, notes = [];
      if (this.st.piece !== P) this.begin(P);              // a new track starts from its beginning
      const S = this.st, bar = Math.floor(S.t / 16), pos = S.t % 16;
      if (pos === 0 && bar >= S.secEnd) this.nextSection();
      const view = this[P](notes, Math.floor(S.t / 16) - S.secStart, pos);
      // energy thins the arrangement: quiet parts drop out first
      const e = this.ctl.energy / 100;
      const kept = notes.filter(n => n[8] === undefined || n[8] <= e + 1e-9).map(n => n.slice(0, 8));
      S.t++; this.step++;
      return { step: this.step - 1, notes: kept, view: Object.assign(view, { piece: P, section: S.sec, bar: Math.floor((S.t - 1) / 16), pos, key: NAMES[S.key % 12] + (P === 'tee' ? ' minor' : ' major') }) };
    }
    begin(P) {
      const R = this.R;
      this.st = { piece: P, t: 0, si: -1, secStart: 0, secEnd: 0, sec: '', lap: 0 };
      const S = this.st;
      if (P === 'autobahn') { S.key = [53, 55, 51, 56, 50][Math.floor(R() * 5)]; S.prog = PROG_DRIVE[Math.floor(R() * PROG_DRIVE.length)]; S.bassShape = BASSES[Math.floor(R() * BASSES.length)]; }
      else if (P === 'tee') { S.key = [52, 45, 50, 48, 47][Math.floor(R() * 5)]; S.slide = SLIDES[Math.floor(R() * SLIDES.length)]; S.rail = RAILS[Math.floor(R() * RAILS.length)]; S.riff = this.riff(); S.city = Math.floor(R() * STATIONS.length); S.stations = [STATIONS[S.city]]; }
      else { S.key = [51, 53, 50, 52, 55][Math.floor(R() * 5)]; S.prog = PROG_GLOW[Math.floor(R() * PROG_GLOW.length)]; S.arp = Math.floor(R() * 4); }
      S.theme = this.theme(P);
      this.nextSection();
    }
    nextSection() {
      const S = this.st, plan = PLANS[S.piece], R = this.R;
      S.si++;
      if (S.si >= plan.length) {                            // round again: a new key if the journey continues
        S.si = 1; S.lap++;
        if (this.ctl.journey) {
          if (S.piece === 'autobahn') S.key = 50 + ((S.key - 50 + 5) % 12);
          else if (S.piece === 'neon') S.key = 50 + ((S.key - 50 + [2, 5, 7][Math.floor(R() * 3)]) % 12);
          if (S.lap % 2 === 0) S.theme = this.theme(S.piece);
          if (S.piece !== 'tee') S.prog = (S.piece === 'autobahn' ? PROG_DRIVE : PROG_GLOW)[Math.floor(R() * 6)];
        }
      }
      const [name, len] = plan[S.si];
      S.sec = name; S.secStart = Math.floor(S.t / 16); S.secEnd = S.secStart + len;
      if (S.piece === 'tee' && name === 'station' && this.ctl.journey) {   // the next city: a new key, a new riff
        S.city = (S.city + 1 + Math.floor(R() * 3)) % STATIONS.length; S.stations.push(STATIONS[S.city]); if (S.stations.length > 6) S.stations.shift();
        S.pendingKey = 45 + ((S.key - 45 + [2, -3, 5, -2, 3][Math.floor(R() * 5)] + 12) % 12);
      }
      if (S.piece === 'tee' && name === 'rails' && S.pendingKey !== undefined) { S.key = S.pendingKey; delete S.pendingKey; S.riff = this.riff(); S.slide = SLIDES[Math.floor(R() * SLIDES.length)]; }
    }
    // a tune in two four-bar halves, the second answering the first: [bar, sixteenth, scale degree, length]
    theme(P) {
      const R = this.R, out = [], RH = P === 'neon'
        ? [[[0, 8], [8, 8]], [[0, 12], [12, 4]], [[0, 16]], [[0, 4], [4, 4], [8, 8]]]
        : P === 'tee' ? [[[0, 16]], [[0, 8], [8, 8]], [[0, 12], [12, 4]], [[4, 12]]]
        : [[[0, 4], [4, 4], [8, 8]], [[0, 8], [8, 4], [12, 4]], [[0, 6], [6, 2], [8, 8]], [[0, 4], [4, 4], [8, 4], [12, 4]]];
      let d = 4 + Math.floor(R() * 3);
      const half = [];
      for (let b = 0; b < 4; b++) {
        const rh = RH[Math.floor(R() * RH.length)];
        rh.forEach(([at, len], k) => {
          d += b < 2 ? (R() < 0.6 ? 1 : R() < 0.5 ? 0 : -1) : (R() < 0.6 ? -1 : R() < 0.5 ? 0 : 1);
          if (R() < 0.25) d += R() < 0.5 ? 2 : -2;
          d = Math.max(0, Math.min(11, d));
          if (b === 3 && k === rh.length - 1) d = 7;        // the first half ends on the fifth
          half.push([b, at, d, len]);
        });
      }
      for (const n of half) out.push(n.slice());
      half.forEach((n, i) => {                               // the answer: the same rhythm, ending home on the tonic
        const last = i === half.length - 1, cp = n.slice(); cp[0] += 4;
        if (cp[0] >= 6 && !last) cp[2] = Math.max(0, cp[2] - (R() < 0.5 ? 1 : 2));
        if (last) cp[2] = 7;
        out.push(cp);
      });
      return out;
    }
    // Trans-Europe: a riff of eight eighths walking down the minor scale, with repeated notes
    riff() {
      const R = this.R, out = []; let d = R() < 0.5 ? 7 : 4;
      for (let i = 0; i < 8; i++) { out.push(d); if (i < 7 && R() < 0.62) d = Math.max(0, d - 1); if (i === 6) d = R() < 0.5 ? 0 : 4; }
      return out;
    }
    deg(d, scale) { return scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7); }
    triad(root, scale, deg) { return [0, 2, 4].map(k => root + this.deg(deg + k, scale)); }
    // [inst, midi, len, vel, part, offset, pan, shape, energy-needed]
    put(notes, role, m, len, vel, part, need, pan, shape) { const i = this.pick(role); if (!i) return; notes.push([i, fold(m, i), len, vel, part, 0, pan === undefined ? null : pan, shape, need || 0]); }
    drums(notes, pos, kit, need0) {
      for (const [k, at, v, need] of kit) if (at === pos) this.put(notes, 'drums', k, 1, v, 'drums', Math.max(need0 || 0, need || 0));
    }

    // ── Autobahn ──
    autobahn(notes, b, pos) {
      const S = this.st, sec = S.sec, R = this.R, key = S.key, ci = Math.floor((Math.floor(S.t / 16) - S.secStart) / 2) % S.prog.length;
      const deg = sec === 'start' ? 0 : S.prog[ci], root = key + this.deg(deg, MAJOR), chord = this.triad(key, MAJOR, deg);
      if (sec !== 'start' || b >= 2) for (const [at, iv, len] of S.bassShape) if (at === pos) this.put(notes, 'bass', 36 + ((root - 36) % 12) + iv, len * 0.9, at % 4 ? 0.62 : 0.85, 'bass');
      if (sec !== 'start') {
        const quiet = sec === 'flute' || sec === 'coast';
        this.drums(notes, pos, [[36, 0, 0.9], [36, 8, 0.85], [36, 10, 0.5, 0.55], [38, 4, 0.7, 0.15], [38, 12, 0.7, 0.15],
          ...[0, 2, 4, 6, 8, 10, 12, 14].map(x => [42, x, x % 4 ? 0.35 : 0.5, 0.3]), [46, 14, 0.4, 0.75]], quiet ? 0.45 : 0.1);
      }
      if (pos === 0 && b % 2 === 0 && sec !== 'start' && sec !== 'drive') for (const m of chord) this.put(notes, 'pad', m + 12, 31, sec === 'flute' ? 0.55 : 0.45, 'pad', 0.2, null, sec === 'coast' ? 'swell' : undefined);
      if (pos === 0 && b % 2 === 0 && sec === 'drive' && b >= 4) for (const m of chord) this.put(notes, 'pad', m + 12, 31, 0.4, 'pad', 0.2, null, 'swell');
      const theme = sec === 'theme' ? 'lead' : sec === 'flute' ? 'flute' : null;
      if (theme) for (const [tb, at, d, len] of S.theme) if (tb === b % 8 && at === pos) this.put(notes, theme, key + 12 + this.deg(d, MAJOR) + (theme === 'flute' ? 12 : 0), len * 0.92, 0.75, theme, 0);
      if (sec === 'road' && pos % 2 === 0) { const a = chord.concat(chord.map(x => x + 12)); this.put(notes, 'seq', a[(pos / 2 + b) % a.length] + 12, 1.6, 0.5 + 0.2 * (pos % 8 === 0), 'seq', 0.45); }
      // the road: cars pass in both directions, now and then a horn
      if (pos === 0 && (sec === 'road' || sec === 'start' || sec === 'coast' || R() < 0.12) && R() < (sec === 'road' ? 0.8 : 0.45)) {
        const len = Math.round((2.4 + R() * 1.6) / this.stepSec()); this.put(notes, 'road', R() < 0.5 ? 1 : 2, len, 0.6 + 0.3 * R(), 'car', 0.25);
      }
      if (pos === 8 && sec === 'road' && R() < 0.2) this.put(notes, 'road', 3, 4, 0.7, 'horn', 0.5);
      return { chord: chord.map(m => m % 12), deg, root };
    }

    // ── Trans-Europe Express ──
    tee(notes, b, pos) {
      const S = this.st, sec = S.sec, key = S.key, ci = Math.floor((Math.floor(S.t / 16) - S.secStart) / 2) % S.slide.length, shift = S.slide[ci];
      const stopping = sec === 'station', leaving = sec === 'departure';
      // the rails: metal on the joints, a kick and snare under them, steam in the sixteenths
      if (!stopping || b < 2) {
        const slow = stopping ? 0.5 : 1;
        if (!leaving || b >= 1) for (const at of S.rail) if (at === pos) this.put(notes, 'drums', 37, 1, (at === 0 ? 0.9 : 0.6) * slow, 'metal', 0);
        if (!leaving || b >= 2) this.drums(notes, pos, [[36, 0, 0.85], [36, 8, 0.8], [38, 4, 0.55, 0.2], [38, 12, 0.6, 0.2], ...[1, 3, 5, 7, 9, 11, 13, 15].map(x => [42, x, 0.25, 0.5]), [39, 12, 0.4, 0.8]]);
      }
      if (pos === 0 && (stopping && b === 1 || leaving && b === 0)) this.put(notes, 'road', 4, Math.round(2.2 / this.stepSec()), 0.8, 'whistle', 0);
      // the riff walking down, in eighths, on the low synth
      if ((sec === 'riff' || sec === 'blocks' || sec === 'theme' || sec === 'rails' && b >= 4) && pos % 2 === 0) {
        const d = S.riff[pos / 2 % 8]; this.put(notes, 'bass', 36 + ((key + shift - 36 + 120) % 12) + this.deg(d, MINOR), 1.7, pos % 4 ? 0.6 : 0.8, 'riff', 0);
      }
      // block chords: one minor shape, slid in parallel
      if (pos === 0 && b % 2 === 0 && (sec === 'blocks' || sec === 'theme')) {
        const r = key + shift + 12;
        for (const iv of [0, 3, 7]) this.put(notes, 'pad', r + iv, 31, 0.5, 'blocks', 0.15);
        for (const iv of [0, 7]) this.put(notes, 'voice', r + iv + 12, 31, 0.45, 'vox', 0.35);
      }
      if (sec === 'theme') for (const [tb, at, d, len] of S.theme) if (tb === b % 8 && at === pos) this.put(notes, 'lead', key + shift + 12 + this.deg(d, MINOR), len * 0.95, 0.7, 'lead', 0);
      return { chord: [0, 3, 7].map(iv => (key + shift + iv) % 12), shift, stations: S.stations, stopping, leaving, rail: S.rail };
    }

    // ── Neon Lights ──
    neon(notes, b, pos) {
      const S = this.st, sec = S.sec, R = this.R, key = S.key, ci = Math.floor((Math.floor(S.t / 16) - S.secStart) / 2) % S.prog.length;
      const deg = S.prog[ci], chord = this.triad(key, MAJOR, deg), top = chord.concat(chord.map(x => x + 12), [chord[0] + 24]);
      // the sequencer: sixteenths through the chord, a pattern of the seed's choosing
      const pats = [[0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0, 1, 2, 3], [0, 2, 4, 6, 1, 3, 5, 6, 0, 2, 4, 6, 5, 3, 1, 2], [0, 1, 2, 0, 1, 2, 3, 4, 5, 3, 4, 5, 6, 5, 4, 3], [0, 3, 1, 4, 2, 5, 3, 6, 0, 3, 1, 4, 2, 5, 3, 6]];
      if (sec !== 'night' || b < 12) this.put(notes, 'seq', top[pats[S.arp][pos]] + 12, 0.9, pos % 4 === 0 ? 0.62 : 0.42, 'seq', 0);
      if (sec !== 'glow') {
        if (pos === 0 || pos === 8) this.put(notes, 'bass', 36 + ((chord[0] - 36 + 120) % 12) + (pos === 8 && b % 2 ? 7 : 0), 7.6, 0.55, 'bass', 0.1);
        if (sec !== 'night') this.drums(notes, pos, [[36, 0, 0.6, 0.2], [36, 8, 0.55, 0.2], [38, 4, 0.4, 0.35], [38, 12, 0.45, 0.35], ...[0, 2, 4, 6, 8, 10, 12, 14].map(x => [42, x, 0.18, 0.55])]);
      }
      if (pos === 0 && b % 2 === 0) for (const m of chord) this.put(notes, 'pad', m + 12, 31, sec === 'glow' ? 0.35 : 0.42, 'pad', 0, null, 'swell');
      if (sec === 'song') for (const [tb, at, d, len] of S.theme) if (tb === b % 8 && at === pos) this.put(notes, 'voice', key + 12 + this.deg(d, MAJOR), len * 0.95, 0.65, 'voice', 0);
      if (sec === 'lights') for (const [tb, at, d, len] of S.theme) if (tb === b % 8 && at === pos) this.put(notes, 'lead', key + 24 + this.deg(d, MAJOR), len * 0.95, 0.6, 'lead', 0);
      // neon flickers: a high chord tone now and then, sometimes twice in quick succession
      if (pos % 2 === 1 && R() < (sec === 'night' ? 0.16 : sec === 'lights' ? 0.12 : 0.06)) {
        const m = top[Math.floor(R() * top.length)] + 24; this.put(notes, 'bell', m, 2, 0.35 + 0.25 * R(), 'neon', 0.3);
        if (R() < 0.3) { const i = this.pick('bell'); if (i) notes.push([i, fold(m, i), 1, 0.25, 'neon', 0.5, null, undefined, 0.3]); }
      }
      return { chord: chord.map(m => m % 12), deg, key };
    }
  }

  // ── pictures ──
  const COL = { moog: '#ff5a4e', lead: '#ffd166', strings: '#c8b6ff', seq: '#4ee1ff', vox: '#ff8fd1', edrums: '#f2f2f2', road: '#9aa0a6', flute: '#9ad7e8', piano: '#e9e4d8', glock: '#f2d16b', vibes: '#7fb7d9' };
  const font = (sc, px, w) => `${w || 400} ${Math.round(px * sc)}px "IBM Plex Sans", sans-serif`;
  function recentNotes(s, back) { const out = []; for (const e of s.timeline) if (e.t > s.now - back && e.t <= s.now + 0.02) for (const n of e.notes) out.push([e.t + (n[5] || 0) * e.d, n, e.d]); return out; }
  function draw(cx, W, H, s) {
    const at = s.at, v = at && at.view, now = s.now, sc = W / 1000;
    cx.fillStyle = '#050608'; cx.fillRect(0, 0, W, H);
    if (!v) { cx.fillStyle = 'rgba(255,255,255,.55)'; cx.font = font(sc, 18); cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H / 2); return; }
    const beatPhase = at.d ? ((v.bar * 16 + v.pos) + (now - at.t) / at.d) : 0;
    if (v.piece === 'autobahn') drawRoad(cx, W, H, s, v, sc, beatPhase);
    else if (v.piece === 'tee') drawRail(cx, W, H, s, v, sc, beatPhase);
    else drawNeon(cx, W, H, s, v, sc, beatPhase);
    cx.globalAlpha = 1; cx.shadowBlur = 0;
    cx.fillStyle = 'rgba(255,255,255,.62)'; cx.font = font(sc, 13, 500); cx.textAlign = 'left';
    cx.fillText(`${v.key} · ${v.section} · bar ${v.bar + 1}`, 24 * sc, 30 * sc);
  }
  function drawRoad(cx, W, H, s, v, sc, ph) {
    const hz = H * 0.42, vx = W / 2;
    const sky = cx.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#0b1730'); sky.addColorStop(1, '#3b2a4a'); cx.fillStyle = sky; cx.fillRect(0, 0, W, hz);
    cx.fillStyle = '#111317'; cx.fillRect(0, hz, W, H - hz);
    cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 2 * sc;
    for (const k of [-1, 1]) { cx.beginPath(); cx.moveTo(vx + k * 6 * sc, hz); cx.lineTo(vx + k * W * 0.62, H); cx.stroke(); }
    // lane dashes rushing toward you, one per beat
    for (let i = 0; i < 12; i++) {
      const z = ((i - (ph / 4) % 1) / 12), y0 = hz + (H - hz) * Math.pow(z, 2.2), y1 = hz + (H - hz) * Math.pow(Math.min(1, z + 0.035), 2.2);
      if (z < 0) continue; cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = (1 + 7 * z) * sc; cx.beginPath(); cx.moveTo(vx, y0); cx.lineTo(vx, y1); cx.stroke();
    }
    // the notes as lights on poles along both verges, nearer for lower notes
    for (const [t, n] of recentNotes(s, 2.2)) {
      if (n[0] === 'road' || n[0] === 'edrums') continue;
      const age = s.now - t; if (age < 0) continue;
      const side = (n[1] % 2) ? 1 : -1, z = Math.min(1, 0.15 + age / 2.2), y = hz + (H - hz) * Math.pow(z, 2.2) - (30 + (n[1] - 36) * 2.2) * sc * (0.3 + z), x = vx + side * (W * 0.07 + W * 0.6 * Math.pow(z, 2.2));
      cx.globalAlpha = Math.max(0, 1 - age / 2.2); cx.fillStyle = COL[n[0]] || '#fff'; cx.shadowColor = cx.fillStyle; cx.shadowBlur = 14 * sc;
      cx.beginPath(); cx.arc(x, y, (2 + 6 * z) * sc, 0, Math.PI * 2); cx.fill();
    }
    cx.shadowBlur = 0;
    // cars: a pair of lights crossing, the size of their sound
    for (const [t, n, d] of recentNotes(s, 6)) if (n[0] === 'road' && (n[1] === 1 || n[1] === 2)) {
      const L = n[2] * d, k = (s.now - t) / L; if (k < 0 || k > 1) continue;
      const dir = n[1] === 1 ? 1 : -1, y = hz + (H - hz) * (0.35 + 0.3 * Math.sin(Math.PI * k)), x = W * (0.5 - dir * 0.55 + dir * 1.1 * k), r = (4 + 10 * Math.sin(Math.PI * k)) * sc;
      cx.globalAlpha = 0.9; cx.fillStyle = dir > 0 ? '#ffe7a8' : '#ff4b3e'; cx.shadowColor = cx.fillStyle; cx.shadowBlur = 20 * sc;
      cx.beginPath(); cx.arc(x - r * 1.4, y, r, 0, 7); cx.arc(x + r * 1.4, y, r, 0, 7); cx.fill();
    }
    cx.shadowBlur = 0; cx.globalAlpha = 1;
  }
  function drawRail(cx, W, H, s, v, sc, ph) {
    const yR = H * 0.74, speed = v.stopping ? 0.25 : v.leaving ? 0.5 : 1;
    cx.strokeStyle = 'rgba(255,255,255,.08)'; cx.lineWidth = 1;
    for (let i = 0; i < 6; i++) { const y = H * (0.1 + i * 0.09); cx.beginPath(); cx.moveTo(0, y); cx.lineTo(W, y); cx.stroke(); }
    // sleepers ticking past, and the rail
    const off = (ph * 18 * speed * sc) % (40 * sc);
    cx.fillStyle = '#3a3f46'; for (let x = -off; x < W; x += 40 * sc) cx.fillRect(x, yR + 6 * sc, 22 * sc, 6 * sc);
    cx.fillStyle = '#c9ced6'; cx.fillRect(0, yR, W, 4 * sc);
    // the train: a silver band of windows; each note lights a window in its instrument's row
    const x0 = W * 0.06, x1 = W * 0.94, top = H * 0.36, h = H * 0.32;
    cx.fillStyle = '#9aa3ad'; cx.fillRect(x0, top, x1 - x0, h); cx.fillStyle = '#5a636d'; cx.fillRect(x0, top + h - 10 * sc, x1 - x0, 10 * sc);
    const rows = ['lead', 'vox', 'strings', 'seq', 'moog'], cols = 24, cw = (x1 - x0) / cols, rh = (h - 26 * sc) / rows.length;
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < cols; c++) { cx.fillStyle = '#1b2129'; cx.fillRect(x0 + c * cw + 3 * sc, top + 8 * sc + r * rh + 2 * sc, cw - 6 * sc, rh - 4 * sc); }
    for (const [t, n] of recentNotes(s, 3)) {
      const age = s.now - t; if (age < 0) continue;
      const r = { lead: 0, flute: 0, glock: 0, vox: 1, strings: 2, piano: 2, seq: 3, moog: 4 }[n[0]]; if (r === undefined) continue;
      const c = Math.floor(((t * 4) % cols + cols) % cols);
      cx.globalAlpha = Math.max(0, 1 - age / 3); cx.fillStyle = COL[n[0]] || '#fff'; cx.shadowColor = cx.fillStyle; cx.shadowBlur = 12 * sc;
      cx.fillRect(x0 + c * cw + 3 * sc, top + 8 * sc + r * rh + 2 * sc, cw - 6 * sc, rh - 4 * sc);
    }
    cx.shadowBlur = 0; cx.globalAlpha = 1;
    // wheels flash on the metal
    for (const [t, n] of recentNotes(s, 0.25)) if (n[0] === 'edrums' && n[1] === 37) {
      const a = Math.max(0, 1 - (s.now - t) / 0.25); cx.fillStyle = `rgba(255,240,200,${a})`;
      for (let k = 0; k < 6; k++) { cx.beginPath(); cx.arc(x0 + (k + 0.5) * (x1 - x0) / 6, yR - 2 * sc, 9 * sc, 0, 7); cx.fill(); }
    }
    // the stations, the latest one large
    const st = v.stations || []; cx.textAlign = 'right';
    st.forEach((name, i) => { const last = i === st.length - 1; cx.fillStyle = last ? (v.stopping ? '#ffd166' : 'rgba(255,255,255,.85)') : 'rgba(255,255,255,.3)'; cx.font = font(sc, last ? 30 : 13, last ? 600 : 400); cx.fillText(last ? name.toUpperCase() : name, W - 24 * sc, last ? 66 * sc : 90 * sc + (st.length - 1 - i) * 18 * sc); });
  }
  function drawNeon(cx, W, H, s, v, sc, ph) {
    const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05030d'); g.addColorStop(1, '#12081d'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    // a skyline of dark towers
    cx.fillStyle = '#0b0a14'; for (let i = 0; i < 18; i++) { const w = W / 18, hh = H * (0.25 + 0.4 * ((i * 7919 % 13) / 13)); cx.fillRect(i * w, H - hh, w - 2 * sc, hh); }
    // twelve tubes, one per pitch class; the chord glows steady, every note flares its tube
    const cxn = W / 2, cy = H * 0.46, R0 = Math.min(W, H) * 0.3, glow = {};
    for (const [t, n] of recentNotes(s, 1.6)) { if (n[0] === 'edrums' || n[0] === 'road') continue; const age = s.now - t; if (age < 0) continue; const pc = ((n[1] % 12) + 12) % 12, a = Math.max(0, 1 - age / 1.6); if (!glow[pc] || glow[pc][0] < a) glow[pc] = [a, n[0]]; }
    for (let pc = 0; pc < 12; pc++) {
      const ang = -Math.PI / 2 + pc / 12 * Math.PI * 2, x = cxn + Math.cos(ang) * R0, y = cy + Math.sin(ang) * R0 * 0.8;
      const inChord = v.chord && v.chord.includes(pc), gl = glow[pc], a = Math.max(inChord ? 0.45 : 0.08, gl ? gl[0] : 0);
      const col = gl ? COL[gl[1]] || '#fff' : '#ff4fd8';
      cx.save(); cx.translate(x, y); cx.rotate(ang + Math.PI / 2);
      cx.globalAlpha = a; cx.strokeStyle = col; cx.shadowColor = col; cx.shadowBlur = (6 + 26 * a) * sc; cx.lineWidth = 6 * sc; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(-34 * sc, 0); cx.lineTo(34 * sc, 0); cx.stroke(); cx.restore();
      cx.globalAlpha = 0.35; cx.fillStyle = '#fff'; cx.font = font(sc, 11); cx.textAlign = 'center'; cx.fillText(NAMES[pc], cxn + Math.cos(ang) * R0 * 1.22, cy + Math.sin(ang) * R0 * 0.98 + 4 * sc);
    }
    // the sequencer's path through the tubes
    const seqs = recentNotes(s, 0.6).filter(([, n]) => n[4] === 'seq').sort((a, b) => a[0] - b[0]);
    cx.shadowBlur = 0; cx.globalAlpha = 0.5; cx.strokeStyle = COL.seq; cx.lineWidth = 1.5 * sc; cx.beginPath();
    seqs.forEach(([, n], i) => { const ang = -Math.PI / 2 + (n[1] % 12) / 12 * Math.PI * 2, r = R0 * (0.35 + 0.012 * (n[1] - 48)); const x = cxn + Math.cos(ang) * r, y = cy + Math.sin(ang) * r * 0.8; i ? cx.lineTo(x, y) : cx.moveTo(x, y); });
    cx.stroke(); cx.globalAlpha = 1;
  }

  const INSTS = ['moog', 'lead', 'strings', 'seq', 'vox', 'edrums', 'road', 'flute', 'piano', 'glock', 'vibes'];
  window.addEventListener('DOMContentLoaded', () => window.Proc.start({
    name: 'algokraft', Score: KraftScore, seed: 1974, instruments: INSTS,
    lead: { parts: ['lead', 'flute', 'voice'], note: 'the tune: the lead synth, the flute verses and the sung line' },
    defaults: { piece: 'autobahn', tempo: 120, energy: 70, echo: true, journey: true, ens: ['moog', 'lead', 'strings', 'seq', 'vox', 'edrums', 'road', 'flute', 'glock'], vol: { road: 0.6 } },
    controls: [
      { type: 'seg', key: 'piece', label: 'Track', options: [['autobahn', 'Autobahn'], ['tee', 'Trans-Europe'], ['neon', 'Neon Lights']],
        info: 'Which way of building a track plays. Everything is written fresh from the seed; nothing is copied from the records.\n\nAutobahn: a long drive in a major key: a bass synth bouncing between root and octave, a plain motor beat, slow chords, a simple tune repeated like a hook, flute verses, cars passing left and right; the key lifts each time round.\n\nTrans-Europe: a journey by rail in a minor key: metal clatter on the rail joints, a riff walking down the scale, one chord shape sliding in parallel, long synth tones; at each station a whistle, the city\'s name and a new key.\n\nNeon Lights: a slow glow: sixteenth-note sequencer arpeggios through a gentle major progression, a sung line on the vox machine, then the same tune on the lead synth, with glockenspiel flickers.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 70, max: 150, fmt: x => x + ' BPM', info: 'Beats per minute. Each beat is four sixteenth notes, the grid the drum machine and sequencer run on. A change takes effect on the next sixteenth.' },
      { type: 'range', key: 'energy', label: 'Energy', min: 0, max: 100, fmt: x => x < 34 ? 'sparse' : x < 67 ? 'steady' : 'full', hint: 'How many layers play: drums, hats and extras thin out as it falls', info: 'How full the arrangement is. At low energy the hi-hats, snare, extra percussion, passing cars and neon flickers drop out first, leaving the bass, chords and tune; at full energy everything plays.' },
      { type: 'check', key: 'echo', label: 'Echo', text: 'Tape echo on the lead, vox and sequencer', info: 'A tape echo timed to a dotted eighth note, on the lead synth, the vox machine and the sequencer, as Kraftwerk used on their melodies. It follows the tempo.' },
      { type: 'check', key: 'journey', label: 'Journey', text: 'Change key as the track travels', info: 'On: each time round, Autobahn lifts by a fourth and Neon Lights moves to a new key; on Trans-Europe each station brings a whistle, a new city and a new key and riff. Off: the track stays in its first key.' },
    ],
    onControl(key, value, kit, settings) {
      if (!kit) return;
      if (key === 'echo' || key === 'tempo' || key === 'ens') for (const n of ['lead', 'vox', 'seq']) kit.echo(n, !!settings.echo, Math.min(1.9, 3 * 15 / settings.tempo));
    },
    onStep: (r, t, d, kit) => { if (window.KraftStudio) window.KraftStudio.onStep(r, t, d, kit); },
    describe: s => s.piece === 'autobahn' ? 'A long drive: bass bouncing on the octave, a motor beat, slow chords, a hook, flute verses and passing cars.'
      : s.piece === 'tee' ? 'A rail journey: metal on the joints, a riff walking down, chords sliding in parallel, a whistle and a new key at each station.'
      : 'A slow glow: sequencer arpeggios, a soft bass, a sung line, then the lead, and flickers of neon.',
    draw,
  }));
  window.KraftScore = KraftScore;
})();
