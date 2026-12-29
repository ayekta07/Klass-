"""Check the actual public responses, including release stamping and robots."""
import os
from pathlib import Path
from time import sleep
from urllib.request import urlopen
from urllib.error import URLError

root = 'https://tikliona.site/'
sha = os.environ['GITHUB_SHA']
version = Path('index.html').read_text().split('name="app-version" content="')[1].split('"')[0]
checks = {
    'version.txt': sha,
    'tikliona.webmanifest': 'icon192.png',
    'academy.js': '30 günlük plan',
    'lessons.js': 'Mezuniyet ve burs',
    'anthology.js': 'MAKING A DIFFERENCE',
    'academy.css': '.studyTerms',
    '': 'name="app-version" content="'+version+'"',
    'sitemap.xml': root+'dersler/',
    'robots.txt': 'Sitemap: '+root+'sitemap.xml',
    'llms.txt': root+'ingilizce-hikayeler/',
    'ingilizce-hikayeler/a1/the-little-fox/': 'A little fox lives in the forest.',
    'ingilizce-ogrenme/': 'A1’den C2’ye ücretsiz çalışma planları',
    'ingilizce-ogrenme/a1/': 'Günlük alışkanlıklar',
    'ingilizce-ogrenme/c2/': 'Geçmiş kararların bugüne etkisi',
    'blog/sifirdan-ingilizce-ogrenme/': 'Sıfırdan İngilizce öğrenmeye nasıl başlanır?',
    'dersler/': 'Ücretsiz İngilizce dersleri',
}
for attempt in range(6):
    try:
        for path,needle in checks.items():
            with urlopen(root+path+'?check='+sha,timeout=12) as response:
                doc = response.read().decode()
            if needle not in doc or (not path and sha not in doc):
                raise ValueError('Unexpected document for '+root+path)
            if path in ['robots.txt','sitemap.xml','llms.txt'] and doc!=Path('_site',path).read_text():
                raise ValueError('Stale '+path)
        for asset in ('icon.png','icon192.png','tik-splash.webp','dream-voice.js','dream-mic-worklet.js',
                      'voice-tr/vosk.js','voice-tr/model.tar.gz'):
            with urlopen(root+asset+'?check='+sha,timeout=60) as response:
                if response.read()!=Path('_site',asset).read_bytes():
                    raise ValueError('Stale '+asset)
        print('App icons, splash image and Dream mode recognition files verified')
        print(f'Live {version} {sha[:7]} · {len(checks)} public responses verified')
        break
    except (URLError,TimeoutError,ValueError) as err:
        print(err)
        if attempt==5:
            raise
        sleep(10)
