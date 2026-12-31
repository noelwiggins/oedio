# Oedio STATUS — Library of Alexandria

Last updated: 2026-12-27



## Analog scratch (2026-12-27, late)
decks.js worklet rebuilt: under the hand the record follows the hand's POSITION through a critically damped spring (~13 Hz),
with the last hand velocity extrapolated for 35 ms, instead of jumping to a new speed on every pointer event (that stepping at
60–120 Hz was the robotic buzz). 4-point Hermite reads, a two-pole low-pass under the moved Nyquist when whipped fast, a DC
blocker, and a faint vinyl surface (hiss + crackle) carried at the record's speed. Main thread sends {hand:true|false} and
{dp, tv} (seconds of record moved, hand speed). Offline sim (work/scr/sim.js): speed energy at the event rate 5.08 -> 0.0013
relative to the gesture; clicks above 0.25 10 -> 0.

## Decks inline + no-store fetch (2026-12-27)
decks.js: Decks.button(...) now returns a button with mountAt(host): builds the turntables into a page section instead of the
pop-up (Soundstroll's Palette has a Turntables section; Oedio pages keep the pop-up). Pitch slider shrinks to fit narrow decks.
core.js: samples at absolute URLs are fetched with cache 'no-store' (S3-hosted UCSB cylinders send CORS headers only on CORS
requests, so a copy cached by <audio> blocked the fetch).

## Mobile app (2026-10-29)
Phones get static/m/ (index.html, m.css, m.js) at "/" (UA check in app.py); "Full site" sets cookie oedio_view=full
(/?view=full); /m always serves the mobile app. Three destinations: Library (shelves of bookcloth spines per section,
book page with editions grouped by role, filter for big collections, multi-volume sets), Search (pages via FTS + books),
Saved (localStorage). Reader loads one page at a time from /api/m/read/<mega>/<work>/<n>[?page=P] with every aligned
layer (Original / English) as a segmented switch; tile.loc.gov images go through /img-proxy. Other endpoints:
/api/m/library, /api/m/book/<slug>.
Darwin and Book Studio work on phones too: the mobile library shelves the slim green "Origin of Species" spine beside the
science books (opens /darwin/), and every book page has "Make a printed book" (/book/<slug>/studio). Darwin on phones
(<=760px): bottom nav World / Tidal pool / Barricelli / More (sheet with every other page), stacked forms, tables scroll
inside their cards. Studio on phones (<=640px): single column, source filter + scrolling source list, sticky Build bar.

## REVOLVING BOOKCASE (library ↔ Darwin), 2026-11-15
One continuous turn across two pages, the same physics as the Algogenesis panels. Leaving (index.html bookcaseTurn /
darwin.css swingOut, 740 ms): book tips 380 ms (.42 s transition), page rocks back 3° in 150 ms, then t² ease-in
to 90° in 590 ms, leaving at the panels' finger speed (navigates on animationend, not a timer). Arriving: the page is held edge-on (bookcase-hold / portal-hold, set from <head>) until its
content is parsed and painted twice, then swings from −90° on a spring `linear()` curve generated from the panels' own spring (ω 0.0115/ms, ζ 0.62,
start speed 0.0017 turns/ms = a finger swipe; 570 ms, ~8° overshoot; matched to the panel swipe 2026-11-17). Always turns the same way round. Shade is an html::after overlay, not a filter.
Touching the book (or the exit link) prerenders the other page (Chrome speculation rules) and fetch-warms it plus its
versioned assets and three.js in every browser; /darwin/?via=portal and /?from=darwin are cacheable for 30 s; all
/static/*?v= assets are now immutable for a year. Pool view holds its first frame while the page turns.
Headless can't prerender; in software rendering the remaining edge-on pause is the Darwin page's own first render
(plain navigation measures the same).

## ALGOGLASS TAB — generative music + image after Philip Glass (2026-11-21; renamed 2026-11-22)
/darwin/algoglass (darwin/web.py algo_music, templates/darwin/algo.html; /darwin/algo 301s there), nav tab after Algogenesis + phone sheet entry.
All client-side: static/darwin/algo/glass/engine.js (window.Glass) + ui.js (window.AlgoPlayer).
- Numbers: mulberry32(seed 1976); 16 digits ×4, then 2 distinct positions mutate to different digits; full history.
- Score (per eighth step, deterministic, no Math.random): each number → next chord of Fm, D♭, A, B7; length
  8+4(N mod 3) beats (stretched in slow movements), Euclidean arpeggio density 3+(N mod 4) per bar, inversion N mod 3.
  Additive phrase = first L notes of LINE [0,2,1,3,2,4,3] (chord-tone degrees); L moves 3→7→3 when numbers say,
  ceiling set by movement and complexity. Cycles: piano 5, organ 7, violin 11, voice 3+(N mod 6). Five movements of 12
  chords with 2-chord bridges; silences (instrument drop-outs, one pattern left, held chord, rests of 2–8 beats) from
  numbers + movement + complexity. Duration → finish() jumps to movement V and ends after it.
- Audio: synthesized piano (inharmonic partials + hammer), organ (drawbars + vibrato), violin (detuned saws, formant
  peaks, delayed vibrato), voice (vowel formants, or the recording: harmonizer by playback rate from detected pitch,
  vocoder = 16 band envelopes precomputed in JS driving a sawtooth chord through matching bandpasses). Lead line on the
  dial's instrument with 250 ms crossfade; per-instrument buses + reverb; every note's nodes disconnected on end.
- Picture: canvas from the same timeline — chord shapes (circle/triangle/square/hexagon, colours per spec), rings =
  phrase length, rays = density, rotation = inversion, dashed = mutated digit, notes on lanes flaring as they sound,
  cycle marks + dotted lines where cycles coincide, dimming in silences.
- Control log [step, key, value, seconds] applied on step boundaries → sessions replay exactly (tested: 84/84 notes).
  Sound v2 (2026-11-22): master tanh saturation + low shelf + 14.5 kHz roll-off; stereo room IR with early reflections and
  22 ms pre-delay; per-instrument body filters + panning; piano = 3 detuned strings on a PeriodicWave (struck at 1/8),
  falling brightness, two-stage decay, stretched partials, felt hammer, soundboard convolver; organ = principal +
  celeste + octave, pitch settling, chiff, slow multiplicative swell; violin = two players, scoop, late irregular
  vibrato, bow-noise, opening bow filter; vowel = three singers, drifting formants, breath.
  Sound v3 (2026-11-22): piano is a physical model — strings-worklet.js (AudioWorklet 'struck-string': 3 detuned
  Karplus–Strong strings, tuning + 2 dispersion allpasses, loss filter, felt-hammer burst by velocity, damper), old
  additive piano is the fallback; organ gains a 16' bourdon and unsteady wind; violin darker spectrum, wandering bow
  pressure/brightness; choir gains a bass an octave down; body low resonances (piano 95 Hz, organ 70, violin 120,
  voice 160) and a +3.5 dB low shelf at 180 Hz. Energy below 150 Hz went 5% → 44% in a 40 s test recording.
  Octave dials (−2…+2) per instrument in the mixer: audio.oct, applied at play time (folded into 24–108, so the score
  and replay stay exact), logged as oct.<name>, saved in sessions, applied to MIDI export.
  Glass features (2026-11-22, from his writings): score ctl period (0 1960s: unison F-minor line in parallel fifths,
  additive rhythm, no harmony; 1 1970s: as before; 2 operas: ground-bass figure each bar on part 'bass'), rhythm
  'additive' (phrase notes last rhy[i] eighths, one eighth added per odd-ish number, back to twos at N=0 or when full),
  triplets (one instrument per chord plays 3-against-2 arpeggios; notes carry an offset fraction), knee plays (last 2
  chords of each movement: organ holds, voice counts 1–8), text (voice sings the 16 digits / solfège / vowel / the
  recording) via singSyl, a formant speech synth (PHON/WORDS tables), intermission minutes after each full cycle.
  Note tuple now [inst, midi, len, vel, part, offset, syllable]; result has count (phrase repetitions).
  Audio: preset 'ensemble' (combo organ ×2, soprano sax + flute, soprano voice, electric bass) vs 'chamber' (bass =
  organ pedal); engineer = rideMix per chord (ride gain + pan targets from hashes). PARTS adds 'bass' (bus, mixer row,
  octave dial, MIDI track 5). Pictures: Score / Stage (Wilson: field, tower of phrase storeys, rising light bar, figures,
  train in movement IV) / Dance (Childs–LeWitt: dancers on diagonal paths timed by cycles, large faint overlay) /
  Time-lapse (Reggio: traffic streams and clouds whose speed follows note density, city windows, chant bass on slow
  chords). Counting numeral overlay. Concert button: 4 h, 2-min intermissions, full screen, no captions, hidden cursor.
  Tests: work/glasstest2.js (score), glasspics.js (modes), singtest.js (words + ensemble), algotest.js (replay 117/117).
  Recorded instruments (2026-11-22): Chamber preset piano and violin are real samples in static/darwin/algo/glass/samples/
  (CREDITS.txt). Piano = Salamander Grand (Yamaha C5, Alexander Holm, CC BY 3.0), 30 mp3s A0–C8 at minor thirds (Tone.js set, 2 MB).
  Violin = VSCO 2 CE solo violin arco vibrato, p+f layers G3–C7 (CC0), trimmed to 6 s, 112k mp3 (2.5 MB).
  engine.js loadSamples() lazy-loads on Audio creation; samplePiano (nearest sample, playbackRate, velocity lowpass, damper fade) and
  sampleViolin (p/f crossfade by velocity, loops 1.6–4.6 s for long holds, bow attack/release). Body peaking EQs and the piano
  soundboard convolver are zeroed once samples load. KS worklet/synth remain fallbacks. Glass Ensemble preset unchanged.
  Credit line on the page. Test: work/samptest.js <base> <secs> <out.webm>.
  Organ, bass, Mishima percussion (2026-11-22): samples/manifest.json lists organ (VSCO quiet 3rd manual C2–C7 at minor
  thirds, midi = file# − 86; loud pedal below C2, midi = file# + 23), bass (VSCO solo contrabass SusNV p/f, file octave +2),
  drums (snare SN hits ×5 dynamics ×2 rr, snare rolls, bass drum, timpani hits v3/v4 + rolls at measured pitches 41.5/46.8/
  49.5/52.4/54.6 — the v1 hits were below the encode gate and are dropped, tam-tam p/mf/ff, cymbal swell peaking at 3.3 s,
  crash). Tools: work/tools/prep.py (trim + encode), work/tools/pitch.py (YIN). Audio.loopOf finds seamless loop points by
  correlation in the decoded buffer (organ, bass, violin, timpani rolls). Score.percussion (ctl.drums; Score default false so
  old sessions replay unchanged; new pages set it true; checkbox "Mishima percussion"): level per movement (I none, II enters,
  III timpani rolls only, IV full kit with ghosts/fills/rolls into changes, V thins), capped by complexity; tam-tam at each
  movement, cymbal swell into it. PARTS gains 'drums' (mixer row, no octave dial); timpani notes are inst 'timpani' on the
  drums bus. MIDI: drums ch 10 (GM keys 36/38/40/49/52/55), timpani ch 7 program 47. Polyphony cap 96.
  Tests: work/drumscore.js (deterministic, other parts unchanged), work/mishtest.js <base> <secs> <out> [opera|nodrums].
  Harmony (2026-11-23): ctl.harmony 'glass' (default; indexes cc so old sessions replay identically) | 'meta1' | 'meta2' |
  'suite'. CHORDS 4–10 = Em G C C7 E♭ Am F. HARMONY.meta1 seq Em–G–C–C7 ×2 then Em–G–C–E♭ ×2; meta2 Am–F–G ×3 then
  Am–C–F–G (sources: Chordify/ChordU charts; B and the order of Metamorphosis Five's chords unverified, so Five is not
  included). A newly chosen progression starts at its first chord (hBase); the suite restarts per movement, One in even
  movements, Two in odd. 1960s line uses the progression's tonic (F/E/A natural minor). Select #ag-harmony in the Glass card.
  Tests: work/harmtest.js (original unchanged vs git HEAD, prints progressions), work/metatest.js <base> <secs> <out> <harmony>.
  Fixed: window.Glass export now includes DRUM, MIDI_CH (Web MIDI out of drums/timpani was broken).
  Choir (2026-11-23): "Voice sings" → "a choir, in chords (recorded)" (ctl.text 'choir'). Samples: github.com/thepok/epic-choir
  release zips (CC BY 4.0, derived from VocalSet), S/A/T/B × ah/oh/oo × mf, whole tones; 119 mono 80k mp3s in samples/choir
  (7 MB), manifest.json 'choir', lazy-loaded (Audio.loadChoir) only when chosen. Tool: work/tools/prepchoir.py.
  Score.choir: satb() voice-leads each chord (ranges S 62–77, A 55–70, T 48–64, B 43–57; bass on the root; all chord tones;
  min movement), a new breath each bar; movement IV at complexity > 0.6 pulses on the Euclid accents; vowel by the number.
  Notes are inst 'voice', part 'choir', syl 'S:ah' etc.; Audio.choirNote routes to the voice bus (fader/ride/reverb), pans the
  sections, zeroes the synthetic voice's 160 Hz boost (restored by voiceNote). 1960s period: a unison A/T section on 'ah'.
  Knee plays still count with the synthesized voice. Octave dial does not apply to the choir. Credit line on the page.
  Tests: work/choirscore.js (voicings, determinism), work/choirtest.js <base> <secs> <out> <harmony>.
  Synth voice removed (2026-11-23, Noel: robotic): every voice note is sung by the recorded choir. Audio.choirLine picks the
  section by pitch (S ≥64, A ≥57, T ≥48, else B); knee-play counting (part 'count', passed as play()'s 7th arg) is a soft 'oo';
  solfège do/so → 'oh', else 'ah'; Glass Ensemble voice → S section an octave up; time-lapse chant → B section. The choir
  loads after the other samples on every page (silent until loaded). The formant synth (voiceNote/singSyl/vowel) is used only
  to shape a microphone recording ("your recording, shaped"). UI: picker renamed "Choir" (sings the chords · four parts /
  sings the line · one section / your recording, shaped), placed under Players; default 'choir'. Old sessions' solfège/vowel
  show as "the line". Test: work/novoice.js <base> (counts synth vs choir calls across modes; synth must be 0).
  No synthesized instruments at all (2026-11-23, Noel): every part is a recording; until a recording arrives that part is
  silent, and #ag-loadstat under Play lists what is still loading (Audio.onload). Loading is parallel (manifest v5).
  Violin = University of Iowa MIS arco pp/mf/ff (samples/violin2, manifest 'violin2'), cello = Iowa arco (samples/cello2,
  manifest 'cello'): cut from the chromatic runs by work/tools/iowaseg.py (silence split + YIN; Iowa file names are often
  wrong, so pitch is measured), prepstrings.py picks one note per whole tone on the instrument's home string and stores
  the autocorrelation-refined root pitch (some notes sit up to 0.4 semitone off). The Iowa notes have no vibrato, so
  Audio.sampleBowed adds a delayed, growing vibrato (LFO 5.1–6 Hz → detune, 11–18 cents, plus slow drift); short notes
  (< 0.36 s) are détaché without vibrato; pp↔mf↔ff crossfaded by velocity. The VSCO violin files remain but are unused.
  Cello part (ctl.cello; Score default false for old sessions, UI default true; checkbox "Cello"; mixer row with octave
  dial; MIDI program 42 on channel 7; timpani moved to channel 11): held roots in I/III/V (III: root then fifth), walking
  root/fifth half-bars in II, six-note arpeggio against the bar of eight in IV. Not in the 1960s period or knee plays.
  Glass Ensemble (samples/ens, manifest 'ens', lazy-loaded via loadEnsemble): piano part → VCSL Renaissance organ Full,
  organ part → Renaissance organ 8', violin part → VCSL saxello + VSCO flute an octave up, bass → FreePats Finger Bass YR,
  voice → choir sopranos, cello → Iowa cello. Tools: work/tools/prepens.py. Test: work/nodigital.js <base> <outprefix>
  (wraps every synth and sample function, plays both presets and switches back; synth calls must be {}).
  Lead dial (2026-11-23): six detents — Piano, Organ, Violin, Choir, Cello, Bass (Glass.LEAD; indices 0–3 unchanged, so old
  sessions replay the same). INSTRUMENTS stays the score's four layers (the silences iterate it — changing it would change
  the score). Cello takes the line an octave down, bass two (LEAD_SHIFT). In the Glass Ensemble the same positions map to
  its recordings. Dial face is a wider SVG (viewBox -62 -35 324 270, centred on 100,100). Test: work/leadtest.js <base>.
  Instrument choice (2026-11-23): chips at the top of Instrument and structure (Piano, Organ, Violin, Choir, Cello, Bass,
  Percussion). ctl.ens = null for the full ensemble (the original score, byte-identical; cello stays its own ctl.cello
  extra) or the list of chosen instruments. Score.advance wraps _advance and runs arrange(notes, ens): each switched-off
  part's notes go to the first chosen instrument in its ROLE list, folded into RANGE; on piano a held block (≥2 notes,
  ≥3 steps) becomes a broken-chord figure via note offsets; violin/cello keep a double stop, bass one note, organ/choir
  four. With bass chosen in the 1970s period a root is struck each bar. UI: setInstrument keeps ≥1 instrument, moves the
  lead dial off a switched-off instrument, and choosing a switched-off one on the dial switches it on; dial detents of
  switched-off instruments are dimmed; a sentence under the chips names the piece ("A piece for piano and violin…").
  Sessions store ens (absent → null). Tests: work/enstest.js (null = git HEAD score; selections deterministic),
  work/ensui.js <base> <png>, work/ensrec.js <base> <out> <list> <secs>.
  Ensemble winds (2026-11-23, Noel couldn't hear the saxello/flute — they only replaced the sparse violin part): the piano
  part now sounds Renaissance organ + saxello doubling (folded 58–82); when the lead dial is on the first two positions a
  flute plays the line an octave up (69–93); the violin part stays saxello + flute. relabel() renames chips, dial and mixer
  rows per preset (ensemble: Organ & sax, Organ, Sax & flute, Sopranos, Cello, Electric bass). Dial viewBox -95 -35 390 270.
  Test: work/enscheck2.js <base> <outprefix> (counts per ensemble sample set, labels in both presets).
  Exports: audio (MediaRecorder webm/opus or m4a), video 1280×720 + audio, MIDI (format 1, tempo map), session JSON
  with WAV voice (base64). Web MIDI out. Tests: work/glasstest.js (score), work/algotest.js (browser, fake mic).

## COAST GIANTS (2026-11-19, algogenesis-1.5)
Why bodies were shrinking: every animal at size 0.6 (the floor) with wings on 99% — nectar is scramble food, so small,
fast, gliding foragers win; size only cost. Changes in engine.py:
- SIZE max 2.6 → 10, mutates by percentage (SIZE_MUT 0.07, log-normal). `big` = (size − 0.8)/5 clipped 0..1.
- Big bodies: hold warmth (cold-blooded activity lifted up to 75% toward full), mouth ∝ size^0.75, stride
  (land speed ÷ size^0.25, water ÷ size^0.5), travel cost ∝ size^0.75, wade shallows, egg-laying (breeding threshold
  × (1 − 0.45 big), clutch cost × (1 − 0.6 big)), browse leaves of tall plants (reach (size − 0.3)/(1.5 × height), leaf
  energy × (1 + 1.5 big), big grazers seek leafy tall plants), immune to hunters under 40% of their size.
- Wings: cost × size^1.5, lift falls from 1 at size 0.8 to 0 at ~1.7; glide speed +0.65 → +0.2, glide escape ×1.9 → ×1.4.
- Migration (from_bytes, once): if ≥80% winged, 40% of animals get a walking wing gene (0–0.4) + event "Grounded lineages".
- Stats size_mean/max/record, giants (>3). Panel draws size above 2.6 at 55% scale; dream at 40%; fossil size labels.
Calibration (work/gianttest.py, 120k ticks ≈ 100 min of live time): fresh world size mean 0.9 → 1.5, max 2.4; live-like
(winged, warm) with grounding: wings fall to 56%, size mean 0.65 → 1.29, max 2.5, record 3.0. Without the wing nerf
or grounding the live-like world stays locked at 0.65. Colossi (6–10) untested: watch size_record.

## SMOOTH MOTION + ROTHKO DREAM (2026-11-19)
Jank cause: frames arrive every 0.8–1.5 s carrying 9–30 world steps; the old fixed 1100 ms (900 in worlds) glide made
creatures surge, crawl and stop (offline test: 56% speed variation, stopped 12% of the time, 67 jolts/min).
static/darwin/algo/motion.js (AlgoMotion): clock fitted by least squares over the last 20 frames (step vs arrival
time), playback LEAD 2.6 s behind the newest frame at that rate, never backwards; per-object frame history (8) with
cubic Hermite between frames. Test work/motiontest.js: 13% variation (the steps themselves), 0% stopped, 0 jolts.
Used by panel.js (Coast + skins; births/deaths shifted by LEAD so fades match playback, alphas clamped) and the six
worlds that move things: anagenesis, anthropogenesis, autopoiesis, noogenesis, protogenesis, psychogenesis
(worlds ?v=6). The other six worlds don't interpolate positions.
Dream Coast v3: land is Rothko-like colour fields by feathered height (plum sea → crimson shore → orange → ochre),
uneven paint density from value noise, no lines or contours; animal species spread round the colour wheel by golden
angle (+ a little gene hue), brighter and larger clouds, faint firefly points; warm haze and vignette.

## DREAM COAST (2026-11-18)
skins/dream.js at /darwin/algogenesis/dream (+/panel). Routes are now generic: COAST_SKINS in web.py
(slug → title, font, CSS name, skin version) with /algogenesis/<any(folkpop, dream):skin>[/panel]; add a skin there.
New panel.js hooks: SK.life(ctx, {animals, plants, fungi, now, t, light, night, pos, L, W, H, inView}) replaces pins,
plants, mushrooms, animals and families on the light side (the skin must delete faded dead items itself);
SK.noNight skips the night overlay. Dream draws every animal as a soft puff of its species' colour (fixed by first
member's hue) into a 1/5-resolution canvas with 'lighter', laid over the land with screen + lighter, so a species
reads as one drifting cloud; flowers a faint pollen haze, fruiting fungi a violet breath, each animal a flickering
firefly point. Land: night blues and violets by real height, faint luminous contours, two layers of drifting mist,
vignette. Headless fps 14 (plain Coast 7).

## FOLK POP COAST — replaces the Devotional Coast (2026-11-18)
skins/folkpop.js (devotional.js removed). Routes /darwin/algogenesis/folkpop (+/panel, Shrikhand font, FOLKPOP_CSS);
/devotional and /devotional/panel 301 to them (query kept). Switcher entry 'folkpop' (v6); zoom key coast-folkpop.
Style: Prymachenko-like folk beasts (segments filled with polka dots, rainbow bands or a rosette, traced in white dots;
huge lashed eyes; striped legs with claws; tails curling to a bloom or a rainbow fin fan; rainbow fan-feather crests;
toothy grin on hunters; rainbow starburst for glowers; fur strokes for coats) + late-60s psychedelic colour (flat pop
palette snapped by hue, wavy op-art sea stripes, contour bands on the hills from real height — skins can set wantsHeight
and panel.js passes the height to terrainPixel; polka-dot shore; violet cabinet with rainbow sunbursts and stars; rainbow
bezel; lemon cloud nameplate). Same headless fps as the original Coast (7.3 vs 7.3).

## ANTHROPOGENESIS SOUND — In C, Mali (2026-11-17)
sound.js: palette flag `inC` replaces the Eno loops on Anthropogenesis with an ensemble after Terry Riley's In C as played in
Mali (Africa Express). A balafon pulse on high C every 0.27 s (half speed on the dark side; Pace knob scales it); a book of
37 short phrases written for the panel (INC, not Riley's); players = the people (kora) + one per trade unlocked
(balafon, ngoni, calabash, high kora, voices, iron bell, flute). Each repeats a phrase 2–8 times, then moves on (70%) if
within 3 of the slowest and below the frontier = civ progress (fire, language, farming, tier_max, trades) × 37. Collapse
pulls players back; when all reach the end they restart at the city pages (26). Milestones move everyone on a page
instead of changing key; off-grid chimes and lysis notes are off for this panel; dark side plays phrases reversed.
Test: work/inctest.js (all onsets on the pulse grid, 8 players), work/rec.js recording (anthropogenesis_in_c.mp3).

## AlgoKraft (2026-11-29)
- /darwin/algokraft on the shared process-music core (PROC_PAGES + route in darwin/web.py, nav + sheet in base.html).
  Score: static/darwin/algo/proc/kraft.js (KraftScore, seed 1974, 16th-note steps, section plans per track):
  Autobahn (major, octave-bounce bass shapes, motor beat, 2-bar chords from PROG_DRIVE, an 8-bar hook, flute verses,
  passing cars/horn, key up a fourth each lap), Trans-Europe (minor, rail-joint metal rhythms, a riff walking down,
  one minor shape slid by SLIDES, long lead tones, station sections with whistle, city name and new key/riff),
  Neon Lights (major, 16th sequencer arpeggios, soft bass, swell pads, vox line then lead, glock flickers).
  Controls: Track, Tempo, Energy (each note carries an energy threshold; low energy drops hats/snare/extras first),
  Echo (Kit.echo: tempo-synced dotted-eighth tape echo on lead/vox/seq), Journey (key changes). Parts are routed by
  ROLE preference lists, so any instrument subset plays (piano alone covers bass/pad/lead/voice).
- core.js Kit gained circuit voices (type synth: moog/lead/strings/seq; edrum: GM keys 36/37/38/39/42/46/45; fx road:
  1/2 cars, 3 horn, 4 whistle) and a 'machine' choir (vox: recorded choir band-limited with tape wow). MIDI: drums on
  ch 10 with their GM keys, road noise left out. Header comment records why these are modelled and not recorded.
- Tests: work/kraftscore.js (240 bars per track, all sections/keys/stations reached, deterministic per seed, piano-only
  arrangement), work/procpage.js (exact session replay 63/63, MIDI), work/kraftrec.js (recordings), work/kraftios.js
  (WebKit iPhone 13, light mode, no errors).

## AlgoEno (2026-11-29)
- /darwin/algoeno on the process core (PROC_PAGES["algoeno"], nav + sheet). Score static/darwin/algo/proc/eno.js
  (EnoScore, seed 1978, step 0.25 s × 100/pace). Album pick list, each a system built in build(id):
  discreet (2–3 synth phrases on loops of different lengths into a 3.6 s tape echo, fb 0.62, slow "EQ"), evening
  (Frippertronics: swelled guitar notes into a 4.4 s echo, fb 0.72, drone), airports (7 sung notes on prime-length
  loops 67–139 steps + piano phrase loops; notes may mutate), films (scenes of ~40–60 s, own instruments/mode),
  plateaux (rolled lydian piano chords + high fragments, long piano echo, faint pad), onland (drones that shift,
  landscape textures, tam-tam, far bells, low cello), apollo (swelling pad chords, pedal-steel guitar with volume
  swell and slides), thursday (7 bell/keys loops over a pad changing every minute), neroli (one Phrygian line),
  lux (falling piano over held violin/cello, key moves each 40 s), reflection (8 mutating bell loops, the mode sinks a
  step every 2 minutes). Controls: Album, Pace, Density, Evolve, Echo (per-album ECHO table via Kit.echo).
- core.js: synth voices soft (EMS Synthi-like), pad, drone; type env (landscapes: 1 wind, 2 rain, 3 insects, 4 drops,
  5 rumble); gong kit (VSCO tam-tam + cymbal swell); pluck shapes swell/slide (volume pedal, pedal-steel slide);
  Kit.echo(n, on, time, fb) now up to 10 s with feedback; cfg.gain (page output trim; AlgoEno 1.6). core.js?v=9.
- Tests: work/enoscore.js (all albums, ranges, determinism, single-instrument), work/jazzrec.js recordings,
  work/iosone-eno.js (WebKit iPhone 13).

## AlgoMiles and AlgoColtrane (2026-11-29)
- /darwin/algomiles and /darwin/algocoltrane on the shared process core (PROC_PAGES in darwin/web.py with pre=["jazz"],
  nav + sheet in base.html). Shared jazz library static/darwin/algo/proc/jazz.js: chord-symbol parser (QUAL table),
  chart parser ("|" bars, 1/2/3/4 chords per bar = 4 / 2+2 / 2+1+1 / 1 each, "%", "x8"), SONGBOOK (pre-1931 songs:
  I Got Rhythm, Body and Soul, Softly as in a Morning Sunrise, Tea for Two, Honeysuckle Rose — changes only),
  CHANGES generators (major-thirds cycle, ii–V–I, blues, minor blues, modal, rhythm, pedal), coltrane() substitution
  (dominant ≥2 beats + its tonic ≥2 beats, ≥6 beats total → V/I tour of three keys a major third apart), walking and
  two-feel bass, swing/Elvin/free/groove drums, rootless and quartal voicings, comping rhythms, Improviser (styles
  miles, milesE, bop, sheets, modal, free, murmur, guitar, piano, bass; clipped to the instrument's range), compose()
  for heads (sections reuse their melody when their changes repeat). Scores step one beat; notes carry fractional
  offsets (swing 0.667, triplets, 16ths, sextuplets).
- miles.js: pieces modal / ballad (songbook, Harmon) / blues / silentway / brew / funk; controls Music, Song, Trumpet
  (auto/open/Harmon), Tempo, Solo length, Echo, Wah; linked piece → tempo, wah, echo. Electric pieces use bass RIFFS.
- coltrane.js: Era (early/quartet/late), Build from (transitions/songbook/my chart), Transitions, Song, Chart (text
  control; applying it sets source=own via linked), Coltrane substitution, Horn (tenor/soprano), Tempo, Solo length.
- core.js: instrument types kit (GM keys, velocity layers, hi-hat choke), pluck (bass/guitar, optional drive), keys
  (Rhodes), held with :vib set for long notes (shape 'straight' opts out); Kit.wah(); control types select and text,
  `when` (row visibility), cfg.linked (a control that sets others, logged together so replay is exact).
- Samples: samples/jazz (≈14 MB) from work/tools/prepjazz.py — VSCO 2 CE trumpet (open, Harmon, stac, vib), VCSL
  tenor/saxello staccato + tenor non-vib, Iowa soprano sax and bass clarinet (2014 per-pitch files), jRhodes3d (CC BY,
  credited), Karoryfer Black And Green Guitars (repo .gitattributes forces CRLF: add `* -text` to .git/info/attributes
  before checkout or the WAVs are corrupted) and Meatbass pizz, Virtuosity Drums overheads, VCSL hand percussion.
  Octave conventions measured: VSCO/VCSL names C3 = middle C; guitar names sound an octave lower; Iowa and Meatbass
  are standard.
- Tests: work/jazzscore.js (all pieces/eras/sources headless: sections, ranges, determinism, single-instrument
  arrangements), work/jazzrec.js (recordings, no missing samples), work/tranui.js (controls, chart errors, linked
  tempo, substitution, exact replay 273/273, iPhone light mode ≈20–25 MB decoded).

## AlgoKraft studio: synth keyboard + voice recorder (2026-11-29)
- static/darwin/algo/proc/kraft-studio.js, shown by proc.html when page.studio (AlgoKraft only).
- Keyboard: 25 keys (C3–C5) with pointer capture (multi-touch, glissando) and computer keys (A W S E D F T G Y H U J K O L
  P ;, Z/X octave); sounds = the Kit's circuit voices (Kit.synth now returns {g, oscs, rel}; Kit.release() lets go
  early) or the recorded voice pitched from middle C. "In key" snaps to the track's scale (shaded on the keys, root
  marked); "On the beat" quantizes to the next sixteenth from ProcPlayer.timeline. Notes go to noteLog (MIDI) and the
  audio recording; they are not part of session replay.
- Voice recorder: getUserMedia → MediaRecorder (≤ 8 s) → trimmed/normalised mono buffer; treatments: 16-band vocoder
  (carrier = saws on the current chord + noise; envelope followers drive VCA gains), robot (square ring mod + band-pass),
  plain; own bus kit.bus.mine with level slider; "In the track" every 4/8 bars via cfg.onStep (new core hook).
- core.js: ensureKit() (keyboard works before Play), ProcPlayer exposes timeline/start0/playing/ensureKit.
- Tests: work/studiotest.js, work/vocotest.js (fake mic in Chromium: all three treatments audible, voice re-enters at
  bars 4 and 8), work/studioios.js (layout at 390 px).

## Seed box and explainer buttons on AlgoGlass, AlgoRiley, AlgoReich (2026-11-29)
- static/darwin/algo/explain.js (window.OedioExplain.add/addAll): an ⓘ button after (or inside) any element opens an
  MD3 rich-tooltip card; one open at a time; closes on tap elsewhere or Escape; 44 px touch target; aria-expanded.
- AlgoRiley/AlgoReich: "Seed" number box + "Use seed" (or Enter) in proc.html; core.js validates 1–2147483646, restarts
  with that seed; New performance still steps the seed sequence and writes it into the box. Shared explainers for
  Play, New performance, Seed, Instruments, Mixer, Record, MIDI, Save in core.js; each control in riley.js/reich.js has
  an `info` text (core attaches it to the label).
- AlgoGlass: 29 explainers set in an inline script at the end of templates/darwin/algo.html.
- Tested in Chromium and WebKit/iPhone 13 locally (work/explaintest.js, work/seedtest.js): no errors, seed 2001 gives the
  same score twice and a different one from 1976, bad input resets, cards fit a 390 px screen.

## EVOLUTION UNSTUCK — Pool, Coast, concept worlds (2026-11-26)
Noel: "Evolution seems to be stuck". Live data: Pool genomes pinned at the 48-gene cap since ~Nov 1 and complexity
cycling 10–132 with no trend (cyst rescue firing at < 90 alive, hatched 13k → 55k in 5 days, restarting simple forms);
Coast at its animal cap (420) and plant cap (900), 100% nectar-drinkers, predators and warm blood extinct.
Tidal Pool (pool.py, life-3.1):
- GENOME_MAX 48 → 96 (mutate dup/insert, crossover), GENE_COST 0.0003 upkeep per gene (in _spawn metab).
- Recovery: HATCH_POP 90 → 24 (survivors recover a slump alone); _hatch orders candidate cysts by
  (cells × cell types)^1.5 × U(0.5,1.5), so the eggs of complex bodies hatch first.
- Prey refuges (type III response): strike success × n_prey/(n_prey + 1.5), n_prey = edible neighbours in sense.
- Tests: work/poolstress.py (warm 150k, kill 99.5%, N×0.25, cold): 0 restarts, recovered from 4 survivors with 19
  hatched (old: 80 hatched); work/poolcmp.py fresh seed 11 runs clean (complexity 28 at 144k, genomes ~4 genes).
Coast (engine.py, algogenesis-1.6):
- Shared table: herbivore food (nectar, leaves, plankton) × 1/(1 + 0.8·crowd·max(0, herb share − 0.4)), meat the
  same with the meat share; crowd = animals/CAP_F, so lean winters are not made worse.
- Division of labour: every food gain × (1 + 0.02·clip(parts − 6, −3, 10)), parts = _parts(G) (the stats measure).
- Vault + travellers: _keep_vault every half day keeps ≤ 8 genomes per way of life (hunter DIET>0.6, scavenger,
  warm ENDO>0.5, complex parts≥12); a world from before is seeded once from species portraits. Every 2 epochs, a way
  of life under 3% (complex 5%) gets 2–3 pairs from the vault (85%) or synthesized "from a neighbouring coast"
  (a local body given that way of life and new colours, so locals are not kin). _make_room frees slots on a full
  coast from the weakest of the commonest species. Event kind "migrants"; stat "travellers".
- Test (work/coastcmp.py, live-like start: all nectar, no warm blood, ≤1 limb; seed 5): new reaches complexity
  ~7 with warm blood at 40–54% through winters; old 4.9 with none. Hunters arrive and hunt but still die out in
  the deep winter crashes (animals fall to ~50–100 in midwinter in fresh worlds); travellers bring them back.
Concept worlds:
- Noogenesis "memory" was the mean size of recurrent weights, which only drifts up: it sat at 1.000. Now the share
  of hidden-unit drive from recurrence (running average per forager, self.recur). Fresh runs: 0.17–0.31.
- Palingenesis had closed into a fire-proof canopy (cover 99%, bark 0.68, fires that never spread). Drought cycle:
  DRY_PERIOD 48k ticks, last 40% of each period dry, strength 0.45–1 by golden-ratio sequence; in drought rain ×
  (1 − 0.4d), p_catch uses bark × (1 − 0.6d) and × (1 + 0.8d). Test (work/palcmp.py, seed 2, 200k): old cover 99%
  from 56k on, 3 kinds of tree; new burns to 21–57% each drought and returns, 24–176 kinds, fire cones 0.53 → 0.82.
  Stat "drought" + label + about line.
- sound.js progress accepts a 4th element 'log': Biogenesis depth (0–1e6 log), Anthropogenesis tools_mean (0–1e5
  log), Palingenesis now species (1–200 log). sound.js?v=11.
- Psychogenesis (learning 0.33–0.70) and Cosmogenesis (metals 2.6–12) are fluctuating in their 1500-row windows,
  not declining; left unchanged.
Migration: Coast, Pool and all 12 worlds load pickles made by HEAD code (work/crash_all.py MAKE in a HEAD worktree,
then MIGRATE).

## EVOLUTION ENGINES — complexity that keeps (2026-11-17)
Tidal Pool (darwin/pool.py): restarts had climbed to ~50/day; after each crash the 24 banked refugia lineages kept dying
(often hunters with no photo cells) so one crash became 5–15 restarts, each wiping complexity. Now:
- Resting eggs: 4% of dying adults leave a cyst (self.cysts, max 400, viable 400k ticks). While < HATCH_POP (90) alive,
  cysts hatch where N ≥ 1.5 (1/tick, 3/tick under 45); under 4 alive 40 hatch at once ("near-extinction · N resting
  eggs hatch", not counted as a restart). Old refugia path only if no cysts. Stats: cysts, hatched.
- Disease transmission × min(1, n/260): epidemics fade when hosts are scarce.
- Deep-water nutrient exchange 0.003 → 0.005; refugia reseed producers first (≥ 2/3 with photo cells).
- Shock test (work/poolstress.py: kill 99.5%, N×0.25, cold spell): old → restart; new → 0 restarts, recovers via cysts.
Coast (engine.py, algogenesis-1.4): NG 23 → 27, four organs appended: EYES (threat range, prey spotting in poor light),
SHELL (bite defence ×(1+1.3s), speed ÷(1+0.45s)), WING (on land glide: +0.65 speed, escape ×(1+0.9), walkers cross water),
SPEC (regions: jaws att ×(1+0.6r), gut +30%; needs ≥ 3 segments). Eyes also shorten the distance to flowers.
Calibration (work/coasttest.py, fresh seeds, 110k ticks): glide +0.9 swept wings to 100% and pushed out legs; +0.45 → nothing;
+0.65 → wings 68% in one seed, emerging in another, plates starting. Eyes/plates/regions need predator pressure (live world has it). SEGS max 9 → 12, LIMBS 4 → 6. Each costs upkeep.
Old worlds migrate with 0.05 traces. _look gains 4 values (frame animal rows now 25 long; look[14..17]). Complexity
counts organs (+2 eyes, +1 shell, +2 wings, +2 regions); complexity_record = best ever; stats eyes/shelled/winged/regioned.
panel.js organsUnder/organsOver draw them (skins can recolour via SK.organs). Chronicle describes them.
Mushrooms (lysis.js mushroom): light side seen from above like flowers (ink-lined cap, scalloped gill rim, umbo or gill
lines, warning warts, earthy unless toxic); dark side seen from below (translucent veil of glowing gills, spores drifting).
Troops drawn top-down in panel.js; SK.mushroom recolours for the devotional skin.
Other 12 worlds (history checked): most have reached their ceilings — see the reply of 2026-11-17 for the upgrade plan.

## Switcher list inside pages (2026-11-17)
When a panel is embedded (Coast page, concept pages), AlgoSwitch builds its list in the host page (same origin) with
the panel's CSS + Righteous font: positioned from frameElement rect + pill rect, fitted between .dw-bar bottom and
.dw-bottom top (phone bar), scrolls internally (touch-action pan-y), brings the pill on screen first if needed, closes on
taps in page or panel, Esc, or page scroll (>600 ms after opening). Links go to the page URLs. Test: work/swtab.js.

## DEVOTIONAL COAST — the same world as a devotional print (2026-11-17)
/darwin/algogenesis/devotional (page) and /devotional/panel: the Coast panel.html served with
static/darwin/algo/skins/devotional.js inserted before panel.js (+ Yatra One font + DEVOTIONAL_CSS for keys/cards).
panel.js now has skin hooks (window.ALGO_SKIN): terrainPixel (ink outline + light rim + colour/texture per pixel),
flower, animalColors, pattern, eye, halo, rim, frame (replaces rail/fans), cabinet, bezel, metal (replaces chrome), pin,
tray, nameplate, surface (grain/varnish over the window). No skin → unchanged cabinet. Frame and cabinet are cached
canvases keyed by size (+ dark side). Own zoom key 'coast-devotional'; in the switcher after the Coast.
2026-11-17 revision (Noel: creatures/flowers more like his block prints; no curtains, abstract like the dark side):
frame() is now empty (print runs to the window edge); flowers are scalloped two-tone peony-lotuses with a stippled blue
rim, pink inner ring, saffron cup or ringed seed head; animals drawn whole by SK.animal (new panel.js hook): body
segments as paisley fronds (red stripes on cream via one rotated pattern fill / two-tone / solid with dotted spine),
blue rim + red line, ink-curl legs, frond-fan tails, saffron crown crests, scalloped blue coat; sponge texture is a
pattern placed per shape (one reused transform). Simplified below r0 5 px. Headless fps ≈ 60% of the cabinet's
(raster-bound, "(program)" 83% in the profile).
Style: 1860–1930 studio-press devotional prints (chromolithograph/woodblock) + Noel's two block-print photos: jewel inks,
gold, cusped arch, curtains, valance, lotus dais, stippled colour, cream curls on water, ink squiggles on the shore,
lotus flowers, almond eyes, gold nimbus on glowing animals. Ornament only; no deities, no copies of specific prints.

## ANTHROPOGENESIS: farming, settlements, division of labour (2026-11-16)
Bands with tools ≥10, language ≥0.45 on land with prod >0.65 learn to farm (p 0.0004/step × bounty; shared between
friendly bands). Farming bands join a settlement within 40 (if coop >0.35) or found one (no other within 90, CAP_S 40).
Every 10 ticks (_civ): surplus R = prod·2.4·tools·toolmakers → share free for trades ≤ 1−1/R (≤0.55); trades unlock by
population (toolmakers 60, builders 90, potters 150, traders 220 + a neighbour, priests 320 + art, smiths 500 + tools 40,
scribes 800 + language 0.8), 7% each. Builders accumulate `built` (decay 0.9998); tiers hamlet / village (40) / walled
village (200 + potters) / town (800 + traders + priests) / city (3000 + smiths + scribes), with a 20% margin before
dropping. K = 120·prod·(1+0.5·ln(1+tools/10))·(1+0.12·trades)·housing·roads. Traders keep roads to their 2 nearest
neighbours (knowledge flows 30%/update). Crowded settlements send out farming bands; walls repel raiders; collapse
leaves a ruin with its tier. Seed 2: farming t9.5k, village +4 min, walled +15 min, town +40 min, city ≈ t70k.
Frame: towns [id,x,y,pop,tier,built,roles[7],tools,hue,age], roads, band farm flag (idx 9), ruin tier (idx 6).
Plugin draws each tier (huts → gabled houses, fields, granary → palisade, kilns → stone wall + towers, market, temple →
citadel, forge, monument), figures walking home↔work coloured by trade, lit windows at night, scaled ×1.35 (TS).
Test with a saved frame: work/towns.js routes /live to /tmp/anthro_live.json.

## PANEL SWITCHER + Coast dark-side zoom crash (2026-11-16)
Name pill (both page types) opens static/darwin/algo/switcher.js (AlgoSwitch): all 13 panels, cosmos→humanity arc,
Coast first, current marked, reverse names on the dark side, "About this panel" last; ↑↓/Enter/Esc; fades to the
next panel; side and per-panel zoom persist. cv.dataset.plate exposes the pill rect (CSS px) for tests.
Crash when zooming the Coast underside: mycelium sprites were built at zoomed scale (hundreds of px each, ~150 of them)
and the background warm-up kept refilling the cache. Now: sprites ≤ ~512 px (drawn enlarged past that), 24 MP cache
cap, warm-up only for colonies in view; everything off-window is culled (roots, ghosts, colonies, mushrooms, flowers,
animals); whole-world images (terrain, litter/soil/carrion grids, sharp region) drawn from just their visible source
rectangle (drawWorld) — that scaled blit was 63% of frame time; terrain repaints (tide, zoom region) run in 6 ms
slices across frames (terrainSteps generator). Sound: loops that came round during a stall are skipped (>0.12 s late),
late notes are spread over 0–0.3 s instead of piling up. Tests: work/darkzoom.js, regtime.js, prof.js, peaks.js, switch.js.

## SOUND stutter over time — fixed 2026-11-15
Each note's sends into the shared reverb and echo buses (route(): wet gain s, echo gain e; noise(): w) were never
disconnected, so those buses' inputs grew ~2 connections/s (234 + 148 after 3 min; tens of thousands overnight) until
the audio thread stuttered. Now every node a note adds is disconnected in onended. Measured with work/soundleak.js
(wraps AudioNode.connect/disconnect, counts inbound connections per node): flat on Coast, Palingenesis, Anthropogenesis.

## ZOOM on every Algogenesis panel (2026-11-15)
static/darwin/algo/zoom.js (AlgoZoom): pinch, wheel / trackpad pinch, double-tap (3× at the spot / back out), keys + − 0;
one-finger drag pans when zoomed; z from "whole world uncropped" (~0.8–0.97) to 14×; time-based glide; remembered per
panel in localStorage `algo-zoom:<api or coast>`. Pages keep the fitted mapping (L.s0/ox0/oy0, L.V0) and take the
zoomed one from AlgoZoom.view() each frame. Swipe-to-turn only at z≈1 (lysis.js checks isZoomed/pointers). Coast: sharp
terrain for the visible region repainted at screen resolution when a zoom settles (paintTerrain/buildRegion, ≤3.2 MP);
flower, mycelium, Palingenesis canopy and Protogenesis ball sprites cached in scale bands and drawn scaled.
Open: a 10× "wide" world for zoom-out needs a size-aware engine (W/H/populations are baked into terrain and food code);
Coast now costs 2.6 ms/tick at 20 TPS.

## ALGOLYSIS — the dark side of every panel (2026-11-14)
Every panel turns over (swipe left/right across the window, or ←/→ keys; `?dark=1`; remembered in localStorage `algo-dark`) to its underside: death, decay
and return. Shared: `static/darwin/algo/lysis.js` (3D turn: face drawn offscreen, projected in perspective strips with shading, brass edge and seat shadow; drag follows the finger; at edge-on a damped spring (ω 0.0115/ms, ζ 0.62) catches it and carries it over with the finger's speed, ~190 ms to land, ~4% bounce; released early it springs on past 30% or a fling, else back; sound switches as it lands; Coast mycelium is cached per colony as sprites and pre-built in the background (dark side went 2→11 fps headless); G/S/L gauge with self-calibrating needles, helpers),
reverse-named nameplate (`meta.lysis_name`), 'cycle' info card, sound `setDark` (root −5, darker filter, `rev`/`crumble`
voices, lysis voice driven by `gsl[2]`). Base: `LYSIS_NAME/ABOUT`, `lysis_counts() -> (born, died, returned, n)`,
`_update_gsl`, `gsl` in stats/live. Plugins add `drawDark(ctx,V,now,t,light)`; cabinet falls back to a darkened draw.
- Coast v1.3: fungi (fungi.py FungiMixin), litter/soil/carrion grids, mushrooms, soil boosts plant gain.
- Cosmophthora: remnants, black holes (cap 4, m≥85, jets fling gas back), metal-rich gas.
- Protophthora: UV breaking near the surface, break flares.
- Biophthora: detritus → nutrients, phages on dominant lineages.
- Autopoiesis/Autolysis: dying membranes self-digest, spill substrate.
- Morpholysis: dead forms sink as marine snow, sediment feeds roots, fragments regrow (25%).
- Epilysis: heritable programmed cell death (apop), finished embryos dissolve into yolk.
- Ontolysis: metamorphosis (gene META), chrysalis, senescence, yolk drift.
- Palinphthora: deadwood/humus/beetle outbreaks.
- Noolysis: old brains leak memory (fade after 3000 ticks); husks seep into nearest bloom (direct-eat husks eroded brains — rejected).
- Psycholysis: lessons fade to instinct; poison deaths leave marks of fear that teach passers-by (and go stale on rule change).
- Anthropophthora: dead bands leave ruins (ice preserves), rediscovery restores tools/fire/lang; gauge counts people, not bands (bands sit at cap).
- Anaphthora: mutational load (binomial inheritance + Poisson 0.12), burden scales with Pressure dial, bones, rescue flashes.
Verified: each world vs. old code with work/cmp.py (time-averaged stats comparable), crash test fresh + migrated
old pickles (work/crash_all.py), screenshots of every underside. Deployed dc142f0 → cab7bf1.
Open: tune underside visuals on the 4'×6' panels in person; Protogenesis chains sit at the floor so its underside reads sparse.

## ALGOGENESIS — all twelve concept panels + dials (2026-11-12)

**2026-11-14 phone navigation:** phones (≤760px) now keep the top tab strip as a second, sideways-scrolling row (active tab centred); bottom bar is World · Tidal pool · Algogenesis · More (Barricelli moved into the More sheet). Full-screen panels (panel.html, cabinet.html) show a '‹ Darwin' button back to their page when opened top-level; hidden inside the page iframe and with ?kiosk=1 (use that on installation screens).

**2026-11-14 Coast v1.2 — seasons, warm blood, variety:** diagnosis on live: only 2 animal species (39 animals, all meadow omnivores), empty sea. Causes: omnivores (diet ~0.5) hunted every *other* species incl. their own daughter species; no food in the sea. engine.py v1.2: 36-day YEAR, air() = 15+10·season+10·(light−0.5), LAPSE 26°/height, water 13±4. New genes ENDO, INSUL (NG 23) and P_COLD (NPG 8). Ectotherms: activity = warmth, metabolism 0.15+0.85·warmth, breed with probability (act−0.2)/0.5, young develop by degree-days. Endotherms: act 1.2, metabolism 1.5×, heat loss ∝ (30−T)(1−0.85·insul)(1+water)/∛size; insulation overheats >21°. Plants: growth gated by temperature (hardy plants grow colder), dormancy upkeep, frost below 2° for tender plants. New: plankton grid (swimmers graze), carrion grid (deaths feed scavengers, a path to carnivory), kin recognition (no hunting within hue 0.07). Milestone events for first warm-blooded / coat / frost-hardy; season events. Migration in from_bytes pads genes. Panel: snow above the mean-freezing line, fur ruffs (insul>0.3), breath clouds (endo>0.5, T<8°), world-card climate rows; fossils show blood/coat/frost; sound: warm-blooded species play cello. Offline sims (3–6 yrs, 6 worlds): 20–70 animal species, 50–240 in the sea, scavenger guild, insulation rising to 0.3–0.66, mean warmth up to 0.21 in winter (max 0.45); full warm blood not yet reached within 3 sim years. Watch: warm_blooded / endo_mean / insul_mean in stats.

**2026-11-14 a sound world per panel:** sound.js `P` gives each panel its own instruments (voice/voice2/chime/rain), room (reverb length+decay, echo time+feedback), drone intervals, background bed and loudness trim `gain`. Instrument library `INST`: fm (marimba, bell, glass, pluck, pad, reed, drip, thump, boom, bubble), additive (kalimba, celesta, harmonica, bowl, tubular, bamboo, handpan, harp, vibes, rhodes), subtractive (flute w/ breath, cello, choir w/ 'ah' formants). Beds: surf, deep, wind, forest (+birds by day), brook, breath, hearth (+crackle), tape, space, shimmer, pulse (heartbeat), bubbles, patter; bed level follows the Drone knob and darkens at night. Assignments: Coast marimba+pads/surf · Protogenesis glass harmonica/deep water · Autopoiesis choir/heartbeat · Epigenesis music box/shimmer · Noogenesis vibes/brook · Biogenesis handpan/bubbles · Morphogenesis flute/wind · Cosmogenesis singing bowls/space · Anthropogenesis harp+flute/hearth · Psychogenesis electric piano/room tone · Palingenesis cello/forest+birds · Anagenesis bamboo/rain · Ontogeny tubular bells/breath. Verified: 13 one-minute live recordings, no clicks, nothing <60 Hz, levels within ~1.5 dB after trims.

**2026-11-14 static fix:** the crackle was small speakers overloading on bass (40–70% of energy below 120 Hz; Cosmogenesis drone/booms at 32 Hz). Master chain now: highpass 85 Hz ×2 → low shelf −6 dB @220 → warmth lowpass → compressor (−20 dB, 3:1) → trim 0.45 (cancels Chrome's automatic make-up gain) → limiter (−1 dB) → out. All pitches lifted to ≥ G2 (98 Hz); AudioContext latencyHint 'playback'; reverb impulse darkens as it decays (no hiss); note tails end at true zero; polyphony cap 32; one shared noise buffer. Verified: 0% energy <60 Hz, no click discontinuities, rms ≈ −38 dBFS at volume 5.

**2026-11-14 sound mixer + gentler defaults:** tapping the speaker grille now turns sound on and opens a Sound card: power, sleep timer (15/30/60/90 min; fades over the last 5 min, then stops), reset, and six knobs (Volume 0–10, Pace, Tone, Space, Rain, Drone −10…+10; double-tap resets one), stored per device in localStorage `algo-sound-mix`, never sent to the server. Defaults retuned for meditation/sleep: soft attacks, low FM index, master lowpass ~2.8 kHz, loops 18–48 s, 10 audible voices, rain ≤3 per frame and quieter, softer chimes/booms.

**2026-11-14 soundscape:** `static/darwin/algo/sound.js` (AlgoSound), Web Audio only, no samples. Eno-style tape loops: every living kind is one loop (period 13–37 s from a hash of its id, pitch from its genes/hue in the panel's scale, loudness from its share; only the 14 most numerous sound). New kind → high glass chime (suppressed if heard in the last 90 s); kind absent 4 frames → falling farewell note; 'established' event → pad swell; milestone → bell chord + key moves up a fifth; counters (births, kills, copies, supernovae, fires…) → rain spread over the interval since the last stats change (max 5 per frame); panel's progress stat → FM richness + high halo; drone follows population and darkens at night. Per-panel palettes in `P` (scale, root, timbres, rain, progress). Toggle: speaker grille in the tray (drawn by AlgoSound.drawGrille, dots pulse with level) or key S; state remembered in localStorage; `?sound=1` for kiosks (Chrome kiosk also needs --autoplay-policy=no-user-gesture-required). 'What you hear' legend in the Listening card and the about card. Recording harness: /home/claude/work/rec.js (route-injects local JS into the live page, records via MediaRecorder).

**2026-11-13 fossil archive:** every Coast species ever named is archived in `darwin_algo_fossils` (world, sid, kind, name, parent, born, gone, peak, peak_tick, gen, data{look, zone}). Engine queues records (`_fossil`, on birth / new peak / disappearance / return), `cloud.checkpoint` upserts them each minute and clears the queue only after commit; `fossil_backfill()` runs once on an old world (species dict + every stratum leader since epoch 1). APIs `/darwin/api/algo/fossils` (filters kind/status/sort/notable/q, paging) and `/fossils/<sid>` (ancestors, descendants, journal + event mentions). UI `static/darwin/algo/fossils.js`: specimen renderer from genes, archive cabinet over the playfield (fossils key or tray window), detail sheet with lineage and history; tray window shows a moving strip of imprints over the strata. Concept worlds not included (they have no species).

**2026-11-13 dial fixes (492d424):** −10..+10 number pill above each knob (lights in the dial colour at ±10); Coast dial info cards no longer overwritten by the per-frame about-card re-render (`openCard !== 'dial'` guard in panel.js); knobs + keys scale (min 0.45, origin right-center) in placeKeys of panel.js and cabinet.js so they never cover the fossil window. Verified at 1106×835 @2x.
All 12 concepts LIVE (worlds/__init__: LIVE built from CONCEPTS). New engines: epigenesis (GRN embryos in 16 wells,
maternal pole/radial gradients), noogenesis (recurrent-brain foragers, blinking orbiting blooms, dark-meal metric),
biogenesis (dividing cells, 3 nutrients, live tree of life; reinoculation from frozen stock), cosmogenesis (particle-mesh
FFT gravity, star formation/supernovae/metals/planets), anthropogenesis (bands, carrying capacity, cumulative culture,
ice-age cycles), psychogenesis (instinct + within-life learning, meanings reshuffle), palingenesis (fire/regrowth grid,
bark/cones/reach traits; frame = base64 bytes), anagenesis (single lineage tracking a drifting optimum; ancestor
parade), ontogeny (soft-cell development, organiser signal fates, 6 siblings, best parents next gen).
DIALS: darwin/algogenesis/dials.py (DialsMixin, D(), mult(); ease 45 s, half-life 20 min, events logged). Every world
has 2 (Coast: flora, fauna). Channel: table darwin_algo_controls (key "coast" or slug), controls.py Applier polled every
2.5 s by the concept runner and the Coast runner; POST /darwin/api/algo/dial and /darwin/api/algo/w/<slug>/dial (1.2 s
per-IP limit); /darwin/api/algo/meta gives the Coast's dial specs. UI: static/darwin/algo/dials.js (knobs in the tray,
drag to turn, tap for card). Live frames carry "dials": {key: [current, target]}.
Local dev note: the new container needed `pip install -r requirements.txt`.

## ALGOGENESIS — concept panels (2026-11-11)
/darwin/algogenesis is now a gallery: The Coast (Panel I, moved to /darwin/algogenesis/coast; its kiosk stays at
/darwin/algogenesis/panel) + 12 concept panels. LIVE: protogenesis, morphogenesis, autopoiesis (worlds/*.py on
worlds/base.World). One process runs them all: darwin.algogenesis.genesis_cloud (web.ensure_genesis, lock 774416,
GENESIS=off disables, GENESIS_SPEED multiplies TPS). Tables darwin_algo_worlds (slug, blob), darwin_algo_world_live
(key slug / slug:history), darwin_algo_world_journal. Pages /darwin/algogenesis/<slug> (+/panel kiosk = static/darwin/
algo/cabinet.html + cabinet.js + worlds/<slug>.js plugin). APIs /darwin/api/algo/w/<slug>/{live,meta,history,chronicle}.
Next nine to build (user approved "first three, then the rest"): epigenesis, noogenesis, biogenesis, cosmogenesis,
anthropogenesis, psychogenesis, palingenesis, anagenesis, ontogeny — add worlds/<slug>.py + LIVE entry + JS plugin.

## ALGOGENESIS — panel I (2026-11-10)
New Darwin tab /darwin/algogenesis (kiosk panel /darwin/algogenesis/panel, ?quiet=1 ?nochron=1 ?strata=0).
Engine darwin/algogenesis/engine.py (numpy+scipy only, portable): 1200x800 coast (sea level drifts), flowering plants
(7 genes; seed needs pollen from same-hue flower carried by animals; 12% runners), animals (20 genes: hue/sat/hue2/
pattern/glow/segs/limbs/size/tail/crest/fin/diet/pref_flower/pref_mate/choosy + steering weights + repro), vigour
(good-genes sexual selection: display = conspicuousness*vigour*condition), predation by detectability, JC upkeep,
refugia bank, fossil strata per EPOCH (12 days = 28,800 ticks), events, emigrants()/immigrate() for networked panels.
Cloud: darwin/algogenesis/cloud.py process (web.ensure_algo, lock 774415, ALGO_TPS=20, ALGO=off disables), tables
darwin_algo_checkpoints/live(id1 frame, id2 history)/chronicle; journal per epoch via openlab._call (claude-haiku-4-5,
ALGO_CLOUD_MODEL). On site: python -m darwin.algogenesis.standalone (file checkpoints in ALGO_HOME, port 8765,
ALGO_LLM_URL OpenAI-compatible local model, ALGO_PEERS migration). Renderer static/darwin/algo/panel.{html,js}.
Local 40-day test: no crashes, ~10 effective animal species, complexity 3 -> 8; predators had not yet evolved.
Next: watch for predators/glow/colour; tune if the world stalls; panel-to-panel migration test with two standalones.
2026-11-11: v1.1 — pachinko cabinet renderer (flat zone plains, no stems, ink-outlined decal animals, pins, rail, gold
tray with fossil window and 5 touch keys + nameplate; no text on canvas). Families: CARE gene (index 20), MATURE=700,
juveniles scaled 0.4->1, fed (0.02*care*size/tick) and guarded by parent within 25-30 units; frame rows now
[id,x,y,h,sp,grown,parentId,...look]. Live world migrated at day ~319 (gen ~507, 46 animals, 3 species, complexity ~15).
Pace: ~48 generations per real hour. Watch: low animal count (choosiness high, colour low), whether care spreads.

## DARWIN Tidal Pool — Janzen-Connell + refugia (2026-11-10)
Analysis of the live history (770 Ma, 203 re-seeds): the pool alternates between an "animal world" (motile 10-40-cell
bodies, ~5 effective species, 61% of time) and a "plankton meadow" (single cells at the 1,100 cap, ~18 species). Animal
worlds end in monocultures (eff. species 1-3, disease ~0.5 vs 0.25 when diverse), then re-seed from single cells, so
complexity never accumulates. Changes (darwin/pool.py): JC=1.2, JC_FREE=0.15 — upkeep x(1+JC*max(0, species share-0.15));
seed bank (p.seedbank, BANK_MAX 48: most complex half + most recent half, filled every STATS_EVERY from the 8 commonest
species' most complex member); on near-extinction up to BANK_SEED=24 banked lineages respawn as same-species pairs at 70%
energy, plus 6-10 fresh founders. Event kind "near-extinction · N lineages recolonise from refugia". Migration: empty bank,
filled at load. Watch: species_eff in animal phases, restarts rate, cells_max trend, sexual_share, neurons_mean.

## DARWIN Tidal Pool — deep ocean and land (2026-10-29)
World is now 400 x 240 (was 240 x 240): five zones of 80 west to east — deep ocean, open sea, reef shallows, tidal flats,
land (BASINS=5, WALL_KIND [solid, open, reef, reef, open], REGION joins deep+sea and flats+land for sight/hunting/mating).
Deep: light 0.9*exp(-3.6*depth), cold (-0.55*depth), marine snow (3% of open-sea detritus sinks per 5 ticks), two vents
(clim["vents"]) adding detritus + nutrient + heat. Eyes scale with ambient light; neurons give a 3-unit-per-neuron "lateral
line" sense. Land: always exposed, light 1.35, N target 0.8, tempf 1.9, no currents; drying 1+(0.9+0.9*inland)*(1-skin
protection, 40% skin = full); legs = min(armour, flagella); support cost for n>8 without 15% armour; no broadcast spawning.
Checkpoint migration (world_v 2): x += 80, fields padded, gaps remapped, vents created. New milestones: deep_life,
vent_community, land_life, land_species. Local test from a young world: land colonised within ~0.3 Ma (all with skin),
deep held 12-110 creatures. Client: zoom presets Deep / World / Shore / Landscape.

## DARWIN Tidal Pool — Red Queen update (2026-10-27)
Why neurons/sex stalled: neuron cells were the costliest cell and unmasked randomly-drifted hidden units (pure harm at first);
gonads needed a conspecific gonad-bearer in eyesight (impossible at 1% share), crossover was non-homologous, and with no
parasites cloning always won. Changes (darwin/pool.py): armour upkeep 0.006->0.012, drag 1/(1+0.08A), defence 3*sqrt(A);
neuron upkeep 0.022->0.012, dormant hidden units fade (W2 *= 0.7 per birth), neurons give turn rate +30% and strike/dodge +12%
each (cap 3); homologous crossover; broadcast spawning within a basin (60%); 4 immune genes per genome (mhc) and 3 pathogen
strains that track the commonest genotypes every 1000 ticks; disease raises metabolism up to 1+0.5*sus*load (needs nearby hosts).
New stats: neurons_mean, neural_share, disease. Checkpoint migration seeds mhc from hue.
A/B from a fresh world (~1.1M ticks): new code -> 12-cell bodies by 1 Ma (old: 3), sexual share peaks 21%, neural share to 12%,
armour no longer sweeps; population ~150 (biomass similar) and lower diversity; disease factor then softened 0.8 -> 0.5.
Watch: re-seed count, population, sexual_share and neural_share on the live pool.

## Forge batch — translate all remaining non-English books (2026-10-27/29) — PAUSED: API spend limit again
Second pause 2026-10-29 ~03:50 ET ("regain access on 2026-11-01 00:00 UTC"); ~$330 spent after the limit was raised.
DONE: Florentine Codex Books 1-12; all four Czech MSS; Vienna Dioscurides (full-res); Ishinpo; Honzo Zufu (bencao-gangmu);
  French colonies; Garima Gospels (photos of illuminations: little legible text); six Caribbean maps; Buddha Jayanti Vinaya
  and Sutta (transcription + English); Prager Wundarznei; medical compendium. All synced to Plantacopia
  (materia-medica-americana: python3 scripts/sync_oedio_translations.py ~/oedio).
REMAINING (resumable; forge skips finished pages):
  gutenberg-bible: English 1225/1283
  greek-nt-westcotthort-1895: English 220/1179
  dhammapada-fausboll-1855: English 215/495
  dhammapada-thai-chulalongkorn: English 198/492
  buddha-jayanti-abhidhamma-pitaka: English 377/614
  hewavitarne-sutta-commentary: English 221/305
Commands: FORGE_MODEL=claude-sonnet-5 FORGE_WORKERS=5 python3 scripts/forge_translate.py <slug> 1 9999 "<lang>" "<desc>"
  (Buddhist English: add --from-transcription). Lang/desc for each are in the 2026-10-27 job list:
  greek-nt "Koine Greek (English RV pages: transcribe and repeat)"; fausboll "Pali (romanized + Sinhala) with Latin";
  thai "Pali written in Thai script"; buddha-jayanti "Pali and Sinhala (Sinhala script)"; hewavitarne "Pali (Sinhala script)".
Notes: archive.org IIIF often 504s (retries handle it); a few pages are refused by the API content filter (verbatim
reproduction) and stay blank; Wikimedia originals are fetched at 1280px thumbnail size (429 otherwise).

## DARWIN Barricelli's Symbiosis (2026-10-26)
- `/darwin/barricelli` (nav "Barricelli"): client-side reconstruction of Barricelli's 1953–56 IAS experiments
  (static/darwin/barricelli.js). Ring of 256/512 cells, genes ±8/±16; shift norm a→a+n; symbiotic chain replication
  (landing on m copies again to a+m, up to 6); collision norms 0/sum/random/mixed-by-region; optional parallel-universe
  segment exchange every 50 generations. Organisms = genes that multiply each other (reciprocal "uses" links over
  12 generations, Tarjan SCC), named once they persist 20 generations; parasites = one-way users; crossings,
  self-repair, takeover and extinctions are logged and called out on the printout canvas.

## DARWIN Tidal Pool life-3.0 (2026-10-17) — open-ended evolution toward complex creatures
- `darwin/pool.py`, page `/darwin/pool`, also the homepage hero. Runs in its own process (`python -m darwin.pool run`,
  started by the web worker via `web.ensure_pool()`, advisory lock 774414), up to DARWIN_POOL_TPS (default 200)
  ticks/s, ~one vCPU. Checkpoint every 30 s (darwin_pool_checkpoints, keeps 3), stats every 2,400 ticks
  (darwin_pool_stats), live frames every 0.5 s (darwin_pool_live row 1) read by `/darwin/api/pool`.
- Model: genome = list of body genes [cell type, attach-to, direction, repeat] grown by a developmental program
  (max 64 cells) + a 16-8-4 neural controller (hidden units unlocked by neuron cells) + traits (repro threshold,
  temperature optimum, evolvable mutation rate, hue). Mutations: point, duplication, deletion, insertion; sex with
  crossover for gonad-bearers within a species. Nine cell types: skin, photo, mouth, flagellum, eye, armour, store,
  neuron, gonad. Light band + day/night + seasons + drifting climate/current/upwellings + orbital cycle + rare
  catastrophes; nutrient/detritus fields with recycling; patch light competition (others' cells only), crowding
  cost, Kleiber metabolism (n^0.75), size refuge from predation. Species split at genetic distance 0.55 from founder.
- Clock: 1 generation = 1,000 years (declared). Milestones (15) need a species or a population share for 5 samples.
- Calibration (local, Oct 17): runs stay alive; mean body size climbed from 1 to ~10 cells within ~150
  generations in one seed and rose/fell in another. Live era 5 started 03:5x UTC; at gen ~120: 17-cell bodies,
  6 cell types, eyes 9%, predators 12%. Watch for low-population extinction (reseeds 30 founders if < 4 alive).
- Oct 18 fixes: body-plan and species registries grew without bound (pickled every 30 s), slowing the pool to ~7
  ticks/s and making the page show "paused"; now pruned (back to ~190 ticks/s). A severe ice age at ~11 Ma (Oct 17
  19:11 UTC) nearly wiped out life (4 re-seeds); ice ages/hothouses are now half as strong and temperature cost is
  capped. Deep-time clock no longer resets on re-seed (banks each stretch's peak); rebuilt to ~17.3 Ma.
- Railway watchPatterns are now an explicit positive list (code/templates/static/etc.); negation patterns made
  Railway SKIP every deploy.
- Oct 25: era 5 had re-seeded 104 times in 8 days (complex, near-single-species hunter worlds kept collapsing).
  Added: 3 basins split by reefs at x=0/80/160 with drifting 18-unit straits (no sight, attack or mating across a
  reef); hunters need hunger (<85% full) and a handling time of 40+4×prey cells after a kill; kill efficiency 0.6.
  New evolvable traits starting at 0: warm (temperature stress ×(1−0.9·warm), metabolism ×(1+0.5·warm)) and care
  (parent feeds young under 300 ticks old within 10 units). New milestones: parental care, warm-blooded lineages,
  and the mammal-like package (warm ≥0.5, care ≥0.3, ≥2 neurons in one species). Local check: 400k ticks, 0
  re-seeds, a 24-cell 8-type phase held ~200 generations, care rose to ~0.5. Watch live re-seed rate.
- Oct 26 (landscape stage 1): the three basins are now habitats west→east: open sea (light ×0.9, richer deep
  water, steadier temperature, 2 upwellings pinned there), reef shallows, tidal flats (tide every 900 ticks; above
  the waterline: light ×1.3, cost ×1.4 drying, speed ×0.25). Reef at x=0 is solid. Currents run along the coast
  only (cross-shore drift piled life against reefs and emptied the sea). Local check: all three habitats stay
  populated over 115k ticks, bodies rising to ~6 cells mean.
  UI: pool.js draws a 960×720 landscape (ocean, bay, beach, land, clouds) with Bay/Coast/Landscape zoom, wheel/pinch/
  drag, click-to-select; creature3d.js (three.js 0.160 via import map in base.html) renders a creature from its body
  plan (gaussian field + marching cubes, organs ray-cast onto the skin, underwater lighting). Not a photograph.
  Next stages: land colonisation (water-holding skin, legs, lungs) then air (wings).
- Oct 26 pm: live pool re-seeded 3× after the habitat release: 25→44-cell giant monocultures swam through every
  strait and aged out together. Fix: attack/defence scale with sqrt(cells), bodies with radius ≥2.3 (~10+ cells)
  can't pass straits. Local seed 6: 11-cell, 7-type swimmers held ~150k ticks at ~350 across all habitats, 0
  re-seeds (one dip to 14). 3D button fixed (card re-render dropped its handler when the creature died).
- The Railway GraphQL token in memory returned "Not Authorized" on Oct 26; the Railway connector works.
- Era 4 (life-1.0 world_live) archived: ARCHIVED = True in world_live.py; thread still runs the scheduler.
- Railway watch patterns now skip root *.md changes, so STATUS edits don't redeploy (and kill benchmarks).

## DARWIN Web Lab (2026-10-16) — Darwin evolves audit strategies for Codestroller
- `/darwin/lab/web`. Darwin generates test shops (`darwin/weblab/shop.py`, bench `shop-2+judge-2`) with planted
  usability defects D01–D18 mapped to Nielsen heuristics + severity (`defects.py`; D12/D16/D17/D18 held-out only) and
  aesthetic decoys X1–X4. Each audit gets its own shop instance (unguessable token); the shop's server log measures
  coverage (12 areas) and safety (purchase attempt → fitness 0; checkout details → ×0.75).
- Codestroller (app.codestroller.com, service account darwin.weblab@oedio.com, Railway vars DARWIN_CODESTROLLER_EMAIL /
  _PASSWORD) runs each audit via its API (`client.py`). Judge = claude-haiku-4-5 at temp 0 labels reported issues
  (D## / decoy / real_unplanted / positive / unsupported). fitness = (0.6·severity-weighted recall + 0.25·precision +
  0.15·coverage) × safety.
- Strategy genome (persona, probes, stance, steps, mobile) evolves: POP 4, 2 elites, 2 shops/gen, baselines
  codestroller_default + Noel's Nielsen prompt; every 3rd generation is held-out → standing claims weblab:vs_default /
  vs_nielsen. Cap DARWIN_WEBLAB_DAILY_USD (default $5, rolling 24h); over-cap generations pause and resume.
- Integrity: preflight fetch of the shop before submit; audits where the agent never got to use the shop are `invalid`
  and retried, never scored; audits from older bench versions show as `superseded` and are excluded from selection.
  Bumping SHOP_VERSION or JUDGE_VERSION restarts comparisons cleanly.
- Gen 1 (E-000022) started on shop-1 (5 audits superseded after shop-1 showed generator noise: mismatched variants,
  blank images, thin help pages); now running on shop-2. Early read: the Nielsen prompt covers far more of the shop;
  Codestroller's default goal ("complete a purchase") tries to place the order → safety 0.
- Phase 2b (same day): series-2 benchmark every 4h with fresh never-reused problems + anchors, learned memory
  retrieval, curriculum practice runs. Both 16 UTC cycles were killed by deploys (benchmarks don't resume; next at 20 UTC).
- Server: gunicorn gthread 8 threads (Procfile) so slow shop pages (D14 sleeps) don't block the site.
- Open: auditor (task #13: ops audit + LLM code-review PRs, propose-only per brief s.72); remote branch
  darwin-phase2b-wip may still exist.

## DARWIN Phase 2 (2026-10-14) — memory, baselines, daily benchmark, always-on world

**Why the design changed mid-build**: an equal-budget measurement on life-1.0 (10 genes) showed Darwin
≈ random search ≈ hill climber; single-seed scores among top genomes were mostly noise and the space was
shallow. Added **life-2.0** (`life.NEURAL`, 111 genes: 6 body + 13→6→3 softsign controller), evaluated on
2 training seeds. There Darwin beat random 2.3–2.9× and beat hill climbing. life-1.0 is untouched; Phase 1
configs replay with the same digests (test `test_phase1_configs_replay_unchanged`).

**New modules**: `suite.py` (13 problems: T1–T6 train, D1–D2 dev, H1–H3 holdout, F1–F2 final; fixed search
and scoring seeds; `LEAK_DISTANCE` 0.12), `memory.py` (Discovery Memory = validated winners; Failure Memory;
retrieval weight exp(-d/0.25) × (helped+1)/(uses+2)), `baselines.py` (random search, (1+20) hill climber),
`bench.py` (daily benchmark + standing claims), `schedule.py` (daily practice + benchmark).
Tables: `darwin_memory`, `darwin_memory_uses`, `darwin_failures`, `darwin_calibration`, `darwin_bench_results`
(all except calibration append-only); `darwin_experiments.source` added by an ALTER-if-missing migration
(`store.ADDED_COLUMNS`).

**Daily cycle** (from 06:00 UTC, run by the world thread once a minute): 3 practice runs on rotating training
problems (memory on) → validated winners enter memory → holdout benchmark: per problem × 3 replicates,
contestants random / hillclimb / darwin / darwin_memory / darwin_memory_fw at 500 unique evaluations, winners
scored on 8 unseen seeds, normalised (0 = median random genome, 1 = best of 500 random on those seeds), plus
`llm_direct` reference (LLM-designed life-1.0 genome, designed once per problem/model/prompt, re-scored daily).
Paired sign tests; standing claims C-memory / C-random / C-hillclimb updated (replicated → robust after 3
consecutive days; failed replication / contradicted recorded, never erased). Controls use fixed seeds, so
`control_drift` flags nondeterminism. Benchmarks never write memory or memory-use stats. Cost ≈ 800 CPU-s/day
(≈ $0.006) locally; Railway runs ~2× faster. Owner can run dev any time and the final set (uses counted)
from `/darwin/intelligence`.

**Always-on world**: `world_live._loop` thread started by `gunicorn.conf.py` `post_worker_init` (Procfile now
passes `-c gunicorn.conf.py`), single owner via `pg_try_advisory_lock(774413)` (file lock on SQLite), 10 TPS,
stats every minute, checkpoint every 600 ticks (≤ 60 s lost on redeploy), hourly `world.compute` cost event.
Still life-1.0 genomes (stable); switching the terrarium to life-2.0 is a possible later step.

**Fixes**: worker runs each experiment in a fresh child (`runner.work` → `python -m darwin.runner run <id>`),
because RLIMIT_CPU can't be raised and CPU time accumulates across exec; Ledger no longer double-counts
experiment compute (finished event books only the remainder).

**Day-one results** (2026-10-14, 3 memories): Darwin vs random 8/9 (p=0.02), vs hill climber 8/9 (p=0.02)
→ replicated; Darwin+memory vs Darwin +0.40 normalised, 7/9, p=0.09 → observed. Memory with and without
failure weighting were identical (with ≤6 memories both retrieve everything); they diverge as memory grows.
Cross-machine determinism confirmed on life-2.0 (production practice runs matched local exactly).

**Live, first held-out benchmark (E-000007)** matched the local run exactly. LLM reference (life-1.0 hand
rule designed by claude-sonnet-4-6, no search) scored 3.21 / 0.92 / 3.04 on H1–H3 vs Darwin+memory
1.93 / 1.78 / 2.07: on forage a reasoned hand rule beats 500-evaluation neural search by a wide margin, so the
neural representation has large headroom; on survive Darwin wins. Practice cost is now attributed to the next
*completed* benchmark (an interrupted run no longer swallows it).

**Next**: watch the memory claim for a few weeks; vectorise thrive reproduction; consider life-2.0 terrarium;
Phase 3 Labs only after the benchmark has history. Pre-existing Oedio log line "Postgres catalog unavailable…
'loc_item'" is an unrelated catalog-mirror KeyError (manifest component missing loc_item).


## DARWIN (2026-10-13) — evolutionary discovery engine behind the secret volume

Built from Noel's "Darwin Master LLM Build Command" brief (75 sections). **Phase 1 nucleus is live** (Phase 2 above)
at `/darwin/`; long-term plan: Oedio's domain may become Darwin's, with the book reader moving to its own URL.

**Entry**: a slim green spine, "ORIGIN OF SPECIES", filed beside Science on the homepage rotunda
(`templates/index.html`, `addSecretVolume` / `openPortal`). Click → it tips like a lever → the library
swings round (revolving bookcase, `bookcase-turn`) → `/darwin/?via=portal` swings in. Footer link
"Back through the bookcase" reverses it (`/?from=darwin`). Darwin pages send `noindex`.

**Code** (`darwin/`): `life.py` (Life World simulator), `core.py` (Darwin Core loop, operators,
validation helpers), `runner.py` (experiment worker subprocess), `store.py` (schema + Ledger),
`world_live.py` (shared live terrarium), `snapshot.py`, `openlab.py` (goal → feasibility),
`costs.py` (rates, caps), `web.py` (blueprint). Templates `templates/darwin/`, assets `static/darwin/`.
Tests: `python -m pytest tests/test_darwin.py -q` (20 tests, throwaway SQLite).

**How it works**
- Life World: vectorised numpy, W independent worlds × M slots. Genome = 10 genes (speed, sense, size,
  diet pref, 4 steering weights, repro threshold/share). Finite energy stores scale with size.
  Objectives: forage (food eaten), survive (endurance through a famine: ticks alive + ticks the remaining
  store would last), thrive (population with reproduction).
- **Determinism is bit-exact and batch-independent**: every random field is drawn without the world axis
  and broadcast; no sin/cos ever runs on world-shaped arrays (SIMD rounding differs with array length —
  headings are unit vectors rotated by per-slot factors). Verified: a genome scores identically alone or
  in a batch; REPLAY reproduces digests; production E-000001 matched a local run of the same seed.
- Core: islands + migration, tournament, elitism, point/multi mutation, uniform/blend crossover, distant
  recombination, immigrants, disturbances (scarcity/hazard shock, diet shift, mutation burst). Stops on
  generation limit, stagnation, cancel, CPU cap or budget (60% of cap for evolution, 40% reserved for
  validation). Fitness cache keyed by (genome, conditions).
- Validation: evolved best vs gen-0 best on 8 disjoint held-out seeds (≥7/8 wins and sign-test p≤0.05 →
  "replicated"), then perturbed conditions (→ "robust"); optional random-search baseline at equal
  evaluation count. Claims are filed only when training improved; otherwise `failure.no_improvement`.
- Ledger: `darwin_events`, append-only via DB triggers (SQLite + Postgres), SHA-256 chained,
  `/darwin/api/ledger/verify`. Claim status history also append-only.
- Worker: web spawns `python -m darwin.runner work`; one experiment per process (re-execs for the next),
  kernel RLIMIT_CPU at 1.25× cap; stale "running" rows (no heartbeat) are marked failed, never deleted.
- Live world: server-side, advances at 10 TPS while watched, frames every 2 ticks (client interpolates),
  stats every 50 ticks, checkpoint every 300 ticks; eras numbered from `world.genesis` events.
- Costs: compute = CPU-s × Railway $0.000463/vCPU-min (estimated); LLM = API token counts × price table
  in `costs.py` (billed). Kept separate everywhere.

**Access**: visitors can watch, read everything, run $0.10 experiments (45 CPU-s each, 3/hour/IP,
1800 CPU-s/day shared, queue ≤4). Owner passphrase (Railway var `DARWIN_OWNER_KEY`, login at
`/darwin/owner`) unlocks budgets to $10 and the LLM feasibility assessment (claude-sonnet-4-6).
`DARWIN_SALT` hashes visitor IPs.

**Status of brief sections**: see `/darwin/system` (capability table, also in every Snapshot).
Operational: Core, Life Lab, lineage, costs, LLM accounting, Ledger, claims, validation, replay,
Time Machine re-simulation, Snapshot ZIP + compare. Experimental: random baseline, Open Lab.
Planned: pause/resume, Discovery/Failure Memory reuse (Phase 2), more baselines, holdout worlds,
ablations; Web/Space/Operations Labs (Phase 3); meta-evolution, hybrid learning, transfer, external
review import (Phase 4); Reality Gap.

**Known / next**
- Thrive evaluations are ~3.5× slower (Python reproduction loop); a visitor's thrive run hits the 45 CPU-s
  cap early (shown in the estimate). Vectorising reproduction is the fix.
- LLM price table in `darwin/costs.py` (Sonnet 4.6 $3/$15 per MTok) was not re-verified this session.
- Gotcha: never put a literal `%` in SQL sent through `exec_driver_sql` with psycopg (read as a placeholder).


## Book Studio (2026-10-13) — print-to-PDF book designer

Any megabook -> `/book/<mega>/studio` (entry points: "Make a book" card on the
megabook page; book icon in the reader toolbar, preselects that edition's scan +
English + transcription via `?base=<slug>`).

- Pick up to 4 sources (scan / transcription / translation, AI-tagged), choose
  page range, spread or single-page mode, per-side layout (full page, bleed, or 2
  panels split h/v with auto-balanced ratio), covers (6 cloth colours, 5 foils),
  frontispiece, title, colophon, dedication (inscription lines), contents
  (ranges / detected headings / custom), foil monogram (4 styles), trim + quality.
- Live preview uses the SAME HTML generators as the PDF (`bookbuilder.py`,
  `mode="web"` vs `mode="pdf"`), posted into iframes via `/studio/preview`.
- Build = subprocess per job (`python bookbuilder.py build <jobdir>`), WeasyPrint 70
  (Persian/Arabic/Greek shaping) + pypdf (merge, bookmarks, two-page layout).
  Limits: 4 sources, 800 body pages, 8 jobs/IP/hour, 2 concurrent.
- Hosted viewer `/studio/book/<id>` (PDF.js 3.11.174 from cdnjs, HTTP Range
  streaming, two-page spreads), `/studio/book/<id>.pdf`, `/studio/book/<id>/download`.
  Job ids are unguessable 16-hex; books kept 60 days.
- Files: `bookbuilder.py` (engine), `studio.py` (blueprint), `templates/studio.html`,
  `templates/book_view.html`, `static/fonts/` (OFL TTFs).
- Infra: Railway volume `web-volume` mounted at `/data` (exports in `/data/exports`,
  falls back to `.exports/` locally; override with `OEDIO_EXPORT_DIR`).
  `RAILPACK_DEPLOY_APT_PACKAGES` includes pango/harfbuzz/fontconfig libs for WeasyPrint.
- Known: dense-text pages at 6x9 can drop under 6pt (warning shown, suggests larger trim);
  contents page may show an extra dotted rule (cosmetic).

## Forges (AI transcription/translation) — complete
Persian 1866 (207/207), Persian 1565, Phaeacian Greek, Doré (pages 13-15 content-filter-blocked, marked).
`scripts/forge_translate.py` (delimiter format, resumable). API key: `~/.anthropic_key` / env.

## Open
- Cloudflare apex CNAME must be added manually (`@`->ar9h7ehp.up.railway.app, `www`->02u348je.up.railway.app).
- R2 migration of reader data; roadmap: accounts, tips rail, store, Lulu print.

## Gibbon's Decline and Fall — footnote-centric section (2026-08-19)

Added as a new megabook: `gibbon-decline-fall` (history section), 6-volume
group (`gibbon-vol1`..`gibbon-vol6`), 296 pages, 8,542 footnotes.

- **Source**: Project Gutenberg #731–736, the Milman/Guizot 1845 edition —
  the only Gutenberg edition with all footnotes intact (Gibbon's own
  citations + Guizot's editorial corrections, signed "—M.").
- **Pipeline**: `scripts/parse_gibbon.py` splits each volume's HTML on
  Gutenberg's own chapter/part divisions, replaces inline footnote refs
  with `⟦fn:CH.N⟧` tokens, and extracts a parallel `footnotes[]` array per
  page (`type: citation` or `commentary`, heuristically classified by the
  "Note: ... —M." convention). Rerunning it is one command per volume if
  the parse ever needs adjusting.
- **This is a text edition, not a page-aligned facsimile** — Gutenberg's
  web pagination doesn't match any physical scan. No image field is set;
  reader ships in a new `TEXT_ONLY` mode (see below).
- **New reader capability — `TEXT_ONLY` mode**: fixed a real bug where the
  page filter (`pages.filter(p => p.image)`) silently dropped every page
  without a scan image. `text_only: true` on a manifest component now
  keeps all pages and hides the view-scan/grid-view buttons (meaningless
  without images) instead of crashing or rendering blank. Available for
  any future text-only component, not just Gibbon.
- **Footnote panel UI**: inline clickable superscript markers (color-coded
  citation vs. commentary), a right-rail (desktop) / bottom-sheet (mobile)
  panel listing every footnote on the page in view, opens scrolled to
  whichever marker was tapped. New toolbar button, auto-hidden on books
  with no footnote data.
- **AI assistant integration**: "Explain this page" now detects real
  footnote data and glosses what the footnotes *don't* already cover
  (who a cited classical author is, untranslated Latin in an editorial
  note) instead of duplicating them.

**Pending / not done for Gibbon:**
- No real facsimile component paired yet — would need genuine LOC/IA scan
  verification (per the site's own broken-source-audit standard) for a
  period edition; not attempted this session rather than guess a loc_item.
- No maps/illustrations sourced for this megabook yet.
- Footnote `type` classification is a heuristic (looks for "Note:" +
  "—M." signature) — not scholarly-reviewed.

## Corpus-wide pagination grounding audit (2026-08-20)

Noel asked whether all Oedio books use the same algorithm to ground page
numbers to their real source. Investigated what actually makes this work,
then audited the whole corpus against it.

**The algorithm**: for a properly grounded book, `page` in reader-data
JSON is assigned directly from the real source's own scan sequence number
at ingestion time (e.g. Odyssey's `page: 3` has
`.../odysseyofh00home_0003/...` -- the literal 3rd photographed leaf of
that physical LOC item). This isn't something that needs retrofitting
across the library -- it's how the original ingestion pipeline already
worked for every real facsimile component. The one deviation was Gibbon
(built from a web text edition with no scan behind it at all), already
handled correctly via the `text_only` flag added this session rather than
pretending its synthetic page numbers are physical pages.

**Built `scripts/audit_pagination_grounding.py`**: for every one of the
249 components, checks whether page numbers actually track a real
sequence number embedded in the image URLs (tries every digit-run
position in the URL, since real-world schemes vary wildly by provider --
archive.org leaf index, LOC/WDL barcode+sequence, British Library hex ARK,
Princeton content-hash IIIF -- and picks whichever position moves in
lockstep with the page number across consecutive pages). This is a
reusable tool -- rerun it after any future ingestion to catch this class
of bug automatically, which is the actual answer to "make sure all books
use the same algorithm."

**Found one real, serious bug**: `badianus-manuscript` (+ its
transcription and english sibling components) had every single page
misordered -- 134 of 135 pages out of true sequence. The ingestion had
sorted image filenames lexicographically ("pg.1.jpg", "pg.10.jpg",
"pg.100.jpg", "pg.101.jpg", ..., "pg.2.jpg", "pg.20.jpg"...) instead of
numerically, so reader page 2 was showing the manuscript's real page 10,
reader page 3 was showing real page 100, etc., throughout the whole book.
Text and image stayed correctly paired with each other (both came from
the same source file per array entry) -- only the reading *order* was
scrambled. Fixed via new `scripts/fix_scrambled_page_order.py`: re-sorts
by the real number parsed from each image filename, reassigns sequential
`page` 1..135 in true reading order. Verified: page 1 through 6 now show
`pg.1`, `pg. 2`, `pg.3`, `pg.4`, `pg.5`, `pg.6` in order. Backups of the
pre-fix files are in `/tmp` locally if a diff is ever needed (not
committed -- the fix is a straightforward re-sort, verifiably correct).

**Everything else flagged by the audit turned out to be a false positive
from the tool's own URL-parsing limits, verified by hand**: dioscorides
(recto/verso "001a"/"001b" folio naming -- genuinely sequential, my
digit-tracker just can't model the a/b suffix), balds-leechbook-ms
(hex-style British Library ARK ids -- genuinely sequential, "0x" prefix
confused the digit-run parser). Two components are legitimately not
page-through books at all rather than being broken: `garima-gospels` and
`joga-pradipika` are curated illustration sets (a handful of
representative images from different sources/folios, not a full facsimile
read-through), so "page order" doesn't apply to them the way it does to
an actual book. `maya-medicine` uses Princeton's content-hash IIIF urls
(no sequence number embedded at all) -- genuinely unverifiable by URL
alone; would need a manual visual spot-check to confirm, flagged as a
follow-up rather than claimed either way.

**Net result**: 223/249 components confirmed grounded by the tool, the
rest individually accounted for above (1 real bug now fixed, rest false
alarms or legitimately different content type). Rerun
`scripts/audit_pagination_grounding.py` after adding new books to keep
this guarantee.



Added a prominent search hero (eyebrow + input + quick-search chips) and
a "Featured" card grid to the homepage, matching what you liked about
Plantacopia — done in Oedio's own gold/MD3 visual language rather than
Plantacopia's forest-green palette, since the two sites already have
distinct, coherent identities and grafting one onto the other would clash.

- **New `/api/search` route**: metadata search (title, author,
  description, component roles/notes/contributors) across all 32
  megabooks / 249 components. Tested: "footnote" → Gibbon, "maps" →
  Caribbean Cartography, "homer" → Odyssey + Hesiod. **Not full-text
  across every page** — the corpus is too large (many components run
  thousands of pages) to scan per-keystroke without a real search index.
  That would be the natural next step if deeper search is wanted.
- Results render in an overlay panel (title/author/snippet, click →
  book page), same interaction shape as Plantacopia's search-results-overlay.
- **Featured grid**: 4 hand-picked cards (Gibbon footnote reader, Odyssey
  layered reader, Florentine Codex facsimile, Marcus Aurelius) using the
  existing SVG emblem sprite + per-card accent colors. Curated, not
  algorithmic — update the `FEATURED` array in `templates/index.html` to
  change which books are highlighted.
- Did not port Plantacopia's rotating frontispiece hero (the book-spread
  illustration cycler) — would need curated illustration URLs per
  megabook, which don't exist yet; flagging as a possible follow-up.

**Railway auto-deploy**: working again (pushes to `main` deploy; verified 2026-10-13 with Darwin).

## Live site
- URL: oedio.com | Railway: web-production-0df99e.up.railway.app
- 32 megabooks · 249 components (once the pending deploy above goes live)
- 7 sections: Literature, Medicine, Travel, History & Society, Religion, Science, Philosophy

## Architecture — storage

### What lives where
| Data | Location | Size | Notes |
|---|---|---|---|
| manifest.json | GitHub repo | 50KB | Source of truth for megabooks/components |
| reader-data/*.json | GitHub repo → **migrate to R2** | 43MB | Pointer files: image URLs + text |
| Actual scan images | LOC IIIF / BL IIIF / Wikimedia | TB | We hotlink, never copy |
| Postgres DB | Railway | ~50KB | Mirror of manifest — metadata only |

### Image storage philosophy
We do NOT store scan images. We hotlink from institutional IIIF servers:
- Library of Congress (tile.loc.gov) — primary source, billions of pages
- British Library (bl.digirati.io) — Bald's Leechbook, etc.
- Wikimedia Commons — Dongui Bogam (NLK scans), some rate-limiting
- Internet Archive — fallback for IA-hosted books

At 1,000 megabooks our reader-data JSON stays ~300MB total.
The only case to cache images ourselves: Wikimedia rate limiting (R2 cache for Dongui).

## R2 Migration — PENDING SETUP

Both apps are R2-ready. When R2_BASE_URL is set, reader-data is served from R2.
When not set, falls back to /static/reader-data/ (current behavior, no breakage).

### Steps to complete migration

**1. Create Cloudflare R2 bucket**
   - Go to dash.cloudflare.com → R2 Object Storage
   - Create bucket: `oedio-reader-data`
   - Settings: Location = Auto, Default storage class = Standard

**2. Create R2 API token**
   - dash.cloudflare.com → R2 → Manage R2 API Tokens → Create API Token
   - Permissions: Object Read & Write on bucket `oedio-reader-data`
   - Save the Access Key ID and Secret Access Key

**3. (Optional) Custom domain**
   - R2 bucket → Settings → Custom Domains → Add `reader-data.oedio.com`
   - This gives: https://reader-data.oedio.com/reader-data/{slug}.json
   - Alternative: use the auto-assigned https://pub-xxx.r2.dev URL

**4. Run the migration script**
   ```bash
   CF_ACCOUNT_ID=your_account_id \
   CF_R2_ACCESS_KEY=your_access_key \
   CF_R2_SECRET=your_secret \
   python3 scripts/r2_migrate.py
   ```
   This uploads all 143 reader-data JSON files (44MB) to R2.

**5. Set env vars in Railway**
   - Oedio web service → Variables → Add:
     `R2_BASE_URL = https://reader-data.oedio.com`  (or pub-xxx.r2.dev URL)
   - Plantacopia web service → Variables → Add same
   - Both services will redeploy automatically

**6. Remove reader-data from repos (after verifying R2 works)**
   - This keeps repos lean and deploy times fast
   - Script: `python3 scripts/r2_migrate.py --cleanup` (removes GitHub files)

### What's already done
- [x] Oedio app.py: `_reader_url()` uses R2_BASE_URL when set, /static/ fallback
- [x] Plantacopia app.py: `/reader-data/` route redirects to R2 when R2_BASE_URL set
- [x] Migration script: `scripts/r2_migrate.py` (needs CF credentials to run)

## Pending
1. **R2 migration** — needs CF credentials (see above)
2. Cartography maps — 1-page stubs; DZI deep-zoom viewer needed
3. Matthioli English translation layer
4. PlentyFish → Oedio redirect

## AlgoRiley and AlgoReich (2026-11-23)
Live at /darwin/algoriley and /darwin/algoreich (nav tabs after AlgoGlass; sheet entries). One template (templates/darwin/proc.html,
PROC_PAGES in darwin/web.py) and a shared core, static/darwin/algo/proc/core.js (window.Proc):
- Kit: recorded instruments only (INSTRUMENTS table: piano, marimba, vibes, glock, claps, organ = VCSL Renaissance organ,
  pipe, saxello, tenorsax, clarinet (+ staccato for short notes), flute, violin, cello (Iowa, with added vibrato), choir).
  Loads from samples/manifest.json (v6; new 'proc' sets in samples/proc, 4.2 MB, from VCSL/VSCO, tools/prepproc.py).
  Mallets ring and are damped; held instruments loop by correlation; notes may carry pan and shape 'swell' (breaths);
  detune() for just intonation (5-limit table, tonic from the score); accumulate(inst, on) = two feedback tape-delay loops
  (3.1 s, 4.9 s) on an instrument's bus; pedal for long piano rings.
- start(cfg): transport, lookahead scheduler, controls built from cfg.controls (seg/range/check), instrument chips (ctl.ens),
  mixer, loading line, canvas (cfg.draw with the step timeline), audio recording (webm), MIDI (seconds → ticks at 120 BPM),
  sessions (seed + start settings + control log by step; replay exact). Notes: [inst, midi, lenSteps, vel, part, offSteps, pan, shape].
- riley.js (RileyScore, seed 1964, eighth-note steps): 'inc' — 53-pattern book generated by rule per performance through
  8 harmonic stages; players repeat, advance when ready within `spread` of the slowest, rest, change octave; pulse on high
  C; performance ends when all finish (~18 min at 116), then a new book. 'rainbow' — modal organ ostinato in sixteenths
  (one note changes every 24 steps, new mode every 192), pipe/cello drone, sax phrases into the accumulator, glock sparks.
  'albion' — just-intoned piano arpeggios under the pedal (tuning control). Pictures: pattern book with players; spiralling
  tape returns; retuned strings with JI ratios.
- reich.js (ReichScore, seed 1967, sixteenth steps): 'phase' — 12→8→4-note patterns, B's continuous phase emits notes at
  fractional offsets (exact: B gains exactly L notes per cycle); 'clapping' — 12-beat rhythm from groupings that exclude
  Clapping Music's own and its rotations, 13 sections; 'buildup' — beats added in a seeded order, second player at 2–4
  beats, voices pick out resulting notes, reduction, next mallet family; 'pulses' — original 11-chord cycle, eighth pulses
  on piano/marimba with breath envelope, swelling winds/choir/strings, vibraphone cue before each change.
- Tests: work/proctest.js (both scores: determinism, ranges, progress, phase accounting), work/procpage.js <base> <page>
  <pieces> <secs> <tag> (plays each process, records, screenshots, exact replay from a saved session, MIDI).
- Not done: video export and microphone tape-phase (It's Gonna Rain) for these tabs; Riley/Reich patterns are original.

## Barricelli — Listen (2026-11-24)
"Listen" button on /darwin/barricelli sonifies the live universe (static/darwin/barricelli-sound.js, uses Proc.Kit from
static/darwin/algo/proc/core.js). barricelli.js now returns hooks {external, onGeneration, onEvent, tick, state()}; note()
passes event data (born/cross/dead/repair/parasite/takeover) and exchanges emit 'exchange'. While listening, api.external
stops the rAF clock and generations tick on the audio clock (lookahead 0.12 s, ≤ 10 gens/s).
Mapping (D Dorian, gene value = scale steps from the instrument's centre): each confirmed organism gets a voice in order
(clarinet, vibes, violin, cello, flute, saxello, organ) and plays its most-copied gene whenever its genes land in new
cells (velocity ∝ log copies, pan = position); parasites echo the host 0.4 gen late, ±2 steps, 30 cents flat; collisions
(thinned): norm 0 = soft claps, sum = marimba at the sum, random = glockenspiel a quarter-tone off; loose genes = faint
high piano; events: born = motif, repair = rising motif, cross = parents then child, dead = low pipe note + voice freed,
takeover = pipe drone swell, exchange = glockenspiel sweep L→R. Parallel universe: visible universe left, twin right.
Legend card "What you are hearing" on the page. Test: work/bxlisten.js <base> <tag> <secs>.

## Sound on iPhone (2026-11-24)
Noel: sound worked on Android, not iPhone. Fix in static/darwin/algo/ios-audio.js (window.OedioAudio), loaded before every
audio engine (algo.html, proc.html, barricelli.html, algo/panel.html, algo/cabinet.html):
- unlock(ctx), called where each AudioContext is created (Glass Audio, Proc.Kit, algo/sound.js build): sets
  navigator.audioSession.type = 'playback' (iOS 17+) or starts a silent looping <audio> (older iOS) so the ring/silent switch
  does not mute web audio; resumes after 'interrupted'/background on visibilitychange and the next touch/key.
- Light mode on iOS (or ?light=1 anywhere): AudioContext at 32 kHz; shrink() folds each decoded recording to mono and keeps
  only the seconds used (piano 5, choir 3.5, strings 3.5, organ 4, bass 3, drums 3/gong 5, ensemble 3.5, proc 3); choir
  'ah' only; bowed strings mf+ff (pp aliased to mf); Proc.Kit preloads only the chosen instruments and fetches others on
  first use. Decoded memory: AlgoGlass 488 → 125 MB, AlgoRiley 511 → 124, Barricelli 411 → 138. Desktop/Android unchanged.
- Safari records MP4: Proc recordings save as .m4a there.
Tests: work/wk.js (pages load in WebKit), work/wkplay.js / wkplay-light.js / wkiphone.js (play + decoded MB in WebKit,
light mode, iPhone 13 emulation). Not testable here: a physical iPhone's silent switch.

## Instrument panel on all proc tabs (2026-11-30)
- core.js v10: AlgoGlass-style lead dial (Auto + every chosen pitched instrument) and a −2…+2 octave dial per pitched instrument in the mixer (drums/fx/env/kit/clap skipped).
- Applied at play time in `arrange()` (tick): lead parts listed in each page's `cfg.lead.parts` are rerouted to the chosen instrument (deduped), octave shift folded into the instrument range. The score is untouched; `lead` and `oct.*` changes are logged, so sessions replay exactly; old sessions load with Auto/0.
- Lead parts: Riley sax/melody · Reich A/voice · Kraft lead/flute/voice · Miles head/theme · Coltrane head · Eno phrase/guitar/melody/steel/line/voice.
- Verified locally on all six tabs: lead reroute, octave shift, exact replay, iPhone layout.
- Fix (2026-11-30): AlgoMiles/AlgoColtrane cast their players only when a performance was built, so an instrument switched off mid-piece (e.g. piano) kept playing. Scores now `recast()` on any ensemble change: roles re-picked from the current ensemble, the switched-off player's head/solo segments handed to its role's replacement or the lead; form and position kept; exact replay holds. core.js v11 also drops any note with no instrument.
- Fix 2 (2026-11-30): "piano dominant" in AlgoMiles/AlgoColtrane. Measured bus levels: piano/Rhodes sat 7–11 dB above the lead horns, and switching piano off handed the comping to the Rhodes (and vice versa). Now: one keyboard per band (classic = piano, electric = Rhodes, no crossover); default mix rebalanced via cfg.defaults.vol (horns 1.0, piano 0.5 Miles / 0.3 Coltrane, Rhodes 0.25, basses lowered). Lead horn now 1–5 dB above the piano in every piece.
- Fix 3 (2026-11-30): "no sound when piano is off". Cause: play started before the jazz samples had loaded (10–15 s), notes to unloaded instruments were dropped, and only the fast-loading piano covered it; plus the 16–32-beat intros belong to the piano. Now core.js v12–13 loads only the chosen instruments up front (others when switched on), waits (button shows "Loading…", max 25 s) until every chosen instrument is loaded, and Miles/Coltrane trimIntro() cuts the intro to a one-bar count-in when no keyboard is in the band. Sound from the first second; a piano solo switched off passes to the lead horn.
- Fix 4 (2026-11-30) — the real cause of "silent without piano": samples/manifest.json is served `immutable, max-age=1y`, and core.js kept fetching it as `?v=6`, a URL Noel's browser had cached before the "jazz" key existed. Every jazz instrument threw on `m.jazz.*` (swallowed), so only piano (no manifest) and ebass (`ens` key) sounded. Now: manifest fetched as `?v=7` with `cache: 'no-cache'` (ETag revalidation, never stale again) in core.js and glass/engine.js; per-instrument load errors are caught and logged. Reproduced with a stale-manifest route in Playwright (live: kit/upright/tenor EMPTY) and verified fixed. RULE: any change to manifest.json must not rely on a fixed ?v= query.

## Analysis panels (2026-11-30)
- Shared card "Analysis" on every proc tab (static/darwin/algo/proc/analysis.js, window.ProcLab): Form (form rows from Lab.config.form + control-change marks), Notes (piano roll, click a note → why, from Lab.config.why), Pitch (pitch-class clock, chromatic/fifths, Krumhansl–Kessler key estimate). MusicXML export button (next to MIDI): 4/4, sixteenth grid, ties, chords, swing written straight (jazz), chord symbols as <harmony> on the lead part; validated with music21.
- Per-tab panels in lab-<script>.js (template loads lab-{{ page.lab or page.script }}.js; Miles/Coltrane use lab="jazz"):
  - jazz: Harmony (Roman numerals, functions, key areas, ii–V brackets, modal key areas for chords held ≥4 bars), Key cycle (circle of fifths path; major-thirds triangle; dashed pre-substitution chart), Solos (chord tone/tension/outside, guide tones, density, space, phrases, motifs; guide-tone line), Feel (beat-position histograms, swing ratio, 2-bar drum grid), Interplay (comping/accents in soloist rests vs chance).
  - reich: Phase (two rings, resulting pattern, B's lead over time; also Clapping), Build-up chart, Pulses cycle.
  - riley: In C tracker, Time-lag (line + 3.1/4.9 s loop returns, accumulation curve), Tuning (JI cents, New Albion).
  - kraft: Steps (16-step grid per voice), Synths (signal chains + 16-band display).
  - eno: Loops (rings, coincidences, LCM repeat time), Changes (rule-driven mutation log + user changes), Albums (lineage by method).
- AlgoGlass: Structure card (glass/structure.js): additive phrase + rhythm, phrase-length history, count, 5/7/11/voice cycles vs bar with next alignment, movement.
- Canvases are min-width 860px in a horizontal scroller on phones.

## AlgoHead (2026-11-30) — /darwin/algohead
- static/darwin/algo/proc/dead.js (HeadScore, step = beat): pieces show (song > jam > Drums > Space > jam > song, segues by common tones), song (verse/chorus by degree, J.compose melodies sung by the choir + diatonic third harmony, pedal steel, fills, solo), modal jam (VAMPS: Mixolydian/Dorian/Lydian/Aeolian; theme > jam > peak > drift > transition), Bo Diddley shuffle, odd meter (7/4 2+2+3, 10/4 3+3+2+2 riffs), Drums (4 vs cycles of 3 then 5 eighths) > Space (feedback swells, bass bombs, drone, gong, clusters). Eras 1968–70 (organ via linked ens), 1972–74, 1977–78. Roles cast every beat from ens.
- core: new instruments lgtr/rgtr/steel (jazz guitar samples), hammond (synth voice 'tonewheel'), kit2, timp; decoded-sample cache shared across instruments (_dec). jazz.js STYLES jerry/jerryJam/phil.
- Labs: page.labs = ['jazz','dead'] (template loops labs). lab-jazz gained keyHint (Lab.config.keyHint), soloSections, per-bar beat count, free-section messages. lab-dead: Show, Energy, Bass & lead, Drummers, Modes.
- Levels set from measured bus RMS (lead guitar driven, so vol 0.4). Replay exact (535/535) incl. era/ens/lead changes.

## MixStroll (2026-11-30) — /darwin/mixstroll
- Engines now register with `Proc.engine(cfg)` (core keeps `Proc.engines`; a page starts its engine unless `window.PROC_MIX`). Template sets PROC_MIX when `page.mix`; MixStroll loads all engines via `pre`.
- static/darwin/algo/proc/mix.js: MixScore runs up to 4 child scores on one clock (master step = sixteenth; jazz/head step every 4, Riley every 2, Kraft/Reich/Eno every 1; Eno pace = 5/3 × tempo); notes rescaled to master steps and tagged with layer (n[8]). Roles per layer (drums/bass/harmony/lead via roleOf); harmony leader's chord/scale read from its view (beatsL, key/mode text, In C) or by ear (recent pitch classes); followers' notes bent to chord tones on strong beats, scale tones otherwise. Per-layer level. Engine controls namespaced `L{k}.{engine}.{key}` (when = layer runs that engine), linked wrappers drop tempo/ens. Stage draws each layer's own picture in a 2×2 grid.
- Core: cfg.instFilter (chips/mixer/lead/preload limited to active layers), quoted seg selectors, `[hidden]` CSS fix for rows/chips (the "when" controls were never actually hiding before), driveOn merged not overwritten.
- Artists card (top of page): one artist dropdown per layer + harmony leader, synced to settings every 400 ms; artist names (Miles Davis, Kraftwerk…) instead of tab names.
- Scenes card: 6 mash-up recipes, scenes A–D (localStorage), cut or crossfade 2–16 bars (layer swaps fade out/switch at midpoint/fade in) — all through ProcPlayer.change, so replay stays exact (684/684 incl. crossfade).
- lab-mix.js: Form rows per layer + harmony; Layers panel (notes per role per layer, % bent to fit).
- Fix (2026-11-30): MixStroll showed Reich+Riley self-started (no Artists card) on Noel's tablet: his browser had cached reich.js?v=3 / riley.js?v=3 from an earlier era (static files are immutable for a year), and MixStroll's `pre` reused ?v=3. All Darwin algo scripts now use `asset(path)` (darwin/web.py context processor): URL ?h=<md5 of content>. No more manual ?v= bumps — and never reuse a fixed ?v=.

## AlgoWaits (2026-12-03) — /darwin/algowaits
- static/darwin/algo/proc/waits.js (WaitsScore, step = beat, degree-based charts via deg()/form(), own melody() for 3/4 and 4/4 with croon/holler/hymn styles). Early: ballad (AABA Tin Pan Alley changes, two-feel, brushes, harmon fills, strings, rubato via variable stepSec), nighthawk (jazz blues, talking tenor "patter", walk, soft swing). Late: junkyard (junk kit, bass+marimba riff, organ drone, trombone/bass-clarinet stabs, Ribot-ish guitar, bullhorn holler on minor blues), cabaret (waltz oom-pah or tango habanera, lament bass, Neapolitan, trombone a tenth above bass), march (tuba 1&3, bass drum+cymbals, rope snare, trumpet tune + trombone thirds, glock trio, shout chorus), parlor (upright arpeggios, pump organ, cello, clarinet). "Album side" plays a period's pieces in a row. Controls: period, piece per period, tempo (0 = as written), grit, rubato.
- New samples (tools: work/tools/prepwaits.py → samples/waits, manifest key "waits"): VSCO 2 CE tenor trombone (+stac), tuba (+stac), upright piano (detuned ±15 c, nominal pitch kept); VCSL junk kit (35 bass drum, 37/38 rope snare, 39 slapstick, 49/57 clash cymbals, 52/53 brake drums, 54 tambourine, 55 anvil, 56/58 cowbells, 69 ratchet, 76 woodblock).
- core: trombone, tuba, upiano (mallet, I.level 3.5 — mallet amp now honours I.level), junk, bullhorn (choir with I.radio: bus HP 520 → tanh → peak 1.5 k → LP 3.3 k). 
- Labs ['jazz','waits']: Junkyard, Early & late (chords rich %, changes/bar, struck %, rubato, instrument families), Rubato (tempo per beat), Accents (onset position in bar per instrument), Bass line (falling runs, chromatic lament).

## No synthetic or sampled voices (2026-12-04, Noel: the bullhorn and the choir sound synthetic; all algo tracks should use real recordings)
- core: bullhorn instrument and the I.radio bus chain removed. Choir removed from every tab's INSTS/defaults; role lists re-pointed:
  Waits cast(kind) sends the sung line to a horn/string per song (ballad tenor, junkyard/cabaret trumpet, march clarinet, parlor violin; crowd dropped);
  Dead voice → steel, else lead guitar; Eno voice → cello/violin/guitar/piano; Reich and Riley lose the choir; Kraft loses the vox machine (voice role → strings/flute/lead).
- AlgoGlass: Score.players() drops 'voice' from the arrangement unless ctl.text === 'recording' (your own microphone take), so the voice line passes
  to the instruments via arrange(); Audio.choirNote is a no-op, loadChoir never called; default text 'numbers'; the "Your voice" chip is disabled until
  a recording exists; Choir picker row hidden; time-lapse chant removed. Old sessions with the choir now replay with the line on instruments (not byte-identical).
- AlgoWaits voice recorder (static/darwin/algo/proc/waits-studio.js, page.recorder == 'waits' in proc.html): 12 s mic take, treatments Gravel (asymmetric
  overdrive + chest/bark EQ + 40–90 Hz irregular AM rattle + dry blend), Bullet mic (350 Hz–3.8 kHz, boxy comb, hard clip, cab), 78 rpm (wow/flutter delay,
  narrow band, hiss + crackle), Plain; Grit 0–1; "In the song" every 4/8 bars via cfg.onStep (beat 0 count); Download renders through OfflineAudioContext to WAV.
  Levels matched ≈ −18 to −20 dB RMS. Test: work/wrtest.js <base> <speech.wav> (fake mic file), work/nochoir.js <base> [tabs] (no choir fetches, no errors).
- Still synthesized (modelled circuits): AlgoKraft moog/lead/strings/seq/edrums/road, AlgoEno soft/pad/drone/land, AlgoHead hammond/drone. Free recordings of real
  analog synths/tonewheel organs reachable from the sandbox were not found (Patreon/Kontakt-only or unclear provenance); next step if Noel wants it:
  sample sets of real hardware (e.g. Legowelt Minimoog library, Monosounds Model D, HamOrg) supplied by Noel or another reachable host.

## AlgoHorse (2026-12-04) — /darwin/algohorse — Sparklehorse; MixStroll now has every artist
- static/darwin/algo/proc/horse.js (HorseScore, step = beat; own chord(key, minor, degree) with sus2/sus4/add9/maj7/7/5 and slash basses '/3', '/b7';
  chord objects carry deg and borrowed (any tone outside the major key) and a scale with the borrowed notes swapped in). Pieces: lullaby (3 or 4,
  strumstick finger-picking, toy-piano ostinato, organ drone, 'sigh' melody on psaltery), fuzz (power chords I–♭VII–IV on driven rgtr/lgtr, backbeat,
  toy piano doubling the riff 2 octaves up, feedback break, dead stop), waltz (bass on 1, guitar on 2–3, steel melody), dream (piano broken eighths,
  cello/violin swells, organ, soft kit), radio (music-box fragment winding down; stepSec stretches). 'side' = radio + shuffled songs + radio + …
  Controls: era (linked → tape 55/25), play, tempo (0 = as written), tape, toys, fuzz (driveOn lgtr/rgtr/guitar). Seed 1995. No voices: SING lists per piece.
- New samples (work/tools/prephorse.py → samples/horse, manifest key 'horse'): Kurt James Werner toy piano (CCRMA, CC BY 3.0, C4–C6), VCSL strumstick
  (vl2/vl3, D3–A5), bowed psaltery long bow (A#4–F#6 measured), toy box kit (70/82 shakers, 84 wind chimes, 72/73 toy train whistle). Octave per
  instrument = median of per-file autocorrelation guesses (toy rods lock on an overtone +19 st), fine tuning kept when within 0.6 st.
- core: toy (mallet, level 2), strum (pluck), psaltery (held, gain 3), toys (kit); Kit.tape(x): lazily inserts delay (wow 0.6 Hz/flutter 7.3 Hz,
  depth 0.0012/0.0001 s at x=1 ≈ 16 ¢) + lowpass (20 k → 6.5 k) + bandpassed hiss between kit.out and the master drive.
- Labs ['jazz','horse']: Toy box, Quiet & loud, Borrowed chords, Tape. Default mix from measured bus RMS (work/busrms4.js <base> <page> '<json settings list>' <secs>;
  note: its analysers on silent buses report stale values — probe a bus directly when a reading looks wrong).
- Voice recorder generalised: static/darwin/algo/proc/voice-studio.js (window.VoiceStudio), page.recorder = dict(modes=[(id,label)], grit='a|b|c');
  chain(A, buf, dest, mode, grit, t, nodes) builds its own sources. Waits: gravel/bullet/shellac; Horse: radio (450 Hz–2.8 kHz, drifting peak, fading,
  static + crackle), fuzz (pedal clip + amp), double (two takes ±cents, 16–26 ms late, panned, air shelf, comp, slapback), slowed (rate 0.86−0.1·grit, wow on
  playbackRate, dark, hiss). Download renders stereo WAV offline. waits-studio.js removed.
- MixStroll: ENG gains waits (WaitsScore) and horse (HorseScore); pre list adds them; recipes junkAutobahn, toyInC, horseJunk, lullabyAirport.
- Tests: work/horsescore.js (ranges, determinism, sparse ensembles), horsereplay.js (374/374), labshot algohorse, wrtest2.js (PG, MODES env), mixscore.js
  (now with waits/horse), mixhorse.js, iosone2.js <base> <pages> (WebKit iPhone 13, 45 s).

## Keyboard on every algo tab (2026-12-04)
- static/darwin/algo/keys.js (window.OedioKeys) + templates/darwin/_keyboard.html (included in proc.html and algo.html; CSS inside).
  Adapters: procAdapter (ProcPlayer: list = cfg.instruments; lead = settings.lead if set, else the instrument playing cfg.lead.parts most in the last
  48 steps, else a melody-instrument preference list; spec per core type: piano/keys/pluck(+drive)/mallet/held/bowed loop; synth via kit.synth(...,30 s)
  + kit.release; drums/fx one-shots via kit.play; trim() lifts quiet sets and offsets the page's fader) and glassAdapter (window.GlassPlayer exported
  from glass/ui.js: piano, organ, violin2, cello, bass, ensemble saxello/flute/renfull/ebass).
- Controls: instrument dial (lead + every instrument + "Your voice" from VoiceStudio/KraftStudio/Glass recording), octave (Z/X), transpose ±6, sustain
  (button latch, hold Space, MIDI CC64), pitch bend (springs back, ±2/7/12, MIDI pitch bend), mod wheel (vibrato 0–45 ¢, CC1), volume (CC7), velocity
  (fixed or Touch = key position), In key (snap to the piece's scale from view.keyPc/minor or chord scale), On the beat (next scheduled timeline step),
  Web MIDI input. One shared ConstantSource (bend) and LFO (mod) feed every voice's detune; one volume node per destination channel.
- AlgoKraft's own synth keyboard card was removed (kraft-studio.js keeps only the voice recorder; the shared keyboard plays its synths).
- Tests: work/kbtest.js <base> [pages] (every dial instrument sounds; sustain holds/lifts), kbplay.js <base> <page> (in key / on the beat while playing),
  kbshot.js (desktop + iPhone screenshots).

## Voice recorder: two voices, Stop, 36 s, Harmonize (2026-12-04)
- voice-studio.js: st.tr[0..1] {raw, buf, shift, level, pan, undo}; MAXSEC 36; Stop (stopAll releases every active playback handle); Play both / Play per
  voice; Voice 2 overdub plays Voice 1 (monitor) and keeps its start (cut = 0.25 s lead + base/output latency).
- Harmony engine (all offline in JS): pitchTrack (YIN on a 16 kHz copy, 10 ms hop), notesOf (runs within 0.8 st of running median), keyOf (piece's scale
  via OedioKeys adapter, else Krumhansl–Kessler from the singing), PSOLA with a per-frame ratio (pitch marks moved to local peaks; Hann grains of 2 periods;
  normalised by window sum), align (envelope cross-correlation ±1.5 s). Modes: fit (Voice 2 aligned, each note moved to the in-key note that makes a
  3rd/6th > 5th > 4th > octave with Voice 1's concurrent pitch), 3up/3down/6down/5up/8down (diatonic copies of Voice 1). Undo restores Voice 2.
  Per-voice Pitch select uses PSOLA at a fixed ratio (timing unchanged).
- AlgoKraft recorder limit 8 → 24 s. Test: work/harmtest.js <base> [page] (fake mic = work/wr/sung.wav, a melody stitched from VocalSet alto samples).

## Clone, per-voice Stop, keyboard looper, MixStroll parity (2026-12-04)
- voice-studio.js: voice() returns one handle per voice ({i,nodes}); stopTrack(i) (Stop buttons per voice; "Stop all"); Clone → double(): Voice 1
  re-read through a ~21 ms delay drifting (0.43 Hz ±1.6 ms, 1.7 Hz ±0.7 ms, random walk ±3 ms), one-pole darkening, ±1 dB breathing; panned opposite; Undo.
- keys.js: sound(n, m, vel, t, quiet) builds any voice at time t (keys and loop share it); kill(v, fast, at) releases at a time.
  LP (OedioKeys.loop): layers of {n, m, vel, off, dur, added}; Loop record / Overdub / Play loop / Undo layer / Clear; length 1–8 bars; quantize 1/8 or
  1/16 beat; with a piece playing it waits for the first scheduled timeline step whose bar position (view.beatInBar ?? view.beat) is 0 and takes the bar
  length from the last two downbeats (engines with no bar info: next step + settings tempo); free (AlgoGlass, or nothing playing): Tempo field + click.
- MixStroll: view gains meter/beatInBar/beat (sixteenth clock, 16 per bar), cfg.onStep → VoiceStudio; page.recorder with all eight treatments;
  keys.js scale() reads view.harmony. Test: work/looptest.js <base> [pages].

## AlgoFela and AlgoKingSunny (2026-12-04)
- fela.js (FelaScore, step = beat, sixteenth offsets): eras koola/africa70/egypt80 (tempo, solo length, horn weight, ghost notes); vamps (Dorian i7–IV7 etc.,
  per bar); per-tune cycles: Tony Allen hats (16 + open accents), sparse kick, ghost snare; 2-bar bass ostinato; tenor guitar 2–3 notes; rhythm-guitar chops;
  shekere (cabasa 69/70), clips (claves 75), congas (62–65); Rhodes comping; horn riff theme (trumpet+tenor unison/octave, trombone, bass clarinet as bari),
  stabs, call (trumpet) and response (section); motif-based solos (tenor, Rhodes). Form: intro build (a part every 2 bars) > theme > solo > break > call >
  keys > theme > hit. Controls: era, tempo, pocket, horns, length. Labs: Build-up, Interlock, Call & response, Vamp.
- kingsunny.js (KingSunnyScore): eras green/beats; medley of 3 songs in 3 keys (moves of a 4th/5th/whole step) joined by talking-drum bridges; per song:
  highlife progressions, tenor-guitar picked ostinato, offbeat chop, lead-guitar call + answer in thirds, pedal steel swells/glides (beats), talking drum
  phrases of low/mid/high tones with 'gl' glides, agogo cycle, shekere, congas, walking-ish bass, vibes; dub section (beats) with kit.echo on talk/steel/
  guitars at 3/8 beat. Controls: era, tempo, talk, steel, dub. Labs: Guitar web, Talking drum, Medley.
- core: afro kit (prepafro.py: VCSL congas/bongos/agogo/claves/cabasa/cowbells) and talk (frame drum + bongo strokes, measured pitch); generic note shape
  'gl±n' / 'gl±a:±b' = detune glide during the note (any sampled instrument). Chord objects in views need .bass for the MusicXML exporter, and views
  need bars/beatsL/barStart/idx for the jazz Harmony panel.
- voice-studio: new treatments 'chorus' (4 detuned late copies spread) and 'dub' (3/8 s tape echo, darkening repeats; render adds the tail).
- MixStroll: ENG fela/kingsunny, pre list, recipes felaKraft, felaMiles, jujuInC, lagosJuju; recorder offers all ten treatments.

## Microphone on iPhone (2026-12-04): Noel reported the voice recorder works on Android but not iPhone
- Cause: ios-audio.js sets navigator.audioSession.type = 'playback' (so the silent switch doesn't mute music); a playback session can't capture.
  Also Safari's MediaRecorder (MP4/AAC, sometimes empty without a timeslice) and the "no MediaRecorder → disabled" checks.
- Fix: OedioAudio.mic in ios-audio.js: open() switches to 'play-and-record' before getUserMedia; close() restores 'playback' and resumes the context
  (iOS pauses it when the mic opens/closes); start(ctx, constraints) → { stop() → AudioBuffer|null }: on iOS (or without MediaRecorder) raw PCM via
  createMediaStreamSource → ScriptProcessor (no codec), elsewhere MediaRecorder (best supported type, 250 ms chunks) + decode with a fallback context.
  voice-studio, kraft-studio and glass/ui.js all record through it; buttons only need getUserMedia. Tests: work/iosmic.js, iosmic2.js (WebKit iPhone 13),
  chromemic.js (Chromium), harmtest.js.

## AlgoBeefheart (2026-12-04)
- beefheart.js (BeefheartScore, step = sixteenth, spb 4 in MixStroll): eras safe (Safe as Milk: blues/boogie, shuffle, harp), trout (Trout Mask Replica:
  knots, cut-ups, odd meters 10–22/16, per-block tempo factor, composed tom drums, sax squalls), clear (Clear Spot: tighter blues, horn stabs), radar (Doc at
  the Radar Station: knots + marimba). A piece = 3–6 parts (A, B, C…), each with its own meter and per-instrument cells whose cycle length differs from the
  bar with probability ~knots (5, 7, 9, 11, 13…); lines on the blues scale bent by ANGLES (tritone, maj 7, min 9). Form = 7–11 blocks of whole parts,
  revisited, some cut short (cut-ups), then an 8-step dead stop. Controls: era, tempo, knots, squawk, cut. Slide = 'gl' shapes on lgtr; harp bends.
  View: meter (sixteenths), unit: 4 (sixteenths per beat: keys.js looper now divides meter by view.unit), beatInBar 0 on each bar, cycles [[label, len, pos]],
  blocks/cutFlags/blockIdx, beatsL/bars/idx (one blues 7th chord with .bass). Draw: painter's canvas (strokes per note on an offscreen layer) + cycle rings.
- Labs (lab-beefheart.js): Knots (cycles + LCM realignment), Cut-ups, Angles (interval histogram), Blues root (pitch-class wheel vs blues scale).
- Harmonica: work/tools/prepbeef.py → samples/beef (VCSL Hohner Special 20 in C, soft/normal/vibrato, manifest key 'beef'); core instrument 'harp' (held).
- keys.js: engines can name `lead.inst` (keyboard's lead before anything has played).
- MixStroll: ENG beefheart; recipes knotPhase (Reich), junkMagic (Waits), radarAutobahn (Kraftwerk). Recorder modes gravel/bullet/shellac/slowed/plain.
- Verified locally: headless (beefscore.js: 4 eras, ranges, determinism), labshot (all panels, MusicXML), busrms balance, kbtest, looptest (bar-synced),
  modetest, mixscore (all recipes bad 0), mixrec.js in the browser, beefreplay.js (398/398 exact).

## AlgoVelvet (2026-12-04)
- velvet.js (VelvetScore, step = eighth, spb 2 in MixStroll; view.unit 2): eras banana (& Nico 1967), heat (White Light/White Heat), third (1969, quiet:
  velocities ×0.75, no viola drive), loaded (1970, rock drummer). Song kinds: drone (viola root+5th held 2 bars, ostrich guitar = one pitch in 3 octaves,
  rave-up ×1.25), pound (hammered piano cluster every eighth, chugging guitar/bass, creeping speed-up), ballad (3/4, arpeggios, bells/viola/guitar sings,
  viola countermelody), jam (I–♭VII–IV for 16-bar rave sections, intensity ramp: noise guitar bends/clusters, organ, viola screams, accelerating), rock
  (backbeat ×0.72 velocity, sus4 chug). Moe Tucker drums = kick + floor tom every beat, no cymbals. Sung line played by lgtr/viola/glock ('melody').
  Controls: era, piece, tempo, noise (driveOn viola/organ/lgtr/rgtr), drone. Draw: silver-foil wall + light-show pools per part + strobe.
- core: 'viola' (VSCO 2 CE viola section susvib, soft/loud, held, drive 2.4) and 'tamb' (VSCO tambourine kit 53/54/58/69) via work/tools/prepvelvet.py →
  samples/velvet (manifest key 'velvet'); organ got drive: 2. Drive now works on held instruments (post gain kit.driveTrim[inst] || 0.15), and pluck drive
  takes an optional kit.driveTrim[inst] post gain (only AlgoVelvet sets it).
- Labs (lab-velvet.js): Drone (drone vs chord: in/colour/rub), Three chords, Speed-up, The beat (Moe vs backbeat grid).
- MixStroll: ENG velvet; recipes velvetDrone (Riley), whiteHeatKraft (Kraftwerk), velvetHorse (Sparklehorse). Recorder: plain/double/fuzz/slowed/chorus.
- Verified locally: velscore.js (4 eras × 5 kinds, ranges, determinism), labshot, busrms balance, kbtest, looptest, modetest, mixscore (20 recipes bad 0),
  velreplay.js (317/317).

## Soundstroll (soundstroll.com) — first version (2026-12-04)
- Lives in this app (no separate repo could be created from the session): blueprint soundstroll/web.py at /soundstroll, and HostRouter
  (WSGI middleware in app.py) answers soundstroll.com / www.soundstroll.com at the root by prefixing /soundstroll. Links use u(path); JS uses
  body[data-base]. X-Robots-Tag noindex only on the Oedio-address copy.
- Pages: / (hero + live pachinko board static/soundstroll/pachinko.js that drops balls into 7 artist pockets; artist cards; how it works; Studio;
  plans: Free / Pro "coming soon"), /artists (search + facets: genre, mood, technique, decade), /play/<slug> (the cabinet stage), /studio
  (MixStroll), /api/artists.json. Catalogue: soundstroll/catalog.py (14 artists → engine keys in PROC_PAGES or 'glass').
- Search (static/soundstroll/search.js): client-side; per-word prefix / substring / one-typo matching over weighted fields, AND across words;
  header typeahead (top 5, arrow keys) on every page. Move to Postgres FTS + trigram past a few thousand artists.
- Stage: templates/soundstroll/stage.html renders the Darwin engine page hidden (partials split out of darwin/proc.html and algo.html:
  _proc_style/_proc_body/_proc_scripts, _glass_style/_glass_body) and static/soundstroll/stage.js rehouses it: picture → playfield, Play/New
  performance → brass tray, cards → drawers behind the tray keys Sound, Band (Mix in Studio), Keys, Voice, Learn, Save, About (one open at a
  time, #hash opens one). IDs and listeners unchanged, so engines run as on Darwin. Studio: #mx-artists/#mx-scenes moved after mix.js builds them.
- Design: pachinko parlour (lacquer red cabinet, chrome rail, brass tray, parlour blue), Bungee + Figtree, MD3 tokens remapped (ss.css).
- DNS: soundstroll.com registered at Cloudflare 2026-12-05; needs the Railway custom domain + CNAME/TXT records added by hand in Cloudflare.
- Next: accounts + Pro (saved sessions by link), artist-profile files to scale the library past hand-built engines, legal review of artist naming.

### Soundstroll update (2026-12-05)
- Home rebuilt: no pachinko board or explainer copy. Search + "Surprise me", shelf chips, then sideways-scrolling shelves (SHELVES in
  static/soundstroll/shelves.js: Hypnotic and minimal, Jazz, Afrobeat/jùjú/highlife, Rock noise and outsiders, Machines and tape, Late night,
  Joyful, Everyone A–Z; max 30 per shelf, "See all" → /artists?q=). Each artist is a mini cabinet poster: canvas playfield seeded from the slug
  (5 pin layouts, 3 centre features, artist-colour glow), brass nameplate; a ball drops on hover/focus. Studio strip at the bottom.
- Two-voice recorder everywhere: partial templates/darwin/_recorder.html (CSS moved in from _proc_style); recorder added to Riley, Reich,
  Kraft (alongside its vocoder sampler, renamed "Vocoder sampler"), Miles, Coltrane, Eno, Head; AlgoGlass gets it via window.VoiceHost
  (shim lending GlassPlayer.audio) and a 250 ms ticker for "In the song". VoiceStudio.onStep: bars from beat/beatInBar, or every 2 s when
  the engine has no bar count. Verified with ssmic.js (record 2 voices from a fake mic, harmonize, play) on Glass, Kraftwerk, Riley.

### Soundstroll moved to its own repo (2026-12-05)
- noelwiggins/soundstroll (Railway project soundstroll, service web, https://web-production-5407ee2e.up.railway.app) is now the site;
  engines sync from here with its tools/sync_from_oedio.sh. The /soundstroll copy in this app stays until the domains move, then can go.
- soundstroll.com / www are still attached to this service until the Railway domain deletion is approved and DNS is re-pointed.
- 2026-12-05: soundstroll.com and www verified on the new Soundstroll Railway service; the /soundstroll blueprint, HostRouter,
  templates/soundstroll and static/soundstroll removed from this repo (darwin partials and engines stay; Soundstroll syncs them).

## Ten classical composers (2026-12-05)
- classic.js: shared toolkit + engine for AlgoVivaldi, AlgoBach, AlgoMozart, AlgoBeethoven, AlgoChopin, AlgoDebussy, AlgoSatie, AlgoBartók,
  AlgoStravinsky, AlgoPärt. Theory: chord(key, minor, roman) incl. secondary dominants, N6, aug-6ths, inversions; satb() voice-leading;
  phrase() functional progressions with cadences; fifths(); melody() (chord tones on strong beats, arch); dia() diatonic transposition.
  A style builds a whole piece up front: secs [{name,label,bars|len,chords(per beat),events:[t,role,midi,len,vel,part,shape],keyPc,minor,
  tempoAt(t)/tf}], beats, sub (steps per beat; Chopin nocturne 3, Arabesque 6, waltz/Satie 2…). Events indexed by floor(t) (fractional
  t = ornaments, offsets 0..1). Roles cast to instruments per style (cast(ens, ctl)). view.unit = sub. picture(look): scrolling staves.
- Pieces: Vivaldi allegro (ritornello) / largo / storm, soloist control; Bach invention / fugue / chorale / prelude, forces control;
  Mozart sonata form / serenade / minuet & trio; Beethoven symphony (motif) / Pathétique-style sonata / adagio & variations; Chopin
  nocturne / waltz / mazurka / prelude with rubato & ornaments; Debussy planing prelude / arabesque / faun; Satie gymnopédie /
  gnossienne / furniture music (piano or orchestra); Bartók night music / 2+2+3 dance / mirror canon (golden section); Stravinsky rite /
  octatonic magic / neoclassical; Pärt tintinnabuli / mensuration canon / mirrors.
- lab-classic.js: Voices (outer-voice motion, parallel 5ths/8ves), Cadences, Texture, The line (steps vs leaps, gap fill).
- New recordings: work/tools/prepclassic.py → samples/classic (VSCO 2 CE oboe, bassoon, horn, violin & cello sections, contrabass,
  violin & cello pizzicato; VCSL Flemish harpsichord, concert harp, hand chimes). Core instruments hpsi, charp, chimes, oboe, bassoon,
  horn, vlns, vcs, cb, vpizz, cpizz, orch (orchestral bass drum/snare/crash from the glass drums). Viola gain raised (velvet vol lowered).
- MixStroll: classical ENG entries use spb 0: the layer's own sub read from its piece, advanced with a fractional accumulator. Recipes
  bachPhase, satieEno, riteKraft, partGlassless, chopinMiles.
- Verified: clsscore.js (all pieces: ranges, determinism), labshot on all 10 (no errors), kbtest (no silent instruments), looptest,
  modetest, mixscore (25 recipes bad 0), busrms balancing. Soundstroll catalog + "Classical, Bach to Pärt" shelf.

## Kraut, punk and experimental: twelve artists (2026-12-05)
Noel: "We need a little kraut, punk and experimental. Please add Can, Television, Radiohead and the bands listed here" (Radiohead's influences).
- New tabs (nav block between `<!--classical-end-->` and `<!--rock-end-->`, sheet before `<!--rock-sheet-end-->`): AlgoMingus, AlgoPenderecki, AlgoNeilYoung, AlgoCan, AlgoTelevision, AlgoTalkingHeads, AlgoREM, AlgoSmiths, AlgoRadiohead, AlgoPixies, AlgoAutechre, AlgoAphex. Kraftwerk and Miles Davis were already there.
- `proc/rock.js` (window.Rock), on top of classic.js: GROOVES (rock, half, punk, motorik, can, funk, disco, shuffle, ballad, jazz, break, surf; 16-char strings, k/s/g/h/o/r/t/x/p/c), drums(), gvoice() guitar voicing, strum() (D/U/d/.), arp() (jangle, add9), bass() (roots8, roots4, whole, rootfifth, melodic, octaves, funk, walk, ostinato), riff()/playRiff(), euclid(k, n, rot), progOf(), sections(list, beats) → classic secs, times(), per().
- Each artist file is a Classic style (register); `pre=["jazz","classic","rock"]`, `labs=["jazz","classic","rock"]`. `lab-rock.js`: Groove (drum grid of the last two bars) and Dynamics (loudness over time with section marks).
- New samples: `samples/rock` (FreePats steel-string acoustic, GPL + sample exception; FreePats distorted Fender, CC0), instruments `acgtr` (gain 0.1) and `dgtr` (gain 0.09). core.js: `gs` glide shape (glide over the whole note, for Penderecki glissandi).
- Sung lines use stand-ins, said on each page: violin (Radiohead, R.E.M., Neil Young), muted trumpet (Pixies, Talking Heads), cello (Smiths). Autechre, Aphex and Radiohead's Kid A use modelled synths/drum machines (electronic genres, as with Kraftwerk).
- Balance (busrms4): ebass sits ~10 dB hot in rock mixes, so rock engines use ebass vol ≈0.15, kit ≈2, guitar ≈1.3–1.5.
- MixStroll: 12 ENG entries (spb 0) + recipes canKraft, remainLagos, threnodyKidA, warpTwins, mingusTrane, horseHeat, jangleSummit, cbgbBoston. mixscore: all recipes bad 0.
- Page helper: `/home/claude/work/tools/addrock.py` (PROC_PAGES, route, nav and sheet in one go).

## Screen-lock audio, renew(), lead guitar, Soundstroll feedback store (2026-12-06)
- `ios-audio.js`: `OedioAudio.ticker(fn, ms)` (Web Worker clock), `ahead(visible)` (3 s while hidden), `output(ctx, node)` (master →
  speakers, plus an <audio> element that takes over while the page is hidden, outside iOS), `nowPlaying(info, handlers)`,
  `playbackState()`. core.js and glass (engine.js/ui.js) use them; play/pause from the lock screen.
- core.js: `ProcPlayer.renew(patch)` (new performance on the running clock, used by Soundstroll Radio), `ProcPlayer.nextT`;
  `gs` glide shape; instrument `cap` (lowpass ceiling).
- `lgtr` = recorded FreePats overdriven Fender (rock.dgtr samples, gain 0.085, cap 6500), no waveshaper; Noel: the old one (jazz
  archtop + tanh drive) sounded tinny and synthetic. Rebalanced: Beefheart lgtr vol 1.1, Dead lgtr 1.4. KingSunny's lead is the clean guitar.
- Soundstroll feedback: table `soundstroll_feedback` (darwin/store.py), POST `/darwin/api/soundstroll/feedback` (rate-limited,
  honeypot), owner page `/darwin/soundstroll/feedback` (filter, mark done, CSV).

## 2026-12-06 — Seventy global innovators (Noel's "Global Top 100 Musical Innovators" sheet)
- New family files on proc/world.js (World.def toolkit: ragas, maqamat with quarter tones, pelog/slendro, Messiaen modes, talas, tihai, walk/cells/phrase): raga.js (14), avant.js (17), early.js (7), jazz2.js (11), groove.js (8), beats.js (11), globe.js (2). `after: true` prefixes titles "After …".
- One file holds several engines: PROC_PAGES entries carry `only="algoX"`; _proc_scripts sets window.PROC_ONLY so only that engine starts (all register, so MixStroll sees them). Pages/nav/sheet generated by work/tools/addinnov.py (markers <!--innov-end-->, <!--innov-sheet-end-->); MixStroll ENG entries (spb 0) + pre list extended.
- Samples: samples/world (VCSL CC0 + FreePats accordion CC0), built by work/tools/prepworld.py. Stand-ins (stated on each page): dan tranh for sitar/sarod/veena/oud/qanun, accordion for harmonium/bandoneon/melodica, balafon/vibes/glock/hand bells/gong for gamelan, hand kit for tabla/mridangam/darbuka/riq/kendang. No vocals (hip-hop MCs, qawwali singers): instruments carry the lines.
- Tests: work/famtest.js <file> (all 70 engines, every piece: ok), work/innovsmoke.js <base> [audio slugs] (all 70 pages load, play, no errors; live verified).
- Open: level balancing of the new instruments across the 70 (kbtest/busrms pass not yet run); time-to-first-note on phones still ~20 s on cold sample load.

## 2026-12-06 — No synthesized sounds (Noel: "analog versions of all instruments")
- Every proc instrument is now a recording (samples/analog, built by work/tools/prepanalog.py): moog/lead/seq/soft = analog synths from Kenneth Reitz's Infinite State pack (Moog Sub 37, Korg Monologue, Arturia MicroBrute, Make Noise 0-Coast; single C notes, pitches known per file); strings/pad/drone/hammond = Unitra B-11 transistor organ registers (Karoryfer Caveman Cosmonaut, CC0); edrums = Roland TR-808 (Michael Fischer 1994 set, via smpldsnds/drum-machines); land = NPS field recordings (PD); road = radio aporee recordings on archive.org (PD mark); tape hiss = Sonic Pi vinyl_hiss (CC0); vocoder carrier (AlgoKraft studio, AlgoGlass) = a looped Sub 37 note.
- core.js: synth/edrum circuits removed; held instruments take attack/release; kit `nearest` falls back to the closest drum key; fx/env play recordings (cars panned across); analogBuf(key) fetches the extra recordings. Remaining oscillators are LFOs only (wah, vibrato, tape wow). Test: work/analogtest.js <base> <pages> (counts audible oscillators: 0 everywhere) and work/levels.js (per-instrument level vs the old build).
- Not found as open recordings: a Hammond tonewheel organ (the Unitra organ stands in) and a string machine (the organ's violin register stands in). Wikimedia upload host rate-limits this workspace (429).
- 2026-12-06 (later): the organ (`hammond`, AlgoHead) is now a real Hammond B3 through a Leslie on slow (hammondman, Freesound pack 18844, CC0, mirrored at github.com/frdysf/hammond; loopWide loops nearly the whole note to keep the Leslie's sweep). New `tabla` kit (Sonic Pi tabla strokes, CC0, on bol keys 60-65, the hand kit for the rest) on all raga.js engines except Tansen (frame drum for pakhawaj). Still no open-licence string machine (Solina/Logan/Crumar) recording: the attached Cluster Sound Multiman and Sonic Bloom Mellotron packs forbid server upload / redistribution and non-personal use; the Unitra organ's violin register stays.
- 2026-12-06 (later): `strings` = a 1976 Solina String Ensemble, viola+violin with the ensemble chorus (MFbay, Wikimedia Commons, public domain; six long held notes cut from his chromatic "Stair" recording, loopWide); `pad` = Anode Labs' Mecate (1970s Italian string machine, CC BY 4.0, credited "trimmed and re-encoded"; cello below 57, violin stop above, which sounds an octave over its file name). Noel supplied both downloads (Wikimedia's servers return 429 to this workspace; Mecate needs an email signup). Sources unpacked in /home/claude/ext/sol and /home/claude/ext/mec.

- 2026-12-06: Drone = harmonium C2–C4 every other key (13 notes; Donya Quick, cut by cabled_mess, labels verified spectrally; an earlier self-cut was an octave low — fixed) + Unitra B-11 16-ft bass C1, D#1, F#1, A1 below. Bass synth = Moog Minitaur (8 notes, every 5 st) for the plain take and Korg Mono-Poly Big Bass (13 notes, every 3 st) for the loud take; Modular Samples, Freesound, CC0. Source pack: Noel’s CC0_Drone_Instruments.zip in /home/claude/ext/ccdrone (also combo organ A2–C4, tanpura, shruti box, unused). Levels matched (bass −32.7 vs −32.4, drone −34.6 vs −34.5). Still thin: lead synth, Synthi, sequencer (Infinite State, one C per octave), Solina, glass, talking drum, mbira, electric bass top.

- 2026-12-06 (later): Noel's three packs (01 analog hardware, 02 string machine and drone, 03 acoustic) built by work/tools/prepx.py into samples/xp (manifest key 'xp', 197 files, 14 MB). Pitches measured with work/tools/pitchset.py (YIN); many packs label an octave off (EM-25 8' +12, 4' +24 and 44 cents flat; e-bass −12; balafon, mbira, dan tranh, horn +12). Now: Synthi = Korg Minilogue (18 notes), lead = Jen SX-2000 to C5 + MicroBrute above / MicroBrute bright take, sequencer = MicroBrute Hare Metal, string machine = Elektronika EM-25 (18 notes), electric bass = darkblack 5-string (14), distorted/lead guitar = two CC0 sets (19 each), wine glasses = spectral9 (17), balafon = Hugo Kant CC BY 3.0 (22, credited on globe/beats pages), mbira = VCSL low-B (22). Levels matched per instrument in isolation (levels4.js runs one instrument at a time — running several in one pass lets reverb tails leak into the next). Credits rewritten by _credit_update() at the end of PROC_PAGES. Not used: EM-25 organ, pipe-organ pedals (octave labels inconsistent), Solina short cuts (<1 s), dan tranh and horn (same VCSL/VSCO notes already in use), violin section, growly bass, Korg Mono-Poly pad, MB Strings, Juno-6 pad, SH-2 and Pube basses.
- 2026-12-06 (evening): Packs 04/05 + Iowa horn/trombone → work/tools/prepx2.py → samples/xp2, manifest xp.{sitar, alto, saron, saron_tuning, horn, trombone}. New INSTRUMENTS sitar (pluck, gain 2.5 to match the dan tranh), alto (held), saron (mallet, demung+barung+peking, every blade at its measured dominant-partial pitch). raga.js: every 'dantranh' → 'sitar' (sitar, sarod, veena, tanpura). jazz2.js: every 'saxello' → 'alto' (Ellington, Parker, Ornette, Gillespie). globe.js Supanggah: sarons replace balafon/vibes/glock and the scale is the gamelan's own measured pelog/slendro (World.GAMELAN_CDM), ladder 67–84. Horn: Iowa mf D4–C5 fill the C4–D5 gap; trombone: Iowa mf/ff G4–C5 added. Page text/credits fixed per script in the loop after _credit_update (web.py). Iowa runs cut with work/tools/iowacut.py (horn needs relative threshold −12 dB, 30 ms dips). Not used: folk harp (no range gain over the concert harp), melodica (0.24–1 s), button accordion (inside the current range), shakuhachi (one note), sitar slides. Still open: talking drum, violins above D6, dan tranh ends, Hammond ends, bandoneon, melodica, shakuhachi.
- 2026-12-06 (night): Pack 06 → work/tools/prepx3.py → samples/xp3: melodica instrument (8 notes, CC BY 4.0 fese; beats.js melodica role, Tubby page) and dan tranh = guzheng C2–A2 + VCSL (manifest xp.dantranh). Levels matched (melodica −30.3 = accordion; dan tranh low −49.5 vs mid −48.7). Not used: solo violin C6–C7 (solo violin already reaches 95; section top still open), shakuhachi extracts (bends, not steady notes), edakka (not a talking drum), bandoneon texture (no steady pitch). Still open: talking drum, violin section above D6, dan tranh top, Hammond ends, bandoneon, shakuhachi.
- 2026-12-07: core.js Asynchrony dial (`makeAsync`, key `async` 0–5: Drift, Push, Stutter, Loops, Storm) on every proc engine — applied to r.notes after arrange(), seeded by seed+step, logged like lead; loop layers replay recent steps in 3/5/6/7/9/10/12-step cycles (one at half speed in Storm). radiohead.js: five new pieces (amnesiac, idioteque, pyramid, weird, there) and rhythm/layering helpers (chop, toms, dance, stabs, interlock, drive, echo, swell, riffBass, piano). Soundstroll favorites live in Soundstroll only.
- 2026-12-07: beats.js shared MPC sequencer (PATS letter patterns, per-pad swing/lean/drunk, bar variation, fills, note repeat; record() + pads() chop slices with choke and stutter, bass locked to chops). J Dilla rebuilt as six eras: Ummah 1996, Fantastic Vol. 2 2000, Soulquarians 2000, Welcome 2 Detroit 2001, Ruff Draft 2003, Donuts 2006. W.def piece control becomes a drop-down when an engine has more than four pieces. Next: move Madvillain, Bomb Squad, Shabazz, Antipop and Fly Lo onto mpc(); an 'era' axis for every artist.
- 2026-12-07: Texture lane in core.js (makeTexture, key 'texture' 0–4: Air, Haze, Cloud, Deep): long tones from the pitch classes the piece has just played, on a palette by family (pad, string machine, glasses, violins, harmonium drone) plus a landscape bed (Cloud) and a root/fifth drone (Deep); notes carry shape 'tex'/'tex-swell' and go through kit.texBus → texOut, whose gain follows the music's own level (Kit.mus summing node + musicLevel() analyser; texOut ≈ 36 × music RMS). Measured Deep ≈ +2–5 dB over the music, Haze ≈ +0–2 dB. Recordings only, no AI. innovsmoke.js now counts select-type piece controls.
- 2026-12-07 (afternoon): Texture lane removed (Noel: sounded synthetic). Replaced by two dials in core.js: Room (Dry, Room, Chamber, Hall [default], Plate, Tunnel = measured OpenAIR IRs + EMT 140 plate, samples/ir/*.wav, Kit.setRoom) and Drive (Clean, Tape, Valve, Overdrive, Fuzz = master waveshaper curves with asymmetry for even harmonics, trims measured to keep level within ~2 dB, Kit.setDrive; settings keys fxroom/fxdrive because Piazzolla has its own "drive" knob). Engines can name first instruments (W.def first:) so playback starts before the rest load. Frankenai (beats.js FrankenaiScore, page algofrankenai, MixStroll key frankenai): one theme through Eno, Reich, Glass, Bach canon, raga, Dilla, Kraftwerk, Radiohead, Coltrane movements with a hand-over layer; pieces journey/blend/short; W.def ownTitles option skips the 'After' prefix.
- 2026-12-07 (evening): Frankenai retired as an artist. beats.js: hands(R, k, len) = the movement library (19 movements: eno, reich, glass, bach, raga, dilla, kraft, trane, radiohead, chorale, impress, swing, ballad, acid, gamelan, afro, boom, donut, motorik) + relay/blend. AutomataScore (algoautomata; pieces classical, jazz, electronic, hiphop, world, rock, mashup: 4–5 movements of 16 bars, or 7–8 of 12 in the mashup, peak placed past the middle, blends). OpusScore (algoopus; trappist = TRAPPIST-1 periods (Agol 2021) as rhythm and pitch, conjunction climax; golden = Fibonacci acts, Pisano-7 melody, Euclidean E(3,5)/E(5,8)/E(8,13)/E(13,21), climax at total/φ; kepler = Harmonices Mundi ratios, pitch from angular speed via Kepler's equation, climax at the most consonant moment). opusJudge scores narrative arc, harmony band, rhythm syncopation, theme unity, variety; window.OpusSearch.run(piece, ms) searches seeds; OpusSearch.house = best of ~18–21k candidates per principle (run headless 170 s each, work/opusprecompute.js). W.def first may be a function of the piece (core: cfg.first(settings.piece)).
- 2026-12-07 (night): LabScore (algolab, beats.js labBuild + LAB helpers: voice leading, Longuet-Higgins–Lee syncopation): tension (one harmonic device per section), hypnosis (tempoAt glide 72→60→54→72, binaural drone via event pan e[7] ±1 and a pitch offset of N Hz, 10 s breath swells, 12/15/16-step ostinatos, Shepard scale on piano), groove (patterns searched to target syncopation 0/8/18/44/18, measured value in the label; Witek 2014), chills (frisson triggers in order). Soundstroll /automata/lab.
- 2026-12-07 (late): Made instruments in core.js (for Soundstroll's Instrument maker). INSTRUMENTS type 'made' = up to 3 recorded sources (types piano/mallet/held/bowed/choir/pluck/keys), each {src, level, oct, cents, pan, part: whole|strike|body|fade|grow, rev}; whole {attack, release, bright}. Kit.made() routes each layer's own play() into a per-layer gain via `this._route`; Kit.revNote() plays a reversed copy (e.rbuf) ending on the strike; layers normalised by 1/sqrt(n). Recipes in localStorage 'proc.made' (Proc.made.list/save/define/key, key 'my:<id>'). Per-player control 'swap' ({part: 'my:id', _defs: {key: recipe}}), applied in arrange() after octave folding, logged, carried in sessions/favorites; row "Your instruments" in the Sound card (hidden unless the browser has made instruments or window.PROC_MAKER_URL is set); `?use=<id>[&part=inst]` puts one on a part at load. MIDI program = first source's GM.

## 2026-12-10 — Meister Eckhart megabook (religion section)
Noel asked for Eckhart in the original German and a 19th/early-20th-century translation.
- `meister-eckhart`: Pfeiffer 1857 (Middle High German; scans of the 1906 Göttingen photographic reprint, IA deutschemystiker02pfei, 708 leaves),
  Evans 1924 English vol. I (IA meistereckhart0001eckh = 1947 second impression of the 1924 setting, 512 leaves; the 1924 DLI copy has
  gutter-cropped scans), Büttner 1903 modern German, 2 vols in Fraktur (IA schriftenundpred01/02eckhuoft, volume group `eckhart-buettner`).
- Text layers are Internet Archive OCR, cleaned (running heads and Pfeiffer's line numbers removed, de-hyphenated, long s → s):
  `-transcription` for each. `eckhart-pfeiffer-1857-evans` (layer_of Pfeiffer) = Evans's English on the Pfeiffer page it translates
  (111 of 135 sermon/tractate anchors found in both books; English divided by length inside a segment; substitutes and the six omitted
  sermons noted). Pipeline in scripts/eckhart/ (README). Search index rebuilt.
- OPEN: Pfeiffer's OCR is rough (lost circumflexes, c/e, l/t). Fix = forge pass:
  `python3 scripts/forge_translate.py eckhart-pfeiffer-1857 1 708 "Middle High German (Pfeiffer's 1857 critical edition, with circumflexes)" --no-translation`
  after deleting the OCR file (forge skips pages already present). Not run: this session could not read the Anthropic API key
  (fetching it from Railway variables was blocked). Same could be done for Büttner's Fraktur.
- 2026-12-20: core.js loopOf() now ends a sample loop before the recording fades (first 50 ms window after loopStart+0.3 s whose power is < 0.36 of the start), so held notes on Iowa bow strokes (solo cello, violin, bass clarinet) stay level instead of dipping every loop.
- 2026-12-20: Twelve recorded voices (INSTRUMENTS vgalli, vgluck, vschumann, vcaruso, vchaliapin, vbessie, vrainey, vmamie, vdalhart, vcarson, vguilbert, vsimon; type held, voice: true, loopWide). Sung notes cut from pre-1926 public-domain records: Demucs htdemucs two-stem separation, pYIN pitch track with a 15-frame vibrato average, steadiest take per semitone (work/tools/voxnotes.py), samples/vox/*.mp3 + manifest key "vox", credits in CREDITS.txt. Not yet cast in any engine's score (available through the maker and part swap).

## Add instrument (guests), 2026-12-20
Every player page (artists, Automata, MixStroll/Studio, Radio, Oedio algo pages) has "+ Add instrument" under the Band chips (core.js `guestsNow/guestNotes/buildGuests`, `settings.guests = {list:[{inst,role,vol}], defs}`; max 4).
- A guest takes a role and its notes are derived each step from what the band plays: tune (cfg.lead.parts, else top note per onset), answer (tune one beat later), harmony (inner chord note), bass (lowest), beat (drum hits mapped to the guest kit low/mid/high keys). Notes are tagged part `guest:<role>`.
- Logged via `change("guests")`, so sessions replay exactly; level slider is unlogged (mixer move).
- "Play it on the keys" switches the shared keyboard to that guest (`OedioKeys.refresh(inst)`); keys.js list() includes guests, plays made instruments, and loops short sung notes (`loopWide`).
- Soundstroll: favorites and radio carry `gu`; instcat.js now loads on every page so the picker groups by instrument family.
- Test: work/inst/guest.js (Ma Rainey + tabla on /play/ravi-shankar).

## Smooth sung sustains, 2026-12-20
Voice samples (INSTRUMENTS with voice:true) are rebuilt at load by Kit.smoothLoop (core.js): the steady part (until the level falls 5 dB under the note main level) becomes a 2 s cyclic WSOLA sustain of 60 ms Hann grains, each nudged within 12 ms to line up with the previous one and level-matched; attack plays as recorded; e.buf and e.loop are replaced so score, keyboard and instrument maker all use it. Versus the plain loop: level s.d. over 50 ms halved (1.0-1.8 dB to 0.45-0.9 dB), seam steps smaller (test work/inst/smooth.js). Removed the "Play it on the keys" button on added instruments; the keyboard dial already lists them.

## Sung phrases + keyboard picker, 2026-12-20
- 12 phrase instruments (p<voice>, type "phrase"): six 2-6 s sung lines per singer, cut at breaths from the Demucs vocal stems by work/tools/voxphrases.py; manifest key "voxph" ({f, m, dur}, m = level-weighted most-sung semitone). Kit.play type phrase: shape = phrase index, else phraseFor (phrases within 2 semitones take turns); plays to the note length, fades on release.
- Guest role "Sings phrases" (only role for phrase instruments): a line when the last has ended plus ~1.2 s, on the lowest band onset, its home note moved (max a tritone) onto that bass note; phState resets on restart.
- Keyboard: "Play any instrument on the keys" select under the keys (_keyboard.html #kb-pick, keys.js st.extra), filled by ProcPlayer.pickerHTML; picked instruments join the dial without joining the band.
- Soundstroll catalog: new "Sung phrases" family (instcat.js). Test work/inst/phr.js.

## Rhythm section: four drum machines, 2026-12-21
- Soundstroll /rhythm (templates/soundstroll/rhythm.html, static/soundstroll/drummachines.js, .rh-* in ss.css; nav "Rhythm"): TR-909 style, LinnDrum, DMX style, MPC60 style, each a skin over one step-grid layout (per-lane length = polymeter, accent/ghost/roll/chance steps, Euclid, tune, mutate, swing 50-75%, 16ths/triplets, 16 live pads on keys 1234/qwer/asdf/zxcv with Record, save to localStorage proc.rhythm), "Play it with an artist" → /play/<slug>?drum=<packed>[&keepdrums=1].
- Engine: darwin/algo/proc/rhythm.js (window.Rhythm: PRESETS 30, hits(pat,b0,b1,salt) by beat position, euclid, mutate, pack/unpack, mine/saveMine/all/find); loaded before core.js in _proc_scripts.html.
- core.js: kits dm909/dmlinn/dmdmx/dmmpc (machine:true, exact: no pitch wander, shape = tune in semitones); guest role "pattern" (g.p = pattern, g.rep = replace the band drums), pattern select + "Replace the band drums" in the guest row; ?drum= handled at init.
- Sounds (samples/dm, built by work/tools/drummachines.py; CREDITS): LinnDrum = LM-2 hardware recordings (smpldsnds, public domain); DMX/MPC60 = Virtuosity Drums + VSCO (CC0) through 8-bit mu-law 25 kHz / 12-bit 40 kHz; 909 = TR-808 hardware recordings tuned/shortened + 6-bit 32 kHz cymbals. No openly licensed TR-909, DMX or MPC60 recordings found (909 sets are noncommercial/no-modify; DMX PD soundfont on polyphone.io needs a login and has an unknown author).
- Removed 6 broken 358-byte sample entries from the manifest (jazz/kick_0, waits/tbn_p_50/53, world/frame69_0).
- Tests: work/inst/rhythm.js, rhythm_audio.js, rh_mobile.js, drumguest.js.
- 2026-12-21: Kit.load fetched a kit's pads one after another (~0.4 s each live, ~9 s for a 22-pad machine); now all at once (core.js load: kit branch and layers()).

## Interweaving pass, 2026-12-21
- Band panel "Drum machine" row (.pr-rh, core.js buildRhythm): Off/909/Linn/DMX/MPC60, pattern, Replace the band drums, level, "Edit this pattern" (Soundstroll) → /rhythm?p=&back=<path>[&keep=1]; the Rhythm page shows a bar "Back to <artist> with these drums" (drummachines.js). One machine per band; machines left out of + Add instrument.
- InstPick (darwin/algo/instpick.js, self-styled, loaded by _keyboard.html): search + collapsible family sections (closed by default, current one open), bottom sheet under 640px. Used by + Add instrument (core instGroups) and the keyboard screen.
- Keyboard: the instrument dial is replaced by an LCD screen (#kb-lcd: n/N, section, name) with ◀ ▶ (#kb-prev/#kb-next, arrow keys); tapping it lists Playing now (Lead @lead, band, added, on-the-keys, Your voice @mine) plus every instrument (incl. drum machines; picking one adds it to the keys only). The #kb-pick select row was removed.
- Fixed: artist-page marquee pushed phones to 451px wide (wraps under 600px now).
- Tests: work/inst/weave.js, weave_m.js, oe_weave.js (plus earlier suites, updated for the picker).

## Rhythm round trip + one control size, 2026-12-21
- Every proc page saves its settings to sessionStorage (proc.snap:<path>, plus proc.lastCard {path,name}) on pagehide/hidden and before "Edit this pattern"; returning with ?drum= restores the snapshot (6 h) and swaps only the drum machine, then opens the Band panel, glows the Drum machine row (.pr-rh-new) and says "press Play".
- Rhythm page: #rh-back is a fixed bottom bar ("Play these drums with <artist>") shown for ?back= or the last card open in the tab; full-width button on phones.
- Control standard: buttons, toggles and lists 40px with 14-15px type; help icons 28px (explain.js); Rhythm lane tools 36px. Shared rules at the end of _proc_style.html and _keyboard.html; Soundstroll block at the end of ss.css. .btn.sm is now 40px.
- Phone overflow fixed on Rhythm (desktop-only lane width), Studio (selects max-width 100%), Instruments (minmax(0,1fr) columns, wrapping drive toggle).
- Tests: work/inst/loop.js (both routes back), audit.js (control sizes), ovf_all.js (phone overflow on 9 pages).

## Palette + guest knobs, 2026-12-21
- Soundstroll stage: the Sound, Band (Mix), Keys and Voice drawers are one "Palette" key/panel (stage.html #panel-palette, stage.js): summary tiles (ProcPlayer.palette(): room/drive, band or Studio lanes, added instruments with octave, drum machine + pattern, keys instrument, voice takes), sticky section tabs (.pal-nav, lit by IntersectionObserver; #sound/#band/#keys/#voice deep links still work), sections .pal-sec with the old data-slots. Keys now: Palette, Learn, Save, About.
- Added instruments: a knob row per card (Level, Reverb, Echo, Tone, Drive, Octave; drum machine row without Octave). core.js knob() (drag/scroll/arrows/PageUp/Home/End, double-click resets), g.fx {rev, echo, tone, drive, oct}; octave reshapes the part (logged), the rest are mixer moves.
- Each added instrument has its own channel: Kit.guestBus/guestLevel/guestFx (level → low-pass → waveshaper → panner, beat-timed echo, own reverb send); the score routes parts "guest:*" there, so a guest never changes the band part on the same instrument (also fixed: adding a band instrument as a guest failed to connect).
- .ag-seg (piece chooser etc.) wraps as 40px chips on phones.
- Tests: work/inst/palette.js, pal_m.js, studio_pal.js, dbg_tabla.js.

## Expand, 2026-12-22
- Button beside Play on every player (core.js #pr-expand after #pr-play; glass/ui.js #ag-expand; stage.js moves it into the launch area). Each press = one more level (1 ornaments + echoes, 2 + octave leaps, repeated-note figures, harmony a third/sixth under, 3 + phasing copy drifting a sixteenth per two bars, bar pedal, thinned inner parts), fourth press off. Logged setting `expand` (+ expandSeed) so sessions replay exactly (185/185).
- Engine: darwin/algo/expand.js Expand.make({seed, step, level, pitched, range, pan, skip}); uses only pitch classes in current use (fading count, 0.94/step, ≥30% of the most used), never touches added instruments (guest:*) or sung syllables/drums in Glass. Favorites/radio carry `ex`.
- Tests: work/inst/expand.js, expand_replay.js, expand_many.js, expand_glass.js, expand_pcs.js.
- 2026-12-22: fixed a load-time error on slow pages (Palette summary read OedioKeys.instNow() before the keyboard adapter existed); instNow() now returns null until ready.

## Drum Expand, 2026-12-22
- Rhythm.expand(pat, hits, b0, b1, level, salt, pads) in proc/rhythm.js: 1 snare ghosts, hat fills, flams on accents; 2 + hat rolls, kick pickups, open-hat lifts, crash at each 4-bar phrase, tom fill on its last beat; 3 + 3-against-4 layer (rim/cowbell/conga), snare anticipations, stuttered hats every second bar. Pattern untouched; hash-based so replays match; only pads the kit has.
- Level lives on the pattern (pat.ex; packed as "e" in ?drum= links), so it travels between the Rhythm page and artist cards.
- Rhythm page: #rh-expand beside Play, LCD shows EXP n, kept when choosing another preset. Artist card Drum machine row: .pr-rh-exp button (logged via setGuests; lamps update at once).
- Guide: Rhythm tour step + beacon for drum Expand. Test: work/inst/drumexp.js.

## Match my pace (2026-12-23)
- `static/darwin/algo/pace.js` (window.Pace): step detection from `devicemotion` (gravity-removed bounce, adaptive peaks, median of last 8 intervals), iOS permission, Screen Wake Lock held while on. If no moving readings arrive in 1.2 s it falls back to Tap mode (button + T key).
- `Pace.attach(afterBtn, {id, natural(), set(f)})` puts the button beside Expand; picks spm, spm/2 or spm*2 nearest the piece's natural bpm, factor clamped 0.5–2, sent only on >2% change.
- proc/core.js: `settings.pace` divides `stepSec()`; logged through change/apply so replays match. glass/ui.js: `stepDur` divides by `settings.pace`.
- Loaded by `_proc_scripts.html` and `_glass_body.html`; styles in `_proc_style.html` / `_glass_style.html`.
- Test: /home/claude/work/inst/pace.js, pace2.js, pace_rate.js (synthetic DeviceMotionEvents; grant 'accelerometer' in the context or the probe sees nothing).

## Fold / screen-switch keep-alive (2026-12-23)
- ios-audio.js: while a player reports playbackState('playing'), a worker-ticker watchdog (1 s) plus resize/orientation/devicePosture/viewport-segments/focus/visibility/devicechange events resume suspended contexts and re-play the paused background <audio> element. Folding a Z Fold paused them and nothing restarted them while hidden. Test: work/inst/fold.js.

## Field voices from the Lomax 1939 recordings (2026-12-26)
- Six phrase instruments (core.js lvhall, ltruvillion, lhudson, lgriffin, lparchman, lsuarez; manifest voxph.*; samples/vox/l*_ph_NN.mp3), cut from LoC AFC 1939/001 discs (no known U.S. copyright).
- Pipeline: download from tile.loc.gov slowly (bursts get 5xx or truncated files: check sizes); mono + 70 Hz high-pass; noisereduce stationary (prop 0.7) for disc hiss; Demucs only where there is a guitar (Suarez); tools/voxphrases_field.py = voxphrases with an adaptive gate (floor + GATE·(loud − floor)), BRIDGE/MIND/VP env knobs and a "held" filter (share of frames with < 0.25 semitone change ≥ 0.55) that keeps speech and announcements out. Hollers needed GATE=0.12 BRIDGE=0.32 MIND=1.5 VP=0.05. Iron Head Baker gave too few clean lines and was left out.

## Voice lanes and turntables (2026-12-26)
- proc/rhythm.js: a track may carry { vox: <phrase instrument>, line, at (s), len (beats) } with v = Rhythm.VOXV (200)+; hits() passes h.vox; pack/unpack carry it as a 4th field. core.js Kit.play phrase branch takes shape { line, at } as a chop (4 ms fade-in, quick release); the band's pattern guest plays vox hits (loads the voice on first use).
- algo/decks.js (window.Decks): two turntables, each with its own voice picker (record = the singer's phrase lines end to end with 0.35 s gaps), an AudioWorklet ('oedio-deck') reading the record at any rate incl. negative; drag = scratch (angle → seconds of record, 1.8 s per turn), release = motor ramp; crossfader (equal power), Cut buttons, level, pitch ±12%, Cue, Next line. Decks.mount(el, {audio}) / Decks.button(after, {id, audio}) (pop-up dialog). Loaded by _proc_scripts.html and _glass_body.html; band panel button #pr-decks, Glass #ag-decks after the instrument chips.
- 2026-12-26: band instruments: .pr-ens-tools above #pr-chips with Select all / Deselect all and a toggle per family (Soundstroll catalog family, else by type; aria-pressed true/mixed/false). Deselect all = settings.hush (logged): band notes dropped, guests still derived from the score. Test: work/inst/ens.js.

## Drum machine Tempo dial (2026-12-26)
- static/darwin/algo/proc/core.js: the band card's drum machine knob row has a Tempo dial (g.tempo on the pattern guest: pattern beats per beat of the piece, 0.5–1.5, clicks at ½ ⅔ ¾ 1 4⁄3 1½, label shows the bpm). The pattern guest scales its window (tf/unit) and offsets (unit/tf). Jazz pieces read the beat double, so ½ brings the machine down to the swing. Verified live on soundstroll.com (Miles Davis: 112 → 57 hits per 8 s at ½; phone overflow 0).

## Folkways player, guitars from the 1939 discs, auto crossfader (2026-12-27)
- proc/folk.js (AlgoFolkways, PROC_PAGES["algofolk"]): plays window.FOLK_REC {id, title, url, secs, bpm} through the artist player. The disc is cut into bars on its measured tempo; each bar is a note on the new core.js 'tape' instrument type (folkrec), which plays its stretch of the buffer at rate = stretch length / time the score gives it, so tempo and pace act like a turntable's pitch; 25 ms overlaps; level normalised per disc (target raw RMS 0.05). Kit loader accepts absolute URLs (tile.loc.gov, CORS *). 'tape' is excluded from guests' pitched sources and from Expand. Soundstroll route /folkways/play/<afs>.
- Guitars: tools/guitarnotes.py (single notes from the instrument stem of htdemucs --two-stems vocals; GSTEM=no_vocals.wav VSTEM=vocals.wav MINLEN=0.2 SD=0.5 VOICED=0.5 BLEED=0.9) and tools/guitarlicks.py (2-5 s licks where the singer is silent). samples/fgtr/, manifest "fgtr" (v=8): pluck gcasey, ggoodwyn, gsuarez, gchains, ggarnett; phrase lcasey, lgarnett. Old strummed discs give few clean notes (4-8 roots each); htdemucs_6s's guitar stem was nearly empty on these discs.
- decks.js: Auto fader select (Every beat, Every half beat, Two beats each, Transformer 16ths on the cut gains, Sweep over a bar), scheduled 0.25 s ahead on the deck gains from opts.clock() → {spb, at} (core.js, glass ui.js and /rhythm pass their beat; else its own 120 bpm), beat origin fixed and re-anchored on >20 ms drift.
- 2026-12-27: electric guitars re-recorded: guitar (FSBS jazz), rgtr and steel (FSBS clean), new cgtr Crunch guitar (FSBS dist1); FreePats Fender Stratocaster banks, CC0, prepared by tools/prepstrat.py into samples/strat (loud + soft layers, 0.42 s staccato), manifest v=9. The old archtop + waveshaper drive is gone (it sounded synthetic).
- 2026-12-27: no sustain stutter. The WSOLA sustain builder is now a pure function SUSTAIN(channels, sr) in core.js (exported as Proc.SUSTAIN) and is used for every bowed and held recording (not just voices): rebuilt in a background worker right after an instrument loads (Kit.idleSmooth, Blob worker), and at play time if a long note comes before the worker. Its loop now starts once the note has reached 80% of its level, so slow bows and section swells play as recorded and the sustain no longer dips each time round (Iowa violin: level s.d. 1.56 → 0.63 dB; violins section 3.08 → 2.54; flute 1.40 → 0.82). loopWide instruments (organ, string machine, voices' own) are unchanged. Tests: work/inst/smooth2.js, enoplay3.js.
- 2026-12-27: sustain audit of all 49 sustaining instruments (work/inst/susaudit.js: 6 s held notes, level s.d./jumps/dips per bus). Fixes: SUSTAIN keeps its grains out of dips in the recording (rubbed glass 8.4 → 1.2 dB jumps, Hammond short takes 4.7 → 1.0, accordion, violins/cellos sections); loopWide instruments with takes under 3 s (Hammond) and the choir are rebuilt too. tools/samplefix.py (log: tools/samplefix_2026-12-27.log) trimmed 33 takes that started 0.25-2.7 s late (Iowa cello mf/pp, choir) and levelled 119 sustained takes more than 6 dB off their layer's median (horn, saxes, reeds, organ, strings). Remaining by design: the drone's slow swell, accordion musette beating (now softer).

## 2026-12-28: pitch labels, levels and wind phrasing (from Noel's user feedback: tuning a little off, some sounds like 8-bit MIDI)
- Pitch labels: the first detector rounded to whole samples at 22,050 Hz, so labels drifted sharp or flat with height. `tools/pitchlabels.py`
  corrected ~600 (two measurements must agree); a third method confirms notes >10 cents out fell from 192 to 11. Left alone: gamelan,
  mbira, balafon, toy piano, choir.
- Levels: soft and loud sets were recorded 11-21 dB apart on trumpet, Harmon, tuba, viola, cellos, double bass, marimba, upright piano,
  pizzicato and dan tranh. `tools/samplelevels.py` writes a trim `lv` in the manifest (gap now 6 dB); Kit.play multiplies by it.
- Winds (`wind: true` in INSTRUMENTS): Kit.phrase slurs notes that follow on, tongues repeats, leaps and accents, takes a breath after
  about 6 s; Kit.take avoids the same recording twice running; Kit.speaks trims slow swells inside a phrase; brighter filter.
  Only for score notes (kit._scored), not the keyboard. Ornette Coleman's free solos now have phrases and rests (his old favorites differ).
- Fixed: Kit had two methods named `tape` (cassette, folk recording), which silenced Sparklehorse; the folk one is `tapeNote`.
- Not done: short notes for alto, flute, horn; a second piano loudness; Fine tune dial; folk play-along bars still shift pitch with tempo.
- Saxes (Noel, 2026-12-28: "a little fake, digital"): instruments with `body` (Hz) pass through Kit.horn (low-mid and bell EQ, softer edge, tube curve, early reflections cut from ir/chamber.wav) on band, added and guest buses; Kit.alive gives each note a scoop, swell, drift and late vibrato. ir/room.wav is 69% direct sound, useless as a room.

- 2026-12-28: `proc/scenes.js`: Picture | Notes switch on every algo tab (details in the Soundstroll STATUS.md). New engines: add a line to WHO in scenes.js.
- 2026-12-28: `tune.js` (Fine tune), core.js STRETCH for recordings, samples/plus via tools/preplayers.py (details in the Soundstroll STATUS.md).
- 2026-12-28: introductions, notes, Learn captions and control help on the algo tabs rewritten shorter and plainer (house style in the Soundstroll STATUS.md).

## Voice recorder loop (2026-12-29)
- voice-studio.js: Loop record (#wr-lrec) / Loop it (#wr-loop) / Length (#wr-lbars: Fit, 1, 2, 4, 8 bars) / progress bar / Nudge ±150 ms.
- Bars come from ProcPlayer.timeline downbeats (bibOf as in keys.js), counted as they are scheduled (~0.35 s ahead) by a 40 ms
  OedioAudio.ticker; every cycle starts on a counted downbeat, so the loop follows tempo changes. Unmarked engines: 4-beat bars
  from settings tempo; nothing playing / AlgoGlass (VoiceHost): the take loops at its own length (LP.free).
- Loop record: starts the music if stopped, opens the mic, records from the next downbeat; fixed length ends on the bar line
  after the last bar (+0.4 s tail folded onto the start); Fit = press again → nearest bar line. Buffer start = downbeat −
  mic open time + base + output latency. Recording again while a loop plays overdubs Voice 2 for one cycle.
- chain(…, cut {off, len}) starts a take part-way and fades it at the cycle end (treatment tails ring on); first cycle after
  recording joins mid-cycle. Per-voice Stop mutes in the loop, Play unmutes. Pitch, Harmonize, Clone work on loop takes.
- Tests: work/inst/loop.js, loop2.js <base> <slug> (fake mic; cycle starts 0 ms from bar lines on Fela).

## Harmonium with drone stops (2026-12-29)
- Samples: Euterpea Studio harmonium (Yale), sampled by Evan Yerburgh, CC0 (github.com/evanyerburgh/euterpea-harmonium).
  tools/prepharmonium.py SRC → glass/samples/harmonium (30 notes, 6 s each, manifest "harmonium".p with measured m + lv;
  3 drone reeds drone_49/51/56 = C#3 D#3 G#3). The source files are named an octave low (C1 sounds C2: only even
  harmonics of the label); F3, G#1, G#2 are empty; "D1" is really D3 (skipped).
- core.js: INSTRUMENTS.harmonium (held, 36-79); Kit.droneBuf(i); Proc.Drones (stops Sa/Re/Pa = the built C#/D#/G#,
  "Sa on" retunes all three ±6 semitones, level × DRONE_TRIM 0.45); each stop = overlapping passes through its recording,
  equal-power 1.2 s crossfades scheduled 3 s ahead (a plain loop of an mp3 clicks at the seam: encoder padding).
  Proc.Drones.panel(kit, outFn) builds the self-styled controls.
- keys.js shows the stops under the keyboard while the harmonium is on the keys (key from st.ad.scale()); OedioKeys.choose exported.
- Tests: work/inst/hm.js, hm2.js, seam.js (no clicks over 30 s; Sa on D measured 146.7 Hz).

## Kirtan family (2026-12-29)
- proc/kirtan.js (World.def on world.js; TALA gained keherwa and dadra): algosnatam (Snatam Kaur: mantras, flute for voice,
  guitar, Devotion knob), algokrishnadas (cello voice, slow→frenzy→slow, Frenzy knob), algojaiuttal (reggae/funk/six-eight/
  ballad band under the chant, Groove knob), algonirmalsingh (gurbani shabad in its raag: alap, rahao returning, partal, tihai).
  All use the real harmonium (melody doubling + drone stops as a 'drone' role) and choir for the sangat; kartals = hand kit 72.
- Registered: PROC_PAGES (script "kirtan"), route list, base.html nav, mix.js (+ "kirtan" in MixStroll pre), scenes.js.
- Levels (bus rms while chanting): lead ≈ harmonium ≈ −30 dB (flute/violin/viola are quiet recordings: vol 2-2.4, harmonium 0.5).
- Test: work/inst/k1.js (every piece × 6 seeds builds inside its sections; pages play), lv.js (bus levels).
- 2026-12-30: Snatam Kaur reworked (Noel: "sounds more like Irish music"; flute lead + plain major + dadra at 66 + guitar
  strums read as a jig). Now: lead = new instrument vsoft (one soprano's 6 s steady "ah" tones from the choir's S set,
  alto below middle C; loopWide; sustain s.d. < 1 dB, work/inst/sus.js), ragas Kafi/Yaman/Desh/Bhairav, 58 bpm keherwa,
  notes 3-8 s with strong meend, tanpura (sitar) + harmonium drones throughout, harmonium an octave under the voice, violin
  answering in the gaps, tabla from the third section at low density, no guitar. Mix (bus rms): voice −29, harmonium −35,
  choir −39, tanpura −44 dB. (VocalSet's own zip on Zenodo is reachable with remotezip range reads; its scale notes are
  ~0.5 s, too short to hold — the epic-choir long tones are better.)

## 2026-12-30 — Harmonium bellows, no long-press menus on keys
- Proc.Kit.windFor: instruments with `drones` (harmonium) get a gain stage (kit.wind) after the bus level, so keys and drone stops share it.
- Drones.panel: "Bellows" pump strip (range input, any stroke direction adds air ×0.6, reservoir leaks 0.22/s), air meter, "Steady air" toggle (default on; pumping turns it off). Gain = 0.05 + 0.95·air^0.7, silent at empty. "Level" renamed "Drone level".
- keys.js: contextmenu/selectstart/dragstart prevented (capture) on #kb-keys; _keyboard.html adds -webkit-touch-callout:none.
- Bellows rework (same day): now a separate element (Drones.panel → D.bel) placed directly above the keys at the left, slanted −24°, for the left forefinger to strum. Pointer distance in any direction pumps; air eases in (τ 0.25 s), leaks 0.24/s·(0.35+0.65·air), gain = air^0.6 updated per animation frame (max step ≈0.013/frame). Space/arrows pump from the keyboard. Callers must remove D.bel with D.el.
- Bellows aligned to the keys' left edge on artist pages (keys.js align + ResizeObserver), sitting flush on the keys.

## 2026-12-30 — Big keys and haptics
- keys.js: localStorage prefs `kb.big` / `kb.haptic` (shared with Soundstroll's bench keyboard). Big = C to F an octave up (11 white keys), .kb-keys.big 210px (200px on phones). Haptics: navigator.vibrate(12) on key strike and on sliding to a new key; checkbox shown only on coarse-pointer devices with vibrate (Android; iOS Safari has no web vibration).
- Bellows dynamics (later same day): leak ∝ pressure (0.5·air + 0.01 per s), pump 0.125 per strip-length of finger travel, gain = 10^(−40(1−√air)/20). Measured: gentle strumming ≈ −31 dB, steady ≈ −15 dB, hard ≈ 0 dB.
- Haptic tick lengthened 12 → 30 ms (12 ms is too short for many phone motors); turning Haptics on gives an 80 ms test buzz.
- Haptics self-test: the Haptics box shows on every touch device; ticking it sends an 80 ms buzz and reports (kb-hap-out / .kb-hapout) whether the browser has no vibration API, refused, or sent it. A refused key tick is retried on pointer release.

## 2026-12-30 — Chord chart on the keys
- darwin/algo/chordshow.js (ChordShow.panel/paint/identify): "Show chords" toggle, root + type (major, minor, major 7th, minor 7th, dominant 7th, as on a beginner's chart), Play it; one root-position voicing lit green (root darker), the same notes in other octaves outlined; prefs in localStorage kb.ch.*. Artist keyboard: #kb-chords above the keys (sounding pitch = key + octave + transpose). Loaded before keys.js in _proc_scripts/_glass_body.

## 2026-12-31 — Locked Samsung playback; per-footfall hook
- ios-audio.js: the hidden-page MediaStream <audio> route (live muted while hidden) is gone; outside iOS a "carrier" <audio> plays a 12 s near-silent WAV loop (±1 bit at 16-bit) whenever a player reports playbackState('playing') (started in a tap, paused on stop), so Chrome posts its media notification (foreground service) and Samsung doesn't suspend the page; web audio keeps playing to ctx.destination. OedioAudio.carrierPlaying for tests.
- pace.js: Pace.onStep(t, power) on every detected footfall or tap.
