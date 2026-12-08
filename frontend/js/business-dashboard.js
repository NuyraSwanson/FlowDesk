/* FlowDesk business dashboard (sample data, no backend yet) */
(function () {
'use strict';

/* ---------- Sample data ---------- */
const STAFF = [
    { id: 's1', name: 'Sam Smith',     role: 'Owner',  color: '#4F46E5', tint: '#E0E7FF', days: [1, 2, 3, 4, 5, 6] },
    { id: 's2', name: 'Lindiwe Dube',  role: 'Barber', color: '#DB2777', tint: '#FCE7F3', days: [2, 3, 4, 5, 6] },
    { id: 's3', name: 'Kabelo Molefe', role: 'Barber', color: '#D97706', tint: '#FEF3C7', days: [1, 2, 3, 4, 5] }
];
let SERVICES = [
    { id: 'v1', name: "Men's haircut", duration: 30, price: 120, category: 'Hair' },
    { id: 'v2', name: 'Beard trim', duration: 30, price: 60, category: 'Beard' },
    { id: 'v3', name: 'Haircut and beard', duration: 60, price: 170, category: 'Hair' },
    { id: 'v4', name: 'Kids haircut', duration: 30, price: 90, category: 'Hair' },
    { id: 'v5', name: 'Colour', duration: 90, price: 450, category: 'Colour' },
    { id: 'v6', name: 'Hot towel shave', duration: 30, price: 110, category: 'Beard' }
];
const NAMES = ['Thandi Mokoena', 'Pieter van Wyk', 'Aisha Patel', 'Sipho Dlamini', 'Lerato Khumalo', 'Johan Botha', 'Naledi Mahlangu', 'Zanele Nkosi', 'Riaan Pretorius', 'Fatima Hendricks', 'Kyle Adams', 'Nomsa Zulu', 'Daniel Smit', 'Ayanda Cele', 'Megan Jacobs'];
const CUSTOMERS = NAMES.map((n, i) => ({
    id: 'c' + i, name: n, notes: '',
    phone: '08' + (i % 8 + 1) + ' ' + String(100 + i * 53).slice(0, 3) + ' ' + String(1000 + i * 731).slice(0, 4),
    email: n.toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com'
}));
let B = [];

const ACTIVE = b => b.status === 'confirmed' || b.status === 'pending' || b.status === 'completed';
const OPEN_ST = b => b.status === 'confirmed' || b.status === 'pending';
const cust = id => CUSTOMERS.find(c => c.id === id);
const staffOf = id => STAFF.find(s => s.id === id);
const byDT = (a, b) => (a.date + a.time < b.date + b.time ? -1 : 1);
const working = (sid, d) => staffOf(sid).days.includes(d.getDay());
const STATUS = { confirmed: 'Confirmed', pending: 'Pending', completed: 'Completed', cancelled: 'Cancelled', rebook: 'Needs rebooking' };

function generate() {
    const rnd = mulberry32(7);
    let id = 1;
    for (let off = -60; off <= 14; off++) {
        const d = addDays(TODAY, off);
        if (d.getDay() === 0) continue;
        const n = 4 + Math.floor(rnd() * 4);
        for (let k = 0; k < n; k++) {
            const staff = STAFF[Math.floor(rnd() * STAFF.length)];
            if (!staff.days.includes(d.getDay())) continue;
            const slot = 18 + Math.floor(rnd() * 16);
            const time = fromMin(slot * 30);
            const sv = SERVICES[Math.floor(rnd() * SERVICES.length)];
            let ci = Math.floor(rnd() * CUSTOMERS.length);
            if (ci >= 11 && off > -40) ci = Math.floor(rnd() * 11);
            const ds = iso(d);
            if (toMin(time) + sv.duration > 1020 || !isFree(staff.id, ds, time, sv.duration) || B.some(x => x.customerId === CUSTOMERS[ci].id && x.date === ds)) continue;
            let status;
            if (off < 0) status = rnd() < 0.08 ? 'cancelled' : 'completed';
            else if (off === 0) status = toMin(time) + sv.duration < nowMin() ? 'completed' : 'confirmed';
            else status = rnd() < 0.15 ? 'pending' : 'confirmed';
            B.push({ id: 'b' + (id++), customerId: CUSTOMERS[ci].id, service: sv.name, staffId: staff.id, date: ds, time: time, duration: sv.duration, price: sv.price, status: status });
        }
    }
}
function isFree(sid, date, time, dur, ignoreId) {
    const s = toMin(time), e = s + dur;
    return !B.some(b => b.id !== ignoreId && ACTIVE(b) && b.staffId === sid && b.date === date && toMin(b.time) < e && toMin(b.time) + b.duration > s);
}
function findSlot(b, fromDate, block) {
    for (let k = 0; k < 14; k++) {
        const d = addDays(parseISO(fromDate), k);
        if (d.getDay() === 0 || !working(b.staffId, d)) continue;
        const ds = iso(d);
        for (let m = 540; m + b.duration <= 1020; m += 30) {
            if (ds === iso(TODAY) && m < nowMin() + 60) continue;
            if (block && ds === block.date && m < toMin(block.to) && m + b.duration > toMin(block.from)) continue;
            if (isFree(b.staffId, ds, fromMin(m), b.duration, b.id)) return { date: ds, time: fromMin(m) };
        }
    }
    return null;
}
function stats(id) {
    const mine = B.filter(b => b.customerId === id);
    const done = mine.filter(b => b.status === 'completed');
    const last = done.map(b => b.date).sort().pop();
    const next = mine.filter(b => OPEN_ST(b) && b.date >= iso(TODAY)).map(b => b.date).sort()[0];
    return { visits: done.length, last: last, next: next, spent: done.reduce((s, b) => s + b.price, 0) };
}
function dueCustomers() {
    return CUSTOMERS.map(c => ({ c: c, s: stats(c.id) }))
        .filter(x => x.s.last && diffDays(x.s.last) <= -35 && !x.s.next)
        .sort((a, b) => (a.s.last < b.s.last ? -1 : 1));
}
const weeksAgo = d => Math.max(1, Math.round(-diffDays(d) / 7));

/* ---------- Approval cards (AI proposals) ---------- */
const CARDS = {};
let cardSeq = 0;
function cardHtml(c) {
    const id = 'card' + (++cardSeq);
    CARDS[id] = c;
    return '<div class="approve-card" data-card="' + id + '"><h4>' + c.title + '</h4>' + (c.note ? '<p class="muted">' + c.note + '</p>' : '') +
        '<ul class="plan">' + c.items.map(i => '<li>' + i + '</li>').join('') + '</ul>' +
        (c.message ? '<details><summary>Message to customers (you can edit it)</summary><textarea rows="5">' + esc(c.message) + '</textarea></details>' : '') +
        '<div class="approve-actions"><button type="button" class="dbtn primary" data-approve><i data-lucide="check"></i>' + c.approveLabel + '</button>' +
        '<button type="button" class="dbtn ghost" data-decline>Not now</button></div></div>';
}
document.addEventListener('click', function (e) {
    const a = e.target.closest('[data-approve],[data-decline]');
    if (!a) return;
    const el = a.closest('.approve-card');
    const c = CARDS[el.dataset.card];
    if (!c || el.classList.contains('done')) return;
    el.classList.add('done');
    const box = el.querySelector('.approve-actions');
    if (a.hasAttribute('data-approve')) {
        c.apply();
        box.innerHTML = '<span class="done-note"><i data-lucide="check-circle-2"></i>' + c.doneText + '</span>';
    } else {
        box.innerHTML = '<span class="muted">No changes made.</span>';
    }
    icons();
});

/* ---------- Disruption rescue (AI feature 2) ---------- */
function disruptionPlan(o) {
    const affected = B.filter(b => b.date === o.date && OPEN_ST(b) && (!o.staffId || b.staffId === o.staffId) &&
        toMin(b.time) < toMin(o.to) && toMin(b.time) + b.duration > toMin(o.from) &&
        !(o.date === iso(TODAY) && toMin(b.time) + b.duration <= nowMin())).sort(byDT);
    if (!affected.length) return null;
    const tmp = [], moves = [];
    affected.forEach(function (b) {
        const s = findSlot(b, o.date, { date: o.date, from: o.from, to: o.to });
        if (s) { const t = { id: 'tmp' + b.id, staffId: b.staffId, date: s.date, time: s.time, duration: b.duration, status: 'pending' }; B.push(t); tmp.push(t); }
        moves.push({ b: b, s: s });
    });
    B = B.filter(x => !tmp.includes(x));
    return {
        title: 'Rescue plan: ' + affected.length + ' booking' + (affected.length > 1 ? 's' : '') + ' affected',
        note: prettyDate(o.date) + ', ' + o.from + ' to ' + o.to + ' (' + esc(o.reason) + '). Each customer is offered a new time and a link to rebook.',
        items: moves.map(m => '<b>' + esc(cust(m.b.customerId).name) + '</b>, ' + m.b.time + ' ' + esc(m.b.service) +
            (m.s ? ' → offer ' + prettyDate(m.s.date) + ' at ' + m.s.time : ' → no free slot, call them')),
        message: 'Hi {name}, we are sorry but we have to move your {service} appointment at Smith\'s Barbershop because of ' + o.reason + '. We would like to offer you {new time}. Tap [rebook link] to confirm, or pick a time that suits you better. Thank you for understanding.',
        approveLabel: 'Approve and send messages',
        doneText: affected.length + ' bookings marked "needs rebooking". ' + affected.length + ' messages queued (demo, nothing was sent).',
        apply: function () { moves.forEach(m => { m.b.status = 'rebook'; m.b.proposed = m.s; }); }
    };
}
function openRescue() {
    const reasons = ['Power cut', 'Staff sick', 'Bad weather', 'Public holiday', 'Something else'];
    const d = openDialog('<div class="dlg-body"><h3>Something came up?</h3><p class="muted">Tell me what happened. I will find the bookings it affects and suggest new times. You approve before anyone is contacted.</p>' +
        '<div class="reason-chips" id="rReasons">' + reasons.map((r, i) => '<button type="button" class="chip' + (i === 0 ? ' sel' : '') + '">' + r + '</button>').join('') + '</div>' +
        '<div class="form-2"><div class="field"><label for="rDate">Date</label><input type="date" id="rDate" value="' + iso(TODAY) + '"></div>' +
        '<div class="field"><label for="rStaff">Who is affected?</label><select id="rStaff"><option value="">Everyone</option>' + STAFF.map(s => '<option value="' + s.id + '">' + esc(s.name) + '</option>').join('') + '</select></div>' +
        '<div class="field"><label for="rFrom">From</label><input type="time" id="rFrom" value="09:00"></div>' +
        '<div class="field"><label for="rTo">Until</label><input type="time" id="rTo" value="17:00"></div></div>' +
        '<div id="rResult"></div><div class="dlg-actions"><button type="button" class="dbtn ghost" data-close>Close</button><button type="button" class="dbtn primary" id="rFind"><i data-lucide="search"></i>Find affected bookings</button></div></div>', 'wide');
    $('#rReasons', d).addEventListener('click', function (e) {
        const c = e.target.closest('.chip'); if (!c) return;
        $$('.chip', d).forEach(x => x.classList.remove('sel')); c.classList.add('sel');
    });
    $('#rFind', d).addEventListener('click', function () {
        const from = $('#rFrom', d).value, to = $('#rTo', d).value, date = $('#rDate', d).value;
        if (!date || !from || !to || to <= from) { $('#rResult', d).innerHTML = '<p class="field-error">Choose a date and a time window where "until" is after "from".</p>'; return; }
        const plan = disruptionPlan({ date: date, from: from, to: to, staffId: $('#rStaff', d).value, reason: $('.chip.sel', d).textContent.toLowerCase() });
        $('#rResult', d).innerHTML = plan ? cardHtml(plan) : '<p class="muted">No bookings fall in that window, so nobody needs to be contacted.</p>';
        icons();
    });
}
function parseDisruption(text) {
    const t = text.toLowerCase();
    let date = iso(TODAY);
    if (/tomorrow/.test(t)) date = iso(addDays(TODAY, 1));
    else { const i = DOW.findIndex(d => t.includes(d.toLowerCase())); if (i >= 0) date = iso(nextDow(i)); }
    let from = date === iso(TODAY) ? fromMin(Math.max(nowMin(), 540)) : '09:00', to = '17:00';
    const m = t.match(/until\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
    if (m) { let h = +m[1]; if (m[3] === 'pm' && h < 12) h += 12; if (!m[3] && h < 8) h += 12; to = pad(h) + ':' + (m[2] || '00'); }
    const st = STAFF.find(s => t.includes(s.name.split(' ')[0].toLowerCase()));
    const reason = /power|load.?shed|electric/.test(t) ? 'a power cut' : /sick|ill\b|unwell/.test(t) ? 'staff illness' : /storm|rain|weather|flood/.test(t) ? 'bad weather' : /holiday/.test(t) ? 'a public holiday' : 'an unexpected problem';
    return { date: date, from: from, to: to, staffId: st ? st.id : '', reason: reason };
}

/* ---------- Owner assistant (AI feature 1) ---------- */
function weekdayCounts(days) {
    const c = [0, 0, 0, 0, 0, 0, 0], occ = [0, 0, 0, 0, 0, 0, 0];
    for (let k = 1; k <= days; k++) { occ[addDays(TODAY, -k).getDay()]++; }
    B.forEach(b => { if (ACTIVE(b) && diffDays(b.date) < 0 && diffDays(b.date) >= -days) c[parseISO(b.date).getDay()]++; });
    return [1, 2, 3, 4, 5, 6].map(d => ({ label: DOW[d], value: occ[d] ? Math.round(c[d] / occ[d] * 10) / 10 : 0 }));
}
function revenueIn(from, to) { return B.filter(b => (b.status === 'confirmed' || b.status === 'completed') && b.date >= from && b.date <= to); }
function answer(text) {
    const t = text.toLowerCase();
    if (/power|load.?shed|sick|unwell|storm|rain|weather|holiday|emergency|burst|flood|can't open|cannot open|closed/.test(t)) {
        const plan = disruptionPlan(parseDisruption(text));
        return plan ? { html: '<p>I am sorry to hear that. I looked at the bookings it affects and put together a plan. Nothing happens until you approve it.</p>' + cardHtml(plan) }
                    : { html: '<p>Good news: no bookings fall inside that window, so nobody needs to be contacted. If the times are different, tell me and I will check again.</p>' };
    }
    if (/move|reschedul|shift/.test(t)) {
        const found = DOW.map((d, i) => ({ i: i, at: t.indexOf(d.toLowerCase()) })).filter(x => x.at >= 0).sort((a, b) => a.at - b.at);
        if (found.length >= 2) {
            const from = iso(nextDow(found[0].i));
            let dest = addDays(parseISO(from), 1); while (dest.getDay() !== found[1].i) dest = addDays(dest, 1);
            const ds = iso(dest);
            const list = B.filter(b => b.date === from && OPEN_ST(b)).sort(byDT);
            if (!list.length) return { html: '<p>There are no open bookings on ' + longDate(from) + ', so there is nothing to move.</p>' };
            const tmp = [], moves = [];
            list.forEach(function (b) {
                let s = isFree(b.staffId, ds, b.time, b.duration, b.id) ? { date: ds, time: b.time } : findSlot(b, ds);
                if (s) { const x = { id: 'tmp' + b.id, staffId: b.staffId, date: s.date, time: s.time, duration: b.duration, status: 'pending' }; B.push(x); tmp.push(x); }
                moves.push({ b: b, s: s });
            });
            B = B.filter(x => !tmp.includes(x));
            return { html: '<p>Here is what moving ' + longDate(from) + ' to ' + longDate(ds) + ' would look like.</p>' + cardHtml({
                title: 'Move ' + list.length + ' bookings to ' + DOW[dest.getDay()], items: moves.map(m => '<b>' + esc(cust(m.b.customerId).name) + '</b>, ' + m.b.time + ' → ' + (m.s ? prettyDate(m.s.date) + ' at ' + m.s.time : 'no slot found')),
                message: 'Hi {name}, we have had to move your {service} appointment to {new time}. Reply here if that does not work for you.',
                approveLabel: 'Approve and notify', doneText: 'Bookings moved. Messages queued (demo, nothing was sent).',
                apply: function () { moves.forEach(m => { if (m.s) { m.b.date = m.s.date; m.b.time = m.s.time; } }); } }) };
        }
    }
    if (/due|haven't|hasn't|not visited|lapsed|rebook|come back|inactive|two months|miss/.test(t)) {
        const due = dueCustomers();
        if (!due.length) return { html: '<p>Everyone has visited recently or already has a booking coming up.</p>' };
        const top = due.slice(0, 6);
        return { html: '<p><b>' + due.length + ' customers</b> have not been in for 5 weeks or more and have nothing booked. The longest away are below.</p>' + cardHtml({
            title: 'Invite ' + due.length + ' customers back', items: top.map(x => '<b>' + esc(x.c.name) + '</b>, last visit ' + weeksAgo(x.s.last) + ' weeks ago').concat(due.length > 6 ? ['and ' + (due.length - 6) + ' more'] : []),
            message: 'Hi {name}, it has been a while since your last visit to Smith\'s Barbershop. We would love to see you again. Book your next appointment here: [booking link]',
            approveLabel: 'Approve and send', doneText: due.length + ' messages queued (demo, nothing was sent).', apply: function () {} }) };
    }
    if (/promot|offer|discount|special|marketing|advert/.test(t)) {
        const q = weekdayCounts(56).sort((a, b) => a.value - b.value)[0];
        return { html: '<p>' + q.label + 's are your quietest day (about ' + q.value + ' bookings). Here is a draft you can send or post:</p><div class="draft">Quiet-day special at Smith\'s Barbershop! Book a haircut this ' + q.label + ' and get a free beard tidy. Limited spots, book online now.</div>' };
    }
    if (/busiest|busy|quiet|slow|which day/.test(t)) {
        const w = weekdayCounts(56);
        const s = w.slice().sort((a, b) => b.value - a.value);
        return { html: '<p><b>' + s[0].label + '</b> is your busiest day (about ' + s[0].value + ' bookings) and <b>' + s[s.length - 1].label + '</b> is the quietest (' + s[s.length - 1].value + '). Based on the last 8 weeks.</p>' + barsHtml(w.map(x => ({ label: x.label.slice(0, 3), value: x.value }))) };
    }
    if (/revenue|earn|income|money|made|make|sales|turnover/.test(t)) {
        const ws = weekStart(TODAY);
        let from = iso(ws), to = iso(addDays(ws, 6)), label = 'this week';
        if (/last week/.test(t)) { from = iso(addDays(ws, -7)); to = iso(addDays(ws, -1)); label = 'last week'; }
        else if (/month/.test(t)) { from = iso(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1)); to = iso(TODAY); label = 'this month so far'; }
        else if (/today/.test(t)) { from = to = iso(TODAY); label = 'today'; }
        const r = revenueIn(from, to), done = r.filter(b => b.status === 'completed').reduce((s, b) => s + b.price, 0), total = r.reduce((s, b) => s + b.price, 0);
        return { html: '<p>Revenue ' + label + ': <b>' + money(total) + '</b> from ' + r.length + ' appointments (' + money(done) + ' completed, ' + money(total - done) + ' still to come).</p>' };
    }
    if (/pending|approve|waiting/.test(t)) {
        const p = B.filter(b => b.status === 'pending').sort(byDT);
        return { html: p.length ? '<p>' + p.length + ' bookings are waiting for approval:</p><ul class="plan">' + p.slice(0, 6).map(b => '<li><b>' + esc(cust(b.customerId).name) + '</b>, ' + esc(b.service) + ', ' + prettyDate(b.date) + ' ' + b.time + '</li>').join('') + '</ul><p><button class="link-btn" data-go="bookings">Review them in Bookings</button></p>' : '<p>Nothing is waiting for approval.</p>' };
    }
    if (/top|best|popular|service/.test(t)) {
        const m = {}; revenueIn(iso(addDays(TODAY, -30)), iso(TODAY)).forEach(b => { m[b.service] = (m[b.service] || 0) + b.price; });
        const items = Object.keys(m).map(k => ({ label: k, value: m[k] })).sort((a, b) => b.value - a.value).slice(0, 5);
        return { html: '<p>Your top earners over the last 30 days:</p>' + hbarsHtml(items, money) };
    }
    return { html: '<p>I can help with bookings, customers, revenue and quiet days, and I can handle disruptions such as a power cut or a sick staff member. Try one of the suggestions below.</p>' };
}
const SUGGEST = ['Who is due for a rebook?', 'What is my busiest day?', 'How much did I make this week?', "Move Thursday's bookings to Friday", 'The power is out until 2pm tomorrow', 'Draft a quiet-day promotion'];
let chatReady = false;
function renderAssistant() {
    if (chatReady) return;
    chatReady = true;
    const box = $('#chatBox');
    addMsg(box, 'ai', '<p>Hi Sam! I know your bookings, customers and services. Ask me anything, or tell me when something goes wrong, like a power cut or a sick staff member.</p>');
    $('#chatChips').innerHTML = SUGGEST.map(s => '<button type="button" class="chip">' + esc(s) + '</button>').join('');
    $('#chatChips').addEventListener('click', function (e) { const c = e.target.closest('.chip'); if (c) send(c.textContent); });
    $('#chatForm').addEventListener('submit', function (e) { e.preventDefault(); const i = $('#chatInput'); const v = i.value.trim(); if (v) { i.value = ''; send(v); } });
}
function send(text) {
    const box = $('#chatBox');
    addMsg(box, 'user', esc(text));
    aiReply(box, answer(text).html, 800);
}
function askAssistant(text) {
    if (location.hash.slice(1) !== 'assistant') location.hash = 'assistant';
    setTimeout(function () { renderAssistant(); send(text); }, 60);
}

/* ---------- Weekly insights (AI feature 5) ---------- */
function insights() {
    const out = [];
    const q = weekdayCounts(56).sort((a, b) => a.value - b.value)[0];
    out.push({ ic: 'c-amber', icon: 'trending-down', title: q.label + 's are your quietest day', text: 'About ' + q.value + ' bookings on average over the last 8 weeks. A small offer could fill the gaps.', label: 'Draft a promotion', ask: 'Draft a quiet-day promotion' });
    const due = dueCustomers().length;
    if (due) out.push({ ic: 'c-pink', icon: 'user-round-x', title: due + ' customers are due to come back', text: 'They have not visited in 5 weeks or more and have nothing booked.', label: 'See who and invite them', ask: 'Who is due for a rebook?' });
    const m = {}; let total = 0;
    revenueIn(iso(addDays(TODAY, -30)), iso(TODAY)).forEach(b => { m[b.service] = (m[b.service] || 0) + b.price; total += b.price; });
    const top = Object.keys(m).sort((a, b) => m[b] - m[a])[0];
    if (top) out.push({ ic: 'c-green', icon: 'award', title: top + ' earns the most', text: 'About ' + Math.round(m[top] / total * 100) + '% of your revenue in the last 30 days.', label: 'See top services', ask: 'What are my top services?' });
    return out;
}

/* ---------- Views ---------- */
function renderOverview() {
    const t = iso(TODAY), ws = weekStart(TODAY), we = addDays(ws, 6);
    const todays = B.filter(b => b.date === t && ACTIVE(b)).sort(byDT);
    const rev = revenueIn(iso(ws), iso(we)).reduce((s, b) => s + b.price, 0);
    const pending = B.filter(b => b.status === 'pending').length;
    const due = dueCustomers().length;
    const upcoming = B.filter(b => OPEN_ST(b) && (b.date > t || (b.date === t && toMin(b.time) >= nowMin()))).sort(byDT).slice(0, 6);
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(TODAY, i - 6));
    const bars = days.map(d => ({ label: DOW[d.getDay()].slice(0, 3), value: revenueIn(iso(d), iso(d)).reduce((s, b) => s + b.price, 0) }));
    const hr = new Date().getHours();
    const greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
    const stat = (ic, icon, label, val) => '<div class="card stat"><span class="stat-ic ' + ic + '"><i data-lucide="' + icon + '"></i></span><div><small>' + label + '</small><b>' + val + '</b></div></div>';
    $('#view-overview').innerHTML =
        '<div class="welcome"><div><h2>' + greet + ', Sam</h2><p>' + (todays.length ? 'You have ' + todays.length + ' appointment' + (todays.length > 1 ? 's' : '') + ' today.' : 'No appointments today.') + '</p></div>' +
        '<div class="actions"><button class="dbtn white" id="btnRescue"><i data-lucide="life-buoy"></i>Something came up?</button><button class="dbtn light" data-go="assistant"><i data-lucide="sparkles"></i>Ask AI</button></div></div>' +
        '<div class="grid g-stats">' + stat('c-indigo', 'calendar-check', "Today's bookings", todays.length) + stat('c-green', 'banknote', 'Revenue this week', money(rev)) +
        stat('c-amber', 'clock', 'Waiting for approval', pending) + stat('c-pink', 'user-round-x', 'Customers due back', due) + '</div>' +
        '<div class="grid g-main" style="margin-top:1rem"><div class="stack">' +
        '<div class="card insights"><h2><i data-lucide="sparkles"></i>Weekly insights<small>AI-written · demo</small></h2>' +
        insights().map((x, i) => '<div class="insight"><span class="stat-ic ' + x.ic + '"><i data-lucide="' + x.icon + '"></i></span><div><b>' + esc(x.title) + '</b><p>' + esc(x.text) + '</p><button class="link-btn" data-ask="' + i + '">' + esc(x.label) + ' →</button></div></div>').join('') + '</div>' +
        '<div class="card"><h2>Revenue, last 7 days</h2>' + barsHtml(bars, money) + '</div></div>' +
        '<div class="card"><h2>Coming up<small><a class="link-btn" href="#bookings">All bookings</a></small></h2>' +
        (upcoming.length ? upcoming.map(b => '<div class="row"><span class="time-pill">' + b.time + '</span><div class="grow"><b>' + esc(cust(b.customerId).name) + '</b><small>' + esc(b.service) + ' · ' + esc(staffOf(b.staffId).name.split(' ')[0]) + ' · ' + prettyDate(b.date) + '</small></div>' + (b.status === 'pending' ? '<span class="badge pending">Pending</span>' : '') + '</div>').join('') : '<div class="empty">Nothing booked yet.</div>') + '</div></div>';
    const ins = insights();
    $('#btnRescue').addEventListener('click', openRescue);
    $$('[data-ask]', $('#view-overview')).forEach(b => b.addEventListener('click', () => askAssistant(ins[+b.dataset.ask].ask)));
}

let calOff = 0;
function renderCalendar() {
    const ws = addDays(weekStart(TODAY), calOff * 7), days = [0, 1, 2, 3, 4, 5].map(i => addDays(ws, i)), PX = 56;
    const gutter = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map(h => '<span>' + pad(h) + ':00</span>').join('');
    const cols = days.map(function (d) {
        const ev = B.filter(b => b.date === iso(d) && b.status !== 'cancelled').map(function (b) {
            const s = staffOf(b.staffId);
            return '<button class="ev ' + b.status + '" data-bk="' + b.id + '" style="--c:' + s.color + ';--t:' + s.tint + ';top:' + ((toMin(b.time) - 480) / 60 * PX) + 'px;height:' + Math.max(24, b.duration / 60 * PX - 2) + 'px"><b>' + b.time + ' ' + esc(cust(b.customerId).name.split(' ')[0]) + '</b>' + esc(b.service) + '</button>';
        }).join('');
        return '<div class="cal-col"><div class="cal-head' + (iso(d) === iso(TODAY) ? ' today' : '') + '">' + DOW[d.getDay()].slice(0, 3) + '<b>' + d.getDate() + '</b></div><div class="cal-body" style="height:' + 10 * PX + 'px">' + ev + '</div></div>';
    }).join('');
    $('#view-calendar').innerHTML = '<div class="toolbar"><button class="dbtn ghost" id="calPrev"><i data-lucide="chevron-left"></i></button><button class="dbtn ghost" id="calToday">This week</button><button class="dbtn ghost" id="calNext"><i data-lucide="chevron-right"></i></button>' +
        '<b>' + days[0].toLocaleDateString('en-ZA', { day: 'numeric', month: 'long' }) + ' to ' + days[5].toLocaleDateString('en-ZA', { day: 'numeric', month: 'long' }) + '</b></div>' +
        '<div class="legend" style="margin-bottom:.8rem">' + STAFF.map(s => '<span><i class="dot" style="background:' + s.color + '"></i>' + esc(s.name) + '</span>').join('') + '<span>Striped = pending</span><span>Dashed = needs rebooking</span></div>' +
        '<div class="card cal-wrap"><div class="cal"><div class="cal-gutter">' + gutter + '</div>' + cols + '</div></div>';
    $('#calPrev').onclick = () => { calOff--; renderCalendar(); icons(); };
    $('#calNext').onclick = () => { calOff++; renderCalendar(); icons(); };
    $('#calToday').onclick = () => { calOff = 0; renderCalendar(); icons(); };
}
function bookingDialog(id) {
    const b = B.find(x => x.id === id), c = cust(b.customerId), s = staffOf(b.staffId);
    const acts = b.status === 'pending' ? '<button class="dbtn good" data-act="confirmed">Approve</button><button class="dbtn danger" data-act="cancelled">Decline</button>'
        : b.status === 'confirmed' ? '<button class="dbtn good" data-act="completed">Mark completed</button><button class="dbtn danger" data-act="cancelled">Cancel booking</button>' : '';
    const d = openDialog('<div class="dlg-body"><h3>' + esc(c.name) + '</h3><span class="badge ' + b.status + '">' + STATUS[b.status] + '</span><dl class="kv"><dt>Service</dt><dd>' + esc(b.service) + ' (' + b.duration + ' min)</dd><dt>When</dt><dd>' + longDate(b.date) + ' at ' + b.time + '</dd><dt>With</dt><dd>' + esc(s.name) + '</dd><dt>Price</dt><dd>' + money(b.price) + '</dd><dt>Contact</dt><dd>' + esc(c.phone) + '<br>' + esc(c.email) + '</dd>' +
        (b.proposed ? '<dt>Offered</dt><dd>' + prettyDate(b.proposed.date) + ' at ' + b.proposed.time + '</dd>' : '') + '</dl><div class="dlg-actions">' + acts + '<button class="dbtn ghost" data-close>Close</button></div></div>');
    $$('[data-act]', d).forEach(btn => btn.addEventListener('click', function () { b.status = btn.dataset.act; closeDialog(); toast('Booking ' + STATUS[b.status].toLowerCase()); nav.show(nav.current()); }));
}
document.addEventListener('click', function (e) { const k = e.target.closest('[data-bk]'); if (k) bookingDialog(k.dataset.bk); });

let bkTab = 'pending', bkQ = '';
function renderBookings() {
    const t = iso(TODAY);
    const tabs = { pending: ['Pending', b => b.status === 'pending'], upcoming: ['Upcoming', b => OPEN_ST(b) && b.date >= t], rebook: ['Needs rebooking', b => b.status === 'rebook'], past: ['Past', b => b.status === 'completed'], cancelled: ['Cancelled', b => b.status === 'cancelled'] };
    $('#view-bookings').innerHTML = '<div class="toolbar"><div class="tabs">' + Object.keys(tabs).map(k => '<button data-tab="' + k + '" class="' + (k === bkTab ? 'active' : '') + '">' + tabs[k][0] + ' (' + B.filter(tabs[k][1]).length + ')</button>').join('') + '</div><input class="search" id="bkSearch" placeholder="Search customer or service" value="' + esc(bkQ) + '" aria-label="Search bookings"></div><div class="card"><div class="tbl-wrap" id="bkTable"></div></div>';
    function draw() {
        const q = bkQ.toLowerCase();
        let rows = B.filter(tabs[bkTab][1]).filter(b => !q || (cust(b.customerId).name + ' ' + b.service).toLowerCase().includes(q));
        rows.sort(bkTab === 'past' || bkTab === 'cancelled' ? (a, b) => -byDT(a, b) : byDT);
        const more = rows.length > 30; rows = rows.slice(0, 30);
        $('#bkTable').innerHTML = rows.length ? '<table class="tbl"><thead><tr><th>Customer</th><th>Service</th><th>With</th><th>When</th><th>Price</th><th>Status</th><th></th></tr></thead><tbody>' + rows.map(b => {
            const c = cust(b.customerId);
            const act = b.status === 'pending' ? '<button class="dbtn good sm" data-act="' + b.id + ':confirmed">Approve</button> <button class="dbtn danger sm" data-act="' + b.id + ':cancelled">Decline</button>' : OPEN_ST(b) ? '<button class="dbtn ghost sm" data-bk="' + b.id + '">View</button>' : '';
            return '<tr><td><div class="who"><span class="avatar">' + initials(c.name) + '</span>' + esc(c.name) + '</div></td><td>' + esc(b.service) + '</td><td>' + esc(staffOf(b.staffId).name.split(' ')[0]) + '</td><td>' + prettyDate(b.date) + ' ' + b.time + '</td><td>' + money(b.price) + '</td><td><span class="badge ' + b.status + '">' + STATUS[b.status] + '</span></td><td>' + act + '</td></tr>';
        }).join('') + '</tbody></table>' + (more ? '<p class="muted" style="padding:.8rem">Showing the first 30. Use search to narrow it down.</p>' : '') : '<div class="empty">Nothing here.</div>';
        icons();
    }
    draw();
    $$('[data-tab]', $('#view-bookings')).forEach(b => b.addEventListener('click', () => { bkTab = b.dataset.tab; renderBookings(); icons(); }));
    $('#bkSearch').addEventListener('input', e => { bkQ = e.target.value; draw(); });
    $('#bkTable').addEventListener('click', function (e) {
        const a = e.target.closest('[data-act]'); if (!a) return;
        const p = a.dataset.act.split(':'); B.find(x => x.id === p[0]).status = p[1]; toast(p[1] === 'confirmed' ? 'Booking approved' : 'Booking declined'); renderBookings(); icons();
    });
}

let cuQ = '', cuDue = false;
function renderCustomers() {
    $('#view-customers').innerHTML = '<div class="toolbar"><input class="search" id="cuSearch" placeholder="Search customers" value="' + esc(cuQ) + '" aria-label="Search customers"><div class="tabs"><button data-f="all" class="' + (cuDue ? '' : 'active') + '">All</button><button data-f="due" class="' + (cuDue ? 'active' : '') + '">Due for a rebook</button></div></div><div class="card"><div class="tbl-wrap" id="cuTable"></div></div>';
    function draw() {
        const q = cuQ.toLowerCase();
        const rows = CUSTOMERS.map(c => ({ c: c, s: stats(c.id) })).filter(x => (!q || x.c.name.toLowerCase().includes(q)) && (!cuDue || (x.s.last && diffDays(x.s.last) <= -35 && !x.s.next)));
        $('#cuTable').innerHTML = rows.length ? '<table class="tbl"><thead><tr><th>Customer</th><th>Visits</th><th>Last visit</th><th>Spent</th><th></th></tr></thead><tbody>' + rows.map(x => '<tr><td><div class="who"><span class="avatar">' + initials(x.c.name) + '</span><div>' + esc(x.c.name) + '<br><small class="muted">' + esc(x.c.phone) + '</small></div></div></td><td>' + x.s.visits + '</td><td>' + (x.s.last ? weeksAgo(x.s.last) + ' weeks ago' : '-') + '</td><td>' + money(x.s.spent) + '</td><td>' + (x.s.last && diffDays(x.s.last) <= -35 && !x.s.next ? '<span class="badge due">Due back</span> ' : '') + '<button class="dbtn ghost sm" data-cu="' + x.c.id + '">Open</button></td></tr>').join('') + '</tbody></table>' : '<div class="empty">No customers found.</div>';
    }
    draw();
    $('#cuSearch').addEventListener('input', e => { cuQ = e.target.value; draw(); });
    $$('[data-f]', $('#view-customers')).forEach(b => b.addEventListener('click', () => { cuDue = b.dataset.f === 'due'; renderCustomers(); }));
    $('#cuTable').addEventListener('click', function (e) {
        const o = e.target.closest('[data-cu]'); if (!o) return;
        const c = cust(o.dataset.cu), s = stats(c.id), hist = B.filter(b => b.customerId === c.id && b.status === 'completed').sort((a, b) => -byDT(a, b)).slice(0, 5);
        const d = openDialog('<div class="dlg-body"><h3>' + esc(c.name) + '</h3><p class="muted">' + esc(c.phone) + ' · ' + esc(c.email) + '</p><dl class="kv"><dt>Visits</dt><dd>' + s.visits + '</dd><dt>Total spent</dt><dd>' + money(s.spent) + '</dd></dl><b>Recent visits</b><ul class="plan">' + (hist.map(b => '<li>' + prettyDate(b.date) + ': ' + esc(b.service) + '</li>').join('') || '<li>None yet</li>') + '</ul><div class="field" style="margin-top:1rem"><label for="cuNotes">Notes</label><textarea id="cuNotes" rows="3" placeholder="Preferences, allergies, anything worth remembering">' + esc(c.notes) + '</textarea></div><div class="dlg-actions"><button class="dbtn ghost" data-close>Close</button><button class="dbtn primary" id="cuSave">Save notes</button></div></div>');
        $('#cuSave', d).addEventListener('click', () => { c.notes = $('#cuNotes', d).value; closeDialog(); toast('Notes saved'); });
    });
}

function renderStaff() {
    const ws = iso(weekStart(TODAY)), we = iso(addDays(weekStart(TODAY), 6));
    const dn = s => s.days.length === 6 ? 'Mon to Sat' : s.days[0] === 1 ? 'Mon to Fri' : 'Tue to Sat';
    $('#view-staff').innerHTML = '<div class="toolbar"><button class="dbtn primary" id="addStaff"><i data-lucide="plus"></i>Add staff member</button></div><div class="cards-grid">' + STAFF.map(s => '<div class="card"><span class="avatar" style="background:' + s.tint + ';color:' + s.color + '">' + initials(s.name) + '</span><h3>' + esc(s.name) + '</h3><p class="muted">' + esc(s.role) + '</p><dl class="kv" style="grid-template-columns:120px 1fr"><dt>Works</dt><dd>' + dn(s) + ', 09:00 to 17:00</dd><dt>Bookings this week</dt><dd>' + B.filter(b => b.staffId === s.id && OPEN_ST(b) && b.date >= ws && b.date <= we).length + '</dd></dl></div>').join('') + '</div>';
    $('#addStaff').onclick = () => formDialog({ title: 'Add staff member', intro: 'They will be offered bookings on the days you choose.', fields: [{ id: 'name', label: 'Full name', required: true }, { id: 'role', label: 'Role', placeholder: 'e.g. Barber', required: true }, { id: 'days', label: 'Works', type: 'select', options: [{ value: 'a', label: 'Mon to Fri' }, { value: 'b', label: 'Mon to Sat' }, { value: 'c', label: 'Tue to Sat' }] }], submit: 'Add', onSave: v => { STAFF.push({ id: 's' + (STAFF.length + 1), name: v.name, role: v.role, color: '#0369A1', tint: '#E0F2FE', days: v.days === 'a' ? [1, 2, 3, 4, 5] : v.days === 'b' ? [1, 2, 3, 4, 5, 6] : [2, 3, 4, 5, 6] }); toast('Staff member added'); renderStaff(); icons(); } });
}
function renderServices() {
    $('#view-services').innerHTML = '<div class="toolbar"><button class="dbtn primary" id="addSvc"><i data-lucide="plus"></i>Add service</button></div><div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Service</th><th>Category</th><th>Duration</th><th>Price</th><th></th></tr></thead><tbody>' + SERVICES.map(s => '<tr><td><b>' + esc(s.name) + '</b></td><td>' + esc(s.category) + '</td><td>' + s.duration + ' min</td><td>' + money(s.price) + '</td><td><button class="dbtn danger sm" data-del="' + s.id + '">Remove</button></td></tr>').join('') + '</tbody></table></div></div>';
    $('#addSvc').onclick = () => formDialog({ title: 'Add a service', fields: [{ id: 'name', label: 'Service name', required: true }, { id: 'category', label: 'Category', placeholder: 'e.g. Hair', required: true }, { id: 'duration', label: 'Duration', type: 'select', options: [15, 30, 45, 60, 90, 120].map(m => ({ value: m, label: m + ' min' })) }, { id: 'price', label: 'Price (R)', type: 'number', min: 0, validate: v => v === '' || +v < 0 ? 'Enter a price (0 for free).' : '' }], submit: 'Add', onSave: v => { SERVICES.push({ id: 'v' + Date.now(), name: v.name, category: v.category, duration: +v.duration, price: +v.price }); toast('Service added'); renderServices(); icons(); } });
    $$('[data-del]', $('#view-services')).forEach(b => b.addEventListener('click', () => { SERVICES = SERVICES.filter(s => s.id !== b.dataset.del); toast('Service removed'); renderServices(); icons(); }));
}
function renderReports() {
    const from = iso(addDays(TODAY, -30)), r = revenueIn(from, iso(TODAY));
    const weeks = [3, 2, 1, 0].map(k => { const s = addDays(weekStart(TODAY), -7 * k); return { label: s.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' }), value: revenueIn(iso(s), iso(addDays(s, 6))).reduce((a, b) => a + b.price, 0) }; });
    const m = {}; r.forEach(b => { m[b.service] = (m[b.service] || 0) + 1; });
    const svc = Object.keys(m).map(k => ({ label: k, value: m[k] })).sort((a, b) => b.value - a.value);
    const top = CUSTOMERS.map(c => ({ label: c.name, value: stats(c.id).spent })).sort((a, b) => b.value - a.value).slice(0, 5);
    $('#view-reports').innerHTML = '<div class="page-intro"><p>Based on sample data from the last 30 days.</p></div><div class="grid g-stats" style="margin-bottom:1rem"><div class="card stat"><span class="stat-ic c-green"><i data-lucide="banknote"></i></span><div><small>Revenue</small><b>' + money(r.reduce((a, b) => a + b.price, 0)) + '</b></div></div><div class="card stat"><span class="stat-ic c-indigo"><i data-lucide="calendar-check"></i></span><div><small>Appointments</small><b>' + r.length + '</b></div></div><div class="card stat"><span class="stat-ic c-pink"><i data-lucide="users"></i></span><div><small>Customers served</small><b>' + new Set(r.map(b => b.customerId)).size + '</b></div></div></div><div class="grid g-3"><div class="card"><h2>Revenue by week</h2>' + barsHtml(weeks, money) + '</div><div class="card"><h2>Bookings by service</h2>' + hbarsHtml(svc) + '</div><div class="card"><h2>Busiest weekdays</h2>' + barsHtml(weekdayCounts(56).map(x => ({ label: x.label.slice(0, 3), value: x.value }))) + '</div><div class="card"><h2>Top customers</h2>' + hbarsHtml(top, money) + '</div></div>';
}
function renderSettings() {
    $('#view-settings').innerHTML = '<div class="card" style="max-width:720px"><h2>Business profile</h2><div class="form-2"><div class="field"><label for="sName">Business name</label><input id="sName" value="Smith\'s Barbershop"></div><div class="field"><label for="sPhone">Phone</label><input id="sPhone" value="082 123 4567"></div></div><div class="field"><label for="sAddr">Address</label><input id="sAddr" value="12 Main Road, Riversdale"></div><h2 style="margin-top:1.5rem">Booking rules</h2><label class="switch-row"><input type="checkbox" checked> Confirm bookings automatically</label><label class="switch-row"><input type="checkbox" checked> Email customers a confirmation</label><label class="switch-row"><input type="checkbox" checked> Send appointment reminders</label><label class="switch-row"><input type="checkbox" checked> Let the AI assistant draft messages (you always approve them)</label><div class="dlg-actions"><button class="dbtn primary" id="sSave">Save changes</button></div></div>';
    $('#sSave').onclick = () => toast('Settings saved (demo)');
}

/* ---------- Start ---------- */
generate();
const nav = initViews(
    { overview: 'Overview', assistant: 'AI Assistant', calendar: 'Calendar', bookings: 'Bookings', customers: 'Customers', staff: 'Staff', services: 'Services', reports: 'Reports', settings: 'Settings' },
    { overview: renderOverview, assistant: renderAssistant, calendar: renderCalendar, bookings: renderBookings, customers: renderCustomers, staff: renderStaff, services: renderServices, reports: renderReports, settings: renderSettings });
})();