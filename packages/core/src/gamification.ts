import {
  calculateWalkGoalProgress,
  evaluateCompanionBadges,
  getCompanionLevel,
  getDailyActivityGoal,
} from './activityEngine.js';
import { getBreedById, resolvePetSpecies } from './breeds.js';
import { getBaseDaytimePeeMinutes } from './pottyEngine.js';
import { getOvernightPottyBreakCount } from './scheduleGenerator.js';
import type {
  CompanionBadge,
  EventType,
  GamificationStats,
  LandsharkLevel,
  OnboardingQuizInput,
  OnboardingShockReport,
  PetEvent,
  PetProfile,
  RankBadge,
  ReportGrade,
  TriggerReason,
  WeeklyReportCard,
} from './types.js';
import {
  addDaysToIso,
  clamp,
  DAY_MS,
  getAgeInWeeks,
  HOUR_MS,
  MINUTE_MS,
  roundTo,
  toIsoDate,
  WEEK_MS,
} from './utils.js';

export const CARPET_ACCIDENT_COST_USD = 45;
export const CARPET_ACCIDENT_COST_TRY = 1500;

const OUTDOOR_SUCCESS_TYPES: ReadonlySet<EventType> = new Set([
  'pee_outdoor',
  'poop_outdoor',
]);

const INDOOR_ACCIDENT_TYPES: ReadonlySet<EventType> = new Set([
  'pee_indoor',
  'poop_indoor',
  'accident',
]);

export const RANK_BADGES: ReadonlyArray<RankBadge> = [
  {
    id: 'puddle_rookie',
    nameEN: 'Puddle Rookie',
    nameTR: 'Pati Çaylağı',
    minXp: 0,
    emoji: '🐾',
    descriptionEN: 'Just getting started—learning your companion\'s daily rhythm.',
    descriptionTR: 'Yeni başlangıç—dostunuzun günlük ritmini keşfediyorsunuz.',
  },
  {
    id: 'grass_scout',
    nameEN: 'Grass Scout',
    nameTR: 'Çim Kaşifi',
    minXp: 150,
    emoji: '🌱',
    descriptionEN: 'Catching Golden Windows and building daily care momentum.',
    descriptionTR: 'Altın Pencereleri ustaca yakalıyor, günlük bakım ritmi kuruyorsunuz.',
  },
  {
    id: 'carpet_guardian',
    nameEN: 'Carpet Guardian',
    nameTR: 'Halı Koruyucusu',
    minXp: 450,
    emoji: '🛡️',
    descriptionEN: 'Keeping home spotless while hitting daily care goals every week.',
    descriptionTR: 'Evi tertemiz tutarken her hafta günlük bakım hedeflerine ulaşıyorsunuz.',
  },
  {
    id: 'sweetspot_sniper',
    nameEN: 'SweetSpot Sniper',
    nameTR: 'Nişancı Pati',
    minXp: 1000,
    emoji: '🎯',
    descriptionEN: 'Pinpoint timing across meals, hydration, walks, play, and rest.',
    descriptionTR: 'Mama, su, yürüyüş, oyun ve uyku arasında kusursuz zamanlama.',
  },
  {
    id: 'nap_whisperer',
    nameEN: 'Nap Whisperer',
    nameTR: 'Uyku Fısıldayıcısı',
    minXp: 2000,
    emoji: '🌙',
    descriptionEN: 'Mastered calm rest schedules and tamed overtired zoomies.',
    descriptionTR: 'Düzenli uyku ritmiyle aşırı yorgunluk ve gece koşturmalarını yendiniz.',
  },
  {
    id: 'pack_alpha',
    nameEN: 'Pack Leader',
    nameTR: 'Sürü Lideri',
    minXp: 3500,
    emoji: '🏆',
    descriptionEN: 'Rock-solid rhythm across days, nights, and family handoffs.',
    descriptionTR: 'Gece gündüz ve aile devirlerinde kaya gibi sağlam rutin.',
  },
  {
    id: 'golden_bladder_master',
    nameEN: 'Golden Companion Master',
    nameTR: 'Altın Pati Ustası',
    minXp: 6000,
    emoji: '👑',
    descriptionEN: 'Legendary lifelong companion mastery for dogs and cats!',
    descriptionTR: 'Kedi ve köpek bakımında efsanevi ömür boyu ustalık!',
  },
];

