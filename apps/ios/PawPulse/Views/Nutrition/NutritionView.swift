import SwiftUI

// MARK: - Tab 2: Nutrition & Hydration (Daily Kcal/Gram Ring, Hydration Tracker, Quick Meal Logger & Feeding Timeline)

public struct NutritionView: View {
    @Bindable var store: AppStore

    @State private var selectedSlot: MealSlot = NutritionEngine.suggestedMealSlot()
    @State private var selectedFoodType: FoodType = .kibble
    @State private var portionGrams: Double = 90
    @State private var hasSeededPortion: Bool = false

    public init(store: AppStore) {
        self.store = store
    }

    private var estimatedKcal: Int {
        NutritionEngine.estimateKcal(
            foodType: selectedFoodType,
            grams: Int(portionGrams.rounded()),
            profileKcalPer100g: store.profile.kcalPer100g
        )
    }

    public var body: some View {
        let summary = store.nutritionSummary()
        let isCat = store.profile.species == .cat

        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 16) {
                        // Header
                        HStack {
                            VStack(alignment: .leading, spacing: 3) {
                                Text(store.t("nutrition.title"))
                                    .font(.system(size: 25, weight: .black, design: .rounded))
                                    .foregroundStyle(AppTheme.deepPine)
                                Text("\(store.profile.avatarEmoji) \(store.profile.name) • \(String(format: "%.1f", store.profile.currentWeightKg)) kg • RER \(summary.plan.rerKcal) × \(String(format: "%.2f", summary.plan.merFactor))")
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(AppTheme.inkSecondary)
                            }
                            Spacer()
                        }

                        // 1. Daily Calorie & Gram Target Hero Ring
                        calorieHeroCard(summary: summary)

                        // 2. Hydration Tracker Card (Highlighted for Dogs & Cats + Wet Food Moisture Bonus!)
                        hydrationTrackerCard(summary: summary, isCat: isCat)

                        // 3. Quick Meal Logger Card
                        quickMealLoggerCard

                        // 4. Meal & Hydration Schedule + RER/MER Calibration
                        mealRemindersAndCalibrationCard(summary: summary)

                        // 5. Today's Chronological Feeding & Hydration Timeline
                        todayFeedingTimelineCard(summary: summary)
                    }
                    .padding(.horizontal, 16)
                    .padding(.top, 10)
                    .padding(.bottom, 96)
                }
            }
            .navigationBarHidden(true)
            .onAppear {
                if !hasSeededPortion {
                    portionGrams = Double(NutritionEngine.defaultPortionGrams(for: store.profile, foodType: selectedFoodType))
                    hasSeededPortion = true
                }
            }
            .onChange(of: store.activePetId) { _, _ in
                portionGrams = Double(NutritionEngine.defaultPortionGrams(for: store.profile, foodType: selectedFoodType))
            }
        }
    }

    // MARK: - 1. Calorie & Gram Hero Ring Card

    private func calorieHeroCard(summary: DailyNutritionSummary) -> some View {
        let plan = summary.plan
        let pct = Int(min(150, summary.kcalProgress * 100.0).rounded())

        return VStack(spacing: 15) {
            HStack(spacing: 16) {
                ZStack {
                    CompanionProgressRing(
                        progress: summary.kcalProgress,
                        tint: summary.kcalProgress > 1.15 ? AppTheme.codeRed : AppTheme.warmAmber,
                        trackColor: Color.white.opacity(0.16),
                        lineWidth: 12,
                        size: 112
                    )
                    VStack(spacing: 1) {
                        Text("\(summary.kcalConsumedToday)")
                            .font(.system(size: 24, weight: .black, design: .rounded))
                            .monospacedDigit()
                            .foregroundStyle(AppTheme.oatmeal)
                        Text("/ \(plan.dailyKcal) kcal")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(AppTheme.softSage)
                        Text("\(pct)%")
                            .font(.system(size: 10, weight: .black))
                            .foregroundStyle(AppTheme.warmAmber)
                    }
                }

                VStack(alignment: .leading, spacing: 8) {
                    Text(store.t("nutrition.caloriesCard"))
                        .font(.subheadline.weight(.black))
                        .foregroundStyle(AppTheme.oatmeal)

                    HStack(spacing: 8) {
                        darkMiniMetric(
                            title: store.t("nutrition.remaining"),
                            value: "\(summary.kcalRemainingToday) kcal"
                        )
                        darkMiniMetric(
                            title: store.locale == .tr ? "Öğünler" : "Meals",
                            value: "\(summary.mealsLoggedToday)/\(summary.mealsGoalToday)"
                        )
                    }

                    if let nextMeal = summary.nextMealDueAt {
                        HStack(spacing: 5) {
                            Image(systemName: "clock.fill")
                                .font(.caption2)
                                .foregroundStyle(AppTheme.warmAmber)
                            Text("\(store.t("nutrition.nextMeal")): \(nextMeal.formatted(date: .omitted, time: .shortened))")
                                .font(.caption2.weight(.bold))
                                .foregroundStyle(AppTheme.oatmeal.opacity(0.9))
                        }
                    }
                }
                Spacer(minLength: 0)
            }

            // Target Breakdown Tiles
            HStack(spacing: 8) {
                targetChip(title: store.t("nutrition.dryTarget"), value: "\(plan.dryFoodGramsPerDay)g")
                targetChip(title: store.t("nutrition.wetTarget"), value: "\(plan.wetFoodGramsPerDay)g")
                targetChip(title: store.t("nutrition.treatBudget"), value: "\(summary.treatKcalToday)/\(summary.treatBudgetKcal) kcal")
            }
        }
        .padding(18)
        .background(AppTheme.heroGradient(for: store.profile.species))
        .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
        .shadow(color: AppTheme.deepPine.opacity(0.20), radius: 14, x: 0, y: 6)
    }

    private func darkMiniMetric(title: String, value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title)
                .font(.system(size: 10, weight: .semibold))
                .foregroundStyle(AppTheme.softSage)
            Text(value)
                .font(.caption.weight(.black))
                .foregroundStyle(AppTheme.oatmeal)
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .background(Color.white.opacity(0.11))
        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
    }

    private func targetChip(title: String, value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(value)
                .font(.caption.weight(.black))
                .foregroundStyle(AppTheme.warmAmber)
                .lineLimit(1)
                .minimumScaleFactor(0.8)
            Text(title)
                .font(.system(size: 9, weight: .semibold))
                .foregroundStyle(AppTheme.oatmeal.opacity(0.8))
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(9)
        .background(Color.white.opacity(0.09))
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }

    // MARK: - 2. Hydration Tracker Card

    private func hydrationTrackerCard(summary: DailyNutritionSummary, isCat: Bool) -> some View {
        let pct = Int(min(150, summary.waterProgress * 100.0).rounded())
        let quickMlOptions: [Int] = isCat ? [30, 50, 100] : [50, 100, 200]

        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                HStack(spacing: 8) {
                    Image(systemName: "drop.fill")
                        .font(.title3)
                        .foregroundStyle(AppTheme.hydrationBlue)
                        .frame(width: 36, height: 36)
                        .background(AppTheme.softSky)
                        .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
                    VStack(alignment: .leading, spacing: 2) {
                        Text(store.t("nutrition.hydrationCard"))
                            .font(.headline.weight(.black))
                            .foregroundStyle(AppTheme.deepPine)
                        Text("\(summary.totalHydrationMlToday) / \(summary.waterMlGoalToday) ml (\(pct)%)")
                            .font(.caption.weight(.bold))
                            .foregroundStyle(AppTheme.hydrationBlue)
                    }
                }
                Spacer()
                if summary.hydrationFromWetFoodMl > 0 {
                    PillBadge(
                        store.t("nutrition.wetBonus", vars: ["ml": "\(summary.hydrationFromWetFoodMl)"]),
                        tint: AppTheme.hydrationBlue
                    )
                }
            }

            // Animated Hydration Gauge Bar
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(AppTheme.softSky).frame(height: 14)
                    Capsule()
                        .fill(
                            LinearGradient(
                                colors: [AppTheme.hydrationBlue.opacity(0.75), AppTheme.hydrationBlue],
                                startPoint: .leading,
                                endPoint: .trailing
                            )
                        )
                        .frame(width: max(16, geo.size.width * CGFloat(min(1.0, summary.waterProgress))), height: 14)
                        .animation(.spring(response: 0.45, dampingFraction: 0.8), value: summary.waterProgress)
                }
            }
            .frame(height: 14)

            Text(isCat ? store.t("nutrition.hydrationCatHint") : store.t("nutrition.hydrationDogHint"))
                .font(.caption2.weight(.medium))
                .foregroundStyle(AppTheme.inkSecondary)

            // Quick-Add Hydration Buttons
            HStack(spacing: 10) {
                ForEach(quickMlOptions, id: \.self) { ml in
                    Button {
                        store.logWater(ml: ml)
                    } label: {
                        HStack(spacing: 4) {
                            Image(systemName: "plus.circle.fill")
                                .font(.caption)
                            Text("+\(ml) ml")
                                .font(.caption.weight(.black))
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 11)
                        .background(AppTheme.softSky)
                        .foregroundStyle(AppTheme.hydrationBlue)
                        .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
                        .overlay(
                            RoundedRectangle(cornerRadius: 13, style: .continuous)
                                .stroke(AppTheme.hydrationBlue.opacity(0.35), lineWidth: 1)
                        )
                    }
                    .buttonStyle(TactileButtonStyle())
                }
            }
        }
        .editorialCard()
    }

    // MARK: - 3. Quick Meal Logger Card

    private var quickMealLoggerCard: some View {
        VStack(alignment: .leading, spacing: 13) {
            HStack {
                Text(store.t("nutrition.quickMeal"))
                    .font(.headline.weight(.black))
                    .foregroundStyle(AppTheme.deepPine)
                Spacer()
                PillBadge("~\(estimatedKcal) kcal", tint: AppTheme.terracotta, filled: true)
            }

            // Meal Slot Chips
            VStack(alignment: .leading, spacing: 6) {
                Text(store.t("nutrition.mealSlot"))
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(AppTheme.inkSecondary)

                HStack(spacing: 7) {
                    ForEach(MealSlot.allCases, id: \.self) { slot in
                        let active = selectedSlot == slot
                        Button {
                            selectedSlot = slot
                            HapticsManager.shared.gentleTap()
                        } label: {
                            VStack(spacing: 2) {
                                Text(slot.emoji).font(.subheadline)
                                Text(slot.displayName(locale: store.locale))
                                    .font(.system(size: 10, weight: .bold))
                                    .lineLimit(1)
                                    .minimumScaleFactor(0.75)
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 8)
                            .background(active ? AppTheme.deepPine : AppTheme.warmPaper)
                            .foregroundStyle(active ? AppTheme.oatmeal : AppTheme.deepPine)
                            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                            .overlay(
                                RoundedRectangle(cornerRadius: 12, style: .continuous)
                                    .stroke(active ? AppTheme.deepPine : AppTheme.border, lineWidth: 1)
                            )
                        }
                        .buttonStyle(TactileButtonStyle())
                    }
                }
            }

            // Food Type Selector Chips
            VStack(alignment: .leading, spacing: 6) {
                Text(store.t("nutrition.foodType"))
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(AppTheme.inkSecondary)

                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(FoodType.allCases, id: \.self) { fType in
                            let active = selectedFoodType == fType
                            Button {
                                selectedFoodType = fType
                                portionGrams = Double(NutritionEngine.defaultPortionGrams(for: store.profile, foodType: fType))
                                HapticsManager.shared.gentleTap()
                            } label: {
                                HStack(spacing: 5) {
                                    Text(fType.emoji)
                                    Text(fType.displayName(locale: store.locale))
                                        .font(.caption.weight(.bold))
                                }
                                .padding(.horizontal, 12)
                                .padding(.vertical, 8)
                                .background(active ? AppTheme.terracotta : AppTheme.sageMuted)
                                .foregroundStyle(active ? .white : AppTheme.deepPine)
                                .clipShape(Capsule())
                            }
                            .buttonStyle(TactileButtonStyle())
                        }
                    }
                }
            }

            // Adjustable Grams Stepper & Slider + Live Auto Kcal
            VStack(spacing: 8) {
                HStack {
                    Text(store.t("nutrition.portionGrams"))
                        .font(.caption.weight(.bold))
                        .foregroundStyle(AppTheme.deepPine)
                    Spacer()
                    Text("\(Int(portionGrams.rounded())) g")
                        .font(.system(.title3, design: .rounded).weight(.black))
                        .foregroundStyle(AppTheme.terracotta)
                    Stepper("", value: $portionGrams, in: 5...500, step: 5)
                        .labelsHidden()
                }

                Slider(value: $portionGrams, in: 5...450, step: 5)
                    .tint(AppTheme.terracotta)
            }

            Button {
                store.logMeal(
                    foodType: selectedFoodType,
                    mealSlot: selectedSlot,
                    grams: Int(portionGrams.rounded()),
                    kcal: estimatedKcal
                )
            } label: {
                HStack(spacing: 8) {
                    Text(selectedFoodType.emoji)
                    Text("\(store.t("nutrition.quickMeal")) • \(Int(portionGrams.rounded()))g (\(estimatedKcal) kcal)")
                        .font(.subheadline.weight(.black))
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 14)
                .background(AppTheme.deepPine)
                .foregroundStyle(AppTheme.oatmeal)
                .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
            }
            .buttonStyle(TactileButtonStyle())
        }
        .editorialCard()
    }

    // MARK: - 4. Meal & Hydration Reminders + RER/MER Calibration

    private func mealRemindersAndCalibrationCard(summary: DailyNutritionSummary) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(store.t("nutrition.mealReminders"))
                .font(.headline.weight(.black))
                .foregroundStyle(AppTheme.deepPine)

            Toggle(isOn: Binding(
                get: { store.reminders.mealRemindersEnabled },
                set: { val in store.updateReminders { $0.mealRemindersEnabled = val } }
            )) {
                Label(store.t("reminders.meals"), systemImage: "fork.knife")
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(AppTheme.deepPine)
            }
            .tint(AppTheme.terracotta)

            Toggle(isOn: Binding(
                get: { store.reminders.hydrationRemindersEnabled },
                set: { val in store.updateReminders { $0.hydrationRemindersEnabled = val } }
            )) {
                Label(store.t("reminders.hydration"), systemImage: "drop.fill")
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(AppTheme.deepPine)
            }
            .tint(AppTheme.hydrationBlue)

            Divider()

            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Text(store.locale == .tr ? "Kuru Mama Enerjisi: \(store.profile.kcalPer100g) kcal/100g" : "Kibble Density: \(store.profile.kcalPer100g) kcal/100g")
                        .font(.caption.weight(.bold))
                        .foregroundStyle(AppTheme.deepPine)
                    Spacer()
                }
                Slider(
                    value: Binding(
                        get: { Double(store.profile.kcalPer100g) },
                        set: { store.profile.kcalPer100g = Int($0.rounded()) }
                    ),
                    in: 280...460,
                    step: 10
                )
                .tint(AppTheme.deepPine)

                Stepper(value: Binding(
                    get: { store.profile.dailyMealCount },
                    set: { store.updateActivePetGoals(mealCount: $0) }
                ), in: 1...5) {
                    HStack {
                        Text(store.locale == .tr ? "Günlük Öğün Sayısı" : "Daily Meals Target")
                            .font(.caption.weight(.bold))
                            .foregroundStyle(AppTheme.deepPine)
                        Spacer()
                        Text("\(store.profile.dailyMealCount)x (\(summary.plan.gramsPerMeal)g)")
                            .font(.caption.weight(.black))
                            .foregroundStyle(AppTheme.terracotta)
                    }
                }

                Toggle(store.locale == .tr ? "Kısırlaştırılmış" : "Spayed / Neutered", isOn: $store.profile.neutered)
                    .font(.caption.weight(.bold))
                    .tint(AppTheme.deepPine)

                Picker("", selection: $store.profile.activityLevel) {
                    Text(ActivityLevel.low.label(locale: store.locale)).tag(ActivityLevel.low)
                    Text(ActivityLevel.moderate.label(locale: store.locale)).tag(ActivityLevel.moderate)
                    Text(ActivityLevel.high.label(locale: store.locale)).tag(ActivityLevel.high)
                }
                .pickerStyle(.segmented)
            }
        }
        .editorialCard()
    }

    // MARK: - 5. Today's Chronological Feeding & Hydration Timeline

    private func todayFeedingTimelineCard(summary: DailyNutritionSummary) -> some View {
        let items = summary.todayFeedingEvents.reversed()

        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text(store.t("nutrition.todayTimeline"))
                    .font(.headline.weight(.black))
                    .foregroundStyle(AppTheme.deepPine)
                Spacer()
                PillBadge("\(summary.todayFeedingEvents.count)", tint: AppTheme.deepPine)
            }

            if summary.todayFeedingEvents.isEmpty {
                Text(store.t("nutrition.emptyTimeline"))
                    .font(.caption)
                    .foregroundStyle(AppTheme.inkSecondary)
            } else {
                ForEach(Array(items)) { ev in
                    HStack(spacing: 10) {
                        Text(ev.foodType?.emoji ?? ev.type.emoji(for: store.profile.species))
                            .font(.title3)
                            .frame(width: 34, height: 34)
                            .background(AppTheme.color(for: ev.type).opacity(0.14))
                            .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))

                        VStack(alignment: .leading, spacing: 2) {
                            Text(feedingRowTitle(ev))
                                .font(.caption.weight(.bold))
                                .foregroundStyle(AppTheme.ink)
                            Text("\(ev.timestamp.formatted(date: .omitted, time: .shortened)) • \(ev.actorName)")
                                .font(.caption2)
                                .foregroundStyle(AppTheme.inkSecondary)
                        }

                        Spacer()

                        if let ml = ev.waterMl, ev.type == .water {
                            PillBadge("+\(ml) ml", tint: AppTheme.hydrationBlue)
                        } else if let kcal = ev.kcal {
                            PillBadge("\(kcal) kcal", tint: AppTheme.terracotta)
                        }

                        Button {
                            store.deleteEvent(id: ev.id)
                        } label: {
                            Image(systemName: "trash")
                                .font(.caption2)
                                .foregroundStyle(AppTheme.inkSecondary.opacity(0.6))
                        }
                    }
                    .padding(.vertical, 4)
                }
            }
        }
        .editorialCard()
    }

    private func feedingRowTitle(_ ev: PetEvent) -> String {
        if ev.type == .water {
            return L10n.eventLabel(.water, locale: store.locale, species: store.profile.species)
        }
        let foodName = ev.foodType?.displayName(locale: store.locale) ?? L10n.eventLabel(ev.type, locale: store.locale, species: store.profile.species)
        let slotText = ev.mealSlot.map { " • \($0.displayName(locale: store.locale))" } ?? ""
        let gramsText = ev.grams.map { " (\($0)g)" } ?? ""
        return "\(foodName)\(gramsText)\(slotText)"
    }
}
