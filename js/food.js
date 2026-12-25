/* Toppings: piping, drizzling, scattering, cutting on the board, and how everything sits on the crepe. */
const TOP = {
  cream: { name: '生クリーム', short: 'クリーム', price: 150, kind: 'pipe' }, custard: { name: 'カスタード', short: 'カスタード', price: 150, kind: 'pipe' },
  choco: { name: 'チョコソース', short: 'チョコ', price: 100, kind: 'sauce' }, caramel: { name: 'キャラメル', short: 'キャラメル', price: 100, kind: 'sauce' },
  sprinkle: { name: 'カラースプレー', short: 'スプレー', price: 50, kind: 'shake' }, blue: { name: 'ブルーベリー', short: 'ブルーベリー', price: 200, kind: 'shake', unit: 'つぶ' },
  straw: { name: 'いちご', short: 'いちご', price: 200, kind: 'cut', unit: 'きれ' }, banana: { name: 'バナナ', short: 'バナナ', price: 150, kind: 'cut', unit: 'まい' }, kiwi: { name: 'キウイ', short: 'キウイ', price: 200, kind: 'cut', unit: 'まい' },
  cheese: { name: 'チーズケーキ', short: 'チーズケーキ', price: 250, kind: 'cut', unit: 'こ' }, brownie: { name: 'ブラウニー', short: 'ブラウニー', price: 200, kind: 'cut', unit: 'こ' }, ice: { name: 'バニラアイス', short: 'アイス', price: 200, kind: 'place', unit: 'こ' },
};
/* name on the tag, colour of its band, and a disc behind the picture that the food stands out against */
const LOOK = {
  cream: ['クリーム', '#ef86a8', '#f6a6be'], custard: ['カスタード', '#efb52a', '#9fd6ca'], choco: ['チョコ', '#5a2d18', '#ffe0b8'], caramel: ['キャラメル', '#c8782c', '#c6e6f4'], sprinkle: ['スプレー', '#a873d8', '#fff3d0'], blue: ['ブルーベリー', '#4b459c', '#ffd9e3'],
  straw: ['いちご', '#e0364e', '#cdebc4'], banana: ['バナナ', '#e6c02c', '#86cda6'], kiwi: ['キウイ', '#79b32c', '#ffe59a'], cheese: ['チーズケーキ', '#f0a04e', '#a4d2ef'], brownie: ['ブラウニー', '#7a4526', '#ffe4bd'], ice: ['アイス', '#5fa9dc', '#7dbbe6'],
};
const TYPES = Object.keys(TOP), KEYS = ['q', 'w', 'e', 'r', 't', 'y', 'a', 's', 'd', 'f', 'g', 'h'];
/* amounts that count as "1 portion" of the free-flowing things: seconds of piping, length of sauce, number of grains */
const PORTION = { cream: 2.0, custard: 2.0, choco: 3.4, caramel: 3.4, sprinkle: 90 };
const FM = {
  cream: baked('cream', { roughness: 0.42 }), custard: baked('custard', { roughness: 0.22, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
  straw: baked('straw', { color: new THREE.Color(0.80, 0.70, 0.70), roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.18 }), strawHalf: baked('strawHalf', { color: new THREE.Color(0.84, 0.76, 0.76), roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.7 }), leaf: baked('leaf', { roughness: 0.55, side: THREE.DoubleSide }),
  banana: baked('banana', { color: new THREE.Color(1, 0.93, 0.76) }), kiwi: baked('kiwi', { clearcoat: 0.4, clearcoatRoughness: 0.2 }), orange: baked('orange', { clearcoat: 0.4, clearcoatRoughness: 0.2 }), blue: baked('blue'), cheese: baked('cheese'), brownie: baked('brownie'), ice: baked('ice', { roughness: 0.55 }),
  bananaWhole: baked('bananaWhole', { roughness: 0.45 }), kiwiWhole: baked('kiwiWhole', { roughness: 0.25 }), cheeseBar: baked('cheeseBar', { roughness: 0.6 }), brownieBar: baked('brownieBar', { roughness: 0.65 }), bananaSkin: baked('bananaSkin', { roughness: 0.42 }), kiwiSkin: baked('kiwiSkin', { roughness: 0.85 }),
  choco: new THREE.MeshPhysicalMaterial({ color: col('#2e1408'), roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 0.6, side: THREE.DoubleSide }), caramel: new THREE.MeshPhysicalMaterial({ color: col('#b05f16'), roughness: 0.26, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 0.8, side: THREE.DoubleSide }),
  sprinkle: std('#ffffff', 0.35), bowl: baked('bowl', { roughness: 0.25 }), board: baked('board', { roughness: 0.55 }), stand: baked('stand', { roughness: 0.5 }),
};
const SPRINKLE = ['#ef5f90', '#f2ad2d', '#3f9fdd', '#5cb84a', '#9d70dc', '#ffffff'].map(col);
/* model, scale on the crepe, footprint radius, height, how far things sink into it */
const KIND = {
  cream: { max: 260, s: 1, r: 0.078, h: 0.142, soft: 0.5 }, custard: { max: 260, s: 1, r: 0.078, h: 0.104, soft: 0.45 },
  straw: { g: 'strawHalf', m: 'strawHalf', max: 28, s: 1.35, r: 0.075, h: 0.09, lift: 0.066 }, banana: { g: 'banana', m: 'banana', max: 28, s: 1.35, r: 0.08, h: 0.04 }, kiwi: { g: 'kiwi', m: 'kiwi', max: 28, s: 1.35, r: 0.09, h: 0.03 },
  blue: { g: 'blue', m: 'blue', max: 70, s: 1.3, r: 0.036, h: 0.08 }, cheese: { g: 'cheese', m: 'cheese', max: 20, s: 1.25, r: 0.07, h: 0.13 }, brownie: { g: 'brownie', m: 'brownie', max: 20, s: 1.25, r: 0.066, h: 0.1 },
  ice: { g: 'ice', m: 'ice', max: 4, s: 1.25, r: 0.14, h: 0.2 }, sprinkle: { g: 'sprinkle', m: 'sprinkle', max: 520, s: 1, r: 0.01, h: 0.01, lift: 0.007 },
};
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _a = new THREE.Vector3();
const quat = (x, y, z, o = 'XYZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o));

/* the cut face of a strawberry, drawn like a real one: a thin red skin, red flesh that fades to pale pink in the middle, fine white threads running out to the seeds */
function paintStraw() {
  const t = FM.strawHalf.map, im = t.image; if (!im || im instanceof HTMLCanvasElement) return; const c = document.createElement('canvas'), W = c.width = im.width, H = c.height = im.height, g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const x0 = W * 0.612, w = W - x0, d = g.getImageData(0, 0, W, H), p = d.data, cl = (v) => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, noise = (x, y) => 0.5 + 0.25 * Math.sin(x * 1.7 + y * 2.3) + 0.25 * Math.sin(x * 3.1 - y * 1.9 + 2);
  const stops = [[0, 250, 214, 196], [0.22, 247, 190, 168], [0.42, 238, 128, 108], [0.64, 226, 70, 58], [0.86, 206, 30, 32], [1.0, 176, 14, 24]];
  for (let j = 0; j < H; j++) for (let i = Math.floor(x0); i < W; i++) {
    const u = ((i - x0) / w - 0.5) * 2, y = (j / H - 0.46) * 2, au = Math.abs(u), ay = Math.abs(y), out = Math.cbrt(au * au * au + ay * ay * ay), a = Math.atan2(y * 1.1, u), n = noise(u * 9, y * 9), wob = 0.035 * Math.sin(a * 5 + 1) + 0.025 * Math.sin(a * 11) + (n - 0.5) * 0.06, r = cl(out * 0.55 + Math.hypot(u * 0.98, (y + 0.05) * 0.74) * 0.5 + wob * (1 - out));
    let q = 0; while (q < stops.length - 2 && r > stops[q + 1][0]) q++; const A = stops[q], B = stops[q + 1], f = sm(0, 1, (r - A[0]) / (B[0] - A[0])), th = Math.pow(0.5 + 0.5 * Math.cos(a * 30 + Math.sin(a * 5) * 1.6 + r * 2), 6) * sm(0.24, 0.46, r) * sm(0.95, 0.66, r) * (0.55 + 0.45 * Math.sin(a * 13 + 2)), core = sm(0.05, 0.0, Math.abs(Math.hypot(u * 1.25, (y + 0.05) * 0.60) - 0.27 + wob * 0.6)) * 0.22, gl = 0.95 + n * 0.08, o = (j * W + i) * 4;
    [255, 214, 196].forEach((v, k) => { const z = A[k + 1] + (B[k + 1] - A[k + 1]) * f; p[o + k] = (z + (v - z) * cl(th * 0.46 + core)) * gl; });
  }
  g.putImageData(d, 0, 0); t.image = c; t.needsUpdate = true;
}

class Pile {                                                       // "what is already here, and how high"
  constructor(x0, z0, x1, z1, c) { this.x0 = x0; this.z0 = z0; this.c = c; this.w = Math.ceil((x1 - x0) / c); this.h = Math.ceil((z1 - z0) / c); this.d = new Float32Array(this.w * this.h); }
  clear() { this.d.fill(0); }
  at(x, z) { const u = clamp((x - this.x0) / this.c - 0.5, 0, this.w - 1.001), v = clamp((z - this.z0) / this.c - 0.5, 0, this.h - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, d = this.d, k = j * this.w + i; return lerp(lerp(d[k], d[k + 1] || 0, a), lerp(d[k + this.w] || 0, d[k + this.w + 1] || 0, a), b); }
  under(x, z, r) { let mx = 0, s = 0, n = 0; for (let q = 0; q < 9; q++) { const a = q * 0.785, e = q ? r * 0.55 : 0, h = this.at(x + Math.cos(a) * e, z + Math.sin(a) * e); mx = Math.max(mx, h); s += h; n++; } return lerp(s / n, mx, 0.45); }
  add(x, z, r, top) {
    const n = Math.ceil(r / this.c) + 1, ci = Math.floor((x - this.x0) / this.c), cj = Math.floor((z - this.z0) / this.c);
    for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { if (i < 0 || j < 0 || i >= this.w || j >= this.h) continue; const q = Math.hypot(this.x0 + (i + 0.5) * this.c - x, this.z0 + (j + 0.5) * this.c - z) / r; if (q >= 1) continue; const k = j * this.w + i; this.d[k] = Math.max(this.d[k], top * Math.sqrt(1 - q * q * 0.8)); }
  }
}

class Ribbon {                                                     // sauce line that drapes over whatever is below
  constructor(parent, mat) {
    this.N = 700; this.K = 7; const v = this.N * this.K; this.pos = new Float32Array(v * 3); this.flat = new Float32Array(v * 3); this.fin = new Float32Array(v * 3); this.idx = new Uint16Array((this.N - 1) * (this.K - 1) * 6);
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(v * 3), 3)); this.geo.setIndex(new THREE.BufferAttribute(this.idx, 1));
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; parent.add(this.mesh); this.reset();
  }
  reset() { this.n = 0; this.ni = 0; this.last = null; this.length = 0; this.geo.setDrawRange(0, 0); this.mesh.visible = false; }
  lift() { this.last = null; }
  add(x, z, w, pile) {
    if (this.n >= this.N) return; let dx = 1, dz = 0; const L = this.last;
    if (L) { dx = x - L.x; dz = z - L.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; this.length += l; }
    const bx = -dz, bz = dx, K = this.K, v = this.n * K; w *= 0.78 + 0.16 * Math.sin(this.n * 0.23) + 0.08 * Math.sin(this.n * 0.61); if (!L) w *= 0.6;
    for (let k = 0; k < K; k++) { const a = Math.PI * (1 - k / (K - 1)), ox = Math.cos(a) * w * 1.35, px = x + bx * ox, pz = z + bz * ox, c = (v + k) * 3; this.flat[c] = px; this.flat[c + 1] = pile.at(px, pz) + 0.003 + Math.sin(a) * w * 0.70; this.flat[c + 2] = pz; }
    const S = this.top || (this.top = new Float32Array(this.N)), q = this.n, mid = (v + 3) * 3, raise = (i, y) => { const e = y - S[i]; if (e <= 0) return false; for (let k = 0; k < K; k++) this.flat[(i * K + k) * 3 + 1] += e * (1 - 0.35 * Math.abs(k - 3) / 3); S[i] = y; return true; }, gap = (i) => Math.hypot(this.flat[(i * K + 3) * 3] - this.flat[((i - 1) * K + 3) * 3], this.flat[(i * K + 3) * 3 + 2] - this.flat[((i - 1) * K + 3) * 3 + 2]); S[q] = this.flat[mid + 1]; if (!L) this.from = q; else { raise(q, S[q - 1] - 1.1 * gap(q)); for (let i = q - 1; i > this.from; i--) if (!raise(i, S[i + 1] - 1.1 * gap(i + 1))) break; }
    if (q - this.from > 6) { const c = ((q - 5) * K + 3) * 3; pile.ball(this.flat[c], this.flat[c + 1] - 0.016, this.flat[c + 2], 0.016); }                     // a line that crosses itself lies on top
    if (L) { for (let k = 0; k < K - 1; k++) { const a = v - K + k, b = v + k; this.idx.set([a, b, a + 1, a + 1, b, b + 1], this.ni); this.ni += 6; } if (this.last.first) for (let k = 0; k < K; k++) { const a = Math.PI * (1 - k / (K - 1)), c = (v - K + k) * 3, ox = Math.cos(a) * w * 0.8; this.flat[c] = L.x + bx * ox; this.flat[c + 2] = L.z + bz * ox; } }
    this.last = { x, z, first: !L }; this.n++; this.mesh.visible = true; this.pos.set(this.flat); this.flush();
  }
  flush() { this.geo.setDrawRange(0, this.ni); this.geo.attributes.position.needsUpdate = true; this.geo.index.needsUpdate = true; this.geo.computeVertexNormals(); }
  morph(fn) { for (let i = 0; i < this.n * this.K; i++) { const c = i * 3; fn(this.flat[c], this.flat[c + 1], this.flat[c + 2], this.fin[c], this.fin[c + 1], this.fin[c + 2]); this.pos[c] = _p.x; this.pos[c + 1] = _p.y; this.pos[c + 2] = _p.z; } if (this.n) this.flush(); }
}

const isPipe = (t) => t === 'cream' || t === 'custard';

/* the cream while it is being piped: one unbroken rope with the ridges of the star nozzle, laid along the path of the hand.
   It is rebuilt from the list of squeezes, so "undo" needs nothing extra. Holding still makes a rosette. */
class Rope {
  constructor(parent, t, shade) {
    const cu = this.cu = t === 'custard', mat = SWIRL[t][1].clone(); mat.emissiveIntensity = cu ? 0.05 : 0.02; this.puffs = []; this.flatMat = mat; this.coneMat = sunk(SWIRL[t][1], shade, new THREE.Matrix4()); this.t = t; this.N = 800; this.K = cu ? 24 : 30; this.lobes = cu ? 5 : 6; this.amp = cu ? 0.06 : 0.20; this.n = 0; const v = this.N * this.K; this.pos = new Float32Array(v * 3); this.flat = new Float32Array(v * 3); this.fin = new Float32Array(v * 3); this.nor = new Float32Array(v * 3); this.col = new Float32Array(v * 3); this.link = new Uint8Array(this.N); this.mid = new Float32Array(this.N * 3); this.idx = new Uint16Array(this.N * this.K * 6); this.ni = 0;
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setIndex(new THREE.BufferAttribute(this.idx, 1)); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.visible = false; parent.add(this.mesh);
    this.dab = new THREE.InstancedMesh(DAB[t], mat, 16); this.dab.count = 0; this.dab.visible = false; this.dab.frustumCulled = false; this.dab.castShadow = this.dab.receiveShadow = true; parent.add(this.dab); this.dabs = [];
  }
  build(items) {
    this.n = this.ni = 0; this.dabs.length = 0; let P = [], st = null; const done = () => { if (P.length) this.stroke(P); P = []; };
    for (const it of items) { if (it.t !== this.t) continue; if (it.st !== st) { done(); st = it.st; } const L = P[P.length - 1]; if (L && Math.hypot(L.x - it.x, L.z - it.z) < 0.022) { L.m++; continue; } P.push({ x: it.x, z: it.z, y: it.base, s: it.s, m: 1 }); } done();
    this.pos.set(this.flat); this.normals(); this.geo.setDrawRange(0, this.ni); this.geo.index.needsUpdate = this.geo.attributes.color.needsUpdate = true; this.mesh.visible = this.n > 1;
  }
  stroke(P) {
    for (const p of P) if (p.m >= 4 && this.dabs.length < 16) { const s = 0.066 + 0.0065 * Math.min(p.m, 12); this.dabs.push({ x: p.x, z: p.z, y: p.y + 0.005, s }); } if (P.length === 1) { const p = P[0]; P = [{ ...p, x: p.x - 0.014 }, { ...p, x: p.x + 0.014 }]; }
    const R = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); let len = 0;
    for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c.x - b.x, c.z - b.z) / 0.0125)); for (let q = i ? 1 : 0; q <= n; q++) { const t = q / n; R.push({ x: cr(a.x, b.x, c.x, d.x, t), z: cr(a.z, b.z, c.z, d.z, t), y: lerp(b.y, c.y, t), w: lerp(b.s * (1 + 0.05 * Math.min(b.m - 1, 6)), c.s * (1 + 0.05 * Math.min(c.m - 1, 6)), t) }); } }
    const n = Math.min(R.length, this.N - this.n); if (n < 2) return; for (let g = 0; g < 4; g++) for (let i = 1; i < n - 1; i++) R[i].y = Math.max(R[i].y - 0.006, (R[i - 1].y + 2 * R[i].y + R[i + 1].y) / 4); R[0].d = 0; for (let i = 1; i < n; i++) R[i].d = len += Math.hypot(R[i].x - R[i - 1].x, R[i].z - R[i - 1].z);
    const K = this.K, W = this.cu ? 0.076 : 0.074, HY = this.cu ? 0.050 : 0.064, i0 = this.n; let tx = 1, tz = 0;
    for (let i = 0; i < n; i++) {
      const p = R[i], a0 = R[Math.max(0, i - 1)], a1 = R[Math.min(n - 1, i + 1)], l = Math.hypot(a1.x - a0.x, a1.z - a0.z); if (l > 1e-4) { tx = (a1.x - a0.x) / l; tz = (a1.z - a0.z) / l; } const e = Math.sqrt(clamp((p.d + 0.004) / 0.045, 0, 1)) * Math.pow(clamp((len - p.d + 0.003) / 0.07, 0, 1), 0.6), rip = (this.cu ? 0.05 : 0.05) * Math.sin(p.d * 31 + Math.sin(p.d * 13)), w = p.w * e * (1 + rip), v = i0 + i; this.link[v] = i ? 1 : 0; this.mid[v * 3] = p.x; this.mid[v * 3 + 1] = p.y; this.mid[v * 3 + 2] = p.z;
      for (let k = 0; k < K; k++) { const a = (k / K) * TAU, r = 0.5 + 0.5 * Math.cos(this.lobes * a + p.d * (this.cu ? 14 : 58)), f = 1 - this.amp + 2 * this.amp * Math.pow(r, 0.7), ox = Math.cos(a) * W * w * f, up = Math.sin(a), c = (v * K + k) * 3, lean = 0; this.flat[c] = p.x - tz * ox + tx * lean; this.flat[c + 1] = p.y + 0.003 + Math.max(0, HY * (0.9 * e + up * w * f)); this.flat[c + 2] = p.z + tx * ox + tz * lean; const q = Math.min(1, 0.08 + r * 1.25) * (0.62 + 0.38 * sstep(-0.5, 0.75, up)); this.col[c] = lerp(0.55, 1, q); this.col[c + 1] = lerp(0.36, 1, q); this.col[c + 2] = lerp(0.23, 1, q); }
      if (i) for (let k = 0; k < K; k++) { const a = (v - 1) * K + k, b = (v - 1) * K + (k + 1) % K, c = v * K + k, d = v * K + (k + 1) % K, q = this.ni; this.idx[q] = a; this.idx[q + 1] = b; this.idx[q + 2] = c; this.idx[q + 3] = b; this.idx[q + 4] = d; this.idx[q + 5] = c; this.ni += 6; }
    } this.n += n;
  }
  normals() {
    const K = this.K, p = this.pos, N = this.nor; for (let i = 0; i < this.n; i++) { const a = this.link[i] ? i - 1 : i, b = i + 1 < this.n && this.link[i + 1] ? i + 1 : i; for (let k = 0; k < K; k++) { const A = (a * K + k) * 3, B = (b * K + k) * 3, C = (i * K + (k + 1) % K) * 3, D = (i * K + (k + K - 1) % K) * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[C] - p[D], vy = p[C + 1] - p[D + 1], vz = p[C + 2] - p[D + 2]; let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const l = Math.hypot(x, y, z) || 1, o = (i * K + k) * 3; N[o] = x / l; N[o + 1] = y / l; N[o + 2] = z / l; } }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
  gather(at) { for (let i = 0; i < this.n; i++) for (let k = 0; k < this.K; k++) { const c = (i * this.K + k) * 3; this.fin[c] = at.x + (this.flat[c] - this.mid[i * 3]) * 0.4; this.fin[c + 1] = at.y + (this.flat[c + 1] - this.mid[i * 3 + 1]) * 0.4; this.fin[c + 2] = at.z + (this.flat[c + 2] - this.mid[i * 3 + 2]) * 0.4; } for (const d of this.dabs) d.at = at; }
  showPuffs() { this.dab.material = this.coneMat; this.dab.count = this.puffs.length; this.dab.visible = this.puffs.length > 0; this.puffs.forEach((m, i) => this.dab.setMatrixAt(i, m)); this.dab.instanceMatrix.needsUpdate = true; }
  show(roll, pose) {
    const up = roll >= 1; this.mesh.visible = this.n > 1 && !up; if (up) { this.showPuffs(); return; } this.dab.material = this.flatMat; this.dab.visible = this.dabs.length > 0; if (roll > 0) { for (let i = 0; i < this.n * this.K; i++) { const c = i * 3; pose(this.flat[c], this.flat[c + 1], this.flat[c + 2], this.fin[c], this.fin[c + 1], this.fin[c + 2]); this.pos[c] = _p.x; this.pos[c + 1] = _p.y; this.pos[c + 2] = _p.z; } this.normals(); }
    this.dab.count = this.dabs.length; this.dabs.forEach((d, i) => { const w = d.at ? pose(d.x, d.y, d.z, d.at.x, d.at.y, d.at.z) : (_p.set(d.x, d.y, d.z), 0), s = d.s * (1 - 0.9 * w); this.dab.setMatrixAt(i, _m.compose(_p, _q.identity(), _s.set(s, s * 1.25, s))); }); this.dab.instanceMatrix.needsUpdate = true;
  }
}

