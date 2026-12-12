import { calculateWalkGoalProgress } from './activityEngine.js';
import { resolvePetSpecies } from './breeds.js';
import { calculateGamificationStats } from './gamification.js';
import { predictNapAndLandshark } from './napEngine.js';
import { calculateNutritionSummary } from './nutritionEngine.js';
import { predictPottyWindow } from './pottyEngine.js';
import type {
  CompanionMood,
  CompanionStats,
  CompanionStatStatus,
  PetEvent,
  PetProfile,
  SuggestedAction,
} from './types.js';
import { clamp, getMinutesOfDay } from './utils.js';

function statusForScore(score: number): CompanionStatStatus {
  if (score >= 80) return 'optimal';
  if (score >= 60) return 'good';
  if (score >= 40) return 'fair';
  return 'low';
}

function getWakingDayProgress(
  now: number,
  wakeTimeMinutes: number,
  bedTimeMinutes: number,
): number {
  const mod = getMinutesOfDay(now);
  const span = Math.max(240, bedTimeMinutes - wakeTimeMinutes);
  if (mod <= wakeTimeMinutes) return 0.1;
  if (mod >= bedTimeMinutes) return 1.0;
  return clamp((mod - wakeTimeMinutes) / span, 0.1, 1.0);
}

/**
 * Deterministic 0–100 Live Companion Stats Engine for Dogs & Cats.
 * Synthesizes Walk/Play activity, Nutrition (kcal & meals), Hydration (water ml),
 * Potty/Litter readiness, and Rest/Sleep balance into RPG-style live vitality stats,
 * mood, bond level, and a prioritized nextSuggestedAction.
 */
