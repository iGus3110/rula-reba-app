// ชุดทดสอบคะแนน RULA/REBA ใช้ score.js ตัวจริง ไม่ต้องติดตั้งแพ็กเกจเพิ่ม: node tests/score.test.js
const path = require('path');
const { rula, reba } = require(path.join(__dirname, '..', 'score.js'));

let passed = 0, failed = 0;
function check(name, actual, expected) {
  if (actual === expected) passed++;
  else { failed++; console.error(`FAIL ${name}: ได้ ${actual} ควรเป็น ${expected}`); }
}

// ค่าที่ไม่ได้ระบุใน opts เป็น false/0
const CASES = [
  { name: 'neutral', ang: { neck: 5, trunk: 0, upperArm: 10, elbow: 80, wrist: 0, knee: 0 }, o: { legsSupported: true },
    rula: 1, reba: 1 },
  { name: 'laptop', ang: { neck: 35, trunk: 15, upperArm: 15, elbow: 90, wrist: 20, knee: 90 }, o: { legsSupported: true, muscleStatic: true },
    rula: 4, reba: 4, rulaSteps: { A: 2, B: 3, C: 3, D: 4 } },
  { name: 'bentLift', ang: { neck: 25, trunk: 75, upperArm: 70, elbow: 15, wrist: 10, knee: 10 }, o: { legsSupported: true, loadKg: 12, coupling: 1, actRapid: true },
    rula: 7, reba: 10, rulaSteps: { force: 2 }, rebaSteps: { TA: 5, TB: 4, A: 7, B: 5, TC: 9 } },
  { name: 'squatLift', ang: { neck: 10, trunk: 25, upperArm: 20, elbow: 30, wrist: 10, knee: 90 }, o: { legsSupported: true, loadKg: 12, coupling: 1 },
    rula: 5, reba: 7 },
  { name: 'overhead', ang: { neck: -25, trunk: -10, upperArm: 130, elbow: 20, wrist: 25, knee: 0 }, o: { shoulderRaised: true, legUnstable: true, loadKg: 3 },
    rula: 7, reba: 8 }
];

for (const c of CASES) {
  const r = rula({ ...c.ang }, { ...c.o }), b = reba({ ...c.ang }, { ...c.o });
  check(`${c.name} RULA`, r.score, c.rula);
  check(`${c.name} REBA`, b.score, c.reba);
  for (const [k, v] of Object.entries(c.rulaSteps || {})) check(`${c.name} RULA ${k}`, r.steps[k], v);
  for (const [k, v] of Object.entries(c.rebaSteps || {})) check(`${c.name} REBA ${k}`, b.steps[k], v);
}

// ขอบเขตคะแนน: สุ่มมุมและปัจจัยด้วยเมล็ดคงที่ (ผลซ้ำได้ทุกครั้ง)
let seed = 12345;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const FLAGS = ['shoulderRaised', 'abducted', 'armSupported', 'acrossMidline', 'wristDeviated', 'wristTwistEnd', 'neckTwist', 'neckSide',
  'trunkTwist', 'trunkSide', 'seatedSupported', 'legsSupported', 'legUnstable', 'sitting', 'muscleStatic', 'shock', 'loadStatic', 'actStatic', 'actRepeat', 'actRapid'];
const outside = [];
const inRange = (ang, o) => {
  const r = rula(ang, o).score, b = reba(ang, o).score;
  if (!(Number.isInteger(r) && r >= 1 && r <= 7 && Number.isInteger(b) && b >= 1 && b <= 15)) outside.push({ ang, o, rula: r, reba: b });
};
const N_RANDOM = 20000;
for (let i = 0; i < N_RANDOM; i++) {
  const ang = { neck: int(-90, 120), trunk: int(-90, 150), upperArm: int(-180, 180), elbow: int(0, 180), wrist: int(-90, 90), knee: int(0, 180) };
  const o = { loadKg: int(0, 60), coupling: int(0, 3) };
  for (const f of FLAGS) o[f] = rnd() < 0.5;
  inRange(ang, o);
}
// สุดขอบ: ทุกปัจจัยเปิดและปิดทั้งหมด กับมุมต่ำสุด/สูงสุด
for (const on of [false, true]) for (const v of [-180, 0, 180]) {
  const o = { loadKg: on ? 100 : 0, coupling: on ? 3 : 0 };
  for (const f of FLAGS) o[f] = on;
  inRange({ neck: v, trunk: v, upperArm: v, elbow: v, wrist: v, knee: v }, o);
}
check(`ขอบเขตคะแนน RULA 1–7 / REBA 1–15 (${N_RANDOM + 6} กรณี) จำนวนที่หลุดขอบ`, outside.length, 0);
if (outside.length) console.error(JSON.stringify(outside[0]));

console.log(`${failed ? 'ไม่ผ่าน' : 'ผ่าน'}: ${passed} ผ่าน, ${failed} ไม่ผ่าน`);
process.exit(failed ? 1 : 0);
