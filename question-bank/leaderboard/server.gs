// Paste the complete generated Code.gs into a spreadsheet-bound Apps Script project.
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book) throw Error('Open Apps Script from the target spreadsheet.');
  const tab = book.getSheetByName('MCQ Scores') || book.insertSheet('MCQ Scores');
  if (!tab.getLastRow()) tab.appendRow(['Date','Mode','Nickname','Score','Total','Attempt']);
  if (tab.getRange(1,1,1,6).getValues()[0].join() !== 'Date,Mode,Nickname,Score,Total,Attempt')
    throw Error('Choose a spreadsheet without a conflicting MCQ Scores tab.');
  const column=tab.getRange(1,7);
  if(column.isBlank())column.setValue('Seconds');
  if(column.getValue()!=='Seconds')throw Error('Column G is already in use.');
  PropertiesService.getScriptProperties().setProperty('book',book.getId());
}
function sheet() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('book')).getSheetByName('MCQ Scores');
}
function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
function ranking(mode,tab) {
  const best = new Map();
  for (const [,test,name,score,total,,seconds] of tab.getDataRange().getValues().slice(1)) {
    if (!Number.isInteger(seconds) || seconds<0 || test !== mode || total !== lengths[mode] || !Number.isInteger(score)) continue;
    const id = String(name).toLowerCase();
    const prev=best.get(id);
    if (!prev || seconds<prev.seconds || (seconds===prev.seconds && score>prev.score))
      best.set(id,{name:String(name),score,seconds});
  }
  return Array.from(best.values()).sort((a,b)=>a.seconds-b.seconds || b.score-a.score || a.name.localeCompare(b.name)).slice(0,20);
}
const lengths = {AS:29,A2:24,Complete:53,AS_10:10,A2_10:10};
function handle(p) {
  const mode=p.mode;
  if (!Object.keys(lengths).includes(mode)) return {error:'Invalid test.'};
  if (p.action==='board') return {leaders:ranking(mode,sheet())};
  if (p.action==='start') {
    if (typeof p.name!=='string'|| !/^[A-Za-z][A-Za-z0-9_-]{1,19}$/.test(p.name)) return {error:'Choose a nickname starting with a letter.'};
    const units=Object.keys(pools).filter(u=>mode==='Complete'||(Number(u)<7?'AS':'A2')===mode.slice(0,2));
    while (units.length>lengths[mode]) units.splice(Math.floor(Math.random()*units.length),1);
    const ids=units.sort((a,b)=>Number(a)-Number(b)).map(u=>{
        const pool=pools[u];
        return pool[Math.floor(Math.random()*pool.length)];
      });
    if (ids.length!==lengths[mode]) throw Error('Bad pool');
    const token=Utilities.getUuid();
    CacheService.getScriptCache().put(token,JSON.stringify({mode,name:p.name,ids,started:Date.now()}),21600);
    return {token,ids:ids.map(x=>x.slice(0,-1))};
  }
  if (p.action!=='finish'||typeof p.token!=='string'||!/^[0-9a-f-]{36}$/i.test(p.token)||
      typeof p.answers!=='string'||p.answers.length!==lengths[mode]||/[^ABCD]/.test(p.answers))
    return {error:'Answer every question before submitting.'};
  const received=Date.now();
  const lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const tab=sheet();
    const prior=tab.getLastRow()>1 && tab.getRange(2,6,tab.getLastRow()-1,1).createTextFinder(p.token).matchEntireCell(true).findNext();
    if (prior) return {score:tab.getRange(prior.getRow(),4).getValue(),seconds:tab.getRange(prior.getRow(),7).getValue()};
    const cache=CacheService.getScriptCache();
    const test=JSON.parse(cache.get(p.token)||'null');
    if (!test||test.mode!==mode) return {error:'This attempt has expired. Start a fresh test.'};
    if (!Number.isFinite(test.started)) return {error:'This attempt has expired. Start a fresh test.'};
    const seconds=Math.max(0,Math.floor((received-test.started)/1000));
    const score=test.ids.filter((id,i)=>id.endsWith(p.answers[i])).length;
    tab.appendRow([new Date(),mode,test.name,score,lengths[mode],p.token,seconds]);
    SpreadsheetApp.flush();
    cache.remove(p.token);
    return {score,seconds};
  } finally {lock.releaseLock()}
}
function doPost(e) {
  const bridge=e.parameter && e.parameter.bridge;
  if (typeof bridge==='string' && /^[a-f0-9-]{36}$/.test(bridge)) {
    let value;
    try {value=handle(JSON.parse(e.parameter.payload))}
    catch(err){value={error:'Leaderboard unavailable. Check deployment or retry.'}}
    // Apps Script wraps HTML in a sandbox. Only the competition origin can receive the reply.
    const data=JSON.stringify({bridge,value}).replace(/</g,'\\u003c');
    const html='<script>let w=window;while(w!==w.parent){w=w.parent;w.postMessage('+data+',"https://bounomics.github.io");}</script>';
    return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  try {return reply(handle(JSON.parse(e.postData.contents)))}
  catch(err){return reply({error:'Leaderboard unavailable. Check deployment or retry.'})}
}
function doGet(e) {
  try {return reply(handle({action:'board',mode:e.parameter.mode}))}
  catch(err){return reply({error:'Run setup in your Google Sheet.'})}
}
