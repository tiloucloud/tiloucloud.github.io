// «حقيبتي»: runs every few minutes in GitHub Actions.
// 1) Notifies pupils and guardians of new teacher posts, and pupils of family messages.
// 2) Notifies the adults when a kid finishes a lesson or says thanks.
// 3) Deletes lessons, their files and messages older than 40 days.
const fs = require('fs');
const crypto = require('crypto');
const webpush = require('web-push');

const DB = (process.env.DB || '').replace(/\/+$/, '');
const PRIV = process.env.VAPID_PRIVATE || '';
const PUB = process.env.VAPID_PUBLIC || '';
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
const SITE = process.env.SITE || 'https://tiloucloud.github.io/haqibati/';
const DRY = process.env.DRY_RUN === '1';
const LATE = 6 * 3600e3;          // don't notify about things older than 6 hours (e.g. after an outage)
const KEEP = 40 * 86400e3;        // lessons are kept 40 days

const fileIds = (fs) => { const o = []; for (const f of fs || []) { if (f && f.id) o.push(f.id); if (f && f.a) o.push(f.a); if (f && f.bg) o.push(f.bg); } return o; };
const kindText = (fs) => (fs || []).some((f) => f.k === 'brd') ? '🎬 شرح بالكتابة والصوت' : (fs || []).some((f) => f.k === 'aud') ? '🎤 تسجيل صوتي' : '✏️ كتابة باليد';
const KLB = (mt) => (/^image\//.test(mt) ? 'صورة' : mt === 'application/pdf' ? 'PDF' : /^audio\//.test(mt) ? 'تسجيل صوتي' : /^video\//.test(mt) ? 'فيديو' : 'ملف');
function title(x) {
  if (x.t) return x.t;
  const l = String(x.txt || '').split('\n')[0].trim();
  if (l) return l.slice(0, 70);
  const f = x.f && x.f[0];
  return f ? KLB(f.mt) + (x.ty === 'h' ? ' الواجب' : ' الدرس') : (x.ty === 'h' ? 'واجب' : 'درس');
}

// Only active family adults are guardians. Older shared profiles qualify
// only when explicitly designated as the Haqibati family owner.
function guardianIds(hq, members) {
  const ids = new Set();
  for (const [id, m] of Object.entries(hq.mem || {})) {
    if (m && m.name && !m.x) ids.add(id);
  }
  const owner = hq.own;
  if (owner && members?.[owner]?.name && !members[owner].x) ids.add(owner);
  for (const id of ids) {
    if (hq.kids?.[id] || hq.tch?.[id] || hq.mem?.[id]?.x || members?.[id]?.x) ids.delete(id);
  }
  for (const link of Object.values(hq.cls || {})) ids.delete(link?.kid);
  return ids;
}

// One delivery per subscribed endpoint per post, including shared phones.
function queuePost(out, subs, targets, payload) {
  const seen = new Set();
  for (const [sid, s] of Object.entries(subs)) {
    if (!s?.e || !s.k || !s.m || !targets.has(s.m) || seen.has(s.e)) continue;
    seen.add(s.e);
    out.push({ sid, sub: { endpoint: s.e, keys: s.k }, payload });
  }
}

// Returns { out: messages to send, marks: [path, value] writes, dels: paths to delete }
function plan(hq, members, now) {
  const out = [], marks = [], dels = [];
  const items = hq.items || {}, msgs = hq.msgs || {}, subs = hq.subs || {}, kidsF = hq.kids || {};
  const names = {};
  for (const [id, m] of Object.entries(members || {})) if (m && m.name) names[id] = m.name;
  for (const [id, m] of Object.entries(hq.mem || {})) if (m && m.name && !names[id]) names[id] = m.name;
  const isKid = (id) => !!kidsF[id];
  const kids = Object.keys(names).filter(isKid);
  const nm = (id) => names[id] || 'العائلة';
  const girl = (id) => !!(hq.cfg && hq.cfg[id] && hq.cfg[id].g === 'f');
  const send = (targets, payload) => {
    for (const [sid, s] of Object.entries(subs)) {
      if (!s || !s.e || !s.k || !s.m || !targets.has(s.m)) continue;
      out.push({ sid, sub: { endpoint: s.e, keys: s.k }, payload });
    }
  };
  const tch = hq.tch || {};
  // الأستاذ لا يصله إلا ما يخص دروسه: أسئلة التلاميذ على ما أرسله هو
  const adultsBut = (id, x) => new Set(Object.keys(names).filter((m) => !isKid(m) && m !== id && (!tch[m] || (x && x.by === m))));
  for (const [id, x] of Object.entries(items)) {
    if (!x || !x.c) continue;
    const reps = Object.entries(x.rp || {});
    if (now - x.c > KEEP) {
      for (const i of fileIds(x.f)) dels.push('/hqf/' + i);
      for (const [, r] of reps) for (const i of fileIds(r && r.f)) dels.push('/hqf/' + i);
      dels.push('/hq/items/' + id);
      continue;
    }
    if (!x.nt) {
      marks.push(['/hq/items/' + id + '/nt', 1]);
      if (now - x.c < LATE) {
        const to = x.to && Object.keys(x.to).length ? Object.keys(x.to) : kids;
        const head = x.ty === 'h' ? '📝 واجب جديد' : '📚 درس جديد';
        const targets = new Set(to);
        if (tch[x.by]) {
          for (const id of guardianIds(hq, members)) targets.add(id);
          targets.delete(x.by);
        }
        queuePost(out, subs, targets, { title: head + ' · ' + (x.s || ''), body: title(x) + '\n' + (x.src === 't' ? 'من الأستاذ، أرسله ' : 'من ') + nm(x.by), tag: 'hq-' + id, url: SITE + '#o=' + id });
      }
    }
    for (const [rid, r] of reps) {
      if (!r || !r.c || r.nt) continue;
      marks.push(['/hq/items/' + id + '/rp/' + rid + '/nt', 1]);
      if (now - r.c >= LATE) continue;
      const what = r.t ? String(r.t).slice(0, 120) : kindText(r.f);
      if (isKid(r.by)) send(adultsBut(r.by, x), { title: '💬 ' + nm(r.by) + (girl(r.by) ? ' تسأل عن: ' : ' يسأل عن: ') + title(x), body: what, tag: 'hq-rp-' + rid, url: SITE + '#o=' + id });
      else {
        const to = new Set(x.to && Object.keys(x.to).length ? Object.keys(x.to) : kids);
        for (const a of adultsBut(r.by, x)) to.add(a);
        send(to, { title: '💬 شرح من ' + nm(r.by) + ': ' + title(x), body: what, tag: 'hq-rp-' + rid, url: SITE + '#o=' + id });
      }
    }
    for (const [k, t] of Object.entries(x.dn || {})) {
      if (x.dnn && x.dnn[k]) continue;
      marks.push(['/hq/items/' + id + '/dnn/' + k, 1]);
      if (now - t < LATE) send(adultsBut(k), { title: '✅ ' + nm(k) + (girl(k) ? ' أنهت: ' : ' أنهى: ') + title(x), body: [x.s, x.ty === 'h' ? 'واجب' : 'درس'].filter(Boolean).join(' · '), tag: 'hq-dn-' + id + k, url: SITE + '#o=' + id });
    }
  }
  for (const [id, g] of Object.entries(msgs)) {
    if (!g || !g.c) continue;
    if (now - g.c > KEEP) { for (const i of fileIds(g.f)) dels.push('/hqf/' + i); dels.push('/hq/msgs/' + id); continue; }
    if (!g.nt) {
      marks.push(['/hq/msgs/' + id + '/nt', 1]);
      const gb = g.t ? String(g.t) : kindText(g.f);
      if (now - g.c < LATE) send(isKid(g.by) ? adultsBut(g.by) : new Set(g.to && Object.keys(g.to).length ? Object.keys(g.to) : kids), { title: '💌 رسالة من ' + nm(g.by), body: gb, tag: 'hq-m-' + id, url: SITE });
    }
    for (const [k, t] of Object.entries(g.r || {})) {
      if (g.rn && g.rn[k]) continue;
      marks.push(['/hq/msgs/' + id + '/rn/' + k, 1]);
      if (now - t < LATE && g.by) send(new Set([g.by]), { title: '❤️ ' + nm(k) + (girl(k) ? ' تشكرك' : ' يشكرك'), body: String(g.t || ''), tag: 'hq-r-' + id + k, url: SITE });
    }
  }
  return { out, marks, dels };
}


// ---------- قسم الأستاذ والمدرسة ----------
// الأستاذ (والمدير) يكتبان في «درج» سرّي، والخادم ينقل ما فيه إلى مساحة عامة تقرؤها العائلات بالرمز.
const CC_RE = /^[A-Z0-9]{6}$/;
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
// Firebase يعيد المفاتيح مرتّبة، فنقارن بعد ترتيبها حتى لا يُعاد كتابة كل شيء في كل دورة
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { o[k] = canon(v[k]); return o; }, {}) : v);
const jsonEq = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const cut = (v, n) => String(v == null ? '' : v).slice(0, n);
// d: {meta, items}  c: {own, inv (سرّي يعرفه الخادم فقط، من درج صاحب القسم), co, meta, items, files:Set}  schools: {رمز: {rm:{cc:true}, cls}} للمدارس الموثّقة
// الأستاذ صاحب القسم: meta بلا co. الأستاذ الزميل: meta.co=1 ويقدّم رمز الدعوة.
function relayPlan(secret, d, c, now, schools) {
  const r = { puts: [], dels: [], copies: [], skip: '' };
  const meta = (d && d.meta) || {};
  const cc = String(meta.cc || '');
  if (!CC_RE.test(cc)) { r.skip = 'bad code'; return r; }
  const h = sha(secret), h8 = h.slice(0, 8), co = !!meta.co, P = '/c/' + cc;
  const tn = cut(meta.tn, 40);
  if (!co) {
    if (c.own && c.own !== h) { r.skip = 'owned by another teacher'; return r; }
    if (!c.own) r.puts.push([P + '/own', h]);
    const sc = String(meta.sc || ''), sch = schools && schools[sc];
    const okSc = CC_RE.test(sc) && sch && !(sch.rm && sch.rm[cc]) ? sc : null;
    const m2 = { cn: cut(meta.cn, 40), tn }; if (okSc) m2.sc = okSc;
    if (!jsonEq(c.meta || null, m2)) r.puts.push([P + '/meta', m2]);
    if (okSc && !jsonEq((sch.cls && sch.cls[cc]) || null, { cn: m2.cn, tn })) r.puts.push(['/sch/' + okSc + '/cls/' + cc, { cn: m2.cn, tn }]);
    if (CC_RE.test(sc) && !okSc && schools && schools[sc] !== undefined) r.dels.push('/sch/' + sc + '/cls/' + cc);
  } else {
    if (!c.own) { r.skip = 'class not created yet'; return r; }
    if (!c.inv || c.inv !== String(meta.inv || '')) { r.skip = 'bad invite code'; return r; }
    if (!c.co || !c.co[h8] || c.co[h8].tn !== tn) r.puts.push([P + '/co/' + h8, { tn }]);
  }
  const items = (d && d.items) || {}, have = c.items || {}, files = c.files || new Set();
  const mine = (x) => (co ? x && x.o === h8 : x && !x.o);
  for (const [id, x] of Object.entries(items)) {
    if (!x || !x.c) continue;
    if (now - x.c > KEEP) {
      r.dels.push('/t/' + secret + '/items/' + id);
      for (const i of fileIds(x.f)) r.dels.push('/t/' + secret + '/hqf/' + i);
      continue;
    }
    const y = Object.assign({}, x, { tn }); delete y.o; if (co) y.o = h8;
    if (have[id] && !mine(have[id])) continue; // لا يكتب أحد فوق درس غيره
    if (!jsonEq(have[id] || null, y)) r.puts.push([P + '/items/' + id, y]);
    for (const i of fileIds(x.f)) if (!files.has(i)) r.copies.push({ from: '/t/' + secret + '/hqf/' + i, to: P + '/f/' + i });
  }
  for (const [id, x] of Object.entries(have)) {
    if (!mine(x)) continue;
    if (items[id]) continue;
    for (const i of fileIds(x && x.f)) r.dels.push(P + '/f/' + i);
    for (const p of ['items', 'done', 'seen']) r.dels.push(P + '/' + p + '/' + id);
  }
  return r;
}
// درج المدير: meta {sc, sn}، ann {id: {t, txt, c}}، rm {رمز القسم: true}
function schoolPlan(secret, d, s, now) {
  const r = { puts: [], dels: [], skip: '', sc: '', rm: {} };
  const meta = (d && d.meta) || {};
  const sc = String(meta.sc || '');
  if (!CC_RE.test(sc)) { r.skip = 'bad school code'; return r; }
  const h = sha(secret), P = '/sch/' + sc;
  if (s.own && s.own !== h) { r.skip = 'school owned by another'; return r; }
  r.sc = sc; r.rm = (d && d.rm) || {};
  if (!s.own) r.puts.push([P + '/own', h]);
  const m2 = { sn: cut(meta.sn, 60), pn: cut(meta.pn, 40) };
  if (!jsonEq(s.meta || null, m2)) r.puts.push([P + '/meta', m2]);
  const ann = (d && d.ann) || {}, have = s.ann || {};
  for (const [id, x] of Object.entries(ann)) {
    if (!x || !x.c) continue;
    if (now - x.c > KEEP) continue;
    const y = { t: cut(x.t, 80), txt: cut(x.txt, 1500), c: x.c };
    if (!jsonEq(have[id] || null, y)) r.puts.push([P + '/ann/' + id, y]);
  }
  for (const id of Object.keys(have)) if (!ann[id]) r.dels.push(P + '/ann/' + id);
  return r;
}
// إشعار التلميذ ووليّ الأمر بدرس أو واجب جديد من أستاذ القسم: classes = {رمز: {meta, items}}
function clsPlan(hq, members, classes, now) {
  const out = [], marks = [];
  const subs = hq.subs || {}, cnt = hq.cnt || {};
  const guardians = guardianIds(hq, members);
  for (const [cc, l] of Object.entries(hq.cls || {})) {
    if (!l || !l.kid || !CC_RE.test(cc) || !classes[cc]) continue;
    const targets = new Set(guardians);
    if (!hq.mem?.[l.kid]?.x && !members?.[l.kid]?.x && !hq.tch?.[l.kid]) targets.add(l.kid);
    const meta = classes[cc].meta || {};
    for (const [id, x] of Object.entries(classes[cc].items || {})) {
      if (!x || !x.c || (cnt[cc] && cnt[cc][id])) continue;
      marks.push(['/hq/cnt/' + cc + '/' + id, 1]);
      if (now - x.c >= LATE) continue;
      const payload = { title: (x.ty === 'h' ? '📝 واجب جديد' : '📚 درس جديد') + ' · ' + (x.s || ''), body: title(x) + '\n' + 'من ' + (x.tn || meta.tn || 'الأستاذ'), tag: 'hq-c-' + cc + id, url: SITE + '#o=c~' + cc + '~' + id };
      queuePost(out, subs, targets, payload);
    }
  }
  return { out, marks };
}
// إعلانات المدرسة: تصل إلى أولياء أمور العائلات المرتبطة بقسم تابع للمدرسة (مرة واحدة لكل إعلان)
function annPlan(hq, classes, ann, now) {
  const out = [], marks = [], seen = new Set();
  const subs = hq.subs || {}, cnt = (hq.cnt && hq.cnt.a) || {}, kids = hq.kids || {}, tch = hq.tch || {};
  for (const cc of Object.keys(hq.cls || {})) {
    const sc = classes[cc] && classes[cc].meta && classes[cc].meta.sc;
    if (!sc || !ann[sc]) continue;
    for (const [id, x] of Object.entries(ann[sc])) {
      const key = sc + id;
      if (!x || !x.c || cnt[key] || seen.has(key)) continue;
      seen.add(key); marks.push(['/hq/cnt/a/' + key, 1]);
      if (now - x.c >= LATE) continue;
      const payload = { title: '📢 إعلان من إدارة المدرسة', body: (x.t ? x.t + '\n' : '') + String(x.txt || '').slice(0, 120), tag: 'hq-a-' + key, url: SITE };
      for (const [sid, s] of Object.entries(subs)) if (s && s.e && s.k && s.m && !kids[s.m] && !tch[s.m]) out.push({ sid, sub: { endpoint: s.e, keys: s.k }, payload });
    }
  }
  return { out, marks };
}

