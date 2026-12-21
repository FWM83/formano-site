/* Orbital Monolith.
   A tower built from the folded F stands on a reflective floor. Scroll drives the camera up a slow spiral around it.
   Each section is a real DOM panel set into a face of the tower; when the camera reaches its level the panel slides
   out and hinges round to face the camera (landing at scale 1, so text is crisp). Leaving, it folds back in, and
   pieces of it slide along the tower's seams to the next level, where they become parts of the next panel.
   The tower, floor, reflections, ring and seams are one Canvas 2D (#space); travelling pieces are a second (#fx).
   Both canvases and the CSS transforms share one hand-written camera, so DOM and canvas line up exactly.
   boot.js picks the mode before first paint: html.deep (the journey) or html.flat (phones, small screens, reduced
   motion: the same panels as a plain page), and html.intro / html.emerge for the arrival. Nothing is stored in the browser. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = root.classList.contains('reduce'), flat = !root.classList.contains('deep');
  const FLATQ = '(prefers-reduced-motion: reduce), (max-width: 900px), (max-height: 560px)';   // same test as boot.js
  if (flat) root.classList.add('flat');
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = t => t * t * (3 - 2 * t);
  const sm = t => t * t * t * (t * (t * 6 - 15) + 10);
  const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const eout = t => 1 - Math.pow(1 - t, 3);
  const now = () => performance.now();
  const DEG = Math.PI / 180;
  const angD = (a, b) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
  history.scrollRestoration = 'manual';

  /* ---------------- content data (from the live site) ---------------- */
  const QA = [
    { q: 'Which team adopted Copilot fastest?', bars: ['IT'], a: 'IT leads at 67% weekly active use, up 9 points since November [1]. Advisory follows at 52% [1]. Operations is the only team below 30% [2], mostly because its licenses arrived last [3].' },
    { q: 'What did the rollout save?', bars: ['IT', 'Advisory', 'Audit', 'Tax', 'Finance', 'Ops'], a: 'Active users report saving 2.4 hours a week on average [4], about 1,400 hours a week across 583 active users [1]. Treat it as directional: it comes from a survey, not system logs [4].' },
    { q: 'What should we fix first?', bars: ['Ops'], a: 'Start with Operations: 22 of 76 licensed seats are active [2], and the team asked for workflow-specific training in the pulse survey [4]. A two-week enablement sprint there lifts the firm-wide rate fastest [1].' },
  ];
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
  const BARS = [['IT', 67], ['Advisory', 52], ['Audit', 41], ['Tax', 38], ['Finance', 34], ['Ops', 29]];
  const NAMES = ['Home', 'About', 'Projects', 'Toolkit', 'Ask the data', 'Résumé', 'Contact', 'Summit'];
  const TIMELINE = [['2024', 'BS Finance, Minor in Accounting'], ['Jun 2024', 'Baker Tilly US · Risk Advisory'], ['2025', 'Master of Accountancy'], ['Jan 2026', 'Plante Moran · Staff, Assurance']];

  /* ---------------- the monolith (world units; y up; the F faces +z) ---------------- */
  const HW = 600, H_STEM = 4350, H_TOP = 5550;
  const ARM = [[600, 3000], [2700, 3000], [2175, 1950], [600, 1950]];
  const OVH = [[600, 5550], [3750, 5550], [3150, 4350], [600, 4350]];
  const DOOR = { s0: -210, s1: 210, y0: 0, y1: 540 };
  const build = { h: H_TOP, arm: 1, top: 1, blue: 1, seam: -1 };
  let doorOpen = 0, sendLight = null, dive = 0;

  // camera keyframes per level: azimuth (deg), height, orbit radius, pitch (deg), orbit centre x
  const KF = [
    { th: 25, y: 520, R: 5600, rho: 2.5, ox: 0 },
    { th: -30, y: 1300, R: 5600, rho: 0, ox: 0 },
    { th: -85, y: 2050, R: 5600, rho: 0, ox: 0 },
    { th: -140, y: 3300, R: 5600, rho: -9, ox: 0 },
    { th: -195, y: 3450, R: 5600, rho: 0, ox: 0 },
    { th: -250, y: 4050, R: 5600, rho: 0, ox: 0 },
    { th: -305, y: 7900, R: 7400, rho: -18, ox: 0 },
    { th: -360, y: 2900, R: 17500, rho: 0, ox: 1575 },
  ];
  const N = KF.length;
  // where each panel is set into the tower when closed
  const DOCK = [
    { f: 0, s: 0, y: 1010, mw: 720, mh: 480 }, { f: 0, s: 0, y: 1700, mw: 760, mh: 520 }, { f: 270, s: 0, y: 2100, mw: 760, mh: 520 },
    { f: 180, s: 0, y: 2700, mw: 700, mh: 520 }, { f: 180, s: 0, y: 3420, mw: 760, mh: 520 }, { f: 90, s: 0, y: 3960, mw: 760, mh: 520 },
    { roof: true, x: 120, z: 120, mw: 900, mh: 900 }, { f: 0, s: 0, y: 610, mw: 760, mh: 70 },
  ];
  const WINDOWS = [0, 1, 2, 3].map(j => ({ s: 250, y: 3450 + 300 - j * 200, w: 150, h: 120 }));

  const stage = $('#stage'), spacer = $('#spacer'), space = $('#space'), fx = $('#fx');
  const sc = space.getContext('2d'), fc = fx.getContext('2d');
  let vw = 0, vh = 0, dpr = 1, FL = 1500, stepPx = 800;
  const P = $$('.panel').map((el, i) => ({ el, i, pc: $('.pc', el), w: 0, h: 0, fit: 1, sx: 0, sy: 0, sig: 1, vis: null, live: null, tf: '', op: -1, co: -1, zi: -1 }));

  /* ---------------- camera ---------------- */
  const C = { x: 0, y: 0, z: 0, r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, -1], cx: 0, cy: 0, my: 1 };
  function setCam(p, cam = C) {
    const cp = Math.cos(p.rho), sp = Math.sin(p.rho), cs = Math.cos(p.psi), sn = Math.sin(p.psi);
    cam.f = [cp * sn, sp, cp * cs]; cam.r = [-cs, 0, sn]; cam.u = [-sp * sn, cp, -sp * cs];
    cam.x = p.x; cam.y = p.y; cam.z = p.z; cam.cx = vw * p.lx; cam.cy = vh * p.ly; cam.th = p.th;
    return cam;
  }
  function orbitPose(k) {
    const th = k.th * DEG;
    return { x: k.ox + k.R * Math.sin(th), y: k.y, z: k.R * Math.cos(th), psi: th + Math.PI, rho: k.rho * DEG, lx: k.lx, ly: k.ly, th: k.th };
  }
  function pathPose(u) {
    const i = Math.min(N - 2, Math.max(0, Math.floor(u))), e = clamp(u - i), a = KF[i], b = KF[i + 1];
    const l = sm(e), ly = sm(clamp(e * 1.15 - .08));
    const breath = i < N - 2 ? Math.sin(Math.PI * e) : 0;
    let lx = lerp(a.lx, b.lx, l); lx += (.6 - lx) * .75 * breath;
    return orbitPose({ th: lerp(a.th, b.th, l), y: lerp(a.y, b.y, ly), R: Math.exp(lerp(Math.log(a.R), Math.log(b.R), l)) + 900 * breath,
      rho: lerp(a.rho, b.rho, l), ox: lerp(a.ox, b.ox, l), lx, ly: lerp(a.ly, b.ly, l) });
  }
  const KC = [];   // keyframe cameras (for the panels' open poses)

  // view transform into a scratch vector
  const V3 = [0, 0, 0];
  function view(x, y, z, o = V3, cam = C) {
    const dx = x - cam.x, dy = y * cam.my - cam.y, dz = z - cam.z;
    o[0] = dx * cam.r[0] + dy * cam.r[1] + dz * cam.r[2];
    o[1] = dx * cam.u[0] + dy * cam.u[1] + dz * cam.u[2];
    o[2] = dx * cam.f[0] + dy * cam.f[1] + dz * cam.f[2];
    return o;
  }
  const NEAR = 30;
  const PX = new Float32Array(64), PY = new Float32Array(64);
  let pn = 0;
  // build a projected polygon (near-clipped) from world points; returns vertex count
  const VB = Array.from({ length: 32 }, () => [0, 0, 0]), VC = Array.from({ length: 64 }, () => [0, 0, 0]);
  function projPoly(pts) {
    const n = pts.length;
    for (let i = 0; i < n; i++) view(pts[i][0], pts[i][1], pts[i][2], VB[i]);
    let m = 0;
    for (let i = 0; i < n; i++) {
      const a = VB[i], b = VB[(i + 1) % n], ain = a[2] >= NEAR, bin = b[2] >= NEAR;
      if (ain) { VC[m][0] = a[0]; VC[m][1] = a[1]; VC[m][2] = a[2]; m++; }
      if (ain !== bin) { const t = (NEAR - a[2]) / (b[2] - a[2]); VC[m][0] = lerp(a[0], b[0], t); VC[m][1] = lerp(a[1], b[1], t); VC[m][2] = NEAR; m++; }
    }
    for (let i = 0; i < m; i++) { PX[i] = C.cx + FL * VC[i][0] / VC[i][2]; PY[i] = C.cy - FL * VC[i][1] / VC[i][2]; }
    pn = m; return m;
  }
  function pathPoly(c) { c.beginPath(); for (let i = 0; i < pn; i++) i ? c.lineTo(PX[i], PY[i]) : c.moveTo(PX[i], PY[i]); c.closePath(); }
  const S2 = [0, 0, 0];
  function proj(x, y, z) { const v = view(x, y, z, S2); if (v[2] < NEAR) return null; return [C.cx + FL * v[0] / v[2], C.cy - FL * v[1] / v[2], FL / v[2]]; }
  const LA = [0, 0, 0], LB = [0, 0, 0];
  function line(c, ax, ay, az, bx, by, bz) {
    view(ax, ay, az, LA); view(bx, by, bz, LB);
    if (LA[2] < NEAR && LB[2] < NEAR) return false;
    if (LA[2] < NEAR) { const t = (NEAR - LA[2]) / (LB[2] - LA[2]); for (let k = 0; k < 3; k++) LA[k] = lerp(LA[k], LB[k], t); }
    else if (LB[2] < NEAR) { const t = (NEAR - LB[2]) / (LA[2] - LB[2]); for (let k = 0; k < 3; k++) LB[k] = lerp(LB[k], LA[k], t); }
    c.moveTo(C.cx + FL * LA[0] / LA[2], C.cy - FL * LA[1] / LA[2]); c.lineTo(C.cx + FL * LB[0] / LB[2], C.cy - FL * LB[1] / LB[2]);
    return true;
  }
  const facing = (nx, ny, nz, px, py, pz) => nx * (C.x - px) + ny * (C.y * C.my - py) + nz * (C.z - pz) > 0;

  // a point on a face of the stem: face azimuth f (deg), s along the face (screen-right when facing it), height y
  function faceBasis(f) { const a = f * DEG; return { n: [Math.sin(a), 0, Math.cos(a)], t: [Math.cos(a), 0, -Math.sin(a)] }; }
  const FB = { 0: faceBasis(0), 90: faceBasis(90), 180: faceBasis(180), 270: faceBasis(270) };
  const facePt = (f, s, y, off = 0) => { const b = FB[f]; return [b.n[0] * (HW + off) + b.t[0] * s, y, b.n[2] * (HW + off) + b.t[2] * s]; };

  /* ---------------- measuring ---------------- */
  function localRect(el, panel) {
    let x = 0, y = 0, n = el;
    while (n && n !== panel) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }
  let gTops = [];
  function measure() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [space, fx]) { c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr); }
    sc.setTransform(dpr, 0, 0, dpr, 0, 0); fc.setTransform(dpr, 0, 0, dpr, 0, 0);
    FL = Math.round(vh * 1.9);
    if (flat) return;
    const left = vw > 1100 ? 160 : 140;
    for (const p of P) {
      p.w = p.el.offsetWidth; p.h = p.el.offsetHeight;
      const room = p.i === 7 ? vw - 60 : vw - left - 40;
      p.fit = Math.min(1, room / p.w, (vh - 120) / p.h);
      p.sx = p.i === 7 ? vw / 2 : left + p.w * p.fit / 2;
      p.sy = p.i === 7 ? vh - 62 - p.h * p.fit / 2 : 32 + vh / 2;
      const d = DOCK[p.i]; p.sig = Math.min(d.mw / p.w, d.mh / p.h);
    }
    KF.forEach((k, i) => {
      const right = P[i].sx + P[i].w * P[i].fit / 2;
      k.lx = i === 7 ? .5 : i === 3 ? clamp((right + 260) / vw, .6, .87) : clamp((right + 210) / vw, .6, .87);
      k.ly = i === 7 ? .45 : .5 + 16 / vh;
      KC[i] = setCam(orbitPose(k), { my: 1 });
    });
    stepPx = Math.round(vh * 1.05);
    spacer.style.height = (vh + stepPx * (N - 1)) + 'px';
    for (const t of tools) { t.__w = t.offsetWidth; t.__h = t.offsetHeight; }
    measureParts();
    const g = $$('.gauge a');
    gTops = g.map(a => a.offsetTop + a.offsetParent.offsetTop + a.offsetHeight / 2 - 7);
  }

  /* ---------------- panel poses: closed in the tower → open facing the camera ---------------- */
  function closedPose(i) {
    const d = DOCK[i], p = P[i];
    if (d.roof) {
      const th = KF[i].th * DEG, nrm = [0, 1, 0], U = [Math.cos(th), 0, -Math.sin(th)];
      return { c: [d.x, H_TOP + 4, d.z], phi: KF[i].th, el: 90, sig: p.sig, n: nrm };
    }
    const c = facePt(d.f, d.s, d.y, 4);
    return { c, phi: d.f, el: 0, sig: p.sig, n: FB[d.f].n };
  }
  function openPose(i) {
    const k = KC[i], p = P[i], dd = FL / p.fit;
    const ox = (p.sx - k.cx) * dd / FL, oy = -(p.sy - k.cy) * dd / FL;
    const c = [0, 1, 2].map(j => [k.x, k.y, k.z][j] + k.f[j] * dd + k.r[j] * ox + k.u[j] * oy);
    return { c, phi: KF[i].th, el: -KF[i].rho, sig: 1 };
  }
  const CP = [], OP = [];
  function poseAt(i, o, out) {
    const a = CP[i], b = OP[i];
    const ro = ss(clamp((o - .12) / .88));
    const phi = (a.phi + angD(a.phi, b.phi) * ro) * DEG, el = lerp(a.el, b.el, ro) * DEG;
    const ce = Math.cos(el), Nn = [ce * Math.sin(phi), Math.sin(el), ce * Math.cos(phi)];
    const U = [Math.cos(phi), 0, -Math.sin(phi)];
    const Vv = [Nn[1] * U[2] - Nn[2] * U[1], Nn[2] * U[0] - Nn[0] * U[2], Nn[0] * U[1] - Nn[1] * U[0]];
    // slide out along the face normal first, then swing round to the open position
    const q = eio(o), m = 1 - q, push = 1100;
    const c = [0, 1, 2].map(j => m * m * a.c[j] + 2 * m * q * (a.c[j] + a.n[j] * push) + q * q * b.c[j]);
    out.c = c; out.U = U; out.V = Vv; out.N = Nn; out.sig = lerp(a.sig, b.sig, q);
    return out;
  }
  const worldOf = (pose, w, h, ex, ey, off = 0) => [0, 1, 2].map(j => pose.c[j] + pose.sig * ((ex - w / 2) * pose.U[j] - (ey - h / 2) * pose.V[j]) + pose.N[j] * off);

  /* ---------------- scroll → level parameter u ---------------- */
  let camU = 0, tgtU = 0, override = null, autoScroll = null, lastT = now();
  let introOpen = null, forceOpen = null;
  function uFromScroll(y) {
    const raw = clamp(y / stepPx, 0, N - 1), i = Math.min(N - 2, Math.floor(raw)), f = raw - i;
    return i + sm(clamp((f - .08) / .84));
  }
  function goStop(i, dur, lin = false) {
    if (flat) { P[i].el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); return Promise.resolve(); }
    const from = scrollY, to = i * stepPx;
    dur = dur || Math.min(3400, 1300 + 420 * Math.abs(to - from) / stepPx);
    return new Promise(res => { autoScroll = { from, to, t0: now(), dur, res, lin }; });
  }
  function stepAuto(t) {
    if (!autoScroll) return;
    const k = clamp((t - autoScroll.t0) / autoScroll.dur);
    scrollTo(0, Math.round(lerp(autoScroll.from, autoScroll.to, autoScroll.lin ? k : eio(k))));
    if (k >= 1) { const r = autoScroll.res; autoScroll = null; r(); }
  }
  let snapT = 0;
  addEventListener('scroll', () => {
    if (flat || autoScroll || override) return;
    clearTimeout(snapT);
    snapT = setTimeout(() => { const raw = scrollY / stepPx, f = raw - Math.floor(raw); if (f > .03 && f < .97) goStop(Math.round(raw), 900); }, 240);
  }, { passive: true });

  function openOf(i, u = camU) {
    if (forceOpen && forceOpen[i] !== undefined) return forceOpen[i];
    if (introOpen !== null) return i === 0 ? introOpen : 0;
    const d = u - i;
    if (d <= -1 || d >= 1) return 0;
    if (d < 0) return sm(clamp((d + 1 - .62) / .38));
    return 1 - sm(clamp(d / .36));
  }
  function contentOf(i, u = camU) {
    if (forceOpen && forceOpen[i] !== undefined) return clamp((forceOpen[i] - .9) / .1);
    if (introOpen !== null) return i === 0 ? clamp((introOpen - .88) / .12) : 0;
    const d = u - i;
    if (d <= -1 || d >= 1) return 0;
    if (d < 0) return sm(clamp((d + 1 - .95) / .05));
    return 1 - sm(clamp(d / .045));
  }

  /* ---------------- toolkit: blocks on a ring that orbits the tower ---------------- */
  const tools = $$('.tool');
  const GROUPC = ['#AFC1FF', '#5B7CF5', '#8FA0C8', '#4D6BD8'];
  const slot = []; { let pos = 0, g = -1; tools.forEach((t, k) => { const gi = +t.closest('.group').dataset.g; if (g !== -1 && gi !== g) pos += .6; g = gi; slot[k] = pos; pos += 1; t.style.setProperty('--g', GROUPC[gi]); t.__g = gi; }); var SLOTS = pos + .6; }
  const STEP = Math.PI * 2 / SLOTS, RR = 1450, CHIP = 3.0;
  const ringY = () => KF[3].y - 1150;
  const kIndex = k => tools.findIndex(t => t.dataset.k === k);
  let sel = kIndex('cc'), ringA = 0, ringTw = null, ringHover = false;
  const FRONT = () => (KF[3].th + 16) * DEG;   // the selected block parks just right of the camera's line of sight
  function spinTo(k, dur = 1400) {
    let target = FRONT() - slot[k] * STEP;
    while (target - ringA > Math.PI) target -= Math.PI * 2;
    while (ringA - target > Math.PI) target += Math.PI * 2;
    ringTw = { from: ringA, to: target, t0: now(), dur };
  }
  function stepRing(t, dt) {
    if (ringTw) { const k = clamp((t - ringTw.t0) / ringTw.dur); ringA = lerp(ringTw.from, ringTw.to, eout(k)); if (k >= 1) ringTw = null; }
    else if (!ringHover && !reduce) ringA += dt * .018;
  }
  const iCat = $('#iCat'), iName = $('#iName'), iText = $('#iText'), iTags = $('#iTags'), inBody = $('#inBody');
  const legend = $$('.legend button');
  function inspect(k, spin = true) {
    const [cat, name, text, tg] = KIT[tools[k].dataset.k];
    sel = k;
    iCat.textContent = cat; iName.textContent = name; iText.textContent = text;
    iTags.innerHTML = tg.map(x => `<span>${x}</span>`).join('');
    inBody.classList.remove('swap'); void inBody.offsetWidth; inBody.classList.add('swap');
    tools.forEach((t, i) => t.setAttribute('aria-pressed', String(i === k)));
    legend.forEach(b => b.classList.toggle('on', +b.dataset.g === tools[k].__g));
    if (spin && !flat) spinTo(k);
  }
  tools.forEach((t, k) => {
    t.addEventListener('click', () => inspect(k));
    t.addEventListener('focus', () => { if (sel !== k) inspect(k); });   // tabbing along the ring turns it to the focused tool
    t.addEventListener('mouseenter', () => { ringHover = true; }); t.addEventListener('mouseleave', () => { ringHover = false; });
  });
  legend.forEach(b => b.addEventListener('click', () => inspect(tools.findIndex(t => t.__g === +b.dataset.g))));
  inspect(sel, false);
  ringA = FRONT() - slot[sel] * STEP;
  // on the journey the tools ride a ring around the tower; they sit right after the toolkit panel so Tab order still follows it
  if (!flat) P[3].el.after(...tools);

  /* ---------------- ask the data ---------------- */
  const svgNS = 'http://www.w3.org/2000/svg', barsSvg = $('#bars'), barEls = [];
  const BASE = 128, BW = 26, EX = 10, EY = 6;
  BARS.forEach(([tn, v], i) => {
    const x = 10 + i * 44, hh = v / 70 * 100, y = BASE - hh;
    const g = document.createElementNS(svgNS, 'g'); g.setAttribute('class', 'bar'); g.dataset.t = tn;
    g.innerHTML = `<polygon class="s" points="${x + BW},${y} ${x + BW + EX},${y - EY} ${x + BW + EX},${BASE - EY} ${x + BW},${BASE}"/>` +
      `<polygon class="t" points="${x},${y} ${x + EX},${y - EY} ${x + BW + EX},${y - EY} ${x + BW},${y}"/>` +
      `<polygon class="f" points="${x},${y} ${x + BW},${y} ${x + BW},${BASE} ${x},${BASE}"/>`;
    g.style.transitionDelay = (i * 70) + 'ms';
    barsSvg.appendChild(g); barEls.push(g);
    const vt = document.createElementNS(svgNS, 'text'); vt.setAttribute('class', 'v'); vt.setAttribute('x', x + 2); vt.setAttribute('y', y - 12); vt.textContent = v + '%'; barsSvg.appendChild(vt);
    const l = document.createElementNS(svgNS, 'text'); l.setAttribute('x', x); l.setAttribute('y', 148); l.textContent = ['IT', 'Adv', 'Aud', 'Tax', 'Fin', 'Ops'][i]; barsSvg.appendChild(l);
  });
  { const b = document.createElementNS(svgNS, 'line'); b.setAttribute('x1', 0); b.setAttribute('x2', 280); b.setAttribute('y1', BASE + .5); b.setAttribute('y2', BASE + .5); b.setAttribute('stroke', 'rgba(238,240,245,.14)'); barsSvg.appendChild(b); }
  const chips = $$('.chip'), ans = $('#answer'), qEl = $('#q'), srcs = $$('.src');
  let run = 0, asked = false, hotSrc = 0;
  const winGlow = new Float32Array(4);
  const hot = n => { hotSrc = +n || 0; srcs.forEach(s => s.classList.toggle('hot', s.dataset.s === String(n))); };
  const render = (text, done) => { ans.innerHTML = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\[(\d)\]/g, (m, n) => `<button class="cite" data-c="${n}" aria-label="Source ${n}">${n}</button>`) + (done ? '' : '<span class="caret" aria-hidden="true"></span>'); };
  function ask(i) {
    asked = true;
    const id = ++run, item = QA[i];
    chips.forEach((c, k) => c.setAttribute('aria-pressed', String(k === i)));
    qEl.textContent = item.q; barEls.forEach(b => b.classList.toggle('on', item.bars.includes(b.dataset.t))); hot(null);
    if (reduce) { render(item.a, true); return; }
    const words = item.a.split(' '); let n = 0;
    (function step() {
      if (id !== run) return;
      const shown = words.slice(0, ++n).join(' ');
      render(shown, n >= words.length);
      const last = shown.match(/\[(\d)\][^\[]*$/); if (last) hot(last[1]);
      if (n < words.length) setTimeout(step, 55 + Math.random() * 40); else setTimeout(() => { if (id === run) hot(null); }, 1500);
    })();
  }
  chips.forEach((c, i) => c.addEventListener('click', () => ask(i)));
  ans.addEventListener('mouseover', e => { const c = e.target.closest('.cite'); if (c) hot(c.dataset.c); });
  ans.addEventListener('mouseout', e => { if (e.target.closest('.cite')) hot(null); });
  ans.addEventListener('focusin', e => { const c = e.target.closest('.cite'); if (c) hot(c.dataset.c); });
  srcs.forEach(s => { s.addEventListener('mouseenter', () => hot(s.dataset.s)); s.addEventListener('mouseleave', () => hot(null)); });
  render('', true);

  /* ---------------- contact ---------------- */
  // Checked here and again by the contact endpoint (a Cloudflare Worker), which stores the inquiry and emails Matthew.
  const form = $('#inq'), done = $('.inq-done', form), sendBtn = $('#send'), status = $('.inq-status', form);
  const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,24}$/i, PHONE_RE = /^[+()\d\s.\-]{7,25}$/;
  const FIELDS = ['name', 'email', 'phone', 'subject', 'message'];
  const shownAt = now();
  const setErr = (name, msg) => {
    const f = $(`.err[data-for="${name}"]`, form); if (!f) return;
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
  $$('input,textarea', form).forEach(el => el.addEventListener('input', () => setErr(el.name, '')));
  function sent(v) {
    // the message launches from the roof as a point of light, then the sent state settles in
    form.classList.add('launch');
    if (!flat) { const r = localRect(sendBtn, P[6].el); sendLight = { t0: now(), ex: r.x + r.w / 2, ey: r.y + r.h / 2 }; }
    setTimeout(() => {
      const body = $('.inq-body', form); if (flat) body.hidden = true; else { body.style.visibility = 'hidden'; body.setAttribute('aria-hidden', 'true'); }
      $('[data-name]', done).textContent = v.name ? ', ' + v.name.split(/\s+/)[0] : '';
      $('[data-email]', done).textContent = v.email;
      done.hidden = false; done.focus({ preventScroll: true });
    }, flat ? 300 : 900);
  }
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (sendBtn.disabled) return;
    const fd = new FormData(form), v = {};
    for (const k of [...FIELDS, 'website']) v[k] = String(fd.get(k) || '').trim();
    const errs = check(v);
    FIELDS.forEach(k => setErr(k, errs[k]));
    status.className = 'inq-status'; status.textContent = '';
    if (Object.keys(errs).length) { form.querySelector(`[name="${Object.keys(errs)[0]}"]`).focus({ preventScroll: !flat }); return; }
    const endpoint = form.dataset.endpoint;
    const fail = msg => { status.className = 'inq-status bad'; status.textContent = msg; sendBtn.disabled = false; sendBtn.textContent = 'Send message'; };
    if (!endpoint) return fail('The form is not connected yet. Please email matthew@formano.ai.');
    sendBtn.disabled = true; sendBtn.textContent = 'Sending…';
    try {
      const r = await fetch(endpoint + '/inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...v, elapsed: Math.round(now() - shownAt) }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) { sent(v); return; }
      if (r.status === 422 && j.fields) { Object.entries(j.fields).forEach(([k, m]) => setErr(k, m)); sendBtn.disabled = false; sendBtn.textContent = 'Send message'; return; }
      fail(j.message || 'Something went wrong. Please try again, or email matthew@formano.ai.');
    } catch (_) { fail('Could not reach the server. Please try again, or email matthew@formano.ai.'); }
  });
  const toastEl = $('#toast'); let toastT = 0;
  const toast = msg => { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 1800); };
  $('#copyMail').addEventListener('click', async e => {
    const label = $('span', e.currentTarget);
    try { await navigator.clipboard.writeText('matthew@formano.ai'); label.textContent = 'Copied'; toast('Email copied'); setTimeout(() => { label.textContent = 'Copy email'; }, 2400); }
    catch (_) { location.href = 'mailto:matthew@formano.ai'; }
  });
  // email links: also copy the address, so something useful happens even when no mail app is set up
  $$('a[href^="mailto:"]').forEach(a => a.addEventListener('click', () => {
    if (navigator.clipboard) navigator.clipboard.writeText('matthew@formano.ai').then(() => toast('Email address copied · opening your mail app'), () => {});
  }));

  /* ---------------- navigation, the door ---------------- */
  $$('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goStop(+a.dataset.go); }));
  let leaving = false;
  const plainClick = e => e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;   // new-tab clicks keep the browser's behaviour
  $$('[data-door]').forEach(a => a.addEventListener('click', e => { if (!plainClick(e)) return; e.preventDefault(); enterDoor(a.getAttribute('href')); }));
  function enterDoor(url) {
    if (leaving) return; leaving = true;
    if (flat) { location.href = url; return; }
    const go = () => {
      const from = pathPose(camU), to = { x: 0, y: 280, z: HW - 160, psi: Math.PI, rho: 0, lx: .5, ly: .5 };
      const wo = $('.whiteout'); wo.style.transition = 'none';
      override = { t0: now(), dur: 2600, fn: k => {
        dive = k;
        forceOpen = { 7: 1 - sm(clamp(k / .18)) };
        doorOpen = ss(clamp((k - .12) / .4));
        wo.style.opacity = ss(clamp((k - .8) / .2)).toFixed(3);
        const m = k < .5 ? eio(k * 2) * .5 : .5 + .5 * (1 - Math.pow(1 - (k - .5) * 2, 1.4));
        const mm = Math.pow(k, 1.35);
        return { x: lerp(from.x, to.x, eio(k)), y: lerp(from.y, to.y, eio(k)), z: lerp(from.z, to.z, mm < 1 ? eio(mm) : 1), psi: from.psi + angD(from.psi / DEG, to.psi / DEG) * DEG * eio(k),
          rho: lerp(from.rho, 0, eio(k)), lx: lerp(from.lx, .5, eio(k)), ly: lerp(from.ly, .5, eio(k)), th: 0, m };
      }, end: () => { location.href = url; } };
    };
    if (Math.abs(camU - 7) > .02) goStop(7, 1800).then(go); else go();
  }
  // keyboard: focusing anything in a panel (or a tool on the ring) brings the camera to its level
  stage.addEventListener('focusin', e => {
    if (flat || override) return;
    const p = e.target.closest('.panel'), i = p ? +p.dataset.i : e.target.closest('.tool') ? 3 : -1;
    if (i < 0) return;
    if (Math.abs(tgtU - i) > .01 && !(autoScroll && autoScroll.to === i * stepPx)) goStop(i, 1200);
  });

  /* ---------------- pieces: what each panel hands up the tower to the next ---------------- */
  const T = [
    [['.hero .facts > div:nth-child(1)', '.about .focus li:nth-child(1)'], ['.hero .facts > div:nth-child(2)', '.about .focus li:nth-child(2)'],
     ['.hero .facts > div:nth-child(3)', '.about .focus li:nth-child(3)'], ['.hero .cta .primary', '.about .focus li:nth-child(4)'], ['.hero h1', '.about h2']],
    [['.about .focus li:nth-child(1)', '.work .bay:nth-child(1)'], ['.about .focus li:nth-child(2)', '.work .bay:nth-child(2)'],
     ['.about .focus li:nth-child(3)', '.work .bay:nth-child(3)'], ['.about h2', '.work h2']],
    [['.work .bay:nth-child(1)', '.kit .inspector'], ['.work .bay:nth-child(2)', '.kit .legend'], ['.work .bay:nth-child(3)', '.kit h2']],
    [['.kit .inspector', '.askp .console'], ['.kit .legend', '.askp .chips'], ['.kit h2', '.askp h2']],
    [['.askp .chips', '.cvp .cvc:nth-child(1)'], ['.askp .console', '.cvp .cvc:nth-child(2)'], ['.askp .card:nth-child(1)', '.cvp .cvc:nth-child(3)'],
     ['.askp .card:nth-child(2)', '.cvp .cvc:nth-child(4)'], ['.askp h2', '.cvp h2']],
    [['.cvp .cvc:nth-child(1)', '.contactp .cintro'], ['.cvp .cvc:nth-child(2)', '.contactp .f2:nth-child(1)'], ['.cvp .cvc:nth-child(3)', '.contactp .f2:nth-child(2)'],
     ['.cvp .cvc:nth-child(4)', '.contactp .inq-body > .fld']],
    [['.contactp .cintro', '.endp .fl'], ['.contactp .inq', '.endp .enter'], ['.contactp .f2', '.endp .copy']],
  ];
  const PIECES = [];
  // perimeter parameter of the square stem: 0..4800, faces 0, 90, 180, 270 in turn
  function perimOf(x, z) {
    if (z >= Math.abs(x)) return x + 600;
    if (x >= Math.abs(z)) return 1200 + (-z) + 600;
    if (z <= -Math.abs(x)) return 2400 + (-x) + 600;
    return 3600 + z + 600;
  }
  function perimPt(Pp, y) { Pp = ((Pp % 4800) + 4800) % 4800; let k = Math.floor(Pp / 1200); if (k > 3) k = 3; const s = Pp - k * 1200 - 600; return facePt(k * 90, s, y, 3); }
  const wrapD = d => { d = ((d % 4800) + 4800) % 4800; return d > 2400 ? d - 4800 : d; };
  function surfPath(A, B, roofA, roofB) {
    const pts = [];
    const edgeOf = p => { const ax = Math.abs(p[0]), az = Math.abs(p[2]); return ax > az ? [Math.sign(p[0]) * HW, H_TOP, p[2]] : [p[0], H_TOP, Math.sign(p[2]) * HW]; };
    let a = A, b = B;
    pts.push([...A]);
    if (roofA) { a = edgeOf(A); pts.push(a); }
    if (roofB) b = edgeOf(B);
    const pa = perimOf(a[0], a[2]), pb = perimOf(b[0], b[2]), d = wrapD(pb - pa);
    let climb = d >= 0 ? Math.ceil((pa + 1) / 400) * 400 : Math.floor((pa - 1) / 400) * 400;
    if (Math.abs(d) < 400) climb = Math.round(pa / 400) * 400 === Math.round(pa) ? Math.round(pa / 400) * 400 : (d >= 0 ? Math.ceil(pa / 400) * 400 : Math.floor(pa / 400) * 400);
    if (roofB) { climb = Math.round(pb / 1200) * 1200; }
    if (roofA) climb = pa;
    pts.push(perimPt(climb, a[1])); pts.push(perimPt(climb, b[1]));
    const dd = wrapD(pb - climb), sg = Math.sign(dd);
    let cur = climb;
    while (Math.abs(wrapD(pb - cur)) > 1) {
      const nextCorner = sg > 0 ? Math.floor(cur / 1200 + 1e-6) * 1200 + 1200 : Math.ceil(cur / 1200 - 1e-6) * 1200 - 1200;
      if (Math.abs(wrapD(nextCorner - cur)) >= Math.abs(wrapD(pb - cur))) { cur = pb; pts.push(perimPt(pb, b[1])); }
      else { cur = nextCorner; pts.push(perimPt(cur, b[1])); }
      if (pts.length > 12) break;
    }
    if (roofB) pts.push([...B]);
    else pts.push([...B]);
    // segment lengths and normals
    const segs = []; let L = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      const p = pts[k], q = pts[k + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
      let n;
      if (mid[1] > H_TOP - 2 && Math.abs(mid[0]) < HW + 1 && Math.abs(mid[2]) < HW + 1 && (p[1] > H_TOP - 2 && q[1] > H_TOP - 2)) n = [0, 1, 0];
      else { const pp = perimOf(mid[0], mid[2]); const fk = Math.min(3, Math.floor((((pp % 4800) + 4800) % 4800) / 1200)); n = FB[fk * 90].n; }
      segs.push({ p, q, l, L0: L, n }); L += l;
    }
    return { segs, L };
  }
  function measureParts() {
    PIECES.length = 0;
    for (let i = 0; i < N; i++) { CP[i] = closedPose(i); OP[i] = openPose(i); }
    T.forEach((list, i) => {
      PIECES[i] = list.map(([sa, sb], j) => {
        const ea = $(sa, P[i].el), eb = $(sb, P[i + 1].el);
        const ra = localRect(ea, P[i].el), rb = localRect(eb, P[i + 1].el);
        const ca = poseAt(i, 0, {}), cb = poseAt(i + 1, 0, {});
        const A = worldOf(ca, P[i].w, P[i].h, ra.x + ra.w / 2, ra.y + ra.h / 2, 3), B = worldOf(cb, P[i + 1].w, P[i + 1].h, rb.x + rb.w / 2, rb.y + rb.h / 2, 3);
        return { ra, rb, path: surfPath(A, B, !!DOCK[i].roof, !!DOCK[i + 1].roof), j };
      });
    });
  }
  const tmpPose = {}, tmpPose2 = {};
  const Q4 = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  function rectQuad(pose, p, r, k) {   // k: 0..1 collapse toward centre
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, hw = r.w / 2 * k, hh = r.h / 2 * k;
    const cs = [[cx - hw, cy - hh], [cx + hw, cy - hh], [cx + hw, cy + hh], [cx - hw, cy + hh]];
    for (let q = 0; q < 4; q++) { const w = worldOf(pose, p.w, p.h, cs[q][0], cs[q][1], 4); Q4[q][0] = w[0]; Q4[q][1] = w[1]; Q4[q][2] = w[2]; }
    return Q4;
  }
  function drawPieceRect(c, quad, alpha, fill, glow) {
    if (!projPoly(quad)) return;
    pathPoly(c);
    if (fill > .01) { c.fillStyle = `rgba(16,21,36,${(fill * alpha).toFixed(3)})`; c.fill(); }
    c.globalCompositeOperation = 'lighter';
    c.lineWidth = 6; c.strokeStyle = `rgba(91,124,245,${(.16 * alpha * glow).toFixed(3)})`; c.stroke();
    c.globalCompositeOperation = 'source-over';
    c.lineWidth = 1.2; c.strokeStyle = `rgba(200,214,255,${(.85 * alpha).toFixed(3)})`; c.stroke();
  }
  function pointAt(path, L) {
    for (const s of path.segs) if (L <= s.L0 + s.l || s === path.segs[path.segs.length - 1]) { const t = s.l ? clamp((L - s.L0) / s.l) : 0; return [lerp(s.p[0], s.q[0], t), lerp(s.p[1], s.q[1], t), lerp(s.p[2], s.q[2], t), s]; }
  }
  function drawStreak(c, path, L1, len, alpha) {
    const L0 = Math.max(0, L1 - len);
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const s of path.segs) {
      const a = Math.max(L0, s.L0), b = Math.min(L1, s.L0 + s.l); if (b <= a) continue;
      const pa = pointAt(path, a), pb = pointAt(path, b);
      if (!facing(s.n[0], s.n[1], s.n[2], (pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2)) continue;
      const fa = (a - L0) / (L1 - L0 || 1), fb = (b - L0) / (L1 - L0 || 1);
      const A1 = proj(pa[0], pa[1], pa[2]), B1 = proj(pb[0], pb[1], pb[2]); if (!A1 || !B1) continue;
      const g = c.createLinearGradient(A1[0], A1[1], B1[0], B1[1]);
      g.addColorStop(0, `rgba(175,193,255,${(alpha * fa * .9).toFixed(3)})`); g.addColorStop(1, `rgba(225,233,255,${(alpha * fb).toFixed(3)})`);
      c.strokeStyle = `rgba(91,124,245,${(alpha * .22 * fb).toFixed(3)})`; c.lineWidth = 7; c.beginPath(); c.moveTo(A1[0], A1[1]); c.lineTo(B1[0], B1[1]); c.stroke();
      c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(A1[0], A1[1]); c.lineTo(B1[0], B1[1]); c.stroke();
    }
    const h = pointAt(path, L1), hs = h[3];
    if (facing(hs.n[0], hs.n[1], hs.n[2], h[0], h[1], h[2])) {
      const p = proj(h[0], h[1], h[2]);
      if (p) { const r = 4 + 9 * p[2] * 2; const rg = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); rg.addColorStop(0, `rgba(240,244,255,${alpha.toFixed(3)})`); rg.addColorStop(.35, `rgba(91,124,245,${(.5 * alpha).toFixed(3)})`); rg.addColorStop(1, 'rgba(47,85,224,0)'); c.fillStyle = rg; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); }
    }
    c.globalCompositeOperation = 'source-over'; c.lineCap = 'butt';
  }
  function drawPieces(c) {
    const i = Math.min(N - 2, Math.floor(camU)), e = camU - i;
    if (override || introOpen !== null || e < .05 || e > .945 || !PIECES[i]) return;
    for (const pc of PIECES[i]) {
      const st = pc.j * .022;
      const aIn = ss(clamp((e - .05) / .05)), aOut = 1 - ss(clamp((e - .895) / .05));
      const b0 = .38 + st, b1 = .62 + st;
      if (e < b0) {
        const pose = poseAt(i, openOf(i), tmpPose), col = 1 - ss(clamp((e - (b0 - .06)) / .06));
        drawPieceRect(c, rectQuad(pose, P[i], pc.ra, Math.max(.02, col)), aIn, .85 * ss(clamp((e - .055) / .04)), 1 + 2 * (1 - col));
      } else if (e < b1) {
        const k = (e - b0) / (b1 - b0);
        drawStreak(c, pc.path, pc.path.L * eio(k), 420 + 300 * Math.sin(Math.PI * k), 1);
      } else {
        const pose = poseAt(i + 1, openOf(i + 1), tmpPose2), ex = ss(clamp((e - b1) / .07));
        drawPieceRect(c, rectQuad(pose, P[i + 1], pc.rb, Math.max(.02, ex)), aOut, .85 * ex, 1 + 2 * (1 - ex));
      }
    }
  }

  /* ---------------- panel placement (DOM, CSS 3D) ---------------- */
  const PV = [0, 0, 0];
  function dirView(d, o) { o[0] = d[0] * C.r[0] + d[1] * C.r[1] + d[2] * C.r[2]; o[1] = d[0] * C.u[0] + d[1] * C.u[1] + d[2] * C.u[2]; o[2] = d[0] * C.f[0] + d[1] * C.f[1] + d[2] * C.f[2]; return o; }
  const AV = [0, 0, 0], BV = [0, 0, 0], NV = [0, 0, 0], CV = [0, 0, 0];
  const pose0 = {};
  function placePanels() {
    const atRest = !override && Math.abs(camU - Math.round(camU)) < 2e-4;
    for (const p of P) {
      const o = openOf(p.i);
      let vis = o > .001;
      let tf = p.tf;
      if (vis) {
        const pose = poseAt(p.i, o, pose0);
        const s = pose.sig, w = p.w, h = p.h;
        dirView(pose.U, AV); dirView(pose.V, BV); dirView(pose.N, NV); view(pose.c[0], pose.c[1], pose.c[2], CV);
        const ax = AV[0] * s, ay = AV[1] * s, az = AV[2] * s, bx = -BV[0] * s, by = -BV[1] * s, bz = -BV[2] * s;
        const x0 = CV[0] - ax * w / 2 - bx * h / 2, y0 = CV[1] - ay * w / 2 - by * h / 2, z0 = CV[2] - az * w / 2 - bz * h / 2;
        // all four corners must be in front of the camera
        const zs = [z0, z0 + az * w, z0 + bz * h, z0 + az * w + bz * h];
        if (Math.min(...zs) < 80) vis = false;
        else if (o >= .9999 && atRest && Math.round(camU) === p.i) {
          const k = FL / CV[2];
          tf = `translate(${Math.round(C.cx + x0 * k)}px,${Math.round(C.cy - y0 * k)}px)` + (Math.abs(k - 1) > .002 ? ` scale(${k.toFixed(4)})` : '');
        } else {
          const f = (v, d = 5) => v.toFixed(d);
          tf = `translate(${f(C.cx, 1)}px,${f(C.cy, 1)}px) perspective(${FL}px) matrix3d(${f(ax)},${f(-ay)},${f(-az)},0,${f(bx)},${f(-by)},${f(-bz)},0,${f(NV[0])},${f(-NV[1])},${f(-NV[2])},0,${f(x0, 2)},${f(-y0, 2)},${f(FL - z0, 2)},1)`;
        }
        if (vis) {
          const zi = Math.max(1, Math.round(200 - CV[2] / 40));
          if (zi !== p.zi) { p.el.style.zIndex = zi; p.zi = zi; }
        }
      }
      if (vis !== p.vis) { p.el.classList.toggle('vis', vis); p.vis = vis; }
      if (!vis) continue;
      if (tf !== p.tf) { p.el.style.transform = tf; p.tf = tf; }
      const co = contentOf(p.i);
      if (Math.abs(co - p.co) > .002) { p.pc.style.opacity = co >= .998 ? '' : co.toFixed(3); p.co = co; }
      const live = co > .95;
      if (live !== p.live) { p.el.classList.toggle('live', live); p.live = live; }
      p.el.classList.toggle('near', o > .5);
      if (live && atRest && !p.el.classList.contains('seen') && Math.abs(tgtU - p.i) < .002) arrive(p);
    }
  }
  let cvT0 = 0;
  function arrive(p) {
    p.el.classList.add('seen');
    if (p.i === 3) spinTo(sel, 2200);
    if (p.i === 4 && !asked) setTimeout(() => ask(0), 500);
    if (p.i === 5) cvT0 = now();
  }

  // ring blocks: billboards at their 3D positions
  function placeRing() {
    const ro = flat ? 0 : (introOpen !== null ? 0 : sm(clamp((openOf(3) - .3) / .7)));
    const r = lerp(HW + 120, RR, eout(ro)), y = ringY(), cth = (C.th !== undefined ? KF[3].th : 0) * DEG;
    tools.forEach((t, k) => {
      const a = ringA + slot[k] * STEP, x = r * Math.sin(a), z = r * Math.cos(a);
      const pr = ro > .01 ? proj(x, y, z) : null;
      const front = Math.cos(a - cth);
      const op = pr ? clamp((front + .3) / .55) * ro : 0;
      const vis = op > .03;
      if (vis !== t.__vis) { t.classList.toggle('vis', vis); t.__vis = vis; if (!vis) { t.style.opacity = '0'; t.__op = '0'; } }
      if (!vis) return;
      const s = pr[2] * CHIP;
      const tf = `translate(${(pr[0] - t.__w * s / 2).toFixed(1)}px,${(pr[1] - t.__h * s / 2).toFixed(1)}px) scale(${s.toFixed(3)})`;
      if (tf !== t.__tf) { t.style.transform = tf; t.__tf = tf; }
      const os = op.toFixed(3); if (os !== t.__op) { t.style.opacity = os; t.__op = os; }
      const zi = Math.round(120 - view(x, y, z)[2] / 40); if (zi !== t.__zi) { t.style.zIndex = zi; t.__zi = zi; }
    });
    return { ro, r, y };
  }

  /* ---------------- the space canvas ---------------- */
  const STARN = 180, SD = new Float32Array(STARN * 4);
  for (let i = 0; i < STARN; i++) { const a = Math.random() * Math.PI * 2, el = .03 + Math.pow(Math.random(), 1.6) * 1.3; SD[i * 4] = Math.cos(el) * Math.sin(a); SD[i * 4 + 1] = Math.sin(el); SD[i * 4 + 2] = Math.cos(el) * Math.cos(a); SD[i * 4 + 3] = .25 + .75 * Math.random() ** 2; }
  function drawSky(c) {
    // horizon: where the floor plane meets infinity
    const hy = C.cy + FL * Math.tan(-Math.asin(C.f[1])) * -1;
    const horizon = C.cy - FL * C.f[1] / Math.sqrt(1 - C.f[1] * C.f[1]) * -1;
    const H = C.cy + FL * (C.f[1] / Math.max(.05, Math.sqrt(1 - C.f[1] * C.f[1])));
    c.fillStyle = 'rgba(214,224,255,.55)';
    for (let i = 0; i < STARN; i++) {
      const dx = SD[i * 4], dy = SD[i * 4 + 1], dz = SD[i * 4 + 2];
      const z = dx * C.f[0] + dy * C.f[1] + dz * C.f[2]; if (z < .1) continue;
      const x = C.cx + FL * (dx * C.r[0] + dy * C.r[1] + dz * C.r[2]) / z, y = C.cy - FL * (dx * C.u[0] + dy * C.u[1] + dz * C.u[2]) / z;
      if (x < 0 || x > vw || y < 0 || y > Math.min(vh, H)) continue;
      c.globalAlpha = SD[i * 4 + 3] * .8; c.fillRect(x, y, 1.3, 1.3);
    }
    c.globalAlpha = 1;
    // floor below the horizon, with a faint haze line at the horizon
    if (H < vh) {
      const top = Math.max(0, H);
      const g = c.createLinearGradient(0, top, 0, vh);
      g.addColorStop(0, 'rgba(10,13,24,1)'); g.addColorStop(1, 'rgba(4,5,9,1)');
      c.fillStyle = g; c.fillRect(0, top, vw, vh - top);
      if (H > 0) {
        const hz = c.createLinearGradient(0, H - 60, 0, H + 40);
        hz.addColorStop(0, 'rgba(47,85,224,0)'); hz.addColorStop(.6, 'rgba(91,124,245,.10)'); hz.addColorStop(1, 'rgba(47,85,224,0)');
        c.fillStyle = hz; c.fillRect(0, H - 60, vw, 100);
      }
    }
    return H;
  }
  const RINGS = [1250, 1900, 2900, 4300, 6400, 9500];
  function drawFloor(c) {
    if (C.y <= 0) return;
    c.lineWidth = 1;
    for (const r of RINGS) {
      c.beginPath(); let any = false;
      for (let k = 0; k <= 96; k++) { const a = k / 96 * Math.PI * 2; const p = proj(r * Math.sin(a) + (r > 4000 ? 800 : 0), 0, r * Math.cos(a)); if (!p) { any = false; continue; } any ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); any = true; }
      c.strokeStyle = `rgba(91,124,245,${(.13 - r / 120000).toFixed(3)})`; c.stroke();
    }
    // radial pool of light at the foot of the tower
    const p = proj(0, 0, 0);
    if (p) {
      const rr = 3200 * p[2], sq = clamp(Math.abs(C.f[1]) + (C.y / Math.hypot(C.x, C.z, C.y)) , .12, 1);
      c.save(); c.translate(p[0], p[1]); c.scale(1, sq);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, rr); g.addColorStop(0, 'rgba(47,85,224,.18)'); g.addColorStop(1, 'rgba(47,85,224,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, rr, 0, 7); c.fill(); c.restore();
    }
  }

  // prisms of the tower for the current construction state
  let prCache = null, prKey = '';
  const rectP = (x0, y0, x1, y1) => [[x0, y1], [x1, y1], [x1, y0], [x0, y0]];
  function prisms() {
    const key = build.h.toFixed(1) + '|' + build.arm.toFixed(3) + '|' + build.top.toFixed(3);
    if (key === prKey) return prCache;
    const L = [], h = build.h;
    if (h > 2) L.push({ id: 'stem', poly: rectP(-HW, 0, HW, Math.min(h, H_STEM)), skip: h > H_STEM + 1 ? [0] : [], blue: 0 });
    if (h > H_STEM + 1) L.push({ id: 'cap', poly: rectP(-HW, H_STEM, HW, Math.min(h, H_TOP)), skip: build.top > .004 ? [1, 2] : [2], blue: 1 });
    if (build.arm > .004 && h > 1950) L.push({ id: 'arm', poly: ARM.map(([x, y]) => [600 + (x - 600) * build.arm, Math.min(y, h)]), skip: [3], blue: 0 });
    if (build.top > .004 && h > H_TOP - 2) L.push({ id: 'ovh', poly: OVH.map(([x, y]) => [600 + (x - 600) * build.top, y]), skip: [3], blue: 1 });
    for (const pr of L) {
      const xs = pr.poly.map(p => p[0]), ys = pr.poly.map(p => p[1]);
      pr.x0 = Math.min(...xs); pr.x1 = Math.max(...xs); pr.y0 = Math.min(...ys); pr.y1 = Math.max(...ys);
      // side faces: outward normals for a clockwise polygon (y up)
      pr.sides = pr.poly.map((a, k) => { const b = pr.poly[(k + 1) % pr.poly.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return { a, b, n: [-dy / l, dx / l, 0] }; });
    }
    prCache = L; prKey = key; return L;
  }
  function orderPrisms(L) {
    const cx = C.x, cy = C.y * C.my;
    return L.slice().sort((A, B) => {
      if (A.x1 <= B.x0 + 1) return cx > B.x0 ? -1 : 1;
      if (B.x1 <= A.x0 + 1) return cx > A.x0 ? 1 : -1;
      if (A.y1 <= B.y0 + 1) return cy > B.y0 ? -1 : 1;
      if (B.y1 <= A.y0 + 1) return cy > A.y0 ? 1 : -1;
      return 0;
    });
  }
  const LIGHT = (() => { const v = [-.42, .62, .66], l = Math.hypot(...v); return v.map(x => x / l); })();
  const STONE0 = [15, 18, 27], STONE1 = [52, 60, 82], BLUE0 = [18, 30, 88], BLUE1 = [56, 92, 232];
  function faceColor(n, blue, top) {
    const d = clamp(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2], 0, 1), b = blue * build.blue;
    const k = .18 + .82 * d;
    const c0 = [0, 1, 2].map(j => lerp(STONE0[j], BLUE0[j], b)), c1 = [0, 1, 2].map(j => lerp(STONE1[j], BLUE1[j], b));
    return [0, 1, 2].map(j => lerp(c0[j], c1[j], k) * (top ? 1.08 : 1));
  }
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const FQ = Array.from({ length: 6 }, () => [0, 0, 0]);
  function drawPrism(c, pr, mirror, t) {
    const n = pr.poly.length, z0 = -HW, z1 = HW;
    const faces = [];
    // front (+z) and back (-z) faces
    const fF = facing(0, 0, 1, 0, 0, z1), fB = facing(0, 0, -1, 0, 0, z0);
    const sideF = pr.sides.map((s, k) => !pr.skip.includes(k) && facing(s.n[0], s.n[1], 0, s.a[0], s.a[1], z1));
    const draw = (pts, nrm, key) => {
      if (!projPoly(pts)) return;
      pathPoly(c);
      const col = faceColor(nrm, pr.blue, nrm[1] > .5);
      c.fillStyle = rgb(col); c.fill();
      if (!mirror) {
        c.lineWidth = 1; c.strokeStyle = pr.blue && build.blue > .5 ? 'rgba(175,193,255,.32)' : 'rgba(205,215,240,.16)'; c.stroke();
        decorate(c, pr, key, nrm, t);
      }
    };
    for (let k = 0; k < n; k++) if (sideF[k]) {
      const s = pr.sides[k];
      draw([[s.a[0], s.a[1], z1], [s.b[0], s.b[1], z1], [s.b[0], s.b[1], z0], [s.a[0], s.a[1], z0]], s.n, 'e' + k);
    }
    if (fF) draw(pr.poly.map(p => [p[0], p[1], z1]), [0, 0, 1], 'z+');
    if (fB) draw(pr.poly.map(p => [p[0], p[1], z0]), [0, 0, -1], 'z-');
    if (mirror) return;
    // rim light on silhouette edges
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    const rimA = .5 * (pr.blue ? lerp(1, 1.3, build.blue) : 1);
    c.beginPath();
    for (let k = 0; k < n; k++) {
      if (pr.skip.includes(k)) continue;
      const s = pr.sides[k];
      if (sideF[k] !== fF) line(c, s.a[0], s.a[1], z1, s.b[0], s.b[1], z1);
      if (sideF[k] !== fB) line(c, s.a[0], s.a[1], z0, s.b[0], s.b[1], z0);
      const pk = (k + n - 1) % n;
      if (!pr.skip.includes(pk) && sideF[pk] !== sideF[k]) line(c, s.a[0], s.a[1], z0, s.a[0], s.a[1], z1);
    }
    c.strokeStyle = `rgba(91,124,245,${(.22 * rimA).toFixed(3)})`; c.lineWidth = 6; c.stroke();
    c.strokeStyle = `rgba(190,206,255,${(.55 * rimA).toFixed(3)})`; c.lineWidth = 1.2; c.stroke();
    c.globalCompositeOperation = 'source-over'; c.lineCap = 'butt';
  }

  // face decorations: seams, floor plates, niches, the door, windows, the résumé's dated levels
  const KEYF = { 'z+': 0, 'e1': 90, 'z-': 180, 'e3': 270 };
  function decorate(c, pr, key, nrm, t) {
    if (pr.id === 'cap' && key === 'e0') return roofDeco(c, t);
    if (pr.id !== 'stem' && pr.id !== 'cap') return;
    const f = KEYF[key]; if (f === undefined) return;
    const yTop = pr.y1, yBot = pr.y0;
    // vertical seams (the tower reads as three strips per face)
    c.lineWidth = 1; c.beginPath();
    for (const s of [-200, 200]) { const a = facePt(f, s, yBot, 1), b = facePt(f, s, yTop, 1); line(c, a[0], a[1], a[2], b[0], b[1], b[2]); }
    c.strokeStyle = pr.blue && build.blue > .5 ? 'rgba(175,193,255,.22)' : 'rgba(175,193,255,.11)'; c.stroke();
    if (pr.id === 'stem') {
      // floor plates between levels
      c.beginPath();
      for (let y = 700; y < yTop; y += 700) { const a = facePt(f, -HW, y, 1), b = facePt(f, HW, y, 1); line(c, a[0], a[1], a[2], b[0], b[1], b[2]); }
      c.strokeStyle = 'rgba(175,193,255,.10)'; c.stroke();
      // seam pulses: light running up the seams, calm and slow
      if (build.seam < 0 && !reduce) {
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        [-200, 200, -HW + 2, HW - 2].forEach((s, j) => {
          const per = 9000 + j * 1700, y = ((t + j * 2600 + f * 37) % per) / per * (yTop + 1400) - 700;
          const a = facePt(f, s, Math.max(0, y - 520), 2), b = facePt(f, s, Math.min(yTop, y), 2);
          if (b[1] <= a[1]) return;
          const A = proj(...a), B = proj(...b); if (!A || !B) return;
          const g = c.createLinearGradient(A[0], A[1], B[0], B[1]); g.addColorStop(0, 'rgba(91,124,245,0)'); g.addColorStop(1, 'rgba(200,214,255,.55)');
          c.strokeStyle = g; c.lineWidth = 1.6; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke();
        });
        c.globalCompositeOperation = 'source-over'; c.lineCap = 'butt';
      }
      // niches where panels are set into this face
      DOCK.forEach((d, i) => {
        if (d.roof || d.f !== f || !CP[i] || build.h < d.y) return;
        const p = P[i], w = p.w * p.sig / 2, h = p.h * p.sig / 2, o = openOf(i);
        const q = [facePt(f, d.s - w, d.y + h, 1), facePt(f, d.s + w, d.y + h, 1), facePt(f, d.s + w, d.y - h, 1), facePt(f, d.s - w, d.y - h, 1)];
        if (!projPoly(q)) return;
        pathPoly(c);
        c.fillStyle = `rgba(6,8,14,${(.22 + .4 * clamp(o * 3)).toFixed(3)})`; c.fill();
        c.lineWidth = 1; c.strokeStyle = `rgba(175,193,255,${(.2 + .35 * clamp(o * 3)).toFixed(3)})`; c.stroke();
      });
      if (f === 0) doorDeco(c);
      if (f === 180) windowsDeco(c);
      if (f === 90) timelineDeco(c, t);
    }
    // construction: a band of light running up the seams
    if (build.seam >= 0 && build.seam <= 1) {
      const y = build.seam * (H_TOP + 600) - 300;
      c.globalCompositeOperation = 'lighter';
      for (const s of [-HW + 2, -200, 200, HW - 2]) {
        const a = facePt(f, s, clamp(y - 900, yBot, yTop), 2), b = facePt(f, s, clamp(y, yBot, yTop), 2);
        if (b[1] - a[1] < 1) continue;
        const A = proj(...a), B = proj(...b); if (!A || !B) continue;
        const g = c.createLinearGradient(A[0], A[1], B[0], B[1]); g.addColorStop(0, 'rgba(91,124,245,0)'); g.addColorStop(1, 'rgba(225,233,255,.95)');
        c.strokeStyle = g; c.lineWidth = 2.2; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke();
      }
      c.globalCompositeOperation = 'source-over';
    }
  }
  function roofDeco(c) {
    // the hatch the contact panel rises from
    const d = DOCK[6], p = P[6]; if (!CP[6]) return;
    const w = p.w * p.sig / 2, h = p.h * p.sig / 2, th = KF[6].th * DEG, U = [Math.cos(th), 0, -Math.sin(th)], Vv = [-Math.sin(th), 0, -Math.cos(th)];
    const pt = (a, b) => [d.x + U[0] * a + Vv[0] * b, H_TOP + 1, d.z + U[2] * a + Vv[2] * b];
    if (!projPoly([pt(-w, h), pt(w, h), pt(w, -h), pt(-w, -h)])) return;
    pathPoly(c); const o = openOf(6);
    c.fillStyle = `rgba(5,8,20,${(.3 + .55 * clamp(o * 3)).toFixed(3)})`; c.fill();
    c.lineWidth = 1; c.strokeStyle = 'rgba(200,214,255,.5)'; c.stroke();
  }
  function doorDeco(c) {
    const { s0, s1, y0, y1 } = DOOR;
    const q = [facePt(0, s0, y1, 1), facePt(0, s1, y1, 1), facePt(0, s1, y0, 1), facePt(0, s0, y0, 1)];
    if (!projPoly(q)) return;
    pathPoly(c);
    const lit = .25 + .75 * doorOpen;
    // the interior light
    const g = c.createLinearGradient(0, Math.min(...PY.slice(0, pn)), 0, Math.max(...PY.slice(0, pn)));
    g.addColorStop(0, `rgba(245,248,255,${lit})`); g.addColorStop(.6, `rgba(205,217,255,${lit})`); g.addColorStop(1, `rgba(140,163,250,${lit * .9})`);
    c.fillStyle = doorOpen > .001 ? g : 'rgba(8,11,20,1)'; c.fill();
    c.globalCompositeOperation = 'lighter'; c.lineWidth = 5; c.strokeStyle = 'rgba(91,124,245,.35)'; c.stroke(); c.globalCompositeOperation = 'source-over';
    c.lineWidth = 1.2; c.strokeStyle = 'rgba(220,229,255,.9)'; c.stroke();
    // the leaf swings inward on its left hinge
    const a = doorOpen * 100 * DEG, W = s1 - s0, fx = s0 + W * Math.cos(a), fz = HW - W * Math.sin(a);
    const leaf = [[s0, y1, HW + 1], [fx, y1, fz], [fx, y0, fz], [s0, y0, HW + 1]];
    if (projPoly(leaf)) { pathPoly(c); c.fillStyle = doorOpen > .001 ? 'rgba(22,27,40,1)' : 'rgba(14,18,28,1)'; c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(175,193,255,.5)'; c.stroke(); }
  }
  function windowsDeco(c) {
    const vis = sm(clamp((openOf(4) - .7) / .3));
    if (vis < .01 && !hotSrc) return;
    WINDOWS.forEach((wn, j) => {
      winGlow[j] = lerp(winGlow[j], hotSrc === j + 1 ? 1 : 0, .12);
      const q = [facePt(180, wn.s - wn.w / 2, wn.y + wn.h / 2, 1), facePt(180, wn.s + wn.w / 2, wn.y + wn.h / 2, 1), facePt(180, wn.s + wn.w / 2, wn.y - wn.h / 2, 1), facePt(180, wn.s - wn.w / 2, wn.y - wn.h / 2, 1)];
      if (!projPoly(q)) return;
      pathPoly(c);
      const g = winGlow[j];
      c.fillStyle = `rgba(${lerp(10, 210, g) | 0},${lerp(14, 222, g) | 0},${lerp(26, 255, g) | 0},${(.85 * vis + .15).toFixed(3)})`; c.fill();
      if (g > .02) { c.globalCompositeOperation = 'lighter'; c.lineWidth = 10; c.strokeStyle = `rgba(91,124,245,${(.35 * g).toFixed(3)})`; c.stroke(); c.globalCompositeOperation = 'source-over'; }
      c.lineWidth = 1; c.strokeStyle = `rgba(175,193,255,${(.45 * vis).toFixed(3)})`; c.stroke();
      const p = proj(...facePt(180, wn.s - wn.w / 2 + 16, wn.y + wn.h / 2 - 24, 2));
      if (p && vis > .02) { c.font = `500 ${(30 * p[2]).toFixed(1)}px "Geist Mono", monospace`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = g > .5 ? `rgba(11,13,20,${vis})` : `rgba(175,193,255,${(.8 * vis).toFixed(3)})`; c.fillText('[' + (j + 1) + ']', p[0], p[1]); }
    });
  }
  function timelineDeco(c, t) {
    const vis = sm(clamp((openOf(5) - .7) / .3));
    if (vis < .01) return;
    const el = (t - cvT0);
    TIMELINE.forEach(([d, label], j) => {
      const y = 3400 + j * 200, lit = (P[5].el.classList.contains('seen') ? ss(clamp((el - 300 - j * 380) / 600)) : 0) * vis;
      const a = facePt(90, -HW, y, 1), b = facePt(90, HW, y, 1);
      c.beginPath(); line(c, a[0], a[1], a[2], b[0], b[1], b[2]);
      c.lineWidth = 1; c.strokeStyle = `rgba(175,193,255,${(.12 + .5 * lit).toFixed(3)})`; c.stroke();
      if (lit > .01) {
        c.globalCompositeOperation = 'lighter'; c.lineWidth = 5; c.strokeStyle = `rgba(91,124,245,${(.2 * lit).toFixed(3)})`; c.stroke(); c.globalCompositeOperation = 'source-over';
        const p = proj(...facePt(90, -110, y + 110, 2)), p2 = proj(...facePt(90, -110, y + 50, 2));
        if (p && p2) {
          c.textAlign = 'left'; c.textBaseline = 'middle';
          c.font = `500 ${(40 * p[2]).toFixed(1)}px "Geist Mono", monospace`; c.fillStyle = `rgba(175,193,255,${lit.toFixed(3)})`; c.fillText(d, p[0], p[1] - 22 * p[2]);
          c.font = `500 ${(42 * p[2]).toFixed(1)}px Geist, sans-serif`; c.fillStyle = `rgba(238,240,245,${(.92 * lit).toFixed(3)})`; c.fillText(label, p2[0], p2[1] + 14 * p[2]);
        }
      }
    });
  }

  function drawRingLine(c, rg, front) {
    if (rg.ro < .01) return;
    const cth = KF[3].th * DEG;
    c.beginPath(); let on = false;
    for (let k = 0; k <= 120; k++) {
      const a = k / 120 * Math.PI * 2, f = Math.cos(a - cth) > -.05;
      if (f !== front) { on = false; continue; }
      const p = proj(rg.r * Math.sin(a), rg.y, rg.r * Math.cos(a)); if (!p) { on = false; continue; }
      on ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); on = true;
    }
    c.lineWidth = 1; c.strokeStyle = `rgba(175,193,255,${((front ? .34 : .14) * rg.ro).toFixed(3)})`; c.stroke();
    if (front) {   // sockets where the blocks ride
      c.fillStyle = `rgba(175,193,255,${(.5 * rg.ro).toFixed(3)})`;
      tools.forEach((t, k) => { const a = ringA + slot[k] * STEP; if (Math.cos(a - cth) < -.05) return; const p = proj(rg.r * Math.sin(a), rg.y, rg.r * Math.cos(a)); if (p) c.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3); });
    }
  }

  function drawSpace(t, rg) {
    const c = sc; c.clearRect(0, 0, vw, vh);
    drawSky(c);
    drawFloor(c);
    // reflection: the tower mirrored in the floor
    if (C.y > 0) {
      C.my = -1; c.globalAlpha = .2;
      for (const pr of orderPrisms(prisms())) drawPrism(c, pr, true, t);
      c.globalAlpha = 1; C.my = 1;
      // fade the reflection with depth below the floor
      const p0 = proj(0, 0, 0), p1 = proj(0, -2600, 0);
      if (p0 && p1 && p1[1] > p0[1]) {
        const g = c.createLinearGradient(0, p0[1], 0, p1[1]); g.addColorStop(0, 'rgba(6,8,14,0)'); g.addColorStop(1, 'rgba(6,8,14,.85)');
        c.fillStyle = g; c.fillRect(0, p0[1], vw, vh - p0[1]);
      }
    }
    // a soft blue rim light behind the tower
    const ax = proj(0, Math.min(build.h, H_TOP) * .55, 0);
    if (ax) {
      const rr = 3600 * ax[2] + 200; const g = c.createRadialGradient(ax[0], ax[1], 0, ax[0], ax[1], rr);
      g.addColorStop(0, 'rgba(47,85,224,.16)'); g.addColorStop(.5, 'rgba(47,85,224,.05)'); g.addColorStop(1, 'rgba(47,85,224,0)');
      c.fillStyle = g; c.fillRect(ax[0] - rr, ax[1] - rr, rr * 2, rr * 2);
    }
    drawRingLine(c, rg, false);
    for (const pr of orderPrisms(prisms())) drawPrism(c, pr, false, t);
    drawRingLine(c, rg, true);
  }

  /* ---------------- fx canvas: travelling pieces and the sent message ---------------- */
  function drawFx(t) {
    const c = fc; c.clearRect(0, 0, vw, vh);
    drawPieces(c);
    if (sendLight) {
      const k = (t - sendLight.t0) / 2600;
      if (k > 1) sendLight = null;
      else {
        const pose = poseAt(6, openOf(6), tmpPose);
        const a0 = worldOf(pose, P[6].w, P[6].h, sendLight.ex, sendLight.ey, 6), top = [DOCK[6].x, H_TOP + 200, DOCK[6].z];
        const m1 = eio(clamp(k / .35)), up = Math.pow(clamp((k - .3) / .7), 2.2);
        const hx = lerp(a0[0], top[0], m1), hz = lerp(a0[2], top[2], m1), hy = lerp(a0[1], top[1], m1) + up * 16000;
        const h = proj(hx, hy, hz), tl = proj(lerp(a0[0], top[0], Math.max(0, m1 - .3)), lerp(a0[1], top[1], Math.max(0, m1 - .3)) + Math.max(0, up - .08) * 16000, lerp(a0[2], top[2], Math.max(0, m1 - .3)));
        const al = 1 - ss(clamp((k - .8) / .2));
        c.globalCompositeOperation = 'lighter';
        if (h && tl) {
          const g = c.createLinearGradient(tl[0], tl[1], h[0], h[1]); g.addColorStop(0, 'rgba(91,124,245,0)'); g.addColorStop(1, `rgba(225,233,255,${(.95 * al).toFixed(3)})`);
          c.strokeStyle = g; c.lineCap = 'round'; c.lineWidth = 3; c.beginPath(); c.moveTo(tl[0], tl[1]); c.lineTo(h[0], h[1]); c.stroke(); c.lineCap = 'butt';
        }
        if (h) { const r = 26 + 30 * (1 - k); const rg = c.createRadialGradient(h[0], h[1], 0, h[0], h[1], r); rg.addColorStop(0, `rgba(245,248,255,${al})`); rg.addColorStop(.3, `rgba(91,124,245,${(.6 * al).toFixed(3)})`); rg.addColorStop(1, 'rgba(47,85,224,0)'); c.fillStyle = rg; c.beginPath(); c.arc(h[0], h[1], r, 0, 7); c.fill(); }
        // the roof answers with a pulse
        const pk = clamp((k - .32) / .4);
        if (pk > 0 && pk < 1) { const p = proj(top[0], H_TOP, top[2]); if (p) { const r = (200 + 2200 * eout(pk)) * p[2]; c.strokeStyle = `rgba(175,193,255,${(.6 * (1 - pk)).toFixed(3)})`; c.lineWidth = 1.5; c.beginPath(); c.ellipse(p[0], p[1], r, r * .35, 0, 0, 7); c.stroke(); } }
        c.globalCompositeOperation = 'source-over';
      }
    }
  }

  /* ---------------- HUD ---------------- */
  const gA = $$('.gauge a'), gDot = $('#gDot'), elv = $('#elv'), elsec = $('#elsec');
  let gOn = -1, lastElv = '';
  function hud() {
    const u = clamp(camU, 0, 6), i0 = Math.floor(u), f = u - i0;
    const idx = L => 6 - L;
    const y = i0 >= 6 ? gTops[idx(6)] : lerp(gTops[idx(i0)], gTops[idx(i0 + 1)], f);
    gDot.style.transform = `translateY(${y.toFixed(1)}px)`;
    const on = Math.round(clamp(camU, 0, 7));
    if (on !== gOn) { gA.forEach((a, k) => a.classList.toggle('on', 6 - k === Math.min(6, on))); gOn = on; elsec.textContent = NAMES[on]; }
    const ev = Math.max(0, Math.round(C.y / 10) * 10), s = '+' + String(ev).padStart(4, '0').replace(/(\d)(\d{3})$/, '$1 $2');
    if (s !== lastElv) { elv.textContent = s; lastElv = s; }
  }

  /* ---------------- main loop ---------------- */
  let lastPose = null;
  function frame(t) {
    const dt = Math.min(.05, Math.max(.001, (t - lastT) / 1000)); lastT = t;
    stepAuto(t); stepRing(t, dt);
    let pose;
    if (override) {
      const k = clamp((t - override.t0) / override.dur);
      pose = override.fn(k);
      if (k >= 1) { const o = override; override = null; o.end && o.end(); }
    } else {
      tgtU = uFromScroll(scrollY);
      const k = 1 - Math.exp(-dt * 4.2);
      camU += (tgtU - camU) * k;
      if (Math.abs(tgtU - camU) < 1e-4) camU = tgtU;
      pose = pathPose(camU);
    }
    lastPose = pose;
    setCam(pose);
    const rg = placeRing();
    drawSpace(t, rg);
    placePanels();
    drawFx(t);
    hud();
    requestAnimationFrame(frame);
  }

  /* ---------------- loading: the monolith is built strip by strip ---------------- */
  const ldPct = $('#ldPct'), ldTxt = $('#ldTxt'), loadui = $('.loadui');
  const FAR = { th: -10, y: 2750, R: 15500, rho: 0, ox: 1575, lx: .5, ly: .47 };
  function introPose(t) {
    build.h = t < 300 ? 0 : t < 2500 ? H_STEM * eio(clamp((t - 300) / 2200)) : H_STEM + (H_TOP - H_STEM) * eio(clamp((t - 2500) / 650));
    build.arm = eout(clamp((t - 2700) / 800));
    build.top = eout(clamp((t - 3200) / 900));
    build.seam = t > 3800 && t < 4900 ? clamp((t - 3800) / 1100) : -1;
    build.blue = ss(clamp((t - 4500) / 700));
    const pct = Math.round(100 * clamp(t / 5000));
    ldPct.textContent = String(pct).padStart(2, '0');
    if (t > 4500) ldTxt.textContent = 'Monolith raised';
    const K0 = { ...FAR, th: lerp(-10, 0, eio(clamp(t / 5000))) };
    if (t < 5200) return orbitPose(K0);
    const m = clamp((t - 5200) / 2700), e = eio(m), k = KF[0];
    // the camera swings round and descends to the hero face
    return orbitPose({ th: lerp(0, k.th, e) - 26 * Math.sin(Math.PI * e), y: lerp(FAR.y, k.y, eio(clamp(m * 1.1))), R: Math.exp(lerp(Math.log(FAR.R), Math.log(k.R), eio(m))), rho: lerp(FAR.rho, k.rho, e),
      ox: lerp(FAR.ox, 0, e), lx: lerp(FAR.lx, k.lx, e), ly: lerp(FAR.ly, k.ly, e) });
  }
  const I_END = 8300;

  /* ---------------- the agent: the F in the hero panel folds into a visor with two eyes, and back ---------------- */
  const agentBox = $('.agentbox'), agentBtn = $('#agent'), tilt = $('#tilt');
  const pieces = { stem: $('.m-stem', tilt), tab: $('.m-tab', tilt), arm: $('.m-arm', tilt), eye: $('.m-eye', tilt) };
  const fills = { stem: $('.stem', tilt), tab: $('.tab', tilt), arm: $('.arm', tilt), eye: $('.eye', tilt) };
  // [translate x, translate y, rotate, scale x, scale y] in 1/120 units; the eye is the right end of the arm until the agent splits it off
  const FORMS = {
    mark: { stem: [0, 0, 0, 1, 1], tab: [0, 0, 0, 1, 1], arm: [0, 0, 0, 1, 1], eye: [0, 0, 0, 1, 1] },
    visor: { stem: [-7, 5, 0, 4.5, 32 / 58], tab: [-18, -8, 0, 62 / 28, 22 / 14], arm: [13.5, 31.5, 0, 7 / 58, 11 / 16], eye: [5.5, 31.5, 0, 7 / 26, 11 / 16] },
  };
  // the agent: rounded visor shell, dark glass, two capsule eyes (corner radius in 1/120 units, fill colour)
  const VISOR = { stem: [16, '#EEF0F5'], tab: [11, '#0B0D14'], arm: [3.5, '#6F8CFF'], eye: [3.5, '#6F8CFF'] };
  const CUT = { tab: 'polygon(0 0, 100% 0, 75% 100%, 0 100%)', arm: 'polygon(0 0, 100% 0, 86.207% 100%, 0 100%)', eye: 'polygon(0 0, 100% 0, 69.231% 100%, 0 100%)' };
  const SQUARE = 'polygon(0 0, 100% 0, 100% 100%, 0 100%)';
  const STAGGER = { stem: 0, tab: 60, arm: 110, eye: 110 };
  const LABEL = { mark: 'Formano mark. Click to turn it into an AI agent.', visor: 'The mark as an AI agent looking around. Click to fold it back into the F.' };
  let shape = 'mark';
  const unit = () => agentBtn.clientWidth / 120;
  function setForm(f) {
    const prev = shape, agent = f === 'visor' || prev === 'visor';
    shape = f; tilt.dataset.form = f;
    const u = unit();
    for (const k in pieces) {
      const [tx, ty, r, sx, sy] = FORMS[f][k];
      const delay = agent ? STAGGER[k] : 0;
      pieces[k].style.transform = `translate(${(tx * u).toFixed(2)}px, ${(ty * u).toFixed(2)}px) rotate(${r}deg) scale(${sx}, ${sy})`;
      pieces[k].style.transitionDelay = fills[k].style.transitionDelay = `${delay}ms`;
      // rounded corners are set in the piece's own (scaled) units so they look even once scaled
      const rad = f === 'visor' ? VISOR[k][0] * u : 0;
      fills[k].style.borderRadius = `${(rad / sx).toFixed(2)}px / ${(rad / sy).toFixed(2)}px`;
      fills[k].style.backgroundColor = f === 'visor' ? VISOR[k][1] : (k === 'arm' || k === 'eye' ? '#2F55E0' : '#EEF0F5');
      if (CUT[k]) fills[k].style.clipPath = f === 'visor' ? SQUARE : CUT[k];
    }
    // the second eye fades in as it splits off the arm, and fades out once it has merged back
    pieces.eye.style.transition = reduce ? 'none' : f === 'visor' ? 'transform 1s var(--morph) 110ms, opacity .3s var(--ease) 150ms'
      : prev === 'visor' && f === 'mark' ? 'transform 1s var(--morph) 110ms, opacity .25s var(--ease) .6s'
      : 'transform 1s var(--morph), opacity .3s var(--ease)';
    pieces.eye.style.opacity = f === 'visor' ? 1 : 0;
    agentBtn.setAttribute('aria-label', LABEL[f]);
    agentBox.classList.toggle('is-agent', f === 'visor');
    if (prev !== f) liquid();
    if (f === 'visor' && prev !== f) { look.glance = now() + 2900; wake(); }
  }
  // the eyes follow the cursor inside the visor glass, and glance around on their own when the cursor is still or on touch screens
  const look = { x: 0, y: 0, tx: 0, ty: 0, last: -1e9, glance: 0, raf: 0, idle: false };
  // idle looking around: quick, eased glances to new spots (side to side, up and down, sometimes back to centre), each held a moment
  const gaze = { fx: 0, fy: 0, tx: 0, ty: 0, start: 0, dur: 1, hold: 0 };
  function nextGlance(t) {
    let x, y, tries = 0;
    do {
      if (Math.random() < .18) { x = (Math.random() - .5) * 1.5; y = (Math.random() - .5) * 1; }          // back to (near) centre
      else { const a = Math.random() * Math.PI * 2, r = .45 + Math.random() * .55; x = Math.cos(a) * r * 6.5; y = Math.sin(a) * r * 3.2; }
    } while (Math.hypot(x - gaze.tx, (y - gaze.ty) * 2) < 3 && ++tries < 6);                               // always look somewhere new
    Object.assign(gaze, { fx: look.x, fy: look.y, tx: x, ty: y, start: t, dur: 170 + Math.hypot(x - look.x, y - look.y) * 14, hold: 800 + Math.random() * 1400 });
  }
  function wake() { if (!look.raf && !reduce) look.raf = requestAnimationFrame(lookStep); }
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || shape !== 'visor') return;
    const r = agentBtn.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy) || 1, k = Math.tanh(d / 260);
    look.tx = dx / d * k * 7; look.ty = dy / d * k * 3.5; look.last = now();
    wake();
  }, { passive: true });
  document.addEventListener('mouseleave', () => { look.tx = look.ty = 0; });
  function lookStep(t) {
    t = now();
    const active = shape === 'visor' && !document.hidden;
    if (!active) { look.tx = look.ty = 0; }
    const idle = active && t - look.last > 2500 && t > look.glance;
    if (idle) {
      if (!look.idle || t > gaze.start + gaze.dur + gaze.hold) nextGlance(t);
      const e = eio(Math.min(1, (t - gaze.start) / gaze.dur));
      look.x = gaze.fx + (gaze.tx - gaze.fx) * e; look.y = gaze.fy + (gaze.ty - gaze.fy) * e;
    } else {
      look.x += (look.tx - look.x) * .12; look.y += (look.ty - look.y) * .12;   // following the cursor stays responsive
    }
    look.idle = idle;
    if (!active && Math.abs(look.x) < .03 && Math.abs(look.y) < .03) {
      look.x = look.y = 0; pieces.arm.style.translate = pieces.eye.style.translate = ''; look.raf = 0; return;
    }
    const u = unit(), v = `${(look.x * u).toFixed(2)}px ${(look.y * u).toFixed(2)}px`;
    pieces.arm.style.translate = v; pieces.eye.style.translate = v;
    look.raf = requestAnimationFrame(lookStep);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && shape === 'visor') wake(); });
  // liquid transition: while the pieces move they melt into each other (an SVG goo filter that swells and fades), then end crisp
  const pieceWrap = $('.pieces', tilt), gooBlur = $('#gooBlur'); let gooRaf = 0;
  function liquid() {
    if (reduce) return;
    cancelAnimationFrame(gooRaf);
    const start = now(), u = unit();
    const step = () => {
      const p = Math.min(1, (now() - start) / 1200), s = 2.8 * u * Math.sin(Math.PI * p);
      if (p < 1 && s > .15) { gooBlur.setAttribute('stdDeviation', s.toFixed(2)); pieceWrap.style.filter = 'url(#goo)'; gooRaf = requestAnimationFrame(step); }
      else if (p < 1) { pieceWrap.style.filter = ''; gooRaf = requestAnimationFrame(step); }
      else pieceWrap.style.filter = '';
    };
    gooRaf = requestAnimationFrame(step);
  }
  agentBtn.addEventListener('click', () => setForm(shape === 'visor' ? 'mark' : 'visor'));
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) { $('.h-mark', agentBox).textContent = 'Click the mark'; $('.h-visor', agentBox).textContent = 'Click to fold it back'; }
  setForm('mark');

  /* ---------------- flat mode (phones, small screens, reduced motion) ---------------- */
  function flatMode() {
    $('.kit .sub').textContent = 'Select a tool to see how I use it.';
    const show = p => { p.el.classList.add('seen'); if (p.i === 4 && !asked) ask(0); };
    if (reduce || !('IntersectionObserver' in window)) P.forEach(show);
    else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { show(P[+e.target.dataset.i]); io.unobserve(e.target); } }), { threshold: .12 }); P.forEach(p => io.observe(p.el)); }
    const still = () => {
      setCam(orbitPose({ th: -8, y: 2750, R: vw < 500 ? 26000 : 17000, rho: 0, ox: 1575, lx: .5, ly: .3 }));
      sc.clearRect(0, 0, vw, vh); drawSky(sc); drawFloor(sc);
      for (const pr of orderPrisms(prisms())) drawPrism(sc, pr, false, 0);
    };
    still();
    addEventListener('resize', () => { if (!matchMedia(FLATQ).matches) { location.reload(); return; } measure(); still(); setForm(shape); });
  }

  /* ---------------- arrivals: the intro, coming back out of the door, or straight to a level ---------------- */
  const wo = $('.whiteout');
  const DOORPOSE = { x: 0, y: 280, z: HW - 160, psi: Math.PI, rho: 0, lx: .5, ly: .5 };
  function emerge() {
    // back from a legal page: out of the door's light, the camera pulls back to the whole monolith (level 7)
    leaving = false; dive = 0; forceOpen = null;
    root.classList.add('emerge');
    wo.style.transition = 'none'; wo.style.opacity = '1';
    scrollTo(0, 7 * stepPx); camU = tgtU = 7;
    const to = pathPose(7), from = DOORPOSE;
    doorOpen = 1;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      wo.style.transition = 'opacity 1.2s cubic-bezier(.2,.7,.2,1)'; wo.style.opacity = ''; root.classList.remove('emerge');
    }));
    override = { t0: now(), dur: 2800, fn: k => {
      const e = eout(k), m = 1 - Math.pow(1 - k, 1.6);
      doorOpen = 1 - ss(clamp((k - .45) / .45));
      forceOpen = { 7: k > .62 ? .9 + .1 * clamp((k - .62) / .3) : sm(clamp((k - .4) / .22)) * .9 };
      if (k >= 1) forceOpen = null;
      return { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), z: lerp(from.z, to.z, eio(m)), psi: Math.PI, rho: 0, lx: .5, ly: lerp(.5, to.ly, e), th: 0 };
    }, end: () => { forceOpen = null; doorOpen = 0; } };
  }
  const SKIP_EV = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  let introLive = false;
  function introEnd() {
    introLive = false; introOpen = null;
    Object.assign(build, { h: H_TOP, arm: 1, top: 1, blue: 1, seam: -1 });
    root.classList.remove('intro'); loadui.classList.add('gone');
    SKIP_EV.forEach(n => removeEventListener(n, skipIntro));
  }
  function playIntro() {
    scrollTo(0, 0); camU = tgtU = 0;
    introOpen = 0; introLive = true;
    override = { t0: now(), dur: I_END, fn: k => {
      const t = k * I_END;
      introOpen = sm(clamp((t - 7000) / 1250));
      if (t > 4900) loadui.classList.add('gone');
      if (t > 6600) root.classList.remove('intro');
      return introPose(t);
    }, end: introEnd };
    SKIP_EV.forEach(n => addEventListener(n, skipIntro, { passive: true }));
  }
  // a tap, key or scroll during the intro finishes raising the monolith quickly and lands on the hero
  function skipIntro() {
    if (!introLive || !lastPose) return;
    introLive = false;
    SKIP_EV.forEach(n => removeEventListener(n, skipIntro));
    const a = { ...lastPose }, b0 = { ...build }, o0 = introOpen || 0;
    loadui.classList.add('gone');
    override = { t0: now(), dur: 1100, fn: k => {
      const e = eio(k), b = pathPose(0);
      build.h = lerp(b0.h, H_TOP, e); build.arm = lerp(b0.arm, 1, e); build.top = lerp(b0.top, 1, e); build.blue = lerp(b0.blue, 1, e); build.seam = -1;
      introOpen = Math.max(o0, sm(clamp((k - .35) / .65)));
      return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), z: lerp(a.z, b.z, e), psi: a.psi + angD(a.psi / DEG, b.psi / DEG) * DEG * e,
        rho: lerp(a.rho, b.rho, e), lx: lerp(a.lx, b.lx, e), ly: lerp(a.ly, b.ly, e), th: 0 };
    }, end: () => { scrollTo(0, 0); camU = tgtU = 0; introEnd(); } };   // the page stays locked (html.intro) until we land on the hero
  }

  /* ---------------- boot ---------------- */
  function start() {
    measure();
    setForm(shape);
    // back/forward cache: if this page is restored after diving through the door, come back out of it
    addEventListener('pageshow', e => { if (e.persisted && leaving) { if (flat) leaving = false; else emerge(); } });
    if (flat) { CP.length = 0; flatMode(); return; }
    addEventListener('resize', () => {
      if (matchMedia(FLATQ).matches) { location.reload(); return; }
      measure(); P.forEach(p => { p.tf = ''; }); setForm(shape);
    });
    const hashAt = location.hash ? P.findIndex(p => '#' + p.el.id === location.hash) : -1;
    if (root.classList.contains('emerge')) emerge();
    else if (root.classList.contains('intro')) playIntro();
    else {
      const i = Math.max(0, hashAt);
      scrollTo(0, i * stepPx); camU = tgtU = i;
      loadui.classList.add('gone');
    }
    addEventListener('hashchange', () => { const i = P.findIndex(p => '#' + p.el.id === location.hash); if (i >= 0 && !override) goStop(i); });
    requestAnimationFrame(t => { lastT = t; requestAnimationFrame(frame); });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else addEventListener('load', start);
})();
