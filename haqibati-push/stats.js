// «حقيبتي»: لوحة صاحب التطبيق. يعمل في GitHub Actions كل نصف ساعة.
// Aggregate counts for the dedicated owner-only statistics node.
// 2) ينقل ملاحظات الأساتذة والمديرين (/t/<سر>/fbo و/sd/<سر>/fbo) إلى hq/fb عند صاحب التطبيق، ويرسل له إشعاراً.
// المستودع عام وسجلات Actions عامة: لا يُطبع هنا أي رقم أو اسم.
const fs = require('fs');

const DB = (process.env.DB || '').replace(/\/+$/, '');
let TOKEN
async function login(){
  const cfg=await fetch('https://haqibati-786c5.web.app/haqibati-config.json',{redirect:'error'}).then(r=>r.json())
  if(cfg.projectId!=='haqibati-786c5'||!cfg.apiKey||!process.env.GOOGLE_ID)throw Error('Invalid job configuration')
  const res=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key='+encodeURIComponent(cfg.apiKey),{
    method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({requestUri:'https://haqibati-786c5.web.app',postBody:new URLSearchParams({id_token:process.env.GOOGLE_ID,providerId:'google.com'}).toString(),returnSecureToken:true})})
  const data=await res.json()
  if(!res.ok||!data.idToken)throw Error('Job sign-in '+res.status+' '+(String(data.error?.message||'').match(/^[A-Z_]{2,45}/)?.[0]||'incomplete'))
  if(data.email!=='haqibati-relay@haqibati-786c5.iam.gserviceaccount.com'||data.providerId!=='google.com')throw Error('Unexpected job identity')
  return data.idToken
}

async function readFamily(code,fields,get){
 const vals=await Promise.all(fields.split(' ').map(async field=>[field,await get('/k/'+code+'/hq/'+field)]))
 return Object.fromEntries(vals.filter(([,v])=>v!==null))
}

const BASE = 'https://haqibati-786c5-default-rtdb.europe-west1.firebasedatabase.app';
async function dbFetch(raw, opt = {}) {
  if (!TOKEN || DB !== BASE || process.env.DATA_FILE) throw Error('No live database context');
  const url = new URL(raw);
  if (url.origin !== BASE || url.username || url.password || url.hash ||
      !/^\/(k|t|sd|pidx|tidx|sidx|sch|c|hqStats)(?:\/[\w-]+)*\.json$/.test(url.pathname) ||
      !['','?shallow=true'].includes(url.search) || raw !== url.href || raw.includes('..'))
    throw Error('Invalid database path');
  if (process.env.DRY_RUN === '1' && opt.method && opt.method !== 'GET') throw Error('Dry run');
  url.searchParams.set('auth', TOKEN)
  const result=await fetch(url, {...opt, redirect:'error', signal:AbortSignal.timeout(30000)})
  if(!result.ok){process.exitCode=1;throw Error('Database request failed: '+result.status)}
  return result;
}
const PRIV = process.env.VAPID_PRIVATE || '';
const PUB = process.env.VAPID_PUBLIC || '';
const SITE = process.env.SITE || 'https://tiloucloud.github.io/haqibati/';
const DAY = 86400e3;
const CC_RE = /^[A-Z0-9]{6}$/;
const SEC_RE = /^[A-Za-z0-9_-]{20,64}$/;

// نفس بصمة app.js وsend.js: تعرّف عائلة صاحب التطبيق دون كتابة رمزها
const isDev = (c) => { let h = 5381; for (let i = 0; i < c.length; i++) h = ((h * 33) ^ c.charCodeAt(i)) >>> 0; return h === 1887904206; };
const dkey = (t) => new Date(t).toISOString().slice(0, 10);
const ents = (o) => Object.entries(o && typeof o === 'object' ? o : {});
const cut = (v, n) => String(v == null ? '' : v).slice(0, n);
const num = (v) => (typeof v === 'number' && isFinite(v) ? v : +v || 0);

