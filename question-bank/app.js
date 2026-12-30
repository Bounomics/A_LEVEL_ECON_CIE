'use strict';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const key=q=>q.session+q.variant+String(q.n).padStart(2,'0');
const session=q=>(q.session[0]==='s'?'Jun ':'Nov ')+'20'+q.session.slice(1);
const unitSort=(a,b)=>a.localeCompare(b,'en',{numeric:true});
const dateSort=(a,b)=>a.session.slice(1).localeCompare(b.session.slice(1))||a.id.localeCompare(b.id);
const units=new Map(bank.map(q=>[q.unit,q.topic]));
const size=8;
let level='All',rows=[],index=0,chosen='',revealed=false,historyData=BounomicsProgress.read('mcq');
let progressPanel={render(){}};
const status=q=>BounomicsProgress.mcqStatus(q,historyData);
function update(q,changes){
 historyData=BounomicsProgress.setMCQ(q.id,changes);
 progressPanel.render();
}
function cardProgress(q){
 const s=status(q),node=$('questionProgress');
 node.textContent=BounomicsProgress.labels[s];
 node.className='progress-status progress-'+s;
}
function topics(){
 const prior=$('topic').value;
 $('topic').replaceChildren(new Option('All topics',''));
 for(const u of [...units.keys()].sort(unitSort)){
  if(level==='All'||bank.some(q=>q.unit===u&&q.level===level))
   $('topic').add(new Option(u+' · '+units.get(u),u));
 }
 $('topic').value=prior;
 if($('topic').selectedIndex<0)$('topic').selectedIndex=0;
 for(const btn of $('levels').children){
  btn.classList.toggle('active',btn.textContent===level);
  btn.setAttribute('aria-pressed',btn.textContent===level);
 }
}
for(const btn of $('levels').children)btn.onclick=()=>{level=btn.textContent;topics();filter()};
for(const y of ['25','24','23','22','21'])$('year').add(new Option('20'+y,y));
function filter(){
 historyData=BounomicsProgress.read('mcq');
 const terms=$('query').value.toLowerCase().trim().split(/\s+/);
 const m=$('mode').value;
 rows=bank.filter(q=>{
  const record=historyData[q.id]||{};
  if((m==='archive')!==!q.answer)return false;
  if(level!=='All'&&level!==q.level)return false;
  if($('topic').value&&q.unit!==$('topic').value)return false;
  if(!$('year').value||q.session.endsWith($('year').value)){
   if(!q.session.startsWith($('session').value))return false;
  }else return false;
  if(m==='worked'&&!worked[key(q)]||m==='saved'&&!record.saved||m==='new'&&status(q)!=='not_started'||m==='missed'&&status(q)!=='wrong'||m==='correct'&&status(q)!=='correct'||m==='attempted'&&status(q)==='not_started')return false;
  const content=[q.id,q.text,q.topic,q.unit,session(q),'9708/'+q.variant].join(' ').toLowerCase();
  return terms.every(t=>content.includes(t));
 });
 const sort=$('sort').value;
 rows.sort((a,b)=>sort==='unit'?unitSort(a.unit,b.unit)||a.level.localeCompare(b.level)||a.sequence-b.sequence:sort==='number'?a.n-b.n||dateSort(a,b):sort==='latest'?-dateSort(a,b):dateSort(a,b));
 progressPanel.render();
 show(0);
}
function list(){
 $('count').textContent=rows.length.toLocaleString('en-US')+(rows.length===1?' question':' questions');
 const start=index-index%size;
 $('list').replaceChildren();
 $('page').textContent=(start/size+1)+' / '+Math.ceil(rows.length/size);
 rows.slice(start,start+size).forEach((q,i)=>{
  const b=document.createElement('button'),detail=document.createElement('small'),indicator=document.createElement('span');
  b.className=index===start+i?'active':'';
  b.textContent=session(q)+' · '+q.variant+' · Q'+q.n+(historyData[q.id]?.saved?' ★':'');
  detail.textContent=q.unit+' · '+q.topic;
  const s=status(q);indicator.className='progress-status progress-'+s;indicator.textContent=BounomicsProgress.labels[s];
  b.append(detail,indicator);b.onclick=()=>{show(start+i);$('card').scrollIntoView({block:'nearest'})};
  $('list').append(b);
 });
 $('back').disabled=start===0;$('forward').disabled=start+size>=rows.length;
}
function show(i){
 index=i;list();
 $('empty').hidden=!!rows.length;$('card').hidden=$('back').closest('aside').hidden=!rows.length;
 if(!rows.length)return;
 const q=rows[i];
 chosen='';revealed=false;
 $('tag').textContent=q.level+' '+q.unit;
 $('ref').textContent=session(q)+' · 9708/'+q.variant+' · Q'+q.n;
 $('location').textContent='MCQ '+q.unit+' · PDF page '+q.page+' · Item '+q.sequence;
 $('heading').textContent=q.topic;cardProgress(q);
 $('paper').src='images/'+q.id+'.png';$('paper').alt=q.text;
 $('prev').disabled=i===0;$('next').disabled=i===rows.length-1;
 $('position').textContent=(i+1)+' of '+rows.length;
 $('solution').hidden=true;$('result').hidden=!!q.answer;
 $('choices').hidden=$('reveal').parentElement.hidden=$('save').hidden=!q.answer;
 if(!q.answer)$('result').textContent='Cambridge '+(q.session==='s23'?'removed':'discounted')+' this question. No official answer or score.';
 $('reveal').textContent='Reveal answer';
 $('explain').textContent=worked[key(q)]?'Show explanation':'Explanation pending';
 $('explain').disabled=!worked[key(q)];
 $('save').textContent=historyData[q.id]?.saved?'★ Saved':'☆ Save';
 paint();
}
function paint(){
 const q=rows[index];
 for(const b of $('choices').children){
  const selected=b.textContent===chosen;
  b.setAttribute('aria-pressed',selected);
  b.className=revealed&&b.textContent===q.answer?'correct':selected?(revealed?'wrong':'selected'):'';
 }
}
for(const b of $('choices').children)b.onclick=()=>{
 if(revealed)return;
 chosen=b.textContent;paint();$('reveal').textContent='Check answer';
};
function reveal(){
 const q=rows[index];
 revealed=true;
 if(chosen)update(q,{pick:chosen});
 $('result').hidden=false;
 $('result').textContent=(chosen?(chosen===q.answer?'Correct. ':'You chose '+chosen+'. '):'')+'Official answer · '+q.answer;
 $('reveal').textContent='Try again';
 paint();list();cardProgress(q);
}
$('reveal').onclick=()=>revealed?show(index):reveal();
$('explain').onclick=()=>{
 const q=rows[index];
 if(!revealed)reveal();
 const open=$('solution').hidden;
 $('solution').hidden=!open;$('explain').textContent=open?'Hide explanation':'Show explanation';
 $('reason').textContent=worked[key(q)];
 diagram(key(q));
};
$('save').onclick=()=>{
 const q=rows[index],saved=!historyData[q.id]?.saved;
 update(q,{saved});$('save').textContent=saved?'★ Saved':'☆ Save';
 if($('mode').value==='saved')filter();else list();
};
$('zoom').onclick=()=>{$('large').src=$('paper').src;$('large').alt=$('paper').alt;document.querySelector('dialog').showModal()};
$('closeZoom').onclick=()=>document.querySelector('dialog').close();
$('prev').onclick=()=>show(index-1);$('next').onclick=()=>show(index+1);
$('back').onclick=()=>show(index-index%size-size);$('forward').onclick=()=>show(index-index%size+size);
$('clear').onclick=()=>{level='All';$('query').value='';for(const s of document.querySelectorAll('select'))s.selectedIndex=0;topics();filter()};
for(const s of document.querySelectorAll('select'))s.onchange=filter;
$('query').oninput=filter;
if(['AS','A2'].includes(params.get('level')))level=params.get('level');
topics();
for(const id of ['topic','mode','year','session','sort'])if([...$(id).options].some(o=>o.value===params.get(id)))$(id).value=params.get(id);
progressPanel=BounomicsProgress.mount({element:$('progressPanel'),type:'mcq',questions:bank,getLevel:()=>level,topic:q=>q.unit+' · '+q.topic,onImport:filter});
window.addEventListener('storage',e=>{if(e.key===BounomicsProgress.keys.mcq||e.key===null)filter()});
filter();
