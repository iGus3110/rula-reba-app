window.__err = []; addEventListener('error', e => __err.push(e.message)); addEventListener('unhandledrejection', e => __err.push(String(e.reason)));
window.__trunk = 10; window.__off = 0; window.__speed = 0; window.__busy = 0; window.__overlap = 0;
const now0 = performance.now.bind(performance); performance.now = () => now0() + window.__off;
window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16); // headless throttles real rAF
window.__streams = [];
const gum = async () => { const c = document.createElement('canvas'); c.width = 640; c.height = 480; const g = c.getContext('2d'); let i = 0; const paint = () => { g.fillStyle = i++ % 2 ? '#456' : '#457'; g.fillRect(0, 0, 640, 480); }; paint(); setInterval(paint, 40); return c.captureStream(30); };
navigator.mediaDevices.getUserMedia = async c => { if (window.__deny) throw new DOMException('x', window.__deny); const s = await gum(); __streams.push(s); return s; };
function lms(deg) {
  const L = Array.from({length: 33}, () => ({x: .5, y: .5, z: 0, visibility: .9}));
  const t = deg * Math.PI / 180, W = 640, H = 480, set = (i, x, y) => L[i] = {x: x / W, y: y / H, z: 0, visibility: .9};
  const hip = [300, 260], sh = [hip[0] + Math.sin(t) * 120, hip[1] - Math.cos(t) * 120], ear = [sh[0] + Math.sin(t) * 40, sh[1] - Math.cos(t) * 40];
  set(23, ...hip); set(11, ...sh); set(7, ...ear); set(0, ear[0] + 20, ear[1]);
  set(13, sh[0], sh[1] + 70); set(15, sh[0] + 65, sh[1] + 72); set(17, sh[0] + 90, sh[1] + 72); set(19, sh[0] + 90, sh[1] + 72);
  set(25, 300, 350); set(27, 300, 440);
  [[7,8],[11,12],[13,14],[15,16],[17,18],[19,20],[23,24],[25,26],[27,28]].forEach(([l, r]) => L[r] = {...L[l], x: L[l].x + 4 / W, visibility: .6});
  if (window.__mod) __mod(L);
  return L;
}

window.confirm = () => true;
// ตัวตรวจจับจำลองแบบ Tasks Vision: __trunk = มุมลำตัว (null = ไม่พบคน), __n = จำนวนคน
window.__n = 1; window.__made = []; window.__calls = {IMAGE: 0, VIDEO: 0}; window.__lastTs = 0; window.__tsBad = 0;
const result = () => { __off += __speed; if (__trunk === null) return {landmarks: [], worldLandmarks: []};
  const all = Array.from({length: __n}, (_, k) => lms(__trunk).map(p => ({...p, x: p.x + k * .3 * (__people ? __people[k] ?? 1 : 1)})));
  return {landmarks: window.__order ? __order(all) : all, worldLandmarks: []}; };
window.__people = null; window.__order = null;
const Fake = {FilesetResolver: {forVisionTasks: async () => ({})}, PoseLandmarker: {createFromOptions: async (f, o) => {
  if (window.__noGPU && o.baseOptions.delegate === 'GPU') throw new Error('no gpu');
  __made.push(`${o.runningMode}:${o.baseOptions.delegate}:${o.baseOptions.modelAssetBuffer.length}:${o.numPoses}`);
  return {detect: () => { __calls.IMAGE++; return result(); }, detectForVideo: (s, ts) => { __calls.VIDEO++; if (ts <= __lastTs) __tsBad++; __lastTs = ts; return result(); }, close() {}};
}}};
Object.defineProperty(window, 'Vision', {configurable: true, get: () => Fake, set: () => {}});