// in: { fams: [{code, hq}], cls: {cc: {meta, mem, items, done, seen, co}}, sch: {sc: {meta, ann}}, tla: [ts], sla: [ts] }
function compute(inp, now) {
  const d7 = now - 7 * DAY, d30 = now - 30 * DAY, d1 = now - DAY;
  const days = {};
  for (let i = 29; i >= 0; i--) days[dkey(now - i * DAY)] = [0, 0, 0, 0, 0, 0]; // [دروس العائلة، دروس الأساتذة، فتح، إنهاء، أسئلة، رسائل]
  const bump = (t, i) => { const k = t > d30 ? dkey(t) : null; if (k && days[k]) days[k][i]++; };
  const fam = { n: 0, a1: 0, a7: 0, a30: 0, kids: 0, ftch: 0, devs: 0, wcls: 0, kidsAct7: 0, adAct7: 0 };
  const w = { famL: 0, clsL: 0, seen: 0, done: 0, q: 0, msg: 0, ann: 0 };
  const seenAct = { k1: new Set(), k7: new Set(), a1: new Set(), a7: new Set() };
  for (const { code, hq } of inp.fams || []) {
    if (!hq || typeof hq !== 'object') continue;
    fam.n++;
    const kids = hq.kids || {}, tch = hq.tch || {};
    fam.kids += Object.keys(kids).length;
    fam.ftch += Object.keys(tch).length;
    fam.devs += ents(hq.subs).filter(([, s]) => s && typeof s === 'object' && s.e).length;
    if (Object.keys(hq.cls || {}).length) fam.wcls++;
    let last = 0;
    const act = (t, who) => {
      t = num(t); if (!t || t > now + DAY) return;
      if (t > last) last = t;
      const key = kids[who] ? who : code + '/' + who; // معرّف التلميذ هو نفسه في قسمه، فلا يُعدّ مرتين
      if (who && t > d7) (kids[who] ? seenAct.k7 : seenAct.a7).add(key);
      if (who && t > d1) (kids[who] ? seenAct.k1 : seenAct.a1).add(key);
    };
    for (const [, x] of ents(hq.items)) {
      if (!x || !x.c) continue;
      act(x.c, x.by); bump(x.c, 0); if (x.c > d7) w.famL++;
      for (const [, r] of ents(x.rp)) { if (!r || !r.c) continue; act(r.c, r.by); if (kids[r.by]) { bump(r.c, 4); if (r.c > d7) w.q++; } }
      for (const [k, t] of ents(x.dn)) { act(t, k); bump(num(t), 3); if (num(t) > d7) w.done++; }
    }
    for (const [, g] of ents(hq.msgs)) {
      if (!g || !g.c) continue;
      act(g.c, g.by); bump(g.c, 5); if (g.c > d7) w.msg++;
      for (const [k, t] of ents(g.r)) act(t, k);
    }
    // نبضة الاستعمال اليومية (hq/la/<عضو> = وقت آخر فتح) إن وُجدت
    for (const [k, t] of ents(hq.la)) act(t, k);
    if (last > d1) fam.a1++;
    if (last > d7) fam.a7++;
    if (last > d30) fam.a30++;
  }

  const cls = { n: 0, a7: 0, a30: 0, co: 0, pupils: 0, insch: 0, t7: 0 };
  const rows = [], schCls = {};
  for (const [cc, c] of ents(inp.cls)) {
    if (!CC_RE.test(cc) || !c || !c.meta) continue;
    cls.n++;
    const meta = c.meta || {}, pupils = Object.keys(c.mem || {}).length;
    cls.pupils += pupils; cls.co += Object.keys(c.co || {}).length;
    if (meta.sc && CC_RE.test(meta.sc)) { cls.insch++; schCls[meta.sc] = (schCls[meta.sc] || 0) + 1; }
    let last = 0, n30 = 0, op = 0, dn = 0;
    for (const [id, x] of ents(c.items)) {
      if (!x || !x.c) continue;
      if (x.c > last) last = x.c;
      bump(x.c, 1); if (x.c > d7) w.clsL++;
      const sn = ents(c.seen && c.seen[id]), dd = ents(c.done && c.done[id]);
      const kid = (k, t) => { if (t > d7) seenAct.k7.add(k); if (t > d1) seenAct.k1.add(k); };
      for (const [k, t] of sn) { bump(num(t), 2); kid(k, num(t)); if (num(t) > d7) w.seen++; if (num(t) > last) last = num(t); }
      for (const [k, t] of dd) { bump(num(t), 3); kid(k, num(t)); if (num(t) > d7) w.done++; }
      if (x.c > d30) { n30++; op += sn.length; dn += dd.length; }
    }
    if (last > d7) cls.a7++;
    if (last > d30) cls.a30++;
    rows.push([cut(meta.cn, 30), cut(meta.tn, 30), meta.sc && CC_RE.test(meta.sc) ? meta.sc : '', pupils, n30, op, dn, last]);
  }
  rows.sort((a, b) => b[7] - a[7]);
  fam.kidsAct7 = seenAct.k7.size; fam.adAct7 = seenAct.a7.size;
  fam.kidsAct1 = seenAct.k1.size; fam.adAct1 = seenAct.a1.size;
  for (const t of inp.tla || []) if (num(t) > d7) cls.t7++;

  const sch = { n: 0, a30: 0, cls: 0, p7: 0 };
  const srows = [];
  for (const [sc, s] of ents(inp.sch)) {
    if (!CC_RE.test(sc) || !s || !s.meta) continue;
    sch.n++;
    let last = 0, a30 = 0;
    for (const [, x] of ents(s.ann)) { if (!x || !x.c) continue; if (x.c > last) last = x.c; if (x.c > d30) a30++; if (x.c > d7) w.ann++; }
    if (last > d30) sch.a30++;
    sch.cls += schCls[sc] || 0;
    srows.push([cut(s.meta.sn, 40), cut(s.meta.pn, 30), sc, schCls[sc] || 0, a30, last]);
  }
  srows.sort((a, b) => b[5] - a[5]);
  for (const t of inp.sla || []) if (num(t) > d7) sch.p7++;
  const sname = {}; for (const r of srows) sname[r[2]] = r[0];
  for (const r of rows) r[2] = sname[r[2]] || '';
  return { t: now, v: 1, fam, cls, sch, w, d: days, rc: rows.slice(0, 120), rs: srows.slice(0, 60) };
}

