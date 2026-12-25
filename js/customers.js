/* The animal customers: fluffy heads (fur made of thin shells), knitted sweaters, moods, walking and queueing. */
const SPECIES = {
  bear: { name: 'くま', end: 'くま', knit: ['#d94f63', '#3f7fae', '#e9a03a'] }, rabbit: { eye: '#a24a62', name: 'うさぎ', end: 'ぴょん', knit: ['#8fb8dc', '#f08aa6', '#b295d8'] }, cat: { eye: '#7f9a3c', name: 'ねこ', end: 'にゃ', knit: ['#4d9b8e', '#e06a72', '#5c78c4'] }, shiba: { name: 'しばいぬ', end: 'わん', knit: ['#5b8f4e', '#c94c4c', '#e6b84a'] },
  panda: { name: 'パンダ', end: 'だよ', knit: ['#f0b43c', '#7fb56a', '#e77a92'] }, hamster: { name: 'ハムスター', end: 'でちゅ', knit: ['#74b0d6', '#f2a25c', '#d86a8e'] }, fox: { eye: '#a8702c', name: 'きつね', end: 'コン', knit: ['#3f8d86', '#f0d064', '#8a6bbd'] }, koala: { eye: '#5a6478', name: 'コアラ', end: '…ふぁ', knit: ['#f08c72', '#6d9fd0', '#e8c95a'] },
};
const KINDS = Object.keys(SPECIES);
const COARSE = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
const SHELLS = COARSE ? 9 : 15, FUR_LEN = 0.036;
const custMat = { dark: new THREE.MeshPhysicalMaterial({ color: col('#1b1214'), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }), white: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), line: std('#4a2a2a', 0.6), red: std('#c4465a', 0.45), whisker: std('#fff8ef', 0.5) };
/* big glossy eyes: dark on top, a warm glow below, two sparkles */
function eyeMaterial(glow) {
  const paint = (light) => canvasTex(256, 256, (g, w) => { const l = g.createLinearGradient(0, 0, 0, w); l.addColorStop(0, '#120a0c'); l.addColorStop(0.5, '#1f1214'); l.addColorStop(1, glow); g.fillStyle = light ? '#000' : l; g.fillRect(0, 0, w, w); if (light) { const q = g.createRadialGradient(w / 2, w * 1.02, 4, w / 2, w * 1.02, w * 0.5); q.addColorStop(0, glow); q.addColorStop(1, '#000'); g.globalAlpha = 0.55; g.fillStyle = q; g.fillRect(0, 0, w, w); g.globalAlpha = 1; } g.fillStyle = '#fff'; for (const [x, y, r] of [[0.645, 0.30, 0.165], [0.33, 0.665, 0.08], [0.70, 0.60, 0.035]]) { g.beginPath(); g.arc(x * w, y * w, r * w, 0, TAU); g.fill(); } });
  return new THREE.MeshPhysicalMaterial({ map: paint(false), emissive: 0xffffff, emissiveMap: paint(true), emissiveIntensity: 0.85, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.7 });
}
const whiskerGeo = new THREE.CylinderGeometry(0.0035, 0.0012, 0.24, 5).rotateZ(Math.PI / 2).translate(-0.12, 0, 0);

const FURS = [];
/* fewer fur layers for slow devices */
function thinFur(n) { for (const f of FURS) { const a = f.attributes.aS; for (let i = 0; i < n; i++) a.setX(i, (i + 1) / n); a.needsUpdate = true; f.instanceCount = n; } }
function furGeometry(name) {
  const g = geo(name), f = new THREE.InstancedBufferGeometry(); f.index = g.index; for (const a in g.attributes) f.setAttribute(a, g.attributes[a]);
  f.setAttribute('aS', new THREE.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, i) => (i + 1) / SHELLS), 1)); f.instanceCount = SHELLS; FURS.push(f); return f;
}
function furMaterial(name, shell) {
  const m = new THREE.MeshStandardMaterial({ map: tex(name + '_head_c', true), roughness: 0.92, envMapIntensity: 0.85 });
  if (!shell) return m; const t = tex('furmap', false, true); m.customProgramCacheKey = () => 'fur';
  m.onBeforeCompile = (s) => {
    s.uniforms.tFur = { value: t };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; attribute float fur; varying float vS; varying float vF;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vS = aS; vF = fur; float L = ${FUR_LEN.toFixed(3)} * fur * aS; transformed += normal * L + vec3(0., -1., 0.) * L * aS * .38;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tFur; varying float vS; varying float vF;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n float strand = texture2D(tFur, vUv * 4.6).r; if (strand < vS * .86 + .03) discard; diffuseColor.rgb *= mix(mix(1., .78, vF), 1.12, vS);');
  };
  return m;
}
const MOODS = { normal: ['eyes', 'mW'], happy: ['eC', 'mO'], sad: ['eyes', 'mS'], annoyed: ['eyes', 'mS', 'bA'], angry: ['eyes', 'mS', 'bA'], surprised: ['eyes', 'mO'] };

