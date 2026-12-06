// หุ่นในขั้นที่ 2 (ไม่มีภาพ): ตัวสีเทา + แถบสีระดับความเสี่ยงตรงกลาง (ตรวจที่หน้าแข้ง) เท้า ทั้ง RULA นั่ง / REBA ยืน นั่ง หันซ้าย ท่าเสี่ยงสูง
// บรรทัด IMG เป็นภาพ canvas (data URL) ไว้เปิดดูด้วยตา
(async () => {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  const out = [], fail = n => out.push('FAIL ' + n);
  const ctx = $('cv').getContext('2d');
  const px = (x, y) => [...ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3);
  const gray = c => Math.max(...c) - Math.min(...c) <= 30, vivid = c => Math.max(...c) - Math.min(...c) >= 60;
  localStorage.clear(); $('newA').click(); location.hash = 'photo'; await sleep(300);
  const check = async (name, setup) => {
    setup(); update(); await sleep(250);
    const {p} = mannequin(), m = {x: (p.knee.x + p.ankle.x) / 2, y: (p.knee.y + p.ankle.y) / 2}; // หน้าแข้ง: ไม่มีส่วนอื่นทับ
    const h = Math.hypot(p.ankle.x - p.knee.x, p.ankle.y - p.knee.y), n = {x: -(p.ankle.y - p.knee.y) / h, y: (p.ankle.x - p.knee.x) / h};
    const stripe = px(m.x, m.y), body = px(m.x + n.x * 10, m.y + n.y * 10), foot = px((p.ankle.x + p.toe.x) / 2 + 6 * Math.sign(p.toe.x - p.ankle.x), p.ankle.y);
    out.push(`${name}: ${document.body.className} · ${$('flip').textContent} · trunk ${$('n_trunk').value}° · stripe rgb(${stripe}) body rgb(${body}) foot rgb(${foot}) · score ${$('liveNum') ? $('liveNum').textContent : '-'}`);
    if (!vivid(stripe)) fail(name + ' risk stripe not coloured');
    if (!gray(body)) fail(name + ' body not gray');
    if (!gray(foot)) fail(name + ' no foot');
    out.push(`IMG ${name} ${$('cv').toDataURL('image/png')}`);
  };
  await check('01 rula-sit', () => setMethod('rula'));
  await check('02 reba-stand', () => { setMethod('reba'); $('sitting').checked = false; $('sitting').dispatchEvent(new Event('change', {bubbles: true})); });
  await check('03 reba-sit', () => { $('sitting').checked = true; $('sitting').dispatchEvent(new Event('change', {bubbles: true})); });
  await check('04 reba-stand-left', () => { $('sitting').checked = false; $('sitting').dispatchEvent(new Event('change', {bubbles: true})); $('flip').click(); });
  await check('05 reba-high-risk', () => [['trunk', 65], ['neck', 25], ['upperArm', 100]].forEach(([k, v]) => { $('n_' + k).value = v; $('n_' + k).oninput(); }));
  out.push('errors ' + JSON.stringify(window.__err));
  return out.join('\n');
})()
