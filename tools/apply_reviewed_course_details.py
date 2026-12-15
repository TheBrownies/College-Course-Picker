"""Apply reviewed course facts to the existing planner without changing saved plans."""
import json,re
from pathlib import Path
p=Path('index.html');s=p.read_text();m=re.search(r'const BASE=(\{.*?\});',s);base=json.loads(m[1])
def load(p):return json.loads(Path(p).read_text().split('=',1)[1].rsplit(';',1)[0])
idx=load('catalog/index.js');details=load('catalog/course-details.js')
bykey={r[0]:r for r in idx['courses']};bycode={r[1]:r for r in idx['courses'] if r[0].startswith('56:')};existing={c['id']:c for c in base['courses']}
def url(key,program=False):
 c,i=key.split(':');return f'https://catalog.utk.edu/preview_'+('program.php?catoid='+c+'&poid=' if program else 'course_nopop.php?catoid='+c+'&coid=')+i
def ensure(row):
 key,code,title,h,mx,core,source=row
 c=existing.get(code)
 if c is None:
  c={'id':code,'title':title,'h':h or 0,'max':mx or 0,'unknown':h is None,'url':url(key),'catalogKey':key,'catalogTitleVerified':True,'audit':{'status':'index','source':url(key),'note':'Directory record; enrollment requirements and description not yet individually reviewed.'}}
  base['courses'].append(c);existing[code]=c
 if c.get('catalogKey')==key and c.get('unknown') and h is not None:
  c.update(h=h,max=mx,unknown=False)
  if source:c['creditSource']=url(source,True)
 return c
for c in list(existing.values()):
 if (r:=bykey.get(c.get('catalogKey'))) and c.get('unknown'):ensure(r)
for k,d in details.items():
 r=bykey[k];c=ensure(r);code=r[1]
 if c.get('catalogKey')!=k:raise ValueError(('conflicting prior source',code))
 c.update(title=r[2],h=r[3],max=r[4],unknown=False,url=url(k),catalogKey=k,catalogTitleVerified=True)
 c.pop('creditSource',None)
 if d['description']:c.update(description=d['description'],descriptionSource=url(k),descriptionKind='catalog summary')
 old=c.get('audit',{})
 note='Individual official catalog record reviewed.'
 if not d['reviewed']:note+=' Some enrollment conditions still need review.'
 if d['unmapped']:note+=' Missing current directory prerequisite codes: '+', '.join(d['unmapped'])+'.'
 c['audit']={**old,'status':'verified' if d['reviewed'] else 'partial','note':note,'condition':d['condition'] or old.get('condition',''),'source':url(k),'disputed':False}
 if d['unmapped']:c['catalogUnmappedPrerequisites']=d['unmapped']
 if code=='MATH 231':base['deps']=[v for v in base['deps'] if v[:3]!=['MATH 231','pre','MATH 141,MATH 142']]
 for kind,expr,meta in d['deps']:
  for dep in re.split('[,|]',expr):ensure(bycode[dep])
  if not any(v[:3]==[code,kind,expr] for v in base['deps']):base['deps'].append([code,kind,expr,{**meta,'verified':True,'source':url(k)}])
  elif meta:
   for v in base['deps']:
    if v[:3]==[code,kind,expr]:
     if len(v)==3:v.append({})
     v[3]={**meta,**v[3],'verified':True}
s=s[:m.start(1)]+json.dumps(base,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+s[m.end(1):]
s=s.replace('<script src="catalog/program-details.js"></script><script src="catalog/app.js"></script>','<script src="catalog/program-details.js"></script><script src="catalog/program-details-2.js"></script><script src="catalog/program-details-3.js"></script><script src="catalog/course-details.js"></script><script src="catalog/app.js"></script>')
p.write_text(s)
print(len(base['courses']),sum(bool(c.get('description')) for c in base['courses']),sum(c.get('audit',{}).get('status')=='verified' for c in base['courses']),len(base['deps']))
