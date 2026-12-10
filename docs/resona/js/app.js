import { SOLFEGGIO, BINAURAL_STATES, CARRIERS, CHAKRAS, VISUALS, TIMERS, MIN_HZ, MAX_HZ, complexity, hueFor } from './data.js';
import { Engine } from './audio.js';
import { createWater } from './vis/water.js';
import { createSand } from './vis/sand.js';
import { createMandala } from './vis/mandala.js';
import { createFerro } from './vis/ferro.js';
import { createLight } from './vis/light.js';
import { createBrain } from './vis/brain.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const body = document.body;
const engine = new Engine();
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('resona.' + k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem('resona.' + k, JSON.stringify(v)),
};

/* ------------------------------------------------------------------ state */
const CAT_LABEL = { solfeggio: 'Solfeggio', binaural: 'Binaural', bowls: 'Singing bowls', custom: 'Free tune', saved: 'Saved' };
const S = {
  mode: 'landing',
  cat: 'solfeggio',
  carrier: store.get('carrier', 200),
  stateId: 'theta',
  visual: store.get('visual', 'brain'),
  timer: store.get('timer', 10),
  volume: store.get('volume', 0.6),
  playing: false,
  startedAt: 0,
  favs: store.get('favs', []),
  recent: store.get('recent', []),
};

const fmtHz = (hz) => (Math.round(hz * 10) / 10).toString();
const pad = (n) => String(n).padStart(2, '0');
const solSel = (p) => ({ id: 'sol-' + p.hz, tab: 'solfeggio', mode: 'tone', freq: p.hz, beat: 0, name: p.name, desc: p.desc, short: `${p.hz} Hz · ${p.name}` });
const binSel = (b, carrier) => ({ id: `bin-${b.id}-${carrier}`, tab: 'binaural', mode: 'binaural', freq: carrier, beat: b.beat, stateId: b.id, name: `${b.name} waves`, desc: b.desc, short: `${b.name} ${b.beat} Hz · on ${fmtHz(carrier)} Hz` });
const bowlSel = (c) => ({ id: 'bowl-' + c.id, tab: 'bowls', mode: 'bowl', freq: c.hz, beat: 0, name: `${c.name} bowl`, desc: `${c.sk}, tuned to ${c.note}. ${c.desc}`, short: `${c.name} bowl · ${c.note}` });
const cusSel = (hz) => ({ id: 'cus-' + fmtHz(hz), tab: 'custom', mode: 'tone', freq: hz, beat: 0, name: 'Your frequency', desc: 'A pure tone at exactly the pitch you chose. Low pitches draw broad, simple shapes; high pitches draw finer geometry.', short: `${fmtHz(hz)} Hz · free tune` });

S.sel = store.get('last', null) || solSel(SOLFEGGIO[5]);
if (S.sel.stateId) S.stateId = S.sel.stateId;

const q = new URLSearchParams(location.search);
if (q.get('hz')) {
  const hz = Math.min(MAX_HZ, Math.max(MIN_HZ, +q.get('hz') || 528));
  const sol = SOLFEGGIO.find((x) => x.hz === hz);
  S.sel = sol ? solSel(sol) : cusSel(hz);
}
if (VISUALS.some((v) => v.id === q.get('v'))) S.visual = q.get('v');
S.cat = S.sel.tab || 'solfeggio';

/* ---------------------------------------------------------- visual host */
const stage = $('#stage');
const makers = { water: createWater, sand: createSand, mandala: createMandala, ferro: createFerro, light: createLight, brain: createBrain };
let size = { w: 1, h: 1, dpr: 1 };
let current = null;          // { id, vis, el }
let fading = [];             // layers fading out, still rendered

function showVisual(id) {
  if (current && current.id === id) return;
  const el = document.createElement('canvas');
  el.className = 'layer';
  stage.appendChild(el);
  let vis = makers[id](el);
  if (!vis) {                // no WebGL: fall back to the 2D mandala
    id = 'mandala';
    vis = makers.mandala(el);
  }
  const layer = { id, vis, el };
  layer.vis.resize(size.w, size.h, size.dpr);
  layer.vis.frame(live);
  requestAnimationFrame(() => layer.el.classList.add('on'));
  if (current) {
    const old = current;
    old.el.classList.remove('on');
    fading.push(old);
    setTimeout(() => {
      fading = fading.filter((f) => f !== old);
      old.vis.destroy?.();
      old.el.remove();
    }, 950);
  }
  current = layer;
}

