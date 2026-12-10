# Meister Eckhart megabook (2026-12-10)

Rebuild the text layers from Internet Archive OCR (run inside a scratch dir):

    for id in deutschemystiker02pfei meistereckhart0001eckh schriftenundpred01eckhuoft schriftenundpred02eckhuoft; do
      curl -sL -o $id.xml https://archive.org/download/$id/${id}_djvu.xml; python3 ocr.py $id.xml $id.json; done
    curl -sL -o meistereckhart0001eckh.pn.json https://archive.org/download/meistereckhart0001eckh/meistereckhart0001eckh_page_numbers.json
    python3 build.py

build.py writes eckhart-pfeiffer-1857-transcription / -evans (Evans aligned to Pfeiffer's pages), eckhart-evans-1924-transcription,
eckhart-buettner-1903-v{1,2}-transcription. Scans: scripts/ingest_ia.py <id> <slug>.
Alignment: sermon/tractate headings found in both books (fuzzy Roman numerals + Evans's contents pages), English divided across
Pfeiffer's pages by length within each segment; substitutes (Evans pp. xiii–xiv) and omissions are noted on the page.
