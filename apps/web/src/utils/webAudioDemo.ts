/**
 * Zero-dependency Web Audio API synthesizer for interactive audio demos on the web portal:
 * 1) Crisp positive-reinforcement Training Clicker (short double transient snap)
 * 2) Warm Potty Doorbell Chime (two-tone brass harmonic bell)
 */

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtor();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

export function playDemoClicker(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const triggerSnap = (offsetSec: number, freq: number, peak: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + offsetSec);
    osc.frequency.exponentialRampToValueAtTime(220, now + offsetSec + 0.024);

    gain.gain.setValueAtTime(0.001, now + offsetSec);
    gain.gain.linearRampToValueAtTime(peak, now + offsetSec + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offsetSec + 0.028);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offsetSec);
    osc.stop(now + offsetSec + 0.03);
  };

  triggerSnap(0, 2600, 0.35);
  triggerSnap(0.032, 3100, 0.42);
}

export function playDemoPottyBell(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [
    { start: 0, freq: 783.99, duration: 0.48 }, // G5
    { start: 0.16, freq: 1046.5, duration: 0.65 }, // C6
  ];

  for (const note of notes) {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(note.freq, now + note.start);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(note.freq * 2, now + note.start);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.08, now + note.start);

    gain.gain.setValueAtTime(0.001, now + note.start);
    gain.gain.linearRampToValueAtTime(0.22, now + note.start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + note.start + note.duration);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + note.start);
    overtone.start(now + note.start);
    osc.stop(now + note.start + note.duration + 0.02);
    overtone.stop(now + note.start + note.duration + 0.02);
  }
}
