import { describe, expect, it } from 'vitest';
import {
  calculateDailyNutrition,
  calculateGamificationStats,
  calculateNutritionSummary,
  calculateWalkGoalProgress,
  DAY_MS,
  estimateMealKcal,
  evaluateCompanionBadges,
  generateDailyQuests,
  generateWeeklyReportCard,
  getCompanionLevel,
  getDailyActivityGoal,
  MINUTE_MS,
} from '../src/index.js';
import type { PetEvent, PetProfile } from '../src/index.js';

const NOW = new Date('2026-06-12T15:00:00').getTime();

const DOG_PROFILE: PetProfile = {
  id: 'dog_act',
  name: 'Atlas',
  species: 'dog',
  breedId: 'border_collie',
  birthDateIso: '2024-06-01',
  ageInWeeks: 105,
  currentWeightKg: 18,
  neutered: true,
  wakeTimeMinutes: 420,
  bedTimeMinutes: 1320,
};

const CAT_PROFILE: PetProfile = {
  id: 'cat_act',
  name: 'Mırnav',
  species: 'cat',
  breedId: 'bengal',
  birthDateIso: '2024-06-01',
  ageInWeeks: 105,
  currentWeightKg: 5.0,
  neutered: true,
  wakeTimeMinutes: 420,
  bedTimeMinutes: 1320,
};

describe('Walk & Play Activity Goals, Streaks, Quests & Badges', () => {
  it('calibrates walk and play goals by species, breed energy, and age', () => {
    const youngPuppyGoal = getDailyActivityGoal({
      breedId: 'golden_retriever',
      ageInWeeks: 10,
    });
    const adultCollieGoal = getDailyActivityGoal({
      breedId: 'border_collie',
      ageInWeeks: 100,
    });
    const persianCatGoal = getDailyActivityGoal({
      breedId: 'persian',
      ageInWeeks: 100,
    });
    const bengalCatGoal = getDailyActivityGoal({
      breedId: 'bengal',
      ageInWeeks: 100,
    });

    expect(youngPuppyGoal.activityMode).toBe('walk');
    expect(youngPuppyGoal.dailyGoalMinutes).toBeLessThan(adultCollieGoal.dailyGoalMinutes);
    expect(adultCollieGoal.dailyGoalKm).toBeGreaterThan(2.5);

    expect(persianCatGoal.activityMode).toBe('play');
    expect(bengalCatGoal.activityMode).toBe('play');
    expect(bengalCatGoal.dailyGoalMinutes).toBeGreaterThan(persianCatGoal.dailyGoalMinutes);
    expect(bengalCatGoal.dailySessionsGoal).toBeGreaterThanOrEqual(2);
  });

  it('tracks live active walk sessions, 7-day history, and multi-day streaks', () => {
    const dog: PetProfile = { ...DOG_PROFILE, dailyWalkGoalMinutes: 40 };
    const events: PetEvent[] = [
      { id: 'd3', type: 'walk_end', timestamp: NOW - 3 * DAY_MS, durationMinutes: 45, distanceKm: 2.8 },
      { id: 'd2', type: 'walk_end', timestamp: NOW - 2 * DAY_MS, durationMinutes: 42, distanceKm: 2.6 },
      { id: 'd1', type: 'walk_end', timestamp: NOW - 1 * DAY_MS, durationMinutes: 40, distanceKm: 2.4 },
      { id: 't1', type: 'walk_end', timestamp: NOW - 120 * MINUTE_MS, durationMinutes: 30, distanceKm: 1.8 },
      { id: 't2', type: 'walk_start', timestamp: NOW - 15 * MINUTE_MS },
    ];

    const progress = calculateWalkGoalProgress(dog, events, NOW);
    expect(progress.isActiveSession).toBe(true);
    expect(progress.activeSessionElapsedMinutes).toBe(15);
    expect(progress.dailyCompletedMinutes).toBe(45); // 30 completed + 15 active
    expect(progress.dailyProgressPercent).toBeGreaterThanOrEqual(100);
    expect(progress.currentStreakDays).toBe(4);
    expect(progress.longestStreakDays).toBe(4);
    expect(progress.dailyHistory).toHaveLength(7);
    expect(progress.dailyHistory[6].goalMet).toBe(true);
  });

  it('generates species-tailored Daily Quests and updates completion state', () => {
    const dogQuestsEmpty = generateDailyQuests(DOG_PROFILE, [], NOW);
    expect(dogQuestsEmpty).toHaveLength(4);
    expect(dogQuestsEmpty.some((q) => q.id === 'quest_daily_walk')).toBe(true);
    expect(dogQuestsEmpty.some((q) => q.id === 'quest_potty_clean')).toBe(true);
    expect(dogQuestsEmpty.every((q) => !q.completed)).toBe(true);

    const catEvents: PetEvent[] = [
      { id: 'p1', type: 'play_session', timestamp: NOW - 180 * MINUTE_MS, durationMinutes: 30 },
      { id: 'p2', type: 'play_session', timestamp: NOW - 60 * MINUTE_MS, durationMinutes: 25 },
      { id: 'm1', type: 'meal', timestamp: NOW - 200 * MINUTE_MS, foodType: 'wet', grams: 100 },
      { id: 'm2', type: 'meal', timestamp: NOW - 30 * MINUTE_MS, foodType: 'kibble', grams: 45 },
      { id: 'w1', type: 'water', timestamp: NOW - 50 * MINUTE_MS, amountMl: 250 },
      { id: 'lc1', type: 'litter_clean', timestamp: NOW - 40 * MINUTE_MS },
    ];
    const catQuests = generateDailyQuests(CAT_PROFILE, catEvents, NOW);
    expect(catQuests).toHaveLength(4);
    expect(catQuests.some((q) => q.id === 'quest_daily_play')).toBe(true);
    expect(catQuests.some((q) => q.id === 'quest_litter_fresh')).toBe(true);
    expect(catQuests.every((q) => q.completed)).toBe(true);
  });

  it('computes RPG levels, species-filtered Companion Badges, and Cat Weekly Report Cards', () => {
    expect(getCompanionLevel(0).level).toBe(1);
    expect(getCompanionLevel(300).level).toBeGreaterThanOrEqual(3);
    expect(getCompanionLevel(5000).level).toBeGreaterThan(getCompanionLevel(300).level);

    const catEvents: PetEvent[] = [];
    for (let i = 0; i < 7; i++) {
      catEvents.push({
        id: `play_${i}`,
        type: 'play_session',
        timestamp: NOW - i * DAY_MS + 10 * MINUTE_MS - 30 * MINUTE_MS,
        durationMinutes: 35,
      });
      catEvents.push({
        id: `clean_${i}`,
        type: 'litter_clean',
        timestamp: NOW - i * DAY_MS - 60 * MINUTE_MS,
      });
    }

    const catBadges = evaluateCompanionBadges(CAT_PROFILE, catEvents, NOW);
    expect(catBadges.some((b) => b.id === 'feather_hunter' && b.unlocked)).toBe(true);
    expect(catBadges.some((b) => b.id === 'spotless_box' && b.unlocked)).toBe(true);
    expect(catBadges.some((b) => b.id === 'laser_master' && b.unlocked)).toBe(true);
    // Dog-only badges must not leak into cat list
    expect(catBadges.some((b) => b.id === 'marathon_paws')).toBe(false);

    const stats = calculateGamificationStats(catEvents, NOW, CAT_PROFILE);
    expect(stats.totalPlaySessions).toBe(7);
    expect(stats.totalLitterCleans).toBe(7);
    expect(stats.level).toBeGreaterThanOrEqual(2);

    const card = generateWeeklyReportCard(CAT_PROFILE, catEvents, NOW);
    expect(card.species).toBe('cat');
    expect(card.petName).toBe('Mırnav');
    expect(card.litterCleans).toBeGreaterThanOrEqual(6);
    expect(card.totalActivityMinutes).toBeGreaterThanOrEqual(200);
    expect(card.headlineEN).toContain('Mırnav');
    expect(card.headlineTR).toContain('Mırnav');
  });
});

