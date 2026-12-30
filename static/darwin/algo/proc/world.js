/* The toolkit for the global innovators' tabs, on top of classic.js and rock.js.
   · Scales by name: ragas (Hindustani thaats and Carnatic melakartas, and the few-note ragas M. Balamuralikrishna made),
     maqamat with their quarter tones, slendro and pelog (gamelan tunings, approximated in cents), the modes of limited
     transposition, tone rows.
   · Melodic walkers that move by scale degree (so quarter tones and gamelan steps work), with ornaments: meend (glide),
     gamaka (oscillation), andolan (slow sway).
   · Talas: cycles of bols for the drums (recorded tabla strokes, Sonic Pi CC0, on keys 60-65; the tabla also stands in for the
     mridangam, and a frame drum for the pakhawaj; their pages say so),
     the tihai (a phrase played three times to land on sam, the first beat), the tanpura's pattern.
   · def(): an artist as data: pieces, one signature control, instruments, cast, look; build() writes the piece. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { fold, near, mk } = C, r = K.r;
  const RAGA = {
    yaman: [0, 2, 4, 6, 7, 9, 11], bhairav: [0, 1, 4, 5, 7, 8, 11], kafi: [0, 2, 3, 5, 7, 9, 10], bhairavi: [0, 1, 3, 5, 7, 8, 10],
    todi: [0, 1, 3, 6, 7, 8, 11], marwa: [0, 1, 4, 6, 7, 9, 11], malkauns: [0, 3, 5, 8, 10], darbari: [0, 2, 3, 5, 7, 8, 10], desh: [0, 2, 4, 5, 7, 9, 10],
    bhupali: [0, 2, 4, 7, 9], khamaj: [0, 2, 4, 5, 7, 9, 10], puriya: [0, 1, 4, 6, 7, 9, 11], kirwani: [0, 2, 3, 5, 7, 8, 11], jog: [0, 3, 4, 5, 7, 10],
    // Carnatic
    shankarabharanam: [0, 2, 4, 5, 7, 9, 11], kalyani: [0, 2, 4, 6, 7, 9, 11], kharaharapriya: [0, 2, 3, 5, 7, 9, 10], mayamalavagowla: [0, 1, 4, 5, 7, 8, 11],
    hanumatodi: [0, 1, 3, 5, 7, 8, 10], mohanam: [0, 2, 4, 7, 9], hamsadhwani: [0, 2, 4, 7, 11], shanmukhapriya: [0, 2, 3, 6, 7, 8, 10], charukesi: [0, 2, 4, 5, 7, 8, 10],
    // Balamuralikrishna's ragas of three and four notes
    lavangi: [0, 1, 5, 8], mahati: [0, 4, 7, 10], sarvashri: [0, 5, 7], omkari: [0, 2, 5, 7], ganapati: [0, 4, 7],
  };
  const MAQAM = { rast: [0, 2, 3.5, 5, 7, 9, 10.5], bayati: [0, 1.5, 3, 5, 7, 8, 10], hijaz: [0, 1, 4, 5, 7, 8, 10], saba: [0, 1.5, 3, 4, 7, 8, 10], nahawand: [0, 2, 3, 5, 7, 8, 11], sikah: [0, 1.5, 3.5, 5.5, 7, 8.5, 10.5], kurd: [0, 1, 3, 5, 7, 8, 10] };
  const GAMELAN = { slendro: [0, 2.4, 4.8, 7.2, 9.6], pelog: [0, 1.2, 2.7, 5.4, 6.8, 7.9, 10.4] };
  // a real gamelan's tuning: the saron barung of Casa da Musica's Javanese gamelan, each blade's measured pitch (MIDI)
  const GAMELAN_CDM = { pelog: [73.52, 74.95, 76.47, 79.19, 80.29, 81.49, 82.98], slendro: [71.97, 74.47, 76.7, 79.27, 81.49] };
  const MESSIAEN = { m2: [0, 1, 3, 4, 6, 7, 9, 10], m3: [0, 2, 3, 4, 6, 7, 8, 10, 11], m4: [0, 1, 2, 5, 6, 7, 8, 11], m6: [0, 2, 4, 5, 6, 8, 10, 11], m7: [0, 1, 2, 3, 5, 6, 7, 8, 9, 11] };
  // a chord-object that carries only a scale (for engines without functional harmony)
  const field = (key, scale, tones) => mk(((key % 12) + 12) % 12, tones || [0, 7], ((key % 12) + 12) % 12, 'scale', scale.map(x => x), ((key % 12) + 12) % 12);
  // the scale's notes as absolute pitches in a range (works with fractional, quarter-tone steps)
  const ladder = (key, scale, lo, hi) => { const out = []; for (let o = -2; o < 11; o++) for (const x of scale) { const m = key + 12 * o + x; if (m >= lo && m <= hi) out.push(m); } return out.sort((a, b) => a - b); };
  // a line that walks the ladder: mostly steps, sometimes leaps, drawn toward home notes (vadi/samvadi, the tonic)
  function walk(R, lad, n, o) {
    o = o || {}; const out = []; let i = o.start !== undefined ? o.start : Math.floor(lad.length / 2); const home = o.home || [];
    for (let k = 0; k < n; k++) {
      let st = r(R, o.steps || [-1, 1, -1, 1, 2, -2, 0, 1, -1, 3, -3]);
      if (home.length && R() < (o.pull ?? 0.25)) { const h = home.map(x => lad.indexOf(lad.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a))); const tgt = h[Math.floor(R() * h.length)]; st = Math.sign(tgt - i) * Math.min(2, Math.abs(tgt - i)); }
      i = Math.max(0, Math.min(lad.length - 1, i + st)); out.push(lad[i]);
    }
    return out;
  }
  // rhythms: cells of durations summing to a cycle
  function cells(R, total, pool) { const out = []; let t = 0; while (t < total) { const d = Math.min(total - t, r(R, pool)); out.push(d); t += d; } return out; }
  // a phrase into events: [t, role, midi, len, vel, part, shape]
  function phrase(ev, t0, notes, durs, role, part, o) {
    o = o || {}; let t = t0;
    notes.forEach((m, i) => { const d = durs[i % durs.length]; const sh = o.shape ? o.shape(i, m, d, notes[i + 1]) : undefined; if (!(o.rest && Math.random() < 0)) ev.push([t, role, m, d * (o.legato || 0.95), (o.vel || 0.6) + (o.accent && i % o.accent === 0 ? 0.12 : 0), part, sh]); t += d; });
    return t;
  }
  // meend: a glide into the next note when it is near; gamaka: a quick oscillation on held notes
  const meend = (R, p) => (i, m, d, nx) => nx !== undefined && d >= 2 && Math.abs(nx - m) <= 3 && R() < (p ?? 0.45) ? 'gl' + ((nx - m) >= 0 ? '+' : '') + (nx - m).toFixed(1) : (d >= 3 && R() < 0.25 ? 'gl+1:-1' : undefined);
  // talas as bols over the cycle; the bols are mapped to the hand-drum kit (darbuka: doum 60, tek 61-62, ka 63, slap 64; frame drum 65-69)
  const BOL = { dha: [60, 61], dhin: [60, 62], ta: [61], tin: [62], na: [61], ge: [60], ke: [63], ti: [64], ra: [64], te: [63], tun: [65], dhi: [60, 62], ki: [64], ka: [63], tha: [66], ki2: [68] };
  const TALA = {
    teental: { beats: 16, vibhag: [4, 4, 4, 4], bols: 'dha dhin dhin dha dha dhin dhin dha dha tin tin ta ta dhin dhin dha'.split(' '), khali: 8 },
    jhaptal: { beats: 10, vibhag: [2, 3, 2, 3], bols: 'dhi na dhi dhi na ti na dhi dhi na'.split(' '), khali: 5 },
    rupak: { beats: 7, vibhag: [3, 2, 2], bols: 'tin tin na dhi na dhi na'.split(' '), khali: 0 },
    ektal: { beats: 12, vibhag: [2, 2, 2, 2, 2, 2], bols: 'dhin dhin dha ge te ke tin na ke te dha ge'.split(' '), khali: 6 },
    chautal: { beats: 12, vibhag: [2, 2, 2, 2, 2, 2], bols: 'dha dha dhin ta ke te dha dhin ta te ka ga'.split(' ').map(b => b === 'ga' ? 'ge' : b), khali: 4 },
    adi: { beats: 8, vibhag: [4, 2, 2], bols: 'tha ki ta dhi tha ki ta tha'.split(' ').map(b => b === 'tha' ? 'dha' : b === 'ki' ? 'ke' : b), khali: -1 },
    misrachapu: { beats: 7, vibhag: [3, 2, 2], bols: 'dha ki ta dha dha ke na'.split(' ').map(b => b === 'ki' ? 'ke' : b), khali: -1 },
    khandachapu: { beats: 5, vibhag: [2, 3], bols: 'dha ke dhi na ke'.split(' '), khali: -1 },
    // the light talas of kirtan, bhajan and the shabad
    keherwa: { beats: 8, vibhag: [4, 4], bols: 'dha ge na ti na ka dhi na'.split(' '), khali: 4 },
    dadra: { beats: 6, vibhag: [3, 3], bols: 'dha dhi na dha ti na'.split(' '), khali: 3 },
  };
  // play a tala for n cycles from t0; sub = steps per beat; density adds fill strokes (te ke te / ti ra ki ta)
  function tala(ev, t0, name, cycles, sub, o) {
    o = o || {}; const T = TALA[name], R = o.R || Math.random, role = o.role || 'drums', dens = o.density ?? 0.3, vel = o.vel || 0.6;
    for (let c = 0; c < cycles; c++) for (let b = 0; b < T.beats; b++) {
      const t = t0 + (c * T.beats + b) * sub, bol = T.bols[b], keys = BOL[bol] || [61], sam = b === 0;
      keys.forEach(k => ev.push([t, role, k, 1, vel * (sam ? 1.25 : b === T.khali ? 0.75 : 1), 'tabla']));
      if (sub >= 2 && R() < dens) ev.push([t + sub / 2, role, r(R, [63, 64, 62]), 1, vel * 0.6, 'tabla']);
      if (sub >= 4 && R() < dens * 0.6) { ev.push([t + sub / 4, role, 64, 1, vel * 0.45, 'tabla']); ev.push([t + 3 * sub / 4, role, 63, 1, vel * 0.45, 'tabla']); }
    }
    return t0 + cycles * T.beats * sub;
  }
  // a tihai: the phrase three times with two equal gaps, timed so the last note lands on `land`
  function tihai(ev, land, notes, durs, gap, role, part, o) {
    const len = durs.reduce((a, b) => a + b, 0), total = 3 * len + 2 * gap, t0 = land - total + durs[durs.length - 1];
    for (let k = 0; k < 3; k++) phrase(ev, t0 + k * (len + gap), notes, durs, role, part, Object.assign({ vel: 0.62 + 0.08 * k }, o));
  }
  // the tanpura: Pa (or Ma/Ni), Sa', Sa', Sa, each ringing, round and round
  function tanpura(ev, t0, len, sa, step, role, first) {
    const pat = [sa + (first ?? 7) - 12, sa, sa, sa - 12]; let i = 0;
    for (let t = t0; t < t0 + len; t += step) { ev.push([t, role, pat[i % 4], step * 3.6, i % 4 === 0 ? 0.42 : 0.34, 'tanpura']); i++; }
  }
  // twelve-tone rows: P, I, R, RI transposed
  function row(R) { const a = [...Array(12).keys()]; for (let i = 11; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const forms = (rw, t) => ({ P: rw.map(x => (x + t) % 12), I: rw.map(x => ((rw[0] * 2 - x) % 12 + 12 + t) % 12), R: rw.slice().reverse().map(x => (x + t) % 12), RI: rw.map(x => ((rw[0] * 2 - x) % 12 + 12 + t) % 12).reverse() });
  // simple sections: list of [label, bars, writer(ev, len), extra]; chords default to one scale field
  function secs(list, beats, sub, fieldOf) {
    return list.map(([label, bars, write, extra]) => { const ev = []; const L = bars * beats * sub; write(ev, L);
      const fld = (extra && extra.field) || fieldOf; return Object.assign({ name: label.toLowerCase().replace(/\W+/g, '-'), label, bars, len: L, chords: new Array(bars * beats).fill(fld), events: ev }, extra || {}); });
  }
  // an artist as data
  function def(o) {
    const pieces = o.pieces, pk = Object.keys(pieces);
    const controls = [{ type: pk.length > 4 ? 'select' : 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any']].concat(pk.map(k => [k, pieces[k]])), info: o.pieceInfo || 'Which kind of piece to write.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: o.maxTempo || 220, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' }];
    const dctl = { piece: 'auto', tempo: 0 };
    if (o.knob) { controls.push({ type: 'range', key: o.knob.key, label: o.knob.label, min: 0, max: 100, fmt: x => x + '%', info: o.knob.info }); dctl[o.knob.key] = o.knob.def ?? 50; }
    const look = Object.assign({ paper: '#14161c', line: 'rgba(255,255,255,.1)', ink: '#eee', ink2: 'rgba(238,238,238,.55)', accent: '#f0c44a', inks: ['#f0c44a', '#7ec8e3', '#ff8a6a', '#b6e36a', '#c9a0ff', '#e0e0e0'] }, o.look || {});
    if (!look.roles) look.roles = o.roles; if (!look.ranges) look.ranges = o.ranges; look.span = look.span || 7;
    return C.register({
      cls: o.cls, name: o.name, salt: o.salt, seed: o.seed, first: o.first, sigKeys: ['piece'].concat(o.knob && o.knob.sig ? [o.knob.key] : []),
      defaultsCtl: dctl,
      build: (R, ctl, perf) => { let piece = ctl.piece; if (!pieces[piece]) piece = r(R, pk); const k = o.knob ? (ctl[o.knob.key] ?? 50) / 100 : 0.5; const p = o.build(R, piece, k, ctl, perf); p.pieceName = p.pieceName || pieces[piece]; if (o.after && p.title && !o.ownTitles && !/^After /.test(p.title)) p.title = 'After ' + p.title.replace(/ \((after|switched on)[^)]*\)/, '');
        // short pieces are played again (da capo) so a performance lasts a few minutes
        const secsOf = list => list.reduce((a, x) => a + (x.len || x.bars * p.beats * p.sub) * 60 / ((ctl.tempo || p.tempo) * (x.tf || 1)) / p.sub, 0);
        const once = p.secs.slice(), target = o.minSecs || 110; let reps = 0;
        while (secsOf(p.secs) < target && reps < 3) { reps++; p.secs = p.secs.concat(once.map(x => Object.assign({}, x, { name: x.name + '-' + (reps + 1), label: x.label + (x === once[0] ? ' (da capo)' : ''), events: x.events.map(e => e.slice()) }))); }
        return p; },
      cast: ens => { const out = {}; for (const [role, list] of Object.entries(o.cast)) out[role] = C.pick(ens, list); return out; },
      drive: o.drive, instruments: o.instruments, ens: o.ens || o.instruments, vol: o.vol, lead: o.lead, controls,
      describe: s => (s.piece === 'auto' || !pieces[s.piece] ? o.describeAll : pieces[s.piece]) + ': ' + o.idea,
      look,
    });
  }
  window.World = { RAGA, MAQAM, GAMELAN, GAMELAN_CDM, MESSIAEN, field, ladder, walk, cells, phrase, meend, BOL, TALA, tala, tihai, tanpura, row, forms, secs, def, r };
})();
