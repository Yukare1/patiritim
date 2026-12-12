import { getBreedById, resolvePetSpecies } from './breeds.js';
import { calculateNutritionSummary } from './nutritionEngine.js';
import type {
  ActivityLevel,
  CompanionBadge,
  CompanionBadgeId,
  CompanionLevelInfo,
  DailyQuest,
  EventType,
  PetEvent,
  PetProfile,
  PetSpecies,
  WalkGoalDay,
  WalkGoalProgress,
} from './types.js';
import { clamp, DAY_MS, getAgeInWeeks, MINUTE_MS, roundTo, toIsoDate } from './utils.js';

const WALK_EVENT_TYPES: ReadonlySet<EventType> = new Set(['walk', 'walk_end']);
const PLAY_EVENT_TYPES: ReadonlySet<EventType> = new Set(['play_session', 'play_end']);
const OUTDOOR_POTTY_TYPES: ReadonlySet<EventType> = new Set(['pee_outdoor', 'poop_outdoor']);
const ACCIDENT_TYPES: ReadonlySet<EventType> = new Set([
  'pee_indoor',
  'poop_indoor',
  'accident',
]);

export interface DailyActivityGoal {
  species: PetSpecies;
  activityMode: 'walk' | 'play';
  dailyGoalMinutes: number;
  dailyGoalKm: number;
  dailySessionsGoal: number;
}

