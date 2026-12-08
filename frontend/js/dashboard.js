/* FlowDesk dashboard helpers (shared by business and customer dashboards) */
const $  = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const DAY_MS = 864e5;
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pad = n => String(n).padStart(2, '0');
const startOfDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const TODAY = startOfDay(new Date());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseISO = s => { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
const diffDays = s => Math.round((parseISO(s) - TODAY) / DAY_MS);
const toMin = t => { const p = t.split(':'); return +p[0] * 60 + +p[1]; };
const fromMin = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const weekStart = d => addDays(startOfDay(d), -((d.getDay() + 6) % 7)); // Monday
const nextDow = dn => { for (let k = 0; k < 7; k++) { const d = addDays(TODAY, k); if (d.getDay() === dn) return d; } };
const money = n => 'R' + Math.round(n).toLocaleString('en-ZA');
const initials = n => n.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icons = () => { if (window.lucide) lucide.createIcons(); };

function prettyDate(s) {
    const n = diffDays(s);
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n === -1) return 'Yesterday';
    return parseISO(s).toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short' });
}
function longDate(s) { return parseISO(s).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' }); }

function mulberry32(a) {
    return function () {
        a |= 0; a = a + 0x6D2B79F5 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

let toastTimer;
function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3200);
}

/* Charts */
function barsHtml(items, fmt) {
    const max = Math.max(1, ...items.map(i => i.value));
    return '<div class="bars">' + items.map(i =>
        '<div class="bar-col"><span class="bar-val">' + (i.value ? (fmt ? fmt(i.value) : i.value) : '') + '</span>' +
        '<div class="bar-area"><div class="bar" style="--h:' + Math.round(i.value / max * 100) + '%"></div></div>' +
        '<small>' + esc(i.label) + '</small></div>').join('') + '</div>';
}
function hbarsHtml(items, fmt) {
    const max = Math.max(1, ...items.map(i => i.value));
    return '<div class="hbars">' + items.map(i =>
        '<div class="hbar"><div class="hbar-top"><span>' + esc(i.label) + '</span><b>' + (fmt ? fmt(i.value) : i.value) + '</b></div>' +
        '<div class="hbar-track"><i style="width:' + Math.round(i.value / max * 100) + '%"></i></div></div>').join('') + '</div>';
}

/* Dialog */
function openDialog(html, cls) {
    const d = $('#dlg');
    d.className = cls || '';
    d.innerHTML = html;
    if (!d.open) d.showModal();
    icons();
    return d;
}
function closeDialog() { const d = $('#dlg'); if (d.open) d.close(); }
document.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]') || e.target === $('#dlg')) closeDialog();
});

function formDialog(o) {
    const fields = o.fields.map(function (f) {
        const id = 'f_' + f.id;
        const input = f.type === 'select'
            ? '<select id="' + id + '">' + f.options.map(x => '<option value="' + esc(x.value !== undefined ? x.value : x) + '">' + esc(x.label !== undefined ? x.label : x) + '</option>').join('') + '</select>'
            : '<input id="' + id + '" type="' + (f.type || 'text') + '" placeholder="' + esc(f.placeholder || '') + '" value="' + esc(f.value || '') + '"' + (f.min !== undefined ? ' min="' + f.min + '"' : '') + '>';
        return '<div class="field"><label for="' + id + '">' + f.label + '</label>' + input + '<span class="field-error"></span></div>';
    }).join('');
    const d = openDialog('<form class="dlg-body" novalidate><h3>' + o.title + '</h3>' + (o.intro ? '<p class="muted">' + o.intro + '</p>' : '') + fields +
        '<div class="dlg-actions"><button type="button" class="dbtn ghost" data-close>Cancel</button><button class="dbtn primary">' + (o.submit || 'Save') + '</button></div></form>');
    $('form', d).addEventListener('submit', function (e) {
        e.preventDefault();
        let ok = true;
        const vals = {};
        o.fields.forEach(function (f) {
            const el = $('#f_' + f.id, d);
            const v = el.value.trim();
            const err = f.validate ? f.validate(v) : (f.required && !v ? 'This field is required.' : '');
            el.closest('.field').querySelector('.field-error').textContent = err || '';
            if (err) ok = false;
            vals[f.id] = v;
        });
        if (ok) { closeDialog(); o.onSave(vals); }
    });
    const first = $('input,select', d);
    if (first) first.focus();
}

/* Chat helpers */
function addMsg(box, who, html) {
    const m = document.createElement('div');
    m.className = 'msg ' + who;
    m.innerHTML = (who === 'ai' ? '<span class="ai-av"><i data-lucide="sparkles"></i></span>' : '') + '<div class="bubble">' + html + '</div>';
    box.appendChild(m);
    icons();
    box.scrollTop = box.scrollHeight;
    return m;
}
function aiReply(box, html, delay) {
    const m = addMsg(box, 'ai', '<span class="typing"><i></i><i></i><i></i></span>');
    return new Promise(function (resolve) {
        setTimeout(function () {
            m.querySelector('.bubble').innerHTML = html;
            icons();
            box.scrollTop = box.scrollHeight;
            resolve(m);
        }, delay || 700);
    });
}

/* Views and routing */
function initViews(titles, renderers) {
    function show(name) {
        if (!renderers[name]) name = Object.keys(renderers)[0];
        $$('.view').forEach(v => { v.hidden = v.id !== 'view-' + name; });
        $$('.side-link').forEach(a => a.classList.toggle('active', a.dataset.view === name));
        $('#pageTitle').textContent = titles[name];
        document.title = titles[name] + ' | FlowDesk';
        renderers[name]();
        icons();
        document.body.classList.remove('nav-open');
        window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', () => show(location.hash.slice(1)));
    $('#menuBtn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
    $('#scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
    document.addEventListener('click', function (e) {
        const g = e.target.closest('[data-go]');
        if (!g) return;
        e.preventDefault();
        closeDialog();
        if (location.hash.slice(1) === g.dataset.go) show(g.dataset.go);
        else location.hash = g.dataset.go;
    });
    show(location.hash.slice(1));
    return { show: show, current: () => location.hash.slice(1) || Object.keys(renderers)[0] };
}