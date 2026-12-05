/* AlgoEno: Brian Eno's ways of making music that makes itself, one album at a time. Pick an album and the player runs
   that album's system with its kind of instruments: loops of different lengths drifting in and out of phase, a tape echo
   that turns two short phrases into a slowly changing texture, a piano left to ring in a long echo, drones and landscapes,
   a single line wandering a mode, bells whose loops mutate. Each system is Eno's idea; the notes it plays are chosen by
   rule from the seed (no melody is taken from the records). A step is a quarter of a second at normal pace. */
(function () {
  'use strict';
  const { rng } = window.Proc;
  const MODES = { ionian: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
    mixolydian: [0, 2, 4, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], pentatonic: [0, 2, 4, 7, 9] };
  const NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const PRIMES = [23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113, 127, 131, 137, 139, 149, 151, 157, 163, 167, 173, 179];
  const fold = (m, r) => { while (m < r[0]) m += 12; while (m > r[1]) m -= 12; return m; };
  const deg = (root, mode, d) => { const sc = MODES[mode], n = sc.length; return root + sc[((d % n) + n) % n] + 12 * Math.floor(d / n); };
  const ALBUMS = {
    discreet: { title: 'Discreet Music', year: 1975, info: 'Two short melodic phrases of different lengths, played on a soft synthesizer into a long tape echo, so that what you hear is the phrases and all their echoes overlapping, changing slowly as the loops slip against each other and the tone is gently filtered. Eno set it going and, as he wrote, let it play itself.' },
    evening: { title: 'Evening Star (Fripp & Eno)', year: 1975, info: 'Frippertronics: single guitar notes swelled in with a volume pedal and fed into two tape recorders a few seconds apart, so each note returns again and again, fading, while new notes are layered over it. A soft drone sits beneath.' },
    airports: { title: 'Music for Airports', year: 1978, info: 'Ambient 1. Single sung notes and short piano phrases, each on its own tape loop of a different length (between about 17 and 35 seconds here). Because the lengths share no common measure, the notes meet in ever-new combinations and the music never repeats. Recorded voices and piano.' },
    films: { title: 'Music for Films', year: 1978, info: 'Short scenes for films that don\'t exist: each a minute or so long, with its own instruments, mode and mood (bowed strings and bells, a marimba ostinato over a drone, a lone piano, a choir and a tam-tam, a soft synthesizer), then the next.' },
    plateaux: { title: 'The Plateaux of Mirror (with Harold Budd)', year: 1980, info: 'Ambient 2. Slow, rolled piano chords with added sixths, sevenths and ninths, and short melodic fragments high up, all ringing on into a long echo and reverb (Eno\'s treatment of Harold Budd\'s soft-pedal piano), over the faintest pad.' },
    onland: { title: 'On Land', year: 1982, info: 'Ambient 4. Music as a place: low drones that shift by a step now and then, landscape sounds (wind, rain, insects, water, a distant rumble), a tam-tam, a few far-off bells and a low bowed note.' },
    apollo: { title: 'Apollo: Atmospheres and Soundtracks', year: 1983, info: 'Slow swelling synthesizer chords in a major key, a pedal-steel line (here an electric guitar faded in with a volume pedal and sliding into its notes, as Daniel Lanois played it) and a soft low root.' },
    thursday: { title: 'Thursday Afternoon', year: 1985, info: 'Seven soft keyboard and bell notes on loops of different lengths, over a pad that changes chord only every minute: a very slow, transparent version of the Airports idea, made for an hour of listening.' },
    neroli: { title: 'Neroli', year: 1993, info: '"Thinking music": a single line wandering slowly through the Phrygian mode, one note at a time with long silences, each note left to ring in a soft echo.' },
    lux: { title: 'Lux', year: 2012, info: 'Piano notes falling slowly over held string notes (violin and cello), the harmony moving to a new key every forty seconds or so, as in the twelve sections of the piece written for a gallery.' },
    reflection: { title: 'Reflection', year: 2017, info: 'Generative bells: eight loops of glockenspiel, vibraphone, electric piano and piano notes of different lengths, whose notes mutate by a step now and then, the whole mode sinking slowly over a low pad, as in the software that plays the album differently every time.' },
  };
  const ROLE = {
    voice: ['cello', 'violin', 'guitar', 'piano'], piano: ['piano', 'rhodes', 'vibes'], keys: ['rhodes', 'vibes', 'piano', 'glock'], soft: ['soft', 'pad', 'rhodes', 'vibes'],
    guitar: ['guitar', 'soft', 'violin', 'cello'], pad: ['pad', 'strings', 'organ', 'cello'], drone: ['drone', 'pad', 'cello', 'organ'], land: ['land'], gong: ['gong'],
    bell: ['glock', 'vibes', 'rhodes', 'marimba', 'piano'], mallet: ['marimba', 'vibes', 'glock', 'piano'], cello: ['cello', 'drone', 'pad'], violin: ['violin', 'pad', 'strings', 'flute'],
  };

  class EnoScore {
    constructor(seed) { this.seed = seed; this.R = rng(seed ^ 0xe40); this.step = 0; this.A = null; this.ctl = { album: 'airports', pace: 100, density: 60, space: true, evolve: 40, ens: [] }; }
    stepSec() { return 0.25 * 100 / Math.max(25, this.ctl.pace); }
    pick(role) { const ens = this.ctl.ens || []; return ROLE[role].find(x => ens.includes(x)) || null; }
    put(notes, role, m, len, vel, part, off, shape, pan) { const i = this.pick(role); if (!i) return null; const r = window.Proc.INSTRUMENTS[i].range; notes.push([i, fold(Math.round(m), r), len, vel, part, off || 0, pan === undefined ? null : pan, shape]); return i; }
    primes(n, lo, hi) { const R = this.R, c = PRIMES.filter(p => p >= lo && p <= hi), out = []; while (out.length < n && c.length) out.push(c.splice(Math.floor(R() * c.length), 1)[0]); return out; }
    advance() {
      const c = this.ctl;
      if (!this.A || this.A.id !== c.album) this.build(c.album);
      const notes = [], A = this.A, k = A.k;
      A.run(k, notes);
      A.k++; this.step++;
      return { step: this.step - 1, notes, view: { album: c.album, title: ALBUMS[c.album].title, year: ALBUMS[c.album].year, k, loops: A.loops || null, key: NAME[((A.key % 12) + 12) % 12] + (A.mode ? ' ' + A.mode : ''), scene: A.scene || '' } };
    }
    build(id) {
      const R = this.R, self = this, dens = () => this.ctl.density / 100, evo = () => this.ctl.evolve / 100;
      const key = [0, 2, 3, 5, 7, 8, 10][Math.floor(R() * 7)];
      const A = this.A = { id, k: 0, key, mode: null };
      // a set of notes, each on its own loop of a prime length: the Airports system
      const loopSet = (n, lo, hi, pitches, role, len, vel, shape) => pitches.slice(0, n).map((m, i) => ({ m, p: this.primes(1, lo, hi)[0] || lo + i * 7, ph: Math.floor(R() * Math.min(hi, 48)), role, len, vel: vel * (0.85 + 0.3 * R()), shape }));
      if (id === 'airports') {
        A.mode = 'ionian';
        const vp = [0, 2, 4, 7, 9, 11, 14].map(d => fold(key + 48 + MODES.ionian[d % 7] + 12 * Math.floor(d / 7), [50, 77]));
        const pp = [[0, 2, 4], [4, 7], [9, 7, 4, 2], [11, 9]].map(ph => ph.map(d => fold(deg(key + 60, 'ionian', d), [60, 86])));
        A.loops = loopSet(7, 67, 139, vp, 'voice', 18, 0.92, 'swell').concat(pp.map((ph, i) => ({ phrase: ph, m: ph[0], p: this.primes(1, 89, 179)[0], ph: Math.floor(i * 23 + R() * 40), role: 'piano', len: 8, vel: 0.75 })));
        A.run = (k, notes) => {
          const n = Math.round(3 + 4 * dens());
          A.loops.forEach((L, i) => {
            if ((k - L.ph) % L.p !== 0 || k < L.ph) return;
            if (L.role === 'voice' && i >= n) return;
            if (L.phrase) { L.phrase.forEach((m, j) => this.put(notes, 'piano', m, L.len, L.vel * (j ? 0.85 : 1), 'piano', j * (1.2 + 0.6 * R()))); }
            else { this.put(notes, 'voice', L.m, L.len, L.vel, 'voice', 0, 'swell'); if (R() < evo() * 0.06) { L.m = fold(L.m + (R() < 0.5 ? 2 : -1), [50, 77]); } }
          });
        };
      } else if (id === 'discreet') {
        A.mode = 'pentatonic';
        const mk = n => { let d = Math.floor(R() * 5); const out = []; for (let i = 0; i < n; i++) { out.push([deg(key + 60, 'pentatonic', d), i * (2 + Math.floor(R() * 3)), 4 + Math.floor(R() * 4)]); d += [-1, 1, 1, 2, -2][Math.floor(R() * 5)]; } return out; };
        A.loops = [{ phrase: mk(4), p: 28 + Math.floor(R() * 6), ph: 0, role: 'soft', vel: 0.42 }, { phrase: mk(3), p: 39 + Math.floor(R() * 8), ph: 6, role: 'soft', vel: 0.38 }, { phrase: mk(3).map(([m, o, l]) => [m - 12, o, l]), p: 53 + Math.floor(R() * 8), ph: 14, role: 'soft', vel: 0.32 }];
        A.loops.forEach(L => { L.m = L.phrase[0][0]; });
        A.run = (k, notes) => {
          const tone = 0.75 + 0.25 * Math.sin(k / 160);                 // the slowly changing EQ
          A.loops.forEach((L, i) => { if (i === 2 && dens() < 0.6) return; if (k >= L.ph && (k - L.ph) % L.p === 0) for (const [m, o, l] of L.phrase) this.put(notes, 'soft', m, l, L.vel * tone, 'phrase', o); });
        };
      } else if (id === 'evening') {
        A.mode = 'dorian'; A.next = 4;
        A.run = (k, notes) => {
          if (k % 96 === 0) this.put(notes, 'drone', key + 36, 24 * 1.0, 0.45, 'drone', 0);
          if (k >= A.next) { const m = deg(key + 60, 'dorian', Math.floor(R() * 9) - 2); this.put(notes, 'guitar', m, 12 + Math.floor(R() * 16), 0.55 + 0.25 * R(), 'guitar', 0, R() < 0.3 ? 'slide' : 'swell'); A.next = k + Math.round((10 + R() * 30) * (1.4 - dens())); }
        };
      } else if (id === 'films') {
        A.next = 0;
        const scenes = ['bowed', 'mallets', 'piano', 'choral', 'synth'];
        A.run = (k, notes) => {
          if (k >= A.next) { A.scene = scenes[Math.floor(R() * scenes.length)]; A.key = [0, 2, 3, 5, 7, 8, 10][Math.floor(R() * 7)]; A.mode = ['dorian', 'aeolian', 'lydian', 'phrygian', 'ionian'][Math.floor(R() * 5)]; A.start = k; A.next = k + 140 + Math.floor(R() * 90); A.ost = [0, 2, 4, 1].map(() => Math.floor(R() * 7)); }
          const t = k - A.start, r = A.key + 48, M = A.mode;
          if (A.scene === 'bowed') { if (t % 28 === 0) this.put(notes, 'cello', deg(r - 12, M, [0, 4, 3, 0][Math.floor(t / 28) % 4]), 26, 0.62, 'cello', 0, 'swell'); if (R() < 0.05 * (0.5 + dens())) this.put(notes, 'bell', deg(r + 24, M, Math.floor(R() * 7)), 4, 0.42, 'bell'); }
          else if (A.scene === 'mallets') { if (t % 2 === 0) this.put(notes, 'mallet', deg(r + 12, M, A.ost[(t / 2) % 4]), 1.5, 0.4 + 0.1 * (t % 8 === 0), 'mallet'); if (t % 64 === 0) this.put(notes, 'drone', r - 12, 64, 0.4, 'drone'); }
          else if (A.scene === 'piano') { if (R() < 0.12 * (0.5 + dens())) this.put(notes, 'piano', deg(r + 12, M, Math.floor(R() * 9)), 10, 0.5 + 0.2 * R(), 'piano'); if (t % 80 === 0) for (const d of [0, 2, 4]) this.put(notes, 'pad', deg(r, M, d), 78, 0.4, 'pad'); }
          else if (A.scene === 'choral') { if (t % 36 === 0) for (const d of [0, 4, 9]) this.put(notes, 'voice', deg(r, M, d), 30, 0.45, 'voice', 0, 'swell'); if (t === 4 || R() < 0.008) this.put(notes, 'gong', 52, 8, 0.35 + 0.3 * R(), 'gong'); }
          else { if (t % 6 === 0 && R() < 0.6 + 0.3 * dens()) this.put(notes, 'soft', deg(r + 12, M, [0, 2, 4, 6, 4, 2][Math.floor(t / 6) % 6] + (Math.floor(t / 36) % 2)), 5, 0.45, 'soft'); if (t % 72 === 0) this.put(notes, 'drone', r - 12, 72, 0.35, 'drone'); }
        };
      } else if (id === 'plateaux') {
        A.mode = 'lydian'; A.next = 0; A.prog = [0, 3, 2, 5, 1, 4]; A.ci = 0;
        A.run = (k, notes) => {
          if (k >= A.next) {
            const d = A.prog[A.ci++ % A.prog.length], ch = [0, 2, 4, 6, 8].map(x => deg(key + 48, 'lydian', d + x)).filter((x, i) => i !== 1 || R() < 0.5);
            ch.forEach((m, i) => this.put(notes, 'piano', m, 14, 0.38 + 0.08 * R(), 'chord', i * (0.25 + 0.3 * R())));
            this.put(notes, 'pad', deg(key + 48, 'lydian', d), 26, 0.25, 'pad', 0);
            A.next = k + 18 + Math.floor(R() * 14 * (1.6 - dens()));
            if (R() < 0.55 + 0.3 * dens()) { let dd = d + 7 + Math.floor(R() * 5); const n = 2 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { this.put(notes, 'piano', deg(key + 60, 'lydian', dd), 8, 0.32 + 0.1 * R(), 'melody', 6 + i * (1.5 + R() * 2)); dd += R() < 0.6 ? -1 : 1; } }
          }
        };
      } else if (id === 'onland') {
        A.mode = 'aeolian'; A.bass = 0; A.nd = 0;
        A.run = (k, notes) => {
          if (k >= A.nd) { A.bass = [0, -2, -4, 0, 3, -2][Math.floor(R() * 6)]; for (const iv of [0, 7]) this.put(notes, 'drone', key + 31 + A.bass + iv, 120, 0.45, 'drone', 0); A.nd = k + 100 + Math.floor(R() * 80); }
          const d = 0.4 + dens();
          if (R() < 0.012 * d) this.put(notes, 'land', 1, 30 + Math.floor(R() * 40), 0.5 + 0.4 * R(), 'wind');
          if (R() < 0.004 * d) this.put(notes, 'land', 2, 60 + Math.floor(R() * 80), 0.5, 'rain');
          if (R() < 0.01 * d) this.put(notes, 'land', 3, 12 + Math.floor(R() * 30), 0.4 + 0.4 * R(), 'insects');
          if (R() < 0.03 * d) this.put(notes, 'land', 4, 1, 0.3 + 0.5 * R(), 'drops');
          if (R() < 0.004 * d) this.put(notes, 'land', 5, 40 + Math.floor(R() * 40), 0.6, 'rumble');
          if (R() < 0.004) this.put(notes, 'gong', R() < 0.6 ? 52 : 57, 8, 0.25 + 0.3 * R(), 'gong');
          if (R() < 0.01 * d) this.put(notes, 'bell', deg(key + 72, 'aeolian', Math.floor(R() * 7)), 6, 0.18 + 0.15 * R(), 'bell');
          if (R() < 0.006 * d) this.put(notes, 'cello', key + 36 + A.bass, 24, 0.4, 'cello', 0, 'swell');
        };
      } else if (id === 'apollo') {
        A.mode = 'ionian'; A.prog = [[0, 3, 5, 4], [0, 2, 3, 0], [0, 5, 3, 4], [0, 4, 5, 3]][Math.floor(R() * 4)]; A.next = 12;
        A.run = (k, notes) => {
          const ci = Math.floor(k / 40) % A.prog.length, d = A.prog[ci];
          if (k % 40 === 0) { for (const x of [0, 2, 4, 7]) this.put(notes, 'pad', deg(key + 48, 'ionian', d + x), 40, 0.3, 'pad', 0); this.put(notes, 'drone', deg(key + 36, 'ionian', d), 40, 0.35, 'bass', 0); }
          if (k >= A.next) { let dd = d + 7 + Math.floor(R() * 4); const n = 1 + Math.floor(R() * 3); let off = 0;
            for (let i = 0; i < n; i++) { const len = 6 + Math.floor(R() * 10); this.put(notes, 'guitar', deg(key + 60, 'ionian', dd), len, 0.5 + 0.2 * R(), 'steel', off, i === 0 || R() < 0.5 ? 'slide' : 'swell'); off += len * 0.8; dd += [-1, 1, 2, -2][Math.floor(R() * 4)]; }
            A.next = k + Math.round(off + 8 + R() * 30 * (1.5 - dens())); }
        };
      } else if (id === 'thursday') {
        A.mode = 'ionian';
        const pitches = [0, 4, 7, 9, 11, 14, 16].map(d => deg(key + 60, 'ionian', d));
        A.loops = pitches.map((m, i) => ({ m, p: this.primes(1, 37, 113)[0], ph: Math.floor(R() * 60), role: i % 3 === 0 ? 'bell' : 'keys', len: 10, vel: 0.45 + 0.12 * R() }));
        A.run = (k, notes) => {
          if (k % 240 === 0) { const d = Math.floor(k / 240) % 2 ? 3 : 0; for (const x of [0, 2, 4]) this.put(notes, 'pad', deg(key + 48, 'ionian', d + x), 238, 0.3, 'pad'); }
          const n = Math.round(3 + 4 * dens());
          A.loops.forEach((L, i) => { if (i < n && k >= L.ph && (k - L.ph) % L.p === 0) this.put(notes, L.role, L.m, L.len, L.vel, L.role); });
        };
      } else if (id === 'neroli') {
        A.mode = 'phrygian'; A.d = 7; A.next = 2;
        A.run = (k, notes) => {
          if (k >= A.next) { A.d += [-2, -1, -1, 1, 1, 2, 3, -3, 0][Math.floor(R() * 9)]; A.d = Math.max(0, Math.min(13, A.d));
            this.put(notes, 'keys', deg(key + 57, 'phrygian', A.d), 8 + Math.floor(R() * 6), 0.35 + 0.15 * R(), 'line');
            A.next = k + Math.round((6 + R() * 22) * (1.5 - 0.8 * dens())); }
        };
      } else if (id === 'lux') {
        A.mode = 'ionian'; A.sk = key; A.nextP = 0;
        A.run = (k, notes) => {
          if (k % 160 === 0) { if (k) A.sk = (A.sk + (R() < 0.5 ? 5 : 10)) % 12; A.key = A.sk;
            const ch = [0, 4, 7, 11].map(iv => A.sk + iv); this.put(notes, 'cello', ch[0] + 36, 60, 0.55, 'cello', 0, 'swell'); this.put(notes, 'violin', ch[2] + 72, 50, 0.45, 'violin', 8, 'swell'); }
          if (k % 160 === 80) { this.put(notes, 'cello', A.sk + 43, 60, 0.5, 'cello', 0, 'swell'); this.put(notes, 'violin', A.sk + 76, 50, 0.42, 'violin', 6, 'swell'); }
          if (k >= A.nextP) { const d = Math.floor(R() * 10); this.put(notes, 'piano', deg(A.sk + 60, 'ionian', d - (R() < 0.5 ? 0 : 7)), 10, 0.45 + 0.15 * R(), 'piano'); if (R() < 0.25) this.put(notes, 'piano', deg(A.sk + 60, 'ionian', d - 2), 10, 0.25, 'piano', 0.5); A.nextP = k + Math.round((4 + R() * 10) * (1.5 - dens())); }
        };
      } else {                                                                   // reflection
        A.mode = 'dorian'; A.base = key + 60;
        const roles = ['bell', 'keys', 'piano', 'bell', 'mallet', 'keys', 'piano', 'bell'];
        A.loops = roles.map((role, i) => ({ d: Math.floor(R() * 10) - 2, p: this.primes(1, 23, 79)[0], ph: Math.floor(R() * 40), role, len: 6 + Math.floor(R() * 6), vel: 0.48 + 0.15 * R() }));
        A.loops.forEach(L => { L.m = deg(A.base, 'dorian', L.d); });
        A.run = (k, notes) => {
          if (k > 0 && k % 480 === 0) { A.base -= 2; A.key = A.base; if (A.base < key + 52) A.base += 12; }   // the whole mode sinks a step
          if (k % 200 === 0) this.put(notes, 'pad', A.base - 24, 198, 0.28, 'pad');
          const n = Math.round(3 + 5 * dens());
          A.loops.forEach((L, i) => {
            if (i >= n || k < L.ph || (k - L.ph) % L.p !== 0) return;
            if (R() < evo() * 0.15) L.d += R() < 0.5 ? 1 : -1;              // a mutation: the loop's note moves a step
            L.m = deg(A.base, 'dorian', L.d); this.put(notes, L.role, L.m, L.len, L.vel, L.role);
          });
        };
      }
    }
  }

  // ── the picture: soft fields of colour, one for each note, fading; loops drawn as rings with their playheads ──
  const HUE = pc => (pc * 7 % 12) * 30;           // the circle of fifths around the colour wheel
  const BG = { discreet: [215, 30], evening: [20, 35], airports: [200, 18], films: [260, 20], plateaux: [190, 22], onland: [140, 18], apollo: [230, 35], thursday: [45, 22], neroli: [300, 18], lux: [35, 25], reflection: [180, 30] };
  function draw(cx, W, H, s) {
    const at = s.at, v = at && at.view, sc = W / 1000, now = s.now;
    const bg = v ? BG[v.album] : [210, 20];
    const g = cx.createLinearGradient(0, 0, W, H); g.addColorStop(0, `hsl(${bg[0]} ${bg[1]}% 7%)`); g.addColorStop(1, `hsl(${(bg[0] + 40) % 360} ${bg[1]}% 12%)`); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    if (!v) { cx.fillStyle = 'rgba(255,255,255,.55)'; cx.font = `${Math.round(18 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H / 2); return; }
    cx.globalCompositeOperation = 'lighter';
    for (const e of s.timeline) { if (e.t < now - 14 || e.t > now + 0.05) continue;
      for (const n of e.notes) { const t = e.t + (n[5] || 0) * e.d; if (t > now) continue; const age = now - t, life = Math.max(4, n[2] * e.d + 3), a = Math.max(0, 1 - age / life);
        if (a <= 0) continue;
        const pc = ((n[1] % 12) + 12) % 12, x = W * (0.08 + 0.84 * (((pc * 5) % 12) / 11)), y = H * (0.92 - 0.8 * Math.min(1, Math.max(0, (n[1] - 24) / 80))), r = (40 + 110 * n[3]) * sc * (0.6 + 0.6 * Math.min(1, age / 2));
        const rg = cx.createRadialGradient(x, y, 0, x, y, r); const hue = n[0] === 'land' ? 120 + n[1] * 20 : HUE(pc);
        rg.addColorStop(0, `hsla(${hue} 70% 60% / ${0.32 * a * (0.4 + n[3])})`); rg.addColorStop(1, `hsla(${hue} 70% 50% / 0)`); cx.fillStyle = rg; cx.fillRect(x - r, y - r, 2 * r, 2 * r); } }
    cx.globalCompositeOperation = 'source-over';
    if (v.loops) {                                    // each loop a ring; its length is its circumference, its dot the playhead
      const cxm = W * 0.5, cym = H * 0.52, maxP = Math.max(...v.loops.map(L => L.p)), k = v.k + (at.d ? Math.min(1, (now - at.t) / at.d) : 0);
      v.loops.forEach((L, i) => { const r = (40 + 190 * (L.p / maxP)) * sc, ang = ((k - L.ph) / L.p) * Math.PI * 2 - Math.PI / 2, near = ((k - L.ph) % L.p + L.p) % L.p;
        cx.strokeStyle = 'rgba(255,255,255,.10)'; cx.lineWidth = 1; cx.beginPath(); cx.arc(cxm, cym, r, 0, 7); cx.stroke();
        const flash = near < 3 ? 1 - near / 3 : 0; cx.fillStyle = `hsla(${HUE(((L.m % 12) + 12) % 12)} 70% ${60 + 25 * flash}% / ${0.5 + 0.5 * flash})`;
        cx.beginPath(); cx.arc(cxm + Math.cos(ang) * r, cym + Math.sin(ang) * r, (3 + 5 * flash) * sc, 0, 7); cx.fill(); });
    }
    cx.textAlign = 'left'; cx.fillStyle = 'rgba(255,255,255,.75)'; cx.font = `italic ${Math.round(16 * sc)}px "IBM Plex Serif", Georgia, serif`; cx.fillText(`${v.title}, ${v.year}`, 24 * sc, H - 44 * sc);
    cx.fillStyle = 'rgba(255,255,255,.45)'; cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${v.key}${v.scene ? ' · scene: ' + v.scene : ''} · ${Math.floor(v.k / 240)}:${String(Math.floor(v.k / 4) % 60).padStart(2, '0')}`, 24 * sc, H - 24 * sc);
  }

  const INSTS = ['piano', 'rhodes', 'vibes', 'marimba', 'glock', 'guitar', 'violin', 'cello', 'soft', 'pad', 'drone', 'land', 'gong'];
  const ECHO = { discreet: [['soft', 3.6, 0.62]], evening: [['guitar', 4.4, 0.72]], plateaux: [['piano', 1.7, 0.45]], neroli: [['rhodes', 1.3, 0.4], ['vibes', 1.3, 0.4]], apollo: [['guitar', 1.1, 0.35]], airports: [['piano', 2.3, 0.3]], reflection: [['glock', 1.9, 0.35], ['vibes', 1.9, 0.35]], lux: [['piano', 2.1, 0.3]] };
  window.Proc.engine({
    onStep: (r, t, d, kit) => { if (window.VoiceStudio) window.VoiceStudio.onStep(r, t, d, kit); },
    name: 'algoeno', Score: EnoScore, seed: 1978, instruments: INSTS,
    lead: { parts: ['phrase', 'guitar', 'melody', 'steel', 'line', 'voice'], note: 'each album\'s melodic voice: phrases, guitar, melody, pedal steel, the single line, the sung notes' },
    defaults: { album: 'airports', pace: 100, density: 60, space: true, evolve: 40, ens: INSTS.slice(), vol: {} },
    controls: [
      { type: 'select', key: 'album', label: 'Album', options: Object.entries(ALBUMS).map(([k, a]) => [k, `${a.title} (${a.year})`]),
        info: 'Which album\'s system plays, with that album\'s kind of instruments. Each runs for as long as you let it and never repeats. The description under the picture says what the system is.\n\n' + Object.values(ALBUMS).map(a => `${a.title} (${a.year}): ${a.info}`).join('\n\n') },
      { type: 'range', key: 'pace', label: 'Pace', min: 50, max: 150, fmt: x => x + '%', info: 'How fast the system runs: loop lengths, gaps and note lengths all scale with it. 100% is the normal speed (four steps a second).' },
      { type: 'range', key: 'density', label: 'Density', min: 0, max: 100, fmt: x => x < 34 ? 'sparse' : x < 67 ? 'open' : 'full', info: 'How much happens: how many loops sound, how often notes, scenes and landscape sounds arrive. Eno\'s ambient music is mostly at the sparse end.' },
      { type: 'range', key: 'evolve', label: 'Evolve', min: 0, max: 100, fmt: x => x + '%', info: 'How readily the systems that allow it change themselves: in Music for Airports a sung note may move by a step when its loop comes round; in Reflection a bell\'s note may step up or down. At 0 nothing mutates and the loops only drift in and out of phase.' },
      { type: 'check', key: 'space', label: 'Echo', text: 'The album\'s tape echo', info: 'The echo each album uses: Discreet Music\'s long tape delay that turns two phrases into a slowly changing texture, the two-recorder loop of Frippertronics, the long echo on the piano of The Plateaux of Mirror, the softer echoes on Neroli, Apollo and Reflection.' },
    ],
    onControl(key, value, kit, settings) {
      if (!kit || !['album', 'space', 'pace', 'ens'].includes(key)) return;
      const want = settings.space ? (ECHO[settings.album] || []) : [], k = 100 / settings.pace;
      for (const n of ['soft', 'guitar', 'piano', 'rhodes', 'vibes', 'glock']) { const e = want.find(w => w[0] === n); kit.echo(n, !!e, e ? Math.min(10, e[1] * k) : 1, e ? e[2] : 0.38); }
    },
    gain: 1.6,
    describe: s => ALBUMS[s.album].info,
    draw,
  });
  window.EnoScore = EnoScore;
})();
