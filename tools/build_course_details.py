"""Build reviewed individual-course facts from captured catalog pages plus the hand-reviewed TSV."""
import csv,json,pathlib,re,sys
from urllib.parse import parse_qs,urlsplit
source=pathlib.Path(sys.argv[1])
reviews={r[0]:r[1:] for r in csv.reader(open('tools/course_detail_review.tsv'),delimiter='\t')}
rows=[json.loads(l) for l in (source/'utk-2026-27-course-details.jsonl').read_text().splitlines()]
txt=pathlib.Path('catalog/index.js').read_text();idx=json.loads(txt[txt.index('=')+1:txt.rindex(';')])
by_key={r[0]:r for r in idx['courses']};by_id={r[1]:r[0] for r in idx['courses'] if r[0].startswith('56:')};details={}
for x in rows:
 q=parse_qs(urlsplit(x['url']).query);key=q['catoid'][0]+':'+q['coid'][0];r=by_key[key];code=r[1];desc,dep,condition=reviews[code];m=re.match(r'(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?\s+Credit Hours?',x['body'])
 assert m,code
 h,mx=float(m[1]),float(m[2] or m[1]);r[3]=int(h) if h.is_integer() else h;r[4]=int(mx) if mx.is_integer() else mx;r[6]=None
 deps=[];unmapped=[]
 for elt in dep.split(';') if dep else []:
  kind,expr=elt.split(':',1)
  for cid in re.split('[,|]',expr):
   if cid not in by_id:unmapped.append(cid)
  if code=='EF 152' and expr=='EF 105|COSC 101|COSC 102':expr='EF 105|COSC 101'
  if all(cid in by_id for cid in re.split('[,|]',expr)):
   meta={}
   if code=='CHEM 122' and kind=='pre':meta['manual']='ACT Math ≥25 or SAT Math ≥620'
   if code=='EF 151' and kind=='co':meta['manual']='Approved higher-level math course'
   if code=='BIOL 240' and kind=='pre':meta['manual']='Approved equivalent biology course'
   deps.append([kind,expr,meta])
 # Catalog fields are individually inspected; missing courses or less formal alternatives
 # explicitly require review, not false claims that the dependency has been satisfied.
 extra=[]
 for line in x['body'].splitlines():
  if line.startswith('Credit Restriction:'):
   codes=sorted(set(re.findall(r'\b[A-Z]{2,6} \d{3}[A-Z]?\b',line)))
   extra.append('Catalog credit restriction'+(' involving '+', '.join(codes) if codes else '')+'; check source for exact credit-sharing conditions.')
  elif line.startswith('Repeatability:'):
   match=re.search(r'Maximum (\d+) hours',line)
   extra.append('Repeatability rule'+(' (maximum '+match[1]+' hours)' if match else '')+'; see source.')
  elif line.startswith('Registration Restriction(s):') and not condition:
   extra.append('Registration restricted; consult official source.')
 condition=' '.join(filter(None,[condition,*extra]))
 details[key]={'description':desc,'deps':deps,'condition':condition,'unmapped':sorted(set(unmapped)),'reviewed':not unmapped and code not in ['EF 151','ME 344']}
idx['stats']['individualCourseDetails']=len(details)
idx['stats']['individualCourseDescriptions']=sum(bool(d['description']) for d in details.values())
idx['stats']['individualDependencyReviewed']=sum(d['reviewed'] for d in details.values())
idx['stats']['individualUnmappedDependencyRecords']=sum(bool(d['unmapped']) for d in details.values())
def write(path,var,data):
 pathlib.Path(path).write_text('/* Reviewed official catalog individual course records. */\nconst '+var+'='+json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+';\n')
write('catalog/index.js','UTK_CATALOG_INDEX',idx)
write('catalog/course-details.js','UTK_COURSE_DETAILS',details)
pathlib.Path('catalog/coverage.json').write_text(json.dumps(idx['stats'],indent=2)+'\n')
print(json.dumps({k:v for k,v in idx['stats'].items() if 'individual' in k},indent=2))
