"""Build static pages and a smaller, versioned web app for GitHub Pages."""
import base64
from hashlib import sha256
from html import escape as e
import json
import os
from pathlib import Path
import re
import shutil
import unicodedata
from xml.etree import ElementTree as ET
from data import (source, levels, stories, translations, notes, words, grammar, questions,
                  reading, cases, software, labs, school, audio, children)

root = 'https://tikliona.site'
out = Path('_site')
out.mkdir(exist_ok=True)
here = Path(__file__).parent
pages = {}
names = {'': 'TikLiona'}
routes = set()
assets = []
version = re.search('name="app-version" content="([^"]+)"', source)[1]


def write(path, body):
    target = out / path
    target.parent.mkdir(exist_ok=True, parents=True)
    if isinstance(body, bytes):
        target.write_bytes(body)
    else:
        target.write_text(body, encoding='utf8')


def extract(m):
    data = base64.b64decode(m[2], validate=True)
    webp = m[1] == 'image/webp'
    path = 'assets/' + sha256(data).hexdigest()[:16] + ('.webp' if webp else '.mp3')
    if webp:
        assets.append('/'+path)
    write(path, data)
    return path


# Keep heavy audio, PDF code and landscape images out of the crawlable HTML.
html = re.sub(r'data:(image/webp|audio/mpeg);base64,([A-Za-z0-9+/=]+)', extract, source)
app = re.search(r'<script id="tikSource" type="text/plain">\s*(.*?)</script>', html, re.S)
jsfile = 'assets/app-' + sha256(app[1].encode()).hexdigest()[:16] + '.js'
write(jsfile, app[1])
# Keep the Firebase session check before the lesson code runs.
loader = "const source=document.getElementById('tikSource');script.textContent=source.textContent;source.remove();"
assert loader in html
html = html.replace(app[0], f'<link rel="preload" as="script" href="{jsfile}">')
html = html.replace(loader, f"script.src='{jsfile}';")
html = html.replace('<script>startTikLiona()</script>', "<script>document.addEventListener('DOMContentLoaded',startTikLiona,{once:true})</script>")
html = html.replace('<script src=', '<script defer src=')
data=Path("lessons.js").read_text()
pocket_names=['İngilizce Kitaplığı','Tıp İngilizcesi','Yazılım İngilizcesi','Lise İngilizcesi','Minik Kaşifler','Sesle Erişim','Günlük ve sosyal','İş İngilizcesi','Sınav']
pack=[]
for title,g in zip(pocket_names,'core medical software school kids ear social business exam'.split()):
    rows=data.split(g+': `',1)[1].split('`')[0].splitlines()[:2]
    pack.append([title,[row.split('|') for row in rows]])
write('pocket.html',Path('pocket.html').read_text().replace('/*PACK*/null',json.dumps(pack,ensure_ascii=False)))

for path in ['dream-voice.js','dream-mic-worklet.js','pocket-sw.js','tik-splash.webp','icon.png','icon192.png','tikliona.webmanifest','robots.txt','academy.js','lessons.js','academy.css','classroom.js','classroom.css','anthology.js','travellers.js','listening-data.js','tikliona/index.html']:
    write(path, Path(path).read_bytes())
shutil.copytree('mascots', out/'mascots', dirs_exist_ok=True)
shutil.copytree('catalog', out/'catalog', dirs_exist_ok=True)
write('catalog.css', (here/'catalog.css').read_text())
write('.nojekyll', '')
write('favicon.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="#253958"/><path fill="#af93ff" d="M6 10l17 5v25L6 35z"/><path fill="#deceff" d="M42 10l-17 5v25l17-5z"/></svg>')

# Optional owner-provided public verification codes. Never accept markup.
verify = ''
for var, name in [('GOOGLE_SITE_VERIFICATION','google-site-verification'),('BING_SITE_VERIFICATION','msvalidate.01')]:
    token = os.getenv(var,'')
    if token:
        if not re.fullmatch(r'[a-zA-Z0-9_-]{5,160}',token):
            raise ValueError(var)
        verify += f'<meta name="{name}" content="{token}">'

analytics = ''
counter = os.getenv('GOATCOUNTER_SITE','')
if counter:
    if not re.fullmatch(r'[a-z0-9-]{2,60}',counter):
        raise ValueError('GOATCOUNTER_SITE')
    analytics = '<script defer src="/visits.js"></script>'
    write('visits.js',(here/'visits.js').read_text().replace('SITE_CODE',counter))


def slug(value):
    text = unicodedata.normalize('NFKD',value.lower().replace('ı','i')).encode('ascii','ignore').decode()
    return re.sub('[^a-z0-9]+','-',text).strip('-')


def link(path, label, small=''):
    return f'<a href="/{path}">{e(label)}' + (f'<small>{e(small)}</small>' if small else '') + '</a>'


def grid(items):
    return '<div class="grid">'+''.join(items)+'</div>'


def action(kind, number, caption, primary=False):
    token = f'{kind}-{number}'
    routes.add(token)
    return f'<a class="{"btn" if primary else "more"}" href="/#ders={token}">{e(caption)}</a>'


def vocab(pairs):
    return '<dl>'+''.join(f'<div><dt lang="en">{e(a)}</dt><dd>{e(b)}</dd></div>' for a,b in pairs)+'</dl>'


def parallel(en,tr):
    return f'<p lang="en">{e(en)}</p><details><summary>Türkçe çeviriyi göster</summary><p>{e(tr)}</p></details>'


