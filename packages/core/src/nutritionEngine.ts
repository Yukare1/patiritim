import { getBreedById, resolvePetSpecies } from './breeds.js';
import type {
  ActivityLevel,
  BreedInfo,
  FoodType,
  LifeStage,
  NutritionInput,
  NutritionPlan,
  NutritionSummary,
  PetEvent,
  PetProfile,
  PetSpecies,
} from './types.js';
import { clamp, DAY_MS, getAgeInWeeks, MINUTE_MS, roundTo } from './utils.js';

export const DEFAULT_DOG_DRY_KCAL_PER_100G = 370;
export const DEFAULT_CAT_DRY_KCAL_PER_100G = 385;
export const DEFAULT_WET_KCAL_PER_100G = 85;
export const DEFAULT_RAW_KCAL_PER_100G = 145;
export const DEFAULT_HOME_COOKED_KCAL_PER_100G = 135;
export const DEFAULT_TREAT_KCAL_PER_100G = 320;

export function getRecommendedMealsPerDayForSpecies(
  ageInWeeks: number,
  species: PetSpecies = 'dog',
): number {
  if (species === 'cat') {
    if (ageInWeeks <= 16) return 4;
    if (ageInWeeks <= 36) return 3;
    return 2;
  }
  if (ageInWeeks <= 12) return 4;
  if (ageInWeeks <= 24) return 3;
  return 2;
}

export function estimateMealKcal(
  grams: number,
  foodType: FoodType = 'kibble',
  dryKcalPer100g = DEFAULT_DOG_DRY_KCAL_PER_100G,
  wetKcalPer100g = DEFAULT_WET_KCAL_PER_100G,
): number {
  const safeGrams = Math.max(0, grams);
  let kcalPer100g: number;
  switch (foodType) {
    case 'wet':
      kcalPer100g = wetKcalPer100g;
      break;
    case 'raw':
      kcalPer100g = DEFAULT_RAW_KCAL_PER_100G;
      break;
    case 'home_cooked':
      kcalPer100g = DEFAULT_HOME_COOKED_KCAL_PER_100G;
      break;
    case 'treat':
      kcalPer100g = DEFAULT_TREAT_KCAL_PER_100G;
      break;
    case 'kibble':
    default:
      kcalPer100g = dryKcalPer100g;
      break;
  }
  return Math.round((safeGrams / 100) * kcalPer100g);
}

function resolveLifeStageCode(ageInWeeks: number, breed: BreedInfo): LifeStage {
  const adultAgeWeeks = breed.adultAgeWeeks;
  const seniorAgeWeeks =
    breed.species === 'cat'
      ? 520 // ~10 years
      : breed.sizeClass === 'giant'
        ? 312
        : breed.sizeClass === 'large'
          ? 364
          : 416;

  if (ageInWeeks < 16) return 'young_puppy';
  if (ageInWeeks < 26) return 'older_puppy';
  if (ageInWeeks < adultAgeWeeks) return 'adolescent';
  if (ageInWeeks < seniorAgeWeeks) return 'adult';
  return 'senior';
}

function getDogMerFactor(
  stage: LifeStage,
  breed: BreedInfo,
  neutered: boolean,
  activityLevel: ActivityLevel,
): number {
  if (stage === 'young_puppy') {
    return 3.0;
  }
  if (stage === 'older_puppy') {
    return breed.sizeClass === 'giant' ? 2.2 : 2.4;
  }
  if (stage === 'adolescent') {
    return breed.sizeClass === 'giant' || breed.sizeClass === 'large' ? 1.85 : 2.0;
  }
  if (stage === 'senior') {
    return activityLevel === 'high' ? 1.45 : 1.25;
  }

  if (activityLevel === 'high') {
    return neutered ? 1.8 : 2.0;
  }
  if (activityLevel === 'low') {
    return neutered ? 1.3 : 1.45;
  }
  return neutered ? 1.5 : 1.65;
}

