import json, re, sys
from align import *
import os
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'static', 'reader-data') + '/'
P = json.load(open('deutschemystiker02pfei.json')); E = json.load(open('meistereckhart0001eckh.json'))
pnE = {int(x['pageNumber']): x['leafNum'] for x in json.load(open('meistereckhart0001eckh.pn.json'))['pages'] if x['pageNumber'].isdigit()}
SUB_S = {9, 10, 12, 15, 19, 43, 46, 58, 72, 89}           # Evans, Introduction pp. xiii-xiv: substitutes for Pfeiffer's sermons
SUB_T = {1, 8, 17}                                        # ... and tractates (II, xix is an addition)
def roman(n):
    s = ''
    for v, r in [(100,'C'),(90,'XC'),(50,'L'),(40,'XL'),(10,'X'),(9,'IX'),(5,'V'),(4,'IV'),(1,'I')]:
        while n >= v: s += r; n -= v
    return s

# whole-book streams (leaf, line, text, para)
PS = stream(P, 'P', 1, len(P)); ES = stream(E, 'E', 1, len(E))
def pos_of(st, leaf, value=None, lo_v=1, hi_v=200):
    """stream index of a heading on `leaf` (the line reading as `value`), else the leaf's first line"""
    idx = [i for i, x in enumerate(st) if x[0] == leaf]
    if not idx:
        nxt = [i for i, x in enumerate(st) if x[0] > leaf]; return nxt[0] if nxt else len(st)
    if value is not None:
        for i in idx:
            if fuzzy(st[i][2]) == value: return i
    return idx[0]
def sub_heads(st, lo_leaf, hi_leaf, lo_v, hi_v):
    a = pos_of(st, lo_leaf); b = pos_of(st, hi_leaf + 1)
    h = heads(st[a:b], lo_v, hi_v); return {v: a + i for v, i in h.items()}

# ── anchors: key -> (P stream index, E stream index); a key missing on either side merges into the previous segment ──
A = {}
A['front'] = (pos_of(PS, 9), next(i for i, x in enumerate(ES) if x[0] == 9 and 'PREFACE' in x[2]))
A['skipP'] = (pos_of(PS, 17), pos_of(ES, 15))                        # Pfeiffer's part title; Evans's own introduction, bibliography, contents
A['pre'] = (pos_of(PS, 18), pos_of(ES, 25) + 2)
hp = sub_heads(PS, 19, 386, 1, 110); hp[1] = pos_of(PS, 19)
he = sub_heads(ES, 25, 288, 1, 104); he[1] = pos_of(ES, 27, 1)
E_CONTENTS = {28:103,29:104,30:105,32:110,33:116,34:118,35:119,36:122,37:124,38:126,39:128,40:131,41:134,42:137,43:140,44:142,45:143,46:146,47:147,
  48:149,49:151,50:153,51:156,52:158,53:160,54:161,55:163,56:166,57:168,58:170,59:173,60:176,61:177,62:178,63:180,64:182,65:184,66:188,67:190,68:193,
  69:195,70:198,71:198,72:199,73:201,74:203,75:207}
for v, leaf in E_CONTENTS.items():
    if v not in he: he[v] = pos_of(ES, leaf, v)
for v in range(1, 111):
    A[f'S{v}'] = (hp.get(v), he.get(v) if v <= 104 else 'none')
P_T = {1:389,2:398,3:410,4:432,5:435,6:464,7:491,8:494,9:499,10:509,11:511,12:532,13:537,14:543,16:558,17:559,18:594}
E_T = {1:289,2:291,3:303,4:330,5:332,6:336,7:358,8:360,9:364,10:372,11:374,12:392,13:395,14:401,15:406,16:413,17:414,18:420}
for v in range(1, 19):
    pi = pos_of(PS, P_T[v], v) if v in P_T else None
    ei = pos_of(ES, E_T[v], v) if v in E_T else None
    A[f'T{v}'] = (pi, ei)
A['T19'] = (None, pos_of(ES, 432, 19))                       # Evans only
A['SAY'] = (pos_of(PS, 611), pos_of(ES, 439))
A['LP'] = (pos_of(PS, 645), pos_of(ES, 467))
A['END'] = (pos_of(PS, 703), max(i for i, x in enumerate(ES) if x[0] <= 505) + 1)

order = ['front', 'skipP', 'pre'] + [f'S{v}' for v in range(1, 111)] + [f'T{v}' for v in range(1, 20)] + ['SAY', 'LP', 'END']
# keep anchors present (and increasing) on both sides; P-only keys become notes; E-only keys are cut out
segs = []; lastP = lastE = -1
for k in order:
    p, e = A[k]
    if p is not None and p <= lastP: p = None
    if e not in (None, 'none') and e <= lastE: e = None
    if p is not None and e is not None:
        segs.append([k, p, e]); lastP = p
        if e != 'none': lastE = e
    elif p is None and e not in (None, 'none') and k == 'T19':
        segs.append([k, None, e]); lastE = e
