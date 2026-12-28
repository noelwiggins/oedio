"""Correct the pitch labels (`m`, a MIDI number) in glass/samples/manifest.json from measured recordings.

The first labels came from a detector that worked in whole samples at 22,050 Hz, so they drift further off the higher
the note (up to 35 cents on the top sax and trumpet notes), and a few were off by up to a half step. Two measurements
are taken of each recording: the harmonics' own peaks in a long spectrum, and YIN. A label moves only when both agree
within 10 cents and it is more than 3 cents out. Left alone: instruments that are tuned their own way (gamelan, mbira,
balafon, toy piano, talking drum), the choir, and noisy lines cut from 1920s records unless the two agree.

  python tools/pitchlabels.py measurements.json [--apply]      (measurements: {file: {fft, yin}} in cents from the label)
"""
import json, sys, os
MAN = os.path.join(os.path.dirname(__file__), '..', 'static/darwin/algo/glass/samples/manifest.json')
OWN = ('toy', 'saron', 'mbira', 'balafon', 'talk', 'choir', 'timp')

def main():
    meas = json.load(open(sys.argv[1])); raw = open(MAN).read(); man = json.loads(raw); moved = []; seen = {}
    def walk(o, path):
        if isinstance(o, list):
            for e in o:
                if isinstance(e, dict) and 'f' in e and 'm' in e: fix(e, path)
                elif isinstance(e, (dict, list)): walk(e, path)
        elif isinstance(o, dict):
            for k, v in o.items(): walk(v, path + [k])
    def fix(e, path):
        r = meas.get(e['f'])
        if not r or any(k in OWN for k in path) or r.get('fft') is None or r.get('yin') is None: return
        if abs(e['m'] - r['m']) > 1e-6: return                          # measured against another label
        a, b = r['fft'], r['yin'] - round(r['yin'] / 1200) * 1200
        c = (a + b) / 2
        if abs(a - b) > 10 or abs(c) <= 3: return
        new = round(e['m'] + c / 100, 3); moved.append((e['f'], e['m'], new, round(c, 1))); e['m'] = new
    walk(man, [])
    moved.sort(key=lambda t: -abs(t[3]))
    print(len(moved), 'labels corrected;', sum(abs(t[3]) > 10 for t in moved), 'were more than 10 cents out')
    if '--apply' in sys.argv:
        with open(MAN, 'w') as f: f.write(json.dumps(man, separators=(',', ':') if '", "' not in raw[:400] and '": ' not in raw[:400] else None) + ('\n' if raw.endswith('\n') else ''))
    json.dump(moved, open('/home/claude/audit/moved.json', 'w'))
main()
