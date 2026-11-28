// GOBBLE GETAWAY: FARMAGEDDON — keyboard and mouse input.
// One clear job: turn keys and clicks into game actions. Gobble Burst is on G and H,
// exactly as the brief demands; every other key follows the control list.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});

  var ACTION_LEFT = 'left';
  var ACTION_RIGHT = 'right';
  var ACTION_JUMP = 'jump';
  var ACTION_SLIDE = 'slide';
  var ACTION_DASH = 'dash';
  var ACTION_BURST = 'burst';
  var ACTION_PAUSE = 'pause';
  var ACTION_CONFIRM = 'confirm';
  var ACTION_RESTART = 'restart';

  function createInput() {
    var pressed = {};
    var queue = [];

    function keyToAction(code) {
      switch (code) {
        case 'KeyA': case 'ArrowLeft': return ACTION_LEFT;
        case 'KeyD': case 'ArrowRight': return ACTION_RIGHT;
        case 'Space': case 'ArrowUp': case 'KeyW': return ACTION_JUMP;
        case 'KeyS': case 'ArrowDown': return ACTION_SLIDE;
        case 'ShiftLeft': case 'ShiftRight': return ACTION_DASH;
        case 'KeyG': case 'KeyH': return ACTION_BURST;
        case 'Escape': case 'KeyP': return ACTION_PAUSE;
        case 'Enter': return ACTION_CONFIRM;
        case 'KeyR': return ACTION_RESTART;
        default: return null;
      }
    }

    function onKeyDown(event) {
      var action = keyToAction(event.code);
      if (!action) return;
      if (action === ACTION_JUMP || action === ACTION_SLIDE || action === ACTION_CONFIRM) {
        event.preventDefault();
      }
      if (!pressed[action]) queue.push(action);
      pressed[action] = true;
    }

    function onKeyUp(event) {
      var action = keyToAction(event.code);
      if (action) pressed[action] = false;
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return {
      // Drain the actions pressed since the last frame, oldest first.
      drain: function () {
        var out = queue;
        queue = [];
        return out;
      },
      isHeld: function (action) { return !!pressed[action]; },
      destroy: function () {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      },
    };
  }

  GG.createInput = createInput;
  GG.ACTION_LEFT = ACTION_LEFT;
  GG.ACTION_RIGHT = ACTION_RIGHT;
  GG.ACTION_JUMP = ACTION_JUMP;
  GG.ACTION_SLIDE = ACTION_SLIDE;
  GG.ACTION_DASH = ACTION_DASH;
  GG.ACTION_BURST = ACTION_BURST;
  GG.ACTION_PAUSE = ACTION_PAUSE;
  GG.ACTION_CONFIRM = ACTION_CONFIRM;
  GG.ACTION_RESTART = ACTION_RESTART;
})();
