import { getBreedById, resolvePetSpecies } from './breeds.js';
import type {
  BreedInfo,
  CalibrationResult,
  EventType,
  PetEvent,
  PetProfile,
  PottyPrediction,
  PottyState,
  TriggerReason,
} from './types.js';
import {
  clamp,
  getAgeInWeeks,
  getMinutesOfDay,
  HOUR_MS,
  interpolateCurve,
  MINUTE_MS,
  roundTo,
} from './utils.js';

const PEE_EVENT_TYPES: ReadonlySet<EventType> = new Set([
  'pee_outdoor',
  'pee_indoor',
  'accident',
]);

const ACCIDENT_PEE_TYPES: ReadonlySet<EventType> = new Set([
  'pee_indoor',
  'accident',
]);

const POOP_EVENT_TYPES: ReadonlySet<EventType> = new Set([
  'poop_outdoor',
  'poop_indoor',
  'poop_soft',
]);

const AWAKE_BREAKING_EVENTS: ReadonlySet<EventType> = new Set([
  'nap_end',
  'pee_outdoor',
  'pee_indoor',
  'poop_outdoor',
  'poop_indoor',
  'poop_soft',
  'water',
  'meal',
  'treat',
  'play_start',
  'play_end',
  'play_session',
  'walk',
  'walk_start',
  'walk_end',
  'litter_visit',
  'litter_clean',
  'grooming',
  'medication',
  'accident',
]);

const CAT_LITTER_VISIT_TYPES: ReadonlySet<EventType> = new Set([
  'litter_visit',
  'pee_indoor',
  'poop_indoor',
  'pee_outdoor',
  'poop_outdoor',
  'poop_soft',
]);

/**
 * Daytime awake baseline bladder hold (minutes) for a reference medium dog (multiplier = 1.0).
 * Awake puppies urinate much more frequently than their overnight crate hold.
 */
const DAYTIME_PEE_CURVE: ReadonlyArray<readonly [number, number]> = [
  [6, 35],
  [8, 45],
  [10, 55],
  [12, 70],
  [16, 100],
  [20, 140],
  [26, 195],
  [36, 255],
  [52, 330],
  [78, 390],
  [104, 420],
];

/**
 * Overnight / sleep circadian bladder stretch (minutes) for a reference medium dog (multiplier = 1.0).
 */
const OVERNIGHT_PEE_CURVE: ReadonlyArray<readonly [number, number]> = [
  [6, 120],
  [8, 150],
  [10, 195],
  [12, 240],
  [16, 330],
  [20, 420],
  [26, 480],
  [36, 540],
  [52, 570],
  [104, 600],
];

/**
 * Baseline poop interval (minutes) by age in weeks.
 */
const POOP_INTERVAL_CURVE: ReadonlyArray<readonly [number, number]> = [
  [8, 210],
  [12, 240],
  [16, 270],
  [20, 330],
  [26, 390],
  [36, 480],
  [52, 600],
  [104, 660],
];

export const CALIBRATION_MIN_MULTIPLIER = 0.72;
export const CALIBRATION_MAX_MULTIPLIER = 1.35;
const CALIBRATION_MAX_SAMPLES = 12;
const CALIBRATION_EMA_ALPHA = 0.28;

export function getBaseDaytimePeeMinutes(ageInWeeks: number): number {
  return Math.round(interpolateCurve(DAYTIME_PEE_CURVE, ageInWeeks));
}

export function getBaseOvernightPeeMinutes(ageInWeeks: number): number {
  return Math.round(interpolateCurve(OVERNIGHT_PEE_CURVE, ageInWeeks));
}

export function getBasePoopIntervalMinutes(ageInWeeks: number): number {
  return Math.round(interpolateCurve(POOP_INTERVAL_CURVE, ageInWeeks));
}

/**
 * Checks whether a timestamp falls inside the puppy's overnight circadian window
 * (between bedtime and wake time).
 */
