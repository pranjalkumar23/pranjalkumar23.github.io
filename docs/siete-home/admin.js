/* Siete admin panel (mockup). admin.html, one page with a hash router.
   Reads the shared catalogue (catalogue.js), real entries made in this browser (window.SIETE.acct) and the staff desk's
   scans ('siete.desk.v1'), plus seeded sample entries so the numbers look like a live season.
   Admin changes are saved in localStorage 'siete.admin.v1'. Event status changes there are read by catalogue.js
   (participant app) and site.js (public event pages). Real build: Firebase Auth with staff roles, Firestore,
   Razorpay webhooks, Cloud Functions for refunds, DLT SMS and the WhatsApp Business API. */
(() => {
  const S = window.SIETE; if (!S) return;
  const { acct, toast, esc, prettyMob } = S;
  const CAT = window.SIETE_CATALOGUE || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const inr = (n) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(Number(n) || 0)).toLocaleString('en-IN');
  const num = (n) => Number(n || 0).toLocaleString('en-IN');
  const root = $('#adm');
  const KEY = 'siete.admin.v1';
  const WHO = 'siete.admin.who';
  const DESK = 'siete.desk.v1';

  /* ---------- dates (the participant app's ?asof= preview date applies here too) ---------- */
  const TODAY = (() => { try { const a = sessionStorage.getItem('siete.asof'); if (a) return a; } catch (e) { /* */ } return new Date().toISOString().slice(0, 10); })();
  const D = (iso) => new Date(iso.slice(0, 10) + 'T00:00:00');
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const longDate = (iso) => { const d = D(iso); return `${DAYL[d.getDay()]} ${d.getDate()} ${MONL[d.getMonth()]} ${d.getFullYear()}`; };
  const shortDay = (iso) => { const d = D(iso); return `${DAYL[d.getDay()].slice(0, 3)} ${d.getDate()} ${MON[d.getMonth()]}`; };
  const dm = (iso) => { if (!iso) return ''; const d = D(iso); return `${d.getDate()} ${MON[d.getMonth()]}`; };
  const dmy = (iso) => { if (!iso) return ''; const d = D(iso); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
  const hm = (iso) => { if (!iso || iso.length < 16) return ''; let h = +iso.slice(11, 13); const m = iso.slice(14, 16); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return `${h}:${m} ${ap}`; };
  const addDays = (iso, n) => { const d = new Date(iso.slice(0, 10) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const dayDiff = (iso) => Math.round((D(iso) - D(TODAY)) / 864e5);
  const nowIso = () => { const n = new Date(); return TODAY + 'T' + String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0') + ':00'; };

  /* ---------- admin store ---------- */
  const A = {
    load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
    save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* private mode */ } },
    update(fn) { const d = this.load(); fn(d); this.save(d); return d; },
  };
  const ICO = {
    dash: '<path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 4v3h6V4z"/>',
    events: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    regs: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    pay: '<rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M2.5 10h19M6.5 15h4"/>',
    refund: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.7"/><path d="M4 4v4.7h4.7"/><path d="M12 8v4l2.5 2"/>',
    teams: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.8-3.4 3.2-5.2 6-5.2s5.2 1.8 6 5.2"/><path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.6c1.6.7 2.6 2.4 3 5.4"/>',
    results: '<path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 13v4M8 20h8M9.5 17h5"/>',
    msg: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    checkin: '<path d="M4 7V4h3M17 4h3v3M20 17v3h-3M7 20H4v-3"/><path d="M8 12.5l2.5 2.5L16 9.5"/>',
    staff: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    up: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    alert: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    out: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  };
  const ic = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
  const chip = (k, t) => `<span class="st st-${k}">${esc(t)}</span>`;

  /* ---------- per-event admin data (prices, capacity, windows) ---------- */
  const META0 = {
    sr10k: { cap: 1200, unit: 'places', n: 486, cats: [['10K run', 1199, 0.5], ['5K run', 899, 0.35], ['3K fun run', 599, 0.15]], opened: '2026-11-20', closes: '2027-01-14', site: 'open', city: 'Bengaluru', pass0: 1001 },
    '5sc': { cap: 32, unit: 'teams', n: 20, cats: [['Open division', 6000, 1]], opened: '2026-11-25', closes: '2027-01-24', site: 'open', city: 'Bengaluru' },
    shuttle: { cap: 160, unit: 'entries', n: 159, cats: [['Singles', 699, 0.7], ['Doubles (per pair)', 1199, 0.3]], opened: '2026-11-10', closes: '2026-12-05', site: 'soldout', city: 'Mumbai', pass0: 301 },
    bcl: { cap: 24, unit: 'teams', n: 0, cats: [['Open', 9000, 1]], opened: '2027-01-05', closes: '2027-02-28', site: 'opensoon', city: 'Bengaluru' },
    splash: { cap: 200, unit: 'places', n: 72, cats: [['1,500 m swim', 899, 0.55], ['500 m swim', 599, 0.45]], opened: '2026-12-01', closes: '2027-02-14', site: 'open', city: 'Mumbai', pass0: 1101 },
    fno: { cap: 40, unit: 'places', n: 0, cats: [['Amateur bout', 1500, 1]], opened: '2027-01-10', closes: '2027-03-01', site: 'opensoon', city: 'Bengaluru' },
    trail21: { cap: 300, unit: 'places', n: 142, cats: [['21K trail', 1499, 0.6], ['10K trail', 999, 0.4]], opened: '2026-10-15', closes: '2027-01-17', site: 'cancelled', city: 'Bengaluru', pass0: 501 },
    'mon10k-26': { cap: 1500, unit: 'places', finished: 1480, cats: [['10K run', 999, 1]], site: 'finished', revenue: 1386000 },
    'diwali-25': { cap: 1000, unit: 'places', finished: 960, cats: [['5K run', 599, 1]], site: 'finished', revenue: 575040 },
  };
  const ov = () => A.load();
  const metaOf = (id) => Object.assign({}, META0[id] || { cap: 100, unit: 'places', n: 0, cats: [['Open', 0, 1]], site: 'draft' }, ((ov().events || {})[id] || {}).meta || {});
  const STL = { draft: ['muted', 'Draft'], opensoon: ['muted', 'Opens soon'], open: ['ok', 'Open'], soldout: ['warn', 'Sold out'], postponed: ['warn', 'Postponed'], cancelled: ['bad', 'Cancelled'], finished: ['muted', 'Finished'] };
  const statusOf = (id) => {
    const o = (ov().events || {})[id] || {};
    if (o.status) return o.status;
    const e = CAT[id] || {};
    if (e.past) return 'finished';
    if (e.status === 'postponed' || e.status === 'cancelled' || e.status === 'draft') return e.status;
    return metaOf(id).site || 'open';
  };
  const evIds = () => Object.keys(CAT);
  const liveIds = () => evIds().filter((id) => !['finished', 'cancelled', 'draft'].includes(statusOf(id)));

  /* ---------- sample entries (seeded, so every reload shows the same season) ---------- */
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const FM = ['Aarav', 'Vihaan', 'Arjun', 'Rohan', 'Karthik', 'Siddharth', 'Aditya', 'Nikhil', 'Rahul', 'Varun', 'Pranav', 'Harsh', 'Kunal', 'Manish', 'Suresh', 'Abhishek', 'Imran', 'Farhan', 'Joel', 'Ravi', 'Tejas', 'Akash', 'Yash', 'Gaurav', 'Vikram', 'Naveen', 'Anand', 'Deepak', 'Mohit', 'Sameer'];
  const FF = ['Ananya', 'Diya', 'Isha', 'Kavya', 'Meera', 'Nisha', 'Pooja', 'Riya', 'Sneha', 'Tanvi', 'Shreya', 'Aditi', 'Divya', 'Lakshmi', 'Sana', 'Ayesha', 'Neha', 'Priyanka', 'Swati', 'Anjali', 'Fatima', 'Gayatri', 'Harini', 'Jyoti', 'Kriti', 'Madhu', 'Nandini', 'Radhika', 'Sonal', 'Zoya'];
  const LN = ['Sharma', 'Iyer', 'Reddy', 'Nair', 'Rao', 'Patil', 'Gupta', 'Menon', 'Khan', 'Shetty', 'Joshi', 'Kulkarni', 'Desai', 'Bhat', 'Pillai', 'Das', 'Mehta', 'Singh', 'Hegde', 'Kamath', 'Fernandes', 'Kapoor', 'Verma', 'Naidu', 'Chopra', 'Banerjee', 'Ali', 'Thomas', 'Mishra', 'Agarwal'];
  const TEAMN = ['Koramangala Kickers', 'Indiranagar FC', 'Whitefield Wanderers', 'JP Nagar Juniors', 'BTM Blasters', 'Jayanagar United', 'Marathahalli Mavericks', 'Electronic City Eagles', 'Hebbal Hawks', 'Yelahanka Yodhas', 'Bellandur Bulls', 'Sarjapur Strikers FC', 'Malleswaram Magic', 'Basavanagudi Boys', 'Ulsoor Rovers', 'Domlur Dynamos', 'Banashankari Bees', 'Frazer Town FC', 'Rajajinagar Royals', 'Kalyan Nagar Knights'];
  const TEES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const realPasses = new Set();
  const realRows = () => {
    const out = []; const d = acct.load();
    Object.values(d.users || {}).forEach((u) => (u.regs || []).forEach((r) => {
      const ev = CAT[r.ev]; if (!ev || ev.past) return;
      if (ev.team && !r.captain) return; // players who joined a team: counted in the team, not as an entry
      if (r.pass) realPasses.add(r.ev + '|' + r.pass);
      const p = u.profile || {}; const per = r.person ? (u.people || []).find((x) => x.id === r.person) : null;
      out.push({ id: 'u-' + u.mob + '-' + r.id, rid: r.id, real: true, ev: r.ev, name: r.holder || (per && per.name) || p.name || 'New participant', mob: u.mob, g: (per || p).gender || '', city: p.city || '', cat: r.cat, amount: r.amount || 0, paid: r.paid, payId: r.payId, utr: r.utr || '', pass: r.pass, tee: r.tee, team: r.team || '', players: r.players, st: r.status === 'pending' ? 'pending' : 'paid', refund: r.refund || null, person: per ? per.rel : '', guardian: r.guardian || null });
    }));
    return out;
  };
  const genRows = () => {
    const rows = [];
    Object.entries(META0).forEach(([id, m]) => {
      if (!m.n || !CAT[id]) return;
      const r = rng([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
      const ev = CAT[id]; let pn = m.pass0 || 1;
      const span = Math.max(1, Math.round((D(id === 'trail21' ? '2026-12-17' : '2026-12-21') - D(m.opened)) / 864e5));
      for (let i = 0; i < m.n; i++) {
        const f = r() < (id === 'fno' ? 0.15 : 0.44); const first = pick(r, f ? FF : FM); const last = pick(r, LN);
        let x = r(), cat = m.cats[0]; for (const c of m.cats) { if (x < c[2]) { cat = c; break; } x -= c[2]; }
        // registrations bunch up after launch and near the end
        const t = Math.pow(r(), 0.8); const day = addDays(m.opened, Math.min(span, Math.floor(t * (span + 1))));
        const paid = `${day}T${String(6 + Math.floor(r() * 16)).padStart(2, '0')}:${String(Math.floor(r() * 60)).padStart(2, '0')}:00`;
        const mob = String(pick(r, [9, 8, 7, 6])) + String(Math.floor(r() * 1e9)).padStart(9, '0');
        let pass;
        if (ev.team) { do { pass = 'T-' + String(pn++).padStart(3, '0'); } while (realPasses.has(id + '|' + pass)); }
        else { do { pass = String(pn++).padStart(4, '0'); } while (realPasses.has(id + '|' + pass)); }
        const q = r(); const st = day >= '2026-12-20' && q < 0.04 ? 'pending' : q > 0.988 ? 'failed' : 'paid';
        const row = { id: `s-${id}-${i}`, ev: id, name: `${first} ${last}`, mob, g: f ? 'Female' : 'Male', age: 16 + Math.floor(r() * 40), city: m.city, cat: cat[0], amount: cat[1], paid, payId: 'pay_' + Math.floor(r() * 36 ** 8).toString(36).padStart(8, '0').toUpperCase(), utr: st === 'paid' ? String(43e10 + Math.floor(r() * 9e9)) : '', pass: st === 'paid' ? pass : null, tee: pick(r, TEES), st };
        if (ev.team) {
          const total = 5 + Math.floor(r() * 4); const conf = Math.max(2, total - Math.floor(r() * 4));
          row.team = TEAMN[i % TEAMN.length]; row.squad = { total, conf, waivers: Math.max(0, conf - (r() < 0.3 ? 1 : 0)) };
          row.cat = 'Open division';
        }
        if (id === 'trail21' && st === 'paid') row.refund = r() < 0.82 ? { status: 'done', amount: cat[1], at: r() < 0.5 ? '2026-12-20' : '2026-12-21', ref: 'rfnd_' + Math.floor(r() * 36 ** 8).toString(36).toUpperCase() } : { status: 'pending', amount: cat[1], started: '2026-12-18', by: '2026-12-29' };
        if (id === 'shuttle' && st === 'paid' && [17, 63, 118].includes(i)) row.refund = { status: 'requested', amount: cat[1], at: ['2026-12-20', '2026-12-21', '2026-12-21'][[17, 63, 118].indexOf(i)] };
        if (st !== 'paid') { row.utr = ''; }
        rows.push(row);
      }
    });
    return rows;
  };
  let ROWS = [];
  const refreshCat = () => { if (!window.SIETE_CATALOGUE_BUILD) return; const c = window.SIETE_CATALOGUE_BUILD(); Object.keys(CAT).forEach((k) => delete CAT[k]); Object.assign(CAT, c); };
  const loadRows = () => {
    refreshCat(); realPasses.clear();
    const real = realRows(); const gen = genRows(); const o = ov().regs || {};
    ROWS = gen.map((r) => Object.assign(r, o[r.id] || {})).concat(real.map((r) => Object.assign(r, o[r.id] || {})));
  };
  const rowStatus = (r) => {
    const st = statusOf(r.ev);
    if (r.st === 'failed') return ['bad', 'Payment failed'];
    if (r.st === 'pending') return ['warn', 'Payment pending'];
    if (r.refund && r.refund.status === 'done') return ['muted', 'Refunded'];
    if (r.refund && r.refund.status === 'requested') return ['warn', 'Refund requested'];
    if (st === 'cancelled' || (r.refund && r.refund.status === 'pending')) return ['warn', 'Refund due'];
    return ['ok', 'Confirmed'];
  };
  const dueRows = () => ROWS.filter((r) => r.st === 'paid' && ((r.refund && r.refund.status === 'pending') || (statusOf(r.ev) === 'cancelled' && !r.refund)));
  const isConfirmed = (r) => r.st === 'paid' && !(r.refund && r.refund.status) && statusOf(r.ev) !== 'cancelled';
  const evRows = (id) => ROWS.filter((r) => r.ev === id);
  const filled = (id) => evRows(id).filter(isConfirmed).length;
  const writeReal = (row, fn) => {
    const d = acct.load(); const u = d.users[row.mob]; const r = u && u.regs.find((x) => x.id === row.rid);
    if (r) { fn(r); acct.save(d); }
  };
  // a change to one entry: real entries go back to the participant's account, sample ones to the admin store
  const patchRow = (row, patch, realFn) => {
    Object.assign(row, patch);
    if (row.real) writeReal(row, realFn || ((r) => Object.assign(r, patch)));
    else A.update((d) => { d.regs = d.regs || {}; d.regs[row.id] = Object.assign(d.regs[row.id] || {}, patch); });
  };
  const nextPass = (id) => {
    const ev = CAT[id] || {}; const used = new Set(evRows(id).map((r) => r.pass).filter(Boolean));
    let n = (metaOf(id).pass0 || 1) + evRows(id).length;
    const fmtP = (k) => (ev.team ? 'T-' + String(k).padStart(3, '0') : String(k).padStart(4, '0'));
    while (used.has(fmtP(n))) n++;
    return fmtP(n);
  };

  /* ---------- staff, requests, messages: seeded on first open ---------- */
  const seed = () => A.update((d) => {
    if (!d.staff) d.staff = [
      { mob: '9845000001', name: 'Vimal Kar', role: 'owner', seen: '2026-12-21T09:12:00' },
      { mob: '9845000002', name: 'Ananya Iyer', role: 'events', seen: '2026-12-21T08:40:00' },
      { mob: '9845000003', name: 'Ravi Kumar', role: 'desk', ev: 'sr10k', seen: '2026-12-16T18:05:00' },
      { mob: '9845000004', name: 'Farhan Ali', role: 'desk', ev: '5sc', seen: null, invited: '2026-12-20' },
    ];
    if (!d.requests) d.requests = [
      { id: 'q1', row: 's-sr10k-12', at: '2026-12-20T21:14:00', from: null, to: null, kind: 'name', note: 'Spelling on the BIB' },
      { id: 'q2', row: 's-sr10k-201', at: '2026-12-21T07:02:00', from: null, to: null, kind: 'name', note: 'Wants their middle name added' },
    ];
    if (!d.messages) d.messages = [
      { at: '2026-12-20T11:30:00', ev: 'shuttle', aud: 'All entries', ch: 'SMS + WhatsApp', n: 160, text: 'Shuttle Open moves to Sun 28 Feb. Your entry carries over. Can’t make it? Ask for a refund by 20 Feb in the Siete app.', by: 'Vimal Kar' },
      { at: '2026-12-18T16:05:00', ev: 'trail21', aud: 'All entries', ch: 'SMS + WhatsApp', n: 142, text: 'Nandi Hills Trail 21K is cancelled: the forest department has closed the trail. Your full fee is refunded by 29 Dec.', by: 'Vimal Kar' },
      { at: '2026-12-15T10:00:00', ev: 'sr10k', aud: 'All entries', ch: 'WhatsApp', n: 412, text: 'Kit collection for Sunrise 10K is at the venue on Sat 16 Jan, not at a store.', by: 'Ananya Iyer' },
    ];
    if (!d.settings) d.settings = {};
    d.staff.forEach((x) => { if (x.role === 'admin') x.role = 'events'; }); // older sample data
  });

  /* ---------- shell ---------- */
  const NAV = [['dash', 'Dashboard', 'dash'], ['events', 'Events', 'events'], ['regs', 'Entries', 'regs'], ['payments', 'Payments', 'pay'], ['refunds', 'Refunds', 'refund'], ['teams', 'Teams', 'teams'], ['checkin', 'Check-in', 'checkin'], ['results', 'Results', 'results'], ['messages', 'Messages', 'msg'], ['staff', 'Staff', 'staff'], ['settings', 'Settings', 'settings']];
  const ROLE = { owner: 'Owner', events: 'Event manager', desk: 'Desk staff' };
  const who = () => { try { const w = JSON.parse(sessionStorage.getItem(WHO)); if (w && w.role === 'admin') w.role = 'events'; return w; } catch (e) { return null; } };
  // Owner (Vimal): everything. Event manager: sets up and runs events, never sees money (no payments, refunds,
  // amounts, payment IDs, UTRs or GST settings) and can't cancel an event, since that refunds everyone.
  const FIN = ['payments', 'refunds', 'staff', 'settings'];
  const fin = () => { const w = who(); return !!w && w.role === 'owner'; };
  const can = (what) => { const w = who(); if (!w) return false; if (w.role === 'owner') return true; return !FIN.includes(what); };

  function signIn() {
    document.body.classList.add('adm-out');
    root.innerHTML = `<section class="adm-in"><form class="adm-card" id="aIn" novalidate>
      <img src="assets/lockup-notag-teal.png" alt="Siete Athletic Hub" width="600" height="155">
      <h1>Admin sign-in</h1>
      <div data-st="mob"><div class="field"><label for="aMob">Staff mobile number</label><div class="ph"><span aria-hidden="true">+91</span><input id="aMob" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="16" aria-describedby="aMobErr"></div>
        <p class="f-err" id="aMobErr" hidden></p></div>
        <button class="btn btn-primary btn-block" type="submit">Send code</button></div>
      <div data-st="otp" hidden><p class="hint">Code sent to <b id="aSent"></b>.</p><div class="field"><label for="aOtp">6-digit code</label><input id="aOtp" class="otp-in" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="aOtpErr"><p class="f-err" id="aOtpErr" hidden>Enter the 6 digits from the SMS.</p></div>
        <button class="btn btn-primary btn-block" type="submit">Sign in</button></div>
      <p class="adm-in-foot">Only people added under Staff can sign in. Desk staff use the <a href="staff.html">staff desk</a>.</p>
    </form></section>`;
    const f = $('#aIn'); let stage = 'mob', staff = null;
    const err = (el, t) => { el.textContent = t; el.hidden = !t; };
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      if (stage === 'mob') {
        const m = S.normMob($('#aMob').value);
        if (!m) return err($('#aMobErr'), S.MOB_ERR || 'Enter a 10-digit mobile number.');
        staff = (ov().staff || []).find((s) => s.mob === m);
        if (!staff) return err($('#aMobErr'), 'This number isn’t on the staff list. Ask the owner to add you.');
        if (staff.role === 'desk') return err($('#aMobErr'), 'Desk staff sign in on the staff desk app, not here.');
        err($('#aMobErr'), ''); stage = 'otp'; $('#aSent').textContent = prettyMob(m);
        $('[data-st="mob"]', f).hidden = true; $('[data-st="otp"]', f).hidden = false; $('#aOtp').focus();
      } else {
        if (!/^\d{6}$/.test($('#aOtp').value.trim())) return err($('#aOtpErr'), 'Enter the 6 digits from the SMS.');
        sessionStorage.setItem(WHO, JSON.stringify({ mob: staff.mob, name: staff.name, role: staff.role }));
        A.update((d) => { const s = d.staff.find((x) => x.mob === staff.mob); if (s) s.seen = nowIso(); });
        document.body.classList.remove('adm-out'); shell(); route();
      }
    });
    $('#aMob').focus();
  }

  function shell() {
    const w = who();
    root.innerHTML = `<div class="adm">
      <aside class="adm-side" id="aSide" aria-label="Admin sections">
        <div class="adm-brand"><img src="assets/lockup-notag-teal.png" alt="Siete Athletic Hub" width="600" height="155"><span>Admin</span></div>
        <nav><ul>${NAV.filter(([k]) => can(k)).map(([k, t, i]) => `<li><a href="#${k}" data-nav="${k}">${ic(i)}<span>${t}</span><b class="adm-badge" data-badge="${k}" hidden></b></a></li>`).join('')}</ul></nav>
        <div class="adm-me"><span class="adm-av">${esc(S.initials(w.name))}</span><span><b>${esc(w.name)}</b><small>${ROLE[w.role]}</small></span><button type="button" class="adm-ibtn" id="aOut" aria-label="Sign out">${ic('out')}</button></div>
      </aside>
      <div class="adm-scrim" id="aScrim" hidden></div>
      <div class="adm-main">
        <header class="adm-top"><button type="button" class="adm-ibtn adm-menu" id="aMenu" aria-label="Menu" aria-expanded="false" aria-controls="aSide">${ic('menu')}</button><span class="adm-top-t" id="aTopT"></span><span class="adm-today">Today ${dmy(TODAY)}</span></header>
        <div class="adm-view" id="aView" tabindex="-1"></div>
      </div></div>`;
    $('#aOut').addEventListener('click', () => { sessionStorage.removeItem(WHO); location.hash = ''; signIn(); });
    const side = $('#aSide'), scrim = $('#aScrim'), menu = $('#aMenu');
    const setMenu = (on) => { side.classList.toggle('on', on); scrim.hidden = !on; menu.setAttribute('aria-expanded', on); document.body.classList.toggle('adm-lock', on); };
    menu.addEventListener('click', () => setMenu(!side.classList.contains('on')));
    scrim.addEventListener('click', () => setMenu(false));
    side.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && side.classList.contains('on')) setMenu(false); });
  }
  const badges = () => {
    const pend = ROWS.filter((r) => r.st === 'pending').length;
    const ref = ROWS.filter((r) => r.refund && r.refund.status === 'requested').length;
    const set = (k, n) => { const b = $(`[data-badge="${k}"]`); if (b) { b.textContent = n; b.hidden = !n; } };
    set('payments', pend); set('refunds', ref);
  };

  /* ---------- drawer + small parts ---------- */
  function drawer(title, html, bind) {
    const bd = document.createElement('div'); bd.className = 'adm-dr-bd';
    bd.innerHTML = `<aside class="adm-dr" role="dialog" aria-modal="true" aria-labelledby="drT"><header><h2 id="drT">${title}</h2><button type="button" class="adm-ibtn" data-x aria-label="Close">${ic('x')}</button></header><div class="adm-dr-b">${html}</div></aside>`;
    document.body.appendChild(bd);
    const prev = document.activeElement; const main = $('#adm'); main.inert = true;
    const close = () => { bd.classList.remove('on'); main.inert = false; setTimeout(() => bd.remove(), 220); removeEventListener('keydown', k); if (prev && prev.isConnected) prev.focus({ preventScroll: true }); };
    const k = (e) => { if (e.key === 'Escape' && !$('.sheet-bd')) close(); };
    addEventListener('keydown', k);
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-x]')) close(); });
    requestAnimationFrame(() => { bd.classList.add('on'); $('[data-x]', bd).focus(); });
    if (bind) bind($('.adm-dr', bd), close);
    return close;
  }
  // a confirm sheet; resolves with the sheet element (to read its fields) or null
  async function ask(title, html, confirm, danger) {
    const p = S.sheet(title, html, { confirm, danger });
    const bd = $$('.sheet-bd').pop();
    const okBtn = bd && $('[data-ok]', bd);
    if (okBtn && bd.querySelector('[data-req]')) {
      // block confirm until the required fields are filled
      okBtn.addEventListener('click', (e) => { const bad = $$('[data-req]', bd).find((x) => !x.value.trim()); if (bad) { e.stopPropagation(); bad.focus(); bad.setAttribute('aria-invalid', 'true'); const er = $('.f-err', bad.closest('.field')); if (er) er.hidden = false; } }, true);
    }
    return (await p) ? bd : null;
  }
  const download = (name, text, type = 'text/csv') => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  const csv = (rows) => rows.map((r) => r.map((c) => { const s = String(c == null ? '' : c); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\n');
  const evName = (id) => (CAT[id] || {}).name || id;
  const evOpts = (sel, ids = evIds(), all) => (all ? `<option value="">${all}</option>` : '') + ids.map((id) => `<option value="${esc(id)}"${id === sel ? ' selected' : ''}>${esc(evName(id))}</option>`).join('');
  const head = (h, sub, acts = '') => `<div class="adm-h"><div><h1>${h}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${acts ? `<div class="adm-h-acts">${acts}</div>` : ''}</div>`;
  const maskM = (m) => '+91 ••••• ' + String(m).slice(-5);
  const bar = (n, cap) => { const p = cap ? Math.min(100, Math.round((n / cap) * 100)) : 0; return `<span class="adm-bar" role="img" aria-label="${p}% full"><i style="width:${p}%"></i></span>`; };
  const logMsg = (m) => A.update((d) => { d.messages = d.messages || []; d.messages.unshift(Object.assign({ at: nowIso(), by: who().name }, m)); });

  /* ======================= DASHBOARD ======================= */
  function vDash() {
    const live = liveIds();
    const paidRows = ROWS.filter((r) => r.st === 'paid');
    const gross = paidRows.reduce((a, r) => a + r.amount, 0);
    const refunded = ROWS.filter((r) => r.refund && r.refund.status === 'done').reduce((a, r) => a + (r.refund.amount || r.amount), 0);
    const owed = ROWS.filter((r) => r.st === 'paid' && rowStatus(r)[1].startsWith('Refund') && !(r.refund && r.refund.status === 'done')).reduce((a, r) => a + r.amount, 0);
    const pend = ROWS.filter((r) => r.st === 'pending');
    const wk = ROWS.filter((r) => r.st === 'paid' && dayDiff(r.paid) > -7 && dayDiff(r.paid) <= 0).length;
    const reqs = (ov().requests || []).filter((q) => !q.done);
    const refReq = ROWS.filter((r) => r.refund && r.refund.status === 'requested');
    const shortT = teamsAll().filter((t) => t.short && statusOf(t.ev) !== 'cancelled');
    const s = ov().settings || {};
    const att = []; const F = fin();
    if (F && pend.length) att.push(['warn', `${pend.length} payments waiting to be matched`, 'Money may have left their bank. Match the UTR or mark failed.', '#payments']);
    if (F && refReq.length) att.push(['warn', `${refReq.length} refund requests from a postponed event`, 'Shuttle Open moved to 28 Feb. Approve by the refund deadline.', '#refunds']);
    const due = dueRows();
    if (F && due.length) att.push(['warn', `${due.length} refunds still to send for a cancelled event`, `${inr(due.reduce((a, r) => a + r.amount, 0))} due by ${dm((CAT.trail21 || {}).refundBy || TODAY)}.`, '#refunds']);
    if (reqs.length) att.push(['info', `${reqs.length} name corrections to review`, 'BIB names lock 10 Jan for Sunrise 10K.', '#regs?req=1']);
    if (shortT.length) att.push(['info', `${shortT.length} teams below the squad minimum`, `Siete 5s Cup squads close ${(CAT['5sc'] || {}).rosterBy || ''}.`, '#teams']);
    if (F && (!s.gstin || !s.addr)) att.push(['bad', 'Invoices use placeholder GSTIN and address', 'Add Siete’s registered details before the first real payment.', '#settings']);
    const recent = ROWS.filter((r) => r.paid).sort((a, b) => (a.paid < b.paid ? 1 : -1)).slice(0, 8);
    return head(`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${esc(who().name.split(' ')[0])}`, `${live.length} events taking entries or coming up. ${F ? ' Season to date, sample data.' : ''}`) + `
      <ul class="adm-kpis">
        <li><span>Confirmed entries</span><b>${num(ROWS.filter(isConfirmed).length)}</b><small>+${num(wk)} in the last 7 days</small></li>
        ${F ? `<li><span>Collected this season</span><b>${inr(gross)}</b><small>Before refunds and gateway fees</small></li>
        <li><span>Refunds</span><b>${inr(refunded)}</b><small>${owed ? `${inr(owed)} still to send` : 'Nothing owed'}</small></li>
        <li><span>Payments pending</span><b>${num(pend.length)}</b><small>${pend.length ? inr(pend.reduce((a, r) => a + r.amount, 0)) + ' to match' : 'All matched'}</small></li>` : `
        <li><span>Events open</span><b>${evIds().filter((id) => statusOf(id) === 'open').length}</b><small>${evIds().filter((id) => statusOf(id) === 'opensoon').length} opening soon</small></li>
        <li><span>Teams short of players</span><b>${shortT.length}</b><small>Below the squad minimum</small></li>
        <li><span>Name corrections</span><b>${reqs.length}</b><small>${reqs.length ? 'Waiting for review' : 'None waiting'}</small></li>`}
      </ul>
      <div class="adm-2">
        <section class="adm-box"><h2>Needs attention</h2>${att.length ? `<ul class="adm-att">${att.map(([k, b, t, h]) => `<li class="k-${k}"><a href="${h}">${ic(k === 'info' ? 'check' : 'alert')}<span><b>${esc(b)}</b>${esc(t)}</span></a></li>`).join('')}</ul>` : '<p class="adm-empty">Nothing waiting. Nice.</p>'}</section>
        <section class="adm-box"><h2>Events</h2><ul class="adm-fill">${evIds().filter((id) => statusOf(id) !== 'finished').map((id) => { const m = metaOf(id); const n = filled(id); const [k, t] = STL[statusOf(id)]; return `<li><a href="#event/${esc(id)}"><span class="adm-fill-t"><b>${esc(evName(id))}</b>${chip(k, t)}</span><span class="adm-fill-n">${num(n)} <small>of ${num(m.cap)} ${esc(m.unit)}</small></span>${bar(n, m.cap)}</a></li>`; }).join('')}</ul></section>
      </div>
      <section class="adm-box"><div class="adm-box-h"><h2>Latest entries</h2><a href="#regs" class="adm-more">All entries</a></div>
        <div class="adm-tw"><table class="adm-t"><thead><tr><th>Name</th><th>Event</th>${F ? '<th>Paid</th>' : ''}<th>When</th><th>Status</th></tr></thead><tbody>${recent.map((r) => { const [k, t] = rowStatus(r); return `<tr data-row="${esc(r.id)}" tabindex="0"><td><b>${esc(r.name)}</b>${r.team ? `<small>${esc(r.team)}</small>` : ''}</td><td>${esc(evName(r.ev))}</td>${F ? `<td class="num">${inr(r.amount)}</td>` : ''}<td>${dm(r.paid)}, ${hm(r.paid)}</td><td>${chip(k, t)}</td></tr>`; }).join('')}</tbody></table></div></section>`;
  }

  /* ======================= EVENTS ======================= */
  function vEvents() {
    const ids = evIds();
    const groups = [['Coming up', ids.filter((id) => !['finished', 'cancelled'].includes(statusOf(id)))], ['Cancelled', ids.filter((id) => statusOf(id) === 'cancelled')], ['Finished', ids.filter((id) => statusOf(id) === 'finished')]];
    return head('Events', 'Dates, venues, fees, capacity and status. Changes show on the website and in the app straight away.', `<a class="btn btn-primary btn-sm" href="#event/new">${ic('plus')}New event</a>`) +
      groups.filter(([, l]) => l.length).map(([g, l]) => `<section class="adm-box"><h2>${g}</h2><div class="adm-tw"><table class="adm-t adm-t-ev"><thead><tr><th>Event</th><th>Date</th><th>Venue</th><th>Entries</th>${fin() ? '<th>Collected</th>' : ''}<th>Status</th></tr></thead><tbody>${l.map((id) => {
        const e = CAT[id]; const m = metaOf(id); const n = m.finished || filled(id); const [k, t] = STL[statusOf(id)];
        const money = m.revenue || evRows(id).filter((r) => r.st === 'paid').reduce((a, r) => a + r.amount, 0);
        return `<tr data-go="#event/${esc(id)}" tabindex="0"><td><b>${esc(e.name)}</b><small>${esc(e.sport)}</small></td><td>${e.date ? esc(shortDay(e.date)) + ' ' + e.date.slice(0, 4) : 'To be set'}</td><td>${esc((e.venue || '').split(',').slice(-2).join(',').trim())}</td><td class="num">${num(n)}<small>of ${num(m.cap)}</small>${m.finished ? '' : bar(n, m.cap)}</td>${fin() ? `<td class="num">${inr(money)}</td>` : ''}<td>${chip(k, t)}</td></tr>`;
      }).join('')}</tbody></table></div></section>`).join('');
  }

  function vEvent(id) {
    const isNew = id === 'new';
    const e = isNew ? { name: '', sport: 'Running', date: addDays(TODAY, 60), start: '06:00', venue: '', pass: 'BIB' } : CAT[id];
    if (!e) return head('Event not found', '') + '<p><a href="#events">Back to events</a></p>';
    const m = isNew ? { cap: 500, unit: 'places', cats: [['Open', 999, 1]], opened: TODAY, closes: addDays(TODAY, 55) } : metaOf(id);
    const st = isNew ? 'draft' : statusOf(id); const [k, t] = STL[st];
    const base = (window.SIETE_CATALOGUE_BASE || {})[id];
    const changed = !isNew && (ov().events || {})[id];
    const n = m.finished || (isNew ? 0 : filled(id));
    const paid = isNew ? [] : evRows(id).filter((r) => r.st === 'paid' && !(r.refund && r.refund.status === 'done'));
    const sports = ['Running', 'Football', 'Badminton', 'Cricket', 'Swimming', 'MMA', 'Cycling', 'Tennis', 'Pickleball', 'Kabaddi', 'Basketball', 'Volleyball'];
    const acts = [];
    if (!isNew && st !== 'finished') {
      if (st === 'draft' || st === 'opensoon') acts.push(['open', 'Open entries', 'primary']);
      if (st === 'open') acts.push(['soldout', 'Close entries (sold out)', 'line']);
      if (st === 'soldout') acts.push(['open', 'Reopen entries', 'line']);
      if (st !== 'cancelled') acts.push(['postpone', st === 'postponed' ? 'Change the new date' : 'Postpone', 'line']);
      if (st !== 'cancelled' && fin()) acts.push(['cancel', 'Cancel event', 'danger']);
    }
    const pub = !isNew && e.page ? `<a class="btn btn-line btn-sm" href="${esc(e.page)}" target="_blank" rel="noopener">${ic('ext')}Public page</a>` : '';
    return `<p class="adm-crumb"><a href="#events">Events</a> /</p>` + head(isNew ? 'New event' : esc(e.name), isNew ? 'Saved as a draft. Nothing is public until you open entries.' : `${chip(k, t)} <span class="adm-sub-sep">${e.date ? esc(longDate(e.date)) : ''}</span>`, pub) + `
      <div class="adm-ev">
      <form class="adm-box adm-form" id="evF" novalidate>
        <h2>Details</h2>
        <div class="adm-grid">
          <div class="field adm-span2"><label for="eName">Event name</label><input id="eName" value="${esc(e.name)}" required aria-describedby="eNameErr"><p class="f-err" id="eNameErr" hidden>Give the event a name.</p></div>
          <div class="field"><label for="eSport">Sport</label><select id="eSport">${sports.map((s) => `<option${s === e.sport ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
          <div class="field"><label for="ePass">Pass is called</label><select id="ePass">${['BIB', 'team pass', 'player pass', 'entry pass', 'fighter pass'].map((s) => `<option${s === e.pass ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
          <div class="field"><label for="eDate">Date</label><input id="eDate" type="date" value="${esc(e.date || '')}"${st === 'postponed' || st === 'cancelled' ? ' disabled aria-describedby="eDateHint"' : ''}>${st === 'postponed' || st === 'cancelled' ? `<p class="hint" id="eDateHint">${st === 'postponed' ? 'Use “Change the new date” so everyone is told.' : 'The event is cancelled.'}</p>` : ''}</div>
          <div class="field"><label for="eStart">Start time</label><input id="eStart" type="time" value="${esc(e.start || '06:00')}"></div>
          <div class="field adm-span2"><label for="eVenue">Venue</label><input id="eVenue" value="${esc(e.venue || '')}" placeholder="Venue, area, city"></div>
          <div class="field"><label for="eCap">Capacity</label><input id="eCap" type="number" min="1" inputmode="numeric" value="${m.cap}" aria-describedby="eCapHint"><p class="hint" id="eCapHint">${num(n)} taken. Entries close when it’s full.</p></div>
          <div class="field"><label for="eAge">Minimum age <i>Optional</i></label><input id="eAge" type="number" min="0" inputmode="numeric" value="${e.minAge || ''}"></div>
          <div class="field"><label for="eOpen">Entries open</label><input id="eOpen" type="date" value="${esc(m.opened || '')}"></div>
          <div class="field"><label for="eClose">Entries close</label><input id="eClose" type="date" value="${esc(m.closes || '')}"></div>
          <div class="field"><label for="eTee">T-shirt changes until</label><input id="eTee" type="date" value="${esc(e.teeBy || '')}"></div>
          <div class="field"><label for="eNameBy">Name changes until</label><input id="eNameBy" type="date" value="${esc(e.nameBy || '')}" aria-describedby="eNameByHint"><p class="hint" id="eNameByHint">After this, BIBs go to print.</p></div>
          ${e.team ? `<div class="field"><label for="eMin">Players per team</label><div class="adm-pair"><input id="eMin" type="number" min="1" value="${e.min}" aria-label="Minimum players"><span>to</span><input id="eMax" type="number" min="1" value="${e.max}" aria-label="Maximum players"></div></div>
          <div class="field"><label for="eRoster">Squad deadline</label><input id="eRoster" type="date" value="${esc(e.rosterIso || '')}"></div>` : ''}
        </div>
        <h3>Categories and fees</h3>
        <p class="hint">Fees include GST. Changing a fee doesn’t change what people already paid.</p>
        <table class="adm-t adm-cats"><thead><tr><th>Category</th><th>Fee (₹)</th><th>Entries</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody id="eCats">${m.cats.map((c, i) => catRow(c, i, isNew ? 0 : evRows(id).filter((r) => r.cat === c[0] && isConfirmed(r)).length)).join('')}</tbody></table>
        <button type="button" class="linkish" id="eAddCat">${ic('plus')}Add a category</button>
        <div class="adm-form-acts"><button class="btn btn-primary" type="submit">${isNew ? 'Save draft' : 'Save changes'}</button>${changed && base ? '<button type="button" class="btn btn-line" id="eUndo">Undo all admin changes</button>' : ''}</div>
      </form>
      <aside class="adm-ev-side">
        ${isNew ? '' : `<section class="adm-box"><h2>Status</h2><p class="adm-st-now">${chip(k, t)}</p>${statusNote(id, st)}
          <div class="adm-st-acts">${acts.map(([a, l, c]) => `<button type="button" class="btn btn-${c} btn-sm" data-st="${a}">${l}</button>`).join('')}</div>${!fin() && !['cancelled', 'finished'].includes(st) ? '<p class="hint adm-st-hint">Only the owner can cancel an event, because everyone is refunded.</p>' : ''}</section>
        <section class="adm-box"><h2>Numbers</h2><dl class="adm-dl"><div><dt>${e.team ? 'Teams' : 'Entries'}</dt><dd>${num(n)} of ${num(m.cap)}</dd></div>${fin() ? `<div><dt>Collected</dt><dd>${inr(m.revenue || paid.reduce((a, r) => a + r.amount, 0))}</dd></div>` : ''}${m.finished || !fin() ? '' : `<div><dt>Payments pending</dt><dd>${evRows(id).filter((r) => r.st === 'pending').length}</dd></div><div><dt>Refunded</dt><dd>${inr(evRows(id).filter((r) => r.refund && r.refund.status === 'done').reduce((a, r) => a + r.amount, 0))}</dd></div>`}</dl>
          <div class="adm-links"><a href="#regs?ev=${esc(id)}">See entries</a>${e.team ? `<a href="#teams?ev=${esc(id)}">Teams</a>` : ''}<a href="#checkin?ev=${esc(id)}">Check-in</a><a href="#messages?ev=${esc(id)}">Message entrants</a></div></section>`}
      </aside></div>`;
  }
  const catRow = (c, i, n) => `<tr><td><input value="${esc(c[0])}" aria-label="Category name" data-cn></td><td><input type="number" min="0" inputmode="numeric" value="${c[1]}" aria-label="Fee in rupees" data-cf></td><td class="num">${n || 0}</td><td><button type="button" class="adm-ibtn" data-rmcat aria-label="Remove ${esc(c[0])}"${n ? ' disabled title="Has entries"' : ''}>${ic('x')}</button></td></tr>`;
  const statusNote = (id, st) => {
    const e = CAT[id];
    if (st === 'postponed') return `<p class="adm-note">Moved from ${esc(e.origDateL || '')} to <b>${esc(e.dateL || '')}</b>. ${esc(e.reason || '')} Refunds for people who can’t make it: until ${dm(e.refundBy)}.</p>`;
    if (st === 'cancelled') return `<p class="adm-note">Cancelled ${dmy(e.cancelledOn || TODAY)}. ${esc(e.reason || '')} Everyone is refunded in full by ${dm(e.refundBy)}.</p>`;
    if (st === 'opensoon') return `<p class="adm-note">The page is live with a “Get notified” button. Entries open ${dm(metaOf(id).opened)}.</p>`;
    if (st === 'soldout') return '<p class="adm-note">The page shows Sold out and points people to the WhatsApp community.</p>';
    if (st === 'open') return `<p class="adm-note">Taking entries until ${dm(metaOf(id).closes)}.</p>`;
    if (st === 'draft') return '<p class="adm-note">Not public yet.</p>';
    return '';
  };
  function bindEvent(id) {
    const f = $('#evF'); if (!f) return;
    const isNew = id === 'new';
    $('#eAddCat').addEventListener('click', () => { $('#eCats').insertAdjacentHTML('beforeend', catRow(['', 0, 0], 0, 0)); $('#eCats tr:last-child [data-cn]').focus(); });
    $('#eCats').addEventListener('click', (ev) => { const b = ev.target.closest('[data-rmcat]'); if (b && !b.disabled && $$('#eCats tr').length > 1) b.closest('tr').remove(); });
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const name = $('#eName').value.trim(); const er = $('#eNameErr');
      if (!name) { er.hidden = false; $('#eName').setAttribute('aria-invalid', 'true'); $('#eName').focus(); return; }
      er.hidden = true; $('#eName').removeAttribute('aria-invalid');
      const cats = $$('#eCats tr').map((tr) => [$('[data-cn]', tr).value.trim(), Number($('[data-cf]', tr).value) || 0, 1]).filter((c) => c[0]);
      const date = $('#eDate').value; const v = (s) => ($(s) ? $(s).value : '');
      const app = { name, sport: $('#eSport').value, pass: $('#ePass').value, start: v('#eStart'), venue: v('#eVenue'), teeBy: v('#eTee') || undefined, nameBy: v('#eNameBy') || undefined, minAge: Number(v('#eAge')) || undefined };
      if (!$('#eDate').disabled && date) { app.date = date; app.dateL = longDate(date); }
      if ($('#eMin')) { app.min = Number(v('#eMin')); app.max = Number(v('#eMax')); if (v('#eRoster')) { app.rosterIso = v('#eRoster'); app.rosterBy = dm(v('#eRoster')); } }
      const meta = { cap: Number(v('#eCap')) || 0, cats, opened: v('#eOpen'), closes: v('#eClose') };
      Object.keys(app).forEach((k) => app[k] === undefined && delete app[k]);
      if (isNew) {
        const nid = 'ev-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) + '-' + Date.now().toString(36).slice(-3);
        A.update((d) => { d.newEvents = d.newEvents || {}; d.newEvents[nid] = Object.assign({ page: 'index.html#events', img: null, dateL: date ? longDate(date) : 'Date to be announced', timeL: '', day: [], bring: [], updates: [], status: 'draft' }, app); d.events = d.events || {}; d.events[nid] = { status: 'draft', meta: Object.assign({ unit: 'places', site: 'draft' }, meta) }; });
        toast(`${name} saved as a draft`); reload('#event/' + nid);
      } else {
        A.update((d) => { d.events = d.events || {}; const o = d.events[id] = d.events[id] || {}; o.app = Object.assign(o.app || {}, app); o.meta = Object.assign(o.meta || {}, meta); });
        toast('Saved. The website and app show the change.'); reload('#event/' + id);
      }
    });
    const undo = $('#eUndo');
    if (undo) undo.addEventListener('click', async () => {
      if (!(await ask('Undo all admin changes?', `<p class="sheet-p">${esc(evName(id))} goes back to how it was set up: status, dates and fees. Messages already sent can’t be unsent.</p>`, 'Undo changes', true))) return;
      A.update((d) => { delete (d.events || {})[id]; }); toast('Changes undone'); reload('#event/' + id);
    });
    $$('[data-st]').forEach((b) => b.addEventListener('click', () => statusAction(id, b.dataset.st)));
  }
  async function statusAction(id, a) {
    const e = CAT[id]; const paid = evRows(id).filter((r) => r.st === 'paid' && !(r.refund && r.refund.status === 'done'));
    const people = paid.length; const money = paid.reduce((s, r) => s + r.amount, 0);
    const setO = (fn) => A.update((d) => { d.events = d.events || {}; const o = d.events[id] = d.events[id] || {}; o.app = o.app || {}; o.site = o.site || {}; fn(o); });
    if (a === 'open' || a === 'soldout') {
      const lab = a === 'open' ? 'Open entries' : 'Close entries';
      if (!(await ask(`${lab} for ${esc(e.name)}?`, `<p class="sheet-p">${a === 'open' ? 'The register button goes live on the event page, and the app shows the event as open.' : 'The event page shows Sold out. People already registered aren’t affected.'}</p>`, lab))) return;
      setO((o) => { o.status = a; o.site.state = a; o.app.status = null; });
      toast(a === 'open' ? 'Entries are open' : 'Entries closed'); return reload();
    }
    if (a === 'postpone') {
      const def = addDays(e.date || TODAY, 7);
      const bd = await ask(`Postpone ${esc(e.name)}`, `<div class="adm-sheet-f">
        <div class="field"><label for="pDate">New date</label><input id="pDate" type="date" value="${def}" min="${addDays(TODAY, 1)}" data-req></div>
        <div class="field"><label for="pWhy">Reason, in one line</label><input id="pWhy" maxlength="120" value="${esc(e.reason && e.status === 'postponed' ? e.reason : '')}" placeholder="The venue is needed for…" data-req aria-describedby="pWhyErr"><p class="f-err" id="pWhyErr" hidden>Say why. People take a new date better with a reason.</p></div>
        <div class="field"><label for="pRef">Refunds for people who can’t make it, until</label><input id="pRef" type="date" value="${addDays(def, -8)}"></div></div>
        <p class="sheet-p adm-impact">Tells <b>${num(people)} people</b> by SMS and WhatsApp. Entries carry over. Anyone who asks gets a full refund until the date above (refund policy).</p>`, 'Postpone and tell everyone');
      if (!bd) return;
      const nd = $('#pDate', bd).value, why = $('#pWhy', bd).value.trim(), rb = $('#pRef', bd).value;
      const orig = e.status === 'postponed' ? e.origDateL : e.dateL;
      setO((o) => { o.status = 'postponed'; Object.assign(o.app, { status: 'postponed', origDateL: orig, date: nd, dateL: longDate(nd), reason: why, refundBy: rb }); Object.assign(o.site, { state: 'postponed', newDate: longDate(nd), newDateShort: shortDay(nd), newClose: (() => { const c = addDays(nd, -5); return `${D(c).getDate()} ${MONL[D(c).getMonth()]}`; })(), newCloseShort: dm(addDays(nd, -5)), reason: why }); });
      logMsg({ ev: id, aud: 'All entries', ch: 'SMS + WhatsApp', n: people, text: `${e.name} moves to ${shortDay(nd)}. ${why} Your entry carries over. Can’t make it? Ask for a refund by ${dm(rb)} in the Siete app.` });
      toast(`Postponed to ${shortDay(nd)}. ${num(people)} people told.`); return reload();
    }
    if (a === 'cancel') {
      const bd = await ask(`Cancel ${esc(e.name)}?`, `<div class="adm-sheet-f"><div class="field"><label for="cWhy">Reason, in one line</label><input id="cWhy" maxlength="120" placeholder="The venue has…" data-req aria-describedby="cWhyErr"><p class="f-err" id="cWhyErr" hidden>Say why the event is cancelled.</p></div></div>
        <p class="sheet-p adm-impact">This can’t be undone from here. <b>${num(people)} people</b> are told by SMS and WhatsApp and refunded in full: <b>${inr(money)}</b>, within 7 days, to the account they paid from.</p>`, 'Cancel and refund everyone', true);
      if (!bd) return;
      const why = $('#cWhy', bd).value.trim(); const rb = addDays(TODAY, 7);
      setO((o) => { o.status = 'cancelled'; Object.assign(o.app, { status: 'cancelled', reason: why, cancelledOn: TODAY, refundBy: rb }); Object.assign(o.site, { state: 'cancelled', cancelReason: why }); });
      paid.forEach((r) => { if (!r.refund) patchRow(r, { refund: { status: 'pending', amount: r.amount, started: TODAY, by: rb } }); });
      logMsg({ ev: id, aud: 'All entries', ch: 'SMS + WhatsApp', n: people, text: `${e.name} is cancelled. ${why} Your full fee is refunded by ${dm(rb)}.` });
      toast(`${e.name} cancelled. ${num(people)} refunds queued.`); return reload();
    }
  }

  /* ======================= ENTRIES ======================= */
  const PAGE = 50;
  function vRegs(q) {
    const ev = q.get('ev') || ''; const stF = q.get('st') || ''; const s = (q.get('q') || '').toLowerCase(); const pg = Math.max(1, Number(q.get('p')) || 1);
    const reqs = (ov().requests || []).filter((x) => !x.done);
    let rows = ROWS.filter((r) => (!ev || r.ev === ev) && (!stF || rowStatus(r)[1] === stF));
    if (s) rows = rows.filter((r) => (r.name + ' ' + r.mob + ' ' + (r.pass || '') + ' ' + (r.team || '') + ' ' + (fin() ? r.utr || '' : '')).toLowerCase().includes(s));
    rows.sort((a, b) => ((a.paid || '') < (b.paid || '') ? 1 : -1));
    const pages = Math.max(1, Math.ceil(rows.length / PAGE)); const cur = Math.min(pg, pages);
    const sts = ['Confirmed', 'Payment pending', 'Payment failed', 'Refund requested', 'Refund due', 'Refunded'];
    const link = (p) => { const n = new URLSearchParams(q); n.set('p', p); return '#regs?' + n; };
    return head('Entries', `${num(rows.length)} ${rows.length === 1 ? 'entry' : 'entries'}${ev ? ' for ' + esc(evName(ev)) : ''}. Mobile numbers are hidden in lists; open an entry to see one.`, `<button type="button" class="btn btn-line btn-sm" id="rCsv">${ic('dl')}Download CSV</button>`) +
      (reqs.length ? `<section class="adm-box adm-req" id="reqs"><h2>Name corrections <span class="adm-count">${reqs.length}</span></h2><ul>${reqs.map((x) => { const r = ROWS.find((y) => y.id === x.row); if (!r) return ''; const to = x.to || fixName(r.name, x.id); return `<li><span><b>${esc(r.name)}</b> → <b>${esc(to)}</b><small>${esc(evName(r.ev))} · ${esc(CAT[r.ev].pass || 'pass')} ${esc(r.pass || '')} · ${esc(x.note)} · asked ${dm(x.at)}</small></span><span class="adm-req-b"><button type="button" class="btn btn-primary btn-sm" data-req-ok="${x.id}">Approve</button><button type="button" class="btn btn-line btn-sm" data-req-no="${x.id}">Decline</button></span></li>`; }).join('')}</ul></section>` : '') +
      `<form class="adm-filters" id="rF" role="search"><div class="field adm-search">${ic('search')}<label class="sr-only" for="rQ">Search entries</label><input id="rQ" type="search" placeholder="${fin() ? 'Name, mobile, pass, team or UTR' : 'Name, mobile, pass or team'}" value="${esc(q.get('q') || '')}"></div>
        <div class="field"><label class="sr-only" for="rEv">Event</label><select id="rEv">${evOpts(ev, evIds().filter((id) => evRows(id).length), 'All events')}</select></div>
        <div class="field"><label class="sr-only" for="rSt">Status</label><select id="rSt"><option value="">Any status</option>${sts.map((x) => `<option${x === stF ? ' selected' : ''}>${x}</option>`).join('')}</select></div></form>
      <section class="adm-box adm-box-flush"><div class="adm-tw"><table class="adm-t adm-t-reg"><thead><tr><th>Name</th><th>Event</th><th>Category</th><th>Pass</th><th>${fin() ? 'Paid' : 'Entered'}</th><th>Status</th></tr></thead><tbody>${rows.slice((cur - 1) * PAGE, cur * PAGE).map((r) => { const [k, t] = rowStatus(r); return `<tr data-row="${esc(r.id)}" tabindex="0"><td><b>${esc(r.name)}</b><small>${maskM(r.mob)}${r.real ? ' · signed up here' : ''}</small></td><td>${esc(evName(r.ev))}</td><td>${esc(r.team || r.cat)}</td><td class="mono">${esc(r.pass || '–')}</td><td class="num">${fin() ? `${inr(r.amount)}<small>${dm(r.paid)}</small>` : dm(r.paid)}</td><td>${chip(k, t)}</td></tr>`; }).join('') || '<tr><td colspan="6" class="adm-empty">No entries match.</td></tr>'}</tbody></table></div>
      ${pages > 1 ? `<nav class="adm-pg" aria-label="Pages"><a href="${link(Math.max(1, cur - 1))}"${cur === 1 ? ' aria-disabled="true" tabindex="-1"' : ''}>Previous</a><span>Page ${cur} of ${pages}</span><a href="${link(Math.min(pages, cur + 1))}"${cur === pages ? ' aria-disabled="true" tabindex="-1"' : ''}>Next</a></nav>` : ''}</section>`;
  }
  const fixName = (n, k) => { const [f, ...l] = n.split(' '); return k === 'q1' ? f.replace(/[aeiou]/, (m) => m + m) + ' ' + l.join(' ') : `${f} ${/a$|i$/.test(f) ? 'Devi' : 'Kumar'} ${l.join(' ')}`; };
  function bindRegs(q) {
    const go = () => { const n = new URLSearchParams(); const v = $('#rQ').value.trim(); if (v) n.set('q', v); if ($('#rEv').value) n.set('ev', $('#rEv').value); if ($('#rSt').value) n.set('st', $('#rSt').value); history.replaceState(null, '', '#regs' + (String(n) ? '?' + n : '')); render(true); };
    let t; $('#rQ').addEventListener('input', () => { clearTimeout(t); t = setTimeout(go, 250); });
    $('#rEv').addEventListener('change', go); $('#rSt').addEventListener('change', go);
    $('#rF').addEventListener('submit', (e) => { e.preventDefault(); go(); });
    $('#rCsv').addEventListener('click', () => {
      const ev = q.get('ev') || '';
      const rows = ROWS.filter((r) => !ev || r.ev === ev);
      const F = fin();
      download(`siete-entries-${ev || 'all'}-${TODAY}.csv`, csv([['Name', 'Mobile', 'Event', 'Category', 'Team', 'Pass', 'T-shirt'].concat(F ? ['Amount', 'Paid at', 'Payment ID', 'UTR'] : ['Entered']).concat(['Status'])].concat(rows.map((r) => [r.name, r.mob, evName(r.ev), r.cat, r.team || '', r.pass || '', r.tee || ''].concat(F ? [r.amount, r.paid, r.payId, r.utr] : [(r.paid || '').slice(0, 10)]).concat([rowStatus(r)[1]])))));
      toast(`${num(rows.length)} entries downloaded`);
    });
    $$('[data-req-ok],[data-req-no]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.reqOk || b.dataset.reqNo; const x = (ov().requests || []).find((y) => y.id === id); const r = ROWS.find((y) => y.id === x.row);
      if (b.dataset.reqOk) { const to = x.to || fixName(r.name, id); patchRow(r, { name: to }, (rr) => { rr.holder = to; }); toast(`Name changed to ${to}. They get an SMS.`); }
      else toast('Declined. They get an SMS saying why.');
      A.update((d) => { const y = d.requests.find((z) => z.id === id); y.done = b.dataset.reqOk ? 'approved' : 'declined'; });
      render(true);
    }));
    if (q.get('req') && $('#reqs')) $('#reqs').scrollIntoView({ block: 'start' });
  }
  function openRow(id) {
    const r = ROWS.find((x) => x.id === id); if (!r) return;
    const e = CAT[r.ev] || {}; const [k, t] = rowStatus(r); const est = statusOf(r.ev);
    const scans = ((() => { try { return JSON.parse(localStorage.getItem(DESK)) || {}; } catch (er) { return {}; } })().scans || {});
    const sc = r.pass && scans[r.ev + '|' + r.pass];
    const F = fin();
    const canRefund = F && r.st === 'paid' && !(r.refund && r.refund.status === 'done') && (est === 'cancelled' || (est === 'postponed' && r.refund && r.refund.status === 'requested') || (r.refund && r.refund.status === 'pending'));
    drawer(esc(r.name), `<p>${chip(k, t)}</p>
      <dl class="adm-dl">
        <div><dt>Event</dt><dd><a href="#event/${esc(r.ev)}">${esc(evName(r.ev))}</a></dd></div>
        <div><dt>${r.team ? 'Team' : 'Category'}</dt><dd>${esc(r.team || r.cat)}</dd></div>
        <div><dt>${esc(e.pass || 'Pass')}</dt><dd class="mono">${esc(r.pass || 'Not issued')}</dd></div>
        <div><dt>Mobile</dt><dd><a href="tel:+91${esc(r.mob)}">${esc(prettyMob(r.mob))}</a></dd></div>
        ${r.g ? `<div><dt>Gender${r.age ? ', age' : ''}</dt><dd>${esc(r.g)}${r.age ? ', ' + r.age : ''}</dd></div>` : ''}
        ${r.person ? `<div><dt>Entered by</dt><dd>Parent's account (${esc(r.person)})${r.guardian ? ', guardian consent ' + dm(r.guardian.at) : ''}</dd></div>` : ''}
        ${r.tee ? `<div><dt>T-shirt</dt><dd>${esc(r.tee)}</dd></div>` : ''}
        ${F ? `<div><dt>Paid</dt><dd>${inr(r.amount)}${r.paid ? `, ${dmy(r.paid)} ${hm(r.paid)}` : ''}</dd></div>
        <div><dt>Payment ID</dt><dd class="mono">${esc(r.payId || '–')}</dd></div>
        <div><dt>UTR</dt><dd class="mono">${esc(r.utr || '–')}</dd></div>` : `<div><dt>Entered</dt><dd>${r.paid ? `${dmy(r.paid)} ${hm(r.paid)}` : '–'}</dd></div>`}
        ${F && r.refund ? `<div><dt>Refund</dt><dd>${r.refund.status === 'done' ? `${inr(r.refund.amount || r.amount)} sent ${dm(r.refund.at)}${r.refund.ref ? `, <span class="mono">${esc(r.refund.ref)}</span>` : ''}` : r.refund.status === 'requested' ? `Asked ${dm(r.refund.at)}` : `Due by ${dm(r.refund.by)}`}</dd></div>` : ''}
        ${sc ? `<div><dt>${esc(e.passUse === 'kit collection' ? 'Kit collected' : 'Checked in')}</dt><dd>${dm(sc.at)}, ${hm(sc.at)}, desk ${esc(sc.desk)} by ${esc(sc.by)}</dd></div>` : ''}
      </dl>
      ${r.squad || r.players ? `<p class="adm-note">Squad: ${r.players ? r.players.filter((p) => p.st === 'in').length + ' of ' + r.players.length : r.squad.conf + ' of ' + r.squad.total} confirmed. <a href="#teams?ev=${esc(r.ev)}">Teams</a></p>` : ''}
      <div class="adm-dr-acts">
        ${F && r.st === 'pending' ? `<a class="btn btn-primary btn-sm" href="#payments">Match payment</a>` : ''}
        ${r.pass && r.st === 'paid' && !r.refund && est !== 'cancelled' ? '<button type="button" class="btn btn-line btn-sm" data-a="resend">Resend pass by SMS</button><button type="button" class="btn btn-line btn-sm" data-a="name">Change name</button>' : ''}
        ${canRefund ? `<button type="button" class="btn btn-primary btn-sm" data-a="refund">Send refund ${inr(r.amount)}</button>` : ''}
      </div>
      ${F && !canRefund && r.st === 'paid' && !r.refund ? '<p class="hint">Refunds only when Siete cancels or postpones (refund policy). This event is going ahead.</p>' : ''}
      ${!F && r.st === 'pending' ? '<p class="hint">Payment not confirmed yet. The owner matches it under Payments.</p>' : ''}
      ${r.real ? '<p class="hint">This entry was made in the participant app in this browser. Changes here show on their dashboard.</p>' : ''}`, (dr, close) => {
      dr.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'resend') { toast(`Pass link sent to ${maskM(r.mob)}`); logMsg({ ev: r.ev, aud: r.name, ch: 'SMS', n: 1, text: `Your ${e.pass || 'pass'} for ${e.name}: ${r.pass}. Open it in the Siete app.` }); }
        if (b.dataset.a === 'name') {
          const bd = await ask('Change the name on this entry', `<div class="adm-sheet-f"><div class="field"><label for="nNew">Name as it should print</label><input id="nNew" value="${esc(r.name)}" maxlength="40" data-req></div></div><p class="sheet-p">They get an SMS confirming the change.</p>`, 'Save name');
          if (!bd) return; const to = $('#nNew', bd).value.trim(); patchRow(r, { name: to }, (rr) => { rr.holder = to; }); toast('Name changed'); close(); render(true);
        }
        if (b.dataset.a === 'refund') { close(); refundOne(r); }
      });
    });
  }
  async function refundOne(r) {
    if (!(await ask(`Refund ${inr(r.amount)} to ${esc(r.name)}?`, `<p class="sheet-p">Goes back to the account they paid from, through Razorpay. Usually 5 to 7 working days. They get an SMS.</p>`, 'Send refund'))) return;
    const ref = 'rfnd_' + Math.random().toString(36).slice(2, 10).toUpperCase();
    patchRow(r, { refund: { status: 'done', amount: r.amount, at: TODAY, ref } });
    toast(`Refund of ${inr(r.amount)} sent`); render(true);
  }

  /* ======================= PAYMENTS ======================= */
  function vPayments() {
    const pend = ROWS.filter((r) => r.st === 'pending').sort((a, b) => (a.paid < b.paid ? 1 : -1));
    const log = ROWS.filter((r) => r.paid).map((r) => ({ r, at: r.paid, evt: r.st === 'failed' ? 'payment.failed' : r.st === 'pending' ? 'payment.authorized' : 'payment.captured' }))
      .concat(ROWS.filter((r) => r.refund && r.refund.status === 'done').map((r) => ({ r, at: (r.refund.at || TODAY) + 'T10:00:00', evt: 'refund.processed' })))
      .sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 30);
    return head('Payments', 'UPI payments through Razorpay. A payment is confirmed when Razorpay’s webhook arrives; if it doesn’t, it waits here.') + `
      <section class="adm-box"><h2>Waiting to be matched <span class="adm-count">${pend.length}</span></h2>
      ${pend.length ? `<p class="hint">The person saw “Payment pending”. Check the UTR against Siete’s bank statement or the Razorpay dashboard, then confirm. Their ${'pass'} is issued straight away.</p><ul class="adm-pend">${pend.map((r) => `<li><span><b>${esc(r.name)}</b><small>${esc(evName(r.ev))} · ${esc(r.cat)} · ${dm(r.paid)}, ${hm(r.paid)} · <span class="mono">${esc(r.payId)}</span>${r.real ? ' · signed up here' : ''}</small></span><b class="num">${inr(r.amount)}</b><span class="adm-pend-b"><button type="button" class="btn btn-primary btn-sm" data-ok="${esc(r.id)}">Confirm</button><button type="button" class="btn btn-line btn-sm" data-fail="${esc(r.id)}">Mark failed</button></span></li>`).join('')}</ul>` : '<p class="adm-empty">All payments are matched.</p>'}</section>
      <section class="adm-box"><h2>Webhook log</h2><p class="hint">Latest 30 events from Razorpay.</p><div class="adm-tw"><table class="adm-t"><thead><tr><th>When</th><th>Event</th><th>Who</th><th>Payment ID</th><th>Amount</th></tr></thead><tbody>${log.map(({ r, at, evt }) => `<tr data-row="${esc(r.id)}" tabindex="0"><td>${dm(at)}, ${hm(at)}</td><td><code class="adm-code k-${evt.split('.')[1]}">${evt}</code></td><td>${esc(r.name)}<small>${esc(evName(r.ev))}</small></td><td class="mono">${esc(r.payId)}</td><td class="num">${evt === 'refund.processed' ? inr(-r.amount) : inr(r.amount)}</td></tr>`).join('')}</tbody></table></div></section>`;
  }
  function bindPayments() {
    $$('[data-ok]', $('#aView')).forEach((b) => b.addEventListener('click', async () => {
      const r = ROWS.find((x) => x.id === b.dataset.ok);
      const bd = await ask(`Confirm ${esc(r.name)}’s payment`, `<div class="adm-sheet-f"><div class="field"><label for="uUtr">UTR from the bank statement</label><input id="uUtr" inputmode="numeric" maxlength="12" placeholder="12 digits" data-req aria-describedby="uUtrErr"><p class="f-err" id="uUtrErr" hidden>Enter the 12-digit UTR.</p></div></div><p class="sheet-p">${inr(r.amount)} for ${esc(evName(r.ev))}. They get their ${esc(CAT[r.ev].pass || 'pass')} by SMS.</p>`, 'Confirm and issue pass');
      if (!bd) return;
      const utr = $('#uUtr', bd).value.replace(/\D/g, '');
      const pass = nextPass(r.ev);
      patchRow(r, { st: 'paid', utr, pass }, (rr) => { delete rr.status; rr.pass = pass; rr.utr = utr; });
      toast(`Confirmed. ${CAT[r.ev].pass || 'Pass'} ${pass} issued.`); render(true);
    }));
    $$('[data-fail]').forEach((b) => b.addEventListener('click', async () => {
      const r = ROWS.find((x) => x.id === b.dataset.fail);
      if (!(await ask(`Mark ${esc(r.name)}’s payment as failed?`, '<p class="sheet-p">Their entry is released. They get an SMS asking them to try again; if money left their bank, it comes back automatically within 5 working days.</p>', 'Mark failed', true))) return;
      patchRow(r, { st: 'failed' }, (rr) => { rr.status = 'failed'; });
      toast('Marked failed'); render(true);
    }));
  }

  /* ======================= REFUNDS ======================= */
  function vRefunds() {
    const req = ROWS.filter((r) => r.refund && r.refund.status === 'requested');
    const due = dueRows();
    const done = ROWS.filter((r) => r.refund && r.refund.status === 'done').sort((a, b) => (a.refund.at < b.refund.at ? 1 : -1));
    const tbl = (rows, act) => `<div class="adm-tw"><table class="adm-t"><thead><tr><th>Name</th><th>Event</th><th>Amount</th><th>${act ? 'Asked / due' : 'Sent'}</th><th>${act ? '<span class="sr-only">Action</span>' : 'Refund ID'}</th></tr></thead><tbody>${rows.map((r) => `<tr data-row="${esc(r.id)}" tabindex="0"><td><b>${esc(r.name)}</b><small>${maskM(r.mob)}</small></td><td>${esc(evName(r.ev))}</td><td class="num">${inr(r.amount)}</td><td>${act ? (r.refund && r.refund.status === 'requested' ? 'Asked ' + dm(r.refund.at) : 'Due by ' + dm((r.refund && r.refund.by) || (CAT[r.ev] || {}).refundBy)) : dm(r.refund.at)}</td><td>${act ? `<button type="button" class="btn btn-primary btn-sm" data-rf="${esc(r.id)}">Send refund</button>` : `<span class="mono">${esc(r.refund.ref || '')}</span>`}</td></tr>`).join('')}</tbody></table></div>`;
    return head('Refunds', 'Only when Siete cancels an event, or postpones it and someone can’t make the new date. Full fee, back to the account they paid from.') + `
      <section class="adm-box"><h2>Asked for, postponed events <span class="adm-count">${req.length}</span></h2>${req.length ? tbl(req, true) : '<p class="adm-empty">No requests.</p>'}</section>
      <section class="adm-box"><div class="adm-box-h"><h2>Due, cancelled events <span class="adm-count">${due.length}</span></h2>${due.length ? `<button type="button" class="btn btn-primary btn-sm" id="rfAll">Send all ${due.length} (${inr(due.reduce((a, r) => a + r.amount, 0))})</button>` : ''}</div>${due.length ? tbl(due.slice(0, 25), true) + (due.length > 25 ? `<p class="hint">Showing 25 of ${due.length}.</p>` : '') : '<p class="adm-empty">Nothing due.</p>'}</section>
      <section class="adm-box"><h2>Sent <span class="adm-count">${done.length}</span></h2>${done.length ? tbl(done.slice(0, 15), false) + (done.length > 15 ? `<p class="hint">Latest 15 of ${done.length}, ${inr(done.reduce((a, r) => a + r.amount, 0))} in total.</p>` : '') : '<p class="adm-empty">None yet.</p>'}</section>`;
  }
  function bindRefunds() {
    $$('[data-rf]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); refundOne(ROWS.find((x) => x.id === b.dataset.rf)); }));
    const all = $('#rfAll');
    if (all) all.addEventListener('click', async () => {
      const due = dueRows();
      if (!(await ask(`Send ${due.length} refunds?`, `<p class="sheet-p">${inr(due.reduce((a, r) => a + r.amount, 0))} in total, through Razorpay. Each person gets an SMS when theirs is sent.</p>`, 'Send all refunds'))) return;
      const sample = {}; const real = [];
      due.forEach((r) => { const rf = { status: 'done', amount: r.amount, at: TODAY, ref: 'rfnd_' + Math.random().toString(36).slice(2, 10).toUpperCase() }; r.refund = rf; if (r.real) real.push(r); else sample[r.id] = { refund: rf }; });
      A.update((d) => { d.regs = d.regs || {}; Object.entries(sample).forEach(([k, v]) => { d.regs[k] = Object.assign(d.regs[k] || {}, v); }); });
      real.forEach((r) => writeReal(r, (rr) => { rr.refund = r.refund; }));
      toast(`${due.length} refunds sent`); render(true);
    });
  }

  /* ======================= TEAMS ======================= */
  function teamsAll() {
    return ROWS.filter((r) => (CAT[r.ev] || {}).team && r.st === 'paid' && !(r.refund && r.refund.status)).map((r) => {
      const e = CAT[r.ev];
      const conf = r.players ? r.players.filter((p) => p.st === 'in').length : r.squad.conf;
      const total = r.players ? r.players.length : r.squad.total;
      const wv = r.players ? r.players.filter((p) => p.waiver).length : r.squad.waivers;
      return { r, ev: r.ev, name: r.team, cap: r.name, conf, total, wv, short: conf < e.min, left: e.rosterIso ? dayDiff(e.rosterIso) : null };
    });
  }
  function vTeams(q) {
    const tids = evIds().filter((id) => CAT[id].team && statusOf(id) !== 'finished');
    const ev = q.get('ev') || tids[0]; const e = CAT[ev];
    const ts = teamsAll().filter((t) => t.ev === ev).sort((a, b) => (a.short === b.short ? a.name.localeCompare(b.name) : a.short ? -1 : 1));
    const short = ts.filter((t) => t.short);
    return head('Teams', 'Squads, confirmations and waivers. Captains add players; each player confirms with their own number.', `<button type="button" class="btn btn-line btn-sm" id="tCsv">${ic('dl')}Squads CSV</button>`) + `
      <div class="adm-filters"><div class="field"><label class="sr-only" for="tEv">Event</label><select id="tEv">${evOpts(ev, tids)}</select></div></div>
      <ul class="adm-kpis adm-kpis-s"><li><span>Teams</span><b>${ts.length}</b><small>of ${metaOf(ev).cap}</small></li><li><span>Players confirmed</span><b>${num(ts.reduce((a, t) => a + t.conf, 0))}</b><small>${num(ts.reduce((a, t) => a + t.total, 0))} added</small></li><li><span>Below ${e.min} players</span><b>${short.length}</b><small>Squads close ${esc(e.rosterBy || '')}${e.rosterIso ? `, ${dayDiff(e.rosterIso)} days` : ''}</small></li></ul>
      <section class="adm-box adm-box-flush"><div class="adm-box-h adm-pad"><h2>${esc(e.name)}</h2>${short.length ? `<button type="button" class="btn btn-primary btn-sm" id="tChase">Remind ${short.length} captains</button>` : ''}</div>
      ${ts.length ? `<div class="adm-tw"><table class="adm-t"><thead><tr><th>Team</th><th>Captain</th><th>Confirmed</th><th>Waivers</th><th>Pass</th><th>Status</th></tr></thead><tbody>${ts.map((t) => `<tr data-row="${esc(t.r.id)}" tabindex="0"><td><b>${esc(t.name)}</b></td><td>${esc(t.cap)}<small>${maskM(t.r.mob)}</small></td><td class="num">${t.conf} <small>of ${t.total}</small></td><td class="num">${t.wv}/${t.conf}</td><td class="mono">${esc(t.r.pass || '')}</td><td>${t.short ? chip(t.left != null && t.left <= 3 ? 'bad' : 'warn', `Needs ${e.min - t.conf} more`) : chip('ok', 'Ready')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="adm-empty adm-pad">No teams yet. Entries open ' + dm(metaOf(ev).opened) + '.</p>'}</section>`;
  }
  function bindTeams(q) {
    $('#tEv').addEventListener('change', (e) => { location.hash = '#teams?ev=' + e.target.value; });
    const ev = q.get('ev') || $('#tEv').value;
    const ch = $('#tChase');
    if (ch) ch.addEventListener('click', async () => {
      const short = teamsAll().filter((t) => t.ev === ev && t.short);
      if (!(await ask(`Remind ${short.length} captains?`, `<p class="sheet-p">SMS: “Siete: ${esc(CAT[ev].name)} squads close ${esc(CAT[ev].rosterBy || '')}. Your team needs ${CAT[ev].min} confirmed players. Add or chase them in the Siete app.”</p>`, 'Send reminders'))) return;
      logMsg({ ev, aud: 'Captains of short squads', ch: 'SMS', n: short.length, text: `${CAT[ev].name} squads close ${CAT[ev].rosterBy}. Your team needs ${CAT[ev].min} confirmed players.` });
      toast(`${short.length} captains reminded`);
    });
    $('#tCsv').addEventListener('click', () => {
      const ts = teamsAll().filter((t) => t.ev === ev);
      download(`siete-squads-${ev}-${TODAY}.csv`, csv([['Team', 'Captain', 'Captain mobile', 'Confirmed', 'Added', 'Waivers', 'Pass']].concat(ts.map((t) => [t.name, t.cap, t.r.mob, t.conf, t.total, t.wv, t.r.pass]))));
    });
  }

  /* ======================= CHECK-IN ======================= */
  function vCheckin(q) {
    const ids = evIds().filter((id) => !['finished', 'cancelled', 'draft'].includes(statusOf(id)));
    const ev = q.get('ev') || ids[0]; const e = CAT[ev];
    let scans = {}; try { scans = (JSON.parse(localStorage.getItem(DESK)) || {}).scans || {}; } catch (er) { /* */ }
    const mine = Object.entries(scans).filter(([k]) => k.startsWith(ev + '|')).map(([k, v]) => Object.assign({ pass: k.split('|')[1] }, v)).sort((a, b) => (a.at < b.at ? 1 : -1));
    const expected = filled(ev);
    const desks = {}; mine.forEach((s) => { desks[s.desk] = desks[s.desk] || { n: 0, by: new Set() }; desks[s.desk].n++; desks[s.desk].by.add(s.by); });
    const verb = e.passUse === 'kit collection' ? 'Kits collected' : e.passUse === 'weigh-in' ? 'Weighed in' : 'Checked in';
    const staff = (ov().staff || []).filter((s) => s.role === 'desk' && s.ev === ev);
    return head('Check-in', 'Live from the staff desk app. First scan of a pass wins; a second scan shows who already collected.', `<a class="btn btn-line btn-sm" href="staff.html" target="_blank" rel="noopener">${ic('ext')}Open staff desk</a>`) + `
      <div class="adm-filters"><div class="field"><label class="sr-only" for="cEv">Event</label><select id="cEv">${evOpts(ev, ids)}</select></div></div>
      <ul class="adm-kpis adm-kpis-s"><li><span>${verb}</span><b>${num(mine.length)}</b><small>of ${num(expected)} ${e.team ? 'teams' : 'entries'}</small>${bar(mine.length, expected)}</li><li><span>Desks active</span><b>${Object.keys(desks).length}</b><small>${staff.length} desk staff assigned</small></li><li><span>${esc(e.passUse === 'kit collection' ? 'Collection day' : 'Event day')}</span><b>${esc(shortDay(e.passUse === 'kit collection' ? addDays(e.date, -1) : e.date))}</b><small>${dayDiff(e.date) > 0 ? `In ${dayDiff(e.date)} days` : dayDiff(e.date) === 0 ? 'Today' : 'Done'}</small></li></ul>
      <div class="adm-2"><section class="adm-box"><h2>By desk</h2>${Object.keys(desks).length ? `<table class="adm-t"><thead><tr><th>Desk</th><th>Scans</th><th>Staff</th></tr></thead><tbody>${Object.entries(desks).map(([d, v]) => `<tr><td>Desk ${esc(d)}</td><td class="num">${v.n}</td><td>${esc([...v.by].join(', '))}</td></tr>`).join('')}</tbody></table>` : `<p class="adm-empty">No scans yet. Desks start on ${esc(shortDay(e.passUse === 'kit collection' ? addDays(e.date, -1) : e.date))}.</p>`}
        <h3>Desk staff</h3>${staff.length ? `<ul class="adm-mini">${staff.map((s) => `<li>${esc(s.name)} <small>${s.seen ? 'last seen ' + dm(s.seen) : 'invited, not signed in yet'}</small></li>`).join('')}</ul>` : `<p class="hint">Nobody assigned. <a href="#staff">Add desk staff</a></p>`}</section>
      <section class="adm-box"><h2>Latest scans</h2>${mine.length ? `<ul class="adm-mini">${mine.slice(0, 12).map((s) => `<li><b>${esc(s.name || s.pass)}</b> <span class="mono">${esc(s.pass)}</span><small>${dm(s.at)}, ${hm(s.at)} · desk ${esc(s.desk)} · ${esc(s.by)}</small></li>`).join('')}</ul>` : '<p class="adm-empty">Nothing scanned for this event in this browser. Try the staff desk.</p>'}</section></div>`;
  }

  /* ======================= RESULTS ======================= */
  function vResults(q) {
    const res = ov().results || {};
    const past = evIds().filter((id) => statusOf(id) === 'finished');
    const up = evIds().filter((id) => !['finished', 'cancelled', 'draft'].includes(statusOf(id)) && !CAT[id].team);
    const ev = q.get('ev') || 'sr10k';
    return head('Results', 'Upload the timing company’s CSV. Each finisher gets their time on their dashboard and a certificate by SMS.') + `
      <section class="adm-box"><h2>Published</h2><div class="adm-tw"><table class="adm-t"><thead><tr><th>Event</th><th>Finishers</th><th>Published</th><th></th></tr></thead><tbody>${past.concat(Object.keys(res).filter((k) => !past.includes(k))).map((id) => `<tr><td><b>${esc(evName(id))}</b></td><td class="num">${num((res[id] && res[id].rows) || metaOf(id).finished)}</td><td>${res[id] ? dm(res[id].at) : dmy(addDays(CAT[id].date, 2))}</td><td><a href="results.html" target="_blank" rel="noopener">Results page</a></td></tr>`).join('')}</tbody></table></div></section>
      <section class="adm-box"><h2>Upload results</h2>
        <div class="adm-grid adm-grid-3"><div class="field"><label for="xEv">Event</label><select id="xEv">${evOpts(ev, up)}</select></div>
        <div class="field adm-span2"><label for="xFile">Results file (CSV)</label><input id="xFile" type="file" accept=".csv,text/csv" aria-describedby="xHint"><p class="hint" id="xHint">Columns: bib, name, gender, category, gun time, chip time. <button type="button" class="linkish" id="xSample">Use a sample file</button></p></div></div>
        <div id="xPrev"></div></section>`;
  }
  function bindResults() {
    const prev = $('#xPrev');
    const show = (text, ev) => {
      const lines = text.trim().split(/\r?\n/).map((l) => l.split(',').map((c) => c.trim()));
      const hdr = lines.shift() || []; const bibs = new Set(evRows(ev).filter(isConfirmed).map((r) => r.pass));
      const bad = lines.map((l, i) => [i + 2, l]).filter(([, l]) => !bibs.has(String(l[0]).padStart(4, '0')));
      prev.innerHTML = `<div class="adm-check"><p>${chip('ok', `${num(lines.length)} rows read`)} ${chip(bad.length ? 'warn' : 'ok', bad.length ? `${bad.length} BIBs not in this event` : 'Every BIB matches an entry')}</p>
        ${bad.length ? `<p class="hint">Rows ${bad.slice(0, 6).map(([n]) => n).join(', ')}${bad.length > 6 ? '…' : ''} will be left out. Fix them in the file and upload again, or publish without them.</p>` : ''}
        <div class="adm-tw"><table class="adm-t"><thead><tr>${hdr.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${lines.slice(0, 8).map((l) => `<tr>${l.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="hint">First 8 rows.</p><button type="button" class="btn btn-primary" id="xPub">Publish ${num(lines.length - bad.length)} results</button></div>`;
      $('#xPub').addEventListener('click', async () => {
        if (!(await ask(`Publish ${esc(evName(ev))} results?`, `<p class="sheet-p">${num(lines.length - bad.length)} finishers see their time on their dashboard and get a certificate link by SMS. You can replace the file later.</p>`, 'Publish'))) return;
        A.update((d) => { d.results = d.results || {}; d.results[ev] = { at: TODAY, rows: lines.length - bad.length }; });
        toast('Results published'); render(true);
      });
    };
    $('#xFile').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; f.text().then((t) => show(t, $('#xEv').value)); });
    $('#xSample').addEventListener('click', () => {
      const ev = $('#xEv').value; const r = rng(42); const rows = evRows(ev).filter(isConfirmed).slice(0, 60);
      const t = (base) => { const s = base + Math.floor(r() * 1800); return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
      const lines = ['bib,name,gender,category,gun time,chip time'].concat(rows.map((x) => { const g = t(2400); return [x.pass, x.name, x.g ? x.g[0] : '', x.cat, g, g].join(','); }));
      lines.push('9999,Unknown Runner,M,10K run,0:52:10,0:51:58');
      show(lines.join('\n'), ev);
    });
  }

  /* ======================= MESSAGES ======================= */
  const TPL = [
    ['update', 'Event update', 'Siete: {event}: {text} Details in the Siete app. -Siete Athletic Hub'],
    ['remind', 'Reminder', 'Siete: Reminder for {event}, {date}. {text} Your pass is in the Siete app. -Siete Athletic Hub'],
    ['pay', 'Payment pending', 'Siete: Your payment for {event} hasn’t reached us yet. {text} -Siete Athletic Hub'],
  ];
  const audiences = (ev) => {
    const rs = evRows(ev);
    const out = [['all', 'Everyone with a confirmed entry', rs.filter(isConfirmed).length]];
    if (fin()) out.push(['pending', 'Payment pending', rs.filter((r) => r.st === 'pending').length]);
    if ((CAT[ev] || {}).team) out.push(['cap', 'Team captains', rs.filter(isConfirmed).length], ['short', 'Captains of short squads', teamsAll().filter((t) => t.ev === ev && t.short).length]);
    if ((CAT[ev] || {}).passUse === 'kit collection') { let sc = {}; try { sc = (JSON.parse(localStorage.getItem(DESK)) || {}).scans || {}; } catch (e) { /* */ } out.push(['kit', 'Haven’t collected their kit', rs.filter(isConfirmed).filter((r) => !sc[ev + '|' + r.pass]).length]); }
    return out;
  };
  function vMessages(q) {
    const ids = liveIds(); const ev = q.get('ev') && ids.includes(q.get('ev')) ? q.get('ev') : ids[0];
    const hist = ov().messages || [];
    return head('Messages', 'SMS uses DLT-registered templates (Indian rules); only the {text} part can change. WhatsApp goes to people who opted in.') + `
      <div class="adm-2 adm-2-msg"><form class="adm-box adm-form" id="mF" novalidate><h2>New message</h2>
        <div class="field"><label for="mEv">Event</label><select id="mEv">${evOpts(ev, ids)}</select></div>
        <div class="field"><label for="mAud">Send to</label><select id="mAud"></select></div>
        <fieldset class="field adm-seg"><legend>Channel</legend>${[['both', 'SMS and WhatsApp'], ['sms', 'SMS'], ['wa', 'WhatsApp']].map(([v, l], i) => `<label><input type="radio" name="mCh" value="${v}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('')}</fieldset>
        <div class="field"><label for="mTpl">Template</label><select id="mTpl">${TPL.filter((x) => fin() || x[0] !== 'pay').map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
        <div class="field"><label for="mTxt">Your text</label><textarea id="mTxt" rows="3" maxlength="90" aria-describedby="mCnt mErr" placeholder="Bag drop opens at 4:30 am."></textarea><p class="hint" id="mCnt"></p><p class="f-err" id="mErr" hidden>Write the message.</p></div>
        <div class="adm-bubble" aria-live="polite"><span>Preview</span><p id="mPrev"></p></div>
        <button class="btn btn-primary" type="submit" id="mSend">Send</button></form>
      <section class="adm-box"><h2>Sent</h2>${hist.length ? `<ul class="adm-hist">${hist.slice(0, 20).map((m) => `<li><span class="adm-hist-h"><b>${esc(evName(m.ev))}</b><small>${dm(m.at)}, ${hm(m.at)} · ${esc(m.ch)} · ${num(m.n)} ${m.n === 1 ? 'person' : 'people'} · ${esc(m.aud)}</small></span><p>${esc(m.text)}</p><small>By ${esc(m.by)}</small></li>`).join('')}</ul>` : '<p class="adm-empty">Nothing sent yet.</p>'}</section></div>`;
  }
  function bindMessages() {
    const f = $('#mF'); const ev = () => $('#mEv').value;
    const fillAud = () => { $('#mAud').innerHTML = audiences(ev()).map(([v, l, n]) => `<option value="${v}" data-n="${n}">${l} (${num(n)})</option>`).join(''); };
    const upd = () => {
      const e = CAT[ev()]; const tpl = TPL.find((x) => x[0] === $('#mTpl').value)[2];
      const txt = $('#mTxt').value.trim() || '…';
      const out = tpl.replace('{event}', e.name).replace('{date}', shortDay(e.date)).replace('{text}', txt);
      $('#mPrev').textContent = out;
      const parts = Math.ceil(out.length / 153) || 1;
      $('#mCnt').textContent = `${$('#mTxt').value.length}/90 · SMS ${out.length} characters, ${parts} part${parts > 1 ? 's' : ''}`;
      const n = Number($('#mAud').selectedOptions[0].dataset.n);
      $('#mSend').textContent = `Send to ${num(n)} ${n === 1 ? 'person' : 'people'}`; $('#mSend').disabled = !n;
    };
    fillAud(); upd();
    $('#mEv').addEventListener('change', () => { fillAud(); upd(); });
    ['#mAud', '#mTpl'].forEach((s) => $(s).addEventListener('change', upd));
    $('#mTxt').addEventListener('input', upd);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!$('#mTxt').value.trim()) { $('#mErr').hidden = false; $('#mTxt').focus(); return; }
      $('#mErr').hidden = true;
      const n = Number($('#mAud').selectedOptions[0].dataset.n); const ch = { both: 'SMS + WhatsApp', sms: 'SMS', wa: 'WhatsApp' }[f.mCh.value];
      if (!(await ask(`Send to ${num(n)} people?`, `<p class="sheet-p">By ${ch}. Messages can’t be recalled once sent.</p><p class="adm-bubble-s">${esc($('#mPrev').textContent)}</p>`, 'Send now'))) return;
      logMsg({ ev: ev(), aud: $('#mAud').selectedOptions[0].textContent.replace(/ \(.*\)$/, ''), ch, n, text: $('#mPrev').textContent });
      toast(`Sent to ${num(n)} people`); render(true);
    });
  }

  /* ======================= STAFF ======================= */
  function vStaff() {
    const st = ov().staff || []; const me = who();
    return head('Staff', 'Who can sign in. Owner: everything, including payments, refunds and GST settings. Event manager: events, entries, teams, check-in, results and messages, with no money shown. Desk staff: the staff desk app for one event, nothing else.') + `
      <section class="adm-box adm-box-flush"><div class="adm-tw"><table class="adm-t"><thead><tr><th>Name</th><th>Mobile</th><th>Role</th><th>Last signed in</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${st.map((s, i) => `<tr><td><b>${esc(s.name)}</b>${s.mob === me.mob ? '<small>You</small>' : ''}</td><td>${esc(prettyMob(s.mob))}</td><td>${ROLE[s.role]}${s.ev ? `<small>${esc(evName(s.ev))}</small>` : ''}</td><td>${s.seen ? `${dm(s.seen)}, ${hm(s.seen)}` : `Invited ${dm(s.invited)}`}</td><td>${s.role === 'owner' ? '' : `<button type="button" class="btn btn-line btn-sm" data-rm="${i}">Remove</button>`}</td></tr>`).join('')}</tbody></table></div></section>
      <form class="adm-box adm-form" id="sF" novalidate><h2>Add someone</h2><div class="adm-grid adm-grid-4">
        <div class="field"><label for="sName">Name</label><input id="sName" autocomplete="off" aria-describedby="sNameErr"><p class="f-err" id="sNameErr" hidden>Enter their name.</p></div>
        <div class="field"><label for="sMob">Mobile</label><div class="ph"><span aria-hidden="true">+91</span><input id="sMob" type="tel" inputmode="numeric" maxlength="16" aria-describedby="sMobErr"></div><p class="f-err" id="sMobErr" hidden></p></div>
        <div class="field"><label for="sRole">Role</label><select id="sRole"><option value="desk">Desk staff</option><option value="events">Event manager</option></select></div>
        <div class="field" id="sEvF"><label for="sEv">Desk for</label><select id="sEv">${evOpts('', liveIds())}</select></div></div>
        <p class="hint">They get an SMS with a sign-in link. Desk access ends the day after the event.</p>
        <button class="btn btn-primary" type="submit">Send invite</button></form>`;
  }
  function bindStaff() {
    $('#sRole').addEventListener('change', (e) => { $('#sEvF').hidden = e.target.value !== 'desk'; });
    $('#sF').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#sName').value.trim(); const mob = S.normMob($('#sMob').value);
      $('#sNameErr').hidden = !!name; const me = $('#sMobErr');
      const dup = mob && (ov().staff || []).some((s) => s.mob === mob);
      me.textContent = !mob ? (S.MOB_ERR || 'Enter a 10-digit mobile number.') : dup ? 'This number is already on the staff list.' : ''; me.hidden = !me.textContent;
      if (!name || !mob || dup) { (name ? $('#sMob') : $('#sName')).focus(); return; }
      const role = $('#sRole').value;
      A.update((d) => { d.staff.push({ mob, name, role, ev: role === 'desk' ? $('#sEv').value : undefined, seen: null, invited: TODAY }); });
      toast(`Invite sent to ${name}`); render(true);
    });
    $$('[data-rm]').forEach((b) => b.addEventListener('click', async () => {
      const s = ov().staff[Number(b.dataset.rm)];
      if (!(await ask(`Remove ${esc(s.name)}?`, '<p class="sheet-p">They’re signed out on every device straight away.</p>', 'Remove', true))) return;
      A.update((d) => { d.staff = d.staff.filter((x) => x.mob !== s.mob); }); toast(`${s.name} removed`); render(true);
    }));
  }

  /* ======================= SETTINGS ======================= */
  function vSettings() {
    const s = ov().settings || {};
    const need = (k) => (s[k] ? '' : ' <span class="adm-need">Needed from Siete</span>');
    const f = (id, label, val, ph, hint, k) => `<div class="field"><label for="${id}">${label}${k ? need(k) : ''}</label><input id="${id}" value="${esc(val || '')}" placeholder="${esc(ph || '')}"${hint ? ` aria-describedby="${id}H"` : ''}>${hint ? `<p class="hint" id="${id}H">${hint}</p>` : ''}</div>`;
    return head('Settings', 'Business details print on every invoice and receipt. Owner only.') + `
      <form class="adm-form" id="setF" novalidate>
      <section class="adm-box"><h2>Business and GST</h2><div class="adm-grid">
        ${f('gLegal', 'Legal name', s.legal || 'Siete Athletic Hub Global Sports Academy Pvt Ltd', '', '')}
        ${f('gGstin', 'GSTIN', s.gstin, '29AAAAA0000A1Z5', 'Invoices show a placeholder until this is filled.', 'gstin')}
        <div class="field adm-span2"><label for="gAddr">Registered office address${need('addr')}</label><textarea id="gAddr" rows="2" placeholder="As on the GST certificate">${esc(s.addr || '')}</textarea></div>
        ${f('gSac', 'SAC code', s.sac || '999652', '', 'Sports event organisation services. Check with Siete’s CA.')}
        ${f('gRate', 'GST rate', s.rate || '18% (CGST 9% + SGST 9%)', '', 'IGST applies when the buyer’s GSTIN is from another state.')}
        <p class="f-err adm-span2" id="gErr" hidden>That GSTIN doesn’t look right: 15 characters, like 29ABCDE1234F1Z5.</p>
      </div></section>
      <section class="adm-box"><h2>Payments</h2><div class="adm-grid">
        <div class="field"><span class="adm-lab">Razorpay account${need('rzp')}</span><p class="adm-note">To be opened in Siete’s name, with Siete’s current account for settlements. Keys go in the server settings, never here.</p></div>
        ${f('pDays', 'Refunds are sent within (working days)', s.refundDays || '7', '', 'Shown on the refund policy and in cancellation messages.')}
      </div></section>
      <section class="adm-box"><h2>SMS and WhatsApp</h2><div class="adm-grid">
        ${f('mEnt', 'DLT entity ID', s.dlt, '19 digits', 'From Siete’s DLT registration (Jio, Airtel or Vi portal).', 'dlt')}
        ${f('mSender', 'SMS sender ID', s.sender || 'SIETEH', '6 letters', '')}
        ${f('mWa', 'WhatsApp Business number', s.wa, '+91', 'Needs Meta business verification in Siete’s name.', 'wa')}
      </div></section>
      <div class="adm-form-acts"><button class="btn btn-primary" type="submit">Save settings</button></div></form>`;
  }
  function bindSettings() {
    $('#setF').addEventListener('submit', (e) => {
      e.preventDefault();
      const g = $('#gGstin').value.trim().toUpperCase();
      if (g && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g)) { $('#gErr').hidden = false; $('#gGstin').setAttribute('aria-invalid', 'true'); $('#gGstin').focus(); return; }
      $('#gErr').hidden = true; $('#gGstin').removeAttribute('aria-invalid');
      A.update((d) => { d.settings = Object.assign(d.settings || {}, { legal: $('#gLegal').value.trim(), gstin: g, addr: $('#gAddr').value.trim(), sac: $('#gSac').value.trim(), rate: $('#gRate').value.trim(), refundDays: $('#pDays').value.trim(), dlt: $('#mEnt').value.trim(), sender: $('#mSender').value.trim(), wa: $('#mWa').value.trim() }); });
      toast('Settings saved'); render(true);
    });
  }

  /* ---------- router ---------- */
  const VIEWS = {
    dash: [vDash], events: [vEvents], regs: [vRegs, bindRegs], payments: [vPayments, bindPayments], refunds: [vRefunds, bindRefunds],
    teams: [vTeams, bindTeams], checkin: [vCheckin, (q) => $('#cEv').addEventListener('change', (e) => { location.hash = '#checkin?ev=' + e.target.value; })],
    results: [vResults, bindResults], messages: [vMessages, bindMessages], staff: [vStaff, bindStaff], settings: [vSettings, bindSettings],
  };
  const parse = () => { const h = location.hash.slice(1) || 'dash'; const [path, qs] = h.split('?'); return { path, q: new URLSearchParams(qs || '') }; };
  function render(keep) {
    const { path, q } = parse(); const view = $('#aView'); if (!view) return;
    const y = keep ? scrollY : 0;
    let key = path, html;
    if (path.startsWith('event/')) { const id = path.slice(6); key = 'events'; html = vEvent(id); view.innerHTML = html; bindEvent(id); }
    else {
      if (VIEWS[path] && !can(path)) { key = path; view.innerHTML = head('Owner only', 'Payments, refunds, staff and settings are for the owner. Ask Vimal if you need something here.') + '<p><a class="btn btn-primary btn-sm" href="#dash">Back to the dashboard</a></p>'; }
      else { if (!VIEWS[path]) key = 'dash'; const [v, b] = VIEWS[key]; view.innerHTML = v(q); if (b) b(q); }
    }
    $$('[data-nav]').forEach((a) => { if (a.dataset.nav === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const lab = (NAV.find((n) => n[0] === key) || [])[1] || '';
    $('#aTopT').textContent = lab; document.title = `${lab}: Siete admin`;
    badges();
    if (keep) scrollTo(0, y); else { scrollTo(0, 0); view.focus({ preventScroll: true }); }
  }
  function reload(hash) { loadRows(); if (hash && location.hash !== hash) location.hash = hash; else render(true); }
  function route() { loadRows(); render(); }
  // table rows open their entry or link
  root.addEventListener('click', (e) => {
    if (e.target.closest('a,button,input,select,label')) return;
    const tr = e.target.closest('tr[data-row], tr[data-go]'); if (!tr) return;
    if (tr.dataset.go) location.hash = tr.dataset.go; else openRow(tr.dataset.row);
  });
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const tr = e.target.closest && e.target.closest('tr[data-row], tr[data-go]'); if (!tr || e.target !== tr) return;
    e.preventDefault(); if (tr.dataset.go) location.hash = tr.dataset.go; else openRow(tr.dataset.row);
  });
  addEventListener('hashchange', () => { if (who()) { loadRows(); render(); } });
  // the participant app or staff desk changed something in another tab
  addEventListener('storage', (e) => { if (who() && [KEY, 'siete.acct.v1', DESK].includes(e.key)) reload(); });

  seed();
  const demo = $('#admReset');
  if (demo) demo.addEventListener('click', async () => {
    if (!(await ask('Reset the admin sample data?', '<p class="sheet-p">Clears event changes, refunds, messages and staff made here. The participant sample account is reset too.</p>', 'Reset', true))) return;
    localStorage.removeItem(KEY); localStorage.removeItem(DESK); acct.reset(); seed(); toast('Sample data reset'); reload('#dash');
  });
  if (who()) { shell(); route(); } else signIn();
})();
