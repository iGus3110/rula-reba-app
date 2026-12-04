// #007: ความละเอียดภาพ อุปกรณ์ประมวลผล และที่มาเช็กลิสต์สถานีงาน
(async () => {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms)), nl = String.fromCharCode(10);
  const out = [], log = (n, v) => out.push(n + ': ' + v);
  let copied = ''; navigator.clipboard.writeText = async t => { copied = t; };
  const report = async () => { $('copy').click(); await sleep(250); return copied.split(nl).filter(l => l.startsWith('โมเดล') || l.startsWith('ความละเอียด')).join(' // '); };
  const png = async (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').fillRect(0, 0, w, h); return new Promise(r => c.toBlob(r, 'image/png')); };
  const load = async (files) => { const dt = new DataTransfer(); files.forEach(f => dt.items.add(f)); $('file').files = dt.files; $('file').dispatchEvent(new Event('change')); await sleep(3500); };
  localStorage.clear(); $('newA').click(); location.hash = 'photo'; __trunk = 30; await sleep(300);
  log('no image', await report());
  await load([new File([await png(640, 480)], 'a.png', {type: 'image/png'})]); log('one', await report());
  await load([new File([await png(2560, 1440)], 'b.png', {type: 'image/png'})]); log('two (second downscaled)', await report());
  location.hash = 'result'; await sleep(400); $('save').click(); const h = JSON.parse(localStorage.getItem('ergo2h'))[0]; log('history', `res=${h.res} device=${h.device}`);
  location.hash = 'history'; await sleep(400); log('history list', $('hlist').textContent.includes('640×480'));
  $('csvBtn').click(); await sleep(300); const rows = copied.split(nl); log('csv', `cols=${rows[0].split('","').length}/${rows[1].split('","').length} head=${/ความละเอียดภาพ.*อุปกรณ์ประมวลผล/.test(rows[0])} row=${rows[1].includes('640×480') && rows[1].includes('"GPU"')}`);
  document.querySelector('[data-open]').click(); await sleep(400); log('reopen', await report());
  $('newA').click(); await sleep(300); log('after new', await report());
  const law = 'ความร้อน แสงสว่าง และเสียง พ.ศ. 2559';
  log('law text', [$('fWs').textContent.includes(law), $('p-result').textContent.split(law).length - 1]);
  log('err', JSON.stringify(__err));
  return out.join(nl);
})()
