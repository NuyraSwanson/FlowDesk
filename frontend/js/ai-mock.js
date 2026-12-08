/* FlowDesk AI (DEMO). These functions fake the answers so the interface can be built
   before the backend exists. Later, each one is replaced by a call to a Supabase Edge
   Function that talks to the AI model. The AI key must never live in the browser. */
const FlowAI = {
    TEMPLATES: {
        barber: [["Men's haircut", 30, 120], ['Beard trim', 15, 60], ['Haircut and beard', 45, 170], ['Kids haircut', 30, 90], ['Hot towel shave', 30, 110]],
        salon: [['Cut and blow-dry', 60, 350], ['Colour', 120, 650], ['Highlights', 150, 900], ['Treatment', 45, 250], ['Manicure', 45, 180]],
        mechanic: [['Full service', 180, 1800], ['Oil change', 45, 650], ['Brake inspection', 60, 450], ['Diagnostic check', 60, 500], ['Tyre rotation', 30, 250]],
        tutor: [['One-on-one lesson', 60, 300], ['Exam prep session', 90, 450], ['Group class', 60, 150], ['Free consultation', 30, 0]],
        photographer: [['Portrait session', 60, 1200], ['Family shoot', 90, 1800], ['Event coverage (2 hr)', 120, 3500], ['Product shoot', 60, 1500]],
        cleaner: [['Standard clean', 180, 600], ['Deep clean', 300, 1100], ['Move-out clean', 360, 1500], ['Office clean', 120, 500]],
        electrician: [['Call-out and inspection', 60, 550], ['Fault finding', 90, 750], ['Light or plug installation', 60, 450], ['Certificate of compliance', 120, 1200]],
        plumber: [['Call-out', 60, 500], ['Leak repair', 90, 650], ['Geyser service', 120, 900], ['Blocked drain', 60, 600]],
        other: [['Consultation', 30, 200], ['Standard appointment', 60, 400]]
    },
    suggestServices: function (text) {
        const t = (text || '').toLowerCase();
        const map = [['barber', /barber|fade|beard/], ['salon', /salon|hair|beauty|nail/], ['mechanic', /mechanic|garage|car\b|auto|vehicle/],
            ['tutor', /tutor|teach|lesson|maths|school/], ['photographer', /photo/], ['cleaner', /clean|maid/],
            ['electrician', /electric/], ['plumber', /plumb|geyser|drain/]];
        const hit = map.find(m => m[1].test(t));
        return this.TEMPLATES[hit ? hit[0] : 'other'].map(s => ({ name: s[0], duration: s[1], price: s[2] }));
    },
    /* Reads "Haircut on Saturday morning" style text. Needs the dashboard helpers. */
    parseBooking: function (text) {
        const t = text.toLowerCase();
        const out = { date: null, part: null, time: null };
        if (/today|tonight/.test(t)) out.date = iso(TODAY);
        else if (/tomorrow/.test(t)) out.date = iso(addDays(TODAY, 1));
        else if (/weekend/.test(t)) out.date = iso(nextDow(6));
        else if (/next week/.test(t)) out.date = iso(addDays(weekStart(TODAY), 7));
        else {
            const i = DOW.findIndex(d => new RegExp('\\b(' + d.toLowerCase() + '|' + d.slice(0, 3).toLowerCase() + ')\\b').test(t));
            if (i >= 0) out.date = iso(nextDow(i));
        }
        if (/morning/.test(t)) out.part = 'morning';
        else if (/afternoon/.test(t)) out.part = 'afternoon';
        else if (/evening|after work/.test(t)) out.part = 'evening';
        const m = t.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/) || t.match(/\b(\d{1,2}):(\d{2})\b/);
        if (m) {
            let h = +m[1];
            if (m[3] === 'pm' && h < 12) h += 12;
            if (m[3] === 'am' && h === 12) h = 0;
            out.time = pad(h) + ':' + (m[2] || '00');
        }
        return out;
    }
};