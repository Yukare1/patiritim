import { describe, expect, it } from 'vitest';
import {
  BREEDS,
  calculateCompanionStats,
  CAT_BREEDS,
  DEFAULT_CAT_BREED_ID,
  DOG_BREEDS,
  generateDailySchedule,
  getBreedById,
  getBreedsBySpecies,
  getDefaultBreedId,
  HOUR_MS,
  MINUTE_MS,
  predictNapAndLandshark,
  predictPottyWindow,
  resolvePetSpecies,
  searchBreeds,
} from '../src/index.js';
import type { PetEvent, PetProfile } from '../src/index.js';

const NOON_TS = new Date('2026-06-10T12:00:00').getTime();

function makeDog(overrides: Partial<PetProfile> = {}): PetProfile {
  return {
    id: 'dog_1',
    name: 'Milo',
    species: 'dog',
    breedId: 'golden_retriever',
    birthDateIso: '2025-02-01',
    ageInWeeks: 70,
    currentWeightKg: 29,
    neutered: true,
    wakeTimeMinutes: 420,
    bedTimeMinutes: 1320,
    ...overrides,
  };
}

function makeCat(overrides: Partial<PetProfile> = {}): PetProfile {
  return {
    id: 'cat_1',
    name: 'Pamuk',
    species: 'cat',
    breedId: 'turkish_van',
    birthDateIso: '2025-01-15',
    ageInWeeks: 72,
    currentWeightKg: 5.2,
    neutered: true,
    wakeTimeMinutes: 420,
    bedTimeMinutes: 1320,
    ...overrides,
  };
}

describe('Dual-Species Breeds Database (50+ Dogs & 25+ Cats)', () => {
  it('contains 50+ dog breeds and 25+ cat breeds with valid species helpers', () => {
    expect(DOG_BREEDS.length).toBeGreaterThanOrEqual(50);
    expect(CAT_BREEDS.length).toBeGreaterThanOrEqual(25);
    expect(BREEDS.length).toBe(DOG_BREEDS.length + CAT_BREEDS.length);

    expect(getBreedsBySpecies('dog').length).toBe(DOG_BREEDS.length);
    expect(getBreedsBySpecies('cat').length).toBe(CAT_BREEDS.length);
    expect(getBreedsBySpecies('cat').every((b) => b.species === 'cat')).toBe(true);
    expect(getBreedsBySpecies('dog').every((b) => b.species === 'dog')).toBe(true);
    expect(getDefaultBreedId('cat')).toBe(DEFAULT_CAT_BREED_ID);
    expect(getDefaultBreedId('dog')).toBe('golden_retriever');
  });

  it('includes key Turkish and global cat breeds with bilingual TR/EN search', () => {
    const requiredCatIds = [
      'turkish_van',
      'turkish_angora',
      'domestic_shorthair',
      'british_shorthair',
      'scottish_fold',
      'maine_coon',
      'ragdoll',
      'persian',
      'siamese',
      'bengal',
      'sphynx',
      'russian_blue',
      'norwegian_forest',
      'abyssinian',
      'mixed_cat',
    ];
    for (const id of requiredCatIds) {
      const breed = getBreedById(id);
      expect(breed.id).toBe(id);
      expect(breed.species).toBe('cat');
      expect(breed.dailyExerciseMinutes).toBeGreaterThanOrEqual(20);
    }

    expect(searchBreeds('Van Kedisi', 'tr', 'cat').some((b) => b.id === 'turkish_van')).toBe(true);
    expect(searchBreeds('Ankara Kedisi', 'tr', 'cat').some((b) => b.id === 'turkish_angora')).toBe(true);
    expect(searchBreeds('tekir', 'tr', 'cat').some((b) => b.id === 'domestic_shorthair')).toBe(true);
    expect(searchBreeds('sfenks', 'tr', 'cat').some((b) => b.id === 'sphynx')).toBe(true);
    expect(searchBreeds('rus mavisi', 'tr', 'cat').some((b) => b.id === 'russian_blue')).toBe(true);

    // Species filter prevents cross-species search pollution
    expect(searchBreeds('golden', 'en', 'cat').length).toBe(0);
    expect(searchBreeds('van kedisi', 'tr', 'dog').length).toBe(0);

    // Infers species automatically from breedId when species property is omitted
    expect(resolvePetSpecies({ breedId: 'scottish_fold' })).toBe('cat');
    expect(resolvePetSpecies({ breedId: 'kangal' })).toBe('dog');
  });
});