def metadata(path, title, desc, image=0, category='WebPage', level=None, trail=()):
    url = root+'/'+path
    pic = root+assets[image]
    site = {'@id':root+'/#website'}
    org = {'@id':root+'/#organization'}
    data = {'@type':category,'@id':url+'#page','name':title,'description':desc,'url':url,
            'inLanguage':'tr','isPartOf':site,'publisher':org,'image':pic,'isAccessibleForFree':True}
    graph = [data]
    if not path:
        data['mainEntity'] = {'@id':url+'#app'}
        graph.extend([dict(site,**{'@type':'WebSite'},name='TikLiona',url=url,inLanguage='tr',publisher=org),
                      dict(org,**{'@type':'Organization'},name='TikLiona',url=url),
                      {'@type':'WebApplication','@id':url+'#app','description':desc,'image':pic,'publisher':org,'name':'TikLiona','url':url,'applicationCategory':'EducationalApplication',
                       'operatingSystem':'Web','inLanguage':['tr','en'],'isAccessibleForFree':True,
                       'offers':{'@type':'Offer','price':'0','priceCurrency':'TRY'}}])
    else:
        graph.append({'@type':'BreadcrumbList','itemListElement':[
            {'@type':'ListItem','position':i+1,'name':names[k],'item':root+'/'+k}
            for i,k in enumerate(trail)]})
    if category=='BlogPosting':
        data.update(headline=title,author={'@type':'Organization','name':'TikLiona','url':root+'/'})
    if category=='LearningResource':
        data.update(teaches='English',inLanguage=['tr','en'])
        if level:
            data['educationalLevel']=level
    encoded = json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False).replace('<',r'\u003c')
    return f'''<link rel="icon" href="/icon192.png" type="image/png">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:site_name" content="TikLiona"><meta property="og:locale" content="tr_TR">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}"><meta property="og:type" content="{'article' if category=='BlogPosting' else 'website'}">
<meta property="og:image" content="{pic}"><meta name="twitter:card" content="summary">
<meta name="twitter:title" content="{e(title)}"><meta name="twitter:description" content="{e(desc)}"><meta name="twitter:image" content="{pic}">
<script type="application/ld+json">{encoded}</script>{analytics}'''


def page(path, title, desc, body, label='İngilizce dersleri', start='', image=0, kind='LearningResource', level=None, heading=None):
    if path in pages or not re.fullmatch(r'([a-z0-9-]+/)+',path):
        raise ValueError(path)
    names[path] = heading or title
    pages[path] = (title,desc,body,label,start,image,kind,level)
    return link(path,heading or title)


def render():
    for path,(title,desc,body,label,start,image,kind,level) in pages.items():
        parents = [k for k in names if path.startswith(k) and k!=path]
        trail = sorted(parents,key=len) + [path]
        crumbs = ' <span aria-hidden="true">›</span> '.join(link(p,names[p]) for p in trail[:-1])
        if level in levels and not path.startswith('ingilizce-ogrenme/'):
            body += '<div class="links">'+link('ingilizce-ogrenme/'+level.lower()+'/',level+' İngilizce çalışma planına git')+'</div>'
        tags = metadata(path,title,desc,image,kind,level,trail)
        write(path+'index.html',f'''<!doctype html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)} | TikLiona</title><meta name="description" content="{e(desc)}">
<link rel="canonical" href="{root}/{path}"><link rel="stylesheet" href="/catalog.css?v={version}">{tags}</head>
<body><header><nav aria-label="Ana menü"><a class="brand" href="/">TikLiona</a>{link('dersler/','Dersler')}{link('blog/','Rehberler')}{link('sss/','SSS')}</nav></header>
<main><nav class="crumb" aria-label="Konum">{crumbs} <span aria-hidden="true">›</span> <span aria-current="page">{e(names[path])}</span></nav>
<article><div class="hero"><div><div class="tag">{e(label)}</div><h1>{e(names[path])}</h1><p>{e(desc)}</p>{start}</div>
<img src="{assets[image]}" width="196" height="196" alt=""></div><section>{body}</section></article>
</main><footer>{link('','Uygulama')}{link('ingilizce-hikayeler/','Hikâyeler')}{link('hakkimizda/','Hakkımızda')}{link('iletisim/','İletişim')}{link('gizlilik/','Gizlilik')}{link('kullanim-kosullari/','Kullanım koşulları')}</footer></body></html>''')


# Update search snippets only. Preserve all styles, controls and the entire body.
original_html = html
html = re.sub(r'<title>[^<]*</title>', '<title>TikLiona | Ücretsiz İngilizce Öğrenme Uygulaması – A1–C2</title>',html,count=1)
html = re.sub(r'<meta name="description" content="[^"]+">','<meta name="description" content="İngilizce seviyeni ücretsiz test et. A1’den C2’ye Türkçe çevirili hikâyeler, dinleme ve telaffuz alıştırmalarıyla çalış. Tıp ve yazılım İngilizcesini keşfet.">',html,count=1)
assert html.split('<!-- discovery:head -->',1)[1] == original_html.split('<!-- discovery:head -->',1)[1]
home = metadata('',re.search('<title>(.*?)</title>',html)[1],re.search('<meta name="description" content="([^"]+)"',html)[1])
write('index.html',html.replace('<!-- discovery:head -->',verify+home))


def collection(path,title,desc,items,image=0,extra='',start=''):
    page(path,title,desc,extra+grid(items),'TikLiona · Ders seçimi',start,image,'CollectionPage')
    return link(path,title,desc)


