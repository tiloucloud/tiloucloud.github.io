// Offline regression tests for the client read contract.
// This is a small model of inherited read permissions, not a Firebase emulator.
// Only synthetic identifiers, mock responses and code from the repository are used.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const src=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const db='https://example.invalid', code='TESTFAMILY01';
function mock(data={}) {
  const requests=[];
  async function fetch(url,options={}) {
    const u=new URL(url);
    assert.equal(u.origin,db);
    assert.equal(options.method||'GET','GET');
    const key=u.pathname.replace(/[.]json$/,'');
    const [,root,id]=key.split('/');
    const ok=(root==='k' && id?.length>=12) ||
      (['c','sch'].includes(root) && id?.length===6);
    requests.push({key,ok});
    return {ok,status:ok?200:403,json:async()=>data[key]??null};
  }
  return {fetch,requests};
}
test('two classes resolve the right school, then unlink without stale notices',async()=>{
  const school=src('haqibati-src/app.js');
  const io=mock({
    '/c/CLASSA/meta':{sc:'SCHOAA'},'/c/CLASSB/meta':{sc:'SCHOBB'},
    '/sch/SCHOAA/ann':{n:{c:1,t:'A'}},'/sch/SCHOBB/ann':{n:{c:2,t:'B'}},
    '/sch/SCHOAA/meta/sn':'Alpha','/sch/SCHOBB/meta/sn':'Beta'
  });
  const env={DB:db,fetch:io.fetch,H:{cls:{CLASSA:{kid:'one'},CLASSB:{kid:'two'}}}};
  vm.runInNewContext(school.slice(school.indexOf('var CKN='),school.indexOf('function markSeen(')),env);
  const refresh=()=>env.pullCls().then(env.pullAnn);
  await refresh();
  assert.equal(env.ANN.SCHOAAn.sn,'Alpha');
  assert.equal(env.ANN.SCHOBBn.sn,'Beta');
  assert.equal(io.requests.length,10);
  assert.ok(io.requests.every(x=>x.ok));
  delete env.H.cls.CLASSA;
  await refresh();
  assert.deepEqual(Object.keys(env.ANN),['SCHOBBn']);
  env.H.cls={};await refresh();
  assert.deepEqual(Object.keys(env.ANN),[]);
});
test('all Khatma read paths complete a cold sync without writes',async()=>{
  const html=src('khatma/index.html'), prefix='/k/'+code;
  const io=mock({[prefix+'/khatma']:{start:'2026-12-20'},[prefix+'/members']:{m:{name:'Test',p:17}}});
  const noop=()=>{};
  const env={CFG:{db},code,fetch:io.fetch,prev:null,syncing:false,edits:0,online:false,
    S:{members:[]},me:null,LAST:604,pendAdd:null,reading:false,sheet:false,
    flushPend:noop,prMerge:noop,histMerge:noop,fsMerge:noop,rqMerge:noop,extMerge:noop,render:noop};
  vm.runInNewContext(html.slice(html.indexOf('function url(){'),html.indexOf('function save(){',html.indexOf('function sync(){'))),env);
  env.sync();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(env.online,true);
  assert.equal(env.S.members[0].p,17);
  // ten fields, plus one re-read of the khatma because it differs from the (empty) local copy
  assert.equal(io.requests.length,11);
  assert.ok(io.requests.every(x=>x.ok&&x.key.startsWith(prefix+'/')));
});
for(const role of ['school','teacher']){
  test(role+' hidden refresh pauses and resumes, keeping outbox active',()=>{
    const lines=src('haqibati-src/'+role+'.js').split('\n');
    const pos=lines.findIndex(s=>s.startsWith('setInterval(')&&s.includes('60000'));
    assert.ok(pos>=0);
    let tick,resume,loads=0,sends=0;
    const document={hidden:true,addEventListener:(k,f)=>{if(k==='visibilitychange')resume=f}};
    vm.runInNewContext(lines.slice(pos,pos+2).join('\n'),{
      T:{},S:{},busy:false,document,setInterval:f=>tick=f,load:()=>loads++,flushOut:()=>sends++
    });
    tick();assert.equal(loads,0);assert.equal(sends,role==='teacher'?1:0);
    document.hidden=false;resume();assert.equal(loads,1);
  });
}
for(const subscribed of [false,true]){
  test('Adhkar linked member query with subscription = '+subscribed,async()=>{
    const calls=[];
    const env={DB:db,DB_SECRET:'mock',DRY_RUN:'1',FORCE:'1',SLOT:'am'};
    const ctx={module:{exports:{}},require:()=>({}),process:{env},console:{log(){}},
      fetch:async url=>{
        const key=new URL(url).pathname;
        calls.push(key);
        return {ok:true,json:async()=>key==='/pidx.json'?{[code]:true}:
          key.endsWith('/ad.json')?{subs:subscribed?{s:{m:'m'}}:{}}:{m:{name:'Test'}}};
      }};
    vm.runInNewContext(src('adhkar-push/send.js'),ctx);
    await ctx.main();
    assert.equal(calls.length,subscribed?3:2);
    assert.equal(calls.includes('/k/'+code+'/members.json'),subscribed);
  });
}
