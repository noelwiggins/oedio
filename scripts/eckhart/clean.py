import re, unicodedata
LN = re.compile(r'^(?:[1-4]?[05]|[1-4]?[05]\s)\s*')
def fix_chars(s):
    s = s.replace('uͤ','ü').replace('oͤ','ö').replace('aͤ','ä').replace('ſ','s').replace('⸗','-').replace('¬','-')
    s = unicodedata.normalize('NFC', s)
    return re.sub(r'\s{2,}', ' ', s).strip()
def strip_lnum(l, book):
    if book != 'P': return l
    l = re.sub(r'^(?:5|10|15|20|25|30|35|40|IS|iO|lO|S0|SO|ö|o|to)\s+(?=\S)', '', l)          # left margin line numbers (OCR forms)
    l = re.sub(r'\s+(?:5|10|15|20|25|30|35|40|to|io|lO|iö)\s*$', '', l)
    return l
def is_head(l, book, k):
    t = l.strip()
    if k != 0: return False
    if book == 'E':
        return bool(re.search(r'MEISTER ECKHART|SERMONS AND COLLATIONS|TRACTATES|SAYINGS|LIBER POSITIONUM|^[xivlc]+\s+[A-Z ]+$|^\d+\s+[A-Z ]+$|[A-Z ]+\s+[xivlc\d]+$', t)) and len(t) < 60
    if book == 'P':
        letters = re.sub(r'[^A-Za-zäöüÄÖÜ]', '', t)
        return len(t) < 26 and (bool(re.search(r'\d', t)) or len(letters) <= 4)
    if book == 'B':
        return len(t) < 30 and bool(re.search(r'\d|[IVXL]{2,}', t)) and len(t.split()) <= 4
    return False
def page_lines(paras, book):
    """[(line, para_index)] with running head and margin numbers removed."""
    out = []; k = 0
    for pi, para in enumerate(paras):
        for l in para:
            l = fix_chars(l)
            if not l: continue
            if is_head(l, book, k): k += 1; continue
            k += 1
            out.append((strip_lnum(l, book), pi))
    return out
def join(lines):
    """lines [(text, para)] -> readable paragraphs, de-hyphenated."""
    paras = []; cur = ''; last = None
    for t, pi in lines:
        if last is not None and pi != last and cur:
            paras.append(cur); cur = ''
        if cur.endswith('-') and t[:1].islower():
            cur = cur[:-1] + t
        else:
            cur = (cur + ' ' + t).strip() if cur else t
        last = pi
    if cur: paras.append(cur)
    return '\n\n'.join(paras)
