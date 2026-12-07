/* MixStroll: the algo engines in one performance. Up to four layers, each running one engine (AlgoMiles, AlgoKraft,
   AlgoHead …) with its own controls, all locked to one clock (a sixteenth note of the master tempo: each engine steps on
   its own unit of it). One layer leads the harmony; the others bend their notes to its chord and scale. Each layer
   plays only the roles you give it (drums, bass, harmony, lead), so Kraftwerk's machines can back Miles's trumpet.
   Everything goes through the shared core, so the instrument panel, the mixer, saved sessions (exact replay), the
   recordings, MIDI and MusicXML, and the analysis card all work as on the single tabs. */
(function () {
  'use strict';
  window.PROC_MIX = true;
  const ENG = {
    miles: { cls: 'MilesScore', name: 'algomiles', label: 'AlgoMiles', artist: 'Miles Davis', spb: 1 },
    coltrane: { cls: 'ColtraneScore', name: 'algocoltrane', label: 'AlgoColtrane', artist: 'John Coltrane', spb: 1 },
    head: { cls: 'HeadScore', name: 'algohead', label: 'AlgoHead', artist: 'Grateful Dead', spb: 1 },
    kraft: { cls: 'KraftScore', name: 'algokraft', label: 'AlgoKraft', artist: 'Kraftwerk', spb: 4 },
    reich: { cls: 'ReichScore', name: 'algoreich', label: 'AlgoReich', artist: 'Steve Reich', spb: 4 },
    riley: { cls: 'RileyScore', name: 'algoriley', label: 'AlgoRiley', artist: 'Terry Riley', spb: 2 },
    eno: { cls: 'EnoScore', name: 'algoeno', label: 'AlgoEno', artist: 'Brian Eno', spb: 4 },
    waits: { cls: 'WaitsScore', name: 'algowaits', label: 'AlgoWaits', artist: 'Tom Waits', spb: 1 },
    horse: { cls: 'HorseScore', name: 'algohorse', label: 'AlgoHorse', artist: 'Sparklehorse', spb: 1 },
    fela: { cls: 'FelaScore', name: 'algofela', label: 'AlgoFela', artist: 'Fela Kuti', spb: 1 },
    kingsunny: { cls: 'KingSunnyScore', name: 'algokingsunny', label: 'AlgoKingSunny', artist: 'King Sunny Adé', spb: 1 },
    beefheart: { cls: 'BeefheartScore', name: 'algobeefheart', label: 'AlgoBeefheart', artist: 'Captain Beefheart', spb: 4 },
    velvet: { cls: 'VelvetScore', name: 'algovelvet', label: 'AlgoVelvet', artist: 'The Velvet Underground', spb: 2 },
    vivaldi: { cls: 'VivaldiScore', name: 'algovivaldi', label: 'AlgoVivaldi', artist: 'Antonio Vivaldi', spb: 0 },
    bach: { cls: 'BachScore', name: 'algobach', label: 'AlgoBach', artist: 'Johann Sebastian Bach', spb: 0 },
    mozart: { cls: 'MozartScore', name: 'algomozart', label: 'AlgoMozart', artist: 'Wolfgang Amadeus Mozart', spb: 0 },
    beethoven: { cls: 'BeethovenScore', name: 'algobeethoven', label: 'AlgoBeethoven', artist: 'Ludwig van Beethoven', spb: 0 },
    chopin: { cls: 'ChopinScore', name: 'algochopin', label: 'AlgoChopin', artist: 'Frédéric Chopin', spb: 0 },
    debussy: { cls: 'DebussyScore', name: 'algodebussy', label: 'AlgoDebussy', artist: 'Claude Debussy', spb: 0 },
    satie: { cls: 'SatieScore', name: 'algosatie', label: 'AlgoSatie', artist: 'Erik Satie', spb: 0 },
    bartok: { cls: 'BartokScore', name: 'algobartok', label: 'AlgoBartók', artist: 'Béla Bartók', spb: 0 },
    stravinsky: { cls: 'StravinskyScore', name: 'algostravinsky', label: 'AlgoStravinsky', artist: 'Igor Stravinsky', spb: 0 },
    part: { cls: 'PartScore', name: 'algopart', label: 'AlgoPärt', artist: 'Arvo Pärt', spb: 0 },
    mingus: { cls: 'MingusScore', name: 'algomingus', label: 'AlgoMingus', artist: 'Charles Mingus', spb: 0 },
    penderecki: { cls: 'PendereckiScore', name: 'algopenderecki', label: 'AlgoPenderecki', artist: 'Krzysztof Penderecki', spb: 0 },
    neilyoung: { cls: 'NeilYoungScore', name: 'algoneilyoung', label: 'AlgoNeilYoung', artist: 'Neil Young', spb: 0 },
    can: { cls: 'CanScore', name: 'algocan', label: 'AlgoCan', artist: 'Can', spb: 0 },
    television: { cls: 'TelevisionScore', name: 'algotelevision', label: 'AlgoTelevision', artist: 'Television', spb: 0 },
    talkingheads: { cls: 'TalkingHeadsScore', name: 'algotalkingheads', label: 'AlgoTalkingHeads', artist: 'Talking Heads', spb: 0 },
    rem: { cls: 'REMScore', name: 'algorem', label: 'AlgoREM', artist: 'R.E.M.', spb: 0 },
    smiths: { cls: 'SmithsScore', name: 'algosmiths', label: 'AlgoSmiths', artist: 'The Smiths', spb: 0 },
    radiohead: { cls: 'RadioheadScore', name: 'algoradiohead', label: 'AlgoRadiohead', artist: 'Radiohead', spb: 0 },
    pixies: { cls: 'PixiesScore', name: 'algopixies', label: 'AlgoPixies', artist: 'Pixies', spb: 0 },
    autechre: { cls: 'AutechreScore', name: 'algoautechre', label: 'AlgoAutechre', artist: 'Autechre', spb: 0 },
    aphex: { cls: 'AphexScore', name: 'algoaphex', label: 'AlgoAphex', artist: 'Aphex Twin', spb: 0 },
    tyagaraja: { cls: 'TyagarajaScore', name: 'algotyagaraja', label: 'AlgoTyagaraja', artist: "Tyagaraja", spb: 0 },
    dikshitar: { cls: 'DikshitarScore', name: 'algodikshitar', label: 'AlgoDikshitar', artist: "Muthuswami Dikshitar", spb: 0 },
    shankar: { cls: 'ShankarScore', name: 'algoshankar', label: 'AlgoShankar', artist: "Ravi Shankar", spb: 0 },
    allauddin: { cls: 'AllauddinScore', name: 'algoallauddin', label: 'AlgoAllauddin', artist: "Allauddin Khan", spb: 0 },
    vilayat: { cls: 'VilayatScore', name: 'algovilayat', label: 'AlgoVilayat', artist: "Vilayat Khan", spb: 0 },
    tansen: { cls: 'TansenScore', name: 'algotansen', label: 'AlgoTansen', artist: "Tansen", spb: 0 },
    balamurali: { cls: 'BalamuraliScore', name: 'algobalamurali', label: 'AlgoBalamurali', artist: "M. Balamuralikrishna", spb: 0 },
    zakir: { cls: 'ZakirScore', name: 'algozakir', label: 'AlgoZakir', artist: "Zakir Hussain", spb: 0 },
    shakti: { cls: 'ShaktiScore', name: 'algoshakti', label: 'AlgoShakti', artist: "Shakti (John McLaughlin)", spb: 0 },
    charanjit: { cls: 'CharanjitScore', name: 'algocharanjit', label: 'AlgoCharanjit', artist: "Charanjit Singh", spb: 0 },
    ilaiyaraaja: { cls: 'IlaiyaraajaScore', name: 'algoilaiyaraaja', label: 'AlgoIlaiyaraaja', artist: "Ilaiyaraaja", spb: 0 },
    rdburman: { cls: 'RDBurmanScore', name: 'algordburman', label: 'AlgoRDBurman', artist: "R. D. Burman", spb: 0 },
    rahman: { cls: 'RahmanScore', name: 'algorahman', label: 'AlgoRahman', artist: "A. R. Rahman", spb: 0 },
    nusrat: { cls: 'NusratScore', name: 'algonusrat', label: 'AlgoNusrat', artist: "Nusrat Fateh Ali Khan", spb: 0 },
    stockhausen: { cls: 'StockhausenScore', name: 'algostockhausen', label: 'AlgoStockhausen', artist: "Karlheinz Stockhausen", spb: 0 },
    cage: { cls: 'CageScore', name: 'algocage', label: 'AlgoCage', artist: "John Cage", spb: 0 },
    varese: { cls: 'VareseScore', name: 'algovarese', label: 'AlgoVarese', artist: "Edgard Varèse", spb: 0 },
    schaeffer: { cls: 'SchaefferScore', name: 'algoschaeffer', label: 'AlgoSchaeffer', artist: "Pierre Schaeffer", spb: 0 },
    schoenberg: { cls: 'SchoenbergScore', name: 'algoschoenberg', label: 'AlgoSchoenberg', artist: "Arnold Schoenberg", spb: 0 },
    xenakis: { cls: 'XenakisScore', name: 'algoxenakis', label: 'AlgoXenakis', artist: "Iannis Xenakis", spb: 0 },
    ligeti: { cls: 'LigetiScore', name: 'algoligeti', label: 'AlgoLigeti', artist: "György Ligeti", spb: 0 },
    messiaen: { cls: 'MessiaenScore', name: 'algomessiaen', label: 'AlgoMessiaen', artist: "Olivier Messiaen", spb: 0 },
    ives: { cls: 'IvesScore', name: 'algoives', label: 'AlgoIves', artist: "Charles Ives", spb: 0 },
    eldabh: { cls: 'ElDabhScore', name: 'algoeldabh', label: 'AlgoElDabh', artist: "Halim El-Dabh", spb: 0 },
    carlos: { cls: 'CarlosScore', name: 'algocarlos', label: 'AlgoCarlos', artist: "Wendy Carlos", spb: 0 },
    derbyshire: { cls: 'DerbyshireScore', name: 'algoderbyshire', label: 'AlgoDerbyshire', artist: "Delia Derbyshire", spb: 0 },
    oliveros: { cls: 'OliverosScore', name: 'algooliveros', label: 'AlgoOliveros', artist: "Pauline Oliveros", spb: 0 },
    lamonte: { cls: 'LaMonteScore', name: 'algolamonte', label: 'AlgoLaMonte', artist: "La Monte Young", spb: 0 },
    subotnick: { cls: 'SubotnickScore', name: 'algosubotnick', label: 'AlgoSubotnick', artist: "Morton Subotnick", spb: 0 },
    takemitsu: { cls: 'TakemitsuScore', name: 'algotakemitsu', label: 'AlgoTakemitsu', artist: "Toru Takemitsu", spb: 0 },
    isangyun: { cls: 'IsangYunScore', name: 'algoisangyun', label: 'AlgoIsangYun', artist: "Isang Yun", spb: 0 },
    perotin: { cls: 'PerotinScore', name: 'algoperotin', label: 'AlgoPerotin', artist: "Pérotin", spb: 0 },
    monteverdi: { cls: 'MonteverdiScore', name: 'algomonteverdi', label: 'AlgoMonteverdi', artist: "Claudio Monteverdi", spb: 0 },
    gesualdo: { cls: 'GesualdoScore', name: 'algogesualdo', label: 'AlgoGesualdo', artist: "Carlo Gesualdo", spb: 0 },
    haydn: { cls: 'HaydnScore', name: 'algohaydn', label: 'AlgoHaydn', artist: "Joseph Haydn", spb: 0 },
    berlioz: { cls: 'BerliozScore', name: 'algoberlioz', label: 'AlgoBerlioz', artist: "Hector Berlioz", spb: 0 },
    wagner: { cls: 'WagnerScore', name: 'algowagner', label: 'AlgoWagner', artist: "Richard Wagner", spb: 0 },
    ravel: { cls: 'RavelScore', name: 'algoravel', label: 'AlgoRavel', artist: "Maurice Ravel", spb: 0 },
    ellington: { cls: 'EllingtonScore', name: 'algoellington', label: 'AlgoEllington', artist: "Duke Ellington", spb: 0 },
    parker: { cls: 'ParkerScore', name: 'algoparker', label: 'AlgoParker', artist: "Charlie Parker", spb: 0 },
    armstrong: { cls: 'ArmstrongScore', name: 'algoarmstrong', label: 'AlgoArmstrong', artist: "Louis Armstrong", spb: 0 },
    sunra: { cls: 'SunRaScore', name: 'algosunra', label: 'AlgoSunRa', artist: "Sun Ra", spb: 0 },
    ornette: { cls: 'OrnetteScore', name: 'algoornette', label: 'AlgoOrnette', artist: "Ornette Coleman", spb: 0 },
    monk: { cls: 'MonkScore', name: 'algomonk', label: 'AlgoMonk', artist: "Thelonious Monk", spb: 0 },
    gillespie: { cls: 'GillespiePozoScore', name: 'algogillespie', label: 'AlgoGillespie', artist: "Dizzy Gillespie & Chano Pozo", spb: 0 },
    mulatu: { cls: 'MulatuScore', name: 'algomulatu', label: 'AlgoMulatu', artist: "Mulatu Astatke", spb: 0 },
    jobim: { cls: 'JobimScore', name: 'algojobim', label: 'AlgoJobim', artist: "Antônio Carlos Jobim", spb: 0 },
    piazzolla: { cls: 'PiazzollaScore', name: 'algopiazzolla', label: 'AlgoPiazzolla', artist: "Astor Piazzolla", spb: 0 },
    lespaul: { cls: 'LesPaulScore', name: 'algolespaul', label: 'AlgoLesPaul', artist: "Les Paul", spb: 0 },
    jamesbrown: { cls: 'JamesBrownScore', name: 'algojamesbrown', label: 'AlgoJamesBrown', artist: "James Brown", spb: 0 },
    pfunk: { cls: 'PFunkScore', name: 'algopfunk', label: 'AlgoPFunk', artist: "Parliament-Funkadelic", spb: 0 },
    hendrix: { cls: 'HendrixScore', name: 'algohendrix', label: 'AlgoHendrix', artist: "Jimi Hendrix", spb: 0 },
    beatles: { cls: 'BeatlesScore', name: 'algobeatles', label: 'AlgoBeatles', artist: "The Beatles", spb: 0 },
    zappa: { cls: 'ZappaScore', name: 'algozappa', label: 'AlgoZappa', artist: "Frank Zappa", spb: 0 },
    sabbath: { cls: 'SabbathScore', name: 'algosabbath', label: 'AlgoSabbath', artist: "Black Sabbath", spb: 0 },
    mbv: { cls: 'MBVScore', name: 'algombv', label: 'AlgoMBV', artist: "My Bloody Valentine", spb: 0 },
    meshuggah: { cls: 'MeshuggahScore', name: 'algomeshuggah', label: 'AlgoMeshuggah', artist: "Meshuggah", spb: 0 },
    tubby: { cls: 'TubbyScore', name: 'algotubby', label: 'AlgoTubby', artist: "King Tubby", spb: 0 },
    perry: { cls: 'PerryScore', name: 'algoperry', label: 'AlgoPerry', artist: "Lee “Scratch” Perry", spb: 0 },
    bombsquad: { cls: 'BombSquadScore', name: 'algobombsquad', label: 'AlgoBombSquad', artist: "Public Enemy & the Bomb Squad", spb: 0 },
    dilla: { cls: 'DillaScore', name: 'algodilla', label: 'AlgoDilla', artist: "J Dilla", spb: 0 },
    automata: { cls: 'AutomataScore', name: 'algoautomata', label: 'Automata', artist: "Automata", spb: 0 },
    opus: { cls: 'OpusScore', name: 'algoopus', label: 'Magnum opus', artist: "Magnum opus", spb: 0 },
    lab: { cls: 'LabScore', name: 'algolab', label: 'Experiments', artist: "Experiments", spb: 0 },
    flylo: { cls: 'FlyLoScore', name: 'algoflylo', label: 'AlgoFlyLo', artist: "Flying Lotus", spb: 0 },
    madvillain: { cls: 'MadvillainScore', name: 'algomadvillain', label: 'AlgoMadvillain', artist: "Madvillain", spb: 0 },
    shabazz: { cls: 'ShabazzScore', name: 'algoshabazz', label: 'AlgoShabazz', artist: "Shabazz Palaces", spb: 0 },
    sophie: { cls: 'SophieScore', name: 'algosophie', label: 'AlgoSophie', artist: "SOPHIE", spb: 0 },
    moroder: { cls: 'MoroderScore', name: 'algomoroder', label: 'AlgoMoroder', artist: "Giorgio Moroder", spb: 0 },
    atkins: { cls: 'AtkinsScore', name: 'algoatkins', label: 'AlgoAtkins', artist: "Juan Atkins", spb: 0 },
    antipop: { cls: 'AntipopScore', name: 'algoantipop', label: 'AlgoAntipop', artist: "Antipop Consortium", spb: 0 },
    supanggah: { cls: 'SupanggahScore', name: 'algosupanggah', label: 'AlgoSupanggah', artist: "Rahayu Supanggah", spb: 0 },
    abdelwahab: { cls: 'AbdelWahabScore', name: 'algoabdelwahab', label: 'AlgoAbdelWahab', artist: "Mohammed Abdel Wahab", spb: 0 },
  };
  const KEYS = Object.keys(ENG), NL = 4, ROLES = ['drums', 'bass', 'harmony', 'lead'];
  const ROLE_LABEL = { drums: 'Drums', bass: 'Bass', harmony: 'Harmony', lead: 'Lead' };
  const NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const ALT = { 'C♯': 1, 'D♯': 3, 'G♭': 6, 'G♯': 8, 'A♯': 10, Db: 1, Eb: 3, Gb: 6, Ab: 8, Bb: 10, 'C#': 1, 'F#': 6, 'D#': 3, 'G#': 8, 'A#': 10 };
  const pcOf = s => { const i = NAME.indexOf(s); return i >= 0 ? i : ALT[s] !== undefined ? ALT[s] : ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[s]; };
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], ionian: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10], pentatonic: [0, 2, 4, 7, 9] };
  const TEMPO = { eno: 'pace' };                            // each engine's own tempo control, replaced by the master tempo
  const cfgOf = e => window.Proc.engines[ENG[e].name];
  const I = () => window.Proc.INSTRUMENTS;
  const isDrum = n => { const x = I()[n]; return !x || x.drum || ['edrum', 'kit', 'clap', 'fx', 'env'].includes(x.type); };
  // which role a note plays in its own piece
  function roleOf(e, n) {
    const inst = n[0], part = String(n[4] || '');
    if (isDrum(inst)) return 'drums';
    if (/bass|bomb/.test(part) || ['ebass', 'upright', 'moog'].includes(inst)) return 'bass';
    const lead = (cfgOf(e).lead && cfgOf(e).lead.parts) || [];
    if (lead.includes(part) || ['solo', 'fill', 'feedback', 'theme', 'head'].includes(part)) return 'lead';
    return 'harmony';
  }
  // a layer's own settings, as its engine knows them
  function layerSettings(s, k, e) {
    const C = cfgOf(e), out = { seed: s.seed, vol: {}, oct: {}, lead: 'auto' };
    for (const key of Object.keys(C.defaults)) if (key !== 'vol' && key !== 'ens') out[key] = s[`L${k}.${e}.${key}`];
    out.ens = C.instruments.filter(n => (s.ens || []).includes(n));
    out[TEMPO[e] || 'tempo'] = e === 'eno' ? Math.round(s.tempo * 5 / 3) : s.tempo;
    return out;
  }
  // the harmony a layer is playing now: a root, the chord's notes and the scale's, from its view (or its recent notes)
  function harmonyOf(e, v, recent) {
    if (!v) return null;
    let root = null, tones = null, scale = null, name = '';
    if (v.beatsL && v.idx !== undefined && !v.free) { const c = v.beatsL[v.idx]; root = c.root; tones = c.tones.map(x => (c.root + x) % 12); scale = c.scale.map(x => (c.root + x) % 12); name = c.sym; }
    else {
      const key = String(v.key || v.mode || '').replace(/\s+/g, ' ').trim(), m = key.match(/^([A-G][♭♯b#]?)\s*(\w+)?/);
      if (m && pcOf(m[1]) !== undefined) { root = pcOf(m[1]); const sc = SCALES[(m[2] || 'major').toLowerCase()] || SCALES.major; scale = sc.map(x => (root + x) % 12); name = NAME[root] + ' ' + (m[2] || 'major'); }
      if (Array.isArray(v.chord) && v.chord.length) { tones = [...new Set(v.chord.map(x => ((x % 12) + 12) % 12))]; if (root === null) root = tones[0]; }
      if (v.piece === 'inc') { root = 0; scale = SCALES.major; tones = [0, 4, 7]; name = 'C major'; }
    }
    if (!scale && recent) {                                 // nothing named: the pitch classes it has been playing
      const w = new Array(12).fill(0); for (const [m, wt] of recent) w[((m % 12) + 12) % 12] += wt;
      const order = w.map((x, i) => [x, i]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]);
      if (order.length >= 3) { scale = order.slice(0, 7).map(x => x[1]); tones = tones || order.slice(0, 3).map(x => x[1]); root = root ?? order[0][1]; name = name || 'by ear: ' + NAME[root]; }
    }
    if (!scale) return null;
    if (!tones) tones = [root, (root + scale[2] - scale[0] + 12) % 12, (root + 7) % 12].filter(x => scale.includes(x));
    return { root, tones, scale, name: name || NAME[root] };
  }
  const nearestPc = (m, pcs) => { for (const d of [0, -1, 1, -2, 2, -3, 3]) if (pcs.includes((((m + d) % 12) + 12) % 12)) return m + d; return m; };

  class MixScore {
    constructor(seed) {
      this.seed = seed; this.step = 0; this.ctl = {}; this.L = new Array(NL).fill(null); this.recent = []; this.fit = new Array(NL).fill(0); this.count = new Array(NL).fill(0);
    }
    stepSec() { return 15 / Math.max(40, this.ctl.tempo || 110); }
    advance() {
      const c = this.ctl, notes = [], views = [];
      // the layers: start an engine when one is chosen; feed it its settings; step it on its own unit of the clock
      for (let k = 1; k <= NL; k++) {
        const e = c['L' + k], cur = this.L[k - 1];
        if (!e || e === 'none' || !ENG[e]) { this.L[k - 1] = null; views.push(null); continue; }
        if (!cur || cur.e !== e) this.L[k - 1] = { e, score: new window[ENG[e].cls](this.seed + 7919 * k + 131 * KEYS.indexOf(e)), view: null, out: [] };
        const Ly = this.L[k - 1], ratio = 4 / (ENG[e].spb || 4), S = Ly.score;
        Object.assign(S.ctl, layerSettings(c, k, e)); delete S.ctl.vol; delete S.ctl.oct; delete S.ctl.lead; delete S.ctl.seed;
        Ly.out = [];
        if (!ENG[e].spb) {                        // the classical engines: their own step (a sixteenth, a triplet eighth…) read from the piece
          const inc = (S.P ? S.P.sub : 4) / 4, a0 = Ly.acc || 0; Ly.acc = a0 + inc;
          for (let j = Math.ceil(a0 - 1e-9); j < a0 + inc - 1e-9; j++) {
            const r = S.advance(); Ly.view = r.view;
            for (const n of r.notes) { const x = n.slice(0, 8); x[2] = n[2] / inc; x[5] = (j - a0) / inc + (n[5] || 0) / inc; Ly.out.push(x); }
          }
        } else if (this.step % ratio === 0) {
          const r = S.advance(); Ly.view = r.view;
          for (const n of r.notes) { const x = n.slice(0, 8); x[2] = n[2] * ratio; x[5] = (n[5] || 0) * ratio; Ly.out.push(x); }
        }
        views.push({ e, label: ENG[e].label, view: Ly.view });
      }
      // the harmony everyone follows
      const lead = c.harmony && c.harmony !== 'free' ? +c.harmony.slice(1) : 0, LL = lead && this.L[lead - 1];
      if (LL) for (const n of LL.out) if (!isDrum(n[0])) this.recent.push([this.step, n[1], n[2] * n[3]]);
      while (this.recent.length && this.recent[0][0] < this.step - 64) this.recent.shift();
      const H = LL ? harmonyOf(LL.e, LL.view, this.recent.map(x => [x[1], x[2]])) : null;
      // the notes: each layer's chosen roles, bent to the harmony, at the layer's level
      for (let k = 1; k <= NL; k++) {
        const Ly = this.L[k - 1]; if (!Ly) continue;
        const gain = (c[`L${k}.gain`] ?? 100) / 100, follow = c[`L${k}.follow`] !== false && H && k !== lead;
        for (const n of Ly.out) {
          const role = roleOf(Ly.e, n); if (!c[`L${k}.r.${role}`]) continue;
          const x = n.slice(); x[3] = Math.min(1, n[3] * gain); if (x[3] < 0.02) continue;
          if (follow && role !== 'drums') {
            const strong = (x[5] % 4 === 0) && x[2] >= 2, pcs = strong || role === 'bass' && (x[5] % 4 === 0) ? H.tones : H.scale, m = nearestPc(x[1], pcs);
            if (m !== x[1]) { this.fit[k - 1]++; const R = I()[x[0]].range; x[1] = m < R[0] ? m + 12 : m > R[1] ? m - 12 : m; }
            this.count[k - 1]++;
          }
          x[8] = k; notes.push(x);
        }
      }
      this.step++;
      return { step: this.step - 1, notes, view: { meter: 4, beatInBar: (this.step - 1) % 16 === 0 ? 0 : (this.step - 1) % 4 === 0 ? ((this.step - 1) % 16) / 4 : -1, beat: (this.step - 1) % 16 === 0 ? 0 : -1, layers: views, harmony: H ? { name: H.name, root: H.root, tones: H.tones, scale: H.scale, from: lead } : null, fit: this.fit.slice(), count: this.count.slice() } };
    }
  }

  // ── the picture: each layer's own picture, side by side, and the harmony they share ──
  const tlCache = Array.from({ length: NL }, () => ({ n: 0, arr: [], first: null }));
  function layerTimeline(tl, k) {
    const C = tlCache[k - 1]; if (tl.length < C.n || (tl.length && tl[0] !== C.first)) { C.n = 0; C.arr = []; C.first = tl[0] || null; }
    for (; C.n < tl.length; C.n++) { const e = tl[C.n], lv = e.view.layers[k - 1]; C.arr.push({ t: e.t, d: e.d, view: lv ? lv.view : null, e: lv ? lv.e : null, notes: e.notes.filter(n => n[8] === k) }); }
    return C.arr;
  }
  function draw(cx, W, H, s) {
    cx.fillStyle = '#06070a'; cx.fillRect(0, 0, W, H);
    const sc = W / 1000, v = s.at && s.at.view, set = s.settings, act = [];
    for (let k = 1; k <= NL; k++) if (set['L' + k] && set['L' + k] !== 'none') act.push(k);
    if (!v) { cx.fillStyle = 'rgba(255,255,255,.6)'; cx.font = `${Math.round(18 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'center'; cx.fillText('Press Play', W / 2, H / 2); cx.font = `${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(act.map(k => ENG[set['L' + k]].label).join('  +  '), W / 2, H / 2 + 28 * sc); return; }
    const n = act.length, cols = n <= 1 ? 1 : 2, rows = Math.ceil(n / cols), pw = W / cols, ph = (H - 26 * sc) / rows;
    act.forEach((k, i) => {
      const e = set['L' + k], x0 = (i % cols) * pw, y0 = Math.floor(i / cols) * ph, C = cfgOf(e), tl = layerTimeline(s.timeline, k);
      let j = tl.length - 1; while (j > 0 && (tl[j].t > s.now || !tl[j].view)) j--;
      const at = tl[j] && tl[j].view && tl[j].e === e ? tl[j] : null;
      cx.save(); cx.beginPath(); cx.rect(x0, y0, pw, ph); cx.clip(); cx.translate(x0, y0);
      try { C.draw(cx, pw, ph, { now: s.now, at, timeline: tl, settings: layerSettings(set, k, e), playing: s.playing, dpr: s.dpr, kit: s.kit }); } catch (er) { /* a picture that needs its own page */ }
      cx.restore();
      cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillRect(x0 + 8 * sc, y0 + ph - 30 * sc, 190 * sc, 22 * sc); cx.fillStyle = '#fff'; cx.font = `600 ${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'left'; cx.textBaseline = 'middle';
      cx.fillText(`${k} · ${ENG[e].label}${set.harmony === 'L' + k ? ' · leads the harmony' : ''}`, x0 + 14 * sc, y0 + ph - 19 * sc);
      cx.strokeStyle = 'rgba(255,255,255,.18)'; cx.lineWidth = 1; cx.strokeRect(x0 + 0.5, y0 + 0.5, pw - 1, ph - 1);
    });
    cx.fillStyle = '#0d1014'; cx.fillRect(0, H - 26 * sc, W, 26 * sc); cx.fillStyle = 'rgba(255,255,255,.8)'; cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.textAlign = 'left'; cx.textBaseline = 'middle';
    cx.fillText(v.harmony ? `Harmony from layer ${v.harmony.from}: ${v.harmony.name} · chord ${v.harmony.tones.map(p => NAME[p]).join(' ')} · scale ${v.harmony.scale.map(p => NAME[p]).join(' ')}` : 'Harmony: free (each layer in its own key)', 12 * sc, H - 13 * sc);
  }

  // ── the controls: master, then each layer's engine, roles, level and its own controls ──
  const engOpts = [['none', '— none —'], ...KEYS.map(e => [e, `${ENG[e].artist} (${ENG[e].label})`])];
  const controls = [
    { type: 'range', key: 'tempo', label: 'Tempo', min: 50, max: 200, fmt: x => x + ' BPM', info: 'The one clock every layer plays to, in beats per minute. Each engine steps on its own unit of it (the jazz and AlgoHead engines a beat, AlgoRiley an eighth note, AlgoKraft, AlgoReich and AlgoEno a sixteenth), so all of them lock to the same beat and bar.' },
    { type: 'select', key: 'harmony', label: 'Harmony from', options: [['L1', 'Layer 1'], ['L2', 'Layer 2'], ['L3', 'Layer 3'], ['L4', 'Layer 4'], ['free', 'Free (no bending)']], info: 'Which layer leads the harmony. Its chord and scale are read every step (from its chord chart, its key and mode, or, for an engine that names neither, from the notes it has just played), and the other layers bend their notes to them: notes on the beat move to the nearest note of the chord, the rest to the nearest note of the scale. Free leaves every layer in its own key.' },
  ];
  const defaults = { tempo: 112, harmony: 'L1', ens: [], vol: {}, L1: 'kraft', L2: 'miles', L3: 'none', L4: 'none' };
  const linked = {};
  const unpre = (s, k, e) => layerSettings(s, k, e);
  for (let k = 1; k <= NL; k++) {
    const on = s => s['L' + k] && s['L' + k] !== 'none';
    controls.push({ type: 'select', key: 'L' + k, label: 'Layer ' + k, options: k === 1 ? engOpts.slice(1) : engOpts, info: `The engine this layer runs: any of the algo tabs (AlgoGlass is a separate instrument and does not mix). Its own controls appear below it. A new engine starts from its beginning at the next step.` });
    for (const r of ROLES) {
      controls.push({ type: 'check', key: `L${k}.r.${r}`, label: ROLE_LABEL[r], text: { drums: 'drums and percussion', bass: 'the bass line', harmony: 'chords, accompaniment, textures', lead: 'tunes, heads and solos' }[r], when: on,
        info: 'Which of this layer\'s parts play. Drums: its drums and percussion. Bass: its bass line. Harmony: everything that accompanies (chords, patterns, pads, textures). Lead: its tunes, heads, sung lines and solos. Give each role to one layer for a clean mash-up, or to several for a dense one.' });
      defaults[`L${k}.r.${r}`] = k === 1 ? r !== 'lead' : k === 2 ? r === 'lead' : true;
    }
    controls.push({ type: 'check', key: `L${k}.follow`, label: 'Fit', text: 'bend to the leading harmony', when: s => on(s) && s.harmony !== 'L' + k && s.harmony !== 'free', info: 'Bend this layer\'s notes to the chord and scale of the layer that leads the harmony (see "Harmony from"). Off, the layer keeps its own key: good for drums-only layers, or for deliberate clashes.' });
    defaults[`L${k}.follow`] = true;
    controls.push({ type: 'range', key: `L${k}.gain`, label: 'Level', min: 0, max: 150, fmt: x => x + '%', when: on, info: 'How loud this layer plays (its notes\' loudness, so it changes the tone too, as a player playing softer would). Scenes fade layers in and out with it.' });
    defaults[`L${k}.gain`] = 100;
  }
  // each engine's own controls, under each layer, shown when that layer runs it
  function addEngineControls() {
    for (let k = 1; k <= NL; k++) { const mine = []; for (const e of KEYS) {
      const C = cfgOf(e); if (!C) continue;
      for (const [key, val] of Object.entries(C.defaults)) if (key !== 'vol' && key !== 'ens') defaults[`L${k}.${e}.${key}`] = JSON.parse(JSON.stringify(val));
      for (const c of C.controls) {
        if (c.key === (TEMPO[e] || 'tempo')) continue;
        const pk = `L${k}.${e}.${c.key}`, x = Object.assign({}, c, { key: pk, when: s => s['L' + k] === e && (!c.when || c.when(unpre(s, k, e))) });
        if (c.show) x.show = s => c.show(unpre(s, k, e));
        mine.push(x);
      }
      for (const [key, fn] of Object.entries(C.linked || {})) linked[`L${k}.${e}.${key}`] = (v, s) => { const r = fn(v, unpre(s, k, e)) || {}, out = {}; for (const [k2, v2] of Object.entries(r)) if (k2 !== 'tempo' && k2 !== 'pace' && k2 !== 'ens') out[`L${k}.${e}.${k2}`] = v2; return out; };
    }
      controls.splice(controls.findIndex(c => c.key === `L${k}.gain`) + 1, 0, ...mine); }
    // the instruments: all the engines', each engine's default mix
    const insts = []; for (const e of KEYS) for (const n of cfgOf(e).instruments) if (!insts.includes(n)) insts.push(n);
    for (const e of KEYS) for (const [n, v] of Object.entries(cfgOf(e).defaults.vol || {})) if (defaults.vol[n] === undefined) defaults.vol[n] = v;
    defaults.ens = insts.slice();
    return insts;
  }
  const activeInst = s => { const out = new Set(); for (let k = 1; k <= NL; k++) { const e = s['L' + k]; if (e && e !== 'none' && ENG[e]) for (const n of cfgOf(e).instruments) out.add(n); } return [...out]; };
  // scenes and recipes: whole combinations, recalled at once or crossfaded over bars
  const RECIPES = {
    milesKraft: { label: 'Miles over Kraftwerk', s: { tempo: 120, harmony: 'L1', L1: 'kraft', L2: 'miles', L3: 'none', L4: 'none', 'L1.kraft.piece': 'tee', 'L2.miles.piece': 'modal', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': false, 'L2.r.lead': true } },
    tranReich: { label: 'Coltrane on Reich\'s phases', s: { tempo: 132, harmony: 'L2', L1: 'reich', L2: 'coltrane', L3: 'none', L4: 'none', 'L1.reich.piece': 'phase', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': true, 'L2.r.drums': true, 'L2.r.bass': true, 'L2.r.harmony': false, 'L2.r.lead': true, 'L2.coltrane.era': 'quartet', 'L2.coltrane.changes': 'modal' } },
    deadInC: { label: 'The Dead jam In C', s: { tempo: 116, harmony: 'L1', L1: 'riley', L2: 'head', L3: 'none', L4: 'none', 'L1.riley.piece': 'inc', 'L2.head.piece': 'jam', 'L1.r.drums': false, 'L1.r.bass': false, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': true, 'L2.r.bass': true, 'L2.r.harmony': false, 'L2.r.lead': true } },
    enoMiles: { label: 'Silent Way in an airport', s: { tempo: 90, harmony: 'L2', L1: 'eno', L2: 'miles', L3: 'none', L4: 'none', 'L1.eno.album': 'airports', 'L2.miles.piece': 'silentway', 'L1.r.drums': false, 'L1.r.bass': false, 'L1.r.harmony': true, 'L1.r.lead': true, 'L2.r.drums': true, 'L2.r.bass': true, 'L2.r.harmony': true, 'L2.r.lead': true } },
    neonSpace: { label: 'Neon Lights through Space', s: { tempo: 104, harmony: 'L1', L1: 'kraft', L2: 'head', L3: 'eno', L4: 'none', 'L1.kraft.piece': 'neon', 'L2.head.piece': 'drums', 'L3.eno.album': 'reflection', 'L1.r.drums': false, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': true, 'L2.r.drums': true, 'L2.r.bass': false, 'L2.r.harmony': false, 'L2.r.lead': false, 'L3.r.drums': false, 'L3.r.bass': false, 'L3.r.harmony': true, 'L3.r.lead': false } },
    fourWay: { label: 'All four: Head, Kraft, Coltrane, Eno', s: { tempo: 118, harmony: 'L1', L1: 'head', L2: 'kraft', L3: 'coltrane', L4: 'eno', 'L1.head.piece': 'jam', 'L2.kraft.piece': 'autobahn', 'L3.coltrane.era': 'early', 'L4.eno.album': 'thursday', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': true, 'L2.r.lead': false, 'L3.r.drums': false, 'L3.r.bass': false, 'L3.r.harmony': false, 'L3.r.lead': true, 'L4.r.drums': false, 'L4.r.bass': false, 'L4.r.harmony': true, 'L4.r.lead': true, 'L4.gain': 70 } },
    junkAutobahn: { label: 'Tom Waits\'s junkyard on the Autobahn', s: { tempo: 112, harmony: 'L1', L1: 'kraft', L2: 'waits', L3: 'none', L4: 'none', 'L1.kraft.piece': 'autobahn', 'L2.waits.period': 'late', 'L2.waits.late': 'junkyard', 'L1.r.drums': false, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': true, 'L2.r.bass': false, 'L2.r.harmony': false, 'L2.r.lead': true } },
    toyInC: { label: 'Toy piano In C', s: { tempo: 96, harmony: 'L1', L1: 'riley', L2: 'horse', L3: 'none', L4: 'none', 'L1.riley.piece': 'inc', 'L2.horse.play': 'lullaby', 'L2.horse.era': 'early', 'L1.r.drums': false, 'L1.r.bass': false, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': true, 'L2.r.bass': true, 'L2.r.harmony': true, 'L2.r.lead': true } },
    horseJunk: { label: 'Sparklehorse in the junkyard', s: { tempo: 140, harmony: 'L1', L1: 'horse', L2: 'waits', L3: 'none', L4: 'none', 'L1.horse.play': 'fuzz', 'L1.horse.era': 'early', 'L2.waits.period': 'late', 'L2.waits.late': 'junkyard', 'L1.r.drums': false, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': true, 'L2.r.drums': true, 'L2.r.bass': false, 'L2.r.harmony': false, 'L2.r.lead': false } },
    lullabyAirport: { label: 'A lullaby in an airport', s: { tempo: 78, harmony: 'L1', L1: 'eno', L2: 'horse', L3: 'none', L4: 'none', 'L1.eno.album': 'airports', 'L2.horse.play': 'lullaby', 'L2.horse.era': 'late', 'L1.r.drums': false, 'L1.r.bass': false, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': false, 'L2.r.bass': true, 'L2.r.harmony': true, 'L2.r.lead': true } },
    felaKraft: { label: 'Afrobeat on the Autobahn', s: { tempo: 112, harmony: 'L1', L1: 'fela', L2: 'kraft', L3: 'none', L4: 'none', 'L1.fela.era': 'africa70', 'L2.kraft.piece': 'autobahn', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': true, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': true, 'L2.r.lead': false } },
    felaMiles: { label: 'Fela and Miles, electric', s: { tempo: 108, harmony: 'L1', L1: 'fela', L2: 'miles', L3: 'none', L4: 'none', 'L1.fela.era': 'egypt80', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': false, 'L2.r.lead': true } },
    jujuInC: { label: 'Talking drum In C', s: { tempo: 118, harmony: 'L1', L1: 'riley', L2: 'kingsunny', L3: 'none', L4: 'none', 'L1.riley.piece': 'inc', 'L2.kingsunny.era': 'beats', 'L1.r.drums': false, 'L1.r.bass': false, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': true, 'L2.r.bass': true, 'L2.r.harmony': true, 'L2.r.lead': true } },
    lagosJuju: { label: 'Lagos night: Fela meets King Sunny', s: { tempo: 116, harmony: 'L2', L1: 'fela', L2: 'kingsunny', L3: 'none', L4: 'none', 'L1.fela.era': 'africa70', 'L2.kingsunny.era': 'beats', 'L1.r.drums': true, 'L1.r.bass': false, 'L1.r.harmony': false, 'L1.r.lead': true, 'L2.r.drums': false, 'L2.r.bass': true, 'L2.r.harmony': true, 'L2.r.lead': true } },
    knotPhase: { label: 'Knots over phases: Beefheart meets Reich', s: { tempo: 120, harmony: 'L2', L1: 'reich', L2: 'beefheart', L3: 'none', L4: 'none', 'L2.beefheart.era': 'trout', 'L2.beefheart.knots': 85, 'L1.r.drums': false, 'L1.r.bass': false, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': true, 'L2.r.bass': true, 'L2.r.harmony': true, 'L2.r.lead': true } },
    junkMagic: { label: 'Junkyard blues: Waits and the Magic Band', s: { tempo: 116, harmony: 'L2', L1: 'waits', L2: 'beefheart', L3: 'none', L4: 'none', 'L1.waits.period': 'late', 'L1.waits.late': 'junkyard', 'L2.beefheart.era': 'safe', 'L1.r.drums': true, 'L1.r.bass': false, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': false, 'L2.r.bass': true, 'L2.r.harmony': true, 'L2.r.lead': true } },
    radarAutobahn: { label: 'Radar Station on the Autobahn', s: { tempo: 124, harmony: 'L2', L1: 'kraft', L2: 'beefheart', L3: 'none', L4: 'none', 'L2.beefheart.era': 'radar', 'L1.r.drums': true, 'L1.r.bass': false, 'L1.r.harmony': false, 'L1.r.lead': false, 'L2.r.drums': false, 'L2.r.bass': true, 'L2.r.harmony': true, 'L2.r.lead': true } },
    velvetDrone: { label: 'Eternal music: the Velvets\' drone under Riley', s: { tempo: 120, harmony: 'L2', L1: 'riley', L2: 'velvet', L3: 'none', L4: 'none', 'L1.riley.piece': 'inc', 'L2.velvet.era': 'banana', 'L2.velvet.piece': 'drone', 'L1.r.drums': false, 'L1.r.bass': false, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': true, 'L2.r.bass': true, 'L2.r.harmony': true, 'L2.r.lead': true } },
    whiteHeatKraft: { label: 'White heat on the Autobahn', s: { tempo: 138, harmony: 'L2', L1: 'kraft', L2: 'velvet', L3: 'none', L4: 'none', 'L2.velvet.era': 'heat', 'L2.velvet.piece': 'jam', 'L1.r.drums': true, 'L1.r.bass': false, 'L1.r.harmony': false, 'L1.r.lead': false, 'L2.r.drums': false, 'L2.r.bass': true, 'L2.r.harmony': true, 'L2.r.lead': true } },
    velvetHorse: { label: 'Pale toys: the Velvets\' ballads with Sparklehorse', s: { tempo: 76, harmony: 'L1', L1: 'velvet', L2: 'horse', L3: 'none', L4: 'none', 'L1.velvet.era': 'third', 'L1.velvet.piece': 'ballad', 'L2.horse.play': 'lullaby', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': true, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': true, 'L2.r.lead': false } },
    bachPhase: { label: 'A fugue under Reich\'s pulses', s: { tempo: 76, harmony: 'L1', L1: 'bach', L2: 'reich', L3: 'none', L4: 'none', 'L1.bach.piece': 'fugue', 'L1.bach.forces': 'organ', 'L1.r.drums': false, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': true, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': true, 'L2.r.lead': false } },
    satieEno: { label: 'Furniture for airports: Satie and Eno', s: { tempo: 80, harmony: 'L1', L1: 'satie', L2: 'eno', L3: 'none', L4: 'none', 'L1.satie.piece': 'gymnopedie', 'L1.r.drums': false, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': true, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': true, 'L2.r.lead': false } },
    riteKraft: { label: 'Rite of the machines: Stravinsky and Kraftwerk', s: { tempo: 112, harmony: 'L1', L1: 'stravinsky', L2: 'kraft', L3: 'none', L4: 'none', 'L1.stravinsky.piece': 'rite', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': true, 'L2.r.drums': true, 'L2.r.bass': false, 'L2.r.harmony': false, 'L2.r.lead': false } },
    partGlassless: { label: 'Bells and drones: Pärt and the Velvets', s: { tempo: 84, harmony: 'L1', L1: 'part', L2: 'velvet', L3: 'none', L4: 'none', 'L1.part.piece': 'canon', 'L2.velvet.piece': 'drone', 'L1.r.drums': false, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': true, 'L2.r.drums': true, 'L2.r.bass': false, 'L2.r.harmony': true, 'L2.r.lead': false } },
    chopinMiles: { label: 'A nocturne with Miles at the door', s: { tempo: 60, harmony: 'L1', L1: 'chopin', L2: 'miles', L3: 'none', L4: 'none', 'L1.chopin.piece': 'nocturne', 'L1.r.drums': false, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': true, 'L2.r.bass': false, 'L2.r.harmony': false, 'L2.r.lead': true } },
    canKraft: { label: 'Motorik meeting: Can and Kraftwerk', s: { tempo: 116, harmony: 'L1', L1: 'can', L2: 'kraft', L3: 'none', L4: 'none', 'L1.can.piece': 'groove', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': false, 'L2.r.lead': true } },
    remainLagos: { label: 'Remain in Lagos: Talking Heads and Fela', s: { tempo: 112, harmony: 'L1', L1: 'talkingheads', L2: 'fela', L3: 'none', L4: 'none', 'L1.talkingheads.piece': 'remain', 'L1.r.drums': true, 'L1.r.bass': false, 'L1.r.harmony': true, 'L1.r.lead': true, 'L2.r.drums': false, 'L2.r.bass': true, 'L2.r.harmony': false, 'L2.r.lead': false } },
    threnodyKidA: { label: 'Kid A over a threnody: Radiohead and Penderecki', s: { tempo: 110, harmony: 'L1', L1: 'radiohead', L2: 'penderecki', L3: 'none', L4: 'none', 'L1.radiohead.piece': 'kida', 'L2.penderecki.piece': 'threnody', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': false, 'L1.r.lead': true, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': true, 'L2.r.lead': false } },
    warpTwins: { label: 'Warp night: Autechre beats under Aphex tunes', s: { tempo: 104, harmony: 'L2', L1: 'autechre', L2: 'aphex', L3: 'none', L4: 'none', 'L1.autechre.piece': 'confield', 'L2.aphex.piece': 'ambient', 'L1.r.drums': true, 'L1.r.bass': false, 'L1.r.harmony': false, 'L1.r.lead': false, 'L2.r.drums': false, 'L2.r.bass': true, 'L2.r.harmony': true, 'L2.r.lead': true } },
    mingusTrane: { label: 'Mingus walks, Coltrane blows', s: { tempo: 150, harmony: 'L1', L1: 'mingus', L2: 'coltrane', L3: 'none', L4: 'none', 'L1.mingus.piece': 'fight', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': false, 'L1.r.lead': false, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': true, 'L2.r.lead': true } },
    horseHeat: { label: 'Crazy Horse in white heat: Neil Young and the Velvets', s: { tempo: 76, harmony: 'L1', L1: 'neilyoung', L2: 'velvet', L3: 'none', L4: 'none', 'L1.neilyoung.piece': 'horse', 'L2.velvet.piece': 'drone', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': false, 'L1.r.lead': true, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': true, 'L2.r.lead': false } },
    jangleSummit: { label: 'Jangle summit: R.E.M. and the Smiths', s: { tempo: 132, harmony: 'L1', L1: 'rem', L2: 'smiths', L3: 'none', L4: 'none', 'L1.rem.piece': 'jangle', 'L2.smiths.piece': 'jangle', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': true, 'L2.r.lead': true } },
    cbgbBoston: { label: 'CBGB to Boston: the Pixies with a Verlaine solo', s: { tempo: 140, harmony: 'L1', L1: 'pixies', L2: 'television', L3: 'none', L4: 'none', 'L1.pixies.piece': 'surf', 'L2.television.piece': 'epic', 'L1.r.drums': true, 'L1.r.bass': true, 'L1.r.harmony': true, 'L1.r.lead': false, 'L2.r.drums': false, 'L2.r.bass': false, 'L2.r.harmony': false, 'L2.r.lead': true } },
  };
  window.MixStroll = { ENG, RECIPES, ROLES, harmonyOf, roleOf, layerSettings, MixScore };

  window.addEventListener('DOMContentLoaded', () => {
    const insts = addEngineControls();
    window.Proc.start({
      name: 'mixstroll', Score: MixScore, seed: 2026, instruments: insts,
      lead: { parts: [...new Set(KEYS.flatMap(e => (cfgOf(e).lead && cfgOf(e).lead.parts) || []))], note: 'each layer\'s tune, head, theme or sung line' },
      defaults, controls, linked,
      instFilter: s => activeInst(s),
      onControl(key, value, kit, settings) {
        if (!kit || this._busy) return; this._busy = true;
        try {
          for (let k = 1; k <= NL; k++) { const e = settings['L' + k]; if (!e || e === 'none' || !ENG[e]) continue; const C = cfgOf(e), ls = layerSettings(settings, k, e); if (C.onControl) for (const kk of Object.keys(C.defaults)) C.onControl.call(C, kk, ls[kk], kit, ls);
            const need = C.instruments.filter(n => settings.ens.includes(n) && !kit.asked.has(n)); if (need.length) { kit.loading.want.push(...need); kit.load(need); } }
        } finally { this._busy = false; }
      },
      onStep: (r, t, d, kit) => { if (window.VoiceStudio) window.VoiceStudio.onStep(r, t, d, kit); },
      describe: s => { const act = []; for (let k = 1; k <= NL; k++) if (s['L' + k] && s['L' + k] !== 'none') act.push(`${ENG[s['L' + k]].label} (${ROLES.filter(r => s[`L${k}.r.${r}`]).map(r => ROLE_LABEL[r].toLowerCase()).join(', ') || 'silent'})`); return act.join(' + ') + (s.harmony === 'free' ? ', each in its own key.' : `, in the harmony of layer ${s.harmony.slice(1)}.`); },
      draw,
    });
    buildUI();
  });

  // ── the page around the core: layer headings, recipes, scenes ──
  function buildUI() {
    const P = window.ProcPlayer, host = document.getElementById('pr-controls'); if (!P || !host) return;
    // headings before each layer's controls
    for (let k = 1; k <= NL; k++) { const row = host.querySelector(`[data-key="L${k}"]`); if (!row) continue; const h = document.createElement('h4'); h.className = 'mx-layer'; h.dataset.layer = k; h.textContent = 'Layer ' + k; row.before(h); }
    host.querySelectorAll('.ag-row').forEach(r => { const m = (r.dataset.key || '').match(/^L(\d)/); if (m) r.classList.add('mx-l' + m[1]); });
    // the artist picker: one dropdown per layer, at the top, kept in step with the settings (scenes change them too)
    const grid = document.querySelector('.ag-grid'), pick = document.createElement('section'); pick.className = 'ag-card'; pick.id = 'mx-artists';
    pick.innerHTML = `<h3>Artists</h3><div class="mx-pickrow">${[1, 2, 3, 4].map(k => `<label class="mx-pick mx-l${k}"><span>Layer ${k}</span><select class="pr-sel" data-layer="${k}">${(k === 1 ? engOpts.slice(1) : engOpts).map(([v, l]) => `<option value="${v}">${v === 'none' ? '— none —' : ENG[v].artist}</option>`).join('')}</select><em data-roles="${k}"></em></label>`).join('')}
      <label class="mx-pick"><span>Harmony from</span><select class="pr-sel" id="mx-harm"><option value="L1">Layer 1</option><option value="L2">Layer 2</option><option value="L3">Layer 3</option><option value="L4">Layer 4</option><option value="free">Free</option></select><em></em></label></div>
      <p class="ag-read" style="font-size:12px;margin:8px 0 0">Pick an artist for each layer; set what each plays (drums, bass, harmony, lead) and its own options under Process. Or start from a mash-up below.</p>`;
    grid.before(pick);
    pick.querySelectorAll('select[data-layer]').forEach(sel => sel.addEventListener('change', () => P.change('L' + sel.dataset.layer, sel.value)));
    pick.querySelector('#mx-harm').addEventListener('change', e => P.change('harmony', e.target.value));
    const syncPick = () => { const s = P.settings(); pick.querySelectorAll('select[data-layer]').forEach(sel => { const k = sel.dataset.layer; if (document.activeElement !== sel) sel.value = s['L' + k] || 'none'; const on = s['L' + k] && s['L' + k] !== 'none'; pick.querySelector(`[data-roles="${k}"]`).textContent = on ? ROLES.filter(r => s[`L${k}.r.${r}`]).map(r => ROLE_LABEL[r].toLowerCase()).join(' · ') || 'silent' : ''; });
      const h = pick.querySelector('#mx-harm'); if (document.activeElement !== h) h.value = s.harmony; };
    syncPick(); setInterval(syncPick, 400);
    if (window.OedioExplain) window.OedioExplain.add(pick.querySelector('h3'), 'Choose an artist for each of up to four layers: each runs that artist\'s engine (the same as its own tab), all on one clock. Under each picker, the parts that layer plays; change them, and the artist\'s own options, in the Process card. "Harmony from" chooses the layer whose chords and scale the others bend to.', { label: 'Artists' });
    // the scenes card
    const card = document.createElement('section'); card.className = 'ag-card'; card.id = 'mx-scenes';
    card.innerHTML = `<h3>Mash-ups and scenes</h3>
      <div class="ag-row"><span class="ag-read" style="width:96px">Try</span><select class="pr-sel" id="mx-recipe"><option value="">Choose a mash-up…</option>${Object.entries(RECIPES).map(([k, r]) => `<option value="${k}">${r.label}</option>`).join('')}</select></div>
      <div class="ag-row"><span class="ag-read" style="width:96px">Crossfade</span><span class="ag-seg" id="mx-fade">${[0, 2, 4, 8, 16].map(n => `<label><input type="radio" name="mx-fade" value="${n}"${n === 4 ? ' checked' : ''}>${n ? n + ' bars' : 'cut'}</label>`).join('')}</span></div>
      <div class="ag-row mx-scenes">${['A', 'B', 'C', 'D'].map(x => `<div class="mx-scene"><button class="btn tonal" data-go="${x}" type="button" disabled>Scene ${x}</button><button class="btn text" data-save="${x}" type="button">Save</button></div>`).join('')}</div>
      <p class="ag-read" id="mx-scene-msg" style="font-size:12px"></p>`;
    grid.prepend(card);
    const SKEY = 'mixstroll.scenes', scenes = (() => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } })();
    const refresh = () => card.querySelectorAll('[data-go]').forEach(b => { b.disabled = !scenes[b.dataset.go]; });
    refresh();
    const snap = () => { const s = P.settings(), o = {}; for (const [k, v] of Object.entries(s)) if (!['vol', 'oct', 'seed', 'lead'].includes(k)) o[k] = JSON.parse(JSON.stringify(v)); return o; };
    card.querySelectorAll('[data-save]').forEach(b => b.addEventListener('click', () => { scenes[b.dataset.save] = snap(); try { localStorage.setItem(SKEY, JSON.stringify(scenes)); } catch (e) { } refresh(); msg(`Scene ${b.dataset.save} saved.`); }));
    card.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(scenes[b.dataset.go], 'Scene ' + b.dataset.go)));
    card.querySelector('#mx-recipe').addEventListener('change', e => { const r = RECIPES[e.target.value]; if (r) go(r.s, r.label); e.target.value = ''; });
    function msg(t) { card.querySelector('#mx-scene-msg').textContent = t; }
    let fadeTimer = null;
    // go to a scene: a cut, or a crossfade over some bars. Every change goes through the core, so it is logged at the step
    // it took effect and a saved session replays the fade exactly.
    function go(target, name) {
      if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
      const s = P.settings(), bars = +card.querySelector('input[name=mx-fade]:checked').value, diff = Object.entries(target).filter(([k, v]) => JSON.stringify(s[k]) !== JSON.stringify(v));
      const layerSwap = k => target['L' + k] !== undefined && target['L' + k] !== s['L' + k];
      if (!bars || !P.playing) { for (const [k, v] of diff) P.change(k, v); msg(`${name}: ${diff.length} change${diff.length === 1 ? '' : 's'}.`); return; }
      // fade: layers changing engine fade out, switch at the middle and fade back in; the others glide to their new level
      const steps = bars * 16, start = P.score.step, g0 = {}, g1 = {}, n = 8;
      for (let k = 1; k <= NL; k++) { g0[k] = s[`L${k}.gain`] ?? 100; g1[k] = target[`L${k}.gain`] ?? g0[k]; }
      let stage = 0, switched = false;
      msg(`${name}: crossfading over ${bars} bars…`);
      fadeTimer = setInterval(() => {
        const at = P.score.step - start, want = Math.min(n, Math.floor(at / (steps / n)) + 1); if (!P.playing) return;
        while (stage < want) {
          stage++; const f = stage / n;
          if (!switched && f >= 0.5) { switched = true; for (const [k, v] of diff) if (!/^L\d\.gain$/.test(k)) P.change(k, v); }
          for (let k = 1; k <= NL; k++) {
            let g; if (layerSwap(k)) g = f < 0.5 ? g0[k] * (1 - f * 2) : g1[k] * (f * 2 - 1); else g = g0[k] + (g1[k] - g0[k]) * f;
            g = Math.round(g); if (g !== P.settings()[`L${k}.gain`]) P.change(`L${k}.gain`, g);
          }
        }
        if (stage >= n) { clearInterval(fadeTimer); fadeTimer = null; msg(`${name}: done.`); }
      }, 60);
    }
    if (window.OedioExplain) {
      window.OedioExplain.add(card.querySelector('h3'), 'Mash-ups are ready-made combinations to start from. A scene is a whole combination you save (the layers, their engines and settings, roles, levels, the harmony and the tempo) to come back to. Recalling one cuts to it, or crossfades over the bars you choose: layers changing engine fade out, switch at the middle and fade back in; the rest glide to their new levels. Scenes are kept in this browser; the fades are logged like any change, so a saved session replays them exactly.', { label: 'Mash-ups and scenes' });
    }
  }
})();
