/* Analysis views for AlgoMiles and AlgoColtrane: the harmony of the form with Roman numerals and key areas, the key
   centres as a path round the circle of fifths (the Coltrane cycle shows as a triangle), what the soloists play against
   the changes, the rhythmic feel and the drums, and how the comping answers the soloist. All of it is measured from the
   notes played and the chords they were played over. */
(function () {
  'use strict';
  const Lab = window.ProcLab, J = window.Jazz, { NAMES, PAL, INK, DIM, FAINT, mmss } = Lab.util;
  const ROM = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'];
  const DEG = ['root', '♭9', '9th', '♯9 / minor 3rd', 'major 3rd', '11th', '♯11 / ♭5', '5th', '♭13 / ♯5', '13th / 6th', '♭7th', 'major 7th'];
  const SCALES = { '0,2,4,5,7,9,11': 'Ionian (major)', '0,2,4,6,7,9,11': 'Lydian', '0,2,3,5,7,9,10': 'Dorian', '0,2,4,5,7,9,10': 'Mixolydian', '0,1,3,5,6,8,10': 'Locrian',
    '0,2,3,5,6,8,9,11': 'diminished (whole–half)', '0,2,3,5,7,9,11': 'melodic minor', '0,1,3,4,6,8,10': 'altered (super-Locrian)', '0,1,3,4,6,7,9,10': 'half–whole diminished', '0,2,4,6,7,9,10': 'Lydian dominant' };
  const FN = { T: '#8fd16f', PD: '#7fb7d9', D: '#e8a23a', sec: '#c8b6ff', sub: '#f0b8d0', col: '#7fd1c2', other: 'rgba(255,255,255,.6)' };
  const FNNAME = { T: 'tonic', PD: 'predominant', D: 'dominant', sec: 'secondary (tonicizes another chord)', sub: 'tritone substitute', col: 'Coltrane substitution', other: 'colour chord' };
  const SECTION = { intro: 'Intro', head: 'Head', solo: 'Solo', trade: 'Trading fours', tag: 'Tag', invocation: 'Invocation', storm: 'Free', calm: 'Calm', vamp: 'Vamp', groove: 'Groove', fade: 'Fade', pedal: 'Pedal' };
  const label = n => (window.Proc.INSTRUMENTS[n] || {}).label || n;
  const GM = { 35: 'kick', 36: 'kick', 37: 'side stick', 38: 'snare', 40: 'snare', 39: 'clap', 42: 'hi-hat', 44: 'hi-hat (foot)', 46: 'open hi-hat', 41: 'low tom', 43: 'tom', 45: 'tom', 47: 'tom', 48: 'high tom', 50: 'high tom', 49: 'crash', 57: 'crash', 51: 'ride', 59: 'ride', 53: 'ride bell', 55: 'splash', 52: 'china' };

  // ── harmonic analysis of a form: chords collapsed into spans, each with a key, a Roman numeral and a function ──
  const cache = new WeakMap();
  // a tab can name the key itself (a modal vamp's tonic is its first chord, whatever the chords around it suggest)
  const hintOf = v => Lab.config.keyHint ? Lab.config.keyHint(v) : null;
  function analyze(beats, hint) {
    if (!beats || !beats.length) return null;
    if (cache.has(beats)) return cache.get(beats);
    const segs = [];
    beats.forEach((c, b) => { const s = segs[segs.length - 1]; if (s && s.c.sym === c.sym && s.b0 + s.n === b) s.n++; else segs.push({ c, b0: b, n: 1 }); });
    const N = segs.length, nx = i => segs[(i + 1) % N].c, isDom = c => c.kind === 'dom' || c.kind === 'alt';
    const down5 = (a, b) => ((b.root - a.root) % 12 + 12) % 12 === 5, downHalf = (a, b) => ((b.root - a.root) % 12 + 12) % 12 === 11;
    // a key's tonic: a major chord, a minor sixth, a chord a dominant resolves to, or a chord held four bars or more (a mode)
    const modal = i => segs[i].n >= 16 && ['min', 'dom', 'sus', 'maj'].includes(segs[i].c.kind);
    const tonicLike = i => { const c = segs[i].c, p = segs[(i - 1 + N) % N].c; return modal(i) || c.kind === 'maj' || c.kind === 'mmaj' || (c.kind === 'min' && /6/.test(c.sym)) || ((c.kind === 'min' || c.kind === 'maj') && isDom(p) && (down5(p, c) || downHalf(p, c)) && N > 1); };
    let fallback = { pc: segs[0].c.root, minor: segs[0].c.kind === 'min' || segs[0].c.kind === 'hdim', mode: null };
    segs.forEach((s, i) => {
      let key = null;
      for (let k = 0; k < Math.min(N, 12); k++) { const j = (i + k) % N; if (tonicLike(j)) { const c = segs[j].c; key = { pc: c.root, minor: c.kind !== 'maj' && c.kind !== 'dom' && c.kind !== 'sus', mode: modal(j) ? { min: 'Dorian', dom: 'Mixolydian', sus: 'Mixolydian', maj: c.scale.includes(6) ? 'Lydian' : 'Ionian' }[c.kind] : null }; break; } }
      s.key = hint || key || fallback;
    });
    const base = (c, key) => { const d = ((c.root - key.pc) % 12 + 12) % 12; let r = ROM[d]; if (['min', 'hdim', 'dim', 'mmaj'].includes(c.kind)) r = r.toLowerCase().replace('♭', '♭'); return r; };
    const suf = c => ({ maj: /6/.test(c.sym) ? '6' : /maj7/.test(c.sym) ? 'maj7' : '', min: /6/.test(c.sym) ? '6' : /m7/.test(c.sym) ? '7' : '', hdim: 'ø7', dim: '°7', dom: c.sym.includes('♭9') ? '7♭9' : '7', alt: '7alt', sus: '7sus', mmaj: '(maj7)' }[c.kind] || '');
    segs.forEach((s, i) => {
      const c = s.c, n = nx(i), key = s.key;
      s.rn = base(c, key) + suf(c); s.fn = 'other';
      if (isDom(c) && N > 1 && down5(c, n)) { if (n.root === key.pc) { s.rn = 'V' + suf(c); s.fn = 'D'; } else { s.rn = 'V' + suf(c) + '/' + base(n, key); s.fn = 'sec'; } s.to = (i + 1) % N; }
      else if (isDom(c) && N > 1 && downHalf(c, n)) { s.rn = 'subV' + suf(c) + (n.root === key.pc ? '' : '/' + base(n, key)); s.fn = 'sub'; s.to = (i + 1) % N; }
      else if (c.root === key.pc && c.kind !== 'dom') s.fn = 'T';
      else if (['IV', 'ii', 'iv', 'iiø', '♭VI'].includes(base(c, key))) s.fn = 'PD';
    });
    segs.forEach((s, i) => {                               // the ii of a ii–V: bracketed, and labelled by what the V tonicizes
      const n = segs[(i + 1) % N];
      if ((s.c.kind === 'min' || s.c.kind === 'hdim') && N > 1 && isDom(n.c) && down5(s.c, n.c) && n.to !== undefined) {
        s.ii = true; const t = segs[n.to].c;
        if (t.root !== s.key.pc) { s.rn = (s.c.kind === 'hdim' ? 'iiø7' : 'ii7') + '/' + base(t, s.key); s.fn = 'sec'; } else s.fn = 'PD';
      }
    });
    const keyName = k => NAMES[k.pc] + (k.mode ? ' ' + k.mode : k.minor ? ' minor' : ' major');
    const r = { segs, keyName, segAt: b => { let lo = 0, hi = N - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (segs[m].b0 <= b) lo = m; else hi = m - 1; } return segs[lo]; } };
    cache.set(beats, r); return r;
  }
  const scaleName = c => SCALES[c.scale.join(',')] || 'scale of ' + c.scale.length + ' notes';
  const chordOf = e => e && e.view && e.view.beatsL ? e.view.beatsL[e.view.idx] : null;
  function classify(m, c) {
    const rel = ((m - c.root) % 12 + 12) % 12, tones = c.tones.map(t => t % 12);
    const kind = tones.includes(rel) ? 'chord' : c.scale.includes(rel) ? 'tension' : 'outside';
    const guide = tones.length >= 4 && (rel === tones[1] || rel === tones[3]);
    return { rel, kind, guide };
  }
  const CLS = { chord: '#8fd16f', tension: '#e8a23a', outside: '#e06f6f' };
  const lastEntry = S => { const i = S.entryAt(Lab.frozen ?? S.now); return i >= 0 ? S.tl[i] : null; };

  // ── what every tab-wide view needs to know about this music ──
  let prevChord = null;
  Lab.config = {
    quarter: 1, swing: true,
    title: P => { const e = P.timeline[0]; return e && e.view ? e.view.title : P.cfg.name; },
    harmony: (e, i) => { if (i === 0) prevChord = null; const v = e.view; if (!v || !v.beatsL || v.free) return null; const c = v.beatsL[v.idx]; if (c === prevChord) return null; prevChord = c; return c; },
    form: [
      { label: 'Section', get: v => SECTION[v.section] || v.section || '' },
      { label: 'Player', get: v => v.who && ['solo', 'trade', 'head', 'storm'].includes(v.section) ? (v.section === 'head' ? 'head: ' : '') + label(v.who) : '' },
      { label: 'Key area', get: v => { if (v.free || !v.beatsL) return v.free ? 'free' : ''; const A = analyze(v.beatsL, hintOf(v)); return A ? A.keyName(A.segAt(v.idx).key) : ''; } },
      { label: 'Chorus', get: (v, e) => chorusOf(v, e) },
    ],
    drumName: m => GM[m] || 'drum ' + m,
    why(f, S) {
      if (window.Proc.INSTRUMENTS[f.inst] && window.Proc.INSTRUMENTS[f.inst].drum) return `${GM[f.m] || 'drum'}${f.off % 1 ? `, ${(f.off % 1).toFixed(2)} of the way through beat ${(f.e.view.beat || 0) + 1}` : ` on beat ${(f.e.view.beat || 0) + 1}`} of bar ${(f.e.view.bar || 0) + 1}.`;
      const c = chordOf(f.e); if (!c || f.e.view.free) return 'Free section: no fixed chord, so the note is chosen for its contour and register.';
      const A = analyze(f.e.view.beatsL, hintOf(f.e.view)), s = A.segAt(f.e.view.idx), k = classify(f.m, c);
      return `Played over <b>${c.sym}</b> (${s.rn} in ${A.keyName(s.key)}, ${FNNAME[s.fn]}${f.e.view.subs && f.e.view.subs[f.e.view.idx] ? ', a Coltrane substitution' : ''}): it is the chord's <b>${DEG[k.rel]}</b>, so a <b>${k.kind === 'chord' ? 'chord tone' : k.kind === 'tension' ? 'tension from the chord-scale' : 'note outside the chord-scale'}</b>${k.guide ? ' and a guide tone' : ''}. Chord-scale: ${NAMES[c.root]} ${scaleName(c)}. Bar ${(f.e.view.bar || 0) + 1}, beat ${(f.e.view.beat || 0) + 1}.`;
    },
  };
  // the chorus count within a section: a new chorus each time the form comes round (entries arrive in order)
  const CH = { sec: null, who: null, idx: -1, n: 0 };
  function chorusOf(v, e) {
    if (e === window.ProcPlayer.timeline[0]) Object.assign(CH, { sec: null, who: null, idx: -1, n: 0 });
    if (!['solo', 'head'].includes(v.section) || !v.beatsL) { CH.sec = v.section; return ''; }
    if (CH.sec !== v.section || CH.who !== v.who) CH.n = 1; else if (v.idx < CH.idx) CH.n++;
    CH.sec = v.section; CH.who = v.who; CH.idx = v.idx; return 'chorus ' + CH.n;
  }

  // ── Harmony: the lead sheet analysed ──
  Lab.add({
    id: 'harmony', label: 'Harmony',
    about: 'The form as a lead sheet, analysed. Under each chord, its Roman numeral in the key it belongs to, coloured by function: green tonic, blue predominant, orange dominant, violet secondary (a V or ii–V of a chord other than the tonic), pink tritone substitute; Coltrane substitutions in teal. Brackets join ii–V pairs; a key name marks each new key area. The numerals come from the chords\' own motion (a dominant falling a fifth or a half step to its target), so they are an analysis, and a cautious one.',
    draw(cx, W, H, S) {
      const e = lastEntry(S), v = e && e.view, sc = W / 1000;
      if (!v || !v.beatsL) return v && v.free ? 'No chord changes in this section (free playing).' : 'Press Play to see the changes analysed.';
      const A = analyze(v.beatsL, hintOf(v)), bars = v.bars, perRow = bars.length > 32 ? 8 : 4, rows = Math.ceil(bars.length / perRow);
      const top = 64 * sc, rh = Math.min(62 * sc, (H - top - 10 * sc) / rows), bw = (W - 40 * sc) / perRow, cur = A.segAt(v.idx);
      cx.textBaseline = 'alphabetic'; cx.textAlign = 'left';
      cx.fillStyle = INK; cx.font = `600 ${Math.round(16 * sc)}px "IBM Plex Serif", Georgia, serif`; cx.fillText(v.title || '', 20 * sc, 26 * sc);
      cx.font = `${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM;
      cx.fillText(v.free ? 'Free: no changes in this section.' : `Now: ${cur.c.sym} = ${cur.rn} in ${A.keyName(cur.key)} · ${FNNAME[cur.fn]} · scale: ${NAMES[cur.c.root]} ${scaleName(cur.c)}`, 20 * sc, 46 * sc);
      const xy = b => { const bi = v.barStart.findIndex((s, i) => s <= b && (v.barStart[i + 1] === undefined || v.barStart[i + 1] > b)); const q = b - v.barStart[bi], bl = (v.barStart[bi + 1] ?? v.beatsL.length) - v.barStart[bi]; return [20 * sc + (bi % perRow) * bw + 6 * sc + q * (bw - 10 * sc) / Math.max(4, bl), top + Math.floor(bi / perRow) * rh, bi]; };
      for (let i = 0; i < bars.length; i++) { const x = 20 * sc + (i % perRow) * bw, y = top + Math.floor(i / perRow) * rh; cx.fillStyle = i === v.bar && !v.free ? 'rgba(232,162,58,.16)' : 'rgba(255,255,255,.03)'; cx.fillRect(x + 1, y + 1, bw - 2, rh - 2); cx.fillStyle = 'rgba(255,255,255,.18)'; cx.fillRect(x, y + 4, 1, rh - 8); }
      let prevKey = null; const fs = Math.round((rows > 12 ? 10 : 12.5) * sc);
      A.segs.forEach((s, i) => {
        const [x, y] = xy(s.b0), isSub = v.subs && v.subs[s.b0];
        if (!prevKey || prevKey.pc !== s.key.pc || prevKey.minor !== s.key.minor) { cx.fillStyle = '#7fd1c2'; cx.font = `600 ${Math.round(9.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(NAMES[s.key.pc] + (s.key.minor ? 'm' : ''), x, y + 11 * sc); }
        prevKey = s.key;
        cx.font = `${s === cur ? '600 ' : ''}${fs}px "IBM Plex Sans", sans-serif`; cx.fillStyle = isSub ? '#7fd1c2' : s === cur ? '#fff' : 'rgba(255,255,255,.78)'; cx.fillText(s.c.sym, x, y + rh * 0.5);
        cx.font = `${Math.round(fs * 0.86)}px "IBM Plex Serif", Georgia, serif`; cx.fillStyle = isSub ? FN.col : FN[s.fn]; cx.fillText(s.rn, x, y + rh * 0.8);
        if (s.ii) { const n = A.segs[(i + 1) % A.segs.length], [x2, y2] = xy(n.b0); if (y2 === y && x2 > x) { cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 1.2 * sc; cx.beginPath(); cx.moveTo(x, y + rh * 0.88); cx.lineTo(x, y + rh * 0.94); cx.lineTo(x2 + 24 * sc, y + rh * 0.94); cx.lineTo(x2 + 24 * sc, y + rh * 0.88); cx.stroke(); } }
      });
      if (!v.free) { const [x, y] = xy(v.idx); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(x - 3 * sc, y + rh * 0.5 - 4 * sc, 2.5 * sc, 0, Math.PI * 2); cx.fill(); }
      const keys = [...new Set(A.segs.map(s => A.keyName(s.key)))];
      return `${keys.length} key area${keys.length > 1 ? 's' : ''} in this form: ${keys.slice(0, 8).join(', ')}${keys.length > 8 ? '…' : ''}`;
    },
  });

  // ── Key cycle: the key centres round the circle of fifths ──
  Lab.add({
    id: 'keys', label: 'Key cycle',
    about: 'The keys the form passes through, round the circle of fifths (major keys outside, minor keys inside, under their relative majors). Each arrow is a move to a new key area; a dot grows with the time the form spends in that key. Coltrane changes appear as a triangle: three keys a major third apart, equally spaced round the circle. With the Coltrane substitution on, the dashed path is the chart before substitution. The strip below is the form, coloured by key, with the playhead.',
    draw(cx, W, H, S) {
      const e = lastEntry(S), v = e && e.view, sc = W / 1000;
      if (!v || !v.beatsL) return v && v.free ? 'No key centre in this section (free playing).' : 'Press Play to see the key centres.';
      const A = analyze(v.beatsL, hintOf(v)), cxm = W * 0.34, cym = H * 0.46, R1 = Math.min(H * 0.36, W * 0.24), R2 = R1 * 0.64;
      const posOf = k => { const pc = k.minor ? (k.pc + 3) % 12 : k.pc, a = ((pc * 7) % 12) / 12 * Math.PI * 2 - Math.PI / 2, r = k.minor ? R2 : R1; return [cxm + Math.cos(a) * r, cym + Math.sin(a) * r]; };
      cx.strokeStyle = FAINT; cx.lineWidth = 1; for (const r of [R1, R2]) { cx.beginPath(); cx.arc(cxm, cym, r, 0, Math.PI * 2); cx.stroke(); }
      cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      for (let pc = 0; pc < 12; pc++) { const [x, y] = posOf({ pc, minor: false }), [x2, y2] = posOf({ pc: (pc + 9) % 12, minor: true }); cx.fillStyle = DIM; cx.fillText(NAMES[pc], cxm + (x - cxm) * 1.16, cym + (y - cym) * 1.16); cx.fillStyle = 'rgba(255,255,255,.35)'; cx.fillText(NAMES[(pc + 9) % 12].toLowerCase(), cxm + (x2 - cxm) * 0.78, cym + (y2 - cym) * 0.78); }
      const path = A => { const out = []; for (const s of A.segs) { const l = out[out.length - 1]; if (l && l.k.pc === s.key.pc && l.k.minor === s.key.minor) l.n += s.n; else out.push({ k: s.key, n: s.n }); } return out; };
      const arrows = (seq, dashed, col) => {
        cx.setLineDash(dashed ? [6 * sc, 5 * sc] : []); cx.strokeStyle = col; cx.lineWidth = (dashed ? 1.5 : 2.4) * sc;
        for (let i = 0; i < seq.length; i++) { const a = posOf(seq[i].k), b = posOf(seq[(i + 1) % seq.length].k); if (seq.length < 2 || (a[0] === b[0] && a[1] === b[1])) continue;
          const mx = (a[0] + b[0]) / 2 + (cym - (a[1] + b[1]) / 2) * 0.12, my = (a[1] + b[1]) / 2 - (cxm - (a[0] + b[0]) / 2) * 0.12;
          cx.beginPath(); cx.moveTo(a[0], a[1]); cx.quadraticCurveTo(mx, my, b[0], b[1]); cx.stroke();
          if (!dashed) { const ang = Math.atan2(b[1] - my, b[0] - mx), hx = b[0] - Math.cos(ang) * 12 * sc, hy = b[1] - Math.sin(ang) * 12 * sc; cx.fillStyle = col; cx.beginPath(); cx.moveTo(hx, hy); cx.lineTo(hx - Math.cos(ang - 0.4) * 9 * sc, hy - Math.sin(ang - 0.4) * 9 * sc); cx.lineTo(hx - Math.cos(ang + 0.4) * 9 * sc, hy - Math.sin(ang + 0.4) * 9 * sc); cx.fill(); } }
        cx.setLineDash([]);
      };
      // the chart before substitution, when the Coltrane substitution is on
      const sp = S.P.score && S.P.score.P;
      if (v.subs && v.subs.some(Boolean) && sp && sp.text) { const O = analyze(J.chart(sp.text).beats); if (O) arrows(path(O), true, 'rgba(255,255,255,.45)'); }
      const seq = path(A); arrows(seq, false, '#e8a23a');
      const tot = {}; for (const p of seq) { const k = p.k.pc + (p.k.minor ? 'm' : ''); tot[k] = (tot[k] || 0) + p.n; }
      const cur = A.segAt(v.idx).key, mxN = Math.max(...Object.values(tot));
      for (const [k, n] of Object.entries(tot)) { const key = { pc: parseInt(k), minor: k.endsWith('m') }, [x, y] = posOf(key), on = key.pc === cur.pc && key.minor === cur.minor; cx.fillStyle = on ? '#7fd1c2' : '#e8a23a'; cx.beginPath(); cx.arc(x, y, (6 + 10 * n / mxN) * sc, 0, Math.PI * 2); cx.fill(); }
      // a major-thirds cycle?
      const maj = [...new Set(seq.filter(p => !p.k.minor).map(p => p.k.pc))]; let tri = null;
      for (const a of maj) if (maj.includes((a + 4) % 12) && maj.includes((a + 8) % 12)) tri = [a, (a + 4) % 12, (a + 8) % 12];
      if (tri) { cx.strokeStyle = 'rgba(127,209,194,.55)'; cx.lineWidth = 1.2 * sc; cx.beginPath(); tri.forEach((pc, i) => { const [x, y] = posOf({ pc, minor: false }); cx[i ? 'lineTo' : 'moveTo'](x, y); }); cx.closePath(); cx.stroke(); }
      // the form as a strip of keys
      const x0 = W * 0.66, wS = W - 30 * sc - x0, L = v.beatsL.length; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
      cx.fillStyle = INK; cx.font = `600 ${Math.round(15 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(A.keyName(cur), x0, H * 0.16);
      cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM; cx.fillText('key area now', x0, H * 0.16 + 18 * sc);
      cx.fillText(`${seq.length} move${seq.length === 1 ? '' : 's'} between ${Object.keys(tot).length} key${Object.keys(tot).length === 1 ? '' : 's'} per chorus`, x0, H * 0.16 + 40 * sc);
      if (tri) { cx.fillStyle = '#7fd1c2'; cx.fillText('Keys a major third apart: the Coltrane cycle', x0, H * 0.16 + 58 * sc); }
      const yS = H * 0.62, hS = 22 * sc;
      for (const s of A.segs) { cx.fillStyle = PAL[(s.key.pc * 7 + (s.key.minor ? 5 : 0)) % PAL.length]; cx.globalAlpha = 0.75; cx.fillRect(x0 + s.b0 / L * wS, yS, Math.max(1, s.n / L * wS - 1), hS); }
      cx.globalAlpha = 1; cx.fillStyle = '#fff'; cx.fillRect(x0 + v.idx / L * wS, yS - 5 * sc, 2 * sc, hS + 10 * sc);
      cx.fillStyle = DIM; cx.fillText('the form, by key', x0, yS + hS + 18 * sc);
      return tri ? 'The keys form a triangle of major thirds: Coltrane changes.' : `Key areas: ${Object.keys(tot).map(k => NAMES[parseInt(k)] + (k.endsWith('m') ? ' minor' : '')).join(', ')}`;
    },
  });

  // ── Solo analysis: the soloists against the changes ──
  const spanMemo = { n: 0, by: {} };
  const SOLO = { n: 0, by: {}, cur: null, chorus: [], lastIdx: -1, lastWho: null };
  function soloReset() { spanMemo.n = 0; spanMemo.by = {}; SOLO.n = 0; SOLO.by = {}; SOLO.cur = null; SOLO.chorus = []; SOLO.lastIdx = -1; SOLO.lastWho = null; }
  function soloSync(S, part) {
    if (SOLO.part !== part) { soloReset(); SOLO.part = part; }
    const parts = part === 'head' ? ['head', 'theme'] : ['solo'];
    const flat = S.flat;
    for (; SOLO.n < flat.length; SOLO.n++) {
      const f = flat[SOLO.n]; if (f.t > S.now) break;
      if (!parts.includes(f.part) || window.Proc.INSTRUMENTS[f.inst].drum) continue;
      const c = chordOf(f.e), free = f.e.view.free;
      const B = SOLO.by[f.inst] = SOLO.by[f.inst] || { n: 0, chord: 0, tension: 0, outside: 0, guide: 0, free: 0, lo: 127, hi: 0, phrases: [], ph: null, beats: new Set(), motifs: {}, last: null };
      B.n++; B.lo = Math.min(B.lo, f.m); B.hi = Math.max(B.hi, f.m); B.beats.add(f.i);
      let k = null; if (c && !free) { k = classify(f.m, c); B[k.kind]++; if (k.guide) B.guide++; } else B.free++;
      const d = f.e.d;
      if (!B.ph || f.t - B.ph.end > d * 1.0) { if (B.ph) B.phrases.push((B.ph.end - B.ph.start) / d); B.ph = { start: f.t, end: f.t + f.dur, ints: [], d }; B.last = null; }
      else B.ph.end = Math.max(B.ph.end, f.t + f.dur);
      if (B.last !== null) { B.ph.ints.push(f.m - B.last); const n = B.ph.ints.length; if (n >= 3) { const key = B.ph.ints.slice(n - 3).map(x => (x > 0 ? '+' : '') + x).join(' '); B.motifs[key] = (B.motifs[key] || 0) + 1; } }
      B.last = f.m;
      // the chorus being played now, for the guide-tone chart
      if (SOLO.lastWho !== f.inst || f.e.view.idx < SOLO.lastIdx - 2) SOLO.chorus = [];
      SOLO.lastWho = f.inst; SOLO.lastIdx = f.e.view.idx; SOLO.cur = f.inst;
      SOLO.chorus.push({ x: f.e.view.idx + (f.off % 1), m: f.m, k });
    }
  }
  Lab.add({
    id: 'solo', label: 'Solos',
    options: [{ key: 'part', label: 'Line', choices: [['solo', 'Solos'], ['head', 'Head']], def: 'solo' }],
    about: 'Left: the guide-tone line of the form (the 3rds and 7ths of the chords, led smoothly from chord to chord: the line that spells the changes) and the current chorus of the soloist on top, each note coloured by what it is against its chord: green a chord tone, orange a tension from the chord-scale, red outside it. Right, for each soloist so far: how many notes are chord tones, tensions or outside, how many land on guide tones, notes per beat, the share of silence (space), the average phrase in beats, and the commonest three-interval motif with how often it returns. Miles\'s space and Coltrane\'s density show here as numbers.',
    reset: soloReset,
    draw(cx, W, H, S, o) {
      soloSync(S, o.part);
      const sc = W / 1000, e = lastEntry(S), v = e && e.view;
      if (!v || !v.beatsL) return 'Press Play: the solos are measured as they are played.';
      const L = v.beatsL.length, gx = 30 * sc, gw = W * 0.54 - gx, gy = 40 * sc, gh = H - gy - 30 * sc;
      // guide-tone line, led by the nearest step
      const gt = []; let prev = 64;
      for (let b = 0; b < L; b++) { const c = v.beatsL[b], t = c.tones.map(x => x % 12); const cand = t.length >= 4 ? [t[1], t[3]] : [t[1]]; let best = null, bd = 99; for (const pc of cand) for (let m = 52; m <= 80; m++) if (((m - c.root) % 12 + 12) % 12 === pc && Math.abs(m - prev) < bd) { bd = Math.abs(m - prev); best = m; } gt.push(best); prev = best; }
      const ms = SOLO.chorus.map(p => p.m).concat(gt); const lo = Math.min(...ms) - 2, hi = Math.max(...ms) + 2, y = m => gy + gh - (m - lo) / (hi - lo) * gh, x = b => gx + b / L * gw;
      for (let i = 0; i < v.bars.length; i++) { cx.fillStyle = FAINT; cx.fillRect(x(v.barStart[i]), gy, 1, gh); }
      cx.strokeStyle = 'rgba(127,209,194,.85)'; cx.lineWidth = 2.5 * sc; cx.beginPath(); gt.forEach((m, b) => { if (!b) cx.moveTo(x(b), y(m)); else { cx.lineTo(x(b), y(gt[b - 1])); cx.lineTo(x(b), y(m)); } }); cx.lineTo(x(L), y(gt[L - 1])); cx.stroke();
      for (const p of SOLO.chorus) { cx.fillStyle = p.k ? CLS[p.k.kind] : '#c8b6ff'; cx.beginPath(); cx.arc(x(p.x), y(p.m), (p.k && p.k.guide ? 4 : 2.6) * sc, 0, Math.PI * 2); cx.fill(); }
      cx.fillStyle = '#fff'; cx.fillRect(x(v.idx), gy, 2 * sc, gh);
      cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
      cx.fillText(SOLO.cur ? `${label(SOLO.cur)}, this chorus · teal: guide-tone line` : 'teal: the guide-tone line of the form', gx, 24 * sc);
      // the table
      const x0 = W * 0.58, who = Object.keys(SOLO.by); let yy = 30 * sc;
      if (!who.length) { cx.fillText(o.part === 'solo' ? 'No solo yet in this performance.' : 'The head has not been played yet.', x0, yy + 10 * sc); return 'Waiting for the first notes.'; }
      for (const n of who) {
        const B = SOLO.by[n], cl = B.chord + B.tension + B.outside || 1, beats = B.beats.size || 1;
        const phr = B.phrases.concat(B.ph ? [(B.ph.end - B.ph.start) / B.ph.d] : []), avg = phr.length ? phr.reduce((a, b) => a + b, 0) / phr.length : 0;
        const sounding = phr.reduce((a, b) => a + b, 0), space = Math.max(0, Math.min(1, 1 - sounding / spanBeats(n)));
        const mot = Object.entries(B.motifs).sort((a, b) => b[1] - a[1])[0];
        cx.fillStyle = S.color(n); cx.font = `600 ${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(label(n), x0, yy);
        const bw = W - 30 * sc - x0, bx = x0, by = yy + 8 * sc; let acc = 0;
        for (const kk of ['chord', 'tension', 'outside']) { const w = B[kk] / cl * bw; cx.fillStyle = CLS[kk]; cx.fillRect(bx + acc, by, w, 9 * sc); acc += w; }
        cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM;
        cx.fillText(`${B.n} notes · chord tones ${pct(B.chord, cl)} · tensions ${pct(B.tension, cl)} · outside ${pct(B.outside, cl)} · guide tones ${pct(B.guide, cl)}`, x0, by + 24 * sc);
        cx.fillText(`${(B.n / Math.max(1, spanBeats(n))).toFixed(2)} notes a beat · space ${Math.round(space * 100)}% · phrases avg ${avg.toFixed(1)} beats · range ${Lab.util.noteName(B.lo)}–${Lab.util.noteName(B.hi)}`, x0, by + 39 * sc);
        if (mot) cx.fillText(`commonest motif (intervals in semitones): ${mot[0]} ×${mot[1]}`, x0, by + 54 * sc);
        yy += 82 * sc; if (yy > H - 40 * sc) break;
      }
      return `${who.length} ${o.part === 'solo' ? 'soloist' : 'voice'}${who.length > 1 ? 's' : ''} measured · green chord tone, orange tension, red outside`;
    },
  });
  const pct = (a, b) => Math.round(100 * a / b) + '%';
  // how many beats of the performance so far were this soloist's solo (for density and space)
  function spanBeats(inst) {
    const P = window.ProcPlayer, tl = P.timeline, now = P.kit ? P.kit.ctx.currentTime : 0;
    if (spanMemo.n > tl.length) { spanMemo.n = 0; spanMemo.by = {}; }
    for (; spanMemo.n < tl.length && tl[spanMemo.n].t <= now; spanMemo.n++) { const v = tl[spanMemo.n].view; if (v && v.who && ((SOLO.part === 'solo' && (Lab.config.soloSections || ['solo']).includes(v.section)) || v.section === SOLO.part || (SOLO.part === 'head' && v.section === 'theme') || (SOLO.part === 'solo' && v.section === 'trade'))) spanMemo.by[v.who] = (spanMemo.by[v.who] || 0) + 1; }
    return spanMemo.by[inst] || 1;
  }

  // ── Feel: where the notes fall in the beat, the swing ratio, the drum pattern ──
  Lab.add({
    id: 'feel', label: 'Feel',
    about: 'Left: for each instrument, where its notes start within the beat over the last minute (0 is the beat, ½ the straight eighth, ⅔ the triplet "swing" eighth), and the swing ratio that follows (long eighth to short: 1:1 straight, 2:1 triplet swing; faster tempos swing lighter). Right: the last two bars of the drums as a grid, one row per drum, each stroke where it fell and as big as it was loud: the ride pattern, the hi-hat on 2 and 4, the snare and bass-drum comments. The score places every note exactly where its rule puts it, so the feel here is the written swing and accent; there is no random timing.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, notes = S.notesIn(now - 60, now).filter(f => f.t <= now);
      const by = {}; for (const f of notes) (by[f.inst] = by[f.inst] || []).push(f);
      const insts = Object.keys(by), x0 = 140 * sc, w = W * 0.5 - x0, rh = Math.min(46 * sc, (H - 70 * sc) / Math.max(1, insts.length)), X = p => x0 + p * w;
      cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle';
      for (const [p, lab] of [[0, '1'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾']]) { cx.fillStyle = FAINT; cx.fillRect(X(p), 40 * sc, 1, insts.length * rh); cx.fillStyle = DIM; cx.textAlign = 'center'; cx.fillText(lab, X(p), 28 * sc); }
      const ratios = [];
      insts.forEach((n, k) => {
        const yy = 40 * sc + k * rh + rh / 2, bins = new Array(48).fill(0); let off = [], ms = 0, cnt = 0;
        for (const f of by[n]) { const p = ((f.off % 1) + 1) % 1; bins[Math.min(47, Math.floor(p * 48))]++; if (p > 0.45 && p < 0.8) off.push(p); const grid = [0, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1].reduce((a, g) => Math.min(a, Math.abs(p - g)), 1); ms += grid * f.e.d * 1000; cnt++; }
        const mx = Math.max(...bins) || 1; cx.fillStyle = DIM; cx.textAlign = 'right'; cx.fillText(label(n), x0 - 10 * sc, yy);
        bins.forEach((b, i) => { if (!b) return; const h = (rh - 8 * sc) * b / mx; cx.fillStyle = S.color(n); cx.globalAlpha = 0.85; cx.fillRect(X(i / 48), yy + rh / 2 - 4 * sc - h, Math.max(2, w / 48 - 1), h); cx.globalAlpha = 1; });
        if (off.length > 3) { const p = off.reduce((a, b) => a + b, 0) / off.length, r = p / (1 - p); cx.fillStyle = INK; cx.textAlign = 'left'; cx.fillText(`${r.toFixed(2)}:1`, X(1) + 8 * sc, yy); ratios.push(`${label(n)} ${r.toFixed(2)}:1`); }
      });
      // drums: the last eight beats
      const dr = notes.filter(f => window.Proc.INSTRUMENTS[f.inst].drum), lastI = S.entryAt(now), d0 = Math.max(0, lastI - 7);
      const ROWS = [['ride', [51, 59, 53]], ['crash', [49, 57, 55, 52]], ['hi-hat', [42, 46]], ['hi-hat foot', [44]], ['snare', [38, 40, 37, 39]], ['toms', [41, 43, 45, 47, 48, 50]], ['kick', [35, 36]]];
      const gx = W * 0.6, gw = W - 24 * sc - gx, gy = 40 * sc, grh = (H - 80 * sc) / ROWS.length;
      ROWS.forEach(([lab], r) => { cx.fillStyle = DIM; cx.textAlign = 'right'; cx.fillText(lab, gx - 8 * sc, gy + (r + 0.5) * grh); cx.fillStyle = FAINT; cx.fillRect(gx, gy + (r + 0.5) * grh, gw, 1); });
      for (let b = 0; b <= 8; b++) { cx.fillStyle = b % 4 === 0 ? 'rgba(255,255,255,.3)' : FAINT; cx.fillRect(gx + b / 8 * gw, gy, 1, grh * ROWS.length); }
      for (const f of dr) { if (f.i < d0 || f.i > lastI) continue; const r = ROWS.findIndex(([, ks]) => ks.includes(f.m)); if (r < 0) continue; const xx = gx + (f.i - d0 + f.off) / 8 * gw; cx.fillStyle = S.color(f.inst); cx.globalAlpha = 0.5 + 0.5 * f.vel; cx.beginPath(); cx.arc(xx, gy + (r + 0.5) * grh, (2 + 6 * f.vel) * sc, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = 1; }
      cx.fillStyle = DIM; cx.textAlign = 'left'; cx.fillText('the last two bars of the drums', gx, H - 18 * sc);
      return ratios.length ? 'Swing ratio (long eighth : short): ' + ratios.join(' · ') : 'Not enough eighth notes yet to measure the swing.';
    },
  });

  // ── Interplay: who plays in whose silence ──
  const IP = { n: 0, solo: 0, rest: 0, comp: { inRest: 0, all: 0 }, drums: { inRest: 0, all: 0 }, answers: 0, phrases: 0, beats: {}, lastSoloEnd: -1 };
  function ipReset() { Object.assign(IP, { n: 0, solo: 0, rest: 0, comp: { inRest: 0, all: 0 }, drums: { inRest: 0, all: 0 }, answers: 0, phrases: 0, beats: {}, lastSoloEnd: -1 }); }
  Lab.add({
    id: 'interplay', label: 'Interplay',
    about: 'During the solos: the soloist\'s notes, the comping (piano, electric piano or guitar) and the drummer\'s accents (snare, bass drum, crash), beat by beat for the last sixteen bars, with the soloist\'s rests shaded. Below, measured over all the solos so far: what share of the comping and of the drum accents fall in the soloist\'s rests, against the share of time that is rest (if the comping only filled gaps by chance the two would match; more means it answers the soloist), and how often the band comes in within a beat of a phrase ending.',
    reset: ipReset,
    draw(cx, W, H, S) {
      const sc = W / 1000, tl = S.tl, upto = S.entryAt(S.now);
      // per beat: does the soloist sound? how many comp notes, drum accents?
      const beatInfo = i => { const B = IP.beats[i]; if (B) return B; return (IP.beats[i] = { s: 0, c: 0, d: 0 }); };
      for (; IP.n < S.flat.length; IP.n++) {
        const f = S.flat[IP.n]; if (f.t > S.now) break; const v = f.e.view; if (!v || !(Lab.config.soloSections || ['solo']).includes(v.section)) continue;
        const B = beatInfo(f.i);
        if (f.part === 'solo') { B.s++; for (let k = 1; k < Math.ceil(f.len); k++) beatInfo(f.i + k).s += 0.01; }
        else if (window.Proc.INSTRUMENTS[f.inst].drum) { if ([38, 40, 49, 57].includes(f.m) || ([35, 36].includes(f.m) && f.vel >= 0.45)) B.d++; /* the feathered bass drum on every beat is not an accent */ }
        else if (['piano', 'keys', 'guitar'].includes(f.part)) B.c++;
      }
      // totals over the solo beats heard so far
      let rest = 0, all = 0, cIn = 0, cAll = 0, dIn = 0, dAll = 0, ans = 0, ends = 0, restBusy = 0, prevS = false, prevI = -2;
      for (const [i, B] of Object.entries(IP.beats)) { if (+i > upto) continue; all++; const r = B.s < 0.5; if (r) { rest++; if (B.c || B.d) restBusy++; } cAll += B.c; dAll += B.d; if (r) { cIn += B.c; dIn += B.d; } if (prevS && r && +i === prevI + 1) { ends++; if (B.c || B.d) ans++; } prevS = !r; prevI = +i; }
      // the last sixteen bars
      const beats = 64, i0 = Math.max(0, upto - beats + 1), x0 = 120 * sc, w = W - 30 * sc - x0, lanes = [['soloist', 's', '#e8a23a'], ['comping', 'c', '#7fb7d9'], ['drum accents', 'd', '#e06f6f']], lh = (H * 0.58 - 30 * sc) / 3;
      cx.font = `${Math.round(11.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle';
      lanes.forEach(([lab, k, col], r) => {
        const y = 24 * sc + r * lh; cx.fillStyle = DIM; cx.textAlign = 'right'; cx.fillText(lab, x0 - 10 * sc, y + lh / 2);
        for (let i = i0; i <= upto; i++) { const B = IP.beats[i]; const xx = x0 + (i - i0) / beats * w; if (!B) { if (r === 0) { cx.fillStyle = 'rgba(255,255,255,.02)'; cx.fillRect(xx, 24 * sc, w / beats, 3 * lh); } continue; }
          if (r === 0 && B.s < 0.5) { cx.fillStyle = 'rgba(127,209,194,.08)'; cx.fillRect(xx, 24 * sc, w / beats, 3 * lh); }
          const val = Math.min(1, B[k] / (k === 's' ? 4 : 3)); if (val > 0) { cx.fillStyle = col; cx.globalAlpha = 0.85; cx.fillRect(xx + 1, y + lh * (1 - val) - 4 * sc, Math.max(2, w / beats - 2), lh * val); cx.globalAlpha = 1; } }
      });
      const yT = H * 0.66; cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = `${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`;
      if (!all) { cx.fillText('Waiting for the first solo.', x0, yT); return 'Interplay is measured during the solos.'; }
      const restPct = rest / all, cP = cAll ? cIn / cAll : 0, dP = dAll ? dIn / dAll : 0;
      cx.fillText(`The soloist rests ${Math.round(restPct * 100)}% of the solo beats.`, x0, yT);
      cx.fillText(`Comping in the rests: ${Math.round(cP * 100)}% of its notes (${restPct ? (cP / restPct).toFixed(2) : '—'}× chance).  Drum accents in the rests: ${Math.round(dP * 100)}% (${restPct ? (dP / restPct).toFixed(2) : '—'}× chance).`, x0, yT + 22 * sc);
      cx.fillText(`Phrase endings answered in the next beat: ${ans} of ${ends} (${ends ? Math.round(100 * ans / ends) : 0}%), against ${rest ? Math.round(100 * restBusy / rest) : 0}% of rest beats in general.`, x0, yT + 44 * sc);
      cx.fillStyle = DIM; cx.fillText('Above 1× the band plays more in the soloist\'s silences than chance would put there.', x0, yT + 66 * sc);
      return `Over ${all} solo beats: comping ${restPct ? (cP / restPct).toFixed(2) : '—'}× chance in the rests, drum accents ${restPct ? (dP / restPct).toFixed(2) : '—'}×`;
    },
  });
})();
