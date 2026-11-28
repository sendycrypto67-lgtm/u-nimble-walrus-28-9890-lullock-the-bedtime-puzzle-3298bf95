// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The night dial: three concentric rings around this centre. */
export const DIAL = { x: 640, y: 372, rings: [296, 212, 138] };

export const RING = {
  /** Radians a second a ring may turn at most, however fast the hand moves: the gentle pace. */
  maxTurn: 0.9,
  /** Radians a second the arrow keys turn the chosen ring. */
  keyTurn: 0.5,
  /** Within this many radians of its notch, a slow ring settles and locks. */
  snap: 0.07,
  /** How fast a settling ring eases into its notch, per second. */
  settle: 3.5,
  /** Width of the band a pointer must touch to grab a ring. */
  grabBand: 34,
};

/** The three constellations, one per ring, in the order their lines join. */
export const CONSTELLATIONS = [
  { name: 'The Fox', stars: 5 },
  { name: 'The Boat', stars: 6 },
  { name: 'The Moth', stars: 5 },
];

export const BREATH = {
  inSeconds: 4,
  outSeconds: 6,
  breaths: 3,
};

/** How dark the scene gets: 0 is dusk, 1 is the deep end of the night. */
export const DIM = { start: 0, perLock: 0.27, max: 0.82 };

export const SOUND = { padGain: 0.05, chimeGain: 0.16, settleGain: 0.1, quietAtEnd: 0.35 };

export const PALETTE = {
  dusk: { skyTop: '#3d4370', skyMid: '#5b5f92', horizon: '#9a86b0', hills: '#2b2e52', star: '#e6e9ff' },
  night: { skyTop: '#0d0f24', skyMid: '#151838', horizon: '#2b2947', hills: '#12142c', star: '#c9cdf2' },
  moon: '#f7ead0',
  gold: '#e6c98a',
  text: '#ece9f7',
  muted: '#b7b9d9',
  panel: '#1c1f42',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
