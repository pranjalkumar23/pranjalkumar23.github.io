/* Siete event catalogue (mockup). In the real build this lives in Firestore and the admin panel edits it.
   Shared by me.html, staff.html, invoice.html and admin.html. Admin edits are saved in localStorage
   ('siete.admin.v1'): events[id].app is merged over the base entry, newEvents[id] adds drafts. */
(() => {
  const BASE = {
    sr10k: { name: 'Sunrise 10K', sport: 'Running', page: 'event.html', img: 'media/w/run-1200.webp', pos: '50% 88%', thumb: 'media/w/run-mumbai-800.webp', date: '2027-01-17', start: '05:30', hours: 3,
      dateL: 'Sunday 17 January 2027', timeL: 'Flag-off 5:30 am', venue: 'Cubbon Park, Gate 2, Kasturba Road, Bengaluru', mapQ: 'Cubbon Park Gate 2 Kasturba Road Bengaluru', pass: 'BIB', passUse: 'kit collection', teeBy: '2027-01-10', nameBy: '2027-01-10',
      dayMode: { 1: ['Kit collection today', '10 am to 7 pm at the Siete tent by Gate 2. Show this pass to collect your BIB, timing chip and T-shirt.'], 0: ['Race day. Report by 4:45 am', 'Bag drop opens at Gate 2. Warm-up 5:10 am, flag-off 5:30 am.'] },
      day: [['Sat 16 Jan, 10 am to 7 pm', 'Kit collection', 'Collect your BIB, timing chip and T-shirt at the Siete tent by Gate 2. Show this pass on your phone.'],
        ['Sun 17 Jan, 4:45 am', 'Reporting', 'Bag drop opens at Gate 2. Warm-up starts at 5:10 am.'],
        ['5:30 am', 'Flag-off', '10K first, then 5K at 5:45 am and 3K at 6:00 am.'],
        ['8:30 am', 'Prizes', 'Top three in each category, men and women.'],
        ['Within 48 hours', 'Certificate', 'With your finish time, here and by SMS.']],
      bring: ['This pass, on your phone or printed', 'A photo ID', 'Your BIB, pinned to the front of your T-shirt', 'A water bottle if you like; there are stations every 2.5 km'],
      updates: [['18 Dec', 'Route map is out: a flat loop, two laps for the 10K.'], ['15 Dec', 'Kit collection is at the venue on Sat 16 Jan, not at a store.']] },
    '5sc': { name: 'Siete 5s Cup', sport: 'Football', page: 'football.html', img: 'media/w/football-800.webp', date: '2027-01-31', start: '07:00', hours: 10,
      dateL: 'Sunday 31 January 2027', timeL: 'First kick-off 7:00 am', venue: 'HSR Layout Turf, Bengaluru', mapQ: 'HSR Layout football turf Bengaluru', pass: 'team pass', passUse: 'check-in', team: true, min: 5, max: 8, rosterBy: '25 Jan', rosterIso: '2027-01-25', teeBy: '2027-01-24', nameBy: '2027-01-24',
      todo: [{ k: 'fixtures', t: 'Fixtures are out', d: 'Group B. First game 7:24 am on Pitch 2.', from: '2027-01-28', kind: 'info' }],
      day: [['By 25 Jan', 'Squad deadline', 'At least 5 players added and confirmed. Up to 8 in total.'],
        ['28 Jan', 'Fixtures', 'Groups and kick-off times, here and on WhatsApp.'],
        ['Sun 31 Jan, 6:15 am', 'Check-in', 'Captain checks the team in at the desk with this pass. Players show their own player pass.'],
        ['7:00 am', 'Group games', '12 minutes a game, rolling subs.'],
        ['4:30 pm', 'Final and prizes', 'Winners, runners-up and the golden boot.']],
      bring: ['Team pass (captain) and player passes', 'Turf boots or flat trainers; no metal studs', 'Shin pads', 'Two kit colours, or borrow Siete training vests'],
      updates: [['19 Dec', '21 of 32 team slots are taken.'], ['12 Dec', 'Game time is 12 minutes this year, up from 10.']] },
    shuttle: { name: 'Shuttle Open', sport: 'Badminton', page: 'badminton.html', img: 'media/w/badminton-800.webp', date: '2027-02-28', start: '08:00', hours: 10,
      status: 'postponed', origDateL: 'Sunday 14 February 2027', reason: 'The hall is needed for a state ranking event on 14 February.', refundBy: '2027-02-20',
      dateL: 'Sunday 28 February 2027', timeL: 'First serve 8:00 am', venue: 'Andheri Sports Complex, Mumbai', mapQ: 'Andheri Sports Complex Mumbai', pass: 'player pass', passUse: 'check-in', teeBy: '2027-02-21', nameBy: '2027-02-21',
      todo: [{ k: 'draw', t: 'The draw is out', d: 'Your first match: 9:20 am, Court 3, against T. Iyer.', kind: 'info' }],
      day: [['24 Feb', 'Draw and court times', 'Your first match time, here and by SMS.'],
        ['Sun 28 Feb', 'Report 45 minutes early', 'Check in at the desk by Court 1 before your first match.'],
        ['8:00 am', 'First serve', 'Best of three games to 21.'],
        ['6:00 pm', 'Finals and prizes', 'Singles and doubles winners.']],
      bring: ['This pass', 'Your racket; shuttles are provided (Yonex Mavis 350)', 'Non-marking indoor shoes'],
      updates: [['20 Dec', 'Postponed to Sun 28 Feb. All entries carry over.'], ['5 Dec', 'Sold out. Your place is confirmed.']] },
    bcl: { name: 'Box Cricket League', sport: 'Cricket', page: 'cricket.html', img: 'media/w/cricket-800.webp', date: '2027-03-07', start: '17:00', hours: 6,
      dateL: 'Sunday 7 March 2027', timeL: 'First ball 5:00 pm', venue: 'Whitefield, Bengaluru', mapQ: 'Whitefield Bengaluru box cricket', pass: 'team pass', passUse: 'check-in', team: true, min: 8, max: 10, rosterBy: '1 Mar', rosterIso: '2027-03-01', teeBy: '2027-02-28', nameBy: '2027-02-28',
      day: [['By 1 Mar', 'Squad deadline', 'At least 8 players added and confirmed. Up to 10.'], ['Sun 7 Mar, 4:15 pm', 'Check-in', 'Captain checks the team in.'], ['5:00 pm', 'First ball', '6 overs a side.']],
      bring: ['Team pass and player passes', 'Your own bats if you like; balls are provided'], updates: [] },
    splash: { name: 'Splash Mile', sport: 'Swimming', page: 'swimming.html', img: 'media/w/swim-800.webp', date: '2027-02-21', start: '06:30', hours: 4, minAge: 10,
      dateL: 'Sunday 21 February 2027', timeL: 'First heat 6:30 am', venue: 'Andheri Sports Complex pool, Mumbai', mapQ: 'Andheri Sports Complex swimming pool Mumbai', pass: 'BIB', passUse: 'check-in', teeBy: '2027-02-14', nameBy: '2027-02-14',
      todo: [{ k: 'heats', t: 'Heat list is out', d: 'Heat and lane are on your pass page.', from: '2027-02-18', kind: 'info' }],
      day: [['18 Feb', 'Heat list', 'Your heat and lane.'], ['Sun 21 Feb, 5:45 am', 'Check-in', 'Cap and number marking at the pool desk.'], ['6:30 am', 'First heat', '1,500 m heats first.']],
      bring: ['This pass', 'Goggles', 'Towel and a change of clothes'], updates: [] },
    fno: { name: 'Fight Night Amateur Open', sport: 'MMA', page: 'mma.html', img: null, date: '2027-03-14', start: '18:00', hours: 5, minAge: 18,
      dateL: 'Sunday 14 March 2027', timeL: 'Weigh-in Sat 13 Mar', venue: 'Koramangala, Bengaluru', mapQ: 'Koramangala Bengaluru', pass: 'fighter pass', passUse: 'weigh-in', teeBy: '2027-03-07', nameBy: '2027-03-07',
      todo: [{ k: 'medical', t: 'Upload your medical certificate', d: 'Signed by a registered doctor, dated after 13 February. Needed at the weigh-in.', by: '2027-03-06', kind: 'warn' }],
      day: [['Sat 13 Mar', 'Weigh-in and medicals', 'Bring your medical certificate.'], ['Sun 14 Mar, 6:00 pm', 'First bout', 'Bout order goes out after the weigh-in.']],
      bring: ['This pass and a photo ID', 'Medical certificate', 'Gloves and gum shield'], updates: [] },
    trail21: { name: 'Nandi Hills Trail 21K', sport: 'Running', page: 'index.html#events', img: 'assets/trail.jpg', date: '2027-01-24', start: '06:00', hours: 4,
      status: 'cancelled', reason: 'The forest department has closed the trail for the fire season.', cancelledOn: '2026-12-18', refundBy: '2026-12-29',
      dateL: 'Sunday 24 January 2027', timeL: 'Flag-off 6:00 am', venue: 'Nandi Hills, Chikkaballapur', pass: 'BIB', passUse: 'kit collection', day: [], bring: [], updates: [] },
    'mon10k-26': { name: 'Monsoon 10K', sport: 'Running', page: 'results.html?sport=Running', img: 'media/w/run-mumbai-800.webp', date: '2026-08-09', dateL: 'Sunday 9 August 2026', venue: 'Cubbon Park, Bengaluru', pass: 'BIB', past: true },
    'diwali-25': { name: 'Diwali Night Run', sport: 'Running', page: 'results.html?sport=Running', img: 'media/w/run-mumbai-800.webp', date: '2025-11-02', dateL: 'Sunday 2 November 2025', venue: 'Marine Drive, Mumbai', pass: 'BIB', past: true },
  };
  // base + admin edits; admin.js calls this again after every change
  const build = () => {
    let ov = {};
    try { ov = JSON.parse(localStorage.getItem('siete.admin.v1')) || {}; } catch (e) { ov = {}; }
    const cat = JSON.parse(JSON.stringify(BASE));
    Object.entries(ov.events || {}).forEach(([id, o]) => { if (cat[id] && o && o.app) Object.assign(cat[id], o.app); });
    Object.entries(ov.newEvents || {}).forEach(([id, e]) => { if (!cat[id]) cat[id] = e; });
    return cat;
  };
  const cat = build();
  window.SIETE_CATALOGUE_BUILD = build;
  window.SIETE_CATALOGUE_BASE = BASE;
  window.SIETE_CATALOGUE = cat;
})();
