/* Decks: two turntables for scratching recorded voices, with a crossfader. Each deck has its own voice picker: the record
   on it is that singer's sung lines (the phrase instruments of proc/core.js) laid end to end with a breath between, so
   dragging the platter moves through their real lines. Sound is a small AudioWorklet that reads the record at any speed,
   forwards or backwards, so a hand on the platter scratches as on vinyl; let go and the motor brings it back up to speed.
   Decks.mount(el, { audio: () => ({ ctx, dest }) }) builds the decks into el; Decks.button(after, opts) adds a
   "Turntables" button that opens them in a pop-up (or, with button.mountAt(host), builds them into a page section). Self-styled. Every sound is a recording; nothing is synthesized. */
(function () {
  'use strict';
  const BASE = '/static/darwin/algo/glass/samples/', REV = 1.8;          // seconds of record under one turn of the platter (33 1/3 rpm)
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  // The record as a physical thing. Under the motor it chases a speed (start-up, spin-down). Under the hand it follows the
  // hand's position through a critically damped spring (about 12 ms), so the speed glides continuously between pointer events
  // instead of stepping at their rate (the old stepping buzzed like a robot). Reading uses 4-point Hermite interpolation with a
  // speed-dependent low-pass (no aliasing when the record is whipped fast), a DC blocker (no thump when it is held still), and a
  // faint vinyl surface (hiss and crackle) that rises and falls with the record's speed, as on a real deck.
  const WORKLET = `class Deck extends AudioWorkletProcessor {
    constructor() { super(); this.b = null; this.p = 0; this.r = 0; this.t = 0; this.k = 0.002; this.n = 0; this.loop = true;
      this.hand = false; this.tp = 0; this.tv = 0; this.age = 0; this.lp = 0; this.lp2 = 0; this.x1 = 0; this.y1 = 0; this.ck = 0; this.cv = 0; this.hs = 0; this.seed = 22222;
      this.port.onmessage = e => { const d = e.data; if (d.buf) { this.b = d.buf; this.sr = d.sr; this.p = 0; }
        if (d.t !== undefined) this.t = d.t; if (d.k !== undefined) this.k = d.k; if (d.pos !== undefined && this.b) { this.p = d.pos * this.sr; this.tp = this.p; }
        if (d.loop !== undefined) this.loop = d.loop;
        if (d.hand === true) { this.hand = true; this.tp = this.p; this.tv = 0; this.age = 0; }
        if (d.hand === false) { this.hand = false; }
        if (d.dp !== undefined && this.b) { this.tp += d.dp * this.sr; this.tv = (d.tv || 0) * this.sr; this.age = 0; } }; }
    rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 1073741823.5 - 1; }
    process(i, outs) { const o = outs[0], c0 = o[0]; if (!this.b) { for (const c of o) c.fill(0); return true; }
      const b = this.b, L = b.length - 2, st = this.sr / sampleRate, dt = 1 / sampleRate, w = 2 * Math.PI * 13, hold = 0.035 * sampleRate;
      for (let j = 0; j < c0.length; j++) {
        let v;                                                       // samples of record per output sample
        if (this.hand) {                                             // follow the hand: extrapolate its last motion briefly, then hold
          if (this.age < hold) { this.tp += this.tv * dt; this.age++; } else this.tv *= 0.999;
          const x = this.tp - this.p, a = w * w * x - 2 * w * this.r * this.sr;   // r in record-seconds per second
          this.r += (a / this.sr) * dt; if (this.r > 8) this.r = 8; if (this.r < -8) this.r = -8;
          v = this.r * st;
        } else { this.r += (this.t - this.r) * this.k; v = this.r * st; }
        let p = this.p;
        if (p >= L) { if (this.loop && v > 0 && !this.hand) { p = this.p = 1; } else { p = this.p = L; if (this.hand) { this.tp = Math.min(this.tp, L); if (this.r > 0) this.r = 0; } } }
        if (p < 1) { p = this.p = 1; if (this.hand) { this.tp = Math.max(this.tp, 1); if (this.r < 0) this.r = 0; } }
        const q = p | 0, f = p - q, y0 = b[q - 1], y1 = b[q], y2 = b[q + 1], y3 = b[q + 2] || 0;
        const c1 = 0.5 * (y2 - y0), c2 = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3, c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2);
        let s = ((c3 * f + c2) * f + c1) * f + y1;
        const sp = Math.abs(v);                                      // faster than normal: low-pass under the new Nyquist (two poles)
        const fc = sp > 1 ? 0.42 / sp : 0.5, al = fc >= 0.5 ? 1 : 1 - Math.exp(-2 * Math.PI * fc);
        this.lp += (s - this.lp) * al; this.lp2 += (this.lp - this.lp2) * al; s = this.lp2;
        // the surface: hiss and crackle carried by the groove, so they follow the record's speed
        const g = Math.min(1.6, sp);
        this.hs += (this.rnd() * 0.0016 - this.hs) * 0.35; s += this.hs * g;
        if (this.ck <= 0 && Math.random() < 9 * g / sampleRate) { this.ck = 1; this.cv = (Math.random() < 0.5 ? -1 : 1) * (0.006 + Math.random() * 0.02); }
        if (this.ck > 0) { s += this.cv * this.ck; this.ck -= 0.12; }
        const y = s - this.x1 + 0.9975 * this.y1; this.x1 = s; this.y1 = y;      // DC blocker
        c0[j] = y; this.p += v; }
      for (let c = 1; c < o.length; c++) o[c].set(c0);
      if (!(this.n++ & 3)) this.port.postMessage(this.p / this.sr); return true; } }
  registerProcessor('oedio-deck', Deck);`;
  const ready = new WeakMap();
  function worklet(ctx) {
    if (!ctx.audioWorklet) return Promise.reject(new Error('no AudioWorklet'));
    if (!ready.has(ctx)) ready.set(ctx, ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }))));
    return ready.get(ctx);
  }
  let manP = null; const recs = new Map();
  const manifest = () => manP || (manP = fetch(BASE + 'manifest.json?v=11').then(r => r.json()));
  function voices() {                                     // the phrase instruments: [{ id, label, group }]
    const I = (window.Proc && Proc.INSTRUMENTS) || {}, out = [];
    for (const [id, x] of Object.entries(I)) if (x.type === 'phrase') out.push({ id, label: x.label.replace(/, sung phrases$/, ''), group: /1939/.test(x.label) ? 'Field recordings, 1939' : 'Singers on 78s, 1910s and 1920s' });
    return out;
  }
  // a singer's record: every line, mono, end to end with 0.35 s between, at the context's rate
  async function record(ctx, id) {
    const key = id + '@' + ctx.sampleRate; if (recs.has(key)) return recs.get(key);
    const p = (async () => {
      const man = await manifest(), I = Proc.INSTRUMENTS[id], list = I.set(man) || [];
      const bufs = (await Promise.all(list.map(async e => { try { return await ctx.decodeAudioData(await (await fetch(BASE + e.f)).arrayBuffer()); } catch (er) { return null; } }))).filter(Boolean);
      const sr = ctx.sampleRate, gap = Math.round(0.35 * sr), n = bufs.reduce((s, b) => s + Math.round(b.duration * sr) + gap, gap), x = new Float32Array(n), marks = [];
      let at = gap, peak = 0;
      for (const b of bufs) { marks.push(at / sr); const L = Math.min(b.length, Math.round(b.duration * sr)), C = b.numberOfChannels;
        for (let c = 0; c < C; c++) { const d = b.getChannelData(c); for (let i = 0; i < L; i++) x[at + i] += d[i] / C; } at += L + gap; }
      for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(x[i])); if (peak > 0) for (let i = 0; i < n; i++) x[i] *= 0.9 / peak;
      return { x, sr, marks, dur: n / sr };
    })();
    recs.set(key, p); p.catch(() => recs.delete(key)); return p;
  }

  const CSS = `.dk{--dk-ink:#f4f1ff;--dk-dim:#aab3d4;--dk-acc:#e8b931;--dk-bg:#101a3e;--dk-well:#0a1230;color:var(--dk-ink);font:500 14px/1.4 system-ui,sans-serif}
  .dk-row{display:grid;grid-template-columns:minmax(0,1fr) 150px minmax(0,1fr);gap:16px;align-items:start}
  .dk-deck{background:var(--dk-well);border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
  .dk-plat{position:relative;width:100%;max-width:340px;margin:0 auto;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#2b2f3d 0 69%,#1b1e28 70% 100%);touch-action:none;cursor:grab;outline:none;user-select:none;-webkit-user-select:none}
  .dk-plat:active{cursor:grabbing}.dk-plat:focus-visible{box-shadow:0 0 0 3px var(--dk-acc)}
  .dk-plat canvas{position:absolute;inset:4%;width:92%;height:92%;border-radius:50%}
  .dk-plat .dk-arm{position:absolute;right:-2%;top:6%;width:9%;height:58%;border-radius:6px;background:linear-gradient(#cfd5e2,#8b93a7);transform-origin:50% 8%;transform:rotate(22deg);pointer-events:none;box-shadow:0 2px 6px rgba(0,0,0,.5)}
  .dk-plat.empty canvas{opacity:.35}
  .dk-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .dk-btn{min-height:40px;padding:0 14px;border-radius:20px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:var(--dk-ink);font:600 14px system-ui,sans-serif;cursor:pointer}
  .dk-btn:hover{background:rgba(255,255,255,.12)}.dk-btn[aria-pressed=true]{background:var(--dk-acc);border-color:var(--dk-acc);color:#0a1230}
  .dk-pick{flex:1 1 100%;text-align:left;display:flex;justify-content:space-between;align-items:center;gap:8px;min-width:0}
  .dk-pick span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .dk-pitch{display:flex;align-items:center;gap:8px;flex:1 1 100%;color:var(--dk-dim);font-size:13px}
  .dk-pitch input{flex:1 1 auto;min-width:0;width:100%}.dk-pitch input{flex:1;min-width:0;accent-color:var(--dk-acc)}
  .dk-mid{display:flex;flex-direction:column;gap:12px;align-items:stretch;padding-top:12px;color:var(--dk-dim);font-size:13px;text-align:center}
  .dk-mid input[type=range]{width:100%;accent-color:var(--dk-acc)}
  .dk-mid select{display:block;width:100%;margin-top:4px;min-height:40px;border-radius:10px;border:1.5px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:inherit;font:600 14px inherit;padding:0 8px}.dk-mid select option{color:#111}
  .dk-bpm{font:600 13px ui-monospace,monospace;min-height:1em;color:var(--dk-acc)}.dk-xf:disabled{opacity:.7}
  .dk-cuts{display:flex;gap:8px}.dk-cuts .dk-btn{flex:1;padding:0}
  .dk-msg{color:var(--dk-dim);font-size:13px;min-height:1.4em;margin:0}
  .dk-menu{position:absolute;z-index:5;left:0;right:0;top:calc(100% + 4px);max-height:300px;overflow:auto;background:#16224c;border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:6px;box-shadow:0 12px 30px rgba(0,0,0,.5)}
  .dk-menu h4{margin:8px 8px 4px;font:600 12.5px system-ui,sans-serif;color:var(--dk-dim)}
  .dk-menu button{display:block;width:100%;text-align:left;min-height:40px;padding:0 10px;border:0;border-radius:10px;background:none;color:var(--dk-ink);font:500 14px system-ui,sans-serif;cursor:pointer}
  .dk-menu button:hover,.dk-menu button[aria-current=true]{background:rgba(255,255,255,.1)}
  .dk-pickwrap{position:relative;flex:1 1 100%}
  @media(max-width:640px){.dk-row{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.dk-deck .dk-btn{padding:0 10px;font-size:13.5px}.dk-ctl{gap:6px}.dk-pitch output{display:none}.dk-mid{grid-column:1/-1;grid-row:2;padding-top:0}.dk-deck{padding:10px}}
  .dk-pop{border:0;padding:0;width:min(860px,calc(100vw - 24px));max-height:calc(100dvh - 32px);border-radius:22px;background:#101a3e;color:#f4f1ff;box-shadow:0 30px 80px rgba(0,0,0,.6)}
  .dk-pop::backdrop{background:rgba(3,5,16,.7)}
  .dk-pop-in{padding:18px 20px 20px;overflow:auto;max-height:calc(100dvh - 32px);box-sizing:border-box}
  .dk-pop-h{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 6px}
  .dk-pop-h h2{margin:0;font:600 22px system-ui,sans-serif}.dk-pop p.dk-lead{margin:0 0 14px;color:#aab3d4;max-width:46em}
  .dk-x{width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:#fff;font:600 20px system-ui;cursor:pointer}
  @media(max-width:600px){.dk-pop{width:100vw;max-width:100vw;margin:auto 0 0;border-radius:20px 20px 0 0;max-height:94dvh}.dk-pop-in{max-height:94dvh}}`;
  function style() { if (document.getElementById('dk-css')) return; const s = document.createElement('style'); s.id = 'dk-css'; s.textContent = CSS; document.head.appendChild(s); }

  function mount(el, opts) {
    style(); const V = voices();
    el.classList.add('dk');
    const deckHTML = (n, id) => `<div class="dk-deck" data-d="${n}">
        <div class="dk-plat empty" tabindex="0" role="slider" aria-label="Turntable ${n}: drag the record to scratch; arrow keys nudge it" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><canvas width="320" height="320"></canvas><span class="dk-arm"></span></div>
        <div class="dk-ctl">
          <div class="dk-pickwrap"><button type="button" class="dk-btn dk-pick" aria-haspopup="true" aria-expanded="false"><span>Choose a voice</span><b aria-hidden="true">▾</b></button></div>
          <button type="button" class="dk-btn dk-play" aria-pressed="false">Play</button>
          <button type="button" class="dk-btn dk-cue" title="Back to the start of the record">Cue</button>
          <button type="button" class="dk-btn dk-next" title="Jump to the next sung line">Next line</button>
          <label class="dk-pitch">Pitch <input type="range" class="dk-rate" min="-12" max="12" step="0.5" value="0" aria-label="Turntable ${n} pitch, percent"><output>0%</output></label>
        </div>
        <p class="dk-msg" aria-live="polite"></p>
      </div>`;
    el.innerHTML = `<div class="dk-row">${deckHTML(1)}<div class="dk-mid">
        <label>Crossfader<input type="range" class="dk-xf" min="0" max="100" value="50" aria-label="Crossfader: left is turntable 1, right is turntable 2"></label>
        <div class="dk-cuts"><button type="button" class="dk-btn dk-cut" data-c="0" title="Hold to cut turntable 1 in and out">Cut 1</button><button type="button" class="dk-btn dk-cut" data-c="1" title="Hold to cut turntable 2 in and out">Cut 2</button></div>
        <label>Auto fader<select class="dk-auto" aria-label="Auto crossfader: cut between the turntables in time with the beat">
          <option value="">Off</option><option value="beat">Every beat</option><option value="half">Every half beat</option><option value="bar">Two beats each</option>
          <option value="trans">Transformer (16ths)</option><option value="sweep">Sweep over a bar</option></select></label>
        <output class="dk-bpm" aria-live="off"></output>
        <label>Level<input type="range" class="dk-lvl" min="0" max="100" value="80" aria-label="Turntables level"></label>
      </div>${deckHTML(2)}</div>`;
    let A = null, out = null; const D = [0, 1].map(i => ({ i, el: el.querySelectorAll('.dk-deck')[i], node: null, g: null, cut: null, rec: null, id: null, playing: false, rate: 1, pos: 0, hold: false, ang: 0 }));
    async function audio() {
      if (A) return A; const a = opts.audio(); if (!a || !a.ctx) throw new Error('no audio'); A = a.ctx; if (A.state !== 'running') A.resume();
      await worklet(A); out = A.createGain(); out.gain.value = 0.8; out.connect(a.dest || A.destination);
      for (const d of D) { d.node = new AudioWorkletNode(A, 'oedio-deck', { outputChannelCount: [2] }); d.cut = A.createGain(); d.g = A.createGain(); d.node.connect(d.cut); d.cut.connect(d.g); d.g.connect(out);
        d.node.port.onmessage = e => { d.pos = e.data; }; }
      xfade(); return A;
    }
    const send = (d, m) => d.node && d.node.port.postMessage(m);
    function xfade() { const v = +el.querySelector('.dk-xf').value / 100; if (!A) return; D[0].g.gain.setTargetAtTime(Math.cos(v * Math.PI / 2), A.currentTime, 0.01); D[1].g.gain.setTargetAtTime(Math.sin(v * Math.PI / 2), A.currentTime, 0.01); }
    el.querySelector('.dk-xf').addEventListener('input', () => { if (!auto) xfade(); });
    // auto crossfader for beat juggling: cuts (or sweeps) between the decks on the host's beat (opts.clock() → {spb, at}: seconds
    // per beat and the time of a beat), else on its own 120 bpm; scheduled a quarter second ahead on the gains, like the music
    let auto = '', nextA = 0, autoT = null;
    const clock = () => { const c = opts.clock && opts.clock(); return c && c.spb > 0.15 && c.spb < 3 ? c : { spb: 0.5, at: 0, own: true }; };
    const PAT16 = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1];
    function autoTick() {
      if (!A || !auto) return; const c = clock(), now = A.currentTime, step = auto === 'half' ? 0.5 : auto === 'trans' ? 0.25 : auto === 'sweep' ? 0.125 : 1;
      // a fixed origin for counting beats (the host reports the latest beat, so re-anchor only when it drifts)
      if (autoT === null) autoT = c.own ? now : c.at;
      else if (!c.own) { const err = c.at - (autoT + Math.round((c.at - autoT) / c.spb) * c.spb); if (Math.abs(err) > 0.02) autoT += err; }
      const u = c.spb * step, at = autoT;
      if (nextA < now) nextA = at + Math.ceil((now + 0.01 - at) / u) * u;
      el.querySelector('.dk-bpm').textContent = Math.round(60 / c.spb) + ' bpm' + (c.own ? ' (own)' : '');
      while (nextA < now + 0.25) {
        const k = Math.round((nextA - at) / u), set = (g, v) => { g.gain.cancelScheduledValues(nextA); g.gain.setTargetAtTime(v, nextA, auto === 'sweep' ? 0.03 : 0.003); };
        if (auto === 'trans') { const on = PAT16[((k % 16) + 16) % 16]; for (const d of D) set(d.cut, on); }
        else {
          let v; if (auto === 'sweep') v = 0.5 - 0.5 * Math.cos(2 * Math.PI * (((k % 32) + 32) % 32) / 32); else v = (auto === 'bar' ? Math.floor(k / 2) : k) % 2 ? 1 : 0;
          set(D[0].g, Math.cos(v * Math.PI / 2)); set(D[1].g, Math.sin(v * Math.PI / 2)); setTimeout(() => { if (auto) el.querySelector('.dk-xf').value = Math.round(v * 100); }, Math.max(0, (nextA - now) * 1000));
        }
        nextA += u;
      }
    }
    el.querySelector('.dk-auto').addEventListener('change', async e => {
      auto = e.target.value; nextA = 0; autoT = null; el.querySelector('.dk-xf').disabled = !!auto;
      if (auto) { try { await audio(); } catch (er) { return; } if (!autoTimer) autoTimer = setInterval(autoTick, 40); autoTick(); }
      else { clearInterval(autoTimer); autoTimer = null; el.querySelector('.dk-bpm').textContent = ''; if (A) { for (const d of D) { d.cut.gain.cancelScheduledValues(0); d.cut.gain.setTargetAtTime(1, A.currentTime, 0.005); } el.querySelector('.dk-xf').value = 50; xfade(); } }
    });
    let autoTimer = null;
    el.querySelector('.dk-lvl').addEventListener('input', e => { if (out) out.gain.setTargetAtTime(+e.target.value / 100, A.currentTime, 0.02); });
    // cut buttons: hold to open the channel (a transformer-style chop), on keys or pointer
    el.querySelectorAll('.dk-cut').forEach(b => { const d = D[+b.dataset.c];
      const on = v => { if (!d.cut) return; d.cut.gain.setTargetAtTime(v ? 0 : 1, A.currentTime, 0.003); b.setAttribute('aria-pressed', String(!!v)); };
      b.addEventListener('pointerdown', e => { e.preventDefault(); on(1); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, () => on(0)));
      b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); on(1); } }); b.addEventListener('keyup', () => on(0)); });

    for (const d of D) {
      const q = s => d.el.querySelector(s), plat = q('.dk-plat'), cv = q('canvas'), cx = cv.getContext('2d'), msg = q('.dk-msg');
      const draw = () => {                                  // the record: grooves, a paper label with the singer's name
        const W = cv.width, R = W / 2; cx.clearRect(0, 0, W, W); cx.save(); cx.translate(R, R);
        cx.fillStyle = '#0d0d10'; cx.beginPath(); cx.arc(0, 0, R, 0, 7); cx.fill();
        for (let r = R * 0.38; r < R * 0.97; r += 3) { cx.strokeStyle = `rgba(255,255,255,${0.035 + 0.03 * Math.sin(r)})`; cx.lineWidth = 1; cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.stroke(); }
        if (d.rec) for (const m of d.rec.marks) { const r = R * (0.95 - 0.55 * m / d.rec.dur); cx.strokeStyle = 'rgba(0,0,0,.9)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.stroke(); }
        cx.fillStyle = d.i ? '#c8102e' : '#e8b931'; cx.beginPath(); cx.arc(0, 0, R * 0.34, 0, 7); cx.fill();
        cx.fillStyle = d.i ? '#fff' : '#0a1230'; cx.textAlign = 'center'; cx.font = `600 ${Math.round(R * 0.085)}px system-ui,sans-serif`;
        const name = d.id ? (V.find(v => v.id === d.id) || {}).label || '' : 'No record';
        const words = name.split(/[ ,]+/).filter(Boolean), l1 = words.slice(0, 2).join(' '), l2 = words.slice(2, 5).join(' ');
        cx.fillText(l1, 0, -R * 0.1); if (l2) cx.fillText(l2, 0, R * 0.02); cx.font = `500 ${Math.round(R * 0.06)}px system-ui,sans-serif`; cx.fillText(d.i ? 'SIDE B' : 'SIDE A', 0, R * 0.2);
        cx.fillStyle = '#ddd'; cx.beginPath(); cx.arc(0, 0, R * 0.03, 0, 7); cx.fill(); cx.restore();
      };
      draw();
      // voice picker: a list of the phrase voices, grouped
      const pickB = q('.dk-pick');
      const closeMenu = () => { const m = q('.dk-menu'); if (m) m.remove(); pickB.setAttribute('aria-expanded', 'false'); };
      pickB.addEventListener('click', () => {
        if (q('.dk-menu')) { closeMenu(); return; }
        const groups = {}; for (const v of V) (groups[v.group] = groups[v.group] || []).push(v);
        const m = document.createElement('div'); m.className = 'dk-menu'; m.setAttribute('role', 'menu');
        m.innerHTML = Object.entries(groups).map(([g, l]) => `<h4>${esc(g)}</h4>` + l.map(v => `<button type="button" role="menuitem" data-id="${v.id}" aria-current="${v.id === d.id}">${esc(v.label)}</button>`).join('')).join('');
        q('.dk-pickwrap').appendChild(m); pickB.setAttribute('aria-expanded', 'true'); (m.querySelector('[aria-current=true]') || m.querySelector('button')).focus();
        m.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) { closeMenu(); load(b.dataset.id); pickB.focus(); } });
        m.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); pickB.focus(); }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const bs = [...m.querySelectorAll('button')], i = bs.indexOf(document.activeElement); bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus(); } });
      });
      document.addEventListener('pointerdown', e => { if (!e.target.closest || !d.el.querySelector('.dk-pickwrap').contains(e.target)) closeMenu(); });
      async function load(id) {
        msg.textContent = 'Loading the record…'; d.id = id; q('.dk-pick span').textContent = (V.find(v => v.id === id) || {}).label || id;
        try { const a = await audio(); d.rec = await record(a, id); if (d.id !== id) return;
          send(d, { buf: d.rec.x, sr: d.rec.sr }); plat.classList.remove('empty'); draw(); msg.textContent = d.rec.marks.length + ' lines. Press Play, then drag the record.';
          if (opts.onload) opts.onload(d.i, id);
        } catch (er) { msg.textContent = er.message === 'no AudioWorklet' ? 'This browser cannot scratch audio (no AudioWorklet).' : 'The record could not be loaded.'; }
      }
      d.load = load;
      const motor = () => send(d, { t: d.playing ? d.rate : 0, k: d.playing ? 0.0016 : 0.00045 });   // start-up and spin-down, like a direct-drive deck
      q('.dk-play').addEventListener('click', async e => { if (!d.rec) { msg.textContent = 'Choose a voice first.'; return; } await audio(); d.playing = !d.playing; e.currentTarget.setAttribute('aria-pressed', String(d.playing)); e.currentTarget.textContent = d.playing ? 'Stop' : 'Play'; if (!d.hold) motor(); });
      q('.dk-cue').addEventListener('click', () => { if (d.rec) send(d, { pos: 0 }); });
      q('.dk-next').addEventListener('click', () => { if (!d.rec) return; const nx = d.rec.marks.find(m => m > d.pos + 0.05); send(d, { pos: nx !== undefined ? nx : d.rec.marks[0] || 0 }); });
      q('.dk-rate').addEventListener('input', e => { d.rate = 1 + +e.target.value / 100; e.target.nextElementSibling.textContent = (+e.target.value > 0 ? '+' : '') + e.target.value + '%'; if (!d.hold) motor(); });
      // the hand on the record: its angle moves the record; its speed becomes the playback rate, backwards included
      let la = 0, lt = 0;
      const angle = e => { const r = plat.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); };
      plat.addEventListener('pointerdown', async e => { if (!d.rec) { msg.textContent = 'Choose a voice first.'; return; } e.preventDefault(); await audio(); plat.setPointerCapture(e.pointerId); d.hold = true; la = angle(e); lt = performance.now(); send(d, { hand: true }); });
      plat.addEventListener('pointermove', e => {
        if (!d.hold) return; const a = angle(e), now = performance.now(); let da = a - la; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
        const dt = Math.max(0.004, (now - lt) / 1000), dp = (da / (2 * Math.PI)) * REV;   // seconds of record the hand moved
        d.ang += da; la = a; lt = now; send(d, { dp, tv: Math.max(-8, Math.min(8, dp / dt)) });   // the worklet glides the needle there
      });
      const release = () => { if (!d.hold) return; d.hold = false; send(d, { hand: false }); motor(); };
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => plat.addEventListener(t, release));
      plat.addEventListener('keydown', e => {                // a nudge: a quick baby scratch back or forth
        if (!d.rec || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return; e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1; send(d, { hand: true }); send(d, { dp: 0.16 * dir, tv: 0 }); setTimeout(() => send(d, { dp: -0.16 * dir, tv: 0 }), 110); setTimeout(() => { send(d, { hand: false }); motor(); }, 240);
      });
      // the platter turns with the record (from the worklet's position), and stays where the hand leaves it
      let shown = -1;
      (function spin() {
        if (d.rec && !d.hold) d.ang = (d.pos / REV) * 2 * Math.PI;
        if (d.ang !== shown) { cv.style.transform = `rotate(${d.ang}rad)`; shown = d.ang; if (d.rec) plat.setAttribute('aria-valuenow', String(Math.round(100 * d.pos / d.rec.dur))); }
        requestAnimationFrame(spin);
      })();
    }
    return { load: (i, id) => D[i].load(id), decks: D, stop: () => { for (const d of D) if (d.playing) d.el.querySelector('.dk-play').click(); } };
  }

  // a "Turntables" button that opens the decks in a pop-up (artist pages); the decks are built on first open
  function button(after, opts) {
    if (!after || document.getElementById(opts.id || 'dk-open')) return null; style();
    const b = document.createElement('button'); b.type = 'button'; b.id = opts.id || 'dk-open'; b.className = opts.cls || 'btn tonal dk-open'; b.textContent = 'Turntables';
    b.title = 'Two turntables: put a singer on each and scratch their voices into the music';
    after.after(b);
    let dlg = null, api = null, inline = null;
    // b.mountAt(host): build the decks into a section of the page instead of the pop-up (Soundstroll's Turntables
    // section); the button then hides, and if the pop-up was already used its decks move across with their records
    b.mountAt = host => {
      if (inline) return api;
      if (dlg) { if (dlg.open) dlg.close(); host.appendChild(dlg.querySelector('.dk-host')); dlg.remove(); dlg = null; }
      else { const h = document.createElement('div'); h.className = 'dk-host'; host.appendChild(h); api = mount(h, opts); }
      inline = host; b.hidden = true; b.style.display = 'none'; return api;
    };
    b.addEventListener('click', () => {
      if (inline) { inline.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
      if (!dlg) {
        dlg = document.createElement('dialog'); dlg.className = 'dk-pop'; dlg.setAttribute('aria-labelledby', 'dk-pop-t');
        dlg.innerHTML = `<div class="dk-pop-in"><div class="dk-pop-h"><h2 id="dk-pop-t">Turntables</h2><button type="button" class="dk-x" aria-label="Close the turntables">×</button></div>
          <p class="dk-lead">Put a singer on each turntable, press Play, then drag a record to scratch. The crossfader moves between the two; hold Cut to chop a deck in and out. The music keeps playing underneath.</p><div class="dk-host"></div></div>`;
        document.body.appendChild(dlg); api = mount(dlg.querySelector('.dk-host'), opts);
        dlg.querySelector('.dk-x').addEventListener('click', () => dlg.close());
        dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      }
      dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
    });
    return { button: b, get api() { return api; } };
  }

  window.Decks = { mount, button, voices, record };
})();
