// Sends the family's morning and evening Quran notifications.
// Runs on a schedule in GitHub Actions. Reads the khatma from Firebase, picks
// the day's message, and pushes it to every phone that turned notifications on.
const fs = require('fs');
const path = require('path');
const webpush = require('web-push');

const DB = (process.env.DB || '').replace(/\/+$/, '');
const CODE = process.env.KHATMA_CODE || '';
const PRIV = process.env.VAPID_PRIVATE || '';
const PUB = process.env.VAPID_PUBLIC || '';
const SITE = process.env.SITE || 'https://tiloucloud.github.io/khatma/';
const DRY = process.env.DRY_RUN === '1';
const LAST = 604;

function slotNow() {
  const s = (process.env.SLOT || '').trim();
  if (s === 'am' || s === 'pm' || s === 'kahf' || s === 'night' || s === 'fs' || s === 'fast') return s;
  return 'auto';
}
function dayNo(k, now) {
  const [y, m, d] = k.start.split('-').map(Number);
  const start = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((today - start) / 864e5) + 1;
}
const pages = (n) => n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : n <= 10 ? n + ' صفحات' : n + ' صفحة';

function fill(t, ctx) {
  return t.replace(/\{k\}/g, ctx.k).replace(/\{d\}/g, ctx.d).replace(/\{p\}/g, ctx.p).replace(/\{day\}/g, ctx.day)
    .replace(/\{left\}/g, ctx.left).replace(/\{fam\}/g, ctx.fam).replace(/:?\n?\{link\}/g, '').replace(/\n\n\n+/g, '\n\n').trim();
}
function finish(t) { return /[.!؟?»﴾﴿)\]]$/.test(t) ? t : t + '.'; }

