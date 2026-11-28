// GOBBLE GETAWAY: FARMAGEDDON — synthesized sound.
// One clear job: every sound is made locally with the Web Audio API, no audio files,
// no streaming. Created on the first user gesture; silent until then.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});

  function createAudio() {
    var ctx = null;
    var master = null;
    var muted = false;
    var volume = 0.7;
    var ambienceNodes = null;

    function ensure() {
      if (ctx) return true;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : volume;
        master.connect(ctx.destination);
      } catch (e) {
        return false;
      }
      return true;
    }

    function unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    }

    // Sounds only play once the context is actually running (after a user
    // gesture). Before that, every call is a silent no-op — no warnings.
    function live() {
      return !!(ctx && ctx.state === 'running');
    }

    // Any gesture unlocks audio for the whole session.
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);

    function tone(freq, dur, type, gainValue, slideTo) {
      if (!live() || muted) return;
      var t = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(gainValue || 0.2, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }

    // One shared white-noise buffer: the old noise() allocated + filled a
    // fresh AudioBuffer on every call (footsteps, landings, hits, bursts —
    // the burst's 0.6 s buffer alone is ~29k samples), a synchronous
    // allocation + fill spike right at the contact moment. A 1 s buffer
    // played back with a random offset + gain fade sounds the same and
    // costs nothing per call.
    var noiseBuffer = null;
    function getNoiseBuffer() {
      if (!noiseBuffer) {
        var len = ctx.sampleRate;
        noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
        var data = noiseBuffer.getChannelData(0);
        for (var i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      }
      return noiseBuffer;
    }

    function noise(dur, gainValue, filterFreq) {
      if (!live() || muted) return;
      var t = ctx.currentTime;
      var src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer();
      src.loop = true;
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq || 1200;
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(gainValue || 0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t, Math.random() * 0.5, dur + 0.05);
      src.stop(t + dur + 0.05);
    }

    // The turkey's signature: a rapid gobble, pitch wobbling down.
    function gobble(big) {
      if (!live() || muted) return;
      var count = big ? 7 : 4;
      for (var i = 0; i < count; i += 1) {
        (function (n) {
          window.setTimeout(function () {
            tone(340 - n * 28, 0.09, 'sawtooth', big ? 0.28 : 0.16, 180 - n * 12);
            tone(680 - n * 40, 0.07, 'square', 0.05, 320);
          }, n * 85);
        })(i);
      }
    }

    function pickup() { tone(880, 0.12, 'sine', 0.22, 1320); tone(1320, 0.1, 'sine', 0.12, 1760); }
    function coin() { tone(660, 0.09, 'triangle', 0.2, 990); }
    function jump() { noise(0.12, 0.1, 2400); tone(300, 0.16, 'sine', 0.14, 520); }
    function land() { noise(0.1, 0.18, 500); }
    function slide() { noise(0.28, 0.14, 900); }
    function dash() { noise(0.3, 0.2, 3200); tone(220, 0.25, 'sawtooth', 0.1, 660); }
    function hit() {
      tone(140, 0.3, 'sawtooth', 0.3, 55);
      noise(0.25, 0.3, 700);
    }
    function nearMiss() { tone(1200, 0.08, 'sine', 0.1, 1800); }
    function burst() {
      gobble(true);
      noise(0.6, 0.25, 1800);
      tone(90, 0.5, 'sine', 0.3, 45);
    }
    function zoneChange() { tone(523, 0.14, 'triangle', 0.18); tone(784, 0.2, 'triangle', 0.18); }
    function victory() {
      var notes = [523, 659, 784, 1046, 1318];
      for (var i = 0; i < notes.length; i += 1) {
        (function (n, delay) {
          window.setTimeout(function () { tone(n, 0.3, 'triangle', 0.22); }, delay);
        })(notes[i], i * 140);
      }
      gobble(false);
    }
    function caught() {
      tone(392, 0.25, 'sawtooth', 0.2, 370);
      tone(311, 0.3, 'sawtooth', 0.2, 294);
      tone(233, 0.6, 'sawtooth', 0.22, 110);
    }
    function click() { tone(700, 0.05, 'square', 0.08); }
    function step() { noise(0.05, 0.06, 800); }

    // Soft wind + distant farm ambience, built from filtered noise and a low drone.
    function startAmbience() {
      if (!live() || ambienceNodes) return;
      var len = ctx.sampleRate * 2;
      var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      var src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      var gain = ctx.createGain();
      gain.gain.value = 0.05;
      var lfo = ctx.createOscillator();
      lfo.frequency.value = 0.13;
      var lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.025;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
      lfo.start();
      ambienceNodes = { src: src, lfo: lfo };
    }

    function setMuted(value) {
      muted = !!value;
      if (master) master.gain.value = muted ? 0 : volume;
    }

    function setVolume(value) {
      volume = Math.max(0, Math.min(1, value));
      if (master && !muted) master.gain.value = volume;
    }

    return {
      unlock: unlock,
      gobble: gobble,
      pickup: pickup,
      coin: coin,
      jump: jump,
      land: land,
      slide: slide,
      dash: dash,
      hit: hit,
      nearMiss: nearMiss,
      burst: burst,
      zoneChange: zoneChange,
      victory: victory,
      caught: caught,
      click: click,
      step: step,
      startAmbience: startAmbience,
      setMuted: setMuted,
      setVolume: setVolume,
      isMuted: function () { return muted; },
    };
  }

  GG.createAudio = createAudio;
})();
