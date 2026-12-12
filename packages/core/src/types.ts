export type Locale = 'en' | 'tr';

export type PetSpecies = 'dog' | 'cat';

export type SizeClass = 'toy' | 'small' | 'medium' | 'large' | 'giant';

export type PottyDifficulty = 'easy' | 'moderate' | 'challenging';

export type ActivityLevel = 'low' | 'moderate' | 'high';

export type CoatType = 'short' | 'medium' | 'long' | 'hairless';

export type PetSex = 'male' | 'female' | 'unknown';

/** Backwards-compatible alias for PetSex */
export type PuppySex = PetSex;

export type FoodType = 'kibble' | 'wet' | 'raw' | 'home_cooked' | 'treat';

export interface GrowthPoint {
  week: number;
  minKg: number;
  maxKg: number;
}

export interface BreedInfo {
  id: string;
  species: PetSpecies;
  nameEN: string;
  nameTR: string;
  aliases: string[];
  sizeClass: SizeClass;
  bladderMultiplier: number;
  wakeWindowMultiplier: number;
  /** Baseline daily adult exercise target (walk minutes for dogs, interactive play minutes for cats) */
  dailyExerciseMinutes: number;
  coatType: CoatType;
  adultWeightRangeKg: {
    min: number;
    max: number;
  };
  adultAgeWeeks: number;
  growthCurveByWeek: GrowthPoint[];
  pottyDifficulty: PottyDifficulty;
  activityLevel: ActivityLevel;
  breedTipEN: string;
  breedTipTR: string;
}

export type EventType =
  | 'pee_outdoor'
  | 'pee_indoor'
  | 'poop_outdoor'
  | 'poop_indoor'
  | 'poop_soft'
  | 'water'
  | 'meal'
  | 'treat'
  | 'nap_start'
  | 'nap_end'
  | 'play_start'
  | 'play_end'
  | 'play_session'
  | 'walk'
  | 'walk_start'
  | 'walk_end'
  | 'litter_clean'
  | 'litter_visit'
  | 'grooming'
  | 'medication'
  | 'accident';

export interface PetEvent {
  id: string;
  /** Pet identifier (preferred for multi-species profiles) */
  petId?: string;
  /** Backwards-compatible alias for petId */
  puppyId?: string;
  type: EventType;
  /** Unix timestamp in milliseconds */
  timestamp: number;
  notes?: string;
  actorName?: string;
  durationMinutes?: number;
  /** Walk distance in kilometers */
  distanceKm?: number;
  /** Optional step count (e.g. synced from Apple Watch / pedometer) */
  steps?: number;
  amountMl?: number;
  /** Food portion in grams (meal or treat) */
  grams?: number;
  /** Calories in kcal (meal or treat) */
  kcal?: number;
  foodType?: FoodType;
  weightKg?: number;
  medicationName?: string;
}

/** Backwards-compatible alias for PetEvent */
export type PuppyEvent = PetEvent;

export interface PetProfile {
  id: string;
  name: string;
  /** Defaults to species inferred from breedId (dogs for existing puppy profiles) */
  species?: PetSpecies;
  breedId: string;
  /** ISO date YYYY-MM-DD */
  birthDateIso: string;
  /** Optional explicit override; otherwise calculated from birthDateIso */
  ageInWeeks?: number;
  currentWeightKg: number;
  sex?: PetSex;
  neutered?: boolean;
  activityLevel?: ActivityLevel;
  /** Minutes from midnight, e.g. 420 = 07:00 */
  wakeTimeMinutes?: number;
  /** Minutes from midnight, e.g. 1320 = 22:00 */
  bedTimeMinutes?: number;
  /** Optional daily walk (dogs) or interactive play (cats) minute target override */
  dailyWalkGoalMinutes?: number;
  /** Optional daily walk distance goal in km (dogs) */
  dailyWalkGoalKm?: number;
  /** Optional daily play session count goal (cats) */
  dailyPlaySessionsGoal?: number;
  /** Optional daily water target override in ml */
  dailyWaterGoalMl?: number;
  /** Optional daily meal count override */
  dailyMealCount?: number;
  /** Ratio of daily calories from wet food (0..1; defaults to 0 for dogs, 0.35 for cats) */
  wetFoodRatio?: number;
  /** Kcal per 100g of wet food (default 85) */
  wetFoodKcalPer100g?: number;
  avatarEmoji?: string;
  avatarColor?: string;
  microchipId?: string;
  vetName?: string;
  vetPhone?: string;
  allergies?: string;
  foodBrand?: string;
  /** Kcal per 100g of dry kibble (default 370 for dogs, 385 for cats) */
  kcalPer100g?: number;
  breederCode?: string;
}