export function isWithinOvernightWindow(
  timestampMs: number,
  wakeTimeMinutes = 420,
  bedTimeMinutes = 1320,
): boolean {
  const mod = getMinutesOfDay(timestampMs);
  if (bedTimeMinutes > wakeTimeMinutes) {
    // Standard night wrap, e.g. 22:00 (1320) -> 07:00 (420)
    return mod >= bedTimeMinutes || mod < wakeTimeMinutes;
  }
  // Unusual schedule where bedtime is after midnight, e.g. 01:00 -> 08:00
  return mod >= bedTimeMinutes && mod < wakeTimeMinutes;
}

export function isPuppyCurrentlySleeping(
  sortedEvents: ReadonlyArray<PetEvent>,
  now: number,
): boolean {
  let latestNapStart = -1;
  let latestAwakeSignal = -1;

  for (const ev of sortedEvents) {
    if (ev.timestamp > now) continue;
    if (ev.type === 'nap_start' && ev.timestamp > latestNapStart) {
      latestNapStart = ev.timestamp;
    } else if (AWAKE_BREAKING_EVENTS.has(ev.type) && ev.timestamp > latestAwakeSignal) {
      latestAwakeSignal = ev.timestamp;
    }
  }

  if (latestNapStart < 0) return false;
  if (latestAwakeSignal >= latestNapStart) return false;

  // Guard against forgotten nap timers older than 12 hours
  const elapsedMinutes = (now - latestNapStart) / MINUTE_MS;
  return elapsedMinutes <= 720;
}

/**
 * Zero-API Exponential Moving Average (EMA) personal bladder calibration.
 * Inspects the puppy's last 12 valid logged pee/accident intervals to learn
 * whether THIS specific puppy holds shorter or longer than breed baseline.
 */
export function computeCalibratedMultiplier(
  events: ReadonlyArray<PetEvent>,
  breed: BreedInfo,
  ageInWeeks: number,
  options?: { wakeTimeMinutes?: number; bedTimeMinutes?: number },
): CalibrationResult {
  const wakeTimeMinutes = options?.wakeTimeMinutes ?? 420;
  const bedTimeMinutes = options?.bedTimeMinutes ?? 1320;

  const peeEvents = events
    .filter((ev) => PEE_EVENT_TYPES.has(ev.type))
    .sort((a, b) => a.timestamp - b.timestamp);

  if (peeEvents.length < 2) {
    return {
      calibratedMultiplier: 1.0,
      sampleCount: 0,
      confidencePercent: 58,
      averageObservedMinutes: null,
    };
  }

  const baseDay = getBaseDaytimePeeMinutes(ageInWeeks) * breed.bladderMultiplier;
  const baseNight = getBaseOvernightPeeMinutes(ageInWeeks) * breed.bladderMultiplier;

  interface IntervalSample {
    observedMinutes: number;
    ratio: number;
  }

  const samples: IntervalSample[] = [];
  for (let i = 1; i < peeEvents.length; i++) {
    const prev = peeEvents[i - 1];
    const curr = peeEvents[i];
    const diffMinutes = (curr.timestamp - prev.timestamp) / MINUTE_MS;

    // Ignore accidental double-taps (< 8 min) and multi-day gaps (> 1.8x overnight baseline)
    if (diffMinutes < 8 || diffMinutes > Math.max(720, baseNight * 1.8)) {
      continue;
    }

    const overnightSpan =
      isWithinOvernightWindow(prev.timestamp, wakeTimeMinutes, bedTimeMinutes) ||
      isWithinOvernightWindow(curr.timestamp, wakeTimeMinutes, bedTimeMinutes);
    const expected = overnightSpan ? baseNight : baseDay;

    // If the interval ended in an indoor accident, bias safe hold downward by 15%
    const effectiveObserved = ACCIDENT_PEE_TYPES.has(curr.type)
      ? diffMinutes * 0.85
      : diffMinutes;

    const rawRatio = effectiveObserved / Math.max(20, expected);
    const clampedRatio = clamp(rawRatio, 0.55, 1.55);

    samples.push({
      observedMinutes: diffMinutes,
      ratio: clampedRatio,
    });
  }

  const recentSamples = samples.slice(-CALIBRATION_MAX_SAMPLES);
  if (recentSamples.length === 0) {
    return {
      calibratedMultiplier: 1.0,
      sampleCount: 0,
      confidencePercent: 58,
      averageObservedMinutes: null,
    };
  }

  let ema = 1.0;
  let totalObserved = 0;
  for (const sample of recentSamples) {
    ema = CALIBRATION_EMA_ALPHA * sample.ratio + (1 - CALIBRATION_EMA_ALPHA) * ema;
    totalObserved += sample.observedMinutes;
  }

  // Smooth shrinkage toward 1.0 when fewer than 4 samples exist
  const weight = Math.min(1, recentSamples.length / 4);
  const blended = 1.0 + (ema - 1.0) * weight;
  const calibratedMultiplier = roundTo(
    clamp(blended, CALIBRATION_MIN_MULTIPLIER, CALIBRATION_MAX_MULTIPLIER),
    2,
  );

  // Confidence scales from 64% (1 sample) up to 96% (12 samples)
  const confidencePercent = Math.round(
    clamp(58 + (recentSamples.length / CALIBRATION_MAX_SAMPLES) * 38, 58, 96),
  );

  return {
    calibratedMultiplier,
    sampleCount: recentSamples.length,
    confidencePercent,
    averageObservedMinutes: roundTo(totalObserved / recentSamples.length, 1),
  };
}