function measure() {
  const r = stage.getBoundingClientRect();
  size = { w: Math.max(1, r.width), h: Math.max(1, r.height), dpr: window.devicePixelRatio || 1 };
  current && current.vis.resize(size.w, size.h, size.dpr);
  fading.forEach((f) => f.vis.resize(size.w, size.h, size.dpr));
}
new ResizeObserver(measure).observe(stage);

/* the landing page cycles through media while the headline word changes */
const DEMO = [
  { v: 'brain', hz: 528 },
  { v: 'water', hz: 528 },
  { v: 'sand', hz: 396 },
  { v: 'light', hz: 432 },
  { v: 'ferro', hz: 639 },
];
let demoIdx = 0;
let demoHz = DEMO[0].hz;
let demoTimer = null;
const rot = $('#rotator');
const rotWords = $$('span', rot);

function sizeRotator() {
  const on = rotWords[demoIdx];
  rot.style.width = on.getBoundingClientRect().width + 'px';
}
function demoStep() {
  const prev = rotWords[demoIdx];
  demoIdx = (demoIdx + 1) % DEMO.length;
  prev.classList.remove('on');
  prev.classList.add('out');
  setTimeout(() => prev.classList.remove('out'), 800);
  rotWords[demoIdx].classList.add('on');
  sizeRotator();
  demoHz = DEMO[demoIdx].hz;
  showVisual(DEMO[demoIdx].v);
}
function startDemo() {
  stopDemo();
  demoTimer = setInterval(demoStep, 5200);
}
function stopDemo() { clearInterval(demoTimer); demoTimer = null; }

/* ------------------------------------------------------------ main loop */
const live = { t: 0, c: complexity(528), hue: hueFor(528), energy: 0.35, beat: 0, dt: 0, act: 0, phase: 0, st: 0 };
// Slow, non-strobing pulse rate for the visuals: binaural beats are folded down an
// octave at a time into 0.3-1.2 Hz; plain tones and bowls breathe faster as pitch rises.
function pulseRate() {
  let r = live.beat > 0 ? live.beat : 0.4 + 0.55 * live.c;
  while (r > 1.2) r /= 2;
  return r;
}
let shownHz = S.sel.freq;
let lastFrame = performance.now();
const targetHz = () => (S.mode === 'landing' ? demoHz : S.sel.freq);

function loop(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  live.dt = dt;
  live.t += dt;
  const hz = targetHz();
  const k = 1 - Math.exp(-dt * 1.6);
  live.c += (complexity(hz) - live.c) * k;
  live.hue += (hueFor(hz) - live.hue) * k;
  live.beat = S.mode === 'session' ? S.sel.beat : 0;
  const lvl = engine.running ? 0.55 + Math.min(0.45, engine.level() * 2.5) : S.mode === 'landing' ? 0.45 : 0.3;
  live.energy += (lvl - live.energy) * (1 - Math.exp(-dt * 3));
  // activity: 1 while a tone sounds, eased in and out; the landing demo sits halfway
  const actT = engine.running ? 1 : S.mode === 'landing' ? 0.55 : 0;
  live.act += (actT - live.act) * (1 - Math.exp(-dt * 1.4));
  live.phase = (live.phase + dt * 6.2831853 * pulseRate()) % 6283.1853;
  live.st += dt * (0.6 + 1.4 * live.act);
  document.documentElement.style.setProperty('--hue', live.hue.toFixed(1));
  current && current.vis.frame(live);
  fading.forEach((f) => f.vis.frame(live));
  tickNumeral(dt);
  requestAnimationFrame(loop);
}

// the big number counts toward the new frequency
function tickNumeral(dt) {
  const target = S.sel.freq;
  if (Math.abs(shownHz - target) < 0.05) shownHz = target;
  else shownHz += (target - shownHz) * (1 - Math.exp(-dt * 9));
  const txt = Number.isInteger(target) && Math.abs(shownHz - target) > 0.05 ? String(Math.round(shownHz)) : fmtHz(shownHz);
  if (roHz.textContent !== txt) roHz.textContent = txt;
}

/* ----------------------------------------------------------- the rail */
const rail = $('#rail');
const roHz = $('#roHz');

