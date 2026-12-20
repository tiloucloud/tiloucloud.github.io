// Run: npm i --no-save jsdom@24 && node haqibati-tests/khatma-sync.e2e.cjs khatma/index.html <scenario>
// Scenarios: bytes, restart-race, local-tick-kept, offline-progress, server-ahead, owner-restart.
// Loads a Khatma build in jsdom against an in-memory fake Realtime Database.
// No network: every fetch is answered here. Usage: node khatma-harness.cjs <index.html> <scenario>
'use strict';
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('jsdom');
const vc = new VirtualConsole(); vc.on('jsdomError', (e) => console.error('PAGE', e.message.slice(0, 300)));

const DBH = 'https://khatma-16d1b-default-rtdb.firebaseio.com';
const CODE = 'testFamilyCode01';
const clone = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));

function makeDb(initial) {
  const db = { root: clone(initial), log: [], bytes: 0, hook: null };
  const seg = (p) => p.split('/').filter(Boolean);
  db.get = (p) => { let n = db.root; for (const k of seg(p)) { if (n == null || typeof n !== 'object') return null; n = n[k]; } return n === undefined ? null : n; };
  db.set = (p, v) => { const s = seg(p); if (!s.length) { db.root = v; return; } let n = db.root; for (const k of s.slice(0, -1)) { if (n[k] == null || typeof n[k] !== 'object') n[k] = {}; n = n[k]; } if (v === null) delete n[s[s.length - 1]]; else n[s[s.length - 1]] = v; };
  return db;
}

