/* AlgoGlass structure view: the additive phrase (its length growing and shrinking, its rhythm growing by added eighth
   notes), the count, the instruments' cycles turning against the bar with when they next all line up, and the
   movement. Read from the score as it plays; changes nothing. */
(function () {
  'use strict';
  const G = window.Glass, $ = id => document.getElementById(id);
  const PAL = { bar: '#e9e4d8', piano: '#e8a23a', organ: '#b98be0', violin: '#e06f6f', voice: '#7fd1c2' };
  const PERIOD = ['the 1960s: one line in fifths, additive rhythm, no harmony', 'the 1970s: cycles over slow harmony', 'the operas: cycles over a repeating ground bass'];
  const gcd = (a, b) => b ? gcd(b, a % b) : a, lcmOf = xs => xs.reduce((a, b) => a / gcd(a, b) * b, 1);
  const mmss = s => { s = Math.max(0, Math.round(s)); return s >= 3600 ? (s / 3600).toFixed(1) + ' h' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const hist = [];
  function init() {
    const P = window.AlgoPlayer, cv = $('ag-struct'); if (!P || !cv) return;
    const cx = cv.getContext('2d'); let visible = true, skip = 0;
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(cv);
    // the phrase length is sampled all the time, seen or not, so its history is whole
    setInterval(() => { const tl = P.timeline, A = P.audio, now = A && A.ctx ? A.ctx.currentTime : 0, sco = P.score; let step = null; for (let i = tl.length - 1; i >= 0; i--) if (tl[i][0] <= now) { step = tl[i][1]; break; }
      if (step === null) return; if (hist.length && step < hist[hist.length - 1][0]) hist.length = 0; if (!hist.length || hist[hist.length - 1][0] !== step) { hist.push([step, sco.L]); if (hist.length > 6000) hist.splice(0, 1000); } }, 100);
    function frame() {
      requestAnimationFrame(frame);
      if (!visible || document.hidden || (skip++ & 1)) return;
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
      const W = cv.width, H = cv.height, sc = W / 1000, sco = P.score, A = P.audio, now = A && A.ctx ? A.ctx.currentTime : 0, tl = P.timeline;
      cx.fillStyle = '#0a0c0f'; cx.fillRect(0, 0, W, H);
      let step = 0; for (let i = tl.length - 1; i >= 0; i--) if (tl[i][0] <= now) { step = tl[i][1]; break; }
      if (!tl.length) { cx.fillStyle = 'rgba(255,255,255,.55)'; cx.font = `${Math.round(16 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H / 2); $('ag-struct-cap').textContent = ''; return; }
      const ctl = sco.ctl, additive = ctl.rhythm === 'additive' || ctl.period === 0;
      cx.textBaseline = 'middle'; cx.textAlign = 'left';
      // the additive phrase
      const x0 = 24 * sc, w0 = W * 0.36;
      cx.fillStyle = 'rgba(255,255,255,.86)'; cx.font = `600 ${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`Phrase: ${sco.L} notes${additive ? ', ' + sco.rhy.slice(0, sco.L).join(' + ') + ' eighths' : ''}`, x0, 22 * sc);
      const rhy = additive ? sco.rhy.slice(0, sco.L) : new Array(sco.L).fill(2), tot = rhy.reduce((a, b) => a + b, 0); let acc = 0;
      rhy.forEach((d, i) => { const xx = x0 + acc / Math.max(tot, 28) * w0, ww = d / Math.max(tot, 28) * w0; cx.fillStyle = i % 2 ? '#e8a23a' : '#f2d16b'; cx.fillRect(xx + 1, 38 * sc, ww - 2, 26 * sc); cx.fillStyle = '#0a0c0f'; cx.font = `600 ${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText(d, xx + ww / 2, 51 * sc); cx.textAlign = 'left'; acc += d; });
      // the phrase length over time
      const gy = 84 * sc, gh = H * 0.34, n = hist.length, s0 = n ? hist[0][0] : 0, span = Math.max(64, step - s0);
      cx.fillStyle = 'rgba(255,255,255,.06)'; cx.fillRect(x0, gy, w0, gh);
      cx.strokeStyle = '#e8a23a'; cx.lineWidth = 2 * sc; cx.beginPath(); hist.forEach(([s, L], i) => { const xx = x0 + (s - s0) / span * w0, yy = gy + gh - (L - 2) / 6 * gh; if (!i) cx.moveTo(xx, yy); else cx.lineTo(xx, yy); }); cx.stroke();
      cx.fillStyle = 'rgba(255,255,255,.55)'; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText('notes in the phrase over the performance (3 to 7)', x0, gy + gh + 14 * sc);
      // the count
      const cur = (() => { for (let i = tl.length - 1; i >= 0; i--) if (tl[i][0] <= now) return tl[i][2]; return null; })();
      cx.fillStyle = 'rgba(255,255,255,.86)'; cx.font = `600 ${Math.round(46 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(cur && cur.count !== undefined ? String(cur.count) : '–', x0, H * 0.8);
      cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = 'rgba(255,255,255,.55)'; cx.fillText('the count: how many times the phrase has repeated since it last changed', x0 + 70 * sc, H * 0.8);
      // the cycles against the bar
      const cyc = [['bar', 8], ['piano', G.CYCLE.piano], ['organ', G.CYCLE.organ], ['violin', G.CYCLE.violin], ['voice', sco.voiceCycle]];
      const cxm = W * 0.56, cym = H * 0.46, R = Math.min(H * 0.38, W * 0.13);
      cyc.forEach(([name, c], i) => {
        const rr = R * (0.36 + 0.16 * i), p = (step % c) / c, a = p * Math.PI * 2 - Math.PI / 2;
        cx.strokeStyle = 'rgba(255,255,255,.12)'; cx.lineWidth = 1; cx.beginPath(); cx.arc(cxm, cym, rr, 0, Math.PI * 2); cx.stroke();
        for (let k = 0; k < c; k++) { const b = k / c * Math.PI * 2 - Math.PI / 2; cx.fillStyle = 'rgba(255,255,255,.25)'; cx.fillRect(cxm + Math.cos(b) * rr - 1, cym + Math.sin(b) * rr - 1, 2, 2); }
        cx.fillStyle = PAL[name]; cx.beginPath(); cx.arc(cxm + Math.cos(a) * rr, cym + Math.sin(a) * rr, (step % c === 0 ? 7 : 4) * sc, 0, Math.PI * 2); cx.fill();
      });
      const L = lcmOf(cyc.map(c => c[1])), eighth = 60 / ctl.tempo / 2, toNext = L - (step % L);
      const lx = W * 0.72; cx.textAlign = 'left';
      cyc.forEach(([name, c], i) => { const yy = 24 * sc + i * 17 * sc; cx.fillStyle = PAL[name]; cx.fillRect(lx, yy - 5 * sc, 10 * sc, 10 * sc); cx.fillStyle = 'rgba(255,255,255,.75)'; cx.fillText(`${name === 'bar' ? 'the bar' : name}: every ${c} eighths`, lx + 16 * sc, yy); });
      cx.fillStyle = 'rgba(255,255,255,.86)'; cx.fillText(`All line up every ${L.toLocaleString()} eighths (${mmss(L * eighth)});`, lx, 24 * sc + 5 * 17 * sc + 6 * sc);
      cx.fillText(`next in ${mmss(toNext * eighth)}.`, lx, 24 * sc + 6 * 17 * sc + 6 * sc);
      // the movement
      const my = H * 0.62; cx.fillStyle = 'rgba(255,255,255,.55)'; cx.fillText(`Style: ${PERIOD[ctl.period] || ''}`, lx, my - 18 * sc);
      G.MOVEMENTS.forEach((M, i) => { const on = i === sco.mov; cx.fillStyle = on ? '#7fd1c2' : 'rgba(255,255,255,.55)'; cx.font = `${on ? '600 ' : ''}${Math.round(11.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(M.name + (on ? `  (chord ${sco.inMov + 1} of 12)` : ''), lx, my + i * 17 * sc); });
      const cap = `Phrase of ${sco.L} notes${additive ? ' (' + sco.rhy.slice(0, sco.L).join('+') + ')' : ''} · ${G.MOVEMENTS[sco.mov].name} · cycles align every ${mmss(L * eighth)}`;
      if ($('ag-struct-cap').textContent !== cap) $('ag-struct-cap').textContent = cap;
    }
    requestAnimationFrame(frame);
    if (window.OedioExplain) window.OedioExplain.add(document.querySelector('#ag-struct-card h3'), 'The two structures Glass builds his music from. Additive: the phrase grows by one note at a time (3, 4, 5 … 7) and shrinks back, and in additive rhythm each note grows by an eighth note at a time (2+2+2, 2+2+3, 2+3+3 …), the process he learned from Indian music. Cyclic: each instrument repeats its own cycle of eighth notes (piano 5, organ 7, violin 11, the voice 3 to 8) against the bar of 8, so their alignments keep shifting; the rings show where each is in its cycle, and the text when they next all line up. The count is the repetitions since the phrase last changed. The movement is where the piece is in its five-movement architecture.', { label: 'Structure' });
  }
  window.addEventListener('load', init);
})();
