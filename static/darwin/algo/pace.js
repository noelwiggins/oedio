/* Pace: the listener's footfall as a tempo. Steps are found in the phone's motion sensor (the bounce of each footfall
   in the acceleration, filtered, a peak at least a quarter second after the last); the pace is the median of the last
   eight steps, in steps per minute. Where there is no sensor (a computer, a treadmill handrail) the beat can be tapped.
   Pace.start(onPace) → Promise<'sensor'|'tap'>   onPace(spm, source) whenever the pace settles on a new value
   Pace.stop()   Pace.tap()   Pace.spm   Pace.on
   The screen is kept awake while it listens: browsers stop the motion sensor when the screen goes dark. */
(function () {
  'use strict';
  let on = false, cb = null, spm = 0, wake = null, last = 0, iv = [], src = '';
  // a band-pass on the acceleration's size: a slow average removed (gravity, posture), a fast one kept (the bounce)
  let slow = 9.8, fast = 0, prev = 0, prev2 = 0, peakMin = 1.2, floorT = 0;
  function settle(t, power) {
    if (api.onStep) { try { api.onStep(t, power || 2); } catch (e) { } }   // every footfall, as it lands (Stroll's snow)
    if (last) { const d = t - last; if (d > 230 && d < 1400) { iv.push(d); if (iv.length > 8) iv.shift(); } else if (d >= 1400) iv = []; }
    last = t; if (iv.length < 4) return;
    const m = iv.slice().sort((a, b) => a - b)[iv.length >> 1], v = Math.round(60000 / m);
    if (!spm || Math.abs(v - spm) >= 2) { spm = v; cb && cb(spm, src); }
  }
  function motion(e) {
    const a = e.accelerationIncludingGravity || e.acceleration; if (!a || a.x === null) return;
    const g = Math.hypot(a.x || 0, a.y || 0, a.z || 0), t = e.timeStamp || performance.now();
    slow += (g - slow) * 0.02; const x = g - slow; fast += (x - fast) * 0.35;
    // a peak: the filtered bounce rose and has just turned down, high enough above the recent level, not too soon after the last
    if (prev > prev2 && prev > fast && prev > peakMin && t - floorT > 250) { floorT = t; settle(t, prev); peakMin = Math.max(0.9, prev * 0.45); }
    else peakMin = Math.max(0.9, peakMin * 0.995);
    prev2 = prev; prev = fast;
  }
  async function keepAwake() { try { if ('wakeLock' in navigator) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (e) { } }
  document.addEventListener('visibilitychange', () => { if (on && document.visibilityState === 'visible' && !wake) keepAwake(); });
  async function start(onPace) {
    cb = onPace; on = true; spm = 0; iv = []; last = 0; src = 'tap';
    if (typeof DeviceMotionEvent !== 'undefined') {
      let ok = true;
      if (typeof DeviceMotionEvent.requestPermission === 'function') { try { ok = (await DeviceMotionEvent.requestPermission()) === 'granted'; } catch (e) { ok = false; } }   // iPhone asks first
      if (ok) {
        src = 'sensor'; window.addEventListener('devicemotion', motion);
        // a computer reports the event type but never fires it: after a moment with nothing, it is the tap
        // a computer may send one empty reading, or the same reading over and over: only readings that move count as a sensor
        let got = false, seen = null; const probe = e => { const a = e.accelerationIncludingGravity; if (!a || a.x === null || a.z === null) return; const v = (a.x || 0) + (a.y || 0) * 3 + (a.z || 0) * 7;
          if (seen !== null && Math.abs(v - seen) > 0.05) { got = true; window.removeEventListener('devicemotion', probe); } seen = v; };
        window.addEventListener('devicemotion', probe);
        await new Promise(r => setTimeout(r, 1200)); if (!got) { window.removeEventListener('devicemotion', motion); window.removeEventListener('devicemotion', probe); src = 'tap'; }
      }
    }
    keepAwake(); return src;
  }
  function stop() { on = false; cb = null; window.removeEventListener('devicemotion', motion); if (wake) { try { wake.release(); } catch (e) { } wake = null; } }
  function tap() { if (!on) return; src = src || 'tap'; settle(performance.now(), 2.5); }
  // ── the button beside Play, and the matching: whichever of one beat per step, one per two steps or two per step is
  // nearest the piece's own tempo, so a ballad is not turned into a sprint; held between half and double speed ──
  //   attach(after, { natural() → the piece's beats per minute, set(factor), id })
  function attach(after, o) {
    if (!after) return null;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn tonal pr-pace'; b.id = o.id || 'pr-pace';
    b.title = 'Match the music to your steps: run, walk or dance with the phone on you and the tempo follows your pace. On a computer, tap the beat instead.';
    const tapB = document.createElement('button'); tapB.type = 'button'; tapB.className = 'btn tonal pr-pace-tap'; tapB.textContent = 'Tap'; tapB.hidden = true; tapB.title = 'Tap with each step (or press T)';
    const msg = document.createElement('p'); msg.className = 'pr-pace-msg'; msg.setAttribute('role', 'status'); msg.hidden = true;
    after.after(b, tapB); (after.closest('.launch, .ag-row, .rh-transport') || after.parentElement).after(msg);
    let cur = 1;
    const show = () => { b.setAttribute('aria-pressed', String(on));
      b.innerHTML = on ? `<span class="pp-dot" aria-hidden="true"></span><span>${spm ? spm + ' steps/min' : 'Listening…'}</span>` : '<svg class="pp-shoe" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3.5c1.6 0 2.6 1.6 2.4 3.6-.2 2-1.4 3.4-2.9 3.3S5.7 8.8 6 6.8c.3-2 1.1-3.3 2.5-3.3zM6.3 12.2c1.3-.1 2.3.8 2.3 2.1 0 1.6-1 2.5-2.3 2.5S4 16 4 14.6c0-1.3 1-2.3 2.3-2.4zM16 8.8c1.5 0 2.4 1.5 2.2 3.4-.2 1.9-1.3 3.2-2.7 3.1s-2.2-1.5-2-3.3c.2-1.9 1.1-3.2 2.5-3.2zm-2.1 8.7c1.2-.1 2.2.8 2.2 2s-.9 2.2-2.1 2.3-2.1-.7-2.1-1.9.9-2.3 2-2.4z"/></svg><span>Match my pace</span>';
      b.setAttribute('aria-label', on ? `Matching your pace${spm ? ': ' + spm + ' steps a minute' : ''}. Press to stop` : 'Match the music to your pace'); };
    const say = t => { msg.hidden = !t; msg.textContent = t || ''; };
    function onPace(v, source) {
      const nat = Math.max(30, o.natural() || 100), c = [v, v / 2, v * 2].sort((x, y) => Math.abs(Math.log(x / nat)) - Math.abs(Math.log(y / nat)))[0];
      const f = Math.round(Math.max(0.5, Math.min(2, c / nat)) * 1000) / 1000;
      if (Math.abs(f - cur) / cur > 0.02) { cur = f; o.set(f); }
      show(); say(`${v} steps a minute: the music is at ${Math.round(nat * f)} beats a minute${c < v ? ' (one beat every two steps)' : c > v ? ' (two beats a step)' : ''}.`);
    }
    b.addEventListener('click', async () => {
      if (on) { stop(); cur = 1; o.set(1); tapB.hidden = true; show(); say(''); return; }
      show(); const s = await start(onPace); show();
      tapB.hidden = s !== 'tap';
      say(s === 'sensor' ? 'Start moving: after four steps the music follows your pace. Keep the screen on, with the phone in a pocket or on an armband.' : 'No motion sensor here: tap the beat with each step (or press T), and the music follows after four taps.');
    });
    tapB.addEventListener('click', () => tap());
    document.addEventListener('keydown', e => { if (on && src === 'tap' && (e.key === 't' || e.key === 'T') && !e.target.closest('input, select, textarea')) { e.preventDefault(); tap(); tapB.classList.add('on'); setTimeout(() => tapB.classList.remove('on'), 90); } });
    show(); return b;
  }
  const api = { attach, start, stop, tap, onStep: null, get spm() { return spm; }, get on() { return on; }, get source() { return src; } };
  window.Pace = api;
})();
