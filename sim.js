/* ตัวจำลองท่าทาง: เลื่อนแถบหรือลากหุ่นด้านข้าง แล้วเห็นคะแนน RULA/REBA เปลี่ยนทันที
   ใช้สอนพนักงานว่าต้องปรับมุมแต่ละส่วนแค่ไหนถึงผ่านเกณฑ์ คิดคะแนนด้วย score.js ตัวเดียวกับหน้าประเมิน
   มุมใช้นิยามเดียวกับแอป: ลำตัวเทียบแนวดิ่ง, คอเทียบลำตัว, ต้นแขนเทียบลำตัว, ศอก/เข่าเป็นมุมงอ (0 = เหยียดตรง) */
(function () {
  const root = document.getElementById('p-sim');
  if (!root || !window.Ergo) return;
  const $ = id => document.getElementById(id);
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const NS = 'http://www.w3.org/2000/svg';

  const PARTS = [
    {k:'trunk', t:'ลำตัว', s:'ก้มไปหน้า + / เอนไปหลัง −', min:-30, max:100, p:'trunk'},
    {k:'neck', t:'คอ', s:'ก้มเทียบลำตัว + / เงย −', min:-40, max:60, p:'neck'},
    {k:'upperArm', t:'ต้นแขน', s:'ยกไปหน้า + / ไปหลัง −', min:-50, max:180, p:'upperArm'},
    {k:'elbow', t:'ข้อศอก', s:'มุมงอศอก', min:0, max:150, p:'lowerArm'},
    {k:'wrist', t:'ข้อมือ', s:'งอข้อมือ + / กระดก −', min:-60, max:60, p:'wrist'},
    {k:'knee', t:'เข่า', s:'มุมงอเข่า', min:0, max:120, p:'legs'}
  ];
  const BYK = Object.fromEntries(PARTS.map(p => [p.k, p]));
  const MAXP = {rula:{upperArm:6,lowerArm:3,wrist:4,neck:6,trunk:6,legs:2}, reba:{upperArm:6,lowerArm:2,wrist:3,neck:3,trunk:5,legs:4}};
  const LVV = {rula:['--ok','--warn','--hi','--bad'], reba:['--ok','--ok','--warn','--hi','--bad']};
  const PASS = {rula:2, reba:3}; // RULA action level 1, REBA ความเสี่ยงไม่เกินระดับต่ำ
  const NEUTRAL = {trunk:0, neck:5, upperArm:10, elbow:80, wrist:0, knee:0};
  const PRESETS = [
    {n:'ยืนตรง (ท่าอ้างอิง)', a:NEUTRAL, sit:0, kg:0},
    {n:'ก้มหยิบของจากพื้น', a:{trunk:70, neck:25, upperArm:75, elbow:10, wrist:10, knee:10}, sit:0, kg:5},
    {n:'นั่งก้มดูโน้ตบุ๊ก', a:{trunk:15, neck:35, upperArm:15, elbow:95, wrist:20, knee:90}, sit:1, kg:0},
    {n:'เอื้อมหยิบของที่สูง', a:{trunk:-10, neck:-25, upperArm:140, elbow:20, wrist:25, knee:0}, sit:0, kg:3},
    {n:'ยืนประกอบชิ้นงานบนโต๊ะ', a:{trunk:25, neck:30, upperArm:45, elbow:60, wrist:20, knee:0}, sit:0, kg:1}
  ];

  let ang = {...PRESETS[1].a}, sitting = false, kg = 5, active = 'trunk', ghost = null, anim = 0;
  const method = () => document.body.classList.contains('reba') ? 'reba' : 'rula';
  const opts = m => m === 'rula' ? {legsSupported:1, loadKg:kg} : {legsSupported:1, sitting, loadKg:kg};
  const score = (m, a) => m === 'rula' ? Ergo.rula(a, opts('rula')) : Ergo.reba(a, opts('reba'));
  const usesPart = (m, k) => !(m === 'rula' && k === 'knee'); // RULA คิดขาจากการรองรับ ไม่ใช้มุมเข่า
  function sev(m, part, s) { if (s <= 1) return '--ok'; const r = (s - 1) / (MAXP[m][part] - 1); return r <= .34 ? '--warn' : r <= .67 ? '--hi' : '--bad'; }
  const STATUS = {'--ok':'ดี', '--warn':'เริ่มเสี่ยง', '--hi':'ควรปรับปรุง', '--bad':'ต้องปรับปรุง'};

  // ---------- markup
  $('simPresets').innerHTML = PRESETS.map((p, i) => `<button type="button" data-i="${i}">${p.n}</button>`).join('');
  $('simRows').innerHTML = PARTS.map(p => `<div class="srow" id="srow_${p.k}">
    <div class="shd"><label for="sim_${p.k}">${p.t} <small class="mut">${p.s}</small></label><output id="simv_${p.k}"></output><span class="spill" id="simp_${p.k}"></span></div>
    <input type="range" id="sim_${p.k}" min="${p.min}" max="${p.max}" step="1">
    <div class="small shint" id="simh_${p.k}"></div></div>`).join('') +
    `<div class="srow"><div class="shd"><label for="simKg">น้ำหนักที่ถือ</label><output id="simKgV"></output></div>
    <input type="range" id="simKg" min="0" max="25" step="1" class="plain"></div>`;

  // ---------- figure geometry (หันขวา, หน่วย px ใน viewBox 640×640)
  const L = {tr:150, nk:26, hr:30, ua:92, fa:84, hd:26, th:118, sh:112, ft:40};
  const up = (a, len, o) => ({x: o.x + Math.sin(a*D2R)*len, y: o.y - Math.cos(a*D2R)*len});
  const dn = (a, len, o) => ({x: o.x + Math.sin(a*D2R)*len, y: o.y + Math.cos(a*D2R)*len});
  function pose(a, sit) {
    const p = {hip:{x:0, y:0}};
    p.shoulder = up(a.trunk, L.tr, p.hip);
    p.neck = up(a.trunk + a.neck, L.nk, p.shoulder);
    p.head = up(a.trunk + a.neck, L.nk + L.hr*.85, p.shoulder);
    const ua = a.upperArm - a.trunk, fa = ua + a.elbow;
    p.elbow = dn(ua, L.ua, p.shoulder); p.wrist = dn(fa, L.fa, p.elbow); p.hand = dn(fa - a.wrist, L.hd, p.wrist);
    if (sit) { p.knee = dn(90, L.th, p.hip); p.ankle = dn(90 - a.knee, L.sh, p.knee); }
    else { p.knee = dn(a.knee/2, L.th, p.hip); p.ankle = dn(-a.knee/2, L.sh, p.knee); }
    p.toe = {x: p.ankle.x + L.ft, y: p.ankle.y};
    const floor = 615, dx = 270 - (sit ? 0 : p.knee.x/3), dy = floor - 12 - p.ankle.y; // เท้าแตะพื้นเสมอ
    for (const k in p) p[k] = {x: p[k].x + dx, y: p[k].y + dy};
    p.floor = floor; p.ua = ua; p.fa = fa;
    return p;
  }

  // ---------- drawing
  const svg = $('simSvg');
  const el = (tag, at, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); (parent || svg).appendChild(e); return e; };
  const SEG = [ // [จาก, ถึง, ส่วนที่ลากได้, ความหนา]
    ['hip','knee','knee',34], ['knee','ankle','knee',28], ['shoulder','hip','trunk',48], ['shoulder','neck','neck',18],
    ['shoulder','elbow','upperArm',26], ['elbow','wrist','elbow',22], ['wrist','hand','wrist',16]
  ];
  function line(a, b, at, parent) { return el('line', {x1:a.x, y1:a.y, x2:b.x, y2:b.y, 'stroke-linecap':'round', ...at}, parent); }
  const unit = (a, b) => { const x = b.x - a.x, y = b.y - a.y, h = Math.hypot(x, y) || 1; return {x: x/h, y: y/h}; };
  function refDir(p, k, a) { // แนวอ้างอิงของมุมแต่ละส่วน (เวกเตอร์หนึ่งหน่วยบนจอ)
    if (k === 'trunk') return {x:0, y:-1};
    if (k === 'neck') return unit(p.hip, p.shoulder);
    if (k === 'upperArm') return unit(p.shoulder, p.hip);
    if (k === 'elbow') return unit(p.shoulder, p.elbow);
    if (k === 'wrist') return unit(p.elbow, p.wrist);
    return sitting ? unit(p.hip, p.knee) : unit(p.hip, p.knee);
  }
  const PIV = {trunk:['hip','shoulder'], neck:['shoulder','neck'], upperArm:['shoulder','elbow'], elbow:['elbow','wrist'], wrist:['wrist','hand'], knee:['knee','ankle']};

  function draw() {
    const m = method(), r = score(m, ang), p = pose(ang, sitting);
    svg.textContent = '';
    const defs = el('defs', {});
    const g = el('linearGradient', {id:'simBody', gradientUnits:'userSpaceOnUse', x1:120, y1:120, x2:520, y2:620}, defs); // userSpaceOnUse: เส้นแนวนอน/ตั้งฉากไม่หาย
    el('stop', {offset:0, style:'stop-color:light-dark(#c9cfd9,#5b6472)'}, g); el('stop', {offset:1, style:'stop-color:light-dark(#8e97a6,#3a414d)'}, g);
    const pat = el('pattern', {id:'simGrid', width:30, height:30, patternUnits:'userSpaceOnUse'}, defs);
    el('path', {d:'M30 0H0V30', fill:'none', style:'stroke:var(--line)', 'stroke-width':1}, pat);
    el('rect', {x:0, y:0, width:640, height:640, fill:'url(#simGrid)'});
    el('ellipse', {cx:p.ankle.x + 15, cy:p.floor, rx:110, ry:10, style:'fill:var(--line)'});
    if (sitting) { // เก้าอี้
      el('rect', {x:p.hip.x - 50, y:p.hip.y + 20, width:115, height:12, rx:6, style:'fill:var(--mut)', opacity:.55});
      el('rect', {x:p.hip.x - 6, y:p.hip.y + 32, width:12, height:Math.max(0, p.floor - p.hip.y - 32), style:'fill:var(--mut)', opacity:.4});
    }
    if (ghost) { // ท่าก่อนปรับ เส้นประจาง ๆ
      const q = pose(ghost.a, ghost.sit), G = el('g', {opacity:.55, 'stroke-dasharray':'6 7', fill:'none', style:'stroke:var(--mut)', 'stroke-width':3});
      SEG.forEach(s => line(q[s[0]], q[s[1]], {}, G)); line(q.ankle, q.toe, {}, G);
      el('circle', {cx:q.head.x, cy:q.head.y, r:L.hr}, G);
    }
    // ขาข้างหลัง (จางกว่า ให้มีมิติ)
    const back = el('g', {opacity:.45, transform:'translate(-14 0)'});
    [['hip','knee',32],['knee','ankle',26],['ankle','toe',18]].forEach(s => line(p[s[0]], p[s[1]], {stroke:'url(#simBody)', 'stroke-width':s[2]}, back));
    const body = el('g', {});
    line(p.ankle, p.toe, {stroke:'url(#simBody)', 'stroke-width':20}, body);
    SEG.forEach(s => {
      const part = BYK[s[2]], used = usesPart(m, s[2]), c = used ? sev(m, part.p, r.parts[part.p]) : '--mut';
      const G = el('g', {'data-k':s[2], class:'sseg' + (active === s[2] ? ' on' : '')}, body);
      line(p[s[0]], p[s[1]], {stroke:'transparent', 'stroke-width':s[3] + 22}, G); // พื้นที่แตะ/ลาก
      line(p[s[0]], p[s[1]], {stroke:'url(#simBody)', 'stroke-width':s[3]}, G);
      line(p[s[0]], p[s[1]], {style:`stroke:var(${c})`, 'stroke-width':Math.max(5, s[3]*.28), opacity:used ? 1 : .5}, G);
    });
    const hc = usesPart(m, 'neck') ? sev(m, 'neck', r.parts.neck) : '--mut';
    const hg = el('g', {'data-k':'neck', class:'sseg' + (active === 'neck' ? ' on' : '')}, body);
    el('circle', {cx:p.head.x, cy:p.head.y, r:L.hr, fill:'url(#simBody)'}, hg);
    el('circle', {cx:p.head.x, cy:p.head.y, r:L.hr - 4, fill:'none', style:`stroke:var(${hc})`, 'stroke-width':4, opacity:.9}, hg);
    ['hip','knee','shoulder','elbow','wrist'].forEach(k => el('circle', {cx:p[k].x, cy:p[k].y, r:7, fill:'#fff', stroke:'#10131a', 'stroke-width':2.5, 'pointer-events':'none'}));
    // มุมของส่วนที่กำลังปรับ
    const [pk, tk] = PIV[active], piv = p[pk], ref = refDir(p, active), seg = unit(piv, p[tk]);
    const part = BYK[active], c = usesPart(m, active) ? sev(m, part.p, r.parts[part.p]) : '--mut', R = active === 'trunk' ? 70 : 44;
    const A = el('g', {'pointer-events':'none'});
    line(piv, {x: piv.x + ref.x*(R + 46), y: piv.y + ref.y*(R + 46)}, {style:'stroke:var(--ink)', 'stroke-width':2, 'stroke-dasharray':'5 5', opacity:.7}, A);
    const cross = ref.x*seg.y - ref.y*seg.x, dot = ref.x*seg.x + ref.y*seg.y, th = Math.atan2(cross, dot);
    if (Math.abs(th) > .02) el('path', {d:`M${piv.x + ref.x*R} ${piv.y + ref.y*R}A${R} ${R} 0 0 ${th > 0 ? 1 : 0} ${piv.x + seg.x*R} ${piv.y + seg.y*R}`, fill:'none', style:`stroke:var(${c})`, 'stroke-width':4}, A);
    let bx = ref.x + seg.x, by = ref.y + seg.y, bh = Math.hypot(bx, by); if (bh < .2) { bx = -ref.y; by = ref.x; bh = 1; }
    const lx = piv.x + bx/bh*(R + 30), ly = piv.y + by/bh*(R + 30);
    const txt = el('text', {x:lx, y:ly, 'text-anchor':'middle', 'dominant-baseline':'central', class:'sang', style:`fill:var(${c})`}, A);
    txt.textContent = `${Math.round(ang[active])}°`;
    svg.setAttribute('aria-label', `หุ่นจำลองท่าทาง ${PARTS.map(q => `${q.t} ${Math.round(ang[q.k])}°`).join(', ')}`);
  }

  // ---------- panel: คะแนน, แถบสีช่วงมุม, คำแนะนำ
  function bands(m, k) { // คะแนนรายส่วนของทุกมุมในช่วงแถบเลื่อน
    const p = BYK[k], out = [];
    for (let v = p.min; v <= p.max; v++) out.push(score(m, {...ang, [k]:v}).parts[p.p]);
    return out;
  }
  function nearestBest(m, k) { // มุมที่ใกล้ที่สุดซึ่งได้คะแนนรายส่วนต่ำสุด และช่วงต่อเนื่องของมุมนั้น
    const p = BYK[k], s = bands(m, k), best = Math.min(...s), cur = Math.round(ang[k]) - p.min;
    let bi = -1; for (let d = 0; d < s.length && bi < 0; d++) { if (s[cur - d] === best) bi = cur - d; else if (s[cur + d] === best) bi = cur + d; }
    let lo = bi, hi = bi; while (s[lo - 1] === best) lo--; while (s[hi + 1] === best) hi++;
    return {best, now:s[Math.max(0, Math.min(s.length - 1, cur))], v:bi + p.min, lo:lo + p.min, hi:hi + p.min, s};
  }
  function panel() {
    const m = method(), R = {rula:score('rula', ang), reba:score('reba', ang)};
    $('simScores').innerHTML = ['rula','reba'].map(k => { const r = R[k], c = LVV[k][r.level], ok = r.score <= PASS[k];
      return `<div class="scard${k === m ? ' on' : ''}" style="--c:var(${c})"><div class="shd"><b>${r.method}</b><span class="spass ${ok ? 'ok' : ''}">${ok ? '✓ ยอมรับได้' : 'ต้องปรับ'}</span></div>
        <div><span class="snum">${r.score}</span><span class="mut"> / ${r.max}</span></div><div class="small">${k === 'reba' ? `<b>${r.levelText.split(' ')[0]}</b> ${r.levelText.split(' ').slice(1).join(' ')}` : `<b>${r.levelName}</b> · ${r.levelText}`}</div></div>`; }).join('');
    PARTS.forEach(p => {
      const used = usesPart(m, p.k), info = nearestBest(m, p.k), c = used ? sev(m, p.p, info.now) : '--mut', span = p.max - p.min;
      const stops = []; let st = 0;
      for (let i = 1; i <= info.s.length; i++) if (i === info.s.length || info.s[i] !== info.s[st]) {
        const col = used ? `var(${sev(m, p.p, info.s[st])})` : 'var(--line)';
        stops.push(`${col} ${(st/span*100).toFixed(2)}%`, `${col} ${(Math.min(i, span)/span*100).toFixed(2)}%`); st = i; }
      const rng = $('sim_' + p.k); rng.style.setProperty('--band', `linear-gradient(90deg,${stops.join(',')})`);
      if (+rng.value !== Math.round(ang[p.k])) rng.value = Math.round(ang[p.k]);
      $('simv_' + p.k).textContent = `${Math.round(ang[p.k])}°`;
      const pill = $('simp_' + p.k); pill.style.setProperty('--c', `var(${c})`);
      pill.textContent = used ? `${STATUS[c]} · ${info.now}` : 'RULA ไม่ใช้';
      $('srow_' + p.k).classList.toggle('on', active === p.k);
      $('simh_' + p.k).textContent = !used ? 'RULA คิดคะแนนขาจากการรองรับขาและน้ำหนักตัว ไม่ใช้มุมเข่า'
        : info.now > info.best ? `ปรับให้อยู่ในช่วง ${info.lo}° ถึง ${info.hi}° (แถบสีเขียว) คะแนนส่วนนี้จะลดจาก ${info.now} เหลือ ${info.best}`
        : info.best > 1 ? 'ดีที่สุดเท่าที่ปรับได้ด้วยมุม ลองลดปัจจัยอื่น' : 'อยู่ในช่วงที่ดีแล้ว';
    });
    $('simKg').value = kg; $('simKgV').textContent = `${kg} กก.`;
    const fixable = PARTS.some(p => usesPart(m, p.k) && nearestBest(m, p.k).now > nearestBest(m, p.k).best);
    $('simFix').disabled = !fixable; $('simUndo').hidden = !ghost;
    const r = R[m];
    $('simNote').textContent = r.score <= PASS[m] ? `ท่านี้ผ่านเกณฑ์ ${r.method} แล้ว (ไม่เกิน ${PASS[m]} คะแนน)`
      : fixable ? `ยังไม่ผ่านเกณฑ์ ${r.method} (ต้องไม่เกิน ${PASS[m]} คะแนน) กด "ปรับให้ผ่าน" เพื่อดูท่าที่ควรเป็น หรือเลื่อนแต่ละส่วนเข้าแถบสีเขียว`
      : `ปรับมุมเต็มที่แล้วยังไม่ผ่านเกณฑ์ ${r.method} ต้องลดน้ำหนักที่ถือหรือปรับสถานีงาน`;
    $('simSit').setAttribute('aria-pressed', sitting); $('simStand').setAttribute('aria-pressed', !sitting);
  }
  const render = () => { draw(); panel(); };

  // ---------- interaction
  function animateTo(target, ms = 650) {
    cancelAnimationFrame(anim); const from = {...ang}, t0 = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 0;
    const step = now => { const u = ms ? Math.min(1, (now - t0)/ms) : 1, e = u < .5 ? 2*u*u : 1 - Math.pow(-2*u + 2, 2)/2;
      for (const k in target) ang[k] = from[k] + (target[k] - from[k])*e;
      if (u >= 1) for (const k in target) ang[k] = target[k];
      render(); if (u < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  const roundAng = () => { for (const k in ang) ang[k] = Math.round(ang[k]); };
  PARTS.forEach(p => {
    const r = $('sim_' + p.k);
    r.addEventListener('input', () => { cancelAnimationFrame(anim); active = p.k; ang[p.k] = +r.value; render(); });
    r.addEventListener('focus', () => { if (active !== p.k) { active = p.k; render(); } });
  });
  $('simKg').addEventListener('input', e => { kg = +e.target.value; render(); });
  $('simPresets').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const pr = PRESETS[b.dataset.i];
    ghost = null; sitting = !!pr.sit; kg = pr.kg; animateTo({...pr.a}); });
  $('simStand').onclick = () => { sitting = false; if (ang.knee > 40) ang.knee = 0; render(); };
  $('simSit').onclick = () => { sitting = true; if (ang.knee < 60) ang.knee = 90; render(); };
  $('simReset').onclick = () => { ghost = null; sitting = false; kg = 0; active = 'trunk'; animateTo({...NEUTRAL}); };
  $('simFix').onclick = () => { // เลื่อนทุกส่วนไปมุมที่ใกล้ที่สุดในแถบสีเขียว (เข้าไปในช่วง 3° กันค่าตกขอบ)
    roundAng(); const m = method(), target = {...ang};
    PARTS.forEach(p => { if (!usesPart(m, p.k)) return; const i = nearestBest(m, p.k); if (i.now <= i.best) return;
      target[p.k] = Math.max(i.lo, Math.min(i.hi, i.v + (i.v === i.lo ? 3 : i.v === i.hi ? -3 : 0))); });
    ghost = {a:{...ang}, sit:sitting}; animateTo(target, 900);
  };
  $('simUndo').onclick = () => { if (!ghost) return; const g = ghost; ghost = null; sitting = g.sit; animateTo({...g.a}); };

  // ลากส่วนของหุ่นโดยตรง: หมุนส่วนนั้นรอบข้อต่อให้ชี้ไปที่นิ้ว/เมาส์
  let dragK = null;
  const toSvg = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
  const norm = a => ((a + 540) % 360) - 180;
  function dragTo(e) {
    const p = pose(ang, sitting), k = dragK, q = toSvg(e), piv = p[PIV[k][0]], dx = q.x - piv.x, dy = q.y - piv.y;
    if (Math.hypot(dx, dy) < 8) return;
    const upA = Math.atan2(dx, -dy)*R2D, dnA = Math.atan2(dx, dy)*R2D;
    let v = k === 'trunk' ? upA : k === 'neck' ? upA - ang.trunk : k === 'upperArm' ? dnA + ang.trunk
      : k === 'elbow' ? dnA - p.ua : k === 'wrist' ? p.fa - dnA : sitting ? 90 - dnA : -2*dnA;
    const b = BYK[k]; ang[k] = Math.max(b.min, Math.min(b.max, Math.round(norm(v)))); render();
  }
  svg.addEventListener('pointerdown', e => { const g = e.target.closest('.sseg'); if (!g) return;
    cancelAnimationFrame(anim); roundAng(); dragK = active = g.dataset.k; svg.setPointerCapture(e.pointerId); e.preventDefault(); dragTo(e); });
  svg.addEventListener('pointermove', e => { if (dragK) dragTo(e); });
  const end = () => { dragK = null; };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);

  // ตามวิธีประเมินที่เลือกบนแถบด้านบนของแอป
  new MutationObserver(render).observe(document.body, {attributes:true, attributeFilter:['class']});
  const fig = root.querySelector('.simFig'), hdr = document.querySelector('header.top');
  const stick = () => fig.style.setProperty('--top', (hdr ? hdr.offsetHeight : 0) + 'px');
  addEventListener('resize', stick); addEventListener('hashchange', stick); stick();
  render();
})();
