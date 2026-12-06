/* ระบบเก็บข้อมูล: ทะเบียนสถานีงาน และผลการประเมินแต่ละครั้ง
   เก็บใน IndexedDB ของเบราว์เซอร์ (ถ้าใช้ไม่ได้ ใช้ localStorage แทน)
   ส่วนคำนวณ (รวมไฟล์ เปรียบเทียบก่อน/หลัง ย้ายประวัติเดิม) ไม่ขึ้นกับเบราว์เซอร์ ทดสอบด้วย node tests/store.test.js

   โครงสร้างข้อมูล (schema 1)
   station    {id, dept, name, task, note, createdAt, updatedAt, deleted?}
   assessment {id, stationId, phase, improvement, at, updatedAt, method, info{iTask,iDept,iWorker,iAssessor,iDate},
               ang, o, score, max, level, parts, side, sides, front, clips, model, res, device, quality, thumb, photo, deleted?}
   phase: 'before' = ครั้งแรก/ก่อนปรับปรุง, 'after' = หลังปรับปรุง, 'follow' = ติดตามผล
   การลบใช้ deleted: true (tombstone) เพื่อให้รวมไฟล์จากหลายเครื่องแล้วรายการที่ลบไม่กลับมา */
(function (root) {
  const SCHEMA = 1, APP = 'rula-reba-app';
  const PHASES = { before: 'ก่อนปรับปรุง', after: 'หลังปรับปรุง', follow: 'ติดตามผล' };

  const uid = () => {
    const c = root.crypto || (typeof require === 'function' ? require('crypto').webcrypto : null);
    if (c && c.randomUUID) return c.randomUUID();
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  };
  const now = () => new Date().toISOString();
  const norm = s => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  const stamp = r => r.updatedAt || r.at || r.createdAt || '';
  const date = a => (a.info && a.info.iDate) || String(a.at || '').slice(0, 10);
  // เรียงตามวันที่ประเมิน แล้วตามเวลาบันทึก
  const byDate = (a, b) => date(a).localeCompare(date(b)) || String(a.at).localeCompare(String(b.at));

  function findStation(stations, dept, name) {
    const d = norm(dept), n = norm(name);
    return stations.find(s => !s.deleted && norm(s.dept) === d && norm(s.name) === n) || null;
  }
  function newStation(f) {
    const t = now();
    return { id: uid(), dept: String(f.dept || '').trim(), name: String(f.name || '').trim(), task: String(f.task || '').trim(), note: String(f.note || '').trim(), createdAt: t, updatedAt: t };
  }

  // ประวัติเดิม (localStorage 'ergo2h') → ผลประเมินใหม่ ไม่ผูกกับสถานีงาน (ผู้ใช้เลือกผูกเองภายหลังได้)
  function migrateLegacy(list) {
    return (Array.isArray(list) ? list : []).filter(x => x && x.id != null).map(x => ({
      ...x, id: 'h' + x.id, stationId: null, phase: 'before', improvement: '', updatedAt: x.at || now()
    }));
  }

  // รวมข้อมูล 2 ชุด ตาม id: ใช้รายการที่แก้ไขล่าสุด (updatedAt) ถ้าเท่ากันใช้ของเดิม
  function mergeList(a, b) {
    const m = new Map(a.map(x => [x.id, x]));
    let added = 0, updated = 0;
    for (const x of b || []) {
      if (!x || x.id == null) continue;
      const cur = m.get(x.id);
      if (!cur) { m.set(x.id, x); added++; }
      else if (stamp(x) > stamp(cur)) { m.set(x.id, x); updated++; }
    }
    return { list: [...m.values()], added, updated };
  }
  function merge(db, incoming) {
    const s = mergeList(db.stations, incoming.stations), a = mergeList(db.assessments, incoming.assessments);
    return { db: { stations: s.list, assessments: a.list }, added: s.added + a.added, updated: s.updated + a.updated, stationsAdded: s.added, assessmentsAdded: a.added };
  }

  function exportData(db) {
    return { app: APP, schema: SCHEMA, exportedAt: now(), stations: db.stations, assessments: db.assessments };
  }
  function parseImport(text) {
    let d; try { d = JSON.parse(text); } catch (e) { throw new Error('ไฟล์ไม่ใช่ JSON'); }
    if (Array.isArray(d)) return { stations: [], assessments: migrateLegacy(d) }; // ไฟล์ประวัติแบบเดิม
    if (!d || d.app !== APP) throw new Error('ไม่ใช่ไฟล์สำรองของแอปนี้');
    if (d.schema > SCHEMA) throw new Error('ไฟล์มาจากแอปรุ่นใหม่กว่า อัปเดตหน้าเว็บก่อน (กดรีเฟรช)');
    const ok = x => x && typeof x.id === 'string';
    return { stations: (d.stations || []).filter(ok), assessments: (d.assessments || []).filter(ok) };
  }

  // ความคืบหน้าของสถานีงาน แยกตามวิธี (RULA/REBA เทียบกันไม่ได้)
  // ฐาน = ครั้งแรกสุดที่เป็น 'ก่อนปรับปรุง' (ถ้าไม่มีใช้ครั้งแรกสุด) · ล่าสุด = ครั้งหลังสุด
  function progress(assessments, stationId) {
    const out = {};
    for (const a of assessments.filter(x => !x.deleted && x.stationId === stationId).sort(byDate)) (out[a.method] = out[a.method] || []).push(a);
    return Object.entries(out).map(([method, list]) => {
      const base = list.find(x => x.phase === 'before') || list[0], last = list[list.length - 1];
      const change = base === last ? null : { from: base.score, to: last.score, diff: last.score - base.score, pct: base.score ? Math.round((base.score - last.score) / base.score * 100) : 0 };
      return { method, list, base, last, change };
    });
  }

  // ---------- ที่เก็บจริง
  function idbAdapter(name) {
    const open = () => new Promise((ok, no) => {
      const r = indexedDB.open(name, 1);
      r.onupgradeneeded = () => { const d = r.result; ['stations', 'assessments'].forEach(s => d.objectStoreNames.contains(s) || d.createObjectStore(s, { keyPath: 'id' })); if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta'); };
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
    });
    let dbp = null; const db = () => dbp || (dbp = open());
    const tx = async (stores, mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(stores, mode); let out; t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error); out = fn(t); }); };
    const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    return {
      kind: 'indexeddb',
      async load() {
        const d = await db(), t = d.transaction(['stations', 'assessments', 'meta']);
        const [stations, assessments, migrated] = await Promise.all([req(t.objectStore('stations').getAll()), req(t.objectStore('assessments').getAll()), req(t.objectStore('meta').get('migrated'))]);
        return { stations, assessments, migrated: !!migrated };
      },
      put: (store, recs) => tx([store], 'readwrite', t => recs.forEach(r => t.objectStore(store).put(r))),
      setMeta: (k, v) => tx(['meta'], 'readwrite', t => t.objectStore('meta').put(v, k))
    };
  }
  function lsAdapter(name) {
    const get = k => { try { return JSON.parse(localStorage.getItem(name + ':' + k)); } catch (e) { return null; } };
    const set = (k, v) => localStorage.setItem(name + ':' + k, JSON.stringify(v));
    return {
      kind: 'localstorage',
      async load() { return { stations: get('stations') || [], assessments: get('assessments') || [], migrated: !!get('migrated') }; },
      async put(store, recs) { const list = get(store) || []; for (const r of recs) { const i = list.findIndex(x => x.id === r.id); if (i < 0) list.push(r); else list[i] = r; } set(store, list); },
      async setMeta(k, v) { set(k, v); }
    };
  }

  // เปิดที่เก็บ: คืน {db, kind, saveStation, saveAssessment, ...} พร้อมข้อมูลในหน่วยความจำ
  async function openStore(opts = {}) {
    const name = opts.name || 'ergo-db';
    let ad = null, data = null;
    if (typeof indexedDB !== 'undefined') { try { ad = idbAdapter(name); data = await ad.load(); } catch (e) { ad = null; } }
    if (!ad) { ad = lsAdapter(name); data = await ad.load(); }
    const db = { stations: data.stations, assessments: data.assessments };
    let migratedCount = 0;
    if (!data.migrated && opts.legacy) {
      const old = migrateLegacy(opts.legacy());
      if (old.length) { const m = merge(db, { stations: [], assessments: old }); db.assessments = m.db.assessments; await ad.put('assessments', old); migratedCount = m.assessmentsAdded; }
      await ad.setMeta('migrated', now());
    }
    const upsert = (store, rec) => { const list = db[store], i = list.findIndex(x => x.id === rec.id); if (i < 0) list.push(rec); else list[i] = rec; return ad.put(store, [rec]).then(() => rec); };
    return {
      db, kind: ad.kind, migratedCount,
      stations: () => db.stations.filter(s => !s.deleted).sort((a, b) => a.dept.localeCompare(b.dept, 'th') || a.name.localeCompare(b.name, 'th')),
      assessments: () => db.assessments.filter(a => !a.deleted).sort((a, b) => byDate(b, a)),
      station: id => db.stations.find(s => s.id === id && !s.deleted) || null,
      saveStation: s => upsert('stations', { ...s, updatedAt: now() }),
      saveAssessment: a => upsert('assessments', { ...a, updatedAt: now() }),
      remove: (store, id) => { const r = db[store].find(x => x.id === id); return r ? upsert(store, { ...r, deleted: true, updatedAt: now(), thumb: '', photo: '' }) : Promise.resolve(null); },
      // fromSync = ข้อมูลที่ดึงมาจากชีต ไม่ต้องส่งกลับ · ข้อมูลจากไฟล์สำรองติด _rx ไว้ให้ส่งขึ้นชีตรอบหน้า
      async importData(incoming, fromSync) {
        const m = merge(db, incoming);
        if (!fromSync) { const t = now(); for (const k of ['stations', 'assessments']) { const old = new Set(db[k]); m.db[k] = m.db[k].map(x => old.has(x) ? x : { ...x, _rx: t }); } }
        const changed = store => m.db[store].filter(x => db[store].find(y => y.id === x.id) !== x);
        const cs = changed('stations'), ca = changed('assessments');
        db.stations = m.db.stations; db.assessments = m.db.assessments;
        if (cs.length) await ad.put('stations', cs);
        if (ca.length) await ad.put('assessments', ca);
        return m;
      }
    };
  }

  // ---------- ซิงก์กับ Google Sheets กลาง (Apps Script ใน docs/google-sheets/Code.gs)
  // ส่งเฉพาะรายการที่แก้หลังส่งครั้งก่อน แล้วดึงรายการที่ชีตได้รับหลังดึงครั้งก่อน
  // ภาพเต็ม (photo) เก็บในเครื่องเท่านั้น ภาพย่อ (thumb) ส่งไปถ้าไม่ใหญ่เกินช่องของชีต
  const THUMB_MAX = 40000, BATCH = 40;
  const slim = r => { const { photo, _rx, ...x } = r; if (x.thumb && x.thumb.length > THUMB_MAX) x.thumb = ''; return x; };
  async function sync(store, cfg, fetchFn) {
    if (!cfg || !cfg.url || !cfg.key) throw new Error('ยังไม่ได้ตั้งค่าข้อมูลกลาง');
    const call = async body => {
      let r;
      try { r = await fetchFn(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...body, key: cfg.key }) }); }
      catch (e) { throw new Error('เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ตหรือลิงก์สคริปต์'); }
      if (!r.ok) throw new Error('เซิร์ฟเวอร์ตอบ ' + r.status);
      let j; try { j = await r.json(); } catch (e) { throw new Error('ลิงก์นี้ไม่ใช่สคริปต์ของแอป (ตั้งสิทธิ์ Anyone แล้วหรือยัง)'); }
      if (!j.ok) throw new Error(j.error || 'ผิดพลาด');
      return j;
    };
    const startedAt = now(), since = cfg.pushedAt || '';
    const changed = s => store.db[s].filter(x => !since || (x.updatedAt || '') >= since || (x._rx || '') >= since).map(slim);
    const st = changed('stations'), as = changed('assessments');
    if (st.length) await call({ action: 'push', stations: st, assessments: [] });
    for (let i = 0; i < as.length; i += BATCH) await call({ action: 'push', stations: [], assessments: as.slice(i, i + BATCH) });
    const got = await call({ action: 'pull', since: cfg.pulledAt || '' });
    const m = await store.importData({ stations: got.stations || [], assessments: got.assessments || [] }, true);
    return { pushed: st.length + as.length, pulled: m.added + m.updated, pushedAt: startedAt, pulledAt: got.serverTime || '' };
  }
  // ลิงก์เชิญเพื่อน: เก็บลิงก์สคริปต์และรหัสทีมไว้หลัง # (ไม่ถูกส่งไปที่เซิร์ฟเวอร์ของหน้าเว็บ)
  const inviteHash = cfg => 'join=' + encodeURIComponent(JSON.stringify({ u: cfg.url, k: cfg.key }));
  function readInvite(hash) {
    const m = /^#?join=(.+)$/.exec(hash || ''); if (!m) return null;
    try { const d = JSON.parse(decodeURIComponent(m[1])); return /^https:\/\/script\.google\.com\//.test(d.u) && d.k ? { url: d.u, key: String(d.k) } : null; } catch (e) { return null; }
  }

  const api = { SCHEMA, PHASES, uid, norm, newStation, findStation, migrateLegacy, merge, exportData, parseImport, progress, byDate, openStore, sync, slim, inviteHash, readInvite };
  if (typeof module !== 'undefined') module.exports = api; else root.ErgoStore = api;
})(this);