describe('Cat Litter Freshness, Catnap & 24h Companion Schedule', () => {
  it('tracks cat litter box freshness and triggers scoop alerts after visits and hours', () => {
    const cat = makeCat();

    const fresh = predictPottyWindow(
      cat,
      [{ id: 'lc1', type: 'litter_clean', timestamp: NOON_TS - 30 * MINUTE_MS }],
      NOON_TS,
    );
    expect(fresh.species).toBe('cat');
    expect(fresh.litterFreshnessPercent).toBeGreaterThanOrEqual(95);
    expect(fresh.needsLitterScoop).toBe(false);
    expect(fresh.state).toBe('calm');

    const dirty = predictPottyWindow(
      cat,
      [
        { id: 'lc1', type: 'litter_clean', timestamp: NOON_TS - 12 * HOUR_MS },
        { id: 'lv1', type: 'litter_visit', timestamp: NOON_TS - 9 * HOUR_MS },
        { id: 'lv2', type: 'litter_visit', timestamp: NOON_TS - 5 * HOUR_MS },
        { id: 'lv3', type: 'litter_visit', timestamp: NOON_TS - 1 * HOUR_MS },
      ],
      NOON_TS,
    );
    expect(dirty.litterVisitsSinceClean).toBe(3);
    expect(dirty.litterFreshnessPercent).toBeLessThanOrEqual(20);
    expect(dirty.needsLitterScoop).toBe(true);
    expect(dirty.state).toBe('code_red');
    expect(dirty.activeTriggerReason).toBe('litter_overdue');
  });

  it('computes feline nap predictions and full 24h cat companion schedule', () => {
    const cat = makeCat({ breedId: 'persian', ageInWeeks: 60 });
    const nap = predictNapAndLandshark(cat, [], NOON_TS);
    expect(nap.species).toBe('cat');
    expect(nap.dailySleepTargetHours).toBeGreaterThanOrEqual(15);

    const schedule = generateDailySchedule({
      breedId: 'persian',
      ageInWeeks: 60,
      wakeTimeMinutes: 420,
      bedTimeMinutes: 1320,
    });
    expect(schedule.species).toBe('cat');
    expect(schedule.overnightPottyBreaks).toBe(0);
    expect(schedule.litterChecksPerDay).toBe(2);
    expect(schedule.blocks.filter((b) => b.type === 'litter_clean').length).toBe(2);
    expect(schedule.blocks.some((b) => b.type === 'play')).toBe(true);
    expect(schedule.blocks.some((b) => b.type === 'meal')).toBe(true);
    expect(schedule.blocks.some((b) => b.type === 'water')).toBe(true);
    expect(schedule.blocks.some((b) => b.type === 'grooming')).toBe(true);
    expect(schedule.blocks.some((b) => b.type === 'water_cutoff')).toBe(false);

    for (let i = 1; i < schedule.blocks.length; i++) {
      expect(schedule.blocks[i].timeMinutes).toBeGreaterThanOrEqual(
        schedule.blocks[i - 1].timeMinutes,
      );
    }
  });
});