export function getRankForXp(xp: number): {
  currentRank: RankBadge;
  nextRank: RankBadge | null;
  xpToNextRank: number;
  rankProgressPercent: number;
  unlockedBadges: RankBadge[];
} {
  const safeXp = Math.max(0, Math.round(xp));
  const unlockedBadges = RANK_BADGES.filter((b) => safeXp >= b.minXp);
  const currentRank = unlockedBadges[unlockedBadges.length - 1] ?? RANK_BADGES[0];
  const currentIndex = RANK_BADGES.findIndex((b) => b.id === currentRank.id);
  const nextRank = currentIndex < RANK_BADGES.length - 1 ? RANK_BADGES[currentIndex + 1] : null;

  if (!nextRank) {
    return {
      currentRank,
      nextRank: null,
      xpToNextRank: 0,
      rankProgressPercent: 100,
      unlockedBadges,
    };
  }

  const span = Math.max(1, nextRank.minXp - currentRank.minXp);
  const gained = safeXp - currentRank.minXp;
  const rankProgressPercent = Math.round(clamp((gained / span) * 100, 0, 100));

  return {
    currentRank,
    nextRank,
    xpToNextRank: Math.max(0, nextRank.minXp - safeXp),
    rankProgressPercent,
    unlockedBadges,
  };
}

/**
 * Computes holistic Companion XP, Levels, Clean Carpet Streak, Carpet Insurance Saved,
 * Walk/Play streaks, Sniper Accuracy %, Rank Badges, and Companion Badges.
 */
