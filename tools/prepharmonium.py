"""Harmonium (2026-12-29) into glass/samples/harmonium/ and manifest.json "harmonium":
  notes   the Euterpea Studio harmonium (Yale), sampled for Decent Sampler by Evan Yerburgh, CC0
          (github.com/evanyerburgh/euterpea-harmonium): chromatic C2-F5 (files named C1-F4, an octave low; F, G and G# missing in places), 8-10 s held notes; we keep every note C1-F4
          trimmed to 6 s from the onset, pitch measured (pYIN median over the steady part), level trims `lv` to the set's line
  drones  its three real drone stops, sounding C#3, D#3 and G#3 (22-27 s each), made into seamless 12 s loops
          (steady middle, last 1.5 s crossfaded equal-power into the start)
  python tools/prepharmonium.py SRC     SRC = a checkout of euterpea-harmonium"""
import json, os, re, subprocess, sys
import numpy as np, librosa
SRC = os.path.join(sys.argv[1], 'euterpea harmonium', 'Samples'); S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'static/darwin/algo/glass/samples'); OUT = os.path.join(S, 'harmonium'); SR = 44100
os.makedirs(OUT, exist_ok=True); PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(np.float64)
def env(x, ms=10): h = int(SR * ms / 1000); return np.sqrt(np.array([(x[i:i + h] ** 2).mean() for i in range(0, max(1, len(x) - h), h)]) + 1e-12), h
def onset(x): e, h = env(x, 5); return max(0, np.argmax(e > e.max() * 0.05) * h - int(SR * 0.01))
def db(a): return 20 * np.log10(a + 1e-9)
def held(x): e, h = env(x); return db(np.median(np.sort(e)[-len(e) // 2:]))
def save(name, x, fade, kb=96):
    k = int(SR * fade); x = x.copy()
    if fade: x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    x[:64] *= np.linspace(0, 1, 64); x /= max(1, np.abs(x).max() / 0.97)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', f'{kb}k', os.path.join(OUT, name)], input=x.astype(np.float32).tobytes(), check=True); return 'harmonium/' + name
def measure(x, m0):
    seg = x[int(SR * 0.8):int(SR * 3.8)]; f0, vf, vp = librosa.pyin(seg, fmin=librosa.midi_to_hz(m0 - 12), fmax=librosa.midi_to_hz(m0 + 12), sr=SR, frame_length=8192 if m0 < 40 else 4096)
    f = f0[vf & (vp > 0.3)]
    if len(f) <= 10: return None
    m = int(round(float(np.median(librosa.hz_to_midi(f))))); n = 1 << 19; X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), n)); df = SR / n; fr = 440 * 2 ** ((m - 69) / 12); num = den = 0
    for k in range(1, 9):                                     # the cents, from the strongest harmonics' peaks (parabolic)
        a, b = int(fr * k * 2 ** (-60 / 1200) / df), int(fr * k * 2 ** (60 / 1200) / df) + 1
        if b + 1 >= len(X): break
        i = a + int(np.argmax(X[a:b])); y0, y1, y2 = np.log(X[i - 1:i + 2] + 1e-9); d = 0.5 * (y0 - y2) / (y0 - 2 * y1 + y2)
        num += X[i] * 1200 * np.log2((i + d) * df / (fr * k)); den += X[i]
    return m + num / den / 100
notes = []
for fn in sorted(os.listdir(SRC)):
    q = re.match(r'Harmonium_([A-G])(#?)(\d)\.wav$', fn)
    if not q: continue
    m0 = 12 * (int(q[3]) + 2) + PC[q[1]] + (1 if q[2] else 0)    # the files are named an octave low: C1 sounds C2 (only its even harmonics are present)
    if not os.path.getsize(os.path.join(SRC, fn)): continue      # F3, G#1, G#2 are empty in the source
    x = load(os.path.join(SRC, fn)); x = x[onset(x):][:int(SR * 6)]
    m = measure(x, m0)
    if m is None or abs(m - m0) > 0.6: print('skip', fn, m); continue
    notes.append(dict(m0=m0, m=round(m, 3), x=x, h=held(x)))
notes.sort(key=lambda e: e['m0'])
a = np.array([(e['m0'], e['h']) for e in notes]); line = np.poly1d(np.polyfit(a[:, 0], a[:, 1], 1))
L = []
for e in notes:
    x = e['x'] * min(4, 0.9 / np.abs(e['x']).max())
    L.append(dict(f=save(f'hm_{e["m0"]}.mp3', x, 0.35), m=e['m'], lv=round(10 ** ((line(e['m0']) - held(x)) / 20), 3)))
print('notes', len(L), [(e['m'], e['lv']) for e in L])
D = []
for fn in sorted(os.listdir(SRC)):
    q = re.match(r'Harmonium_Drone_([A-G])(#?)(\d)\.wav$', fn)
    if not q: continue
    m0 = 12 * (int(q[3]) + 2) + PC[q[1]] + (1 if q[2] else 0); x = load(os.path.join(SRC, fn)); x = x[onset(x):]
    e, h = env(x, 50); ref = np.median(e[len(e) // 4: 3 * len(e) // 4]); ok = np.where(e > ref * 0.7)[0]
    a0 = ok[0] * h + int(SR * 2); a1 = ok[-1] * h - int(SR * 1); n = int(SR * 12); cf = int(SR * 1.5)
    a1 = min(a1, a0 + n + cf); seg = x[a0:a1]; n = len(seg) - cf
    t = np.linspace(0, np.pi / 2, cf); body = seg[:n].copy(); body[:cf] = seg[:cf] * np.sin(t) + seg[n:n + cf] * np.cos(t)   # end flows into the start
    m = measure(body, m0); body = body * (0.5 / np.sqrt((body ** 2).mean())) * 0.25
    D.append(dict(f=save(f'drone_{m0}.mp3', body, 0, 128), m=round(m or m0, 3), lv=1)); print('drone', fn, m, round(n / SR, 1))
man_p = os.path.join(S, 'manifest.json'); man = json.load(open(man_p)); man['harmonium'] = dict(p=L, drones=D)
json.dump(man, open(man_p, 'w'), separators=(',', ':')); print('ok')
