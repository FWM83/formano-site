/* formano.ai legal pages and 404: the chamber inside the monolith. Arriving through the door from home, we come in on the
   door's light; the document hinges out of the chamber's far wall like every panel outside. Going back, it folds into
   the wall and the door's light carries us out to the foot of the tower (home then plays its "emerge" return).
   boot.js sets html.arrive / html.through / html.reduce before first paint. Nothing is stored in the browser. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = root.classList.contains('reduce'), deep = root.classList.contains('deep');
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, eout = t => 1 - Math.pow(1 - t, 3);
  const hash = location.hash && document.getElementById(location.hash.slice(1));
  history.scrollRestoration = 'manual';
  if (!hash) scrollTo(0, 0);

  const cv = document.getElementById('chamber'), c = cv.getContext('2d');
  const HW = 600, H = 4350, CAM_Z = 230;
  let vw = 0, vh = 0, FL = 700;
  const cam = { x: 0, y: 420, z: reduce || !root.classList.contains('arrive') ? CAM_Z : 560, pitch: 10 * Math.PI / 180 };
  function size() { const d = Math.min(devicePixelRatio || 1, 2); vw = innerWidth; vh = innerHeight; cv.width = Math.round(vw * d); cv.height = Math.round(vh * d); c.setTransform(d, 0, 0, d, 0, 0); FL = vh * .95; }
  size(); addEventListener('resize', () => { size(); if (reduce) draw(0); });

  // camera looks along -z, pitched up a little
  function view(x, y, z) {
    const dx = x - cam.x, dy = y - cam.y, dz = cam.z - z, cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    return [dx, dy * cp - dz * sp, dz * cp + dy * sp];
  }
  function poly(pts) {
    const v = pts.map(p => view(...p)), out = [];
    for (let i = 0; i < v.length; i++) {
      const a = v[i], b = v[(i + 1) % v.length];
      if (a[2] >= 20) out.push(a);
      if ((a[2] >= 20) !== (b[2] >= 20)) { const t = (20 - a[2]) / (b[2] - a[2]); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), 20]); }
    }
    if (out.length < 3) return false;
    c.beginPath(); out.forEach((p, i) => { const x = vw / 2 + FL * p[0] / p[2], y = vh * .46 - FL * p[1] / p[2]; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath();
    return true;
  }
  function seg(a, b) {
    let A = view(...a), B = view(...b);
    if (A[2] < 20 && B[2] < 20) return;
    if (A[2] < 20) { const t = (20 - A[2]) / (B[2] - A[2]); A = A.map((v, k) => lerp(v, B[k], t)); }
    if (B[2] < 20) { const t = (20 - B[2]) / (A[2] - B[2]); B = B.map((v, k) => lerp(v, A[k], t)); }
    c.moveTo(vw / 2 + FL * A[0] / A[2], vh * .46 - FL * A[1] / A[2]); c.lineTo(vw / 2 + FL * B[0] / B[2], vh * .46 - FL * B[1] / B[2]);
  }
  function wall(pts, base, light) {
    if (!poly(pts)) return;
    const g = c.createLinearGradient(0, vh, 0, 0);
    g.addColorStop(0, `rgb(${base[0]},${base[1]},${base[2]})`); g.addColorStop(1, `rgb(${base[0] + light},${base[1] + light},${base[2] + light * 1.6 | 0})`);
    c.fillStyle = g; c.fill();
    c.lineWidth = 1; c.strokeStyle = 'rgba(175,193,255,.16)'; c.stroke();
  }
  function draw(t) {
    c.clearRect(0, 0, vw, vh);
    const top = H + 400;
    // light from the top of the shaft
    wall([[-HW, top, -HW], [HW, top, -HW], [HW, top, HW], [-HW, top, HW]], [40, 52, 96], 60);
    wall([[-HW, 0, -HW], [HW, 0, -HW], [HW, top, -HW], [-HW, top, -HW]], [10, 13, 21], 22);   // far wall
    wall([[-HW, 0, HW], [-HW, 0, -HW], [-HW, top, -HW], [-HW, top, HW]], [8, 10, 17], 16);    // left
    wall([[HW, 0, -HW], [HW, 0, HW], [HW, top, HW], [HW, top, -HW]], [8, 10, 17], 16);        // right
    wall([[-HW, 0, HW], [HW, 0, HW], [HW, 0, -HW], [-HW, 0, -HW]], [6, 8, 14], 6);            // floor
    // seams: three strips per wall and the floor plates, as on the outside
    c.beginPath();
    for (const s of [-200, 200]) { seg([s, 0, -HW], [s, top, -HW]); seg([-HW, 0, s], [-HW, top, s]); seg([HW, 0, s], [HW, top, s]); seg([s, 0, -HW], [s, 0, HW]); }
    for (let y = 700; y < top; y += 700) { seg([-HW, y, -HW], [HW, y, -HW]); seg([-HW, y, -HW], [-HW, y, HW]); seg([HW, y, -HW], [HW, y, HW]); }
    c.strokeStyle = 'rgba(175,193,255,.12)'; c.lineWidth = 1; c.stroke();
    // corner light running up
    c.globalCompositeOperation = 'lighter';
    c.beginPath(); for (const x of [-HW, HW]) seg([x, 0, -HW], [x, top, -HW]);
    c.strokeStyle = 'rgba(91,124,245,.25)'; c.lineWidth = 4; c.stroke(); c.strokeStyle = 'rgba(200,214,255,.5)'; c.lineWidth = 1; c.stroke();
    if (!reduce) {
      const k = (t % 7000) / 7000, py = k * top;
      c.beginPath(); for (const x of [-HW, HW]) seg([x, Math.max(0, py - 500), -HW + 2], [x, py, -HW + 2]);
      c.strokeStyle = 'rgba(225,233,255,.6)'; c.lineWidth = 1.6; c.stroke();
    }
    // the niche in the far wall the document hinged out of
    if (poly([[-330, 1400, -HW + 2], [330, 1400, -HW + 2], [330, 300, -HW + 2], [-330, 300, -HW + 2]])) { c.fillStyle = 'rgba(4,5,9,.8)'; c.fill(); c.strokeStyle = 'rgba(175,193,255,.35)'; c.stroke(); }
    c.globalCompositeOperation = 'source-over';
    // keep the area behind the document calm
    const g = c.createLinearGradient(0, 0, vw, 0);
    g.addColorStop(0, 'rgba(4,6,11,0)'); g.addColorStop(.28, 'rgba(4,6,11,.55)'); g.addColorStop(.72, 'rgba(4,6,11,.55)'); g.addColorStop(1, 'rgba(4,6,11,0)');
    c.fillStyle = g; c.fillRect(0, 0, vw, vh);
  }
  let anim = null;
  function loop(t) {
    if (anim) { const k = clamp((t - anim.t0) / anim.dur); anim.fn(k); if (k >= 1) { const a = anim; anim = null; a.end && a.end(); } }
    cam.y = 420 + scrollY * .35;
    draw(t);
    requestAnimationFrame(loop);
  }
  if (reduce) { draw(0); addEventListener('scroll', () => { cam.y = 420 + scrollY * .35; draw(0); }, { passive: true }); }
  else requestAnimationFrame(loop);
  const go = (dur, fn) => new Promise(res => { anim = { t0: performance.now(), dur, fn, end: res }; });

  function arrive() {
    if (reduce || !root.classList.contains('arrive')) { if (hash) hash.scrollIntoView(); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('lit')));
    setTimeout(() => root.classList.remove('arrive'), 450);
    const z0 = cam.z;
    go(2200, k => { cam.z = lerp(z0, CAM_Z, eout(k)); }).then(() => { if (hash) hash.scrollIntoView({ behavior: 'smooth' }); });
  }
  // leaving: the document folds back into the wall; towards home the door's light takes over
  let leaving = false;
  async function leave(url, home) {
    if (leaving) return; leaving = true;
    if (reduce) { location.href = url; return; }
    const sy = scrollY;
    root.classList.add('leave');
    if (home && deep) root.classList.add('out');
    const z0 = cam.z;
    await go(home && deep ? 1700 : 1100, k => { if (sy) scrollTo(0, sy * (1 - eio(clamp(k / .5)))); cam.z = lerp(z0, home ? 620 : 420, Math.pow(k, 2)); });
    location.href = url;
  }
  const plainClick = e => e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;   // new-tab clicks keep the browser's behaviour
  document.querySelectorAll('[data-back]').forEach(a => a.addEventListener('click', e => { if (!plainClick(e)) return; e.preventDefault(); leave(a.getAttribute('href'), true); }));
  document.querySelectorAll('[data-door]').forEach(a => a.addEventListener('click', e => {
    const href = a.getAttribute('href'), same = href.split('#')[0] === location.pathname;
    if (same || !plainClick(e)) return;   // a link to this same page just scrolls
    e.preventDefault(); leave(href, false);
  }));
  // back/forward cache: restored after leaving, show the document again
  addEventListener('pageshow', e => {
    if (!e.persisted || !leaving) return;
    leaving = false; anim = null; cam.z = CAM_Z;
    root.classList.remove('leave', 'out', 'arrive', 'through'); root.classList.add('lit');
  });
  arrive();
})();
