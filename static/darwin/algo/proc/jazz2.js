/* The jazz family: eleven innovators from New Orleans to bossa nova and nuevo tango, each written by rule from their
   ideas. The alto saxophone is a recording (Karoryfer Weresax, CC0). Stand-ins are named on the pages:
   the accordion plays Piazzolla's bandoneon, a muted trumpet sings for voices. No tune or recording of theirs is used. */
(function () {
  'use strict';
  const W = window.World, C = window.Classic, K = window.Rock, { chord, fold, near, pcs } = C, r = W.r;
  const per = (list, n) => list.flatMap(c => new Array(n).fill(c));
  const sw = (t, amt) => (Math.abs(((t % 4) + 4) % 4 - 2) < 1e-6 ? t + (amt ?? 0.67) : t);       // swing the off-beat eighths
  const dom = (root) => C.mk(((root % 12) + 12) % 12, [0, 4, 7, 10], ((root % 12) + 12) % 12, '7', C.MODES.mixolydian, ((root % 12) + 12) % 12);
  const min7 = (root) => C.mk(((root % 12) + 12) % 12, [0, 3, 7, 10], ((root % 12) + 12) % 12, 'm7', C.MODES.dorian, ((root % 12) + 12) % 12);
  const maj7 = (root) => C.mk(((root % 12) + 12) % 12, [0, 4, 7, 11], ((root % 12) + 12) % 12, 'maj7', C.MAJ, ((root % 12) + 12) % 12);
  const blues = k => [dom(k), dom(k + 5), dom(k), dom(k), dom(k + 5), dom(k + 5), dom(k), dom(k), min7(k + 2), dom(k + 7), dom(k), dom(k + 7)];
  const rhythm = k => { const A = [maj7(k), dom(k + 9), min7(k + 2), dom(k + 7), maj7(k), dom(k + 9), min7(k + 2), dom(k + 7)], B = [dom(k + 4), dom(k + 4), dom(k + 9), dom(k + 9), dom(k + 2), dom(k + 2), dom(k + 7), dom(k + 7)]; return [A, A, B, A]; };
  // the rhythm section: a walking bass, comping, swinging ride and hi-hat on 2 and 4
  const walk = (ev, chs, who, t0) => chs.forEach((c, i) => { const b = fold(near(c.root, 40), [31, 47]), nx = chs[i + 1] || c, nb = fold(near(nx.root, b), [31, 49]); [b, b + r2(c), b + 7, nb + (nb > b ? -1 : 1)].forEach((m, j) => ev.push([(t0 || 0) + i * 16 + j * 4, who || 'bass', fold(m, [28, 52]), 3.6, 0.7 + 0.08 * (j === 0), 'bass'])); });
  const r2 = c => c.tones[1];
  const ride = (ev, bars, R, o) => { o = o || {}; for (let b = 0; b < bars; b++) { const t0 = b * 16; [0, 4, 6, 8, 12, 14].forEach(s => ev.push([sw(t0 + s, o.swing), 'drums', o.brush ? 38 : 51, 1, s % 4 ? 0.38 : 0.5, 'drums'])); [4, 12].forEach(s => ev.push([t0 + s, 'drums', 44, 1, 0.45, 'drums'])); if (R() < (o.bomb ?? 0.2)) ev.push([sw(t0 + r(R, [6, 10, 14]), o.swing), 'drums', r(R, [36, 38]), 1, 0.55, 'drums']); } };
  const comp = (ev, chs, R, who, o) => { o = o || {}; chs.forEach((c, i) => r(R, o.pats || [[2, 10], [6], [0, 8], [14], [4, 12]]).forEach(s => { const p = pcs(c), v = [p[1], p[3] ?? p[0], (p[0] + 2) % 12].map(x => fold(x + 60, [52, 74])); v.forEach(m => ev.push([sw(i * 16 + s), who || 'piano', m, o.len || 2, o.vel || 0.38, 'comping'])); })); };
  // a bebop line: eighth notes, chord tones on the beats, chromatic approach and enclosure into them
  function bop(R, chs, lo, hi, o) {
    o = o || {}; const out = []; let m = Math.round((lo + hi) / 2);
    chs.forEach((c, i) => { const ct = pcs(c), sc = c.scale.map(x => (c.root + x) % 12);
      for (let s = 0; s < 16; s += 2) { if (R() < (o.rest ?? 0.12)) continue; const beat = s % 4 === 0;
        let target = beat ? ct : sc; let cand = []; for (let x = m - 4; x <= m + 4; x++) if (target.includes(((x % 12) + 12) % 12) && x >= lo && x <= hi && x !== m) cand.push(x); if (!cand.length) cand = [fold(m + 2, [lo, hi])];
        let nx = r(R, cand); if (!beat && R() < (o.chrom ?? 0.3)) nx = m + (R() < 0.5 ? 1 : -1);
        if (R() < 0.08) nx = fold(nx + r(R, [-12, 12]), [lo, hi]); m = Math.max(lo, Math.min(hi, nx)); out.push([i * 16 + s, m, 2, beat ? 0.66 : 0.56]); } });
    return out;
  }
  const play = (ev, notes, who, part, o) => notes.forEach(([t, m, l, v]) => ev.push([o && o.straight ? t : sw(t, o && o.swing), who, m, l * 0.95, v * ((o && o.vel) || 1), part, o && o.shape ? o.shape(l) : undefined]));
  const head = (R, chs, lo, hi) => C.melody(R, per(chs, 4), { range: [lo, hi], rhythms: [[2, 2, 4], [3, 1, 4], [4, 4], [2, 1, 1, 4], [6, 2], [8]], leap: 0.12 });
  const NIGHT = { paper: '#101219', line: 'rgba(255,255,255,.1)', ink: '#f2f2f2', ink2: 'rgba(242,242,242,.55)', accent: '#f0b429', inks: ['#f0b429', '#e76f51', '#76c7c0', '#a29bfe', '#e0e0e0', '#ff8fab'] };

  // ── Duke Ellington ──
  W.def({ after: true, cls: 'EllingtonScore', name: 'algoellington', salt: 0xe111, seed: 1940, idea: 'the big band orchestrated as a palette of individual voices: growling plunger-muted brass over tom-toms (the jungle style), unusual voicings that put the clarinet low and the trombone high, saxophone soli and shout choruses in call and response.',
    describeAll: 'Jungle, mood and swing pieces', pieces: { jungle: 'Jungle style (growl brass, tom-toms)', mood: 'Mood (an unusual voicing)', swing: 'Swing (sax soli, shout chorus)' },
    knob: { key: 'growl', label: 'Growl', info: 'How much the plunger-muted trumpet and trombone growl and bend.', def: 60 },
    instruments: ['harmon', 'trumpet', 'trombone', 'clarinet', 'tenor', 'alto', 'bassclar', 'piano', 'upright', 'kit', 'guitar'], cast: { growl: ['harmon'], tpt: ['trumpet'], tbn: ['trombone'], cl: ['clarinet'], ten: ['tenor'], alto: ['alto'], bari: ['bassclar'], piano: ['piano'], bass: ['upright'], drums: ['kit'], gtr: ['guitar'] },
    vol: { harmon: 1.2, trumpet: 0.9, trombone: 0.9, clarinet: 0.9, tenor: 1, alto: 0.9, bassclar: 0.8, piano: 0.8, upright: 0.9, kit: 1.2, guitar: 0.4 }, lead: { parts: ['growl', 'lead'], inst: 'harmon', note: 'the growling trumpet and the leads' },
    roles: [[['growl', 'lead'], 'Lead and growl'], [['saxes'], 'Saxophones'], [['brass'], 'Brass'], [['comping', 'bass'], 'Piano and bass'], [['drums'], 'Drums']], ranges: [[55, 90], [43, 84], [40, 84], [28, 74], [35, 54]], look: Object.assign({}, NIGHT, { accent: '#e9c46a' }),
    build(R, piece, k) {
      const key = r(R, [3, 10, 5, 0]);
      if (piece === 'jungle') { const chs = per([min7(key), min7(key), dom(key + 5), min7(key)], 1), all = K.times(chs, 4);
        const toms = (ev, bars) => { for (let b = 0; b < bars; b++) [0, 3, 6, 8, 11, 14].forEach((s, i) => ev.push([b * 16 + s, 'drums', i % 2 ? 45 : 48, 1, 0.55 + 0.15 * (s === 0), 'drums'])); };
        const growl = (ev, chs, who) => play(ev, head(R, chs, 58, 79), who, 'growl', { shape: l => l >= 2 && R() < 0.5 + 0.5 * k ? r(R, ['gl-2', 'gl+1:-1', 'gl-1:+1', 'gl-3']) : undefined });
        return { title: r(R, ['Black and Tan', 'East St. Louis', 'Echoes of the', 'Jungle']) + ' ' + r(R, ['Fantasy', 'Toodle-Oo', 'Jungle', 'Nights in Harlem']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: 108,
          secs: [{ name: 'i', label: 'Tom-toms and low reeds', bars: 4, chords: per(chs, 4), events: (() => { const ev = []; toms(ev, 4); chs.forEach((c, i) => [0, 8].forEach(s => ev.push([i * 16 + s, 'bari', fold(c.root, [36, 48]), 6, 0.6, 'saxes']))); return ev; })() },
            { name: 'g', label: 'The growl (plunger trumpet)', bars: 16, chords: per(all, 4), events: (() => { const ev = []; toms(ev, 16); growl(ev, all, 'growl'); walk(ev, all); comp(ev, all, R, 'piano', { pats: [[0], [8]] }); return ev; })() },
            { name: 't', label: 'Trombone answers', bars: 16, chords: per(all, 4), events: (() => { const ev = []; toms(ev, 16); growl(ev, all, 'tbn'); walk(ev, all); all.forEach((c, i) => pcs(c).forEach((p, j) => ev.push([i * 16, ['cl', 'alto', 'ten'][j], fold(p, [55, 76]), 15, 0.35, 'saxes']))); return ev; })() }] };
      }
      if (piece === 'mood') { const chs = [maj7(key), dom(key + 2), min7(key + 2), dom(key + 7), maj7(key), dom(key + 9), min7(key + 2), dom(key + 7)];
        // the trick: muted trumpet on top, trombone high, clarinet at the bottom of its range: three voices close, inverted
        const voice = (ev, t0) => { const mel = head(R, chs, 64, 77); mel.forEach(([t, m, l, v]) => { const c = chs[Math.min(chs.length - 1, Math.floor(t / 16))]; const below = pcs(c).map(p => near(p, m - 4)).filter(x => x < m).sort((a, b) => b - a);
            ev.push([t0 + t, 'growl', m, l, v * 0.8, 'lead']); ev.push([t0 + t, 'tbn', below[0] ?? m - 4, l, v * 0.7, 'brass']); ev.push([t0 + t, 'cl', fold((below[1] ?? m - 7) - 12, [50, 62]), l, v * 0.7, 'saxes']); }); };
        return { title: r(R, ['Mood', 'Prelude to', 'In a', 'Solitude']) + ' ' + r(R, ['Indigo', 'a Kiss', 'Sentimental Mood', 'Blue']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 72,
          secs: [{ name: 'a', label: 'The voicing (trumpet, trombone, clarinet)', bars: 8, chords: per(chs, 4), events: (() => { const ev = []; voice(ev, 0); walk(ev, chs); comp(ev, chs, R, 'piano', { pats: [[0], [8]], vel: 0.3 }); ride(ev, 8, R, { brush: true, bomb: 0 }); return ev; })() },
            { name: 'p', label: 'Piano interlude', bars: 8, chords: per(chs, 4), events: (() => { const ev = []; play(ev, head(R, chs, 62, 86), 'piano', 'lead'); walk(ev, chs); ride(ev, 8, R, { brush: true, bomb: 0 }); return ev; })() },
            { name: 'a2', label: 'The voicing again', bars: 8, chords: per(chs, 4), events: (() => { const ev = []; voice(ev, 0); walk(ev, chs); ride(ev, 8, R, { brush: true, bomb: 0 }); return ev; })() }] };
      }
      const chs = rhythm(key).flat();
      const soli = (ev, ch, t0) => { const lead = bop(R, ch, 62, 80, { rest: 0.05 }); lead.forEach(([t, m, l, v]) => { const c = ch[Math.floor(t / 16)]; ev.push([sw(t0 + t), 'alto', m, l, v, 'saxes']); const below = pcs(c).map(p => near(p, m - 3)).filter(x => x < m).sort((a, b) => b - a); ev.push([sw(t0 + t), 'ten', below[0] ?? m - 5, l, v * 0.8, 'saxes']); ev.push([sw(t0 + t), 'cl', (below[1] ?? m - 8), l, v * 0.7, 'saxes']); }); };
      const shout = (ev, ch) => ch.forEach((c, i) => { if (i % 2) return; [[0, 2], [3, 1], [6, 4]].forEach(([s, l]) => pcs(c).forEach((p, j) => ev.push([sw(i * 16 + s), ['tbn', 'tpt', 'growl'][j % 3], fold(p + 60, [55, 82]), l, 0.75, 'brass']))); });
      return { title: r(R, ['Cotton Tail', 'Harlem Air', 'Main Stem', 'Jack the Bear', 'Rockin\' in']) + ' ' + r(R, ['Shaft', 'Rhythm', 'Stomp', '']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 196,
        secs: [{ name: 'h', label: 'Head (brass and saxes)', bars: 32, chords: per(chs, 4), events: (() => { const ev = []; play(ev, head(R, chs, 62, 80), 'tpt', 'lead'); walk(ev, chs); comp(ev, chs, R, 'gtr', { pats: [[0, 4, 8, 12]], len: 1, vel: 0.3 }); ride(ev, 32, R); return ev; })() },
          { name: 's', label: 'Saxophone soli', bars: 32, chords: per(chs, 4), events: (() => { const ev = []; soli(ev, chs, 0); walk(ev, chs); ride(ev, 32, R); return ev; })() },
          { name: 'sh', label: 'Shout chorus (call and response)', bars: 32, chords: per(chs, 4), events: (() => { const ev = []; shout(ev, chs); soli(ev, chs.slice(1), 16); walk(ev, chs); ride(ev, 32, R, { bomb: 0.5 }); return ev; })() }] };
    } });

  // ── Charlie Parker ──
  W.def({ after: true, cls: 'ParkerScore', name: 'algoparker', salt: 0xb1bd, seed: 1945, idea: 'bebop: very fast tempos, long eighth-note lines that hit the chord tones on the beat and slide into them chromatically, extended and substituted chords (a tritone away), the head played in unison with the trumpet.',
    describeAll: 'Blues, rhythm changes and ballads', pieces: { blues: 'Blues (twelve bars, fast)', rhythm: 'Rhythm changes (AABA)', ballad: 'Ballad with double-time runs' },
    knob: { key: 'chrom', label: 'Chromatic', info: 'How many passing and approach notes from outside the chord the solos use, and how often a chord is replaced by the one a tritone away.', def: 60 },
    instruments: ['alto', 'trumpet', 'piano', 'upright', 'kit'], cast: { alto: ['alto'], tpt: ['trumpet'], piano: ['piano'], bass: ['upright'], drums: ['kit'] }, vol: { alto: 1.2, trumpet: 0.9, piano: 0.8, upright: 1, kit: 1.2 },
    lead: { parts: ['head', 'solo'], inst: 'alto', note: 'the alto line' }, roles: [[['head', 'solo'], 'Alto sax'], [['trumpet'], 'Trumpet'], [['comping'], 'Piano'], [['bass'], 'Bass'], [['drums'], 'Drums']], ranges: [[55, 92], [55, 86], [48, 80], [28, 52], [35, 54]], look: NIGHT,
    build(R, piece, k) {
      const key = r(R, [5, 10, 3]), sub = c => (R() < k * 0.4 && c.sym && /7$/.test(c.sym) && !/m7|maj7/.test(c.sym) ? dom(c.root + 6) : c);
      const form = piece === 'blues' ? blues(key) : piece === 'rhythm' ? rhythm(key).flat() : [maj7(key), dom(key + 9), min7(key + 2), dom(key + 7), min7(key + 4), dom(key + 9), min7(key + 2), dom(key + 7)];
      const chorus = (label, f) => { const ev = []; f(ev); return { name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: form.length, chords: per(form, 4), events: ev }; };
      const solo = (ev, ch, dbl) => { const ln = bop(R, ch.map(sub), 58, 88, { chrom: 0.15 + 0.5 * k, rest: 0.08 }); if (dbl) { const fast = []; ln.forEach(([t, m, l, v]) => { fast.push([t, m, 1, v]); fast.push([t + 1, m + r(R, [1, -1, 2, -2]), 1, v * 0.9]); }); play(ev, fast, 'alto', 'solo', { straight: true }); } else play(ev, ln, 'alto', 'solo'); };
      const rhy = (ev, ch, ballad) => { walk(ev, ch); comp(ev, ch, R); ride(ev, ch.length, R, ballad ? { brush: true, bomb: 0 } : {}); };
      const hd = head(R, form, 62, 84).map(([t, m, l, v]) => [t, m, Math.min(l, 4), v]);
      const ballad = piece === 'ballad';
      return { title: r(R, ['Now\'s the', 'Ko', 'Billie\'s', 'Moose the', 'Anthro', 'Confirm', 'Scrapple from']) + r(R, ['Time', 'Ko', 'Bounce', 'Mooche', 'pology', 'ation', ' the Apple']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: ballad ? 66 : piece === 'blues' ? 220 : 248,
        secs: [chorus('Head (alto and trumpet in unison)', ev => { play(ev, hd, 'alto', 'head'); play(ev, hd.map(([t, m, l, v]) => [t, m, l, v * 0.8]), 'tpt', 'trumpet'); rhy(ev, form, ballad); }),
          chorus('Alto solo', ev => { solo(ev, form, ballad); rhy(ev, form, ballad); }), chorus('Alto solo, chorus 2', ev => { solo(ev, form, ballad || k > 0.6); rhy(ev, form, ballad); }),
          chorus('Trumpet solo', ev => { play(ev, bop(R, form, 58, 84, { chrom: 0.3 }), 'tpt', 'trumpet'); rhy(ev, form, ballad); }),
          chorus('Trading fours with the drums', ev => { for (let b = 0; b < form.length; b += 8) { play(ev, bop(R, form.slice(b, b + 4), 58, 88, { chrom: 0.4 }).map(([t, m, l, v]) => [t + b * 16, m, l, v]), 'alto', 'solo'); for (let t = (b + 4) * 16; t < (b + 8) * 16 && t < form.length * 16; t += r(R, [1, 2])) ev.push([t, 'drums', r(R, [38, 45, 48, 36]), 1, 0.6, 'drums']); } walk(ev, form); }),
          chorus('Head', ev => { play(ev, hd, 'alto', 'head'); play(ev, hd, 'tpt', 'trumpet', { vel: 0.8 }); rhy(ev, form, ballad); })] };
    } });

  // ── Louis Armstrong ──
  W.def({ after: true, cls: 'ArmstrongScore', name: 'algoarmstrong', salt: 0xa257, seed: 1928, idea: 'the improvising soloist: a trumpet that swings (lays the notes behind and across the beat), opens with a bravura cadenza, solos over stop-time breaks, and leads New Orleans polyphony with clarinet weaving above and trombone sliding below.',
    describeAll: 'Hot Five pieces', pieces: { hotfive: 'Hot Five stomp (polyphony, stop-time)', cadenza: 'Opening cadenza and blues', ballad: 'Ballad (behind the beat)' },
    knob: { key: 'swing', label: 'Swing', info: 'How far the trumpet lays its notes behind and across the beat.', def: 60 },
    instruments: ['trumpet', 'clarinet', 'trombone', 'piano', 'acgtr', 'tuba', 'kit', 'harmon'], cast: { tpt: ['trumpet'], cl: ['clarinet'], tbn: ['trombone'], piano: ['piano'], banjo: ['acgtr'], bass: ['tuba'], drums: ['kit'], scat: ['harmon'] },
    vol: { trumpet: 1.2, clarinet: 0.9, trombone: 0.9, piano: 0.8, acgtr: 0.5, tuba: 0.8, kit: 1, harmon: 1 }, lead: { parts: ['trumpet'], inst: 'trumpet', note: 'the trumpet' },
    roles: [[['trumpet', 'scat'], 'Trumpet and scat (muted trumpet)'], [['clarinet'], 'Clarinet'], [['trombone'], 'Trombone'], [['rhythm'], 'Piano, banjo, tuba'], [['drums'], 'Drums']], ranges: [[55, 90], [55, 92], [40, 72], [28, 72], [35, 54]], look: { paper: '#f3ead7', line: 'rgba(80,50,20,.15)', ink: '#2b1d0e', ink2: 'rgba(43,29,14,.6)', accent: '#b5651d', inks: ['#b5651d', '#3b6e8f', '#6b8e23', '#7b3f00', '#2b1d0e'] },
    build(R, piece, k) {
      const key = r(R, [3, 10, 0, 5]), late = 0.2 + 0.5 * k;
      const two = (ev, ch) => ch.forEach((c, i) => { [0, 8].forEach(s => ev.push([i * 16 + s, 'bass', fold(s ? c.root + 7 : c.root, [33, 48]), 6, 0.6, 'rhythm'])); [0, 4, 8, 12].forEach(s => K.gvoice(c, 48).slice(1, 4).forEach(m => ev.push([i * 16 + s, 'banjo', m, 1, 0.35, 'rhythm']))); [4, 12].forEach(s => pcs(c).forEach(p => ev.push([i * 16 + s, 'piano', fold(p, [55, 72]), 2, 0.3, 'rhythm']))); for (let s = 0; s < 16; s += 4) ev.push([i * 16 + s, 'drums', s % 8 ? 38 : 36, 1, 0.4, 'drums']); });
      const tpt = (ev, ch, o) => play(ev, head(R, ch, 60, 86).map(([t, m, l, v]) => [t + (R() < late ? r(R, [0.33, 0.67, 1]) : 0), m, l, v]), o && o.who || 'tpt', 'trumpet', { shape: l => l >= 4 && R() < 0.4 ? 'gl-1' : undefined });
      const cl = (ev, ch) => play(ev, bop(R, ch, 67, 92, { rest: 0.2 }).map(([t, m, l, v]) => [t, m, l, v * 0.7]), 'cl', 'clarinet');
      const tbn = (ev, ch) => ch.forEach((c, i) => { ev.push([i * 16, 'tbn', fold(c.root + 12, [40, 60]), 6, 0.55, 'trombone', R() < 0.5 ? 'gl+5' : undefined]); ev.push([i * 16 + 8, 'tbn', fold(pcs(c)[1] + 12, [40, 64]), 6, 0.5, 'trombone']); });
      const form = piece === 'cadenza' ? blues(key) : [maj7(key), maj7(key), dom(key + 9), dom(key + 9), dom(key + 2), dom(key + 7), maj7(key), dom(key + 7)];
      const ch = (label, f, extra) => { const ev = []; f(ev); return Object.assign({ name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: form.length, chords: per(form, 4), events: ev }, extra || {}); };
      const secs = [];
      if (piece === 'cadenza') secs.push({ name: 'cad', label: 'Cadenza (free, unaccompanied)', bars: 4, chords: per([dom(key + 7)], 16), events: (() => { const ev = []; const sc = W.ladder(key, [0, 2, 3, 4, 7, 9, 10], 58, 89); let t = 0; for (let q = 0; q < 24; q++) { ev.push([t, 'tpt', sc[Math.min(sc.length - 1, Math.floor(q * sc.length / 24))], 1, 0.6 + 0.3 * q / 24, 'trumpet']); t += q < 20 ? r(R, [1, 1, 2]) : 4; } ev.push([t, 'tpt', fold(key + 7 + 72, [70, 86]), 8, 0.8, 'trumpet', 'gl-1']); return ev; })() });
      secs.push(ch('Ensemble (New Orleans polyphony)', ev => { tpt(ev, form); cl(ev, form); tbn(ev, form); two(ev, form); }));
      secs.push(ch('Stop-time (the band hits, the trumpet breaks)', ev => { form.forEach((c, i) => { pcs(c).forEach(p => ev.push([i * 16, 'piano', fold(p, [55, 72]), 1, 0.6, 'rhythm'])); ev.push([i * 16, 'bass', fold(c.root, [33, 48]), 1, 0.6, 'rhythm']); ev.push([i * 16, 'drums', 49, 1, 0.5, 'drums']); }); play(ev, bop(R, form, 60, 89, { rest: 0.05 }).filter(([t]) => t % 16 >= 2), 'tpt', 'trumpet'); }));
      secs.push(ch('Scat chorus', ev => { tpt(ev, form, { who: 'scat' }); two(ev, form); }));
      secs.push(ch('Out chorus', ev => { tpt(ev, form); cl(ev, form); tbn(ev, form); two(ev, form); ev.push([form.length * 16 - 8, 'tpt', fold(key + 84, [74, 89]), 8, 0.9, 'trumpet', 'gl-1']); }));
      return { title: r(R, ['West End', 'Potato Head', 'Struttin\' with', 'Heebie', 'Cornet Chop', 'Weather Bird']) + ' ' + r(R, ['Blues', 'Blues', 'Some Barbecue', 'Jeebies', 'Suey', 'Rag']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: piece === 'ballad' ? 72 : 176, secs };
    } });

  // ── Sun Ra ──
  W.def({ after: true, cls: 'SunRaScore', name: 'algosunra', salt: 0x5a12, seed: 1966, idea: 'Afrofuturism: the Arkestra between swing and outer space: cluster chords on organ and synthesizer, a big percussion choir, modal vamps and chants, swing charts that dissolve into free collective sound.',
    describeAll: 'Space chants, swing and cosmic noise', pieces: { space: 'Space chant (vamp, percussion choir)', swing: 'Swing chart into the cosmos', cosmic: 'Cosmic (synthesizer and percussion)' },
    knob: { key: 'space', label: 'Outer space', info: 'How far the music leaves the vamp: clusters, synthesizer sweeps, free blowing.', def: 60 },
    instruments: ['organ', 'lead', 'moog', 'piano', 'tenor', 'trumpet', 'trombone', 'bassclar', 'flute', 'afro', 'hand', 'kit', 'gong', 'choir', 'upright'], cast: { organ: ['organ'], synth: ['lead'], sbass: ['moog'], piano: ['piano'], ten: ['tenor'], tpt: ['trumpet'], tbn: ['trombone'], bari: ['bassclar'], fl: ['flute'], perc: ['afro'], hand: ['hand'], drums: ['kit'], gong: ['gong'], choir: ['choir'], bass: ['upright'] },
    vol: { organ: 0.6, lead: 0.55, moog: 0.6, piano: 0.9, tenor: 1, trumpet: 0.9, trombone: 0.9, bassclar: 0.8, flute: 0.9, afro: 1.2, hand: 1.1, kit: 1, gong: 0.8, choir: 0.7, upright: 0.9 }, lead: { parts: ['horns', 'synth'], inst: 'tenor', note: 'the horns and the synthesizer' },
    roles: [[['horns', 'chant'], 'Horns and chant'], [['synth', 'organ'], 'Organ and synthesizer'], [['bass'], 'Bass'], [['percussion'], 'Percussion choir']], ranges: [[48, 96], [36, 100], [24, 52], [35, 80]], look: { paper: '#0a0618', line: 'rgba(255,200,80,.14)', ink: '#ffe7a3', ink2: 'rgba(255,231,163,.55)', accent: '#ff7a00', inks: ['#ff7a00', '#ffd700', '#9d4edd', '#00f5d4', '#f15bb5'] },
    build(R, piece, k) {
      const key = r(R, [5, 0, 7]), sc = [0, 2, 3, 5, 7, 9, 10], f = W.field(key, sc, [0, 3, 7, 10]), lad = W.ladder(key, sc, key + 48, key + 79);
      const percChoir = (ev, L) => { for (let t = 0; t < L; t++) { if (t % 4 === 0) ev.push([t, 'perc', r(R, [62, 63, 64]), 1, 0.55, 'percussion']); if (R() < 0.3) ev.push([t, r(R, ['perc', 'hand']), r(R, [60, 61, 65, 67, 70, 71, 75]), 1, 0.4, 'percussion']); } for (let t = 0; t < L; t += 32) ev.push([t, 'gong', 52, 16, 0.4, 'percussion']); };
      const vamp = (ev, L) => { const riff = [[0, 0], [3, 7], [6, 10], [8, 12], [11, 7], [14, 3]]; for (let b = 0; b < L / 16; b++) riff.forEach(([s, x]) => ev.push([b * 16 + s, 'bass', fold(key + 36 + x, [28, 52]), 1.8, 0.65, 'bass'])); };
      const cluster = (ev, t, len) => { const b = 48 + Math.floor(R() * 12); for (let x = 0; x < 6 + Math.round(6 * k); x++) ev.push([t, R() < 0.5 ? 'organ' : 'piano', b + x + (R() < 0.3 ? 12 : 0), len, 0.4, 'organ']); };
      const sweep = (ev, L) => { for (let t = 0; t < L; t += r(R, [8, 12, 16])) ev.push([t, 'synth', 48 + Math.floor(R() * 40), r(R, [4, 6, 8]), 0.45, 'synth', 'gl' + r(R, ['+24', '-19', '+12:-12', '-24'])]); };
      const chant = (ev, L) => { const n = W.walk(R, W.ladder(key, sc, key + 55, key + 67), 6); for (let t = 0; t < L; t += 16) n.forEach((m, i) => i < 4 && ev.push([t + i * 2, 'choir', m, 2, 0.5, 'chant'])); };
      const blow = (ev, L, n) => { for (let j = 0; j < n; j++) { const who = ['ten', 'tpt', 'tbn', 'bari', 'fl'][j % 5]; let t = j * 2; while (t < L) { const m = 48 + Math.floor(R() * 40); ev.push([t, who, m, r(R, [1, 2, 3]), 0.5, 'horns', R() < 0.3 ? 'gl' + r(R, ['+3', '-5', '+7']) : undefined]); t += r(R, [1, 2, 3, 4]); } } };
      if (piece === 'cosmic') return { title: r(R, ['Space Probe', 'Cosmic Explorer', 'Atlantis', 'The Magic City']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: 92,
        secs: W.secs([['Synthesizer alone', 4, (ev, L) => { sweep(ev, L); ev.push([0, 'sbass', key + 24, L, 0.5, 'bass', 'gs-5']); }], ['Percussion choir', 8, (ev, L) => { percChoir(ev, L); sweep(ev, L); }], ['Clusters', 6, (ev, L) => { for (let t = 0; t < L; t += r(R, [6, 8, 12])) cluster(ev, t, r(R, [4, 8])); percChoir(ev, L); sweep(ev, L); blow(ev, L, Math.round(4 * k)); }]], 4, 4, f) };
      if (piece === 'swing') { const chs = rhythm(key).flat().slice(0, 16);
        return { title: r(R, ['Saturn', 'Velvet', 'Enlightenment', 'Space Is the Place']) + ' ' + r(R, ['Swing', 'Rhythm', '', '(new)']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 168,
          secs: [{ name: 'c', label: 'The chart (swing)', bars: 16, chords: per(chs, 4), events: (() => { const ev = []; play(ev, head(R, chs, 62, 82), 'tpt', 'horns'); play(ev, head(R, chs, 50, 70), 'ten', 'horns'); walk(ev, chs); comp(ev, chs, R); ride(ev, 16, R); return ev; })() },
            { name: 'd', label: 'Dissolving', bars: 8, chords: per(chs.slice(0, 8), 4), events: (() => { const ev = []; blow(ev, 128, 2 + Math.round(3 * k)); for (let t = 0; t < 128; t += 16) cluster(ev, t, 8); percChoir(ev, 128); return ev; })() },
            { name: 'o', label: 'Outer space', bars: 8, chords: per(chs.slice(0, 8), 4), events: (() => { const ev = []; sweep(ev, 128); blow(ev, 128, 5); percChoir(ev, 128); return ev; })() }] };
      }
      return { title: r(R, ['Space Is the Place', 'We Travel the Spaceways', 'Rocket Number Nine', 'Enlightenment']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: 120,
        secs: W.secs([['Percussion choir', 4, (ev, L) => percChoir(ev, L)], ['The vamp', 8, (ev, L) => { percChoir(ev, L); vamp(ev, L); for (let t = 0; t < L; t += 16) C.pcs(f).forEach(p => ev.push([t + 2, 'organ', fold(p + 60, [55, 76]), 3, 0.4, 'organ'])); }], ['The chant', 8, (ev, L) => { percChoir(ev, L); vamp(ev, L); chant(ev, L); }],
          ['Into space', 8, (ev, L) => { percChoir(ev, L); vamp(ev, L); chant(ev, L); sweep(ev, L); if (k > 0.3) blow(ev, L, Math.round(5 * k)); for (let t = 0; t < L; t += 16) if (R() < k) cluster(ev, t, 6); }]], 4, 4, f) };
    } });

  // ── Ornette Coleman ──
  W.def({ after: true, cls: 'OrnetteScore', name: 'algoornette', salt: 0x0c01, seed: 1959, idea: 'free jazz without a piano: a bluesy, angular head in unison, then solos that follow the melody\'s own logic instead of chord changes (harmolodics), bass and drums keeping time but free of a form; and a double quartet improvising at once, one in each ear.',
    describeAll: 'Free jazz pieces', pieces: { quartet: 'Quartet (head, free solos)', dirge: 'A slow cry over fast drums', double: 'Double quartet (left and right)' },
    knob: { key: 'free', label: 'Freedom', info: 'How far the solos leave the key of the head, and how loose the bass and drums get.', def: 60 },
    instruments: ['alto', 'trumpet', 'upright', 'kit', 'bassclar', 'harmon', 'kit2'], cast: { alto: ['alto'], tpt: ['trumpet'], bass: ['upright'], drums: ['kit'], alto2: ['bassclar'], tpt2: ['harmon'], drums2: ['kit2', 'kit'] },
    vol: { alto: 1.2, trumpet: 1, upright: 1, kit: 1.2, bassclar: 0.9, harmon: 1, kit2: 1 }, lead: { parts: ['head', 'alto'], inst: 'alto', note: 'the alto' },
    roles: [[['head', 'alto'], 'Alto sax'], [['trumpet'], 'Pocket trumpet'], [['second quartet'], 'Second quartet'], [['bass'], 'Bass'], [['drums'], 'Drums']], ranges: [[55, 92], [52, 86], [40, 86], [28, 56], [35, 54]], look: NIGHT,
    build(R, piece, k) {
      const key = r(R, [0, 5, 7]), sc = [0, 2, 3, 4, 7, 9, 10], f = W.field(key, sc, [0, 4, 7, 10]), lad = W.ladder(key, sc, 60, 84);
      const hd = W.walk(R, lad, 24, { steps: [1, -1, 2, -3, 4, -2, 1, 3] }), hdur = W.cells(R, 96, [2, 2, 4, 1, 1, 6, 3, 1]);
      const free = (ev, L, who, part, lo, hi, pan) => { let t = 0, m = (lo + hi) / 2 | 0, left = 5 + (R() * 9 | 0); while (t < L) { if (left-- <= 0) { t += r(R, [4, 6, 8, 12]); left = 5 + (R() * 9 | 0); if (t >= L) break; }   /* a phrase, then a breath */ const d = left === 0 ? r(R, [6, 8, 10]) : r(R, [1, 1, 2, 2, 3, 4, 6]); m = Math.max(lo, Math.min(hi, m + r(R, [1, -1, 2, -2, 3, -4, 5, 7, -7]))); const pc = ((m - key) % 12 + 12) % 12; if (!sc.includes(pc) && R() > k) m += 1; if (R() > 0.12) ev.push([sw(t), who, m, d * 0.9, 0.5 + 0.3 * R(), part, R() < 0.2 ? r(R, ['gl-1', 'gl+1', 'gl-2']) : undefined, pan]); t += d; } };
      const bass = (ev, L, who, pan) => { let m = 40; for (let t = 0; t < L; t += 4) { m = Math.max(31, Math.min(52, m + r(R, [1, 2, -1, -2, 5, -5, 7]))); ev.push([t, who || 'bass', m, 3.6, 0.65, 'bass', undefined, pan]); } };
      const drums = (ev, L, who, dens, pan) => { for (let t = 0; t < L; t += 2) { ev.push([sw(t), who || 'drums', 51, 1, 0.4, 'drums', undefined, pan]); if (R() < dens) ev.push([sw(t + r(R, [0, 1])), who || 'drums', r(R, [38, 36, 45, 48]), 1, 0.35 + 0.3 * R(), 'drums', undefined, pan]); } };
      const theHead = (ev, slow) => { let t = 0; hd.forEach((m, i) => { const d = hdur[i % hdur.length] * (slow ? 2 : 1); ev.push([t, 'alto', m, d, 0.65, 'head', slow && d >= 4 ? 'gl-1' : undefined]); ev.push([t, 'tpt', m, d, 0.5, 'trumpet']); t += d; }); return t; };
      if (piece === 'double') return { title: 'Free Jazz (a collective improvisation)', keyPc: key, minor: false, beats: 4, sub: 4, tempo: 176,
        secs: W.secs([['Fanfare (both quartets)', 2, (ev, L) => { for (let t = 0; t < L; t += 8) [0, 4, 7, 10].forEach((x, i) => ev.push([t, ['alto', 'tpt', 'alto2', 'tpt2'][i], key + 60 + x + (i > 1 ? -12 : 0), 6, 0.6, 'head'])); }], ['Collective improvisation', 16, (ev, L) => { free(ev, L, 'alto', 'alto', 60, 90, -0.8); free(ev, L, 'tpt', 'trumpet', 58, 84, -0.6); free(ev, L, 'alto2', 'second quartet', 45, 78, 0.8); free(ev, L, 'tpt2', 'second quartet', 58, 84, 0.6); bass(ev, L, 'bass', -0.5); bass(ev, L, 'bass', 0.5); drums(ev, L, 'drums', 0.3 + 0.3 * k, -0.7); drums(ev, L, 'drums2', 0.3 + 0.3 * k, 0.7); }]], 4, 4, f) };
      if (piece === 'dirge') return { title: r(R, ['Lonely', 'Sad', 'Peace', 'Beauty Is a Rare']) + ' ' + r(R, ['Woman', 'Cry', '', 'Thing']), keyPc: key, minor: true, beats: 4, sub: 4, tempo: 176,
        secs: W.secs([['Fast drums, slow bass', 4, (ev, L) => { drums(ev, L, 'drums', 0.3); for (let t = 0; t < L; t += 16) ev.push([t, 'bass', key + 28, 15, 0.6, 'bass']); }], ['The cry (head, half speed)', 12, (ev, L) => { theHead(ev, true); drums(ev, L, 'drums', 0.3); for (let t = 0; t < L; t += 16) ev.push([t, 'bass', key + 28 + r(R, [0, 7, 3]), 15, 0.6, 'bass']); }], ['Alto solo', 12, (ev, L) => { free(ev, L, 'alto', 'alto', 60, 90); drums(ev, L, 'drums', 0.4); bass(ev, L); }]], 4, 4, f) };
      return { title: r(R, ['Ramblin\'', 'Congeniality', 'Una Muy', 'Focus on', 'Blues Connotation', 'Peace']) + r(R, ['', '', ' Bonita', ' Sanity', '', ' Warrior']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 200,
        secs: W.secs([['Head in unison', 6, (ev, L) => { theHead(ev); drums(ev, L, 'drums', 0.2); bass(ev, L); }], ['Alto solo (harmolodic)', 16, (ev, L) => { free(ev, L, 'alto', 'alto', 58, 90); drums(ev, L, 'drums', 0.25 + 0.4 * k); bass(ev, L); }], ['Trumpet solo', 12, (ev, L) => { free(ev, L, 'tpt', 'trumpet', 56, 86); drums(ev, L, 'drums', 0.3 + 0.3 * k); bass(ev, L); }], ['Bass solo', 6, (ev, L) => { free(ev, L, 'bass', 'bass', 31, 60); drums(ev, L, 'drums', 0.1); }], ['Head', 6, (ev, L) => { theHead(ev); drums(ev, L, 'drums', 0.2); bass(ev, L); }]], 4, 4, f) };
    } });

  // ── Thelonious Monk ──
  W.def({ after: true, cls: 'MonkScore', name: 'algomonk', salt: 0x307c, seed: 1957, idea: 'angular, surprising melody and harmony: minor-second clusters, whole-tone runs, a phrase repeated but each time moved to a different beat (rhythmic displacement), silences in odd places, and a stride left hand from Harlem.',
    describeAll: 'Riff blues, ballads and stride', pieces: { riff: 'Riff blues (a phrase displaced)', ballad: 'Dark ballad', stride: 'Stride solo piano' },
    knob: { key: 'angle', label: 'Angularity', info: 'How many minor-second clusters, whole-tone runs and unexpected silences.', def: 60 },
    instruments: ['piano', 'tenor', 'upright', 'kit'], cast: { piano: ['piano'], ten: ['tenor'], bass: ['upright'], drums: ['kit'] }, vol: { piano: 1.1, tenor: 1, upright: 1, kit: 1.1 },
    lead: { parts: ['head', 'piano solo'], inst: 'piano', note: 'the piano' }, roles: [[['head', 'piano solo'], 'Piano (right hand)'], [['tenor'], 'Tenor sax'], [['left hand', 'bass'], 'Left hand and bass'], [['drums'], 'Drums']], ranges: [[55, 96], [44, 80], [28, 64], [35, 54]], look: { paper: '#f2f0eb', line: 'rgba(0,0,0,.12)', ink: '#111', ink2: 'rgba(17,17,17,.6)', accent: '#d62828', inks: ['#d62828', '#111111', '#003049', '#f77f00', '#6a994e'] },
    build(R, piece, k) {
      const key = r(R, [5, 10, 0, 3]);
      const clank = (ev, t, m) => { ev.push([t, 'piano', m, 1, 0.65, 'head']); if (R() < k) ev.push([t, 'piano', m - 1, 1, 0.55, 'head']); };          // the minor-second crush
      const whole = (ev, t, from, down) => { for (let q = 0; q < 6; q++) ev.push([t + q * 0.5, 'piano', from + (down ? -2 : 2) * q, 0.5, 0.5, 'piano solo']); };
      const stride = (ev, chs) => chs.forEach((c, i) => [0, 4, 8, 12].forEach(s => { if (s % 8 === 0) { ev.push([i * 16 + s, 'piano', fold(c.root, [33, 45]), 1.8, 0.55, 'left hand']); ev.push([i * 16 + s, 'piano', fold(c.root, [33, 45]) + 12, 1.8, 0.45, 'left hand']); } else pcs(c).forEach(p => ev.push([i * 16 + s, 'piano', fold(p, [52, 64]), 1.8, 0.4, 'left hand'])); }));
      const chs = piece === 'ballad' ? [min7(key + 9), dom(key + 2), min7(key + 7), dom(key), maj7(key + 5), dom(key + 10), min7(key + 9), dom(key + 4)] : blues(key);
      // the riff: one short phrase, placed one eighth later each time it comes round
      const riff = W.walk(R, W.ladder(key, [0, 3, 4, 7, 10], 62, 82), 5, { steps: [1, -1, 2, -2, 3] });
      const displaced = (ev, bars) => { let t = 0, shift = 0; while (t < bars * 16 - 8) { riff.forEach((m, i) => clank(ev, t + shift + i * 2, m)); t += 12; shift = (shift + 2) % 8; if (R() < k * 0.4) t += 4; } };
      const sec = (label, f, bars) => { const ev = []; f(ev); return { name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: bars || chs.length, chords: per(chs, 4).concat(bars ? per(chs, 4) : []).slice(0, (bars || chs.length) * 4), events: ev }; };
      if (piece === 'stride') return { title: r(R, ['Carolina', 'Just a', 'Functional', 'Monk\'s']) + ' ' + r(R, ['Moon (solo)', 'Gigolo', '', 'Point']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: 132,
        secs: [sec('Stride', ev => { stride(ev, chs); displaced(ev, chs.length); }), sec('Whole-tone runs', ev => { stride(ev, chs); for (let b = 0; b < chs.length; b += 2) whole(ev, b * 16 + r(R, [4, 6, 10]), 72 + Math.floor(R() * 12), R() < 0.5); }), sec('Stride again', ev => { stride(ev, chs); displaced(ev, chs.length); })] };
      const rhy = ev => { walk(ev, chs); ride(ev, chs.length, R, piece === 'ballad' ? { brush: true, bomb: 0 } : {}); };
      const solo = ev => { let t = 0; while (t < chs.length * 16) { const kind = r(R, ['line', 'clank', 'whole', 'space']); if (kind === 'line') { play(ev, bop(R, chs.slice(Math.floor(t / 16), Math.floor(t / 16) + 1), 60, 88).map(([tt, m, l, v]) => [tt + Math.floor(t / 16) * 16, m, l, v]), 'piano', 'piano solo'); t += 16; } else if (kind === 'clank') { clank(ev, t, 70 + Math.floor(R() * 14)); t += r(R, [3, 5, 6]); } else if (kind === 'whole') { whole(ev, t, 76, R() < 0.5); t += 6; } else t += r(R, [2, 4, 6]) * (0.5 + k); } };
      return { title: piece === 'ballad' ? r(R, ['Ruby,', 'Crepuscule', 'Pannonica', 'Ask Me']) + ' ' + r(R, ['My Dear', 'with Nellie', '', 'Now']) : r(R, ['Straight', 'Blue', 'Misterioso', 'Rhythm-a-', 'Bemsha']) + ' ' + r(R, ['No Chaser', 'Monk', '', 'ning', 'Swing']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: piece === 'ballad' ? 60 : 152,
        secs: [sec('Head (the riff displaced)', ev => { displaced(ev, chs.length); rhy(ev); riff.forEach(() => 0); }), sec('Tenor solo', ev => { play(ev, bop(R, chs, 50, 80), 'ten', 'tenor'); comp(ev, chs, R, 'piano', { pats: [[0], [10], [], [6]], vel: 0.45 }); rhy(ev); }),
          sec('Piano solo', ev => { solo(ev); rhy(ev); }), sec('Head', ev => { displaced(ev, chs.length); play(ev, riff.map((m, i) => [i * 2, m - 12, 2, 0.5]), 'ten', 'tenor'); rhy(ev); })] };
    } });

  // ── Dizzy Gillespie & Chano Pozo ──
  W.def({ after: true, cls: 'GillespiePozoScore', name: 'algogillespie', salt: 0xd1d1, seed: 1947, idea: 'Afro-Cuban jazz: the clave and the conga\'s tumbao under a big band, a bass ostinato that locks with the drums, then a bebop bridge that swings, and a trumpet soaring to the top of its range.',
    describeAll: 'Afro-Cuban big band pieces', pieces: { manteca: 'Riff and clave (fast)', deo: 'Slow and mysterious (minor)' },
    knob: { key: 'clave', label: 'Clave', info: 'How much of the percussion locks to the clave (rather than playing freely around it).', def: 70 },
    instruments: ['trumpet', 'trombone', 'tenor', 'alto', 'piano', 'upright', 'afro', 'kit', 'harmon'], cast: { tpt: ['trumpet'], tbn: ['trombone'], ten: ['tenor'], alto: ['alto'], piano: ['piano'], bass: ['upright'], perc: ['afro'], drums: ['kit'], chant: ['harmon'] },
    vol: { trumpet: 1.1, trombone: 0.9, tenor: 1, alto: 0.9, piano: 0.8, upright: 1, afro: 1.4, kit: 1, harmon: 0.9 }, lead: { parts: ['trumpet'], inst: 'trumpet', note: 'the trumpet' },
    roles: [[['trumpet'], 'Trumpet'], [['riff', 'saxes'], 'Riffs and saxes'], [['montuno'], 'Piano'], [['bass'], 'Bass'], [['congas', 'drums'], 'Congas and drums']], ranges: [[55, 96], [40, 84], [48, 80], [28, 52], [35, 77]], look: { paper: '#1b0f0a', line: 'rgba(255,200,150,.12)', ink: '#ffeedd', ink2: 'rgba(255,238,221,.55)', accent: '#ff4d00', inks: ['#ff4d00', '#ffd23f', '#3bceac', '#ee4266', '#f2e8cf'] },
    build(R, piece, k) {
      const key = r(R, [10, 3, 5]), minor = piece === 'deo', i = minor ? min7(key) : dom(key), iv = minor ? min7(key + 5) : dom(key + 5);
      const clave = [0, 6, 12, 20, 24];   // 3-2 son clave over two bars of sixteenths
      const congas = (ev, bars) => { for (let b = 0; b < bars; b += 2) { clave.forEach(s => ev.push([b * 16 + s, 'perc', 75, 1, 0.55, 'congas'])); [[6, 62], [7, 62], [14, 63], [15, 63], [22, 62], [23, 62], [30, 64], [31, 64], [4, 61], [12, 61], [20, 61], [28, 61]].forEach(([s, m]) => { if (R() < 0.5 + 0.5 * k) ev.push([b * 16 + s, 'perc', m, 1, 0.55 + 0.1 * (s % 8 === 6), 'congas']); }); for (let s = 0; s < 32; s += 2) if (R() < 1 - k) ev.push([b * 16 + s, 'perc', r(R, [60, 61, 69]), 1, 0.35, 'congas']); } };
      const ost = [[0, 0], [3, 0], [6, 3], [8, 5], [10, 7], [14, 5]].map(([s, x]) => [s, x + (minor ? 0 : 1) * 0]);
      const bass = (ev, bars) => { for (let b = 0; b < bars; b++) ost.forEach(([s, x]) => ev.push([b * 16 + s, 'bass', fold(key + 36 + x, [28, 52]), 1.8, 0.7, 'bass'])); };
      const montuno = (ev, bars) => { for (let b = 0; b < bars; b++) { const c = b % 2 ? iv : i; [0, 3, 6, 8, 11, 14].forEach(s => pcs(c).slice(0, 3).forEach(p => ev.push([b * 16 + s, 'piano', fold(p + 60, [55, 76]), 1, 0.4, 'montuno']))); } };
      const riff = (ev, bars) => { const rf = K.riff(R, { scale: minor ? [0, 3, 5, 7, 10] : [0, 4, 7, 10], durs: [1, 1, 2, 2], rest: 0.2 }); K.playRiff(ev, 0, bars, rf, key + 48, 'tbn', 'riff', 0.7); K.playRiff(ev, 0, bars, rf, key + 60, 'ten', 'saxes', 0.6); };
      const high = (ev, bars) => play(ev, bop(R, K.times([i, iv], bars / 2), 64, 94, { chrom: 0.35 }), 'tpt', 'trumpet', { straight: true });
      const sw8 = K.times([dom(key + 7), dom(key)], 4).concat(K.times([min7(key + 2), dom(key + 7)], 4));
      return { title: minor ? r(R, ['Tin Tin', 'Cubana', 'Guarachi']) + ' ' + r(R, ['Deo', 'Bop', 'Guaro']) : r(R, ['Manteca', 'Cubana Be', 'Algo', 'Con Alma']) + r(R, ['', ' Cubana Bop', ' Bueno', '']), keyPc: key, minor, beats: 4, sub: 4, tempo: minor ? 104 : 184,
        secs: W.secs([['Congas and chant', 4, (ev, L) => { congas(ev, 4); for (let t = 0; t < L; t += 16) ev.push([t, 'chant', key + 60, 4, 0.5, 'riff']); }], ['Bass ostinato', 4, (ev, L) => { congas(ev, 4); bass(ev, 4); }], ['Riffs pile up', 8, (ev, L) => { congas(ev, 8); bass(ev, 8); riff(ev, 8); montuno(ev, 8); }],
          ['Swinging bridge', 8, (ev, L) => { walk(ev, sw8); ride(ev, 8, R); play(ev, head(R, sw8, 60, 84), 'alto', 'saxes'); }, { field: dom(key + 7) }],
          ['Trumpet up high', 8, (ev, L) => { congas(ev, 8); bass(ev, 8); montuno(ev, 8); high(ev, 8); }], ['Riffs and out', 8, (ev, L) => { congas(ev, 8); bass(ev, 8); riff(ev, 8); ev.push([L - 8, 'tpt', key + 82, 8, 0.9, 'trumpet', 'gl-2']); }]], 4, 4, i) };
    } });

  // ── Mulatu Astatke ──
  W.def({ after: true, cls: 'MulatuScore', name: 'algomulatu', salt: 0x3a1a, seed: 1972, idea: 'Ethio-jazz: the Ethiopian modes (tizita, bati, ambassel, anchihoye) as the melody\'s scale, played by vibraphone, organ and horns over a heavy, rolling groove in six with congas and a deep bass.',
    describeAll: 'Ethio-jazz grooves', pieces: { tizita: 'In tizita (minor)', ambassel: 'In ambassel', anchihoye: 'In anchihoye' },
    knob: { key: 'groove', label: 'Groove', info: 'How heavy and busy the rhythm section is.', def: 60 },
    instruments: ['vibes', 'organ', 'trumpet', 'tenor', 'ebass', 'kit', 'afro', 'piano', 'guitar'], cast: { vib: ['vibes'], organ: ['organ'], tpt: ['trumpet'], sax: ['tenor'], bass: ['ebass'], drums: ['kit'], perc: ['afro'], piano: ['piano'], gtr: ['guitar'] },
    vol: { vibes: 1, organ: 0.6, trumpet: 0.9, tenor: 1, ebass: 0.3, kit: 1.3, afro: 1.2, piano: 0.8, guitar: 0.6 }, lead: { parts: ['melody'], inst: 'vibes', note: 'the vibraphone and horns' },
    roles: [[['melody', 'horns'], 'Vibraphone and horns'], [['organ'], 'Organ'], [['bass'], 'Bass'], [['drums', 'congas'], 'Drums and congas']], ranges: [[55, 92], [48, 80], [28, 52], [35, 77]], look: { paper: '#120d07', line: 'rgba(255,215,140,.12)', ink: '#fdf0d5', ink2: 'rgba(253,240,213,.55)', accent: '#f4a261', inks: ['#f4a261', '#2a9d8f', '#e9c46a', '#e76f51', '#a8dadc'] },
    build(R, piece, k) {
      const key = r(R, [0, 2, 7, 9]), SC = { tizita: [0, 2, 3, 7, 8], ambassel: [0, 1, 5, 7, 8], anchihoye: [0, 1, 5, 6, 9] }, sc = SC[piece], f = W.field(key, sc, [0, 7]), lad = W.ladder(key, sc, key + 55, key + 84);
      const groove = (ev, bars) => { for (let b = 0; b < bars; b++) { const t0 = b * 12; [[0, 36], [6, 38], [9, 36], [3, 42], [9, 42], [0, 42], [6, 42]].forEach(([s, m]) => ev.push([t0 + s, 'drums', m, 1, m === 42 ? 0.35 : 0.7, 'drums'])); for (let s = 0; s < 12; s += 2) if (R() < 0.3 + 0.5 * k) ev.push([t0 + s + 1, 'perc', r(R, [62, 63, 64]), 1, 0.45, 'congas']); ev.push([t0, 'perc', 62, 1, 0.6, 'congas']); } };
      const bass = (ev, bars) => { const rf = [[0, 0], [3, 12], [5, 7], [6, 0], [9, 3], [11, 7]]; for (let b = 0; b < bars; b++) rf.forEach(([s, x]) => ev.push([b * 12 + s, 'bass', fold(key + 36 + sc[sc.indexOf(x) >= 0 ? sc.indexOf(x) : 0] + (x >= 12 ? 12 : 0), [28, 52]), 1.8, 0.7, 'bass'])); };
      const tune = W.walk(R, lad, 12, { home: [key + 60, key + 72] }), tdur = W.cells(R, 48, [3, 3, 6, 2, 1, 3]);
      const play2 = (ev, who, part, tr, t0) => { let t = t0 || 0; tune.forEach((m, i) => { ev.push([t, who, m + (tr || 0), tdur[i % tdur.length], 0.6, part]); t += tdur[i % tdur.length]; }); };
      const organ = (ev, bars) => { for (let b = 0; b < bars; b++) [0, 6].forEach(s => [0, 7, sc[2]].forEach(x => ev.push([b * 12 + s, 'organ', fold(key + 60 + x, [55, 76]), 5, 0.35, 'organ']))); };
      return { title: r(R, ['Yègellè', 'Tezeta', 'Yekatit', 'Gubèlyè', 'Netsanet', 'Mulatu', 'Kasalèfkut']) + ' ' + r(R, ['', 'Hulu', 'Bèzèmèdè', 'Tèyitu']), keyPc: key, minor: true, beats: 6, sub: 2, tempo: 92,
        secs: W.secs([['Groove', 4, (ev, L) => { groove(ev, 4); bass(ev, 4); }], ['Vibraphone tune', 8, (ev, L) => { groove(ev, 8); bass(ev, 8); play2(ev, 'vib', 'melody'); play2(ev, 'vib', 'melody', 0, 48); organ(ev, 8); }],
          ['Horns take the tune', 8, (ev, L) => { groove(ev, 8); bass(ev, 8); play2(ev, 'tpt', 'horns'); play2(ev, 'sax', 'horns', -12); play2(ev, 'tpt', 'horns', 0, 48); play2(ev, 'sax', 'horns', -12, 48); organ(ev, 8); }],
          ['Vibraphone solo', 8, (ev, L) => { groove(ev, 8); bass(ev, 8); const n = W.walk(R, lad, 48); W.phrase(ev, 0, n, [2], 'vib', 'melody', { vel: 0.55, accent: 3 }); organ(ev, 8); }], ['All together', 8, (ev, L) => { groove(ev, 8); bass(ev, 8); play2(ev, 'vib', 'melody'); play2(ev, 'tpt', 'horns'); play2(ev, 'sax', 'horns', -12); play2(ev, 'vib', 'melody', 0, 48); }]], 6, 2, f) };
    } });

  // ── Antônio Carlos Jobim ──
  W.def({ after: true, cls: 'JobimScore', name: 'algojobim', salt: 0x10b1, seed: 1959, idea: 'bossa nova: rich, extended chords (ninths, elevenths, thirteenths) with inner voices sliding by step, the guitar\'s syncopated batida against a bass on one and three, and a soft, long-lined melody that often rests on one note while the harmony moves under it.',
    describeAll: 'Bossas and sambas-canção', pieces: { bossa: 'Bossa nova', cancao: 'Samba-canção (slow)' },
    knob: { key: 'harmony', label: 'Harmony', info: 'How rich the chords are: added sixths and ninths, or elevenths, thirteenths and altered notes.', def: 70 },
    instruments: ['acgtr', 'flute', 'piano', 'upright', 'kit', 'harmon', 'vlns'], cast: { gtr: ['acgtr'], fl: ['flute'], piano: ['piano'], bass: ['upright'], drums: ['kit'], voice: ['harmon'], str: ['vlns'] },
    vol: { acgtr: 1, flute: 1.1, piano: 0.8, upright: 0.9, kit: 0.9, harmon: 1, vlns: 0.4 }, lead: { parts: ['melody'], inst: 'flute', note: 'the melody (flute, or a muted trumpet for the voice)' },
    roles: [[['melody'], 'Melody'], [['batida', 'piano'], 'Guitar and piano'], [['strings'], 'Strings'], [['bass'], 'Bass'], [['drums'], 'Brushes and rim']], ranges: [[55, 90], [40, 80], [55, 84], [28, 52], [35, 54]], look: { paper: '#eef4ee', line: 'rgba(20,60,40,.14)', ink: '#123524', ink2: 'rgba(18,53,36,.6)', accent: '#e07a5f', inks: ['#e07a5f', '#3d405b', '#81b29a', '#f2cc8f', '#123524'] },
    build(R, piece, k) {
      const key = r(R, [0, 2, 5, 7]);
      const ext = (c, extra) => Object.assign({}, c, { tones: c.tones.concat(extra.filter(x => R() < k)) });
      const prog = [ext(maj7(key), [14, 21]), ext(dom(key + 2), [14, 18]), ext(min7(key + 2), [14, 17]), ext(dom(key + 1), [14, 18]), ext(maj7(key), [14, 21]), ext(dom(key + 4), [13, 20]), ext(min7(key + 9), [14]), ext(dom(key + 2), [14, 21])];
      const batida = (ev, chs) => chs.forEach((c, i) => { const v = pcs(c).slice(1).map(p => fold(p + 60, [52, 72])).slice(0, 4); [[0, 1], [3, 1], [6, 1], [10, 1], [12, 1]].forEach(([s]) => v.forEach((m, j) => ev.push([i * 16 + s + j * 0.03, 'gtr', m, 1.6, 0.38, 'batida']))); [0, 8].forEach(s => ev.push([i * 16 + s, 'bass', fold(s ? c.root + 7 : c.root, [33, 48]), 6, 0.55, 'bass'])); });
      const drums = (ev, n) => { for (let b = 0; b < n; b++) { for (let s = 0; s < 16; s += 2) ev.push([b * 16 + s, 'drums', 38, 1, 0.18 + 0.05 * (s % 4 === 0), 'drums']); [3, 6, 10, 12].forEach(s => ev.push([b * 16 + s, 'drums', 37, 1, 0.35, 'drums'])); } };
      // the melody: long notes, often one pitch held or repeated as the chords move under it
      const mel = (ev, chs, who) => { let t = 0; let m = fold(key + 64 + (R() < 0.5 ? 7 : 4), [62, 79]); chs.forEach((c, i) => { const hold = R() < 0.5; const rh = hold ? [6, 2, 8] : r(R, [[4, 2, 2, 8], [2, 2, 4, 8], [8, 8]]); let s = 0; rh.forEach(d => { if (!hold || R() < 0.3) { const cand = c.scale.map(x => near((c.root + x) % 12, m)).filter(x => Math.abs(x - m) <= 4); m = fold(r(R, cand.length ? cand : [m]), [60, 82]); } ev.push([i * 16 + s, who, m, d * 0.95, 0.55, 'melody']); s += d; }); }); };
      const strings = (ev, chs) => chs.forEach((c, i) => pcs(c).slice(1, 4).forEach(p => ev.push([i * 16, 'str', fold(p + 72, [64, 84]), 16, 0.25, 'strings', 'swell'])));
      const A = prog, B = prog.map((c, i) => i % 2 ? c : ext(min7(c.root + 5), [14]));
      return { title: r(R, ['Corcovado', 'Insensatez', 'Wave', 'Chega de Saudade', 'Água de Beber', 'Dindi', 'Luiza']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: piece === 'cancao' ? 68 : 128,
        secs: [A, B, A, A].map((chs, j) => { const ev = []; batida(ev, chs); drums(ev, chs.length); mel(ev, chs, j === 2 ? 'voice' : 'fl'); if (j === 1 || j === 3) strings(ev, chs); if (j === 2) chs.forEach((c, i) => [6, 14].forEach(s => pcs(c).slice(1).forEach(p => ev.push([i * 16 + s, 'piano', fold(p + 72, [60, 84]), 1, 0.3, 'piano'])))); return { name: 'p' + j, label: ['A', 'B (the turn)', 'A (the voice)', 'A and coda'][j], bars: chs.length, chords: per(chs, 4), events: ev }; }) };
    } });

  // ── Astor Piazzolla ──
  W.def({ after: true, cls: 'PiazzollaScore', name: 'algopiazzolla', salt: 0x9a22, seed: 1974, idea: 'nuevo tango: the tango\'s 3-3-2 accents driven hard, a bandoneon\'s melody over a pounding ostinato, a fugue in the middle, the violin\'s scratchy chicharra and percussive effects, then a slow, lyrical milonga.',
    describeAll: 'Tangos, fugues and milongas', pieces: { tango: 'Driving tango (3-3-2)', fugue: 'Tango fugue', milonga: 'Milonga (slow, lyrical)' },
    knob: { key: 'drive', label: 'Drive', info: 'How hard the 3-3-2 accents hit and how many percussive effects (chicharra, slaps, glissandi).', def: 60 },
    instruments: ['accordion', 'violin', 'piano', 'acgtr', 'upright', 'cello', 'hand'], cast: { band: ['accordion'], vn: ['violin'], piano: ['piano'], gtr: ['acgtr'], bass: ['upright'], vc: ['cello'], fx: ['hand'] },
    vol: { accordion: 1, violin: 1.2, piano: 1, acgtr: 0.6, upright: 1, cello: 1, hand: 0.8 }, lead: { parts: ['bandoneon', 'violin'], inst: 'accordion', note: 'the bandoneon (an accordion stands in)' },
    roles: [[['bandoneon'], 'Bandoneon (accordion)'], [['violin', 'effects'], 'Violin'], [['piano', 'guitar'], 'Piano and guitar'], [['bass'], 'Bass']], ranges: [[48, 88], [55, 96], [36, 84], [28, 52]], look: { paper: '#160b0b', line: 'rgba(255,180,180,.12)', ink: '#fbe9e7', ink2: 'rgba(251,233,231,.55)', accent: '#d90429', inks: ['#d90429', '#edf2f4', '#ffb703', '#8d99ae', '#fb8500'] },
    build(R, piece, k) {
      const key = r(R, [9, 2, 4, 7]), prog = [chord(key, true, 'i'), chord(key, true, 'iv'), chord(key, true, 'V7'), chord(key, true, 'i'), chord(key, true, 'VI'), chord(key, true, 'iio'), chord(key, true, 'V7'), chord(key, true, 'i')];
      const tresTres = (ev, chs) => chs.forEach((c, i) => [0, 3, 6].forEach((s, j) => { const acc = j === 0 ? 0.85 : 0.6 + 0.25 * k; pcs(c).forEach(p => ev.push([i * 8 + s, 'piano', fold(p, [48, 67]), 1.5, acc * 0.6, 'piano'])); ev.push([i * 8 + s, 'bass', fold(c.root, [28, 45]), 1.5, acc, 'bass']); ev.push([i * 8 + s, 'piano', fold(c.root, [28, 40]), 1.5, acc * 0.7, 'piano']); }));
      const chicharra = (ev, L) => { for (let t = 0; t < L; t += 8) if (R() < k) { ev.push([t + 6, 'fx', 64, 1, 0.5, 'effects']); ev.push([t + 4, 'vn', 40 + 55, 1, 0.35, 'effects', 'gl-12']); } };
      const mel = (ev, chs, who, part, lo, hi) => C.melody(R, per(chs, 2), { range: [lo, hi], rhythms: [[1, 1, 2], [2, 2], [3, 1], [1, 1, 1, 1], [4]] }).forEach(([t, m, l, v]) => ev.push([t, who, m, l * 0.9, v, part, l >= 3 && R() < 0.3 ? 'gl-1' : undefined]));
      const B = (label, f, chs) => { const ev = []; f(ev, chs); return { name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: chs.length, chords: per(chs, 2), events: ev }; };
      const P = K.times(prog, 2);
      if (piece === 'milonga') return { title: r(R, ['Oblivion', 'Milonga del Ángel', 'Ave María (tango)', 'Milonga sin palabras']), keyPc: key, minor: true, beats: 2, sub: 4, tempo: 60,
        secs: [B('Bandoneon alone', (ev, chs) => { mel(ev, chs, 'band', 'bandoneon', 55, 79); chs.forEach((c, i) => ev.push([i * 8, 'bass', fold(c.root, [33, 45]), 7, 0.45, 'bass'])); }, prog), B('Violin sings', (ev, chs) => { mel(ev, chs, 'vn', 'violin', 64, 88); chs.forEach((c, i) => [0, 3, 6].forEach(s => K.gvoice(c, 45).slice(1, 4).forEach(m => ev.push([i * 8 + s, 'gtr', m, 2, 0.3, 'guitar'])))); }, P), B('Together', (ev, chs) => { mel(ev, chs, 'band', 'bandoneon', 55, 79); mel(ev, chs, 'vc', 'violin', 43, 62); }, prog)] };
      if (piece === 'fugue') { const subj = C.melody(R, per(prog.slice(0, 4), 2), { range: [60, 74], rhythms: [[1, 1, 2], [2, 1, 1], [1, 1, 1, 1]] });
        const enter = (ev, who, part, tr, t0) => subj.forEach(([t, m, l, v]) => ev.push([t0 + t, who, m + tr, l * 0.9, v, part]));
        return { title: r(R, ['Fuga y misterio', 'Fuga 9', 'Tango fuga']), keyPc: key, minor: true, beats: 2, sub: 4, tempo: 120,
          secs: [B('Fugue: four entries', (ev, chs) => { enter(ev, 'band', 'bandoneon', 0, 0); enter(ev, 'vn', 'violin', 7, 32); enter(ev, 'piano', 'piano', -12, 64); enter(ev, 'bass', 'bass', -24, 96); mel(ev, chs.slice(4), 'band', 'bandoneon', 55, 76); }, K.times(prog, 2)), B('Tango breaks in', (ev, chs) => { tresTres(ev, chs); mel(ev, chs, 'band', 'bandoneon', 55, 84); chicharra(ev, chs.length * 8); }, P)] };
      }
      return { title: r(R, ['Libertango', 'Adiós Nonino', 'Verano Porteño', 'Otoño Porteño', 'Michelangelo 70', 'Escualo']), keyPc: key, minor: true, beats: 2, sub: 4, tempo: 132,
        secs: [B('Ostinato (3-3-2)', (ev, chs) => tresTres(ev, chs), prog), B('Bandoneon over the ostinato', (ev, chs) => { tresTres(ev, chs); mel(ev, chs, 'band', 'bandoneon', 55, 84); chicharra(ev, chs.length * 8); }, P),
          B('Violin takes it', (ev, chs) => { tresTres(ev, chs); mel(ev, chs, 'vn', 'violin', 64, 92); chicharra(ev, chs.length * 8); }, P), B('Slow middle', (ev, chs) => { mel(ev, chs, 'band', 'bandoneon', 55, 79); chs.forEach((c, i) => ev.push([i * 8, 'bass', fold(c.root, [33, 45]), 7, 0.45, 'bass'])); }, prog), B('Ostinato returns, everyone', (ev, chs) => { tresTres(ev, chs); mel(ev, chs, 'band', 'bandoneon', 55, 84); mel(ev, chs, 'vn', 'violin', 67, 92); chicharra(ev, chs.length * 8); }, P)] };
    } });

  // ── Les Paul ──
  W.def({ after: true, cls: 'LesPaulScore', name: 'algolespaul', salt: 0x1e5a, seed: 1951, idea: 'multitrack recording: one guitarist overdubbed again and again into a guitar orchestra in close harmony, licks recorded at half speed and played back twice as fast (an octave up, impossibly quick), and tape echo on everything.',
    describeAll: 'Overdubbed guitar pieces', pieces: { fast: 'Sped-up (fast licks, echo)', lover: 'A guitar orchestra (many overdubs)', ballad: 'With a vocal line' },
    knob: { key: 'overdub', label: 'Overdubs', info: 'How many guitar parts are stacked, and how much tape echo repeats each note.', def: 60 },
    instruments: ['guitar', 'upright', 'kit', 'harmon', 'piano'], cast: { g1: ['guitar'], g2: ['guitar'], g3: ['guitar'], bass: ['upright'], drums: ['kit'], voice: ['harmon'], piano: ['piano'] },
    vol: { guitar: 1, upright: 0.9, kit: 0.9, harmon: 1, piano: 0.7 }, lead: { parts: ['lead guitar', 'voice'], inst: 'guitar', note: 'the guitars' },
    roles: [[['lead guitar'], 'Lead guitar'], [['harmony guitars', 'echo'], 'Overdubs and echo'], [['voice'], 'Voice (muted trumpet)'], [['bass', 'drums'], 'Bass and drums']], ranges: [[52, 96], [45, 90], [55, 84], [28, 54]], look: { paper: '#f7f1e3', line: 'rgba(60,40,0,.14)', ink: '#2d2a26', ink2: 'rgba(45,42,38,.6)', accent: '#c44536', inks: ['#c44536', '#197278', '#edddd4', '#283d3b', '#772e25'] },
    build(R, piece, k) {
      const key = r(R, [7, 0, 5, 10]), prog = [maj7(key), dom(key + 9), min7(key + 2), dom(key + 7), maj7(key), dom(key), maj7(key + 5), dom(key + 7)];
      const echo = (ev, e) => { const n = Math.round(1 + 3 * k); for (let i = 1; i <= n; i++) ev.push([e[0] + i * 1.5, e[1], e[2], e[3], e[4] * Math.pow(0.5, i), 'echo']); };
      const lead = (ev, chs, fast) => { const ln = fast ? bop(R, chs, 62, 86, { rest: 0.05 }).flatMap(([t, m, l, v]) => [[t, m + 12, 1, v], [t + 1, m + 12 + r(R, [-1, 1, -2, 2]), 1, v * 0.9]]) : head(R, chs, 62, 84);
        ln.forEach(([t, m, l, v]) => { const e = [sw(t, fast ? 0 : 0.5), 'g1', Math.min(96, m), l * 0.9, v, 'lead guitar']; ev.push(e); if (R() < 0.5) echo(ev, e); }); return ln; };
      const harmony = (ev, ln, chs) => { const nh = 1 + Math.round(3 * k); ln.forEach(([t, m, l, v]) => { const c = chs[Math.min(chs.length - 1, Math.floor(t / 16))]; const below = pcs(c).map(p => near(p, m - 3)).filter(x => x < m).sort((a, b) => b - a); for (let j = 0; j < Math.min(nh, below.length); j++) ev.push([sw(t, 0.5), j % 2 ? 'g3' : 'g2', below[j] - 12 * (j > 1), l * 0.9, v * 0.6, 'harmony guitars']); }); };
      const rhy = (ev, chs) => { walk(ev, chs); ride(ev, chs.length, R, { brush: true, bomb: 0 }); };
      const sec = (label, f) => { const ev = []; f(ev); return { name: label.toLowerCase().replace(/\W+/g, '-'), label, bars: prog.length, chords: per(prog, 4), events: ev }; };
      return { title: r(R, ['How High the Moon', 'Lover', 'Nola', 'Vaya con Dios', 'The World Is Waiting for the Sunrise', 'Brazil']), keyPc: key, minor: false, beats: 4, sub: 4, tempo: piece === 'fast' ? 208 : piece === 'ballad' ? 84 : 160,
        secs: [sec('Theme (one guitar, with echo)', ev => { lead(ev, prog, false); rhy(ev, prog); }), sec(piece === 'ballad' ? 'The voice, guitars answering' : 'Overdubs: the guitar orchestra', ev => { if (piece === 'ballad') { play(ev, head(R, prog, 60, 77), 'voice', 'voice'); harmony(ev, head(R, prog, 64, 80), prog); } else { const ln = lead(ev, prog, false); harmony(ev, ln, prog); } rhy(ev, prog); }),
          sec('Sped-up tape (licks an octave up, twice as fast)', ev => { const ln = lead(ev, prog, true); if (k > 0.5) harmony(ev, ln.filter((_, i) => i % 2 === 0), prog); rhy(ev, prog); }), sec('Theme, everyone', ev => { const ln = lead(ev, prog, false); harmony(ev, ln, prog); rhy(ev, prog); })] };
    } });
})();
