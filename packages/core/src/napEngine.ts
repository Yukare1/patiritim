import { getBreedById, resolvePetSpecies } from './breeds.js';
import { isPuppyCurrentlySleeping } from './pottyEngine.js';
import type {
  BreedInfo,
  LandsharkLevel,
  NapPrediction,
  PetEvent,
  PetProfile,
  PetSpecies,
} from './types.js';
import { clamp, getAgeInWeeks, interpolateCurve, MINUTE_MS, roundTo } from './utils.js';

/**
 * Reference puppy maximum wake window (minutes) modeling the classic
 * 1-hour-awake / 2-hours-asleep young puppy curve, expanding naturally with age.
 */
const MAX_WAKE_WINDOW_CURVE: ReadonlyArray<readonly [number, number]> = [
  [6, 40],
  [8, 45],
  [10, 55],
  [12, 60],
  [16, 75],
  [20, 95],
  [26, 130],
  [36, 180],
  [52, 270],
  [78, 330],
];

/**
 * Cats follow polyphasic catnap cycles (shorter active windows interspersed with 60–90m naps).
 */
const CAT_MAX_WAKE_WINDOW_CURVE: ReadonlyArray<readonly [number, number]> = [
  [6, 45],
  [12, 65],
  [20, 95],
  [36, 140],
  [52, 180],
  [104, 200],
];

const SUGGESTED_NAP_CURVE: ReadonlyArray<readonly [number, number]> = [
  [8, 120],
  [12, 120],
  [16, 120],
  [20, 105],
  [26, 90],
  [36, 75],
  [52, 60],
  [78, 45],
];

const CAT_SUGGESTED_NAP_CURVE: ReadonlyArray<readonly [number, number]> = [
  [8, 105],
  [16, 95],
  [26, 85],
  [52, 75],
  [104, 75],
];

const DAILY_SLEEP_HOURS_CURVE: ReadonlyArray<readonly [number, number]> = [
  [8, 19.5],
  [12, 18.5],
  [16, 17.5],
  [20, 16.5],
  [26, 15.0],
  [36, 14.0],
  [52, 13.5],
  [78, 13.0],
];

const CAT_DAILY_SLEEP_HOURS_CURVE: ReadonlyArray<readonly [number, number]> = [
  [8, 19.5],
  [16, 18.0],
  [26, 16.5],
  [52, 15.5],
  [520, 17.0],
];

export function getMaxWakeWindowMinutes(ageInWeeks: number, breed: BreedInfo): number {
  const curve = breed.species === 'cat' ? CAT_MAX_WAKE_WINDOW_CURVE : MAX_WAKE_WINDOW_CURVE;
  const base = interpolateCurve(curve, ageInWeeks);
  return Math.max(35, Math.round(base * breed.wakeWindowMultiplier));
}

export function getSuggestedNapMinutes(
  ageInWeeks: number,
  species: PetSpecies = 'dog',
): number {
  const curve = species === 'cat' ? CAT_SUGGESTED_NAP_CURVE : SUGGESTED_NAP_CURVE;
  return Math.round(interpolateCurve(curve, ageInWeeks));
}

export function getDailySleepTargetHours(
  ageInWeeks: number,
  species: PetSpecies = 'dog',
): number {
  const curve = species === 'cat' ? CAT_DAILY_SLEEP_HOURS_CURVE : DAILY_SLEEP_HOURS_CURVE;
  return roundTo(interpolateCurve(curve, ageInWeeks), 1);
}

/**
 * Landshark™ / Feline Zoomies Overtiredness & Mandatory Nap Engine.
 * Tracks current wake duration vs age-and-breed wake window for both Dogs & Cats.
 */
export function predictNapAndLandshark(
  profile: PetProfile,
  events: ReadonlyArray<PetEvent>,
  now: number = Date.now(),
): NapPrediction {
  const breed = getBreedById(profile.breedId);
  const species = resolvePetSpecies(profile);
  const ageInWeeks = profile.ageInWeeks ?? getAgeInWeeks(profile.birthDateIso, now);

  const maxWakeWindowMinutes = getMaxWakeWindowMinutes(ageInWeeks, breed);
  const suggestedNapMinutes = getSuggestedNapMinutes(ageInWeeks, species);
  const dailySleepTargetHours = getDailySleepTargetHours(ageInWeeks, species);

  const pastEvents = events
    .filter((ev) => ev.timestamp <= now)
    .sort((a, b) => a.timestamp - b.timestamp);

  const isSleeping = isPuppyCurrentlySleeping(pastEvents, now);

  if (isSleeping) {
    let latestNapStart = now;
    for (let i = pastEvents.length - 1; i >= 0; i--) {
      if (pastEvents[i].type === 'nap_start') {
        latestNapStart = pastEvents[i].timestamp;
        break;
      }
    }
    const sleepMinutes = Math.max(0, Math.round((now - latestNapStart) / MINUTE_MS));
    const suggestedWakeAt = latestNapStart + suggestedNapMinutes * MINUTE_MS;

    return {
      species,
      awakeMinutes: 0,
      sleepMinutes,
      maxWakeWindowMinutes,
      minutesUntilNap: suggestedNapMinutes,
      wakeRatio: 0,
      landsharkLevel: 'angel',
      suggestedNapMinutes,
      suggestedWakeAt,
      nextNapAt: null,
      isSleeping: true,
      dailySleepTargetHours,
    };
  }

  // Pet is awake: determine when they woke up
  let wokeAt: number | null = null;
  for (let i = pastEvents.length - 1; i >= 0; i--) {
    const ev = pastEvents[i];
    if (ev.type === 'nap_end') {
      wokeAt = ev.timestamp;
      break;
    }
  }

  // Fallback if no nap_end logged yet: check earliest recent event within 6 hours
  if (wokeAt === null && pastEvents.length > 0) {
    const recentWindowStart = now - 360 * MINUTE_MS;
    const recentFirst = pastEvents.find((ev) => ev.timestamp >= recentWindowStart);
    if (recentFirst) {
      wokeAt = recentFirst.timestamp;
    }
  }

  const awakeMinutes =
    wokeAt !== null ? Math.max(0, Math.round((now - wokeAt) / MINUTE_MS)) : 0;

  const wakeRatio = roundTo(awakeMinutes / Math.max(1, maxWakeWindowMinutes), 2);
  const minutesUntilNap = maxWakeWindowMinutes - awakeMinutes;
  const nextNapAt = now + minutesUntilNap * MINUTE_MS;

  let landsharkLevel: LandsharkLevel;
  if (wakeRatio < 0.6) {
    landsharkLevel = 'angel';
  } else if (wakeRatio < 0.85) {
    landsharkLevel = 'wiggly';
  } else if (wakeRatio < 1.05) {
    landsharkLevel = 'nippy';
  } else {
    landsharkLevel = 'full_landshark';
  }

  return {
    species,
    awakeMinutes,
    sleepMinutes: 0,
    maxWakeWindowMinutes,
    minutesUntilNap,
    wakeRatio: clamp(wakeRatio, 0, 3),
    landsharkLevel,
    suggestedNapMinutes,
    suggestedWakeAt: null,
    nextNapAt,
    isSleeping: false,
    dailySleepTargetHours,
  };
}
