const SFX_MUTED_KEY = 'kana_sfx_muted';

type AudioContextConstructor = new () => AudioContext;

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  if (audioCtx) {
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }
  const win = window as Window & { webkitAudioContext?: AudioContextConstructor };
  const Ctor = window.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  try {
    audioCtx = new Ctor();
    return audioCtx;
  } catch {
    return null;
  }
}

export function isSfxMuted(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(SFX_MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSfxMuted(muted: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(SFX_MUTED_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore storage quota or restricted-mode errors.
  }
}

export function toggleSfxMuted(): boolean {
  const next = !isSfxMuted();
  setSfxMuted(next);
  return next;
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffsetSec: number,
  durationSec: number,
  type: OscillatorType,
  peakGain: number,
): void {
  const startAt = ctx.currentTime + startOffsetSec;
  const endAt = startAt + durationSec;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(peakGain, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(startAt);
  oscillator.stop(endAt + 0.01);
}

export function playCorrectSfx(): void {
  if (isSfxMuted()) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  try {
    // Gentle rising wooden chime interval (C5 -> E5)
    playTone(ctx, 523.25, 0, 0.14, 'triangle', 0.08);
    playTone(ctx, 659.25, 0.08, 0.2, 'triangle', 0.09);
  } catch {
    // Ignore Web Audio playback errors on restricted devices.
  }
}

export function playWrongSfx(): void {
  if (isSfxMuted()) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  try {
    // Soft muted descending interval
    playTone(ctx, 260, 0, 0.14, 'sine', 0.08);
    playTone(ctx, 200, 0.1, 0.2, 'sine', 0.07);
  } catch {
    // Ignore Web Audio playback errors on restricted devices.
  }
}

export function playCompleteSfx(): void {
  if (isSfxMuted()) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  try {
    // Short triad celebration (C5 -> E5 -> G5)
    playTone(ctx, 523.25, 0, 0.16, 'triangle', 0.07);
    playTone(ctx, 659.25, 0.09, 0.16, 'triangle', 0.08);
    playTone(ctx, 783.99, 0.18, 0.32, 'triangle', 0.09);
  } catch {
    // Ignore Web Audio playback errors on restricted devices.
  }
}
