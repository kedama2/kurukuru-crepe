/* Original cafe waltz and sound effects, all played live by the browser (no sound files). */
const audio = { ctx: null, music: store.get('music', true), fx: store.get('fx', true), loops: {}, hurry: 0, bar: 0, next: 0, round: 0, playing: false };
const VOL = { music: 0.95, fx: 0.72 };
function initAudio() {
  if (audio.ctx) { if (audio.ctx.state === 'suspended' && !document.hidden) audio.ctx.resume().catch(() => {}); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = (audio.ctx = new AC());
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(c.destination);
    audio.mus = c.createGain(); audio.mus.gain.value = audio.music ? VOL.music : 0; audio.sfx = c.createGain(); audio.sfx.gain.value = audio.fx ? VOL.fx : 0;
    /* a small room so the music sounds like it plays inside the shop */
    const len = c.sampleRate * 1.3, ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    const rv = c.createConvolver(); rv.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.2; audio.mus.connect(comp); audio.mus.connect(rv); rv.connect(wet); wet.connect(comp); audio.sfx.connect(comp);
    const n = c.sampleRate * 2, nb = (audio.noise = c.createBuffer(1, n, c.sampleRate)), d = nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const cb = c.createBuffer(1, n, c.sampleRate), e = cb.getChannelData(0); for (let i = 0; i < n; i++) e[i] = (Math.random() * 2 - 1) * (Math.random() < 0.02 ? 1 : 0.3);
    const loop = (name, buf, type, f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(audio.sfx); s.start(); audio.loops[name] = { g: g.gain, f: b.frequency }; };
    loop('sizzle', cb, 'highpass', 2400, 0.7); loop('pour', nb, 'bandpass', 620, 1.4); loop('squeeze', nb, 'bandpass', 1500, 0.8); loop('whirr', nb, 'bandpass', 900, 1.2);
    const o = c.createOscillator(), o2 = c.createOscillator(), mf = c.createBiquadFilter(), mg = c.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 118; o2.frequency.value = 237; mf.type = 'lowpass'; mf.frequency.value = 900; mg.gain.value = 0; o.connect(mf); o2.connect(mf); mf.connect(mg); mg.connect(audio.sfx); o.start(); o2.start(); audio.loops.motor = { g: mg.gain, f: o.frequency, f2: o2.frequency };
    setInterval(schedule, 90);
  } catch (e) { audio.ctx = null; }
}
function loopVol(name, v) { const l = audio.loops[name]; if (l && l.v !== v) { l.v = v; l.g.setTargetAtTime(v, audio.ctx.currentTime, 0.07); } }
document.addEventListener('visibilitychange', () => { if (!audio.ctx) return; if (document.hidden) audio.ctx.suspend().catch(() => {}); else { audio.next = 0; audio.ctx.resume().catch(() => {}); } });

/* ---------- the tune: 32 bars of 3/4. Notes are [semitone from C5, length in eighths]; null = rest */
const R_ = null, A1 = [[[4, 2], [7, 2], [12, 2]], [[11, 3], [9, 1], [4, 2]], [[5, 2], [9, 2], [12, 2]], [[11, 4], [7, 2]], [[4, 2], [7, 2], [16, 2]], [[14, 3], [11, 1], [8, 2]]];
const TUNE = [...A1, [[9, 1], [11, 1], [12, 2], [11, 2]], [[12, 4], [R_, 1], [7, 1]], ...A1, [[14, 2], [11, 2], [7, 2]], [[12, 5], [R_, 1]],
  [[9, 3], [12, 1], [17, 2]], [[8, 3], [12, 1], [17, 2]], [[7, 2], [16, 2], [12, 2]], [[13, 3], [9, 1], [7, 2]], [[5, 2], [9, 2], [14, 2]], [[6, 2], [9, 2], [14, 2]], [[11, 1], [12, 1], [11, 1], [9, 1], [7, 1], [5, 1]], [[14, 4], [7, 2]],
  ...A1, [[14, 1], [16, 1], [14, 1], [11, 1], [9, 1], [7, 1]], [[12, 5], [R_, 1]]];
