/* Private, browser-only revision records. Retains the original MCQ storage key. */
const BounomicsProgress=(()=>{
 'use strict';
 const keys={mcq:'bounomics-v1',written:'bounomics-written-progress-v1'};
 const data={mcq:{},written:{}},dirty={mcq:false,written:false};
 let accessible=true;
 const isObject=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const validId=(type,id)=>type==='mcq'?/^9708_[sw]\d{2}_qp_(?:1|3)\d_Q\d{2}$/.test(id):/^written-[sw]\d{2}-(?:2|4)\d-\d+(?:\([a-z]+\))*$/.test(id);
 const validPick=x=>['A','B','C','D'].includes(x);
 const validStatus=x=>['not_started','attempted','marked'].includes(x);
 const stamp=x=>Number.isFinite(x)&&x>=0&&x<=8640000000000000?x:0;
 function clean(type,records){
  const result={};
  if(!isObject(records))return result;
  for(const [id,r] of Object.entries(records).slice(0,10000)){
   if(!validId(type,id)||!isObject(r))continue;
   if(type==='mcq'){
    const item={};
    if(validPick(r.pick)){item.pick=r.pick;if(stamp(r.attemptedAt))item.attemptedAt=stamp(r.attemptedAt)}
    if(typeof r.saved==='boolean'){item.saved=r.saved;if(stamp(r.savedAt))item.savedAt=stamp(r.savedAt)}
    if(Object.keys(item).length)result[id]=item;
   }else if(validStatus(r.status)){result[id]={status:r.status,updatedAt:stamp(r.updatedAt)}}
  }
  return result;
 }
 function read(type){
  if(dirty[type])return data[type];
  try{const raw=localStorage.getItem(keys[type]);data[type]=clean(type,raw?JSON.parse(raw):{});}
  catch{accessible=false}
  return data[type];
 }
 function write(type,records){
  data[type]=records;
  try{localStorage.setItem(keys[type],JSON.stringify(records));dirty[type]=false}
  catch{accessible=false;dirty[type]=true}
  return records;
 }
 function setMCQ(id,changes){
  const records=read('mcq');
  if(!validId('mcq',id))return records;
  const next={...records[id]};
  if(validPick(changes.pick)){next.pick=changes.pick;next.attemptedAt=Date.now()}
  if(typeof changes.saved==='boolean'){next.saved=changes.saved;next.savedAt=Date.now()}
  return write('mcq',{...records,[id]:next});
 }
 function setMCQBatch(entries){
  const records={...read('mcq')},now=Date.now();
  for(const [id,pick] of entries)if(validId('mcq',id)&&validPick(pick))records[id]={...records[id],pick,attemptedAt:now};
  return write('mcq',records);
 }
 function setWritten(id,status){
  const records=read('written');
  if(!validId('written',id)||!validStatus(status))return records;
  return write('written',{...records,[id]:{status,updatedAt:Date.now()}});
 }
 function mcqStatus(q,records){
  if(!q.answer)return 'unscored';
  const pick=records[q.id]?.pick;
  return validPick(pick)?(pick===q.answer?'correct':'wrong'):'not_started';
 }
 function writtenStatus(q,records){return records[q.id]?.status||'not_started'}
 const labels={not_started:'Not attempted',wrong:'Incorrect',correct:'Correct',unscored:'Unscored',attempted:'Attempted',marked:'Self-marked'};
 function backup(){return {format:'bounomics-revision-progress',version:1,createdAt:new Date().toISOString(),mcq:read('mcq'),written:read('written')}}
 function restore(payload){
  if(!isObject(payload)||payload.format!=='bounomics-revision-progress'||payload.version!==1||!isObject(payload.mcq)||!isObject(payload.written))throw Error('This is not a Bounomics progress backup.');
  const incomingMCQ=clean('mcq',payload.mcq),incomingWritten=clean('written',payload.written);
  const mcq={...read('mcq')},written={...read('written')};
  for(const [id,r] of Object.entries(incomingMCQ)){
   const current={...mcq[id]};
   if(r.pick&&(!current.pick||stamp(r.attemptedAt)>stamp(current.attemptedAt))){current.pick=r.pick;if(r.attemptedAt)current.attemptedAt=r.attemptedAt;}
   if(typeof r.saved==='boolean'&&(typeof current.saved!=='boolean'||stamp(r.savedAt)>stamp(current.savedAt))){current.saved=r.saved;if(r.savedAt)current.savedAt=r.savedAt;}
   mcq[id]=current;
  }
  for(const [id,r] of Object.entries(incomingWritten))if(!written[id]||stamp(r.updatedAt)>stamp(written[id].updatedAt))written[id]=r;
  write('mcq',mcq);write('written',written);
  return {mcq:Object.keys(incomingMCQ).length,written:Object.keys(incomingWritten).length};
 }
 const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
 const fmt=n=>n.toLocaleString('en-GB');
 function summary(questions,type,records){
  const get=type==='mcq'?mcqStatus:writtenStatus;
  const count={total:0,done:0,correct:0,wrong:0,marked:0,attempted:0,new:0};
  for(const q of questions){
   const s=get(q,records);if(s==='unscored')continue;
   count.total++;if(s==='not_started'){count.new++;continue}
   count.done++;if(s==='correct')count.correct++;if(s==='wrong')count.wrong++;
   if(s==='marked')count.marked++;if(s==='attempted')count.attempted++;
  }
  return count;
 }
 // A compact, expandable dashboard, shared by both question groups.
 function mount({element,type,questions,getLevel=()=>'',topic,onImport=()=>{}}){
  if(!element)return {render(){}};
  element.innerHTML='<summary class="progress-summary"><span class="progress-summary-name">My progress</span><span class="progress-summary-number"></span><span class="progress-summary-track" aria-hidden="true"><span></span></span></summary><div class="progress-body"><div class="progress-overview"></div><div class="progress-scope"></div><div class="progress-table-wrap"></div><div class="progress-backup"><p class="progress-storage-note"></p><div class="progress-backup-actions"><button type="button" data-progress-export>Export progress backup</button><button type="button" data-progress-import>Import progress backup</button><input type="file" accept=".json,application/json" data-progress-file hidden></div><p class="progress-feedback" role="status" aria-live="polite"></p></div></div>';
  const find=selector=>element.querySelector(selector);
  const file=find('[data-progress-file]'),feedback=find('.progress-feedback');
  const update=()=>{
   const records=read(type),level=getLevel(),scoped=questions.filter(q=>!level||level==='All'||q.level===level);
   const s=summary(scoped,type,records),pct=s.total?Math.round(s.done/s.total*1000)/10:0;
   find('.progress-summary-number').textContent=fmt(s.done)+' / '+fmt(s.total)+' attempted · '+pct+'%';
   find('.progress-summary-track span').style.width=pct+'%';
   const values=type==='mcq'?[['Attempted',s.done,'neutral'],['Correct',s.correct,'correct'],['Incorrect',s.wrong,'wrong'],['Not attempted',s.new,'not_started']]:[['Attempted',s.done,'neutral'],['Self-marked',s.marked,'marked'],['Awaiting self-marking',s.attempted,'attempted'],['Not attempted',s.new,'not_started']];
   find('.progress-overview').innerHTML=values.map(([label,value,status])=>'<div class="progress-metric progress-'+status+'"><strong>'+fmt(value)+'</strong><span>'+esc(label)+'</span></div>').join('');
   find('.progress-scope').textContent=(level&&level!=='All'?level:'AS & A2')+' · Progress by syllabus topic';
   const groups=new Map();
   for(const q of scoped){if(type==='mcq'&&!q.answer)continue;const name=topic(q)||'Other';if(!groups.has(name))groups.set(name,[]);groups.get(name).push(q)}
   const th=type==='mcq'?'<th>Correct</th><th>Incorrect</th>':'<th>Self-marked</th><th>To mark</th>';
   find('.progress-table-wrap').innerHTML='<table class="progress-table"><thead><tr><th>Topic</th><th>Attempted</th>'+th+'</tr></thead><tbody>'+[...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0],'en',{numeric:true})).map(([name,qs])=>{const v=summary(qs,type,records),percent=v.total?v.done/v.total*100:0;return '<tr><td>'+esc(name)+'</td><td><span class="progress-tally">'+fmt(v.done)+' / '+fmt(v.total)+'</span><span class="progress-topic-bar"><span style="width:'+percent+'%"></span></span></td>'+(type==='mcq'?'<td>'+fmt(v.correct)+'</td><td>'+fmt(v.wrong)+'</td>':'<td>'+fmt(v.marked)+'</td><td>'+fmt(v.attempted)+'</td>')+'</tr>'}).join('')+'</tbody></table>';
   find('.progress-storage-note').textContent=(accessible?'Saved on this browser only.':'Browser storage is blocked or unavailable. Export a backup before leaving.')+' Backups include both paper groups; no login or teacher tracking.';
  };
  find('[data-progress-export]').onclick=()=>{
   try{const b=new Blob([JSON.stringify(backup(),null,2)],{type:'application/json'}),url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download='Bounomics-progress-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);feedback.textContent='Progress backup downloaded.'}
   catch{feedback.textContent='Unable to download a backup in this browser. Try opening the site in a separate tab.'}
  };
  find('[data-progress-import]').onclick=()=>file.click();
  file.onchange=async()=>{
   const f=file.files[0];if(!f)return;
   try{if(f.size>3000000)throw Error('This backup file is too large.');const imported=restore(JSON.parse(await f.text()));feedback.textContent='Progress merged: '+fmt(imported.mcq)+' MCQ records and '+fmt(imported.written)+' written records.';onImport();update()}
   catch(e){feedback.textContent='Unable to import: '+(e.message||'invalid backup file.')}
   finally{file.value=''}
  };
  update();return {render:update};
 }
 return {keys,read,setMCQ,setMCQBatch,setWritten,mcqStatus,writtenStatus,labels,backup,restore,summary,mount};
})();
