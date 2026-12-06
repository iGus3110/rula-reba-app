(async () => { const log = []; try {
  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  const txt = id => $(id).textContent.replace(/\s+/g, ' ').trim();
  const say = (k, v) => log.push(k + ': ' + v);
  localStorage.clear();
  // 1 live
  $('camOpen').click(); await sleep(2500);
  say('1 cam visible', !$('cam').hidden); say('1 info', txt('camInfo')); say('1 live score', txt('lNum')); say('1 views', txt('views'));
  say('1 disabled save/pick/rec', [$('save').disabled, $('pick').disabled, $('recBtn').disabled]);
  __trunk = 40; await sleep(2000); say('1 trunk input', $('n_trunk').value); say('1 holds', txt('holds'));
  // 2 record 10 -> 70 -> 0 -> nobody
  __trunk = 10; await sleep(800); $('recBtn').click(); await sleep(1500);
  say('2 vType/face locked', [$('vType').disabled, $('camFace').disabled]);
  __trunk = 70; await sleep(1500); __trunk = 0; await sleep(1500); __trunk = null; await sleep(600); say('2 info', txt('camInfo')); __trunk = 0; await sleep(300);
  $('recBtn').click(); await sleep(800);
  say('2 cam hidden', $('cam').hidden); say('2 tracks', __streams.flatMap(s => s.getTracks().map(t => t.readyState)));
  say('2 status', txt('status')); say('2 score', txt('rNum')); say('2 trunk shown (worst, raw)', $('n_trunk').value);
  say('2 tlsum', txt('tlsum')); say('2 expo', txt('expo')); say('2 clipSum', txt('clipSum')); say('2 bars', $('tl').children.length);
  say('2 vidCtl hidden / vid on', [$('vidCtl').hidden, $('vid').classList.contains('on')]);
  // 3 method switch, bar click, back
  chooseMethod('reba'); await sleep(300); say('3 REBA score', txt('rNum') + ' | ' + txt('tlsum'));
  chooseMethod('rula'); await sleep(200);
  $('trunkTwist').click(); await sleep(200); say('3 with twist', txt('rNum') + ' | ' + txt('tlsum')); $('trunkTwist').click();
  $('tl').children[1].click(); await sleep(300); say('3 after bar click score', txt('rNum'));
  [...$('tl').querySelectorAll('i:not(.na)')].reduce((b, e) => parseFloat(e.style.height) > parseFloat(b.style.height) ? e : b).click(); await sleep(300); say('3 back to worst', txt('rNum'));
  $('save').click(); await sleep(200); const h = ergoStore.assessments()[0];
  say('3 saved', JSON.stringify({score: h.score, trunk: h.ang.trunk, thumb: h.thumb.slice(0, 22), len: h.thumb.length, clips: h.clips}));
  window.__shotMain = $('cv').toDataURL('image/jpeg', .5).length;
  // 4 close without record removes the live view; front type disables record
  const before = $('views').querySelectorAll('[data-v]').length;
  $('camOpen').click(); await sleep(1500); $('vType').value = 'F'; $('vType').dispatchEvent(new Event('change')); await sleep(800);
  say('4 F rec disabled', $('recBtn').disabled);
  $('vType').value = 'L'; $('vType').dispatchEvent(new Event('change')); await sleep(500);
  $('camFace').value = 'user'; $('camFace').dispatchEvent(new Event('change')); await sleep(1500); say('4 after switch camera', txt('camInfo'));
  $('camClose').click(); await sleep(500);
  say('4 views before/after', [before, $('views').querySelectorAll('[data-v]').length]);
  say('4 live tracks left', __streams.flatMap(s => s.getTracks()).filter(t => t.readyState === 'live').length);
  // 5 hold over 60 s (clock accelerated)
  $('camOpen').click(); await sleep(1500); __trunk = 40; await sleep(800); $('recBtn').click(); __speed = 700;
  await sleep(7000); say('5 holds', txt('holds')); say('5 alert', txt('holdAlert')); __speed = 0; $('camClose').click(); await sleep(800);
  say('5 status', txt('status')); say('5 expo', txt('expo'));
  // 6 errors
  for (const n of ['NotAllowedError', 'NotFoundError', 'NotReadableError']) { __deny = n; $('camOpen').click(); await sleep(400); say('6 ' + n, txt('status') + ' | btn ' + !$('camOpen').disabled + ' pick ' + !$('pick').disabled); }
  __deny = null;
  // 7 close while opening, preset while recording
  $('camOpen').click(); $('camClose').click(); await sleep(1200); say('7 live tracks', __streams.flatMap(s => s.getTracks()).filter(t => t.readyState === 'live').length);
  $('camOpen').click(); await sleep(1500); $('recBtn').click(); await sleep(500); document.querySelector('[data-p="0"]').click(); await sleep(500);
  say('7 preset clears', [$('cam').hidden, $('views').children.length, __streams.flatMap(s => s.getTracks()).filter(t => t.readyState === 'live').length, $('save').disabled]);
  say('overlap sends', __overlap); say('errors', JSON.stringify(__err));
  // screenshot state: live + recording
  location.hash = 'photo'; __trunk = 45; $('camOpen').click(); await sleep(2500); $('recBtn').click(); await sleep(2500);
  } catch (e) { log.push('FAIL ' + e.stack); }
  return log.join('\n');
})()
