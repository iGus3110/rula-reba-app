(async () => {
  // ตัวจำลองท่าทาง: แถบเลื่อน คะแนนสด สลับวิธี ปรับให้ผ่าน กลับท่าเดิม (มีบรรทัด FAIL)
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  const out = [], log = (n, v) => out.push(n + ': ' + v), fail = (c, n) => { if (!c) out.push('FAIL ' + n); };
  const nums = () => [...$('simScores').querySelectorAll('.snum')].map(e => +e.textContent);
  const slide = (k, v) => { const r = $('sim_' + k); r.value = v; r.dispatchEvent(new Event('input', {bubbles: true})); };
  location.hash = 'sim'; await sleep(300);
  fail($('p-sim').classList.contains('on') && !$('p-info').classList.contains('on'), 'แท็บตัวจำลองไม่แสดง');
  $('simReset').click(); await sleep(900);
  log('neutral', nums()); fail(nums()[0] === 1 && nums()[1] === 1, 'ท่ายืนตรงควรได้ RULA 1 REBA 1');
  slide('trunk', 70); slide('neck', 25); slide('upperArm', 75); slide('elbow', 10); slide('wrist', 10); slide('knee', 10); $('simKg').value = 0; $('simKg').dispatchEvent(new Event('input', {bubbles: true}));
  const r = Ergo.rula({trunk:70, neck:25, upperArm:75, elbow:10, wrist:10, knee:10}, {legsSupported:1, loadKg:0}).score;
  const e = Ergo.reba({trunk:70, neck:25, upperArm:75, elbow:10, wrist:10, knee:10}, {legsSupported:1, loadKg:0}).score;
  log('bent', nums() + ' expect ' + [r, e]); fail(nums()[0] === r && nums()[1] === e, 'คะแนนไม่ตรงกับ score.js');
  log('trunk pill', $('simp_trunk').textContent + ' | ' + $('simh_trunk').textContent);
  fail(/-?\d+° ถึง -?\d+°/.test($('simh_trunk').textContent), 'ไม่มีคำแนะนำช่วงมุม');
  fail($('sim_trunk').style.getPropertyValue('--band').includes('linear-gradient'), 'แถบสีช่วงมุมไม่ถูกตั้ง');
  $('simFix').click(); await sleep(1300);
  log('fixed', nums() + ' ' + $('simNote').textContent); fail(nums()[0] <= 2, 'ปรับให้ผ่านแล้ว RULA ยังเกิน 2'); fail(!$('simUndo').hidden, 'ไม่มีปุ่มกลับท่าเดิม');
  $('simUndo').click(); await sleep(900);
  log('undo', nums() + ' trunk=' + $('simv_trunk').textContent); fail($('simv_trunk').textContent === '70°', 'กลับท่าเดิมไม่ได้');
  $('mREBA').click(); await sleep(200);
  log('reba', $('simScores').querySelector('.scard.on b').textContent + ' knee=' + $('simp_knee').textContent);
  fail($('simScores').querySelector('.scard.on b').textContent === 'REBA', 'ไม่ตามวิธีที่เลือก');
  $('simSit').click(); await sleep(100); log('sit knee', $('simv_knee').textContent); fail($('simv_knee').textContent === '90°', 'นั่งแล้วเข่าไม่เป็น 90°');
  $('mRULA').click(); await sleep(200); fail($('simp_knee').textContent === 'RULA ไม่ใช้', 'RULA ไม่ควรใช้มุมเข่า');
  location.hash = 'info'; await sleep(200); fail(!$('p-sim').classList.contains('on'), 'ออกจากแท็บแล้วยังแสดง');
  log('errors', JSON.stringify(window.__err)); fail(!window.__err.length, 'มี JavaScript error');
  return out.join('\n');
})()
