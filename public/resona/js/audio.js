// Live Web Audio engine. Three voice types: pure tone, binaural pair, singing bowl.

const VOLUME_CAP = 0.5; // hard ceiling, regardless of the slider

export class Engine {
  constructor() {
    this.ctx = null;
    this.voice = null;
    this.volume = 0.6;
    this.timeBuf = null;
  }

  ensure() {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext;
    const ctx = (this.ctx = new C());
    this.session = ctx.createGain(); // fade in / out of the whole session
    this.session.gain.value = 0;
    this.vol = ctx.createGain();
    this.vol.gain.value = this.volume * VOLUME_CAP;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.timeBuf = new Float32Array(this.analyser.fftSize);
    this.session.connect(this.vol).connect(limiter).connect(this.analyser).connect(ctx.destination);
  }

  setVolume(v) {
    this.volume = v;
    if (this.vol) this.vol.gain.setTargetAtTime(v * VOLUME_CAP, this.ctx.currentTime, 0.05);
  }

  get running() {
    return !!this.voice;
  }

  async start(sel, fadeIn = 4) {
    this.ensure();
    if (this.ctx.state !== 'running') await this.ctx.resume();
    const t = this.ctx.currentTime;
    this.session.gain.cancelScheduledValues(t);
    this.session.gain.setValueAtTime(this.session.gain.value, t);
    this.session.gain.linearRampToValueAtTime(1, t + fadeIn);
    this.switchTo(sel);
  }

  // Swap the sound while playing with a short crossfade.
  switchTo(sel) {
    if (!this.ctx) return;
    const old = this.voice;
    this.voice = makeVoice(this.ctx, sel);
    this.voice.out.connect(this.session);
    this.voice.fadeIn(0.8);
    if (old) old.release(0.8);
  }

  // Change frequency without restarting (custom slider drag).
  retune(sel) {
    if (this.voice && this.voice.kind === voiceKind(sel)) this.voice.setFreq(sel.freq, sel.beat);
    else if (this.voice) this.switchTo(sel);
  }

  stop(fadeOut = 8) {
    if (!this.ctx || !this.voice) return;
    const t = this.ctx.currentTime;
    const g = this.session.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + fadeOut);
    const v = this.voice;
    this.voice = null;
    v.release(fadeOut, true);
  }

  // RMS loudness 0..~0.5 for the visuals.
  level() {
    if (!this.analyser) return 0;
    this.analyser.getFloatTimeDomainData(this.timeBuf);
    let s = 0;
    for (let i = 0; i < this.timeBuf.length; i++) s += this.timeBuf[i] * this.timeBuf[i];
    return Math.sqrt(s / this.timeBuf.length);
  }
}

function voiceKind(sel) {
  return sel.mode === 'binaural' ? 'binaural' : sel.mode === 'bowl' ? 'bowl' : 'tone';
}

function makeVoice(ctx, sel) {
  const kind = voiceKind(sel);
  const out = ctx.createGain();
  out.gain.value = 0;
  const oscs = [];
  const timers = [];
  let setFreq;

  if (kind === 'tone') {
    // Pure sine plus a whisper of the octave below for warmth.
    const a = osc(ctx, sel.freq);
    const b = osc(ctx, sel.freq / 2);
    const gb = ctx.createGain();
    gb.gain.value = 0.08;
    a.connect(out);
    b.connect(gb).connect(out);
    oscs.push(a, b);
    out.level = 0.55;
    setFreq = (f) => {
      a.frequency.setTargetAtTime(f, ctx.currentTime, 0.04);
      b.frequency.setTargetAtTime(f / 2, ctx.currentTime, 0.04);
    };
  } else if (kind === 'binaural') {
    // Left ear = carrier, right ear = carrier + beat. Needs headphones.
    const l = osc(ctx, sel.freq);
    const r = osc(ctx, sel.freq + sel.beat);
    const merger = ctx.createChannelMerger(2);
    l.connect(merger, 0, 0);
    r.connect(merger, 0, 1);
    merger.connect(out);
    oscs.push(l, r);
    out.level = 0.6;
    setFreq = (f, beat) => {
      l.frequency.setTargetAtTime(f, ctx.currentTime, 0.05);
      r.frequency.setTargetAtTime(f + beat, ctx.currentTime, 0.05);
    };
  } else {
    // Singing bowl: inharmonic partials, each a detuned pair (slow beating),
    // with a sustained hum and a gentle strike every ~9 s.
    const ratios = [1, 2.71, 5.15, 8.47];
    const amps = [1, 0.42, 0.18, 0.07];
    const partials = ratios.map((ratio, i) => {
      const g = ctx.createGain();
      g.gain.value = amps[i] * 0.3;
      const d = 0.35 + i * 0.4;
      const o1 = osc(ctx, sel.freq * ratio - d / 2);
      const o2 = osc(ctx, sel.freq * ratio + d / 2);
      o1.connect(g);
      o2.connect(g);
      g.connect(out);
      oscs.push(o1, o2);
      return { g, o1, o2, ratio, d, amp: amps[i] };
    });
    out.level = 0.45;
    const strike = () => {
      const t = ctx.currentTime;
      partials.forEach((p, i) => {
        p.g.gain.cancelScheduledValues(t);
        p.g.gain.setValueAtTime(p.g.gain.value, t);
        p.g.gain.linearRampToValueAtTime(p.amp * 0.9, t + 0.02);
        p.g.gain.setTargetAtTime(p.amp * 0.3, t + 0.02, 3.2 / (i + 1));
      });
    };
    setTimeout(strike, 300);
    timers.push(setInterval(strike, 9000));
    setFreq = (f) => {
      partials.forEach((p) => {
        p.o1.frequency.setTargetAtTime(f * p.ratio - p.d / 2, ctx.currentTime, 0.05);
        p.o2.frequency.setTargetAtTime(f * p.ratio + p.d / 2, ctx.currentTime, 0.05);
      });
    };
  }

  return {
    kind,
    out,
    setFreq,
    fadeIn(sec) {
      const t = ctx.currentTime;
      out.gain.setValueAtTime(0, t);
      out.gain.linearRampToValueAtTime(out.level, t + sec);
    },
    release(sec) {
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(0, t + sec);
      timers.forEach(clearInterval);
      oscs.forEach((o) => o.stop(t + sec + 0.1));
      setTimeout(() => out.disconnect(), (sec + 0.3) * 1000);
    },
  };
}

function osc(ctx, f) {
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.value = f;
  o.start();
  return o;
}
