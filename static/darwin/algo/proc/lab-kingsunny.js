/* Analysis views for AlgoKingSunny (with the jazz tab's Harmony, Key cycle and Interplay): the web of guitar parts on the
   sixteenth grid; the talking drum's speech-like tones and glides; and the medley, song by song and key by key. */
(function () {
  'use strict';
  const Lab = window.ProcLab, { INK, DIM, FAINT } = Lab.util;
  const COL = { 'tenor guitar': '#e8eefc', 'rhythm guitar': '#9fb8ff', call: '#ffd27f', answer: '#ffb74d', steel: '#7fe0d0', 'talking drum': '#ff9e5e', bass: '#5b78d6', agogo: '#f2c14e', shekere: '#c9c3a6', congas: '#c98a4b', drums: '#aab' };
  Object.assign(Lab.config, {
    swing: false, soloSections: ['talk', 'steel'],
    keyHint: v => v.keyPc !== undefined ? { pc: v.keyPc, minor: false, mode: 'major' } : null,
    title: P => { const e = P.timeline[0]; return e && e.view ? e.view.medley.map(m => m.title).join(' / ') : 'AlgoKingSunny'; },
    form: [{ label: 'Song', get: v => v.title || '' }, { label: 'Section', get: v => v.sectionName || '' }, { label: 'Key', get: v => v.key || '' }, { label: 'Band', get: v => v.eraName || '' }],
    colorOf: lab => ({ 'Guitars enter': '#9fb8ff', 'Song (call)': '#ffd27f', 'Answer in thirds': '#ffb74d', 'Talking drum': '#ff9e5e', 'Pedal steel': '#7fe0d0', Dub: '#5b78d6', 'Talking-drum bridge': '#ff9e5e' })[lab],
  });
  const baseWhy = Lab.config.why;
  Lab.config.why = (f, S) => [{ 'tenor guitar': 'The tenor guitar\'s picked ostinato, cycling through the chord (from highlife and palm-wine guitar).', 'rhythm guitar': 'The rhythm guitar\'s offbeat chop.', call: 'The song\'s call (in the records, King Sunny Adé\'s voice; here the lead guitar).', answer: 'The answer in thirds: two guitars a third apart, as the chorus would sing it.', steel: 'The Hawaiian pedal steel, sliding into or between notes.', 'talking drum': 'The talking drum: a stroke on one of three tones, ' + (f.shape && f.shape.startsWith('gl') ? 'gliding as the strings are squeezed.' : 'held steady.'), agogo: 'The agogo bell\'s cycle.' }[f.part], baseWhy(f, S)].filter(Boolean).join(' ');

  // ── Guitar web ──
  Lab.add({
    id: 'web', label: 'Guitar web',
    about: 'The guitars, steel and talking drum of the last two bars on the sixteenth grid, with the bass and agogo bell underneath. Jùjú guitars play small, different parts that fit into each other: the tenor guitar picks steadily, the rhythm guitar chops in the gaps on the offbeats, the lead calls in longer notes and the talking drum answers in the spaces the call leaves.',
    draw(cx, W, H, S) {
      const sc = W / 1000, i1 = S.entryAt(Lab.frozen ?? S.now); if (i1 < 0) return 'Press Play.';
      let i0 = i1; let downs = 0; while (i0 > 0) { if (S.tl[i0].view.beat === 0 && ++downs === 2) break; i0--; }
      const rows = ['call', 'answer', 'steel', 'talking drum', 'tenor guitar', 'rhythm guitar', 'bass', 'agogo'], steps = 32, x0 = 120 * sc, cw = (W - x0 - 20 * sc) / steps, rh = (H - 30 * sc) / rows.length; let n = 0;
      cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle';
      rows.forEach((r, k) => { cx.textAlign = 'right'; cx.fillStyle = DIM; cx.fillText(r, x0 - 8 * sc, 14 * sc + (k + 0.5) * rh); for (let s = 0; s < steps; s++) { cx.fillStyle = s % 4 === 0 ? 'rgba(255,255,255,.07)' : FAINT; cx.fillRect(x0 + s * cw + 1, 14 * sc + k * rh + 2, cw - 2, rh - 4); } });
      for (let i = i0; i <= i1 && i < i0 + 8; i++) for (const nt of S.tl[i].notes) { const k = rows.indexOf(nt[4]); if (k < 0) continue; n++; const s = (i - i0) * 4 + (nt[5] || 0) * 4, w = Math.max(cw - 2, nt[2] * 4 * cw);
        cx.fillStyle = COL[nt[4]] || '#fff'; cx.globalAlpha = 0.45 + 0.55 * nt[3]; cx.fillRect(x0 + s * cw + 1, 14 * sc + k * rh + 3, w, rh - 6); cx.globalAlpha = 1; }
      return `${n} notes in the last two bars`;
    },
  });

  // ── Talking drum ──
  Lab.add({
    id: 'talkdrum', label: 'Talking drum',
    about: 'Yoruba is a tonal language: a word\'s meaning depends on whether its syllables are low, mid or high, so a drum that can change pitch can "speak" it. Left: the talking drum\'s strokes over the last eight seconds, each at its pitch, with its glide drawn as it bends. Right: how many strokes fell on the low, mid and high tones, and how many glided up, down, or up and down.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, pts = [], tones = [0, 0, 0], glides = { up: 0, down: 0, both: 0, none: 0 };
      for (let i = 0; i < S.tl.length && S.tl[i].t <= now; i++) { const e = S.tl[i]; for (const n of e.notes) { if (n[4] !== 'talking drum') continue; const t = e.t + (n[5] || 0) * e.d, rel = ((n[1] - (e.view.keyPc + 48)) % 12 + 12) % 12, tn = rel >= 7 ? 2 : rel >= 3 ? 1 : 0; tones[tn]++;
        const g = n[7] && n[7].startsWith('gl') ? n[7].slice(2).split(':').map(Number) : null; glides[!g ? 'none' : g.length > 1 && g[1] ? 'both' : g[0] > 0 ? 'up' : 'down']++; if (t > now - 8) pts.push([t, n[1], g]); } }
      if (!pts.length && !tones.some(Boolean)) return 'The talking drum has not spoken yet.';
      const x1 = W * 0.62, y0 = H - 24 * sc, hh = H - 50 * sc, lo = Math.min(...pts.map(p => p[1]), 60) - 2, hi = Math.max(...pts.map(p => p[1]), 48) + 6;
      cx.fillStyle = FAINT; cx.fillRect(20 * sc, 14 * sc, x1 - 40 * sc, hh + 10 * sc);
      for (const [t, m, g] of pts) { const x = 20 * sc + (1 - (now - t) / 8) * (x1 - 40 * sc), y = y => y0 - (y - lo) / (hi - lo) * hh; cx.strokeStyle = '#ff9e5e'; cx.lineWidth = 3 * sc; cx.beginPath(); cx.moveTo(x, y(m));
        if (g && g.length > 1 && g[1]) { cx.lineTo(x + 14 * sc, y(m + g[0])); cx.lineTo(x + 28 * sc, y(m + g[0] + g[1])); } else cx.lineTo(x + 24 * sc, y(m + (g ? g[0] : 0))); cx.stroke(); cx.fillStyle = '#ff9e5e'; cx.beginPath(); cx.arc(x, y(m), 3.5 * sc, 0, Math.PI * 2); cx.fill(); }
      const bars = [['low', tones[0]], ['mid', tones[1]], ['high', tones[2]], ['glide up', glides.up], ['glide down', glides.down], ['up and down', glides.both]], mx = Math.max(1, ...bars.map(b => b[1]));
      cx.textBaseline = 'middle'; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`;
      bars.forEach(([lab, n], k) => { const y = 24 * sc + k * 30 * sc; cx.fillStyle = DIM; cx.textAlign = 'left'; cx.fillText(lab, x1, y); cx.fillStyle = k < 3 ? '#ff9e5e' : '#ffd27f'; cx.fillRect(x1 + 90 * sc, y - 6 * sc, (W - x1 - 140 * sc) * n / mx, 12 * sc); cx.fillStyle = INK; cx.textAlign = 'right'; cx.fillText(n, W - 14 * sc, y); });
      const tot = tones.reduce((a, b) => a + b, 0); return `${tot} strokes so far: ${Math.round(100 * (glides.up + glides.down + glides.both) / Math.max(1, tot))}% of them glide`;
    },
  });

  // ── Medley ──
  Lab.add({
    id: 'medley', label: 'Medley',
    about: 'A jùjú performance runs its songs together without stopping, each in a new key, joined by the talking drum. The strip shows every section of the medley in order, coloured by kind, with the song and key under it; the bar marks where the band is now. The last row lists the keys, and the interval each change moves by.',
    draw(cx, W, H, S) {
      const sc = W / 1000, e = S.tl[S.entryAt(Lab.frozen ?? S.now)], v = e && e.view; if (!v) return 'Press Play.';
      const n = v.segs.length, w = (W - 40 * sc) / n, NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], SEC = { intro: 'Guitars enter', song: 'Song (call)', chorus: 'Answer in thirds', talk: 'Talking drum', steel: 'Pedal steel', dub: 'Dub', bridge: 'Talking-drum bridge' };
      cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = `${Math.round(9.5 * sc)}px "IBM Plex Sans", sans-serif`;
      v.segs.forEach((k, i) => { cx.fillStyle = Lab.config.colorOf(SEC[k]) || '#888'; cx.globalAlpha = i === v.si ? 1 : 0.4; cx.fillRect(20 * sc + i * w + 1, 30 * sc, w - 2, 50 * sc); cx.globalAlpha = 1; });
      cx.fillStyle = '#fff'; cx.fillRect(20 * sc + v.si * w, 24 * sc, w, 3 * sc);
      cx.fillStyle = INK; cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'left';
      v.medley.forEach((m, i) => { cx.fillStyle = i === v.song ? '#ffd27f' : DIM; cx.fillText(`${i + 1}. ${m.title} — ${m.key} major`, 20 * sc, 110 * sc + i * 24 * sc); });
      const keys = v.medley.map(m => NAMES.indexOf(m.key)), moves = keys.slice(1).map((k, i) => { const d = ((k - keys[i]) % 12 + 12) % 12; return ({ 5: 'up a fourth', 7: 'up a fifth', 2: 'up a whole step', 10: 'down a whole step' })[d] || `${d} semitones`; });
      cx.fillStyle = DIM; cx.fillText(`Key changes: ${moves.join(', then ')}`, 20 * sc, 110 * sc + v.medley.length * 24 * sc + 8 * sc);
      return `Song ${v.song + 1} of ${v.medley.length}: ${v.sectionName}`;
    },
  });
})();
