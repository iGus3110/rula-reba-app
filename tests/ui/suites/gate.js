// #012: ด่านกรองว่าเป็นคนจริง และกล้องสดไม่กระพริบ (ตัวตรวจจับจำลอง ไม่มีพิกัด 3 มิติ จึงใช้เส้นทาง 2 มิติ)
(async () => {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms)), nl = String.fromCharCode(10);
  const out = [], say = (n, v) => out.push(n + ': ' + v);
  const qc1 = () => { const b = document.querySelector('#qc li.q-error b'); return b ? b.textContent : 'no error'; };
  const png = async () => { const c = document.createElement('canvas'); c.width = 640; c.height = 480; c.getContext('2d').fillRect(0, 0, 640, 480); return new Promise(r => c.toBlob(r, 'image/png')); };
  const one = async (name, mod, expect, type) => {
    $('newA').click(); location.hash = 'photo'; window.__mod = mod; __trunk = 10; await sleep(300);
    const dt = new DataTransfer(); dt.items.add(new File([await png()], 'a.png', {type: 'image/png'})); $('file').files = dt.files; $('file').dispatchEvent(new Event('change')); await sleep(2500);
    if (type) { $('vType').value = type; $('vType').dispatchEvent(new Event('change')); await sleep(500); }
    const got = `num=${$('lNum').textContent} err=${qc1()}`;
    say(name, got); if (!expect.test(got)) out.push('FAIL ' + name);
  };
  localStorage.clear();
  await one('01 normal person', null, /num=\d.*err=no error/);
  await one('02 flat (points in a horizontal line)', L => L.forEach((p, i) => { p.x = .1 + i * .025; p.y = .5 + (i % 3) * .01; }), /num=–.*ไม่ใช่รูปร่างคน/);
  await one('03 small (10% of frame height)', L => L.forEach(p => { p.y = .45 + (p.y - .5) * .14; }), /num=–.*เห็นตัวไม่ครบ/);
  await one('04 shoulders wider than torso', L => { L[11].x = .2; L[12].x = .8; }, /num=–.*ไม่ใช่รูปร่างคน/);
  await one('05 elbow visibility 0.6 (< 0.65)', L => { L[13].visibility = .6; }, /num=–.*ศอกไม่ชัด/);
  await one('06 elbow visibility 0.7', L => { L[13].visibility = .7; }, /num=\d.*err=no error/);
  // #013: ไม่ให้คะแนนเมื่อมุมไม่น่าเชื่อถือ
  await one('12 legs only (arm joints hidden)', L => [11, 13, 15, 12, 14, 16].forEach(i => { L[i].visibility = .2; }), /num=–.*ไม่ชัด/);
  await one('13 forearm from another person (wrist far away)', L => { L[15].x = L[13].x + .45; L[15].y = L[13].y + .3; L[16].x = L[14].x + .45; L[16].y = L[14].y + .3; }, /num=–.*ไม่สมสัดส่วน/);
  await one('14 body shorter than 40% of image', L => L.forEach(p => { p.y = .45 + (p.y - .5) * .5; }), /num=–.*สูงน้อยกว่า 40%/);
  // #017 ท่านอน: หมุนหุ่นจำลอง 90° (ภาพ 640x480) → แสดงคะแนนพร้อมคำเตือน · ไม่เห็นเข่า → ไม่ใช่คน
  const lie = L => L.forEach(p => { const dx = p.x * 640 - 320, dy = p.y * 480 - 240; p.x = (320 + dy) / 640; p.y = (240 - dx * .6) / 480; });
  const warnText = () => [...document.querySelectorAll('#qc li.q-warn b')].map(b => b.textContent).join(' | ') || 'no warn';
  await one('16 lying worker (rotated 90°)', L => lie(L), /num=\d.*err=no error/);
  say('16 warn', warnText()); if (!/ท่านอน\/คลาน/.test(warnText())) out.push('FAIL 16 no lying warning');
  await one('17 lying, knees not visible', L => { lie(L); [25, 26].forEach(i => { L[i].visibility = .2; }); }, /num=–.*ไม่ใช่รูปร่างคน/);
  await one('18 lying, thigh too short (object)', L => { lie(L); [25, 26].forEach(i => { L[i].x = L[i - 2].x + .01; L[i].y = L[i - 2].y; }); }, /num=–.*ไม่ใช่รูปร่างคน/);
  await one('15 side chosen but camera sees front', L => { L[11].x -= .07; L[12].x += .07; [8, 12, 14, 16, 24].forEach(i => { L[i].visibility = .9; }); }, /num=–.*ด้านหน้า\/หลัง/, 'L');
  // กล้องสด
  $('newA').click(); location.hash = 'photo'; window.__mod = null; __trunk = 10; await sleep(300);
  $('camOpen').click();
  let warm = false; for (let i = 0; i < 200 && !warm; i++) { if (/กำลังตรวจสอบว่าเป็นคน/.test(qc1())) warm = true; await sleep(5); }
  say('07 live warming shown before score', warm); if (!warm) out.push('FAIL 07');
  await sleep(800); const before = $('lNum').textContent; say('08 live score', before + ' ' + qc1());
  __trunk = null; await sleep(150); const held = $('lNum').textContent; __trunk = 10; await sleep(400);
  say('09 dropout 0.15 s keeps score', `${before} -> ${held}`); if (held !== before) out.push('FAIL 09');
  __trunk = null; await sleep(1200); const lost = `num=${$('lNum').textContent} err=${qc1()}`;
  say('10 dropout 1.2 s', lost); if (!/num=–.*ไม่พบคน/.test(lost)) out.push('FAIL 10');
  __trunk = 10; await sleep(1500);
  // สลับคะแนนไปมาเร็ว: ค่าที่แสดงต้องเปลี่ยนน้อยกว่าค่าดิบ
  let raw = 0, shown = 0, last = $('lNum').textContent;
  for (let i = 0; i < 40; i++) { __trunk = i % 5 === 4 ? 70 : 10; raw += i % 5 === 4 || i % 5 === 0 ? 1 : 0; await sleep(50); if ($('lNum').textContent !== last) { shown++; last = $('lNum').textContent; } }
  __trunk = 10; say('11 flicker: raw changes vs shown changes', `${raw} vs ${shown}`); if (shown > 2) out.push('FAIL 11');
  $('camClose').click(); await sleep(300);
  say('err', JSON.stringify(__err));
  return out.join(nl);
})()
