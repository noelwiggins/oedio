"""Even out recording levels: writes a playback trim `lv` (linear gain) beside notes in glass/samples/manifest.json, read by core.js.

A soft and a loud set recorded 11-21 dB apart make the volume lurch when a note's strength crosses from one set to the
other. The gap is closed to 6 dB, more from the soft side, so a leading instrument keeps its place in the mix; notes that stick out
from their set's own line across the keyboard are brought most of the way back; short notes match the soft set's peak.
  python tools/samplelevels.py measurements.json [--apply]     (measurements: {file: {ref, pk}} in dB)
"""
import json, os, sys
import numpy as np
MAN = os.path.join(os.path.dirname(__file__), '..', 'static/darwin/algo/glass/samples/manifest.json')
# (soft set, loud set, short sets, measure): paths into the manifest
SETS = {
    'trumpet': ('jazz.trumpet.p', 'jazz.trumpet.f', ['jazz.trumpetstac.p'], ['jazz.trumpetvib.p'], 'ref'),
    'harmon': ('jazz.harmon.p', 'jazz.harmon.f', [], [], 'ref'),
    'tenor': ('jazz.tenor.p', 'jazz.tenor.f', ['jazz.tenorstac.p'], [], 'ref'),
    'trombone': ('xp.trombone.p', 'xp.trombone.f', ['waits.trombonestac.p'], [], 'ref'),
    'tuba': ('waits.tuba.p', 'waits.tuba.f', ['waits.tubastac.p'], [], 'ref'),
    'oboe': ('classic.oboe.p', 'classic.oboe.f', [], [], 'ref'), 'bassoon': ('classic.bassoon.p', 'classic.bassoon.f', [], [], 'ref'),
    'viola': ('velvet.viola.p', 'velvet.viola.f', [], [], 'ref'), 'vlns': ('classic.vlns.p', 'classic.vlns.f', [], [], 'ref'),
    'vcs': ('classic.vcs.p', 'classic.vcs.f', [], [], 'ref'), 'cb': ('classic.cb.p', 'classic.cb.f', [], [], 'ref'),
    'marimba': ('proc.marimba.p', 'proc.marimba.f', [], [], 'pk'), 'upiano': ('waits.upright.p', 'waits.upright.f', [], [], 'pk'),
    'vpizz': ('classic.vpizz.p', 'classic.vpizz.f', [], [], 'pk'), 'cpizz': ('classic.cpizz.p', 'classic.cpizz.f', [], [], 'pk'),
    'dantranh': ('xp.dantranh.p', 'xp.dantranh.f', [], [], 'pk'),
}

def main():
    M = json.load(open(sys.argv[1])); raw = open(MAN).read(); man = json.loads(raw)
    def get(p):
        o = man
        for k in p.split('.'): o = o[k]
        return o
    def line(L, key):                                        # the set's own level across the keyboard
        x = np.array([e['m'] for e in L]); y = np.array([M[e['f']][key] for e in L]); return y, np.polyval(np.polyfit(x, y, 1), x)
    for name, (ps, fs, shorts, vibs, key) in SETS.items():
        P, F = get(ps), get(fs); (py, pl), (fy, fl) = line(P, key), line(F, key)
        gap = float(np.median(fy) - np.median(py)); close = max(0.0, gap - 6)
        for L, y, l, d in ((P, py, pl, close * 0.7), (F, fy, fl, -close * 0.3)):
            for e, a, b in zip(L, y, l): e['lv'] = round(10 ** ((d + 0.75 * (b - a)) / 20), 3)
        for v in vibs:
            y, l = line(get(v), key)
            for e, a, b in zip(get(v), y, l): e['lv'] = round(10 ** ((close * 0.7 + 0.75 * (b - a)) / 20), 3)
        top = float(np.median([M[e['f']]['pk'] + 20 * np.log10(e['lv']) for e in P]))
        for v in shorts:
            y, l = line(get(v), 'pk'); d = top + 2 - float(np.median(y))
            for e, a, b in zip(get(v), y, l): e['lv'] = round(10 ** ((d + 0.75 * (b - a)) / 20), 3)
        print(f"{name:9s} loud over soft {gap:4.0f} dB -> {gap - close:3.0f} dB" + (f", short notes {d:+.0f} dB" if shorts else ''))
    if '--apply' in sys.argv: open(MAN, 'w').write(json.dumps(man) + ('\n' if raw.endswith('\n') else ''))
main()
