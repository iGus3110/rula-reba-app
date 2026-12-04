// @mobile #015: จอ 390x844 แบบสัมผัส ปัดบนภาพแล้วหน้าเลื่อน ไม่เด้งกลับ ลากจุดข้อต่อยังได้
(async () => {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms)), nl = String.fromCharCode(10);
  const out = window.__out = [], say = (n, v) => out.push(n + ': ' + v), fail = n => out.push('FAIL ' + n);
  const png = async () => { const c = document.createElement('canvas'); c.width = 640; c.height = 480; c.getContext('2d').fillRect(0, 0, 640, 480); return new Promise(r => c.toBlob(r, 'image/png')); };
  localStorage.clear();
  $('newA').click(); setMethod('reba'); location.hash = 'photo'; __trunk = 10;
  window.__mod = L => { window.__L = L.map(q => ({...q})); }; await sleep(300);
  const dt = new DataTransfer(); dt.items.add(new File([await png()], 'a.png', {type: 'image/png'})); $('file').files = dt.files; $('file').dispatchEvent(new Event('change')); await sleep(2500);
  const f = $('cv').getBoundingClientRect();
  say('01 viewport', `${innerWidth}x${innerHeight} image height ${Math.round(f.height)} (${Math.round(f.height / innerHeight * 100)}% of screen) score ${$('lNum').textContent}`);
  if (f.height > innerHeight * 0.56) fail('01 image taller than 55vh');
  window.scrollTo(0, scrollY + f.top - 60); await sleep(300);
  const y0 = scrollY, p = $('cv').getBoundingClientRect();
  window.__next = async () => {
    await sleep(500); const y1 = scrollY; await sleep(2000); const y2 = scrollY;
    say('02 swipe up on image: scrollY', `${y0} -> ${y1} -> after 2 s ${y2}`);
    if (!(y1 > y0 + 50)) fail('02 page did not scroll'); if (y2 < y1 - 5) fail('02 bounced back');
    // ลากจุดเข่าด้วยนิ้ว
    window.scrollTo(0, y0); await sleep(300);
    const r = $('cv').getBoundingClientRect(), k = __L[$('vType').value === 'R' ? 26 : 25], before = $('angles').innerText;
    const kx = Math.round(r.left + k.x * r.width), ky = Math.round(r.top + k.y * r.height), ys = scrollY;
    window.__next = async () => {
      await sleep(300); const moved = $('angles').innerText !== before;
      say('03 drag knee by touch', `at (${kx},${ky}) angles changed ${moved}, scrollY ${ys} -> ${scrollY}`);
      if (!moved) fail('03 joint did not move'); if (Math.abs(scrollY - ys) > 2) fail('03 page scrolled while dragging');
      // #014 กล้องสด + บันทึก: คำเตือนเปลี่ยน ปุ่มหยุดบันทึกต้องไม่ขยับ อยู่ในจอ แถบคำเตือนเปลี่ยนไม่เกิน 1 ครั้ง/วิ
      $('newA').click(); setMethod('rula'); location.hash = 'photo'; window.__mod = null; __trunk = 10; await sleep(400);
      $('camOpen').click(); await sleep(2500); $('recBtn').click(); await sleep(500);
      window.scrollTo(0, 400); await sleep(200);
      const rect = () => { const r = $('recBtn').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(','); };
      const r0 = rect(), b0 = $('recBtn').getBoundingClientRect(), mini = $('mini').getBoundingClientRect();
      say('04 stop button', `${$('recBtn').textContent} rect ${r0} (mini bar top ${Math.round(mini.top)})`);
      if (b0.bottom > innerHeight || b0.top < 0) fail('04 button off screen'); if (b0.height < 48 || b0.width < 48) fail('04 button smaller than 48 px'); if (b0.bottom > mini.top + 1) fail('04 button overlaps score bar');
      const mods = [null, L => { L[13].visibility = .3; }, null, L => { L[15].x += .4; }, null, L => L.forEach(p => { p.y = .45 + (p.y - .5) * .5; })];
      let moves = 0, changes = [], y = scrollY, shiftY = 0;
      const mo = new MutationObserver(() => changes.push(performance.now())); mo.observe($('qbar'), {childList: true, characterData: true, subtree: true});
      for (let i = 0; i < 60; i++) {
        window.__mod = mods[Math.floor(i / 5) % mods.length]; __trunk = i % 17 === 16 ? null : 10;
        await sleep(100);
        if (rect() !== r0) moves++;
        if (scrollY !== y) shiftY++;
      }
      mo.disconnect();
      const gaps = changes.slice(1).map((t, i) => t - changes[i]), minGap = gaps.length ? Math.round(Math.min(...gaps)) : '-';
      say('05 6 s of changing warnings', `button moved ${moves} times, bar text changes ${changes.length}, min gap ${minGap} ms, scroll changed ${shiftY}, bar height ${$('qbar').offsetHeight}`);
      if (moves) fail('05 button moved'); if (gaps.some(g => g < 950)) fail('05 bar changed faster than 1/s'); if (!changes.length) fail('05 bar never changed');
      window.__mod = null; __trunk = 10; await sleep(1200);
      $('qbar').click(); await sleep(200); const full = getComputedStyle($('qc')).display !== 'none'; $('qbar').click();
      say('06 tap bar shows full list', full); if (!full) fail('06 full list');
      window.scrollTo(0, 0); await sleep(300);
      say('err', JSON.stringify(__err));
      return out.join(nl);
    };
    const pt = (x, y) => [{x, y, id: 1}];
    return {cdp: [['Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: pt(kx, ky)}],
      ...[1, 2, 3, 4, 5, 6].map(i => ['Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: pt(kx + i * 6, ky - i * 8)}]),
      ['Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}]]};
  };
  // ปัดขึ้นที่ขอบซ้ายของภาพ (ไม่โดนจุดข้อต่อ) ด้วย touch event จริง
  const x = Math.round(p.left + 12), y = Math.round(p.top + p.height - 20);
  return {cdp: [['Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y, id: 1}]}],
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => ['Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x, y: y - i * 20, id: 1}]}]),
    ['Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}]]};
})()