const CH = { C: [0, [4, 7, 12]], Am: [-3, [4, 9, 12]], F: [5, [5, 9, 12]], G: [-5, [5, 7, 11]], E: [-8, [4, 8, 11]], Dm: [2, [5, 9, 14]], D: [2, [6, 9, 12]], Fm: [5, [5, 8, 12]], A: [-3, [4, 7, 13]], Cm: [0, [3, 7, 12]] };
const CHORDS = ['C', 'Am', 'F', 'G', 'C', 'E', 'Dm', 'C', 'C', 'Am', 'F', 'G', 'C', 'E', 'G', 'C', 'F', 'Fm', 'C', 'A', 'Dm', 'D', 'G', 'G', 'C', 'Am', 'F', 'G', 'C', 'E', 'G', 'C'];
const hz = (s, oct = 0) => 523.25 * Math.pow(2, s / 12 + oct);
function voice(f, t, dur, type, vol, o = {}) {
  const c = audio.ctx, g = c.createGain(), lp = c.createBiquadFilter(), a = o.a || 0.008; lp.type = 'lowpass'; lp.frequency.value = o.lp || 5000; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a);
  if (o.pluck) g.gain.exponentialRampToValueAtTime(0.0001, t + dur); else { g.gain.setValueAtTime(vol, t + Math.max(a, dur - 0.05)); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.03); } lp.connect(g); g.connect(o.out || audio.mus);
  for (const d of o.det || [0]) { const q = c.createOscillator(); q.type = type; q.frequency.setValueAtTime(f, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + dur); q.detune.value = d; q.connect(lp); q.start(t); q.stop(t + dur + 0.06); }
}
function schedule() {
  const c = audio.ctx; if (!c || !audio.playing || !audio.music || c.state !== 'running') { audio.next = 0; return; } if (!audio.next || audio.next < c.currentTime) audio.next = c.currentTime + 0.06;
  while (audio.next < c.currentTime + 0.35) {
    const beat = 60 / (audio.hurry ? 212 : 172), e = beat / 2, t = audio.next, b = audio.bar % 32, r = audio.round % 3, ch = CH[CHORDS[b]]; let q = t;
    for (const [n, l] of TUNE[b]) { if (n !== R_) { const d = l * e; if (r === 1) { voice(hz(n, 1), q, 0.9, 'sine', 0.13, { pluck: 1 }); voice(hz(n, 2), q, 0.35, 'sine', 0.045, { pluck: 1 }); } else { voice(hz(n, r === 2 ? -1 : 0), q, d * 0.94, 'sawtooth', 0.046, { det: [-7, 7], lp: r === 2 ? 1500 : 2300, a: 0.03 }); voice(hz(n, r === 2 ? 0 : -1), q, d * 0.94, 'square', 0.014, { lp: 1200, a: 0.03 }); } } q += l * e; }
    voice(hz(ch[0] + (b % 2 && CHORDS[b] === CHORDS[(b + 31) % 32] ? -5 : 0), -3), t, beat * 1.5, 'triangle', 0.24, { pluck: 1, lp: 700 });
    for (const k of [1, 2]) for (const n of ch[1]) voice(hz(n, -1), t + beat * k, beat * 0.42, 'triangle', 0.05, { pluck: 1, lp: 2400 });
    if (r !== 1 && b % 4 === 3) for (let i = 0; i < 3; i++) voice(hz(ch[1][i], 1), t + beat * (1 + i * 0.5), 0.6, 'sine', 0.05, { pluck: 1 });
    const br = (tt, v) => { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = audio.noise; f.type = 'highpass'; f.frequency.value = 6500; g.gain.setValueAtTime(v, tt); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.06); s.connect(f); f.connect(g); g.connect(audio.mus); s.start(tt, Math.random()); s.stop(tt + 0.08); }; br(t + beat, 0.035); br(t + beat * 2, 0.03);
    audio.next += beat * 3; audio.bar++; if (audio.bar % 32 === 0) audio.round++;
  }
}