export function calculateCompanionStats(
  profile: PetProfile,
  events: ReadonlyArray<PetEvent>,
  now: number = Date.now(),
): CompanionStats {
  const species = resolvePetSpecies(profile);
  const wakeTimeMinutes = profile.wakeTimeMinutes ?? 420;
  const bedTimeMinutes = profile.bedTimeMinutes ?? 1320;
  const dayProgress = getWakingDayProgress(now, wakeTimeMinutes, bedTimeMinutes);

  const activity = calculateWalkGoalProgress(profile, events, now);
  const nutritionSummary = calculateNutritionSummary(profile, events, now);
  const potty = predictPottyWindow(profile, events, now);
  const nap = predictNapAndLandshark(profile, events, now);
  const gamification = calculateGamificationStats(events, now, profile);

  // 1. Exercise (0-100): Daily walk (dog) or interactive play/enrichment (cat)
  const rawExercisePct = clamp(
    (activity.dailyCompletedMinutes / Math.max(1, activity.dailyGoalMinutes)) * 100,
    0,
    100,
  );
  const exerciseGrace = (1 - dayProgress) * 28;
  const exercise = Math.round(
    clamp(rawExercisePct + exerciseGrace * (1 - rawExercisePct / 100), 0, 100),
  );

  // 2. Nutrition (0-100): Calories & meal count vs daily RER*MER target
  const kcalRatio = clamp(
    nutritionSummary.consumedKcal / Math.max(1, nutritionSummary.plan.dailyKcal),
    0,
    1,
  );
  const mealRatio = clamp(
    nutritionSummary.mealsLoggedToday / Math.max(1, nutritionSummary.mealsTargetToday),
    0,
    1,
  );
  const fedComposite = kcalRatio * 0.7 + mealRatio * 0.3;
  let nutrition: number;
  if (nutritionSummary.calorieProgressPercent > 115) {
    nutrition = Math.round(
      clamp(100 - (nutritionSummary.calorieProgressPercent - 115) * 1.2, 45, 95),
    );
  } else if (fedComposite >= 0.85) {
    nutrition = 100;
  } else {
    const normalized = fedComposite / 0.85;
    const nutritionGrace = (1 - dayProgress) * 25;
    nutrition = Math.round(
      clamp(normalized * 100 + nutritionGrace * (1 - normalized), 0, 100),
    );
  }

  // 3. Hydration (0-100): Water ml (+ wet food moisture) vs daily ml target
  const rawHydrationRatio = clamp(
    nutritionSummary.waterLoggedMl / Math.max(1, nutritionSummary.waterTargetMl),
    0,
    1,
  );
  const hydrationGrace = (1 - dayProgress) * (species === 'cat' ? 20 : 25);
  const hydration = Math.round(
    clamp(rawHydrationRatio * 100 + hydrationGrace * (1 - rawHydrationRatio), 0, 100),
  );

  // 4. Potty (Dog bladder readiness) or Litter (Cat litter box freshness)
  const pottyOrLitter =
    species === 'cat'
      ? Math.round(clamp(potty.litterFreshnessPercent, 0, 100))
      : Math.round(clamp(100 - potty.riskPercent, 0, 100));

  // 5. Rest (0-100): Sleep / wake-window balance
  let rest: number;
  if (nap.isSleeping) {
    rest = 96;
  } else if (nap.awakeMinutes === 0) {
    rest = 90;
  } else if (nap.wakeRatio <= 0.6) {
    rest = Math.round(clamp(98 - nap.wakeRatio * 16, 86, 100));
  } else if (nap.wakeRatio <= 0.85) {
    rest = Math.round(clamp(86 - ((nap.wakeRatio - 0.6) / 0.25) * 22, 64, 86));
  } else if (nap.wakeRatio <= 1.05) {
    rest = Math.round(clamp(64 - ((nap.wakeRatio - 0.85) / 0.2) * 28, 36, 64));
  } else {
    rest = Math.round(clamp(36 - (nap.wakeRatio - 1.05) * 35, 10, 36));
  }

  // Weighted composite overall vitality
  const overallVitality = Math.round(
    clamp(
      species === 'cat'
        ? exercise * 0.22 +
            nutrition * 0.22 +
            hydration * 0.22 +
            pottyOrLitter * 0.18 +
            rest * 0.16
        : exercise * 0.24 +
            nutrition * 0.22 +
            hydration * 0.18 +
            pottyOrLitter * 0.2 +
            rest * 0.16,
      0,
      100,
    ),
  );

  // Mood classification
  let mood: CompanionMood;
  let moodLabelEN: string;
  let moodLabelTR: string;
  let moodEmoji: string;

  if (pottyOrLitter <= 15 || overallVitality < 35) {
    mood = 'urgent';
    moodLabelEN = 'Needs Care Now';
    moodLabelTR = 'Hemen İlgi Gerekiyor';
    moodEmoji = '🚨';
  } else if (overallVitality >= 85) {
    mood = 'thriving';
    moodLabelEN = species === 'cat' ? 'Purring & Thriving' : 'Thriving & Radiant';
    moodLabelTR = species === 'cat' ? 'Mırıl Mırıl ve Çok Mutlu' : 'Capcanlı ve Çok Mutlu';
    moodEmoji = '✨';
  } else if (overallVitality >= 68) {
    mood = 'happy';
    moodLabelEN = 'Happy & Balanced';
    moodLabelTR = 'Mutlu ve Dengeli';
    moodEmoji = '😊';
  } else if (overallVitality >= 50) {
    mood = 'content';
    moodLabelEN = 'Doing Good';
    moodLabelTR = 'İyi Gidiyor';
    moodEmoji = '🐾';
  } else {
    mood = 'needs_attention';
    moodLabelEN = 'Needs a Quick Boost';
    moodLabelTR = 'Küçük Bir Destek Lazım';
    moodEmoji = '💛';
  }

  // Smart priority nextSuggestedAction coach
  let nextSuggestedAction: SuggestedAction;
  const suggestedActivityChunk = Math.min(
    activity.dailyRemainingMinutes || (species === 'cat' ? 15 : 20),
    species === 'cat' ? 15 : 25,
  );

  if (species === 'dog' && (potty.state === 'code_red' || potty.state === 'golden')) {
    nextSuggestedAction = {
      category: 'potty',
      priority: potty.state === 'code_red' ? 'urgent' : 'high',
      titleEN:
        potty.state === 'code_red'
          ? `Take ${profile.name} outside now!`
          : `Golden Potty Window for ${profile.name}`,
      titleTR:
        potty.state === 'code_red'
          ? `${profile.name} için hemen dışarı çıkın!`
          : `${profile.name} için Altın Tuvalet Penceresi`,
      detailEN:
        potty.minutesUntilPee <= 0
          ? `Overdue by ${Math.abs(potty.minutesUntilPee)}m — clip leash now.`
          : `Due in ${potty.minutesUntilPee}m — catch an easy outdoor win!`,
      detailTR:
        potty.minutesUntilPee <= 0
          ? `${Math.abs(potty.minutesUntilPee)} dk gecikti — hemen tasmayı takın.`
          : `${potty.minutesUntilPee} dk kaldı — kolay bir dış mekan başarısı yakalayın!`,
      targetEventType: 'pee_outdoor',
    };
  } else if (species === 'cat' && potty.needsLitterScoop) {
    nextSuggestedAction = {
      category: 'litter',
      priority: potty.litterFreshnessPercent <= 25 ? 'urgent' : 'high',
      titleEN: `Refresh ${profile.name}'s litter box`,
      titleTR: `${profile.name}'in kum kabını tazele`,
      detailEN: `Freshness is ${potty.litterFreshnessPercent}% (${potty.litterVisitsSinceClean} visits since last scoop).`,
      detailTR: `Tazelik %${potty.litterFreshnessPercent} (son temizlikten beri ${potty.litterVisitsSinceClean} ziyaret).`,
      targetEventType: 'litter_clean',
    };
  } else if (
    !nap.isSleeping &&
    (nap.landsharkLevel === 'full_landshark' || nap.landsharkLevel === 'nippy')
  ) {
    nextSuggestedAction = {
      category: 'nap',
      priority: 'high',
      titleEN:
        species === 'cat'
          ? `Quiet catnap time for ${profile.name}`
          : `Start a calm crate nap for ${profile.name}`,
      titleTR:
        species === 'cat'
          ? `${profile.name} için sakin uyku zamanı`
          : `${profile.name} için sakin kafes uykusu zamanı`,
      detailEN: `Awake ${nap.awakeMinutes}m / ${nap.maxWakeWindowMinutes}m limit — rest prevents overtired chaos.`,
      detailTR: `${nap.awakeMinutes} dk / ${nap.maxWakeWindowMinutes} dk sınırında — dinlenme aşırı yorgunluğu önler.`,
      targetEventType: 'nap_start',
    };
  } else if (
    nutritionSummary.mealsLoggedToday < nutritionSummary.mealsTargetToday &&
    nutritionSummary.minutesUntilNextMeal !== null &&
    nutritionSummary.minutesUntilNextMeal <= 20
  ) {
    nextSuggestedAction = {
      category: 'meal',
      priority: 'high',
      titleEN: `Serve ${profile.name}'s meal (~${nutritionSummary.plan.gramsPerMeal}g)`,
      titleTR: `${profile.name} için öğün vakti (~${nutritionSummary.plan.gramsPerMeal}g)`,
      detailEN: `${nutritionSummary.remainingKcal} kcal left today (${nutritionSummary.mealsLoggedToday}/${nutritionSummary.mealsTargetToday} meals logged).`,
      detailTR: `Bugün ${nutritionSummary.remainingKcal} kcal kaldı (${nutritionSummary.mealsLoggedToday}/${nutritionSummary.mealsTargetToday} öğün kaydedildi).`,
      targetEventType: 'meal',
    };
  } else if (hydration < 55) {
    nextSuggestedAction = {
      category: 'water',
      priority: species === 'cat' ? 'high' : 'normal',
      titleEN:
        species === 'cat'
          ? `Hydration check for ${profile.name}`
          : `Offer fresh water to ${profile.name}`,
      titleTR:
        species === 'cat'
          ? `${profile.name} için taze su / yaş mama desteği`
          : `${profile.name} için taze su zamanı`,
      detailEN: `${nutritionSummary.waterRemainingMl} ml remaining to reach ${nutritionSummary.waterTargetMl} ml goal.`,
      detailTR: `${nutritionSummary.waterTargetMl} ml hedefi için ${nutritionSummary.waterRemainingMl} ml kaldı.`,
      targetEventType: 'water',
    };
  } else if (exercise < 65 && activity.dailyRemainingMinutes > 0) {
    nextSuggestedAction =
      species === 'cat'
        ? {
            category: 'play',
            priority: 'normal',
            titleEN: `${suggestedActivityChunk}m wand or chase play!`,
            titleTR: `${suggestedActivityChunk} dk olta veya av oyunu!`,
            detailEN: `${activity.dailyCompletedMinutes}/${activity.dailyGoalMinutes}m completed today — burns zoomie energy.`,
            detailTR: `Bugün ${activity.dailyCompletedMinutes}/${activity.dailyGoalMinutes} dk tamamlandı — gece enerjisini dengeler.`,
            targetEventType: 'play_session',
          }
        : {
            category: 'walk',
            priority: 'normal',
            titleEN: `Time for a ${suggestedActivityChunk}m walk!`,
            titleTR: `${suggestedActivityChunk} dk yürüyüş zamanı!`,
            detailEN: `${activity.dailyCompletedMinutes}/${activity.dailyGoalMinutes}m walked today (${activity.dailyCompletedKm}/${activity.dailyGoalKm} km).`,
            detailTR: `Bugün ${activity.dailyCompletedMinutes}/${activity.dailyGoalMinutes} dk yürüdü (${activity.dailyCompletedKm}/${activity.dailyGoalKm} km).`,
            targetEventType: 'walk_start',
          };
  } else {
    nextSuggestedAction = {
      category: 'celebrate',
      priority: 'low',
      titleEN: `${profile.name} is thriving today!`,
      titleTR: `${profile.name} bugün harika görünüyor!`,
      detailEN: `Vitality ${overallVitality}/100 • Keep the daily rhythm rolling.`,
      detailTR: `Canlılık ${overallVitality}/100 • Harika günlük ritmi sürdürün.`,
    };
  }

  const metrics: CompanionStats['metrics'] = {
    exercise: {
      score: exercise,
      status: statusForScore(exercise),
      labelEN: species === 'cat' ? 'Play & Hunt' : 'Walk & Exercise',
      labelTR: species === 'cat' ? 'Oyun ve Av' : 'Yürüyüş ve Egzersiz',
      detailEN: `${activity.dailyCompletedMinutes}/${activity.dailyGoalMinutes}m`,
      detailTR: `${activity.dailyCompletedMinutes}/${activity.dailyGoalMinutes} dk`,
    },
    nutrition: {
      score: nutrition,
      status: statusForScore(nutrition),
      labelEN: 'Nutrition',
      labelTR: 'Beslenme',
      detailEN: `${nutritionSummary.consumedKcal}/${nutritionSummary.plan.dailyKcal} kcal`,
      detailTR: `${nutritionSummary.consumedKcal}/${nutritionSummary.plan.dailyKcal} kcal`,
    },
    hydration: {
      score: hydration,
      status: statusForScore(hydration),
      labelEN: 'Hydration',
      labelTR: 'Su Dengesi',
      detailEN: `${nutritionSummary.waterLoggedMl}/${nutritionSummary.waterTargetMl} ml`,
      detailTR: `${nutritionSummary.waterLoggedMl}/${nutritionSummary.waterTargetMl} ml`,
    },
    pottyOrLitter: {
      score: pottyOrLitter,
      status: statusForScore(pottyOrLitter),
      labelEN: species === 'cat' ? 'Litter Box' : 'Potty Comfort',
      labelTR: species === 'cat' ? 'Kum Tazeliği' : 'Tuvalet Rahatlığı',
      detailEN:
        species === 'cat'
          ? `${potty.litterFreshnessPercent}% fresh`
          : potty.minutesUntilPee > 0
            ? `Next in ${potty.minutesUntilPee}m`
            : 'Due now',
      detailTR:
        species === 'cat'
          ? `%${potty.litterFreshnessPercent} taze`
          : potty.minutesUntilPee > 0
            ? `${potty.minutesUntilPee} dk kaldı`
            : 'Şimdi gerekli',
    },
    rest: {
      score: rest,
      status: statusForScore(rest),
      labelEN: 'Rest & Sleep',
      labelTR: 'Uyku ve Dinlenme',
      detailEN: nap.isSleeping
        ? `Sleeping ${nap.sleepMinutes}m`
        : `${nap.awakeMinutes}/${nap.maxWakeWindowMinutes}m awake`,
      detailTR: nap.isSleeping
        ? `${nap.sleepMinutes} dk uyuyor`
        : `${nap.awakeMinutes}/${nap.maxWakeWindowMinutes} dk uyanık`,
    },
  };

  return {
    species,
    exercise,
    nutrition,
    hydration,
    pottyOrLitter,
    rest,
    overallVitality,
    mood,
    moodLabelEN,
    moodLabelTR,
    moodEmoji,
    bondLevel: gamification.level,
    nextSuggestedAction,
    metrics,
  };
}
