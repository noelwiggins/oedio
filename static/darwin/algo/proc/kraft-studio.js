/* AlgoKraft studio: a synth keyboard and a voice recorder that play along with the running track.
   · Keyboard: two octaves on screen (mouse, touch, several fingers) and on the computer keys (A W S E D … K, Z/X for
     octaves). Plays the track's own circuits (bass, lead, string machine, sequencer) or your recorded voice, through
     the same mixer and tape echo. "In key" moves a wrong note to the nearest note of the track's scale; "On the beat"
     holds a note back to the next sixteenth of the drum machine. Notes go into the audio recording and the MIDI file.
   · Voice recorder: up to eight seconds from the microphone, trimmed of silence. Heard three ways: through a vocoder
     (the voice shapes a chord of the track's synths, the robot voice Kraftwerk made famous), as a robot (ring
     modulated and narrowed, like a speaking toy), or plain. It can come back in the track every 4 or 8 bars, on the
     downbeat, singing the chord in force. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const P = () => window.ProcPlayer;
  const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const KEYS = 'awsedftgyhujkolp;'.split('');             // C … E an octave and a bit up, piano-style on the home row
  const st = { voice: 'lead', oct: 0, inkey: false, beat: false, rec: null, buf: null, mode: 'vocoder', every: 0, held: new Map(), mine: null };

  // ── the track's key and scale, and the time of the next sixteenth ──
  function scale() {
    const S = P() && P().score && P().score.st; if (!S || S.key === undefined) return null;
    return { root: S.key % 12, steps: S.piece === 'tee' ? MINOR : MAJOR };
  }
  function snap(m) {
    const sc = scale(); if (!st.inkey || !sc) return m;
    for (let k = 0; k < 7; k++) for (const d of [0, -1, 1]) { const x = m + d * k; if (sc.steps.includes(((x - sc.root) % 12 + 12) % 12)) return x; }
    return m;
  }
  function when(kit) {
    const now = kit.ctx.currentTime + 0.005, tl = P().timeline;
    if (!st.beat || !P().playing || !tl.length) return now;
    let e = tl[tl.length - 1]; for (let i = tl.length - 1; i >= 0; i--) if (tl[i].t <= now) { e = tl[i]; break; }
    return e.t + Math.ceil((now - e.t) / e.d) * e.d;
  }
  function chordNow() {
    const tl = P() && P().timeline, now = P() && P().kit ? P().kit.ctx.currentTime : 0;
    let v = null; if (tl) for (let i = tl.length - 1; i >= 0; i--) if (tl[i].t <= now) { v = tl[i].view; break; }
    return v && v.chord ? v.chord : [0, 4, 7];
  }

  // ── the voice's own bus: into the mix, the reverb and (if on) an echo ──
  function mineBus(kit) {
    if (kit.bus.mine) return kit.bus.mine;
    const A = kit.ctx, g = A.createGain(), pan = A.createStereoPanner(), sd = A.createGain();
    g.gain.value = +$('ks-voice-vol').value; pan.pan.value = 0.1; sd.gain.value = 0.35; g.connect(pan); pan.connect(kit.out); pan.connect(sd); sd.connect(kit.verbIn);
    kit.bus.mine = g; kit.send.mine = sd;
    return g;
  }

  // ── keyboard ──
  function noteOn(m0, id) {
    const pl = P(); if (!pl) return;
    const kit = pl.ensureKit(), m = snap(m0 + 12 * st.oct), t = when(kit), vel = 0.8;
    if (st.held.has(id)) noteOff(id);
    let h = null, inst = st.voice;
    if (inst === 'mine') {
      if (!st.buf) { status('Record your voice first, then play it from the keys.'); return; }
      const A = kit.ctx, src = A.createBufferSource(), g = A.createGain(); src.buffer = st.buf; src.playbackRate.value = Math.pow(2, (m - 60) / 12);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.01); src.connect(g); g.connect(mineBus(kit)); src.start(t);
      src.onended = () => { try { src.disconnect(); g.disconnect(); } catch (e) {} };
      h = { g, oscs: [src], rel: 0.06 };
    } else {
      const I = window.Proc.INSTRUMENTS[inst], nodes = [];
      h = kit.synth(I, inst, m, 30, vel, t, kit.bus[inst], nodes);
    }
    st.held.set(id, { h, m, m0, t, inst, kit });
    light(m0, true);
  }
  function noteOff(id) {
    const n = st.held.get(id); if (!n) return; st.held.delete(id);
    const now = n.kit.ctx.currentTime, wait = Math.max(0, n.t + 0.03 - now);
    setTimeout(() => n.kit.release(n.h), wait * 1000);
    const pl = P(); if (pl.start0 !== null && n.inst !== 'mine') pl.noteLog.push([+(n.t - pl.start0).toFixed(4), n.inst, n.m, +Math.max(0.05, now - n.t).toFixed(4), 0.8]);
    light(n.m0, false);
  }
  function light(m, on) { const k = document.querySelector(`#ks-keys [data-m="${m}"]`); if (k) k.classList.toggle('down', on); }
  function build() {
    const box = $('ks-keys'), whites = [0, 2, 4, 5, 7, 9, 11], lo = 48, hi = 72;
    let wi = 0; const nW = [...Array(hi - lo + 1).keys()].filter(i => whites.includes((lo + i) % 12)).length;
    for (let m = lo; m <= hi; m++) {
      const pc = m % 12, black = !whites.includes(pc), k = document.createElement('div');
      k.className = 'ks-key ' + (black ? 'black' : 'white'); k.dataset.m = m; k.setAttribute('role', 'button'); k.setAttribute('aria-label', NAMES[pc] + (Math.floor(m / 12) - 1));
      if (black) { k.style.left = `calc(${(wi / nW) * 100}% - ${100 / nW * 0.32}%)`; k.style.width = `${100 / nW * 0.64}%`; }
      else { k.style.left = `${(wi / nW) * 100}%`; k.style.width = `${100 / nW}%`; wi++; }
      const kb = KEYS[m - lo]; if (kb && !black) k.innerHTML = `<span>${kb.toUpperCase()}</span>`;
      box.appendChild(k);
    }
    // pointers: each finger its own note; sliding across the keys plays them in turn
    const down = new Map();
    const at = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest('.ks-key'); };
    box.addEventListener('pointerdown', e => { e.preventDefault(); const k = at(e); if (!k) return; box.setPointerCapture(e.pointerId); down.set(e.pointerId, +k.dataset.m); noteOn(+k.dataset.m, 'p' + e.pointerId); });
    box.addEventListener('pointermove', e => { if (!down.has(e.pointerId)) return; const k = at(e); if (!k || +k.dataset.m === down.get(e.pointerId)) return; noteOff('p' + e.pointerId); down.set(e.pointerId, +k.dataset.m); noteOn(+k.dataset.m, 'p' + e.pointerId); });
    const up = e => { if (!down.has(e.pointerId)) return; down.delete(e.pointerId); noteOff('p' + e.pointerId); };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('contextmenu', e => e.preventDefault());
    // the computer keyboard
    document.addEventListener('keydown', e => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || /input|select|textarea/i.test(document.activeElement && document.activeElement.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' || k === 'x') { st.oct = Math.max(-2, Math.min(2, st.oct + (k === 'x' ? 1 : -1))); $('ks-oct').textContent = fmtOct(); return; }
      const i = KEYS.indexOf(k); if (i < 0) return; e.preventDefault(); noteOn(lo + i, 'k' + k);
    });
    document.addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (KEYS.includes(k)) noteOff('k' + k); });
    window.addEventListener('blur', () => [...st.held.keys()].forEach(noteOff));
    setInterval(shade, 500);
  }
  function shade() {                                     // the track's scale shown on the keys
    const sc = scale();
    document.querySelectorAll('#ks-keys .ks-key').forEach(k => { const pc = (+k.dataset.m) % 12; k.classList.toggle('inkey', !!sc && sc.steps.includes(((pc - sc.root) % 12 + 12) % 12)); k.classList.toggle('root', !!sc && pc === sc.root); });
    const S = P() && P().score && P().score.st; $('ks-key').textContent = S && S.key !== undefined ? `Track key: ${NAMES[S.key % 12]} ${S.piece === 'tee' ? 'minor' : 'major'}` : '';
  }
  const fmtOct = () => st.oct === 0 ? 'C3–C5' : `C${3 + st.oct}–C${5 + st.oct}`;

  // ── voice recorder ──
  function status(t) { $('ks-rec-status').textContent = t; }
  async function record() {
    const pl = P(), kit = pl.ensureKit();
    if (st.rec) { st.rec.stop(); return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { status('The microphone is not available: allow it for this site and try again.'); return; }
    const parts = [], r = new MediaRecorder(stream); st.rec = r;
    r.ondataavailable = e => parts.push(e.data);
    r.onstop = async () => {
      stream.getTracks().forEach(t => t.stop()); st.rec = null; $('ks-rec').textContent = 'Record'; $('ks-rec').classList.remove('on'); clearTimeout(st.cut);
      try { st.buf = trim(kit, await kit.ctx.decodeAudioData(await new Blob(parts).arrayBuffer())); }
      catch (e) { status('That recording could not be read. Try again.'); return; }
      if (!st.buf) { status('Nothing was heard. Try again, a little closer to the microphone.'); return; }
      drawWave(); status(`Recorded ${st.buf.duration.toFixed(1)} s. Press Play to hear it, or choose "Your voice" on the keyboard.`);
    };
    r.start(); $('ks-rec').textContent = 'Stop'; $('ks-rec').classList.add('on'); status('Recording… (up to 8 seconds)');
    st.cut = setTimeout(() => st.rec && st.rec.stop(), 8000);
  }
  function trim(kit, b) {                                // cut the silence at both ends, fold to mono, even out the level
    const x = b.getChannelData(0), y = b.numberOfChannels > 1 ? b.getChannelData(1) : x, n = x.length, sr = b.sampleRate;
    let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(x[i] + y[i]) / 2);
    if (peak < 0.01) return null;
    const th = peak * 0.06; let a = 0, z = n - 1; while (a < n && Math.abs(x[a]) < th) a++; while (z > a && Math.abs(x[z]) < th) z--;
    a = Math.max(0, a - Math.floor(sr * 0.03)); z = Math.min(n - 1, z + Math.floor(sr * 0.08));
    const out = kit.ctx.createBuffer(1, z - a + 1, sr), o = out.getChannelData(0), k = 0.8 / peak;
    for (let i = a; i <= z; i++) { const f = Math.min(1, (i - a) / (sr * 0.005), (z - i) / (sr * 0.02)); o[i - a] = (x[i] + y[i]) / 2 * k * f; }
    return out;
  }
  function drawWave() {
    const c = $('ks-wave'), r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); c.width = r.width * dpr; c.height = r.height * dpr;
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); if (!st.buf) return;
    const d = st.buf.getChannelData(0), W = c.width, H = c.height, step = Math.max(1, Math.floor(d.length / W));
    g.fillStyle = getComputedStyle(c).color;
    for (let x = 0; x < W; x++) { let mx = 0; for (let i = x * step; i < (x + 1) * step && i < d.length; i++) mx = Math.max(mx, Math.abs(d[i])); const h = Math.max(1, mx * H * 0.9); g.fillRect(x, (H - h) / 2, 1, h); }
  }
  // the voice, played at time t, through the chosen treatment; pcs: the chord to sing (pitch classes)
  function voice(kit, t, pcs, root) {
    if (!st.buf) return;
    const A = kit.ctx, dest = mineBus(kit), src = A.createBufferSource(), nodes = [src], L = st.buf.duration; src.buffer = st.buf;
    const end = t + L + 0.6, keep = n => (nodes.push(n), n);
    if (st.mode === 'plain') { src.connect(dest); }
    else if (st.mode === 'robot') {                       // ring modulated at a low buzz and narrowed, like a talking toy
      const ring = keep(A.createGain()); ring.gain.value = 0; const o = keep(A.createOscillator()); o.type = 'square'; o.frequency.value = 55 + 5 * (root % 6);
      const og = keep(A.createGain()); og.gain.value = 1; o.connect(og); og.connect(ring.gain);
      const bp = keep(A.createBiquadFilter()); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.7; const mk = keep(A.createGain()); mk.gain.value = 2.3;
      src.connect(ring); ring.connect(bp); bp.connect(mk); mk.connect(dest); o.start(t); o.stop(end);
    } else {                                              // vocoder: sixteen bands; the voice's level in each opens the same band of a synth chord
      const carrier = keep(A.createGain()); carrier.gain.value = 0.32;
      const notes = [36 + root, ...pcs.map(pc => 48 + pc), ...pcs.map(pc => 60 + pc)];
      for (const m of notes) { const o = keep(A.createOscillator()); o.type = 'sawtooth'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); o.detune.value = (Math.random() - 0.5) * 8; o.connect(carrier); o.start(t); o.stop(end); }
      const hiss = keep(A.createBufferSource()); hiss.buffer = kit.noiseBuf(); hiss.loop = true; const hg = keep(A.createGain()); hg.gain.value = 0.08; hiss.connect(hg); hg.connect(carrier); hiss.start(t); hiss.stop(end);
      const rect = new Float32Array(1024); for (let i = 0; i < 1024; i++) rect[i] = Math.abs(i / 511.5 - 1);
      const out = keep(A.createGain()); out.gain.value = 6; out.connect(dest);
      const lo = 140, hi = 7000, N = 16;
      for (let b = 0; b < N; b++) {
        const f = lo * Math.pow(hi / lo, b / (N - 1)), Q = 5;
        const mb = keep(A.createBiquadFilter()); mb.type = 'bandpass'; mb.frequency.value = f; mb.Q.value = Q;
        const ws = keep(A.createWaveShaper()); ws.curve = rect;
        const env = keep(A.createBiquadFilter()); env.type = 'lowpass'; env.frequency.value = 28;
        const cb = keep(A.createBiquadFilter()); cb.type = 'bandpass'; cb.frequency.value = f; cb.Q.value = Q;
        const vca = keep(A.createGain()); vca.gain.value = 0;
        src.connect(mb); mb.connect(ws); ws.connect(env); env.connect(vca.gain); carrier.connect(cb); cb.connect(vca); vca.connect(out);
      }
      const sib = keep(A.createBiquadFilter()); sib.type = 'highpass'; sib.frequency.value = 5500; const sg = keep(A.createGain()); sg.gain.value = 0.35; src.connect(sib); sib.connect(sg); sg.connect(dest);
    }
    src.start(t); src.stop(end);
    setTimeout(() => nodes.forEach(n => { try { n.disconnect(); } catch (e) {} }), (end - A.currentTime + 1) * 1000);
  }
  function playNow() {
    if (!st.buf) { status('Nothing recorded yet.'); return; }
    const kit = P().ensureKit(), sc = scale();
    voice(kit, kit.ctx.currentTime + 0.05, chordNow(), sc ? sc.root : 0);
  }
  // called by the score at every sixteenth: the voice comes back on the downbeat every 4 or 8 bars
  function onStep(r, t, d, kit) {
    if (!st.buf || !st.every || !r.view) return;
    const pos = r.view.pos, bar = r.view.bar;
    if (pos === 0 && bar > 0 && bar % st.every === 0) voice(kit, t, r.view.chord || [0, 4, 7], (P().score.st.key || 0) % 12);
  }

  window.addEventListener('DOMContentLoaded', () => {
    if (!$('ks-keys')) return;
    build();
    $('ks-voice').addEventListener('change', e => { st.voice = e.target.value; });
    $('ks-oct-down').addEventListener('click', () => { st.oct = Math.max(-2, st.oct - 1); $('ks-oct').textContent = fmtOct(); });
    $('ks-oct-up').addEventListener('click', () => { st.oct = Math.min(2, st.oct + 1); $('ks-oct').textContent = fmtOct(); });
    $('ks-inkey').addEventListener('change', e => { st.inkey = e.target.checked; });
    $('ks-beat').addEventListener('change', e => { st.beat = e.target.checked; });
    $('ks-rec').addEventListener('click', record);
    $('ks-play').addEventListener('click', playNow);
    $('ks-clear').addEventListener('click', () => { st.buf = null; drawWave(); status('No recording.'); });
    document.querySelectorAll('input[name=ks-mode]').forEach(i => i.addEventListener('change', () => { if (i.checked) st.mode = i.value; }));
    $('ks-every').addEventListener('change', e => { st.every = +e.target.value; });
    $('ks-voice-vol').addEventListener('input', e => { const k = P() && P().kit; if (k && k.bus.mine) k.bus.mine.gain.setTargetAtTime(+e.target.value, k.ctx.currentTime, 0.05); });
    $('ks-oct').textContent = fmtOct(); shade();
    if (!navigator.mediaDevices || !window.MediaRecorder) { $('ks-rec').disabled = true; status('This browser cannot record from the microphone.'); }
    if (window.OedioExplain) window.OedioExplain.addAll({
      '#ks-voice': ['Keyboard sound', 'Which sound the keys play: the track\'s own bass synth, lead synth, string machine or sequencer (through the same mixer faders and tape echo as the track), or your recorded voice, pitched by the keys (middle C plays it as recorded).'],
      '#ks-oct-up': ['Octave', 'Moves the keyboard down or up an octave (also Z and X on the computer keyboard).'],
      '#ks-inkey-lab': ['In key', 'Moves any note outside the track\'s scale to the nearest note inside it, so nothing you play clashes. The track\'s scale is shaded on the keys, its key note marked.'],
      '#ks-beat-lab': ['On the beat', 'Holds each note back to the next sixteenth of the drum machine, so what you play lands in time with the track, the way a sequencer would play it. Only while the track is playing.'],
      '#ks-keys': ['Keyboard', 'Two octaves. Tap or click the keys, slide across them, or use several fingers at once. On a computer, the letters on the white keys play them (A W S E D F T G Y H U J K for one octave, with the black keys on the row above). What you play is in the audio recording and the MIDI file.'],
      '#ks-rec': ['Record', 'Records up to eight seconds from your microphone (the browser asks permission the first time). Silence is trimmed from both ends and the level evened out. Press again to stop early.'],
      '#ks-play': ['Play the voice', 'Plays your recording now, through the treatment chosen below, singing the chord the track is on.'],
      '#ks-modes': ['Treatment', 'Vocoder: your voice shapes a chord of synthesizers in sixteen bands, the robot voice heard on Kraftwerk\'s records; it sings the track\'s current chord. Robot: ring modulated and narrowed, like a talking toy. Plain: as recorded.'],
      '#ks-every': ['In the track', 'Brings your recording back by itself on the first beat of every 4th or 8th bar, through the chosen treatment and on the chord in force, so it becomes part of the track.'],
      '#ks-voice-vol-lab': ['Voice level', 'How loud your recording is, on the keyboard and in the track.'],
    });
  });
  window.KraftStudio = { onStep, state: st, voice, noteOn, noteOff };
})();
