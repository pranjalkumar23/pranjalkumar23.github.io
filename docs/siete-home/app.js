/* Siete participant webapp (mockup).
   login.html: mobile -> 6-digit code -> details (new accounts) -> back to where they came from.
   me.html: the logged-in dashboard (upcoming, past, payments, profile) and ?e=<event id>[&p=<person id>] for one entry:
   pass (QR + check code), the day's timings, team roster, what to bring, updates, venue, receipts, certificate.
   invoice.html?r=<entry id>: GST tax invoice for one payment.
   staff.html: the desk check (scan or type a pass, first scan wins, team check-in).
   Data lives in localStorage through window.SIETE.acct, and desk scans in 'siete.desk.v1'. In the real build these are
   Firebase phone auth, Firestore documents and Cloud Functions (signed pass tokens, receipts, invites by SMS). */
(() => {
  const S = window.SIETE; if (!S) return;
  const { acct, toast, esc, prettyMob, initials, IC, buzz, SMOOTH } = S;
  const maskMob = (m) => `+91 •••••• ${String(m).slice(-4)}`;
  const TEES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const inr = (n) => (n < 0 ? '−' : '') + '₹' + Math.abs(Number(n)).toLocaleString('en-IN');
  const page = document.body.dataset.app;

  const ICN = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/></svg>',
  };

  /* ---------- event catalogue: catalogue.js (admin edits merged in) ---------- */
  const CAT = window.SIETE_CATALOGUE || {};
  const evOf = (r) => CAT[r.ev] || { name: r.name || r.ev, sport: '', page: 'index.html#events', img: null, date: '2099-01-01', dateL: 'Date to be announced', venue: 'Venue to be announced', pass: r.passWord || 'pass', day: [], bring: [], updates: [] };

  /* ---------- dates; ?asof=YYYY-MM-DD previews another day (mockup only) ---------- */
  const qs0 = new URLSearchParams(location.search);
  if (qs0.has('asof')) { const a = qs0.get('asof'); if (/^\d{4}-\d{2}-\d{2}$/.test(a)) sessionStorage.setItem('siete.asof', a); else sessionStorage.removeItem('siete.asof'); }
  const ASOF = sessionStorage.getItem('siete.asof');
  const now = () => { if (!ASOF) return new Date(); const d = new Date(); const [y, m, dd] = ASOF.split('-').map(Number); d.setFullYear(y, m - 1, dd); return d; };
  const today = () => { const d = now(); d.setHours(0, 0, 0, 0); return d; };
  const dayDiff = (iso) => Math.round((new Date(iso + 'T00:00:00') - today()) / 864e5);
  const isPast = (r) => !!r.result || dayDiff(evOf(r).date) < 0;
  const shortDate = (iso) => new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const dayMon = (iso) => new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const hm = (iso) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const countdown = (iso) => { const n = dayDiff(iso); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n > 0 ? `${n} days to go` : 'Finished'; };
  const cover = (ev, cls = '') => ev.img ? `<img class="${cls}" src="${ev.img}" alt="" loading="lazy"${ev.pos ? ` style="object-position:${ev.pos}"` : ''}>` : `<div class="fb-art ${cls}" aria-hidden="true"><span>${esc(ev.sport || 'Siete')}</span></div>`;
  // a player who joined a captain's team has a player pass, not the team pass
  const passW = (r) => (r.captain === false ? 'player pass' : evOf(r).pass);
  const safeNext = (n) => (n && /^[a-z0-9-]+\.html([?#][^<>"']*)?$/i.test(n) ? n : 'me.html');
  const entUrl = (r, extra = '') => `me.html?e=${encodeURIComponent(r.ev)}${r.person ? '&p=' + encodeURIComponent(r.person) : ''}${extra}`;

  /* ---------- signed pass token + check code (the real build signs this on the server) ---------- */
  const B32 = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const sig = (ev, pass) => { let h = 2166136261; for (const c of `${ev}|${pass}|siete-demo-key`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } let out = ''; for (let i = 0; i < 6; i++) { out += B32[h % 32]; h = Math.floor(h / 32) ^ (h << 7 >>> 0); h >>>= 0; } return out; };
  const token = (ev, pass) => `SAH1.${ev}.${pass}.${sig(ev, pass)}`;
  const checkCode = (ev, pass) => sig(ev, pass).slice(0, 3);
  const parseToken = (t) => { const m = /^SAH1\.([\w-]+)\.([\w-]+)\.([A-Z0-9]{6})$/.exec(String(t).trim()); if (!m) return null; return { ev: m[1], pass: m[2], ok: sig(m[1], m[2]) === m[3] }; };
  const qrSvg = (text) => {
    if (typeof window.qrcode !== 'function') return '';
    const q = window.qrcode(0, 'M'); q.addData(text); q.make();
    // brand rule: no black, so the modules are pine
    return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }).replace(/fill="black"/g, 'fill="#1E3534"').replace(/#000000/g, '#1E3534');
  };

  /* ---------- desk scans (staff app writes, the pass reads) ---------- */
  const DESK_KEY = 'siete.desk.v1';
  const desk = {
    load() { try { return JSON.parse(localStorage.getItem(DESK_KEY)) || { scans: {} }; } catch (e) { return { scans: {} }; } },
    get(ev, pass) { return this.load().scans[`${ev}|${pass}`] || null; },
    put(ev, pass, rec) { const d = this.load(); d.scans[`${ev}|${pass}`] = rec; localStorage.setItem(DESK_KEY, JSON.stringify(d)); },
  };

  /* ---------- who an entry is for: you, or someone on your account ---------- */
  const personOf = (usr, r) => (r.person ? (usr.people || []).find((x) => x.id === r.person) || null : null);
  const ageAt = (dob, iso) => { if (!dob) return null; const b = new Date(dob + 'T00:00:00'), d = new Date((iso || new Date().toISOString().slice(0, 10)) + 'T00:00:00'); let a = d.getFullYear() - b.getFullYear(); if (d.getMonth() < b.getMonth() || (d.getMonth() === b.getMonth() && d.getDate() < b.getDate())) a -= 1; return a; };
  const band = (a) => (a == null ? '' : a < 14 ? 'Under 14' : a < 18 ? '14–17' : a < 30 ? '18–29' : a < 40 ? '30–39' : a < 50 ? '40–49' : '50+');
  const gLetter = (g) => ({ Female: 'F', Woman: 'F', Male: 'M', Man: 'M' }[g] || (g ? 'X' : ''));
  const identity = (usr, r) => { const ev = evOf(r); const per = personOf(usr, r); const pr = per || usr.profile || {}; const a = ageAt(pr.dob, ev.date); return { g: gLetter(pr.gender), band: band(a), age: a, minor: a != null && a < 18, mob4: String(usr.mob).slice(-4) }; };

  function certQ(u, r) {
    const ev = evOf(r);
    return new URLSearchParams({ name: r.holder || (u.profile && u.profile.name) || '', event: ev.name, cat: r.cat, sport: ev.sport, date: ev.dateL.replace(/^\w+ /, ''), venue: ev.venue, id: `SAH-${r.ev.toUpperCase()}-${r.pass}` });
  }
  function ics(r) {
    const ev = evOf(r); const d = ev.date.replace(/-/g, ''); const [h, m] = (ev.start || '07:00').split(':');
    const endH = String(Math.min(23, Number(h) + (ev.hours || 3))).padStart(2, '0');
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Siete Athletic Hub//Events//EN', 'BEGIN:VEVENT', `UID:${r.id}@sieteathletichub.com`,
      `DTSTART;TZID=Asia/Kolkata:${d}T${h}${m}00`, `DTEND;TZID=Asia/Kolkata:${d}T${endH}${m}00`, `SUMMARY:${ev.name} (${passW(r)} ${r.pass})`,
      `LOCATION:${ev.venue.replace(/,/g, '\\,')}`, `DESCRIPTION:${ev.timeL || ''}. Your ${passW(r)}: ${r.pass}. Details: https://www.sieteathletichub.com/me.html?e=${r.ev}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = `${ev.name.replace(/\W+/g, '-')}.ics`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Calendar file downloaded. Open it to add the event.');
  }
  const mapUrl = (ev) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ev.mapQ || ev.venue);
  // payment state of an entry
  const payState = (r) => {
    const ev = evOf(r);
    if (r.status === 'pending') return ['warn', 'Payment pending'];
    if (r.status === 'failed') return ['bad', 'Payment failed'];
    if (ev.status === 'cancelled' || (r.refund && r.refund.status)) { const rf = refundOf(r); return rf.status === 'done' ? ['muted', 'Refunded'] : ['warn', rf.status === 'requested' ? 'Refund requested' : 'Refund pending']; }
    if (!r.amount) return ['muted', 'Paid by captain'];
    return ['ok', 'Paid'];
  };
  const chip = ([k, t]) => `<span class="st st-${k}">${k === 'warn' || k === 'bad' ? ICN.alert : k === 'ok' ? ICN.check : ICN.clock}${esc(t)}</span>`;
  const refundOf = (r) => { const ev = evOf(r); return r.refund || (ev.status === 'cancelled' ? { status: 'pending', started: ev.cancelledOn, by: ev.refundBy, amount: r.amount } : {}); };

  /* ======================= LOGIN ======================= */
  if (page === 'login') {
    const q = new URLSearchParams(location.search);
    const next = safeNext(q.get('next'));
    if (acct.user() && !q.has('profile')) { location.replace(next); return; }
    const form = $('#login');
    const stages = $$('[data-stage]', form);
    const steps = $$('.auth-steps li', form);
    const show = (name, idx) => {
      stages.forEach((s) => { s.hidden = s.dataset.stage !== name; });
      steps.forEach((li, i) => { li.classList.toggle('done', i < idx); if (i === idx) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      const f = $(`[data-stage="${name}"] input, [data-stage="${name}"] select`, form); if (f) f.focus();
    };
    const err = (el, on) => { const e = $('#' + el.getAttribute('aria-describedby').split(' ').pop()); if (e) e.hidden = !on; (el.closest('.ph') || el).classList.toggle('err', on); if (on) { el.setAttribute('aria-invalid', 'true'); el.focus(); } else el.removeAttribute('aria-invalid'); };
    const dg = $('#pfDobGen'); if (dg) dg.innerHTML = S.dobField('pfDob') + S.genderField('pfGender');
    const mob = $('#lgMob'), otp = $('#lgOtp');
    mob.addEventListener('input', () => { if (/^[6-9]\d{9}$/.test(mob.value)) err(mob, false); });
    otp.addEventListener('input', () => { otp.value = otp.value.replace(/\D/g, '').slice(0, 6); if (otp.value.length === 6) err(otp, false); });
    let timer;
    const startResend = () => {
      const b = $('#lgResend'); let n = 30; b.disabled = true; b.textContent = `Resend code in ${n}s`;
      clearInterval(timer); timer = setInterval(() => { n -= 1; if (n <= 0) { clearInterval(timer); b.disabled = false; b.textContent = 'Resend code'; } else b.textContent = `Resend code in ${n}s`; }, 1000);
    };
    $('#lgResend').addEventListener('click', () => { startResend(); toast('Mockup: a new code would be sent now.'); });
    $('#lgChange').addEventListener('click', () => { clearInterval(timer); otp.value = ''; show('mob', 0); });
    $('#lgSkip').addEventListener('click', () => { location.href = next; });
    const done = () => { location.href = next; };
    let stage = q.has('profile') && acct.user() ? 'profile' : 'mob';
    if (stage === 'profile') { show('profile', 2); prefillProfile(); }
    function prefillProfile() { const u = acct.user(); const p = (u && u.profile) || {}; if (dg) dg.innerHTML = S.dobField('pfDob', p.dob) + S.genderField('pfGender', p.gender); [['pfName', 'name'], ['pfEmail', 'email'], ['pfCity', 'city'], ['pfEc', 'ecName'], ['pfEcMob', 'ecMob']].forEach(([id, k]) => { if (p[k]) $('#' + id).value = p[k]; }); }
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (stage === 'mob') {
        if (!/^[6-9]\d{9}$/.test(mob.value)) return err(mob, true);
        $('#lgSent').textContent = prettyMob(mob.value);
        stage = 'otp'; show('otp', 1); startResend();
        toast('Mockup: a code would be sent by SMS now. Type any 6 digits.');
        return;
      }
      if (stage === 'otp') {
        if (!/^\d{6}$/.test(otp.value)) return err(otp, true);
        clearInterval(timer);
        const u = acct.login(mob.value); buzz();
        if (u.profile && u.profile.name) { toast(`Welcome back, ${u.profile.name.split(' ')[0]}.`); setTimeout(done, 500); return; }
        stage = 'profile'; show('profile', 2); return;
      }
      if (stage === 'profile') {
        const v = (id) => $('#' + id).value.trim();
        const dob = S.dobRead('pfDob');
        const checks = [['pfName', v('pfName').length > 1], ['pfEmail', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('pfEmail'))], ['pfDobD', !!dob], ['pfGender', !!v('pfGender')]];
        const dobErr = (on) => { $('#pfDobErr').hidden = !on; $$('.dob input, .dob select', form).forEach((x) => { x.classList.toggle('err', on); if (on) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); }); };
        checks.forEach(([id]) => (id === 'pfDobD' ? dobErr(false) : err($('#' + id), false)));
        const bad = checks.find(([, ok]) => !ok);
        if (bad) { if (bad[0] === 'pfDobD') { dobErr(true); $('#pfDobD').focus(); return; } return err($('#' + bad[0]), true); }
        if (v('pfEcMob') && !/^[6-9]\d{9}$/.test(v('pfEcMob'))) return err($('#pfEcMob'), true);
        acct.update((u) => { u.profile = { ...(u.profile || {}), name: v('pfName'), email: v('pfEmail'), dob, gender: v('pfGender'), city: v('pfCity'), ecName: v('pfEc'), ecMob: v('pfEcMob') }; });
        done();
      }
    });
    if (stage === 'mob') mob.focus();
    return;
  }

  /* ======================= STAFF DESK ======================= */
  if (page === 'staff') return staffDesk();

  /* ======================= INVOICE ======================= */
  if (page === 'invoice') return invoicePage();

  /* ======================= DASHBOARD ======================= */
  if (page !== 'me') return;
  const app = $('#app');
  const q = new URLSearchParams(location.search);
  let u = acct.user();
  if (!u) { location.replace('login.html?next=' + encodeURIComponent('me.html' + location.search + location.hash)); return; }
  const first = () => ((u.profile && u.profile.name) || '').split(' ')[0];
  $('#demoReset') && $('#demoReset').addEventListener('click', () => { acct.reset(); localStorage.removeItem(DESK_KEY); sessionStorage.removeItem('siete.asof'); location.href = 'me.html'; });
  $('#demoOut') && $('#demoOut').addEventListener('click', () => { acct.logout(); location.href = 'login.html'; });
  // mockup: preview other days (event-day mode, deadlines)
  const note = $('.mock-note');
  if (note) {
    const base = 'me.html' + (q.get('e') ? `?e=${encodeURIComponent(q.get('e'))}${q.get('p') ? '&p=' + encodeURIComponent(q.get('p')) : ''}&` : '?');
    const days = [['', 'Today'], ['2027-01-16', 'Kit collection day'], ['2027-01-17', 'Race day'], ['2027-01-22', 'Squad deadline week']];
    const row = document.createElement('span'); row.className = 'st';
    row.innerHTML = 'Preview: ' + days.map(([d, l]) => `<a href="${base}asof=${d}"${(ASOF || '') === d ? ' aria-current="true"' : ''}>${l}</a>`).join('') + ' · <a href="staff.html">Staff desk</a>';
    note.appendChild(row);
  }

  const daysLeft = (iso) => (iso ? dayDiff(iso) : 99);
  const statusOf = (r) => {
    const ev = evOf(r);
    if (r.status === 'pending') return ['warn', 'Payment pending'];
    if (ev.status === 'cancelled') return ['bad', 'Cancelled · ' + payState(r)[1].toLowerCase()];
    if (r.refund && r.refund.status) return ['muted', r.refund.status === 'done' ? 'Refunded' : 'Refund requested'];
    if (isPast(r)) return r.result ? ['ok', 'Finished'] : ['muted', 'Results within 48 hours'];
    const scan = r.pass && desk.get(r.ev, r.pass);
    if (scan) return ['ok', `${ev.passUse === 'kit collection' ? 'Kit collected' : 'Checked in'} ${dayMon(scan.at)}`];
    if (ev.team && r.captain) { const n = (r.players || []).filter((p) => p.st === 'in').length; if (n < ev.min) { const dl = daysLeft(ev.rosterIso); return [dl <= 3 ? 'bad' : 'warn', dl <= 0 ? `Squad deadline is today: add ${ev.min - n} more` : `Add ${ev.min - n} more player${ev.min - n > 1 ? 's' : ''} by ${ev.rosterBy}${dl <= 7 ? ` (${dl} day${dl > 1 ? 's' : ''} left)` : ''}`]; } }
    if (ev.status === 'postponed') return ['warn', `Moved to ${dayMon(ev.date)}`];
    return ['ok', 'Confirmed'];
  };
  const live = (r) => !isPast(r) && r.status !== 'pending' && evOf(r).status !== 'cancelled' && !(r.refund && r.refund.status);
  const byDate = (a, b) => evOf(a).date.localeCompare(evOf(b).date);

  // ?pass=next (home-screen shortcut) opens the next pass full screen
  if (q.get('pass') === 'next') {
    const nx = u.regs.filter(live).sort(byDate)[0];
    if (nx) { history.replaceState(null, '', entUrl(nx, '&pass=1')); q.set('e', nx.ev); if (nx.person) q.set('p', nx.person); q.set('pass', '1'); } else q.delete('pass');
  }
  if (q.get('join')) return renderJoin(q.get('join'), q.get('c'));
  if (q.get('e')) return renderEntry(q.get('e'), q.get('p'));
  renderHome();

  /* ---------- team invites waiting for this number (the captain added it) ---------- */
  function invitesFor() {
    const d = acct.load(); const out = [];
    Object.values(d.users).forEach((cap) => {
      if (cap.mob === u.mob) return;
      (cap.regs || []).forEach((cr) => {
        if (!cr.captain || !cr.players) return;
        const pl = cr.players.find((x) => x.mob === u.mob && x.st !== 'in');
        if (pl && !u.regs.some((r) => r.ev === cr.ev && !r.person) && !isPast(cr)) out.push({ ev: cr.ev, cap: cap.mob, team: cr.team, capName: (cap.profile && cap.profile.name) || 'Your captain' });
      });
    });
    return out;
  }

  /* ---------- things to do: one priority list, most urgent first ---------- */
  function todos(up) {
    const out = [];
    const who = (r) => { const p = personOf(u, r); return p ? ` (${p.name.split(' ')[0]})` : ''; };
    invitesFor().forEach((iv) => out.push({ lvl: 1, href: `me.html?join=${encodeURIComponent(iv.ev)}&c=${iv.cap}`, b: `Join ${iv.team}`, t: `${iv.capName} added you to their team for ${evOf({ ev: iv.ev }).name}.`, kind: 'join' }));
    up.forEach((r) => {
      const ev = evOf(r);
      if (r.status === 'pending') { out.push({ lvl: 0, href: entUrl(r), b: `Payment pending: ${ev.name}${who(r)}`, t: 'Check it, or retry if it didn’t go through.', kind: 'bad' }); return; }
      if (ev.status === 'cancelled') { const rf = refundOf(r); if (rf.status !== 'done') out.push({ lvl: 3, href: entUrl(r), b: `${ev.name} is cancelled`, t: `Your refund of ${inr(rf.amount || r.amount)} is on its way, expected by ${dayMon(rf.by)}.`, kind: 'info' }); return; }
      if (ev.status === 'postponed' && !(r.refund && r.refund.status)) out.push({ lvl: 2, href: entUrl(r), b: `${ev.name} moved to ${dayMon(ev.date)}`, t: `Your entry carries over. Can’t make it? Ask for a refund by ${dayMon(ev.refundBy)}.`, kind: 'warn' });
      const st = statusOf(r);
      if (ev.team && r.captain && (st[0] === 'warn' || st[0] === 'bad') && /player|squad/i.test(st[1])) out.push({ lvl: st[0] === 'bad' ? 0 : 1, href: entUrl(r, '#team'), b: st[1], t: `${r.team}, ${ev.name}`, kind: st[0] });
      (ev.todo || []).forEach((td) => {
        if ((r.done || []).includes(td.k) || (td.from && dayDiff(td.from) > 0)) return;
        out.push({ lvl: td.kind === 'warn' ? 1 : 3, href: entUrl(r, '#todo-' + td.k), b: td.t + who(r), t: td.d + (td.by ? ` By ${dayMon(td.by)}.` : ''), kind: td.kind });
      });
      const tl = daysLeft(ev.teeBy);
      if (r.tee && tl >= 0 && tl <= 10) out.push({ lvl: 2, href: entUrl(r), b: `T-shirt size changes close ${dayMon(ev.teeBy)}${who(r)}`, t: `${ev.name}: you picked ${r.tee}.`, kind: 'warn' });
    });
    if (!u.profile || !u.profile.ecName) out.push({ lvl: 1, href: '#profile', b: 'Add an emergency contact to your profile', t: 'Needed before you pay for an event, so we can reach someone on the day.', kind: 'warn' });
    return out.sort((a, b) => a.lvl - b.lvl);
  }

  /* ---------- home: tabs ---------- */
  function renderHome() {
    const regs = u.regs.slice();
    const up = regs.filter((r) => !isPast(r)).sort(byDate);
    const past = regs.filter(isPast).sort((a, b) => evOf(b).date.localeCompare(evOf(a).date));
    // personal best: fastest finish time among results (h:mm:ss or mm:ss)
    const secs = (t) => String(t).split(':').reduce((a, x) => a * 60 + Number(x), 0);
    const timed = past.filter((r) => r.result && /^\d+(:\d+){1,2}$/.test(r.result.time));
    const pb = timed.sort((a, b) => secs(a.result.time) - secs(b.result.time))[0];
    const since = u.created ? new Date(u.created + 'T00:00:00').toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '';
    document.title = 'My events: Siete Athletic Hub';
    const liveUp = up.filter(live);
    const nx = liveUp[0];
    const nxEv = nx && evOf(nx);
    const dd = nx ? dayDiff(nxEv.date) : 99;
    const dayMode = nx && dd <= 1 && dd >= 0; // event-day mode: the day before and the day
    const actions = todos(up);
    const feed = up.filter((r) => evOf(r).status !== 'cancelled').flatMap((r) => (evOf(r).updates || []).map(([d, t]) => [d, t, evOf(r).name, r])).filter((x, i, a) => a.findIndex((y) => y[2] === x[2] && y[1] === x[1]) === i).slice(0, 5);
    const people = u.people || [];
    const groups = people.length && up.some((r) => r.person) ? [[null, 'You'], ...people.map((p) => [p.id, p.name.split(' ')[0]])] : [[undefined, '']];
    const ACT_ICON = { join: ICN.user, info: ICN.info, warn: ICN.alert, bad: ICN.alert };

    app.innerHTML = `
    <section class="acc-hero">
      <div class="wrap">
        <div class="acc-top">
          <div class="acc-id"><span class="av av-lg" aria-hidden="true">${esc(initials(u.profile && u.profile.name) || '7')}</span>
            <div><span class="kicker">Your account</span><h1 class="display">${first() ? `Hi, ${esc(first())}` : 'Your events'}</h1>
            <p class="sub">${prettyMob(u.mob)}${since ? ` · Member since ${since}` : ''}</p></div></div>
          <dl class="acc-stats"><div><dt>Upcoming</dt><dd>${liveUp.length}</dd></div><div><dt>Finished</dt><dd>${past.filter((r) => r.result).length}</dd></div><div><dt>Personal best</dt><dd>${pb ? `${esc(pb.result.time)}<small>${esc(pb.cat)}</small>` : '–'}</dd></div></dl>
        </div>
        <div class="acc-sub" hidden><a class="back-l" href="#upcoming">${ICN.back}<span class="sr-only">Back to My events</span></a><h1 id="subH" tabindex="-1">Profile</h1></div>
        <nav class="acc-tabs" aria-label="Your account">
          <a href="#upcoming" data-tab="upcoming">Upcoming${up.length ? ` <i>${up.length}</i>` : ''}</a>
          <a href="#past" data-tab="past">Past events</a>
        </nav>
      </div>
    </section>
    <div class="acc-body on-light"><div class="wrap">
      <section class="acc-panel" id="upcoming" aria-label="Upcoming events">
        ${dayMode ? dayBoard(nx, nxEv, dd) : nx ? `
        <article class="nextup${dd <= 3 ? ' is-soon' : ''}">
          ${cover(nxEv, 'nu-bg')}
          <div class="nu-in">
            <span class="kicker">Next up · ${esc(nxEv.sport)}${nx.person ? ` · ${esc(personOf(u, nx).name.split(' ')[0])}` : ''}</span>
            <h2><a class="nu-link" href="${entUrl(nx)}">${esc(nxEv.name)}</a></h2>
            <p class="nu-meta">${ICN.cal}${esc(nxEv.dateL)}${nxEv.timeL ? ` · ${esc(nxEv.timeL)}` : ''}</p>
            <p class="nu-meta">${ICN.pin}${esc(nxEv.venue)}</p>
            <span class="nu-count">${esc(countdown(nxEv.date))}</span>
          </div>
          <div class="nu-pass"><span>${esc(passW(nx))}</span><b>${esc(nx.pass)}</b><em>${esc(nx.team || nx.cat)}</em>
            <a class="btn btn-primary nu-show" href="${entUrl(nx, '&pass=1')}">${ICN.expand}Show pass</a>
            <span class="nu-go" aria-hidden="true">Details ${ICN.arrow}</span></div>
        </article>` : `
        <div class="empty-acc"><h2>No upcoming events yet</h2><p>When you register, your BIB or entry pass, kit collection and the day’s timings show up here.</p><a class="btn btn-primary" href="index.html#events">Find an event ${ICN.arrow}</a></div>`}
        ${actions.length ? `<h2 class="acc-h acc-h-todo" id="todoH">Things to do <i>${actions.length}</i></h2><ul class="acc-actions" aria-labelledby="todoH">${actions.map((a) => `<li><a class="act act-${a.kind}" href="${a.href}">${ACT_ICON[a.kind] || ICN.alert}<span><b>${esc(a.b)}</b>${esc(a.t)}</span>${ICN.arrow}</a></li>`).join('')}</ul>` : ''}
        ${up.length > (dayMode || nx ? 1 : 0) ? groups.map(([pid, label]) => {
          const list = up.filter((r) => pid === undefined || (r.person || null) === pid);
          return list.length ? `<h2 class="acc-h">${label ? (pid === null ? 'Your entries' : `${esc(label)}’s entries`) : 'All your upcoming events'}</h2><div class="ent-cards">${list.map(entCard).join('')}</div>` : '';
        }).join('') : ''}
        ${feed.length ? `<h2 class="acc-h">Updates from Siete</h2><ul class="feed">${feed.map(([d, t, n, r]) => `<li><time>${esc(d)}</time><span><a href="${entUrl(r)}">${esc(n)}</a>${esc(t)}</span></li>`).join('')}</ul>` : ''}
      </section>

      <section class="acc-panel" id="past" aria-label="Past events" hidden>
        ${past.length ? `<div class="past-list">${past.map((r) => pastRow(r)).join('')}</div>` : `<div class="empty-acc"><h2>Nothing here yet</h2><p>Your results and certificates appear here after each event.</p></div>`}
        <p class="acc-note">Looking for an older event? <a href="results.html">Search all results</a>. Certificates can also be downloaded <a href="certificates.html">without logging in</a>.</p>
      </section>

      <section class="acc-panel" id="payments" aria-labelledby="payH" hidden>${paymentsHtml(regs)}</section>

      <section class="acc-panel" id="profile" aria-labelledby="profH" hidden>${profileHtml()}</section>
    </div></div>`;

    // tabs
    const tabs = $$('.acc-tabs a', app);
    let viaHash = false; // true once we moved between screens inside this page (so Back can just go back)
    const go = (focusSub) => {
      const h = (location.hash || '#upcoming').slice(1);
      const id = ['upcoming', 'past', 'payments', 'profile'].includes(h) ? h : 'upcoming';
      $$('.acc-panel', app).forEach((p) => { p.hidden = p.id !== id; });
      tabs.forEach((t) => { if (t.dataset.tab === id) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
      // profile and payments live under the profile picture: their own screen, not a tab
      const sub = id === 'profile' || id === 'payments';
      app.classList.toggle('on-sub', sub);
      $$('.nav-end .login.is-in, .tabbar a[href="me.html"]').forEach((nl) => { if (sub) nl.removeAttribute('aria-current'); else nl.setAttribute('aria-current', 'page'); });
      const title = id === 'profile' ? 'Profile' : 'Payments';
      const as = $('.acc-sub', app); as.hidden = !sub; if (sub) $('#subH').textContent = title;
      document.title = (sub ? title : 'My events') + ': Siete Athletic Hub';
      if (sub && focusSub) $('#subH').focus({ preventScroll: true });
    };
    go(false);
    addEventListener('hashchange', () => { viaHash = true; go(true); scrollTo({ top: 0 }); });
    $$('.back-l', app).forEach((a) => a.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (viaHash) { history.back(); return; }
      history.replaceState(null, '', 'me.html'); go(false); scrollTo({ top: 0 }); const t = $('.acc-tabs a', app); if (t) t.focus({ preventScroll: true });
    }));
    addEventListener('popstate', () => go(false));
    tabs.forEach((t) => t.addEventListener('click', (ev) => { ev.preventDefault(); history.replaceState(null, '', t.getAttribute('href')); go(); }));
    $$('.acc-actions a[href="#profile"]', app).forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); history.pushState(null, '', '#profile'); viaHash = true; go(false); scrollTo({ top: 0 }); $('#pEc').focus(); }));
    const ds = $('#dayShow', app); if (ds) ds.addEventListener('click', (e) => { e.preventDefault(); location.href = ds.getAttribute('href'); });

    // install the app (Android prompt / iPhone steps), after the things to do
    if (!dayMode) S.installCard($('#upcoming .acc-actions', app) || $('#upcoming .nextup, #upcoming .empty-acc', app), 'afterend');
    bindProfile();
  }

  // the day before and the day: the dashboard leads with the pass and the next step
  function dayBoard(r, ev, dd) {
    const scan = desk.get(r.ev, r.pass);
    const steps = ev.dayMode || {};
    let [t, d] = steps[dd] || (dd === 0 ? [`Today: ${ev.timeL || ev.name}`, `At ${ev.venue}. Show your ${passW(r)} at the ${ev.passUse || 'desk'}.`] : [`Tomorrow: ${ev.timeL || ev.name}`, `At ${ev.venue}. Keep this pass ready for the ${ev.passUse || 'desk'}.`]);
    if (scan && dd === 1) { t = `${ev.passUse === 'kit collection' ? 'Kit collected' : 'Checked in'}. See you tomorrow`; d = `Done at ${hm(scan.at)}, desk ${scan.desk}. ${(steps[0] || [])[0] || ''}.`.replace('..', '.'); }
    return `<section class="dayboard" aria-labelledby="dayT">
      <div class="db-in">
        <span class="kicker">${dd === 0 ? 'Today' : '1 day to go'} · ${esc(ev.name)}</span>
        <h2 id="dayT">${esc(t)}</h2>
        <p>${esc(d)}</p>
        <div class="db-acts"><a class="btn btn-primary btn-lg" id="dayShow" href="${entUrl(r, '&pass=1')}">${ICN.expand}Show my ${esc(passW(r))} ${esc(r.pass)}</a>
        <a class="btn btn-ghost" href="${mapUrl(ev)}" target="_blank" rel="noopener">${ICN.pin}Directions</a><a class="btn btn-ghost" href="${entUrl(r)}">Timings and what to bring</a></div>
      </div>
      <div class="db-qr" aria-hidden="true">${qrSvg(token(r.ev, r.pass))}<b>${esc(r.pass)} · ${checkCode(r.ev, r.pass)}</b></div>
    </section>`;
  }

  function paymentsHtml(regs) {
    const rows = [];
    regs.slice().sort((a, b) => b.paid.localeCompare(a.paid)).forEach((r) => {
      const ev = evOf(r); const ps = payState(r); const per = personOf(u, r);
      rows.push(`<tr><td><b>${esc(ev.name)}</b><span>${esc(r.cat)}${per ? ` · ${esc(per.name)}` : ''}</span></td><td data-l="Paid on">${shortDate(r.paid.slice(0, 10))}</td><td class="num" data-l="Amount">${r.amount ? inr(r.amount) : '–'}</td><td data-l="Status">${chip([ps[0] === 'ok' ? 'ok' : ps[0], ps[1]])}</td><td class="mono" data-l="UPI ref">${esc(r.utr || (r.status === 'pending' ? 'Awaiting bank' : r.payId))}</td><td>${r.amount && r.status !== 'pending' ? `<a class="linkish" href="invoice.html?r=${encodeURIComponent(r.id)}" target="_blank" rel="noopener" aria-label="Tax invoice for ${esc(ev.name)}">${ICN.dl}Invoice</a>` : ''}</td></tr>`);
      const rf = refundOf(r);
      if (rf.status) rows.push(`<tr class="is-refund"><td><b>Refund: ${esc(ev.name)}</b><span>${ev.status === 'cancelled' ? 'Event cancelled by Siete' : 'Postponed, refund on request'}</span></td><td data-l="Started">${rf.started ? shortDate(rf.started) : '–'}</td><td class="num" data-l="Amount">${inr(-(rf.amount || r.amount))}</td><td data-l="Status">${chip([rf.status === 'done' ? 'ok' : 'warn', rf.status === 'done' ? 'Refunded' : rf.status === 'requested' ? 'Requested' : 'Refund pending'])}</td><td class="mono" data-l="Expected">${rf.by ? 'By ' + shortDate(rf.by) : ''}</td><td></td></tr>`);
    });
    // Indian financial year totals (April to March)
    const fy = (iso) => { const d = new Date(iso); const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1; return `${y}–${String(y + 1).slice(-2)}`; };
    const cur = fy(now().toISOString());
    const paidFy = regs.filter((r) => r.amount && r.status !== 'pending' && fy(r.paid) === cur).reduce((a, r) => a + r.amount, 0);
    const refFy = regs.filter((r) => refundOf(r).status && fy(r.paid) === cur).reduce((a, r) => a + (refundOf(r).amount || r.amount), 0);
    return `<div class="sub-head"><h2 id="payH" class="sr-only">Payments</h2><p>Every entry you’ve paid for, with a GST tax invoice.</p></div>
      <dl class="pay-sum"><div><dt>Paid in FY ${cur}</dt><dd>${inr(paidFy)}</dd></div><div><dt>Refunds</dt><dd>${inr(refFy)}</dd></div><div><dt>Net</dt><dd>${inr(paidFy - refFy)}</dd></div></dl>
      <div class="tbl-wrap"><table class="pay-tbl pay-tbl-6"><thead><tr><th scope="col">Event</th><th scope="col">Date</th><th scope="col">Amount</th><th scope="col">Status</th><th scope="col">UPI ref (UTR)</th><th scope="col"><span class="sr-only">Invoice</span></th></tr></thead>
      <tbody>${rows.join('')}</tbody></table></div>
      <p class="acc-note">Prices include 18% GST. Refunds are only issued if Siete cancels or moves an event, within 7 working days to the UPI account you paid from. <a href="refunds.html">Refund policy</a>.</p>`;
  }

  function profileHtml() {
    const pr = u.prefs || { wa: true, community: false, push: false };
    const people = u.people || [];
    const pushOk = 'Notification' in window;
    return `<div class="sub-head"><h2 id="profH" class="sr-only">Profile</h2><p>Used on your passes and certificates.</p></div>
        <form class="prof" id="prof" novalidate>
          <fieldset><legend>About you</legend><p class="hint">Your name prints on BIBs and certificates exactly as written here.</p>
            <div class="two"><div class="field"><label for="pName">Full name</label><input id="pName" autocomplete="name" aria-describedby="pNameErr"><p class="f-err" id="pNameErr" hidden>Enter your full name.</p></div>
            <div class="field"><label for="pEmail">Email</label><input id="pEmail" type="email" autocomplete="email" aria-describedby="pEmailErr"><p class="f-err" id="pEmailErr" hidden>Enter an email address, like name@example.com.</p></div></div>
            ${S.dobField('pDob', (u.profile || {}).dob)}
            <div class="two">${S.genderField('pGender', (u.profile || {}).gender)}
            <div class="field"><label for="pTee">Usual T-shirt size</label><select id="pTee"><option value="">Select</option>${TEES.map((s) => `<option>${s}</option>`).join('')}</select></div></div>
            <div class="field"><label for="pCity">City</label><input id="pCity" autocomplete="address-level2"></div>
          </fieldset>
          <fieldset><legend>Emergency contact</legend><p class="hint">Needed before you pay for an event. Only used by Siete’s medical team on event days, and deleted 30 days after each event.</p>
            <div class="two"><div class="field"><label for="pEc">Name</label><input id="pEc" autocomplete="off"></div>
            <div class="field"><label for="pEcMob">Mobile</label><div class="ph"><span aria-hidden="true">+91</span><input id="pEcMob" type="tel" inputmode="numeric" maxlength="16" aria-describedby="pEcErr"></div><p class="f-err" id="pEcErr" hidden>${S.MOB_ERR}</p></div></div>
          </fieldset>
          <fieldset><legend>Family and friends</legend><p class="hint">People you register from this account. Their passes, receipts and certificates come to you.</p>
            ${people.length ? `<ul class="people">${people.map((p) => { const a = ageAt(p.dob); return `<li><span class="av" aria-hidden="true">${esc(initials(p.name))}</span><span><b>${esc(p.name)}</b>${esc(p.rel || '')}${a != null ? ` · ${a} years` : ''}${a != null && a < 18 ? ' · you give guardian consent for each event' : ''}</span><button type="button" class="linkish" data-rmp="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">Remove</button></li>`; }).join('')}</ul>` : '<p class="hint">Nobody yet. On any event page, choose “Someone else” under “Who’s taking part?”.</p>'}
          </fieldset>
          <fieldset><legend>Messages</legend>
            <label class="pref"><input type="checkbox" checked disabled><span><b>Event messages by SMS</b>Your pass, receipt, fixtures, venue and time changes. Always on while you have an entry.</span></label>
            <label class="pref"><input type="checkbox" id="prWa"${pr.wa ? ' checked' : ''}><span><b>The same messages on WhatsApp</b>From Siete’s verified business number. Untick to withdraw consent at any time.</span></label>
            <label class="pref"><input type="checkbox" id="prCom"${pr.community ? ' checked' : ''}><span><b>Siete WhatsApp community</b>New events and club news. Optional, and separate from event messages.</span></label>
            ${pushOk ? `<div class="pref"><span class="pref-ico" aria-hidden="true">${ICN.phone}</span><span><b>Alerts on this phone</b>Event-day reminders and venue changes. <span id="pushSt">${Notification.permission === 'granted' ? 'On.' : Notification.permission === 'denied' ? 'Blocked in your browser settings.' : 'Off.'}</span></span>${Notification.permission === 'default' ? '<button type="button" class="btn btn-line btn-sm" id="pushOn">Turn on</button>' : ''}</div>` : ''}
          </fieldset>
          <fieldset><legend>Mobile number for log in</legend>
            <p class="login-row">${ICN.phone}<span><b>${prettyMob(u.mob)}</b>You log in with a code sent to this number. To change it, call or WhatsApp Siete.</span></p>
          </fieldset>
          <div class="prof-acts"><button class="btn btn-primary" type="submit">Save changes</button><button class="btn btn-line" type="button" id="logout">Log out</button></div>
          <fieldset class="your-data"><legend>Your data</legend><p class="hint">Under India’s Digital Personal Data Protection Act you can get a copy of your data or ask us to delete it.</p>
            <div class="yd-acts"><button type="button" class="btn btn-line" id="dlData">${ICN.dl}Download my data</button><button type="button" class="btn btn-line btn-danger-line" id="delAcct">Delete my account</button></div>
            <p class="hint">Results stay in public results lists under your name. Entries for upcoming events are kept until the event is over. <a href="privacy.html">Privacy policy</a>.</p>
          </fieldset>
        </form>`;
  }

  function bindProfile() {
    const p = u.profile || {};
    [['pName', 'name'], ['pEmail', 'email'], ['pTee', 'tee'], ['pCity', 'city'], ['pEc', 'ecName'], ['pEcMob', 'ecMob']].forEach(([id, k]) => { if (p[k]) $('#' + id).value = p[k]; });
    $('#prof').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const v = (id) => $('#' + id).value.trim();
      const bad = (id, errId, on) => { $('#' + errId).hidden = !on; const el = $('#' + id); (el.closest('.ph') || el).classList.toggle('err', on); if (on) { el.setAttribute('aria-invalid', 'true'); el.focus(); } else el.removeAttribute('aria-invalid'); return on; };
      if (bad('pName', 'pNameErr', v('pName').length < 2)) return;
      if (bad('pEmail', 'pEmailErr', !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('pEmail')))) return;
      const dob = S.dobRead('pDob');
      $('#pDobErr').hidden = dob !== null; if (dob === null) { $('#pDobD').focus(); return; }
      if (bad('pEcMob', 'pEcErr', !!v('pEcMob') && !/^[6-9]\d{9}$/.test(v('pEcMob')))) return;
      u = acct.update((x) => {
        x.profile = { ...(x.profile || {}), name: v('pName'), email: v('pEmail'), dob, gender: v('pGender'), tee: v('pTee'), city: v('pCity'), ecName: v('pEc'), ecMob: v('pEcMob') };
        x.prefs = { ...(x.prefs || {}), wa: $('#prWa').checked, community: $('#prCom').checked };
        // your upcoming passes take the new name until BIBs are printed; finished events keep the name they were run under
        x.regs.forEach((r) => { if (!r.person && !isPast(r) && daysLeft(evOf(r).nameBy) >= 0) r.holder = v('pName'); });
      });
      toast('Saved. Upcoming passes use your new details.');
      $$('.acct-btn .av, .acct-menu .av').forEach((av) => { av.textContent = initials(u.profile.name); }); const amb = $('.acct-menu .am-head b'); if (amb) amb.textContent = u.profile.name;
    });
    $('#logout').addEventListener('click', () => { acct.logout(); location.href = 'index.html'; });
    const po = $('#pushOn'); if (po) po.addEventListener('click', async () => { const r = await Notification.requestPermission(); $('#pushSt').textContent = r === 'granted' ? 'On.' : 'Not turned on.'; po.remove(); u = acct.update((x) => { x.prefs = { ...(x.prefs || {}), push: r === 'granted' }; }); });
    $$('[data-rmp]', app).forEach((b) => b.addEventListener('click', async () => {
      const per = (u.people || []).find((x) => x.id === b.dataset.rmp); if (!per) return;
      if (u.regs.some((r) => r.person === per.id && !isPast(r))) { S.sheet(`${esc(per.name)} has an entry`, `<p class="sheet-p">${esc(per.name)} is registered for an upcoming event, so they stay on your account until it’s over.</p>`); return; }
      if (await S.sheet(`Remove ${esc(per.name)}?`, '<p class="sheet-p">Their past results and certificates stay available.</p>', { confirm: 'Remove', danger: true })) { u = acct.update((x) => { x.people = x.people.filter((y) => y.id !== per.id); }); renderHome(); location.hash = '#profile'; }
    }));
    $('#dlData').addEventListener('click', () => {
      const data = { exported: new Date().toISOString(), account: { mobile: u.mob, created: u.created }, profile: u.profile, people: u.people || [], messages: u.prefs || {}, entries: u.regs.map(({ players, ...r }) => ({ ...r, players: players ? players.length : undefined })) };
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = 'siete-my-data.json';
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('Your data is downloading as a file.');
    });
    $('#delAcct').addEventListener('click', async () => {
      const upN = u.regs.filter((r) => !isPast(r) && evOf(r).status !== 'cancelled').length;
      const yes = await S.sheet('Delete your account?', `<p class="sheet-p">This deletes your profile, emergency contact and family members. ${upN ? `You have ${upN} upcoming entr${upN > 1 ? 'ies' : 'y'}: those are kept until each event is over, then deleted. ` : ''}Tax invoices are kept for 8 years, as the law requires. Results stay in public results lists.</p>`, { confirm: 'Delete my account', danger: true });
      if (!yes) return;
      const d = acct.load(); delete d.users[u.mob]; d.cur = null; acct.save(d);
      location.href = 'index.html';
    });
  }

  function entCard(r) {
    const ev = evOf(r); const per = personOf(u, r);
    const cancelled = ev.status === 'cancelled';
    return `<a class="ent-card${cancelled ? ' is-cancelled' : ''}" href="${entUrl(r)}">
      <div class="ec-img">${cover(ev.thumb ? { ...ev, img: ev.thumb, pos: null } : ev)}<span class="ec-count">${esc(cancelled ? 'Cancelled' : countdown(ev.date))}</span></div>
      <div class="ec-body"><span class="sport">${esc(ev.sport)}${per ? ` · For ${esc(per.name.split(' ')[0])}` : ''}</span><h3>${esc(ev.name)}</h3>
      <p>${esc(ev.dateL)}<br>${esc(ev.venue)}</p>
      <dl><div><dt>${esc(passW(r))}</dt><dd>${esc(r.pass || '–')}</dd></div><div><dt>${r.team ? 'Team' : 'Category'}</dt><dd>${esc(r.team || r.cat)}</dd></div></dl>
      ${chip(statusOf(r))}</div></a>`;
  }
  function pastRow(r) {
    const ev = evOf(r);
    const cq = certQ(u, r); const per = personOf(u, r);
    return `<article class="past-row">
      <div class="pr-img">${cover(ev)}</div>
      <div class="pr-main"><span class="sport">${esc(ev.sport)} · ${esc(shortDate(ev.date))}${per ? ` · ${esc(per.name)}` : ''}</span><h3>${esc(ev.name)}</h3><p>${esc(r.cat)} · ${esc(passW(r))} ${esc(r.pass)} · ${esc(ev.venue)}</p></div>
      ${r.result ? `<dl class="pr-res"><div><dt>Time</dt><dd>${esc(r.result.time)}</dd></div><div><dt>Overall</dt><dd>${esc(r.result.pos)}</dd></div><div><dt>Category</dt><dd>${esc(r.result.cat)}</dd></div></dl>` : `<p class="pr-res">${chip(['muted', 'Results within 48 hours'])}</p>`}
      <div class="pr-acts">${r.result ? `<a class="btn btn-primary" href="certificate.html?download=1&${cq}" target="_blank" rel="noopener">${ICN.dl}Certificate</a>` : ''}<a class="btn btn-line" href="${ev.page}">Full results</a></div>
    </article>`;
  }

  /* ---------- one entry ---------- */
  function renderEntry(id, pid) {
    const r = u.regs.find((x) => x.ev === id && (x.person || null) === (pid || null));
    if (!r) {
      app.innerHTML = `<section class="acc-hero"><div class="wrap"><a class="back" href="me.html">${ICN.back}My events</a><h1 class="display">Entry not found</h1><p class="sub">This event isn’t on your account. If you registered with another mobile number, log in with that one.</p></div></section>`;
      return;
    }
    const ev = evOf(r);
    const past = isPast(r);
    const per = personOf(u, r);
    const name = r.holder || (per && per.name) || (u.profile && u.profile.name) || 'Participant';
    const PW = passW(r);
    const pending = r.status === 'pending';
    const cancelled = ev.status === 'cancelled';
    const refunding = !!(r.refund && r.refund.status);
    const showPass = !pending && !cancelled && !refunding && r.pass;
    document.title = `${ev.name}: ${per ? per.name.split(' ')[0] + '’s' : 'your'} ${PW}, Siete Athletic Hub`;
    const players = r.players || [];
    const inN = players.filter((p) => p.st === 'in').length;
    const teeOpen = ev.teeBy && dayDiff(ev.teeBy) >= 0;
    const nameOpen = !ev.nameBy || dayDiff(ev.nameBy) >= 0;
    const st = statusOf(r);
    const idn = identity(u, r);
    const scan = r.pass && desk.get(r.ev, r.pass);
    const use = ev.passUse || (r.team ? 'check-in' : 'kit collection');
    const wv = players.filter((p) => p.st === 'in' && (p.waiver || p.you)).length;

    // banners: arrival, payment pending, postponed, cancelled
    let banner = '';
    if (pending) banner = `<div class="banner banner-warn" role="status">${ICN.alert}<div><b>Payment pending</b>Your bank hasn’t confirmed the ${inr(r.amount)} payment yet. If money left your account, it confirms within 30 minutes. If not, it comes back within 5 working days. <div class="bn-acts"><button type="button" class="btn btn-primary" id="retryPay">Retry payment</button><a class="btn btn-line" href="https://wa.me/917022721013?text=${encodeURIComponent(`Hi Siete, my payment for ${ev.name} shows pending (${r.payId}).`)}" target="_blank" rel="noopener">Ask Siete</a></div></div></div>`;
    else if (cancelled) { const rf = refundOf(r); banner = `<div class="banner banner-bad" role="status">${ICN.alert}<div><b>Siete has cancelled this event</b>${esc(ev.reason || '')} Your full refund of ${inr(rf.amount || r.amount)} started on ${dayMon(rf.started)} and reaches the UPI account you paid from by ${dayMon(rf.by)}. Nothing to do. <div class="bn-acts"><a class="btn btn-line" href="me.html#payments">See refund status</a></div></div></div>`; }
    else if (ev.status === 'postponed' && !past) banner = r.refund && r.refund.status
      ? `<div class="banner banner-warn" role="status">${ICN.clock}<div><b>Refund requested</b>We’ve asked for your ${inr(r.amount)} refund. It reaches your UPI account within 7 working days, and this entry closes then.</div></div>`
      : `<div class="banner banner-warn" role="status">${ICN.cal}<div><b>Moved to ${esc(ev.dateL)}</b>It was on ${esc(ev.origDateL)}. ${esc(ev.reason || '')} Your entry and ${esc(PW)} carry over: nothing to do. Can’t make the new date? You can ask for a full refund until ${dayMon(ev.refundBy)}.<div class="bn-acts"><button type="button" class="btn btn-line" id="askRefund">I can’t make it: refund me</button></div></div></div>`;
    else if (q.has('new')) banner = `<div class="banner-ok" role="status">${ICN.check}<div><b>${r.amount ? 'Payment received. ' : ''}${per ? `${esc(per.name.split(' ')[0])} is in.` : 'You’re in.'}</b>${r.captain === false ? `You’ve joined ${esc(r.team)}. ` : ''}${per ? 'Their' : 'Your'} ${esc(PW)} number is ${esc(r.pass)}. A copy is on its way by SMS${r.wa ? ', WhatsApp' : ''} and email${r.amount ? ', with your tax invoice' : ''}.${r.team && r.captain ? ' Next: add your players below.' : ''}</div></div>`;
    const bannerHtml = banner ? `<div class="ent-top">${banner}</div>` : '';

    const todoHtml = (ev.todo || []).filter((td) => !(td.from && dayDiff(td.from) > 0)).map((td) => {
      const doneT = (r.done || []).includes(td.k);
      return `<section class="ent-sec todo-sec${doneT ? ' is-done' : ''}" id="todo-${td.k}" aria-labelledby="todoH-${td.k}"><h2 id="todoH-${td.k}">${esc(td.t)}</h2><p>${esc(td.d)}${td.by ? ` Due by ${dayMon(td.by)}.` : ''}</p>
        ${doneT ? `<p class="todo-done">${ICN.check}${td.kind === 'warn' ? 'Uploaded. Siete’s medical team checks it before the weigh-in.' : 'Noted.'}</p>` : td.kind === 'warn' ? `<label class="btn btn-line upl">${ICN.dl}Upload a photo or PDF<input type="file" accept="image/*,application/pdf" data-todo="${td.k}" hidden></label>` : `<button type="button" class="btn btn-line" data-todo="${td.k}">Got it</button>`}</section>`;
    }).join('');

    const mainHtml = `
      <div class="ent-main">
        ${past ? pastBlock(r, ev) : ''}
        ${!past && !cancelled ? todoHtml : ''}
        ${r.team && !cancelled ? teamBlock(r, ev, inN) : ''}
        ${!past && !cancelled && ev.day && ev.day.length ? `<section class="ent-sec" aria-labelledby="dayH"><h2 id="dayH">${per ? `${esc(per.name.split(' ')[0])}’s day` : 'Your day'}</h2><ol class="tl">${ev.day.map(([w, t, d]) => `<li><time>${esc(w)}</time><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ol></section>` : ''}
        ${!past && !cancelled && ev.bring && ev.bring.length ? `<section class="ent-sec" aria-labelledby="bringH"><h2 id="bringH">What to bring</h2><ul class="checks">${ev.bring.map((b) => `<li>${ICN.check}${esc(b)}</li>`).join('')}${idn.minor ? `<li>${ICN.check}A parent or guardian at check-in</li>` : ''}</ul></section>` : ''}
        ${!past && !cancelled && ev.updates && ev.updates.length ? `<section class="ent-sec" aria-labelledby="updH"><h2 id="updH">Updates from Siete</h2><ul class="feed">${ev.updates.map(([d, t]) => `<li><time>${esc(d)}</time><span>${esc(t)}</span></li>`).join('')}</ul></section>` : ''}
        ${cancelled ? '' : `<section class="ent-sec" aria-labelledby="venH"><h2 id="venH">Venue</h2><div class="venue"><p>${ICN.pin}<span><b>${esc(ev.venue)}</b>Parking is limited; ride-shares can drop at the gate.</span></p><a class="btn btn-line" href="${mapUrl(ev)}" target="_blank" rel="noopener">Get directions</a></div></section>`}
      </div>
`;
    const teamLine = r.captain && ev.team ? `<p class="pass-team">${inN}/${ev.max} confirmed · waivers ${wv}/${inN}</p>` : '';
    const passHtml = showPass ? `
        <div class="pass" id="pass">
          <div class="pass-top"><img src="assets/lockup-notag-teal.png" alt="Siete Athletic Hub" width="600" height="155"><span>${esc(ev.sport)}</span></div>
          <p class="pass-ev">${esc(ev.name)}</p>
          <div class="pass-mid"><div><p class="pass-lbl">${esc(PW)}</p>
          <p class="pass-no${String(r.pass).length > 5 ? ' is-long' : ''}">${esc(r.pass)}</p>
          <p class="pass-name">${esc(r.captain === false || !r.team ? name : r.team)}</p>
          <p class="pass-id">${[idn.g && idn.band ? `${idn.g} ${idn.band}` : '', `Mobile ••${idn.mob4}`].filter(Boolean).join(' · ')}</p></div>
          <div class="pass-qr" aria-hidden="true">${qrSvg(token(r.ev, r.pass))}</div></div>
          <p class="pass-check">Check code <b>${esc(r.pass)} · ${checkCode(r.ev, r.pass)}</b></p>
          ${teamLine}
          <dl><div><dt>Category</dt><dd>${esc(r.cat)}</dd></div>${r.tee ? `<div><dt>T-shirt</dt><dd>${esc(r.tee)}</dd></div>` : ''}<div><dt>${r.team ? (r.captain === false ? 'Team' : 'Captain') : 'Date'}</dt><dd>${esc(r.team ? (r.captain === false ? r.team : name) : shortDate(ev.date))}</dd></div></dl>
          <p class="pass-foot">${past ? 'Event finished' : scan ? `${ICN.check}<b>${use === 'kit collection' ? 'Kit collected' : 'Checked in'} ${dayMon(scan.at)}, ${hm(scan.at)}</b> · desk ${esc(scan.desk)}` : `Show this at ${esc(use)}. A screenshot works as a backup. One ${use === 'kit collection' ? 'collection' : 'check-in'} per pass.`}</p>
        </div>
        <div class="pass-acts">
          ${past ? '' : `<button class="btn btn-primary" type="button" id="fullPass">${ICN.expand}Show at the desk</button>`}
          <button class="btn btn-line" type="button" id="dlPass">${ICN.dl}Download</button>
          ${past ? '' : `<button class="btn btn-line" type="button" id="addCal">${ICN.cal}Calendar</button>`}
          <a class="linkish pa-link" href="${ev.page}">Event page, rules and FAQ</a>
        </div>` : `<div class="pass pass-empty"><p class="pass-ev">${esc(ev.name)}</p><p>${pending ? `Your ${esc(PW)} appears here once the payment confirms.` : `This entry is closed. No ${esc(PW)} is needed.`}</p></div>`;

    app.innerHTML = `
    <section class="ent-hero${cancelled ? ' is-cancelled' : ''}">
      ${cover(ev, 'eh-bg')}
      <div class="wrap">
        <a class="back" href="me.html${past ? '#past' : ''}">${ICN.back}My events</a>
        <span class="kicker">${esc(ev.sport)}${r.team ? (r.captain === false ? ' · Player' : ' · Team captain') : ''}${per ? ` · ${esc(per.name)}` : ''}</span>
        <h1 class="display">${esc(ev.name)}</h1>
        <ul class="eh-meta"><li>${ICN.cal}${ev.status === 'postponed' ? `<s>${esc(ev.origDateL)}</s>&nbsp;` : ''}${esc(ev.dateL)}</li>${ev.timeL ? `<li>${ICN.clock}${esc(ev.timeL)}</li>` : ''}<li>${ICN.pin}<a href="${mapUrl(ev)}" target="_blank" rel="noopener">${esc(ev.venue)}</a></li></ul>
        <div class="eh-chips">${chip(st)}${past || cancelled ? '' : `<span class="st st-dark">${esc(countdown(ev.date))}</span>`}</div>
      </div>
    </section>
    <div class="acc-body on-light"><div class="wrap ent-grid${past ? ' is-past' : ''}${bannerHtml ? ' has-top' : ''}">
      ${bannerHtml}
      ${past ? mainHtml : ''}
      <section class="ent-pass" aria-label="${per ? esc(per.name.split(' ')[0]) + '’s' : 'Your'} ${esc(PW)}">${passHtml}</section>
      ${past ? '' : mainHtml}
      <aside class="ent-side" aria-label="Entry details and help">
        <section class="side-box" aria-labelledby="entH"><h2 id="entH">${per ? 'Entry details' : 'Your entry'}</h2>
          <dl class="kv"><div><dt>Category</dt><dd>${esc(r.cat)}</dd></div>
          <div><dt>Name on ${esc(PW)}</dt><dd><span id="nameV">${esc(name)}</span>${past || cancelled ? '' : nameOpen ? ` <button type="button" class="linkish" id="nameEd" aria-label="Change the name on the ${esc(PW)}">Change</button><small>Until ${shortDate(ev.nameBy)}, when ${esc(PW)}s are printed</small>` : `<small>${esc(PW)}s are printed. <a href="https://wa.me/917022721013?text=${encodeURIComponent(`Hi Siete, please correct the name on ${PW} ${r.pass} (${ev.name}) to: `)}" target="_blank" rel="noopener">Request a correction</a></small>`}</dd></div>
          ${r.tee ? `<div><dt>T-shirt size</dt><dd>${teeOpen && !past && !cancelled ? `<span class="tee-edit"><select id="teeSel" aria-label="T-shirt size">${TEES.map((s) => `<option${s === r.tee ? ' selected' : ''}>${s}</option>`).join('')}</select><button type="button" class="linkish" id="teeSave">Save</button></span><small>Change until ${shortDate(ev.teeBy)}</small>` : esc(r.tee)}</dd></div>` : ''}
          ${r.guardian ? `<div><dt>Guardian consent</dt><dd>${esc(r.guardian.by)}, ${shortDate(r.guardian.at)}</dd></div>` : ''}
          <div><dt>Payment</dt><dd>${r.amount ? `${inr(r.amount)} · ${chip(payState(r))}` : 'Paid by your captain'}</dd></div>
          ${r.amount && r.utr ? `<div><dt>UPI ref (UTR)</dt><dd class="mono">${esc(r.utr)}</dd></div>` : ''}</dl>
          ${r.amount && !pending ? `<a class="linkish" href="invoice.html?r=${encodeURIComponent(r.id)}" target="_blank" rel="noopener">${ICN.dl}Tax invoice</a>` : ''}
        </section>
        <section class="side-box" aria-labelledby="helpH"><h2 id="helpH">Need help?</h2>
          <p>Entries can’t be cancelled or transferred. You get a full refund if Siete cancels or moves the event. <a href="refunds.html">Refund policy</a>.</p>
          <p class="help-links"><a href="tel:+917022721013">${ICN.phone}+91 70227 21013</a><a href="https://wa.me/917022721013?text=${encodeURIComponent(`Hi Siete, about my ${ev.name} entry (${PW} ${r.pass || r.payId}):`)}" target="_blank" rel="noopener">${IC.wa}WhatsApp Siete</a></p>
        </section>
      </aside>
    </div></div>`;

    const rerender = () => { renderEntry(id, pid); };
    const addCal = $('#addCal'); if (addCal) addCal.addEventListener('click', () => ics(r));
    const dl = $('#dlPass'); if (dl) dl.addEventListener('click', () => printPass());
    const fp = $('#fullPass');
    if (fp) { fp.addEventListener('click', fullPass); const pc = $('#pass'); pc.classList.add('tappable'); pc.setAttribute('role', 'button'); pc.tabIndex = 0; pc.setAttribute('aria-label', `Show ${PW} ${r.pass} full screen`); pc.addEventListener('click', fullPass); pc.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fullPass(); } }); }
    if (q.has('new') && showPass) {
      S.installCard($('.banner-ok', app), 'afterend', { title: 'Save your pass to your home screen', text: 'Opens offline at the venue once you’ve viewed it.' });
      buzz(20);
      // ask for alerts only after the first registration, never on first visit
      if (q.has('first') && 'Notification' in window && Notification.permission === 'default') {
        const c = document.createElement('div'); c.className = 'push-card';
        c.innerHTML = `<div><b>Get event-day alerts on this phone?</b><span>Reporting time, venue changes and your result. No marketing.</span></div><button type="button" class="btn btn-primary" id="pushYes">Turn on</button><button type="button" class="btn btn-line" id="pushNo">Not now</button>`;
        ($('.install-card', app) || $('.banner-ok', app)).after(c);
        $('#pushYes').addEventListener('click', async () => { const res = await Notification.requestPermission(); u = acct.update((x) => { x.prefs = { ...(x.prefs || {}), push: res === 'granted' }; }); c.remove(); toast(res === 'granted' ? 'Alerts are on.' : 'Alerts stay off. You can change this in your profile.'); });
        $('#pushNo').addEventListener('click', () => c.remove());
      }
    }
    if (q.get('pass') === '1' && fp) { history.replaceState(null, '', entUrl(r)); fullPass(); }
    const ts = $('#teeSave'); if (ts) ts.addEventListener('click', () => { const v = $('#teeSel').value; u = acct.update((x) => { x.regs.find((y) => y.id === r.id).tee = v; }); toast(`T-shirt size changed to ${v}.`); });
    const ne = $('#nameEd');
    if (ne) ne.addEventListener('click', () => {
      const dd = ne.closest('dd');
      dd.innerHTML = `<form class="name-edit" id="nameF"><label class="sr-only" for="nameIn">Name on the ${esc(PW)}</label><input id="nameIn" value="${esc(name)}" autocomplete="off" maxlength="40"><button class="btn btn-primary btn-sm" type="submit">Save</button><button class="linkish" type="button" id="nameX">Cancel</button><p class="hint">Exactly as it should print. Max 40 characters.</p></form>`;
      const inp = $('#nameIn'); inp.focus(); inp.select();
      $('#nameX').addEventListener('click', rerender);
      $('#nameF').addEventListener('submit', (e) => { e.preventDefault(); const v = inp.value.trim().replace(/\s+/g, ' '); if (v.length < 2) { inp.setAttribute('aria-invalid', 'true'); return; } u = acct.update((x) => { x.regs.find((y) => y.id === r.id).holder = v; }); toast(`The ${PW} and certificate now say ${v}.`); rerender(); });
    });
    const rp = $('#retryPay');
    if (rp) rp.addEventListener('click', () => {
      rp.disabled = true; rp.textContent = 'Opening UPI…'; toast('Mockup: Razorpay’s UPI screen opens again. Payment succeeds in this demo.');
      setTimeout(() => { u = acct.update((x) => { const y = x.regs.find((z) => z.id === r.id); delete y.status; y.pass = String(1100 + Math.floor(Math.random() * 800)); y.paid = new Date().toISOString(); y.utr = String(430000000000 + Math.floor(Math.random() * 9e9)); y.payId = 'pay_Demo' + Math.random().toString(36).slice(2, 8); }); location.href = entUrl(r, '&new=1'); }, 1400);
    });
    const ar = $('#askRefund');
    if (ar) ar.addEventListener('click', async () => {
      const yes = await S.sheet('Refund this entry?', `<p class="sheet-p">You get ${inr(r.amount)} back to the UPI account you paid from, within 7 working days. Your ${esc(PW)} stops working. This can’t be undone.</p>`, { confirm: 'Refund me', danger: true });
      if (yes) { u = acct.update((x) => { x.regs.find((y) => y.id === r.id).refund = { status: 'requested', started: now().toISOString().slice(0, 10), amount: r.amount, by: new Date(now().getTime() + 9 * 864e5).toISOString().slice(0, 10) }; }); toast('Refund requested.'); rerender(); }
    });
    $$('[data-todo]', app).forEach((b) => b.addEventListener(b.type === 'file' ? 'change' : 'click', () => { u = acct.update((x) => { const y = x.regs.find((z) => z.id === r.id); y.done = [...new Set([...(y.done || []), b.dataset.todo])]; }); toast(b.type === 'file' ? 'Uploaded.' : 'Marked as read.'); rerender(); }));
    if (r.team) bindTeam(r, ev);
    const hash = location.hash.slice(1);
    if (hash) { const t = document.getElementById(hash); if (t) setTimeout(() => t.scrollIntoView({ block: 'start', behavior: SMOOTH }), 50); }
    if (q.has('new')) history.replaceState(null, '', entUrl(r));
  }

  function pastBlock(r, ev) {
    if (!r.result) return `<section class="ent-sec"><h2>Results</h2><p>Results and certificates are published within 48 hours of the event.</p></section>`;
    const cq = certQ(u, r);
    return `<section class="ent-sec" aria-labelledby="resH"><h2 id="resH">${r.person ? 'Result' : 'Your result'}</h2>
      <dl class="res-big"><div><dt>Finish time</dt><dd>${esc(r.result.time)}</dd></div><div><dt>Overall</dt><dd>${esc(r.result.pos)}</dd></div><div><dt>Category</dt><dd>${esc(r.result.cat)}</dd></div></dl>
      <div class="cert-prev"><iframe src="certificate.html?embed=1&${cq}" title="Certificate" loading="lazy" tabindex="-1"></iframe></div>
      <div class="pr-acts"><a class="btn btn-primary" href="certificate.html?download=1&${cq}" target="_blank" rel="noopener">${ICN.dl}Download certificate</a><a class="btn btn-line" href="https://wa.me/?text=${encodeURIComponent(`I finished the ${ev.name} (${r.cat}) in ${r.result.time} with Siete Athletic Hub!`)}" target="_blank" rel="noopener">${IC.wa}Share</a></div>
    </section>`;
  }

  function ago(iso) { if (!iso) return ''; const n = -dayDiff(iso.slice(0, 10)); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`; }
  function teamBlock(r, ev, inN) {
    if (r.captain === false) return playerTeamBlock(r, ev);
    const players = r.players || [];
    const pct = Math.min(100, Math.round((inN / ev.max) * 100));
    const minPct = Math.round((ev.min / ev.max) * 100);
    const full = players.length >= ev.max;
    const dl = daysLeft(ev.rosterIso);
    const short = inN < ev.min;
    const invited = players.filter((x) => x.st !== 'in');
    const nudge = !short ? '' : dl <= 0 ? 'is-bad' : dl <= 3 ? 'is-bad' : dl <= 7 ? 'is-warn' : '';
    return `<section class="ent-sec team" id="team" aria-labelledby="teamH"><h2 id="teamH">Your squad</h2>
      <p class="team-sub">You’re the captain of <b>${esc(r.team)}</b>. Add players by mobile number. Each one gets a code by SMS, confirms, accepts the waiver and picks a T-shirt size. They get their own player pass.</p>
      ${short && nudge ? `<p class="squad-nudge ${nudge}">${ICN.alert}<span>${dl <= 0 ? `The squad deadline is today. Add ${ev.min - inN} more confirmed player${ev.min - inN > 1 ? 's' : ''} or the team can’t play.` : `${dl} day${dl > 1 ? 's' : ''} left to get ${ev.min - inN} more player${ev.min - inN > 1 ? 's' : ''} confirmed.`}</span></p>` : ''}
      <div class="squad-bar" role="img" aria-label="${inN} of ${ev.max} players confirmed, at least ${ev.min} needed"><span style="width:${pct}%"></span><i style="left:${minPct}%"></i></div>
      <p class="squad-cap"><b>${inN} of ${ev.max}</b> confirmed · at least ${ev.min} by ${esc(ev.rosterBy)}</p>
      <ul class="roster roster-cap">${players.map((p, i) => `<li><span class="av" aria-hidden="true">${esc(initials(p.name))}</span><span class="rn"><b>${esc(p.name)}${p.you ? ' (you)' : ''}</b>${p.st === 'in' && !p.you ? maskMob(p.mob) : prettyMob(p.mob)}
        <span class="r-meta">${p.st === 'in' ? `<span>${ICN.check}Waiver</span><span>T-shirt ${esc(p.tee || '–')}</span>` : `<span>${ICN.clock}Invited ${esc(ago(p.inv) || 'recently')}</span><span>Waiver and T-shirt to come</span>`}</span></span>
        ${p.st === 'in' ? '<span class="st st-ok">' + ICN.check + 'Confirmed</span>' : '<span class="st st-muted">' + ICN.clock + 'Invited</span>'}${!p.you ? `<span class="r-acts">${p.st !== 'in' ? `<button type="button" class="linkish" data-resend="${i}">Resend</button>` : ''}<button type="button" class="linkish danger" data-remove="${i}">Remove</button></span>` : '<span class="r-acts"></span>'}</li>`).join('')}</ul>
      ${invited.length ? `<div class="chase"><button type="button" class="btn btn-line" id="chaseAll">Remind ${invited.length > 1 ? `all ${invited.length} invited` : esc(invited[0].name.split(' ')[0])} by SMS</button><a class="btn btn-line" href="https://wa.me/?text=${encodeURIComponent(`Join ${r.team} for the ${ev.name} on Siete. Log in with your own mobile number and confirm: https://www.sieteathletichub.com/me.html?join=${r.ev}&c=${u.mob}`)}" target="_blank" rel="noopener">${IC.wa}Share invite on WhatsApp</a></div>` : ''}
      ${!full ? `<form class="add-player" id="addP" novalidate><h3>Add a player</h3>
        <div class="two"><div class="field"><label for="apName">Name</label><input id="apName" autocomplete="off" aria-describedby="apErr"></div>
        <div class="field"><label for="apMob">Mobile</label><div class="ph"><span aria-hidden="true">+91</span><input id="apMob" type="tel" inputmode="numeric" maxlength="16" aria-describedby="apErr"></div></div></div>
        <p class="f-err" id="apErr" hidden></p>
        <button class="btn btn-primary" type="submit">Send invite</button></form>` : `<p class="acc-note">Your squad is full (${ev.max} players). Remove someone to add a new player.</p>`}
      <p class="acc-note">Confirmed players’ numbers are hidden, even from you. Siete can reach them if needed.</p>
    </section>`;
  }
  // a player sees the captain's live roster, read-only, with numbers masked
  function playerTeamBlock(r, ev) {
    const cap = acct.load().users[r.capMob];
    const cr = cap && cap.regs.find((x) => x.ev === r.ev);
    const players = (cr && cr.players) || [];
    const inN = players.filter((p) => p.st === 'in').length;
    const pct = Math.min(100, Math.round((inN / ev.max) * 100)), minPct = Math.round((ev.min / ev.max) * 100);
    return `<section class="ent-sec team" id="team" aria-labelledby="teamH"><h2 id="teamH">Your squad</h2>
      <p class="team-sub">You’re playing for <b>${esc(r.team)}</b>. ${esc((cap && cap.profile && cap.profile.name) || 'Your captain')} is the captain and manages the squad.</p>
      <div class="squad-bar" role="img" aria-label="${inN} of ${ev.max} players confirmed, at least ${ev.min} needed"><span style="width:${pct}%"></span><i style="left:${minPct}%"></i></div>
      <p class="squad-cap"><b>${inN} of ${ev.max}</b> confirmed · at least ${ev.min} by ${esc(ev.rosterBy)}</p>
      <ul class="roster">${players.map((p) => `<li><span class="av" aria-hidden="true">${esc(initials(p.name))}</span><span class="rn"><b>${esc(p.name)}${p.mob === u.mob ? ' (you)' : p.you ? ' (captain)' : ''}</b>${maskMob(p.mob)}</span>${p.st === 'in' ? '<span class="st st-ok">' + ICN.check + 'Confirmed</span>' : '<span class="st st-muted">' + ICN.clock + 'Invited</span>'}<span class="r-acts"></span></li>`).join('')}</ul>
      <p class="acc-note"><button type="button" class="linkish danger" id="leaveTeam">Leave ${esc(r.team)}</button></p>
    </section>`;
  }

  /* ---------- join a team the captain added you to ---------- */
  function renderJoin(evId, capMob) {
    const ev = evOf({ ev: evId });
    const d = acct.load(); const cap = d.users[capMob];
    const cr = cap && cap.regs.find((x) => x.ev === evId && x.captain);
    const pl = cr && cr.players.find((x) => x.mob === u.mob);
    document.title = `Join ${cr ? cr.team : 'a team'}: Siete Athletic Hub`;
    const head = (h, sub) => `<section class="ent-hero">${cover(ev, 'eh-bg')}<div class="wrap"><a class="back" href="me.html">${ICN.back}My events</a><span class="kicker">${esc(ev.sport)} · Team invite</span><h1 class="display">${h}</h1><p class="sub">${sub}</p></div></section>`;
    if (u.regs.some((r) => r.ev === evId && !r.person)) { location.replace(`me.html?e=${encodeURIComponent(evId)}`); return; }
    if (!cr || !pl) {
      app.innerHTML = head('Invite not found', `This invite isn’t for ${prettyMob(u.mob)}. Ask your captain to add this number, or log in with the number they used.`) + `<div class="acc-body on-light"><div class="wrap"><p><a class="btn btn-line" href="me.html">Back to My events</a></p></div></div>`;
      return;
    }
    const capName = (cap.profile && cap.profile.name) || 'Your captain';
    app.innerHTML = head(`Join ${esc(cr.team)}`, `${esc(capName)} added you for the ${esc(ev.name)}, ${esc(ev.dateL)}. Your captain has paid for the team.`) + `
    <div class="acc-body on-light"><div class="wrap join-wrap">
      <form class="ent-sec join-form" id="joinF" novalidate>
        <h2>Confirm your place</h2>
        <dl class="kv"><div><dt>Team</dt><dd>${esc(cr.team)}</dd></div><div><dt>Captain</dt><dd>${esc(capName)}</dd></div><div><dt>Your name</dt><dd>${esc((u.profile && u.profile.name) || pl.name)}</dd></div><div><dt>Venue</dt><dd>${esc(ev.venue)}</dd></div></dl>
        <fieldset class="sizes" id="jSizes" aria-describedby="jTeeErr"><legend>T-shirt size</legend><div class="row">${TEES.map((s) => `<input type="radio" id="jt${s}" name="jtee" value="${s}"${(u.profile && u.profile.tee) === s ? ' checked' : ''}><label for="jt${s}">${s}</label>`).join('')}</div><p class="f-err" id="jTeeErr" hidden>Choose a T-shirt size.</p></fieldset>
        <label class="check-row"><input type="checkbox" id="jWaiver" aria-describedby="jWaivErr"><span>I’m fit to play and accept the <a href="waiver.html" target="_blank" rel="noopener">participant waiver</a> and the <a href="${ev.page}" target="_blank" rel="noopener">event rules</a>.</span></label>
        <p class="f-err" id="jWaivErr" hidden>Accept the waiver to play.</p>
        <label class="check-row"><input type="checkbox" id="jData" aria-describedby="jDataErr"><span>I agree that Siete uses my details to run this event: my player pass, results, event messages by SMS, and calling my emergency contact if needed. <a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a>.</span></label>
        <p class="f-err" id="jDataErr" hidden>Tick to agree to how your details are used.</p>
        <button class="btn btn-primary btn-block" type="submit">Join the team</button>
        <p class="acc-note">Not playing? Just leave this page. Your captain can remove you.</p>
      </form>
    </div></div>`;
    $('#joinF').addEventListener('submit', (e) => {
      e.preventDefault();
      const tee = ($('input[name="jtee"]:checked') || {}).value;
      $('#jTeeErr').hidden = !!tee; if (!tee) { $('#jSizes input').focus(); return; }
      const ok = $('#jWaiver').checked; $('#jWaivErr').hidden = ok; if (!ok) { $('#jWaiver').focus(); return; }
      const ok2 = $('#jData').checked; $('#jDataErr').hidden = ok2; if (!ok2) { $('#jData').focus(); return; }
      const dd = acct.load(); const me = dd.users[u.mob]; const c = dd.users[capMob].regs.find((x) => x.ev === evId);
      const idx = c.players.findIndex((x) => x.mob === u.mob); const p2 = c.players[idx];
      p2.st = 'in'; p2.waiver = true; p2.tee = tee; if (me.profile && me.profile.name) p2.name = me.profile.name;
      me.regs.unshift({ id: 'r-' + evId, ev: evId, name: ev.name, holder: (me.profile && me.profile.name) || p2.name, passWord: 'player pass', cat: c.cat, pass: `${c.pass}-P${idx + 1}`, tee, amount: 0, paid: new Date().toISOString(), payId: 'Paid by captain', team: c.team, captain: false, capMob, consent: { waiver: true, data: true, at: new Date().toISOString() } });
      acct.save(dd); buzz(20);
      location.href = `me.html?e=${encodeURIComponent(evId)}&new=1`;
    });
  }
  function bindTeam(r, ev) {
    const lt = $('#leaveTeam');
    if (lt) lt.addEventListener('click', async () => {
      const yes = await S.sheet(`Leave ${esc(r.team)}?`, `<p class="sheet-p">Your player pass stops working and your captain sees a free place. Your captain paid, so there’s no refund to you.</p>`, { confirm: 'Leave the team', danger: true });
      if (!yes) return;
      const d = acct.load(); const cap = d.users[r.capMob]; const cr = cap && cap.regs.find((x) => x.ev === r.ev);
      if (cr) cr.players = cr.players.filter((x) => x.mob !== u.mob);
      d.users[u.mob].regs = d.users[u.mob].regs.filter((x) => x.id !== r.id); acct.save(d);
      location.href = 'me.html';
    });
    if (!r.captain) return;
    const save = (fn, msg) => { u = acct.update((x) => fn(x.regs.find((y) => y.id === r.id))); toast(msg); renderEntry(r.ev, r.person); const t = $('#team'); if (t) t.scrollIntoView({ block: 'start' }); const h = $('#teamH'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
    $$('[data-remove]', app).forEach((b) => b.addEventListener('click', async () => {
      const p = r.players[b.dataset.remove];
      const yes = await S.sheet(`Remove ${esc(p.name)}?`, `<p class="sheet-p">${esc(p.name)} leaves ${esc(r.team)} and their player pass stops working. You can add them again later.</p>`, { confirm: 'Remove player', danger: true });
      if (yes) save((x) => x.players.splice(b.dataset.remove, 1), `${p.name} removed.`);
    }));
    $$('[data-remove]', app).forEach((b) => b.setAttribute('aria-label', `Remove ${r.players[b.dataset.remove].name}`));
    $$('[data-resend]', app).forEach((b) => b.setAttribute('aria-label', `Resend invite to ${r.players[b.dataset.resend].name}`));
    $$('[data-resend]', app).forEach((b) => b.addEventListener('click', () => save((x) => { x.players[b.dataset.resend].inv = now().toISOString().slice(0, 10); }, `Mockup: the invite goes to ${r.players[b.dataset.resend].name} again by SMS.`)));
    const ca = $('#chaseAll'); if (ca) ca.addEventListener('click', () => save((x) => { x.players.forEach((p) => { if (p.st !== 'in') p.inv = now().toISOString().slice(0, 10); }); }, 'Mockup: a reminder goes by SMS to everyone who hasn’t confirmed.'));
    const f = $('#addP'); if (!f) return;
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const n = $('#apName').value.trim(), m = $('#apMob').value, er = $('#apErr');
      const fail = (msg, el) => { er.textContent = msg; er.hidden = false; el.setAttribute('aria-invalid', 'true'); el.focus(); };
      $$('#addP [aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
      if (n.length < 2) return fail('Enter the player’s name.', $('#apName'));
      if (!/^[6-9]\d{9}$/.test(m)) return fail(S.MOB_ERR, $('#apMob'));
      if (r.players.some((p) => p.mob === m)) return fail('That number is already in your squad.', $('#apMob'));
      buzz(); save((x) => x.players.push({ name: n, mob: m, st: 'invited', inv: now().toISOString().slice(0, 10) }), `Invite sent to ${n}. Mockup: they confirm by SMS code.`);
    });
  }

  async function fullPass() {
    const src = $('#pass'); if (!src || $('.pass-full')) return;
    const p = src.cloneNode(true); p.removeAttribute('id'); p.classList.remove('tappable'); p.removeAttribute('role'); p.removeAttribute('tabindex');
    const o = document.createElement('div'); o.className = 'pass-full';
    const no = $('.pass-no', src).textContent, lbl = $('.pass-lbl', src).textContent;
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', `Your ${lbl} ${no}, full screen`);
    o.innerHTML = `<button type="button" class="pf-x" aria-label="Close">${S.X_ICON}</button><p class="pf-hint">Turn your screen brightness up. Show the QR code to the Siete desk, or read out the check code.</p>`;
    o.insertBefore(p, o.lastChild);
    document.body.appendChild(o); document.body.classList.add('pf-open'); buzz();
    const bg = $$('main, header, footer, .tabbar, .mock-note'); bg.forEach((el) => { el.inert = true; });
    let unHist = S.ovHistory(() => { unHist = null; close(); });
    let lock = null; try { if ('wakeLock' in navigator) lock = await navigator.wakeLock.request('screen'); } catch (e) { /* not allowed */ }
    // closes only on the close button, Esc or the phone's Back button: a stray tap at the desk must not close it
    function close() {
      if (!o.isConnected || o.dataset.closing) return; o.dataset.closing = '1';
      o.classList.remove('on'); document.body.classList.remove('pf-open'); setTimeout(() => o.remove(), 220); removeEventListener('keydown', k);
      bg.forEach((el) => { el.inert = false; });
      if (lock) lock.release().catch(() => {});
      if (unHist) { const f = unHist; unHist = null; f(); }
      const b = $('#fullPass'); if (b) b.focus({ preventScroll: true });
    }
    const k = (e) => { if (e.key === 'Escape') close(); };
    $('.pf-x', o).addEventListener('click', close); addEventListener('keydown', k);
    requestAnimationFrame(() => { o.classList.add('on'); $('.pf-x', o).focus(); });
  }
  function printPass() {
    const pass = $('#pass'); if (!pass) return;
    const w = window.open('', '_blank');
    if (!w) { toast('Allow pop-ups to download the pass, or take a screenshot.'); return; }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(document.title)}</title><link rel="stylesheet" href="${esc(($('link[rel="stylesheet"][href*="styles.css"]') || {}).href || 'styles.css')}"><style>body{background:#fff;display:grid;place-items:start center;padding:32px}.pass{width:380px}@page{size:A5;margin:12mm}</style></head><body class="print-pass">${pass.outerHTML}<script>addEventListener('load',()=>setTimeout(()=>print(),300))<\/script></body></html>`);
    w.document.close();
  }

  /* ======================= GST TAX INVOICE ======================= */
  function invoicePage() {
    const root = $('#inv'); const q2 = new URLSearchParams(location.search);
    const usr = acct.user();
    if (!usr) { location.replace('login.html?next=' + encodeURIComponent('invoice.html' + location.search)); return; }
    const r = usr.regs.find((x) => x.id === q2.get('r'));
    if (!r || !r.amount || r.status === 'pending') { root.innerHTML = '<h1>Invoice not found</h1><p>Open it from Payments in your account.</p><p><a class="btn btn-line" href="me.html#payments">Payments</a></p>'; return; }
    const ev = evOf(r); const per = personOf(usr, r);
    const total = r.amount; const taxable = Math.round((total / 1.18) * 100) / 100; const tax = Math.round((total - taxable) * 100) / 100; const half = Math.round((tax / 2) * 100) / 100;
    const money = (n) => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const d = new Date(r.paid); const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
    let h = 7; for (const c of r.id) h = (h * 31 + c.charCodeAt(0)) % 99991;
    const invNo = `SAH/${String(y).slice(-2)}-${String(y + 1).slice(-2)}/${String(h).padStart(5, '0')}`;
    const ps = payState(r); const rf = refundOf(r);
    const bill = r.bill || {};
    document.title = `Tax invoice ${invNo}: Siete Athletic Hub`;
    root.innerHTML = `
      <div class="inv-acts no-print"><a class="linkish" href="me.html#payments">${ICN.back}Payments</a><button type="button" class="btn btn-primary" onclick="print()">${ICN.dl}Save as PDF or print</button></div>
      <header class="inv-head"><img src="assets/lockup-notag-teal.png" alt="Siete Athletic Hub" width="600" height="155"><div><h1>Tax invoice</h1><p>${esc(invNo)}</p>${chip(ps)}</div></header>
      <div class="inv-parties">
        <section><h2>From</h2><p><b>Siete Athletic Hub Global Sports Academy Pvt Ltd</b>[Registered office address]<br>Bengaluru, Karnataka<br>GSTIN <span class="ph-val">29AAAAA0000A1Z5</span><br>State code 29</p></section>
        <section><h2>Billed to</h2><p><b>${esc(bill.company || (usr.profile && usr.profile.name) || '')}</b>${bill.company ? `${esc(bill.address || '')}<br>GSTIN ${esc(bill.gstin)}<br>` : ''}${prettyMob(usr.mob)}<br>${esc((usr.profile && usr.profile.email) || '')}${per ? `<br>Participant: ${esc(per.name)}` : ''}</p>
          <button type="button" class="linkish no-print" id="billEd">${bill.company ? 'Change company details' : 'Add a company name and GSTIN'}</button></section>
        <section><h2>Invoice date</h2><p>${shortDate(r.paid.slice(0, 10))}<br>Place of supply: Karnataka (29)</p></section>
      </div>
      <form class="inv-bill no-print" id="billF" hidden novalidate>
        <div class="two"><div class="field"><label for="bCo">Company name</label><input id="bCo" value="${esc(bill.company || '')}"></div><div class="field"><label for="bGst">Company GSTIN</label><input id="bGst" value="${esc(bill.gstin || '')}" maxlength="15" autocapitalize="characters" aria-describedby="bGstErr"><p class="f-err" id="bGstErr" hidden>A GSTIN has 15 characters, like 29ABCDE1234F1Z5.</p></div></div>
        <div class="field"><label for="bAd">Billing address</label><input id="bAd" value="${esc(bill.address || '')}"></div>
        <button class="btn btn-primary" type="submit">Save to this invoice</button>
      </form>
      <table class="inv-tbl"><thead><tr><th scope="col">Description</th><th scope="col">SAC</th><th scope="col" class="num">Taxable value</th><th scope="col" class="num">CGST 9%</th><th scope="col" class="num">SGST 9%</th><th scope="col" class="num">Total</th></tr></thead>
        <tbody><tr><td><b>Event entry: ${esc(ev.name)}</b>${esc(r.cat)} · ${esc(ev.dateL)}${r.pass ? ` · ${esc(passW(r))} ${esc(r.pass)}` : ''}</td><td>999652</td><td class="num">${money(taxable)}</td><td class="num">${money(half)}</td><td class="num">${money(tax - half)}</td><td class="num">${money(total)}</td></tr></tbody>
        <tfoot><tr><th scope="row" colspan="5">Total, including GST</th><td class="num"><b>${money(total)}</b></td></tr></tfoot></table>
      <p class="inv-words">Amount in words: ${esc(words(total))} rupees only</p>
      <dl class="inv-pay"><div><dt>Paid by</dt><dd>UPI, through Razorpay</dd></div><div><dt>Payment ID</dt><dd class="mono">${esc(r.payId)}</dd></div><div><dt>UPI ref (UTR)</dt><dd class="mono">${esc(r.utr || '–')}</dd></div>${rf.status ? `<div><dt>Refund</dt><dd>${money(rf.amount || total)} · ${rf.status === 'done' ? 'Refunded' : 'Pending'}${rf.by ? `, by ${shortDate(rf.by)}` : ''}. A credit note is issued when it completes.</dd></div>` : ''}</dl>
      <p class="inv-note">This is a computer-generated invoice and needs no signature. Mockup: the GSTIN, address and SAC code are placeholders for Siete to confirm with their accountant. In the real build the server issues the invoice number from Razorpay’s payment record.</p>`;
    $('#billEd').addEventListener('click', () => { const f = $('#billF'); f.hidden = !f.hidden; if (!f.hidden) $('#bCo').focus(); });
    $('#billF').addEventListener('submit', (e) => {
      e.preventDefault(); const g = $('#bGst').value.trim().toUpperCase();
      if (g && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(g)) { $('#bGstErr').hidden = false; $('#bGst').focus(); return; }
      acct.update((x) => { x.regs.find((z) => z.id === r.id).bill = $('#bCo').value.trim() ? { company: $('#bCo').value.trim(), gstin: g, address: $('#bAd').value.trim() } : null; });
      invoicePage();
    });
  }
  function words(n) {
    const a = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const b = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    const two = (x) => (x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? '-' + a[x % 10] : ''));
    const three = (x) => (x >= 100 ? a[Math.floor(x / 100)] + ' hundred' + (x % 100 ? ' and ' + two(x % 100) : '') : two(x));
    n = Math.floor(n); if (!n) return 'Zero';
    const parts = []; const lakh = Math.floor(n / 100000), th = Math.floor((n % 100000) / 1000), rest = n % 1000;
    if (lakh) parts.push(three(lakh) + ' lakh'); if (th) parts.push(two(th) + ' thousand'); if (rest) parts.push(three(rest));
    const s = parts.join(' '); return s[0].toUpperCase() + s.slice(1);
  }

  /* ======================= STAFF DESK (kit collection, check-in, weigh-in) ======================= */
  function staffDesk() {
    const root = $('#desk');
    const SET = 'siete.desk.setup';
    const setup = JSON.parse(sessionStorage.getItem(SET) || 'null');
    const evs = Object.entries(CAT).filter(([, e]) => !e.past && e.status !== 'cancelled');
    // the "server": every account in this browser (Firestore in the real build)
    const allRegs = () => Object.values(acct.load().users).flatMap((usr) => usr.regs.map((r) => ({ r, usr })));
    if (!setup) {
      root.innerHTML = `<section class="desk-card"><span class="kicker">Siete staff</span><h1>Set up this desk</h1>
        <form id="setF" class="desk-set">
          <div class="field"><label for="sEv">Event</label><select id="sEv">${evs.map(([id, e]) => `<option value="${id}">${esc(e.name)} · ${esc(e.passUse || 'check-in')}</option>`).join('')}</select></div>
          <div class="field"><label for="sDesk">Desk number</label><input id="sDesk" type="text" inputmode="numeric" value="1" maxlength="2"></div>
          <div class="field"><label for="sBy">Your name</label><input id="sBy" autocomplete="name" placeholder="For the scan log"></div>
          <button class="btn btn-primary btn-block" type="submit">Start</button>
          <p class="hint">Works offline: passes are checked on this device and synced when the signal is back.</p>
        </form></section>`;
      $('#setF').addEventListener('submit', (e) => { e.preventDefault(); sessionStorage.setItem(SET, JSON.stringify({ ev: $('#sEv').value, desk: $('#sDesk').value.trim() || '1', by: $('#sBy').value.trim() || 'Staff' })); staffDesk(); });
      return;
    }
    const ev = CAT[setup.ev]; const use = ev.passUse || 'check-in';
    const verb = use === 'kit collection' ? 'Hand over kit' : use === 'weigh-in' ? 'Weigh-in done' : 'Check in';
    const doneW = use === 'kit collection' ? 'Collected' : use === 'weigh-in' ? 'Weighed in' : 'Checked in';
    const scansHere = () => Object.entries(desk.load().scans).filter(([k]) => k.startsWith(setup.ev + '|')).sort((a, b) => b[1].at.localeCompare(a[1].at));
    const samples = allRegs().filter(({ r }) => r.ev === setup.ev && r.pass && r.status !== 'pending').slice(0, 4);
    const total = allRegs().filter(({ r }) => r.ev === setup.ev && r.pass && r.status !== 'pending').length;
    root.innerHTML = `
      <section class="desk-top"><div><span class="kicker">Desk ${esc(setup.desk)} · ${esc(use)}</span><h1>${esc(ev.name)}</h1><p>${esc(setup.by)} · <span id="dCount">${scansHere().length}</span> done · <button type="button" class="linkish" id="dChange">Change desk</button></p></div>
        <span class="desk-net" id="dNet">${navigator.onLine ? 'Online' : 'Offline: saving on this device'}</span></section>
      <section class="desk-card">
        <button type="button" class="btn btn-primary btn-lg btn-block" id="dScan">${ICN.scan}Scan a pass</button>
        <form class="desk-manual" id="dMan" novalidate><p class="hint">Or type what’s under the QR code</p>
          <div class="two"><div class="field"><label for="dPass">Pass number</label><input id="dPass" autocomplete="off" autocapitalize="characters" placeholder="1047 or T-021"></div>
          <div class="field"><label for="dCode">Check code</label><input id="dCode" autocomplete="off" autocapitalize="characters" maxlength="3" placeholder="3 letters"></div></div>
          <button class="btn btn-line btn-block" type="submit">Look up</button></form>
        ${samples.length ? `<p class="desk-demo">Mockup: try ${samples.map(({ r }) => `<button type="button" class="linkish" data-try="${esc(r.pass)}|${checkCode(r.ev, r.pass)}">${esc(r.pass)} · ${checkCode(r.ev, r.pass)}</button>`).join(', ')}, or a wrong code.</p>` : ''}
      </section>
      <div id="dRes" aria-live="polite"></div>
      <section class="desk-log"><h2>Recent at this event</h2><ul id="dLog"></ul><p class="hint">${total} pass${total === 1 ? '' : 'es'} issued for this event in this demo.</p></section>`;
    const res = $('#dRes');
    const log = () => { $('#dLog').innerHTML = scansHere().slice(0, 8).map(([k, v]) => `<li><b>${esc(k.split('|')[1])}</b> ${esc(v.name || '')}<span>${hm(v.at)} · desk ${esc(v.desk)}</span></li>`).join('') || '<li class="hint">Nothing yet.</li>'; $('#dCount').textContent = scansHere().length; };
    log();
    addEventListener('online', () => { $('#dNet').textContent = 'Online'; }); addEventListener('offline', () => { $('#dNet').textContent = 'Offline: saving on this device'; });
    $('#dChange').addEventListener('click', () => { sessionStorage.removeItem(SET); staffDesk(); });
    $$('[data-try]', root).forEach((b) => b.addEventListener('click', () => { const [p, c] = b.dataset.try.split('|'); $('#dPass').value = p; $('#dCode').value = c; lookup(p, c); }));
    $('#dMan').addEventListener('submit', (e) => { e.preventDefault(); lookup($('#dPass').value.trim().toUpperCase(), $('#dCode').value.trim().toUpperCase()); });
    $('#dScan').addEventListener('click', scanCam);

    function lookup(pass, code, viaQr) {
      if (!pass) return;
      const bad = (t, d) => { res.innerHTML = `<section class="desk-res is-bad" role="alert">${ICN.alert}<div><h2>${t}</h2><p>${d}</p></div></section>`; buzz([30, 60, 30]); };
      const evId = setup.ev;
      if (!viaQr && checkCode(evId, pass) !== code) { bad('Check code doesn’t match', 'Ask to see the pass on their phone, check a photo ID, and call the supervisor if it still fails.'); return; }
      // team player passes (T-021-P3) live on the captain's roster
      const m = /^(T-\d+)-P(\d+)$/.exec(pass);
      const hit = allRegs().find(({ r }) => r.ev === evId && r.pass === pass) || (m && allRegs().find(({ r }) => r.ev === evId && r.pass === m[1]));
      if (!hit) { bad('No entry with this pass', `Not found for ${esc(ev.name)}. Check the event on their pass.`); return; }
      const { r, usr } = hit;
      if (r.team && r.captain && !m) return teamView(r, usr);
      const per = personOf(usr, r);
      const name = m && r.pass !== pass ? ((r.players || [])[Number(m[2]) - 1] || {}).name : (r.holder || (per && per.name) || (usr.profile && usr.profile.name));
      const idn = identity(usr, r);
      const prev = desk.get(evId, pass);
      const medical = evId === 'fno' ? ((r.done || []).includes('medical') ? ['ok', 'Medical certificate uploaded'] : ['bad', 'No medical certificate: can’t weigh in']) : null;
      res.innerHTML = `<section class="desk-res ${prev ? 'is-warn' : 'is-ok'}">
        ${prev ? `<p class="desk-flag" role="alert">${ICN.alert}<b>Already ${doneW.toLowerCase()} at ${hm(prev.at)}, desk ${esc(prev.desk)}</b> by ${esc(prev.by)}. Don’t hand over again. Call the supervisor if there’s a problem.</p>` : `<p class="desk-flag is-ok" role="status">${ICN.check}<b>Valid pass</b>${viaQr ? ' · QR signature checked' : ' · check code matches'}</p>`}
        <h2>${esc(name || 'Participant')}</h2>
        <dl class="kv"><div><dt>Pass</dt><dd>${esc(passW(r))} ${esc(pass)}</dd></div><div><dt>Category</dt><dd>${esc(r.cat)}</dd></div>
          <div><dt>Age and gender</dt><dd>${idn.g && idn.band ? `${idn.g} ${idn.band}` : '–'}${idn.age != null ? ` (${idn.age})` : ''}</dd></div><div><dt>Registered mobile</dt><dd>••${esc(idn.mob4)}</dd></div>
          ${r.tee ? `<div><dt>T-shirt</dt><dd class="big">${esc(r.tee)}</dd></div>` : ''}
          <div><dt>Waiver</dt><dd>${chip(['ok', 'Accepted' + (r.consent ? ` ${dayMon(r.consent.at.slice(0, 10))}` : '')])}</dd></div>
          ${idn.minor ? `<div><dt>Guardian</dt><dd>${r.guardian ? chip(['ok', `${r.guardian.by}, consent ${dayMon(r.guardian.at)}`]) : chip(['bad', 'No guardian consent'])}<small>Under 18: a parent or guardian must be present.</small></dd></div>` : ''}
          ${medical ? `<div><dt>Medical</dt><dd>${chip(medical)}</dd></div>` : ''}
          <div><dt>Emergency contact</dt><dd>${usr.profile && usr.profile.ecName ? chip(['ok', 'On file']) : chip(['warn', 'Missing: ask for one'])}</dd></div></dl>
        ${prev ? '' : `<button type="button" class="btn btn-primary btn-lg btn-block" id="dDo" ${medical && medical[0] === 'bad' ? 'disabled' : ''}>${verb}</button>`}
        <button type="button" class="btn btn-line btn-block" id="dNext">Next person</button></section>`;
      buzz(prev ? [30, 60, 30] : 15);
      res.scrollIntoView({ block: 'start', behavior: SMOOTH });
      const dd = $('#dDo'); if (dd) dd.addEventListener('click', () => { desk.put(evId, pass, { at: now().toISOString(), desk: setup.desk, by: setup.by, name }); log(); toast(`${doneW}: ${name}.`); next(); });
      $('#dNext').addEventListener('click', next);
    }
    function teamView(r, usr) {
      const players = r.players || [];
      const inN = players.filter((p) => p.st === 'in').length, wv = players.filter((p) => p.st === 'in' && (p.waiver || p.you)).length;
      const keyOf = (i) => `${r.pass}-P${i + 1}`;
      const draw = () => {
        const here = players.filter((p, i) => desk.get(setup.ev, keyOf(i))).length;
        res.innerHTML = `<section class="desk-res is-ok"><p class="desk-flag is-ok">${ICN.check}<b>Team pass ${esc(r.pass)}</b> · ${esc(r.team)}</p>
          <h2>${esc(r.team)}</h2><p class="desk-sum"><b>${inN}/${evOf(r).max}</b> confirmed · waivers <b>${wv}/${inN}</b> · checked in <b>${here}/${inN}</b>${inN < (evOf(r).min || 0) ? ` · ${chip(['bad', `Below the ${evOf(r).min}-player minimum`])}` : ''}</p>
          <ul class="desk-squad">${players.map((p, i) => { const s = desk.get(setup.ev, keyOf(i)); return `<li><span class="av" aria-hidden="true">${esc(initials(p.name))}</span><span><b>${esc(p.name)}${p.you ? ' (captain)' : ''}</b>${p.st === 'in' ? `Waiver ✓ · T-shirt ${esc(p.tee || '–')}` : 'Not confirmed: can’t play'}</span>${s ? chip(['ok', `${hm(s.at)}`]) : p.st === 'in' ? `<button type="button" class="btn btn-line btn-sm" data-ci="${i}">Check in</button>` : chip(['muted', 'Invited'])}</li>`; }).join('')}</ul>
          <button type="button" class="btn btn-line btn-block" id="dNext">Next team</button></section>`;
        $$('[data-ci]', res).forEach((b) => b.addEventListener('click', () => { const p = players[b.dataset.ci]; desk.put(setup.ev, keyOf(Number(b.dataset.ci)), { at: now().toISOString(), desk: setup.desk, by: setup.by, name: p.name }); if (p.you) desk.put(setup.ev, r.pass, { at: now().toISOString(), desk: setup.desk, by: setup.by, name: r.team }); log(); buzz(); draw(); }));
        $('#dNext').addEventListener('click', next);
      };
      draw(); res.scrollIntoView({ block: 'start', behavior: SMOOTH });
    }
    function next() { res.innerHTML = ''; $('#dPass').value = ''; $('#dCode').value = ''; $('#dScan').focus(); }
    async function scanCam() {
      if (!('BarcodeDetector' in window) || !navigator.mediaDevices) { S.sheet('Camera scanning isn’t available here', '<p class="sheet-p">This browser can’t read QR codes. Use Chrome on Android, or type the pass number and check code below.</p>'); return; }
      let stream; try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch (e) { toast('Camera blocked. Type the pass number instead.'); return; }
      const ov = document.createElement('div'); ov.className = 'scan-ov'; ov.innerHTML = `<video playsinline muted></video><span class="scan-frame" aria-hidden="true"></span><button type="button" class="btn btn-primary" id="scanX">Cancel</button>`;
      document.body.appendChild(ov); const v = $('video', ov); v.srcObject = stream; await v.play();
      const det = new window.BarcodeDetector({ formats: ['qr_code'] }); let on = true;
      const stop = () => { on = false; stream.getTracks().forEach((t) => t.stop()); ov.remove(); };
      $('#scanX', ov).addEventListener('click', stop);
      const tick = async () => { if (!on) return; try { const c = await det.detect(v); if (c[0]) { const t = parseToken(c[0].rawValue); stop(); if (!t || !t.ok) { res.innerHTML = `<section class="desk-res is-bad" role="alert">${ICN.alert}<div><h2>Not a valid Siete pass</h2><p>The QR signature doesn’t match. It may be edited or fake. Check a photo ID and call the supervisor.</p></div></section>`; return; } if (t.ev !== setup.ev) { res.innerHTML = `<section class="desk-res is-bad" role="alert">${ICN.alert}<div><h2>Pass for another event</h2><p>This is for ${esc(evOf({ ev: t.ev }).name)}.</p></div></section>`; return; } lookup(t.pass, '', true); return; } } catch (e) { /* keep trying */ } setTimeout(tick, 250); };
      tick();
    }
  }
})();