/** Backwards-compatible alias for PetProfile */
export type PuppyProfile = PetProfile;

export type PottyState = 'calm' | 'warmup' | 'golden' | 'code_red';

export type TriggerReason =
  | 'none'
  | 'woke_from_nap'
  | 'drank_water'
  | 'ate_meal'
  | 'finished_play'
  | 'overnight_morning'
  | 'overdue'
  | 'litter_overdue'
  | 'baseline_timer';

export interface CalibrationResult {
  calibratedMultiplier: number;
  sampleCount: number;
  confidencePercent: number;
  averageObservedMinutes: number | null;
}

export interface PottyPrediction {
  species: PetSpecies;
  /** Unix timestamp in ms for next predicted pee window */
  nextPeeAt: number;
  /** Signed minutes until next pee (negative when overdue) */
  minutesUntilPee: number;
  /** Signed seconds until next pee */
  secondsUntilPee: number;
  /** Unix timestamp in ms for next predicted poop window */
  nextPoopAt: number;
  /** Signed minutes until next poop */
  minutesUntilPoop: number;
  /** Baseline hold interval before personal EMA calibration */
  baselineIntervalMinutes: number;
  /** Effective hold interval after breed + personal calibration */
  effectiveIntervalMinutes: number;
  /** Urgency score from 0 to 100 */
  riskPercent: number;
  state: PottyState;
  activeTriggerReason: TriggerReason;
  /** Minutes elapsed since active trigger event, if applicable */
  triggerAgeMinutes: number | null;
  confidencePercent: number;
  calibratedMultiplier: number;
  calibrationSampleCount: number;
  isOvernightWindow: boolean;
  isSleeping: boolean;
  /** Cat litter freshness 0–100 (for dogs, reflects bladder comfort) */
  litterFreshnessPercent: number;
  /** Hours elapsed since last litter_clean event (null if never logged) */
  hoursSinceLitterClean: number | null;
  /** Litter box visits recorded since last litter_clean */
  litterVisitsSinceClean: number;
  /** True when a cat's litter box is due for scooping */
  needsLitterScoop: boolean;
}

export type LandsharkLevel = 'angel' | 'wiggly' | 'nippy' | 'full_landshark';

export interface NapPrediction {
  species: PetSpecies;
  awakeMinutes: number;
  sleepMinutes: number;
  maxWakeWindowMinutes: number;
  minutesUntilNap: number;
  wakeRatio: number;
  landsharkLevel: LandsharkLevel;
  suggestedNapMinutes: number;
  suggestedWakeAt: number | null;
  nextNapAt: number | null;
  isSleeping: boolean;
  dailySleepTargetHours: number;
}

export type ScheduleBlockType =
  | 'wake'
  | 'potty'
  | 'litter_clean'
  | 'meal'
  | 'water'
  | 'water_cutoff'
  | 'nap'
  | 'play'
  | 'training'
  | 'walk'
  | 'grooming'
  | 'bedtime'
  | 'overnight_potty';

export interface ScheduleBlock {
  id: string;
  /** Minutes from midnight (0..1439, may exceed 1440 for overnight breaks) */
  timeMinutes: number;
  endTimeMinutes: number;
  timeLabel: string;
  timeLabel12h: string;
  type: ScheduleBlockType;
  titleKey: string;
  detailKey: string;
  titleEN: string;
  titleTR: string;
  detailEN: string;
  detailTR: string;
  priority: 'critical' | 'normal' | 'optional';
}