function getLocalStartOfDayMs(timestampMs: number): number {
  const d = new Date(timestampMs);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function getLocalDateKey(timestampMs: number): string {
  const d = new Date(timestampMs);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getActivityAdjustmentFactor(
  override: ActivityLevel | undefined,
  breedDefault: ActivityLevel,
): number {
  if (!override || override === breedDefault) return 1.0;
  const rank: Record<ActivityLevel, number> = { low: 0, moderate: 1, high: 2 };
  const diff = rank[override] - rank[breedDefault];
  return clamp(1 + diff * 0.2, 0.75, 1.35);
}

/**
 * Calibrates daily walk (dog) or interactive play/enrichment (cat) goals
 * by species, breed energy class, and age.
 */
export function getDailyActivityGoal(input: {
  species?: PetSpecies;
  breedId: string;
  ageInWeeks: number;
  activityLevel?: ActivityLevel;
  dailyWalkGoalMinutes?: number;
  dailyWalkGoalKm?: number;
  dailyPlaySessionsGoal?: number;
}): DailyActivityGoal {
  const breed = getBreedById(input.breedId);
  const species = input.species ?? breed.species;
  const ageInWeeks = clamp(input.ageInWeeks, 6, 900);
  const adj = getActivityAdjustmentFactor(input.activityLevel, breed.activityLevel);

  if (species === 'cat') {
    let ageFactor = 1.0;
    if (ageInWeeks < 26) {
      ageFactor = 1.15; // Kittens love short energetic bursts
    } else if (ageInWeeks >= 520) {
      ageFactor = 0.7; // Senior cats prefer gentle shorter sessions
    }

    const computedMinutes = clamp(
      Math.round(breed.dailyExerciseMinutes * ageFactor * adj),
      15,
      75,
    );
    const dailyGoalMinutes = clamp(
      Math.round(input.dailyWalkGoalMinutes ?? computedMinutes),
      10,
      120,
    );
    const dailySessionsGoal = clamp(
      Math.round(input.dailyPlaySessionsGoal ?? (dailyGoalMinutes >= 40 ? 3 : 2)),
      1,
      6,
    );

    return {
      species: 'cat',
      activityMode: 'play',
      dailyGoalMinutes,
      dailyGoalKm: roundTo(Math.max(0, input.dailyWalkGoalKm ?? 0), 1),
      dailySessionsGoal,
    };
  }

  // Dog walk goal (joint-safe for young puppies, energetic for adults, gentler for seniors)
  const seniorAgeWeeks =
    breed.sizeClass === 'giant' ? 312 : breed.sizeClass === 'large' ? 364 : 416;
  let computedMinutes: number;
  if (ageInWeeks < 16) {
    // 5-minute-per-month-of-age joint-safe guideline x 2 short sessions
    computedMinutes = clamp(Math.round(ageInWeeks * 1.6), 15, 30);
  } else if (ageInWeeks < 26) {
    computedMinutes = Math.round(breed.dailyExerciseMinutes * 0.68);
  } else if (ageInWeeks < breed.adultAgeWeeks) {
    computedMinutes = Math.round(breed.dailyExerciseMinutes * 0.88);
  } else if (ageInWeeks >= seniorAgeWeeks) {
    computedMinutes = Math.round(breed.dailyExerciseMinutes * 0.7);
  } else {
    computedMinutes = breed.dailyExerciseMinutes;
  }

  const dailyGoalMinutes = clamp(
    Math.round(input.dailyWalkGoalMinutes ?? computedMinutes * adj),
    15,
    180,
  );

  const avgSpeedKmh =
    ageInWeeks < 16 || ageInWeeks >= seniorAgeWeeks
      ? 2.8
      : breed.sizeClass === 'toy' || breed.sizeClass === 'small'
        ? 3.1
        : breed.sizeClass === 'medium'
          ? 3.6
          : 4.0;

  const dailyGoalKm = roundTo(
    Math.max(0.5, input.dailyWalkGoalKm ?? (dailyGoalMinutes / 60) * avgSpeedKmh),
    1,
  );
  const dailySessionsGoal = clamp(
    Math.round(input.dailyPlaySessionsGoal ?? (dailyGoalMinutes >= 60 ? 3 : 2)),
    1,
    5,
  );

  return {
    species: 'dog',
    activityMode: 'walk',
    dailyGoalMinutes,
    dailyGoalKm,
    dailySessionsGoal,
  };
}

interface ParsedActivitySession {
  timestamp: number;
  dateKey: string;
  kind: 'walk' | 'play';
  minutes: number;
  distanceKm: number;
}

function parseCompletedActivitySessions(
  sortedEvents: ReadonlyArray<PetEvent>,
  species: PetSpecies,
): ParsedActivitySession[] {
  const sessions: ParsedActivitySession[] = [];
  let pendingWalkStart: number | null = null;
  let pendingPlayStart: number | null = null;

  for (const ev of sortedEvents) {
    if (ev.type === 'walk_start') {
      pendingWalkStart = ev.timestamp;
      continue;
    }
    if (ev.type === 'play_start') {
      pendingPlayStart = ev.timestamp;
      continue;
    }

    if (WALK_EVENT_TYPES.has(ev.type)) {
      let minutes = ev.durationMinutes && ev.durationMinutes > 0 ? ev.durationMinutes : 0;
      if (minutes <= 0 && pendingWalkStart !== null) {
        const diff = Math.round((ev.timestamp - pendingWalkStart) / MINUTE_MS);
        if (diff >= 1 && diff <= 240) {
          minutes = diff;
        }
      }
      if (minutes <= 0) {
        minutes = species === 'cat' ? 15 : 20;
      }

      const distanceKm =
        ev.distanceKm !== undefined && ev.distanceKm >= 0
          ? ev.distanceKm
          : species === 'dog'
            ? roundTo((minutes / 60) * 3.4, 2)
            : roundTo((minutes / 60) * 1.2, 2);

      sessions.push({
        timestamp: ev.timestamp,
        dateKey: getLocalDateKey(ev.timestamp),
        kind: 'walk',
        minutes: Math.round(minutes),
        distanceKm: roundTo(distanceKm, 2),
      });
      pendingWalkStart = null;
      continue;
    }

    if (PLAY_EVENT_TYPES.has(ev.type)) {
      let minutes = ev.durationMinutes && ev.durationMinutes > 0 ? ev.durationMinutes : 0;
      if (minutes <= 0 && pendingPlayStart !== null) {
        const diff = Math.round((ev.timestamp - pendingPlayStart) / MINUTE_MS);
        if (diff >= 1 && diff <= 180) {
          minutes = diff;
        }
      }
      if (minutes <= 0) {
        minutes = species === 'cat' ? 15 : 12;
      }

      sessions.push({
        timestamp: ev.timestamp,
        dateKey: getLocalDateKey(ev.timestamp),
        kind: 'play',
        minutes: Math.round(minutes),
        distanceKm: ev.distanceKm !== undefined && ev.distanceKm > 0 ? roundTo(ev.distanceKm, 2) : 0,
      });
      pendingPlayStart = null;
    }
  }

  return sessions;
}

/**
 * Computes daily & weekly Walk/Play goal progress, active timer state, streaks,
 * next due reminder timestamp, and 7-day chart history.
 */
export function calculateWalkGoalProgress(
  profile: PetProfile,
  events: ReadonlyArray<PetEvent>,
  now: number = Date.now(),
): WalkGoalProgress {
  const species = resolvePetSpecies(profile);
  const ageInWeeks = profile.ageInWeeks ?? getAgeInWeeks(profile.birthDateIso, now);
  const wakeTimeMinutes = profile.wakeTimeMinutes ?? 420;
  const bedTimeMinutes = profile.bedTimeMinutes ?? 1320;

  const goal = getDailyActivityGoal({
    species,
    breedId: profile.breedId,
    ageInWeeks,
    activityLevel: profile.activityLevel,
    dailyWalkGoalMinutes: profile.dailyWalkGoalMinutes,
    dailyWalkGoalKm: profile.dailyWalkGoalKm,
    dailyPlaySessionsGoal: profile.dailyPlaySessionsGoal,
  });

  const pastEvents = events
    .filter((ev) => ev.timestamp <= now)
    .sort((a, b) => a.timestamp - b.timestamp);

  // Detect active walk or play session (started within last 4 hours without matching end)
  let activeSessionStartedAt: number | null = null;
  for (let i = pastEvents.length - 1; i >= 0; i--) {
    const ev = pastEvents[i];
    if (WALK_EVENT_TYPES.has(ev.type) || PLAY_EVENT_TYPES.has(ev.type)) {
      break;
    }
    if (ev.type === 'walk_start' || ev.type === 'play_start') {
      const elapsedMin = (now - ev.timestamp) / MINUTE_MS;
      if (elapsedMin >= 0 && elapsedMin <= 240) {
        activeSessionStartedAt = ev.timestamp;
      }
      break;
    }
  }
  const isActiveSession = activeSessionStartedAt !== null;
  const activeSessionElapsedMinutes =
    activeSessionStartedAt !== null
      ? Math.max(0, Math.round((now - activeSessionStartedAt) / MINUTE_MS))
      : 0;

  const sessions = parseCompletedActivitySessions(pastEvents, species);

  // Group sessions by local calendar date key
  const byDay = new Map<string, { minutes: number; distanceKm: number; sessions: number }>();
  for (const s of sessions) {
    const prev = byDay.get(s.dateKey) ?? { minutes: 0, distanceKm: 0, sessions: 0 };
    byDay.set(s.dateKey, {
      minutes: prev.minutes + s.minutes,
      distanceKm: roundTo(prev.distanceKm + s.distanceKm, 2),
      sessions: prev.sessions + 1,
    });
  }

  const startOfToday = getLocalStartOfDayMs(now);
  const todayKey = getLocalDateKey(now);
  const todayStats = byDay.get(todayKey) ?? { minutes: 0, distanceKm: 0, sessions: 0 };

  // Include active elapsed minutes in live daily progress for responsiveness
  const dailyCompletedMinutes = todayStats.minutes + activeSessionElapsedMinutes;
  const dailyRemainingMinutes = Math.max(0, goal.dailyGoalMinutes - dailyCompletedMinutes);
  const dailyProgressPercent = Math.round(
    clamp((dailyCompletedMinutes / Math.max(1, goal.dailyGoalMinutes)) * 100, 0, 150),
  );
  const dailyCompletedKm = roundTo(todayStats.distanceKm, 2);
  const dailyCompletedSessions = todayStats.sessions;

  // Build 7-day history (oldest -> today)
  const dailyHistory: WalkGoalDay[] = [];
  let weeklyCompletedMinutes = 0;
  let weeklyCompletedKm = 0;
  let weeklyCompletedSessions = 0;
  const goalThresholdMinutes = Math.max(10, Math.round(goal.dailyGoalMinutes * 0.8));

  for (let offset = 6; offset >= 0; offset--) {
    const dayMs = startOfToday - offset * DAY_MS;
    const key = getLocalDateKey(dayMs);
    const stats = byDay.get(key) ?? { minutes: 0, distanceKm: 0, sessions: 0 };
    const minutes = offset === 0 ? dailyCompletedMinutes : stats.minutes;
    const goalMet = minutes >= goalThresholdMinutes;

    weeklyCompletedMinutes += minutes;
    weeklyCompletedKm = roundTo(weeklyCompletedKm + stats.distanceKm, 2);
    weeklyCompletedSessions += stats.sessions;

    dailyHistory.push({
      dateIso: toIsoDate(dayMs + 12 * 60 * MINUTE_MS),
      minutes,
      goalMinutes: goal.dailyGoalMinutes,
      distanceKm: roundTo(stats.distanceKm, 2),
      sessions: stats.sessions,
      goalMet,
    });
  }

  const weeklyGoalMinutes = goal.dailyGoalMinutes * 7;
  const weeklyProgressPercent = Math.round(
    clamp((weeklyCompletedMinutes / Math.max(1, weeklyGoalMinutes)) * 100, 0, 150),
  );

  // Compute current & longest daily activity streak (check up to 60 days back)
  let currentStreakDays = 0;
  const todayMet = dailyCompletedMinutes >= goalThresholdMinutes;
  const startOffset = todayMet ? 0 : 1;
  for (let offset = startOffset; offset < 60; offset++) {
    const key = getLocalDateKey(startOfToday - offset * DAY_MS);
    const stats = byDay.get(key);
    const mins = offset === 0 ? dailyCompletedMinutes : (stats?.minutes ?? 0);
    if (mins >= goalThresholdMinutes) {
      currentStreakDays++;
    } else {
      break;
    }
  }

  let longestStreakDays = currentStreakDays;
  let runningStreak = 0;
  for (let offset = 59; offset >= 0; offset--) {
    const key = getLocalDateKey(startOfToday - offset * DAY_MS);
    const stats = byDay.get(key);
    const mins = offset === 0 ? dailyCompletedMinutes : (stats?.minutes ?? 0);
    if (mins >= goalThresholdMinutes) {
      runningStreak++;
      if (runningStreak > longestStreakDays) {
        longestStreakDays = runningStreak;
      }
    } else {
      runningStreak = 0;
    }
  }

  // Next scheduled walk/play session slot
  const sessionSlots: number[] = [];
  const firstSlot = wakeTimeMinutes + (species === 'cat' ? 60 : 45);
  const lastSlot = Math.max(firstSlot + 180, bedTimeMinutes - 150);
  for (let i = 0; i < goal.dailySessionsGoal; i++) {
    const ratio = goal.dailySessionsGoal === 1 ? 0 : i / (goal.dailySessionsGoal - 1);
    sessionSlots.push(Math.round(firstSlot + ratio * (lastSlot - firstSlot)));
  }

  let nextActivityDueAt: number;
  if (dailyCompletedSessions < sessionSlots.length && dailyCompletedMinutes < goal.dailyGoalMinutes) {
    nextActivityDueAt = startOfToday + sessionSlots[dailyCompletedSessions] * MINUTE_MS;
  } else {
    nextActivityDueAt = startOfToday + DAY_MS + sessionSlots[0] * MINUTE_MS;
  }
  const minutesUntilNextActivity = Math.round((nextActivityDueAt - now) / MINUTE_MS);

  return {
    species,
    activityMode: goal.activityMode,
    dailyGoalMinutes: goal.dailyGoalMinutes,
    dailyCompletedMinutes,
    dailyRemainingMinutes,
    dailyProgressPercent,
    dailyGoalKm: goal.dailyGoalKm,
    dailyCompletedKm,
    dailySessionsGoal: goal.dailySessionsGoal,
    dailyCompletedSessions,
    weeklyGoalMinutes,
    weeklyCompletedMinutes,
    weeklyProgressPercent,
    weeklyCompletedKm,
    weeklyCompletedSessions,
    currentStreakDays,
    longestStreakDays,
    isActiveSession,
    activeSessionStartedAt,
    activeSessionElapsedMinutes,
    nextActivityDueAt,
    minutesUntilNextActivity,
    dailyHistory,
  };
}

/**
 * Computes Companion RPG level (1..50) from cumulative XP.
 */
export function getCompanionLevel(xp: number): CompanionLevelInfo {
  const safeXp = Math.max(0, Math.round(xp));
  const minXpForLevel = (lvl: number): number =>
    lvl <= 1 ? 0 : Math.round((60 * (lvl - 1) * (lvl + 1)) / 2);

  let level = 1;
  while (level < 50 && safeXp >= minXpForLevel(level + 1)) {
    level++;
  }

  const currentLevelMinXp = minXpForLevel(level);
  const nextLevelXp = level >= 50 ? currentLevelMinXp : minXpForLevel(level + 1);
  const xpToNextLevel = Math.max(0, nextLevelXp - safeXp);
  const span = Math.max(1, nextLevelXp - currentLevelMinXp);
  const progressPercent =
    level >= 50 ? 100 : Math.round(clamp(((safeXp - currentLevelMinXp) / span) * 100, 0, 100));

  let titleEN: string;
  let titleTR: string;
  if (level <= 2) {
    titleEN = 'New Companion';
    titleTR = 'Yeni Yol Arkadaşı';
  } else if (level <= 5) {
    titleEN = 'Rhythm Apprentice';
    titleTR = 'Ritim Çırağı';
  } else if (level <= 9) {
    titleEN = 'Daily Guardian';
    titleTR = 'Günlük Koruyucu';
  } else if (level <= 14) {
    titleEN = 'Vitality Coach';
    titleTR = 'Canlılık Koçu';
  } else if (level <= 24) {
    titleEN = 'Paws Whisperer';
    titleTR = 'Pati Fısıldayıcısı';
  } else {
    titleEN = 'Legendary Companion Master';
    titleTR = 'Efsanevi Pati Ustası';
  }

  return {
    level,
    xp: safeXp,
    currentLevelMinXp,
    nextLevelXp,
    xpToNextLevel,
    progressPercent,
    titleEN,
    titleTR,
  };
}

/**
 * Generates 4 species-tailored Daily Quests with live progress and XP rewards.
 */
export function generateDailyQuests(
  profile: PetProfile,
  events: ReadonlyArray<PetEvent>,
  now: number = Date.now(),
): DailyQuest[] {
  const species = resolvePetSpecies(profile);
  const activity = calculateWalkGoalProgress(profile, events, now);
  const nutrition = calculateNutritionSummary(profile, events, now);

  const startOfToday = getLocalStartOfDayMs(now);
  const todayEvents = events.filter((ev) => ev.timestamp >= startOfToday && ev.timestamp <= now);

  const quests: DailyQuest[] = [];

  // 1. Daily Walk (Dog) or Interactive Play (Cat) Quest
  if (species === 'dog') {
    quests.push({
      id: 'quest_daily_walk',
      category: 'activity',
      species: 'dog',
      titleEN: 'Complete Daily Walk Goal',
      titleTR: 'Günlük Yürüyüş Hedefini Tamamla',
      descriptionEN: `Reach ${activity.dailyGoalMinutes} min of outdoor walks today.`,
      descriptionTR: `Bugün toplam ${activity.dailyGoalMinutes} dk dış mekan yürüyüşüne ulaş.`,
      emoji: '🦮',
      currentValue: Math.min(activity.dailyCompletedMinutes, activity.dailyGoalMinutes),
      targetValue: activity.dailyGoalMinutes,
      unitEN: 'min',
      unitTR: 'dk',
      progressPercent: Math.min(100, activity.dailyProgressPercent),
      completed: activity.dailyCompletedMinutes >= activity.dailyGoalMinutes,
      xpReward: 40,
    });
  } else {
    quests.push({
      id: 'quest_daily_play',
      category: 'activity',
      species: 'cat',
      titleEN: 'Daily Hunt & Play Goal',
      titleTR: 'Günlük Av ve Oyun Hedefi',
      descriptionEN: `Log ${activity.dailyGoalMinutes} min of interactive wand or chase play today.`,
      descriptionTR: `Bugün ${activity.dailyGoalMinutes} dk etkileşimli olta veya kovalama oyunu oyna.`,
      emoji: '🪶',
      currentValue: Math.min(activity.dailyCompletedMinutes, activity.dailyGoalMinutes),
      targetValue: activity.dailyGoalMinutes,
      unitEN: 'min',
      unitTR: 'dk',
      progressPercent: Math.min(100, activity.dailyProgressPercent),
      completed: activity.dailyCompletedMinutes >= activity.dailyGoalMinutes,
      xpReward: 40,
    });
  }

  // 2. Hydration Quest
  quests.push({
    id: 'quest_hydration',
    category: 'hydration',
    species: 'both',
    titleEN: species === 'cat' ? 'Feline Hydration Boost' : 'Hit 100% Daily Hydration',
    titleTR: species === 'cat' ? 'Kedi Su Hedefini Tamamla' : 'Günlük Su Hedefine Ulaş',
    descriptionEN: `Reach ${nutrition.waterTargetMl} ml water intake today.`,
    descriptionTR: `Bugün ${nutrition.waterTargetMl} ml su tüketimine ulaş.`,
    emoji: '💧',
    currentValue: Math.min(nutrition.waterLoggedMl, nutrition.waterTargetMl),
    targetValue: nutrition.waterTargetMl,
    unitEN: 'ml',
    unitTR: 'ml',
    progressPercent: Math.min(100, nutrition.hydrationProgressPercent),
    completed: nutrition.waterLoggedMl >= nutrition.waterTargetMl,
    xpReward: species === 'cat' ? 35 : 30,
  });

  // 3. Balanced Meals Quest
  const mealsProgress = Math.round(
    clamp((nutrition.mealsLoggedToday / Math.max(1, nutrition.mealsTargetToday)) * 100, 0, 100),
  );
  quests.push({
    id: 'quest_meals',
    category: 'nutrition',
    species: 'both',
    titleEN: 'Balanced Meal Rhythm',
    titleTR: 'Dengeli Öğün Ritmi',
    descriptionEN: `Log all ${nutrition.mealsTargetToday} measured meals (~${nutrition.plan.dailyKcal} kcal).`,
    descriptionTR: `Günün ${nutrition.mealsTargetToday} ölçülü öğününü kaydet (~${nutrition.plan.dailyKcal} kcal).`,
    emoji: '🥣',
    currentValue: Math.min(nutrition.mealsLoggedToday, nutrition.mealsTargetToday),
    targetValue: nutrition.mealsTargetToday,
    unitEN: 'meals',
    unitTR: 'öğün',
    progressPercent: mealsProgress,
    completed: nutrition.mealsLoggedToday >= nutrition.mealsTargetToday,
    xpReward: 25,
  });

  // 4. Potty Mastery (Dog) or Litter Freshness (Cat) Quest
  if (species === 'dog') {
    const outdoorToday = todayEvents.filter((ev) => OUTDOOR_POTTY_TYPES.has(ev.type)).length;
    const accidentsToday = todayEvents.filter((ev) => ACCIDENT_TYPES.has(ev.type)).length;
    const targetWins = 3;
    const completed = outdoorToday >= targetWins && accidentsToday === 0;
    const pct = Math.round(clamp((outdoorToday / targetWins) * 100, 0, 100));
    quests.push({
      id: 'quest_potty_clean',
      category: 'potty_litter',
      species: 'dog',
      titleEN: 'Spotless Outdoor Potty Wins',
      titleTR: 'Kazasız Dış Mekan Başarısı',
      descriptionEN: 'Log 3 outdoor potty successes with zero indoor accidents today.',
      descriptionTR: 'Bugün sıfır ev kazasıyla 3 dış mekan tuvalet başarısı kaydet.',
      emoji: '🌿',
      currentValue: Math.min(outdoorToday, targetWins),
      targetValue: targetWins,
      unitEN: 'wins',
      unitTR: 'başarı',
      progressPercent: accidentsToday > 0 ? Math.min(pct, 75) : pct,
      completed,
      xpReward: 35,
    });
  } else {
    const cleansToday = todayEvents.filter((ev) => ev.type === 'litter_clean').length;
    quests.push({
      id: 'quest_litter_fresh',
      category: 'potty_litter',
      species: 'cat',
      titleEN: 'Fresh Litter Box Care',
      titleTR: 'Tertemiz Kum Kabı Bakımı',
      descriptionEN: 'Scoop & refresh the litter box at least once today.',
      descriptionTR: 'Bugün kum kabını en az 1 kez temizleyip tazele.',
      emoji: '✨',
      currentValue: Math.min(cleansToday, 1),
      targetValue: 1,
      unitEN: 'clean',
      unitTR: 'temizlik',
      progressPercent: cleansToday >= 1 ? 100 : 0,
      completed: cleansToday >= 1,
      xpReward: 35,
    });
  }

  return quests;
}

interface BadgeDef {
  id: CompanionBadgeId;
  species: PetSpecies | 'both';
  category: CompanionBadge['category'];
  nameEN: string;
  nameTR: string;
  descriptionEN: string;
  descriptionTR: string;
  emoji: string;
  xpBonus: number;
}

const COMPANION_BADGE_DEFS: ReadonlyArray<BadgeDef> = [
  {
    id: 'first_steps',
    species: 'both',
    category: 'activity',
    nameEN: 'First Paws Out',
    nameTR: 'İlk Pati Adımı',
    descriptionEN: 'Complete your first logged walk or interactive play session.',
    descriptionTR: 'İlk yürüyüş veya etkileşimli oyun seansını tamamla.',
    emoji: '🐾',
    xpBonus: 25,
  },
  {
    id: 'trail_blazer',
    species: 'dog',
    category: 'activity',
    nameEN: 'Trail Blazer',
    nameTR: 'Patika Kaşifi',
    descriptionEN: 'Accumulate 100+ minutes of logged dog walks.',
    descriptionTR: 'Toplam 100+ dakika köpek yürüyüşü kaydet.',
    emoji: '🥾',
    xpBonus: 75,
  },
  {
    id: 'marathon_paws',
    species: 'dog',
    category: 'activity',
    nameEN: 'Marathon Paws',
    nameTR: 'Maraton Patiler',
    descriptionEN: 'Walk 15+ total kilometers together.',
    descriptionTR: 'Birlikte toplam 15+ kilometre yürüyüş yap.',
    emoji: '🏅',
    xpBonus: 150,
  },
  {
    id: 'feather_hunter',
    species: 'cat',
    category: 'activity',
    nameEN: 'Feather Hunter',
    nameTR: 'Tüy Avcısı',
    descriptionEN: 'Complete 5+ interactive cat play sessions.',
    descriptionTR: '5+ etkileşimli kedi oyun seansı tamamla.',
    emoji: '🪶',
    xpBonus: 60,
  },
  {
    id: 'laser_master',
    species: 'cat',
    category: 'activity',
    nameEN: 'Zoomie Tamer',
    nameTR: 'Gece Koşusu Ustası',
    descriptionEN: 'Log 180+ total minutes of feline enrichment & play.',
    descriptionTR: 'Toplam 180+ dakika kedi oyunu ve zenginleştirme kaydet.',
    emoji: '⚡',
    xpBonus: 120,
  },
  {
    id: 'hydration_hero',
    species: 'both',
    category: 'hydration',
    nameEN: 'Hydration Hero',
    nameTR: 'Su Kahramanı',
    descriptionEN: 'Hit 100% of your daily water goal.',
    descriptionTR: 'Günlük su hedefinin %100\'üne ulaş.',
    emoji: '💧',
    xpBonus: 50,
  },
  {
    id: 'fountain_guardian',
    species: 'cat',
    category: 'hydration',
    nameEN: 'Fountain Guardian',
    nameTR: 'Su Pınarı Koruyucusu',
    descriptionEN: 'Log 15+ water drinks or hydrating wet meals.',
    descriptionTR: '15+ su içişi veya nem destekli yaş mama öğünü kaydet.',
    emoji: '⛲',
    xpBonus: 90,
  },
  {
    id: 'gourmet_chef',
    species: 'both',
    category: 'nutrition',
    nameEN: 'Portion Chef',
    nameTR: 'Ölçülü Gurme',
    descriptionEN: 'Log 10+ balanced meals on schedule.',
    descriptionTR: '10+ dengeli öğünü düzenli olarak kaydet.',
    emoji: '🥣',
    xpBonus: 60,
  },
  {
    id: 'spotless_box',
    species: 'cat',
    category: 'potty_litter',
    nameEN: 'Spotless Box Pro',
    nameTR: 'Tertemiz Kum Ustası',
    descriptionEN: 'Log 7+ fresh litter box cleans.',
    descriptionTR: '7+ kez kum kabı temizliği kaydet.',
    emoji: '✨',
    xpBonus: 80,
  },
  {
    id: 'clean_carpet_champ',
    species: 'dog',
    category: 'potty_litter',
    nameEN: 'Clean Carpet Champ',
    nameTR: 'Temiz Halı Şampiyonu',
    descriptionEN: 'Reach 10+ outdoor potty successes.',
    descriptionTR: '10+ dış mekan tuvalet başarısına ulaş.',
    emoji: '🏆',
    xpBonus: 80,
  },
  {
    id: 'streak_warrior',
    species: 'both',
    category: 'streak',
    nameEN: '3-Day Rhythm Streak',
    nameTR: '3 Günlük Ritim Serisi',
    descriptionEN: 'Hit your daily walk/play goal 3 days in a row.',
    descriptionTR: 'Üst üste 3 gün günlük yürüyüş/oyun hedefine ulaş.',
    emoji: '🔥',
    xpBonus: 100,
  },
  {
    id: 'zen_companion',
    species: 'both',
    category: 'bond',
    nameEN: 'Zen Nap Guardian',
    nameTR: 'Huzurlu Uyku Rehberi',
    descriptionEN: 'Log 5+ restorative naps or calm rest sessions.',
    descriptionTR: '5+ dinlendirici uyku veya sakin dinlenme seansı kaydet.',
    emoji: '🌙',
    xpBonus: 60,
  },
];

/**
 * Evaluates unlock status & progress % for species-tailored Dog & Cat Companion Badges.
 */
export function evaluateCompanionBadges(
  profile: PetProfile,
  events: ReadonlyArray<PetEvent>,
  now: number = Date.now(),
): CompanionBadge[] {
  const species = resolvePetSpecies(profile);
  const pastEvents = events
    .filter((ev) => ev.timestamp <= now)
    .sort((a, b) => a.timestamp - b.timestamp);

  const activity = calculateWalkGoalProgress(profile, pastEvents, now);
  const nutrition = calculateNutritionSummary(profile, pastEvents, now);
  const sessions = parseCompletedActivitySessions(pastEvents, species);

  const totalWalkMinutes = sessions
    .filter((s) => s.kind === 'walk')
    .reduce((sum, s) => sum + s.minutes, 0);
  const totalWalkKm = sessions
    .filter((s) => s.kind === 'walk')
    .reduce((sum, s) => sum + s.distanceKm, 0);
  const playSessions = sessions.filter((s) => s.kind === 'play');
  const totalPlayMinutes = playSessions.reduce((sum, s) => sum + s.minutes, 0);
  const totalSessions = sessions.length;

  const totalMeals = pastEvents.filter((ev) => ev.type === 'meal').length;
  const totalHydrationBoosts = pastEvents.filter(
    (ev) => ev.type === 'water' || (ev.type === 'meal' && ev.foodType === 'wet'),
  ).length;
  const totalLitterCleans = pastEvents.filter((ev) => ev.type === 'litter_clean').length;
  const totalOutdoorPotties = pastEvents.filter((ev) =>
    OUTDOOR_POTTY_TYPES.has(ev.type),
  ).length;
  const totalCompletedNaps = pastEvents.filter((ev) => ev.type === 'nap_end').length;

  const progressFor = (id: CompanionBadgeId): number => {
    switch (id) {
      case 'first_steps':
        return totalSessions >= 1 ? 100 : 0;
      case 'trail_blazer':
        return Math.round(clamp((totalWalkMinutes / 100) * 100, 0, 100));
      case 'marathon_paws':
        return Math.round(clamp((totalWalkKm / 15) * 100, 0, 100));
      case 'feather_hunter':
        return Math.round(clamp((playSessions.length / 5) * 100, 0, 100));
      case 'laser_master':
        return Math.round(clamp((totalPlayMinutes / 180) * 100, 0, 100));
      case 'hydration_hero':
        return Math.min(100, nutrition.hydrationProgressPercent);
      case 'fountain_guardian':
        return Math.round(clamp((totalHydrationBoosts / 15) * 100, 0, 100));
      case 'gourmet_chef':
        return Math.round(clamp((totalMeals / 10) * 100, 0, 100));
      case 'spotless_box':
        return Math.round(clamp((totalLitterCleans / 7) * 100, 0, 100));
      case 'clean_carpet_champ':
        return Math.round(clamp((totalOutdoorPotties / 10) * 100, 0, 100));
      case 'streak_warrior':
        return Math.round(clamp((activity.longestStreakDays / 3) * 100, 0, 100));
      case 'zen_companion':
        return Math.round(clamp((totalCompletedNaps / 5) * 100, 0, 100));
      default:
        return 0;
    }
  };

  return COMPANION_BADGE_DEFS.filter(
    (def) => def.species === 'both' || def.species === species,
  ).map((def) => {
    const progressPercent = progressFor(def.id);
    return {
      ...def,
      progressPercent,
      unlocked: progressPercent >= 100,
    };
  });
}
