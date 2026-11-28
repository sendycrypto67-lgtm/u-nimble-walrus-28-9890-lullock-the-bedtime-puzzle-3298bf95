// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh night for a fixed number of steps, steered by a simple autopilot that turns the
// chosen ring toward its notch at the gentle pace, so the frame is what a short session really
// looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_LOCK } from './sky.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const MAX_PLAY_SECONDS = 120;
const SAMPLE = STEP;

/** Turn the chosen ring toward its notch, at most the gentle pace, one fixed step at a time. */
function steerToward(sky, chosen) {
  const ring = sky.state.rings[chosen];
  if (!ring || ring.locked) return null;
  return { pointerAngle: ring.target };
}

function firstUnlocked(sky) {
  for (let index = 0; index < sky.state.rings.length; index += 1) {
    if (!sky.state.rings[index].locked) return index;
  }
  return 0;
}

/**
 * Set the night to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it.
 */
export function stageShot(name, sky, breath) {
  sky.reset();
  breath.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) sky.step(STEP, 0, null);
    return { screen: SCREEN_TITLE };
  }
  // Turn the rings home, one at a time, until two have settled (play) or all three (end).
  const wanted = name === 'end' ? 3 : 2;
  let steps = 0;
  while (sky.lockedCount() < wanted && steps < MAX_PLAY_SECONDS / SAMPLE) {
    const chosen = firstUnlocked(sky);
    sky.step(SAMPLE, chosen, steerToward(sky, chosen));
    steps += 1;
  }
  if (name === 'end') {
    // Halfway through the first slow breath in.
    let breathTime = 0;
    while (breathTime < 2) {
      breath.step(SAMPLE);
      breathTime += SAMPLE;
    }
    return { screen: SCREEN_BREATH };
  }
  // Partway through the last ring: it has turned most of the way home, but not settled.
  const chosen = firstUnlocked(sky);
  const ring = sky.state.rings[chosen];
  const startAngle = ring.angle;
  const total = Math.abs(((ring.target - startAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  let moved = 0;
  let guard = 0;
  while (moved < total * 0.6 && guard < MAX_PLAY_SECONDS / SAMPLE) {
    const before = ring.angle;
    sky.step(SAMPLE, chosen, steerToward(sky, chosen));
    moved += Math.abs(before - ring.angle) < 0.001 ? 0 : Math.abs(ring.angle - before);
    guard += 1;
    if (sky.lockedCount() >= 3) break;
  }
  return { screen: SCREEN_PLAY };
}
