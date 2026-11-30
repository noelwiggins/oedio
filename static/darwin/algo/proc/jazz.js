/* Jazz kit shared by AlgoMiles and AlgoColtrane: chord symbols and charts, the songbook, the Coltrane substitution,
   and the players of a jazz group as rules (walking bass, comping piano, swing and other drums, an improviser and a
   composer of heads). A score advances one beat at a time; every note it returns carries an offset within the beat
   (swing eighths, triplets, sixteenths, sextuplets), so the core plays the rhythm exactly.
   Nothing here copies a recorded solo or a composed melody: the heads are written by rule from the seed, over the
   chosen changes (the jazz tradition of the contrafact). The songbook entries are songs published in 1930 or earlier,
   given as the chord changes jazz players commonly use; the user can edit any chart. */
(function () {
  'use strict';
  const PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, Fb: 4, F: 5, 'E#': 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11, Cb: 11 };
  const NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const MAJ = [0, 2, 4, 5, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10], MIX = [0, 2, 4, 5, 7, 9, 10];
  // chord qualities, longest spellings first: [pattern, kind, chord tones, scale, display]
  const QUAL = [
    [/^(maj7#11|Δ7?#11|M7#11)$/, 'maj', [0, 4, 7, 11], [0, 2, 4, 6, 7, 9, 11], 'maj7♯11'],
    [/^(maj9|maj7|M7|Δ7?|ma7|Maj7|maj)$/, 'maj', [0, 4, 7, 11], MAJ, 'maj7'],
    [/^(m7b5|ø7?|mi7b5|-7b5|min7b5)$/, 'hdim', [0, 3, 6, 10], [0, 1, 3, 5, 6, 8, 10], 'm7♭5'],
    [/^(dim7|°7?|o7|dim)$/, 'dim', [0, 3, 6, 9], [0, 2, 3, 5, 6, 8, 9, 11], 'dim7'],
    [/^(mMaj7|m\(maj7\)|-Δ7?|mM7|mmaj7)$/, 'mmaj', [0, 3, 7, 11], [0, 2, 3, 5, 7, 9, 11], 'm(maj7)'],
    [/^(m6|-6|mi6|min6)$/, 'min', [0, 3, 7, 9], DOR, 'm6'],
    [/^(m9|-9|m11|-11|m7|-7|mi7|min7)$/, 'min', [0, 3, 7, 10], DOR, 'm7'],
    [/^(m|-|mi|min)$/, 'min', [0, 3, 7, 10], DOR, 'm'],
    [/^(7alt|alt|7b9#9|7#9b13)$/, 'alt', [0, 4, 10, 15], [0, 1, 3, 4, 6, 8, 10], '7alt'],
    [/^(7b9|7#9|7b9b13|7#5|7\+|\+7|aug7|7b13)$/, 'dom', [0, 4, 7, 10], [0, 1, 3, 4, 6, 7, 9, 10], '7♭9'],
    [/^(7#11|9#11|13#11)$/, 'dom', [0, 4, 7, 10], [0, 2, 4, 6, 7, 9, 10], '7♯11'],
    [/^(7sus4|9sus4|7sus|9sus|13sus|sus4|sus)$/, 'sus', [0, 5, 7, 10], MIX, 'sus'],
    [/^(13|9|7|dom7)$/, 'dom', [0, 4, 7, 10], MIX, '7'],
    [/^(6|69|6\/9|add9)$/, 'maj', [0, 4, 7, 9], MAJ, '6'],
    [/^$/, 'maj', [0, 4, 7], MAJ, ''],
  ];
  function chord(sym) {
    const m = String(sym).trim().replace(/♭/g, 'b').replace(/♯/g, '#').match(/^([A-G])([#b]?)([^/]*)(?:\/([A-G][#b]?))?$/);
    if (!m) return null;
    const root = PC[m[1] + m[2]]; if (root === undefined) return null;
    const q = QUAL.find(([re]) => re.test(m[3]));
    if (!q) return null;
    return { sym: NAME[root] + q[4] + (m[4] ? '/' + NAME[PC[m[4]]] : ''), root, kind: q[1], tones: q[2], scale: q[3], bass: m[4] ? PC[m[4]] : root };
  }
  // a chart: bars separated by "|" (or new lines); in a bar of four beats, 1 chord = 4 beats, 2 = 2 + 2, 3 = 2 + 1 + 1,
  // 4 = one each; "%" repeats the bar before; "x4" after a bar repeats it four times
  function chart(text) {
    const bars = [], beats = []; let err = '';
    const parts = String(text || '').replace(/\n/g, '|').split('|').map(x => x.trim()).filter(x => x.length);
    for (const part of parts) {
      let rep = 1; let body = part;
      const mm = body.match(/\s*x\s*(\d+)\s*$/i); if (mm) { rep = Math.min(32, +mm[1]); body = body.slice(0, mm.index).trim(); }
      let bar;
      if (body === '%') { if (!bars.length) { err = 'A "%" needs a bar before it.'; break; } bar = bars[bars.length - 1]; }
      else {
        const toks = body.split(/\s+/).filter(Boolean); if (toks.length > 4) { err = `Too many chords in one bar: "${body}" (four at most).`; break; }
        const len = toks.length === 1 ? [4] : toks.length === 2 ? [2, 2] : toks.length === 3 ? [2, 1, 1] : [1, 1, 1, 1];
        bar = []; for (let i = 0; i < toks.length; i++) { const c = chord(toks[i]); if (!c) { err = `Not a chord I know: "${toks[i]}"`; break; } bar.push([c, len[i]]); }
        if (err) break;
      }
      for (let r = 0; r < rep; r++) { bars.push(bar); for (const [c, n] of bar) for (let k = 0; k < n; k++) beats.push(c); }
    }
    if (!err && !bars.length) err = 'The chart is empty.';
    if (bars.length > 128) err = 'That chart is longer than 128 bars.';
    return { bars, beats, err };
  }
  const chartError = t => chart(t).err;
  function transpose(text, k) {
    const nm = x => NAME[((PC[x] + k) % 12 + 12) % 12].replace('♭', 'b').replace('♯', '#');
    return String(text).replace(/(^|[\s|/])([A-G][#b]?)/g, (all, pre, r) => pre + nm(r));
  }

  // ── the songbook: songs published in 1930 or before, as jazz players commonly play their changes ──
  const SONGBOOK = {
    rhythm: { title: 'I Got Rhythm (Gershwin, 1930)', key: 'B♭', chart:
      'Bb6 G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 | Fm7 Bb7 | Eb7 Edim7 | Dm7 G7 | Cm7 F7 |\n' +
      'Bb6 G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 | Fm7 Bb7 | Eb7 Edim7 | Cm7 F7 | Bb6 |\n' +
      'D7 | D7 | G7 | G7 | C7 | C7 | F7 | F7 |\n' +
      'Bb6 G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 | Fm7 Bb7 | Eb7 Edim7 | Cm7 F7 | Bb6 |' },
    body: { title: 'Body and Soul (Green, 1930)', key: 'D♭', chart:
      'Ebm7 Bb7 | Ebm7 Ab7 | Dbmaj7 Gb7 | Fm7 E7 | Ebm7 Ab7 | Fm7 Bbm7 | Ebm7 Ab7 | Dbmaj7 Ab7 |\n' +
      'Ebm7 Bb7 | Ebm7 Ab7 | Dbmaj7 Gb7 | Fm7 E7 | Ebm7 Ab7 | Fm7 Bbm7 | Ebm7 Ab7 | Dbmaj7 Em7 A7 |\n' +
      'Dmaj7 Em7 | F#m7 Em7 | Dmaj7 Bm7 | Em7 A7 | Dm7 G7 | Cmaj7 | Cm7 F7 | Bm7 Bb7 |\n' +
      'Ebm7 Bb7 | Ebm7 Ab7 | Dbmaj7 Gb7 | Fm7 E7 | Ebm7 Ab7 | Fm7 Bbm7 | Ebm7 Ab7 | Dbmaj7 |' },
    softly: { title: 'Softly, as in a Morning Sunrise (Romberg, 1928)', key: 'C minor', chart:
      'Cm6 | Dm7b5 G7b9 | Cm6 | Dm7b5 G7b9 | Cm7 | Gm7b5 C7b9 | Fm7 | Dm7b5 G7b9 |\n' +
      'Cm6 | Dm7b5 G7b9 | Cm6 | Dm7b5 G7b9 | Cm7 | Gm7b5 C7b9 | Fm7 | Fm7 |\n' +
      'Fm7 | Bb7 | Ebmaj7 | Abmaj7 | Dm7b5 | G7b9 | Cm6 | Dm7b5 G7b9 |\n' +
      'Cm6 | Dm7b5 G7b9 | Cm6 | Dm7b5 G7b9 | Cm7 | Gm7b5 C7b9 | Fm7 G7b9 | Cm6 |' },
    tea: { title: 'Tea for Two (Youmans, 1924)', key: 'A♭', chart:
      'Bbm7 Eb7 | Bbm7 Eb7 | Abmaj7 | Abmaj7 | Bbm7 Eb7 | Bbm7 Eb7 | Abmaj7 | Abmaj7 |\n' +
      'Dm7 G7 | Dm7 G7 | Cmaj7 | Cmaj7 | Dm7 G7 | Dm7 G7 | Cmaj7 | Bbm7 Eb7 |\n' +
      'Bbm7 Eb7 | Bbm7 Eb7 | Abmaj7 | Abmaj7 | Bbm7 Eb7 | Bbm7 Eb7 | Abmaj7 | Abmaj7 |\n' +
      'Bbm7 Eb7 | Abmaj7 | Bbm7 Eb7 | Abmaj7 F7 | Bbm7 | Eb7 | Abmaj7 | Bbm7 Eb7 |' },
    honeysuckle: { title: 'Honeysuckle Rose (Waller, 1929)', key: 'F', chart:
      'Gm7 C7 | Gm7 C7 | Gm7 C7 | Gm7 C7 | Fmaj7 | Fmaj7 | Fmaj7 | Gm7 C7 |\n' +
      'Gm7 C7 | Gm7 C7 | Gm7 C7 | Gm7 C7 | Fmaj7 | Fmaj7 | Fmaj7 | Fmaj7 |\n' +
      'F7 | F7 | Bbmaj7 | Bbmaj7 | G7 | G7 | Gm7 | C7 |\n' +
      'Gm7 C7 | Gm7 C7 | Gm7 C7 | Gm7 C7 | Fmaj7 | Fmaj7 | Fmaj7 | Fmaj7 |' },
  };
  // chord transitions, written by rule
  const CHANGES = {
    thirds: { title: 'Coltrane changes: a cycle of major thirds', gen: (R, key) => {
      // three tonal centres a major third apart, each reached by its own dominant, then a ii–V home (16 bars)
      const k = key, a = (k + 8) % 12, b = (k + 4) % 12, n = x => NAME[(x + 12) % 12].replace('♭', 'b').replace('♯', '#');
      const I = x => n(x) + 'maj7', V = x => n(x + 7) + '7', ii = x => n(x + 2) + 'm7';
      return [`${I(k)} ${V(a)}`, `${I(a)} ${V(b)}`, `${I(b)}`, `${ii(a)} ${V(a)}`, `${I(a)} ${V(b)}`, `${I(b)} ${V(k)}`, `${I(k)}`, `${ii(b)} ${V(b)}`,
              `${I(b)}`, `${ii(a)} ${V(a)}`, `${I(a)}`, `${ii(k)} ${V(k)}`, `${I(k)}`, `${ii(b)} ${V(b)}`, `${I(b)}`, `${ii(k)} ${V(k)}`].join(' | ');
    } },
    twofive: { title: 'ii–V–I through the keys', gen: (R, key) => {
      const n = x => NAME[(x + 12) % 12].replace('♭', 'b').replace('♯', '#'), out = []; let k = key;
      for (let i = 0; i < 4; i++) { out.push(`${n(k + 2)}m7`, `${n(k + 7)}7`, `${n(k)}maj7`, `${n(k)}maj7`); k = (k + (R() < 0.5 ? 10 : 9)) % 12; }
      return out.join(' | ');
    } },
    blues: { title: 'Twelve-bar blues', gen: (R, key) => {
      const n = x => NAME[(x + 12) % 12].replace('♭', 'b').replace('♯', '#');
      return [`${n(key)}7`, `${n(key + 5)}7`, `${n(key)}7`, `${n(key + 7)}m7 ${n(key)}7`, `${n(key + 5)}7`, `${n(key + 5)}7 ${n(key + 6)}dim7`, `${n(key)}7`, `${n(key + 9)}7b9`, `${n(key + 2)}m7`, `${n(key + 7)}7`, `${n(key)}7 ${n(key + 9)}7`, `${n(key + 2)}m7 ${n(key + 7)}7`].join(' | ');
    } },
    minorblues: { title: 'Minor blues', gen: (R, key) => {
      const n = x => NAME[(x + 12) % 12].replace('♭', 'b').replace('♯', '#');
      return [`${n(key)}m7`, `${n(key)}m7`, `${n(key)}m7`, `${n(key)}m7`, `${n(key + 5)}m7`, `${n(key + 5)}m7`, `${n(key)}m7`, `${n(key)}m7`, `${n(key + 8)}7`, `${n(key + 7)}7b9`, `${n(key)}m7`, `${n(key + 7)}7b9`].join(' | ');
    } },
    modal: { title: 'Modal: 16 bars, up a half step for 8, back for 8', gen: (R, key) => {
      const n = x => NAME[(x + 12) % 12].replace('♭', 'b').replace('♯', '#');
      return `${n(key)}m7 x16 | ${n(key + 1)}m7 x8 | ${n(key)}m7 x8`;
    } },
    rhythm: { title: 'Rhythm changes', gen: (R, key) => transpose(SONGBOOK.rhythm.chart, (key - 10 + 12) % 12) },
    pedal: { title: 'Pedal point: one bass note, chords moving over it', gen: (R, key) => {
      const n = x => NAME[(x + 12) % 12].replace('♭', 'b').replace('♯', '#');
      return `${n(key)}m7 x4 | ${n(key + 10)}/${n(key)} x2 | ${n(key)}m7 x2 | ${n(key + 8)}maj7/${n(key)} x2 | ${n(key)}m7 x2`;
    } },
  };

  // ── the Coltrane substitution: a dominant resolving to its tonic becomes a tour of three keys a major third apart ──
  function coltrane(beats) {
    const out = beats.slice(), sub = new Array(beats.length).fill(false);
    let i = 0;
    while (i < beats.length) {
      const c = beats[i];
      if (c.kind === 'dom' || c.kind === 'alt') {
        let v = 0; while (i + v < beats.length && beats[i + v] === c) v++;
        const tgt = beats[i + v], X = (c.root + 5) % 12;
        if (tgt && (tgt.kind === 'maj') && tgt.root === X) {
          let t = 0; while (i + v + t < beats.length && beats[i + v + t] === tgt) t++;
          const L = v + t;
          if (v >= 2 && t >= 2 && L >= 6) {
            const n = x => NAME[(x + 12) % 12].replace('♭', 'b').replace('♯', '#');
            const seq = [`${n(X + 8 + 7)}7`, `${n(X + 8)}maj7`, `${n(X + 4 + 7)}7`, `${n(X + 4)}maj7`, `${n(X + 7)}7`, `${n(X)}maj7`].map(chord);
            const per = Math.floor(L / 6), extra = L - per * 6;
            let k = i; seq.forEach((ch, j) => { const len = per + (j === 5 ? extra : 0); for (let q = 0; q < len; q++) { out[k] = ch; sub[k] = true; k++; } });
            i += L; continue;
          }
        }
        i += v; continue;
      }
      i++;
    }
    return { beats: out, sub };
  }

  // ── helpers ──
  const fold = (m, r) => { while (m < r[0]) m += 12; while (m > r[1]) m -= 12; return m; };
  const nearestPc = (pc, around) => { let m = around - ((around - pc) % 12 + 12) % 12; if (around - m > 6) m += 12; return m; };
  function scaleNotes(c, lo, hi) { const out = []; for (let m = lo; m <= hi; m++) if (c.scale.includes(((m - c.root) % 12 + 12) % 12)) out.push(m); return out; }
  function toneNotes(c, lo, hi) { const out = []; for (let m = lo; m <= hi; m++) if (c.tones.includes(((m - c.root) % 12 + 12) % 12) || c.tones.includes(((m - c.root) % 12 + 12) % 12 + 12)) out.push(m); return out; }

  // ── the rhythm section ──
  // walking bass: a chord tone on 1, steps between, a half-step approach into the next chord on 4
  function walk(st, R, c, next, beatInBar, out, inst, opts = {}) {
    const lo = 31, hi = 52;
    if (st.bass === undefined) st.bass = nearestPc(c.bass, 40);
    let m;
    if (beatInBar === 0 || st.lastChord !== c) {
      const choices = [c.bass, (c.root + c.tones[2]) % 12, (c.root + c.tones[1]) % 12];
      const pc = beatInBar === 0 && R() < 0.8 ? c.bass : choices[Math.floor(R() * choices.length)];
      m = nearestPc(pc, st.bass);
    } else if (next && next !== c && (beatInBar === 3 || opts.lastBeatOfChord)) {
      const tgt = nearestPc(next.bass, st.bass); m = tgt + (R() < 0.5 ? 1 : -1);
    } else {
      const sc = scaleNotes(c, lo, hi); const dir = st.bdir || 1;
      let k = sc.findIndex(x => x >= st.bass); if (k < 0) k = sc.length - 1;
      k += dir * (R() < 0.8 ? 1 : 2); if (k < 0 || k >= sc.length) { st.bdir = -dir; k = Math.max(0, Math.min(sc.length - 1, k - 2 * dir)); }
      m = sc[k] !== undefined ? sc[k] : st.bass;
      if (R() < 0.15) st.bdir = -(st.bdir || 1);
    }
    m = fold(m, [lo, hi]); st.bass = m; st.lastChord = c;
    out.push([inst, m, opts.len || 0.92, 0.62 + 0.18 * (beatInBar === 0) + 0.08 * R(), 'bass', 0, -0.05]);
    if (opts.skips && R() < 0.08) out.push([inst, m, 0.25, 0.35, 'bass', 0.667, -0.05]);   // a ghosted skip on the triplet
  }
  function twoFeel(st, R, c, beatInBar, out, inst) {
    if (beatInBar === 0) { st.bass = fold(nearestPc(c.bass, st.bass || 40), [31, 52]); out.push([inst, st.bass, 1.9, 0.7, 'bass', 0, -0.05]); }
    else if (beatInBar === 2) { const m = fold(nearestPc((c.root + 7) % 12, st.bass || 40), [31, 52]); out.push([inst, m, 1.9, 0.6, 'bass', 0, -0.05]); }
  }
  // swing drums: the ride's spang-a-lang, the hi-hat on 2 and 4, feathered bass drum, the snare's comments, fills
  function swingDrums(st, R, beatInBar, barInChorus, chorusBars, out, inst, o = {}) {
    const s = o.swing || 0.667, soft = o.soft ? 0.55 : 1, busy = o.busy || 0.35;
    if (barInChorus === 0 && beatInBar === 0 && o.crash !== false) out.push([inst, 49, 1, 0.6 * soft, 'drums', 0]);
    out.push([inst, 51, 1, (0.55 + 0.1 * (beatInBar % 2)) * soft, 'drums', 0]);
    if (beatInBar % 2 === 1) out.push([inst, 51, 0.5, 0.42 * soft, 'drums', s]);
    if (beatInBar % 2 === 1) out.push([inst, 44, 0.5, 0.55 * soft, 'drums', 0]);
    if (!o.soft) out.push([inst, 36, 0.5, 0.14, 'drums', 0]);
    const fill = barInChorus === chorusBars - 1;
    if (fill && beatInBar >= 2 && !o.soft) { for (const off of [0, 0.333, 0.667]) out.push([inst, R() < 0.5 ? 38 : (R() < 0.5 ? 48 : 45), 0.3, 0.45 + 0.3 * R(), 'drums', off]); }
    else if (!o.soft && R() < busy) out.push([inst, R() < 0.85 ? 38 : 36, 0.3, 0.3 + 0.35 * R(), 'drums', R() < 0.6 ? s : 0.333]);
  }
  // Elvin Jones: the beat as triplets, phrases rolling across the bar line, cymbals washing over everything
  function elvin(st, R, beatInBar, barInChorus, chorusBars, out, inst, intensity) {
    const k = intensity || 0.6;
    out.push([inst, 51, 1, 0.5 + 0.15 * R(), 'drums', 0]);
    if (R() < 0.7) out.push([inst, 51, 0.5, 0.4, 'drums', 0.667]);
    if (beatInBar % 2 === 1) out.push([inst, 44, 0.5, 0.5, 'drums', 0]);
    for (const off of [0, 0.333, 0.667]) {
      if (R() < 0.22 * k) out.push([inst, 38, 0.3, 0.25 + 0.4 * R(), 'drums', off]);
      if (R() < 0.12 * k) out.push([inst, R() < 0.5 ? 48 : 45, 0.3, 0.35 + 0.35 * R(), 'drums', off]);
      if (R() < 0.1 * k) out.push([inst, 36, 0.3, 0.35 + 0.3 * R(), 'drums', off]);
    }
    if ((barInChorus % 4 === 3 && beatInBar === 3) || R() < 0.03 * k) out.push([inst, 49, 1, 0.5 + 0.2 * R(), 'drums', 0]);
  }
  // free time: no beat to keep; rolls on the toms, cymbals swelling, bells
  function freeDrums(st, R, out, inst, perc, intensity) {
    const k = intensity || 0.7, n = Math.floor(2 + R() * 6 * k);
    for (let i = 0; i < n; i++) { const off = R(); const p = R(); out.push([inst, p < 0.35 ? 38 : p < 0.55 ? 48 : p < 0.72 ? 45 : p < 0.85 ? 51 : 36, 0.3, 0.25 + 0.5 * R(), 'drums', off]); }
    if (R() < 0.18) out.push([inst, 49, 2, 0.4 + 0.3 * R(), 'drums', R() * 0.5, null, 'swell']);
    if (perc && R() < 0.25) out.push([perc, [85, 84, 70, 81][Math.floor(R() * 4)], 1, 0.3 + 0.3 * R(), 'perc', R()]);
  }
  // straight-eighth and sixteenth grooves for the electric bands
  function groove(st, R, kind, beatInBar, barInChorus, out, inst, perc) {
    if (kind === 'silent') {                           // a hi-hat ticking, a soft kick, a rim now and then
      for (const off of [0, 0.5]) out.push([inst, 42, 0.4, off ? 0.28 : 0.38, 'drums', off]);
      if (beatInBar === 0) out.push([inst, 36, 0.5, 0.3, 'drums', 0]);
      if (beatInBar === 2 && R() < 0.4) out.push([inst, 37, 0.3, 0.4, 'drums', 0]);
      if (barInChorus % 8 === 7 && beatInBar === 3) out.push([inst, 51, 1, 0.35, 'drums', 0]);
    } else if (kind === 'brew') {                      // restless: two drummers' worth, toms and snare in sixteenths
      for (const off of [0, 0.25, 0.5, 0.75]) if (R() < 0.55) out.push([inst, 42, 0.2, 0.2 + 0.2 * R(), 'drums', off]);
      if (beatInBar === 0 || R() < 0.25) out.push([inst, 36, 0.4, 0.6, 'drums', R() < 0.7 ? 0 : 0.75]);
      if (beatInBar % 2 === 1) out.push([inst, 38, 0.4, 0.55, 'drums', 0]);
      if (R() < 0.3) out.push([inst, R() < 0.5 ? 38 : 45, 0.2, 0.25 + 0.3 * R(), 'drums', [0.25, 0.5, 0.75][Math.floor(R() * 3)]]);
      if (perc) { if (R() < 0.6) out.push([perc, R() < 0.6 ? 63 : 64, 0.3, 0.35 + 0.3 * R(), 'perc', [0, 0.5, 0.75][Math.floor(R() * 3)]]); out.push([perc, 70, 0.4, 0.25, 'perc', 0.5]); }
    } else {                                           // funk: sixteenths on the hat, the backbeat, the kick dancing
      for (const off of [0, 0.25, 0.5, 0.75]) out.push([inst, off === 0.5 && R() < 0.2 ? 46 : 42, 0.2, off ? 0.25 : 0.4, 'drums', off]);
      if (beatInBar % 2 === 1) out.push([inst, 38, 0.4, 0.75, 'drums', 0]);
      const kicks = st.kicks || (st.kicks = [[0, 0], [0, 0.75], [2, 0.5], [3, 0.25]]);
      for (const [b, off] of kicks) if (b === beatInBar) out.push([inst, 36, 0.4, 0.7, 'drums', off]);
      if (R() < 0.15) out.push([inst, 38, 0.2, 0.2, 'drums', 0.25 + 0.5 * Math.floor(R() * 2)]);
      if (perc) { if (R() < 0.5) out.push([perc, [63, 64, 67, 68][Math.floor(R() * 4)], 0.3, 0.3 + 0.3 * R(), 'perc', [0, 0.25, 0.5, 0.75][Math.floor(R() * 4)]]); if (beatInBar % 2 === 0) out.push([perc, 70, 0.3, 0.2, 'perc', 0.5]); }
    }
  }
  // piano voicings: rootless (two shapes, voice-led), quartal (McCoy Tyner: fourths over a fifth in the left hand), block
  function rootless(c, prev, lo = 50, hi = 72) {
    const t3 = c.tones[1], t7 = c.tones[3] !== undefined ? c.tones[3] : (c.kind === 'maj' ? 11 : 10);
    const nine = c.kind === 'alt' ? 13 : c.kind === 'dom' && c.scale.includes(1) ? 13 : c.kind === 'hdim' || c.kind === 'dim' ? 14 : 14;
    const fifthish = c.kind === 'dom' ? 9 : c.kind === 'hdim' ? 6 : c.kind === 'dim' ? 6 : 7;
    const shapes = [[t3, fifthish, t7, nine], [t7 - 12, nine - 12, t3, fifthish]];
    let best = null, bestD = Infinity;
    for (const sh of shapes) for (let base = lo - 12; base <= hi; base++) {
      if (((base - c.root) % 12 + 12) % 12 !== 0) continue;
      const v = sh.map(x => base + x); if (v[0] < lo || v[v.length - 1] > hi) continue;
      const d = prev ? v.reduce((a, x, i) => a + Math.abs(x - (prev[i] || x)), 0) : Math.abs(v[0] - (lo + 6));
      if (d < bestD) { bestD = d; best = v; }
    }
    return best || [c.root + 48 + t3, c.root + 48 + t7];
  }
  function quartal(c, R, lo = 52) {
    const sc = c.scale, start = sc[[1, 2, 4, 5][Math.floor(R() * 4)] % sc.length];
    let m = nearestPc((c.root + start) % 12, lo + 6); const v = [m];
    for (let i = 0; i < 2; i++) { const want = v[v.length - 1] + 5; let x = want; while (!sc.includes(((x - c.root) % 12 + 12) % 12)) x++; v.push(x); }
    return v;
  }
  // comping rhythms (beat, offset) across a bar: Charleston, anticipations, sparse
  const COMP = { charleston: [[0, 0], [1, 0.667]], anticip: [[1, 0.667], [3, 0.667]], two: [[0, 0], [2, 0]], sparse: [[1, 0.667]], four: [[0, 0], [1, 0], [2, 0], [3, 0]], push: [[0, 0.667], [2, 0.333]] };

  // ── the improviser: phrases of rhythm cells over the changes ──
  const CELLS = {
    q: [[0, 1]], e: s => [[0, s], [s, 1 - s]], tr: [[0, 1 / 3], [1 / 3, 1 / 3], [2 / 3, 1 / 3]], s: [[0, 0.25], [0.25, 0.25], [0.5, 0.25], [0.75, 0.25]],
    sx: [0, 1, 2, 3, 4, 5].map(i => [i / 6, 1 / 6]), h: [[0, 2]], w: [[0, 3.5]], dq: [[0, 1.5]], off: s => [[s, 1 - s]], r: [],
  };
  const STYLES = {
    miles:  { cells: { q: 3, e: 4, h: 3, w: 2, off: 3, r: 6 }, start: 0.35, end: 0.18, rest: [2, 6], range: [57, 79], leap: 0.12, tone: 0.5, blue: 0.15, vel: [0.45, 0.7] },
    milesE: { cells: { e: 4, s: 3, q: 2, w: 2, off: 3, r: 7 }, start: 0.3, end: 0.22, rest: [3, 9], range: [60, 84], leap: 0.25, tone: 0.35, blue: 0.25, vel: [0.5, 0.85], scream: 0.04 },
    bop:    { cells: { e: 8, tr: 2, q: 1, r: 1 }, start: 0.6, end: 0.1, rest: [1, 3], range: [52, 79], leap: 0.15, tone: 0.45, blue: 0.08, vel: [0.5, 0.8] },
    sheets: { cells: { s: 5, sx: 4, e: 3, tr: 2, r: 1 }, start: 0.75, end: 0.07, rest: [1, 2], range: [46, 80], leap: 0.1, tone: 0.55, blue: 0.03, vel: [0.55, 0.85], pattern: 0.35 },
    modal:  { cells: { e: 5, s: 3, tr: 3, q: 1, w: 1, r: 1 }, start: 0.65, end: 0.1, rest: [1, 3], range: [48, 82], leap: 0.3, tone: 0.35, blue: 0.05, vel: [0.55, 0.9], fourths: 0.35, scream: 0.03 },
    free:   { cells: { sx: 4, s: 3, tr: 2, w: 2, r: 1 }, start: 0.8, end: 0.08, rest: [1, 2], range: [44, 86], leap: 0.5, tone: 0.15, blue: 0, vel: [0.6, 1], scream: 0.12, chroma: 0.5 },
    murmur: { cells: { s: 3, tr: 3, w: 2, r: 4 }, start: 0.35, end: 0.2, rest: [2, 6], range: [38, 62], leap: 0.2, tone: 0.3, blue: 0.1, vel: [0.35, 0.6], chroma: 0.25 },
    guitar: { cells: { s: 4, e: 3, w: 1, r: 6 }, start: 0.35, end: 0.25, rest: [2, 6], range: [52, 79], leap: 0.2, tone: 0.4, blue: 0.3, vel: [0.45, 0.8] },
    piano:  { cells: { e: 7, tr: 3, s: 1, q: 1, r: 2 }, start: 0.55, end: 0.12, rest: [1, 3], range: [60, 86], leap: 0.15, tone: 0.45, blue: 0.08, vel: [0.45, 0.75] },
    // AlgoHead: a rock lead guitarist's lines (eighth and triplet runs through the mode, chromatic passing notes, a few bent
    // high notes), the same opened up for long jams, and a bass that plays melodies of its own
    jerry:    { cells: { e: 6, tr: 3, s: 1, q: 2, off: 2, r: 3 }, start: 0.55, end: 0.14, rest: [1, 3], range: [55, 86], leap: 0.15, tone: 0.45, blue: 0.12, vel: [0.5, 0.82], chroma: 0.07, scream: 0.02 },
    jerryJam: { cells: { e: 5, tr: 4, s: 3, sx: 1, q: 1, off: 1, r: 1 }, start: 0.72, end: 0.08, rest: [1, 2], range: [52, 90], leap: 0.2, tone: 0.35, blue: 0.1, vel: [0.55, 0.92], chroma: 0.12, scream: 0.05, pattern: 0.12 },
    phil:     { cells: { e: 4, q: 4, tr: 1, h: 1, r: 1 }, start: 0.75, end: 0.1, rest: [1, 2], range: [28, 55], leap: 0.28, tone: 0.42, blue: 0.05, vel: [0.55, 0.82] },
    bass:   { cells: { e: 4, q: 4, tr: 2, r: 2 }, start: 0.5, end: 0.15, rest: [1, 3], range: [33, 57], leap: 0.15, tone: 0.5, blue: 0.08, vel: [0.55, 0.8] },
  };
  function pickW(R, w) { let tot = 0; for (const v of Object.values(w)) tot += v; let x = R() * tot; for (const [k, v] of Object.entries(w)) { x -= v; if (x <= 0) return k; } return Object.keys(w)[0]; }
  class Improviser {
    constructor(style, R, range) {
      this.S = Object.assign({}, STYLES[style]);
      if (range) { const lo = Math.max(range[0], this.S.range[0]), hi = Math.min(range[1], this.S.range[1]); this.S.range = hi - lo >= 12 ? [lo, hi] : [range[0], Math.min(range[1], range[0] + 24)]; } this.R = R; this.in = false; this.rest = 1; this.m = Math.round((this.S.range[0] + this.S.range[1]) / 2); this.dir = 1; this.hold = 0; this.pat = null; }
    // the notes of one beat: [midi, offset, length, velocity]
    beat(c, next, beatInBar, intensity = 0.6, swing = 0.667) {
      const S = this.S, R = this.R, out = [];
      if (this.hold > 0) { this.hold--; return out; }
      if (!this.in) {
        if (this.rest > 0) { this.rest--; return out; }
        if (R() < S.start * (0.6 + 0.8 * intensity)) { this.in = true; this.len = 0; } else return out;
      }
      let cell = pickW(R, S.cells); if (cell === 'r' && this.len === 0) cell = 'e';
      if (cell === 'r') { if (R() < 0.5) this.endPhrase(); return out; }
      let rh = CELLS[cell]; if (typeof rh === 'function') rh = rh(swing);
      const sc = this.scaleFor(c), tn = toneNotes(c, S.range[0], S.range[1]);
      rh.forEach(([off, len], i) => {
        let m;
        if (this.pat && this.pat.length) m = this.pat.shift();
        else if (S.pattern && i === 0 && (cell === 's' || cell === 'sx') && R() < S.pattern) {   // a digital pattern: 1–2–3–5 of the chord
          const r = nearestPc(c.root, this.m), p = [0, c.scale[1] || 2, c.tones[1], c.tones[2]].map(x => r + x);
          this.pat = (this.dir > 0 ? p : p.slice().reverse()).slice(); m = this.pat.shift();
        } else if (S.fourths && i === 0 && R() < S.fourths) {                                     // stacked fourths, McCoy's and Trane's sound
          const base = nearestPc((c.root + c.scale[Math.floor(R() * c.scale.length)]) % 12, this.m); this.pat = [base, base + 5 * this.dir, base + 10 * this.dir, base + 15 * this.dir]; m = this.pat.shift();
        } else if (S.chroma && R() < S.chroma) m = this.m + (R() < 0.5 ? 1 : -1) * (1 + Math.floor(R() * 3));
        else if ((off === 0 && R() < S.tone) || R() < S.tone * 0.4) { m = tn.reduce((a, x) => Math.abs(x - this.m) < Math.abs(a - this.m) && x !== this.m ? x : a, tn[0] || this.m); }
        else {
          let k = sc.findIndex(x => x >= this.m); if (k < 0) k = sc.length - 1;
          const stepN = R() < S.leap ? 2 + Math.floor(R() * 3) : 1; k += this.dir * stepN;
          if (k < 0 || k >= sc.length) { this.dir = -this.dir; k = Math.max(0, Math.min(sc.length - 1, k + 2 * this.dir * stepN)); }
          m = sc[k];
          if (R() < 0.18) this.dir = -this.dir;
        }
        if (S.blue && R() < S.blue) m = nearestPc((c.root + [3, 6, 10][Math.floor(R() * 3)]) % 12, m);   // a blue note
        if (m === undefined || isNaN(m)) m = this.m;
        if (m < S.range[0] || m > S.range[1]) { this.dir = m < S.range[0] ? 1 : -1; m = fold(m, S.range); this.pat = null; }
        let vel = S.vel[0] + (S.vel[1] - S.vel[0]) * (0.5 * R() + 0.5 * intensity) + (off === 0 ? 0.05 : 0);
        let L = len * 0.96;
        if (S.scream && R() < S.scream * intensity) { m = fold(S.range[1] - Math.floor(R() * 4), S.range); L = Math.max(L, 1.5); vel = Math.min(1, vel + 0.2); }
        out.push([m, off, L, Math.min(1, vel)]);
        this.m = m;
      });
      if (cell === 'h') this.hold = 1; if (cell === 'w') this.hold = 3; if (cell === 'dq' && R() < 0.5) this.hold = 0;
      this.len += 1;
      if (R() < S.end * (0.5 + this.len / 6)) this.endPhrase();
      return out;
    }
    endPhrase() { const [a, b] = this.S.rest; this.in = false; this.rest = a + Math.floor(this.R() * (b - a + 1)); this.pat = null; }
    scaleFor(c) { return scaleNotes(c, this.S.range[0], this.S.range[1]); }
  }

  // ── the composer of heads: motifs over the changes, a section's melody reused when its changes come back ──
  const HEADRH = [
    [[0, 1], [1, 1], [2, 2]], [[0, 0.667], [0.667, 1.333], [2, 2]], [[0.667, 1], [2, 0.667], [2.667, 1.333]], [[0, 3], [3.333, 0.667]],
    [[0, 0.667], [0.667, 0.333], [1, 0.667], [1.667, 0.333], [2, 2]], [[1, 1], [2, 1], [3, 1]], [[0, 1.5], [1.5, 0.5], [2, 2]], [[0, 4]],
  ];
  function compose(R, bars, range, opts = {}) {
    // bars: array of [[chord, beats], ...]; returns notes [beatIndex(abs within chorus), offset, length, midi, velocity]
    const out = [], memo = {}, secLen = bars.length % 8 === 0 ? 8 : 4;
    let center = Math.round((range[0] + range[1]) / 2), beat0 = 0;
    const motif = []; for (let i = 0; i < 2; i++) motif.push(HEADRH[Math.floor(R() * HEADRH.length)]);
    for (let s0 = 0; s0 < bars.length; s0 += secLen) {
      const sec = bars.slice(s0, s0 + secLen), keyStr = sec.map(b => b.map(([c, n]) => c.sym + n).join(',')).join('|');
      const secBeats = sec.reduce((a, b) => a + b.reduce((x, [, n]) => x + n, 0), 0);
      if (memo[keyStr] && opts.reuse !== false) { for (const n of memo[keyStr]) out.push([n[0] + beat0, n[1], n[2], n[3], n[4]]); beat0 += secBeats; continue; }
      const notes = []; let bb = 0, m = center;
      sec.forEach((bar, bi) => {
        const rh = (bi % 2 === 0 ? motif[0] : motif[1]);
        const last = bi === sec.length - 1;
        const useRh = last ? [[0, 3]] : (R() < 0.75 ? rh : HEADRH[Math.floor(R() * HEADRH.length)]);
        for (const [at, len] of useRh) {
          const beatIn = Math.min(3, Math.floor(at)); let acc = 0, c = bar[0][0]; for (const [cc, n] of bar) { if (beatIn < acc + n) { c = cc; break; } acc += n; }
          const tn = toneNotes(c, range[0], range[1]), sc = scaleNotes(c, range[0], range[1]);
          if (at % 1 === 0 || R() < 0.5) m = tn.reduce((a, x) => Math.abs(x - m) <= Math.abs(a - m) && (x !== m || R() < 0.2) ? x : a, tn[0] || m);
          else { const k = sc.findIndex(x => x >= m); m = sc[Math.max(0, Math.min(sc.length - 1, k + (R() < 0.5 ? 1 : -1)))] || m; }
          notes.push([bb + Math.floor(at), at % 1, len * 0.95, m, 0.6 + 0.15 * (at === 0)]);
          if (R() < 0.3) center = fold(center + (R() < 0.5 ? 2 : -2), [range[0] + 3, range[1] - 3]);
        }
        bb += bar.reduce((x, [, n]) => x + n, 0);
      });
      memo[keyStr] = notes;
      for (const n of notes) out.push([n[0] + beat0, n[1], n[2], n[3], n[4]]);
      beat0 += secBeats;
    }
    return out;
  }

  window.Jazz = { chord, chart, chartError, transpose, SONGBOOK, CHANGES, coltrane, walk, twoFeel, swingDrums, elvin, freeDrums, groove, rootless, quartal, COMP, Improviser, compose, fold, nearestPc, scaleNotes, toneNotes, NAME };
})();
