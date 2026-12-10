import json,re
def rom(s):
    s=s.upper().replace('L','L')
    v={'I':1,'V':5,'X':10,'L':50,'C':100}
    if not s or any(c not in v for c in s): return None
    t=0
    for i,c in enumerate(s):
        t+= -v[c] if i+1<len(s) and v[s[i+1]]>v[c] else v[c]
    return t
def norm(l):
    l=l.strip().replace(' ','').rstrip('.').rstrip(',')
    l=l.replace('l','I').replace('1','I').replace('Vill','VIII').replace('TI','II')
    return l
def lines(pg): return [l.strip() for p in pg for l in p]
def detect(P, lo, hi, maxlen=8):
    out=[]
    for i in range(lo-1,hi):
        for l in lines(P[i]):
            n=norm(l)
            if 1<=len(n)<=maxlen and re.fullmatch(r'[IVXLC]+',n) and l.strip().endswith(('.','')):
                r=rom(n)
                if r: out.append((i+1,r))
    return out
def lis(seq):
    # longest strictly increasing (by value) with non-decreasing page
    n=len(seq); best=[1]*n; prev=[-1]*n
    for i in range(n):
        for j in range(i):
            if seq[j][1]<seq[i][1] and seq[j][0]<=seq[i][0] and best[j]+1>best[i] and (seq[i][1]-seq[j][1]) <= 2*(seq[i][0]-seq[j][0])+6:
                best[i]=best[j]+1; prev[i]=j
    i=max(range(n),key=lambda k:best[k]); out=[]
    while i>=0: out.append(seq[i]); i=prev[i]
    return out[::-1]