export interface DailyScheduleInput {
  species?: PetSpecies;
  breedId: string;
  ageInWeeks: number;
  wakeTimeMinutes?: number;
  bedTimeMinutes?: number;
  activityLevel?: ActivityLevel;
  weightKg?: number;
}

export interface DailySchedule {
  species: PetSpecies;
  breedId: string;
  ageInWeeks: number;
  wakeTimeMinutes: number;
  bedTimeMinutes: number;
  totalPottyTripsPerDay: number;
  overnightPottyBreaks: number;
  mealsPerDay: number;
  waterCutoffMinutes: number;
  totalNapHours: number;
  /** Recommended daily walk (dog) or interactive play (cat) minutes */
  dailyActivityGoalMinutes: number;
  /** Recommended daily litter scoop checks (cats) */
  litterChecksPerDay: number;
  blocks: ScheduleBlock[];
}

export type RankBadgeId =
  | 'puddle_rookie'
  | 'grass_scout'
  | 'carpet_guardian'
  | 'sweetspot_sniper'
  | 'nap_whisperer'
  | 'pack_alpha'
  | 'golden_bladder_master';

export interface RankBadge {
  id: RankBadgeId;
  nameEN: string;
  nameTR: string;
  minXp: number;
  emoji: string;
  descriptionEN: string;
  descriptionTR: string;
}

export type CompanionBadgeId =
  | 'first_steps'
  | 'trail_blazer'
  | 'marathon_paws'
  | 'feather_hunter'
  | 'laser_master'
  | 'hydration_hero'
  | 'fountain_guardian'
  | 'gourmet_chef'
  | 'spotless_box'
  | 'clean_carpet_champ'
  | 'streak_warrior'
  | 'zen_companion';

export interface CompanionBadge {
  id: CompanionBadgeId;
  species: PetSpecies | 'both';
  category: 'activity' | 'nutrition' | 'hydration' | 'potty_litter' | 'bond' | 'streak';
  nameEN: string;
  nameTR: string;
  descriptionEN: string;
  descriptionTR: string;
  emoji: string;
  unlocked: boolean;
  progressPercent: number;
  xpBonus: number;
}

export interface CompanionLevelInfo {
  level: number;
  xp: number;
  currentLevelMinXp: number;
  nextLevelXp: number;
  xpToNextLevel: number;
  progressPercent: number;
  titleEN: string;
  titleTR: string;
}

export type DailyQuestCategory =
  | 'activity'
  | 'hydration'
  | 'nutrition'
  | 'potty_litter'
  | 'rest'
  | 'care';

export interface DailyQuest {
  id: string;
  category: DailyQuestCategory;
  species: PetSpecies | 'both';
  titleEN: string;
  titleTR: string;
  descriptionEN: string;
  descriptionTR: string;
  emoji: string;
  currentValue: number;
  targetValue: number;
  unitEN: string;
  unitTR: string;
  progressPercent: number;
  completed: boolean;
  xpReward: number;
}

export interface WalkGoalDay {
  dateIso: string;
  minutes: number;
  goalMinutes: number;
  distanceKm: number;
  sessions: number;
  goalMet: boolean;
}

export interface WalkGoalProgress {
  species: PetSpecies;
  activityMode: 'walk' | 'play';
  dailyGoalMinutes: number;
  dailyCompletedMinutes: number;
  dailyRemainingMinutes: number;
  dailyProgressPercent: number;
  dailyGoalKm: number;
  dailyCompletedKm: number;
  dailySessionsGoal: number;
  dailyCompletedSessions: number;
  weeklyGoalMinutes: number;
  weeklyCompletedMinutes: number;
  weeklyProgressPercent: number;
  weeklyCompletedKm: number;
  weeklyCompletedSessions: number;
  currentStreakDays: number;
  longestStreakDays: number;
  isActiveSession: boolean;
  activeSessionStartedAt: number | null;
  activeSessionElapsedMinutes: number;
  nextActivityDueAt: number;
  minutesUntilNextActivity: number;
  dailyHistory: WalkGoalDay[];
}

