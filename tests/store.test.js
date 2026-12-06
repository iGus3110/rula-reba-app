// ชุดทดสอบระบบเก็บข้อมูล (store.js) ไม่ต้องติดตั้งแพ็กเกจเพิ่ม: node tests/store.test.js
const path = require('path');
const S = require(path.join(__dirname, '..', 'store.js'));

let passed = 0, failed = 0;
function check(name, actual, expected) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a === e) passed++;
  else { failed++; console.error(`FAIL ${name}: ได้ ${a} ควรเป็น ${e}`); }
}

// ย้ายประวัติเดิม
const legacy = [{ id: 1700000000000, at: '2026-01-02T03:00:00.000Z', method: 'rula', info: { iDate: '2026-01-02' }, score: 6 }, { bad: 1 }];
const mig = S.migrateLegacy(legacy);
check('migrate count', mig.length, 1);
check('migrate id', mig[0].id, 'h1700000000000');
check('migrate unlinked', [mig[0].stationId, mig[0].phase], [null, 'before']);

// ค้นหาสถานีงานไม่สนตัวพิมพ์และช่องว่าง
const st = S.newStation({ dept: 'คลังสินค้า', name: ' Line  2 ' });
check('station trimmed', st.name, 'Line  2');
check('find station', S.findStation([st], 'คลังสินค้า', 'line 2') === st, true);
check('find deleted', S.findStation([{ ...st, deleted: true }], 'คลังสินค้า', 'line 2'), null);

// ความคืบหน้า: ฐาน = ก่อนปรับปรุงครั้งแรก ล่าสุด = ครั้งหลังสุด แยกตามวิธี
const A = (id, date, phase, score, method = 'rula') => ({ id, stationId: st.id, phase, score, method, at: date + 'T00:00:00Z', info: { iDate: date } });
const list = [A('c', '2026-03-01', 'after', 3), A('a', '2026-01-01', 'before', 7), A('b', '2026-02-01', 'before', 6), A('r', '2026-01-05', 'before', 9, 'reba'),
  { ...A('x', '2026-04-01', 'after', 1), deleted: true }, { ...A('o', '2026-04-01', 'after', 1), stationId: 'other' }];
const p = S.progress(list, st.id);
const rula = p.find(x => x.method === 'rula'), reba = p.find(x => x.method === 'reba');
check('progress order', rula.list.map(x => x.id), ['a', 'b', 'c']);
check('progress change', rula.change, { from: 7, to: 3, diff: -4, pct: 57 });
check('progress single', reba.change, null);

// รวมไฟล์: ใหม่กว่าชนะ ไม่ซ้ำ tombstone ไม่ถูกเขียนทับด้วยของเก่า
const db = { stations: [st], assessments: [{ id: 'a', score: 7, updatedAt: '2026-01-01' }, { id: 'd', deleted: true, updatedAt: '2026-05-01' }] };
const inc = { stations: [st], assessments: [{ id: 'a', score: 5, updatedAt: '2026-02-01' }, { id: 'd', score: 4, updatedAt: '2026-04-01' }, { id: 'n', score: 2, updatedAt: '2026-01-01' }] };
const m = S.merge(db, inc);
const get = id => m.db.assessments.find(x => x.id === id);
check('merge counts', [m.added, m.updated], [1, 1]);
check('merge newer wins', get('a').score, 5);
check('merge tombstone kept', get('d').deleted, true);

// ไฟล์สำรอง
const round = S.parseImport(JSON.stringify(S.exportData(m.db)));
check('export roundtrip', round.assessments.length, 3);
check('import legacy array', S.parseImport(JSON.stringify(legacy)).assessments.length, 1);
let err = ''; try { S.parseImport('{"app":"other"}'); } catch (e) { err = e.message; }
check('import rejects other', err.length > 0, true);
err = ''; try { S.parseImport(JSON.stringify({ app: 'rula-reba-app', schema: 99 })); } catch (e) { err = e.message; }
check('import rejects newer schema', err.includes('รุ่นใหม่'), true);

// openStore ใน node ใช้ localStorage จำลอง
const mem = {};
global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
(async () => {
  const s = await S.openStore({ legacy: () => legacy });
  check('open kind', s.kind, 'localstorage');
  check('open migrated', s.migratedCount, 1);
  const stn = await s.saveStation(S.newStation({ dept: 'ผลิต', name: 'สถานี A' }));
  await s.saveAssessment({ id: 'z', stationId: stn.id, phase: 'before', method: 'reba', score: 8, at: '2026-06-01T00:00:00Z', info: { iDate: '2026-06-01' } });
  await s.remove('assessments', 'h1700000000000');
  const s2 = await S.openStore({ legacy: () => legacy });
  check('reopen no re-migrate', s2.migratedCount, 0);
  check('reopen data', [s2.stations().length, s2.assessments().map(x => x.id)], [1, ['z']]);
  const r = await s2.importData({ stations: [], assessments: [{ id: 'y', stationId: stn.id, method: 'reba', score: 4, phase: 'after', at: '2026-07-01T00:00:00Z', info: { iDate: '2026-07-01' }, updatedAt: '2026-07-01' }] });
  check('import added', r.assessmentsAdded, 1);
  const s3 = await S.openStore();
  check('import persisted', S.progress(s3.db.assessments, stn.id)[0].change, { from: 8, to: 4, diff: -4, pct: 50 });

  console.log(`ผ่าน ${passed} ไม่ผ่าน ${failed}`);
  process.exit(failed ? 1 : 0);
})();
