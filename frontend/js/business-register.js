/* FlowDesk business registration (3 steps) */

// Change this to your Spring Boot server address.
const API_URL = 'http://localhost:8080/api/auth/register/business';

const TOTAL = 3;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const $  = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

const form = $('#registerForm');
const alertBox = $('#formAlert');
let step = 1;
let uid = 0;

/* ---------- Field rules (step 1) ---------- */
const RULES = {
    fullName:        v => v.trim().length < 2 ? 'Enter your full name.' : '',
    phone:           v => { const d = v.replace(/\D/g, ''); return d.length < 9 || d.length > 15 ? 'Enter a valid phone number.' : ''; },
    email:           v => !v.trim() ? 'Enter your email address.' : !EMAIL_RE.test(v.trim()) ? 'Enter a valid email address.' : '',
    password:        v => v.length < 8 ? 'Use at least 8 characters.' : (!/[A-Za-z]/.test(v) || !/\d/.test(v)) ? 'Include at least one letter and one number.' : '',
    confirmPassword: v => v !== $('#password').value ? 'Passwords do not match.' : '',
    businessName:    v => v.trim().length < 2 ? 'Enter your business name.' : '',
    businessType:    v => !v ? 'Choose a business type.' : '',
    address:         v => v.trim().length < 3 ? 'Enter your street address.' : '',
    city:            v => v.trim().length < 2 ? 'Enter your city or town.' : '',
    website:         v => v.trim() && !/^https?:\/\/\S+\.\S+/i.test(v.trim()) ? 'Start with http:// or https://' : ''
};

function setError(input, message) {
    const group = input.closest('.form-group') || input.closest('.checkbox');
    const err = group && group.querySelector('.error-message');
    if (err) err.textContent = message;
    input.classList.toggle('input-error', Boolean(message));
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    return !message;
}

/* ---------- Business hours ---------- */
function buildHours() {
    $('#hours').innerHTML = DAYS.map(function (d, i) {
        const open = i < 5;
        return '<div class="day-row' + (open ? '' : ' closed') + '">' +
            '<label class="day-toggle"><input type="checkbox"' + (open ? ' checked' : '') + '><span>' + d + '</span></label>' +
            '<label class="time-field"><small>Opens</small><input type="time" value="09:00" aria-label="' + d + ' opening time"' + (open ? '' : ' disabled') + '></label>' +
            '<label class="time-field"><small>Closes</small><input type="time" value="17:00" aria-label="' + d + ' closing time"' + (open ? '' : ' disabled') + '></label>' +
            '</div>';
    }).join('');
}

$('#hours').addEventListener('change', function (e) {
    if (e.target.type !== 'checkbox') return;
    const row = e.target.closest('.day-row');
    row.classList.toggle('closed', !e.target.checked);
    $$('input[type=time]', row).forEach(function (t) { t.disabled = !e.target.checked; });
});

/* ---------- Services ---------- */
function addService() {
    if ($$('.service-row').length >= 20) return;
    const row = $('#serviceTpl').content.firstElementChild.cloneNode(true);
    $$('.form-group', row).forEach(function (g) {
        const id = 'svc' + (++uid);
        g.querySelector('label').setAttribute('for', id);
        g.querySelector('input, select').id = id;
    });
    $('#services').appendChild(row);
    if (window.lucide) lucide.createIcons();
    return row;
}

$('#addService').addEventListener('click', function () {
    const row = addService();
    if (row) $('.svc-name', row).focus();
});

$('#services').addEventListener('click', function (e) {
    const btn = e.target.closest('.remove-service');
    if (btn) btn.closest('.service-row').remove();
});

/* ---------- Validation per step ---------- */
function validateStep(n) {
    let first = null;
    const fail = function (el) { if (!first) first = el; };

    if (n === 1) {
        Object.keys(RULES).forEach(function (id) {
            const el = document.getElementById(id);
            if (!setError(el, RULES[id](el.value))) fail(el);
        });
        if ($('#logo').closest('.form-group').querySelector('.error-message').textContent) fail($('#logo'));
    }

    if (n === 2) {
        let hoursMsg = '';
        let anyOpen = false;
        $$('.day-row').forEach(function (row) {
            const times = $$('input[type=time]', row);
            times.forEach(function (t) { t.classList.remove('input-error'); });
            if ($('input[type=checkbox]', row).checked) {
                anyOpen = true;
                if (!times[0].value || !times[1].value || times[1].value <= times[0].value) {
                    hoursMsg = 'Closing time must be after opening time.';
                    times.forEach(function (t) { t.classList.add('input-error'); });
                    fail(times[0]);
                }
            }
        });
        if (!anyOpen) { hoursMsg = 'Choose at least one day you are open.'; fail($('.day-toggle input')); }
        $('#hoursError').textContent = hoursMsg;

        let svcMsg = '';
        const rows = $$('.service-row');
        if (!rows.length) { svcMsg = 'Add at least one service.'; fail($('#addService')); }
        rows.forEach(function (row) {
            const name = $('.svc-name', row), price = $('.svc-price', row);
            const badName = name.value.trim().length < 2;
            const badPrice = price.value === '' || isNaN(Number(price.value)) || Number(price.value) < 0;
            name.classList.toggle('input-error', badName);
            price.classList.toggle('input-error', badPrice);
            if (badName || badPrice) {
                svcMsg = 'Give every service a name and a price (use 0 for free).';
                fail(badName ? name : price);
            }
        });
        $('#servicesError').textContent = svcMsg;
    }

    if (n === 3) {
        const ok = $('#terms').checked;
        $('#termsError').textContent = ok ? '' : 'Please accept the Terms and Privacy Policy to continue.';
        if (!ok) fail($('#terms'));
    }

    if (first) first.focus();
    return !first;
}

