/* ChordShow: an optional chord chart on any on-screen keyboard. Pick a root and a chord type (the five on a beginner's
   chart: major, minor, major 7th, minor 7th, dominant 7th) and its keys light up: one voicing in root position in full
   colour (the notes to press), the same notes in other octaves outlined. "Follow the band" (where a band is playing)
   lights the chord the band is on, bar by bar.
   ChordShow.panel({ id, follow, onChange(chord|null), onPlay(chord) }) → element
   ChordShow.paint(keyEls, soundingOf(el) → midi, chord|null)    chord = { root pc, type, notes:[midi…] } chosen per keyboard
   ChordShow.identify(midiNotes) → { root, type } or null */
(function () {
  'use strict';
  const TYPES = [
    ['maj', 'Major', '', [0, 4, 7]], ['min', 'Minor', 'm', [0, 3, 7]], ['maj7', 'Major 7th', 'maj7', [0, 4, 7, 11]],
    ['min7', 'Minor 7th', 'm7', [0, 3, 7, 10]], ['dom7', 'Dominant 7th', '7', [0, 4, 7, 10]],
  ];
  const T = Object.fromEntries(TYPES.map(t => [t[0], t]));
  const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'], SHARP = { 1: 'C♯', 3: 'D♯', 6: 'F♯', 8: 'G♯', 10: 'A♯' };
  const NOTE = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const store = { get(k, d) { try { const v = localStorage.getItem('kb.ch.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('kb.ch.' + k, JSON.stringify(v)); } catch (e) { } } };
  function css() {
    if (document.getElementById('chordshow-css')) return; const s = document.createElement('style'); s.id = 'chordshow-css';
    s.textContent = `
    .chs { display: grid; gap: 10px; margin: 4px 0 10px; }
    .chs-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
    .chs label { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; min-height: 40px; }
    .chs select { min-height: 40px; border-radius: 10px; font-size: 15px; padding: 0 6px; }
    .chs-types { display: inline-flex; flex-wrap: wrap; max-width: 100%; border-radius: 20px; overflow: hidden; border: 1px solid var(--md-sys-color-outline, #888); }
    @media (max-width: 600px) { .chs-types { border-radius: 14px; } .chs-types button { flex: 1 1 30%; padding: 0 8px; } .chs-types button + button { border-left: 0; } .chs-types button { border: 0 !important; box-shadow: inset 0 0 0 .5px var(--md-sys-color-outline, #888); } }
    .chs-types button { min-height: 40px; padding: 0 12px; border: 0; background: transparent; color: inherit; font: 600 14px inherit; cursor: pointer; }
    .chs-types button + button { border-left: 1px solid var(--md-sys-color-outline, #888); }
    .chs-types button[aria-pressed="true"] { background: #2f8a55; color: #fff; }
    .chs-name { font-size: 15px; font-weight: 700; } .chs-name small { font-weight: 500; opacity: .75; margin-left: 6px; }
    .chs-play { min-height: 40px; padding: 0 16px; border-radius: 20px; border: 1px solid var(--md-sys-color-outline, #888); background: transparent; color: inherit; font: 600 14px inherit; cursor: pointer; }
    .chs[data-on="false"] .chs-more { display: none; }
    /* the keys: the voicing to press in green, the same notes in other octaves outlined, the root a darker green */
    .ch-key { background: #3aa363 !important; }
    .ch-key.ch-root { background: #23704a !important; }
    .ch-also { box-shadow: inset 0 -10px 0 #3aa363, inset 0 0 0 2px #3aa363 !important; }
    .ch-key span, .ch-key .lab { color: #fff !important; }
    @media (forced-colors: active) { .ch-key { forced-color-adjust: none; } }`;
    document.head.appendChild(s);
  }
  function make(root, type) { const t = T[type]; return { root, type, ivs: t[3], name: ROOTS[root] + t[2], long: ROOTS[root] + ' ' + t[1].toLowerCase(), notes: t[3].map(i => NOTE[(root + i) % 12]) }; }
  // one voicing in root position that fits the keyboard's range [lo, hi] of sounding pitches
  function voicing(ch, lo, hi) {
    const top = ch.ivs[ch.ivs.length - 1]; let r = lo + ((ch.root - lo) % 12 + 12) % 12;
    if (r + top > hi && r - 12 >= lo - 0) r -= 12; while (r + top > hi && r > lo) r -= 12;
    return ch.ivs.map(i => r + i);
  }
  function paint(keys, sounding, ch) {
    keys = [...keys]; keys.forEach(k => k.classList.remove('ch-key', 'ch-root', 'ch-also')); if (!ch || !keys.length) return [];
    const ms = keys.map(sounding), lo = Math.min(...ms), hi = Math.max(...ms), v = voicing(ch, lo, hi), pcs = ch.ivs.map(i => (ch.root + i) % 12);
    keys.forEach((k, i) => { const m = ms[i]; if (v.includes(m)) { k.classList.add('ch-key'); if (m === v[0]) k.classList.add('ch-root'); } else if (pcs.includes(((m % 12) + 12) % 12)) k.classList.add('ch-also'); });
    return v;
  }
  function identify(notes) {
    const pcs = [...new Set(notes.map(m => ((m % 12) + 12) % 12))];
    for (const r of [((notes[0] % 12) + 12) % 12, ...pcs]) for (const t of [...TYPES].reverse()) { const want = t[3].map(i => (r + i) % 12); if (want.every(p => pcs.includes(p)) && pcs.every(p => want.includes(p))) return { root: r, type: t[0] }; }
    for (const r of pcs) for (const t of TYPES) { const want = t[3].map(i => (r + i) % 12); if (want.every(p => pcs.includes(p))) return { root: r, type: t[0] }; }
    return null;
  }
  function panel(o) {
    css(); o = o || {};
    const el = document.createElement('div'); el.className = 'chs';
    const st = { on: store.get('on', false), root: store.get('root', 0), type: store.get('type', 'maj'), follow: !!o.follow && store.get('follow', false) };
    el.innerHTML = `<div class="chs-row"><label><input type="checkbox" class="chs-on"> Show chords</label>
      <span class="chs-more chs-name" aria-live="polite"></span></div>
      <div class="chs-row chs-more">
        <label>Chord <select class="chs-root" aria-label="Chord root">${ROOTS.map((n, i) => `<option value="${i}">${n}${SHARP[i] ? ' / ' + SHARP[i] : ''}</option>`).join('')}</select></label>
        <span class="chs-types" role="group" aria-label="Chord type">${TYPES.map(t => `<button type="button" data-t="${t[0]}" aria-pressed="false">${t[1]}</button>`).join('')}</span>
        <button type="button" class="chs-play">Play it</button>
        ${o.follow ? '<label><input type="checkbox" class="chs-follow"> Follow the band</label>' : ''}
      </div>`;
    const q = s => el.querySelector(s);
    let cur = null, followCh = null;
    function sync() {
      el.dataset.on = String(st.on); q('.chs-on').checked = st.on; q('.chs-root').value = String(st.root);
      el.querySelectorAll('.chs-types button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === st.type)));
      if (q('.chs-follow')) q('.chs-follow').checked = st.follow;
      cur = !st.on ? null : st.follow && followCh ? followCh : make(st.root, st.type);
      q('.chs-name').innerHTML = cur ? `${cur.name}<small>${cur.long}: ${cur.notes.join(' ')}</small>` : (st.on && st.follow ? 'Waiting for the band…' : '');
      if (o.onChange) o.onChange(cur);
    }
    q('.chs-on').addEventListener('change', e => { st.on = e.target.checked; store.set('on', st.on); sync(); });
    q('.chs-root').addEventListener('change', e => { st.root = +e.target.value; store.set('root', st.root); st.follow = false; sync(); });
    q('.chs-types').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.type = b.dataset.t; store.set('type', st.type); st.follow = false; sync(); });
    q('.chs-play').addEventListener('click', () => { if (cur && o.onPlay) o.onPlay(cur); });
    if (q('.chs-follow')) q('.chs-follow').addEventListener('change', e => { st.follow = e.target.checked; store.set('follow', st.follow); sync(); });
    el.follow = notes => { const id = identify(notes); if (!id) return; followCh = make(id.root, id.type); if (st.on && st.follow) sync(); };
    el.current = () => cur; el.sync = sync;
    setTimeout(sync, 0);
    return el;
  }
  window.ChordShow = { panel, paint, identify, voicing, make, TYPES };
})();
