/* Analysis views shared by the ten classical tabs (with the jazz tab's Harmony and Key cycle): the voices (how the outer
   voices move against each other, and any parallel fifths or octaves); the cadences that end each phrase; the texture
   (who is playing, how busy each part is); and the line (the top voice's range and leaps against its steps). */
(function () {
  'use strict';
  const Lab = window.ProcLab, { INK, DIM, FAINT } = Lab.util;
  const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const COLS = ['#d6a740', '#6f9fd8', '#7fc28d', '#d87a6f', '#b48fd8', '#e0c070', '#7fd0d0'];
  Object.assign(Lab.config, {
    swing: false, soloSections: [],
    keyHint: v => v.keyPc !== undefined ? { pc: v.keyPc, minor: !!v.minor } : null,
    title: P => { const e = P.timeline.find(x => x.view && x.view.title); return e ? e.view.title : 'Classical'; },
    form: [{ label: 'Piece', get: v => v.title || '' }, { label: 'Section', get: v => v.sectionName || '' }, { label: 'Key', get: v => v.key || '' }],
    colorOf: lab => COLS[Math.abs([...String(lab)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % COLS.length],
  });
  const at = (S, now) => { const out = []; for (let i = 0; i < S.tl.length && S.tl[i].t <= now; i++) out.push(S.tl[i]); return out; };

  // ── Voices ──
  Lab.add({
    id: 'voices', label: 'Voices',
    about: 'How the highest and lowest sounding parts move against each other from chord to chord. Contrary motion (one up, one down) is the backbone of good counterpoint; parallel fifths and octaves (both voices moving the same way to a fifth or octave apart) are what the old rules forbid, because the two voices fuse and stop sounding independent. Bach almost never writes them; Debussy writes nothing but, on purpose, sliding whole chords in parallel.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, tl = at(S, now); let prev = null; const c = { contrary: 0, oblique: 0, similar: 0, parallel: 0 }; let p5 = 0, p8 = 0; const trail = [];
      for (const e of tl) { const ns = e.notes.filter(n => !window.Proc.INSTRUMENTS[n[0]].drum); if (ns.length < 2) continue; const hi = Math.max(...ns.map(n => n[1])), lo = Math.min(...ns.map(n => n[1]));
        if (prev) { const dh = Math.sign(hi - prev[0]), dl = Math.sign(lo - prev[1]); const iv = (hi - lo) % 12, piv = (prev[0] - prev[1]) % 12;
          if (dh && dl && dh !== dl) c.contrary++; else if (!dh || !dl) c.oblique++; else if (hi - prev[0] === lo - prev[1]) { c.parallel++; if (iv === 7 && piv === 7) p5++; if (iv === 0 && piv === 0) p8++; } else c.similar++; }
        prev = [hi, lo]; trail.push([e.t, hi, lo]); }
      const tot = Object.values(c).reduce((a, b) => a + b, 0); if (!tot) return 'Press Play.';
      const last = trail.slice(-60), t0 = last[0][0], t1 = last[last.length - 1][0] || t0 + 1, x = t => 30 * sc + (W * 0.6 - 40 * sc) * (t - t0) / Math.max(1e-3, t1 - t0), y = m => H - 30 * sc - (m - 24) / 80 * (H - 60 * sc);
      for (const [k, col] of [[1, '#d6a740'], [2, '#6f9fd8']]) { cx.strokeStyle = col; cx.lineWidth = 2 * sc; cx.beginPath(); last.forEach((p, i) => i ? cx.lineTo(x(p[0]), y(p[k])) : cx.moveTo(x(p[0]), y(p[k]))); cx.stroke(); }
      const bx = W * 0.65; let yy = 40 * sc; cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`;
      for (const [k, lab, col] of [['contrary', 'Contrary', '#7fc28d'], ['oblique', 'Oblique (one holds)', '#6f9fd8'], ['similar', 'Similar', '#d6a740'], ['parallel', 'Parallel', '#d87a6f']]) {
        const w = (W - bx - 30 * sc) * c[k] / tot; cx.fillStyle = FAINT; cx.fillRect(bx, yy + 8 * sc, W - bx - 30 * sc, 12 * sc); cx.fillStyle = col; cx.fillRect(bx, yy + 8 * sc, w, 12 * sc);
        cx.fillStyle = INK; cx.fillText(`${lab}: ${Math.round(100 * c[k] / tot)}%`, bx, yy); yy += 44 * sc; }
      cx.fillStyle = DIM; cx.fillText(`Parallel fifths ${p5}, octaves ${p8}`, bx, yy + 4 * sc);
      return `${tot} moves between the top and bottom voices`;
    },
  });

  // ── Cadences ──
  Lab.add({
    id: 'cadences', label: 'Cadences',
    about: 'How each phrase ends: the last two chords before a section changes. Authentic (V to I) closes like a full stop; half (ending on V) like a comma; deceptive (V to vi) swerves; plagal (IV to I) is the "amen". Later composers blur or avoid them: Debussy and Satie end on unresolved colours, Stravinsky on a stamp.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, tl = at(S, now), rows = []; let last = null, prev = null, cur = null;
      for (const e of tl) { const v = e.view; if (!v || v.chord === undefined) continue; if (last && v.si !== last.si) rows.push({ sec: last.sectionName, a: prev, b: cur, key: last.key }); if (!cur || cur.chord !== v.chord) { prev = cur; cur = { chord: v.chord, deg: v.deg }; } last = v; }
      if (!rows.length) return 'No phrase has ended yet.';
      const kind = (a, b) => { const A = String(a && a.deg || ''), B = String(b && b.deg || ''); if (/^V/.test(A) && /^[Ii]$/.test(B)) return 'Authentic'; if (/^V/.test(B) && !/\//.test(B)) return 'Half'; if (/^V/.test(A) && /^(vi|VI)$/.test(B)) return 'Deceptive'; if (/^(IV|iv)/.test(A) && /^[Ii]$/.test(B)) return 'Plagal'; return 'Open'; };
      cx.textAlign = 'left'; cx.textBaseline = 'middle'; const show = rows.slice(-10), rh = Math.min(38 * sc, (H - 30 * sc) / show.length);
      show.forEach((r, i) => { const y = 24 * sc + i * rh, k = kind(r.a, r.b); cx.fillStyle = INK; cx.font = `600 ${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(r.sec, 24 * sc, y);
        cx.font = `${Math.round(12 * sc)}px "IBM Plex Mono", monospace`; cx.fillStyle = DIM; cx.fillText(`${r.a ? r.a.chord + ' (' + r.a.deg + ')' : '—'}  →  ${r.b ? r.b.chord + ' (' + r.b.deg + ')' : '—'}`, W * 0.3, y);
        cx.fillStyle = { Authentic: '#7fc28d', Half: '#d6a740', Deceptive: '#b48fd8', Plagal: '#6f9fd8', Open: '#d87a6f' }[k]; cx.font = `600 ${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(k, W * 0.78, y); });
      return `${rows.length} phrase ending${rows.length > 1 ? 's' : ''}`;
    },
  });

  // ── Texture ──
  Lab.add({
    id: 'texture', label: 'Texture',
    about: 'Who is playing and how busy each part is, over the last half minute: one band per part, its height the notes per second. A fugue thickens as voices enter; a chorale moves all parts together; a nocturne keeps a busy left hand under a slow singing line.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, span = 30, tl = at(S, now).filter(e => e.t > now - span), parts = {};
      for (const e of tl) for (const n of e.notes) { (parts[n[4]] = parts[n[4]] || []).push(e.t); }
      const names = Object.keys(parts); if (!names.length) return 'Press Play.';
      const rh = (H - 30 * sc) / names.length, bins = 30;
      names.forEach((p, i) => { const y = 14 * sc + i * rh, h = new Array(bins).fill(0); for (const t of parts[p]) h[Math.min(bins - 1, Math.floor((t - (now - span)) / span * bins))]++; const mx = Math.max(4, ...h);
        cx.fillStyle = COLS[i % COLS.length]; for (let b = 0; b < bins; b++) { const hh = (rh - 8 * sc) * h[b] / mx; cx.fillRect(150 * sc + b * (W - 170 * sc) / bins, y + rh - 4 * sc - hh, (W - 170 * sc) / bins - 2, hh); }
        cx.fillStyle = INK; cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.font = `${Math.round(11.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(p, 140 * sc, y + rh / 2); });
      return `${names.length} parts in the last ${span} s`;
    },
  });

  // ── The line ──
  Lab.add({
    id: 'line', label: 'The line',
    about: 'The top line\'s moves, counted by size: steps (one or two semitones) against leaps. Singable melody is mostly steps with the odd leap, and a leap is usually followed by a step back the other way (the "gap fill"); a dance or a fanfare leaps more. The percentage of leaps that are filled is shown.',
    draw(cx, W, H, S) {
      const sc = W / 1000, now = Lab.frozen ?? S.now, tl = at(S, now), hist = new Array(13).fill(0); let prev = null, prevD = 0, leaps = 0, filled = 0;
      for (const e of tl) { const ns = e.notes.filter(n => !window.Proc.INSTRUMENTS[n[0]].drum); if (!ns.length) continue; const top = Math.max(...ns.map(n => n[1]));
        if (prev !== null && top !== prev) { const d = top - prev, a = Math.min(12, Math.abs(d)); hist[a]++; if (Math.abs(prevD) >= 5) { leaps++; if (Math.sign(d) === -Math.sign(prevD) && Math.abs(d) <= 2) filled++; } prevD = d; } prev = top; }
      const tot = hist.reduce((a, b) => a + b, 0); if (!tot) return 'Press Play.';
      const mx = Math.max(...hist), bw = (W - 80 * sc) / 13, y0 = H - 40 * sc;
      hist.forEach((n, k) => { const h = (H - 90 * sc) * n / mx; cx.fillStyle = k <= 2 ? '#7fc28d' : k <= 4 ? '#d6a740' : '#d87a6f'; cx.fillRect(40 * sc + k * bw + 3, y0 - h, bw - 6, h); cx.fillStyle = DIM; cx.textAlign = 'center'; cx.textBaseline = 'top'; cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Mono", monospace`; cx.fillText(k, 40 * sc + (k + 0.5) * bw, y0 + 6 * sc); });
      const steps = hist[1] + hist[2];
      return `${Math.round(100 * steps / tot)}% steps · ${leaps} leaps, ${leaps ? Math.round(100 * filled / leaps) : 0}% filled by a step back`;
    },
  });
})();
