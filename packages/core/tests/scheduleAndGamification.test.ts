import { describe, expect, it } from 'vitest';
import {
  calculateGamificationStats,
  CARPET_ACCIDENT_COST_USD,
  DAY_MS,
  generateDailySchedule,
  generateOnboardingShockReport,
  generateWeeklyReportCard,
  getCurrentScheduleBlock,
  HOUR_MS,
  MINUTE_MS,
} from '../src/index.js';
import type { PuppyEvent, PuppyProfile } from '../src/index.js';

const NOW = new Date('2026-05-15T15:00:00Z').getTime();

const PROFILE: PuppyProfile = {
  id: 'pup_gam',
  name: 'Tarçın',
  breedId: 'pembroke_corgi',
  birthDateIso: '2026-02-20',
  ageInWeeks: 12,
  currentWeightKg: 4.4,
};

describe('24-Hour Daily Schedule Generator', () => {
  it('generates chronological daily schedule with meals, naps, water cutoff, bedtime, and overnight breaks', () => {
    const youngSchedule = generateDailySchedule({
      breedId: 'french_bulldog',
      ageInWeeks: 9,
      wakeTimeMinutes: 420,
      bedTimeMinutes: 1320,
    });

    expect(youngSchedule.mealsPerDay).toBe(4);
    expect(youngSchedule.overnightPottyBreaks).toBeGreaterThanOrEqual(1);
    expect(youngSchedule.totalPottyTripsPerDay).toBeGreaterThanOrEqual(8);
    expect(youngSchedule.waterCutoffMinutes).toBe(1320 - 90);
    expect(youngSchedule.blocks.some((b) => b.type === 'wake')).toBe(true);
    expect(youngSchedule.blocks.some((b) => b.type === 'water_cutoff')).toBe(true);
    expect(youngSchedule.blocks.some((b) => b.type === 'nap')).toBe(true);
    expect(youngSchedule.blocks.some((b) => b.type === 'bedtime')).toBe(true);
    expect(youngSchedule.blocks.some((b) => b.type === 'overnight_potty')).toBe(true);

    // Verify chronological ordering
    for (let i = 1; i < youngSchedule.blocks.length; i++) {
      expect(youngSchedule.blocks[i].timeMinutes).toBeGreaterThanOrEqual(
        youngSchedule.blocks[i - 1].timeMinutes,
      );
    }

    // Active block finder works at morning & evening times
    expect(getCurrentScheduleBlock(youngSchedule, 422)?.type).toBe('wake');
    expect(getCurrentScheduleBlock(youngSchedule, 1330)).not.toBeNull();

    // Older large breed needs fewer overnight breaks and 2 meals/day
    const olderSchedule = generateDailySchedule({
      breedId: 'golden_retriever',
      ageInWeeks: 28,
      wakeTimeMinutes: 420,
      bedTimeMinutes: 1320,
    });
    expect(olderSchedule.mealsPerDay).toBe(2);
    expect(olderSchedule.overnightPottyBreaks).toBe(0);
  });
});

describe('Gamification, Streaks, Report Card & Onboarding Shock Report', () => {
  it('computes clean carpet streak, carpet insurance saved ($45/catch), sniper accuracy, and ranks', () => {
    const events: PuppyEvent[] = [
      { id: 'e1', type: 'pee_indoor', timestamp: NOW - 4 * DAY_MS },
      { id: 'e2', type: 'pee_outdoor', timestamp: NOW - 3 * DAY_MS },
      { id: 'e3', type: 'poop_outdoor', timestamp: NOW - 2 * DAY_MS },
      { id: 'e4', type: 'pee_outdoor', timestamp: NOW - 1 * DAY_MS },
      { id: 'e5', type: 'pee_outdoor', timestamp: NOW - 4 * HOUR_MS },
      { id: 'e6', type: 'nap_start', timestamp: NOW - 3 * HOUR_MS },
      { id: 'e7', type: 'nap_end', timestamp: NOW - 1 * HOUR_MS, durationMinutes: 120 },
    ];

    const stats = calculateGamificationStats(events, NOW);
    expect(stats.totalOutdoorSuccesses).toBe(4);
    expect(stats.totalAccidents).toBe(1);
    expect(stats.sniperAccuracyPercent).toBe(80);
    expect(stats.cleanCarpetStreakDays).toBe(4);
    expect(stats.carpetInsuranceSavedUsd).toBe(4 * CARPET_ACCIDENT_COST_USD);
    expect(stats.xp).toBeGreaterThanOrEqual(200);
    expect(stats.currentRank.id).toBe('grass_scout');
    expect(stats.nextRank?.id).toBe('carpet_guardian');
  });

  it('builds a Weekly Report Card with grade, nap stats, and EN/TR headlines', () => {
    const events: PuppyEvent[] = [];
    for (let i = 0; i < 16; i++) {
      events.push({
        id: `out_${i}`,
        type: 'pee_outdoor',
        timestamp: NOW - (16 - i) * 6 * HOUR_MS,
      });
    }
    events.push({ id: 'n1', type: 'nap_start', timestamp: NOW - 180 * MINUTE_MS });
    events.push({ id: 'n2', type: 'nap_end', timestamp: NOW - 60 * MINUTE_MS });

    const card = generateWeeklyReportCard(PROFILE, events, NOW);
    expect(card.outdoorTrips).toBe(16);
    expect(card.accidents).toBe(0);
    expect(card.sniperAccuracyPercent).toBe(100);
    expect(card.grade).toBe('S');
    expect(card.napsCompleted).toBe(1);
    expect(card.avgNapMinutes).toBe(120);
    expect(card.headlineEN).toContain('Tarçın');
    expect(card.headlineTR).toContain('Tarçın');
  });

  it('generates a personalized Onboarding Shock Report with projected date and #1 trigger', () => {
    const report = generateOnboardingShockReport({
      puppyName: 'Milo',
      breedId: 'french_bulldog',
      ageInWeeks: 11,
      accidentsPerWeek: 8,
      nightWakeups: 2,
      bitingSeverity: 'high',
      householdSize: 2,
      now: NOW,
    });

    expect(report.dailyPottyTripsNeeded).toBeGreaterThanOrEqual(10);
    expect(report.estimatedMonthlyCarpetRiskUsd).toBe(8 * 4 * CARPET_ACCIDENT_COST_USD);
    expect(report.topAccidentTrigger).toBe('woke_from_nap');
    expect(report.landsharkRiskLevel).toBe('full_landshark');
    expect(report.weeksSavedWithPawPulse).toBeGreaterThanOrEqual(2);
    expect(report.projectedPottyTrainedDateIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(report.personalizedSummaryEN).toContain('Milo');
    expect(report.personalizedSummaryTR).toContain('Milo');
  });
});
