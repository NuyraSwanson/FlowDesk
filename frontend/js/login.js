/* FlowDesk login page */

// Change this to your Spring Boot server address.
const API_URL = 'http://localhost:8080/api/auth/login';

// Where each role lands after logging in (create these pages later).
const HOME_BY_ROLE = {
    BUSINESS_OWNER: 'business-dashboard.html',
    STAFF:          'business-dashboard.html',
    CUSTOMER:       'customer-dashboard.html',
    ADMIN:          'admin-dashboard.html'
};

const form      = document.getElementById('loginForm');
const emailEl   = document.getElementById('email');
const passEl    = document.getElementById('password');
const alertBox  = document.getElementById('formAlert');
const submitBtn = document.getElementById('submitBtn');
const toggleBtn = document.getElementById('togglePw');

/* Show / hide password */
toggleBtn.addEventListener('click', function () {
    const show = passEl.type === 'password';
    passEl.type = show ? 'text' : 'password';
    toggleBtn.setAttribute('aria-pressed', String(show));
    toggleBtn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    toggleBtn.innerHTML = '<i data-lucide="' + (show ? 'eye-off' : 'eye') + '" aria-hidden="true"></i>';
    lucide.createIcons();
});

/* Helpers */
function setError(input, errorId, message) {
    document.getElementById(errorId).textContent = message;
    input.classList.toggle('input-error', Boolean(message));
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    return !message;
}

function validate() {
    const email = emailEl.value.trim();
    const emailOk = setError(
        emailEl, 'emailError',
        !email ? 'Enter your email address.'
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter a valid email address.' : ''
    );
    const passOk = setError(passEl, 'passwordError', passEl.value ? '' : 'Enter your password.');
    return emailOk && passOk;
}

function showAlert(message) {
    alertBox.textContent = message;
    alertBox.hidden = false;
}

function setLoading(on) {
    submitBtn.disabled = on;
    submitBtn.classList.toggle('loading', on);
    submitBtn.querySelector('.btn-label').textContent = on ? 'Logging in...' : 'Log in';
}

/* Clear errors as the person types */
[emailEl, passEl].forEach(function (el) {
    el.addEventListener('input', function () {
        alertBox.hidden = true;
        setError(el, el.id + 'Error', '');
    });
});

/* Submit */
form.addEventListener('submit', async function (e) {
    e.preventDefault();
    alertBox.hidden = true;
    if (!validate()) return;

    setLoading(true);
    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include', // lets the server set a secure cookie
            body: JSON.stringify({
                email: emailEl.value.trim(),
                password: passEl.value,
                remember: document.getElementById('remember').checked
            })
        });

        if (res.status === 401) return showAlert('Incorrect email or password.');
        if (res.status === 403) return showAlert('Please verify your email address before logging in.');
        if (res.status === 429) return showAlert('Too many attempts. Please wait a moment and try again.');
        if (!res.ok)            return showAlert('Something went wrong. Please try again.');

        const data = await res.json();               // expected: { role: "CUSTOMER", ... }
        window.location.href = HOME_BY_ROLE[data.role] || '../index.html';
    } catch (err) {
        showAlert('Cannot reach the server. Check your connection and try again.');
    } finally {
        setLoading(false);
    }
});