/* The game itself: modes, orders, both work stations, the queue, money, reviews and results. */
const MODES = {
  easy: { name: '初心者', sub: '手の マークが 教えてくれる', time: 240, gap: [22, 28], patience: 90, cook: 11, bake: 5.6, m: { level: 2.4, dry: 15, fast: 4.6, gap: 1.0, tear: 0.94 }, blend: 1.7, amt: [0.5, 2.1], tol: 1, blueTol: 2, drag: 99, torn: 0.18, mult: 1, guide: 2, tops: [2, 2], kinds: [0.62, 0.26] },
  pro: { name: '玄人', sub: '目もりだけ。焼き加減や 量の 指定あり', time: 240, gap: [23, 29], patience: 74, cook: 8.5, bake: 4.4, m: { level: 1.5, dry: 10.5, fast: 3.2, gap: 1.0, tear: 0.82 }, blend: 1.5, amt: [0.6, 1.75], tol: 0, blueTol: 1, drag: 7, torn: 0.125, mult: 1.5, guide: 1, tops: [2, 3], kinds: [0.46, 0.42] },
  master: { name: '達人', sub: '目安なし。たよれるのは 目と 耳だけ', time: 240, gap: [24, 31], patience: 66, cook: 7, bake: 3.6, m: { level: 1.0, dry: 8, fast: 2.7, gap: 1.0, tear: 0.75 }, blend: 1.3, amt: [0.66, 1.55], tol: 0, blueTol: 1, drag: 4, torn: 0.1, mult: 2.2, guide: 0, tops: [3, 4], kinds: [0.36, 0.54] },
};
const BASE_PRICE = 400, WASTE = 80, DONE = { light: { ideal: 0.47, name: 'うすめに 焼いて' }, normal: { ideal: 0.64, name: '' }, dark: { ideal: 0.82, name: 'こんがり 焼いて' } };
const AMOUNT = { 0.6: 'すくなめ', 1: 'ふつう', 1.6: 'たっぷり' };
let mode = store.get('mode', 'easy'); if (!MODES[mode]) mode = 'easy';
const M = () => MODES[mode];

/* ---------- order board and menu */
drawMenu = (g, w, h) => {
  g.fillStyle = '#2b4a42'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < 60; i++) g.fillRect((i * 97) % w, (i * 53) % h, 90, 3);
  g.textAlign = 'center'; g.fillStyle = '#fff6e4'; g.font = '38px ' + F_POP; g.fillText('おしながき', w / 2, 52); g.font = '700 22px ' + F_ROUND; g.fillStyle = '#ffd56b'; g.fillText(`クレープ ¥${BASE_PRICE} ＋ トッピング　　生ジュース ¥${JUICE_PRICE}`, w / 2, 90);
  g.font = '700 20px ' + F_ROUND; const cw = (w - 60) / 2; TYPES.forEach((t, i) => { const x = 28 + (i < 6 ? 0 : cw + 8), y = 134 + (i % 6) * 47; g.textAlign = 'left'; g.fillStyle = '#fff7f0'; g.fillText(TOP[t].short, x, y); g.textAlign = 'right'; g.fillStyle = '#ffc7d5'; g.fillText('+' + TOP[t].price, x + cw - 8, y); }); g.textAlign = 'left';
};
function repaintSigns() { redraw(tillTex, drawTill); for (const t of signs) redraw(t, t.userData.draw); redraw(menuTex, drawMenu); redraw(signTex, drawSign); }
const ICON = {
  cream: '<path d="M8 32Q20 36 32 32L29 25Q20 28 11 25ZM11 25Q20 28 29 25L26 18Q20 20.5 14 18ZM14 18Q20 20.5 26 18L20 6Z" fill="#fffaf2" stroke="#b98f86" stroke-width="1.6" stroke-linejoin="round"/>',
  straw: '<path d="M20 35C10 27 8 19 12 14C15 11 18 12 20 13C22 12 25 11 28 14C32 19 30 27 20 35Z" fill="#e0303f"/><path d="M13 13L17 9L20 12L23 9L27 13L20 15Z" fill="#4f9a3a"/><g fill="#ffe07a"><circle cx="16" cy="19" r="1"/><circle cx="22" cy="18" r="1"/><circle cx="19" cy="24" r="1"/><circle cx="25" cy="23" r="1"/><circle cx="15" cy="25" r="1"/><circle cx="21" cy="29" r="1"/></g>',
  banana: '<circle cx="20" cy="20" r="13" fill="#f8efc6" stroke="#e2c56a" stroke-width="2.4"/><g fill="#d9bf6a"><ellipse cx="20" cy="16.5" rx="1.4" ry="3"/><ellipse cx="17" cy="22" rx="1.4" ry="3" transform="rotate(60 17 22)"/><ellipse cx="23" cy="22" rx="1.4" ry="3" transform="rotate(-60 23 22)"/></g>',
  blue: '<circle cx="14" cy="24" r="7.5" fill="#3a3f86"/><circle cx="26" cy="24" r="7.5" fill="#4a4f9a"/><circle cx="20" cy="14" r="7.5" fill="#323773"/><g fill="#1c1f4a"><circle cx="14" cy="21" r="1.6"/><circle cx="26" cy="21" r="1.6"/><circle cx="20" cy="11" r="1.6"/></g>',
  choco: '<path d="M17 12L20 4L23 12Z" fill="#4a2412"/><rect x="12" y="12" width="16" height="23" rx="5" fill="#4a2412"/><rect x="12" y="19" width="16" height="7" fill="#f4d9a8"/>', caramel: '<path d="M17 12L20 4L23 12Z" fill="#a8581a"/><rect x="12" y="12" width="16" height="23" rx="5" fill="#c8782c"/><rect x="12" y="19" width="16" height="7" fill="#fff1dc"/>',
  ice: '<path d="M7 24a13 12 0 0 1 26 0q-3.2 3-6.5 0q-3.2 3-6.5 0q-3.2 3-6.5 0q-3.2 3-6.5 0Z" fill="#fff3d6" stroke="#d8c08a" stroke-width="1.6"/><path d="M12 26L20 36L28 26Z" fill="#e8b46a"/>', kiwi: '<circle cx="20" cy="20" r="14" fill="#7a5a2e"/><circle cx="20" cy="20" r="12.4" fill="#7cbf3a"/><circle cx="20" cy="20" r="5" fill="#eef6cf"/><g fill="#2a1f14"><circle cx="28" cy="20" r="1.1"/><circle cx="24" cy="27" r="1.1"/><circle cx="16" cy="27" r="1.1"/><circle cx="12" cy="20" r="1.1"/><circle cx="16" cy="13" r="1.1"/><circle cx="24" cy="13" r="1.1"/></g>',
  custard: '<path d="M8 31Q20 35 32 31Q31 22 25 19Q24 12 20 10Q16 12 15 19Q9 22 8 31Z" fill="#f3c95a" stroke="#c99a2e" stroke-width="1.6" stroke-linejoin="round"/>', sprinkle: '<g stroke-width="3.4" stroke-linecap="round" fill="none"><path d="M8 14l5-3" stroke="#ef6f9a"/><path d="M19 8l4 4" stroke="#f2b33d"/><path d="M28 15l5-2" stroke="#4fa9e0"/><path d="M10 24l3 4" stroke="#6cbf5a"/><path d="M20 20l5-1" stroke="#a77fe0"/><path d="M27 28l4 3" stroke="#ef6f9a"/><path d="M14 33l5-2" stroke="#4fa9e0"/></g>',
  cheese: '<path d="M20 8L33 14L20 20L7 14Z" fill="#f0c66a"/><path d="M7 14L20 20L20 30L7 24Z" fill="#fbe7a8"/><path d="M33 14L20 20L20 30L33 24Z" fill="#f2d68a"/><path d="M7 24L20 30L20 34L7 28Z" fill="#a86a35"/><path d="M33 24L20 30L20 34L33 28Z" fill="#94592a"/>', brownie: '<path d="M20 9L33 15L20 21L7 15Z" fill="#5b3420"/><path d="M7 15L20 21L20 33L7 27Z" fill="#43240f"/><path d="M33 15L20 21L20 33L33 27Z" fill="#381d0c"/>',
  crepe: '<path d="M20 37L7 13Q20 4 33 13Z" fill="#f0c67e" stroke="#b97a3a" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 14q3-7 8-4q4-6 8-1q5-1 6 5q-11-5-22 0Z" fill="#fffaf2" stroke="#d9b9a0" stroke-width="1.4"/>',
};
const icon = (k) => `<svg viewBox="0 0 40 40" aria-hidden="true">${ICON[k]}</svg>`, juiceDot = (f) => `<span class="dot cupdot" style="--j:${FRUIT[f].color}"></span>`;
const starText = (n) => '★'.repeat(n) + '☆'.repeat(5 - n), starRow = (n, s = '') => Array.from({ length: 5 }, (_, i) => `<i class="star ${s}" style="--f:${clamp((n - i) * 100, 0, 100)}%"></i>`).join('');

/* ---------- state */
const crepes = [new Crepe(), new Crepe(), new Crepe()]; for (const c of crepes) c.group.visible = false;
const G = { crepe: crepes[0], phase: 'idle', tool: null, hand: null, bar: null, btn: false, undo: [], prog: 0, grab: null, rest: 0, cutT: 0, nextT: 0, aimX: null };   // the crepe being made
let stand = null, station = 'crepe', run = null, paused = false, serving = false;
const queue = [], leaving = [];
const standMesh = put(scene, 'stand', FM.stand, STAND_AT.x, BAR_Y, STAND_AT.z);
const freshRun = () => ({ left: M().time, nextIn: 0.4, no: 0, sales: 0, refunds: 0, waste: 0, ok: 0, wrong: 0, gone: 0, reviews: [], closing: false, over: false });
const rating = () => (run && run.reviews.length ? run.reviews.reduce((a, r) => a + r.stars, 0) / run.reviews.length : 0);

/* ---------- small UI helpers */
let toastT = 0; function toast(t, bad) { const e = $('#toast'); e.textContent = t; e.classList.toggle('bad', !!bad); e.classList.add('show'); toastT = bad ? 1.7 : 1.1; }
function floatText(html, x, y, bad) { const e = document.createElement('div'); e.className = 'float' + (bad ? ' bad' : ''); e.innerHTML = html; e.style.left = clamp(x, 60, innerWidth - 60) + 'px'; e.style.top = y + 'px'; $('#floats').append(e); setTimeout(() => e.remove(), 1900); }
function project(v) { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * view.W, (-p.y * 0.5 + 0.5) * view.H, p.z < 1]; }
let bubbleFor = null, bubbleT = 0; function say(c, text, sec = 4, mad) { const b = $('#bubble'); b.textContent = text; b.classList.toggle('mad', !!mad); b.hidden = false; bubbleFor = c; bubbleT = sec; }

/* ======================= orders ======================= */
function makeOrder() {
  const o = { no: ++run.no, tops: [], juice: null, crepe: true, done: 'normal' }, r = Math.random(), k = M().kinds; if (run.no > 1 || mode !== 'easy') { if (r > k[0] && r < k[0] + k[1]) o.juice = pick(FRUITS); else if (r >= k[0] + k[1]) { o.juice = pick(FRUITS); o.crepe = false; } }
  if (o.crepe) {
    let n = randi(...M().tops); const sel = [], sauces = ['choco', 'caramel'], pipes = ['cream', 'custard'], cuts = ['straw', 'banana', 'kiwi', 'cheese', 'brownie']; if (Math.random() < 0.85) sel.push(pick(pipes));
    const pool = shuffle(TYPES.filter((t) => !pipes.includes(t))); let nc = 0, ns = 0; for (const t of pool) { if (sel.length >= n) break; if (cuts.includes(t)) { if (nc >= (mode === 'easy' ? 1 : 2)) continue; nc++; } if (sauces.includes(t)) { if (ns) continue; ns = 1; } sel.push(t); }
    for (const t of sel) { const K = TOP[t].kind; let n; if (K === 'pipe' || K === 'sauce') n = mode === 'easy' || (K === 'sauce' && mode === 'pro') ? 1 : pick([0.6, 1, 1, 1.6]); else n = { sprinkle: () => 1, blue: () => randi(4, mode === 'easy' ? 6 : 8), straw: () => pick(mode === 'easy' ? [2, 4] : [2, 4, 6]), banana: () => randi(3, 5), kiwi: () => randi(2, 4), cheese: () => randi(2, 4), brownie: () => randi(2, 4), ice: () => (mode === 'master' ? randi(1, 2) : 1) }[t](); o.tops.push({ t, n }); }
    if (mode !== 'easy' && Math.random() < (mode === 'pro' ? 0.35 : 0.5)) o.done = pick(['light', 'dark']);
  }
  o.price = (o.crepe ? BASE_PRICE + o.tops.reduce((a, q) => a + TOP[q.t].price, 0) : 0) + (o.juice ? JUICE_PRICE : 0); return o;
}
const amountText = (q) => (TOP[q.t].unit ? q.n + TOP[q.t].unit : TOP[q.t].kind === 'shake' ? 'ぱらぱら' : AMOUNT[q.n]);
function itemName(o) { if (!o.crepe) return FRUIT[o.juice].name; const m = o.tops.filter((q) => TOP[q.t].kind !== 'shake' || q.t === 'blue').slice(0, 2).map((q) => TOP[q.t].short); return (m.length ? m : ['カラースプレー']).join('と') + 'のクレープ'; }
function orderLine(c, o) { const e = SPECIES[c.kind].end, p = []; if (o.crepe) { const t = o.tops.map((q) => TOP[q.t].short).join('と '); p.push(`${t}の クレープ`); } if (o.juice) p.push(FRUIT[o.juice].name); return `${pick(['', 'こんにちは！ ', 'えーと、', 'やった、わたしの番！ '])}${p.join('と、')}、${pick(['ください', 'おねがい', 'ひとつ たのむ'])}${e}！${o.done !== 'normal' ? ' ' + DONE[o.done].name + 'ね。' : ''}`; }
const have = (d, t) => (PORTION[t] ? d.count(t) / PORTION[t] : d.count(t));