/* ---------- effects */
const fxT = (d = 0) => audio.ctx.currentTime + d;
function tone(f, dur, type, vol, delay = 0, o = {}) { if (audio.ctx && audio.fx) voice(f, fxT(delay), dur, type, vol, Object.assign({ pluck: 1, out: audio.sfx }, o)); }
function burst(dur, type, f0, f1, vol, delay = 0, q = 1) { const c = audio.ctx; if (!c || !audio.fx) return; const t = fxT(delay), s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = audio.noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(audio.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
const sfx = {
  pop: () => { const f = rand(560, 720); tone(f, 0.1, 'triangle', 0.22); tone(f * 1.5, 0.08, 'sine', 0.1, 0.03); }, tick: () => tone(1200, 0.05, 'sine', 0.12), plop: () => tone(420, 0.16, 'sine', 0.3, 0, { to: 130 }),
  ding: () => { for (const [f, v] of [[2349, 0.13], [4710, 0.05], [6900, 0.02]]) tone(f, 0.9, 'sine', v); }, fridge: () => { burst(0.09, 'lowpass', 900, 300, 0.4); burst(0.35, 'highpass', 2600, 5200, 0.05, 0.05); tone(120, 0.1, 'sine', 0.2, 0.01, { to: 80 }); },
  ok: () => { tone(660, 0.14, 'triangle', 0.2); tone(990, 0.2, 'triangle', 0.17, 0.08); }, meh: () => { tone(330, 0.18, 'triangle', 0.2); tone(262, 0.26, 'triangle', 0.18, 0.1); },
  chop: () => { burst(0.05, 'highpass', 2600, 1800, 0.45); tone(170, 0.09, 'sine', 0.42, 0.012, { to: 90 }); }, rip: () => { for (let i = 0; i < 5; i++) burst(0.05, 'bandpass', 1500 + i * 420, 1100 + i * 300, 0.5, i * 0.032, 1.6); }, shake: () => burst(0.045, 'highpass', 5200, 7000, 0.2),
  land: () => { burst(0.09, 'lowpass', 700, 260, 0.5); burst(0.7, 'highpass', 3200, 6400, 0.2, 0.03); }, pat: () => burst(0.08, 'lowpass', 520, 200, 0.4),
  swish: () => burst(0.26, 'bandpass', 500, 2400, 0.22), paper: () => { for (let i = 0; i < 4; i++) burst(0.06, 'highpass', 2600, 4200, 0.15, i * 0.05 + rand(0, 0.02)); }, bell: () => { for (const [f, v, d] of [[1568, 0.11, 0], [2093, 0.09, 0.11]]) { tone(f, 0.8, 'sine', v, d); tone(f * 2.76, 0.4, 'sine', v * 0.3, d); } },
  cash: () => { tone(1319, 0.1, 'square', 0.045); tone(1760, 0.34, 'square', 0.045, 0.08); burst(0.12, 'highpass', 5000, 8000, 0.13, 0.02); }, stars: (n) => [523, 659, 784, 1047, 1319].slice(0, n).forEach((f, i) => tone(f, 0.32, 'sine', 0.17, 0.25 + i * 0.09)), bad: () => { tone(233, 0.3, 'sawtooth', 0.1, 0, { lp: 900, to: 196 }); tone(185, 0.5, 'sawtooth', 0.11, 0.26, { lp: 800, to: 139 }); },
  stomp: () => { for (let i = 0; i < 3; i++) tone(95, 0.14, 'sine', 0.42, i * 0.18, { to: 50 }); }, last: () => { for (let i = 0; i < 3; i++) { tone(880, 0.16, 'triangle', 0.18, i * 0.2); } }, fanfare: () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i === 6 ? 0.9 : 0.22, 'triangle', 0.18, i * 0.13)); }, tally: () => tone(1050, 0.05, 'square', 0.04),
};
