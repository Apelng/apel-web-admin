/*!
 * Apel website popup — driven entirely by Apel Admin.
 *
 * What it does
 *   Looks up the ONE popup that is switched on for this site in Apel Admin
 *   (Websites → <site> → Popups) and shows it. The image, link, delay and
 *   on/off switch all live in the admin. Nothing about the popup is written
 *   in the website's HTML any more.
 *
 * How to use (once per site, normally on the home page only)
 *   1. Copy this file to the site as  js/apel-popup.js
 *   2. Add this before </body>:
 *        <script src="js/apel-popup.js" data-site="asset" defer></script>
 *      data-site is one of:  apel-group | wealth | registrars | asset | trust
 *
 * Reads:  Firestore  sites/<data-site>/popups  where active == true
 * Needs:  nothing else (no jQuery, no CSS file). Safe to include on any page —
 *         if there is no active popup, or anything fails, it does nothing.
 *
 * Keep this file identical across sites. To change popup behaviour, change it
 * here (apeladmin/site-snippets/apel-popup.js) and re-copy it to each site.
 */
(function () {
  'use strict';

  var script  = document.currentScript || document.querySelector('script[data-site][src*="apel-popup"]');
  var SITE_ID = script && script.getAttribute('data-site');
  if (!SITE_ID) {
    console.warn('[apel-popup] Add data-site="<site id>" to the script tag.');
    return;
  }

  // Public web config of the shared Apel Firebase project (same as every Apel site).
  var FIREBASE_URL = 'https://www.gstatic.com/firebasejs/10.14.1/';
  var FIREBASE_CONFIG = {
    apiKey:            'AIzaSyDLoY1NqbQebgzcMiQlWUGXdjsJV6fmCJk',
    authDomain:        'apel-website-de6aa.firebaseapp.com',
    projectId:         'apel-website-de6aa',
    storageBucket:     'apel-website-de6aa.firebasestorage.app',
    messagingSenderId: '834884416615',
    appId:             '1:834884416615:web:312448749347f7fa0b10c2',
  };

  // ── helpers ────────────────────────────────────────────────────────────────

  // Only ever link to http(s) — never javascript:, data:, etc.
  function safeUrl(value) {
    if (!value || typeof value !== 'string') return null;
    try {
      var u = new URL(value.trim(), location.href);
      return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : null;
    } catch (e) {
      return null;
    }
  }

  function millis(ts) {
    return ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0;
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload  = function () { resolve(img); };
      img.onerror = function () { reject(new Error('popup image failed to load')); };
      img.src = src;
    });
  }

  // ── styles (namespaced so they can't clash with a site's own CSS) ─────────

  function injectStyles() {
    if (document.getElementById('apel-popup-style')) return;
    var css =
      '.apel-popup{position:fixed;top:0;right:0;bottom:0;left:0;z-index:100000;display:flex;align-items:center;justify-content:center;' +
        'padding:24px;background:rgba(8,12,16,.72);opacity:0;visibility:hidden;transition:opacity .25s ease,visibility 0s linear .25s;}' +
      '.apel-popup.is-open{opacity:1;visibility:visible;transition:opacity .25s ease;}' +
      '.apel-popup__card{position:relative;margin:0;max-width:92vw;transform:translateY(8px) scale(.98);transition:transform .25s ease;}' +
      '.apel-popup.is-open .apel-popup__card{transform:none;}' +
      '.apel-popup__card a{display:block;line-height:0;}' +
      '.apel-popup__img{display:block;width:auto;height:auto;max-width:92vw;max-height:85vh;object-fit:contain;border-radius:10px;' +
        'box-shadow:0 24px 70px rgba(0,0,0,.45);background:#fff;}' +
      '.apel-popup__close{position:fixed;top:16px;right:16px;width:40px;height:40px;border:0;border-radius:50%;padding:0;cursor:pointer;' +
        'display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.94);color:#111;font:400 26px/1 Arial,sans-serif;' +
        'box-shadow:0 2px 10px rgba(0,0,0,.35);transition:transform .15s ease,background .15s ease;}' +
      '.apel-popup__close:hover{background:#fff;transform:scale(1.08);}' +
      '.apel-popup__close:focus-visible,.apel-popup__card a:focus-visible{outline:3px solid #8abf42;outline-offset:3px;}' +
      '@media (max-width:768px){.apel-popup{padding:12px}.apel-popup__close{top:10px;right:10px;width:36px;height:36px;font-size:24px}}' +
      '@media (prefers-reduced-motion:reduce){.apel-popup,.apel-popup__card,.apel-popup__close{transition:none}}';
    var style = document.createElement('style');
    style.id = 'apel-popup-style';
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ── render ────────────────────────────────────────────────────────────────

  function show(popup) {
    injectStyles();

    var link = safeUrl(popup.linkUrl);
    var prevOverflow = document.body.style.overflow;
    var opener = document.activeElement;

    var overlay = document.createElement('div');
    overlay.className = 'apel-popup';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', popup.title || 'Announcement');

    var card = document.createElement('div');
    card.className = 'apel-popup__card';

    var img = document.createElement('img');
    img.className = 'apel-popup__img';
    img.src = popup.imageUrl;
    img.alt = popup.title || 'Announcement';

    if (link) {
      var a = document.createElement('a');
      a.href = link;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.appendChild(img);
      card.appendChild(a);
    } else {
      card.appendChild(img);
    }

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'apel-popup__close';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.innerHTML = '&times;';

    overlay.appendChild(card);
    overlay.appendChild(closeBtn);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    function close() {
      document.removeEventListener('keydown', onKey, true);
      overlay.classList.remove('is-open');
      document.body.style.overflow = prevOverflow;
      setTimeout(function () { overlay.remove(); }, 300);
      if (opener && typeof opener.focus === 'function') opener.focus();
    }

    function onKey(e) {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      // Keep keyboard focus inside the popup while it is open.
      var items = link ? [card.querySelector('a'), closeBtn] : [closeBtn];
      var i = items.indexOf(document.activeElement);
      e.preventDefault();
      items[(i + (e.shiftKey ? items.length - 1 : 1)) % items.length].focus();
    }

    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', onKey, true);

    // next frame so the CSS transition runs
    requestAnimationFrame(function () {
      overlay.classList.add('is-open');
      closeBtn.focus();
    });
  }

  // ── boot ──────────────────────────────────────────────────────────────────

  function pickActive(snap) {
    var popups = snap.docs.map(function (d) { return d.data(); })
      .filter(function (p) { return p && typeof p.imageUrl === 'string' && p.imageUrl.trim(); });
    // The admin only allows one active popup; if there is ever more than one, use the newest.
    popups.sort(function (a, b) { return millis(b.updatedAt) - millis(a.updatedAt); });
    return popups[0] || null;
  }

  Promise.all([
    import(FIREBASE_URL + 'firebase-app.js'),
    import(FIREBASE_URL + 'firebase-firestore.js'),
  ])
    .then(function (m) {
      var fs  = m[1];
      // A named app, so this never collides with any other Firebase code on the page.
      var db  = fs.getFirestore(m[0].initializeApp(FIREBASE_CONFIG, 'apel-popup'));
      return fs.getDocs(fs.query(
        fs.collection(db, 'sites', SITE_ID, 'popups'),
        fs.where('active', '==', true)
      ));
    })
    .then(function (snap) {
      var popup = pickActive(snap);
      if (!popup) return;
      var delay = typeof popup.delay === 'number' && popup.delay >= 0 ? popup.delay : 1;
      // Wait for BOTH the delay and the image, so we never flash an empty overlay.
      return Promise.all([loadImage(popup.imageUrl), wait(delay * 1000)]).then(function () { show(popup); });
    })
    .catch(function (err) {
      console.warn('[apel-popup]', err && err.message ? err.message : err);
    });
})();
