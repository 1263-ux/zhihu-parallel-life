/**
 * Procedural Web Audio foley + Plan A Dual-World Split-Screen Soundscape Engine:
 * - Dragging the Fate Divider crossfades in real time between:
 *   - Left Cold-Blue Stay World: gentle rain-on-glass + midnight room tone
 *   - Right Warm-Gold Go World: sunlit autumn breeze + warm paper/wood harmonic shimmer
 * - Crisp foley for page turns, Liu Kanshan pops, and Black Swan alerts.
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

interface DualSoundscapeNodes {
  rainSource: AudioBufferSourceNode;
  rainGain: GainNode;
  breezeSource: AudioBufferSourceNode;
  breezeOscA: OscillatorNode;
  breezeOscB: OscillatorNode;
  breezeGain: GainNode;
}

let activeSoundscape: DualSoundscapeNodes | null = null;

function createNoiseBuffer(ctx: AudioContext, seconds = 2.0): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    // Soft pink-ish smoothed noise
    last = (last + 0.04 * white) / 1.04;
    data[i] = last * 2.4;
  }
  return buf;
}

/**
 * Updates real-time stereo/dual-world audio crossfade while dragging the Fate Divider.
 * `splitRatio` in [0..1]:
 *   - Larger `splitRatio` (> 0.5) => Left Cold-Blue Rain World dominates
 *   - Smaller `splitRatio` (< 0.5) => Right Warm-Gold Breeze & Paper World dominates
 */
export function updateSplitSoundscape(splitRatio: number): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    if (!activeSoundscape) {
      const noiseBuf = createNoiseBuffer(ctx, 2.4);

      // Left World: Rain on night office window
      const rainSource = ctx.createBufferSource();
      rainSource.buffer = noiseBuf;
      rainSource.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = "bandpass";
      rainFilter.frequency.value = 720;
      rainFilter.Q.value = 0.85;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.0001;
      rainSource.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(ctx.destination);
      rainSource.start();

      // Right World: Warm autumn breeze + soft D-major harmonic shimmer
      const breezeSource = ctx.createBufferSource();
      breezeSource.buffer = noiseBuf;
      breezeSource.loop = true;
      const breezeFilter = ctx.createBiquadFilter();
      breezeFilter.type = "bandpass";
      breezeFilter.frequency.value = 1750;
      breezeFilter.Q.value = 1.4;

      const breezeOscA = ctx.createOscillator();
      breezeOscA.type = "sine";
      breezeOscA.frequency.value = 293.66; // D4
      const breezeOscB = ctx.createOscillator();
      breezeOscB.type = "triangle";
      breezeOscB.frequency.value = 440.0; // A4

      const oscSubGain = ctx.createGain();
      oscSubGain.gain.value = 0.16;
      breezeOscA.connect(oscSubGain);
      breezeOscB.connect(oscSubGain);

      const breezeGain = ctx.createGain();
      breezeGain.gain.value = 0.0001;
      breezeSource.connect(breezeFilter);
      breezeFilter.connect(breezeGain);
      oscSubGain.connect(breezeGain);
      breezeGain.connect(ctx.destination);

      breezeSource.start();
      breezeOscA.start();
      breezeOscB.start();

      activeSoundscape = {
        rainSource,
        rainGain,
        breezeSource,
        breezeOscA,
        breezeOscB,
        breezeGain,
      };
    }

    const clamped = Math.max(0.1, Math.min(0.9, splitRatio));
    const stayWeight = Math.pow(clamped, 1.35);
    const goWeight = Math.pow(1 - clamped, 1.35);
    const now = ctx.currentTime;
    activeSoundscape.rainGain.gain.setTargetAtTime(0.055 * stayWeight, now, 0.05);
    activeSoundscape.breezeGain.gain.setTargetAtTime(0.042 * goWeight, now, 0.05);
  } catch {
    // ignore audio policy block
  }
}

export function stopSplitSoundscape(): void {
  if (!activeSoundscape || !sharedCtx) return;
  const nodes = activeSoundscape;
  activeSoundscape = null;
  try {
    const now = sharedCtx.currentTime;
    nodes.rainGain.gain.setTargetAtTime(0.0001, now, 0.08);
    nodes.breezeGain.gain.setTargetAtTime(0.0001, now, 0.08);
    window.setTimeout(() => {
      try {
        nodes.rainSource.stop();
        nodes.breezeSource.stop();
        nodes.breezeOscA.stop();
        nodes.breezeOscB.stop();
      } catch {
        // ignore
      }
    }, 260);
  } catch {
    // ignore
  }
}

export function isSoundMuted(): boolean {
  return mutedState;
}

export function setSoundMuted(next: boolean): void {
  mutedState = next;
  if (next) {
    stopSplitSoundscape();
  }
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
    const dur = 0.26;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((Math.PI * i) / len);
      data[i] = (Math.random() * 2 - 1) * env * 0.032;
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
    // ignore
  }
}

export function playKanshanPopSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      gain.gain.setValueAtTime(0.001, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.055 + 0.015);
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

export function playBlackSwanSound(): void {
  playFateCardDealSound("crisis");
}

export function playFateCardDealSound(
  kind: "crisis" | "windfall" | "echo_letter",
): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    playPageFlipSound();
    const now = ctx.currentTime;
    const notes =
      kind === "windfall"
        ? [587.33, 739.99, 880.0, 1174.66] // D5 - F#5 - A5 - D6 sparkling arpeggio
        : kind === "echo_letter"
          ? [440.0, 659.25, 554.37] // A4 - E5 - C#5 nostalgic music-box fifth
          : [246.94, 220.0, 196.0]; // B3 - A3 - G3 tense dramatic descent

    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === "crisis" ? "triangle" : "sine";
      const start = now + 0.03 + idx * (kind === "windfall" ? 0.065 : 0.095);
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(
        kind === "crisis" ? 0.075 : 0.055,
        start + 0.018,
      );
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch {
    // ignore
  }
}

export function playCardStampSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    // Soft low thud (wax seal stamp) + crisp chime
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = "sine";
    thud.frequency.setValueAtTime(145, now);
    thud.frequency.exponentialRampToValueAtTime(58, now + 0.09);
    thudGain.gain.setValueAtTime(0.11, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.12);

    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = "sine";
    chime.frequency.setValueAtTime(659.25, now + 0.04);
    chimeGain.gain.setValueAtTime(0.001, now + 0.04);
    chimeGain.gain.exponentialRampToValueAtTime(0.048, now + 0.055);
    chimeGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
    chime.connect(chimeGain);
    chimeGain.connect(ctx.destination);
    chime.start(now + 0.04);
    chime.stop(now + 0.24);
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