print('anchored', len(segs), 'of', len(order))

def sentences(text):
    return [s for s in re.split(r'(?<=[.!?;:])\s+(?=[A-Z‘“"(\[])', text) if s.strip()]
out = {leaf: [] for leaf in range(1, len(P) + 1)}
def note(leaf, s): out[leaf].append('[' + s + ']')
for n, (k, p0, e0) in enumerate(segs[:-1]):
    nk, p1, e1 = segs[n + 1]
    if p0 is None: continue                                  # Evans-only segment (handled as a note)
    if p1 is None: p1 = next(s[1] for s in segs[n + 1:] if s[1] is not None)
    if e1 in (None, 'none'): e1 = next((s[2] for s in segs[n + 1:] if s[2] not in (None, 'none')), len(ES))
    pl = PS[p0:p1]
    leaves = sorted({x[0] for x in pl})
    if k == 'skipP' or e0 == 'none':
        if e0 == 'none' and leaves: note(leaves[0], f'Evans leaves out Pfeiffer\'s sermon {k[1:]}, one of the six last sermons he judged doubtful.')
        continue
    if re.fullmatch(r'S\d+', k) and int(k[1:]) in SUB_S:
        note(leaves[0], f'Evans put a different piece in place of Pfeiffer\'s sermon {roman(int(k[1:]))} (see his introduction, pp. xiii–xiv), so the English that follows does not translate the page opposite.')
    if re.fullmatch(r'T\d+', k) and int(k[1:]) in SUB_T:
        note(leaves[0], f'Evans put a different piece in place of Pfeiffer\'s tractate {roman(int(k[1:]))}, so the English that follows does not translate the page opposite.')
    w = {lf: 0 for lf in leaves}
    for x in pl: w[x[0]] += len(x[2])
    tot = sum(w.values()) or 1
    el = ES[e0:e1]
    # paragraphs of the Evans segment, sentence by sentence
    paras = join([(x[2], (x[0], x[3])) for x in el]).split('\n\n')
    units = []
    for pi, para in enumerate(paras):
        for s in sentences(para): units.append((pi, s))
    L = sum(len(s) for _, s in units) or 1
    cum = 0; cuts = []; acc = 0
    for lf in leaves: acc += w[lf] / tot; cuts.append((acc, lf))
    cur_leaf = None; buf = []; last_pi = None
    def flush():
        if buf and cur_leaf: out[cur_leaf].append(' '.join(buf))
    for pi, s in units:
        mid = (cum + len(s) / 2) / L; cum += len(s)
        lf = next(l for a, l in cuts if mid <= a + 1e-9) if mid <= cuts[-1][0] else cuts[-1][1]
        if lf != cur_leaf or pi != last_pi:
            flush(); buf = []; cur_leaf = lf; last_pi = pi
        buf.append(s)
    flush()
# Evans-only tractate XIX: a note on the last page of tractate XVIII
t18_last = max(x[0] for x in PS[A['T18'][0]:A['SAY'][0]])
note(t18_last, 'Evans adds here a nineteenth tractate, "The Beatific Vision", from a source other than Pfeiffer (his p. 408); it has no counterpart in this volume.')

img = {p['page']: p['image'] for p in json.load(open(OUT + 'eckhart-pfeiffer-1857.json'))}
aligned = [{'page': lf, 'text': '\n\n'.join(out[lf]), 'image': img.get(lf, '')} for lf in range(1, len(P) + 1)]
json.dump(aligned, open(OUT + 'eckhart-pfeiffer-1857-evans.json', 'w'), ensure_ascii=False)
print('aligned pages with text', sum(1 for a in aligned if a['text']))

# plain OCR layers
def ocr_layer(pages, book, facs, outslug):
    img = {p['page']: p['image'] for p in json.load(open(OUT + facs + '.json'))}
    res = [{'page': i + 1, 'text': join(page_lines(pg, book)), 'image': img.get(i + 1, '')} for i, pg in enumerate(pages)]
    json.dump(res, open(OUT + outslug + '.json', 'w'), ensure_ascii=False)
    print(outslug, len(res), sum(1 for r in res if r['text']))
ocr_layer(P, 'P', 'eckhart-pfeiffer-1857', 'eckhart-pfeiffer-1857-transcription')
ocr_layer(E, 'E', 'eckhart-evans-1924', 'eckhart-evans-1924-transcription')
for v in ('1', '2'):
    B = json.load(open(f'schriftenundpred0{v}eckhuoft.json'))
    ocr_layer(B, 'B', f'eckhart-buettner-1903-v{v}', f'eckhart-buettner-1903-v{v}-transcription')
json.dump(segs, open('segs.json', 'w'))
