const STORAGE_KEY='narrative_os_v2_entries';
const THEME_KEY='narrative_os_theme';
const BUILD_ID='narrative-os-v2';
console.log('Loaded', BUILD_ID);

const domains={
 observation:{label:'Observation',question:'What happened?',icon:'◉',color:'#2563ff'},
 meaning:{label:'Meaning',question:'Why does this matter?',icon:'✦',color:'#7c3aed'},
 implication:{label:'Implication',question:'What does this suggest?',icon:'↗',color:'#f97316'},
 action:{label:'Action',question:'What happens next?',icon:'✓',color:'#12a667'}
};
const quickPrompts={
 observation:['Breakthrough','Challenge','Conversation','Decision','Deployment','Conflict','Progress'],
 meaning:['Threshold crossed','Pattern emerging','Full circle moment','Pressure revealed','Commercial signal','Personal signal'],
 implication:['Repeatable process','New direction','Risk area','Commercial pathway','Behavioral pattern','Strategic shift'],
 action:['Submit next step','Observe usage','Follow up','Document insight','Build next version','Take recovery']
};
let entries=load();

function todayKey(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function timeText(iso){return new Date(iso).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false})}
function dateText(iso){return new Date(iso).toLocaleDateString([],{month:'short',day:'numeric'})}
function esc(s=''){return String(s||'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
function uid(){return crypto&&crypto.randomUUID?crypto.randomUUID():`id-${Date.now()}-${Math.random().toString(16).slice(2)}`}
function setText(id,v){const el=document.getElementById(id);if(el)el.textContent=v}
function load(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY))||[]}catch{return[]}}
function persist(){localStorage.setItem(STORAGE_KEY,JSON.stringify(entries))}

