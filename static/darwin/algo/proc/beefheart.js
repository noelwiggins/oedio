/* AlgoBeefheart: music made the way Captain Beefheart (Don Van Vliet) and his Magic Band made it, 1967–1982, on recorded
   instruments. What is taken is the method, never a riff, melody, lyric or recording:
   · Parts written separately and stacked. Each instrument plays its own short phrase and repeats it, often in a cycle of
     a different length from the others (five against seven against nine sixteenths), so the parts slide against each
     other and only line up now and then: the knotted, "fast and bulbous" texture of Trout Mask Replica.
   · Cut-ups. A piece is a handful of blocks, each with its own meter (7/8, 5/8, 9/8, 11/8 as easily as 4/4) and often
     its own tempo, sewn together with no transitions, revisited, and sometimes cut off mid-bar.
   · Delta blues underneath: the blues scale, boogie bass, slide guitar bending into its notes, a wailing harmonica; bent
     out of shape by angular intervals (the tritone, the minor ninth, the major seventh) and wide leaps.
   · Drums composed like another melody (toms more than backbeat) in the knotted eras; a shuffle and backbeat in the blues.
   · Free-jazz horn squalls (soprano and tenor sax, bass clarinet, played by Van Vliet himself), marimba lines doubling
     or answering the guitars (the 1970 and 1980 bands), and a horn section on the funkier 1972 records.
   No synthetic voices: his voice is left out; the voice recorder below puts your own through a growl or a bullet mic. */
