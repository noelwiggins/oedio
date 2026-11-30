/* Analysis views for MixStroll: the shared Form, Notes and Pitch, read layer by layer, and a Layers view: who plays what,
   how much, and how far each layer's notes were bent to the leading harmony. */
(function () {
  'use strict';
  const Lab = window.ProcLab, M = window.MixStroll, { PAL, INK, DIM, FAINT, mmss } = Lab.util;
  const sec = v => v ? (v.section || v.stage || v.scene || v.sec !== undefined && ('section ' + v.sec) || v.album || v.piece || '') : '';
  Lab.config = {
    quarter: 4, swing: false,
    title: P => { const s = P.settings(); return [1, 2, 3, 4].map(k => s['L' + k]).filter(e => e && e !== 'none').map(e => M.ENG[e].label).join(' + '); },
    form: [1, 2, 3, 4].map(k => ({ label: 'Layer ' + k, get: v => { const L = v.layers && v.layers[k - 1]; return L ? `${L.label}: ${sec(L.view)}` : ''; } })).concat([{ label: 'Harmony', get: v => v.harmony ? v.harmony.name : 'free' }]),
    why(f) {
      const k = f.e.notes.find(n => n[0] === f.inst && n[1] === f.m) || [], L = f.e.view.layers && f.e.view.layers[(k[8] || 1) - 1];
      const H = f.e.view.harmony;
      return `${L ? `Layer ${k[8]} (${L.label})` : ''}${H ? ` · harmony from layer ${H.from}: ${H.name}${H.tones.includes(((f.m % 12) + 12) % 12) ? ', a chord tone' : H.scale.includes(((f.m % 12) + 12) % 12) ? ', in the scale' : ''}` : ''}.`;
    },
  };
  Lab.add({
    id: 'layers', label: 'Layers',
    about: 'Each layer, its engine and what it is playing: for each role (drums, bass, harmony, lead) the notes it played in the last thirty seconds (a dash where the role is switched off), how many of its notes were bent to fit the leading harmony (a layer that bends few notes already sits in that key; one that bends many is being pulled into it), and its level.',
    draw(cx, W, H, S) {
      const sc = W / 1000, s = S.settings, now = S.now, notes = S.notesIn(now - 30, now).filter(f => f.t <= now);
      const e = S.entryAt(now) >= 0 ? S.tl[S.entryAt(now)] : null, v = e && e.view;
      const x0 = 30 * sc, cols = [190, 150, 150, 150, 150, 170], heads = ['Layer', 'Drums', 'Bass', 'Harmony', 'Lead', 'Bent to fit'];
      cx.textBaseline = 'middle'; cx.textAlign = 'left'; cx.font = `600 ${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM;
      let x = x0; heads.forEach((h, i) => { cx.fillText(h, x, 26 * sc); x += cols[i] * sc; });
      for (let k = 1; k <= 4; k++) {
        const eng = s['L' + k], y = 60 * sc + (k - 1) * 58 * sc; if (!eng || eng === 'none') { cx.fillStyle = FAINT; cx.fillRect(x0, y - 20 * sc, W - 60 * sc, 40 * sc); cx.fillStyle = DIM; cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`Layer ${k}: none`, x0 + 10 * sc, y); continue; }
        const mine = notes.filter(f => { const n = f.e.notes.find(n => n[0] === f.inst && n[1] === f.m && (n[5] || 0) === f.off); return n && n[8] === k; });
        const by = {}; for (const f of mine) { const r = M.roleOf(eng, [f.inst, f.m, f.len, f.vel, f.part]); by[r] = (by[r] || 0) + 1; }
        cx.fillStyle = ['#e8a23a', '#7fb7d9', '#6fc2a6', '#c8b6ff'][k - 1]; cx.fillRect(x0, y - 20 * sc, 4 * sc, 40 * sc);
        cx.fillStyle = INK; cx.font = `600 ${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`${k} · ${M.ENG[eng].label}`, x0 + 12 * sc, y - 7 * sc);
        cx.font = `${Math.round(11 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillStyle = DIM; cx.fillText(`level ${s['L' + k + '.gain']}%${s.harmony === 'L' + k ? ' · leads the harmony' : ''}`, x0 + 12 * sc, y + 10 * sc);
        let xx = x0 + cols[0] * sc;
        M.ROLES.forEach((r, i) => { const on = s[`L${k}.r.${r}`]; cx.fillStyle = on ? INK : DIM; cx.font = `${Math.round(13 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(on ? String(by[r] || 0) : '—', xx, y); if (on && by[r]) { cx.fillStyle = PAL[i]; cx.fillRect(xx + 40 * sc, y - 4 * sc, Math.min(90 * sc, by[r] / 4 * sc), 8 * sc); } xx += cols[i + 1] * sc; });
        const fit = v ? v.fit[k - 1] : 0, cnt = v ? v.count[k - 1] : 0;
        cx.fillStyle = INK; cx.fillText(s.harmony === 'L' + k || s.harmony === 'free' || s[`L${k}.follow`] === false ? '—' : cnt ? `${Math.round(100 * fit / cnt)}% of ${cnt}` : '0', xx, y);
      }
      if (v && v.harmony) { cx.fillStyle = DIM; cx.font = `${Math.round(12 * sc)}px "IBM Plex Sans", sans-serif`; cx.fillText(`Harmony now (from layer ${v.harmony.from}): ${v.harmony.name}`, x0, H - 20 * sc); }
      return [1, 2, 3, 4].filter(k => s['L' + k] && s['L' + k] !== 'none').map(k => M.ENG[s['L' + k]].label).join(' + ');
    },
  });
})();
