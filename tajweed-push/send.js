// Sends the daily «تجويد العائلة» reminder of the next lesson.
// Runs once a day in GitHub Actions. A reminder goes only to a phone that turned it on and has not studied in the last 18 hours.
// After 30 days without studying, the phone gets no more reminders until the learner opens the app again.
const fs = require('fs');
const webpush = require('web-push');

const DB = (process.env.DB || '').replace(/\/+$/, '');
const PRIV = process.env.VAPID_PRIVATE || '';
const PUB = process.env.VAPID_PUBLIC || '';
const SITE = process.env.SITE || 'https://tiloucloud.github.io/tajweed/';
const DRY = process.env.DRY_RUN === '1';
const H = 3600e3;

const TIPS = [
  'صفحة واحدة اليوم تكفي، وتلاوتك تتحسّن خطوة بعد خطوة.',
  'خمس دقائق مع درس التجويد، ثم سجّل تلاوتك واسمع التصحيح.',
  '«خيركم من تعلّم القرآن وعلّمه» (البخاري)',
  '﴿وَرَتِّلِ الْقُرْءَانَ تَرْتِيلًا﴾',
  '«أحبّ الأعمال إلى الله أدومها وإن قلّ» (متفق عليه)',
];

function message(s, now) {
  const at = +s.at || +s.t || 0;
  const idle = now - at;
  if (idle < 18 * H) return null;            // studied today
  if (idle > 30 * 24 * H) return null;       // inactive for a month: stop
  const next = String(s.n || '').slice(0, 120);
  const days = Math.floor(idle / (24 * H));
  const tip = TIPS[(Math.floor(now / (24 * H)) + (s.e || '').length) % TIPS.length];
  if (days >= 3) return { title: 'اشتقنا إلى تلاوتك', body: (next ? 'درسك القادم: ' + next + '.\n' : '') + 'عُد اليوم ولو لصفحة واحدة.', tag: 'tajweed', url: './' };
  return { title: 'درس التجويد اليوم', body: (next ? 'درسك القادم: ' + next + '.\n' : '') + tip, tag: 'tajweed', url: './' };
}

async function listCodes() {
  const SECRET = process.env.DB_SECRET || '';
  if (!SECRET) { console.log('DB_SECRET is not set'); return []; }
  const r = await fetch(DB + '/pidx.json?shallow=true&auth=' + encodeURIComponent(SECRET));
  if (!r.ok) { console.log('could not list registered codes:', r.status); return []; }
  return Object.keys((await r.json()) || {}).filter((c) => /^[A-Za-z0-9_-]{12,64}$/.test(c));
}

async function main() {
  const now = Date.now();
  let jobs = [];
  if (process.env.DATA_FILE) jobs = [{ code: 'file', subs: JSON.parse(fs.readFileSync(process.env.DATA_FILE, 'utf8')) }];
  else {
    if (!DB) throw new Error('DB is required');
    for (const c of await listCodes()) {
      const r = await fetch(DB + '/k/' + c + '/tj/subs.json');
      if (!r.ok) { console.log('read failed for one code:', r.status); continue; }
      const subs = (await r.json()) || null;
      if (subs) jobs.push({ code: c, subs });
    }
  }
  if (!DRY) { if (!PRIV || !PUB) throw new Error('VAPID keys are required'); webpush.setVapidDetails(SITE, PUB, PRIV); }
  let sent = 0, gone = 0, failed = 0, skipped = 0;
  for (const { code, subs } of jobs) {
    for (const [id, s] of Object.entries(subs)) {
      if (!s || !s.e || !s.k) continue;
      const p = message(s, now);
      if (!p) { skipped++; continue; }
      if (DRY) { console.log('---', id, '\n' + p.title + '\n' + p.body); continue; }
      try { await webpush.sendNotification({ endpoint: s.e, keys: s.k }, JSON.stringify(p), { TTL: 6 * 3600 }); sent++; }
      catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) { gone++; await fetch(DB + '/k/' + code + '/tj/subs/' + id + '.json', { method: 'DELETE' }).catch(() => {}); }
        else { failed++; console.log('send failed', id, e.statusCode || e.message); }
      }
    }
  }
  console.log(`codes=${jobs.length} sent=${sent} skipped=${skipped} removed_expired=${gone} failed=${failed}`);
}

if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { message };