export function calculateGamificationStats(
  events: ReadonlyArray<PetEvent>,
  now: number = Date.now(),
  profile?: PetProfile,
): GamificationStats {
  const pastEvents = events
    .filter((ev) => ev.timestamp <= now)
    .sort((a, b) => a.timestamp - b.timestamp);

  let totalOutdoorSuccesses = 0;
  let totalAccidents = 0;
  let completedNaps = 0;
  let totalWalkSessions = 0;
  let totalWalkMinutes = 0;
  let totalWalkKm = 0;
  let totalPlaySessions = 0;
  let totalPlayMinutes = 0;
  let totalLitterCleans = 0;
  let totalMealsLogged = 0;
  let totalWaterLogs = 0;
  let careBonusLogs = 0;
  let otherLogs = 0;
  const accidentTimestamps: number[] = [];

  for (const ev of pastEvents) {
    if (OUTDOOR_SUCCESS_TYPES.has(ev.type)) {
      totalOutdoorSuccesses++;
    } else if (INDOOR_ACCIDENT_TYPES.has(ev.type)) {
      totalAccidents++;
      accidentTimestamps.push(ev.timestamp);
    } else if (ev.type === 'nap_end') {
      completedNaps++;
    } else if (ev.type === 'walk' || ev.type === 'walk_end') {
      totalWalkSessions++;
      const mins = ev.durationMinutes && ev.durationMinutes > 0 ? ev.durationMinutes : 20;
      totalWalkMinutes += Math.round(mins);
      totalWalkKm = roundTo(
        totalWalkKm + (ev.distanceKm !== undefined ? ev.distanceKm : (mins / 60) * 3.4),
        2,
      );
    } else if (ev.type === 'play_session' || ev.type === 'play_end') {
      totalPlaySessions++;
      const mins = ev.durationMinutes && ev.durationMinutes > 0 ? ev.durationMinutes : 15;
      totalPlayMinutes += Math.round(mins);
    } else if (ev.type === 'litter_clean') {
      totalLitterCleans++;
    } else if (ev.type === 'grooming' || ev.type === 'medication') {
      careBonusLogs++;
    } else if (ev.type === 'meal') {
      totalMealsLogged++;
      otherLogs++;
    } else if (ev.type === 'water') {
      totalWaterLogs++;
      otherLogs++;
    } else {
      otherLogs++;
    }
  }

  const totalPottyEvents = totalOutdoorSuccesses + totalAccidents;
  const sniperAccuracyPercent =
    totalPottyEvents > 0
      ? Math.round((totalOutdoorSuccesses / totalPottyEvents) * 100)
      : 100;

  // Clean Carpet Streak: time since last accident (or since first logged event if zero accidents)
  let cleanCarpetStreakHours = 0;
  if (pastEvents.length > 0) {
    const streakAnchor =
      accidentTimestamps.length > 0
        ? accidentTimestamps[accidentTimestamps.length - 1]
        : pastEvents[0].timestamp;
    cleanCarpetStreakHours = Math.max(0, roundTo((now - streakAnchor) / HOUR_MS, 1));
  }
  const cleanCarpetStreakDays = Math.floor(cleanCarpetStreakHours / 24);

  // Longest accident-free span across history
  let longestStreakMs = 0;
  if (pastEvents.length > 0) {
    const boundaries = [pastEvents[0].timestamp, ...accidentTimestamps, now];
    for (let i = 1; i < boundaries.length; i++) {
      const span = Math.max(0, boundaries[i] - boundaries[i - 1]);
      if (span > longestStreakMs) longestStreakMs = span;
    }
  }
  const longestStreakDays = Math.max(
    cleanCarpetStreakDays,
    Math.floor(longestStreakMs / DAY_MS),
  );

  // Carpet Insurance Saved ($45 per avoided indoor accident / outdoor potty catch)
  const carpetInsuranceSavedUsd = totalOutdoorSuccesses * CARPET_ACCIDENT_COST_USD;
  const carpetInsuranceSavedTry = totalOutdoorSuccesses * CARPET_ACCIDENT_COST_TRY;

  let walkOrPlayStreakDays = 0;
  let companionBadges: CompanionBadge[] = [];
  if (profile) {
    const activity = calculateWalkGoalProgress(profile, pastEvents, now);
    walkOrPlayStreakDays = activity.currentStreakDays;
    companionBadges = evaluateCompanionBadges(profile, pastEvents, now);
  }

  // Holistic XP formula (preserves legacy puppy event XP + rewards walks, play, litter & care)
  const xp =
    totalOutdoorSuccesses * 25 +
    completedNaps * 15 +
    totalWalkSessions * 25 +
    totalPlaySessions * 20 +
    totalLitterCleans * 20 +
    careBonusLogs * 15 +
    otherLogs * 5 +
    cleanCarpetStreakDays * 40 +
    walkOrPlayStreakDays * 25;

  const rankInfo = getRankForXp(xp);
  const levelInfo = getCompanionLevel(xp);

  return {
    cleanCarpetStreakHours,
    cleanCarpetStreakDays,
    longestStreakDays,
    totalOutdoorSuccesses,
    totalAccidents,
    totalPottyEvents,
    sniperAccuracyPercent,
    carpetInsuranceSavedUsd,
    carpetInsuranceSavedTry,
    xp,
    currentRank: rankInfo.currentRank,
    nextRank: rankInfo.nextRank,
    xpToNextRank: rankInfo.xpToNextRank,
    rankProgressPercent: rankInfo.rankProgressPercent,
    unlockedBadges: rankInfo.unlockedBadges,
    level: levelInfo.level,
    levelInfo,
    totalWalkMinutes,
    totalWalkKm,
    totalPlayMinutes,
    totalPlaySessions,
    totalLitterCleans,
    totalMealsLogged,
    totalWaterLogs,
    walkOrPlayStreakDays,
    companionBadges,
  };
}

function getGradeForAccuracy(
  accuracy: number,
  outdoorTrips: number,
  species: 'dog' | 'cat',
  activityMinutes: number,
  litterCleans: number,
): ReportGrade {
  if (species === 'cat') {
    const catScore =
      Math.min(100, (activityMinutes / 140) * 60 + (litterCleans / 5) * 40);
    if (catScore >= 92) return 'S';
    if (catScore >= 82) return 'A+';
    if (catScore >= 70) return 'A';
    if (catScore >= 55) return 'B+';
    if (catScore >= 40) return 'B';
    return 'C';
  }

  if (outdoorTrips === 0 && activityMinutes === 0) return 'B';
  if (accuracy >= 96 && (outdoorTrips >= 14 || activityMinutes >= 180)) return 'S';
  if (accuracy >= 90) return 'A+';
  if (accuracy >= 82) return 'A';
  if (accuracy >= 72) return 'B+';
  if (accuracy >= 60) return 'B';
  return 'C';
}