export interface GamificationStats {
  cleanCarpetStreakHours: number;
  cleanCarpetStreakDays: number;
  longestStreakDays: number;
  totalOutdoorSuccesses: number;
  totalAccidents: number;
  totalPottyEvents: number;
  sniperAccuracyPercent: number;
  carpetInsuranceSavedUsd: number;
  carpetInsuranceSavedTry: number;
  xp: number;
  currentRank: RankBadge;
  nextRank: RankBadge | null;
  xpToNextRank: number;
  rankProgressPercent: number;
  unlockedBadges: RankBadge[];
  /** Holistic Companion XP level (1..50) */
  level: number;
  levelInfo: CompanionLevelInfo;
  totalWalkMinutes: number;
  totalWalkKm: number;
  totalPlayMinutes: number;
  totalPlaySessions: number;
  totalLitterCleans: number;
  totalMealsLogged: number;
  totalWaterLogs: number;
  walkOrPlayStreakDays: number;
  companionBadges: CompanionBadge[];
}

export type ReportGrade = 'S' | 'A+' | 'A' | 'B+' | 'B' | 'C';

export interface WeeklyReportCard {
  petName: string;
  /** Backwards-compatible alias for petName */
  puppyName: string;
  species: PetSpecies;
  breedId: string;
  breedNameEN: string;
  breedNameTR: string;
  ageInWeeks: number;
  weekStartIso: string;
  weekEndIso: string;
  outdoorTrips: number;
  accidents: number;
  sniperAccuracyPercent: number;
  cleanCarpetStreakDays: number;
  carpetInsuranceSavedUsd: number;
  carpetInsuranceSavedTry: number;
  napsCompleted: number;
  avgNapMinutes: number;
  totalActivityMinutes: number;
  totalWalkKm: number;
  mealsLogged: number;
  waterLogsCount: number;
  litterCleans: number;
  averageVitalityScore: number;
  companionLevel: number;
  rankBadge: RankBadge;
  grade: ReportGrade;
  headlineEN: string;
  headlineTR: string;
  funFactEN: string;
  funFactTR: string;
  topTriggerReason: TriggerReason;
}

export interface OnboardingQuizInput {
  species?: PetSpecies;
  puppyName: string;
  breedId: string;
  ageInWeeks: number;
  accidentsPerWeek: number;
  nightWakeups: number;
  bitingSeverity: 'low' | 'medium' | 'high';
  householdSize: number;
  now?: number;
}

export interface OnboardingShockReport {
  species: PetSpecies;
  petName: string;
  puppyName: string;
  breedId: string;
  breedNameEN: string;
  breedNameTR: string;
  ageInWeeks: number;
  dailyPottyTripsNeeded: number;
  weeklyPottyTripsNeeded: number;
  dailyActivityGoalMinutes: number;
  estimatedMonthlyCarpetRiskUsd: number;
  estimatedMonthlyCarpetRiskTry: number;
  topAccidentTrigger: TriggerReason;
  topAccidentTriggerEN: string;
  topAccidentTriggerTR: string;
  projectedPottyTrainedDateIso: string;
  weeksToReliableControl: number;
  weeksSavedWithPawPulse: number;
  sleepDeprivationHoursPerWeek: number;
  landsharkRiskLevel: LandsharkLevel;
  personalizedSummaryEN: string;
  personalizedSummaryTR: string;
}

export type LifeStage = 'young_puppy' | 'older_puppy' | 'adolescent' | 'adult' | 'senior';

export interface LifeStageInfo {
  species: PetSpecies;
  stage: LifeStage;
  ageInWeeks: number;
  adultAgeWeeks: number;
  adultTransitionPercent: number;
  weeksUntilAdult: number;
  labelEN: string;
  labelTR: string;
}

export type VaccineStatus = 'completed' | 'overdue' | 'due_soon' | 'upcoming';

export interface VaccineLogEntry {
  vaccineId: string;
  completedDateIso: string;
  /** Optional user-edited next due/booster date (YYYY-MM-DD); auto-computed when omitted */
  nextDueDateIso?: string;
  clinicName?: string;
  notes?: string;
}

