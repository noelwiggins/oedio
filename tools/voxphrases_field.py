"""Cut sung phrases (2-6 s, bounded by breaths) out of a separated vocal stem.
usage: voxphrases.py <vocals.wav> <slug> <outdir> [n]  → <outdir>/<slug>_ph_NN.mp3; prints JSON [{f, m, dur}]
m = the semitone the phrase dwells on most (level-weighted), so a key can transpose it."""
import sys, json, subprocess, numpy as np, librosa
src, slug, outdir = sys.argv[1], sys.argv[2], sys.argv[3]; NK = int(sys.argv[4]) if len(sys.argv) > 4 else 6
BRIDGE = float(__import__('os').environ.get('BRIDGE', '0.18'))
MIND = float(__import__('os').environ.get('MIND', '1.8'))
VP = float(__import__('os').environ.get('VP', '0.1'))
MINHELD = float(__import__('os').environ.get('MINHELD', '0.55'))
SR = 22050; HOP = 256; fr = HOP / SR
y, _ = librosa.load(src, sr=SR, mono=True)
rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=HOP)[0]
f0, vflag, vprob = librosa.pyin(y, fmin=65, fmax=1100, sr=SR, frame_length=2048, hop_length=HOP); n = min(len(rms), len(f0)); rms = rms[:n]
loud = np.percentile(rms, 95); sm = np.convolve(rms, np.ones(9) / 9, 'same')
floor = np.percentile(sm, 12); GATE = float(__import__('os').environ.get('GATE', '0.22'))
act = sm > floor + (loud - floor) * GATE
# runs of activity, bridging gaps under 0.18 s (consonants); a gap of 0.18 s+ is a breath
runs = []; i = 0
while i < n:
    if not act[i]: i += 1; continue
    j = i
    while True:
        k = j + 1
        while k < n and act[k]: k += 1
        g = k
        while g < n and not act[g]: g += 1
        if g < n and (g - k) * fr < BRIDGE: j = g; continue
        j = k; break
    runs.append((i, j)); i = j
midi = 69 + 12 * np.log2(np.where(np.isfinite(f0[:n]), f0[:n], np.nan) / 440)
cand = []
for a, b in runs:
    d = (b - a) * fr
    if d < MIND: continue
    if d > 6.0:                                             # a long line: take its strongest 4.5 s window
        L = int(4.5 / fr); c = np.convolve(rms[a:b], np.ones(L), 'valid'); s = a + int(np.argmax(c)); a, b = s, s + L; d = 4.5
    v = (vflag[a:b] & (vprob[a:b] > VP)).mean()
    lv = rms[a:b].mean() / loud
    ok = np.isfinite(midi[a:b]) & vflag[a:b]
    if v < 0.45 or ok.sum() < 20: continue
    pcs = np.round(midi[a:b][ok]).astype(int); w = rms[a:b][ok]
    m = int(np.bincount(pcs - pcs.min(), weights=w).argmax() + pcs.min())
    mm = midi[a:b][ok]; jit = float(np.median(np.abs(np.diff(mm)))) if len(mm) > 3 else 9
    held = float((np.abs(np.diff(mm)) < 0.25).mean()) if len(mm) > 3 else 0
    if held < MINHELD: continue
    cand.append(dict(a=a, b=b, d=d, m=m, held=held, score=v * lv * min(d, 4) * (0.5 + held)))
cand.sort(key=lambda c: -c['score']); keep = []
for c in cand:
    if len(keep) >= NK: break
    keep.append(c)
keep.sort(key=lambda c: c['a'])
y44, _ = librosa.load(src, sr=44100, mono=True); out = []
for q, c in enumerate(keep):
    a = max(0, int((c['a'] * fr - 0.05) * 44100)); b = min(len(y44), int((c['b'] * fr + 0.15) * 44100))
    seg = y44[a:b].copy(); fi, fo = int(0.02 * 44100), int(0.15 * 44100)
    seg[:fi] *= np.linspace(0, 1, fi); seg[-fo:] *= np.linspace(1, 0, fo); seg *= 0.7 / (np.abs(seg).max() + 1e-9)
    name = f'{slug}_ph_{q:02d}.mp3'
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', '-', '-b:a', '160k', f'{outdir}/{name}'], input=seg.astype(np.float32).tobytes())
    out.append(dict(f='vox/' + name, m=c['m'], dur=round(len(seg) / 44100, 2), t=round(c['a'] * fr, 1), held=round(c['held'], 2)))
print(json.dumps(dict(slug=slug, cand=len(cand), ph=out)))
