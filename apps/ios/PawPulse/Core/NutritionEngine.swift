import Foundation

// MARK: - Species-Aware Nutrition & Hydration Engine (Dogs & Cats, 100% On-Device)

public enum NutritionEngine {
    public static func calculatePlan(
        profile: PetProfile,
        now: Date = Date()
    ) -> NutritionPlan {
        calculatePlan(
            species: profile.species,
            weightKg: profile.currentWeightKg,
            ageInWeeks: profile.ageInWeeks(now: now),
            breedId: profile.breedId,
            neutered: profile.neutered,
            activityLevel: profile.activityLevel,
            kcalPer100g: profile.kcalPer100g,
            preferredMealsPerDay: profile.dailyMealCount
        )
    }

    public static func calculatePlan(
        species: PetSpecies? = nil,
        weightKg: Double,
        ageInWeeks: Double,
        breedId: String,
        neutered: Bool = false,
        activityLevel: ActivityLevel? = nil,
        kcalPer100g: Int = 370,
        preferredMealsPerDay: Int? = nil
    ) -> NutritionPlan {
        let breed = BreedsDatabase.breed(for: breedId)
        let resolvedSpecies = species ?? breed.species
        let safeWeight = MathUtils.clamp(weightKg, min: 0.35, max: resolvedSpecies == .cat ? 16.0 : 110.0)
        let safeAge = MathUtils.clamp(ageInWeeks, min: 6.0, max: 1040.0)
        let level = activityLevel ?? breed.activityLevel
        let safeKcalPer100 = MathUtils.clamp(kcalPer100g, min: 260, max: 520)

        let stageInfo = AdultHealthEngine.lifeStage(ageInWeeks: safeAge, breedId: breed.id, species: resolvedSpecies)
        let rer = max(20, Int((70.0 * pow(safeWeight, 0.75)).rounded()))
        let mer = merFactor(species: resolvedSpecies, stage: stageInfo.stage, breed: breed, neutered: neutered, activityLevel: level)
        let dailyKcal = max(45, Int((Double(rer) * mer).rounded()))

        let dryGrams = max(15, Int(((Double(dailyKcal) / Double(safeKcalPer100)) * 100.0).rounded()))
        let wetGrams = max(35, Int(((Double(dailyKcal) / Double(FoodType.wetFood.defaultKcalPer100g)) * 100.0).rounded()))
        let treatBudget = max(12, Int((Double(dailyKcal) * 0.10).rounded()))

        let defaultMeals = recommendedMealsPerDay(species: resolvedSpecies, ageInWeeks: safeAge)
        let meals = MathUtils.clamp(preferredMealsPerDay ?? defaultMeals, min: 1, max: 5)
        let gramsPerMeal = max(8, Int((Double(dryGrams) / Double(meals)).rounded()))
        let cups = MathUtils.roundTo(Double(dryGrams) / 105.0, decimals: 2)

        // Hydration targets: Dogs 50–65 ml/kg (active +10%); Cats 45–55 ml/kg
        let activityHydrationBoost = level == .high ? 1.08 : 1.0
        let waterMin: Int
        let waterMax: Int
        let waterTarget: Int
        if resolvedSpecies == .cat {
            waterMin = max(110, Int((safeWeight * 45.0).rounded()))
            waterMax = max(150, Int((safeWeight * 55.0 * activityHydrationBoost).rounded()))
            waterTarget = max(130, Int((safeWeight * 50.0 * activityHydrationBoost).rounded()))
        } else {
            waterMin = max(140, Int((safeWeight * 50.0).rounded()))
            waterMax = max(200, Int((safeWeight * 65.0 * activityHydrationBoost).rounded()))
            waterTarget = max(170, Int((safeWeight * 56.0 * activityHydrationBoost).rounded()))
        }

        return NutritionPlan(
            species: resolvedSpecies,
            rerKcal: rer,
            merFactor: MathUtils.roundTo(mer, decimals: 2),
            dailyKcal: dailyKcal,
            kcalPer100g: safeKcalPer100,
            dryFoodGramsPerDay: dryGrams,
            wetFoodGramsPerDay: wetGrams,
            treatBudgetKcal: treatBudget,
            mealsPerDay: meals,
            gramsPerMeal: gramsPerMeal,
            cupsPerDayApprox: cups,
            dailyWaterMlMin: waterMin,
            dailyWaterMlMax: waterMax,
            dailyWaterMlTarget: waterTarget,
            lifeStage: stageInfo.stage
        )
    }