export interface CustomHealthEvent {
  id: string;
  species?: PetSpecies;
  code?: string;
  nameEN: string;
  nameTR: string;
  category: 'vaccine' | 'parasite' | 'checkup' | 'dental' | 'other';
  /** Date administered/completed (YYYY-MM-DD), if already done */
  completedDateIso?: string;
  /** Next due or appointment date (YYYY-MM-DD) */
  nextDueDateIso: string;
  /** Optional repeat cadence in days (e.g. 30, 90, 365) */
  repeatIntervalDays?: number;
  clinicName?: string;
  notes?: string;
}

export interface PreventativeLogEntry {
  preventativeId: string;
  completedDateIso: string;
  /** Optional user-edited next due date (YYYY-MM-DD); defaults to completedDateIso + cadenceDays */
  nextDueDateIso?: string;
  clinicName?: string;
  notes?: string;
}

export interface VaccineItem {
  id: string;
  code: string;
  species: PetSpecies;
  nameEN: string;
  nameTR: string;
  category: 'core' | 'lifestyle';
  recommendedWeek: number;
  /** Scheduled due date (YYYY-MM-DD) — reflects user override or next booster when applicable */
  dueDateIso: string;
  /** Auto-computed or user-edited next booster/due date (YYYY-MM-DD) */
  nextDueDateIso?: string;
  /** Repeat/booster cadence in days when applicable (e.g. 365 for annual boosters) */
  boosterIntervalDays?: number;
  /** True for annual/repeating boosters or custom repeating dates */
  isRecurring?: boolean;
  status: VaccineStatus;
  /** Signed days until due (negative when overdue) */
  daysUntilDue: number;
  /** Positive days past due when overdue, otherwise 0 */
  daysOverdue: number;
  completedDateIso?: string;
  clinicName?: string;
  logNotes?: string;
  isCustom?: boolean;
  notesEN: string;
  notesTR: string;
  isInformationalOnly: true;
}

export interface PreventativeReminder {
  id: string;
  species: PetSpecies;
  nameEN: string;
  nameTR: string;
  cadenceDays: number;
  lastCompletedIso?: string;
  nextDueIso: string;
  daysUntilDue: number;
  daysOverdue: number;
  status: 'overdue' | 'due_soon' | 'on_track';
  clinicName?: string;
  logNotes?: string;
  notesEN: string;
  notesTR: string;
  isInformationalOnly: true;
}

export interface UpcomingHealthEvent {
  id: string;
  source: 'vaccine' | 'preventative' | 'custom';
  species: PetSpecies;
  code: string;
  titleEN: string;
  titleTR: string;
  dueDateIso: string;
  daysUntilDue: number;
  daysOverdue: number;
  status: 'overdue' | 'due_soon' | 'upcoming';
  completedDateIso?: string;
  clinicName?: string;
  notes?: string;
  /** True when overdue or due within 14 days (surfaces Home & Apple Watch alert) */
  isAlertWorthy: boolean;
}

export interface WeightEntry {
  id: string;
  dateIso: string;
  weightKg: number;
  ageInWeeks?: number;
  notes?: string;
}

export interface WeightPercentileResult {
  species: PetSpecies;
  breedId: string;
  ageInWeeks: number;
  currentWeightKg: number;
  expectedMinKg: number;
  expectedMaxKg: number;
  expectedMidKg: number;
  percentile: number;
  status: 'below_range' | 'healthy_range' | 'above_range';
  projectedAdultWeightKg: number;
  curvePoints: GrowthPoint[];
}

export interface NutritionInput {
  species?: PetSpecies;
  weightKg: number;
  ageInWeeks: number;
  breedId: string;
  neutered?: boolean;
  activityLevel?: ActivityLevel;
  kcalPer100g?: number;
  wetFoodKcalPer100g?: number;
  /** Fraction of calories from wet food (0..1) */
  wetFoodRatio?: number;
  dailyWaterGoalMl?: number;
  dailyMealCount?: number;
}

