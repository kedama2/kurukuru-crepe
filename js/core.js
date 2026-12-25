/* Shared helpers, renderer, light, baked assets and the shop itself.
   These files are plain scripts that share one scope, so the game also opens by double-clicking index.html. */
'use strict';
document.documentElement.lang = 'ja';
const $ = (s) => document.querySelector(s);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const yen = (n) => (n < 0 ? '−¥' : '¥') + Math.abs(Math.round(n)).toLocaleString('ja-JP');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const store = {
  get(k, d) { try { const v = localStorage.getItem('kurukuru-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('kurukuru-' + k, JSON.stringify(v)); } catch (e) { /* private window: play on without saving */ } },
};
function fatal(msg) { $('#title').hidden = true; $('#noGLText').textContent = msg; $('#noGL').hidden = false; throw new Error(msg); }
if (typeof THREE === 'undefined') fatal('3Dの部品を 読みこめませんでした。インターネットに つながっているか 確かめて、ページを 開きなおしてね。');
if (!window.CREPE_ASSETS || window.CREPE_ASSETS.parts !== 8) fatal('うまく 読みこめませんでした。電波の いい所で、ページを 開きなおしてね。');
const col = (hex) => new THREE.Color(hex).convertSRGBToLinear();

/* ---------- tweens (they stop while the game is paused) */
const tweens = [];
function tween(dur, fn, done) { const t = { t: 0, dur, fn, done }; tweens.push(t); fn(0); return t; }
const wait = (sec, fn) => tween(sec, () => {}, fn);
function updateTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const t = tweens[i]; if (!t) continue;
    t.t += dt; const k = Math.min(1, t.t / t.dur); t.fn(k);
    if (k >= 1) { const j = tweens.indexOf(t); if (j >= 0) tweens.splice(j, 1); if (t.done) t.done(); }
  }
}

/* ---------- renderer */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { fatal('この端末や ブラウザでは 3D表示が つかえないみたいです。別のブラウザで ためしてみてね。'); }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.7;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#f6dccf').convertSRGBToLinear();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);

/* ---------- baked assets */
const ASSETS = window.CREPE_ASSETS;
const bytes = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const loading = { total: 0, done: 0, failed: 0 };
const geoCache = {}, texCache = {};
function geo(name) {
  if (geoCache[name]) return geoCache[name];
  const d = ASSETS.mesh[name], g = new THREE.BufferGeometry();
  const q = new Uint16Array(bytes(d.p).buffer), P = new Float32Array(d.n * 3);
  for (let i = 0; i < P.length; i++) P[i] = (q[i] / 65535) * d.s + d.min[i % 3];
  const n8 = new Int8Array(bytes(d.nr).buffer), N = new Float32Array(n8.length);
  for (let i = 0; i < N.length; i++) N[i] = n8[i] / 127;
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  if (d.uv) { const u = new Uint16Array(bytes(d.uv).buffer), U = new Float32Array(u.length); for (let i = 0; i < U.length; i++) U[i] = u[i] / 65535; g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); }
  if (d.c) { const u = bytes(d.c), F = new Float32Array(d.n); for (let i = 0; i < d.n; i++) F[i] = Math.pow(u[i * 3] / 255, 2.2); g.setAttribute('fur', new THREE.BufferAttribute(F, 1)); }
  const ib = bytes(d.i).buffer; g.setIndex(new THREE.BufferAttribute(d.n < 65536 ? new Uint16Array(ib) : new Uint32Array(ib), 1));
  return (geoCache[name] = g);
}
function tex(name, srgb = false, repeat = false) {
  const key = name + srgb + repeat; if (texCache[key]) return texCache[key];
  const t = new THREE.Texture(); t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const img = new Image(); loading.total++;
  img.onload = () => { t.image = img; t.needsUpdate = true; loading.done++; }; img.onerror = () => { loading.failed++; loading.done++; };
  img.src = ASSETS.tex[name];
  return (texCache[key] = t);
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.userData = { canvas: c, draw }; return t;
}
const std = (hex, roughness = 0.6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: col(hex), roughness, metalness }, extra));
/* material made from baked images: <name>_c colour, _n bumps, _r gloss */
function baked(name, o = {}) {
  const p = { map: tex(name + '_c', true), roughness: 0.5 };
  if (ASSETS.tex[name + '_n']) p.normalMap = tex(name + '_n');
  if (ASSETS.tex[name + '_r']) { p.roughnessMap = tex(name + '_r'); p.roughness = 1; }
  Object.assign(p, o); return p.clearcoat ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p);
}
function put(parent, g, m, x = 0, y = 0, z = 0, cast = true) {
  const o = new THREE.Mesh(typeof g === 'string' ? geo(g) : g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o;
}

/* ---------- light: what shiny things reflect comes from the shop rendered in Blender */
(function environment() {
  const e = ASSETS.data.env, t = new THREE.DataTexture(bytes(e.d), e.w, e.h, THREE.RGBEFormat, THREE.UnsignedByteType);
  t.encoding = THREE.RGBEEncoding; t.minFilter = t.magFilter = THREE.NearestFilter; t.mapping = THREE.EquirectangularReflectionMapping; t.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
})();
const sun = new THREE.DirectionalLight(col('#fff0dc'), 1.5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 3.6, bottom: -3.6, near: 1, far: 16 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 2.5;
scene.add(sun, sun.target);
/* The player stands at z = PIVOT. The juice corner is behind them: the same layout, turned by half a turn around that point. */
const PIVOT = 5, BACK = new THREE.Group(); BACK.position.set(0, 0, PIVOT * 2); BACK.rotation.y = Math.PI; scene.add(BACK);
function aimSun(x, back) { if (back) { sun.position.set(2.4 - x, 6.6, PIVOT * 2 - 3.6); sun.target.position.set(-x, 0, PIVOT * 2); } else { sun.position.set(x - 2.4, 6.6, 3.6); sun.target.position.set(x, 0, 0); } sun.target.updateMatrixWorld(); }
aimSun(0);

/* ---------- the shop */
const STEEL = std('#cfd3da', 0.24, 1, { side: THREE.DoubleSide });
const COUNTER_Y = -0.3;
const LAYOUT = { round: [[-1.95, -0.78], [-1.98, 0.12], [-1.95, 1.02], [-2.82, -1.0], [-2.92, -0.08], [-2.82, 0.84], [1.95, -0.78], [1.98, 0.12], [1.95, 1.02], [2.82, -1.0], [2.92, -0.08], [2.82, 0.84]] };
const BAR_Y = 0.118, BAR_Z = -1.69, F_POP = '"Mochiy Pop One","Hiragino Maru Gothic ProN","Yu Gothic UI",sans-serif', signs = [];
let tillText = 'いらっしゃいませ'; const drawTill = (g, w, h) => { g.fillStyle = '#17323a'; g.fillRect(0, 0, w, h); g.fillStyle = '#9ff0d2'; g.textAlign = 'center'; let s = 58; do g.font = s-- + 'px ' + F_POP; while (g.measureText(tillText).width > w - 24 && s > 18); g.fillText(tillText, w / 2, h / 2 + s * 0.36); };
const tillTex = canvasTex(256, 88, drawTill); function till(t) { if (t === tillText) return; tillText = t; redraw(tillTex, drawTill); }
(function shop() {
  const flat = (name) => new THREE.MeshBasicMaterial({ map: tex(name, true), toneMapped: false });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 5.25), flat('wall_c')); wall.position.set(2.5, 0.675, -4.4); scene.add(wall);
  const over = new THREE.Mesh(new THREE.PlaneGeometry(40, 6), new THREE.MeshBasicMaterial({ color: col('#f8e2d8'), toneMapped: false })); over.position.set(2.5, 6.25, -4.41); scene.add(over);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(40, 0.13, 0.12), new THREE.MeshBasicMaterial({ color: col('#fffaf4'), toneMapped: false })); rail.position.set(2.5, 3.33, -4.35); scene.add(rail);
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(40, 0.17, 0.08), rail.material); skirting.position.set(2.5, -1.875, -4.36); scene.add(skirting);
  for (const x of [-17.5, 22.5]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(20, 5.25), new THREE.MeshBasicMaterial({ color: col('#f3cfc6'), toneMapped: false })); side.position.set(x, 0.675, -4.42); scene.add(side); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 3.5), flat('floor_c')); floor.rotation.x = -Math.PI / 2; floor.position.set(2.5, -1.95, -2.65); scene.add(floor);
  const wood = new THREE.MeshStandardMaterial({ map: tex('counter_c', true), normalMap: tex('counter_n'), roughness: 0.42 });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 3.9), wood); top.rotation.x = -Math.PI / 2; top.position.set(1.75, COUNTER_Y, 0.45); top.receiveShadow = true; scene.add(top);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.16, 3.9), std('#9a6334', 0.55)); edge.position.set(1.75, COUNTER_Y - 0.0815, 0.45); scene.add(edge);
  const front = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.8, 0.1), std('#e58aa0', 0.6)); front.position.set(1.75, -1.36, 2.3); scene.add(front);
  /* the other walls and the floor, seen while turning round */
  const wallMat = flat('wall_c'); for (const [x, z, ry] of [[9.4, 5, -Math.PI / 2], [-7.5, 5, Math.PI / 2]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(20, 5.25), wallMat); w.position.set(x, 0.675, z); w.rotation.y = ry; scene.add(w); }
  const bw = new THREE.Mesh(new THREE.PlaneGeometry(20, 5.25), wallMat); bw.position.set(4.6, 0.675, -2.15); BACK.add(bw);
  /* four whole rows of tiles from the picture, laid end to end so the pattern carries on */
  const row4 = 0.62 * 4, tileGeo = new THREE.PlaneGeometry(20, row4), tu = tileGeo.attributes.uv; for (let i = 0; i < tu.count; i++) tu.setY(i, 0.0461 + tu.getY(i) * 0.7093);
  for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(tileGeo, floor.material); f.rotation.x = -Math.PI / 2; f.position.set(2.5, -1.95, -0.9 + row4 * (i + 0.5)); scene.add(f); }
  /* the counter where customers order and receive, with a till, a bell and a sign */
  const barMat = baked('orderBar', { roughness: 0.38 }); for (let i = 0; i < 5; i++) put(scene, 'orderBar', barMat, -4.05 + i * 2.9, 0, BAR_Z);
  const reg = put(scene, 'register', baked('register', { roughness: 0.35 }), 1.42, BAR_Y, BAR_Z); reg.rotation.y = -0.28; reg.scale.setScalar(1.08);
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.09), new THREE.MeshBasicMaterial({ map: tillTex, toneMapped: false })); lcd.position.set(0, 0.395, -0.0245); reg.add(lcd);
  const bellM = put(scene, 'bell', std('#e9bf55', 0.22, 1), -2.05, BAR_Y, BAR_Z + 0.08); bellM.scale.setScalar(0.95);
  const sg = new THREE.Group(); sg.position.set(-1.38, BAR_Y, BAR_Z - 0.02); sg.rotation.y = 0.2; sg.scale.setScalar(1.25); scene.add(sg); put(sg, new THREE.BoxGeometry(0.66, 0.27, 0.035), std('#b97c45', 0.5), 0, 0.2, 0); for (const x of [-0.24, 0.24]) put(sg, new THREE.BoxGeometry(0.04, 0.09, 0.14), std('#b97c45', 0.5), x, 0.045, 0);
  const st = canvasTex(512, 200, (g, w, h) => { g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h); g.fillStyle = '#d23a6a'; g.textAlign = 'center'; g.font = '62px ' + F_POP; g.fillText('ご注文', w / 2, 92); g.font = '40px ' + F_POP; g.fillStyle = '#7c4a28'; g.fillText('カウンター', w / 2, 154); }); signs.push(st); put(sg, new THREE.PlaneGeometry(0.6, 0.22), new THREE.MeshStandardMaterial({ map: st, roughness: 0.7 }), 0, 0.2, 0.019, false);
  /* griddle */
  const plate = new THREE.MeshStandardMaterial({ map: tex('plate_c', true), normalMap: tex('plate_n'), roughnessMap: tex('plate_r'), roughness: 1, metalness: 0.35, envMapIntensity: 0.8 });
  put(scene, 'plate', plate, 0, -0.001, 0); put(scene, 'gbase', STEEL);
  const knob = put(scene, 'blKnob', std('#d23a6a', 0.35), -0.22, -0.18, 1.343); knob.rotation.x = Math.PI / 2; knob.scale.setScalar(1.3);
})();

