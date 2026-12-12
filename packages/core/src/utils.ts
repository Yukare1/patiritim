import type { Locale } from './types.js';

export const MINUTE_MS = 60_000;
export const HOUR_MS = 3_600_000;
export const DAY_MS = 86_400_000;
export const WEEK_MS = 7 * DAY_MS;

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, decimals = 1): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Linear interpolation across sorted (x, y) control points.
 */
export function interpolateCurve(
  points: ReadonlyArray<readonly [number, number]>,
  x: number,
): number {
  if (points.length === 0) return 0;
  if (x <= points[0][0]) return points[0][1];
  const last = points[points.length - 1];
  if (x >= last[0]) return last[1];

  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (x >= x0 && x <= x1) {
      const span = x1 - x0;
      if (span <= 0) return y0;
      const ratio = (x - x0) / span;
      return y0 + (y1 - y0) * ratio;
    }
  }
  return last[1];
}

/**
 * Calculates puppy age in weeks (minimum 6, supports up to senior 780+ weeks).
 */
export function getAgeInWeeks(birthDateIso: string, now: number = Date.now()): number {
  const parsed = Date.parse(birthDateIso);
  if (Number.isNaN(parsed)) {
    return 12;
  }
  const diffMs = Math.max(0, now - parsed);
  const weeks = diffMs / WEEK_MS;
  return Math.max(6, Math.round(weeks * 10) / 10);
}

/**
 * Adds days to an ISO YYYY-MM-DD date string and returns YYYY-MM-DD.
 */
export function addDaysToIso(dateIso: string, days: number): string {
  const baseMs = Date.parse(dateIso);
  const safeBase = Number.isNaN(baseMs) ? Date.now() : baseMs;
  const target = new Date(safeBase + Math.round(days) * DAY_MS);
  return toIsoDate(target.getTime());
}

export function toIsoDate(timestampMs: number): string {
  const d = new Date(timestampMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMinutesOfDay(timestampMs: number): number {
  const d = new Date(timestampMs);
  return d.getHours() * 60 + d.getMinutes();
}

export function formatMinutesToTime(
  minutesFromMidnight: number,
  format: '24h' | '12h' = '24h',
): string {
  const normalized = ((Math.round(minutesFromMidnight) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const minStr = String(mins).padStart(2, '0');

  if (format === '24h') {
    return `${String(hours24).padStart(2, '0')}:${minStr}`;
  }

  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minStr} ${period}`;
}

export function formatCountdownSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationMinutes(minutes: number, locale: Locale = 'en'): string {
  const rounded = Math.round(Math.abs(minutes));
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;

  if (locale === 'tr') {
    if (hours === 0) return `${mins} dk`;
    if (mins === 0) return `${hours} sa`;
    return `${hours} sa ${mins} dk`;
  }

  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/**
 * Generates an unambiguous 6-character uppercase Household Pack invite code (e.g., "PAW7K9").
 * If a numeric seed is provided, produces a deterministic code for tests/previews.
 */
export function generateInviteCode(seed?: number): string {
  let state = seed !== undefined ? (seed >>> 0) || 1337 : Math.floor(Math.random() * 0xffffffff);
  let code = '';
  for (let i = 0; i < 6; i++) {
    if (seed !== undefined) {
      // Deterministic LCG step
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      code += INVITE_ALPHABET[state % INVITE_ALPHABET.length];
    } else {
      const idx = Math.floor(Math.random() * INVITE_ALPHABET.length);
      code += INVITE_ALPHABET[idx];
    }
  }
  return code;
}

export function isValidInviteCode(code: string): boolean {
  const cleaned = code.trim().toUpperCase();
  if (cleaned.length !== 6) return false;
  for (let i = 0; i < cleaned.length; i++) {
    if (!INVITE_ALPHABET.includes(cleaned[i])) return false;
  }
  return true;
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}