// عائلة صاحب التطبيق تُعرَف ببصمة رمزها (نفس الحساب في app.js)، فلا يُكتب الرمز في أي مكان
const isDev = (c) => { let h = 5381; for (let i = 0; i < c.length; i++) h = ((h * 33) ^ c.charCodeAt(i)) >>> 0; return h === 1887904206; };

// ملاحظات المستخدمين: hq/fbo في كل عائلة ← hq/fb في عائلة صاحب التطبيق
function feedbackPlan(jobs) {
  const dev = jobs.find((j) => isDev(j.code));
  const moves = [];
  for (const { code, hq } of jobs) {
    for (const [id, x] of Object.entries(hq.fbo || {})) {
      if (!x || !x.t) continue;
      moves.push({ from: code, id, item: { t: String(x.t).slice(0, 1500), by: String(x.by || '').slice(0, 40), fam: String(hq.name || '').slice(0, 40), c: x.c || Date.now(), v: x.v || '' } });
    }
  }
  return { dev, moves };
}

// One run reads a class or school once and reuses it. Any write through wr() forgets the
// cached paths it touches, so data written earlier in the same run is read again fresh.
const memo = new Map();
const forget = (path) => { for (const k of memo.keys()) if (k === path || k.startsWith(path + '/') || path.startsWith(k + '/')) memo.delete(k); };
const cget = (path) => {
  if (!memo.has(path)) memo.set(path, getJson(path).catch((e) => { memo.delete(path); throw e; }));
  return memo.get(path);
};
const wr = (path, method, v) => { forget(path); return dbFetch(DB + path + '.json', { method, body: v === undefined ? undefined : JSON.stringify(v) }).then(async (r) => { await r.text().catch(() => {}); return r.ok; }).catch(() => false); };

