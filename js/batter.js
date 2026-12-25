/* The crepe: a thickness map of batter that is poured, raked, dries, tears, browns, folds and rolls. */
const FW = 1.2, FN = 128, CELL = (2 * FW) / FN, HMAX = 0.08, H0 = 0.0118, HEPS = 0.0024;
const POUR_VOL = Math.PI * 1.0 * H0 / (CELL * CELL);        // batter for a perfect crepe, in "thickness x cells"
const KF = 0.312, CA_F = Math.sqrt(1 - KF * KF), YAW = -0.80; // final cone: how pointed, and at which side its winding begins (0 = right, a quarter turn = front)
const NR = 34, NS = 160;
const STOPS = [0, 0.3, 0.63, 0.85, 1.15];
const RAMP_TOP = ['#f7eccb', '#f8df97', '#edbb58', '#bf7a2c', '#5f3316'].map(col), RAMP_BOT = ['#f7eccb', '#f4d486', '#e2a645', '#ab6728', '#43220f'].map(col);
const tmpP = { x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0 };

/* Every shape the crepe takes keeps its lengths, as a real thin sheet does.
   upright(): the finished cone standing on its tip. rollFrame(): the turn that lays that cone on the table, touching it along the ray at angle psi. */
function upright(rho, phi, out) {
  let ph = phi % TAU; if (ph < 0) ph += TAU; const far = ph > Math.PI + 1e-7; if (far) ph = TAU - ph;
  const lap = ph / KF, psi = lap + YAW, cp = Math.cos(psi), sp = Math.sin(psi), damp = Math.min(1, rho / 0.25), h = ((far ? 0.012 : 0) - 0.048 * lap / TAU) * damp;
  out.nx = -CA_F * cp; out.ny = KF; out.nz = -CA_F * sp; out.x = rho * KF * cp + h * out.nx; out.y = rho * CA_F + h * out.ny; out.z = rho * KF * sp + h * out.nz; return out;
}
const _rm = new THREE.Matrix4(), _rn = new THREE.Matrix4(), _r1 = new THREE.Vector3(), _r2 = new THREE.Vector3(), _r3 = new THREE.Vector3(), _ry = new THREE.Vector3(0, 1, 0);
function rollFrame(psi, q) {
  const A = psi / KF + YAW, c = Math.cos(psi), s = Math.sin(psi), ax = _r1.set(CA_F * c, KF, CA_F * s).clone(), e1 = _r2.set((c - CA_F * ax.x) / KF, -CA_F, (s - CA_F * ax.z) / KF).clone(), e2 = _r3.set(s, 0, -c).clone();
  _rm.makeBasis(e1, ax, e2); _rn.makeBasis(_r1.set(Math.cos(A), 0, Math.sin(A)), _ry, _r2.set(Math.sin(A), 0, -Math.cos(A))).transpose(); return q.setFromRotationMatrix(_rm.multiply(_rn));
}
/* the far half while it is folded over: a strip that bends at the crease and trails a little at its free edge */
const FOLD_N = 48, foldU = new Float32Array(FOLD_N + 1), foldY = new Float32Array(FOLD_N + 1);
function foldStrip(f, R) {
  const w = lerp(0.12, 0.034, f), th = Math.PI * f, lag = 0.95 * Math.sin(Math.PI * f), ds = R / FOLD_N; let u = 0, y = 0; foldU[0] = foldY[0] = 0;
  for (let i = 1; i <= FOLD_N; i++) { const d = (i - 0.5) * ds, a = th * Math.min(1, d / w) - lag * d; u += Math.cos(a) * ds; y += Math.sin(a) * ds; foldU[i] = u; foldY[i] = Math.max(0.003, y); }
}
const softWave = (x, z, s) => 0.5 + 0.5 * Math.sin(x * 4.6 + z * 3.1 + s) * Math.cos(z * 5.3 - x * 1.7 + s * 2);

