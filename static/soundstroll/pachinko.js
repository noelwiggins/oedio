/* The home board: a pachinko playfield. Balls fall through staggered brass pins (and past a windmill that spins when
   struck) into seven pockets, each named for an artist; the pocket a ball lands in picks the artist. After a landing
   that pocket takes a new artist, so every artist comes round. */
(function () {
  'use strict';
  const cv = document.getElementById('pk'); if (!cv) return;
  const cx = cv.getContext('2d'), CAT = (window.SS_CATALOG || []).slice(), BASE = document.body.dataset.base || '';
  const N = 7, W = 400, H = 500, R = 6.5, PIN = 3.6, POCKET = 92;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let deck = shuffle(CAT.slice()), pockets = deck.splice(0, Math.min(N, deck.length)), lit = -1, litT = 0;
  const pins = [];
  for (let r = 0; r < 9; r++) { const y = 70 + r * 36, off = r % 2 ? 22 : 0; for (let x = 30 + off; x <= W - 30; x += 44) if (!(r >= 3 && r <= 5 && Math.abs(x - W / 2) < 50)) pins.push([x, y]); }
  const mill = { x: W / 2, y: 70 + 4 * 36, r: 30, a: 0, w: 0.6 };
  const balls = [];
  let k = 1, dpr = 1;
  function fit() { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); k = cv.width / W; }
  addEventListener('resize', fit); fit();
  function drop(x) { balls.push({ x: x ?? W / 2 + (Math.random() - 0.5) * 120, y: 14, vx: (Math.random() - 0.5) * 40, vy: 0, done: false }); }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function land(i) {
    lit = i; litT = performance.now(); const a = pockets[i];
    document.getElementById('pk-name').textContent = a.name;
    document.getElementById('pk-blurb').textContent = a.blurb;
    const pl = document.getElementById('pk-play'); pl.hidden = false; pl.href = `${BASE}/play/${a.slug}`; pl.textContent = 'Play';
    pl.style.background = a.color; pl.style.color = '#0a1230';
    setTimeout(() => { if (deck.length === 0) deck = shuffle(CAT.filter(x => !pockets.includes(x))); if (deck.length) { pockets[i] = deck.shift(); } }, 2600);
  }
  function step(dt) {
    mill.a += mill.w * dt; mill.w += (0.6 - mill.w) * Math.min(1, dt * 0.8);
    for (const b of balls) {
      if (b.done) continue;
      b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.999;
      if (b.x < R + 8) { b.x = R + 8; b.vx = Math.abs(b.vx) * 0.6; } if (b.x > W - R - 8) { b.x = W - R - 8; b.vx = -Math.abs(b.vx) * 0.6; }
      for (const [px, py] of pins) { const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy), m = R + PIN; if (d < m && d > 0) { const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = px + nx * m; b.y = py + ny * m; if (vn < 0) { b.vx -= 1.55 * vn * nx; b.vy -= 1.55 * vn * ny; b.vx += (Math.random() - 0.5) * 30; } } }
      { const dx = b.x - mill.x, dy = b.y - mill.y, d = Math.hypot(dx, dy), m = R + mill.r * 0.55; if (d < m) { const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = mill.x + nx * m; b.y = mill.y + ny * m; if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; mill.w += Math.sign(dx || 1) * 6; } } }
      const top = H - POCKET; const pw = (W - 16) / N;
      if (b.y > top) { for (let i = 1; i < N; i++) { const wx = 8 + i * pw; if (Math.abs(b.x - wx) < R + 1.5 && b.y > top) { b.vx = (b.x < wx ? -1 : 1) * Math.abs(b.vx) * 0.5 - (b.x < wx ? 10 : -10); b.x = wx + (b.x < wx ? -R - 1.5 : R + 1.5); } } }
      if (b.y > H - 20) { b.y = H - 20; b.done = true; b.t = performance.now(); land(Math.max(0, Math.min(N - 1, Math.floor((b.x - 8) / pw)))); }
    }
    for (let i = balls.length - 1; i >= 0; i--) if (balls[i].done && performance.now() - balls[i].t > 2400) balls.splice(i, 1);
  }
  function draw(now) {
    cx.setTransform(k, 0, 0, k, 0, 0);
    const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1d3480'); g.addColorStop(1, '#0c1638'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    // the decal: a big sunburst behind the pins
    cx.save(); cx.translate(W / 2, mill.y); for (let i = 0; i < 24; i++) { cx.rotate(Math.PI / 12); cx.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(232,185,49,.05)'; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(320, -40); cx.lineTo(320, 40); cx.fill(); } cx.restore();
    // pins
    for (const [x, y] of pins) { cx.fillStyle = '#7a5a10'; cx.beginPath(); cx.arc(x + 0.8, y + 1, PIN, 0, 7); cx.fill(); const pg = cx.createRadialGradient(x - 1, y - 1, 0.5, x, y, PIN); pg.addColorStop(0, '#fff3c2'); pg.addColorStop(1, '#e8b931'); cx.fillStyle = pg; cx.beginPath(); cx.arc(x, y, PIN, 0, 7); cx.fill(); }
    // the windmill
    cx.save(); cx.translate(mill.x, mill.y); cx.rotate(mill.a);
    for (let i = 0; i < 4; i++) { cx.rotate(Math.PI / 2); cx.fillStyle = i % 2 ? '#c8102e' : '#f4f6f9'; cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(mill.r * 0.9, -mill.r * 0.5, mill.r, 0); cx.quadraticCurveTo(mill.r * 0.5, mill.r * 0.25, 0, 0); cx.fill(); }
    cx.fillStyle = '#e8b931'; cx.beginPath(); cx.arc(0, 0, 6, 0, 7); cx.fill(); cx.restore();
    // pockets
    const top = H - POCKET, pw = (W - 16) / N;
    for (let i = 0; i < N; i++) { const a = pockets[i], x = 8 + i * pw, on = i === lit && now - litT < 2400;
      cx.fillStyle = on ? a.color : 'rgba(0,0,0,.28)'; cx.fillRect(x + 2, top, pw - 4, POCKET - 8);
      cx.fillStyle = on ? 'rgba(255,255,255,.0)' : a.color; cx.fillRect(x + 2, top, pw - 4, 5);
      cx.save(); cx.translate(x + pw / 2, H - 14); cx.rotate(-Math.PI / 2); cx.fillStyle = on ? '#0a1230' : '#eef0f7'; cx.font = '600 12.5px Figtree, sans-serif'; cx.textBaseline = 'middle';
      let name = a.name.replace(/^The /, ''); while (cx.measureText(name).width > POCKET - 20 && name.length > 3) name = name.slice(0, -2) + '…'; cx.fillText(name, 0, 0); cx.restore(); }
    for (let i = 1; i < N; i++) { const x = 8 + i * pw; cx.fillStyle = '#d9dee4'; cx.fillRect(x - 1.5, top - 6, 3, POCKET); }
    // balls
    for (const b of balls) { const bg = cx.createRadialGradient(b.x - 2.2, b.y - 2.4, 0.6, b.x, b.y, R); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.55, '#c9cfd6'); bg.addColorStop(1, '#6d7680'); cx.fillStyle = bg; cx.beginPath(); cx.arc(b.x, b.y, R, 0, 7); cx.fill(); }
  }
  let last = performance.now();
  function frame(now) { const dt = Math.min(0.033, (now - last) / 1000); last = now; for (let s = 0; s < 3; s++) step(dt / 3); draw(now); requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
  document.getElementById('pk-drop').addEventListener('click', () => drop());
  cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(); drop(Math.max(20, Math.min(W - 20, (e.clientX - r.left) / r.width * W))); });
  if (!reduce) setTimeout(() => drop(), 900);           // one ball on arrival, so the board shows what it does
})();
