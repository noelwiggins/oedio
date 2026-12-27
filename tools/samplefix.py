"""Sample hygiene for the instrument library (glass/samples), in place:
  1. trim leading silence: a note whose sound starts more than 250 ms in (the Iowa cello takes start up to 2.7 s late) is cut to
     start 10 ms before its onset (onset = first point over 10% of the peak), so it plays on the beat;
  2. level sustained instruments (held, bowed): within each layer a note more than 6 dB off the layer's median level (measured
     over its first second of sound) is brought to within 3 dB, so a melody doesn't jump in volume between neighbouring notes.
python3 tools/samplefix.py LIST.json   (LIST: [{f, kind}], kind 'trim' or 'trim+level:<group>'); prints what it changed."""
import json, subprocess, sys, collections
import numpy as np, soundfile as sf, librosa
BASE = 'static/darwin/algo/glass/samples/'
jobs = json.load(open(sys.argv[1])); cache = {}
def load(f):
    if f not in cache: cache[f] = librosa.load(BASE + f, sr=None, mono=False)
    return cache[f]
def save(f, y, sr):
    sf.write('/tmp/fix.wav', y.T if y.ndim > 1 else y, sr)
    br = '160k' if y.ndim > 1 else '128k'
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', '/tmp/fix.wav', '-b:a', br, BASE + f])
changed = {}
for j in jobs:                                              # 1. onsets
    y, sr = load(j['f']); mono = y if y.ndim == 1 else y.mean(0); a = np.abs(mono)
    on = int(np.argmax(a > 0.1 * a.max())) if a.max() > 0 else 0
    if on > 0.25 * sr:
        cut = max(0, on - int(0.01 * sr)); y = y[..., cut:].copy(); n = int(0.015 * sr); y[..., :n] *= np.linspace(0, 1, n)
        cache[j['f']] = (y, sr); changed[j['f']] = f'trimmed {cut / sr:.2f}s'
groups = collections.defaultdict(list)
for j in jobs:
    if 'level:' in j['kind']: groups[j['kind'].split('level:')[1]].append(j['f'])
for g, fs in groups.items():                                # 2. levels
    lv = {}
    for f in fs:
        y, sr = cache[f] if f in cache else load(f); mono = y if y.ndim == 1 else y.mean(0)
        lv[f] = 20 * np.log10(np.sqrt(np.mean(mono[int(0.03 * sr): int(1.0 * sr)] ** 2)) + 1e-9)
    med = float(np.median(list(lv.values())))
    for f, l in lv.items():
        if abs(l - med) > 6:
            y, sr = cache[f]; tgt = med + (3 if l > med else -3); g_ = 10 ** ((tgt - l) / 20); y = y * g_
            pk = np.abs(y).max(); y = y * (0.98 / pk) if pk > 0.98 else y; cache[f] = (y, sr)
            changed[f] = (changed.get(f, '') + f' level {l:.0f}->{tgt:.0f} dB').strip()
for f, what in changed.items():
    y, sr = cache[f]; save(f, y, sr); print(f, what)
print(len(changed), 'files changed', file=sys.stderr)