    public static func recommendedMealsPerDay(species: PetSpecies, ageInWeeks: Double) -> Int {
        if species == .cat {
            if ageInWeeks <= 16 { return 4 }
            if ageInWeeks <= 32 { return 3 }
            return 3
        }
        if ageInWeeks <= 12 { return 4 }
        if ageInWeeks <= 24 { return 3 }
        return 2
    }

    private static func merFactor(
        species: PetSpecies,
        stage: LifeStage,
        breed: BreedInfo,
        neutered: Bool,
        activityLevel: ActivityLevel
    ) -> Double {
        if species == .cat {
            switch stage {
            case .youngPuppy: return 2.5
            case .olderPuppy: return 2.0
            case .adolescent: return 1.65
            case .senior: return activityLevel == .high ? 1.25 : 1.12
            case .adult:
                switch activityLevel {
                case .high: return neutered ? 1.38 : 1.58
                case .low: return neutered ? 1.10 : 1.28
                case .moderate: return neutered ? 1.22 : 1.40
                }
            }
        } else {
            switch stage {
            case .youngPuppy: return 3.0
            case .olderPuppy: return breed.sizeClass == .giant ? 2.2 : 2.4
            case .adolescent: return (breed.sizeClass == .giant || breed.sizeClass == .large) ? 1.85 : 2.0
            case .senior: return activityLevel == .high ? 1.45 : 1.25
            case .adult:
                switch activityLevel {
                case .high: return neutered ? 1.8 : 2.0
                case .low: return neutered ? 1.3 : 1.45
                case .moderate: return neutered ? 1.5 : 1.65
                }
            }
        }
    }

    public static func estimateKcal(
        foodType: FoodType,
        grams: Int,
        profileKcalPer100g: Int = 370
    ) -> Int {
        let safeGrams = max(1, grams)
        let density = foodType == .kibble ? MathUtils.clamp(profileKcalPer100g, min: 260, max: 520) : foodType.defaultKcalPer100g
        return max(1, Int((Double(safeGrams) * Double(density) / 100.0).rounded()))
    }

    public static func defaultPortionGrams(for profile: PetProfile, foodType: FoodType) -> Int {
        let plan = calculatePlan(profile: profile)
        switch foodType {
        case .kibble:
            return max(15, plan.gramsPerMeal)
        case .wetFood:
            return profile.species == .cat ? 85 : max(85, Int((Double(plan.wetFoodGramsPerDay) / Double(max(1, plan.mealsPerDay))).rounded()))
        case .raw, .homeCooked:
            return max(40, Int((Double(plan.gramsPerMeal) * 1.45).rounded()))
        case .treat:
            return profile.species == .cat ? 5 : 10
        }
    }

    public static func defaultWaterServingMl(for species: PetSpecies) -> Int {
        species == .cat ? 50 : 100
    }

    public static func suggestedMealSlot(at now: Date = Date()) -> MealSlot {
        let mins = MathUtils.getMinutesOfDay(now)
        if mins < 660 { return .breakfast }
        if mins < 930 { return .lunch }
        if mins < 1260 { return .dinner }
        return .snack
    }

