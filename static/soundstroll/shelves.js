/* The home page: artists on shelves, one shelf per family of sound or mood, each scrolling sideways. Every artist is a
   little cabinet in their own colour: a playfield of pins (laid out from their name, so each looks different), a
   brass nameplate. Point at one and a ball drops through its pins. Shelves scale to hundreds of artists: each shows its
   first few dozen and links to the full, filtered list; search and "Surprise me" sit above them. */
(function () {
  'use strict';
  const { CAT, esc, playUrl } = window.SS, BASE = document.body.dataset.base || '';
  const has = (a, k, list) => (Array.isArray(a[k]) ? a[k] : [a[k]]).some(v => list.includes(v));
  const SHELVES = [
    { id: 'hypnotic', title: 'Hypnotic and minimal', q: 'minimalism', test: a => has(a, 'genres', ['Minimalism', 'Ambient', 'Generative']) || has(a, 'moods', ['Hypnotic']) },
    { id: 'jazz', title: 'Jazz', q: 'jazz', test: a => has(a, 'genres', ['Jazz', 'Modal jazz', 'Hard bop', 'Fusion']) },
    { id: 'africa', title: 'Afrobeat, jùjú and highlife', q: 'nigeria', test: a => has(a, 'genres', ['Afrobeat', 'Jùjú', 'Highlife', 'Afropop']) },
    { id: 'rock', title: 'Rock, noise and outsiders', q: 'rock', test: a => has(a, 'genres', ['Rock', 'Experimental rock', 'Art rock', 'Indie rock', 'Psychedelic', 'Proto-punk', 'Experimental']) },
    { id: 'machines', title: 'Machines and tape', q: 'electronic', test: a => has(a, 'genres', ['Electronic', 'Synth-pop', 'Krautrock', 'Ambient', 'Lo-fi']) || has(a, 'techniques', ['Tape loops', 'Cassette tape', 'Sequencers']) },
    { id: 'night', title: 'Late night', q: 'late night', test: a => has(a, 'moods', ['Late night', 'Smoky', 'Cool', 'Calm', 'Dreamy']) },
    { id: 'joy', title: 'Joyful', q: 'joyful', test: a => has(a, 'moods', ['Joyful', 'Bright', 'Playful', 'Shimmering', 'Hot']) },
    { id: 'all', title: 'Everyone, A to Z', q: '', test: () => true, sort: true },
  ];
  const MAX = 30;
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lum = hex => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const sortName = a => a.name.replace(/^The /, '');

  function poster(a) {
    return `<a class="poster" href="${playUrl(a)}" style="--c:${a.color}" data-slug="${a.slug}" data-dark="${lum(a.color) > 0.6 ? 1 : 0}">
      <span class="pf"><canvas aria-hidden="true"></canvas></span>
      <span class="np"><b>${esc(a.name)}</b><small>${esc(a.genres[0])} · ${esc(a.years)}</small></span></a>`;
  }
  // each playfield: pins laid out from the artist's name, a few balls resting in the pockets; a ball drops on hover/focus
  const fields = new Map();
  function setup(el) {
    const a = CAT.find(x => x.slug === el.dataset.slug), cv = el.querySelector('canvas'), R = rng(hash(a.slug));
    const W = 180, H = 150, pins = [], layout = Math.floor(R() * 5), shape = Math.floor(R() * 3), cx0 = W / 2, cy0 = H * 0.42;
    const add = (x, y) => { if (x > 8 && x < W - 8 && y > 8 && y < H - 40 && !(shape > 0 && Math.hypot(x - cx0, y - cy0) < 20)) pins.push([x + (R() - 0.5) * 2, y + (R() - 0.5) * 2]); };
    if (layout === 0) { const rows = 5 + Math.floor(R() * 3), cols = 6 + Math.floor(R() * 2); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) add(14 + (c + (r % 2) * 0.5) * (W - 28) / cols, 16 + r * (H - 52) / rows); }
    else if (layout === 1) { for (const rr of [30, 44, 58]) { const n = Math.round(rr / 3.2); for (let i = 0; i < n; i++) add(cx0 + Math.cos(i / n * 6.283) * rr * 1.25, cy0 + Math.sin(i / n * 6.283) * rr * 0.9); } }
    else if (layout === 2) { for (let i = 0; i < 70; i++) { const a2 = i * 0.5, rr = 6 + i * 0.95; add(cx0 + Math.cos(a2) * rr * 1.3, cy0 + Math.sin(a2) * rr); } }
    else if (layout === 3) { for (let r = 0; r < 6; r++) for (let c = -6; c <= 6; c++) add(cx0 + c * 12, 14 + r * 17 + Math.abs(c) * 4); }
    else { for (let i = 0; i < 64; i++) add(10 + R() * (W - 20), 10 + R() * (H - 52)); }
    const pinCol = ['#e8b931', '#f4f6f9', '#e8b931', a.color][Math.floor(R() * 4)];
    const resting = Array.from({ length: 2 + Math.floor(R() * 3) }, () => 10 + R() * (W - 20));
    const f = { cv, W, H, pins, resting, shape, a, pinCol, ball: null, t0: 0, spin: 0 };
    fields.set(el, f); paint(f, 0);
    const go = () => { if (f.ball && f.ball.y < H - 12) return; f.ball = { x: W * (0.3 + 0.4 * Math.random()), y: 4, vx: (Math.random() - 0.5) * 30, vy: 0 }; run(f); };
    el.addEventListener('pointerenter', go); el.addEventListener('focus', go);
  }
  function paint(f, now) {
    const { cv, W, H } = f, k = (cv.clientWidth || W) / W, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W * k * dpr)) { cv.width = Math.round(W * k * dpr); cv.height = Math.round(H * k * dpr); }
    const g = cv.getContext('2d'); g.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1d3480'); bg.addColorStop(1, '#0c1638'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const glow = g.createRadialGradient(W / 2, H * 0.42, 4, W / 2, H * 0.42, 95); glow.addColorStop(0, f.a.color); glow.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.5; g.fillStyle = glow; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    if (f.shape === 2) { g.strokeStyle = f.a.color; g.lineWidth = 3; g.beginPath(); g.arc(W / 2, H * 0.42, 14, 0, 7); g.stroke(); g.fillStyle = '#f4f6f9'; g.beginPath(); g.arc(W / 2, H * 0.42, 4, 0, 7); g.fill(); }
    if (f.shape === 1) { g.save(); g.translate(W / 2, H * 0.42); g.rotate(f.spin); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillStyle = i % 2 ? f.a.color : '#f4f6f9'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(12, -7, 15, 0); g.quadraticCurveTo(7, 4, 0, 0); g.fill(); } g.restore(); }
    for (const [x, y] of f.pins) { g.fillStyle = f.pinCol; g.beginPath(); g.arc(x, y, 2.1, 0, 7); g.fill(); }
    const top = H - 30; g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(4, top, W - 8, 26);
    for (let i = 1; i < 6; i++) { g.fillStyle = '#d9dee4'; g.fillRect(4 + i * (W - 8) / 6 - 1, top, 2, 26); }
    const ball = (x, y) => { const bg2 = g.createRadialGradient(x - 1.5, y - 1.6, 0.4, x, y, 4.5); bg2.addColorStop(0, '#fff'); bg2.addColorStop(0.6, '#c9cfd6'); bg2.addColorStop(1, '#6d7680'); g.fillStyle = bg2; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); };
    for (const x of f.resting) ball(x, H - 9);
    if (f.ball) ball(f.ball.x, f.ball.y);
  }
  function run(f) {
    let last = performance.now();
    const tick = now => {
      const dt = Math.min(0.03, (now - last) / 1000); last = now; const b = f.ball;
      for (let s = 0; s < 3; s++) {
        b.vy += 420 * dt / 3; b.x += b.vx * dt / 3; b.y += b.vy * dt / 3;
        if (b.x < 8) { b.x = 8; b.vx = Math.abs(b.vx) * 0.6; } if (b.x > f.W - 8) { b.x = f.W - 8; b.vx = -Math.abs(b.vx) * 0.6; }
        for (const [px, py] of f.pins) { const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy), m = 6.6; if (d < m && d > 0) { const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = px + nx * m; b.y = py + ny * m; if (vn < 0) { b.vx -= 1.5 * vn * nx; b.vy -= 1.5 * vn * ny; b.vx += (Math.random() - 0.5) * 24; } } }
        if (f.shape === 1) { const dx = b.x - f.W / 2, dy = b.y - f.H * 0.42; if (Math.hypot(dx, dy) < 18) f.spin += 0.4; }
      }
      f.spin += dt * 1.5;
      const done = b.y >= f.H - 9; if (done) { b.y = f.H - 9; }
      paint(f, now);
      if (!done) requestAnimationFrame(tick); else setTimeout(() => { f.ball = null; paint(f, 0); }, 900);
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    requestAnimationFrame(tick);
  }

  // the shelves
  const box = document.getElementById('shelves'), moods = document.getElementById('moods');
  for (const S of SHELVES) {
    let list = CAT.filter(S.test); if (!list.length) continue;
    if (S.sort) list = list.slice().sort((x, y) => sortName(x).localeCompare(sortName(y)));
    const more = list.length > MAX, shown = list.slice(0, MAX);
    const sec = document.createElement('section'); sec.className = 'shelf'; sec.id = 'shelf-' + S.id; sec.setAttribute('aria-labelledby', 'sh-' + S.id);
    sec.innerHTML = `<div class="shelf-head"><h2 id="sh-${S.id}">${esc(S.title)}</h2><span class="n">${list.length}</span>
        <a class="see" href="${BASE}/artists${S.q ? '?q=' + encodeURIComponent(S.q) : ''}">${more ? `See all ${list.length}` : 'Browse'}</a>
        <span class="arrows"><button type="button" class="arr" data-d="-1" aria-label="Scroll ${esc(S.title)} left">‹</button><button type="button" class="arr" data-d="1" aria-label="Scroll ${esc(S.title)} right">›</button></span></div>
      <div class="row" tabindex="-1">${shown.map(poster).join('')}</div>`;
    box.appendChild(sec);
    const row = sec.querySelector('.row');
    sec.querySelectorAll('.arr').forEach(b => b.addEventListener('click', () => row.scrollBy({ left: +b.dataset.d * row.clientWidth * 0.85, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })));
    const upd = () => { sec.querySelector('[data-d="-1"]').disabled = row.scrollLeft < 4; sec.querySelector('[data-d="1"]').disabled = row.scrollLeft + row.clientWidth > row.scrollWidth - 4; };
    row.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); setTimeout(upd, 50);
    const chip = document.createElement('a'); chip.href = '#shelf-' + S.id; chip.className = 'fchip'; chip.textContent = S.title; moods.appendChild(chip);
  }
  // paint every cabinet, a dozen per frame
  const todo = [...document.querySelectorAll('.poster')]; (function batch() { todo.splice(0, 12).forEach(setup); if (todo.length) requestAnimationFrame(batch); })();
  addEventListener('resize', () => fields.forEach(f => paint(f, 0)));
  document.getElementById('shuffle').addEventListener('click', () => { const a = CAT[Math.floor(Math.random() * CAT.length)]; location.href = playUrl(a); });
})();
