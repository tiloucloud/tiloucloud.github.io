// Run with node --test haqibati-tests/offline.test.cjs (Node 22+, Python 3).
// No npm install, credentials, database or push provider needed.
// Tests routing and builds a disposable copy. Does not test Firebase rules.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { tmpdir } = require('node:os');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');

// Load only the exported planners with no real environment, I/O or push client.
const sandbox = {
  module: { exports: {} },
  process: { env: { SITE: 'https://example.invalid/' } },
  require(name) {
    if (['fs', 'crypto', 'web-push'].includes(name)) return Object.freeze({});
    throw new Error('Unexpected import ' + name);
  },
};
vm.runInNewContext(fs.readFileSync(path.join(root, 'haqibati-push/send.js'), 'utf8'),
  sandbox, { filename: 'send.js', timeout: 2000 });
const { annPlan, clsPlan } = sandbox.module.exports;
const now = 1800000000000;
const item = { c: now, ty: 'h' };
const classes = {
  GROUPA: { meta: { sc: 'TESTAA' }, items: { work: item } },
  GROUPB: { meta: { sc: 'TESTBB' }, items: { work: item } },
  GROUPC: { meta: { sc: 'TESTAA' }, items: {} },
};
const notices = {
  TESTAA: { n: { c: now, t: 'Alpha' } },
  TESTBB: { n: { c: now, t: 'Beta' } },
};
const device = m => ({ m, e: 'https://example.invalid/' + m, k: {} });
const family = {
  subs: { parent: device('adult'), one: device('child1'), two: device('child2'), staff: device('teacher') },
  kids: { child1: 1, child2: 1 }, tch: { teacher: 1 },
};
const a = { GROUPA: { kid: 'child1' } };
const b = { GROUPB: { kid: 'child2' } };
const both = { ...a, ...b };
const sixHours = 6 * 3600000;
for (const [name, cls, expected, extra = {}, age = 0] of [
  ['A only', a, ['Alpha']],
  ['B only', b, ['Beta']],
  ['one family in two schools', both, ['Alpha', 'Beta']],
  ['same school twice', { ...a, GROUPC: { kid: 'child2' } }, ['Alpha']],
  ['unlinked family', {}, []],
  ['unknown class', { UNKNWN: { kid: 'child1' } }, []],
  ['already processed A still allows B', both, ['Beta'], { cnt: { a: { TESTAAn: 1 } } }],
  ['six-hour cutoff', a, [], {}, sixHours],
  ['just before cutoff', a, ['Alpha'], {}, sixHours - 1],
  ['no subscriptions', a, [], { subs: {} }],
]) {
  test('Announcements / ' + name, () => {
    const result = annPlan({ ...family, cls, ...extra }, classes, notices, now + age);
    assert.deepEqual(Array.from(result.out, x => [x.sid, x.payload.body.trim()]),
      expected.map(t => ['parent', t]));
  });
}
for (const [name, cls, expected, age = 0] of [
  ['siblings receive only their own class', both, ['one:GROUPA', 'two:GROUPB']],
  ['after A detached', b, ['two:GROUPB']],
  ['missing recipient', { GROUPA: {} }, []],
  ['expired assignment', both, [], sixHours],
]) {
  test('Homework / ' + name, () => {
    const { out } = clsPlan({ ...family, cls }, {}, classes, now + age);
    assert.deepEqual(Array.from(out, x => x.sid + ':' + x.payload.tag.slice(5, 11)), expected);
  });
}
test('Disposable web build uses loopback in all four clients', () => {
  const dir = fs.mkdtempSync(path.join(tmpdir(), 'haqibati-'));
  try {
    for (const part of ['haqibati-src', 'adhkar/fonts', 'adhkar/app.css']) {
      fs.cpSync(path.join(root, part), path.join(dir, part), { recursive: true });
    }
    const db = 'http://127.0.0.1:9000';
    execFileSync(process.platform === 'win32' ? 'python' : 'python3',
      ['-I', '-X', 'utf8', 'haqibati-src/build.py', db], { cwd: dir });
    for (const name of ['app', 'school', 'teacher', 'owner']) {
      const script = fs.readFileSync(path.join(dir, 'haqibati', name + '.js'), 'utf8');
      assert.ok(script.includes(db), name);
      assert.doesNotMatch(script, /firebaseio[.]com|firebasedatabase[.]app|__DB__/i);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
