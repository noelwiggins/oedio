/* AlgoVelvet: songs made the way the Velvet Underground made them, 1965–1970, on recorded instruments. What is taken is the
   method, never a riff, melody, lyric or recording:
   · The drone. John Cale came from La Monte Young's Theatre of Eternal Music: one or two notes held for minutes. He played
     an electric viola strung with guitar strings, through an amp, sawing on the root and fifth under the whole song.
   · The "ostrich" guitar: Lou Reed tuned every string to the same note, so a strum is one pitch in octaves, a drone that
     rings like a sitar.
   · Two or three chords, hammered: Cale's piano pounding the same chord on every eighth note; guitar and bass chugging
     straight eighths; songs that speed up as they go.
   · Maureen Tucker's drumming: standing, with mallets on a floor tom and bass drum, almost no cymbals, steady as a motor.
   · Noise. On White Light/White Heat everything goes through fuzz and overload, and the long jams ride three chords for
     as long as they last while the guitars and the organ disintegrate.
   · The quiet. The third album turned to soft, close ballads, clean guitars and the celesta-like chime; Loaded (1970)
     to plain rock and roll with a backbeat.
   No synthetic voices: the sung line is played by an instrument (guitar, viola or the bells); the voice recorder below is
   for your own voice, talk-sung. */
