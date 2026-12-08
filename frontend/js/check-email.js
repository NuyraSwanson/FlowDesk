/* FlowDesk: "check your email" page (works for email verification and password reset) */

// Set to false once the backend exists. While true, "resend" only shows a confirmation.
const DEMO = true;
// With Supabase this becomes supabase.auth.resend(...) or resetPasswordForEmail().
const RESEND_URL = 'http://localhost:8080/api/auth/resend';

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
const type = params.get('type') === 'reset' ? 'reset' : 'verify';
const email = params.get('email') || '';

const COPY = {
    verify: { title: 'Verify your email', text: 'We sent a verification link to', after: 'Open it to finish setting up your account.', icon: 'mail-check' },
    reset:  { title: 'Check your email', text: 'If an account exists for', after: 'we have sent a link to reset your password.', icon: 'mail' }
};
const c = COPY[type];
$('#title').textContent = c.title;
$('#lead').textContent = c.text + ' ';
$('#after').textContent = (email ? ' ' : '') + c.after;
$('#addr').textContent = email || 'your email address';
document.title = c.title + ' | FlowDesk';
if (window.lucide) { /* icon is swapped before lucide runs */ }
$('#badgeIcon').setAttribute('data-lucide', c.icon);
$('#backLink').href = type === 'reset' ? 'forgot-password.html' : 'business-register.html';
$('#backLink').textContent = type === 'reset' ? 'Use a different email' : 'Wrong email? Start again';

const resend = $('#resend'), note = $('#resendNote');
let timer = null;
function cooldown(seconds) {
    resend.disabled = true;
    let left = seconds;
    resend.textContent = 'Resend in ' + left + 's';
    clearInterval(timer);
    timer = setInterval(function () {
        left--;
        if (left <= 0) { clearInterval(timer); resend.disabled = false; resend.textContent = 'Resend email'; }
        else resend.textContent = 'Resend in ' + left + 's';
    }, 1000);
}
resend.addEventListener('click', async function () {
    note.textContent = '';
    try {
        if (!DEMO) {
            const res = await fetch(RESEND_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email, type: type }) });
            if (res.status === 429) { note.textContent = 'Please wait a little before asking for another email.'; return; }
        }
        note.textContent = 'Sent again. It can take a few minutes to arrive.';
        cooldown(30);
    } catch (err) {
        note.textContent = 'Cannot reach the server. Try again in a moment.';
    }
});
cooldown(30);