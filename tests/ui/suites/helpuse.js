// @mobile #018: ตอบ "ช่วยเลือก" ครบแล้วกด "ใช้ ..." → แผงปิด การ์ดที่เลือกอยู่ในจอ ยืนยันว่าเลือกแล้ว คำตอบคงอยู่
(async () => {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms)), nl = String.fromCharCode(10);
  const cur = () => document.body.classList.contains('reba') ? 'reba' : 'rula';
  const out = [], say = (n, v) => out.push(n + ': ' + v), fail = n => out.push('FAIL ' + n);
  localStorage.clear(); $('newA').click(); setMethod('rula'); location.hash = 'mode'; await sleep(400);
  const run = async (name, ans, want) => {
    if ($('help').hidden) $('helpBtn').click();
    ans.forEach((v, i) => { const r = document.querySelector(`input[name=h${i + 1}][value=${v}]`); r.checked = true; r.dispatchEvent(new Event('change', {bubbles: true})); });
    $('helpUse').scrollIntoView({block: 'center'}); await sleep(200);
    $('helpUse').click(); await sleep(400);
    const card = document.querySelector(`.mcard[data-pick=${want}]`), r = card.getBoundingClientRect();
    const inView = r.top >= 0 && r.bottom <= innerHeight;
    const pressed = [...document.querySelectorAll('.mcard')].map(b => b.dataset.pick + '=' + b.getAttribute('aria-pressed')).join(' ');
    say(name, `method ${cur()} · help hidden ${$('help').hidden} · aria-expanded ${$('helpBtn').getAttribute('aria-expanded')} · card top ${Math.round(r.top)} bottom ${Math.round(r.bottom)} (screen ${innerHeight}) · ${pressed} · focus ${document.activeElement === card} · status "${$('mPicked').textContent}"`);
    if (cur() !== want) fail(name + ' method not chosen');
    if (!$('help').hidden) fail(name + ' help panel still open');
    if ($('helpBtn').getAttribute('aria-expanded') !== 'false') fail(name + ' aria-expanded');
    if (!inView) fail(name + ' chosen card not on screen');
    if (card.getAttribute('aria-pressed') !== 'true') fail(name + ' aria-pressed');
    if (!$('mPicked').textContent.includes(want.toUpperCase())) fail(name + ' no confirmation');
  };
  await run('01 recommend REBA', ['reba', 'reba', 'reba'], 'reba');
  await sleep(3200); say('02 confirmation after 3 s', `"${$('mPicked').textContent}"`); if ($('mPicked').textContent) fail('02 confirmation not cleared');
  // เปิดใหม่: คำตอบเดิมยังอยู่ และปุ่มใช้ยังแสดง
  $('helpBtn').click(); await sleep(200);
  const kept = ['h1', 'h2', 'h3'].map(n => document.querySelector(`input[name=${n}]:checked`)?.value).join(',');
  say('03 reopen: answers / use button', `${kept} / hidden ${$('helpUse').hidden} "${$('helpUse').textContent}"`);
  if (kept !== 'reba,reba,reba' || $('helpUse').hidden) fail('03 answers not kept');
  $('helpBtn').click(); await sleep(200);
  await run('04 recommend RULA', ['rula', 'rula', 'rula'], 'rula');
  say('err', JSON.stringify(window.__err || []));
  return out.join(nl);
})()