    public static func summarizeToday(
        profile: PetProfile,
        events: [PetEvent],
        now: Date = Date()
    ) -> DailyNutritionSummary {
        let plan = calculatePlan(profile: profile, now: now)
        let calendar = Calendar.current
        let startOfDay = calendar.startOfDay(for: now)

        let todayEvents = events
            .filter { $0.timestamp >= startOfDay && $0.timestamp <= now && $0.type.isNutritionEvent }
            .sorted { $0.timestamp < $1.timestamp }

        var kcalConsumed = 0
        var gramsConsumed = 0
        var dryGrams = 0
        var wetGrams = 0
        var treatKcal = 0
        var mealsCount = 0
        var directWaterMl = 0
        var wetFoodHydrationMl = 0

        let defaultMealKcal = max(30, Int((Double(plan.dailyKcal) / Double(max(1, plan.mealsPerDay))).rounded()))
        let defaultWaterServing = defaultWaterServingMl(for: profile.species)

        for ev in todayEvents {
            switch ev.type {
            case .meal:
                mealsCount += 1
                let fType = ev.foodType ?? .kibble
                let grams = ev.grams ?? defaultPortionGrams(for: profile, foodType: fType)
                let kcal = ev.kcal ?? (ev.grams != nil ? estimateKcal(foodType: fType, grams: grams, profileKcalPer100g: profile.kcalPer100g) : defaultMealKcal)
                gramsConsumed += grams
                kcalConsumed += kcal
                if fType == .wetFood {
                    wetGrams += grams
                    wetFoodHydrationMl += Int((Double(grams) * fType.moistureFraction).rounded())
                } else if fType == .raw || fType == .homeCooked {
                    wetGrams += grams
                    wetFoodHydrationMl += Int((Double(grams) * fType.moistureFraction).rounded())
                } else {
                    dryGrams += grams
                }

            case .treat:
                let grams = ev.grams ?? (profile.species == .cat ? 5 : 10)
                let kcal = ev.kcal ?? (profile.species == .cat ? 15 : 25)
                gramsConsumed += grams
                kcalConsumed += kcal
                treatKcal += kcal

            case .water:
                let ml = ev.waterMl ?? defaultWaterServing
                directWaterMl += max(10, ml)

            default:
                break
            }
        }

        let waterGoal = max(120, profile.dailyWaterGoalMl > 0 ? profile.dailyWaterGoalMl : plan.dailyWaterMlTarget)
        let totalHydration = directWaterMl + wetFoodHydrationMl
        let kcalRemaining = max(0, plan.dailyKcal - kcalConsumed)
        let gramsRemaining = max(0, plan.dryFoodGramsPerDay - dryGrams)
        let waterRemaining = max(0, waterGoal - totalHydration)

        let kcalProgress = MathUtils.clamp(Double(kcalConsumed) / Double(max(1, plan.dailyKcal)), min: 0, max: 1.5)
        let waterProgress = MathUtils.clamp(Double(totalHydration) / Double(max(1, waterGoal)), min: 0, max: 1.5)

        let nextMealDue = computeNextMealDueAt(
            profile: profile,
            mealsGoal: plan.mealsPerDay,
            mealsLoggedToday: mealsCount,
            now: now
        )

        return DailyNutritionSummary(
            plan: plan,
            kcalConsumedToday: kcalConsumed,
            kcalRemainingToday: kcalRemaining,
            kcalProgress: kcalProgress,
            gramsConsumedToday: gramsConsumed,
            gramsRemainingToday: gramsRemaining,
            dryFoodGramsToday: dryGrams,
            wetFoodGramsToday: wetGrams,
            treatKcalToday: treatKcal,
            treatBudgetKcal: plan.treatBudgetKcal,
            mealsLoggedToday: mealsCount,
            mealsGoalToday: plan.mealsPerDay,
            waterMlConsumedToday: directWaterMl,
            hydrationFromWetFoodMl: wetFoodHydrationMl,
            totalHydrationMlToday: totalHydration,
            waterMlGoalToday: waterGoal,
            waterMlRemainingToday: waterRemaining,
            waterProgress: waterProgress,
            nextMealDueAt: nextMealDue,
            todayFeedingEvents: todayEvents
        )
    }

    private static func computeNextMealDueAt(
        profile: PetProfile,
        mealsGoal: Int,
        mealsLoggedToday: Int,
        now: Date
    ) -> Date? {
        let calendar = Calendar.current
        let startOfDay = calendar.startOfDay(for: now)
        let wake = MathUtils.clamp(profile.wakeTimeMinutes, min: 300, max: 600)
        let bed = MathUtils.clamp(profile.bedTimeMinutes, min: 1140, max: 1410)
        let firstMeal = wake + 20
        let lastMeal = max(firstMeal + 240, bed - 150)

        var slotMinutes: [Int] = []
        let count = max(1, mealsGoal)
        for idx in 0..<count {
            let ratio = count == 1 ? 0.0 : Double(idx) / Double(count - 1)
            let mins = Int((Double(firstMeal) + ratio * Double(lastMeal - firstMeal)).rounded())
            slotMinutes.append(mins)
        }

        if mealsLoggedToday < slotMinutes.count {
            let targetMin = slotMinutes[mealsLoggedToday]
            return startOfDay.addingTimeInterval(Double(targetMin) * 60.0)
        }

        // All meals logged today -> tomorrow's breakfast
        return startOfDay.addingTimeInterval(Double(1440 + firstMeal) * 60.0)
    }
}