function catItems(cat) {
  if (cat === 'solfeggio') return SOLFEGGIO.map((p) => ({ sel: solSel(p), name: p.name, sub: p.tag, val: p.hz }));
  if (cat === 'binaural') return BINAURAL_STATES.map((b) => ({ sel: binSel(b, S.carrier), name: b.name, sub: b.tag.split(' · ')[1], val: `+${b.beat}` }));
  if (cat === 'bowls') return CHAKRAS.map((c) => ({ sel: bowlSel(c), name: c.name, sub: c.sk, val: c.note, color: c.color }));
  return [];
}
const isActive = (sel) => sel.id === S.sel.id || (sel.stateId && sel.stateId === S.sel.stateId && S.sel.tab === 'binaural');

function trackList(items) {
  const ol = document.createElement('ol');
  ol.className = 'tracks';
  items.forEach((it, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.className = 'track' + (isActive(it.sel) ? ' on' : '');
    b.setAttribute('aria-pressed', isActive(it.sel));
    b.innerHTML = `<span class="idx mono">${pad(i + 1)}</span>
      <span class="t-name">${it.color ? `<i class="swatch" style="background:${it.color}"></i>` : ''}${it.name}<small>${it.sub}</small></span>
      <span class="t-val">${it.val}</span>`;
    b.onclick = () => choose(it.sel);
    li.appendChild(b);
    ol.appendChild(li);
  });
  return ol;
}

function renderRail() {
  rail.innerHTML = '';
  const head = (a, b) => rail.insertAdjacentHTML('beforeend', `<div class="rail-head"><span class="mono">${a}</span><span class="mono">${b}</span></div>`);
  const intro = (t) => rail.insertAdjacentHTML('beforeend', `<p class="rail-intro">${t}</p>`);

  if (S.cat === 'solfeggio') {
    head('Solfeggio', '10 tones');
    intro('An ancient six-tone scale, extended to ten. Each tone carries a traditional intention.');
    rail.appendChild(trackList(catItems('solfeggio')));
  } else if (S.cat === 'binaural') {
    head('Binaural beats', '5 states');
    intro('Each ear hears a slightly different tone; your mind perceives the gap as a slow pulse.');
    const seg = document.createElement('div');
    seg.className = 'rail-seg';
    seg.setAttribute('role', 'radiogroup');
    seg.setAttribute('aria-label', 'Carrier tone');
    CARRIERS.forEach((c) => {
      const b = document.createElement('button');
      b.textContent = c.label;
      b.className = Math.abs(S.carrier - c.hz) < 0.01 ? 'on' : '';
      b.onclick = () => { setCarrier(c.hz); };
      seg.appendChild(b);
    });
    rail.insertAdjacentHTML('beforeend', '<div class="rail-label mono">Carrier tone</div>');
    rail.appendChild(seg);
    rail.appendChild(trackList(catItems('binaural')));
    rail.insertAdjacentHTML('beforeend', `<p class="hint"><svg viewBox="0 0 24 24"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/></svg>Use headphones for this one.</p>`);
  } else if (S.cat === 'bowls') {
    head('Singing bowls', '7 chakras');
    intro('A set of bowls tuned C to B, one for each chakra, struck gently every few breaths.');
    rail.appendChild(trackList(catItems('bowls')));
  } else if (S.cat === 'custom') {
    head('Free tune', '20 – 1000 Hz');
    intro('Drag the tuner below, type a number, or nudge it one hertz at a time.');
    const hz = S.sel.freq;
    const wrap = document.createElement('div');
    wrap.className = 'free';
    wrap.innerHTML = `
      <div class="free-input">
        <button class="step" data-d="-10">−10</button><button class="step" data-d="-1">−1</button>
        <input type="number" id="freeNum" min="${MIN_HZ}" max="${MAX_HZ}" step="0.1" value="${fmtHz(hz)}" aria-label="Frequency in hertz" />
        <button class="step" data-d="1">+1</button><button class="step" data-d="10">+10</button>
      </div>
      <div class="rail-label mono" style="padding:4px 0 0">Anchors</div>
      <div class="anchors">
        ${[[111, '111 · Holy'], [136.1, '136.1 · Om'], [256, '256 · C'], [432, '432 · Verdi A'], [440, '440 · Concert A']].map(([f, l]) => `<button class="chip" data-hz="${f}">${l}</button>`).join('')}
      </div>`;
    rail.appendChild(wrap);
    const num = $('#freeNum', wrap);
    num.onchange = () => tuneTo(+num.value || 432, { free: true });
    $$('[data-d]', wrap).forEach((b) => (b.onclick = () => tuneTo(Math.round((S.sel.freq + +b.dataset.d) * 10) / 10, { free: true })));
    $$('[data-hz]', wrap).forEach((b) => (b.onclick = () => tuneTo(+b.dataset.hz, { free: true })));
  } else if (S.cat === 'saved') {
    head('Saved', `${S.favs.length} kept`);
    const list = (items) => trackList(items.map((it) => ({ sel: it, name: it.short.split(' · ')[1] || it.name, sub: it.short.split(' · ')[0], val: it.when ? ago(it.when) : '' })));
    if (S.favs.length) rail.appendChild(list(S.favs));
    else rail.insertAdjacentHTML('beforeend', '<p class="empty">Tap the heart in the player to keep a sound here.</p>');
    rail.insertAdjacentHTML('beforeend', '<div class="rail-label mono">Recent sessions</div>');
    if (S.recent.length) rail.appendChild(list(S.recent));
    else rail.insertAdjacentHTML('beforeend', '<p class="empty">Your last sessions will appear here.</p>');
  }
  $$('#cats .pill').forEach((p) => p.classList.toggle('on', S.mode === 'session' && p.dataset.cat === S.cat));
  $('#savedBtn').classList.toggle('on', S.cat === 'saved');
  renderMarks();
}

