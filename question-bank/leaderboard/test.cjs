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
const handle=vm.runInNewContext(fs.readFileSync(__dirname+'/Code.gs','utf8')+'\nhandle',{
 Utilities:{getUuid:require('node:crypto').randomUUID},
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},
 PropertiesService:{getScriptProperties:()=>({getProperty:()=>''})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 SpreadsheetApp:{openById:()=>({getSheetByName:()=>tab}),flush(){}}
});
const bank=JSON.parse(fs.readFileSync(__dirname+'/../data.js','utf8').slice(11).trim().slice(0,-1));
const index=new Map(bank.map(q=>[q.id,q]));
for(const [mode,n] of Object.entries({AS:29,A2:24,Complete:53})){
 const send=(action,args={})=>handle({action,mode,...args});
 assert(send('start',{name:'=formula'}).error);
 for(const name of ['Fox','Blue','Fox']){
  const {ids,token}=send('start',{name});
  const qs=ids.map(id=>index.get(id));
  assert.equal(new Set(qs.map(q=>q.unit)).size,n);
  assert(qs.every(q=>q.answer && /^\d+\.\d+$/.test(q.unit) && (mode==='Complete'||q.level===mode)));
  assert(send('finish',{token,answers:'A'}).error);
  const answers=qs.map(q=>q.answer).join('');
  const result=send('finish',{token,answers,score:0});
  assert.equal(result.score,n);
  assert.equal(send('finish',{token,answers}).score,n);
 }
 const board=send('board').leaders;
 assert.equal(board.length,2);assert(board.every(s=>s.score===n));
}
assert.equal(rows.length,10);
console.log('Three pools, scoring, validation, ties, repeat aliases and duplicate submission checks passed.');
