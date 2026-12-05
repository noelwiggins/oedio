/* The band toolkit, on top of the classical engine (classic.js): drum patterns, bass lines, guitar voicings, strums,
   jangling arpeggios, riffs and solos, for the rock, punk, krautrock, electronic and jazz-workshop tabs. A style still builds
   a whole piece up front as sections of chords and events; these helpers write the events. */
(function () {
  'use strict';
  const C = window.Classic, { chord, fold, near, pcs } = C;
  const r = (R, a) => a[Math.floor(R() * a.length)];
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));
  // the acoustic kit's keys: 36 kick, 37 side stick, 38 snare, 42 closed hat, 44 pedal hat, 45 low tom, 46 open hat, 48 high tom, 49 crash, 51 ride, 53 bell
  // patterns are 16 sixteenths: k kick, s snare, g ghost, h hat, o open hat, r ride, t tom, x rim, c clap (machines)
  const GROOVES = {
    rock:    { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    rock2:   { k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    half:    { k: 'x.........x.....', s: '........x.......', h: 'x.x.x.x.x.x.x.x.' },
    punk:    { k: 'x.x.x.x.x.x.x.x.', s: '..x...x...x...x.', h: 'x.x.x.x.x.x.x.x.' },
    motorik: { k: 'x...x...x.x.x...', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' },
    can:     { k: 'x.....x...x..x..', s: '....x..g.g..x..g', h: 'x.xxx.xxx.xxx.xx' },
    funk:    { k: 'x..x..x...x..x..', s: '....x..g.g..x...', h: 'xxxxxxxxxxxxxxxx' },
    disco:   { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', o: '..x...x...x...x.' },
    shuffle: { k: 'x.....x.x.......', s: '....x.......x...', h: 'x..x.xx..x.xx..x' },
    ballad:  { k: 'x.......x.......', s: '....x.......x...', h: 'x...x...x...x...', x: '' },
    jazz:    { k: '', s: '', r: 'x...x..xx...x..x', p: '....x.......x...' },
    break:   { k: 'x.x.......xx....', s: '....x..x.x..x..x', h: 'x.x.x.x.x.x.x.x.' },
    surf:    { k: 'x.....x.x.....x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', t: '..............xx' },
  };
  const KEY = { k: 36, s: 38, g: 38, h: 42, o: 46, r: 51, t: 45, x: 37, p: 44, c: 39 };
  function drums(ev, t0, bars, groove, opt) {
    const G = typeof groove === 'string' ? GROOVES[groove] : groove, o = opt || {}, role = o.role || 'drums', vel = o.vel || 0.8, sw = o.swing || 0;
    for (let b = 0; b < bars; b++) for (const [k, pat] of Object.entries(G)) for (let i = 0; i < 16 && i < pat.length; i++) {
      if (pat[i] !== 'x' && !(k === 's' && pat[i] === 'g')) continue;
      if (o.fill && b === bars - 1 && i >= 12 && k !== 'k') continue;
      const ghost = pat[i] === 'g' || k === 'g', t = t0 + b * 16 + i + (sw && i % 4 === 2 ? sw : 0);
      ev.push([t, role, KEY[k], 1, (k === 'h' ? (i % 4 === 0 ? 0.62 : 0.42) : ghost ? 0.3 : k === 'k' ? 0.85 : 0.8) * vel, 'drums']);
    }
    if (o.fill) { const t = t0 + (bars - 1) * 16 + 12; [48, 48, 45, 45].forEach((m, i) => ev.push([t + i, role, m, 1, 0.7 * vel, 'drums'])); }
    if (o.crash) ev.push([t0, role, 49, 2, 0.7 * vel, 'drums']);
  }
  // a guitar chord voicing: root on the low strings, the shape spread over about two octaves
  function gvoice(c, lowest) {
    const lo = lowest || 40, root = fold(near(c.root, lo + 5), [lo, lo + 11]), tones = pcs(c), out = [root];
    const want = [7, 12, 16, 19, 24]; for (const w of want) { const target = root + w; let best = null; for (const p of tones) { const m = near(p, target); if (m > out[out.length - 1] && (best === null || Math.abs(m - target) < Math.abs(best - target))) best = m; } if (best !== null && best <= root + 26) out.push(best); }
    return out;
  }
  // strum a pattern of 16 symbols: D down, U up, d muted down, . rest
  function strum(ev, t0, chords, pattern, role, part, opt) {
    const o = opt || {}, vel = o.vel || 0.6;
    chords.forEach((c, bi) => { const v = gvoice(c, o.low); for (let i = 0; i < 16; i++) { const ch = pattern[i % pattern.length]; if (ch === '.') continue; const up = ch === 'U', mute = ch === 'd', notes = up ? v.slice(2).reverse() : v;
      notes.forEach((m, j) => ev.push([t0 + bi * 16 + i + j * 0.04, role, m, mute ? 0.4 : (o.len || 2), (mute ? 0.4 : up ? 0.75 : 1) * vel * (i % 4 === 0 ? 1 : 0.85), part])); } });
  }
  // pick through a chord, one string at a time (a jangle)
  function arp(ev, t0, chords, order, role, part, opt) {
    const o = opt || {}; chords.forEach((c, bi) => { const v = gvoice(c, o.low || 45); const add = o.add9 ? [near((c.root + 2) % 12, v[v.length - 1] - 3)] : []; const pool = v.concat(add).sort((a, b) => a - b);
      for (let i = 0; i < 16; i += (o.step || 1)) { const k = order[(i / (o.step || 1)) % order.length]; if (k < 0) continue; ev.push([t0 + bi * 16 + i, role, pool[k % pool.length], o.len || 3, (o.vel || 0.5) + 0.08 * (i % 4 === 0), part]); } });
  }
  function bass(ev, t0, chords, kind, role, opt) {
    const o = opt || {}, vel = o.vel || 0.72;
    chords.forEach((c, bi) => { const b = fold(near(c.bass, 40), [28, 47]), t = t0 + bi * 16, fifth = b + 7, oct = b + 12, nxt = chords[bi + 1] ? fold(near(chords[bi + 1].bass, b), [28, 50]) : b;
      const pats = { roots8: [[0, b], [2, b], [4, b], [6, b], [8, b], [10, b], [12, b], [14, b]], roots4: [[0, b], [4, b], [8, b], [12, b]], whole: [[0, b, 15]], rootfifth: [[0, b], [6, fifth], [8, b], [12, fifth]],
        melodic: [[0, b], [3, fifth], [6, oct], [8, b + (c.tones[1] || 4)], [10, fifth], [14, nxt - 1 > b ? nxt - 1 : b + 2]], octaves: [[0, b], [2, oct], [4, b], [6, oct], [8, b], [10, oct], [12, b], [14, oct]],
        funk: [[0, b], [3, b], [6, oct], [7, b], [10, fifth], [12, b], [14, b + 10]], walk: [[0, b], [4, b + (c.tones[1] || 4)], [8, fifth], [12, nxt + (nxt > b ? -1 : 1)]], ostinato: o.riff || [[0, b], [6, b], [8, b + 3], [12, b + 5]] };
      for (const [s, m, len] of pats[kind] || pats.roots8) ev.push([t + s, role || 'bass', o.riff && kind === 'ostinato' ? fold(near((m + c.root) % 12, b + (m >= 12 ? 12 : 0)), [28, 52]) : m, len || (o.len || 1.8), vel + 0.08 * (s === 0), 'bass']); });
  }
  // a one-bar riff in the minor pentatonic (or the scale given), rests included; [step, interval, len]
  function riff(R, opt) { const o = opt || {}, scale = o.scale || [0, 3, 5, 7, 10], out = []; let t = 0, k = 0;
    while (t < 16) { const d = r(R, o.durs || [1, 1, 2, 2, 3, 2]); if (R() > (o.rest || 0.18) || t === 0) { k = Math.max(0, Math.min(scale.length * 2 - 1, k + r(R, [-2, -1, 1, 2, 0, 1]))); out.push([t, scale[k % scale.length] + 12 * Math.floor(k / scale.length), Math.min(d, 16 - t)]); } t += d; }
    return out; }
  const playRiff = (ev, t0, bars, rf, base, role, part, vel) => { for (let b = 0; b < bars; b++) for (const [s, iv, l] of rf) ev.push([t0 + b * 16 + s, role, base + iv, l, (vel || 0.65) + 0.08 * (s === 0), part]); };
  // euclidean rhythm: k hits spread over n steps
  const euclid = (k, n, rot) => { const out = []; for (let i = 0; i < n; i++) out.push(((i * k) % n) < k ? 1 : 0); return out.map((_, i) => out[(i + (rot || 0)) % n]); };
  const PROGS = { rock: [['I', 'IV', 'V', 'I'], ['I', 'bVII', 'IV', 'I'], ['I', 'V', 'vi', 'IV'], ['vi', 'IV', 'I', 'V'], ['I', 'iii', 'IV', 'V'], ['I', 'IV', 'I', 'V']],
    minor: [['i', 'VI', 'III', 'VII'], ['i', 'iv', 'VII', 'III'], ['i', 'VII', 'VI', 'VII'], ['i', 'iv', 'i', 'V'], ['i', 'VI', 'iv', 'V']],
    modal: [['I', 'bVII'], ['i', 'IV'], ['I', 'II'], ['i', 'bVI'], ['I']] };
  const progOf = (R, key, minor, kind) => r(R, PROGS[kind] || PROGS.rock).map(rn => chord(key, minor && !/^b/.test(rn) ? minor : false, rn));
  // sections from [label, chords (one per bar), writer(ev, chords), extra]; four beats of four sixteenths unless the extra says
  function sections(list, beats) { const b = beats || 4; return list.map(([label, chords, write, extra]) => { const ev = []; write(ev, chords); return Object.assign({ name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: chords.length, chords: per(chords, b), events: ev }, extra || {}); }); }
  const times = (list, n) => Array.from({ length: n }, () => list).flat();
  window.Rock = { sections, times, GROOVES, drums, gvoice, strum, arp, bass, riff, playRiff, euclid, PROGS, progOf, per, r };
})();
