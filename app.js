// formano.ai interactions
if (window.top !== window.self) { window.top.location = window.location.href; }
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  document.querySelectorAll('#modKey, .modk').forEach(k => k.textContent = isMac ? '⌘' : 'Ctrl');

  /* ---------- first-arrival intro: the F flies in and builds itself, becomes the agent, glances around, then the site opens ---------- */
  function playIntro(done) {
    if (window.__introOverride) return window.__introOverride(done);   // motion-lab experiments only
    if (window.formanoIntro) return window.formanoIntro(done);           // the live intro (intro.js)
    const root = document.documentElement, el = document.getElementById('loader');
    if (!el) { root.classList.remove('intro'); return done(); }
    const P = { stem: [31, 39, 16, 58, 0], tab: [47, 57, 28, 14, 7], arm: [31, 23, 58, 16, 8], eye: [63, 23, 26, 16, 8] };   // x y w h cut
    const VIS = { stem: [-7, 5, 4.5, 32 / 58, 16, '#EEF0F5'], tab: [-18, -8, 62 / 28, 22 / 14, 11, '#0B0D14'],
                  arm: [13.5, 31.5, 7 / 58, 11 / 16, 3.5, '#6F8CFF'], eye: [5.5, 31.5, 7 / 26, 11 / 16, 3.5, '#6F8CFF'] };     // tx ty sx sy r colour
    const FLAT = { stem: '#EEF0F5', tab: '#EEF0F5', arm: '#2F55E0', eye: '#2F55E0' };
    const FLY = { stem: [-6, 78, -28, 0], tab: [74, 12, 42, 140], arm: [-60, -58, -32, 260] };   // start offset x, y, spin, delay (ms)
    const path = {}; ['stem', 'tab', 'arm', 'eye'].forEach(k => path[k] = document.getElementById('ld-' + k));
    const g = document.getElementById('ld-g'), blur = document.getElementById('ldBlur');
    const cl = v => Math.min(1, Math.max(0, v)), lerp = (a, b, t) => a + (b - a) * t;
    const outBack = t => { const c = 1.45; t -= 1; return 1 + (c + 1) * t * t * t + c * t * t; };
    const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const mix = (a, b, t) => 'rgb(' + hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], t))).join(',') + ')';
    const quad = (pts, r) => {
      const n = pts.length, o = [], q = [];
      for (let i = 0; i < n; i++) {
        const c = pts[i], p = pts[(i + n - 1) % n], s = pts[(i + 1) % n];
        const dp = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1, ds = Math.hypot(s[0] - c[0], s[1] - c[1]) || 1, rr = Math.max(0, Math.min(r, dp / 2, ds / 2));
        q[i] = [c[0] + (p[0] - c[0]) * rr / dp, c[1] + (p[1] - c[1]) * rr / dp]; o[i] = [c[0] + (s[0] - c[0]) * rr / ds, c[1] + (s[1] - c[1]) * rr / ds];
      }
      let d = `M${o[0][0].toFixed(2)} ${o[0][1].toFixed(2)}`;
      for (let i = 1; i <= n; i++) { const k = i % n; d += ` L${q[k][0].toFixed(2)} ${q[k][1].toFixed(2)} Q${pts[k][0].toFixed(2)} ${pts[k][1].toFixed(2)} ${o[k][0].toFixed(2)} ${o[k][1].toFixed(2)}`; }
      return d + ' Z';
    };
    // m: 0 = F, 1 = agent; fly: per-piece [dx, dy, spin, opacity]; look: eye offset; lid: 0 open .. 1 closed
    function render(m, fly, look, lid) {
      for (const k of ['stem', 'tab', 'arm', 'eye']) {
        const [x, y, w, h, cut] = P[k], V = VIS[k];
        const t = io(cl((m - (k === 'stem' ? 0 : k === 'tab' ? .06 : .11)) / .89));
        const tx = V[0] * t, ty = V[1] * t, sx = lerp(1, V[2], t), sy = lerp(1, V[3], t), c2 = cut * (1 - t);
        let pts = [[0, 0], [w, 0], [w - c2, h], [0, h]].map(([px, py]) => [x + tx + px * sx, y + ty + py * sy]);
        if ((k === 'arm' || k === 'eye') && t > .99) {
          pts = pts.map(([px, py]) => [px + look[0], py + look[1]]);
          if (lid > 0) { const top = pts[0][1], H = pts[3][1] - top, hh = H * (1 - .88 * lid), off = (H - hh) * .5 + H * .12 * lid; pts = pts.map(([px, py]) => [px, top + off + (py - top) * hh / H]); }
        }
        const f = fly[k];
        if (f) {
          const cx = pts.reduce((a, p) => a + p[0], 0) / 4, cy = pts.reduce((a, p) => a + p[1], 0) / 4, a = f[2] * Math.PI / 180;
          pts = pts.map(([px, py]) => [cx + (px - cx) * Math.cos(a) - (py - cy) * Math.sin(a) + f[0], cy + (px - cx) * Math.sin(a) + (py - cy) * Math.cos(a) + f[1]]);
          path[k].setAttribute('opacity', f[3].toFixed(3));
        }
        path[k].setAttribute('d', quad(pts, lerp(0, V[4], t)));
        path[k].setAttribute('fill', mix(FLAT[k], V[5], t));
      }
      path.eye.setAttribute('opacity', cl((m - .15) / .35).toFixed(3));
    }
    const GLANCES = [[0, 1700], [-6, 1760], [-6, 1990], [6, 2050], [6, 2280], [0, 2330]];   // eye x at time (ms), eased between
    const lookAt = t => {
      for (let i = 1; i < GLANCES.length; i++) if (t <= GLANCES[i][1]) {
        const [a, ta] = GLANCES[i - 1], [b, tb] = GLANCES[i]; return lerp(a, b, io(cl((t - ta) / (tb - ta))));
      }
      return 0;
    };
    let t0 = 0, finished = false;
    const finish = () => {
      if (finished) return; finished = true;
      el.classList.add('out'); root.classList.remove('intro');
      done();
      setTimeout(() => el.remove(), 500);
    };
    const skip = () => finish();
    addEventListener('keydown', skip, { once: true }); el.addEventListener('pointerdown', skip, { once: true });
    const step = now => {
      if (finished) return;
      if (!t0) t0 = now;
      const t = now - t0;
      const fly = {};
      for (const k of ['stem', 'tab', 'arm']) {
        const [dx, dy, spin, delay] = FLY[k], p = cl((t - delay) / 640), e = outBack(p);
        fly[k] = [dx * (1 - e), dy * (1 - e), spin * (1 - e), cl(p * 4)];
      }
      fly.eye = [fly.arm[0], fly.arm[1], fly.arm[2], 1];
      const m = cl((t - 980) / 700);                                 // F -> agent
      const s = m > 0 && m < 1 ? 2.8 * Math.sin(Math.PI * m) : 0;    // liquid melt while it changes shape
      if (s > .05) { blur.setAttribute('stdDeviation', s.toFixed(2)); g.setAttribute('filter', 'url(#ldgoo)'); } else g.removeAttribute('filter');
      const pop = t > 880 && t < 1060 ? 1 + .05 * Math.sin(Math.PI * (t - 880) / 180) : 1;   // the click as the F locks together
      g.setAttribute('transform', `translate(60 60) scale(${pop.toFixed(4)}) translate(-60 -60)`);
      const lid = t > 2380 && t < 2600 ? Math.sin(Math.PI * (t - 2380) / 220) : 0;            // one blink before it opens
      render(m, fly, [lookAt(t), 0], lid);
      if (t >= 2650) return finish();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- the mark ---------- */
  const stage = document.getElementById('stage'), tilt = document.getElementById('tilt'), hero = document.querySelector('.hero');
  const arm = document.getElementById('arm'), tab = document.getElementById('tab'), tabline = document.getElementById('tabline');
  const shade = document.getElementById('shade'), crease = document.getElementById('crease');
  const pieces = { stem: tilt.querySelector('.m-stem'), tab: tilt.querySelector('.m-tab'), arm: tilt.querySelector('.m-arm'), eye: tilt.querySelector('.m-eye') };
  const fills = { stem: tilt.querySelector('.stem'), tab, arm, eye: tilt.querySelector('.eye') };
  // [translate x, translate y, rotate, scale x, scale y] in 1/120 units; the eye is the right end of the arm until the agent splits it off
  const FORMS = {
    mark:  { stem: [0, 0, 0, 1, 1], tab: [0, 0, 0, 1, 1], arm: [0, 0, 0, 1, 1], eye: [0, 0, 0, 1, 1] },
    visor: { stem: [-7, 5, 0, 4.5, 32 / 58], tab: [-18, -8, 0, 62 / 28, 22 / 14], arm: [13.5, 31.5, 0, 7 / 58, 11 / 16], eye: [5.5, 31.5, 0, 7 / 26, 11 / 16] },
    bars:  { stem: [20, 9.4, 0, 1, .7], tab: [-16, 32, -90, 1, 1], arm: [42, 66, -90, 1, 1], eye: [10, 34, -90, 1, 1] },
  };
  // the agent: rounded visor shell, dark glass, two capsule eyes (corner radius in 1/120 units, fill colour)
  const VISOR = { stem: [16, '#EEF0F5'], tab: [11, '#0B0D14'], arm: [3.5, '#6F8CFF'], eye: [3.5, '#6F8CFF'] };
  const CUT = { tab: 'polygon(0 0, 100% 0, 75% 100%, 0 100%)', arm: 'polygon(0 0, 100% 0, 86.207% 100%, 0 100%)', eye: 'polygon(0 0, 100% 0, 69.231% 100%, 0 100%)' };
  const FLAT = 'polygon(0 0, 100% 0, 100% 100%, 0 100%)';
  const STAGGER = { stem: 0, tab: 60, arm: 110, eye: 110 };
  const ORDER = ['mark', 'visor', 'bars'];
  const LABEL = { mark: 'Formano mark. Click to reshape it into an AI agent.', visor: 'The mark as an AI agent. Click to reshape it into a bar chart.', bars: 'The mark as a bar chart. Click to fold it back into the F.' };
  let form = 'mark', a = 0, mode = reduce ? 'live' : 'intro', raf = 0, t0 = 0;
  function setForm(f) {
    const prev = form, agent = f === 'visor' || prev === 'visor';
    form = f; tilt.dataset.form = f;
    const u = stage.clientWidth / 120;
    for (const k in pieces) {
      const [tx, ty, r, sx, sy] = FORMS[f][k];
      const delay = agent ? STAGGER[k] : 0;
      pieces[k].style.transform = `translate(${(tx * u).toFixed(2)}px, ${(ty * u).toFixed(2)}px) rotate(${r}deg) scale(${sx}, ${sy})`;
      pieces[k].style.transitionDelay = fills[k].style.transitionDelay = `${delay}ms`;
      if (mode === 'intro') continue;
      // rounded corners are set in the piece's own (scaled) units so they look even once scaled
      const rad = f === 'visor' ? VISOR[k][0] * u : 0;
      fills[k].style.borderRadius = `${(rad / sx).toFixed(2)}px / ${(rad / sy).toFixed(2)}px`;
      fills[k].style.backgroundColor = f === 'visor' ? VISOR[k][1] : (k === 'arm' || k === 'eye' ? '#2F55E0' : '#EEF0F5');
      if (CUT[k]) fills[k].style.clipPath = f === 'visor' ? FLAT : CUT[k];
    }
    // the second eye fades in as it splits off the arm, and fades out once it has merged back
    pieces.eye.style.transition = reduce ? 'none' : f === 'visor' ? 'transform 1s var(--morph) 110ms, opacity .3s var(--ease) 150ms'
      : prev === 'visor' && f === 'mark' ? 'transform 1s var(--morph) 110ms, opacity .25s var(--ease) .6s'
      : 'transform 1s var(--morph), opacity .3s var(--ease)';
    pieces.eye.style.opacity = f === 'visor' ? 1 : 0;
    stage.setAttribute('aria-label', LABEL[f]);
    if (mode !== 'intro' && prev !== f) liquid();
    if (mode !== 'intro' && f === 'visor' && prev !== f) { look.glance = performance.now() + 3000; wake(); }
  }
  // the agent's eyes follow the cursor inside the visor glass, and glance around on their own when the cursor is still or on touch screens
  const look = { x: 0, y: 0, tx: 0, ty: 0, last: -1e9, glance: 0, raf: 0, seed: Math.random() * 100 };
  // idle looking around: quick, smooth glances to random spots (side to side, up and down, sometimes back to centre),
  // each followed by a pause, like it is curiously taking things in
  const gaze = { fx: 0, fy: 0, tx: 0, ty: 0, start: 0, dur: 1, hold: 0 };
  const easeGlance = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function nextGlance(now) {
    let x, y, tries = 0;
    do {
      if (Math.random() < .18) { x = (Math.random() - .5) * 1.5; y = (Math.random() - .5) * 1; }          // back to (near) centre
      else { const a = Math.random() * Math.PI * 2, r = .45 + Math.random() * .55; x = Math.cos(a) * r * 6.5; y = Math.sin(a) * r * 3.2; }
    } while (Math.hypot(x - gaze.tx, (y - gaze.ty) * 2) < 3 && ++tries < 6);                               // always look somewhere new
    Object.assign(gaze, { fx: look.x, fy: look.y, tx: x, ty: y, start: now,
      dur: 170 + Math.hypot(x - look.x, y - look.y) * 14, hold: 800 + Math.random() * 1400 });
  }
  function wake() { if (!look.raf && !reduce) look.raf = requestAnimationFrame(lookStep); }
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy) || 1, k = Math.tanh(d / 260);
    look.tx = dx / d * k * 7; look.ty = dy / d * k * 3.5; look.last = performance.now();
    if (form === 'visor') wake();
  }, { passive: true });
  document.addEventListener('mouseleave', () => { look.tx = look.ty = 0; });
  function lookStep(now) {
    const active = form === 'visor' && mode === 'live' && !document.hidden;
    if (!active) { look.tx = look.ty = 0; }
    const idle = active && now - look.last > 2500 && now > look.glance;
    if (idle) {
      if (!look.idle || now > gaze.start + gaze.dur + gaze.hold) nextGlance(now);
      const t = Math.min(1, (now - gaze.start) / gaze.dur), e = easeGlance(t);
      look.x = gaze.fx + (gaze.tx - gaze.fx) * e; look.y = gaze.fy + (gaze.ty - gaze.fy) * e;
    } else {
      look.x += (look.tx - look.x) * .12; look.y += (look.ty - look.y) * .12;   // following the cursor stays responsive
    }
    look.idle = idle;
    if (!active && Math.abs(look.x) < .03 && Math.abs(look.y) < .03) {
      look.x = look.y = 0; pieces.arm.style.translate = pieces.eye.style.translate = ''; look.raf = 0; return;
    }
    const u = stage.clientWidth / 120, v = `${(look.x * u).toFixed(2)}px ${(look.y * u).toFixed(2)}px`;
    pieces.arm.style.translate = v; pieces.eye.style.translate = v;
    look.raf = requestAnimationFrame(lookStep);
  }
  // liquid transition: while the pieces move they melt into each other (an SVG goo filter that swells and fades), then end crisp
  const pieceWrap = tilt.querySelector('.pieces'), gooBlur = document.getElementById('gooBlur'); let gooRaf = 0;
  function liquid() {
    if (reduce || !pieceWrap || !gooBlur) return;
    cancelAnimationFrame(gooRaf);
    const start = performance.now(), u = stage.clientWidth / 120;
    const step = now => {
      const p = Math.min(1, (now - start) / 1200), s = 2.8 * u * Math.sin(Math.PI * p);
      if (p < 1 && s > .15) { gooBlur.setAttribute('stdDeviation', s.toFixed(2)); pieceWrap.style.filter = 'url(#goo)'; gooRaf = requestAnimationFrame(step); }
      else if (p < 1) { pieceWrap.style.filter = ''; gooRaf = requestAnimationFrame(step); }
      else pieceWrap.style.filter = '';
    };
    gooRaf = requestAnimationFrame(step);
  }
  // after the fold-in, play the shapes once (F -> agent -> bar chart -> F), then hand control to the visitor
  let tour = [];
  const stopTour = () => { tour.forEach(clearTimeout); tour = []; };
  const playTour = () => {
    if (reduce) return;
    [['visor', 1100], ['bars', 4900], ['mark', 7100]].forEach(([f, ms]) => tour.push(setTimeout(() => setForm(f), ms)));
  };
  const reshape = () => { if (mode === 'intro') return; stopTour(); setForm(ORDER[(ORDER.indexOf(form) + 1) % ORDER.length]); };
  stage.addEventListener('click', reshape);
  stage.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reshape(); } });
  addEventListener('resize', () => setForm(form));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function draw() {
    const th = a * 180;
    arm.style.transform = `rotate3d(1, -1, 0, ${th.toFixed(2)}deg)`;
    arm.style.background = th < 90 ? '#2F55E0' : '#EEF0F5';
    arm.style.filter = `brightness(${(0.7 + 0.3 * Math.abs(Math.cos(th * Math.PI / 180))).toFixed(3)})`;
    const t = clamp(a * 1.7, 0, 1);
    tab.style.transform = `rotateY(${(t * 92).toFixed(2)}deg)`;
    tab.style.filter = `brightness(${(1 - t * 0.35).toFixed(3)})`;
    const k = clamp(1 - a * 3, 0, 1);
    shade.style.opacity = k; crease.style.opacity = k; tabline.style.opacity = clamp(1 - t * 2, 0, 1);
  }
  const INFLOW = [['stem', -3, 14], ['tab', 16, 6], ['arm', -10, -12]];   // where each piece starts before flowing in (1/120 units)
  // intro: the F liquefies into view - soft blobs that flow together and sharpen into the mark - then the tour starts
  function loop(now) {
    if (!t0) t0 = now;
    const p = clamp((now - t0 - 400) / 1700, 0, 1), e = 1 - Math.pow(1 - p, 3), s = (1 - e) * 9 * stage.clientWidth / 120;
    pieceWrap.style.opacity = clamp(p * 3, 0, 1).toFixed(3);
    pieceWrap.style.scale = (0.93 + 0.07 * e).toFixed(4);
    const u = stage.clientWidth / 120, drift = 1 - e;
    for (const [k, dx, dy] of INFLOW) pieces[k].style.translate = `${(dx * drift * u).toFixed(2)}px ${(dy * drift * u).toFixed(2)}px`;
    if (s > .15) { gooBlur.setAttribute('stdDeviation', s.toFixed(2)); pieceWrap.style.filter = 'url(#goo)'; } else pieceWrap.style.filter = '';
    if (p >= 1) {
      pieceWrap.style.opacity = pieceWrap.style.scale = pieceWrap.style.filter = '';
      for (const [k] of INFLOW) pieces[k].style.translate = '';
      mode = 'live'; raf = 0; goLive(); playTour();
    } else raf = requestAnimationFrame(loop);
  }
  // once the intro is done, hand colour to setForm (draw() no longer runs) and enable the agent's transitions
  const goLive = () => { arm.style.background = ''; arm.style.filter = ''; tab.style.filter = ''; stage.classList.add('live'); setForm(form); };
  setForm('mark'); draw();
  if (reduce) goLive();
  const startHero = () => {
    requestAnimationFrame(() => stage.classList.add('shown'));
    if (document.documentElement.classList.contains('arrive') && !reduce) {
      const h1 = document.querySelector('.hero h1');
      splitWords(h1).forEach((w, i) => w.style.setProperty('--d', `${120 + i * 90}ms`)); h1.classList.add('hero-rise');
    }
    if (window.__heroInstant) { mode = 'live'; goLive(); playTour(); return; }   // an intro already handed the finished F over
    if (!reduce) raf = requestAnimationFrame(loop);
  };
  if (document.documentElement.classList.contains('intro')) playIntro(startHero); else startHero();

  /* ---------- hero data field ---------- */
  const cv = document.getElementById('field'), cx = cv.getContext('2d');
  let W = 0, H = 0, mx = -9999, my = -9999, heroVisible = true, fRaf = 0;
  const GAP = 28;
  function size() { const dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function paint(time) {
    cx.clearRect(0, 0, W, H);
    const tt = (time || 0) / 1000;
    for (let y = GAP / 2; y < H; y += GAP) for (let x = GAP / 2; x < W; x += GAP) {
      const dx = x - mx, dy = y - my, d = Math.sqrt(dx * dx + dy * dy), near = Math.max(0, 1 - d / 220);
      const wave = reduce ? 0 : 0.5 + 0.5 * Math.sin(x * 0.012 + y * 0.018 - tt * 0.9);
      const al = 0.07 + wave * 0.06 + near * 0.55, r = 1 + near * 1.4, lift = near * near * 10;
      cx.fillStyle = near > 0.55 ? `rgba(91,124,245,${al})` : `rgba(238,240,245,${al})`;
      cx.fillRect(x - (dx / (d || 1)) * lift - r / 2, y - (dy / (d || 1)) * lift - r / 2, r, r);
    }
  }
  function fLoop(t) { paint(t); fRaf = heroVisible && !reduce ? requestAnimationFrame(fLoop) : 0; }
  size(); paint(0);
  addEventListener('resize', () => { size(); paint(performance.now()); });
  hero.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; if (reduce) paint(0); });
  hero.addEventListener('pointerleave', () => { mx = my = -9999; if (reduce) paint(0); });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; if (heroVisible && !fRaf && !reduce) fRaf = requestAnimationFrame(fLoop); }).observe(hero);

  /* ---------- ask the data ---------- */
  const QA = [
    { q: 'Which team adopted Copilot fastest?', bars: ['IT'], a: 'IT leads at 67% weekly active use, up 9 points since November [1]. Advisory follows at 52% [1]. Operations is the only team below 30% [2], mostly because its licenses arrived last [3].' },
    { q: 'What did the rollout save?', bars: ['IT', 'Advisory', 'Audit', 'Tax', 'Finance', 'Ops'], a: 'Active users report saving 2.4 hours a week on average [4], about 1,400 hours a week across 583 active users [1]. Treat it as directional: it comes from a survey, not system logs [4].' },
    { q: 'What should we fix first?', bars: ['Ops'], a: 'Start with Operations: 22 of 76 licensed seats are active [2], and the team asked for workflow-specific training in the pulse survey [4]. A two-week enablement sprint there lifts the firm-wide rate fastest [1].' },
  ];
  const chips = [...document.querySelectorAll('.chip')], ans = document.getElementById('answer'), qEl = document.getElementById('q');
  const srcs = [...document.querySelectorAll('.src')], miniBars = [...document.querySelectorAll('#mini .b')];
  let run = 0;
  const hot = n => srcs.forEach(s => s.classList.toggle('hot', s.dataset.s === String(n)));
  const render = (text, done) => { ans.innerHTML = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\[(\d)\]/g, (m, n) => `<button class="cite" data-c="${n}" aria-label="Source ${n}">${n}</button>`) + (done ? '' : '<span class="caret" aria-hidden="true"></span>'); };
  function ask(i) {
    const id = ++run, item = QA[i];
    chips.forEach((c, k) => c.setAttribute('aria-pressed', String(k === i)));
    qEl.textContent = item.q; miniBars.forEach(b => b.classList.toggle('on', item.bars.includes(b.dataset.t))); hot(null);
    if (reduce) { render(item.a, true); return; }
    const words = item.a.split(' '); let n = 0;
    (function step() {
      if (id !== run) return;
      const shown = words.slice(0, ++n).join(' ');
      render(shown, n >= words.length);
      const last = shown.match(/\[(\d)\][^\[]*$/); if (last) hot(last[1]);
      if (n < words.length) setTimeout(step, 55 + Math.random() * 45); else setTimeout(() => { if (id === run) hot(null); }, 1400);
    })();
  }
  chips.forEach((c, i) => c.addEventListener('click', () => ask(i)));
  ans.addEventListener('mouseover', e => { const c = e.target.closest('.cite'); if (c) hot(c.dataset.c); });
  ans.addEventListener('mouseout', e => { if (e.target.closest('.cite')) hot(null); });
  ans.addEventListener('focusin', e => { const c = e.target.closest('.cite'); if (c) hot(c.dataset.c); });
  render('', true);
  if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { ask(0); o.disconnect(); } }, { threshold: .35 }).observe(document.getElementById('demo')); else ask(0);

  /* ---------- toolkit inspector ---------- */
  const KIT = {
    claude: ['AI assistants and models', 'Claude', 'My primary model for analysis, writing and planning, configured with tools, connectors, skills and persistent memory.', ['Daily', 'Analysis', 'Tool use']],
    chatgpt: ['AI assistants and models', 'ChatGPT', 'Used alongside Claude; I evaluate models side by side on the same task and pick the stronger one for the job.', ['Model comparison']],
    gemini: ['AI assistants and models', 'Gemini', "Google's models, part of my multi-agent setup alongside Claude, OpenAI and local models, and of side-by-side comparisons on the same task.", ['Multi-agent', 'Model comparison']],
    grok: ['AI assistants and models', 'Grok', "xAI's model, part of the same side-by-side comparisons I run across assistants.", ['Model comparison']],
    local: ['AI assistants and models', 'Local LLMs', 'Open models running on my own machine, orchestrated alongside Claude, OpenAI and Gemini models through the same shared memory and handoffs, and used for private work that stays local.', ['Local', 'Multi-agent', 'Private']],
    copilot: ['AI assistants and models', 'Microsoft Copilot', 'AI inside the Microsoft 365 tools most firms already run on: Excel, Outlook, Teams and Word.', ['Microsoft 365', 'Enterprise']],
    studio: ['AI assistants and models', 'Copilot Studio', "Microsoft's builder for custom agents. I design agents in it around real audit work, with guardrails and human review.", ['Agents', 'Low-code']],
    cc: ['Building with AI', 'Claude Code', 'My primary environment for agentic development: I scope the work, direct the agent across files and tools, and review and test every change.', ['Daily', 'Agents', 'Review']],
    codex: ['Building with AI', 'Codex', "OpenAI's coding agent, working alongside Claude Code and my other agents from the same shared memory, with handoffs between them.", ['Agents', 'Multi-agent']],
    cursor: ['Building with AI', 'Cursor', 'An AI-first code editor for reading, changing and reviewing code with the model working inside the project.', ['Editor', 'AI-assisted']],
    vs: ['Building with AI', 'Visual Studio', "Microsoft's development environment for working directly in code, debugging and running projects.", ['Editor', 'Debugging']],
    mcp: ['Building with AI', 'MCP servers', 'I configure and connect Model Context Protocol servers so models can act on real systems: mail, calendars, cloud storage, browsers, databases, design tools, project trackers and internal services.', ['Integration', 'Tool use', 'Permissions']],
    api: ['Building with AI', 'REST APIs', 'I integrate model APIs and third-party REST services into scripts and tools, handling authentication, pagination, rate limits and retries.', ['Integration', 'Auth', 'Rate limits']],
    cli: ['Building with AI', 'Command line', 'Much of my work runs from the terminal: PowerShell and Bash, Python scripts, scheduled tasks and agent CLIs, so automation is repeatable rather than manual.', ['PowerShell', 'Bash', 'Python']],
    obsidian: ['Building with AI', 'Obsidian', 'The shared memory behind my agents: one vault of project notes, decisions and session logs that every agent, frontier or local, reads before it starts and updates when it finishes.', ['Agent memory', 'Knowledge base']],
    gh: ['Building with AI', 'GitHub', 'Version control and deployment through the GitHub CLI, including repositories, Pages hosting and custom domains.', ['Git', 'GitHub CLI', 'Pages']],
    pbi: ['Reporting and analysis', 'Power BI', 'Working proficiency: building dashboards and reports that answer one question per view and highlight the number that matters.', ['Dashboards', 'Working proficiency']],
    tableau: ['Reporting and analysis', 'Tableau', 'Working proficiency: interactive visuals for exploring data and presenting findings.', ['Visualization', 'Working proficiency']],
    excel: ['Reporting and analysis', 'Excel', 'Certified Microsoft Office Specialist. The backbone of audit workpapers, rollforwards and analysis.', ['Certified', 'Daily']],
    ppt: ['Reporting and analysis', 'PowerPoint', 'Certified Microsoft Office Specialist. Client-ready presentations of findings and recommendations.', ['Certified', 'Presenting']],
    controls: ['Audit and risk', 'Internal controls', 'Testing how processes are controlled and where they can fail, from audit engagements and risk advisory work.', ['Audit', 'Risk']],
    rcm: ['Audit and risk', 'Risk control matrices', 'Validated RCMs and gap analyses against how client processes actually run.', ['Risk advisory', 'Controls']],
    wp: ['Audit and risk', 'Workpapers and evidence', 'Documenting work so every number traces back to its source. The same standard I hold AI output to.', ['Audit', 'Traceability']],
  };
  const tools = [...document.querySelectorAll('.tool')];
  const iCat = document.getElementById('iCat'), iName = document.getElementById('iName'), iText = document.getElementById('iText'), iTags = document.getElementById('iTags');
  function inspect(k) {
    const [cat, name, text, tags] = KIT[k];
    iCat.textContent = cat; iName.textContent = name; iText.textContent = text;
    iTags.innerHTML = tags.map(t => `<span>${t}</span>`).join('');
    tools.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.k === k)));
  }
  tools.forEach(t => { t.addEventListener('click', () => inspect(t.dataset.k)); t.addEventListener('mouseenter', () => inspect(t.dataset.k)); t.addEventListener('focus', () => inspect(t.dataset.k)); });
  inspect('cc');

  /* ---------- toast, copy email ---------- */
  const toastEl = document.getElementById('toast'); let tt;
  const toast = msg => { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('show'), 1800); };
  const copyMail = async () => { try { await navigator.clipboard.writeText('matthew@formano.ai'); toast('Email copied'); } catch { location.href = 'mailto:matthew@formano.ai'; } };
  document.getElementById('copyMail').addEventListener('click', copyMail);
  // contact form: one setup for the form at the bottom and its copy in the pop-up. Checked here and again by the
  // contact endpoint (a Cloudflare Worker), which stores the inquiry and emails Matthew
  const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,24}$/i, PHONE_RE = /^[+()\d\s.\-]{7,25}$/;
  const FIELDS = ['name', 'email', 'phone', 'subject', 'message'];
  function setupForm(form) {
    const shownAt = performance.now(), status = form.querySelector('.inq-status'), btn = form.querySelector('button[type=submit]');
    const setErr = (name, msg) => {
      const f = form.querySelector(`.err[data-for="${name}"]`); if (!f) return;
      f.textContent = msg || ''; f.parentElement.classList.toggle('bad', !!msg);
      f.parentElement.querySelector('input,textarea').setAttribute('aria-invalid', msg ? 'true' : 'false');
    };
    const check = v => {
      const e = {};
      if (v.name.length < 2) e.name = 'Please enter your name.';
      if (!EMAIL_RE.test(v.email)) e.email = 'Please enter a valid email address.';
      if (v.phone && !PHONE_RE.test(v.phone)) e.phone = 'Please enter a valid phone number, or leave it blank.';
      if (v.subject.length < 3) e.subject = 'Please add a short subject.';
      if (v.message.length < 10) e.message = 'Please describe your inquiry (at least 10 characters).';
      return e;
    };
    form.querySelectorAll('input,textarea').forEach(el => el.addEventListener('input', () => setErr(el.name, '')));
    form.reset = (() => { const base = HTMLFormElement.prototype.reset; return function () {
      base.call(form); FIELDS.forEach(k => setErr(k, '')); status.className = 'inq-status'; status.textContent = '';
      form.querySelector('.inq-body').hidden = false; form.querySelector('.inq-done').hidden = true; btn.disabled = false; btn.textContent = 'Send message';
    }; })();
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const fd = new FormData(form), v = {};
      for (const k of [...FIELDS, 'website']) v[k] = String(fd.get(k) || '').trim();
      const errs = check(v);
      FIELDS.forEach(k => setErr(k, errs[k]));
      status.className = 'inq-status'; status.textContent = '';
      if (Object.keys(errs).length) { form.querySelector(`[name="${Object.keys(errs)[0]}"]`).focus(); return; }
      const endpoint = form.dataset.endpoint;
      const fail = msg => { status.className = 'inq-status bad'; status.textContent = msg; btn.disabled = false; btn.textContent = 'Send message'; };
      if (!endpoint) return fail('The form is not connected yet. Please email matthew@formano.ai.');
      btn.disabled = true; btn.textContent = 'Sending…';
      try {
        const r = await fetch(endpoint + '/inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...v, elapsed: Math.round(performance.now() - shownAt) }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.ok) {
          form.querySelector('[data-name]').textContent = v.name ? ', ' + v.name.split(/\s+/)[0] : '';
          form.querySelector('[data-email]').textContent = v.email;
          form.querySelector('.inq-body').hidden = true;
          const done = form.querySelector('.inq-done'); done.hidden = false; done.focus();
          form.dataset.sent = '1';
          return;
        }
        if (r.status === 422 && j.fields) { Object.entries(j.fields).forEach(([k, m]) => setErr(k, m)); btn.disabled = false; btn.textContent = 'Send message'; return; }
        fail(j.message || 'Something went wrong. Please try again, or email matthew@formano.ai.');
      } catch { fail('Could not reach the server. Please try again, or email matthew@formano.ai.'); }
    });
  }
  const inq = document.getElementById('inq'), modal = document.getElementById('cmodal');
  if (inq) {
    setupForm(inq);
    // the pop-up gets an identical copy of the form, opened from the Contact buttons
    if (modal && modal.showModal) {
      const copy = inq.cloneNode(true);
      copy.removeAttribute('id');
      copy.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      modal.querySelector('.cm-body').appendChild(copy);
      setupForm(copy);
      const done = copy.querySelector('.inq-done');
      done.insertAdjacentHTML('beforeend', '<div><button class="btn ghost sm" type="button" data-close>Close</button></div>');
      let opener = null;
      const open = () => { opener = document.activeElement; if (copy.dataset.sent) { copy.reset(); delete copy.dataset.sent; } modal.showModal(); setTimeout(() => copy.querySelector('[name=name]').focus(), 30); };
      const close = () => modal.close();
      modal.addEventListener('close', () => { if (opener && opener.focus) opener.focus(); });
      modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-close]')) close(); });
      document.querySelectorAll('[data-contact]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); open(); }));
      window.openContact = open;
    } else {
      // very old browsers without <dialog>: scroll to the form at the bottom instead
      document.querySelectorAll('[data-contact]').forEach(a => a.addEventListener('click', e => {
        e.preventDefault(); document.getElementById('contact').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
        setTimeout(() => inq.querySelector('[name=name]').focus({ preventScroll: true }), reduce ? 0 : 600);
      }));
    }
  }
  // email links: always copy the address too, so something useful happens even when no mail app is set up
  document.querySelectorAll('a[href^="mailto:"]').forEach(a => a.addEventListener('click', () => {
    navigator.clipboard?.writeText('matthew@formano.ai').then(() => toast('Email address copied · opening your mail app'), () => {});
  }));

  /* ---------- command palette ---------- */
  const cmd = document.getElementById('cmd'), input = document.getElementById('cmdInput'), list = document.getElementById('cmdList');
  const go = id => () => document.getElementById(id).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  const IC = { go: '<path d="M5 12h14M13 6l6 6-6 6"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>', shape: '<rect x="4" y="12" width="4" height="8"/><rect x="10" y="7" width="4" height="13"/><rect x="16" y="4" width="4" height="16"/>', link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>' };
  const CMDS = [
    ['Go to about', 'go', go('about'), 'Section'], ['Go to projects', 'go', go('work'), 'Section'], ['Go to the interactive demo', 'go', go('demo'), 'Section'],
    ['Go to résumé', 'go', go('experience'), 'Section'], ['Go to toolkit', 'go', go('toolkit'), 'Section'], ['Go to contact', 'go', go('contact'), 'Section'],
    ['Reshape the mark', 'shape', () => { go('top')(); setTimeout(() => { if (mode === 'live') setForm(ORDER[(ORDER.indexOf(form) + 1) % ORDER.length]); }, 400); }, 'Action'],
    ['Open contact form', 'mail', () => { cmd.close(); window.openContact ? window.openContact() : go('contact')(); }, 'Action'], ['Copy email address', 'copy', copyMail, 'Action'], ['Email Matthew', 'mail', () => { location.href = 'mailto:matthew@formano.ai'; }, 'Action'],
  ];
  let shown = CMDS, sel = 0;
  function renderCmds() {
    list.innerHTML = shown.map((c, i) => `<li><button class="${i === sel ? 'act' : ''}" data-i="${i}" role="option" aria-selected="${i === sel}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[c[1]]}</svg>${c[0]}<span class="k mono">${c[3]}</span></button></li>`).join('') || '<li class="mono" style="padding:14px;color:var(--text-3);font-size:13px">No matches</li>';
  }
  function openCmd() { input.value = ''; shown = CMDS; sel = 0; renderCmds(); cmd.showModal(); input.focus(); }
  function runCmd(i) { const c = shown[i]; if (!c) return; cmd.close(); c[2](); }
  input.addEventListener('input', () => { const q = input.value.toLowerCase().trim(); shown = CMDS.filter(c => c[0].toLowerCase().includes(q)); sel = 0; renderCmds(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(shown.length - 1, sel + 1); renderCmds(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); renderCmds(); }
    else if (e.key === 'Enter') { e.preventDefault(); runCmd(sel); }
  });
  list.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) runCmd(+b.dataset.i); });
  list.addEventListener('mousemove', e => { const b = e.target.closest('button[data-i]'); if (b && +b.dataset.i !== sel) { sel = +b.dataset.i; renderCmds(); } });
  cmd.addEventListener('click', e => { if (e.target === cmd) cmd.close(); });
  document.getElementById('openCmd').addEventListener('click', openCmd);
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmd.open ? cmd.close() : openCmd(); } });

  /* ---------- decode: each letter shows a cycling code character in its own (real) width, then resolves left to right.
     Letters keep their width throughout, so headings never jitter or re-wrap. ---------- */
  const GLYPH_SET = '01<>/{}[]#=+*$%&ABCDEFGHJKLMNPRSTUVWXYZ';
  function splitChars(el) {
    if (el.dataset.split) return [...el.querySelectorAll('.dc')];
    el.dataset.split = '1';
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.nodeValue.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'dw'; w.setAttribute('aria-hidden', 'true');
          for (const ch of part) { const c = document.createElement('span'); c.className = 'dc'; c.textContent = ch; w.appendChild(c); }
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName !== 'svg') walk(n);
    });
    walk(el);
    return [...el.querySelectorAll('.dc')];
  }
  // wraps each word as <span class="w"><span class="wi">word</span></span> (keeps <br> and inner spans), returns the inner spans
  function splitWords(el) {
    if (el.dataset.split) return [...el.querySelectorAll('.wi')];
    el.dataset.split = '1';
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.nodeValue.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
          const wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = part; w.appendChild(wi); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName !== 'svg') walk(n);
    });
    walk(el);
    return [...el.querySelectorAll('.wi')];
  }
  function decodeText(el, dur = 900) {
    if (!el || reduce || el.dataset.decoded) return;
    el.dataset.decoded = '1';
    const cs = splitChars(el), n = cs.length || 1;
    const at = cs.map((c, i) => .08 + .8 * i / n + Math.random() * .1);
    cs.forEach(c => { c.classList.add('g'); c.dataset.g = GLYPH_SET[(Math.random() * GLYPH_SET.length) | 0]; });
    const t0 = performance.now(); let tick = 0;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur); tick++;
      cs.forEach((c, i) => {
        if (p >= at[i]) { if (c.classList.contains('g')) c.classList.remove('g'); }
        else if (tick % 3 === 0) c.dataset.g = GLYPH_SET[(Math.random() * GLYPH_SET.length) | 0];
      });
      if (p < 1) requestAnimationFrame(step); else cs.forEach(c => c.classList.remove('g'));
    };
    requestAnimationFrame(step);
  }
  window.__decode = decodeText;

  /* ---------- scroll progress, active nav, reveals ---------- */
  const prog = document.getElementById('progress'), navLinks = [...document.querySelectorAll('[data-nav]')];
  const onScroll = () => {
    const h = document.documentElement; prog.style.transform = `scaleX(${(h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)).toFixed(4)})`;
    let cur = ''; for (const l of navLinks) { const s = document.querySelector(l.getAttribute('href')); if (s.getBoundingClientRect().top < 140) cur = l.getAttribute('href'); }
    navLinks.forEach(l => l.classList.toggle('on', l.getAttribute('href') === cur));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (reduce || !('IntersectionObserver' in window)) document.querySelectorAll('section').forEach(el => el.classList.add('in', 'fx-done'));
  else {
    // headings: each section's heading has its own effect
    const HEAD = { about: ['hx-fold', 'words', 70, 100], work: ['hx-sweep'], toolkit: ['hx-kinetic', 'chars', 30, 80],
                   demo: ['hx-bar', 'wrap'], experience: ['hx-rise', 'words', 85, 80], contact: ['hx-track'] };
    Object.entries(HEAD).forEach(([id, [cls, mode, step, base]]) => {
      const h = document.querySelector(`#${id} h2`); if (!h) return;
      h.classList.add(cls);
      if (mode === 'words') splitWords(h).forEach((w, i) => w.style.setProperty('--d', `${base + i * step}ms`));
      if (mode === 'chars') splitChars(h).forEach((c, i) => c.style.setProperty('--d', `${base + i * step}ms`));
      if (mode === 'wrap') { const span = document.createElement('span'); span.className = 'hb'; while (h.firstChild) span.appendChild(h.firstChild); h.appendChild(span); }
    });
    // content: [selector, effect, base delay ms]
    const FX = [
      ['#about .story p', 'fx-settle', 350], ['#about .now', 'fx-panel', 280], ['#about .now li', 'fx-deal', 650],
      ['#work .sub2', 'fx-settle', 700],
      ['#toolkit .sub2', 'fx-settle', 500], ['#toolkit .group h4', 'fx-settle', 600], ['#toolkit .tool', 'fx-fly', 250], ['#toolkit .inspector', 'fx-flip', 550],
      ['#demo .sub2', 'fx-settle', 700], ['#demo .chip, #demo .ask .tag', 'fx-from-right', 400], ['#demo .console', 'fx-power', 450],
      ['#experience .sub2', 'fx-settle', 600], ['#experience .cv-h', 'fx-settle', 300], ['#experience .cv-row', 'fx-unroll', 380], ['#experience .cred', 'fx-pop', 650],
      ['#contact .intro2 .sub2, #contact .intro2 .links2', 'fx-settle', 600], ['#contact #inq', 'fx-tilt', 300], ['#contact #inq .fld, #contact #inq .inq-foot', 'fx-field', 750],
    ];
    FX.forEach(([sel, cls, base]) => [...document.querySelectorAll(sel)].forEach((el, i) => {
      el.classList.add('fx', cls); el.style.setProperty('--i', i); el.style.setProperty('--base', base + 'ms');
      if (cls === 'fx-fly') {   // each chip starts somewhere different around the section
        const a = Math.random() * Math.PI * 2, r = 260 + Math.random() * 380;
        el.style.setProperty('--fx', `${Math.cos(a) * r}px`); el.style.setProperty('--fy', `${Math.sin(a) * r * .6}px`);
        el.style.setProperty('--fr', `${(Math.random() - .5) * 70}deg`); el.style.setProperty('--i', (Math.random() * 6).toFixed(2));
      }
    }));
    const secs = [...document.querySelectorAll('section.block, section.contact')];
    const io = new IntersectionObserver(es => es.forEach(x => {
      if (!x.isIntersecting) return;
      const sec = x.target; io.unobserve(sec); sec.classList.add('in');
      setTimeout(() => sec.classList.add('fx-done'), 3200);   // after the entrance, hovers respond instantly again
    }), { threshold: .14, rootMargin: '0px 0px -8% 0px' });
    secs.forEach(sec => io.observe(sec));
  }
})();