/* compare what was made with what was ordered */
function judge(o, cr, ju) {
  const r = { ok: true, reason: null, bad: '', q: 0, notes: [], parts: {} }, fail = (why, bad, note) => { if (r.ok) { r.ok = false; r.reason = why; r.bad = bad || ''; } r.notes.push(note); }, parts = [];
  if (o.crepe && !cr) fail('missing', 'クレープ', 'クレープが ない'); if (!o.crepe && cr) fail('extra', 'クレープ', 'クレープは たのんでいない'); if (o.juice && !ju) fail('missing', FRUIT[o.juice].name, 'ジュースが ない'); if (!o.juice && ju) fail('extra', 'ジュース', 'ジュースは たのんでいない');
  if (o.juice && ju) { if (ju.fruit !== o.juice) fail('juice', FRUIT[ju.fruit].tag, `${FRUIT[o.juice].tag}ではなく ${FRUIT[ju.fruit].tag}の ジュース`); r.parts.juice = Juice.quality(ju); parts.push([r.parts.juice, o.crepe ? 0.25 : 1]); if (ju.fill < 0.45) fail('juice', 'ジュース', 'ジュースが すくなすぎる'); }
  if (o.crepe && cr) {
    const d = cr.deco, m = cr.metrics, dn = DONE[o.done], k = cr.doneness(dn.ideal, mode === 'easy' ? 0.2 : 0.15); let am = 0, na = 0;
    for (const q of o.tops) { const h = have(d, q.t), n = TOP[q.t].name; let s; if (TOP[q.t].unit) { const df = Math.abs(h - q.n), tol = q.t === 'blue' ? M().blueTol : M().tol; if (h < 0.5) { fail('missing', n, `${n}が ない`); s = 0; } else { if (df > tol) fail('amount', n, `${n}の 数が ちがう（${Math.round(h)}／${q.n}${TOP[q.t].unit}）`); s = 100 - df * 28; } } else { const v = h / q.n; if (h < 0.15) { fail('missing', n, `${n}が ない`); s = 0; } else { if (v < M().amt[0] || v > M().amt[1]) fail('amount', n, `${n}が ${v < 1 ? 'すくない' : '多すぎる'}`); s = 100 - Math.max(0, Math.abs(Math.log(v)) - 0.1) * 130; } } am += clamp(s, 0, 100); na++; }
    for (const t of TYPES) if (!o.tops.some((q) => q.t === t)) { const h = have(d, t); if (h > (TOP[t].unit ? 0.5 : 0.1)) fail('extra', TOP[t].name, `${TOP[t].name}は たのんでいない`); }
    if (k.burnt > 0.36) fail('burnt', '', 'こげている'); else if (k.raw > 0.42) fail('raw', '', 'なま焼け'); else if (o.done !== 'normal' && k.good < 0.22) fail('done', '', '焼き加減が ちがう');
    if (m.holes > M().torn || m.size < 0.5 || cr.tears > 6) fail('torn', '', m.size < 0.5 ? '生地が 小さすぎる' : '生地が やぶれている');
    const batter = clamp(100 - Math.max(0, 0.86 - m.size) * 230 - Math.max(0, m.round - 0.05) * 450 - Math.max(0, m.even - 0.22) * 110 - cr.tears * 10 - m.holes * 260, 0, 100), cuts = Object.values(d.cutQ);
    Object.assign(r.parts, { batter, cook: clamp(k.good * 125, 0, 100), amount: na ? am / na : 100, balance: d.balance() }); parts.push([batter, 0.24], [r.parts.cook, 0.2], [r.parts.amount, 0.26], [r.parts.balance, 0.16]); if (cuts.length) { r.parts.cut = cuts.reduce((a, b) => a + b, 0) / cuts.length; parts.push([r.parts.cut, 0.14]); }
  }
  const w = parts.reduce((a, p) => a + p[1], 0) || 1; r.q = parts.reduce((a, p) => a + p[0] * p[1], 0) / w; return r;
}

/* ======================= customers and the queue ======================= */
function arrive() {
  const free = KINDS.filter((k) => !people[k].busy); if (!free.length || queue.length >= 6) return false; const c = people[pick(free)]; c.reset(); c.busy = true; c.dress(); c.group.visible = true; const i = queue.length; c.group.position.set(Math.min(DOOR[0], SPOT[i][0] - 2), 0, DOOR[1]);
  const q = { c, order: null, waited: 0, asked: false, i }; queue.push(q); if (i < 2) sfx.bell(); lineUp(); return true;
}
function lineUp() { queue.forEach((q, i) => { q.i = i; const [x, z] = SPOT[i]; if (Math.hypot(q.c.group.position.x - x, q.c.group.position.z - z) > 0.02) q.c.go(x, z, 3.4, () => { if (i === 0 && queue[0] === q) ask(q); }); else if (i === 0) ask(q); }); }
function ask(q) { if (q.asked) return; q.asked = true; q.order = makeOrder(); q.c.hop = 0.35; sfx.ding(); till(yen(q.order.price)); say(q.c, orderLine(q.c, q.order), 4); if (G.phase === 'idle' && station === 'crepe' && !serving) { view.order = 1.5; wait(1.5, () => { if (front() === q) advance(); }); } dirty(); }
const front = () => (queue[0] && queue[0].asked ? queue[0] : null);
function goHome(q, happy) { const c = q.c; leaving.push(q); c.go(EXIT[0], happy ? -3.1 : -3.3, happy ? 2.3 : 3.6, () => { const i = leaving.indexOf(q); if (i >= 0) leaving.splice(i, 1); dropGoods(q); c.reset(); }); }
function dropGoods(q) { if (q.crepe) { scene.add(q.crepe.group); q.crepe.group.visible = false; q.crepe.out = false; q.crepe = null; } if (q.cup) { Juice.free(q.cup); q.cup = null; } }
function addReview(o) { const r = writeReview(o); run.reviews.push(r); updateHud(); }
function giveUp(q) {
  queue.splice(queue.indexOf(q), 1); run.gone++; q.c.setMood('angry'); say(q.c, pick(['もう待てない！', 'おそすぎる！ 帰る！', 'いつまで待たせるの！', 'もういい！ ぷんぷん！']), 2.6, true); sfx.stomp(); toast('お客さんが 怒って 帰った…', true); addReview({ result: 'left', stars: 2, kind: q.c.kind, item: q.order ? itemName(q.order) : 'クレープ' }); goHome(q, false); lineUp(); dirty();
}
const patienceOf = (q) => clamp(q.waited / M().patience, 0, 1);
function updateQueue(dt) {
  if (!run.closing) { run.nextIn -= dt; if (!queue.length && run.nextIn > 0.8) run.nextIn = 0.8; if (run.nextIn <= 0) { run.nextIn = rand(...M().gap) * (run.left < M().time * 0.55 ? 0.9 : 1); arrive(); } }
  for (const q of [...queue]) { if (serving && q === queue[0]) continue; q.waited += dt * (q.asked ? 0.72 : 1); const p = patienceOf(q); if (q.c.mood !== 'happy') { const m = p > 0.88 ? 'angry' : p > 0.66 ? 'annoyed' : 'normal'; if (q.c.mood !== m) q.c.setMood(m); } if (p >= 1) giveUp(q); }
}

/* ======================= serving ======================= */
function canServe() { const q = front(); if (!q || serving || Juice.moving) return false; const o = q.order; return (!o.crepe || !!stand) && (!o.juice || !!Juice.ready); }
function serve() {
  if (!run || paused || !canServe()) return; const q = front(), o = q.order, cr = o.crepe ? stand : null, ju = o.juice ? Juice.ready : null, res = judge(o, cr, ju); serving = true; view.serve = 1.75; const c = q.c, p = patienceOf(q); c.setMood('normal'); sfx.swish(); station = 'crepe';
  if (cr) { stand = null; q.crepe = cr; cr.out = true; const g = cr.group, a = g.position.clone(), b = new THREE.Vector3(0.34, 0.14, -1.92), s0 = g.scale.x; tween(0.42, (k) => { const e = easeInOut(k); g.position.lerpVectors(a, b, e); g.position.y += Math.sin(k * Math.PI) * 0.5; g.scale.setScalar(lerp(s0, 0.62, e)); }); }
  if (ju) { const cup = Juice.give(); q.cup = cup; const a = cup.position.clone(), b = new THREE.Vector3(-0.36, 0.26, -1.9); tween(0.42, (k) => { cup.position.lerpVectors(a, b, easeInOut(k)); cup.position.y += Math.sin(k * Math.PI) * 0.45; }); }
  c.hold = ju && cr ? 2 : 1; wait(0.45, () => {
    for (const g of [cr && cr.group, q.cup]) if (g) { g.position.sub(c.group.position); c.group.add(g); }
    let stars; if (res.ok) { stars = p < 0.52 ? 5 : p < 0.78 ? 4 : 3; if (res.q < 48) stars = Math.max(3, stars - 1); } else stars = p > 0.86 ? 1 : 2;
    const [x, by] = project(_gv.set(0, BAR_Y, BAR_Z + 0.25)), y = Math.min(by + 34, innerHeight - 120); run.sales += o.price; q.res = res; run.last = { ok: res.ok, stars, q: Math.round(res.q), notes: res.notes, parts: res.parts };
    if (res.ok) { run.ok++; const tip = stars === 5 && res.q > 86 ? 50 * Math.ceil((res.q - 86) / 5) : 0; run.sales += tip; c.setMood(stars >= 4 ? 'happy' : 'normal'); c.hop = 0.9; sfx.cash(); till(starText(stars)); sfx.stars(stars); say(c, stars === 5 ? pick(['わあ！ さいこう！', 'はやい！ おいしそう！', 'かんぺき！ ありがとう！', 'これこれ！ これが食べたかった！']) : stars === 4 ? pick(['ありがとう！ おいしそう！', 'いただきまーす！']) : pick(['やっと きた…。いただきます', '待ったけど、おいしそう']), 2.2); floatText(starRow(stars, 's') + '<br>' + yen(o.price) + (tip ? `<br>チップ ${yen(tip)}` : ''), x, y); }
    else { run.wrong++; run.refunds += o.price; c.setMood('angry'); sfx.bad(); say(c, `ちがう！ ${res.notes.slice(0, 2).join('、')}！`, 3.4, true); floatText('返金 ' + yen(-o.price), x, y, true); }
    addReview({ result: res.ok ? 'ok' : 'wrong', stars, reason: res.reason, bad: res.bad, item: itemName(o), kind: c.kind, juice: !!o.juice, sloppy: res.ok && res.q < 58 });
    wait(res.ok ? 0.85 : 1.5, () => { if (!res.ok) dropGoods(q); c.hold = res.ok ? c.hold : 0; const i = queue.indexOf(q); if (i >= 0) queue.splice(i, 1); goHome(q, res.ok); serving = false; lineUp(); dirty(); });
  }); dirty();
}

/* ======================= the griddle and the worktop ======================= */
function setPhase(p) { G.phase = p; if (p !== 'pour') ptr.spent = ptr.down; G.grab = null; G.rest = 0; dirty(); }
function nextCrepe() { G.crepe = crepes.find((c) => c !== stand && !c.out) || crepes[0]; G.crepe.group.visible = false; G.tool = null; G.hand = null; G.undo = []; G.bar = null; G.btn = false; G.cutT = G.nextT = 0; Bench.sheet.visible = false; if (Board.type) Board.clear(); Pieces.clear(); setPhase('idle'); }
function throwAway(what) {
  if (!run || serving) return; sfx.paper(); run.waste += WASTE; if (what === 'stand') { stand.group.visible = false; stand = null; if (!crepes.includes(G.crepe)) nextCrepe(); } else if (what === 'juice') { if (Juice.moving) { run.waste -= WASTE; return; } Juice.ready = null; Juice.free(Juice.done); } else if (what === 'blender') { if (!Juice.toss()) { run.waste -= WASTE; return; } } else { tweens.forEach((t) => { if (t.crepe) t.done = null; }); G.crepe.group.visible = false; nextCrepe(); } updateHud(); dirty();
}
/* the shop moves on by itself: to the fridge when juice is still missing, back to the griddle when it is done */
function advance() { const q = front(); if (!run || run.over || !q || serving || station !== 'crepe' || G.phase !== 'idle') return; const o = q.order; if (o.juice && !Juice.ready && (!o.crepe || stand)) goStation('juice'); }

