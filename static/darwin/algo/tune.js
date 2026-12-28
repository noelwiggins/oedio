/* Fine tune: every sounding note of a page moved together by a few cents (hundredths of a half step), live. One steady source per
   AudioContext feeds the detune of every note started on it, so notes already ringing move too.
   Tune.attach(ctx) once, before any note; Tune.set(ctx, cents); Tune.skip(ctx, fn) starts notes that keep their own pitch (drums, old
   recordings); Tune.with(ctx, node, fn) starts notes that also follow another source (one added instrument's own Fine tune).
   Tune.text(cents) is the reading; Tune.steps(host, get, set) builds the −, reset and + buttons. */
(function () {
  'use strict';
  const T = new WeakMap(), RANGE = 50;
  function attach(A) {
    if (T.has(A)) return T.get(A);
    const n = A.createConstantSource(); n.offset.value = 0; n.start(); const st = { n, skip: 0, extra: null }; T.set(A, st);
    for (const k of ['createBufferSource', 'createOscillator']) {
      const mk = A[k].bind(A);
      A[k] = function () {
        const s = mk(); if (st.skip || !s.detune) return s;
        const on = st.extra ? [n, st.extra] : [n]; for (const x of on) x.connect(s.detune);
        s.addEventListener('ended', () => { for (const x of on) { try { x.disconnect(s.detune); } catch (e) { } } }); return s;
      };
    }
    return st;
  }
  const clamp = c => Math.max(-RANGE, Math.min(RANGE, Math.round(+c || 0)));
  window.Tune = {
    RANGE, attach, clamp,
    set(A, c) { const st = attach(A); st.n.offset.setTargetAtTime(clamp(c), A.currentTime, 0.03); },
    source(A) { const x = A.createConstantSource(); x.offset.value = 0; x.start(); return x; },
    skip(A, fn) { const st = attach(A); st.skip++; try { return fn(); } finally { st.skip--; } },
    with(A, node, fn) { const st = attach(A), was = st.extra; st.extra = node || null; try { return fn(); } finally { st.extra = was; } },
    text(c) { c = clamp(c); return c ? `${c > 0 ? '+' : '\u2212'}${Math.abs(c)} cents: A = ${(440 * Math.pow(2, c / 1200)).toFixed(1)} Hz` : 'As recorded: A = 440 Hz'; },
    steps(host, get, set) {
      const w = document.createElement('div'); w.className = 'tune-steps';
      for (const [t, l, f] of [['\u2212', 'Down one cent', c => c - 1], ['0', 'Back to 0', () => 0], ['+', 'Up one cent', c => c + 1]]) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn tonal'; b.textContent = t; b.setAttribute('aria-label', l); let hold = null, rep = null;
        const go = () => set(clamp(f(get())));
        b.addEventListener('click', go);
        if (t !== '0') { b.addEventListener('pointerdown', () => { hold = setTimeout(() => { rep = setInterval(go, 70); }, 450); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, () => { clearTimeout(hold); clearInterval(rep); }); }
        w.appendChild(b);
      }
      host.appendChild(w); return w;
    }
  };
})();