function getCatMerFactor(
  stage: LifeStage,
  breed: BreedInfo,
  neutered: boolean,
  activityLevel: ActivityLevel,
): number {
  const hairlessBonus = breed.coatType === 'hairless' ? 0.15 : 0;

  if (stage === 'young_puppy') {
    // Young kitten (<16w)
    return 2.5 + hairlessBonus;
  }
  if (stage === 'older_puppy') {
    // Growing kitten (16..26w)
    return 2.2 + hairlessBonus;
  }
  if (stage === 'adolescent') {
    // Junior cat (26w..adult)
    return 1.65 + hairlessBonus;
  }
  if (stage === 'senior') {
    return (activityLevel === 'high' ? 1.25 : 1.1) + hairlessBonus;
  }

  // Adult cat MER (WSAVA feline maintenance multipliers)
  if (activityLevel === 'high') {
    return (neutered ? 1.35 : 1.5) + hairlessBonus;
  }
  if (activityLevel === 'low') {
    return (neutered ? 1.05 : 1.2) + hairlessBonus;
  }
  return (neutered ? 1.2 : 1.35) + hairlessBonus;
}

/**
 * Species-aware Daily Kcal, Dry/Wet Grams & Water Target Calculator using veterinary RER × MER:
 * RER = 70 * (weightKg ^ 0.75), Daily Kcal = RER * species/life-stage MER factor.
 */
export function calculateDailyNutrition(input: NutritionInput): NutritionPlan {
  const breed = getBreedById(input.breedId);
  const species: PetSpecies = input.species ?? breed.species;
  const weightKg = clamp(input.weightKg, 0.4, 110);
  const ageInWeeks = clamp(input.ageInWeeks, 6, 900);
  const neutered = input.neutered ?? false;
  const activityLevel = input.activityLevel ?? breed.activityLevel;

  const defaultDryKcal =
    species === 'cat' ? DEFAULT_CAT_DRY_KCAL_PER_100G : DEFAULT_DOG_DRY_KCAL_PER_100G;
  const kcalPer100g = clamp(input.kcalPer100g ?? defaultDryKcal, 260, 500);
  const wetFoodKcalPer100g = clamp(
    input.wetFoodKcalPer100g ?? DEFAULT_WET_KCAL_PER_100G,
    55,
    160,
  );
  const wetFoodRatio = clamp(
    input.wetFoodRatio ?? (species === 'cat' ? 0.35 : 0),
    0,
    1,
  );

  const stage = resolveLifeStageCode(ageInWeeks, breed);
  const rerKcal = Math.round(70 * Math.pow(weightKg, 0.75));
  const merFactor = roundTo(
    species === 'cat'
      ? getCatMerFactor(stage, breed, neutered, activityLevel)
      : getDogMerFactor(stage, breed, neutered, activityLevel),
    2,
  );
  const dailyKcal = Math.round(rerKcal * merFactor);

  const dryFoodGramsPerDay = Math.round((dailyKcal / kcalPer100g) * 100);
  const wetFoodGramsPerDay = Math.round((dailyKcal / wetFoodKcalPer100g) * 100);
  const mixedDryGramsPerDay = Math.round(
    ((dailyKcal * (1 - wetFoodRatio)) / kcalPer100g) * 100,
  );
  const mixedWetGramsPerDay = Math.round(
    ((dailyKcal * wetFoodRatio) / wetFoodKcalPer100g) * 100,
  );

  const mealsPerDay = clamp(
    Math.round(
      input.dailyMealCount ?? getRecommendedMealsPerDayForSpecies(ageInWeeks, species),
    ),
    1,
    6,
  );
  const gramsPerMeal = Math.round(dryFoodGramsPerDay / mealsPerDay);
  const cupsPerDayApprox = roundTo(dryFoodGramsPerDay / 105, 2);

  // Species-calibrated daily water target:
  // Dogs: 50–70 ml/kg (target 60 ml/kg)
  // Cats: 45–60 ml/kg (target 52 ml/kg, floor 100ml for kittens)
  const dailyWaterMlMin =
    species === 'cat'
      ? Math.max(90, Math.round(weightKg * 45))
      : Math.round(weightKg * 50);
  const dailyWaterMlMax =
    species === 'cat'
      ? Math.max(130, Math.round(weightKg * 60))
      : Math.round(weightKg * 70);
  const defaultWaterTarget = Math.round((dailyWaterMlMin + dailyWaterMlMax) / 2);
  const dailyWaterTargetMl = Math.max(
    80,
    Math.round(input.dailyWaterGoalMl ?? defaultWaterTarget),
  );

  const treatBudgetKcal = Math.max(10, Math.round(dailyKcal * 0.1));

  return {
    species,
    rerKcal,
    merFactor,
    dailyKcal,
    kcalPer100g,
    dryFoodGramsPerDay,
    wetFoodKcalPer100g,
    wetFoodGramsPerDay,
    mixedDryGramsPerDay,
    mixedWetGramsPerDay,
    mealsPerDay,
    gramsPerMeal,
    cupsPerDayApprox,
    dailyWaterMlMin,
    dailyWaterMlMax,
    dailyWaterTargetMl,
    treatBudgetKcal,
    lifeStage: stage,
    isInformationalOnly: true,
  };
}

