// formano.ai boot: runs in <head> before first paint on every page. Picks the render mode and whether the
// "Raising the monolith" intro plays. Nothing is stored in the browser: the decision uses only this navigation.
//   deep  - the 3D tower journey (large screens)       flat - phones, small or short screens, reduced motion
//   intro - home only: a fresh arrival (typed address, bookmark or a link from another site). Skipped on refresh,
//           back/forward, links between pages of this site, section links (#...), reduced motion and flat mode.
//   emerge - home, arriving from another page of this site: the camera comes back out of the tower's door.
//   arrive / through - legal pages: the document hinges out of the chamber wall; "through" adds the door's light.
if (window.top !== window.self) { try { window.top.location = window.location.href; } catch (e) { /* framed */ } }
(function () {
  var h = document.documentElement;
  h.classList.add('js');
  try {
    var mm = function (q) { return !!(window.matchMedia && matchMedia(q).matches); };
    var reduce = mm('(prefers-reduced-motion: reduce)');
    var flat = reduce || mm('(max-width: 900px), (max-height: 560px)');
    h.classList.add(flat ? 'flat' : 'deep');
    if (reduce) h.classList.add('reduce');
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var type = nav ? nav.type : (performance.navigation && performance.navigation.type === 1 ? 'reload' : 'navigate');
    var ref = null;
    try { ref = document.referrer ? new URL(document.referrer) : null; } catch (e) { ref = null; }
    var isHome = function (p) { return p === '/' || p === '/index.html'; };
    var internal = !!ref && ref.host === location.host;
    if (isHome(location.pathname)) {
      if (flat || location.hash) return;
      if (type === 'navigate' && internal && !isHome(ref.pathname)) h.classList.add('emerge');
      else if (type === 'navigate' && !internal) h.classList.add('intro');
    } else {
      h.classList.add('docpage');
      if (reduce) return;
      h.classList.add('arrive');
      if (!flat && internal && isHome(ref.pathname) && type === 'navigate') h.classList.add('through');
    }
  } catch (e) { /* no intro */ }
})();
