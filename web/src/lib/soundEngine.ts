/**
 * Zero-asset Web Audio procedural foley synthesizer for picture-book tactility:
 * - Soft pencil-on-cotton-paper whisper when a new scene starts sketching
 * - Warm wooden pluck pop on 0ms Liu Kanshan roast bubble
 * - Gentle paper rustle on 3D Polaroid card flip / page turn
 * Respects user mute preference cleanly and never throws before gesture unlock.
 */

const MUTE_KEY = "zhihu_parallel_life_muted_v5";

let sharedCtx: AudioContext | null = null;
let mutedState = false;

try {
  mutedState = window.localStorage.getItem(MUTE_KEY) === "1";
} catch {
  mutedState = false;
}

function getCtx(): AudioContext | null {
  if (mutedState || typeof window === "undefined") return null;
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedCtx) {
      sharedCtx = new Ctor();
    }
    if (sharedCtx.state === "suspended") {
      void sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function isSoundMuted(): boolean {
  return mutedState;
}

export function setSoundMuted(next: boolean): void {
  mutedState = next;
  try {
    window.localStorage.setItem(MUTE_KEY, next ? "1" : "0");
  } catch {
    // ignore storage errors
  }
}

export function playPencilSketchSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const dur = 0.28;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((Math.PI * i) / len);
      data[i] = (Math.random() * 2 - 1) * env * 0.035;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1850;
    filter.Q.value = 1.6;

    src.connect(filter);
    filter.connect(ctx.destination);
    src.start();
  } catch {
    // ignore audio policy block
  }
}

export function playKanshanPopSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25]; // C5 -> E5 warm marimba interval
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      gain.gain.setValueAtTime(0.001, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.065, now + idx * 0.055 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.055 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.17);
    });
  } catch {
    // ignore
  }
}

export function playPageFlipSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const dur = 0.14;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = 1 - i / len;
      data[i] = (Math.random() * 2 - 1) * env * 0.028;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1200;
    src.connect(filter);
    filter.connect(ctx.destination);
    src.start();
  } catch {
    // ignore
  }
}
