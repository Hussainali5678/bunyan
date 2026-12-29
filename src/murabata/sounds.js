/** أصوات الطبيعة: كلها مولّدة بالبرمجة، بلا تسجيلات. */
export const NATURE = (() => {
  const rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
  // ضجيج لا يُسمع موضع تكراره: تُمزج نهايته ببدايته
  const loop = (sr, sec, gen) => { const n = sr * sec | 0, f = sr * 1.5 | 0, o = new Float32Array(n), g = gen(); for (let i = 0; i < sr; i++) g(); const a = new Float32Array(n + f); for (let i = 0; i < a.length; i++) a[i] = g(); for (let i = 0; i < n; i++) o[i] = a[i]; for (let i = 0; i < f; i++) { const t = i / f * Math.PI / 2; o[i] = a[i] * Math.sin(t) + a[n + i] * Math.cos(t); } return o; };
  const brown = () => { let l = 0; return () => (l = (l + .02 * (Math.random() * 2 - 1)) / 1.02) * 3.5; };
  const pink = () => { let a = 0, b = 0, c = 0; return () => { const w = Math.random() * 2 - 1; a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; c = .57 * c + w * 1.0526913; return (a + b + c + w * .1848) * .16; }; };
  const air = () => { const a = brown(), b = pink(); return () => a() * .45 + b() * .6; };
  // نغمة قصيرة تُكتب دائرياً، فلا تنقطع عند آخر المقطع
  const drop = (o, sr, at, f0, f1, len, v) => { const n = len * sr | 0, s = at * sr | 0; let p = 0; for (let i = 0; i < n; i++) { const t = i / n; p += TAU * (f0 + (f1 - f0) * t) / sr; o[(s + i) % o.length] += Math.sin(p) * v * Math.min(1, i / (sr * .0015)) * Math.exp(-5 * t) * (1 - t); } };
  const MK = {
    air: sr => [loop(sr, 13, air), loop(sr, 13, air)],
    water: sr => { const c = [loop(sr, 11, pink), loop(sr, 11, pink)].map(x => x.map(v => v * .09)); for (let i = 0; i < 380; i++) { const f = rnd(380, 1500), at = rnd(0, 11), v = rnd(.05, .3) * (600 / (f + 250)), l = rnd(.03, .11), p = rnd(.25, .75); drop(c[0], sr, at, f, f * rnd(1.1, 1.6), l, v * (1 - p) * 2); drop(c[1], sr, at + .0004, f, f * rnd(1.1, 1.6), l, v * p * 2); } return c; },
    rain: sr => { const c = [loop(sr, 12, pink), loop(sr, 12, pink)].map(x => x.map(v => v * .22)); for (let i = 0; i < 800; i++) { const f = rnd(900, 3600), at = rnd(0, 12), v = rnd(.03, 1) ** 3 * .32 + .015, l = rnd(.01, .035), p = Math.random(); drop(c[0], sr, at, f, f * .8, l, v * (1 - p) * 2); drop(c[1], sr, at, f, f * .8, l, v * p * 2); } return c; },
    cricket: sr => { const c = [new Float32Array(sr * 17 | 0), new Float32Array(sr * 17 | 0)]; for (const [f, gap, p, v] of [[3900, 1.15, .22, .5], [4350, 1.62, .8, .3]]) for (let t = rnd(0, .5); t < 16.4; t += gap * rnd(.92, 1.2)) { if (Math.random() < .14) { t += 1.2; continue; } for (let k = 0; k < 3; k++) { const s = (t + k * .052) * sr | 0, n = sr * .034 | 0; for (let i = 0; i < n; i++) { const x = Math.sin(TAU * f * i / sr) * Math.sin(Math.PI * i / n) ** 2 * v * [.6, .85, 1][k], j = (s + i) % c[0].length; c[0][j] += x * (1 - p); c[1][j] += x * p; } } } return c; },
    bird: sr => { const o = new Float32Array(sr * 2.6 | 0), k = Math.random() * 3 | 0, b = rnd(2300, 3300); let t = .02; for (let m = 0, M = 2 + Math.random() * 4 | 0; m < M; m++) { const len = [rnd(.09, .16), rnd(.2, .32), rnd(.05, .08)][k], n = len * sr | 0, s = t * sr | 0, f0 = b * rnd(.92, 1.1), sw = [rnd(300, 800), -rnd(250, 700), rnd(-300, 500)][k]; let p = 0; for (let i = 0; i < n && s + i < o.length; i++) { const u = i / n; p += TAU * (f0 + sw * Math.sin(Math.PI * u) + (k === 1 ? 60 * Math.sin(TAU * 28 * i / sr) : 0)) / sr; o[s + i] += Math.sin(p) * Math.sin(Math.PI * u) ** 1.5 * .5; } t += len + [rnd(.07, .15), rnd(.12, .25), rnd(.03, .06)][k]; }
      for (const [d, g] of [[.11, .32], [.19, .22], [.31, .13]]) for (let i = o.length - 1, q = d * sr | 0; i >= q; i--) o[i] += o[i - q] * g; return [o]; }
  };
  // الطبقة: [الصوت، القوة، [نوع المرشح، التردد]، مدى التموّج، سرعته]
  const SC = {
    dawn: [['air', .3, ['lowpass', 900], .4, .06], ['water', .16, ['lowpass', 2200], .2, .05], ['bird', .07]],
    day: [['water', .8, ['lowpass', 3000], .15, .07], ['air', .12, ['lowpass', 700], .4, .05]],
    night: [['air', .3, ['lowpass', 750], .45, .045], ['cricket', .035, ['lowpass', 5200], .3, .03]],
    mercy: [['rain', .75, ['lowpass', 4600], .18, .05], ['air', .14, ['lowpass', 600], .4, .04]],
    war: [['air', .42, ['lowpass', 620], .5, .08]]
  };
  return (ctx, out = ctx.destination) => {
    const bufs = {}, lim = ctx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(out);
    const low = ctx.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 110; low.connect(lim); // سماعات الهاتف لا تُخرج ما دونه
    const buf = k => { const c = MK[k](ctx.sampleRate), b = ctx.createBuffer(c.length, c[0].length, ctx.sampleRate); c.forEach((x, i) => b.getChannelData(i).set(x)); return b; };
    let cur = null, name = null;
    const bird = (s, at) => { const b = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner?.(); b.buffer = buf('bird'); g.gain.value = s.v * rnd(.35, 1); b.connect(g); if (p) { p.pan.value = rnd(-.7, .7); g.connect(p).connect(s.g); } else g.connect(s.g); b.start(at); };
    const stop = (s, sec) => { clearTimeout(s.t); s.dead = 1; s.g.gain.cancelScheduledValues(ctx.currentTime); s.g.gain.setTargetAtTime(0, ctx.currentTime, sec / 4); s.n.forEach(x => x.stop(ctx.currentTime + sec + .3)); setTimeout(() => s.g.disconnect(), sec * 1000 + 800); };
    const play = (k, sec = 3) => {
      if (k === name) return; name = k; if (cur) { stop(cur, 1.8); cur = null; } if (!k) return;
      const s = { g: ctx.createGain(), n: [], v: 0 }, t = ctx.currentTime; s.g.gain.value = 0; s.g.gain.setTargetAtTime(1, t, sec / 3); s.g.connect(low);
      for (const [n, v, fl, dep, sp] of SC[k]) {
        if (n === 'bird') { s.v = v; if (ctx.startRendering) for (let x = 1; x < 12; x += rnd(2.5, 5)) bird(s, x); else { const nx = () => { if (s.dead) return; if (ctx.state === 'running') bird(s, ctx.currentTime + .05); s.t = setTimeout(nx, rnd(3500, 11000)); }; s.t = setTimeout(nx, 1800); } continue; }
        const b = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), o = ctx.createOscillator(), d = ctx.createGain();
        b.buffer = bufs[n] ??= buf(n); b.loop = true; f.type = fl[0]; f.frequency.value = fl[1]; g.gain.value = v; o.frequency.value = sp; d.gain.value = v * dep;
        b.connect(f).connect(g).connect(s.g); o.connect(d).connect(g.gain); b.start(t, rnd(0, 9)); o.start(t); s.n.push(b, o);
      } cur = s;
    };
    return { play, get name() { return name; } };
  };
})();
