import { Platform } from 'react-native';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';

export type SoothingSoundKind = 'pink_noise' | 'heartbeat';

// Base64 encoder that works identically in Hermes, JSC, and browsers (no Node Buffer required)
const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64_CHARS[(triplet >> 18) & 63];
    out += BASE64_CHARS[(triplet >> 12) & 63];
    out += i + 1 < bytes.length ? BASE64_CHARS[(triplet >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? BASE64_CHARS[triplet & 63] : '=';
  }
  return out;
}

/**
 * Pure TypeScript 16-bit mono PCM WAV synthesizer for native expo-av playback.
 * Zero external audio files required, 100% offline!
 */
function buildWavDataUri(samples: Float32Array, sampleRate: number = 22050): string {
  const numSamples = samples.length;
  const dataByteLength = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return `data:audio/wav;base64,${bytesToBase64(new Uint8Array(buffer))}`;
}

function synthesizeClickerSamples(sampleRate: number = 22050): Float32Array {
  const durationSec = 0.045;
  const len = Math.floor(sampleRate * durationSec);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sampleRate;
    // Two rapid mechanical metal-strip snap transients (press + release 9ms apart)
    const env1 = Math.exp(-t * 360);
    const t2 = Math.max(0, t - 0.009);
    const env2 = t >= 0.009 ? Math.exp(-t2 * 320) * 0.85 : 0;
    const tone =
      Math.sin(2 * Math.PI * 2850 * t) * 0.55 +
      Math.sin(2 * Math.PI * 4350 * t) * 0.35 +
      (Math.random() * 2 - 1) * 0.25;
    out[i] = tone * (env1 + env2) * 0.9;
  }
  return out;
}

function synthesizeDoorbellSamples(sampleRate: number = 22050): Float32Array {
  const durationSec = 0.85;
  const len = Math.floor(sampleRate * durationSec);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sampleRate;
    // First chime: E5 (659.25 Hz) + harmonic E6 (1318.5 Hz)
    const env1 = Math.exp(-t * 5.2);
    const note1 = (Math.sin(2 * Math.PI * 659.25 * t) * 0.65 + Math.sin(2 * Math.PI * 1318.5 * t) * 0.25) * env1;

    // Second chime at 0.22s: C#5/B5 warm interval (987.77 Hz + 1975.5 Hz)
    let note2 = 0;
    if (t >= 0.22) {
      const t2 = t - 0.22;
      const env2 = Math.exp(-t2 * 4.5);
      note2 = (Math.sin(2 * Math.PI * 987.77 * t2) * 0.65 + Math.sin(2 * Math.PI * 1975.5 * t2) * 0.22) * env2;
    }
    out[i] = (note1 + note2) * 0.72;
  }
  return out;
}

function synthesizePinkNoiseLoop(sampleRate: number = 22050, seconds: number = 3): Float32Array {
  const len = Math.floor(sampleRate * seconds);
  const out = new Float32Array(len);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
    b6 = white * 0.115926;
    out[i] = pink;
  }
  // Crossfade seam so looping is completely clickless
  const fade = Math.min(800, Math.floor(len * 0.05));
  for (let i = 0; i < fade; i++) {
    const w = i / fade;
    out[i] = out[i] * w + out[len - fade + i] * (1 - w);
  }
  return out;
}

function synthesizeHeartbeatLoop(sampleRate: number = 22050): Float32Array {
  // 68 BPM => 0.882s per beat cycle
  const cycleSec = 0.882;
  const len = Math.floor(sampleRate * cycleSec);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sampleRate;
    // "Lub" pulse at t = 0.05s
    const d1 = t - 0.08;
    const lub = d1 > 0 && d1 < 0.14 ? Math.sin(Math.PI * (d1 / 0.14)) * Math.sin(2 * Math.PI * 58 * d1) * 0.85 : 0;
    // "Dub" pulse at t = 0.28s
    const d2 = t - 0.29;
    const dub = d2 > 0 && d2 < 0.12 ? Math.sin(Math.PI * (d2 / 0.12)) * Math.sin(2 * Math.PI * 46 * d2) * 0.65 : 0;
    out[i] = (lub + dub) * 0.85;
  }
  return out;
}

class PawPulseAudioEngine {
  private webCtx: AudioContext | null = null;
  private webLoopSource: AudioBufferSourceNode | null = null;
  private webLoopGain: GainNode | null = null;
  private nativeLoopSound: Audio.Sound | null = null;
  private nativeReady = false;
  private cachedUris: Partial<Record<'clicker' | 'bell' | 'pink_noise' | 'heartbeat', string>> = {};

