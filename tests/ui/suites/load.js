(async () => {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  const R = n => document.querySelector(`input[name=hasLoad][value=${n}]`);
  const set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input', {bubbles: true})); };
  const draft = () => JSON.parse(localStorage.getItem('ergo2')).o;
  const pick = o => `${o.hasLoad}|${o.loadKg}|${o.loadType}|${o.loadStatic}|${o.shock}`;
  const info = () => $('qc').textContent.includes('ยังไม่ได้ตอบว่างานนี้');
  const out = [], log = (n, v) => out.push(n + ': ' + v);
  const reload = async () => { location.hash = 'info'; await sleep(100); };
  $('newA').click(); await reload();
  log('initial', `yes=${R('yes').checked} no=${R('no').checked} more=${$('loadMore').offsetParent !== null} info=${info()} view=${$('loadView').textContent}`);
  R('yes').click(); set('loadKg', 12); set('loadStatic', 'repeat'); $('shock').click(); await sleep(100);
  log('yes', `more=${$('loadMore').offsetParent !== null} draft=${pick(draft())} info=${info()} view=${$('loadView').textContent} score=${$('rNum').textContent} steps=${$('steps').textContent.replace(/\s+/g,' ')}`);
  $('save').click(); log('saved', pick(JSON.parse(localStorage.getItem('ergo2h'))[0].o));
  $('copy').click(); await sleep(200); log('report', ($('rep').value.match(/.*น้ำหนัก.*/g) || []).join(' / ') || 'clipboard');
  R('no').click(); await sleep(100);
  log('no', `draft=${pick(draft())} kg=${$('loadKg').value} shock=${$('shock').checked} info=${info()} score=${$('rNum').textContent} view=${$('loadView').textContent}`);
  location.hash = 'history'; await sleep(200); document.querySelector('[data-open]').click(); await sleep(300);
  log('reopen', `${pick(draft())} yes=${R('yes').checked} sel=${$('loadStatic').value}`);
  $('csvBtn').click(); await sleep(200); log('csv', $('csv').value.split('\n').slice(0,2).join(' // ') || 'clipboard');
  const p = [...document.querySelectorAll('#presets button')], res = [];
  for (const b of p) { b.click(); await sleep(150); res.push(`${b.dataset.p}:${pick(draft())}`); }
  log('presets', res.join(' ; '));
  $('newA').click(); await sleep(150); log('newA', `${pick(draft())} view=${$('loadView').textContent}`);
  location.hash = 'factors'; await sleep(200); log('step3 inputs', $('p-factors').querySelectorAll('#loadKg,#loadStatic,#shock').length + ' link=' + $('p-factors').querySelector('a[href="#info"]').textContent);
  location.hash = 'info'; await sleep(200); R('yes').click(); set('loadKg', 7); await sleep(100);
  log('errors', JSON.stringify(window.__err));
  return out.join('\n');
})()
