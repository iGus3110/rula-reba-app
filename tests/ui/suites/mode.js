// หน้าเลือกเครื่องมือ: เปิดใหม่ขึ้นหน้านี้, NIOSH ยังกดไม่ได้, เลือกแล้วไปขั้นที่ 1, ประเมินใหม่กลับมาหน้านี้, มีงานค้างเปิดที่ขั้นที่ 1
(async () => {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  const out = [], fail = n => out.push('FAIL ' + n), on = () => document.querySelector('.panel.on').id;
  const go = async h => { location.hash = h; await sleep(200); };
  localStorage.clear(); $('newA').click(); await sleep(200);
  out.push('after newA: ' + on()); if (on() !== 'p-mode') fail('newA not on mode page');
  await go(''); out.push('empty hash, nothing in progress: ' + on()); if (on() !== 'p-mode') fail('empty hash not mode');
  const n = document.querySelector('.mcard[data-pick=niosh]'); n.click(); await sleep(100);
  out.push(`niosh disabled ${n.disabled} method ${document.body.className}`); if (!n.disabled || /niosh/.test(document.body.className)) fail('niosh clickable');
  document.querySelector('.mcard[data-pick=reba]').click(); await sleep(150);
  out.push('picked: ' + $('mbar').textContent); if (!/REBA/.test($('mbar').textContent)) fail('reba not picked');
  document.querySelector('#p-mode .next a').click(); await sleep(200);
  out.push('next: ' + on()); if (on() !== 'p-info') fail('next not info');
  $('iTask').value = 'x'; await go('nope'); out.push('bad hash with work: ' + on()); if (on() !== 'p-info') fail('in-progress not info');
  document.querySelector('.mtag').click(); await sleep(200); out.push('header link: ' + on()); if (on() !== 'p-mode') fail('header link');
  out.push('tab current: ' + document.querySelector('.tabs a[aria-current=page]').textContent);
  $('iTask').value = ''; setMethod('rula');
  out.push('errors ' + JSON.stringify(window.__err));
  return out.join('\n');
})()