function startPour() { const c = G.crepe; c.reset(); G.bar = null; setPhase('pour'); }
function endPour() { if (G.phase !== 'pour') return; if (G.crepe.poured < 0.12) { G.crepe.group.visible = false; setPhase('idle'); return; } G.bar = { x: 0, z: 0, ang: 0, carry: new Float32Array(38), dist: 0, on: false }; loopVol('pour', 0); Ghost.learn('pour'); setPhase('spread'); G.good = false; G.checkT = 0; G.spreadT = 0; }
function finishSpread() { if (G.phase !== 'spread') return; if (G.bar.on) G.crepe.drop(G.bar); G.bar.on = false; sfx.tick(); Ghost.learn('spread'); setPhase('cook'); if (M().guide === 2) { const m = G.crepe.settle(false); if (m.size < 0.5) toast('ちょっと 小さい…', true); else if (m.holes > M().torn) toast('あなが あいちゃった…', true); else if (m.even < 0.3 && m.size > 0.84) toast('きれいに のびた！'); } }

/* slide the spatula under, and toss it over */
function peel(dir) {
  if (G.phase !== 'cook') return; const c = G.crepe, f0 = c.flip; if (!f0) { c.settle(true); c.upload(); } c.dir = dir; const k = c.doneness(0.64, 0.2); G.raw = k.raw; sfx.swish(); Ghost.learn('flip');
  if (k.raw > 0.5 && c.cook < 0.4) { for (let i = 0; i < (mode === 'easy' ? 1 : 3); i++) c.ripWeak(false); sfx.rip(); toast('まだ やわらかい！ やぶれた', true); }
  setPhase('flip'); const t = tween(0.5, (q) => { c.flip = Math.max(0.001, lerp(f0, 1, q < 0.5 ? easeInOut(q) * 0.96 + q * 0.04 : easeInOut(q))); c.reshape(); }, () => { c.turnOver(); c.cook2 = 0.26; c.paint(); sfx.land(); puff(9); if (M().guide === 2 && !k.raw) toast(k.burnt > 0.25 ? 'ちょっと こげた…' : k.good > 0.55 ? 'いい 焼き色！' : 'うらがえした！', k.burnt > 0.25); setPhase('fold'); G.prog = 0; }); t.crepe = 1;
}
function commitFold() {
  const c = G.crepe, f0 = G.prog, el_ = Math.max(0.03, G.grabT || 1), v = f0 / el_; Ghost.learn('fold'); if (mode !== 'easy' && v > M().drag * (1 - 0.5 * (G.raw || 0))) { c.ripWeak(true); sfx.rip(); toast('ビリッ！', true); }
  setPhase('carry'); sfx.swish(); const t = tween(0.26 * (1 - f0) + 0.06, (k) => { c.fold = lerp(f0, 1, easeOut(k)); c.cook2 = Math.max(c.cook2, c.cap2() * (0.5 + 0.42 * k)); c.paint(); c.setDisp(1 - c.fold); c.reshape(); }, () => { c.fold = 1; c.setDisp(0); c.reshape(); c.settle(false); c.top.castShadow = c.bot.castShadow = true; sfx.paper(); carry(); }); t.crepe = 1;
}
/* off the hot plate and onto the marble */
function carry() {
  const c = G.crepe, a = c.group.position.clone(), b = WORK.clone(); b.y += 0.006; const t = tween(0.44, (k) => { const e = easeInOut(k); c.group.position.lerpVectors(a, b, e); c.group.position.y += Math.sin(k * Math.PI) * 0.3; c.group.rotation.x = Math.sin(k * Math.PI) * 0.12; }, () => { c.group.rotation.x = 0; sfx.pat(); setPhase('top'); if (mode === 'easy') { const n = nextNeed(); if (n) { pickTool(n); return; } G.nextT = 0.5; } }); t.crepe = 1;
}
/* the next thing on the slip that is not on the crepe yet (beginners are led through the order) */
const enough = (e, k = 0.8) => { const h = have(G.crepe.deco, e.t); return TOP[e.t].unit ? h >= e.n : h >= e.n * k; };
function nextNeed() { const q = front(); if (!q || !q.order.crepe) return null; const e = q.order.tops.find((x) => !enough(x)); return e ? e.t : null; }

/* cut pieces wait on the board in a row; every touch lays one on the crepe */
const Pieces = { g: new THREE.Group(), clear() { for (const o of [...this.g.children]) this.g.remove(o); }, set(t, list) { this.clear(); const K = KIND[t], n = list.length, w = Math.min(0.26, 1.24 / n); list.forEach((p, i) => { const m = put(this.g, K.g, FM[K.m], (i - (n - 1) / 2) * w, t === 'straw' ? 0.09 : 0, 0.02); m.scale.set(K.s * p.r, K.s * p.t, K.s * p.r); if (t === 'straw') m.rotation.x = -Math.PI / 2; }); this.g.position.set(Board.x, Board.y + 0.002, Board.z + 0.12); }, pop() { const o = this.g.children; if (o.length) this.g.remove(o[o.length - 1]); } }; scene.add(Pieces.g);
function pickTool(t) {
  if (G.phase === 'board') { if (t === Board.type) return; Board.clear(); setPhase('top'); } if (G.phase !== 'top') return; bowls[t].userData.lift = 1; sfx.pop(); G.nextT = 0; if (G.hand && G.hand.t !== t) { G.hand = null; Pieces.clear(); } G.tool = t;
  if (TOP[t].kind === 'cut' && !G.hand) { const q = front(), o = q && q.order.crepe && q.order.tops.find((e) => e.t === t), left = o ? Math.max(1, o.n - G.crepe.deco.count(t)) : 4; Board.start(t, Math.max(2, left)); G.aimX = null; G.chops = 0; setPhase('board'); } dirty();
}
function doneCut() { if (G.phase !== 'board') return; const t = Board.type, r = Board.finish(), d = G.crepe.deco; if (!r.pieces.length) { setPhase('top'); return; } d.cutQ[t] = d.cutQ[t] === undefined ? r.q : (d.cutQ[t] + r.q) / 2; if (mode === 'easy') toast(r.q > 80 ? 'きれいに 切れた！' : r.q > 50 ? 'まずまず！' : '厚さが ばらばら…', r.q <= 50); G.hand = { t, pieces: r.pieces }; Pieces.set(t, r.pieces); Ghost.learn('board'); setPhase('top'); }
function saveUndo() { const d = G.crepe.deco; G.undo.push({ n: d.items.length, amount: Object.assign({}, d.amount), spill: d.spill, rib: Object.fromEntries(Object.entries(d.rib).map(([k, r]) => [k, [r.n, r.ni, r.length]])), hand: G.hand && { t: G.hand.t, pieces: [...G.hand.pieces] } }); if (G.undo.length > 40) G.undo.shift(); dirty(); }
function undo() { const u = G.undo.pop(); if (!u) return; const d = G.crepe.deco; while (d.items.length > u.n) d.pool[d.items.pop().t].count--; d.pend.length = 0; d.amount = u.amount; d.spill = u.spill; for (const k in u.rib) { const r = d.rib[k]; [r.n, r.ni, r.length] = u.rib[k]; r.last = null; r.mesh.visible = r.n > 1; r.flush(); } d.pile.clear(); d.skin.clear(); for (const it of d.items) d.stack(it); if (u.hand) { G.hand = u.hand; G.tool = u.hand.t; Pieces.set(u.hand.t, u.hand.pieces); } G.nextT = 0; d.dirty = true; sfx.pop(); dirty(); }

/* paper slides in, then one sweep rolls it up */
function startRoll() { if (G.phase === 'board') { Board.clear(); G.phase = 'top'; } if (G.phase !== 'top' || stand) return; const c = G.crepe; G.tool = null; G.hand = null; Pieces.clear(); c.deco.plan(); c.settle(false); G.prog = 0; sfx.paper(); const s = Bench.sheet; s.visible = true; tween(0.2, (k) => { s.position.x = WORK.x + 1.1 * (1 - easeOut(k)); s.position.y = WORK.y + 0.003; }); setPhase('roll'); }
function commitRoll() {
  const c = G.crepe, f0 = G.prog, v = f0 / Math.max(0.03, G.grabT || 1); Ghost.learn('roll'); if (mode !== 'easy' && v > M().drag * 1.3) { c.ripWeak(false); sfx.rip(); toast('ビリッ！', true); } setPhase('pack'); sfx.paper();
  tween(0.34 * (1 - f0) + 0.08, (k) => { c.roll = Math.min(0.9999, lerp(f0, 1, easeInOut(k))); c.reshape(); c.deco.touch(); }, wrapUp).crepe = 1;
}
function wrapUp() {
  const c = G.crepe, I = c.inner, q0 = new THREE.Quaternion(), w = c.wrap, g = c.group, a = g.position.clone(), up = a.clone().add(_a.set(0, 0.16, 0.42)); rollFrame(Math.PI, q0); const l0 = c.rollLift; c.roll = 1; c.reshape(); c.deco.touch(); Bench.sheet.visible = false; c.nest.visible = true; const ws = c.R / 0.95; const id = new THREE.Quaternion();
  const set = (k) => { I.quaternion.copy(q0).slerp(id, k); I.position.y = l0 * (1 - k); }; set(0);
  tween(0.3, (k) => { set(easeInOut(k)); c.hood = easeInOut(k); c.setDeep(c.hood); c.reshape(); g.position.lerpVectors(a, up, easeInOut(k)); }, () => { I.rotation.set(0, 0, 0); I.position.set(0, 0, 0); w.visible = true; sfx.paper();
    tween(0.24, (k) => { w.position.y = -0.55 * (1 - easeOut(k)); w.scale.setScalar(ws * lerp(0.35, 1, easeOut(k))); }, () => { sfx.ok(); G.show = 0.42;
      tween(0.42, (k) => { g.rotation.y = Math.sin(k * Math.PI) * 0.35; }, () => { g.rotation.y = 0; stand = c; const s0 = g.position.clone(); nextCrepe(); tween(0.4, (k) => { if (stand !== c && !c.out) return; if (c.out) return; const e = easeInOut(k); g.position.lerpVectors(s0, STAND_AT, e); g.position.y += Math.sin(k * Math.PI) * 0.35; g.scale.setScalar(lerp(1, 0.86, e)); g.rotation.x = 0.22 * e; }, advance); }).crepe = 1; }).crepe = 1; }).crepe = 1;
}