function getPostWaterWindowMinutes(breed: BreedInfo, ageInWeeks: number): number {
  if (breed.sizeClass === 'toy' || ageInWeeks <= 12) return 15;
  if (breed.sizeClass === 'small' || ageInWeeks <= 16) return 16;
  if (breed.sizeClass === 'medium') return 18;
  return 20;
}

function getPostMealPoopWindowMinutes(ageInWeeks: number): number {
  if (ageInWeeks <= 14) return 15;
  if (ageInWeeks <= 26) return 20;
  return 25;
}

function getPostMealPeeWindowMinutes(breed: BreedInfo, ageInWeeks: number): number {
  if (breed.sizeClass === 'toy' || ageInWeeks <= 14) return 18;
  if (breed.sizeClass === 'small' || ageInWeeks <= 24) return 20;
  return 25;
}

/**
 * SweetSpot™ Deterministic Potty, Poop & Cat Litter Prediction Engine.
 * Zero external API calls — runs instantaneously locally from profile + event history.
 */
export function predictPottyWindow(
  profile: PetProfile,
  events: ReadonlyArray<PetEvent>,
  now: number = Date.now(),
): PottyPrediction {
  const breed = getBreedById(profile.breedId);
  const species = resolvePetSpecies(profile);
  const ageInWeeks = profile.ageInWeeks ?? getAgeInWeeks(profile.birthDateIso, now);
  const wakeTimeMinutes = profile.wakeTimeMinutes ?? 420;
  const bedTimeMinutes = profile.bedTimeMinutes ?? 1320;

  const pastEvents = events
    .filter((ev) => ev.timestamp <= now)
    .sort((a, b) => a.timestamp - b.timestamp);

  const isOvernightWindow = isWithinOvernightWindow(now, wakeTimeMinutes, bedTimeMinutes);
  const isSleeping = isPuppyCurrentlySleeping(pastEvents, now);

  // Cat Litter Box Freshness & Visit Engine
  if (species === 'cat') {
    let lastLitterCleanAt: number | null = null;
    for (let i = pastEvents.length - 1; i >= 0; i--) {
      if (pastEvents[i].type === 'litter_clean') {
        lastLitterCleanAt = pastEvents[i].timestamp;
        break;
      }
    }

    const visitAnchor = lastLitterCleanAt ?? now - 24 * HOUR_MS;
    const litterVisitsSinceClean = pastEvents.filter(
      (ev) => ev.timestamp > visitAnchor && CAT_LITTER_VISIT_TYPES.has(ev.type),
    ).length;

    const hoursSinceLitterClean =
      lastLitterCleanAt !== null
        ? Math.max(0, roundTo((now - lastLitterCleanAt) / HOUR_MS, 1))
        : null;

    const litterFreshnessPercent =
      hoursSinceLitterClean !== null
        ? Math.round(clamp(100 - hoursSinceLitterClean * 3.8 - litterVisitsSinceClean * 14, 0, 100))
        : Math.round(clamp(75 - litterVisitsSinceClean * 16, 15, 75));

    const needsLitterScoop =
      litterFreshnessPercent <= 45 ||
      (hoursSinceLitterClean !== null && hoursSinceLitterClean >= 14) ||
      litterVisitsSinceClean >= 3;

    const scoopIntervalMinutes = 720; // 12-hour optimal scoop rhythm (2x/day)
    const nextScoopAt =
      lastLitterCleanAt !== null
        ? lastLitterCleanAt + scoopIntervalMinutes * MINUTE_MS - litterVisitsSinceClean * 90 * MINUTE_MS
        : now + (needsLitterScoop ? 0 : 120 * MINUTE_MS);

    const secondsUntilPee = Math.round((nextScoopAt - now) / 1000);
    const minutesUntilPee = Math.round((nextScoopAt - now) / MINUTE_MS);
    const riskPercent = Math.round(clamp(100 - litterFreshnessPercent, 0, 100));

    let state: PottyState;
    let activeTriggerReason: TriggerReason = 'baseline_timer';
    if (litterFreshnessPercent <= 20 || minutesUntilPee <= 0) {
      state = 'code_red';
      activeTriggerReason = 'litter_overdue';
    } else if (needsLitterScoop) {
      state = 'golden';
      activeTriggerReason = 'litter_overdue';
    } else if (litterFreshnessPercent <= 70) {
      state = 'warmup';
    } else {
      state = 'calm';
    }

    return {
      species: 'cat',
      nextPeeAt: nextScoopAt,
      minutesUntilPee,
      secondsUntilPee,
      nextPoopAt: nextScoopAt,
      minutesUntilPoop: minutesUntilPee,
      baselineIntervalMinutes: scoopIntervalMinutes,
      effectiveIntervalMinutes: scoopIntervalMinutes,
      riskPercent,
      state,
      activeTriggerReason,
      triggerAgeMinutes:
        hoursSinceLitterClean !== null ? Math.round(hoursSinceLitterClean * 60) : null,
      confidencePercent: lastLitterCleanAt !== null ? 92 : 70,
      calibratedMultiplier: 1.0,
      calibrationSampleCount: litterVisitsSinceClean,
      isOvernightWindow,
      isSleeping,
      litterFreshnessPercent,
      hoursSinceLitterClean,
      litterVisitsSinceClean,
      needsLitterScoop,
    };
  }

  const calibration = computeCalibratedMultiplier(pastEvents, breed, ageInWeeks, {
    wakeTimeMinutes,
    bedTimeMinutes,
  });

  const rawBaseMinutes =
    isOvernightWindow || isSleeping
      ? getBaseOvernightPeeMinutes(ageInWeeks)
      : getBaseDaytimePeeMinutes(ageInWeeks);

  const baselineIntervalMinutes = Math.round(rawBaseMinutes * breed.bladderMultiplier);
  const effectiveIntervalMinutes = Math.max(
    25,
    Math.round(baselineIntervalMinutes * calibration.calibratedMultiplier),
  );

  // Find latest pee & poop events
  let lastPeeEvent: PetEvent | null = null;
  let lastPoopEvent: PetEvent | null = null;
  for (let i = pastEvents.length - 1; i >= 0; i--) {
    const ev = pastEvents[i];
    if (!lastPeeEvent && PEE_EVENT_TYPES.has(ev.type)) {
      lastPeeEvent = ev;
    }
    if (!lastPoopEvent && POOP_EVENT_TYPES.has(ev.type)) {
      lastPoopEvent = ev;
    }
    if (lastPeeEvent && lastPoopEvent) break;
  }

  const lastPeeAt = lastPeeEvent ? lastPeeEvent.timestamp : now;
  const lastPoopAt = lastPoopEvent ? lastPoopEvent.timestamp : now;

  // Baseline pee target
  let nextPeeAt = lastPeeAt + effectiveIntervalMinutes * MINUTE_MS;
  let activeTriggerReason: TriggerReason = lastPeeEvent ? 'baseline_timer' : 'none';
  let triggerAgeMinutes: number | null = null;

  // Evaluate physiological triggers that occurred AFTER the last pee (if awake)
  if (!isSleeping) {
    interface TriggerCandidate {
      targetAt: number;
      reason: TriggerReason;
      eventAt: number;
    }

    const candidates: TriggerCandidate[] = [];

    // Collect latest relevant trigger events since lastPeeAt
    let latestNapEnd: PetEvent | null = null;
    let latestWater: PetEvent | null = null;
    let latestMeal: PetEvent | null = null;
    let latestPlayEnd: PetEvent | null = null;

    for (let i = pastEvents.length - 1; i >= 0; i--) {
      const ev = pastEvents[i];
      if (lastPeeEvent && ev.timestamp <= lastPeeEvent.timestamp) break;

      if (!latestNapEnd && ev.type === 'nap_end') latestNapEnd = ev;
      if (!latestWater && ev.type === 'water') latestWater = ev;
      if (!latestMeal && ev.type === 'meal') latestMeal = ev;
      if (!latestPlayEnd && (ev.type === 'play_end' || ev.type === 'play_session')) {
        latestPlayEnd = ev;
      }
    }

    // 1. Woke up from nap -> IMMEDIATE 5-minute Golden Window!
    if (latestNapEnd && now - latestNapEnd.timestamp <= 45 * MINUTE_MS) {
      candidates.push({
        targetAt: latestNapEnd.timestamp + 5 * MINUTE_MS,
        reason: 'woke_from_nap',
        eventAt: latestNapEnd.timestamp,
      });
    }

    // 2. Finished play session -> pulls next pee forward to 10 min post-play
    if (latestPlayEnd && now - latestPlayEnd.timestamp <= 45 * MINUTE_MS) {
      candidates.push({
        targetAt: latestPlayEnd.timestamp + 10 * MINUTE_MS,
        reason: 'finished_play',
        eventAt: latestPlayEnd.timestamp,
      });
    }

    // 3. Drank water -> pulls next pee forward to 15-20 min post-drink
    if (latestWater && now - latestWater.timestamp <= 60 * MINUTE_MS) {
      const waterWindowMin = getPostWaterWindowMinutes(breed, ageInWeeks);
      candidates.push({
        targetAt: latestWater.timestamp + waterWindowMin * MINUTE_MS,
        reason: 'drank_water',
        eventAt: latestWater.timestamp,
      });
    }

    // 4. Ate meal -> pulls next pee forward to 18-25 min post-meal
    if (latestMeal && now - latestMeal.timestamp <= 75 * MINUTE_MS) {
      const mealPeeWindowMin = getPostMealPeeWindowMinutes(breed, ageInWeeks);
      candidates.push({
        targetAt: latestMeal.timestamp + mealPeeWindowMin * MINUTE_MS,
        reason: 'ate_meal',
        eventAt: latestMeal.timestamp,
      });
    }

    for (const candidate of candidates) {
      if (candidate.targetAt < nextPeeAt) {
        nextPeeAt = candidate.targetAt;
        activeTriggerReason = candidate.reason;
        triggerAgeMinutes = Math.max(0, Math.round((now - candidate.eventAt) / MINUTE_MS));
      }
    }
  }

  // Next poop calculation (gastrocolic reflex after meals + baseline)
  const basePoopIntervalMinutes = Math.round(
    getBasePoopIntervalMinutes(ageInWeeks) * clamp(breed.bladderMultiplier, 0.85, 1.15),
  );
  let nextPoopAt = lastPoopAt + basePoopIntervalMinutes * MINUTE_MS;

  if (!isSleeping) {
    let latestMealAfterPoop: PetEvent | null = null;
    let latestWakeAfterPoop: PetEvent | null = null;
    for (let i = pastEvents.length - 1; i >= 0; i--) {
      const ev = pastEvents[i];
      if (lastPoopEvent && ev.timestamp <= lastPoopEvent.timestamp) break;
      if (!latestMealAfterPoop && ev.type === 'meal') latestMealAfterPoop = ev;
      if (!latestWakeAfterPoop && ev.type === 'nap_end') latestWakeAfterPoop = ev;
    }

    if (latestMealAfterPoop && now - latestMealAfterPoop.timestamp <= 90 * MINUTE_MS) {
      const mealPoopTarget =
        latestMealAfterPoop.timestamp + getPostMealPoopWindowMinutes(ageInWeeks) * MINUTE_MS;
      if (mealPoopTarget < nextPoopAt) {
        nextPoopAt = mealPoopTarget;
      }
    }

    if (latestWakeAfterPoop && now - latestWakeAfterPoop.timestamp <= 45 * MINUTE_MS) {
      const wakePoopTarget = latestWakeAfterPoop.timestamp + 15 * MINUTE_MS;
      if (wakePoopTarget < nextPoopAt) {
        nextPoopAt = wakePoopTarget;
      }
    }
  }

  const secondsUntilPee = Math.round((nextPeeAt - now) / 1000);
  const minutesUntilPee = Math.round((nextPeeAt - now) / MINUTE_MS);
  const minutesUntilPoop = Math.round((nextPoopAt - now) / MINUTE_MS);

  // Determine riskPercent (0..100) and state ('calm' | 'warmup' | 'golden' | 'code_red')
  const elapsedSinceAnchor = Math.max(0, (now - lastPeeAt) / MINUTE_MS);
  const totalWindowSpan = Math.max(5, (nextPeeAt - lastPeeAt) / MINUTE_MS);
  const progress = clamp(elapsedSinceAnchor / totalWindowSpan, 0, 1.4);

  let state: PottyState;
  let riskPercent: number;

  if (minutesUntilPee <= 0) {
    state = 'code_red';
    const overduePenalty = Math.min(8, Math.abs(minutesUntilPee) * 0.8);
    riskPercent = Math.round(clamp(92 + overduePenalty, 92, 100));
    if (activeTriggerReason === 'baseline_timer' || activeTriggerReason === 'none') {
      activeTriggerReason = 'overdue';
    }
  } else if (activeTriggerReason === 'woke_from_nap' && minutesUntilPee <= 5) {
    state = 'golden';
    riskPercent = Math.round(clamp(82 + (5 - minutesUntilPee) * 2, 82, 91));
  } else if (minutesUntilPee <= 10 || progress >= 0.85) {
    state = 'golden';
    const ratio = clamp(1 - minutesUntilPee / 10, 0, 1);
    riskPercent = Math.round(clamp(75 + ratio * 16, 75, 91));
  } else if (minutesUntilPee <= 25 || progress >= 0.62) {
    state = 'warmup';
    const timeSignal = clamp((25 - minutesUntilPee) / 15, 0, 1);
    const progSignal = clamp((progress - 0.62) / 0.23, 0, 1);
    riskPercent = Math.round(clamp(42 + Math.max(timeSignal, progSignal) * 32, 42, 74));
  } else {
    state = 'calm';
    riskPercent = Math.round(clamp(8 + progress * 52, 5, 41));
  }

  // Sleeping puppies have muted surface urgency until close to wake threshold
  if (isSleeping && minutesUntilPee > 15) {
    state = 'calm';
    riskPercent = Math.min(riskPercent, 30);
  }

  // Boost confidence slightly when a known physiological trigger is active
  const triggerBoost =
    activeTriggerReason === 'woke_from_nap' ||
    activeTriggerReason === 'drank_water' ||
    activeTriggerReason === 'ate_meal' ||
    activeTriggerReason === 'finished_play'
      ? 6
      : 0;
  const confidencePercent = Math.min(98, calibration.confidencePercent + triggerBoost);

  return {
    species: 'dog',
    nextPeeAt,
    minutesUntilPee,
    secondsUntilPee,
    nextPoopAt,
    minutesUntilPoop,
    baselineIntervalMinutes,
    effectiveIntervalMinutes,
    riskPercent,
    state,
    activeTriggerReason,
    triggerAgeMinutes,
    confidencePercent,
    calibratedMultiplier: calibration.calibratedMultiplier,
    calibrationSampleCount: calibration.sampleCount,
    isOvernightWindow,
    isSleeping,
    litterFreshnessPercent: Math.round(clamp(100 - riskPercent, 0, 100)),
    hoursSinceLitterClean: null,
    litterVisitsSinceClean: 0,
    needsLitterScoop: false,
  };
}
