from lxml import html,etree
from pathlib import Path
from urllib.parse import urljoin,urlsplit,unquote
from collections import Counter,defaultdict
import json,re,sys
D=Path(__file__).resolve().parents[1]/'public';base='https://sidighanem.com'
def route(p):return '/'+str(p.relative_to(D)).removesuffix('index.html')
pages={route(p):html.fromstring(p.read_bytes(),parser=html.HTMLParser(encoding='utf-8')) for p in D.rglob('*.html')}
files={route(p) for p in D.rglob('*') if p.is_file()}
sm={}
for x in etree.parse(str(D/'sitemap.xml')).findall('.//{*}loc'):
 for u in etree.parse(str(D/x.text.split('/')[-1])).findall('{*}url'):
  url=u.find('{*}loc').text
  assert url.startswith(base+'/') and url not in sm
  sm[url]={a.get('hreflang'):a.get('href') for a in u.findall('{*}link')}
issues=defaultdict(list);counts=Counter();titles=Counter();descs=Counter();edges=defaultdict(set);types=Counter()
for path,s in pages.items():
 def check(ok,k,info=''):
  if not ok:issues[k].append((path,info))
 url=base+path
 no=any('noindex' in v for v in s.xpath('//meta[@name="robots"]/@content'))
 check(no==(url not in sm),'indexability')
 for a in s.xpath('//@href|//@src|//@action'):
  u=urlsplit(urljoin(url,a));p=unquote(u.path)
  if u.hostname not in ['sidighanem.com','sidighanem.onrender.com']:continue
  check(p in files,'missing',a)
  if p in pages:
   if u.fragment:check(bool(pages[p].xpath('//*[@id=$v]',v=u.fragment)),'anchor',a)
 for a in s.xpath('//a/@href'):
  if a.startswith('/'):edges[path].add(a.split('#')[0].split('?')[0])
 if no:continue
 lang=s.get('lang')
 check(s.xpath('//link[@rel="canonical"]/@href')==[url],'canonical')
 alt={a.get('hreflang'):a.get('href') for a in s.xpath('//link[@hreflang]')}
 check(set(alt)=={'fr','ar','en','x-default'} and alt.get(lang)==url and alt.get('ar')==alt.get('x-default') and all(sm.get(v)==alt for v in alt.values()),'alternates')
 check(len(s.xpath('//h1'))==1,'h1')
 for name,query,c in [('title','//title/text()',titles),('description','//meta[@name="description"]/@content',descs)]:
  v=s.xpath(query);check(len(v)==1 and bool(v[0].strip()),name)
  if v:c[v[0]]+=1;check(s.xpath('//meta[@property="og:'+name+'"]/@content')==v,'og '+name)
 schema=[]
 for x in s.xpath('//script[@type="application/ld+json"]/text()'):
  j=json.loads(x);schema+=j.get('@graph',[j])
 types.update([str(j.get('@type')) for j in schema])
 check(any(j.get('@type') in ['WebPage','CollectionPage','AboutPage'] and j.get('url')==url for j in schema),'page schema')
 if '/place/' in path or '/etablissement/' in path:
  check(any(j.get('@id','').endswith('#business') for j in schema),'entity ID')
  check(any(j.get('@type')=='BreadcrumbList' for j in schema),'breadcrumbs')
for c in [titles,descs]: print(len(c),sum(v>1 for v in c.values()))
seen={'/'};todo=['/']
while todo:
 for a in edges[todo.pop()]-seen:todo.append(a);seen.add(a)
print(len(pages),len(sm),'orphan',len(set(sm)-{base+p for p in seen}),'invalid sitemap',len(set(sm)-{base+p for p in pages}),types)
for k,v in issues.items():print(k,len(v),Counter(a for _,a in v).most_common(5),v[:1])
assert not issues and len(sm)==len(titles)==len(descs) and all(u[len(base):] in seen for u in sm)
assert not any('sidighanem.onrender.com' in raw for raw in (p.read_text() for p in D.rglob('*.html')))
assert 'Sitemap: '+base+'/sitemap.xml' in (D/'robots.txt').read_text()
catalog={r['id']:r for r in json.loads((D/'catalogue.json').read_text())['records']}
identities=defaultdict(set)
for u,alts in sm.items():
 path=u[len(base):]
 doc=pages[path]
 assert doc.get('dir')==('rtl' if doc.get('lang')=='ar' else 'ltr'),path
 assert doc.xpath('//meta[@property="og:url"]/@content')==[u]
 graph=json.loads(doc.xpath('//script[@type="application/ld+json"]/text()')[0])['@graph']
 nodes={n['@id']:n for n in graph}
 assert len(nodes)==len(graph)
 page=nodes[u+'#page']
 assert page['name']==doc.xpath('//title/text()')[0] and page['inLanguage']==doc.get('lang')
 if page['@type']=='CollectionPage':
  lst=page['mainEntity']
  assert lst['numberOfItems']==len(lst['itemListElement'])
  assert [i['url'] for i in lst['itemListElement']]==[base+a for a in doc.xpath('//article[@class="card"]/a/@href')]
 if 'breadcrumb' in page:
  crumbs=nodes[page['breadcrumb']['@id']]['itemListElement']
  assert all(x['item'] in sm and x['position']==n for n,x in enumerate(crumbs,1)) and crumbs[-1]['item']==u
 if page['@type']!='WebPage':continue
 slug=path.split('/')[-2];r=catalog[slug]
 entity=nodes[page['mainEntity']['@id']]
 assert entity['mainEntityOfPage']=={'@id':page['@id']}
 assert entity['name']==r['name']==doc.xpath('//h1')[0].text_content()
 assert entity['address']['addressCountry']=='MA'
 assert entity['@id']==alts['ar']+'#business'
 identities[slug].add((entity['@id'],entity['@type']))
 links=doc.xpath('//body//a/@href')
 for field,prefix in [('telephone','tel:'),('email','mailto:'),('url','')]:
  if field in entity:assert prefix+entity[field] in links,(path,field)
 if 'geo' in entity:
  assert r.get('placement')!='approximate'
  assert not r.get('locationPending') and not r.get('coordinateProvider')
  assert [entity['geo']['longitude'],entity['geo']['latitude']]==r['coordinates']
 for segment in entity.get('openingHoursSpecification',[]):
  assert segment['opens']<segment['closes'],path
assert set(identities)==set(catalog) and all(len(v)==1 for v in identities.values())
print('Validated localized business entities:',len(identities))
for path,doc in pages.items():
 if base+path not in sm:continue
 graph=json.loads(doc.xpath('//script[@type="application/ld+json"]/text()')[0])['@graph']
 for n in graph:
  for href in n.get('sameAs',[]):assert href in doc.xpath('//body//a/@href'),path
  if n.get('@id','').endswith('#business'):
   assert n['description'] in ' '.join(doc.xpath('//body')[0].text_content().split()),path