const HOOD = 0.055;                                            // the rim stands up behind the filling and dips in front, so you can see in
function crepeMaterial(side, field, ramp, heat, bumps) {
  const m = new THREE.MeshStandardMaterial({ side, roughness: 0.7, alphaToCoverage: true, normalMap: tex(bumps), normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 0.9 });
  const u = { tField: { value: field }, tHeat: { value: tex(heat) }, uCook: { value: 0 }, uDisp: { value: 0 }, uRamp: { value: ramp }, uGain: { value: 0.55 }, uPin: { value: 0.16 }, uFirst: { value: 0 }, uDeep: { value: 0 }, uRim: { value: 1 } };
  m.userData.u = u; m.customProgramCacheKey = () => 'crepe';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D tField; uniform float uDisp; varying vec3 vCone; varying float vIn;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n float fr = texture2D(tField, uv).r; transformed.y += fr * fr * ${HMAX.toFixed(3)} * uDisp; vCone = position; vIn = -dot(normalize(normal.xz + 1e-5), normalize(position.xz + 1e-5));\n#ifdef FLIP_SIDED\n vIn = -vIn;\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tField; uniform sampler2D tHeat; uniform float uCook; uniform float uDisp; uniform float uGain; uniform float uPin; uniform vec3 uRamp[5]; uniform float uFirst; uniform float uDeep; uniform float uRim; varying vec3 vCone; varying float vIn; float wet = 0.;
vec3 crepeRamp(float c){ vec3 r = mix(uRamp[0], uRamp[1], clamp(c / .3, 0., 1.)); r = mix(r, uRamp[2], clamp((c - .3) / .33, 0., 1.)); r = mix(r, uRamp[3], clamp((c - .63) / .22, 0., 1.)); return mix(r, uRamp[4], clamp((c - .85) / .3, 0., 1.)); }`)
      .replace('#include <map_fragment>', `
 vec4 F = texture2D(tField, vUv); float th = F.r * F.r * ${HMAX.toFixed(3)}; vec3 hm = texture2D(tHeat, vUv).rgb;
 float lace = th + ((hm.g - .5) * .0030 - hm.b * .0014) * (1. - .92 * uDeep) - ${HEPS.toFixed(4)}; float edge = clamp(lace / max(fwidth(lace), 1e-5) + .5, 0., 1.); if (edge < .06) discard;
 float tf = clamp(pow(${H0.toFixed(4)} / max(th, .003), .45), .5, 1.5); tf = mix(min(tf, 1.06), tf, smoothstep(.0035, .0085, th)); tf = mix(tf, clamp(tf, .92, 1.03), .85 * uDeep); float ck = uCook * tf;
 ck += (hm.r - .36) * uGain * smoothstep(.03, .45, ck); ck -= hm.b * uPin * smoothstep(.1, .4, ck);
 ck += (1. - smoothstep(.0028, .0085, th)) * mix(.10, .015, uDeep) * smoothstep(.12, .55, uCook); ck = min(ck, uCook * 1.7 + .02); ck -= uFirst * uDeep * .17 * smoothstep(.25, .55, ck);
 wet = 1. - smoothstep(.02, .30, ck); wet = max(wet, smoothstep(.5, 0., F.a) * .9 * step(uCook, .3));
 diffuseColor.rgb = crepeRamp(ck) * (.92 + .16 * hm.g) * mix(1., .94, smoothstep(.02, .05, th)); diffuseColor.a = edge;
 vec3 deep = mix(vec3(1.), vec3(.50, .36, .24), uDeep * smoothstep(-.1, .5, vIn) * smoothstep(.0, .34, uRim * (1. - ${HOOD.toFixed(3)} * vCone.z / max(length(vCone.xz), .01)) - vCone.y));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(.52 + .3 * hm.b + .16 * hm.g, .16, wet);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .80, .48) * .085 * (1. - wet) * deep;')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= deep; reflectedLight.indirectSpecular *= deep; reflectedLight.directDiffuse *= mix(vec3(1.), deep, .5);')
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (1. - .92 * wet);') + `
 vec2 gr = (F.gb - .5) * 4.; if (uDisp > 0.) normal = normalize(normal + (viewMatrix * vec4(-gr.x, 0., -gr.y, 0.)).xyz * uDisp);`);
  };
  return m;
}

/* the paper sleeve: raspberry gingham on white, a white border along the cut edges, plain on the inside, and a badge with the name of the shop */
const paperTex = canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#fffaf3'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(214,40,86,.52)'; const n = w / 4; for (let i = 0; i < 2; i++) { g.fillRect(i * 2 * n, 0, n, w); g.fillRect(0, i * 2 * n, w, n); }
  g.strokeStyle = 'rgba(255,250,243,.28)'; g.lineWidth = 1.5; for (let i = 3; i < w * 2; i += 7) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i - w, w); g.stroke(); }
}); paperTex.wrapS = paperTex.wrapT = THREE.RepeatWrapping; paperTex.anisotropy = 8;
const PAPER_TILE = 0.115;
const wrapR = (s, over = 0) => s * KF + 0.050 * Math.min(1, s * 4.3) + 0.010 + 0.10 * Math.max(0, s - 0.93) + over;
const wrapTop = (a) => { let d = Math.abs(a + Math.PI / 2 - 0.50) % TAU; d = Math.min(d, TAU - d); return 0.725 + 0.105 * (1 - Math.sin(a)) + 0.27 * Math.pow(Math.max(0, 1 - d / 1.25), 1.12); };      // low in front, a tall corner behind
const wrapperGeo = (() => {                                     // a sheet wound round the cone: over one whole turn, so its last edge runs slantwise down the front
  const A = 168, Q = 16, a0 = -0.95, pos = [], uv = [], cut = [], ix = [];
  for (let i = 0; i <= Q; i++) for (let j = 0; j <= A; j++) { const u = j / A, t = i / Q, turn = TAU + 1.05 + 0.75 * (1 - t), a = a0 + u * turn, flap = sstep(0.80, 1, u), top = wrapTop(a) - 0.05 * flap, s = top * t, wob = (0.005 * Math.sin(a * 5 + t * 6) + 0.003 * Math.sin(a * 11 - t * 9)) * t, r = wrapR(s, 0.010 * u + wob + 0.010 * flap * t), f = a * KF + 0.75; pos.push(Math.cos(a) * r, s * CA_F - 0.05, Math.sin(a) * r); uv.push(Math.cos(f) * s / PAPER_TILE, Math.sin(f) * s / PAPER_TILE); cut.push(top - s, (1 - u) * turn * r); }
  for (let i = 0; i < Q; i++) for (let j = 0; j < A; j++) { const p = i * (A + 1) + j, q = p + A + 1; ix.push(p, q, p + 1, p + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('cut', new THREE.Float32BufferAttribute(cut, 2)); g.computeVertexNormals(); return g;
})();
const wrapperMat = new THREE.MeshStandardMaterial({ map: paperTex, normalMap: tex('paper_n', false, true), normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.62, side: THREE.DoubleSide });
wrapperMat.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cut; varying vec2 vCut;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCut = cut;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCut;').replace('#include <map_fragment>', `#include <map_fragment>
 float bw = min(vCut.x, vCut.y), fw = fwidth(bw); diffuseColor.rgb = mix(vec3(.96, .93, .88), diffuseColor.rgb, smoothstep(.020 - fw, .020 + fw, bw)); if (!gl_FrontFacing) diffuseColor.rgb = mix(vec3(.90, .86, .80), diffuseColor.rgb, .10);`);
};
const drawBadge = (g, w, h) => {
  g.clearRect(0, 0, w, h); const X = w / 2, Y = h / 2; g.fillStyle = '#fffaf3'; g.beginPath(); for (let i = 0; i <= 240; i++) { const a = (i / 240) * TAU, k = 1 + 0.022 * Math.cos(a * 26); g.lineTo(X + Math.cos(a) * (X - 12) * k, Y + Math.sin(a) * (Y - 12) * k); } g.fill();
  g.strokeStyle = '#c42a58'; g.lineWidth = 7; g.beginPath(); g.ellipse(X, Y, X - 34, Y - 32, 0, 0, TAU); g.stroke(); g.fillStyle = '#b01f4c'; g.textAlign = 'center'; const name = typeof shopName === 'string' ? shopName : ''; let z = 78; do g.font = z-- + 'px ' + F_POP; while (g.measureText(name).width > w - 118 && z > 20);
  g.fillText(name, X, Y + z * 0.36 + 6); g.font = '700 32px ' + F_ROUND; g.fillStyle = '#8a5a3c'; g.fillText('CREPE', X, Y - 62); for (const e of [-1, 1]) { g.beginPath(); g.moveTo(X + e * 66, Y - 73); g.lineTo(X + e * 112, Y - 73); g.strokeStyle = '#d9a35c'; g.lineWidth = 4; g.stroke(); } g.fillStyle = '#d23a6a'; for (const e of [-1, 0, 1]) { g.beginPath(); g.arc(X + e * 30, Y + 80, e ? 6 : 9, 0, TAU); g.fill(); }
};
const badgeTex = canvasTex(512, 300, drawBadge);
const badgeGeo = (() => { const N = 20, M = 6, W = 0.29, H = 0.17, pos = [], uv = [], ix = []; for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) { const X = (j / N - 0.5) * W, s = 0.545 + (i / M - 0.5) * H, r = wrapR(s, 0.030), a = Math.PI / 2 - X / r; pos.push(Math.cos(a) * r, s * CA_F - 0.05, Math.sin(a) * r); uv.push(j / N, i / M); } for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const p = i * (N + 1) + j, q = p + N + 1; ix.push(p, p + 1, q, p + 1, q + 1, q); } const g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; })();
signs.push(badgeTex);
const badgeMat = new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.6, alphaTest: 0.5 });

/* looking into the mouth of the finished cone: the inner turns of the crepe lie there in soft folds and carry the filling */
const nestGeo = (() => {
  const A = 96, Q = 14, pos = [], col = [], uv = [], ix = [], rid = (v) => 1 - Math.abs(Math.sin(v)), hi = new THREE.Color('#f2d488'), lo = new THREE.Color('#b98644'), c = new THREE.Color();
  for (let i = 0; i <= Q; i++) for (let j = 0; j <= A; j++) { const r = i / Q, a = (j / A) * TAU, f = 0.6 * rid(a * 1.5 + r * 3.1) + 0.4 * rid(a * 2.5 - r * 2.3 + 1.1), y = r * f * 0.10 + r * r * 0.07; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); c.copy(lo).lerp(hi, clamp(0.25 + f * 0.95 - (r > 0.85 ? (r - 0.85) * 2 : 0), 0, 1)).convertSRGBToLinear(); col.push(c.r, c.g, c.b); uv.push(0.5 + Math.cos(a) * r * 0.2, 0.5 + Math.sin(a) * r * 0.2); }
  for (let i = 0; i < Q; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + 1, d = a + A + 1, e = d + 1; ix.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
})();
const nestTex = canvasTex(512, 512, (g, w) => {                    // the pale inner side: soft mottling and the odd brown freckle
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, w); const spot = (n, r0, r1, c, a) => { for (let i = 0; i < n; i++) { const x = Math.random() * w, y = Math.random() * w, r = r0 + Math.random() * (r1 - r0), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c + a + ')'); q.addColorStop(0.55, c + a * 0.7 + ')'); q.addColorStop(1, c + '0)'); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, r, r * (0.6 + Math.random() * 0.4), Math.random() * 3, 0, TAU); g.fill(); } };
  spot(130, 14, 40, 'rgba(232,196,132,', 0.32); spot(120, 3, 9, 'rgba(196,128,56,', 0.75); spot(60, 2, 5, 'rgba(160,92,34,', 0.8);
});
const nestMat = new THREE.MeshStandardMaterial({ map: nestTex, vertexColors: true, normalMap: tex('crepeTop_n', false, true), normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.62, side: THREE.DoubleSide });

class Crepe {
  constructor() {
    this.group = new THREE.Group(); this.inner = new THREE.Group(); this.group.add(this.inner); scene.add(this.group);
    this.H = new Float32Array(FN * FN); this.S = new Float32Array(FN * FN); this.D = new Float32Array(FN * FN); this.T = new Float32Array(FN * FN);
    this.yield = new Float32Array(FN * FN); this.px = new Uint8Array(FN * FN * 4);
    this.field = new THREE.DataTexture(this.px, FN, FN, THREE.RGBAFormat); this.field.minFilter = this.field.magFilter = THREE.LinearFilter;
    const n = (NR + 1) * (NS + 1); this.pos = new Float32Array(n * 3); this.uv = new Float32Array(n * 2); this.polar = new Float32Array(n * 2);
    const idx = []; for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + 1, c = (i + 1) * (NS + 1) + j, d = c + 1; if (i === 0) idx.push(a, d, c); else idx.push(a, b, c, b, d, c); }
    this.geo = new THREE.BufferGeometry(); this.geo.setIndex(idx); this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2));
    this.matTop = crepeMaterial(THREE.FrontSide, this.field, RAMP_TOP, 'crepeTop_h', 'crepeTop_n'); this.matBot = crepeMaterial(THREE.BackSide, this.field, RAMP_BOT, 'crepeBot_h', 'crepeBot_n');
    this.top = new THREE.Mesh(this.geo, this.matTop); this.bot = new THREE.Mesh(this.geo, this.matBot);
    for (const m of [this.top, this.bot]) { m.receiveShadow = true; m.frustumCulled = false; this.inner.add(m); }
    this.wrap = put(this.inner, wrapperGeo, wrapperMat); this.wrap.visible = false; put(this.wrap, badgeGeo, badgeMat, 0, 0, 0, false); this.nest = new THREE.Mesh(nestGeo, nestMat); this.nest.receiveShadow = true; this.nest.visible = false; this.inner.add(this.nest);
    this.rollQ = new THREE.Quaternion(); this.rollLift = 0; this.deco = new Decoration(this); this.nest.material = sunk(nestMat, this.deco.shade, this.nest.matrix); this.reset();
  }
  reset() {
    this.H.fill(0); this.S.fill(0); this.D.fill(0); this.poured = 0; this.cook = 0; this.fold = 0; this.roll = 0; this.hood = 0; this.flip = 0; this.dir = [0, -1]; this.cook2 = 0; this.turned = false; this.soft = Math.random() * 9; this.R = FW; this.cx = 0; this.cz = 0; this.tears = 0; this.metrics = null;
    const s = Math.random() * 99; for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) this.yield[j * FN + i] = 0.024 + 0.0045 * (Math.sin(i * 0.31 + s) * Math.sin(j * 0.27 + s * 1.7) + 0.6 * Math.sin(i * 0.12 - j * 0.17 + s));
    this.group.visible = true; this.group.position.set(0, 0.003, 0); this.group.rotation.set(0, 0, 0); this.group.scale.setScalar(1); this.inner.rotation.set(0, 0, 0); this.inner.position.set(0, 0, 0); this.faces();
    this.wrap.visible = this.nest.visible = false; this.wrap.scale.setScalar(1); this.top.castShadow = this.bot.castShadow = false; this.setCook(0); this.setDisp(1); this.setDeep(0);
    this.deco.reset(); this.regrid(); this.upload();
  }
  /* before the flip the side on the plate is underneath; afterwards it is the one you look at */
  setCook(c) { this.cook = c; this.paint(); }
  cap2() { return clamp(this.cook * 0.86, 0.4, 0.78); }                 // the second side follows the first, a little paler
  paint() { const t = this.matTop.userData.u.uCook, b = this.matBot.userData.u.uCook; if (this.turned) { t.value = this.cook; b.value = this.cook2; } else { t.value = this.cook * 0.78; b.value = this.cook; } }
  faces() { const A = this.turned ? this.matBot : this.matTop, B = this.turned ? this.matTop : this.matBot, set = (m, ramp, h, n) => { m.userData.u.uRamp.value = ramp; const top = ramp === RAMP_TOP; m.userData.u.uFirst.value = top ? 0 : 1; m.userData.u.uGain.value = !top ? 0.55 : this.turned ? 0.80 : 0.14; m.userData.u.uPin.value = top && !this.turned ? -0.26 : 0.16; m.userData.u.tHeat.value = tex(h); m.normalMap = tex(n); }; set(A, RAMP_TOP, 'crepeTop_h', 'crepeTop_n'); set(B, RAMP_BOT, 'crepeBot_h', 'crepeBot_n'); }
  /* the crepe has landed on its other side: mirror the batter map and swap the two faces */
  turnOver() {
    const X = this.dir[0] !== 0; for (const A of [this.H, this.S, this.D]) { const B = this.T; for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) B[j * FN + i] = X ? A[j * FN + FN - 1 - i] : A[(FN - 1 - j) * FN + i]; A.set(B); }
    if (X) this.cx = -this.cx; else this.cz = -this.cz; this.turned = !this.turned; this.flip = 0; this.faces(); this.paint(); this.regrid(); this.upload();
  }
  setDisp(d) { this.matTop.userData.u.uDisp.value = d; }
  /* 0 = lying on the worktop, 1 = standing: finer outline, shadow inside the mouth */
  setDeep(d) { for (const m of [this.matTop, this.matBot]) { m.userData.u.uDeep.value = d; m.userData.u.uRim.value = this.R * CA_F; } this.deco.shade.uOn.value = d; }
  regrid() {
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NS; j++) {
      const v = i * (NS + 1) + j, rho = (i / NR) * this.R, phi = (j / NS) * TAU; this.polar[v * 2] = rho; this.polar[v * 2 + 1] = phi;
      this.uv[v * 2] = 0.5 + (this.cx + rho * Math.cos(phi)) / (2 * FW); this.uv[v * 2 + 1] = 0.5 + (this.cz + rho * Math.sin(phi)) / (2 * FW);
    }
    this.geo.attributes.uv.needsUpdate = true; this.reshape();
  }
  reshape() {
    const p = this.pos, q = this.polar, N = q.length / 2, R = this.R, f = this.fold, r = this.roll, sd = this.soft, o = tmpP;
    if (this.flip > 0) {                                           // tossed over: a floppy strip turning round its middle
      const k = this.flip, th = -Math.PI * k, sn = Math.sin(Math.PI * k), ka = -1.25 * sn - 1e-4, [dx, dz] = this.dir, sx = Math.sin(th), cx = Math.cos(th), Y = (s) => (cx - Math.cos(th + ka * s)) / ka; let lo = 0; for (let i = -6; i <= 6; i++) lo = Math.min(lo, Y((i / 6) * R));
      const up = -lo + 0.34 * sn; for (let v = 0; v < N; v++) { const x = q[v * 2] * Math.cos(q[v * 2 + 1]), z = q[v * 2] * Math.sin(q[v * 2 + 1]), s = x * dx + z * dz, t = x * dz - z * dx, u = (Math.sin(th + ka * s) - sx) / ka; p[v * 3] = u * dx + t * dz; p[v * 3 + 1] = Y(s) + up + sn * 0.05 * Math.cos(t * 2.6); p[v * 3 + 2] = u * dz - t * dx; }
    } else if (r >= 1) {                                           // standing cone
      for (let v = 0; v < N; v++) {
        const rho0 = q[v * 2], phi = q[v * 2 + 1], ph = phi > Math.PI ? TAU - phi : phi, a = ph / KF, e = rho0 / R, H = this.hood, rho = rho0 * (1 - H * HOOD * e * e * Math.sin(a + YAW) * (1 - 0.55 * (1 - sstep(0.2, 2.2, a)))); upright(rho, phi, o); const end = (Math.PI - ph) / KF, w = this.ruffle(a, e) + 0.03 * (1 - H) * sstep(Math.PI - 0.55, Math.PI, ph) * e * e + H * (this.loosen(a, ph, e, phi > Math.PI) - 0.044 * sstep(1.5, 0.1, end) * Math.min(1, rho / 0.25));   // the last bit lies close against the turn below
       
        p[v * 3] = o.x - o.nx * w; p[v * 3 + 1] = o.y - o.ny * w; p[v * 3 + 2] = o.z - o.nz * w;
      }
    } else {
      if (f > 0) foldStrip(f, R); const psi0 = Math.PI * r, Q = this.rollQ; if (r > 0) { rollFrame(psi0, Q); this.rollLift = 0.048 * psi0 / KF / TAU + 0.004; }
      for (let v = 0; v < N; v++) {
        const rho = q[v * 2], phi = q[v * 2 + 1], far = phi > Math.PI + 1e-7 && phi < TAU - 1e-7; let x = rho * Math.cos(phi), z = rho * Math.sin(phi), y = 0; const e = rho / R;
        if (f > 0) {
          let az = z; if (far) { const d = clamp((-z / R) * FOLD_N, 0, FOLD_N - 0.001), i = d | 0, t = d - i; z = -lerp(foldU[i], foldU[i + 1], t); y = lerp(foldY[i], foldY[i + 1], t); const g = f * f; z *= 1 - 0.045 * g * e; x *= 1 - 0.02 * g * e; y -= 0.012 * g * sstep(0.02, 0.4, -az); az = z; }
          y += f * (0.004 + 0.022 * e * e) * softWave(x, Math.abs(az), sd) + (far ? f * 0.012 * e * e * (0.5 + 0.5 * Math.sin(phi * 9 + sd)) : 0);
        }
        if (r > 0) { const ph = phi > Math.PI ? TAU - phi : phi, D = psi0 - ph; if (D > 0) { upright(rho, phi, o); const w = this.ruffle(ph / KF, e); _r1.set(o.x - o.nx * w, o.y - o.ny * w, o.z - o.nz * w).applyQuaternion(Q); const k = sstep(0, 0.3, D); x = lerp(x, _r1.x, k); y = lerp(y, _r1.y + this.rollLift, k); z = lerp(z, _r1.z, k); } }
        p[v * 3] = x; p[v * 3 + 1] = y; p[v * 3 + 2] = z;
      }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
  /* a paper-thin sheet never lies tight: where the winding begins its edge curls into the mouth, further on it nestles against the next turn,
     and the two halves of the folded crepe part a little at the rim. Inwards is negative. */
  loosen(a, ph, e, far) {
    const s = this.soft, free = 1 - sstep(0, 2.3, a), e2 = Math.pow(e, 2.2), seam = sstep(0, 0.12, ph) * sstep(0, 0.12, Math.PI - ph);
    return -e2 * free * (0.098 + 0.055 * Math.exp(-a / 0.35) + 0.016 * Math.sin(a * 4.2 + s)) - (far ? e2 * e * seam * (0.007 + 0.009 * (0.5 + 0.5 * Math.sin(a * 3 + s * 1.3))) : 0) + 0.016 * Math.pow(e, 7);
  }
  /* soft waves round the mouth of the cone; the same for every layer at the same place, so layers never cross */
  ruffle(a, e) { const s = this.soft; return e * e * (0.017 * Math.sin(3 * a + s) + 0.007 * Math.sin(5 * a - s * 1.7 + e * 2.2) + 0.003 * e * Math.sin(8 * a + s * 2.3 - e * 1.5)); }
  upload() {
    const S = this.S, p = this.px, k = 1 / (2 * CELL), H = this.T, R = this.H;                 // shown slightly blurred, so the outline is smooth
    for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) { const c = j * FN + i; H[c] = i && j && i < FN - 1 && j < FN - 1 ? R[c] * 0.36 + (R[c - 1] + R[c + 1] + R[c - FN] + R[c + FN]) * 0.115 + (R[c - FN - 1] + R[c - FN + 1] + R[c + FN - 1] + R[c + FN + 1]) * 0.045 : 0; }
    for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) {
      const c = j * FN + i, h = H[c], l = i ? H[c - 1] : 0, r = i < FN - 1 ? H[c + 1] : 0, d = j ? H[c - FN] : 0, u = j < FN - 1 ? H[c + FN] : 0;
      p[c * 4] = Math.sqrt(Math.min(1, h / HMAX)) * 255; p[c * 4 + 1] = clamp(((r - l) * k) / 4 + 0.5, 0, 1) * 255; p[c * 4 + 2] = clamp(((u - d) * k) / 4 + 0.5, 0, 1) * 255; p[c * 4 + 3] = S[c] * 255;
    }
    this.field.needsUpdate = true;
  }
  at(x, z) { const i = Math.floor((x + FW) / CELL), j = Math.floor((z + FW) / CELL); return i < 0 || j < 0 || i >= FN || j >= FN ? 0 : this.H[j * FN + i]; }

  /* ---- batter physics */
  pour(vol, x, z) {                                               // drops batter and lets it slump outwards until it is about 2.5 mm "thick"
    this.poured += vol; const H = this.H, r = 5, ci = (x + FW) / CELL, cj = (z + FW) / CELL; let s = 0; const w = [];
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const q = Math.exp(-(i * i + j * j) / 9); w.push(q); s += q; }
    let n = 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = Math.round(ci) + i, b = Math.round(cj) + j, q = w[n++]; if (a > 1 && b > 1 && a < FN - 2 && b < FN - 2) H[b * FN + a] += (vol * POUR_VOL * q) / s; }
  }
  slump(iter) {
    const H = this.H, T = this.T, Y = this.yield, nb = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 0.7], [-1, 1, 0.7], [1, -1, 0.7], [-1, -1, 0.7]];
    for (let it = 0; it < iter; it++) {
      T.fill(0); let any = false;
      for (let j = 2; j < FN - 2; j++) for (let i = 2; i < FN - 2; i++) {
        const c = j * FN + i, h = H[c]; if (h <= Y[c]) continue; const e = h - Y[c];
        for (const [a, b, w] of nb) { const d = c + b * FN + a, q = Math.min(e, h - H[d]); if (q > 0) { const f = q * w * 0.105; T[c] -= f; T[d] += f; any = true; } }
      }
      if (!any) return; for (let c = 0; c < T.length; c++) H[c] += T[c];
    }
  }
  /* wet batter levels itself; everything dries on the hot plate */
  rest(dt, m) {
    const H = this.H, S = this.S, T = this.T, k = Math.min(0.24, dt * m.level); T.fill(0);
    for (let j = 1; j < FN - 1; j++) for (let i = 1; i < FN - 1; i++) {
      const c = j * FN + i, h = H[c]; if (h <= 0) continue;
      S[c] = Math.min(1, S[c] + (dt / m.dry) * clamp(H0 / h, 0.35, 1.8)); const f = 1 - S[c]; if (f <= 0) continue;
      for (const d of [c + 1, c + FN]) if (H[d] > 0) { const q = (h - H[d]) * k * f * (1 - S[d]); T[c] -= q; T[d] += q; }
    }
    for (let c = 0; c < T.length; c++) H[c] += T[c];
  }
  /* one small step of the wooden rake. bar = {x, z, ang, carry[]} */
  rake(bar, nx, nz, dt, m) {
    const dx = nx - bar.x, dz = nz - bar.z, L = Math.hypot(dx, dz); if (L < 1e-5) return 0;
    const speed = L / Math.max(dt, 1e-3), want = Math.atan2(dz, dx) + Math.PI / 2; let d = want - bar.ang; d -= Math.PI * Math.round(d / Math.PI);
    const turn = d * Math.min(1, L * 5), a0 = bar.ang, K = bar.carry.length, n = Math.max(1, Math.ceil((L + Math.abs(turn) * K * CELL * 0.5) / (CELL * 0.6))), H = this.H, S = this.S, D = this.D; let torn = 0;   // steps are fine enough for the outer tip, which travels furthest
    const over = clamp((speed - m.fast) / m.fast, 0, 1.4);
    for (let q = 1; q <= n; q++) {
      const px = bar.x + (dx * q) / n, pz = bar.z + (dz * q) / n; bar.dist += L / n; bar.ang = a0 + (turn * q) / n; const bx = Math.cos(bar.ang), bz = Math.sin(bar.ang), ripple = over ? 1 + over * 0.95 * Math.sin(bar.dist * 34) : 1;
      const outer = px * bx + pz * bz > 0 ? 1 : -1;
      for (let k = 0; k < K; k++) {
        const s = (k - (K - 1) / 2) * CELL, x = px + bx * s, z = pz + bz * s, i = Math.floor((x + FW) / CELL), j = Math.floor((z + FW) / CELL); if (i < 1 || j < 1 || i >= FN - 1 || j >= FN - 1 || Math.hypot(x, z) > 1.17) { bar.carry[k] *= 0.6; continue; }
        const c = j * FN + i, h = H[c], g = H0 * m.gap * ripple * (1 + 0.10 * Math.sin(k * 1.7 + bar.dist * 5)), mob = 1 - sstep(0.5, 0.92, S[c]);
        if (h > g) { const t = (h - g) * 0.8 * mob; H[c] -= t; bar.carry[k] += t; if (S[c] > m.tear && h > 0) { D[c] += (S[c] - m.tear) * (0.25 + speed * 0.12); if (D[c] > 1.0) { torn += this.rip(x, z, 0.035 + Math.random() * 0.05, 1); } } }
        else if (bar.carry[k] > 0) { const t = Math.min(bar.carry[k], (g - h) * 0.85); H[c] += t; bar.carry[k] -= t; if (h <= 0) S[c] = 0; else S[c] *= h / (h + t); }
      }
      for (let k = 0; k < K; k++) { const o = k + outer; if (o >= 0 && o < K) { const t = bar.carry[k] * 0.10; bar.carry[k] -= t; bar.carry[o] += t; } }     // the bank of batter drifts outwards
      for (let k = 1; k < K; k++) { const a = (bar.carry[k] + bar.carry[k - 1]) / 2; bar.carry[k] = lerp(bar.carry[k], a, 0.3); bar.carry[k - 1] = lerp(bar.carry[k - 1], a, 0.3); }
    }
    bar.x = nx; bar.z = nz; return torn;
  }
  drop(bar) {                                                     // lifting the rake leaves what it was carrying: a ridge
    const bx = Math.cos(bar.ang), bz = Math.sin(bar.ang), K = bar.carry.length;
    for (let k = 0; k < K; k++) for (const w of [-1, 0, 1]) { const s = (k - (K - 1) / 2) * CELL, x = bar.x + bx * s - bz * w * CELL, z = bar.z + bz * s + bx * w * CELL, i = Math.floor((x + FW) / CELL), j = Math.floor((z + FW) / CELL); if (i > 0 && j > 0 && i < FN - 1 && j < FN - 1) this.H[j * FN + i] += bar.carry[k] / 3; }
    bar.carry.fill(0);
  }
  /* tear a ragged hole */
  rip(x, z, r, len = 3, ang = Math.random() * TAU) {
    let any = 0; const s = Math.random() * 50;
    for (let q = 0; q < len; q++) {
      const cx = x + Math.cos(ang) * q * r * 1.1, cz = z + Math.sin(ang) * q * r * 1.1, rr = r * (1 - 0.5 * Math.abs(q / len - 0.4)); ang += rand(-0.6, 0.6);
      const n = Math.ceil(rr / CELL) + 2, ci = Math.floor((cx + FW) / CELL), cj = Math.floor((cz + FW) / CELL);
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const a = ci + i, b = cj + j; if (a < 0 || b < 0 || a >= FN || b >= FN) continue; const d = Math.hypot(i, j) * CELL, e = rr * (1 + 0.45 * Math.sin(Math.atan2(j, i) * 5 + s) * Math.sin(Math.atan2(j, i) * 3 - s)); const c = b * FN + a; if (d < e && this.H[c] > 0) { this.H[c] = 0; this.D[c] = 0; any = 1; } else if (d < e + CELL * 1.5) this.H[c] *= 0.75; }
    }
    if (any) this.tears++; return any;
  }
  /* rip at the weakest place near the fold (or anywhere, for rolling) */
  ripWeak(nearFold) {
    let best = null, bs = 1e9; for (let t = 0; t < 60; t++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * this.R * 0.92, x = r * Math.cos(a), z = nearFold ? rand(-0.16, 0.16) : r * Math.sin(a), h = this.at(this.cx + x, this.cz + z); if (h > HEPS && h + Math.random() * 0.004 < bs) { bs = h; best = [x, z]; } }
    if (!best) return; this.rip(this.cx + best[0], this.cz + best[1], rand(0.03, 0.055), randi(2, 5)); this.upload();
  }
  /* measure what the player made: size, roundness, evenness, holes */
  settle(recenter) {
    const H = this.H; let m = 0, sx = 0, sz = 0; for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) { const h = H[j * FN + i]; if (h > HEPS) { m++; sx += i; sz += j; } }
    if (!m) { this.metrics = { size: 0, round: 1, even: 1, holes: 1, area: 0 }; return this.metrics; }
    if (recenter) { this.cx = (sx / m + 0.5) * CELL - FW; this.cz = (sz / m + 0.5) * CELL - FW; }
    const radii = []; for (let a = 0; a < 96; a++) { const c = Math.cos(a / 96 * TAU), s = Math.sin(a / 96 * TAU); let r = 1.6; while (r > 0 && this.at(this.cx + c * r, this.cz + s * r) <= HEPS) r -= CELL * 0.5; radii.push(Math.max(0, r)); }
    const mean = radii.reduce((a, b) => a + b, 0) / 96, sd = Math.sqrt(radii.reduce((a, b) => a + (b - mean) ** 2, 0) / 96); let n = 0, s1 = 0, s2 = 0, hole = 0;
    for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) {
      const x = (i + 0.5) * CELL - FW - this.cx, z = (j + 0.5) * CELL - FW - this.cz, r = Math.hypot(x, z), a = Math.floor(((Math.atan2(z, x) + TAU) % TAU) / TAU * 96) % 96; if (r > radii[a] * 0.93) continue;
      const h = H[j * FN + i]; if (h <= HEPS) hole++; else { const q = Math.min(h, H0 * 2.6); n++; s1 += q; s2 += q * q; }
    }
    const av = s1 / Math.max(1, n); this.metrics = { size: mean, round: sd / mean, even: Math.sqrt(Math.max(0, s2 / Math.max(1, n) - av * av)) / Math.max(av, 1e-6), holes: hole / Math.max(1, hole + n), thick: av / H0, area: n };
    if (recenter) { this.R = clamp(Math.max(...radii) + 0.012, 0.3, 1.19); this.group.position.set(this.cx, 0.003, this.cz); this.regrid(); }
    return this.metrics;
  }
  /* how much of the surface is raw / nicely browned / burnt, using the same rule as the picture on screen */
  doneness(ideal, tol) {
    let n = 0, good = 0, raw = 0, burnt = 0; for (let c = 0; c < this.H.length; c++) { const h = this.H[c]; if (h <= HEPS) continue; n++; const k = this.cook * clamp(Math.pow(H0 / Math.max(h, 0.003), 0.45), 0.5, 1.8); if (k < 0.40) raw++; else if (k > 0.98) burnt++; if (Math.abs(k - ideal) < tol) good++; }
    n = Math.max(1, n); return { good: good / n, raw: raw / n, burnt: burnt / n };
  }
}
