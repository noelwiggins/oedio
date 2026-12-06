/* Analysis views for AlgoKraft: the bar as a step sequencer would show it (sixteen steps, one row per drum voice and
   per instrument), and each synthesizer's signal chain with a live band display of what is sounding. */
(function () {
  'use strict';
  const Lab = window.ProcLab, { NAMES, PAL, INK, DIM, FAINT, mmss, noteName } = Lab.util;
  const TRACK = { autobahn: 'Autobahn', tee: 'Trans-Europe Express', neon: 'Neon Lights' };
  const DRUM = { 36: 'bass drum', 38: 'snare', 39: 'clap', 37: 'metal', 42: 'hi-hat', 46: 'open hi-hat', 45: 'tom' };
  const DEG = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'];
  const last = S => { const i = S.entryAt(Lab.frozen ?? S.now); return i >= 0 ? S.tl[i] : null; };
  Lab.config = {
    quarter: 4,
    form: [
      { label: 'Track', get: v => TRACK[v.piece] || '' },
      { label: 'Section', get: v => v.section || '' },
      { label: 'Key', get: v => v.key || '' },
    ],
    drumName: m => DRUM[m] || 'drum ' + m,
    why(f) {
      const v = f.e.view, I = window.Proc.INSTRUMENTS[f.inst] || {};
      let s = `Step ${(v.pos || 0) + 1} of 16 in bar ${(v.bar || 0) + 1}, section “${v.section}” of ${TRACK[v.piece]}, in ${v.key}.`;
      if (v.chord && !I.drum && I.type !== 'fx') { const root = v.root !== undefined ? v.root : v.chord[0]; const rel = ((f.m - root) % 12 + 12) % 12; s += ` The chord is ${v.chord.map(pc => NAMES[pc]).join('–')}; this note is its ${['root', '♭2', '2nd', 'minor 3rd', 'major 3rd', '4th', '♭5', '5th', '♯5', '6th', '♭7', '7th'][rel]}.`; }
      return s;
    },
  };

  // ── Steps: the bar on a sixteen-step grid ──
  Lab.add({
    id: 'steps', label: 'Steps',
    about: 'The bar being played as a sixteen-step sequencer shows it, which is how this music was built: one row per drum voice and per instrument, one column per sixteenth note, each cell lit when that voice plays on that step (brighter is louder; the pitched rows name the note). The column under the white mark is now; the faint pattern behind is the bar before, so you can see what repeats and what changes.',
    draw(cx, W, H, S) {
      const e = last(S), v = e && e.view, sc = W / 1000;
      if (!v || v.pos === undefined) return 'Press Play to see the steps.';
      const i1 = S.entryAt(Lab.frozen ?? S.now), cur = {}, prev = {}, rows = [];
      const add = (map, key, pos, f) => { (map[key] = map[key] || {})[pos] = (map[key][pos] || []).concat(f); };
      for (let i = Math.max(0, i1 - 40); i <= i1; i++) { const E = S.tl[i]; if (!E || !E.view) continue; const bar = E.view.bar, pos = E.view.pos, tgt = bar === v.bar ? cur : bar === v.bar - 1 ? prev : null; if (!tgt) continue;
        for (const n of E.notes) { const I = S.I[n[0]] || {}; const key = n[0] === 'edrums' ? 'd' + n[1] : n[0]; add(tgt, key, pos, { m: n[1], vel: n[3], inst: n[0], len: n[2] }); if (!rows.includes(key)) rows.push(key); } }
      for (const k of Object.keys(prev)) if (!rows.includes(k)) rows.push(k);
      rows.sort((a, b) => (a[0] === 'd') - (b[0] === 'd') || a.localeCompare(b));
      const x0 = 140 * sc, w = W - 20 * sc - x0, cw = w / 16, rh = Math.min(44 * sc, (H - 50 * sc) / Math.max(1, rows.length));
      cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textBaseline = 'middle';
      for (let p = 0; p < 16; p++) { cx.fillStyle = p % 4 === 0 ? INK : DIM; cx.textAlign = 'center'; cx.fillText(p + 1, x0 + (p + 0.5) * cw, 14 * sc); }
      rows.forEach((key, r) => {
        const y = 26 * sc + r * rh, drum = key[0] === 'd' && DRUM[+key.slice(1)] !== undefined, lab = drum ? DRUM[+key.slice(1)] : (S.I[key] || {}).label || key;
        cx.fillStyle = DIM; cx.textAlign = 'right'; cx.fillText(lab, x0 - 8 * sc, y + rh / 2);
        const col = drum ? '#e9e4d8' : S.color(key);
        for (let p = 0; p < 16; p++) {
          const xx = x0 + p * cw, c = cur[key] && cur[key][p], pv = prev[key] && prev[key][p];
          cx.fillStyle = p % 4 === 0 ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.03)'; cx.fillRect(xx + 1, y + 1, cw - 2, rh - 3);
          if (pv && !c && p > v.pos) { cx.strokeStyle = col; cx.globalAlpha = 0.35; cx.strokeRect(xx + 3, y + 3, cw - 6, rh - 7); cx.globalAlpha = 1; }
          if (c) { const vel = Math.max(...c.map(x => x.vel)); cx.fillStyle = col; cx.globalAlpha = 0.35 + 0.65 * vel; cx.fillRect(xx + 2, y + 2, cw - 4, rh - 5); cx.globalAlpha = 1;
            if (!drum && rh > 16 * sc) { cx.fillStyle = '#0a0c0f'; cx.textAlign = 'center'; cx.font = `600 ${Math.round(Math.min(10.5, cw / 4.2) * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(NAMES[c[0].m % 12] + (c.length > 1 ? '+' : ''), xx + cw / 2, y + rh / 2); cx.font = `${Math.round(10.5 * sc)}px "IBM Plex Sans", sans-serif`; } }
        }
      });
      cx.fillStyle = '#fff'; cx.fillRect(x0 + (v.pos + 0.5) * cw - 1, 22 * sc, 2 * sc, rows.length * rh + 6 * sc);
      return `${TRACK[v.piece]} · ${v.section} · bar ${v.bar + 1}, step ${v.pos + 1} · ${rows.length} voices`;
    },
  });

  // ── Synths: the signal chains, and the bands of what sounds ──
  // the electronic instruments are recordings of the hardware (samples/analog): what each one is, and its envelope
  const VOICES = {
    moog: { name: 'Moog Minitaur and Korg Mono-Poly', osc: [], filt: 'recorded bass notes from two analog monosynths (the Minitaur every five semitones, the Mono-Poly every three), looped while a note is held; each note is pitched from the nearest recording', env: [0.006, 0, 1, 0.07] },
    lead: { name: 'Jen SX-2000 and Arturia MicroBrute', osc: [], filt: 'recorded lead notes every three semitones: the soft take a Jen SX-2000 (to C5, then the MicroBrute), the bright take the MicroBrute throughout; loudness opens a low-pass as on the original', env: [0.012, 0, 1, 0.16] },
    strings: { name: 'Elektronika EM-25 string machine', osc: [], filt: 'the 8-foot strings stop recorded every three semitones (Modular Samples, public domain), the 4-foot stop for the top two notes; long held notes, each held by looping its own recording', env: [0.3, 0, 1, 0.55] },
    seq: { name: 'Arturia MicroBrute', osc: [], filt: 'short notes cut from a recorded MicroBrute patch every three semitones, left to decay', env: [0.003, 0.12, 0.35, 0.05] },
    soft: { name: 'Korg Minilogue, soft chorus patch', osc: [], filt: 'a soft chorused voice recorded every three semitones (Modular Samples, public domain)', env: [0.3, 0, 1, 0.9] },
    pad: { name: 'a 1970s Italian string machine', osc: [], filt: 'cello and violin stops recorded note by note with the filters open (Anode Labs, Mecate, CC BY 4.0), faded in slowly', env: [1.6, 0, 1, 2.5] },
    drone: { name: 'a harmonium (and a transistor organ\'s 16-foot bass below C2)', osc: [], filt: 'a real harmonium recorded key by key, C2 to C4 (Donya Quick, Yale, CC0), faded in and held', env: [3, 0, 1, 4] },
  };
  function wave(cx, type, x, y, w, h) {
    cx.beginPath();
    for (let i = 0; i <= 40; i++) { const p = i / 40 * 2 % 1, t = i / 40; let v = type === 'sine' ? Math.sin(t * 4 * Math.PI) : type === 'square' ? (p < 0.5 ? 1 : -1) : type === 'triangle' ? 1 - 4 * Math.abs(p - 0.5) : 2 * p - 1; cx[i ? 'lineTo' : 'moveTo'](x + t * w, y - v * h / 2); }
    cx.stroke();
  }
  Lab.add({
    id: 'synths', label: 'Synths',
    about: 'The electronic instruments in the piece and what each one is: every one is a recording of the hardware (analog synthesizers, string machines, a transistor organ), with its loudness envelope (attack, decay, sustain, release) drawn as a curve. A light shows when the voice is sounding. Right: the sound of the whole band now, split into sixteen bands from low to high, like the filter bank of the vocoder Kraftwerk used for their robot voices; the vox machine\'s own bands are shown when it sings.',
    draw(cx, W, H, S) {
      const sc = W / 1000, ens = S.settings.ens || [], list = ens.filter(n => VOICES[n]);
      const now = Lab.frozen ?? S.now, sounding = new Set(S.notesIn(now - 0.02, now).filter(f => f.t <= now && f.t + f.dur >= now).map(f => f.inst));
      const x0 = 20 * sc, wL = W * 0.62, rh = Math.min(84 * sc, (H - 20 * sc) / Math.max(1, list.length));
      cx.textBaseline = 'middle';
      list.forEach((n, r) => {
        const V = VOICES[n], y = 10 * sc + r * rh, on = sounding.has(n);
        cx.fillStyle = on ? '#8fd16f' : 'rgba(255,255,255,.15)'; cx.beginPath(); cx.arc(x0 + 6 * sc, y + 14 * sc, 5 * sc, 0, Math.PI * 2); cx.fill();
        cx.fillStyle = INK; cx.textAlign = 'left'; cx.font = `600 ${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${S.I[n].label}: ${V.name}`, x0 + 18 * sc, y + 14 * sc);
        // oscillators
        cx.strokeStyle = S.color(n); cx.lineWidth = 1.5 * sc; cx.font = `${Math.round(9.5 * sc)}px "IBM Plex Sans", sans-serif`;
        V.osc.forEach(([type, det], i) => { const ox = x0 + 18 * sc + i * 52 * sc; wave(cx, type, ox, y + 40 * sc, 40 * sc, 18 * sc); cx.fillStyle = DIM; cx.fillText(Math.abs(det) >= 700 ? (det > 0 ? (det === 702 ? '+5th' : '+8ve') : '−8ve') : (det >= 0 ? '+' : '') + det + '¢', ox, y + 60 * sc); });
        // envelope
        const [a, d, s, rl] = V.env, ex = x0 + 18 * sc + 4 * 52 * sc, ew = 120 * sc, eh = 30 * sc, tot = a + d + 0.6 + rl, X = t => ex + t / tot * ew;
        cx.strokeStyle = '#e8a23a'; cx.beginPath(); cx.moveTo(X(0), y + 54 * sc); cx.lineTo(X(a), y + 54 * sc - eh); cx.lineTo(X(a + d), y + 54 * sc - eh * s); cx.lineTo(X(a + d + 0.6), y + 54 * sc - eh * s); cx.lineTo(X(tot), y + 54 * sc); cx.stroke();
        cx.fillStyle = DIM; cx.fillText(`A ${a < 0.1 ? Math.round(a * 1000) + ' ms' : a + ' s'} · R ${rl < 0.1 ? Math.round(rl * 1000) + ' ms' : rl + ' s'}`, ex, y + 64 * sc);
        // filter text
        cx.fillStyle = DIM; const fx = ex + ew + 14 * sc, words = V.filt.split(' '); let line = '', ly = y + 32 * sc;
        for (const wd of words) { if (cx.measureText(line + wd).width > wL - fx) { cx.fillText(line, fx, ly); line = ''; ly += 12 * sc; } line += wd + ' '; } cx.fillText(line, fx, ly);
      });
      if (!list.length) { cx.fillStyle = DIM; cx.textAlign = 'left'; cx.fillText('No electronic instruments switched on.', x0, 30 * sc); }
      // the band display
      const kit = S.P.kit, bx = W * 0.66, bw = W - 20 * sc - bx, by = 30 * sc, bh = H - 80 * sc;
      cx.fillStyle = INK; cx.textAlign = 'left'; cx.font = `600 ${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`;
      const src = kit && kit.bus && kit.bus.vox && sounding.has('vox') ? 'vox' : 'out';
      cx.fillText(src === 'vox' ? 'Vox machine, 16 bands' : 'The band, 16 bands', bx, 14 * sc);
      if (kit) {
        const an = kit._labAn = kit._labAn || {}; if (!an[src]) { const A = kit.ctx.createAnalyser(); A.fftSize = 4096; A.smoothingTimeConstant = 0.6; (src === 'vox' ? kit.bus.vox : kit.out).connect(A); an[src] = { A, buf: new Float32Array(A.frequencyBinCount) }; }
        const { A, buf } = an[src]; A.getFloatFrequencyData(buf); const ny = kit.ctx.sampleRate / 2, edges = []; for (let i = 0; i <= 16; i++) edges.push(100 * Math.pow(80, i / 16));
        for (let b = 0; b < 16; b++) {
          let s = 0, c = 0; for (let k = Math.floor(edges[b] / ny * buf.length); k <= Math.ceil(edges[b + 1] / ny * buf.length) && k < buf.length; k++) { s += Math.pow(10, buf[k] / 10); c++; }
          const db = c ? 10 * Math.log10(s / c + 1e-12) : -120, v = Math.max(0, Math.min(1, (db + 100) / 70)), xx = bx + b * bw / 16;
          cx.fillStyle = FAINT; cx.fillRect(xx + 2, by, bw / 16 - 4, bh); cx.fillStyle = PAL[1]; cx.fillRect(xx + 2, by + bh * (1 - v), bw / 16 - 4, bh * v);
          if (b % 4 === 0) { cx.fillStyle = DIM; cx.font = `${Math.round(9.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText(edges[b] < 1000 ? Math.round(edges[b]) + '' : (edges[b] / 1000).toFixed(1) + 'k', xx + bw / 32, by + bh + 14 * sc); }
        }
      }
      return `${list.length} synthesizer${list.length === 1 ? '' : 's'} · sounding now: ${[...sounding].map(n => (S.I[n] || {}).label).join(', ') || 'nothing'}`;
    },
  });
})();
