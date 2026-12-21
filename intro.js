// formano.ai first-visit intro: one of four "comet x liquid code" sequences, chosen at random.
// boot.js decides whether it plays (html.intro); app.js calls window.formanoIntro(done) and the site's own arrival takes over.
(function () {
  const PICKS = ['cometpour', 'orbit', 'current', 'ignition'];
  const C = window.__concept || PICKS[Math.floor(Math.random() * PICKS.length)];
  const PAPER = '#EEF0F5', BLUE = '#2F55E0', BHI = '#5B7CF5', INK = '#0B0D14';
  const cl = v => Math.min(1, Math.max(0, v)), lerp = (a, b, t) => a + (b - a) * t, seg = (t, a, b) => cl((t - a) / (b - a));
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const out3 = t => 1 - Math.pow(1 - t, 3), in2 = t => t * t;
  const F = { stem: [[31, 39], [47, 39], [47, 97], [31, 97]], tab: [[47, 57], [75, 57], [68, 71], [47, 71]], arm: [[31, 23], [89, 23], [81, 39], [31, 39]] };
  const KEYS = ['stem', 'tab', 'arm'], COL = { stem: PAPER, tab: PAPER, arm: BLUE };
  const inPoly = (px, py, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) c = !c; } return c; };
  const pieceAt = (x, y) => KEYS.find(k => inPoly(x, y, F[k]));
  const GLY = '01<>/{}[]#=+*$%&ABCDEFGHJKLMNPRSTUVWXYZ';
  const g = () => GLY[(Math.random() * GLY.length) | 0];
  // drawing order along the F: up the stem, out along the small arm, across the top bar (0..1)
  const order = (k, u, v) => k === 'stem' ? (97 - v) / 58 * .42 : k === 'tab' ? .42 + (u - 47) / 28 * .18 : .62 + (u - 31) / 58 * .38;
  const penAt = p => p < .42 ? [39, 97 - p / .42 * 58] : p < .62 ? [47 + (p - .42) / .2 * 28, 64] : [31 + (p - .62) / .38 * 58, 31];

  window.formanoIntro = function (done) {
    const st = document.createElement('style'); st.textContent = '#loader canvas{position:absolute;inset:0;width:100%!important;height:100%!important}'; document.head.appendChild(st);
    const root = document.documentElement, ld = document.getElementById('loader');
    ld.innerHTML = ''; ld.style.cssText = 'display:block;position:fixed;inset:0;z-index:100;background:transparent;overflow:hidden';
    const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    const cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr; ld.appendChild(cv);
    const x = cv.getContext('2d'); x.scale(dpr, dpr); x.textBaseline = 'top';
    const S = Math.min(W, H) / 120 * .38, cx = W / 2, cy = H / 2, CELL = 11;
    const T = Math.max(18, Math.round(Math.min(W, H) / 42));            // background tiles: larger than the glyph cells
    const FONT = `500 ${CELL - 1}px 'Geist Mono', monospace`;
    const rnd = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(5);
    const V = VARIANTS[C], E = { W, H, cx, cy, S, CELL, rnd, x }, ET = { ...E, CELL: T };
    // the dark backdrop goes up at once, so nothing shows through while the font loads
    x.fillStyle = INK; x.fillRect(0, 0, W, H);
    // glyph cells: only scan the F's own bounding box
    const cells = [];
    const bx0 = cx + (31 - 60) * S, bx1 = cx + (89 - 60) * S, by0 = cy + (23 - 61) * S, by1 = cy + (97 - 61) * S;
    for (let gy = Math.floor(by0 / CELL) - 1; gy * CELL <= by1 + CELL; gy++) for (let gx = Math.floor(bx0 / CELL) - 1; gx * CELL <= bx1 + CELL; gx++) {
      const px = gx * CELL, py = gy * CELL, u = (px + CELL / 2 - cx) / S + 60, v = (py + CELL / 2 - cy) / S + 61, k = pieceAt(u, v);
      if (!k) continue;
      const c = { px, py, gx, gy, u, v, k, ch: g(), r1: rnd(), r2: rnd(), o: order(k, u, v) };
      V.plan(c, E); cells.push(c);
    }
    // background tiles that clear away to reveal the site (about a third also carry a character)
    const tiles = [];
    for (let gy = 0; gy * T < H + T; gy++) for (let gx = 0; gx * T < W + T; gx++) {
      const px = gx * T, py = gy * T, u = (px + T / 2 - cx) / S + 60, v = (py + T / 2 - cy) / S + 61;
      const tl = { px, py, gx, gy, u, v, k: null, ch: g(), r1: rnd(), r2: rnd(), o: 0, gl: rnd() < .34 };
      V.plan(tl, E); tiles.push(tl);
    }
    if (V.init) V.init(E);
    const CRISP = V.crisp || [2000, 2350], REVEAL = V.reveal || 2650, FLY = 950, END = (V.end || 4000) + 300;
    let handed = false;
    const handoff = () => {
      if (handed) return; handed = true;
      window.__heroInstant = true;   // the intro's F lands on the hero logo, so the hero doesn't build its own
      root.classList.add('intro-hold');   // keep the hero logo hidden until the gliding F lands on it
      root.classList.add('arrive'); root.classList.remove('intro'); done();
      setTimeout(() => { ld.remove(); root.classList.remove('arrive'); }, 2800);
    };
    let t0 = 0, skipTo = 0, target = null;
    const skip = () => { skipTo = REVEAL; };
    addEventListener('keydown', skip, { once: true }); ld.addEventListener('pointerdown', skip, { once: true });
    const step = now => {
      if (!t0) t0 = now;
      if (skipTo && now - t0 < skipTo) { t0 = now - skipTo; skipTo = 0; }
      const t = now - t0, w = t - REVEAL;
      x.clearRect(0, 0, W, H); x.font = FONT;
      if (w <= 0) { x.globalAlpha = 1; x.fillStyle = INK; x.fillRect(0, 0, W, H); }
      else for (const c of tiles) {
        const gne = seg(w, c.wd, c.wd + (V.tileDur || 560));
        if (gne < 1) { x.globalAlpha = 1; V.tile(x, c, gne, ET); }
      }
      if (V.under) V.under(x, t, E);
      for (const c of cells) {
        const gne = w > 0 ? seg(w, c.wd, c.wd + (V.tileDur || 560)) : 0; if (gne >= 1) continue;
        const show = seg(t, c.s, c.s + 140), solid = seg(t, c.r, c.r + 240), crisp = seg(t, CRISP[0], CRISP[1]);
        if (show <= 0) { if (V.pre) V.pre(x, c, t, E); continue; }
        if (solid < 1) {
          if (Math.random() < .14) c.ch = g();
          x.globalAlpha = show * (1 - solid) * (1 - gne); x.fillStyle = c.k === 'arm' ? BHI : '#A3A9B8';
          x.fillText(V.char ? V.char(c, t) : c.ch, c.px + 1.5, c.py + 1);
        }
        if (solid > 0 && crisp < 1) { x.globalAlpha = solid * (1 - crisp) * (1 - gne); x.fillStyle = COL[c.k]; const sz = (CELL - 2) * out3(solid); x.fillRect(c.px + (CELL - sz) / 2, c.py + (CELL - sz) / 2, sz, sz); }
      }
      // the finished F: at the reveal it glides to the hero logo's exact position and size, then hands over to it
      const crisp = seg(t, CRISP[0], CRISP[1]), fly = io(seg(t, REVEAL, REVEAL + FLY));
      if (fly > 0 && !target) {
        const st = document.querySelector('.stage');
        if (st) {
          const rs = ['.m-stem', '.m-tab', '.m-arm'].map(q => st.querySelector(q).getBoundingClientRect());
          const l = Math.min(...rs.map(r => r.left)), tp = Math.min(...rs.map(r => r.top)), sc = (Math.max(...rs.map(r => r.right)) - l) / 58;
          if (sc > 0) target = { cx: l + 29 * sc, cy: tp + 38 * sc, s: sc };
        }
      }
      const fS = target ? lerp(S, target.s, fly) : S, fcx = target ? lerp(cx, target.cx, fly) : cx, fcy = target ? lerp(cy, target.cy, fly) : cy;
      x.globalAlpha = crisp * (target ? 1 - seg(t, REVEAL + FLY, REVEAL + FLY + 280) : 1 - seg(t, REVEAL + 250, REVEAL + 750));
      if (x.globalAlpha > 0) KEYS.forEach(k => { x.fillStyle = COL[k]; x.beginPath(); F[k].forEach(([u, v], i) => { const px = fcx + (u - 60) * fS, py = fcy + (v - 61) * fS; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath(); x.fill(); });
      if (V.over) V.over(x, t, E);
      x.globalAlpha = 1;
      if (t >= REVEAL) handoff();
      if (t >= REVEAL + FLY || t >= END) root.classList.remove('intro-hold');
      if (t < END) requestAnimationFrame(step); else { root.classList.remove('intro-hold'); ld.remove(); }
    };
    // start once the code font is ready (at most 0.4 s), so characters never swap fonts mid-animation
    const ready = document.fonts && document.fonts.load ? Promise.race([document.fonts.load(FONT), new Promise(r => setTimeout(r, 400))]) : Promise.resolve();
    ready.then(() => requestAnimationFrame(step), () => requestAnimationFrame(step));
  };

  /* shared pieces */
  const glow = (x, px, py, r, a = 1, core = 'rgba(214,224,255,') => {
    const gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, core + (.85 * a) + ')'); gr.addColorStop(.3, `rgba(91,124,245,${.4 * a})`); gr.addColorStop(1, 'rgba(91,124,245,0)');
    x.globalAlpha = 1; x.fillStyle = gr; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
  };
  // a comet: bright head plus a tapering tail made of its recent positions
  const comet = (x, pos, t, { tail = 260, steps = 16, r = 22 } = {}) => {
    const prev = x.globalCompositeOperation; x.globalCompositeOperation = 'lighter';
    for (let i = steps; i >= 0; i--) { const q = pos(t - i * tail / steps); if (!q) continue; glow(x, q[0], q[1], r * (1 - i / steps * .75), (1 - i / steps) * (i ? .45 : 1)); }
    x.globalCompositeOperation = prev;
  };
  const F2S = ({ cx, cy, S }, u, v) => [cx + (u - 60) * S, cy + (v - 61) * S];
  const flowChar = (c, t) => { const f = c.k === 'stem' ? c.v + t / 38 : c.u - t / 38; return GLY[Math.abs(Math.floor(f / 2.2) * 7 + (c.k === 'stem' ? c.gx : c.gy) * 3) % GLY.length]; };
  const fallGlyph = (x, c, gne, { CELL }, drift = 0, colour = '#5B7CF5') => {
    if (gne < .35) { const s = CELL * (1 - gne / .35), o = (CELL - s) / 2; x.globalAlpha = 1; x.fillStyle = INK; x.fillRect(c.px + o, c.py + o, s + .6, s + .6); }
    if (gne > 0 && c.gl) { x.globalAlpha = (1 - gne) * .75; x.fillStyle = colour; x.fillText(c.ch, c.px + 1.5 + drift * gne, c.py + 1 + in2(gne) * 140); }
  };
  const streak = (x, from, to, p, w = 2) => {
    if (p <= 0 || p >= 1) return;
    const e = io(p), hx = lerp(from[0], to[0], e), hy = lerp(from[1], to[1], e), tx = lerp(from[0], to[0], Math.max(0, e - .28)), ty = lerp(from[1], to[1], Math.max(0, e - .28));
    const gr = x.createLinearGradient(tx, ty, hx, hy); gr.addColorStop(0, 'rgba(91,124,245,0)'); gr.addColorStop(1, 'rgba(214,224,255,.95)');
    x.globalAlpha = 1; x.strokeStyle = gr; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(tx, ty); x.lineTo(hx, hy); x.stroke();
    glow(x, hx, hy, 14, .8);
  };

  const VARIANTS = {
    /* 1 · Comet pour: the comet writes, liquid code pours in behind it; it streaks off and the screen falls from that corner */
    cometpour: {
      plan(c, { W, H }) { c.s = 200 + c.o * 950; c.r = c.s + 420 + c.r1 * 220; c.wd = ((W - c.px) / W * .62 + c.py / H * .38) * 820 + c.r2 * 90; },
      char: flowChar,
      over(x, t, E) {
        comet(x, tt => { const p = seg(tt, 200, 1150); return p > 0 && p < 1 ? F2S(E, ...penAt(p)) : null; }, t, { r: 26 });
        streak(x, F2S(E, 89, 31), [E.W + 80, -80], seg(t, 1950, 2550));
      },
      tile: (x, c, gne, E) => fallGlyph(x, c, gne, E), tileDur: 700,
    },
    /* 2 · Twin comets: white up the stem and out the small arm, blue along the top bar; they meet in a flash, then split away */
    twin: {
      plan(c, { W, H }) {
        const p = c.k === 'arm' ? (89 - c.u) / 58 : c.k ? Math.min(1, c.o / .6) : 0;
        c.s = 200 + p * 1000; c.r = c.s + 380 + c.r1 * 160;
        c.wd = Math.min(c.px / W + (H - c.py) / H, (W - c.px) / W * 1.4 + Math.abs(c.py - H * .4) / H) * 520 + c.r2 * 90;
      },
      char: flowChar,
      over(x, t, E) {
        comet(x, tt => { const p = seg(tt, 200, 1200); return p > 0 && p < 1 ? F2S(E, ...penAt(p * .6)) : null; }, t, { r: 22 });
        const prev = x.globalCompositeOperation; x.globalCompositeOperation = 'lighter';
        for (let i = 14; i >= 0; i--) { const p = seg(t - i * 18, 200, 1200); if (p > 0 && p < 1) { const [px, py] = F2S(E, 89 - p * 58, 31); glow(x, px, py, 22 * (1 - i / 19), (1 - i / 14) * (i ? .45 : 1), 'rgba(175,193,255,'); } }
        x.globalCompositeOperation = prev;
        const f = seg(t, 1150, 1500); if (f > 0 && f < 1) { const [px, py] = F2S(E, 39, 31); glow(x, px, py, 30 + 90 * f, 1 - f); }
        streak(x, F2S(E, 39, 97), [-80, E.H + 80], seg(t, 2000, 2600)); streak(x, F2S(E, 89, 31), [E.W + 80, F2S(E, 89, 31)[1] - 60], seg(t, 2000, 2600));
      },
      tile: (x, c, gne, E) => fallGlyph(x, c, gne, E), tileDur: 680,
    },
    /* 3 · Orbit: a comet spirals in, feeding code into the strokes, dives into the centre and ignites the F; slingshot and shockwave */
    orbit: {
      init(E) { E.orbit = tt => { const p = seg(tt, 0, 1500); if (p <= 0 || p >= 1) return null; const a = -Math.PI / 2 + io(p) * Math.PI * 2 * 1.6, r = lerp(78, 0, io(p)); return F2S(E, 60 + Math.cos(a) * r, 61 + Math.sin(a) * r * .9); }; },
      plan(c, { W, H, cx, cy }) { const d = Math.hypot(c.u - 60, c.v - 61); c.s = 250 + (1 - d / 44) * 1150 + c.r1 * 80; c.r = 1500 + c.r2 * 260; c.wd = Math.hypot(c.px - cx, c.py - cy) / Math.hypot(W, H) * 900 + c.r1 * 60; },
      char(c, t) { const f = Math.hypot(c.u - 60, c.v - 61) + t / 40; return GLY[Math.abs(Math.floor(f / 2) * 5 + c.gx + c.gy) % GLY.length]; },
      over(x, t, E) {
        comet(x, E.orbit, t, { r: 24, tail: 320, steps: 20 });
        const f = seg(t, 1480, 1900); if (f > 0 && f < 1) glow(x, E.cx, E.cy, 40 + 220 * out3(f), (1 - f) * .9);
        streak(x, [E.cx, E.cy], [E.W + 100, E.cy - 160], seg(t, 2550, 3050), 3);
        const w = seg(t, 2650, 3400); if (w > 0 && w < 1) { x.globalAlpha = (1 - w) * .5; x.strokeStyle = '#AFC1FF'; x.lineWidth = 2; x.beginPath(); x.arc(E.cx, E.cy, w * Math.hypot(E.W, E.H) * .6, 0, 7); x.stroke(); }
      },
      tile: (x, c, gne, E) => fallGlyph(x, c, gne, E), tileDur: 700,
    },
    /* 4 · Code current: a river of code flows across; a comet rides it writing the F; the current floods the screen and washes it away */
    current: {
      init(E) { E.band = Array.from({ length: Math.ceil(E.H / E.CELL) }, (_, i) => i); },
      plan(c, { W }) { const lx = 31, p = (c.u - lx) / 58; c.s = 300 + cl(p) * 950 + c.r1 * 60; c.r = c.s + 420 + c.r2 * 120; c.wd = c.px / W * 760 + c.r1 * 70; },
      char(c, t) { const f = c.u - t / 30; return GLY[Math.abs(Math.floor(f / 2.2) * 7 + c.gy * 3) % GLY.length]; },
      under(x, t, E) {
        const a = seg(t, 0, 400) * (1 - seg(t, 2300, 2700)); if (a <= .01) return;
        const { W, cy, S, CELL } = E, half = 46 * S;
        for (let gy = Math.floor((cy - half) / CELL); gy * CELL < cy + half; gy++) {
          const yy = gy * CELL, edge = 1 - Math.abs(yy - cy) / half; if (edge <= 0) continue;
          for (let gx = 0; gx * CELL < W; gx += 2) {
            const wave = Math.sin(gx * .09 + t / 500) * 6, f = gx * CELL - t * .32;
            x.globalAlpha = a * edge * .32; x.fillStyle = (gx + gy) % 9 === 0 ? '#AFC1FF' : '#3A4C9A';
            x.fillText(GLY[Math.abs(Math.floor(f / CELL) * 7 + gy * 5) % GLY.length], gx * CELL, yy + wave);
          }
        }
      },
      over(x, t, E) { comet(x, tt => { const p = seg(tt, 200, 1350); return p > 0 && p < 1 ? [lerp(-60, E.W + 60, p), E.cy + Math.sin(p * 9) * 10] : null; }, t, { r: 24, tail: 300 }); },
      tile(x, c, gne, { CELL }) {
        if (gne < .4) { const s = CELL * (1 - gne / .4), o = (CELL - s) / 2; x.globalAlpha = 1; x.fillStyle = INK; x.fillRect(c.px + o, c.py + o, s + .6, s + .6); }
        if (gne > 0 && c.gl) { x.globalAlpha = (1 - gne) * .6; x.fillStyle = '#5B7CF5'; x.fillText(c.ch, c.px + in2(gne) * 220, c.py + 1); }
      },
      tileDur: 720,
    },
    /* 5 · Ignition: a comet strikes the base of the F, liquid code surges up and along it; the screen bursts into falling embers */
    ignition: {
      plan(c, { W, H, cx, cy }) { c.s = 650 + c.o * 1100 + c.r1 * 50; c.r = c.s + 380 + c.r2 * 140; c.wd = Math.hypot(c.px - cx, c.py - cy) / Math.hypot(W, H) * 950 + c.r1 * 150; c.drift = (c.r2 - .5) * 70; },
      char: flowChar,
      over(x, t, E) {
        const hit = F2S(E, 39, 97);
        comet(x, tt => { const p = seg(tt, 0, 620); return p > 0 && p < 1 ? [lerp(E.W + 60, hit[0], in2(p)), lerp(-60, hit[1], in2(p))] : null; }, t, { r: 26, tail: 220 });
        const f = seg(t, 600, 1100);
        if (f > 0 && f < 1) { x.globalAlpha = (1 - f) * .8; x.strokeStyle = '#AFC1FF'; x.lineWidth = 2; x.beginPath(); x.ellipse(hit[0], hit[1], 20 + 160 * out3(f), (20 + 160 * out3(f)) * .35, 0, 0, 7); x.stroke(); glow(x, hit[0], hit[1], 60 * (1 - f) + 10, 1 - f); }
        const p = seg(t, 650, 1750); if (p > 0 && p < 1) { const [px, py] = F2S(E, ...penAt(p)); glow(x, px, py, 18, .7); }
      },
      tile(x, c, gne, E) {
        if (gne < .3) { const s = E.CELL * (1 - gne / .3), o = (E.CELL - s) / 2; x.globalAlpha = 1; x.fillStyle = INK; x.fillRect(c.px + o, c.py + o, s + .6, s + .6); }
        if (gne > 0 && c.gl) { x.globalAlpha = (1 - gne) * .85; x.fillStyle = gne < .5 ? '#C6D4FF' : '#5B7CF5'; x.fillText(c.ch, c.px + 1.5 + c.drift * gne, c.py + 1 - Math.sin(gne * Math.PI) * 24 + in2(gne) * 160); }
      },
      tileDur: 760,
    },
  };
})();
