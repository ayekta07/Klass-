"""Notify IndexNow of changed public content once the new deployment is served."""
import json
from pathlib import Path
import time
from urllib.request import urlopen, Request

root = 'https://tikliona.site'
key = Path(__file__).with_name('indexnow-key').read_text().strip()
current = json.loads(Path('_site/catalog-hashes.json').read_text())
previous = json.loads(Path('previous.json').read_text()) if Path('previous.json').exists() else {}
changed = sorted(url for url in set(current)|set(previous)
                 if current.get(url)!=previous.get(url) and url.startswith(root+'/'))
if not changed:
    print('No content changes')
    raise SystemExit()
for attempt in range(5):
    try:
        if urlopen(root+'/'+key+'.txt',timeout=10).read().decode().strip()==key:
            break
    except OSError as err:
        print(err)
    time.sleep(8)
else:
    raise RuntimeError('Published verification file not reachable')
body=json.dumps(dict(host='tikliona.site',key=key,urlList=changed)).encode()
req=Request('https://api.indexnow.org/indexnow',data=body,headers={'Content-Type':'application/json; charset=utf-8'})
with urlopen(req,timeout=25) as result:
    print(f'IndexNow HTTP {result.status} for {len(changed)} URLs')
