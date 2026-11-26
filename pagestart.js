// Runs first on every page, before anything is drawn. The page's colors come
// from settings.md, which takes a moment to arrive, so the colors it had last
// time on this device are put in place straight away: the page never starts
// out in the wrong color. (page.js and the home page note them down each time
// they apply settings.md. A first visit uses the colors in page.css.)
//
// The page itself stays hidden until it's ready (page.css), so nothing shows
// half-made: in the wrong order, or in a stand-in font.
(() => {
  try {
    const colors = JSON.parse(localStorage.getItem('sfs-colors') || 'null');
    if (!colors) return;
    const root = document.documentElement.style;
    for (const name of ['bg', 'fg', 'accent']) {
      if (typeof colors[name] === 'string' && colors[name]) root.setProperty('--' + name, colors[name]);
    }
  } catch (e) { /* no storage here (a private window): page.css's colors */ }
})();
