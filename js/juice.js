/* The juice corner: take a cup of fruit from the fridge behind the counter, blend, pour, add a straw. Runs on its own while crepes cook. */
const FRUIT = {
  straw: { name: 'いちご\u200bジュース', tag: 'いちご', color: '#e6455c', at: [-0.285, 2] }, banana: { name: 'バナナ\u200bジュース', tag: 'バナナ', color: '#f2d57c', at: [0.275, 2] }, kiwi: { name: 'キウイ\u200bジュース', tag: 'キウイ', color: '#8dbb3c', at: [-0.285, 1] },
  blue: { name: 'ブルーベリー\u200bジュース', tag: 'ブルーベリー', color: '#5a3f94', at: [0.275, 1] }, orange: { name: 'オレンジ\u200bジュース', tag: 'オレンジ', color: '#f7941d', at: [-0.285, 0] },
};
const JUICE_PRICE = 350, FRUITS = Object.keys(FRUIT);
const GLASS = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.17, roughness: 0.04, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 });
const strawTex = canvasTex(32, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0486e'; for (let y = -w; y < h + w; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y - 16); g.lineTo(w, y); g.lineTo(0, y + 16); g.fill(); } });
class Liquid {                                                   // a filled part of a tapered glass, cut off flat at the surface
  constructor(parent, r0, r1, y0, y1) {
    Object.assign(this, { r0, r1, y0, y1, level: 0 }); this.plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0); this.local = new THREE.Plane();
    this.mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, clearcoat: 0.6, clippingPlanes: [this.plane] }); this.topMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 0.6 });
    this.g = new THREE.Group(); parent.add(this.g); this.side = put(this.g, new THREE.CylinderGeometry(r1, r0, y1 - y0, 40, 1, true).translate(0, (y0 + y1) / 2, 0), this.mat, 0, 0, 0, false); put(this.g, new THREE.CircleGeometry(r0, 40).rotateX(Math.PI / 2), this.mat, 0, y0 + 0.001, 0, false);
    this.top = put(this.g, new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), this.topMat, 0, 0, 0, false); this.set(0);
  }
  color(hex) { const c = col(hex); this.mat.color.copy(c); this.topMat.color.copy(c).lerp(new THREE.Color(1, 1, 1), 0.18); }
  set(l) { this.level = l; this.g.visible = l > 0.004; this.sync(); }
  /* lean = how far the vessel is tipped: the surface stays level with the room and runs towards the lip */
  sync(lean = 0) {
    if (!this.g.visible) return; this.g.updateWorldMatrix(true, false); const { y0, y1, r0, r1 } = this, l = Math.min(1, this.level), s = Math.sin(lean), c = Math.cos(lean), t = Math.min(1, -s / 0.913);
    const y = lean ? (s * r1 * t + c * lerp(lerp(y0, y1, l), y1 - 0.02 - Math.max(0, 0.62 - l) * 0.3, t)) / c : lerp(y0, y1, l), r = lerp(r0, r1, clamp((y - y0) / (y1 - y0), 0, 1)) * 0.995;
    this.top.position.y = y; this.top.rotation.z = -lean; this.top.scale.set(r / c, 1, r); this.local.set(_a.set(-s, -c, 0), y * c); this.plane.copy(this.local).applyMatrix4(this.g.matrixWorld);
    if (lean && !this.ends) { this.ends = [new THREE.Plane(), new THREE.Plane()]; this.topMat.clippingPlanes = this.ends; this.topMat.needsUpdate = true; }
    if (this.ends) { this.ends[0].set(_a.set(0, 1, 0), -y0).applyMatrix4(this.g.matrixWorld); this.ends[1].set(_a.set(0, -1, 0), y1 + 0.01).applyMatrix4(this.g.matrixWorld); }
  }
}
function fruitPieces(parent, f, n, R, y0, y1) {
  const spec = { straw: ['strawHalf', FM.strawHalf], banana: ['banana', FM.banana], kiwi: ['kiwi', FM.kiwi], blue: ['blue', FM.blue], orange: ['orange', FM.orange] }[f], im = new THREE.InstancedMesh(geo(spec[0]), spec[1], n), list = [];
  for (let i = 0; i < n; i++) { const a = i * 2.4, q = R * Math.sqrt(((i * 7) % n) / n); const it = { a, q, y: lerp(y0, y1, i / (n - 1)), rot: quat(rand(0, 6), rand(0, 6), rand(0, 6)) }; list.push(it); _m.compose(_p.set(Math.cos(a) * q, it.y, Math.sin(a) * q), it.rot, _s.setScalar(1)); im.setMatrixAt(i, _m); } im.castShadow = im.receiveShadow = true; im.frustumCulled = false; parent.add(im); im.userData.list = list; return im;
}
/* everything here is placed as if it were in front of the player; the BACK group turns it round */
const FRIDGE = { x: -0.86, z: -1.42, shelf: [-0.55, 0.05, 0.65], front: 0.42 };
const CUP_HOME = new THREE.Vector3(1.32, COUNTER_Y, -0.35), BL_HOME = new THREE.Vector3(0.52, COUNTER_Y, -0.5), READY_AT = new THREE.Vector3(-0.36, BAR_Y, BAR_Z);
function cupModel(liquidToo, parent = scene) { const g = new THREE.Group(); const m = put(g, 'cup', GLASS); m.renderOrder = 3; m.castShadow = false; if (liquidToo) { g.liquid = new Liquid(g, 0.094, 0.133, 0.022, 0.352); g.straw = new THREE.Group(); put(g.straw, new THREE.CylinderGeometry(0.0135, 0.0135, 0.5, 14, 1, true).translate(0, 0.25, 0), new THREE.MeshStandardMaterial({ map: strawTex, roughness: 0.4, side: THREE.DoubleSide })); g.straw.rotation.z = -0.17; g.straw.position.set(-0.03, 0.03, 0); g.straw.visible = false; g.add(g.straw); } parent.add(g); return g; }

