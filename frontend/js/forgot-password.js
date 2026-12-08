/* FlowDesk: forgot password */

// Change this to your server address. With Supabase this becomes supabase.auth.resetPasswordForEmail().
const API_URL = 'http://localhost:8080/api/auth/forgot-password';
// Set to false once the backend exists. While true, the success state is shown without calling a server.
const DEMO = true;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const $ = s => document.querySelector(s);
const form = $('#form'), emailEl = $('#email'), alertBox = $('#formAlert'), btn = $('#submitBtn');

function setError(msg) {
    $('#emailError').textContent = msg;
    emailEl.classList.toggle('input-error', Boolean(msg));
    emailEl.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
}
function setLoading(on) {
    btn.disabled = on;
    btn.classList.toggle('loading', on);
    btn.querySelector('.btn-label').textContent = on ? 'Sending...' : 'Send reset link';
}
function showSent() {
    $('#sentTo').textContent = emailEl.value.trim();
    $('#askState').hidden = true;
    $('#sentState').hidden = false;
    $('#resendLink').href = 'check-email.html?type=reset&email=' + encodeURIComponent(emailEl.value.trim());
}

emailEl.addEventListener('input', function () { alertBox.hidden = true; setError(''); });
$('#changeEmail').addEventListener('click', function () { $('#sentState').hidden = true; $('#askState').hidden = false; emailEl.focus(); });

form.addEventListener('submit', async function (e) {
    e.preventDefault();
    alertBox.hidden = true;
    const v = emailEl.value.trim();
    if (!setError(!v ? 'Enter your email address.' : !EMAIL_RE.test(v) ? 'Enter a valid email address.' : '')) { emailEl.focus(); return; }

    setLoading(true);
    try {
        if (DEMO) { await new Promise(r => setTimeout(r, 700)); return showSent(); }
        const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: v }) });
        if (res.status === 429) { alertBox.textContent = 'Too many requests. Please wait a few minutes and try again.'; alertBox.hidden = false; return; }
        showSent(); // Same message whether or not the account exists, so nobody can check who has an account.
    } catch (err) {
        alertBox.textContent = 'Cannot reach the server. Check your connection and try again.';
        alertBox.hidden = false;
    } finally {
        setLoading(false);
    }
});