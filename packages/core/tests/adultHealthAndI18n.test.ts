import { describe, expect, it } from 'vitest';
import {
  buildCarePassport,
  calculateDailyNutrition,
  calculateWeightPercentile,
  en,
  generateInviteCode,
  getLifeStage,
  getPreventativeReminders,
  getVaccineSchedule,
  isValidInviteCode,
  t,
  tr,
} from '../src/index.js';
import type { PuppyProfile, TranslationKey } from '../src/index.js';

const NOW = new Date('2026-05-15T12:00:00Z').getTime();

describe('Adult Dog Transition & Health Engine', () => {
  it('computes life-stage transitions from puppy to adult and senior', () => {
    const young = getLifeStage(10, 'golden_retriever');
    expect(young.stage).toBe('young_puppy');
    expect(young.weeksUntilAdult).toBeGreaterThan(40);

    const adult = getLifeStage(70, 'golden_retriever');
    expect(adult.stage).toBe('adult');
    expect(adult.adultTransitionPercent).toBe(100);
    expect(adult.weeksUntilAdult).toBe(0);

    const senior = getLifeStage(400, 'golden_retriever');
    expect(senior.stage).toBe('senior');
  });

  it('produces informational puppy & adult vaccine schedules and tracks completed doses', () => {
    // 14-week-old puppy born 2026-02-06
    const schedule = getVaccineSchedule(
      '2026-02-06',
      [{ vaccineId: 'dhpp_1', completedDateIso: '2026-04-03' }],
      NOW,
    );

    expect(schedule.length).toBeGreaterThanOrEqual(9);
    expect(schedule.every((v) => v.isInformationalOnly === true)).toBe(true);
    expect(schedule.find((v) => v.id === 'dhpp_1')?.status).toBe('completed');
    expect(schedule.find((v) => v.id === 'dhpp_2')?.status).toBe('overdue');
    expect(schedule.find((v) => v.id === 'dhpp_3')?.status).toBe('due_soon');
    expect(schedule.find((v) => v.id === 'rabies_adult_booster')?.status).toBe('upcoming');
  });

  it('produces monthly preventative reminders (flea/tick, heartworm, deworming, dental)', () => {
    const reminders = getPreventativeReminders(
      '2026-02-06',
      { flea_tick: '2026-04-01', heartworm: '2026-05-10' },
      NOW,
    );
    expect(reminders.length).toBe(4);
    expect(reminders.find((r) => r.id === 'flea_tick')?.status).toBe('overdue');
    expect(reminders.find((r) => r.id === 'heartworm')?.status).toBe('on_track');
  });

  it('calculates breed weight growth percentile and projected adult weight', () => {
    // Golden Retriever at 16 weeks: expected ~10.3 - 13.9 kg
    const healthy = calculateWeightPercentile('golden_retriever', 16, 12.0);
    expect(healthy.status).toBe('healthy_range');
    expect(healthy.percentile).toBeGreaterThanOrEqual(25);
    expect(healthy.percentile).toBeLessThanOrEqual(75);
    expect(healthy.projectedAdultWeightKg).toBeGreaterThan(24);
    expect(healthy.projectedAdultWeightKg).toBeLessThan(36);

    const light = calculateWeightPercentile('golden_retriever', 16, 7.0);
    expect(light.status).toBe('below_range');

    const heavy = calculateWeightPercentile('golden_retriever', 16, 18.0);
    expect(heavy.status).toBe('above_range');
  });

  it('calculates daily kcal & dry food grams via veterinary RER * MER formula', () => {
    const puppyPlan = calculateDailyNutrition({
      weightKg: 10,
      ageInWeeks: 12,
      breedId: 'golden_retriever',
      kcalPer100g: 370,
    });
    // RER = 70 * 10^0.75 ≈ 394 kcal, MER = 3.0 -> ~1182 kcal
    expect(puppyPlan.rerKcal).toBeGreaterThanOrEqual(390);
    expect(puppyPlan.rerKcal).toBeLessThanOrEqual(398);
    expect(puppyPlan.merFactor).toBe(3.0);
    expect(puppyPlan.dailyKcal).toBeGreaterThan(1100);
    expect(puppyPlan.dryFoodGramsPerDay).toBeGreaterThan(290);
    expect(puppyPlan.mealsPerDay).toBe(4);
    expect(puppyPlan.isInformationalOnly).toBe(true);

    // Neutered low-activity adult requires substantially fewer kcal/kg than a young puppy
    const adultPlan = calculateDailyNutrition({
      weightKg: 10,
      ageInWeeks: 80,
      breedId: 'french_bulldog',
      neutered: true,
      activityLevel: 'low',
    });
    expect(adultPlan.dailyKcal).toBeLessThan(puppyPlan.dailyKcal * 0.55);
  });

  it('builds a complete bilingual Vet & Sitter Care Passport', () => {
    const profile: PuppyProfile = {
      id: 'p1',
      name: 'Lokum',
      breedId: 'cavapoo',
      birthDateIso: '2026-02-01',
      ageInWeeks: 15,
      currentWeightKg: 4.1,
      vetName: 'Dr. Kaya Vet Clinic',
      vetPhone: '+90 212 555 0101',
      allergies: 'Chicken sensitivity',
      foodBrand: 'Salmon Puppy Small',
    };

    const passport = buildCarePassport(
      profile,
      [],
      [{ vaccineId: 'dhpp_1', completedDateIso: '2026-03-29' }],
      NOW,
    );
    expect(passport.completedVaccines.length).toBe(1);
    expect(passport.shareTextEN).toContain('LOKUM');
    expect(passport.shareTextEN).toContain('Dr. Kaya Vet Clinic');
    expect(passport.shareTextTR).toContain('PATİRİTİM BAKIM PASAPORTU');
    expect(passport.shareTextTR).toContain('Chicken sensitivity');
  });
});

describe('Bilingual EN + TR i18n Parity & Utilities', () => {
  it('has 100% identical key parity between EN and TR with zero empty values', () => {
    const enKeys = Object.keys(en).sort();
    const trKeys = Object.keys(tr).sort();

    expect(enKeys).toEqual(trKeys);
    expect(enKeys.length).toBeGreaterThanOrEqual(120);

    for (const key of enKeys as TranslationKey[]) {
      expect(en[key].trim().length).toBeGreaterThan(0);
      expect(tr[key].trim().length).toBeGreaterThan(0);
    }
  });

  it('interpolates template variables cleanly in both EN and TR', () => {
    expect(t('en', 'potty.dueIn', { time: '12m' })).toBe('Due in 12m');
    expect(t('tr', 'potty.dueIn', { time: '12 dk' })).toBe('12 dk içinde');
    expect(t('en', 'brand.name')).toBe('PawPulse');
    expect(t('tr', 'brand.name')).toBe('PatiRitim');
  });

  it('generates and validates 6-character Pack invite codes', () => {
    const code1 = generateInviteCode(42);
    const code2 = generateInviteCode(42);
    expect(code1).toBe(code2);
    expect(code1).toHaveLength(6);
    expect(isValidInviteCode(code1)).toBe(true);
    expect(isValidInviteCode('PAW7K9')).toBe(true);
    expect(isValidInviteCode('000000')).toBe(false); // O/0 excluded for legibility
    expect(isValidInviteCode('SHORT')).toBe(false);
  });
});