class Customer {
  constructor(kind) {
    this.kind = kind; this.info = ASSETS.data[kind]; const g = this.group = new THREE.Group(), I = this.info; g.visible = false; scene.add(g);
    this.knit = new THREE.MeshStandardMaterial({ map: tex('knit_c', false, true), normalMap: tex('knit_n', false, true), roughness: 0.95, envMapIntensity: 0.8 });
    this.knit2 = this.knit.clone(); this.body = new THREE.Group(); g.add(this.body);
    put(this.body, knitGeo('custBody', 20, 10), this.knit); this.collar = put(this.body, knitGeo('custCollar', 14, 3), this.knit2);
    this.arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.375, 0.40, 0.05); put(a, knitGeo('custSleeve', 7, 3), this.knit); put(a, 'custPaw', std(I.paw, 0.9)).scale.x = s; this.body.add(a); return a; });
    const h = this.head = new THREE.Group(); h.position.y = 1.03; h.scale.setScalar(1.13); this.body.add(h); this.parts = {};
    put(h, kind + '_head', furMaterial(kind, false)); const fur = new THREE.Mesh(furGeometry(kind + '_head'), furMaterial(kind, true)); fur.frustumCulled = false; fur.receiveShadow = true; h.add(fur); this.fur = fur;
    put(h, kind + '_nose', std(I.nose, 0.18), 0, 0, 0.012, false);
    for (const [k, m] of [['mW', 'line'], ['mS', 'line'], ['eC', 'line'], ['bA', 'line'], ['mO', 'red']]) { this.parts[k] = put(h, kind + '_' + k, custMat[m], 0, 0, k === 'bA' ? 0.02 : 0.012, false); }
    this.eyes = new THREE.Group(); h.add(this.eyes); this.parts.eyes = this.eyes; const em = eyeMaterial(SPECIES[kind].eye || '#8a5230');
    this.eye = I.eye.map(([x, y, z], i) => { const e = put(this.eyes, kind + (i ? '_eyeR' : '_eyeL'), em, x, y, z, false); return e; });
    if (I.whisker) for (const [x, y, z] of I.whisker) { const s = Math.sign(x), w = put(h, whiskerGeo, custMat.whisker, x, y, z + 0.01, false); w.rotation.set(0, s > 0 ? Math.PI - 0.5 : 0.5, (y < -0.12 ? 0.12 : -0.08) * -s); }
    this.wear(kind); this.reset();
  }
  /* scarves, ribbons, hats: one look for every animal */
  wear(kind) {
    const h = this.head, b = this.body, soft = (c) => std(c, 0.85), bow = (p, c, x, y, z, s, rz = 0, ry = 0) => { const o = put(p, 'bow', soft(c), x, y, z); o.scale.setScalar(s); o.rotation.set(0, ry, rz); return o; }, flower = (x, y, z, s, c, rx, ry) => { const g = new THREE.Group(); put(g, 'petals', soft(c)); const m = put(g, new THREE.SphereGeometry(0.034, 14, 10), soft('#f4b63c'), 0, 0, 0.012); m.scale.z = 0.7; g.position.set(x, y, z); g.rotation.set(rx, ry, 0.2); g.scale.setScalar(s); h.add(g); };
    if (kind === 'bear' || kind === 'fox') { this.collar.visible = false; const m = new THREE.MeshStandardMaterial({ map: tex('knit_c', false, true), normalMap: tex('knit_n', false, true), roughness: 0.95, color: col(kind === 'bear' ? '#d8465c' : '#f3c14e') }); put(b, knitGeo('scarfRing', 16, 3), m); put(b, knitGeo('scarfTail', 4, 4), m); }
    if (kind === 'fox') { const o = put(h, 'beret', soft('#b83a52'), 0.06, 0.47, -0.03); o.rotation.set(-0.12, 0, -0.16); o.scale.setScalar(0.82); put(o, new THREE.CylinderGeometry(0.012, 0.016, 0.07, 8), soft('#b83a52'), 0.06, 0.14, 0); }
    if (kind === 'rabbit') bow(h, '#ee5f88', 0.20, 0.475, 0.235, 1.15, -0.28, 0.2);
    if (kind === 'cat') { bow(b, '#d8465c', 0, 0.535, 0.445, 1.0).rotation.x = -0.35; put(b, new THREE.SphereGeometry(0.05, 20, 14), std('#f0c14b', 0.25, 0.9), 0, 0.465, 0.50); }
    if (kind === 'shiba') { this.collar.visible = false; put(b, 'bandana', new THREE.MeshStandardMaterial({ color: col('#2f8f6b'), roughness: 0.9, side: THREE.DoubleSide, map: canvasTex(256, 128, (g, w, q) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, q); }) })); const ring = put(b, 'scarfRing', soft('#2f8f6b')); ring.scale.set(0.93, 0.6, 0.93); ring.position.y = 0.24; }
    if (kind === 'panda') { const o = put(h, 'sprout', new THREE.MeshStandardMaterial({ color: col('#7cc04e'), roughness: 0.6, side: THREE.DoubleSide }), 0, 0.47, 0.02); o.scale.setScalar(1.25); }
    if (kind === 'hamster') { flower(0.30, 0.36, 0.26, 1.15, '#ffffff', -0.35, 0.4); }
    if (kind === 'koala') { bow(b, '#f2c14a', 0, 0.535, 0.445, 1.15).rotation.x = -0.35; }
  }
  reset() { this.busy = false; this.group.visible = false; this.target = null; this.t = Math.random() * 9; this.blink = rand(1, 4); this.hop = 0; this.shake = 0; this.walk = 0; this.hold = 0; this.armUp = 0; this.done = null; this.setMood('normal'); this.group.rotation.y = 0; }
  dress() { const c = pick(SPECIES[this.kind].knit); this.knit.color.copy(col(c)).multiplyScalar(1.25); this.knit2.color.copy(this.knit.color).multiplyScalar(0.72); }
  setMood(m) { this.mood = m; const on = MOODS[m]; for (const k in this.parts) this.parts[k].visible = on.includes(k); }
  go(x, z, speed, done) { this.target = { x, z, speed }; this.done = done || null; }
  headWorld(v, up = 0.62) { return this.head.getWorldPosition(v).add(_a.set(0, up, 0)); }
  update(dt, look) {
    if (!this.group.visible) return; this.t += dt; const g = this.group, T = this.target; let face = 0, moving = 0;
    if (T) { const dx = T.x - g.position.x, dz = T.z - g.position.z, d = Math.hypot(dx, dz), s = T.speed * dt; if (d <= s) { g.position.x = T.x; g.position.z = T.z; this.target = null; const f = this.done; this.done = null; if (f) f(); } else { g.position.x += (dx / d) * s; g.position.z += (dz / d) * s; moving = 1; face = clamp(Math.atan2(dx, Math.max(0.4, dz + 1.2)), -1.1, 1.1); } }
    const k = 1 - Math.exp(-dt * 7); this.walk = lerp(this.walk, moving, k); g.rotation.y = lerp(g.rotation.y, face, k);
    let y = -0.1, tilt = 0; const calm = reduceMotion ? 0.25 : 1, ang = this.mood === 'angry' || this.mood === 'annoyed';
    y += Math.sin(this.t * 2.1) * 0.008 * calm + Math.abs(Math.sin(this.t * 8.5)) * 0.085 * this.walk * calm; tilt = Math.sin(this.t * 8.5) * 0.05 * this.walk * calm;
    if (this.hop > 0) { this.hop = Math.max(0, this.hop - dt); y += Math.abs(Math.sin(this.hop * 9.5)) * 0.2 * Math.min(1, this.hop * 2) * calm; }
    if (this.mood === 'angry') y += Math.max(0, Math.sin(this.t * 11)) * 0.035 * calm;
    this.group.position.y = y; this.body.rotation.z = tilt; this.body.scale.set(1, 1 + Math.sin(this.t * 2.1) * 0.006, 1);
    this.blink -= dt; if (this.blink < -0.14) this.blink = rand(1.6, 5); const b = this.blink < 0 ? 0.1 : 1; for (const e of this.eye) e.scale.y = lerp(e.scale.y, b, Math.min(1, dt * 40));
    const H = this.head; H.rotation.y = lerp(H.rotation.y, look && !moving ? clamp(look.x - g.position.x, -1, 1) * 0.28 : 0, k * 0.5); H.rotation.x = lerp(H.rotation.x, this.mood === 'sad' ? 0.2 : look && !moving ? 0.12 : 0.03, k * 0.5); H.rotation.z = this.mood === 'happy' ? Math.sin(this.t * 5) * 0.07 * calm : this.mood === 'angry' ? Math.sin(this.t * 22) * 0.02 * calm : lerp(H.rotation.z, Math.sin(this.t * 0.9) * 0.025, k);
    const up = this.mood === 'happy' && !this.hold ? 1 : 0; this.armUp = lerp(this.armUp, up, k);
    this.arms.forEach((a, i) => { const s = i ? 1 : -1, swing = Math.sin(this.t * 8.5 + i * Math.PI) * 0.5 * this.walk * calm; let rx = -0.78 + swing + (ang ? Math.sin(this.t * 13 + i * 2) * 0.16 * calm - 0.25 : 0), rz = -s * 0.10; if (this.hold && (i === 1 || this.hold > 1)) { rx = -1.42; rz = -s * 0.05; } rx = lerp(rx, -2.5 + Math.sin(this.t * 10 + i) * 0.2 * calm, this.armUp); rz = lerp(rz, s * 0.35, this.armUp); a.rotation.x = lerp(a.rotation.x, rx, k); a.rotation.z = lerp(a.rotation.z, rz, k); });
  }
}
const knitCache = {};
function knitGeo(name, ru, rv) { const key = name + ru; if (knitCache[key]) return knitCache[key]; const g = geo(name).clone(), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * ru, u.getY(i) * rv); return (knitCache[key] = g); }
const people = {}; for (const k of KINDS) people[k] = new Customer(k);
/* where they stand: the front one at the counter, the rest in a line to the left */
const SPOT = [[0, -2.42], [-1.42, -2.72], [-2.74, -2.94], [-4.0, -3.08], [-5.2, -3.15], [-6.3, -3.2], [-7.4, -3.2]];
const DOOR = [-8.6, -3.25], EXIT = [9.2, -3.2];

