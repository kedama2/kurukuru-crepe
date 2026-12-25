/* The worktop beside the griddle: a marble slab, trays of toppings within thumb's reach, paper, tools at rest,
   and the wordless helpers (dashed rings, a little hand, a dial). */
const WORK = new THREE.Vector3(Board.x, COUNTER_Y + 0.065, -0.45);      // tip of the half-moon while it is being filled
const STAND_AT = new THREE.Vector3(0.38, BAR_Y - 0.03, BAR_Z + 0.06);
const Bench = {
  mode: '', rest: {},
  init() {
    const marble = canvasTex(1024, 640, (g, w, h) => {
      g.fillStyle = '#f3efec'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const x = Math.random() * w, y = Math.random() * h, r = 60 + Math.random() * 190, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 2 ? 'rgba(222,214,212,.34)' : 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
      const vein = (x, y, a, n, wd, al) => { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { a += (Math.random() - 0.5) * 0.7; x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y); if (wd > 1 && Math.random() < 0.13) vein(x, y, a + (Math.random() < 0.5 ? 1 : -1) * 0.8, n >> 1, wd * 0.5, al * 0.8); } g.strokeStyle = `rgba(150,140,146,${al})`; g.lineWidth = wd; g.filter = `blur(${wd * 0.7}px)`; g.stroke(); g.filter = 'none'; }; for (let i = 0; i < 7; i++) vein(-20, (i / 7) * h + Math.random() * 60, 0.35, 50, 2.2, 0.3);
    });
    const round = (w, d, r) => { const s = new THREE.Shape(), x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
    const slab = new THREE.ExtrudeGeometry(round(2.36, 1.34, 0.1), { depth: 0.045, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 6 }).rotateX(-Math.PI / 2), u = slab.attributes.uv, P = slab.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, P.getX(i) / 2.4 + 0.5, 0.5 - P.getZ(i) / 1.5);
    put(scene, slab, new THREE.MeshPhysicalMaterial({ map: marble, roughness: 0.22, clearcoat: 0.5, clearcoatRoughness: 0.12 }), WORK.x, COUNTER_Y + 0.01, 0.1);
    /* shallow steel pans the bowls stand in */
    const pan = (w, d) => { const g = new THREE.Group(), out = round(w, d, 0.09), hole = round(w - 0.07, d - 0.07, 0.07); out.holes.push(hole); const wall = new THREE.ExtrudeGeometry(out, { depth: 0.075, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 6 }).rotateX(-Math.PI / 2); put(g, wall, STEEL, 0, 0.008, 0); put(g, new THREE.ShapeGeometry(hole).rotateX(-Math.PI / 2), std('#b9bec6', 0.34, 1), 0, 0.012, 0, false); scene.add(g); return g; };
    this.pans = { tall: [pan(2.16, 1.46)], wide: [pan(0.86, 1.36), pan(0.86, 1.36)] }; this.pans.tall[0].position.set(WORK.x, COUNTER_Y, 1.52); this.pans.wide.forEach((p, i) => p.position.set(WORK.x + (i ? 1.68 : -1.68), COUNTER_Y, 0.1));
    /* paper sleeves: touch them when the filling is finished */
    const pp = this.paper = new THREE.Group(); put(pp, new THREE.CylinderGeometry(0.34, 0.33, 0.03, 48), std('#6fc3b4', 0.42), 0.0, -0.022, -0.26); for (let i = 0; i < 4; i++) { const m = put(pp, wrapperGeo, wrapperMat, 0, 0.012 + i * 0.012, 0); m.scale.set(0.56, 0.56, 0.05); m.rotation.set(-Math.PI / 2, 0, i * 0.05); } const ph = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.62), HIT_MAT); ph.position.set(0, 0.1, -0.15); ph.userData.paper = 1; pp.add(ph); scene.add(pp); pp.traverse((o) => { o.userData.paper = 1; });
    /* one open sheet slides under the crepe before it is rolled */
    const sheet = new THREE.Shape(); sheet.moveTo(-0.62, 0.1); sheet.lineTo(0.95, 0.1); sheet.lineTo(0.7, -0.98); sheet.quadraticCurveTo(0, -1.16, -0.5, -0.9); sheet.closePath(); const sg = new THREE.ShapeGeometry(sheet, 10).rotateX(-Math.PI / 2), su = sg.attributes.uv, sp = sg.attributes.position; for (let i = 0; i < su.count; i++) su.setXY(i, (sp.getX(i) + sp.getZ(i)) * 0.7071 / PAPER_TILE, (sp.getX(i) - sp.getZ(i)) * 0.7071 / PAPER_TILE);
    this.sheet = put(scene, sg, new THREE.MeshStandardMaterial({ map: paperTex, normalMap: tex('paper_n', false, true), roughness: 0.85, side: THREE.DoubleSide }), WORK.x, WORK.y + 0.002, WORK.z, false); this.sheet.visible = false;
    /* tools and batter at rest in front of the griddle */
    const pot = new THREE.Group(); pot.position.set(-0.78, COUNTER_Y, 1.86); put(pot, 'tub', STEEL).scale.set(1.15, 0.95, 1.15); put(pot, new THREE.CircleGeometry(0.33, 40).rotateX(-Math.PI / 2), Tools.batterMat, 0, 0.16, 0, false); scene.add(pot);
    const lay = (name, src, x, z, ry, rx = 0) => { const g = new THREE.Group(), i = src.clone(); i.visible = true; i.position.set(0, 0, 0); i.rotation.set(0, 0, 0); g.add(i); g.position.set(x, COUNTER_Y + 0.02, z); g.rotation.set(rx, ry, 0, 'YXZ'); scene.add(g); this.rest[name] = g; return g; };
    const l = lay('ladle', Tools.ladle, -0.74, 1.84, 0.5); l.position.y = COUNTER_Y + 0.26; l.children[0].scale.setScalar(0.82); lay('tonbo', Tools.tonbo, 0.12, 1.66, -Math.PI / 2 - 0.12, -Math.PI / 2 + 0.05).position.y = COUNTER_Y + 0.06; lay('spatula', Tools.spatula, 0.0, 2.02, 0.12);
    /* dashed rings drawn on the plate */
    const dash = canvasTex(1024, 16, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect((i / 40) * w, 0, w / 40 * 0.6, h); });
    const ring = (r, t) => { const g = new THREE.RingGeometry(r - t, r + t, 120, 1), U = g.attributes.uv, Q = g.attributes.position; for (let i = 0; i < U.count; i++) { const n = Math.floor(i / 121); U.setXY(i, (i % 121) / 120, n); } g.rotateX(-Math.PI / 2); const m = put(scene, g, new THREE.MeshBasicMaterial({ map: dash, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }), 0, 0.02, 0, false); m.renderOrder = 8; m.receiveShadow = false; m.visible = false; return m; };
    this.pourRing = ring(0.43, 0.011); this.spreadRing = ring(0.93, 0.012); this.arrange('title');
  },
  /* the containers stand round the griddle on the title screen, and within reach of the thumbs while working */
  arrange(name) {
    if (this.mode === name) return; this.mode = name; const T = { tall: ['cream', 'custard', 'choco', 'caramel', 'straw', 'banana', 'kiwi', 'blue', 'cheese', 'brownie', 'ice', 'sprinkle'], wide: ['cream', 'custard', 'choco', 'caramel', 'ice', 'sprinkle', 'straw', 'banana', 'kiwi', 'blue', 'cheese', 'brownie'] }, first = ['cream', 'straw', 'banana', 'custard', 'kiwi', 'cheese', 'blue', 'choco', 'ice', 'caramel', 'sprinkle', 'brownie'];
    for (const k in this.pans) for (const p of this.pans[k]) p.visible = k === name; const lay = (g, on) => { const h = g.userData.lay; if (!h) return; const b = h.children[0]; if (on) { b.rotation.set(0, 0, Math.PI / 2); b.position.set(0.36, 0.15, 0); h.rotation.y = 0.55; } else { b.rotation.set(0, 0, 0); b.position.set(0, 0, 0); h.rotation.y = 0; } };
    if (name === 'title') first.forEach((t, i) => { const g = bowls[t], [x, z] = LAYOUT.round[i]; g.scale.setScalar(1); g.userData.home = [x, COUNTER_Y, z]; lay(g, false); });
    else T[name].forEach((t, i) => { const g = bowls[t]; let x, z; if (name === 'tall') { x = WORK.x + ((i % 4) - 1.5) * 0.492; z = 1.085 + Math.floor(i / 4) * 0.45; } else { const s = i < 6 ? -1 : 1, k = i % 6; x = WORK.x + s * (k % 2 ? 1.87 : 1.48); z = -0.33 + Math.floor(k / 2) * 0.44; } g.scale.setScalar(name === 'tall' ? 0.565 : 0.52); g.userData.home = [x, COUNTER_Y + 0.02, z]; lay(g, true); });
    for (const t of TYPES) bowls[t].position.set(...bowls[t].userData.home); if (name === 'tall') this.paper.position.set(WORK.x + 0.76, COUNTER_Y + 0.105, 0.70); else this.paper.position.set(WORK.x + 0.95, COUNTER_Y + 0.105, 0.66); this.paper.rotation.y = name === 'tall' ? -0.12 : -0.5; this.paper.scale.setScalar(name === 'tall' ? 0.84 : 0.8);
  },
};
Bench.init();
const setText = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

