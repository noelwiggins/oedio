/* Process music core: the shared engine under AlgoRiley and AlgoReich.
   A score (deterministic, seeded, stepped) says what each player does; this file plays it on recorded instruments, draws it,
   takes the listener's controls at step boundaries (so a saved session replays exactly), and exports audio, MIDI and the
   session. Recordings come from the same library as AlgoGlass (samples/manifest.json). Every sound is a recording: since
   2026-12-06 the electronic instruments too (analog synthesizers, a transistor organ and a TR-808 recorded from the
   hardware; field recordings for the road and the landscapes; tools/prepanalog.py). Nothing is synthesized in the
   browser; filters, envelopes and modulation only shape the recordings. */
(function () {
  'use strict';
  const BASE = '/static/darwin/algo/glass/samples/';

  // ── seeded randomness for scores ──
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // a note's `lv` in the manifest is its playback trim (tools/samplelevels.py): soft and loud sets were recorded far apart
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
    saxello:  { label: 'Soprano sax', type: 'held', wind: true, body: 560, set: m => ({ p: m.ens.saxello }), range: [56, 87], pan: 0.2, send: 0.38, gain: 0.4 },
    tenorsax: { label: 'Tenor sax', type: 'held', wind: true, body: 300, set: m => m.proc.tenorsax, range: [44, 76], pan: -0.25, send: 0.36, gain: 0.42 },
    clarinet: { label: 'Clarinet', type: 'held', wind: true, set: m => m.proc.clarinet, short: m => m.proc.clarinetstac, range: [50, 89], pan: 0.25, send: 0.38, gain: 0.42 },
    flute:    { label: 'Flute', type: 'held', wind: true, set: m => ({ p: m.ens.flute }), short: m => ({ p: m.plus.flute_sp, f: m.plus.flute_sf }), range: [60, 96], pan: 0.35, send: 0.4, gain: 0.32 },
    violin:   { label: 'Violin', type: 'bowed', set: m => m.violin2, range: [55, 96], pan: 0.3, send: 0.4, gain: 0.42 },
    cello:    { label: 'Cello', type: 'bowed', set: m => m.cello, range: [36, 72], pan: -0.15, send: 0.36, gain: 0.5 },
    choir:    { label: 'Choir', type: 'choir', set: m => m.choir, range: [45, 79], pan: 0.05, send: 0.45 },
    // AlgoKraft's voices: the recorded choir, filtered
    // like the tape loops of a Mellotron or the optical discs of a Vako Orchestron
    // electronic instruments, all recordings of the hardware (samples/analog, see tools/prepanalog.py): analog synthesizers
    // (Korg Minilogue, Jen SX-2000, Arturia MicroBrute, Moog Minitaur, Korg Mono-Poly; Modular Samples, public domain/CC0),
    // an Elektronika EM-25 string machine (samples/xp, see tools/prepx.py), a 1970s Italian string machine (Anode Labs' Mecate, CC BY 4.0), a 1983 Unitra transistor organ, a Roland TR-808
    moog:     { label: 'Bass synth', type: 'held', set: m => m.analog.bass, range: [24, 60], pan: 0, send: 0.08, gain: 0.36, attack: 0.006, release: 0.07, gm: 38 },
    lead:     { label: 'Lead synth', type: 'held', set: m => m.xp.lead, range: [55, 96], pan: 0.12, send: 0.3, gain: 0.59, attack: 0.012, release: 0.16, gm: 81 },
    strings:  { label: 'String machine (EM-25)', type: 'held', set: m => m.xp.strings, loopWide: true, range: [43, 89], pan: -0.1, send: 0.42, gain: 0.34, attack: 0.3, release: 0.55, gm: 50 },
    seq:      { label: 'Sequencer', type: 'mallet', set: m => m.xp.seq, range: [43, 91], pan: -0.25, send: 0.22, ring: 0.35, level: 0.23, gm: 87 },
    vox:      { label: 'Vox machine', type: 'choir', machine: true, set: m => m.choir, range: [45, 79], pan: 0.18, send: 0.5, gm: 54 },
    edrums:   { label: 'Drum machine (TR-808)', type: 'kit', drum: true, nearest: true, set: m => m.analog['808'], range: [0, 127], pan: 0, send: 0.12, gain: 0.4 },
    road:     { label: 'Road and rail', type: 'fx', set: m => m.analog.road, range: [0, 127], pan: 0, send: 0.3, gain: 0.85, nomidi: true },
    // AlgoMiles and AlgoColtrane: jazz instruments, all recordings (samples/jazz, see tools/prepjazz.py)
    trumpet:  { label: 'Trumpet', type: 'held', wind: true, set: m => m.jazz.trumpet, short: m => m.jazz.trumpetstac, vib: m => m.jazz.trumpetvib, range: [52, 84], pan: 0.12, send: 0.32, gain: 0.46, gm: 56, air: true },
    harmon:   { label: 'Harmon trumpet', type: 'held', wind: true, set: m => m.jazz.harmon, range: [55, 82], pan: 0.1, send: 0.38, gain: 0.62, gm: 59, air: true },
    tenor:    { label: 'Tenor sax', type: 'held', wind: true, body: 300, set: m => m.jazz.tenor, short: m => m.jazz.tenorstac, vib: m => m.proc.tenorsax, range: [44, 80], pan: -0.15, send: 0.3, gain: 0.42, gm: 66, air: true },
    soprano:  { label: 'Soprano sax', type: 'held', wind: true, body: 560, set: m => ({ p: m.jazz.soprano.p }), short: m => m.jazz.saxellostac, vib: m => ({ p: m.jazz.soprano.v }), range: [56, 88], pan: 0.18, send: 0.34, gain: 0.36, gm: 64, air: true },
    bassclar: { label: 'Bass clarinet', type: 'held', wind: true, body: 260, set: m => m.jazz.bassclar, range: [37, 76], pan: -0.3, send: 0.3, gain: 0.45, gm: 71, air: true },
    rhodes:   { label: 'Electric piano', type: 'keys', set: m => m.jazz.rhodes, range: [29, 96], pan: -0.2, send: 0.25, gain: 0.5, gm: 4 },
    // electric guitars are a real Fender Stratocaster recorded note by note through an amp (FreePats FSBS, CC0; tools/prepstrat.py):
    // the old archtop pushed through a waveshaper sounded synthetic (Noel, 2026-12-27), so no added drive
    guitar:   { label: 'Electric guitar', type: 'pluck', set: m => ({ p: m.strat.jazz.p, f: m.strat.jazz.f }), short: m => ({ p: m.strat.jazz.s, f: m.strat.jazz.s }), range: [40, 86], pan: 0.35, send: 0.25, gain: 0.13, gm: 27 },
    upright:  { label: 'Double bass', type: 'pluck', set: m => m.jazz.upright, range: [28, 60], pan: -0.05, send: 0.12, gain: 0.85, gm: 32, ring: 0.9 },
    ebass:    { label: 'Electric bass', type: 'pluck', set: m => ({ p: m.xp.ebass }), range: [26, 55], pan: 0, send: 0.08, gain: 0.7, gm: 33, ring: 0.6 },
    // the Rhythm section's four drum machines (samples/dm; see CREDITS): exact, so no hit-to-hit pitch wander
    dm909:    { label: 'TR-909 style', type: 'kit', drum: true, machine: true, exact: true, set: m => m.dm['909'], range: [0, 127], pan: 0, send: 0.08, gain: 0.55 },
    dmlinn:   { label: 'LinnDrum', type: 'kit', drum: true, machine: true, exact: true, set: m => m.dm.linn, range: [0, 127], pan: 0, send: 0.1, gain: 0.55 },
    dmdmx:    { label: 'DMX style', type: 'kit', drum: true, machine: true, exact: true, set: m => m.dm.dmx, range: [0, 127], pan: 0, send: 0.08, gain: 0.55 },
    dmmpc:    { label: 'MPC60 style', type: 'kit', drum: true, machine: true, exact: true, set: m => m.dm.mpc, range: [0, 127], pan: 0, send: 0.1, gain: 0.55 },
    kit:      { label: 'Drums', type: 'kit', drum: true, set: m => m.jazz.kit, range: [0, 127], pan: 0, send: 0.18, gain: 0.45 },
    perc:     { label: 'Percussion', type: 'kit', drum: true, set: m => m.jazz.perc, range: [0, 127], pan: 0.3, send: 0.3, gain: 0.45 },
    // AlgoEno: a soft analog synth voice (the Synthi lines of Discreet Music), a string machine as the pad, an
    // organ drone, landscapes recorded in national parks, and the tam-tam
    soft:     { label: 'Synthi', type: 'held', set: m => m.xp.soft, range: [43, 91], pan: 0.1, send: 0.45, gain: 0.26, attack: 0.3, release: 0.9, gm: 88 },
    pad:      { label: 'Pad (string machine)', type: 'held', set: m => m.analog.mecate, range: [36, 88], pan: -0.1, send: 0.55, gain: 1.4, attack: 1.6, release: 2.5, gm: 89 },
    drone:    { label: 'Drone', type: 'held', set: m => m.analog.drone, range: [24, 60], pan: 0, send: 0.4, gain: 0.54, attack: 3, release: 4, gm: 95 },
    folkrec:  { label: 'The 1939 recording', type: 'tape', set: () => (window.FOLK_REC && window.FOLK_REC.url ? [{ f: window.FOLK_REC.url, m: 60 }] : []), range: [0, 127], pan: 0, send: 0.06, gain: 0.9, nomidi: true },
    land:     { label: 'Landscape', type: 'env', set: m => m.analog.land, range: [0, 127], pan: 0, send: 0.5, gain: 0.36, nomidi: true },
    // AlgoHead: a rock band of the late 1960s and 1970s (the guitars share the electric guitar's recordings; the organ is a
    // real Hammond B3 through a Leslie on slow, recorded note by note: hammondman's samples on Freesound, CC0)
    // the lead guitar is a recorded Fender through a real amp (FreePats FSBS, CC0): the old one, a clean archtop pushed through a
    // waveshaper, sounded thin and synthetic (Noel, 2026-12-06). No added drive: the recording is already overdriven.
    lgtr:     { label: 'Lead guitar', type: 'pluck', set: m => m.xp.dgtr, range: [40, 88], pan: 0.28, send: 0.3, gain: 0.076, gm: 29, ring: 2.2, cap: 6500 },
    rgtr:     { label: 'Rhythm guitar', type: 'pluck', set: m => ({ p: m.strat.clean.p, f: m.strat.clean.f }), short: m => ({ p: m.strat.clean.s, f: m.strat.clean.s }), range: [40, 80], pan: -0.38, send: 0.22, gain: 0.2, gm: 27 },
    cgtr:     { label: 'Crunch guitar', type: 'pluck', set: m => ({ p: m.strat.crunch.p, f: m.strat.crunch.f }), short: m => ({ p: m.strat.crunch.s, f: m.strat.crunch.s }), range: [40, 86], pan: 0.3, send: 0.2, gain: 0.12, gm: 29, ring: 2.6 },
    steel:    { label: 'Pedal steel', type: 'pluck', set: m => ({ p: m.strat.clean.p, f: m.strat.clean.f }), range: [52, 88], pan: 0.45, send: 0.42, gain: 0.23, gm: 25, ring: 1.6 },
    hammond:  { label: 'Hammond organ', type: 'held', set: m => m.analog.b3, loopWide: true, range: [36, 91], pan: -0.2, send: 0.25, gain: 0.3, attack: 0.006, release: 0.06, gm: 16 },
    kit2:     { label: 'Drums 2', type: 'kit', drum: true, set: m => m.jazz.kit, range: [0, 127], pan: 0.3, send: 0.2, gain: 0.42 },
    timp:     { label: 'Timpani', type: 'kit', drum: true, set: m => ({ 41: m.drums.timp, 43: m.drums.troll }), range: [0, 127], pan: 0.2, send: 0.4, gain: 0.5 },
    // AlgoWaits: brass of a street band, a tired upright piano, and a junkyard of struck metal and wood
    trombone: { label: 'Trombone', type: 'held', wind: true, set: m => m.xp.trombone, short: m => m.waits.trombonestac, range: [34, 72], pan: 0.22, send: 0.3, gain: 1.2, gm: 57, air: true },
    tuba:     { label: 'Tuba', type: 'held', wind: true, set: m => m.waits.tuba, short: m => m.waits.tubastac, range: [28, 60], pan: -0.08, send: 0.18, gain: 0.62, gm: 58 },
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
    dgtr:     { label: 'Distorted guitar', type: 'pluck', set: m => m.xp.dgtr, range: [36, 88], pan: 0.3, send: 0.18, gain: 0.09, gm: 30, ring: 3 },
    orch:     { label: 'Orchestral percussion', type: 'kit', drum: true, set: m => ({ 36: m.drums.kick, 38: m.drums.snare, 39: m.drums.roll, 49: m.drums.crash }), range: [0, 127], pan: 0.12, send: 0.4, gain: 0.5 },
    hpsi:     { label: 'Harpsichord', type: 'mallet', set: m => m.classic.hpsi, range: [30, 89], pan: -0.1, send: 0.24, ring: 2.6, gm: 7, level: 1.4 },
    charp:    { label: 'Harp', type: 'mallet', set: m => m.classic.harp, range: [28, 100], pan: 0.25, send: 0.42, ring: 3.6, gm: 47, level: 2.4 },
    chimes:   { label: 'Chimes', type: 'mallet', set: m => m.classic.chimes, range: [60, 96], pan: 0.15, send: 0.5, ring: 4.5, gm: 15, level: 1.6 },
    oboe:     { label: 'Oboe', type: 'held', wind: true, set: m => m.classic.oboe, range: [58, 89], pan: 0.12, send: 0.36, gain: 0.42, gm: 69 },
    bassoon:  { label: 'Bassoon', type: 'held', wind: true, set: m => m.classic.bassoon, range: [34, 75], pan: -0.08, send: 0.34, gain: 0.5, gm: 71 },
    horn:     { label: 'French horn', type: 'held', wind: true, set: m => m.xp.horn, short: m => ({ p: m.plus.horn_sp, f: m.plus.horn_sf }), range: [36, 77], pan: -0.28, send: 0.45, gain: 0.48, gm: 61 },
    vlns:     { label: 'Violins', type: 'held', set: m => m.classic.vlns, range: [55, 96], pan: -0.32, send: 0.42, gain: 0.9, gm: 49 },
    vcs:      { label: 'Cellos', type: 'held', set: m => m.classic.vcs, range: [36, 77], pan: 0.3, send: 0.4, gain: 0.4, gm: 49 },
    cb:       { label: 'Double bass (bowed)', type: 'held', set: m => m.classic.cb, range: [28, 60], pan: 0.38, send: 0.38, gain: 0.55, gm: 44 },
    vpizz:    { label: 'Violins pizzicato', type: 'mallet', set: m => m.classic.vpizz, range: [55, 88], pan: -0.3, send: 0.36, ring: 0.9, gm: 46, level: 2.4 },
    cpizz:    { label: 'Cellos pizzicato', type: 'mallet', set: m => m.classic.cpizz, range: [36, 79], pan: 0.3, send: 0.34, ring: 1.0, gm: 46, level: 2.4 },
    // VCSL (CC0) and FreePats (CC0) recordings for the global innovators' tabs; stand-ins are named on each page
    sitar:    { label: 'Sitar', type: 'pluck', set: m => m.xp.sitar, range: [36, 86], pan: -0.12, send: 0.3, gain: 2.5, gm: 104, ring: 3 },
    alto:     { label: 'Alto sax', type: 'held', wind: true, body: 420, set: m => ({ p: m.plus.alto_p, f: m.xp.alto.p }), short: m => ({ p: m.plus.alto_sp, f: m.plus.alto_sf }), range: [49, 82], pan: 0.18, send: 0.34, gain: 0.36, gm: 65, air: true },
    saron:    { label: 'Saron (gamelan)', type: 'mallet', set: m => m.xp.saron, range: [55, 97], pan: 0.14, send: 0.3, gain: 0.5, gm: 13, level: 1.4, ring: 1.4 },
    dantranh: { label: 'Dan tranh (zither)', type: 'pluck', set: m => m.xp.dantranh, range: [38, 90], pan: -0.12, send: 0.3, gain: 0.5, gm: 107, ring: 3 },
    melodica: { label: 'Melodica', type: 'held', set: m => m.xp.melodica, range: [55, 86], pan: 0.1, send: 0.3, gain: 0.32, gm: 22, air: true },
    accordion: { label: 'Accordion', type: 'held', set: m => m.world.accordion, range: [41, 86], pan: 0.1, send: 0.26, gain: 0.32, gm: 21 },
    // the Euterpea Studio harmonium (Yale), every note held 6 s (CC0; tools/prepharmonium.py); its drone stops are Proc.Drones
    harmonium: { label: 'Harmonium', type: 'held', set: m => ({ p: m.harmonium.p }), range: [36, 79], pan: 0, send: 0.3, gain: 0.34, attack: 0.03, release: 0.2, gm: 20, drones: true },
    glass:    { label: 'Wine glasses', type: 'held', set: m => m.xp.glass, range: [62, 92], pan: 0.2, send: 0.5, gain: 0.5, gm: 92 },
    balafon:  { label: 'Balafon', type: 'mallet', set: m => m.xp.balafon, range: [55, 96], pan: 0.18, send: 0.24, gain: 0.5, gm: 13, level: 2.3, ring: 0.9 },
    mbira:    { label: 'Mbira', type: 'mallet', set: m => m.xp.mbira, range: [44, 84], pan: -0.16, send: 0.3, gain: 0.55, gm: 108, level: 1, ring: 1.6 },
    hand:     { label: 'Darbuka, frame drum, bells', type: 'kit', drum: true, set: m => m.world.hand, range: [0, 127], pan: 0.14, send: 0.3, gain: 0.55 },
    // tabla (Sonic Pi's recorded strokes, CC0) on the bol keys 60-65; the other keys are the hand-percussion kit's
    tabla:    { label: 'Tabla', type: 'kit', drum: true, set: m => Object.assign({}, m.world.hand, m.analog.tabla), range: [0, 127], pan: 0.1, send: 0.22, gain: 0.55 },
    objects:  { label: 'Found objects', type: 'kit', drum: true, set: m => m.world.objects, range: [0, 127], pan: -0.1, send: 0.42, gain: 0.5 },
    gong:     { label: 'Tam-tam', type: 'kit', drum: true, set: m => ({ 52: m.drums.gong, 57: m.drums.swell }), range: [0, 127], pan: -0.2, send: 0.5, gain: 0.5 },
    // sung notes cut from public-domain records (published before 1926), the voice isolated from the band with Demucs and each
    // note's pitch measured (pYIN): real singers, with the surface noise and narrow sound of the records they come from
    vgalli:    { label: "Galli-Curci (soprano, 1924)", type: 'held', voice: true, set: m => ({ p: m.vox.galli }), loopWide: true, range: [61, 83], pan: 0.05, send: 0.38, gain: 0.42, attack: 0.03, release: 0.16, gm: 53 },
    // one soprano holding long, steady notes on "ah" (the choir's soprano and, below middle C, its alto: VocalSet singers,
    // Northwestern University, via github.com/thepok/epic-choir, CC BY 4.0): the voice of the kirtan pieces
    vsoft:     { label: "Soft voice (soprano)", type: 'held', voice: true, set: m => ({ p: m.choir.S.ah.concat(m.choir.A.ah.filter(e => e.m < 60)) }), loopWide: true, range: [53, 81], pan: 0, send: 0.5, gain: 0.5, attack: 0.12, release: 0.4, gm: 53 },
    vgluck:    { label: "Alma Gluck (soprano, 1914)", type: 'held', voice: true, set: m => ({ p: m.vox.gluck }), loopWide: true, range: [55, 81], pan: 0.05, send: 0.38, gain: 0.42, attack: 0.03, release: 0.16, gm: 53 },
    vschumann: { label: "Schumann-Heink (contralto, 1911)", type: 'held', voice: true, set: m => ({ p: m.vox.schumann }), loopWide: true, range: [48, 81], pan: 0.05, send: 0.38, gain: 0.42, attack: 0.03, release: 0.16, gm: 53 },
    vcaruso:   { label: "Caruso (tenor)", type: 'held', voice: true, set: m => ({ p: m.vox.caruso }), loopWide: true, range: [55, 78], pan: 0.05, send: 0.38, gain: 0.42, attack: 0.03, release: 0.16, gm: 53 },
    vchaliapin:{ label: "Chaliapin (bass, 1923)", type: 'held', voice: true, set: m => ({ p: m.vox.chaliapin }), loopWide: true, range: [40, 69], pan: 0.05, send: 0.38, gain: 0.42, attack: 0.03, release: 0.16, gm: 53 },
    vbessie:   { label: "Bessie Smith (blues, 1923)", type: 'held', voice: true, set: m => ({ p: m.vox.bessie }), loopWide: true, range: [58, 81], pan: 0.05, send: 0.38, gain: 0.42, attack: 0.03, release: 0.16, gm: 53 },
    vrainey:   { label: "Ma Rainey (blues, 1924)", type: 'held', voice: true, set: m => ({ p: m.vox.rainey }), loopWide: true, range: [48, 79], pan: 0.05, send: 0.38, gain: 0.42, attack: 0.03, release: 0.16, gm: 53 },
    vmamie:    { label: "Mamie Smith (blues, 1920)", type: 'held', voice: true, set: m => ({ p: m.vox.mamie }), loopWide: true, range: [57, 80], pan: 0.05, send: 0.38, gain: 0.42, attack: 0.03, release: 0.16, gm: 53 },
    vdalhart:  { label: "Vernon Dalhart (country, 1924)", type: 'held', voice: true, set: m => ({ p: m.vox.dalhart }), loopWide: true, range: [46, 76], pan: 0.05, send: 0.38, gain: 0.42, attack: 0.03, release: 0.16, gm: 53 },
    vcarson:   { label: "Fiddlin' John Carson (Appalachian, 1925)", type: 'held', voice: true, set: m => ({ p: m.vox.carson }), loopWide: true, range: [39, 75], pan: 0.05, send: 0.38, gain: 0.42, attack: 0.03, release: 0.16, gm: 53 },
    vguilbert: { label: "Yvette Guilbert (chanson, 1918)", type: 'held', voice: true, set: m => ({ p: m.vox.guilbert }), loopWide: true, range: [49, 76], pan: 0.05, send: 0.38, gain: 0.42, attack: 0.03, release: 0.16, gm: 53 },
    vsimon:    { label: "Nahem Simon (Arabic, 1916)", type: 'held', voice: true, set: m => ({ p: m.vox.simon }), loopWide: true, range: [54, 79], pan: 0.05, send: 0.38, gain: 0.42, attack: 0.03, release: 0.16, gm: 53 },
    // the same singers, a few seconds at a time: whole sung lines, words and all, cut at breaths; a key transposes one
    pgalli:     { label: "Galli-Curci, sung phrases", type: 'phrase', set: m => m.voxph.galli, range: [63, 86], pan: 0.05, send: 0.38, gain: 0.46, gm: 53 },
    pgluck:     { label: "Alma Gluck, sung phrases", type: 'phrase', set: m => m.voxph.gluck, range: [66, 83], pan: 0.05, send: 0.38, gain: 0.46, gm: 53 },
    pschumann:  { label: "Schumann-Heink, sung phrases", type: 'phrase', set: m => m.voxph.schumann, range: [65, 83], pan: 0.05, send: 0.38, gain: 0.46, gm: 53 },
    pcaruso:    { label: "Caruso, sung phrases", type: 'phrase', set: m => m.voxph.caruso, range: [52, 80], pan: 0.05, send: 0.38, gain: 0.46, gm: 53 },
    pchaliapin: { label: "Chaliapin, sung phrases", type: 'phrase', set: m => m.voxph.chaliapin, range: [37, 72], pan: 0.05, send: 0.38, gain: 0.46, gm: 53 },
    pbessie:    { label: "Bessie Smith, sung phrases", type: 'phrase', set: m => m.voxph.bessie, range: [58, 74], pan: 0.05, send: 0.38, gain: 0.46, gm: 53 },
    prainey:    { label: "Ma Rainey, sung phrases", type: 'phrase', set: m => m.voxph.rainey, range: [55, 75], pan: 0.05, send: 0.38, gain: 0.46, gm: 53 },
    pmamie:     { label: "Mamie Smith, sung phrases", type: 'phrase', set: m => m.voxph.mamie, range: [60, 78], pan: 0.05, send: 0.38, gain: 0.46, gm: 53 },
    pdalhart:   { label: "Vernon Dalhart, sung phrases", type: 'phrase', set: m => m.voxph.dalhart, range: [47, 69], pan: 0.05, send: 0.38, gain: 0.46, gm: 53 },
    pcarson:    { label: "Fiddlin' John Carson, sung phrases", type: 'phrase', set: m => m.voxph.carson, range: [52, 69], pan: 0.05, send: 0.38, gain: 0.46, gm: 53 },
    pguilbert:  { label: "Yvette Guilbert, sung phrases", type: 'phrase', set: m => m.voxph.guilbert, range: [58, 76], pan: 0.05, send: 0.38, gain: 0.46, gm: 53 },
    psimon:     { label: "Nahem Simon, sung phrases", type: 'phrase', set: m => m.voxph.simon, range: [53, 68], pan: 0.05, send: 0.38, gain: 0.46, gm: 53 },
    // Folkways: lines cut from John and Ruby Lomax's 1939 Library of Congress field recordings (no known U.S. copyright), disc noise reduced
    lvhall:     { label: "Vera Hall, 1939 field recording", type: 'phrase', set: m => m.voxph.lvhall, range: [51, 74], pan: 0.05, send: 0.34, gain: 0.5, gm: 53 },
    ltruvillion: { label: "Henry Truvillion, 1939 field recording", type: 'phrase', set: m => m.voxph.ltruvillion, range: [49, 67], pan: 0.05, send: 0.34, gain: 0.5, gm: 53 },
    lhudson:    { label: "Roosevelt \"Giant\" Hudson, 1939 holler", type: 'phrase', set: m => m.voxph.lhudson, range: [58, 86], pan: 0.05, send: 0.34, gain: 0.5, gm: 53 },
    lgriffin:   { label: "Mrs. G. A. Griffin, 1939 field recording", type: 'phrase', set: m => m.voxph.lgriffin, range: [57, 78], pan: 0.05, send: 0.34, gain: 0.5, gm: 53 },
    lparchman:  { label: "Parchman work gang, 1939", type: 'phrase', set: m => m.voxph.lparchman, range: [53, 81], pan: 0.05, send: 0.34, gain: 0.5, gm: 53 },
    lsuarez:    { label: "Jos\u00e9 Suarez, 1939 corridos", type: 'phrase', set: m => m.voxph.lsuarez, range: [51, 70], pan: 0.05, send: 0.34, gain: 0.5, gm: 53 },
    // guitars from the same discs: single notes cut from the guitar under the singing (tools/guitarnotes.py) and, where the singer
    // stops, whole licks the keys move like a sung line (tools/guitarlicks.py); Library of Congress AFC 1939/001
    gcasey:     { label: "Smith Casey's guitar, 1939", type: 'pluck', set: m => ({ p: m.fgtr.gcasey, f: m.fgtr.gcasey }), range: [36, 76], pan: -0.15, send: 0.26, gain: 1.2, gm: 25, ring: 1.4 },
    ggoodwyn:   { label: "Frank Goodwyn's guitar, 1939", type: 'pluck', set: m => ({ p: m.fgtr.ggoodwyn, f: m.fgtr.ggoodwyn }), range: [36, 76], pan: -0.15, send: 0.26, gain: 1.2, gm: 25, ring: 1.4 },
    gsuarez:    { label: "Jos\u00e9 Suarez's guitar, 1939", type: 'pluck', set: m => ({ p: m.fgtr.gsuarez, f: m.fgtr.gsuarez }), range: [36, 80], pan: -0.15, send: 0.26, gain: 1.2, gm: 25, ring: 1.4 },
    gchains:    { label: "Stavin' Chain's guitar, 1939", type: 'pluck', set: m => ({ p: m.fgtr.gchains, f: m.fgtr.gchains }), range: [40, 84], pan: -0.15, send: 0.26, gain: 1.2, gm: 25, ring: 1.4 },
    ggarnett:   { label: "Roger Garnett's guitar, 1939", type: 'pluck', set: m => ({ p: m.fgtr.ggarnett, f: m.fgtr.ggarnett }), range: [40, 76], pan: -0.15, send: 0.26, gain: 1.2, gm: 25, ring: 1.4 },
    lcasey:     { label: "Smith Casey, guitar licks", type: 'phrase', set: m => m.fgtr.lcasey, range: [32, 56], pan: -0.1, send: 0.28, gain: 0.5, gm: 25 },
    lgarnett:   { label: "Roger Garnett, guitar licks", type: 'phrase', set: m => m.fgtr.lgarnett, range: [40, 60], pan: -0.1, send: 0.28, gain: 0.5, gm: 25 },
  };

  // ── instruments made by the listener (Soundstroll's Instrument maker): up to three of the recorded instruments layered,
  // each moved by octaves, detuned, panned, cut to its strike or its body, faded across the note or played backwards, with
  // one tone filter and one envelope over the whole. Still only recordings. Kept in localStorage 'proc.made' as recipes
  // {id, name, layers: [{src, level, oct, cents, pan, part, rev}], attack, release, bright}; a performance that plays a part
  // on one carries the recipe with it (settings.swap._defs), so a session or favorite replays on any device. ──
  const MADE_KEY = 'proc.made', MADE_SRC = ['piano', 'mallet', 'held', 'bowed', 'choir', 'pluck', 'keys'];
  const madeKey = id => 'my:' + String(id).replace(/[^a-z0-9_-]/gi, '').slice(0, 24);
  function defineMade(R) {
    if (!R || !R.id) return null;
    const layers = (R.layers || []).filter(l => l && INSTRUMENTS[l.src] && MADE_SRC.includes(INSTRUMENTS[l.src].type)).slice(0, 3);
    const key = madeKey(R.id);
    INSTRUMENTS[key] = { label: String(R.name || 'My instrument').slice(0, 40), type: 'made', made: Object.assign({}, R, { layers }), range: [21, 108], pan: 0, send: 0.34, gm: layers[0] ? INSTRUMENTS[layers[0].src].gm : 0 };
    return key;
  }
  function madeList() { try { const l = JSON.parse(localStorage.getItem(MADE_KEY) || '[]'); return Array.isArray(l) ? l.filter(r => r && r.id) : []; } catch (e) { return []; } }
  function madeSave(list) { try { localStorage.setItem(MADE_KEY, JSON.stringify(list)); } catch (e) {} list.forEach(defineMade); }
  madeList().forEach(defineMade);

  // a short recording made to sustain (a sung or bowed note is often only a second or two of steady sound): its steady part is
  // rebuilt into a 2 s sustain from overlapping 60 ms grains (WSOLA). Each grain is taken near a slowly wandering point in the note
  // and nudged, within a pitch period, to where it lines up with the sound before it, so the grains add without dips or clicks;
  // the sustain wraps round on itself, so looping it has no seam. The attack plays as recorded and runs straight into it.
  // Pure (channel arrays in, channel arrays and loop points out) so it can also run in a worker. Returns null if it can't help.
  // time-stretch (WSOLA): `n` samples made from the recording from sample `from` on, reading it `rate` times as fast as it is played.
  // 46 ms grains, each slid up to 11 ms to where it best continues the one before. `cont` is where the last stretch would have
  // read next, so one bar carries on from the last; the next one's place is returned for `next` samples further on.
  function STRETCH(ch, sr, from, n, rate, cont, next) {
    const W = Math.round(sr * 0.046) & ~1, H = W / 2, R = Math.round(sr * 0.011), x = ch[0], N = x.length, out = ch.map(() => new Float32Array(n + W)), win = new Float32Array(W);
    for (let i = 0; i < W; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / W);
    const at = i => i >= 0 && i < N ? x[i] : 0; let want = cont === null || cont === undefined ? null : Math.round(cont), res = null;
    for (let k = 0, p = -H; p < n; k++, p += H) {
      const ideal = Math.round(from + p * rate); let a = ideal;
      if (want !== null) {
        const score = (c, st) => { let s = 0, e = 1e-9; for (let j = 0; j < W; j += st) { const u = at(c + j); s += at(want + j) * u; e += u * u; } return s / Math.sqrt(e); };
        let best = -1e9; for (let c = ideal - R; c <= ideal + R; c += 5) { const s = score(c, 6); if (s > best) { best = s; a = c; } }
        const mid = a; for (let c = mid - 4; c <= mid + 4; c++) { const s = score(c, 3); if (s > best || c === mid - 4) { best = s; a = c; } }
      }
      for (let c = 0; c < ch.length; c++) { const y = ch[c], o = out[c]; for (let j = Math.max(0, -p); j < W; j++) { const i = a + j; if (i >= 0 && i < N) o[p + j] += win[j] * y[i]; } }
      want = a + H; if (next !== undefined && p <= next - H && p + H > next - H) res = a + (next - H - p);   // the next bar's first grain starts H before its first sample
    }
    return { ch: out.map(o => o.subarray(0, n)), cont: res };
  }
  function SUSTAIN(ch, sr) {
    const x = ch[0], D = x.length / sr, H = Math.round(sr * 0.03), N = 2 * H, T = Math.round(sr * 0.012);
    let s0 = Math.round(Math.min(0.1, D * 0.15) * sr); const rms = (p, n) => { let q = 0; for (let j = 0; j < n; j += 2) q += x[p + j] * x[p + j]; return Math.sqrt(2 * q / n); };
    const lv = []; for (let p = s0; p + H < x.length; p += H) lv.push(rms(p, H));
    const ref = lv.slice().sort((u, v) => v - u)[Math.floor(lv.length * 0.3)] || 0;      // the note's main level
    let last = 0; for (let i = 0; i < lv.length; i++) if (lv[i] >= ref * 0.56) last = i;   // steady part: until it falls 5 dB below that
    // ...and from where the note has reached its level: a slow bow or a section's swell plays as recorded, not looped,
    // or the sustain dips each time it comes round to the quiet start
    const b0 = s0; let first = 0; while (first < last && lv[first] < ref * 0.8) first++;
    if ((last - first) * H > 3 * N) s0 = b0 + first * H;
    const s1 = Math.min(b0 + last * H, Math.round((D - 0.09) * sr)) - N;
    if (s1 - s0 < N) return null;
    const ok = lv.map((v, i) => v >= ref * 0.75 && (lv[i + 1] === undefined || lv[i + 1] >= ref * 0.75));
    const steady = q => { const i0 = Math.max(0, Math.min(lv.length - 1, Math.floor((q - b0) / H))); if (ok[i0]) return q;
      for (let d = 1; d < lv.length; d++) for (const i of [i0 - d, i0 + d]) { const p = b0 + i * H; if (i >= 0 && i < lv.length && ok[i] && p >= s0 && p <= s1) return p; }
      return q; };
    const w = new Float32Array(N); for (let j = 0; j < N; j++) w[j] = 0.5 - 0.5 * Math.cos(2 * Math.PI * j / N);   // halves sum to 1
    const corr = (p, q, n) => { let s = 0, a = 0, b = 0; for (let j = 0; j < n; j += 3) { const u = x[p + j], v = x[q + j]; s += u * v; a += u * u; b += v * v; } return s / Math.sqrt(a * b + 1e-12); };
    const K = Math.max(8, Math.round(2.0 * sr / H)), span = s1 - s0, pos = [s0];
    for (let k = 1; k < K; k++) {
      const ph = (k * H * 0.7) / span, tri = ph % 2 < 1 ? ph % 2 : 2 - ph % 2; let nom = s0 + Math.round(tri * span);   // wander through the note and back
      nom = steady(nom);                                    // but never through a dip in the recording (a rubbed glass, a bow change)
      const want = pos[k - 1] + H, end = k === K - 1;
      const score = d => { const p = Math.min(s1, Math.max(s0, nom + d)); return corr(p, want, H) + (end ? corr(p + H, s0, H) : 0); };
      let bd = 0, bs = -9; for (let d = -T; d <= T; d += 4) { const v = score(d); if (v > bs) { bs = v; bd = d; } }
      for (let d = bd - 3; d <= bd + 3; d++) { const v = score(d); if (v > bs) { bs = v; bd = d; } }
      pos.push(Math.min(s1, Math.max(s0, nom + bd)));
    }
    const gain = pos.map(p => Math.min(1.6, Math.max(0.7, ref / (rms(p, N) + 1e-6))));   // each grain brought to the note's main level
    const Lc = K * H, tail = Math.round(sr * 0.09), len = s0 + H + Lc + tail, out = [];
    for (const src of ch) {
      const C = new Float32Array(Lc), y = new Float32Array(len);
      for (let k = 0; k < K; k++) { const gk = gain[k]; for (let j = 0; j < N; j++) C[(k * H + j) % Lc] += gk * w[j] * src[pos[k] + j]; }   // cyclic overlap-add
      y.set(src.subarray(0, s0));
      for (let j = 0; j < H; j++) y[s0 + j] = src[s0 + j];               // first pass: the recording itself carries into grain 0
      for (let j = 0; j < Lc; j++) y[s0 + H + j] = C[(H + j) % Lc];       // one full turn of the sustain
      for (let j = 0; j < tail; j++) y[s0 + H + Lc + j] = C[(H + j) % Lc] * (1 - j / tail);   // a note let go before the loop: it fades
      out.push(y);
    }
    return { ch: out, loop: [(s0 + H) / sr, (s0 + H + Lc) / sr] };
  }

  class Kit {
    constructor(insts, preload) {
      const A = this.ctx = new (window.AudioContext || window.webkitAudioContext)((window.OedioAudio ? OedioAudio.options() : { latencyHint: 'playback' }));
      if (window.OedioAudio) OedioAudio.unlock(A);              // iPhone: play through the silent switch
      if (window.Tune) Tune.attach(A);                          // the Fine tune dial moves every note
      this.insts = insts;
      this.out = A.createGain(); this.out.gain.value = 0.8;
      const drive = A.createGain(); drive.gain.value = 1.3;
      const sat = A.createWaveShaper(); sat.curve = this.tanhCurve(1.4); sat.oversample = '2x';
      const trim = A.createGain(); trim.gain.value = 0.8;
      const air = A.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 15000;
      const hp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 35;
      const comp = A.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 2.5; comp.knee.value = 12; comp.attack.value = 0.015; comp.release.value = 0.3;
      this._drive = drive; this._sat = sat; this._trim = trim; this._air = air; this.out.connect(drive); drive.connect(sat); sat.connect(trim); trim.connect(air); air.connect(hp); hp.connect(comp); if (window.OedioAudio && OedioAudio.output) OedioAudio.output(A, comp); else comp.connect(A.destination);
      this.rec = A.createMediaStreamDestination(); comp.connect(this.rec);
      this.verb = A.createConvolver();                        // a measured room, set by setRoom (the Room dial)
      this.verbIn = A.createGain(); this.verbIn.gain.value = 0.35;
      const pre = A.createDelay(0.1); pre.delayTime.value = 0.02; this.verbIn.connect(pre); pre.connect(this.verb); this.verb.connect(this.out);
      this.bus = {}; this.send = {};
      this.mus = A.createGain(); this.mus.connect(this.out);          // the piece's own instruments, summed
      for (const n of insts) {
        const I = INSTRUMENTS[n], g = A.createGain(); g.gain.value = 0.8;
        const pan = A.createStereoPanner(); pan.pan.value = I.pan; pan.connect(this.mus);
        this.horn(I, this.windFor(I, g), pan);
        const sd = A.createGain(); sd.gain.value = I.send; pan.connect(sd); sd.connect(this.verbIn);
        this.bus[n] = g; this.send[n] = sd;
      }
      this.samples = {}; this.live = 0; this.rr = 0; this.tuning = null; this.loops = {};
      this.loading = { want: (preload || insts).slice(), done: [] }; this.asked = new Set();
      this.load(preload || insts);
    }
    // ── the room and the drive: a measured acoustic space (or a real EMT 140 plate) and analog-style saturation on the master ──
    setRoom(i) {
      const R = ROOMS[i] || ROOMS[0], A = this.ctx; this.roomI = i;
      this.verbIn.gain.setTargetAtTime(R.wet, A.currentTime, 0.08);
      if (!R.ir) return;
      this.irs = this.irs || {};
      const p = this.irs[R.ir] || (this.irs[R.ir] = fetch(BASE + 'ir/' + R.ir + '.wav').then(r => r.arrayBuffer()).then(b => A.decodeAudioData(b)).catch(() => null));
      p.then(buf => { if (buf && this.roomI === i) this.verb.buffer = buf; });
    }
    setDrive(i) {
      const D = DRIVES[i] || DRIVES[0], A = this.ctx, t = A.currentTime;
      this._drive.gain.setTargetAtTime(D.pre, t, 0.05); this._sat.curve = this.driveCurve(D.k, D.asym, D.hard); this._trim.gain.setTargetAtTime(D.trim, t, 0.05); this._air.frequency.setTargetAtTime(D.air, t, 0.05);
    }
    driveCurve(k, asym, hard) {
      const n = 2048, c = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, y = x + asym * x * x;          // asym adds even harmonics, as a tube or tape does
        c[i] = hard ? Math.max(-1, Math.min(1, Math.tanh(k * y) * 1.15)) : Math.tanh(k * y) / Math.tanh(k); }
      return c;
    }
    // saxophones were recorded close and in a dead room, so on their own they sound like a sampler. `body` (Hz, where the horn's
    // tube is fullest) puts back what a player in a studio has: a fuller low middle and a softer edge, as through a ribbon
    // microphone; a little tube warmth (even harmonics); and the walls close by (a measured room, samples/ir/chamber.wav)
    horn(I, from, to) {
      if (!I || !I.body) { from.connect(to); return; }
      const A = this.ctx, f = (type, hz, db, q) => { const b = A.createBiquadFilter(); b.type = type; b.frequency.value = hz; if (db !== undefined) b.gain.value = db; if (q) b.Q.value = q; return b; };
      const low = f('peaking', I.body, 3, 0.8), bell = f('peaking', I.body * 3.2, 1.5, 1), edge = f('highshelf', 4800, -2.5), top = f('lowpass', 13000, undefined, 0.5);
      const pre = A.createGain(), tube = A.createWaveShaper(), post = A.createGain(), dc = f('highpass', 45);
      pre.gain.value = 5; tube.curve = this.driveCurve(1.1, 0.22); tube.oversample = '2x'; post.gain.value = 0.098;
      from.connect(low); low.connect(bell); bell.connect(edge); edge.connect(top); top.connect(pre); pre.connect(tube); tube.connect(post); post.connect(dc); dc.connect(to);
      if (!this.walls) { this.walls = A.createConvolver(); this.wallsOut = A.createGain(); this.wallsOut.gain.value = 0.9; this.walls.connect(this.wallsOut); this.wallsOut.connect(this.mus);
        fetch(BASE + 'ir/chamber.wav').then(r => r.arrayBuffer()).then(b => A.decodeAudioData(b)).then(b => {   // its reflections only: the direct sound cut away, the tail brought down to a studio's
          const sr = b.sampleRate, a = Math.round(0.009 * sr), n = Math.min(b.length - a, Math.round(0.55 * sr)), o = A.createBuffer(b.numberOfChannels, n, sr);
          for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c), y = o.getChannelData(c); for (let i = 0; i < n; i++) y[i] = x[i + a] * Math.min(1, i / (0.002 * sr)) * Math.exp(-i / (0.16 * sr)); }
          this.walls.buffer = o; }).catch(() => {}); }
      const near = A.createGain(); near.gain.value = 2.4; dc.connect(near); near.connect(this.walls);
    }
    // a reed organ's bellows: one gain after the instrument's level, so the keys and the drone stops both breathe with it
    windFor(I, g) { if (!I || !I.drones) return g; const w = this.ctx.createGain(); w.gain.value = 1; g.connect(w); this.wind = w; return w; }
    // a bus for an instrument outside the engine's own list
    addBus(n) {
      if (this.bus[n] || !INSTRUMENTS[n]) return; const A = this.ctx, I = INSTRUMENTS[n], g = A.createGain(); g.gain.value = 0.8;
      const pan = A.createStereoPanner(); pan.pan.value = I.pan; pan.connect(this.mus); this.horn(I, this.windFor(I, g), pan);
      const sd = A.createGain(); sd.gain.value = Math.max(I.send, 0.5); pan.connect(sd); sd.connect(this.verbIn); this.bus[n] = g; this.send[n] = sd;
    }
    // an added instrument has a channel of its own (so its knobs never touch the band's own part on the same instrument):
    // level → tone (low-pass) → drive (soft clipping) → panner, an echo (a feedback delay timed to the beat) beside it, and
    // its own send to the room's reverb. The score routes every guest note here (part 'guest:…').
    guestBus(n) {
      const G = this.gb = this.gb || {}; if (G[n]) return G[n].in;
      const A = this.ctx, I = INSTRUMENTS[n] || {}, g = A.createGain(); g.gain.value = 0.8;
      const tone = A.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 20000; tone.Q.value = 0.5;
      const sat = A.createWaveShaper(); sat.oversample = '2x'; const trim = A.createGain(), pan = A.createStereoPanner(); pan.pan.value = I.pan || 0;
      const d = A.createDelay(3), fb = A.createGain(), lp = A.createBiquadFilter(), wet = A.createGain(); lp.type = 'lowpass'; lp.frequency.value = 3800; fb.gain.value = 0; wet.gain.value = 0;
      const sd = A.createGain(); sd.gain.value = Math.max(I.send || 0, 0.35);
      this.horn(I, g, tone); tone.connect(sat); sat.connect(trim); trim.connect(pan); trim.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(pan);
      pan.connect(this.mus); pan.connect(sd); sd.connect(this.verbIn);
      G[n] = { tn: window.Tune ? Tune.source(A) : null, in: g, tone, sat, trim, d, fb, wet, sd, k: -1 }; return g;
    }
    guestLevel(n, v) { this.guestBus(n); this.gb[n].in.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
    guestFx(n, f) {
      this.guestBus(n); const X = this.gb[n], t = this.ctx.currentTime;
      const tone = f.tone ?? 1, drive = f.drive ?? 0, echo = f.echo ?? 0, rev = f.rev ?? 0.35, beat = Math.max(0.2, Math.min(1.5, f.beat || 0.5));
      if (X.tn) X.tn.offset.setTargetAtTime(f.cents || 0, t, 0.03);
      X.tone.frequency.setTargetAtTime(220 * Math.pow(2, tone * 6.5), t, 0.03);
      const k = Math.round(drive * 40) / 40; if (k !== X.k) { X.k = k; if (k <= 0) X.sat.curve = null; else { const K = 1 + k * 14, c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(K * x) / Math.tanh(K); } X.sat.curve = c; } }
      X.trim.gain.setTargetAtTime(1 / (1 + drive * 1.6), t, 0.03);
      X.d.delayTime.setTargetAtTime(beat * 0.75, t, 0.05); X.fb.gain.setTargetAtTime(echo ? 0.25 + echo * 0.4 : 0, t, 0.03); X.wet.gain.setTargetAtTime(echo * 0.7, t, 0.03);
      X.sd.gain.setTargetAtTime(rev * 1.6, t, 0.05);
    }
    // load these instruments; any other is fetched the first time it is asked to play (light mode keeps memory low)
    async load(which) {
      which.forEach(n => this.asked.add(n));
      const A = this.ctx, man = this.man = this.man || await (this.manP = this.manP || fetch(BASE + 'manifest.json?v=12', { cache: 'no-cache' }).then(r => r.json()));
      const OA = window.OedioAudio, light = !!(OA && OA.light), dec = this._dec = this._dec || {};   // instruments that share recordings share the decoded audio
      const get = f => dec[f] || (dec[f] = (async () => { const b = await A.decodeAudioData(await (await (/^https?:/.test(f) ? fetch(f, { mode: 'cors', cache: 'no-store' }) : fetch(BASE + f))).arrayBuffer()); return OA ? OA.shrink(A, b, f) : b; })().catch(er => { delete dec[f]; throw er; }));
      const list = async l => (await Promise.all((l || []).map(async e => { try { return Object.assign({}, e, { buf: await get(e.f) }); } catch (er) { return null; } }))).filter(Boolean);
      const layers = async o => { const r = {}; await Promise.all(Object.entries(o || {}).map(async ([k, l]) => { r[k] = await list(l); })); return r; };
      const done = n => { this.loading.done.push(n); if (this.onload) this.onload(this.loading); };
      await Promise.all(which.map(async n => { try {
        const I = INSTRUMENTS[n];
        if (I.type === 'made') {                                  // its source instruments, then it is ready
          const src = [...new Set(I.made.layers.map(l => l.src))], need = src.filter(x => !this.asked.has(x));
          if (need.length) { this.loading.want.push(...need); this.load(need); }
          await new Promise(res => { const t0 = Date.now(), f = () => src.every(x => this.samples[x]) || Date.now() - t0 > 30000 ? res() : setTimeout(f, 80); f(); });
          this.samples[n] = { made: true };
        } else if (I.type === 'piano') {
          const NOTE = { C: 0, Ds: 3, Fs: 6, A: 9 }, names = ['A0']; for (let o = 1; o <= 7; o++) for (const x of ['C', 'Ds', 'Fs', 'A']) names.push(x + o); names.push('C8');
          this.samples.piano = { p: await list(names.map(x => { const m = x.match(/^([A-G]s?)(\d)/); return { f: `piano/${x}.mp3`, m: 12 * (+m[2] + 1) + NOTE[m[1]] }; })) };
          if (!light) for (const k of ['f', 's']) list(man.plus['piano_' + k]).then(l => { this.samples.piano[k] = l; });   // the same grand struck hard and soft, once the first set can play
        } else if (I.type === 'kit' || I.type === 'fx' || I.type === 'env') {
          const K = {}; await Promise.all(Object.entries(I.set(man)).map(async ([key, l]) => { K[key] = await list(l); }));   // every pad at once, not one after another
          this.samples[n] = K;
        } else if (I.type === 'phrase' || I.type === 'tape') {
          this.samples[n] = { p: await list(I.set(man)) };
        } else if (I.type === 'choir') {
          const C = {}; for (const [sec, vowels] of Object.entries(man.choir)) { C[sec] = {}; for (const vw of (light ? ['ah'] : ['ah', 'oo'])) C[sec][vw] = await list(vowels[vw]); if (!C[sec].oo) C[sec].oo = C[sec].ah; }
          this.samples[n] = C; this.idleSmooth(C);   // a held choir chord: a seamless sustain, built in the worker
        } else {
          const L = I.type === 'bowed' && light ? { mf: await list(I.set(man).mf), ff: await list(I.set(man).ff) } : await layers(I.set(man));
          if (I.type === 'bowed' && !L.pp) L.pp = L.mf;
          if (I.voice) for (const l of Object.values(L)) for (const e of l || []) this.smoothLoop(e);   // sung notes are short: a crossfaded loop so a held note does not stutter
          else if (I.type === 'bowed' || I.type === 'held' || I.type === 'choir') this.idleSmooth(L, I.loopWide ? 3 : 0);   // bowed, blown and sung notes rebuilt in a worker before a long note needs them (long steady loopWide recordings loop as they are)
          this.samples[n] = L;
          if (I.short) this.samples[n + ':short'] = await layers(I.short(man));
          if (I.vib && !light) this.samples[n + ':vib'] = await layers(I.vib(man));
        }
      } catch (er) { console.error('instrument failed to load:', n, er); if (!this.samples[n]) this.samples[n] = {}; }
        done(n);
      }));
    }
    ready(n) { return !!this.samples[n]; }
    phraseFor(list, m) {                                   // the phrases whose home note is within 2 semitones take turns; else the nearest
      const near = list.filter(e => Math.abs(e.m - m) <= 2), pool = near.length ? near : [this.nearest(list, m)];
      return pool[(this.prr = (this.prr || 0) + 1) % pool.length];
    }
    nearest(list, m) { let b = list[0]; for (const e of list) if (Math.abs(e.m - m) < Math.abs(b.m - m)) b = e; return b; }
    // a saxophone note is never still: it leans in and eases off, brightens as it swells, drifts a few cents, and a longer one
    // gathers vibrato late (the recordings with their own vibrato keep it). A tongued note scoops up into pitch.
    alive(I, src, g, lp, amp, t, att, L, vel, W, hasVib, nodes, shape) {
      const A = this.ctx, r = () => Math.random(), glide = typeof shape === 'string' && shape[0] === 'g', D = src.detune;
      if (L > 0.16) {
        const pk = 0.3 + 0.25 * r(), G = g.gain, f0 = lp.frequency.value;
        G.cancelScheduledValues(t); G.setValueAtTime(0, t); G.linearRampToValueAtTime(amp * 0.86, t + att); G.linearRampToValueAtTime(amp * 1.06, t + Math.max(att + 0.01, L * pk)); G.linearRampToValueAtTime(amp * 0.84, t + L); G.setTargetAtTime(0, t + L, L < 0.3 ? 0.05 : 0.09);
        W.q.amp = amp * 0.84;
        lp.frequency.setValueAtTime(f0 * 0.75, t); lp.frequency.linearRampToValueAtTime(f0 * 1.1, t + L * pk); lp.frequency.linearRampToValueAtTime(f0 * 0.7, t + L);
      }
      if (glide) return;
      const d0 = D.value;
      if (!W.slur && L > 0.22) { D.setValueAtTime(d0 - 18 - 22 * r(), t); D.linearRampToValueAtTime(d0, t + 0.07 + 0.04 * r()); }
      if (L > 0.42) {
        const wob = (r() - 0.5) * 9; D.setValueAtTime(d0, t + 0.16); D.linearRampToValueAtTime(d0 + wob, t + L * 0.6); D.linearRampToValueAtTime(d0 - wob * 0.4, t + L);
        if (!hasVib && shape !== 'straight') { const o = A.createOscillator(), dp = A.createGain(); o.frequency.value = 4.7 + 0.8 * r(); dp.gain.setValueAtTime(0, t + 0.22); dp.gain.linearRampToValueAtTime(8 + 9 * vel, t + Math.max(0.5, L * 0.8)); o.connect(dp); dp.connect(D); o.start(t); o.stop(t + L + 0.7); nodes.push(o, dp); }
      }
    }
    // the recording for this note, but not the one just heard when a neighbour within a minor third can take a turn:
    // the same take again and again is what makes a sampled horn sound like a machine
    take(inst, list, m) {
      const L = this._took = this._took || {}, a = this.nearest(list, m); let e = a;
      if (a === L[inst]) { let b = null; for (const x of list) if (x !== a && Math.abs(x.m - m) <= 3.2 && (!b || Math.abs(x.m - m) < Math.abs(b.m - m))) b = x; if (b) e = b; }
      return (L[inst] = e);
    }
    // how long this recording takes to reach 60% of its level: some notes swell in, which would leave a hole inside a phrase
    speaks(e) {
      if (e.speaks !== undefined) return e.speaks;
      const x = e.buf.getChannelData(0), H = Math.round(e.buf.sampleRate * 0.01), v = []; for (let p = 0; p + H < x.length && v.length < 60; p += H) { let q = 0; for (let j = 0; j < H; j += 2) q += x[p + j] * x[p + j]; v.push(Math.sqrt(q)); }
      const ref = v.slice().sort((a, b) => b - a)[Math.floor(v.length * 0.25)] || 0; return (e.speaks = Math.min(0.3, Math.max(0, v.findIndex(y => y >= ref * 0.6)) * 0.01));
    }
    // one wind player's line. Notes that follow on (in one part of the score) are slurred: the note before holds until this one takes over, and this one
    // starts past its tongued attack. Repeated notes, wide leaps, accents and about one note in five are tongued. After six
    // seconds or so of blowing the player steals a breath from the end of a note. Two notes at once on one instrument are two
    // players, and are left alone.
    phrase(inst, pan, m, dur, vel, t, shape) {
      const P = this._winds = this._winds || {}, k = inst + '|' + (pan ?? '') + '|' + (this._scored || ''), p = P[k], n = this._wn = (this._wn || 0) + 1;
      const h = x => { let a = Math.imul(n + x * 7919, 0x9E3779B1); a ^= a >>> 15; a = Math.imul(a, 0x85EBCA6B); return ((a ^ a >>> 13) >>> 0) / 4294967296; };
      const gap = p ? t - p.end : 9, poly = p && (Math.abs(t - p.t) < 0.02 || gap < -Math.max(0.05, Math.min(0.2, 0.4 * (p.end - p.t))) || (p.poly && t - p.t < 1.5));   // a small overlap is swing, not a second player
      const q = P[k] = { t, end: t + dur, m, vel, poly, since: p && gap < 0.18 && !p.breath ? p.since : t };
      const W = { q, dur, slur: 0, skip: 0, lag: 0, on: p && gap < 0.12, cents: (h(1) - 0.5) * 8, amp: 0.95 + 0.1 * h(2) };
      if (poly) return W;
      if (p && p.g && !p.breath && gap < 0.07 && m !== p.m && Math.abs(m - p.m) <= 9 && vel < p.vel + 0.2 && t - p.t > 0.06 && h(3) > 0.2) {
        const now = this.ctx.currentTime;
        if (p.off > now + 0.01) {                          // the note before has not been let go yet: hold it to here, then hand over
          const g = p.g.gain, at = Math.max(t, now); g.cancelScheduledValues(Math.min(p.off, at) - 0.001); g.setValueAtTime(p.amp, Math.min(p.off, at) - 0.001); g.setValueAtTime(p.amp, at); g.linearRampToValueAtTime(0.0001, at + 0.045);
          try { p.src.stop(at + 0.12); } catch (e) { }
          W.slur = Math.sign(m - p.m); W.skip = 0.12 + 0.1 * h(4);
        }
      }
      if (!W.slur) W.lag = 0.008 * h(5);
      if (q.end - q.since > 5.5 + 2 * h(6) && dur > 0.16) { q.breath = true; W.dur = Math.max(0.1, dur - Math.min(0.32, dur * 0.45)); }
      return W;
    }
    // the piano's three strikes: soft, middle, hard. The change-over moves a little from note to note, as a hand does
    pianoSet(S, vel, m) {
      const v = vel + (((this.rr++ * 7919) % 100) / 100 - 0.5) * 0.08, L = v < 0.34 ? S.s : v > 0.72 ? S.f : null;
      return L && L.length && Math.abs(this.nearest(L, m).m - m) <= 2 ? L : S.p;
    }
    layer(S, vel) { return S.f && S.f.length && (vel > 0.62 || !S.p || !S.p.length) ? S.f : S.p; }
    // rebuilt sustains (SUSTAIN, above the class) replace e.buf and set e.loop, which every player (score, keyboard, instrument maker) reads
    idleSmooth(L, under) {                                // in a background worker, so building them never stalls the music; `under`: only recordings shorter than this (s)
      const q = [], walk = o => { for (const v of Object.values(o || {})) { if (Array.isArray(v)) { for (const e of v) if (e && e.buf && !e.smooth && (!under || e.buf.duration < under)) q.push(e); } else if (v && typeof v === 'object' && !v.buf) walk(v); } };
      walk(L);
      if (!q.length) return;
      if (!Kit._sw) { try { Kit._sw = new Worker(URL.createObjectURL(new Blob(['const SUSTAIN = ' + SUSTAIN.toString() + ';onmessage = m => { const r = SUSTAIN(m.data.ch, m.data.sr); postMessage({ id: m.data.id, r }, r ? r.ch.map(c => c.buffer) : []); };'], { type: 'text/javascript' }))); Kit._swq = new Map(); Kit._swid = 0;
        Kit._sw.onmessage = m => { const j = Kit._swq.get(m.data.id); Kit._swq.delete(m.data.id); if (j && m.data.r) j.kit.takeSustain(j.e, m.data.r); }; } catch (er) { Kit._sw = null; } }
      if (!Kit._sw) return;                                 // no worker: notes are rebuilt when first held long
      for (const e of q) { const id = ++Kit._swid, ch = []; for (let c = 0; c < e.buf.numberOfChannels; c++) ch.push(e.buf.getChannelData(c).slice());
        Kit._swq.set(id, { kit: this, e }); Kit._sw.postMessage({ id, ch, sr: e.buf.sampleRate }, ch.map(c => c.buffer)); }
    }
    smoothLoop(e) {
      if (!e || !e.buf || e.smooth) return; const buf = e.buf, ch = []; for (let c = 0; c < buf.numberOfChannels; c++) ch.push(buf.getChannelData(c));
      const r = SUSTAIN(ch, buf.sampleRate); if (r) this.takeSustain(e, r);
    }
    takeSustain(e, r) {                                   // swap in a rebuilt sustain (from SUSTAIN, here or in the worker)
      if (e.smooth) return; const out = this.ctx.createBuffer(r.ch.length, r.ch[0].length, e.buf.sampleRate);
      r.ch.forEach((y, c) => out.copyToChannel(y, c)); e.buf = out; e.loop = r.loop; e.smooth = true;
    }
    loopOf(e, a0, b0) {                                    // a seamless loop found by correlation in the decoded audio
      if (e.loop) return e.loop;
      const buf = e.buf, x = buf.getChannelData(0), sr = buf.sampleRate, W = Math.floor(sr * 0.012), R = Math.floor(sr * 0.025);
      const a = Math.floor(Math.min(a0, buf.duration * 0.3) * sr); let bc = Math.floor(Math.min(b0, buf.duration - 0.2) * sr);
      { // end the loop before the recording starts to fade (Iowa bow strokes die away after a second or two): a held note then stays level
        const H = Math.floor(sr * 0.05), lvl = i => { let q = 0; for (let j = 0; j < H; j += 4) q += x[i + j] * x[i + j]; return q; }, ref = lvl(a);
        for (let i = a + Math.floor(sr * 0.3); i + H < bc; i += H) if (lvl(i) < ref * 0.36) { bc = i; break; }   // 0.36 in power ≈ 0.6 in level
      }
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
      const A = this.ctx; let list = S[String(Math.round(m))];
      if ((!list || !list.length) && I.nearest) { let b = null; for (const k of Object.keys(S)) if (S[k].length && (b === null || Math.abs(k - m) < Math.abs(b - m))) b = k; list = b !== null && S[b]; }
      if (!list || !list.length) return;
      let pool = list; if (list[0].v !== undefined) { const target = 0.15 + 0.85 * vel; let best = Infinity; for (const e of list) best = Math.min(best, Math.abs(e.v - target)); pool = list.filter(e => Math.abs(e.v - target) <= best + 0.12); }
      const e = pool[(this.rr++) % pool.length], src = A.createBufferSource(), g = A.createGain();
      src.buffer = e.buf; src.playbackRate.value = I.exact ? Math.pow(2, (typeof shape === 'number' ? shape : 0) / 12) : 0.985 + 0.03 * ((this.rr * 7919) % 100) / 100;   // a machine's shape is its tuning, in semitones
      const amp = (I.gain || 0.5) * (0.25 + 0.75 * vel) * (e.v !== undefined ? 0.6 + 0.4 / Math.max(0.35, e.v) * vel : 1);
      g.gain.setValueAtTime(Math.min(1.2, amp), t);
      const hh = ['42', '44', '46'].includes(String(Math.round(m)));
      if (hh) { const prev = this._hh && this._hh[inst]; if (prev && prev.t < t) { try { prev.g.gain.setTargetAtTime(0, t, 0.015); } catch (er) {} } (this._hh = this._hh || {})[inst] = { g, t }; }
      if (shape === 'swell' && !I.exact) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.min(1.2, amp), t + 0.6); }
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
      if (I && !this.bus[inst]) this.addBus(inst);
      if (I && !S && !this.asked.has(inst) && this.bus[inst]) { this.loading.want.push(inst); this.load([inst]); }
      if (!I || !S || this.live > 140) return;
      const A = this.ctx, dest = this._route || this.bus[inst], nodes = [];
      let out = dest;
      if (pan !== undefined && pan !== null) { const p = A.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(dest); out = p; nodes.push(p); }
      if (I.type === 'made') return this.made(I, m, dur, vel, t, out, shape);
      if (['kit', 'fx', 'env', 'tape'].includes(I.type)) {          // drums, places and old discs keep their own pitch when the rest is fine-tuned
        const go = () => I.type === 'kit' ? this.kitHit(I, S, inst, m, vel, t, out, nodes, shape) : I.type === 'fx' ? this.fx(I, S, m, dur, vel, t, out, nodes) : I.type === 'env' ? this.env(I, S, m, dur, vel, t, out, nodes) : this.tapeNote(I, S, dur, vel, t, out, nodes, shape);
        return window.Tune ? Tune.skip(A, go) : go();
      }
      if (I.type === 'phrase') {                                // a sung line: shape picks which, else the one whose home note is nearest
        const list = S.p; if (!list || !list.length) return;
        // shape: a line's index; or { line, at } for a chop (the drum machines' voice lanes): that line from `at` seconds, cut short
        const chop = shape && typeof shape === 'object' ? shape : null;
        const e = chop ? list[(chop.line | 0) % list.length] : Number.isInteger(shape) ? list[shape % list.length] : this.phraseFor(list, m), src = A.createBufferSource(), g = A.createGain();
        src.buffer = e.buf; src.playbackRate.value = Math.pow(2, (m - e.m) / 12);
        const off = chop ? Math.max(0, Math.min(e.buf.duration - 0.05, chop.at || 0)) : 0, full = (e.buf.duration - off) / src.playbackRate.value;
        const L = Math.min(full, Math.max(chop ? 0.04 : 0.3, dur)), amp = (I.gain || 0.45) * (0.4 + 0.6 * vel) * (chop ? 1.25 : 1);
        g.gain.setValueAtTime(chop ? 0 : amp, t); if (chop) g.gain.linearRampToValueAtTime(amp, t + 0.004);   // a chop starts mid-line: a 4 ms fade-in, no click
        if (L < full - 0.05) g.gain.setTargetAtTime(0, t + L, chop ? 0.015 : 0.12);
        src.connect(g); g.connect(out); src.start(t, off); src.stop(t + Math.min(full, L + (chop ? 0.12 : 0.8))); nodes.push(src, g); return this.done(nodes, src);
      }
      if (I.type === 'clap') {
        const list = S.p, e = list[this.rr++ % list.length], src = A.createBufferSource(), g = A.createGain();
        src.buffer = e.buf; src.playbackRate.value = 0.97 + 0.06 * ((this.rr * 7919) % 100) / 100; g.gain.value = 0.6 * (0.35 + 0.65 * vel);
        src.connect(g); g.connect(out); src.start(t); nodes.push(src, g); return this.done(nodes, src);
      }
      if (I.type === 'choir') {
        const sec = m >= 64 ? 'S' : m >= 57 ? 'A' : m >= 48 ? 'T' : 'B', vw = dur > 1.2 ? 'ah' : 'oo';
        const e = this.nearest(S[sec][vw], m), src = A.createBufferSource(); if (!e.smooth && Math.max(0.25, dur) + 1.2 > e.buf.duration / Math.pow(2, (m - e.m) / 12)) this.smoothLoop(e); src.buffer = e.buf; src.playbackRate.value = Math.pow(2, (m - e.m) / 12);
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
      const sh = shortSet && dur < (I.type === 'pluck' ? 0.16 : 0.3) ? this.layer(shortSet, vel) : null;
      let set = I.type === 'piano' ? this.pianoSet(S, vel, m) : (sh && sh.length && Math.abs(this.nearest(sh, m).m - m) <= 5 ? sh   // a short take only near its own pitch
        : vibSet && dur > 0.9 && shape !== 'straight' ? this.layer(vibSet, vel) : this.layer(S, vel));
      if (!set || !set.length) return;
      const W = I.wind && this._scored ? this.phrase(inst, pan, m, dur, vel, t, shape) : null;   // a wind player's line: slurs, breaths, takes that vary
      if (W) { dur = W.dur; if (W.slur) set = vibSet && dur > 0.9 && shape !== 'straight' ? this.layer(vibSet, vel) : this.layer(S, vel); if (!set || !set.length) return; t += W.lag; }
      const e = W ? this.take(inst, set, m) : this.nearest(set, m), src = A.createBufferSource();
      // a held note longer than its recording: rebuild the recording's steady part as a seamless sustain first (smoothLoop),
      // since a plain loop of a short bowed or blown note stutters; long steady recordings (loopWide) loop as they are
      if (!['piano', 'keys', 'pluck', 'mallet'].includes(I.type) && (!I.loopWide || e.buf.duration < 3) && !e.smooth && Math.max(0.1, dur) + 0.8 > e.buf.duration / Math.pow(2, (m - e.m) / 12) - 0.4) this.smoothLoop(e);
      src.buffer = e.buf; src.playbackRate.value = Math.pow(2, (m - e.m) / 12); src.detune.value = this.detune(m) + (W ? W.cents : 0);
      if (W && W.slur && !(typeof shape === 'string' && shape[0] === 'g')) { const d0 = src.detune.value; src.detune.setValueAtTime(d0 - 35 * W.slur, t); src.detune.linearRampToValueAtTime(d0, t + 0.05); }   // the pitch arrives from the note before
      if (typeof shape === 'string' && (shape.startsWith('gl') || shape.startsWith('gs'))) {      // a pitch glide during the note: 'gl+3' (semitones), 'gl+3:-2' (there, then on); 'gs' glides over the whole note (string glissandi)
        const [a1, a2] = shape.slice(2).split(':').map(Number), d0 = src.detune.value, T = shape[1] === 's' ? Math.max(0.3, dur * 0.95) : Math.max(0.06, Math.min(0.6, dur * 0.85));
        src.detune.setValueAtTime(d0, t + 0.01);
        if (a2 === undefined || isNaN(a2)) src.detune.linearRampToValueAtTime(d0 + 100 * a1, t + T);
        else { src.detune.linearRampToValueAtTime(d0 + 100 * a1, t + T * 0.5); src.detune.linearRampToValueAtTime(d0 + 100 * (a1 + a2), t + T); }
      }
      const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = I.wind ? 5000 + 12000 * vel : 2200 + 11000 * vel * vel; lp.Q.value = 0.3;   // winds keep their breath and edge
      const g = A.createGain(), len = e.buf.duration / src.playbackRate.value;
      let stop, startAt = 0;
      if (I.type === 'piano') {
        const amp = 0.5 * (0.12 + 0.88 * Math.pow(vel, 1.4)) * (e.lv || 1), hold = Math.min(len, Math.max(this.pedal ? 4 : 1.2, dur * 2));
        g.gain.setValueAtTime(amp, t); g.gain.setTargetAtTime(0, t + hold, this.pedal ? 0.6 : 0.18); stop = t + Math.min(len, hold + 2);
      } else if (I.type === 'keys') {                          // electric piano: rings while held, then the damper
        const amp = (I.gain || 0.5) * (0.15 + 0.85 * Math.pow(vel, 1.3)), hold = Math.min(len, Math.max(0.12, dur));
        g.gain.setValueAtTime(amp, t); g.gain.setTargetAtTime(0, t + hold, 0.12); stop = t + Math.min(len, hold + 0.8);
        lp.frequency.value = 1800 + 9000 * vel * vel;
      } else if (I.type === 'pluck') {                         // bass and guitar: the string rings until the fingers stop it
        const amp = (I.gain || 0.5) * (0.3 + 0.7 * vel) * (e.lv || 1), hold = Math.min(len, Math.max(0.08, dur * (I.ring || 1)));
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
        const amp = 0.55 * (I.level || 1) * (0.25 + 0.75 * vel) * (e.lv || 1); g.gain.setValueAtTime(amp, t);
        const hold = Math.max(dur * 1.3, 0.25); if (hold < I.ring) g.gain.setTargetAtTime(0, t + hold, I.ring * 0.25);   // the player damps it
        stop = t + Math.min(len, hold + I.ring);
      } else {                                              // held: organ, saxes, clarinet, flute
        const L = Math.max(W ? 0.06 : 0.1, dur), skip = !W ? 0 : W.slur ? Math.min(Math.max(W.skip, this.speaks(e) + 0.04), e.buf.duration * 0.3) : W.on ? Math.max(0, this.speaks(e) - 0.03) : 0;
        if (L + skip / src.playbackRate.value + Math.max(0.4, (I.release || 0) * 4) > len - 0.4) { const [a, b] = I.loopWide ? this.loopOf(e, 0.15, e.buf.duration - 0.1) : this.loopOf(e, 1.0, Math.min(4.2, e.buf.duration - 0.5)); src.loop = true; src.loopStart = a; src.loopEnd = b; }
        const amp = (I.gain || 0.4) * (0.35 + 0.65 * vel) * (W ? W.amp : 1) * (e.lv || 1);
        const att = I.attack ? Math.min(I.attack, L * 0.45) : W && W.slur ? 0.035 : 0.015, rel = I.release || (W && dur < 0.3 ? 0.05 : 0.09);
        startAt = skip;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + att); g.gain.setValueAtTime(amp, t + L); g.gain.setTargetAtTime(0, t + L, rel);
        if (shape === 'swell') swell(g, amp, t, L);
        else if (W && I.body) this.alive(I, src, g, lp, amp, t, att, L, vel, W, set === (vibSet && this.layer(vibSet, vel)), nodes, shape);
        stop = t + L + Math.max(0.7, rel * 5);
        if (W) { W.q.g = shape === 'swell' ? null : g; W.q.src = src; W.q.amp = amp; W.q.off = t + L; }
      }
      if (I.type !== 'pluck' && I.drive && this.driveOn && this.driveOn[inst]) {   // a bowed or blown note through an amp (AlgoVelvet's viola)
        const sh = A.createWaveShaper(); sh.curve = this._drv || (this._drv = this.tanhCurve(3.2)); sh.oversample = '2x';
        const pre = A.createGain(), post = A.createGain(); pre.gain.value = I.drive; post.gain.value = (this.driveTrim && this.driveTrim[inst]) || 0.15;
        src.connect(pre); pre.connect(sh); sh.connect(post); post.connect(lp); nodes.push(sh, pre, post);
        lp.frequency.value = 4200; src._driven = true;
      }
      if (!src._driven) src.connect(lp);
      if (I.cap) lp.frequency.value = Math.min(lp.frequency.value, I.cap);      // an amp's speaker: nothing above the cabinet's top
      if (I.air && !I.wind && dur < 0.3) lp.frequency.value = Math.min(lp.frequency.value, 3800 + 6000 * vel);   // short notes are tongued, not blared
      lp.connect(g); g.connect(out); src.start(t, startAt); src.stop(stop); nodes.push(src, lp, g);
      this.done(nodes, src);
    }
    // a made instrument: each layer is its source instrument playing the note (routed into the layer's own gain), shaped
    // by the layer's part of the note; the whole goes through one tone filter and one attack-and-release envelope
    made(I, m, dur, vel, t, out, shape) {
      const R = I.made, A = this.ctx, L = Math.max(0.08, dur), att = Math.max(0, Math.min(3, +R.attack || 0)), rel = Math.max(0.03, Math.min(6, +R.release || 0.1));
      const br = R.bright === undefined ? 0.8 : Math.max(0, Math.min(1, +R.bright)), hold = L + rel;
      const ng = A.createGain(), lp = A.createBiquadFilter(), hp = A.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 450 * Math.pow(40, br); lp.Q.value = 0.6; hp.type = 'highpass'; hp.frequency.value = 30;
      const pk = 1 / Math.sqrt(Math.max(1, R.layers.length));          // layers add up: keep a made instrument as loud as one of its sources
      ng.gain.setValueAtTime(att > 0.005 ? 0.0001 : pk, t); if (att > 0.005) ng.gain.linearRampToValueAtTime(pk, t + Math.min(att, L));
      ng.gain.setValueAtTime(pk, t + L); ng.gain.linearRampToValueAtTime(0.0001, t + hold);
      lp.connect(hp); hp.connect(ng); ng.connect(out);
      const tmp = [ng, lp, hp];
      for (const y of R.layers) {
        const src = y.src;
        if (!this.samples[src]) { if (!this.asked.has(src)) { this.loading.want.push(src); this.load([src]); } continue; }
        const lv = Math.max(0, Math.min(2, y.level === undefined ? 1 : +y.level)); if (lv < 0.01) continue;
        const lg = A.createGain(), pn = A.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, +y.pan || 0)); lg.connect(pn); pn.connect(lp); tmp.push(lg, pn);
        const p = lg.gain, part = y.part || 'whole';
        if (part === 'strike') { p.setValueAtTime(lv, t); p.setValueAtTime(lv, t + 0.04); p.setTargetAtTime(0, t + 0.04, 0.035); }        // the first moment only: the hammer, pluck or breath
        else if (part === 'body') { p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(lv, t + Math.min(0.18, L * 0.5)); }        // everything after the strike
        else if (part === 'fade') { p.setValueAtTime(lv, t); p.linearRampToValueAtTime(0.0001, t + Math.max(0.1, L)); }
        else if (part === 'grow') { p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(lv, t + Math.max(0.1, L * 0.85)); }
        else p.setValueAtTime(lv, t);
        const mm = m + 12 * (+y.oct || 0) + (+y.cents || 0) / 100;
        if (y.rev) this.revNote(src, mm, hold, vel, t, lg);
        else { this._route = lg; try { this.play(src, mm, hold, vel, t, null, shape); } finally { this._route = null; } }
      }
      setTimeout(() => tmp.forEach(x => { try { x.disconnect(); } catch (e) {} }), Math.max(1000, (t - A.currentTime + hold + 8) * 1000));
    }
    // a recording played backwards: the ring swells up into the strike, which lands at the end of the note
    revNote(inst, m, L, vel, t, out) {
      const I = INSTRUMENTS[inst], S = this.samples[inst], A = this.ctx; if (!I || !S) return;
      const set = I.type === 'piano' ? S.p : I.type === 'bowed' ? (S.mf && S.mf.length ? S.mf : S.ff) : I.type === 'choir' ? (S[m >= 64 ? 'S' : m >= 57 ? 'A' : m >= 48 ? 'T' : 'B'] || {}).ah : this.layer(S, vel);
      if (!set || !set.length) return;
      const e = this.nearest(set, m);
      if (!e.rbuf) { const b = e.buf, r = A.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c), y = r.getChannelData(c), n = x.length; for (let i = 0; i < n; i++) y[i] = x[n - 1 - i]; } e.rbuf = r; }
      const rate = Math.pow(2, (m - e.m) / 12), full = e.rbuf.duration / rate, span = Math.min(full, Math.max(0.25, L)), off = (full - span) * rate;
      const src = A.createBufferSource(), g = A.createGain(); src.buffer = e.rbuf; src.playbackRate.value = rate; src.detune.value = this.detune(m);
      const amp = (I.type === 'mallet' ? 0.55 * (I.level || 1) : I.type === 'piano' ? 0.5 : I.type === 'choir' ? 0.45 : I.gain || 0.45) * (0.3 + 0.7 * vel) * (e.lv || 1);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp, t + Math.min(0.08, span * 0.3)); g.gain.setValueAtTime(amp, t + span - 0.012); g.gain.linearRampToValueAtTime(0.0001, t + span);
      src.connect(g); g.connect(out); src.start(t, off); src.stop(t + span + 0.02); this.done([src, g], src);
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
        if (!e.smooth && L + 0.4 > e.buf.duration / Math.pow(2, (m - e.m) / 12) - 0.3) this.smoothLoop(e);   // a seamless sustain, not a stuttering loop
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
        const hiss = A.createBufferSource(), hb = A.createBiquadFilter(), hg = A.createGain(); hiss.loop = true; hb.type = 'highpass'; hb.frequency.value = 2000; hg.gain.value = 0;
        hiss.connect(hb); hb.connect(hg); hg.connect(this._drive);
        this.analogBuf('hiss').then(h => { if (h) { hiss.buffer = h.buf; hiss.start(); } });   // recorded surface noise
        this.out.disconnect(this._drive); this.out.connect(d); d.connect(lp); lp.connect(this._drive);
        this._tape = { lp, wg, fg, hg };
      }
      const T = this._tape, k = Math.max(0, Math.min(1, x));
      T.wg.gain.setTargetAtTime(0.0012 * k, now, 0.2); T.fg.gain.setTargetAtTime(0.0001 * k, now, 0.2);
      T.lp.frequency.setTargetAtTime(20000 - 13500 * Math.pow(k, 0.7), now, 0.2); T.hg.gain.setTargetAtTime(0.25 * k, now, 0.3);
    }
    // ── the electronic instruments' recordings outside the score (samples/analog): the cassette's surface noise, the
    // vocoder's carrier; fetched once, the first time they are asked for ──
    analogBuf(key) {
      const cache = this._abuf = this._abuf || {};
      if (!cache[key]) cache[key] = (async () => {
        const man = this.man || await (this.manP = this.manP || fetch(BASE + 'manifest.json?v=12', { cache: 'no-cache' }).then(r => r.json())); this.man = man;
        const e = (man.analog[key] || [])[0]; if (!e) return null;
        const b = await this.ctx.decodeAudioData(await (await fetch(BASE + e.f)).arrayBuffer());
        return { buf: b, m: e.m };
      })().catch(() => { delete cache[key]; return null; });
      return cache[key];
    }
    // the harmonium's drone reeds (samples/harmonium/drone_*.mp3, seamless loops), fetched the first time a stop is pulled
    droneBuf(i) {
      const cache = this._dbuf = this._dbuf || {};
      if (!cache[i]) cache[i] = (async () => {
        const man = this.man || await (this.manP = this.manP || fetch(BASE + 'manifest.json?v=12', { cache: 'no-cache' }).then(r => r.json())); this.man = man;
        const e = ((man.harmonium || {}).drones || [])[i]; if (!e) return null;
        return { buf: await this.ctx.decodeAudioData(await (await fetch(BASE + e.f)).arrayBuffer()), m: e.m };
      })().catch(() => { delete cache[i]; return null; });
      return cache[i];
    }
    // a held note from a keyboard (the synth keys, AlgoKraft's studio): the recording looped until it is let go
    synth(I, inst, m, dur, vel, t, out, nodes) {
      const S = this.samples[inst]; if (!S || S.circuit) { if (!this.asked.has(inst)) this.load([inst]); return null; }
      const set = I.type === 'mallet' ? S.p : this.layer(S, vel); if (!set || !set.length) return null;
      const A = this.ctx, e = this.nearest(set, m), src = A.createBufferSource(), g = A.createGain();
      src.buffer = e.buf; src.playbackRate.value = Math.pow(2, (m - e.m) / 12); src.detune.value = this.detune(m);
      if (I.type !== 'mallet') { const [a, b] = I.loopWide ? this.loopOf(e, 0.15, e.buf.duration - 0.1) : this.loopOf(e, 1.0, Math.min(4.2, e.buf.duration - 0.5)); src.loop = true; src.loopStart = a; src.loopEnd = b; }
      const amp = (I.gain || 0.4) * (0.35 + 0.65 * vel) * (e.lv || 1), att = Math.min(I.attack || 0.015, 0.4), rel = I.release || 0.1;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + att);
      if (I.type === 'mallet') g.gain.setTargetAtTime(0, t + 0.05, (I.ring || 0.4) * 0.4);
      src.connect(g); g.connect(out); src.start(t); src.stop(t + Math.min(dur, 30) + rel * 6); nodes.push(src, g); this.done(nodes, src);
      return { g, oscs: [src], rel };
    }
    // let go of a held note early (the synth keyboard): the envelope's release from wherever it is now
    release(h) {
      if (!h) return;
      const A = this.ctx, now = A.currentTime, p = h.g.gain;
      if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(now); else { const v = p.value; p.cancelScheduledValues(now); p.setValueAtTime(v, now); }
      p.setTargetAtTime(0, now, h.rel || 0.1);
      for (const o of h.oscs || []) { try { o.stop(now + (h.rel || 0.1) * 6 + 0.05); } catch (e) {} }
    }
    // the road and the railway, recorded: 1/2 cars passing over a bridge (panned left→right / right→left), 3 a car horn,
    // 4 a locomotive's air horn
    fx(I, S, m, dur, vel, t, out, nodes) {
      const list = S[m === 2 ? '1' : String(m)]; if (!list || !list.length) return;
      const A = this.ctx, e = list[(this.rr++) % list.length], L = Math.min(e.buf.duration, Math.max(1, dur) + (m <= 2 ? 0 : 0.5));
      const amp = (I.gain || 0.35) * (0.4 + 0.6 * vel), src = A.createBufferSource(), g = A.createGain(), p = A.createStereoPanner();
      src.buffer = e.buf; src.connect(g); g.connect(p); p.connect(out); nodes.push(src, g, p);
      const fi = m <= 2 ? Math.min(1.5, L * 0.3) : 0.01, fo = Math.min(m <= 2 ? 1.5 : 0.4, L * 0.3);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp, t + fi); g.gain.setValueAtTime(amp, t + L - fo); g.gain.linearRampToValueAtTime(0.0001, t + L);
      if (m <= 2) { const dir = m === 1 ? 1 : -1; p.pan.setValueAtTime(-0.9 * dir, t); p.pan.linearRampToValueAtTime(0.9 * dir, t + L); } else p.pan.value = m === 3 ? (Math.random() - 0.5) * 1.2 : 0.4;
      src.start(t); src.stop(t + L + 0.05); this.done(nodes, src);
    }
    // landscapes (On Land), recorded in national parks: 1 wind, 2 rain, 3 crickets and a grasshopper, 4 a stream, 5 thunder;
    // each event starts somewhere different in a long take and fades in and out
    env(I, S, m, dur, vel, t, out, nodes) {
      const list = S[String(m)]; if (!list || !list.length) return;
      const A = this.ctx, e = list[(this.rr++) % list.length], len = e.buf.duration, L = Math.max(0.5, dur) + 0.8;
      const amp = (I.gain || 0.3) * (0.3 + 0.7 * vel), src = A.createBufferSource(), g = A.createGain(), p = A.createStereoPanner();
      src.buffer = e.buf; p.pan.value = (Math.random() - 0.5) * 1.4;
      let off = 0; if (L < len - 0.2) off = Math.random() * (len - L); else { src.loop = true; src.loopStart = Math.min(1.6, len * 0.2); src.loopEnd = Math.max(src.loopStart + 0.5, len - 1.6); }
      const fi = Math.min(L * 0.4, m === 5 ? 0.6 : 2), fo = Math.min(1.5, L * 0.4);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp, t + fi); g.gain.setValueAtTime(amp, t + L - fo); g.gain.linearRampToValueAtTime(0.0001, t + L);
      src.connect(g); g.connect(p); p.connect(out); src.start(t, off); src.stop(t + L + 0.05); nodes.push(src, g, p); this.done(nodes, src);
    }
    // a stretch of a long recording (folk.js: one bar per note), made longer or shorter to the
    // time the score gives it without changing its pitch (STRETCH), so a singer stays in tune with whatever is played along; 25 ms overlaps hide the joins
    tapeNote(I, S, dur, vel, t, out, nodes, shape) {
      const e = S.p && S.p[0]; if (!e || !shape || shape.tape === undefined || shape.tape >= e.buf.duration) return;
      const A = this.ctx, rate = Math.max(0.25, Math.min(4, (shape.len || dur) / Math.max(0.05, dur))), X = 0.025;
      if (e.norm === undefined) { const d = e.buf.getChannelData(0); let q = 0, n = 0; for (let i = 0; i < d.length; i += 11) { q += d[i] * d[i]; n++; } e.norm = Math.max(0.35, Math.min(3, 0.05 / (Math.sqrt(q / Math.max(1, n)) || 0.05))); }   // discs differ: level them
      const src = A.createBufferSource(), g = A.createGain(), amp = (I.gain || 0.9) * e.norm * (0.4 + 0.6 * vel), follows = e.end !== undefined && Math.abs(e.end - shape.tape) < 0.002, same = Math.abs(rate - 1) < 0.004;
      const t0 = Math.max(A.currentTime, t - X / 2), L = dur + X;
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(amp, t0 + X); g.gain.setValueAtTime(amp, t0 + L - X); g.gain.linearRampToValueAtTime(0.0001, t0 + L);
      src.connect(g); g.connect(out);
      if (same && !(follows && e.cont)) { src.buffer = e.buf; src.playbackRate.value = rate; src.start(t0, Math.max(0, shape.tape - X / 2 * rate), (L + 0.02) * rate); e.cont = null; }
      else {
        const sr = e.buf.sampleRate, ch = []; for (let c = 0; c < e.buf.numberOfChannels; c++) ch.push(e.buf.getChannelData(c));
        const r = STRETCH(ch, sr, (shape.tape - X / 2 * rate) * sr, Math.ceil((L + 0.02) * sr), rate, follows ? e.cont : null, Math.round(dur * sr)), b = A.createBuffer(ch.length, r.ch[0].length, sr);
        r.ch.forEach((d, c) => b.copyToChannel(d, c)); src.buffer = b; src.start(t0); e.cont = same ? null : r.cont;
      }
      e.end = shape.tape + (shape.len || dur);
       src.stop(t0 + L + 0.05); nodes.push(src, g); this.done(nodes, src);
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
      const drum = n === 'claps' || (INSTRUMENTS[n] || {}).drum, ch = drum ? 9 : i % 9 + (i >= 9 ? 1 : 0), evs = [[0, [0xc0 | ch, GM[n] || (INSTRUMENTS[n] && INSTRUMENTS[n].made && INSTRUMENTS[n].made.layers[0] ? GM[INSTRUMENTS[n].made.layers[0].src] || INSTRUMENTS[n].gm : (INSTRUMENTS[n] || {}).gm) || 0]]];
      for (const [t, inst, m, d, v] of log) if (inst === n) {
        const key = n === 'claps' ? 39 : drum ? Math.round(m) : Math.max(0, Math.min(127, Math.round(m))), a = Math.round(t * 960), b = Math.round((t + Math.max(0.05, d)) * 960), vel = Math.max(1, Math.min(127, Math.round(v * 127)));
        evs.push([a, [0x90 | ch, key, vel]]); evs.push([b, [0x80 | ch, key, 0]]);
      }
      tracks.push(trk(evs));
    });
    const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, tracks.length, 0x01, 0xe0];
    return new Uint8Array([...head, ...tracks.flat()]);
  }

  // ── Asynchrony: a dial on every artist that loosens and layers whatever the score plays, after Aphex Twin and
  // Autechre. It acts on the notes as they are scheduled (the score is untouched), seeded by the performance's seed and
  // step, so a session still replays exactly. Levels add up:
  //   1 Drift    each instrument keeps its own slightly early or late clock that wanders; every note a little off the grid
  //   2 Push     notes pushed onto off-beats (a 32nd, a dotted 16th, an eighth late); ghost hits on the drums' off-beats
  //   3 Stutter  drum hits ratcheted into rolls of 2 to 8; now and then a whole step repeats like a skipping buffer
  //   4 Loops    a loop layer: a few steps just played, replayed as a loop of 3, 5, 7… steps against the bar (phasing)
  //   5 Storm    two loop layers, one of them at half speed, plus octave sparks; rolls and pushes more often
  // the Room dial: measured spaces (OpenAIR library, public domain unless noted) and a real plate reverb; wet = send level
  const ROOMS = [{ name: 'Dry', about: 'no room at all', wet: 0 },
    { name: 'Room', about: 'a wood shop basement, close and warm', ir: 'room', wet: 0.9 },
    { name: 'Chamber', about: 'an empty bedroom, bare walls', ir: 'chamber', wet: 0.8 },
    { name: 'Hall', about: 'the Spokane Woman\'s Club hall, hardwood and a curved ceiling', ir: 'hall', wet: 0.34 },
    { name: 'Plate', about: 'an EMT 140 plate, the studio reverb of the 1960s and 70s', ir: 'plate', wet: 0.3 },
    { name: 'Tunnel', about: 'an 80-metre railway tunnel', ir: 'tunnel', wet: 0.42 }];
  // the Drive dial: saturation on the master, as tape, a valve and a fuzz pedal colour a sound; trim keeps the level steady
  const DRIVES = [{ name: 'Clean', about: 'as recorded', pre: 1.3, k: 1.4, asym: 0, trim: 0.8, air: 15000 },
    { name: 'Tape', about: 'a tape machine pushed a little: rounder, warmer', pre: 1.7, k: 1.8, asym: 0.12, trim: 0.5, air: 12500 },
    { name: 'Valve', about: 'a valve amplifier: thicker, with even harmonics', pre: 2.4, k: 2.4, asym: 0.28, trim: 0.275, air: 10000 },
    { name: 'Overdrive', about: 'an amplifier turned up until it breaks up', pre: 3.6, k: 3.4, asym: 0.18, trim: 0.15, air: 7600 },
    { name: 'Fuzz', about: 'a fuzz pedal: squared off and buzzing', pre: 6, k: 6, asym: 0.1, hard: true, trim: 0.077, air: 5600 }];
  const ASYNC = [['Off', 'as written'], ['Drift', 'every player on its own slightly wandering clock'], ['Push', 'notes pushed off the beat, ghost hits'],
    ['Stutter', 'drum rolls and skipping steps'], ['Loops', 'a loop of what was just played, in an odd length against the bar'], ['Storm', 'two loop layers, one at half speed, rolls everywhere']];
  function makeAsync() {
    const hist = new Map(); let st = 0; const layers = [];
    const rng0 = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const hash = n => { let h = 2166136261; for (const c of n) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) / 4294967296) * 2 - 1; };
    const drum = n => INSTRUMENTS[n] && (INSTRUMENTS[n].drum || INSTRUMENTS[n].type === 'clap');
    const pick = (R, a) => a[Math.floor(R() * a.length)];
    return function run(notes, lvl, seed) {
      const step = st++; hist.set(step, notes); hist.delete(step - 200);
      if (!lvl) { layers.length = 0; return notes; }
      const R = rng0((seed | 0) * 7919 + step * 104729), x = lvl / 5, out = [];
      for (const n0 of notes) {
        const n = n0.slice(), inst = n[0], isD = drum(inst), h = hash(inst);
        // 1: each player's own clock, wandering slowly, and a little looseness per note
        let off = (n[5] || 0) + (isD ? 0.35 : 1) * (h * 0.1 * x + Math.sin(step * 0.071 + h * 6) * 0.07 * x) + (R() - 0.5) * 0.07 * x;
        // 2: pushed off the beat
        if (lvl >= 2 && !isD && R() < 0.1 * x) off += pick(R, [0.5, 0.75, 1, 1.5]);
        n[5] = Math.max(-0.2, off);
        if (lvl >= 2 && isD && R() < 0.07 * x) { const g = n.slice(); g[5] = n[5] + 0.5; g[3] = n[3] * 0.38; out.push(g); }
        // 3: ratchets
        if (lvl >= 3 && isD && R() < 0.22 * Math.pow(x, 1.3)) {
          const k = pick(R, [2, 3, 4, 4, 6, 8]), span = pick(R, [1, 1, 0.5, 2]), up = R() < 0.3;
          for (let i = 0; i < k; i++) { const g = n.slice(); g[5] = n[5] + i * span / k; g[3] = n[3] * (up ? 0.45 + 0.55 * i / (k - 1) : Math.pow(0.82, i)); g[2] = Math.min(n[2] || 1, span / k); out.push(g); }
          continue;
        }
        out.push(n);
      }
      // 3: the whole step skips, like a stuck buffer
      if (lvl >= 3 && R() < 0.035 * x) for (const n of out.slice()) for (const k of [0.25, 0.5]) { const g = n.slice(); g[5] = (n[5] || 0) + k; g[3] = n[3] * (k === 0.25 ? 0.6 : 0.4); g[2] = Math.min(n[2] || 1, 0.25); out.push(g); }
      // 4, 5: loop layers replaying recent steps in odd lengths (and, in a storm, one at half speed)
      if (lvl >= 4) {
        const want = lvl - 3;
        for (let i = layers.length - 1; i >= 0; i--) if (step >= layers[i].end) layers.splice(i, 1);
        if (layers.length < want && R() < 0.12) {
          const W = pick(R, [3, 5, 6, 7, 9, 10, 12]), speed = lvl >= 5 && !layers.some(l => l.speed < 1) && R() < 0.6 ? 0.5 : 1;
          const lanes = [...new Set([].concat(...[...hist.entries()].filter(([k]) => k > step - 16).map(([, ns]) => ns.map(q => q[0]))))];
          if (lanes.length) {
            const lane = R() < 0.55 && lanes.some(drum) ? 'drums' : pick(R, lanes);
            layers.push({ t0: step, src: step - W, W, speed, lane, end: step + pick(R, [24, 32, 48, 64]), vel: lane === 'drums' ? 0.5 : 0.42, pan: (R() < 0.5 ? -1 : 1) * (0.35 + 0.4 * R()), oct: lane !== 'drums' && !drum(lane) && R() < 0.3 ? 12 : 0 });
          }
        }
        for (const L of layers) {
          const i = Math.floor(((step - L.t0) * L.speed)) % L.W, from = hist.get(L.src + i);
          if (!from || ((step - L.t0) * L.speed) % 1) continue;
          for (const q of from) {
            if (L.lane === 'drums' ? !drum(q[0]) : q[0] !== L.lane) continue;
            const g = q.slice(); g[3] = q[3] * L.vel; g[6] = L.pan; if (L.oct && typeof g[1] === 'number') g[1] += L.oct;
            if (L.speed < 1) { g[2] = (q[2] || 1) * 2; g[5] = (q[5] || 0) * 2; }
            out.push(g);
          }
        }
        if (lvl >= 5) for (const n of notes) if (!drum(n[0]) && R() < 0.05) { const g = n.slice(); g[1] += 12; g[3] *= 0.35; g[5] = (n[5] || 0) + 0.25; g[2] = Math.min(n[2] || 1, 0.5); out.push(g); }
      }
      return out;
    };
  }

  // ── the page: transport, controls, chips, mixer, picture, exports, sessions ──
  function start(cfg) {
    const $ = id => document.getElementById(id);
    const G = cfg.Score, INST = cfg.instruments;
    let octDials = {}, leadDial = null, leadKey = '';
    let settings = Object.assign({ seed: cfg.seed, vol: {}, oct: {}, lead: 'auto', guests: { list: [], defs: {} } }, JSON.parse(JSON.stringify(cfg.defaults)));
    for (const n of INST) if (settings.vol[n] === undefined) settings.vol[n] = 0.8;
    let score = new G(settings.seed), kit = null, playing = false, timer = null, nextT = 0, start0 = null, log = [], pending = [], replay = null;
    let asyncRun = makeAsync();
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
      if (key === 'fxroom' || key === 'fxdrive') { settings[key] = value; if (playing || replay) log.push([score.step, key, value]); if (kit) key === 'fxroom' ? kit.setRoom(value) : kit.setDrive(value); (key === 'fxroom' ? roomDial : driveDial) && (key === 'fxroom' ? roomDial : driveDial).set(value); return; }
      if (key === 'tune') { settings.tune = window.Tune ? Tune.clamp(value) : 0; if (playing || replay) log.push([score.step, key, settings.tune]); showTune(); return; }   // cents, the whole band at once
      if (key === 'hush') { settings.hush = !!value; if (playing || replay) log.push([score.step, key, value]); syncControls(); return; }   // the band silent (None): guests, drum machine and turntables carry on
      if (key === 'pace') { settings.pace = +value || 1; if (playing || replay) log.push([score.step, key, value]); return; }
      if (key === 'expand') { settings.expand = value | 0; settings.expandSeed = (settings.expandSeed || 0) + 1; if (playing || replay) log.push([score.step, key, value]); if (exWant === (value | 0)) exWant = null; showExpand(exWant ?? undefined); return; }
      if (key === 'guests') { settings.guests = clone(value) || { list: [], defs: {} }; if (playing || replay) log.push([score.step, key, clone(value)]); guestDefs(); preloadGuests(); buildGuests(); return; }
      if (key === 'swap') { settings.swap = clone(value) || {}; if (playing || replay) log.push([score.step, key, clone(value)]); swapDefs(); preloadSwaps(); buildSwap(); return; }
      if (key === 'async') { settings.async = value; if (playing || replay) log.push([score.step, key, value]); if (asyncDial) { asyncDial.set(value); } return; }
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
    let lastUnit = 0;                                     // steps per beat, as the score last said (for the pace match)
    function stepSec() { return score.stepSec() / (settings.pace || 1); }   // pace: the listener's footfall (pace.js), 1 = the piece's own tempo
    function tick() {
      if (!kit) return;
      const ahead = window.OedioAudio && OedioAudio.ahead ? OedioAudio.ahead(0.35) : (document.hidden ? 1.6 : 0.35);
      while (nextT < kit.ctx.currentTime + ahead) {
        if (replay && replay.has(score.step)) for (const [k, v] of replay.get(score.step)) apply(k, v);
        else while (pending.length) { const [k, v] = pending.shift(); apply(k, v); }
        const d = stepSec(), r = score.advance();
        if (r.tuning !== undefined) kit.tuning = r.tuning;
        if (r.view && r.view.unit) lastUnit = r.view.unit;
        r.notes = arrange(r.notes.filter(n => n[0]), r.view, d);
        if (settings.expand) r.notes = expandNotes(r.notes, r.view, d);
        r.notes = asyncRun(r.notes, settings.async || 0, settings.seed);
        if (settings.hush) r.notes = r.notes.filter(n => typeof n[4] === 'string' && n[4].startsWith('guest:'));   // the band unseen: its score still leads the guests
        kit._scored = true;                                  // the band's own notes: wind lines are phrased (Kit.phrase)
        for (const n of r.notes) {
          const [inst, m, len, vel, part, off, pan, shape] = n;
          const t = nextT + (off || 0) * d; kit._scored = part || 'band';
          if (typeof part === 'string' && part.startsWith('guest:')) { kit._route = kit.guestBus(inst); const one = () => kit.play(inst, m, len * d, vel, t, pan, shape); try { window.Tune ? Tune.with(kit.ctx, kit.gb[inst].tn, one) : one(); } finally { kit._route = null; } }
          else kit.play(inst, m, len * d, vel, t, pan, shape);
          noteLog.push([+(t - start0).toFixed(4), inst, m, +(len * d).toFixed(4), vel]);
        }
        kit._scored = false;
        timeline.push({ t: nextT, d, view: r.view, notes: r.notes });
        if (cfg.onStep) cfg.onStep(r, nextT, d, kit);
        if (timeline.length > 600) timeline.splice(0, 100);
        nextT += d;
      }
    }
    // the instrument panel, as in AlgoGlass: the lead line can go to any chosen instrument, and every instrument can be
    // moved up or down two octaves. Both act on the notes as they are played (folded back into each instrument's real
    // range), so the score is untouched; the changes are logged, so a session still replays exactly.
    const pitched = n => INSTRUMENTS[n] && !INSTRUMENTS[n].drum && !['env', 'fx', 'kit', 'clap', 'tape'].includes(INSTRUMENTS[n].type);
    function arrange(notes, view, d) {
      const G = guestsNow();
      if (G.some(g => g.role === 'pattern' && g.rep)) notes = notes.filter(n => !isDrum(n[0]));   // a drum machine standing in for the band's drums
      const L = settings.lead, lp = cfg.lead && cfg.lead.parts, useLead = L && L !== 'auto' && lp && settings.ens.includes(L) && pitched(L);
      const SW = settings.swap || {}, swOn = Object.keys(SW).some(k => typeof SW[k] === 'string' && INSTRUMENTS[SW[k]]);
      if (!useLead && !swOn && !Object.values(settings.oct).some(Boolean)) return G.length ? notes.concat(guestNotes(notes, G, view, d)) : notes;
      const out = [], seen = new Set();
      for (const n of notes) {
        let inst = n[0];
        if (useLead && lp.includes(n[4]) && pitched(inst)) inst = L;
        const o = pitched(inst) ? (settings.oct[inst] || 0) : 0, sw = typeof SW[inst] === 'string' && INSTRUMENTS[SW[inst]] ? SW[inst] : null;
        if (inst === n[0] && !o && !sw) { out.push(n); continue; }
        const R = INSTRUMENTS[inst].range; let m = n[1] + 12 * o; while (m < R[0]) m += 12; while (m > R[1]) m -= 12;
        if (sw) inst = sw;                                  // the part plays on an instrument the listener made
        if (inst !== n[0]) { const k = inst + ':' + m + ':' + (n[5] || 0); if (seen.has(k)) continue; seen.add(k); }
        const x = n.slice(); x[0] = inst; x[1] = m; out.push(x);
      }
      return G.length ? out.concat(guestNotes(out, G, view, d)) : out;
    }
    // ── Expand (darwin/algo/expand.js): more variety from the piece's own material, three steps; replays exactly ──
    const expandNotes = window.Expand ? Expand.make({ seed: () => [settings.seed || 1, settings.expandSeed || 0], step: () => score.step, level: () => settings.expand,
      pitched: n => pitched(n) && !isDrum(n), range: n => INSTRUMENTS[n] && INSTRUMENTS[n].range, pan: 6, skip: n => (typeof n[4] === 'string' && n[4].startsWith('guest')) || (INSTRUMENTS[n[0]] || {}).type === 'tape' }) : notes => notes;
    // ── guests: any instrument added to the band (Soundstroll's "Add instrument", e.g. Ma Rainey's voice in a Ravi Shankar raga).
    // A guest takes a role and its notes are drawn from what the band plays at that step: the tune (the engine's lead parts,
    // else the top note of each onset), an answer to the tune a beat later, a harmony (an inner note of each chord), the bass
    // (lowest note), or, for drums, the drum hits (or the bass and tune onsets where the band has no drums). Derived from the
    // played notes and logged like any control, so a performance with guests replays exactly. ──
    const GROLES = { pattern: 'Plays a pattern', phrases: 'Sings phrases', tune: 'Doubles the tune', answer: 'Answers the tune', harmony: 'Fills the harmony', bass: 'Plays the bass line', beat: 'Follows the beat' };
    const isDrum = n => INSTRUMENTS[n] && (INSTRUMENTS[n].drum || ['kit', 'clap'].includes(INSTRUMENTS[n].type));
    const guestable = n => INSTRUMENTS[n] && !['env', 'fx', 'synth', 'tape'].includes(INSTRUMENTS[n].type);
    const isPhrase = n => INSTRUMENTS[n] && INSTRUMENTS[n].type === 'phrase';
    const isMachine = n => INSTRUMENTS[n] && INSTRUMENTS[n].machine && window.Rhythm;
    const firstPattern = n => { const p = Object.assign({}, Rhythm.all(n)[0]); return p; };
    function guestRole(n) {
      const I = INSTRUMENTS[n]; if (isMachine(n)) return 'pattern'; if (isDrum(n)) return 'beat'; if (isPhrase(n)) return 'phrases';
      if (I.range && I.range[1] < 64) return 'bass';
      return ['piano', 'keys', 'pluck', 'mallet'].includes(I.type) ? 'harmony' : 'tune';
    }
    const phState = { step: 0, until: {}, n: {} }; let beatSec = 0.5;
    const FX0 = n => ({ rev: Math.min(1, Math.max(0.15, (INSTRUMENTS[n] && INSTRUMENTS[n].send) || 0.35)), echo: 0, tone: 1, drive: 0, oct: 0, cents: 0 });
    const guestsNow = () => ((settings.guests && settings.guests.list) || []).filter(g => g && INSTRUMENTS[g.inst] && GROLES[g.role] && (g.role !== 'pattern' || (g.p && g.p.tracks)));
    function guestDefs() { const D = (settings.guests && settings.guests.defs) || {}; for (const r of Object.values(D)) defineMade(r); }
    function guestNotes(base, G, view, d) {
      const band = base.filter(n => INSTRUMENTS[n[0]] && !String(n[4]).startsWith('guest'));
      const tones = band.filter(n => pitched(n[0])), drums = band.filter(n => isDrum(n[0]));
      const groups = {}; for (const n of tones) { const k = Math.round((n[5] || 0) * 50); (groups[k] = groups[k] || []).push(n); }
      const G2 = Object.values(groups).map(g => g.slice().sort((a, b) => a[1] - b[1]));
      const lp = cfg.lead && cfg.lead.parts, leadN = lp ? tones.filter(n => lp.includes(n[4])) : [];
      const tune = leadN.length ? leadN : G2.filter(g => g.length).map(g => g[g.length - 1]);
      const unit = (view && view.unit) || Math.max(1, Math.round(0.5 / (d || 0.125)));
      const fold = (m, R) => { while (m < R[0]) m += 12; while (m > R[1]) m -= 12; return m; };
      const out = [], seen = new Set();
      const add = (g, src, m, extra = {}) => { const k = g.inst + ':' + m + ':' + ((extra.off ?? src[5]) || 0).toFixed(2); if (seen.has(k)) return; seen.add(k);
        const x = src.slice(0, 8); x[0] = g.inst; x[1] = m + (g.role !== 'beat' ? 12 * ((g.fx && g.fx.oct) || 0) : 0); x[3] = Math.min(1, (src[3] || 0.7) * 0.85); x[4] = 'guest:' + g.role; if (extra.off !== undefined) x[5] = extra.off; if (extra.len !== undefined) x[2] = extra.len; x[6] = extra.pan ?? 0.1; out.push(x); };
      const now = score.step; if (now < phState.step) phState.until = {}; phState.step = now;
      beatSec = ((view && view.unit) || Math.max(1, Math.round(0.5 / (d || 0.125)))) * (d || 0.125);   // a restart begins the phrases again
      for (const g of G) {
        const R = INSTRUMENTS[g.inst].range || [0, 127];
        if (g.role === 'pattern') {                         // a drum machine's pattern, in the piece's own time: its steps placed by beat
          // its Tempo dial: the pattern's beats per beat of the piece (½ for a piece the machine reads twice too fast, as jazz often is)
          const unit = (view && view.unit) || Math.max(1, Math.round(0.5 / (d || 0.125))), tf = g.tempo || 1, b0 = now / unit * tf, w = tf / unit, per = unit / tf;
          let H = Rhythm.hits(g.p, b0, b0 + w, 1);
          if (g.p.ex) H = Rhythm.expand(g.p, H, b0, b0 + w, g.p.ex, 1, kit && kit.samples[g.inst] ? Object.keys(kit.samples[g.inst]).map(Number) : null);   // the row's Expand: ornaments on the beat
          for (const h of H) {
            if (h.vox) {                                   // a voice lane: its singer's line, sliced, in the pattern's place (loaded on first use)
              const S = kit && kit.samples[h.vox.inst], list = S && S.p;
              if (!S) { if (kit && INSTRUMENTS[h.vox.inst] && !kit.asked.has(h.vox.inst)) { kit.loading.want.push(h.vox.inst); kit.load([h.vox.inst]); } continue; }
              if (!list || !list.length) continue; const e = list[h.vox.line % list.length];
              out.push([h.vox.inst, e.m + (h.tune || 0), h.vox.len * per, h.vel, 'guest:pattern', (h.beat - b0) * per, 0, { line: h.vox.line, at: h.vox.at }]); continue;
            }
            out.push([g.inst, h.v, 0.5, h.vel, 'guest:pattern', (h.beat - b0) * per, 0, h.tune]);
          }
          continue;
        }
        if (g.role === 'phrases') {                         // a whole sung line when the last has ended (and a breath after), on a bass onset, in the band's key
          const list = kit && kit.samples[g.inst] && kit.samples[g.inst].p; if (!list || !list.length || now < (phState.until[g.inst] ?? -1)) continue;
          const low = G2.filter(x => x.length).sort((u, v) => (u[0][5] || 0) - (v[0][5] || 0))[0]; if (!low) continue;
          const k = (phState.n[g.inst] = (phState.n[g.inst] ?? -1) + 1) % list.length, e = list[k], pc = ((low[0][1] % 12) + 12) % 12;
          let t = ((pc - e.m) % 12 + 12) % 12; if (t > 6) t -= 12;   // the line's home note onto the band's bass note, moved at most a tritone
          const len = e.buf.duration / Math.pow(2, t / 12) / (d || 0.125), off = low[0][5] || 0;
          phState.until[g.inst] = now + off + len + Math.max(2, Math.round(1.2 / (d || 0.125)));
          const x = low[0].slice(0, 8); x[0] = g.inst; x[1] = e.m + t + 12 * ((g.fx && g.fx.oct) || 0); x[2] = len; x[3] = 0.85; x[4] = 'guest:phrases'; x[6] = 0.1; x[7] = k; out.push(x); continue;
        }
        if (g.role === 'beat') {
          const keys = kit && kit.samples[g.inst] ? Object.keys(kit.samples[g.inst]).map(Number).filter(Number.isFinite).sort((a, b) => a - b) : [];
          if (!keys.length) continue;
          const lo = keys[0], mid = keys[Math.floor(keys.length / 2)], hi = keys[keys.length - 1];
          const src = drums.length ? drums.map(n => [n, n[1] <= 36 || [41, 43, 45].includes(n[1]) ? lo : n[1] <= 40 ? mid : hi])
            : G2.filter(x => x.length).map(x => [x[0], lo]).concat(tune.map(n => [n, hi]));
          for (const [n, k] of src) add(g, n, k, { len: 0.5 });
        } else if (g.role === 'bass') { for (const x of G2) if (x.length) add(g, x[0], fold(x[0][1], R)); }
        else if (g.role === 'harmony') { for (const x of G2) if (x.length >= 2) { const n = x.length >= 3 ? x[Math.floor(x.length / 2)] : x[0]; add(g, n, fold(n[1], R)); } }
        else if (g.role === 'answer') { for (const n of tune) add(g, n, fold(n[1], R), { off: (n[5] || 0) + unit, pan: -0.25 }); }
        else for (const n of tune) add(g, n, fold(n[1], R));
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
        const F1 = typeof cfg.first === 'function' ? cfg.first(settings.piece) : cfg.first, want = instNow().filter(n => settings.ens.includes(n)), first = F1 ? want.filter(n => F1.includes(n)) : [];
        kit = new Kit(INST, first.length ? first : want);                // an engine that names its first instruments loads those, then the rest
        if (first.length) { const rest = want.filter(n => !first.includes(n)); const iv = setInterval(() => { if (first.every(n => kit.ready(n))) { clearInterval(iv); kit.loading.want.push(...rest); kit.load(rest); } }, 150); } kit.onload = showLoading; kit.setRoom(settings.fxroom ?? 3); kit.setDrive(settings.fxdrive || 0); showTune(); showLoading(kit.loading); if (cfg.gain) kit.out.gain.value *= cfg.gain;
        for (const n of INST) kit.bus[n].gain.value = settings.vol[n];
        if (cfg.onControl) for (const k of Object.keys(cfg.defaults)) cfg.onControl(k, settings[k], kit, settings);
        preloadSwaps(); preloadGuests();
      }
      kit.ctx.resume();
      return kit;
    }
    // wait for the chosen instruments' samples before the clock starts: notes asked of an instrument still loading are
    // lost, and without the piano (which loads first) the opening bars would be silent
    let waitTimer = null;
    function play() {
      ensureKit();
      const F1 = typeof cfg.first === 'function' ? cfg.first(settings.piece) : cfg.first;
      const need = instNow().filter(n => settings.ens.includes(n) && (!F1 || F1.includes(n))).concat(swapsNow(), guestsNow().map(g => g.inst));   // the rest load while it plays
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
      score = new G(settings.seed); applyCtl(); asyncRun = makeAsync(); log = []; pending = []; noteLog.length = 0;
      if (playing) { start0 = nextT; snapshot0 = JSON.parse(JSON.stringify(settings)); } else start0 = null;
      if (cfg.onControl && kit) for (const k of Object.keys(cfg.defaults)) cfg.onControl(k, settings[k], kit, settings);
      syncControls();
    }
    function restart(keepReplay) {
      const was = playing; pause();
      score = new G(settings.seed); applyCtl(); asyncRun = makeAsync();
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
    // the Asynchrony dial, on every artist
    let asyncDial = null, roomDial = null, driveDial = null, tuneDial = null;
    function showTune() { const c = settings.tune || 0; if (kit && window.Tune) Tune.set(kit.ctx, c); if (tuneDial) { tuneDial.set(Math.round(c / 5) + 10); const o = $('pr-tune-out'); if (o) o.textContent = Tune.text(c); } }
    { const row = document.createElement('div'); row.className = 'pr-leadrow pr-asyncrow';
      row.innerHTML = '<div class="ag-dial"><div id="pr-async"></div><output id="pr-async-out"></output><div class="cap">Asynchrony and loop layers, after Aphex Twin</div></div><div class="ag-dial"><div id="pr-room"></div><output id="pr-room-out"></output><div class="cap">Room: real acoustic spaces and a plate</div></div><div class="ag-dial"><div id="pr-drive"></div><output id="pr-drive-out"></output><div class="cap">Drive: tape, valve and fuzz</div></div>';
      host.appendChild(row);
      if (window.Tune) {                                     // cents: far finer than the octave controls, for a piece (or an old record beside it) that sits a hair off
        const box = document.createElement('div'); box.className = 'ag-dial'; box.innerHTML = '<div id="pr-tune"></div><output id="pr-tune-out"></output><div class="cap">Fine tune: 100 cents make a half step</div>'; row.prepend(box);
        const setT = c => { settings.tune = c; showTune(); change('tune', c); };
        tuneDial = makeDial(box.querySelector('#pr-tune'), Array.from({ length: 21 }, (_, i) => i === 0 ? '\u221250' : i === 10 ? '0' : i === 20 ? '+50' : ''), 10, i => setT((i - 10) * 5), { label: 'Fine tune' });
        Tune.steps(box, () => settings.tune || 0, setT); box.querySelector('.tune-steps').after(box.querySelector('.cap')); showTune();
      }
      roomDial = makeDial(row.querySelector('#pr-room'), ROOMS.map(a => a.name), settings.fxroom ?? 3, i => change('fxroom', i), { label: 'Room', out: row.querySelector('#pr-room-out'), outText: i => ROOMS[i].name + ': ' + ROOMS[i].about });
      driveDial = makeDial(row.querySelector('#pr-drive'), DRIVES.map(a => a.name), settings.fxdrive || 0, i => change('fxdrive', i), { label: 'Drive', out: row.querySelector('#pr-drive-out'), outText: i => DRIVES[i].name + ': ' + DRIVES[i].about });
      asyncDial = makeDial(row.querySelector('#pr-async'), ASYNC.map(a => a[0]), settings.async || 0, i => change('async', i), { label: 'Asynchrony', out: row.querySelector('#pr-async-out'), outText: i => ASYNC[i][0] + ': ' + ASYNC[i][1] }); }
    // instruments the listener made (Soundstroll's Instrument maker): any part can play on one. The choice is logged like
    // the other controls and carries the recipes, so the performance replays exactly anywhere.
    const swapsNow = () => Object.entries(settings.swap || {}).filter(([k, v]) => k[0] !== '_' && typeof v === 'string' && INSTRUMENTS[v]).map(([, v]) => v);
    function swapDefs() { const D = (settings.swap || {})._defs || {}; for (const r of Object.values(D)) defineMade(r); }
    function preloadSwaps() { if (!kit) return; const add = swapsNow().filter(n => !kit.asked.has(n)); if (add.length) { kit.loading.want.push(...add); kit.load(add); } }
    let swapRow = null;
    function buildSwap() {
      if (!swapRow) return;
      const mine = madeList(), map = settings.swap || {}, defs = map._defs || {};
      const parts = instNow().filter(n => settings.ens.includes(n) && pitched(n) && INSTRUMENTS[n].type !== 'made');
      const has = mine.length || swapsNow().length;
      swapRow.hidden = !has && !window.PROC_MAKER_URL;
      const ps = swapRow.querySelector('#pr-sw-part'), is = swapRow.querySelector('#pr-sw-inst'), cur = ps.value;
      ps.innerHTML = parts.map(n => `<option value="${n}">${INSTRUMENTS[n].label}${map[n] && INSTRUMENTS[map[n]] ? ' (now ' + INSTRUMENTS[map[n]].label + ')' : ''}</option>`).join('');
      if (parts.includes(cur)) ps.value = cur;
      const opts = mine.map(r => [madeKey(r.id), r.name || 'My instrument']);
      for (const [k, r] of Object.entries(defs)) if (!opts.some(o => o[0] === k)) opts.push([k, (r.name || 'My instrument') + ' (from this performance)']);
      is.innerHTML = '<option value="">Its own sound</option>' + opts.map(([k, nm]) => `<option value="${k}">${nm.replace(/</g, '&lt;')}</option>`).join('');
      is.value = map[ps.value] && opts.some(o => o[0] === map[ps.value]) ? map[ps.value] : '';
      is.disabled = !opts.length || !parts.length;
      const now = Object.entries(map).filter(([k, v]) => k[0] !== '_' && INSTRUMENTS[k] && INSTRUMENTS[v]).map(([k, v]) => INSTRUMENTS[k].label + ' → ' + INSTRUMENTS[v].label);
      swapRow.querySelector('#pr-sw-out').textContent = now.length ? 'Playing on your instruments: ' + now.join('; ') : opts.length ? 'Pick a part and one of your instruments.' : 'You have not made an instrument yet.';
    }
    { const row = swapRow = document.createElement('div'); row.className = 'pr-swaprow';
      row.innerHTML = '<span class="pr-sw-cap">Your instruments</span><label>Part <select id="pr-sw-part" aria-label="Part"></select></label><label>plays on <select id="pr-sw-inst" aria-label="Instrument for this part"></select></label><output id="pr-sw-out"></output>' + (window.PROC_MAKER_URL ? `<a class="pr-sw-make" href="${window.PROC_MAKER_URL}">Make an instrument</a>` : '');
      host.appendChild(row);
      row.querySelector('#pr-sw-part').addEventListener('change', buildSwap);
      row.querySelector('#pr-sw-inst').addEventListener('change', e => {
        const part = row.querySelector('#pr-sw-part').value, v = e.target.value, map = Object.assign({}, settings.swap || {}), defs = Object.assign({}, map._defs || {}); delete map._defs;
        if (v) map[part] = v; else delete map[part];
        const used = new Set(Object.values(map)), out = {};
        for (const k of used) { const r = madeList().find(x => madeKey(x.id) === k) || defs[k]; if (r) out[k] = r; }
        map._defs = out; change('swap', map);
        if (!playing) buildSwap();
      });
      window.addEventListener('focus', () => { madeList().forEach(defineMade); buildSwap(); });   // made in another tab
    }
    // ?use=<id>: open a page with one of the listener's instruments already on a part (the maker's "Try it in a song")
    { const q = new URLSearchParams(location.search), u = q.get('use'), r = u && madeList().find(x => x.id === u);
      if (r) { const k = defineMade(r), want = q.get('part'), cand = INST.filter(n => settings.ens.includes(n) && pitched(n));
        const part = cand.includes(want) ? want : (cfg.lead && cfg.lead.parts && settings.lead && cand.includes(settings.lead) ? settings.lead : cand[0]);
        if (part) settings.swap = { [part]: k, _defs: { [k]: r } }; } }
    // ?drum=<pattern>: a pattern sent from the Rhythm page plays with this piece, in place of its drums
    // Coming back from the Rhythm page, the piece is as it was left (its instruments, added singers, knobs: saved when the
    // page was left, below) with only the drum machine changed.
    const SNAP = 'proc.snap:' + location.pathname, fromRhythm = { on: false };
    { const q = new URLSearchParams(location.search), dp = q.get('drum') && window.Rhythm && Rhythm.unpack(q.get('drum'));
      if (dp && INSTRUMENTS[dp.machine]) {
        let snap = null; try { snap = JSON.parse(sessionStorage.getItem(SNAP) || 'null'); } catch (e) { }
        if (snap && snap.settings && Date.now() - snap.at < 6 * 3600e3) { const keep = snap.settings; delete keep.guests; Object.assign(settings, keep); settings.guests = snap.settings_guests || settings.guests; }
        dp.id = 'link'; const others = ((settings.guests && settings.guests.list) || []).filter(g => g.role !== 'pattern');
        settings.guests = { list: others.concat([{ inst: dp.machine, role: 'pattern', vol: 0.9, p: dp, rep: !q.get('keepdrums') }]), defs: (settings.guests && settings.guests.defs) || {} };
        fromRhythm.on = true;
      } }
    // remember this piece as it is left, and that it was the last one open (the Rhythm page offers the way back to it)
    const saveSnap = () => { try { const c = JSON.parse(JSON.stringify(settings)); const g = c.guests; delete c.guests; sessionStorage.setItem(SNAP, JSON.stringify({ at: Date.now(), settings: c, settings_guests: g }));
      sessionStorage.setItem('proc.lastCard', JSON.stringify({ path: location.pathname, name: (document.title || '').split(' · ')[0].trim(), at: Date.now() })); } catch (e) { } };
    window.addEventListener('pagehide', saveSnap); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveSnap(); });
    saveSnap();
    // instrument chips: the score assigns its players to whichever are chosen
    const chips = $('pr-chips');
    // instrument families, for choosing them in groups (the Soundstroll catalog when present, else by kind of instrument)
    const FAMNAME = { keys: 'Keyboards', mallets: 'Mallets', plucked: 'Strings', bowed: 'Strings', winds: 'Woodwinds', reeds: 'Woodwinds', brass: 'Horns', voices: 'Voices', phrases: 'Voices', field: 'Voices', electric: 'Electric', perc: 'Drums', machines: 'Drums', places: 'Places' };
    const famOf = n => { const SS = window.SSInst, c = SS && SS.I.find(x => x.id === n); if (c && FAMNAME[c.fam]) return FAMNAME[c.fam];
      const I = INSTRUMENTS[n] || {}; if (I.drum || ['kit', 'clap'].includes(I.type)) return 'Drums'; if (I.voice || I.type === 'choir' || I.type === 'phrase') return 'Voices';
      if (['piano', 'keys'].includes(I.type)) return 'Keyboards'; if (I.type === 'mallet') return 'Mallets'; if (I.type === 'pluck' || I.type === 'bowed') return 'Strings'; if (I.type === 'env' || I.type === 'fx') return 'Places';
      return /horn|trumpet|trombone|tuba|sax|bugle|cornet/i.test(I.label || n) ? 'Horns' : /flute|clarinet|oboe|bassoon|recorder|pipe|whistle/i.test(I.label || n) ? 'Woodwinds' : 'Other'; };
    const hushMsg = document.createElement('p'); hushMsg.className = 'pr-hush'; hushMsg.id = 'pr-hush'; hushMsg.hidden = true; hushMsg.setAttribute('role', 'status');
    hushMsg.textContent = 'The band is silent. Add an instrument, a drum machine or the turntables below, or switch any of these back on.'; chips.after(hushMsg);
    const tools = document.createElement('div'); tools.className = 'pr-ens-tools'; tools.setAttribute('role', 'group'); tools.setAttribute('aria-label', 'Choose instruments in groups'); chips.before(tools);
    function setEns(on) { if (!on.length) { if (!settings.hush) change('hush', true); } else { if (settings.hush) change('hush', false); change('ens', on); }
      chips.querySelectorAll('input').forEach(i => { i.checked = on.includes(i.dataset.inst); }); buildTools(on); hushMsg.hidden = !!on.length; }   // shown now, heard from the next step
    for (const n of INST) { const L = document.createElement('label'), i = document.createElement('input'); L.className = 'ag-chip'; L.dataset.fam = famOf(n); i.type = 'checkbox'; i.dataset.inst = n; L.appendChild(i); L.append(INSTRUMENTS[n].label); chips.appendChild(L);
      i.addEventListener('change', () => { setEns([...chips.querySelectorAll('input:checked')].map(x => x.dataset.inst)); }); }
    function buildTools(cur) {                              // All, None, and a toggle for each family the piece uses
      const shown = instNow(), on = cur || (settings.hush ? [] : settings.ens), fams = [...new Set(shown.map(famOf))];
      const state = f => { const l = shown.filter(n => famOf(n) === f), k = l.filter(n => on.includes(n)).length; return k === l.length ? 'true' : k ? 'mixed' : 'false'; };
      tools.innerHTML = `<button type="button" class="pr-ens-b" data-e="all">Select all</button><button type="button" class="pr-ens-b" data-e="none">Deselect all</button>` +
        (fams.length > 1 ? `<span class="pr-ens-sep" aria-hidden="true"></span>` + fams.map(f => `<button type="button" class="pr-ens-b pr-ens-fam" data-f="${f}" aria-pressed="${state(f)}" title="Switch all ${f.toLowerCase()} on or off">${f}</button>`).join('') : '');
    }
    tools.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const shown = instNow(), on = [...chips.querySelectorAll('input:checked')].map(i => i.dataset.inst);
      if (b.dataset.e === 'all') setEns(shown.slice());
      else if (b.dataset.e === 'none') setEns([]);
      else if (b.dataset.f) { const l = shown.filter(n => famOf(n) === b.dataset.f), all = l.every(n => on.includes(n));
        setEns(all ? on.filter(n => !l.includes(n)) : [...new Set(on.concat(l))].filter(n => shown.includes(n))); }
    });
    // guests: "Add instrument" under the chips
    function preloadGuests() {
      if (!kit) return; const G = guestsNow();
      for (const g of G) { if (!kit.bus[g.inst]) kit.addBus(g.inst); if (!kit.asked.has(g.inst)) { kit.loading.want.push(g.inst); kit.load([g.inst]); } kit.guestLevel(g.inst, g.vol ?? 0.8); kit.guestFx(g.inst, Object.assign({ beat: beatSec }, FX0(g.inst), g.fx)); }
    }
    // ── the Rhythm row: one drum machine with this band, its pattern, and a round trip to the Rhythm page to edit it ──
    const rbox = document.createElement('div'); rbox.className = 'pr-rh'; chips.after(rbox);
    // Turntables: two decks in a pop-up, mixed into this piece, for scratching recorded voices over it (decks.js)
    if (window.Decks) Decks.button(rbox, { id: 'pr-decks', cls: 'btn tonal pr-decks', audio: () => { ensureKit(); return { ctx: kit.ctx, dest: kit.out }; },
      clock: () => { if (!playing || !kit) return null; const d = stepSec(), u = lastUnit || 4; return { spb: d * u, at: nextT - (score.step % u) * d }; } });   // the auto fader cuts on the piece's beat
    const gbox = document.createElement('div'); gbox.className = 'pr-guests'; rbox.after(gbox);
    const MSHORT = { dm909: '909', dmlinn: 'Linn', dmdmx: 'DMX', dmmpc: 'MPC60' };
    function buildRhythm() {
      if (!window.Rhythm) { rbox.hidden = true; return; }
      const G = guestsNow(), gi = G.findIndex(g => g.role === 'pattern'), g = G[gi], esc = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
      const edit = window.SSInst && g ? `${document.body.dataset.base || ''}/rhythm?p=${Rhythm.pack(Object.assign({}, g.p, { machine: g.inst }))}&back=${encodeURIComponent(location.pathname)}${g.rep ? '' : '&keep=1'}#${g.inst}` : '';
      rbox.innerHTML = `<span class="pr-rh-l" id="pr-rh-l">Drum machine</span>
        <span class="pr-rh-seg" role="radiogroup" aria-labelledby="pr-rh-l">${[['', 'Off']].concat(Object.keys(MSHORT).map(m => [m, MSHORT[m]])).map(([m, l]) =>
          `<button type="button" role="radio" data-m="${m}" aria-checked="${(g ? g.inst : '') === m}" title="${m ? esc(Rhythm.MACHINES[m].name + ', ' + Rhythm.MACHINES[m].year) : 'No drum machine'}">${l}</button>`).join('')}</span>
        ${g ? `<span class="pr-rh-on" data-i="${gi}"><select data-k="pat" aria-label="Pattern">${patternOptions(g)}</select>
          <button type="button" class="btn tonal pr-expand pr-rh-exp" aria-pressed="${!!g.p.ex}" aria-label="${g.p.ex ? `Expand the beat: level ${g.p.ex} of 3. Press for ${g.p.ex < 3 ? 'more' : 'off'}` : 'Expand the beat: off. Press for ghost notes, fills and flams'}" title="Ornaments on the beat: ghost notes, fills and flams; then rolls, pickups and a tom fill every four bars; then a three-against-four layer and stutters. A fourth press turns it off."><span>Expand</span><i aria-hidden="true">${[1, 2, 3].map(k => `<b class="${k <= (g.p.ex || 0) ? 'on' : ''}"></b>`).join('')}</i></button>
          <label class="pr-g-rep"><input type="checkbox" data-k="rep"${g.rep ? ' checked' : ''}> Replace the band's drums</label>
          ${edit ? `<a class="pr-rh-edit" href="${edit}">Edit this pattern</a>` : ''}</span>` : `<span class="pr-rh-hint">Choose a machine to play a pattern with this piece, in its tempo.</span>`}
        ${g && fromRhythm.on ? `<p class="pr-rh-msg" role="status">Your drums from the Rhythm page are on. Press Play to hear them with this piece.</p>` : ''}`;
      if (g) rbox.appendChild(knobRow(g.inst, true));
      if (window.OedioExplain) OedioExplain.add(rbox.querySelector('.pr-rh-l'), 'Plays a drum machine along with the music. Choose a pattern, or edit it on the Rhythm page and come back. "Replace the band\'s drums" silences the band\'s own drummer.', { label: 'Drum machine' });
    }
    rbox.addEventListener('click', e => {
      if (e.target.closest('.pr-rh-edit')) { saveSnap(); return; }
      if (e.target.closest('.pr-rh-exp')) { const G = guestsNow().map(g => Object.assign({}, g)), g = G.find(x => x.role === 'pattern'); if (!g) return;
        const b = e.target.closest('.pr-rh-exp'), L = (b.querySelectorAll('i b.on').length + 1) % 4; g.p = Object.assign({}, g.p, { ex: L }); setGuests(G); b.setAttribute('aria-pressed', String(L > 0)); b.querySelectorAll('i b').forEach((d, k) => d.classList.toggle('on', k < L));   // shown now, heard from the next beat
        b.setAttribute('aria-label', L ? `Expand the beat: level ${L} of 3. Press for ${L < 3 ? 'more' : 'off'}` : 'Expand the beat: off. Press for ghost notes, fills and flams'); return; }
      const b = e.target.closest('[data-m]'); if (!b) return; fromRhythm.on = false; const m = b.dataset.m, rest = guestsNow().filter(g => g.role !== 'pattern');
      if (!m) { setGuests(rest); return; }
      const old = guestsNow().find(g => g.role === 'pattern'), p = old && old.inst === m ? old.p : firstPattern(m);
      setGuests(rest.concat([{ inst: m, role: 'pattern', vol: old ? old.vol : 0.9, p, rep: old ? old.rep : true }]));
    });
    rbox.addEventListener('change', e => {
      const G = guestsNow().map(g => Object.assign({}, g)), g = G.find(x => x.role === 'pattern'); if (!g) return;
      if (e.target.dataset.k === 'pat') { const p = Rhythm.all(g.inst).find(x => x.id === e.target.value); if (p) { g.p = Object.assign(JSON.parse(JSON.stringify(p)), { ex: g.p.ex || 0 }); setGuests(G); } }
      if (e.target.dataset.k === 'rep') { g.rep = e.target.checked; setGuests(G); }
    });
    rbox.addEventListener('input', e => {
      if (e.target.dataset.k !== 'vol') return; const G = guestsNow().map(g => Object.assign({}, g)), g = G.find(x => x.role === 'pattern'); g.vol = +e.target.value;
      settings.guests = Object.assign({}, settings.guests, { list: G }); if (kit) kit.guestLevel(g.inst, g.vol);
    });
    function guestOptions(have0) {
      const SS = window.SSInst, have = have0 || new Set(guestsNow().map(g => g.inst)), opt = (n, l) => have.has(n) ? '' : `<option value="${n}">${String(l).replace(/</g, '&lt;')}</option>`;
      let html = '<option value="">Choose an instrument…</option>';
      if (SS) for (const [f, label] of SS.FAM) { const l = SS.I.filter(x => x.fam === f && guestable(x.id)); if (l.length) html += `<optgroup label="${label}">${l.map(x => opt(x.id, INSTRUMENTS[x.id].label)).join('')}</optgroup>`; }
      else { const T = { piano: 'Keyboards', keys: 'Keyboards', mallet: 'Mallets', pluck: 'Plucked strings', bowed: 'Bowed strings', held: 'Winds, brass and voices', choir: 'Voices', phrase: 'Sung phrases', kit: 'Drums' }, by = {};
        for (const n of Object.keys(INSTRUMENTS)) if (guestable(n) && !n.startsWith('my:')) (by[T[INSTRUMENTS[n].type] || 'Other'] = by[T[INSTRUMENTS[n].type] || 'Other'] || []).push(n);
        for (const [k, l] of Object.entries(by)) html += `<optgroup label="${k}">${l.map(n => opt(n, INSTRUMENTS[n].label)).join('')}</optgroup>`; }
      const mine = madeList(); if (mine.length) html += `<optgroup label="Your instruments">${mine.map(r => opt(madeKey(r.id), r.name || 'My instrument')).join('')}</optgroup>`;
      return html;
    }
    // the same families as data, for InstPick (the Band panel and the keyboard's screen); drum machines only if asked
    function instGroups(have, o) {
      o = o || {}; const SS = window.SSInst, skip = n => (have && have.has(n)) || (!o.machines && isMachine(n)), out = [];
      const item = n => ({ id: n, label: INSTRUMENTS[n].label });
      if (SS) for (const [f, label] of SS.FAM) { const l = SS.I.filter(x => x.fam === f && guestable(x.id) && !skip(x.id)).map(x => item(x.id)); if (l.length) out.push({ label, items: l }); }
      else { const T = { piano: 'Keyboards', keys: 'Keyboards', mallet: 'Mallets', pluck: 'Plucked strings', bowed: 'Bowed strings', held: 'Winds, brass and voices', choir: 'Voices', phrase: 'Sung phrases', kit: 'Drums' }, by = {};
        for (const n of Object.keys(INSTRUMENTS)) if (guestable(n) && !n.startsWith('my:') && !skip(n)) { const k = isMachine(n) ? 'Drum machines' : INSTRUMENTS[n].voice ? 'Voices' : T[INSTRUMENTS[n].type] || 'Other'; (by[k] = by[k] || []).push(item(n)); }
        for (const [label, items] of Object.entries(by)) out.push({ label, items }); }
      const mine = madeList().filter(r => !skip(madeKey(r.id))); if (mine.length) out.push({ label: 'Your instruments', items: mine.map(r => ({ id: madeKey(r.id), label: r.name || 'My instrument' })) });
      return out;
    }
    function pickerHTML(have) {                           // every instrument, grouped as on the Instruments page (the keyboard's picker uses it too)
      return guestOptions(have);
    }
    function addGuest(n) {
      if (!n) return; if (n.startsWith('my:')) { const r = madeList().find(x => madeKey(x.id) === n); if (r) defineMade(r); }
      if (!INSTRUMENTS[n]) return; const add = { inst: n, role: guestRole(n), vol: 0.8 }; if (add.role === 'pattern') { add.p = firstPattern(n); add.vol = 0.9; add.rep = true; }
      setGuests(guestsNow().filter(g => !(add.role === 'pattern' && g.role === 'pattern')).concat([add]));
    }
    function setGuests(list) {
      const defs = {}; for (const g of list) if (g.inst.startsWith('my:')) { const r = madeList().find(x => madeKey(x.id) === g.inst) || ((settings.guests || {}).defs || {})[g.inst]; if (r) defs[g.inst] = r; }
      change('guests', { list, defs }); if (!playing) buildGuests();
    }
    // ── knobs: drag up or down (or sideways), scroll, or use the arrow keys; double-click puts one back where it started ──
    function knob(o) {                                     // o: { label, min, max, step, value, def, fmt, onInput, onChange }
      const el = document.createElement('div'); el.className = 'pr-knob'; el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-label', o.label);
      el.setAttribute('aria-valuemin', o.min); el.setAttribute('aria-valuemax', o.max);
      el.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="k-bg" cx="24" cy="24" r="17"/><path class="k-tr" d=""/><path class="k-on" d=""/><line class="k-pt" x1="24" y1="24" x2="24" y2="11"/></svg><b>${o.label}</b><output></output>`;
      let v = o.value; const A0 = -135, A1 = 135, pt = a => [24 + 19 * Math.sin(a * Math.PI / 180), 24 - 19 * Math.cos(a * Math.PI / 180)];
      const arc = (a, b) => { const [x0, y0] = pt(a), [x1, y1] = pt(b); return `M${x0.toFixed(2)} ${y0.toFixed(2)}A19 19 0 ${b - a > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; };
      el.querySelector('.k-tr').setAttribute('d', arc(A0, A1));
      const draw = () => { const f = (v - o.min) / (o.max - o.min), a = A0 + f * (A1 - A0), z = o.min < 0 ? A0 + (0 - o.min) / (o.max - o.min) * (A1 - A0) : A0;
        el.querySelector('.k-on').setAttribute('d', Math.abs(a - z) < 0.5 ? '' : arc(Math.min(a, z), Math.max(a, z)));
        el.querySelector('.k-pt').setAttribute('transform', `rotate(${a} 24 24)`); const t = o.fmt(v); el.querySelector('output').textContent = t; el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', t); };
      const set = (x, done) => { x = Math.max(o.min, Math.min(o.max, Math.round(x / o.step) * o.step)); if (x !== v) { v = x; draw(); o.onInput && o.onInput(v); } if (done) o.onChange && o.onChange(v); };
      let drag = null;
      el.addEventListener('pointerdown', e => { e.preventDefault(); el.focus(); el.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, v }; el.classList.add('on'); });
      el.addEventListener('pointermove', e => { if (!drag) return; const d = (drag.y - e.clientY) + (e.clientX - drag.x); set(drag.v + d / 160 * (o.max - o.min)); });
      const up = () => { if (!drag) return; drag = null; el.classList.remove('on'); set(v, true); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('wheel', e => { e.preventDefault(); set(v - Math.sign(e.deltaY) * o.step); clearTimeout(el._t); el._t = setTimeout(() => set(v, true), 250); }, { passive: false });
      el.addEventListener('keydown', e => { const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key];
        if (k) { e.preventDefault(); set(v + k * o.step, true); } else if (e.key === 'Home') { e.preventDefault(); set(o.min, true); } else if (e.key === 'End') { e.preventDefault(); set(o.max, true); } });
      el.addEventListener('dblclick', () => set(o.def, true));
      draw(); return el;
    }
    const pct = v => Math.round(v * 100) + '%';
    const KNOBS = [
      { k: 'rev', label: 'Reverb', min: 0, max: 1, step: 0.01, fmt: v => v < 0.01 ? 'dry' : pct(v) },
      { k: 'echo', label: 'Echo', min: 0, max: 1, step: 0.01, fmt: v => v < 0.01 ? 'off' : pct(v) },
      { k: 'tone', label: 'Tone', min: 0, max: 1, step: 0.01, fmt: v => v > 0.99 ? 'open' : (f => f >= 1000 ? (f / 1000).toFixed(1) + ' kHz' : Math.round(f) + ' Hz')(220 * Math.pow(2, v * 6.5)) },
      { k: 'drive', label: 'Drive', min: 0, max: 1, step: 0.01, fmt: v => v < 0.01 ? 'clean' : pct(v) },
      { k: 'cents', label: 'Fine tune', min: -50, max: 50, step: 1, fmt: v => v === 0 ? 'in tune' : (v > 0 ? '+' : '\u2212') + Math.abs(v) + ' cents' },
      { k: 'oct', label: 'Octave', min: -2, max: 2, step: 1, fmt: v => v === 0 ? 'as is' : (v > 0 ? '+' : '\u2212') + Math.abs(v) + ' oct' },
    ];
    function knobRow(inst, machine) {                       // the added instrument's own sound; octave reshapes its part (and is logged)
      const row = document.createElement('div'); row.className = 'pr-g-knobs'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Sound of ' + INSTRUMENTS[inst].label);
      const g0 = guestsNow().find(g => g.inst === inst), fx = Object.assign({}, FX0(inst), g0 && g0.fx);
      row.appendChild(knob({ label: 'Level', min: 0, max: 1.5, step: 0.01, value: g0 ? g0.vol ?? 0.8 : 0.8, def: machine ? 0.9 : 0.8, fmt: v => v < 0.01 ? 'off' : Math.round(v / 0.8 * 100) + '%',
        onInput: v => { const G = guestsNow().map(g => Object.assign({}, g)), g = G.find(x => x.inst === inst); if (!g) return; g.vol = v; settings.guests = Object.assign({}, settings.guests, { list: G });
          if (kit) kit.guestLevel(inst, v); } }));
      if (machine) {                                         // Tempo: slow the machine against the piece (or speed it), heard from the next step
        const DET = [0.5, 2 / 3, 0.75, 1, 4 / 3, 1.5], FR = { 0.5: '½', 0.667: '⅔', 0.75: '¾', 1: 'in time', 1.333: '4⁄3', 1.5: '1½' };
        const snap = v => { const d0 = DET.find(x => Math.abs(x - v) < 0.025); return d0 === undefined ? v : d0; };
        const bpmOf = v => beatSec ? Math.round(60 / beatSec * v) : 0;
        row.appendChild(knob({ label: 'Tempo', min: 0.5, max: 1.5, step: 0.01, value: (g0 && g0.tempo) || 1, def: 1,
          fmt: v => { v = snap(v); const f = FR[Math.round(v * 1000) / 1000], b = bpmOf(v); return (f || Math.round(v * 100) + '%') + (b ? ' · ' + b + ' bpm' : ''); },
          onInput: v => { v = snap(v); const G = guestsNow().map(g => Object.assign({}, g)), g = G.find(x => x.inst === inst); if (!g) return; g.tempo = v === 1 ? undefined : v;
            settings.guests = Object.assign({}, settings.guests, { list: G }); } }));
      }
      for (const K of KNOBS) {
        if ((K.k === 'oct' || K.k === 'cents') && (machine || isDrum(inst))) continue;
        row.appendChild(knob(Object.assign({}, K, { value: fx[K.k], def: FX0(inst)[K.k],
          onInput: v => { if (K.k === 'oct') return; const G = guestsNow().map(g => Object.assign({}, g)), g = G.find(x => x.inst === inst); if (!g) return;
            g.fx = Object.assign({}, FX0(inst), g.fx, { [K.k]: v }); settings.guests = Object.assign({}, settings.guests, { list: G });   // a mixer move: heard at once, not logged
            if (kit) kit.guestFx(inst, Object.assign({ beat: beatSec }, g.fx)); },
          onChange: v => { if (K.k !== 'oct') return; const G = guestsNow().map(g => Object.assign({}, g)), g = G.find(x => x.inst === inst); if (!g || (g.fx && g.fx.oct) === v) return;
            g.fx = Object.assign({}, FX0(inst), g.fx, { oct: v }); setGuests(G); } })));
      }
      return row;
    }
    function patternOptions(g) {                            // the machine's presets, the listener's saved patterns, and one that came in a link
      const esc = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), list = Rhythm.all(g.inst), cur = g.p && g.p.id;
      const own = cur && !list.some(p => p.id === cur) ? `<option value="${esc(cur)}" selected>${esc(g.p.name)} (your edit)</option>` : '';
      return own + `<optgroup label="Patterns">${list.filter(p => !p.mine && !String(p.id).startsWith('my:')).map(p => `<option value="${esc(p.id)}"${p.id === cur ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</optgroup>` +
        (list.some(p => String(p.id).startsWith('my:')) ? `<optgroup label="Your patterns">${list.filter(p => String(p.id).startsWith('my:')).map(p => `<option value="${esc(p.id)}"${p.id === cur ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</optgroup>` : '');
    }
    function buildGuests() {
      const G = guestsNow(); buildRhythm();
      const others = G.filter(g => g.role !== 'pattern');
      gbox.innerHTML = (others.length ? `<div class="pr-g-list">${G.map((g, i) => g.role === 'pattern' ? '' : `<div class="pr-g" data-i="${i}"><b>${INSTRUMENTS[g.inst].label.replace(/</g, '&lt;')}</b>
          ${isMachine(g.inst) ? `<select data-k="pat" aria-label="Pattern for ${INSTRUMENTS[g.inst].label.replace(/"/g, '')}">${patternOptions(g)}</select>
            <label class="pr-g-rep"><input type="checkbox" data-k="rep"${g.rep ? ' checked' : ''}> Replace the band's drums</label>` :
          `<select data-k="role" aria-label="What ${INSTRUMENTS[g.inst].label.replace(/"/g, '')} plays">${Object.entries(GROLES).filter(([r]) => r !== 'pattern' && (isPhrase(g.inst) ? r === 'phrases' : isDrum(g.inst) ? r === 'beat' : r !== 'beat' && r !== 'phrases')).map(([r, l]) => `<option value="${r}"${r === g.role ? ' selected' : ''}>${l}</option>`).join('')}</select>`}
          <button type="button" class="pr-g-x" aria-label="Remove ${INSTRUMENTS[g.inst].label.replace(/"/g, '')}">Remove</button></div>`).join('')}</div>` : '') +
        (others.length < 4 ? `<div class="pr-g-add"><button type="button" class="pr-g-addbtn" aria-haspopup="dialog" aria-expanded="false">+ Add instrument</button></div>` : '<p class="pr-g-max">Four added instruments at most.</p>');
      for (const row of gbox.querySelectorAll('.pr-g[data-i]')) { const g = G[+row.dataset.i]; if (g) row.appendChild(knobRow(g.inst)); }
      if (window.OedioKeys && OedioKeys.refresh) OedioKeys.refresh();
    }
    gbox.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('pr-g-addbtn')) {
        if (!window.InstPick) return;
        InstPick.open(b, { title: 'Add an instrument to the band', groups: instGroups(new Set(guestsNow().map(g => g.inst))), onPick: addGuest });
        return; }
      const row = b.closest('.pr-g'); if (!row) return; const G = guestsNow(), g = G[+row.dataset.i];
      if (b.classList.contains('pr-g-x')) setGuests(G.filter((_, i) => i !== +row.dataset.i));
    });
    gbox.addEventListener('change', e => {
      const row = e.target.closest('.pr-g'); if (!row) return; const G = guestsNow().map(g => Object.assign({}, g)), g = G[+row.dataset.i];
      if (e.target.dataset.k === 'role') { g.role = e.target.value; setGuests(G); }
      if (e.target.dataset.k === 'pat') { const p = Rhythm.all(g.inst).find(x => x.id === e.target.value); if (p) { g.p = JSON.parse(JSON.stringify(p)); setGuests(G); } }
      if (e.target.dataset.k === 'rep') { g.rep = e.target.checked; setGuests(G); }
    });
    gbox.addEventListener('input', e => {
      if (e.target.dataset.k !== 'vol') return; const row = e.target.closest('.pr-g'), G = guestsNow().map(g => Object.assign({}, g)), g = G[+row.dataset.i]; g.vol = +e.target.value;
      settings.guests = Object.assign({}, settings.guests, { list: G });                 // level is a mixer move: at once, not logged
      if (kit) kit.guestLevel(g.inst, g.vol);
    });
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
      document.querySelectorAll('#pr-chips input').forEach(i => { i.checked = !settings.hush && settings.ens.includes(i.dataset.inst); i.closest('label').hidden = !shown.has(i.dataset.inst); });
      if (typeof buildTools === 'function') buildTools();
      if ($('pr-hush')) $('pr-hush').hidden = !settings.hush;
      for (const n of INST) { const r = $('pr-vol-' + n); if (r) { const on = shown.has(n); r.hidden = !on; r.previousElementSibling.hidden = !on; r.nextElementSibling.hidden = !on; } }
      for (const n of INST) { $('pr-vol-' + n).value = settings.vol[n]; if (octDials[n]) octDials[n].set((settings.oct[n] || 0) + 2); }
      swapDefs(); buildSwap(); guestDefs(); buildGuests(); buildLead(); if (asyncDial) asyncDial.set(settings.async || 0); if (roomDial) roomDial.set(settings.fxroom ?? 3); if (driveDial) driveDial.set(settings.fxdrive || 0); if (kit) { kit.setRoom(settings.fxroom ?? 3); kit.setDrive(settings.fxdrive || 0); } showTune();
      if (cfg.describe) $('pr-note').textContent = cfg.describe(settings);
    }
    syncControls();

    $('pr-play').addEventListener('click', () => playing || waitTimer ? pause() : play());
    // Expand, beside Play: each press a step more variety (three steps, then off); heard from the next beat
    const exBtn = document.createElement('button'); exBtn.type = 'button'; exBtn.className = 'btn tonal pr-expand'; exBtn.id = 'pr-expand';
    exBtn.title = 'More variety from the piece\'s own ideas: ornaments and echoes, then octave leaps and harmony, then a phasing copy and a pedal. Press again for more; a fourth press turns it off.';
    $('pr-play').after(exBtn);
    function showExpand(want) { const L = want ?? (settings.expand | 0); exBtn.innerHTML = `<span>Expand</span><i aria-hidden="true">${[1, 2, 3].map(k => `<b class="${k <= L ? 'on' : ''}"></b>`).join('')}</i>`;
      exBtn.setAttribute('aria-pressed', String(L > 0)); exBtn.setAttribute('aria-label', L ? `Expand: level ${L} of 3. Press for ${L < 3 ? 'more' : 'off'}` : 'Expand: off. Press for more variety'); }
    let exWant = null;
    exBtn.addEventListener('click', () => { const L = ((exWant ?? (settings.expand | 0)) + 1) % 4; exWant = L; showExpand(L); change('expand', L); });
    showExpand();
    // Match my pace (pace.js), beside Expand: the piece's natural beat is its engine's step times its steps per beat
    if (window.Pace) Pace.attach(exBtn, { natural: () => { const base = score.stepSec(), u = lastUnit || Math.max(1, Math.round(0.5 / base)); return 60 / (u * base); }, set: f => change('pace', f) });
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
    // back from the Rhythm page: open the panel holding the drum machine and light it, so the new drums are the first thing seen
    if (fromRhythm.on) setTimeout(() => {
      const pn = rbox.closest('[id^="panel-"]'); if (pn && pn.hidden) { const k = document.getElementById('key-' + pn.id.slice(6)); if (k) k.click(); }
      rbox.classList.add('pr-rh-new'); rbox.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }, 350);
    // explainers for the parts every composer page shares
    if (window.OedioExplain) window.OedioExplain.addAll({
      '#pr-play': ['Play', 'Starts or pauses the music.'],
      '#pr-restart': ['New performance', 'Starts a new version with the same settings.'],
      '#pr-seed-go': ['Seed', 'This number decides everything the controls don\'t. Type any whole number to hear its version.\n\nThe same number with the same settings always plays the same piece, so you can share it.'],
      '#pr-chips': ['Instruments', 'Choose who plays. If you switch one off, the others take over its part.'],
      '#pr-mixer': ['Mixer', 'The volume and octave of each instrument.'],
      '#pr-lead-cap': ['Lead', 'Choose which instrument plays the tune. Auto leaves it as written.'],
      '#pr-rec': ['Record audio', 'Records what you hear until you press it again, then downloads the sound file.'],
      '#pr-midi': ['MIDI file', 'Downloads the notes so far as a MIDI file, for music software.'],
      '#pr-save': ['Save session', 'Saves this performance, with every change you made, so you can play it again exactly.'],
    });
    if (window.OedioExplain) window.OedioExplain.add($('pr-load').closest('label'), 'Plays a saved session exactly as you heard it.', { label: 'Load session' });

    // ── picture ──
    const cv = $('pr-canvas'), cx = cv.getContext('2d');
    // Picture or Notes (scenes.js): engines that already paint a picture get plain Notes beside it; the others get a scene beside
    // their score. On a small screen Notes is always the plain roll, and pictures lose their small print. The choice is remembered.
    const OWN = ['algokraft', 'algoeno', 'algobeefheart', 'algofela', 'algohead', 'algokingsunny', 'algohorse', 'algovelvet', 'algowaits', 'algoreich'].includes(cfg.name), SCN = window.Scenes, vsw = $('pr-view');
    let view = 'picture'; try { view = localStorage.getItem('proc.view') === 'notes' ? 'notes' : 'picture'; } catch (e) { }
    if (SCN && vsw) { const show = () => vsw.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === view))); vsw.hidden = false; show();
      vsw.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; view = b.dataset.v; try { localStorage.setItem('proc.view', view); } catch (er) { } show(); }); }
    const paint = s => {
      const small = cv.clientWidth < 720 && !document.fullscreenElement;
      if (!SCN || !vsw) return cfg.draw(cx, cv.width, cv.height, s);
      if (view === 'picture' && !OWN) return SCN.draw(cx, cv.width, cv.height, s, cfg.name, INSTRUMENTS);
      if (view === 'notes' && (OWN || small)) return SCN.roll(cx, cv.width, cv.height, s, cfg.name, INSTRUMENTS);
      if (!s.at || !s.at.view) return SCN.wait(cx, cv.width, cv.height, s, cfg.name);
      if (small) cx.fillText = () => { };
      try { cfg.draw(cx, cv.width, cv.height, s); } finally { delete cx.fillText; }
    };
    function frame() {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
      const now = kit ? kit.ctx.currentTime : 0;
      let i = timeline.length - 1; while (i > 0 && timeline[i].t > now) i--;
      paint({ now, at: timeline[i], timeline, settings, playing, dpr, kit });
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
      settings.oct = {}; settings.lead = 'auto'; settings.swap = {}; settings.guests = { list: [], defs: {} };   // sessions saved before the instrument panel had neither
      settings = Object.assign(settings, JSON.parse(JSON.stringify(s.settings))); $('pr-seed').value = settings.seed;
      replay = new Map(); for (const [st, k, v] of s.log) { if (!replay.has(st)) replay.set(st, []); replay.get(st).push([k, v]); }
      restart(true); syncControls(); if (kit) for (const n of INST) kit.bus[n].gain.value = settings.vol[n];
      $('pr-replay').hidden = false; $('pr-replay').textContent = `Replaying a session: seed ${settings.seed}, ${s.log.length} control changes`;
      play();
    }
    window.ProcPlayer = { cfg, get score() { return score; }, get kit() { return kit; }, ensureKit, get timeline() { return timeline; }, get start0() { return start0; }, get playing() { return playing; }, get nextT() { return nextT; }, change, play, pause, restart, renew, noteLog, get log() { return log; }, loadSession, settings: () => settings, INSTRUMENTS, pickerHTML: have => pickerHTML(have || new Set()), instGroups: (have, o) => instGroups(have || new Set(), o),
      // what is shaping the sound right now, in words, for the Palette's summary (Soundstroll)
      palette: () => {
        const L = n => (INSTRUMENTS[n] && INSTRUMENTS[n].label || n).replace(/ \(.*\)$/, ''), G = guestsNow(), drum = G.find(g => g.role === 'pattern');
        const sound = [(ROOMS[settings.fxroom ?? 3] || ROOMS[0]).name + ' room', (DRIVES[settings.fxdrive || 0] || DRIVES[0]).name]; if (settings.tune) sound.push((settings.tune > 0 ? '+' : '\u2212') + Math.abs(settings.tune) + ' cents');
        if (settings.async) sound.push('loose timing');
        const V = window.VoiceStudio, takes = V && V.state && V.state.tr ? V.state.tr.filter(t => t.buf).length : 0;
        const K = window.OedioKeys, kn = K && K.instNow && K.state && K.state.ad ? K.instNow() : null, keys = kn ? (K.state.choice === 'lead' ? 'Lead: ' : '') + L(kn) : '';   // the keyboard may still be starting
        const M = window.MixStroll, lanes = M && settings.L1 !== undefined ? [1, 2, 3, 4].map(k => settings['L' + k]).filter(e => e && e !== 'none' && M.ENG[e]).map(e => M.ENG[e].label) : null;   // the Studio: its lanes' artists
        return { sound, band: lanes || (settings.ens || []).map(L), added: G.filter(g => g.role !== 'pattern').map(g => L(g.inst) + ((g.fx && g.fx.oct) ? (g.fx.oct > 0 ? ' +' : ' \u2212') + Math.abs(g.fx.oct) + ' oct' : '')),
          drums: drum ? Rhythm.MACHINES[drum.inst].name + ': ' + drum.p.name : '', keys, voice: takes ? takes + (takes > 1 ? ' takes' : ' take') + ' recorded' : 'Nothing recorded yet' };
      } };
  }

  // each tab's engine registers its configuration; a page plays it, unless the page is MixStroll, which combines them
  const engines = {};
  // a page plays its own engine; a file that holds several (a family of artists) is told which by window.PROC_ONLY
  function engine(cfg) { engines[cfg.name] = cfg; if (!window.PROC_MIX && (!window.PROC_ONLY || window.PROC_ONLY === cfg.name)) window.addEventListener('DOMContentLoaded', () => start(cfg)); }
  // ── the harmonium's drone stops. The instrument has three drone reeds of its own, sounding C#, D# and G# (Sa, Re and
  // Pa with Sa on C#). A pulled stop sounds until it is pushed in, whatever the keys do, swelling in and out like a stop
  // drawn on a real harmonium. "Sa on" moves all three together so Sa falls on another note (at most six semitones,
  // so the reeds keep their voice); the fine tune dial still applies, since tune.js reaches every buffer source. ──
  const DRONE_STOPS = [{ id: 'sa', name: 'Sa', iv: 0 }, { id: 're', name: 'Re', iv: 2 }, { id: 'pa', name: 'Pa', iv: 7 }];
  const DRONE_TRIM = 0.45;                                  // at the default level the stops sit under a held key, not over it
  const NOTE = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  class Drones {
    constructor(kit, out) { this.kit = kit; this.out = out; this.on = {}; this.v = {}; this.key = 1; this.level = 0.7; }
    shift() { let s = ((this.key - 1) % 12 + 12) % 12; if (s > 6) s -= 12; return s; }
    note(i) { return NOTE[(this.key + DRONE_STOPS[i].iv) % 12]; }
    rate(i, d) { return Math.pow(2, (49 + this.shift() + DRONE_STOPS[i].iv - d.m) / 12); }
    toggle(id, on) { const i = DRONE_STOPS.findIndex(x => x.id === id); if (i < 0) return; on = on === undefined ? !this.on[id] : !!on; this.on[id] = on; on ? this.start(i) : this.stop(i); return on; }
    // a stop sounds as a chain of overlapping passes through its recording, each crossfaded (equal power, 1.2 s) into the next,
    // so no seam can click (an mp3's padding would make a plain loop jump); passes are scheduled 3 s ahead on the audio clock
    async start(i) {
      const id = DRONE_STOPS[i].id, A = this.kit.ctx; if (this.v[id]) return;
      if (A.state !== 'running') A.resume();
      const d = await this.kit.droneBuf(i); if (!d || !this.on[id] || this.v[id]) return;
      const t = A.currentTime, g = A.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(this.level * DRONE_TRIM, t + 0.6); g.connect(this.out());
      const v = this.v[id] = { g, d, i, srcs: [], next: t, off: Math.random() * (d.buf.duration - 4) }; this.pump(v);
      v.timer = setInterval(() => this.pump(v), 500);
    }
    pump(v) {
      const A = this.kit.ctx, XF = 1.2, a0 = 0.15, len = v.d.buf.duration - 0.3, curve = n => { const c = new Float32Array(64); for (let k = 0; k < 64; k++) c[k] = n ? Math.cos(k / 63 * Math.PI / 2) : Math.sin(k / 63 * Math.PI / 2); return c; };
      v.srcs = v.srcs.filter(x => x.end > A.currentTime);
      while (v.next < A.currentTime + 3) {
        const t = Math.max(v.next, A.currentTime + 0.02), off = v.off, dur = len - (off - a0), s = A.createBufferSource(), e = A.createGain();
        s.buffer = v.d.buf; s.playbackRate.value = this.rate(v.i, v.d); const wall = dur / s.playbackRate.value;
        e.gain.setValueAtTime(0, t); e.gain.setValueCurveAtTime(curve(0), t, XF); e.gain.setValueAtTime(1, t + wall - XF); e.gain.setValueCurveAtTime(curve(1), t + wall - XF, XF - 0.01);
        s.connect(e); e.connect(v.g); s.start(t, off); s.stop(t + wall); v.srcs.push({ s, e, end: t + wall });
        v.next = t + wall - XF; v.off = a0;
      }
    }
    stop(i) {
      const id = DRONE_STOPS[i].id, v = this.v[id]; if (!v) return; delete this.v[id]; clearInterval(v.timer);
      const t = this.kit.ctx.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + 0.7);
      v.srcs.forEach(x => { try { x.s.stop(t + 0.75); } catch (e) { } }); setTimeout(() => { try { v.g.disconnect(); } catch (e) { } }, 900);
    }
    setKey(k) {                                           // passes already scheduled are faded out; new ones swell in at the new pitch
      this.key = ((k % 12) + 12) % 12; const A = this.kit.ctx, t = A.currentTime;
      for (const v of Object.values(this.v)) {
        v.srcs.forEach(x => { x.e.gain.cancelScheduledValues(t); x.e.gain.setValueAtTime(x.e.gain.value, t); x.e.gain.linearRampToValueAtTime(0, t + 0.6); try { x.s.stop(t + 0.65); } catch (e) { } });
        v.srcs = []; v.next = t + 0.02; v.off = 0.15 + Math.random() * (v.d.buf.duration - 4); this.pump(v);
      }
    }
    setLevel(l) { this.level = l; const t = this.kit.ctx.currentTime; for (const v of Object.values(this.v)) v.g.gain.setTargetAtTime(l * DRONE_TRIM, t, 0.1); }
    stopAll() { DRONE_STOPS.forEach((x, i) => { this.on[x.id] = false; this.stop(i); }); }
    get sounding() { return DRONE_STOPS.filter(x => this.on[x.id]).map(x => x.id); }
  }
  // the controls, for any page: stop buttons, "Sa on" and a level; returns {el, drones}
  Drones.panel = function (kit, out, o) {
    o = o || {}; const D = new Drones(kit, out), el = document.createElement('div'), uid = Drones.n = (Drones.n || 0) + 1; el.className = 'hm-drones';
    if (!document.getElementById('hm-drones-css')) { const st = document.createElement('style'); st.id = 'hm-drones-css'; st.textContent = `
      .hm-drones { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; margin: 12px 0 4px; }
      .hm-dl { font-weight: 600; font-size: 14px; }
      .hm-stops { display: flex; gap: 8px; }
      .hm-stop { min-width: 64px; min-height: 48px; display: grid; place-items: center; gap: 0; padding: 4px 12px; border-radius: 12px; cursor: pointer; font: inherit; color: inherit;
        border: 1px solid var(--md-sys-color-outline-variant, #666); background: var(--md-sys-color-surface-container-highest, rgba(127,127,127,.18)); transition: transform .12s, background .2s; }
      .hm-stop b { font-size: 15px; } .hm-stop small { font-size: 12px; opacity: .75; }
      .hm-stop[aria-pressed="true"] { background: var(--md-sys-color-primary, #2e8b6e); color: var(--md-sys-color-on-primary, #fff); border-color: transparent; transform: translateY(-2px); }
      .hm-stop:focus-visible { outline: 3px solid var(--md-sys-color-primary, #2e8b6e); outline-offset: 2px; }
      .hm-key select { min-height: 40px; border-radius: 10px; padding: 0 8px; font-size: 15px; }
      .hm-lev { display: inline-flex; align-items: center; gap: 8px; } .hm-lev input { width: 120px; }
      .hm-bel { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: end; gap: 4px 18px; margin: 4px 0 2px; -webkit-touch-callout: none; user-select: none; -webkit-user-select: none; }
      .hm-tilt { width: min(300px, 56vw); height: 136px; display: grid; place-items: center; }
      .hm-pump { position: relative; width: 88%; height: 64px; border-radius: 14px; transform: rotate(-24deg); touch-action: none; cursor: grab; overflow: hidden;
        background: var(--md-sys-color-surface-container-highest, rgba(127,127,127,.18)); border: 1px solid var(--md-sys-color-outline-variant, #666); outline: none; }
      .hm-pump:active { cursor: grabbing; }
      .hm-pump:focus-visible { outline: 3px solid var(--md-sys-color-primary, #2e8b6e); outline-offset: 3px; }
      .hm-fold { position: absolute; inset: 7px auto 7px 7px; width: calc(34% + var(--x, .5) * 58%); border-radius: 9px; pointer-events: none;
        background: repeating-linear-gradient(90deg, rgba(0,0,0,.35) 0 2px, transparent 2px 8px, rgba(255,255,255,.22) 8px 10px, transparent 10px 16px), var(--md-sys-color-secondary-container, #c9b79c); }
      .hm-fold::after { content: ''; position: absolute; right: -5px; top: -3px; bottom: -3px; width: 12px; border-radius: 5px; background: var(--md-sys-color-on-secondary-container, #3a2e1f); }
      .hm-belside { display: grid; gap: 8px; justify-items: start; padding-bottom: 8px; }
      .hm-air { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; }
      .hm-air i { display: block; width: 110px; height: 8px; border-radius: 4px; background: var(--md-sys-color-surface-container-highest, rgba(127,127,127,.25)); overflow: hidden; }
      .hm-air i b { display: block; height: 100%; width: calc(var(--a, 1) * 100%); background: var(--md-sys-color-primary, #2e8b6e); }
      .hm-steady { min-height: 40px; padding: 0 14px; border-radius: 20px; font: inherit; font-size: 14px; cursor: pointer; color: inherit;
        border: 1px solid var(--md-sys-color-outline, #888); background: transparent; }
      .hm-belside small { font-size: 13px; opacity: .75; max-width: 34ch; }
      @media (max-width: 600px) { .hm-bel { column-gap: 8px; } .hm-tilt { width: 48vw; height: 120px; } .hm-air i { width: 64px; } .hm-steady { padding: 0 10px; font-size: 13px; } .hm-belside small { display: none; } }
      .hm-steady[aria-pressed="true"] { background: var(--md-sys-color-secondary-container, #d6e8df); color: var(--md-sys-color-on-secondary-container, #10201a); border-color: transparent; }
      .hm-drones, .hm-drones * { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
      @media (prefers-reduced-motion: reduce) { .hm-stop { transition: none; } .hm-stop[aria-pressed="true"] { transform: none; } }`; document.head.appendChild(st); }
    el.innerHTML = `<span class="hm-dl">Drone stops</span><span class="hm-stops" role="group" aria-label="Drone stops">${DRONE_STOPS.map((x, i) => `<button type="button" class="hm-stop" data-id="${x.id}" aria-pressed="false"><b>${x.name}</b><small>${D.note(i)}</small></button>`).join('')}</span>
      <label class="hm-key">Sa on <select aria-label="Note the drones are tuned to">${NOTE.map((n, k) => `<option value="${k}"${k === 1 ? ' selected' : ''}>${n}${k === 1 ? ' (as built)' : ''}</option>`).join('')}</select></label>
      <label class="hm-lev">Drone level <input type="range" min="0" max="1" step="0.02" value="${D.level}" aria-label="Drone level"></label>`;
    const notes = () => el.querySelectorAll('.hm-stop').forEach((b, i) => { b.querySelector('small').textContent = D.note(i); b.setAttribute('aria-pressed', String(!!D.on[b.dataset.id])); });
    el.querySelector('.hm-stops').addEventListener('click', e => { const b = e.target.closest('.hm-stop'); if (!b) return; D.toggle(b.dataset.id); notes(); if (o.onChange) o.onChange(D); });
    el.querySelector('select').addEventListener('change', e => { D.setKey(+e.target.value); notes(); if (o.onChange) o.onChange(D); });
    el.querySelector('.hm-lev input').addEventListener('input', e => D.setLevel(+e.target.value));
    // the bellows: each stroke (either way) pushes air into the reservoir, which leaks out steadily; the harmonium's
    // channel (keys and drones alike) follows the air. "Steady air" keeps the reservoir full, as if someone pumps for you.
    // the bellows: a slanted strip at the upper left of the keys for the left forefinger to strum. Every stroke, in any
    // direction, pushes air into a reservoir; the air flows in over ~0.25 s and leaks out gently, and the harmonium's channel
    // (keys and drones alike) glides after it on the audio clock, so pumping swells and stopping fades without steps.
    // "Steady air" keeps the reservoir full, as if someone pumps for you.
    const bel = document.createElement('div'); bel.className = 'hm-bel';
    bel.innerHTML = `<span class="hm-tilt"><span class="hm-pump" role="button" tabindex="0" aria-label="Bellows: strum back and forth to pump air, or press Space" aria-describedby="hm-bel-h${uid}" style="--x:.5"><span class="hm-fold"></span></span></span>
      <span class="hm-belside"><span class="hm-dl">Bellows</span><span class="hm-air" aria-hidden="true">Air <i><b></b></i></span>
      <button type="button" class="hm-steady" aria-pressed="true">Steady air</button>
      <small id="hm-bel-h${uid}">Strum the bellows with your left forefinger; the sound swells as you pump and fades when you stop.</small></span>`;
    const pump = bel.querySelector('.hm-pump'), meter = bel.querySelector('.hm-air'), steady = bel.querySelector('.hm-steady');
    const B = D.bellows = { air: 1, push: 0, steady: true, raf: 0, t: 0, x: 0.5, drag: null };
    const wind = () => { if (!kit.wind) { try { out(); } catch (e) { } } return kit.wind; };
    const gainOf = a => a <= 0.002 ? 0 : Math.pow(10, -40 * (1 - Math.sqrt(a)) / 20) * Math.min(1, a / 0.01);   // in decibels: gentle pumping is a whisper (about −30 dB), steady pumping sits in the middle, hard pumping is full
    const apply = tc => { const w = wind(); meter.style.setProperty('--a', B.air.toFixed(3)); if (w) w.gain.setTargetAtTime(gainOf(B.air), kit.ctx.currentTime, tc || 0.15); };
    const frame = now => {
      if (!bel.isConnected) { B.raf = 0; B.air = 1; apply(0.3); return; }
      const dt = Math.min(0.1, (now - (B.t || now)) / 1000); B.t = now;
      const flow = B.push * (1 - Math.exp(-dt / 0.25)); B.push -= flow;              // air in, eased
      B.air = Math.min(1, B.air + flow) - dt * (0.5 * B.air + 0.01);                 // the air leaks in proportion to the pressure, so pumping rate sets the level
      if (B.air < 0) B.air = 0;
      B.x += ((B.drag ? B.drag.x : 0.5) - B.x) * (1 - Math.exp(-dt / 0.08)); pump.style.setProperty('--x', B.x.toFixed(3));
      apply();
      B.raf = !B.steady && (B.air > 0.001 || B.push > 0.001 || B.drag) ? requestAnimationFrame(frame) : 0;
    };
    const run = () => { if (!B.raf && !B.steady) { B.t = 0; B.raf = requestAnimationFrame(frame); } };
    const setSteady = on => { B.steady = on; steady.setAttribute('aria-pressed', String(on)); if (on) { B.air = 1; B.push = 0; apply(0.3); } else run(); };
    const begin = () => { if (B.steady) { B.steady = false; steady.setAttribute('aria-pressed', 'false'); B.air = Math.min(B.air, 0.5); } run(); };
    // where the finger is along the strip (0..1), undoing the slant
    const along = e => { const r = pump.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, a = 24 * Math.PI / 180, dx = e.clientX - cx, dy = e.clientY - cy;
      return Math.max(0, Math.min(1, 0.5 + (dx * Math.cos(a) - dy * Math.sin(a)) / pump.offsetWidth)); };
    pump.addEventListener('pointerdown', e => { e.preventDefault(); try { pump.setPointerCapture(e.pointerId); } catch (x) { } B.drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x: along(e) }; begin(); });
    pump.addEventListener('pointermove', e => {
      const d = B.drag; if (!d || d.id !== e.pointerId) return;
      const dist = Math.hypot(e.clientX - d.px, e.clientY - d.py) / pump.offsetWidth; d.px = e.clientX; d.py = e.clientY; d.x = along(e);
      B.push = Math.min(1.2, B.push + dist * 0.125); run();
    });
    const end = e => { if (B.drag && B.drag.id === e.pointerId) B.drag = null; };
    pump.addEventListener('pointerup', end); pump.addEventListener('pointercancel', end);
    pump.addEventListener('keydown', e => { if (![' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); begin(); B.push = Math.min(1.2, B.push + 0.06); run(); });
    steady.addEventListener('click', () => setSteady(!B.steady));
    ['contextmenu', 'selectstart', 'dragstart'].forEach(t => bel.addEventListener(t, e => e.preventDefault(), true));
    el.addEventListener('contextmenu', e => e.preventDefault());
    D.el = el; D.bel = bel; D.sync = notes; D.setKeyUI = k => { el.querySelector('select').value = String(k); D.setKey(k); notes(); };
    return D;
  };
  Drones.STOPS = DRONE_STOPS;
  window.Proc = { rng, Kit, Drones, SUSTAIN, STRETCH, INSTRUMENTS, midiFile, start, engine, engines, made: { list: madeList, save: madeSave, define: defineMade, key: madeKey, sources: MADE_SRC } };
})();
