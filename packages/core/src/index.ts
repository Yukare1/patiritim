// Types
export type {
  ActivityLevel,
  BreedInfo,
  CalibrationResult,
  CarePassportData,
  CoatType,
  CompanionBadge,
  CompanionBadgeId,
  CompanionLevelInfo,
  CompanionMood,
  CompanionStatMetric,
  CompanionStats,
  CompanionStatStatus,
  CustomHealthEvent,
  DailyQuest,
  DailyQuestCategory,
  DailySchedule,
  DailyScheduleInput,
  EventType,
  FoodType,
  GamificationStats,
  GrowthPoint,
  LandsharkLevel,
  LifeStage,
  LifeStageInfo,
  Locale,
  NapPrediction,
  NutritionInput,
  NutritionPlan,
  NutritionSummary,
  OnboardingQuizInput,
  OnboardingShockReport,
  PetEvent,
  PetProfile,
  PetSex,
  PetSpecies,
  PottyDifficulty,
  PottyPrediction,
  PottyState,
  PreventativeLogEntry,
  PreventativeReminder,
  PuppyEvent,
  PuppyProfile,
  PuppySex,
  RankBadge,
  RankBadgeId,
  ReportGrade,
  ScheduleBlock,
  ScheduleBlockType,
  SizeClass,
  SuggestedAction,
  SuggestedActionCategory,
  TriggerReason,
  UpcomingHealthEvent,
  VaccineItem,
  VaccineLogEntry,
  VaccineStatus,
  WalkGoalDay,
  WalkGoalProgress,
  WeeklyReportCard,
  WeightEntry,
  WeightPercentileResult,
} from './types.js';

// Utilities
export {
  addDaysToIso,
  clamp,
  DAY_MS,
  formatCountdownSeconds,
  formatDurationMinutes,
  formatMinutesToTime,
  generateInviteCode,
  getAgeInWeeks,
  getMinutesOfDay,
  HOUR_MS,
  interpolateCurve,
  isValidInviteCode,
  MINUTE_MS,
  normalizeText,
  roundTo,
  toIsoDate,
  WEEK_MS,
} from './utils.js';

// Dual-Species Breeds Database (50+ Dogs & 25+ Cats)
export {
  BREEDS,
  CAT_BREEDS,
  DEFAULT_BREED_ID,
  DEFAULT_CAT_BREED_ID,
  DOG_BREEDS,
  getBreedById,
  getBreedDisplayName,
  getBreedsBySize,
  getBreedsBySpecies,
  getDefaultBreedId,
  resolvePetSpecies,
  searchBreeds,
} from './breeds.js';

// Live Companion Stats Engine (0–100 RPG Stats for Dogs & Cats)
export { calculateCompanionStats } from './companionStats.js';

// Walk / Play Activity, Daily Quests, Levels & Companion Badges Engine
export {
  calculateWalkGoalProgress,
  evaluateCompanionBadges,
  generateDailyQuests,
  getCompanionLevel,
  getDailyActivityGoal,
} from './activityEngine.js';
export type { DailyActivityGoal } from './activityEngine.js';

// Species-Aware Nutrition & Hydration Engine
export {
  calculateDailyNutrition,
  calculateNutritionSummary,
  DEFAULT_CAT_DRY_KCAL_PER_100G,
  DEFAULT_DOG_DRY_KCAL_PER_100G,
  DEFAULT_HOME_COOKED_KCAL_PER_100G,
  DEFAULT_RAW_KCAL_PER_100G,
  DEFAULT_TREAT_KCAL_PER_100G,
  DEFAULT_WET_KCAL_PER_100G,
  estimateMealKcal,
  getRecommendedMealsPerDayForSpecies,
  getScheduledMealMinutes,
} from './nutritionEngine.js';

// SweetSpot™ Potty, Poop & Cat Litter Prediction Engine
export {
  CALIBRATION_MAX_MULTIPLIER,
  CALIBRATION_MIN_MULTIPLIER,
  computeCalibratedMultiplier,
  getBaseDaytimePeeMinutes,
  getBaseOvernightPeeMinutes,
  getBasePoopIntervalMinutes,
  isPuppyCurrentlySleeping,
  isWithinOvernightWindow,
  predictPottyWindow,
} from './pottyEngine.js';

// Landshark™ / Feline Zoomies Overtiredness & Mandatory Nap Engine
export {
  getDailySleepTargetHours,
  getMaxWakeWindowMinutes,
  getSuggestedNapMinutes,
  predictNapAndLandshark,
} from './napEngine.js';

// 24-Hour Daily Companion Schedule Generator (Dogs & Cats)
export {
  generateDailySchedule,
  getCurrentScheduleBlock,
  getOvernightPottyBreakCount,
  getRecommendedMealsPerDay,
} from './scheduleGenerator.js';

// Gamification, Streaks, Report Card & Onboarding Blueprint
export {
  calculateGamificationStats,
  CARPET_ACCIDENT_COST_TRY,
  CARPET_ACCIDENT_COST_USD,
  generateOnboardingShockReport,
  generateWeeklyReportCard,
  getRankForXp,
  RANK_BADGES,
} from './gamification.js';

// Health, Vaccines, Preventative Dates, Growth Curve & Care Passport (Dogs & Cats)
export {
  buildCarePassport,
  calculateWeightPercentile,
  computeNextBoosterDateIso,
  getAllHealthDateEvents,
  getLifeStage,
  getNextUpcomingHealthEvent,
  getPreventativeReminders,
  getVaccineSchedule,
  NON_MEDICAL_DISCLAIMER_EN,
  NON_MEDICAL_DISCLAIMER_TR,
} from './adultHealth.js';

// Bilingual EN + TR i18n
export {
  en,
  getCompanionMoodLabel,
  getEventTypeLabel,
  getLandsharkLabel,
  getLandsharkTip,
  getPottyStateLabel,
  getSpeciesLabel,
  getTriggerLabel,
  t,
  tr,
  TRANSLATIONS,
} from './i18n.js';
export type { TranslationKey } from './i18n.js';