// Voluntary fasting (Monday, Thursday, White Days 13-15 of the Hijri month), sent the
// evening before. Same rules as the app's own fasting bar: never in Ramadan, on Eid
// al-Fitr, or on the days of Eid al-Adha and Tashreeq (10-13 Dhu al-Hijja).
function hNum(d, f) {
  try { return +new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', Object.assign({ timeZone: 'UTC' }, f)).format(d).replace(/\D/g, ''); } catch { return 0; }
}
function fastBan(d) {
  const m = hNum(d, { month: 'numeric' }), dd = hNum(d, { day: 'numeric' });
  return m === 9 || (m === 10 && dd === 1) || (m === 12 && dd >= 10 && dd <= 13);
}
function fastWhat(d) {
  if (fastBan(d)) return null;
  const wd = d.getUTCDay(), hd = hNum(d, { day: 'numeric' }), a = [];
  const mt = wd === 1 || wd === 4, white = hd >= 13 && hd <= 15;
  if (mt) a.push(wd === 1 ? 'الاثنين' : 'الخميس');
  if (white) a.push('من الأيام البيض');
  return a.length ? { what: a.join('، و'), mt, white } : null;
}
const tomorrow = (now) => new Date(now.getTime() + 864e5);
function buildFast(data, msgs, now) {
  const f = fastWhat(tomorrow(now)), sn = msgs.sunan.fast, subs = data.subs || {}, out = [];
  if (!f) return { dn: 0, out };
  const title = sn.title.replace('{what}', f.what);
  const body = [f.mt ? sn.mt : '', f.white ? sn.white : '', sn.end].filter(Boolean).join('\n');
  for (const [id, s] of Object.entries(subs)) {
    if (!s || !s.e || !s.k) continue;
    out.push({ id, sub: { endpoint: s.e, keys: s.k }, payload: { title, body, tag: 'khatma-fast', url: SITE } });
  }
  return { dn: 0, out };
}

// Sunnah reminders (Kahf on Friday, Mulk and Waqi'a every night) go to every
// subscribed phone, whatever the khatma's day or the member's progress.
function buildSunan(data, msgs, slot, now) {
  const sn = msgs.sunan[slot], subs = data.subs || {};
  const n = Math.floor(now.getTime() / 864e5);
  let body = sn.f[n % sn.f.length] + '\n' + sn.end;
  if (slot === 'night' && now.getUTCDay() === 4) body += '\n' + sn.thu;
  const out = [];
  for (const [id, s] of Object.entries(subs)) {
    if (!s || !s.e || !s.k) continue;
    out.push({ id, sub: { endpoint: s.e, keys: s.k }, payload: { title: sn.title, body, tag: 'khatma-' + slot, url: SITE } });
  }
  return { dn: data.khatma ? dayNo(data.khatma, now) : 0, out };
}

// Focus sessions shared in the family council since the last run: tell the
// rest of the family, and tell a session's author about new comments on it.
const mins = (n) => n === 1 ? 'دقيقة واحدة' : n === 2 ? 'دقيقتان' : n <= 10 ? n + ' دقائق' : n + ' دقيقة';
function buildFs(data, since, now) {
  const members = data.members || {}, subs = data.subs || {}, fsd = data.fs || {};
  const name = (id) => (members[id] && members[id].name) || 'أحد أفراد العائلة';
  const fresh = (t) => +t > since && +t <= now.getTime() && now.getTime() - t < 12 * 3600e3;
  const sess = [], com = [];
  for (const [id, x] of Object.entries(fsd)) {
    if (!x || !x.m) continue;
    if (fresh(x.at)) sess.push(x);
    for (const c of Object.values(x.c || {})) if (c && c.m && c.x && c.m !== x.m && fresh(c.at)) com.push({ to: x.m, c });
  }
  const out = [];
  for (const [id, s] of Object.entries(subs)) {
    if (!s || !s.e || !s.k) continue;
    const mine = sess.filter((x) => x.m !== s.m);
    const cs = com.filter((z) => z.to === s.m && z.c.m !== s.m);
    let title, body;
    if (mine.length) {
      const who = [...new Set(mine.map((x) => name(x.m)))];
      const tot = mine.reduce((t, x) => t + (+x.min || 0), 0);
      title = '🌿 ' + (who.length === 1 ? who[0] : who.slice(0, -1).join('، ') + ' و' + who[who.length - 1]) + ' في مجلس العائلة';
      const q = mine.find((x) => x.x);
      body = (mine.length === 1 ? 'جلسة تركيز مع القرآن: ' : 'جلسات تركيز مع القرآن: ') + mins(tot) + '.' +
        (q ? '\n«' + String(q.x).slice(0, 90) + (String(q.x).length > 90 ? '…' : '') + '»' : '') + '\nشجّعوا بعضكم بـ«تقبّل الله» وشاركوا في النقاش.'
      if (cs.length) body += '\n💬 وعلى جلستك تعليق جديد من ' + [...new Set(cs.map((z) => name(z.c.m)))].join('، ') + '.';
    } else if (cs.length) {
      const who = [...new Set(cs.map((z) => name(z.c.m)))];
      title = '💬 تعليق جديد على جلستك';
      body = who.join('، ') + ': «' + String(cs[cs.length - 1].c.x).slice(0, 90) + '»';
    } else continue;
    out.push({ id, sub: { endpoint: s.e, keys: s.k }, payload: { title, body, tag: 'khatma-fs', url: SITE } });
  }
  return out;
}

// A different verse or hadith each day, and not the same one for everyone in the family.
function pick(list, dn, id) {
  let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return list[(dn + h) % list.length];
}
// Personal reminder at the time each person chose for their wird ("وقت وِردي" in the app):
// s.w = minutes after midnight UTC. Sent once a day (s.lw = date), within 45 minutes after
// that time, whether today's portion is read or not, with a verse or hadith.
const hasW = (s) => s && s.w !== undefined && s.w !== null && s.w !== '' && Number.isFinite(+s.w);
function wirdDue(s, now, today) {
  if (!hasW(s) || s.lw === today) return false;
  const m = now.getUTCHours() * 60 + now.getUTCMinutes();
  return ((m - (+s.w)) % 1440 + 1440) % 1440 < 45;
}
function buildWird(data, msgs, now) {
  const k = data.khatma, members = data.members || {}, subs = data.subs || {}, today = now.toISOString().slice(0, 10);
  const days = k.days, dn = dayNo(k, now), out = [];
  if (dn < 1 || dn > days) return { dn, out };
  const target = (x) => Math.min(LAST, Math.ceil(LAST * Math.max(0, x) / days));
  for (const [id, s] of Object.entries(subs)) {
    if (!s || !s.e || !s.k) continue;
    const m = members[s.m] || null, p = m ? (+m.p || 0) : 0;
    if (m && p >= LAST) continue;
    const need = target(dn) - p, name = m ? m.name : '', verse = pick(msgs.wird, dn, id);
    let title, body;
    if (m && need <= 0) {
      title = '🌿 ما شاء الله، أتممت وِرد اليوم';
      body = (name ? 'بارك الله فيك يا ' + name + '، قرأت وِرد اليوم ' + dn + ' من «' + k.name + '».\n' : '') + verse + '\nوإن زدت صفحة فهي خير تقدّمه لغدك.';
    } else {
      title = '📖 حان وقت وِردك' + (name ? ' يا ' + name : '');
      body = (m ? 'بقي لك ' + pages(need) + ' لتُتمّ وِرد اليوم ' + dn + ' من «' + k.name + '».' : 'وِرد اليوم ' + dn + ' من «' + k.name + '» ينتظرك.') + '\n' + verse;
    }
    out.push({ id, sub: { endpoint: s.e, keys: s.k }, payload: { title, body, tag: 'khatma-wird', url: SITE } });
  }
  return { dn, out };
}

function buildMessages(data, msgs, slot, now) {
  if (slot === 'fast') return buildFast(data, msgs, now);
  if (slot === 'wird') return buildWird(data, msgs, now);
  if (slot === 'kahf' || slot === 'night') return buildSunan(data, msgs, slot, now);
  const k = data.khatma, members = data.members || {}, subs = data.subs || {};
  const days = k.days, daily = Math.ceil(LAST / days), dn = dayNo(k, now);
  if (dn < 1 || dn > days) return { dn, out: [] };
  const target = (x) => Math.min(LAST, Math.ceil(LAST * Math.max(0, x) / days));
  const fam = Object.values(members).reduce((t, m) => t + (+m.p || 0), 0);
  const ctx = { k: k.name, d: days, p: daily, day: dn, left: Math.max(0, days - dn), fam };
  const out = [];
  for (const [id, s] of Object.entries(subs)) {
    if (!s || !s.e || !s.k) continue;
    const m = members[s.m] || null;
    const p = m ? (+m.p || 0) : 0;
    if (m && p >= LAST) continue; // finished the khatma: nothing more to remind
    let title, body;
    if (slot === 'am') {
      const t = msgs.daily[(dn - 1) % msgs.daily.length];
      title = 'وِرد اليوم ' + dn + ' · ' + k.name;
      const PR = ['وهل صلّيتم الفجر؟ «الصلاة نور» 🕌', 'حافظوا على الصلوات الخمس في أوقاتها 🕌', 'ابدؤوا يومكم بالصلاة، فهي أحبّ الأعمال إلى الله 🕌'];
      body = finish(fill(t, ctx)) + '\n' + PR[(dn - 1) % PR.length];
    } else {
      if (!m) continue; // evening reminders are personal
      const need = target(dn) - p;
      if (need <= 0) continue; // already read today's portion
      title = 'لم تُتمّ وِرد اليوم بعد';
      body = 'يا ' + m.name + '، بقي لك ' + pages(need) + ' لتُتمّ وِرد اليوم ' + dn + ' من «' + k.name + '».\n' +
        pick(msgs.wird, dn, id) + '\nاقرأها قبل أن تنام، ولا تنسَ صلاة العشاء 🕌';
    }
    out.push({ id, sub: { endpoint: s.e, keys: s.k }, payload: { title, body, tag: 'khatma-' + slot, url: SITE } });
  }
  return { dn, out };
}

// GitHub starts scheduled runs late (often by hours) and skips many, so a run does not
// trust its own cron line. In slot=auto every run sends whatever is due now and was not
// sent yet today (markers under /k/<code>/pn), inside these UTC windows [from, to) in minutes.
const WIN = {
  am: [6 * 60 + 30, 10 * 60 + 30],     // morning message
  kahf: [7 * 60, 13 * 60],             // Friday only
  fast: [17 * 60, 21 * 60],            // fasting tomorrow (only when tomorrow is a fasting day)
  pm: [18 * 60 + 30, 21 * 60],         // evening reminder
  night: [21 * 60, 23 * 60],           // al-Mulk and al-Waqi'a
};
function dueSlots(now, pn) {
  const m = now.getUTCHours() * 60 + now.getUTCMinutes(), today = now.toISOString().slice(0, 10), out = [];
  for (const [slot, [a, b]] of Object.entries(WIN)) {
    if (slot === 'kahf' && now.getUTCDay() !== 5) continue;
    if (slot === 'fast' && !fastWhat(tomorrow(now))) continue;
    if (m >= a && m < b && (pn || {})[slot] !== today) out.push(slot);
  }
  return out;
}
const fsOpen = (now) => now.getUTCHours() >= 7 && now.getUTCHours() < 22;

// Standard local times (minutes after midnight on the phone's own clock). The app sends
// each phone's time zone (s.o = getTimezoneOffset); phones that have not sent it yet are
// taken as Morocco (UTC+1). The wird time can be changed in the app (s.w, minutes UTC).
const DEF = { am: 7 * 60 + 30, kahf: 9 * 60, wird: 17 * 60 + 30, fast: 20 * 60, pm: 21 * 60, night: 22 * 60 + 15 };
const DEF_OFFSET = -60;
function planLocal(subs, now) {
  const groups = new Map();
  for (const [id, s] of Object.entries(subs || {})) {
    if (!s || !s.e || !s.k) continue;
    const o = Number.isFinite(+s.o) && s.o !== null && s.o !== '' ? +s.o : DEF_OFFSET;
    const local = new Date(now.getTime() - o * 60000), lm = local.getUTCHours() * 60 + local.getUTCMinutes();
    const ldate = local.toISOString().slice(0, 10), sent = s.ls || {};
    for (const slot of Object.keys(DEF)) {
      if (slot === 'kahf' && local.getUTCDay() !== 5) continue;
      if (slot === 'fast' && !fastWhat(tomorrow(local))) continue;
      const t = slot === 'wird' && hasW(s) ? ((+s.w - o) % 1440 + 1440) % 1440 : DEF[slot];
      if (((lm - t) % 1440 + 1440) % 1440 >= 45 || sent[slot] === ldate) continue;
      const key = slot + '|' + o;
      if (!groups.has(key)) groups.set(key, { slot, local, subs: {} });
      groups.get(key).subs[id] = s;
    }
  }
  const order = Object.keys(DEF);
  return [...groups.values()].sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot));
}