function ago(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'now';
  if (m < 60) return m + 'm';
  const h = Math.round(m / 60);
  return h < 24 ? h + 'h' : Math.round(h / 24) + 'd';
}

/* -------------------------------------------------------------- readout */
function renderReadout() {
  const s = S.sel;
  let eyebrow = CAT_LABEL[s.tab] || 'Free tune';
  const items = catItems(s.tab);
  const i = items.findIndex((it) => isActive(it.sel));
  if (i >= 0) eyebrow += ` · ${pad(i + 1)} / ${pad(items.length)}`;
  $('#roEyebrow').textContent = eyebrow;
  $('#roUnit').textContent = s.beat ? `Hz  +${s.beat}` : 'Hz';
  $('#roName').textContent = s.name;
  $('#roDesc').textContent = s.desc;
  const fav = S.favs.some((f) => f.id === s.id);
  $('#fav').setAttribute('aria-pressed', fav);
  placeNeedle(s.freq);
}

/* ---------------------------------------------------------------- tuner */
const tuner = $('#tuner');
const track = $('#tunerTrack');
const needle = $('#needle');
const LOG = Math.log(MAX_HZ / MIN_HZ);
const hzToPct = (hz) => (Math.log(hz / MIN_HZ) / LOG) * 100;
const pctToHz = (p) => MIN_HZ * Math.exp((p / 100) * LOG);

(function buildTicks() {
  let html = '';
  const ticks = [];
  for (let f = 20; f < 100; f += 5) ticks.push(f);
  for (let f = 100; f < 1000; f += 25) ticks.push(f);
  ticks.push(1000);
  ticks.forEach((f) => {
    const mid = [20, 50, 100, 200, 500, 1000].includes(f) || f % 100 === 0;
    html += `<i class="tick${mid ? ' mid' : ''}" style="left:${hzToPct(f).toFixed(2)}%"></i>`;
  });
  [20, 50, 100, 200, 500, 1000].forEach((f) => (html += `<span class="tick-lbl" style="left:${hzToPct(f)}%">${f}</span>`));
  track.innerHTML = html + '<div id="marks"></div>';
})();

function markFreqs() {
  if (S.cat === 'binaural') return CARRIERS.map((c) => c.hz);
  if (S.cat === 'bowls') return CHAKRAS.map((c) => c.hz);
  return SOLFEGGIO.map((p) => p.hz);
}
function renderMarks() {
  $('#marks').innerHTML = markFreqs().map((f) => `<i class="mark" style="left:${hzToPct(f).toFixed(2)}%"></i>`).join('');
}
function placeNeedle(hz) {
  needle.style.left = hzToPct(hz) + '%';
  $('#needleLabel').textContent = fmtHz(hz);
  tuner.setAttribute('aria-valuenow', fmtHz(hz));
  tuner.setAttribute('aria-valuetext', `${fmtHz(hz)} hertz`);
}