class Decoration {
  constructor(crepe) {
    this.c = crepe; this.pile = new Pile(-1.26, -0.15, 1.26, 1.26, 0.03); this.fpile = new Pile(-0.46, -0.46, 0.46, 0.46, 0.022); this.skin = new Pile(-1.26, -0.15, 1.26, 1.26, 0.03); this.fskin = new Pile(-0.46, -0.46, 0.46, 0.46, 0.022); this.pool = {}; this.items = []; const S = this.shade = shadeSet(), mats = {}, own = (m) => mats[m] || (mats[m] = sunk(FM[m], S, new THREE.Matrix4()));
    for (const t in KIND) { if (isPipe(t)) { this.pool[t] = { count: 0, visible: false }; continue; } const k = KIND[t], im = new THREE.InstancedMesh(geo(k.g), t === 'sprinkle' ? FM[k.m] : own(k.m), k.max); im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = t !== 'sprinkle'; im.receiveShadow = true; if (t === 'sprinkle') im.instanceColor = new THREE.BufferAttribute(new Float32Array(k.max * 3).fill(1), 3); crepe.inner.add(im); this.pool[t] = im; }
    this.rib = { choco: new Ribbon(crepe.inner, FM.choco), caramel: new Ribbon(crepe.inner, FM.caramel) }; this.rope = { cream: new Rope(crepe.inner, 'cream', S), custard: new Rope(crepe.inner, 'custard', S) }; this.glaze = { choco: new Glaze(crepe.inner, 'choco'), caramel: new Glaze(crepe.inner, 'caramel') }; this.pend = []; this.swirl = {}; for (const t in SWIRL) { const loc = new THREE.Matrix4(), m = this.swirl[t] = put(crepe.inner, SWIRL[t][0], sunk(SWIRL[t][1], S, loc)); m.visible = false; m.userData.loc = loc; m.userData.at = new THREE.Vector3(); m.userData.q = new THREE.Quaternion(); m.userData.s = new THREE.Vector3(); m.userData.on = false; }
  }
  /* pile = where solid things come to rest (they sink into cream); skin = the surface you can see, for sauce and grains */
  stack(it) { const K = KIND[it.t], h = K.h * it.s * it.sy * (it.tall || 1) * (1 + 0.09 * Math.min(it.m || 0, 10)), r = K.r * it.s * it.r * (1 + 0.04 * Math.min(it.m || 0, 10)); if (!it.on || K.h <= 0.02) return; this.pile.add(it.x, it.z, r, it.base + h * (1 - (K.soft || 0))); this.skin.add(it.x, it.z, r * (K.soft ? 1.22 : 1), it.base + h); }
  /* what is being piped right now only counts as "already here" once the nozzle has moved on */
  settle(x, z) { this.pend = this.pend.filter((it) => { if (x !== undefined && Math.hypot(it.x - x, it.z - z) < 0.13) return true; this.stack(it); return false; }); }
  reset() { this.fresh = false; this.pend.length = 0; for (const t in this.rope) { const r = this.rope[t]; r.build([]); r.puffs = []; r.dab.visible = false; } this.items.length = 0; this.pile.clear(); this.skin.clear(); this.amount = {}; this.spill = 0; this.cutQ = {}; this.dirty = true; for (const t in this.swirl) { this.swirl[t].visible = false; this.swirl[t].userData.on = false; } for (const r in this.rib) { this.rib[r].reset(); this.glaze[r].clear(); } this.shade.uOn.value = 0; for (const t in this.pool) { this.pool[t].count = 0; this.pool[t].visible = false; } }
  on(x, z) { const c = this.c; if (z < -0.02) return false; return c.at(c.cx + x, c.cz + z) > HEPS || c.at(c.cx + x, c.cz - z) > HEPS; }
  count(t) { return this.amount[t] || 0; }
  add(t, x, z, o = {}) {
    const K = KIND[t], im = this.pool[t]; if (im.count >= K.max) return null; const pipe = isPipe(t), prev = this.items[this.items.length - 1]; if (pipe && prev && prev.st === o.st) this.settle(x, z); else this.settle();
    const on = this.on(x, z), s = K.s * (o.s || 1), sy = o.t || 1, r = K.r * s * (o.r || 1), base = !on ? 0 : t === 'sprinkle' ? (this.look(), Math.max(0, Flat.at(x, z) - 0.014)) : this.pile.under(x, z, r), yaw = Math.random() * TAU;
    const belly = t === 'straw' && Math.random() >= 0.82; let q; if (t === 'straw') q = !belly ? quat(-Math.PI / 2 + rand(-0.18, 0.18), 0, yaw, 'YXZ').premultiply(quat(0, rand(0, TAU), 0)) : quat(Math.PI / 2, 0, yaw, 'YXZ'); else if (t === 'sprinkle') q = quat(rand(-0.3, 0.3), yaw, rand(-0.35, 0.35), 'YXZ'); else if (t === 'cream' || t === 'custard') q = quat(rand(-0.1, 0.1), yaw, rand(-0.1, 0.1)); else if (t === 'blue') q = quat(rand(-1.4, 1.4), yaw, rand(-1, 1)); else q = quat(rand(-0.09, 0.09), yaw, rand(-0.09, 0.09));
    if (t !== 'sprinkle') this.fresh = false; const it = { t, i: im.count++, x, z, y: base + 0.012 + (K.lift || 0) * s, s, sy, r: o.r || 1, q, on, age: 0, drop: o.drop === undefined ? 0.5 : o.drop, dur: o.dur || 0.28, fx: 0, fy: 0, fz: 0, fq: q, fs: s, base, tall: belly ? 1.75 : t === 'straw' ? 1.15 : 1, st: o.st, m: pipe && prev && prev.t === t && prev.st === o.st && Math.hypot(prev.x - x, prev.z - z) < 0.022 ? (prev.m || 0) + 1 : 0 };
    it.rho = Math.hypot(x, z); it.phi = Math.atan2(z, x); im.visible = true; if (pipe) { it.age = 1; if (it.m) it.base = prev.base; } if (t === 'sprinkle') { im.setColorAt(it.i, pick(SPRINKLE)); im.instanceColor.needsUpdate = true; }
    if (on) { if (pipe) this.pend.push(it); else this.stack(it); this.amount[t] = (this.amount[t] || 0) + (o.n === undefined ? 1 : o.n); } else this.spill += o.n === undefined ? 1 : Math.min(1, o.n * 2);
    this.items.push(it); this.dirty = true; return it;
  }
  /* what is on the crepe right now, photographed once per stroke */
  look() {
    if (this.fresh) return; this.settle(); for (const it of this.items) it.age = 1; this.dirty = true; this.update(0); const c = this.c, l = [c.top, c.bot]; for (const t in this.pool) if (t !== 'sprinkle' && !isPipe(t) && this.pool[t].count) l.push(this.pool[t]); for (const t in this.rope) { if (this.rope[t].mesh.visible) l.push(this.rope[t].mesh); if (this.rope[t].dab.visible) l.push(this.rope[t].dab); } for (const t in this.rib) if (this.rib[t].n > 1) l.push(this.rib[t].mesh); Flat.shoot(l); this.fresh = true;
  }
  sauce(t, x, z, w) { this.look(); const r = this.rib[t], l0 = r.length; if (!this.on(x, z)) { r.lift(); this.spill += 0.02; return; } r.add(x, z, w, Flat); this.amount[t] = (this.amount[t] || 0) + (r.length - l0); }
  plan() { planFinish(this); }                                     // see finish.js
  touch() { this.dirty = true; }
  update(dt) {
    let moving = false; for (const it of this.items) if (it.age < 1) { it.age = Math.min(1, it.age + dt / it.dur); moving = true; }
    if (!moving && !this.dirty) return; this.dirty = false; const c = this.c, roll = c.roll, up = roll >= 1, psi = Math.PI * roll, Q = c.rollQ, used = {};
    for (const t in this.swirl) { const w = this.swirl[t], U = w.userData, g = sstep(0.45, 0.97, roll); w.visible = U.on && g > 0.02; if (!w.visible) continue; w.position.copy(U.at); w.quaternion.copy(U.q); w.scale.copy(U.s).multiplyScalar(0.3 + 0.7 * g); if (!up) { w.position.applyQuaternion(Q); w.position.y += c.rollLift; w.quaternion.premultiply(Q); } }
    const pose = (x, y, z, fx, fy, fz) => { if (roll <= 0) { _p.set(x, y, z); return 0; } const w = up ? 1 : sstep(0, 0.75, psi - Math.max(0, Math.atan2(z, x))); if (w <= 0) { _p.set(x, y, z); return 0; } _a.set(fx, fy, fz); if (!up) { _a.applyQuaternion(Q); _a.y += c.rollLift; } _p.set(x, y, z).lerp(_a, w); return w; };
    for (const t in this.rope) { const r = this.rope[t], n = this.pool[t].count, last = n ? this.items.length : 0; if (r.sig !== n + '/' + last) { r.sig = n + '/' + last; if (roll <= 0) r.build(this.items); } if (n || r.mesh.visible) r.show(roll, pose); }
    for (const it of this.items) {
      if (isPipe(it.t)) continue; const w = pose(it.x, it.y, it.z, it.fx, it.fy, it.fz); _q.copy(it.q); if (w > 0) { _q2.copy(it.fq); if (!up) _q2.premultiply(Q); _q.slerp(_q2, w); } let s = lerp(it.s, it.fs, w), sy = s * it.sy;
      if (it.age < 1) { const a = it.age; _p.y += it.drop * (1 - a * a); } else if (!it.on && roll > 0) s = sy = s * Math.max(0.001, 1 - roll * 4);
      _m.compose(_p, _q, _s.set(s * it.r, sy, s * it.r)); this.pool[it.t].setMatrixAt(it.i, _m); used[it.t] = 1;
    }
    for (const t in used) this.pool[t].instanceMatrix.needsUpdate = true; if (roll > 0) for (const k in this.rib) { this.rib[k].morph(pose); this.glaze[k].mesh.visible = up && this.glaze[k].on; if (up) this.rib[k].mesh.visible = false; }
  }
  /* is the filling spread nicely, or all in one corner? */
  balance() {
    const R = this.c.R; let m = 0, sx = 0, sz = 0; const bin = {}; const put_ = (x, z, w) => { m += w; sx += x * w; sz += z * w; bin[Math.floor((x / R + 1) * 2.5) + ',' + (z > 0.45 * R ? 1 : 0)] = 1; };
    for (const it of this.items) if (it.on) put_(it.x, it.z, it.t === 'sprinkle' ? 0.04 : it.t === 'cream' || it.t === 'custard' ? 0.4 : 1);
    for (const k in this.rib) { const r = this.rib[k]; for (let i = 0; i < r.n; i += 4) put_(r.flat[(i * r.K + 3) * 3], r.flat[(i * r.K + 3) * 3 + 2], 0.12); }
    if (!m) return 0; const off = Math.hypot(sx / m, (sz / m - 0.45 * R) * 0.8), n = Object.keys(bin).length; return clamp(100 - Math.max(0, off - 0.10) * 260 - Math.max(0, 5 - n) * 13 - this.spill * 5, 0, 100);
  }
}

