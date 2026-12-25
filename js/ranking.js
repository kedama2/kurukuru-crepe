/* Ranking: always kept in this browser. On claude.ai the owner's records are also saved with the page; other visitors can read them there but not add to them,
   so the note goes by whether a record of this player has really been saved. */
const Ranking = {
  rows: store.get('ranking', []), db: null, saved: store.get('ranksaved', false), last: null, filter: 'all',
  clean(d) { if (!d || typeof d !== 'object' || !d.id) return null; return { id: String(d.id).slice(0, 40), shop: String(d.shop || '').slice(0, 20), owner: String(d.owner || '').slice(0, 20), score: Math.round(Number(d.score)) || 0, mode: MODES[d.mode] ? d.mode : 'easy', rating: Number(d.rating) || 0, at: Number(d.at) || 0, sent: !!d.sent }; },
  merge(list) { const m = new Map(this.rows.map((r) => [r.id, r])); for (const q of list) { const r = this.clean(q); if (r) m.set(r.id, Object.assign(r, { sent: q.sent || (m.get(r.id) || {}).sent || false })); } this.rows = [...m.values()].sort((a, b) => b.score - a.score).slice(0, 200); store.set('ranking', this.rows); },
  add(r) { const row = Object.assign({ id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), at: Date.now() }, r); this.last = row.id; this.merge([row]); this.push(); return this.rows.filter((q) => q.mode === row.mode).findIndex((q) => q.id === row.id) + 1; },
  async push() { if (!this.db || this.busy) return; this.busy = true; try { for (const r of this.rows.filter((q) => !q.sent)) { const { sent, ...body } = r; await this.db.doc('ranking/' + r.id).set(body); r.sent = true; this.keep(true); } } catch (e) { this.keep(false); } store.set('ranking', this.rows); this.busy = false; this.draw(); },
  keep(v) { this.saved = v; store.set('ranksaved', v); },
  async connect() {
    try { const c = window.claude; if (!c || !c.use) return; const db = await c.use('db'); if (!db) return; this.db = db;
      db.collection('ranking').orderBy('score', 'desc').limit(200).onSnapshot((s) => { this.merge(s.docs.map((d) => Object.assign({}, d.data(), { id: d.id, sent: true }))); if (!s.metadata.fromCache && !this.synced) { this.synced = true; this.push(); } this.draw(); }, () => { this.db = null; this.draw(); });
    } catch (e) { this.db = null; }
  },
  open() { this.filter = 'all'; this.draw(); $('#rank').hidden = false; $('#rank .btn').focus({ preventScroll: true }); },
  draw() {
    if (!$('#rankModes').children.length) for (const [k, n] of [['all', 'すべて'], ...Object.keys(MODES).map((m) => [m, MODES[m].name])]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.m = k; b.onclick = () => { this.filter = k; this.draw(); }; $('#rankModes').append(b); }
    for (const b of $('#rankModes').children) b.setAttribute('aria-pressed', String(b.dataset.m === this.filter));
    const list = this.rows.filter((r) => this.filter === 'all' || r.mode === this.filter).slice(0, 50), ol = $('#rankList'); ol.textContent = '';
    if (!list.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = 'まだ 記録が ありません。さいしょの お店に なろう！'; ol.append(li); }
    for (const r of list) { const li = document.createElement('li'); if (r.id === this.last) li.className = 'me'; const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'), t = document.createElement('strong'); b.textContent = r.shop; s.textContent = `店長 ${r.owner}・${MODES[r.mode].name}・★${r.rating.toFixed(1)}`; t.textContent = r.score.toLocaleString('ja-JP'); d.append(b, s); li.append(d, t); ol.append(li); }
    $('#rankNote').textContent = this.saved && this.db ? 'あなたの 記録は、このページに 保存されています。' : 'あなたの 記録は、いま使っている ブラウザに 保存されています。';
  },
};
