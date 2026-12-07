/* The classical toolkit: one score engine and the theory it needs, shared by the ten composer tabs (Bach, Vivaldi, Mozart,
   Beethoven, Chopin, Debussy, Satie, Stravinsky, Bartók, Pärt). A composer is a style: it builds a whole piece up front as a
   list of sections, each with its chords (one per beat) and its notes (events by step and role); the engine plays the
   events, hands each role to an instrument the listener has on, and bends the tempo where the style breathes (rubato,
   ritardando at cadences, fermatas). Everything is written by rule from the seed; nothing is copied from a score. */
(function () {
  'use strict';
  const I = () => window.Proc.INSTRUMENTS, rng = window.Proc.rng;
  const NAME = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], NAMEF = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const MAJ = [0, 2, 4, 5, 7, 9, 11], NMIN = [0, 2, 3, 5, 7, 8, 10], HMIN = [0, 2, 3, 5, 7, 8, 11];
  const MODES = { ionian: MAJ, dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10], aeolian: NMIN,
    whole: [0, 2, 4, 6, 8, 10], penta: [0, 2, 4, 7, 9], acoustic: [0, 2, 4, 6, 7, 9, 10], octatonic: [0, 1, 3, 4, 6, 7, 9, 10], harmonic: HMIN };
  const ROMAN = { I: 0, II: 1, III: 2, IV: 3, V: 4, VI: 5, VII: 6 };
  const fold = (m, r) => { while (m < r[0]) m += 12; while (m > r[1]) m -= 12; return m; };
  const near = (pc, around) => { let m = around + ((((pc - around) % 12) + 18) % 12) - 6; return m; };   // the pitch with class pc nearest to around

  // a roman numeral in a key → a chord: 'I', 'ii', 'V7', 'viio7', 'V/V', 'IV6', 'I64', 'bVI', 'N6' (Neapolitan), 'It6'
  function chord(key, minor, rn) {
    let base = rn, inv = 0, sec = null;
    if (base.includes('/')) { [base, sec] = base.split('/'); }
    if (sec) { const t = chord(key, minor, sec); return Object.assign(chord(t.root, /^[a-z]/.test(sec.replace(/^[b#]/, '')), base), { deg: rn }); }
    if (base === 'N6') return mk((key + 1) % 12, [0, 4, 7], (key + 5) % 12, rn, minor ? NMIN : MAJ, key);
    if (base === 'It6' || base === 'Ger6') return mk((key + 8) % 12, base === 'Ger6' ? [0, 4, 7, 10] : [0, 4, 10], (key + 8) % 12, rn, HMIN, key);
    const m = base.match(/^([b#]?)(i{1,3}|iv|vi{0,2}|v|I{1,3}|IV|VI{0,2}|V)(o|\+|ø)?(7|9)?(6|64|65|43|42)?$/);
    if (!m) return chord(key, minor, 'I');
    const acc = m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0, deg = ROMAN[m[2].toUpperCase()], low = m[2] === m[2].toLowerCase();
    const scale = minor ? ((deg === 2 || (deg === 6 && !low) || (deg === 4 && low)) ? NMIN : HMIN) : MAJ, step = (k) => scale[(deg + k) % 7] + 12 * Math.floor((deg + k) / 7);
    let root = (key + scale[deg] + acc + 12) % 12, tones;
    if (acc) tones = low ? [0, 3, 7] : [0, 4, 7];                              // borrowed chords: quality from the case
    else { tones = [0, step(2) - step(0), step(4) - step(0)]; if (low && tones[1] === 4) tones[1] = 3; if (!low && tones[1] === 3) tones[1] = 4; }
    if (m[3] === 'o') tones = [0, 3, 6]; if (m[3] === '+') tones = [0, 4, 8]; if (m[3] === 'ø') tones = [0, 3, 6, 10];
    if (m[4] === '7' && m[3] !== 'ø') tones.push(m[3] === 'o' ? 9 : acc ? (low ? 10 : 10) : ((step(6) - step(0)) % 12 || 10));
    if (m[4] === '9') tones.push(10, 14);
    if (!low && deg === 4 && m[4] === '7') tones[3] = 10;                     // V7 is always dominant
    inv = { '6': 1, '64': 2, '65': 1, '43': 2, '42': 3 }[m[5]] || 0;
    const bass = (root + tones[Math.min(inv, tones.length - 1)]) % 12;
    return mk(root, tones, bass, rn, scale, key, minor);
  }
  function mk(root, tones, bass, deg, scale, key, minor) {
    const rel = scale.map(x => ((x + key - root) % 12 + 12) % 12).sort((a, b) => a - b);
    const q = tones[1] === 3 ? (tones[2] === 6 ? (tones[3] === 9 ? 'o7' : tones[3] === 10 ? 'ø7' : 'o') : 'm') : tones[2] === 8 ? '+' : '';
    const sev = tones.length > 3 && !/7/.test(q) ? (tones[3] === 11 ? 'maj7' : '7') : '';
    return { root, bass, tones, scale: rel, sym: NAME[root] + q + sev + (bass !== root ? '/' + NAME[bass] : ''), deg, key, minor: !!minor };
  }
  const pcs = c => c.tones.map(t => (c.root + t) % 12);
  // a chord in four parts, moving each voice as little as it can from the last (soprano near sop, and so on); no doubled leading tone
  function satb(c, prev, sopHint) {
    const p = pcs(c), bass = near(c.bass, prev ? prev[0] : 45), out = [fold(bass, [36, 55])];
    const want = prev ? prev.slice(1) : [57, 62, sopHint || 67];
    const pool = p.length >= 3 ? [p[0], p[1], p[2], p[3] !== undefined ? p[3] : p[0]] : [p[0], p[1], p[0], p[0]];
    let best = null, bc = 1e9;
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0], [3, 1, 2], [1, 3, 2], [1, 2, 3], [0, 1, 3], [0, 3, 1], [3, 0, 2]];
    for (const pm of perms) {
      const v = pm.map((k, i) => near(pool[k], want[i]));
      if (!(out[0] < v[0] && v[0] <= v[1] && v[1] <= v[2]) || v[2] - v[0] > 24 || v[2] > 79 || v[0] < 48) continue;
      if (new Set(pm.map(k => pool[k])).size < Math.min(3, new Set(p).size)) continue;
      const cost = v.reduce((a, x, i) => a + Math.abs(x - want[i]), 0) + (sopHint ? Math.abs(v[2] - sopHint) * 0.5 : 0);
      if (cost < bc) { bc = cost; best = v; }
    }
    return out.concat(best || [near(p[0], 55), near(p[1] ?? p[0], 60), near(p[2] ?? p[0], 67)]);
  }
  // functional progressions: tonic, predominant, dominant; a phrase of n chords ending on a cadence
  const FN = { maj: { T: ['I', 'vi', 'iii', 'I6'], PD: ['IV', 'ii', 'ii6', 'IV6', 'ii7'], D: ['V', 'V7', 'viio6', 'V6'] }, min: { T: ['i', 'VI', 'i6', 'III'], PD: ['iv', 'iio6', 'iv6', 'VI', 'N6'], D: ['V', 'V7', 'viio7', 'V6'] } };
  function phrase(R, minor, n, cad) {
    const F = FN[minor ? 'min' : 'maj'], r = a => a[Math.floor(R() * a.length)], out = [minor ? 'i' : 'I'];
    let fn = 'T';
    while (out.length < n - 2) { fn = fn === 'T' ? (R() < 0.6 ? 'PD' : 'D') : fn === 'PD' ? (R() < 0.75 ? 'D' : 'PD') : 'T'; out.push(r(F[fn])); }
    if (cad === 'half') { out.push(r(F.PD)); out.push('V'); }
    else if (cad === 'deceptive') { out.push(R() < 0.5 ? 'V' : 'V7'); out.push(minor ? 'VI' : 'vi'); }
    else if (cad === 'plagal') { out.push(minor ? 'iv' : 'IV'); out.push(minor ? 'i' : 'I'); }
    else { out.push(R() < 0.5 ? 'V7' : 'V'); out.push(minor ? 'i' : 'I'); }
    return out.slice(0, n);
  }
  // a descending-fifths sequence (vi–ii–V–I, or i–iv–VII–III–VI–iio–V–i in minor)
  const fifths = (minor, n) => (minor ? ['i', 'iv', 'VII', 'III', 'VI', 'iio', 'V', 'i'] : ['I', 'IV', 'viio', 'iii', 'vi', 'ii', 'V', 'I']).slice(-n);

  // a melody over a list of chords (one per beat): chord tones on strong beats, passing and neighbour tones between, an arch
  // shape over the phrase; rhythm from a list of patterns (in steps); returns [t, midi, len, vel]
  function melody(R, chords, opt) {
    const sub = opt.sub || 4, beats = chords.length, lo = opt.range[0], hi = opt.range[1], out = [];
    let m = opt.start || Math.round((lo + hi) / 2), t = 0;
    const pats = opt.rhythms || [[4], [2, 2], [3, 1], [1, 1, 2], [2, 1, 1], [6, 2], [8]];
    while (t < beats * sub) {
      const pat = pats[Math.floor(R() * pats.length)];
      for (const d of pat) {
        if (t >= beats * sub) break;
        const c = chords[Math.min(beats - 1, Math.floor(t / sub))], strong = t % sub === 0, arc = Math.sin(Math.PI * t / (beats * sub));
        const target = lo + (hi - lo) * (0.3 + 0.55 * arc);
        const sc = c.scale.map(x => (c.root + x) % 12), ct = pcs(c);
        const pool = strong ? ct : sc;
        let cand = [];
        for (let x = m - 5; x <= m + 5; x++) if (pool.includes(((x % 12) + 12) % 12) && x >= lo && x <= hi) cand.push(x);
        if (!cand.length) cand = [fold(near(ct[0], m), [lo, hi])];
        cand.sort((a, b) => (Math.abs(a - m) * 0.7 + Math.abs(a - target) * 0.35 + (a === m ? 1.3 : 0) + R() * 1.6) - (Math.abs(b - m) * 0.7 + Math.abs(b - target) * 0.35 + (b === m ? 1.3 : 0) + R() * 1.6));
        m = cand[0];
        if (opt.leap && R() < opt.leap) m = fold(m + (R() < 0.5 ? -1 : 1) * [5, 7, 8, 12][Math.floor(R() * 4)], [lo, hi]);
        if (!(opt.rest && R() < opt.rest && !strong)) out.push([t, m, Math.min(d, beats * sub - t), (strong ? 0.72 : 0.6) + 0.1 * arc]);
        t += d;
      }
    }
    if (opt.end !== false && out.length) { const c = chords[beats - 1], last = out[out.length - 1]; last[1] = fold(near(c.root, last[1]), [lo, hi]); }
    return out;
  }
  // transpose a line diatonically within a key/scale (for sequences, answers, inversions)
  function dia(m, steps, keyPc, scale) {
    const pc = ((m - keyPc) % 12 + 12) % 12; let idx = scale.indexOf(pc); if (idx < 0) { return m + Math.round(steps * 12 / scale.length); }
    const oct = Math.floor((m - keyPc) / 12) * 12 - (pc - scale[idx]) * 0, n = idx + steps, L = scale.length;
    return keyPc + Math.floor((m - keyPc - pc) / 12) * 12 + scale[((n % L) + L) % L] + 12 * Math.floor(n / L);
  }

  // ── the engine ──
  function make(S) {
    class Score {
      constructor(seed) { this.seed = seed; this.R = rng(seed ^ S.salt); this.step = 0; this.ctl = Object.assign({ ens: [] }, S.defaultsCtl); this.P = null; this.perf = 0; }
      sig() { return (S.sigKeys || ['piece']).map(k => this.ctl[k]).join('|'); }
      tempo() { const P = this.P; if (!P) return 100; const s = P.secs[P.si]; const base = this.ctl.tempo || P.tempo; const f = s && s.tempoAt ? s.tempoAt(P.t, this.ctl) : 1; return base * (s ? s.tf || 1 : 1) * f; }
      stepSec() { const P = this.P, sub = P ? P.sub : 4; return 60 / Math.max(20, this.tempo()) / sub; }
      build() {
        const R = this.R, plan = S.build(R, this.ctl, this.perf);
        for (const s of plan.secs) { s.at = new Map(); for (const e of s.events) { const k = Math.floor(e[0] + 1e-9); (s.at.get(k) || s.at.set(k, []).get(k)).push(e); } s.len = s.len || s.bars * plan.beats * plan.sub; }
        plan.secs.push({ name: 'end', label: '', bars: 1, len: plan.sub * 2, chords: [plan.secs[plan.secs.length - 1].chords.slice(-1)[0]], events: [], at: new Map(), stop: true });
        this.P = Object.assign({ si: 0, t: 0, sig: this.sig() }, plan);
      }
      advance() {
        if (!this.P || this.P.sig !== this.sig()) this.build();
        let P = this.P; if (P.si >= P.secs.length) { this.perf++; this.build(); P = this.P; }
        const sec = P.secs[P.si], t = P.t, X = S.cast(this.ctl.ens || [], this.ctl), notes = [];
        for (const e of sec.at.get(t) || []) {
          const inst = X[e[1]]; if (!inst || !I()[inst]) continue;
          const D = I()[inst], m = D.drum ? e[2] : fold(e[2], D.range);
          notes.push([inst, m, e[3], Math.max(0.05, Math.min(1, e[4])), e[5] || e[1], e[0] - t, e[7] === undefined ? null : e[7], e[6]]);
        }
        const beats = P.beats, sub = P.sub, beatIdx = Math.floor(t / sub), bar = Math.floor(beatIdx / beats), bib = beatIdx % beats;
        const ch = sec.chords[Math.min(sec.chords.length - 1, beatIdx)] || sec.chords[0];
        const view = { title: P.title, piece: this.ctl.piece, pieceName: P.pieceName, form: P.form, section: sec.name, sectionName: sec.label || sec.name, si: P.si,
          secs: P.secs.map(s => s.stop ? '·' : (s.label || s.name)), keyPc: sec.keyPc ?? P.keyPc, minor: sec.minor ?? P.minor, key: (NAMEF[sec.keyPc ?? P.keyPc]) + ((sec.minor ?? P.minor) ? ' minor' : ' major'),
          chord: ch.sym, deg: ch.deg, meter: beats * sub, unit: sub, beat: t % sub === 0 ? bib : -1, beatInBar: t % sub === 0 ? bib : -1, bar,
          bars: Array.from({ length: Math.ceil(sec.chords.length / beats) }, (_, b) => { const seg = []; for (let k = 0; k < beats; k++) { const c = sec.chords[b * beats + k]; if (!c) break; if (seg.length && seg[seg.length - 1][0] === c) seg[seg.length - 1][1]++; else seg.push([c, 1]); } return seg; }),
          beatsL: sec.chords, barStart: Array.from({ length: Math.ceil(sec.chords.length / beats) }, (_, b) => b * beats), idx: Math.min(sec.chords.length - 1, beatIdx),
          tempoNow: Math.round(this.tempo()), perf: this.perf + 1, stop: !!sec.stop, extra: sec.view ? sec.view(t) : null };
        P.t++; if (P.t >= sec.len) { P.si++; P.t = 0; }
        this.step++;
        return { step: this.step - 1, notes, view, tuning: P.tuning ?? null };   // just intonation for the pieces that ask (La Monte Young)
      }
    }
    return Score;
  }

  // ── the picture: the music as a score being written: one staff per role, notes appearing as they sound and drifting left,
  //    beams joining quick runs, the bar lines and the section names along the top; each composer has their own paper and inks ──
  function picture(look) {
    const tl = [];
    return function draw(cx, W, H, s) {
      if (!(W > 1 && H > 1)) return;
      const v = s.at && s.at.view, now = s.now, sc = W / 1000;
      cx.fillStyle = look.paper; cx.fillRect(0, 0, W, H);
      if (look.ground) look.ground(cx, W, H, now, v);
      const used = new Set(); for (const e of s.timeline) for (const n of e.notes) used.add(n[4]);
      const idx = look.roles.map((r, i) => i).filter(i => look.roles[i][0].some(p => used.has(p)));
      const roles = (idx.length ? idx : look.roles.map((r, i) => i)).map(i => look.roles[i]), rngs = (idx.length ? idx : look.roles.map((r, i) => i)).map(i => look.ranges[i]), inks = (idx.length ? idx : look.roles.map((r, i) => i)).map(i => look.inks[i % look.inks.length]);
      const top = 92 * sc, rowH = (H - top - 46 * sc) / roles.length, span = look.span || 9, x0 = W * 0.08, xNow = W * 0.78;
      const X = t => xNow - (now - t) / span * (xNow - x0);
      roles.forEach((r, i) => {
        const y = top + i * rowH, mid = y + rowH / 2;
        cx.strokeStyle = look.line; cx.lineWidth = 1;
        for (let l = -2; l <= 2; l++) { cx.beginPath(); cx.moveTo(x0, mid + l * rowH * 0.11); cx.lineTo(W - 20 * sc, mid + l * rowH * 0.11); cx.stroke(); }
        cx.fillStyle = look.ink2; cx.textAlign = 'right'; cx.textBaseline = 'middle';
        // the part's name, made smaller (then shortened) until it fits the margin
        let fs = 11 * sc, label = r[1]; const room = x0 - 12 * sc; cx.font = `italic ${Math.round(fs)}px "IBM Plex Serif", Georgia, serif`;
        while (cx.measureText(label).width > room && fs > 8 * sc) { fs -= 0.5 * sc; cx.font = `italic ${Math.round(fs)}px "IBM Plex Serif", Georgia, serif`; }
        if (cx.measureText(label).width > room) { const words = label.split(' '); const l1 = []; while (words.length && cx.measureText(l1.concat(words[0]).join(' ')).width <= room) l1.push(words.shift()); if (l1.length && words.length) { cx.fillText(l1.join(' '), x0 - 8 * sc, mid - fs * 0.6); label = words.join(' '); while (label.length > 2 && cx.measureText(label).width > room) label = label.slice(0, -2) + '…'; cx.fillText(label, x0 - 8 * sc, mid + fs * 0.6); return; } while (label.length > 2 && cx.measureText(label).width > room) label = label.slice(0, -2) + '…'; }
        cx.fillText(label, x0 - 8 * sc, mid);
      });
      // bar lines
      cx.strokeStyle = look.line; for (const e of s.timeline) { if (e.t > now + 0.05 || e.t < now - span) continue; const vv = e.view; if (vv && vv.beatInBar === 0) { const x = X(e.t); cx.beginPath(); cx.moveTo(x, top); cx.lineTo(x, H - 46 * sc); cx.stroke(); } }
      // notes
      const lastBy = {};
      for (const e of s.timeline) {
        if (e.t > now + 0.02 || e.t < now - span) continue;
        for (const n of e.notes) {
          const ri = roles.findIndex(r => r[0].includes(n[4])); if (ri < 0) continue;
          const y = top + ri * rowH, mid = y + rowH / 2, lo = rngs[ri][0], hi = rngs[ri][1];
          const ny = mid + rowH * 0.44 - (Math.max(lo, Math.min(hi, n[1])) - lo) / (hi - lo) * rowH * 0.88, x = X(e.t + (n[5] || 0) * e.d), age = now - e.t;
          const col = inks[ri], r0 = (3.2 + 3 * n[3]) * sc;
          cx.globalAlpha = Math.max(0.25, 1 - age / span);
          if (n[2] * e.d > 0.35) { cx.strokeStyle = col; cx.lineWidth = 2 * sc; cx.beginPath(); cx.moveTo(x, ny); cx.lineTo(Math.min(X(now), x + n[2] * e.d / span * (xNow - x0)), ny); cx.stroke(); }
          cx.fillStyle = col; cx.beginPath(); cx.ellipse(x, ny, r0 * 1.25, r0 * 0.9, -0.35, 0, 7); cx.fill();
          const lb = lastBy[ri]; if (lb && x - lb[0] < 26 * sc && x - lb[0] > 2) { cx.strokeStyle = col; cx.lineWidth = 1.6 * sc; cx.beginPath(); cx.moveTo(lb[0] + r0, lb[1] - 14 * sc); cx.lineTo(x + r0, ny - 14 * sc); cx.stroke(); }
          lastBy[ri] = [x, ny];
          if (age < 0.15) { cx.globalAlpha = 0.5 * (1 - age / 0.15); cx.beginPath(); cx.arc(x, ny, r0 * 3, 0, 7); cx.fill(); }
          cx.globalAlpha = 1;
        }
      }
      cx.strokeStyle = look.ink; cx.globalAlpha = 0.5; cx.beginPath(); cx.moveTo(xNow, top - 10 * sc); cx.lineTo(xNow, H - 40 * sc); cx.stroke(); cx.globalAlpha = 1;
      cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
      if (v) {
        cx.fillStyle = look.ink; cx.font = `600 ${Math.round(24 * sc)}px ${look.font || '"IBM Plex Serif", Georgia, serif'}`; cx.fillText(v.title, 24 * sc, 40 * sc);
        cx.font = `${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = look.ink2;
        { let sub = `${v.pieceName} · ${v.sectionName}${v.stop ? '' : ' · ' + v.key + ' · ' + v.chord} · ${v.tempoNow} BPM`; const room = W - 48 * sc; while (sub.length > 10 && cx.measureText(sub).width > room) sub = sub.replace(/ \([^)]*\)/, '') === sub ? sub.slice(0, -2) : sub.replace(/ \([^)]*\)/, ''); cx.fillText(sub, 24 * sc, 62 * sc); }
        const n = v.secs.length, w = (W - 48 * sc) / n; cx.font = `${Math.round(10 * sc)}px "IBM Plex Sans", sans-serif`;
        // section names: the one playing in full (it may run over its neighbours, which then stay unlabelled), the others
        // shortened to fit their own segment
        const fit = (t, room) => { if (cx.measureText(t).width <= room) return t; while (t.length > 3 && cx.measureText(t + '…').width > room) t = t.slice(0, -1); return t.length > 3 ? t.trimEnd() + '…' : ''; };
        const cur = v.secs[v.si] || '', cx0 = 24 * sc + v.si * w, cw = Math.min(cx.measureText(cur).width, W - 24 * sc - cx0);
        v.secs.forEach((x, i) => { cx.fillStyle = i === v.si ? look.accent : look.line; cx.fillRect(24 * sc + i * w, H - 24 * sc, w - 4 * sc, 6 * sc);
          const x1 = 24 * sc + i * w; if (i === v.si || w < 40 * sc) return; if (x1 < cx0 + cw + 8 * sc && x1 + w > cx0) return;
          cx.fillStyle = look.ink2; const t = fit(x, w - 10 * sc); if (t.length > 4) cx.fillText(t, x1, H - 30 * sc); });
        cx.fillStyle = look.ink; cx.fillText(fit(cur, W - 24 * sc - cx0), cx0, H - 30 * sc);
      } else { cx.fillStyle = look.ink; cx.font = `${Math.round(18 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H * 0.5); }
    };
  }

  // register a composer
  function register(S) {
    const Score = make(S);
    window[S.cls] = Score;
    window.Proc.engine({
      name: S.name, Score, seed: S.seed, instruments: S.instruments, lead: S.lead, first: S.first,
      defaults: Object.assign({}, S.defaultsCtl, { ens: S.ens, vol: S.vol }), controls: S.controls,
      onStep: (r, t, d, kit) => { if (window.VoiceStudio) window.VoiceStudio.onStep(r, t, d, kit); },
      onControl: (key, value, kit, settings) => { if (S.drive && kit) S.drive(kit, settings); },
      describe: S.describe, draw: picture(S.look),
    });
    return Score;
  }
  const pick = (ens, list) => list.find(x => ens.includes(x)) || null;
  window.Classic = { NAME, NAMEF, MAJ, NMIN, HMIN, MODES, chord, satb, phrase, fifths, melody, dia, fold, near, pcs, register, pick, mk };
})();