(function () {
  'use strict';
  const I = () => window.Proc.INSTRUMENTS, rng = window.Proc.rng;
  const NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const fold = (m, r) => { while (m < r[0]) m += 12; while (m > r[1]) m -= 12; return m; };
  const fit = (m, inst) => fold(m, I()[inst].range);
  const pick = (ens, list) => list.find(x => ens.includes(x)) || null;
  const MIXO = [0, 2, 4, 5, 7, 9, 10], MAJ = [0, 2, 4, 5, 7, 9, 11];
  const DEG = { I: 0, ii: 2, iii: 4, IV: 5, V: 7, vi: 9, bVII: 10, bIII: 3, bVI: 8 };
  function chord(key, d) {
    const root = (key + DEG[d]) % 12, minor = /^[a-z]/.test(d), tones = minor ? [0, 3, 7] : [0, 4, 7];
    const scale = (d === 'bVII' || d === 'bIII' || d === 'bVI' ? MIXO : MAJ).map(x => ((x + key - root) % 12 + 12) % 12).sort((a, b) => a - b);
    return { root, bass: root, tones, scale, sym: NAME[root] + (minor ? 'm' : ''), deg: d };
  }
  // the kinds of song, each with its own sections (name, bars, chords per bar) and its own parts
  const KINDS = {
    drone: { name: 'Drone song', tempo: [96, 128], beats: 4, progs: { verse: [['I', 'I', 'I', 'I'], ['I', 'I', 'bVII', 'I'], ['I', 'bVII', 'I', 'I']], chorus: [['IV', 'IV', 'I', 'I'], ['bVII', 'bVII', 'I', 'I']], rave: [['I']] }, form: ['intro', 'verse', 'verse', 'chorus', 'verse', 'rave', 'chorus', 'outro'] },
    pound: { name: 'Pounder', tempo: [132, 160], beats: 4, progs: { verse: [['I', 'I', 'IV', 'IV'], ['I', 'IV', 'I', 'IV'], ['I', 'I', 'bVII', 'IV']], chorus: [['IV', 'I', 'IV', 'I'], ['bVI', 'bVII', 'I', 'I'], ['IV', 'IV', 'bVII', 'I']], rave: [['I', 'IV']] }, form: ['intro', 'verse', 'verse', 'chorus', 'verse', 'chorus', 'rave', 'outro'] },
    ballad: { name: 'Ballad', tempo: [66, 86], beats: 3, progs: { verse: [['I', 'iii', 'IV', 'I'], ['I', 'V', 'vi', 'IV'], ['I', 'IV', 'I', 'V'], ['I', 'vi', 'IV', 'V']], chorus: [['IV', 'I', 'IV', 'V'], ['vi', 'IV', 'I', 'V'], ['IV', 'V', 'I', 'I']], rave: [['I', 'IV']] }, form: ['intro', 'verse', 'chorus', 'verse', 'chorus', 'solo', 'chorus', 'outro'] },
    jam: { name: 'Long jam', tempo: [132, 156], beats: 4, progs: { verse: [['I', 'bVII', 'IV', 'I']], chorus: [['I', 'bVII', 'IV', 'I']], rave: [['I', 'bVII', 'IV', 'I']] }, form: ['intro', 'verse', 'verse', 'rave', 'rave', 'rave', 'rave', 'verse', 'outro'] },
    rock: { name: 'Rock and roll', tempo: [116, 136], beats: 4, progs: { verse: [['I', 'IV', 'I', 'IV'], ['I', 'I', 'IV', 'V'], ['I', 'V', 'IV', 'I']], chorus: [['IV', 'I', 'V', 'I'], ['IV', 'V', 'I', 'I'], ['vi', 'IV', 'I', 'V']], rave: [['I', 'IV', 'V', 'IV']] }, form: ['intro', 'verse', 'chorus', 'verse', 'chorus', 'solo', 'chorus', 'outro'] },
  };
  const ERAS = {
    banana: { name: 'The Velvet Underground & Nico, 1967', mix: { drone: 3, pound: 3, ballad: 3, jam: 1 }, noise: 0.45, moe: true, quiet: 0 },
    heat: { name: 'White Light/White Heat, 1968', mix: { jam: 5, pound: 3, drone: 2 }, noise: 1, moe: true, quiet: 0 },
    third: { name: 'The Velvet Underground, 1969', mix: { ballad: 6, rock: 2, pound: 1 }, noise: 0.05, moe: true, quiet: 1 },
    loaded: { name: 'Loaded, 1970', mix: { rock: 6, ballad: 3, pound: 1 }, noise: 0.25, moe: false, quiet: 0.3 },
  };
  const SEC = { intro: 'Intro', verse: 'Verse', chorus: 'Chorus', rave: 'Rave-up', solo: 'Solo', outro: 'Outro' };
  const W1 = ['Silver', 'Morning', 'Mirror', 'Lexington', 'Heroin', 'Candy', 'Avenue', 'Venus', 'Satellite', 'Black', 'Factory', 'Femme', 'Stephanie', 'Pale', 'Velvet'];
  const W2 = ['Waltz', 'Heat', 'Station', 'Sister', 'Dream', 'Boots', 'Song', 'Party', 'Light', 'Angel', 'Lady', 'Run', 'Ride', 'Train', 'Says'];

  // the sung line, played: talk-sung (few notes, many repeats, close to speech) or a ballad's long smooth line
  function tune(R, kind, bars, beats) {
    const out = [], spb = beats * 2, smooth = kind === 'ballad';
    for (let b = 0; b < bars; b += 2) {
      let at = b * spb + (R() < 0.6 ? 1 + Math.floor(R() * 2) : 0), deg = [0, 2, 4, 2, 0][Math.floor(R() * 5)];
      const end = (b + 2) * spb - (smooth ? 2 : 3);
      while (at < end) {
        const len = smooth ? [2, 2, 3, 4, 2][Math.floor(R() * 5)] : [1, 1, 1, 2, 1, 2][Math.floor(R() * 6)];
        out.push([at, deg, len]);
        const r = R(); deg += smooth ? (r < 0.35 ? 1 : r < 0.7 ? -1 : r < 0.85 ? 2 : 0) : (r < 0.55 ? 0 : r < 0.75 ? 1 : r < 0.95 ? -1 : 2);
        deg = Math.max(-2, Math.min(6, deg)); at += len;
      }
    }
    return out;
  }

  class VelvetScore {
    constructor(seed) { this.seed = seed; this.R = rng(seed ^ 0x1967); this.step = 0; this.ctl = { era: 'banana', piece: 'auto', tempo: 0, noise: 50, drone: 60, ens: [] }; this.P = null; this.perf = 0; }
    sig() { return this.ctl.era + '|' + this.ctl.piece; }
    tempo() { const P = this.P; if (!P) return 120; const s = P.secs[P.si]; return (this.ctl.tempo || P.tempo) * (s ? s.tf : 1); }
    stepSec() { return 60 / Math.max(40, this.tempo()) / 2; }
    cast() {
      const e = this.ctl.ens || [];
      return { drums: pick(e, ['kit']), tamb: pick(e, ['tamb', 'perc']), bass: pick(e, ['ebass', 'upright']), rhythm: pick(e, ['rgtr', 'guitar']), lead: pick(e, ['lgtr', 'guitar']),
        piano: pick(e, ['piano', 'upiano']), viola: pick(e, ['viola', 'violin', 'cello']), organ: pick(e, ['organ']), bells: pick(e, ['glock', 'vibes', 'toy']) };
    }
    build() {
      const R = this.R, era = ERAS[this.ctl.era], r = a => a[Math.floor(R() * a.length)];
      let kind = this.ctl.piece;
      if (!KINDS[kind]) { const bag = []; for (const [k, w] of Object.entries(era.mix)) for (let i = 0; i < w; i++) bag.push(k); kind = r(bag); }
      const K = KINDS[kind], key = r([2, 4, 7, 9, 0, 2, 4]), beats = K.beats, progs = {};
      for (const s of ['verse', 'chorus', 'rave']) progs[s] = r(K.progs[s]);
      const tunes = { verse: tune(R, kind, 8, beats), chorus: tune(R, kind, 8, beats) };
      const secs = []; let speed = 1;
      for (const name of K.form) {
        let bars = { intro: 4, verse: 8, chorus: 8, rave: kind === 'jam' ? 16 : 8, solo: 8, outro: 4 }[name];
        const prog = name === 'intro' || name === 'outro' ? (kind === 'jam' ? progs.verse : ['I']) : name === 'solo' ? progs.verse : progs[name];
        // they speed up: the pounders and the jams creep faster section by section; ballads hold still
        if (kind !== 'ballad' && (name === 'rave' || name === 'verse' || name === 'chorus')) speed *= kind === 'jam' ? 1.03 : 1.012;
        secs.push({ name, bars, prog, tf: name === 'rave' && kind === 'drone' ? speed * 1.25 : speed, chords: Array.from({ length: bars }, (_, b) => chord(key, prog[b % prog.length])) });
      }
      secs.push({ name: 'stop', bars: 1, prog: ['I'], tf: 1, chords: [chord(key, 'I')], stop: true });
      this.P = { sig: this.sig(), kind, K, key, beats, secs, tunes, si: 0, t: 0, title: (() => { const a = r(W1), b = r(W2), c = R() < 0.3 ? r(['Blues', 'Says', 'Revisited']) : ''; return [a, b, c !== b ? c : ''].filter(Boolean).join(' '); })(),
        tempo: K.tempo[0] + Math.floor(R() * (K.tempo[1] - K.tempo[0])), lead: kind === 'ballad' ? r(['bells', 'viola', 'lead']) : kind === 'drone' ? r(['lead', 'viola']) : 'lead' };
    }
    advance() {
      const c = this.ctl, R = this.R, era = ERAS[c.era], noise = Math.min(1.4, era.noise * (c.noise / 50)), droneAmt = c.drone / 100;
      if (!this.P || this.P.sig !== this.sig()) this.build();
      let P = this.P; if (P.si >= P.secs.length) { this.perf++; this.build(); P = this.P; }
      const S = P.secs[P.si], X = this.cast(), notes = [], spb = P.beats * 2, t = P.t, bar = Math.floor(t / spb), pos = t % spb, ch = S.chords[bar % S.chords.length];
      const kind = P.kind, quiet = era.quiet, sec = S.name, rave = sec === 'rave', soft = quiet > 0.5 ? 0.75 : 1;
      const intensity = kind === 'jam' && rave ? Math.min(1, (P.si - 2) / 4 + bar / (S.bars * 4)) : rave ? 0.8 : 0.4;
      const push = (inst, m, len, vel, part, off, pan, shape) => { if (inst && isFinite(m)) notes.push([inst, I()[inst].drum ? m : fit(m, inst), len, Math.max(0.05, Math.min(1, vel * (I()[inst].drum ? 1 : soft))), part, off || 0, pan === undefined ? null : pan, shape]); };
      const root = ch.root, tone = k => root + ch.tones[((k % ch.tones.length) + ch.tones.length) % ch.tones.length] + 12 * Math.floor(k / ch.tones.length);
      if (!S.stop) {
        const beat = pos % 2 === 0, down = pos === 0;
        // ── drums ──
        if (X.drums && sec !== 'intro' || (X.drums && kind !== 'drone' && kind !== 'ballad')) {
          if (era.moe && kind !== 'rock') {          // Moe Tucker: mallets on floor tom and bass drum, every beat; no cymbals
            if (kind === 'ballad') { if (down) push(X.drums, 36, 1, 0.5, 'drums'); if (pos === spb / 2 || pos === spb - 2 && R() < 0.5) push(X.drums, 41, 1, 0.4, 'drums'); }
            else { if (beat) { push(X.drums, 43, 1, 0.88 + 0.1 * down, 'drums'); push(X.drums, 36, 1, 0.92, 'drums'); }
              if (!beat && (rave || kind === 'jam') && R() < 0.35 + 0.5 * intensity) push(X.drums, [41, 43, 45][Math.floor(R() * 3)], 1, 0.6, 'drums');
              if (kind === 'jam' && rave && intensity > 0.6 && down && R() < 0.4) push(X.drums, 49, 2, 0.7, 'drums'); }
          } else {                                     // a rock drummer: backbeat, hi-hat eighths
            const dk = 0.72;
            if (pos === 0 || (P.beats === 4 && pos === 4) || (pos === 5 && R() < 0.3)) push(X.drums, 36, 1, dk * (0.85), 'drums');
            if (P.beats === 4 && (pos === 2 || pos === 6)) push(X.drums, 38, 1, dk * (0.85), 'drums');
            if (P.beats === 3 && pos === 4) push(X.drums, 38, 1, dk * (0.5), 'drums');
            push(X.drums, 42, 1, dk * (beat ? 0.5 : 0.35), 'drums');
            if (down && bar === 0) push(X.drums, 49, 2, dk * (0.7), 'drums');
          }
        }
        // tambourine: eighths on the pounders, the off-beats on rock and roll, a shake on the ballads
        if (X.tamb && sec !== 'intro') {
          if (kind === 'pound' || kind === 'drone' && rave) push(X.tamb, beat ? 54 : 53, 1, beat ? 0.6 : 0.45, 'tambourine');
          else if (kind === 'rock' && (pos === 2 || pos === 6)) push(X.tamb, 54, 1, 0.6, 'tambourine');
          else if (kind === 'ballad' && pos === spb / 2 && bar % 2 === 1) push(X.tamb, 69, 2, 0.4, 'tambourine');
          else if (kind === 'jam' && beat) push(X.tamb, 54, 1, 0.5, 'tambourine');
        }
        // ── bass ──
        if (X.bass && (sec !== 'intro' || kind === 'jam')) {
          if (kind === 'ballad') { if (down) push(X.bass, 36 + root, 4, 0.45, 'bass'); else if (pos === spb / 2 + (spb === 6 ? 1 : 0) && R() < 0.7) push(X.bass, 36 + root + 7, 2, 0.38, 'bass'); }
          else if (kind === 'drone') { if (down && bar % 2 === 0) push(X.bass, 36 + root, spb * 2, 0.7, 'bass'); else if (rave && beat) push(X.bass, 36 + root, 1, 0.7, 'bass'); }
          else if (kind === 'rock') { const w = [0, 0, 7, 7, 9, 9, 7, 7][pos]; push(X.bass, 36 + root + (pos >= 4 && bar % 2 ? w : 0), 1, 0.7, 'bass'); }
          else push(X.bass, 36 + root + (kind === 'jam' && !beat && R() < 0.2 * intensity ? 12 : 0), 1, 0.72, 'bass');
        }
        // ── rhythm guitar ──
        if (X.rhythm) {
          if (kind === 'drone') {                  // the ostrich guitar: every string the same note, strummed in octaves
            const d = 48 + P.key; for (const [o, k] of [[0, 0], [12, 1], [24, 2]]) push(X.rhythm, d + o, 1, (beat ? 0.62 : 0.45) + 0.2 * rave, 'ostrich guitar', 0.012 * k);
          } else if (kind === 'ballad') { const k = [0, 1, 2, 1, 3, 1][pos % 6]; push(X.rhythm, 48 + tone(k), 2, 0.38, 'rhythm guitar'); }
          else if (kind === 'rock') { const sus = (pos === 2 || pos === 3) && bar % 2 === 0; for (const [iv, k] of [[0, 0], [7, 1], [sus ? 5 : 4, 2]]) push(X.rhythm, 48 + root + iv + (k === 2 ? 12 : 0), 1, beat ? 0.65 : 0.5, 'rhythm guitar', 0.01 * k); }
          else for (const [iv, k] of [[0, 0], [7, 1], [12, 2]]) push(X.rhythm, 40 + root + iv, 1, beat ? 0.7 : 0.55, 'rhythm guitar', 0.008 * k);
        }
        // ── piano: Cale's hammered chord, every eighth; block chords on the ballads ──
        if (X.piano && sec !== 'intro') {
          if (kind === 'pound' || (kind === 'drone' && rave) || (kind === 'jam' && R() < 0.3 + 0.6 * intensity)) { const cl = [0, 7, 12, 14]; for (const iv of cl) push(X.piano, 48 + root + iv, 1, (beat ? 0.78 : 0.62) + (kind === 'jam' ? 0.15 * intensity : 0), 'piano'); if (kind === 'jam' && R() < intensity * 0.5) push(X.piano, 72 + Math.floor(R() * 14), 1, 0.9, 'piano'); }
          else if (kind === 'ballad' && down) for (let k = 0; k < 3; k++) push(X.piano, 60 + tone(k), spb, 0.45, 'piano', 0.02 * k);
          else if (kind === 'rock' && beat && pos !== 0) for (let k = 0; k < 3; k++) push(X.piano, 60 + tone(k), 1, 0.55, 'piano');
        }
        // ── the viola: the drone on root and fifth, sawed, through the amp; a countermelody in the ballads; screaming in the jams ──
        if (X.viola) {
          if ((kind === 'drone' || kind === 'pound' && droneAmt > 0.5 || kind === 'jam' && droneAmt > 0.3) && down && bar % 2 === 0 && R() < 0.2 + droneAmt) {
            const d = kind === 'drone' ? P.key : root; push(X.viola, 48 + d, spb * 2 - 0.2, 0.7 + 0.25 * rave, 'viola drone'); push(X.viola, 55 + d, spb * 2 - 0.2, 0.6 + 0.25 * rave, 'viola drone');
          }
          if (kind === 'jam' && rave && pos === 0 && R() < intensity * 0.7) push(X.viola, 74 + root + [0, 1, 6, 11][Math.floor(R() * 4)], spb * (1 + Math.floor(R() * 2)), 0.9, 'viola drone', 0, null, R() < 0.5 ? 'gl+1' : 'gl-1');
          if (kind === 'ballad' && (sec === 'chorus' || sec === 'solo') && pos === 0 && P.lead !== 'viola') push(X.viola, 60 + tone(bar % 2 ? 2 : 1), spb - 0.3, 0.5, 'viola');
        }
        // ── the organ in the jams: a chord held and leaned on, distorted ──
        if (X.organ && kind === 'jam' && sec !== 'intro' && pos === 0) for (let k = 0; k < 3; k++) push(X.organ, 60 + tone(k), spb - 0.1, 0.6 + 0.3 * intensity, 'organ');
        // ── the sung line (played) ──
        const T = sec === 'verse' ? P.tunes.verse : sec === 'chorus' ? P.tunes.chorus : null;
        if (T) { const lt = t % (8 * spb); for (const n of T) if (n[0] === lt) { const m = 60 + root + (ch.scale[((n[1] % 7) + 7) % 7] || 0) + 12 * Math.floor(n[1] / 7) + (P.lead === 'bells' ? 12 : 0) - (P.lead === 'viola' ? 0 : 0);
          const inst = P.lead === 'bells' ? X.bells || X.lead : P.lead === 'viola' ? X.viola || X.lead : X.lead; push(inst, m, n[2], 0.85, 'melody'); if (P.lead === 'bells' && X.lead && kind === 'ballad') push(X.lead, m - 12, n[2], 0.4, 'melody'); } }
        // ── solos: the ballad's clean guitar; the jam's noise guitar, bending, clustering, feeding back ──
        if (X.lead && (sec === 'solo' || (kind === 'jam' && rave) || (kind === 'rock' && sec === 'chorus' && bar % 4 === 3))) {
          const wild = kind === 'jam' ? intensity * (0.4 + 0.6 * noise) : 0;
          if (kind === 'jam' && R() < 0.5 + 0.4 * wild) {
            if (R() < 0.15 + 0.4 * wild) push(X.lead, 64 + root + Math.floor(R() * 20), spb * (0.5 + R()), 0.9, 'solo', 0, null, `gl${R() < 0.5 ? '+' : '-'}${1 + Math.floor(R() * 3)}`);     // a held, howling note
            else { const m = 64 + root + ch.scale[Math.floor(R() * ch.scale.length)] + (R() < wild ? Math.floor(R() * 3) - 1 : 0); push(X.lead, m, 1, 0.75 + 0.2 * R(), 'solo'); if (R() < wild * 0.6) push(X.lead, m + 1, 1, 0.7, 'solo', 0.01); }
          } else if (kind !== 'jam' && R() < 0.55) { const m = 60 + root + ch.scale[Math.floor(R() * ch.scale.length)] + (R() < 0.3 ? 12 : 0); push(X.lead, m, beat ? 2 : 1, 0.65, 'solo', 0, null, R() < 0.2 ? 'gl+1' : undefined); }
        }
        // the bells in the ballads' intros and outros
        if (X.bells && kind === 'ballad' && (sec === 'intro' || sec === 'outro') && pos % 2 === 0) push(X.bells, 72 + tone(pos / 2 + bar), 2, 0.45, 'bells');
      }
      const beatsL = S.chords.flatMap(x => new Array(P.beats).fill(x)), bib = Math.floor(pos / 2);
      const view = { unit: 2, title: P.title, era: c.era, eraName: era.name, kind: P.kind, kindName: P.K.name, section: sec, sectionName: S.stop ? '—' : SEC[sec], si: P.si, secs: P.secs.map(s => s.stop ? '·' : SEC[s.name]),
        meter: spb, beat: pos === 0 ? 0 : pos % 2 === 0 ? bib : -1, beatInBar: pos === 0 ? 0 : pos % 2 === 0 ? bib : -1, bar, bars: S.chords.map(x => [[x, P.beats]]), beatsL, barStart: S.chords.map((_, i) => i * P.beats), idx: bar * P.beats + bib,
        chord: ch.sym, keyPc: P.key, minor: false, key: NAME[P.key] + ' major', lead: P.lead, intensity: Math.round(100 * intensity), noise, tempoNow: Math.round(this.tempo()), perf: this.perf + 1, stop: !!S.stop };
      P.t++; if (P.t >= S.bars * spb) { P.si++; P.t = 0; }
      this.step++;
      return { step: this.step - 1, notes, view };
    }
  }

  // ── the picture: a wall of crinkled silver foil, the light show projected on it: each part a pool of coloured light that
  //    swells as it plays, the drone a band of light that never goes out, a white strobe on the drums when the noise is up ──
  const LIGHT = { 'viola drone': [255, 80, 200], viola: [255, 120, 210], 'ostrich guitar': [80, 220, 255], 'rhythm guitar': [80, 200, 255], melody: [255, 240, 120], solo: [255, 70, 60], piano: [140, 255, 120], organ: [190, 110, 255], bass: [60, 90, 255], bells: [255, 255, 255], drums: [255, 255, 255], tambourine: [255, 220, 160] };
  const glow = {}; let foil = null, lastT = 0, flash = 0;
  function draw(cx, W, H, s) {
    if (!(W > 1 && H > 1)) return;
    const v = s.at && s.at.view, now = s.now, sc = W / 1000, dt = Math.min(0.1, Math.max(0, now - lastT)); lastT = now;
    if (!foil || foil.width !== W || foil.height !== H) {
      foil = document.createElement('canvas'); foil.width = W; foil.height = H; const g = foil.getContext('2d'); const R = rng(7);
      g.fillStyle = '#9a9ca3'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 1400; i++) { const x = R() * W, y = R() * H, r = (8 + 40 * R()) * sc, l = 120 + Math.floor(R() * 120); g.fillStyle = `rgba(${l},${l + 2},${l + 8},0.55)`; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) g.lineTo(x + (R() - 0.5) * r * 2, y + (R() - 0.5) * r * 2); g.closePath(); g.fill(); }
      for (let i = 0; i < 260; i++) { const x = R() * W, y = R() * H; g.strokeStyle = `rgba(255,255,255,${0.15 + 0.35 * R()})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 60 * sc, y + (R() - 0.5) * 60 * sc); g.stroke(); }
    }
    for (const k in glow) glow[k] *= Math.exp(-dt * 2.2); flash *= Math.exp(-dt * 14);
    if (v) for (let i = s.timeline.length - 1; i >= 0; i--) { const e = s.timeline[i]; if (e.t > now) continue; if (e.t < now - dt - 0.02) break; for (const n of e.notes) { glow[n[4]] = Math.min(1.4, (glow[n[4]] || 0) + 0.25 + 0.5 * n[3]); if (n[4] === 'drums' && v.noise > 0.6 && n[3] > 0.75) flash = Math.max(flash, 0.25 * v.noise); } }
    cx.fillStyle = '#050507'; cx.fillRect(0, 0, W, H); cx.globalAlpha = 0.32; cx.drawImage(foil, 0, 0); cx.globalAlpha = 1;
    cx.globalCompositeOperation = 'lighter';
    const parts = Object.keys(LIGHT); parts.forEach((p, i) => { const a = glow[p] || 0; if (a < 0.02) return; const [r, g, b] = LIGHT[p], x = W * (0.12 + 0.76 * ((i * 0.618) % 1)), y = H * (0.3 + 0.4 * ((i * 0.382 + 0.2) % 1)), R0 = (90 + 150 * Math.min(1, a)) * sc;
      const gr = cx.createRadialGradient(x, y, 0, x, y, R0); gr.addColorStop(0, `rgba(${r},${g},${b},${0.75 * Math.min(1, a)})`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); cx.fillStyle = gr; cx.fillRect(x - R0, y - R0, R0 * 2, R0 * 2); });
    const dr = glow['viola drone'] || glow['ostrich guitar'] || 0; if (dr > 0.05) { const gr = cx.createLinearGradient(0, H * 0.45, 0, H * 0.62); gr.addColorStop(0, 'rgba(255,80,200,0)'); gr.addColorStop(0.5, `rgba(255,80,200,${0.35 * Math.min(1, dr)})`); gr.addColorStop(1, 'rgba(255,80,200,0)'); cx.fillStyle = gr; cx.fillRect(0, H * 0.45, W, H * 0.17); }
    cx.globalCompositeOperation = 'source-over';
    if (flash > 0.02) { cx.fillStyle = `rgba(255,255,255,${flash})`; cx.fillRect(0, 0, W, H); }
    cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillRect(0, 0, W, 78 * sc); cx.fillRect(0, H - 40 * sc, W, 40 * sc);
    cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
    if (v) {
      cx.fillStyle = '#f4f4f6'; cx.font = `600 ${Math.round(26 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(v.title, 24 * sc, 38 * sc);
      cx.font = `${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = '#c9cad0';
      cx.fillText(`${v.eraName} · ${v.kindName} · ${v.sectionName}${v.stop ? '' : ' · ' + v.chord} · ${v.key} · ${v.tempoNow} BPM${v.kind === 'jam' ? ` · intensity ${v.intensity}%` : ''}`, 24 * sc, 62 * sc);
      const n = v.secs.length, w = (W - 48 * sc) / n; cx.font = `${Math.round(10 * sc)}px "IBM Plex Mono", monospace`;
      v.secs.forEach((x, i) => { cx.fillStyle = i === v.si ? '#ff50c8' : 'rgba(255,255,255,.18)'; cx.fillRect(24 * sc + i * w, H - 26 * sc, w - 4 * sc, 10 * sc); cx.fillStyle = i === v.si ? '#fff' : 'rgba(255,255,255,.55)'; cx.fillText(x, 24 * sc + i * w, H - 31 * sc); });
    } else { cx.fillStyle = '#f4f4f6'; cx.font = `${Math.round(18 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H * 0.5); }
  }

  const INSTS = ['rgtr', 'lgtr', 'ebass', 'kit', 'tamb', 'piano', 'viola', 'organ', 'glock', 'guitar', 'upright', 'upiano', 'violin', 'cello', 'vibes', 'toy', 'perc'];
  const drive = (kit, s) => { if (!kit) return; const n = Math.min(1.4, ERAS[s.era].noise * ((s.noise ?? 50) / 50)); kit.driveOn = Object.assign(kit.driveOn || {}, { viola: n > 0.2 && s.era !== 'third', organ: n > 0.3, lgtr: n > 0.25, rgtr: n > 0.6, guitar: n > 0.4 });; kit.driveTrim = Object.assign(kit.driveTrim || {}, { lgtr: 0.3, rgtr: 0.3, guitar: 0.4, viola: 0.2, organ: 0.25 }); };
  window.Proc.engine({
    name: 'algovelvet', Score: VelvetScore, seed: 1967, instruments: INSTS,
    lead: { parts: ['melody', 'solo'], inst: 'lgtr', note: 'the sung line, played on guitar, viola or bells, and the guitar solos (no synthetic voices: record your own below)' },
    defaults: { era: 'banana', piece: 'auto', tempo: 0, noise: 50, drone: 60, ens: ['rgtr', 'lgtr', 'ebass', 'kit', 'tamb', 'piano', 'viola', 'organ', 'glock'],
      vol: { rgtr: 0.6, lgtr: 1.4, ebass: 0.25, kit: 2.6, tamb: 2.5, piano: 1, viola: 0.8, organ: 0.6, glock: 2.2, guitar: 0.7, upright: 0.4, upiano: 0.6, violin: 0.7, cello: 0.7, vibes: 0.6, toy: 0.7, perc: 0.6 } },
    controls: [
      { type: 'seg', key: 'era', label: 'Record', options: [['banana', '& Nico'], ['heat', 'White Light'], ['third', 'Third'], ['loaded', 'Loaded']],
        info: 'The Velvet Underground & Nico (1967): drones, pounders and ballads, Moe Tucker standing at the floor tom. White Light/White Heat (1968): everything through fuzz, and the long three-chord jam. The Velvet Underground (1969): quiet, close ballads with clean guitars. Loaded (1970): plain rock and roll with a backbeat.' },
      { type: 'seg', key: 'piece', label: 'Song', options: [['auto', 'Any'], ['drone', 'Drone'], ['pound', 'Pounder'], ['ballad', 'Ballad'], ['jam', 'Long jam'], ['rock', 'Rock & roll']],
        info: 'Drone: the viola sawing root and fifth and the "ostrich" guitar (every string tuned to one note) under one or two chords. Pounder: two or three chords hammered on every eighth by piano, guitar and bass, speeding up. Ballad: slow, in three, guitar arpeggios and bells. Long jam: three chords for as long as it lasts, getting louder and wilder. Rock & roll: backbeat, a chugging riff, short solos.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute. At 0 each song keeps its own tempo, and the pounders and jams creep faster as they go.' },
      { type: 'range', key: 'noise', label: 'Noise', min: 0, max: 100, fmt: x => x + '%', info: 'How much goes through the fuzz: the viola, the organ, then both guitars; and how wild the jams get as they build (bent howling notes, clusters, the strobe).' },
      { type: 'range', key: 'drone', label: 'Drone', min: 0, max: 100, fmt: x => x + '%', info: 'How much the viola holds its drone (root and fifth, sawed for two bars at a time) under the songs, as John Cale did after playing in La Monte Young\'s Theatre of Eternal Music.' },
    ],
    onControl(key, value, kit, settings) { drive(kit, settings); },
    onStep: (r, t, d, kit) => { if (window.VoiceStudio) window.VoiceStudio.onStep(r, t, d, kit); },
    describe: s => `${ERAS[s.era].name}: ${s.piece === 'auto' ? 'drones, pounders, ballads and jams' : KINDS[s.piece].name.toLowerCase()}.`,
    draw,
  });
  window.VelvetScore = VelvetScore;
  window.VelvetLab = { ERAS, KINDS, LIGHT };
})();