/* ---------- a dial without words: how brown, how smooth, how full */
const Dial = {
  key: '', el: $('#dial'),
  arc(a, b, r = 47) { const p = (k) => { const t = Math.PI * (1 - k); return `${(60 + Math.cos(t) * r).toFixed(2)} ${(60 - Math.sin(t) * r).toFixed(2)}`; }; return `M${p(a)}A${r} ${r} 0 0 1 ${p(b)}`; },
  show(kind, max, z0, z1, colors) {
    const zone = M().guide === 2, key = kind + max + z0 + zone + colors; if (this.key === key) return; this.key = key; const n = colors.length; let h = '<path class="d-back" d="M6 60A54 54 0 0 1 114 60Z"/>'; colors.forEach((c, i) => { h += `<path d="${this.arc(i / n, (i + 1) / n + (i < n - 1 ? 0.006 : 0))}" stroke="${c}" stroke-width="13" fill="none"/>`; });
    if (zone) h += `<path class="d-zone" d="${this.arc(z0 / max, z1 / max)}"/>`; h += '<g class="d-needle"><path d="M60 60L56.6 56L60 15L63.4 56Z"/><circle cx="60" cy="60" r="6.5"/></g>'; this.el.innerHTML = `<svg viewBox="0 0 120 68" aria-hidden="true">${h}</svg>`; this.needle = this.el.querySelector('.d-needle'); this.max = max; this.z = [z0, z1]; this.el.hidden = false;
  },
  set(v) { const k = clamp(v / this.max, 0, 1); this.needle.style.transform = `rotate(${(k - 0.5) * 180}deg)`; this.el.classList.toggle('good', M().guide === 2 && v >= this.z[0] && v <= this.z[1]); this.el.classList.toggle('over', M().guide === 2 && v > this.z[1]); },
  hide() { if (this.key) { this.key = ''; this.el.hidden = true; } },
};

/* ---------- a little hand that shows the movement. Beginners always see it after a pause; experts until they have done it once; masters never. */
const Ghost = {
  el: $('#ghost'), t: 0, idle: 0, key: '', learned: store.get('learned', {}),
  learn(k) { if (!this.learned[k]) { this.learned[k] = 1; store.set('learned', this.learned); } },
  /* path: seconds -> [x, y, z, pressed]; null = nothing to show */
  update(dt, key, path) {
    if (key !== this.key) { this.key = key; this.idle = 0; this.t = 0; } const g = M().guide, busy = ptr.down || !path || !g || (g === 1 && this.learned[key.split(':')[0]]); this.idle = busy ? 0 : this.idle + dt; const on = this.idle > (g === 2 ? 0.45 : 2.2) && view.calm;
    this.el.hidden = !on; if (!on) { this.t = 0; return; } this.t += dt * (reduceMotion ? 0.6 : 1); const [x, y, z, p, fade = 1] = path(this.t), [sx, sy] = project(_gv.set(x, y, z)); this.el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) scale(${p ? 0.88 : 1})`; this.el.style.opacity = fade; this.el.classList.toggle('press', !!p);
  },
};
const _gv = new THREE.Vector3();
