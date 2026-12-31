"""Build an independent two-way FreeDict data file. GPL-2.0-or-later."""
import hashlib,json,re,shutil,subprocess,tarfile
from pathlib import Path
from xml.etree import ElementTree as ET
out=Path('_site/lexicon')
out.mkdir(parents=True,exist_ok=True)
src=out/'freedict-eng-tur-0.3.src.tar.xz'
if not src.exists():
    subprocess.run(['curl','-fsSL','--retry','4','--max-time','100','https://download.freedict.org/dictionaries/eng-tur/0.3/'+src.name,'-o',str(src)],check=True)
if hashlib.sha512(src.read_bytes()).hexdigest()!='48f65bbe0be36c49498aa29e67d268532ad40ab1b4d7f2767f859eaa915491b33b62b498053052368fa839b77116c6b668f61879ee0113d1f409e6f4f45257a3':
    raise ValueError('FreeDict archive mismatch')
with tarfile.open(src) as archive:
    doc=ET.parse(archive.extractfile('eng-tur/eng-tur.tei'))
data={}
for entry in doc.iterfind('.//{*}entry'):
    word=(entry.findtext('.//{*}orth') or '').strip().lower()
    if not word or len(word)>60: continue
    for q in entry.iterfind('.//{*}quote'):
        t=' '.join(''.join(q.itertext()).split())
        if t.startswith(('(kıs.', '(argo)', '(slang)')): continue
        t=re.sub(r'\([^)]*\)','',t).strip()
        t=re.split(r'[.:,;!?()]',t)[0].strip(' -')
        if not re.fullmatch(r"[a-zA-ZâîûÂÎÛçğıöşüÇĞİÖŞÜ'’ -]{2,44}",t) or len(t.split())>5 or t.lower()==word:continue
        words=data.setdefault(word,[])
        if t not in words and len(words)<9:words.append(t)
assert len(data)>25000,len(data)
print(len(data),'English entries')
(out/'words.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
shutil.copyfile('/usr/share/common-licenses/GPL-2',out/'COPYING.txt')
shutil.copyfile(__file__,out/'convert.py')
