// The night itself: three rings of one dial, the constellations they carry, the moon's rise,
// and how dark and quiet the night has grown. No drawing here, only state and its slow change.
import { CONSTELLATIONS, DIAL, DIM, RING, STEP } from './config.js';
import { createRandom } from './random.js';

const TAU = Math.PI * 2;

/** Raised when a ring settles into its notch. */
export const EVENT_LOCK = 1;

function angleDistance(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function createSky(seed) {
  const random = createRandom(seed);
  const state = {
    time: 0,
    rings: [],
    stars: [],
    fireflies: [],
    moonY: 560,
    dim: DIM.start,
    dimTarget: DIM.start,
    quiet: 0,
    quietTarget: 0,
  };

  // One notch per ring, dealt by the seed and never shown: the player finds it by feel.
  for (let ring = 0; ring < DIAL.rings.length; ring += 1) {
    const count = CONSTELLATIONS[ring].stars;
    const base = random() * TAU;
    const offsets = [];
    for (let star = 0; star < count; star += 1) {
      offsets.push(base + (star / count) * TAU + (random() - 0.5) * 0.5);
    }
    state.rings.push({
      radius: DIAL.rings[ring],
      angle: random() * TAU,
      target: random() * TAU,
      locked: false,
      settling: false,
      offsets,
      name: CONSTELLATIONS[ring].name,
    });
  }

  // The background stars, fixed to the sky.
  for (let index = 0; index < 90; index += 1) {
    state.stars.push({
      x: random() * 1280,
      y: random() * 560,
      radius: 0.8 + random() * 1.6,
      phase: random() * TAU,
      speed: 0.4 + random() * 0.8,
    });
  }

  // Fireflies over the hills: bright at dusk, gone by the deep night.
  for (let index = 0; index < 14; index += 1) {
    state.fireflies.push({
      x: 80 + random() * 1120,
      y: 560 + random() * 90,
      phase: random() * TAU,
      speed: 0.3 + random() * 0.5,
      drift: 8 + random() * 14,
    });
  }

  function lockedCount() {
    let count = 0;
    for (const ring of state.rings) if (ring.locked) count += 1;
    return count;
  }

  /** How far a ring still has to turn, in radians, and how near it is to settling. */
  function nearness(ring) {
    return clamp(1 - Math.abs(angleDistance(ring.angle, ring.target)) / 0.5, 0, 1);
  }

  function reset() {
    state.time = 0;
    state.dim = DIM.start;
    state.dimTarget = DIM.start;
    state.quiet = 0;
    state.quietTarget = 0;
    state.moonY = 560;
    const fresh = createSky(seed);
    state.rings = fresh.state.rings;
    state.stars = fresh.state.stars;
    state.fireflies = fresh.state.fireflies;
  }

  /**
   * Advance the night one fixed step. `turn` steers the chosen ring: a pointer angle to ease
   * toward, or a key direction (-1, 0, 1). Returns EVENT_LOCK when a ring settles.
   */
  function step(dt, chosen, turn) {
    state.time += dt;
    let events = 0;
    const ring = state.rings[chosen];
    if (ring && !ring.locked) {
      if (turn !== null && turn.pointerAngle !== undefined) {
        // The hand leads and the ring follows, never faster than the gentle pace.
        const want = angleDistance(turn.pointerAngle, ring.angle) / dt;
        ring.angle += clamp(want, -RING.maxTurn, RING.maxTurn) * dt;
        ring.settling = false;
      } else if (turn !== null && turn.keyDirection) {
        ring.angle += turn.keyDirection * RING.keyTurn * dt;
        ring.settling = false;
      } else if (Math.abs(angleDistance(ring.angle, ring.target)) < RING.snap * 2.5) {
        // Left near its notch, the ring settles on its own, slowly.
        ring.settling = true;
        ring.angle += angleDistance(ring.angle, ring.target) * Math.min(1, RING.settle * dt);
      } else {
        ring.settling = false;
      }
      if (Math.abs(angleDistance(ring.angle, ring.target)) < 0.004) {
        ring.angle = ring.target;
        ring.locked = true;
        ring.settling = false;
        events |= EVENT_LOCK;
        const done = lockedCount();
        state.dimTarget = Math.min(DIM.max, DIM.perLock * done);
        state.quietTarget = (done / 3) * 0.65;
      }
    }
    // The dark and the quiet chase their targets, never jumping.
    state.dim += (state.dimTarget - state.dim) * Math.min(1, 0.6 * dt);
    state.quiet += (state.quietTarget - state.quiet) * Math.min(1, 0.6 * dt);
    state.moonY += (560 - 380 * (lockedCount() / 3) - state.moonY) * Math.min(1, 0.4 * dt);
    return events;
  }

  return { state, step, reset, lockedCount, nearness };
}
