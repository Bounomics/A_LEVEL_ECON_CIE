'use strict';
const $=id=>document.getElementById(id);
const val=id=>$(id)?.value||'';
const mcqMeta=typeof importedMCQ==='undefined'?{}:importedMCQ;
const writtenImport=typeof importedWritten==='undefined'?[]:importedWritten;
const mcqBank=typeof bank==='undefined'?[]:bank;
const builderMode=mcqBank.length?'mcq':'written';
let progressRecords=BounomicsProgress.read(builderMode),progressPanel={render(){}};
const questionStatus=q=>builderMode==='mcq'?BounomicsProgress.mcqStatus(q,progressRecords):BounomicsProgress.writtenStatus(q,progressRecords);
const root='https://bounomics.github.io/A_LEVEL_ECON_CIE/';
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const sortNat=(a,b)=>String(a).localeCompare(String(b),'en',{numeric:true});
const sourceURL=(s,v,kind,page)=>root+kind.toUpperCase()+'/'+s.toUpperCase()+'/9708_'+s+'_'+kind+'_'+v+'.pdf'+(page?'#page='+page:'');
const sessionName=s=>(s[0]==='s'?'May / June ':'Oct / Nov ')+'20'+s.slice(1);
const sectionCode=t=>String(t).match(/^\d+/)?.[0]||'Other';
const sections=new Map();
for(const m of Object.values(mcqMeta))if(m[1])sections.set(sectionCode(m[1]),m[1]);
for(const m of writtenImport)if(m[7])sections.set(sectionCode(m[7]),m[7]);
const reviewRows=mcqBank.filter(q=>q.answer).map(q=>{
 const m=mcqMeta[q.id]||[];
 return {id:q.id,kind:'mcq',session:q.session,variant:q.variant,level:q.level,q:String(q.n),marks:1,prompt:q.text,answer:q.answer,image:'images/'+q.id+'.png',reviewTopic:q.unit+' '+q.topic,reviewMain:sections.get(sectionCode(q.unit))||'Other revision',importTopic:m[2]||'',importMain:m[1]||'',point:m[3]||'',concept:m[0]||'',qp:sourceURL(q.session,q.variant,'qp',m[4]),ms:sourceURL(q.session,q.variant,'ms')};
});
const writtenRows=writtenImport.map(([s,v,level,q,marks,prompt,concept,main,topic,point,msPage])=>({
 id:'written-'+s+'-'+v+'-'+q,kind:/^1(?:\(|$)/.test(q)?'data':'essay',session:s,variant:v,level,q,marks,prompt,concept,reviewTopic:topic,reviewMain:main,importTopic:topic,importMain:main,point,qp:sourceURL(s,v,'qp'),ms:sourceURL(s,v,'ms',msPage)
}));
const all=[...reviewRows,...writtenRows],byId=new Map(all.map(q=>[q.id,q]));
const basketKey="bounomics-builder-"+builderMode+"-v1";
const chosen=new Set();
try{const ids=JSON.parse(sessionStorage.getItem(basketKey)||"[]");if(Array.isArray(ids))ids.filter(id=>byId.has(id)).forEach(id=>chosen.add(id))}catch{}
let page=1,rows=[];
const limit=12;
const fields=['level','type','paper','session','marks','main','topic','progressFilter'].filter(id=>$(id));
const getTopic=q=>val('classification')==='import'?(q.importTopic||q.reviewTopic):q.reviewTopic;
const getMain=q=>val('classification')==='import'?(q.importMain||q.reviewMain):q.reviewMain;
const options=(id,values,defaultText)=>{const prior=$(id).value;$(id).replaceChildren(new Option(defaultText,''));for(const v of values)$(id).add(new Option(v,v));if([...$(id).options].some(o=>o.value===prior))$(id).value=prior;};
const unique=arr=>[...new Set(arr.filter(Boolean))].sort(sortNat);
for(const s of unique(all.map(q=>q.session)).sort((a,b)=>b.slice(1).localeCompare(a.slice(1))||b[0].localeCompare(a[0])))$('session').add(new Option(sessionName(s),s));
if($('marks'))for(const m of unique(all.map(q=>String(q.marks))))$('marks').add(new Option(m,m));
function basic(q){
 return (!$('level').value||q.level===$('level').value)&&(!val('type')||q.kind===val('type'))&&(!$('paper').value||q.variant[0]===$('paper').value)&&(!$('session').value||q.session===$('session').value)&&(!val('marks')||String(q.marks)===val('marks'));
}
function refillTopics(){
 const base=all.filter(basic);
 options('main',unique(base.map(getMain)),'All main sections');
 options('topic',unique(base.filter(q=>!$('main').value||getMain(q)===$('main').value).map(getTopic)),'All sub-sections');
}
function refresh(resetPage=true){
 progressRecords=BounomicsProgress.read(builderMode);
 const terms=$('search').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const progressFilter=val('progressFilter');
 rows=all.filter(q=>basic(q)&&(!progressFilter||(progressFilter==='any_attempted'?questionStatus(q)!=='not_started':questionStatus(q)===progressFilter))&&(!$('main').value||getMain(q)===$('main').value)&&(!$('topic').value||getTopic(q)===$('topic').value)&&terms.every(t=>[q.prompt,q.concept,q.point,q.reviewTopic,q.importTopic,q.session,sessionName(q.session),q.variant,'9708/'+q.variant,'Q'+q.q,q.q,q.id].join(' ').toLowerCase().includes(t)));
 rows.sort((a,b)=>sortNat(getTopic(a),getTopic(b))||b.session.slice(1).localeCompare(a.session.slice(1))||b.session[0].localeCompare(a.session[0])||sortNat(a.variant,b.variant)||sortNat(a.q,b.q));
 if(resetPage!==false)page=1;render();
}
const kindName=q=>q.kind==='mcq'?'MCQ':q.kind==='data'?'Data response':'Essay';
function statusHTML(q){
 const status=questionStatus(q),badge='<span class="progress-status progress-'+status+'">'+esc(BounomicsProgress.labels[status])+'</span>';
 if(q.kind==='mcq')return badge;
 const opts=[['not_started','Not attempted'],['attempted','Attempted'],['marked','Self-marked']];
 return '<div class="written-progress-control"><label>My progress <select data-written-status="'+esc(q.id)+'" aria-label="My progress for '+esc(sessionName(q.session)+' Paper '+q.variant+' question '+q.q)+'">'+opts.map(([value,label])=>'<option value="'+value+'"'+(value===status?' selected':'')+'>'+label+'</option>').join('')+'</select></label>'+badge+'</div>';
}

function render(){
 const max=Math.max(1,Math.ceil(rows.length/limit));
 page=Math.min(max,Math.max(1,page));
 const shown=rows.slice((page-1)*limit,page*limit);
 $('count').textContent=rows.length.toLocaleString('en-GB')+' questions found';
 $('pagination').textContent=page+' of '+max;
 $('prevPage').disabled=page===1;$('nextPage').disabled=page===max;$('addPage').disabled=!shown.length;
 $('results').innerHTML=shown.length?shown.map(q=>{
  const selected=chosen.has(q.id), topic=getTopic(q), different=q.kind==='mcq'&&q.importTopic&&q.importTopic!==q.reviewTopic;
  const prompt=q.kind==='mcq'&&q.prompt.length>340?q.prompt.slice(0,340)+'…':q.prompt;
  const promptHTML=q.kind==='mcq'?esc(prompt):'<a class="ms-question-link" href="'+esc(q.ms)+'" target="_blank" rel="noopener" title="Open the mark scheme PDF at page '+esc(q.ms.split('#page=')[1]||'')+' (new tab)">'+esc(prompt)+'</a>';
  return '<article class="qcard'+(selected?' selected-card':'')+'"><div class="qtop"><span class="qkind">'+kindName(q)+'</span><span class="qref">'+esc(sessionName(q.session)+' · 9708/'+q.variant+' · Q'+q.q+' · '+q.level)+'</span><span class="qmarks">'+q.marks+' mark'+(q.marks===1?'':'s')+'</span></div><h3 class="qtopic">'+esc(topic||'Unclassified')+'</h3><p class="qprompt">'+promptHTML+'</p>'+
  (q.kind==='mcq'?statusHTML(q):'')+
  (q.image?'<details><summary>View original question image</summary><img class="qimage" loading="lazy" src="'+esc(q.image)+'" alt="'+esc('Original question '+q.q)+'"></details>':'<div class="qmeta">Imported written prompt · verify in the original paper'+(q.kind==='data'?' and use the related source material.':'.')+'</div>')+
  (q.point?'<div class="qmeta">Syllabus point: '+esc(q.point)+'</div>':'')+
  (different?'<div class="qmeta">Other classification: '+esc(val('classification')==='import'?q.reviewTopic:q.importTopic)+'</div>':'')+
  (q.kind!=='mcq'?statusHTML(q):'')+
  '<div class="qactions"><a target="_blank" rel="noopener" href="'+esc(q.qp)+'">Question paper</a><button type="button" data-add="'+esc(q.id)+'" aria-pressed="'+selected+'">'+(selected?'✓ Added':'＋ Add to test')+'</button></div></article>';
 }).join(''):'<div class="none">No matching questions. Try another search or reset the filters.</div>';
 renderBasket();progressPanel.render();
}
function renderBasket(){
 const selected=[...chosen].map(id=>byId.get(id)).filter(Boolean);
 const marks=selected.reduce((sum,q)=>sum+q.marks,0);
 $('totals').textContent=selected.length+' question'+(selected.length===1?'':'s')+' · '+marks+' mark'+(marks===1?'':'s');
 $('selection').innerHTML=selected.map((q,i)=>'<li><div class="sel-title">'+esc(sessionName(q.session)+' · '+q.variant+' · Q'+q.q+' · '+q.marks+'m')+'</div><div>'+esc(getTopic(q))+'</div><div class="sel-buttons"><button type="button" data-move="'+i+':-1" '+(i===0?'disabled':'')+' aria-label="Move question '+(i+1)+' up">↑</button><button type="button" data-move="'+i+':1" '+(i===selected.length-1?'disabled':'')+' aria-label="Move question '+(i+1)+' down">↓</button><button type="button" data-remove="'+esc(q.id)+'">Remove</button></div></li>').join('');
 if($('sourceWarn'))$('sourceWarn').hidden=!selected.some(q=>q.kind!=='mcq');
 try{sessionStorage.setItem(basketKey,JSON.stringify([...chosen]))}catch{}
 for(const id of ['studentPrint','teacherPrint','clearAll'])$(id).disabled=!selected.length;
}
$('results').addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(!b)return;const id=b.dataset.add;if(chosen.has(id))chosen.delete(id);else chosen.add(id);render()});
$('results').addEventListener('change',e=>{
 const select=e.target.closest('[data-written-status]');if(!select)return;
 const q=byId.get(select.dataset.writtenStatus);if(!q||q.kind==='mcq')return;
 progressRecords=BounomicsProgress.setWritten(q.id,select.value);refresh(false);
});
$('selection').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.remove){chosen.delete(b.dataset.remove)}else if(b.dataset.move){const [i,d]=b.dataset.move.split(':').map(Number),arr=[...chosen],j=i+d;if(j>=0&&j<arr.length){[arr[i],arr[j]]=[arr[j],arr[i]];chosen.clear();arr.forEach(x=>chosen.add(x))}}render()});
$('addPage').onclick=()=>{rows.slice((page-1)*limit,page*limit).forEach(q=>chosen.add(q.id));render()};
$('clearAll').onclick=()=>{chosen.clear();render()};
$('prevPage').onclick=()=>{page--;render();$('results').scrollIntoView({block:'nearest'})};
$('nextPage').onclick=()=>{page++;render();$('results').scrollIntoView({block:'nearest'})};
$('search').oninput=refresh;
for(const id of [...fields,'classification'].filter(id=>$(id)))$(id).onchange=()=>{if(id==='classification'){$('main').value='';$('topic').value=''}if(id!=='topic')refillTopics();refresh()};
$('reset').onclick=()=>{for(const id of fields)$(id).value='';$('search').value='';if($('classification'))$('classification').value='review';refillTopics();refresh()};
function printHTML(teacher){
 const selected=[...chosen].map(id=>byId.get(id)).filter(Boolean);
 const title=$('title').value.trim()||'Economics Test',klass=$('class').value.trim(),time=$('time').value.trim(),inst=$('instructions').value.trim();
 const showMarks=teacher||$('showMarks').checked,showSource=teacher||$('sourceOnStudent').checked;
 const total=selected.reduce((n,q)=>n+q.marks,0);
 const written=selected.some(q=>q.kind!=='mcq');
 const body=selected.map((q,i)=>{
  const ref=esc(sessionName(q.session)+' · 9708/'+q.variant+' · Q'+q.q);
  const image=q.image?new URL(q.image,location.href).href:'';
  return '<section class="question"><div class="qhead"><b>'+ (i+1)+'.</b>'+ (showMarks?'<b>['+q.marks+']</b>':'')+'</div>'+
  (image?'<img class="question-image" src="'+esc(image)+'" alt="Question image unavailable — use original paper: '+ref+'"><div class="image-fallback" hidden>Image unavailable. <a href="'+esc(q.qp)+'">Open the original question paper</a> ('+ref+').</div>':'<p class="prompt">'+(teacher?'<a href="'+esc(q.ms)+'" target="_blank" rel="noopener">'+esc(q.prompt)+'</a>':esc(q.prompt))+'</p>')+
  (q.kind==='data'?'<p class="extract">Use the relevant source material from '+ref+'.</p>':'')+
  (showSource?'<p class="source">'+ref+' · <a href="'+esc(q.qp)+'">Question paper</a></p>':'')+
  (teacher?'<div class="teacher"><b>'+ (q.answer?'Official MCQ answer: '+esc(q.answer):'Written question: use official mark scheme')+'</b><br>'+esc(getTopic(q))+(q.point?' · '+esc(q.point):'')+'<br><a href="'+esc(q.ms)+'">Open mark scheme</a></div>':'')+
  '</section>';
 }).join('');
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>'+esc(title)+(teacher?' · Teacher copy':'')+'</title><style>@page{size:A4;margin:15mm}*{box-sizing:border-box}body{font:12pt/1.45 Arial,sans-serif;color:#111;max-width:180mm;margin:20px auto;padding:0 8px}h1{text-align:center;font-size:20pt;margin:0}.sub{text-align:center;margin:5px 0 18px}.student{display:flex;gap:30px;margin:22px 0}.student span{flex:1;border-bottom:1px solid #222}.instructions{border:1px solid #999;padding:10px;margin:14px 0}.summary{display:flex;justify-content:space-between;font-weight:bold}.question{break-inside:avoid;page-break-inside:avoid;border-top:1px solid #aaa;margin:16px 0;padding-top:12px}.qhead{display:flex;justify-content:space-between}.question-image{display:block;max-width:100%;max-height:190mm;object-fit:contain;object-position:left; margin:7px 0}.prompt{white-space:pre-wrap;overflow-wrap:anywhere}.extract,.source,.teacher{font-size:10pt}.source{color:#555}.teacher{background:#f4f4f4;border:1px solid #aaa;padding:8px}.printbar{display:flex;gap:10px;align-items:center;background:#edf3ff;padding:12px;margin-bottom:22px}.printbar button{padding:8px 12px;font-weight:bold}.notice,.image-fallback{border:1px solid #a86a08;background:#fff4df;padding:8px;font-size:10pt;color:#744b09}a{color:inherit}[hidden]{display:none!important} @media print{body{max-width:none;margin:0;padding:0}.printbar{display:none}.question-image{max-height:180mm}}</style></head><body><div class="printbar"><button id="print" disabled>Print / save PDF</button><span id="status">Loading question images…</span></div><h1>'+esc(title)+'</h1><div class="sub">'+esc([klass,time?'Time allowed: '+time:'',teacher?'Teacher copy':''].filter(Boolean).join(' · '))+'</div>'+
 (teacher?'':'<div class="student">Name: <span></span> Date: <span></span></div>')+
 (inst?'<div class="instructions"><b>Instructions:</b> '+esc(inst)+'</div>':'')+
 '<div class="summary"><span>'+selected.length+' questions</span><span>Total: '+total+' marks</span></div>'+
 (teacher&&written?'<p class="notice">Check imported written prompts against the source papers and include any required extract, graph or table before giving this to students.</p>':'')+body+
 '<script>const imgs=[...document.querySelectorAll(".question-image")];const print=document.getElementById("print"),status=document.getElementById("status");let failures=0;Promise.all(imgs.map(img=>new Promise(resolve=>{function done(){if(!img.naturalWidth){failures++;img.hidden=true;img.nextElementSibling.hidden=false}resolve()}if(img.complete)done();else{img.onload=done;img.onerror=done}}))).then(()=>{print.disabled=false;status.textContent=failures?failures+" question image(s) unavailable. Use source links before printing.":"Ready to print or save as PDF."});print.onclick=()=>window.print();<\/script></body></html>';
}
function openPrint(teacher){
 if(!chosen.size)return;
 const win=window.open('','_blank');
 if(!win){alert('Allow pop-ups to open the printable paper.');return}
 win.document.open();win.document.write(printHTML(teacher));win.document.close();
}
$('studentPrint').onclick=()=>openPrint(false);
$('teacherPrint').onclick=()=>openPrint(true);
progressPanel=BounomicsProgress.mount({element:$('progressPanel'),type:builderMode,questions:all,getLevel:()=>val('level'),topic:q=>getTopic(q),onImport:()=>refresh(false)});
window.addEventListener('storage',e=>{if(e.key===BounomicsProgress.keys[builderMode]||e.key===null)refresh(false)});
refillTopics();refresh();