/* ---------- what the finger does, every frame */
const ptr = { down: false, x: 0, z: 0, on: false, id: null, type: 'mouse', last: null, w: new THREE.Vector3() };
let clientX = 0, clientY = 0; const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function aim(y, up = 0) { ndc.set((clientX / view.W) * 2 - 1, -((clientY - up) / view.H) * 2 + 1); ray.setFromCamera(ndc, camera); plane.constant = -y; const hit = ray.ray.intersectPlane(plane, ptr.w); ptr.on = !!hit; if (hit) { ptr.x = ptr.w.x; ptr.z = ptr.w.z; } return ptr.on; }
function hitOf(list) { ndc.set((clientX / view.W) * 2 - 1, -(clientY / view.H) * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(list, true); return h.length ? h[0].object : null; }
/* fingers are wide: the container nearest to the touch is the one that was meant */
function nearest() { let best = null, d0 = 1e9; for (const t of [...TYPES, 'paper']) { const g = t === 'paper' ? Bench.paper : bowls[t], p = g.position; const [x, y] = project(_gv.set(p.x, p.y + 0.06, p.z - (t === 'paper' ? 0.2 : 0))), [x1] = project(_gv.set(p.x + 0.33, p.y + 0.06, p.z)), d = Math.hypot(clientX - x, clientY - y) / Math.max(20, x1 - x) * (t === 'paper' ? 1.2 : 1); if (d < 1 && d < d0) { d0 = d; best = t; } } return best; }
/* the tip of a tool sits a little above the fingertip, so the finger does not hide it */
const reach = () => (ptr.type === 'mouse' ? 0 : 34);
/* a press only counts for the step it began in: finishing one step never starts the next */
const held = () => ptr.down && !ptr.spent;
const snap = (dx, dz) => (Math.abs(dx) > Math.abs(dz) * 1.25 ? [Math.sign(dx), 0] : [0, Math.sign(dz) || -1]);

function updateGriddle(dt) {
  const c = G.crepe, m = M().m, P = G.phase, here = station === 'crepe' && !paused, T = Tools, R = Bench.rest, plate = here && view.name === 'griddle', easy = M().guide === 2; let siz = 0, squeeze = 0; for (const n in T) if (T[n].isGroup) T[n].visible = false; T.stream.visible = false; Bench.pourRing.visible = Bench.spreadRing.visible = false; R.ladle.visible = !['shop', 'order', 'give', 'serve'].includes(view.name); R.tonbo.visible = R.spatula.visible = true;
  if (P === 'idle' || P === 'pour') {
    const can = plate && !serving && (view.calm || P === 'pour'), hold = can && (held() || G.btn === true); let x = 0, z = 0; if (can && held() && aim(0)) { const r = Math.hypot(ptr.x, ptr.z), k = r > 0.6 ? 0.6 / r : 1; x = ptr.x * k; z = ptr.z * k; if (easy) { x *= 0.35; z *= 0.35; } }
    if (plate && !serving) { const L = T.ladle; L.visible = true; R.ladle.visible = false; G.tilt = lerp(G.tilt || 0, hold ? 1 : 0, 1 - Math.exp(-dt * 12)); G.lx = lerp(G.lx || 0, x, 0.3); G.lz = lerp(G.lz || 0, z, 0.3); L.position.set(G.lx + 0.19, 0.56 - G.tilt * 0.12, G.lz); L.rotation.z = G.tilt * 0.85; T.ladleBatter.visible = c.poured < 1.55 || P === 'idle'; Bench.pourRing.visible = easy; if (easy) Bench.pourRing.material.color.set(P === 'pour' && c.poured > 0.86 ? (c.poured > 1.16 ? '#ff5a3c' : '#5fe0a8') : '#ffffff'); }
    if (hold) { if (P === 'idle') startPour(); if (G.phase === 'pour') { c.pour(dt / 1.5, G.lx, G.lz); T.stream.visible = G.tilt > 0.5; T.stream.position.set(G.lx, 0.46, G.lz); T.stream.scale.set(1 + Math.sin(clock * 30) * 0.08, 0.44, 1); loopVol('pour', 0.16); siz = 0.07; } } else { loopVol('pour', 0); if (P === 'pour') endPour(); }
    if (G.phase === 'pour') { c.slump(4); c.rest(dt, m); c.upload(); c.setCook(c.cook + (dt / M().cook) * 0.1); if (c.poured >= 1.6) { G.btn = false; ptr.spent = true; endPour(); } }
  } else loopVol('pour', 0);
  if (P === 'spread' || P === 'cook') {
    c.setCook(Math.min(1.3, c.cook + dt * (P === 'spread' ? 0.27 / M().cook : 0.64 / M().bake))); siz = 0.07 + 0.10 * sstep(0.05, 0.5, c.cook); const wet = P === 'spread' || c.cook < 0.7;
    if (P === 'spread') {
      R.tonbo.visible = false; Bench.spreadRing.visible = easy && plate; c.slump(2); c.rest(dt, m); const b = G.bar; let tx = null, tz; if (plate && held() && aim(0)) { const r = Math.hypot(ptr.x, ptr.z), k = r > 1.0 ? 1.0 / r : 1; tx = ptr.x * k; tz = ptr.z * k; } else if (plate && G.btn === 'auto') { b.ta = (b.ta || 0) + dt * Math.min(5.2, 1.5 / Math.max(0.2, b.tr || 0.12)); b.tr = Math.min(0.68, (b.tr || 0.10) + dt * 0.16); tx = Math.cos(b.ta) * b.tr; tz = Math.sin(b.ta) * b.tr; }
      const t = T.tonbo; t.visible = here; if (tx !== null) { G.rest = 0; if (!b.on) { b.x = tx; b.z = tz; b.on = true; b.v = 0; if (b.dist === 0) b.ang = Math.atan2(tz, tx); } const L = Math.hypot(tx - b.x, tz - b.z), v = L / Math.max(dt, 1e-3); b.v = lerp(b.v || 0, v, 0.3); const torn = c.rake(b, tx, tz, L / Math.max(b.v, 0.05), m); if (torn) { sfx.rip(); if (!(G.ripT > 0)) { G.ripT = 1.2; toast('かわいて やぶれた！', true); } } } else { G.rest += dt; if (b.on) { c.drop(b); b.on = false; G.checkT = 0; } } G.ripT = (G.ripT || 0) - dt;
      t.position.set(b.on ? b.x : lerp(t.position.x, 0.2, 0.1), b.on ? 0.012 : 0.22, b.on ? b.z : lerp(t.position.z, 0.1, 0.1)); t.rotation.y = -b.ang;
      /* spread far enough? then it bakes by itself. Batter that has set cannot be spread any more either. */
      G.spreadT += dt; if (G.spreadT > m.dry * 1.1 + 1) finishSpread();
      G.checkT -= dt; if (G.phase === 'spread' && G.checkT <= 0 && b.dist > 1.2) { G.checkT = 0.2; const q = c.settle(false); G.size = q.size; G.good = q.size >= 0.85 && q.holes < 0.05; if (easy && b.on && q.size >= 0.9 && q.holes < 0.012 && b.dist > 5) finishSpread(); }
      if (G.phase === 'spread' && ((!b.on && ((G.good && G.rest > 0.28) || (b.dist > 2 && G.rest > (easy ? 3 : 1.1) && G.size > (easy ? 0.7 : 0.6)))) || (c.S[(FN / 2) * FN + FN / 2] > 0.97 && c.cook > 0.3))) finishSpread();
    } else if (wet) c.rest(dt, m); if (wet) c.upload();
    if (P === 'cook') {                                            // a stroke of the spatula turns it over
      if (plate && held() && aim(0)) {
        if (!G.grab) G.grab = { x: ptr.x, z: ptr.z }; const dx = ptr.x - G.grab.x, dz = ptr.z - G.grab.z, L = Math.hypot(dx, dz), d = L > 0.06 ? snap(dx, dz) : c.dir; if (L > 0.1) { if (!c.flip) { c.settle(true); c.upload(); } c.dir = d; c.flip = clamp((L - 0.08) * 0.34, 0.001, 0.2); c.reshape(); }
        const s = T.spatula; s.visible = true; R.spatula.visible = false; const an = Math.atan2(-d[1], d[0]); s.rotation.set(0, an + Math.PI, 0); s.position.set(ptr.x * 0.5 + d[0] * 0.35, 0.012 + c.flip * 0.9, ptr.z * 0.5 + d[1] * 0.35); if (L > 0.46) peel(d);
      } else { G.grab = null; if (c.flip) { c.flip = Math.max(0, c.flip - dt * 1.2); c.reshape(); } }
    }
  }
  if (P === 'flip') { siz = 0.05; const s = T.spatula; s.visible = c.flip < 0.45; R.spatula.visible = !s.visible; const [dx, dz] = c.dir; s.rotation.set(0, Math.atan2(-dz, dx) + Math.PI, 0); s.position.set(c.group.position.x + dx * 0.5, 0.05 + c.flip * 0.7, c.group.position.z + dz * 0.5); }
  if (P === 'fold') {
    c.cook2 = Math.min(c.cap2(), c.cook2 + dt * 0.34); c.paint(); siz = 0.10; let to = 0; if (here && (view.name === 'griddle') && held() && aim(0)) { if (!G.grab) { G.grab = { z: ptr.z }; G.grabT = 0; } G.grabT += dt; to = clamp((ptr.z - G.grab.z) / 1.2, 0, 1); } else { G.grab = null; }
    if (to > G.prog) G.prog = to; else if (!G.grab) G.prog = Math.max(0, G.prog - dt * 2.4); if (c.fold !== G.prog) { c.fold = G.prog; c.setDisp(1 - G.prog); c.reshape(); }
    const s = T.spatula; if (G.grab && here) { s.visible = true; R.spatula.visible = false; const th = Math.PI * G.prog, r = c.R * 0.72; s.position.set(c.group.position.x + 0.5, 0.02 + r * Math.sin(th) * 0.8, c.group.position.z - r * Math.cos(th)); s.rotation.set(0, Math.PI - 0.12, 0); } if (G.prog > 0.4) commitFold();
  }
  if (P === 'carry') { const s = T.spatula; s.visible = true; R.spatula.visible = false; s.position.set(c.group.position.x + 0.62, c.group.position.y - 0.012, c.group.position.z + 0.4); s.rotation.set(0, Math.PI - 0.1, 0); }
  if (P === 'top') { squeeze = decorate(dt, here); c.deco.update(dt); if (G.phase === 'top') follow(dt); }
  Board.hints(P === 'board' && here && easy); if (P === 'board') { boardHand(dt, here); c.deco.update(dt); }
  if (P === 'roll') {
    let to = 0; if (here && held() && aim(WORK.y)) { if (!G.grab) { G.grab = { x: ptr.x }; G.grabT = 0; } G.grabT += dt; to = clamp(Math.abs(ptr.x - G.grab.x) / 1.35, 0, 1); } else G.grab = null; if (to > G.prog) G.prog = to; else if (!G.grab) G.prog = Math.max(0, G.prog - dt * 1.8);
    if (c.roll !== G.prog) { c.roll = G.prog; c.reshape(); c.deco.touch(); } c.deco.update(dt); if (G.prog > 0.42) commitRoll();
  }
  if (P === 'pack') c.deco.update(dt); if (stand) stand.deco.update(dt); loopVol('sizzle', run ? siz * (here ? 1 : 0.55) : 0); loopVol('squeeze', squeeze);
}
/* beginners: when one topping is done, take up the next; when all are done, bring the paper */
function follow(dt) {
  if (mode !== 'easy' || ptr.down) return; const q = front(); if (!q || !q.order.crepe) return; if (G.tool) { const e = q.order.tops.find((x) => x.t === G.tool); if (!e || !enough(e)) { G.nextT = 0; return; } G.tool = null; G.nextT = 0.32; dirty(); return; }
  if (!(G.nextT > 0)) G.nextT = 1.2; else { G.nextT -= dt; if (G.nextT <= 0) { const n = nextNeed(); if (n) pickTool(n); else startRoll(); } }
}
const NEST = new THREE.Vector3(); let strokes = 0;
function decorate(dt, here) {
  const t = G.tool, c = G.crepe, d = c.deco; if (!t || !here) return 0; const tool = Tools[t], K = TOP[t].kind, g = c.group.position, touch = ptr.type !== 'mouse', free = K === 'pipe' || K === 'sauce' || K === 'shake'; if (K === 'cut' && !G.hand) return 0;
  const ok = aim(WORK.y + 0.05, free ? reach() : 0), x = ptr.x - g.x, z = ptr.z - g.z, near = ok && Math.hypot(x, z - 0.4) < 1.15; tool.visible = K !== 'cut' || !touch; if (K === 'shake') tool.rotation.z = 0;
  if (!ptr.down || ptr.spent) { for (const r in d.rib) d.rib[r].lift(); ptr.last = null; if (touch || !near) { NEST.set(g.x - 0.72, g.y + 0.2, g.z + 0.92); tool.position.lerp(NEST, 1 - Math.exp(-dt * 14)); } else tool.position.set(ptr.x, g.y + (K === 'shake' ? 0.42 : 0.16) + Math.max(0, d.on(x, z) ? d.skin.at(x, z) : 0), ptr.z); return 0; }
  const h = d.on(x, z) ? d.skin.at(x, z) : 0; let sq = 0; tool.position.set(ptr.x, g.y + h + (K === 'pipe' ? 0.115 : K === 'shake' ? 0.42 : K === 'sauce' ? 0.1 : 0.2), ptr.z); if (!ok) return 0;
  const L = ptr.last || (ptr.last = { x, z, id: ++strokes, t: 0, a: t === 'blue' ? 0.221 : K === 'shake' ? 0.051 : 0, d: 0 }), dist = Math.hypot(x - L.x, z - L.z); if (dist > 0.02) Ghost.learn('top-' + K);
  if (free && mode === 'easy') { const q = front(), e = q && q.order.crepe && q.order.tops.find((o) => o.t === t); if (e && enough(e, 1.12)) { ptr.spent = true; sfx.ok(); return 0; } }
  if (K === 'pipe') { L.t += dt; sq = 0.09; if (L.t > 0.085 || dist > 0.052) { const n = Math.min(5, Math.max(1, Math.round(dist / 0.055))), am = Math.max(L.t, dist * 0.62); for (let i = 1; i <= n; i++) d.add(t, lerp(L.x, x, i / n) + rand(-0.006, 0.006), lerp(L.z, z, i / n) + rand(-0.006, 0.006), { s: rand(0.95, 1.06), n: am / n, st: L.id }); L.x = x; L.z = z; L.t = 0; } }
  else if (K === 'sauce') { sq = 0.05; const v = dist / Math.max(dt, 1e-3); L.w = lerp(L.w || 0.017, clamp(0.024 - v * 0.0032, 0.0085, 0.024), 0.2); if (dist > 0.024) { const n = Math.ceil(dist / 0.032); for (let i = 1; i <= n; i++) d.sauce(t, lerp(L.x, x, i / n), lerp(L.z, z, i / n), L.w); L.x = x; L.z = z; } }
  else if (K === 'shake') { L.a += dist; L.x = x; L.z = z; tool.rotation.z = Math.sin(clock * 40) * 0.12 * Math.min(1, dist * 40); const step = t === 'blue' ? 0.22 : 0.05; let n = 0; while (L.a > step && n < 6) { L.a -= step; n++; if (t === 'blue') { d.add(t, x + rand(-0.09, 0.09), z + rand(-0.09, 0.09), { dur: 0.26 }); sfx.plop(); } else { for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.17; d.add(t, x + Math.cos(a) * r, z + Math.sin(a) * r, { dur: 0.26, drop: 0.42 }); } if (Math.random() < 0.5) sfx.shake(); } if (t === 'blue' && mode === 'easy') break; } }
  else if (K === 'cut' && dist > 0.27) { L.x = x; L.z = z; place(x, z); }
  if (n10(dt)) dirty(true); return sq;
}
let n10t = 0; const n10 = (dt) => { n10t += dt; if (n10t > 0.12) { n10t = 0; return true; } return false; };
function place(x, z) {
  const t = G.tool, d = G.crepe.deco; if (!t || Math.hypot(x, z - 0.4) > 1.1) return; saveUndo(); Ghost.learn('top-' + TOP[t].kind);
  if (TOP[t].kind === 'place') { d.add(t, x, z, { drop: 0.5, dur: 0.26 }); wait(0.24, sfx.plop); } else if (G.hand && G.hand.pieces.length) { const p = G.hand.pieces.pop(); Pieces.pop(); d.add(t, x, z, { t: p.t, r: p.r, drop: 0.4, dur: 0.22 }); wait(0.2, sfx.plop); if (!G.hand.pieces.length) { G.hand = null; if (mode !== 'easy') G.tool = null; } } dirty();
}
/* the knife hangs over the finger; lifting the finger brings it down */
function boardHand(dt, here) {
  if (!here) return; const k = Tools.knife; G.chop = Math.max(0, (G.chop || 0) - dt * 5.5); if (ptr.down || ptr.type === 'mouse') { if (aim(Board.y + 0.1)) G.aimX = clamp(ptr.x - Board.x, -0.72, 0.72); } k.visible = G.aimX !== null || G.chop > 0; const x = G.chop > 0 ? G.chopX : G.aimX || 0; k.position.set(Board.x + x, Board.y + 0.02 + 0.26 * (1 - Math.sin(Math.min(1, G.chop) * Math.PI)), Board.z + 0.06); k.rotation.set(-0.12, 0, 0);
  if (G.cutT > 0) { G.cutT -= dt; if (G.cutT <= 0) doneCut(); }
}
function chopAt() { if (G.cutT > 0 || !aim(Board.y + 0.1)) return; if (ptr.z - Board.z > 0.62) { if (view.since < 0.9) return; if (Board.count()) doneCut(); else if (mode !== 'easy') { Board.clear(); G.tool = null; setPhase('top'); } return; } if (Math.abs(ptr.z - Board.z) > 0.75) return; G.chop = 1; G.chopX = clamp(ptr.x - Board.x, -0.72, 0.72); const r = Board.chop(G.chopX); G.chops = (G.chops || 0) + 1; if (r === 'cut') { sfx.chop(); if (Board.count() >= Board.want || G.chops > Board.want + 7) G.cutT = 0.34; } else sfx.tick(); if (ptr.type !== 'mouse') G.aimX = null; dirty(); }