// Every khatma that turned on notifications registers itself under /pidx.
// That list is private (rules deny reads), so it is read with the database
// secret when one is configured; without it only KHATMA_CODE is served.
async function listCodes() {
  const codes = new Set(CODE ? [CODE] : []);
  const SECRET = process.env.DB_SECRET || '';
  if (SECRET) {
    const r = await fetch(DB + '/pidx.json?shallow=true&auth=' + encodeURIComponent(SECRET));
    if (r.ok) Object.keys((await r.json()) || {}).forEach((c) => codes.add(c));
    else console.log('could not list registered khatmas:', r.status);
  }
  return [...codes].filter((c) => /^[A-Za-z0-9_-]{12,64}$/.test(c));
}

// Never read a whole family here: it may include large attachments from sibling apps.
async function readForSlot(code, slot) {
  const read = async key => {
    const r = await fetch(DB + '/k/' + code + '/' + key + '.json');
    if (!r.ok) throw new Error('read ' + r.status);
    return r.json();
  };
  const khatma = await read('khatma');
  if (!khatma) return null;
  const data = { khatma };
  if (slot === 'fs') {
    data.fs = await read('fs');
    if (!data.fs) return null;
    data.fsn = await read('fsn');
    // The first pass must still initialise the marker.
    if (!+data.fsn) return data;
  }
  data.subs = await read('subs');
  if (data.subs && slot !== 'kahf' && slot !== 'night' && slot !== 'fast') data.members = await read('members');
  return data;
}