function detectMostCommonTriggerBeforeAccidents(
  events: ReadonlyArray<PetEvent>,
): TriggerReason {
  const counts: Record<string, number> = {
    woke_from_nap: 0,
    drank_water: 0,
    ate_meal: 0,
    finished_play: 0,
  };

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (!INDOOR_ACCIDENT_TYPES.has(ev.type)) continue;

    for (let j = i - 1; j >= 0; j--) {
      const prev = events[j];
      const deltaMin = (ev.timestamp - prev.timestamp) / MINUTE_MS;
      if (deltaMin > 35) break;

      if (prev.type === 'nap_end') counts.woke_from_nap++;
      else if (prev.type === 'water') counts.drank_water++;
      else if (prev.type === 'meal') counts.ate_meal++;
      else if (prev.type === 'play_end' || prev.type === 'play_session') {
        counts.finished_play++;
      }
    }
  }

  let best: TriggerReason = 'woke_from_nap';
  let bestCount = 0;
  for (const [reason, count] of Object.entries(counts)) {
    if (count > bestCount) {
      bestCount = count;
      best = reason as TriggerReason;
    }
  }
  return best;
}

/**
 * Builds the viral 9:16 Weekly Shareable Report Card summary for Dogs & Cats
 * from the past 7 days of companion events.
 */
