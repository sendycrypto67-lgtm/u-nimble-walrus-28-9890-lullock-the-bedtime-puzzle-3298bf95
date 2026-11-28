// Drawing only: the night's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. The palette is one indigo night and one warm gold; everything darkens smoothly
// with the dim, never in a jump, and stays readable at the deep end.
import { BREATH, DIAL, FIELD, FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_DONE = 'done';

/** The corner the sound mark lives in; input.js treats a tap there as mute. */
export const SOUND_MARK = { x: 1204, y: 14, width: 62, height: 44 };

const TAU = Math.PI * 2;

function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mix(a, b, f) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return `rgb(${Math.round(ca[0] + (cb[0] - ca[0]) * f)}, ${Math.round(ca[1] + (cb[1] - ca[1]) * f)}, ${Math.round(ca[2] + (cb[2] - ca[2]) * f)})`;
}

function rgba(hex, alpha) {
  const c = hexToRgb(hex);
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawSky(state) {
    const dim = state.dim;
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mix(PALETTE.dusk.skyTop, PALETTE.night.skyTop, dim));
    gradient.addColorStop(0.55, mix(PALETTE.dusk.skyMid, PALETTE.night.skyMid, dim));
    gradient.addColorStop(1, mix(PALETTE.dusk.horizon, PALETTE.night.horizon, dim));
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * star.speed + star.phase);
      context.fillStyle = rgba(mix(PALETTE.dusk.star, PALETTE.night.star, dim), 0.75 * twinkle * (1 - dim * 0.25));
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, TAU);
      context.fill();
    }
  }

  function drawHills(state) {
    context.fillStyle = mix(PALETTE.dusk.hills, PALETTE.night.hills, state.dim);
    context.beginPath();
    context.moveTo(0, FIELD.height);
    for (let x = 0; x <= FIELD.width; x += 16) {
      const y = 622 + Math.sin(x * 0.004 + 1.2) * 26 + Math.sin(x * 0.011) * 10;
      context.lineTo(x, y);
    }
    context.lineTo(FIELD.width, FIELD.height);
    context.closePath();
    context.fill();

    // Fireflies over the hills: bright at dusk, gone by the deep night.
    for (const fly of state.fireflies) {
      const glow = (0.5 + 0.5 * Math.sin(state.time * fly.speed + fly.phase)) * (1 - state.dim);
      if (glow <= 0.05) continue;
      const x = fly.x + Math.sin(state.time * 0.3 + fly.phase) * fly.drift;
      context.fillStyle = rgba(PALETTE.gold, 0.8 * glow);
      context.beginPath();
      context.arc(x, fly.y, 2.4, 0, TAU);
      context.fill();
    }
  }

  function drawMoon(x, y, radius, alpha) {
    const glow = context.createRadialGradient(x, y, radius * 0.4, x, y, radius * 2.6);
    glow.addColorStop(0, rgba(PALETTE.moon, 0.35 * alpha));
    glow.addColorStop(1, rgba(PALETTE.moon, 0));
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x, y, radius * 2.6, 0, TAU);
    context.fill();
    context.fillStyle = rgba(PALETTE.moon, 0.95 * alpha);
    context.beginPath();
    context.arc(x, y, radius, 0, TAU);
    context.fill();
    context.fillStyle = rgba('#d9c49a', 0.5 * alpha);
    context.beginPath();
    context.arc(x - radius * 0.3, y - radius * 0.2, radius * 0.16, 0, TAU);
    context.arc(x + radius * 0.25, y + radius * 0.3, radius * 0.11, 0, TAU);
    context.fill();
  }

  function drawDial(state, selected, nearness) {
    // Faint guide circles, then each ring: its band, its stars, and, once settled, its lines.
    for (const ring of state.rings) {
      context.strokeStyle = rgba(PALETTE.muted, 0.16);
      context.lineWidth = 1;
      context.beginPath();
      context.arc(DIAL.x, DIAL.y, ring.radius, 0, TAU);
      context.stroke();
    }
    for (let index = 0; index < state.rings.length; index += 1) {
      const ring = state.rings[index];
      const near = nearness(ring);
      context.strokeStyle = rgba(PALETTE.muted, index === selected ? 0.4 : 0.26);
      context.lineWidth = 12;
      context.beginPath();
      context.arc(DIAL.x, DIAL.y, ring.radius, 0, TAU);
      context.stroke();

      const points = ring.offsets.map((offset) => ({
        x: DIAL.x + Math.cos(ring.angle + offset) * ring.radius,
        y: DIAL.y + Math.sin(ring.angle + offset) * ring.radius,
      }));
      if (ring.locked) {
        context.strokeStyle = rgba(PALETTE.gold, 0.85);
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(points[0].x, points[0].y);
        for (let p = 1; p < points.length; p += 1) context.lineTo(points[p].x, points[p].y);
        context.stroke();
      }
      for (const point of points) {
        const glow = ring.locked ? 1 : 0.35 + 0.55 * near;
        context.fillStyle = rgba(ring.locked ? PALETTE.gold : PALETTE.text, glow);
        context.beginPath();
        context.arc(point.x, point.y, ring.locked ? 6 : 4.5, 0, TAU);
        context.fill();
      }
      // The grip: one small knob on the ring, so the hand can see it turns.
      const gripAngle = ring.angle;
      context.fillStyle = rgba(PALETTE.text, index === selected ? 0.9 : 0.55);
      context.beginPath();
      context.arc(DIAL.x + Math.cos(gripAngle) * ring.radius, DIAL.y + Math.sin(gripAngle) * ring.radius, 9, 0, TAU);
      context.fill();
      if (ring.locked) {
        context.textBaseline = 'alphabetic';
        text(ring.name, DIAL.x, DIAL.y - ring.radius - 12, 20, rgba(PALETTE.gold, 0.9), 'center');
      }
    }
  }

  function drawDots(locked) {
    for (let index = 0; index < 3; index += 1) {
      const x = FIELD.width / 2 + (index - 1) * 30;
      context.beginPath();
      context.arc(x, 30, 6, 0, TAU);
      if (index < locked) {
        context.fillStyle = PALETTE.gold;
        context.fill();
      } else {
        context.strokeStyle = rgba(PALETTE.muted, 0.7);
        context.lineWidth = 1.5;
        context.stroke();
      }
    }
  }

  function drawSoundMark(muted) {
    context.textBaseline = 'alphabetic';
    text(muted ? '♪̸' : '♪', SOUND_MARK.x + SOUND_MARK.width / 2, SOUND_MARK.y + 34, 28, rgba(PALETTE.muted, muted ? 0.45 : 0.85), 'center');
  }

  function drawHint(message) {
    context.textBaseline = 'alphabetic';
    text(message, FIELD.width / 2, FIELD.height - 24, 19, rgba(PALETTE.muted, 0.85), 'center');
  }

  function drawVignette(dim) {
    const gradient = context.createRadialGradient(
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.42,
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.95,
    );
    gradient.addColorStop(0, 'rgba(8, 8, 24, 0)');
    gradient.addColorStop(1, `rgba(8, 8, 24, ${0.42 * dim})`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  /** Paint one frame: the sky, the dial, the moon, then the screen's own words. */
  function draw(sky, screen, selected, muted, breath) {
    const state = sky.state;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.night.skyTop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawHills(state);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      drawMoon(1020, state.moonY, 40, 1 - state.dim * 0.25);
      drawDial(state, screen === SCREEN_PLAY ? selected : -1, sky.nearness);
    }
    if (screen === SCREEN_PLAY) drawDots(sky.lockedCount());
    drawSoundMark(muted);

    if (screen === SCREEN_TITLE) {
      context.textBaseline = 'alphabetic';
      text('Lullock', FIELD.width / 2, 168, 76, PALETTE.text, 'center');
      text('a bedtime puzzle that dims you to sleep', FIELD.width / 2, 208, 24, rgba(PALETTE.muted, 0.95), 'center');
      text('Turn each ring until its stars settle.', FIELD.width / 2, 636, 21, rgba(PALETTE.text, 0.9), 'center');
      text('The night grows darker and quieter as you go.', FIELD.width / 2, 664, 21, rgba(PALETTE.text, 0.9), 'center');
      drawHint('Drag a ring, slowly · or ← → to turn · 1 2 3 choose a ring · click or Space to begin');
    } else if (screen === SCREEN_PLAY) {
      drawHint('Turn each ring until its stars settle · M sound');
    } else if (screen === SCREEN_BREATH) {
      const swell = breath.swell;
      const fade = Math.min(1, breath.elapsed / 1.5);
      drawMoon(FIELD.width / 2, 320, 92 * (1 + 0.22 * swell), fade);
      context.textBaseline = 'alphabetic';
      text(breath.label(), FIELD.width / 2, 500, 34, rgba(PALETTE.text, 0.95 * fade), 'center');
      for (let index = 0; index < BREATH.breaths; index += 1) {
        const x = FIELD.width / 2 + (index - 1) * 30;
        context.beginPath();
        context.arc(x, 548, 6, 0, TAU);
        if (index < breath.count) {
          context.fillStyle = rgba(PALETTE.gold, fade);
          context.fill();
        } else {
          context.strokeStyle = rgba(PALETTE.muted, 0.7 * fade);
          context.lineWidth = 1.5;
          context.stroke();
        }
      }
      drawHint('Follow the moon · breathe in, breathe out');
    } else if (screen === SCREEN_DONE) {
      context.textBaseline = 'alphabetic';
      text('Sleep well.', FIELD.width / 2, 320, 56, PALETTE.text, 'center');
      text('The night is settled.', FIELD.width / 2, 372, 24, rgba(PALETTE.muted, 0.95), 'center');
      drawHint('Press R or click to begin again');
    }
    drawVignette(state.dim);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
