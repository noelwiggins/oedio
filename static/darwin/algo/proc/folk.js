/* AlgoFolkways: one of the Lomax 1939 recordings (Library of Congress AFC 1939/001) played through the artist player, so the
   keyboard, the drum machines, the turntables, added instruments and guests can play along with it.
   The recording (window.FOLK_REC: {id, title, who, url, secs, bpm}) is cut into bars on its own measured tempo and each bar
   is a note on the 'tape' instrument (core.js), so the player's clock, tempo control, pace and sections all work: a faster
   tempo plays the disc faster at the same pitch (Kit.tapeNote stretches it), so it stays in tune with the instruments. */
(function () {
  'use strict';
  const W = window.World, REC = window.FOLK_REC || { id: '', title: 'A 1939 field recording', who: '', url: '', secs: 120, bpm: 96 };
  const BPM = Math.round(Math.max(50, Math.min(180, REC.bpm || 96))), BEATS = 4, SUB = 4, BAR = BEATS * 60 / BPM, BARS = Math.max(1, Math.ceil((REC.secs || 120) / BAR));
  W.def({ cls: 'FolkScore', name: 'algofolk', salt: 0xf01c, seed: 1939, minSecs: 1, ownTitles: true,
    idea: 'a field recording from John and Ruby Lomax\'s 1939 trip, played as it was cut, bar by bar, so anything you add keeps time with it.',
    describeAll: 'The recording', pieces: { rec: REC.title },
    pieceInfo: 'The recording this page plays.',
    instruments: ['folkrec'], cast: { rec: ['folkrec'] }, vol: { folkrec: 1 },
    lead: { parts: ['recording'], inst: 'folkrec', note: 'the 1939 disc itself, ' + (REC.who || 'singer not named') },
    roles: [[['recording'], 'The 1939 recording']], ranges: [[40, 80]],
    look: { paper: '#1b140d', line: 'rgba(205,174,132,.14)', ink: '#f3e7d3', ink2: 'rgba(243,231,211,.55)', accent: '#cdae84', inks: ['#cdae84', '#e0a458', '#7ec8a0', '#f3e7d3', '#b56576'] },
    build(R) {
      // sections of 8 bars, each bar one note that plays its own stretch of the disc ({tape: offset, len} in seconds)
      const list = [];
      for (let b0 = 0; b0 < BARS; b0 += 8) {
        const n = Math.min(8, BARS - b0);
        list.push([`Bars ${b0 + 1}\u2013${b0 + n}`, n, ev => { for (let i = 0; i < n; i++) ev.push([i * BEATS * SUB, 'rec', 60, BEATS * SUB, 0.9, 'recording', { tape: (b0 + i) * BAR, len: BAR }]); }]);
      }
      return { title: REC.title, keyPc: 0, minor: false, beats: BEATS, sub: SUB, tempo: Math.round(BPM), secs: W.secs(list, BEATS, SUB, W.field(0, [0, 2, 4, 5, 7, 9, 10])) };
    } });
})();