const SECRET = process.env.DB_SECRET || '';
const authQ = () => (SECRET ? '?auth=' + encodeURIComponent(SECRET) : '');
const live = () => !DRY && DB && process.env.DATA_FILE == null;

async function readKey(code, key) {
  const r = await fetch(DB + '/k/' + code + '/' + key + '.json');
  if (!r.ok) throw new Error('read ' + r.status);
  return r.json();
}

// What one slot sends to one family. Returns false when nothing was attempted.
async function runSlot(code, data, msgs, slot, now, st, mark) {
  let dn = 0, out;
  if (slot === 'fs') {
    if (!data.fs) return false;
    const since = +data.fsn || 0;
    out = since ? buildFs(data, since, now) : []; // first run only sets the marker, so old sessions are not announced
    if (live()) await fetch(DB + '/k/' + code + '/fsn.json' + authQ(), { method: 'PUT', body: String(now.getTime()) }).catch(() => {});
  } else ({ dn, out } = buildMessages(data, msgs, slot, now));
  if (mark) for (const o of out) o.mark = 'subs/' + o.id + '/ls/' + slot;
  if (!out.length && slot !== 'fs') return false;
  st.fams++;
  console.log(`khatma #${st.fams}: slot=${slot} day=${dn} subscriptions=${Object.keys(data.subs || {}).length} to_send=${out.length}`);
  if (DRY) { for (const o of out) console.log('---', o.id, '\n' + o.payload.title + '\n' + o.payload.body); return true; }
  for (const o of out) {
    if (o.mark && live()) {
      const r = await fetch(DB + '/k/' + code + '/' + o.mark + '.json' + authQ(), { method: 'PUT', body: JSON.stringify(now.toISOString().slice(0, 10)) }).catch(() => null);
      if (!r || !r.ok) { console.log('could not record a reminder as sent; not sending it'); continue; }
    }
    try {
      // high urgency: phones in battery saving (Doze) get it now instead of hours later
      await webpush.sendNotification(o.sub, JSON.stringify(o.payload), { TTL: 4 * 3600, urgency: 'high' });
      st.sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {
        st.gone++;
        if (live()) await fetch(DB + '/k/' + code + '/subs/' + o.id + '.json', { method: 'DELETE' }).catch(() => {});
      } else { st.failed++; console.log('send failed', o.id, e.statusCode || e.message); }
    }
  }
  return true;
}

