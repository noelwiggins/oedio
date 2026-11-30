/* Analysis views for AlgoEno: the loops of different lengths as rings with the moments they coincide and how long
   the whole pattern takes to come round again, a log of where the music changed and which rule changed it, and the
   albums as a lineage of methods. */
(function () {
  'use strict';
  const Lab = window.ProcLab, { NAMES, PAL, INK, DIM, FAINT, mmss, noteName } = Lab.util;
  const last = S => { const i = S.entryAt(Lab.frozen ?? S.now); return i >= 0 ? S.tl[i] : null; };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const fires = (L, k) => k >= L.ph && (k - L.ph) % L.p === 0;
  Lab.config = {
    quarter: 4,
    form: [
      { label: 'Album', get: v => v.title || '' },
      { label: 'Key / mode', get: v => v.key || '' },
      { label: 'Scene', get: v => v.scene || '' },
    ],
    why(f, S) {
      const v = f.e.view; let s = `${v.title} (${v.year}), in ${v.key}.`;
      if (v.loops) { const L = v.loops.find(L => fires(L, v.k) && (L.role === f.part || L.m % 12 === f.m % 12)); if (L) s += ` It comes from a loop ${L.p} steps long (${(L.p * f.e.d).toFixed(1)} s at this pace), first sounding at step ${L.ph}; it will return every ${(L.p * f.e.d).toFixed(1)} s, meeting the other loops in ever-new combinations.`; }
      return s;
    },
  };

  // ── Loops ──
  const co = { n: 0, events: [], album: null };
  Lab.add({
    id: 'loops', label: 'Loops', when: s => ['airports', 'thursday', 'reflection', 'discreet'].includes(s.album),
    reset() { co.n = 0; co.events = []; },
    about: 'The loops of different lengths that make the piece, as Eno built Music for Airports from tape loops of unrelated lengths. Each ring is one loop; its circumference stands for its length and its dot is where it is now, lit as it sounds. Their lengths share no common measure, so the notes meet in ever-new combinations: the lanes at the bottom mark when each loop sounded over the last minutes, with a line where two or more sounded together. The pattern as a whole only repeats after the least common multiple of all the lengths, shown at the top right.',
    draw(cx, W, H, S) {
      const e = last(S), v = e && e.view, sc = W / 1000;
      if (!v || !v.loops) return 'Press Play with Music for Airports, Thursday Afternoon, Reflection or Discreet Music chosen.';
      if (co.album !== v.album) { co.album = v.album; co.events = []; co.n = 0; }
      const tl = S.tl, upto = S.entryAt(S.now);
      for (; co.n <= upto && co.n < tl.length; co.n++) { const w = tl[co.n].view; if (!w || !w.loops || w.album !== co.album) continue; const hit = w.loops.map((L, i) => fires(L, w.k) ? i : -1).filter(i => i >= 0); if (hit.length) co.events.push([tl[co.n].t, hit]); }
      const loops = v.loops, k = v.k + (e.d ? Math.min(1, (S.now - e.t) / e.d) : 0), maxP = Math.max(...loops.map(L => L.p));
      const cxm = W * 0.25, cym = H * 0.4, R = Math.min(H * 0.36, W * 0.22);
      loops.forEach((L, i) => {
        const r = R * (0.25 + 0.75 * (i + 1) / loops.length), a = ((k - L.ph) % L.p + L.p) % L.p / L.p * Math.PI * 2 - Math.PI / 2, lit = k >= L.ph && ((k - L.ph) % L.p + L.p) % L.p < 3;
        cx.strokeStyle = PAL[i % PAL.length]; cx.globalAlpha = 0.35; cx.lineWidth = 1.5 * sc; cx.beginPath(); cx.arc(cxm, cym, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * L.p / maxP); cx.stroke(); cx.globalAlpha = 1;
        cx.fillStyle = PAL[i % PAL.length]; cx.beginPath(); cx.arc(cxm + Math.cos(a) * r, cym + Math.sin(a) * r, (lit ? 7 : 3.5) * sc, 0, Math.PI * 2); cx.fill();
      });
      // lengths and the full cycle
      let lcm = 1; for (const L of loops) lcm = lcm / gcd(lcm, L.p) * L.p;
      const secs = lcm * e.d, x0 = W * 0.52; cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.font = `600 ${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = INK;
      cx.fillText(`${loops.length} loops, ${Math.min(...loops.map(L => L.p * e.d)).toFixed(1)}–${Math.max(...loops.map(L => L.p * e.d)).toFixed(1)} s long`, x0, 22 * sc);
      cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM;
      cx.fillText(`The whole pattern repeats after ${fmtLong(secs)}.`, x0, 42 * sc);
      const both = co.events.filter(x => x[1].length > 1).length;
      cx.fillText(`${co.events.length} loop entries heard so far, ${both} of them with two or more loops together.`, x0, 60 * sc);
      loops.forEach((L, i) => { const yy = 84 * sc + i * 15 * sc; if (yy > H * 0.55) return; cx.fillStyle = PAL[i % PAL.length]; cx.fillRect(x0, yy - 4 * sc, 9 * sc, 9 * sc); cx.fillStyle = DIM; cx.fillText(`${(L.p * e.d).toFixed(1)} s · ${L.role || ''}${L.m ? ' · ' + noteName(Math.round(L.m)) : ''}`, x0 + 14 * sc, yy); });
      // lanes
      const span = 180, t1 = S.now, t0 = t1 - span, ly = H * 0.62, lh = (H * 0.33) / loops.length, lx = 30 * sc, lw = W - 50 * sc, X = t => lx + (t - t0) / span * lw;
      for (let i = 0; i < loops.length; i++) { cx.fillStyle = FAINT; cx.fillRect(lx, ly + (i + 1) * lh - 1, lw, 1); }
      for (const [t, hit] of co.events) { if (t < t0) continue; if (hit.length > 1) { cx.fillStyle = 'rgba(127,209,194,.45)'; cx.fillRect(X(t), ly, 1.5 * sc, lh * loops.length); }
        for (const i of hit) { cx.fillStyle = PAL[i % PAL.length]; cx.fillRect(X(t) - 1.5 * sc, ly + i * lh + 2, 3 * sc, lh - 4); } }
      cx.fillStyle = DIM; cx.fillText('the last three minutes, one lane per loop; teal lines: loops sounding together', lx, H - 8 * sc);
      return `${loops.length} loops · whole pattern repeats after ${fmtLong(secs)} · ${both} coincidences so far`;
    },
  });
  function fmtLong(s) {
    if (s < 3600) return mmss(s); if (s < 86400 * 3) return (s / 3600).toFixed(1) + ' hours'; if (s < 86400 * 365 * 3) return Math.round(s / 86400) + ' days';
    const y = s / (86400 * 365.25); return y < 1e6 ? Math.round(y).toLocaleString() + ' years' : y.toExponential(1).replace('e+', ' × 10^') + ' years';
  }

  // ── Changes: where the system changed itself ──
  const ch = { n: 0, list: [], prev: null };
  Lab.add({
    id: 'changes', label: 'Changes',
    reset() { ch.n = 0; ch.list = []; ch.prev = null; },
    about: 'Generative music changes itself by rule; this is the log of where it did, and which rule did it: a loop\'s note moving by a step (Reflection), a new key or mode, a new scene (Music for Films), loops added or dropped, and your own changes to the controls, each with the time it happened. Eno described the composer of such music as a gardener rather than an architect: the rules are planted, and the changes grow.',
    draw(cx, W, H, S) {
      const tl = S.tl, upto = S.entryAt(S.now), sc = W / 1000, add = (t, kind, text) => ch.list.push([t, kind, text]);
      for (; ch.n <= upto && ch.n < tl.length; ch.n++) {
        const v = tl[ch.n].view, t = tl[ch.n].t, p = ch.prev; if (!v) continue;
        if (!p || p.album !== v.album) add(t, 'album', `${v.title} (${v.year}) begins, in ${v.key}`);
        else {
          if (p.key !== v.key) add(t, 'key', `The key moves to ${v.key}`);
          if (p.scene !== v.scene && v.scene) add(t, 'scene', `A new scene: ${v.scene}`);
          if (p.loops && v.loops) { if (p.loops.length !== v.loops.length) add(t, 'loops', `${v.loops.length} loops now (was ${p.loops.length})`);
            else v.loops.forEach((L, i) => { const q = p.loops[i]; if (q && q.m !== undefined && L.m !== q.m) add(t, 'mutate', `Loop ${i + 1} (${(L.p * tl[ch.n].d).toFixed(1)} s) mutates: ${noteName(Math.round(q.m))} → ${noteName(Math.round(L.m))}`); if (q && L.p !== q.p) add(t, 'mutate', `Loop ${i + 1} changes length: ${q.p} → ${L.p} steps`); }); }
        }
        ch.prev = { album: v.album, key: v.key, scene: v.scene, loops: v.loops ? v.loops.map(L => ({ m: L.m, p: L.p })) : null };
      }
      const user = S.P.log.filter(([st]) => tl[st] && tl[st].t <= S.now).map(([st, key, val]) => [tl[st].t, 'you', ctlText(S, key, val)]);
      const all = ch.list.concat(user).sort((a, b) => a[0] - b[0]), show = all.slice(-Math.floor((H - 30 * sc) / (22 * sc)));
      const COL = { album: '#e8a23a', key: '#7fb7d9', scene: '#c8b6ff', loops: '#6fc2a6', mutate: '#f2d16b', you: '#7fd1c2' };
      cx.textBaseline = 'middle'; cx.textAlign = 'left';
      show.forEach(([t, kind, text], i) => { const y = 20 * sc + i * 22 * sc; cx.fillStyle = DIM; cx.font = `${Math.round(11.5 * sc)}px "IBM Plex Mono", monospace`; cx.fillText(mmss(t - (S.start0 || 0)), 24 * sc, y); cx.fillStyle = COL[kind]; cx.beginPath(); cx.arc(84 * sc, y, 4 * sc, 0, Math.PI * 2); cx.fill(); cx.fillStyle = INK; cx.font = `${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(text, 98 * sc, y); });
      if (!all.length) { cx.fillStyle = DIM; cx.fillText('Press Play: changes are listed as they happen.', 24 * sc, 24 * sc); }
      const counts = {}; for (const [, k] of all) counts[k] = (counts[k] || 0) + 1;
      return all.length ? Object.entries(counts).map(([k, n]) => `${n} ${{ album: 'album start', key: 'key change', scene: 'scene', loops: 'loop count change', mutate: 'mutation', you: 'change by you' }[k]}${n > 1 ? 's' : ''}`).join(' · ') : '';
    },
  });
  function ctlText(S, key, val) { const c = (S.cfg.controls || []).find(x => x.key === key); if (!c) return `You changed ${key}`; let v = val; if (c.options) { const o = c.options.find(o => o[0] === val); if (o) v = o[1]; } else if (c.fmt) v = c.fmt(val); else if (typeof val === 'boolean') v = val ? 'on' : 'off'; else if (Array.isArray(val)) v = val.length + ' instruments'; return `You set ${c.label} to ${v}`; }

  // ── Albums: the lineage of methods ──
  const ALB = [
    ['discreet', 1975, 'Discreet Music', 'Obscure Records', 'Tape delay', 'Two melodic phrases from a synthesizer fed into two tape recorders set up as a long echo; the system then plays itself.'],
    ['evening', 1975, 'Evening Star', 'with Robert Fripp', 'Tape delay', 'Frippertronics: guitar notes looped between two tape recorders a few seconds apart, layered as they return.'],
    ['airports', 1978, 'Music for Airports', 'Ambient 1', 'Loops of unrelated lengths', 'Sung notes and piano phrases on tape loops of different lengths, meeting in ever-new combinations.'],
    ['films', 1978, 'Music for Films', 'vignettes', 'Scenes', 'Short pieces for imaginary films, each its own instruments, mode and mood.'],
    ['plateaux', 1980, 'The Plateaux of Mirror', 'Ambient 2, with Harold Budd', 'Treated piano', 'Budd\'s soft-pedal piano and fragments, ringing into Eno\'s long echo and reverb.'],
    ['onland', 1982, 'On Land', 'Ambient 4', 'Landscape', 'Places remembered: drones, field sounds and treated instruments as a landscape.'],
    ['apollo', 1983, 'Apollo', 'with Daniel Lanois and Roger Eno', 'Atmospheres', 'Swelling synthesizer chords and pedal-steel guitar, written for a film of the Apollo missions.'],
    ['thursday', 1985, 'Thursday Afternoon', 'one 61-minute piece', 'Loops of unrelated lengths', 'Keyboard and bell notes on long loops over a slowly changing pad, made for the length of a compact disc.'],
    ['neroli', 1993, 'Neroli', '“thinking music”', 'Single line', 'One line wandering the Phrygian mode with long silences, for an hour.'],
    ['lux', 2012, 'Lux', 'for a gallery in Venaria Reale', 'Slow harmony', 'Piano and held strings in twelve sections, the harmony moving every forty seconds or so.'],
    ['reflection', 2017, 'Reflection', 'also an app that never plays it the same way twice', 'Generative software', 'Bell and keyboard loops whose notes mutate by rule, the mode drifting slowly downward.'],
  ];
  Lab.add({
    id: 'albums', label: 'Albums',
    about: 'The albums this player can run, on a time line from 1975 to 2017, grouped by the method each explores (tape delay, loops of unrelated lengths, scenes, treated instruments, landscape, generative software), with a line on how the album was made. The album playing now is lit, with the instruments this player is using for it. The methods are Eno\'s; the notes here are written by rule from the seed, nothing is taken from the records.',
    draw(cx, W, H, S) {
      const sc = W / 1000, cur = S.settings.album, x0 = 40 * sc, w = W - 80 * sc, X = y => x0 + (y - 1973) / (2019 - 1973) * w;
      const methods = [...new Set(ALB.map(a => a[4]))], my = (H * 0.62) / methods.length, Y = m => 30 * sc + methods.indexOf(m) * my;
      cx.textBaseline = 'middle'; cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`;
      for (const y of [1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015]) { cx.fillStyle = FAINT; cx.fillRect(X(y), 20 * sc, 1, H * 0.64); cx.fillStyle = DIM; cx.textAlign = 'center'; cx.fillText(y, X(y), H * 0.68); }
      methods.forEach(m => { cx.fillStyle = DIM; cx.textAlign = 'left'; cx.fillText(m, x0 - 30 * sc + 6 * sc, Y(m) - 12 * sc); });
      for (const [id, yr, title, note, m] of ALB) { const on = id === cur, xx = X(yr) + (id === 'evening' ? 0 : 0), yy = Y(m); cx.fillStyle = on ? '#7fd1c2' : PAL[methods.indexOf(m) % PAL.length]; cx.beginPath(); cx.arc(xx, yy, (on ? 8 : 5) * sc, 0, Math.PI * 2); cx.fill(); cx.fillStyle = on ? '#fff' : INK; cx.textAlign = 'left'; cx.font = `${on ? '600 ' : ''}${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(title, xx + 10 * sc, yy + (id === 'evening' ? 13 * sc : 0)); }
      const A = ALB.find(a => a[0] === cur) || ALB[2], insts = [...new Set(S.flat.filter(f => f.e.view && f.e.view.album === cur).map(f => (S.I[f.inst] || {}).label))];
      cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = `600 ${Math.round(14 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${A[2]} (${A[1]}), ${A[3]}`, x0, H * 0.78);
      cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM; cx.fillText(A[5], x0, H * 0.78 + 20 * sc);
      cx.fillText(insts.length ? 'Played here on: ' + insts.join(', ') : 'Press Play to hear it.', x0, H * 0.78 + 40 * sc);
      return `${A[2]} · method: ${A[4].toLowerCase()}`;
    },
  });
})();
