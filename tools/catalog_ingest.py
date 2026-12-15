#!/usr/bin/env python3
"""Index *authorized, locally saved* UTK 2026-27 catalog HTML exports.

This is deliberately not a web scraper. A site firewall prevented bulk automated
retrieval, and a complete institutional export is required for a certified
inventory. This importer makes the index reproducible without inventing missing
facts. It never treats unparsed prose as an enrollment rule or a degree audit.
"""
from __future__ import annotations
import argparse, collections, json, re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urljoin, urlparse

YEAR = '2026-2027'
HOST = 'https://catalog.utk.edu/'
IDS = {'56': 'undergraduate', '57': 'graduate'}
CODE = re.compile(r'^([A-Z][A-Z0-9&-]{0,14}\s+\d{3,4}[A-Z]{0,4})\*?\s*[-–—]\s*(.+)$')
CREDITS = re.compile(r'(?<!\w)(\d+)(?:\s*[-–]\s*(\d+))?\s+Credit Hours?', re.I)

def norm(s): return ' '.join(s.split())

def parsed_link(href):
    u = urlparse(urljoin(HOST, href)); q = parse_qs(u.query)
    if u.hostname != 'catalog.utk.edu' or q.get('catoid', [''])[0] not in IDS:
        return None
    return u, q

class CatalogPage(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links=[]; self.current=None; self.title_parts=[]; self.capture_title=False
        self.detail=False; self.detail_parts=[]; self.doc_title=[]; self.in_doc_title=False
        self.catalog_id=None
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='title': self.in_doc_title=True
        if tag=='a' and a.get('href'): self.current=[a['href'],[]]
        if a.get('id')=='course_preview_title': self.capture_title=True;self.detail=True
        if self.detail and tag in ('br','p','div','li','h2','h3'): self.detail_parts.append('\n')
        if self.detail and (a.get('id')=='gateway-toolbar-2' or a.get('id')=='acalog-client-footer'): self.detail=False
    def handle_endtag(self, tag):
        if tag=='title': self.in_doc_title=False
        if tag=='a' and self.current:
            href,parts=self.current; self.links.append((href,norm(''.join(parts))));self.current=None
        if self.capture_title and tag in ('h1','h2'): self.capture_title=False
        if self.detail and tag in ('p','div','li','h1','h2','h3'): self.detail_parts.append('\n')
    def handle_data(self, text):
        if self.current: self.current[1].append(text)
        if self.capture_title: self.title_parts.append(text)
        if self.detail: self.detail_parts.append(text)
        if self.in_doc_title:self.doc_title.append(text)

def source_url(u,q,key): return f'{HOST}{u.path.rsplit("/",1)[-1]}?catoid={q["catoid"][0]}&{key}={q[key][0]}'

def index_files(paths):
    courses={}; programs={}; review=[]; collisions=[]; sources=[]
    detail_pages=[]
    for path in paths:
        page=CatalogPage();page.feed(path.read_text(encoding='utf-8',errors='replace'))
        links=0
        for href,label in page.links:
            parsed=parsed_link(href)
            if not parsed or not label: continue
            u,q=parsed; cid=q['catoid'][0]
            if u.path.endswith('preview_course_nopop.php') and q.get('coid'):
                m=CODE.match(label)
                if not m: continue
                code,title=norm(m[1]),norm(m[2]); uri=source_url(u,q,'coid');links+=1
                rec={'id':code,'title':title,'h':0,'max':0,'unknown':True,'url':uri,
                     'catalogIds':[cid], 'audit':{'status':'index','source':uri,'note':'Index listing only; credits and enrollment rules not reviewed.'}}
                old=courses.get(code)
                if old and old['title']!=title:
                    collisions.append({'code':code,'existing':old,'alternative':rec,'reason':'Same code, different catalog title. Resolve before import.'});continue
                if old: old['catalogIds']=sorted(set(old['catalogIds']+[cid]))
                else: courses[code]=rec
            elif u.path.endswith('preview_program.php') and q.get('poid'):
                if len(label)<3: continue
                key=f'{cid}:{q["poid"][0]}';links+=1
                kind='Certificate' if 'certificate' in label.lower() else 'Minor' if 'minor' in label.lower() else 'Concentration' if 'concentration' in label.lower() else 'Program'
                programs[key]={'id':key,'title':label,'kind':kind,'level':IDS[cid],'url':source_url(u,q,'poid')}
        if page.title_parts:
            detail_pages.append((path,page))
        sources.append({'file':path.name,'recognized_links':links,'course_detail':bool(page.title_parts)})
    for path,page in detail_pages:
        m=CODE.match(norm(''.join(page.title_parts)))
        if not m: continue
        code,title=norm(m[1]),norm(m[2]); body=''.join(page.detail_parts);cre=CREDITS.search(body)
        old=courses.get(code)
        # Detail-only source must be matched to an explicit index URL. Never infer catalog year from a filename.
        if not old or old['title']!=title: review.append({'file':path.name,'code':code,'issue':'Detail has no matching current-year index entry or title differs.'});continue
        if cre:
            h,maximum=int(cre[1]),int(cre[2] or cre[1])
            if 0<=h<=maximum<=30: old.update(h=h,max=maximum,unknown=False)
        # Preserve factual enrollment clauses in a private review report, not a verified dependency.
        clauses=[norm(line) for line in body.splitlines() if re.search(r'prerequisit|corequisit|co-requisit|registration restriction|registration permission|credit restriction|repeatability|recommended background|cross.list',line,re.I)]
        old['audit']={'status':'partial','source':old['url'],'note':'Course detail indexed; enrollment clauses require review before encoding.'}
        review.append({'file':path.name,'code':code,'url':old['url'],'unparsed_enrollment_clauses':clauses,'credits_known':not old['unknown']})
    return {'courses':sorted(courses.values(),key=lambda x:x['id']),'programs':sorted(programs.values(),key=lambda x:(x['level'],x['title'])),'rules':[],'deps':[]}, {'sources':sources,'collisions':collisions,'review':review,'complete':False}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('input_dir',type=Path);p.add_argument('--output',type=Path,default=Path('utk-catalog-index.json'));p.add_argument('--review-output',type=Path,default=Path('utk-catalog-review.json'));a=p.parse_args()
    files=sorted([*a.input_dir.rglob('*.html'),*a.input_dir.rglob('*.htm')]);
    if not files: p.error('No saved catalog HTML files found.')
    db,report=index_files(files)
    if not db['courses'] and not db['programs']: p.error('No current catalog links recognized. Check input files.')
    a.output.write_text(json.dumps({'kind':'utk-catalog','catalogYear':YEAR,'data':db},indent=2),encoding='utf-8')
    a.review_output.write_text(json.dumps(report,indent=2),encoding='utf-8')
    print(f"Indexed {len(db['courses'])} unique course codes and {len(db['programs'])} program links; {len(report['collisions'])} collisions; {len(report['review'])} detail review entries. NOT a certified inventory or requirement audit.")
if __name__=='__main__': main()
