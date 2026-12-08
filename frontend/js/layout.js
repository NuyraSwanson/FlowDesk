/* FlowDesk shared layout: one navbar and footer for every public page.
   Usage on each page:
     <div id="site-header" data-root=""   ></div>   (page in the project root)
     <div id="site-header" data-root="../"></div>   (page inside /pages)
     optional: data-active="login" to mark the current page
     <div id="site-footer" data-root="../"></div>
   then load this file near the end of <body>.  */
(function () {
    var headerSlot = document.getElementById('site-header');
    var footerSlot = document.getElementById('site-footer');
    var slot = headerSlot || footerSlot;
    if (!slot) return;

    var root  = slot.getAttribute('data-root') || '';
    var pages = root === '' ? 'pages/' : (root === '/' ? '/pages/' : '');   // path to the /pages folder
    var active = headerSlot ? headerSlot.getAttribute('data-active') : '';

    function current(name) { return active === name ? ' aria-current="page"' : ''; }

    var header =
    '<header>' +
      '<nav class="navbar" aria-label="Main navigation">' +
        '<a href="' + root + 'index.html" class="logo">' +
          '<img src="' + root + 'images/flowdesk-logo.png" alt="" class="logo-image">' +
          '<span>FlowDesk</span>' +
        '</a>' +
        '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="navMenu" aria-label="Open menu"><span class="bars"></span></button>' +
        '<ul class="nav-links" id="navMenu">' +
          '<li><a href="' + root + 'index.html#features">Features</a></li>' +
          '<li><a href="' + root + 'index.html#how-it-works">How it works</a></li>' +
          '<li><a href="' + root + 'index.html#industries">Who it\u2019s for</a></li>' +
          '<li><a href="' + root + 'index.html#faq">FAQ</a></li>' +
        '</ul>' +
        '<div class="nav-buttons">' +
          '<a href="' + pages + 'login.html" class="btn btn-outline"' + current('login') + '>Login</a>' +
          '<a href="' + pages + 'choose-account.html" class="btn btn-primary"' + current('join') + '>Join now</a>' +
        '</div>' +
      '</nav>' +
    '</header>';

    var footer =
    '<footer>' +
      '<div class="footer-left">' +
        '<div class="logo">' +
          '<img src="' + root + 'images/flowdesk-logo.png" alt="" class="logo-image">' +
          '<span>FlowDesk</span>' +
        '</div>' +
        '<p>Making business management simple, modern and enjoyable.</p>' +
      '</div>' +
      '<div class="footer-links">' +
        '<a href="' + pages + 'privacy.html">Privacy</a><a href="' + pages + 'terms.html">Terms</a><a href="' + pages + 'faq.html">Support</a><a href="' + pages + 'contact.html">Contact</a>' +
      '</div>' +
      '<div class="footer-right">\u00A9 2026 FlowDesk. All rights reserved.</div>' +
    '</footer>';

    if (headerSlot) headerSlot.outerHTML = header;
    if (footerSlot) footerSlot.outerHTML = footer;

    /* Mobile menu */
    var nav = document.querySelector('.navbar');
    var btn = document.querySelector('.nav-toggle');
    if (!nav || !btn) return;

    function setOpen(open) {
        nav.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', String(open));
        btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    btn.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) setOpen(false); });
})();