"""Fail the build on missing, orphaned or accidentally deindexed pages."""
import json
import re
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree as ET
from html.parser import HTMLParser


class Head(HTMLParser):
    def __init__(self,doc):
        super().__init__()
        self.links=set()
        self.canonical=[]
        self.meta={}
        self.feed(doc)

    def handle_starttag(self,tag,attrs):
        d=dict(attrs)
        if tag=='link' and d.get('rel')=='canonical':
            self.canonical.append(d['href'])
        if tag=='meta':
            self.meta[d.get('name') or d.get('property')]=d.get('content')
        if tag=='a' and d.get('href','').startswith('/'):
            self.links.add(d['href'][1:])


def verify_catalog(out,root,names,routes):
    urls=[node.text for node in ET.parse(out/'sitemap.xml').findall('.//{*}loc')]
    assert sorted(urls)==sorted(root+'/'+k for k in names)
    bots=RobotFileParser()
    bots.parse((out/'robots.txt').read_text().splitlines())
    assert bots.site_maps()==[root+'/sitemap.xml']
    for bot in ['Googlebot','bingbot','OAI-SearchBot','Claude-SearchBot','PerplexityBot','ChatGPT-User','Claude-User']:
        assert all(bots.can_fetch(bot,url) for url in urls),bot
    for bot in ['GPTBot','ClaudeBot','CCBot','Google-Extended']:
        assert not bots.can_fetch(bot,root+'/'),bot
    titles,descs,visited=set(),set(),set()
    pending={''}
    while pending:
        path=pending.pop()
        doc=(out/path/'index.html').read_text()
        head=Head(doc)
        title=re.search(r'<title>(.+?)</title>',doc)[1]
        desc=head.meta['description']
        assert desc and desc not in descs and title not in titles,(path,title,desc)
        titles.add(title)
        descs.add(desc)
        assert head.canonical==[root+'/'+path] and head.meta['og:url']==head.canonical[0],path
        assert head.meta['robots'].startswith('index,follow')
        assert (out/head.meta['og:image'].removeprefix(root+'/')).is_file()
        assert json.loads(re.search(r'<script type="application/ld\+json">(.+?)</script>',doc)[1])['@graph'][0]['url']==head.canonical[0]
        visited.add(path)
        for target in head.links:
            if target.startswith('#ders='):
                assert target[6:] in routes
            else:
                assert target in names,(path,target)
                if target not in visited:
                    pending.add(target)
    assert visited==set(names),set(names)-visited
    print(f'{len(visited)} HTML pages, {len(routes)} interactive lesson links. Robots, metadata, JSON-LD, internal links and sitemap OK.')