// ملاحظات الأساتذة والمديرين من أدراجهم السرية: [{from: مسار fbo, id, item}]
function feedbackMoves(drawers) {
  const moves = [];
  for (const { base, r, fbo, who } of drawers) {
    for (const [id, x] of ents(fbo)) {
      if (!x || !x.t || !/^[A-Za-z0-9_-]{1,40}$/.test(id)) continue;
      moves.push({ from: base + '/fbo/' + id, id, item: { t: cut(x.t, 1500), by: cut(x.by || who, 40), fam: cut(x.fam, 60), r, c: num(x.c) || Date.now(), v: cut(x.v, 10) } });
    }
  }
  return moves;
}

async function get(path, shallow) {
  const r = await dbFetch(DB + path + '.json' + (shallow ? '?shallow=true' : ''));
  if (!r.ok) throw new Error('read ' + r.status);
  return r.json();
}
const put = (path, v, m) => dbFetch(DB + path + '.json', { method: m || 'PUT', body: v === undefined ? undefined : JSON.stringify(v) }).then(async (r) => { await r.text().catch(() => {}); return r.ok; }).catch(() => false);
const keys = async (path, re) => Object.keys((await get(path, true)) || {}).filter((k) => re.test(k));

async function main() {
  if (!process.env.DATA_FILE && DB !== 'https://haqibati-786c5-default-rtdb.europe-west1.firebasedatabase.app') throw Error('Unexpected database')
  const now = Date.now();
  let inp, dev = null, drawers = [];
  if (process.env.DATA_FILE) {
    inp = JSON.parse(fs.readFileSync(process.env.DATA_FILE, 'utf8'));
    console.log(JSON.stringify(compute(inp, now), null, 1));
    console.log(JSON.stringify(feedbackMoves(inp.drawers || [])));
    return;
  }
  TOKEN=await login();
  inp = { fams: [], cls: {}, sch: {}, tla: [], sla: [] };
  let failed = 0;
  for (const code of await keys('/pidx', /^[A-Za-z0-9_-]{12,64}$/)) {
    try {
      const hq = await readFamily(code,'kids tch subs cls items msgs la'+(isDev(code)?' own':''),get);
      if (isDev(code)) dev = { code, hq: hq || {} };
      if (hq) inp.fams.push({ code, hq });
    } catch (e) { failed++; }
  }
  const classes=new Set(),schools=new Set()
  for(const f of inp.fams)for(const cc of Object.keys(f.hq.cls||{}))if(CC_RE.test(cc))classes.add(cc)
  for(const [index,area,field,target] of [['tidx','t','cc',classes],['sidx','sd','sc',schools]]){
    for(const sec of await keys('/'+index,SEC_RE)){
      const meta=await get('/'+area+'/'+sec+'/meta')
      if(meta&&CC_RE.test(meta[field]))target.add(meta[field])
    }
  }
  for(const sc of schools)for(const cc of Object.keys((await get('/sch/'+sc+'/cls'))||{}))if(CC_RE.test(cc))classes.add(cc)
  for (const cc of classes) {
    try {
      const c = {};
      for (const p of ['meta', 'mem', 'items', 'done', 'seen', 'co']) c[p] = await get('/c/' + cc + '/' + p);
      inp.cls[cc] = c;
    } catch (e) { failed++; }
  }
  for (const sc of schools) {
    try { inp.sch[sc] = { meta: await get('/sch/' + sc + '/meta'), ann: await get('/sch/' + sc + '/ann') }; } catch (e) { failed++; }
  }
  for (const sec of await keys('/tidx', SEC_RE)) {
    try {
      const m = (await get('/t/' + sec + '/meta')) || {};
      inp.tla.push(await get('/t/' + sec + '/la'));
      if(dev)drawers.push({ base: '/t/' + sec, r: 't', who: m.tn || 'أستاذ', fbo: await get('/t/' + sec + '/fbo') });
    } catch (e) { failed++; }
  }
  for (const sec of await keys('/sidx', SEC_RE)) {
    try {
      const m = (await get('/sd/' + sec + '/meta')) || {};
      inp.sla.push(await get('/sd/' + sec + '/la'));
      if(dev)drawers.push({ base: '/sd/' + sec, r: 's', who: m.pn || 'المدير', fbo: await get('/sd/' + sec + '/fbo') });
    } catch (e) { failed++; }
  }
  if (process.env.DRY_RUN === '1') { if(failed) throw Error('Incomplete reads'); console.log('Dry run complete'); return; }
  if(failed)throw Error('Incomplete reads');
  const st = compute(inp, now);
  st.err = failed;
  const ok = await put('/hqStats', st); if(!ok)throw Error('Stats unavailable');if(!dev)return;
  console.log(ok ? 'stats written' : 'stats write failed');

  const moves = feedbackMoves(drawers);
  let moved = 0;
  for (const m of moves) {
    if (await put('/k/' + dev.code + '/hq/fb/' + m.id, m.item)) { await put(m.from, undefined, 'DELETE'); moved++; }
  }
  if (moved && PRIV && PUB) {
    const webpush = require('web-push');
    function push(sub, options) {
  const u=new URL(sub.endpoint)
  if(u.protocol!=='https:' || u.port || u.username || u.password || !/^(?:fcm\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com)$/.test(u.hostname))throw Error('Invalid push endpoint')
  return webpush.sendNotification(sub,JSON.stringify({title:'حقيبتي',body:'لديك مستجدات. افتح حقيبتي للاطلاع عليها.',tag:'hq-update',url:'https://tiloucloud.github.io/haqibati/'}),options)
}
    webpush.setVapidDetails(SITE, PUB, PRIV);
    const owner = dev.hq.own, one = moves[0].item;
    const payload = { title: '📮 ' + (moved === 1 ? 'ملاحظة جديدة' : moved + ' ملاحظات جديدة') + ' في حقيبتي', body: (one.r === 's' ? 'المدير ' : 'الأستاذ ') + (one.by ? one.by + ': ' : '') + one.t.slice(0, 110), tag: 'hq-fb', url: '/haqibati/owner.html' };
    for (const [, s] of ents(dev.hq.subs)) {
      if (!s || !s.device || !s.e || !s.k || (owner && s.m !== owner)) continue;
      await push({ endpoint: s.e, keys: s.k }, { TTL: 24 * 3600 }).catch(() => {});
    }
  }
  console.log(moved ? 'feedback moved' : 'no new feedback');
}

if (require.main === module) main().catch((e) => { console.error('Haqibati job failed'); process.exit(1); });
module.exports = { compute, feedbackMoves, isDev };
