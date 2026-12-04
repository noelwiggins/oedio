/* Voice recorder for the algo tabs: your own voice, recorded at the microphone and treated the way the artist's was.
   Up to twelve seconds, trimmed of silence. Each tab offers its own treatments (the card's data-modes); all are built
   from Web Audio nodes on any BaseAudioContext, so the same chain plays live and renders the download offline.
   AlgoWaits: Gravel, Bullet mic, 78 rpm. AlgoHorse: AM radio, Fuzz mic, Whisper double, Slowed tape. Every tab: Plain.
   Grit sets how hard a treatment is driven. The take can be played now, brought back by itself on the downbeat every
   4 or 8 bars, and downloaded as a WAV with the treatment printed in. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const P = () => window.ProcPlayer;
  const st = { rec: null, buf: null, mode: 'plain', grit: 0.6, every: 0, downs: 0 };

  const INFO = {
    gravel: 'Gravel: the late Tom Waits roar. An uneven overdrive with the chest and the bark lifted, and the loudness shaken by a low, irregular rattle, which is what makes a voice sound rough rather than just loud.',
    bullet: 'Bullet mic: a harmonica microphone into a small overdriven amplifier, the sound of Waits\'s junkyard records: thin, boxy and clipped.',
    shellac: '78 rpm: an old shellac record or field recording: a narrow band, the speed wavering, hiss and crackle.',
    radio: 'AM radio: the voice as if from a cheap radio between stations, as Mark Linkous often placed it: the middle of the band only, a little overdriven, the tuning drifting, static underneath and the signal fading in and out.',
    fuzz: 'Fuzz mic: sung straight into a distortion pedal and a small amplifier, the shouted, blown-out voice of Sparklehorse\'s loud songs.',
    double: 'Whisper double: a hushed, breathy voice sung twice, the second take a hair late and a few cents off, spread left and right, with a short tape slapback: the close, doubled whisper of the quiet songs.',
    slowed: 'Slowed tape: the take played back on a four-track slowed down, so it comes out lower, darker and a little drunk on the wavering tape speed.',
    plain: 'Plain: as recorded.',
  };
  const LABEL = { gravel: 'gravel', bullet: 'bullet mic', shellac: '78 rpm record', radio: 'AM radio', fuzz: 'fuzz mic', double: 'whisper double', slowed: 'slowed tape', plain: 'plain take' };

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
  function chain(A, buf, dest, mode, grit, t, nodes) {
    const keep = n => (nodes.push(n), n), B = bufs(A);
    const bq = (type, f, q, g) => { const b = keep(A.createBiquadFilter()); b.type = type; b.frequency.value = f; if (q !== undefined) b.Q.value = q; if (g !== undefined) b.gain.value = g; return b; };
    const gain = v => { const g = keep(A.createGain()); g.gain.value = v; return g; };
    const shaper = (k, asym) => { const s = keep(A.createWaveShaper()); s.curve = curve(k, asym); s.oversample = '4x'; return s; };
    const series = (...xs) => { for (let i = 0; i < xs.length - 1; i++) xs[i].connect(xs[i + 1]); return xs[xs.length - 1]; };
    const source = (rate, at) => { const s = keep(A.createBufferSource()); s.buffer = buf; s.playbackRate.value = rate || 1; s.start(at === undefined ? t : at); return s; };
    const rate = mode === 'slowed' ? 0.86 - 0.1 * grit : 1, end = t + buf.duration / rate + 0.5;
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
    } else if (mode === 'fuzz') {
      // into a distortion pedal and a small amplifier
      const pre = gain(4 + 18 * grit), sh = shaper(6 + 22 * grit, 0.12), tone = bq('lowpass', 3400 - 900 * grit, 0.9), mid = bq('peaking', 1150, 1.1, 5), lo = bq('highpass', 180, 0.8), out = gain(0.13);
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

  // ── the voice's own bus: into the mix (and so into the audio recording) and the reverb ──
  function mineBus(kit) {
    if (kit.bus.mine) return kit.bus.mine;
    const A = kit.ctx, g = A.createGain(), pan = A.createStereoPanner(), sd = A.createGain();
    g.gain.value = +$('wr-vol').value; pan.pan.value = 0.05; sd.gain.value = 0.22; g.connect(pan); pan.connect(kit.out); pan.connect(sd); sd.connect(kit.verbIn);
    kit.bus.mine = g; kit.send.mine = sd;
    return g;
  }
  function voice(kit, t) {
    if (!st.buf) return;
    const A = kit.ctx, nodes = [], end = chain(A, st.buf, mineBus(kit), st.mode, st.grit, t, nodes);
    nodes.forEach(n => { if (n instanceof AudioBufferSourceNode && !n.loop) try { n.stop(end); } catch (e) {} });
    setTimeout(() => nodes.forEach(n => { try { n.disconnect(); } catch (e) {} }), (end - A.currentTime + 1) * 1000);
  }
  // the take with its treatment printed in, rendered offline (for the download, and for tests)
  async function render(mode, grit) {
    if (!st.buf) return null;
    const m = mode || st.mode, sr = st.buf.sampleRate, len = Math.ceil((st.buf.duration / (m === 'slowed' ? 0.76 : 1) + 0.6) * sr), A = new OfflineAudioContext(2, len, sr);
    chain(A, st.buf, A.destination, m, grit === undefined ? st.grit : grit, 0, []);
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

  // ── recording ──
  function status(t) { $('wr-status').textContent = t; }
  async function record() {
    if (st.rec) { st.rec.stop(); return; }
    const kit = P().ensureKit();
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } }); }
    catch (e) { status('The microphone is not available: allow it for this site and try again.'); return; }
    const parts = [], r = new MediaRecorder(stream); st.rec = r;
    r.ondataavailable = e => parts.push(e.data);
    r.onstop = async () => {
      stream.getTracks().forEach(t => t.stop()); st.rec = null; $('wr-rec').textContent = 'Record'; $('wr-rec').classList.remove('on'); clearTimeout(st.cut);
      try { st.buf = trim(kit.ctx, await kit.ctx.decodeAudioData(await new Blob(parts).arrayBuffer())); }
      catch (e) { status('That recording could not be read. Try again.'); return; }
      if (!st.buf) { status('Nothing was heard. Try again, a little closer to the microphone.'); return; }
      drawWave(); status(`Recorded ${st.buf.duration.toFixed(1)} s. Press Play to hear it through the ${LABEL[st.mode]}.`);
    };
    r.start(); $('wr-rec').textContent = 'Stop'; $('wr-rec').classList.add('on'); status('Recording… (up to 12 seconds). Sing or speak close to the microphone.');
    st.cut = setTimeout(() => st.rec && st.rec.stop(), 12000);
  }
  function trim(A, b) {                                   // cut the silence at both ends, fold to mono, even out the level
    const x = b.getChannelData(0), y = b.numberOfChannels > 1 ? b.getChannelData(1) : x, n = x.length, sr = b.sampleRate;
    let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(x[i] + y[i]) / 2);
    if (peak < 0.01) return null;
    const th = peak * 0.06; let a = 0, z = n - 1; while (a < n && Math.abs(x[a]) < th) a++; while (z > a && Math.abs(x[z]) < th) z--;
    a = Math.max(0, a - Math.floor(sr * 0.03)); z = Math.min(n - 1, z + Math.floor(sr * 0.1));
    const out = A.createBuffer(1, z - a + 1, sr), o = out.getChannelData(0), k = 0.8 / peak;
    for (let i = a; i <= z; i++) { const f = Math.min(1, (i - a) / (sr * 0.005), (z - i) / (sr * 0.02)); o[i - a] = (x[i] + y[i]) / 2 * k * f; }
    return out;
  }
  function drawWave() {
    const c = $('wr-wave'), r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); c.width = r.width * dpr; c.height = r.height * dpr;
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); if (!st.buf) return;
    const d = st.buf.getChannelData(0), W = c.width, H = c.height, step = Math.max(1, Math.floor(d.length / W));
    g.fillStyle = getComputedStyle(c).color;
    for (let x = 0; x < W; x++) { let mx = 0; for (let i = x * step; i < (x + 1) * step && i < d.length; i++) mx = Math.max(mx, Math.abs(d[i])); const h = Math.max(1, mx * H * 0.9); g.fillRect(x, (H - h) / 2, 1, h); }
  }
  function playNow() { if (!st.buf) { status('Nothing recorded yet.'); return; } const kit = P().ensureKit(); voice(kit, kit.ctx.currentTime + 0.05); }
  async function download() {
    if (!st.buf) { status('Nothing recorded yet.'); return; }
    const b = await render(), a = document.createElement('a'); a.href = URL.createObjectURL(wav(b)); a.download = `${(P() && P().cfg && P().cfg.name) || 'algo'}-voice-${st.mode}.wav`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  // called by the score at every step: the take comes back on the downbeat every 4 or 8 bars
  function onStep(r, t, d, kit) {
    if (!r.view || r.view.beat !== 0) return;
    st.downs++;
    if (st.buf && st.every && st.downs > 1 && (st.downs - 1) % st.every === 0) voice(kit, t);
  }

  window.addEventListener('DOMContentLoaded', () => {
    const card = document.querySelector('.wr-card'); if (!card) return;
    const modes = [...document.querySelectorAll('input[name=wr-mode]')].map(i => i.value), first = document.querySelector('input[name=wr-mode]:checked');
    st.mode = first ? first.value : modes[0];
    const glab = (card.dataset.grit || 'light|heavy|wrecked').split('|');
    $('wr-rec').addEventListener('click', record);
    $('wr-play').addEventListener('click', playNow);
    $('wr-save').addEventListener('click', download);
    $('wr-clear').addEventListener('click', () => { st.buf = null; drawWave(); status('No recording.'); });
    document.querySelectorAll('input[name=wr-mode]').forEach(i => i.addEventListener('change', () => { if (i.checked) st.mode = i.value; }));
    const gr = $('wr-grit'), gro = $('wr-grit-out'), fmt = v => glab[v < 0.34 ? 0 : v < 0.67 ? 1 : 2];
    gr.addEventListener('input', () => { st.grit = +gr.value; gro.textContent = fmt(st.grit); }); gro.textContent = fmt(st.grit);
    $('wr-every').addEventListener('change', e => { st.every = +e.target.value; st.downs = 0; });
    $('wr-vol').addEventListener('input', e => { const k = P() && P().kit; if (k && k.bus.mine) k.bus.mine.gain.setTargetAtTime(+e.target.value, k.ctx.currentTime, 0.05); });
    if (!navigator.mediaDevices || !window.MediaRecorder) { $('wr-rec').disabled = true; status('This browser cannot record from the microphone.'); }
    if (window.OedioExplain) window.OedioExplain.addAll({
      '#wr-rec': ['Record', 'Records up to twelve seconds from your microphone (the browser asks permission the first time). Silence is trimmed from both ends and the level evened out. Press again to stop early.'],
      '#wr-play': ['Play', 'Plays your take now, through the treatment chosen below, over whatever the band is playing.'],
      '#wr-save': ['Download', 'Saves your take as a WAV file with the treatment and grit printed in.'],
      '#wr-modes': ['Treatment', modes.map(m => INFO[m]).join('\n\n')],
      '#wr-grit-lab': ['Grit', `How hard the treatment is driven: from ${glab[0]} to ${glab[2]}.`],
      '#wr-every': ['In the song', 'Brings your take back by itself on the first beat of every 4th or 8th bar, so it becomes part of the song.'],
      '#wr-vol-lab': ['Voice level', 'How loud your take is, against the band.'],
    });
  });
  window.VoiceStudio = { onStep, state: st, voice, render, chain };
})();