/* ======================= camera: always on the hands ======================= */
const view = { W: 1, H: 1, top: 0, bottom: 0, right: 0, left: 0, target: new THREE.Vector3(0.3, 0.4, -0.6), dist: 9, ox: 0, oy: 0, dir: new THREE.Vector3(0, 0.4, 0.9).normalize(), ready: false, serve: 0, order: 0, yaw: 0, calm: false };
/* where to look, from which side, and how much has to fit: half width, half height (upright phone | lying) */
const WX = WORK.x, VIEWS = {
  title: [[-0.9, 0.62, -1.2], [0.02, 0.26, 0.96], 1.9, 1.75, 3.7, 1.75], shop: [[0, 0.42, -1.55], [0, 0.40, 0.92], 1.2, 1.15, 2.4, 1.2], order: [[0, 0.80, -2.2], [0, 0.16, 0.98], 0.82, 0.78, 1.5, 0.86], griddle: [[0, 0, 0.03], [0, 0.90, 0.43], 1.0, 0.98, 1.4, 0.98],
  top: [[WX, -0.2, 0.78], [0, 0.90, 0.44], 1.06, 1.5, 2.18, 0.66, [WX, -0.2, 0.06]], board: [[WX, -0.18, -0.95], [0, 0.86, 0.5], 0.66, 0.4, 0.9, 0.44], roll: [[WX, -0.05, 0.08], [0, 0.74, 0.67], 1.02, 0.7, 1.4, 0.64], pack: [[WX, 0.60, -0.2], [0, 0.34, 0.94], 0.56, 0.79, 1.1, 0.79],
  give: [[0.08, 0.62, -1.75], [0, 0.33, 0.94], 0.80, 0.74, 1.4, 0.74], serve: [[0, 0.76, -2.0], [0, 0.18, 0.98], 0.84, 0.86, 1.5, 0.86], fridge: [[-0.86, 0.22, -1.2], [0.04, 0.10, 0.99], 0.74, 1.0, 1.5, 0.94], blend: [[0.6, 0.30, -0.5], [0, 0.22, 0.97], 0.6, 0.72, 1.3, 0.72], fill: [[0.98, 0.34, -0.42], [0, 0.20, 0.98], 0.72, 0.80, 1.4, 0.80],
};
function viewName() {
  if (!run || run.over) return 'title'; if (view.serve > 0) return 'serve'; if (station === 'juice') { const J = Juice.phase; return J === 'blend' ? 'blend' : J === 'pour' || J === 'straw' || J === 'wait' ? 'fill' : J === 'loading' && Juice.inside ? 'blend' : 'fridge'; }
  const P = G.phase; if (P === 'idle') { if (view.order > 0) return 'order'; const q = front(); if (!q) return 'shop'; if (canServe() || serving) return 'give'; return q.order.crepe && !stand ? 'griddle' : 'give'; } if (P === 'carry') return 'top'; if (P === 'pack' && G.crepe.roll < 1) return 'roll'; return VIEWS[P] ? P : 'griddle';
}
function wantView() {
  const v = viewName(), asp = view.W / view.H, tall = asp < 0.95, V = VIEWS[v], [t0, d, pw, ph, lw, lh, tl] = V, hw = tall ? pw : lw, hh = tall ? ph : lh, tan = Math.tan((camera.fov * Math.PI) / 360), fh = clamp((view.H - view.top - view.bottom) / view.H, 0.4, 1), edge = tall || v !== 'top' ? 0 : 64, fw = clamp((view.W - view.right - view.left - edge) / view.W, 0.42, 1);
  return { name: v, t: tall || !tl ? t0 : tl, d, dist: Math.max(hh / (tan * fh), hw / (tan * asp * fw)), oy: (view.bottom - view.top) / 2, ox: (view.right + edge - view.left) / 2 };
}
const _look = new THREE.Vector3(), _t = new THREE.Vector3(), _d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function updateCamera(dt, snapTo) {
  if (view.W < 2 || view.H < 2) return; const w = wantView(), k = snapTo || !view.ready ? 1 : 1 - Math.exp(-dt * 7.5); if (view.name !== w.name) { view.name = w.name; view.since = 0; dirty(); } view.since = (view.since || 0) + dt; view.target.lerp(_t.set(...w.t), k); view.dir.lerp(_d.set(...w.d).normalize(), k).normalize(); view.dist = lerp(view.dist, w.dist, k); view.ox = lerp(view.ox, w.ox, k); view.oy = lerp(view.oy, w.oy, k); view.ready = true;
  const yw = station === 'juice' && run && !run.over && w.name !== 'serve' ? 1 : 0; view.yaw = snapTo ? yw : clamp(view.yaw + clamp(yw - view.yaw, -dt * 2.6, dt * 2.6), 0, 1); view.calm = view.target.distanceTo(_t.set(...w.t)) < 0.12 && Math.abs(view.dist - w.dist) < 0.25 && Math.abs(yw - view.yaw) < 0.05;
  if (!isFinite(view.dist + view.ox + view.oy + view.target.x + view.dir.x)) { view.dist = 9; view.ox = view.oy = 0; view.target.set(0, 0.4, -0.6); view.dir.set(0, 0.4, 0.9).normalize(); return; }
  const sway = reduceMotion ? 0 : w.name === 'title' ? Math.sin(clock * 0.22) * 0.07 : 0; _d.copy(view.dir).applyAxisAngle(UP, sway); camera.position.copy(view.target).addScaledVector(_d, view.dist); _look.copy(view.target); if (view.yaw > 0) { const a = -easeInOut(view.yaw) * Math.PI; for (const v of [camera.position, _look]) { v.z -= PIVOT; v.applyAxisAngle(UP, a); v.z += PIVOT; } } camera.lookAt(_look); const bk = view.yaw > 0.5; BACK.visible = view.yaw > 0.08;
  const busy = view.yaw < 0.92 && !(['griddle', 'top', 'board', 'roll'].includes(w.name) && view.calm); if (view.front !== busy) { view.front = busy; for (const p in people) people[p].head.visible = busy; } camera.setViewOffset(view.W, view.H, view.ox, view.oy, view.W, view.H); aimSun(view.target.x, bk);
}
function measure() {
  const W = innerWidth, H = innerHeight, tall = W / H < 0.95; view.W = W; view.H = H; let top = 8, bottom = 8, left = 0, right = 0; if (run && !run.over) { const S = $('#slip'); if (!S.hidden) S.style.left = tall ? '' : Math.max($('.hud-left').getBoundingClientRect().right + 10, (W - S.offsetWidth) / 2) + 'px'; const s = S.getBoundingClientRect(), h = $('#hud').getBoundingClientRect(); if (s.width) document.documentElement.style.setProperty('--slipb', Math.round(s.bottom) + 'px'); top = (s.width ? s.bottom : h.bottom) + 6; bottom = tall ? 14 : 8; } else if (!$('#title').hidden) { const r = $('.title-card').getBoundingClientRect(); if (r.right < W * 0.72) left = r.right; else bottom = Math.max(10, H - r.top); }
  view.top = clamp(top, 0, H * 0.4); view.bottom = clamp(bottom, 0, H * 0.6); view.left = left; view.right = right; if (run && !run.over) Bench.arrange(tall ? 'tall' : 'wide'); else Bench.rest.ladle.visible = false;   // from this far its thin handle only looks like a white scratch
}
function resize() { const W = innerWidth, H = innerHeight; if (W < 2 || H < 2) return; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); measure(); }
addEventListener('resize', resize); if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => { if (innerWidth !== view.W || innerHeight !== view.H) resize(); else measure(); }); for (const s of ['#slip', '.title-card']) ro.observe($(s)); }