/* where the jug hangs while pouring: its lip ends up just above the cup */
const LIP = [0.2, 1.1], LEAN = 1.15, POUR_DX = CUP_HOME.x - BL_HOME.x - 0.03 - (LIP[0] * Math.cos(LEAN) + LIP[1] * Math.sin(LEAN)), POUR_DY = 0.5, POUR_DZ = CUP_HOME.z - BL_HOME.z;
const Juice = {
  phase: 'empty', fruit: null, blend: 0, fill: 0, ready: null, shelf: {}, spin: 0, holding: false,
  init() {
    const f0 = new THREE.Group(); f0.position.set(FRIDGE.x, -1.95, FRIDGE.z); BACK.add(f0); const cool = (n) => baked(n, { roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.15, color: col('#b9efe6'), emissive: 0xffffff, emissiveMap: tex(n + '_c', true), emissiveIntensity: 0.3 }); put(f0, 'fridge', cool('fridge'));
    { const w = put(f0, 'bowl', FM.bowl, 0.3, 1.402, 0.03); w.scale.setScalar(0.66); [[0, 0.07, 0.07, 0.3], [0.08, 0.07, -0.03, 1.7], [-0.08, 0.07, -0.01, 3.2], [0.01, 0.13, 0, 2.2]].forEach(([a, b, c, q]) => { const s = new THREE.Group(); put(s, 'straw', FM.straw); put(s, 'leaf', FM.leaf); s.position.set(0.3 + a, 1.402 + b, 0.03 + c); s.rotation.set(1.3, q, 0.3, 'YXZ'); s.scale.setScalar(0.85); f0.add(s); }); }
    const dr = this.door = new THREE.Group(); dr.position.set(-0.715, 0, FRIDGE.front + 0.012); f0.add(dr); put(dr, 'fridgeDoor', cool('fridgeDoor'));
    const shine = canvasTex(256, 380, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.26)'; for (const [a, b] of [[40, 46], [104, 16]]) { g.beginPath(); g.moveTo(a + 90, 0); g.lineTo(a + b + 90, 0); g.lineTo(a + b - 60, h); g.lineTo(a - 60, h); g.fill(); } });
    const pane = put(dr, new THREE.PlaneGeometry(1.21, 1.8), new THREE.MeshBasicMaterial({ map: shine, transparent: true, depthWrite: false, toneMapped: false }), 0.715, 2.29, 0.02, false); pane.renderOrder = 5; pane.receiveShadow = false;
    /* worktop beside it */
    const bt = new THREE.PlaneGeometry(5.2, 1.75), bu = bt.attributes.uv; for (let i = 0; i < bu.count; i++) bu.setXY(i, 0.63 + bu.getX(i) * 0.359, 0.3 + bu.getY(i) * 0.449); bt.rotateX(-Math.PI / 2); put(BACK, bt, new THREE.MeshStandardMaterial({ map: tex('counter_c', true), normalMap: tex('counter_n'), roughness: 0.42 }), 2.5, COUNTER_Y, -0.55, false);
    put(BACK, new THREE.BoxGeometry(5.2, 0.12, 1.75), std('#9a6334', 0.55), 2.5, COUNTER_Y - 0.0615, -0.55); put(BACK, new THREE.BoxGeometry(5.1, 1.6, 1.6), std('#fff3ea', 0.6), 2.5, -1.16, -0.55);
    const blot = new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); const q = g.createRadialGradient(64, 64, 18, 64, 64, 62); q.addColorStop(0, 'rgba(48,22,8,.62)'); q.addColorStop(1, 'rgba(48,22,8,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false }); for (const [p, s] of [[BL_HOME, 0.86], [CUP_HOME, 0.5]]) put(BACK, new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), blot, p.x, COUNTER_Y + 0.002, p.z, false);
    const b = this.bl = new THREE.Group(); b.position.copy(BL_HOME); BACK.add(b); put(b, 'blBase', new THREE.MeshPhysicalMaterial({ color: col('#e58aa0'), roughness: 0.18, clearcoat: 0.7 })); const kn = put(b, 'blKnob', STEEL, 0, 0.16, 0.225); kn.rotation.x = Math.PI / 2 - 0.25; kn.scale.setScalar(1.2); this.knob = kn;
    const j = this.jar = new THREE.Group(); b.add(j); this.blade = put(j, 'blBlade', STEEL); this.liq = new Liquid(j, 0.125, 0.192, 0.474, 1.06); const gl = put(j, 'blJar', GLASS); gl.renderOrder = 4; gl.castShadow = false; this.lid = put(j, 'blLid', std('#f7f2ee', 0.35));
    for (const f of FRUITS) {
      const F = FRUIT[f], g = cupModel(false, BACK), X = FRIDGE.x + F.at[0], y = FRIDGE.shelf[F.at[1]] + 0.002; g.position.set(X, y, FRIDGE.z + 0.1); g.scale.setScalar(1.25); g.userData.home = g.position.clone(); fruitPieces(g, f, f === 'blue' ? 34 : 9, f === 'blue' ? 0.085 : 0.045, f === 'blue' ? 0.03 : 0.06, f === 'blue' ? 0.33 : 0.31);
      const t = canvasTex(256, 72, (c, w, h) => { c.fillStyle = '#fffaf2'; c.fillRect(0, 0, w, h); c.fillStyle = F.color; c.fillRect(0, 0, 12, h); c.fillStyle = '#43202e'; c.font = '38px ' + F_POP; c.textAlign = 'center'; let s = 38; while (c.measureText(F.tag).width > w - 34) c.font = --s + 'px ' + F_POP; c.fillText(F.tag, w / 2 + 6, 49); }); F.tex = t;
      signs.push(t); const tag = put(BACK, new THREE.PlaneGeometry(0.46, 0.13), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: 0xf4f0ea }), X, y - (F.at[1] ? 0.052 : -0.062), FRIDGE.z + (F.at[1] ? 0.352 : 0.36), false); tag.userData.fruit = f; const hit = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.6, 0.4), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(X, y + 0.2, FRIDGE.z + 0.25); hit.userData.fruit = f; BACK.add(hit); g.hit = hit; this.shelf[f] = g; F.redraw = () => {};
    }
    this.cup = cupModel(true, BACK); this.cup.position.copy(CUP_HOME); this.cup.scale.setScalar(1.35); this.cups = [0, 1, 2].map(() => { const c = cupModel(true); c.scale.setScalar(1.35); c.visible = false; return c; }); this.done = this.cups[0];
    const hb = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.25, 0.6), new THREE.MeshBasicMaterial({ visible: false })); hb.position.copy(BL_HOME).add(_a.set(0.05, 0.62, 0)); hb.userData.part = 'blender'; const hc = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.5), hb.material); hc.position.copy(CUP_HOME).add(_a.set(0, 0.3, 0)); hc.userData.part = 'cup'; BACK.add(hb, hc); this.hits = [hb, hc, ...FRUITS.map((f) => this.shelf[f].hit)];
    this.stream = put(BACK, new THREE.CylinderGeometry(0.02, 0.014, 1, 12).translate(0, -0.5, 0), this.cup.liquid.topMat, 0, 0, 0, false); this.stream.visible = false;
  },
  reset(all) { this.phase = 'empty'; this.fruit = null; this.blend = 0; this.fill = 0; this.holding = false; this.spin = 0; if (this.bits) { this.jar.remove(this.bits); this.bits = null; } this.liq.set(0); this.cup.liquid.set(0); this.cup.straw.visible = false; this.cup.visible = true; this.cup.position.copy(CUP_HOME); this.jar.position.set(0, 0, 0); this.jar.rotation.z = 0; this.stream.visible = false; this.lid.position.set(0, 0, 0); this.door.rotation.y = 0; if (all) { this.ready = null; this.moving = false; for (const c of this.cups) this.free(c); } for (const f of FRUITS) { this.shelf[f].visible = true; this.shelf[f].position.copy(this.shelf[f].userData.home); this.shelf[f].rotation.set(0, 0, 0); } },
  free(c) { scene.add(c); c.visible = false; c.scale.setScalar(1.35); c.rotation.set(0, 0, 0); c.out = false; },
  /* hand the finished cup over: the caller animates it and gives it back with free() */
  give() { const c = this.done; c.out = true; this.ready = null; this.done = this.cups.find((q) => !q.out) || this.cups[0]; return c; },
  take(f) {
    if (this.phase !== 'empty') return false; this.phase = 'loading'; this.inside = false; this.used = false; this.fruit = f; wait(0.42, () => { this.inside = true; this.changed && this.changed(); }); const g = this.shelf[f], h = g.userData.home, to = _a.set(BL_HOME.x - 0.24, BL_HOME.y + 1.3, BL_HOME.z + 0.05).clone(), mid = _a.set(h.x, h.y + 0.12, FRIDGE.z + 0.85).clone(); sfx.fridge();
    tween(0.28, (k) => { this.door.rotation.y = -1.75 * easeOut(k); }); wait(0.62, () => tween(0.32, (k) => { this.door.rotation.y = -1.75 * (1 - easeInOut(k)); }, () => sfx.tick()));
    tween(0.25, (k) => { this.lid.position.set(0.36 * easeOut(k), 0.12 * Math.sin(k * Math.PI) - 1.04 * easeInOut(k), 0.3 * k); });
    wait(0.16, () => tween(0.62, (k) => { if (k < 0.45) g.position.lerpVectors(h, mid, easeInOut(k / 0.45)); else g.position.lerpVectors(mid, to, easeInOut((k - 0.45) / 0.55)); }, () => { sfx.plop(); this.bits = fruitPieces(this.jar, f, f === 'blue' ? 40 : 14, 0.09, 0.53, 0.92); this.bits.scale.setScalar(1); this.liq.color(FRUIT[f].color);
      tween(0.28, (k) => { g.rotation.z = -Math.sin(k * Math.PI) * 2.0; this.bits.position.y = 0.4 * (1 - k * k); }, () => { g.visible = false; g.rotation.z = 0; g.position.copy(h); tween(0.2, (k) => this.lid.position.set(0.36 * (1 - k), -1.04 * (1 - k), 0.3 * (1 - k)), () => { if (this.phase === 'loading') { this.phase = 'blend'; this.changed && this.changed(); } }); }); }));
    return true;
  },
  toPour() { if (this.phase !== 'blend' || this.blend < 0.2) return; this.holding = false; this.used = false; this.phase = 'pour'; this.cup.liquid.color(FRUIT[this.fruit].color); tween(0.35, (k) => { const e = easeInOut(k); this.jar.position.set(POUR_DX * e, POUR_DY * e, POUR_DZ * e); }); },
  straw() { if (this.phase !== 'pour' || this.fill < 0.3) return; this.holding = false; this.phase = 'straw'; this.stream.visible = false; const s = this.cup.straw; s.visible = true; tween(0.3, (k) => { s.position.y = 0.03 + 0.55 * (1 - easeOut(k)); }, () => { sfx.tick(); this.finish(); }); tween(0.35, (k) => { const e = 1 - easeInOut(k); this.jar.position.set(POUR_DX * e, POUR_DY * e, POUR_DZ * e); this.jar.rotation.z *= 0.8; }); },
  finish() {
    const c = this.cup, d = this.done; this.ready = { fruit: this.fruit, blend: this.blend, fill: this.fill }; this.moving = true; d.liquid.color(FRUIT[this.fruit].color); d.liquid.set(this.cup.liquid.level); d.straw.visible = true; d.straw.position.y = 0.03; d.visible = true; c.visible = false; const b = READY_AT, flip = (v) => BACK.localToWorld(v), a = flip(CUP_HOME.clone()), o = flip(CUP_HOME.clone().add(_a.set(1.5, 0.5, 1.6))); d.rotation.y = Math.PI; this.phase = 'wait';      // carried past the player, then set down in front
    tween(0.3, (k) => { d.position.lerpVectors(a, o, k * k); d.liquid.sync(); }, () => { this.turn && this.turn(); d.rotation.y = 0; tween(0.55, (k) => { d.position.copy(b); d.position.y += 0.9 * (1 - easeOut(k)); d.position.z += 0.8 * (1 - easeOut(k)); d.liquid.sync(); }, () => { this.moving = false; sfx.ok(); this.reset(false); this.changed && this.changed(); }); }); this.changed && this.changed();
  },
  toss() { if (this.phase === 'loading' || this.phase === 'straw' || this.phase === 'wait') return false; this.reset(false); return true; },
  update(dt, m) {
    if (m.guide === 2 && ((this.phase === 'blend' && this.blend >= 1.25) || (this.phase === 'pour' && this.fill >= 0.96))) this.holding = false; const H = this.holding; let sp = 0; if (H) { this.used = true; this.free0 = 0; } else this.free0 = (this.free0 || 0) + dt;
    if (this.used && !H) { if (this.phase === 'blend' && ((this.blend >= 0.85 && this.free0 > 0.1) || (m.guide < 2 && this.blend >= 0.3 && this.free0 > 0.9))) { this.toPour(); this.changed && this.changed(); } else if (this.phase === 'pour' && ((this.fill >= 0.82 && this.free0 > 0.1) || (m.guide < 2 && this.fill >= 0.4 && this.free0 > 0.9))) { this.straw(); this.changed && this.changed(); } } if (this.phase === 'pour' && this.fill >= 1.25) { this.straw(); this.changed && this.changed(); }
    if (this.phase === 'blend') {
      if (H) { this.blend = Math.min(2.2, this.blend + dt / m.blend); sp = 1; }
      const b = Math.min(1, this.blend); this.liq.set(clamp(b * 1.1, 0, 1) * 0.62 + (this.blend > 1.35 ? (this.blend - 1.35) * 0.12 : 0)); if (this.bits) { this.bits.visible = b < 0.97; this.bits.scale.setScalar(1); }
    }
    this.spin = lerp(this.spin, sp, 1 - Math.exp(-dt * 6)); if (this.spin > 0.02) { this.blade.rotation.y += dt * 34 * this.spin; this.swirl = (this.swirl || 0) + dt * 13 * this.spin; const s = this.spin * 0.006 * (reduceMotion ? 0.3 : 1); if (this.phase === 'blend') this.jar.position.set(rand(-s, s), 0, rand(-s, s)); this.knob.rotation.y = 0.9 * this.spin; }
    if (this.bits && this.bits.visible && this.phase === 'blend') { const L = this.bits.userData.list, b = Math.min(1, this.blend); L.forEach((it, i) => { const a = it.a + (this.swirl || 0) * (0.7 + (i % 5) * 0.13), s = Math.max(0.02, 1 - b * (0.75 + (i % 4) * 0.12)); _q.setFromAxisAngle(_a.set(0.4, 1, 0.2).normalize(), a * 1.4).multiply(it.rot); _m.compose(_p.set(Math.cos(a) * (it.q + 0.05 * this.spin), lerp(it.y, 0.52 + (i % 7) * 0.05, b) + 0.05 * this.spin * Math.sin(a * 2 + i), Math.sin(a) * (it.q + 0.05 * this.spin)), _q, _s.setScalar(s)); this.bits.setMatrixAt(i, _m); }); this.bits.instanceMatrix.needsUpdate = true; }
    if (this.phase === 'pour') {
      if (this.bits) this.bits.visible = false; const canPour = this.fill < 1.25; this.jar.rotation.z = lerp(this.jar.rotation.z, H ? -LEAN : 0, 1 - Math.exp(-dt * 9)); const on = H && canPour && this.jar.rotation.z < -0.85;
      if (on) { this.fill += dt * 0.74; this.cup.liquid.set(Math.min(1, this.fill)); this.liq.set(Math.max(0.03, 0.62 - this.fill * 0.5)); if (this.fill > 1.02) this.spilt = true; }
      this.stream.visible = on; if (on) { const z = this.jar.rotation.z, s = Math.sin(z), q = Math.cos(z), y = BL_HOME.y + this.jar.position.y + s * LIP[0] + q * LIP[1]; this.stream.position.set(BL_HOME.x + this.jar.position.x + q * LIP[0] - s * LIP[1], y, CUP_HOME.z); this.stream.scale.set(1 + Math.sin(clock * 40) * 0.1, y - COUNTER_Y - 0.03 - Math.min(1, this.fill) * 0.33, 1); }
    }
    this.liq.sync(this.jar.rotation.z); if (this.cup.visible) this.cup.liquid.sync(); for (const c of this.cups) if (c.visible) c.liquid.sync();
  },
  /* 0..100 */
  quality(r) { const b = r.blend < 0.85 ? (0.85 - r.blend) * 170 : r.blend > 1.35 ? (r.blend - 1.35) * 90 : 0, f = r.fill < 0.82 ? (0.82 - r.fill) * 190 : r.fill > 1 ? (r.fill - 1) * 160 : 0; return clamp(100 - b - f, 0, 100); },
};
let clock = 0;
