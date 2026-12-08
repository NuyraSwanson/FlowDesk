/* FAQ search and category filter */
(function () {
    var q = document.getElementById('faqSearch');
    var chips = Array.prototype.slice.call(document.querySelectorAll('.faq-chip'));
    var items = Array.prototype.slice.call(document.querySelectorAll('.faq-list details'));
    var groups = Array.prototype.slice.call(document.querySelectorAll('.faq-group'));
    var none = document.getElementById('faqNone');
    var cat = 'all';

    function apply() {
        var term = q.value.trim().toLowerCase(), shown = 0;
        items.forEach(function (d) {
            var ok = (cat === 'all' || d.dataset.cat === cat) && (!term || d.textContent.toLowerCase().indexOf(term) > -1);
            d.hidden = !ok;
            if (ok) shown++;
        });
        groups.forEach(function (g) { g.hidden = !g.querySelector('details:not([hidden])'); });
        none.hidden = shown > 0;
    }
    q.addEventListener('input', apply);
    chips.forEach(function (c) {
        c.addEventListener('click', function () {
            cat = c.dataset.cat;
            chips.forEach(function (x) { x.setAttribute('aria-pressed', String(x === c)); });
            apply();
        });
    });
})();