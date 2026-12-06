/* AlgoKingSunny: jùjú built the way King Sunny Adé and his bands (the Green Spot Band, the African Beats) built it, on
   recorded instruments. What is taken is the method, never a melody, lyric or recording:
   · A web of electric guitars, each with its own small part: a tenor guitar cycling through the chord in a picked
     ostinato (from highlife and palm-wine guitar), a rhythm guitar chopping the offbeats, a lead guitar answering in
     thirds; in the 1980s band a Hawaiian pedal steel sliding between notes.
   · The talking drum (dùndún), which "speaks": Yoruba is a tonal language, so phrases are built from low, mid and high
     tones with glides between them, calling to the band and answering it. Here: real frame-drum and bongo strokes,
     pitch-bent as the player bends the drum by squeezing its strings.
   · Agogo bell, shekere and congas in interlocking cycles over a relaxed four; a bass that walks the chords.
   · Major keys and highlife changes (I–IV–I–V and their relatives), sung in call and response (here: lead guitar and
     steel call, the guitars answer in thirds; no synthetic voices).
   · Songs run together as a medley, joined by talking-drum bridges, each in a new key; the 1980s records drop into
     dub, the band thinned to drums, bass and talking drum with echo. */
(function () {
  'use strict';
  const I = () => window.Proc.INSTRUMENTS, rng = window.Proc.rng;
  const NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const fold = (m, r) => { while (m < r[0]) m += 12; while (m > r[1]) m -= 12; return m; };
  const fit = (m, inst) => fold(m, I()[inst].range);
  const pick = (ens, list) => list.find(x => ens.includes(x)) || null;
  const MAJ = [0, 2, 4, 5, 7, 9, 11], ROMAN = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
  function chord(key, d) {
    const m = d.match(/^(ii|iii|vi|I|IV|V)(7)?$/), lower = m[1] === m[1].toLowerCase(), root = (key + ROMAN[m[1].toUpperCase()]) % 12;
    const tones = lower ? [0, 3, 7] : m[2] ? [0, 4, 7, 10] : [0, 4, 7], scale = MAJ.map(x => ((x + key - root) % 12 + 12) % 12).sort((a, b) => a - b);
    return { root, bass: root, tones, scale, sym: NAME[root] + (lower ? 'm' : '') + (m[2] || ''), deg: d };
  }
  const PROGS = [['I', 'IV', 'I', 'V'], ['I', 'I', 'IV', 'V'], ['I', 'V', 'I', 'IV'], ['I', 'IV', 'V', 'I'], ['I', 'vi', 'IV', 'V'], ['I', 'I', 'V', 'V'], ['IV', 'I', 'V7', 'I']];
  const ERAS = { green: { name: 'Green Spot Band, 1967–74', tempo: [124, 134], steel: 0, dub: 0, talk: 0.7 }, beats: { name: 'African Beats, 1975–88', tempo: [112, 122], steel: 1, dub: 1, talk: 1 } };
  const W1 = ['Ọjà', 'Èkó', 'Ìbàdàn', 'Ọ̀rẹ́', 'Ayọ̀', 'Ìfẹ́', 'Àlàáfíà', 'Ọdún', 'Ìmọ́lẹ̀', 'Oòrùn'], W2 = ['Synchro', 'Highlife', 'Medley', 'Dance', 'Groove', 'Praise', 'Celebration', 'Morning', 'Road', 'Party'];
  const SECTIONS = { intro: 'Guitars enter', song: 'Song (call)', chorus: 'Answer in thirds', talk: 'Talking drum', steel: 'Pedal steel', dub: 'Dub', bridge: 'Talking-drum bridge' };
  // a talking-drum phrase: Yoruba-like tones (low, mid, high) with glides between, on the sixteenth grid
  function talkPhrase(R) { const out = []; let at = 0; const n = 4 + Math.floor(R() * 6); for (let i = 0; i < n && at < 15; i++) { const tone = Math.floor(R() * 3); out.push([at, tone, R() < 0.45 ? (R() < 0.5 ? 2 : -2) : 0]); at += [1, 1, 2, 2, 3][Math.floor(R() * 5)]; } return out; }

  class KingSunnyScore {
    constructor(seed) { this.seed = seed; this.R = rng(seed ^ 0x5c0); this.step = 0; this.ctl = { era: 'beats', tempo: 0, talk: 60, steel: 60, dub: 50, ens: [] }; this.P = null; }
    sig() { return this.ctl.era; }
    tempo() { return this.ctl.tempo || (this.P ? this.P.tempo : 120); }
    stepSec() { return 60 / Math.max(60, this.tempo()); }
    cast() {
      const e = this.ctl.ens || [];
      return { drums: pick(e, ['kit']), bass: pick(e, ['ebass', 'upright']), tgtr: pick(e, ['guitar', 'rgtr', 'lgtr', 'piano', 'rhodes']), rgtr: pick(e, ['rgtr', 'guitar']), lead: pick(e, ['guitar', 'lgtr', 'steel', 'vibes', 'piano', 'rhodes']),
        steel: pick(e, ['steel', 'lgtr']), talk: pick(e, ['talk']), perc: pick(e, ['afro', 'perc']), keys: pick(e, ['vibes', 'rhodes']) };
    }
    song(R, key) {
      const r = a => a[Math.floor(R() * a.length)], prog = r(PROGS), V = [...prog, ...prog].map(d => chord(key, d)), C = [...r(PROGS), ...r(PROGS)].map(d => chord(key, d));
      // parts: the tenor guitar's two-bar picked ostinato (chord-tone index, octave), the rhythm guitar's chops, the melody
      const ost = []; for (let s = 0; s < 32; s++) if (s % 2 === 0 || R() < 0.35) ost.push([s, Math.floor(R() * 3), R() < 0.3 ? 12 : 0]);
      const mel = []; let at = 0, deg = 2; while (at < 64) { const len = r([2, 2, 3, 4, 4, 6]); if (R() < 0.8) { deg = Math.max(0, Math.min(9, deg + r([-2, -1, 1, 2, 0, 3, -3]))); mel.push([at, len, deg]); } at += len + r([0, 0, 1, 2]); }
      return { key, title: `${r(W1)} ${r(W2)}`, verse: V, chorus: C, ost, mel, talks: [talkPhrase(R), talkPhrase(R), talkPhrase(R)] };
    }
    build() {
      const R = this.R, era = ERAS[this.ctl.era], r = a => a[Math.floor(R() * a.length)];
      let key = r([7, 2, 0, 9, 5]); const songs = [];
      for (let i = 0; i < 3; i++) { songs.push(this.song(R, key)); key = (key + r([5, 7, 2, 10])) % 12; }
      const segs = [];
      songs.forEach((s, i) => {
        if (i === 0) segs.push([i, 'intro', 4]);
        segs.push([i, 'song', 8], [i, 'chorus', 8], [i, 'talk', 8]);
        if (era.steel) segs.push([i, 'steel', 8]);
        segs.push([i, 'song', 8], [i, 'chorus', 8]);
        if (era.dub && i === 1) segs.push([i, 'dub', 8]);
        if (i < 2) segs.push([i, 'bridge', 2]);
      });
      this.P = { sig: this.sig(), songs, segs, si: 0, segT: 0, tempo: era.tempo[0] + Math.floor(R() * (era.tempo[1] - era.tempo[0])), perf: this.P ? this.P.perf : 0,
        bell: r([[0, 2, 4, 5, 7, 9, 11, 12, 14], [0, 3, 6, 8, 10, 12, 14], [0, 2, 3, 6, 8, 10, 11, 14]]), conga: [...Array(16)].map((_, i) => i === 6 || i === 7 ? 63 : i === 14 ? 64 : i === 15 ? 64 : i % 4 === 2 && R() < 0.4 ? 65 : 0) };
    }
    advance() {
      const c = this.ctl, R = this.R, era = ERAS[c.era], talkAmt = c.talk / 100 * era.talk, steelAmt = c.steel / 100 * era.steel;
      if (!this.P || this.P.sig !== this.sig()) this.build();
      let P = this.P; if (P.si >= P.segs.length) { const perf = P.perf + 1; this.build(); P = this.P; P.perf = perf; }
      const [sgi, kind, bars] = P.segs[P.si], S = P.songs[sgi], segLen = bars * 4, bar = Math.floor(P.segT / 4), bib = P.segT % 4, prog = P.segT / segLen;
      const L = kind === 'chorus' ? S.chorus : S.verse, ch = kind === 'bridge' ? chord(P.songs[sgi + 1].key, 'V') : L[bar % L.length], X = this.cast(), notes = [];
      const push = (inst, m, len, vel, part, off, pan, shape) => { if (inst && isFinite(m)) notes.push([inst, I()[inst].drum ? m : fit(m, inst), len, Math.max(0.05, Math.min(1, vel)), part, off || 0, pan === undefined ? null : pan, shape]); };
      const six = fn => { for (let s = 0; s < 4; s++) fn(bib * 4 + s, s / 4); };
      const dub = kind === 'dub', thin = dub || kind === 'bridge';
      const tone = (tn) => [0, 3, 7][tn];
      // drums: light, steady; the dub keeps kick and rim
      if (X.drums && kind !== 'intro') six((s, o) => {
        if (s === 0 || s === 8) push(X.drums, 36, 0.3, 0.6, 'drums', o); if (s === 4 || s === 12) push(X.drums, dub ? 37 : 38, 0.3, dub ? 0.5 : 0.45, 'drums', o);
        if (!dub && s % 2 === 0) push(X.drums, 42, 0.15, s % 4 === 0 ? 0.45 : 0.32, 'drums', o);
      });
      // percussion: agogo bell cycle, shekere, congas
      if (X.perc && kind !== 'intro') six((s, o) => {
        const s2 = s + (bar % 1) * 16;
        if (X.perc === 'afro') { if (P.bell.includes(s2)) push(X.perc, s2 % 8 === 0 ? 68 : 67, 0.2, 0.62, 'agogo', o); if (!dub) push(X.perc, s % 2 ? 70 : 69, 0.15, s % 4 === 2 ? 0.45 : 0.25, 'shekere', o); if (P.conga[s] && !thin) push(X.perc, P.conga[s], 0.2, 0.5, 'congas', o); }
        else if (s % 2) push(X.perc, 70, 0.15, 0.3, 'shekere', o);
      });
      // bass: roots and approach notes, walking the highlife changes
      if (X.bass && kind !== 'intro' || (X.bass && bar >= 2)) { if (bib === 0) push(X.bass, fold(ch.root, [31, 45]), 0.8, 0.7, 'bass', 0); if (bib === 2) push(X.bass, fold(ch.root + 7, [31, 47]), 0.5, 0.55, 'bass', 0); if (bib === 3 && !dub) { const nx = (kind === 'bridge' ? ch : L[(bar + 1) % L.length]).root; push(X.bass, fold(nx + (R() < 0.5 ? -1 : 2), [31, 47]), 0.3, 0.5, 'bass', 0.5); } }
      // tenor guitar: the picked ostinato
      if (X.tgtr && !dub) for (const [s, k, o] of S.ost) if (Math.floor(s / 4) === (bar % 2) * 4 + bib) push(X.tgtr, fold(ch.root + ch.tones[k % ch.tones.length] + o + 60, [57, 79]), 0.2, 0.42 + 0.1 * (s % 4 === 0), 'tenor guitar', (s % 4) / 4);
      // rhythm guitar: the offbeat chop
      if (X.rgtr && !thin && (kind !== 'intro' || bar >= 1)) six((s, o) => { if (s % 4 === 2) ch.tones.slice(0, 3).forEach((x, i) => push(X.rgtr, fold(ch.root + x, [55, 71]), 0.12, 0.4, 'rhythm guitar', o + 0.004 * i)); });
      // the song: lead guitar calls; the answer in thirds
      const melNow = S.mel.filter(n => Math.floor(n[0] / 4) % 16 === (bar % 4) * 4 + bib);
      const scaleNote = d => { const sc = MAJ.map(x => (x + S.key) % 12); let m = 60 + S.key; for (let i = 0; i < d; i++) { m++; while (!sc.includes(m % 12)) m++; } return m; };
      if (kind === 'song' && X.lead) for (const [at, len, d] of melNow) push(X.lead, scaleNote(d) + 12, len * 0.24, 0.82, 'call', (at % 4) / 4, null, X.lead === 'steel' ? 'slide' : undefined);
      if (kind === 'chorus') for (const [at, len, d] of melNow) { push(X.lead, scaleNote(d) + 12, len * 0.24, 0.55, 'answer', (at % 4) / 4); push(X.tgtr, scaleNote(d + 2) + 12, len * 0.24, 0.45, 'answer', (at % 4) / 4); }
      // pedal steel: swells and slides between chord tones
      if (X.steel && (kind === 'steel' || (kind === 'song' && bib === 2 && bar % 2 === 1 && R() < steelAmt)) && era.steel) {
        if (kind === 'steel' ? bib % 2 === 0 : true) { const m = fold(ch.root + ch.tones[Math.floor(R() * 3)] + 12, [62, 84]), gl = R() < 0.6 ? (R() < 0.5 ? 2 : -2) : 0; push(X.steel, m, kind === 'steel' ? 1.8 : 1.2, 0.6, 'steel', 0, null, gl ? `gl${gl > 0 ? '+' : ''}${gl}` : 'swell'); }
      }
      // talking drum: answers between the calls; its own feature; the bridge; the dub
      if (X.talk) {
        const ph = S.talks[(bar + (kind === 'talk' ? 1 : 0)) % S.talks.length], base = fold(ch.root + 48, [48, 60]);
        const active = kind === 'talk' || kind === 'bridge' || dub || (kind === 'song' && bar % 2 === 1 && R() < 0.3 + 0.7 * talkAmt) || (kind === 'chorus' && bar % 4 === 3 && R() < talkAmt);
        if (active) for (const [s, tn, gl] of ph) if (Math.floor(s / 4) === bib) {
          if (kind === 'song' && s < 8) continue;
          const vel = (kind === 'talk' || kind === 'bridge' ? 0.85 : 0.65) * (0.8 + 0.2 * R());
          push(X.talk, base + tone(tn), 0.35, vel, 'talking drum', (s % 4) / 4, null, gl ? `gl${gl > 0 ? '+' : ''}${gl}` : (R() < 0.25 * talkAmt ? 'gl+2:-2' : undefined));
        }
        if (kind === 'bridge' && bar === bars - 1 && bib === 3) for (let k = 0; k < 4; k++) push(X.talk, base + 7, 0.12, 0.6 + 0.1 * k, 'talking drum', k / 4, null, `gl+${1 + k}`);
      }
      // keys (vibraphone), the 1980s colour: sustained chord tones in the choruses
      if (X.keys && era.steel && kind === 'chorus' && bib === 0 && bar % 2 === 0) ch.tones.slice(0, 3).forEach((x, i) => push(X.keys, fold(ch.root + x + 72, [65, 84]), 1.6, 0.32, 'keys', 0.01 * i));
      P.segT++; if (P.segT >= segLen) { P.si++; P.segT = 0; }
      const view = { title: S.title, era: c.era, eraName: era.name, section: kind, sectionName: SECTIONS[kind], song: sgi, bar: bar % (kind === 'bridge' ? 2 : L.length), segBar: bar, beat: bib, beatInBar: bib, meter: 4, chord: ch.sym, deg: ch.deg, keyPc: S.key, minor: false, key: NAME[S.key] + ' major',
        bars: (kind === 'bridge' ? [ch, ch] : L).map(x => [[x, 4]]), beatsL: (kind === 'bridge' ? [ch, ch] : L).flatMap(x => [x, x, x, x]), barStart: (kind === 'bridge' ? [ch, ch] : L).map((_, i) => i * 4), idx: (bar % (kind === 'bridge' ? 2 : L.length)) * 4 + bib, dub, medley: P.songs.map(s => ({ title: s.title, key: NAME[s.key] })), si: Math.min(P.si, P.segs.length - 1), segs: P.segs.map(s => s[1]), perf: P.perf + 1, dubAmt: c.dub, tempoNow: this.tempo() };
      this.step++;
      return { step: this.step - 1, notes, view };
    }
  }

  // ── the picture: an indigo cloth of resist-dyed circles and dots; each guitar part a ring that pulses when it plays;
  //    the talking drum's pitch drawn as a line across the bottom, gliding as it speaks ──
  const RINGS = [['tenor guitar', '#e8eefc'], ['rhythm guitar', '#9fb8ff'], ['call', '#ffd27f'], ['answer', '#ffd27f'], ['steel', '#7fe0d0'], ['bass', '#5b78d6'], ['agogo', '#f2c14e']];
  function draw(cx, W, H, s) {
    const v = s.at && s.at.view, now = s.now, sc = W / 1000;
    cx.fillStyle = '#16213f'; cx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 46 * sc) for (let x = ((y / (46 * sc)) % 2) * 23 * sc; x < W; x += 46 * sc) { cx.strokeStyle = 'rgba(200,215,255,.10)'; cx.lineWidth = 1.5 * sc; cx.beginPath(); cx.arc(x, y, 14 * sc, 0, Math.PI * 2); cx.stroke(); cx.fillStyle = 'rgba(200,215,255,.12)'; cx.beginPath(); cx.arc(x, y, 3 * sc, 0, Math.PI * 2); cx.fill(); }
    const en = {}, talk = [];
    if (v) for (let i = s.timeline.length - 1; i >= 0; i--) { const e = s.timeline[i]; if (e.t < now - 4) break; if (e.t > now) continue; for (const n of e.notes) { const t = e.t + (n[5] || 0) * e.d; if (t > now) continue; if (n[4] === 'talking drum') talk.push([t, n[1], n[7]]); const k = Math.exp(-(now - t) * 4); en[n[4]] = (en[n[4]] || 0) + n[3] * k; } }
    const cxm = W / 2, cym = H * 0.44;
    RINGS.forEach(([part, col], i) => { const lv = Math.min(1, (en[part] || 0) / 1.5), r = (40 + i * 26) * sc; cx.strokeStyle = col; cx.globalAlpha = 0.18 + 0.75 * lv; cx.lineWidth = (2 + 5 * lv) * sc; cx.setLineDash(i % 2 ? [4 * sc, 6 * sc] : []); cx.beginPath(); cx.arc(cxm, cym, r, now * (i % 2 ? -0.2 : 0.15), now * (i % 2 ? -0.2 : 0.15) + Math.PI * 2); cx.stroke(); });
    cx.setLineDash([]); cx.globalAlpha = 1;
    // the talking drum's voice: pitch over the last four seconds
    const y0 = H * 0.9, hh = H * 0.14;
    cx.strokeStyle = 'rgba(255,255,255,.15)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(30 * sc, y0); cx.lineTo(W - 30 * sc, y0); cx.stroke();
    for (const [t, m, shape] of talk) { const x = 30 * sc + (1 - (now - t) / 4) * (W - 60 * sc), y = y0 - (m - 46) / 20 * hh, a = Math.max(0, 1 - (now - t) / 4); let gl = 0, gl2 = 0; if (shape && shape.startsWith('gl')) { const p = shape.slice(2).split(':').map(Number); gl = p[0]; gl2 = p[1] || 0; }
      cx.strokeStyle = `rgba(255,180,90,${a})`; cx.lineWidth = 3 * sc; cx.beginPath(); cx.moveTo(x, y); if (gl2) { cx.lineTo(x + 18 * sc, y - gl / 20 * hh); cx.lineTo(x + 36 * sc, y - (gl + gl2) / 20 * hh); } else cx.lineTo(x + 30 * sc, y - gl / 20 * hh); cx.stroke(); }
    cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
    if (v) {
      cx.fillStyle = '#e8eefc'; cx.font = `600 ${Math.round(24 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(v.title, 24 * sc, 40 * sc);
      cx.font = `${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = 'rgba(232,238,252,.75)'; cx.fillText(`${v.eraName} · ${v.key} · ${v.sectionName}${v.dub ? ' (echo)' : ''} · ${v.chord}`, 24 * sc, 62 * sc);
      let x = 24 * sc; cx.font = `${Math.round(11.5 * sc)}px "IBM Plex Sans", sans-serif`; v.medley.forEach((m, i) => { const lab = `${i + 1}. ${m.title} (${m.key})`; cx.fillStyle = i === v.song ? '#ffd27f' : 'rgba(232,238,252,.45)'; cx.fillText(lab, x, 84 * sc); x += cx.measureText(lab).width + 16 * sc; });
      cx.fillStyle = 'rgba(232,238,252,.55)'; cx.fillText('talking drum', 30 * sc, y0 + 18 * sc);
    } else { cx.fillStyle = 'rgba(232,238,252,.7)'; cx.font = `${Math.round(18 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H * 0.2); }
  }

  let dubOn = null;
  const INSTS = ['guitar', 'rgtr', 'lgtr', 'steel', 'talk', 'ebass', 'kit', 'afro', 'vibes', 'upright', 'rhodes', 'piano', 'perc'];
  window.Proc.engine({
    name: 'algokingsunny', Score: KingSunnyScore, seed: 1982, instruments: INSTS,
    lead: { parts: ['call', 'steel', 'talking drum'], note: 'the song\'s call (lead guitar or pedal steel), the steel and the talking drum (no synthetic voices: record your own below)' },
    defaults: { era: 'beats', tempo: 0, talk: 60, steel: 60, dub: 50, ens: ['guitar', 'rgtr', 'lgtr', 'steel', 'talk', 'ebass', 'kit', 'afro', 'vibes'],
      vol: { guitar: 1.5, rgtr: 0.6, lgtr: 1.5, steel: 1.5, talk: 1.5, ebass: 0.25, kit: 1.5, afro: 1.5, vibes: 0.6, upright: 0.3, rhodes: 0.5, piano: 0.5, perc: 1.2 } },
    controls: [
      { type: 'seg', key: 'era', label: 'Band', options: [['green', 'Green Spot Band'], ['beats', 'African Beats']],
        info: 'Green Spot Band (1967–74): the earlier jùjú, faster, guitars, talking drum and percussion, no pedal steel. African Beats (1975–88), the band of the international records: slower and deeper, a Hawaiian pedal steel, vibraphone colour, and a dub section in the middle of the medley.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 150, fmt: x => x ? x + ' BPM' : 'as the band plays it', info: 'Beats per minute; at 0 each band keeps its own tempo.' },
      { type: 'range', key: 'talk', label: 'Talking drum', min: 0, max: 100, fmt: x => x + '%', info: 'How often the talking drum answers the guitars between its own features, and how much it bends its notes. Its phrases are built from three tones, low, mid and high, with glides between them, the way it imitates Yoruba speech.' },
      { type: 'range', key: 'steel', label: 'Steel', min: 0, max: 100, fmt: x => x + '%', info: 'How often the pedal steel slides in between the lines (African Beats only).' },
      { type: 'range', key: 'dub', label: 'Dub', min: 0, max: 100, fmt: x => x < 10 ? 'dry' : x + '%', info: 'How much echo is thrown on the talking drum, steel and guitars in the dub section (African Beats only).' },
    ],
    onStep(r, t, d, kit) {
      const v = r.view; if (!v || !kit.echo) return;
      const want = v.dub && v.dubAmt > 9 ? v.dubAmt / 100 : 0;
      if (want !== dubOn) { const time = Math.min(1.5, 0.75 * 60 / (v.tempoNow || 120)); for (const n of ['talk', 'steel', 'guitar', 'rgtr']) kit.echo(n, want > 0, time, 0.25 + 0.45 * want); dubOn = want; }
      if (window.VoiceStudio) window.VoiceStudio.onStep(r, t, d, kit);
    },
    describe: s => `${ERAS[s.era].name}: a medley of three songs in three keys, guitars, ${s.era === 'beats' ? 'pedal steel, ' : ''}talking drum and percussion.`,
    draw,
  });
  window.KingSunnyScore = KingSunnyScore;
  window.KingSunnyLab = { ERAS, SECTIONS, RINGS };
})();
