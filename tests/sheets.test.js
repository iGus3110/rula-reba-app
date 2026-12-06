// ทดสอบสคริปต์ Google Sheets (docs/google-sheets/Code.gs) กับ store.sync ด้วยชีตจำลอง: node tests/sheets.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const S = require(path.join(__dirname, '..', 'store.js'));

let passed = 0, failed = 0;
function check(name, actual, expected) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a === e) passed++; else { failed++; console.error(`FAIL ${name}: ได้ ${a} ควรเป็น ${e}`); }
}

// ชีตจำลอง: ตารางสองมิติ ไม่แปลงข้อความเป็นวันที่ (setup ตั้งรูปแบบข้อความไว้)
function fakeSheet() {
  let rows = [];
  return {
    rows: () => rows,
    getDataRange: () => ({ getValues: () => rows.map(r => r.slice()) }),
    getRange: (r, c, nr, nc) => ({
      setValues: v => { for (let i = 0; i < v.length; i++) { rows[r - 1 + i] = rows[r - 1 + i] || []; for (let j = 0; j < v[i].length; j++) rows[r - 1 + i][c - 1 + j] = v[i][j]; } },
      setNumberFormat: () => {}
    }),
    setFrozenRows: () => {}
  };
}
const tabs = {}, props = {};
let clock = Date.parse('2026-12-01T00:00:00Z');
class FakeDate extends Date { constructor(...a) { super(...(a.length ? a : [clock += 1000])); } }
const ctx = {
  Date: FakeDate, JSON, String, Array, Logger: { log: () => {} },
  SpreadsheetApp: { getActive: () => ({ getSheetByName: n => tabs[n] || null, insertSheet: n => (tabs[n] = fakeSheet()) }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
  Utilities: { getUuid: () => 'abcd1234-0000' },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'docs', 'google-sheets', 'Code.gs'), 'utf8'), ctx);
ctx.setup();
const KEY = props.TEAM_KEY;
check('setup key', KEY, 'abcd1234');
check('setup header', tabs.assessments.rows()[0][0], 'id');

const fetchFn = async (url, o) => { const r = ctx.doPost({ postData: { contents: o.body } }); return { ok: true, json: async () => JSON.parse(r.text) }; };
const memStore = (name) => { const mem = {}; return { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } }; };

(async () => {
  check('wrong key', JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ key: 'x', action: 'ping' }) } }).text).ok, false);

  // เครื่อง A บันทึกสถานีและผลก่อนปรับปรุง แล้วซิงก์
  global.localStorage = memStore();
  const a = await S.openStore({ name: 'A' });
  const st = await a.saveStation(S.newStation({ dept: 'คลังสินค้า', name: 'ไลน์ 2', task: 'ยกกล่อง' }));
  await a.saveAssessment({ id: 'a1', stationId: st.id, phase: 'before', method: 'reba', score: 9, max: 15, levelName: 'สูง', at: '2026-12-01T01:00:00Z', info: { iDate: '2026-12-01', iAssessor: 'กัส' }, thumb: 'data:image/jpeg;base64,xx', photo: 'data:image/jpeg;base64,BIG' });
  const cfgA = { url: 'https://script.google.com/x', key: KEY };
  Object.assign(cfgA, await S.sync(a, cfgA, fetchFn));
  const row = tabs.assessments.rows()[1];
  check('sheet human cols', [row[5], row[6], row[8], row[9], row[12], row[14]], ['คลังสินค้า', 'ไลน์ 2', 'REBA', 9, 'ก่อนปรับปรุง', 'กัส']);
  check('photo not uploaded', JSON.parse(row[row.length - 1]).photo, undefined);

  // เครื่อง B (เพื่อน) ดึงข้อมูล แล้วบันทึกผลหลังปรับปรุง
  global.localStorage = memStore();
  const b = await S.openStore({ name: 'B' });
  const cfgB = { url: cfgA.url, key: KEY };
  let r = await S.sync(b, cfgB, fetchFn); Object.assign(cfgB, r);
  check('B pulled', [r.pulled, b.stations().length, b.assessments().length], [2, 1, 1]);
  await b.saveAssessment({ id: 'b1', stationId: st.id, phase: 'after', improvement: 'ใช้รถเข็น', method: 'reba', score: 4, max: 15, at: '2026-12-05T01:00:00Z', info: { iDate: '2026-12-05' } });
  r = await S.sync(b, cfgB, fetchFn); Object.assign(cfgB, r);
  check('B pushed only new', r.pushed, 1);

  // เครื่อง A ซิงก์อีกครั้ง ได้ผลหลังปรับปรุง และเห็นคะแนนลดลง
  global.localStorage = memStore();
  r = await S.sync(a, cfgA, fetchFn); Object.assign(cfgA, r);
  check('A pulled new', r.pulled, 1);
  check('A progress', S.progress(a.db.assessments, st.id)[0].change, { from: 9, to: 4, diff: -5, pct: 56 });
  check('A keeps own photo', a.db.assessments.find(x => x.id === 'a1').photo, 'data:image/jpeg;base64,BIG');

  // ลบที่ A แล้ว B เห็นว่าถูกลบ · ของเก่ากว่าจะไม่ทับของใหม่
  await a.remove('assessments', 'a1');
  Object.assign(cfgA, await S.sync(a, cfgA, fetchFn));
  Object.assign(cfgB, await S.sync(b, cfgB, fetchFn));
  check('delete propagates', b.assessments().map(x => x.id), ['b1']);
  const stale = JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ key: KEY, action: 'push', assessments: [{ id: 'a1', updatedAt: '2000-01-01', score: 1 }] }) } }).text);
  check('stale ignored', stale.changed, 0);
  check('sheet rows', tabs.assessments.rows().length, 3);

  // ลิงก์เชิญ
  const inv = S.readInvite('#' + S.inviteHash(cfgA));
  check('invite', inv, { url: cfgA.url, key: KEY });
  check('invite rejects other host', S.readInvite('#' + S.inviteHash({ url: 'https://evil.example/x', key: 'k' })), null);

  console.log(`ผ่าน ${passed} ไม่ผ่าน ${failed}`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
