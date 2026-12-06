(async () => { const log = []; try {
  // รายงาน PDF (#017): หน้าพิมพ์ใช้ข้างที่คะแนนสูงสุด ตรงกับประวัติ มีหัวรายงาน โลโก้ วันที่ไทย ภาพท่าทาง (มีบรรทัด FAIL)
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  const say = (k, v) => log.push(k + ': ' + v), expect = (k, ok) => { if (!ok) log.push('FAIL ' + k); };
  let printed = 0; window.print = () => { printed++; };
  localStorage.clear(); $('newA').click();
  const lc = document.createElement('canvas'); lc.width = 300; lc.height = 120; lc.getContext('2d').fillRect(0, 0, 300, 120);
  const lb = await new Promise(r => lc.toBlob(r, 'image/png')), ld = new DataTransfer(); ld.items.add(new File([lb], 'logo.png', {type: 'image/png'}));
  $('oLogo').files = ld.files; $('oLogo').dispatchEvent(new Event('change')); await sleep(400);
  const set = (k, v) => { $(k).value = v; $(k).dispatchEvent(new Event('input')); };
  set('oName', 'บริษัท ทดสอบ จำกัด'); set('oPos', 'จป.วิชาชีพ'); set('iTask', 'ยกกล่อง'); set('iAssessor', 'ผู้ทดสอบ'); set('iDate', '2026-12-06');
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; c.getContext('2d').fillRect(0, 0, 640, 480);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  async function add(trunk) { __trunk = trunk; const dt = new DataTransfer(); dt.items.add(new File([blob], 'a.png', {type: 'image/png'})); $('file').files = dt.files; $('file').dispatchEvent(new Event('change')); await sleep(900); }
  location.hash = 'photo'; await sleep(100);
  await add(70); await add(5);
  location.hash = 'result'; await sleep(200);
  const card = $('rNum').textContent;
  $('pdf').click(); await sleep(800);
  const box = $('printRep'), txt = box.innerText, big = box.querySelector('.pr-score .s').firstChild.textContent.trim();
  $('save').click(); const h = JSON.parse(localStorage.getItem('ergo2h'))[0];
  say('card / pdf / saved', `${card} / ${big} / ${h.score}`);
  expect('เรียกหน้าต่างพิมพ์', printed === 1);
  expect('คะแนนใน PDF ตรงกับที่บันทึก (ข้างที่สูงสุด)', +big === h.score);
  expect('มีชื่อบริษัทและตำแหน่ง', txt.includes('บริษัท ทดสอบ จำกัด') && txt.includes('จป.วิชาชีพ'));
  expect('วันที่แบบไทย พ.ศ.', txt.includes('6 ธันวาคม 2569'));
  expect('มีโลโก้', !!box.querySelector('.pr-head img[src^="data:image/png"]'));
  expect('มีภาพท่าทาง', !!box.querySelector('.pr-shot img[src^="data:image/"]'));
  expect('ข้อเสนอแนะมาจากข้างที่สูงสุด (ลำตัวก้ม)', txt.includes('ลำตัว (70°)'));
  expect('ภาพที่เลือกอยู่ไม่เปลี่ยน', $('rNum').textContent === card);
  expect('หัวรายงานจำไว้หลังโหลดใหม่', JSON.parse(localStorage.getItem('ergoOrg')).oName === 'บริษัท ทดสอบ จำกัด');
  say('errors', JSON.stringify(__err));
} catch (e) { log.push('FAIL ' + e.stack); } return log.join('\n'); })()
