import { describe, expect, it } from 'vitest';
import {
  getBreedById,
  getMaxWakeWindowMinutes,
  MINUTE_MS,
  predictNapAndLandshark,
} from '../src/index.js';
import type { PuppyEvent, PuppyProfile } from '../src/index.js';

const NOW = new Date('2026-05-10T14:00:00').getTime();

function makeProfile(overrides: Partial<PuppyProfile> = {}): PuppyProfile {
  return {
    id: 'pup_nap',
    name: 'Luna',
    breedId: 'mixed_medium', // wakeWindowMultiplier = 1.0
    birthDateIso: '2026-02-15',
    ageInWeeks: 12,
    currentWeightKg: 5.5,
    ...overrides,
  };
}

describe('Landshark™ Overtiredness & Mandatory Nap Engine', () => {
  it('models the classic 1-hour-awake / 2-hour-asleep rhythm at 12 weeks', () => {
    const breed = getBreedById('mixed_medium');
    expect(getMaxWakeWindowMinutes(12, breed)).toBe(60);

    const pred = predictNapAndLandshark(makeProfile(), [], NOW);
    expect(pred.maxWakeWindowMinutes).toBe(60);
    expect(pred.suggestedNapMinutes).toBe(120);
    expect(pred.dailySleepTargetHours).toBeGreaterThanOrEqual(18);
  });

  it('transitions through angel -> wiggly -> nippy -> full_landshark as awake time climbs', () => {
    const profile = makeProfile({ ageInWeeks: 12 }); // maxWake = 60m

    const angel = predictNapAndLandshark(
      profile,
      [{ id: '1', type: 'nap_end', timestamp: NOW - 20 * MINUTE_MS }],
      NOW,
    );
    expect(angel.landsharkLevel).toBe('angel');
    expect(angel.minutesUntilNap).toBe(40);

    const wiggly = predictNapAndLandshark(
      profile,
      [{ id: '1', type: 'nap_end', timestamp: NOW - 45 * MINUTE_MS }],
      NOW,
    );
    expect(wiggly.landsharkLevel).toBe('wiggly');
    expect(wiggly.minutesUntilNap).toBe(15);

    const nippy = predictNapAndLandshark(
      profile,
      [{ id: '1', type: 'nap_end', timestamp: NOW - 58 * MINUTE_MS }],
      NOW,
    );
    expect(nippy.landsharkLevel).toBe('nippy');

    const shark = predictNapAndLandshark(
      profile,
      [{ id: '1', type: 'nap_end', timestamp: NOW - 75 * MINUTE_MS }],
      NOW,
    );
    expect(shark.landsharkLevel).toBe('full_landshark');
    expect(shark.minutesUntilNap).toBe(-15);
  });

  it('reports sleeping state with suggestedWakeAt while puppy is napping', () => {
    const profile = makeProfile({ ageInWeeks: 12 });
    const events: PuppyEvent[] = [
      { id: '1', type: 'nap_start', timestamp: NOW - 40 * MINUTE_MS },
    ];

    const pred = predictNapAndLandshark(profile, events, NOW);
    expect(pred.isSleeping).toBe(true);
    expect(pred.sleepMinutes).toBe(40);
    expect(pred.awakeMinutes).toBe(0);
    expect(pred.landsharkLevel).toBe('angel');
    expect(pred.suggestedWakeAt).toBe(NOW + 80 * MINUTE_MS);
  });
});
