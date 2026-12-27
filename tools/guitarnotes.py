"""Cut playable guitar notes from a separated guitar stem (Demucs htdemucs_6s --two-stems guitar) of an old field recording.

python3 tools/guitarnotes.py NAME OUTDIR stemdir [stemdir ...]
Each stemdir holds guitar.wav and no_guitar.wav (or, for a voice-and-guitar disc split with htdemucs --two-stems vocals, GSTEM=no_vocals.wav VSTEM=vocals.wav). A note = an onset (backtracked) to the next onset, at most MAXLEN s; kept when
the pitch in its first 0.3 s is steady (pYIN, voiced ≥ 60%, s.d. ≤ 0.35 semitone), the attack rises out of quiet, and the voice
stem is quiet under it (little singing bleeding through). Best take per semitone, then roots ≥ 2 semitones apart (up to 16),
level-matched, faded, written as OUTDIR/NAME_<midi>.mp3; prints manifest JSON [{f, m}].  Knobs (env): MAXLEN=2.4 BLEED=0.5 MINLEN=0.35 SD=0.35 VOICED=0.6
"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf, librosa
NAME, OUT = sys.argv[1], sys.argv[2]; DIRS = sys.argv[3:]
MAXLEN = float(os.environ.get('MAXLEN', 2.4)); BLEED = float(os.environ.get('BLEED', 0.5)); MINLEN = float(os.environ.get('MINLEN', 0.35))
SD = float(os.environ.get('SD', 0.35)); VOICED = float(os.environ.get('VOICED', 0.6))
SR = 44100; cands = []
for d in DIRS:
    g, _ = librosa.load(os.path.join(d, os.environ.get('GSTEM', 'guitar.wav')), sr=SR, mono=True)
    v, _ = librosa.load(os.path.join(d, os.environ.get('VSTEM', 'no_guitar.wav')), sr=SR, mono=True)
    rms = lambda x: float(np.sqrt(np.mean(x * x)) + 1e-9)
    top = np.percentile(np.abs(g), 99.5)
    ons = librosa.onset.onset_detect(y=g, sr=SR, units='samples', backtrack=True, delta=0.12, wait=4)
    for k, on in enumerate(ons):
        end = min(len(g), ons[k + 1] if k + 1 < len(ons) else len(g), on + int(MAXLEN * SR))
        seg = g[on:end]
        if len(seg) < MINLEN * SR: continue
        head = seg[int(0.03 * SR): int(min(0.33, len(seg) / SR) * SR)]
        if rms(head) < 0.06 * top: continue
        pre = g[max(0, on - int(0.05 * SR)): on]
        if len(pre) and rms(pre) > 0.45 * rms(seg[:int(0.1 * SR)]): continue
        bleed = rms(v[on:end]) / rms(seg)
        if bleed > BLEED: continue
        f0, vf, vp = librosa.pyin(librosa.resample(head, orig_sr=SR, target_sr=22050), fmin=75, fmax=1100, sr=22050, frame_length=2048)
        ok = vf & ~np.isnan(f0)
        if ok.mean() < VOICED: continue
        mid = librosa.hz_to_midi(f0[ok]); sd = float(np.std(mid))
        if sd > SD: continue
        m = float(np.median(mid))
        cands.append(dict(seg=seg, m=m, score=(1 - sd) + 0.6 * min(1, len(seg) / SR / 1.2) - bleed + float(np.mean(vp[ok])), src=os.path.basename(d.rstrip('/')), t=on / SR))
best = {}
for c in cands:
    k = int(round(c['m']))
    if k not in best or c['score'] > best[k]['score']: best[k] = c
roots = []
for k in sorted(best, key=lambda k: -best[k]['score']):
    if all(abs(k - r) >= 2 for r in roots): roots.append(k)
    if len(roots) >= 16: break
roots.sort(); os.makedirs(OUT, exist_ok=True)
lv = np.median([np.sqrt(np.mean(best[k]['seg'][:int(0.3 * SR)] ** 2)) for k in roots]) if roots else 1
man = []
for k in roots:
    c = best[k]; s = c['seg'].copy()
    env = librosa.feature.rms(y=s, frame_length=2048, hop_length=512)[0]; pk = env.max()
    below = np.where(env[np.argmax(env):] < pk * 0.01)[0]                # cut once it has died 40 dB
    if len(below): s = s[: (np.argmax(env) + below[0]) * 512 + 2048]
    s *= (lv / (np.sqrt(np.mean(s[:int(0.3 * SR)] ** 2)) + 1e-9)) * 0.9
    s[:64] *= np.linspace(0, 1, 64); n = min(len(s), int(0.12 * SR)); s[-n:] *= np.linspace(1, 0, n) ** 2
    s = np.clip(s / max(1, np.abs(s).max() / 0.95), -1, 1)
    wav = f'/tmp/{NAME}_{k}.wav'; sf.write(wav, s, SR)
    f = os.path.join(OUT, f'{NAME}_{k}.mp3')
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', wav, '-b:a', '128k', f]); os.remove(wav)
    man.append(dict(f=f, m=round(c['m'], 2)))
    print(f'  {k:3d} {c["m"]:6.2f} {len(s)/SR:4.2f}s {c["src"]} @{c["t"]:.1f}s score {c["score"]:.2f}', file=sys.stderr)
print(f'{NAME}: {len(cands)} candidates, {len(best)} semitones, {len(roots)} roots', file=sys.stderr)
print(json.dumps(man))
