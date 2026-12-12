import { describe, expect, it } from 'vitest';
import {
  CALIBRATION_MAX_MULTIPLIER,
  CALIBRATION_MIN_MULTIPLIER,
  computeCalibratedMultiplier,
  getBreedById,
  MINUTE_MS,
  predictPottyWindow,
} from '../src/index.js';
import type { PuppyEvent, PuppyProfile } from '../src/index.js';

const NOON_TS = new Date('2026-05-10T12:00:00').getTime();
const LATE_NIGHT_TS = new Date('2026-05-10T23:30:00').getTime();

function makeProfile(overrides: Partial<PuppyProfile> = {}): PuppyProfile {
  return {
    id: 'pup_1',
    name: 'Milo',
    breedId: 'golden_retriever',
    birthDateIso: '2026-02-15',
    ageInWeeks: 12,
    currentWeightKg: 8.5,
    wakeTimeMinutes: 420, // 07:00
    bedTimeMinutes: 1320, // 22:00
    ...overrides,
  };
}

describe('SweetSpot™ Potty & Poop Prediction Engine', () => {
  it('scales baseline daytime bladder hold by breed size and age', () => {
    const chihuahua = makeProfile({ breedId: 'chihuahua', ageInWeeks: 10 });
    const golden = makeProfile({ breedId: 'golden_retriever', ageInWeeks: 10 });
    const adultGolden = makeProfile({ breedId: 'golden_retriever', ageInWeeks: 52 });

    const chiPred = predictPottyWindow(chihuahua, [], NOON_TS);
    const goldPred = predictPottyWindow(golden, [], NOON_TS);
    const adultPred = predictPottyWindow(adultGolden, [], NOON_TS);

    expect(chiPred.effectiveIntervalMinutes).toBeLessThan(goldPred.effectiveIntervalMinutes);
    expect(goldPred.effectiveIntervalMinutes).toBeLessThan(adultPred.effectiveIntervalMinutes);
    expect(goldPred.state).toBe('calm');
    expect(goldPred.isOvernightWindow).toBe(false);
  });

  it('applies overnight circadian stretch between bedtime and wake time', () => {
    const profile = makeProfile({ ageInWeeks: 12 });
    const dayPred = predictPottyWindow(profile, [], NOON_TS);
    const nightPred = predictPottyWindow(profile, [], LATE_NIGHT_TS);

    expect(nightPred.isOvernightWindow).toBe(true);
    expect(nightPred.effectiveIntervalMinutes).toBeGreaterThan(
      dayPred.effectiveIntervalMinutes * 2.5,
    );
  });

  it('triggers IMMEDIATE 5-minute Golden Window when waking up from a nap', () => {
    const profile = makeProfile({ ageInWeeks: 14 });
    const events: PuppyEvent[] = [
      { id: '1', type: 'pee_outdoor', timestamp: NOON_TS - 90 * MINUTE_MS },
      { id: '2', type: 'nap_start', timestamp: NOON_TS - 80 * MINUTE_MS },
      { id: '3', type: 'nap_end', timestamp: NOON_TS - 1 * MINUTE_MS },
    ];

    const pred = predictPottyWindow(profile, events, NOON_TS);
    expect(pred.activeTriggerReason).toBe('woke_from_nap');
    expect(pred.minutesUntilPee).toBe(4);
    expect(pred.state).toBe('golden');
    expect(pred.riskPercent).toBeGreaterThanOrEqual(75);
  });

  it('clears post-nap trigger once an outdoor pee is logged after waking', () => {
    const profile = makeProfile({ ageInWeeks: 14 });
    const events: PuppyEvent[] = [
      { id: '1', type: 'nap_start', timestamp: NOON_TS - 90 * MINUTE_MS },
      { id: '2', type: 'nap_end', timestamp: NOON_TS - 5 * MINUTE_MS },
      { id: '3', type: 'pee_outdoor', timestamp: NOON_TS - 2 * MINUTE_MS },
    ];

    const pred = predictPottyWindow(profile, events, NOON_TS);
    expect(pred.activeTriggerReason).toBe('baseline_timer');
    expect(pred.state).toBe('calm');
    expect(pred.minutesUntilPee).toBeGreaterThan(60);
  });

  it('pulls next pee forward to 15-20 min after drinking water', () => {
    const profile = makeProfile({ breedId: 'golden_retriever', ageInWeeks: 16 });
    const events: PuppyEvent[] = [
      { id: '1', type: 'pee_outdoor', timestamp: NOON_TS - 10 * MINUTE_MS },
      { id: '2', type: 'water', timestamp: NOON_TS - 3 * MINUTE_MS },
    ];

    const pred = predictPottyWindow(profile, events, NOON_TS);
    expect(pred.activeTriggerReason).toBe('drank_water');
    expect(pred.minutesUntilPee).toBeGreaterThanOrEqual(12);
    expect(pred.minutesUntilPee).toBeLessThanOrEqual(17);
    expect(pred.triggerAgeMinutes).toBe(3);
  });

  it('pulls next poop forward to 15-25 min AND raises pee urgency after eating a meal', () => {
    const profile = makeProfile({ ageInWeeks: 12 });
    const events: PuppyEvent[] = [
      { id: '1', type: 'pee_outdoor', timestamp: NOON_TS - 12 * MINUTE_MS },
      { id: '2', type: 'poop_outdoor', timestamp: NOON_TS - 12 * MINUTE_MS },
      { id: '3', type: 'meal', timestamp: NOON_TS - 5 * MINUTE_MS },
    ];

    const pred = predictPottyWindow(profile, events, NOON_TS);
    expect(pred.activeTriggerReason).toBe('ate_meal');
    expect(pred.minutesUntilPoop).toBe(10); // 15m post-meal minus 5m elapsed
    expect(pred.minutesUntilPee).toBeLessThanOrEqual(15);
  });

  it('pulls next pee forward to 10 min after finishing play', () => {
    const profile = makeProfile({ ageInWeeks: 16 });
    const events: PuppyEvent[] = [
      { id: '1', type: 'pee_outdoor', timestamp: NOON_TS - 20 * MINUTE_MS },
      { id: '2', type: 'play_end', timestamp: NOON_TS - 2 * MINUTE_MS },
    ];

    const pred = predictPottyWindow(profile, events, NOON_TS);
    expect(pred.activeTriggerReason).toBe('finished_play');
    expect(pred.minutesUntilPee).toBe(8);
    expect(pred.state).toBe('golden');
  });

  it('enters code_red with riskPercent >= 92 when overdue', () => {
    const profile = makeProfile({ ageInWeeks: 10 });
    const events: PuppyEvent[] = [
      { id: '1', type: 'pee_outdoor', timestamp: NOON_TS - 120 * MINUTE_MS },
    ];

    const pred = predictPottyWindow(profile, events, NOON_TS);
    expect(pred.state).toBe('code_red');
    expect(pred.minutesUntilPee).toBeLessThanOrEqual(0);
    expect(pred.riskPercent).toBeGreaterThanOrEqual(92);
    expect(pred.riskPercent).toBeLessThanOrEqual(100);
  });

  it('calibrates personal bladder multiplier via EMA math strictly within [0.72, 1.35]', () => {
    const breed = getBreedById('golden_retriever');
    const ageWeeks = 16; // baseline ~112 min daytime

    // Case A: Puppy consistently needs to pee every ~50 min (some accidents) -> learns lower multiplier
    const shortEvents: PuppyEvent[] = [];
    for (let i = 0; i < 12; i++) {
      shortEvents.push({
        id: `s_${i}`,
        type: i % 3 === 0 ? 'pee_indoor' : 'pee_outdoor',
        timestamp: NOON_TS - (12 - i) * 50 * MINUTE_MS,
      });
    }
    const shortCal = computeCalibratedMultiplier(shortEvents, breed, ageWeeks);
    expect(shortCal.calibratedMultiplier).toBeLessThan(0.9);
    expect(shortCal.calibratedMultiplier).toBeGreaterThanOrEqual(CALIBRATION_MIN_MULTIPLIER);
    expect(shortCal.sampleCount).toBe(11);
    expect(shortCal.confidencePercent).toBeGreaterThan(85);

    // Case B: Puppy consistently holds 170 min outdoors -> learns higher multiplier capped at 1.35
    const longEvents: PuppyEvent[] = [];
    const baseMorning = new Date('2026-05-10T08:00:00').getTime();
    for (let i = 0; i < 6; i++) {
      longEvents.push({
        id: `l_${i}`,
        type: 'pee_outdoor',
        timestamp: baseMorning + i * 165 * MINUTE_MS,
      });
    }
    const longCal = computeCalibratedMultiplier(longEvents, breed, ageWeeks);
    expect(longCal.calibratedMultiplier).toBeGreaterThan(1.08);
    expect(longCal.calibratedMultiplier).toBeLessThanOrEqual(CALIBRATION_MAX_MULTIPLIER);
  });
});
