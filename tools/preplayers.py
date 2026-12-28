"""Second round of players' takes (2026-12-28), into glass/samples/plus/ and manifest.json "plus":
  piano     Salamander Grand V3 (Alexander Holm, CC BY 3.0): v3 (soft) and v13 (loud) around the v8 set in piano/, C2-C7, every minor third
  alto      Karoryfer Weresax (CC0): the soft notes, and short tongued notes shaped from its second takes (it has no staccato takes)
  flute     VSCO 2 CE (CC0) staccato, two loudnesses, two takes each;  horn: the same
  python tools/preplayers.py SRC      SRC holds blobless clones of SalamanderGrandPiano, karoryfer.weresax and VSCO-2-CE
Pitch is measured (spectral peak of the strongest harmonics against the nominal note); levels are trims `lv` against the set each one joins."""
import json, os, re, subprocess, sys
import numpy as np
SRC = sys.argv[1]; S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'static/darwin/algo/glass/samples'); OUT = os.path.join(S, 'plus'); SR = 44100
os.makedirs(OUT, exist_ok=True); PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(np.float64)
def grab(repo, path):
    p = os.path.join(SRC, 'raw', path.replace('/', '__').replace('#', 's').replace(' ', '_'))
    if not os.path.exists(p) or not os.path.getsize(p):
        with open(p, 'wb') as o: subprocess.run(['git', '-C', os.path.join(SRC, repo), 'cat-file', 'blob', 'HEAD:' + path], stdout=o, check=True)
    return load(p)
def tree(repo): return subprocess.run(['git', '-C', os.path.join(SRC, repo), 'ls-tree', '-r', '--name-only', 'HEAD'], capture_output=True, text=True).stdout.split('\n')
def env(x, ms=5): h = int(SR * ms / 1000); return np.sqrt(np.array([(x[i:i + h] ** 2).mean() for i in range(0, max(1, len(x) - h), h)]) + 1e-12), h
def onset(x): e, h = env(x); return max(0, np.argmax(e > e.max() * 0.06) * h - int(SR * 0.008))
def db(a): return 20 * np.log10(a + 1e-9)
def pitch(x, m0):
    """cents off the nominal note, from the harmonics' peaks (any octave label is settled first)"""
    n = 1 << 18; w = x[:min(len(x), int(SR * 1.5))]; X = np.abs(np.fft.rfft(w * np.hanning(len(w)), n)); f = SR / n; best = None
    f0 = 440 * 2 ** ((m0 - 69) / 12); num = den = 0
    for k in (1, 2, 3, 4):
        a, b = int(f0 * k * 2 ** (-70 / 1200) / f), int(f0 * k * 2 ** (70 / 1200) / f) + 1
        if b >= len(X): break
        i = a + int(np.argmax(X[a:b])); num += X[i] * 1200 * np.log2(i * f / (f0 * k)); den += X[i]
    return num / den
def octave(x, m):
    n = 1 << 17; w = x[:SR]; X = np.abs(np.fft.rfft(w * np.hanning(len(w)), n)); sc = {}
    for o in (-24, -12, 0, 12, 24):
        f0 = 440 * 2 ** ((m + o - 69) / 12); pk = [X[int(f0 * k * .98 * n / SR):int(f0 * k * 1.02 * n / SR) + 2].max() if f0 * k * 1.02 < SR / 2 else 0 for k in range(1, 9)]; odd = pk[0] + pk[2] + pk[4]
        sc[o] = sum(pk) if odd > 0.12 * sum(pk) else 0
    return max(sc, key=sc.get)
def save(name, x, fade, kb=96):
    k = int(SR * fade); x = x.copy(); x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2; x[:64] *= np.linspace(0, 1, 64); x /= max(1, np.abs(x).max() / 0.97)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', f'{kb}k', os.path.join(OUT, name)], input=x.astype(np.float32).tobytes(), check=True); return 'plus/' + name
