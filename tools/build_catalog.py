"""Normalize captured 2026–27 UTK public catalog directory and program-detail records.
Input: official browser-visible index page JSON and program-detail JSONL checkpoint files.
No web requests, no guessed catalog IDs, and no full narrative descriptions published.
"""
import argparse, collections, json, pathlib, re
from urllib.parse import urlsplit, parse_qs
P=argparse.ArgumentParser();P.add_argument('source',type=pathlib.Path);P.add_argument('--output',type=pathlib.Path,default=pathlib.Path('catalog'));args=P.parse_args()
root=args.source;out=args.output;out.mkdir(parents=True,exist_ok=True)
def read(name):return json.loads((root/name).read_text())
def key(u,field):
    q=parse_qs(urlsplit(u).query);assert urlsplit(u).hostname=='catalog.utk.edu' and q['catoid'][0] in ('56','57')
    return q['catoid'][0]+':'+q[field][0]
def norm(s):return re.sub(r'\s+',' ',s or '').strip()
def category(t,level):
    if 'utrack requirements' in t.lower():return 'Progression plan'
    if re.search(r'certificate',t,re.I):return 'Certificate'
    if re.search(r'\bminor\b',t,re.I):return 'Minor'
    if re.search(r'concentration|specialization|track|emphasis',t,re.I):return 'Concentration / track'
    if re.search(r'\bmajor\b|\bPhD\b|\bDVM\b|\bJD\b',t,re.I):return 'Major / degree'
    return 'Other program'
courses={};course_counts={};bad=[]
for level,cid,expected in [('undergraduate','56',50),('graduate','57',46)]:
    pages=read(f'utk-2026-27-{level}-course-index.json')
    assert [x['page'] for x in pages]==list(range(1,expected+1)),f'Missing or duplicated {level} index pages'
    count=0
    for page in pages:
        assert len(page['rows'])==(100 if page['page']<expected else len(page['rows'])) and 0<len(page['rows'])<=100
        for x in page['rows']:
            k=key(x['url'],'coid');assert k.startswith(cid+':') and k not in courses
            m=re.fullmatch(r'([A-Z][A-Z0-9&-]{0,14})\s+(\d{3,4}[A-Z]{0,4})(\*)?\s*[-–]\s*(.+)',norm(x['title']))
            assert m,x
            courses[k]=[k,m[1]+' '+m[2],m[4],None,None, bool(m[3]),None]
            count+=1
    assert len({c[1] for k,c in courses.items() if k.startswith(cid+':')})==count
    course_counts[level]=count
programs={}
for level,filename in [('undergraduate','undergraduate-program'),('graduate','graduate-program'),('graduate','graduate-certificate')]:
    for x in read('utk-2026-27-'+filename+'-index.json'):
        k=key(x['url'],'poid');t=norm(x['title']);assert t
        assert k not in programs or programs[k][1]==t
        programs[k]=[k,t,category(t,level)]
details={}
for f in sorted(root.glob('utk-2026-27-program-details*.jsonl')):
    for line in f.read_text().splitlines():
        p=json.loads(line);k=key(p['url'],'poid')
        assert k in programs and norm(p['title']).lower()==norm(programs[k][1]).lower(),(k,p['title'],programs.get(k))
        details[k]=p
# Credit evidence is collected only from distinct catalog-linked program course rows.
credit_votes=collections.defaultdict(set);credit_sources=collections.defaultdict(dict);refs=set()
for pk,p in details.items():
    for b in p['blocks']:
        for c in b['children']:
            for rr in c.get('refs',[]):
                k=rr['catalog']+':'+rr['coid'];refs.add(k)
                m=re.search(r'(\d+(?:\.\d+)?)\s*(?:[-–]\s*(\d+(?:\.\d+)?))?\s*Credit Hours?',rr.get('creditText',''),re.I)
                if m:
                    h,mx=float(m[1]),float(m[2] or m[1])
                    if 0<=h<=mx<=30:credit_votes[k].add((h,mx));credit_sources[k][(h,mx)]=pk
assert refs<=set(courses),f'Unindexed program course references: {refs-set(courses)}'
for k,vs in credit_votes.items():
    if len(vs)==1 and k in courses:
        h,mx=next(iter(vs));courses[k][3]=int(h) if h.is_integer() else h;courses[k][4]=int(mx) if mx.is_integer() else mx;courses[k][6]=credit_sources[k][(h,mx)]
