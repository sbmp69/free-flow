import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Capacitor } from '@capacitor/core';

// C Major Pentatonic frequencies (C5, D5, E5, G5, A5, C6, D6, E6, G6)
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

let audioCtx: AudioContext | null = null;
let soundEnabled = true;
let hapticsEnabled = true;

export function setFeedbackSettings(sound: boolean, haptics: boolean): void {
  soundEnabled = sound;
  hapticsEnabled = haptics;
}

function getAudioContext(): AudioContext | null {
  if (!soundEnabled || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, volume = 0.12, delay = 0): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playStepSound(stepIndex: number): void {
  const freq = PENTATONIC[stepIndex % PENTATONIC.length];
  playTone(freq, 0.14, 0.09);
}

export function playPairCompleteSound(): void {
  playTone(523.25, 0.25, 0.11, 0);
  playTone(659.25, 0.28, 0.11, 0.045);
  playTone(783.99, 0.35, 0.12, 0.09);
}

export function playWinSound(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  notes.forEach((f, idx) => {
    playTone(f, 0.42, 0.12, idx * 0.075);
  });
}

export async function triggerHaptic(type: 'light' | 'medium'): Promise<void> {
  if (!hapticsEnabled) return;
  if (Capacitor.isNativePlatform()) {
    try {
      await Haptics.impact({
        style: type === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light,
      });
    } catch {
      // Ignore on unsupported devices
    }
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(type === 'medium' ? 18 : 8);
    } catch {
      // Ignore
    }
  }
}