  private getWebAudioContext(): AudioContext | null {
    if (Platform.OS !== 'web') return null;
    if (typeof window === 'undefined') return null;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    if (!this.webCtx) {
      this.webCtx = new AudioCtor();
    }
    if (this.webCtx.state === 'suspended') {
      void this.webCtx.resume();
    }
    return this.webCtx;
  }

  private async ensureNativeAudioMode(): Promise<void> {
    if (Platform.OS === 'web' || this.nativeReady) return;
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
      this.nativeReady = true;
    } catch {
      // Safe fallback
    }
  }

  private getOrBuildUri(kind: 'clicker' | 'bell' | 'pink_noise' | 'heartbeat'): string {
    if (this.cachedUris[kind]) return this.cachedUris[kind]!;
    let samples: Float32Array;
    if (kind === 'clicker') samples = synthesizeClickerSamples();
    else if (kind === 'bell') samples = synthesizeDoorbellSamples();
    else if (kind === 'pink_noise') samples = synthesizePinkNoiseLoop();
    else samples = synthesizeHeartbeatLoop();
    const uri = buildWavDataUri(samples);
    this.cachedUris[kind] = uri;
    return uri;
  }

  async playClicker(): Promise<void> {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    }

    const ctx = this.getWebAudioContext();
    if (ctx) {
      const samples = synthesizeClickerSamples(ctx.sampleRate);
      const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
      buffer.getChannelData(0).set(samples);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start();
      return;
    }

    try {
      await this.ensureNativeAudioMode();
      const { sound } = await Audio.Sound.createAsync(
        { uri: this.getOrBuildUri('clicker') },
        { shouldPlay: true, volume: 1.0 },
      );
      sound.setOnPlaybackStatusUpdate((status) => {
        if ('didJustFinish' in status && status.didJustFinish) {
          void sound.unloadAsync();
        }
      });
    } catch {
      // Silent safe fallback
    }
  }

  async playPottyBell(): Promise<void> {
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }

    const ctx = this.getWebAudioContext();
    if (ctx) {
      const samples = synthesizeDoorbellSamples(ctx.sampleRate);
      const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
      buffer.getChannelData(0).set(samples);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start();
      return;
    }

    try {
      await this.ensureNativeAudioMode();
      const { sound } = await Audio.Sound.createAsync(
        { uri: this.getOrBuildUri('bell') },
        { shouldPlay: true, volume: 0.95 },
      );
      sound.setOnPlaybackStatusUpdate((status) => {
        if ('didJustFinish' in status && status.didJustFinish) {
          void sound.unloadAsync();
        }
      });
    } catch {
      // Silent safe fallback
    }
  }

  async startSoothingLoop(kind: SoothingSoundKind): Promise<void> {
    await this.stopSoothingLoop();

    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync().catch(() => {});
    }

    const ctx = this.getWebAudioContext();
    if (ctx) {
      const samples =
        kind === 'pink_noise'
          ? synthesizePinkNoiseLoop(ctx.sampleRate, 3)
          : synthesizeHeartbeatLoop(ctx.sampleRate);
      const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
      buffer.getChannelData(0).set(samples);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 0.6);

      src.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.webLoopSource = src;
      this.webLoopGain = gain;
      return;
    }

    try {
      await this.ensureNativeAudioMode();
      const { sound } = await Audio.Sound.createAsync(
        { uri: this.getOrBuildUri(kind) },
        { shouldPlay: true, isLooping: true, volume: 0.85 },
      );
      this.nativeLoopSound = sound;
    } catch {
      // Silent safe fallback
    }
  }

  async stopSoothingLoop(): Promise<void> {
    if (this.webLoopSource) {
      try {
        if (this.webLoopGain && this.webCtx) {
          this.webLoopGain.gain.linearRampToValueAtTime(0.001, this.webCtx.currentTime + 0.2);
        }
        this.webLoopSource.stop();
        this.webLoopSource.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.webLoopSource = null;
      this.webLoopGain = null;
    }

    if (this.nativeLoopSound) {
      try {
        await this.nativeLoopSound.stopAsync();
        await this.nativeLoopSound.unloadAsync();
      } catch {
        // Ignore
      }
      this.nativeLoopSound = null;
    }
  }
}

export const soundEngine = new PawPulseAudioEngine();

export async function triggerHaptic(type: 'light' | 'medium' | 'success' | 'warning'): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (type === 'light') await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else if (type === 'medium') await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else if (type === 'success') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (type === 'warning') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch {
    // Graceful no-op on unsupported simulators
  }
}
