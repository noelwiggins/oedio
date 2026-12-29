/* Voice recorder for the algo tabs: your own voice, recorded at the microphone and treated the way the artist's was.
   Two voices of up to thirty-six seconds each, so harmonies can be sung over each other; a Harmonize button
   pitch-shifts Voice 2, note by note, onto a harmony with Voice 1 in the piece's key. Each tab offers its own treatments (the card's data-modes); all are built
   from Web Audio nodes on any BaseAudioContext, so the same chain plays live and renders the download offline.
   AlgoWaits: Gravel, Bullet mic, 78 rpm. AlgoHorse: AM radio, Fuzz mic, Whisper double, Slowed tape. Every tab: Plain.
   Grit sets how hard a treatment is driven. The take can be played now, brought back by itself on the downbeat every
   4 or 8 bars, and downloaded as a WAV with the treatment printed in. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const P = () => window.VoiceHost || window.ProcPlayer;   // VoiceHost: an engine that is not the process core (AlgoGlass) lends its audio
  const MAXSEC = 36;
  // two voices; buf is what plays (after pitch or harmony), raw what was sung
  const st = { rec: null, recIdx: 0, mode: 'plain', grit: 0.6, every: 0, downs: 0, active: [],
    tr: [1, 2].map(() => ({ raw: null, buf: null, shift: 0, level: 0.9, pan: 0, undo: null })) };
  Object.defineProperty(st, 'buf', { get: () => st.tr[0].buf || st.tr[1].buf });   // keyboard and older callers: the first take

  const INFO = {
    gravel: 'Gravel: the late Tom Waits roar. An uneven overdrive with the chest and the bark lifted, and the loudness shaken by a low, irregular rattle, which is what makes a voice sound rough rather than just loud.',
    bullet: 'Bullet mic: a harmonica microphone into a small overdriven amplifier, the sound of Waits\'s junkyard records: thin, boxy and clipped.',
    shellac: '78 rpm: an old shellac record or field recording: a narrow band, the speed wavering, hiss and crackle.',
    radio: 'AM radio: the voice as if from a cheap radio between stations, as Mark Linkous often placed it: the middle of the band only, a little overdriven, the tuning drifting, static underneath and the signal fading in and out.',
    fuzz: 'Fuzz mic: sung straight into a distortion pedal and a small amplifier, the shouted, blown-out voice of Sparklehorse\'s loud songs.',
    double: 'Whisper double: a hushed, breathy voice sung twice, the second take a hair late and a few cents off, spread left and right, with a short tape slapback: the close, doubled whisper of the quiet songs.',
    slowed: 'Slowed tape: the take played back on a four-track slowed down, so it comes out lower, darker and a little drunk on the wavering tape speed.',
    dub: 'Dub: the voice thrown into a tape echo whose repeats fall away darker and darker, as on the dub sections of King Sunny Adé\'s records and the reggae they borrowed from. Grit sets how long the echoes ring.',
    chorus: 'Chorus double: your voice sung back by a ring of slightly late, slightly detuned copies, like the chorus answering the lead in call and response.',
    plain: 'Plain: as recorded.',
  };
  const LABEL = { gravel: 'gravel', bullet: 'bullet mic', shellac: '78 rpm record', radio: 'AM radio', fuzz: 'fuzz mic', double: 'whisper double', slowed: 'slowed tape', dub: 'dub echo', chorus: 'chorus double', plain: 'plain take' };

  // ── shared buffers, per audio context ──
  const cache = new WeakMap();
  function bufs(A) {
    let c = cache.get(A); if (c) return c;
    const sr = A.sampleRate, n = sr * 3, noise = A.createBuffer(1, n, sr), crackle = A.createBuffer(1, n * 2, sr);
    const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const k = crackle.getChannelData(0);                    // sparse clicks of random size, each a few samples' decay
    for (let i = 0; i < k.length; i++) if (Math.random() < 28 / sr) {
      const a = (Math.random() < 0.12 ? 0.9 : 0.25) * (Math.random() < 0.5 ? -1 : 1), len = 4 + Math.floor(Math.random() * 40);
      for (let j = 0; j < len && i + j < k.length; j++) k[i + j] += a * Math.exp(-j / (len / 4)) * (Math.random() * 0.6 + 0.4);
    }
    c = { noise, crackle }; cache.set(A, c); return c;
  }
  // a soft clipper; asym > 0 bends one side harder than the other, which adds the even harmonics of a worn tube or throat
  function curve(k, asym) {
    const c = new Float32Array(2048), o = Math.tanh(k * asym), lo = Math.tanh(k * (-1 + asym)) - o, hi = Math.tanh(k * (1 + asym)) - o, m = Math.max(Math.abs(lo), hi);
    for (let i = 0; i < 2048; i++) { const x = i / 1023.5 - 1; c[i] = (Math.tanh(k * (x + asym)) - o) / m; }
    return c;
  }

  // play buf through the treatment into dest from time t; every node goes into `nodes`; returns the time it ends
  function chain(A, buf, dest, mode, grit, t, nodes, cut) {
    const keep = n => (nodes.push(n), n), B = bufs(A);
    const bq = (type, f, q, g) => { const b = keep(A.createBiquadFilter()); b.type = type; b.frequency.value = f; if (q !== undefined) b.Q.value = q; if (g !== undefined) b.gain.value = g; return b; };
    const gain = v => { const g = keep(A.createGain()); g.gain.value = v; return g; };
    const shaper = (k, asym) => { const s = keep(A.createWaveShaper()); s.curve = curve(k, asym); s.oversample = '4x'; return s; };
    const series = (...xs) => { for (let i = 0; i < xs.length - 1; i++) xs[i].connect(xs[i + 1]); return xs[xs.length - 1]; };
    // with a cut (a loop cycle) the take starts `off` seconds in and fades out after `len` seconds; the treatment after it rings on
    const source = (rate, at) => {
      const s = keep(A.createBufferSource()), w = at === undefined ? t : at; s.buffer = buf; s.playbackRate.value = rate || 1;
      if (!cut) { s.start(w); return s; }
      s.start(w, Math.min(buf.duration - 0.001, Math.max(0, cut.off))); s.stop(w + cut.len + 0.02);
      const e = keep(A.createGain()), z = Math.max(w + 0.004, w + cut.len - 0.012);
      e.gain.setValueAtTime(0, w); e.gain.linearRampToValueAtTime(1, w + 0.004); e.gain.setValueAtTime(1, z); e.gain.linearRampToValueAtTime(0, w + cut.len);
      s.connect(e); e.playbackRate = s.playbackRate; return e;
    };
    const rate = mode === 'slowed' ? 0.86 - 0.1 * grit : 1, end = cut ? t + cut.len + 0.5 : t + buf.duration / rate + 0.5;
    const loopSrc = (b, at) => { const s = keep(A.createBufferSource()); s.buffer = b; s.loop = true; s.start(t, at || 0); s.stop(end); return s; };
    const lfo = (f, type) => { const o = keep(A.createOscillator()); o.type = type || 'sine'; o.frequency.value = f; o.start(t); o.stop(end); return o; };

    if (mode === 'plain') { source().connect(dest); return end; }
    if (mode === 'double') {
      // two takes: the second a hair late and a few cents off, spread wide; breath lifted; a short tape slapback
      const cents = 6 + 14 * grit, a = source(Math.pow(2, -cents / 2 / 1200)), b = source(Math.pow(2, cents / 2 / 1200), t + 0.016 + 0.01 * grit);
      const pa = keep(A.createStereoPanner()), pb = keep(A.createStereoPanner()); pa.pan.value = -0.45; pb.pan.value = 0.45;
      const bus = gain(0.62), hp = bq('highpass', 140, 0.7), air = bq('highshelf', 5500, undefined, 7), body = bq('peaking', 300, 0.8, -3);
      const comp = keep(A.createDynamicsCompressor()); comp.threshold.value = -26; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.15;
      series(a, pa, bus); series(b, gain(0.85), pb, bus); series(bus, hp, body, air, comp).connect(dest);
      const slap = keep(A.createDelay(0.5)); slap.delayTime.value = 0.105 + 0.03 * grit; const fb = gain(0.22), sg = gain(0.18 + 0.2 * grit), dark = bq('lowpass', 3200, 0.7);
      comp.connect(slap); slap.connect(dark); dark.connect(fb); fb.connect(slap); dark.connect(sg); sg.connect(dest);
      return end;
    }
    if (mode === 'chorus') {
      // a ring of four late, detuned copies spread across the stereo field, under the dry voice
      source().connect(gain(0.6)).connect(dest);
      for (let k = 0; k < 4; k++) { const cents = (k % 2 ? 1 : -1) * (8 + 6 * k) * (0.5 + grit), s2 = source(Math.pow(2, cents / 1200), t + 0.018 + 0.011 * k), pn = keep(A.createStereoPanner()); pn.pan.value = [-0.8, 0.8, -0.4, 0.4][k]; series(s2, bq('highpass', 160, 0.7), gain(0.32), pn).connect(dest); }
      return end + 0.1;
    }
    const src = source(rate), hp = bq('highpass', 90, 0.7); src.connect(hp);
    if (mode === 'slowed') {
      // a four-track slowed: lower and longer, the speed wavering, the top end and the tape's hiss
      const w = lfo(0.45), wg = gain(0.006 + 0.008 * grit); w.connect(wg); wg.connect(src.playbackRate);
      const lp = bq('lowpass', 5200 - 2000 * grit, 0.7), warm = bq('lowshelf', 250, undefined, 3), sh = shaper(1.6 + 2.5 * grit, 0.04), out = gain(0.58);
      series(hp, warm, lp, sh, out).connect(dest);
      const hiss = loopSrc(B.noise, Math.random() * 2), hb = bq('bandpass', 4500, 0.5), hg = gain(0.01 + 0.012 * grit);
      series(hiss, hb, hg).connect(dest);
    } else if (mode === 'radio') {
      // a cheap radio between stations: the middle band, overdriven a little, the tuning drifting, static, fading
      const bp1 = bq('highpass', 450, 1.1), bp2 = bq('lowpass', 2800, 1.4), mid = bq('peaking', 1300, 1.2, 6);
      const drift = lfo(0.17), dg = gain(180 + 160 * grit); drift.connect(dg); dg.connect(mid.frequency);
      const pre = gain(1.6 + 3 * grit), sh = shaper(2 + 6 * grit, 0.06), fade = gain(1 - 0.18 * grit), fl = lfo(0.11 + 0.05 * grit), flg = gain(0.18 * grit), out = gain(0.32);
      fl.connect(flg); flg.connect(fade.gain);
      series(hp, bp1, bp2, mid, pre, sh, fade, out).connect(dest);
      const st1 = loopSrc(B.noise, Math.random() * 2), sb = bq('bandpass', 3000, 0.7), sg = gain(0.012 + 0.03 * grit);
      const cr = loopSrc(B.crackle, Math.random() * 5), cb = bq('bandpass', 2200, 0.9), cg = gain(0.12 + 0.25 * grit);
      series(st1, sb, sg).connect(dest); series(cr, cb, cg).connect(dest);
    } else if (mode === 'dub') {
      // the dry voice, and a tape echo (three-eighths of a second) whose repeats darken as they fall away
      const dry = gain(0.75), d = keep(A.createDelay(2)), fb = gain(0.38 + 0.4 * grit), lp = bq('lowpass', 2600, 0.7), hp2 = bq('highpass', 220, 0.7), wet = gain(0.55);
      d.delayTime.value = 0.375; series(hp, dry).connect(dest); series(hp, d, lp, hp2, fb, d); series(hp2, wet).connect(dest);
      return end + 3 + 4 * grit;
    } else if (mode === 'fuzz') {
      // into a distortion pedal and a small amplifier
      const pre = gain(4 + 18 * grit), sh = shaper(6 + 22 * grit, 0.12), tone = bq('lowpass', 3400 - 900 * grit, 0.9), mid = bq('peaking', 1150, 1.1, 5), lo = bq('highpass', 180, 0.8), out = gain(0.2);
      series(hp, lo, pre, sh, tone, mid, out).connect(dest);
    } else if (mode === 'gravel') {
      // the rattle: the voice's loudness shaken 40–90 Hz, unevenly
      const rough = gain(1 - 0.42 * grit), mod = gain(0.42 * grit);
      const a = lfo(43 + Math.random() * 6), b = lfo(67 + Math.random() * 9), ga = gain(0.45), gb = gain(0.3);
      const nz = loopSrc(B.noise, Math.random() * 2), nlp = bq('lowpass', 80, 0.9), gn = gain(1.6);
      a.connect(ga); b.connect(gb); series(nz, nlp, gn); ga.connect(mod); gb.connect(mod); gn.connect(mod); mod.connect(rough.gain);
      const chest = bq('lowshelf', 220, undefined, 4 + 3 * grit), bark = bq('peaking', 1900, 0.9, 5 + 4 * grit);
      const pre = gain(1.2 + 5 * grit), sh = shaper(2.2 + 9 * grit, 0.18), lp = bq('lowpass', 6200 - 1800 * grit, 0.7), fizz = bq('peaking', 3200, 1.4, -3);
      const wet = gain(0.34 / (0.6 + 0.6 * grit)), dry = gain(0.28 * (1 - grit) + 0.06);
      series(hp, chest, bark, rough, pre, sh, lp, fizz, wet).connect(dest);
      series(hp, dry).connect(dest);
    } else if (mode === 'bullet') {
      // harmonica mic into a small amp: band-limited, boxy, clipped hard, then the little speaker
      const lo = bq('highpass', 350, 1.1), hi = bq('lowpass', 3800, 1.3), box = bq('peaking', 1150, 1.6, 9);
      const comb = keep(A.createDelay(0.01)); comb.delayTime.value = 0.0013; const fb = gain(0.32);
      const pre = gain(2 + 10 * grit), sh = shaper(3 + 14 * grit, 0.08), cab = bq('lowpass', 3300, 1.6), cab2 = bq('peaking', 650, 1.2, 4), out = gain(0.2);
      series(hp, lo, hi, box, comb); comb.connect(fb); fb.connect(comb);
      series(comb, pre, sh, cab, cab2, out).connect(dest);
    } else if (mode === 'shellac') {
      // a 78: narrow band, a little saturation, the speed wavering, hiss and crackle
      const wow = keep(A.createDelay(0.05)); wow.delayTime.value = 0.012;
      const w1 = lfo(0.55), w2 = lfo(6.8), g1 = gain(0.0018 + 0.002 * grit), g2 = gain(0.00025 + 0.0003 * grit);
      w1.connect(g1); w2.connect(g2); g1.connect(wow.delayTime); g2.connect(wow.delayTime);
      const lo = bq('highpass', 280, 0.9), hi = bq('lowpass', 4200 - 1200 * grit, 1.1), horn = bq('peaking', 1400, 1.1, 5);
      const pre = gain(1.4 + 2.5 * grit), sh = shaper(1.8 + 4 * grit, 0.05), out = gain(0.55 * (0.88 - 0.38 * grit));
      series(hp, wow, lo, hi, horn, pre, sh, out).connect(dest);
      const hiss = loopSrc(B.noise, Math.random() * 2), hb = bq('bandpass', 5200, 0.6), hg = gain(0.012 + 0.02 * grit);
      const cr = loopSrc(B.crackle, Math.random() * 5), cb = bq('bandpass', 2600, 0.8), cg = gain(0.25 + 0.45 * grit);
      series(hiss, hb, hg).connect(dest); series(cr, cb, cg).connect(dest);
    } else src.connect(dest);
    return end;
  }

  // ── the voices' bus: into the mix (and so into the audio recording) and the reverb ──
  function mineBus(kit) {
    if (kit.bus.mine) return kit.bus.mine;
    const A = kit.ctx, g = A.createGain(), sd = A.createGain();
    g.gain.value = +$('wr-vol').value; sd.gain.value = 0.22; g.connect(kit.out); g.connect(sd); sd.connect(kit.verbIn);
    kit.bus.mine = g; kit.send.mine = sd;
    return g;
  }
  // play voice i (or both) from time t through the treatment; everything started is kept so Stop can silence it
  function playTrack(A, dest, i, t, nodes) {
    const T = st.tr[i]; if (!T.buf) return t;
    const g = A.createGain(), pan = A.createStereoPanner(); g.gain.value = T.level; pan.pan.value = T.pan; g.connect(pan); pan.connect(dest); nodes.push(g, pan);
    return chain(A, T.buf, g, st.mode, st.grit, t, nodes);
  }
  function voice(kit, t, which) {                         // one handle per voice, so each can be stopped on its own
    const A = kit.ctx, dest = mineBus(kit), hs = [];
    for (const i of which === undefined ? [0, 1] : [which]) {
      if (!st.tr[i].buf) continue;
      const nodes = [], end = playTrack(A, dest, i, t, nodes), h = { i, nodes, end };
      nodes.forEach(n => { if (n instanceof AudioBufferSourceNode && !n.loop) try { n.stop(end); } catch (e) {} });
      h.timer = setTimeout(() => release(h), (end - A.currentTime + 1) * 1000); st.active.push(h); hs.push(h);
    }
    return hs.length ? { nodes: [], hs } : null;
  }
  function release(h) { if (h.hs) { h.hs.forEach(release); return; } clearTimeout(h.timer); h.nodes.forEach(n => { try { if (n.stop) n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); st.active = st.active.filter(x => x !== h); }
  function stopTrack(i) { st.active.filter(h => h.i === i).forEach(release); if (i === 0 && st.monitor) { release(st.monitor); st.monitor = null; } }
  function stopAll() { if (LP.on || LP.rec || LP.wait) stopLoop(); [...st.active].forEach(release); if (st.monitor) { release(st.monitor); st.monitor = null; } }
  // both takes with the treatment printed in, rendered offline (for the download, and for tests)
  async function render(mode, grit) {
    const bufs2 = st.tr.map(T => T.buf).filter(Boolean); if (!bufs2.length) return null;
    const m = mode || st.mode, sr = bufs2[0].sampleRate, dur = Math.max(...bufs2.map(b => b.duration)), len = Math.ceil((dur / (m === 'slowed' ? 0.76 : 1) + (m === 'dub' ? 3.6 + 4 * (grit === undefined ? st.grit : grit) : 0.6)) * sr), A = new OfflineAudioContext(2, len, sr);
    const keepMode = st.mode, keepGrit = st.grit; st.mode = m; if (grit !== undefined) st.grit = grit;
    for (const i of [0, 1]) playTrack(A, A.destination, i, 0, []);
    st.mode = keepMode; st.grit = keepGrit;
    return A.startRendering();
  }
  function wav(b) {
    const ch = b.numberOfChannels, n = b.length, data = [...Array(ch)].map((_, i) => b.getChannelData(i)), v = new DataView(new ArrayBuffer(44 + n * 2 * ch)), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    let pk = 0; for (const x of data) for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(x[i])); const k = pk > 0.98 ? 0.98 / pk : 1;
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2 * ch, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
    v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * 2 * ch, true); v.setUint16(32, 2 * ch, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2 * ch, true);
    for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) v.setInt16(44 + (i * ch + c) * 2, Math.max(-1, Math.min(1, data[c][i] * k)) * 32767, true);
    return new Blob([v], { type: 'audio/wav' });
  }

  // ── pitch: YIN on a 16 kHz copy, one estimate every 10 ms ──
  const HOP = 0.01;
  function mono16(b) {
    const x = b.getChannelData(0), r = b.sampleRate / 16000, n = Math.floor(x.length / r), y = new Float32Array(n);
    for (let i = 0; i < n; i++) { const j = i * r, j0 = Math.floor(j), f = j - j0; y[i] = x[j0] * (1 - f) + (x[j0 + 1] || 0) * f; }
    return y;
  }
  function pitchTrack(b) {
    const x = mono16(b), sr = 16000, W = 640, hop = sr * HOP, minL = Math.floor(sr / 900), maxL = Math.floor(sr / 70), N = Math.max(0, Math.floor((x.length - W - maxL) / hop));
    const f0 = new Float32Array(N), rms = new Float32Array(N), d = new Float32Array(maxL + 1);
    let peak = 0; for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
    for (let k = 0; k < N; k++) {
      const o = Math.floor(k * hop); let e = 0; for (let j = 0; j < W; j++) e += x[o + j] * x[o + j]; rms[k] = Math.sqrt(e / W);
      if (rms[k] < peak * 0.04) continue;
      let cum = 0, best = -1; d[0] = 1;
      for (let L = 1; L <= maxL; L++) { let s = 0; for (let j = 0; j < W; j += 2) { const q = x[o + j] - x[o + j + L]; s += q * q; } cum += s; d[L] = s * L / (cum || 1); }
      for (let L = minL; L < maxL; L++) if (d[L] < 0.18 && d[L] <= d[L - 1] && d[L] <= d[L + 1]) { best = L; break; }
      if (best < 0) continue;
      const a = d[best - 1], c = d[best], z = d[best + 1], den = a - 2 * c + z, L = best + (den > 1e-9 ? 0.5 * (a - z) / den : 0);
      f0[k] = sr / L;
    }
    return { f0, rms };
  }
  const midiOf = f => 69 + 12 * Math.log2(f / 440);
  // notes: runs of voiced frames that stay within a semitone of their running median
  function notesOf(f0) {
    const out = []; let cur = null;
    for (let k = 0; k < f0.length; k++) {
      const m = f0[k] > 0 ? midiOf(f0[k]) : null;
      if (m !== null && cur && Math.abs(m - cur.med) < 0.8) { cur.ms.push(m); cur.b = k; if (cur.ms.length % 4 === 0) cur.med = [...cur.ms].sort((p, q) => p - q)[cur.ms.length >> 1]; }
      else { if (cur && cur.ms.length >= 5) out.push(cur); cur = m === null ? null : { a: k, b: k, ms: [m], med: m }; }
    }
    if (cur && cur.ms.length >= 5) out.push(cur);
    for (const n of out) n.med = [...n.ms].sort((p, q) => p - q)[n.ms.length >> 1];
    return out;
  }
  // the key: the piece's, if a keyboard or score knows it; otherwise guessed from the sung notes (Krumhansl–Kessler profiles)
  function keyOf(notes) {
    const sc = window.OedioKeys && OedioKeys.state.ad && OedioKeys.state.ad.scale && OedioKeys.state.ad.scale();
    if (sc && sc.steps && sc.steps.length >= 6) return { root: sc.root, steps: sc.steps, name: sc.name };
    const h = new Array(12).fill(0); for (const n of notes) h[((Math.round(n.med) % 12) + 12) % 12] += n.b - n.a + 1;
    const MA = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MI = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
    let best = { s: -1e9 };
    for (let r = 0; r < 12; r++) for (const [prof, steps, q] of [[MA, [0, 2, 4, 5, 7, 9, 11], 'major'], [MI, [0, 2, 3, 5, 7, 8, 10], 'minor']]) {
      let s = 0; for (let i = 0; i < 12; i++) s += h[(i + r) % 12] * prof[i]; if (s > best.s) best = { s, root: r, steps, name: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][r] + ' ' + q + ' (from your singing)' };
    }
    return best;
  }
  const inKey = (K, m) => K.steps.includes((((Math.round(m) - K.root) % 12) + 12) % 12);
  const snap = (K, m) => { for (let d = 0; d < 7; d++) for (const s of [0, -1, 1]) { const x = Math.round(m) + s * d; if (inKey(K, x)) return x; } return Math.round(m); };
  function diatonic(K, m, steps) {                       // the note `steps` scale degrees away from m (snapped into the key first)
    let x = snap(K, m); const dir = Math.sign(steps); let n = Math.abs(steps);
    while (n > 0) { x += dir; if (inKey(K, x)) n--; }
    return x;
  }

  // ── pitch shifting that keeps the timing: pitch-synchronous overlap-add (PSOLA) with a ratio per 10 ms frame ──
  function psola(b, f0, ratio, A) {
    const x = b.getChannelData(0), sr = b.sampleRate, n = x.length, hop = sr * HOP, y = new Float32Array(n), w = new Float32Array(n);
    const fAt = s => f0[Math.min(f0.length - 1, Math.max(0, Math.floor(s / hop)))] || 0;
    // analysis marks: one per pitch period, each moved onto the waveform's local peak; a mark every 10 ms where unvoiced
    const marks = []; let t = 0;
    while (t < n) {
      const f = fAt(t), T = f > 0 ? sr / f : hop;
      if (f > 0 && marks.length) { const lo = Math.max(0, Math.floor(t - T * 0.25)), hi = Math.min(n - 1, Math.floor(t + T * 0.25)); let bi = Math.round(t), bv = -1; for (let i = lo; i <= hi; i++) if (x[i] > bv) { bv = x[i]; bi = i; } t = Math.max(marks[marks.length - 1][0] + T * 0.5, bi); }
      marks.push([Math.round(t), T]); t += T;
    }
    let ts = 0, k = 0;
    while (ts < n) {
      const fi = Math.min(ratio.length - 1, Math.floor(ts / hop)), r = ratio[fi] || 1, f = fAt(ts);
      while (k + 1 < marks.length && marks[k + 1][0] <= ts) k++;
      const m = k + 1 < marks.length && marks[k + 1][0] - ts < ts - marks[k][0] ? marks[k + 1] : marks[k], T = m[1], L = Math.max(16, Math.round(f > 0 ? T : hop));
      for (let j = -L; j < L; j++) { const ia = m[0] + j, io = Math.round(ts) + j; if (ia < 0 || ia >= n || io < 0 || io >= n) continue; const win = 0.5 + 0.5 * Math.cos(Math.PI * j / L); y[io] += x[ia] * win; w[io] += win; }
      ts += f > 0 ? T / r : hop;
    }
    for (let i = 0; i < n; i++) y[i] = w[i] > 0.15 ? y[i] / w[i] : y[i] / 0.15;
    const out = A.createBuffer(1, n, sr); out.getChannelData(0).set(y); return out;
  }
  // ratio per frame from per-note shifts (in semitones), with short glides between notes
  function ratios(len, notes, shiftOf) {
    const st2 = new Float32Array(len).fill(NaN);
    for (const nt of notes) { const s = shiftOf(nt); if (s === null) continue; for (let k = nt.a; k <= nt.b; k++) st2[k] = s; }
    let last = 0; for (let k = 0; k < len; k++) { if (isNaN(st2[k])) st2[k] = last; else last = st2[k]; }   // hold the shift through breaths
    const r = new Float32Array(len); let s = st2[0];
    for (let k = 0; k < len; k++) { s += (st2[k] - s) * 0.35; r[k] = Math.pow(2, s / 12); }
    return r;
  }
  function shifted(A, raw, semis) {                       // a whole take moved by a fixed interval, same length
    if (!semis) return raw;
    const P = pitchTrack(raw); return psola(raw, P.f0, new Float32Array(P.f0.length).fill(Math.pow(2, semis / 12)), A);
  }
  // a double: Voice 1 sung "again" the way a second take differs: a little late (about 20 ms), the lag drifting slowly
  // (which bends the pitch by a few cents and back), the level breathing by a decibel, a shade darker
  function double(A, b) {
    const x = b.getChannelData(0), sr = b.sampleRate, n = x.length, out = A.createBuffer(1, n, sr), y = out.getChannelData(0);
    const p1 = Math.random() * 6.28, p2 = Math.random() * 6.28; let walk = 0, lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr; if ((i & 255) === 0) walk = Math.max(-0.003, Math.min(0.003, walk + (Math.random() - 0.5) * 0.0004));
      const d = (0.021 + 0.0016 * Math.sin(6.283 * 0.43 * t + p1) + 0.0007 * Math.sin(6.283 * 1.7 * t + p2) + walk) * sr, j = i - d, j0 = Math.floor(j), f = j - j0;
      const v = j0 >= 0 && j0 + 1 < n ? x[j0] * (1 - f) + x[j0 + 1] * f : 0;
      lp += (v - lp) * 0.55; y[i] = lp * (1 + 0.11 * Math.sin(6.283 * 0.21 * t + p2));
    }
    return out;
  }
  function clone() {
    const [T1, T2] = st.tr; if (!T1.raw) { status('Record Voice 1 first, then Clone makes Voice 2 its double.'); return; }
    T2.undo = { raw: T2.raw, buf: T2.buf, shift: T2.shift }; const A = P().ensureKit().ctx;
    T2.raw = double(A, T1.raw); T2.shift = T1.shift; $('wr-shift2').value = T2.shift; T2.buf = shifted(A, T2.raw, T2.shift);
    T2.pan = -T1.pan || 0.35; T1.pan = T1.pan || -0.35; $('wr-pan1').value = T1.pan; $('wr-pan2').value = T2.pan;
    $('wr-undo').disabled = false; drawWave(1); status('Voice 2 is now a double of Voice 1: a second take, a hair late and never quite the same, panned opposite. Undo puts the old Voice 2 back.');
  }
  // line two takes up: the lag of Voice 2 against Voice 1 that best matches their loudness over time (±1.5 s)
  function align(a, b) {
    const n = Math.min(a.length, b.length), R = 150; let best = 0, bv = -1e9;
    const ma = a.reduce((p, q) => p + q, 0) / a.length, mb = b.reduce((p, q) => p + q, 0) / b.length;
    for (let lag = -R; lag <= R; lag++) { let s = 0; for (let k = 0; k < n; k++) { const j = k + lag; if (j < 0 || j >= b.length) continue; s += (a[k] - ma) * (b[j] - mb); } if (s > bv) { bv = s; best = lag; } }
    return best;                                         // in 10 ms frames: Voice 2 is late by `best`
  }
  function slide(A, b, frames) {                          // move a take earlier (frames > 0) or later
    const sr = b.sampleRate, d = Math.round(frames * HOP * sr), n = b.length, out = A.createBuffer(1, n, sr), x = b.getChannelData(0), y = out.getChannelData(0);
    for (let i = 0; i < n; i++) { const j = i + d; y[i] = j >= 0 && j < n ? x[j] : 0; }
    return out;
  }
  const PREF = { 3: 0, 4: 0, 8: 0.1, 9: 0.1, 7: 0.35, 5: 0.6, 0: 0.8 };   // thirds and sixths first, then fifths, fourths, octaves
  async function harmonize() {
    const A = P().ensureKit().ctx, mode = $('wr-hmode').value, [T1, T2] = st.tr;
    if (!T1.raw) { status('Record Voice 1 first.'); return; }
    if (mode === 'fit' && !T2.raw) { status('Record Voice 2 too, or choose a harmony made from Voice 1.'); return; }
    status('Listening for the notes…'); await new Promise(r => setTimeout(r, 30));
    const P1 = pitchTrack(T1.raw), n1 = notesOf(P1.f0), K = keyOf(n1);
    if (n1.length < 2) { status('Voice 1 has too few clear sung notes to harmonize (speech and whispers have no steady pitch).'); return; }
    T2.undo = { raw: T2.raw, buf: T2.buf, shift: T2.shift };
    if (mode !== 'fit') {
      const STEPS = { '3up': 2, '3down': -2, '6down': -5, '5up': 4, '8down': -7 }[mode];
      const r = ratios(P1.f0.length, n1, nt => diatonic(K, nt.med, STEPS) - snap(K, nt.med));
      T2.raw = psola(T1.raw, P1.f0, r, A); T2.buf = T2.raw; T2.shift = 0; $('wr-shift2').value = 0;
      status(`Voice 2 now sings ${$('wr-hmode').selectedOptions[0].textContent.replace('Voice 2 = Voice 1, ', '')} Voice 1, note by note in ${K.name}. Undo puts the old Voice 2 back.`);
    } else {
      let P2 = pitchTrack(T2.raw); const lag = align(P1.rms, P2.rms);
      const raw2 = lag ? slide(A, T2.raw, lag) : T2.raw; if (lag) P2 = pitchTrack(raw2);
      const n2 = notesOf(P2.f0); let moved = 0;
      const v1At = (a, b) => { const ms = []; for (let k = a; k <= b && k < P1.f0.length; k++) if (P1.f0[k] > 0) ms.push(midiOf(P1.f0[k])); return ms.length ? ms.sort((p, q) => p - q)[ms.length >> 1] : null; };
      const r = ratios(P2.f0.length, n2, nt => {
        const m1 = v1At(nt.a, nt.b); let best = snap(K, nt.med), bs = 1e9;
        for (let x = Math.round(nt.med) - 7; x <= Math.round(nt.med) + 7; x++) {
          if (!inKey(K, x)) continue; let cost = Math.abs(x - nt.med) * 0.25;
          if (m1 !== null) { const iv = (((x - Math.round(m1)) % 12) + 12) % 12; cost += PREF[iv] ?? 2; if (x === Math.round(m1)) cost += 0.6; }
          if (cost < bs) { bs = cost; best = x; }
        }
        if (Math.abs(best - nt.med) > 0.3) moved++;
        return best - nt.med;
      });
      T2.raw = psola(raw2, P2.f0, r, A); T2.buf = shifted(A, T2.raw, T2.shift);
      status(`Voice 2 lined up with Voice 1 (${lag ? (lag > 0 ? 'moved ' : 'delayed ') + Math.abs(lag * 10) + ' ms' : 'already in time'}) and ${moved} of its ${n2.length} notes moved onto a harmony in ${K.name}. Undo puts it back.`);
    }
    $('wr-undo').disabled = false; drawWave(1);
  }
  function undo() { const T = st.tr[1]; if (!T.undo) return; Object.assign(T, T.undo); T.undo = null; $('wr-shift2').value = T.shift; $('wr-undo').disabled = true; drawWave(1); status('Voice 2 is back as it was.'); }

  // ── recording ──
  function status(t) { $('wr-status').textContent = t; }
  async function record(i) {
    if (st.rec) { const same = st.recIdx === i; st.rec.finish(); if (same) return; }
    const kit = P().ensureKit(), A = kit.ctx, btn = $('wr-rec' + (i + 1)), MIC = window.OedioAudio && OedioAudio.mic;
    let R; try { R = await MIC.start(A, { echoCancellation: true, noiseSuppression: true, autoGainControl: false }); }
    catch (e) { status('The microphone is not available (' + (e.name || e.message || e) + '): allow it for this site and try again.'); try { MIC.close({ getTracks: () => [] }, A); } catch (e2) {} return; }
    // overdub: Voice 1 plays while Voice 2 is sung, and Voice 2 keeps its place against it
    const over = i === 1 && st.tr[0].buf && $('wr-monitor').checked, lead = 0.25;
    if (over) st.monitor = voice(kit, A.currentTime + lead, 0);
    let finished = false;
    const finish = async () => {
      if (finished) return; finished = true;
      st.rec = null; btn.textContent = 'Record'; btn.classList.remove('on'); clearTimeout(st.cut); if (st.monitor) { release(st.monitor); st.monitor = null; }
      let b; try { b = await R.stop(); } catch (e) { status('That recording could not be read (' + (e.message || e) + '). Try again.'); return; }
      if (!b) { status('The microphone sent no sound. Check that this site may use the microphone (on iPhone: Settings › Safari › Microphone) and try again.'); return; }
      const cut = over ? lead + (A.baseLatency || 0) + (A.outputLatency || 0) : 0;
      const t = trim(A, b, over, cut); if (!t) { status('Nothing was heard. Try again, a little closer to the microphone.'); return; }
      const T = st.tr[i]; T.raw = t; T.undo = null; T.loopBars = 0; T.buf = shifted(A, t, T.shift); if (i === 1) $('wr-undo').disabled = true;
      drawWave(i); status(`Voice ${i + 1}: ${t.duration.toFixed(1)} s. Play it, or ${i === 0 ? 'record Voice 2 over it' : 'press Harmonize'}.`);
    };
    st.rec = { finish }; st.recIdx = i;
    btn.textContent = 'Stop'; btn.classList.add('on');
    status(`Recording Voice ${i + 1}… (up to ${MAXSEC} seconds; press Stop when done)${over ? '. Voice 1 is playing: sing along (headphones keep it out of the take).' : ''}`);
    st.cut = setTimeout(finish, MAXSEC * 1000);
  }
  // trim silence (only at the end for an overdub, which keeps its place), fold to mono, even out the level
  function trim(A, b, keepStart, cut) {
    const x = b.getChannelData(0), y = b.numberOfChannels > 1 ? b.getChannelData(1) : x, n = x.length, sr = b.sampleRate;
    let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(x[i] + y[i]) / 2);
    if (peak < 0.01) return null;
    const th = peak * 0.06; let a = 0, z = n - 1; while (a < n && Math.abs(x[a]) < th) a++; while (z > a && Math.abs(x[z]) < th) z--;
    a = keepStart ? Math.min(n - 1, Math.floor(cut * sr)) : Math.max(0, a - Math.floor(sr * 0.03)); z = Math.min(n - 1, Math.max(a + 1, z + Math.floor(sr * 0.1)));
    const out = A.createBuffer(1, z - a + 1, sr), o = out.getChannelData(0), k = 0.8 / peak;
    for (let i = a; i <= z; i++) { const f = Math.min(1, (i - a) / (sr * 0.005), (z - i) / (sr * 0.02)); o[i - a] = (x[i] + y[i]) / 2 * k * f; }
    return out;
  }
  function drawWave(i) {
    const c = $('wr-wave' + (i + 1)), r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); c.width = r.width * dpr; c.height = r.height * dpr;
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); const b = st.tr[i].buf; if (!b) return;
    const all = Math.max(...st.tr.map(T => T.buf ? T.buf.duration : 0)), d = b.getChannelData(0), W = Math.floor(c.width * b.duration / all), H = c.height, step = Math.max(1, Math.floor(d.length / W));
    g.fillStyle = getComputedStyle(c).color;
    for (let x = 0; x < W; x++) { let mx = 0; for (let j = x * step; j < (x + 1) * step && j < d.length; j++) mx = Math.max(mx, Math.abs(d[j])); const h = Math.max(1, mx * H * 0.9); g.fillRect(x, (H - h) / 2, 1, h); }
  }
  function playNow(which) { if (!st.tr.some(T => T.buf)) { status('Nothing recorded yet.'); return; } const kit = P().ensureKit(); voice(kit, kit.ctx.currentTime + 0.05, which); }
  async function download() {
    if (!st.tr.some(T => T.buf)) { status('Nothing recorded yet.'); return; }
    const b = await render(), a = document.createElement('a'); a.href = URL.createObjectURL(wav(b)); a.download = `${(P() && P().cfg && P().cfg.name) || 'algo'}-voices-${st.mode}.wav`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  // ── the loop: a take repeated in time with the music ──
  // The bars come from the piece itself: every downbeat the score schedules (ProcPlayer.timeline, about a third of a second
  // ahead of the speakers) is counted, and each loop cycle starts exactly on one, so the loop follows the piece through
  // tempo changes. A piece that marks no bars gets bars of four beats from its tempo; with nothing playing (or on AlgoGlass)
  // a take loops at its own length. Loop record opens the microphone, waits for the next downbeat, and keeps exactly
  // a whole number of bars from it; whatever was still sounding over the last bar line is folded back onto the start, so
  // the seam is as smooth as the singing. Recording again while the loop plays overdubs Voice 2, one whole cycle.
  const TAIL = 0.4;
  const LP = { on: false, n: 0, L: 0, bar: 0, idx: 0, lastT: null, cycleT: null, seen: 0, synth: null, free: false, rec: null, wait: null, ticker: null, nudge: 0 };
  const bibOf = v => !v ? undefined : v.beatInBar !== undefined ? v.beatInBar : (Number.isInteger(v.beat) && v.beat < 16 ? v.beat : undefined);
  const PL = () => window.ProcPlayer && !window.VoiceHost ? window.ProcPlayer : null;
  const musicOn = () => { const p = PL(); return !!(p && p.playing); };
  function tempoBar() { const p = PL(), s = p && p.settings ? p.settings() : {}, bpm = s.tempo || s.bpm || 100; return 4 * 60 / bpm; }
  // bar lines scheduled since the last look: the piece's own, or four-beat bars from its tempo
  function newDowns(now) {
    const out = [], p = PL();
    if (!LP.free && p && p.playing) {
      const tl = p.timeline || [], marked = tl.some(e => bibOf(e.view) !== undefined);
      if (marked) {
        for (const e of tl) if (e.t > LP.seen + 1e-4 && bibOf(e.view) === 0 && (!out.length || e.t - out[out.length - 1] > 0.2) && (LP.lastT === null || e.t - LP.lastT > 0.2)) out.push(e.t);
        if (tl.length) LP.seen = Math.max(LP.seen, tl[tl.length - 1].t);
        return out;
      }
      if (!LP.synth) { const e = tl.find(e => e.t > now + 0.02); LP.synth = { t: e ? e.t : now + 0.1, bar: tempoBar() }; }
    } else if (!LP.free) return out;                       // the music is still loading: no bars yet
    else if (!LP.synth) LP.synth = { t: now + 0.08, bar: LP.L || tempoBar() };
    while (LP.synth.t < now + 0.3) { out.push(LP.synth.t); LP.synth.t += LP.synth.bar; }
    return out;
  }
  function tick() {
    const kit = P() && P().kit; if (!kit) return; const A = kit.ctx, now = A.currentTime;
    if (musicOn()) LP.saw = true;
    if (!LP.free && LP.saw && !musicOn() && (LP.on || LP.wait || LP.rec)) { stopLoop(); status('The music stopped, so the loop stopped. Press Loop it to hear it on its own, or play the music and press Loop it again.'); return; }
    for (const t of newDowns(now)) onDown(t, kit);
    showLoop(now);
  }
  function onDown(t, kit) {
    if (LP.lastT !== null && !LP.synth) { const b = t - LP.lastT; if (b > 0.3 && b < 12) LP.bar = b; }
    else if (LP.synth) LP.bar = LP.synth.bar;
    LP.lastT = t; LP.idx++;
    if (LP.wait && (!LP.on || LP.idx % LP.n === 0) && t > LP.wait.t0 + 0.05) {   // a loop record starts here (an overdub on a cycle start)
      const w = LP.wait; LP.wait = null; LP.rec = Object.assign(w, { D0: t, downs: [] });
      if (!LP.on) LP.idx = 0;
      setTimeout(() => { loopUI(); status(`Recording Voice ${w.i + 1}${w.fixed ? `: ${w.fixed} bar${w.fixed > 1 ? 's' : ''}` : '. Press Finish at the bar line to end it on the nearest bar line'}.`); }, Math.max(0, (t - kit.ctx.currentTime) * 1000));
    }
    else if (LP.rec && t > LP.rec.D0 + 0.05 && LP.rec.Dend === undefined) {   // counting the take's bars: it ends on the bar line after the last
      const w = LP.rec; w.downs.push(t);
      if (w.fixed && w.downs.length >= w.fixed) { w.Dend = t; setFinish(t + TAIL); }
    }
    if (LP.on && LP.idx % LP.n === 0) { LP.cycleT = t; playCycle(kit, t, 0); }
  }
  function setFinish(at) { const A = P().kit.ctx; clearTimeout(LP.finT); LP.finT = setTimeout(() => LP.rec && LP.rec.finish(), Math.max(0, (at - A.currentTime) * 1000)); }
  // the take as one loop exactly L long, turned by the nudge
  const lcache = new WeakMap();
  function loopBuf(A, b) {
    const key = LP.L + ':' + LP.nudge, c = lcache.get(b); if (c && c.key === key) return c.out;
    const sr = b.sampleRate, n = Math.max(1, Math.round(LP.L * sr)), ns = Math.round(LP.nudge / 1000 * sr), x = b.getChannelData(0), out = A.createBuffer(1, n, sr), y = out.getChannelData(0);
    const m = Math.min(n, x.length); for (let i = 0; i < n; i++) { const j = ((i + ns) % n + n) % n; y[i] = j < m ? x[j] : 0; }
    if (x.length !== n) { const f = Math.floor(sr * 0.012); for (let i = 0; i < f && i < m; i++) { const k = i / f; const a = ((m - 1 - i - ns) % n + n) % n; y[a] *= k; } }   // a take cut short fades out
    lcache.set(b, { key, out }); return out;
  }
  function playCycle(kit, t, from) {
    const A = kit.ctx, now = A.currentTime; if (t + from < now + 0.006) from = now + 0.006 - t;   // seen late: join it where it is now
    if (from >= LP.L - 0.05) return;
    const dest = mineBus(kit);
    for (const i of [0, 1]) {
      const T = st.tr[i]; if (!T.buf || T.mute) continue;
      const nodes = [], g = A.createGain(), pan = A.createStereoPanner(); g.gain.value = T.level; pan.pan.value = T.pan; g.connect(pan); pan.connect(dest); nodes.push(g, pan);
      const end = chain(A, loopBuf(A, T.buf), g, st.mode, st.grit, t + from, nodes, { off: from, len: LP.L - from }), h = { i, nodes, end, loop: true, t: t + from };
      h.timer = setTimeout(() => release(h), (end - now + 1) * 1000); st.active.push(h);
    }
  }
  function startTicker() { if (LP.ticker) return; const T = window.OedioAudio && OedioAudio.ticker ? OedioAudio.ticker(tick, 40) : { start() { this.id = setInterval(tick, 40); }, stop() { clearInterval(this.id); } }; LP.ticker = T; T.start(); }
  function stopTicker() { if (LP.ticker) { LP.ticker.stop(); LP.ticker = null; } }
  function stopLoop() {
    LP.on = false; LP.wait = null; clearTimeout(LP.finT);
    if (LP.rec) { const r = LP.rec; LP.rec = null; if (r.R) r.R.stop().catch(() => {}); }
    st.active.filter(h => h.loop).forEach(release); stopTicker(); loopUI(); showLoop(0);
  }
  function bars(sec) { return LP.bar ? sec / LP.bar : 0; }
  // Loop it: whatever is recorded, looped from the next bar line (or now, with nothing playing)
  function loopIt() {
    if (LP.on || LP.wait || LP.rec) { stopLoop(); status('Loop stopped.'); return; }
    const takes = st.tr.filter(T => T.buf); if (!takes.length) { status('Record something first, or press Loop record.'); return; }
    const kit = P().ensureKit(), A = kit.ctx, len = Math.max(...takes.map(T => T.buf.duration)), want = +$('wr-lbars').value;
    Object.assign(LP, { idx: -1, lastT: null, synth: null, seen: A.currentTime, cycleT: null, saw: false });
    if (musicOn()) {
      LP.free = false; const d = PL().timeline.filter(e => bibOf(e.view) === 0).slice(-2);
      LP.bar = d.length === 2 && d[1].t - d[0].t > 0.3 ? d[1].t - d[0].t : tempoBar();
      const lb = st.tr.find(T => T.buf && T.loopBars); LP.n = lb && !want ? lb.loopBars : want || Math.max(1, Math.round(len / LP.bar));
    } else { LP.free = true; LP.bar = len; LP.n = 1; }
    LP.L = LP.n * LP.bar; LP.on = true; st.tr.forEach(T => { T.mute = false; });
    startTicker(); loopUI();
    status(LP.free ? `Looping your take (${len.toFixed(1)} s). With the music playing, Loop it follows its bars instead.` : `Looping ${LP.n} bar${LP.n > 1 ? 's' : ''} from the next bar line, in time with the music.${want === 0 && Math.abs(len - LP.L) > 0.3 ? ` Your take was ${bars(len).toFixed(1)} bars, so it is ${len > LP.L ? 'cut' : 'padded'} to ${LP.n}.` : ''}`);
  }
  // Loop record: from the next bar line, a whole number of bars; overdubs Voice 2 when a loop is already playing
  async function loopRecord() {
    if (LP.rec || LP.wait) { const r = LP.rec || LP.wait; if (LP.wait) { LP.wait = null; r.R && r.R.stop().catch(() => {}); loopUI(); status('Loop record cancelled.'); return; } r.stopAsked(); return; }
    if (st.rec) st.rec.finish();
    const p = PL(); if (!p) { status('Loop record follows the bars of the music, which this page does not share. Use Record, then Loop it.'); return; }
    const over = LP.on && !LP.free, i = over ? 1 : 0;
    if (!over && LP.on) stopLoop();
    if (!p.playing) { p.play(); status('Starting the music…'); }
    const kit = p.ensureKit(), A = kit.ctx, MIC = window.OedioAudio && OedioAudio.mic;
    let R; try { R = await MIC.start(A, { echoCancellation: true, noiseSuppression: true, autoGainControl: false }); }
    catch (e) { status('The microphone is not available (' + (e.name || e.message || e) + '): allow it for this site and try again.'); try { MIC.close({ getTracks: () => [] }, A); } catch (e2) {} return; }
    const t0 = A.currentTime, fixed = over ? LP.n : +$('wr-lbars').value;
    if (!over) Object.assign(LP, { idx: -1, lastT: null, synth: null, seen: A.currentTime - 0.01, free: false, cycleT: null, saw: false });
    const w = LP.wait = { R, t0, i, fixed, over };
    w.stopAsked = () => {                                  // auto length: round to the nearest whole bar, finishing that bar if it is still to come
      if (w.D0 === undefined || w.fixed) return;
      const now = A.currentTime, b = LP.bar ? Math.max(1, Math.round((now - w.D0) / LP.bar)) : 1; w.fixed = b;
      if (w.downs.length >= b) { w.Dend = w.downs[b - 1]; setFinish(w.Dend + TAIL); }   // that bar line has passed: keep up to it
      status(`Finishing at the end of bar ${b}…`); loopUI();
    };
    w.finish = () => finishLoop(w, kit);
    startTicker(); loopUI();
    status(over ? 'Voice 2 starts recording at the top of the loop. Sing along with Voice 1 (headphones keep it out of the take).' : `Get ready: recording starts on the next bar line${fixed ? ` and runs ${fixed} bar${fixed > 1 ? 's' : ''}` : '. Press Loop record again to finish at the nearest bar line'}.`);
  }
  async function finishLoop(w, kit) {
    if (LP.rec !== w) return; LP.rec = null; clearTimeout(LP.finT);
    const A = kit.ctx; let b; try { b = await w.R.stop(); } catch (e) { b = null; }
    if (!b) { status('The microphone sent no sound. Check that this site may use the microphone and try again.'); loopUI(); return; }
    const n = w.fixed, L = w.over ? LP.L : w.Dend - w.D0, sr = b.sampleRate, N = Math.max(1, Math.round(L * sr));
    LP.bar = L / n;
    // where the first bar line falls in the recording: its time after the microphone opened, plus what the singer hears late
    const lat = (A.baseLatency || 0) + (A.outputLatency || 0), s0 = Math.round((w.D0 - w.t0 + lat) * sr), x = b.getChannelData(0), y2 = b.numberOfChannels > 1 ? b.getChannelData(1) : x;
    const out = A.createBuffer(1, N, sr), o = out.getChannelData(0), at = j => (j >= 0 && j < x.length ? (x[j] + y2[j]) / 2 : 0);
    for (let k = 0; k < N; k++) o[k] = at(s0 + k);
    const tn = Math.round(TAIL * sr); for (let k = 0; k < tn && k < N; k++) o[k] += at(s0 + N + k) * (1 - k / tn);   // the last bar's ring folded onto the first
    let pk = 0; for (let k = 0; k < N; k++) pk = Math.max(pk, Math.abs(o[k]));
    if (pk < 0.01) { status('Nothing was heard in that loop. Try again, a little closer to the microphone.'); if (!LP.on) stopLoop(); else loopUI(); return; }
    const g = 0.8 / pk; for (let k = 0; k < N; k++) o[k] *= g;
    const T = st.tr[w.i]; T.raw = out; T.undo = null; T.buf = shifted(A, out, T.shift); T.loopBars = w.over ? LP.n : n; T.mute = false;
    if (w.i === 1) $('wr-undo').disabled = true; else if (st.tr[1].loopBars !== n) { const T2 = st.tr[1]; if (T2.buf && !w.over) T2.mute = true; }
    drawWave(0); drawWave(1);
    if (!w.over) {
      LP.n = n; LP.L = L; LP.on = true;
      const since = Math.round((LP.lastT - w.D0) / LP.bar); LP.idx = since; LP.cycleT = w.D0 + Math.floor(since / n) * L;
      playCycle(kit, LP.cycleT, A.currentTime + 0.03 - LP.cycleT);   // join the loop where it is now; from the next cycle on it starts on the bar line
    }
    loopUI();
    status(w.over ? `Voice 2 is in the loop. Press Harmonize to move it onto a harmony, or Loop record again to replace it.` : `Looping ${n} bar${n > 1 ? 's' : ''} in time with the music. Press Loop record again to add Voice 2 over it.${st.tr[1].mute ? ' (Voice 2 is a different length, so it sits out; press its Play to bring it in.)' : ''}`);
  }
  function loopUI() {
    const r = $('wr-lrec'), l = $('wr-loop'); if (!r) return;
    const recIdx = (LP.rec || LP.wait || {}).i;
    r.classList.toggle('on', !!(LP.rec || LP.wait));
    r.textContent = LP.wait ? 'Waiting for the bar line…' : LP.rec ? (LP.rec.fixed ? `Recording Voice ${recIdx + 1}…` : 'Finish at the bar line') : LP.on && !LP.free ? 'Loop record Voice 2' : 'Loop record';
    l.textContent = LP.on || LP.wait || LP.rec ? 'Stop loop' : 'Loop it'; l.classList.toggle('on', LP.on);
    $('wr-lbars').disabled = LP.on || !!LP.rec || !!LP.wait;
  }
  function showLoop(now) {
    const bar = $('wr-lprog'), info = $('wr-linfo'); if (!bar) return;
    let f = 0, txt = '';
    if (LP.rec && LP.rec.D0 !== undefined && LP.bar) { const b = (now - LP.rec.D0) / LP.bar, n = LP.rec.fixed; f = n ? Math.min(1, b / n) : b % 1; txt = `Recording · bar ${Math.min(Math.floor(b) + 1, n || 99)}${n ? ' of ' + n : ''}`; bar.dataset.rec = '1'; }
    else if (LP.wait) { f = LP.lastT && LP.bar ? Math.min(1, Math.max(0, (now - LP.lastT) / LP.bar)) : 0; txt = 'Count-in'; bar.dataset.rec = '1'; }
    else if (LP.on && LP.cycleT !== null && LP.L) { f = Math.min(1, Math.max(0, (now - LP.cycleT) / LP.L)); txt = `${LP.free ? 'Looping' : LP.n + ' bar' + (LP.n > 1 ? 's' : '')}${LP.bar && !LP.free ? ' · bar ' + Math.min(LP.n, Math.floor(f * LP.n) + 1) : ''}`; delete bar.dataset.rec; }
    else delete bar.dataset.rec;
    bar.firstElementChild.style.width = (f * 100).toFixed(1) + '%'; info.textContent = txt;
  }

  // called by the score at every step: the takes come back on the downbeat every 4 or 8 bars
  function onStep(r, t, d, kit) {
    // a bar starts where the engine says (beat or beatInBar 0); an engine that does not count bars gets one every two seconds
    const v = r.view, b = v ? (v.beatInBar !== undefined ? v.beatInBar : v.beat) : undefined;
    if (b !== undefined && b !== null) { if (b !== 0) return; } else { if (st.lastDown !== undefined && t - st.lastDown < 2 && t >= st.lastDown) return; }
    st.lastDown = t;
    st.downs++;
    if (st.tr.some(T => T.buf) && st.every && st.downs > 1 && (st.downs - 1) % st.every === 0) voice(kit, t);
  }

  window.addEventListener('DOMContentLoaded', () => {
    const card = document.querySelector('.wr-card'); if (!card) return;
    const modes = [...document.querySelectorAll('input[name=wr-mode]')].map(i => i.value), first = document.querySelector('input[name=wr-mode]:checked');
    st.mode = first ? first.value : modes[0];
    const glab = (card.dataset.grit || 'light|heavy|wrecked').split('|');
    for (const i of [0, 1]) {
      const v = i + 1, T = st.tr[i]; T.pan = +$('wr-pan' + v).value;
      $('wr-rec' + v).addEventListener('click', () => record(i));
      $('wr-stop' + v).addEventListener('click', () => { stopTrack(i); if (LP.on) { T.mute = true; status(`Voice ${v} sits out of the loop. Press its Play to bring it back.`); } else status(`Voice ${v} stopped.`); });
      $('wr-solo' + v).addEventListener('click', () => { if (!T.buf) { status(`Voice ${v} is empty.`); return; } if (LP.on) { if (T.mute) { T.mute = false; status(`Voice ${v} is back in the loop from the next cycle.`); } return; } playNow(i); });
      $('wr-clear' + v).addEventListener('click', () => { T.raw = T.buf = null; T.undo = null; T.loopBars = 0; stopTrack(i); if (i === 1) $('wr-undo').disabled = true; drawWave(0); drawWave(1); if (LP.on && !st.tr.some(x => x.buf)) stopLoop(); status(`Voice ${v} cleared.`); });
      $('wr-shift' + v).addEventListener('change', e => { T.shift = +e.target.value; if (T.raw) { status(`Moving Voice ${v} ${T.shift > 0 ? 'up' : 'down'} ${Math.abs(T.shift)} semitones…`); setTimeout(() => { T.buf = shifted(P().ensureKit().ctx, T.raw, T.shift); drawWave(i); status(`Voice ${v} is ${T.shift ? (T.shift > 0 ? '+' : '') + T.shift + ' semitones' : 'at its own pitch'}, same timing.`); }, 20); } });
      $('wr-lvl' + v).addEventListener('input', e => { T.level = +e.target.value; });
      $('wr-pan' + v).addEventListener('input', e => { T.pan = +e.target.value; });
    }
    $('wr-play').addEventListener('click', () => playNow());
    $('wr-stop').addEventListener('click', () => { stopAll(); status('Stopped.'); });
    $('wr-save').addEventListener('click', download);
    $('wr-harm').addEventListener('click', () => harmonize().catch(e => status('Harmonize failed: ' + e.message)));
    $('wr-undo').addEventListener('click', undo);
    $('wr-clone').addEventListener('click', clone);
    document.querySelectorAll('input[name=wr-mode]').forEach(i => i.addEventListener('change', () => { if (i.checked) st.mode = i.value; }));
    const gr = $('wr-grit'), gro = $('wr-grit-out'), fmt = v => glab[v < 0.34 ? 0 : v < 0.67 ? 1 : 2];
    gr.addEventListener('input', () => { st.grit = +gr.value; gro.textContent = fmt(st.grit); }); gro.textContent = fmt(st.grit);
    $('wr-lrec').addEventListener('click', () => loopRecord().catch(e => status('Loop record failed: ' + e.message)));
    $('wr-loop').addEventListener('click', loopIt);
    $('wr-nudge').addEventListener('input', e => { LP.nudge = +e.target.value; $('wr-nudge-out').textContent = (LP.nudge > 0 ? '+' : '') + LP.nudge + ' ms'; });
    $('wr-every').addEventListener('change', e => { st.every = +e.target.value; st.downs = 0; });
    $('wr-vol').addEventListener('input', e => { const k = P() && P().kit; if (k && k.bus.mine) k.bus.mine.gain.setTargetAtTime(+e.target.value, k.ctx.currentTime, 0.05); });
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { $('wr-rec1').disabled = $('wr-rec2').disabled = true; status('This browser cannot record from the microphone.'); }
    if (window.OedioExplain) window.OedioExplain.addAll({
      '#wr-rec1': ['Record', `Records up to ${MAXSEC} seconds from your microphone (the browser asks permission the first time). Press again to stop. Silence is trimmed and the level evened out.`],
      '#wr-rec2': ['Record Voice 2', 'Records a second voice. Tick "Hear Voice 1" to sing along with the first. Wear headphones.'],
      '#wr-shift1': ['Pitch', 'Moves the voice up or down without changing its speed. 12 is an octave.'],
      '#wr-stop': ['Stop', 'Silences every voice that is playing, including any brought back by "In the song".'],
      '#wr-harm': ['Harmonize', 'Makes the two voices sing in harmony. Fit Voice 2 to Voice 1 adjusts your second recording. The other choices make a new second voice from the first. It works on singing, not speech.'],
      '#wr-undo': ['Undo', 'Puts Voice 2 back as it was before the last Harmonize or Clone.'],
      '#wr-clone': ['Clone', 'Makes a second copy of your voice, slightly different, so it sounds like you sang it twice.'],
      '#wr-stop1': ['Stop', 'Stops this voice only.'],
      '#wr-modes': ['Treatment', modes.map(m => INFO[m]).join('\n\n')],
      '#wr-grit-lab': ['Grit', `How hard the treatment is driven: from ${glab[0]} to ${glab[2]}.`],
      '#wr-every': ['In the song', 'Brings your voices back every 4 or 8 bars, so they become part of the song.'],
      '#wr-lrec': ['Loop record', 'Starts the music if needed, waits for the next bar line, then records. Your take repeats in time with the music from the next bar on. Press it again while the loop plays to sing Voice 2 over it.'],
      '#wr-loop': ['Loop it', 'Repeats what you recorded, starting on the next bar line, in time with the music. Press again to stop.'],
      '#wr-lbars-lab': ['Loop length', 'How many bars the loop lasts. "Fit" rounds your take to the nearest whole bar, or finishes Loop record at the bar line nearest to when you press it again.'],
      '#wr-nudge-lab': ['Nudge', 'If the loop sounds a little early or late against the beat, slide it here. Microphones and speakers add a short delay that differs from one device to another.'],
      '#wr-vol-lab': ['Voice level', 'How loud both voices are, against the band. Each voice also has its own level and pan.'],
    });
  });
  window.VoiceStudio = { onStep, state: st, loop: LP, loopIt, loopRecord, stopLoop, voice, render, chain, harmonize, pitchTrack, notesOf, psola, stopAll, stopTrack, clone };
})();
