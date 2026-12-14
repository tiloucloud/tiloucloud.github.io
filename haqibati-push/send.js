// «حقيبتي»: runs every few minutes in GitHub Actions.
// 1) Notifies the kids' devices of new lessons, homework and family messages.
// 2) Notifies the adults when a kid finishes a lesson or says thanks.
// 3) Deletes lessons, their files and messages older than 40 days.
const fs = require('fs');
const crypto = require('crypto');
const webpush = require('web-push');

const DB = (process.env.DB || '').replace(/\/+$/, '');
const PRIV = process.env.VAPID_PRIVATE || '';
const PUB = process.env.VAPID_PUBLIC || '';
const SECRET = process.env.DB_SECRET || '';
const SITE = process.env.SITE || 'https://tiloucloud.github.io/haqibati/';
const DRY = process.env.DRY_RUN === '1';
const LATE = 6 * 3600e3;          // don't notify about things older than 6 hours (e.g. after an outage)
const KEEP = 40 * 86400e3;        // lessons are kept 40 days

const fileIds = (fs) => { const o = []; for (const f of fs || []) { if (f && f.id) o.push(f.id); if (f && f.a) o.push(f.a); if (f && f.bg) o.push(f.bg); } return o; };
const kindText = (fs) => (fs || []).some((f) => f.k === 'brd') ? '🎬 شرح بالكتابة والصوت' : (fs || []).some((f) => f.k === 'aud') ? '🎤 تسجيل صوتي' : '✏️ كتابة باليد';
const auth = () => (SECRET ? '?auth=' + encodeURIComponent(SECRET) : '');
const KLB = (mt) => (/^image\//.test(mt) ? 'صورة' : mt === 'application/pdf' ? 'PDF' : /^audio\//.test(mt) ? 'تسجيل صوتي' : /^video\//.test(mt) ? 'فيديو' : 'ملف');
function title(x) {
  if (x.t) return x.t;
  const l = String(x.txt || '').split('\n')[0].trim();
  if (l) return l.slice(0, 70);
  const f = x.f && x.f[0];
  return f ? KLB(f.mt) + (x.ty === 'h' ? ' الواجب' : ' الدرس') : (x.ty === 'h' ? 'واجب' : 'درس');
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
        send(new Set(to), { title: head + ' · ' + (x.s || ''), body: title(x) + '\n' + (x.src === 't' ? 'من الأستاذ، أرسله ' : 'من ') + nm(x.by), tag: 'hq-' + id, url: SITE + '#o=' + id });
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
const jsonEq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const cut = (v, n) => String(v == null ? '' : v).slice(0, n);
// d: {meta, items}  c: {own, inv (سرّي يعرفه الخادم فقط، من درج صاحب القسم), co, meta, items, files:Set}  schools: {رمز: {rm:{cc:true}}} للمدارس الموثّقة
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
    if (okSc) r.puts.push(['/sch/' + okSc + '/cls/' + cc, { cn: m2.cn, tn }]);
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
    if (items[id] && items[id].c && now - items[id].c <= KEEP) continue;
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
    if (now - x.c > KEEP) { r.dels.push('/sd/' + secret + '/ann/' + id); continue; }
    const y = { t: cut(x.t, 80), txt: cut(x.txt, 1500), c: x.c };
    if (!jsonEq(have[id] || null, y)) r.puts.push([P + '/ann/' + id, y]);
  }
  for (const id of Object.keys(have)) if (!ann[id] || now - (ann[id].c || 0) > KEEP) r.dels.push(P + '/ann/' + id);
  return r;
}
// إشعار التلميذ بدرس جديد من أستاذ قسمه: classes = {رمز: {meta, items}}
function clsPlan(hq, members, classes, now) {
  const out = [], marks = [];
  const subs = hq.subs || {}, cnt = hq.cnt || {};
  for (const [cc, l] of Object.entries(hq.cls || {})) {
    if (!l || !l.kid || !CC_RE.test(cc) || !classes[cc]) continue;
    const meta = classes[cc].meta || {};
    for (const [id, x] of Object.entries(classes[cc].items || {})) {
      if (!x || !x.c || (cnt[cc] && cnt[cc][id])) continue;
      marks.push(['/hq/cnt/' + cc + '/' + id, 1]);
      if (now - x.c >= LATE) continue;
      const payload = { title: (x.ty === 'h' ? '📝 واجب جديد' : '📚 درس جديد') + ' · ' + (x.s || ''), body: title(x) + '\n' + 'من ' + (x.tn || meta.tn || 'الأستاذ'), tag: 'hq-c-' + cc + id, url: SITE + '#o=c~' + cc + '~' + id };
      for (const [sid, s] of Object.entries(subs)) if (s && s.e && s.k && s.m === l.kid) out.push({ sid, sub: { endpoint: s.e, keys: s.k }, payload });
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

const wr = (path, method, v) => fetch(DB + path + '.json' + auth(), { method, body: v === undefined ? undefined : JSON.stringify(v) }).then(async (r) => { await r.text().catch(() => {}); return r.ok; }).catch(() => false);

async function getJson(path) {
  const r = await fetch(DB + path + '.json' + auth());
  if (!r.ok) throw new Error('read ' + r.status);
  return r.json();
}

async function main() {
  const now = Date.now();
  let jobs = [];
  if (process.env.DATA_FILE) {
    const d = JSON.parse(fs.readFileSync(process.env.DATA_FILE, 'utf8'));
    jobs = [{ code: 'file', hq: d.hq || {}, members: d.members || {} }];
  } else {
    if (!DB) throw new Error('DB is required');
    if (!SECRET) { console.log('DB_SECRET is not set'); return; }
    const r = await fetch(DB + '/pidx.json?shallow=true&auth=' + encodeURIComponent(SECRET));
    if (!r.ok) { console.log('could not list families:', r.status); return; }
    const codes = Object.keys((await r.json()) || {}).filter((c) => /^[A-Za-z0-9_-]{12,64}$/.test(c));
    for (const c of codes) {
      try {
        const hq = await getJson('/k/' + c + '/hq');
        if (!hq || (!hq.items && !hq.msgs && !hq.fbo && !hq.fb && !hq.cls)) continue;
        const members = (await getJson('/k/' + c + '/members')) || {};
        jobs.push({ code: c, hq, members });
      } catch (e) { console.log('read failed for one family:', e.message); }
    }
  }
  if (process.env.DBG && SECRET) { try { const rr = await fetch(DB + '/.settings/rules.json?auth=' + encodeURIComponent(SECRET)); const txt = await rr.text(); const clean = txt.replace(/\/\/[^\n]*/g, ''); let j; try { j = JSON.parse(clean); } catch (e) { console.log('DBG rules parse fail', rr.status, txt.length); } if (j) { const R = j.rules || {}; for (const k of ['t', 'tidx', 'c', 'sch', 'sd', 'sidx']) console.log('DBG rule ' + k + ' = ' + JSON.stringify(R[k])); } } catch (e) { console.log('DBG rules err', e.message); } }
  if (process.env.DBG && SECRET) { try {
    const sh = async (x) => { const r = await fetch(DB + x + '.json?shallow=true&auth=' + encodeURIComponent(SECRET)); return r.ok ? (await r.json()) || {} : {}; };
    const T = await sh('/t'), TI = await sh('/tidx');
    console.log('DBG drawers total=' + Object.keys(T).length + ' tidx=' + Object.keys(TI).length);
    for (const sec of Object.keys(T)) {
      const kids = Object.keys(await sh('/t/' + sec));
      const m = await getJson('/t/' + sec + '/meta').catch(() => null);
      const it = await getJson('/t/' + sec + '/items').catch(() => null);
      const hq = Object.keys(await sh('/t/' + sec + '/hqf'));
      console.log('DBG drawer#' + sha(sec).slice(0, 6) + ' len=' + sec.length + ' inTidx=' + !!TI[sec] + ' children=' + kids.join(',') + ' cc=' + ((m && m.cc) || '') + ' metaKeys=' + Object.keys(m || {}).join(',') + ' items=' + JSON.stringify(Object.entries(it || {}).map(([k, v]) => new Date((v && v.c) || 0).toISOString() + '[' + Object.keys(v || {}).join(',') + ']')) + ' hqf=' + hq.length);
    }
  } catch (e) { console.log('DBG drawers err', e.message); } }
  const classes = {}, annBy = {};
  if (!process.env.DATA_FILE && DB && SECRET) {
    const qs = '?auth=' + encodeURIComponent(SECRET);
    const apply = async (p) => {
      if (DRY) return;
      for (const f of p.copies || []) { const v = await getJson(f.from).catch(() => null); if (v) await wr(f.to, 'PUT', v); }
      for (const [path, v] of p.puts) await wr(path, 'PUT', v);
      for (const path of p.dels) await wr(path, 'DELETE');
    };
    const list = async (idx, re) => { const rt = await fetch(DB + '/' + idx + '.json?shallow=true&auth=' + encodeURIComponent(SECRET)); return rt.ok ? Object.keys((await rt.json()) || {}).filter((x) => re.test(x)) : []; };
    try {
      // 1) المدارس: درج المدير ← sch/<رمز>
      const schools = {};
      for (const sec of await list('sidx', /^[A-Za-z0-9_-]{20,64}$/)) {
        try {
          const d = { meta: await getJson('/sd/' + sec + '/meta'), ann: await getJson('/sd/' + sec + '/ann'), rm: await getJson('/sd/' + sec + '/rm') };
          const sc = String((d.meta && d.meta.sc) || '');
          if (!CC_RE.test(sc)) continue;
          const s0 = { own: await getJson('/sch/' + sc + '/own'), meta: await getJson('/sch/' + sc + '/meta'), ann: (await getJson('/sch/' + sc + '/ann')) || {} };
          const p = schoolPlan(sec, d, s0, now);
          if (p.skip) { console.log('school drawer skipped:', p.skip); continue; }
          schools[sc] = { rm: p.rm };
          console.log(`school ${sc}: puts=${p.puts.length} dels=${p.dels.length}`);
          await apply(p);
        } catch (e) { console.log('school drawer failed:', e.message); }
      }
      // 2) الأقسام: درج الأستاذ (وزملائه) ← c/<رمز>
      const drawers = [], invMap = {};
      for (const sec of await list('tidx', /^[A-Za-z0-9_-]{20,64}$/)) {
        try {
          const d = { meta: await getJson('/t/' + sec + '/meta'), items: await getJson('/t/' + sec + '/items') };
          const cc = String((d.meta && d.meta.cc) || '');
          if (process.env.DBG) console.log('DBG tidx entry cc='+cc+' metaKeys='+Object.keys(d.meta||{}).join(',')+' items='+Object.keys(d.items||{}).length);
          if (!CC_RE.test(cc)) continue;
          drawers.push({ sec, d, cc });
          const own = await getJson('/c/' + cc + '/own');
          if (!d.meta.co && (!own || own === sha(sec)) && CC_RE.test(String(d.meta.inv || ''))) invMap[cc] = d.meta.inv;
        } catch (e) { console.log('teacher drawer failed:', e.message); }
      }
      for (const { sec, d, cc } of drawers) {
        try {
          const fl = await fetch(DB + '/c/' + cc + '/f.json?shallow=true&auth=' + encodeURIComponent(SECRET)).then((x) => x.json()).catch(() => null);
          const c = { own: await getJson('/c/' + cc + '/own'), inv: invMap[cc] || '', co: await getJson('/c/' + cc + '/co'), meta: await getJson('/c/' + cc + '/meta'), items: (await getJson('/c/' + cc + '/items')) || {}, files: new Set(Object.keys(fl || {})) };
          const p = relayPlan(sec, d, c, now, schools);
          if (process.env.DBG) { const ks=(o)=>Object.entries(o||{}).map(([k,v])=>k+'@'+new Date((v&&v.c)||0).toISOString()+'['+Object.keys(v||{}).join(',')+']'+(v&&v.o?'o':'')); console.log('DBG drawer cc='+cc+' co='+(!!d.meta.co)+' sc='+(d.meta.sc||'')+' hasInv='+!!d.meta.inv+' drawerItems='+JSON.stringify(ks(d.items))+' classItems='+JSON.stringify(ks(c.items))+' own='+!!c.own+' skip='+p.skip+' puts='+JSON.stringify(p.puts.map(x=>x[0]))+' dels='+p.dels.filter(x=>!x.startsWith('/t/')).length); }
          if (p.skip) { console.log('teacher drawer skipped:', p.skip); continue; }
          console.log(`class ${cc}: puts=${p.puts.length} copies=${p.copies.length} dels=${p.dels.length}`);
          await apply(p);
        } catch (e) { console.log('teacher drawer failed:', e.message); }
      }
      // 3) ما تحتاجه العائلات للإشعارات
      const want = new Set(); for (const j of jobs) for (const cc of Object.keys(j.hq.cls || {})) if (CC_RE.test(cc)) want.add(cc);
      for (const cc of want) {
        classes[cc] = { meta: await getJson('/c/' + cc + '/meta').catch(() => null), items: (await getJson('/c/' + cc + '/items').catch(() => null)) || {} };
        const sc = classes[cc].meta && classes[cc].meta.sc;
        if (sc && CC_RE.test(sc) && !annBy[sc]) annBy[sc] = (await getJson('/sch/' + sc + '/ann').catch(() => null)) || {};
      }
    } catch (e) { console.log('class relay failed:', e.message); }
  }
  if (!DRY) { if (!PRIV || !PUB) throw new Error('VAPID keys are required'); webpush.setVapidDetails(SITE, PUB, PRIV); }
  let sent = 0, gone = 0, failed = 0, deleted = 0;
  for (const { code, hq, members } of jobs) {
    if (process.env.DBG) console.log('DBG family cls='+JSON.stringify(Object.fromEntries(Object.entries(hq.cls||{}).map(([cc,l])=>[cc,{kid:!!(l&&l.kid),kidIsKid:!!(l&&l.kid&&hq.kids&&hq.kids[l.kid]),subsForKid:Object.values(hq.subs||{}).filter(s=>s&&l&&s.m===l.kid).length,cnt:Object.keys((hq.cnt||{})[cc]||{}),clsItems:classes[cc]?Object.keys(classes[cc].items||{}):null,sc:classes[cc]&&classes[cc].meta&&classes[cc].meta.sc||''}]))));
    const { out, marks, dels } = plan(hq, members, now);
    const cp = clsPlan(hq, members, classes, now);
    out.push(...cp.out); marks.push(...cp.marks);
    const ap = annPlan(hq, classes, annBy, now);
    out.push(...ap.out); marks.push(...ap.marks);
    console.log(`family: to_send=${out.length} marks=${marks.length} deletes=${dels.length}`);
    if (DRY) { for (const o of out) console.log('---', o.payload.title + ' | ' + o.payload.body.replace(/\n/g, ' / ')); for (const d of dels) console.log('del', d.split('/').slice(0, 3).join('/')); continue; }
    for (const o of out) {
      try { await webpush.sendNotification(o.sub, JSON.stringify(o.payload), { TTL: 6 * 3600, urgency: 'high' }); sent++; }
      catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) { gone++; await fetch(DB + '/k/' + code + '/hq/subs/' + o.sid + '.json' + auth(), { method: 'DELETE' }).catch(() => {}); }
        else { failed++; console.log('send failed', e.statusCode || e.message); }
      }
    }
    for (const [p, v] of marks) await fetch(DB + '/k/' + code + p + '.json' + auth(), { method: 'PUT', body: JSON.stringify(v) }).catch(() => {});
    for (const p of dels) { await fetch(DB + '/k/' + code + p + '.json' + auth(), { method: 'DELETE' }).catch(() => {}); deleted++; }
  }
  const { dev, moves } = feedbackPlan(jobs);
  if (moves.length) {
    console.log(`feedback: ${moves.length} new, dev family ${dev ? 'found' : 'NOT found'}`);
    if (dev && !DRY) {
      for (const m of moves) {
        const ok = await fetch(DB + '/k/' + dev.code + '/hq/fb/' + m.id + '.json' + auth(), { method: 'PUT', body: JSON.stringify(m.item) }).then((r) => r.ok).catch(() => false);
        if (ok) await fetch(DB + '/k/' + m.from + '/hq/fbo/' + m.id + '.json' + auth(), { method: 'DELETE' }).catch(() => {});
      }
      const owner = dev.hq.own, subs = dev.hq.subs || {};
      for (const [sid, s] of Object.entries(subs)) {
        if (!s || !s.e || !s.k || (owner && s.m !== owner)) continue;
        const one = moves[0].item;
        const payload = { title: '📮 ' + (moves.length === 1 ? 'ملاحظة جديدة' : moves.length + ' ملاحظات جديدة') + ' في حقيبتي', body: (one.by ? one.by + ': ' : '') + one.t.slice(0, 120), tag: 'hq-fb', url: '/haqibati/#fam' };
        try { await webpush.sendNotification({ endpoint: s.e, keys: s.k }, JSON.stringify(payload), { TTL: 24 * 3600 }); sent++; } catch (e) { failed++; }
      }
    }
  }
  console.log(`families=${jobs.length} sent=${sent} removed_expired_subs=${gone} failed=${failed} deleted=${deleted}`);
}

if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { plan, feedbackPlan, isDev, relayPlan, schoolPlan, clsPlan, annPlan };
