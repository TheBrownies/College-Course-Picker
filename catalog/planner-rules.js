/* Course identity, credit exclusions and semester placement.
   Catalog-verified records and user-entered planning rules are distinguished. */
const VERIFIED_RELATIONS=[
 {type:'same',a:'EEB 402',b:'WFS 405',verified:true,source:'https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=370667',note:'Cross-listed Disease Ecology. One course, one set of credits.'},
 {type:'same',a:'EEB 450',b:'PSYC 450',verified:true,source:'https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=367285',note:'Catalog cross-listing; confirm any program-specific transcript-prefix requirement.'},
 {type:'same',a:'PERS 261',b:'ASST 261',verified:true,source:'https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=368487',note:'Catalog cross-listing.'},
 {type:'same',a:'PERS 262',b:'ASST 262',verified:true,source:'https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=368488',note:'Catalog cross-listing.'},
 {type:'exclusive',a:'EEB 330',b:'EEB 330S',verified:true,source:'https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=367272',note:'Only one version may receive credit.'},
 {"type":"same","a":"EEB 250","b":"ANTH 250","verified":true,"source":"https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=370756","note":"Official catalog cross-listing; one course per cross-list group."},
 {"type":"same","a":"EEB 250","b":"NURS 250","verified":true,"source":"https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=370756","note":"Official catalog cross-listing; one course per cross-list group."},
 {"type":"same","a":"EEB 251","b":"ANTH 251","verified":true,"source":"https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=370757","note":"Official catalog cross-listing; one course per cross-list group."},
 {"type":"same","a":"EEB 251","b":"NURS 251","verified":true,"source":"https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=370757","note":"Official catalog cross-listing; one course per cross-list group."},
 {"type":"same","a":"EEB 305","b":"ANTH 305","verified":true,"source":"https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=367270","note":"Official catalog cross-listing; one course per cross-list group."},
 {"type":"same","a":"EEB 413","b":"UNST 413","verified":true,"source":"https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=367280","note":"Official catalog cross-listing; one course per cross-list group."},
 {"type":"same","a":"EEB 370","b":"PSYC 370","verified":true,"source":"https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=367275","note":"Official catalog cross-listing; one course per cross-list group."},
 {"type":"same","a":"EEB 406","b":"MATH 405","verified":true,"source":"https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=369033","note":"Official catalog cross-listing; one course per cross-list group."},
 {"type":"same","a":"EEB 454","b":"PSYC 454","verified":true,"source":"https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=369019","note":"Official catalog cross-listing; one course per cross-list group."},
 {"type":"same","a":"EEB 479","b":"MICR 479","verified":true,"source":"https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=370758","note":"Official catalog cross-listing; one course per cross-list group."},
 {"type":"same","a":"EEB 459","b":"PSYC 459","verified":true,"source":"https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=367286","note":"Official catalog cross-listing; one course per cross-list group."},
 ...['MATH 132','MATH 141','MATH 147','MATH 152'].map(b=>({type:'priorGrade',a:'MATH 125',b,verified:true,source:'https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=367962',note:'Credit for MATH 125 is not available after a C or better in this calculus course.'}))
];
const GRADE_OPTIONS=['','A','A-','B+','B','B-','C+','C','C-','D+','D','D-','F','P','NP','S','U','W','I'];
const C_OR_BETTER=new Set(['A','A-','B+','B','B-','C+','C']);
const BELOW_C=new Set(['C-','D+','D','D-','F']);
const NO_CREDIT_GRADES=new Set(['F','NP','U','W','I']);
function relationKey(r){return r.type+'|'+(r.type==='priorGrade'?[r.a,r.b]:[r.a,r.b].sort()).join('|')}
function normalizedRelations(rs){return [...new Map((rs||[]).map(r=>[relationKey(r),r])).values()]}
let relationCache=null;
function relationContext(){
 let custom=data.relations||[];
 if(relationCache&&relationCache.custom===custom&&relationCache.length===custom.length)return relationCache;
 let rules=normalizedRelations([...custom,...VERIFIED_RELATIONS]),members=new Map(),exclusions=new Set();
 function group(id){return members.get(id)||[id]}
 for(let r of rules.filter(r=>r.type==='same')){let g=[...new Set([...group(r.a),...group(r.b)])].sort();for(let id of g)members.set(id,g)}
 function pair(a,b){return [a,b].sort().join('|')}
 for(let r of rules.filter(r=>r.type==='exclusive'))for(let a of group(r.a))for(let b of group(r.b))exclusions.add(pair(a,b));
 relationCache={custom,length:custom.length,rules,members,exclusions,prior:rules.filter(r=>r.type==='priorGrade')};return relationCache;
}
function allRelations(){return relationContext().rules}
function equivalentMembers(id){return relationContext().members.get(id)||[id]}
function equivalentKey(id){return equivalentMembers(id)[0]}
function chosenEquivalent(id,chosen=null){
 const candidates=equivalentMembers(id).filter(x=>chosen?chosen.has(x):selected(x));
 candidates.sort((a,b)=>+(S[b]?.term===0)-+(S[a]?.term===0)||+(b===id)-+(a===id)||a.localeCompare(b));
 return candidates.find(x=>!(S[x]?.term===0&&NO_CREDIT_GRADES.has(S[x]?.grade)))||null
}
function relationGradeStatus(id){const g=S[id]?.grade||'';return C_OR_BETTER.has(g)?'cplus':BELOW_C.has(g)?'below':'unknown'}
function priorGradeBlock(id,chosen){return relationContext().prior.find(r=>r.a===id&&chosen.has(r.b)&&S[r.b]?.term===0&&relationGradeStatus(r.b)!=='below'&&S[id]?.term!==0)}
function hardPair(a,b){if(a===b)return false;return equivalentKey(a)===equivalentKey(b)||relationContext().exclusions.has([a,b].sort().join('|'))||conflictPairs.some(g=>g.includes(a)&&g.includes(b))}
function conflictExplanation(id,chosen){
 let eq=chosenEquivalent(id,chosen);if(eq&&eq!==id)return id+' is the same course as '+eq+'; select only one listing.';
 let hard=[...chosen].find(x=>hardPair(id,x));if(hard)return id+' and '+hard+' cannot both be selected under the current credit/alternative rules.';
 let r=priorGradeBlock(id,chosen);if(r)return r.b+' is completed '+(relationGradeStatus(r.b)==='cplus'?'with C or better. Subsequent credit for '+id+' is restricted.':'with no confirmed grade below C. Record the completed grade or confirm eligibility before selecting '+id+'.');
 return ''
}
function creditPriority(a,b){return +(S[b]?.term===0)-+(S[a]?.term===0)||(S[a]?.term??999)-(S[b]?.term??999)||a.localeCompare(b)}
let creditCache=null;
function countableSelectedIds(){
 const ids=Object.keys(S).filter(selected).filter(id=>!(S[id]?.term===0&&NO_CREDIT_GRADES.has(S[id]?.grade)));
 const rel=relationContext(),signature=JSON.stringify(ids.map(id=>[id,S[id]?.term,S[id]?.grade]));if(creditCache?.rel===rel&&creditCache.signature===signature)return creditCache.out;
 const set=new Set(ids),out=[];
 for(const id of ids.sort(creditPriority)){
  if(priorGradeBlock(id,set))continue;
  // If a prior higher calculus grade is expected to be C or better, a later
  // MATH 125 is not counted provisionally until the sequence is corrected.
  if(rel.prior.some(r=>r.a===id&&set.has(r.b)&&S[id]?.term>0&&S[r.b]?.term>0&&S[r.b].term<S[id].term))continue;
  if(!out.some(x=>hardPair(x,id)))out.push(id);
 }
 creditCache={rel,signature,out};return out
}
function actualForRequirement(id){if(!equivalentMembers(id).some(selected))return null;const eligible=new Set(countableSelectedIds());return chosenEquivalent(id,eligible)}
function requirementSelected(id){return actualForRequirement(id)!==null}
function uniqueMatched(ids){let seen=new Set(),out=[];for(const id of ids){let actual=actualForRequirement(id);if(actual&&!seen.has(equivalentKey(actual))){seen.add(equivalentKey(actual));out.push(id)}}return out}
function requirementCredit(id){let actual=actualForRequirement(id);return actual?credit(actual):0}
function requirementSum(ids){return uniqueMatched(ids).reduce((n,id)=>n+requirementCredit(id),0)}
function uniquePlanCredits(ids=Object.keys(S).filter(selected)){let set=new Set(ids);return countableSelectedIds().filter(id=>set.has(id)).reduce((n,id)=>n+credit(id),0)}
function resolveGroup(g,chosen=null){return g.map(id=>chosenEquivalent(id,chosen)||id)}
function dependencyGroups(d,chosen=null){return [...new Map(groups(d).map(g=>resolveGroup(g,chosen)).map(g=>[g.join(','),g])).values()]}
function dependencyGradeEligible(d,id){return !(d[3]?.minGradeC?.includes(id)&&S[id]?.term===0&&BELOW_C.has(S[id]?.grade))}
function depSelected(id){return selected(id)&&!(S[id]?.term===0&&NO_CREDIT_GRADES.has(S[id]?.grade))}
function gradeOptions(id){return GRADE_OPTIONS.map(g=>'<option value="'+esc(g)+'" '+((S[id]?.grade||'')===g?'selected':'')+'>'+esc(g||'Not recorded')+'</option>').join('')}
function gradeControl(id){return selected(id)&&S[id].term===0?'<label class="grade-control">Completed grade <select data-id="'+esc(id)+'" aria-label="Completed grade for '+esc(id)+'" onchange="setCompletedGrade(this.dataset.id,this.value)">'+gradeOptions(id)+'</select></label>':''}
function setCompletedGrade(id,grade){if(!selected(id)||S[id].term!==0||!GRADE_OPTIONS.includes(grade))return;if(grade)S[id].grade=grade;else delete S[id].grade;render()}
function relationLabel(r,id){let other=r.a===id?r.b:r.a;if(r.type==='same')return 'Same course as '+other;if(r.type==='exclusive')return 'Credit-exclusive with '+other;return id===r.a?'Credit restricted after C or better in '+other:'C or better restricts subsequent '+other+' credit'}
function relationBadges(id){return allRelations().filter(r=>r.a===id||r.b===id).map(r=>'<span class="badge '+(r.type==='same'?'core':'alert')+'" title="'+esc(r.note)+'">'+esc(relationLabel(r,id))+'</span>').join('')}
function relationshipSection(id){let rs=allRelations().filter(r=>r.a===id||r.b===id);return '<section class="course-relationships"><h3>Course equivalencies &amp; credit restrictions</h3>'+gradeControl(id)+(rs.length?rs.map(r=>{let other=r.a===id?r.b:r.a;return '<div class="dep-rule"><b>'+esc(relationLabel(r,id))+'</b> <button data-id="'+esc(other)+'" onclick="courseInfo(this.dataset.id)">View '+esc(other)+'</button><small>'+esc(r.note||'User-entered planning rule')+' · '+(r.verified?'Official catalog':'User-entered; verify before registering')+(r.source?' · <a href="'+esc(r.source)+'" target="_blank" rel="noopener">Source ↗</a>':'')+'</small></div>'}).join(''):'<p class="muted">No recorded equivalency or credit restriction.</p>')+'</section>'}
function validateRelations(rs,ids){if(rs==null)return [];if(!Array.isArray(rs))throw Error('Course relationships must be an array.');let out=[];for(const r of rs){if(!r||!['same','exclusive','priorGrade'].includes(r.type)||r.a===r.b||!ids.has(r.a)||!ids.has(r.b)||!safeSource(r.source)||r.note!=null&&typeof r.note!=='string')throw Error('Invalid course relationship');if(r.type==='priorGrade')throw Error('Grade-dependent restrictions are built-in verified catalog rules, not arbitrary import rules.');out.push({type:r.type,a:r.a,b:r.b,note:String(r.note||'User-entered rule').slice(0,1000),verified:false,...(r.source?{source:r.source}:{})})}return normalizedRelations(out)}
function addCourseRelationship(){
 const a=$('relationA').value.trim().toUpperCase(),b=$('relationB').value.trim().toUpperCase(),type=$('relationType').value,note=$('relationNote').value.trim();
 if(!['same','exclusive'].includes(type)||a===b||!courseCode(a)||!courseCode(b)){alert('Enter two different valid course codes.');return}
 for(const id of [a,b]){if(!data.courses.some(c=>c.id===id)){let row=utkUndergradByCode.get(id)||utkGradByCode.get(id);if(!row){alert(id+' is not in the current catalog or planner. Add the course first.');return}if(!materializeCatalogCourse(row[0],true))return}}
 if(allRelations().some(r=>[r.a,r.b].includes(a)&&[r.a,r.b].includes(b))){alert('A relationship for these courses already exists.');return}
 if(type==='same'&&equivalentMembers(a).some(x=>equivalentMembers(b).some(y=>hardPair(x,y)||allRelations().some(r=>r.type==='priorGrade'&&[r.a,r.b].includes(x)&&[r.a,r.b].includes(y))))){alert('These courses already have a conflicting credit restriction. Review it before marking them equivalent.');return}
 let r={type,a,b,note:note||'User-entered planning rule',verified:false};data.relations=normalizedRelations([...(data.relations||[]),r]);render();$('relationA').value='';$('relationB').value='';$('relationNote').value=''
}
function removeCourseRelationship(i){const r=data.relations?.[i];if(!r)return;data.relations=data.relations.filter((_,j)=>j!==i);render()}
function drawRelationships(){if(!$('courseRelationships'))return;let rs=allRelations();$('courseRelationships').innerHTML=rs.map(r=>'<div class="dep-rule"><b>'+esc(r.a+' · '+relationLabel(r,r.a))+'</b><small>'+esc(r.note||'')+' · '+(r.verified?'Verified catalog rule':'User-entered')+(r.source?' · <a href="'+esc(r.source)+'" target="_blank" rel="noopener">Source ↗</a>':'')+'</small>'+(!r.verified?'<button onclick="removeCourseRelationship('+data.relations.findIndex(x=>relationKey(x)===relationKey(r))+')">Remove</button>':'')+'</div>').join('')}
function relationshipIssues(issues,review){
 let chosen=Object.keys(S).filter(selected);
 for(let i=0;i<chosen.length;i++)for(let j=i+1;j<chosen.length;j++){let a=chosen[i],b=chosen[j];if(hardPair(a,b))issues.push(a+' / '+b+': '+(equivalentKey(a)===equivalentKey(b)?'same course; duplicate credit is not counted':'credit-exclusive or pre-existing conflicting alternative; choose one'))}
 for(const r of allRelations().filter(r=>r.type==='priorGrade'&&selected(r.a)&&selected(r.b))){
  let a=S[r.a],b=S[r.b],key=r.a+' / '+r.b;
  if(a.term===0&&b.term===0){if(relationGradeStatus(r.b)!=='below')review.push([key,key+': both marked completed; verify chronological order and duplicate-credit eligibility.']);continue}
  if(b.term===0&&a.term!==0){let g=relationGradeStatus(r.b);if(g==='cplus')issues.push(key+': C or better in completed '+r.b+' prevents subsequent '+r.a+' credit.');else if(g==='unknown')review.push([key,key+': record the completed calculus grade; subsequent MATH 125 credit is not counted without eligibility confirmation.']);continue}
  if(a.term>0&&b.term>0&&b.term<a.term)issues.push(key+': '+r.a+' is scheduled after higher calculus, which would prevent credit if the grade is C or better.');
  else if(a.term!==0&&b.term!==0&&(a.term==null||b.term==null||a.term===b.term))review.push([key,key+': planned together; place Basic Calculus before the other course if both are genuinely required.']);
 }
}
// Semester controls use calendar labels so changing the starting year does not
// accidentally transfer an exclusion to an unrelated term.
function normalizedDisabledTerms(x){return Array.isArray(x)?[...new Set(x.filter(t=>typeof t==='string'&&/^(Fall|Spring|Summer) \d{4}$/.test(t)))].slice(0,150):[]}
function termEnabled(t){return t>0&&!normalizedDisabledTerms(semesterSettings.disabled).includes(semesterLabel(t))}
function scheduleHorizon(){return Math.min(24,Math.max(1,semesterSettings.count||12,...Object.keys(S).filter(selected).map(id=>S[id].term||0)))}
function setTermEnabled(t,on){if(!(t>0&&t<=24))return;let d=new Set(normalizedDisabledTerms(semesterSettings.disabled)),label=semesterLabel(t);if(on)d.delete(label);else d.add(label);semesterSettings.disabled=[...d];saveSemesterSettingsStorage();render()}
function setAllTermsEnabled(on){const d=new Set(normalizedDisabledTerms(semesterSettings.disabled));for(let t=1;t<=24;t++){let label=semesterLabel(t);if(on)d.delete(label);else d.add(label)}semesterSettings.disabled=[...d];saveSemesterSettingsStorage();render()}
function clearSemesterPlacements(t=null){let ids=Object.keys(S).filter(id=>selected(id)&&S[id].term>0&&(t===null||S[id].term===t));if(!ids.length)return;if(!confirm('Move '+ids.length+' planned course(s) '+(t===null?'from all future semesters':'from '+semesterLabel(t))+' to Unassigned? Course selections and completed courses are preserved.'))return;for(const id of ids)S[id].term=null;render()}
function semesterLaneControls(t,cs){return t>0?'<div class="lane-actions"><label><input type="checkbox" aria-label="Use '+esc(semesterLabel(t))+' in auto-arrange" '+(termEnabled(t)?'checked':'')+' onchange="setTermEnabled('+t+',this.checked)"> Auto-assign</label><button '+(!cs.length?'disabled':'')+' onclick="clearSemesterPlacements('+t+')">Clear term</button></div>':''}
function semesterPolicyIssues(issues,review){for(const id of Object.keys(S).filter(selected)){let t=S[id].term;if(t>0&&!termEnabled(t))issues.push(id+' is in '+semesterLabel(t)+', which is disabled for auto-assignment.');if(t===0&&NO_CREDIT_GRADES.has(S[id].grade))review.push([id+' grade',id+' is a recorded non-credit attempt; it is not counted as credit or a prerequisite.'])}}
function plannedTerms(){return Object.fromEntries(Object.keys(S).filter(selected).map(id=>[id,S[id].term??null]))}
function computeSemesterPlan(preserve=false){
 let original=plannedTerms(),a=Object.keys(original),future=a.filter(id=>original[id]!==0),nodes=new Set(future),links=[],warnings=[],limit=Math.max(1,Math.min(40,+$('limit').value||18)),horizon=scheduleHorizon(),allowed=Array.from({length:horizon},(_,i)=>i+1).filter(termEnabled);
 if(!allowed.length)return {terms:original,warnings:['No semester is enabled for auto-assignment. Enable at least one future term.'],moves:0,unplaced:future.filter(id=>original[id]==null).length,blocked:true};
 for(const d of data.deps.filter(d=>selected(d[0]))){
  let gs=dependencyGroups(d).filter(g=>g.every(id=>depSelected(id)&&dependencyGradeEligible(d,id))),choice=S[d[0]]?.depChoices?.[dependencyKey(d)],g=gs.find(g=>g.join(',')===choice)||gs.find(g=>valid(d,g))||gs.sort((a,b)=>b.filter(c=>original[c]===0).length-a.filter(c=>original[c]===0).length)[0];
  if(choice==='manual'&&d[3]?.manual)continue;
  if(!g){if(!d[3]?.manual)warnings.push(d[0]+' has a missing required dependency; review/add missing dependencies first.');continue}
  for(const id of g){if(d[1]==='post')links.push([d[0],id,1]);else{links.push([id,d[0],d[1]==='pre'?1:0]);if(d[1]==='co'&&d[3]?.timing==='same')links.push([d[0],id,0])}}
 }
 // A later basic calculus course is not a usable progression after a C+ grade.
 // For two planned courses, prefer basic calculus first; do not reorder completed records.
 for(const r of allRelations().filter(r=>r.type==='priorGrade'&&nodes.has(r.a)&&nodes.has(r.b)))links.push([r.a,r.b,1]);
 // End-of-program capstone: allow other courses in the same final term.
 if(nodes.has('EEB 499'))for(const id of future)if(id!=='EEB 499')links.push([id,'EEB 499',0]);
 let parent=new Map(future.map(c=>[c,c])),root=c=>{while(parent.get(c)!==c)c=parent.get(c);return c};
 let zero=new Map(future.map(c=>[c,[]]));for(const [f,t,w] of links)if(w===0&&nodes.has(f)&&nodes.has(t))zero.get(f).push(t);
 function reaches(f,t,seen=new Set()){if(f===t)return true;if(seen.has(f))return false;seen.add(f);return (zero.get(f)||[]).some(x=>reaches(x,t,seen))}
 for(const [f,t,w] of links)if(w===0&&nodes.has(f)&&nodes.has(t)&&reaches(t,f))parent.set(root(t),root(f));
 let units=new Map();for(const id of future){let u=root(id);if(!units.has(u))units.set(u,[]);units.get(u).push(id)}
 let edges=new Map([...units.keys()].map(u=>[u,[]])),impossible=new Set();
 for(const [f,t,w] of links){
  if(!nodes.has(t)){if(nodes.has(f)&&original[t]===0){warnings.push(t+' is completed but requires '+f+' in an earlier or concurrent term; cannot repair completed history.');if(w===0)impossible.add(root(f))}continue}
  let v=root(t);if(!nodes.has(f)){if(original[f]!==0){warnings.push(f+' requires placement before '+t);impossible.add(v)}continue}
  let u=root(f);if(u===v){if(w){warnings.push('Conflicting strict prerequisite cycle: '+f+' / '+t);impossible.add(v)}continue}edges.get(v).push([u,w]);
 }
 // A strict same-term co-requisite cannot be completed in a different future term.
 for(const [f,t,w] of links)if(w===0&&nodes.has(f)&&original[t]===0&&links.some(l=>l[0]===t&&l[1]===f&&l[2]===0))impossible.add(root(f));
 let terms={...original},placement=new Map(),load=new Map(),pending=new Set(units.keys());for(const id of future)terms[id]=null;
 while(pending.size){
  let ready=[...pending].filter(u=>edges.get(u).every(([v])=>placement.has(v)));if(!ready.length){warnings.push('A dependency cycle or unavailable prerequisite prevented arranging '+[...pending].flatMap(u=>units.get(u)).join(', '));break}
  ready.sort((u,v)=>{let preferred=k=>preserve?Math.min(...units.get(k).map(c=>original[c]??999)):0,need=k=>[...edges.values()].filter(es=>es.some(([p])=>p===k)).length;return preferred(u)-preferred(v)||need(v)-need(u)||u.localeCompare(v)});
  for(const u of ready){let cs=units.get(u);pending.delete(u);if(impossible.has(u)){warnings.push('Cannot place '+cs.join(', ')+' due to fixed completed history or a strict cycle.');continue}
   let earliest=Math.max(1,...edges.get(u).map(([v,w])=>placement.get(v)+w)),h=sum(cs);
   let choices=allowed.filter(t=>t>=earliest&&(load.get(t)||0)+h<=limit),old=original[cs[0]],t=preserve&&old!=null&&cs.every(c=>original[c]===old)&&choices.includes(old)?old:choices[0];
   if(t==null){warnings.push('Could not fit '+cs.join(', ')+' in enabled terms within the '+limit+' credit limit.');continue}
   for(const c of cs)terms[c]=t;placement.set(u,t);load.set(t,(load.get(t)||0)+h);
  }
 }
 let moves=future.filter(id=>terms[id]!==original[id]).length,unplaced=future.filter(id=>terms[id]==null).length;
 return {terms,warnings,moves,unplaced,blocked:false}
}
function drawScheduleReceipt(result,prefix='Scheduling review'){let box=$('issues');box.innerHTML+='<div class="semester-alert"><b>'+esc(prefix)+'</b><p>'+esc(result.blocked?'No placements changed.':result.moves+' placements changed · '+result.unplaced+' unassigned')+'</p>'+result.warnings.map(s=>'<p>'+esc(s)+'</p>').join('')+'</div>'}
function applySemesterPlan(result){if(result.blocked){drawScheduleReceipt(result);return false}for(const [id,t] of Object.entries(result.terms))if(selected(id)&&S[id].term!==0)S[id].term=t;render();drawScheduleReceipt(result);return true}
function autoSchedule(){return applySemesterPlan(computeSemesterPlan(false))}
function repairScheduleConflicts(){
 const keep=computeSemesterPlan(true),compact=computeSemesterPlan(false),best=compact.unplaced<keep.unplaced?compact:keep;
 if(best.blocked){drawScheduleReceipt(best);return false}if(!best.moves){drawScheduleReceipt({...best,warnings:best.warnings.length?best.warnings:['No course placements need repair under the recorded constraints.']},'Conflict repair');return false}
 if(!confirm('Reorganize '+best.moves+' planned course placement(s) to repair recorded timing and credit-limit conflicts? '+best.unplaced+' course(s) would remain unassigned. Completed courses and course selections will stay unchanged.'))return false;
 return applySemesterPlan(best)
}
