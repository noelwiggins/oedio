/* The artist stage: the engine's page (the same markup and scripts as the Darwin algo tabs, rendered hidden) is taken
   apart and rehoused in the cabinet. The picture goes in the playfield, Play and New performance in the tray, and every
   card into the drawer behind one of the tray keys: Sound, Band (Mix in the Studio), Keys, Voice, Learn, Save, About.
   Elements keep their ids and listeners, so the engines run unchanged. */
(function () {
  'use strict';
  const S = window.SS_STAGE, src = document.getElementById('ss-source'), $ = id => document.getElementById(id);
  const slot = k => document.querySelector(`[data-slot="${k}"]`);
  const cardOf = el => el && (el.closest('.ag-card') || el);
  const byH3 = t => { const h = [...src.querySelectorAll('.ag-card > h3')].find(x => x.firstChild && x.firstChild.textContent.trim() === t); return h && h.parentElement; };
  const put = (k, el) => { if (el) slot(k).appendChild(el); };
  const launch = $('ss-launch'), plateT = $('ss-plate-t'), plateS = $('ss-plate-s');

  if (S.glass) {
    $('ss-field').appendChild($('ag-stage'));
    const play = $('ag-play'), again = $('ag-restart'); play.className = 'go'; again.className = 'again'; launch.append(play, again);
    const pics = src.querySelector('.ag-pics'); if (pics) { const c = document.createElement('section'); c.className = 'ag-card'; c.innerHTML = '<h3>Picture</h3>'; c.appendChild(pics); put('sound', c); }
    put('sound', byH3('Performance')); put('sound', byH3('Glass'));
    put('band', byH3('Instrument and structure')); put('band', byH3('Mixer'));
    put('keys', src.querySelector('.kb-card'));
    put('voice', src.querySelector('.wr-card')); put('voice', byH3('Voice sampler'));
    put('learn', byH3('The numbers')); put('learn', $('ag-struct-card')); put('learn', src.querySelector('.ag-legend'));
    put('save', byH3('Record and export')); put('save', $('ag-replay'));
    const lede = src.querySelector('.lede'); if (lede) put('about', lede);
  } else {
    $('ss-field').appendChild($('pr-stage'));
    const play = $('pr-play'), again = $('pr-restart'); play.className = 'go'; again.className = 'again'; launch.append(play, again);
    put('sound', cardOf($('pr-controls')));
    put('band', cardOf($('pr-chips')));
    put('keys', src.querySelector('.kb-card'));
    put('voice', src.querySelector('.wr-card')); put('voice', src.querySelector('.ks-grid.ks-solo'));
    put('learn', $('pr-lab'));
    const seed = document.createElement('section'); seed.className = 'ag-card'; seed.innerHTML = '<h3>Seed</h3><p class="ag-read">Every performance comes from a number. Type one in to hear that performance again, on any device.</p>';
    const row = document.createElement('div'); row.className = 'ag-row'; row.append($('pr-seed-lab'), $('pr-seed-go'), $('pr-loadstat')); seed.appendChild(row); seed.appendChild($('pr-replay'));
    put('save', cardOf($('pr-rec'))); put('save', seed);
    const lede = src.querySelector('.lede'), cred = src.querySelector('.pr-credits'); put('about', lede); put('about', cred);
    const about = cardOf($('pr-rec')).querySelectorAll('p.ag-read'); if (about.length > 1) put('about', about[about.length - 1]);
  }
  // the Studio's artist pickers and mash-ups are built by mix.js once the page has loaded
  if (S.studio) {
    const late = () => { const a = $('mx-artists'), sc = $('mx-scenes'), band = slot('band'); if (a && !band.contains(a)) { const top = document.createElement('div'); top.className = 'cols'; top.style.marginBottom = '22px'; top.append(a); if (sc) top.append(sc); band.prepend(top); } };
    document.addEventListener('DOMContentLoaded', () => setTimeout(late, 0)); window.addEventListener('load', late);
  }

  // the tray's nameplate follows the play button and the engine's own one-line description
  const play = launch.querySelector('.go');
  const note = $('pr-note');
  const sync = () => {
    const on = /pause/i.test(play.textContent);
    plateT.textContent = on ? 'Now playing' : (play.disabled ? 'Loading…' : 'Press the red button');
    if (note && note.textContent.trim()) plateS.textContent = note.textContent.trim();
  };
  new MutationObserver(sync).observe(play, { childList: true, characterData: true, subtree: true, attributes: true });
  if (note) new MutationObserver(sync).observe(note, { childList: true, characterData: true, subtree: true });

  // the keys: one drawer at a time; the same key again closes it; #keys in the address opens one
  const keys = [...document.querySelectorAll('.key')];
  function open(id, scroll) {
    for (const k of keys) { const on = k.dataset.panel === id; k.setAttribute('aria-selected', on); $('panel-' + k.dataset.panel).hidden = !on; }
    if (id) { history.replaceState(null, '', '#' + id); window.dispatchEvent(new Event('resize'));
      const p = $('panel-' + id), r = p.getBoundingClientRect(); if (scroll && r.top > innerHeight - 120) p.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
    else history.replaceState(null, '', location.pathname + location.search);
  }
  keys.forEach(k => k.addEventListener('click', () => open(k.getAttribute('aria-selected') === 'true' ? null : k.dataset.panel, true)));
  keys.forEach((k, i) => k.addEventListener('keydown', e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const n = keys[(i + (e.key === 'ArrowRight' ? 1 : keys.length - 1)) % keys.length]; n.focus(); n.click(); }));
  const want = location.hash.slice(1);
  open(keys.some(k => k.dataset.panel === want) ? want : (S.studio ? 'band' : 'sound'), false);
  // the rest of the engine page stays hidden (the Studio builds into it)
})();
