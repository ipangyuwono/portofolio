/**
 * Zero-asset procedural Web Audio synthesizer.
 * Generates crisp, subtle sci-fi micro-acoustics in real time without downloading any audio files.
 * Defaults to MUTED (opt-in) so it never interrupts the user.
 */

let audioCtx: AudioContext | null = null;
let soundEnabled = false;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function isAudioActive(): boolean {
  return soundEnabled;
}

export function setAudioActive(enabled: boolean): boolean {
  soundEnabled = enabled;
  if (soundEnabled) {
    getContext();
    playBlip(1200, 0.04);
  }
  return soundEnabled;
}

export function toggleAudio(): boolean {
  return setAudioActive(!soundEnabled);
}

/** Crisp micro-tick for hovers and cursor interactions */
export function playBlip(freq = 980, duration = 0.03): void {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.4, ctx.currentTime + duration);

  gain.gain.setValueAtTime(0.035, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start();
  osc.stop(ctx.currentTime + duration);
}

/** Tactile cyber mechanical click for buttons and selections */
export function playClick(): void {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(420, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.045);

  gain.gain.setValueAtTime(0.06, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.045);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start();
  osc.stop(ctx.currentTime + 0.045);
}

/** Chime sequence for successful copy or action execution */
export function playSuccess(): void {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const freqs = [660, 990, 1320];

  freqs.forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(f, now + i * 0.05);

    gain.gain.setValueAtTime(0.035, now + i * 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + i * 0.05);
    osc.stop(now + i * 0.05 + 0.12);
  });
}

/** Hyperspace / gate resonant whoosh */
export function playWarp(): void {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(80, now);
  osc.frequency.exponentialRampToValueAtTime(320, now + 0.28);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(240, now);
  filter.frequency.exponentialRampToValueAtTime(1200, now + 0.28);

  gain.gain.setValueAtTime(0.04, now);
  gain.gain.linearRampToValueAtTime(0.08, now + 0.14);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.32);
}

/** Smooth drawer/modal slide whoosh */
export function playWhoosh(): void {
  playWarp();
}