/* ======================= what is on the screen: the order, three round buttons, a dial ======================= */
let isDirty = true; const dirty = () => { isDirty = true; };
const SAY = { shop: 'お客さんを まっています', order: '注文を きいています', griddle: { idle: '鉄板を 長おしして 生地を ながす。はなすと とまる', pour: 'はなすと とまる', spread: '生地を ぐるぐる なぞって 広げる', cook: 'いい色に なったら、シュッと なぞって うらがえす', flip: '', fold: '奥から 手前へ なぞって 折る' }, top: 'トッピングを タップして、生地の上に かざる。おわったら 紙を タップ', board: 'くだものを タップして 切る', roll: '横へ なぞって 巻く', give: 'タップして お客さんに わたす', fridge: '注文の くだものの カップを タップ', blend: '長おしで まわす', fill: '長おしで そそぐ' };
/* pictures of the real models, so the slip shows exactly what stands on the counter */
const PIC = {};
function makePictures() {
  const n = 160, rt = new THREE.WebGLRenderTarget(n, n), cam = new THREE.PerspectiveCamera(22, 1, 0.05, 20), S = new THREE.Scene(); rt.texture.encoding = THREE.sRGBEncoding; S.environment = scene.environment; const l = new THREE.DirectionalLight(0xfff4e8, 1.5); l.position.set(-1.5, 3, 2.2); S.add(l);
  const shoot = (key, build, size) => { const g = new THREE.Group(); build(g); S.add(g); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), r = size || b.getBoundingSphere(new THREE.Sphere()).radius; cam.position.set(0, 0.72, 0.7).normalize().multiplyScalar(r / Math.sin(0.192) * 0.94).add(c); cam.lookAt(c); renderer.setRenderTarget(rt); renderer.setClearColor(0xffffff, 0); renderer.clear(); renderer.render(S, cam); const px = new Uint8Array(n * n * 4); renderer.readRenderTargetPixels(rt, 0, 0, n, n, px); renderer.setRenderTarget(null); const cv = document.createElement('canvas'); cv.width = cv.height = n; const q = cv.getContext('2d'), im = q.createImageData(n, n); for (let y = 0; y < n; y++) im.data.set(px.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4); q.putImageData(im, 0, 0);
    /* trim the empty border, so every food fills its disc */
    let x0 = n, x1 = 0, y0 = n, y1 = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (im.data[(y * n + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const w = Math.max(8, x1 - x0, y1 - y0) + 3, out = document.createElement('canvas'); out.width = out.height = 128; out.getContext('2d').drawImage(cv, (x0 + x1 - w) / 2 + 0.5, (y0 + y1 - w) / 2 + 0.5, w, w, 0, 0, 128, 128); PIC[key] = out.toDataURL('image/png'); S.remove(g); };
  const one = (g, m, k, s, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = put(g, m, FM[k], x, y, z); o.scale.setScalar(s); o.rotation.set(rx, ry, rz, 'YXZ'); return o; };
  shoot('cream', (g) => one(g, 'cream', 'cream', 1, 0, 0, 0)); shoot('custard', (g) => one(g, 'custard', 'custard', 1, 0, 0, 0)); for (const [t, a, b] of [['choco', '#4a2412', '#d23a6a'], ['caramel', '#c8782c', '#fff1dc']]) shoot(t, (g) => { const o = bottle(a, b, t); o.rotation.set(-0.7, 0, 0.35, 'YXZ'); g.add(o); });
  shoot('straw', (g) => { const s = new THREE.Group(); put(s, 'straw', FM.straw); put(s, 'leaf', FM.leaf); s.rotation.set(-0.72, 0.4, 0.22); g.add(s); }); shoot('banana', (g) => { one(g, 'bananaSkin', 'bananaSkin', 0.62, 0.02, 0.05, -0.09, Math.PI / 2, 0, 0.9); one(g, 'banana', 'banana', 1.15, -0.07, 0, 0.08, 0.25); one(g, 'banana', 'banana', 1.15, 0.08, 0.01, 0.1, 0.35); }); shoot('kiwi', (g) => { one(g, 'kiwi', 'kiwi', 1, 0, 0, 0); one(g, 'kiwi', 'kiwi', 1, 0.09, 0.03, -0.05, 0.2); }); shoot('blue', (g) => { one(g, 'blue', 'blue', 1, 0, 0, 0); one(g, 'blue', 'blue', 1, 0.06, 0, 0.01, 0, 1); one(g, 'blue', 'blue', 1, 0.03, 0.045, 0.01, 0, 2); });
  shoot('cheese', (g) => one(g, 'cheese', 'cheese', 1, 0, 0, 0, 0, 0.6)); shoot('brownie', (g) => one(g, 'brownie', 'brownie', 1, 0, 0, 0, 0, 0.6)); shoot('ice', (g) => { const q = new THREE.Group(), w = waffleCone(); w.rotation.x = Math.PI; w.position.y = -0.12; q.add(w); one(q, 'ice', 'ice', 1, 0, 0, 0); q.rotation.set(-0.62, 0, 0.16); g.add(q); }); shoot('sprinkle', (g) => { for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.012 * Math.sqrt(i), o = put(g, 'sprinkle', new THREE.MeshStandardMaterial({ color: pick(SPRINKLE), roughness: 0.4 }), Math.cos(a) * r, 0.012 * Math.max(0, 1 - r / 0.08) * 2, Math.sin(a) * r); o.rotation.set(rand(-0.4, 0.4), rand(0, 6), 0); o.scale.setScalar(1.35); } });
  for (const f of FRUITS) shoot('j-' + f, (g) => { const c = cupModel(true, g); c.liquid.color(FRUIT[f].color); c.liquid.mat.clippingPlanes = []; c.liquid.g.visible = true; c.liquid.top.position.y = 0.33; c.liquid.top.scale.set(0.128, 1, 0.128); c.straw.visible = true; }, 0.24); rt.dispose();
}
const pic = (k) => (PIC[k] ? `<img src="${PIC[k]}" alt="">` : icon(k.startsWith('j-') ? 'crepe' : k));
function refresh() {
  if (!run || run.over) return; slip(); const s = SAY[view.name]; setText($('#hint'), (typeof s === 'object' ? s[G.phase] : s) || ''); const o = front() && front().order, P = G.phase, J = Juice.phase, give = view.name === 'give' && !serving;
  const sw = $('#swBtn'), want = station === 'juice' ? 'crepe' : 'juice', show = station === 'juice' ? !['straw', 'wait', 'loading'].includes(J) && !!(o ? o.crepe : 1) : !!(o && o.juice && !Juice.ready) && !['flip', 'carry', 'pack'].includes(P) && view.name !== 'serve'; sw.hidden = !show; if (show && sw.dataset.k !== want + (o && o.juice)) { sw.dataset.k = want + (o && o.juice); sw.innerHTML = want === 'crepe' ? icon('crepe') : pic('j-' + o.juice); sw.setAttribute('aria-label', want === 'crepe' ? 'クレープ台へ' : 'ジュース台へ'); }
  const u = $('#undoBtn'); u.hidden = !(station === 'crepe' && P === 'top' && M().guide && G.undo.length); const t = $('#tossBtn'); t.hidden = !(station === 'juice' ? ['blend', 'pour'].includes(J) : ['spread', 'cook', 'fold', 'top', 'roll'].includes(P)); for (const [id, on] of [['#tossC', give && !!stand], ['#tossJ', give && !!Juice.ready]]) $(id).hidden = !on;
}
/* the order: the customer's face with a speech bubble of pictures */
function slip() {
  const s = $('#slip'), q = front(); s.hidden = !q; if (!q) { s.dataset.k = ''; return; } const o = q.order, ul = $('#slipItems'), g = M().guide;
  if (s.dataset.k !== String(o.no)) {
    s.dataset.k = String(o.no); ul.textContent = ''; const row = (img, name, a, k, bg, cls) => { const li = el('li', cls); li.dataset.k = k; li.style.setProperty('--bg', bg); li.setAttribute('aria-label', `${name} ${a}`); li.innerHTML = `<i>${img}</i>`; li.append(el('b', '', name), el('em', '', a)); ul.append(li); return li; };
    /* how to bake it is only written when it is special; the juice has a green label */
    if (o.crepe && o.done !== 'normal') row(icon('crepe'), '焼きかた', o.done === 'dark' ? 'こんがり' : 'うすめ', 'done', '#fff', 'sp ' + o.done); for (const e of o.tops) row(pic(e.t), LOOK[e.t][0], TOP[e.t].unit ? e.n + TOP[e.t].unit : TOP[e.t].kind === 'shake' ? 'ぱらぱら' : AMOUNT[e.n], e.t, LOOK[e.t][2], TOP[e.t].unit || e.n === 1 ? '' : e.n > 1 ? 'sp much' : 'sp few'); if (o.juice) row(pic('j-' + o.juice), FRUIT[o.juice].tag, 'ジュース', 'juice', '#eaf6f3', 'cup');
    ul.style.setProperty('--n', ul.children.length); ul.classList.toggle('many', ul.children.length > 4); s.classList.remove('new'); void s.offsetWidth; s.classList.add('new'); measure();
  }
  if (g) { const d = (stand || G.crepe).deco, live = stand || ['top', 'board', 'roll', 'pack'].includes(G.phase); for (const li of ul.children) { const e = o.tops.find((x) => x.t === li.dataset.k); if (e) { const h = live ? have(d, e.t) : 0, unit = TOP[e.t].unit; if (g === 2) { li.style.setProperty('--p', clamp(h / e.n, 0, 1)); li.classList.toggle('ok', unit ? Math.round(h) === e.n : h > e.n * 0.75 && h < e.n * 1.35); li.classList.toggle('over', unit ? h > e.n + M().tol : h > e.n * M().amt[1]); li.classList.toggle('now', live && !stand && G.tool === e.t); } else if (unit) setText(li.querySelector('em'), live && h ? `${Math.round(h)}/${e.n}` : e.n + unit); } else if (g === 2) li.classList.toggle('ok', li.dataset.k === 'juice' ? !!Juice.ready && Juice.ready.fruit === o.juice : !!stand); } }
}
/* name tags in front of the containers, like the ones in the fridge. They only say what is what; in beginner mode the ones on the order light up. */
const Tags = {
  box: $('#tags'), el: {},
  init() { for (const t of TYPES) { const e = this.el[t] = el('span', '', LOOK[t][0]); e.style.setProperty('--k', LOOK[t][1]); this.box.append(e); } },
  update() {
    const on = !!run && !run.over && !paused && view.name === 'top'; if (this.box.hidden === on) this.box.hidden = !on; if (!on) return; const q = front(), easy = M().guide === 2, d = G.crepe.deco;
    for (const t of TYPES) {
      const e = this.el[t], h = bowls[t].userData.home, w = this.w && this.w[t] || 0, [x, y] = project(_gv.set(h[0], h[1], h[2] + 0.205)), X = Math.round(clamp(x - w / 2, 4, view.W - w - 4)), Y = Math.round(y - 9), k = X + ',' + Y, o = easy && q && q.order.tops.find((r) => r.t === t), c = !o ? '' : enough(o) ? 'ok' : 'need';
      if (e.className !== c) e.className = c; if (e._k !== k) { e._k = k; e.style.transform = `translate(${X}px,${Y}px)`; }
    }
    if (!this.w || this.W !== view.W) { this.W = view.W; this.w = {}; for (const t of TYPES) this.w[t] = this.el[t].offsetWidth; }
  },
};
Tags.init(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { Tags.w = null; });
function updateHud() { if (!run) return; setText($('#sales'), yen(run.sales - run.refunds)); setText($('#rating'), run.reviews.length ? rating().toFixed(1) : '−'); }
/* the movement the little hand shows for the step at hand */
const loop = (t, a, b = 0.5) => { const T = a + b, k = t % T; return [Math.min(1, k / a), k > a ? 0 : 1]; };
function helpPath() {
  if (serving || paused || Juice.moving) return ['', null]; const v = view.name, P = G.phase, W = WORK, swipe = (x0, z0, x1, z1, y, dur = 0.75) => (t) => { const [k, on] = loop(t, dur, 0.6), e = easeInOut(k); return [lerp(x0, x1, e), y, lerp(z0, z1, e), on, on ? 1 : 0.0]; }, press = (x, y, z, d = 1.1) => (t) => [x, y, z, t % (d + 0.45) < d], tap = (x, y, z) => (t) => [x, y, z, t % 0.9 < 0.28];
  if (v === 'griddle') { if (P === 'idle') return ['pour', press(0, 0, 0.05)]; if (P === 'spread') return ['spread', (t) => { const k = (t % 3) / 3, a = k * TAU * 3, r = lerp(0.1, 0.72, Math.min(1, k * 1.2)); return [Math.cos(a) * r, 0, Math.sin(a) * r, 1, k > 0.96 ? 0 : 1]; }]; if (P === 'cook' && G.crepe.cook > 0.5) return ['flip', swipe(0, 0.75, 0, -0.55, 0, 0.6)]; if (P === 'fold') return ['fold', swipe(0, -0.75, 0, 0.6, 0, 0.7)]; }
  if (v === 'top') { const t = G.tool, x = W.x, z = W.z, y = W.y + 0.05; if (!t) { const n = nextNeed(); if (n) { const h = bowls[n].userData.home; return ['pick:' + n, tap(h[0], h[1] + 0.1, h[2])]; } const p = Bench.paper.position; return ['paper', tap(p.x, p.y, p.z - 0.12)]; } const K = TOP[t].kind; if (K === 'cut' || K === 'place') { const n = G.crepe.deco.count(t), px = x - 0.45 + (n % 4) * 0.3; return ['top-' + K + ':' + t + n, tap(px, y, z + 0.42)]; } return ['top-' + K + ':' + t, (q) => { const k = (q % 1.8) / 1.8, s = K === 'shake' ? 5 : 3; return [x + lerp(-0.55, 0.55, 0.5 - 0.5 * Math.cos(k * Math.PI * s)), y, z + lerp(0.25, 0.65, k), 1, k > 0.95 ? 0 : 1]; }]; }
  if (v === 'board') { const i = Board.ideal(); return i.length ? ['board:' + i.length, tap(Board.x + i[0], Board.y + 0.1, Board.z + 0.12)] : ['', null]; } if (v === 'roll') return ['roll', swipe(W.x + 0.75, W.z + 0.42, W.x - 0.6, W.z + 0.5, W.y, 0.7)]; if (v === 'give' && canServe()) return ['give', tap(stand && Juice.ready ? 0 : stand ? STAND_AT.x : READY_AT.x, 0.42, BAR_Z)];
  const back = (x, y, z) => { const p = BACK.localToWorld(_gv.set(x, y, z)); return [p.x, p.y, p.z]; }; if (v === 'fridge' && Juice.phase === 'empty' && front() && front().order.juice) { const f = FRUIT[front().order.juice]; return ['cup:' + front().order.juice, tap(...back(FRIDGE.x + f.at[0], FRIDGE.shelf[f.at[1]] + 0.15, FRIDGE.z + 0.4))]; } if (v === 'blend' && Juice.phase === 'blend') return ['blend', press(...back(BL_HOME.x, BL_HOME.y + 0.3, BL_HOME.z + 0.3))]; if (v === 'fill' && Juice.phase === 'pour') return ['fill', press(...back(CUP_HOME.x - 0.1, CUP_HOME.y + 0.25, CUP_HOME.z + 0.2))]; return ['', null];
}
const TOAST = ['#f3e9d4', '#f2dfb0', '#eec987', '#dda257', '#b46f31', '#6e3b1b', '#2c160b'];
let hudT = 0;
function liveUi(dt) {
  const g = M().guide, v = view.name; if (g && v === 'griddle' && G.phase === 'cook') { const q = front(), i = DONE[q && q.order.crepe ? q.order.done : 'normal'].ideal; Dial.show('cook', 1.15, i - 0.11, i + 0.12, TOAST); Dial.set(G.crepe.cook); } else if (g && station === 'juice' && Juice.phase === 'blend') { const c = FRUIT[Juice.fruit].color; Dial.show('blend' + c, 2, 0.85, 1.4, ['#f4e6ea', '#f4e6ea', c, c, '#b9a4ab']); Dial.set(Juice.blend); } else if (g && station === 'juice' && Juice.phase === 'pour') { const c = FRUIT[Juice.fruit].color; Dial.show('fill' + c, 1.2, 0.82, 1, ['#f4e6ea', '#f4e6ea', '#f4e6ea', '#f4e6ea', c, '#c9503c']); Dial.set(Juice.fill); } else Dial.hide();
  const [key, path] = helpPath(); Ghost.update(dt, key, path); const q0 = front(), need = g === 2 && v === 'top' && !G.tool ? nextNeed() : null; for (const t of TYPES) { const r = bowls[t].userData.ring; r.visible = v === 'top' && (G.tool === t || need === t); if (r.visible) r.scale.setScalar(need === t ? 1.02 + Math.sin(clock * 7) * 0.05 : 1); }
  for (const [id, o] of [['#tossC', stand && stand.group], ['#tossJ', Juice.ready && Juice.done]]) { const b = $(id); if (!b.hidden && o) { const [x, y] = project(_gv.set(o.position.x + (id === '#tossC' ? 0.3 : -0.3), BAR_Y + 0.05, BAR_Z + 0.2)); b.style.transform = `translate(${x - 20}px,${y - 6}px)`; } }
  if (view.order > 0) view.order -= dt; hudT += dt; if (hudT < 0.1) return; hudT = 0; const L = Math.max(0, Math.ceil(run.left)); setText($('#timeText'), run.closing ? 'ラスト' : `${Math.floor(L / 60)}:${String(L % 60).padStart(2, '0')}`); const a = clamp(run.left / M().time, 0, 0.9999) * TAU; $('#clockHand').setAttribute('d', `M18 18V3.5A14.5 14.5 0 ${a > Math.PI ? 1 : 0} 1 ${18 + 14.5 * Math.sin(a)} ${18 - 14.5 * Math.cos(a)}Z`); $('#clock').classList.toggle('hurry', run.left < 45);
  const face = (li, q, first) => { if (li.dataset.k !== q.c.kind) { li.dataset.k = q.c.kind; li.innerHTML = `<img src="${FACE[q.c.kind] || ''}" alt="${SPECIES[q.c.kind].name}">`; } const p = 1 - patienceOf(q); li.style.setProperty('--p', p.toFixed(3)); li.style.setProperty('--c', p > 0.5 ? '#2aa28f' : p > 0.25 ? '#f2a51f' : '#e0402b'); li.classList.toggle('mad', p < 0.13); };
  if (q0) face($('#slipFace'), q0); const rest = queue.filter((q) => q !== q0), ol = $('#queue'); while (ol.children.length > rest.length) ol.lastChild.remove(); rest.forEach((q, i) => { let li = ol.children[i]; if (!li) { li = el('li'); ol.append(li); } face(li, q); });
}

/* ======================= opening and closing the shop ======================= */
function clearStage() { tweens.length = 0; for (const k of KINDS) people[k].reset(); for (const q of [...queue, ...leaving]) dropGoods(q); queue.length = leaving.length = 0; for (const c of crepes) { scene.add(c.group); c.reset(); c.group.visible = false; c.out = false; } stand = null; serving = false; view.serve = 0; Juice.reset(true); Board.clear(); ptr.down = false; station = 'crepe'; view.order = 0; nextCrepe(); $('#bubble').hidden = true; bubbleFor = null; $('#floats').textContent = ''; }
function openShop(resume) {
  initAudio(); const s = $('#shopInput').value.trim(), o = $('#ownerInput').value.trim(); shopName = s || 'くるくるクレープ屋'; ownerName = o || 'てんちょう'; store.set('shop', s); store.set('owner', o); store.set('mode', mode); repaintSigns(); clearStage(); run = resume || freshRun(); paused = false; audio.playing = true; audio.bar = 0; audio.round = 0; audio.hurry = 0; audio.next = 0;
  for (const id of ['title', 'result', 'pause']) $('#' + id).hidden = true; for (const id of ['hud', 'queue', 'side']) $('#' + id).hidden = false; $('#queue').textContent = ''; updateHud(); dirty(); refresh(); measure(); toast(`${shopName}、開店！`); sfx.bell(); $('#c').focus && 0;
}
function closing() { run.closing = true; sfx.last(); const f = front(); while (queue.length > (f ? 1 : 0)) { const q = queue.pop(); q.c.setMood('normal'); goHome(q, true); } toast(f ? 'ラストオーダー！ このお客さんで おしまい' : '閉店の 時間です'); }
function finish() {
  run.over = true; audio.playing = false; for (const l in audio.loops) loopVol(l, 0); sfx.fanfare(); const net = run.sales - run.refunds - run.waste, rt = rating(), sc = run.reviews.reduce((a, r) => a + (r.stars - 3) * 130, 0), score = Math.max(0, Math.round((net + run.ok * 260 + sc - (run.wrong + run.gone) * 120) * M().mult)); run.score = score; const place = score > 0 ? Ranking.add({ shop: shopName, owner: ownerName, score, mode, rating: +rt.toFixed(2) }) : 0;
  for (const id of ['hud', 'queue', 'side', 'dial', 'ghost', 'tossC', 'tossJ', 'slip', 'bubble']) $('#' + id).hidden = true; Dial.key = ''; saved = null; showResult(net, rt, score, place);
}
function showResult(net, rt, score, place) {
  const n = run.reviews.length; $('#resMode').textContent = `${M().name}モードの 結果`; $('#resH').textContent = shopName; $('#resOwner').textContent = `店長 ${ownerName}`; $('#resRating').textContent = n ? rt.toFixed(1) : '−'; $('#resStars').innerHTML = starRow(rt); $('#resCount').textContent = `口コミ ${n}件`; $('#resRank').textContent = place ? `${M().name}ランキング ${place}位` : '';
  $('#resBars').innerHTML = [5, 4, 3, 2, 1].map((s) => { const k = run.reviews.filter((r) => r.stars === s).length; return `<div><span>星${s}</span><i><u style="width:${n ? (k / n) * 100 : 0}%"></u></i><output>${k}</output></div>`; }).join('');
  $('#resComment').textContent = pick(REVIEWS.comment[!n ? 'c' : rt >= 4.6 ? 's' : rt >= 4 ? 'a' : rt >= 3.2 ? 'b' : rt >= 2.4 ? 'c' : 'd']);
  $('#resMoney').innerHTML = `<div><dt>総売上</dt><dd>${yen(run.sales)}</dd></div><div class="minus"><dt>赤字：返金</dt><dd>${yen(-run.refunds)}</dd></div><div class="minus"><dt>赤字：すてた材料</dt><dd>${yen(-run.waste)}</dd></div><div class="sum"><dt>手もとに のこったお金</dt><dd>${yen(net)}</dd></div>`;
  $('#resCounts').innerHTML = [['g', run.ok, '注文どおり'], ['r', run.wrong, 'まちがえた'], ['r', run.gone, '怒って 帰った'], ['r', run.wrong + run.gone, 'クレーム']].map(([c, v, t]) => `<li class="${v ? c : ''}"><b>${v}</b>${t}</li>`).join('');
  const R = run.reviews, lo = shuffle(R.filter((r) => r.stars <= 2)), hi = shuffle(R.filter((r) => r.stars > 2)), show = []; while (show.length < 6 && (lo.length || hi.length)) { if (hi.length) show.push(hi.pop()); if (lo.length && show.length < 6) show.push(lo.pop()); } const ul = $('#voices'); ul.textContent = ''; if (!show.length) ul.append(el('li', '', 'まだ 口コミが ありません。'));
  for (const r of show) { const li = el('li', r.stars <= 2 ? 'low' : ''), im = document.createElement('img'), d = el('div'), w = el('div', 'who'); im.src = FACE[r.kind] || ''; im.alt = SPECIES[r.kind] ? SPECIES[r.kind].name : ''; w.innerHTML = `<span class="stars">${starRow(r.stars, 's')}</span>`; w.append(el('span', '', r.who)); d.append(w, el('p', '', r.text)); li.append(im, d); ul.append(li); }
  $('#result').hidden = false; $('#result').scrollTop = 0; const b = $('#resScore'); let t0 = 0; b.textContent = reduceMotion ? score.toLocaleString('ja-JP') : '0'; if (!reduceMotion) tween(1.4, (k) => { b.textContent = Math.round(score * easeOut(k)).toLocaleString('ja-JP'); if (k - t0 > 0.05) { t0 = k; sfx.tally(); } }); $('#againBtn').focus({ preventScroll: true });
}
function toTitle() { clearStage(); run = null; paused = false; audio.playing = false; for (const l in audio.loops) loopVol(l, 0); for (const id of ['hud', 'queue', 'side', 'dial', 'ghost', 'tossC', 'tossJ', 'slip', 'bubble', 'result', 'pause']) $('#' + id).hidden = true; $('#title').hidden = false; Dial.key = ''; Bench.arrange('title'); attract(); measure(); }
function attract() { const k = shuffle([...KINDS]).slice(0, 5), at = [[0.1, -2.42], [-1.3, -2.6], [1.45, -2.65], [-2.6, -2.9], [2.75, -2.95]]; k.forEach((n, i) => { const c = people[n]; c.reset(); c.busy = true; c.dress(); c.group.visible = true; c.group.position.set(at[i][0], 0, at[i][1]); if (i < 2) c.setMood('happy'); }); }
function setPaused(p) { if (!run || run.over) return; paused = p; $('#pause').hidden = !p; audio.playing = !p; for (const l in audio.loops) loopVol(l, 0); ptr.down = false; Juice.holding = false; G.btn = false; if (p) $('#resumeBtn').focus({ preventScroll: true }); }

/* ======================= input ======================= */
const cv = renderer.domElement, live = () => run && !run.over && !paused;
cv.addEventListener('pointerdown', (e) => {
  initAudio(); if (!live() || (ptr.down && e.pointerId !== ptr.id)) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } clientX = e.clientX; clientY = e.clientY; ptr.type = e.pointerType || 'mouse'; ptr.id = e.pointerId; ptr.down = true; ptr.spent = false; ptr.last = null; G.crepe.deco.fresh = false; for (const r in G.crepe.deco.rib) G.crepe.deco.rib[r].lift();
  if (view.name === 'order') { view.order = 0; ptr.spent = true; return; } if (view.name === 'serve') { view.serve = Math.min(view.serve, 0.12); ptr.spent = true; return; }
  if (station === 'juice') {
    if (Juice.phase === 'empty') { const o = hitOf(Juice.hits), f = o && o.userData.fruit; ptr.spent = true; if (f) { if (Juice.ready) toast('さきに わたしてね'); else if (Juice.take(f)) { Ghost.learn('cup'); dirty(); } } } else if (Juice.phase === 'blend' || Juice.phase === 'pour') { Juice.holding = true; Ghost.learn(Juice.phase === 'blend' ? 'blend' : 'fill'); } return;
  }
  if (view.name === 'give') { ptr.spent = true; if (canServe()) { Ghost.learn('give'); serve(); } return; }
  if (G.phase === 'top') {
    const o = nearest(), c = G.crepe, g = c.group.position, k = G.tool && TOP[G.tool].kind; aim(WORK.y + 0.05, ['pipe', 'sauce', 'shake'].includes(k) ? reach() : 0); const x = ptr.x - g.x, z = ptr.z - g.z, on = c.deco.on(x, z);
    if (o && !on) { ptr.spent = true; if (o !== 'paper') { Ghost.learn('pick'); pickTool(o); } else { Ghost.learn('paper'); startRoll(); } } else if (k === 'place' || k === 'cut') { place(x, z); ptr.last = { x, z, t: 0, a: 0, d: 0 }; if (k === 'place') ptr.spent = true; } else if (k) saveUndo(); else if (on) { Bench.nudge = 1; sfx.tick(); }
  }
});
cv.addEventListener('pointermove', (e) => { if (ptr.down && e.pointerId !== ptr.id) return; clientX = e.clientX; clientY = e.clientY; if (!ptr.down) ptr.type = e.pointerType || 'mouse'; if (ptr.type === 'mouse' && live()) { let c = ''; const v = view.name; if (v === 'fridge') c = hitOf(Juice.hits) ? 'pointer' : ''; else if (v === 'top') { const b = nearest(); c = b ? 'pointer' : G.tool ? 'none' : ''; } else if (v === 'board') c = 'none'; else if (['give', 'blend', 'fill'].includes(v)) c = 'pointer'; else if (G.phase === 'cook' || G.phase === 'fold' || G.phase === 'roll') c = 'grab'; cv.style.cursor = c; } });
const up = (e) => { if (e && e.pointerId !== undefined && e.pointerId !== ptr.id) return; if (ptr.down && !ptr.spent && G.phase === 'board' && station === 'crepe' && e && e.type === 'pointerup' && live()) chopAt(); ptr.down = false; ptr.last = null; Juice.holding = false; dirty(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('blur', () => { ptr.down = false; Juice.holding = false; G.btn = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && run && !run.over) setPaused(true); });
function goStation(s) { if (station === s) return; station = s; ptr.down = false; Juice.holding = false; G.btn = false; view.order = 0; sfx.swish(); dirty(); }
/* everything can also be done from a keyboard */
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input')) return; if (e.key === 'Escape') { const o = ['rank', 'how'].find((i) => !$('#' + i).hidden); if (o) $('#' + o).hidden = true; else if (run) setPaused(!paused); return; } if (!live() || e.ctrlKey || e.metaKey || e.altKey) return; const k = String(e.key).toLowerCase(), i = KEYS.indexOf(k), onBtn = e.target.closest && e.target.closest('button'), P = G.phase;
  if (k === '1' || k === 'arrowleft') goStation('crepe'); else if (k === '2' || k === 'arrowright') goStation('juice'); else if (k === ' ' && !onBtn) { e.preventDefault(); if (e.repeat) return; if (station === 'juice') Juice.holding = true; else if (view.name === 'give') serve(); else if (P === 'idle') G.btn = true; else if (P === 'spread' && mode === 'easy') G.btn = 'auto'; else if (P === 'cook') peel([0, -1]); else if (P === 'fold') commitFold(); else if (P === 'top') startRoll(); else if (P === 'roll') commitRoll(); } else if (k === 'enter' && !onBtn) serve(); else if (i >= 0 && (P === 'top' || P === 'board') && station === 'crepe') pickTool(TYPES[i]);
});
addEventListener('keyup', (e) => { if (e.key === ' ') { Juice.holding = false; G.btn = false; } });
$('#swBtn').onclick = () => goStation(station === 'juice' ? 'crepe' : 'juice'); $('#undoBtn').onclick = undo; 
/* the bin wants two taps: the first one only makes it red */
for (const [id, what] of [['#tossBtn', () => (station === 'juice' ? 'blender' : 'crepe')], ['#tossC', () => 'stand'], ['#tossJ', () => 'juice']]) { const b = $(id); let t = 0; const off = () => { clearTimeout(t); t = 0; b.classList.remove('armed'); }; b.onclick = () => { if (t) { off(); throwAway(what()); } else { b.classList.add('armed'); sfx.tick(); t = setTimeout(off, 2200); } }; }
$('#pauseBtn').onclick = () => setPaused(true); $('#resumeBtn').onclick = () => { setPaused(false); initAudio(); }; $('#quitBtn').onclick = toTitle; $('#againBtn').onclick = () => openShop(); $('#homeBtn').onclick = toTitle; $('#rankBtn').onclick = $('#resRankBtn').onclick = () => Ranking.open(); $('#howBtn').onclick = () => { $('#how').hidden = false; $('#how .btn').focus({ preventScroll: true }); };
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => { $('#' + b.dataset.close).hidden = true; };
for (const [id, key, label] of [['musicBtn', 'music', '音楽'], ['fxBtn', 'fx', '効果音']]) { const b = $('#' + id), show = () => { b.setAttribute('aria-pressed', String(audio[key])); b.setAttribute('aria-label', label + (audio[key] ? 'を 消す' : 'を 出す')); }; b.onclick = () => { audio[key] = !audio[key]; store.set(key, audio[key]); initAudio(); if (audio.ctx) (key === 'music' ? audio.mus : audio.sfx).gain.setTargetAtTime(audio[key] ? VOL[key] : 0, audio.ctx.currentTime, 0.05); show(); }; show(); }
for (const k in MODES) { const l = el('label'), i = document.createElement('input'); i.type = 'radio'; i.name = 'mode'; i.value = k; i.id = 'mode-' + k; i.checked = k === mode; i.onchange = () => { mode = k; }; l.append(i, el('b', '', MODES[k].name), el('span', '', MODES[k].sub)); $('#modes').append(l); }
$('#startForm').addEventListener('submit', (e) => { e.preventDefault(); if ($('#startBtn').disabled) return; const r = saved; saved = null; $('#startBtn').textContent = '開店する'; openShop(r); });

