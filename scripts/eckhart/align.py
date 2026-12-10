import json, re
from clean import *
from seq import rom
def fuzzy(l):
    t = re.sub(r'^(?:\d+\s+)|(?:\s+\d+)$', '', l.strip())          # margin line numbers
    t = t.replace(' ', '').rstrip('.,;:')
    if not (1 <= len(t) <= 9): return None
    s = t
    for a, b in [('in','II'),('ra','III'),('m','III'),('u','II'),('U','II'),('n','II'),('r','I'),('!','I'),('l','I'),('1','I'),('i','I'),('j','I'),('J','I'),('|','I'),('G','C'),('x','X'),('v','V'),('c','C')]:
        s = s.replace(a, b)
    if not re.fullmatch(r'[IVXLC]+', s): return None
    return rom(s)
def stream(pages, book, lo, hi):
    """[(leaf, line_idx, text, para)] for leaves lo..hi"""
    out = []
    for leaf in range(lo, hi + 1):
        for k, (t, pi) in enumerate(page_lines(pages[leaf - 1], book)):
            out.append((leaf, k, t, pi))
    return out
def heads(st, lo_v, hi_v, prefix=''):
    """candidate (pos, value) for roman headings, filtered to an increasing sequence"""
    cand = []
    for i, (leaf, k, t, pi) in enumerate(st):
        v = fuzzy(t)
        if v and lo_v <= v <= hi_v: cand.append((i, v))
    # longest increasing subsequence on value (positions already increasing)
    n = len(cand); best = [1]*n; prev = [-1]*n
    for i in range(n):
        for j in range(i):
            if cand[j][1] < cand[i][1] and best[j] + 1 > best[i]:
                best[i] = best[j] + 1; prev[i] = j
    if not n: return {}
    i = max(range(n), key=lambda q: best[q]); out = []
    while i >= 0: out.append(cand[i]); i = prev[i]
    return {v: pos for pos, v in out[::-1]}
