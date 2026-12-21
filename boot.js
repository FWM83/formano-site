document.documentElement.classList.add('js');
// Show the intro only on a fresh arrival (typed address, bookmark or a link from another site): not on refresh,
// back/forward, links between pages of this site, or when the visitor prefers reduced motion. Nothing is stored.
(function () {
  var ENABLED = false;   // switched on once the intro design is chosen
  if (!ENABLED) return;
  try {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var type = nav ? nav.type : (performance.navigation && performance.navigation.type === 1 ? 'reload' : 'navigate');
    var internal = document.referrer && new URL(document.referrer).host === location.host;
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (type === 'navigate' && !internal && !still && !location.hash) document.documentElement.classList.add('intro');
  } catch (e) { /* no intro */ }
})();