(function () {
  'use strict';
  const I = () => window.Proc.INSTRUMENTS, rng = window.Proc.rng;
  const NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const fold = (m, r) => { while (m < r[0]) m += 12; while (m > r[1]) m -= 12; return m; };
  const fit = (m, inst) => fold(m, I()[inst].range);
  const pick = (ens, list) => list.find(x => ens.includes(x)) || null;
  const BLUES = [0, 3, 5, 6, 7, 10], ANGLES = [1, -1, 6, -6, 11, -11, 13, -13, 10, -10, 8, -8];
  const ERAS = {
    safe: { name: 'Safe as Milk, 1967', tempo: [112, 128], knots: 0.1, cut: 0.1, angle: 0.15, meters: [16], parts: [3, 4], shuffle: true, harp: 1, marimba: 0, horns: 0, squawk: 0.1 },
    trout: { name: 'Trout Mask Replica, 1969', tempo: [96, 150], knots: 1, cut: 0.7, angle: 0.55, meters: [16, 14, 10, 18, 12, 22, 20, 13], parts: [4, 6], shuffle: false, harp: 0.35, marimba: 0.3, horns: 0, squawk: 0.6 },
    clear: { name: 'Clear Spot, 1972', tempo: [96, 112], knots: 0.2, cut: 0.15, angle: 0.25, meters: [16, 16, 12], parts: [3, 4], shuffle: false, harp: 0.5, marimba: 0, horns: 1, squawk: 0.15 },
    radar: { name: 'Doc at the Radar Station, 1980', tempo: [112, 140], knots: 0.75, cut: 0.55, angle: 0.5, meters: [16, 14, 12, 18, 10], parts: [4, 5], shuffle: false, harp: 0.25, marimba: 1, horns: 0, squawk: 0.4 },
  };
  const W1 = ['Bulbous', 'Moonlight', 'Pachuco', 'Electricity', 'Ant', 'Owl', 'Dust', 'Frying', 'Rattlesnake', 'Telegraph', 'Mirror', 'Glass', 'Smokestack', 'Clock', 'Desert'];
  const W2 = ['Hobo', 'Rag', 'Boogie', 'Bones', 'Dream', 'Wagon', 'Hat', 'Spoon', 'Weather', 'Shoes', 'Window', 'Fish', 'Mojave', 'Tamale', 'Lullaby'];
  const ROLE_LAB = { slide: 'Slide guitar', gtr2: 'Second guitar', bass: 'Bass', drums: 'Drums', marimba: 'Marimba', harp: 'Harmonica', sax: 'Sax', bclar: 'Bass clarinet', horns: 'Horns' };

  // a phrase that repeats every `len` sixteenths: [pos, interval from the centre, length]
  function line(R, len, lo, hi, dens, angle, centre, mode) {
    const out = []; let m = Math.round((lo + hi) / 2) - centre, k = 0;
    for (let p = 0; p < len; p++) {
      if (R() > dens && !(p === 0 && R() < 0.6)) continue;
      if (R() < angle) m += ANGLES[Math.floor(R() * ANGLES.length)];
      else { const deg = BLUES.map((x, i) => [x, i]); let cur = ((m % 12) + 12) % 12, idx = BLUES.indexOf(cur); if (idx < 0) idx = 0; idx += [-2, -1, -1, 1, 1, 2, 0][Math.floor(R() * 7)]; const oct = Math.floor(m / 12) + Math.floor(idx / BLUES.length); idx = ((idx % BLUES.length) + BLUES.length) % BLUES.length; m = oct * 12 + BLUES[idx]; }
      while (centre + m > hi) m -= 12; while (centre + m < lo) m += 12;
      const len2 = mode === 'bass' ? 1 + Math.floor(R() * 2) : 1 + Math.floor(R() * 3);
      out.push([p, m, len2, k++]);
    }
    for (let i = 0; i < out.length; i++) { const nx = out[i + 1] ? out[i + 1][0] : len + out[0][0]; out[i][2] = Math.max(1, Math.min(out[i][2], nx - out[i][0])); }
    return out;
  }
  function drumCell(R, len, blues, meter) {
    const out = [];
    if (blues) {                                                // shuffle or backbeat, in four
      for (let p = 0; p < len; p++) { const b = p % 4;
        if (p % 8 === 0) out.push([p, 36, 0.9]); if (p % 8 === 4) out.push([p, 38, 0.85]);
        if (b === 0 || b === 3) out.push([p, 51, b === 0 ? 0.55 : 0.35]); if (p % 16 === 10 && R() < 0.5) out.push([p, 36, 0.6]); }
      return out;
    }
    const toms = [41, 43, 45, 47, 48, 50];                     // composed like a melody: toms, snare, kick, a cymbal now and then
    for (let p = 0; p < len; p++) {
      if (p === 0) { out.push([0, 36, 0.9]); if (R() < 0.4) out.push([0, 49, 0.6]); continue; }
      const r = R(); if (r < 0.28) out.push([p, toms[Math.floor(R() * toms.length)], 0.65 + 0.25 * R()]); else if (r < 0.4) out.push([p, 38, 0.7]); else if (r < 0.48) out.push([p, 36, 0.75]); else if (r < 0.52) out.push([p, 51, 0.45]);
    }
    return out;
  }

  class BeefheartScore {
    constructor(seed) { this.seed = seed; this.R = rng(seed ^ 0xbeef); this.step = 0; this.ctl = { era: 'trout', tempo: 0, knots: 70, squawk: 50, cut: 60, ens: [] }; this.P = null; }
    sig() { return this.ctl.era + '|' + Math.round(this.ctl.knots / 25) + '|' + Math.round(this.ctl.cut / 25); }
    tempo() { const P = this.P; if (!P) return 120; const b = P.blocks[P.bi] || P.blocks[0]; const p = P.parts[b.pi]; return (this.ctl.tempo || P.tempo) * (p ? p.tf : 1); }
    stepSec() { return 60 / Math.max(40, this.tempo()) / 4; }
    cast() {
      const e = this.ctl.ens || [];
      return { slide: pick(e, ['lgtr', 'steel', 'guitar']), gtr2: pick(e, ['rgtr', 'guitar', 'lgtr']), bass: pick(e, ['ebass', 'upright']), drums: pick(e, ['kit']), marimba: pick(e, ['marimba', 'vibes']),
        harp: pick(e, ['harp', 'soprano']), sax: pick(e, ['soprano', 'tenor']), bclar: pick(e, ['bassclar', 'tenor']), tpt: pick(e, ['trumpet']), tbn: pick(e, ['trombone']), ten: pick(e, ['tenor']) };
    }
    build() {
      const R = this.R, era = ERAS[this.ctl.era], r = a => a[Math.floor(R() * a.length)], knots = era.knots * (this.ctl.knots / 70), cutP = era.cut * (this.ctl.cut / 60);
      const centre = r([4, 9, 2, 7, 0, 5]), nP = era.parts[0] + Math.floor(R() * (era.parts[1] - era.parts[0] + 1)), parts = [];
      for (let i = 0; i < nP; i++) {
        const meter = i === 0 && era.shuffle ? 16 : r(era.meters), blues = era.shuffle || R() < (1 - era.angle) * 0.5, c = (centre + (i ? r([0, 0, 5, 7, 6, 1, 10]) : 0)) % 12;
        const cyc = base => R() < knots ? r([5, 7, 9, 11, 13, 6, 10, 14, 15].filter(x => x !== meter)) : base;
        const ang = Math.min(0.9, era.angle * (0.6 + 0.8 * R()) * (0.4 + knots));
        const roles = { slide: true, gtr2: R() < 0.85, bass: R() < 0.85, drums: R() < (era.shuffle ? 0.95 : 0.8), marimba: R() < era.marimba, harp: R() < era.harp * (blues ? 1 : 0.5), squawk: R() < era.squawk * 1.2, horns: era.horns && R() < 0.7 };
        if (i === 0) Object.assign(roles, { bass: true, drums: true });
        const L = n => cyc(n === undefined ? meter : n);
        const cells = {
          slide: (() => { const len = L(); return { len, notes: line(R, len, 52, 76, 0.42, ang, 48 + c, 'gtr') }; })(),
          gtr2: (() => { const len = L(); return { len, notes: line(R, len, 45, 67, 0.34, ang, 48 + c, 'gtr') }; })(),
          bass: (() => { const len = blues ? meter : L(); return { len, notes: blues ? [[0, 0, 3], [4, 0, 2], [6, 7, 2], [8, 10, 2], [10, 7, 2], [12, 5, 2], [14, 3, 2]].filter(n => n[0] < len) : line(R, len, 28, 47, 0.36, ang * 0.8, 36 + c, 'bass') }; })(),
          drums: (() => { const len = blues ? meter : L(); return { len, notes: drumCell(R, len, blues, meter) }; })(),
          marimba: (() => { const len = L(); return { len, notes: line(R, len, 64, 88, 0.55, ang, 60 + c, 'mar') }; })(),
          harp: (() => { const len = blues ? meter * 2 : L(); return { len, notes: line(R, len, 64, 84, 0.18, ang * 0.5, 60 + c, 'harp').map(n => [n[0], n[1], n[2] + 3, n[3]]) }; })(),
        };
        parts.push({ id: String.fromCharCode(65 + i), meter, blues, centre: c, roles, cells, tf: era.shuffle || era.horns ? 1 : r([1, 1, 0.85, 1.15, 1.25, 0.8]), squawkAt: R() });
      }
      // the form: blocks of whole parts, revisited, some cut off short
      const blocks = []; let pi = 0;
      for (let k = 0; k < 7 + Math.floor(R() * 5); k++) {
        const p = parts[pi], bars = (p.blues ? 4 : 2) + Math.floor(R() * 3), full = bars * p.meter, cut = k > 0 && R() < cutP;
        blocks.push({ pi, steps: cut ? Math.max(p.meter, Math.floor(full * (0.35 + 0.5 * R()))) : full, cut });
        pi = R() < 0.35 ? Math.floor(R() * parts.length) : (pi + 1) % parts.length;
      }
      blocks.push({ pi: -1, steps: 8, stop: true });             // the dead stop between pieces
      this.P = { sig: this.sig(), title: `${r(W1)} ${r(W2)}`, centre, parts, blocks, bi: 0, t: 0, tempo: era.tempo[0] + Math.floor(R() * (era.tempo[1] - era.tempo[0])), perf: this.P ? this.P.perf : 0 };
    }
    advance() {
      const c = this.ctl, R = this.R, era = ERAS[c.era], squawk = era.squawk * (c.squawk / 50);
      if (!this.P || this.P.sig !== this.sig()) this.build();
      let P = this.P; if (P.bi >= P.blocks.length) { const perf = P.perf + 1; this.build(); P = this.P; P.perf = perf; }
      const B = P.blocks[P.bi], notes = [], X = this.cast();
      const push = (inst, m, len, vel, part, off, pan, shape) => { if (inst && isFinite(m)) notes.push([inst, I()[inst].drum ? m : fit(m, inst), len, Math.max(0.05, Math.min(1, vel)), part, off || 0, pan === undefined ? null : pan, shape]); };
      let view;
      if (B.stop) view = { title: P.title, era: c.era, eraName: era.name, part: '—', meter: 16, unit: 4, stepInBar: P.t % 16, beat: P.t % 16 === 0 ? 0 : -1, beatInBar: P.t % 16 === 0 ? 0 : -1, cycles: [], stop: true };
      else {
        const p = P.parts[B.pi], t = P.t, ch = { root: p.centre, bass: p.centre, tones: [0, 4, 7, 10], scale: BLUES.slice(), sym: NAME[p.centre] + '7', deg: p.id };
        const at = (cell, fn) => { const pos = t % cell.len; for (const n of cell.notes) if (n[0] === pos) fn(n); };
        if (p.roles.drums && X.drums) at(p.cells.drums, n => push(X.drums, n[1], 0.5, n[2], 'drums'));
        if (p.roles.bass && X.bass) at(p.cells.bass, n => push(X.bass, 36 + p.centre + n[1], n[2], 0.72 + 0.1 * (n[0] === 0), 'bass'));
        if (X.slide) at(p.cells.slide, n => push(X.slide, 48 + p.centre + n[1], n[2], 0.62 + 0.15 * R(), 'slide', 0, null, R() < 0.35 ? `gl${R() < 0.6 ? '+' : '-'}${1 + Math.floor(R() * 2)}` : (R() < 0.15 ? 'gl-1:+1' : undefined)));
        if (p.roles.gtr2 && X.gtr2) at(p.cells.gtr2, n => { push(X.gtr2, 48 + p.centre + n[1], n[2], 0.55, 'second guitar'); if (!p.blues && R() < 0.3) push(X.gtr2, 48 + p.centre + n[1] + [6, 5, 11, 1][Math.floor(R() * 4)], n[2], 0.45, 'second guitar', 0.01); });
        if (p.roles.marimba && X.marimba) at(p.cells.marimba, n => push(X.marimba, 60 + p.centre + n[1], n[2], 0.78 + 0.15 * (n[0] === 0), 'marimba'));
        if (p.roles.harp && X.harp) at(p.cells.harp, n => push(X.harp, 60 + p.centre + n[1], n[2], 0.7, 'harmonica', 0, null, R() < 0.55 ? `gl${R() < 0.5 ? '-1' : '+1'}` : (R() < 0.3 ? 'gl-2:+2' : undefined)));
        // horn section (1972): stabs on the bass's accents
        if (era.horns && p.roles.horns && t % p.meter === 6 && (Math.floor(t / p.meter) % 2 === 1)) for (const [inst, d] of [[X.tpt, 76], [X.ten, 67], [X.tbn, 58]]) push(inst, d + p.centre - 12 * (d > 70 ? 0 : 0) + (d === 67 ? 3 : d === 58 ? 7 : 0) - 12, 1.5, 0.7, 'horns');
        // squalls: bursts of free sax and honking bass clarinet
        if (p.roles.squawk && R() < 0.5) {
          const pb = (t % (p.meter * 2)) / (p.meter * 2), inBurst = Math.abs(pb - p.squawkAt) < 0.22 * Math.min(1.5, squawk + 0.3);
          if (inBurst && X.sax && R() < 0.75) push(X.sax, 66 + p.centre + Math.floor(R() * 18) - 6 + (R() < 0.3 ? 6 : 0), 1 + Math.floor(R() * 2), 0.8 + 0.2 * R(), 'squall', 0, null, R() < 0.5 ? `gl${R() < 0.5 ? '+' : '-'}${1 + Math.floor(R() * 3)}` : undefined);
          if (inBurst && X.bclar && R() < 0.25) push(X.bclar, 40 + p.centre + [0, 6, 1, 11][Math.floor(R() * 4)], 2, 0.8, 'squall', 0, null, 'gl-1');
        }
        const bar = Math.floor(t / p.meter), sib = t % p.meter;
        view = { unit: 4, title: P.title, era: c.era, eraName: era.name, part: p.id, partIdx: B.pi, blues: p.blues, meter: p.meter, stepInBar: sib, bar, cut: B.cut, blockIdx: P.bi, blocks: P.blocks.map(b => b.stop ? '·' : P.parts[b.pi].id), cutFlags: P.blocks.map(b => !!b.cut),
          beat: sib === 0 ? 0 : -1, beatInBar: sib === 0 ? 0 : -1, keyPc: p.centre, minor: false, key: NAME[p.centre] + ' blues', chord: ch.sym,
          cycles: ['slide', 'gtr2', 'bass', 'drums', 'marimba', 'harp'].filter(k => k === 'slide' || p.roles[k]).map(k => [ROLE_LAB[k], p.cells[k].len, t % p.cells[k].len]),
          bars: [[[ch, 4]], [[ch, 4]], [[ch, 4]], [[ch, 4]]], beatsL: new Array(16).fill(ch), barStart: [0, 4, 8, 12], idx: Math.floor(t / 4) % 16, tempoNow: Math.round(this.tempo()) };
      }
      view.perf = P.perf + 1;
      P.t++; if (P.t >= B.steps) { P.bi++; P.t = 0; }
      this.step++;
      return { step: this.step - 1, notes, view };
    }
  }

  // ── the picture: a painter's canvas: every note lays down a gestural stroke in its instrument's colour (ochre, black,
  //    oxblood, cream, blue) that slowly sinks into the ground; on the right, each part's cycle as a ring, ticking round
  //    at its own length, so you can see the parts slip against each other ──
  const PAINT = { slide: '#c8872c', 'second guitar': '#141414', bass: '#6e1f1a', drums: '#2d3e63', marimba: '#e9dcc0', harmonica: '#3f6e4a', squall: '#b0332a', horns: '#d9a441' };
  let layer = null, painted = -1, salt = 0;
  function draw(cx, W, H, s) {
    if (!(W > 1 && H > 1)) return;
    const v = s.at && s.at.view, now = s.now, sc = W / 1000;
    if (!layer || layer.width !== Math.round(W * 0.68) || layer.height !== H) { layer = document.createElement('canvas'); layer.width = Math.round(W * 0.68); layer.height = H; const g = layer.getContext('2d'); g.fillStyle = '#e8dcc2'; g.fillRect(0, 0, layer.width, H); painted = -1; }
    if (now < painted - 1) { const g0 = layer.getContext('2d'); g0.fillStyle = '#e8dcc2'; g0.fillRect(0, 0, layer.width, H); painted = -1; }
    const g = layer.getContext('2d'), LW = layer.width;
    g.fillStyle = 'rgba(232,220,194,0.005)'; g.fillRect(0, 0, LW, H);
    for (const e of s.timeline) { if (e.t <= painted || e.t > now) continue; painted = e.t; salt++;
      for (const n of e.notes) { const col = PAINT[n[4]] || '#444', h = ((n[1] * 7919 + salt * 31) % 997) / 997, x = (0.06 + 0.88 * ((n[1] % 24) / 24 * 0.2 + h * 0.8)) * LW, y = (1 - ((n[1] - 28) / 70)) * H * 0.9 + 0.05 * H;
        const ang = h * Math.PI * 2, bend = ((n[1] * 131 + salt * 17) % 97 / 97 - 0.5) * 2.6, len = (14 + 50 * n[3] + 10 * n[2]) * sc, w = (3 + 9 * n[3]) * sc;
        g.strokeStyle = col; g.globalAlpha = 0.7 + 0.3 * n[3]; g.lineCap = 'round'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y);
        g.quadraticCurveTo(x + Math.cos(ang + bend) * len * 0.6, y + Math.sin(ang + bend) * len * 0.6, x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke();
        if (n[4] === 'drums') { g.fillStyle = col; g.beginPath(); g.arc(x, y, w * 0.9, 0, Math.PI * 2); g.fill(); }
        g.globalAlpha = 1; } }
    cx.fillStyle = '#211c17'; cx.fillRect(0, 0, W, H); cx.drawImage(layer, 0, 0);
    // the rings
    const x0 = W * 0.68;
    if (v && v.cycles) {
      const rows = v.cycles.length, rh = Math.min(70 * sc, (H - 90 * sc) / Math.max(1, rows));
      v.cycles.forEach(([lab, len, pos], i) => { const cxr = x0 + 52 * sc, cyr = 70 * sc + i * rh + rh / 2, R = Math.min(26 * sc, rh * 0.42);
        cx.strokeStyle = 'rgba(232,220,194,.35)'; cx.lineWidth = 1.5 * sc; cx.beginPath(); cx.arc(cxr, cyr, R, 0, Math.PI * 2); cx.stroke();
        for (let k = 0; k < len; k++) { const a = -Math.PI / 2 + k / len * Math.PI * 2; cx.fillStyle = k === pos ? '#c8872c' : 'rgba(232,220,194,.45)'; cx.beginPath(); cx.arc(cxr + Math.cos(a) * R, cyr + Math.sin(a) * R, (k === pos ? 4.5 : 2) * sc, 0, Math.PI * 2); cx.fill(); }
        cx.fillStyle = '#e8dcc2'; cx.font = `${Math.round(11.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.fillText(`${lab}: every ${len}`, cxr + R + 12 * sc, cyr); });
    }
    cx.textBaseline = 'alphabetic'; cx.textAlign = 'left';
    if (v) {
      cx.fillStyle = '#211c17'; cx.font = `600 ${Math.round(24 * sc)}px "IBM Plex Serif", Georgia, serif`; cx.fillText(v.title, 22 * sc, 40 * sc);
      cx.font = `${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(v.stop ? `${v.eraName} · stop` : `${v.eraName} · part ${v.part} in ${v.meter}/16${v.blues ? ' (blues)' : ''} · ${v.key} · ${v.tempoNow} BPM`, 22 * sc, 60 * sc);
      if (v.blocks) { const n = v.blocks.length, w = (LW - 44 * sc) / n; v.blocks.forEach((b, i) => { cx.fillStyle = i === v.blockIdx ? '#c8872c' : 'rgba(33,28,23,.25)'; cx.fillRect(22 * sc + i * w, H - 34 * sc, w - 3 * sc, 14 * sc); cx.fillStyle = i === v.blockIdx ? '#211c17' : 'rgba(33,28,23,.7)'; cx.font = `${Math.round(10 * sc)}px "IBM Plex Mono", monospace`; cx.fillText(b + (v.cutFlags[i] ? '✂' : ''), 22 * sc + i * w + 3 * sc, H - 38 * sc); }); }
    } else { cx.fillStyle = '#211c17'; cx.font = `${Math.round(18 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText('Press Play', LW / 2, H * 0.45); }
  }

  const INSTS = ['lgtr', 'rgtr', 'ebass', 'kit', 'marimba', 'harp', 'soprano', 'tenor', 'bassclar', 'trumpet', 'trombone', 'steel', 'guitar', 'upright', 'vibes'];
  window.Proc.engine({
    name: 'algobeefheart', Score: BeefheartScore, seed: 1969, instruments: INSTS,
    lead: { parts: ['slide', 'harmonica', 'squall'], inst: 'lgtr', note: 'the slide guitar, the harmonica and the horn squalls (no synthetic voices: his voice is left out; record your own below)' },
    defaults: { era: 'trout', tempo: 0, knots: 70, squawk: 50, cut: 60, ens: ['lgtr', 'rgtr', 'ebass', 'kit', 'marimba', 'harp', 'soprano', 'bassclar', 'tenor', 'trumpet', 'trombone'],
      vol: { lgtr: 1.5, rgtr: 0.6, ebass: 0.2, kit: 1.2, marimba: 1.8, harp: 1.1, soprano: 0.55, tenor: 1.4, bassclar: 0.75, trumpet: 1.3, trombone: 0.8, steel: 0.9, guitar: 0.8, upright: 0.4, vibes: 0.6 } },
    controls: [
      { type: 'seg', key: 'era', label: 'Record', options: [['safe', 'Safe as Milk'], ['trout', 'Trout Mask'], ['clear', 'Clear Spot'], ['radar', 'Radar Station']],
        info: 'Safe as Milk (1967): Delta blues and boogie, slide guitar and harmonica, a steady shuffle. Trout Mask Replica (1969; with Lick My Decals Off, 1970): the knotted style: every part in its own cycle, meters and tempos changing block by block, drums composed like a melody, free sax squalls. Clear Spot (1972; with The Spotlight Kid): tighter and funkier blues, a horn section. Doc at the Radar Station (1980; with Ice Cream for Crow): the knots again, sharper, with marimba lines.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 180, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute. At 0 each piece keeps its own tempo, and in the knotted eras each block can be faster or slower than the last.' },
      { type: 'range', key: 'knots', label: 'Knots', min: 0, max: 100, fmt: x => x < 25 ? 'all in step' : x < 70 ? 'slipping' : 'knotted', info: 'How often a part repeats in a cycle of its own length (5, 7, 9, 11, 13 sixteenths…) rather than the bar\'s, so the parts slide against each other and meet only now and then. Also bends the lines further from the blues scale into tritones and minor ninths.' },
      { type: 'range', key: 'squawk', label: 'Squawk', min: 0, max: 100, fmt: x => x + '%', info: 'How much free saxophone and bass clarinet bursts through: Van Vliet played soprano and tenor sax and bass clarinet in squalls of overblown, bent notes.' },
      { type: 'range', key: 'cut', label: 'Cut-ups', min: 0, max: 100, fmt: x => x < 25 ? 'whole parts' : x < 70 ? 'cut' : 'chopped', info: 'How often a block is cut off before it finishes, mid-bar if need be, and the next one starts with no transition.' },
    ],
    onStep: (r, t, d, kit) => { if (window.VoiceStudio) window.VoiceStudio.onStep(r, t, d, kit); },
    describe: s => `${ERAS[s.era].name}: parts in their own cycles, blocks in changing meters, the blues bent out of shape.`,
    draw,
  });
  window.BeefheartScore = BeefheartScore;
  window.BeefheartLab = { ERAS, PAINT };
})();
