/* Rhythm: the four drum machines' patterns and the clock arithmetic that places their hits, shared by the Rhythm page
   (Soundstroll /rhythm) and by every player page, where a machine added to the band plays a pattern in time with the piece.

   A pattern: { name, machine, bpm, swing, res, tracks: [{ v, steps, tune }] }
   - machine: dm909 | dmlinn | dmdmx | dmmpc (core.js INSTRUMENTS)
   - res: steps per beat (4 = sixteenths, 3 = triplet eighths)
   - swing: where the second step of each pair falls, as a fraction of the pair (0.5 straight, 0.66 a triplet shuffle);
     the MPC60 and Linn machines counted swing this way, 50% to 75%
   - track.v: the pad (General MIDI drum number); track.steps: one character per step, and its length is the track's own
     loop, so tracks of different lengths drift against each other (polymeter):
       .  rest     x  hit     X  accent     o  ghost (soft)     r  roll of 2     R  roll of 3     ?  hit half the time
   - track.tune: semitones (the machine plays the pad's recording faster or slower)
   Hits are worked out from beat positions alone, and chance steps from a hash of the step's place, so a pattern always
   plays the same way: replaying a saved performance gives the same drums. */
(function () {
  'use strict';
  const VEL = { x: 0.72, X: 1, o: 0.36, r: 0.66, R: 0.62, '?': 0.66 };
  const PADS = { 35: 'Kick 2', 36: 'Kick', 37: 'Rim', 38: 'Snare', 39: 'Clap', 40: 'Snare 2', 41: 'Low tom', 42: 'Closed hat', 43: 'Tom', 44: 'Pedal hat',
    45: 'Mid tom', 46: 'Open hat', 47: 'Tom', 48: 'High tom', 49: 'Crash', 50: 'High tom', 51: 'Ride', 53: 'Ride bell', 54: 'Tambourine', 56: 'Cowbell', 62: 'Conga mute',
    63: 'Conga', 64: 'Low conga', 67: 'Agogo', 69: 'Cabasa', 70: 'Shaker' };
  const MACHINES = {
    dm909: { name: 'TR-909 style', year: 1983, about: 'Roland\'s hybrid: analog kick, snare and toms, sampled cymbals. The backbone of house, techno and acid.' },
    dmlinn: { name: 'LinnDrum', year: 1982, about: 'Roger Linn\'s sample machine, after his LM-1 of 1980: real drums on chips, the sound of 1980s pop and funk, Prince\'s machine.' },
    dmdmx: { name: 'DMX style', year: 1981, about: 'Oberheim\'s sample machine: 8-bit drums with rolls and flams built in. Early hip-hop and electro were made on it.' },
    dmmpc: { name: 'MPC60 style', year: 1988, about: 'Akai\'s sampler-sequencer, designed with Roger Linn: 16 pads, 12-bit sound and a swing that defined how beats feel.' },
  };
  const P = (name, bpm, swing, tracks, res) => ({ name, bpm, swing, res: res || 4, tracks: tracks.map(([v, steps, tune]) => ({ v, steps, tune: tune || 0 })) });
  const PRESETS = {
    dm909: [
      P('Warehouse house', 124, 0.54, [[36, 'x...x...x...x...'], [39, '....x.......x...'], [42, 'x.x.x.x.x.x.x.x.'], [46, '..x...x...x...x.'], [51, '................']]),
      P('Acid techno', 132, 0.5, [[36, 'X...x...X...x...'], [37, '..x..x....x..x..'], [42, 'xXxxxXxxxXxxxXxx'], [46, '..x...x...x...x.'], [39, '....x.......x...']]),
      P('Detroit broken', 128, 0.52, [[36, 'x......x..x.....'], [38, '....x.......x..o'], [42, 'x.xxx.xxx.xxx.xx'], [41, 'x..x..x..x..'], [49, 'x...............................']]),
      P('Three against four', 126, 0.5, [[36, 'x...x...x...x...'], [42, 'x.xx.xx.xx.x'], [37, '..x.....x.'], [39, '....x.......x...'], [46, '..x...x...x...x.']]),
      P('Two-step garage', 132, 0.62, [[36, 'x.....x...x.....'], [38, '....x.......x...'], [42, '..x...x.o.x...x.'], [37, '.......x.....x..'], [46, '......x.........']]),
      P('Footwork', 160, 0.5, [[36, 'x..x..x...x..x..'], [39, '....x.......x...'], [42, 'x.r.x.r.x.R.x.r.'], [41, '.........x..x...']]),
      P('Gqom', 120, 0.5, [[36, 'x..x..x...x.....'], [45, '...x....x..x..x.'], [37, '..x...x...x...x.'], [42, 'x.x.x.x.x.x.x.x.']]),
      P('Euclid 5 · 7 · 3', 122, 0.5, [[36, 'x..x..x..x..x...'], [42, 'x.xx.x.xx.x.x.x.'], [39, '....x.....x.....'], [48, 'x..x..x..x..x.']]),
    ],
    dmlinn: [
      P('Minneapolis funk', 118, 0.56, [[36, 'x.....x...x.....'], [38, '....x.......x...'], [39, '....x.......x...'], [42, 'XxxxXxxxXxxxXxxx'], [56, '..x.......x.....']]),
      P('Eighties pop', 116, 0.5, [[36, 'x.......x.x.....'], [38, '....X.......X...'], [42, 'x.x.x.x.x.x.x.x.'], [54, '....x.......x...'], [41, '..............xx']]),
      P('New jack swing', 104, 0.66, [[36, 'x..x..x...x..x..'], [38, '....x.......x...'], [42, 'x.xxx.xxx.xxx.xx'], [39, '....x.......x...']]),
      P('Linear funk', 100, 0.54, [[36, 'x.....x..x......'], [38, '....x..o.o..x...'], [42, '.x.x.x...x.x.x.x'], [63, '..x.......x...x.']]),
      P('Twelve-eight Afro-pop', 108, 0.5, [[36, 'x.....x.....'], [38, '...x.....x..'], [69, 'xxxxxxxxxxxx'], [56, 'x.x.xx.x.x.x'], [63, '..x.x...x.x.'], [64, '.......x....']], 3),
      P('Half-time ballad', 72, 0.5, [[36, 'x.........x.....'], [38, '........X.......'], [42, 'x.x.x.x.x.x.x.x.'], [69, 'xxxxxxxxxxxxxxxx']]),
      P('Conga workout', 112, 0.55, [[36, 'x...x...x...x...'], [63, 'x.xx..x.x.xx..x.'], [64, '...x.....x.x....'], [62, '..x...x...x...x.'], [54, 'x.x.x.x.x.x.x.x.']]),
    ],
    dmdmx: [
      P('Electro 1982', 128, 0.5, [[36, 'x.....x...x.....'], [39, '....x.......x...'], [42, 'x.x.x.x.x.x.x.x.'], [63, '..x..x..x..x.x..'], [48, '..............RR']]),
      P('Boom-bap 1986', 94, 0.58, [[36, 'x......x.x......'], [38, '....x.......x...'], [42, 'x.x.x.x.x.x.x.x.'], [46, '..............x.']]),
      P('Miami bass', 130, 0.5, [[36, 'x..x..x.x..x....'], [38, '....x.......x...'], [42, 'xxxxxxxxxxxxxxxx'], [39, '....x.......x...']]),
      P('Go-go swing', 100, 0.6, [[36, 'x..x....x..x....'], [38, '....x..o....x..o'], [63, 'x.xx..x.x.xx..x.'], [64, '...x.......x....'], [42, 'x.x.x.x.x.x.x.x.']]),
      P('Dancehall', 96, 0.52, [[36, 'x...x...x...x...'], [38, '...x..x....x..x.'], [42, 'x.x.x.x.x.x.x.x.'], [37, 'x..x..x.x..x..x.']]),
      P('Freestyle', 118, 0.5, [[36, 'x...x...x...x...'], [38, '....x..x....x...'], [63, 'x..x..x...x..x..'], [42, 'xxxxxxxxxxxxxxxx'], [70, '..x...x...x...x.']]),
      P('Rolls and flams', 110, 0.5, [[36, 'x.......x.x.....'], [38, '....x.....r.x...'], [48, '............R.R.'], [45, '..............RR'], [42, 'x.x.x.x.x.x.x.x.']]),
    ],
    dmmpc: [
      P('Dilla drift', 88, 0.64, [[36, 'x......x..x..?..'], [38, '....x.......x...'], [42, 'x.xox.x.xox.x.xo'], [37, '.......o.....o..']]),
      P('Boom-bap \u201993', 92, 0.62, [[36, 'x.......x.x.....'], [38, '....X.......X...'], [42, 'x.x.x.x.x.x.x.x.'], [46, '......x.........']]),
      P('Jungle chop', 170, 0.5, [[36, 'x.........x.....'], [38, '....x..o.o..x.o.'], [51, 'x.x.x.x.x.x.x.x.'], [42, '..x...x...x...x.']]),
      P('Broken beat', 120, 0.56, [[36, 'x..x......x..x..'], [38, '....x..o.....x..'], [42, 'x.xxx.xx.xx.x.xx'], [63, '..x.....x..x....']]),
      P('Afrobeat', 108, 0.54, [[36, 'x...x.x...x...x.'], [38, '....x..x.x..x...'], [42, 'xxxxxxxxxxxxxxxx'], [63, '..x.x...x.x..x..'], [67, 'x.x.xx.x.x.xx.x.']]),
      P('Dembow', 96, 0.5, [[36, 'x...x...x...x...'], [38, '...x..x....x..x.'], [42, 'x.x.x.x.x.x.x.x.'], [70, 'xxxxxxxxxxxxxxxx']]),
      P('Trap rolls', 140, 0.5, [[36, 'x......x..x.....'], [38, '........X.......'], [42, 'x.x.r.x.x.x.R.x.'], [46, '..............x.']]),
      P('Lopsided seven', 112, 0.58, [[36, 'x.....x...x...'], [38, '....x.....x...'], [42, 'x.x.x.x.x.x.x.'], [63, '..x...x..x....']]),
    ],
  };
  for (const [m, list] of Object.entries(PRESETS)) for (const p of list) p.machine = m;

  // Euclid: k hits spread as evenly as they will go over n steps, turned by r
  function euclid(k, n, r) { let s = ''; for (let i = 0; i < n; i++) s += (((i + (r || 0)) % n) * k) % n < k ? 'x' : '.'; return s; }
  const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  // a variation: ghost notes, a moved kick, a roll on the hats; seeded so the same seed gives the same variation
  function mutate(pat, seed) {
    const q = JSON.parse(JSON.stringify(pat)); let n = 0;
    for (const [ti, t] of q.tracks.entries()) {
      const a = t.steps.split(''), PAD = +t.v;
      for (let i = 0; i < a.length; i++) {
        const u = hash(seed, ti * 97 + i, 11);
        if ((PAD === 38 || PAD === 40) && a[i] === '.' && u < 0.12) { a[i] = 'o'; n++; }
        else if ((PAD === 42 || PAD === 44) && a[i] === 'x' && u < 0.1) { a[i] = 'r'; n++; }
        else if ((PAD === 35 || PAD === 36) && a[i] === '.' && i % 2 && u < 0.08) { a[i] = 'x'; n++; }
        else if ((PAD === 35 || PAD === 36) && a[i] === 'x' && i && u > 0.94) { a[i] = '.'; n++; }
      }
      t.steps = a.join('');
    }
    if (!n) q.tracks[0].steps = q.tracks[0].steps.replace(/\.(?=[^.]*$)/, 'o');
    return q;
  }

  // the hits that fall in [b0, b1) beats from the pattern's start: [{ beat, v, vel, tune, track }]
  function hits(pat, b0, b1, salt) {
    const res = pat.res || 4, sw = Math.max(0.5, Math.min(0.78, pat.swing || 0.5)), out = [];
    const k0 = Math.floor(b0 * res) - 1, k1 = Math.ceil(b1 * res) + 1;
    for (const [ti, t] of (pat.tracks || []).entries()) {
      const L = t.steps.length; if (!L || t.mute) continue;
      for (let k = k0; k <= k1; k++) {
        if (k < 0) continue;
        const c = t.steps[k % L]; if (c === '.' || c === undefined) continue;
        if (c === '?' && hash(salt || 0, ti * 1009 + k, 7) < 0.5) continue;
        let beat = k / res; if (res % 2 === 0 && k % 2) beat += (sw - 0.5) * 2 / res;   // swing: the off step of each pair, later
        const n = c === 'r' ? 2 : c === 'R' ? 3 : 1, step = 1 / res;
        for (let j = 0; j < n; j++) {
          const b = beat + j * step / n; if (b < b0 || b >= b1) continue;
          out.push({ beat: b, v: +t.v, vel: VEL[c] * (j ? 0.8 : 1), tune: t.tune || 0, track: ti, vox: t.vox ? { inst: t.vox, line: t.line || 0, at: t.at || 0, len: t.len || 0.5 } : undefined });
        }
      }
    }
    return out.sort((a, b) => a.beat - b.beat);
  }
  // A voice lane plays a slice of a singer's recorded line (a phrase instrument of proc/core.js) on its steps, like a
  // sampler's chop: { v: 200+, vox: 'lvhall', line, at (seconds into the line), len (beats) }. Its v is a lane id, not a pad.
  const VOXV = 200;
  // ── Expand for drums: ornaments on the beat, three steps, from the pattern's own lanes and the machine's pads ──
  //   1  ghost notes on the snare, hat fills between the hats, flams on accents
  //   2  + hat rolls, kick pickups into the beat, open-hat lifts, a crash at the top of each four-bar phrase, a tom fill on its last beat
  //   3  + a three-against-four layer (rim, cowbell or conga), snare anticipations, stuttered hats at the end of every second bar
  // The pattern underneath stays as written; choices come from a hash of the step, so it always plays the same way.
  const GROUP = { kick: [36, 35], snare: [38, 40, 39], hat: [42, 44], open: [46], crash: [49, 51], toms: [50, 48, 47, 45, 43, 41], poly: [37, 56, 63, 75, 70, 54] };
  function expand(pat, base, b0, b1, level, salt, pads) {
    level = Math.max(0, Math.min(3, level | 0)); if (!level) return base;
    const res = pat.res || 4, sw = Math.max(0.5, Math.min(0.78, pat.swing || 0.5)), have = new Set(pads && pads.length ? pads : (pat.tracks || []).map(t => +t.v));
    const lane = g => (pat.tracks || []).find(t => GROUP[g].includes(+t.v) && !t.mute), pad = g => { const l = lane(g); if (l) return +l.v; return GROUP[g].find(v => have.has(v)); };
    const at = (t, k) => t ? t.steps[k % t.steps.length] : '.', on = c => c && c !== '.';
    const when = k => { let b = k / res; if (res % 2 === 0 && k % 2) b += (sw - 0.5) * 2 / res; return b; };
    const out = base.slice(), add = (b, v, vel) => { if (v === undefined || !have.has(v) || b < b0 || b >= b1) return; out.push({ beat: b, v, vel: Math.min(1, vel), tune: 0, track: -1, x: 1 }); };
    const K = lane('kick'), S = lane('snare'), H = lane('hat'), sv = pad('snare'), hv = pad('hat'), kv = pad('kick'), ov = pad('open'), cv = pad('crash');
    const toms = GROUP.toms.filter(v => have.has(v)), pv = GROUP.poly.find(v => have.has(v) && !(pat.tracks || []).some(t => +t.v === v)) ?? GROUP.poly.find(v => have.has(v));
    const step = 1 / res, k0 = Math.max(0, Math.floor(b0 * res) - 1), k1 = Math.ceil(b1 * res) + 1, bar = 4, phrase = 16;
    for (let k = k0; k <= k1; k++) {
      const u = j => hash(salt * 7 + 101, k * 13 + j, 3), b = k / res, inPhrase = b % phrase, inBar = b % bar;
      // 1
      if (S && !on(at(S, k)) && k % 2 && u(1) < 0.2) add(when(k), sv, 0.26);
      if (H && !on(at(H, k)) && on(at(H, k - 1)) && on(at(H, k + 1)) && u(2) < 0.4) add(when(k), hv, 0.42);
      if (S && at(S, k) === 'X' && u(3) < 0.7) add(when(k) - step / 4, sv, 0.32);
      if (level < 2) continue;
      // 2
      if (H && at(H, k) === 'x' && u(4) < 0.12) { add(when(k) + step / 3, hv, 0.5); add(when(k) + 2 * step / 3, hv, 0.45); }
      if (K && !on(at(K, k)) && (k + 1) % res === 0 && on(at(K, k + 1)) && u(5) < 0.3) add(when(k), kv, 0.55);
      if (H && on(at(H, k)) && res % 2 === 0 && k % res === res / 2 && u(6) < 0.14) add(when(k), ov, 0.6);
      if (Math.abs(inPhrase) < 1e-6 && b > 0) add(b, cv, 0.7);
      if (inPhrase >= phrase - 1 && toms.length) { const j = Math.round((inPhrase - (phrase - 1)) * res); add(when(k), toms[Math.min(toms.length - 1, Math.floor(j * toms.length / res))], 0.72 - j * 0.03); }
      if (level < 3) continue;
      // 3
      if (k % (res === 3 ? 4 : 3) === 0) add(when(k), pv, 0.38);
      if (S && (k + 2) % (res * 2) === 0 && !on(at(S, k)) && u(7) < 0.22) add(when(k), sv, 0.55);
      if (inBar >= bar - 1 && Math.floor(b / bar) % 2 === 1 && H) { add(when(k), hv, 0.38); add(when(k) + step / 2, hv, 0.34); }
    }
    return out.sort((a, b) => a.beat - b.beat);
  }

  // a pattern as a short string for links (?drum=) and back
  const pack = p => btoa(unescape(encodeURIComponent(JSON.stringify({ n: p.name, m: p.machine, b: p.bpm, s: p.swing, r: p.res || 4, t: p.tracks.map(t => t.vox ? [t.v, t.steps, t.tune || 0, [t.vox, t.line || 0, t.at || 0, t.len || 0.5]] : [t.v, t.steps, t.tune || 0]), e: p.ex || 0 })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  function unpack(s) {
    try { const o = JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); if (!MACHINES[o.m] || !Array.isArray(o.t)) return null;
      return { name: String(o.n || 'My pattern').slice(0, 40), machine: o.m, bpm: Math.max(40, Math.min(220, +o.b || 110)), swing: Math.max(0.5, Math.min(0.78, +o.s || 0.5)), res: [3, 4, 6].includes(+o.r) ? +o.r : 4,
        ex: Math.max(0, Math.min(3, o.e | 0)), tracks: o.t.slice(0, 12).map(([v, steps, tune, vx]) => Object.assign({ v: +v, steps: String(steps).replace(/[^.xXorR?]/g, '.').slice(0, 64) || '.', tune: Math.max(-12, Math.min(12, +tune || 0)) },
          Array.isArray(vx) && /^[a-z][a-z0-9]{1,24}$/.test(vx[0]) ? { vox: vx[0], line: Math.max(0, Math.min(11, vx[1] | 0)), at: Math.max(0, Math.min(8, +vx[2] || 0)), len: Math.max(0.05, Math.min(16, +vx[3] || 0.5)) } : {})) };
    } catch (e) { return null; }
  }
  // patterns the listener saved (localStorage 'proc.rhythm'), each with an id
  const mine = () => { try { return JSON.parse(localStorage.getItem('proc.rhythm') || '[]'); } catch (e) { return []; } };
  const saveMine = l => { try { localStorage.setItem('proc.rhythm', JSON.stringify(l.slice(0, 60))); } catch (e) { } };
  const all = machine => PRESETS[machine].map((p, i) => Object.assign({ id: machine + ':' + i }, p)).concat(mine().filter(p => p.machine === machine));
  const find = id => { for (const m of Object.keys(PRESETS)) { const x = all(m).find(p => p.id === id); if (x) return x; } return null; };

  window.Rhythm = { VOXV, MACHINES, PRESETS, PADS, VEL, euclid, mutate, hits, expand, pack, unpack, mine, saveMine, all, find };
})();
