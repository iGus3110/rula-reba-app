/* ข้อมูลกลางของแอป RULA/REBA บน Google Sheets
   วางไฟล์นี้ใน Extensions → Apps Script ของชีต แล้วทำตาม docs/google-sheets/README.md
   ชีตมี 2 แท็บ: stations (สถานีงาน) และ assessments (ผลประเมิน)
   คอลัมน์ภาษาไทยมีไว้ให้อ่านและกรองในชีต คอลัมน์ json คือข้อมูลเต็มที่แอปใช้ (อย่าแก้ด้วยมือ) */

const TABS = {
  stations: ['id', 'updatedAt', 'savedAt', 'deleted', 'แผนก', 'สถานีงาน', 'งานหลัก', 'หมายเหตุ', 'json'],
  assessments: ['id', 'updatedAt', 'savedAt', 'deleted', 'วันที่ประเมิน', 'แผนก', 'สถานีงาน', 'งาน', 'วิธี', 'คะแนน', 'เต็ม', 'ระดับ',
    'ครั้งนี้', 'สิ่งที่ปรับปรุง', 'ผู้ประเมิน', 'ผู้ปฏิบัติงาน', 'ข้างที่สูงสุด', 'json']
};
const PHASE = { before: 'ก่อนปรับปรุง', after: 'หลังปรับปรุง', follow: 'ติดตามผล' };

// รันครั้งแรกครั้งเดียว: สร้างแท็บและรหัสทีม (ดูรหัสใน Execution log)
function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(TABS).forEach(name => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]);
    sh.setFrozenRows(1);
    sh.getRange('A:C').setNumberFormat('@'); // เก็บ id และเวลาเป็นข้อความ ไม่ให้ชีตแปลงเป็นวันที่
  });
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('TEAM_KEY')) props.setProperty('TEAM_KEY', Utilities.getUuid().slice(0, 8));
  Logger.log('รหัสทีม: ' + props.getProperty('TEAM_KEY'));
}

function doGet() { return ContentService.createTextOutput('RULA/REBA sync: ติดตั้งเรียบร้อย ใช้ลิงก์นี้ในแอป'); }

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, error: 'ข้อมูลที่ส่งมาไม่ถูกต้อง' }); }
  const key = PropertiesService.getScriptProperties().getProperty('TEAM_KEY');
  if (!key) return out({ ok: false, error: 'ยังไม่ได้รัน setup() ในสคริปต์' });
  if (req.key !== key) return out({ ok: false, error: 'รหัสทีมไม่ถูกต้อง' });
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (req.action === 'ping') return out({ ok: true, serverTime: new Date().toISOString() });
    if (req.action === 'push') return out(push(req));
    if (req.action === 'pull') return out(pull(req));
    return out({ ok: false, error: 'ไม่รู้จักคำสั่ง' });
  } finally { lock.releaseLock(); }
}

// เผื่อชีตแปลงเวลาเป็นวันที่เอง
function ts(v) { return v instanceof Date ? v.toISOString() : String(v || ''); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sheet(name) { const sh = SpreadsheetApp.getActive().getSheetByName(name); if (!sh) throw new Error('ไม่พบแท็บ ' + name + ' รัน setup() ก่อน'); return sh; }

function rowFor(name, r, stations) {
  if (name === 'stations') return [r.id, r.updatedAt || '', '', !!r.deleted, r.dept || '', r.name || '', r.task || '', r.note || ''];
  const i = r.info || {}, s = stations[r.stationId] || {};
  return [r.id, r.updatedAt || '', '', !!r.deleted, i.iDate || String(r.at || '').slice(0, 10), s.dept || '', s.name || (r.stationId ? '' : i.iDept || ''), i.iTask || '',
    String(r.method || '').toUpperCase(), r.score, r.max, r.levelName || '', PHASE[r.phase] || '', r.improvement || '', i.iAssessor || '', i.iWorker || '', r.side || ''];
}

function push(req) {
  const now = new Date().toISOString();
  const stations = {};
  sheet('stations').getDataRange().getValues().slice(1).forEach(v => { try { const s = JSON.parse(v[v.length - 1]); stations[s.id] = s; } catch (x) {} });
  (req.stations || []).forEach(s => { if (s && s.id) stations[s.id] = s; });
  let changed = 0;
  ['stations', 'assessments'].forEach(name => {
    const recs = (req[name] || []).filter(r => r && typeof r.id === 'string');
    if (!recs.length) return;
    const sh = sheet(name), cols = TABS[name].length, data = sh.getDataRange().getValues();
    const at = {}; for (let i = 1; i < data.length; i++) at[data[i][0]] = i;
    recs.forEach(r => {
      const i = at[r.id];
      if (i != null && ts(data[i][1]) >= String(r.updatedAt || '')) return; // ในชีตใหม่กว่าหรือเท่ากัน
      const row = rowFor(name, r, stations); row[2] = now; row.push(JSON.stringify(r));
      if (i != null) data[i] = row; else { at[r.id] = data.length; data.push(row); }
      changed++;
    });
    const rows = data.map(v => v.length < cols ? v.concat(Array(cols - v.length).fill('')) : v.slice(0, cols));
    sh.getRange(1, 1, rows.length, cols).setValues(rows);
  });
  return { ok: true, changed: changed, serverTime: now };
}

function pull(req) {
  const since = String(req.since || ''), res = { ok: true, serverTime: new Date().toISOString() };
  ['stations', 'assessments'].forEach(name => {
    res[name] = sheet(name).getDataRange().getValues().slice(1).filter(v => v[0] && ts(v[2]) > since).map(v => { try { return JSON.parse(v[v.length - 1]); } catch (x) { return null; } }).filter(Boolean);
  });
  return res;
}
