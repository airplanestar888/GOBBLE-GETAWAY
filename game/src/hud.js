// GOBBLE GETAWAY: FARMAGEDDON — HUD, menus and end screens.
// One clear job: every DOM overlay the player sees (score, hearts, Gobble meter,
// chase meter, zone banner, title, how-to, settings, credits, pause, caught,
// escaped) and the buttons that drive them. The 3D canvas never draws UI text.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});

  function $(id) { return document.getElementById(id); }

  function gradeFor(score, heartsLeft, seconds) {
    var grade = 'C';
    if (score >= 9000 && heartsLeft >= 2) grade = 'S';
    else if (score >= 7000 && heartsLeft >= 2) grade = 'A';
    else if (score >= 5000) grade = 'B';
    if (seconds < 130 && grade !== 'S') grade = grade === 'B' ? 'A' : grade;
    return grade;
  }

  function createHud(callbacks) {
    var screens = ['title', 'howto', 'settings', 'credits', 'paused', 'caught', 'escaped'];
    var bannerTimer = null;

    function showScreen(name) {
      screens.forEach(function (s) {
        var el = $('screen-' + s);
        if (el) el.classList.toggle('hidden', s !== name);
      });
      var hud = $('hud');
      if (hud) hud.classList.toggle('hidden', name !== null && name !== 'paused');
      var hint = $('hint');
      if (hint) hint.classList.toggle('hidden', name !== null && name !== 'paused');
    }

    function showHudOnly() { showScreen(null); }

    function wire(id, fn) {
      var el = $(id);
      if (el) el.addEventListener('click', function () { fn(); });
    }

    wire('btn-play', function () { callbacks.onPlay(); });
    wire('btn-howto', function () { callbacks.onHowto(); });
    wire('btn-settings', function () { callbacks.onSettings(); });
    wire('btn-credits', function () { callbacks.onCredits(); });
    wire('btn-resume', function () { callbacks.onResume(); });
    wire('btn-restart-pause', function () { callbacks.onRestart(); });
    wire('btn-menu-pause', function () { callbacks.onMenu(); });
    wire('btn-retry', function () { callbacks.onRestart(); });
    wire('btn-menu-caught', function () { callbacks.onMenu(); });
    wire('btn-again', function () { callbacks.onRestart(); });
    wire('btn-menu-escaped', function () { callbacks.onMenu(); });
    wire('btn-back-howto', function () { callbacks.onMenu(); });
    wire('btn-back-settings', function () { callbacks.onMenu(); });
    wire('btn-back-credits', function () { callbacks.onMenu(); });
    wire('btn-mute', function () { callbacks.onMute(); });

    var volume = $('volume');
    if (volume) volume.addEventListener('input', function () { callbacks.onVolume(Number(volume.value) / 100); });

    // HUD writes are change-checked: update() runs every frame, but most
    // values only change on events (zone, hearts, best) or slowly, so
    // rewriting ~10 DOM nodes a frame was pure style-recalc churn.
    var lastShown = {};
    function setText(el, key, value) {
      if (el && lastShown[key] !== value) { el.textContent = value; lastShown[key] = value; }
    }
    function setWidth(el, key, value) {
      if (el && lastShown[key] !== value) { el.style.width = value; lastShown[key] = value; }
    }

    function update(state) {
      setText($('hud-score'), 'score', String(Math.floor(state.score)));
      setText($('hud-distance'), 'dist', Math.floor(state.distance) + ' m / 1600 m');
      setText($('hud-zone'), 'zone', state.zone);
      setText($('hud-best'), 'best', 'BEST ' + Math.floor(state.best));
      var h = '';
      for (var i = 0; i < 3; i += 1) h += i < state.hearts ? '♥' : '♡';
      setText($('hud-hearts'), 'hearts', h);
      setWidth($('hud-meter-fill'), 'meterW', Math.min(100, state.meter) + '%');
      setText($('hud-meter-label'), 'meterL', state.meter >= 100 ? 'BURST READY! G / H' : 'GOBBLE ' + Math.floor(state.meter) + '%');
      setWidth($('hud-chase-fill'), 'chaseW', Math.min(100, (state.farmerDist / 30) * 100) + '%');
      setText($('hud-chase-label'), 'chaseL', 'FARMER ' + Math.max(0, state.farmerDist).toFixed(0) + ' m');
      // Show the true score multiplier (x2, x3), never the pickup count:
      // the count can pass 20 while the multiplier caps at x3.
      setText($('hud-combo'), 'combo', (state.comboMult || 1) > 1 ? 'COMBO x' + state.comboMult : '');
      var burstBtn = $('hud-meter');
      if (burstBtn) {
        var ready = state.meter >= 100;
        if (lastShown.burstReady !== ready) { burstBtn.classList.toggle('ready', ready); lastShown.burstReady = ready; }
      }
    }

    function banner(text) {
      var el = $('banner');
      if (!el) return;
      el.textContent = text;
      el.classList.remove('hidden');
      el.classList.remove('show');
      void el.offsetWidth;
      el.classList.add('show');
      if (bannerTimer) window.clearTimeout(bannerTimer);
      bannerTimer = window.setTimeout(function () { el.classList.add('hidden'); }, 2400);
    }

    // The flash is a full-screen overlay; restarting its fade with the old
    // remove-class + void offsetWidth trick forced a synchronous layout of
    // the whole page on every hit and burst — a hitch right at the contact
    // moment on phones. The Web Animations API restarts the same 220 ms
    // fade with no layout flush at all; the old path stays as a fallback
    // for browsers without Element.animate.
    var flashAnim = null;
    function flash(color) {
      var el = $('flash');
      if (!el) return;
      el.style.background = color || 'rgba(255,60,40,0.35)';
      el.classList.remove('hidden');
      if (flashAnim) flashAnim.cancel();
      if (el.animate) {
        var anim = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out' });
        flashAnim = anim;
        anim.onfinish = function () {
          if (flashAnim === anim) { el.classList.add('hidden'); flashAnim = null; }
        };
      } else {
        el.classList.remove('show');
        void el.offsetWidth;
        el.classList.add('show');
        window.setTimeout(function () { el.classList.add('hidden'); }, 220);
      }
    }

    function setCaughtStats(state) {
      var s = $('caught-stats');
      if (s) s.textContent = 'Score ' + Math.floor(state.score) + '  ·  Distance ' + Math.floor(state.distance) + ' m  ·  Best ' + Math.floor(state.best);
    }

    function setEscapedStats(state) {
      var s = $('escaped-stats');
      var grade = gradeFor(state.score, state.hearts, state.seconds);
      if (s) s.textContent = 'Score ' + Math.floor(state.score) + '  ·  Distance 1600 m  ·  Time ' + Math.floor(state.seconds) + 's  ·  Hearts ' + state.hearts + '/3  ·  Grade ' + grade;
      var g = $('escaped-grade');
      if (g) g.textContent = grade;
    }

    function setMuteLabel(muted) {
      var b = $('btn-mute');
      if (b) b.textContent = muted ? '🔇 MUTED' : '🔊 SOUND ON';
    }

    return {
      showScreen: showScreen,
      showHudOnly: showHudOnly,
      update: update,
      banner: banner,
      flash: flash,
      setCaughtStats: setCaughtStats,
      setEscapedStats: setEscapedStats,
      setMuteLabel: setMuteLabel,
    };
  }

  GG.createHud = createHud;
  GG.gradeFor = gradeFor;
})();