describe('Species-Aware Nutrition & Hydration Engine', () => {
  it('calculates feline RER x MER, dry/wet/mixed grams, Sphynx bonus, and water targets', () => {
    const kittenPlan = calculateDailyNutrition({
      breedId: 'domestic_shorthair',
      ageInWeeks: 12,
      weightKg: 1.5,
    });
    const adultTekirPlan = calculateDailyNutrition({
      breedId: 'domestic_shorthair',
      ageInWeeks: 100,
      weightKg: 4.5,
      neutered: true,
    });
    const adultSphynxPlan = calculateDailyNutrition({
      breedId: 'sphynx',
      ageInWeeks: 100,
      weightKg: 4.5,
      neutered: true,
      activityLevel: 'moderate',
    });

    expect(kittenPlan.species).toBe('cat');
    expect(kittenPlan.merFactor).toBe(2.5);
    expect(kittenPlan.mealsPerDay).toBe(4);

    expect(adultTekirPlan.species).toBe('cat');
    expect(adultTekirPlan.merFactor).toBe(1.2);
    expect(adultTekirPlan.mixedWetGramsPerDay).toBeGreaterThan(0);
    expect(adultTekirPlan.mixedDryGramsPerDay).toBeGreaterThan(0);
    expect(adultTekirPlan.dailyWaterTargetMl).toBeGreaterThanOrEqual(200);
    expect(adultTekirPlan.treatBudgetKcal).toBeGreaterThan(10);

    // Hairless Sphynx requires slightly higher thermoregulation MER
    expect(adultSphynxPlan.merFactor).toBeGreaterThan(adultTekirPlan.merFactor);
    expect(adultSphynxPlan.dailyKcal).toBeGreaterThan(adultTekirPlan.dailyKcal);
  });

  it('tracks live daily kcal, treat budget, wet food moisture hydration, and next meal due', () => {
    expect(estimateMealKcal(100, 'wet')).toBe(85);
    expect(estimateMealKcal(100, 'kibble', 380)).toBe(380);

    const events: PetEvent[] = [
      { id: 'm1', type: 'meal', timestamp: NOW - 300 * MINUTE_MS, foodType: 'wet', grams: 100 },
      { id: 't1', type: 'treat', timestamp: NOW - 120 * MINUTE_MS, kcal: 40 },
      { id: 'w1', type: 'water', timestamp: NOW - 60 * MINUTE_MS, amountMl: 100 },
    ];

    const summary = calculateNutritionSummary(CAT_PROFILE, events, NOW);
    expect(summary.species).toBe('cat');
    expect(summary.mealsLoggedToday).toBe(1);
    expect(summary.mealKcal).toBe(85);
    expect(summary.treatKcal).toBe(40);
    expect(summary.consumedKcal).toBe(125);
    expect(summary.remainingKcal).toBe(Math.max(0, summary.plan.dailyKcal - 125));
    expect(summary.treatBudgetExceeded).toBe(true); // 40 kcal > ~28 kcal 10% budget for 5kg cat
    // 100ml direct water + 65ml moisture credit from 100g wet food
    expect(summary.waterLoggedMl).toBe(165);
    expect(summary.waterRemainingMl).toBe(Math.max(0, summary.waterTargetMl - 165));
    expect(summary.nextMealDueAt).not.toBeNull();
  });
});
