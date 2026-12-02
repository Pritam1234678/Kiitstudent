const input=document.getElementById('searchInput'),results=document.getElementById('results'),resultCount=document.getElementById('resultCount'),resultsTitle=document.getElementById('resultsTitle'),recordCount=document.getElementById('recordCount'),clearButton=document.getElementById('clearButton'),loadError=document.getElementById('loadError');
const sectionSelect=document.getElementById('sectionSelect'),rosterBody=document.getElementById('rosterBody'),rosterSearch=document.getElementById('rosterSearch'),distributionChart=document.getElementById('distributionChart'),timetableGrid=document.getElementById('timetableGrid');
let students=[],allocations=[],timetable={sections:{},days:[]},sectionStudents=[];
const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').trim().replace(/\s+/g,'').toUpperCase();
function render(query=''){const term=query.trim().toLocaleLowerCase();clearButton.hidden=!term;if(!term){resultCount.textContent='NO SEARCH YET';resultsTitle.innerHTML='Ready when you are<span>.</span>';results.innerHTML='<div class="empty-state"><div class="empty-icon">⌕</div><strong>Your search starts here</strong><span>Type a name or roll number above to find a match.</span></div>';return;}const matches=students.filter(s=>s.name.toLocaleLowerCase().includes(term)||s.rollNumber.toLocaleLowerCase().includes(term)).slice(0,100);resultCount.textContent=`${matches.length}${matches.length===100?'+':''} MATCH${matches.length===1?'':'ES'}`;resultsTitle.innerHTML=matches.length?'Search results<span>.</span>':'No matches<span>.</span>';results.innerHTML=matches.length?matches.map((s,i)=>`<article class="result-card" style="animation-delay:${Math.min(i*18,180)}ms"><div class="person-name">${escapeHTML(s.name)}</div><div class="roll-number">${escapeHTML(s.rollNumber)}</div></article>`).join(''):'<div class="empty-state"><div class="empty-icon">⌕</div><strong>No student found</strong><span>Try another spelling or check the roll number.</span></div>';}
function renderDistribution(){const counts={};allocations.forEach(a=>counts[a.section]=(counts[a.section]||0)+1);const max=Math.max(...Object.values(counts));distributionChart.innerHTML=Object.entries(counts).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true})).map(([section,count])=>`<div class="bar-row"><span>${escapeHTML(section)}</span><div class="bar-track"><div class="bar-fill" style="width:${count/max*100}%"></div></div><span class="bar-count">${count}</span></div>`).join('');}
function renderRoster(){const q=rosterSearch.value.trim().toLowerCase();const list=sectionStudents.filter(s=>s.name.toLowerCase().includes(q)||s.rollNumber.toLowerCase().includes(q));rosterBody.innerHTML=list.length?list.map(s=>`<tr><td>${escapeHTML(s.name)}</td><td>${escapeHTML(s.rollNumber)}</td></tr>`).join(''):'<tr><td colspan="2" class="roster-empty">No students match this filter.</td></tr>';}
function renderTimetable(section){
  const data=timetable.sections[section]||{};
  const scheduledDays=timetable.days.map(day=>({day,classes:data[day]||[]})).filter(x=>x.classes.length);
  if(!scheduledDays.length){
    timetableGrid.innerHTML='<div class="empty-state"><strong>No scheduled classes found</strong><span>There are no timetable entries for this section.</span></div>';
    return;
  }
  timetableGrid.innerHTML=scheduledDays.map(({day,classes})=>`
    <div class="day-column">
      <div class="day-title">${escapeHTML(day.toUpperCase())}</div>
      ${classes.slice().sort((a,b)=>String(a.time||'').localeCompare(String(b.time||''))).map(item=>{
        const period=String(item.period||'').match(/^P\\d+/)?.[0]||item.period||'CLASS';
        return `<div class="period">
          <div class="period-time">${escapeHTML(item.time||'Time not listed')}</div>
          <div class="period-detail">${escapeHTML(item.detail||'Class')}</div>
          <div class="period-label">${escapeHTML(period)}</div>
        </div>`;
      }).join('')}
    </div>`).join('');
}
function selectSection(section){const map=new Map(students.map(s=>[norm(s.rollNumber),s]));sectionStudents=allocations.filter(a=>a.section===section).map(a=>({rollNumber:a.rollNumber,name:map.get(norm(a.rollNumber))?.name||'Name unavailable'})).sort((a,b)=>a.rollNumber.localeCompare(b.rollNumber,undefined,{numeric:true}));document.getElementById('sectionStudentCount').textContent=sectionStudents.length.toLocaleString('en-IN');document.getElementById('sectionMatchedCount').textContent=sectionStudents.filter(s=>s.name!=='Name unavailable').length.toLocaleString('en-IN');document.getElementById('rosterTitle').textContent=`${section} · ${sectionStudents.length} students`;document.getElementById('timetableTitle').textContent=`${section} timetable`;rosterSearch.value='';renderRoster();renderTimetable(section);}
Promise.all([fetch('./data/students.json').then(r=>{if(!r.ok)throw Error();return r.json()}),fetch('./data/elective-sections.json').then(r=>{if(!r.ok)throw Error();return r.json()}),fetch('./data/timetable.json').then(r=>{if(!r.ok)throw Error();return r.json()})]).then(([s,a,t])=>{students=s;allocations=a;timetable=t;recordCount.textContent=students.length.toLocaleString('en-IN');const sections=[...new Set(allocations.map(x=>x.section))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));sectionSelect.innerHTML=sections.map(x=>`<option value="${escapeHTML(x)}">${escapeHTML(x)}</option>`).join('');document.getElementById('sectionTotalCount').textContent=sections.length;renderDistribution();selectSection(sections[0]);render(input.value);}).catch(()=>{loadError.hidden=false;recordCount.textContent='—';sectionSelect.innerHTML='<option>Could not load sections</option>';});
input.addEventListener('input',()=>render(input.value));clearButton.addEventListener('click',()=>{input.value='';render('');input.focus()});document.addEventListener('keydown',e=>{if(e.key==='Escape'){input.value='';render('');input.focus()}});sectionSelect.addEventListener('change',()=>selectSection(sectionSelect.value));rosterSearch.addEventListener('input',renderRoster);
