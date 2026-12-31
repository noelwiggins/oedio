/* The keyboard on every algo tab: play along with the piece on any of its recorded instruments.
   It starts on the lead instrument (the one carrying the melody, and it follows the lead dial) and an Instrument dial
   turns it to any other instrument of the tab. The usual keyboard controls: sustain pedal (button, Space, MIDI CC 64),
   pitch-bend wheel (springs back; range 2 or 12 semitones; MIDI pitch bend), modulation wheel (vibrato; MIDI CC 1),
   volume (MIDI CC 7), velocity (fixed, or by where you press the key), octave and transpose, "In key" (wrong notes move
   to the nearest note of the piece's scale) and "On the beat" (notes wait for the next beat), a MIDI keyboard over Web
   MIDI, and the computer keyboard (A W S E D F T G Y H U J K O L P ; ' , Z/X octave, Space sustain).
   Notes go through the instrument's own channel (its fader, reverb and effects) and so into audio recordings.
   One module for two engines: the process-music core (window.ProcPlayer) and AlgoGlass (window.GlassPlayer). */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const PC_KEYS = ['a', 'w', 's', 'e', 'd', 'f', 't', 'g', 'y', 'h', 'u', 'j', 'k', 'o', 'l', 'p', ';', "'"];
  const WHITES = [0, 2, 4, 5, 7, 9, 11];
  const st = { choice: 'lead', inst: null, oct: 0, trans: 0, vel: 0.75, touch: false, vol: 1, sus: false, susHeld: false, bendRange: 2, bend: 0, mod: 0,
    inkey: false, beat: false, extra: new Set(), held: new Map(), voices: [], midi: null, ad: null, ctx: null, nodes: null, lo: 48, hi: 72 };

  // ── a seamless loop for a held recording (cached on the sample entry, as both engines do) ──
  function loopOf(e, a0, b0) {
    if (e.loop) return e.loop;
    const buf = e.buf, x = buf.getChannelData(0), sr = buf.sampleRate, W = Math.floor(sr * 0.012), R = Math.floor(sr * 0.025);
    const a = Math.floor(Math.min(a0, buf.duration * 0.3) * sr), bc = Math.floor(Math.max(a / sr + 0.3, Math.min(b0, buf.duration - 0.2)) * sr);
    let ea = 0; for (let j = 0; j < W; j += 2) ea += x[a + j] * x[a + j];
    let best = -2, bi = bc;
    for (let b = bc - R; b < bc + R && b + W < x.length; b++) { let s = 0, eb = 0; for (let j = 0; j < W; j += 2) { s += x[a + j] * x[b + j]; eb += x[b + j] * x[b + j]; } const cr = s / Math.sqrt(ea * eb + 1e-12); if (cr > best) { best = cr; bi = b; } }
    return (e.loop = [a / sr, bi / sr]);
  }
  const nearest = (list, m) => { let best = list[0], bd = Infinity; for (const e of list) { const d = Math.abs(e.m - m) + (e.m < m ? 0.01 : 0); if (d < bd) { bd = d; best = e; } } return best; };

  // ── adapters: what each engine offers ──
  function procAdapter() {
    const P = window.ProcPlayer, I = () => P.INSTRUMENTS;
    const pitched = n => { const t = (I()[n] || {}).type; return t && !['kit', 'edrum', 'fx', 'env', 'clap'].includes(t); };
    return {
      ctx: () => P.ensureKit().ctx,
      list: () => { const g = ((P.settings().guests || {}).list || []).map(x => x.inst); return [...new Set((P.cfg.instruments || []).concat(g, [...st.extra]))].filter(n => I()[n]).map(n => ({ id: n, label: I()[n].label, range: I()[n].range, drum: !pitched(n) })); },   // the band plus any added instruments
      lead() {                                            // the lead dial's choice, else whoever has been carrying the melody
        const s = P.settings(), parts = (P.cfg.lead && P.cfg.lead.parts) || ['lead', 'melody', 'vocal', 'solo'];
        if (s.lead && s.lead !== 'auto' && s.ens.includes(s.lead)) return s.lead;
        const tl = P.timeline, cnt = {};
        for (let i = tl.length - 1, k = 0; i >= 0 && k < 48; i--, k++) for (const n of tl[i].notes) if (parts.includes(n[4]) && pitched(n[0])) cnt[n[0]] = (cnt[n[0]] || 0) + 1;
        const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; if (top) return top[0];
        const first = P.cfg.lead && P.cfg.lead.inst; if (first && (s.ens || []).includes(first)) return first;   // an engine's own lead before it plays
        const MEL = ['lead', 'trumpet', 'harmon', 'tenor', 'soprano', 'alto', 'sax', 'flute', 'psaltery', 'steel', 'violin', 'clarinet', 'lgtr', 'toy', 'vibes', 'piano', 'rhodes'];
        return MEL.find(n => (s.ens || []).includes(n) && pitched(n)) || (s.ens || []).find(pitched) || this.list().find(x => !x.drum)?.id;
      },
      dest: n => { const k = P.kit; return (k.bus && k.bus[n]) || k.out; },
      drumKeys: n => { const S = P.kit && P.kit.samples[n]; return S ? Object.keys(S).map(Number).filter(Number.isFinite).sort((a, b) => a - b) : []; },
      ready(n) { const k = P.ensureKit(); if (I()[n].type === 'synth') return true; if (k.samples[n]) return true; if (!k.asked.has(n)) { k.loading.want.push(n); k.load([n]); } return false; },
      // the keys play at a like level whatever the instrument: quiet recordings lifted, and the page's own fader for the
      // instrument (often low, so it sits back in the piece) partly offset
      trim(n) { const QUIET = { glock: 2.4, harmon: 2.4, trombone: 2, pipe: 2.8, tenorsax: 2, drone: 2.4, violin: 1.4, flute: 1.3, upiano: 0.5, upright: 0.6, rhodes: 0.6 }, g = P.kit.bus[n] ? P.kit.bus[n].gain.value : 1; return Math.min(4, (QUIET[n] || 1) * Math.min(2, Math.max(1, 0.9 / Math.max(0.05, g)))); },
      spec(n, vel) {                                       // how to sound one note of n: sample set, loudness, loop, release
        const k = P.kit, D = I()[n], S = k.samples[n], t = D.type, sp = this.spec0(n, vel, k, D, S, t); if (sp.amp) sp.amp *= this.trim(n); return sp;
      },
      spec0(n, vel, k, D, S, t) {
        if (t === 'synth') return { synth: true };
        if (t === 'made') return { made: true };
        if (t === 'phrase') return { set: [k.phraseFor(S.p, this._m ?? 60)], amp: (D.gain || 0.45) * (0.4 + 0.6 * vel), rel: 0.12 };   // a sung line, transposed to the key; let go and it fades
        if (!pitched(n)) return { oneshot: true };
        if (t === 'bowed') return { set: S[vel < 0.5 ? 'mf' : 'ff'] || S.mf || S.pp, amp: (D.gain || 0.4) * (0.45 + 0.55 * vel), loop: true, rel: 0.15, attack: 0.04 };
        const set = t === 'piano' ? (k.pianoSet ? k.pianoSet(S, vel, this._m ?? 60) : S.p) : k.layer(S, vel);
        if (t === 'piano') return { set, amp: 0.5 * (0.12 + 0.88 * Math.pow(vel, 1.4)), rel: 0.25, bright: true };
        if (t === 'keys') return { set, amp: (D.gain || 0.5) * (0.15 + 0.85 * Math.pow(vel, 1.3)), rel: 0.15, bright: true };
        if (t === 'pluck') return { set, amp: (D.gain || 0.5) * (0.3 + 0.7 * vel), rel: 0.09, drive: D.drive && k.driveOn && k.driveOn[n] ? D.drive : 0 };
        if (t === 'mallet') return { set, amp: 0.55 * (D.level || 1) * (0.25 + 0.75 * vel), rel: Math.max(0.3, (D.ring || 1) * 0.35) };
        return { set, amp: (D.gain || 0.4) * (0.35 + 0.65 * vel), loop: true, wide: !!D.loopWide, rel: D.release || 0.1, attack: Math.min(0.4, D.attack || 0.015) };
      },
      synth: (n, m, vel, t, dest) => { const k = P.kit; return k.synth(I()[n], n, m, 30, vel, t, dest, []); },
      release: (h) => P.kit.release(h),
      oneshot: (n, m, vel, t) => P.kit.play(n, m, 0.6, vel, t),
      tanh: () => P.kit._drv || (P.kit._drv = P.kit.tanhCurve(3.2)),
      scale() {                                           // the piece's key at this moment, from the score's picture
        const tl = P.timeline, kit = P.kit; if (!tl || !tl.length || !kit) return null;
        const now = kit.ctx.currentTime; let v = null; for (let i = tl.length - 1; i >= 0; i--) if (tl[i].t <= now) { v = tl[i].view; break; }
        v = v || tl[0].view; if (!v) return null;
        if (v.keyPc !== undefined) return { root: v.keyPc, steps: v.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11], name: NAMES[v.keyPc] + (v.minor ? ' minor' : ' major') };
        if (v.harmony && v.harmony.scale) return { root: v.harmony.root, steps: v.harmony.scale, name: 'over ' + (v.harmony.name || NAMES[v.harmony.root]) };
        if (v.beatsL && v.idx !== undefined && v.beatsL[v.idx] && v.beatsL[v.idx].scale) { const c = v.beatsL[v.idx]; return { root: c.root, steps: c.scale, name: 'over ' + (c.sym || NAMES[c.root]) }; }
        const S = P.score && P.score.st; if (S && S.key !== undefined) return { root: S.key % 12, steps: S.piece === 'tee' ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11], name: NAMES[S.key % 12] };
        return null;
      },
      beat(now) {                                         // the next step the score has already scheduled (exact, even when the tempo bends)
        const tl = P.timeline; if (!P.playing || !tl.length) return now;
        for (let i = tl.length - 1; i >= 0; i--) { if (tl[i].t < now - 1e-4) { const nx = tl[i + 1]; if (nx) return nx.t; const e = tl[i]; return e.t + Math.ceil((now - e.t) / e.d - 1e-6) * e.d; } }
        return tl[0].t;
      },
      log(n, m, t, dur, vel) { if (P.start0 !== null && P.noteLog) P.noteLog.push([+(t - P.start0).toFixed(4), n, m, +dur.toFixed(4), vel]); },
      mine: () => { const k = P.kit; if (!k.bus.mine) { const g = k.ctx.createGain(); g.connect(k.out); k.bus.mine = g; } return k.bus.mine; },
    };
  }
  function glassAdapter() {
    const G = window.GlassPlayer, A = () => G.audio;
    const INST = [['piano', 'Piano', [21, 108]], ['organ', 'Organ', [36, 91]], ['violin', 'Violin', [55, 100]], ['cello', 'Cello', [36, 76]], ['bass', 'Double bass', [28, 60]],
      ['saxello', 'Saxello', [56, 87]], ['flute', 'Flute', [60, 96]], ['renfull', 'Renaissance organ', [36, 84]], ['ebass', 'Electric bass', [28, 55]]];
    const SRC = { piano: a => a.samples.piano, organ: a => a.samples.organ, violin: a => a.samples.violin2, cello: a => a.samples.cello, bass: a => a.samples.bass,
      saxello: a => a.samples.ens && a.samples.ens.saxello, flute: a => a.samples.ens && a.samples.ens.flute, renfull: a => a.samples.ens && a.samples.ens.renfull, ebass: a => a.samples.xp && a.samples.xp.ebass };
    const BUS = { saxello: 'violin', flute: 'violin', renfull: 'organ', ebass: 'bass' };
    return {
      ctx: () => { G.ensureAudio(); return A().ctx; },
      list: () => INST.map(([id, label, range]) => ({ id, label, range, drum: false })),
      lead: () => { const L = G.LEAD[G.settings.lead]; return L === 'voice' || !L ? 'piano' : L; },
      dest: n => A().bus[BUS[n] || n] || A().out,
      ready(n) { const a = A(); if (SRC[n](a)) return true; if (['saxello', 'flute', 'renfull', 'ebass'].includes(n) && a.loadEnsemble) a.loadEnsemble(); return false; },
      spec(n, vel) {
        const S = SRC[n](A());
        if (n === 'piano') return { set: S, amp: 0.55 * (0.12 + 0.88 * Math.pow(vel, 1.4)), rel: 0.25, bright: true };
        if (n === 'violin' || n === 'cello') return { set: S[vel < 0.5 ? 'mf' : 'ff'] || S.mf, amp: (n === 'violin' ? 0.42 : 0.5) * (0.45 + 0.55 * vel), loop: true, rel: 0.15, attack: 0.04 };
        if (n === 'bass') return { set: S[vel < 0.5 ? 'p' : 'f'] || S.p, amp: 0.75 * (0.4 + 0.6 * vel), loop: true, rel: 0.08, attack: 0.02 };
        if (n === 'ebass') return { set: S, amp: 0.6 * (0.3 + 0.7 * vel), rel: 0.08 };
        return { set: S, amp: 0.45 * (0.3 + 0.7 * vel), loop: true, rel: 0.1, attack: 0.015 };
      },
      scale: () => null, beat: now => now, log() {},
      mine: () => A().bus.voice || A().out,
    };
  }

  // ── shared controllers: one bend and one vibrato feed every note's detune ──
  function ctl() {
    const A = st.ad.ctx(); if (st.nodes && st.ctx === A) return st.nodes;
    st.ctx = A;
    const bend = A.createConstantSource(); bend.offset.value = st.bend * st.bendRange * 100; bend.start();
    const lfo = A.createOscillator(), depth = A.createGain(); lfo.frequency.value = 5.6; depth.gain.value = st.mod * 45; lfo.connect(depth); lfo.start();
    const volOf = {};                                   // one volume node per channel the keyboard plays into
    const vol = dest => { const k = dest.__kbid || (dest.__kbid = 'd' + Math.random()); if (!volOf[k]) { const g = A.createGain(); g.gain.value = st.vol; g.connect(dest); volOf[k] = g; } return volOf[k]; };
    return (st.nodes = { bend, depth, vol, volOf });
  }
  function velAt(e, key) { if (!st.touch || !key) return st.vel; const r = key.getBoundingClientRect(); return Math.max(0.15, Math.min(1, 0.25 + 0.85 * (e.clientY - r.top) / r.height)); }
  function snap(m) {
    if (!st.inkey) return m; const sc = st.ad.scale(); if (!sc) return m;
    for (let k = 0; k < 7; k++) for (const d of [0, -1, 1]) { const x = m + d * k; if (sc.steps.includes((((x - sc.root) % 12) + 12) % 12)) return x; }
    return m;
  }
  function instNow() { if (!st.ad) return null; return st.choice === 'lead' ? (st.ad.lead() || st.ad.list()[0].id) : st.choice; }

  // ── one note ──
  // sound note m of instrument n at time t; returns its voice ({ dead } for a one-shot, or one that can't sound yet)
  function sound(n, m, vel, t, quiet) {
    const A = st.ad.ctx(), C = ctl(), info = st.ad.list().find(x => x.id === n) || { label: n };
    if (n === 'mine') {
      const buf = (window.VoiceStudio && VoiceStudio.state.buf) || (window.KraftStudio && KraftStudio.state.buf) || (window.GlassPlayer && GlassPlayer.audio && GlassPlayer.audio.voice && GlassPlayer.audio.voice.buffer);
      if (!buf) { if (!quiet) status('Record your voice first (in the voice recorder), then play it from the keys.'); return { dead: true }; }
      const src = A.createBufferSource(), g = A.createGain(), out = A.createGain(); src.buffer = buf; src.playbackRate.value = Math.pow(2, (m - 60) / 12);
      C.bend.connect(src.detune); C.depth.connect(src.detune);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9 * (0.4 + 0.6 * vel), t + 0.01); src.connect(g); g.connect(out); out.connect(C.vol(st.ad.mine())); src.start(t);
      const v = { m, n, t, vel, src, g, out, rel: 0.06, extra: [] }; src.onended = () => drop(v); return v;
    }
    if (!st.ad.ready(n)) { if (!quiet) { status(`Loading the ${info.label ? info.label.toLowerCase() : n}…`); setTimeout(() => status(''), 2500); } return { dead: true }; }
    st.ad._m = m; const sp = st.ad.spec(n, vel);
    if (sp.oneshot) { st.ad.oneshot(n, m, vel, t); st.ad.log(n, m, t, 0.3, vel); return { dead: true }; }
    if (sp.made) {                                        // an instrument the listener made: its layers play into one gain that the key releases
      const k = window.ProcPlayer.kit, g = A.createGain(), srcs = [], mk = A.createBufferSource;
      g.connect(C.vol(st.ad.dest(n))); A.createBufferSource = function () { const x = mk.call(A); srcs.push(x); return x; };
      k._route = g; try { k.play(n, m, 12, vel, t); } finally { k._route = null; A.createBufferSource = mk; }
      for (const x of srcs) { C.bend.connect(x.detune); C.depth.connect(x.detune); }
      const v = { m, n, t, vel, src: { stop: at => srcs.forEach(x => { try { x.stop(at); } catch (e) { } }), disconnect() { srcs.forEach(x => { try { C.bend.disconnect(x.detune); C.depth.disconnect(x.detune); } catch (e) { } }); } }, g, out: g, rel: 0.12, extra: [] };
      setTimeout(() => drop(v), 14000); return v;
    }
    if (sp.synth) {
      const h = st.ad.synth(n, m, vel, t, C.vol(st.ad.dest(n))); if (!h) return { dead: true };
      for (const o of h.oscs || []) if (o.detune) { C.bend.connect(o.detune); C.depth.connect(o.detune); }
      return { m, n, t, vel, synth: h, extra: [] };
    }
    if (!sp.set || !sp.set.length) return { dead: true };
    const e = nearest(sp.set, m), src = A.createBufferSource(), lp = A.createBiquadFilter(), g = A.createGain(), out = A.createGain(), extra = [];
    src.buffer = e.buf; src.playbackRate.value = Math.pow(2, (m - e.m) / 12);
    C.bend.connect(src.detune); C.depth.connect(src.detune);
    if (sp.loop && sp.wide && e.buf.duration > 0.45) { const [a, b] = loopOf(e, 0.15, e.buf.duration - 0.12); if (b - a > 0.12) { src.loop = true; src.loopStart = a; src.loopEnd = b; } }   // short sung notes: loop most of the note
    else if (sp.loop && e.buf.duration > 1.2) { const [a, b] = loopOf(e, 1.0, Math.min(4.2, e.buf.duration - 0.4)); if (b - a > 0.15) { src.loop = true; src.loopStart = a; src.loopEnd = b; } }
    lp.type = 'lowpass'; lp.frequency.value = (sp.bright ? 1800 : 2600) + 11000 * vel * vel; lp.Q.value = 0.3;
    if (sp.attack) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(sp.amp, t + sp.attack); } else g.gain.setValueAtTime(sp.amp, t);
    let head = src;
    if (sp.drive) { const pre = A.createGain(), sh = A.createWaveShaper(); pre.gain.value = sp.drive; sh.curve = st.ad.tanh(); src.connect(pre); pre.connect(sh); head = sh; lp.frequency.value = 3400; extra.push(pre, sh); }
    head.connect(lp); lp.connect(g); g.connect(out); out.connect(C.vol(st.ad.dest(n)));
    src.start(t); if (!src.loop) src.stop(t + e.buf.duration / src.playbackRate.value + 0.05);
    const v = { m, n, t, vel, src, g, lp, out, rel: sp.rel, extra }; src.onended = () => drop(v);
    return v;
  }
  function noteOn(m0, id, vel) {
    if (!st.ad) return; const A = st.ad.ctx(); if (A.state === 'suspended') A.resume();
    if (st.held.has(id)) noteOff(id);
    const n = instNow(), info = st.ad.list().find(x => x.id === n) || { drum: false, range: [0, 127] };
    let m = m0 + 12 * st.oct + st.trans; if (!info.drum && n !== 'mine') m = snap(m);
    const now = A.currentTime + 0.004, t = st.beat ? Math.max(now, st.ad.beat(now)) : now;
    light(m0, true);
    const v = sound(n, m, vel, t); v.m0 = m0;
    if (v.dead) st.held.set(id, v); else keep(id, v);
    LP.capture(id, n, m, vel, t);
  }
  function keep(id, v) {
    st.held.set(id, v); st.voices.push(v);
    while (st.voices.length > 32) { const o = st.voices.shift(); kill(o, 0.03); }
  }
  function noteOff(id) {
    const v = st.held.get(id); if (!v) return; st.held.delete(id); light(v.m0, false); LP.release(id);
    if (v.dead) return;
    if (st.sus || st.susHeld) { v.sustained = true; return; }
    kill(v);
  }
  function kill(v, fast, at) {
    if (v.gone || v.dead) return; v.gone = true; const A = st.ctx, now = Math.max(at || A.currentTime, v.t + 0.02);
    st.ad.log(v.n, v.m, v.t, Math.max(0.05, now - v.t), v.vel);
    if (v.synth) { setTimeout(() => st.ad.release(v.synth), Math.max(0, (now - A.currentTime) * 1000 - 10)); return; }
    const r = fast || v.rel; v.g.gain.cancelScheduledValues(now); v.g.gain.setValueAtTime(v.g.gain.value, now); v.g.gain.setTargetAtTime(0, now, r);
    try { v.src.stop(now + r * 7 + 0.05); } catch (e) {}
  }
  function drop(v) { const i = st.voices.indexOf(v); if (i >= 0) st.voices.splice(i, 1); for (const x of [v.src, v.lp, v.g, v.out, ...(v.extra || [])]) { try { x && x.disconnect(); } catch (e) {} } }
  function pedal(on) {
    if (on) return; if (st.sus || st.susHeld) return;
    for (const v of [...st.voices]) if (v.sustained && ![...st.held.values()].includes(v)) kill(v);
  }


  // ── the loop recorder: record what you play into a loop of 1–8 bars, then overdub more layers over it, each on any
  //    instrument. With a piece playing, the loop starts on its next bar and keeps its tempo; on its own it runs at the
  //    Tempo field's speed with a click. Quantize pulls the notes onto the beat's eighths or sixteenths. ──
  const LP = (() => {
    const L = { layers: [], cur: null, rec: false, playing: false, start: 0, dur: 0, beat: 0.6, bars: 2, meter: 4, quant: 0, click: true, sched: 0, timer: null, open: new Map(), voices: [] };
    const bibOf = v => !v ? undefined : v.beatInBar !== undefined ? v.beatInBar : (Number.isInteger(v.beat) && v.beat < 16 ? v.beat : undefined);
    function grid() {                                   // { beat, meter, next(now) }: the piece's bar grid when one is playing, else the Tempo field
      const P = window.ProcPlayer;
      if (P && P.playing && P.timeline && P.timeline.length) {
        const tl = P.timeline, down = [];
        for (let i = tl.length - 1; i >= 0 && down.length < 3; i--) { const bib = bibOf(tl[i].view); if (bib === 0 && (!down.length || down[down.length - 1].t - tl[i].t > 0.2)) down.push({ t: tl[i].t, meter: ((tl[i].view && tl[i].view.meter) || 4) / ((tl[i].view && tl[i].view.unit) || 1) }); }
        if (down.length >= 2) { const bar = down[0].t - down[1].t, meter = down[0].meter; return { beat: bar / meter, meter, next: now => { let t = down[0].t; while (t < now) t += bar; return t; } }; }
        const s = P.settings(), bpm = s.tempo || s.bpm || 100, beat = 60 / bpm;
        return { beat, meter: 4, next: now => st.ad.beat(now) };
      }
      const bpm = Math.max(40, Math.min(220, +$('kb-lp-bpm').value || 100)), beat = 60 / bpm;
      return { beat, meter: 4, next: now => now + 0.12 };
    }
    function begin() {
      const A = st.ad.ctx(), now = A.currentTime, G = grid(); L.beat = G.beat; L.meter = G.meter; L.dur = L.bars * L.meter * L.beat;
      L.free = !(window.ProcPlayer && ProcPlayer.playing); L.playing = true;
      // with a piece that marks its bars, wait for its next downbeat to be scheduled and start exactly on it
      L.pending = !L.free && ProcPlayer.timeline.some(e => bibOf(e.view) === 0); L.armT = now + 0.03;
      if (!L.pending) { L.start = G.next(now + 0.03); L.sched = L.start; }
      clearInterval(L.timer); L.timer = setInterval(tick, 40); ui();
    }
    function cycleOf(t) { return Math.floor((t - L.start) / L.dur); }
    function capture(id, n, m, vel, t) {
      if (!L.rec || !L.playing || L.pending) return;
      let off = ((t - L.start) % L.dur + L.dur) % L.dur;
      if (L.quant) { const q = L.beat / L.quant; off = Math.round(off / q) * q % L.dur; }
      const note = { n, m, vel, off, dur: 0.3, added: cycleOf(t + 0.001), t0: t }; L.cur.notes.push(note); L.open.set(id, note); draw();
    }
    function release(id) { const nt = L.open.get(id); if (!nt) return; L.open.delete(id); nt.dur = Math.max(0.06, Math.min(L.dur * 0.98, st.ctx.currentTime - nt.t0)); }
    function tick() {
      if (!L.playing) return; const A = st.ad.ctx(); ctl(); const until = A.currentTime + 0.3;
      if (L.pending) { const e = ProcPlayer.timeline.find(e => e.t >= L.armT && bibOf(e.view) === 0); if (!e) { draw(); return; } L.start = L.sched = e.t; L.pending = false; }
      while (L.sched < until) {
        const c = cycleOf(L.sched + 1e-6), c0 = L.start + c * L.dur, end = Math.min(until, c0 + L.dur);
        for (const ly of [...L.layers, ...(L.cur ? [L.cur] : [])]) for (const nt of ly.notes) {
          if (ly.mute || c <= nt.added) continue;
          const t = c0 + nt.off; if (t < L.sched - 1e-6 || t >= end) continue;
          const v = sound(nt.n, nt.m, nt.vel, Math.max(t, A.currentTime + 0.005), true); if (v.dead) continue;
          L.voices.push(v); kill(v, null, t + nt.dur);
          L.voices = L.voices.filter(x => !x.gone || x.t > A.currentTime - 8);
        }
        if (L.click && L.free) for (let k = 0; k < L.bars * L.meter; k++) { const t = c0 + k * L.beat; if (t >= L.sched - 1e-6 && t < end) tickSound(t, k % L.meter === 0); }
        L.sched = end;
      }
      draw();
    }
    function tickSound(t, strong) {                    // the click: a short burst of filtered noise, the downbeat brighter
      const A = st.ctx, n = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), b = A.createBuffer(1, Math.floor(A.sampleRate * 0.03), A.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (A.sampleRate * 0.004));
      n.buffer = b; f.type = 'bandpass'; f.frequency.value = strong ? 3200 : 2000; f.Q.value = 3; g.gain.value = strong ? 0.5 : 0.3;
      n.connect(f); f.connect(g); g.connect(A.destination); n.start(t); n.onended = () => { n.disconnect(); f.disconnect(); g.disconnect(); };
    }
    function rec() {
      if (!st.ad) return;
      if (L.rec) { L.rec = false; if (L.cur && L.cur.notes.length) L.layers.push(L.cur); L.cur = null; L.open.clear(); ui(); return; }
      if (!L.playing) begin();
      L.cur = { notes: [], inst: instNow() }; L.rec = true; ui();
    }
    function play() { if (L.playing) stop(); else if (L.layers.length || L.cur) begin(); else status('Nothing in the loop yet: press Loop record and play.'); }
    function stop() { L.playing = false; if (L.rec) rec(); clearInterval(L.timer); L.voices.forEach(v => kill(v, 0.03)); L.voices = []; ui(); draw(); }
    function undo() { if (L.rec && L.cur && L.cur.notes.length) { L.cur.notes = []; } else L.layers.pop(); ui(); draw(); }
    function clear() { stop(); L.layers = []; L.cur = null; ui(); draw(); }
    function ui() {
      const r = $('kb-lp-rec'), p = $('kb-lp-play'); r.classList.toggle('on', L.rec); r.textContent = L.rec ? (L.layers.length ? 'Stop overdub' : 'Stop recording') : (L.layers.length ? 'Overdub' : 'Loop record');
      p.textContent = L.playing ? 'Stop loop' : 'Play loop'; p.classList.toggle('on', L.playing);
      $('kb-lp-undo').disabled = !L.layers.length && !(L.cur && L.cur.notes.length); $('kb-lp-bars').disabled = L.layers.length > 0 || L.playing;
      const n = L.layers.reduce((a, l) => a + l.notes.length, 0) + (L.cur ? L.cur.notes.length : 0);
      $('kb-lp-info').textContent = L.playing ? `${L.bars} bar${L.bars > 1 ? 's' : ''} · ${Math.round(60 / L.beat)} BPM${L.free ? '' : ' (the piece\'s)'} · ${L.layers.length} layer${L.layers.length === 1 ? '' : 's'} · ${n} notes${L.rec ? ' · recording' : ''}` : n ? `${L.layers.length} layer${L.layers.length === 1 ? '' : 's'}, ${n} notes (stopped)` : '';
    }
    function draw() {
      const c = $('kb-lp-canvas'); if (!c) return; const r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
      const g = c.getContext('2d'), W = c.width, H = c.height; g.clearRect(0, 0, W, H);
      const steps = L.bars * L.meter; g.fillStyle = 'rgba(127,127,127,.18)'; for (let k = 0; k <= steps; k++) g.fillRect(k / steps * W, 0, k % L.meter ? 1 : 2, H);
      const all = [...L.layers.map((l, i) => [l, i]), ...(L.cur ? [[L.cur, L.layers.length]] : [])], cols = ['#2e8b6e', '#e8a23a', '#7fb7d9', '#c8b6ff', '#e06f6f', '#9bd17e'];
      for (const [ly, i] of all) { g.fillStyle = cols[i % cols.length]; for (const nt of ly.notes) { const x = nt.off / (L.dur || 1) * W, w = Math.max(2, nt.dur / (L.dur || 1) * W), y = H - 4 - ((nt.m % 36) / 36) * (H - 8); g.fillRect(x, y - 2, w, 4); } }
      if (L.playing && !L.pending && st.ctx) { const ph = ((st.ctx.currentTime - L.start) % L.dur + L.dur) % L.dur / L.dur; if (st.ctx.currentTime >= L.start) { g.fillStyle = L.rec ? '#e06f6f' : '#fff'; g.fillRect(ph * W, 0, 2, H); } }
    }
    function wire() {
      $('kb-lp-rec').onclick = rec; $('kb-lp-play').onclick = play; $('kb-lp-undo').onclick = undo; $('kb-lp-clear').onclick = clear;
      $('kb-lp-bars').onchange = e => { L.bars = +e.target.value; draw(); };
      $('kb-lp-q').onchange = e => { L.quant = +e.target.value; };
      $('kb-lp-click').onchange = e => { L.click = e.target.checked; };
      ui(); draw();
    }
    return { capture, release, wire, state: L, rec, play, stop, clear, undo };
  })();

  // ── the keys ──
  // two preferences shared by every keyboard on the site: big keys (one and a half octaves, taller) and haptics
  const KP = { get(k, d) { try { const v = localStorage.getItem('kb.' + k); return v === null ? d : v === '1'; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('kb.' + k, v ? '1' : '0'); } catch (e) { } } };
  const touchDev = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, canBuzz = touchDev && typeof navigator !== 'undefined' && 'vibrate' in navigator;
  let owed = false;                                     // a tick the browser refused before the page was first tapped: paid on release
  const buzz = () => { if (canBuzz && KP.get('haptic', true)) { try { owed = !navigator.vibrate(30); } catch (e) { } } };   // a short tick, like a key bottoming out
  const payBuzz = () => { if (owed) { owed = false; try { navigator.vibrate(30); } catch (e) { } } };
  // turning Haptics on runs a test and says what happened, since a phone can silently ignore web vibration
  const hapTest = out => {
    if (!out) return;
    if (!canBuzz) { out.textContent = 'This browser can\'t vibrate. On Android, open the page in Chrome.'; return; }
    let ok = false; try { ok = navigator.vibrate([80]); } catch (e) { }
    out.textContent = ok ? 'Test buzz sent. Felt nothing? The phone is blocking it: take it off Mute, and turn up vibration (Settings, Sounds and vibration, Vibration intensity).' : 'The browser refused to vibrate. Tap the page once, then try again.';
  };
  function light(m, on) { const k = document.querySelector(`#kb-keys [data-m="${m}"]`); if (k) k.classList.toggle('down', on); }
  function build() {
    const box = $('kb-keys'); box.innerHTML = '';
    const w = box.getBoundingClientRect().width || 600, big = KP.get('big', false); box.classList.toggle('big', big); st.lo = 48; st.hi = big ? 65 : w < 420 ? 64 : w < 640 ? 67 : 72;   // big: C to F an octave up, 11 white keys
    let wi = 0; const nW = [...Array(st.hi - st.lo + 1).keys()].filter(i => WHITES.includes((st.lo + i) % 12)).length;
    for (let m = st.lo; m <= st.hi; m++) {
      const pc = m % 12, black = !WHITES.includes(pc), k = document.createElement('div');
      k.className = 'kb-key ' + (black ? 'black' : 'white'); k.dataset.m = m; k.setAttribute('aria-label', NAMES[pc] + (Math.floor(m / 12) - 1));
      if (black) { k.style.left = `calc(${(wi / nW) * 100}% - ${100 / nW * 0.32}%)`; k.style.width = `${100 / nW * 0.64}%`; }
      else { k.style.left = `${(wi / nW) * 100}%`; k.style.width = `${100 / nW}%`; wi++; }
      const pk = PC_KEYS[m - st.lo]; if (pk && !black) k.innerHTML = `<span>${pk.toUpperCase()}</span>`;
      box.appendChild(k);
    }
    shade(); octText();
  }
  function wire() {
    const box = $('kb-keys'), down = new Map();
    const at = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest('.kb-key'); };
    box.addEventListener('pointerdown', e => { e.preventDefault(); const k = at(e); if (!k) return; box.setPointerCapture(e.pointerId); buzz(); down.set(e.pointerId, +k.dataset.m); noteOn(+k.dataset.m, 'p' + e.pointerId, velAt(e, k)); });
    box.addEventListener('pointermove', e => { if (!down.has(e.pointerId)) return; const k = at(e); if (!k || +k.dataset.m === down.get(e.pointerId)) return; buzz(); noteOff('p' + e.pointerId); down.set(e.pointerId, +k.dataset.m); noteOn(+k.dataset.m, 'p' + e.pointerId, velAt(e, k)); });
    const up = e => { payBuzz(); if (!down.has(e.pointerId)) return; down.delete(e.pointerId); noteOff('p' + e.pointerId); };
    const bigC = $('kb-big'), hapC = $('kb-hap');
    if (bigC) { bigC.checked = KP.get('big', false); bigC.addEventListener('change', () => { KP.set('big', bigC.checked); build(); }); }
    if (hapC) { if (touchDev) { $('kb-hap-lab').hidden = false; hapC.checked = canBuzz && KP.get('haptic', true); hapC.addEventListener('change', () => { KP.set('haptic', hapC.checked); if (hapC.checked) hapTest($('kb-hap-out')); else $('kb-hap-out').textContent = ''; }); } }
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); ['contextmenu', 'selectstart', 'dragstart'].forEach(t => box.addEventListener(t, e => e.preventDefault(), true));
    const typing = () => /input|select|textarea/i.test(document.activeElement && document.activeElement.tagName) && !(document.activeElement.type === 'range' || document.activeElement.type === 'checkbox');
    document.addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing()) return;
      const k = e.key.toLowerCase();
      if (e.code === 'Space' && !(document.activeElement && /button/i.test(document.activeElement.tagName))) { e.preventDefault(); if (!e.repeat) { st.susHeld = true; susUI(); } return; }
      if (e.repeat) return;
      if (k === 'z' || k === 'x') { setOct(st.oct + (k === 'x' ? 1 : -1)); return; }
      const i = PC_KEYS.indexOf(k); if (i < 0 || st.lo + i > st.hi + 5) return; e.preventDefault(); noteOn(st.lo + i, 'k' + k, st.vel);
    });
    document.addEventListener('keyup', e => {
      if (e.code === 'Space' && st.susHeld) { st.susHeld = false; susUI(); pedal(false); return; }
      const k = e.key.toLowerCase(); if (PC_KEYS.includes(k)) noteOff('k' + k);
    });
    window.addEventListener('blur', () => { [...st.held.keys()].forEach(noteOff); st.susHeld = false; susUI(); pedal(false); });
    let rt, lastW = innerWidth; window.addEventListener('resize', () => { if (Math.abs(innerWidth - lastW) < 2) return; lastW = innerWidth; clearTimeout(rt); rt = setTimeout(build, 200); });  // width only: phones fire resize as the address bar slides
  }
  // chord chart on the keys (chordshow.js): sounding pitch = the key's note + octave + transpose
  let chPanel = null, chOn = null;
  function chPaint() { if (window.ChordShow && chPanel) ChordShow.paint(document.querySelectorAll('#kb-keys .kb-key'), k => +k.dataset.m + 12 * st.oct + st.trans, chOn); }
  function chWire() {
    if (chPanel || !window.ChordShow || !$('kb-chords')) return;
    chPanel = ChordShow.panel({ onChange: c => { chOn = c; chPaint(); }, onPlay: c => {
      const keys = document.querySelectorAll('#kb-keys .kb-key'), v = ChordShow.paint(keys, k => +k.dataset.m + 12 * st.oct + st.trans, c);
      v.forEach((m, i) => setTimeout(() => noteOn(m - 12 * st.oct - st.trans, 'chd' + i, 0.7), i * 30)); setTimeout(() => v.forEach((m, i) => noteOff('chd' + i)), 1400);
    } });
    $('kb-chords').appendChild(chPanel);
  }
  function shade() {
    chWire(); chPaint();
    const sc = st.ad && st.ad.scale();
    document.querySelectorAll('#kb-keys .kb-key').forEach(k => { const pc = (+k.dataset.m + 12 * st.oct + st.trans) % 12; k.classList.toggle('inkey', !!sc && sc.steps.includes(((pc - sc.root) % 12 + 12) % 12)); k.classList.toggle('root', !!sc && ((pc - sc.root) % 12 + 12) % 12 === 0); });
    $('kb-scale').textContent = sc ? `Piece: ${sc.name}` : '';
  }
  const noteName = m => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
  function octText() { $('kb-oct').textContent = `${noteName(st.lo + 12 * st.oct + st.trans)}–${noteName(st.hi + 12 * st.oct + st.trans)}`; }
  function setOct(o) { st.oct = Math.max(-3, Math.min(3, o)); octText(); shade(); }
  function susUI() { const b = $('kb-sus'), on = st.sus || st.susHeld; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Sustain on' : 'Sustain'; }
  function status(t) { $('kb-status').textContent = t; }

  // ── the instrument dial: a knob with a click per instrument ──
  function dial(host, n, value, onChange) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 64 64'); svg.setAttribute('class', 'kb-dial'); svg.setAttribute('tabindex', '0'); svg.setAttribute('role', 'slider');
    svg.setAttribute('aria-label', 'Keyboard instrument'); svg.setAttribute('aria-valuemin', 0); svg.setAttribute('aria-valuemax', n - 1);
    const A0 = -135, A1 = 135, ang = i => A0 + (A1 - A0) * (n > 1 ? i / (n - 1) : 0), pt = (a, r) => [32 + r * Math.sin(a * Math.PI / 180), 32 - r * Math.cos(a * Math.PI / 180)];
    for (let i = 0; i < n; i++) { const [x1, y1] = pt(ang(i), 27), [x2, y2] = pt(ang(i), 31), l = document.createElementNS(NS, 'line'); l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); l.setAttribute('class', 'kb-tick'); svg.appendChild(l); }
    const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', 32); c.setAttribute('cy', 32); c.setAttribute('r', 23); c.setAttribute('class', 'kb-knob'); svg.appendChild(c);
    const p = document.createElementNS(NS, 'line'); p.setAttribute('x1', 32); p.setAttribute('y1', 32); p.setAttribute('class', 'kb-ptr'); svg.appendChild(p);
    let v = value;
    const draw = () => { const [x, y] = pt(ang(v), 18); p.setAttribute('x2', x); p.setAttribute('y2', y); svg.setAttribute('aria-valuenow', v); };
    const set = (i, fire) => { i = Math.max(0, Math.min(n - 1, i)); if (i === v && !fire) return; v = i; draw(); if (fire) onChange(v); };
    let drag = null;
    svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); drag = { y: e.clientY, x: e.clientX, v }; e.preventDefault(); });
    svg.addEventListener('pointermove', e => { if (!drag) return; const d = (drag.y - e.clientY + e.clientX - drag.x) / 14; set(drag.v + Math.round(d), true); });
    svg.addEventListener('pointerup', e => { if (drag && Math.abs(e.clientY - drag.y) + Math.abs(e.clientX - drag.x) < 4) set(v + 1 >= n ? 0 : v + 1, true); drag = null; });
    svg.addEventListener('wheel', e => { e.preventDefault(); set(v + (e.deltaY > 0 ? -1 : 1), true); }, { passive: false });
    svg.addEventListener('keydown', e => { if (['ArrowRight', 'ArrowUp'].includes(e.key)) { set(v + 1, true); e.preventDefault(); } if (['ArrowLeft', 'ArrowDown'].includes(e.key)) { set(v - 1, true); e.preventDefault(); } });
    host.appendChild(svg); draw();
    return { set: i => set(i, false), get: () => v };
  }
  let D = null, opts = [];
  // the instrument screen: the choice in large type, where it sits in the list, ◀ ▶ to step; tapped, every instrument
  function buildDial() {
    opts = ['lead', ...st.ad.list().map(x => x.id), 'mine'];
    if (!opts.includes(st.choice)) st.choice = 'lead';
    instText();
  }
  function step(d) { const i = opts.indexOf(st.choice); st.choice = opts[(i + d + opts.length) % opts.length]; instText(); autoOct(); }
  function section(n) {                                  // which part of the list a choice belongs to
    if (n === 'lead') return 'LEAD'; if (n === 'mine') return 'YOUR VOICE';
    const P = window.ProcPlayer, band = P && P.cfg ? P.cfg.instruments || [] : [], gs = P && P.settings ? ((P.settings().guests || {}).list || []).map(g => g.inst) : [];
    return band.includes(n) ? 'THE BAND' : gs.includes(n) ? 'ADDED TO THE BAND' : st.extra.has(n) ? 'ON THE KEYS' : 'THE BAND';
  }
  function choose(n) {
    const P = window.ProcPlayer;
    if (n !== 'lead' && n !== 'mine' && !st.ad.list().some(x => x.id === n)) {   // not in the band: it joins the keys only
      if (n.startsWith('my:') && window.Proc && P && !P.INSTRUMENTS[n]) { const r = Proc.made.list().find(x => Proc.made.key(x.id) === n); if (r) Proc.made.define(r); }
      if (!P || !P.INSTRUMENTS[n]) return; const k = P.ensureKit(); if (!k.bus[n]) k.addBus(n); st.extra.add(n); st.ad.ready(n);
    }
    st.choice = n; buildDial(); autoOct();
  }
  function openList() {
    if (!window.InstPick) return; const P = window.ProcPlayer, L = st.ad.list(), lab = id => labelOf(id);
    const band = P && P.cfg ? (P.cfg.instruments || []) : L.map(x => x.id), gs = P && P.settings ? ((P.settings().guests || {}).list || []).map(g => g.inst) : [];
    const groups = [{ label: 'Playing now', open: true, items: [{ id: '@lead', label: 'Lead', note: 'Whichever instrument has the tune: ' + labelOf(st.ad.lead()) }]
        .concat(L.filter(x => band.includes(x.id)).map(x => ({ id: x.id, label: x.label, note: 'In the band' })))
        .concat(L.filter(x => gs.includes(x.id) && !band.includes(x.id)).map(x => ({ id: x.id, label: x.label, note: 'Added to the band' })))
        .concat(L.filter(x => st.extra.has(x.id) && !band.includes(x.id) && !gs.includes(x.id)).map(x => ({ id: x.id, label: x.label, note: 'On the keys' })))
        .concat([{ id: '@mine', label: 'Your voice', note: 'Sing into the microphone' }]) }];
    if (P && P.instGroups) for (const g of P.instGroups(new Set(L.map(x => x.id)), { machines: true })) groups.push(g);
    const cur = st.choice === 'lead' ? '@lead' : st.choice === 'mine' ? '@mine' : st.choice;   // the two special choices can't be mistaken for an instrument named 'lead'
    InstPick.open($('kb-lcd'), { title: 'Play on the keys', groups, current: cur, onPick: id => choose(id === '@lead' ? 'lead' : id === '@mine' ? 'mine' : id) });
  }
  function labelOf(n) { if (n === 'mine') return 'Your voice'; const x = st.ad.list().find(y => y.id === n); return x ? x.label : n; }
  function instText() {
    const n = instNow(), i = opts.indexOf(st.choice); $('kb-inst').textContent = st.choice === 'lead' ? `Lead: ${labelOf(n)}` : labelOf(n); st.inst = n;
    const top = $('kb-lcd-top'); if (top) top.textContent = `${i + 1} / ${opts.length} · ${section(st.choice)}`;
    const lcd = $('kb-lcd'); if (lcd) lcd.setAttribute('aria-label', `Instrument: ${$('kb-inst').textContent}, ${i + 1} of ${opts.length}. Open the list`);
    drones();
  }
  // the harmonium's drone stops sit under the keys while the harmonium is on them (Proc.Drones); they start in the piece's key
  let hmD = null;
  function drones() {
    const P = window.ProcPlayer, want = st.inst === 'harmonium' && window.Proc && Proc.Drones && P && P.ensureKit && !window.VoiceHost;
    if (!want) { if (hmD) { hmD.stopAll(); hmD.el.remove(); hmD.bel.remove(); hmD = null; } return; }
    if (hmD) return;
    const k = P.ensureKit(); if (!k.bus.harmonium) k.addBus('harmonium');
    hmD = Proc.Drones.panel(k, () => k.bus.harmonium); const sc = st.ad.scale && st.ad.scale(); if (sc) hmD.setKeyUI(sc.root);
    const top = $('kb-lcd').closest('.kb-top'); top.parentNode.insertBefore(hmD.el, top.nextSibling); hmD.el.after(hmD.bel);   // the bellows sit right above the keys, lined up with the keys' left edge (not the bend and mod wheels)
    const bel = hmD.bel, align = () => { if (!bel.isConnected) return; bel.style.marginLeft = '0px'; const d = $('kb-keys').getBoundingClientRect().left - bel.getBoundingClientRect().left; bel.style.marginLeft = Math.max(0, Math.round(d)) + 'px'; };
    align(); if (window.ResizeObserver) new ResizeObserver(align).observe($('kb-keys'));
  }
  function autoOct() {                                     // put the keys where the instrument lives
    const n = instNow(), x = st.ad.list().find(y => y.id === n); if (!x) return;
    const dk = x.drum && st.ad.drumKeys ? st.ad.drumKeys(n) : [], mid = x.drum ? (dk.length ? dk[Math.floor(dk.length / 2)] : 42) : (x.range[0] + x.range[1]) / 2, keysMid = (st.lo + st.hi) / 2;
    setOct(Math.round((mid - keysMid) / 12));
  }

  // ── MIDI ──
  async function midi() {
    if (!navigator.requestMIDIAccess) { status('This browser has no Web MIDI (Chrome, Edge and Opera do).'); return; }
    try {
      const acc = await navigator.requestMIDIAccess(); st.midi = acc; const ins = [...acc.inputs.values()];
      const hook = i => i.onmidimessage = ev => {
        const [s, a, b] = ev.data, cmd = s & 0xf0;
        if (cmd === 0x90 && b > 0) noteOn(a - 12 * st.oct - st.trans, 'm' + a, b / 127);
        else if (cmd === 0x80 || (cmd === 0x90 && b === 0)) noteOff('m' + a);
        else if (cmd === 0xb0 && a === 64) { st.sus = b >= 64; susUI(); pedal(st.sus); }
        else if (cmd === 0xb0 && a === 1) { $('kb-mod').value = b / 127; $('kb-mod').dispatchEvent(new Event('input')); }
        else if (cmd === 0xb0 && a === 7) { $('kb-vol').value = 1.5 * b / 127; $('kb-vol').dispatchEvent(new Event('input')); }
        else if (cmd === 0xe0) { const x = ((b << 7) | a) - 8192; setBend(x / 8192); $('kb-bend').value = x / 8192; }
      };
      ins.forEach(hook); acc.onstatechange = () => [...acc.inputs.values()].forEach(hook);
      status(ins.length ? `MIDI: ${ins.map(i => i.name).join(', ')}` : 'MIDI is on; no keyboard is connected yet.');
      $('kb-midi').classList.add('on');
    } catch (e) { status('MIDI was not allowed.'); }
  }
  function setBend(x) { st.bend = x; if (st.nodes) st.nodes.bend.offset.setTargetAtTime(x * st.bendRange * 100, st.ctx.currentTime, 0.008); }

  window.addEventListener('DOMContentLoaded', () => {
    if (!$('kb-keys')) return;
    const start = () => {
      st.ad = window.ProcPlayer ? procAdapter() : window.GlassPlayer ? glassAdapter() : null; if (!st.ad) return setTimeout(start, 200);
      build(); wire(); buildDial(); autoOct();
      $('kb-prev').addEventListener('click', () => step(-1)); $('kb-next').addEventListener('click', () => step(1));
      $('kb-lcd').addEventListener('click', openList);
      $('kb-lcd').addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); } });
      $('kb-oct-down').onclick = () => setOct(st.oct - 1); $('kb-oct-up').onclick = () => setOct(st.oct + 1);
      $('kb-trans').onchange = e => { st.trans = +e.target.value; octText(); shade(); };
      $('kb-vel').oninput = e => { st.vel = +e.target.value; $('kb-vel-out').textContent = Math.round(st.vel * 127); }; $('kb-vel-out').textContent = Math.round(st.vel * 127);
      $('kb-touch').onchange = e => { st.touch = e.target.checked; };
      $('kb-vol').oninput = e => { st.vol = +e.target.value; if (st.nodes) for (const g of Object.values(st.nodes.volOf)) g.gain.setTargetAtTime(st.vol, st.ctx.currentTime, 0.03); };
      $('kb-mod').oninput = e => { st.mod = +e.target.value; if (st.nodes) st.nodes.depth.gain.setTargetAtTime(st.mod * 45, st.ctx.currentTime, 0.05); };
      const bend = $('kb-bend'); bend.oninput = () => setBend(+bend.value);
      const spring = () => { bend.value = 0; setBend(0); }; bend.addEventListener('pointerup', spring); bend.addEventListener('pointercancel', spring); bend.addEventListener('keyup', spring); bend.addEventListener('touchend', spring);
      $('kb-brange').onchange = e => { st.bendRange = +e.target.value; setBend(st.bend); };
      $('kb-sus').onclick = () => { st.sus = !st.sus; susUI(); pedal(st.sus); };
      $('kb-inkey').onchange = e => { st.inkey = e.target.checked; }; $('kb-beat').onchange = e => { st.beat = e.target.checked; };
      if (!window.ProcPlayer) { $('kb-inkey-lab').hidden = true; $('kb-beat-lab').hidden = true; }
      $('kb-midi').onclick = midi;
      LP.wire();
      setInterval(() => { if (st.choice === 'lead') { const before = st.inst; instText(); if (before && before !== st.inst) autoOct(); } shade(); }, 1000);
      if (window.OedioExplain) window.OedioExplain.addAll({
        '.kb-lcdbox': ['Instrument', 'What the keys play. Step with ◀ ▶, or tap the screen to choose from every instrument.'],
        '#kb-sus': ['Sustain', 'Keeps notes ringing after you let go. Tap it, or hold Space.'],
        '#kb-bend-lab': ['Pitch bend', 'Bends the notes up or down, and springs back when you let go.'],
        '#kb-mod-lab': ['Modulation', 'Adds a wobble (vibrato) to every note.'],
        '#kb-vol-lab': ['Volume', 'How loud the keyboard is against the music.'],
        '#kb-vel-lab': ['Velocity', 'How hard each note is struck. With Touch on, press lower on a key to play harder.'],
        '#kb-oct-lab': ['Octave and transpose', 'Moves the keys up or down, by octaves or by semitones.'],
        '#kb-big-lab': ['Big keys', 'Shows one and a half octaves with larger, taller keys, easier to hit on a phone. Use Octave to move them.'],
        '#kb-hap-lab': ['Haptics', 'Your phone gives a short tick each time you strike a key. Works on Android when the phone is not on Mute; iPhones do not let web pages vibrate.'],
        '#kb-inkey-lab': ['In key', 'Moves wrong notes to the nearest right one, so everything fits.'],
        '#kb-beat-lab': ['On the beat', 'Each note waits for the next beat of the piece before it sounds, so it lands in time.'],
        '#kb-lp-rec': ['Loop record', 'Records what you play and repeats it. Press once to start and again to stop. Press again to add another layer on top.'],
        '#kb-lp-play': ['Play loop', 'Starts or stops the loop (the layers are kept until Clear).'],
        '#kb-lp-undo': ['Undo layer', 'Removes the last layer recorded (or the notes of the layer being recorded).'],
        '#kb-lp-bars': ['Loop length', 'How long the loop is: 1, 2, 4 or 8 bars. Set it before you record.'],
        '#kb-lp-q': ['Quantize', 'Tidies up the timing of what you recorded.'],
        '#kb-midi': ['MIDI', 'Play from a MIDI keyboard plugged into this computer (Chrome, Edge or Opera): notes with their velocity, the sustain pedal, the pitch and mod wheels and the volume slider.'],
      });
    };
    start();
  });
  // the band changed (an instrument was added or removed): rebuild the dial; with a name, switch the keys to that instrument
  function refresh(choice) { if (!st.ad || !$('kb-lcd')) return; if (choice) st.choice = choice; else if (st.choice !== 'lead' && st.choice !== 'mine' && !st.ad.list().some(x => x.id === st.choice)) st.choice = 'lead'; buildDial(); if (choice) autoOct(); }
  window.OedioKeys = { state: st, noteOn, noteOff, instNow, loop: LP, refresh, choose };
})();
