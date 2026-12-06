(async () => {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s);
  const out = [], log = (n, v) => out.push(n + ': ' + v), go = async h => { location.hash = h; await sleep(250); };
  const tags = () => ['rCoup','lCoup','mCoup'].map(i => $(i).offsetParent !== null ? 1 : 0).join('') + ' hidden=' + [$('rCoup').hidden, $('lCoup').hidden].join(',');
  const has = t => [...$('rQc').querySelectorAll('li')].filter(l => l.textContent.includes(t)).map(l => l.className).join(',') || 'none';
  localStorage.clear(); $('newA').click(); await go('info'); chooseMethod('reba'); await sleep(200);
  log('unanswered', `coup=${has('การจับ')} ${tags()}`);
  q('input[name=hasLoad][value=yes]').click(); $('loadKg').value = 8; $('loadKg').dispatchEvent(new Event('input')); await sleep(200);
  log('yes+unset', `coup=${has('ยังไม่ประเมินการจับของ')} caution="${$('rCaution').textContent}"`);
  await go('result'); log('tag result', tags()); await go('factors'); log('tag step3', tags()); await go('photo'); log('tag step2', tags());
  $('coupling').value = '1'; $('coupling').dispatchEvent(new Event('input')); await sleep(200); log('set coupling', `coup=${has('การจับ')} ${tags()}`);
  $('coupling').value = ''; $('coupling').dispatchEvent(new Event('input')); q('input[name=hasLoad][value=no]').click(); await sleep(200); log('no', `coup=${has('การจับ')} ${tags()}`);
  q('input[name=hasLoad][value=yes]').click(); chooseMethod('rula'); await sleep(200); log('rula yes', `coup=${has('การจับ')} ${tags()}`);
  // clip with a gap: person missing from 1.0 to 4.0 s
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; const g = c.getContext('2d'); let i = 0;
  const rec = new MediaRecorder(c.captureStream(30), {mimeType: 'video/webm'}), parts = []; rec.ondataavailable = e => parts.push(e.data); rec.start();
  const iv = setInterval(() => { g.fillStyle = i++ % 2 ? '#123' : '#124'; g.fillRect(0, 0, 640, 480); }, 40);
  await sleep(6000); rec.stop(); clearInterval(iv); await new Promise(r => rec.onstop = r);
  $('newA').click(); await go('photo'); __trunk = 30;
  const dt = new DataTransfer(); dt.items.add(new File([new Blob(parts, {type: 'video/webm'})], 'a.webm', {type: 'video/webm'}));
  $('file').files = dt.files; $('file').dispatchEvent(new Event('change')); await sleep(3000);
  let n = 0;
  const gapRun = async (from, to) => {
    n = 0; __order = a => { const t = n++ * 0.2; return t >= from - 0.01 && t < to - 0.01 ? [] : a; };
    $('clipBtn').click(); await sleep(800); for (let k = 0; k < 200 && $('clipBtn').disabled; k++) await sleep(200); await sleep(1200);
  };
  await gapRun(1.0, 4.0);
  log('clip', `status="${$('status').textContent}" bars=${$('tl').children.length} na=${$('tl').querySelectorAll('i.na').length}`);
  if (!q('#tl i.na')) return out.concat('calls=' + n, 'views=' + $('views').textContent.replace(/s+/g, ' '), 'clipBtn hidden=' + $('clipBtn').hidden, JSON.stringify(__err)).join(String.fromCharCode(10));
  log('na style', getComputedStyle($('tl').querySelector('i.na')).backgroundImage.slice(0, 40) + ' h=' + $('tl').querySelector('i.na').offsetHeight);
  log('tlsum', $('tlsum').textContent);
  await go('result');
  log('gap warn', [...$('rQc').querySelectorAll('li.q-warn')].map(l => l.textContent).join(' || '));
  const before = $('rNum').textContent, btn = q('#rQc [data-go]'); btn.click(); await sleep(900);
  log('jump', `before=${before} now=${$('rNum').textContent} hash=${location.hash} sel="${q('#tl i.sel')?.title}" lvl="${$('rLvl').textContent}"`);
  q('#tl i:not(.na)').click(); await sleep(900); log('back', `score=${$('rNum').textContent}`);
  navigator.clipboard.writeText = async () => {}; $('copy').click(); await sleep(300); log('report', $('rep').value.split(String.fromCharCode(10)).filter(l => /โมเดล|วัดไม่ได้/.test(l)).join(' // ') || (await navigator.clipboard.readText().catch(e => 'noclip')));
  $('save').click(); await sleep(200); const h = ergoStore.assessments()[0];
  log('history', `model=${h.model} gapItems=${h.quality.filter(x => x.text.includes('วัดไม่ได้')).length} hasGo=${h.quality.some(x => 'go' in x || 'frame' in x)}`);
  await go('history'); q('[data-open]').click(); await sleep(400);
  log('reopen', `buttons=${document.querySelectorAll('#rQc [data-go]').length}`);
  // short gap: no warning
  $('newA').click(); await go('photo'); const dt2 = new DataTransfer(); dt2.items.add(new File([new Blob(parts, {type: 'video/webm'})], 'b.webm', {type: 'video/webm'}));
  $('file').files = dt2.files; $('file').dispatchEvent(new Event('change')); await sleep(3000);
  n = 0; __order = a => { const t = n++ * 0.2; return t >= 0.99 && t < 2.49 ? [] : a; };
  $('clipBtn').click(); await sleep(800); for (let k = 0; k < 200 && $('clipBtn').disabled; k++) await sleep(200); await sleep(1200);
  log('short gap', `na=${$('tl').querySelectorAll('i.na').length} warn=${has('มีช่วงที่วัดไม่ได้')}`);
  log('step3 warns', (await go('factors'), [...$('p-factors').querySelectorAll('.ctag, .q-warn')].filter(e => e.offsetParent !== null).length));
  log('err', JSON.stringify(__err));
  return out.join('\n');
})()