describe('Live Companion Stats Engine (0-100 Vitality for Dogs & Cats)', () => {
  it('computes thriving vitality when dog meets walk, nutrition, hydration, potty & rest goals', () => {
    const dog = makeDog({ dailyWalkGoalMinutes: 60, dailyWaterGoalMl: 1500 });
    const events: PetEvent[] = [
      { id: 'w1', type: 'walk_end', timestamp: NOON_TS - 180 * MINUTE_MS, durationMinutes: 35, distanceKm: 2.2 },
      { id: 'm1', type: 'meal', timestamp: NOON_TS - 240 * MINUTE_MS, kcal: 700, grams: 190 },
      { id: 'h1', type: 'water', timestamp: NOON_TS - 190 * MINUTE_MS, amountMl: 800 },
      { id: 'm2', type: 'meal', timestamp: NOON_TS - 60 * MINUTE_MS, kcal: 700, grams: 190 },
      { id: 'h2', type: 'water', timestamp: NOON_TS - 50 * MINUTE_MS, amountMl: 800 },
      { id: 'w2', type: 'walk_end', timestamp: NOON_TS - 25 * MINUTE_MS, durationMinutes: 30, distanceKm: 1.9 },
      { id: 'p1', type: 'pee_outdoor', timestamp: NOON_TS - 15 * MINUTE_MS },
      { id: 'n1', type: 'nap_end', timestamp: NOON_TS - 45 * MINUTE_MS },
    ];

    const stats = calculateCompanionStats(dog, events, NOON_TS);
    expect(stats.species).toBe('dog');
    expect(stats.exercise).toBe(100);
    expect(stats.nutrition).toBe(100);
    expect(stats.hydration).toBe(100);
    expect(stats.pottyOrLitter).toBeGreaterThanOrEqual(65);
    expect(stats.rest).toBeGreaterThanOrEqual(80);
    expect(stats.overallVitality).toBeGreaterThanOrEqual(85);
    expect(stats.mood).toBe('thriving');
    expect(stats.nextSuggestedAction.category).toBe('celebrate');
  });

  it('surfaces urgent potty action when dog is overdue', () => {
    const puppy = makeDog({ ageInWeeks: 10, currentWeightKg: 7 });
    const events: PetEvent[] = [
      { id: 'p1', type: 'pee_outdoor', timestamp: NOON_TS - 140 * MINUTE_MS },
    ];

    const stats = calculateCompanionStats(puppy, events, NOON_TS);
    expect(stats.pottyOrLitter).toBeLessThanOrEqual(10);
    expect(stats.mood).toBe('urgent');
    expect(stats.nextSuggestedAction.category).toBe('potty');
    expect(stats.nextSuggestedAction.priority).toBe('urgent');
  });

  it('computes feline CompanionStats and prioritizes litter scoop or play when needed', () => {
    const cat = makeCat({ dailyWalkGoalMinutes: 30, dailyWaterGoalMl: 250 });

    const dirtyEvents: PetEvent[] = [
      { id: 'lc1', type: 'litter_clean', timestamp: NOON_TS - 16 * HOUR_MS },
      { id: 'lv1', type: 'litter_visit', timestamp: NOON_TS - 8 * HOUR_MS },
      { id: 'lv2', type: 'litter_visit', timestamp: NOON_TS - 4 * HOUR_MS },
      { id: 'lv3', type: 'litter_visit', timestamp: NOON_TS - 1 * HOUR_MS },
    ];
    const dirtyStats = calculateCompanionStats(cat, dirtyEvents, NOON_TS);
    expect(dirtyStats.species).toBe('cat');
    expect(dirtyStats.nextSuggestedAction.category).toBe('litter');

    const thrivingEvents: PetEvent[] = [
      { id: 'lc2', type: 'litter_clean', timestamp: NOON_TS - 45 * MINUTE_MS },
      { id: 'pl1', type: 'play_session', timestamp: NOON_TS - 90 * MINUTE_MS, durationMinutes: 20 },
      { id: 'pl2', type: 'play_session', timestamp: NOON_TS - 20 * MINUTE_MS, durationMinutes: 15 },
      { id: 'm1', type: 'meal', timestamp: NOON_TS - 210 * MINUTE_MS, foodType: 'wet', grams: 85, kcal: 75 },
      { id: 'm2', type: 'meal', timestamp: NOON_TS - 30 * MINUTE_MS, foodType: 'kibble', grams: 50, kcal: 190 },
      { id: 'h1', type: 'water', timestamp: NOON_TS - 60 * MINUTE_MS, amountMl: 220 },
      { id: 'n1', type: 'nap_end', timestamp: NOON_TS - 30 * MINUTE_MS },
    ];
    const happyStats = calculateCompanionStats(cat, thrivingEvents, NOON_TS);
    expect(happyStats.exercise).toBe(100);
    expect(happyStats.hydration).toBe(100);
    expect(happyStats.pottyOrLitter).toBeGreaterThanOrEqual(90);
    expect(happyStats.overallVitality).toBeGreaterThanOrEqual(85);
    expect(happyStats.mood).toBe('thriving');
    expect(happyStats.moodLabelEN).toContain('Purring');
  });
});
