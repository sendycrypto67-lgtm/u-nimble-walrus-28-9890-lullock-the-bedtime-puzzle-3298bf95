// Every sound is made here, from nothing but oscillators: no audio file is loaded, so the
// game stays silent on the network. A soft pad hums under the night, a music-box chime marks
// each settled constellation, and the whole of it quiets as the night deepens.
import { SOUND } from './config.js';

// One soft note per settled ring, rising like a lullaby: E5, G5, A5.
const CHIME_NOTES = [659.25, 783.99, 880.0];

export function createSound() {
  let context = null;
  let master = null;
  let padGain = null;
  let breathGain = null;
  let muted = false;

  /** Build the audio graph on the first user gesture; browsers bar sound before one. */
  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
    } catch {
      return false;
    }
    master = context.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(context.destination);
    startPad();
    return true;
  }

  function startPad() {
    // Two detuned sines through a low filter, breathing slowly on their own.
    padGain = context.createGain();
    padGain.gain.value = SOUND.padGain;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    for (const frequency of [110, 164.81]) {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      voice.detune.value = frequency === 110 ? -4 : 3;
      voice.connect(filter);
      voice.start();
    }
    filter.connect(padGain);
    padGain.connect(master);
    // A voice that follows the breathing cue, silent until the cue begins.
    breathGain = context.createGain();
    breathGain.gain.value = 0;
    const breathVoice = context.createOscillator();
    breathVoice.type = 'sine';
    breathVoice.frequency.value = 220;
    breathVoice.connect(breathGain);
    breathVoice.start();
    breathGain.connect(master);
  }

  /** A music-box note: a sine and its fifth, fading slowly away. */
  function chime(ring) {
    if (!context) return;
    const when = context.currentTime;
    const note = CHIME_NOTES[Math.min(ring, CHIME_NOTES.length - 1)];
    for (const [frequency, gain] of [[note, SOUND.chimeGain], [note * 1.5, SOUND.chimeGain * 0.4]]) {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      const envelope = context.createGain();
      envelope.gain.setValueAtTime(0, when);
      envelope.gain.linearRampToValueAtTime(gain, when + 0.02);
      envelope.gain.exponentialRampToValueAtTime(0.0001, when + 2.8);
      voice.connect(envelope);
      envelope.connect(master);
      voice.start(when);
      voice.stop(when + 3);
    }
  }

  /** The low soft thoom of a ring settling home. */
  function settle() {
    if (!context) return;
    const when = context.currentTime;
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.setValueAtTime(220, when);
    voice.frequency.exponentialRampToValueAtTime(174, when + 0.7);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(SOUND.settleGain, when + 0.05);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + 0.9);
    voice.connect(envelope);
    envelope.connect(master);
    voice.start(when);
    voice.stop(when + 1);
  }

  /** Ease the whole night toward its volume: 1 at dusk, SOUND.quietAtEnd at the deep night. */
  function setQuiet(quiet) {
    if (!context || !master) return;
    const target = (muted ? 0 : 1) * (1 - quiet * (1 - SOUND.quietAtEnd));
    master.gain.setTargetAtTime(target, context.currentTime, 0.8);
  }

  /** Swell the breath voice with the cue: 0 at the bottom of a breath, 1 at its top. */
  function setBreath(level) {
    if (!context || !breathGain) return;
    breathGain.gain.setTargetAtTime(level * 0.05, context.currentTime, 0.4);
  }

  function toggleMute() {
    muted = !muted;
    if (master && context) master.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.1);
    return muted;
  }

  return {
    ensure,
    chime,
    settle,
    setQuiet,
    setBreath,
    toggleMute,
  };
}
