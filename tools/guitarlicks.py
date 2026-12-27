"""Cut guitar licks (2-5 s instrumental passages) from voice-and-guitar field recordings split with htdemucs --two-stems vocals.

python3 tools/guitarlicks.py NAME OUTDIR stemdir [stemdir ...]   (each holds no_vocals.wav and vocals.wav)
A lick = a stretch where the singer is silent (vocals stem under VQ of its loud level for ≥ 1.8 s) and the guitar plays,
cut at onsets into 2-5 s pieces; home note = the most-played semitone (pYIN, level-weighted) so the keys can move it like a
sung phrase. Keeps the N most even-level licks (up to 6), level-matched, faded; prints manifest JSON [{f, m, dur}].
Knobs (env): VQ=0.14 N=6
"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf, librosa
NAME, OUT = sys.argv[1], sys.argv[2]; DIRS = sys.argv[3:]
VQ = float(os.environ.get('VQ', 0.14)); N = int(os.environ.get('N', 6)); SR = 44100; HOP = 512
licks = []
for d in DIRS:
    g, _ = librosa.load(os.path.join(d, 'no_vocals.wav'), sr=SR); v, _ = librosa.load(os.path.join(d, 'vocals.wav'), sr=SR)
    eg = librosa.feature.rms(y=g, hop_length=HOP)[0]; ev = librosa.feature.rms(y=v, hop_length=HOP)[0]
    ev = np.convolve(ev, np.ones(9) / 9, 'same'); n = min(len(eg), len(ev)); eg, ev = eg[:n], ev[:n]
    quiet = (ev < VQ * np.percentile(ev, 95)) & (eg > 0.2 * np.percentile(eg, 95))
    ons = librosa.onset.onset_detect(y=g, sr=SR, hop_length=HOP, backtrack=True, units='frames')
    i = 0
    while i < n:
        if not quiet[i]: i += 1; continue
        j = i
        while j < n and quiet[j]: j += 1
        if (j - i) * HOP / SR >= 1.8:
            pts = [o for o in ons if i <= o < j] or [i]
            a = pts[0]
            while a < j - int(1.8 * SR / HOP):
                ends = [o for o in pts if 2.0 <= (o - a) * HOP / SR <= 5.0]
                b = ends[-1] if ends else min(j, a + int(5 * SR / HOP))
                if (b - a) * HOP / SR >= 1.8:
                    seg = g[a * HOP: b * HOP]; e = eg[a:b]
                    licks.append(dict(seg=seg, even=float(np.std(np.log(e + 1e-6))), src=os.path.basename(d.rstrip('/')), t=a * HOP / SR))
                a = b
        i = j
licks.sort(key=lambda L: L['even']); pick = licks[:N]
os.makedirs(OUT, exist_ok=True); man = []
lv = np.median([np.sqrt(np.mean(L['seg'] ** 2)) for L in pick]) if pick else 1
for k, L in enumerate(pick):
    s = L['seg'] * (lv / (np.sqrt(np.mean(L['seg'] ** 2)) + 1e-9)) * 0.5
    s[:256] *= np.linspace(0, 1, 256); m = min(len(s), int(0.25 * SR)); s[-m:] *= np.linspace(1, 0, m) ** 2
    s = np.clip(s / max(1, np.abs(s).max() / 0.95), -1, 1)
    f0, vf, _ = librosa.pyin(librosa.resample(s, orig_sr=SR, target_sr=22050), fmin=75, fmax=1100, sr=22050)
    ok = vf & ~np.isnan(f0); mids = np.round(librosa.hz_to_midi(f0[ok])).astype(int) if ok.any() else np.array([52])
    home = int(np.bincount(mids).argmax())
    wav = f'/tmp/{NAME}_l{k}.wav'; sf.write(wav, s, SR); f = os.path.join(OUT, f'{NAME}_lick_{k:02d}.mp3')
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', wav, '-b:a', '128k', f]); os.remove(wav)
    man.append(dict(f=f, m=home, dur=round(len(s) / SR, 2)))
    print(f'  lick {k}: {len(s)/SR:.1f}s home {home} from {L["src"]} @{L["t"]:.1f}s', file=sys.stderr)
print(f'{NAME}: {len(licks)} licks found, {len(pick)} kept', file=sys.stderr)
print(json.dumps(man))
