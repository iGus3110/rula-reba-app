(async () => {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  const out = [], log = (n, v) => out.push(n + ': ' + v);
  navigator.clipboard.writeText = async () => {};
  const line = async () => { $('copy').click(); await sleep(250); return $('rep').value.split(String.fromCharCode(10)).find(l => l.startsWith('โมเดล')); };
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; const g = c.getContext('2d'); let i = 0;
  const rec = new MediaRecorder(c.captureStream(30), {mimeType: 'video/webm'}), parts = []; rec.ondataavailable = e => parts.push(e.data); rec.start();
  const iv = setInterval(() => { g.fillStyle = i++ % 2 ? '#123' : '#124'; g.fillRect(0, 0, 640, 480); }, 40);
  await sleep(3000); rec.stop(); clearInterval(iv); await new Promise(r => rec.onstop = r);
  const load = async (blob, name, type) => { const dt = new DataTransfer(); dt.items.add(new File([blob], name, {type})); $('file').files = dt.files; $('file').dispatchEvent(new Event('change')); await sleep(3000); };
  const place = async () => { $('manual').click(); await sleep(200); const cv = document.querySelector('canvas#cv') || $('cv'); const r = cv.getBoundingClientRect();
    for (const [x, y] of [[.55,.2],[.5,.3],[.5,.45],[.6,.45],[.65,.45],[.47,.55],[.47,.72],[.47,.9]]) { cv.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 1, clientX: r.left + r.width * x, clientY: r.top + r.height * y})); cv.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 1})); await sleep(60); } await sleep(300); };
  localStorage.clear(); $('newA').click(); location.hash = 'photo'; __trunk = 30; await sleep(300);
  await load(new Blob(parts, {type: 'video/webm'}), 'a.webm', 'video/webm');
  $('clipBtn').click(); await sleep(800); for (let k = 0; k < 200 && $('clipBtn').disabled; k++) await sleep(200); await sleep(1200);
  log('1 analyzed', await line());
  await place(); log('2 manual on frame', `${await line()} | score=${$('rNum').textContent}`);
  $('save').click(); log('2 history', JSON.parse(localStorage.getItem('ergo2h'))[0].model);
  $('tl').children[3].click(); await sleep(900); log('3 other frame', await line());
  __trunk = null; $('detectBtn').click(); await sleep(1500); log('4 detect fails on frame', await line());
  __trunk = 30; $('tl').children[5].click(); await sleep(900);
  $('modelSel').value = 'lite'; $('modelSel').dispatchEvent(new Event('change')); await sleep(500);
  $('detectBtn').click(); await sleep(1500); log('5 frame redetected with lite', await line());
  $('tl').children[6].click(); await sleep(900); log('6 other frame', await line());
  $('tl').children[2].click(); await sleep(900); await place(); $('scrub').value = 2; $('scrub').dispatchEvent(new Event('input')); await sleep(900); log('6b scrub after manual', await line());
  // ภาพนิ่ง: วางจุดเองทั้งภาพ = ไม่ได้ใช้ AI
  $('newA').click(); location.hash = 'photo'; await sleep(300);
  const png = await new Promise(r => c.toBlob(r, 'image/png')); await load(png, 'a.png', 'image/png');
  log('7 still AI', await line()); await place(); log('8 still manual', await line());
  log('err', JSON.stringify(__err));
  return out.join(String.fromCharCode(10));
})()
