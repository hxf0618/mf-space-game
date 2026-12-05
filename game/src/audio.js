// Synthesized sound, WebAudio only, no files: a low engine hum that rises
// with thrust, a scan ping that answers, a discovery chime, and an alarm
// when the hull or the fuel runs low. Mute with M; nothing plays until the
// player first interacts, as browsers require.

/** Fresh audio state: silent until the first user gesture starts it. */
export function createAudio() {
  return {
    context: null,
    muted: false,
    hum: null, // { osc, gain } the engine hum
    humGain: null,
    started: false,
  };
}

function ensureContext(audio) {
  if (audio.context) return audio.context;
  const Ctor = window.AudioContext ?? window.webkitAudioContext;
  if (!Ctor) return null;
  audio.context = new Ctor();
  return audio.context;
}

/** Start audio after a user gesture; safe to call repeatedly. */
export function startAudio(audio) {
  const ctx = ensureContext(audio);
  if (!ctx || audio.started) return;
  audio.started = true;
  if (ctx.state === 'suspended') void ctx.resume();
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = 42;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 220;
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  audio.hum = osc;
  audio.humGain = gain;
}

/** The hum follows the throttle: silent at rest, rising under thrust. */
export function setThrustHum(audio, thrusting, dt) {
  if (!audio.context || !audio.humGain || audio.muted) return;
  const target = thrusting ? 0.05 : 0.0;
  const now = audio.context.currentTime;
  audio.humGain.gain.setTargetAtTime(target, now, 0.08);
  if (audio.hum) audio.hum.frequency.setTargetAtTime(thrusting ? 64 : 42, now, 0.1);
}

function blip(audio, frequency, duration, type, volume, when = 0) {
  if (!audio.context || audio.muted || !audio.started) return;
  const ctx = audio.context;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = frequency;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

/** The scan answers: a soft ping each second of survey. */
export function playScanPing(audio) {
  blip(audio, 880, 0.18, 'sine', 0.06);
}

/** A discovery lands: a rising two-note chime. */
export function playDiscovery(audio) {
  blip(audio, 523.25, 0.35, 'triangle', 0.12);
  blip(audio, 783.99, 0.5, 'triangle', 0.12, 0.12);
}

/** A warning: a low double buzz. */
export function playAlarm(audio) {
  blip(audio, 160, 0.22, 'square', 0.08);
  blip(audio, 160, 0.22, 'square', 0.08, 0.25);
}

/** Toggle mute; returns the new muted state. */
export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.humGain && audio.context) {
    audio.humGain.gain.setTargetAtTime(0, audio.context.currentTime, 0.05);
  }
  return audio.muted;
}
