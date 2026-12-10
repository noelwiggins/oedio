import re, sys, json, xml.etree.ElementTree as ET
def pages(path):
    out=[]
    for ev, el in ET.iterparse(path, events=('end',)):
        if el.tag=='OBJECT':
            paras=[]
            for par in el.iter('PARAGRAPH'):
                lines=[' '.join((w.text or '') for w in ln.iter('WORD')) for ln in par.iter('LINE')]
                paras.append(lines)
            out.append(paras); el.clear()
    return out
if __name__=='__main__':
    P=pages(sys.argv[1]); json.dump(P,open(sys.argv[2],'w'),ensure_ascii=False); print(len(P))