function init(){
 const saved=localStorage.getItem(THEME_KEY);if(saved==='dark')document.documentElement.classList.add('dark');
 document.querySelectorAll('.nav-btn').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.view)));
 document.getElementById('themeBtn')?.addEventListener('click',toggleTheme);
 document.getElementById('narrativeForm')?.addEventListener('submit',handleSubmit);
 document.getElementById('exportBtn')?.addEventListener('click',exportData);
 document.getElementById('importFile')?.addEventListener('change',importData);
 document.getElementById('clearBtn')?.addEventListener('click',clearAll);
 renderChips();render();
}
function switchView(id){
 document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
 document.getElementById(id)?.classList.add('active');
 document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===id));
 window.scrollTo({top:0,behavior:'smooth'});
}
function handleSubmit(e){
 e.preventDefault();
 const f=e.currentTarget;
 const now=new Date().toISOString();
 const obj={id:uid(),observation:f.observation.value.trim(),meaning:f.meaning.value.trim(),implication:f.implication.value.trim(),action:f.action.value.trim(),theme:f.theme.value,createdAt:now,updatedAt:now};
 if(!obj.observation||!obj.meaning||!obj.implication||!obj.action)return;
 entries.unshift(obj);persist();f.reset();render();switchView('dashboard');
}
function sortedEntries(){return [...entries].sort((a,b)=>new Date(b.updatedAt||b.createdAt)-new Date(a.updatedAt||a.createdAt))}
function countFilled(domain){return entries.filter(e=>(e[domain]||'').trim()).length}
function groupThemes(){const map={};entries.forEach(e=>{const k=e.theme||'Other';map[k]=(map[k]||0)+1});return Object.entries(map).sort((a,b)=>b[1]-a[1])}
function render(){renderDashboard();renderDomains();}
function renderDashboard(){
 setText('momentumScore',Math.min(100,entries.length*20));
 const current=document.getElementById('currentNarrative');
 if(current)current.textContent=entries.length?`Current narrative: ${sortedEntries()[0].implication||sortedEntries()[0].meaning}`:'Add a narrative entry to surface the current story.';
 const wrap=document.getElementById('domainCards');
 if(wrap)wrap.innerHTML=Object.keys(domains).map(k=>{const d=domains[k], count=countFilled(k);return `<article class="summary-row" onclick="switchView('${k}')"><div class="summary-icon" style="background:${softColor(d.color)};color:${d.color}">${d.icon}</div><div><div class="summary-title">${d.label}</div><div class="summary-meta">${d.question}</div></div><div class="summary-score">${count}</div><div class="chev">›</div></article>`}).join('');
 const themes=groupThemes().slice(0,8);setText('themeLabel',themes.length?'Themes active':'Building signal');
 const themeChips=document.getElementById('themeChips');if(themeChips)themeChips.innerHTML=themes.length?themes.map(([k,v])=>`<span class="theme-pill">${esc(k)} · ${v}</span>`).join(''):'<span class="muted small">No themes yet.</span>';
 const recent=sortedEntries().slice(0,8);setText('recentCount',`${recent.length} entries`);
 const recentEl=document.getElementById('recentEntries');if(recentEl)recentEl.innerHTML=recent.length?recent.map(entryHtml).join(''):'<div class="empty-card muted">No narratives yet.</div>';
}
function renderDomains(){
 Object.keys(domains).forEach(k=>{setText(`${k}Metric`,`${countFilled(k)} entries`);setText(`${k}Score`,countFilled(k));const el=document.getElementById(`${k}List`);if(el){const items=sortedEntries().filter(e=>(e[k]||'').trim());el.innerHTML=items.length?items.map(e=>domainEntryHtml(e,k)).join(''):`<div class="empty-card muted">No ${domains[k].label.toLowerCase()} entries yet.</div>`;}});
}
function softColor(hex){return {'#2563ff':'#dbeafe','#7c3aed':'#ede9fe','#f97316':'#ffedd5','#12a667':'#dcfce7'}[hex]||'#f3f7fc'}
function entryHtml(e){return `<article class="entry"><div class="entry-top"><span>${esc(e.theme||'Narrative')}</span><span>${dateText(e.createdAt)} · ${timeText(e.createdAt)}</span></div><div class="entry-main">${esc(e.observation)}</div><div class="narrative-grid"><p><strong>Meaning:</strong> ${esc(e.meaning)}</p><p><strong>Implication:</strong> ${esc(e.implication)}</p><p><strong>Action:</strong> ${esc(e.action)}</p></div><div class="entry-actions"><button type="button" onclick="editEntry('${e.id}')">Edit</button><button class="delete" type="button" onclick="deleteEntry('${e.id}')">Delete</button></div></article>`}
function domainEntryHtml(e,k){return `<article class="entry"><div class="entry-top"><span>${esc(e.theme||'Narrative')}</span><span>${dateText(e.createdAt)}</span></div><div class="entry-main">${esc(e[k])}</div><div class="entry-actions"><button type="button" onclick="editEntry('${e.id}')">Edit</button><button class="delete" type="button" onclick="deleteEntry('${e.id}')">Delete</button></div></article>`}
function editEntry(id){const e=entries.find(x=>x.id===id);if(!e)return;switchView('capture');const f=document.getElementById('narrativeForm');f.observation.value=e.observation||'';f.meaning.value=e.meaning||'';f.implication.value=e.implication||'';f.action.value=e.action||'';f.theme.value=e.theme||'Other';entries=entries.filter(x=>x.id!==id);persist();render();}
function deleteEntry(id){if(!confirm('Delete this narrative?'))return;entries=entries.filter(e=>e.id!==id);persist();render();}
function renderChips(){document.querySelectorAll('.chips').forEach(chip=>{const domain=chip.dataset.domain;chip.innerHTML=(quickPrompts[domain]||[]).map(p=>`<button type="button">${p}</button>`).join('');chip.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{switchView('capture');const ta=document.querySelector(`[name="${domain}"]`);if(ta){ta.value=ta.value?`${ta.value}\n${b.textContent}`:b.textContent;ta.focus();}}));});}
function toggleTheme(){document.documentElement.classList.toggle('dark');localStorage.setItem(THEME_KEY,document.documentElement.classList.contains('dark')?'dark':'light')}
function exportData(){const blob=new Blob([JSON.stringify({app:'Narrative OS',version:'2.0',exportedAt:new Date().toISOString(),entries},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`narrative-os-v2-export-${todayKey()}.json`;a.click();URL.revokeObjectURL(a.href)}
function importData(ev){const f=ev.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const data=JSON.parse(r.result);if(Array.isArray(data.entries)){entries=[...data.entries,...entries];persist();render();alert('Import complete.')}else alert('Import file did not contain entries.')}catch{alert('Could not import JSON.')}};r.readAsText(f);ev.target.value=''}
function clearAll(){if(confirm('Clear all Narrative OS data on this device?')){entries=[];persist();render()}}
window.switchView=switchView;window.deleteEntry=deleteEntry;window.editEntry=editEntry;init();
