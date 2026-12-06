(async () => {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s);
  const out = [], log = (n, v) => out.push(n + ': ' + v), go = async h => { location.hash = h; await sleep(200); };
  let asks = [], answer = true; window.confirm = m => { asks.push(m); return answer; };
  const vis = el => el.offsetParent !== null;
  const ids = (sel, root) => [...root.querySelectorAll(sel)].filter(vis).map(e => e.id).join(',');
  const load = () => q('input[name=hasLoad]:checked')?.value || '(none)';
  const state = () => `m=${document.body.className.match(/rula|reba/)[0]} bar="${$('mbar').textContent}" acc=${getComputedStyle($('mbar')).backgroundColor} load=${load()} scale=[${[...$('rScale').querySelectorAll('i')].map(i => i.textContent + (i.className ? '*' : '')).join(' ')}] score=${$('rNum').textContent}`;
  localStorage.clear(); $('newA').click(); await go('info');
  log('rula init', state());
  await go('photo'); log('rula angles', ids('.ang, .grp', $('angles')));
  await go('factors'); log('rula factors', `A=${ids('fieldset', $('gA'))} B=${ids('fieldset', $('gB'))} X=${ids('fieldset', $('gX'))}`);
  await go('info'); chooseMethod('reba'); await sleep(200); log('switch clean', `asks=${asks.length} ${state()}`);
  await go('photo'); log('reba angles', ids('.ang, .grp', $('angles')));
  await go('factors'); log('reba factors', `A=${ids('fieldset', $('gA'))} B=${ids('fieldset', $('gB'))} X=${ids('fieldset', $('gX'))}`);
  await go('info'); q('.mcard[data-pick=rula]').click(); await sleep(200); log('card back', `asks=${asks.length} ${state()}`);
  // help
  $('helpBtn').click(); for (const [n, v] of [['h1','rula'],['h2','rula'],['h3','rula']]) q(`input[name=${n}][value=${v}]`).click(); log('help rula', $('helpOut').textContent);
  q('input[name=h3][value=reba]').click(); log('help mixed', $('helpOut').textContent + ' | ' + $('helpUse').textContent);
  // งานค้างอยู่ก็สลับทันที ไม่ถาม (เจ้าของสั่ง 2026-12-07)
  $('n_trunk').value = 30; $('n_trunk').dispatchEvent(new Event('input')); $('helpUse').click(); await sleep(150);
  log('dirty switch', `asks=${asks.length} ${state()}`); if (asks.length || !document.body.classList.contains('reba')) log('FAIL', 'switch asked or did not switch');
  q('.mcard[data-pick=reba]').click(); log('same', `asks=${asks.length}`);
  chooseMethod('rula'); await sleep(150);
  // alt
  await go('result'); const before = $('rNum').textContent; $('altBtn').click(); await sleep(200);
  log('alt', `main=${before}/${$('rNum').textContent} reba=${Ergo.reba({neck:5,trunk:30,upperArm:10,elbow:80,wrist:0,knee:0}, {legsSupported:true, coupling:''}).score} :: ${$('alt').textContent.replace(/\s+/g,' ')}`);
  // weight: default and explicit
  await go('info'); log('rula label', [...$('loadBox').querySelectorAll('[data-m=rula]')].map(e => vis(e)).join(','));
  q('input[name=hasLoad][value=yes]').click(); log('yes label', q('label[for=loadKg]').innerText);
  chooseMethod('reba'); await sleep(150); log('explicit kept', load()); log('reba label', q('label[for=loadKg]').innerText); chooseMethod('rula'); await sleep(150);
  // workstation
  $('newA').click(); await sleep(150); await go('factors'); const s0 = $('rNum').textContent; $('ws_chair').click(); $('ws_screen').click(); await sleep(200);
  log('ws', `score ${s0}->${$('rNum').textContent} recs=${[...$('recs').querySelectorAll('b')].map(b => b.textContent).join(' / ')} step3warn=${/⚠|ควรระวัง/.test($('p-factors').innerText)}`);
  await go('result'); log('rWs', $('rWs').textContent); $('copy').click(); await sleep(200); log('report', ($('rep').value.match(/.*(สถานีงาน|ไม่มีการยก).*/g) || ['clipboard']).join(' / '));
  $('save').click(); await sleep(200); const h = ergoStore.assessments()[0]; log('saved', `${h.o.hasLoad}|${h.o.loadAuto}|${h.o.ws}`);
  const draft = JSON.parse(localStorage.getItem('ergo2')).o; log('draft', `${draft.hasLoad}|${draft.loadAuto}|${draft.ws}`);
  $('newA').click(); await sleep(150); log('cleared', `${$('ws_chair').checked}`);
  await go('history'); q('[data-open]').click(); await sleep(300); log('reopen', `${$('ws_chair').checked},${$('ws_screen').checked} ${load()} alerts=${asks.length}`);
  $('csvBtn').click(); await sleep(200); log('csv', ($('csv').value || 'clipboard').split('\n')[1] || 'clipboard');
  // presets / mannequin
  await go('info'); const p = [...document.querySelectorAll('#presets button')]; asks = [];
  p[3].click(); await sleep(200); log('preset reba', state()); p[0].click(); await sleep(200); log('preset rula', state() + ' asks=' + asks.length);
  log('errors', JSON.stringify(window.__err));
  return out.join('\n');
})()
