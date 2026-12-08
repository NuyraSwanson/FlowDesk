/* FlowDesk customer dashboard (sample data, no backend yet) */
(function () {
'use strict';

const ME = { name: 'Thandi Mokoena', email: 'thandi.mokoena@example.com', phone: '082 123 4567' };
const mk = a => a.map(s => ({ name: s[0], duration: s[1], price: s[2] }));
const BUS = [
    { id: 'b1', name: "Smith's Barbershop", type: 'Barber', city: 'Riversdale', icon: 'scissors', ic: 'c-indigo', auto: true, services: mk([["Men's haircut", 30, 120], ['Beard trim', 30, 60], ['Haircut and beard', 60, 170], ['Kids haircut', 30, 90]]) },
    { id: 'b2', name: 'Glow Salon', type: 'Salon', city: 'Riversdale', icon: 'sparkles', ic: 'c-pink', auto: false, services: mk([['Cut and blow-dry', 60, 350], ['Colour', 120, 650], ['Manicure', 45, 180]]) },
    { id: 'b3', name: 'QuickFix Auto', type: 'Mechanic', city: 'Heidelberg', icon: 'car', ic: 'c-amber', auto: false, services: mk([['Oil change', 45, 650], ['Brake inspection', 60, 450], ['Full service', 180, 1800]]) },
    { id: 'b4', name: 'BrightHome Cleaners', type: 'Cleaner', city: 'Riversdale', icon: 'spray-can', ic: 'c-sky', auto: false, services: mk([['Standard clean', 180, 600], ['Deep clean', 300, 1100]]) },
    { id: 'b5', name: 'Spark Electrical', type: 'Electrician', city: 'Albertinia', icon: 'zap', ic: 'c-amber', auto: false, services: mk([['Call-out and inspection', 60, 550], ['Fault finding', 90, 750]]) },
    { id: 'b6', name: 'PixelFrame Photography', type: 'Photographer', city: 'Riversdale', icon: 'camera', ic: 'c-green', auto: false, services: mk([['Portrait session', 60, 1200], ['Family shoot', 90, 1800]]) }
];
const biz = id => BUS.find(b => b.id === id);
const sat = iso(addDays(TODAY, ((6 - TODAY.getDay() + 7) % 7) || 7));
let MINE = [
    { id: 'm1', biz: 'b2', service: 'Cut and blow-dry', duration: 60, price: 350, date: sat, time: '10:00', status: 'confirmed' },
    { id: 'm2', biz: 'b4', service: 'Standard clean', duration: 180, price: 600, date: iso(addDays(TODAY, 6)), time: '09:00', status: 'pending' },
    { id: 'm3', biz: 'b2', service: 'Manicure', duration: 45, price: 180, date: iso(addDays(TODAY, -20)), time: '14:00', status: 'completed' },
    { id: 'm4', biz: 'b1', service: "Men's haircut", duration: 30, price: 120, date: iso(addDays(TODAY, -38)), time: '11:00', status: 'completed' },
    { id: 'm5', biz: 'b1', service: 'Haircut and beard', duration: 60, price: 170, date: iso(addDays(TODAY, -80)), time: '10:30', status: 'completed' }
];
const isOpen = b => b.status === 'confirmed' || b.status === 'pending';
const STATUS = { confirmed: 'Confirmed', pending: 'Waiting for approval', completed: 'Completed', cancelled: 'Cancelled' };
const hrsUntil = b => (parseISO(b.date) - TODAY) / 36e5 + toMin(b.time) / 60 - new Date().getHours() - new Date().getMinutes() / 60;

/* Sample availability: the same date always gives the same free slots. */
function slotsFor(bizId, ds, part, dur) {
    const d = parseISO(ds);
    if (d.getDay() === 0) return [];
    let seed = 0; (bizId + ds).split('').forEach(ch => { seed = (seed * 31 + ch.charCodeAt(0)) | 0; });
    const rnd = mulberry32(seed), out = [];
    for (let m = 540; m + dur <= 1020; m += 30) {
        const taken = rnd() < 0.45;
        if (taken || (ds === iso(TODAY) && m < nowMin() + 120)) continue;
        if (part === 'morning' && m >= 720) continue;
        if ((part === 'afternoon' || part === 'evening') && m < 720) continue;
        out.push(fromMin(m));
    }
    return out;
}

/* ---------- Home: my bookings ---------- */
function bookingCard(b) {
    const d = parseISO(b.date), bz = biz(b.biz);
    return '<div class="card booking-card"><div class="date-tile"><small>' + d.toLocaleDateString('en-ZA', { month: 'short' }).toUpperCase() + '</small><b>' + d.getDate() + '</b></div>' +
        '<div class="grow" style="flex:1;min-width:200px"><b>' + esc(b.service) + '</b><br><span class="muted">' + esc(bz.name) + ' · ' + prettyDate(b.date) + ' at ' + b.time + ' · ' + money(b.price) + '</span><br><span class="badge ' + b.status + '" style="margin-top:.4rem">' + STATUS[b.status] + '</span></div>' +
        '<div style="display:flex;gap:.5rem"><button class="dbtn ghost sm" data-resched="' + b.id + '">Reschedule</button><button class="dbtn danger sm" data-cancel="' + b.id + '">Cancel</button></div></div>';
}
function renderHome() {
    const up = MINE.filter(b => isOpen(b) && b.date >= iso(TODAY)).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
    const past = MINE.filter(b => !up.includes(b)).sort((a, b) => (a.date < b.date ? 1 : -1));
    const lapsed = BUS.map(bz => {
        const mine = MINE.filter(b => b.biz === bz.id);
        const last = mine.filter(b => b.status === 'completed').sort((a, b) => (a.date < b.date ? 1 : -1))[0];
        return last && diffDays(last.date) <= -35 && !mine.some(b => isOpen(b) && b.date >= iso(TODAY)) ? last : null;
    }).filter(Boolean)[0];
    $('#view-home').innerHTML =
        '<div class="welcome"><div><h2>Hi ' + esc(ME.name.split(' ')[0]) + '</h2><p>' + (up.length ? 'You have ' + up.length + ' upcoming appointment' + (up.length > 1 ? 's' : '') + '.' : 'Nothing booked right now.') + '</p></div><div class="actions"><button class="dbtn white" data-go="book"><i data-lucide="sparkles"></i>Book with AI</button><button class="dbtn light" data-go="find"><i data-lucide="search"></i>Find a business</button></div></div>' +
        (lapsed ? '<div class="card nudge"><div><b>Time for a refresh?</b><br><span class="muted">It has been ' + Math.round(-diffDays(lapsed.date) / 7) + ' weeks since your ' + esc(lapsed.service.toLowerCase()) + ' at ' + esc(biz(lapsed.biz).name) + '.</span></div><button class="dbtn pink" data-rebook="' + lapsed.id + '">Rebook</button></div>' : '') +
        '<h2 style="font-size:1.1rem;margin:1.25rem 0 .75rem">Upcoming</h2><div class="stack">' + (up.map(bookingCard).join('') || '<div class="card empty">No upcoming appointments. Use "Book with AI" to make one.</div>') + '</div>' +
        '<h2 style="font-size:1.1rem;margin:1.75rem 0 .75rem">Past</h2><div class="card">' + (past.map(b => '<div class="row"><div class="grow"><b>' + esc(b.service) + '</b><small>' + esc(biz(b.biz).name) + ' · ' + prettyDate(b.date) + '</small></div><span class="badge ' + b.status + '">' + STATUS[b.status] + '</span><button class="dbtn ghost sm" data-rebook="' + b.id + '">Rebook</button></div>').join('') || '<div class="empty">No past bookings.</div>') + '</div>';
}
document.addEventListener('click', function (e) {
    let t = e.target.closest('[data-cancel]');
    if (t) {
        const b = MINE.find(x => x.id === t.dataset.cancel), late = hrsUntil(b) < 24;
        openDialog('<div class="dlg-body"><h3>Cancel this booking?</h3><p class="muted">' + esc(b.service) + ' at ' + esc(biz(b.biz).name) + ', ' + prettyDate(b.date) + ' at ' + b.time + '.</p>' +
            (late ? '<p style="color:#B45309">This is less than 24 hours before the appointment, so the business may not offer free cancellation.</p>' : '<p>Free cancellation applies.</p>') +
            '<div class="dlg-actions"><button class="dbtn ghost" data-close>Keep booking</button><button class="dbtn danger" id="doCancel">Cancel booking</button></div></div>');
        $('#doCancel').onclick = () => { b.status = 'cancelled'; closeDialog(); toast('Booking cancelled'); renderHome(); icons(); };
        return;
    }
    t = e.target.closest('[data-resched]');
    if (t) {
        const b = MINE.find(x => x.id === t.dataset.resched);
        let pick = null;
        const d = openDialog('<div class="dlg-body"><h3>Reschedule</h3><p class="muted">' + esc(b.service) + ' at ' + esc(biz(b.biz).name) + '</p><div class="field"><label for="rsDate">New date</label><input type="date" id="rsDate" min="' + iso(TODAY) + '" value="' + b.date + '"></div><div id="rsSlots" class="slot-btns"></div><div class="dlg-actions"><button class="dbtn ghost" data-close>Close</button><button class="dbtn pink" id="rsSave" disabled>Save new time</button></div></div>');
        const draw = function () {
            pick = null; $('#rsSave', d).disabled = true;
            const s = $('#rsDate', d).value ? slotsFor(b.biz, $('#rsDate', d).value, '', b.duration) : [];
            $('#rsSlots', d).innerHTML = s.length ? s.map(x => '<button type="button" class="slot">' + x + '</button>').join('') : '<span class="muted">No free times that day. Try another date.</span>';
        };
        draw();
        $('#rsDate', d).addEventListener('change', draw);
        $('#rsSlots', d).addEventListener('click', function (ev) { const s = ev.target.closest('.slot'); if (!s) return; $$('.slot', d).forEach(x => x.classList.remove('sel')); s.classList.add('sel'); pick = s.textContent; $('#rsSave', d).disabled = false; });
        $('#rsSave', d).addEventListener('click', function () { b.date = $('#rsDate', d).value; b.time = pick; closeDialog(); toast('Moved to ' + prettyDate(b.date) + ' at ' + b.time); renderHome(); icons(); });
        return;
    }
    t = e.target.closest('[data-rebook]');
    if (t) { const b = MINE.find(x => x.id === t.dataset.rebook); startBooking(b.biz, b.service); }
});

/* ---------- Find businesses ---------- */
let fQ = '';
function renderFind() {
    $('#view-find').innerHTML = '<div class="toolbar"><input class="search" id="fSearch" placeholder="Search by name, type or town" value="' + esc(fQ) + '" aria-label="Search businesses"><span class="muted">Sample businesses for the demo</span></div><div class="cards-grid" id="fGrid"></div>';
    function draw() {
        const q = fQ.toLowerCase();
        const list = BUS.filter(b => !q || (b.name + ' ' + b.type + ' ' + b.city).toLowerCase().includes(q));
        $('#fGrid').innerHTML = list.map(b => '<div class="card"><div class="biz-top"><span class="biz-ic ' + b.ic + '"><i data-lucide="' + b.icon + '"></i></span><div><b>' + esc(b.name) + '</b><br><small class="muted">' + esc(b.type) + ' · ' + esc(b.city) + '</small></div></div><ul class="svc-lines" style="margin:1rem 0">' + b.services.slice(0, 3).map(s => '<li><span>' + esc(s.name) + '</span><b>' + money(s.price) + '</b></li>').join('') + '</ul><button class="dbtn pink" style="width:100%" data-startbiz="' + b.id + '">Book</button></div>').join('') || '<div class="card empty">No businesses match.</div>';
        icons();
    }
    draw();
    $('#fSearch').addEventListener('input', e => { fQ = e.target.value; draw(); });
    $('#fGrid').addEventListener('click', e => { const b = e.target.closest('[data-startbiz]'); if (b) startBooking(b.dataset.startbiz); });
}

/* ---------- Booking assistant (AI feature 4) ---------- */
let ctx = { biz: 'b1', service: null, date: null, part: null, time: null }, chatReady = false;
const box = () => $('#chatBox');
function dayChips() {
    const c = [];
    for (let k = 0; k < 7 && c.length < 5; k++) {
        const d = addDays(TODAY, k); if (d.getDay() === 0) continue;
        const l = k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : DOW[d.getDay()];
        c.push('<button type="button" class="chip" data-say="' + l + '">' + l + '</button>');
    }
    return '<div class="chips">' + c.join('') + '</div>';
}
function serviceChips() { return '<div class="chips">' + biz(ctx.biz).services.map(s => '<button type="button" class="chip" data-say="' + esc(s.name) + '">' + esc(s.name) + ' · ' + money(s.price) + '</button>').join('') + '</div>'; }
function slotButtons(ds, times) { return '<div class="slot-btns">' + times.slice(0, 6).map(t => '<button type="button" class="slot" data-date="' + ds + '" data-time="' + t + '">' + t + '</button>').join('') + '</div>'; }

function reply(text) {
    const bz = biz(ctx.biz);
    const p = FlowAI.parseBooking(text), t = text.toLowerCase();
    const other = BUS.find(b => b.id !== ctx.biz && (t.includes(b.name.toLowerCase().split(' ')[0]) || t.includes(b.type.toLowerCase())));
    if (other) { ctx = { biz: other.id, service: null, date: null, part: null, time: null }; $('#bkBiz').value = other.id; }
    if (p.date) ctx.date = p.date; if (p.part) ctx.part = p.part; if (p.time) ctx.time = p.time;
    const b2 = biz(ctx.biz);
    const sv = b2.services.find(s => t.includes(s.name.toLowerCase())) || b2.services.find(s => s.name.toLowerCase().split(/[^a-z]+/).some(w => w.length > 3 && t.includes(w.replace(/s$/, ''))));
    if (sv) ctx.service = sv.name;
    if (!ctx.service) return '<p>' + (other ? 'Sure, let us book with <b>' + esc(b2.name) + '</b>. ' : '') + 'What would you like to book?</p>' + serviceChips();
    if (!ctx.date) return '<p><b>' + esc(ctx.service) + '</b> at ' + esc(b2.name) + '. Which day suits you?</p>' + dayChips();
    const svc = b2.services.find(s => s.name === ctx.service);
    const part = ctx.part;
    let ds = ctx.date, times = slotsFor(b2.id, ds, part, svc.duration), note = '';
    if (part === 'evening') note = ' We close at 17:00, so these are the latest times.';
    if (ctx.time) { if (times.includes(ctx.time)) return confirmCard(b2, svc, ds, ctx.time); note = ' ' + ctx.time + ' is taken.'; }
    if (!times.length) {
        for (let k = 1; k <= 7 && !times.length; k++) { const d = addDays(parseISO(ctx.date), k); ds = iso(d); times = slotsFor(b2.id, ds, part, svc.duration); }
        if (!times.length) return '<p>I could not find free times in the next week. Try another day or business.</p>';
        return '<p>Nothing is free on ' + longDate(ctx.date) + '. The next availability is <b>' + longDate(ds) + '</b>:</p>' + slotButtons(ds, times);
    }
    return '<p>Here are free times for <b>' + esc(ctx.service) + '</b> on <b>' + longDate(ds) + '</b>' + (part ? ' (' + part + ')' : '') + '.' + note + ' Pick one:</p>' + slotButtons(ds, times) + '<p class="muted" style="margin-top:.6rem">Want another day? Just say so.</p>';
}
function confirmCard(bz, svc, ds, time) {
    return '<p>Almost done. Please check the details:</p><div class="approve-card" data-bk="' + bz.id + '|' + esc(svc.name) + '|' + ds + '|' + time + '"><dl class="kv" style="margin:.2rem 0 .6rem"><dt>Business</dt><dd>' + esc(bz.name) + '</dd><dt>Service</dt><dd>' + esc(svc.name) + ' (' + svc.duration + ' min)</dd><dt>When</dt><dd>' + longDate(ds) + ' at ' + time + '</dd><dt>Price</dt><dd>' + money(svc.price) + '</dd></dl>' + (bz.auto ? '' : '<p class="muted">This business approves bookings first, so yours will show as waiting for approval.</p>') + '<div class="approve-actions"><button type="button" class="dbtn pink" data-confirm><i data-lucide="check"></i>Confirm booking</button><button type="button" class="dbtn ghost" data-again>Pick another time</button></div></div>';
}
function say(text) {
    addMsg(box(), 'user', esc(text));
    aiReply(box(), reply(text), 750);
}
function renderBook() {
    if (chatReady) return;
    chatReady = true;
    $('#bkBiz').innerHTML = BUS.map(b => '<option value="' + b.id + '">' + esc(b.name) + '</option>').join('');
    $('#bkBiz').addEventListener('change', function (e) { ctx = { biz: e.target.value, service: null, date: null, part: null, time: null }; addMsg(box(), 'ai', '<p>Switched to <b>' + esc(biz(ctx.biz).name) + '</b>. What would you like to book?</p>' + serviceChips()); });
    $('#chatForm').addEventListener('submit', e => { e.preventDefault(); const i = $('#chatInput'), v = i.value.trim(); if (v) { i.value = ''; say(v); } });
    box().addEventListener('click', function (e) {
        const c = e.target.closest('[data-say]'); if (c) { say(c.dataset.say); return; }
        const s = e.target.closest('.slot');
        if (s) { $$('.slot', s.parentNode).forEach(x => x.classList.remove('sel')); s.classList.add('sel'); ctx.date = s.dataset.date; ctx.time = s.dataset.time; const b2 = biz(ctx.biz); addMsg(box(), 'user', esc(prettyDate(s.dataset.date) + ' at ' + s.dataset.time)); aiReply(box(), confirmCard(b2, b2.services.find(x => x.name === ctx.service), s.dataset.date, s.dataset.time), 500); return; }
        if (e.target.closest('[data-again]')) { ctx.time = null; addMsg(box(), 'ai', '<p>No problem. Which day and time of day would you like?</p>' + dayChips()); return; }
        const ok = e.target.closest('[data-confirm]');
        if (ok) {
            const el = ok.closest('.approve-card'); if (el.classList.contains('done')) return; el.classList.add('done');
            const p = el.dataset.bk.split('|'), bz = biz(p[0]), svc = bz.services.find(x => x.name === p[1]);
            MINE.push({ id: 'm' + Date.now(), biz: bz.id, service: svc.name, duration: svc.duration, price: svc.price, date: p[2], time: p[3], status: bz.auto ? 'confirmed' : 'pending' });
            el.querySelector('.approve-actions').innerHTML = '<span class="done-note"><i data-lucide="check-circle-2"></i>' + (bz.auto ? 'Booked' : 'Request sent') + '</span>';
            icons(); toast(bz.auto ? 'Booking confirmed (demo)' : 'Booking request sent (demo)');
            ctx = { biz: bz.id, service: null, date: null, part: null, time: null };
            aiReply(box(), '<p>' + (bz.auto ? 'You are booked in!' : 'Your request is with ' + esc(bz.name) + '.') + ' We will email you a confirmation and a reminder before the appointment (once email is connected).</p><p><button class="link-btn" data-go="home">View my bookings</button></p>', 600);
        }
    });
    addMsg(box(), 'ai', '<p>Hi ' + esc(ME.name.split(' ')[0]) + '! Tell me what you need, like <i>"Haircut on Saturday morning"</i>, and I will find free times.</p>' + serviceChips());
}
function startBooking(bizId, service) {
    ctx = { biz: bizId, service: null, date: null, part: null, time: null };
    location.hash = 'book';
    setTimeout(function () {
        renderBook();
        $('#bkBiz').value = bizId;
        if (service) { ctx.service = service; addMsg(box(), 'ai', '<p>Let us book <b>' + esc(service) + '</b> at ' + esc(biz(bizId).name) + ' again. Which day suits you?</p>' + dayChips()); }
        else addMsg(box(), 'ai', '<p>Booking with <b>' + esc(biz(bizId).name) + '</b>. What would you like?</p>' + serviceChips());
    }, 80);
}

/* ---------- Profile ---------- */
function renderProfile() {
    $('#view-profile').innerHTML = '<div class="card" style="max-width:720px"><h2>Your details</h2><div class="form-2"><div class="field"><label for="pName">Full name</label><input id="pName" value="' + esc(ME.name) + '"></div><div class="field"><label for="pPhone">Phone</label><input id="pPhone" value="' + esc(ME.phone) + '"></div></div><div class="field"><label for="pEmail">Email</label><input id="pEmail" type="email" value="' + esc(ME.email) + '"></div><h2 style="margin-top:1.5rem">Notifications</h2><label class="switch-row"><input type="checkbox" checked> Booking confirmations by email</label><label class="switch-row"><input type="checkbox" checked> Appointment reminders</label><label class="switch-row"><input type="checkbox"> News from FlowDesk</label><div class="dlg-actions"><button class="dbtn pink" id="pSave">Save changes</button></div></div>';
    $('#pSave').onclick = () => { ME.name = $('#pName').value.trim() || ME.name; ME.phone = $('#pPhone').value.trim(); ME.email = $('#pEmail').value.trim(); toast('Profile saved (demo)'); };
}

initViews({ home: 'My bookings', find: 'Find businesses', book: 'Book with AI', profile: 'Profile' },
    { home: renderHome, find: renderFind, book: renderBook, profile: renderProfile });
})();