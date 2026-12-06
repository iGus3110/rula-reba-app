(async () => { const log = []; try {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  const say = (k, v) => log.push(k + ': ' + v);
  const lines = id => [...$(id).querySelectorAll('li')].map(li => li.className.slice(2, 3).toUpperCase() + ' ' + li.querySelector('b').textContent).join(' || ');
  const state = () => `num=${$('rNum').textContent} save=${!$('save').disabled} :: ${lines('qc')}`;
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; c.getContext('2d').fillRect(0, 0, 640, 480);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  async function add(mod, trunk = 30) {
    window.__mod = mod; __trunk = trunk;
    const dt = new DataTransfer(); dt.items.add(new File([blob], 'a.png', {type: 'image/png'}));
    $('file').files = dt.files; $('file').dispatchEvent(new Event('change')); await sleep(900);
  }
  async function one(name, mod, trunk) { $('newA').click(); location.hash = 'photo'; await sleep(50); await add(mod, trunk); say(name, state()); }
  localStorage.clear(); $('newA').click(); location.hash = 'photo'; await sleep(100);
  say('00 empty', state());
  await one('01 good', null);
  await one('02 no person', null, null);
  say('02 steps/chips/s_', JSON.stringify([$('steps').innerHTML, $('chips').innerHTML, $('s_trunk').textContent, $('lNum').textContent, $('views').querySelector('em')?.textContent]));
  await one('03 elbow hidden', L => L[13].visibility = .3);
  await one('04 knee hidden RULA', L => L[25].visibility = .3);
  chooseMethod('reba'); say('04 knee hidden REBA', state()); chooseMethod('rula');
  await one('05 fingers', L => L[17].visibility = .2);
  const shoulders = d => L => { L[12].x = L[11].x + d / 640; L[24].x = L[23].x + d / 640; };
  await one('06 oblique', shoulders(48), 0);
  await one('07 front chosen L', shoulders(90), 0);
  $('vType').value = 'L'; $('vType').dispatchEvent(new Event('change')); say('07 forced L', state());
  await one('08 side chosen F', null); $('vType').value = 'F'; $('vType').dispatchEvent(new Event('change')); say('08 F', state());
  await one('09 wrong side', null); $('vType').value = 'R'; $('vType').dispatchEvent(new Event('change')); say('09 R', state());
  await one('10 foot cut', L => L[27].y = .995); say('10 RULA no foot warn', ''); chooseMethod('reba'); say('10 REBA', state()); chooseMethod('rula');
  await one('11 far', L => L.forEach(p => { p.x = .5 + (p.x - .5) * .45; p.y = .5 + (p.y - .5) * .45; }));
  await one('12 odd elbow', L => { L[15] = {...L[11], y: L[11].y + 5 / 480}; L[13] = {...L[11], y: L[11].y + 20 / 480}; });
  // drag to confirm a hidden joint
  await one('13 before drag', L => L[13].visibility = .3);
  const cv = $('cv'), rc = cv.getBoundingClientRect(), px = (x, y) => ({clientX: rc.left + x * rc.width / 640, clientY: rc.top + y * rc.height / 480, pointerId: 1, bubbles: true});
  const sx = 300 + Math.sin(Math.PI / 6) * 120, sy = 260 - Math.cos(Math.PI / 6) * 120;
  cv.setPointerCapture = () => {};
  cv.dispatchEvent(new PointerEvent('pointerdown', px(sx, sy + 70))); cv.dispatchEvent(new PointerEvent('pointermove', px(sx + 3, sy + 72))); cv.dispatchEvent(new PointerEvent('pointerup', px(sx + 3, sy + 72)));
  say('13 after drag', state());
  // manual placement
  await one('14 manual start', null, null); $('manual').click(); await sleep(50); say('14 placing', state());
  [[320,100],[300,150],[300,220],[360,225],[385,225],[290,270],[300,350],[300,440]].forEach(p => { cv.dispatchEvent(new PointerEvent('pointerdown', px(...p))); });
  say('14 placed', state());
  // info items
  await one('15 info REBA', null); chooseMethod('reba'); say('15 REBA', state());
  document.querySelector('input[name=hasLoad][value=no]').click(); $('coupling').value = '0'; $('coupling').dispatchEvent(new Event('input')); $('trunkTwist').click(); say('15 filled', state()); chooseMethod('rula');
  // two sides, one bad
  await one('16 side1', null); await add(L => L[13].visibility = .1); say('16 bad selected', state());
  say('16 sides', $('sides').textContent.replace(/\s+/g, ' ').slice(0, 200)); say('16 badges', [...$('views').querySelectorAll('.vw')].map(b => (b.querySelector('em')?.textContent || '-') + '/' + (b.querySelector('b')?.textContent || '')).join(' '));
  // warn -> caution, report, save, history, csv
  await one('17 warn result', L => L[17].visibility = .2);
  location.hash = 'result'; await sleep(200);
  say('17 caution', $('rCaution').textContent + ' | live ' + $('lCaution').textContent); say('17 rQc', lines('rQc'));
  navigator.clipboard.writeText = async t => { window.__clip = t; };
  $('copy').click(); await sleep(100); say('17 report', __clip.replace(/\n/g, ' / '));
  $('save').click(); await sleep(200); const h = ergoStore.assessments()[0]; say('17 saved quality', h.quality.map(q => q.level).join(','));
  location.hash = 'history'; await sleep(200); say('17 history', $('hlist').querySelector('.t').textContent);
  $('csvBtn').click(); await sleep(100); say('17 csv', __clip.split('\n')[1].slice(-170));
  $('hlist').querySelector('[data-open]').click(); await sleep(200); say('17 reopened', lines('rQc') + ' | ' + $('rCaution').textContent);
  // blocked report
  await one('18 blocked', null, null); $('copy').click(); await sleep(100); say('18 report', __clip.replace(/\n/g, ' / ').slice(0, 260));
  // recording: 40% unmeasurable, jumps, hidden-joint frames with extreme angle are not "worst"
  $('newA').click(); location.hash = 'photo'; window.__mod = null; __trunk = 10; $('camOpen').click(); await sleep(1200); $('recBtn').click(); await sleep(1200);
  __trunk = 80; window.__mod = L => L[13].visibility = .1; await sleep(1200); say('19 live blocked', `num=${$('lNum').textContent} info=${$('camInfo').textContent}`);
  window.__mod = null; await sleep(300); __trunk = 5; await sleep(300); __trunk = 75; await sleep(500); __trunk = 5; await sleep(400); $('recBtn').click(); await sleep(500);
  say('19 after rec', state()); say('19 worst trunk', $('n_trunk').value + ' / ' + $('tlsum').textContent);
  say('errors', JSON.stringify(__err));
  location.hash = 'photo'; await one('20 shot', L => { L[17].visibility = .2; shoulders(48)(L); }, 20); await add(L => L[13].visibility = .1); $('views').querySelector('[data-v="0"]').click(); $('qc').scrollIntoView({block: 'center'}); await sleep(300);
 } catch (e) { log.push('FAIL ' + e.stack); }
  return log.join('\n');
})()