export function generateWeeklyReportCard(
  profile: PetProfile,
  events: ReadonlyArray<PetEvent>,
  now: number = Date.now(),
): WeeklyReportCard {
  const breed = getBreedById(profile.breedId);
  const species = resolvePetSpecies(profile);
  const ageInWeeks = profile.ageInWeeks ?? getAgeInWeeks(profile.birthDateIso, now);
  const weekStart = now - WEEK_MS;

  const weekEvents = events
    .filter((ev) => ev.timestamp >= weekStart && ev.timestamp <= now)
    .sort((a, b) => a.timestamp - b.timestamp);

  const allStats = calculateGamificationStats(events, now, profile);
  const weekStats = calculateGamificationStats(weekEvents, now, profile);
  const walkProgress = calculateWalkGoalProgress(profile, events, now);

  // Calculate average completed nap duration this week
  const napDurations: number[] = [];
  let pendingNapStart: number | null = null;
  for (const ev of weekEvents) {
    if (ev.type === 'nap_start') {
      pendingNapStart = ev.timestamp;
    } else if (ev.type === 'nap_end') {
      if (ev.durationMinutes && ev.durationMinutes > 0) {
        napDurations.push(ev.durationMinutes);
      } else if (pendingNapStart !== null) {
        const mins = Math.round((ev.timestamp - pendingNapStart) / MINUTE_MS);
        if (mins >= 10 && mins <= 360) {
          napDurations.push(mins);
        }
      }
      pendingNapStart = null;
    }
  }

  const napsCompleted = napDurations.length;
  const avgNapMinutes =
    napsCompleted > 0
      ? Math.round(napDurations.reduce((acc, m) => acc + m, 0) / napsCompleted)
      : 0;

  const totalActivityMinutes = walkProgress.weeklyCompletedMinutes;
  const totalWalkKm = walkProgress.weeklyCompletedKm;
  const grade = getGradeForAccuracy(
    weekStats.sniperAccuracyPercent,
    weekStats.totalOutdoorSuccesses,
    species,
    totalActivityMinutes,
    weekStats.totalLitterCleans,
  );
  const topTriggerReason = detectMostCommonTriggerBeforeAccidents(weekEvents);

  const averageVitalityScore = Math.round(
    clamp(
      (Math.min(100, walkProgress.weeklyProgressPercent) * 0.35) +
        (weekStats.sniperAccuracyPercent * 0.3) +
        (Math.min(100, (weekStats.totalMealsLogged / 14) * 100) * 0.2) +
        (Math.min(100, ((weekStats.totalWaterLogs + weekStats.totalLitterCleans) / 10) * 100) * 0.15),
      25,
      100,
    ),
  );

  let headlineEN: string;
  let headlineTR: string;
  let funFactEN: string;
  let funFactTR: string;

  if (species === 'cat') {
    headlineEN =
      totalActivityMinutes >= walkProgress.weeklyGoalMinutes * 0.8
        ? `${profile.name} crushed ${totalActivityMinutes} min of feline play & enrichment!`
        : `${profile.name} stayed purring with ${weekStats.totalLitterCleans} fresh litter checks!`;
    headlineTR =
      totalActivityMinutes >= walkProgress.weeklyGoalMinutes * 0.8
        ? `${profile.name} bu hafta ${totalActivityMinutes} dk kedi oyunu ve zenginleştirme hedefine ulaştı!`
        : `${profile.name} ${weekStats.totalLitterCleans} tertemiz kum bakımıyla huzurlu bir hafta geçirdi!`;
    funFactEN = `Logged ${weekStats.totalMealsLogged} meals, ${weekStats.totalWaterLogs} hydration boosts & reached Companion Lv.${allStats.level}.`;
    funFactTR = `Bu hafta ${weekStats.totalMealsLogged} öğün, ${weekStats.totalWaterLogs} su kaydı tutuldu ve Seviye ${allStats.level} olundu.`;
  } else {
    headlineEN =
      weekStats.totalAccidents === 0 && weekStats.totalOutdoorSuccesses > 0
        ? `${profile.name} kept a 100% spotless carpet all week!`
        : weekStats.sniperAccuracyPercent >= 85
          ? `${profile.name} crushed ${weekStats.sniperAccuracyPercent}% outdoor sniper accuracy!`
          : `${profile.name} leveled up with ${weekStats.totalOutdoorSuccesses} outdoor wins!`;

    headlineTR =
      weekStats.totalAccidents === 0 && weekStats.totalOutdoorSuccesses > 0
        ? `${profile.name} tüm hafta boyunca %100 tertemiz halı rekoru kırdı!`
        : weekStats.sniperAccuracyPercent >= 85
          ? `${profile.name} %${weekStats.sniperAccuracyPercent} dış mekan isabetiyle harika bir hafta geçirdi!`
          : `${profile.name} bu hafta ${weekStats.totalOutdoorSuccesses} dış mekan başarısıyla seviye atladı!`;

    funFactEN =
      totalWalkKm > 0
        ? `Walked ${totalWalkKm} km (${totalActivityMinutes}m) & saved ~$${weekStats.carpetInsuranceSavedUsd} in carpet disasters.`
        : `Saved an estimated $${weekStats.carpetInsuranceSavedUsd} in carpet disasters this week.`;
    funFactTR =
      totalWalkKm > 0
        ? `${totalWalkKm} km (${totalActivityMinutes} dk) yürüyüş yaptı ve ~${weekStats.carpetInsuranceSavedTry.toLocaleString('tr-TR')} TL halı masrafından kurtuldunuz.`
        : `Bu hafta tahmini ${weekStats.carpetInsuranceSavedTry.toLocaleString('tr-TR')} TL halı temizleme masrafından kurtuldunuz.`;
  }

  return {
    petName: profile.name,
    puppyName: profile.name,
    species,
    breedId: breed.id,
    breedNameEN: breed.nameEN,
    breedNameTR: breed.nameTR,
    ageInWeeks,
    weekStartIso: toIsoDate(weekStart),
    weekEndIso: toIsoDate(now),
    outdoorTrips: weekStats.totalOutdoorSuccesses,
    accidents: weekStats.totalAccidents,
    sniperAccuracyPercent: weekStats.sniperAccuracyPercent,
    cleanCarpetStreakDays: allStats.cleanCarpetStreakDays,
    carpetInsuranceSavedUsd: weekStats.carpetInsuranceSavedUsd,
    carpetInsuranceSavedTry: weekStats.carpetInsuranceSavedTry,
    napsCompleted,
    avgNapMinutes,
    totalActivityMinutes,
    totalWalkKm,
    mealsLogged: weekStats.totalMealsLogged,
    waterLogsCount: weekStats.totalWaterLogs,
    litterCleans: weekStats.totalLitterCleans,
    averageVitalityScore,
    companionLevel: allStats.level,
    rankBadge: allStats.currentRank,
    grade,
    headlineEN,
    headlineTR,
    funFactEN,
    funFactTR,
    topTriggerReason,
  };
}

