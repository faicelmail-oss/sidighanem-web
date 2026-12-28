#!/usr/bin/env python3
"""Read the Ministry's published Marrakech timetable without executing remote scripts."""
import calendar, datetime, hashlib, json, re, sys, urllib.parse, urllib.request
from pathlib import Path
BASE='https://www.habous.gov.ma/'
CITY=104
COLS=['Fajr','Chorouq','Dhuhr','Asr','Maghrib','Ishae']
def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; SidiGhanem timetable verifier)','Accept':'*/*'}),timeout=30) as f:
        if urllib.parse.urlsplit(f.geturl()).hostname not in ('www.habous.gov.ma','habous.gov.ma'):
            raise ValueError('Unexpected source host')
        if f.status!=200: raise ValueError('Unexpected source status')
        return f.read(3_000_000)
def assets(html):
    return sorted(set(re.findall(r'<script\s+src="(data/horaires-\d{4}-\d{2}\.js(?:\?v=[a-f0-9]+)?)"',html)),key=lambda x:x.split('?')[0])
def parse(raw,url):
    text=raw.decode('utf-8-sig')
    m=re.fullmatch(r'\s*\(window\.HORAIRES_MOIS=window\.HORAIRES_MOIS\|\|\[\]\)\.push\((\{.*\})\);\s*',text,re.S)
    if not m: raise ValueError('Unexpected official timetable encoding')
    obj=json.loads(m[1])
    y,mo=obj['annee'],obj['mois']
    key=f'{y:04d}-{mo:02d}'
    if key not in url or obj['fuseau']!='GMT' or obj['cols']!=COLS: raise ValueError('Unexpected date/timezone/columns')
    city=[v for v in obj['villes'] if v['c']==CITY and v['n']=='مراكش']
    if len(city)!=1: raise ValueError('Marrakech city not unique')
    rows=city[0]['h']
    if len(rows)!=calendar.monthrange(y,mo)[1]: raise ValueError('Incomplete month')
    for row in rows:
        if len(row)!=6 or any(not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',v) for v in row) or row!=sorted(set(row)):
            raise ValueError('Invalid prayer time sequence')
    return key,{'source':url,'sha256':hashlib.sha256(raw).hexdigest(),'times':rows}
def build(existing,html,read,today=None):
    today=today or datetime.datetime.now(datetime.timezone.utc).date()
    current=today.strftime('%Y-%m')
    target_next=(today.replace(day=28)+datetime.timedelta(days=4)).replace(day=1).strftime('%Y-%m')
    links=assets(html)
    if not links: raise ValueError('Official timetable assets not found')
    months=existing.get('months',{}).copy()
    selected=[link for link in links if link[14:21] in (current,target_next)]
    if not selected: raise ValueError('No current or upcoming official timetable asset')
    for link in selected:
        url=urllib.parse.urljoin(BASE,link)
        key,record=parse(read(url),url)
        months[key]=record
    if current not in months: raise ValueError('Current month missing')
    return {'version':1,'city':'Marrakech','cityCode':CITY,'timezone':'GMT','columns':COLS,'months':{k:months[k] for k in sorted(months) if k>=current or k==max([x for x in months if x<current],default='')}}
def main():
    path=Path(sys.argv[1])
    existing=json.loads(path.read_text()) if path.exists() else {}
    new=build(existing,fetch(BASE).decode('utf-8'),fetch)
    if new!=existing:
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_text(json.dumps(new,ensure_ascii=False,indent=2)+'\n')
        print('UPDATED',list(new['months']))
    else: print('UNCHANGED',list(new['months']))
if __name__=='__main__':main()