// Snap to a preset of the current family when close; otherwise free-tune.
function tuneTo(hz, { free = false, snap = true } = {}) {
  hz = Math.min(MAX_HZ, Math.max(MIN_HZ, Math.round(hz * 10) / 10));
  if (S.cat === 'binaural' && !free) {
    const st = BINAURAL_STATES.find((b) => b.id === S.stateId) || BINAURAL_STATES[1];
    S.carrier = hz;
    return choose(binSel(st, hz), { glide: true, keepRail: true });
  }
  if (snap && !free) {
    const pool = S.cat === 'bowls' ? CHAKRAS.map((c) => [c.hz, () => bowlSel(c)]) : SOLFEGGIO.map((p) => [p.hz, () => solSel(p)]);
    const hit = pool.find(([f]) => Math.abs(Math.log(hz / f)) < 0.01);
    if (hit) return choose(hit[1](), { glide: true });
  }
  if (S.cat !== 'custom' && free) S.cat = 'custom';
  choose(cusSel(hz), { glide: true, keepRail: S.cat === 'custom' });
  const num = $('#freeNum');
  if (num && document.activeElement !== num) num.value = fmtHz(hz);
}

let dragging = false;
function pointerHz(e) {
  const r = tuner.getBoundingClientRect();
  return pctToHz(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
}
tuner.addEventListener('pointerdown', (e) => {
  dragging = true;
  tuner.setPointerCapture(e.pointerId);
  tuner.classList.add('dragging');
  tuneTo(pointerHz(e));
});
tuner.addEventListener('pointermove', (e) => dragging && tuneTo(pointerHz(e)));
const endDrag = () => { dragging = false; tuner.classList.remove('dragging'); };
tuner.addEventListener('pointerup', endDrag);
tuner.addEventListener('pointercancel', endDrag);
tuner.addEventListener('keydown', (e) => {
  const step = e.shiftKey ? 10 : 1;
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); tuneTo(S.sel.freq + step, { snap: false }); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); tuneTo(S.sel.freq - step, { snap: false }); }
});

/* ----------------------------------------------------------------- dock */
const VIS_ICONS = {
  water: '<circle cx="12" cy="12" r="2"/><circle cx="12" cy="12" r="5.5" opacity=".7"/><circle cx="12" cy="12" r="9" opacity=".4"/>',
  sand: '<rect x="3.5" y="3.5" width="17" height="17" rx="2" opacity=".5"/><path d="M3.5 12h17M12 3.5v17M6 6l12 12M18 6 6 18" opacity=".9"/>',
  mandala: '<circle cx="12" cy="12" r="1.6"/><path d="M12 3c2 3 2 6 0 9-2-3-2-6 0-9ZM12 21c-2-3-2-6 0-9 2 3 2 6 0 9ZM3 12c3-2 6-2 9 0-3 2-6 2-9 0ZM21 12c-3 2-6 2-9 0 3-2 6-2 9 0Z"/>',
  ferro: '<path d="M12 2.5 13.6 8l4.9-3-2.6 5.2 5.6.8-5.6 1.9 3.5 4.5-5.2-2-1.2 5.6-1.2-5.6-5.2 2 3.5-4.5L4.5 11l5.6-.8L7.5 5l4.9 3Z"/>',
  brain: '<path d="M11.5 5.2A3 3 0 0 0 6.3 6.8a3 3 0 0 0-2 4.6 3.2 3.2 0 0 0 1.6 5.3 3 3 0 0 0 5.6 1.4ZM12.5 5.2a3 3 0 0 1 5.2 1.6 3 3 0 0 1 2 4.6 3.2 3.2 0 0 1-1.6 5.3 3 3 0 0 1-5.6 1.4Z"/><path d="M8.5 10.5c1 .3 1.6 1 1.8 2M15.5 10.5c-1 .3-1.6 1-1.8 2" opacity=".7"/>',
  light: '<path d="M4 12c0-4 3-7 4.5-4.5S12 16.5 15.5 16.5 20 12 20 12s-1.5-4.5-4.5-4.5S11 16.5 8.5 16.5 4 16 4 12Z"/>',
};
function renderDock() {
  const vb = $('#visuals');
  vb.innerHTML = '';
  VISUALS.forEach((v) => {
    const b = document.createElement('button');
    b.className = S.visual === v.id ? 'on' : '';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', S.visual === v.id);
    b.setAttribute('aria-label', v.name);
    b.innerHTML = `<svg viewBox="0 0 24 24">${VIS_ICONS[v.id]}</svg><span class="tip">${v.name}</span>`;
    b.onclick = () => {
      S.visual = v.id;
      gaEvent('visual_change', { visual: v.id });
      store.set('visual', v.id);
      if (S.mode === 'session') showVisual(v.id);
      renderDock();
    };
    vb.appendChild(b);
  });
  const tb = $('#timers');
  tb.innerHTML = '';
  TIMERS.forEach((m) => {
    const b = document.createElement('button');
    b.className = S.timer === m ? 'on' : '';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', S.timer === m);
    b.setAttribute('aria-label', m ? `${m} minutes` : 'Open-ended');
    b.textContent = m ? `${m}` : '∞';
    b.onclick = () => { S.timer = m; store.set('timer', m); renderDock(); if (!S.playing) resetClock(); };
    tb.appendChild(b);
  });
}