// Old app versions left records with only a member id (no endpoint) after the sender
// removed an expired subscription. They can never receive anything: tidy them away.
async function dropStubs(code, data) {
  const subs = data.subs || {};
  for (const [id, x] of Object.entries(subs)) {
    if (x && x.e && x.k) continue;
    delete subs[id];
    if (live()) await fetch(DB + '/k/' + code + '/subs/' + id + '.json', { method: 'DELETE' }).catch(() => {});
    console.log('removed an empty subscription record');
  }
}

async function main() {
  const msgs = JSON.parse(fs.readFileSync(path.join(__dirname, 'msgs.json'), 'utf8'));
  const slot = slotNow(), now = process.env.NOW ? new Date(process.env.NOW) : new Date();
  const h = now.getUTCHours();
  const st = { sent: 0, gone: 0, failed: 0, fams: 0 };
  if (slot !== 'auto') {
    const late = { am: h >= 12, pm: h >= 22 || h < 12, kahf: h < 5 || h >= 16, night: h < 19 || h >= 23, fs: h < 7 || h >= 22, fast: h < 16 || h >= 21 }[slot];
    if (!process.env.FORCE && late) {
      console.log(`slot=${slot} started too late (${h}:00 UTC); skipping so nobody is woken up.`); return;
    }
  }
  let jobs;
  if (process.env.DATA_FILE) jobs = [{ code: CODE || 'file', data: JSON.parse(fs.readFileSync(process.env.DATA_FILE, 'utf8')), file: true }];
  else {
    if (!DB) throw new Error('DB is required');
    jobs = (await listCodes()).map((code) => ({ code }));
  }
  if (!DRY) { if (!PRIV || !PUB) throw new Error('VAPID keys are required'); webpush.setVapidDetails(SITE, PUB, PRIV); }
  for (const job of jobs) {
    const { code } = job;
    try {
      if (slot !== 'auto') {
        const data = job.file ? job.data : await readForSlot(code, slot);
        if (data && data.khatma) await runSlot(code, data, msgs, slot, now, st);
        continue;
      }
      // slot=auto: every phone gets each reminder at its own local time (DEF, or the wird
      // time the person chose), once a day, within 45 minutes after that time.
      const data = job.file ? job.data : { khatma: await readKey(code, 'khatma') };
      if (!data.khatma) continue;
      const wantFs = fsOpen(now);
      if (!job.file) {
        if (wantFs) { data.fs = await readKey(code, 'fs'); data.fsn = await readKey(code, 'fsn'); }
        data.subs = await readKey(code, 'subs');
      }
      await dropStubs(code, data);
      const plan = planLocal(data.subs, now);
      if (!plan.length && !wantFs) continue;
      if (!job.file && (plan.length || (wantFs && data.fs))) data.members = await readKey(code, 'members');
      for (const g of plan) await runSlot(code, { ...data, subs: g.subs }, msgs, g.slot, g.local, st, true);
      if (wantFs && data.fs) await runSlot(code, data, msgs, 'fs', now, st);
    } catch {
      console.warn('Skipped a family after a read failure');
      process.exitCode = 1;
    }
  }
  console.log(`slot=${slot} khatmas=${st.fams} sent=${st.sent} removed_expired=${st.gone} failed=${st.failed}`);
}

if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { buildMessages, buildFs, buildWird, fill, dayNo, dueSlots, fastWhat, wirdDue, planLocal, DEF };