async function run(file, scenario) {
  const html = fs.readFileSync(file, 'utf8').replace('<script>\n(function(){', '<script>\n(function(){window.__k=function(s){return eval(s)};');
  const big = 'data:image/jpeg;base64,' + 'A'.repeat(1024 * 1024); // 1 MiB attachment from Haqibati
  const today = new Date(); const iso = (d) => d.toISOString().slice(0, 10);
  const start = iso(new Date(today.getTime() - 5 * 864e5));
  const db = makeDb({ k: { [CODE]: {
    khatma: { start, days: 30, name: 'Test', own: 'ma' },
    members: { ma: { name: 'A', p: 40, i: 0 }, mb: { name: 'B', p: 20, i: 1 } },
    hist: { ma: { [start]: 10 } }, pr: { mb: { [iso(today)]: 3 } },
    hq: { items: { x: { t: 'lesson', c: 1 } }, subs: { s1: { e: 'https://push.invalid/1' } } },
    hqf: { f1: big, f2: big }, ad: { done: {} }, tk: { tasks: {} },
  } } });

  const dom = new JSDOM(html.replace(/<link[^>]+manifest[^>]*>/, ''), {
    url: 'https://tiloucloud.github.io/khatma/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.localStorage.setItem('kf_code', CODE); w.localStorage.setItem('kf_me', 'ma');
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {} });
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
      w.fetch = async (u, o = {}) => {
        const m = String(u).startsWith(DBH) ? String(u).slice(DBH.length).split('?')[0].replace(/\.json$/, '') : null;
        if (m === null) return { ok: false, status: 404, json: async () => null, text: async () => '' };
        const method = (o.method || 'GET').toUpperCase();
        if (db.hook) await db.hook(method, m, db);
        let body = null;
        if (method === 'GET') body = clone(db.get(m));
        else if (method === 'PUT') { db.set(m, JSON.parse(o.body)); body = JSON.parse(o.body); }
        else if (method === 'PATCH') { const d = JSON.parse(o.body); for (const k of Object.keys(d)) db.set(m + '/' + k, d[k]); body = d; }
        else if (method === 'DELETE') db.set(m, null);
        const txt = JSON.stringify(body);
        if (method === 'GET') { db.bytes += txt.length + 400; } // +~400 bytes of HTTP headers per response (estimate)
        db.log.push(method + ' ' + m.replace(CODE, '<code>'));
        return { ok: true, status: 200, json: async () => JSON.parse(txt), text: async () => txt };
      };
    },
  });
  const w = dom.window; const K = (x) => w.__k(x);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const settle = async () => { for (let i = 0; i < 40 && K('syncing'); i++) await wait(25); await wait(50); };
  await wait(300); await settle();
  const out = { scenario };

  if (scenario === 'bytes') {
    db.bytes = 0; db.log = [];
    for (let i = 0; i < 10; i++) { K('sync()'); await settle(); }
    out.bytesPer10Syncs = db.bytes; out.requests = db.log.length;
    out.readHqf = db.log.some((l) => /hqf|^GET \/k\/<code>$/.test(l));
    out.members = K('JSON.stringify(S.members.map(function(m){return m.id+":"+m.p}))');
  }
  if (scenario === 'restart-race') {
    // The phone has read 60 pages offline (local A=60, server A=40). While it syncs, the owner restarts the khatma.
    K("mem('ma').p=60;cache()");
    let fired = false;
    db.hook = async (method, p, d) => {
      if (!fired && method === 'GET' && /\/members$/.test(p)) { fired = true;
        const k = d.get('/k/' + CODE);
        k.khatma = { start: iso(today), days: 30, name: 'Test 2', own: 'ma', r: 1 };
        k.members.ma.p = 0; k.members.mb.p = 0; }
    };
    // serve khatma before members: hold khatma response until after members changed is impossible in-order, so
    // emulate the bad interleaving: khatma answered from the old state, members from the new.
    const oldKh = clone(db.get('/k/' + CODE + '/khatma'));
    let khServed = false; const g = db.get;
    db.get = (p) => { if (!khServed && p === '/k/' + CODE + '/khatma') { khServed = true; return oldKh; } return g(p); };
    for (let i = 0; i < 3; i++) { K('sync()'); await settle(); await wait(1700); await settle(); }
    out.serverA = db.get('/k/' + CODE + '/members/ma/p');
    out.serverKhatma = db.get('/k/' + CODE + '/khatma/name');
  }
  if (scenario === 'local-tick-kept') {
    // A slow read happened at load. Now this phone ticks a prayer and adds a companion; fast cycles must not undo them.
    K("prSet(0,0,'ma')");
    K("var E9=X();E9.rf.ma='mb';extSave();kput('/rf/ma','mb')");
    for (let i = 0; i < 3; i++) { K('sync()'); await settle(); }
    out.localPrayer = K("prGet('ma',prDay(0))");
    out.localCompanion = K("X().rf.ma||null");
    // Another member ticks on the server: visible after the slow interval
    db.set('/k/' + CODE + '/pr/mb/' + iso(today), 7);
    K('sync()'); await settle();
    out.otherBeforeSlow = K("prGet('mb','" + iso(today) + "')");
    K('SLOWAT=Date.now()-301000;sync()'); await settle();
    out.otherAfterSlow = K("prGet('mb','" + iso(today) + "')");
  }
  if (scenario === 'offline-progress') {
    // read offline from 40 to 60, no restart: must reach the server
    K("mem('ma').p=60;cache()"); K('save()'); await settle(); await wait(700); await settle();
    out.serverA = db.get('/k/' + CODE + '/members/ma/p');
  }
  if (scenario === 'server-ahead') {
    // another phone of the same member reached 80 while this one read 40->60: keep 80
    db.set('/k/' + CODE + '/members/ma/p', 80);
    K("mem('ma').p=60;cache()"); K('save()'); await settle(); await wait(700); await settle();
    out.serverA = db.get('/k/' + CODE + '/members/ma/p'); out.localA = K("mem('ma').p");
  }
  if (scenario === 'owner-restart') {
    K("S.khatma={name:'New',start:S.khatma.start,days:30,r:(+S.khatma.r||0)+1,own:'ma'};S.members.forEach(function(m){m.p=0});save()");
    await settle(); await wait(700); await settle();
    out.server = db.get('/k/' + CODE + '/members'); out.r = db.get('/k/' + CODE + '/khatma/r');
  }
  console.log(JSON.stringify(out));
  w.close();
}
run(process.argv[2], process.argv[3]).catch((e) => { console.error('FAIL', e.stack || e); process.exit(1); });