/* ---------- Step navigation ---------- */
function showStep(n) {
    step = n;
    $$('.form-step').forEach(function (s) { s.classList.toggle('active', Number(s.dataset.step) === n); });
    $$('.progress-step').forEach(function (p, i) {
        p.classList.toggle('active', i + 1 === n);
        p.classList.toggle('done', i + 1 < n);
    });
    $('#progressFill').style.width = (n / TOTAL * 100) + '%';
    $('#stepCounter').textContent = 'Step ' + n + ' of ' + TOTAL;
    $('#nextLabel').textContent = n === TOTAL ? 'Create business account' : 'Continue';
    $('#backBtn').textContent = n === 1 ? 'Back to account types' : 'Back';
    alertBox.hidden = true;
    $('#card').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

$('#backBtn').addEventListener('click', function () {
    if (step === 1) window.location.href = 'choose-account.html';
    else showStep(step - 1);
});

form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validateStep(step)) return;
    if (step < TOTAL) showStep(step + 1);
    else submitForm();
});

/* ---------- Small helpers ---------- */
form.addEventListener('input', function (e) {
    const el = e.target;
    el.classList.remove('input-error');
    const group = el.closest('.form-group');
    const err = group && group.querySelector('.error-message');
    if (err) err.textContent = '';
    alertBox.hidden = true;
});

$('#showPw').addEventListener('change', function (e) {
    ['password', 'confirmPassword'].forEach(function (id) {
        document.getElementById(id).type = e.target.checked ? 'text' : 'password';
    });
});

$('#logo').addEventListener('change', function (e) {
    const file = e.target.files[0];
    const preview = $('#logoPreview');
    let msg = '';
    if (file) {
        if (!/^image\/(png|jpeg|webp)$/.test(file.type)) msg = 'Choose a PNG, JPG or WebP image.';
        else if (file.size > 2 * 1024 * 1024) msg = 'The logo must be 2 MB or smaller.';
    }
    setError(e.target, msg);
    if (file && !msg) { preview.src = URL.createObjectURL(file); preview.hidden = false; }
    else { preview.hidden = true; if (msg) e.target.value = ''; }
});

/* ---------- Submit ---------- */
function collect() {
    const val = function (id) { return document.getElementById(id).value.trim(); };
    return {
        owner: { fullName: val('fullName'), email: val('email'), phone: val('phone'), password: $('#password').value },
        business: { name: val('businessName'), type: val('businessType'), address: val('address'), city: val('city'), website: val('website'), description: val('description') },
        hours: $$('.day-row').map(function (row, i) {
            const t = $$('input[type=time]', row);
            return { day: DAYS[i], open: $('input[type=checkbox]', row).checked, from: t[0].value, to: t[1].value };
        }),
        services: $$('.service-row').map(function (row) {
            return { name: $('.svc-name', row).value.trim(), durationMinutes: Number($('.svc-duration', row).value), price: Number($('.svc-price', row).value) };
        }),
        settings: {
            approval: $('input[name=approval]:checked').value,
            emailConfirmations: $('#emailConfirm').checked,
            reminders: $('#reminders').checked,
            notifyOwnerOfBookings: $('#notifyMe').checked,
            slotMinutes: Number($('#slot').value),
            minNoticeHours: Number($('#notice').value),
            freeCancellationHours: Number($('#cancel').value),
            maxAdvanceDays: Number($('#advance').value)
        }
    };
}

function setLoading(on) {
    $('#nextBtn').disabled = on;
    $('#nextLabel').textContent = on ? 'Creating your account...' : 'Create business account';
}

function showAlert(msg) { alertBox.textContent = msg; alertBox.hidden = false; alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' }); }

async function submitForm() {
    setLoading(true);
    try {
        const body = new FormData();
        body.append('data', new Blob([JSON.stringify(collect())], { type: 'application/json' }));
        const logo = $('#logo').files[0];
        if (logo) body.append('logo', logo);

        const res = await fetch(API_URL, { method: 'POST', body: body, credentials: 'include' });

        if (res.status === 409) {
            showStep(1);
            setError($('#email'), 'An account with this email already exists.');
            $('#email').focus();
            return;
        }
        if (res.status === 400) return showAlert('Some details were not accepted. Please check them and try again.');
        if (!res.ok)            return showAlert('Something went wrong. Please try again.');

        window.location.href = 'login.html?registered=business';
    } catch (err) {
        showAlert('Cannot reach the server. Check your connection and try again.');
    } finally {
        setLoading(false);
    }
}

/* ---------- Start ---------- */
buildHours();
addService();
showStep(1);