async function getJson(path) {
  const r = await dbFetch(DB + path + '.json');
  if (!r.ok) throw new Error('read ' + r.status);
  return r.json();
}

function push(sub, options) {
  const u=new URL(sub.endpoint)
  if(u.protocol!=='https:' || u.port || u.username || u.password || !/^(?:fcm\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com)$/.test(u.hostname))throw Error('Invalid push endpoint')
  return webpush.sendNotification(sub,JSON.stringify({title:'حقيبتي',body:'لديك مستجدات. افتح حقيبتي للاطلاع عليها.',tag:'hq-update',url:'https://tiloucloud.github.io/haqibati/'}),options)
}
async function main() {
  if (!process.env.DATA_FILE && DB !== 'https://haqibati-786c5-default-rtdb.europe-west1.firebasedatabase.app') throw Error('Unexpected database')
  const now = Date.now();
  if (!DRY && (!PRIV || !PUB)) throw Error("Missing web push configuration");
  let jobs = [];
  if (process.env.DATA_FILE) {
    const d = JSON.parse(fs.readFileSync(process.env.DATA_FILE, 'utf8'));
    jobs = [{ code: 'file', hq: d.hq || {}, members: d.members || {} }];
  } else {
    if (!DB) throw new Error('DB is required');
    TOKEN=await login();
    const r = await dbFetch(DB + '/pidx.json?shallow=true');
    if (!r.ok) throw Error('Family index read failed: ' + r.status);
    const codes = Object.keys((await r.json()) || {}).filter((c) => /^[A-Za-z0-9_-]{12,64}$/.test(c));
    const receiveFeedback=codes.some(isDev);
    for (const c of codes) {
      try {
        const hq = await readFamily(c,'items msgs cls kids tch mem subs cfg cnt own'+(receiveFeedback?' fbo name':''),getJson);
        if (!hq || (!hq.items && !hq.msgs && !hq.fbo && !isDev(c) && !hq.cls)) continue;
        const members = (await getJson('/k/' + c + '/members')) || {};
        hq.subs=Object.fromEntries(Object.entries(hq.subs||{}).filter(([,s])=>s&&typeof s.device==='string'&&s.device.length>=10))
        jobs.push({ code: c, hq, members });
      } catch (e) { console.log('read failed for one family:', 'request error'); process.exitCode=1; }
    }
  }
  const classes = {}, annBy = {};
  if (!process.env.DATA_FILE && DB && TOKEN) {
    const apply = async (p) => {
      if (DRY) { for (const f of p.copies || []) if(!await getJson(f.from)) throw Error('Unavailable source'); return; }
      for (const f of p.copies || []) { const v = await getJson(f.from).catch(() => null); if (v) await wr(f.to, 'PUT', v); }
      for (const [path, v] of p.puts) await wr(path, 'PUT', v);
      for (const path of p.dels) {
        if (/^\/(?:c\/[A-Z0-9]{6}\/(?:items|f)|sch\/[A-Z0-9]{6}\/(?:ann|cls))\/[\w-]+$/.test(path)) await wr(path, 'DELETE')
      }
    };
    const list = async (idx, re) => { const rt = await dbFetch(DB + '/' + idx + '.json?shallow=true'); return rt.ok ? Object.keys((await rt.json()) || {}).filter((x) => re.test(x)) : []; };
    try {
      // 1) المدارس: درج المدير ← sch/<رمز>
      const schools = {};
      for (const sec of await list('sidx', /^[A-Za-z0-9_-]{20,64}$/)) {
        try {
          const d = { meta: await getJson('/sd/' + sec + '/meta'), ann: await getJson('/sd/' + sec + '/ann'), rm: await getJson('/sd/' + sec + '/rm') };
          const sc = String((d.meta && d.meta.sc) || '');
          if (!CC_RE.test(sc)) continue;
          const s0 = { own: await cget('/sch/' + sc + '/own'), meta: await cget('/sch/' + sc + '/meta'), ann: (await cget('/sch/' + sc + '/ann')) || {} };
          const p = schoolPlan(sec, d, s0, now);
          if (p.skip) { console.log('school drawer skipped:', p.skip); continue; }
          schools[sc] = { rm: p.rm, cls: (await cget('/sch/' + sc + '/cls').catch(() => null)) || {} };
          console.log(`school: puts=${p.puts.length} dels=${p.dels.length}`);
          await apply(p);
        } catch (e) { console.log('school drawer failed:', 'request error'); process.exitCode=1; }
      }
      // 2) الأقسام: درج الأستاذ (وزملائه) ← c/<رمز>
      const drawers = [], invMap = {};
      for (const sec of await list('tidx', /^[A-Za-z0-9_-]{20,64}$/)) {
        try {
          const d = { meta: await getJson('/t/' + sec + '/meta'), items: await getJson('/t/' + sec + '/items') };
          const cc = String((d.meta && d.meta.cc) || '');
          if (!CC_RE.test(cc)) continue;
          drawers.push({ sec, d, cc });
          const own = await cget('/c/' + cc + '/own');
          if (!d.meta.co && (!own || own === sha(sec)) && CC_RE.test(String(d.meta.inv || ''))) invMap[cc] = d.meta.inv;
        } catch (e) { console.log('teacher drawer failed:', 'request error'); process.exitCode=1; }
      }
      for (const { sec, d, cc } of drawers) {
        try {
          const fl = await dbFetch(DB + '/c/' + cc + '/f.json?shallow=true').then((x) => x.json()).catch(() => null);
          const c = { own: await cget('/c/' + cc + '/own'), inv: invMap[cc] || '', co: await cget('/c/' + cc + '/co'), meta: await cget('/c/' + cc + '/meta'), items: (await cget('/c/' + cc + '/items')) || {}, files: new Set(Object.keys(fl || {})) };
          const p = relayPlan(sec, d, c, now, schools);
          if (p.skip) { console.log('teacher drawer skipped:', p.skip); continue; }
          console.log(`class: puts=${p.puts.length} copies=${p.copies.length} dels=${p.dels.length}`);
          await apply(p);
        } catch (e) { console.log('teacher drawer failed:', 'request error'); process.exitCode=1; }
      }
      // 3) ما تحتاجه العائلات للإشعارات
      const want = new Set(); for (const j of jobs) for (const cc of Object.keys(j.hq.cls || {})) if (CC_RE.test(cc)) want.add(cc);
      for (const cc of want) {
        classes[cc] = { meta: await cget('/c/' + cc + '/meta').catch(() => null), items: (await cget('/c/' + cc + '/items').catch(() => null)) || {} };
        const sc = classes[cc].meta && classes[cc].meta.sc;
        if (sc && CC_RE.test(sc) && !annBy[sc]) annBy[sc] = (await cget('/sch/' + sc + '/ann').catch(() => null)) || {};
      }
    } catch (e) { console.log('class relay failed:', 'request error'); process.exitCode=1; }
  }
  if (!DRY) { if (!PRIV || !PUB) throw new Error('VAPID keys are required'); webpush.setVapidDetails(SITE, PUB, PRIV); }
  let sent = 0, gone = 0, failed = 0, deleted = 0;
  for (const { code, hq, members } of jobs) {
    const { out, marks, dels } = plan(hq, members, now);
    const cp = clsPlan(hq, members, classes, now);
    out.push(...cp.out); marks.push(...cp.marks);
    const ap = annPlan(hq, classes, annBy, now);
    out.push(...ap.out); marks.push(...ap.marks);
    
    if (DRY) continue;
    for (const o of out) {
      try { await push(o.sub, { TTL: 6 * 3600, urgency: 'high' }); sent++; }
      catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) { gone++; await dbFetch(DB + '/k/' + code + '/hq/subs/' + o.sid + '.json', { method: 'DELETE' }).catch(() => {}); }
        else { failed++; console.log('send failed', e.statusCode || 'delivery error'); }
      }
    }
    for (const [p, v] of marks) await dbFetch(DB + '/k/' + code + p + '.json', { method: 'PUT', body: JSON.stringify(v) }).catch(() => {});
    // Source documents and family files are retained.
  }
  const { dev, moves } = feedbackPlan(jobs);
  if (moves.length) {
    
    if (dev && !DRY) {
      for (const m of moves) {
        const ok = await dbFetch(DB + '/k/' + dev.code + '/hq/fb/' + m.id + '.json', { method: 'PUT', body: JSON.stringify(m.item) }).then((r) => r.ok).catch(() => false);
        if (ok) await dbFetch(DB + '/k/' + m.from + '/hq/fbo/' + m.id + '.json', { method: 'DELETE' }).catch(() => {});
      }
      const owner = dev.hq.own, subs = dev.hq.subs || {};
      for (const [sid, s] of Object.entries(subs)) {
        if (!s || !s.e || !s.k || (owner && s.m !== owner)) continue;
        const one = moves[0].item;
        const payload = { title: '📮 ' + (moves.length === 1 ? 'ملاحظة جديدة' : moves.length + ' ملاحظات جديدة') + ' في حقيبتي', body: (one.by ? one.by + ': ' : '') + one.t.slice(0, 120), tag: 'hq-fb', url: '/haqibati/#fam' };
        try { await push({ endpoint: s.e, keys: s.k }, { TTL: 24 * 3600 }); sent++; } catch (e) { failed++; }
      }
    }
  }
  console.log(DRY?'Dry run complete':'Delivery job complete'); if(failed)process.exitCode=1;
}

if (require.main === module) main().catch((e) => { console.error('Haqibati job failed'); process.exit(1); });
module.exports = { plan, feedbackPlan, isDev, relayPlan, schoolPlan, clsPlan, annPlan };
