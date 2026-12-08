/* Fade-up on scroll for the inner pages */
(function () {
    var els = document.querySelectorAll('.home-head,.split,.ai-card,.lane,.flow li,.faq-group,.cta-band,.soon-list li');
    els.forEach(function (el) {
        el.setAttribute('data-reveal', '');
        el.style.setProperty('--i', Array.prototype.indexOf.call(el.parentNode.children, el));
    });
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (en) {
        en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
    }, { threshold: 0.12 });
    els.forEach(function (e) { io.observe(e); });
})();