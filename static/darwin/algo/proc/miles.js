/* AlgoMiles: build performances the way Miles Davis's bands did, classic and late.
   Classic (1955–61): Modal (one scale for 16 bars, a half step up for 8, back), Ballad (a songbook song at a slow walk,
   the trumpet in a Harmon mute, few notes and a lot of space), Blues (twelve bars, medium swing). Walking bass, a
   pianist comping lightly, ride cymbal and hi-hat; head, solos (trumpet, tenor, piano), head.
   Late (1969–75): Silent Way (a pedal, the chords drifting over it, ticking hi-hat, electric piano, a held trumpet
   note), Brew (a dark minor vamp, a bass ostinato, two drummers' worth of drums and congas, bass clarinet, trumpet
   through echo), Funk (one chord, sixteenth-note grooves, guitar chops, the trumpet through a wah pedal).
   Every head, riff, ostinato and solo is written by rule from the seed; nothing is taken from his records. */
(function () {
  'use strict';
  const { rng } = window.Proc, J = window.Jazz, I = () => window.Proc.INSTRUMENTS;
  const pick = (ens, list) => list.find(x => ens.includes(x)) || null;
  const CLASSIC = ['modal', 'ballad', 'blues'], N = x => J.NAME[(x + 120) % 12].replace('♭', 'b').replace('♯', '#');
  const TEMPO = { modal: 136, ballad: 62, blues: 126, silentway: 84, brew: 100, funk: 108 };
  // bass ostinatos for the electric bands: [beat (0–7 over two bars), offset, interval above the root, length]
  const RIFFS = {
    silentway: [[[0, 0, 0, 1.5], [1, 0.5, 7, 0.5], [2, 0, 10, 1], [3, 0, 12, 1], [4, 0, 0, 2], [6, 0.5, 7, 1.5]],
                [[0, 0, 0, 2], [2, 0, 7, 1], [3, 0.5, 5, 0.5], [4, 0, 0, 3], [7, 0, 10, 1]],
                [[0, 0, 0, 1], [1, 0, 12, 1], [2, 0, 10, 2], [4, 0, 0, 1], [5, 0, 7, 1], [6, 0, 5, 2]]],
    brew: [[[0, 0, 0, 0.75], [0, 0.75, 0, 0.25], [1, 0.5, 3, 0.5], [2, 0, 5, 0.5], [2, 0.75, 1, 0.25], [3, 0.5, 0, 0.5], [4, 0, 0, 0.75], [5, 0, 10, 0.5], [6, 0, 7, 0.5], [6, 0.5, 6, 0.5], [7, 0, 5, 1]],
           [[0, 0, 0, 1.5], [1, 0.5, 0, 0.5], [2, 0, 1, 1], [3, 0, 0, 0.5], [3, 0.5, 10, 0.5], [4, 0, 0, 1.5], [5, 0.5, 3, 0.5], [6, 0, 5, 1], [7, 0, 1, 1]]],
    funk: [[[0, 0, 0, 0.25], [0, 0.5, 12, 0.25], [0, 0.75, 0, 0.25], [1, 0.5, 10, 0.25], [2, 0, 0, 0.25], [2, 0.25, 0, 0.25], [2, 0.75, 7, 0.25], [3, 0.5, 10, 0.5], [4, 0, 0, 0.25], [4, 0.75, 12, 0.25], [5, 0.5, 3, 0.25], [6, 0, 0, 0.5], [7, 0.25, 5, 0.25], [7, 0.5, 6, 0.25]],
           [[0, 0, 0, 0.5], [0, 0.75, 0, 0.25], [1, 0.25, 10, 0.25], [1, 0.75, 0, 0.25], [2, 0.5, 7, 0.5], [3, 0.25, 10, 0.25], [4, 0, 0, 0.5], [4, 0.75, 0, 0.25], [5, 0.5, 12, 0.5], [6, 0.25, 10, 0.25], [7, 0, 7, 0.5]]],
  };

  class MilesScore {
    constructor(seed) {
      this.seed = seed; this.R = rng(seed ^ 0x1926); this.step = 0; this.P = null; this.st = {};
      this.ctl = { piece: 'modal', tempo: 136, mute: 'auto', song: 'body', choruses: 2, echo: false, wah: false, ens: [] };
    }
    stepSec() { return 60 / Math.max(40, this.ctl.tempo); }
    sig() { const c = this.ctl; return [c.piece, c.song].join('~'); }
    build() {
      const c = this.ctl, R = this.R, P = c.piece, ens = c.ens || [], k = [2, 5, 7, 10, 0, 3][Math.floor(R() * 6)];
      let text, title;
      if (P === 'modal') { text = J.CHANGES.modal.gen(R, k); title = `Modal: ${J.NAME[k]} Dorian, then ${J.NAME[(k + 1) % 12]}`; }
      else if (P === 'ballad') { const s = J.SONGBOOK[c.song] || J.SONGBOOK.body; text = s.chart; title = s.title; }
      else if (P === 'blues') { text = J.CHANGES.blues.gen(R, [5, 10, 0][Math.floor(R() * 3)]); title = 'Blues'; }
      else if (P === 'silentway') { text = `${N(k)}sus x8 | ${N(k + 5)}maj7/${N(k)} x4 | ${N(k)}sus x4 | ${N(k + 10)}/${N(k)} x4 | ${N(k)}sus x4`; title = `Silent Way: a pedal on ${J.NAME[k]}`; }
      else if (P === 'brew') { text = `${N(k)}m7 x4 | ${N(k + 1)}7#11 x2 | ${N(k)}m7 x2`; title = `Brew: a vamp in ${J.NAME[k]} minor`; }
      else { text = `${N(k + 4)}7#9 x8 | ${N(k + 9)}7#9 x4 | ${N(k + 4)}7#9 x4`; title = `Funk: one chord, ${J.NAME[(k + 4) % 12]}7♯9`; }
      const ch = J.chart(text), beats = ch.beats, barOf = [], inBar = [], barStart = [];
      let n = 0; ch.bars.forEach((bar, bi) => { barStart.push(n); const L = bar.reduce((a, [, x]) => a + x, 0); for (let i = 0; i < L; i++) { barOf.push(bi); inBar.push(i); n++; } });
      const mute = c.mute === 'auto' ? (P === 'ballad' ? 'harmon' : 'open') : c.mute;
      const classic = CLASSIC.includes(P), C = Math.max(1, c.choruses), L = beats.length;
      const cast = this.cast(ens, { classic, mute }), { tpt, sax, piano, guitar, bcl, lead } = cast;
      const plan = [];
      if (classic) {
        plan.push(['intro', P === 'ballad' ? 16 : 16, null], ['head', L, lead]);
        if (tpt) plan.push(['solo', L * Math.max(1, P === 'ballad' ? Math.ceil(C / 2) : C), tpt]);
        if (sax) plan.push(['solo', L * Math.max(1, P === 'ballad' ? 1 : C), sax]);
        if (piano) plan.push(['solo', L * Math.max(1, P === 'ballad' ? 1 : C - 1), piano]);
        plan.push(['head', L, lead], ['tag', P === 'ballad' ? 8 : 16, lead]);
      } else {
        const unit = 32;
        plan.push(['groove', unit, null], ['theme', unit, lead]);
        if (tpt) plan.push(['solo', unit * 2 * C, tpt]);
        if (sax) plan.push(['solo', unit * C, sax]);
        if (guitar && P !== 'silentway') plan.push(['solo', unit * C, guitar]);
        if (bcl && P === 'brew') plan.push(['solo', unit, bcl]);
        if (piano && P === 'silentway') plan.push(['solo', unit * C, piano]);
        plan.push(['groove', unit / 2, null], ['theme', unit, lead], ['fade', unit / 2, lead]);
      }
      const range = mute === 'harmon' ? [60, 77] : [58, 79];
      const head = classic ? J.compose(R, ch.bars, range) : J.compose(R, ch.bars.slice(0, 2), range, { reuse: false });
      const riffs = RIFFS[P === 'silentway' ? 'silentway' : P === 'brew' ? 'brew' : 'funk'];
      this.P = { sig: this.sig(), title, text, bars: ch.bars, beats, barOf, inBar, barStart, plan, si: 0, segT: 0, pos: 0, head, mute, classic, piece: P,
        ...cast, ensKey: ens.join(','), imps: {}, riff: riffs[Math.floor(R() * riffs.length)], perf: this.P ? this.P.perf : 0 };
      this.voicing = null; this.trimIntro();
    }
    cast(ens, { classic, mute }) {
      const tpt = pick(ens, mute === 'harmon' ? ['harmon', 'trumpet'] : ['trumpet', 'harmon']);
      const sax = pick(ens, classic ? ['tenor', 'soprano'] : ['soprano', 'tenor']), piano = pick(ens, classic ? ['piano'] : ['rhodes']);   // one keyboard per band: switching it off silences the keys
      const bass = pick(ens, classic ? ['upright', 'ebass'] : ['ebass', 'upright']), guitar = pick(ens, ['guitar']), bcl = pick(ens, ['bassclar']);
      return { tpt, sax, piano, bass, guitar, bcl, drums: pick(ens, ['kit']), perc: pick(ens, ['perc']), lead: tpt || sax || piano || guitar };
    }
    // the instruments can change while the piece plays: recast every role from the current ensemble at once (the form,
    // the head and the position are kept), and hand a part whose player has left to the new one in that role, or to the lead
    recast() {
      const P = this.P, ens = this.ctl.ens || [], now = this.cast(ens, P), lead = now.lead, map = {};
      for (const k of Object.keys(now)) if (k !== 'lead' && P[k]) map[P[k]] = now[k];
      for (const seg of P.plan) if (seg[2]) seg[2] = seg[2] === P.lead ? lead : (map[seg[2]] !== undefined ? map[seg[2]] : seg[2]) || lead;
      Object.assign(P, now); P.ensKey = ens.join(','); this.trimIntro();
    }
    // the intro belongs to the piano; without one, the band counts in for a bar and the horns come straight in
    trimIntro() { for (const s of this.P.plan) if (s[0] === 'intro') { if (s[3] === undefined) s[3] = s[1]; s[1] = this.P.piano ? s[3] : Math.min(s[3], 4); } }
    imp(inst, style) { const P = this.P, key = inst + ':' + style; return P.imps[key] || (P.imps[key] = new J.Improviser(style, this.R, I()[inst].range)); }
    advance() {
      const c = this.ctl, R = this.R, notes = [];
      if (!this.P) this.build();
      let P = this.P;
      if (P.sig !== this.sig() && P.inBar[P.pos % P.beats.length] === 0) { this.build(); P = this.P; }
      if (P.si >= P.plan.length) { const perf = P.perf + 1; this.build(); P = this.P; P.perf = perf; }
      if (P.ensKey !== (c.ens || []).join(',')) this.recast();
      const [kind, segLen, who] = P.plan[P.si], L = P.beats.length;
      let idx;
      if (kind === 'intro') idx = (L - Math.min(L, segLen) + P.segT) % L;
      else if (kind === 'tag') { const tl = Math.min(L, segLen); idx = L - tl + (P.segT % tl); }
      else idx = P.pos % L;
      const ch = P.beats[idx], next = P.beats[(idx + 1) % L], bi = P.barOf[idx], beatInBar = P.inBar[idx];
      const swing = c.tempo > 220 ? 0.6 : 0.667, inten = kind === 'solo' ? 0.45 + 0.45 * (P.segT / segLen) : 0.45;
      const ending = kind === 'tag' && P.segT >= segLen - 4, ballad = P.piece === 'ballad';
      const fadeK = kind === 'fade' ? 1 - P.segT / segLen : 1;
      if (P.classic) {
        // ── the classic quintet ──
        if (P.drums) {
          if (ending) { if (P.segT === segLen - 4) notes.push([P.drums, 51, 4, 0.45, 'drums', 0, null, 'swell']); }
          else J.swingDrums(this.st, R, beatInBar, bi, P.bars.length, notes, P.drums, { swing, soft: ballad || kind === 'intro', busy: kind === 'solo' ? 0.28 : 0.15, crash: !ballad });
        }
        if (P.bass && !(kind === 'solo' && who === P.bass)) {
          if (ending) { if (P.segT === segLen - 4) notes.push([P.bass, J.fold(P.beats[L - 1].root + 36, [31, 50]), 4, 0.6, 'bass', 0]); }
          else if (ballad || kind === 'intro' || (kind === 'head' && P.piece === 'modal')) J.twoFeel(this.st, R, ch, beatInBar, notes, P.bass);
          else J.walk(this.st, R, ch, next, beatInBar, notes, P.bass, { skips: !ballad });
        }
        if (P.piano && !(kind === 'solo' && who === P.piano) && !(ending && P.segT > segLen - 4)) {
          const pat = ballad ? J.COMP.two : P.piece === 'modal' ? J.COMP.sparse : (bi % 2 ? J.COMP.anticip : J.COMP.charleston);
          for (const [b, off] of pat) if (b === beatInBar && R() < (ballad ? 0.9 : 0.7)) {
            const v = P.piece === 'modal' && R() < 0.6 ? J.quartal(ch, R, 52) : (this.voicing = J.rootless(ch, this.voicing));
            for (const m of v) notes.push([P.piano, m, ballad ? 1.8 : off ? 0.35 : 0.6, ballad ? 0.35 : 0.42, 'piano', off + (ballad ? 0.02 * v.indexOf(m) : 0)]);
          }
          if (ending && P.segT === segLen - 4) for (const m of J.rootless(P.beats[L - 1], null, 55, 76)) notes.push([P.piano, m, 4, 0.45, 'piano', 0.03]);
        }
        if (kind === 'head' || (kind === 'tag' && !ending)) {
          const hb = kind === 'head' ? P.segT : (L - Math.min(L, segLen) + (P.segT % Math.min(L, segLen)));
          for (const [b, off, len, m, vel] of P.head) if (b === hb) {
            if (P.tpt) notes.push([P.tpt, J.fold(m, I()[P.tpt].range), len, vel, 'head', off, 0.12]);
            if (P.sax && !ballad) notes.push([P.sax, J.fold(m - (P.sax === 'tenor' ? 12 : 0), I()[P.sax].range), len, vel * 0.8, 'head', off, -0.15]);
            if (!P.tpt && !P.sax && P.piano) notes.push([P.piano, J.fold(m + 12, [60, 88]), len, vel, 'head', off, 0]);
          }
        } else if (ending && P.segT === segLen - 4 && P.tpt) {
          const last = P.beats[L - 1]; notes.push([P.tpt, J.fold(last.root + last.tones[1] + 60, I()[P.tpt].range), 3.8, 0.5, 'head', 0, 0.12]);
        } else if (kind === 'solo' && who) {
          const style = who === P.tpt ? 'miles' : who === P.piano ? 'piano' : P.piece === 'modal' ? 'modal' : 'bop';
          for (const [m, off, len, vel] of this.imp(who, style).beat(ch, next, beatInBar, inten, swing)) notes.push([who, m, len, vel * (ballad ? 0.85 : 1), 'solo', off, who === P.tpt ? 0.12 : -0.15, len > 1 ? undefined : 'straight']);
        }
      } else {
        // ── the electric bands ──
        const g = P.piece === 'silentway' ? 'silent' : P.piece;
        if (P.drums && kind !== 'fade' || (P.drums && fadeK > 0.4)) J.groove(this.st, R, g, beatInBar, bi, notes, P.drums, P.piece === 'silentway' ? null : P.perc);
        if (P.perc && P.piece === 'silentway' && beatInBar === 0 && bi % 4 === 0 && R() < 0.5) notes.push([P.perc, [84, 85, 81][Math.floor(R() * 3)], 1, 0.3, 'perc', 0]);
        // the bass ostinato over the pedal or the vamp, two bars long
        if (P.bass && !(kind === 'solo' && who === P.bass)) {
          const root = P.piece === 'silentway' ? P.beats[0].root : ch.root, b8 = (bi % 2) * 4 + beatInBar;
          for (const [b, off, iv, len] of P.riff) if (b === b8) notes.push([P.bass, J.fold(root + 36 + iv, [28, 52]), len * 0.95, 0.65 + 0.1 * (off === 0), 'bass', off]);
        }
        // keys: drifting arpeggios (Silent Way), dark clusters (Brew), stabs (Funk)
        if (P.piano && !(kind === 'solo' && who === P.piano)) {
          if (P.piece === 'silentway') { if (R() < 0.7) { const tn = J.toneNotes(ch, 55, 79); for (const off of [0, 0.5]) if (R() < 0.6) notes.push([P.piano, tn[Math.floor(R() * tn.length)], 1.4, 0.35 + 0.15 * R(), 'keys', off]); } }
          else if (P.piece === 'brew') { if (R() < 0.3) { const base = J.fold(ch.root + 60 + [0, 1, 3, 6][Math.floor(R() * 4)], [52, 72]); for (const iv of [0, 1, 5, 10]) notes.push([P.piano, base + iv, 0.4 + R(), 0.4 + 0.2 * R(), 'keys', [0, 0.5, 0.75][Math.floor(R() * 3)]]); } }
          else for (const [b, off] of [[0, 0.75], [1, 0.5], [3, 0]]) if (b === beatInBar && R() < 0.6) for (const m of J.rootless(ch, null, 55, 74)) notes.push([P.piano, m, 0.2, 0.5, 'keys', off]);
        }
        if (P.guitar && !(kind === 'solo' && who === P.guitar)) {
          if (P.piece === 'funk') { for (const off of [0, 0.25, 0.5, 0.75]) if (R() < 0.45) { const v = J.toneNotes(ch, 60, 74).slice(0, 3); for (const m of v) notes.push([P.guitar, m, 0.12, 0.45 + 0.25 * R(), 'guitar', off]); } }
          else if (R() < (P.piece === 'brew' ? 0.25 : 0.15)) { const tn = J.toneNotes(ch, 52, 76); notes.push([P.guitar, tn[Math.floor(R() * tn.length)], P.piece === 'brew' ? 0.15 : 2.5, 0.4 + 0.2 * R(), 'guitar', [0, 0.5, 0.75][Math.floor(R() * 3)]]); }
        }
        if (P.bcl && P.piece === 'brew' && !(kind === 'solo' && who === P.bcl)) for (const [m, off, len, vel] of this.imp(P.bcl, 'murmur').beat(ch, next, beatInBar, 0.4, 0.5)) notes.push([P.bcl, m, len, vel * 0.8, 'bcl', off, -0.3, 'straight']);
        // the theme: a two-bar figure stated, answered, stated
        if (kind === 'theme' || kind === 'fade') {
          const hb = P.segT % 8;
          if (Math.floor(P.segT / 8) % 2 === 0 || kind === 'fade') for (const [b, off, len, m, vel] of P.head) if (b === hb) {
            if (P.tpt) notes.push([P.tpt, J.fold(m, I()[P.tpt].range), len, vel * fadeK + 0.1, 'theme', off, 0.12]);
            if (P.sax) notes.push([P.sax, J.fold(m + (P.sax === 'soprano' ? 0 : -12), I()[P.sax].range), len, vel * 0.7 * fadeK + 0.05, 'theme', off, -0.2]);
          }
        } else if (kind === 'solo' && who) {
          const style = who === P.tpt ? 'milesE' : who === P.guitar ? 'guitar' : who === P.bcl ? 'murmur' : who === P.piano ? 'piano' : 'modal';
          for (const [m, off, len, vel] of this.imp(who, style).beat(ch, next, beatInBar, inten, 0.5)) notes.push([who, m, len, vel, 'solo', off, who === P.tpt ? 0.12 : -0.2, len > 1 ? undefined : 'straight']);
        }
        if (fadeK < 1) for (const n of notes) n[3] *= 0.35 + 0.65 * fadeK;
      }
      P.segT++; if (kind !== 'intro' && kind !== 'tag') P.pos++;
      if (P.segT >= segLen) { P.si++; P.segT = 0; if (kind === 'intro') P.pos = 0; }
      const view = { title: P.title, bars: P.bars, idx, bar: bi, beat: beatInBar, chord: ch.sym, beatsL: P.beats, barStart: P.barStart, section: kind, who, piece: P.piece, classic: P.classic, perf: P.perf + 1, mute: P.mute };
      this.step++;
      return { step: this.step - 1, notes, view };
    }
  }

  // ── the picture: a lead sheet in blue for the classic band; for the electric band a pulsing field around the pedal ──
  const COL = { trumpet: '#ffd166', harmon: '#f0c27a', tenor: '#e8a23a', soprano: '#f2d16b', piano: '#e9e4d8', rhodes: '#8fd3ff', guitar: '#ff7a59', upright: '#b4514f', ebass: '#d1495b', bassclar: '#6fc2a6', kit: '#9aa0a6', perc: '#c8b6ff' };
  const LABEL = { trumpet: 'trumpet', harmon: 'trumpet (Harmon mute)', tenor: 'tenor sax', soprano: 'soprano sax', piano: 'piano', rhodes: 'electric piano', guitar: 'guitar', bassclar: 'bass clarinet', upright: 'bass', ebass: 'electric bass' };
  const SECTION = { intro: 'Intro', head: 'Head', solo: 'Solo', tag: 'Tag', groove: 'Groove', theme: 'Theme', fade: 'Fade' };
  function draw(cx, W, H, s) {
    const at = s.at, v = at && at.view, sc = W / 1000, now = s.now;
    cx.fillStyle = v && !v.classic ? '#07040a' : '#060b14'; cx.fillRect(0, 0, W, H);
    if (!v) { cx.fillStyle = 'rgba(255,255,255,.55)'; cx.font = `${Math.round(18 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H / 2); return; }
    cx.textAlign = 'left'; cx.fillStyle = 'rgba(255,255,255,.85)'; cx.font = `600 ${Math.round(16 * sc)}px "IBM Plex Serif", Georgia, serif`; cx.fillText(v.title, 24 * sc, 34 * sc);
    cx.font = `${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = 'rgba(255,255,255,.6)';
    cx.fillText(`${SECTION[v.section] || v.section}${v.who && v.section === 'solo' ? ': ' + (LABEL[v.who] || v.who) : ''} · performance ${v.perf}`, 24 * sc, 54 * sc);
    const recent = []; for (const e of s.timeline) { if (e.t < now - 6 || e.t > now + 0.05) continue; for (const n of e.notes) { if (n[0] === 'kit' || n[0] === 'perc') continue; const t = e.t + (n[5] || 0) * e.d; if (t <= now) recent.push([t, n, e.d]); } }
    if (v.classic) {
      const bars = v.bars, perRow = bars.length > 24 ? 8 : 4, rows = Math.ceil(bars.length / perRow), top = 72 * sc, gh = H * 0.6 - top, rh = Math.min(30 * sc, gh / rows), bw = (W - 48 * sc) / perRow;
      for (let i = 0; i < bars.length; i++) {
        const x = 24 * sc + (i % perRow) * bw, y = top + Math.floor(i / perRow) * rh, on = i === v.bar;
        cx.fillStyle = on ? 'rgba(90,140,255,.28)' : 'rgba(255,255,255,.03)'; cx.fillRect(x + 1, y + 1, bw - 2, rh - 2);
        const b0 = v.barStart[i]; let last = null; cx.font = `${Math.round((rows > 12 ? 10 : 12) * sc)}px "IBM Plex Sans", sans-serif`;
        for (let q = 0; q < 4 && b0 + q < v.beatsL.length; q++) { const c = v.beatsL[b0 + q]; if (c !== last && (i === 0 || q > 0 || v.beatsL[b0 - 1] !== c)) { cx.fillStyle = on ? '#fff' : 'rgba(255,255,255,.7)'; cx.fillText(c.sym, x + 6 * sc + q * (bw - 8 * sc) / 4, y + rh * 0.68); } last = c; }
      }
      const y0 = H * 0.64, y1 = H * 0.97, span = 6; cx.fillStyle = 'rgba(255,255,255,.04)'; cx.fillRect(0, y0, W, y1 - y0);
      for (const [t, n, d] of recent) { const x = W * (1 - (now - t) / span), y = y1 - (n[1] - 28) / 64 * (y1 - y0), w = Math.max(2 * sc, n[2] * d / span * W); cx.globalAlpha = 0.3 + 0.6 * n[3]; cx.fillStyle = COL[n[0]] || '#fff'; cx.fillRect(x, y - 2 * sc, w, 4 * sc); }
    } else {
      // the pedal at the centre; every note a point of light thrown out from it, by pitch class and height, fading
      const cxm = W / 2, cym = H * 0.56, R0 = Math.min(W, H) * 0.08;
      cx.globalAlpha = 0.5; cx.fillStyle = '#1b1030'; cx.beginPath(); cx.arc(cxm, cym, R0 * (1.2 + 0.1 * Math.sin(now * 2)), 0, 7); cx.fill();
      cx.globalAlpha = 0.9; cx.fillStyle = 'rgba(255,255,255,.8)'; cx.textAlign = 'center'; cx.font = `600 ${Math.round(20 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(v.chord, cxm, cym + 7 * sc);
      for (const [t, n] of recent) { const age = now - t, a = (n[1] % 12) / 12 * Math.PI * 2 - Math.PI / 2, r = R0 * 1.4 + (n[1] - 24) * 3.2 * sc + age * 18 * sc;
        cx.globalAlpha = Math.max(0, 1 - age / 6) * (0.4 + 0.6 * n[3]); cx.fillStyle = COL[n[0]] || '#fff'; cx.beginPath(); cx.arc(cxm + Math.cos(a) * r, cym + Math.sin(a) * r * 0.75, (3 + 5 * n[3] + 1.5 * Math.min(4, n[2])) * sc, 0, 7); cx.fill(); }
    }
    cx.globalAlpha = 1;
  }

  const INSTS = ['trumpet', 'harmon', 'tenor', 'soprano', 'piano', 'rhodes', 'guitar', 'bassclar', 'upright', 'ebass', 'kit', 'perc'];
  window.Proc.engine({
    onStep: (r, t, d, kit) => { if (window.VoiceStudio) window.VoiceStudio.onStep(r, t, d, kit); },
    name: 'algomiles', Score: MilesScore, seed: 1959, instruments: INSTS,
    lead: { parts: ['head', 'theme'], note: 'the head and the theme (solos stay with each soloist)' },
    defaults: { piece: 'modal', tempo: 136, mute: 'auto', song: 'body', choruses: 2, echo: false, wah: false, ens: INSTS.slice(), vol: { trumpet: 1, harmon: 1, tenor: 1, soprano: 1, guitar: 0.9, bassclar: 0.9, piano: 0.5, rhodes: 0.25, upright: 0.6, ebass: 0.36 } },
    controls: [
      { type: 'select', key: 'piece', label: 'Music', options: [['modal', 'Classic · Modal'], ['ballad', 'Classic · Ballad'], ['blues', 'Classic · Blues'], ['silentway', 'Electric · Silent Way'], ['brew', 'Electric · Brew'], ['funk', 'Electric · Funk']],
        info: 'Which band and which way of building the music.\n\nClassic (the 1950s quintet and sextet): Modal, one scale for 16 bars, up a half step for 8, back for 8, as on his modal records of 1959; Ballad, a songbook song at a slow walk, the trumpet in a Harmon mute, few notes and a lot of space; Blues, twelve bars at medium swing. Each has a head, solos and the head again.\n\nElectric (1969–75): Silent Way, a pedal note with chords drifting over it, a ticking hi-hat and electric pianos; Brew, a dark minor vamp, a bass ostinato, busy drums and congas, bass clarinet murmurs, the trumpet through echo; Funk, one chord, sixteenth-note grooves, guitar chops, the trumpet through a wah pedal.\n\nChoosing one also sets its usual tempo.' },
      { type: 'select', key: 'song', label: 'Song', options: Object.entries(J.SONGBOOK).map(([k, s]) => [k, s.title]), when: s => s.piece === 'ballad', info: 'The songbook song the ballad is built on (songs published in 1930 or before, with the changes jazz players use). The melody is a new one, written by rule over its changes.' },
      { type: 'seg', key: 'mute', label: 'Trumpet', options: [['auto', 'Auto'], ['open', 'Open'], ['harmon', 'Harmon mute']], info: 'The trumpet\'s sound. The Harmon mute (with its stem removed) gave Miles the close, breathy, metallic tone of his ballads; open is the full trumpet. Auto uses the mute for ballads and the open horn otherwise.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 50, max: 260, fmt: x => x + ' BPM', info: 'Beats per minute. Each piece starts at its usual tempo (ballads about 60, modal pieces about 136), which you can move.' },
      { type: 'range', key: 'choruses', label: 'Solo length', min: 1, max: 6, fmt: x => x + (x > 1 ? ' choruses' : ' chorus'), info: 'How long each solo lasts: times through the form for the classic band, sections of the vamp for the electric band.' },
      { type: 'check', key: 'echo', label: 'Echo', text: 'Tape echo on the trumpet', info: 'A tape echo on the trumpet, timed to the beat, as his producer Teo Macero added to the electric records.' },
      { type: 'check', key: 'wah', label: 'Wah', text: 'Wah pedal on trumpet and guitar', info: 'A wah pedal on the trumpet and guitar, sweeping with the beat, the sound of his music from 1971 on.' },
    ],
    linked: { piece: v => ({ tempo: TEMPO[v] || 120, wah: v === 'funk', echo: v === 'brew' || v === 'silentway' }) },
    onControl(key, value, kit, settings) {
      if (!kit) return;
      if (['echo', 'tempo', 'piece', 'ens'].includes(key)) for (const n of ['trumpet', 'harmon']) kit.echo(n, !!settings.echo, Math.min(1.9, 0.75 * 60 / settings.tempo));
      if (['wah', 'tempo', 'piece', 'ens'].includes(key)) { for (const n of ['trumpet', 'guitar']) kit.wah(n, !!settings.wah, 2 * 60 / settings.tempo); kit.driveOn = Object.assign(kit.driveOn || {}, { guitar: settings.piece === 'brew' || settings.piece === 'funk' }); }
    },
    describe: s => ({ modal: 'The sextet in a modal form: walking bass, a light piano, trumpet, tenor and piano solos.', ballad: 'A ballad: the Harmon-muted trumpet over a slow two-beat bass and soft cymbals.', blues: 'Twelve-bar blues at medium swing.', silentway: 'A pedal and drifting chords: ticking hi-hat, electric piano, a held trumpet tone.', brew: 'A dark vamp: bass ostinato, restless drums and congas, bass clarinet, trumpet through echo.', funk: 'One chord: sixteenth-note groove, guitar chops, wah-wah trumpet.' })[s.piece],
    draw,
  });
  window.MilesScore = MilesScore;
})();
