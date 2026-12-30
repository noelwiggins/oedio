/* Scenes: a picture of the music instead of its notes. The stage switches between Notes (the score going by) and Picture.
   Kraftwerk, Eno, Fela and a few others have pictures of their own in their engines; everyone else gets one of the scenes
   here, chosen for the idea behind their music and tinted with their colour. Nothing is animated for its own sake: every
   mark is a note that was played, placed by its pitch, sized by its strength and gone when it has faded.
   A scene is a function of G: { cx, W, H, S (short side), now, beat, notes(back) → [{ a: age s, m, L, v, k, q, r }], pal, v: view,
   h(i): a fixed random number for this artist }. k is drum | bass | mid | top. Scenes keep no state, so any size, seek or
   replay draws the same picture. window.Scenes = { has(name), draw(cx, W, H, s, name, INSTRUMENTS), roll(...) }. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;
  const hash = x => { x = Math.imul(x ^ x >>> 16, 0x45d9f3b); x = Math.imul(x ^ x >>> 16, 0x45d9f3b); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
  const str = s => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };
  const hsl = (h, s, l, a) => `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a === undefined ? 1 : a})`;
  const hueOf = hex => { const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, M = Math.max(r, g, b), d = M - Math.min(r, g, b); if (d < 0.06) return [40, 12]; const h = M === r ? (g - b) / d % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, clamp(d / M * 100, 45, 92)]; };

  // engine → [scene, colour, turn: how far the second colour sits from the first]
  const WHO = {
    algoriley: ['phase', '#ff8a3d', 40], algomiles: ['smoke', '#5b78d6', 24], algocoltrane: ['helix', '#7d5bd6', 150],
    algovivaldi: ['garden', '#e07b39', 70], algobach: ['nave', '#d9a441', 190], algomozart: ['mobile', '#c45c7a', 160], algobeethoven: ['ruled', '#d2523f', 30], algochopin: ['smoke', '#c9a96e', -40],
    algodebussy: ['tide', '#6fa3b8', 60], algosatie: ['mobile', '#8fa3b0', 30], algobartok: ['garden', '#4f9a5f', 80], algostravinsky: ['shards', '#e0452f', 45], algopart: ['tide', '#d9c7a0', 20],
    algomingus: ['shards', '#d9822b', 180], algopenderecki: ['ruled', '#c0392b', 0], algoneilyoung: ['strings', '#c4622f', 30], algocan: ['phase', '#e0a030', 180], algotelevision: ['strings', '#9fd0ff', 60],
    algotalkingheads: ['loom', '#e63b2e', 200], algorem: ['strings', '#d0744a', 100], algosmiths: ['strings', '#4fa6b8', 280], algoradiohead: ['haze', '#ff5a36', 200], algopixies: ['shards', '#e23b3b', 20],
    algoautechre: ['circuit', '#ff9f1c', 180], algoaphex: ['circuit', '#9f7aea', 120], algotyagaraja: ['mandala', '#e8a33d', 320], algodikshitar: ['mandala', '#d9674a', 60], algoshankar: ['mandala', '#e8a33d', 25],
    algoallauddin: ['mandala', '#5fae8b', 40], algovilayat: ['mandala', '#c77dd6', 40], algotansen: ['mandala', '#ff7b2e', 20], algobalamurali: ['mandala', '#4fb0c9', 60], algozakir: ['gongs', '#e8a33d', 330],
    algoshakti: ['helix', '#ffb347', 200], algocharanjit: ['city', '#ff4fa3', 60], algoilaiyaraaja: ['garden', '#e8a33d', 300], algordburman: ['kaleido', '#ff6ad5', 60], algorahman: ['kaleido', '#ffb000', 200], algonusrat: ['girih', '#ffcc33', 160], algosnatam: ['mandala', '#ffd27a', 220], algokrishnadas: ['girih', '#ff8a3d', 160], algojaiuttal: ['kaleido', '#7ee0a0', 120], algonirmalsingh: ['garden', '#f2b84b', 300],
    algostockhausen: ['stars', '#ff5f3a', 200], algocage: ['ink', '#c0392b', 0], algovarese: ['shards', '#ff5f3a', 190], algoschaeffer: ['tapeloop', '#c0392b', 40], algoschoenberg: ['ruled', '#c0392b', 210], algoxenakis: ['ruled', '#ff5f3a', 170],
    algoligeti: ['haze', '#89b4ff', 60], algomessiaen: ['garden', '#ff9de2', 200], algoives: ['kaleido', '#c0392b', 220], algoeldabh: ['girih', '#d4a017', 180], algocarlos: ['circuit', '#7cff9b', 60], algoderbyshire: ['phase', '#33ddff', 90],
    algooliveros: ['tide', '#9fb4ff', 40], algolamonte: ['phase', '#ff3cf0', 60], algosubotnick: ['circuit', '#ffb100', 220], algotakemitsu: ['tide', '#b23a48', 180], algoisangyun: ['ink', '#c0392b', 0], algoperotin: ['nave', '#d08a3e', 200],
    algomonteverdi: ['nave', '#c9793a', 330], algogesualdo: ['nave', '#a83a4a', 250], algohaydn: ['mobile', '#d98a4a', 180], algoberlioz: ['ruled', '#d0634a', 260], algowagner: ['haze', '#e0432f', 40], algoravel: ['garden', '#e0484f', 40],
    algoellington: ['deco', '#e9c46a', 190], algoparker: ['ribbon', '#f0b429', 200], algoarmstrong: ['deco', '#e08a3c', 330], algosunra: ['stars', '#ff7a00', 220], algoornette: ['ribbon', '#f0b429', 330], algomonk: ['mobile', '#d62828', 200],
    algogillespie: ['loom', '#ff4d00', 60], algomulatu: ['loom', '#f4a261', 160], algojobim: ['ribbon', '#e07a5f', 140], algopiazzolla: ['ribbon', '#e5264a', 30], algolespaul: ['strings', '#e07a55', 40], algojamesbrown: ['loom', '#ffb000', 330],
    algopfunk: ['kaleido', '#ff00c8', 120], algohendrix: ['strings', '#ff3b30', 270], algobeatles: ['kaleido', '#e63946', 60], algozappa: ['machine', '#ff9f1c', 180], algosabbath: ['slabs', '#a11212', 20], algombv: ['haze', '#ff6ec7', 40],
    algomeshuggah: ['slabs', '#00e5ff', 30], algotubby: ['echo', '#ffd700', 100], algoperry: ['echo', '#ff6b35', 90], algobombsquad: ['city', '#ff3a2a', 40], algodilla: ['city', '#e9a03b', 200], algoflylo: ['kaleido', '#b388ff', 160],
    algomadvillain: ['city', '#d64933', 30], algoshabazz: ['stars', '#ffd700', 260], algosophie: ['haze', '#ff00a8', 200], algomoroder: ['city', '#ff007f', 220], algoatkins: ['city', '#00b4d8', 80], algoantipop: ['circuit', '#39ff14', 100],
    algosupanggah: ['gongs', '#d4a017', 20], algoabdelwahab: ['girih', '#d4af37', 200], algoautomata: ['machine', '#7fe3c4', 200], algoopus: ['helix', '#ffd36e', 210], algolab: ['tide', '#c59bff', 60], algofolk: ['record', '#cdae84', 10],
    algomix: ['city', '#e8b931', 180],
  };

  // a soft light, kept as a small picture per colour: cheaper than a blur on every mark
  const lights = new Map();
  function light(col) { let c = lights.get(col); if (c) return c; if (lights.size > 80) lights.clear(); c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, col); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); lights.set(col, c); return c; }

  function make(cx, W, H, s, name, INST) {
    const w = WHO[name] || ['ribbon', '#e8b931', 160], [h0, sat] = hueOf(w[1]), sd = str(name), S = Math.min(W, H), at = s.at, v = at && at.view;
    const G = { cx, W, H, S, now: s.now, v, w, h0, sat, dpr: s.dpr || 1, h: i => hash(sd + i * 7919) };
    G.col = (k, l, a) => hsl(h0 + w[2] * k, sat, l === undefined ? 62 : l, a);                        // k: 0 the artist's colour … 1 its partner
    G.beat = at && at.d ? (((at.view && at.view.unit) || 4), s.now / (at.d * ((at.view && at.view.unit) || 4))) : s.now * 2;
    const kind = n => { const I = INST[n[0]] || {}; if (I.drum || ['kit', 'clap', 'fx', 'env'].includes(I.type)) return 'drum'; return n[1] < 48 ? 'bass' : n[1] < 67 ? 'mid' : 'top'; };
    G.notes = back => { const o = []; for (let i = s.timeline.length - 1; i >= 0; i--) { const e = s.timeline[i]; if (e.t > s.now + 0.02) continue; if (e.t < s.now - back - 1) break;
        for (const n of e.notes) { const t = e.t + (n[5] || 0) * e.d, a = s.now - t; if (a < 0 || a > back) continue; o.push({ a, t, m: n[1], L: Math.max(0.08, n[2] * e.d), v: clamp(n[3] || 0.5, 0.15, 1), k: kind(n), i: n[0], q: ((n[1] % 12) + 12) % 12, r: hash(Math.round(t * 997) + n[1] * 131) }); } }
      if (o.length && o.every(n => n.k === 'drum')) for (const n of o) { n.m = 40 + ((n.m * 7) % 48); n.q = n.m % 12; n.k = n.m < 48 ? 'bass' : n.m < 67 ? 'mid' : 'top'; n.L = Math.max(n.L, 0.3); }   // percussion alone: the drums are the tune
      return o.reverse(); };
    G.x = m => clamp((m - 30) / 66, 0, 1);                                                             // where a pitch sits, low to high
    G.glow = (x, y, r, col, a) => { cx.globalAlpha = a; cx.drawImage(light(col), x - r, y - r, r * 2, r * 2); };
    G.back = (a, b) => { const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.fillStyle = g; cx.fillRect(0, 0, W, H); };
    G.fade = (n, life) => Math.pow(clamp(1 - n.a / life, 0, 1), 1.3) * (0.45 + 0.55 * n.v);
    return G;
  }

  const SC = {
    // notes curl up like smoke under one lamp: long notes leave long ribbons, the bass warms the floor, cymbals ring the light
    smoke(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0, 7), G.col(0.3, 13)); cx.globalCompositeOperation = 'lighter'; G.glow(W * 0.5, -H * 0.1, S * 1.1, G.col(0, 45), 0.35);
      for (const n of G.notes(7)) {
        if (n.k === 'drum') { if (n.a < 0.9) { cx.globalAlpha = 0.35 * (1 - n.a / 0.9) * n.v; cx.strokeStyle = G.col(0, 80); cx.lineWidth = S * 0.003; cx.beginPath(); cx.ellipse(W * 0.5, H * 0.03, S * (0.1 + n.a * 0.9), S * (0.03 + n.a * 0.28), 0, 0, Math.PI); cx.stroke(); } continue; }
        if (n.k === 'bass') { const f = G.fade(n, 1.6); G.glow(W * (0.1 + 0.8 * G.x(n.m * 1.7 - 8)), H * 1.02, S * 0.34, G.col(1, 45), 0.6 * f); continue; }
        const x0 = W * mix(0.1, 0.9, clamp((n.m - 50) / 40, 0, 1)), rise = Math.min(1, n.a / 6), f = G.fade(n, 7), N = 18, len = clamp(n.L * 0.34, 0.1, 0.5);
        cx.strokeStyle = G.col(n.m % 3 / 3, 72); cx.lineCap = 'round';
        for (const [wd, al] of [[0.075, 0.16], [0.03, 0.34], [0.009, 0.75]]) { cx.globalAlpha = al * f; cx.lineWidth = S * wd * (0.6 + rise * 1.6); cx.beginPath();
          for (let i = 0; i <= N; i++) { const u = i / N, y = H * (0.93 - rise * 0.85 + u * len), sw = Math.sin(u * 5 + n.r * 9 + now * 0.7) * S * 0.09 * rise + Math.sin(u * 11 + n.r * 20 - now) * S * 0.02 * rise; i ? cx.lineTo(x0 + sw, y) : cx.moveTo(x0 + sw, y); } cx.stroke(); }
      }
    },
    // the twelve notes on a turning circle of fifths, octaves outward; the line of the solo drawn between them
    helix(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0, 5), G.col(0.2, 11)); const X = W / 2, Y = H / 2, P = (q, m, back) => { const a = q * 7 % 12 / 12 * TAU - Math.PI / 2 + (now - back) * 0.09, r = S * mix(0.14, 0.48, G.x(m)); return [X + Math.cos(a) * r * 1.25, Y + Math.sin(a) * r]; };
      cx.globalCompositeOperation = 'lighter'; cx.lineWidth = S * 0.0015; cx.strokeStyle = G.col(0, 60); for (let i = 1; i < 6; i++) { cx.globalAlpha = 0.13; cx.beginPath(); cx.ellipse(X, Y, S * 0.096 * i * 1.25, S * 0.096 * i, 0, 0, TAU); cx.stroke(); }
      let p = null; for (const n of G.notes(6)) {
        if (n.k === 'drum') { if (n.a < 0.4) { cx.globalAlpha = 0.5 * (1 - n.a / 0.4) * n.v; cx.strokeStyle = G.col(1, 75); cx.lineWidth = S * 0.004; cx.beginPath(); cx.ellipse(X, Y, S * (0.05 + n.a) * 1.25, S * (0.05 + n.a), 0, 0, TAU); cx.stroke(); } continue; }
        const [x, y] = P(n.q, n.m, 0), f = G.fade(n, 6);
        if (n.k !== 'bass') { if (p && n.t - p.t < 1.2 && n.t > p.t) { const [u, w] = P(p.q, p.m, 0); cx.globalAlpha = 0.75 * f; cx.strokeStyle = G.col(n.q / 12, 68); cx.lineWidth = S * (0.002 + 0.007 * f); cx.beginPath(); cx.moveTo(u, w); cx.quadraticCurveTo(X, Y, x, y); cx.stroke(); } p = n; }
        G.glow(x, y, S * (0.05 + 0.09 * n.v) * (0.5 + 0.5 * f), G.col(n.q / 12, 60), f);
      }
    },
    // two fields of the same lines a little out of step: the shimmer between them is the piece
    phase(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0, 5), G.col(1, 9)); cx.globalCompositeOperation = 'lighter'; const ns = G.notes(3), E = new Float32Array(24); for (const n of ns) if (n.k !== 'drum') { const i = Math.floor(G.x(n.m) * 23); E[i] = Math.max(E[i], G.fade(n, 3)); }
      for (const [k, dx] of [[0, Math.sin(now * 0.11) * 0.13], [1, -Math.sin(now * 0.13 + 1) * 0.13]]) for (let i = 0; i < 24; i++) { const e = Math.max(E[i], i ? E[i - 1] * 0.5 : 0); cx.globalAlpha = 0.16 + 0.8 * e; cx.strokeStyle = G.col(k, 55 + 25 * e); cx.lineWidth = S * (0.003 + 0.016 * e); cx.beginPath(); cx.arc(W * (0.5 + dx), H * 0.5, S * (0.035 + i * 0.034) * (1 + 0.03 * e), 0, TAU); cx.stroke(); }
      for (const n of ns) if (n.k === 'drum' && n.a < 0.3) G.glow(W / 2, H / 2, S * 0.3, G.col(0.5, 70), 0.4 * n.v * (1 - n.a / 0.3));
    },
    // still water under a low light: each note a drop, its rings widening for as long as it would ring
    tide(G) {
      const { cx, W, H, S, now } = G, hz = H * 0.34; G.back(G.col(0, 12), G.col(0.4, 6)); cx.globalCompositeOperation = 'lighter'; G.glow(W * 0.5, hz, S * 0.75, G.col(0, 60), 0.45);
      cx.fillStyle = G.col(0.2, 8); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 0.55; cx.fillRect(0, hz, W, H - hz); cx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) { const u = (i + 1) / 16, y = hz + (H - hz) * u * u, w = S * (0.08 + 0.5 * u) * (1 + 0.25 * Math.sin(now * 0.8 + i * 1.7)); cx.globalAlpha = 0.16 * (1 - u * 0.6); cx.fillStyle = G.col(0, 75); cx.fillRect(W * 0.5 - w / 2 + Math.sin(now * 0.5 + i) * S * 0.02, y, w, S * 0.004 * (1 + 2 * u)); }
      for (const n of G.notes(8)) { if (n.k === 'drum') continue; const u = mix(0.95, 0.12, G.x(n.m)), y = hz + (H - hz) * u, x = W * (0.08 + 0.84 * n.r), f = G.fade(n, 8), z = 0.35 + 0.65 * u;
        if (n.a < 0.25) { cx.globalAlpha = 1 - n.a / 0.25; cx.fillStyle = G.col(0.5, 88); cx.fillRect(x - S * 0.002, y - S * 0.25 * (1 - n.a / 0.25), S * 0.004, S * 0.12); }
        G.glow(x, y, S * 0.09 * z * (0.5 + n.v), G.col(n.q / 12, 65), 0.8 * f * f);
        cx.strokeStyle = G.col(n.q / 12, 78); for (let j = 0; j < 3; j++) { const r = (n.a - j * 0.45) * S * 0.09 * z; if (r <= 0) continue; cx.globalAlpha = 0.6 * f / (1 + j); cx.lineWidth = S * 0.004 * z; cx.beginPath(); cx.ellipse(x, y, r, r * 0.3, 0, 0, TAU); cx.stroke(); } }
    },
    // each note plants a stem that grows, flowers and bends; pitch is height, the harmony chooses the petals
    garden(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0.5, 12), G.col(0, 7)); cx.globalCompositeOperation = 'lighter'; G.glow(W * 0.7, H * 0.2, S * 0.7, G.col(0.6, 50), 0.3); cx.lineCap = 'round';
      for (const n of G.notes(9)) { if (n.k === 'drum') { if (n.a < 1.4) { cx.globalAlpha = 0.8 * (1 - n.a / 1.4); cx.fillStyle = G.col(0.8, 85); for (let i = 0; i < 4; i++) { const u = hash(Math.floor(n.t * 97) + i * 31); cx.beginPath(); cx.arc(W * u + Math.sin(n.a * 3 + i) * S * 0.03, H * (0.95 - n.a * 0.4 * (0.5 + n.r)), S * 0.005, 0, TAU); cx.fill(); } } continue; }
        const gr = 1 - Math.exp(-n.a * 2.6), f = clamp((9 - n.a) / 3, 0, 1), x = W * (0.05 + 0.9 * n.r), h = H * mix(0.14, 0.84, G.x(n.m)) * gr, lean = Math.sin(now * 0.7 + n.r * 9) * S * 0.035 * gr + (n.r - 0.5) * S * 0.18, tx = x + lean, ty = H - h;
        cx.globalAlpha = 0.5 * f; cx.strokeStyle = hsl(G.h0 + 100, 35, 42); cx.lineWidth = S * 0.005; cx.beginPath(); cx.moveTo(x, H); cx.quadraticCurveTo(x, H - h * 0.6, tx, ty); cx.stroke();
        const P = 4 + n.q % 5, R = S * (0.022 + 0.045 * n.v) * clamp(n.a * 2.2, 0, 1) * (1 + 0.25 * Math.min(1, n.L)); cx.fillStyle = G.col(n.q / 12, 64); cx.globalAlpha = 0.6 * f;
        for (let i = 0; i < P; i++) { const a = i / P * TAU + n.r * 6 + now * 0.05; cx.beginPath(); cx.ellipse(tx + Math.cos(a) * R * 0.7, ty + Math.sin(a) * R * 0.7, R * 0.75, R * 0.34, a, 0, TAU); cx.fill(); }
        G.glow(tx, ty, R * 1.3, G.col(n.q / 12, 85), 0.8 * f); }
    },
    // counterpoint as architecture: a vault receding to one point; every voice lights its own rib and the light runs down the nave
    nave(G) {
      const { cx, W, H, S, now } = G, X = W / 2, Y = H * 0.56; G.back(G.col(0, 6), G.col(0.2, 10)); cx.globalCompositeOperation = 'lighter'; G.glow(X, Y - S * 0.08, S * 0.5, G.col(0, 60), 0.5);
      const arch = (z, col, al, lw) => { const w = W * 0.56 * z, h = H * 0.62 * z, y = Y + H * 0.46 * z; cx.globalAlpha = al; cx.strokeStyle = col; cx.lineWidth = lw; cx.beginPath(); cx.moveTo(X - w, y); cx.lineTo(X - w, Y - h * 0.35); cx.quadraticCurveTo(X - w, Y - h * 1.05, X, Y - h * 1.35); cx.quadraticCurveTo(X + w, Y - h * 1.05, X + w, Y - h * 0.35); cx.lineTo(X + w, y); cx.stroke(); };
      for (let i = 0; i < 9; i++) arch(Math.pow((i + 1) / 9, 1.9), G.col(0, 55), 0.22, S * 0.003 * (1 + i * 0.35));
      for (const n of G.notes(4)) { const f = G.fade(n, 4); if (n.k === 'drum') continue; const z = 0.08 + 0.92 * Math.pow(clamp(n.a / 4, 0, 1), 1.4), side = n.m % 2 ? 1 : -1, w = W * 0.56 * z, u = G.x(n.m), y = Y + H * 0.46 * z - (H * 0.46 + H * 0.62 * 0.35 + H * 0.4) * z * u, x = X + side * w * (u > 0.62 ? 1 - (u - 0.62) * 1.9 : 1);
        arch(z, G.col(n.k === 'bass' ? 1 : n.q / 14, 66), 0.32 * f, S * 0.011 * z); G.glow(x, y, S * (0.05 + 0.12 * z) * (0.5 + n.v), G.col(n.q / 12, 72), f); }
    },
    // straight lines that together make a curve: each note a taut thread from its own pitch to the next
    ruled(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0, 5), G.col(0.5, 8)); cx.globalCompositeOperation = 'lighter'; const ns = G.notes(8).filter(n => n.k !== 'drum'), Y = m => H * (0.92 - 0.84 * G.x(m)); let p = null;
      for (const n of ns) { const f = G.fade(n, 8), q = p || n, drift = n.a / 8, x0 = W * (0.06 + 0.5 * drift), x1 = W * (0.94 - 0.5 * drift * (n.k === 'bass' ? 0.2 : 1)); cx.globalAlpha = 0.75 * f; cx.strokeStyle = G.col(n.q / 12, 45 + 30 * n.v); cx.lineWidth = S * (0.0015 + 0.008 * n.v * f); cx.beginPath(); cx.moveTo(x0, Y(q.m)); cx.lineTo(x1, Y(108 - n.m + 12)); cx.moveTo(x0, H - Y(q.m)); cx.lineTo(x1, Y(n.m)); cx.stroke(); if (n.a < 0.5) { G.glow(x1, Y(n.m), S * 0.12 * n.v, G.col(n.q / 12, 70), 1 - n.a * 2); G.glow(x0, Y(q.m), S * 0.08 * n.v, G.col(1, 60), 1 - n.a * 2); } p = n; }
      for (const n of G.notes(0.35)) if (n.k === 'drum') { cx.globalAlpha = 0.1 * n.v * (1 - n.a / 0.35); cx.fillStyle = G.col(0, 60); cx.fillRect(0, 0, W, H); }
    },
    // blocks thrown against the beat: accents are planes that strike and splinter
    shards(G) {
      const { cx, W, H, S } = G; G.back(G.col(1, 88), G.col(1, 80)); for (const n of G.notes(3.2)) { const life = n.k === 'drum' ? 0.7 : 3.2; if (n.a > life) continue; const f = clamp(1 - n.a / life, 0, 1), x = W * (n.k === 'drum' ? n.r : mix(0.08, 0.92, hash(Math.floor(n.t * 40) + n.m))), y = H * (0.92 - 0.84 * G.x(n.m)), R = S * (n.k === 'drum' ? 0.09 : 0.07 + 0.2 * n.v * Math.min(1.4, 0.4 + n.L)) * (1 + 0.12 * (1 - f)), a = n.r * TAU + n.a * (n.r - 0.5) * 0.5;
        cx.globalAlpha = Math.min(1, f * 1.7) * 0.92; cx.fillStyle = n.k === 'drum' ? G.col(0, 12) : n.k === 'bass' ? G.col(1, 26) : G.col(n.q % 3 * 0.12, 38 + n.q * 2.6); const K = 3 + Math.floor(n.r * 3); cx.beginPath(); for (let i = 0; i < K; i++) { const b = a + i / K * TAU, r = R * (0.55 + 0.7 * hash(n.m * 17 + i + Math.floor(n.t * 9))); i ? cx.lineTo(x + Math.cos(b) * r * 1.4, y + Math.sin(b) * r) : cx.moveTo(x + Math.cos(b) * r * 1.4, y + Math.sin(b) * r); } cx.closePath(); cx.fill(); }
    },
    // shapes hung in balance; a note sets its own piece swinging and the rest answer
    mobile(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0.6, 90), G.col(0.6, 82)); const E = {}; for (const n of G.notes(3.5)) { const i = n.k === 'drum' ? 12 : n.q; const f = G.fade(n, 3.5); if (!E[i] || E[i].f < f) E[i] = { f, a: n.a, m: n.m }; }
      cx.lineCap = 'round'; let id = 0; const ink = G.col(0, 16), hang = (x, y, w, d) => { const swing = Math.sin(now * (0.5 + d * 0.2) + G.h(id) * 9) * 0.05, bx = x + Math.cos(swing) * w, by = Math.sin(swing) * w * 1.6; cx.globalAlpha = 0.8; cx.strokeStyle = ink; cx.lineWidth = S * 0.004; cx.beginPath(); cx.moveTo(x, y - S * 0.075); cx.lineTo(x, y); cx.moveTo(x - w, y - by); cx.quadraticCurveTo(x, y - S * 0.03, bx, y + by); cx.stroke(); leaf(x - w, y - by, d); d < 3 ? hang(x + w, y + by + S * 0.09, w * 0.66, d + 1) : leaf(x + w, y + by, d); };
      const leaf = (x, y, d) => { const i = id++ % 13, e = E[i], f = e ? e.f : 0, k = f * Math.sin((e ? e.a : 0) * 7) * 0.5, L = S * (0.07 + 0.05 * G.h(i)) , R = S * (0.035 + 0.05 * G.h(i + 40)) * (1 + 0.55 * f), x1 = x + Math.sin(k) * L, y1 = y + Math.cos(k) * L; cx.globalAlpha = 0.8; cx.strokeStyle = ink; cx.lineWidth = S * 0.003; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x1, y1); cx.stroke(); cx.globalAlpha = 1; cx.fillStyle = [G.col(0, 45 + 18 * f), G.col(1, 42 + 20 * f), hsl(45, 88, 52 + 10 * f), ink][i % 4]; cx.beginPath(); cx.ellipse(x1, y1 + R * 0.8, R, R * (0.6 + 0.5 * G.h(i + 9)), k + G.h(i + 3), 0, TAU); cx.fill(); };
      hang(W * 0.36, H * 0.14, W * 0.2, 0); hang(W * 0.2, H * 0.46, W * 0.1, 2); 
    },
    // strings under the light, each swinging wide when it is struck and settling as it dies away
    strings(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0, 7), G.col(1, 11)); cx.globalCompositeOperation = 'lighter'; const N = 7, E = Array.from({ length: N }, () => []); for (const n of G.notes(3)) { if (n.k === 'drum') { if (n.a < 0.35) G.glow(W * n.r, H * 0.95, S * 0.5 * n.v, G.col(1, 45), 0.6 * (1 - n.a / 0.35)); continue; } E[clamp(Math.floor(G.x(n.m) * N), 0, N - 1)].push(n); }
      for (let i = 0; i < N; i++) { const y = H * (0.88 - i * 0.76 / (N - 1)), es = E[i].slice(-3); let top = 0; for (const n of es) top = Math.max(top, G.fade(n, 3)); if (top > 0.05) G.glow(W * 0.5, y, W * 0.55 * top, G.col(i / N, 40), 0.35 * top);
        for (let g = 0; g < 3; g++) { cx.globalAlpha = (g ? 0.35 : 0.85) * (0.3 + 0.7 * top); cx.strokeStyle = G.col(i / N, 62 + 14 * top); cx.lineWidth = S * (0.0035 + (N - i) * 0.0008) * (g ? 2.4 : 1); cx.beginPath(); for (let j = 0; j <= 64; j++) { const u = j / 64; let d = 0; for (const n of es) { const h = 1 + n.q % 4, f = G.fade(n, 3); d += Math.sin(u * Math.PI * h) * Math.cos(n.a * (22 + i * 5) + g * 0.8) * f * H * 0.075; } j ? cx.lineTo(u * W, y + d) : cx.moveTo(u * W, y + d); } cx.stroke(); } }
    },
    // interlocking parts as cloth: every beat weaves a new row, every player keeps their own thread
    loom(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0, 9), G.col(0, 9)); const C = 24, cw = W / C, R = Math.ceil(H / cw) + 1, row = G.beat * 2, r0 = Math.floor(row), off = (row - r0) * cw, sec = (now / G.beat) / 2, grid = {}, cols = {}; 
      for (const n of G.notes(Math.min(16, sec * (R + 2)))) { const r = Math.floor(n.a / sec + (1 - (row - r0))), c = n.k === 'drum' ? n.m % 6 : n.k === 'bass' ? 6 + n.q % 5 : 11 + (n.m * 5) % 13; const k = r + ':' + c; if (!grid[k] || grid[k].v < n.v) grid[k] = n; }
      const y0 = H - cw + off * 0; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const x = c * cw, y = H - (r + 1) * cw + (1 - (row - r0)) * cw * 0, n = grid[r + ':' + c], warp = (c + r + r0) % 2; cx.globalAlpha = 1; cx.fillStyle = n ? (n.k === 'drum' ? hsl(44, 85, 46 + 22 * n.v) : n.k === 'bass' ? G.col(1, 34 + 20 * n.v) : G.col(n.q / 30, 44 + 22 * n.v)) : warp ? G.col(0, 13) : G.col(0, 17); cx.fillRect(x + 0.5, y + 0.5, cw - 1, cw - 1);
        if (n) { cx.fillStyle = 'rgba(255,255,255,.28)'; if (warp) for (let i = 0; i < 3; i++) cx.fillRect(x + cw * (0.12 + i * 0.3), y + cw * 0.1, cw * 0.12, cw * 0.8); else { cx.beginPath(); cx.moveTo(x + cw / 2, y + cw * 0.12); cx.lineTo(x + cw * 0.88, y + cw / 2); cx.lineTo(x + cw / 2, y + cw * 0.88); cx.lineTo(x + cw * 0.12, y + cw / 2); cx.fill(); } if (n.a < 0.25) { cx.globalAlpha = 1 - n.a * 4; cx.fillStyle = '#fff'; cx.fillRect(x, y, cw, cw); } } }
    },
    // signals finding their way: each note runs its own path of right angles and lights the node where it lands
    circuit(G) {
      const { cx, W, H, S } = G; G.back(G.col(0, 4), G.col(1, 8)); const u = S / 14; cx.globalAlpha = 0.16; cx.fillStyle = G.col(0, 60); for (let x = u / 2; x < W; x += u) for (let y = u / 2; y < H; y += u) cx.fillRect(x - 1, y - 1, 2, 2); cx.globalCompositeOperation = 'lighter'; cx.lineJoin = 'miter';
      const snap = v => (Math.round(v / u - 0.5) + 0.5) * u; for (const n of G.notes(2.6)) { const f = G.fade(n, 2.6), dr = n.k === 'drum', y = snap(H * (0.93 - 0.86 * G.x(n.m))), dir = n.m % 2 ? 1 : -1, x0 = snap(dir > 0 ? 0 : W), prog = clamp(n.a / 0.28, 0, 1), pts = [[x0, y]]; let x = x0, yy = y; for (let i = 0; i < 5; i++) { const st = u * (1 + Math.floor(hash(n.m * 7 + i + Math.floor(n.t * 8)) * (W / u / 4))); x += dir * st; pts.push([x, yy]); yy += u * (Math.floor(hash(n.m * 13 + i * 3 + Math.floor(n.t * 8)) * 5) - 2); pts.push([x, yy]); }
        if (dr) { const c = snap(W * n.r), d = snap(H * hash(n.m * 77)); if (n.a < 0.5) { cx.globalAlpha = (1 - n.a * 2) * n.v; cx.fillStyle = G.col(1, 65); const k = u * (0.4 + n.a * 2); cx.fillRect(c - k, d - k, 2 * k, 2 * k); } continue; }
        cx.globalAlpha = 0.85 * f; cx.strokeStyle = G.col(n.q / 12, 60); cx.lineWidth = S * (n.k === 'bass' ? 0.012 : 0.005); cx.beginPath(); const K = Math.max(2, Math.ceil(pts.length * prog)); pts.slice(0, K).forEach(([a, b], i) => i ? cx.lineTo(a, b) : cx.moveTo(a, b)); cx.stroke(); const [ex, ey] = pts[K - 1]; G.glow(ex, ey, u * (0.7 + 1.6 * n.v), G.col(n.q / 12, 72), f); }
    },
    // the scale as a flower with a petal for each note; a phrase opens it, the drum sends rings, the drone is its light
    mandala(G) {
      const { cx, W, H, S, now } = G, X = W / 2, Y = H / 2; G.back(G.col(0, 7), G.col(0.4, 12)); cx.globalCompositeOperation = 'lighter'; G.glow(X, Y, S * 0.62, G.col(0, 45), 0.35 + 0.08 * Math.sin(now * 0.6)); const E = new Float32Array(36); for (const n of G.notes(4)) { if (n.k === 'drum') { if (n.a < 0.8) { cx.globalAlpha = 0.6 * n.v * (1 - n.a / 0.8); cx.strokeStyle = G.col(1, 72); cx.lineWidth = S * 0.006; cx.beginPath(); cx.arc(X, Y, S * (0.1 + n.a * 0.5), 0, TAU); cx.stroke(); } continue; } const i = clamp(Math.floor((n.m - 40) / 14), 0, 2) * 12 + n.q; E[i] = Math.max(E[i], G.fade(n, 4)); }
      for (let ring = 2; ring >= 0; ring--) for (let q = 0; q < 12; q++) { const e = E[ring * 12 + q], a = q / 12 * TAU - Math.PI / 2 + ring * TAU / 24 + now * 0.03 * (ring - 1), r0 = S * (0.06 + ring * 0.1), L = S * (0.13 + ring * 0.045) * (0.75 + 0.45 * e), w = S * (0.028 + ring * 0.016) * (0.8 + 0.6 * e); cx.save(); cx.translate(X, Y); cx.rotate(a); cx.beginPath(); cx.moveTo(r0, 0); cx.quadraticCurveTo(r0 + L * 0.45, -w * 1.7, r0 + L, 0); cx.quadraticCurveTo(r0 + L * 0.45, w * 1.7, r0, 0); cx.globalAlpha = 0.1 + 0.75 * e; cx.fillStyle = G.col((ring + q / 12) / 3, 50 + 18 * e); cx.fill(); cx.globalAlpha = 0.3 + 0.7 * e; cx.strokeStyle = G.col(ring / 3, 74); cx.lineWidth = S * 0.0025; cx.stroke(); cx.restore(); }
    },
    // cycles within cycles: bronze circles, each struck in its own time and trembling after
    gongs(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0, 6), G.col(1, 11)); const P = [[0.5, 0.52, 0.34], [0.2, 0.34, 0.19], [0.8, 0.34, 0.19], [0.17, 0.76, 0.15], [0.83, 0.76, 0.15], [0.36, 0.17, 0.1], [0.64, 0.17, 0.1], [0.37, 0.88, 0.085], [0.63, 0.88, 0.085]], E = P.map(() => 0), A = P.map(() => 9); for (const n of G.notes(3.5)) { const i = n.k === 'bass' ? 0 : 1 + (n.k === 'drum' ? n.m % 4 : 4 + n.q % 4), f = G.fade(n, 3.5); if (f > E[i]) { E[i] = f; A[i] = n.a; } }
      P.forEach(([x, y, r], i) => { const e = E[i], X = x * W, Y = y * H, R = r * S * (1 + 0.02 * e * Math.sin(A[i] * 40)); cx.globalCompositeOperation = 'lighter'; if (e > 0.03) G.glow(X, Y, R * (1.5 + A[i] * 0.4), G.col(i % 3 / 3, 50), 0.6 * e); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; const g = cx.createRadialGradient(X - R * 0.3, Y - R * 0.35, R * 0.05, X, Y, R); g.addColorStop(0, G.col(0, 58 + 25 * e)); g.addColorStop(0.55, G.col(0, 30 + 18 * e)); g.addColorStop(1, G.col(0, 14 + 14 * e)); cx.fillStyle = g; cx.beginPath(); cx.arc(X, Y, R, 0, TAU); cx.fill(); for (let k = 1; k < 5; k++) { cx.globalAlpha = 0.25 + 0.5 * e; cx.strokeStyle = G.col(0, 70); cx.lineWidth = S * 0.002; cx.beginPath(); cx.arc(X, Y, R * (k / 5) * (1 + 0.03 * e * Math.sin(A[i] * 30 - k)), 0, TAU); cx.stroke(); } cx.globalAlpha = 0.9; cx.fillStyle = G.col(0, 80); const a = now * (0.25 + 0.12 * i); cx.beginPath(); cx.arc(X + Math.cos(a) * R * 0.88, Y + Math.sin(a) * R * 0.88, S * 0.007, 0, TAU); cx.fill(); });
    },
    // the solo drawn in one stroke, turning where the melody turns; the rhythm section keeps the floor
    ribbon(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0, 8), G.col(1, 12)); cx.globalCompositeOperation = 'lighter'; const ns = G.notes(9), by = {}; for (const n of ns) { if (n.k === 'drum') { if (n.a < 0.5) { cx.globalAlpha = 0.5 * n.v * (1 - n.a * 2); cx.fillStyle = G.col(1, 60); cx.fillRect(W * n.r - S * 0.1, H * 0.95, S * 0.2, S * 0.012); } continue; } (by[n.i] = by[n.i] || []).push(n); }
      const P = n => { const a = n.t * 0.31 + n.q * 0.52, r = 0.2 + 0.8 * G.x(n.m); return [W * (0.5 + 0.42 * Math.sin(a) * r), H * (0.5 + 0.42 * Math.cos(a * 1.31 + 1) * r)]; }; let k = 0;
      for (const L of Object.values(by).slice(0, 4)) { const c = k++ / 3; for (let i = 1; i < L.length - 1; i++) { const a = P(L[i - 1]), b = P(L[i]), d = P(L[i + 1]), f = G.fade(L[i], 9); if (L[i + 1].t - L[i].t > 2) continue; cx.strokeStyle = G.col(c, 60 + 10 * L[i].v); cx.lineCap = 'round'; for (const [w, al] of [[0.05, 0.13], [0.018, 0.8]]) { cx.globalAlpha = al * f; cx.lineWidth = S * w * (0.3 + L[i].v) * (0.4 + 0.6 * f); cx.beginPath(); cx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); cx.quadraticCurveTo(b[0], b[1], (b[0] + d[0]) / 2, (b[1] + d[1]) / 2); cx.stroke(); } } const e = L[L.length - 1]; if (e && e.a < 1.5) { const [x, y] = P(e); G.glow(x, y, S * 0.13 * e.v * (1 - e.a / 1.8), G.col(c, 75), 0.9); } }
    },
    // one wedge, mirrored all the way round
    kaleido(G) {
      const { cx, W, H, S, now } = G, K = 6 + 2 * Math.floor(G.h(1) * 3), X = W / 2, Y = H / 2, D = Math.hypot(W, H) / 2, ns = G.notes(3.5); G.back(G.col(0, 9), G.col(1, 14)); cx.globalCompositeOperation = 'lighter';
      for (let w = 0; w < K; w++) { cx.save(); cx.translate(X, Y); cx.rotate(w / K * TAU + now * 0.04); if (w % 2) cx.scale(1, -1); for (const n of ns) { const f = G.fade(n, 3.5), r = D * (n.k === 'drum' ? 0.12 + n.a * 0.8 : mix(0.95, 0.12, G.x(n.m))), a = (n.k === 'drum' ? 0.5 : (n.q + 0.5) / 12) * TAU / K / 1.05, x = Math.cos(a) * r, y = Math.sin(a) * r, R = S * (0.025 + 0.07 * n.v) * (0.5 + 0.7 * f); cx.globalAlpha = 0.62 * f; cx.fillStyle = G.col(n.k === 'drum' ? 1 : n.q / 12, 58); cx.beginPath(); if (n.k === 'drum') cx.rect(x - R * 0.2, y - R * 0.2, R * 0.4, R * 0.4); else if (n.q % 3 === 0) { cx.moveTo(x + R, y); cx.lineTo(x, y + R); cx.lineTo(x - R, y); cx.lineTo(x, y - R); } else if (n.q % 3 === 1) cx.arc(x, y, R * 0.8, 0, TAU); else cx.ellipse(x, y, R * 1.7, R * 0.4, n.r * 3 + n.a, 0, TAU); cx.fill(); } cx.restore(); }
    },
    // a star lattice; the mode lights its tiles and the light spreads to their neighbours
    girih(G) {
      const { cx, W, H, S, now } = G, R = S / 6.2, dx = R * 2; G.back(G.col(1, 9), G.col(1, 14)); const E = {}, cols = Math.ceil(W / dx) + 1, rows = Math.ceil(H / dx) + 1; let ring = 0; for (const n of G.notes(4)) { if (n.k === 'drum') { if (n.a < 0.4) ring = Math.max(ring, (1 - n.a * 2.5) * n.v); continue; } const c = clamp(Math.floor(G.x(n.m) * cols), 0, cols - 1), r = Math.floor(hash(n.m * 31 + Math.floor(n.t * 2)) * rows), f = G.fade(n, 4), sp = Math.min(2, n.a * 0.9); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const d = Math.hypot(i, j), g = f * clamp(1.1 - Math.abs(d - sp * 0.8) * 0.8, 0, 1) / (1 + d * 0.5), k = (c + i) + ':' + (r + j); if (!E[k] || E[k][0] < g) E[k] = [g, n.q]; } }
      const star = (x, y, r, k, a) => { cx.beginPath(); for (let i = 0; i < k * 2; i++) { const q = i % 2 ? r * 0.62 : r, b = a + i / (k * 2) * TAU; i ? cx.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q) : cx.moveTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } cx.closePath(); };
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const x = c * dx, y = r * dx, e = E[c + ':' + r], f = e ? e[0] : 0; star(x, y, R * 0.98, 8, Math.PI / 8); cx.globalAlpha = 1; cx.fillStyle = G.col(e ? e[1] / 24 : 0, 13 + 48 * f); cx.fill(); cx.strokeStyle = G.col(0, 45 + 30 * Math.max(f, ring)); cx.lineWidth = S * (0.003 + 0.003 * ring); cx.stroke(); star(x, y, R * 0.5, 8, now * 0.05 * (f ? 1 : 0)); cx.fillStyle = G.col(1, 18 + 45 * f); cx.fill(); star(x + R, y + R, R * 0.42, 4, 0); cx.fillStyle = G.col(0, 16 + 30 * f); cx.fill(); cx.stroke(); }
    },
    // drops and strokes of ink on paper, with as much left empty as written
    ink(G) {
      const { cx, W, H, S } = G; G.back('#f4efe4', '#ece5d6'); cx.lineCap = 'round'; for (const n of G.notes(14)) { const f = clamp((14 - n.a) / 5, 0, 1), x = W * (0.08 + 0.84 * n.r), y = H * (0.9 - 0.8 * G.x(n.m)), wet = 1 - Math.exp(-n.a * 3), red = n.q === Math.floor(G.h(5) * 12); cx.fillStyle = cx.strokeStyle = red ? G.col(0, 42) : '#1a1714'; if (n.L > 0.7 && n.k !== 'drum') { const L = S * clamp(n.L * 0.16, 0.12, 0.6) * wet, b = (hash(n.m * 3) - 0.5) * 0.9; for (let i = 0; i < 14; i++) { const u = i / 14, q = (hash(i * 7 + n.m) - 0.5); cx.globalAlpha = f * 0.45; cx.lineWidth = S * 0.03 * n.v * (1 - u * 0.7) * (0.5 + hash(i + n.m)); cx.beginPath(); cx.moveTo(x + L * u, y + b * L * u + q * S * 0.01); cx.lineTo(x + L * (u + 0.11), y + b * L * (u + 0.11) + q * S * 0.012); cx.stroke(); } } else { const R = S * (n.k === 'drum' ? 0.012 : 0.02 + 0.05 * n.v) * (0.5 + 0.5 * wet); cx.globalAlpha = 0.14 * f; cx.beginPath(); cx.arc(x, y, R * (1 + wet * 0.9), 0, TAU); cx.fill(); cx.globalAlpha = 0.88 * f; cx.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, q = R * (0.85 + 0.3 * hash(n.m * 11 + i % 14)); i ? cx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : cx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } cx.fill(); for (let i = 0; i < 4; i++) { const a = hash(n.m + i * 5 + Math.floor(n.t)) * TAU, d = R * (1.4 + 2 * hash(i + n.m * 3)) * wet; cx.beginPath(); cx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, R * 0.12, 0, TAU); cx.fill(); } } }
    },
    // every sound thrown down a tunnel and coming back smaller
    echo(G) {
      const { cx, W, H, S, now } = G, d = Math.max(0.16, 0.75 * now / G.beat); G.back(G.col(0, 5), G.col(1, 9)); cx.globalCompositeOperation = 'lighter'; for (const n of G.notes(d * 6 + 0.5)) for (let e = 0; e < 6; e++) { const a = n.a - e * d; if (a < 0 || a > 1.3) continue; const z = Math.pow(0.7, e) * (1 - a * 0.12), f = Math.pow(0.68, e) * (1 - a / 1.3) * n.v, dr = n.k === 'drum', w = W * (dr ? 0.46 : 0.16 + 0.3 * (1 - G.x(n.m))) * z, h = H * (dr ? 0.44 : 0.1 + 0.3 * (1 - G.x(n.m))) * z, off = dr ? 0 : (n.r - 0.5) * W * 0.55 * z, oy = dr ? 0 : (0.5 - G.x(n.m)) * H * 0.75 * z; cx.save(); cx.translate(W / 2 + off, H / 2 + oy); cx.rotate(e * 0.05 * (n.m % 2 ? 1 : -1)); cx.globalAlpha = f; cx.strokeStyle = G.col(dr ? 1 : n.q / 12, 60); cx.lineWidth = S * (dr ? 0.012 : 0.006) * z; cx.strokeRect(-w / 2, -h / 2, w, h); if (!dr) { cx.globalAlpha = f * 0.28; cx.fillStyle = G.col(n.q / 12, 55); cx.fillRect(-w / 2, -h / 2, w, h); } cx.restore(); }
    },
    // weight: slabs that slip a notch with every blow
    slabs(G) {
      const { cx, W, H, S } = G; G.back(G.col(0, 4), G.col(0, 9)); const N = 9, E = new Float32Array(N), O = new Float32Array(N); let hit = 0; for (const n of G.notes(5)) { if (n.k === 'drum') { if (n.a < 0.25) hit = Math.max(hit, (1 - n.a * 4) * n.v); continue; } const i = clamp(Math.floor((1 - (n.m - 26) / 52) * N), 0, N - 1), f = G.fade(n, 1.6); E[i] = Math.max(E[i], f); O[i] += (n.m % 2 ? 1 : -1) * (1 - Math.exp(-n.a * 14)) * Math.pow(1 - n.a / 5, 2) * S * 0.09; }
      const jx = (Math.sin(G.now * 90) * hit) * S * 0.012; for (let i = 0; i < N; i++) { const h = H / N, y = i * h, x = O[i] + jx, e = E[i], cut = W * (0.25 + 0.5 * G.h(i)), gap = S * (0.01 + 0.05 * e); for (const [a, b] of [[-W, cut + x - gap], [cut + x + gap, W * 2]]) { const g = cx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, G.col(i / N, 20 + 34 * e)); g.addColorStop(1, G.col(i / N, 9 + 10 * e)); cx.fillStyle = g; cx.fillRect(a, y + S * 0.006, b - a, h - S * 0.012); } cx.globalCompositeOperation = 'lighter'; G.glow(cut + x, y + h / 2, S * 0.3 * e, G.col(1, 60), e); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
    },
    // colour with no edges: chords bleed into one another
    haze(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0, 13), G.col(1, 11)); cx.globalCompositeOperation = 'lighter'; const ns = G.notes(6), hz = 1 / Math.max(1, Math.pow(ns.filter(n => n.k !== 'drum').length / 7, 0.85)); for (const n of ns) { if (n.k === 'drum') { if (n.a < 0.3) G.glow(W * 0.5, H * 0.5, S, G.col(1, 60), 0.16 * n.v * (1 - n.a / 0.3)); continue; } const f = Math.sin(Math.PI * clamp((n.a + 0.35) / 6.35, 0, 1)) * (0.4 + 0.6 * n.v), x = W * (0.5 + 0.55 * Math.sin(n.q * 2.4 + n.r + n.a * 0.16)), y = H * (0.95 - 0.9 * G.x(n.m)), R = S * (0.2 + 0.32 * n.v) * (1 + n.a * 0.12); cx.save(); cx.translate(x, y); cx.rotate((n.r - 0.5) * 1.2 + Math.sin(now * 0.3) * 0.1); cx.scale(2.1, 0.5); cx.globalAlpha = 0.5 * f * hz; cx.drawImage(light(G.col(n.q / 12, 50)), -R, -R, R * 2, R * 2); cx.restore(); }
    },
    // the bandstand as a sunburst: each section has its rays, the rhythm runs along the steps
    deco(G) {
      const { cx, W, H, S } = G; G.back(G.col(1, 9), G.col(1, 5)); const X = W / 2, Y = H * 0.94, N = 25, E = new Float32Array(N), Q = {}; let bass = 0; const D = {}; for (const n of G.notes(2.4)) { const f = G.fade(n, 2.4); if (n.k === 'drum') { const i = n.m % 12; D[i] = Math.max(D[i] || 0, 1 - n.a * 3); continue; } if (n.k === 'bass') { bass = Math.max(bass, f); continue; } const i = clamp(Math.round((n.m - 48) / 44 * (N - 1)), 0, N - 1); E[i] = Math.max(E[i], f); }
      for (let i = 0; i < N; i++) { const a0 = Math.PI + i / N * Math.PI, a1 = Math.PI + (i + 1) / N * Math.PI, e = E[i], R = S * (0.62 + 0.42 * e) * (W > H ? 1.1 : 0.9); cx.globalAlpha = 1; cx.fillStyle = i % 2 ? G.col(0, 20 + 48 * e) : G.col(0, 12 + 52 * e); cx.beginPath(); cx.moveTo(X, Y); cx.arc(X, Y, R, a0, a1); cx.fill(); if (e > 0.05) { cx.globalCompositeOperation = 'lighter'; const a = (a0 + a1) / 2; G.glow(X + Math.cos(a) * R, Y + Math.sin(a) * R, S * 0.12 * e, G.col(0, 70), e); cx.globalCompositeOperation = 'source-over'; } }
      for (let k = 3; k >= 0; k--) { cx.globalAlpha = 1; cx.fillStyle = k % 2 ? G.col(1, 14) : G.col(0, 42 + 22 * bass); cx.beginPath(); cx.arc(X, Y, S * (0.09 + k * 0.045) * (1 + 0.08 * bass), Math.PI, TAU); cx.fill(); } cx.fillStyle = G.col(1, 6); cx.fillRect(0, Y, W, H); for (let i = 0; i < 12; i++) { const e = clamp(D[i] || 0, 0, 1); cx.fillStyle = G.col(0, 22 + 50 * e); cx.fillRect(W * (i + 0.12) / 12, Y + H * 0.018, W * 0.76 / 12, H * 0.022); }
    },
    // notes as stars; a phrase leaves its constellation behind
    stars(G) {
      const { cx, W, H, S, now } = G; G.back('#04040c', G.col(1, 10)); cx.globalCompositeOperation = 'lighter'; G.glow(W * 0.3, H * 0.7, S * 0.8, G.col(0, 40), 0.22); G.glow(W * 0.75, H * 0.25, S * 0.6, G.col(1, 45), 0.22); cx.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { cx.globalAlpha = 0.2 + 0.4 * Math.abs(Math.sin(now * 0.4 + i)); cx.fillRect((G.h(i) * W + now * S * 0.004 * (1 + i % 3)) % W, G.h(i + 200) * H, S * 0.003, S * 0.003); }
      let p = null; for (const n of G.notes(11)) { const f = G.fade(n, 11), x = W * (0.06 + 0.88 * n.r), y = H * (0.92 - 0.84 * G.x(n.m)); if (n.k === 'drum') { if (n.a < 1) { cx.globalAlpha = 0.7 * (1 - n.a) * n.v; cx.strokeStyle = G.col(1, 75); cx.lineWidth = S * 0.003; cx.beginPath(); cx.moveTo(W * n.r, H * hash(n.m)); cx.lineTo(W * n.r - S * 0.3 * n.a, H * hash(n.m) + S * 0.14 * n.a); cx.stroke(); } continue; } if (p && n.t - p.t < 0.9 && n.k !== 'bass') { cx.globalAlpha = 0.45 * f; cx.strokeStyle = G.col(0, 75); cx.lineWidth = S * 0.0025; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(x, y); cx.stroke(); } const R = S * (0.03 + 0.07 * n.v) * (0.6 + 0.4 * f); G.glow(x, y, R, G.col(n.q / 12, 72), f); if (n.v > 0.55 || n.L > 0.6) { cx.globalAlpha = 0.7 * f; cx.fillStyle = '#fff'; cx.fillRect(x - R * 0.9, y - S * 0.001, R * 1.8, S * 0.002); cx.fillRect(x - S * 0.001, y - R * 0.9, S * 0.002, R * 1.8); } if (n.k !== 'bass') p = { x, y, t: n.t }; }
    },
    // a city of blocks: every hit raises its building, every bar the streets shift
    city(G) {
      const { cx, W, H, S } = G; G.back(G.col(1, 7), G.col(0, 15)); const N = 9, u = Math.min(W / (N * 1.75), H / (N * 0.98)), E = {}; for (const n of G.notes(1.8)) { const c = n.k === 'drum' ? n.m % N : n.q % N, r = n.k === 'drum' ? 6 + n.m % 3 : n.k === 'bass' ? 4 + n.m % 2 : n.m % 4, f = G.fade(n, 1.8), k = c + ':' + r; if (!E[k] || E[k][0] < f) E[k] = [f, n]; }
      const ox = W / 2, oy = H * 0.24; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const e = E[c + ':' + r], f = e ? e[0] : 0, b = 0.12 + 0.35 * G.h(c * 11 + r), h = u * (b + 2.5 * f), x = ox + (c - r) * u * 0.86, y = oy + (c + r) * u * 0.43, k = e ? (e[1].k === 'drum' ? 1 : e[1].q / 16) : 0, lit = 46 * f; const q = (pts, l) => { cx.fillStyle = G.col(k, l); cx.beginPath(); pts.forEach(([a, d], i) => i ? cx.lineTo(x + a * u, y + d * u - (0)) : cx.moveTo(x + a * u, y + d * u)); cx.fill(); }, z = -h / u, w = 0.78; cx.globalAlpha = 1; q([[-w, 0], [0, w / 2], [0, w / 2 + z], [-w, z]], 13 + lit * 0.7); q([[w, 0], [0, w / 2], [0, w / 2 + z], [w, z]], 9 + lit * 0.45); q([[0, z - w / 2], [w, z], [0, z + w / 2], [-w, z]], 20 + lit); if (f > 0.25) { cx.globalCompositeOperation = 'lighter'; G.glow(x, y + z * u, u * 1.7 * f, G.col(k, 60), 0.55 * f); cx.globalCompositeOperation = 'source-over'; } }
    },
    // a contraption: wheels geared to the beat, hammers for the notes
    machine(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0, 90), G.col(0, 80)); const ink = G.col(1, 16), wheel = (x, y, r, t, dir, col, f) => { const a = dir * G.beat * TAU / t; cx.globalAlpha = 1; cx.fillStyle = col; cx.beginPath(); for (let i = 0; i < t * 4; i++) { const q = r * ((i >> 1) % 2 ? 1 : 0.86), b = a + i / (t * 4) * TAU; i ? cx.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q) : cx.moveTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } cx.fill(); cx.fillStyle = G.col(0, 86); cx.beginPath(); cx.arc(x, y, r * 0.5 * (1 + 0.2 * f), 0, TAU); cx.fill(); cx.fillStyle = ink; cx.beginPath(); cx.arc(x, y, r * 0.12, 0, TAU); cx.fill(); cx.beginPath(); cx.arc(x + Math.cos(a) * r * 0.33, y + Math.sin(a) * r * 0.33, r * 0.07, 0, TAU); cx.fill(); };
      const E = new Float32Array(12); let bass = 0, dr = 0; for (const n of G.notes(1.2)) { const f = G.fade(n, 1.2); if (n.k === 'drum') dr = Math.max(dr, f); else if (n.k === 'bass') bass = Math.max(bass, f); else E[n.q] = Math.max(E[n.q], f); }
      wheel(W * 0.27, H * 0.36, S * 0.25, 12, 1, G.col(0, 45), bass); wheel(W * 0.27 + S * 0.36, H * 0.36 + S * 0.1, S * 0.15, 7, -1, G.col(1, 40), dr); wheel(W * 0.27 + S * 0.6, H * 0.28, S * 0.13, 6, 1, hsl(44, 85, 52), dr);
      for (let i = 0; i < 12; i++) { const x = W * (i + 0.5) / 12, e = E[i], drop = H * 0.13 * Math.pow(e, 0.6), w = W / 12 * 0.6; cx.globalAlpha = 1; cx.fillStyle = ink; cx.fillRect(x - w * 0.09, H * 0.6, w * 0.18, H * 0.08 + drop); cx.fillStyle = i % 3 ? G.col(0, 45 + 15 * e) : G.col(1, 40 + 20 * e); cx.fillRect(x - w / 2, H * 0.68 + drop, w, H * 0.07); cx.fillStyle = ink; cx.fillRect(x - w * 0.6, H * 0.9, w * 1.2, H * 0.02); if (e > 0.5) { cx.fillStyle = hsl(44, 95, 55); for (let k = -1; k < 2; k++) cx.fillRect(x + k * w * 0.5 * (1.6 - e) - S * 0.004, H * 0.89 - S * 0.05 * (1.2 - e), S * 0.008, S * 0.02); } } cx.fillStyle = ink; cx.fillRect(0, H * 0.585, W, H * 0.015);
    },
    // loops of tape passing one head
    tapeloop(G) {
      const { cx, W, H, S, now } = G; G.back(G.col(0, 9), G.col(1, 6)); const T = 6; for (let i = 0; i < 5; i++) { const y = H * (0.14 + i * 0.18), h = H * 0.13; cx.globalAlpha = 1; cx.fillStyle = G.col(1, 15); cx.fillRect(0, y, W, h); cx.fillStyle = 'rgba(255,255,255,.12)'; for (let x = -((now * W / T) % (W / 14)); x < W; x += W / 14) cx.fillRect(x, y + h * 0.04, W * 0.012, h * 0.07); }
      for (const n of G.notes(T)) { const i = n.k === 'drum' ? 4 : n.k === 'bass' ? 3 : n.m % 3, y = H * (0.14 + i * 0.18), h = H * 0.13, x = W * (0.8 - n.a / T), w = Math.max(S * 0.012, Math.min(n.L, n.a) * W / T); cx.globalAlpha = 0.35 + 0.65 * n.v; cx.fillStyle = G.col(n.q / 12, n.a < 0.2 ? 85 : 55); for (let k = 0; k < w; k += S * 0.012) { const q = h * 0.42 * (0.35 + 0.65 * hash(n.m * 5 + Math.floor(k / S * 90))) * n.v; cx.fillRect(x + k, y + h / 2 - q, S * 0.007, q * 2); } } cx.globalAlpha = 1; cx.fillStyle = G.col(0, 70); cx.fillRect(W * 0.8, H * 0.08, S * 0.008, H * 0.84);
    },
    // the old record itself, turning; its groove takes the shape of the sound
    record(G) {
      const { cx, W, H, S, now } = G, X = W / 2, Y = H / 2, R = S * 0.45, a = now * 0.9; G.back(G.col(0, 16), G.col(0, 8)); let lev = 0; if (G.wave) for (const x of G.wave) lev = Math.max(lev, Math.abs(x)); cx.fillStyle = '#0c0b0a'; cx.beginPath(); cx.arc(X, Y, R, 0, TAU); cx.fill(); cx.lineWidth = S * 0.0018; for (let k = 0; k < 15; k++) { const r = R * (0.42 + k * 0.038); cx.globalAlpha = 0.24; cx.strokeStyle = G.col(0, 55); cx.beginPath(); for (let i = 0; i <= 90; i++) { const b = i / 90 * TAU, w = G.wave ? G.wave[(i * 11 + k * 37) % G.wave.length] : 0, q = r + w * R * 0.16; i ? cx.lineTo(X + Math.cos(b) * q, Y + Math.sin(b) * q) : cx.moveTo(X + Math.cos(b) * q, Y + Math.sin(b) * q); } cx.stroke(); }
      cx.globalAlpha = 0.16; cx.fillStyle = '#fff'; for (const o of [0, Math.PI]) { cx.beginPath(); cx.moveTo(X, Y); cx.arc(X, Y, R, o - 0.75, o - 0.45); cx.fill(); } cx.globalAlpha = 1; cx.fillStyle = G.col(0, 52); cx.beginPath(); cx.arc(X, Y, R * 0.34, 0, TAU); cx.fill(); cx.fillStyle = G.col(0, 28); for (let i = 0; i < 3; i++) { const b = a + i * TAU / 3; cx.beginPath(); cx.arc(X + Math.cos(b) * R * 0.21, Y + Math.sin(b) * R * 0.21, R * 0.035, 0, TAU); cx.fill(); } cx.fillStyle = '#0c0b0a'; cx.beginPath(); cx.arc(X, Y, R * 0.03, 0, TAU); cx.fill(); cx.strokeStyle = G.col(0, 78); cx.lineCap = 'round'; cx.lineWidth = S * 0.016; cx.beginPath(); cx.moveTo(X + R * 1.12, Y - R * 0.95); cx.lineTo(X + R * 1.02, Y + R * 0.15); cx.lineTo(X + R * 0.72, Y + R * 0.5); cx.stroke(); cx.globalCompositeOperation = 'lighter'; G.glow(X + R * 0.72, Y + R * 0.5, S * 0.25 * Math.min(1, lev * 6), G.col(0, 65), 0.8);
    },
  };

  function wait(cx, W, H, s, name) { const [h, sat] = hueOf((WHO[name] || [0, '#e8b931'])[1]), S = Math.min(W, H), t = performance.now() / 1000; const g = cx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.6); g.addColorStop(0, hsl(h, sat * 0.7, 26)); g.addColorStop(1, hsl(h, sat * 0.6, 7)); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.fillStyle = g; cx.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) { const u = (t * 0.12 + i / 4) % 1; cx.globalAlpha = 0.35 * (1 - u); cx.strokeStyle = hsl(h, sat, 70); cx.lineWidth = S * 0.004; cx.beginPath(); cx.arc(W / 2, H / 2, S * (0.06 + 0.5 * u), 0, TAU); cx.stroke(); } cx.globalAlpha = 1; }

  // Notes, plain: the last few seconds as bars, pitch upward, a colour to each instrument and its name in letters you can read
  function roll(cx, W, H, s, name, INST) {
    const G = make(cx, W, H, s, name, INST); G.back('#0b1026', '#070b1c'); if (!G.v) return wait(cx, W, H, s, name); const top = W / G.dpr < 560 ? 0.46 : 0.16, T = 6, ns = G.notes(T), pit = ns.filter(n => n.k !== 'drum'), base = H * 0.86, ids = [...new Set(ns.map(n => n.i))]; let lo = 48, hi = 76; for (const n of pit) { lo = Math.min(lo, n.m); hi = Math.max(hi, n.m); } const px = W * 0.86, h = Math.max(H * 0.022, (base - H * top) / (hi - lo + 1)), hue = i => (G.h0 + ids.indexOf(i) * 67) % 360; cx.fillStyle = 'rgba(255,255,255,.14)'; cx.fillRect(px, H * 0.12, W * 0.003, H * 0.86);
    for (const n of ns) { const x = px - n.a / T * px, w = Math.max(H * 0.02, Math.min(n.L, n.a) / T * px), on = n.a < n.L; cx.globalAlpha = 0.4 + 0.6 * (1 - n.a / T); cx.fillStyle = hsl(hue(n.i), 80, on ? 74 : 58); if (n.k === 'drum') { cx.beginPath(); cx.arc(x, H * 0.94, H * 0.012 + H * 0.016 * n.v, 0, TAU); cx.fill(); } else { const y = base - (n.m - lo) * (base - H * top) / (hi - lo + 1) - h; cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, h / 2.4) : cx.rect(x, y, w, h); cx.fill(); } }
    const f = Math.max(14 * G.dpr, H * 0.05); cx.globalAlpha = 1; cx.font = `600 ${Math.round(f)}px Figtree, "IBM Plex Sans", sans-serif`; cx.textAlign = 'left'; cx.textBaseline = 'middle'; const nar = W / G.dpr < 560, room = nar ? W * 0.96 : W - 290 * G.dpr, ly = nar ? 84 * G.dpr : f * 1.3; let x = f; for (const i of ids.slice(-4)) { const t = ((INST[i] || {}).label || i).replace(/ \(.*/, ''), w = cx.measureText(t).width + f * 2; if (x + w > room) break; cx.fillStyle = hsl(hue(i), 80, 66); cx.beginPath(); cx.arc(x + f * 0.3, ly, f * 0.3, 0, TAU); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.85)'; cx.fillText(t, x + f * 0.8, ly + f * 0.03); x += w; } cx.textBaseline = 'alphabetic';
  }
  let an = null, buf = null, anKit = null;
  function draw(cx, W, H, s, name, INST) {
    const w = WHO[name] || ['ribbon']; if (!s.at || !s.at.view || !s.kit) return wait(cx, W, H, s, name); const G = make(cx, W, H, s, name, INST);
    if (w[0] === 'record') { if (anKit !== s.kit) { anKit = s.kit; an = s.kit.ctx.createAnalyser(); an.fftSize = 2048; buf = new Float32Array(1024); s.kit.out.connect(an); } an.getFloatTimeDomainData(buf); G.wave = buf; }
    cx.save(); SC[w[0]](G); cx.restore(); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  window.Scenes = { draw, roll, wait, names: Object.keys(SC), of: n => (WHO[n] || ['ribbon'])[0] };
})();
