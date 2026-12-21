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
          out.push({ beat: b, v: +t.v, vel: VEL[c] * (j ? 0.8 : 1), tune: t.tune || 0, track: ti });
        }
      }
    }
    return out.sort((a, b) => a.beat - b.beat);
  }
  // a pattern as a short string for links (?drum=) and back
  const pack = p => btoa(unescape(encodeURIComponent(JSON.stringify({ n: p.name, m: p.machine, b: p.bpm, s: p.swing, r: p.res || 4, t: p.tracks.map(t => [t.v, t.steps, t.tune || 0]) })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  function unpack(s) {
    try { const o = JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); if (!MACHINES[o.m] || !Array.isArray(o.t)) return null;
      return { name: String(o.n || 'My pattern').slice(0, 40), machine: o.m, bpm: Math.max(40, Math.min(220, +o.b || 110)), swing: Math.max(0.5, Math.min(0.78, +o.s || 0.5)), res: [3, 4, 6].includes(+o.r) ? +o.r : 4,
        tracks: o.t.slice(0, 12).map(([v, steps, tune]) => ({ v: +v, steps: String(steps).replace(/[^.xXorR?]/g, '.').slice(0, 64) || '.', tune: Math.max(-12, Math.min(12, +tune || 0)) })) };
    } catch (e) { return null; }
  }
  // patterns the listener saved (localStorage 'proc.rhythm'), each with an id
  const mine = () => { try { return JSON.parse(localStorage.getItem('proc.rhythm') || '[]'); } catch (e) { return []; } };
  const saveMine = l => { try { localStorage.setItem('proc.rhythm', JSON.stringify(l.slice(0, 60))); } catch (e) { } };
  const all = machine => PRESETS[machine].map((p, i) => Object.assign({ id: machine + ':' + i }, p)).concat(mine().filter(p => p.machine === machine));
  const find = id => { for (const m of Object.keys(PRESETS)) { const x = all(m).find(p => p.id === id); if (x) return x; } return null; };

  window.Rhythm = { MACHINES, PRESETS, PADS, VEL, euclid, mutate, hits, pack, unpack, mine, saveMine, all, find };
})();
