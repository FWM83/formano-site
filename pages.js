// Privacy, Terms and 404: the title's words rise through a mask; section headings settle in as they scroll into view.
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var st = document.createElement('style');
  st.textContent = '.w{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.1em;margin-bottom:-.1em}' +
    '.wi{display:inline-block;animation:pgRise 1.1s cubic-bezier(.2,.8,.2,1) var(--d) both}' +
    '@keyframes pgRise{from{transform:translateY(115%) skewY(7deg)}}' +
    '.pg-h{transition:opacity .8s ease,transform .9s cubic-bezier(.2,.8,.2,1)}.pg-h:not(.on){opacity:0;transform:translateX(-14px)}';
  document.head.appendChild(st);
  var h1 = document.querySelector('h1');
  if (h1) {
    h1.setAttribute('aria-label', h1.textContent);
    var words = h1.textContent.split(/(\s+)/); h1.textContent = '';
    var i = 0;
    words.forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) { h1.appendChild(document.createTextNode(part)); return; }
      var w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
      var wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = part; wi.style.setProperty('--d', (100 + i++ * 90) + 'ms');
      w.appendChild(wi); h1.appendChild(w);
    });
  }
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .3 });
  [].slice.call(document.querySelectorAll('h2')).forEach(function (h) { h.classList.add('pg-h'); io.observe(h); });
})();
