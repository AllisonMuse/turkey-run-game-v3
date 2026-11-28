// Gobble Run 3D v3 — synthesized sound, no audio files.
// Everything is WebAudio oscillators and filtered noise, built lazily on
// the first user gesture so the browser's autoplay rules stay happy.
// v3 adds the sounds the feel is built on: a heartbeat that quickens as
// the farmer closes in, wind that rises with the weather, rain patter in
// the cornfield, a net whoosh, and a little fanfare when Turkey Fury
// goes off. Every voice is short, cheap and guarded against a missing
// AudioContext, so a silent browser never breaks the game.

const GobbleAudio = (function () {
  let ctx = null;
  let master = null;
  let muted = false;
  let padNodes = null; // the night pad: low drone + wind + rain
  let heartTimer = null;
  let heartRate = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    } catch (error) {
      ctx = null;
      return false;
    }
    return true;
  }

  function resume() {
    if (ensure() && ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, type, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type || 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  // --- One-shots -----------------------------------------------------------
  function gobble() {
    // Two quick "gob-gob" blurts, falling pitch, a little rasp.
    tone(420, 0.09, 'sawtooth', 0.22, 240);
    tone(360, 0.11, 'sawtooth', 0.22, 200, 0.09);
    noise(0.12, 0.06, 900, 'bandpass', 0.02);
  }

  function bark() {
    // Biscuit: a sharp two-note warning, then a lower growl.
    tone(520, 0.07, 'square', 0.16, 380);
    tone(460, 0.09, 'square', 0.16, 320, 0.08);
  }

  function pickup() { tone(880, 0.09, 'sine', 0.16, 1320); }

  function feather() {
    tone(660, 0.1, 'sine', 0.18, 990);
    tone(990, 0.14, 'sine', 0.16, 1320, 0.09);
    tone(1320, 0.18, 'sine', 0.14, 1760, 0.18);
  }

  function jump() { noise(0.14, 0.1, 1800, 'highpass'); }

  function land() { noise(0.09, 0.16, 300, 'lowpass'); tone(140, 0.09, 'sine', 0.14, 70); }

  function stumble() {
    tone(180, 0.16, 'sawtooth', 0.24, 70);
    noise(0.16, 0.2, 500, 'lowpass');
  }

  function bell() {
    // The dinner bell: three tolls, low and round.
    tone(392, 0.7, 'sine', 0.22, 388);
    tone(392, 0.7, 'sine', 0.2, 388, 0.5);
    tone(392, 0.9, 'sine', 0.2, 386, 1.0);
  }

  function buy() { tone(523, 0.08, 'sine', 0.16); tone(784, 0.12, 'sine', 0.16, null, 0.07); }

  function stageClear() {
    [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, 'sine', 0.16, null, i * 0.09); });
  }

  function caught() {
    // A low, falling groan for the end of the run.
    tone(220, 0.9, 'sawtooth', 0.22, 55);
    tone(110, 1.1, 'sine', 0.2, 45, 0.1);
  }

  function fury() {
    // Turkey Fury: a rising fanfare with a gobble on top.
    [392, 523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.16, 'square', 0.1, null, i * 0.06); });
    tone(520, 0.12, 'sawtooth', 0.2, 300, 0.3);
    noise(0.3, 0.1, 2000, 'highpass', 0.1);
  }

  function netWhoosh() { noise(0.35, 0.18, 900, 'bandpass'); }

  function gust() { noise(0.7, 0.12, 600, 'bandpass'); }

  function heartbeat() {
    // Two soft thumps; the game calls it on a timer that quickens
    // as the farmer closes in.
    tone(70, 0.1, 'sine', 0.28, 50);
    tone(65, 0.12, 'sine', 0.24, 48, 0.14);
  }

  // --- The night pad: drone + wind, rain added in the cornfield. --------
  function startPad() {
    if (!ensure() || padNodes) return;
    resume();
    const drone = ctx.createOscillator();
    drone.type = 'triangle';
    drone.frequency.value = 55;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.045;
    const windSrc = ctx.createBufferSource();
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    windSrc.buffer = buffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 320;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.035;
    drone.connect(droneGain);
    droneGain.connect(master);
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    drone.start();
    windSrc.start();
    padNodes = { drone: drone, windSrc: windSrc, windFilter: windFilter, windGain: windGain, rainGain: null };
  }

  function setWeather(kind) {
    // kind: 'breeze' | 'drizzle' | 'ember'. Wind rises, rain joins in.
    if (!padNodes || !ensure()) return;
    const target = kind === 'drizzle' ? 0.09 : kind === 'ember' ? 0.06 : 0.035;
    padNodes.windGain.gain.linearRampToValueAtTime(target, ctx.currentTime + 1.5);
    padNodes.windFilter.frequency.linearRampToValueAtTime(kind === 'drizzle' ? 900 : 320, ctx.currentTime + 1.5);
    if (kind === 'drizzle' && !padNodes.rainGain) {
      const rainSrc = ctx.createBufferSource();
      const len = ctx.sampleRate;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      rainSrc.buffer = buffer;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'highpass';
      rainFilter.frequency.value = 2400;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainGain.gain.linearRampToValueAtTime(0.028, ctx.currentTime + 2);
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(master);
      rainSrc.start();
      padNodes.rainSrc = rainSrc;
      padNodes.rainGain = rainGain;
    } else if (kind !== 'drizzle' && padNodes.rainGain) {
      const old = padNodes;
      old.rainGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
      setTimeout(function () { try { old.rainSrc.stop(); } catch (e) { /* already stopped */ } }, 1200);
      padNodes.rainSrc = null;
      padNodes.rainGain = null;
    }
  }

  function stopPad() {
    if (!padNodes) return;
    try { padNodes.drone.stop(); padNodes.windSrc.stop(); if (padNodes.rainSrc) padNodes.rainSrc.stop(); } catch (e) { /* already stopped */ }
    padNodes = null;
    setHeartRate(0);
  }

  // The heartbeat timer: rate in beats per second, 0 means off.
  function setHeartRate(rate) {
    heartRate = rate;
    if (heartTimer) { clearInterval(heartTimer); heartTimer = null; }
    if (rate > 0 && !muted) {
      heartTimer = setInterval(function () { if (!muted) heartbeat(); }, Math.round(1000 / rate));
    }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
    if (muted) setHeartRate(0);
    else if (heartRate > 0) setHeartRate(heartRate);
    return muted;
  }

  return {
    resume: resume,
    gobble: gobble,
    bark: bark,
    pickup: pickup,
    feather: feather,
    jump: jump,
    land: land,
    stumble: stumble,
    bell: bell,
    buy: buy,
    stageClear: stageClear,
    caught: caught,
    fury: fury,
    netWhoosh: netWhoosh,
    gust: gust,
    startPad: startPad,
    setWeather: setWeather,
    stopPad: stopPad,
    setHeartRate: setHeartRate,
    toggleMute: toggleMute,
  };
})();

window.GobbleAudio = GobbleAudio;
