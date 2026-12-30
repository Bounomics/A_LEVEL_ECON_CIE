const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=__dirname+'/';
const local=new Map(),session=new Map();
const localStorage={getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},sessionStorage={getItem:k=>session.get(k)||null,setItem:(k,v)=>session.set(k,v)};
const records=JSON.parse(fs.readFileSync(dir+'data.js','utf8').replace(/^const bank=/,'').replace(/;\s*$/,''));
const first=records.find(q=>q.answer),second=records.find(q=>q.answer&&q.id!==first.id);
local.set('bounomics-v1',JSON.stringify({[first.id]:{pick:first.answer,saved:true}}));
class El {
 constructor(id){this.id=id;this.value='';this.options=[];this.children=[];this.innerHTML='';this.textContent='';this.hidden=false;this.disabled=false;this.checked=false;this.style={};this.events={};this.parts=new Map();this.parentElement={};this.classList={toggle(){}};}
 replaceChildren(...opts){this.options=opts;this.children=opts;this.value=opts[0]?.value||''}
 add(o){this.options.push(o)}
 addEventListener(name,handler){this.events[name]=handler}
 append(...els){this.children.push(...els)}
 scrollIntoView(){}
 closest(){return this.parentElement}
 setAttribute(name,val){this[name]=val}
 querySelector(sel){if(!this.parts.has(sel))this.parts.set(sel,new El(sel));return this.parts.get(sel)}
 get selectedIndex(){return this.options.findIndex(x=>x.value===this.value)}
 set selectedIndex(i){this.value=this.options[i]?.value||''}
}
function page(file,storage=localStorage){
 const html=fs.readFileSync(dir+file,'utf8'),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]),els=new Map(ids.map(id=>[id,new El(id)]));
 const el=id=>els.get(id)||null;
 const selectIds=[];
 for(const m of html.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
  const n=el(m[1]);selectIds.push(m[1]);
  for(const opt of m[2].matchAll(/<option(?: value="([^"]*)")?>([^<]*)<\/option>/g)){n.add({value:opt[1]??opt[2],textContent:opt[2]})}
  n.value=n.options[0]?.value||'';
 }
 if(el('title')){el('title').value='Economics Test';el('showMarks').checked=true}
 if(el('levels')){el('levels').children=['All','AS','A2'].map(s=>Object.assign(new El(s),{textContent:s}));el('choices').children=['A','B','C','D'].map(s=>Object.assign(new El(s),{textContent:s}))}
 const document={getElementById:el,createElement:id=>new El(id),querySelectorAll:s=>s==='select'?selectIds.map(el):[],querySelector:()=>new El('dialog')};
 let ctx=vm.createContext({document,localStorage:storage,sessionStorage,Option:class{constructor(text,value){this.textContent=text;this.value=value}},URL,URLSearchParams,location:{href:'https://bounomics.github.io/A_LEVEL_ECON_CIE/question-bank/'+file,search:''},window:{addEventListener(){}},alert(){},console,Date});
 for(const f of [...html.matchAll(/<script src="([^"?]+)(?:\?[^"]+)?"/g)].map(m=>m[1])){
   if(f==='explanations.js')vm.runInContext('const worked={};',ctx);
   else if(f==='diagrams.js')vm.runInContext('function diagram(){}',ctx);
   else vm.runInContext(fs.readFileSync(dir+f,'utf8'),ctx,{filename:f});
 }
 return {html,el,run:s=>vm.runInContext(s,ctx)};
}
const review=page('practice.html');
assert.equal(review.run('BounomicsProgress.summary(bank,"mcq",historyData).total'),1884);
assert.equal(review.run('BounomicsProgress.summary(bank,"mcq",historyData).done'),1);
assert.equal(review.run('historyData[bank[0].id].saved'),true);
assert.equal(review.el('progressPanel').querySelector('.progress-summary-number').textContent,'1 / 1,884 attempted · 0.1%');
review.run('show(rows.findIndex(q=>q.id==='+JSON.stringify(second.id)+'))');
assert.equal(review.el('questionProgress').textContent,'Not attempted');
review.run('reveal()');assert.equal(review.run('BounomicsProgress.summary(bank,"mcq",historyData).done'),1);
review.run('show(index);chosen=rows[index].answer==="A"?"B":"A";reveal()');
assert.equal(review.el('questionProgress').textContent,'Incorrect');
assert.equal(review.run('BounomicsProgress.summary(bank,"mcq",historyData).wrong'),1);
review.el('mode').value='missed';review.run('filter()');assert.equal(review.run('rows.length'),1);
review.run('chosen=rows[index].answer;reveal()');assert.equal(review.el('questionProgress').textContent,'Correct');
review.el('mode').value='correct';review.run('filter()');assert.equal(review.run('rows.length'),2);
assert.equal(page('practice.html').run('BounomicsProgress.summary(bank,"mcq",historyData).done'),2);
const mcq=page('mcq-builder.html');assert.equal(mcq.run('all.length'),1884);
mcq.el('progressFilter').value='correct';mcq.run('refresh()');assert.equal(mcq.run('rows.length'),2);
assert(mcq.el('results').innerHTML.includes('progress-correct'));
const written=page('test-builder.html');
assert.equal(written.run('all.length'),688);assert.equal(written.run('typeof bank'),'undefined');
assert.equal(written.el('progressPanel').querySelector('.progress-summary-number').textContent,'0 / 688 attempted · 0%');
const wid=written.run('rows[0].id'),wms=written.run('rows[0].ms');
assert(written.el('results').innerHTML.includes('data-written-status="'+wid+'"'));
assert(written.el('results').innerHTML.includes('class="ms-question-link" href="'+wms+'"'));
written.el('results').events.change({target:{closest:()=>({dataset:{writtenStatus:wid},value:'attempted'})}});
assert.equal(written.run('BounomicsProgress.summary(all,"written",progressRecords).attempted'),1);
written.el('progressFilter').value='attempted';written.run('refresh()');assert.equal(written.run('rows.length'),1);
written.el('results').events.change({target:{closest:()=>({dataset:{writtenStatus:wid},value:'marked'})}});
assert.equal(written.run('rows.length'),0);
written.el('progressFilter').value='marked';written.run('refresh()');assert.equal(written.run('rows.length'),1);
assert.equal(page('test-builder.html').run('BounomicsProgress.read("written")['+JSON.stringify(wid)+'].status'),'marked');
assert.ok(written.run('BounomicsProgress.backup().mcq['+JSON.stringify(first.id)+'].saved'));
const backup=JSON.parse(written.run('JSON.stringify(BounomicsProgress.backup())'));
assert.equal(backup.written[wid].status,'marked');
assert.strictEqual(Object.keys(backup.mcq).length,2);
const third=records.find(q=>q.answer&&q.id!==first.id&&q.id!==second.id);
review.run('BounomicsProgress.setMCQBatch([['+JSON.stringify(third.id)+','+JSON.stringify(third.answer)+']])');
assert.equal(page('practice.html').run('BounomicsProgress.summary(bank,"mcq",historyData).correct'),3);
const cleanLocal=new Map(),independent={getItem:k=>cleanLocal.get(k)||null,setItem:(k,v)=>cleanLocal.set(k,v)};
let restored=page('test-builder.html',independent);
restored.run('BounomicsProgress.restore('+JSON.stringify(backup)+')');
assert.equal(restored.run('BounomicsProgress.read("written")['+JSON.stringify(wid)+'].status'),'marked');
assert.equal(restored.run('Object.keys(BounomicsProgress.read("mcq")).length'),2);
restored.run('BounomicsProgress.setWritten('+JSON.stringify(wid)+',"not_started")');
restored.run('BounomicsProgress.restore('+JSON.stringify(backup)+')');
assert.equal(restored.run('BounomicsProgress.read("written")['+JSON.stringify(wid)+'].status'),'not_started');
assert.throws(()=>restored.run('BounomicsProgress.restore({invalid:true})'));
const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
const noStorage=page('test-builder.html',blocked);
noStorage.run('BounomicsProgress.setWritten('+JSON.stringify(wid)+',"attempted");refresh()');
assert.equal(noStorage.run('BounomicsProgress.read("written")['+JSON.stringify(wid)+'].status'),'attempted');
assert(noStorage.el('progressPanel').querySelector('.progress-storage-note').textContent.includes('blocked or unavailable'));
console.log('PASS: existing MCQ attempts and saves retained; reveal-only excluded; wrong-to-correct update; filters; manual written checklist; reload persistence; independent paper groups; backup merge; competition batch; blocked storage warning.');
