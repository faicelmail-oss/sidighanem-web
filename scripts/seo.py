"""Extend the static pages after profile generation. Requires only Python 3."""
import re, json, html
from pathlib import Path
from urllib.parse import urlparse
import xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]/'public'
base='https://sidighanem.com'
languages=['ar','fr','en']
def text(s):
 return ' '.join(html.unescape(re.sub('<[^>]+>',' ',s)).split())
def e(s):return html.escape(str(s),quote=True)
def pick(a,b,c):return [a,b,c][languages.index(lang)]
def tag(t,**data):return {'@type':t,**data}
def ref(i):return {'@id':i}
def obj(t,i,**data):return {**tag(t),**ref(i),**data}
def clean(s):return re.sub(r'\s+',' ',s).strip(' .،')
def cat(c,l):return ('/' if l=='fr' else '/'+l+'/')+'categories/'+c+'/'
def home(l):return '/' if l=='ar' else '/'+l+'/'
def profile(slug,l):return ('/etablissement/' if l=='fr' else '/'+l+'/place/')+slug+'/'
def file(p):return root/p.strip('/')/'index.html'
methods={'ar':'/ar/methodology/','fr':'/methodologie/','en':'/en/methodologie/'}
rows=json.loads((root/'catalogue.json').read_text())['records']
records={r['id']:r for r in rows}
assert len(rows)==len(records)
cats={
'design':['الأثاث والديكور والسجاد','Meubles, décoration et tapis','Furniture, interiors and rugs'],
'industry':['المصانع والورشات والموردون','Industrie, ateliers et fournisseurs','Manufacturers, workshops and suppliers'],
'art':['المعارض الفنية','Galeries d’art et de design','Art and design galleries'],
'food':['المطاعم والمقاهي ومتاجر الأغذية','Restaurants, cafés et épiceries','Restaurants, cafés and food shops'],
'auto':['السيارات والكراجات والإطارات','Garages, pneus et services auto','Garages, tyres and car services'],
'fashion':['الأزياء والحقائب والإكسسوارات','Mode, sacs et accessoires','Fashion, bags and accessories'],
'health':['الصيدليات والصحة واللياقة','Pharmacies, santé et sport','Pharmacies, health and fitness'],
'beauty':['مستحضرات التجميل والعطور','Cosmétiques et parfums','Cosmetics and fragrances'],
'services':['الخدمات والبنوك والبريد','Services, banques et poste','Business services, banks and post office'],
'other':['متاجر وأنشطة أخرى','Autres commerces et activités','Other shops and businesses']}
advice={
'design':['للطلب عن بعد، أرسل المقاسات وصورة للمكان واسأل عن الخامات وتكلفة التوصيل.','Pour une commande à distance, précisez les dimensions et demandez un échantillon de finition ainsi qu’un devis de livraison.','For a remote order, send measurements and ask for finish samples and a delivery quote.'],
'industry':['لطلب عرض سعر، حدد المواد والكميات والمواصفات التقنية وآجال التسليم.','Pour obtenir un devis, indiquez la matière, les quantités, les spécifications techniques et la date de livraison souhaitée.','For a production quote, specify the material, quantity, technical requirements and delivery date.'],
'art':['تحقق من مواعيد المعرض الحالي وإمكانية الزيارة دون موعد.','Vérifiez les dates de l’exposition en cours et les conditions de visite sur rendez-vous.','Check current exhibition dates and whether you need an appointment.'],
'food':['تحقق من أوقات تقديم الوجبات وإمكانية الحجز قبل التوجه إلى المطعم.','Avant de vous déplacer, vérifiez les horaires de service et les possibilités de réservation.','Check kitchen hours and reservation options before visiting.'],
'auto':['عند طلب تقدير التكلفة، اذكر طراز السيارة وسنة الصنع ومرجع القطعة.','Pour un devis, indiquez le modèle du véhicule, son année et la référence de la pièce.','Include the model, year and part reference when requesting an estimate.'],
'fashion':['للطلب عن بعد، اسأل عن دليل المقاسات والألوان المتوفرة وشروط الاستبدال.','Pour commander à distance, demandez le guide des tailles, les coloris disponibles et les conditions d’échange.','Ask for a size guide, available colours and exchange terms before ordering remotely.'],
'health':['اتصل بالمؤسسة للتأكد من مواعيد العمل وتوفر الخدمة المطلوبة.','Appelez pour confirmer les horaires et la disponibilité du service recherché.','Call ahead to confirm hours and availability of the service you need.'],
'beauty':['للطلبات المهنية، اطلب قائمة المكونات وأحجام العبوات والحد الأدنى للطلب.','Pour un achat professionnel, demandez la composition, les formats et les quantités minimales.','For wholesale enquiries, ask about ingredients, packaging sizes and minimum quantities.'],
'services':['تحقق من الوثائق المطلوبة وإمكانية إنجاز الخدمة عن بعد.','Renseignez-vous sur les documents à fournir et les démarches possibles à distance.','Check which documents you need and whether the service is available remotely.'],
'other':['تأكد من طبيعة النشاط والعنوان الدقيق قبل التنقل.','Confirmez l’activité et l’adresse exacte avant votre déplacement.','Confirm the business activity and exact address before travelling.']}
special={'marrakech-sidi-ghanem':'PostOffice','le-zinc':'Restaurant','iki-restaurant':'Restaurant','le-pavillon-jit':'Restaurant','rpm-garage':'AutoRepair','la-maison-du-pain':'Bakery','oriental-legend':'IceCreamShop','attijariwafa-bank':'BankOrCreditUnion','bank-of-africa':'BankOrCreditUnion','kaviar-crossfit':'ExerciseGym','gueliz-pneus':'TireShop'}
def schema_business(r,body,label,about):
 slug=r['id']
 typ=special.get(slug,{'art':'ArtGallery','auto':'AutomotiveBusiness'}.get(r['category'],'LocalBusiness'))
 if r['en']=='Pharmacy':typ='Pharmacy'
 if not any(r.get(k) for k in ['lot','block','street','coordinates']):typ='Organization'
 street=', '.join(x for x in [lot,block,r.get('street'),'Sidi Ghanem'] if x)
 address=tag('PostalAddress',addressLocality='Marrakech',addressCountry='MA')
 if (lot or block or r.get('street')) and all(str(r[k]) in body for k in ['lot','block','street'] if r.get(k)):address['streetAddress']=street
 business=obj(typ,base+profile(slug,'ar')+'#business',name=r['name'],description=about or label,address=address,mainEntityOfPage=ref(url+'#page'))
 for k,field in [('phone','telephone'),('email','email')]:
  if r.get(k) and ('tel:' if k=='phone' else 'mailto:')+r[k] in raw:business[field]=r[k]
 web=r.get('website','')
 if web and urlparse(web).scheme in ['http','https'] and web in html.unescape(raw):business['url']=web
 social=[s for s in r.get('social',[]) if s.startswith('https://') and s in html.unescape(raw)]
 if social:business['sameAs']=social
 if (r.get('coordinates') and r.get('coordinateSource') and not r.get('coordinateProvider') and not r.get('locationPending') and r.get('placement')!='approximate' and 'center' not in r.get('coordinatePrecision','') and 'place='+slug in raw):
  lon,lat=r['coordinates']
  assert 31.65<lat<31.70 and -8.07<lon<-8.02
  business['geo']=tag('GeoCoordinates',latitude=lat,longitude=lon)
 specs=[]
 for d,value in zip(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],r.get('hours') or []):
  if not value or value not in body:continue
  for start,end in re.findall(r'(\d\d:\d\d)–(\d\d:\d\d)',value):
   specs.append(tag('OpeningHoursSpecification',dayOfWeek='https://schema.org/'+d,opens=start,closes='23:59' if end=='24:00' else end))
 if specs and typ!='Organization':business['openingHoursSpecification']=specs
 return business
