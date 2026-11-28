[![Lullock](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/sendycrypto67-lgtm/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/sendycrypto67-lgtm/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock — a bedtime puzzle that dims you to sleep

A complete, original, playable web app for the make.fun bounty
[Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95).
No install, no network, no score, no timer, no fail state, no fast action.

## How to open it

Serve `game/` with any static server, then open `index.html` in desktop Chrome:

```sh
python3 -m http.server --directory game 8080
```

## How a session goes

One slow rotating puzzle: three concentric rings of a night dial, each carrying a
constellation. Drag a ring, slowly, or turn it with the arrow keys (1 2 3 choose a
ring). When a ring settles into its notch, its constellation lights, a soft chime
sounds, the scene dims one step and the lullaby quiets one step. Settle all three
and the moon is full, the night is deep, and a short breathing cue closes the
session: the moon swells and shrinks with three slow breaths in and out, then
"Sleep well."

## Controls

- Drag a ring, or ← → to turn the chosen ring
- 1 2 3 or Tab to choose a ring
- Click or Space to begin, R to begin again
- M or the ♪ mark to mute

All sound is made in the browser with the Web Audio API; no audio file is loaded.
