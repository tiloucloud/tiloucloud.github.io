// No network or production credentials. Use node --test haqibati-tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('khatma/index.html');
const script = read('khatma-push/send.js');
const messages = JSON.parse(read('khatma-push/msgs.json'));
const now = new Date('2026-12-20T12:00:00Z');
const family = {
  khatma: { start: '2026-12-19', days: 30, name: 'Test' },
  members: { a: { name: 'A', p: 8 }, b: { name: 'B', p: 20 } },
  fsn: +now - 30000, fs: { event: { m: 'b', at: +now - 100, n: 1 } },
  subs: { s: { e: 'https://example.invalid/device', m: 'a', k: {} } },
  pr: {}, hist: {}, rq: {}, rf: {}, hon: {}, ex: {}, xp: {},
  hqf: { file: 'x'.repeat(1024 * 1024) }, hq: {}, ad: {}, tk: {}, tj: {}
};
const base = 'https://example.invalid/k/test';
function fixture(data = family, fail) {
  const keys = [];
  const context = {
    process: {env:{ DB: 'https://example.invalid' }}, module:{exports:{}},
    require(name) { assert.ok(['fs','path','web-push'].includes(name)); return {}; },
    async fetch(url, options) {
      assert.ok(url.startsWith(base + '/'));
      assert.ok(!options?.method);
      const key = url.slice(base.length+1, -5);
      keys.push(key);
      return {ok: key !== fail, status:503, json: async () => data[key] ?? null};
    }
  };
  vm.runInNewContext(script,context);
  vm.runInNewContext(html.slice(html.indexOf('function readKhatma'),html.indexOf('function sync(){')),context);
  return {context,keys};
}
const plain = v => JSON.parse(JSON.stringify(v));
for (const slot of ['am','pm','kahf','night','fs']) {
  test(slot + ' matches the original planner without sibling app data',async () => {
    const {context,keys} = fixture();
    const result = await context.readForSlot('test',slot);
    const plan = data => slot==='fs' ? context.buildFs(data,data.fsn,now)
      : context.buildMessages(data,messages,slot,now);
    assert.deepEqual(plain(plan(result)),plain(plan(family)));
    assert.ok(keys.every(k=>['khatma','members','subs','fs','fsn'].includes(k)));
    assert.equal(keys.includes('fs'),slot==='fs');
  });
}
test('no Khatma stops after one read', async () => {
  const {keys,context}=fixture({});
  assert.equal(await context.readForSlot('test','fs'),null);
  assert.deepEqual(keys,['khatma']);
});
test('initial council pass preserves marker initialisation', async () => {
  const {keys,context}=fixture({...family,fsn:null});
  const first=await context.readForSlot('test','fs');
  assert.ok(first.fs && !first.fsn);
  assert.ok(!keys.includes('subs'));
});
test('client reads only Khatma fields, including v84 history',async () => {
  const {context,keys}=fixture();
  const list=name=>JSON.parse(html.match(new RegExp(name+'=(\\[.*?\\])'))[1].replaceAll("'",'"'));
  const fast=list('KF_FAST'),slow=list('KF_SLOW');
  // the first read of a session (and every 5 minutes) asks for both lists; together they are the ten Khatma fields
  assert.ok(html.includes('readKhatma(familyURL,slow?KF_FAST.concat(KF_SLOW):KF_FAST)'));
  const result=await context.readKhatma(base+'.json',fast.concat(slow));
  assert.deepEqual([...keys].sort(),['khatma','members','pr','hist','fs','rq','rf','hon','ex','xp'].sort());
  for(const key of keys) assert.deepEqual(result[key],family[key]);
  assert.ok(JSON.stringify(result).length < 1024);
  assert.ok(!html.includes("fetch(url(),{cache:"));
});
test('failed partial reads never become an empty family',async () => {
  const {context}=fixture(family,'members');
  await assert.rejects(context.readKhatma(base+'.json',['members','khatma']));
  await assert.rejects(context.readForSlot('test','am'));
});
test('Haqibati requests only school announcements and display name',async () => {
  const src=read('haqibati-src/app.js'), paths=[];
  const ctx={SCS:{ABCDEF:1},ANN:{},DB:'https://example.invalid',async fetch(url){
    paths.push(new URL(url).pathname);
    return {ok:true,json:async()=>url.endsWith('/ann.json')?{id:{c:1,t:'title'}}:'school'};
  }};
  vm.runInNewContext(src.slice(src.indexOf('function pullAnn()'),src.indexOf('function annBox()')),ctx);
  await ctx.pullAnn();
  assert.deepEqual(paths,['/sch/ABCDEF/ann.json','/sch/ABCDEF/meta/sn.json']);
  assert.equal(ctx.ANN.ABCDEFid.sn,'school');
});
test('progress preflight failure leaves pending edits offline without a write',async () => {
  const {context,keys}=fixture(family,'members');
  Object.assign(context,{code:'test',CFG:{db:'https://example.invalid'},syncing:false,
    edits:1,prev:{members:{a:{p:1}}},online:true,sheet:true,reading:false,
    url:()=>base+'.json',diff:()=>({'members/a/p':9}),toR:()=>({}),
    KF_FAST:['khatma','members','fs','rq','xp'],KF_SLOW:['pr','hist','rf','hon','ex'],SLOWAT:0,SLOWC:'',LSY:0});
  vm.runInNewContext(html.slice(html.indexOf('function sync(){'),html.indexOf('function save(){',html.indexOf('function sync(){'))),context);
  context.sync();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(keys,['members','khatma']);
  assert.equal(context.online,false);
  assert.equal(context.syncing,false);
  assert.equal(context.prev.members.a.p,1);
});
