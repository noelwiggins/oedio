/* Analysis views for AlgoWaits (with the jazz tab's Harmony, Key cycle, Solos, Feel and Interplay): the junkyard, struck
   object by struck object; the early and late periods compared piece by piece (chords, harmonic rhythm, the share of
   struck sound, the families of instruments, rubato); the tempo curve of the rubato; where in the bar each instrument
   plays (oom-pah, habanera, backbeat); and the bass line with its chromatic descents (the lament). */
(function () {
  'use strict';
  const Lab = window.ProcLab, { NAMES, PAL, INK, DIM, FAINT, mmss, noteName } = Lab.util, WL = window.WaitsLab;
  const label = n => (window.Proc.INSTRUMENTS[n] || {}).label || n, drum = n => { const I = window.Proc.INSTRUMENTS[n]; return !I || I.drum; };
  const SECTION = { intro: 'Intro', verse: 'Verse', bridge: 'Bridge', solo: 'Solo', tag: 'Tag', patter: 'Talking', piano: 'Piano solo', vamp: 'Vamp', break: 'Guitar break', brass: 'Brass', outro: 'Outro', chorus: 'Chorus', interlude: 'Interlude', tune: 'Tune', trio: 'Trio', shout: 'Shout chorus' };
  const FAM = { keys: ['piano', 'upiano', 'organ'], strings: ['violin', 'cello', 'upright', 'guitar'], reeds: ['tenor', 'clarinet', 'bassclar'], brass: ['harmon', 'trumpet', 'trombone', 'tuba'], mallets: ['marimba', 'glock'], voice: ['choir', 'bullhorn'], struck: ['kit', 'junk'] };
  const FCOL = { keys: '#7fb7d9', strings: '#6fc2a6', reeds: '#e8a23a', brass: '#e06f6f', mallets: '#c8b6ff', voice: '#f2d16b', struck: '#9aa0a6' };
  const famOf = n => Object.keys(FAM).find(k => FAM[k].includes(n)) || 'keys';
  const last = S => { const i = S.entryAt(Lab.frozen ?? S.now); return i >= 0 ? S.tl[i] : null; };
  Object.assign(Lab.config, {
    swing: true, soloSections: ['solo', 'interlude', 'break', 'brass', 'piano'],
    keyHint: v => v.keyPc !== undefined ? { pc: v.keyPc, minor: !!v.minor, mode: v.minor ? 'minor' : 'major' } : null,
    title: P => { const e = P.timeline[0]; return e && e.view ? e.view.side.map(t => t.title).join(' / ') : 'AlgoWaits'; },
    form: [
      { label: 'Tune', get: v => v.title || '' },
      { label: 'Section', get: v => SECTION[v.section] || v.section || '' },
      { label: 'Key', get: v => v.key || '' },
      { label: 'Period', get: v => v.period === 'late' ? 'late (1983–2011)' : 'early (1973–80)' },
    ],
    colorOf: lab => ({ 'late (1983–2011)': '#b5651d', 'early (1973–80)': '#3d5a80' })[lab],
  });
  const baseWhy = Lab.config.why;
  Lab.config.why = (f, S) => {
    const extra = { patter: 'Talking: a syllable on the reciting tone, as the words of a beat recitation fall on one pitch and drop at the end of the line.', junk: 'Struck junk: ' + ((WL.JUNKS.find(j => j[0] === f.m) || [0, 'an object'])[1]) + '.', counter: 'The trombone a tenth above the bass, following its chromatic fall: the lament of the Weill songs.', crowd: 'The crowd joining the shout chorus.', drone: 'The pump organ\'s drone: root and fifth held under the stomp.', riff: 'The ostinato the stomp is built on.', strings: 'The strings: long chord tones swelling in, as in his string-orchestra ballads.', fill: 'A fill between the sung lines.', vocal: f.inst === 'bullhorn' ? 'The voice through a bullhorn: band-limited and overdriven.' : 'The sung melody (on a vowel; the words are left out).' }[f.part];
    return [extra, baseWhy(f, S)].filter(Boolean).join(' ');
  };

  // ── Junkyard ──
  Lab.add({
    id: 'junk', label: 'Junkyard',
    about: 'The late band\'s percussion is found and struck: brake drums, an anvil, cowbells, a slapstick, a ratchet, a concert bass drum, clash cymbals. Left: the last four bars, one row per object, each stroke where it fell and as big as it was hit. Right: the share of all the notes in each piece so far that were struck rather than pitched, early against late. In his own words he wanted percussion that sounded like the things themselves.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, i1 = S.entryAt(now); if (i1 < 0) return 'Press Play.';
      const rowsAll = [...new Map(WL.JUNKS.map(([k, n]) => [n, WL.JUNKS.filter(j => j[1] === n).map(j => j[0])])).entries()];
      const x0 = 120 * sc, w = W * 0.58 - x0, rh = (H - 60 * sc) / rowsAll.length, e = S.tl[i1], meter = (e.view && e.view.meter) || 4, span = meter * 4, i0 = Math.max(0, i1 - span + 1);
      cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle';
      rowsAll.forEach(([name], r) => { cx.fillStyle = DIM; cx.textAlign = 'right'; cx.fillText(name, x0 - 8 * sc, 30 * sc + (r + 0.5) * rh); cx.fillStyle = FAINT; cx.fillRect(x0, 30 * sc + (r + 0.5) * rh, w, 1); });
      for (let b = 0; b <= span; b++) { cx.fillStyle = b % meter === 0 ? 'rgba(255,255,255,.3)' : FAINT; cx.fillRect(x0 + b / span * w, 30 * sc, 1, rh * rowsAll.length); }
      let n = 0;
      for (let i = i0; i <= i1; i++) for (const nn of S.tl[i].notes) { if (nn[0] !== 'junk') continue; const r = rowsAll.findIndex(([, ks]) => ks.includes(nn[1])); if (r < 0) continue; n++; cx.fillStyle = '#d98b4f'; cx.globalAlpha = 0.5 + 0.5 * nn[3]; cx.beginPath(); cx.arc(x0 + (i - i0 + (nn[5] || 0)) / span * w, 30 * sc + (r + 0.5) * rh, (2 + 7 * nn[3]) * sc, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = 1; }
      // struck share per piece
      const by = {}; for (const f of S.flat) { if (f.t > S.now) break; const v = f.e.view; const k = v.perf + ':' + v.ti; const B = by[k] = by[k] || { title: v.title, period: v.period, struck: 0, all: 0 }; B.all++; if (drum(f.inst)) B.struck++; }
      const x1 = W * 0.64; cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = `600 ${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText('Struck notes, piece by piece', x1, 24 * sc);
      Object.values(by).slice(-8).forEach((B, r) => { const y = 50 * sc + r * 34 * sc, p = B.struck / B.all; cx.fillStyle = DIM; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${B.title} (${B.period})`, x1, y); cx.fillStyle = FAINT; cx.fillRect(x1, y + 8 * sc, W - 30 * sc - x1, 8 * sc); cx.fillStyle = B.period === 'late' ? '#d98b4f' : '#7fb7d9'; cx.fillRect(x1, y + 8 * sc, (W - 30 * sc - x1) * p, 8 * sc); cx.fillStyle = INK; cx.fillText(Math.round(p * 100) + '%', W - 60 * sc, y); });
      return n ? `${n} junk strokes in the last four bars` : 'No junk here: the junkyard plays in the late pieces.';
    },
  });

  // ── Early and late ──
  Lab.add({
    id: 'periods', label: 'Early & late',
    about: 'The two periods compared, measured piece by piece from what was played: how rich the chords are (the share of beats on a four-note chord: sevenths, sixths, diminished), how often the chord changes (per bar), how much of the sound is struck, how much the tempo moves (rubato, as the spread of the beat\'s length), and the families of instruments (stacked bar). The early songs come out rich in chords and changes, smooth in tempo-shaping and sweet in sound; the late ones fewer chords, more struck sound, brass and reeds.',
    draw(cx, W, H, S) {
      const sc = W / 1000, by = {};
      for (let i = 0; i < S.tl.length && S.tl[i].t <= S.now; i++) { const e = S.tl[i], v = e.view; const k = v.perf + ':' + v.ti; const B = by[k] = by[k] || { title: v.title, period: v.period, piece: v.piece, beats: 0, rich: 0, changes: 0, bars: 0, ds: [], fam: {}, struck: 0, all: 0, prev: null, prevBar: -1 };
        B.beats++; const c = v.beatsL[v.idx]; if (c.tones.length >= 4) B.rich++; if (B.prev && B.prev !== c) B.changes++; B.prev = c; if (v.beat === 0) B.bars++; B.ds.push(e.d);
        for (const n of e.notes) { B.all++; if (drum(n[0])) B.struck++; const fm = famOf(n[0]); B.fam[fm] = (B.fam[fm] || 0) + 1; } }
      const list = Object.values(by).slice(-7); if (!list.length) return 'Press Play.';
      const cols = [['chords rich', B => B.rich / B.beats], ['changes / bar', B => B.changes / Math.max(1, B.bars) / 2], ['struck', B => B.struck / Math.max(1, B.all)], ['rubato', B => { const m = B.ds.reduce((a, b) => a + b, 0) / B.ds.length, sd = Math.sqrt(B.ds.reduce((a, b) => a + (b - m) ** 2, 0) / B.ds.length); return Math.min(1, sd / m * 4); }]];
      const x0 = 230 * sc, cw = (W * 0.62 - x0) / cols.length, rh = Math.min(44 * sc, (H - 50 * sc) / list.length);
      cx.textBaseline = 'middle'; cx.font = `600 ${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM; cx.textAlign = 'left';
      cols.forEach(([n], i) => cx.fillText(n, x0 + i * cw, 18 * sc)); cx.fillText('families of instruments', W * 0.64, 18 * sc);
      list.forEach((B, r) => {
        const y = 40 * sc + r * rh, col = B.period === 'late' ? '#d98b4f' : '#7fb7d9';
        cx.fillStyle = INK; cx.font = `${Math.round(11.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'left'; cx.fillText(B.title, 14 * sc, y); cx.fillStyle = DIM; cx.font = `${Math.round(9.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${B.piece} · ${B.period}`, 14 * sc, y + 13 * sc);
        cols.forEach(([n, f], i) => { const v = Math.max(0, Math.min(1, f(B))); cx.fillStyle = FAINT; cx.fillRect(x0 + i * cw, y - 5 * sc, cw - 16 * sc, 10 * sc); cx.fillStyle = col; cx.fillRect(x0 + i * cw, y - 5 * sc, (cw - 16 * sc) * v, 10 * sc); cx.fillStyle = INK; cx.font = `${Math.round(9.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(n === 'changes / bar' ? (f(B) * 2).toFixed(2) : Math.round(v * 100) + '%', x0 + i * cw, y + 12 * sc); });
        const fx = W * 0.64, fw = W - 20 * sc - fx, tot = Object.values(B.fam).reduce((a, b) => a + b, 0) || 1; let acc = 0;
        for (const k of Object.keys(FAM)) { const v = (B.fam[k] || 0) / tot; cx.fillStyle = FCOL[k]; cx.fillRect(fx + acc * fw, y - 7 * sc, v * fw, 14 * sc); acc += v; }
      });
      let lx = W * 0.64; cx.font = `${Math.round(9.5 * sc)}px "IBM Plex Sans", sans-serif`; for (const k of Object.keys(FAM)) { cx.fillStyle = FCOL[k]; cx.fillRect(lx, H - 16 * sc, 8 * sc, 8 * sc); cx.fillStyle = DIM; cx.fillText(k, lx + 11 * sc, H - 12 * sc); lx += cx.measureText(k).width + 24 * sc; }
      return `${list.length} piece${list.length === 1 ? '' : 's'} compared`;
    },
  });

  // ── Rubato ──
  Lab.add({
    id: 'rubato', label: 'Rubato',
    about: 'The tempo of the performance, beat by beat (each dot is one beat, its height the tempo it was played at). The ballads breathe: they slow into the end of each four-bar phrase, take a breath at the end of eight, and broaden at the end of the song; the stomps and marches keep time. The bands behind are the pieces.',
    draw(cx, W, H, S) {
      const sc = W / 1000, upto = S.entryAt(S.now); if (upto < 1) return 'Press Play.';
      const t0 = S.tl[0].t, span = Math.max(20, S.now - t0), x0 = 50 * sc, w = W - 70 * sc, y0 = 20 * sc, h = H - 60 * sc;
      let lo = 1e9, hi = 0; for (let i = 0; i <= upto; i++) { const b = 60 / S.tl[i].d; lo = Math.min(lo, b); hi = Math.max(hi, b); } lo = Math.floor(lo / 10) * 10 - 5; hi = Math.ceil(hi / 10) * 10 + 5;
      const X = t => x0 + (t - t0) / span * w, Y = b => y0 + h - (b - lo) / (hi - lo) * h;
      let pv = null, st = 0; for (let i = 0; i <= upto; i++) { const v = S.tl[i].view; if (v.ti !== pv || i === upto) { if (pv !== null) { cx.fillStyle = PAL[pv % PAL.length]; cx.globalAlpha = 0.07; cx.fillRect(X(S.tl[st].t), y0, X(S.tl[i].t) - X(S.tl[st].t), h); cx.globalAlpha = 1; } pv = v.ti; st = i; } }
      for (let b = lo; b <= hi; b += 10) { cx.fillStyle = FAINT; cx.fillRect(x0, Y(b), w, 1); cx.fillStyle = DIM; cx.font = `${Math.round(10 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.fillText(b, x0 - 6 * sc, Y(b)); }
      cx.fillStyle = '#e8a23a'; const stride = Math.max(1, Math.floor(upto / 2500));
      for (let i = 0; i <= upto; i += stride) { const e = S.tl[i]; cx.fillRect(X(e.t) - 1, Y(60 / e.d) - 1, 2.5 * sc, 2.5 * sc); }
      const e = S.tl[upto], v = e.view; cx.textAlign = 'left'; cx.fillStyle = DIM; cx.fillText('beats per minute', x0, H - 14 * sc);
      return `${v.title}: ${Math.round(60 / e.d)} BPM now${v.rubato ? ' (rubato)' : ' (strict time)'}`;
    },
  });

  // ── Accents: where in the bar each instrument plays ──
  Lab.add({
    id: 'accents', label: 'Accents',
    about: 'For each instrument over the last thirty seconds, where in the bar its notes start, beat by beat and quarter-beat by quarter-beat, the bars taller for louder notes. The patterns that make the styles show at once: the waltz\'s oom-pah-pah (bass on one, chords on two and three), the tango\'s habanera (one, the and of two, three, four), the march\'s tuba on one and three, the stomp\'s bass drum on one and brake drums on two and four, the swing ride.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, notes = S.notesIn(now - 30, now).filter(f => f.t <= now && f.e.view), by = {};
      let meter = 4; for (const f of notes) { const v = f.e.view; meter = v.meter || 4; const p = Math.round(((v.beat || 0) + f.off) * 4) % (meter * 4); (by[f.inst] = by[f.inst] || new Array(16).fill(0))[p] += f.vel; }
      const insts = Object.keys(by), x0 = 140 * sc, w = W - 30 * sc - x0, rh = Math.min(48 * sc, (H - 50 * sc) / Math.max(1, insts.length)), cells = meter * 4;
      cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle';
      for (let b = 0; b < meter; b++) { cx.fillStyle = DIM; cx.textAlign = 'center'; cx.fillText(String(b + 1), x0 + (b * 4 + 0.5) / cells * w, 16 * sc); }
      insts.forEach((n, r) => { const y = 30 * sc + r * rh, arr = by[n], mx = Math.max(...arr) || 1; cx.fillStyle = DIM; cx.textAlign = 'right'; cx.fillText(label(n), x0 - 8 * sc, y + rh / 2);
        for (let k = 0; k < cells; k++) { cx.fillStyle = k % 4 === 0 ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.025)'; cx.fillRect(x0 + k / cells * w + 1, y + 2, w / cells - 2, rh - 4); const v = arr[k] / mx; if (v > 0) { cx.fillStyle = S.color(n); cx.globalAlpha = 0.9; cx.fillRect(x0 + k / cells * w + 2, y + rh - 3 - (rh - 8) * v, w / cells - 4, (rh - 8) * v); cx.globalAlpha = 1; } } });
      const e = last(S), v = e && e.view;
      return v ? `${v.piece}${v.tango ? ' (tango)' : ''} in ${v.meter}/4` : 'Press Play.';
    },
  });

  // ── Bass line ──
  Lab.add({
    id: 'bassline', label: 'Bass line',
    about: 'The bass of the current piece (double bass or tuba) over its form, each note a dot at its pitch. Runs that fall by step, three notes or more, are joined in teal: in the Weill songs the bass falls chromatically from the tonic to the dominant (the lament, the oldest of minor-key grounds); in the ballads it walks; in the stomp it repeats a riff. Below: how much of the line moves by step, by leap, or repeats, and how many falling runs there were.',
    draw(cx, W, H, S) {
      const sc = W / 1000, e = last(S), v = e && e.view; if (!v) return 'Press Play.';
      const notes = S.flat.filter(f => f.t <= S.now && f.e.view.perf === v.perf && f.e.view.ti === v.ti && f.part === 'bass' && !drum(f.inst)).sort((a, b) => a.t - b.t).slice(-160);
      if (notes.length < 2) return 'Waiting for the bass.';
      const x0 = 40 * sc, w = W - 60 * sc, y0 = 20 * sc, h = H * 0.62, t0 = notes[0].t, t1 = Math.max(notes[notes.length - 1].t, t0 + 1), lo = Math.min(...notes.map(f => f.m)) - 2, hi = Math.max(...notes.map(f => f.m)) + 2;
      const X = t => x0 + (t - t0) / (t1 - t0) * w, Y = m => y0 + h - (m - lo) / (hi - lo) * h;
      for (let m = Math.ceil(lo); m <= hi; m++) if (m % 12 === 0) { cx.fillStyle = FAINT; cx.fillRect(x0, Y(m), w, 1); cx.fillStyle = DIM; cx.font = `${Math.round(10 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.fillText(noteName(m), x0 - 4 * sc, Y(m)); }
      let step = 0, leap = 0, same = 0, runs = 0, chrom = 0, run = [notes[0]];
      const flush = () => { if (run.length >= 3) { runs++; const isChrom = run.every((f, i) => !i || run[i - 1].m - f.m === 1); if (isChrom) chrom++; cx.strokeStyle = isChrom ? '#7fd1c2' : 'rgba(127,209,194,.5)'; cx.lineWidth = (isChrom ? 3 : 2) * sc; cx.beginPath(); run.forEach((f, i) => cx[i ? 'lineTo' : 'moveTo'](X(f.t), Y(f.m))); cx.stroke(); } };
      for (let i = 1; i < notes.length; i++) { const d = notes[i].m - notes[i - 1].m; if (d === 0) same++; else if (Math.abs(d) <= 2) step++; else leap++; if (d < 0 && d >= -2) run.push(notes[i]); else { flush(); run = [notes[i]]; } }
      flush();
      for (const f of notes) { cx.fillStyle = S.color(f.inst); cx.beginPath(); cx.arc(X(f.t), Y(f.m), 3 * sc, 0, Math.PI * 2); cx.fill(); }
      const tot = step + leap + same || 1, yS = H * 0.78; cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = `${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`;
      cx.fillText(`${label(notes[0].inst)} in ${v.title}: by step ${Math.round(100 * step / tot)}% · by leap ${Math.round(100 * leap / tot)}% · repeated ${Math.round(100 * same / tot)}%`, x0, yS);
      cx.fillText(`${runs} falling run${runs === 1 ? '' : 's'} of three notes or more, ${chrom} of them chromatic`, x0, yS + 20 * sc);
      return `${runs} falling runs, ${chrom} chromatic${chrom && v.kind === 'cabaret' ? ': the lament' : ''}`;
    },
  });
})();
