'use strict';
// Public /exec address only. Keep Google credentials out of the repository.
const endpoint = 'https://script.google.com/macros/s/AKfycbzbW_VVYOuAoQXKbAgJtxFc-QIMm2qxdR-_SyuQuo5Gbl5kgyN_TqoHa9S1X_xa0PIM/exec';
const el=id=>document.getElementById(id);
const types={AS:['1.1 – 6.5',29],A2:['7.1 – 11.6',24],Complete:['1.1 – 11.6',53],AS_10:['1.1 – 6.5',10],A2_10:['7.1 – 11.6',10]};
const modeLabel=type=>type.endsWith('10')?type.slice(0,2)+' quick':type;
const eligible=bank.filter(q=>q.answer && /^\d+\.\d+$/.test(q.unit));
const byId=new Map(eligible.map(q=>[q.id,q]));
const pools=new Map();
for(const q of eligible){
 if(!pools.has(q.unit))pools.set(q.unit,[]);
 pools.get(q.unit).push(q);
}
const memory={};
let mode='AS',test=[],picks=[],pos=0,finished=false,token='',nickname='',pending=false,request=0;
let startTime,interval;
function formatTime(seconds){
 return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function elapsed(){return Math.floor((Date.now()-startTime)/1000)}
function tick(){el('timer').textContent=formatTime(elapsed())}
function runClock(){
 clearInterval(interval);
 tick();
 interval=setInterval(tick,250);
}
function compare(a,b){return b.score-a.score||a.seconds-b.seconds}
function note(message=''){el('notice').textContent=message}
function localScores(){
 try{return JSON.parse(localStorage.getItem('9708-timed-'+mode))||memory[mode]||[]}
 catch{return memory[mode]||[]}
}
function saveLocal(score,seconds){
 const board=localScores();
 const previous=board.find(s=>s.name.toLowerCase()===nickname.toLowerCase());
 if(previous){if(compare({score,seconds},previous)<0)Object.assign(previous,{score,seconds})}
 else board.push({name:nickname,score,seconds});
 board.sort((a,b)=>compare(a,b)||a.name.localeCompare(b.name));
 memory[mode]=board;
 try{localStorage.setItem('9708-timed-'+mode,JSON.stringify(board))}
 catch{note('Storage blocked. Rankings last only until this page closes.')}
}
// A normal form submission can receive a framed Apps Script response when
// the browser cannot read Google's cross-origin fetch redirect.
let preferForm=false;
function formRequest(payload){
 return new Promise((resolve,reject)=>{
  const key=crypto.randomUUID();
  const frame=document.createElement('iframe');
  frame.hidden=true;
  frame.name='reply-'+key;
  const form=document.createElement('form');
  form.hidden=true;
  form.method='POST';
  form.action=endpoint;
  form.target=frame.name;
  for(const [name,value] of Object.entries({bridge:key,payload:JSON.stringify(payload)})){
   const input=document.createElement('input');
   input.type='hidden';input.name=name;input.value=value;
   form.append(input);
  }
  function cleanup(){
   clearTimeout(timer);
   window.removeEventListener('message',receive);
   frame.remove();form.remove();
  }
  function receive(event){
   if(event.data?.bridge!==key||!/^https:\/\/(script\.google\.com|[a-z0-9-]+\.googleusercontent\.com)$/.test(event.origin))return;
   cleanup();
   preferForm=true;
   resolve(event.data.value);
  }
  const timer=setTimeout(()=>{
   cleanup();
   reject(Error('Google did not respond. Check that the latest Code.gs is deployed with access set to Anyone, then try in a new tab.'));
  },25000);
  window.addEventListener('message',receive);
  document.body.append(frame,form);
  form.submit();
 });
}
async function api(action,fields={}){
 const payload={action,mode,...fields};
 const value=preferForm?await formRequest(payload):await directRequest(payload);
 if(value.error==='Invalid test.')throw Error('The deployed Google script does not recognise '+payload.mode+'. Update the existing deployment to the latest Code.gs.');
 if(value.error)throw Error(value.error);
 return value;
}
async function directRequest(payload){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),30000);
 let value;
 try{
  const res=await fetch(endpoint,{method:'POST',body:JSON.stringify(payload),
   credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
  if(!res.ok)throw Error('Google returned HTTP '+res.status+'. Check the web app access settings.');
  try{value=await res.json()}
  catch{throw Error('Google returned an unexpected page. Check that web app access is set to Anyone.')}
 }catch(err){
  if(err instanceof TypeError||controller.signal.aborted)return formRequest(payload);
  throw err;
 }finally{clearTimeout(timeout)}
 return value;
}
async function refresh(){
 const id=++request;
 el('leaders').replaceChildren();
 el('scope').textContent=modeLabel(mode)+' · '+(endpoint?'Class':'This browser only')+' · Best score per nickname';
 el('boardState').textContent='Loading…';
 try{
  const leaders=endpoint?(await api('board')).leaders:localScores();
  if(id!==request)return;
  let rank=1;
  leaders.sort(compare).slice(0,20).forEach(({name,score,seconds},i)=>{
   if(i && compare(leaders[i-1],leaders[i]))rank=i+1;
   const row=el('leaders').insertRow();
   for(const value of [rank,name,score+' / '+types[mode][1],formatTime(seconds)])row.insertCell().textContent=value;
  });
  el('boardState').textContent=leaders.length?'Top 20 · Time in minutes and seconds.':'No scores yet. Be the first to finish.';
 }catch{if(id===request)el('boardState').textContent='Unable to load the class leaderboard. Try Refresh.'}
}
function select(type){
 mode=type;
 el('recovery').hidden=true;
 for(const b of el('modes').children)b.setAttribute('aria-pressed',b.dataset.type===mode);
 el('startTitle').textContent=modeLabel(mode)+' · '+types[mode][1]+' questions';
 el('privacy').textContent=endpoint?'Choose a unique alias. Your nickname and best score and time will be visible to other players. Avoid real names.':'Scores stay in this browser. Use a different nickname for each player.';
 refresh();
}
for(const [type,[range,count]] of Object.entries(types)){
 const b=document.createElement('button');b.dataset.type=type;
 b.innerHTML=modeLabel(type)+'<b>'+count+'</b><small>Units '+range+'</small>';
 b.onclick=()=>select(type);
 el('modes').append(b);
}
el('refresh').onclick=refresh;
function busy(value){
 pending=value;
 for(const b of document.querySelectorAll('#modes button,#start,#alias,#round button'))b.disabled=value;
}
function scrollTopOfTest(){el('round').scrollIntoView({block:'start'})}
let unranked=false;
el('practiceTest').onclick=()=>startTest(true);
el('startForm').onsubmit=e=>{
 e.preventDefault();
 nickname=el('alias').value.trim();
 if(!/^[A-Za-z][A-Za-z0-9_-]{1,19}$/.test(nickname)){
  note('Use 2–20 characters starting with a letter. Letters, digits, _ and - are allowed.');return;
 }
 startTest(false);
};
async function startTest(practice){
 if(pending)return;
 unranked=practice;
 el('recovery').hidden=true;
 const groups=[...pools.values()].filter(g=>mode==='Complete'||g[0].level===mode.slice(0,2));
 busy(true);note();el('start').textContent='Preparing…';
 try{
  if(endpoint&&!unranked){
   const attempt=await api('start',{name:nickname});
   if(!attempt.token||!Array.isArray(attempt.ids))throw Error('The class script did not return a test. Check the deployed Code.gs version.');
   token=attempt.token;test=attempt.ids.map(id=>byId.get(id));
  }else{
   while(groups.length>types[mode][1])groups.splice(Math.floor(Math.random()*groups.length),1);
   test=groups.map(group=>group[Math.floor(Math.random()*group.length)]);
  }
  if(test.length!==types[mode][1]||test.some(q=>!q||!groups.includes(pools.get(q.unit)))||new Set(test.map(q=>q.unit)).size!==test.length)throw Error('The class questions do not match this bank. Reload the page and check the deployed Code.gs version.');
  picks=Array(test.length).fill('');finished=false;
  el('lobby').hidden=true;el('round').hidden=false;el('summary').hidden=true;
  el('leave').textContent='Exit test';el('testTitle').textContent=modeLabel(mode)+(unranked?' · Unranked':' challenge');
  el('missed').hidden=true;el('missed').replaceChildren();el('breakdown').replaceChildren();
  busy(false);show(0);scrollTopOfTest();
  startTime=Date.now();runClock();
 }catch(err){
  busy(false);
  el('startError').textContent=err.message;
  const url=new URL(location.href);
  url.searchParams.set('test',mode);
  el('direct').href=url.href;
  el('recovery').hidden=false;
 }
 finally{el('start').textContent='Start test →'}
};
function paint(){
 const count=picks.filter(Boolean).length;
 el('progress').textContent='Question '+(pos+1)+' of '+test.length;
 el('answered').textContent=finished?'Review':count+' answered';
 el('bar').max=test.length;el('bar').value=count;
 for(const b of el('choices').children){
  const active=b.textContent===picks[pos];
  b.className=finished && b.textContent===test[pos].answer?'correct':active?(finished?'wrong':'selected'):'';
  b.disabled=finished;b.setAttribute('aria-pressed',active);
 }
 el('submit').hidden=finished;
 el('submit').disabled=count!==test.length;
 el('prev').disabled=!pos;el('next').disabled=pos===test.length-1;
 el('jump').replaceChildren();
 test.forEach((q,i)=>{
  const b=document.createElement('button');b.textContent=i+1;
  b.className=finished&&picks[i]!==q.answer?'miss':picks[i]?'filled':'';
  b.setAttribute('aria-current',pos===i);
  b.setAttribute('aria-label','Question '+(i+1)+(finished?(q.answer===picks[i]?' correct':' incorrect'):picks[i]?' answered':' unanswered'));
  b.onclick=()=>{show(i);scrollTopOfTest()};el('jump').append(b);
 });
}
function reviewMistakes(){
 const nav=el('missed');
 nav.replaceChildren();
 const missed=test.map((q,i)=>q.answer===picks[i]?-1:i).filter(i=>i>=0);
 nav.hidden=!missed.length;
 if(!missed.length)return 0;
 nav.append('Review mistakes ('+missed.length+') ');
 for(const i of missed){
  const button=document.createElement('button');
  button.textContent='Q'+(i+1);
  button.dataset.index=i;
  button.onclick=()=>{show(i);scrollTopOfTest()};
  nav.append(button);
 }
 return missed[0];
}
function explainOptions(key,answer,chosen){
 const box=el('breakdown');
 box.replaceChildren();
 if(answer===chosen)return;
 const notes=optionNotes[key];
 if(!notes){
  box.textContent='Individual option explanations are not available yet.';
  return;
 }
 for(const letter of [answer,chosen,...[...'ABCD'].filter(x=>x!==answer&&x!==chosen)]){
  const row=document.createElement('p'),title=document.createElement('strong');
  row.className=letter===answer?'rightOption':letter===chosen?'yourOption':'';
  title.textContent=letter+' · '+(letter===answer?'Correct':letter===chosen?'Your answer · Incorrect':'Incorrect');
  row.append(title,notes['ABCD'.indexOf(letter)]);
  box.append(row);
 }
}
function show(i){
 pos=i;const q=test[i];
 el('tag').textContent=q.level+' '+q.unit;
 el('heading').textContent=q.topic;el('ref').textContent=q.id;
 el('paper').alt=q.text;el('paper').src='images/'+q.id+'.png';
 el('feedback').hidden=!finished;
 if(finished){
  el('result').textContent=(picks[i]===q.answer?'Correct':'You chose '+picks[i])+' · Answer '+q.answer;
  const k=q.session+q.variant+String(q.n).padStart(2,'0');
  for(const b of el('missed').children)b.setAttribute('aria-current',Number(b.dataset.index)===i);
  explainOptions(k,q.answer,picks[i]);
  el('details').open=picks[i]!==q.answer&&!!worked[k];el('details').hidden=!worked[k];
  el('reason').textContent=worked[k]||'';diagram(k);
 }
 paint();
}
for(const b of el('choices').children)b.onclick=()=>{
 if(!finished&&!pending){picks[pos]=b.textContent;paint()}
};
el('prev').onclick=()=>show(pos-1);
el('next').onclick=()=>show(pos+1);
el('zoom').onclick=()=>{el('large').src=el('paper').src;el('large').alt=el('paper').alt;document.querySelector('dialog').showModal()};
el('closeZoom').onclick=()=>document.querySelector('dialog').close();
el('submit').onclick=async()=>{
 if(pending||finished||picks.includes(''))return;
 clearInterval(interval);tick();
 busy(true);note();el('submit').textContent='Marking…';
 try{
  const {score,seconds}=endpoint&&!unranked?await api('finish',{token,answers:picks.join('')}):
   {score:test.filter((q,i)=>q.answer===picks[i]).length,seconds:elapsed()};
  if(!Number.isInteger(seconds)||seconds<0)throw Error();
  el('timer').textContent=formatTime(seconds);
  if(!Number.isInteger(score)||score<0||score>test.length)throw Error();
  if(!endpoint&&!unranked)saveLocal(score,seconds);
  finished=true;
  el('summary').textContent=(unranked?'Unranked':nickname)+' · '+score+' / '+test.length+' correct · '+Math.round(100*score/test.length)+'% · '+formatTime(seconds);
  el('summary').hidden=false;el('leave').textContent='View leaderboard';
  busy(false);show(reviewMistakes());scrollTopOfTest();
 }catch(err){
  runClock();busy(false);paint();note(err.message.includes('expired')?err.message:'Score not confirmed. Retry submission when connected.');
 }finally{el('submit').textContent='Submit test'}
};
el('leave').onclick=()=>{
 if(!finished&&!confirm('Exit without submitting? Your answers will be lost.'))return;
 clearInterval(interval);
 el('round').hidden=true;el('lobby').hidden=false;note();select(mode);el('lobby').scrollIntoView();
};
const initial=new URLSearchParams(location.search).get('test');
select(Object.keys(types).includes(initial)?initial:'AS');