/* ======================= steam ======================= */
const steamTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const steam = Array.from({ length: 30 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.userData = { life: 0, max: 1, vx: 0, vz: 0 }; scene.add(s); return s; });
/* a burst of steam when the crepe slaps down on its other side */
function puff(n) { for (const s of steam) { if (s.visible || n-- <= 0) continue; const a = Math.random() * TAU; s.position.set(Math.cos(a) * 0.86, 0.04, Math.sin(a) * 0.86); Object.assign(s.userData, { life: 0, max: rand(0.5, 0.9), vx: Math.cos(a) * 0.5, vz: Math.sin(a) * 0.5, a: 0.34 }); s.material.color.setScalar(1); s.visible = true; } }
function updateSteam(dt) {
  const k = G.crepe.cook, hot = ['spread', 'cook', 'fold'].includes(G.phase) && k > 0.08; if (hot && Math.random() < (2.5 + k * 13) * dt) { const s = steam.find((q) => !q.visible); if (s) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.85; s.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r); Object.assign(s.userData, { life: 0, max: rand(1, 1.8), vx: rand(-0.08, 0.08), vz: rand(-0.08, 0.08), a: k > 0.86 ? 0.5 : 0.26 }); s.material.color.setScalar(k > 0.86 ? clamp(1.25 - k * 0.9, 0.18, 1) : 1); s.visible = true; } }
  for (const s of steam) { if (!s.visible) continue; const u = s.userData; u.life += dt; const q = u.life / u.max; if (q >= 1) { s.visible = false; continue; } s.position.x += u.vx * dt; s.position.z += u.vz * dt; s.position.y += dt * 0.5; s.scale.setScalar(0.18 + q * 0.5); s.material.opacity = Math.sin(q * Math.PI) * u.a; }
}