/* small portraits for the queue and the reviews, photographed from the real models */
const FACE = {};
function makePortraits() {
  const n = 128, rt = new THREE.WebGLRenderTarget(n, n), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20), S = new THREE.Scene(); rt.texture.encoding = THREE.sRGBEncoding; S.environment = scene.environment; const l = new THREE.DirectionalLight(0xfff4e8, 1.1); l.position.set(-1.5, 2.5, 3); S.add(l);
  for (const k of KINDS) {
    const c = people[k], h = c.head, par = h.parent, pos = h.position.clone(), rot = h.rotation.clone(), mood = c.mood; c.setMood('normal'); S.add(h); h.position.set(0, 0, 0); h.rotation.set(0.02, -0.12, 0); const top = k === 'rabbit' ? 0.24 : 0.06; cam.position.set(0, top + 0.12, k === 'rabbit' ? 3.9 : 3.35); cam.lookAt(0, top, 0);
    renderer.setRenderTarget(rt); renderer.setClearColor(0xffffff, 0); renderer.clear(); renderer.render(S, cam); const px = new Uint8Array(n * n * 4); renderer.readRenderTargetPixels(rt, 0, 0, n, n, px); renderer.setRenderTarget(null);
    const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), im = g.createImageData(n, n); for (let y = 0; y < n; y++) im.data.set(px.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4); g.putImageData(im, 0, 0); FACE[k] = cv.toDataURL('image/png');
    par.add(h); h.position.copy(pos); h.rotation.copy(rot); c.setMood(mood);
  }
  rt.dispose();
}