/**
 * Generates the high-converting Onboarding Blueprint / Shock Report for both Dogs and Cats.
 */
export function generateOnboardingShockReport(
  input: OnboardingQuizInput,
): OnboardingShockReport {
  const now = input.now ?? Date.now();
  const breed = getBreedById(input.breedId);
  const species = input.species ?? breed.species;
  const ageInWeeks = clamp(input.ageInWeeks, 6, 104);
  const accidentsPerWeek = clamp(Math.round(input.accidentsPerWeek), 0, 50);
  const nightWakeups = clamp(Math.round(input.nightWakeups), 0, 6);
  const householdSize = clamp(Math.round(input.householdSize), 1, 10);

  const activityGoal = getDailyActivityGoal({
    species,
    breedId: breed.id,
    ageInWeeks,
  });

  const dayHold = getBaseDaytimePeeMinutes(ageInWeeks) * breed.bladderMultiplier;
  const awakeDayMinutes = 15 * 60;
  const daytimeTrips =
    species === 'cat'
      ? 2 // Twice-daily litter freshness checks
      : clamp(Math.ceil(awakeDayMinutes / Math.max(35, dayHold)), 4, 16);
  const overnightBreaks =
    species === 'cat'
      ? 0
      : Math.max(nightWakeups, getOvernightPottyBreakCount(ageInWeeks, breed.id));
  const dailyPottyTripsNeeded = daytimeTrips + overnightBreaks;
  const weeklyPottyTripsNeeded = dailyPottyTripsNeeded * 7;

  const estimatedMonthlyCarpetRiskUsd = Math.max(
    CARPET_ACCIDENT_COST_USD,
    accidentsPerWeek * 4 * CARPET_ACCIDENT_COST_USD,
  );
  const estimatedMonthlyCarpetRiskTry = Math.max(
    CARPET_ACCIDENT_COST_TRY,
    accidentsPerWeek * 4 * CARPET_ACCIDENT_COST_TRY,
  );

  let topAccidentTrigger: TriggerReason;
  let topAccidentTriggerEN: string;
  let topAccidentTriggerTR: string;

  if (species === 'cat') {
    if (accidentsPerWeek > 0) {
      topAccidentTrigger = 'litter_overdue';
      topAccidentTriggerEN = 'Unscooped litter box (>12h) or low daily hydration';
      topAccidentTriggerTR = '12 saatten uzun temizlenmemiş kum kabı veya düşük su tüketimi';
    } else {
      topAccidentTrigger = 'finished_play';
      topAccidentTriggerEN = '3 AM zoomies from skipped pre-dinner hunt play';
      topAccidentTriggerTR = 'Akşam yemeği öncesi av oyunu atlandığında gece 3 koşturmaları';
    }
  } else if (ageInWeeks <= 14) {
    topAccidentTrigger = 'woke_from_nap';
    topAccidentTriggerEN = 'First 5 minutes after waking up from a nap';
    topAccidentTriggerTR = 'Uykudan uyandıktan sonraki ilk 5 dakika';
  } else if (input.bitingSeverity === 'high') {
    topAccidentTrigger = 'finished_play';
    topAccidentTriggerEN = '10 minutes after intense zoomies & Landshark play';
    topAccidentTriggerTR = 'Hareketli oyun ve ısırma ataklarından 10 dakika sonra';
  } else if (breed.sizeClass === 'large' || breed.sizeClass === 'giant') {
    topAccidentTrigger = 'drank_water';
    topAccidentTriggerEN = '15–20 minutes after gulping water';
    topAccidentTriggerTR = 'Su içtikten 15–20 dakika sonra';
  } else {
    topAccidentTrigger = 'ate_meal';
    topAccidentTriggerEN = '15–20 minutes after meals (gastrocolic reflex)';
    topAccidentTriggerTR = 'Mama yedikten 15–20 dakika sonra';
  }

  const difficultyPenalty =
    breed.pottyDifficulty === 'challenging'
      ? 3
      : breed.pottyDifficulty === 'moderate'
        ? 1.5
        : 0;
  const ageBaseWeeks = ageInWeeks < 14 ? 7 : ageInWeeks < 22 ? 5 : 3;
  const accidentFactor = Math.min(4, Math.floor(accidentsPerWeek / 4));
  const householdCoordinationFactor = householdSize > 2 ? 1 : 0;

  const weeksToReliableControl =
    species === 'cat'
      ? Math.round(clamp(2 + accidentFactor, 2, 6))
      : Math.round(
          clamp(
            ageBaseWeeks + difficultyPenalty + accidentFactor + householdCoordinationFactor,
            3,
            14,
          ),
        );
  const weeksSavedWithPawPulse = Math.max(2, Math.round(weeksToReliableControl * 0.45));
  const projectedPottyTrainedDateIso = addDaysToIso(
    toIsoDate(now),
    weeksToReliableControl * 7,
  );

  const sleepDeprivationHoursPerWeek = roundTo(nightWakeups * 0.65 * 7, 1);

  const landsharkRiskLevel: LandsharkLevel =
    input.bitingSeverity === 'high'
      ? 'full_landshark'
      : input.bitingSeverity === 'medium'
        ? 'nippy'
        : ageInWeeks <= 16
          ? 'wiggly'
          : 'angel';

  const personalizedSummaryEN =
    species === 'cat'
      ? `At ${ageInWeeks} weeks, a ${breed.nameEN} like ${input.puppyName} thrives on ${activityGoal.dailyGoalMinutes} min/day of interactive play, measured wet+dry hydration, and 2x daily litter freshness checks.`
      : `At ${ageInWeeks} weeks, a ${breed.nameEN} like ${input.puppyName} needs ~${dailyPottyTripsNeeded} timed trips/day and ${activityGoal.dailyGoalMinutes}m daily activity. ` +
        `With SweetSpot™ trigger countdowns${householdSize > 1 ? ` synced across your ${householdSize}-person pack` : ''}, ` +
        `you can reach reliable potty control around ${projectedPottyTrainedDateIso}—cutting ~${weeksSavedWithPawPulse} weeks off guesswork.`;

  const personalizedSummaryTR =
    species === 'cat'
      ? `${ageInWeeks} haftalık bir ${breed.nameTR} olan ${input.puppyName}, günde ${activityGoal.dailyGoalMinutes} dk etkileşimli oyun, ölçülü su+mama dengesi ve günde 2 kez kum kabı bakımıyla harika bir ritme ulaşır.`
      : `${ageInWeeks} haftalık bir ${breed.nameTR} olan ${input.puppyName} günde yaklaşık ${dailyPottyTripsNeeded} zamanlı çıkış ve ${activityGoal.dailyGoalMinutes} dk aktiviteye ihtiyaç duyar. ` +
        `SweetSpot™ tetikleyici sayaçları${householdSize > 1 ? ` ve ${householdSize} kişilik Aile Senkronizasyonu` : ''} ile ` +
        `tahmini ${projectedPottyTrainedDateIso} civarında düzenli tuvalet kontrolüne ulaşabilir, ~${weeksSavedWithPawPulse} hafta kazanabilirsiniz.`;

  return {
    species,
    petName: input.puppyName,
    puppyName: input.puppyName,
    breedId: breed.id,
    breedNameEN: breed.nameEN,
    breedNameTR: breed.nameTR,
    ageInWeeks,
    dailyPottyTripsNeeded,
    weeklyPottyTripsNeeded,
    dailyActivityGoalMinutes: activityGoal.dailyGoalMinutes,
    estimatedMonthlyCarpetRiskUsd,
    estimatedMonthlyCarpetRiskTry,
    topAccidentTrigger,
    topAccidentTriggerEN,
    topAccidentTriggerTR,
    projectedPottyTrainedDateIso,
    weeksToReliableControl,
    weeksSavedWithPawPulse,
    sleepDeprivationHoursPerWeek,
    landsharkRiskLevel,
    personalizedSummaryEN,
    personalizedSummaryTR,
  };
}
