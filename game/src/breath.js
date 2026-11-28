// The closing cue: three slow breaths, four seconds in and six out, the moon swelling with
// each one. No numbers, no countdown, only the breath itself.
import { BREATH } from './config.js';

function smooth(t) {
  return t * t * (3 - 2 * t);
}

export function createBreath() {
  const state = { phase: 'in', t: 0, count: 0, done: false };

  function reset() {
    state.phase = 'in';
    state.t = 0;
    state.count = 0;
    state.done = false;
  }

  /** Advance the cue one step. Returns the moon's swell, 0 at rest and 1 at full breath. */
  function step(dt) {
    if (state.done) return 1;
    state.t += dt;
    const length = state.phase === 'in' ? BREATH.inSeconds : BREATH.outSeconds;
    if (state.t >= length) {
      state.t = 0;
      if (state.phase === 'in') {
        state.phase = 'out';
      } else {
        state.phase = 'in';
        state.count += 1;
        if (state.count >= BREATH.breaths) {
          state.done = true;
          return 1;
        }
      }
    }
    const progress = state.t / length;
    return state.phase === 'in' ? smooth(progress) : 1 - smooth(progress);
  }

  function label() {
    return state.phase === 'in' ? 'breathe in' : 'breathe out';
  }

  return { state, step, reset, label };
}
