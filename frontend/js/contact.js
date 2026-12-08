/* FlowDesk: contact form */

// Change this to your server address. With Supabase this can insert a row or call an Edge Function.
const API_URL = 'http://localhost:8080/api/contact';
// Set to false once the backend exists. While true, success is shown without sending anything.
const DEMO = true;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const $ = s => document.querySelector(s);
const form = $('#form'), alertBox = $('#formAlert'), btn = $('#submitBtn');

const RULES = {
    name:    v => v.trim().length < 2 ? 'Enter your name.' : '',
    email:   v => !v.trim() ? 'Enter your email address.' : !EMAIL_RE.test(v.trim()) ? 'Enter a valid email address.' : '',
    topic:   v => !v ? 'Choose a topic.' : '',
    message: v => v.trim().length < 10 ? 'Tell us a little more (at least 10 characters).' : ''
};
function setError(el, msg) {
    el.closest('.form-group').querySelector('.error-message').textContent = msg;
    el.classList.toggle('input-error', Boolean(msg));
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
}
form.addEventListener('input', function (e) {
    const g = e.target.closest('.form-group');
    if (g) { e.target.classList.remove('input-error'); g.querySelector('.error-message').textContent = ''; }
    alertBox.hidden = true;
});
function setLoading(on) {
    btn.disabled = on;
    btn.classList.toggle('loading', on);
    btn.querySelector('.btn-label').textContent = on ? 'Sending...' : 'Send message';
}

form.addEventListener('submit', async function (e) {
    e.preventDefault();
    alertBox.hidden = true;
    if ($('#website').value) return; // spam trap: real people never fill this hidden field
    let first = null;
    Object.keys(RULES).forEach(function (id) {
        const el = document.getElementById(id);
        if (!setError(el, RULES[id](el.value)) && !first) first = el;
    });
    if (first) { first.focus(); return; }

    setLoading(true);
    try {
        if (!DEMO) {
            const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: $('#name').value.trim(), email: $('#email').value.trim(), topic: $('#topic').value, message: $('#message').value.trim() }) });
            if (res.status === 429) { alertBox.className = 'form-alert'; alertBox.textContent = 'Too many messages. Please wait a few minutes and try again.'; alertBox.hidden = false; return; }
            if (!res.ok) { alertBox.className = 'form-alert'; alertBox.textContent = 'Something went wrong. Please try again.'; alertBox.hidden = false; return; }
        } else { await new Promise(r => setTimeout(r, 700)); }
        form.reset();
        alertBox.className = 'form-alert success';
        alertBox.textContent = 'Thank you, your message has been sent' + (DEMO ? ' (demo: nothing was actually sent)' : '') + '.';
        alertBox.hidden = false;
        alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
        alertBox.className = 'form-alert';
        alertBox.textContent = 'Cannot reach the server. Check your connection and try again.';
        alertBox.hidden = false;
    } finally {
        setLoading(false);
    }
});