# Identify simple explicit lists conservatively. Everything ambiguous remains a clearly
# labeled catalog reference (not a counted degree audit). No claim of equivalency or
# academic eligibility is derived from mere appearance in a program.
numwords={'one':1,'two':2,'three':3,'four':4,'five':5,'six':6,'seven':7,'eight':8,'nine':9,'ten':10}
def number(s):return int(s) if s.isdigit() else numwords.get(s.lower(),0)
def make_groups(p):
    gs=[];total=None;policies=[]
    for b in p['blocks']:
        heading=norm(b['heading']);low=heading.lower()
        if re.search(r'^total credit hours\s+\d+',low):
            m=re.search(r'(\d+)(?:\s*[-–]\s*(\d+))?',heading);total=[int(m[1]),int(m[2] or m[1])] if m else total
        rows=[r for c in b['children'] for r in c.get('rows',[]) if norm(r.get('text'))]
        referenced=list(dict.fromkeys(rr['catalog']+':'+rr['coid'] for c in b['children'] for rr in c.get('refs',[]) if rr['catalog']+':'+rr['coid'] in courses))
        explicit=[r for r in rows if 'acalog-course' in r.get('kind','').split()]
        exactkeys=list(dict.fromkeys(rr['catalog']+':'+rr['coid'] for r in explicit for rr in r.get('refs',[]) if rr['catalog']+':'+rr['coid'] in courses))
        if not referenced:
            if heading and b['children'] and not re.match(r'^(?:credit hours|campus:|total credit hours)',low):policies.append(heading)
            continue
        # Unlinked nonblank rows, extra qualifiers after credit hours, repeated course IDs,
        # embedded OR groups, or referenced prose imply an ambiguous list.
        pure=bool(explicit) and len(explicit)==len(rows) and len(exactkeys)==len(explicit) and set(exactkeys)==set(referenced)
        for r in explicit:
            text=norm(r['text']);m=re.search(r'\bCredit Hours?\b(.*)$',text,re.I)
            if not m or norm(m[1]):pure=False
        # Direct course references confined to lists; separate prose might qualify the group.
        if any(c['type'] not in ['UL','OL'] and norm(c.get('text')) for c in b['children']):pure=False
        mode='reference';target=0;reason='Catalog course list; alternative, sequence, or eligibility conditions require review.'
        if pure and re.fullmatch(r'(complete|required courses?|core courses?|required)\s*:?\s*',low):
            mode='count';target=len(exactkeys);reason='Explicit required course list; other program conditions still need review.'
        elif pure:
            m=re.fullmatch(r'(?:select|choose|complete)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:courses?|classes?)\s*:?\s*',low)
            if m and 0<number(m[1])<=len(exactkeys):
                mode='count';target=number(m[1]);reason='Explicit number of courses from the listed choices.'
            m=re.fullmatch(r'(?:select|choose|complete)\s+(\d+)\s+(?:credit\s+)?hours?\s*:?\s*',low)
            if m and all(courses[k][3] is not None for k in exactkeys) and 0<int(m[1])<=sum(courses[k][4] for k in exactkeys):
                mode='credits';target=int(m[1]);reason='Explicit credit-hour target from the listed choices.'
        # Capture factual row relationships, avoiding republication of narrative prose.
        # Course order and conjunctions are useful even where the rule is not executable.
        sequence=[]
        for r in rows:
            rs=list(dict.fromkeys(z['catalog']+':'+z['coid'] for z in r.get('refs',[]) if z['catalog']+':'+z['coid'] in courses))
            if rs:
                suffix=re.search(r'\bCredit Hours?\b(.*)$',norm(r.get('text')),re.I)
                connector=norm(suffix[1]) if suffix else ''
                if connector.lower() not in ['or','and']:connector=''
                sequence.append([rs,connector])
            elif norm(r.get('text')).lower() in ['or','and']:
                sequence.append([[],norm(r.get('text')).lower()])
        gs.append({'heading':heading or 'Catalog course choices','keys':referenced,'mode':mode,'target':target,'note':reason,**({'sequence':sequence} if sequence and mode=='reference' else {})})
    return {'groups':gs,'totalCredits':total,'sectionCount':len(p['blocks']),'policySections':list(dict.fromkeys(policies))}
drafts={k:make_groups(p) for k,p in details.items()}
counts={'programIndex':len(programs),'programDetails':len(drafts),'courseIndex':len(courses),'courseIndexByLevel':course_counts,'creditEvidence':sum(c[3] is not None for c in courses.values()),'creditConflicts':sum(len(v)>1 for v in credit_votes.values()),'programReferenceCourses':len(refs),'encodedGroups':sum(g['mode']!='reference' for d in drafts.values() for g in d['groups']),'referenceGroups':sum(g['mode']=='reference' for d in drafts.values() for g in d['groups'])}
def write_js(name,const,data):
    # JS literal, escaping closing tags safely for any later embedding.
    (out/name).write_text('/* Generated from 2026–27 UTK catalog directory records. */\nconst '+const+'='+json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+';\n')
write_js('index.js','UTK_CATALOG_INDEX',{'year':'2026-2027','stats':counts,'programs':list(programs.values()),'courses':list(courses.values())})
# Split the detail assets so each remains below common repository API size limits.
parts=[{}, {}, {}]
for i,(k,v) in enumerate(drafts.items()):parts[i%3][k]=v
for i,part in enumerate(parts):
    name='program-details.js' if i==0 else f'program-details-{i+1}.js'
    if i==0:write_js(name,'UTK_PROGRAM_DETAILS',part)
    else:(out/name).write_text('/* Additional source-linked program records. */\nObject.assign(UTK_PROGRAM_DETAILS,'+json.dumps(part,ensure_ascii=False,separators=(',',':'))+');\n')
(out/'coverage.json').write_text(json.dumps(counts,indent=2)+'\n')
print(json.dumps(counts,indent=2))
