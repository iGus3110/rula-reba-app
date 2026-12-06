(async () => { const log = []; try {
  // ภาพด้านข้าง 2 ภาพคะแนนต่างกัน ภาพที่เลือกอยู่คะแนนต่ำกว่า: หัวรายงานและข้อเสนอแนะต้องใช้ข้างที่สูงสุด ตรงกับที่บันทึกลงประวัติ (มีบรรทัด FAIL)
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  const say = (k, v) => log.push(k + ': ' + v), expect = (k, ok) => { if (!ok) log.push('FAIL ' + k); };
  navigator.clipboard.writeText = async () => {};
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; c.getContext('2d').fillRect(0, 0, 640, 480);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  async function add(trunk) { __trunk = trunk; const dt = new DataTransfer(); dt.items.add(new File([blob], 'a.png', {type: 'image/png'})); $('file').files = dt.files; $('file').dispatchEvent(new Event('change')); await sleep(900); }
  localStorage.clear(); $('newA').click(); location.hash = 'photo'; await sleep(100);
  await add(70); await add(5);
  say('card (ภาพที่ 2 ที่เลือกอยู่)', $('rNum').textContent);
  $('copy').click(); await sleep(200);
  const rep = $('rep').value.split('\n');
  say('report head', rep[0]); say('report recs', rep.slice(rep.findIndex(l => l.startsWith('ข้อเสนอแนะ'))).join(' / '));
  $('save').click(); const h = JSON.parse(localStorage.getItem('ergo2h'))[0];
  say('saved', h.score);
  expect('หัวรายงานใช้คะแนนเดียวกับที่บันทึก', rep[0].includes(`: ${h.score}/7`));
  expect('ข้อเสนอแนะมาจากข้างที่สูงสุด (ลำตัวก้ม)', rep.some(l => l.startsWith('- ลำตัว (70°)')));
  say('errors', JSON.stringify(__err));
} catch (e) { log.push('FAIL ' + e.stack); } return log.join('\n'); })()
