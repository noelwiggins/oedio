/* AlgoColtrane: build a jazz performance in John Coltrane's manner, from chord transitions or from the American songbook.
   · The source: a set of chord transitions written by rule (a cycle of major thirds, ii–V–I through the keys, blues,
     minor blues, modal, rhythm changes, a pedal point), a song from the songbook (published 1930 or before, as the
     changes jazz players use), or a chart you type. Any of them can be put through the Coltrane substitution, which
     turns a dominant and its resolution into a tour of three keys a major third apart.
   · The era: early (hard bop: walking bass, Charleston comping, swing drums, sheets of sound, trading fours), the
     classic quartet (modal: quartal piano over open fifths, pedal and walking bass, Elvin Jones's triplet drums,
     fourths and pentatonic patterns), or late (free: no fixed pulse, rolling drums, bells, clusters, cries).
   · The form: head, solos (horn, any second horn, piano, sometimes bass), trades, head out and a tag; then a new
     performance with a new head. The heads are written by rule from the seed over the chosen changes. */
(function () {
  'use strict';
  const { rng } = window.Proc, J = window.Jazz;
  const pick = (ens, list) => list.find(x => ens.includes(x)) || null;
  const KEYS = [0, 3, 5, 7, 10, 8, 2];

  class ColtraneScore {
    constructor(seed) {
      this.seed = seed; this.R = rng(seed ^ 0x1957); this.step = 0; this.perf = 0; this.P = null; this.st = {};
      this.ctl = { era: 'early', source: 'changes', changes: 'thirds', song: 'rhythm', chart: '', sub: false, horn: 'tenor', tempo: 200, choruses: 2, ens: [] };
    }
    stepSec() { return 60 / Math.max(40, this.ctl.tempo); }          // one beat
    sig() { const c = this.ctl; return [c.era, c.source, c.changes, c.song, c.chart, c.sub].join('~'); }
    source() {
      const c = this.ctl, R = this.R;
      if (c.source === 'songbook') { const s = J.SONGBOOK[c.song] || J.SONGBOOK.rhythm; return { text: s.chart, title: s.title }; }
      if (c.source === 'own' && c.chart && !J.chartError(c.chart)) return { text: c.chart, title: 'Your changes' };
      const g = J.CHANGES[c.changes] || J.CHANGES.thirds; return { text: g.gen(R, KEYS[Math.floor(R() * KEYS.length)]), title: g.title };
    }
    build() {
      const c = this.ctl, R = this.R, src = this.source(), ch = J.chart(src.text);
      let beats = ch.beats, sub = new Array(beats.length).fill(false);
      if (c.sub) { const r = J.coltrane(beats); beats = r.beats; sub = r.sub; }
      const barOf = [], inBar = [], barStart = []; let b = 0, k = 0;
      ch.bars.forEach((bar, bi) => { const n = bar.reduce((a, [, x]) => a + x, 0); barStart.push(k); for (let i = 0; i < n; i++) { barOf.push(bi); inBar.push(i); k++; } b++; });
      const ens = c.ens || [], cast = this.cast(ens), { horn, horn2, piano, bass, lead } = cast;
      const C = Math.max(1, c.choruses), short = beats.length > 96 ? 1 : 0;   // long songs: fewer choruses each
      const plan = [];
      if (c.era === 'late') {
        plan.push(['invocation', 32, lead], ['storm', 128 * C, lead], ['storm', 64, horn2 || piano || lead], ['calm', 32, lead]);
      } else {
        if (c.era === 'quartet') plan.push(['intro', 32, null]); else plan.push(['intro', 16, null]);
        plan.push(['head', beats.length, lead]);
        if (horn) plan.push(['solo', beats.length * Math.max(1, C + (c.era === 'quartet' ? 1 : 0) - short), horn]);
        if (horn2) plan.push(['solo', beats.length * Math.max(1, C - short), horn2]);
        if (piano) plan.push(['solo', beats.length * Math.max(1, C - 1 - short + 1), piano]);
        if (bass && c.era === 'quartet') plan.push(['solo', beats.length, bass]);
        if (c.era === 'early' && (horn || horn2) && pick(ens, ['kit'])) plan.push(['trade', beats.length, horn || horn2]);
        plan.push(['head', beats.length, lead], ['tag', 32, lead]);
      }
      const head = J.compose(R, ch.bars, c.horn === 'soprano' ? [62, 82] : [55, 76]);
      const ver = this.P && this.P.sig === this.sig() ? this.P : null;
      this.P = { sig: this.sig(), title: src.title, text: src.text, bars: ch.bars, beats, sub, barOf, inBar, barStart, plan, si: 0, segT: 0, pos: 0, head,
        ...cast, ensKey: ens.join(','), imps: {}, perf: (ver ? this.P.perf : 0) };
      this.voicing = null; this.trimIntro();
    }
    imp(inst, style) { const P = this.P; const k = inst + ':' + style; return P.imps[k] || (P.imps[k] = new J.Improviser(style, this.R, window.Proc.INSTRUMENTS[inst].range)); }
    cast(ens) {
      const horn = pick(ens, this.ctl.horn === 'soprano' ? ['soprano', 'tenor'] : ['tenor', 'soprano']);
      const horn2 = pick(ens, ['bassclar', 'flute', 'trumpet']), piano = pick(ens, ['piano']), bass = pick(ens, ['upright']);
      return { horn, horn2, piano, bass, drums: pick(ens, ['kit']), perc: pick(ens, ['perc']), lead: horn || horn2 || piano || bass };
    }
    // the instruments can change while the piece plays: recast every role from the current ensemble at once (the form,
    // the head and the position are kept), and hand a part whose player has left to the new one in that role, or to the lead
    recast() {
      const P = this.P, ens = this.ctl.ens || [], now = this.cast(ens), lead = now.lead, map = {};
      for (const k of Object.keys(now)) if (k !== 'lead' && P[k]) map[P[k]] = now[k];
      for (const seg of P.plan) if (seg[2]) seg[2] = seg[2] === P.lead ? lead : (map[seg[2]] !== undefined ? map[seg[2]] : seg[2]) || lead;
      Object.assign(P, now); P.ensKey = ens.join(','); this.trimIntro();
    }
    // the intro belongs to the piano; without one, the band counts in for a bar and the horns come straight in
    trimIntro() { for (const s of this.P.plan) if (s[0] === 'intro') { if (s[3] === undefined) s[3] = s[1]; s[1] = this.P.piano ? s[3] : Math.min(s[3], 4); } }
    advance() {
      const c = this.ctl, R = this.R, notes = [];
      if (!this.P) this.build();
      let P = this.P;
      if (P.sig !== this.sig() && P.inBar[P.pos % P.beats.length] === 0) { this.build(); P = this.P; }
      if (P.si >= P.plan.length) { const perf = P.perf + 1; this.build(); P = this.P; P.perf = perf; }
      if (P.ensKey !== (c.ens || []).join(',')) this.recast();
      const [kind, segLen, who] = P.plan[P.si], L = P.beats.length;
      // where in the changes: intros and tags loop the last bars; everything else runs through the chorus
      let idx;
      if (kind === 'intro') idx = (L - Math.min(L, segLen) + P.segT) % L;
      else if (kind === 'tag') { const tl = Math.min(L, 16); idx = L - tl + (P.segT % tl); }
      else idx = P.pos % L;
      const ch = P.beats[idx], next = P.beats[(idx + 1) % L], bi = P.barOf[idx], beatInBar = P.inBar[idx], barsN = P.bars.length;
      const swing = c.tempo > 230 ? 0.6 : 0.667, inten = kind === 'storm' ? 0.95 : kind === 'solo' ? 0.55 + 0.4 * (P.segT / segLen) : 0.5;
      const late = c.era === 'late', quartet = c.era === 'quartet';
      const ending = kind === 'tag' && P.segT >= segLen - 4;
      // ── drums ──
      if (P.drums) {
        if (late) freeOrCalm.call(this, kind, notes, P);
        else if (kind === 'trade' && Math.floor(P.segT / 16) % 2 === 1) {      // the drummer's four bars
          for (const off of [0, 0.333, 0.667]) if (R() < 0.75) notes.push([P.drums, [38, 48, 45, 36, 38][Math.floor(R() * 5)], 0.3, 0.45 + 0.4 * R(), 'drums', off]);
          if (beatInBar === 0 && R() < 0.4) notes.push([P.drums, 49, 1, 0.6, 'drums', 0]);
        } else if (ending) { if (P.segT === segLen - 4) notes.push([P.drums, 49, 4, 0.7, 'drums', 0], [P.drums, 36, 1, 0.6, 'drums', 0]); }
        else if (quartet) J.elvin(this.st, R, beatInBar, bi, barsN, notes, P.drums, kind === 'solo' ? 0.4 + 0.6 * (P.segT / segLen) : 0.45);
        else J.swingDrums(this.st, R, beatInBar, bi, barsN, notes, P.drums, { swing, soft: kind === 'intro', busy: kind === 'solo' ? 0.4 : 0.25 });
      }
      if (P.perc && (quartet || late) && beatInBar === 0 && R() < (late ? 0.4 : 0.12)) notes.push([P.perc, [85, 84, 81][Math.floor(R() * 3)], 1, 0.3, 'perc', R() * 0.5]);
      // ── bass ──
      if (P.bass && !(kind === 'solo' && who === P.bass)) {
        if (late) { if (R() < (kind === 'storm' ? 0.8 : 0.3)) { const sc = J.scaleNotes(P.beats[0], 31, 50); for (const off of kind === 'storm' ? [0, 0.333, 0.667] : [0]) if (R() < 0.7) notes.push([P.bass, sc[Math.floor(R() * sc.length)], 0.6, 0.5 + 0.3 * R(), 'bass', off]); } }
        else if (ending) { if (P.segT === segLen - 4) notes.push([P.bass, J.fold(P.beats[L - 1].root + 36, [31, 52]), 4, 0.7, 'bass', 0]); }
        else if (quartet && (ch.kind === 'min' || ch.kind === 'sus') && P.beats.every(b => b.root === P.beats[0].root || true) && kind !== 'head' && (P.text.includes('x16') || P.text.includes('x4'))) {
          // Garrison's pedal: the root and its fifth, ringing, with a strum of the open strings now and then
          if (beatInBar === 0 || beatInBar === 2) notes.push([P.bass, J.fold(ch.root + 36, [31, 45]), 1.9, 0.7, 'bass', 0]);
          if (beatInBar === 3 && R() < 0.5) notes.push([P.bass, J.fold(ch.root + 43, [36, 52]), 0.8, 0.55, 'bass', 0.667]);
        } else if (kind === 'intro' && !quartet) J.twoFeel(this.st, R, ch, beatInBar, notes, P.bass);
        else J.walk(this.st, R, ch, next, beatInBar, notes, P.bass, { skips: true });
      }
      // ── piano ──
      if (P.piano && !(kind === 'solo' && who === P.piano)) {
        if (late) {
          if (R() < (kind === 'storm' ? 0.55 : 0.2)) {                       // clusters and rolls
            const base = J.fold(P.beats[0].root + 48 + Math.floor(R() * 24), [40, 84]); const n = 3 + Math.floor(R() * 4);
            for (let i = 0; i < n; i++) notes.push([P.piano, base + i * (1 + Math.floor(R() * 3)), 0.6 + R(), 0.4 + 0.4 * R(), 'piano', kind === 'storm' ? R() * 0.9 : i * 0.08]);
          }
        } else if (!ending || P.segT === segLen - 4) {
          if (quartet) {
            const pat = kind === 'solo' ? [[0, 0], [1, 0.667], [2, 0.333], [3, 0.667]] : J.COMP.push;
            for (const [b, off] of pat) if (b === beatInBar && R() < 0.75) {
              const v = J.quartal(ch, R, 55); for (const m of v) notes.push([P.piano, m, 0.5, 0.5, 'piano', off]);
              if (b === 0) { const r = J.fold(ch.root + 36, [33, 48]); notes.push([P.piano, r, 1.5, 0.55, 'piano', 0], [P.piano, r + 7, 1.5, 0.5, 'piano', 0]); }
            }
          } else {
            const pat = kind === 'intro' ? J.COMP.two : (bi % 4 === 1 ? J.COMP.anticip : J.COMP.charleston);
            for (const [b, off] of pat) if (b === beatInBar && R() < 0.85) {
              this.voicing = J.rootless(ch, this.voicing);
              for (const m of this.voicing) notes.push([P.piano, m, off ? 0.3 : 0.55, 0.48 + 0.1 * R(), 'piano', off]);
            }
          }
          if (ending && P.segT === segLen - 4) { for (const m of J.rootless(P.beats[L - 1], null, 55, 76)) notes.push([P.piano, m, 4, 0.55, 'piano', 0.05]); }
        }
      }
      // ── the horns: the head, the solos, the cries ──
      const solo = (inst, style) => { if (!inst) return; for (const [m, off, len, vel] of this.imp(inst, style).beat(ch, next, beatInBar, inten, swing)) notes.push([inst, m, len, vel, 'solo', off, inst === P.horn ? 0.08 : -0.2, len > 1 ? undefined : 'straight']); };
      if (kind === 'head' || (kind === 'tag' && !ending)) {
        const hb = kind === 'head' ? P.segT : (L - Math.min(L, 16) + (P.segT % Math.min(L, 16)));
        for (const [b, off, len, m, vel] of P.head) if (b === hb) {
          if (P.horn) notes.push([P.horn, J.fold(m + (P.horn === 'soprano' && c.horn !== 'soprano' ? 7 : 0), window.Proc.INSTRUMENTS[P.horn].range), len, vel, 'head', off, 0.08]);
          if (P.horn2) { const r = window.Proc.INSTRUMENTS[P.horn2].range; notes.push([P.horn2, J.fold(m + (P.horn2 === 'bassclar' ? -12 : P.horn2 === 'flute' ? 12 : 0), r), len, vel * 0.85, 'head', off, -0.2]); }
          if (!P.horn && !P.horn2 && P.piano) notes.push([P.piano, J.fold(m + 12, [60, 88]), len, vel, 'head', off, 0]);
        }
      } else if (ending && P.segT === segLen - 4 && P.horn) {
        const last = P.beats[L - 1]; notes.push([P.horn, J.fold(last.root + last.tones[3 % last.tones.length] + 60, window.Proc.INSTRUMENTS[P.horn].range), 3.8, 0.6, 'head', 0, 0.08]);
      } else if (kind === 'solo') {
        solo(who, who === P.piano ? 'piano' : who === P.bass ? 'bass' : who === P.horn2 ? (P.horn2 === 'bassclar' ? 'murmur' : 'bop') : quartet ? 'modal' : (P.text.includes('x16') ? 'modal' : 'sheets'));
      } else if (kind === 'trade') {
        if (Math.floor(P.segT / 16) % 2 === 0) solo(who, 'sheets');
      } else if (kind === 'storm') {
        solo(who, 'free'); if (P.horn2 && who !== P.horn2 && R() < 0.5) solo(P.horn2, 'free');
      } else if (kind === 'invocation' || kind === 'calm') {
        if (P.horn && beatInBar === 0 && R() < 0.5) { const sc = J.scaleNotes(P.beats[0], 52, 74); notes.push([P.horn, sc[Math.floor(R() * sc.length)], 3.5, 0.45 + 0.2 * R(), 'cry', 0, 0.08]); }
      }
      // move on
      P.segT++; if (kind !== 'intro' && kind !== 'tag' && kind !== 'invocation' && kind !== 'calm' && kind !== 'storm') P.pos++;
      else if (kind === 'storm') P.pos++;
      if (P.segT >= segLen) { P.si++; P.segT = 0; if (kind === 'intro' || kind === 'invocation') P.pos = 0; }
      const view = { title: P.title, bars: P.bars, idx, bar: bi, beat: beatInBar, chord: ch.sym, sub: P.sub[idx], subs: P.sub, beatsL: P.beats, section: kind, who, era: c.era, perf: P.perf + 1, free: late, barStart: P.barStart };
      this.step++;
      return { step: this.step - 1, notes, view };
    }
  }
  function freeOrCalm(kind, notes, P) {
    const R = this.R;
    if (kind === 'storm') J.freeDrums(this.st, R, notes, P.drums, P.perc, 0.9);
    else if (R() < 0.35) { notes.push([P.drums, R() < 0.5 ? 51 : 49, 2, 0.25 + 0.2 * R(), 'drums', R() * 0.5, null, 'swell']); if (R() < 0.3) notes.push([P.drums, 45, 0.5, 0.3, 'drums', R()]); }
  }

  // ── the picture: the lead sheet, the bar being played, substituted chords in their own colour, the notes ──
  const COL = { tenor: '#e8a23a', soprano: '#f2d16b', piano: '#e9e4d8', upright: '#b4514f', kit: '#9aa0a6', perc: '#c8b6ff', bassclar: '#6fc2a6', flute: '#9ad7e8', trumpet: '#ffd166' };
  const LABEL = { tenor: 'tenor sax', soprano: 'soprano sax', piano: 'piano', upright: 'bass', bassclar: 'bass clarinet', flute: 'flute', trumpet: 'trumpet' };
  const SECTION = { intro: 'Intro', head: 'Head', solo: 'Solo', trade: 'Trading fours', tag: 'Tag', invocation: 'Invocation', storm: 'Free', calm: 'Calm' };
  function draw(cx, W, H, s) {
    cx.fillStyle = '#0a0908'; cx.fillRect(0, 0, W, H);
    const at = s.at, v = at && at.view, sc = W / 1000, now = s.now;
    if (!v) { cx.fillStyle = 'rgba(255,255,255,.55)'; cx.font = `${Math.round(18 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H / 2); return; }
    cx.textAlign = 'left'; cx.fillStyle = 'rgba(255,255,255,.85)'; cx.font = `600 ${Math.round(16 * sc)}px "IBM Plex Serif", Georgia, serif`;
    cx.fillText(v.title, 24 * sc, 34 * sc);
    cx.font = `${Math.round(12.5 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = 'rgba(255,255,255,.6)';
    cx.fillText(`${SECTION[v.section] || v.section}${v.who && (v.section === 'solo' || v.section === 'trade' || v.section === 'storm') ? ': ' + (LABEL[v.who] || v.who) : ''} · performance ${v.perf}`, 24 * sc, 54 * sc);
    // the lead sheet: four bars to a line, the current one lit
    const bars = v.bars, perRow = bars.length > 32 ? 8 : 4, rows = Math.ceil(bars.length / perRow), top = 72 * sc, gh = H * 0.62 - top, rh = Math.min(30 * sc, gh / rows), bw = (W - 48 * sc) / perRow;
    for (let i = 0; i < bars.length; i++) {
      const x = 24 * sc + (i % perRow) * bw, y = top + Math.floor(i / perRow) * rh, on = i === v.bar && !v.free;
      cx.fillStyle = on ? 'rgba(232,162,58,.22)' : 'rgba(255,255,255,.03)'; cx.fillRect(x + 1, y + 1, bw - 2, rh - 2);
      cx.strokeStyle = 'rgba(255,255,255,.18)'; cx.beginPath(); cx.moveTo(x, y + 3); cx.lineTo(x, y + rh - 3); cx.stroke();
      // chord symbols as played (after any substitution)
      const b0 = v.barStart[i]; let last = null, k = 0; const syms = [];
      for (let q = 0; q < 4 && b0 + q < v.beatsL.length; q++) { const c = v.beatsL[b0 + q]; if (c !== last) { syms.push([q, c.sym, v.subs[b0 + q]]); last = c; } }
      cx.font = `${Math.round((rows > 16 ? 9.5 : 12) * sc)}px "IBM Plex Sans", sans-serif`;
      for (const [q, sym, isSub] of syms) { cx.fillStyle = isSub ? '#7fd1c2' : on ? '#fff' : 'rgba(255,255,255,.72)'; cx.fillText(sym, x + 6 * sc + q * (bw - 8 * sc) / 4, y + rh * 0.68); k++; }
    }
    // the notes of the last few seconds: pitch up the screen, time across, colour by instrument
    const y0 = H * 0.66, y1 = H * 0.97, span = 6;
    cx.fillStyle = 'rgba(255,255,255,.04)'; cx.fillRect(0, y0, W, y1 - y0);
    for (const e of s.timeline) { if (e.t < now - span || e.t > now + 0.05) continue;
      for (const n of e.notes) { if (n[0] === 'kit' || n[0] === 'perc') continue; const t = e.t + (n[5] || 0) * e.d; if (t > now) continue;
        const x = W * (1 - (now - t) / span), y = y1 - (n[1] - 28) / 64 * (y1 - y0), w = Math.max(2 * sc, n[2] * e.d / span * W);
        cx.globalAlpha = 0.35 + 0.6 * n[3]; cx.fillStyle = COL[n[0]] || '#fff'; cx.fillRect(x, y - 2 * sc, w, 4 * sc); } }
    cx.globalAlpha = 1;
    if (v.subs && v.subs.some(Boolean)) { cx.fillStyle = '#7fd1c2'; cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'right'; cx.fillText('Coltrane substitution', W - 24 * sc, 34 * sc); }
  }

  const INSTS = ['tenor', 'soprano', 'piano', 'upright', 'kit', 'perc', 'bassclar', 'flute', 'trumpet'];
  const songs = Object.entries(J.SONGBOOK).map(([k, s]) => [k, s.title]);
  window.Proc.engine({
    onStep: (r, t, d, kit) => { if (window.VoiceStudio) window.VoiceStudio.onStep(r, t, d, kit); },
    name: 'algocoltrane', Score: ColtraneScore, seed: 1926, instruments: INSTS,
    lead: { parts: ['head'], note: 'the head (solos stay with each soloist)' },
    defaults: { era: 'early', source: 'changes', changes: 'thirds', song: 'rhythm', chart: '', sub: false, horn: 'tenor', tempo: 200, choruses: 2, ens: ['tenor', 'piano', 'upright', 'kit', 'perc'], vol: { tenor: 1, soprano: 1, bassclar: 1, flute: 1, trumpet: 1, piano: 0.3, upright: 0.4 } },
    controls: [
      { type: 'seg', key: 'era', label: 'Era', options: [['early', 'Early'], ['quartet', 'Quartet'], ['late', 'Late']],
        info: 'Which Coltrane plays.\n\nEarly (1955–60): hard bop. Walking bass, the piano comping in short Charleston rhythms, swing drums, and the tenor in "sheets of sound": fast runs of arpeggios and patterns through every chord; at the end the horn trades four bars at a time with the drums.\n\nQuartet (1961–65): the classic quartet. The piano in fourths over open fifths, the bass on a pedal or walking, the drums in rolling triplets, the horn in fourths, pentatonic patterns and long climbs, with a bass solo.\n\nLate (1965–67): free. No fixed beat or changes: rolling drums, bells, piano clusters and the horn crying out, between a quiet invocation and a calm ending.' },
      { type: 'seg', key: 'source', label: 'Build from', options: [['changes', 'Chord transitions'], ['songbook', 'Songbook'], ['own', 'My chart']],
        info: 'What the performance is built on.\n\nChord transitions: a set of changes written by rule in a key the seed chooses.\n\nSongbook: the chord changes of a song from the American songbook, as jazz players commonly play them. Only songs published in 1930 or before are included; the head played over them is a new melody, written by rule, as jazz musicians did with "contrafacts".\n\nMy chart: chords you type yourself.' },
      { type: 'select', key: 'changes', label: 'Transitions', options: Object.entries(J.CHANGES).map(([k, g]) => [k, g.title]), when: s => s.source === 'changes',
        info: 'Coltrane changes: three keys a major third apart, each reached through its own dominant, the harmony of his late-1950s pieces. ii–V–I through the keys: the basic move of jazz harmony, in a new key every four bars. Twelve-bar and minor blues. Modal: one chord for 16 bars, a half step up for 8, back for 8, the form of his modal pieces. Rhythm changes: the changes of I Got Rhythm in a new key. Pedal point: one bass note with chords moving over it.' },
      { type: 'select', key: 'song', label: 'Song', options: songs, when: s => s.source === 'songbook',
        info: 'Songs from the American songbook published in 1930 or before (and so free to use), with the changes jazz players commonly play. You can see and copy each chart below to make your own version.' },
      { type: 'text', key: 'chart', label: 'Chart', rows: 5, button: 'Play this chart', when: s => s.source === 'own' || true,
        show: s => s.source === 'own' && s.chart ? s.chart : (s.source === 'songbook' ? (J.SONGBOOK[s.song] || {}).chart : '') || s.chart || 'Dm7 G7 | Cmaj7 | Fm7 Bb7 | Ebmaj7 |\nAbm7 Db7 | Gbmaj7 | Am7 D7 | Gmaj7 |',
        check: t => J.chartError(t),
        info: 'Type your own chord transitions and press "Play this chart"; the performance switches to them at the next bar. Bars are separated by | or new lines. In a bar, one chord lasts four beats, two chords two each, three chords 2 + 1 + 1, four chords one each. "%" repeats the bar before; "x8" after a chord repeats its bar eight times.\n\nChords: C, Cmaj7, C6, Cm7, Cm6, Cm(maj7), C7, C9, C13, C7b9, C7#11, C7alt, Csus, Cm7b5 (or Cø), Cdim7, and slash chords like Bb/C. With "Songbook" chosen, the box shows the song\'s chart, ready to edit.' },
      { type: 'check', key: 'sub', label: 'Substitution', text: 'Coltrane substitution', info: 'Wherever a dominant resolves to its tonic (G7 to C), the two chords become a tour of three keys a major third apart (E♭7 A♭ B7 E G7 C), as Coltrane reharmonized songs like But Not for Me and Body and Soul. Substituted chords are shown in green on the lead sheet. Needs at least six beats of dominant and tonic; works best on songbook charts.' },
      { type: 'seg', key: 'horn', label: 'Horn', options: [['tenor', 'Tenor'], ['soprano', 'Soprano']], info: 'Which saxophone leads: the tenor, his first voice, or the soprano he took up in 1960 for My Favorite Things.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 50, max: 300, fmt: x => x + ' BPM', info: 'Beats per minute. Early Coltrane often went very fast (above 280 for his fastest pieces); ballads sit around 60. Changing the era sets a typical tempo, which you can then move.' },
      { type: 'range', key: 'choruses', label: 'Solo length', min: 1, max: 6, fmt: x => x + (x > 1 ? ' choruses' : ' chorus'), info: 'How many times through the form each soloist plays. Coltrane\'s own solos were famously long; the quartet adds a chorus for the horn.' },
    ],
    linked: { era: v => ({ tempo: v === 'early' ? 200 : v === 'quartet' ? 168 : 120 }), chart: () => ({ source: 'own' }) },
    describe: s => s.era === 'late' ? 'Free: an invocation, a storm with no fixed beat, a calm. Bells, cries, clusters.'
      : `${s.era === 'early' ? 'Hard bop' : 'The classic quartet'} over ${s.source === 'songbook' ? (J.SONGBOOK[s.song] || {}).title : s.source === 'own' ? 'your chart' : (J.CHANGES[s.changes] || {}).title}${s.sub ? ', with the Coltrane substitution' : ''}: head, solos, ${s.era === 'early' ? 'trading fours, ' : ''}head.`,
    draw,
  });
  window.ColtraneScore = ColtraneScore;
})();
