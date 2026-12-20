// Run with node leaderboard/test.cjs from question-bank. No Google credentials required.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const cache=new Map(), rows=[['Date','Mode','Nickname','Score','Total','Attempt']];
const tab={
  getDataRange:()=>({getValues:()=>rows}),getLastRow:()=>rows.length,
  appendRow:r=>rows.push(r),
  getRange:(r,c)=>({
    getValue:()=>rows[r-1][c-1],
    createTextFinder:t=>({matchEntireCell:()=>({findNext(){
      const idx=rows.findIndex(row=>row[5]===t);
      return idx<0?null:{getRow:()=>idx+1};
    }})})
  })
};
let now=100000;
const {handle,doPost}=vm.runInNewContext(fs.readFileSync(__dirname+'/Code.gs','utf8')+'\n({handle,doPost})',{
 Date:class extends Date {static now(){return now}},
 HtmlService:{createHtmlOutput:html=>({setXFrameOptionsMode:()=>html}),XFrameOptionsMode:{}},
 Utilities:{getUuid:require('node:crypto').randomUUID},
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},
 PropertiesService:{getScriptProperties:()=>({getProperty:()=>''})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 SpreadsheetApp:{openById:()=>({getSheetByName:()=>tab}),flush(){}}
});
const bank=JSON.parse(fs.readFileSync(__dirname+'/../data.js','utf8').slice(11).trim().slice(0,-1));
const index=new Map(bank.map(q=>[q.id,q]));
for(const [mode,n] of Object.entries({AS:29,A2:24,Complete:53,AS_10:10,A2_10:10})){
 const send=(action,args={})=>handle({action,mode,...args});
 assert.equal(send('board').leaders.length,0);
 assert(send('start',{name:'=formula'}).error);
 for(const name of ['Fox','Blue','Fox']){
  const {ids,token}=send('start',{name});
  const qs=ids.map(id=>index.get(id));
  assert.equal(new Set(qs.map(q=>q.unit)).size,n);
  assert(qs.every(q=>q.answer && /^\d+\.\d+$/.test(q.unit) && (mode==='Complete'||q.level===mode.slice(0,2))));
  assert(send('finish',{token,answers:'A'}).error);
  const answers=qs.map(q=>q.answer).join('');
  now+=60500;
  const result=send('finish',{token,answers,score:0});
  assert.equal(result.score,n);assert.equal(result.seconds,60);now+=5000;
  assert.equal(send("finish",{token,answers}).seconds,60);
  assert.equal(send('finish',{token,answers}).score,n);
 }
 const board=send('board').leaders;
 assert.equal(board.length,2);assert(board.every(s=>s.score===n));
}
assert.equal(rows.length,16);
console.log('Five modes, scoring, validation, ties, repeat aliases and duplicate submission checks passed.');

const fast=handle({action:'start',mode:'AS',name:'Quick'});
now+=29000;
const wrong=fast.ids.map(id=>index.get(id).answer==='A'?'B':'A').join('');
handle({action:'finish',mode:'AS',token:fast.token,answers:wrong,seconds:1});
const leaders=handle({action:'board',mode:'AS'}).leaders;
assert.equal(leaders.at(-1).name,'Quick');
assert.equal(leaders.at(-1).seconds,29);
assert.equal(leaders.at(-1).score,0);
console.log('Verified server timing, duplicate timing and score-first rankings.');
const tie=handle({action:'start',mode:'AS',name:'Zed'});
now+=29000;
handle({action:'finish',mode:'AS',token:tie.token,answers:tie.ids.map(id=>index.get(id).answer).join('')});
assert.equal(handle({action:'board',mode:'AS'}).leaders[0].name,'Zed');

const bridge=require('node:crypto').randomUUID();
const html=doPost({parameter:{bridge,payload:JSON.stringify({action:'board',mode:'AS'})}});
let reply;
const parent={postMessage:(data,origin)=>{reply={data,origin}}};
parent.parent=parent;
vm.runInNewContext(html.slice(8,-9),{window:{parent}});
assert.equal(reply.origin,'https://bounomics.github.io');
assert.equal(reply.data.bridge,bridge);
assert.equal(reply.data.value.leaders[0].name,'Zed');

for(const mode of ['AS_10','A2_10']){
 for(const [name,score,seconds] of [['Ace',10,180],['Rapid',9,30],['Ace',9,15],['Star',10,120]]){
  rows.push([new Date(),mode,name,score,10,'attempt',seconds]);
 }
 const results=handle({action:'board',mode}).leaders;
 assert(results.findIndex(r=>r.name==='Star')<results.findIndex(r=>r.name==='Ace'));
 assert.equal(results.find(r=>r.name==='Ace').seconds,180);
 assert.equal(results.at(-1).name,'Rapid');
}