/* -------------------------------------------------------------- actions */
function choose(sel, opts = {}) {
  const prevKind = S.sel.mode;
  S.sel = sel;
  if (sel.stateId) S.stateId = sel.stateId;
  store.set('last', sel);
  if (!opts.keepRail) renderRail();
  else $$('.track', rail).forEach((b) => b.classList.remove('on'));
  renderReadout();
  if (sel.mode === 'binaural' && prevKind !== 'binaural') toast('Best with headphones: each ear hears a different tone.');
  if (S.playing) opts.glide ? engine.retune(sel) : engine.switchTo(sel);
}
function setCarrier(hz) {
  S.carrier = hz;
  store.set('carrier', hz);
  const st = BINAURAL_STATES.find((b) => b.id === S.stateId) || BINAURAL_STATES[1];
  choose(binSel(st, hz));
}
function setCat(cat) {
  S.cat = cat;
  if (cat === 'binaural' && S.sel.tab !== 'binaural') choose(binSel(BINAURAL_STATES.find((b) => b.id === S.stateId) || BINAURAL_STATES[1], S.carrier));
  else if (cat === 'bowls' && S.sel.tab !== 'bowls') choose(bowlSel(CHAKRAS[3]));
  else if (cat === 'solfeggio' && S.sel.tab !== 'solfeggio') choose(solSel(SOLFEGGIO[5]));
  else if (cat === 'custom' && S.sel.tab !== 'custom') choose(cusSel(S.sel.tab === 'binaural' ? 432 : S.sel.freq));
  else renderRail();
}

// Google Analytics events (the tag loads only on pranjal.ai; elsewhere this is a no-op)
const gaEvent = (name, params) => { try { window.gtag?.('event', name, params); } catch {} };

function enterSession({ play: autoplay = false, cat } = {}) {
  if (S.mode !== 'session') {
    S.mode = 'session';
    gaEvent('session_open', { visual: S.visual, family: cat || S.cat });
    stopDemo();
    body.classList.remove('is-landing');
    body.classList.add('is-session');
    showVisual(S.visual);
  }
  if (cat) setCat(cat);
  else renderRail();
  renderReadout();
  if (autoplay && !S.playing) play();
}
function exitSession() {
  if (S.playing) stop();
  S.mode = 'landing';
  body.classList.remove('is-session', 'is-immersive');
  body.classList.add('is-landing');
  $$('#cats .pill').forEach((p) => p.classList.remove('on'));
  showVisual(DEMO[demoIdx].v);
  startDemo();
}

async function play() {
  S.playing = true;
  S.startedAt = performance.now();
  body.classList.add('playing');
  $('#play').setAttribute('aria-label', 'Pause');
  $('#timeLabel').textContent = S.timer ? 'Remaining' : 'Elapsed';
  engine.setVolume(S.volume);
  await engine.start(S.sel);
  gaEvent('tone_play', { family: S.sel.tab, tone: S.sel.short, hz: Math.round(S.sel.freq), visual: S.visual, timer_min: S.timer });
  S.recent = [{ ...S.sel, when: Date.now() }, ...S.recent.filter((r) => r.id !== S.sel.id)].slice(0, 8);
  store.set('recent', S.recent);
  if (S.cat === 'saved') renderRail();
}
function stop(fade = 3, label) {
  S.playing = false;
  body.classList.remove('playing');
  $('#play').setAttribute('aria-label', 'Play');
  engine.stop(fade);
  resetClock(label);
}
function resetClock(label) {
  $('#ringFg').style.strokeDashoffset = 188.5;
  $('#timeLabel').textContent = label || 'Session';
  $('#time').textContent = S.timer ? `${S.timer}:00` : '∞';
}