/* griddle lamp, menu board and the sign with the player's shop name */
const lampMat = std('#ff9a3d', 0.4, 0, { emissive: col('#ff7a1a'), emissiveIntensity: 2 });
put(scene, new THREE.SphereGeometry(0.035, 16, 10), lampMat, 0.12, -0.18, 1.35, false);
function board3d(w, h, px, py, x, y, ry, draw) {
  const t = canvasTex(px, py, draw), g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.07), std('#7c4a28', 0.5)); frame.castShadow = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 })); face.position.z = 0.037;
  g.add(frame, face); g.position.set(x, y, -4.28); g.rotation.y = ry; scene.add(g); return t;
}
const F_ROUND = '"Zen Maru Gothic","Hiragino Maru Gothic ProN","Yu Gothic UI",sans-serif';
let shopName = store.get('shop', '') || 'くるくるクレープ屋';
let drawMenu = (g, w, h) => { g.fillStyle = '#2d4b43'; g.fillRect(0, 0, w, h); };
const menuTex = board3d(1.95, 1.65, 520, 440, -3.3, 1.62, 0.1, (g, w, h) => drawMenu(g, w, h));
function drawSign(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fffaf3'); gr.addColorStop(1, '#fbeadb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d23a6a'; g.lineWidth = 7; g.strokeRect(16, 16, w - 32, h - 32); g.lineWidth = 2; g.strokeRect(27, 27, w - 54, h - 54);
  g.textAlign = 'center'; g.fillStyle = '#9e1f4c'; let size = 74; do { g.font = size + 'px ' + F_POP; size -= 3; } while (g.measureText(shopName).width > w - 90 && size > 20);
  g.fillText(shopName, w / 2, h / 2 + 12); g.font = '700 25px ' + F_ROUND; g.fillStyle = '#8a5a3c'; g.fillText('CREPE  &  FRESH JUICE', w / 2, h - 56); g.textAlign = 'left';
}
const signTex = board3d(2.05, 1.05, 560, 288, 2.95, 1.72, -0.08, drawSign);
function redraw(t, fn) { const c = t.userData.canvas; fn(c.getContext('2d'), c.width, c.height); t.needsUpdate = true; }
