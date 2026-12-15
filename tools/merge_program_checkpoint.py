"""Merge public 2026-27 program-detail checkpoints into existing source-linked catalog.
Does not retrieve website records. Preserves prior reviewed information, validates
catalog identifiers, and marks ambiguous / nested choices as reference-only.
"""
import argparse, collections, json, pathlib, re
from urllib.parse import urlparse,parse_qs
P=argparse.ArgumentParser();P.add_argument('checkpoint',type=pathlib.Path);P.add_argument('--catalog',type=pathlib.Path,default=pathlib.Path('catalog'));a=P.parse_args();root=a.catalog
def read_js(name):
 s=(root/name).read_text();return json.loads(s.split('=',1)[1].rsplit(';',1)[0] if 'const ' in s else s.split('UTK_PROGRAM_DETAILS,',1)[1].rsplit(');',1)[0])
def dump(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
def norm(s):return re.sub(r'[\s\u200b]+',' ',s or '').strip()
def canon(s):return re.sub('[^a-z0-9]','',s.lower())
def key(r):
 u=urlparse(r['url']);q=parse_qs(u.query)
 assert u.hostname=='catalog.utk.edu' and u.path=='/preview_program.php'
 return q['catoid'][0]+':'+q['poid'][0]
index=read_js('index.js');programs={r[0]:r for r in index['programs']};courses={r[0]:r for r in index['courses']}
drafts={}
for f in sorted(root.glob('program-details*.js')):
 drafts.update(read_js(f.name))
records={}
for line in a.checkpoint.read_text().splitlines():
 p=json.loads(line);k=key(p);assert k in programs
 assert canon(p['title'])==canon(programs[k][1]),(k,p['title'],programs[k][1])
 assert '2026-2027' in p['catalog'] and (('Undergraduate' in p['catalog'])==(k.startswith('56:'))),p['catalog']
 if k not in drafts:records[k]=p
assert records,'no previously missing program records in checkpoint'
def refkeys(row):
 return list(dict.fromkeys(r['catalog']+':'+r['coid'] for r in row.get('refs',[]) if r['catalog']+':'+r['coid'] in courses))
def direct_row(row):
 ks=refkeys(row)
 if len(ks)!=1 or len(row['refs'])!=1 or 'acalog-course' not in row['kind'].split():return None
 title=norm(row['refs'][0]['title']);text=norm(row['text'])
 if not title or not text.startswith(title):return None
 suffix=text[len(title):].strip()
 # An exact bare course link or an exact credit statement, without qualifiers.
 if not suffix:return (ks[0],None)
 m=re.fullmatch(r'\(?(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?\s+(?:Credit Hours?|credits?|hours?)\)?',suffix,re.I)
 if not m:return None
 h=float(m[1]);mx=float(m[2] or m[1])
 if not 0<=h<=mx<=30:return None
 return ks[0],(int(h) if h.is_integer() else h,int(mx) if mx.is_integer() else mx)
votes=collections.defaultdict(dict)
for k,p in records.items():
 for b in p['blocks']:
  for c in b['children']:
   for row in c.get('rows',[]):
    e=direct_row(row)
    if e and e[1]:votes[e[0]][e[1]]=k
newhours=0;conflicts=[]
for k,v in votes.items():
 r=courses[k]
 if len(v)>1 or (r[3] is not None and (r[3],r[4]) not in v):
  conflicts.append(k)
  # Retain the previously published evidence so an existing plan is not silently
  # modified; actual conflicting program credit values are flagged for review.
  continue
 if r[3] is None and len(v)==1:
  (h,mx),pk=next(iter(v.items()));r[3:5]=[h,mx];r[6]=pk;newhours+=1
words={w:i for i,w in enumerate('zero one two three four five six seven eight nine ten eleven twelve'.split())}
def n(s):return int(s) if s.isdigit() else words.get(s.lower(),0)
def groups(k,p):
 out=[];policies=[];total=None;headings=collections.Counter(norm(b['heading']).lower() for b in p['blocks'])
 for b in p['blocks']:
  h=norm(b['heading']);low=h.lower()
  m=re.fullmatch(r'total(?: credit)? hours\s*:?\s*(\d+)(?:\s*[-–]\s*(\d+))?',low)
  if m:total=[int(m[1]),int(m[2] or m[1])]
  # Ignore wrapping DIVs with nested core groups; the child sections carry the actual requirement.
  children=[c for c in b['children'] if c['type']!='DIV']
  rows=[r for c in children for r in c.get('rows',[]) if norm(r['text'])]
  refs=list(dict.fromkeys(x for c in children for x in refkeys(c)))
  # General course-level elective choices can be represented only when the exact
  # subject and levels are explicit. Expand the catalog record candidates, not guessed credits.
  dynamic=False
  if not refs and len(rows)==1:
   m=re.fullmatch(r'Any\s+([2345])00-?\s+or\s+([2345])00-?\s*level\s+Africana Studies courses',norm(rows[0]['text']),re.I)
   if m:
    lv={int(m[1]),int(m[2])};refs=[r[0] for r in courses.values() if r[0].split(':')[0]==k.split(':')[0] and r[1].startswith('AFST ') and int(re.search(r'\d+',r[1])[0])//100 in lv];dynamic=True
  if not refs:
   if h and children and not re.match(r'^(campus:|total(?: credit)? hours|credit hours)',low):policies.append(h)
   continue
  ds=[direct_row(row) for row in rows]
  pure=bool(ds) and all(x is not None for x in ds) and len(ds)==len(refs) and {x[0] for x in ds}==set(refs) and all(c['type'] in ['UL','OL'] for c in children if c['text'])
  mode='reference';target=0;note='Catalog choices captured; review alternatives, timing, grades, and allocation before counting.'
  # If the heading contains explicit credit hours, keep that fact in the label.
  suffix=re.search(r'\(\s*(?:at least\s+)?(\d+)\s+(?:credit\s+)?hours?\s*\)',low)
  hours=int(suffix[1]) if suffix else None
  stem=re.sub(r'\(\s*(?:at least\s+)?\d+\s+(?:credit\s+)?hours?\s*\)','',low).strip(' :')
  if pure:
   # Do not count identically named sections from different concentration/track branches as all required.
   if headings[low]==1 and re.fullmatch(r'(?:complete|required courses?|core courses?|required|complete each of the following courses)',stem):
    if hours is None or all(courses[x][3] is not None and courses[x][3]==courses[x][4] for x in refs) and sum(courses[x][3] for x in refs)==hours:
     mode='count';target=len(refs);note='Explicit required course list; additional program policies remain subject to review.'
   else:
    m=re.fullmatch(r'(?:electives?\s*-\s*)?(?:select|choose|complete)\s+(?:any\s+)?(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:additional\s+)?(?:courses?|classes?)(?:\s+(?:from|in)\s+.+)?',stem)
    if m and 0<n(m[1])<=len(refs):
     t=n(m[1]);known=all(courses[x][3] is not None for x in refs)
     if hours is None or known and sum(sorted(courses[x][3] for x in refs)[:t])>=hours:
      mode='count';target=t;note='Explicit number of choices from the catalog list; credit and policy constraints require review.'
     elif hours and known and sum(courses[x][4] for x in refs)>=hours:
      # Do not substitute an hour total for a simultaneous course-count requirement.
      note=f'Catalog specifies {t} courses and {hours} credits; both must be checked.'
    m=re.fullmatch(r'(?:[a-z]\.\s*)?(?:select|choose|complete)\s+(\d+)\s+(?:credit\s+)?hours?',stem)
    if m and all(courses[x][3] is not None for x in refs) and 0<int(m[1])<=sum(courses[x][4] for x in refs):
     mode='credits';target=int(m[1]);note='Explicit credit-hour target from the listed choices.'
  if dynamic:note='Catalog permits courses from the indicated subject and levels. Check the listed nine credits, course-count minimum, and program credit-sharing cap.'
  if any(x in conflicts for x in refs) and mode!='reference':mode='reference';target=0;note+=' Conflicting course credit evidence requires review.'
  sequence=[]
  for r in rows:
   ks=refkeys(r);txt=norm(r['text']);suffix=txt[len(norm(r['refs'][0]['title'])):].strip() if ks and len(r['refs'])==1 and txt.startswith(norm(r['refs'][0]['title'])) else txt
   con=re.search(r'(?:^|\s)(or|and|and either|either)\s*:?$',suffix,re.I)
   if ks or con:
    sequence.append([ks,con[1].upper() if con else ''])
  out.append(dict(heading=h or 'Catalog course choices',keys=refs,mode=mode,target=target,note=note,**({'sequence':sequence} if sequence and mode=='reference' else {})))
 policies += p.get('fallbackHeadings',[])
 if k=='56:36302' and not policies:policies=['Program Components','Eligibility and Admission','Admission Process','Coursework','Faculty Mentorship','Academic Advising']
 return {'groups':out,'totalCredits':total,'sectionCount':len(p['blocks']) or len(policies),'policySections':list(dict.fromkeys(policies)),**({'detailTitle':p['title']} if p['title']!=programs[k][1] else {})}
for k,p in records.items():drafts[k]=groups(k,p)
stats=index['stats']
stats.update(programDetails=len(drafts),encodedGroups=sum(g['mode']!='reference' for d in drafts.values() for g in d['groups']),referenceGroups=sum(g['mode']=='reference' for d in drafts.values() for g in d['groups']),creditEvidence=sum(r[3] is not None for r in courses.values()),programReferenceCourses=len({k for d in drafts.values() for g in d['groups'] for k in g['keys']}))
stats['additionalCreditConflicts']=len(conflicts)
stats['lastProgramBatch']=len(records)
# Keep stable shard paths and limit every file; previous assets use three shards.
parts=[{}, {}, {}]
for i,(k,d) in enumerate(drafts.items()):parts[i%3][k]=d
for i,part in enumerate(parts):
 name='program-details.js' if i==0 else f'program-details-{i+1}.js'
 payload= ('const UTK_PROGRAM_DETAILS='+dump(part)+';' if i==0 else 'Object.assign(UTK_PROGRAM_DETAILS,'+dump(part)+');')
 assert len(payload.encode())<950000,(name,len(payload))
 (root/name).write_text('/* Source-linked 2026–27 UTK program details. */\n'+payload+'\n')
(root/'index.js').write_text('/* Source-linked 2026–27 UTK catalog directory. */\nconst UTK_CATALOG_INDEX='+dump(index)+';\n')
(root/'coverage.json').write_text(json.dumps(stats,indent=2)+'\n')
(root/'credit-conflicts.json').write_text(json.dumps({'additionalConflictKeys':conflicts,'note':'Previously published credit evidence retained; compare program evidence against the individual course page.'},indent=2)+'\n')
print(json.dumps({'newPrograms':len(records),'newGroups':sum(len(drafts[k]['groups']) for k in records),'newEncodedGroups':sum(g['mode']!='reference' for k in records for g in drafts[k]['groups']),'newCreditEvidence':newhours,'conflicts':len(conflicts),'coverage':stats},indent=2))
