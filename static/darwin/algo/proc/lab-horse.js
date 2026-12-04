/* Analysis views for AlgoHorse (with the jazz tab's Harmony, Key cycle, Solos, Feel and Interplay): the toy box, track
   by track; quiet against loud, song by song (Sparklehorse's records alternate the whispered and the blown-out); the
   borrowed chords that darken the major keys; and the four-track tape on the mix. */
(function () {
  'use strict';
  const Lab = window.ProcLab, { PAL, INK, DIM, FAINT } = Lab.util, HL = window.HorseLab;
  const label = n => (window.Proc.INSTRUMENTS[n] || {}).label || n, drum = n => { const I = window.Proc.INSTRUMENTS[n]; return !I || I.drum; };
  const SECTION = { intro: 'Intro', verse: 'Verse', chorus: 'Chorus', interlude: 'Interlude', coda: 'Coda', noise: 'Feedback break', end: 'End', strings: 'Strings', radio: 'Radio fragment' };
  const TOYS = ['toy', 'glock', 'toys', 'psaltery', 'strum'];
  const last = S => { const i = S.entryAt(Lab.frozen ?? S.now); return i >= 0 ? S.tl[i] : null; };
  const songs = S => { const by = {}; for (let i = 0; i < S.tl.length && S.tl[i].t <= S.now; i++) { const e = S.tl[i], v = e.view; const k = v.perf + ':' + v.ti; (by[k] = by[k] || { title: v.title, kind: v.kind, piece: v.piece, es: [] }).es.push(e); } return Object.values(by); };
  Object.assign(Lab.config, {
    swing: false, soloSections: ['noise', 'interlude', 'strings'],
    keyHint: v => v.keyPc !== undefined ? { pc: v.keyPc, minor: false, mode: 'major' } : null,
    title: P => { const e = P.timeline[0]; return e && e.view ? e.view.side.map(t => t.title).join(' / ') : 'AlgoHorse'; },
    form: [
      { label: 'Song', get: v => v.title || '' },
      { label: 'Section', get: v => SECTION[v.section] || v.section || '' },
      { label: 'Kind', get: v => v.piece || '' },
      { label: 'Key', get: v => v.key || '' },
    ],
    colorOf: lab => ({ 'Toy lullaby': '#c8b6ff', 'Fuzz rocker': '#e06f6f', 'Country waltz': '#e8a23a', 'Wide-screen ballad': '#7fb7d9', 'Radio fragment': '#9aa0a6' })[lab],
  });
  const baseWhy = Lab.config.why;
  Lab.config.why = (f, S) => {
    const v = f.e.view, extra = {
      toy: 'The toy piano: struck metal rods, a thin bright tone that never quite settles in tune, the lullabies\' ostinato and, in the rockers, the riff doubled two octaves up.',
      toys: 'The toy box: ' + ({ 70: 'a small shaker', 82: 'a small shaker', 84: 'wind chimes', 72: 'a toy train whistle', 73: 'a toy train whistle, falling' }[f.m] || 'a toy') + '.',
      drone: 'The pump organ\'s drone: the key note and its fifth held under the song.', power: 'A power chord (root, fifth, octave) through fuzz.', feedback: 'Feedback: a long guitar note left to howl in the break.',
      strum: 'The strumstick, finger-picked: thumb on the bass, fingers on the offbeats.', vocal: 'The song\'s melody, carried where the voice would be (no synthetic voices).', glock: 'The glockenspiel, a music-box line high above.',
    }[f.part];
    const bor = v && v.borrowed ? ` The chord, ${v.chord} (${v.deg}), is borrowed from the minor key.` : '';
    return [extra, baseWhy(f, S), bor].filter(Boolean).join(' ');
  };

  // ── Toy box ──
  Lab.add({
    id: 'toybox', label: 'Toy box',
    about: 'The home studio\'s small instruments: the toy piano, the glockenspiel, the toy box (shakers, wind chimes, a toy train whistle), the bowed psaltery and the strumstick. Left: the last four bars, one row each, every note where it fell and as big as it was played. Right: song by song, the share of all notes played on these toys against the rest of the band, so the lullabies and fragments show up as toy-heavy and the rockers as band-heavy.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, i1 = S.entryAt(now); if (i1 < 0) return 'Press Play.';
      const e = S.tl[i1], meter = (e.view && e.view.meter) || 4, span = meter * 4, i0 = Math.max(0, i1 - span + 1), x0 = 130 * sc, w = W * 0.56 - x0, rh = (H - 50 * sc) / TOYS.length;
      cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle';
      TOYS.forEach((n, r) => { cx.fillStyle = DIM; cx.textAlign = 'right'; cx.fillText(label(n), x0 - 8 * sc, 24 * sc + (r + 0.5) * rh); cx.fillStyle = FAINT; cx.fillRect(x0, 24 * sc + (r + 0.5) * rh, w, 1); });
      for (let b = 0; b <= span; b++) { cx.fillStyle = b % meter === 0 ? 'rgba(255,255,255,.3)' : FAINT; cx.fillRect(x0 + b / span * w, 24 * sc, 1, rh * TOYS.length); }
      let n = 0;
      for (let i = i0; i <= i1; i++) for (const nn of S.tl[i].notes) { const r = TOYS.indexOf(nn[0]); if (r < 0) continue; n++; cx.fillStyle = S.color(nn[0]); cx.globalAlpha = 0.45 + 0.55 * nn[3]; cx.beginPath(); cx.arc(x0 + (i - i0 + (nn[5] || 0)) / span * w, 24 * sc + (r + 0.5) * rh, (2 + 6 * nn[3]) * sc, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = 1; }
      const x1 = W * 0.62, list = songs(S).slice(-8); cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = `600 ${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText('Toys, song by song', x1, 20 * sc);
      list.forEach((B, r) => { let toy = 0, all = 0; for (const e2 of B.es) for (const x of e2.notes) { all++; if (TOYS.includes(x[0])) toy++; } const p = all ? toy / all : 0, y = 44 * sc + r * 32 * sc;
        cx.fillStyle = DIM; cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${B.title} · ${B.piece}`, x1, y); cx.fillStyle = FAINT; cx.fillRect(x1, y + 8 * sc, W - 30 * sc - x1, 8 * sc); cx.fillStyle = '#c8b6ff'; cx.fillRect(x1, y + 8 * sc, (W - 30 * sc - x1) * p, 8 * sc); cx.fillStyle = INK; cx.fillText(Math.round(p * 100) + '%', W - 26 * sc, y); });
      return n ? `${n} toy notes in the last four bars` : 'No toys in these bars.';
    },
  });

  // ── Quiet and loud ──
  Lab.add({
    id: 'loud', label: 'Quiet & loud',
    about: 'Sparklehorse records put the whispered next to the blown-out. Each song so far, measured from what was played: how loud its notes are on average, how many notes sound per second, how much of it is distorted guitar, and its tempo. The line under the bars joins the loudness from song to song: on an album side it zigzags.',
    draw(cx, W, H, S) {
      const sc = W / 1000, list = songs(S).slice(-8); if (!list.length) return 'Press Play.';
      const rows = list.map(B => { let vel = 0, n = 0, fuzz = 0, secs = 0; for (const e of B.es) { secs += e.d; for (const x of e.notes) { n++; vel += x[3]; if (['rgtr', 'lgtr'].includes(x[0]) && ['power', 'feedback', 'riff', 'vocal'].includes(x[4])) fuzz++; } }
        return { B, loud: n ? vel / n : 0, dens: n / Math.max(1, secs), fuzz: n ? fuzz / n : 0, bpm: 60 / (secs / B.es.length) }; });
      const cols = [['loudness', r => r.loud], ['notes / s', r => Math.min(1, r.dens / 14)], ['fuzz', r => r.fuzz], ['tempo', r => Math.min(1, r.bpm / 180)]];
      const x0 = 230 * sc, cw = (W - 30 * sc - x0) / cols.length, rh = Math.min(34 * sc, (H * 0.62) / rows.length);
      cx.textBaseline = 'middle'; cx.font = `600 ${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM; cx.textAlign = 'left'; cols.forEach(([n], i) => cx.fillText(n, x0 + i * cw, 16 * sc));
      rows.forEach((r, k) => { const y = 36 * sc + k * rh, col = Lab.config.colorOf(r.B.piece) || PAL[k % PAL.length];
        cx.fillStyle = INK; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(r.B.title, 14 * sc, y); cx.fillStyle = DIM; cx.font = `${Math.round(9.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(r.B.piece, 14 * sc, y + 12 * sc);
        cols.forEach(([n, f], i) => { const v = Math.max(0, Math.min(1, f(r))); cx.fillStyle = FAINT; cx.fillRect(x0 + i * cw, y - 5 * sc, cw - 18 * sc, 10 * sc); cx.fillStyle = col; cx.fillRect(x0 + i * cw, y - 5 * sc, (cw - 18 * sc) * v, 10 * sc);
          cx.fillStyle = INK; cx.font = `${Math.round(9.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(n === 'notes / s' ? r.dens.toFixed(1) : n === 'tempo' ? Math.round(r.bpm) : Math.round(f(r) * 100) + '%', x0 + i * cw + cw - 16 * sc, y); }); });
      // the zigzag
      const y0 = H * 0.78, h = H * 0.17, xs = i => 40 * sc + i * (W - 80 * sc) / Math.max(1, rows.length - 1);
      cx.strokeStyle = '#e8a23a'; cx.lineWidth = 2 * sc; cx.beginPath(); rows.forEach((r, i) => cx[i ? 'lineTo' : 'moveTo'](xs(i), y0 + h - r.loud * h)); cx.stroke();
      rows.forEach((r, i) => { cx.fillStyle = Lab.config.colorOf(r.B.piece) || '#fff'; cx.beginPath(); cx.arc(xs(i), y0 + h - r.loud * h, 4 * sc, 0, Math.PI * 2); cx.fill(); });
      const lo = rows.reduce((a, r) => r.loud < a.loud ? r : a), hi = rows.reduce((a, r) => r.loud > a.loud ? r : a);
      return rows.length > 1 ? `Quietest: ${lo.B.title} (${lo.B.piece}); loudest: ${hi.B.title} (${hi.B.piece})` : `${rows[0].B.title}: loudness ${Math.round(rows[0].loud * 100)}%`;
    },
  });

  // ── Borrowed chords ──
  Lab.add({
    id: 'borrowed', label: 'Borrowed chords',
    about: 'The songs are in major keys, but many of their chords come from the parallel minor: the minor four (iv), the flat seven (♭VII), flat six (♭VI) and flat three (♭III). They darken a bright progression for a moment, the sound of so many of these songs (I – IV – iv – I). Top: the current song\'s chords in order, borrowed ones in amber, with their degrees. Below: for each song so far, the share of its beats spent on a borrowed chord.',
    draw(cx, W, H, S) {
      const sc = W / 1000, e = last(S), v = e && e.view; if (!v) return 'Press Play.';
      const seq = []; for (let i = 0; i < S.tl.length && S.tl[i].t <= S.now; i++) { const w = S.tl[i].view; if (w.perf !== v.perf || w.ti !== v.ti) continue; const c = w.beatsL[w.idx]; if (!seq.length || seq[seq.length - 1].c !== c) seq.push({ c, n: 1, now: false }); else seq[seq.length - 1].n++; }
      const show = seq.slice(-24), bw = (W - 40 * sc) / Math.max(8, show.length);
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      show.forEach((x, i) => { const X = 20 * sc + i * bw, isNow = i === show.length - 1; cx.fillStyle = x.c.borrowed ? 'rgba(240,180,76,.85)' : 'rgba(255,255,255,.12)'; cx.fillRect(X + 2, 24 * sc, bw - 4, 46 * sc);
        if (isNow) { cx.strokeStyle = '#fff'; cx.lineWidth = 2 * sc; cx.strokeRect(X + 2, 24 * sc, bw - 4, 46 * sc); }
        cx.fillStyle = x.c.borrowed ? '#1a1208' : INK; cx.font = `600 ${Math.round(Math.min(14, bw / 4.5 / sc) * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(x.c.sym, X + bw / 2, 40 * sc); cx.font = `${Math.round(Math.min(11, bw / 5 / sc) * sc)}px "IBM Plex Mono", monospace`; cx.fillText(x.c.deg, X + bw / 2, 58 * sc); });
      const list = songs(S).slice(-8), x0 = 260 * sc; cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = `600 ${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText('Beats on a borrowed chord, song by song', 20 * sc, 96 * sc);
      let tot = 0, bor = 0;
      list.forEach((B, r) => { let b = 0; for (const e2 of B.es) if (e2.view.borrowed) b++; tot += B.es.length; bor += b; const p = b / Math.max(1, B.es.length), y = 120 * sc + r * 26 * sc;
        cx.fillStyle = DIM; cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${B.title} · ${B.piece}`, 20 * sc, y); cx.fillStyle = FAINT; cx.fillRect(x0, y - 4 * sc, W - 80 * sc - x0, 8 * sc); cx.fillStyle = '#f0b44c'; cx.fillRect(x0, y - 4 * sc, (W - 80 * sc - x0) * p, 8 * sc); cx.fillStyle = INK; cx.fillText(Math.round(p * 100) + '%', W - 70 * sc, y); });
      return `${v.chord} (${v.deg})${v.borrowed ? ' is borrowed from the minor' : ' is in the key'} · ${Math.round(100 * bor / Math.max(1, tot))}% of beats so far on borrowed chords`;
    },
  });

  // ── Tape ──
  Lab.add({
    id: 'tape', label: 'Tape',
    about: 'The four-track cassette on the mix, as set by the Tape control (and pushed further in the radio fragments). Top: the playback speed over the last four seconds, in cents (hundredths of a semitone) from true pitch: the slow wow of a stretched tape (0.6 times a second) with a fast flutter (7.3 times a second) on top. Bottom: how much of the top end survives (the cutoff of the worn high frequencies) and the level of the hiss.',
    draw(cx, W, H, S) {
      const sc = W / 1000, e = last(S), v = e && e.view; if (!v) return 'Press Play.';
      const k = Math.max(v.tape / 100, v.kind === 'radio' ? 0.85 : 0), now = S.now, wow = 0.0012 * k, fl = 0.0001 * k;
      // a modulated delay of depth d at rate f shifts pitch by up to 2π f d (as a ratio): in cents
      const centsAt = t => 1200 * Math.log2(1 + 2 * Math.PI * (0.6 * wow * Math.cos(2 * Math.PI * 0.6 * t) + 7.3 * fl * Math.cos(2 * Math.PI * 7.3 * t)));
      const x0 = 60 * sc, w = W - 90 * sc, y0 = 30 * sc, h = H * 0.42, maxC = Math.max(5, 1200 * Math.log2(1 + 2 * Math.PI * (0.6 * 0.0012 + 7.3 * 0.0001)));
      cx.fillStyle = FAINT; cx.fillRect(x0, y0 + h / 2, w, 1); cx.fillStyle = DIM; cx.font = `${Math.round(10 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'right'; cx.textBaseline = 'middle';
      cx.fillText(`+${maxC.toFixed(0)}¢`, x0 - 6 * sc, y0); cx.fillText('0', x0 - 6 * sc, y0 + h / 2); cx.fillText(`−${maxC.toFixed(0)}¢`, x0 - 6 * sc, y0 + h);
      cx.strokeStyle = '#7fd1c2'; cx.lineWidth = 2 * sc; cx.beginPath(); for (let i = 0; i <= 400; i++) { const t = now - 4 + i / 100, c = centsAt(t); cx[i ? 'lineTo' : 'moveTo'](x0 + i / 400 * w, y0 + h / 2 - c / maxC * h / 2); } cx.stroke();
      const cut = 20000 - 13500 * Math.pow(k, 0.7), hissDb = k > 0 ? 20 * Math.log10(0.02 * k) : -Infinity, yb = H * 0.68;
      cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`;
      cx.fillText(`Top end kept up to ${(cut / 1000).toFixed(1)} kHz`, x0, yb); cx.fillStyle = FAINT; cx.fillRect(x0, yb + 12 * sc, w, 10 * sc); cx.fillStyle = '#f0b44c'; cx.fillRect(x0, yb + 12 * sc, w * cut / 20000, 10 * sc);
      cx.fillStyle = INK; cx.fillText(k > 0 ? `Hiss at about ${hissDb.toFixed(0)} dB below full scale` : 'No hiss', x0, yb + 44 * sc);
      const peak = Math.abs(centsAt(now)); return `${Math.round(v.tape)}% tape${v.kind === 'radio' ? ' (pushed to 85% in the radio fragment)' : ''} · speed off by up to ${maxC * k ? (maxC * k).toFixed(1) : 0}¢ · now ${peak.toFixed(1)}¢`;
    },
  });
})();