export interface NutritionPlan {
  species: PetSpecies;
  rerKcal: number;
  merFactor: number;
  dailyKcal: number;
  kcalPer100g: number;
  dryFoodGramsPerDay: number;
  wetFoodKcalPer100g: number;
  /** Equivalent daily wet food grams if feeding 100% wet */
  wetFoodGramsPerDay: number;
  /** Recommended dry grams/day under current wetFoodRatio */
  mixedDryGramsPerDay: number;
  /** Recommended wet grams/day under current wetFoodRatio */
  mixedWetGramsPerDay: number;
  mealsPerDay: number;
  gramsPerMeal: number;
  cupsPerDayApprox: number;
  dailyWaterMlMin: number;
  dailyWaterMlMax: number;
  dailyWaterTargetMl: number;
  /** Max 10% of daily kcal for treats */
  treatBudgetKcal: number;
  lifeStage: LifeStage;
  isInformationalOnly: true;
}

export interface NutritionSummary {
  species: PetSpecies;
  plan: NutritionPlan;
  consumedKcal: number;
  remainingKcal: number;
  mealKcal: number;
  treatKcal: number;
  treatBudgetExceeded: boolean;
  consumedGrams: number;
  remainingGrams: number;
  mealsLoggedToday: number;
  mealsTargetToday: number;
  treatsLoggedToday: number;
  waterLoggedMl: number;
  waterTargetMl: number;
  waterRemainingMl: number;
  waterLogsToday: number;
  calorieProgressPercent: number;
  hydrationProgressPercent: number;
  nextMealDueAt: number | null;
  minutesUntilNextMeal: number | null;
  lastMealAt: number | null;
  lastWaterAt: number | null;
}

export type CompanionMood = 'thriving' | 'happy' | 'content' | 'needs_attention' | 'urgent';

export type CompanionStatStatus = 'optimal' | 'good' | 'fair' | 'low';

export type SuggestedActionCategory =
  | 'walk'
  | 'play'
  | 'meal'
  | 'water'
  | 'potty'
  | 'litter'
  | 'nap'
  | 'grooming'
  | 'celebrate';

export interface SuggestedAction {
  category: SuggestedActionCategory;
  priority: 'urgent' | 'high' | 'normal' | 'low';
  titleEN: string;
  titleTR: string;
  detailEN: string;
  detailTR: string;
  targetEventType?: EventType;
}

export interface CompanionStatMetric {
  score: number;
  status: CompanionStatStatus;
  labelEN: string;
  labelTR: string;
  detailEN: string;
  detailTR: string;
}

export interface CompanionStats {
  species: PetSpecies;
  /** 0–100 daily walk (dog) or play/enrichment (cat) score */
  exercise: number;
  /** 0–100 daily nutrition (kcal & meal rhythm) score */
  nutrition: number;
  /** 0–100 daily hydration (water ml vs target) score */
  hydration: number;
  /** 0–100 bladder readiness (dog) or litter freshness (cat) score */
  pottyOrLitter: number;
  /** 0–100 rest / sleep balance score */
  rest: number;
  /** 0–100 weighted overall vitality score */
  overallVitality: number;
  mood: CompanionMood;
  moodLabelEN: string;
  moodLabelTR: string;
  moodEmoji: string;
  /** Companion bond level (1..50) */
  bondLevel: number;
  nextSuggestedAction: SuggestedAction;
  metrics: {
    exercise: CompanionStatMetric;
    nutrition: CompanionStatMetric;
    hydration: CompanionStatMetric;
    pottyOrLitter: CompanionStatMetric;
    rest: CompanionStatMetric;
  };
}

export interface CarePassportData {
  generatedAtIso: string;
  species: PetSpecies;
  petName: string;
  puppyName: string;
  breedNameEN: string;
  breedNameTR: string;
  ageInWeeks: number;
  lifeStage: LifeStageInfo;
  currentWeightKg: number;
  weightStatus: WeightPercentileResult['status'];
  microchipId?: string;
  vetName?: string;
  vetPhone?: string;
  allergies?: string;
  foodBrand?: string;
  nutrition: NutritionPlan;
  pottyCadenceMinutes: number;
  maxWakeWindowMinutes: number;
  dailyActivityGoalMinutes: number;
  completedVaccines: VaccineItem[];
  upcomingVaccines: VaccineItem[];
  preventativeReminders: PreventativeReminder[];
  nextUpcomingHealthEvent: UpcomingHealthEvent | null;
  shareTextEN: string;
  shareTextTR: string;
}