/* ---------- tools that follow the hand */
const Tools = {};
(function buildTools() {
  const G = (n) => { const g = new THREE.Group(); g.visible = false; scene.add(g); Tools[n] = g; return g; };
  let g = G('tonbo'); put(g, 'tonbo', baked('tonbo', { roughness: 0.55 }));
  g = G('ladle'); put(g, 'ladle', STEEL); Tools.batterMat = std('#ecd6a4', 0.2); Tools.ladleBatter = put(g, new THREE.CircleGeometry(0.185, 32).rotateX(-Math.PI / 2), Tools.batterMat, 0, -0.05, 0, false);
  Tools.stream = put(scene, new THREE.CylinderGeometry(0.018, 0.028, 1, 12).translate(0, -0.5, 0), Tools.batterMat); Tools.stream.visible = false;
  g = G('spatula'); put(g, 'spatulaBlade', STEEL); put(g, 'spatulaHandle', baked('spatulaHandle', { roughness: 0.4 }));
  g = G('knife'); put(g, 'knifeBlade', std('#dfe3e8', 0.16, 1)); put(g, 'knifeHandle', baked('knifeHandle', { roughness: 0.35 })); g.scale.setScalar(1.15);
  for (const [n, tint] of [['cream', '#ffffff'], ['custard', '#ffe39a']]) { g = G(n); const b = new THREE.Group(); put(b, 'bagNozzle', STEEL); put(b, 'bag', baked('bag', { roughness: 0.5, color: col(tint) })); const tail = put(b, new THREE.SphereGeometry(1, 20, 14), b.children[1].material, 0, 0.8, 0); tail.scale.set(0.15, 0.1, 0.15); b.rotation.set(0.95, 0, -0.5); b.scale.setScalar(0.8); g.add(b); }
  for (const [n, c, cap] of [['choco', '#4a2412', '#d23a6a'], ['caramel', '#c8782c', '#fff1dc']]) { g = G(n); const b = bottle(c, cap, n); b.rotation.set(Math.PI + 0.98, 0, 0.55); const i = new THREE.Group(); b.position.y = 0; b.children.forEach((o) => { o.position.y -= 0.62; }); i.add(b); g.add(i); }
  g = G('sprinkle'); { const b = jar(); b.rotation.set(Math.PI + 0.9, 0, 0.5); b.position.set(0.1, 0.24, 0.16); g.add(b); }
  g = G('ice'); { const m = put(g, 'ice', FM.ice, 0, 0, 0); m.scale.setScalar(1.25); }
  g = G('blue'); for (let i = 0; i < 6; i++) { const m = put(g, 'blue', FM.blue, Math.cos(i) * 0.05, 0.03 + (i % 2) * 0.05, Math.sin(i * 1.9) * 0.05); m.scale.setScalar(1.3); }
  for (const t of ['straw', 'banana', 'kiwi', 'cheese', 'brownie']) { g = G(t); const k = KIND[t], m = put(g, k.g, FM[k.m]); m.scale.setScalar(k.s); if (t === 'straw') { m.rotation.x = -Math.PI / 2; m.position.y = 0.09; } }
})();
function bottle(c, cap, kind) {
  const g = new THREE.Group(); put(g, 'bottleBody', new THREE.MeshPhysicalMaterial({ color: col(c), roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 })); put(g, 'bottleCap', std(cap, 0.35));
  const t = canvasTex(512, 128, (x, w, h) => { x.fillStyle = '#fff6e6'; x.fillRect(0, 0, w, h); x.fillStyle = c; x.font = (kind === 'choco' ? '46px ' : '34px ') + F_POP; x.textAlign = 'center'; for (const u of [128, 384]) x.fillText(kind === 'choco' ? 'チョコ' : 'キャラメル', u, 80); x.fillRect(0, 6, w, 6); x.fillRect(0, h - 12, w, 6); });
  put(g, new THREE.CylinderGeometry(0.1195, 0.1195, 0.12, 40, 1, true), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }), 0, 0.095, 0, false).rotation.y = -Math.PI / 2; return g;
}
function jar() { const g = new THREE.Group(); put(g, 'jar', baked('jar', { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 })); put(g, 'jarLid', STEEL); return g; }

const waffleTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e3a655'; g.fillRect(0, 0, w, h); for (const [o, c] of [[0, '#b87429'], [5, '#f4c987']]) { g.strokeStyle = c; g.lineWidth = 5; for (let i = -w; i < w * 2; i += 32) { g.beginPath(); g.moveTo(i + o, 0); g.lineTo(i + w + o, h); g.moveTo(i + w + o, 0); g.lineTo(i + o, h); g.stroke(); } } });
function waffleCone() { return new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.32, 32, 1), new THREE.MeshStandardMaterial({ map: waffleTex, roughness: 0.75 })); }

/* ---------- containers on the counter (click them to pick up that topping) */
const bowls = {}, HIT_GEO = new THREE.CylinderGeometry(0.42, 0.42, 0.24, 12), HIT_MAT = new THREE.MeshBasicMaterial({ visible: false }), RING_GEO = new THREE.RingGeometry(0.37, 0.43, 48).rotateX(-Math.PI / 2), RING_MAT = new THREE.MeshBasicMaterial({ color: col('#d23a6a'), transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false });
(function buildBowls() {
  const order = ['cream', 'straw', 'banana', 'custard', 'kiwi', 'cheese', 'blue', 'choco', 'ice', 'caramel', 'sprinkle', 'brownie'];
  const pileUp = (g, name, mat, n, r, s, y0, dy) => { const im = new THREE.InstancedMesh(geo(name), mat, n); for (let i = 0; i < n; i++) { const a = i * 2.39996, q = r * Math.sqrt((i % Math.ceil(n * 0.6)) / (n * 0.6)); _m.compose(_p.set(Math.cos(a) * q, y0 + dy * Math.floor(i / (n * 0.6)) * 1.0 + (q / r) ** 2 * 0.03, Math.sin(a) * q), quat(rand(-3, 3), rand(0, 6), rand(-3, 3)), _s.setScalar(s)); im.setMatrixAt(i, _m); } im.castShadow = im.receiveShadow = true; g.add(im); };
  order.forEach((t, i) => {
    const g = new THREE.Group(), [x, z] = LAYOUT.round[i]; g.position.set(x, COUNTER_Y, z);
    if (['cream', 'straw', 'custard', 'kiwi', 'blue', 'sprinkle'].includes(t)) put(g, 'bowl', FM.bowl);
    if (t === 'cream') { const m = put(g, 'cream', FM.cream, 0, 0.04, 0); m.scale.set(2.25, 1.7, 2.25); } if (t === 'custard') { const m = put(g, 'custard', FM.custard, 0, 0.075, 0); m.scale.set(1.95, 1.45, 1.95); }
    if (t === 'straw') [[0, 0.1, 0.14, 0.3], [0.14, 0.1, -0.02, 1.7], [-0.14, 0.1, 0.02, 3.2], [0.02, 0.1, -0.15, 4.4], [0.05, 0.2, 0.03, 0.9], [-0.07, 0.19, -0.05, 2.6]].forEach(([a, b, c, r]) => { const s = new THREE.Group(); put(s, 'straw', FM.straw); put(s, 'leaf', FM.leaf); s.position.set(a, b, c); s.rotation.set(1.3, r, 0.3, 'YXZ'); s.scale.setScalar(1.25); g.add(s); });
    if (t === 'kiwi') { [[-0.1, 0.11, -0.12, 0.5], [0.13, 0.11, -0.1, 2.5]].forEach(([a, b, c, r]) => { const m = put(g, 'kiwiSkin', FM.kiwiSkin, a, b, c); m.rotation.y = r; m.scale.setScalar(1.05); }); [[-0.12, 0.12, 0.1, 0.5, 0.2], [0.13, 0.12, 0.08, 0.45, -0.25], [0, 0.17, -0.02, 0.35, 0]].forEach(([a, b, c, rx, rz]) => { const m = put(g, 'kiwi', FM.kiwi, a, b, c); m.scale.set(1.62, 2.2, 1.62); m.rotation.set(rx, 0, rz); }); }
    if (t === 'blue') pileUp(g, 'blue', FM.blue, 46, 0.24, 1.15, 0.075, 0.055);
    if (t === 'banana') { const m = put(g, 'bananaSkin', FM.bananaSkin, 0.02, 0.09, 0); m.rotation.set(Math.PI / 2, 0, 0.9); m.scale.setScalar(1.12); }
    if (t === 'cheese' || t === 'brownie') { const b = put(g, 'board', FM.board, 0, 0.03, 0); b.scale.set(0.46, 0.55, 0.42); const m = put(g, t + 'Bar', FM[t + 'Bar'], 0, 0.03, 0); m.scale.set(1.05, 1.4, 1.4); g.rotation.y = i < 6 ? 0.25 : -0.25; }
    if (t === 'choco' || t === 'caramel') { const b = t === 'choco' ? bottle('#4a2412', '#d23a6a', t) : bottle('#c8782c', '#fff1dc', t), h = g.userData.lay = new THREE.Group(); h.add(b); b.scale.setScalar(1.25); g.add(h); } if (t === 'sprinkle') { const m = new THREE.InstancedMesh(geo('sprinkle'), FM.sprinkle, 420); for (let i = 0; i < 420; i++) { const a = i * 2.39996, q = 0.29 * Math.sqrt((i + 0.5) / 420); _m.compose(_p.set(Math.cos(a) * q, 0.10 + 0.075 * (1 - (q / 0.29) ** 2) + rand(-0.006, 0.01), Math.sin(a) * q), quat(rand(-0.5, 0.5), rand(0, 6), rand(-0.5, 0.5)), _s.setScalar(2)); m.setMatrixAt(i, _m); m.setColorAt(i, pick(SPRINKLE)); } m.receiveShadow = true; put(g, new THREE.CylinderGeometry(0.29, 0.2, 0.1, 32), std('#f3b8c8', 0.7), 0, 0.055, 0, false); g.add(m); }
    if (t === 'ice') { put(g, 'tub', STEEL); put(g, 'iceFill', FM.iceFill = baked('iceFill', { roughness: 0.55 }), 0, 0.01, 0); for (const [a, b, c, r] of [[-0.12, 0.17, 0.07, 0.4], [0.13, 0.17, 0.05, 2], [0, 0.19, -0.11, 4]]) { const m = put(g, 'ice', FM.ice, a, b, c); m.rotation.y = r; } const w = waffleCone(); w.position.set(0.1, 0.36, -0.13); w.rotation.set(-0.35, 0, -0.5); w.castShadow = true; g.add(w); }
    { const hit = new THREE.Mesh(HIT_GEO, HIT_MAT); hit.position.y = 0.12; g.add(hit); const r = put(g, RING_GEO, RING_MAT.clone(), 0, 0.012, 0, false); r.receiveShadow = false; r.visible = false; g.userData.ring = r; } g.userData.lift = 0; g.traverse((o) => { o.userData.bowl = t; }); scene.add(g); bowls[t] = g;
  });
})();

