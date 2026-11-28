// Boot and the one loop: input is read every frame, the night advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// session moves between four screens: title, play, breathing cue, and sleep well.
//
// ?seed=N fixes the night's notches. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createSky, EVENT_LOCK } from './sky.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createSound } from './sound.js';
import { createBreath } from './breath.js';
import { createRenderer, SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const sky = createSky(seed);
const breath = createBreath();
const sound = createSound();
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, sky, breath);
  let painted = 0;
  function paint() {
    renderer.draw(sky, scene.screen, 0, false, {
      swell: breath.step(0),
      elapsed: name === 'end' ? 2 : 0,
      count: breath.state.count,
      label: () => breath.label(),
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let muted = false;
  let swell = 0;
  let breathElapsed = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    sky.reset();
    breath.reset();
    swell = 0;
    breathElapsed = 0;
    screen = SCREEN_PLAY;
    sound.ensure();
    announce('Playing. Turn a ring until its stars settle.');
  }

  function beginBreathing() {
    screen = SCREEN_BREATH;
    breathElapsed = 0;
    announce('Breathe in. Breathe out.');
  }

  function closeNight() {
    screen = SCREEN_DONE;
    announce('Sleep well. The night is settled.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_DONE || screen === SCREEN_BREATH)) {
      startSession();
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startSession();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_DONE) startSession();
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      sky.step(STEP, 0, null);
      return;
    }
    if (screen === SCREEN_PLAY) {
      const events = sky.step(STEP, input.selected, input.turn());
      if (events & EVENT_LOCK) {
        const locked = sky.lockedCount();
        sound.chime(locked - 1);
        sound.settle();
        announce(`A constellation settles. ${locked} of 3.`);
        if (locked >= 3) beginBreathing();
      }
      sound.setQuiet(sky.state.quiet);
      return;
    }
    if (screen === SCREEN_BREATH) {
      breathElapsed += STEP;
      swell = breath.step(STEP);
      sound.setBreath(swell);
      if (breath.state.done) closeNight();
    }
  }

  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP && screen !== SCREEN_DONE) {
      step();
      accumulator -= STEP;
    }
    if (screen === SCREEN_DONE) accumulator = 0;
    renderer.draw(sky, screen, input.selected, muted, {
      swell,
      elapsed: breathElapsed,
      count: breath.state.count,
      label: () => breath.label(),
    });
  }

  // Leaving the tab quiets the pad rather than letting it hum unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sound.setQuiet(1);
    else sound.setQuiet(sky.state.quiet);
  });

  announce('Lullock. A bedtime puzzle that dims you to sleep. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
