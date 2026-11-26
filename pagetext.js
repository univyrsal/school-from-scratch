// Fills a page with the words from a text file, for pages that are only
// words (contact.html). The page says which file in data-text-file, and the
// file is written the same way as the section files. {SETTING_NAME} in it is
// replaced with that setting's value, so something like a phone number is
// only written in one place.
//
// An email address in the words always stays on one line: where it's wider
// than the line it's on (a phone's screen), its letters are made smaller
// until it fits.
//
// The page waits for the words before it shows (window.pageWaits, page.js),
// and so does anything placed around them (play.js): pageTextLoaded.

window.pageTextLoaded = window.settingsLoaded.then(() => {
  const box = document.querySelector('[data-text-file]');
  if (!box) return;
  const file = box.dataset.textFile;

  const fillIn = (text) => text.replace(/\{([A-Z][A-Z0-9_]*)\}/g, (all, name) =>
    (typeof window[name] === 'string' || typeof window[name] === 'number' ? String(window[name]) : all));

  return fetch(file, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))))
    .then((text) => {
      box.innerHTML = withEmbeds(markdownToHtml(fillIn(text)),
        setting('EMBEDS', {}), setting('EMBED_HEIGHT', 420),
        setting('EMBEDS_YOU_CAN_TOUCH', []), setting('EMBED_WAKE_LABEL', 'Click to use'));
    })
    .catch((err) => {
      console.warn(file + ' could not be loaded (' + err.message + ').');
      box.innerHTML = '<p>Coming soon.</p>';
    })
    .then(() => {
      if (!markEmails(box)) return null;
      // Sized in the page's own font (page.js's fontsArrived), then again
      // whenever the window changes or a font arrives later.
      window.addEventListener('resize', () => fitEmails(box));
      if (document.fonts) document.fonts.addEventListener('loadingdone', () => fitEmails(box));
      return Promise.resolve(typeof fontsArrived !== 'undefined' ? fontsArrived : null).then(() => fitEmails(box));
    });
});
window.pageWaits.push(window.pageTextLoaded);

// Each email address in the words goes in a span of its own (.email), which
// page.css keeps on one line. Gives back how many there were.
function markEmails(box) {
  const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  const found = [];
  while (walker.nextNode()) {
    if (walker.currentNode.nodeValue.search(EMAIL) >= 0) found.push(walker.currentNode);
  }
  let count = 0;
  for (const node of found) {
    const text = node.nodeValue;
    const parts = [];
    let from = 0;
    for (const m of text.matchAll(EMAIL)) {
      parts.push(text.slice(from, m.index));
      const span = document.createElement('span');
      span.className = 'email';
      span.textContent = m[0];
      parts.push(span);
      from = m.index + m[0].length;
      count++;
    }
    parts.push(text.slice(from));
    node.replaceWith(...parts.filter((p) => p !== ''));
  }
  return count;
}

// An email address wider than the line it's on is made smaller to fit it;
// one that fits keeps the size of the words around it.
function fitEmails(box) {
  const emails = [...box.querySelectorAll('.email')];
  for (const email of emails) email.style.removeProperty('font-size');
  // The width of the line each one is on: that of the paragraph or heading
  // holding it, inside its padding.
  const roomFor = (email) => {
    let block = email.parentElement;
    while (block !== box && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement;
    const style = getComputedStyle(block);
    return block.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  };
  // All the measuring first, then all the changes.
  const sizes = emails.map((email) => {
    const room = roomFor(email), wide = email.getBoundingClientRect().width;
    return room > 0 && wide > room ? parseFloat(getComputedStyle(email).fontSize) * room / wide : 0;
  });
  emails.forEach((email, i) => {
    if (!sizes[i]) return;
    // Letters don't all shrink in exact step, so it's checked and taken
    // down a touch more until it really fits.
    let size = sizes[i] * 0.995;
    email.style.fontSize = size.toFixed(2) + 'px';
    for (let tries = 0; tries < 8 && email.getBoundingClientRect().width > roomFor(email); tries++) {
      size *= 0.98;
      email.style.fontSize = size.toFixed(2) + 'px';
    }
  });
}