man = json.load(open(os.path.join(S, 'manifest.json'))); plus = {}
strike = lambda x: db(np.sqrt((x[:int(SR * .6)] ** 2).mean()))
# piano
names = {0: 'C', 3: 'D#', 6: 'F#', 9: 'A'}; now = {}
for lay, v in (('s', 3), ('f', 13)):
    L = []
    for m in range(36, 97, 3):
        n = names[m % 12] + str(m // 12 - 1); x = grab('SalamanderGrandPiano', f'Samples/{n}v{v}.flac'); x = x[onset(x):]; x = x[:int(SR * (9 if m < 60 else 7 if m < 78 else 4.5))]
        if m not in now: y = load(os.path.join(S, 'piano', n.replace('#', 's') + '.mp3')); now[m] = strike(y[onset(y):])
        g = 0.9 / max(np.abs(x).max(), 1e-6); g = min(g, 2.0); x = x * g
        L.append(dict(f=save(f'pf{lay}_{m}.mp3', x, 1.2), m=m, lv=round(10 ** ((now[m] - 1.4 - strike(x)) / 20), 3)))   # 1.4 dB under, so a harder strike never steps down
    plus['piano_' + lay] = L
# winds
def held(x): e, h = env(x, 10); return db(np.median(np.sort(e)[-len(e) // 2:]))
def ref(L): return [(e['m'], held(load(os.path.join(S, e['f']))) + db(e.get('lv', 1))) for e in L]
def line(R): a = np.array(R); return np.poly1d(np.polyfit(a[:, 0], a[:, 1], 1))
def add(key, takes, target, off, dur, fade, kb=80):
    L = []
    for name, x, m0 in takes:
        x = x[onset(x):]; m0 += octave(x, m0); x = x[:int(SR * dur(x))]; c = pitch(x, m0); x = x * min(4, 0.9 / np.abs(x).max()); m = round(m0 + c / 100, 3)
        L.append(dict(f=save(name, x, fade, kb), m=m, lv=round(10 ** ((target(m) + off - held(x)) / 20), 3)))
    plus[key] = sorted(L, key=lambda e: e['m']); print(key, len(L), [(e['m'], e['lv']) for e in plus[key]])
T = [t for t in tree('karoryfer.weresax') if t.endswith('_cnd.wav')]; NM = {n: i for i, n in enumerate(['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'])}
def al(dyn, rr):
    o = []
    for t in T:
        q = re.match(r'([a-g]b?)(\d)_([pf])_rr(\d)', os.path.basename(t))
        if q[3] == dyn and q[4] == rr: o.append((t, 12 * (int(q[2]) + 1) + NM[q[1]]))
    return sorted(o, key=lambda z: z[1])[::2]
AL = line(ref(man['xp']['alto']['p']))
add('alto_p', [(f'altop_{i:02d}.mp3', grab('karoryfer.weresax', t), m) for i, (t, m) in enumerate(al('p', '1'))], AL, -4, lambda x: min(5.0, len(x) / SR - 0.02), 0.25)
def tongued(x):                                              # a short note: blooms, leans back, and the tongue stops it
    x = x[onset(x):][:int(SR * 0.42)].copy(); n = len(x); t = np.arange(n) / SR; g = np.where(t < 0.07, 1, np.exp(-(t - 0.07) * 3.2)); s = 0.20; g *= np.where(t < s, 1, np.exp(-(t - s) / 0.035)); return x * g
for d, k, off in (('p', 'alto_sp', 0), ('f', 'alto_sf', 2)): add(k, [(f'altos{d}_{i:02d}.mp3', np.concatenate([np.zeros(400), tongued(grab('karoryfer.weresax', t))]), m) for i, (t, m) in enumerate(al(d, '2'))], AL, off - 1, lambda x: len(x) / SR, 0.04)
def vs(pat): return [(t, re.search(r'stac_([A-G]#?)(\d)_v(\d)_rr(\d)', t)) for t in tree('VSCO-2-CE') if pat in t and t.endswith('.wav')]
for nm, pat, tg in (('flute', 'Flute/stac/', man['ens']['flute']), ('horn', 'F Horn/stac/', man['xp']['horn']['p'])):
    R = line(ref(tg)); V = vs(pat); vmax = {}
    for t, q in V: k = q[1] + q[2]; vmax[k] = max(vmax.get(k, 0), int(q[3]))
    for lay, off in (('p', -1), ('f', 2)):
        tk = []
        for t, q in V:
            top = vmax[q[1] + q[2]]; want = top if lay == 'f' else max(1, top - 1)
            if int(q[3]) == want: tk.append((f'{nm}s{lay}_{q[1].replace("#", "s")}{q[2]}_{q[4]}.mp3', grab('VSCO-2-CE', t), 12 * (int(q[2]) + 1) + PC[q[1][0]] + ('#' in q[1])))
        def ln(x): e, h = env(x, 10); j = np.where(e > e.max() * 0.006)[0]; return min(1.1, (j[-1] + 2) * h / SR)
        add(f'{nm}_{"s" + lay}', tk, R, off, ln, 0.08)
man['plus'] = plus; raw = open(os.path.join(S, 'manifest.json')).read()
open(os.path.join(S, 'manifest.json'), 'w').write(json.dumps(man) + ('\n' if raw.endswith('\n') else ''))
print({k: len(v) for k, v in plus.items()}, 'piano lv', [e['lv'] for e in plus['piano_s']], [e['lv'] for e in plus['piano_f']])
