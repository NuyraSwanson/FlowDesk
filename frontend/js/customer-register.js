/* FlowDesk customer registration */

// Change this to your Spring Boot server address.
const API_URL = 'http://localhost:8080/api/auth/register/customer';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const $ = (s) => document.querySelector(s);

const form = $('#registerForm');
const alertBox = $('#formAlert');
const submitBtn = $('#submitBtn');

const RULES = {
    fullName:        v => v.trim().length < 2 ? 'Enter your full name.' : '',
    email:           v => !v.trim() ? 'Enter your email address.' : !EMAIL_RE.test(v.trim()) ? 'Enter a valid email address.' : '',
    phone:           v => { const d = v.replace(/\D/g, ''); return d.length < 9 || d.length > 15 ? 'Enter a valid phone number.' : ''; },
    password:        v => v.length < 8 ? 'Use at least 8 characters.' : (!/[A-Za-z]/.test(v) || !/\d/.test(v)) ? 'Include at least one letter and one number.' : '',
    confirmPassword: v => v !== $('#password').value ? 'Passwords do not match.' : ''
};

function setError(input, message) {
    const err = input.closest('.form-group').querySelector('.error-message');
    err.textContent = message;
    input.classList.toggle('input-error', Boolean(message));
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    return !message;
}

function validate() {
    let first = null;
    Object.keys(RULES).forEach(function (id) {
        const el = document.getElementById(id);
        if (!setError(el, RULES[id](el.value)) && !first) first = el;
    });
    const termsOk = $('#terms').checked;
    $('#termsError').textContent = termsOk ? '' : 'Please accept the Terms and Privacy Policy to continue.';
    if (!termsOk && !first) first = $('#terms');
    if (first) first.focus();
    return !first;
}

function showAlert(msg) { alertBox.textContent = msg; alertBox.hidden = false; }

function setLoading(on) {
    submitBtn.disabled = on;
    submitBtn.classList.toggle('loading', on);
    submitBtn.querySelector('.btn-label').textContent = on ? 'Creating your account...' : 'Create account';
}

/* Clear a field's error as the person types */
form.addEventListener('input', function (e) {
    const el = e.target;
    el.classList.remove('input-error');
    const group = el.closest('.form-group');
    const err = group && group.querySelector('.error-message');
    if (err && el.type !== 'checkbox') err.textContent = '';
    if (el.id === 'terms') $('#termsError').textContent = '';
    alertBox.hidden = true;
});

/* Show / hide passwords */
$('#showPw').addEventListener('change', function (e) {
    ['password', 'confirmPassword'].forEach(function (id) {
        document.getElementById(id).type = e.target.checked ? 'text' : 'password';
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
            credentials: 'include',
            body: JSON.stringify({
                fullName: $('#fullName').value.trim(),
                email: $('#email').value.trim(),
                phone: $('#phone').value.trim(),
                password: $('#password').value,
                marketingOptIn: $('#marketing').checked
            })
        });

        if (res.status === 409) {
            setError($('#email'), 'An account with this email already exists.');
            $('#email').focus();
            return;
        }
        if (res.status === 400) return showAlert('Some details were not accepted. Please check them and try again.');
        if (!res.ok)            return showAlert('Something went wrong. Please try again.');

        window.location.href = 'login.html?registered=customer';
    } catch (err) {
        showAlert('Cannot reach the server. Check your connection and try again.');
    } finally {
        setLoading(false);
    }
});