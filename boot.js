document.documentElement.classList.add('js');
// First-visit intro: plays on a fresh arrival (typed address, bookmark or a link from another site). Skipped on
// refresh, back/forward, links between pages of this site, section links, and when reduced motion is preferred.
// Nothing is stored in the browser.
(function () {
  try {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var type = nav ? nav.type : (performance.navigation && performance.navigation.type === 1 ? 'reload' : 'navigate');
    var internal = document.referrer && new URL(document.referrer).host === location.host;
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var home = location.pathname === '/' || location.pathname === '/index.html';
    if (home && type === 'navigate' && !internal && !still && !location.hash) document.documentElement.classList.add('intro');
  } catch (e) { /* no intro */ }
})();