/* ======================= main loop ======================= */
const _b = new THREE.Vector3();
function tick(dt) {
  clock += dt; const live = run && !run.over && !paused; if (!paused) updateTweens(dt);
  if (live) { if (!run.closing) { run.left -= dt; audio.hurry = run.left < 45; if (run.left <= 0) { run.left = 0; closing(); } } else if (!queue.length && !serving && !leaving.length) { finish(); } if (!run.over) { updateQueue(dt); updateGriddle(dt); Juice.update(dt, M()); loopVol('motor', Juice.spin > 0.05 ? 0.075 * Juice.spin : 0); loopVol('whirr', Juice.spin > 0.05 ? 0.1 * Juice.spin : 0); if (Juice.stream.visible) loopVol('pour', 0.15); if (view.serve > 0) view.serve -= dt; } }
  else if (!paused) { for (const n in Tools) if (Tools[n].isGroup) Tools[n].visible = false; Tools.stream.visible = false; Bench.pourRing.visible = Bench.spreadRing.visible = false; Juice.update(dt, M()); }
  if (!paused) { updateSteam(dt); const look = { x: clamp(camera.position.x, -1, 1) }; for (const k of KINDS) people[k].update(dt, look); for (const t of TYPES) { const b = bowls[t], u = b.userData; if (u.lift > 0) { u.lift = Math.max(0, u.lift - dt * 3); b.position.y = u.home[1] + Math.sin(u.lift * Math.PI) * 0.1; } } }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('#toast').classList.remove('show'); } if (bubbleT > 0) { bubbleT -= dt; if (bubbleT <= 0) { $('#bubble').hidden = true; bubbleFor = null; } }
  if (run && !run.over) { if (isDirty) { isDirty = false; refresh(); } liveUi(dt); }
}
function draw(dt) {
  updateCamera(dt); if (view.W < 2) return; const b = $('#bubble'); if (bubbleFor && !b.hidden) { const [x, y] = project(bubbleFor.headWorld(_b, 0.66)), w = b.offsetWidth, h = b.offsetHeight, ok = ['shop', 'serve', 'order', 'give'].includes(view.name); b.style.visibility = ok ? '' : 'hidden'; b.style.transform = `translate(${clamp(x - w / 2, 8, view.W - w - 8)}px,${clamp(y - h - 12, view.top, view.H - h)}px)`; } Tags.update(); renderer.render(scene, camera);
}
/* if this device cannot keep up, draw a little less: first fewer pixels, then thinner fur, then no moving shadows */
const load = { n: 0, t: 0, step: 0, bad: 0 };
function watchSpeed(raw) {
  if (raw > 0.25 || document.hidden || !run || run.over || paused) { load.n = load.t = 0; return; } load.t += raw; if (++load.n < 90) return; const avg = load.t / load.n; load.n = load.t = 0; if (avg < 1 / 22 || load.step > 3) { load.bad = 0; return; } if (++load.bad < 2) return; load.bad = 0; const s = load.step++, p = renderer.getPixelRatio();
  if (s === 0) renderer.setPixelRatio(Math.min(p, 1.5)); else if (s === 1) thinFur(5); else if (s === 2) renderer.setPixelRatio(Math.min(p, 1)); else sun.castShadow = false; resize();
}
let last = 0; function frame(now) { requestAnimationFrame(frame); watchSpeed((now - last) / 1000); const dt = clamp((now - last) / 1000, 0, 0.05); last = now; tick(dt); draw(dt); }

/* read-only status for testing tools */
Object.defineProperty(window, 'crepeStatus', { get: () => ({ view: view.name, station, phase: G.phase, tool: G.tool, cook: +G.crepe.cook.toFixed(3), poured: +G.crepe.poured.toFixed(2), tears: G.crepe.tears, metrics: G.crepe.metrics, amount: G.crepe.deco.amount, stand: !!stand, juice: { phase: Juice.phase, blend: +Juice.blend.toFixed(2), fill: +Juice.fill.toFixed(2), ready: Juice.ready }, order: front() && front().order, queue: queue.map((q) => q.c.kind + ':' + patienceOf(q).toFixed(2)), run: run && Object.assign({}, run, { reviews: run.reviews.length }), calls: renderer.info.render.calls, tris: renderer.info.render.triangles }) });

let saved = null;
function boot(data) {
  data = data || {}; $('#shopInput').value = data.shop !== undefined ? data.shop : store.get('shop', ''); $('#ownerInput').value = data.owner !== undefined ? data.owner : store.get('owner', ''); if (MODES[data.mode]) { mode = data.mode; const r = $('#mode-' + mode); if (r) r.checked = true; }
  if (data.run && data.run.left > 5 && Array.isArray(data.run.reviews)) { saved = Object.assign(freshRun(), data.run); saved.nextIn = 1; $('#startBtn').textContent = 'つづきから 開店'; }
  Juice.init(); Juice.changed = dirty; Juice.turn = () => goStation('crepe'); Juice.reset(true); clearStage(); attract(); $('#startBtn').disabled = true; resize(); requestAnimationFrame((t) => { last = t; frame(t); });
  const t0 = performance.now(), go = () => { const p = loading.total ? loading.done / loading.total : 1; showLoad(0.8 + p * 0.2); if (p < 1 && performance.now() - t0 < 30000) { setTimeout(go, 120); return; } makePortraits(); paintStraw(); makePictures(); try { rehearse(); } catch (e) { /* only a warm-up */ } $('#loading').hidden = true; $('#startBtn').disabled = false; measure(); }; go(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { repaintSigns(); measure(); }); Promise.all(['40px "Mochiy Pop One"', '700 20px "Zen Maru Gothic"'].map((f) => document.fonts.load(f, 'クレープ屋くるチョコ'))).then(repaintSigns).catch(() => {}); Ranking.connect();
}
const hot = window.claude && window.claude.hot;
try { if (hot && hot.snapshot) hot.snapshot(() => ({ shop: $('#shopInput').value, owner: $('#ownerInput').value, mode, run: run && !run.over ? Object.assign({}, run) : saved })); } catch (e) { /* not on claude.ai */ }
if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
