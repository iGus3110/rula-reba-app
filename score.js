/* RULA (McAtamney & Corlett, 1993) และ REBA (Hignett & McAtamney, 2000)
   ตารางคะแนนตามต้นฉบับ */
(function (root) {
  const N = 5; // ช่วงยอมรับความคลาดเคลื่อนของการวัดรอบท่าตรง (องศา)

  // RULA Table A: [upperArm 1-6][lowerArm 1-3][wrist 1-4 × twist 1-2]
  const RULA_A = [
    [[1,2,2,2,2,3,3,3],[2,2,2,2,3,3,3,3],[2,3,3,3,3,3,4,4]],
    [[2,3,3,3,3,4,4,4],[3,3,3,3,3,4,4,4],[3,4,4,4,4,4,5,5]],
    [[3,3,4,4,4,4,5,5],[3,4,4,4,4,4,5,5],[4,4,4,4,4,5,5,5]],
    [[4,4,4,4,4,5,5,5],[4,4,4,4,4,5,5,5],[4,4,4,5,5,5,6,6]],
    [[5,5,5,5,5,6,6,7],[5,6,6,6,6,7,7,7],[6,6,6,7,7,7,7,8]],
    [[7,7,7,7,7,8,8,9],[8,8,8,8,8,9,9,9],[9,9,9,9,9,9,9,9]]
  ];
  // RULA Table B: [neck 1-6][trunk 1-6 × legs 1-2]
  const RULA_B = [
    [1,3,2,3,3,4,5,5,6,6,7,7],
    [2,3,2,3,4,5,5,5,6,7,7,7],
    [3,3,3,4,4,5,5,6,6,7,7,7],
    [5,5,5,6,6,7,7,7,7,7,8,8],
    [7,7,7,7,7,8,8,8,8,8,8,8],
    [8,8,8,8,8,8,8,9,9,9,9,9]
  ];
  // RULA Table C: [scoreC 1-8+][scoreD 1-7+]
  const RULA_C = [
    [1,2,3,3,4,5,5],[2,2,3,4,4,5,5],[3,3,3,4,4,5,6],[3,3,3,4,5,6,6],
    [4,4,4,5,6,7,7],[4,4,5,6,6,7,7],[5,5,6,6,7,7,7],[5,5,6,7,7,7,7]
  ];
  // REBA Table A: [neck 1-3][trunk 1-5][legs 1-4]
  const REBA_A = [
    [[1,2,3,4],[2,3,4,5],[2,4,5,6],[3,5,6,7],[4,6,7,8]],
    [[1,2,3,4],[3,4,5,6],[4,5,6,7],[5,6,7,8],[6,7,8,9]],
    [[3,3,5,6],[4,5,6,7],[5,6,7,8],[6,7,8,9],[7,8,9,9]]
  ];
  // REBA Table B: [lowerArm 1-2][upperArm 1-6][wrist 1-3]
  const REBA_B = [
    [[1,2,2],[1,2,3],[3,4,5],[4,5,5],[6,7,8],[7,8,8]],
    [[1,2,3],[2,3,4],[4,5,5],[5,6,7],[7,8,8],[8,9,9]]
  ];
  // REBA Table C: [scoreA 1-12][scoreB 1-12]
  const REBA_C = [
    [1,1,1,2,3,3,4,5,6,7,7,7],[1,2,2,3,4,4,5,6,6,7,7,8],[2,3,3,3,4,5,6,7,7,8,8,8],
    [3,4,4,4,5,6,7,8,8,9,9,9],[4,4,4,5,6,7,8,8,9,9,9,9],[6,6,6,7,8,8,9,9,10,10,10,10],
    [7,7,7,8,9,9,9,10,10,11,11,11],[8,8,8,9,10,10,10,10,10,11,11,11],[9,9,9,10,10,10,11,11,11,12,12,12],
    [10,10,10,11,11,11,11,12,12,12,12,12],[11,11,11,11,12,12,12,12,12,12,12,12],[12,12,12,12,12,12,12,12,12,12,12,12]
  ];

  const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const b = x => (x ? 1 : 0);

  function upperArmBase(a) { // ใช้ทั้ง RULA และ REBA
    if (a < -20) return 2;
    if (a <= 20) return 1;
    if (a <= 45) return 2;
    if (a <= 90) return 3;
    return 4;
  }
  const lowerArmBase = e => (e >= 60 && e <= 100 ? 1 : 2);

  function rula(ang, o) {
    const ua = cl(upperArmBase(ang.upperArm) + b(o.shoulderRaised) + b(o.abducted) - b(o.armSupported), 1, 6);
    const la = cl(lowerArmBase(ang.elbow) + b(o.acrossMidline), 1, 3);
    const w0 = Math.abs(ang.wrist) <= N ? 1 : Math.abs(ang.wrist) <= 15 ? 2 : 3;
    const wr = cl(w0 + b(o.wristDeviated), 1, 4);
    const wt = o.wristTwistEnd ? 2 : 1;
    const n0 = ang.neck < -N ? 4 : ang.neck <= 10 ? 1 : ang.neck <= 20 ? 2 : 3;
    const nk = cl(n0 + b(o.neckTwist) + b(o.neckSide), 1, 6);
    const t0 = o.seatedSupported ? 1 : ang.trunk <= N ? 1 : ang.trunk <= 20 ? 2 : ang.trunk <= 60 ? 3 : 4;
    const tr = cl(t0 + b(o.trunkTwist) + b(o.trunkSide), 1, 6);
    const lg = o.legsSupported ? 1 : 2;
    const muscle = b(o.muscleStatic);
    const kg = +o.loadKg || 0;
    let force;
    if (o.shock) force = 3;
    else if (kg < 2) force = 0;
    else if (kg <= 10) force = o.loadStatic ? 2 : 1;
    else force = o.loadStatic ? 3 : 2;
    const A = RULA_A[ua - 1][la - 1][(wr - 1) * 2 + (wt - 1)];
    const B = RULA_B[nk - 1][(tr - 1) * 2 + (lg - 1)];
    const C = A + muscle + force, D = B + muscle + force;
    const score = RULA_C[Math.min(C, 8) - 1][Math.min(D, 7) - 1];
    const lv = score <= 2 ? 0 : score <= 4 ? 1 : score <= 6 ? 2 : 3;
    return {
      method: 'RULA', score, max: 7, level: lv,
      parts: { upperArm: ua, lowerArm: la, wrist: wr, wristTwist: wt, neck: nk, trunk: tr, legs: lg },
      steps: { A, B, C, D, muscle, force },
      levelText: ['ยอมรับได้ ถ้าไม่ได้ค้างท่านี้หรือทำซ้ำเป็นเวลานาน', 'ควรตรวจสอบเพิ่มเติม อาจต้องปรับเปลี่ยน',
        'ควรตรวจสอบและปรับเปลี่ยนในเร็ว ๆ นี้', 'ต้องตรวจสอบและปรับเปลี่ยนทันที'][lv],
      levelName: ['Action level 1', 'Action level 2', 'Action level 3', 'Action level 4'][lv]
    };
  }

  function reba(ang, o) {
    const t = ang.trunk;
    let t0;
    if (Math.abs(t) <= N) t0 = 1;
    else if (t > 0) t0 = t <= 20 ? 2 : t <= 60 ? 3 : 4;
    else t0 = t >= -20 ? 2 : 3;
    const tr = cl(t0 + b(o.trunkTwist || o.trunkSide), 1, 5);
    const n0 = ang.neck < -N ? 2 : ang.neck <= 20 ? 1 : 2;
    const nk = cl(n0 + b(o.neckTwist || o.neckSide), 1, 3);
    let lg = o.legUnstable ? 2 : 1;
    if (!o.sitting) lg += ang.knee > 60 ? 2 : ang.knee >= 30 ? 1 : 0;
    lg = cl(lg, 1, 4);
    const kg = +o.loadKg || 0;
    const load = (kg < 5 ? 0 : kg <= 10 ? 1 : 2) + b(o.shock);
    const ua = cl(upperArmBase(ang.upperArm) + b(o.abducted) + b(o.shoulderRaised) - b(o.armSupported), 1, 6);
    const la = lowerArmBase(ang.elbow);
    const wr = cl((Math.abs(ang.wrist) <= 15 ? 1 : 2) + b(o.wristDeviated), 1, 3);
    const coupling = cl(+o.coupling || 0, 0, 3);
    const activity = b(o.actStatic) + b(o.actRepeat) + b(o.actRapid);
    const TA = REBA_A[nk - 1][tr - 1][lg - 1];
    const TB = REBA_B[la - 1][ua - 1][wr - 1];
    const A = TA + load, B = TB + coupling;
    const TC = REBA_C[Math.min(A, 12) - 1][Math.min(B, 12) - 1];
    const score = TC + activity;
    const lv = score <= 1 ? 0 : score <= 3 ? 1 : score <= 7 ? 2 : score <= 10 ? 3 : 4;
    return {
      method: 'REBA', score, max: 15, level: lv,
      parts: { trunk: tr, neck: nk, legs: lg, upperArm: ua, lowerArm: la, wrist: wr },
      steps: { TA, TB, A, B, TC, load, coupling, activity },
      levelText: ['ความเสี่ยงเล็กน้อย ไม่จำเป็นต้องปรับ', 'ความเสี่ยงต่ำ อาจต้องปรับเปลี่ยน',
        'ความเสี่ยงปานกลาง ควรตรวจสอบเพิ่มและปรับเปลี่ยนเร็ว ๆ นี้', 'ความเสี่ยงสูง ต้องตรวจสอบและปรับเปลี่ยนโดยเร็ว',
        'ความเสี่ยงสูงมาก ต้องปรับเปลี่ยนทันที'][lv],
      levelName: ['เล็กน้อย', 'ต่ำ', 'ปานกลาง', 'สูง', 'สูงมาก'][lv]
    };
  }

  const api = { rula, reba, N, upperArmBase, lowerArmBase };
  if (typeof module !== 'undefined') module.exports = api; else root.Ergo = api;
})(this);