/* ---------- cutting board */
const Board = {
  x: 3.4, y: -0.245, z: -1.0, type: null, cuts: [], pieces: [], group: new THREE.Group(), S: 1.5,
  init() { this.group.position.set(this.x, this.y, this.z); put(this.group, 'board', FM.board); this.food = new THREE.Group(); this.group.add(this.food); scene.add(this.group);
    const t = canvasTex(16, 256, (x, w, h) => { x.clearRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = '#ffffff'; x.fillRect(0, i * 32 + 3, w, 22); x.fillStyle = '#1f8f7c'; x.fillRect(4, i * 32 + 6, w - 8, 16); } }), m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false }), q = new THREE.PlaneGeometry(0.02, 0.62).rotateX(-Math.PI / 2);
    this.lines = Array.from({ length: 10 }, () => { const l = new THREE.Mesh(q, m); l.position.y = 0.1; l.renderOrder = 6; l.visible = false; this.group.add(l); return l; }); },
  /* dotted lines that show where to cut (beginner mode only) */
  hints(on) { const x = on && this.type ? this.ideal() : []; this.lines.forEach((l, i) => { l.visible = i < x.length; if (l.visible) l.position.x = x[i]; }); },
  start(type, want) {
    this.clear(); this.type = type; this.want = want; this.cuts = []; this.chops = 0; const D = ASSETS.data;
    if (type === 'straw') { const n = Math.max(1, Math.ceil(want / 2)); this.berries = []; for (let i = 0; i < n; i++) { const g = new THREE.Group(), x = (i - (n - 1) / 2) * Math.min(0.36, 1.2 / n); const w = new THREE.Group(); put(w, 'straw', FM.straw); put(w, 'leaf', FM.leaf); w.rotation.set(Math.PI / 2 + 0.12, 0, 0); w.position.y = 0.098; w.scale.setScalar(1.5); g.add(w); g.position.x = x; this.food.add(g); this.berries.push({ g, w, x, cut: null }); } }
    else { const m = { banana: 'bananaWhole', kiwi: 'kiwiWhole', cheese: 'cheeseBar', brownie: 'brownieBar' }[type]; this.model = m; this.d = D[m]; this.L = this.d.L * this.S; this.rebuild(0); }
  },
  clear() { for (const o of [...this.food.children]) { this.food.remove(o); o.traverse((q) => { if (q.userData.own) q.material.dispose(); }); } this.pieces = []; this.berries = null; this.type = null; this.hints(false); },
  shape(x) { const t = clamp(x / this.L + 0.5, 0, 1) * 40, i = Math.min(39, t | 0), f = t - i, d = this.d; return d.r ? { r: lerp(d.r[i], d.r[i + 1], f) * this.S, c: -lerp(d.c[i], d.c[i + 1], f) * this.S } : null; },
  rebuild(gap) {
    for (const o of [...this.food.children]) { this.food.remove(o); o.traverse((q) => { if (q.userData.own) q.material.dispose(); }); }
    const ed = [-this.L / 2, ...this.cuts, this.L / 2], n = ed.length - 1, round = !!this.d.r, S = this.S, capT = round ? this.type : this.type + 'Cut'; this.pieces = [];
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * gap, a = ed[i], b = ed[i + 1], m = FM[this.model].clone(); m.clippingPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -(a + o + this.x)), new THREE.Plane(new THREE.Vector3(-1, 0, 0), b + o + this.x)];
      const g = new THREE.Mesh(geo(this.model), m); g.userData.own = 1; g.scale.setScalar(S); g.position.set(o, round ? 0.066 * S : 0, 0); g.castShadow = g.receiveShadow = true; this.food.add(g);
      for (const [x, s, inner] of [[a, -1, i > 0], [b, 1, i < n - 1]]) { if (!inner) continue; let c; if (round) { const q = this.shape(x); c = new THREE.Mesh(CAP_ROUND, FM[capT]); c.position.set(x + o, 0.066 * S, q.c); c.scale.set(1, q.r * 1.02, q.r * 1.02); } else { FM[capT] = FM[capT] || baked(capT, { roughness: 0.75 }); c = new THREE.Mesh(CAP_SQUARE, FM[capT]); c.position.set(x + o, this.d.h * S / 2, 0); c.scale.set(1, this.d.h * S * 0.98, this.d.w * S * 0.98); } c.rotation.y = s > 0 ? 0 : Math.PI; c.receiveShadow = true; this.food.add(c); }
      this.pieces.push({ a, b, o });
    }
  },
  /* returns 'cut', 'miss' or 'thin' */
  chop(x) {
    this.chops++;
    if (this.berries) { const b = this.berries.find((q) => q.cut === null && Math.abs(x - q.x) < 0.13); if (!b) return 'miss'; b.cut = x - b.x; b.w.visible = false; for (const s of [-1, 1]) { const h = put(b.g, 'strawHalf', FM.strawHalf); h.scale.set(1.5, 1.5, 1.5 * clamp(1 + s * b.cut * 5, 0.45, 1.55)); h.position.set(s * 0.03, 0.098, 0); h.rotation.set(-Math.PI / 2, 0, 0); const q0 = quat(Math.PI / 2 + 0.12, 0, 0).multiply(quat(0, s * Math.PI / 2 * -1, 0)), q1 = quat(-Math.PI / 2 + 0.25, 0, s * 0.25, 'YXZ'); tween(0.22, (k) => { h.quaternion.copy(q0).slerp(q1, easeOut(k)); h.position.x = s * (0.02 + 0.06 * k); h.position.y = 0.098 + Math.sin(k * Math.PI) * 0.05; }); } return 'cut'; }
    for (const p of this.pieces) { const l = x - p.o; if (l > p.a && l < p.b) { if (l - p.a < 0.03 || p.b - l < 0.03) return 'thin'; this.cuts.push(l); this.cuts.sort((a, b) => a - b); tween(0.12, (k) => this.type && this.rebuild(0.045 * (0.6 + 0.4 * k))); return 'cut'; } } return 'miss';
  },
  count() { return this.berries ? this.berries.filter((b) => b.cut !== null).length * 2 : this.cuts.length ? this.cuts.length + 1 : 0; },
  /* pieces for the crepe + how even the cuts were (0..100) */
  finish() {
    let out = [], q; const type = this.type;
    if (this.berries) { const c = this.berries.filter((b) => b.cut !== null); q = 100 - (c.reduce((a, b) => a + Math.abs(b.cut), 0) / Math.max(1, c.length)) * 900; for (const b of c) for (const s of [-1, 1]) out.push({ t: clamp(1 + s * b.cut * 5, 0.5, 1.5), r: 1 }); }
    else { const L = this.pieces.map((p) => p.b - p.a), av = L.reduce((a, b) => a + b, 0) / L.length, cv = Math.sqrt(L.reduce((a, b) => a + (b - av) ** 2, 0) / L.length) / av; q = 100 - Math.max(0, cv - 0.10) * 210; const base = { banana: 0.09, kiwi: 0.075, cheese: 0.19, brownie: 0.19 }[type]; for (const p of this.pieces) { const e = this.shape((p.a + p.b) / 2), l = (p.b - p.a) / base; out.push(this.d.r ? { t: clamp(l, 0.5, 2.4), r: clamp(e.r / (Math.max(...this.d.r) * this.S), 0.5, 1) } : { t: 1, r: clamp(l, 0.45, 1.5) }); } }
    this.clear(); return { pieces: shuffle(out), q: clamp(q, 0, 100) };
  },
  ideal() { if (this.berries) return this.berries.filter((b) => b.cut === null).map((b) => b.x); const n = this.want, L = this.L, out = []; for (let i = 1; i < n; i++) { const l = -L / 2 + (L * i) / n; if (this.cuts.some((c) => Math.abs(c - l) < (L / n) * 0.42)) continue; const p = this.pieces.find((q) => l > q.a && l < q.b); if (p) out.push(l + p.o); } return out; },
};
const CAP_ROUND = new THREE.CircleGeometry(1, 40).rotateY(Math.PI / 2), CAP_SQUARE = new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2);
Board.init();
