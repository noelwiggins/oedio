"""Electric guitars from FreePats' Fender Stratocaster recordings (FSBS, CC0; github.com/freepats/electric-guitar-FSBS-*):
the guitar recorded note by note and played through an amp and effects rack (clean, jazz, crunch = dist1).
python3 tools/prepstrat.py SETDIR NAME OUT   → OUT/NAME_<m>.mp3 (6 s, faded), OUT/NAME_s_<m>.mp3 (0.35 s staccato), and
manifest JSON {p: [...], soft: [...], s: [...]} with each note's sounding pitch measured by pYIN (not the file name)."""
import glob, json, os, re, subprocess, sys
import numpy as np, soundfile as sf, librosa
SET, NAME, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True)
NOTE = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
man = {'p': [], 'soft': [], 's': []}
files = sorted(glob.glob(os.path.join(SET, 'samples', 'bridge', '*_01.flac')))
def enc(y, sr, f):
    sf.write('/tmp/strat.wav', y, sr); subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', '/tmp/strat.wav', '-ac', '1', '-b:a', '112k', f])
for f in files:
    b = os.path.basename(f); mm = re.match(r'([A-G]#?)(\d)_s\d_(soft_)?01\.flac', b)
    if not mm: continue
    nominal = 12 * (int(mm.group(2)) + 1) + NOTE[mm.group(1)]; soft = bool(mm.group(3))
    y, sr = librosa.load(f, sr=44100, mono=True)
    on = int(np.argmax(np.abs(y) > 0.02 * np.abs(y).max())); y = y[max(0, on - 64):]
    seg = librosa.resample(y[int(0.05 * sr): int(0.6 * sr)], orig_sr=sr, target_sr=22050)
    f0, vf, _ = librosa.pyin(seg, fmin=60, fmax=1400, sr=22050); ok = vf & ~np.isnan(f0)
    m = float(np.median(librosa.hz_to_midi(f0[ok]))) if ok.sum() > 3 else float(nominal)
    if abs(m - nominal) > 0.7: m = float(nominal)                           # an octave error from pYIN: trust the name
    L = y[: int(6 * sr)].copy(); n = int(0.4 * sr); L[-n:] *= np.linspace(1, 0, n) ** 2
    pk = 0.9 / (np.abs(L).max() + 1e-9); L *= pk
    tag = f'{NAME}{"_soft" if soft else ""}_{nominal}'
    enc(L, sr, os.path.join(OUT, tag + '.mp3')); (man['soft'] if soft else man['p']).append(dict(f=os.path.basename(OUT) + '/' + tag + '.mp3', m=round(m, 2)))
    if not soft:
        S = y[: int(0.42 * sr)].copy() * pk; k = int(0.12 * sr); S[-k:] *= np.linspace(1, 0, k) ** 2
        enc(S, sr, os.path.join(OUT, f'{NAME}_s_{nominal}.mp3')); man['s'].append(dict(f=os.path.basename(OUT) + f'/{NAME}_s_{nominal}.mp3', m=round(m, 2)))
for k in man: man[k].sort(key=lambda e: e['m'])
print(json.dumps(man))
print(NAME, len(man['p']), 'notes', len(man['soft']), 'soft', [e['m'] for e in man['p']], file=sys.stderr)
