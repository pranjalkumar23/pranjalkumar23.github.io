/* Sample archive of past Siete events (mockup only). The live site reads these from the database.
   Generates ~56 events across 2023-2026 so the results page can be tested at scale.
   SIETE_PAST: newest first. SIETE_RESULTS(id): { cols, cls, rows, cats } built on demand. */
(() => {
  // deterministic random so the sample data is the same on every load
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = rng(7);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const int = (a, b) => a + Math.floor(r() * (b - a + 1));

  const SPORTS = {
    Running:    { key: 'run', img: 'media/run-sealink.jpg', kind: 'timed', unit: ['registered', 'finished'], names: ['Monsoon 10K', 'Sunrise 10K', 'Sea Link Dawn Run', 'Independence Day 5K', 'Diwali Night Run', 'Winter Half', 'Republic Run', 'Hill Road 10K'] },
    Football:   { key: 'football', img: 'media/football.jpg', kind: 'team', unit: ['teams', 'players'], names: ['Siete 5s Cup', 'Monsoon Turf Cup', 'Night 7s', 'Corporate 5s', 'Under-16 Cup'] },
    Badminton:  { key: 'badminton', img: 'media/badminton.jpg', kind: 'bracket', unit: ['players', 'matches'], names: ['Shuttle Smash', 'Shuttle Open', 'Doubles Weekender', 'Junior Shuttle'] },
    Cricket:    { key: 'cricket', img: 'media/cricket.jpg', kind: 'team', unit: ['teams', 'players'], names: ['Night Box Cricket', 'Box Cricket League', 'Tape Ball Cup', 'Office Overs'] },
    Swimming:   { key: 'swimming', img: 'media/swim.jpg', kind: 'timed', unit: ['registered', 'finished'], names: ['Splash Mile', 'Pool Sprint Meet', 'Masters Swim'] },
    MMA:        { key: 'mma', img: '', kind: 'bouts', unit: ['fighters', 'bouts'], names: ['Fight Night Amateur Open', 'Cage Rookies'] },
    Cycling:    { key: 'cycling', img: '', kind: 'timed', unit: ['riders', 'finished'], names: ['Sunday Century Ride', 'Ghat Climb'] },
    Pickleball: { key: 'pickleball', img: '', kind: 'bracket', unit: ['players', 'matches'], names: ['Pickle Open', 'Doubles Dink-off'] },
  };
  const CITIES = { Mumbai: 1, Bengaluru: 1 };
  const VENUES = {
    Running: { Mumbai: ['Marine Drive', 'Bandra Reclamation', 'Aarey Road'], Bengaluru: ['Cubbon Park', 'Hebbal Lake Road', 'Sankey Tank'] },
    Football: { Mumbai: ['Powai turf', 'Andheri turf'], Bengaluru: ['HSR Layout turf', 'Koramangala turf'] },
    Badminton: { Mumbai: ['Andheri Sports Complex'], Bengaluru: ['Koramangala Indoor Stadium'] },
    Cricket: { Mumbai: ['Malad box nets', 'Powai box nets'], Bengaluru: ['Whitefield nets', 'Sarjapur box nets'] },
    Swimming: { Mumbai: ['Andheri Sports Complex pool'], Bengaluru: ['Basavanagudi Aquatic Centre'] },
    MMA: { Mumbai: ['Andheri fight club'], Bengaluru: ['Koramangala fight club'] },
    Cycling: { Mumbai: ['Western Express Highway loop'], Bengaluru: ['Nandi Hills road'] },
    Pickleball: { Mumbai: ['Bandra courts'], Bengaluru: ['Indiranagar courts'] },
  };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // the four hand-written 2026 events shown on the home page come first
  const past = [
    { id: 'nbc', name: 'Night Box Cricket', sport: 'Cricket', city: 'Bengaluru', venue: 'Whitefield', date: '2026-11-21', counts: [[12, 'teams'], [96, 'players']] },
    { id: 'smash', name: 'Shuttle Smash', sport: 'Badminton', city: 'Mumbai', venue: 'Andheri Sports Complex', date: '2026-10-25', counts: [[148, 'players'], [0, 'matches']] },
    { id: '5sc26', name: 'Siete 5s Cup 2026', sport: 'Football', city: 'Bengaluru', venue: 'HSR Layout turf', date: '2026-09-27', counts: [[16, 'teams'], [138, 'players']] },
    { id: 'm10k', name: 'Monsoon 10K', sport: 'Running', city: 'Mumbai', venue: 'Marine Drive', date: '2026-08-09', counts: [[1240, 'registered'], [1186, 'finished']] },
  ];
  // generated archive: Jul 2026 back to Feb 2023, roughly one or two events a month
  let y = 2026, m = 6, n = 0;
  const seen = new Set(past.map((e) => e.name + e.date.slice(0, 4)));
  while (past.length < 56) {
    const sp = pick(['Running', 'Running', 'Running', 'Running', 'Football', 'Football', 'Football', 'Badminton', 'Badminton', 'Cricket', 'Cricket', 'Swimming', 'Swimming', 'MMA', 'Cycling', 'Pickleball']);
    const S = SPORTS[sp];
    const city = pick(Object.keys(CITIES));
    let name = pick(S.names);
    if (seen.has(name + y)) name = `${name} ${['II', 'Finale', 'Spring', 'Autumn'][n % 4]}`;
    seen.add(name + y);
    const day = String(int(3, 27)).padStart(2, '0');
    const big = S.kind === 'timed' ? int(180, 1400) : S.kind === 'team' ? int(8, 24) : S.kind === 'bouts' ? int(16, 48) : int(48, 192);
    const second = S.kind === 'timed' ? Math.round(big * (0.9 + r() * 0.08)) : S.kind === 'team' ? big * int(7, 10) : S.kind === 'bouts' ? Math.round(big / 2) : (r() < 0.4 ? 0 : Math.round(big * 0.9));
    past.push({ id: `e${y}${String(m + 1).padStart(2, '0')}${n}`, name: /\d{4}$/.test(name) ? name : name, sport: sp, city, venue: pick(VENUES[sp][city]),
      date: `${y}-${String(m + 1).padStart(2, '0')}-${day}`, counts: [[big, S.unit[0]], [second, S.unit[1]]] });
    n++;
    if (r() < 0.8) { m--; if (m < 0) { m = 11; y--; } }
    if (y === 2023 && m < 1) break;
  }
  past.forEach((e) => {
    const S = SPORTS[e.sport];
    e.key = S.key; e.img = e.img ?? S.img; e.kind = S.kind;
    const d = new Date(e.date + 'T00:00:00');
    e.year = d.getFullYear(); e.day = String(d.getDate()).padStart(2, '0'); e.mon = MON[d.getMonth()];
    e.label = `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]} ${d.getDate()} ${e.mon} ${e.year}`;
  });
  past.sort((a, b) => b.date.localeCompare(a.date));

  // ---- results, built on demand ----
  const FIRST_M = ['Rahul', 'Imran', 'Vikram', 'Karan', 'Aditya', 'Rohan', 'Arjun', 'Suresh', 'Nikhil', 'Siddharth', 'Farhan', 'Joseph', 'Manish', 'Harsh', 'Gaurav', 'Abhishek', 'Pranav', 'Varun', 'Tushar', 'Kiran'];
  const FIRST_F = ['Ananya', 'Sneha', 'Fatima', 'Priya', 'Kavya', 'Neha', 'Meera', 'Tanvi', 'Ritika', 'Aisha', 'Pooja', 'Divya', 'Shreya', 'Nisha', 'Lakshmi', 'Sara', 'Isha', 'Anjali', 'Ruchi', 'Zoya'];
  const INIT = 'ABDGIJKLMNPRSTVY';
  const TEAMS = ['Strikers', 'United', 'Rovers', 'Blues', 'Wolves', 'Titans', 'Warriors', 'XI', 'Kings', 'Juniors', 'Hitters', 'Bashers', 'Chargers', 'Falcons', 'Royals', 'Panthers', 'Rangers', 'Comets', 'Tigers', 'Sharks', 'Spartans', 'Legends', 'Mavericks', 'Raptors'];
  const AREAS = { Mumbai: ['Andheri', 'Bandra', 'Powai', 'Malad', 'Dadar', 'Worli', 'Kurla', 'Thane'], Bengaluru: ['HSR', 'Koramangala', 'Indiranagar', 'Whitefield', 'Jayanagar', 'BTM', 'Hebbal', 'Marathahalli'] };
  const t = (sec) => { const h = Math.floor(sec / 3600), mm = Math.floor((sec % 3600) / 60), ss = sec % 60; return (h ? h + ':' + String(mm).padStart(2, '0') : mm) + ':' + String(ss).padStart(2, '0'); };
  const cache = {};
  const HAND = {
    '5sc26': [[1, 'HSR Strikers', 'Winners', '5-1-0', '21'], [2, 'Koramangala FC', 'Runners-up', '4-1-1', '17'], [3, 'Indiranagar United', 'Semi-finals', '3-1-1', '14'], [3, 'Bellandur Blues', 'Semi-finals', '3-0-2', '12'], [5, 'Jayanagar Juniors', 'Quarter-finals', '2-1-1', '9'], [5, 'Whitefield Wolves', 'Quarter-finals', '2-0-2', '8'], [5, 'BTM Rovers', 'Quarter-finals', '1-2-1', '7'], [5, 'Marathahalli XI', 'Quarter-finals', '1-1-2', '6']],
  };

  window.SIETE_RESULTS = (id) => {
    if (cache[id]) return cache[id];
    const e = past.find((x) => x.id === id); if (!e) return null;
    const R = rng([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 3));
    const pk = (a) => a[Math.floor(R() * a.length)];
    let out;
    if (e.kind === 'timed') {
      const swim = e.sport === 'Swimming', ride = e.sport === 'Cycling';
      const cats = swim ? ['1,500 m Men', '1,500 m Women', '500 m Men', '500 m Women'] : ride ? ['100 km Men', '100 km Women', '50 km Open'] : ['10K Men', '10K Women', '5K Men', '5K Women'];
      const base = swim ? [1260, 1390, 420, 470] : ride ? [10800, 12000, 6300] : [2050, 2340, 1040, 1210];
      const finished = e.counts[1][0] || e.counts[0][0];
      const rows = [];
      cats.forEach((c, ci) => {
        const share = Math.max(5, Math.round(finished / cats.length * (0.7 + R() * 0.6)));
        let sec = base[ci];
        for (let i = 0; i < share; i++) {
          sec += Math.round(R() * (swim ? 9 : ride ? 120 : 14) + (i > share * 0.8 ? 25 : 1));
          const f = /Women/.test(c) ? pk(FIRST_F) : /Men/.test(c) ? pk(FIRST_M) : pk(R() < 0.5 ? FIRST_M : FIRST_F);
          rows.push([i + 1, String(1000 + ci * 1000 + i + int(0, 0)), `${f} ${pk([...INIT])}.`, c, t(sec)]);
        }
      });
      out = { cols: ['Pos', 'BIB', 'Name', 'Category', swim ? 'Time' : 'Chip time'], cls: ['pos', '', '', 'hide-sm', 'time'], rows, cats };
    } else if (e.kind === 'team') {
      if (HAND[id]) out = { cols: ['Pos', 'Team', 'Finish', 'W-D-L', 'Goals'], cls: ['pos', '', 'hide-sm', '', 'time'], rows: HAND[id], cats: [] };
      else {
        const nT = e.counts[0][0]; const used = new Set(); const rows = [];
        for (let i = 0; i < nT; i++) {
          let nm; do { nm = `${pk(AREAS[e.city])} ${pk(TEAMS)}`; } while (used.has(nm)); used.add(nm);
          const pos = i < 2 ? i + 1 : i < 4 ? 3 : i < 8 ? 5 : 9;
          const fin = ['Winners', 'Runners-up'][i] || (i < 4 ? 'Semi-finals' : i < 8 ? 'Quarter-finals' : 'Group stage');
          const w = Math.max(0, 6 - Math.floor(i / 2) - (R() < 0.3 ? 1 : 0)), l = Math.min(5, Math.floor(i / 3) + (R() < 0.4 ? 1 : 0));
          rows.push(e.sport === 'Cricket' ? [pos, nm, fin, `${w}-${l}`] : [pos, nm, fin, `${w}-${int(0, 2)}-${l}`, String(Math.max(2, 22 - i * 2 + int(-2, 2)))]);
        }
        out = e.sport === 'Cricket' ? { cols: ['Pos', 'Team', 'Finish', 'Won-Lost'], cls: ['pos', '', 'hide-sm', 'time'], rows, cats: [] }
          : { cols: ['Pos', 'Team', 'Finish', 'W-D-L', 'Goals'], cls: ['pos', '', 'hide-sm', '', 'time'], rows, cats: [] };
      }
    } else if (e.kind === 'bracket') {
      const cats = e.sport === 'Pickleball' ? ['Men’s doubles', 'Women’s doubles', 'Mixed doubles'] : ['Men’s singles', 'Women’s singles', 'Men’s doubles', 'Mixed doubles'];
      const rows = [];
      cats.forEach((c) => {
        const dbl = /doubles/.test(c);
        const who = () => dbl ? `${pk([...INIT])}. ${pk(FIRST_M)} / ${pk([...INIT])}. ${pk(/Women/.test(c) ? FIRST_F : FIRST_F)}` : `${pk(/Women/.test(c) ? FIRST_F : FIRST_M)} ${pk([...INIT])}.`;
        const g = () => { const a = 21, b = int(12, 19); return R() < 0.5 ? `${a}-${b}` : `${b}-${a}`; };
        ['Winner', 'Runner-up', 'Semi-finalist', 'Semi-finalist'].forEach((pl, i) => rows.push([i === 0 ? 1 : i === 1 ? 2 : 3, who(), c, pl, i < 2 ? (i === 0 ? `${g()}, 21-${int(14, 19)}` : '') : '']));
      });
      out = { cols: ['Pos', 'Player or pair', 'Category', 'Finish', 'Final score'], cls: ['pos', '', 'hide-sm', '', 'time'], rows, cats };
    } else {
      const cats = ['Flyweight', 'Lightweight', 'Welterweight', 'Middleweight', 'Heavyweight'];
      const rows = [];
      cats.forEach((c) => { for (let i = 0; i < int(3, 6); i++) rows.push([i + 1, `${pk(FIRST_M)} ${pk([...INIT])}.`, `${pk(FIRST_M)} ${pk([...INIT])}.`, c, pk(['Decision', 'Submission', 'TKO', 'Split decision']) + `, R${int(1, 3)}`]); });
      out = { cols: ['Bout', 'Winner', 'Opponent', 'Weight class', 'Method'], cls: ['pos', '', 'hide-sm', 'hide-sm', 'time'], rows, cats };
    }
    cache[id] = out; return out;
  };
  window.SIETE_PAST = past;
  window.SIETE_SPORTS = Object.keys(SPORTS);
})();
