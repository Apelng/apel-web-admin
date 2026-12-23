/*!
 * Apel Registrars — Clients, driven entirely by Apel Admin.
 *
 * What it does
 *   One script for both client pages:
 *     • clients.html  (has  <div id="apc-list">)    the searchable grid of clients
 *     • client.html   (has  <div id="apc-detail">)   one client's documents, by category and year
 *   Clients, logos and documents are managed in Apel Admin
 *   (Websites -> Apel Registrars -> Clients). Nothing about a client is written in HTML.
 *
 * Reads (public, read-only)
 *   Firestore  sites/registrars/clients/<slug>
 *   Firestore  sites/registrars/clientDocs   where clientId == <slug>
 *
 * A client's address is  client.html?c=<slug>. Old links such as clients/lasaco.html are
 * redirected there by _redirects, and the ".html" is ignored below.
 *
 * Keep this file identical to apeladmin/site-snippets/apel-clients.js.
 */
(function () {
  'use strict';

  var SITE_ID = 'registrars';

  // Same public web config as every Apel site (it is not a secret).
  var FIREBASE_URL = 'https://www.gstatic.com/firebasejs/10.14.1/';
  var FIREBASE_CONFIG = {
    apiKey:            'AIzaSyDLoY1NqbQebgzcMiQlWUGXdjsJV6fmCJk',
    authDomain:        'apel-website-de6aa.firebaseapp.com',
    projectId:         'apel-website-de6aa',
    storageBucket:     'apel-website-de6aa.firebasestorage.app',
    messagingSenderId: '834884416615',
    appId:             '1:834884416615:web:312448749347f7fa0b10c2',
  };

  // The order categories appear in. Anything an admin types that is not listed follows, A to Z.
  var CATEGORY_ORDER = [
    'Annual Reports', 'EGM Reports', 'Proxy Forms', 'AGM Notices',
    'EGM Notices', 'Explanatory Notes', 'Rights Issue', 'Bonus History',
  ];

  /* DATA SOURCE */
  var dbPromise = null;
  function getDb() {
    if (!dbPromise) {
      dbPromise = Promise.all([
        import(FIREBASE_URL + 'firebase-app.js'),
        import(FIREBASE_URL + 'firebase-firestore.js'),
      ]).then(function (m) {
        // A named app, so this never collides with other Firebase code on the page.
        return { fs: m[1], db: m[1].getFirestore(m[0].initializeApp(FIREBASE_CONFIG, 'apel-clients')) };
      });
    }
    return dbPromise;
  }

  var source = {
    // every client (the page filters out unpublished ones)
    clients: function () {
      return getDb().then(function (x) {
        return x.fs.getDocs(x.fs.collection(x.db, 'sites', SITE_ID, 'clients'));
      }).then(function (snap) {
        return snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
      });
    },
    // one client, or null
    client: function (id) {
      return getDb().then(function (x) {
        return x.fs.getDoc(x.fs.doc(x.db, 'sites', SITE_ID, 'clients', id));
      }).then(function (d) { return d.exists() ? Object.assign({ id: d.id }, d.data()) : null; });
    },
    // every document uploaded for a client
    docs: function (id) {
      return getDb().then(function (x) {
        return x.fs.getDocs(x.fs.query(
          x.fs.collection(x.db, 'sites', SITE_ID, 'clientDocs'),
          x.fs.where('clientId', '==', id)
        ));
      }).then(function (snap) {
        return snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
      });
    },
  };
  /* END DATA SOURCE */

  // ── helpers ────────────────────────────────────────────────────────────────

  // Build DOM without innerHTML, so nothing an admin types can ever run as markup.
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else el.setAttribute(k, v === true ? '' : v);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
  }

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

  // Static, trusted SVG strings only (never built from data).
  var ICONS = {
    search:   '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    arrow:    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    back:     '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
    open:     '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    folder:   '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  };
  function icon(name) {
    var s = h('span', { class: 'apc-ico' });
    s.innerHTML = ICONS[name];
    return s;
  }

  function slugify(s) {
    return String(s || '').toLowerCase().replace(/\.html?$/, '').replace(/[^a-z0-9-]+/g, '').slice(0, 80);
  }

  function monogram(name) {
    var skip = { plc: 1, limited: 1, ltd: 1, the: 1, of: 1, and: 1, '&': 1 };
    var words = String(name || '').split(/\s+/).filter(function (w) { return w && !skip[w.toLowerCase()]; });
    return (words.slice(0, 2).map(function (w) { return w.charAt(0); }).join('') || '?').toUpperCase();
  }

  function byName(a, b) {
    return String(a.name || '').toLowerCase().localeCompare(String(b.name || '').toLowerCase());
  }

  function slugId(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function categoryRank(c) {
    var i = CATEGORY_ORDER.indexOf(c);
    return i === -1 ? CATEGORY_ORDER.length : i;
  }

  function formatSize(bytes) {
    if (typeof bytes !== 'number' || !isFinite(bytes) || bytes <= 0) return '';
    if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0) + ' MB';
  }

  function fileKind(d) {
    var m = /\.([a-z0-9]{2,5})(?:\?|#|$)/i.exec(String(d.fileName || '')) || /\.([a-z0-9]{2,5})(?:\?|#|$)/i.exec(String(d.fileUrl || ''));
    return m ? m[1].toUpperCase() : 'LINK';
  }

  // Cloudinary can serve a PDF as an attachment; other hosts (e.g. Google Drive) can't, so they only get "View".
  function downloadUrl(url) {
    var u = safeUrl(url);
    if (!u) return null;
    if (/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(u) && u.indexOf('/fl_attachment') === -1) {
      return u.replace('/image/upload/', '/image/upload/fl_attachment/');
    }
    return /^https:\/\/res\.cloudinary\.com\//.test(u) ? u : null;
  }

  function refreshLayout() {
    // The page uses ScrollSmoother; tell it the content height changed.
    setTimeout(function () {
      if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === 'function') window.ScrollTrigger.refresh();
    }, 60);
  }

  function setBusy(el, busy) { el.setAttribute('aria-busy', busy ? 'true' : 'false'); }

  function stateBox(title, text, actions) {
    return h('div', { class: 'apc-state', role: 'status' },
      h('div', { class: 'apc-state__icon' }, icon('folder')),
      h('h3', { text: title }),
      text ? h('p', { text: text }) : null,
      actions || null
    );
  }

  function logoBox(client, cls) {
    var box = h('div', { class: cls });
    var url = safeUrl(client.logo);
    var mono = function () { box.textContent = ''; box.appendChild(h('span', { class: 'apc-mono', text: monogram(client.name), 'aria-hidden': 'true' })); };
    if (url) {
      var img = h('img', { src: url, alt: '', loading: 'lazy', decoding: 'async' });
      img.addEventListener('error', mono);
      box.appendChild(img);
    } else {
      mono();
    }
    return box;
  }

  // ── clients.html : the grid ───────────────────────────────────────────────

  function initList(root) {
    var searchEl = document.getElementById('apc-search');
    var chipsEl  = document.getElementById('apc-chips');
    var countEl  = document.getElementById('apc-count');
    var clients = [];
    var query = '';
    var sector = '';

    function card(c) {
      var a = h('a', { class: 'apc-card', href: 'client.html?c=' + encodeURIComponent(c.id) },
        logoBox(c, 'apc-card__logo'),
        h('div', { class: 'apc-card__body' },
          h('h3', { class: 'apc-card__name', text: c.name || 'Untitled' }),
          c.sector ? h('span', { class: 'apc-tag', text: c.sector }) : null,
          h('span', { class: 'apc-card__cta' }, 'View documents', icon('arrow'))
        )
      );
      return a;
    }

    function render() {
      var q = query.trim().toLowerCase();
      var shown = clients.filter(function (c) {
        return (!sector || c.sector === sector) && (!q || String(c.name || '').toLowerCase().indexOf(q) !== -1);
      });

      root.textContent = '';
      if (!shown.length) {
        var clear = h('button', { type: 'button', class: 'apc-btn apc-btn--ghost', text: 'Clear search' });
        clear.addEventListener('click', function () { query = ''; sector = ''; searchEl.value = ''; paintChips(); render(); });
        root.classList.add('apc-grid--empty');
        root.appendChild(stateBox('No clients match your search', 'Try a different name, or clear the search to see everyone.', clear));
      } else {
        root.classList.remove('apc-grid--empty');
        shown.forEach(function (c) { root.appendChild(card(c)); });
      }
      countEl.textContent = (q || sector)
        ? 'Showing ' + shown.length + ' of ' + clients.length + ' clients'
        : clients.length + ' client' + (clients.length === 1 ? '' : 's');
      refreshLayout();
    }

    function paintChips() {
      var sectors = [];
      clients.forEach(function (c) { if (c.sector && sectors.indexOf(c.sector) === -1) sectors.push(c.sector); });
      sectors.sort();
      chipsEl.textContent = '';
      if (sectors.length < 2) { chipsEl.hidden = true; return; }
      chipsEl.hidden = false;
      [''].concat(sectors).forEach(function (s) {
        var b = h('button', { type: 'button', class: 'apc-chip' + (s === sector ? ' is-active' : ''), 'aria-pressed': s === sector ? 'true' : 'false', text: s || 'All' });
        b.addEventListener('click', function () { sector = s; paintChips(); render(); });
        chipsEl.appendChild(b);
      });
    }

    function load() {
      setBusy(root, true);
      source.clients().then(function (all) {
        clients = all.filter(function (c) { return c && c.published !== false && c.name; }).sort(byName);
        setBusy(root, false);
        searchEl.disabled = false;
        if (!clients.length) {
          root.textContent = '';
          root.classList.add('apc-grid--empty');
          root.appendChild(stateBox('No clients to show yet', 'Please check back soon.'));
          countEl.textContent = '';
          return;
        }
        paintChips();
        render();
      }).catch(function (err) {
        console.warn('[apel-clients]', err && err.message ? err.message : err);
        setBusy(root, false);
        root.textContent = '';
        root.classList.add('apc-grid--empty');
        var retry = h('button', { type: 'button', class: 'apc-btn', text: 'Try again' });
        retry.addEventListener('click', function () { root.classList.remove('apc-grid--empty'); renderSkeleton(root, 8); load(); });
        root.appendChild(stateBox('We could not load our clients', 'Please check your connection and try again.', retry));
        countEl.textContent = '';
      });
    }

    searchEl.addEventListener('input', function () { query = searchEl.value; render(); });
    searchEl.disabled = true;
    renderSkeleton(root, 8);
    load();
  }

  function renderSkeleton(root, n) {
    root.textContent = '';
    for (var i = 0; i < n; i++) {
      root.appendChild(h('div', { class: 'apc-card apc-card--skeleton', 'aria-hidden': 'true' },
        h('div', { class: 'apc-card__logo' }),
        h('div', { class: 'apc-card__body' }, h('span', { class: 'apc-sk apc-sk--line' }), h('span', { class: 'apc-sk apc-sk--short' }))
      ));
    }
  }

  // ── client.html : one client ──────────────────────────────────────────────

  function initDetail(root) {
    var titleEl = document.getElementById('apc-title');
    var crumbEl = document.getElementById('apc-crumb');
    var slug = slugify(new URLSearchParams(location.search).get('c'));

    function backLink() {
      return h('a', { class: 'apc-back', href: 'clients.html' }, icon('back'), 'All clients');
    }

    function notFound() {
      if (titleEl) titleEl.textContent = 'Client not found';
      if (crumbEl) crumbEl.textContent = 'Not found';
      setBusy(root, false);
      root.textContent = '';
      root.appendChild(backLink());
      root.appendChild(stateBox('We could not find that client',
        'The link may be out of date. You can find every client we serve on the clients page.',
        h('a', { class: 'apc-btn', href: 'clients.html', text: 'Browse all clients' })));
    }

    function failed() {
      setBusy(root, false);
      root.textContent = '';
      root.appendChild(backLink());
      var retry = h('button', { type: 'button', class: 'apc-btn', text: 'Try again' });
      retry.addEventListener('click', start);
      root.appendChild(stateBox('We could not load this page', 'Please check your connection and try again.', retry));
    }

    function fileRow(d) {
      var view = safeUrl(d.fileUrl);
      var dl   = downloadUrl(d.fileUrl);
      var meta = [fileKind(d), formatSize(d.size)].filter(Boolean).join(' · ');
      var actions = h('div', { class: 'apc-file__actions' });
      if (view) {
        actions.appendChild(h('a', { class: 'apc-btn apc-btn--ghost apc-btn--sm', href: view, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'View ' + (d.title || d.fileName || 'file') }, icon('open'), 'View'));
      }
      if (dl) {
        actions.appendChild(h('a', { class: 'apc-btn apc-btn--sm', href: dl, rel: 'noopener', 'aria-label': 'Download ' + (d.title || d.fileName || 'file') }, icon('download'), 'Download'));
      }
      return h('li', { class: 'apc-file' },
        h('span', { class: 'apc-file__type', text: fileKind(d).slice(0, 4) }),
        h('div', { class: 'apc-file__info' },
          h('p', { class: 'apc-file__title', text: d.title || d.fileName || 'Document' }),
          meta ? h('p', { class: 'apc-file__meta', text: meta }) : null
        ),
        actions
      );
    }

    function render(client, docs) {
      var yearFilter = '';

      function grouped() {
        var cats = {};
        docs.forEach(function (d) {
          if (yearFilter && String(d.year) !== yearFilter) return;
          var c = d.category || 'Other documents';
          (cats[c] = cats[c] || []).push(d);
        });
        return Object.keys(cats).sort(function (a, b) {
          return categoryRank(a) - categoryRank(b) || a.localeCompare(b);
        }).map(function (c) { return { name: c, docs: cats[c] }; });
      }

      function years() {
        var seen = {};
        docs.forEach(function (d) { if (d.year) seen[d.year] = 1; });
        return Object.keys(seen).sort(function (a, b) { return b - a; });
      }

      var side = h('aside', { class: 'apc-side' });
      var main = h('div', { class: 'apc-main' });

      side.appendChild(h('div', { class: 'apc-profile' },
        logoBox(client, 'apc-profile__logo'),
        h('h2', { class: 'apc-profile__name', text: client.name }),
        client.sector ? h('span', { class: 'apc-tag', text: client.sector }) : null,
        client.about ? h('p', { class: 'apc-profile__about', text: client.about }) : null
      ));
      var navBox = h('nav', { class: 'apc-cats', 'aria-label': 'Document categories' });
      side.appendChild(navBox);

      function paint() {
        var groups = grouped();

        navBox.textContent = '';
        navBox.appendChild(h('p', { class: 'apc-cats__label', text: 'Jump to' }));
        groups.forEach(function (g) {
          var a = h('a', { href: '#cat-' + slugId(g.name) }, h('span', { text: g.name }), h('b', { text: String(g.docs.length) }));
          a.addEventListener('click', function (e) {
            var t = document.getElementById('cat-' + slugId(g.name));
            if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
          });
          navBox.appendChild(a);
        });
        navBox.hidden = !groups.length;

        main.textContent = '';
        if (!docs.length) {
          main.appendChild(stateBox('No documents have been published yet',
            'Reports and notices for ' + client.name + ' will appear here as soon as they are available.',
            h('a', { class: 'apc-btn apc-btn--ghost', href: 'contact.html', text: 'Contact us' })));
          return;
        }

        var yrs = years();
        var head = h('div', { class: 'apc-main__head' },
          h('div', null,
            h('h2', { text: 'Documents' }),
            h('p', { text: docs.length + ' file' + (docs.length === 1 ? '' : 's') + ' available to view or download' })
          )
        );
        if (yrs.length > 1) {
          var sel = h('select', { id: 'apc-year', 'aria-label': 'Filter by year' }, h('option', { value: '', text: 'All years' }));
          yrs.forEach(function (y) { sel.appendChild(h('option', { value: y, text: y })); });
          sel.value = yearFilter;
          sel.addEventListener('change', function () { yearFilter = sel.value; paint(); refreshLayout(); });
          head.appendChild(h('label', { class: 'apc-year-filter', for: 'apc-year' }, h('span', { text: 'Year' }), sel));
        }
        main.appendChild(head);

        groups.forEach(function (g) {
          var byYear = {};
          g.docs.forEach(function (d) { (byYear[d.year || 0] = byYear[d.year || 0] || []).push(d); });
          var section = h('section', { class: 'apc-cat', id: 'cat-' + slugId(g.name) },
            h('h3', {}, g.name, h('small', { text: g.docs.length + (g.docs.length === 1 ? ' file' : ' files') }))
          );
          Object.keys(byYear).sort(function (a, b) { return b - a; }).forEach(function (y) {
            var list = h('ul', { class: 'apc-files' });
            byYear[y].sort(function (a, b) { return String(a.title || a.fileName || '').localeCompare(String(b.title || b.fileName || '')); })
              .forEach(function (d) { list.appendChild(fileRow(d)); });
            section.appendChild(h('div', { class: 'apc-year' },
              +y ? h('h4', { class: 'apc-year__label', text: y }) : null,
              list
            ));
          });
          main.appendChild(section);
        });
      }

      root.textContent = '';
      root.appendChild(backLink());
      root.appendChild(h('div', { class: 'apc-layout' }, side, main));
      setBusy(root, false);
      paint();
      refreshLayout();
    }

    function start() {
      if (!slug) { notFound(); return; }
      setBusy(root, true);
      root.textContent = '';
      root.appendChild(h('div', { class: 'apc-loading', role: 'status' }, 'Loading…'));
      Promise.all([source.client(slug), source.docs(slug)]).then(function (r) {
        var client = r[0];
        if (!client || client.published === false || !client.name) { notFound(); return; }
        document.title = client.name + ' | Apel Registrars and Corporate Services';
        if (titleEl) titleEl.textContent = client.name;
        if (crumbEl) crumbEl.textContent = client.name;
        render(client, r[1].filter(function (d) { return d && safeUrl(d.fileUrl); }));
      }).catch(function (err) {
        console.warn('[apel-clients]', err && err.message ? err.message : err);
        failed();
      });
    }

    start();
  }

  // ── boot ──────────────────────────────────────────────────────────────────

  function boot() {
    var list = document.getElementById('apc-list');
    var detail = document.getElementById('apc-detail');
    if (list) initList(list);
    else if (detail) initDetail(detail);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