books = 'ingilizce-hikayeler/'
levels_menu, all_vocab, all_grammar = [], [], []
for idx, code in enumerate(levels):
    prefix = books+code.lower()+'/'
    cards = []
    for i in range(idx*10,idx*10+10):
        title,tr,first,t1,_,second,t2,_ = stories[i]
        path = prefix+slug(title)+'/'
        body = parallel(first,t1)+parallel(second,t2)+'<h2>Hikâyedeki kelimeler</h2>'+vocab(translations[i])
        body += '<h2>Metni anladın mı?</h2><ol lang="en">'+''.join(
            '<li>'+e(reading[j][0])+'</li>' for j in [2*i,2*i+1])+'</ol>'
        buttons = [action('bosluk',i,'Boşluk doldur'),action('esle',i,'Kelime eşleştir')]
        if i%10<3:
            for j in (0,1):
                n = idx*6+2*(i%10)+j
                body += f'<p lang="en">{e(questions[n][0])}</p>'+action('yaz',n,f'{j+1}. paragrafa yanıt yaz')
        nxt = idx*10+(i+1)%10
        body += '<div class="links">'+''.join(buttons)+link(prefix+slug(stories[nxt][0])+'/', 'Sıradaki hikâye · '+stories[nxt][0])+'</div>'
        page(path,f'{title} – {code} İngilizce hikâye ve Türkçe çeviri',
             f'{tr} · {code} seviyesinde İngilizce oku. '+', '.join(p[0] for p in translations[i])+' kelimelerini metinde bul ve soruları yanıtla.',
             body,code+' · Çevirili İngilizce hikâye',action('oku',i,'Metinli soruları aç',True),level=code,heading=title)
        cards.append(link(path,title,tr))
    wordpath = 'kelime-eslestirme/'+code.lower()+'/'
    grammarpath = 'ingilizce-gramer/'+code.lower()+'/'
    goal,topic,en,tr = notes[idx]
    all_vocab.append(page(wordpath,code+' İngilizce kelime eşleştirme',f'{code} kelime listesiyle çalış. {words[idx][0][0]}, {words[idx][1][0]} ve diğer kelimelerin Türkçe karşılığını kendin bulmaya çalış.',
        vocab(words[idx])+'<h2>Nasıl tekrar edebilirsin?</h2><p>Türkçe anlamları kapat ve her kelimeyle bir cümle kur. Eşleştirmeyi bitirince zorlandığın iki kelimeyi yeniden kullan.</p>'+link(prefix,code+' hikâyelerine dön'),code+' · Kelime bilgisi',action('kelime',idx,'Eşleştirmeye başla',True),level=code))
    explain = ''.join(f'<h2>{e(t)}</h2><p>{e(desc)}</p>'+parallel(en1,tr1) for t,desc,en1,tr1 in grammar[idx])
    all_grammar.append(page(grammarpath,code+' İngilizce gramer',goal+' '+topic+'.',explain+'<div class="links">'+action('tekrar',idx,'Seviye alıştırmalarını çöz')+link(prefix,code+' hikâyeleri')+'</div>',
                             code+' · Dil bilgisi',action('gramer',idx,'Gramer testini aç',True),level=code))
    body = grid(cards)+'<h2>'+code+' çalışma önerisi</h2>'+parallel(en,tr)+'<div class="links">'+all_vocab[-1]+all_grammar[-1]+'</div>'
    page(prefix,code+' İngilizce hikâyeler',goal+' Türkçe çevirili 10 hikâyeyle '+topic.lower()+' konularını çalış.',body,code+' · İngilizce kitaplığı',action('seviye',idx,'Kitaplıkta aç',True),kind='CollectionPage')
    levels_menu.append(link(prefix,code+' İngilizce hikâyeler',goal))

overview = [
 collection(books,'İngilizce hikâyeler ve Türkçe çevirileri','A1’den C2’ye 60 hikâye arasından seviyeni seç. Önce İngilizce metni oku, sonra Türkçe çeviriyi açarak kendini kontrol et.',levels_menu),
 collection('kelime-eslestirme/','İngilizce kelime eşleştirme','Seviyene göre İngilizce kelime listelerini incele ve Türkçe karşılıklarını eşleştir.',all_vocab),
 collection('ingilizce-gramer/','İngilizce gramer çalışmaları','A1–C2 dil bilgisi konularını örnek cümleler, Türkçe açıklamalar ve kısa testlerle çalış.',all_grammar),
]
test = 'ingilizce-seviye-testi/'
overview.insert(0,page(test,'Ücretsiz İngilizce seviye testi','20 soruluk testle A1–C2 arasında nereden başlayacağına karar ver. Hesap açmadan deneyebilirsin.',
    '<h2>Test nasıl işliyor?</h2><p>Yanıtlarına göre sonraki soruların zorluğu değişir. Sözlük kullanmadan, emin olduğun karşılığı seç. Sonuç sana bir başlangıç noktası önerir. Resmî bir yeterlilik belgesi vermez.</p><h2>Örnek soru</h2><p lang="en">She ___ a book every evening.</p><p lang="en">read · reads · reading</p><details><summary>Yanıtı ve açıklamayı gör</summary>“Every evening” bir alışkanlığı anlatır. Geniş zamanda “she” ile “reads” kullanılır.</details><h2>Sonucuna göre bir hikâye seç</h2>'+grid(levels_menu),'Seviyemi bul',action('test',0,'Teste başla',True)))
