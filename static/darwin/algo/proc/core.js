/* Process music core: the shared engine under AlgoRiley and AlgoReich.
   A score (deterministic, seeded, stepped) says what each player does; this file plays it on recorded instruments, draws it,
   takes the listener's controls at step boundaries (so a saved session replays exactly), and exports audio, MIDI and the
   session. Recordings come from the same library as AlgoGlass (samples/manifest.json). The acoustic instruments are only
   ever recordings. The one exception is AlgoKraft's electronic instruments, whose originals were themselves circuits
   (Minimoog, ARP Odyssey, string machine, rhythm unit): those are modelled the way the circuits work (detuned
   oscillators that drift, a four-pole resonant low-pass with its own envelope, a little drive), not imitated. */
(function () {
  'use strict';
  const BASE = '/static/darwin/algo/glass/samples/';

  // ── seeded randomness for scores ──
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ── the instruments: where each one's recordings are in the manifest, and how it is played ──
  //  mallet: struck and left to ring; held: a sustained recording, looped for long notes; bowed: Iowa strings with a
  //  player's vibrato; piano: the Salamander grand with its damper; choir: four sections; clap: one-shots
  const INSTRUMENTS = {
    piano:    { label: 'Piano', type: 'piano', range: [33, 100], pan: -0.2, send: 0.3 },
    marimba:  { label: 'Marimba', type: 'mallet', set: m => m.proc.marimba, range: [41, 96], pan: 0.15, send: 0.28, ring: 1.6 },
    vibes:    { label: 'Vibraphone', type: 'mallet', set: m => m.proc.vibes, range: [53, 89], pan: 0.3, send: 0.36, ring: 3.2 },
    glock:    { label: 'Glockenspiel', type: 'mallet', set: m => m.proc.glock, range: [79, 108], pan: -0.35, send: 0.34, ring: 2.2 },
    claps:    { label: 'Claps', type: 'clap', set: m => m.proc.claps, range: [0, 127], pan: 0, send: 0.25 },
    organ:    { label: 'Organ', type: 'held', set: m => ({ p: m.ens.ren8, f: m.ens.renfull }), range: [36, 84], pan: -0.1, send: 0.35, gain: 0.32, drive: 2 },
    pipe:     { label: 'Pipe organ', type: 'held', set: m => ({ p: m.organ }), range: [24, 96], pan: 0, send: 0.4, gain: 0.4 },
    saxello:  { label: 'Soprano sax', type: 'held', set: m => ({ p: m.ens.saxello }), range: [56, 87], pan: 0.2, send: 0.38, gain: 0.4 },
    tenorsax: { label: 'Tenor sax', type: 'held', set: m => m.proc.tenorsax, range: [44, 76], pan: -0.25, send: 0.36, gain: 0.42 },
    clarinet: { label: 'Clarinet', type: 'held', set: m => m.proc.clarinet, short: m => m.proc.clarinetstac, range: [50, 89], pan: 0.25, send: 0.38, gain: 0.42 },
    flute:    { label: 'Flute', type: 'held', set: m => ({ p: m.ens.flute }), range: [60, 96], pan: 0.35, send: 0.4, gain: 0.32 },
    violin:   { label: 'Violin', type: 'bowed', set: m => m.violin2, range: [55, 96], pan: 0.3, send: 0.4, gain: 0.42 },
    cello:    { label: 'Cello', type: 'bowed', set: m => m.cello, range: [36, 72], pan: -0.15, send: 0.36, gain: 0.5 },
    choir:    { label: 'Choir', type: 'choir', set: m => m.choir, range: [45, 79], pan: 0.05, send: 0.45 },
    // AlgoKraft: electronic instruments of the 1970s, modelled as circuits; the voices are the recorded choir, filtered
    // like the tape loops of a Mellotron or the optical discs of a Vako Orchestron
    moog:     { label: 'Bass synth', type: 'synth', voice: 'bass', range: [24, 60], pan: 0, send: 0.08, gain: 0.26, gm: 38 },
    lead:     { label: 'Lead synth', type: 'synth', voice: 'lead', range: [55, 96], pan: 0.12, send: 0.3, gain: 0.2, gm: 81 },
    strings:  { label: 'String machine', type: 'synth', voice: 'strings', range: [43, 89], pan: -0.1, send: 0.42, gain: 0.11, gm: 50 },
    seq:      { label: 'Sequencer', type: 'synth', voice: 'seq', range: [43, 91], pan: -0.25, send: 0.22, gain: 0.14, gm: 87 },
    vox:      { label: 'Vox machine', type: 'choir', machine: true, set: m => m.choir, range: [45, 79], pan: 0.18, send: 0.5, gm: 54 },
    edrums:   { label: 'Electronic drums', type: 'edrum', drum: true, range: [0, 127], pan: 0, send: 0.12, gain: 0.38 },
    road:     { label: 'Road and rail', type: 'fx', range: [0, 127], pan: 0, send: 0.3, gain: 0.35, nomidi: true },
    // AlgoMiles and AlgoColtrane: jazz instruments, all recordings (samples/jazz, see tools/prepjazz.py)
    trumpet:  { label: 'Trumpet', type: 'held', set: m => m.jazz.trumpet, short: m => m.jazz.trumpetstac, vib: m => m.jazz.trumpetvib, range: [52, 84], pan: 0.12, send: 0.32, gain: 0.42, gm: 56, air: true },
    harmon:   { label: 'Harmon trumpet', type: 'held', set: m => m.jazz.harmon, range: [55, 82], pan: 0.1, send: 0.38, gain: 0.5, gm: 59, air: true },
    tenor:    { label: 'Tenor sax', type: 'held', set: m => m.jazz.tenor, short: m => m.jazz.tenorstac, vib: m => m.proc.tenorsax, range: [44, 80], pan: -0.15, send: 0.3, gain: 0.42, gm: 66, air: true },
    soprano:  { label: 'Soprano sax', type: 'held', set: m => ({ p: m.jazz.soprano.p }), short: m => m.jazz.saxellostac, vib: m => ({ p: m.jazz.soprano.v }), range: [56, 88], pan: 0.18, send: 0.34, gain: 0.36, gm: 64, air: true },
    bassclar: { label: 'Bass clarinet', type: 'held', set: m => m.jazz.bassclar, range: [37, 76], pan: -0.3, send: 0.3, gain: 0.45, gm: 71, air: true },
    rhodes:   { label: 'Electric piano', type: 'keys', set: m => m.jazz.rhodes, range: [29, 96], pan: -0.2, send: 0.25, gain: 0.5, gm: 4 },
    guitar:   { label: 'Electric guitar', type: 'pluck', set: m => m.jazz.guitar, short: m => m.jazz.guitarstac, range: [40, 86], pan: 0.35, send: 0.25, gain: 0.42, gm: 27, drive: 1.8 },
    upright:  { label: 'Double bass', type: 'pluck', set: m => m.jazz.upright, range: [28, 60], pan: -0.05, send: 0.12, gain: 0.85, gm: 32, ring: 0.9 },
    ebass:    { label: 'Electric bass', type: 'pluck', set: m => ({ p: m.ens.ebass }), range: [26, 55], pan: 0, send: 0.08, gain: 0.7, gm: 33, ring: 0.6 },
    kit:      { label: 'Drums', type: 'kit', drum: true, set: m => m.jazz.kit, range: [0, 127], pan: 0, send: 0.18, gain: 0.45 },
    perc:     { label: 'Percussion', type: 'kit', drum: true, set: m => m.jazz.perc, range: [0, 127], pan: 0.3, send: 0.3, gain: 0.45 },
    // AlgoEno: his synthesizers as circuits (a soft sine-and-triangle voice like the EMS Synthi lines of Discreet Music,
    // slow pads, low drones), landscape textures made from filtered noise, and the tam-tam
    soft:     { label: 'Synthi', type: 'synth', voice: 'soft', range: [43, 91], pan: 0.1, send: 0.45, gain: 0.15, gm: 88 },
    pad:      { label: 'Pad synth', type: 'synth', voice: 'pad', range: [36, 88], pan: -0.1, send: 0.55, gain: 0.09, gm: 89 },
    drone:    { label: 'Drone', type: 'synth', voice: 'drone', range: [24, 60], pan: 0, send: 0.4, gain: 0.14, gm: 95 },
    land:     { label: 'Landscape', type: 'env', range: [0, 127], pan: 0, send: 0.5, gain: 0.2, nomidi: true },
    // AlgoHead: a rock band of the late 1960s and 1970s (the guitars share the electric guitar's recordings; the organ is a
    // tonewheel organ modelled as a circuit: drawbar sines, a percussion harmonic, key click and the rotating speaker)
    // the lead guitar is a recorded Fender through a real amp (FreePats FSBS, CC0): the old one, a clean archtop pushed through a
    // waveshaper, sounded thin and synthetic (Noel, 2026-12-06). No added drive: the recording is already overdriven.
    lgtr:     { label: 'Lead guitar', type: 'pluck', set: m => m.rock.dgtr, range: [40, 88], pan: 0.28, send: 0.3, gain: 0.085, gm: 29, ring: 2.2, cap: 6500 },
    rgtr:     { label: 'Rhythm guitar', type: 'pluck', set: m => m.jazz.guitar, short: m => m.jazz.guitarstac, range: [40, 80], pan: -0.38, send: 0.22, gain: 0.7, gm: 27, drive: 1.3 },
    steel:    { label: 'Pedal steel', type: 'pluck', set: m => m.jazz.guitar, range: [52, 88], pan: 0.45, send: 0.42, gain: 1.0, gm: 25, ring: 1.6 },
    hammond:  { label: 'Organ (tonewheel)', type: 'synth', voice: 'tonewheel', range: [36, 91], pan: -0.2, send: 0.25, gain: 0.16, gm: 16 },
    kit2:     { label: 'Drums 2', type: 'kit', drum: true, set: m => m.jazz.kit, range: [0, 127], pan: 0.3, send: 0.2, gain: 0.42 },
    timp:     { label: 'Timpani', type: 'kit', drum: true, set: m => ({ 41: m.drums.timp, 43: m.drums.troll }), range: [0, 127], pan: 0.2, send: 0.4, gain: 0.5 },
    // AlgoWaits: brass of a street band, a tired upright piano, and a junkyard of struck metal and wood
    trombone: { label: 'Trombone', type: 'held', set: m => m.waits.trombone, short: m => m.waits.trombonestac, range: [34, 72], pan: 0.22, send: 0.3, gain: 1.2, gm: 57, air: true },
    tuba:     { label: 'Tuba', type: 'held', set: m => m.waits.tuba, short: m => m.waits.tubastac, range: [28, 60], pan: -0.08, send: 0.18, gain: 0.62, gm: 58 },
    upiano:   { label: 'Upright piano', type: 'mallet', set: m => m.waits.upright, range: [28, 103], pan: -0.25, send: 0.26, ring: 3.2, gm: 3, level: 3.5 },
    junk:     { label: 'Junkyard', type: 'kit', drum: true, set: m => m.waits.junk, range: [0, 127], pan: 0.22, send: 0.32, gain: 0.5 },
    // AlgoHorse: toys and folk instruments of a home studio: a toy piano (struck rods, recorded through a guitar pickup), a
    // finger-picked strumstick, a bowed psaltery (a thin, eerie bowed tone, like a singing saw) and a toy box of shakers,
    // wind chimes and a toy train whistle
    toy:      { label: 'Toy piano', type: 'mallet', set: m => m.horse.toy, range: [60, 84], pan: 0.22, send: 0.32, ring: 1.8, gm: 8, level: 2 },
    strum:    { label: 'Strumstick', type: 'pluck', set: m => m.horse.strum, range: [50, 81], pan: -0.3, send: 0.24, gain: 0.7, gm: 105, ring: 1.4 },
    psaltery: { label: 'Bowed psaltery', type: 'held', set: m => m.horse.psaltery, range: [70, 90], pan: 0.12, send: 0.5, gain: 3.0, gm: 110 },
    toys:     { label: 'Toy box', type: 'kit', drum: true, set: m => m.horse.toys, range: [0, 127], pan: 0.3, send: 0.36, gain: 0.5 },
    // AlgoFela and AlgoKingSunny: West African hand percussion (congas, bongos, agogo bells, claves, cabasa for the shekere,
    // cowbells) and a talking drum: real frame-drum and bongo strokes whose pitch glides during the note (shape 'gl+3', or
    // 'gl+3:-2' up then down), as the player squeezes the drum's strings
    afro:     { label: 'Hand percussion', type: 'kit', drum: true, set: m => m.afro.kit, range: [0, 127], pan: 0.28, send: 0.26, gain: 0.55 },
    talk:     { label: 'Talking drum', type: 'pluck', set: m => m.afro.talk, range: [36, 84], pan: -0.22, send: 0.3, gain: 0.85, gm: 116, ring: 1.2 },
    // AlgoBeefheart: a blues harp (Hohner Special 20 in C), soft and normal layers and a vibrato layer for long notes;
    // bent notes use the glide shape ('gl-1', 'gl+2')
    harp:     { label: 'Harmonica', type: 'held', set: m => ({ p: m.beef.harp.p, f: m.beef.harp.f }), vib: m => ({ p: m.beef.harp.v }), range: [60, 96], pan: 0.18, send: 0.3, gain: 0.55, gm: 22, air: true },
    // AlgoVelvet: a viola (VSCO 2 CE viola section, sustained, soft and loud layers) that can be driven through an amp, as
    // John Cale played his with guitar strings and a pickup; a tambourine (hits, shakes, rolls)
    viola:    { label: 'Viola', type: 'held', set: m => m.velvet.viola, range: [48, 88], pan: -0.2, send: 0.32, gain: 0.8, gm: 41, drive: 2.4 },
    tamb:     { label: 'Tambourine', type: 'kit', drum: true, set: m => m.velvet.tamb, range: [0, 127], pan: 0.3, send: 0.25, gain: 0.5 },
    // the classical tabs: VSCO 2 CE oboe, bassoon, horn, violin and cello sections, contrabass, string pizzicato; VCSL Flemish
    // harpsichord, concert harp and hand chimes
    // the rock and experimental tabs: FreePats steel-string acoustic (Seagull) and distorted electric (Fender through an amp)
    acgtr:    { label: 'Acoustic guitar', type: 'pluck', set: m => ({ p: m.rock.acgtr.f, f: m.rock.acgtr.f }), range: [40, 88], pan: -0.22, send: 0.22, gain: 0.1, gm: 25, ring: 2.4 },
    dgtr:     { label: 'Distorted guitar', type: 'pluck', set: m => m.rock.dgtr, range: [36, 88], pan: 0.3, send: 0.18, gain: 0.09, gm: 30, ring: 3 },
    orch:     { label: 'Orchestral percussion', type: 'kit', drum: true, set: m => ({ 36: m.drums.kick, 38: m.drums.snare, 39: m.drums.roll, 49: m.drums.crash }), range: [0, 127], pan: 0.12, send: 0.4, gain: 0.5 },
    hpsi:     { label: 'Harpsichord', type: 'mallet', set: m => m.classic.hpsi, range: [30, 89], pan: -0.1, send: 0.24, ring: 2.6, gm: 7, level: 1.4 },
    charp:    { label: 'Harp', type: 'mallet', set: m => m.classic.harp, range: [28, 100], pan: 0.25, send: 0.42, ring: 3.6, gm: 47, level: 2.4 },
    chimes:   { label: 'Chimes', type: 'mallet', set: m => m.classic.chimes, range: [60, 96], pan: 0.15, send: 0.5, ring: 4.5, gm: 15, level: 1.6 },
    oboe:     { label: 'Oboe', type: 'held', set: m => m.classic.oboe, range: [58, 89], pan: 0.12, send: 0.36, gain: 0.42, gm: 69 },
    bassoon:  { label: 'Bassoon', type: 'held', set: m => m.classic.bassoon, range: [34, 75], pan: -0.08, send: 0.34, gain: 0.5, gm: 71 },
    horn:     { label: 'French horn', type: 'held', set: m => ({ p: m.classic.horn.p }), range: [36, 77], pan: -0.28, send: 0.45, gain: 0.48, gm: 61 },
    vlns:     { label: 'Violins', type: 'held', set: m => m.classic.vlns, range: [55, 96], pan: -0.32, send: 0.42, gain: 0.9, gm: 49 },
    vcs:      { label: 'Cellos', type: 'held', set: m => m.classic.vcs, range: [36, 77], pan: 0.3, send: 0.4, gain: 0.4, gm: 49 },
    cb:       { label: 'Double bass (bowed)', type: 'held', set: m => m.classic.cb, range: [28, 60], pan: 0.38, send: 0.38, gain: 0.55, gm: 44 },
    vpizz:    { label: 'Violins pizzicato', type: 'mallet', set: m => m.classic.vpizz, range: [55, 88], pan: -0.3, send: 0.36, ring: 0.9, gm: 46, level: 2.4 },
    cpizz:    { label: 'Cellos pizzicato', type: 'mallet', set: m => m.classic.cpizz, range: [36, 79], pan: 0.3, send: 0.34, ring: 1.0, gm: 46, level: 2.4 },
    // VCSL (CC0) and FreePats (CC0) recordings for the global innovators' tabs; stand-ins are named on each page
    dantranh: { label: 'Dan tranh (zither)', type: 'pluck', set: m => m.world.dantranh, range: [38, 90], pan: -0.12, send: 0.3, gain: 0.5, gm: 107, ring: 3 },
    accordion: { label: 'Accordion', type: 'held', set: m => m.world.accordion, range: [41, 86], pan: 0.1, send: 0.26, gain: 0.32, gm: 21 },
    glass:    { label: 'Wine glasses', type: 'held', set: m => m.world.glass, range: [62, 92], pan: 0.2, send: 0.5, gain: 0.5, gm: 92 },
    balafon:  { label: 'Balafon', type: 'mallet', set: m => m.world.balafon, range: [55, 96], pan: 0.18, send: 0.24, gain: 0.5, gm: 13, level: 1, ring: 0.9 },
    mbira:    { label: 'Mbira', type: 'mallet', set: m => m.world.mbira, range: [44, 84], pan: -0.16, send: 0.3, gain: 0.5, gm: 108, level: 1, ring: 1.6 },
    hand:     { label: 'Darbuka, frame drum, bells', type: 'kit', drum: true, set: m => m.world.hand, range: [0, 127], pan: 0.14, send: 0.3, gain: 0.55 },
    objects:  { label: 'Found objects', type: 'kit', drum: true, set: m => m.world.objects, range: [0, 127], pan: -0.1, send: 0.42, gain: 0.5 },
    gong:     { label: 'Tam-tam', type: 'kit', drum: true, set: m => ({ 52: m.drums.gong, 57: m.drums.swell }), range: [0, 127], pan: -0.2, send: 0.5, gain: 0.5 },
  };

  class Kit {
    constructor(insts, preload) {
      const A = this.ctx = new (window.AudioContext || window.webkitAudioContext)((window.OedioAudio ? OedioAudio.options() : { latencyHint: 'playback' }));
      if (window.OedioAudio) OedioAudio.unlock(A);              // iPhone: play through the silent switch
      this.insts = insts;
      this.out = A.createGain(); this.out.gain.value = 0.8;
      const drive = A.createGain(); drive.gain.value = 1.3;
      const sat = A.createWaveShaper(); sat.curve = this.tanhCurve(1.4); sat.oversample = '2x';
      const trim = A.createGain(); trim.gain.value = 0.8;
      const air = A.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 15000;
      const hp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 35;
      const comp = A.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 2.5; comp.knee.value = 12; comp.attack.value = 0.015; comp.release.value = 0.3;
      this._drive = drive; this.out.connect(drive); drive.connect(sat); sat.connect(trim); trim.connect(air); air.connect(hp); hp.connect(comp); if (window.OedioAudio && OedioAudio.output) OedioAudio.output(A, comp); else comp.connect(A.destination);
      this.rec = A.createMediaStreamDestination(); comp.connect(this.rec);
      this.verb = A.createConvolver(); this.verb.buffer = this.impulse(3.2);
      this.verbIn = A.createGain(); this.verbIn.gain.value = 0.35;
      const pre = A.createDelay(0.1); pre.delayTime.value = 0.02; this.verbIn.connect(pre); pre.connect(this.verb); this.verb.connect(this.out);
      this.bus = {}; this.send = {};
      for (const n of insts) {
        const I = INSTRUMENTS[n], g = A.createGain(); g.gain.value = 0.8;
        const pan = A.createStereoPanner(); pan.pan.value = I.pan; pan.connect(this.out);
        g.connect(pan);
        const sd = A.createGain(); sd.gain.value = I.send; pan.connect(sd); sd.connect(this.verbIn);
        this.bus[n] = g; this.send[n] = sd;
      }
      this.samples = {}; this.live = 0; this.rr = 0; this.tuning = null; this.loops = {};
      this.loading = { want: (preload || insts).slice(), done: [] }; this.asked = new Set();
      this.load(preload || insts);
    }
    // load these instruments; any other is fetched the first time it is asked to play (light mode keeps memory low)
    async load(which) {
      which.forEach(n => this.asked.add(n));
      const A = this.ctx, man = this.man = this.man || await (this.manP = this.manP || fetch(BASE + 'manifest.json?v=7', { cache: 'no-cache' }).then(r => r.json()));
      const OA = window.OedioAudio, light = !!(OA && OA.light), dec = this._dec = this._dec || {};   // instruments that share recordings share the decoded audio
      const get = f => dec[f] || (dec[f] = (async () => { const b = await A.decodeAudioData(await (await fetch(BASE + f)).arrayBuffer()); return OA ? OA.shrink(A, b, f) : b; })().catch(er => { delete dec[f]; throw er; }));
      const list = async l => (await Promise.all((l || []).map(async e => { try { return Object.assign({}, e, { buf: await get(e.f) }); } catch (er) { return null; } }))).filter(Boolean);
      const layers = async o => { const r = {}; for (const [k, l] of Object.entries(o || {})) r[k] = await list(l); return r; };
      const done = n => { this.loading.done.push(n); if (this.onload) this.onload(this.loading); };
      await Promise.all(which.map(async n => { try {
        const I = INSTRUMENTS[n];
        if (I.type === 'piano') {
          const NOTE = { C: 0, Ds: 3, Fs: 6, A: 9 }, names = ['A0']; for (let o = 1; o <= 7; o++) for (const x of ['C', 'Ds', 'Fs', 'A']) names.push(x + o); names.push('C8');
          this.samples.piano = { p: await list(names.map(x => { const m = x.match(/^([A-G]s?)(\d)/); return { f: `piano/${x}.mp3`, m: 12 * (+m[2] + 1) + NOTE[m[1]] }; })) };
        } else if (I.type === 'kit') {
          const K = {}; for (const [key, l] of Object.entries(I.set(man))) K[key] = await list(l);
          this.samples[n] = K;
        } else if (I.type === 'synth' || I.type === 'edrum' || I.type === 'fx' || I.type === 'env') {
          this.samples[n] = { circuit: true };
        } else if (I.type === 'choir') {
          const C = {}; for (const [sec, vowels] of Object.entries(man.choir)) { C[sec] = {}; for (const vw of (light ? ['ah'] : ['ah', 'oo'])) C[sec][vw] = await list(vowels[vw]); if (!C[sec].oo) C[sec].oo = C[sec].ah; }
          this.samples[n] = C;
        } else {
          const L = I.type === 'bowed' && light ? { mf: await list(I.set(man).mf), ff: await list(I.set(man).ff) } : await layers(I.set(man));
          if (I.type === 'bowed' && !L.pp) L.pp = L.mf;
          this.samples[n] = L;
          if (I.short) this.samples[n + ':short'] = await layers(I.short(man));
          if (I.vib && !light) this.samples[n + ':vib'] = await layers(I.vib(man));
        }
      } catch (er) { console.error('instrument failed to load:', n, er); if (!this.samples[n]) this.samples[n] = {}; }
        done(n);
      }));
    }
    ready(n) { return !!this.samples[n]; }
    nearest(list, m) { let b = list[0]; for (const e of list) if (Math.abs(e.m - m) < Math.abs(b.m - m)) b = e; return b; }
    layer(S, vel) { return S.f && S.f.length && (vel > 0.62 || !S.p || !S.p.length) ? S.f : S.p; }
    loopOf(e, a0, b0) {                                    // a seamless loop found by correlation in the decoded audio
      if (e.loop) return e.loop;
      const buf = e.buf, x = buf.getChannelData(0), sr = buf.sampleRate, W = Math.floor(sr * 0.012), R = Math.floor(sr * 0.025);
      const a = Math.floor(Math.min(a0, buf.duration * 0.3) * sr), bc = Math.floor(Math.min(b0, buf.duration - 0.2) * sr);
      let ea = 0; for (let j = 0; j < W; j += 2) ea += x[a + j] * x[a + j];
      let best = -2, bi = bc;
      for (let b = bc - R; b < bc + R && b + W < x.length; b++) { let s = 0, eb = 0; for (let j = 0; j < W; j += 2) { s += x[a + j] * x[b + j]; eb += x[b + j] * x[b + j]; } const cr = s / Math.sqrt(ea * eb + 1e-12); if (cr > best) { best = cr; bi = b; } }
      return (e.loop = [a / sr, bi / sr]);
    }
    // just intonation (The Harp of New Albion): each pitch class retuned against the tonic, in cents from equal temperament
    detune(m) {
      if (!this.tuning) return 0;
      const JI = [0, 112, 204, 316, 386, 498, 590, 702, 814, 884, 1018, 1088], k = ((m - this.tuning) % 12 + 12) % 12;
      return JI[k] - 100 * k;
    }
    // the time-lag accumulator: two tape loops of different lengths feeding back into themselves on one instrument's bus
    accumulate(n, on, times) {
      const A = this.ctx; if (!this.bus[n]) return;
      if (on && !this.loops[n]) {
        const out = A.createGain(); out.gain.value = 0; out.connect(this.out); const sd = A.createGain(); sd.gain.value = 0.3; out.connect(sd); sd.connect(this.verbIn);
        const nodes = [out, sd];
        (times || [3.1, 4.9]).forEach((T, i) => {
          const d = A.createDelay(8); d.delayTime.value = T; const fb = A.createGain(); fb.gain.value = 0.62; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200 - 900 * i;
          const p = A.createStereoPanner(); p.pan.value = i ? 0.55 : -0.55;
          this.bus[n].connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(p); p.connect(out); nodes.push(d, fb, lp, p);
        });
        out.gain.setTargetAtTime(0.8, A.currentTime, 0.5); this.loops[n] = nodes;
      } else if (!on && this.loops[n]) {
        const nodes = this.loops[n]; delete this.loops[n];
        nodes[0].gain.setTargetAtTime(0, A.currentTime, 1.2); setTimeout(() => nodes.forEach(x => { try { x.disconnect(); } catch (e) {} }), 9000);
      }
    }
    // a drum kit or hand percussion: pieces by General MIDI key, a layer by velocity, round robin within it; a new
    // hi-hat stroke chokes the ringing one, as the cymbals close
    kitHit(I, S, inst, m, vel, t, out, nodes, shape) {
      const A = this.ctx, list = S[String(Math.round(m))]; if (!list || !list.length) return;
      let pool = list; if (list[0].v !== undefined) { const target = 0.15 + 0.85 * vel; let best = Infinity; for (const e of list) best = Math.min(best, Math.abs(e.v - target)); pool = list.filter(e => Math.abs(e.v - target) <= best + 0.12); }
      const e = pool[(this.rr++) % pool.length], src = A.createBufferSource(), g = A.createGain();
      src.buffer = e.buf; src.playbackRate.value = 0.985 + 0.03 * ((this.rr * 7919) % 100) / 100;
      const amp = (I.gain || 0.5) * (0.25 + 0.75 * vel) * (e.v !== undefined ? 0.6 + 0.4 / Math.max(0.35, e.v) * vel : 1);
      g.gain.setValueAtTime(Math.min(1.2, amp), t);
      const hh = ['42', '44', '46'].includes(String(Math.round(m)));
      if (hh) { const prev = this._hh && this._hh[inst]; if (prev && prev.t < t) { try { prev.g.gain.setTargetAtTime(0, t, 0.015); } catch (er) {} } (this._hh = this._hh || {})[inst] = { g, t }; }
      if (shape === 'swell') { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.min(1.2, amp), t + 0.6); }
      src.connect(g); g.connect(out); src.start(t); nodes.push(src, g);
      this.done(nodes, src);
    }
    // an auto-wah on one instrument's bus: a resonant band-pass swept by a pedal that follows the beat
    wah(n, on, period) {
      const A = this.ctx; if (!this.bus[n]) return;
      const W = (this.wahs = this.wahs || {})[n];
      if (on && W) { W.lfo.frequency.setTargetAtTime(1 / period, A.currentTime, 0.1); return; }
      if (on) {
        const bp = A.createBiquadFilter(), lfo = A.createOscillator(), depth = A.createGain(), wet = A.createGain(), base = A.createConstantSource();
        bp.type = 'bandpass'; bp.Q.value = 3.2; bp.frequency.value = 0; base.offset.value = 1100; depth.gain.value = 750; lfo.frequency.value = 1 / period;
        base.connect(bp.frequency); lfo.connect(depth); depth.connect(bp.frequency); lfo.start(); base.start();
        wet.gain.value = 0; this.bus[n].connect(bp); bp.connect(wet); wet.connect(this.out); wet.gain.setTargetAtTime(1.6, A.currentTime, 0.2);
        this.wahs[n] = { bp, lfo, depth, wet, base };
      } else if (W) {
        delete this.wahs[n]; W.wet.gain.setTargetAtTime(0, A.currentTime, 0.2);
        setTimeout(() => { for (const x of [W.bp, W.lfo, W.depth, W.wet, W.base]) { try { x.stop && x.stop(); } catch (e) {} try { x.disconnect(); } catch (e) {} } }, 1500);
      }
    }
    // a tape echo on one instrument's bus, timed to the music (AlgoKraft: a dotted eighth); call again to retime or remove
    echo(n, on, time, fbk) {
      const A = this.ctx; if (!this.bus[n]) return;
      const E = (this.echoes = this.echoes || {})[n];
      if (on && E && time <= E.d.delayTime.maxValue) { E.d.delayTime.setTargetAtTime(time, A.currentTime, 0.05); if (fbk) E.nodes[1].gain.setTargetAtTime(fbk, A.currentTime, 0.2); return; }
      if (on && E) { this.echo(n, false); }
      if (on) {
        const d = A.createDelay(Math.max(2, time + 1)), fb = A.createGain(), lp = A.createBiquadFilter(), hp = A.createBiquadFilter(), wet = A.createGain(), p = A.createStereoPanner();
        d.delayTime.value = time; fb.gain.value = fbk || 0.38; lp.type = 'lowpass'; lp.frequency.value = 2800; hp.type = 'highpass'; hp.frequency.value = 180; wet.gain.value = 0; p.pan.value = -0.35;
        this.bus[n].connect(d); d.connect(lp); lp.connect(hp); hp.connect(fb); fb.connect(d); hp.connect(wet); wet.connect(p); p.connect(this.out);
        wet.gain.setTargetAtTime(0.5, A.currentTime, 0.3); this.echoes[n] = { d, nodes: [d, fb, lp, hp, wet, p], wet };
      } else if (E) {
        delete this.echoes[n]; E.wet.gain.setTargetAtTime(0, A.currentTime, 0.4); setTimeout(() => E.nodes.forEach(x => { try { x.disconnect(); } catch (e) {} }), 4000);
      }
    }
    play(inst, m, dur, vel, t, pan, shape) {
      const swell = (g, amp, t0, L) => { g.gain.cancelScheduledValues(t0); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(amp, t0 + L * 0.5); g.gain.linearRampToValueAtTime(0.0001, t0 + L); };
      const I = INSTRUMENTS[inst], S = this.samples[inst];
      if (I && !S && !this.asked.has(inst) && this.bus[inst]) { this.loading.want.push(inst); this.load([inst]); }
      if (!I || !S || this.live > 140) return;
      const A = this.ctx, dest = this.bus[inst], nodes = [];
      let out = dest;
      if (pan !== undefined && pan !== null) { const p = A.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(dest); out = p; nodes.push(p); }
      if (I.type === 'synth') return this.synth(I, inst, m, dur, vel, t, out, nodes, shape);
      if (I.type === 'kit') return this.kitHit(I, S, inst, m, vel, t, out, nodes, shape);
      if (I.type === 'edrum') return this.edrum(I, m, vel, t, out, nodes);
      if (I.type === 'fx') return this.fx(I, m, dur, vel, t, out, nodes);
      if (I.type === 'env') return this.env(I, m, dur, vel, t, out, nodes);
      if (I.type === 'clap') {
        const list = S.p, e = list[this.rr++ % list.length], src = A.createBufferSource(), g = A.createGain();
        src.buffer = e.buf; src.playbackRate.value = 0.97 + 0.06 * ((this.rr * 7919) % 100) / 100; g.gain.value = 0.6 * (0.35 + 0.65 * vel);
        src.connect(g); g.connect(out); src.start(t); nodes.push(src, g); return this.done(nodes, src);
      }
      if (I.type === 'choir') {
        const sec = m >= 64 ? 'S' : m >= 57 ? 'A' : m >= 48 ? 'T' : 'B', vw = dur > 1.2 ? 'ah' : 'oo';
        const e = this.nearest(S[sec][vw], m), src = A.createBufferSource(); src.buffer = e.buf; src.playbackRate.value = Math.pow(2, (m - e.m) / 12);
        src.detune.value = this.detune(m);
        const L = Math.max(0.25, dur), len = e.buf.duration / src.playbackRate.value;
        if (L + 0.4 > len - 0.8) { const [a, b] = this.loopOf(e, 1.4, Math.min(4.6, e.buf.duration - 1)); src.loop = true; src.loopStart = a; src.loopEnd = b; }
        const g = A.createGain(), amp = 0.45 * (0.35 + 0.65 * vel); g.gain.setValueAtTime(amp, t); g.gain.setTargetAtTime(0, t + L, 0.3); if (shape === 'swell') swell(g, amp, t, L);
        let head = g;
        if (I.machine) {                                   // a choir on tape or disc: narrower, steadier, a slight wow
          const hp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260;
          const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400; lp.Q.value = 0.9;
          const wow = A.createOscillator(), wd = A.createGain(); wow.frequency.value = 0.55; wd.gain.value = 6; wow.connect(wd); wd.connect(src.detune);
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp * 0.9, t + Math.min(0.18, L * 0.4));
          wow.start(t); wow.stop(t + L + 1.6); g.connect(hp); hp.connect(lp); head = lp; nodes.push(hp, lp, wow, wd);
        }
        src.connect(g); head.connect(out); src.start(t); src.stop(t + L + 1.6); nodes.push(src, g); return this.done(nodes, src);
      }
      if (I.type === 'bowed') return this.bowed(S, inst, m, dur, vel, t, out, nodes, shape === 'swell' && swell);
      const shortSet = this.samples[inst + ':short'], vibSet = this.samples[inst + ':vib'];
      const set = I.type === 'piano' ? S.p : (shortSet && dur < (I.type === 'pluck' ? 0.16 : 0.3) ? this.layer(shortSet, vel)
        : vibSet && dur > 0.9 && shape !== 'straight' ? this.layer(vibSet, vel) : this.layer(S, vel));
      if (!set || !set.length) return;
      const e = this.nearest(set, m), src = A.createBufferSource();
      src.buffer = e.buf; src.playbackRate.value = Math.pow(2, (m - e.m) / 12); src.detune.value = this.detune(m);
      if (typeof shape === 'string' && (shape.startsWith('gl') || shape.startsWith('gs'))) {      // a pitch glide during the note: 'gl+3' (semitones), 'gl+3:-2' (there, then on); 'gs' glides over the whole note (string glissandi)
        const [a1, a2] = shape.slice(2).split(':').map(Number), d0 = src.detune.value, T = shape[1] === 's' ? Math.max(0.3, dur * 0.95) : Math.max(0.06, Math.min(0.6, dur * 0.85));
        src.detune.setValueAtTime(d0, t + 0.01);
        if (a2 === undefined || isNaN(a2)) src.detune.linearRampToValueAtTime(d0 + 100 * a1, t + T);
        else { src.detune.linearRampToValueAtTime(d0 + 100 * a1, t + T * 0.5); src.detune.linearRampToValueAtTime(d0 + 100 * (a1 + a2), t + T); }
      }
      const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200 + 11000 * vel * vel; lp.Q.value = 0.3;
      const g = A.createGain(), len = e.buf.duration / src.playbackRate.value;
      let stop;
      if (I.type === 'piano') {
        const amp = 0.5 * (0.12 + 0.88 * Math.pow(vel, 1.4)), hold = Math.min(len, Math.max(this.pedal ? 4 : 1.2, dur * 2));
        g.gain.setValueAtTime(amp, t); g.gain.setTargetAtTime(0, t + hold, this.pedal ? 0.6 : 0.18); stop = t + Math.min(len, hold + 2);
      } else if (I.type === 'keys') {                          // electric piano: rings while held, then the damper
        const amp = (I.gain || 0.5) * (0.15 + 0.85 * Math.pow(vel, 1.3)), hold = Math.min(len, Math.max(0.12, dur));
        g.gain.setValueAtTime(amp, t); g.gain.setTargetAtTime(0, t + hold, 0.12); stop = t + Math.min(len, hold + 0.8);
        lp.frequency.value = 1800 + 9000 * vel * vel;
      } else if (I.type === 'pluck') {                         // bass and guitar: the string rings until the fingers stop it
        const amp = (I.gain || 0.5) * (0.3 + 0.7 * vel), hold = Math.min(len, Math.max(0.08, dur * (I.ring || 1)));
        if (shape === 'swell' || shape === 'slide') {               // a volume pedal: the pluck faded in, like a pedal steel or Fripp's guitar
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp * 1.2, t + Math.min(0.9, hold * 0.5)); g.gain.setTargetAtTime(0, t + hold, 0.4); stop = t + Math.min(len, hold + 2);
          if (shape === 'slide') { const r = src.playbackRate.value; src.playbackRate.setValueAtTime(r * Math.pow(2, -1 / 12), t); src.playbackRate.linearRampToValueAtTime(r, t + 0.35); }
        } else { g.gain.setValueAtTime(amp, t); g.gain.setTargetAtTime(0, t + hold, 0.06); stop = t + Math.min(len, hold + 0.5); }
        if (I.drive && this.driveOn && this.driveOn[inst]) {
          const sh = A.createWaveShaper(); sh.curve = this._drv || (this._drv = this.tanhCurve(3.2)); sh.oversample = '2x';
          const pre = A.createGain(); pre.gain.value = I.drive; src.connect(pre); pre.connect(sh); nodes.push(sh, pre);
          const trim = this.driveTrim && this.driveTrim[inst]; if (trim) { const post = A.createGain(); post.gain.value = trim; sh.connect(post); post.connect(lp); nodes.push(post); } else sh.connect(lp);
          lp.frequency.value = 3400; src._driven = true;
        }
      } else if (I.type === 'mallet') {
        const amp = 0.55 * (I.level || 1) * (0.25 + 0.75 * vel); g.gain.setValueAtTime(amp, t);
        const hold = Math.max(dur * 1.3, 0.25); if (hold < I.ring) g.gain.setTargetAtTime(0, t + hold, I.ring * 0.25);   // the player damps it
        stop = t + Math.min(len, hold + I.ring);
      } else {                                              // held: organ, saxes, clarinet, flute
        const L = Math.max(0.1, dur);
        if (L + 0.4 > len - 0.4) { const [a, b] = this.loopOf(e, 1.0, Math.min(4.2, e.buf.duration - 0.5)); src.loop = true; src.loopStart = a; src.loopEnd = b; }
        const amp = (I.gain || 0.4) * (0.35 + 0.65 * vel);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.015); g.gain.setValueAtTime(amp, t + L); g.gain.setTargetAtTime(0, t + L, 0.09);
        if (shape === 'swell') swell(g, amp, t, L);
        stop = t + L + 0.7;
      }
      if (I.type !== 'pluck' && I.drive && this.driveOn && this.driveOn[inst]) {   // a bowed or blown note through an amp (AlgoVelvet's viola)
        const sh = A.createWaveShaper(); sh.curve = this._drv || (this._drv = this.tanhCurve(3.2)); sh.oversample = '2x';
        const pre = A.createGain(), post = A.createGain(); pre.gain.value = I.drive; post.gain.value = (this.driveTrim && this.driveTrim[inst]) || 0.15;
        src.connect(pre); pre.connect(sh); sh.connect(post); post.connect(lp); nodes.push(sh, pre, post);
        lp.frequency.value = 4200; src._driven = true;
      }
      if (!src._driven) src.connect(lp);
      if (I.cap) lp.frequency.value = Math.min(lp.frequency.value, I.cap);      // an amp's speaker: nothing above the cabinet's top
      if (I.air && dur < 0.3) lp.frequency.value = Math.min(lp.frequency.value, 3800 + 6000 * vel);   // short notes are tongued, not blared
      lp.connect(g); g.connect(out); src.start(t); src.stop(stop); nodes.push(src, lp, g);
      this.done(nodes, src);
    }
    bowed(S, inst, m, dur, vel, t, out, nodes, swell) {
      const A = this.ctx, I = INSTRUMENTS[inst], L = Math.max(0.12, dur), short = L < 0.36;
      const [lo, hi, w] = vel < 0.5 ? ['pp', 'mf', vel / 0.5] : ['mf', 'ff', (vel - 0.5) / 0.5];
      const g = A.createGain(), amp = I.gain * (0.45 + 0.55 * vel); g.connect(out); nodes.push(g);
      g.gain.setValueAtTime(amp, t); g.gain.setValueAtTime(amp, t + L); g.gain.setTargetAtTime(0, t + L, short ? 0.05 : 0.13);
      if (swell) swell(g, amp, t, L);
      let vib = null;
      if (!short) {                                        // a player's vibrato: after the bow, growing, never quite regular
        const o = A.createOscillator(); o.frequency.value = 5.1 + Math.random() * 0.9;
        const d = A.createGain(); d.gain.setValueAtTime(0, t + 0.22); d.gain.linearRampToValueAtTime(11 + 7 * vel, t + 0.9);
        o.connect(d); o.start(t); o.stop(t + L + 1); nodes.push(o, d); vib = d;
      }
      let last = null;
      for (const [layer, wt] of [[lo, 1 - w], [hi, w]]) {
        if (wt < 0.06 || !S[layer] || !S[layer].length) continue;
        const e = this.nearest(S[layer], m), src = A.createBufferSource(), sg = A.createGain();
        src.buffer = e.buf; src.playbackRate.value = Math.pow(2, (m - e.m) / 12); src.detune.value = this.detune(m); sg.gain.value = Math.sqrt(wt);
        if (vib) vib.connect(src.detune);
        if (L + 0.4 > e.buf.duration / src.playbackRate.value - 0.3) { const [a, b] = this.loopOf(e, 1.0, Math.min(4.5, e.buf.duration - 0.6)); src.loop = true; src.loopStart = a; src.loopEnd = b; }
        src.connect(sg); sg.connect(g); src.start(t); src.stop(t + L + 0.8); nodes.push(src, sg); last = src;
      }
      if (last) this.done(nodes, last);
    }
    // ── a four-track cassette on the whole mix (AlgoHorse): wow and flutter in the speed, the top end worn away, a little
    // saturation and hiss. Built the first time a page asks for it, between the mix and the master chain; 0 = off ──
    tape(x) {
      const A = this.ctx, now = A.currentTime;
      if (!this._tape) {
        const d = A.createDelay(0.1), lp = A.createBiquadFilter(), w = A.createOscillator(), fl = A.createOscillator(), wg = A.createGain(), fg = A.createGain();
        d.delayTime.value = 0.02; lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.5;
        w.frequency.value = 0.6; fl.frequency.value = 7.3; wg.gain.value = 0; fg.gain.value = 0; w.connect(wg); fl.connect(fg); wg.connect(d.delayTime); fg.connect(d.delayTime); w.start(); fl.start();
        const hiss = A.createBufferSource(), hb = A.createBiquadFilter(), hg = A.createGain(); hiss.buffer = this.noiseBuf(); hiss.loop = true; hb.type = 'bandpass'; hb.frequency.value = 6000; hb.Q.value = 0.5; hg.gain.value = 0;
        hiss.connect(hb); hb.connect(hg); hg.connect(this._drive); hiss.start();
        this.out.disconnect(this._drive); this.out.connect(d); d.connect(lp); lp.connect(this._drive);
        this._tape = { lp, wg, fg, hg };
      }
      const T = this._tape, k = Math.max(0, Math.min(1, x));
      T.wg.gain.setTargetAtTime(0.0012 * k, now, 0.2); T.fg.gain.setTargetAtTime(0.0001 * k, now, 0.2);
      T.lp.frequency.setTargetAtTime(20000 - 13500 * Math.pow(k, 0.7), now, 0.2); T.hg.gain.setTargetAtTime(0.02 * k, now, 0.3);
    }
    // ── circuits (AlgoKraft) ──
    noiseBuf() {
      if (this._noise) return this._noise;
      const A = this.ctx, n = A.sampleRate * 2, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      return (this._noise = b);
    }
    noise(t, dur, nodes) { const A = this.ctx, s = A.createBufferSource(); s.buffer = this.noiseBuf(); s.loop = true; s.start(t, Math.random() * 1.5); s.stop(t + dur); nodes.push(s); return s; }
    osc(type, f, t, stop, cents, nodes) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = cents || 0; o.start(t); o.stop(stop); nodes.push(o); return o; }
    // a four-pole low-pass, as in a Moog ladder: two resonant two-pole stages, the first carrying the resonance
    ladder(t, cut, q, nodes) {
      const A = this.ctx, a = A.createBiquadFilter(), b = A.createBiquadFilter(); a.type = b.type = 'lowpass';
      a.Q.value = q; b.Q.value = 0.5; a.frequency.setValueAtTime(cut, t); b.frequency.setValueAtTime(cut, t); a.connect(b); nodes.push(a, b);
      return [a, b];
    }
    synth(I, inst, m, dur, vel, t, out, nodes, shape) {
      const A = this.ctx, v = I.voice, f = 440 * Math.pow(2, (m - 69) / 12) * Math.pow(2, this.detune(m) / 1200), L = Math.max(0.04, dur);
      const drift = () => (Math.random() - 0.5) * 7;                  // analogue oscillators never sit quite in tune
      const amp = (I.gain || 0.2) * (0.45 + 0.55 * vel), g = A.createGain(); nodes.push(g);
      const sh = A.createWaveShaper(); sh.curve = this._soft || (this._soft = this.tanhCurve(1.6)); nodes.push(sh);
      let stop, oscs = [], filt, rel = 0.1;
      if (v === 'bass') {                                              // Minimoog: two saws and a square an octave down
        rel = 0.07; stop = t + L + rel * 5;
        oscs = [this.osc('sawtooth', f, t, stop, drift(), nodes), this.osc('sawtooth', f, t, stop, 7 + drift(), nodes), this.osc('square', f / 2, t, stop, drift(), nodes)];
        const mix = A.createGain(); mix.gain.value = 0.42; nodes.push(mix); oscs.forEach((o, i) => { if (i === 2) { const h = A.createGain(); h.gain.value = 0.6; o.connect(h); h.connect(mix); nodes.push(h); } else o.connect(mix); });
        filt = this.ladder(t, f * 2, 3.2, nodes); mix.connect(filt[0]);
        const peak = Math.min(9000, f * 3 + 2600 * vel * vel), floor = Math.min(4000, f * 1.6 + 180);
        for (const x of filt) { x.frequency.setValueAtTime(peak, t); x.frequency.setTargetAtTime(floor, t + 0.005, 0.09); }
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.004); g.gain.setTargetAtTime(amp * 0.72, t + 0.01, 0.12);
        g.gain.setValueAtTime(amp * 0.72, t + L); g.gain.setTargetAtTime(0, t + L, rel);
      } else if (v === 'lead') {                                       // ARP Odyssey: saw and pulse, glide, late vibrato
        rel = 0.16; stop = t + L + rel * 5;
        const prev = this._glide && this._glide[inst], from = prev && t - prev.t < 0.35 && t >= prev.t ? prev.f : f;
        (this._glide = this._glide || {})[inst] = { f, t: t + L };
        oscs = [this.osc('sawtooth', from, t, stop, drift(), nodes), this.osc('square', from, t, stop, -5 + drift(), nodes)];
        for (const o of oscs) o.frequency.exponentialRampToValueAtTime(f, t + (from === f ? 0.001 : 0.07));
        const mix = A.createGain(); mix.gain.value = 0.5; nodes.push(mix); oscs.forEach(o => o.connect(mix));
        filt = this.ladder(t, f * 4, 4.5, nodes); mix.connect(filt[0]);
        const peak = Math.min(12000, f * 6 + 3000 * vel), floor = Math.min(7000, f * 3 + 900);
        for (const x of filt) { x.frequency.setValueAtTime(floor * 0.8, t); x.frequency.linearRampToValueAtTime(peak, t + 0.03); x.frequency.setTargetAtTime(floor, t + 0.04, 0.25); }
        if (L > 0.35) { const lfo = this.osc('sine', 5.6, t, stop, 0, nodes), d = A.createGain(); d.gain.setValueAtTime(0, t + 0.3); d.gain.linearRampToValueAtTime(14, t + Math.min(L, 1.2)); lfo.connect(d); nodes.push(d); oscs.forEach(o => d.connect(o.detune)); }
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.012); g.gain.setValueAtTime(amp, t + L); g.gain.setTargetAtTime(0, t + L, rel);
      } else if (v === 'strings') {                                    // string machine: a bank of saws in a slow ensemble
        rel = 0.55; stop = t + L + rel * 5;
        oscs = [-11, -2, 9].map(c => this.osc('sawtooth', f, t, stop, c + drift(), nodes));
        const mix = A.createGain(); mix.gain.value = 0.36; nodes.push(mix);
        oscs.forEach((o, i) => { const l = this.osc('sine', 0.6 + i * 0.27 + Math.random() * 0.1, t, stop, 0, nodes), d = A.createGain(); d.gain.value = 9; l.connect(d); d.connect(o.detune); nodes.push(d); o.connect(mix); });
        const hp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 220; nodes.push(hp);
        filt = this.ladder(t, Math.min(6000, 1800 + f * 2), 0.8, nodes); mix.connect(hp); hp.connect(filt[0]);
        const att = shape === 'swell' ? L * 0.5 : Math.min(0.32, L * 0.5);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp, t + att); g.gain.setValueAtTime(amp, t + L); g.gain.setTargetAtTime(0, t + L, rel);
      } else if (v === 'soft') {                                       // a sine and a soft triangle, gently filtered (EMS Synthi)
        rel = 0.9; stop = t + L + rel * 5;
        oscs = [this.osc('sine', f, t, stop, drift(), nodes), this.osc('triangle', f, t, stop, 5 + drift(), nodes), this.osc('sine', f * 2, t, stop, drift(), nodes)];
        const mix = A.createGain(); mix.gain.value = 0.5; nodes.push(mix); oscs.forEach((o, i) => { const h = A.createGain(); h.gain.value = [0.8, 0.45, 0.12][i]; o.connect(h); h.connect(mix); nodes.push(h); });
        filt = this.ladder(t, Math.min(5000, f * 3 + 800 * vel), 0.6, nodes); mix.connect(filt[0]);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp, t + Math.min(0.35, L * 0.3)); g.gain.setTargetAtTime(amp * 0.7, t + 0.4, 1.2); g.gain.setValueAtTime(amp * 0.7, t + L); g.gain.setTargetAtTime(0, t + L, rel);
      } else if (v === 'tonewheel') {                                  // tonewheel organ: drawbar sines, percussion, click, rotating speaker
        rel = 0.06; stop = t + L + 0.6;
        const mix = A.createGain(); mix.gain.value = 0.2; nodes.push(mix);
        const lfo = this.osc('sine', 6.3, t, stop, 0, nodes), dep = A.createGain(); dep.gain.value = 8; lfo.connect(dep); nodes.push(dep);
        oscs = [[0.5, 0.5], [1, 1], [1.5, 0.6], [2, 0.5], [3, 0.22], [4, 0.28]].map(([h, a]) => { const o = this.osc('sine', f * h, t, stop, drift() * 0.3, nodes), og = A.createGain(); og.gain.value = a; o.connect(og); og.connect(mix); dep.connect(o.detune); nodes.push(og); return o; });
        const perc = this.osc('sine', f * 3, t, t + 0.8, 0, nodes), pg = A.createGain(); pg.gain.setValueAtTime(0.55 * vel, t); pg.gain.setTargetAtTime(0, t + 0.004, 0.14); perc.connect(pg); pg.connect(mix); nodes.push(pg);
        const ck = this.noise(t, 0.012, nodes), cg = A.createGain(); cg.gain.setValueAtTime(0.08, t); cg.gain.setTargetAtTime(0, t + 0.001, 0.003); ck.connect(cg); cg.connect(mix); nodes.push(cg);
        const trem = A.createGain(); trem.gain.value = 0.82; const td = A.createGain(); td.gain.value = 0.16; lfo.connect(td); td.connect(trem.gain); nodes.push(trem, td); mix.connect(trem);
        filt = this.ladder(t, Math.min(7000, 2600 + f * 4), 0.4, nodes); trem.connect(filt[0]);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.006); g.gain.setValueAtTime(amp, t + L); g.gain.setTargetAtTime(0, t + L, rel);
      } else if (v === 'pad' || v === 'drone') {                       // slow pads and drones: detuned saws (pad) or sines (drone), a slowly breathing filter
        const pad = v === 'pad'; rel = pad ? 2.5 : 4; stop = t + L + rel * 5;
        oscs = (pad ? [-8, 0, 7] : [-3, 3]).map(c => this.osc(pad ? 'sawtooth' : 'triangle', f, t, stop, c + drift(), nodes));
        if (!pad) oscs.push(this.osc('sine', f / 2, t, stop, drift(), nodes), this.osc('sine', f * 1.5, t, stop, drift(), nodes));
        const mix = A.createGain(); mix.gain.value = pad ? 0.34 : 0.4; nodes.push(mix); oscs.forEach(o => o.connect(mix));
        filt = this.ladder(t, pad ? Math.min(3500, 500 + f * 2) : Math.min(1200, f * 4), pad ? 1.4 : 0.9, nodes); mix.connect(filt[0]);
        const lfo = this.osc('sine', 0.05 + Math.random() * 0.08, t, stop, 0, nodes), d = A.createGain(); d.gain.value = pad ? 500 : 150; lfo.connect(d); for (const x of filt) d.connect(x.frequency); nodes.push(d);
        const att = Math.min(pad ? 3 : 5, L * 0.45);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp, t + att); g.gain.setValueAtTime(amp, t + L); g.gain.setTargetAtTime(0, t + L, rel);
      } else {                                                         // sequencer: a square and a saw, a snapping filter
        rel = 0.05; stop = t + Math.min(L, 0.5) + 0.4;
        oscs = [this.osc('square', f, t, stop, drift(), nodes), this.osc('sawtooth', f, t, stop, 4 + drift(), nodes)];
        const mix = A.createGain(); mix.gain.value = 0.45; nodes.push(mix); oscs.forEach(o => o.connect(mix));
        filt = this.ladder(t, 3000, 6, nodes); mix.connect(filt[0]);
        const peak = Math.min(9000, f * 4 + 4200 * vel), floor = Math.min(3000, f * 1.2 + 200);
        for (const x of filt) { x.frequency.setValueAtTime(peak, t); x.frequency.setTargetAtTime(floor, t + 0.002, 0.06); }
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.003); g.gain.setTargetAtTime(amp * 0.35, t + 0.005, 0.12); g.gain.setTargetAtTime(0, t + Math.min(L, 0.5), rel);
      }
      filt[1].connect(sh); sh.connect(g); g.connect(out);
      this.done(nodes, oscs[0]);
      return { g, oscs, rel };
    }
    // let go of a held note early (the synth keyboard): the envelope's release from wherever it is now
    release(h) {
      if (!h) return;
      const A = this.ctx, now = A.currentTime, p = h.g.gain;
      if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(now); else { const v = p.value; p.cancelScheduledValues(now); p.setValueAtTime(v, now); }
      p.setTargetAtTime(0, now, h.rel || 0.1);
      for (const o of h.oscs || []) { try { o.stop(now + (h.rel || 0.1) * 6 + 0.05); } catch (e) {} }
    }
    // a rhythm unit's voices, as circuits (General MIDI drum keys): 36 kick, 38 snare, 37 metal, 39 clap, 42/46 hat, 45 tom
    edrum(I, m, vel, t, out, nodes) {
      const A = this.ctx, amp = (I.gain || 0.5) * (0.4 + 0.6 * vel), g = A.createGain(); g.connect(out); nodes.push(g);
      let last;
      if (m === 36) {
        const o = last = this.osc('sine', 150, t, t + 0.5, 0, nodes); o.frequency.exponentialRampToValueAtTime(46, t + 0.13); o.connect(g);
        g.gain.setValueAtTime(amp * 1.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        const n = this.noise(t, 0.02, nodes), hp = A.createBiquadFilter(), cg = A.createGain(); hp.type = 'highpass'; hp.frequency.value = 2500; cg.gain.setValueAtTime(amp * 0.25, t); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.012); n.connect(hp); hp.connect(cg); cg.connect(out); nodes.push(hp, cg);
      } else if (m === 38 || m === 39) {
        const n = last = this.noise(t, 0.4, nodes), bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = m === 39 ? 1150 : 1900; bp.Q.value = m === 39 ? 1.4 : 0.7; n.connect(bp); bp.connect(g); nodes.push(bp);
        if (m === 38) { const o = this.osc('triangle', 190, t, t + 0.2, 0, nodes), og = A.createGain(); o.frequency.exponentialRampToValueAtTime(150, t + 0.08); og.gain.setValueAtTime(amp * 0.7, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.1); o.connect(og); og.connect(out); nodes.push(og);
          g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); }
        else { g.gain.setValueAtTime(0, t); for (let k = 0; k < 3; k++) { g.gain.setValueAtTime(amp, t + k * 0.011); g.gain.exponentialRampToValueAtTime(amp * 0.1, t + k * 0.011 + 0.009); } g.gain.setValueAtTime(amp * 0.6, t + 0.034); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); }
      } else if (m === 42 || m === 46) {                                // six square oscillators, a metallic cluster
        const bp = A.createBiquadFilter(), hp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 10000; bp.Q.value = 0.8; hp.type = 'highpass'; hp.frequency.value = 7000; bp.connect(hp); hp.connect(g); nodes.push(bp, hp);
        const end = t + (m === 46 ? 0.45 : 0.09);
        for (const fr of [205.3, 304.4, 369.6, 522.7, 540, 800]) { const o = this.osc('square', fr * 1.6, t, end, 0, nodes); o.connect(bp); last = o; }
        g.gain.setValueAtTime(amp * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + (m === 46 ? 0.4 : 0.06));
      } else if (m === 37) {                                            // metal: a struck rail, two ringing bands
        const n = last = this.noise(t, 0.25, nodes);
        for (const [fr, q] of [[2350, 14], [3650, 11], [5400, 9]]) { const bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = q; n.connect(bp); bp.connect(g); nodes.push(bp); }
        const o = this.osc('square', 820, t, t + 0.1, 0, nodes), og = A.createGain(); og.gain.setValueAtTime(amp * 0.12, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.05); o.connect(og); og.connect(out); nodes.push(og);
        g.gain.setValueAtTime(amp * 2.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      } else {                                                          // tom: the falling electronic tone
        const o = last = this.osc('sine', 240, t, t + 0.5, 0, nodes); o.frequency.exponentialRampToValueAtTime(95, t + 0.3); o.connect(g);
        g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      }
      this.done(nodes, last);
    }
    // the road and the railway: 1/2 a car passing left→right / right→left, 3 a horn, 4 a train whistle
    fx(I, m, dur, vel, t, out, nodes) {
      const A = this.ctx, amp = (I.gain || 0.35) * (0.4 + 0.6 * vel), L = Math.max(1, dur), g = A.createGain(), p = A.createStereoPanner(); g.connect(p); p.connect(out); nodes.push(g, p);
      let last;
      if (m === 1 || m === 2) {                                          // the engine note falls as the car goes by
        const dir = m === 1 ? 1 : -1, mid = t + L * 0.5, f0 = 70 + Math.random() * 30;
        const o = last = this.osc('sawtooth', f0 * 1.12, t, t + L + 0.1, 0, nodes); o.frequency.setValueAtTime(f0 * 1.12, t); o.frequency.linearRampToValueAtTime(f0 * 1.08, mid - 0.15); o.frequency.linearRampToValueAtTime(f0 * 0.9, mid + 0.25);
        const n = this.noise(t, L + 0.1, nodes), lp = A.createBiquadFilter(), ng = A.createGain(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(2600, mid); lp.frequency.linearRampToValueAtTime(350, t + L); ng.gain.value = 0.9; nodes.push(lp, ng);
        const ol = A.createBiquadFilter(); ol.type = 'lowpass'; ol.frequency.value = 900; nodes.push(ol);
        o.connect(ol); ol.connect(g); n.connect(lp); lp.connect(ng); ng.connect(g);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, mid); g.gain.exponentialRampToValueAtTime(0.0001, t + L);
        p.pan.setValueAtTime(-0.95 * dir, t); p.pan.linearRampToValueAtTime(0.95 * dir, t + L);
      } else if (m === 3) {                                              // two notes a third apart, twice
        const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; lp.connect(g); nodes.push(lp);
        for (const fr of [392, 494]) { const o = last = this.osc('square', fr, t, t + 0.75, 0, nodes); o.connect(lp); }
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp * 0.45, t + 0.02); g.gain.setValueAtTime(amp * 0.45, t + 0.22); g.gain.linearRampToValueAtTime(0, t + 0.26);
        g.gain.setValueAtTime(0, t + 0.36); g.gain.linearRampToValueAtTime(amp * 0.45, t + 0.38); g.gain.setValueAtTime(amp * 0.45, t + 0.66); g.gain.linearRampToValueAtTime(0, t + 0.72);
        p.pan.value = (Math.random() - 0.5) * 1.2;
      } else {                                                           // a chord of pipes and steam, sagging at the end
        const end = t + L + 0.6;
        for (const fr of [466, 587, 698]) { const o = last = this.osc('sine', fr, t, end, (Math.random() - 0.5) * 8, nodes); o.frequency.setValueAtTime(fr, t + L - 0.2); o.frequency.linearRampToValueAtTime(fr * 0.94, t + L + 0.4); o.connect(g); }
        const n = this.noise(t, L + 0.6, nodes), bp = A.createBiquadFilter(), ng = A.createGain(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.8; ng.gain.value = 0.25; n.connect(bp); bp.connect(ng); ng.connect(g); nodes.push(bp, ng);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp * 0.5, t + 0.12); g.gain.setValueAtTime(amp * 0.5, t + L); g.gain.linearRampToValueAtTime(0.0001, t + L + 0.5);
        p.pan.value = 0.4;
      }
      this.done(nodes, last);
    }
    // landscapes (On Land): 1 wind, 2 rain, 3 insects, 4 water drops, 5 distant rumble — filtered noise and small sine chirps
    env(I, m, dur, vel, t, out, nodes) {
      const A = this.ctx, L = Math.max(0.5, dur), amp = (I.gain || 0.3) * (0.3 + 0.7 * vel), g = A.createGain(), p = A.createStereoPanner(); g.connect(p); p.connect(out); nodes.push(g, p);
      p.pan.value = (Math.random() - 0.5) * 1.4; let last;
      if (m === 1 || m === 5) {                                     // wind: band-passed noise whose centre wanders; rumble: low-passed and slow
        const n = last = this.noise(t, L + 1, nodes), bp = A.createBiquadFilter(); bp.type = m === 1 ? 'bandpass' : 'lowpass'; bp.Q.value = m === 1 ? 1.2 : 0.7; n.connect(bp); bp.connect(g); nodes.push(bp);
        const f0 = m === 1 ? 300 + Math.random() * 500 : 90; bp.frequency.setValueAtTime(f0, t);
        for (let k = 1; k <= 4; k++) bp.frequency.linearRampToValueAtTime(f0 * (0.6 + Math.random() * (m === 1 ? 1.6 : 0.8)), t + L * k / 4);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp * (m === 5 ? 1.6 : 0.6), t + L * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + L + 0.8);
      } else if (m === 2) {                                         // rain: high noise, a little gusty
        const n = last = this.noise(t, L + 1, nodes), hp = A.createBiquadFilter(), lp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800; lp.type = 'lowpass'; lp.frequency.value = 7000; n.connect(hp); hp.connect(lp); lp.connect(g); nodes.push(hp, lp);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp * 0.35, t + 1.5); g.gain.setValueAtTime(amp * 0.35, t + L - 1); g.gain.linearRampToValueAtTime(0.0001, t + L + 0.8);
      } else if (m === 3) {                                         // insects: a high sine pulsing in short bursts
        const fr = 3800 + Math.random() * 2200, o = last = this.osc('sine', fr, t, t + L + 0.2, 0, nodes), am = A.createGain(), lfo = this.osc('square', 18 + Math.random() * 14, t, t + L + 0.2, 0, nodes), ld = A.createGain();
        am.gain.value = 0; ld.gain.value = 0.5; lfo.connect(ld); ld.connect(am.gain); o.connect(am); am.connect(g); nodes.push(am, ld);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp * 0.07, t + 0.3); g.gain.setValueAtTime(amp * 0.07, t + L - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + L);
      } else {                                                      // a water drop: a falling sine blip
        const o = last = this.osc('sine', 900 + Math.random() * 900, t, t + 0.3, 0, nodes); o.frequency.exponentialRampToValueAtTime(380 + Math.random() * 200, t + 0.12); o.connect(g);
        g.gain.setValueAtTime(amp * 0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      }
      this.done(nodes, last);
    }
    done(nodes, last) { this.live++; last.onended = () => { this.live--; for (const n of nodes) { try { n.disconnect(); } catch (e) {} } }; }
    tanhCurve(k) { const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; }
    impulse(sec) {
      const A = this.ctx, sr = A.sampleRate, n = Math.floor(sr * sec), b = A.createBuffer(2, n, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = b.getChannelData(ch); let lp = 0;
        for (let i = 0; i < n; i++) { const t = i / n, k = 0.12 + 0.8 * t; lp = lp * k + (Math.random() * 2 - 1) * (1 - k); d[i] = lp * Math.pow(1 - t, 2.6) * 1.6 * Math.min(1, i / (sr * 0.008)); }
        for (let r = 0; r < 9; r++) { const at = Math.floor(sr * (0.007 + r * 0.011 + (ch ? 0.003 : 0) + Math.random() * 0.006)); if (at < n) d[at] += (Math.random() < 0.5 ? -1 : 1) * 0.5 * Math.pow(0.82, r); }
      }
      return b;
    }
  }

  // ── a standard MIDI file from the note log (seconds → ticks at a fixed 120 BPM, so any tempo changes are exact) ──
  const GM = { lgtr: 29, rgtr: 27, steel: 25, hammond: 16, soft: 88, pad: 89, drone: 95, trumpet: 56, harmon: 59, tenor: 66, soprano: 64, bassclar: 71, rhodes: 4, guitar: 27, upright: 32, ebass: 33, moog: 38, lead: 81, strings: 50, seq: 87, vox: 54, piano: 0, marimba: 12, vibes: 11, glock: 9, organ: 19, pipe: 19, saxello: 64, tenorsax: 66, clarinet: 71, flute: 73, violin: 40, cello: 42, choir: 52 };
  function midiFile(log) {
    log = log.filter(e => !(INSTRUMENTS[e[1]] || {}).nomidi);
    const insts = [...new Set(log.map(e => e[1]))], tracks = [];
    const vlq = n => { const b = [n & 127]; while ((n >>= 7)) b.unshift((n & 127) | 128); return b; };
    const trk = evs => { evs.sort((a, b) => a[0] - b[0] || a[2] - b[2]); const out = []; let last = 0; for (const [t, bytes] of evs) { out.push(...vlq(Math.max(0, t - last)), ...bytes); last = t; } out.push(0, 0xff, 0x2f, 0); return [0x4d, 0x54, 0x72, 0x6b, ...[24, 16, 8, 0].map(s => (out.length >> s) & 255), ...out]; };
    tracks.push(trk([[0, [0xff, 0x51, 3, 0x07, 0xa1, 0x20]]]));
    insts.forEach((n, i) => {
      const drum = n === 'claps' || (INSTRUMENTS[n] || {}).drum, ch = drum ? 9 : i % 9 + (i >= 9 ? 1 : 0), evs = [[0, [0xc0 | ch, GM[n] || 0]]];
      for (const [t, inst, m, d, v] of log) if (inst === n) {
        const key = n === 'claps' ? 39 : drum ? Math.round(m) : Math.max(0, Math.min(127, Math.round(m))), a = Math.round(t * 960), b = Math.round((t + Math.max(0.05, d)) * 960), vel = Math.max(1, Math.min(127, Math.round(v * 127)));
        evs.push([a, [0x90 | ch, key, vel]]); evs.push([b, [0x80 | ch, key, 0]]);
      }
      tracks.push(trk(evs));
    });
    const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, tracks.length, 0x01, 0xe0];
    return new Uint8Array([...head, ...tracks.flat()]);
  }

  // ── the page: transport, controls, chips, mixer, picture, exports, sessions ──
  function start(cfg) {
    const $ = id => document.getElementById(id);
    const G = cfg.Score, INST = cfg.instruments;
    let octDials = {}, leadDial = null, leadKey = '';
    let settings = Object.assign({ seed: cfg.seed, vol: {}, oct: {}, lead: 'auto' }, JSON.parse(JSON.stringify(cfg.defaults)));
    for (const n of INST) if (settings.vol[n] === undefined) settings.vol[n] = 0.8;
    let score = new G(settings.seed), kit = null, playing = false, timer = null, nextT = 0, start0 = null, log = [], pending = [], replay = null;
    const timeline = [], noteLog = [];
    const applyCtl = () => { for (const k of Object.keys(cfg.defaults)) if (k !== 'vol') score.ctl[k] = clone(settings[k]); };
    const clone = v => v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
    applyCtl();

    // controls that change the score apply at the next step and are logged by step; mixer moves apply at once
    function change(key, value) {
      if (key.startsWith('vol.')) { const n = key.slice(4); settings.vol[n] = value; if (kit && kit.bus[n]) kit.bus[n].gain.setTargetAtTime(value, kit.ctx.currentTime, 0.05); return; }
      if (playing) pending.push([key, value]); else apply(key, value);
    }
    function apply(key, value) {
      if (key.startsWith('oct.')) { const n = key.slice(4); settings.oct[n] = value; if (playing || replay) log.push([score.step, key, value]); if (octDials[n]) octDials[n].set(value + 2); return; }
      if (key === 'lead') { settings.lead = value; if (playing || replay) log.push([score.step, key, value]); if (leadDial) buildLead(); return; }
      settings[key] = clone(value); score.ctl[key] = clone(value);
      if (playing || replay) log.push([score.step, key, clone(value)]);
      if (key === 'ens' && leadDial) buildLead();
      if (key === 'ens' && kit) { const add = value.filter(n => !kit.asked.has(n)); if (add.length) { kit.loading.want.push(...add); kit.load(add); } }
      // a choice that sets others with it (a piece and its tempo): applied and logged together, so replay is exact
      if (cfg.linked && cfg.linked[key] && !(replay && replay.has(score.step) && replay.get(score.step).some(([k]) => k !== key && k in (cfg.linked[key](value, settings) || {})))) {
        for (const [k2, v2] of Object.entries(cfg.linked[key](value, settings) || {})) { settings[k2] = clone(v2); score.ctl[k2] = clone(v2); if (playing || replay) log.push([score.step, k2, clone(v2)]); }
      }
      if (cfg.onControl) cfg.onControl(key, value, kit, settings);
      syncControls();
    }
    function stepSec() { return score.stepSec(); }
    function tick() {
      if (!kit) return;
      const ahead = window.OedioAudio && OedioAudio.ahead ? OedioAudio.ahead(0.35) : (document.hidden ? 1.6 : 0.35);
      while (nextT < kit.ctx.currentTime + ahead) {
        if (replay && replay.has(score.step)) for (const [k, v] of replay.get(score.step)) apply(k, v);
        else while (pending.length) { const [k, v] = pending.shift(); apply(k, v); }
        const d = stepSec(), r = score.advance();
        if (r.tuning !== undefined) kit.tuning = r.tuning;
        r.notes = arrange(r.notes.filter(n => n[0]));
        for (const n of r.notes) {
          const [inst, m, len, vel, , off, pan, shape] = n;
          const t = nextT + (off || 0) * d;
          kit.play(inst, m, len * d, vel, t, pan, shape);
          noteLog.push([+(t - start0).toFixed(4), inst, m, +(len * d).toFixed(4), vel]);
        }
        timeline.push({ t: nextT, d, view: r.view, notes: r.notes });
        if (cfg.onStep) cfg.onStep(r, nextT, d, kit);
        if (timeline.length > 600) timeline.splice(0, 100);
        nextT += d;
      }
    }
    // the instrument panel, as in AlgoGlass: the lead line can go to any chosen instrument, and every instrument can be
    // moved up or down two octaves. Both act on the notes as they are played (folded back into each instrument's real
    // range), so the score is untouched; the changes are logged, so a session still replays exactly.
    const pitched = n => INSTRUMENTS[n] && !INSTRUMENTS[n].drum && !['env', 'fx', 'edrum', 'kit', 'clap'].includes(INSTRUMENTS[n].type);
    function arrange(notes) {
      const L = settings.lead, lp = cfg.lead && cfg.lead.parts, useLead = L && L !== 'auto' && lp && settings.ens.includes(L) && pitched(L);
      if (!useLead && !Object.values(settings.oct).some(Boolean)) return notes;
      const out = [], seen = new Set();
      for (const n of notes) {
        let inst = n[0];
        if (useLead && lp.includes(n[4]) && pitched(inst)) inst = L;
        const o = pitched(inst) ? (settings.oct[inst] || 0) : 0;
        if (inst === n[0] && !o) { out.push(n); continue; }
        const R = INSTRUMENTS[inst].range; let m = n[1] + 12 * o; while (m < R[0]) m += 12; while (m > R[1]) m -= 12;
        if (inst !== n[0]) { const k = inst + ':' + m + ':' + (n[5] || 0); if (seen.has(k)) continue; seen.add(k); }
        const x = n.slice(); x[0] = inst; x[1] = m; out.push(x);
      }
      return out;
    }
    // a rotary dial with detents, after AlgoGlass's
    function makeDial(host, steps, value, onChange, o = {}) {
      const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), n = steps.length, A0 = -135, A1 = 135, big = !o.small;
      const pad = o.labels === false ? 10 : big ? 78 : 34; svg.setAttribute('viewBox', big && o.labels !== false ? `${-pad} -12 ${200 + 2 * pad} 200` : `${-pad} ${-pad} ${200 + 2 * pad} ${200 + 2 * pad}`); svg.setAttribute('role', 'slider'); svg.setAttribute('tabindex', '0');
      svg.setAttribute('aria-label', o.label || 'dial'); svg.setAttribute('aria-valuemin', 0); svg.setAttribute('aria-valuemax', n - 1); svg.classList.add(o.small ? 'pr-oct' : 'pr-lead');
      const el = (tag, at, parent = svg) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); parent.appendChild(e); return e; };
      el('circle', { class: 'face', cx: 100, cy: 100, r: big ? 58 : 46 });
      const mark = el('g', { class: 'mark' }); el('line', { x1: 100, y1: 100, x2: 100, y2: big ? 52 : 62 }, mark);
      const ang = i => A0 + (n === 1 ? 0.5 : i / (n - 1)) * (A1 - A0), dets = [];
      for (let i = 0; i < n; i++) {
        const a = ang(i) * Math.PI / 180, r = big ? 76 : 70, g = el('g', { class: 'det' }); dets.push(g);
        el('circle', { cx: 100 + r * Math.sin(a), cy: 100 - r * Math.cos(a), r: big ? 8 : 11 }, g);
        if (o.labels !== false && (big || true)) { const R2 = big ? 98 : 92, t = el('text', { x: 100 + R2 * Math.sin(a), y: 100 - R2 * Math.cos(a) + 5, 'text-anchor': Math.sin(a) > 0.3 ? 'start' : Math.sin(a) < -0.3 ? 'end' : 'middle' }, g); t.textContent = steps[i]; }
        g.addEventListener('pointerdown', e => { e.stopPropagation(); set(i, true); });
      }
      let v = value;
      function render() { mark.setAttribute('transform', `rotate(${ang(v)} 100 100)`); dets.forEach((d, i) => d.classList.toggle('on', i === v)); svg.setAttribute('aria-valuenow', v); svg.setAttribute('aria-valuetext', steps[v]); if (o.out) o.out.textContent = o.outText ? o.outText(v) : steps[v]; }
      function set(i, fire) { i = Math.max(0, Math.min(n - 1, Math.round(i))); if (i === v) return; v = i; render(); if (fire) onChange(v); }
      const fromPointer = e => { const r = svg.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2); let a = Math.atan2(x, -y) * 180 / Math.PI; a = Math.max(A0, Math.min(A1, a)); set((a - A0) / (A1 - A0) * (n - 1), true); };
      let drag = false;
      svg.addEventListener('pointerdown', e => { drag = true; svg.setPointerCapture(e.pointerId); fromPointer(e); });
      svg.addEventListener('pointermove', e => { if (drag) fromPointer(e); });
      svg.addEventListener('pointerup', () => { drag = false; });
      svg.addEventListener('keydown', e => { if (['ArrowRight', 'ArrowUp'].includes(e.key)) { set(v + 1, true); e.preventDefault(); } if (['ArrowLeft', 'ArrowDown'].includes(e.key)) { set(v - 1, true); e.preventDefault(); } });
      host.appendChild(svg); render();
      return { set: i => set(i, false), get: () => v, el: svg };
    }
    function ensureKit() {
      if (!kit) {
        // only the chosen instruments load at first; others load when switched on
        kit = new Kit(INST, instNow().filter(n => settings.ens.includes(n))); kit.onload = showLoading; showLoading(kit.loading); if (cfg.gain) kit.out.gain.value *= cfg.gain;
        for (const n of INST) kit.bus[n].gain.value = settings.vol[n];
        if (cfg.onControl) for (const k of Object.keys(cfg.defaults)) cfg.onControl(k, settings[k], kit, settings);
      }
      kit.ctx.resume();
      return kit;
    }
    // wait for the chosen instruments' samples before the clock starts: notes asked of an instrument still loading are
    // lost, and without the piano (which loads first) the opening bars would be silent
    let waitTimer = null;
    function play() {
      ensureKit();
      const need = instNow().filter(n => settings.ens.includes(n));
      if (!need.every(n => kit.ready(n))) {
        if (waitTimer) return;
        const t0 = Date.now(); $('pr-play').textContent = 'Loading…';
        waitTimer = setInterval(() => { if (need.every(n => kit.ready(n)) || Date.now() - t0 > 25000) { clearInterval(waitTimer); waitTimer = null; begin(); } }, 100);
        return;
      }
      begin();
    }
    function begin() {
      if (start0 === null) { start0 = kit.ctx.currentTime + 0.1; nextT = start0; snapshot0 = JSON.parse(JSON.stringify(settings)); }
      else nextT = Math.max(nextT, kit.ctx.currentTime + 0.05);
      playing = true; $('pr-play').textContent = 'Pause'; clock().start(); tick(); session('playing');
    }
    function pause() { if (waitTimer) { clearInterval(waitTimer); waitTimer = null; } playing = false; if (clk) clk.stop(); $('pr-play').textContent = 'Play'; session('paused'); }
    // the scheduler's clock keeps time in a hidden page (a locked phone); the lock screen gets play and pause
    let clk = null;
    const clock = () => clk || (clk = window.OedioAudio && OedioAudio.ticker ? OedioAudio.ticker(tick, 50) : { start() { clearInterval(timer); timer = setInterval(tick, 50); }, stop() { clearInterval(timer); } });
    function session(st) {
      const OA = window.OedioAudio; if (!OA || !OA.nowPlaying) return;
      if (st === 'playing') OA.nowPlaying(window.PROC_NOW_PLAYING || { title: document.title.split('·')[0].trim(), artist: 'Soundstroll' }, { play: () => { if (!playing) play(); }, pause: () => { if (playing) pause(); } });
      OA.playbackState(st);
    }
    let snapshot0 = null;
    // a new performance that carries on from the current one on the same clock (the Soundstroll queue: the next song starts
    // on the beat after the last one, with no gap and no restart of the audio); patch sets settings first (seed, pieces…)
    function renew(patch) {
      for (const [k, v] of Object.entries(patch || {})) settings[k] = clone(v);
      score = new G(settings.seed); applyCtl(); log = []; pending = []; noteLog.length = 0;
      if (playing) { start0 = nextT; snapshot0 = JSON.parse(JSON.stringify(settings)); } else start0 = null;
      if (cfg.onControl && kit) for (const k of Object.keys(cfg.defaults)) cfg.onControl(k, settings[k], kit, settings);
      syncControls();
    }
    function restart(keepReplay) {
      const was = playing; pause();
      score = new G(settings.seed); applyCtl();
      log = []; pending = []; timeline.length = 0; noteLog.length = 0; start0 = null;
      if (!keepReplay) { replay = null; $('pr-replay').hidden = true; }
      if (was) play();
    }
    function showLoading(L) {
      const wait = L.want.filter(k => !L.done.includes(k)).map(k => INSTRUMENTS[k].label.toLowerCase());
      $('pr-loadstat').textContent = wait.length ? 'Loading recordings: ' + wait.join(', ') + '…' : '';
    }

    // ── controls built from the score's description ──
    const host = $('pr-controls');
    for (const c of cfg.controls) {
      const row = document.createElement('div'); row.className = 'ag-row';
      const lab = document.createElement('span'); lab.className = 'ag-read'; lab.style.width = '96px'; lab.textContent = c.label; row.appendChild(lab);
      if (c.type === 'seg') {
        const seg = document.createElement('span'); seg.className = 'ag-seg';
        for (const [v, l] of c.options) { const L = document.createElement('label'), i = document.createElement('input'); i.type = 'radio'; i.name = 'pr-' + c.key; i.value = v; L.appendChild(i); L.append(l); i.addEventListener('change', () => i.checked && change(c.key, c.num ? +v : v)); seg.appendChild(L); }
        row.appendChild(seg);
      } else if (c.type === 'range') {
        const i = document.createElement('input'); i.type = 'range'; i.min = c.min; i.max = c.max; i.step = c.step || 1; i.id = 'pr-' + c.key;
        const o = document.createElement('output'); o.className = 'ag-read'; o.id = 'pr-' + c.key + '-out';
        i.addEventListener('input', () => { o.textContent = (c.fmt || (x => x))(+i.value); }); i.addEventListener('change', () => change(c.key, +i.value));
        row.appendChild(i); row.appendChild(o);
      } else if (c.type === 'check') {
        const L = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.id = 'pr-' + c.key; L.appendChild(i); L.append(c.text || ''); i.addEventListener('change', () => change(c.key, i.checked)); row.appendChild(L);
      } else if (c.type === 'select') {
        const sel = document.createElement('select'); sel.className = 'pr-sel'; sel.id = 'pr-' + c.key;
        for (const [v, l] of c.options) { const o = document.createElement('option'); o.value = v; o.textContent = l; sel.appendChild(o); }
        sel.addEventListener('change', () => change(c.key, c.num ? +sel.value : sel.value)); row.appendChild(sel);
      } else if (c.type === 'text') {                         // a text the score reads (a chord chart): applied with its button
        const ta = document.createElement('textarea'); ta.className = 'pr-text'; ta.id = 'pr-' + c.key; ta.rows = c.rows || 4; ta.spellcheck = false;
        const b = document.createElement('button'); b.className = 'btn tonal'; b.textContent = c.button || 'Apply'; b.id = 'pr-' + c.key + '-go';
        const msg = document.createElement('span'); msg.className = 'ag-read'; msg.id = 'pr-' + c.key + '-msg'; msg.style.fontSize = '12px';
        b.addEventListener('click', () => { const v = ta.value.trim(); const err = c.check ? c.check(v) : ''; msg.textContent = err || ''; if (!err) change(c.key, v); });
        row.appendChild(ta); row.appendChild(b); row.appendChild(msg); row.classList.add('pr-textrow');
      }
      row.dataset.key = c.key;
      if (c.info && window.OedioExplain) window.OedioExplain.add(lab, c.info, { label: c.label });
      if (c.hint) { const h = document.createElement('p'); h.className = 'ag-read pr-hint'; h.style.flexBasis = '100%'; h.style.margin = '0 0 0 106px'; h.style.fontSize = '12px'; h.style.opacity = '.75'; h.textContent = c.hint; row.appendChild(h); }
      host.appendChild(row);
    }
    // instrument chips: the score assigns its players to whichever are chosen
    const chips = $('pr-chips');
    for (const n of INST) { const L = document.createElement('label'), i = document.createElement('input'); L.className = 'ag-chip'; i.type = 'checkbox'; i.dataset.inst = n; L.appendChild(i); L.append(INSTRUMENTS[n].label); chips.appendChild(L);
      i.addEventListener('change', () => { let on = INST.filter(x => x === n ? i.checked : settings.ens.includes(x)); if (!on.length) { i.checked = true; return; } change('ens', on); }); }
    // mixer
    const mix = $('pr-mixer'); mix.classList.add('pr-mix3');
    for (const n of INST) {
      const s = document.createElement('span'); s.textContent = INSTRUMENTS[n].label; const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 1; r.step = 0.01; r.id = 'pr-vol-' + n; r.setAttribute('aria-label', INSTRUMENTS[n].label + ' volume'); r.addEventListener('input', () => change('vol.' + n, +r.value));
      const d = document.createElement('span'); d.className = 'ag-dial pr-octcell'; mix.appendChild(s); mix.appendChild(r); mix.appendChild(d);
      if (pitched(n)) octDials[n] = makeDial(d, ['−2', '−1', '0', '+1', '+2'], 2, i => change('oct.' + n, i - 2), { small: true, label: INSTRUMENTS[n].label + ' octave' });
    }
    // the lead dial: Auto (as the piece is written) or any chosen instrument, rebuilt when the instruments change
    const instNow = () => cfg.instFilter ? cfg.instFilter(settings) : INST;
    function buildLead() {
      const box = $('pr-lead'); if (!box || !cfg.lead) { if (box) box.closest('.pr-leadrow').hidden = true; return; }
      const opts = ['auto', ...instNow().filter(n => settings.ens.includes(n) && pitched(n))], key = opts.join(',');
      const cur = Math.max(0, opts.indexOf(settings.lead));
      if (key === leadKey) { leadDial.set(cur); return; }
      leadKey = key; box.innerHTML = '';
      const cap = $('pr-lead-cap'); if (cap && cap.firstChild && cap.firstChild.nodeType === 3) cap.firstChild.textContent = 'Lead: ' + (cfg.lead.note || 'the tune');
      const short = n => n === 'auto' ? 'Auto' : INSTRUMENTS[n].label.replace(/ (synth|sax|machine|trumpet)$/i, m => m === ' trumpet' ? '' : m).split(' ').slice(0, 2).join(' ');
      leadDial = makeDial(box, opts.map(short), cur, i => change('lead', opts[i]), { label: 'Lead instrument', labels: opts.length <= 13, out: $('pr-lead-out'), outText: i => i === 0 ? 'Auto: ' + (cfg.lead.auto || 'as written') : INSTRUMENTS[opts[i]].label });
    }
    function syncControls() {
      for (const c of cfg.controls) {
        if (c.type === 'seg') document.querySelectorAll(`input[name="pr-${c.key}"]`).forEach(i => { i.checked = String(settings[c.key]) === i.value; });
        else if (c.type === 'range') { $('pr-' + c.key).value = settings[c.key]; $('pr-' + c.key + '-out').textContent = (c.fmt || (x => x))(settings[c.key]); }
        else if (c.type === 'check') $('pr-' + c.key).checked = !!settings[c.key];
        else if (c.type === 'select') $('pr-' + c.key).value = String(settings[c.key]);
        else if (c.type === 'text' && document.activeElement !== $('pr-' + c.key)) $('pr-' + c.key).value = c.show ? c.show(settings) : (settings[c.key] || '');
        const row = host.querySelector(`[data-key="${c.key}"]`); if (row && c.when) row.hidden = !c.when(settings);
      }
      const shown = new Set(instNow());
      document.querySelectorAll('#pr-chips input').forEach(i => { i.checked = settings.ens.includes(i.dataset.inst); i.closest('label').hidden = !shown.has(i.dataset.inst); });
      for (const n of INST) { const r = $('pr-vol-' + n); if (r) { const on = shown.has(n); r.hidden = !on; r.previousElementSibling.hidden = !on; r.nextElementSibling.hidden = !on; } }
      for (const n of INST) { $('pr-vol-' + n).value = settings.vol[n]; if (octDials[n]) octDials[n].set((settings.oct[n] || 0) + 2); }
      buildLead();
      if (cfg.describe) $('pr-note').textContent = cfg.describe(settings);
    }
    syncControls();

    $('pr-play').addEventListener('click', () => playing || waitTimer ? pause() : play());
    $('pr-restart').addEventListener('click', () => { settings.seed = (settings.seed * 1103515245 + 12345) % 2147483647 || 7; $('pr-seed').value = settings.seed; restart(); });
    $('pr-seed').value = settings.seed;
    // a seed typed in: the same number always gives the same performance (with the same settings)
    const useSeed = () => {
      const v = Math.floor(Number($('pr-seed').value));
      if (!Number.isFinite(v) || v < 1 || v > 2147483646) { $('pr-seed').value = settings.seed; return; }
      settings.seed = v; restart();
    };
    $('pr-seed-go').addEventListener('click', useSeed);
    $('pr-seed').addEventListener('keydown', e => { if (e.key === 'Enter') useSeed(); });
    // explainers for the parts every composer page shares
    if (window.OedioExplain) window.OedioExplain.addAll({
      '#pr-play': ['Play', 'Starts or pauses the performance. The first tap also unlocks sound on phones; recordings load the first time an instrument is needed.'],
      '#pr-restart': ['New performance', 'Starts again from the beginning with the next seed in a fixed sequence, so you hear a new performance of the same process: new patterns, new choices, same rules and settings.'],
      '#pr-seed-go': ['Seed', 'Every choice the process makes that is not set by a control comes from a sequence of numbers that starts from this seed. Type any whole number and press Use seed (or Enter) to hear that performance from the beginning.\n\nThe same seed with the same settings always plays the same piece, note for note, so you can share a number or come back to a performance you liked.'],
      '#pr-chips': ['Instruments', 'Choose which instruments play. The process assigns its players to whichever are chosen; switch one off and its part passes to the others. At least one stays on.'],
      '#pr-mixer': ['Mixer', 'Each instrument\'s volume and octave. The volume acts at once and never changes what is played. The octave dial moves an instrument up or down as much as two octaves, lead line included; notes that would fall outside the instrument\'s real range fold back by an octave. Octave changes are kept in saved sessions.'],
      '#pr-lead-cap': ['Lead', 'Turn the dial to choose which instrument plays the lead line (the tune, theme or head; what counts as the lead is listed under the dial). Auto plays it as the piece is written. Only instruments that are switched on appear on the dial.'],
      '#pr-rec': ['Record audio', 'Records what you hear, from now until you press it again, and downloads it as a sound file (m4a on iPhone and Safari, webm elsewhere). The file name carries the seed.'],
      '#pr-midi': ['MIDI file', 'Downloads every note played so far as a standard MIDI file, one track per instrument, to open in a notation program or a music workstation.'],
      '#pr-save': ['Save session', 'Downloads a small file holding the seed, the settings you started with and every change you made, timed to the beat it took effect on. Loading it replays the performance exactly.'],
    });
    if (window.OedioExplain) window.OedioExplain.add($('pr-load').closest('label'), 'Opens a saved session and replays it exactly, including your control changes at the beats you made them.', { label: 'Load session' });

    // ── picture ──
    const cv = $('pr-canvas'), cx = cv.getContext('2d');
    function frame() {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
      const now = kit ? kit.ctx.currentTime : 0;
      let i = timeline.length - 1; while (i > 0 && timeline[i].t > now) i--;
      cfg.draw(cx, cv.width, cv.height, { now, at: timeline[i], timeline, settings, playing, dpr, kit });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    $('pr-full').addEventListener('click', () => { const st = $('pr-stage'); document.fullscreenElement ? document.exitFullscreen() : (st.requestFullscreen || st.webkitRequestFullscreen).call(st); });

    // ── exports ──
    const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    let rec = null, parts = [];
    $('pr-rec').addEventListener('click', () => {
      if (!kit) play();
      if (rec) { rec.stop(); return; }
      parts = []; rec = new MediaRecorder(kit.rec.stream); rec.ondataavailable = e => parts.push(e.data);
      rec.onstop = () => { save(new Blob(parts, { type: rec.mimeType }), `${cfg.name}-${settings.seed}.${/mp4|aac/.test(rec.mimeType) ? 'm4a' : 'webm'}`); rec = null; $('pr-rec').textContent = 'Record audio'; $('pr-rec').classList.remove('on'); };
      rec.start(); $('pr-rec').textContent = 'Stop and save'; $('pr-rec').classList.add('on');
    });
    $('pr-midi').addEventListener('click', () => save(new Blob([midiFile(noteLog)], { type: 'audio/midi' }), `${cfg.name}-${settings.seed}.mid`));
    $('pr-save').addEventListener('click', () => save(new Blob([JSON.stringify({ app: cfg.name, version: 1, seed: (snapshot0 || settings).seed, settings: snapshot0 || settings, log }, null, 1)], { type: 'application/json' }), `${cfg.name}-session-${settings.seed}.json`));
    $('pr-load').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; loadSession(JSON.parse(await f.text())); e.target.value = ''; });
    function loadSession(s) {
      if (s.app !== cfg.name) { $('pr-replay').hidden = false; $('pr-replay').textContent = 'That session belongs to another piece.'; return; }
      settings.oct = {}; settings.lead = 'auto';           // sessions saved before the instrument panel had neither
      settings = Object.assign(settings, JSON.parse(JSON.stringify(s.settings))); $('pr-seed').value = settings.seed;
      replay = new Map(); for (const [st, k, v] of s.log) { if (!replay.has(st)) replay.set(st, []); replay.get(st).push([k, v]); }
      restart(true); syncControls(); if (kit) for (const n of INST) kit.bus[n].gain.value = settings.vol[n];
      $('pr-replay').hidden = false; $('pr-replay').textContent = `Replaying a session: seed ${settings.seed}, ${s.log.length} control changes`;
      play();
    }
    window.ProcPlayer = { cfg, get score() { return score; }, get kit() { return kit; }, ensureKit, get timeline() { return timeline; }, get start0() { return start0; }, get playing() { return playing; }, get nextT() { return nextT; }, change, play, pause, restart, renew, noteLog, get log() { return log; }, loadSession, settings: () => settings, INSTRUMENTS };
  }

  // each tab's engine registers its configuration; a page plays it, unless the page is MixStroll, which combines them
  const engines = {};
  // a page plays its own engine; a file that holds several (a family of artists) is told which by window.PROC_ONLY
  function engine(cfg) { engines[cfg.name] = cfg; if (!window.PROC_MIX && (!window.PROC_ONLY || window.PROC_ONLY === cfg.name)) window.addEventListener('DOMContentLoaded', () => start(cfg)); }
  window.Proc = { rng, Kit, INSTRUMENTS, midiFile, start, engine, engines };
})();
