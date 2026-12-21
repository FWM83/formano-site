// Privacy, Terms and 404: decode the headings like the main site.
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var G = '01<>/{}[]#=+*$%&ABCDEFGHJKLMNPRSTUVWXYZ';
  function decode(el, dur) {
    var orig = el.textContent, n = orig.length, lag = [], t0 = performance.now();
    el.setAttribute('aria-label', orig);
    for (var i = 0; i < n; i++) lag.push(Math.random() * .12);
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur), out = '';
      for (var j = 0; j < n; j++) out += (orig[j] === ' ' || p >= .1 + .78 * j / n + lag[j]) ? orig[j] : G[(Math.random() * G.length) | 0];
      el.textContent = p < 1 ? out : orig;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  var hs = [].slice.call(document.querySelectorAll('h1, h2'));
  if (hs[0]) decode(hs[0], 900);
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { decode(e.target, 700); io.unobserve(e.target); } }); }, { threshold: .4 });
  hs.slice(1).forEach(function (h) { io.observe(h); });
})();