function getLocalStartOfDayMs(timestampMs: number): number {
  const d = new Date(timestampMs);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function getScheduledMealMinutes(
  mealsPerDay: number,
  wakeTimeMinutes = 420,
  bedTimeMinutes = 1320,
): number[] {
  const safeMeals = clamp(Math.round(mealsPerDay), 1, 6);
  const start = wakeTimeMinutes + 15;
  const end = Math.max(start + 180, bedTimeMinutes - 180);
  const slots: number[] = [];
  for (let i = 0; i < safeMeals; i++) {
    const ratio = safeMeals === 1 ? 0 : i / (safeMeals - 1);
    slots.push(Math.round(start + ratio * (end - start)));
  }
  return slots;
}

/**
 * Computes live daily nutrition & hydration progress (meals, treats, kcal, grams,
 * water ml logged today, remaining budgets, and next meal due timestamp).
 */
export function calculateNutritionSummary(
  profile: PetProfile,
  events: ReadonlyArray<PetEvent>,
  now: number = Date.now(),
): NutritionSummary {
  const species = resolvePetSpecies(profile);
  const ageInWeeks = profile.ageInWeeks ?? getAgeInWeeks(profile.birthDateIso, now);
  const wakeTimeMinutes = profile.wakeTimeMinutes ?? 420;
  const bedTimeMinutes = profile.bedTimeMinutes ?? 1320;

  const plan = calculateDailyNutrition({
    species,
    weightKg: profile.currentWeightKg,
    ageInWeeks,
    breedId: profile.breedId,
    neutered: profile.neutered,
    activityLevel: profile.activityLevel,
    kcalPer100g: profile.kcalPer100g,
    wetFoodKcalPer100g: profile.wetFoodKcalPer100g,
    wetFoodRatio: profile.wetFoodRatio,
    dailyWaterGoalMl: profile.dailyWaterGoalMl,
    dailyMealCount: profile.dailyMealCount,
  });

  const startOfDay = getLocalStartOfDayMs(now);
  const todayEvents = events
    .filter((ev) => ev.timestamp >= startOfDay && ev.timestamp <= now)
    .sort((a, b) => a.timestamp - b.timestamp);

  const defaultKcalPerMeal = Math.round(plan.dailyKcal / plan.mealsPerDay);
  const defaultWaterSipMl = Math.max(30, Math.round(plan.dailyWaterTargetMl / 5));
  const defaultTreatKcal = species === 'cat' ? 12 : 25;
  const defaultTreatGrams = species === 'cat' ? 4 : 8;

  let mealKcal = 0;
  let treatKcal = 0;
  let consumedGrams = 0;
  let mealsLoggedToday = 0;
  let treatsLoggedToday = 0;
  let waterLoggedMl = 0;
  let waterLogsToday = 0;
  let lastMealAt: number | null = null;
  let lastWaterAt: number | null = null;

  for (const ev of todayEvents) {
    if (ev.type === 'meal') {
      mealsLoggedToday++;
      lastMealAt = ev.timestamp;

      const foodType = ev.foodType ?? 'kibble';
      let kcal: number;
      let grams: number;

      if (ev.kcal !== undefined && ev.kcal > 0) {
        kcal = Math.round(ev.kcal);
        grams =
          ev.grams !== undefined && ev.grams > 0
            ? Math.round(ev.grams)
            : Math.round(
                (kcal /
                  (foodType === 'wet' ? plan.wetFoodKcalPer100g : plan.kcalPer100g)) *
                  100,
              );
      } else if (ev.grams !== undefined && ev.grams > 0) {
        grams = Math.round(ev.grams);
        kcal = estimateMealKcal(grams, foodType, plan.kcalPer100g, plan.wetFoodKcalPer100g);
      } else {
        kcal = defaultKcalPerMeal;
        grams = plan.gramsPerMeal;
      }

      mealKcal += kcal;
      consumedGrams += grams;

      // Wet food provides ~65% moisture credit toward daily hydration
      if (foodType === 'wet') {
        waterLoggedMl += Math.round(grams * 0.65);
      }
    } else if (ev.type === 'treat') {
      treatsLoggedToday++;
      const kcal =
        ev.kcal !== undefined && ev.kcal > 0
          ? Math.round(ev.kcal)
          : ev.grams !== undefined && ev.grams > 0
            ? estimateMealKcal(ev.grams, 'treat', plan.kcalPer100g, plan.wetFoodKcalPer100g)
            : defaultTreatKcal;
      const grams =
        ev.grams !== undefined && ev.grams > 0
          ? Math.round(ev.grams)
          : defaultTreatGrams;

      treatKcal += kcal;
      consumedGrams += grams;
    } else if (ev.type === 'water') {
      waterLogsToday++;
      lastWaterAt = ev.timestamp;
      const ml =
        ev.amountMl !== undefined && ev.amountMl > 0
          ? Math.round(ev.amountMl)
          : defaultWaterSipMl;
      waterLoggedMl += ml;
    }
  }

  const consumedKcal = mealKcal + treatKcal;
  const remainingKcal = Math.max(0, plan.dailyKcal - consumedKcal);
  const remainingGrams = Math.max(0, plan.dryFoodGramsPerDay - consumedGrams);
  const waterTargetMl = plan.dailyWaterTargetMl;
  const waterRemainingMl = Math.max(0, waterTargetMl - waterLoggedMl);

  const calorieProgressPercent = Math.round(
    clamp((consumedKcal / Math.max(1, plan.dailyKcal)) * 100, 0, 150),
  );
  const hydrationProgressPercent = Math.round(
    clamp((waterLoggedMl / Math.max(1, waterTargetMl)) * 100, 0, 150),
  );

  // Determine next meal due time
  const mealSlots = getScheduledMealMinutes(
    plan.mealsPerDay,
    wakeTimeMinutes,
    bedTimeMinutes,
  );
  let nextMealDueAt: number | null;
  if (mealsLoggedToday < mealSlots.length) {
    nextMealDueAt = startOfDay + mealSlots[mealsLoggedToday] * MINUTE_MS;
  } else {
    nextMealDueAt = startOfDay + DAY_MS + mealSlots[0] * MINUTE_MS;
  }

  const minutesUntilNextMeal =
    nextMealDueAt !== null ? Math.round((nextMealDueAt - now) / MINUTE_MS) : null;

  return {
    species,
    plan,
    consumedKcal,
    remainingKcal,
    mealKcal,
    treatKcal,
    treatBudgetExceeded: treatKcal > plan.treatBudgetKcal,
    consumedGrams,
    remainingGrams,
    mealsLoggedToday,
    mealsTargetToday: plan.mealsPerDay,
    treatsLoggedToday,
    waterLoggedMl,
    waterTargetMl,
    waterRemainingMl,
    waterLogsToday,
    calorieProgressPercent,
    hydrationProgressPercent,
    nextMealDueAt,
    minutesUntilNextMeal,
    lastMealAt,
    lastWaterAt,
  };
}