medical, tech, listening_cards, highschool, coding = [], [], [], [], []
for i in [j for l in range(6) for j in [2*l,2*l+1,*range(12+4*l,16+4*l)]]:
    code = levels[i//2 if i<12 else (i-12)//4]
    title,passage = cases[i][:2]
    body = f'<h2>Hasta anlatımı</h2><p lang="en">{e(passage)}</p><h2>Metinle çalış</h2><p>“{e(cases[i][9])}” ifadesini kendi sözcüklerinle açıkla. Kişinin neler hissettiğini ve olayların sırasını İngilizce özetle.</p><p>Bu kurgu, dil pratiği içindir. Sağlık kararlarında kullanılmamalıdır.</p>'
    path = 'tip-ingilizcesi/'+slug(title)+'/'
    page(path,f'{title} – {code} Tıp İngilizcesi',f'{title} başlıklı örnek konuşmada geçen İngilizce ifadeleri incele. {code} vaka sorularıyla okuduğunu anlama pratiği yap.',body,code+' · Tıp İngilizcesi',action('vaka',i,'Vakayı aç',True),1,level=code,heading=title)
    medical.append(link(path,code+' · '+title,cases[i][9]))

for i in range(12):
    code = levels[i//2]
    (title,tr,area),a,b = software[i*3:i*3+3]
    path = 'yazilim-ingilizcesi/'+slug(title)+'/'
    body = parallel(*a[:2])+parallel(*b[:2])+'<h2>Teknik ifadeler</h2>'+vocab([x[-1].split('=',1) for x in [a,b]])
    page(path,f'{title} – {code} Yazılım İngilizcesi',f'{tr} · {area} üzerine İngilizce metni Türkçesiyle karşılaştırıp pratiğe geç.',body,code+' · Yazılım İngilizcesi',action('yazilim',i,'Dersi aç',True),2,level=code,heading=title)
    tech.append(link(path,code+' · '+title,tr))
    title,tr,task,meaning,example = labs[i][:5]
    path = 'yazilim-ingilizcesi/laboratuvar/'+slug(title)+'/'
    language = 'C++' if i<6 else 'JavaScript'
    page(path,f'{title} – {language} ile İngilizce',tr+' · '+meaning,parallel(task,meaning)+'<pre><code>'+e(example)+'</code></pre><p lang="en">'+e(labs[i][6])+'</p>'+vocab([labs[i][9].split('|')]),language+' · Kod okuma',action('kod',i,'Laboratuvarı aç',True),2,heading=title)
    coding.append(link(path,title,language+' · '+tr))
    item = audio[i]
    path = 'ingilizce-dinleme/'+slug(item[0])+'/'
    body = '<h2>Dinlerken bu soruya odaklan</h2><p lang="en">'+e(item[3])+'</p><details><summary>İngilizce metni oku</summary><p lang="en">'+e(' '.join(item[1:3]))+'</p></details><details><summary>Çeviriyi kontrol et</summary><p>'+e(item[8])+'</p></details>'+vocab([item[10:12]])
    page(path,f'{item[0]} – {code} İngilizce dinleme',f'{item[0]} dersinde “{item[10]}” ifadesini dinle. İki cümleyi dinledikten sonra soruyu yanıtla ve çeviriyi kontrol et.',body,code+' · Dinleme',action('dinle',i,'Dinleme dersini aç',True),5,level=code,heading=item[0])
    listening_cards.append(link(path,code+' · '+item[0],item[3]))

for i,(grade,unit,title,q,passage,quiz,task,_) in enumerate(school):
    path=f'lise-ingilizcesi/{grade}-sinif-{unit}-{slug(title)}/'
    head=f'{grade}. sınıf · {title}'
    body = f'<p lang="en">{e(passage)}</p><h2>Okuma soruları</h2><ol lang="en">'+''.join('<li>'+e(a[0])+'</li>' for a in quiz)+'</ol><h2>Yazma görevi</h2><p lang="en">'+e(task)+'</p>'
    page(path,head+' – Lise İngilizcesi',q+' '+head+' ünitesinin okuma ve yazma etkinliğini dene.',body,f'{grade}. sınıf · {unit}. ünite',action('lise',i,'Etkinliğe başla',True),3,level=head,heading=title)
    highschool.append(link(path,head,q))

overview.extend([
 collection('tip-ingilizcesi/','Tıp İngilizcesi','36 kurgusal hasta anlatımında İngilizce sözcükleri bağlamıyla öğren. A1’den C2’ye her seviyede altı okuma etkinliği var.',medical,1),
 collection('yazilim-ingilizcesi/','Yazılım İngilizcesi','İş kayıtlarını ve ekip yazışmalarını İngilizce oku. Kod alıştırmalarıyla teknik terimleri pekiştir.',tech+[collection('yazilim-ingilizcesi/laboratuvar/','İngilizce kod laboratuvarı','C++ ve JavaScript örneklerindeki açıklamaları oku ve program çıktısını tahmin et.',coding,2)],2),
 collection('lise-ingilizcesi/','Lise İngilizcesi','9–12. sınıflar için üniteye göre okuma, anlama ve yazma çalışmaları.',highschool,3),
 collection('ingilizce-dinleme/','İngilizce dinleme dersleri','A1–C2 seviyelerinde 12 kısa dinleme dersiyle işittiğin ayrıntıları bul. Sesle Erişim ekranında hızını ayarlayabilirsin.',listening_cards,5),
])
kidcards=[]
for i,(title,desc) in enumerate([('İlk Keşif','Resimlere dokunarak renkleri ve hayvanları tanı.'),('Renkli Yol','Sayıları ve hayvan adlarını birlikte söyle.'),('Yıldız Avı','Gökyüzünde ve mutfakta gördüğün şeyleri İngilizce adlandır.')]):
    examples = [('Red','Kırmızı','Find something red.'),('Cat','Kedi','The cat says meow.'),('Three','Üç','Clap three times.'),('Dog','Köpek','A dog can run.'),('Sun','Güneş','The sun is yellow.'),('Apple','Elma','I have an apple.')]
    body = '<h2>Birlikte söyleyin</h2>'
    for j in [i*2,i*2+1]:
        en,tr,phrase = examples[j]
        if children[j][2]!=en:
            raise ValueError(en)
        body += f'<h3>{children[j][1]} {en} · {tr}</h3><p lang="en">{phrase}</p>'
    body += '<p>Bir yetişkin cümleyi okusun. Çocuk duyduğu kelimeyi resimden seçsin. Sonra rolleri değiştirin.</p>'
    kidcards.append(page('cocuklar-icin-ingilizce/'+slug(title)+'/',title+' – Çocuklar için İngilizce',desc,body,'Minik Kâşifler · 0–7 yaş',action('minik',i,'Oyunu aç',True),4,heading=title))
overview.append(collection('cocuklar-icin-ingilizce/','Çocuklar için İngilizce','Minik Kâşifler ile 0–7 yaş grubunda renk, hayvan, meyve ve sayı kelimelerini bir yetişkinle oyun oynayarak keşfet.',kidcards,4))
# Public study plans use the catalogue template, without modifying the application UI.
study = 'ingilizce-ogrenme/'
exercises = [
    ('Günlük alışkanlıklar', 'I walk to school. My sister ___ to school, too.',
     'walks', 'My sister tek bir kişiyi anlatıyor. Geniş zamanda walk fiiline -s eklenir.',
     'Kendini iki cümleyle tanıt. Ardından her sabah yaptığın bir şeyi önce kendin, sonra bir arkadaşın için anlat.'),
    ('Dün ve yarın', 'We stayed home yesterday. Tomorrow we ___ going to visit our cousins.',
     'are', 'We öznesiyle are kullanılır. Going to, önceden yapılmış planı anlatır.',
     'Dünkü bir kararını yaz. Altına yarın için bir plan ekle. Hangi cümlede geçmiş zaman kullandığını işaretle.'),
    ('Deneyimler ve olasılıklar', 'I have never ___ a train abroad. (take)',
     'taken', 'Have ile kurulan present perfect yapısında take fiilinin üçüncü biçimi taken kullanılır.',
     'Daha önce hiç yapmadığın bir şeyi yaz. Sonra fırsat bulursan ne yapacağını if ile başlayan bir cümlede anlat.'),
    ('Olayların sırası', 'By the time we arrived, the film ___ already started.',
     'had', 'Film biz gelmeden önce başladı. Daha önce gerçekleşen eylemi had started ile gösteriyoruz.',
     'Hikâyendeki iki olayı ters sırayla anlat. Daha erken gerçekleşen olay için past perfect kullan.'),
    ('Vurgu ve karşıtlık', 'Rarely ___ we seen such a sharp change in demand.',
     'have', 'Rarely cümlenin başına gelince yardımcı fiil öznenin önüne geçer. We have seen dizilimi have we seen olur.',
     'Okuduğun bir görüşü önce tarafsız bir cümleyle aktar. Ardından rarely ile başlayarak vurguyu değiştir ve iki tonu karşılaştır.'),
    ('Geçmiş kararların bugüne etkisi', 'Had I accepted the offer, I ___ be living abroad now. (would / had)',
     'would', 'Had I accepted geçmişte gerçekleşmemiş bir koşul kurar. Now ile belirtilen bugünkü olası sonucu would be living anlatır.',
     'Geçmişte verdiğin bir kararın bugünkü etkisini anlat. Ardından would yerine might kullanarak kesinliğin nasıl değiştiğini açıkla.')
]
plans = []
for idx,code in enumerate(levels):
    focus, prompt, solution, why, task = exercises[idx]
    goal, topic, _, _ = notes[idx]
    path = study + code.lower() + '/'
    title = f'{code} İngilizce öğrenme planı – {focus}'
    story = stories[10*idx][0]
    practice = [
        link(books+code.lower()+'/'+slug(story)+'/',story,'Önce çeviriyi açmadan oku.'),
        link('kelime-eslestirme/'+code.lower()+'/',code+' kelimeleri','Metindeki iki kelimeyle yeni bir cümle kur.'),
        link('ingilizce-gramer/'+code.lower()+'/',topic,'Örneğini dil bilgisi açıklamasıyla karşılaştır.'),
        *listening_cards[2*idx:2*idx+2]]
    body = ('<h2>Bir dakikalık alıştırma</h2><p>Boşluğu doldur ve neden bu cevabı seçtiğini düşün.</p>'
            +f'<p lang="en">{e(prompt)}</p><details><summary>Cevabı ve açıklamayı gör</summary><p><strong>{e(solution)}</strong> · {e(why)}</p></details>'
            +'<h2>Okuma ve dinleme</h2>'+grid(practice)
            +'<h2>Kendi cümleni kur</h2><p>'+e(task)+'</p>'
            +'<h2>Mesleki İngilizceyle devam et</h2>'+grid([medical[idx*6],tech[idx*2]])
            +'<div class="links">'+link(books+code.lower()+'/',code+' hikâyelerinin tamamı')+link(test,'Seviyeni kontrol et')+'</div>')
    plans.append(page(path,title,goal+' '+story+' ile okuma, dinleme ve yazma çalış. '+topic+' için açıklamalı soruyu çöz.',
                      body,code+' · Çalışma planı',action('oku',10*idx,'İlk hikâyenin sorularını çöz',True),level=code,heading=code+' · '+focus))
overview.insert(1,collection(study,'İngilizce öğrenme – A1’den C2’ye ücretsiz çalışma planları',
    'Seviyene göre bir örnek soru çöz, ardından Türkçe çevirili hikâyeler, dinleme dersleri ve yazma görevleriyle çalış.',
    plans,extra='<h2>Nereden başlamalıyım?</h2><p>İlk kez İngilizce çalışıyorsan A1 ile başla. Seviyenden emin değilsen '+link(test,'İngilizce seviye testini çöz')+'.</p><p>İlk gün bir hikâye oku ve metinden iki kelime seç. Ertesi gün metne bakmadan bu kelimelerle bir cümle kur. Sonra seviyendeki dinleme dersine geç.</p>'))

collection('dersler/','Ücretsiz İngilizce dersleri','Türkçe açıklamalı dersler arasından bir hedef seç. Seviyeni bilmiyorsan kısa bir testle başlayabilirsin.',overview)


guides = [
 ('sifirdan-ingilizce-ogrenme','Sıfırdan İngilizce öğrenmeye nasıl başlanır?',
  'İlk İngilizce dersinde üç kısa cümle kur. Bir hikâyeden seçtiğin kelimeleri kendi hayatına uyarlayarak ertesi gün tekrar et.',
  """<h2>Önce kimden bahsettiğini bul</h2><p lang="en">A little fox lives in the forest.</p>
<p>Küçük tilki nerede yaşıyor? Önce yalnızca yeri anlatan bölümü bul. “In the forest” ormanda demek. Cümleyi tek tek kelimeler yerine “a little fox”, “lives” ve “in the forest” olarak üç parçaya ayır.</p>
<h2>Şimdi kendinden bahset</h2><p lang="en">I live in Ankara. My friend lives in İzmir.</p>
<p>Şehirleri kendine göre değiştir. I ile live, my friend ile lives kullanıldığına dikkat et. Üçüncü cümleyi sen tamamla.</p>
<p lang="en">My brother ___ in Bursa.</p><details><summary>Yanıtı kontrol et</summary><p>Lives. My brother tek bir kişiyi anlattığı için fiile -s eklenir.</p></details>
<h2>Yarın neyi hatırladığını kontrol et</h2><p>Örneği kapat. Önce tilkinin nerede yaşadığını söyle, ardından kendi şehrini yaz. Live ile lives karışıyorsa iki cümlenin öznesini değiştirerek tekrar dene.</p>""",
  'ingilizce-ogrenme/a1/','A1 çalışma planıyla devam et'),
 ('ingilizce-hikaye-nasil-okunur','İngilizce hikâye nasıl okunur?',
  'Bir metni sözlüğe sık sık başvurmadan, üç kısa okumayla çalış. Örnek olarak Küçük Tilki hikâyesini kullanacağız.',
  '''<h2>İlk okumada olayı bul</h2><p>Hikâyenin çevirisini kapalı tut. Kim var, nerede ve ne görüyor? Üç sorudan ikisini cevaplayabiliyorsan ikinci okumaya geç. Yanıt bulamıyorsan ilk paragrafı daha kısa parçalara ayır.</p>
<h2>İkinci okumada ipuçlarını ara</h2><p lang="en">He sits on a rock and watches the water.</p><p>“Rock” kelimesini bilmiyorsan önce “sits on” ifadesine bak. Tilkinin üzerine oturabileceği bir şey arıyorsun. Şimdi çeviriyi aç. Tahminin “kaya” sözcüğüne yakın mıydı?</p>
<h2>Üçüncü okumada anlatıcı sen ol</h2><p>Sayfayı kapatıp “The fox sees…” diye başlayan tek bir cümle yaz. Tilkinin ne gördüğünü ve nerede gördüğünü belirt. Ardından metinli sorulara dönerek ayrıntıları karşılaştır.</p>''',books+'a1/the-little-fox/','Küçük Tilki’yi oku'),
 ('kelime-ezberleme','İngilizce kelimeleri cümle içinde hatırlamak',
  'Beş dakikada iki kelimeyi çalış. Önce anlamı tahmin et, sonra benzer bir durumda kendi cümleni kur.',
  '''<h2>Bir nesne ve bir yer seç</h2><p>“Boat” ve “island” için bir sahne hayal et. Ada uzakta, tekne kıyıda. Bu iki nesneyi aynı cümleye yerleştir.</p><p lang="en">I can see an island from the boat.</p>
<h2>Bakış açısını değiştir</h2><p>Bu kez adada durduğunu düşün. Tekneyi nereden görüyorsun? Cümleni sesli söyle ve sonra örnekle karşılaştır.</p><details><summary>Örneği aç</summary><p lang="en">I can see the boat from the island.</p></details>
<h2>Ertesi gün kısa bir tekrar yap</h2><p>Türkçe karşılıklara bakmadan iki kelimeyi yaz. Hikâyenin eşleştirme oyununu aç. Karıştırdığın kelimeyi yeni bir yer veya kişiyle tekrar kullan.</p>''',books+'a1/treasure-island/','Hazine Adası ile çalış'),
 ('dinleme-pratigi','İngilizce dinleme pratiği nasıl yapılır?',
  'Kısa bir dinleme dersinde kişi, yer ve nesne ayrıntılarını ayırmak için iki tur dene.',
  '''<h2>İlk turda yalnızca kişiyi takip et</h2><p>Sabah içeceği dersini metne bakmadan dinle. Bir kâğıdı iki sütuna ayır. Sol tarafa konuşan kişiyi, sağ tarafa kız kardeşini yaz.</p>
<h2>İkinci turda içecekleri ekle</h2><p>Hızı düşür. “I” ve “my sister” ifadelerinden sonra duyduğun içeceği doğru sütuna yaz. Sorudaki “I” hangi sütunu işaret ediyor?</p>
<h2>Yanıtını sınayacak bir soru sor</h2><p lang="en">What does my sister drink?</p><p>Bu kez sağdaki sütunu kullan. Çeviriyle kontrol ettikten sonra iki cümleyi kendi sabah alışkanlıklarına göre değiştir.</p>''','ingilizce-dinleme/sabah-icecegi/','Sabah içeceği dersini aç'),
 ('mesleki-ingilizce','İş ortamında İngilizce okuma pratiği',
  'Bir ekip mesajında istenen değişikliği ve sorumluluğu ayır. Ardından kısa ve anlaşılır bir İngilizce yanıt yaz.',
  '''<h2>Değişecek ifadeyi belirle</h2><p>İlk İş Kaydım dersinde düğmenin üzerinde yazan sözcükle tasarımdaki sözcük farklı. Şu anki metni ve istenen metni yan yana yaz. “Send” ile “Save” arasında kullanıcı açısından ne değişiyor?</p>
<h2>İşi üstlenmeden önce sor</h2><p lang="en">Is anyone working on the button label?</p><p>Bu soru, aynı işi iki kişinin üstlenmesini önlemeye yarar. “Button label” yerine kendi ekibindeki bir görevi koyarak yeni bir soru yaz.</p>
<h2>Kısa bir durum güncellemesi yaz</h2><p lang="en">I changed the label to “Save”. Could you check it?</p><p>İlk cümle ne yaptığını anlatıyor, ikincisi karşı taraftan beklediğin adımı söylüyor. Aynı yapıyı bir hata düzeltmesi için dene.</p>''','yazilim-ingilizcesi/my-first-ticket/','İlk İş Kaydım dersini aç')
]
articles=[]
for slug_name,title,desc,body,target,button in guides:
    path = f'blog/{slug_name}/'
    page(path,title,desc,body+'<div class="links">'+link(target,button)+'</div>','TikLiona · Çalışma rehberi',kind='BlogPosting')
    articles.append(link(path,title,desc))
collection('blog/','İngilizce öğrenme rehberleri','Derslerden alınan örneklerle okuma, dinleme, mesleki İngilizce ve kelime pratiği için adım adım çalışma önerileri.',articles)
faq = [
    ('TikLiona ücretsiz mi?', 'Şu anda dersleri ücretsiz açabilirsin. Başlamak için hesap oluşturman gerekmiyor.'),
    ('Hangi seviyeden başlamalıyım?', 'Yeni başlıyorsan A1 hikâyelerini dene. Emin değilsen 20 soruluk seviye testiyle bir başlangıç önerisi al.'),
    ('Çocuğumla hangi etkinlikleri yapabilirim?', '0–7 yaş için Minik Kâşifler’deki resimli kelime oyunlarını birlikte deneyebilirsiniz. Okumaya başlayanlar kısa A1 hikâyelerini sesli okuyabilir.'),
    ('Türkçe çeviriyi nerede görebilirim?', 'Hikâye sayfasında her İngilizce paragrafın altındaki çeviri düğmesini aç. Sonra metinli sorulara veya kelime eşleştirmeye geç.'),
    ('İlerlemem başka bir telefona taşınır mı?', 'İlerleme bu tarayıcıda saklanır. Başka bir cihazda otomatik olarak görünmez. Site verilerinin silinmesi yerel ilerlemeyi de silebilir.'),
    ('Dinleme için mikrofon gerekli mi?', 'Dinleme metinlerini mikrofon açmadan dinleyebilirsin. Bazı sesli yanıt etkinlikleri ise mikrofon izni ister.')
]
page('sss/','Sık sorulan sorular','TikLiona’da seviye seçimi, çeviriler, ücretsiz dersler ve kayıtlı ilerlemeyle ilgili soruların yanıtları.',
     ''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q,a in faq)+'<div class="links">'+link(test,'Seviyemi bul')+link('iletisim/','Bize ulaş')+'</div>','TikLiona',kind='WebPage')
page('hakkimizda/','TikLiona hakkında','TikLiona, Türkçe konuşanlar için İngilizce hikâyeleri, oyunları ve seviyeye göre alıştırmaları bir araya getiren bir öğrenme uygulamasıdır.',
     '<h2>Nasıl çalışılır?</h2><p>Çevirili bir metin seç, bağlam içinde yeni kelimelerle tanış ve öğrendiklerini sorularla dene. Profil yaşına göre farklı bir zaman yolcusu sana eşlik eder. İlerleme ekranından kendi çalışmalarını takip edebilirsin.</p><h2>Kimler için?</h2><p>Küçük çocuklar ve aileler resimli oyunlardan, lise öğrencileri ünite çalışmalarından, yetişkinler ise günlük veya mesleki İngilizce derslerinden başlayabilir.</p>'+link('dersler/','Tüm derslere göz at'),'TikLiona',kind='AboutPage')
page('iletisim/','İletişim','Derslerde bir hata mı gördün? TikLiona ekibine GitHub üzerinden bildirebilir veya bir öneri paylaşabilirsin.',
     '<h2>Geri bildirim gönder</h2><p>Ders bağlantısını, hangi düğmeye bastığını ve ne olduğunu yaz. Bir teknik sorun bildiriyorsan Ayarlar bölümündeki sürüm numarasını da ekle.</p><p>GitHub hesabı gerekir ve bildirimler herkese açıktır. Adını, yaşını, iletişim bilgilerini, sağlık bilgilerini veya profilini gösteren ekran görüntülerini paylaşma. Çocuklar bir yetişkinden yardım isteyebilir.</p><a class="btn" href="https://github.com/ayekta07/Klass-/issues">GitHub bildirimlerini aç</a>','TikLiona',kind='ContactPage')
privacy = '''<h2>Bu cihazda saklananlar</h2><p>Profil oluşturursan seçtiğin ad ve yaş ile ders ilerlemesi, kelime listen, ses ve görünüm tercihleri tarayıcının yerel depolamasında tutulur. Takma ad kullanabilirsin. Tarayıcı ayarlarından tikliona.site verilerini silmek bu kayıtları kaldırır. Bu işlem ilerlemeni de silebilir.</p>
<h2>Google ile giriş</h2><p>Google ile giriş isteğe bağlıdır. Uygulama açılırken oturum durumunu kontrol etmek için Google Firebase hizmetine bağlanır. Giriş yaptığında hesap kimliğin yerel ilerleme kayıtlarını ayırmak, görünen adın ise profilini oluşturmak için kullanılabilir. Google ile oturum açmak ders ilerlemesini cihazlar arasında eşitlemez. <a href="https://policies.google.com/privacy?hl=tr">Google gizlilik politikası</a></p>
<h2>Kelime çevirisi</h2><p>Çeviri önce yerel sözlükte aranır. Cihazda hazır bir çeviri modeli varsa o da kullanılabilir. “Çevrim içi çeviriyi aç” seçeneğini kullanırsan cihazda çevrilemeyen metin ve dil çifti yazmaya ara verdiğinde otomatik olarak MyMemory hizmetine gönderilir. Çevrim içi çeviriyi kapattığında veya çeviri ekranından çıktığında bu özellik kapanır. Dersin geri kalanı gönderilmez.</p><p>İki yönlü arama için dönüştürülen bağımsız sözlük verisi FreeDict English-Turkish 0.3, © 1999–2017 katkıda bulunanlar, GPL 2 veya sonraki sürümler. <a href="https://tikliona.site/lexicon/COPYING.txt">Lisans</a> · <a href="https://tikliona.site/lexicon/freedict-eng-tur-0.3.src.tar.xz">Kaynak</a> · <a href="https://tikliona.site/lexicon/convert.py">Dönüştürme kodu</a></p>
<h2>Ses ve mikrofon</h2><p>Sesli yanıt özelliğini seçersen tarayıcı mikrofon izni isteyebilir. Kullandığın tarayıcıya göre ses tanıma veya metin okuma işlemleri için bir çevrim içi hizmet kullanılabilir. Mikrofon iznini tarayıcı ayarlarından geri alabilirsin.</p>
<p>Rüya Modu’nda sesli komutlar isteğe bağlıdır. Cihazda tanımayı seçtiğinde <a href="https://alphacephei.com/vosk/models">Vosk’un Türkçe ses tanıma modeli</a> indirilir ve tarayıcında saklanabilir. Sesin cihazında işlenir. Tarayıcıyla tanımayı seçtiğinde tarayıcının çevrim içi hizmeti sesini işleyebilir. TikLiona komutları ya da ses kayıtlarını saklamaz. Rüya Modu’nu kapattığında veya başka bir sekmeye geçtiğinde dinleme durur.</p>
<h2>Bağlantılar ve barındırma</h2><p>Site GitHub Pages üzerinde çalışır. Sayfa ve dosya istekleri barındırma hizmetine ulaşır. Bir sınav belgesini açtığında veya başka bir siteye gittiğinde ilgili hizmet de bağlantı bilgilerini alabilir. <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub gizlilik bildirimi</a></p>
<h2>Ziyaret ölçümü</h2>'''
privacy += ('<p>İzin verirsen GoatCounter hizmetine yalnızca ziyaret ettiğin sayfanın yolu gönderilir. Ağ bağlantısı IP adresi ve tarayıcı bilgilerini de hizmete iletir. Profil, alıştırma yanıtları, sorgu ve sayfa içi bağlantılar paylaşılmaz. Tercihin bu cihazda kalır.</p><button id="countYes" class="btn">İzin ver</button> <button id="countNo" class="btn">Kapalı tut</button><p id="countStatus" role="status"></p>' if counter else '<p>Bu sürümde ayrı bir ziyaretçi analiz hizmetine veri gönderilmiyor.</p>')
page('gizlilik/','Gizlilik','TikLiona’da kişisel ayarların ve ilerleme bilgilerinin nasıl saklandığını, ses özelliklerini ve site bağlantılarını incele.',privacy+link('iletisim/','İletişim seçenekleri'),'TikLiona',kind='WebPage')
page('kullanim-kosullari/','Kullanım koşulları','TikLiona kişisel İngilizce pratiği için sunulur. Şu anda derslere ücretsiz erişebilirsin.',
     '<h2>Eğitim amaçlı kullanım</h2><p>Seviye sonuçları çalışma önerisidir. Resmî sınav sonucu veya sertifika yerine geçmez. Tıp İngilizcesi vakaları dil çalışması içindir ve gerçek bir sağlık durumunu değerlendirmek için kullanılmamalıdır.</p><h2>İçerikler ve dış bağlantılar</h2><p>Dersleri çalışabilir ve sayfa bağlantılarını paylaşabilirsin. Harici sınav belgelerinin ve diğer kaynakların kullanım şartlarını yayıncılarından kontrol et.</p><h2>Sorun bildirimi</h2><p>İçerikte hata fark edersen kişisel bilgi vermeden ders bağlantısını paylaşabilirsin.</p>'+link('iletisim/','Hata bildir'),'TikLiona',kind='WebPage')
render()


# Publish only final, canonical URLs. Do not submit fragments, the legacy
# redirect, language toggles, personal screens or revision parameters.
ns='http://www.sitemaps.org/schemas/sitemap/0.9'
sitemap=ET.Element('urlset',xmlns=ns)
fingerprints={}
for path in names:
    url=root+'/'+path
    ET.SubElement(ET.SubElement(sitemap,'url'),'loc').text=url
    fingerprints[url]=sha256((out/path/'index.html').read_bytes()).hexdigest()
write('sitemap.xml',ET.tostring(sitemap,encoding='utf-8',xml_declaration=True))
write('catalog-hashes.json',json.dumps(fingerprints))
key=(here/'indexnow-key').read_text().strip()
write(key+'.txt',key)
write('llms.txt','# TikLiona\n\n> Türkçe konuşanlar için ücretsiz İngilizce pratiği. A1–C2 hikâyelerini, çevirileri, örnekleri ve dersleri hesap açmadan okuyabilirsin.\n\n## İngilizce öğrenme\n\n'+
      ''.join(f'- [{title}]({root}/{path}): {desc}\n' for path,(title,desc,*_) in pages.items()
              if path.count('/')==1 or re.fullmatch('ingilizce-hikayeler/[abc][12]/',path))+
      '\n## Kaynaklar\n\n- [Tüm sayfalar]('+root+'/sitemap.xml)\n')
write('404.html','<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Sayfa bulunamadı | TikLiona</title><link rel="stylesheet" href="/catalog.css"><main><h1>Sayfa bulunamadı</h1>'+link('dersler/','Derslere dön')+'</main></html>')

from check import verify_catalog
verify_catalog(out,root,names,routes)
