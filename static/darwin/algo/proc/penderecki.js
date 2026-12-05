/* AlgoPenderecki: the ideas of Krzysztof Penderecki (Kraków, 1933–2020), made by rule.
   · Sonorism: the string orchestra as a source of sound masses rather than melodies; clusters of every semitone in a band
     that widen and narrow, glissandi that slide the whole mass up or down, the highest note an instrument can play.
   · Pointillism: the mass broken into single pizzicato notes, taps and strikes scattered over the whole range.
   · Time measured in seconds, not bars; long silences; a block of sound that suddenly stops.
   · Later works: a return to slow, dark, chromatic harmony for strings and voices (a neo-Romantic lament).
   Everything is written by rule from the seed; no score of his is used. */
(function () {
  'use strict';
  const C = window.Classic, K = window.Rock, { chord, fold, near, pcs } = C, r = K.r;
  const PIECES = { threnody: 'Sound masses', pointillist: 'Pointillist', lament: 'Late lament' };
  function build(R, ctl) {
    let piece = ctl.piece; if (!PIECES[piece]) piece = r(R, Object.keys(PIECES));
    const mass = (ctl.mass ?? 60) / 100, k = r(R, [2, 9, 4, 7]), dummy = chord(k, true, 'i');
    const band = (ev, t0, len, lo, hi, role, part, vel, glide) => { for (let m = lo; m <= hi; m++) ev.push([t0 + (R() * 0.6), role, m, len, vel * (0.7 + 0.3 * R()), part, glide ? 'gs' + glide : 'swell']); };
    const sec = (label, bars, fn, extra) => { const ev = []; fn(ev, bars * 16); return Object.assign({ name: label.toLowerCase().replace(/\W+/g, '-'), label, bars, chords: new Array(bars * 4).fill(dummy), events: ev }, extra || {}); };
    const scatter = (ev, L, dens) => { for (let t = 0; t < L; t += r(R, [1, 1, 2, 3, 5])) { if (R() > dens) continue; const role = r(R, ['vp', 'vp', 'cp', 'cp', 'cbp']); ev.push([t + R() * 0.5, role, role === 'vp' ? 60 + Math.floor(R() * 30) : role === 'cp' ? 38 + Math.floor(R() * 30) : 30 + Math.floor(R() * 20), 1, 0.4 + 0.5 * R(), 'pizzicato']); if (R() < 0.08) ev.push([t, 'perc', r(R, [36, 38, 49]), 1, 0.5, 'percussion']); } };
    let secs;
    if (piece === 'threnody') { const w = Math.round(3 + 9 * mass);
      secs = [sec('Highest notes', 4, (ev, L) => { for (let m = 88; m <= 93; m++) ev.push([R() * 4, 'vl', m, L - 4, 0.5, 'violins']); }),
        sec('Cluster grows', 6, (ev, L) => { band(ev, 0, L, 60, 60 + w, 'vl', 'violins', 0.45); band(ev, 16, L - 16, 48, 48 + w, 'vc', 'cellos', 0.45); band(ev, 32, L - 32, 36, 36 + Math.min(10, w), 'cb', 'basses', 0.45); }),
        sec('Glissando', 4, (ev, L) => { band(ev, 0, L, 64, 64 + w, 'vl', 'violins', 0.5, '-7'); band(ev, 0, L, 46, 46 + w, 'vc', 'cellos', 0.5, '+9'); }),
        sec('Silence', 2, () => {}),
        sec('Pizzicato field', 6, (ev, L) => scatter(ev, L, 0.85)),
        sec('Last mass', 6, (ev, L) => { band(ev, 0, L, 40, 40 + w * 2, 'vc', 'cellos', 0.55); band(ev, 0, L, 62, 62 + w * 2, 'vl', 'violins', 0.55); ev.push([L - 1, 'perc', 49, 2, 0.8, 'percussion']); ev.push([0, 'gong', 52, L, 0.5, 'tam-tam']); }, { len: 6 * 16 - 6 })]; }
    else if (piece === 'pointillist') {
      secs = [sec('Taps', 4, (ev, L) => scatter(ev, L, 0.5)), sec('Field', 6, (ev, L) => scatter(ev, L, 0.95)), sec('Block', 3, (ev, L) => { band(ev, 0, L, 55, 55 + Math.round(6 + 8 * mass), 'vl', 'violins', 0.6); band(ev, 0, L, 38, 50, 'vc', 'cellos', 0.6); }, { len: 2 * 16 + 5 }),
        sec('Silence', 1, () => {}), sec('Field', 6, (ev, L) => { scatter(ev, L, 0.9); band(ev, 0, L, 84, 88, 'vl', 'violins', 0.35); }), sec('Taps', 3, (ev, L) => scatter(ev, L, 0.4))]; }
    else { const lam = ['i', 'bII', 'iv', 'V', 'i', 'VI', 'iio', 'V'].map(rn => chord(k, true, rn));
      const choral = (ev, cs) => cs.forEach((c, i) => { const v = C.satb(c, null, 67 - i % 3); v.forEach((m, j) => ev.push([i * 8, j === 0 ? 'cb' : j < 3 ? 'vc' : 'vl', m, 8, 0.45, ['basses', 'cellos', 'cellos', 'violins'][j], 'swell'])); if (mass > 0.4) [v[1] + 1, v[2] + 1].forEach(m => ev.push([i * 8 + 4, 'vc', m, 4, 0.25, 'cellos', 'swell'])); });
      secs = [Object.assign(sec('Lament', lam.length / 2, ev => choral(ev, lam)), { chords: K.per(lam, 2) }),
        Object.assign(sec('Voices', lam.length / 2, ev => { choral(ev, lam); C.melody(R, K.per(lam, 2), { sub: 4, range: [60, 76], rhythms: [[8], [4, 4], [12, 4]], rest: 0.2 }).forEach(([t, m, l, v]) => ev.push([t, 'choir', m, l, v * 0.7, 'voices'])); }), { chords: K.per(lam, 2) }),
        sec('Outburst', 3, (ev, L) => { band(ev, 0, L, 50, 50 + Math.round(5 + 8 * mass), 'vl', 'violins', 0.6, '+5'); band(ev, 0, L, 36, 46, 'vc', 'cellos', 0.6, '-5'); ev.push([0, 'perc', 39, 8, 0.6, 'percussion']); }),
        Object.assign(sec('Lament', lam.length / 2, ev => choral(ev, lam.slice().reverse())), { chords: K.per(lam.slice().reverse(), 2) })]; }
    const tempo = piece === 'lament' ? 48 : 60;
    return { title: `${r(R, ['Threnody', 'Polymorphia', 'Fluorescences', 'Anaklasis', 'Emanations', 'Dimensions of Time and Silence', 'De natura sonoris', 'Lacrimosa', 'Kanon'])}${R() < 0.4 ? ' ' + r(R, ['I', 'II', 'No. 2']) : ''}`, pieceName: PIECES[piece], keyPc: k, minor: true, beats: 4, sub: 4, tempo, secs };
  }
  C.register({
    cls: 'PendereckiScore', name: 'algopenderecki', salt: 0x9e1d, seed: 1960, sigKeys: ['piece', 'mass'],
    defaultsCtl: { piece: 'auto', tempo: 0, mass: 60 }, build,
    cast: ens => ({ vl: C.pick(ens, ['vlns', 'violin']), vc: C.pick(ens, ['vcs', 'cello']), cb: C.pick(ens, ['cb', 'vcs']), vp: C.pick(ens, ['vpizz']), cp: C.pick(ens, ['cpizz']), cbp: C.pick(ens, ['cpizz', 'upright']), perc: C.pick(ens, ['orch']), gong: C.pick(ens, ['gong']), choir: C.pick(ens, ['choir']) }),
    instruments: ['vlns', 'violin', 'vcs', 'cello', 'cb', 'vpizz', 'cpizz', 'upright', 'orch', 'gong', 'choir'], ens: ['vlns', 'vcs', 'cb', 'vpizz', 'cpizz', 'orch', 'gong', 'choir'],
    vol: { vlns: 0.9, violin: 1, vcs: 1.2, cello: 1, cb: 1.6, vpizz: 0.8, cpizz: 0.8, upright: 0.7, orch: 0.9, gong: 0.9, choir: 0.6 },
    lead: { parts: ['violins', 'voices'], inst: 'vlns', note: 'the violins' },
    controls: [
      { type: 'seg', key: 'piece', label: 'Piece', options: [['auto', 'Any'], ['threnody', 'Sound masses'], ['pointillist', 'Pointillist'], ['lament', 'Late lament']], info: 'Sound masses: string clusters that widen, slide in glissandi and stop dead, a field of pizzicato. Pointillist: single plucked notes scattered over the whole range, broken by blocks of sound. Late lament: slow, dark chromatic chords for strings and voices.' },
      { type: 'range', key: 'tempo', label: 'Tempo', min: 0, max: 120, fmt: x => x ? x + ' BPM' : 'as written', info: 'Beats per minute; 0 keeps each piece\'s own.' },
      { type: 'range', key: 'mass', label: 'Cluster width', min: 0, max: 100, fmt: x => x + '%', info: 'How many neighbouring semitones the string clusters fill.' },
    ],
    describe: s => `${s.piece === 'auto' ? 'Sound masses, pointillism and laments' : PIECES[s.piece]}: the string orchestra as clusters, slides and scattered plucks.`,
    look: { paper: '#141012', line: 'rgba(255,230,230,.1)', ink: '#f0e6e6', ink2: 'rgba(240,230,230,.55)', accent: '#c0392b', inks: ['#e8d5c4', '#c0392b', '#8e7d9e', '#d4a373', '#7f8c8d'],
      roles: [[['violins'], 'Violins'], [['cellos'], 'Cellos'], [['basses'], 'Basses'], [['pizzicato'], 'Pizzicato'], [['voices', 'percussion', 'tam-tam'], 'Voices and percussion']], ranges: [[55, 96], [36, 76], [28, 60], [30, 92], [36, 80]], span: 8 },
  });
})();
