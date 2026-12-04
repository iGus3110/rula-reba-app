(async () => {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  const R = n => document.querySelector(`input[name=hasLoad][value=${n}]`), out = [];
  const set = v => { $('loadKg').value = v; $('loadKg').dispatchEvent(new Event('input', {bubbles: true})); };
  const go = async h => { location.hash = h; await sleep(200); };
  const shown = id => $(id).offsetParent !== null || getComputedStyle($(id)).display !== 'none' && !$(id).hidden;
  const items = id => [...$(id).querySelectorAll('li')].filter(li => li.textContent.includes('ระบุว่ามีการยก')).map(li => li.className + (li.textContent.startsWith('✕') ? '' : '')).join(',');
  const log = async n => {
    await go('info'); const a = `step1=${!$('loadWarn').hidden}`;
    const b = `qc=[${items('qc')}] result=[${items('rQc')}] caution=${$('rCaution').textContent || '-'}`;
    await go('factors'); const c = `step3caution=${getComputedStyle($('lCaution')).display} step3="${$('loadView').textContent}" step3hasWarnWords=${/⚠|ยังไม่ได้|ควรระวัง/.test($('p-factors').innerText)}`;
    await go('info'); out.push(`${n}: ${a} ${b} ${c} backDisplay=${getComputedStyle($('lCaution')).display}`);
  };
  localStorage.clear(); $('newA').click(); await log('initial');
  R('yes').click(); await log('yes 0');
  set(''); await log('yes blank');
  set(5); await log('yes 5');
  set(0); await log('back to 0');
  out.push('text: ' + $('loadWarn').textContent + ' | color ' + getComputedStyle($('loadWarn')).color);
  R('no').click(); await log('no');
  R('yes').click(); await log('yes again');
  $('save').click(); await go('history'); out.push('history: ' + $('hlist').textContent.includes('มีข้อควรระวัง'));
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; c.getContext('2d').fillRect(0, 0, 640, 480);
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), dt = new DataTransfer();
  dt.items.add(new File([blob], 'a.png', {type: 'image/png'})); dt.items.add(new File([blob], 'b.png', {type: 'image/png'}));
  await go('photo'); $('file').files = dt.files; $('file').dispatchEvent(new Event('change')); await sleep(2500);
  out.push(`two views: qc=${$('qc').textContent.split('ระบุว่ามีการยก').length - 1} result=${$('rQc').textContent.split('ระบุว่ามีการยก').length - 1}`);
  out.push('errors ' + JSON.stringify(window.__err));
  await go('info'); $('loadBox').scrollIntoView({block: 'center'}); await sleep(300);
  return out.join('\n');
})()