const FADE_OUT = 8;
const clock = (s) => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
function tickSession() {
  if (!S.playing) return;
  const el = (performance.now() - S.startedAt) / 1000;
  const total = S.timer * 60;
  const t = $('#time');
  if (!total) {
    t.textContent = clock(el);
    $('#ringFg').style.strokeDashoffset = 188.5 - ((el % 60) / 60) * 188.5;
    return;
  }
  const left = Math.max(0, total - el);
  t.textContent = clock(left);
  $('#ringFg').style.strokeDashoffset = 188.5 * (left / total);
  if (left <= FADE_OUT && engine.running) engine.stop(left);
  if (left <= 0) { stop(0.1, 'Complete'); toast('Session complete. Take a breath before you move.'); }
}

let toastT;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('show'), 3800);
}

function setImmersive(on) {
  if (S.mode !== 'session') return;
  body.classList.toggle('is-immersive', on ?? !body.classList.contains('is-immersive'));
}

/* --------------------------------------------------------------- wiring */
$$('[data-begin]').forEach((b) => (b.onclick = () => enterSession({ play: true })));
$$('#cats .pill').forEach((p) => (p.onclick = () => enterSession({ cat: p.dataset.cat })));
$('#logo').onclick = (e) => { e.preventDefault(); if (S.mode === 'session') exitSession(); };
$('#savedBtn').onclick = () => setCat(S.cat === 'saved' ? S.sel.tab || 'solfeggio' : 'saved');
$('#immerseBtn').onclick = () => setImmersive(true);
$('#immerseExit').onclick = () => setImmersive(false);
stage.addEventListener('click', () => body.classList.contains('is-immersive') && setImmersive(false));
$('#play').onclick = () => (S.playing ? stop() : play());
$('#fav').onclick = () => {
  const has = S.favs.some((f) => f.id === S.sel.id);
  S.favs = has ? S.favs.filter((f) => f.id !== S.sel.id) : [{ ...S.sel, when: 0 }, ...S.favs];
  store.set('favs', S.favs);
  renderReadout();
  if (!has) toast('Saved. Find it under the heart, top right.');
  if (S.cat === 'saved') renderRail();
};
const vol = $('#volume');
const paintVol = () => vol.style.setProperty('--fill', vol.value * 100 + '%');
vol.value = S.volume;
paintVol();
vol.oninput = () => { S.volume = +vol.value; store.set('volume', S.volume); engine.setVolume(S.volume); paintVol(); };

const how = $('#how');
$$('[data-open=how]').forEach((b) => (b.onclick = () => how.showModal()));
$('[data-close]', how).onclick = () => how.close();
how.addEventListener('click', (e) => { if (e.target === how) how.close(); });

addEventListener('keydown', (e) => {
  if (e.target instanceof Element && e.target.matches('input')) return;
  if (how.open) return;
  if (e.code === 'Space' && e.target !== tuner) {
    e.preventDefault();
    if (S.mode === 'landing') enterSession({ play: true });
    else $('#play').click();
  }
  if (e.key === 'f' || e.key === 'F') setImmersive();
  if (e.key === 'Escape') setImmersive(false);
});
addEventListener('resize', sizeRotator);

/* ----------------------------------------------------------------- boot */
// entrance: mark each element done when its animation ends; force final state if animations never run
$$('.appear').forEach((el) => el.addEventListener('animationend', () => el.classList.add('is-in'), { once: true }));
requestAnimationFrame(() => requestAnimationFrame(() => {
  const running = $$('.appear').some((el) => el.getAnimations().length);
  if (!running) $$('.appear').forEach((el) => el.classList.add('is-in'));
  body.classList.add('ready');
}));

renderDock();
renderRail();
renderReadout();
resetClock();
measure();
showVisual(DEMO[0].v);
document.fonts.ready.then(sizeRotator);
sizeRotator();
if (q.get('session') !== null) enterSession({ cat: q.get('cat') || undefined });
else startDemo();
requestAnimationFrame(loop);
// The session clock runs on a timer, not rAF, so it keeps counting (and ends the session)
// while the tab is hidden or the phone screen is locked.
setInterval(tickSession, 250);
