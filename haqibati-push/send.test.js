'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {clsPlan, plan} = require('./send.js');

const now = 1800000000000;
const sub = (m,e=m) => ({m,e,k:{},device:'fixture-device'});
function family() {
  return {
    mem: {p:{name:'Parent'},a:{name:'Pupil'},b:{name:'Sibling'},t:{name:'Teacher'},old:{name:'Removed',x:true}},
    kids:{a:true,b:true}, tch:{t:true}, cls:{ABC123:{kid:'a'}},
    subs:{p:sub('p'),a:sub('a'),b:sub('b'),t:sub('t'),old:sub('old'),unknown:sub('unknown'),empty:sub('')}
  };
}
const item = {ty:'h', c:now-1000, t:'Practice'};
const run = (hq,items={hw:item},members={}) => clsPlan(hq,members,{ABC123:{items}},now);
const endpoints = p => p.out.map(o=>o.sub.endpoint).sort();

test('Class homework and lessons reach the pupil and guardian only',()=>{
  for(const ty of ['h','l']) {
    const result=run(family(),{post:{...item,ty}});
    assert.deepEqual(endpoints(result),['a','p']);
    assert.deepEqual(result.marks,[['/hq/cnt/ABC123/post',1]]);
  }
});
test('A parent-only phone receives posts. A shared endpoint receives each post once',()=>{
  const h=family();
  h.subs={p:sub('p','shared')};
  assert.deepEqual(endpoints(run(h)),['shared']);
  h.subs.a=sub('a','shared');
  h.subs.other=sub('p','second');
  assert.deepEqual(endpoints(run(h,{hw:item,lesson:{...item,ty:'l'}})),['second','second','shared','shared']);
});
test('No replay, expired posts, missing keys, removed users or unrelated classes',()=>{
  const h=family();
  h.cnt={ABC123:{hw:1}};
  assert.deepEqual(run(h),{out:[],marks:[]});
  assert.equal(run(h,{old:{...item,c:now-6*3600000}}).out.length,0);
  delete h.cnt;
  delete h.subs.p.k;
  h.mem.a.x=true;
  assert.equal(run(h).out.length,0);
  assert.equal(run({...family(),cls:{OTHER1:{kid:'a'}}}).out.length,0);
});
test('A legacy family owner is eligible but unrelated legacy profiles are not',()=>{
  const h=family();
  h.own='owner';
  h.subs={owner:sub('owner'),other:sub('other')};
  assert.deepEqual(endpoints(run(h,undefined,{owner:{name:'Parent'},other:{name:'Other'}})),['owner']);
});
test('Teacher posts in the family reach guardians too, ordinary family posts stay targeted',()=>{
  const h=family();
  h.items={post:{...item,by:'t',to:{a:true}}};
  assert.deepEqual(endpoints(plan(h,{},now)),['a','p']);
  h.items.post.by='p';
  assert.deepEqual(endpoints(plan(h,{},now)),['a']);
});
