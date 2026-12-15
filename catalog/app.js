/* Complete directory add-on; authoritative source IDs are separate from planner course codes.
   Program group drafts are never certified as complete degree audits. */
const UTK_DIRECTORY = typeof UTK_CATALOG_INDEX === 'object' ? UTK_CATALOG_INDEX : {year:'2026-2027',programs:[],courses:[],stats:{}};
const UTK_DRAFTS = typeof UTK_PROGRAM_DETAILS === 'object' ? UTK_PROGRAM_DETAILS : {};
const utkCourseIndex = new Map(UTK_DIRECTORY.courses.map(r=>[r[0],r]));
const utkUndergradByCode = new Map(UTK_DIRECTORY.courses.filter(r=>r[0].startsWith('56:')).map(r=>[r[1],r]));
const utkGradByCode = new Map(UTK_DIRECTORY.courses.filter(r=>r[0].startsWith('57:')).map(r=>[r[1],r]));
const utkProgramIndex = new Map(UTK_DIRECTORY.programs.map(r=>[r[0],r]));
let catalogProgramQuery='',catalogProgramKind='all',catalogProgramLevel='all',catalogProgramPage=0;
let catalogCourseQuery='',catalogCourseLevel='all',catalogCoursePage=0;
function catalogUrl(key,kind='course'){
 const m=/^(56|57):(\d+)$/.exec(key||'');if(!m)return 'https://catalog.utk.edu/';
 return 'https://catalog.utk.edu/'+(kind==='program'?'preview_program.php?catoid='+m[1]+'&poid='+m[2]:'preview_course_nopop.php?catoid='+m[1]+'&coid='+m[2]);
}
function catalogLevel(key){return key?.startsWith('57:')?'Graduate':key?.startsWith('56:')?'Undergraduate':'Other'}
function courseRecordKey(c){if(!c)return '';if(c.catalogKey)return c.catalogKey;let u;try{u=new URL(c.url||c.audit?.source||'');return u.hostname==='catalog.utk.edu'&&u.searchParams.has('coid')?u.searchParams.get('catoid')+':'+u.searchParams.get('coid'):''}catch{return ''}}
function queryMatch(query,...fields){const words=String(query||'').toLocaleLowerCase().trim().split(/\s+/).filter(Boolean),hay=fields.join(' ').toLocaleLowerCase();return words.every(w=>hay.includes(w))}
function catalogProgramEntries(){
 const legacy=new Map((data.programs||[]).map(p=>[p.id,p]));
 const entries=UTK_DIRECTORY.programs.map(([key,title,kind])=>{
  const old=legacy.get(key);legacy.delete(key);return {key,title,kind,level:catalogLevel(key),path:old?.path||title+' · '+catalogLevel(key),url:catalogUrl(key,'program'),draft:UTK_DRAFTS[key]};
 });
 for(const p of legacy.values())entries.push({key:p.id,title:p.title,path:p.path||p.title,kind:p.kind||'Other',level:catalogLevel(p.id),url:p.url,draft:UTK_DRAFTS[p.id]});
 for(const path of new Set(data.rules.map(r=>r.p)))if(!entries.some(p=>p.path===path))entries.push({key:'local:'+path,title:path,path,kind:'Custom pathway',level:'Other'});
 return entries;
}
function catalogProgramStatus(p){let rs=data.rules.filter(r=>r.p===p.path);if(rs.some(r=>!r.catalogDraft))return 'Existing planner mapping';if(p.draft)return 'Catalog groups captured · review required';return 'Index only · requirements awaiting retrieval'}
function searchCatalogPrograms(query,kind='all',level='all'){
 const entries=catalogProgramEntries();
 return entries.filter(p=>(kind==='all'?p.kind!=='Progression plan'||!!query:kind===p.kind)&&(level==='all'||p.level===level)&&queryMatch(query,p.title,p.path,p.kind,p.level)).sort((a,b)=>Number(priorityPaths.includes(b.path))-Number(priorityPaths.includes(a.path))||Number(data.rules.some(r=>r.p===b.path&&!r.catalogDraft))-Number(data.rules.some(r=>r.p===a.path&&!r.catalogDraft))||a.title.localeCompare(b.title));
}
function drawCatalogGoals(){
 const selectedEntries=priorityPaths.map(path=>({path,title:catalogProgramEntries().find(p=>p.path===path)?.title||path}));
 $('goalPicker').innerHTML='<div class="catalog-selected">'+(selectedEntries.length?selectedEntries.map(p=>'<span class="catalog-selected-chip"><button class="catalog-chip-title" data-path="'+esc(p.path)+'" onclick="viewPathRequirements(this.dataset.path)">'+esc(p.title)+'</button><button aria-label="'+esc('Stop tracking '+p.title)+'" data-path="'+esc(p.path)+'" onclick="untrackCatalogProgram(this.dataset.path)">×</button></span>').join(''):'<span class="mini muted">No pathways selected. Search for a major, concentration, minor or certificate to begin.</span>')+'</div><div class="catalog-controls"><input id="catalogProgramQuery" type="search" aria-label="Search academic pathways" placeholder="Search majors, concentrations, minors, certificates…" value="'+esc(catalogProgramQuery)+'" oninput="catalogProgramQuery=this.value;catalogProgramPage=0;drawCatalogProgramResults()"><select id="catalogProgramKind" aria-label="Credential type" onchange="catalogProgramKind=this.value;catalogProgramPage=0;drawCatalogProgramResults()">'+['all','Major / degree','Concentration / track','Minor','Certificate','Progression plan','Other program','Custom pathway'].map(k=>'<option value="'+esc(k)+'" '+(k===catalogProgramKind?'selected':'')+'>'+esc(k==='all'?'All credential types':k)+'</option>').join('')+'</select><select aria-label="Program level" onchange="catalogProgramLevel=this.value;catalogProgramPage=0;drawCatalogProgramResults()">'+['all','Undergraduate','Graduate','Other'].map(k=>'<option value="'+k+'" '+(k===catalogProgramLevel?'selected':'')+'>'+esc(k==='all'?'All academic levels':k)+'</option>').join('')+'</select></div><div id="catalogProgramResults"></div>';drawCatalogProgramResults();
}
function drawCatalogProgramResults(){
 const rows=searchCatalogPrograms(catalogProgramQuery,catalogProgramKind,catalogProgramLevel),size=12,pages=Math.max(1,Math.ceil(rows.length/size));catalogProgramPage=Math.max(0,Math.min(catalogProgramPage,pages-1));
 const page=rows.slice(catalogProgramPage*size,(catalogProgramPage+1)*size);
 $('catalogProgramResults').innerHTML='<div class="catalog-result-meta"><span>'+rows.length+' matching catalog pathways'+(!catalogProgramQuery&&catalogProgramKind==='all'?' (uTrack listed under Progression plan)':'')+'</span><span>Page '+(catalogProgramPage+1)+' of '+pages+' <button onclick="catalogProgramPage--;drawCatalogProgramResults()" '+(catalogProgramPage===0?'disabled':'')+'>Previous</button> <button onclick="catalogProgramPage++;drawCatalogProgramResults()" '+(catalogProgramPage===pages-1?'disabled':'')+'>Next</button></span></div><div class="catalog-results">'+page.map(p=>'<article class="catalog-result"><div><strong>'+esc(p.title)+'</strong><small>'+esc(p.level+' · '+p.kind)+'</small><span class="catalog-data-state '+(p.draft||data.rules.some(r=>r.p===p.path&&!r.catalogDraft)?'has-data':'')+'">'+esc(catalogProgramStatus(p))+'</span></div><div class="catalog-result-actions">'+(p.kind==='Progression plan'?'<span class="mini muted">Progression record</span>':priorityPaths.includes(p.path)?'<button data-path="'+esc(p.path)+'" onclick="viewPathRequirements(this.dataset.path)">View plan</button>':'<button class="primary" data-key="'+esc(p.key)+'" onclick="activateCatalogProgram(this.dataset.key)">Track pathway</button>')+'<button data-key="'+esc(p.key)+'" onclick="viewCatalogProgram(this.dataset.key)">Requirements</button>'+(p.url?'<a href="'+esc(p.url)+'" target="_blank" rel="noopener">Official ↗</a>':'')+'</div></article>').join('')+'</div>'+(rows.length?'':'<p class="mini muted">No matching programs. Try a different keyword or credential filter.</p>');
}
function untrackCatalogProgram(path){priorityPaths=priorityPaths.filter(p=>p!==path);if(focus===path)focus=priorityPaths[0]||'';render()}
function catalogCourseCompatibility(row,c){
 if(!c)return true;
 const prior=courseRecordKey(c),sameTitle=String(c.title||'').toLowerCase().replace(/[^a-z0-9]/g,'')===row[2].toLowerCase().replace(/[^a-z0-9]/g,'');
 if(c.userTitle&&!sameTitle)return false;
 if(!prior||prior===row[0])return true;
 return sameTitle&&(!row[3]&&row[3]!==0||c.unknown||c.h===row[3]&&(c.max??c.h)===row[4]);
}
function materializeCatalogCourse(key,quiet=false){
 const row=utkCourseIndex.get(key);if(!row)return null;
 const [catalogKey,id,title,h,max,core,creditSource]=row;let c=data.courses.find(x=>x.id===id);
 if(!catalogCourseCompatibility(row,c)){
  if(!quiet)alert(id+' has a different catalog record already in your planner. The planner cannot count two conflicting versions of one course code. Compare the official records before changing the plan.');
  return null;
 }
 if(!c){c={id,title,h:h??0,max:max??h??0,unknown:h==null,url:catalogUrl(key),catalogKey,catalogTitleVerified:true,audit:{status:'index',source:catalogUrl(key),note:h==null?'Official course directory confirms this code and title. Credit hours and enrollment conditions require review.':'Credit range captured from an official program requirement list; individual course description and enrollment requirements require review.'},...(creditSource?{creditSource:catalogUrl(creditSource,'program')}:{} )};data.courses.push(c)}
 else {
  const previous=courseRecordKey(c);
  if(!previous||previous===key){if(!c.userTitle)c.title=title;c.url=catalogUrl(key);c.catalogKey=key;c.catalogTitleVerified=true;if(c.unknown&&h!=null){c.h=h;c.max=max??h;c.unknown=false;if(creditSource)c.creditSource=catalogUrl(creditSource,'program');}}
  if(previous&&previous!==key)c.catalogVariants=[...new Set([...(c.catalogVariants||[]),previous,key])];
  if(c.unknown&&h!=null&&previous&&previous!==key){/* A different catalog record is not assumed equivalent in credits. */}
 }
 return c;
}
function ensureCatalogProgramRules(p){
 if(!p||p.kind==='Progression plan')return;
 const rules=data.rules.filter(r=>r.p===p.path);
 if(rules.some(r=>!r.catalogDraft))return; // Preserve existing reviewed/custom mappings.
 let info=data.programs.find(x=>x.id===p.key);
 if(!info){info={id:p.key,title:p.title,path:p.path,kind:p.kind,url:p.url,status:p.draft?'partial':'index'};data.programs.push(info)}
 else{if(!info.path)info.path=p.path;if(p.draft&&info.status==='index')info.status='partial'}
 // Only add groups to newly tracked or formerly index-only programs. A new
 // capture cannot overwrite hand-reviewed groups or a student's selections.
 if(p.draft&&!rules.some(r=>r.catalogDraft&&!r.unmapped)){
   let groupNo=0;
   for(const g of p.draft.groups||[]){
    let ids=[],unavailable=[];
    for(const k of g.keys){const c=materializeCatalogCourse(k,true);if(c)ids.push(c.id);else unavailable.push(utkCourseIndex.get(k)?.[1]||k)}
    ids=[...new Set(ids)];if(!ids.length)continue;
    const mode=unavailable.length?'reference':g.mode;
    data.rules.push({p:p.path,n:'Catalog: '+g.heading+' ('+(++groupNo)+')',label:g.heading,mode,t:mode==='reference'?0:g.target,cs:ids,cap:[],partial:true,catalogDraft:true,sourceProgram:p.key,url:p.url,note:g.note+(unavailable.length?' Conflicting or unavailable course records: '+unavailable.join(', ')+'.':''),...(mode==='reference'?{catalogReference:true}:{})});
   }
 }
 let missing=rules.find(r=>r.catalogDraft&&r.unmapped);
 const note=p.draft?'The source groups above are preliminary. Review catalog policies, prerequisites, alternatives, credit allocation, repeats, residency and grades before treating the program as complete.':'Only the official program directory entry has been retrieved. The full requirements have not yet been encoded; the planner cannot certify this pathway.';
 if(missing){missing.note=note;missing.sourceProgram=p.key}
 else data.rules.push({p:p.path,n:'Remaining catalog requirements and institutional conditions',mode:'manual',t:1,cs:[],cap:[],partial:true,unmapped:true,catalogDraft:true,sourceProgram:p.key,url:p.url,note});
}
function refreshCatalogCheckpoints(){
 // Improve existing records with newly captured source evidence, without rewriting
 // a student's custom credit choices or certified course facts.
 for(const c of data.courses){const key=courseRecordKey(c),row=utkCourseIndex.get(key);if(row&&c.unknown&&row[3]!=null){c.h=row[3];c.max=row[4]??row[3];c.unknown=false;if(row[6])c.creditSource=catalogUrl(row[6],'program')}}
 const entries=catalogProgramEntries();
 for(const path of priorityPaths){const p=entries.find(e=>e.path===path);if(p&&p.draft&&data.rules.some(r=>r.p===path&&r.catalogDraft&&r.unmapped)&&!data.rules.some(r=>r.p===path&&!r.catalogDraft))ensureCatalogProgramRules(p)}
}
function activateCatalogProgram(key){
 const p=catalogProgramEntries().find(x=>x.key===key);if(!p||p.kind==='Progression plan')return;
 ensureCatalogProgramRules(p);
 if(!priorityPaths.includes(p.path))priorityPaths.push(p.path);focus=p.path;render();
}
function viewCatalogProgram(key){
 let p=catalogProgramEntries().find(x=>x.key===key);if(!p)return;
 const groups=p.draft?.groups||[];const captured=!!p.draft;const body=$('catalogProgramBody');
 body.innerHTML='<h2>'+esc(p.title)+'</h2><p class="mini muted">'+esc(p.level+' · '+p.kind+' · '+catalogProgramStatus(p))+'</p>'+(p.url?'<p><a href="'+esc(p.url)+'" target="_blank" rel="noopener">Official 2026–27 program requirements ↗</a></p>':'')+(p.draft?.totalCredits?'<p><b>Total published program hours:</b> '+esc(p.draft.totalCredits.join('–').replace(/^(\d+)–\1$/,'$1'))+'</p>':'')+(captured?'<p class="admission-note">The following catalog sections are captured. Only explicitly parsed lists have a numerical target; other courses are reference candidates, not automatically required. Institutional policies and allocation require verification.</p>':'<p class="admission-note">Program title and source verified in the directory. Detailed requirements have not yet been captured.</p>')+(p.kind==='Progression plan'?'':priorityPaths.includes(p.path)?'<button data-path="'+esc(p.path)+'" onclick="document.getElementById(\'catalogProgramDialog\').close();viewPathRequirements(this.dataset.path)">Open tracked requirements</button>':'<button class="primary" data-key="'+esc(p.key)+'" onclick="activateCatalogProgram(this.dataset.key);viewCatalogProgram(this.dataset.key)">Track pathway</button>')+groups.map(g=>'<details class="catalog-detail-group"><summary><strong>'+esc(g.heading)+'</strong> <span class="mini muted">'+(g.mode==='count'?'Choose '+g.target+' courses':g.mode==='credits'?g.target+' credits':'Review required')+' · '+g.keys.length+' catalog references</span></summary><p class="mini">'+esc(g.note)+'</p><div class="catalog-ref-list">'+g.keys.map(k=>{let r=utkCourseIndex.get(k);if(!r)return '';return '<div><button class="course-link" data-key="'+esc(k)+'" onclick="viewCatalogCourse(this.dataset.key)">'+esc(r[1])+'</button> · '+esc(r[2])+' <small>'+esc(catalogCreditLabel(r))+'</small><button data-key="'+esc(k)+'" onclick="addCatalogCourse(this.dataset.key)">+ Add</button></div>'}).join('')+'</div>'+((g.sequence||[]).some(x=>x[1])?'<p class="mini"><b>Catalog sequence indicators:</b> '+g.sequence.map(x=>esc(x[0].map(k=>utkCourseIndex.get(k)?.[1]||k).join(' + ')+(x[1]?' '+x[1].toUpperCase()+' ':''))).join(' · ')+'</p>':'')+'</details>').join('')+(p.draft?.policySections?.length?'<details class="catalog-detail-group"><summary>Other catalog policy / progression sections</summary><ul>'+p.draft.policySections.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><p class="mini muted">Consult the official catalog for policy details.</p></details>':'');
 if(!$('catalogProgramDialog').open)$('catalogProgramDialog').showModal();
}
function catalogCreditLabel(row){let c=data.courses.find(c=>c.id===row[1]);if(c&&courseRecordKey(c)===row[0]&&!c.unknown)return courseCreditText(c,c.id);return row[3]==null?'Credits not indexed':row[3]===row[4]?row[3]+' credits':row[3]+'–'+row[4]+' credits'}
function searchCatalogCourses(query,level='all'){
 const summaries=new Map(data.courses.filter(c=>courseDescription(c)).map(c=>[courseRecordKey(c),courseDescription(c)]));
 return UTK_DIRECTORY.courses.filter(row=>(level==='all'||catalogLevel(row[0])===level)&&queryMatch(query,row[1],row[2],catalogLevel(row[0]),summaries.get(row[0])||''));
}
function drawCatalogCourses(){
 if(!$('catalogCourseResults'))return;
 let rows=searchCatalogCourses(catalogCourseQuery,catalogCourseLevel),size=24,pages=Math.max(1,Math.ceil(rows.length/size));catalogCoursePage=Math.max(0,Math.min(catalogCoursePage,pages-1));
 $('catalogCourseResults').innerHTML='<div class="catalog-result-meta"><span>'+rows.length+' official course records</span><span>Page '+(catalogCoursePage+1)+' of '+pages+' <button onclick="catalogCoursePage--;drawCatalogCourses()" '+(catalogCoursePage===0?'disabled':'')+'>Previous</button> <button onclick="catalogCoursePage++;drawCatalogCourses()" '+(catalogCoursePage===pages-1?'disabled':'')+'>Next</button></span></div><div class="catalog-results">'+rows.slice(catalogCoursePage*size,(catalogCoursePage+1)*size).map(r=>{
  const c=data.courses.find(x=>x.id===r[1]),same=!!c&&courseRecordKey(c)===r[0],isSelected=selected(r[1])&&catalogCourseCompatibility(r,c);const status=same&&c.audit?.status==='verified'?'Enrollment details reviewed':same&&c.audit?.status==='partial'?'Individual details · review required':r[3]!=null?'Credit evidence · dependencies not checked':'Index only · details not checked';
  return '<article class="catalog-result"><div><strong>'+esc(r[1]+' — '+r[2])+'</strong><small>'+esc(catalogLevel(r[0])+' · '+catalogCreditLabel(r))+'</small><span class="catalog-data-state '+(same&&c.audit?.status==='verified'?'has-data':'')+'">'+esc(status)+'</span>'+(same&&courseDescription(c)?'<p class="mini">'+esc(courseDescription(c))+'</p>':'')+'</div><div class="catalog-result-actions"><button data-key="'+esc(r[0])+'" onclick="viewCatalogCourse(this.dataset.key)">Details</button><button '+(isSelected?'disabled':'')+' data-key="'+esc(r[0])+'" onclick="addCatalogCourse(this.dataset.key)">'+(isSelected?(same?'✓ In plan':'Same code in plan · verify version'):'+ Add to plan')+'</button><a href="'+esc(catalogUrl(r[0]))+'" target="_blank" rel="noopener">Official ↗</a></div></article>'
 }).join('')+'</div>'+(rows.length?'':'<p class="mini muted">No matching courses.</p>');
}
function viewCatalogCourse(key){
 const r=utkCourseIndex.get(key);if(!r)return;const current=data.courses.find(c=>c.id===r[1]);
 if(current&&!catalogCourseCompatibility(r,current)){
  $('catalogCourseBody').innerHTML='<h2>'+esc(r[1]+' — '+r[2])+'</h2><p>'+esc(catalogLevel(key)+' · '+catalogCreditLabel(r))+'</p><p class="admission-note">A different record for this course code exists in the planner. The planner cannot safely merge the two records.</p><p><a href="'+esc(catalogUrl(key))+'" target="_blank" rel="noopener">Read this official course record ↗</a></p>';
  $('catalogCourseDialog').showModal();return;
 }
 const c=materializeCatalogCourse(key);if(c){persist();courseInfo(c.id)}
}
function addCatalogCourse(key){const c=materializeCatalogCourse(key);if(!c)return false;if(c.audit?.status!=='verified'&&!confirm(c.id+' has incomplete or unverified catalog enrollment details. Review the official course record before registering. Add provisionally?'))return false;let result=requestCourses([c.id]);render();if($('catalogCourseResults'))drawCatalogCourses();return result;}
