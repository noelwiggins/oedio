/* Sound on iPhone and iPad.
   · iOS mutes web audio when the ring/silent switch is on. Declaring the page a "playback" session (iOS 17+), and on older
     iOS starting a silent looping <audio> element inside the tap, moves the page into the media category, which plays
     regardless of the switch, as music apps do.
   · iOS also suspends ("interrupts") audio when Safari goes to the background; it is resumed on return and on the next tap.
   · Safari on iPhone gives a page far less memory than a desktop browser, and decoded recordings are large (a second of
     44.1 kHz stereo is 350 KB). On iOS the recordings are therefore decoded at 32 kHz, folded to mono and cut to the
     length the players actually use (long notes loop their steady middle), and the largest optional sets are thinned. */
(function () {
  'use strict';
  const ua = navigator.userAgent || '';
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const light = iOS || /[?&]light=1/.test(location.search);
  // how much of each recording to keep in light mode, by folder
  const KEEP = [[/^piano\//, 5], [/^choir\//, 3.5], [/^(violin2|cello2)\//, 3.5], [/^organ\//, 4], [/^bass\//, 3], [/^drums\/(gong|cym)/, 5], [/^drums\//, 3], [/^ens\//, 3.5], [/^proc\/clap/, 0.8], [/^proc\//, 3]];
  let silent = null;
  function silentLoop() {
    // 0.5 s of silence as a WAV data URI
    const sr = 8000, n = sr / 2, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
    const w = (o, s) => [...s].forEach((c, i) => b[o + i] = c.charCodeAt(0));
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    let s = ''; b.forEach(x => s += String.fromCharCode(x));
    const a = document.createElement('audio'); a.src = 'data:audio/wav;base64,' + btoa(s); a.loop = true; a.setAttribute('playsinline', ''); a.preload = 'auto';
    return a;
  }
  const watched = new Set();
  // ── the carrier (Android and desktop) ──
  // Android only treats a page as a music player, and keeps it running with the screen locked, while a media element is
  // playing a real recording of at least a few seconds: then Chrome posts its media notification (a foreground service that
  // Samsung's battery manager leaves alone) and shows lock-screen controls. Web audio alone, or an <audio> fed by a
  // MediaStream (the earlier approach), gets no notification, and a locked Samsung suspends it. So a 12 s loop of
  // near-silence (a ±1 bit hiss at 16 bits, about −90 dB) plays in an <audio> element whenever a player says it is
  // playing, started inside a tap, and is paused when the player stops.
  let carrierEl = null, carrierURL = null;
  function carrier() {
    if (carrierEl || iOS) return carrierEl;
    try {
      const sr = 8000, n = sr * 12, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
      for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, (Math.random() * 3 | 0) - 1, true);
      carrierURL = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
      const el = document.createElement('audio'); el.src = carrierURL; el.loop = true; el.preload = 'auto'; el.setAttribute('playsinline', ''); el.volume = 1;
      el.addEventListener('pause', () => { if (want) { setTimeout(keepAlive, 150); setTimeout(keepAlive, 1000); } });
      carrierEl = el; els.add(el);
    } catch (e) { carrierEl = null; }
    return carrierEl;
  }
  function carrierPlay() { if (!want || !carrierEl || !carrierEl.paused) return; carrierEl.play().then(setSession).catch(() => {}); }
  // ── playing with the screen locked or the page in the background ──
  // A hidden page's timers are slowed to about once a second (more on a locked phone), so a scheduler on setInterval falls
  // behind and the music stutters. The schedulers therefore run on a worker's clock, which the browser does not throttle,
  // and reach further ahead while the page is hidden. Outside iOS the sound also leaves through an <audio> element while
  // the page is hidden, so the phone treats the page as a music player (it keeps it awake and shows lock-screen controls).
  const WORKER = 'let t=null;onmessage=e=>{clearInterval(t);t=null;if(e.data>0)t=setInterval(()=>postMessage(0),e.data)}';
  let workerURL = null, meta = null, handlers = {};
  // ── keeping the sound alive through a fold, a screen switch or a change of output ──
  // Folding a phone like the Galaxy Z Fold moves the page from the inner screen to the cover screen (or locks it). Android
  // can pause the <audio> element that carries the sound and suspend the audio context during that switch, and nothing
  // started them again while the page stayed hidden. While the player says it is playing, a watchdog on the worker clock
  // (which keeps running in a hidden page) and every screen, posture and focus change start both again.
  let want = false, dog = null; const ctxs = new Set(), els = new Set();
  function keepAlive() {
    if (!want) return;
    for (const c of ctxs) if (c.state !== 'running' && c.state !== 'closed') { try { c.resume().catch(() => {}); } catch (e) {} }
    for (const el of els) if (el.paused) { try { el.play().catch(() => {}); } catch (e) {} }
    if (iOS && silent && silent.paused && !navigator.audioSession) silent.play().catch(() => {});
  }
  const soon = () => { keepAlive(); setTimeout(keepAlive, 300); setTimeout(keepAlive, 1200); setTimeout(keepAlive, 3000); };
  ['resize', 'orientationchange', 'pageshow', 'focus', 'blur'].forEach(ev => window.addEventListener(ev, soon, { passive: true }));
  document.addEventListener('visibilitychange', soon);
  try { if (screen.orientation) screen.orientation.addEventListener('change', soon); } catch (e) {}
  try { if (navigator.devicePosture) navigator.devicePosture.addEventListener('change', soon); } catch (e) {}
  try { if (window.matchMedia) for (const q of ['(horizontal-viewport-segments: 2)', '(vertical-viewport-segments: 2)']) { const m = matchMedia(q); m.addEventListener && m.addEventListener('change', soon); } } catch (e) {}
  try { if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', soon); } catch (e) {}
  function watch(on) {
    want = on;
    if (!iOS) { carrier(); if (on) carrierPlay(); else if (carrierEl && !carrierEl.paused) carrierEl.pause(); }
    if (on && !dog) { dog = window.OedioAudio.ticker(keepAlive, 1000); }
    if (dog) { if (on) dog.start(); else dog.stop(); }
    if (on) soon();
  }
  function setSession() {
    const ms = navigator.mediaSession; if (!ms) return;
    try { if (meta && window.MediaMetadata) ms.metadata = new MediaMetadata(meta); } catch (e) {}
    for (const act of ['play', 'pause', 'nexttrack', 'previoustrack']) { try { ms.setActionHandler(act, handlers[act] || null); } catch (e) {} }
  }
  window.OedioAudio = {
    iOS, light,
    // how far ahead (seconds) to schedule: short while the page is visible (controls answer quickly), long while hidden
    ahead(visible) { return document.hidden ? 3 : visible; },
    // a clock for a scheduler: start() / stop(); ticks every ms milliseconds, also in a hidden page
    ticker(fn, ms) {
      let w = null, id = null;
      try { if (!workerURL) workerURL = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' })); w = new Worker(workerURL); w.onmessage = () => fn(); } catch (e) { w = null; }
      return { start() { if (w) w.postMessage(ms); else { clearInterval(id); id = setInterval(fn, ms); } }, stop() { if (w) w.postMessage(0); else { clearInterval(id); id = null; } } };
    },
    // the end of the master chain: node → speakers. Outside iOS a real media element also plays (see carrier below) so the
    // phone treats the page as a music player; the web audio itself keeps sounding through the lock screen.
    output(ctx, node) {
      const live = ctx.createGain(); node.connect(live); live.connect(ctx.destination); ctxs.add(ctx);
      if (!iOS) { carrier(); ['pointerup', 'touchend', 'keydown'].forEach(ev => document.addEventListener(ev, carrierPlay, { passive: true })); }
      return live;
    },
    // what is playing, for the lock screen and the notification: info {title, artist, album}; on {play, pause, nexttrack, previoustrack}
    nowPlaying(info, on) { if (info) meta = info; if (on) handlers = Object.assign({}, handlers, on); setSession(); },
    playbackState(st) { try { if (navigator.mediaSession) navigator.mediaSession.playbackState = st; } catch (e) {} watch(st === 'playing'); },
    keepAlive,
    get carrierPlaying() { return !!(carrierEl && !carrierEl.paused); },
    // the options for new AudioContext(...)
    options() { return light ? { latencyHint: 'playback', sampleRate: 32000 } : { latencyHint: 'playback' }; },
    // call inside the tap that starts the sound
    unlock(ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      if (iOS) { try { if (!silent) silent = silentLoop(); if (!navigator.audioSession) silent.play().catch(() => {}); } catch (e) {} }
      try { ctx.resume(); } catch (e) {}
      if (!watched.has(ctx)) {
        watched.add(ctx); ctxs.add(ctx);
        const wake = () => {
          if (iOS && silent && silent.paused) silent.play().catch(() => {});
          if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {});
        };
        document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
        ['touchend', 'pointerup', 'keydown'].forEach(ev => document.addEventListener(ev, wake, { passive: true }));
        ctx.addEventListener && ctx.addEventListener('statechange', () => { if (ctx.state === 'interrupted' && !document.hidden) setTimeout(wake, 300); if (want && ctx.state !== 'running') soon(); });
      }
    },
    // the microphone. On iOS a "playback" audio session (set above so the silent switch doesn't mute the music) cannot
    // capture: switch to "play-and-record" before asking for the microphone and back afterwards, wake the audio context
    // that iOS pauses when the microphone opens and closes, record in a format Safari supports (MP4/AAC), and in
    // chunks (Safari can hand back an empty recording otherwise)
    mic: {
      async open(constraints) {
        try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) {}
        return navigator.mediaDevices.getUserMedia({ audio: constraints || { echoCancellation: true, noiseSuppression: true } });
      },
      recorder(stream) {
        const types = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/mp4;codecs=mp4a.40.2', 'audio/aac', 'audio/webm'];
        const type = window.MediaRecorder && MediaRecorder.isTypeSupported ? types.find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) : null;
        const r = type ? new MediaRecorder(stream, { mimeType: type }) : new MediaRecorder(stream);
        const start = r.start.bind(r); r.start = () => start(250);          // chunks every quarter second
        return r;
      },
      blob(parts, r) { return new Blob(parts, { type: (r && r.mimeType) || (parts[0] && parts[0].type) || '' }); },
      close(stream, ctx) {
        try { stream.getTracks().forEach(t => t.stop()); } catch (e) {}
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
        const wake = () => { try { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume(); } catch (e) {} };
        wake(); setTimeout(wake, 300); setTimeout(wake, 1000);
      },
      // record: start(ctx, constraints) opens the microphone and returns { stop() → Promise<AudioBuffer|null> }.
      // On iPhone and iPad (and anywhere without MediaRecorder) the sound is captured raw through the audio context,
      // with no encoder or decoder in the way; elsewhere MediaRecorder records and the file is decoded.
      async start(ctx, constraints) {
        const stream = await this.open(constraints), self = this;
        try { await ctx.resume(); } catch (e) {}
        if (iOS || !window.MediaRecorder) {
          const src = ctx.createMediaStreamSource(stream), sp = ctx.createScriptProcessor(4096, 1, 1), z = ctx.createGain(), chunks = [];
          z.gain.value = 0; sp.onaudioprocess = e => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
          src.connect(sp); sp.connect(z); z.connect(ctx.destination);
          return { raw: true, stream, async stop() {
            try { sp.disconnect(); src.disconnect(); z.disconnect(); } catch (e) {}
            self.close(stream, ctx);
            const n = chunks.reduce((a, c) => a + c.length, 0); if (!n) return null;
            const b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let o = 0; for (const c of chunks) { d.set(c, o); o += c.length; }
            return b;
          } };
        }
        const r = this.recorder(stream), parts = [];
        r.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
        const done = new Promise(res => { r.onstop = res; });
        r.start();
        return { raw: false, stream, async stop() {
          if (r.state !== 'inactive') r.stop(); await done; self.close(stream, ctx);
          if (!parts.length) return null;
          return self.decode(ctx, self.blob(parts, r));
        } };
      },
      // decode a recording; Safari's decodeAudioData wants a fresh ArrayBuffer and can fail on a short or odd file
      async decode(ctx, blob) {
        const ab = await blob.arrayBuffer();
        try { return await ctx.decodeAudioData(ab.slice(0)); }
        catch (e) { const C = window.AudioContext || window.webkitAudioContext, c2 = new C(); try { return await c2.decodeAudioData(ab.slice(0)); } finally { c2.close && c2.close(); } }
      },
    },
    // after decoding: in light mode, fold to mono and keep only what is used
    shrink(ctx, buf, file) {
      if (!light || !buf) return buf;
      const rule = KEEP.find(([re]) => re.test(file)), sec = rule ? rule[1] : 4;
      const len = Math.min(buf.length, Math.round(sec * buf.sampleRate));
      if (buf.numberOfChannels === 1 && len === buf.length) return buf;
      const out = ctx.createBuffer(1, len, buf.sampleRate), d = out.getChannelData(0), C = buf.numberOfChannels;
      for (let c = 0; c < C; c++) { const s = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] += s[i] / C; }
      const f = Math.min(len, Math.round(0.06 * buf.sampleRate));            // no click if a note runs to the end
      if (len < buf.length) for (let i = 0; i < f; i++) d[len - 1 - i] *= i / f;
      return out;
    },
  };
})();