def crumb(items):
 return obj('BreadcrumbList',url+'#breadcrumbs',itemListElement=[tag('ListItem',position=n,name=name,item=base+path) for n,(name,path) in enumerate(items,1)])
def snippet(name,label,place,r):
 available=[v for k,v in [('phone',pick('الهاتف','téléphone','phone')),('email',pick('البريد الإلكتروني','e-mail','email')),('website',pick('الموقع الإلكتروني','site web','website')),('hours',pick('أوقات العمل','horaires','hours'))] if r.get(k) and (k=='hours' or r[k] in html.unescape(raw))]
 info=pick('، ',', ',', ').join(available)
 return pick(f'{name} في {place}. {label}. '+(f'بيانات المؤسسة تشمل {info}.' if info else 'تأكد من العنوان وتفاصيل النشاط قبل الزيارة.'),
 f'{name} à {place}. {label}. '+(f'Consultez la fiche pour les informations pratiques ({info}).' if info else 'Vérifiez l’adresse et les modalités de visite avant de vous déplacer.'),
 f'{name} in {place}. {label}. '+(f'View business details including {info}.' if info else 'Confirm the address and visiting arrangements before travelling.'))
def meta(key,val,attr='name'):return f'<meta {attr}="{key}" content="{e(val)}">'
def script(nodes):
 data=json.dumps({'@context':'https://schema.org','@graph':nodes},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
 return '<script type="application/ld+json">'+data+'</script>'
def marked(body):return '<!--sg:start-->'+body+'<!--sg:end-->'
def links(items):
 return ' · '.join(f'<a href="{e(path)}">{e(name)}</a>' for name,path in items)
def render(path,kind,slug,alts):
 global raw,url,lot,block
 url=base+path
 raw=file(path).read_text().replace('/en/methodology/','/en/methodologie/')
 raw=re.sub(r'<script type="application/ld\+json">.*?</script>','',raw,flags=re.S)
 raw=re.sub('<!--sg:start-->.*?<!--sg:end-->','',raw,flags=re.S)
 raw=re.sub(r'<iframe (?!loading="lazy")(?=class="sgpro-map")','<iframe loading="lazy" ',raw)
 raw=raw.replace('>appointment</dd>',pick('>بموعد مسبق</dd>','>Sur rendez-vous</dd>','>By appointment</dd>'))
 area=pick('سيدي غانم، مراكش','Sidi Ghanem, Marrakech','Sidi Ghanem, Marrakech')
 site='SidiGhanem.com'
 siteid=base+'/#website'
 graph=[obj('WebSite',siteid,url=base+'/',name=site,inLanguage=languages)]
 chain=[(area,home(lang))]
 extra={}
 pageType='WebPage'
 if kind=='profile':
  r=records[slug]
  name=r['name'];c=r['category']
  if not r.get('coordinates') or r.get('locationPending') or r.get('placement')=='approximate':
   raw=raw.replace('</svg>'+pick('عرض على الخريطة','Localiser sur la carte','Locate on map')+'</a>', '</svg>'+pick('البحث في خرائط Google','Rechercher sur Google Maps','Search Google Maps')+'</a>')
  mailbox=r.get('email','')
  if r.get('sourceType')=='official' and re.fullmatch(r'[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+',mailbox) and 'mailto:'+mailbox not in raw:
   contactClass='sgpro-contact' if 'class="sgpro-contact"' in raw else 'c-company-links'
   start='<div class="'+contactClass+'">'
   raw=raw.replace(start,start+marked(f'<a href="mailto:{e(mailbox)}" dir="ltr" style="max-width:100%;overflow-wrap:anywhere">{e(mailbox)}</a>'),1)
  label=clean(text(re.search(r'</h1>\s*<p[^>]*>(.*?)</p>',raw,re.S)[1]))
  lot=pick('القطعة رقم ','Lot ','Lot ')+str(r['lot']) if r.get('lot') else ''
  block=pick('المجموعة ','Bloc ','Block ')+str(r['block']) if r.get('block') else ''
  point=pick('، ',', ',', ').join(x for x in [lot,block,r.get('street')] if x)
  place=area+((' · '+point) if point else '')
  title=pick(f'{name} | {label} في {area}',f'{name} | {label} à Sidi Ghanem, Marrakech',f'{name} | {label} in Sidi Ghanem, Marrakech')
  if len(title)>85:title=pick(f'{name} في {area}',f'{name} à Sidi Ghanem, Marrakech',f'{name} in Sidi Ghanem, Marrakech')
  desc=snippet(name,label,place,r)
  body=text(raw.split('<body',1)[1])
  about=text(re.search(r'<h2[^>]*>.*?</h2>\s*<p[^>]*>(.*?)</p>',raw,re.S)[1])
  if any(k in about for k in ['remain to be confirmed','restent à confirmer','قيد التحقق']):
   about=pick(f'{name} في {place}. النشاط المدرج في الدليل هو {label}.',f'{name} figure dans le répertoire de {area} pour l’activité « {label} ».'+(f' Adresse indiquée dans le quartier : {point}.' if point else ''),f'{name} is listed under “{label}” in {area}.'+(f' The listed location is {point}.' if point else ''))
   if r['en']=='Business':
    about=pick(f'يرد اسم {name} في دليل {place}. لم يتأكد نوع النشاط بعد. تأكد من طبيعة الخدمات والعنوان قبل الزيارة.',f'{name} est répertorié à {area} ({point}). L’activité reste à préciser. Vérifiez les services proposés et l’accès avant de vous déplacer.',f'{name} is listed in {place}. Its line of business is unconfirmed. Check the services offered and the entrance before visiting.')
   else:
    about+=' '+advice[c][languages.index(lang)]
   raw=re.sub(r'(<p class="sgpro-description">).*?</p>',lambda m:m[1]+e(about)+'</p>',raw,count=1)
  if r['en']=='Business':
   title=pick(f'{name} | {place}',f'{name} à {place}',f'{name} in {place}')
   desc=about
  elif len(about)>45 and not any(k in about for k in ['is listed under','figure dans le répertoire','النشاط المدرج']):
   first=re.split(r'(?<=[.!؟]) +',about)[0].strip()
   if 35<len(first)<119:
    desc=(place+' · '+first) if name.lower() in first.lower() else (name+' · '+place+'. '+first)
  business=schema_business(r,body,label,about)
  graph.append(business);extra['mainEntity']=ref(business['@id'])
  chain.extend([(cats[c][languages.index(lang)],cat(c,lang)),(name,path)])
 elif kind=='method':
  pageType='AboutPage'
  title=pick('مصادر دليل سيدي غانم ومنهجية تحديد المواقع بمراكش','Sources et méthode de la carte de Sidi Ghanem à Marrakech','Sidi Ghanem Marrakech directory sources and mapping methods')
  desc=pick('تعرف على مصادر دليل سيدي غانم المستقل بمراكش وحدود دقة مواقع المؤسسات ومداخلها على الخريطة.','Comment le répertoire indépendant de Sidi Ghanem à Marrakech utilise les données cartographiques et pourquoi vérifier les accès avant une visite.','Learn how the independent Sidi Ghanem directory uses map data and why you should confirm a business entrance before travelling to Marrakech.')
  raw=re.sub(r'<p>(?:\d{4}-\d\d-\d\d · )?\d+ ([^·]+) · \d+ ([^<]+)</p>',lambda m:f'<p>{len(rows)} {m[1]} · {sum(bool(r.get("coordinates")) for r in rows)} {m[2]}</p>',raw)
  chain.append((title,path))
 else:
  pageType='CollectionPage'
  if kind=='home':
   title=pick('سيدي غانم مراكش | خريطة الحي الصناعي ودليل الشركات والورشات','Sidi Ghanem Marrakech | Carte, entreprises et ateliers','Sidi Ghanem Marrakech | Map, workshops and business directory')
   desc=pick('استكشف الحي الصناعي سيدي غانم بمراكش. ابحث عن الشركات والورشات والمعارض حسب النشاط أو رقم القطعة وقارن العناوين ووسائل التواصل.','Explorez la zone industrielle de Sidi Ghanem à Marrakech. Trouvez ateliers, showrooms et fournisseurs par activité ou numéro de lot et comparez leurs coordonnées.','Explore the Sidi Ghanem industrial district in Marrakech. Find workshops, showrooms and suppliers by trade or lot number and compare contact details.')
   guide=pick('زيارة سيدي غانم والشراء عن بعد','Visiter Sidi Ghanem ou acheter à distance','Visiting Sidi Ghanem or sourcing remotely')
   intro=pick('دليل مستقل للشركات والورشات في الحي الصناعي بمراكش. إذا كنت قادماً من الرباط أو من خارج المدينة، اتصل بالمؤسسة لتأكيد موعد الزيارة ورقم القطعة والمدخل.','Ce guide indépendant recense les entreprises de la zone industrielle de Marrakech. Si vous venez de Rabat ou d’une autre ville, confirmez le rendez-vous, le numéro de lot et l’entrée auprès de l’établissement.','This independent directory covers businesses in Marrakech’s industrial district. Before travelling from Rabat or further afield, confirm the opening hours, lot number and entrance with the business.')
   remote=pick('للطلب عن بعد، قارن الموردين واطلب عرضاً مكتوباً يحدد المواصفات والكمية والسعر وتاريخ التسليم ومصاريف الشحن إلى وجهتك.','À distance, comparez les fournisseurs et demandez un devis écrit précisant les matériaux, les quantités, le prix, les délais et le transport jusqu’à votre destination.','For remote sourcing, compare suppliers and ask for a written quote covering specifications, quantities, lead times and shipping to your destination.')
   raw=raw.replace('</main>',marked(f'<section class="sg-guide"><h2>{guide}</h2><p>{intro}</p><p>{remote}</p></section>')+'</main>')
  else:
   heading=cats[slug][languages.index(lang)]
   title=pick(heading+' في سيدي غانم، مراكش',heading+' à Sidi Ghanem, Marrakech',heading+' in Sidi Ghanem, Marrakech')
   count=sum(x['category']==slug for x in rows)
   desc=pick(f'{heading} في سيدي غانم بمراكش. عدد المؤسسات في الدليل {count}. قارن العناوين وبيانات الاتصال المتاحة قبل الزيارة أو الطلب عن بعد.',f'{heading} à Sidi Ghanem, Marrakech. Comparez les adresses et les coordonnées disponibles pour {count} établissements du quartier.',f'{heading} in Sidi Ghanem, Marrakech. Compare listed addresses and contact details for {count} businesses before visiting or making a remote enquiry.')
   chain.append((heading,path))
   raw=re.sub('<h1>.*?</h1>','<h1>'+e(title)+'</h1>',raw,count=1)
   nav=links([(area,home(lang))])
   raw=raw.replace('<h1>',marked(f'<nav class="sg-trail">{nav}</nav>')+'<h1>',1)
   tip=advice[slug][languages.index(lang)]
   raw=raw.replace('</iframe>','</iframe>'+marked(f'<p class="sg-tip">{tip}</p>'),1)
  ids=re.findall(r'<article [^>]*class="card"[^>]*>\s*<a href="'+re.escape(profile('',lang)[:-1])+r'([^/"]+)/"',raw)
  assert len(ids)==len(set(ids)) and set(ids)=={r['id'] for r in rows if kind=='home' or r['category']==slug},(path,len(ids))
  extra['mainEntity']=obj('ItemList',url+'#list',numberOfItems=len(ids),itemListElement=[tag('ListItem',position=n,name=records[i]['name'],url=base+profile(i,lang)) for n,i in enumerate(ids,1)])
 if len(chain)>1:
  graph.append(crumb(chain));extra['breadcrumb']=ref(url+'#breadcrumbs')
 graph.insert(0,obj(pageType,url+'#page',name=title,url=url,description=desc,inLanguage=lang,isPartOf=ref(siteid),**extra))
 locales={'ar':'ar_MA','fr':'fr_MA','en':'en_GB'}
 head='<title>'+e(title)+'</title>'+meta('description',desc)+f'<link rel="canonical" href="{url}">'
 head+=''.join(f'<link rel="alternate" hreflang="{l}" href="{base+p}">' for l,p in alts.items())
 head+=''.join(meta('og:'+k,v,'property') for k,v in [('title',title),('description',desc),('url',url),('type','website'),('site_name',site),('locale',locales[lang])])
 head+=''.join(meta('og:locale:alternate',locales[x],'property') for x in languages if x!=lang)
 head+=script(graph)
 raw=re.sub(r'<title>.*?</title>|<meta (?:name="description"|property="og:[^"]+")[^>]*>|<link rel="(?:canonical|alternate)"[^>]*>|<script type="application/ld\+json">.*?</script>','',raw,flags=re.S)
 raw=raw.replace('</head>',head+'</head>').replace('/district26.css?v=29','/district26.css?v=30').replace('/sg-directory.css?v=9','/sg-directory.css?v=30')
 file(path).write_text(raw)
expected={}
for kind,keys,fn in [('home',[None],lambda s,l:home(l)),('method',[None],lambda s,l:methods[l]),('category',cats,cat),('profile',records,profile)]:
 for slug in keys:
  alts={l:fn(slug,l) for l in languages};alts['x-default']=alts['ar']
  for lang in languages:
   path=alts[lang];render(path,kind,slug,alts)
   expected[base+path]={l:base+p for l,p in alts.items()}
actual={}
for sm in ET.parse(root/'sitemap.xml').findall('.//{*}loc'):
 assert sm.text.startswith(base+'/sitemap-')
 for entry in ET.parse(root/sm.text.split('/')[-1]).findall('{*}url'):
  u=entry.find('{*}loc').text
  assert u not in actual
  actual[u]={a.get('hreflang'):a.get('href') for a in entry.findall('{*}link')}
assert actual==expected,'Sitemaps must match the catalogue and all language variants'
print('SEO pages validated:',len(expected))
