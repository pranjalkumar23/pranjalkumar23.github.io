/* Siete mockup: shared behaviour for every page.
   - counts: anything with data-count="0" is removed (empty lists go too)
   - share sheet for [data-share] buttons, using the page's Open Graph tags
   - event states (open, postponed, cancelled, soldout) from window.SIETE_EVENT or ?state=
   - required waiver tick box before payment
   - policy table of contents highlight */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = (n) => Number(n).toLocaleString('en-IN');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- account (mockup: localStorage; the webapp uses Firebase phone OTP + Firestore) ---------- */
  const ACCT_KEY = 'siete.acct.v1';
  const DEMO_MOB = '9845012345';
  const demoUser = () => ({
    mob: DEMO_MOB, created: '2025-11-02',
    profile: { name: 'Priya Sharma', email: 'priya.sharma@example.com', dob: '1994-08-12', gender: 'Female', city: 'Bengaluru', ecName: 'Rohan Sharma', ecMob: '9845098450', tee: 'M' },
    prefs: { wa: true, community: false, push: false },
    // family and friends entered from this account
    people: [{ id: 'aarav', name: 'Aarav Sharma', dob: '2015-06-10', gender: 'Male', rel: 'Son' }],
    regs: [
      { id: 'r-splash-aarav', ev: 'splash', person: 'aarav', holder: 'Aarav Sharma', cat: '500 m swim', pass: '1131', tee: 'S', amount: 599, paid: '2026-12-20T18:10:00', payId: 'pay_PsW3kA1131', utr: '435612987001', guardian: { by: 'Priya Sharma', at: '2026-12-20' } },
      { id: 'r-splash', ev: 'splash', holder: 'Priya Sharma', cat: '1,500 m swim', pass: null, tee: 'M', amount: 899, paid: '2026-12-20T18:14:00', payId: 'pay_PsW3kB0000', status: 'pending' },
      { id: 'r-trail21', ev: 'trail21', holder: 'Priya Sharma', cat: '21K trail', pass: '0612', tee: 'M', amount: 1499, paid: '2026-11-28T07:30:00', payId: 'pay_PqZ8mT0612', utr: '433201775540' },
      { id: 'r-sr10k', ev: 'sr10k', holder: 'Priya Sharma', cat: '10K run', pass: '1047', tee: 'M', amount: 1199, paid: '2026-12-18T09:42:00', payId: 'pay_PsR7kQ2m1047', utr: '435288190447', wa: true },
      { id: 'r-5sc', ev: '5sc', holder: 'Priya Sharma', cat: 'Open division', pass: 'T-021', team: 'HSR Strikers', captain: true, tee: 'M', amount: 6000, paid: '2026-12-19T19:05:00', payId: 'pay_PsT2nH8x0021', utr: '435390022118',
        players: [{ name: 'Priya Sharma', mob: DEMO_MOB, st: 'in', you: true, waiver: true, tee: 'M' }, { name: 'Arjun Mehta', mob: '9900104120', st: 'in', waiver: true, tee: 'L', inv: '2026-12-19' }, { name: 'Sana Khan', mob: '9886011223', st: 'in', waiver: true, tee: 'S', inv: '2026-12-19' }, { name: 'Dev Patil', mob: '9741233445', st: 'in', waiver: true, tee: 'XL', inv: '2026-12-20' }, { name: 'Neha Rao', mob: '9035566778', st: 'invited', inv: '2026-12-20' }] },
      { id: 'r-shuttle', ev: 'shuttle', holder: 'Priya Sharma', cat: 'Singles', pass: '0388', tee: 'M', amount: 699, paid: '2026-12-02T12:20:00', payId: 'pay_PrA4cV9w0388', utr: '433871200388' },
      { id: 'r-mon10k', ev: 'mon10k-26', holder: 'Priya Sharma', cat: '10K run', pass: '2214', amount: 999, paid: '2026-07-20T08:00:00', payId: 'pay_Ok3bX1y2214', result: { time: '58:42', pos: '212 of 1,480', cat: '31 of 402 women' } },
      { id: 'r-diwali', ev: 'diwali-25', holder: 'Priya Sharma', cat: '5K run', pass: '0731', amount: 599, paid: '2025-10-10T08:00:00', payId: 'pay_Nc8qW5t0731', result: { time: '27:10', pos: '88 of 960', cat: '14 of 311 women' } },
    ],
  });
  const acct = {
    load() { try { return JSON.parse(localStorage.getItem(ACCT_KEY)) || { users: {}, cur: null }; } catch (e) { return { users: {}, cur: null }; } },
    save(d) { try { localStorage.setItem(ACCT_KEY, JSON.stringify(d)); } catch (e) { /* private mode */ } },
    user() { const d = this.load(); return d.cur ? d.users[d.cur] || null : null; },
    login(mob) {
      const d = this.load();
      if (!d.users[mob]) d.users[mob] = mob === DEMO_MOB ? demoUser() : { mob, created: new Date().toISOString().slice(0, 10), profile: null, regs: [] };
      d.cur = mob; this.save(d); return d.users[mob];
    },
    logout() { const d = this.load(); d.cur = null; this.save(d); },
    update(fn) { const d = this.load(); const u = d.cur && d.users[d.cur]; if (!u) return null; fn(u); this.save(d); return u; },
    reset() { const d = this.load(); if (d.cur === DEMO_MOB || d.users[DEMO_MOB]) d.users[DEMO_MOB] = demoUser(); this.save(d); },
    // your own entry for an event (family members' entries carry a person id)
    regFor(evId) { const u = this.user(); return u ? u.regs.find((r) => r.ev === evId && !r.person) || null : null; },
    next() { return encodeURIComponent((location.pathname.split('/').pop() || 'index.html') + location.search + location.hash); },
    DEMO_MOB,
  };
  const prettyMob = (m) => `+91 ${m.slice(0, 5)} ${m.slice(5)}`;
  const initials = (n) => (n || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  /* ---------- shared helpers: mobile numbers, gender, date of birth, haptics, overlay history ---------- */
  // "+91 98450 12345", "098450 12345" and "9845012345" all become 9845012345
  const normMob = (v) => { let d = String(v || '').replace(/\D/g, ''); if (d.length > 10 && d.startsWith('91')) d = d.slice(2); if (d.length > 10 && d.startsWith('0')) d = d.slice(1); return d.slice(0, 10); };
  document.addEventListener('input', (e) => { const t = e.target; if (t && t.matches && t.matches('input[type="tel"]')) { const n = normMob(t.value); if (n !== t.value) t.value = n; } }, true);
  const MOB_ERR = 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SMOOTH = RM ? 'auto' : 'smooth';
  const buzz = (ms = 12) => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); } catch (e) { /* no haptics */ } };
  const normG = (g) => ({ Woman: 'Female', Man: 'Male' }[g] || g || '');
  const genderField = (id, val) => `<div class="field"><label for="${id}">Gender</label><select id="${id}" aria-describedby="${id}Hint ${id}Err"><option value="">Select</option>${['Female', 'Male', 'Other'].map((g) => `<option${normG(val) === g ? ' selected' : ''}>${g}</option>`).join('')}</select><p class="hint" id="${id}Hint">Used for men’s and women’s prize categories.</p><p class="f-err" id="${id}Err" hidden>Choose your gender. It sets your prize category.</p></div>`;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dobField = (id, val) => {
    const [y, m, d] = String(val || '').split('-');
    return `<fieldset class="dob" aria-describedby="${id}Err"><legend>Date of birth</legend><div class="dob-row">
      <div><label for="${id}D">Day</label><input id="${id}D" type="text" inputmode="numeric" maxlength="2" autocomplete="bday-day" placeholder="DD" value="${d ? Number(d) : ''}"></div>
      <div><label for="${id}M">Month</label><select id="${id}M" autocomplete="bday-month"><option value="">Select</option>${MONTHS.map((n, i) => `<option value="${i + 1}" label="${n.slice(0, 3)}"${m && Number(m) === i + 1 ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
      <div><label for="${id}Y">Year</label><input id="${id}Y" type="text" inputmode="numeric" maxlength="4" autocomplete="bday-year" placeholder="YYYY" value="${y || ''}"></div>
    </div><p class="f-err" id="${id}Err" hidden>Enter your date of birth, for example 12 August 1994.</p></fieldset>`;
  };
  // '' when empty, null when not a real date, otherwise YYYY-MM-DD
  const dobRead = (id) => {
    const g = (k) => { const el = document.getElementById(id + k); return el ? Number(el.value) : 0; };
    const d = g('D'), m = g('M'), y = g('Y');
    if (!d && !m && !y) return '';
    const dt = new Date(y, m - 1, d); const age = (Date.now() - dt) / 31557600000;
    if (!d || !m || y < 1900 || dt.getDate() !== d || dt.getMonth() !== m - 1 || age < 5 || age > 100) return null;
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };
  // overlays close with the phone's Back button: push a history entry while open
  const ovHistory = (closeFn) => {
    history.pushState({ sieteOv: 1 }, '');
    const onPop = () => { removeEventListener('popstate', onPop); closeFn(true); };
    addEventListener('popstate', onPop);
    return () => { removeEventListener('popstate', onPop); if (history.state && history.state.sieteOv) history.back(); };
  };
  const X_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  /* nav goes solid after scrolling (pages without their own handler) */
  const nav = $('#nav');
  const me = acct.user();
  if (nav) {
    const lg = $('.nav-end .login', nav);
    if (lg && me) {
      lg.href = 'me.html'; lg.classList.add('is-in'); lg.textContent = 'My events';
      if (/me\.html$/.test(location.pathname) && !/^#(profile|payments)$/.test(location.hash)) lg.setAttribute('aria-current', 'page');
      // profile picture opens the account menu (profile, payments, log out)
      const nm = (me.profile && me.profile.name) || 'Your account';
      const ab = document.createElement('button');
      ab.type = 'button'; ab.className = 'acct-btn'; ab.setAttribute('aria-expanded', 'false'); ab.setAttribute('aria-controls', 'acctMenu');
      ab.setAttribute('aria-label', `Account menu for ${nm}`);
      ab.innerHTML = `<span class="av" aria-hidden="true">${esc(initials(me.profile && me.profile.name) || '7')}</span><svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
      lg.after(ab);
      const AI = {
        user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
        card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6.5 15h4"/></svg>',
        pass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a3 3 0 0 0 0 6v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a3 3 0 0 0 0-6z"/><path d="M14 4v3M14 11v2M14 17v3"/></svg>',
        cert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/></svg>',
        out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/></svg>',
      };
      const menu = document.createElement('div');
      menu.id = 'acctMenu'; menu.className = 'acct-menu'; menu.hidden = true;
      menu.innerHTML = `<div class="am-head"><span class="av av-md" aria-hidden="true">${esc(initials(me.profile && me.profile.name) || '7')}</span><span><b>${esc(nm)}</b>${prettyMob(me.mob)}</span></div>
        <nav aria-label="Your account"><ul class="am-list">
        <li><a href="me.html#profile">${AI.user}<span>Profile<small>Name, emergency contact, T-shirt size</small></span></a></li>
        <li><a href="me.html#payments">${AI.card}<span>Payments<small>Receipts for every entry</small></span></a></li>
        <li><a href="me.html">${AI.pass}<span>My events<small>Passes and event-day details</small></span></a></li>
        <li><a href="me.html#past">${AI.cert}<span>Past events<small>Results and certificates</small></span></a></li>
        </ul></nav>
        <button type="button" class="am-out" data-logout>${AI.out}<span>Log out</span></button>`;
      menu.insertAdjacentHTML('afterbegin', '<span class="grab" aria-hidden="true"></span>');
      document.body.appendChild(menu);
      const items = () => $$('a, button', menu);
      let unHist = null;
      const place = () => {
        if (innerWidth <= 760) { menu.style.top = ''; menu.style.right = ''; return; }
        const r = ab.getBoundingClientRect();
        menu.style.top = Math.round(r.bottom + 10) + 'px';
        menu.style.right = Math.max(12, Math.round(innerWidth - r.right)) + 'px';
      };
      const openM = () => {
        place(); menu.hidden = false; ab.setAttribute('aria-expanded', 'true'); document.body.classList.add('acct-open');
        if (innerWidth <= 760) unHist = ovHistory(() => { unHist = null; closeM(true, true); });
        requestAnimationFrame(() => { menu.classList.add('on'); items()[0].focus({ preventScroll: true }); });
      };
      function closeM(focus, fromPop) {
        if (menu.hidden) return;
        menu.classList.remove('on'); menu.hidden = true; ab.setAttribute('aria-expanded', 'false'); document.body.classList.remove('acct-open');
        if (unHist && !fromPop) { const u = unHist; unHist = null; u(); }
        if (focus) ab.focus({ preventScroll: true });
      }
      ab.addEventListener('click', (e) => { e.stopPropagation(); if (menu.hidden) openM(); else closeM(true); });
      document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target) && e.target !== ab) closeM(false); });
      addEventListener('resize', () => closeM(false));
      menu.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; if (unHist) { e.preventDefault(); const href = a.getAttribute('href'); unHist = null; closeM(false, true); history.back(); setTimeout(() => { location.href = href; }, 60); } else closeM(false); });
      menu.addEventListener('keydown', (e) => {
        const list = items(); const i = list.indexOf(document.activeElement);
        if (e.key === 'Escape') { e.preventDefault(); closeM(true); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
        else if (e.key === 'Home') { e.preventDefault(); list[0].focus(); }
        else if (e.key === 'End') { e.preventDefault(); list[list.length - 1].focus(); }
      });
      $('[data-logout]', menu).addEventListener('click', () => { acct.logout(); location.href = 'index.html'; });
    } else if (lg) lg.href = 'login.html?next=' + acct.next();
  }
  if (nav && !nav.dataset.bound) {
    nav.dataset.bound = '1';
    const s = () => nav.classList.toggle('solid', scrollY > 40);
    s(); addEventListener('scroll', s, { passive: true });
  }

  /* ---------- phone menu (nav links are hidden below 860px) ---------- */
  if (nav) {
    const end = $('.nav-end', nav);
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'menu-btn';
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'mMenu'); btn.setAttribute('aria-label', 'Open menu');
    btn.innerHTML = '<span></span><span></span>';
    end.appendChild(btn);
    let panel, wasSolid = false;
    const build = () => {
      const links = $$('nav ul a', nav);
      const cta = $('.btn', end);
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'mMenu'; panel.className = 'm-menu'; panel.hidden = true;
        document.body.appendChild(panel);
        panel.addEventListener('click', (ev) => { if (ev.target.closest('a')) close(); });
      }
      panel.innerHTML = `<nav aria-label="Menu"><ul>${links.map((a) => `<li><a href="${a.getAttribute('href')}"${a.hasAttribute('aria-current') ? ' aria-current="page"' : ''}>${a.textContent}</a></li>`).join('')}</ul></nav>
        <div class="m-acts">${cta ? `<a class="btn btn-primary" href="${cta.getAttribute('href')}">${cta.textContent}</a>` : ''}${me ? '<a class="btn btn-out" href="me.html">My events</a>' : `<a class="btn btn-out" href="login.html?next=${acct.next()}">Log in</a>`}</div>
        <div class="m-more"><a href="certificates.html">Download certificate</a><a href="https://chat.whatsapp.com/DfE9Zhvt2SFDaDKfrpS5vd" target="_blank" rel="noopener">WhatsApp community</a><a href="tel:+917022721013">+91 70227 21013</a></div>`;
    };
    const open = () => {
      build(); panel.hidden = false; wasSolid = nav.classList.contains('solid');
      nav.classList.add('solid'); document.body.classList.add('menu-open');
      $$('main, footer, .mbar').forEach((el) => { el.inert = true; });
      btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-label', 'Close menu');
      requestAnimationFrame(() => panel.classList.add('open'));
      const first = $('a', panel); if (first) first.focus({ preventScroll: true });
    };
    function close() {
      if (!panel || panel.hidden) return;
      panel.classList.remove('open'); panel.hidden = true;
      document.body.classList.remove('menu-open');
      $$('main, footer, .mbar').forEach((el) => { el.inert = false; });
      nav.classList.toggle('solid', scrollY > 40);
      btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Open menu');
    }
    btn.addEventListener('click', () => { if (btn.getAttribute('aria-expanded') === 'true') { close(); btn.focus(); } else open(); });
    addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { close(); btn.focus(); } });
    matchMedia('(min-width: 861px)').addEventListener('change', (m) => { if (m.matches) close(); });
  }

  /* ---------- counts ---------- */
  function applyCounts(root = document) {
    const emptied = new Set();
    $$('[data-count]', root).forEach((el) => {
      const n = Number(el.dataset.count) || 0;
      if (n <= 0) { if (el.parentElement) emptied.add(el.parentElement); el.remove(); return; }
      const t = $('.n', el) || $('b', el);
      if (t) t.textContent = fmt(n);
    });
    // drop a list only if hiding zeros left it empty (lists filled later by scripts stay)
    emptied.forEach((l) => { if (l.matches('.counts, .bigcounts') && !l.children.length) l.remove(); });
  }

  /* ---------- toast ---------- */
  let toastT;
  const toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-atomic', 'true');
  document.body.appendChild(toastEl);
  function toast(msg) {
    const t = toastEl;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), Math.min(9000, 4000 + msg.length * 40));
  }

  /* ---------- share sheet ---------- */
  const IC = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.2c-.3 0-1.3-.2-2.5-.2-2.5 0-4.2 1.5-4.2 4.3v2.2H7.5V12h2.8v10H14V12h2.8l.4-3.5H14z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/></svg>',
    tg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.5 3.6 2.9 10.8c-1.3.5-1.2 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.4.8.8.8s.6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.3-1.5zM9.6 14l8.6-7.8c.4-.3-.1-.5-.6-.2L7.9 12.8l.6 3.4L9.6 14z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  };
  const meta = (p) => { const m = $(`meta[property="${p}"]`) || $(`meta[name="${p}"]`); return m ? m.content : ''; };

  function shareData(btn) {
    const url = btn.dataset.url || meta('og:url') || location.href;
    const title = btn.dataset.title || meta('og:title') || document.title;
    const text = btn.dataset.text || meta('og:description') || '';
    const og = btn.dataset.img || meta('og:image');
    let img = og;
    try { const u = new URL(og, location.href); if (u.origin !== location.origin) img = u.pathname.replace(/^\//, ''); } catch (e) { /* keep */ }
    return { url, title, text, img };
  }

  let sheet;
  function openShare(btn) {
    const d = shareData(btn);
    const msg = `${d.text} ${d.url}`.trim();
    const e = encodeURIComponent;
    if (!sheet) {
      sheet = document.createElement('dialog');
      sheet.className = 'share-sheet';
      sheet.setAttribute('aria-labelledby', 'shTitle');
      document.body.appendChild(sheet);
      sheet.addEventListener('click', (ev) => { if (ev.target === sheet) sheet.close(); });
    }
    const canNative = !!navigator.share;
    sheet.innerHTML = `<div class="sh-in">
      <div class="sh-top"><h2 id="shTitle">Share this event</h2><button class="x" type="button" aria-label="Close">${IC.close}</button></div>
      <div class="sh-preview"><img src="${esc(d.img)}" alt="Preview image that shows with the link"><div class="t"><b>${esc(d.title)}</b><span>${esc(d.url.replace(/^https?:\/\//, ''))}</span></div></div>
      <div class="sh-grid">
        <a class="wa" href="https://wa.me/?text=${e(msg)}" target="_blank" rel="noopener"><span class="ic">${IC.wa}</span>WhatsApp</a>
        <a class="fb" href="https://www.facebook.com/sharer/sharer.php?u=${e(d.url)}" target="_blank" rel="noopener"><span class="ic">${IC.fb}</span>Facebook</a>
        <a class="xx" href="https://x.com/intent/post?text=${e(d.text)}&url=${e(d.url)}" target="_blank" rel="noopener"><span class="ic">${IC.x}</span>X</a>
        <a class="tg" href="https://t.me/share/url?url=${e(d.url)}&text=${e(d.text)}" target="_blank" rel="noopener"><span class="ic">${IC.tg}</span>Telegram</a>
        <a class="mail" href="mailto:?subject=${e(d.title)}&body=${e(msg)}"><span class="ic">${IC.mail}</span>Email</a>
        <a class="dl" href="${esc(d.img)}" download><span class="ic">${IC.dl}</span>Save image</a>
        ${canNative ? `<button class="more" type="button"><span class="ic">${IC.share}</span>More apps</button>` : ''}
      </div>
      <div class="sh-link"><input type="text" readonly value="${esc(d.url)}" aria-label="Event link"><button class="btn btn-primary copy" type="button">Copy link</button></div>
      <p class="sh-note">The picture above shows up with the link in WhatsApp, Instagram DMs, Facebook, X and Telegram. Use “Save image” to post it as a story.</p>
    </div>`;
    $('.x', sheet).addEventListener('click', () => sheet.close());
    $('.copy', sheet).addEventListener('click', async () => {
      const inp = $('.sh-link input', sheet);
      try { await navigator.clipboard.writeText(d.url); } catch (err) { inp.select(); document.execCommand && document.execCommand('copy'); }
      $('.copy', sheet).textContent = 'Copied'; setTimeout(() => { const c = $('.copy', sheet); if (c) c.textContent = 'Copy link'; }, 1800);
    });
    const more = $('.more', sheet);
    if (more) more.addEventListener('click', async () => {
      try {
        let data = { title: d.title, text: d.text, url: d.url };
        try {
          const blob = await (await fetch(d.img)).blob();
          const file = new File([blob], d.img.split('/').pop() || 'siete-event.jpg', { type: blob.type || 'image/jpeg' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) data = { ...data, files: [file] };
        } catch (err) { /* share without the image */ }
        await navigator.share(data);
      } catch (err) { /* cancelled */ }
    });
    sheet.showModal();
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-share]');
    if (b) { ev.preventDefault(); openShare(b); }
  });

  /* ---------- event states ---------- */
  const EV = window.SIETE_EVENT;
  const SVG_WARN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>';
  const SVG_CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4"/></svg>';
  const SVG_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>';
  const WA_LINK = 'https://chat.whatsapp.com/DfE9Zhvt2SFDaDKfrpS5vd';

  // the admin panel can change an event's status; the page follows it (mockup: localStorage)
  if (EV) { try { const ov = ((JSON.parse(localStorage.getItem('siete.admin.v1')) || {}).events || {})[EV.id]; if (ov && ov.site) Object.assign(EV, ov.site); } catch (e) { /* none */ } }
  if (EV) {
    const q = new URLSearchParams(location.search).get('state');
    const state = ['open', 'opensoon', 'postponed', 'cancelled', 'soldout'].includes(q) ? q : (EV.state || 'open');
    document.body.dataset.state = state;
    const main = $('.ev-main');
    const form = $('#register');
    const crumb = $('.ev-hero .crumb');
    const pill = (cls, txt) => { const p = document.createElement('span'); p.className = `pill ${cls} state-pill`; p.textContent = txt; crumb && crumb.after(p); };
    const banner = (cls, icon, h, body) => { const b = document.createElement('div'); b.className = `state-banner ${cls}`; b.setAttribute('role', 'status'); b.innerHTML = `<span class="si">${icon}</span><div><h3>${h}</h3><p>${body}</p></div>`; main && main.prepend(b); };
    const closeForm = (html) => { if (!form) return; const c = document.createElement('div'); c.className = 'reg closed'; c.id = 'register'; c.innerHTML = html; form.replaceWith(c); applyCounts(c); };
    const mbar = $('.mbar');
    const navCta = $('.nav-end .btn');
    const shareBtn = `<button class="btn btn-dark btn-share" type="button" data-share>${IC.share}Share this event</button>`;

    if (state === 'postponed') {
      pill('postponed', 'Postponed');
      banner('postponed', SVG_CAL, `Postponed to ${EV.newDate}`,
        `${EV.reason || 'Siete has moved this event.'} Your entry moves to the new date automatically: your ${EV.passWord || 'BIB'}, category and T-shirt size stay the same, and we will message every participant. Entries stay open until ${EV.newClose}. <a href="refunds.html#postponed">What a postponement means for refunds</a>`);
      const f = $(`.fact[data-fact="date"]`);
      if (f) f.innerHTML = `<span>New date</span><b>${EV.newDateShort}</b><s>Was ${EV.dateShort}</s>`;
      const fc = $('.fact[data-fact="close"] b'); if (fc) fc.textContent = EV.newCloseShort;
      const c = $('#register .closes'); if (c) c.textContent = `New date ${EV.newDateShort}. Entries close ${EV.newCloseShort}.`;
    }
    if (state === 'cancelled') {
      pill('cancelled', 'Cancelled');
      banner('', SVG_WARN, 'This event is cancelled',
        `${EV.cancelReason || 'Siete has cancelled this event.'} Everyone who paid gets a full refund of their entry fee, as set out in the <a href="refunds.html#cancelled">refund policy</a>. You do not need to apply: Siete will message you on your registered mobile number when the refund is sent.`);
      closeForm(`<h3>Registration closed</h3><div class="big coral">Cancelled</div><p>Paid entries are being refunded in full. Questions about your refund? Call or WhatsApp <a href="tel:+917022721013">+91 70227 21013</a> with your ${EV.passWord || 'BIB'} number.</p><a class="btn btn-primary" href="index.html#events">See other events</a>${shareBtn.replace('Share this event', 'Share the update')}`);
      if (mbar) mbar.remove();
      if (navCta) { navCta.textContent = 'All events'; navCta.href = 'index.html#events'; }
    }
    if (state === 'soldout') {
      pill('full', 'Sold out');
      banner('soldout', SVG_FULL, 'Sold out',
        `All ${fmt(EV.capacity)} ${EV.unit || 'places'} for ${EV.name} are taken. Join the WhatsApp community to hear first when the next ${EV.sport ? EV.sport.toLowerCase() + ' ' : ''}event opens.`);
      closeForm(`<h3>${EV.formTitle || 'Register'}</h3><div class="big coral">Sold out</div><ul class="counts">${(EV.counts || []).map(([n, l]) => `<li data-count="${n}"><b class="n"></b>${l}</li>`).join('')}</ul><p style="margin-top:14px">Every place is taken. New dates and early-bird fees go out on the Siete WhatsApp community first.</p><a class="btn btn-wa" href="${WA_LINK}" target="_blank" rel="noopener">Join the WhatsApp community</a>${shareBtn}<p class="refund" style="margin-top:14px">Already registered? Your ${EV.passWord || 'entry pass'} is in your dashboard.</p>`);
      if (mbar) { mbar.innerHTML = `<div><span>${EV.name}</span><b>Sold out</b></div><a class="btn btn-wa" href="${WA_LINK}" target="_blank" rel="noopener">Get updates</a>`; }
      if (navCta) { navCta.textContent = 'Sold out'; navCta.href = '#register'; }
    }
    if (state === 'opensoon') {
      const when = EV.opensShort || 'soon';
      pill('', `Opens ${when}`);
      closeForm(`<h3>${EV.formTitle || 'Register'}</h3><p class="closes">Entries open ${EV.opensLong || 'soon'}</p><div class="big">Opens ${when}</div><p>The categories and fees are on this page. Join the WhatsApp community and Siete will message you the moment entries open.</p><a class="btn btn-wa" href="${WA_LINK}" target="_blank" rel="noopener">Remind me on WhatsApp</a>${shareBtn}<p class="refund" style="margin-top:14px">${EV.opensNote || 'Places are first come, first served.'}</p>`);
      if (mbar) { mbar.innerHTML = `<div><span>${EV.name}</span><b>Opens ${when}</b></div><a class="btn btn-wa" href="${WA_LINK}" target="_blank" rel="noopener">Remind me</a>`; }
      if (navCta) { navCta.textContent = `Opens ${when}`; navCta.href = '#register'; }
    }

    /* reviewer links in the mock note */
    const note = $('.mock-note');
    if (note && EV.previewStates !== false) {
      const base = location.pathname.split('/').pop();
      const states = EV.previewStates || [['open', 'Open'], ['opensoon', 'Opens soon'], ['postponed', 'Postponed'], ['cancelled', 'Cancelled'], ['soldout', 'Sold out']];
      const row = document.createElement('span'); row.className = 'st';
      row.innerHTML = 'Preview: ' + states.map(([k, l]) => `<a href="${base}?state=${k}"${k === state ? ' aria-current="true"' : ''}>${l}</a>`).join('');
      note.appendChild(row);
    }
  }

  /* ---------- registration: steps, mobile + OTP, waiver, honest pay copy ---------- */
  const reg = $('form#register');
  const agree = $('#agree');
  const PASS = (EV && EV.passWord) || 'BIB';
  if (reg && agree) {
    reg.noValidate = true; // our own inline messages, in field order
    const box = agree.closest('.agree');
    const err = $('#agreeErr');
    const team = $('#team', reg);
    const payBtn = $('.reg-pay button[type=submit]', reg);
    // logged in: the mobile is already verified, so that step is not shown
    const stepNames = me ? ['Choose', 'Pay by UPI', `Get your ${PASS}`] : ['Choose', 'Verify mobile', 'Pay by UPI', `Get your ${PASS}`];
    const STEP = me ? { choose: 0, verify: 0, pay: 1, done: 2 } : { choose: 0, verify: 1, pay: 2, done: 3 };
    const steps = document.createElement('ol'); steps.className = 'reg-steps'; steps.setAttribute('aria-label', 'Registration steps');
    steps.innerHTML = stepNames.map((s, i) => `<li${i === 0 ? ' aria-current="step"' : ''}><b>${i + 1}</b>${s}</li>`).join('');
    steps.style.gridTemplateColumns = `repeat(${stepNames.length}, minmax(0, 1fr))`;
    const closes = $('.closes', reg); (closes || $('h3', reg)).after(steps);
    const setStep = (n) => $$('li', steps).forEach((li, i) => { li.classList.toggle('done', i < n); if (i === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });

    // captain name (team events) + mobile
    const fields = document.createElement('div'); fields.className = 'reg-fields';
    fields.innerHTML = (team ? `<div class="field"><label for="capName">Captain’s name</label><input id="capName" type="text" autocomplete="name" required aria-describedby="capNameErr"><p class="f-err" id="capNameErr" hidden>Enter the captain’s name.</p></div>` : '') +
      `<div class="field"><label for="regMob">${team ? 'Captain’s mobile number' : 'Your mobile number'}</label><div class="ph"><span aria-hidden="true">+91</span><input id="regMob" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="16" required aria-describedby="regMobHint regMobErr"></div><p class="hint" id="regMobHint">We text a 6-digit code to this number before you pay. You also log in with it later.</p><p class="f-err" id="regMobErr" hidden>${MOB_ERR}</p></div>`;
    $('.reg-pay', reg).before(fields);
    // logged in: no OTP needed, show who is registering
    if (me) {
      const mi = $('#regMob'); mi.value = me.mob;
      const capI = $('#capName'); if (capI && me.profile) capI.value = me.profile.name;
      const mf = mi.closest('.field'); mf.hidden = true;
      const who = document.createElement('div'); who.className = 'reg-who';
      who.innerHTML = `<span class="av" aria-hidden="true">${esc(initials(me.profile && me.profile.name) || '7')}</span><span><b>${esc((me.profile && me.profile.name) || 'Logged in')}</b>${prettyMob(me.mob)}. Your ${esc(PASS)} goes to this number.${me.profile && me.profile.name ? `<em class="bib-name">Name on ${esc(PASS)} and certificate: <strong>${esc(me.profile.name)}</strong> · <a href="me.html#profile">Change</a></em>` : ''}</span><a href="#" class="linkish" data-logout>Not you?</a>`;
      mf.before(who);
      if (payBtn) payBtn.textContent = me.profile ? 'Continue to pay' : 'Continue';
      $('[data-logout]', who).addEventListener('click', (ev) => { ev.preventDefault(); acct.logout(); location.reload(); });
    }
    // already registered for this event: show the entry instead of the form
    const have = EV && acct.regFor(EV.id);
    const pending = have && have.status === 'pending';
    if (have) {
      const done = document.createElement('div'); done.className = 'reg-done' + (pending ? ' is-pending' : '');
      done.innerHTML = pending
        ? `<span class="kicker">Payment pending</span><h3>${esc((me.profile && me.profile.name) || 'Your entry')}</h3>
        <p class="small">We haven’t had confirmation from your bank yet. If money left your account it confirms within 30 minutes, or comes back within 5 working days.</p>
        <a class="btn btn-primary" href="me.html?e=${encodeURIComponent(EV.id)}">Check or retry payment ${IC.arrow || ''}</a>`
        : `<span class="kicker">You’re in</span><h3>${esc(have.team || (me.profile && me.profile.name) || 'Your entry')}</h3>
        <dl><div><dt>${esc(PASS)}</dt><dd>${esc(have.pass)}</dd></div><div><dt>Category</dt><dd>${esc(have.cat)}</dd></div></dl>
        <a class="btn btn-primary" href="me.html?e=${encodeURIComponent(EV.id)}">See your ${esc(PASS)} and event details ${IC.arrow || ''}</a>`;
      if (!team) done.insertAdjacentHTML('beforeend', `<button type="button" class="btn btn-line reg-other">Register a family member or friend</button>`);
      [...reg.children].forEach((c) => { c.hidden = true; });
      reg.prepend(done);
      const ro = $('.reg-other', done);
      if (ro) ro.addEventListener('click', () => { done.remove(); [...reg.children].forEach((c) => { c.hidden = false; }); const so = $('#whoNew'); if (so) { so.checked = true; so.dispatchEvent(new Event('change', { bubbles: true })); } const w = $('.reg-whofor'); if (w) w.scrollIntoView({ block: 'start', behavior: SMOOTH }); });
      if (!pending) { const nb = $('.nav-end .btn'); if (nb) { nb.textContent = `Your ${PASS}`; nb.href = `me.html?e=${encodeURIComponent(EV.id)}`; }
      const mb = $('.mbar .btn'); if (mb) { mb.textContent = `View your ${PASS}`; mb.href = `me.html?e=${encodeURIComponent(EV.id)}`; } }
    }

    /* who's taking part: you, someone saved on your account, or someone new (family, friends, children) */
    let whoFor = null; // null = you, 'new' = someone else
    let newPerson = null;
    if (me && !team) {
      const people = me.people || [];
      const inAlready = (pid) => me.regs.some((r) => r.ev === EV.id && (r.person || null) === pid);
      const w = document.createElement('fieldset'); w.className = 'reg-whofor';
      w.innerHTML = `<legend>Who’s taking part?</legend><div class="who-opts">
        <label class="who-opt"><input type="radio" name="whofor" value=""${inAlready(null) ? ' disabled' : ' checked'}><span><b>${esc((me.profile && me.profile.name) || 'Me')}</b>${inAlready(null) ? 'Already registered' : 'You'}</span></label>
        ${people.map((x) => `<label class="who-opt"><input type="radio" name="whofor" value="${esc(x.id)}"${inAlready(x.id) ? ' disabled' : ''}><span><b>${esc(x.name)}</b>${inAlready(x.id) ? 'Already registered' : esc(x.rel || 'Saved person')}</span></label>`).join('')}
        <label class="who-opt"><input type="radio" name="whofor" value="new" id="whoNew"${inAlready(null) && people.every((x) => inAlready(x.id)) ? ' checked' : ''}><span><b>Someone else</b>Family member, child or friend</span></label></div>
        <div class="who-new" hidden>
          <div class="field"><label for="wnName">Their full name, as on the certificate</label><input id="wnName" autocomplete="off" aria-describedby="wnNameErr"><p class="f-err" id="wnNameErr" hidden>Enter their full name.</p></div>
          ${dobField('wnDob')}
          <div class="two">${genderField('wnGender')}<div class="field"><label for="wnRel">They are your</label><select id="wnRel"><option>Son</option><option>Daughter</option><option>Partner</option><option>Parent</option><option>Friend</option><option>Other</option></select></div></div>
          <label class="check-row wn-guard" hidden><input type="checkbox" id="wnGuard"><span>I’m their parent or legal guardian, and I consent to them taking part. <small>Needed for anyone under 18. Asked for every event.</small></span></label>
          <p class="f-err" id="wnGuardErr" hidden>As their parent or guardian, tick to give consent.</p>
          <p class="hint">Their ${esc(PASS)}, receipt and certificate come to your number. Adults can also log in with their own number later.</p>
        </div>
        <label class="check-row wn-guard-saved" hidden><input type="checkbox" id="wsGuard"><span>I’m their parent or legal guardian, and I consent to them taking part in this event.</span></label>
        <p class="f-err" id="wsGuardErr" hidden>Tick to give consent for this event.</p>`;
      const anchor = $('.reg-who', reg); (anchor || fields).after(w);
      const nw = $('.who-new', w), gNew = $('.wn-guard', w), gSaved = $('.wn-guard-saved', w);
      const ageOf = (dob) => (dob ? (Date.now() - new Date(dob + 'T00:00:00')) / 31557600000 : 99);
      const sync = () => {
        const v = ($('input[name=whofor]:checked', w) || {}).value || '';
        whoFor = v || null; nw.hidden = v !== 'new';
        const sp = people.find((x) => x.id === v); gSaved.hidden = !(sp && ageOf(sp.dob) < 18);
        const bn = $('.bib-name strong', reg); if (bn) bn.textContent = v === 'new' ? ($('#wnName').value.trim() || 'their name') : sp ? sp.name : ((me.profile && me.profile.name) || '');
      };
      w.addEventListener('change', sync);
      w.addEventListener('input', (e) => { if (e.target.closest('.dob')) { const d = dobRead('wnDob'); gNew.hidden = !(d && ageOf(d) < 18); } sync(); });
      sync();
    }
    const checkWho = () => {
      $$('#wnGuardErr, #wsGuardErr, #wnNameErr, #wnDobErr').forEach((e) => { e.hidden = true; });
      if (!whoFor) return true;
      const ageOf = (dob) => (Date.now() - new Date(dob + 'T00:00:00')) / 31557600000;
      if (whoFor === 'new') {
        const n = $('#wnName').value.trim(), d = dobRead('wnDob'), g = $('#wnGender').value;
        if (n.length < 2) { fail($('#wnName'), $('#wnNameErr')); return false; }
        if (!d) { $('#wnDobErr').hidden = false; $('#wnDobD').focus(); return false; }
        if (!g) { fail($('#wnGender'), $('#wnGenderErr')); return false; }
        if (ageOf(d) < 18 && !$('#wnGuard').checked) { $('#wnGuardErr').hidden = false; $('#wnGuard').focus(); return false; }
        // saved to the account only once the payment goes through
        newPerson = { id: n.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36).slice(-3), name: n, dob: d, gender: g, rel: $('#wnRel').value };
        return true;
      }
      const sp = (acct.user().people || []).find((x) => x.id === whoFor);
      if (sp && ageOf(sp.dob) < 18 && !$('#wsGuard').checked) { $('#wsGuardErr').hidden = false; $('#wsGuard').focus(); return false; }
      return true;
    };

    /* consent, split in two (DPDP): the waiver and rules, and how your data is used */
    if (!$('#consent', reg)) {
      const c = document.createElement('label'); c.className = 'agree agree-data';
      c.innerHTML = `<input type="checkbox" id="consent" aria-required="true" aria-describedby="consentErr"><span>I agree that Siete uses these details to run this event: my entry and ${esc(PASS)}, timing and results, my certificate, event messages by SMS, and calling my emergency contact if needed. <a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a>.<small>Emergency contacts are deleted 30 days after the event.</small></span>`;
      const e = document.createElement('p'); e.className = 'agree-err'; e.id = 'consentErr'; e.hidden = true; e.textContent = 'Tick to agree to how your details are used.';
      const ae = $('#agreeErr'); ae.after(c); c.after(e);
      $('#consent').addEventListener('change', (ev) => { if (ev.target.checked) { c.classList.remove('err'); e.hidden = true; } });
    }
    if (team) { team.required = true; team.setAttribute('aria-describedby', 'teamErr'); const e = document.createElement('p'); e.className = 'f-err'; e.id = 'teamErr'; e.hidden = true; e.textContent = 'Give your team a name.'; team.after(e); }

    // WhatsApp opt-in is optional
    const waTxt = $('.wa-opt > span:last-child > span', reg); if (waTxt && !/Optional/.test(waTxt.textContent)) waTxt.insertAdjacentHTML('afterbegin', `<em>Optional.</em> `);

    // tee size required, size chart toggle
    const sizes = $('.sizes', reg);
    if (sizes) {
      const e = document.createElement('p'); e.className = 'f-err'; e.id = 'teeErr'; e.hidden = true; e.textContent = 'Pick a T-shirt size.'; sizes.appendChild(e);
      $$('input', sizes).forEach((i) => i.addEventListener('change', () => { e.hidden = true; sizes.classList.remove('err'); }));
      const t = $('.size-toggle', sizes), chart = $('#sizeChart');
      if (t && chart) t.addEventListener('click', () => { const o = chart.hidden; chart.hidden = !o; t.setAttribute('aria-expanded', String(o)); });
    }

    const fail = (input, errEl, wrap) => {
      if (errEl) errEl.hidden = false; (wrap || input).classList.add('err'); input.setAttribute('aria-invalid', 'true');
      input.scrollIntoView({ block: 'center', behavior: SMOOTH }); input.focus({ preventScroll: true });
    };
    const clear = (input, errEl, wrap) => { if (errEl) errEl.hidden = true; (wrap || input).classList.remove('err'); input.removeAttribute('aria-invalid'); };
    const mob = $('#regMob'), mobErr = $('#regMobErr'), cap = $('#capName');
    mob.addEventListener('input', () => { mob.value = mob.value.replace(/\D/g, '').slice(0, 10); if (/^[6-9]\d{9}$/.test(mob.value)) clear(mob, mobErr, mob.closest('.ph')); });
    if (cap) cap.addEventListener('input', () => cap.value.trim() && clear(cap, $('#capNameErr')));
    if (team) team.addEventListener('input', () => team.value.trim() && clear(team, $('#teamErr')));
    agree.addEventListener('change', () => { if (agree.checked) { box.classList.remove('err'); agree.removeAttribute('aria-invalid'); if (err) err.hidden = true; } });

    let stage = 'details';
    const amtNow = () => { const t = $('.total b', reg); return t ? t.textContent : ''; };
    // pay (mocked): Razorpay checkout, then the entry is saved and the participant lands on their pass
    const pay = () => {
      stage = 'paying'; setStep(STEP.pay); payBtn.disabled = true; payBtn.textContent = 'Opening UPI…'; document.body.classList.add('reg-active');
      toast('Mockup: Razorpay’s UPI screen opens here. Payment succeeds in this demo.');
      setTimeout(() => {
        const cat = $('.picker input:checked', reg);
        const tee = sizes && $('input:checked', sizes);
        const isTeam = !!team;
        const pass = isTeam ? 'T-0' + (22 + Math.floor(Math.random() * 9)) : String(1100 + Math.floor(Math.random() * 800)).padStart(4, '0');
        const first = !acct.user() || !acct.user().regs.length;
        const u = acct.update((usr) => {
          if (whoFor === 'new' && newPerson) { usr.people = usr.people || []; usr.people.push(newPerson); whoFor = newPerson.id; }
          const per = whoFor && (usr.people || []).find((x) => x.id === whoFor);
          const ageP = per ? (Date.now() - new Date(per.dob + 'T00:00:00')) / 31557600000 : 99;
          usr.regs = usr.regs.filter((r) => !(r.ev === EV.id && (r.person || null) === (whoFor || null)));
          usr.regs.unshift({ id: 'r-' + EV.id + (per ? '-' + per.id : ''), ev: EV.id, name: EV.name, ...(per ? { person: per.id } : {}), ...(per && ageP < 18 ? { guardian: { by: (usr.profile && usr.profile.name) || '', at: new Date().toISOString().slice(0, 10) } } : {}),
            utr: String(430000000000 + Math.floor(Math.random() * 9e9)), consent: { waiver: true, data: true, at: new Date().toISOString() },
            holder: per ? per.name : (usr.profile && usr.profile.name) || '', passWord: PASS, cat: cat ? cat.dataset.n : 'Entry', pass, tee: tee ? tee.value || tee.id.replace(/^t/, '') : null,
            amount: Number(amtNow().replace(/\D/g, '')) || 0, paid: new Date().toISOString(), payId: 'pay_Demo' + Math.random().toString(36).slice(2, 8), wa: !!($('#waOpt') && $('#waOpt').checked),
            ...(isTeam ? { team: team.value.trim(), captain: true, players: [{ name: (usr.profile && usr.profile.name) || $('#capName').value.trim(), mob: usr.mob, st: 'in', you: true }] } : {}) });
        });
        setStep(STEP.done); buzz(20);
        if (u) location.href = `me.html?e=${encodeURIComponent(EV.id)}${whoFor ? '&p=' + encodeURIComponent(whoFor) : ''}&new=1${first ? '&first=1' : ''}`;
      }, 1600);
    };
    const profileStage = () => {
      stage = 'profile'; setStep(STEP.verify); document.body.classList.add('reg-active');
      const o = $('.otp', reg); if (o) o.remove();
      const pr = (acct.user() && acct.user().profile) || {};
      const p = document.createElement('fieldset'); p.className = 'reg-profile';
      const capV = cap ? cap.value.trim() : '';
      p.innerHTML = `<legend>${team ? 'Captain’s details' : 'Participant details'}</legend><p class="hint">Saved to your account, so you only fill this once.</p>
        <div class="field"><label for="pfName">Full name, as on the certificate</label><input id="pfName" autocomplete="name" value="${esc(capV)}" aria-describedby="pfNameErr"><p class="f-err" id="pfNameErr" hidden>Enter your full name.</p></div>
        <div class="field"><label for="pfEmail">Email</label><input id="pfEmail" type="email" autocomplete="email" value="${esc(pr.email || '')}" aria-describedby="pfEmailErr"><p class="f-err" id="pfEmailErr" hidden>Enter an email address, like name@example.com.</p></div>
        ${dobField('pfDob', pr.dob)}
        ${genderField('pfGender', pr.gender)}
        <div class="two"><div class="field"><label for="pfEc">Emergency contact</label><input id="pfEc" autocomplete="off" placeholder="Name" value="${esc(pr.ecName || '')}" aria-describedby="pfEcErr"></div>
        <div class="field"><label for="pfEcMob">Their mobile</label><div class="ph"><span aria-hidden="true">+91</span><input id="pfEcMob" type="tel" inputmode="numeric" maxlength="16" value="${esc(pr.ecMob || '')}" aria-describedby="pfEcErr"></div></div></div>
        <p class="f-err" id="pfEcErr" hidden>Add a name and a 10-digit number for someone we can call on the day.</p>`;
      payBtn.before(p);
      payBtn.textContent = `Pay ${amtNow()} by UPI`;
      $('#pfName').focus();
    };
    const checkProfile = () => {
      const v = (id) => $('#' + id).value.trim();
      const order = [['pfName', 'pfNameErr', () => v('pfName').length > 1], ['pfEmail', 'pfEmailErr', () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('pfEmail'))],
        ['pfDobD', 'pfDobErr', () => !!dobRead('pfDob')], ['pfGender', 'pfGenderErr', () => !!v('pfGender')], ['pfEc', 'pfEcErr', () => v('pfEc').length > 1], ['pfEcMob', 'pfEcErr', () => /^[6-9]\d{9}$/.test(v('pfEcMob'))]];
      $$('.reg-profile .f-err', reg).forEach((e) => { e.hidden = true; }); $$('.reg-profile [aria-invalid]', reg).forEach((e) => e.removeAttribute('aria-invalid'));
      for (const [id, err, ok] of order) if (!ok()) { const el = $('#' + id); fail(el, $('#' + err), el.closest('.ph') || el); return false; }
      // merge, so fields this form does not ask for (city) are kept
      acct.update((u) => { const old = u.profile || {}; u.profile = { ...old, name: v('pfName'), email: v('pfEmail'), dob: dobRead('pfDob'), gender: v('pfGender'), ecName: v('pfEc'), ecMob: v('pfEcMob'), tee: (sizes && ($('input:checked', sizes) || {}).value) || old.tee || '' }; });
      return true;
    };
    reg.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (stage === 'paying') return;
      if (stage === 'profile') { if (checkProfile()) pay(); return; }
      if (stage === 'otp') {
        const otp = $('#regOtp');
        if (!/^\d{6}$/.test(otp.value)) { fail(otp, $('#regOtpErr')); return; }
        const u = acct.login(mob.value); buzz();
        if (acct.regFor(EV.id)) { location.reload(); return; }
        if (u.profile) pay(); else profileStage();
        return;
      }
      if (team && !team.value.trim()) return fail(team, $('#teamErr'));
      if (sizes && !$('input:checked', sizes)) { const e = $('#teeErr'); e.hidden = false; sizes.classList.add('err'); sizes.scrollIntoView({ block: 'center', behavior: SMOOTH }); $('input', sizes).focus({ preventScroll: true }); return; }
      if (cap && !cap.value.trim()) return fail(cap, $('#capNameErr'));
      if (!/^[6-9]\d{9}$/.test(mob.value)) return fail(mob, mobErr, mob.closest('.ph'));
      if (!checkWho()) return;
      if (!agree.checked) { agree.setAttribute('aria-invalid', 'true'); return fail(agree, err, box); }
      const cs = $('#consent'); if (cs && !cs.checked) { cs.setAttribute('aria-invalid', 'true'); return fail(cs, $('#consentErr'), cs.closest('.agree')); }
      // logged in: mobile already verified
      if (me) { if (me.profile) pay(); else profileStage(); return; }
      // OTP stage
      stage = 'otp'; setStep(STEP.verify); document.body.classList.add('reg-active');
      const total = $('.total b', reg); const amt = total ? total.textContent : '';
      const o = document.createElement('div'); o.className = 'field otp';
      o.innerHTML = `<label for="regOtp">Enter the 6-digit code sent to +91 ${mob.value.slice(0, 5)} ${mob.value.slice(5)}</label><input id="regOtp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="regOtpErr"><p class="f-err" id="regOtpErr" hidden>Enter the 6 digits from the SMS.</p><button type="button" class="linkish" id="chgMob">Change number</button>`;
      payBtn.before(o);
      payBtn.textContent = 'Verify and continue';
      const otp = $('#regOtp'); otp.addEventListener('input', () => { otp.value = otp.value.replace(/\D/g, '').slice(0, 6); if (otp.value.length === 6) clear(otp, $('#regOtpErr')); });
      otp.focus();
      $('#chgMob').addEventListener('click', () => { o.remove(); stage = 'details'; setStep(0); document.body.classList.remove('reg-active'); payBtn.textContent = 'Continue: verify mobile'; mob.focus(); });
      toast('Mockup: a code would be sent by SMS now. Type any 6 digits.');
    });

    // keep the pay-step copy in sync when the total changes (picker)
    $$('.picker input', reg).forEach((i) => i.addEventListener('change', () => { if (stage === 'profile') payBtn.textContent = `Pay ${$('.total b', reg).textContent} by UPI`; }));

    // sticky phone bar hides while the form's own pay button is on screen
    const payArea = $('.reg-pay', reg), mbarEl = $('.mbar');
    if (payArea && mbarEl && 'IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => document.body.classList.toggle('pay-visible', e.isIntersecting), { threshold: 0.25 }).observe(payArea);
    }
  }

  /* ---------- after you pay (event pages) ---------- */
  if (EV && $('#rules') && !$('.after-pay') && document.body.dataset.state !== 'cancelled') {
    const team = !!$('#team');
    const s = document.createElement('section'); s.className = 'after-pay'; s.setAttribute('aria-labelledby', 'apTitle');
    s.innerHTML = `<h2 id="apTitle">After you pay</h2><ol>
      <li><b>Within a minute</b><span>Your ${PASS} number by SMS, WhatsApp and email, with a receipt.</span></li>
      ${team ? `<li><b>Before entries close</b><span>The captain adds players by phone number. Each player confirms with a code and accepts the waiver.</span></li>` : ''}
      <li><b>3 days before</b><span>A reminder with kit collection or check-in details, and the day’s timings.</span></li>
      <li><b>On the day</b><span>Show your ${PASS} on your phone or printed. Siete staff check you in.</span></li>
      <li><b>Within 48 hours of results</b><span>Your certificate, ready to download with your ${PASS} and mobile, no login needed.</span></li></ol>`;
    const faq = $('.ev-faq'); (faq || $('#rules')).before(s);
  }

  /* ---------- rules fold on phones ---------- */
  const rulesBox = $('#rules .rules');
  if (rulesBox && matchMedia('(max-width: 700px)').matches) {
    const items = $$('.rule', rulesBox);
    if (items.length > 2) {
      rulesBox.classList.add('folded');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-out-dark more-rules'; b.setAttribute('aria-expanded', 'false');
      b.textContent = `Show all ${items.length} rules`;
      b.addEventListener('click', () => { rulesBox.classList.remove('folded'); b.remove(); items[2].setAttribute('tabindex', '-1'); items[2].focus(); });
      rulesBox.after(b);
    }
  }

  /* ---------- hero videos: load the right size after the page, pause button ---------- */
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slow = (() => { const c = navigator.connection; return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))); })();
  const loadVideos = () => $$('video[data-src]').forEach((v) => {
    if (slow) return; // poster only on Data Saver or slow networks
    v.src = (innerWidth <= 700 && v.dataset.srcSm) ? v.dataset.srcSm : v.dataset.src;
    v.removeAttribute('data-src');
    if (v.hasAttribute('autoplay') && !reduceMotion) v.play().catch(() => {});
  });
  if (document.readyState === 'complete') loadVideos(); else addEventListener('load', loadVideos);
  const evVid = $('.ev-hero video');
  if (evVid) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vid-toggle';
    const set = (paused) => { b.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video'); b.innerHTML = paused ? IC.play : IC.pause; };
    set(reduceMotion || slow);
    b.addEventListener('click', () => { if (evVid.paused) { evVid.play().catch(() => {}); set(false); } else { evVid.pause(); set(true); } });
    $('.ev-hero').appendChild(b);
  }

  /* ---------- policy table of contents ---------- */
  const toc = $$('.toc a');
  if (toc.length && 'IntersectionObserver' in window) {
    const map = new Map(toc.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { toc.forEach((a) => a.classList.remove('on')); const a = map.get(e.target.id); if (a) a.classList.add('on'); }
    }), { rootMargin: '-20% 0px -70% 0px' });
    $$('.prose h2[id]').forEach((h) => io.observe(h));
  }

  /* live counts leave the facts strip and sit as one line under it */
  $$('.ev-hero .facts').forEach((fx) => {
    const cs = $$('.fact[data-count]', fx).filter((f) => Number(f.dataset.count) > 0);
    if (!cs.length) return;
    const p = document.createElement('p'); p.className = 'fact-counts';
    p.innerHTML = cs.map((f) => `<b>${fmt(f.dataset.count)}</b> ${$('span', f).textContent.toLowerCase()}`).join('<i aria-hidden="true">·</i>');
    cs.forEach((f) => f.remove()); fx.after(p);
  });

  applyCounts();
  /* ======================= app shell: install, tab bar, offline ======================= */
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  document.documentElement.classList.toggle('is-app', standalone);
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let deferredPrompt = null;
  const DISMISS_KEY = 'siete.install.dismissed';
  const installed = () => standalone || localStorage.getItem('siete.installed') === '1';
  const snoozed = () => Number(localStorage.getItem(DISMISS_KEY) || 0) > Date.now() - 7 * 864e5;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });
  addEventListener('appinstalled', () => { deferredPrompt = null; localStorage.setItem('siete.installed', '1'); $$('.install-card').forEach((x) => { x.hidden = true; }); toast('Siete is on your home screen.'); });

  const APPI = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
    events: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h3M8 17h6"/></svg>',
    pass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a3 3 0 0 0 0 6v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a3 3 0 0 0 0-6z"/><path d="M14 4v3M14 11v2M14 17v3"/></svg>',
    results: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
  };

  /* bottom sheet (install steps) */
  function appSheet(title, html, opts = {}) {
    return new Promise((resolve) => {
    const bd = document.createElement('div'); bd.className = 'sheet-bd';
    bd.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="shT"><span class="grab" aria-hidden="true"></span><h2 id="shT">${title}</h2>${html}${opts.confirm
          ? `<div class="sheet-acts"><button type="button" class="btn ${opts.danger ? 'btn-danger' : 'btn-primary'}" data-ok>${opts.confirm}</button><button type="button" class="btn btn-line" data-close>${opts.cancel || 'Cancel'}</button></div>`
          : '<button type="button" class="btn btn-primary btn-block" data-close>Got it</button>'}</div>`;
    document.body.appendChild(bd);
    const prev = document.activeElement;
    let unHist = null, result = false;
    const close = (fromPop) => {
      bd.classList.remove('on'); setTimeout(() => bd.remove(), 250); removeEventListener('keydown', esc);
      if (unHist && fromPop !== true) unHist(); unHist = null;
      $$('main, header, footer, .tabbar, .mbar').forEach((el) => { el.inert = false; });
      if (prev && prev.isConnected) prev.focus({ preventScroll: true });
      resolve(result);
    };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    bd.addEventListener('click', (e) => { if (e.target.closest('[data-ok]')) { result = true; close(); } else if (e.target === bd || e.target.closest('[data-close]')) close(); });
    addEventListener('keydown', esc);
    $$('main, header, footer, .tabbar, .mbar').forEach((el) => { el.inert = true; });
    unHist = ovHistory(() => close(true));
    requestAnimationFrame(() => { bd.classList.add('on'); ((opts.danger && $('[data-close]', bd)) || $('[data-ok]', bd) || $('[data-close]', bd)).focus(); });
  });
  }
  const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/i.test(navigator.userAgent);
  async function install() {
    if (inApp) {
      appSheet('Open in your browser to install', `<p class="sheet-p">You opened this link inside another app, which can’t add Siete to your home screen.</p><ol class="steps-i">
        <li>${APPI.dots}<span>Tap the <b>menu</b> (••• or ⋮) at the top</span></li>
        <li>${APPI.share}<span>Choose <b>Open in Chrome</b> or <b>Open in Safari</b></span></li>
        <li><img src="icons/icon-192.png" alt="" width="28" height="28"><span>Then tap <b>Install</b> on the card again</span></li></ol>`);
      return;
    }
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice; deferredPrompt = null;
      if (outcome === 'accepted') localStorage.setItem('siete.installed', '1');
      return;
    }
    if (isIOS) {
      appSheet('Add Siete to your home screen', `<ol class="steps-i">
        <li>${APPI.share}<span>Tap <b>Share</b> in Safari’s toolbar. On newer iPhones, tap <b>•••</b> first, then <b>Share</b>.</span></li>
        <li>${APPI.plus}<span>Scroll down and tap <b>Add to Home Screen</b></span></li>
        <li><img src="icons/icon-192.png" alt="" width="28" height="28"><span>Tap <b>Add</b>. Siete opens like an app, full screen.</span></li></ol>`);
    } else {
      appSheet('Install the Siete app', `<ol class="steps-i">
        <li>${APPI.dots}<span>Open your browser’s <b>menu</b> (the three dots)</span></li>
        <li>${APPI.plus}<span>Tap <b>Install app</b> or <b>Add to Home screen</b></span></li>
        <li><img src="icons/icon-192.png" alt="" width="28" height="28"><span>Siete appears with your other apps and opens full screen.</span></li></ol>`);
    }
  }
  function installCard(where, pos = 'afterbegin', opts = {}) {
    if (!where || installed() || snoozed()) return null;
    const c = document.createElement('div'); c.className = 'install-card'; c.setAttribute('role', 'region'); c.setAttribute('aria-label', 'Install the Siete app');
    c.innerHTML = `<img src="icons/icon-192.png" alt="" width="52" height="52"><div><b>${opts.title || 'Get the Siete app'}</b><span>${opts.text || 'Your pass on your home screen. Opens offline at the venue once you’ve viewed it.'}</span></div><button type="button" class="btn btn-primary" data-install>Install</button><button type="button" class="ic-x" aria-label="Not now">${X_ICON}</button>`;
    $('[data-install]', c).addEventListener('click', install);
    $('.ic-x', c).addEventListener('click', () => { localStorage.setItem(DISMISS_KEY, String(Date.now())); c.remove(); });
    where.insertAdjacentElement(pos, c);
    return c;
  }

  /* bottom tab bar (phones) */
  if (nav && !$('.tabbar')) {
    const file = location.pathname.split('/').pop() || 'index.html';
    const EVENT_PAGES = ['event.html', 'football.html', 'badminton.html', 'cricket.html', 'swimming.html', 'mma.html'];
    const cur = file === 'index.html' ? (location.hash === '#events' ? 'events' : 'home')
      : EVENT_PAGES.includes(file) ? 'events' : ['me.html', 'login.html'].includes(file) ? 'me' : file === 'results.html' ? 'results' : '';
    const items = [['home', 'Home', 'index.html'], ['events', 'Events', file === 'index.html' ? '#events' : 'index.html#events'],
      ['me', me ? 'My events' : 'Log in', me ? 'me.html' : 'login.html?next=me.html'], ['results', 'Results', 'results.html']];
    const tb = document.createElement('nav'); tb.className = 'tabbar'; tb.setAttribute('aria-label', 'Main');
    tb.innerHTML = items.map(([k, l, h]) => `<a href="${h}" data-k="${k}"${k === cur ? ' aria-current="page"' : ''}>${k === 'me' ? APPI.pass : APPI[k]}<span>${l}</span></a>`).join('') +
      `<button type="button" data-k="menu" aria-expanded="false" aria-controls="mMenu">${APPI.menu}<span>More</span></button>`;
    document.body.appendChild(tb); document.body.classList.add('has-tabbar');
    if (file === 'index.html') addEventListener('hashchange', () => $$('a', tb).forEach((a) => { const on = a.dataset.k === (location.hash === '#events' ? 'events' : 'home'); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }));
    const mt = $('[data-k="menu"]', tb);
    mt.addEventListener('click', () => { const b = $('.menu-btn'); if (b) b.click(); });
    const mbtn = $('.menu-btn');
    if (mbtn) new MutationObserver(() => mt.setAttribute('aria-expanded', mbtn.getAttribute('aria-expanded') || 'false')).observe(mbtn, { attributes: true, attributeFilter: ['aria-expanded'] });
  }
  // install link in the phone menu
  const mb = $('.menu-btn');
  if (mb) mb.addEventListener('click', () => setTimeout(() => {
    const more = $('#mMenu .m-more'); if (!more || installed() || $('[data-install]', more)) return;
    const a = document.createElement('button'); a.type = 'button'; a.className = 'linkish m-install'; a.dataset.install = ''; a.innerHTML = `<img src="icons/icon-192.png" alt="" width="22" height="22">Install the Siete app`;
    a.addEventListener('click', install); more.prepend(a);
  }, 0));

  /* save this page's own CSS, JS and font files for offline use (the worker only saves what it has seen) */
  if ('caches' in window && /^https?:$/.test(location.protocol)) addEventListener('load', () => setTimeout(async () => {
    try {
      const c = await caches.open('siete-v3');
      const urls = [...$$('link[rel="stylesheet"]').map((l) => l.href), ...$$('script[src]').map((x) => x.src),
        ...performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /fonts\.gstatic\.com/.test(n))];
      await Promise.all(urls.map(async (u) => { if (await c.match(u)) return; const same = new URL(u).origin === location.origin; const r = await fetch(u, same ? {} : { mode: 'no-cors' }); if (r.ok || r.type === 'opaque') await c.put(u, r); }));
    } catch (e) { /* offline or storage full */ }
  }, 1500));

  /* offline */
  const netState = () => document.documentElement.classList.toggle('offline', !navigator.onLine);
  netState();
  addEventListener('offline', () => { netState(); toast('You’re offline. Your passes still open in My events.'); });
  addEventListener('online', () => { netState(); toast('Back online.'); });

  window.SIETE = { applyCounts, toast, openShare, IC, acct, prettyMob, initials, esc, fmt, installCard, install, standalone, sheet: appSheet,
    normMob, MOB_ERR, genderField, dobField, dobRead, normG, buzz, ovHistory, X_ICON, SMOOTH };
})();
