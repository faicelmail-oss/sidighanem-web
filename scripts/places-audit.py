"""Find candidate business positions from the licensed Overture Places layer.
Read-only: does not change public catalogue, review candidates before publication."""
import json,re,sys,unicodedata
from pathlib import Path
cat=json.loads(Path('public/catalogue.json').read_text())['records']
district=json.loads(Path('public/district.json').read_text())
raw=json.loads(Path(sys.argv[1]).read_text())
polygon=district['boundary']['geometry']['coordinates'][0]
def inside(x,y):
    inside=False
    for (a,b),(u,v) in zip(polygon,polygon[1:]):
        if (b>y)!=(v>y) and x<(u-a)*(y-b)/(v-b)+a: inside=not inside
    return inside
def canon(s):
    return ''.join(ch for ch in unicodedata.normalize('NFKD',str(s or '')).lower() if ch.isalnum() and not unicodedata.combining(ch))
def obj(v):
    if isinstance(v,str):
        try:return json.loads(v)
        except ValueError:return v
    return v
def names(p):
    n=obj(p.get('names')) or {}
    return [n.get('primary','')] if isinstance(n,dict) else [n]
places=[]
for f in raw['features']:
    if f.get('geometry',{}).get('type')!='Point':continue
    x,y=f['geometry']['coordinates'][:2]
    if not inside(x,y):continue
    p=f['properties']
    if p.get('operating_status') in ('permanently_closed','closed'):continue
    places.append((p,x,y))
out=[]
for r in cat:
    if r.get('coordinates') and r.get('placement')!='approximate':continue
    key=canon(r['name'])
    for p,x,y in places:
        if len(key)<4 or not any(canon(n)==key for n in names(p)):continue
        out.append(dict(id=r['id'],name=r['name'],lot=r.get('lot'),source=r.get('source'),location=[x,y],overture_id=p.get('id'),confidence=p.get('confidence'),addresses=obj(p.get('addresses')),websites=obj(p.get('websites')),phones=obj(p.get('phones')),sources=obj(p.get('sources')),operating_status=p.get('operating_status')))
Path('coordinate-candidates.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print('Inside district:',len(places),'exact-name candidates:',len(out))
for x in out:print(json.dumps(x,ensure_ascii=False))

# Compact names and business identifiers for manual review of spelling variations.
for p,x,y in places:
    print('PLACE '+json.dumps(dict(name=names(p),location=[x,y],confidence=p.get('confidence'),addresses=obj(p.get('addresses')),websites=obj(p.get('websites')),phones=obj(p.get('phones')),sources=obj(p.get('sources'))),ensure_ascii=False))
