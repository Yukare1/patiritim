import SwiftUI

// MARK: - 4-Step Dog & Cat Companion Onboarding Flow

public struct OnboardingFlowView: View {
    @Bindable var store: AppStore

    @State private var step: Int = 1
    @State private var species: PetSpecies = .dog
    @State private var petName: String = ""
    @State private var selectedAvatar: String = "🐶"
    @State private var selectedAccentHex: String = "#E05A3F"
    @State private var selectedBreedId: String = BreedsDatabase.defaultDogBreedId
    @State private var breedSearch: String = ""
    @State private var breedSizeFilter: SizeClass? = nil
    @State private var useBirthDate: Bool = false
    @State private var ageWeeks: Double = 20
    @State private var birthDate: Date = Calendar.current.date(byAdding: .weekOfYear, value: -20, to: Date()) ?? Date()
    @State private var weightKg: Double = 14.0
    @State private var dailyWalkGoalMinutes: Int = 45
    @State private var dailyMealCount: Int = 3
    @State private var neutered: Bool = false
    @State private var wakeTimeMinutes: Int = 420
    @State private var bedTimeMinutes: Int = 1320
    @State private var showPaywall: Bool = false

    private let dogAvatars = ["🐶", "🐕", "🐩", "🦮", "🐕‍🦺", "🦊"]
    private let catAvatars = ["🐱", "🐈", "🐈‍⬛", "🦁", "🐯", "🐾"]

    public init(store: AppStore) {
        self.store = store
    }

    private var effectiveAgeWeeks: Double {
        if useBirthDate {
            return MathUtils.getAgeInWeeks(birthDateIso: MathUtils.toIsoDate(birthDate))
        }
        return ageWeeks
    }

    private var selectedBreed: BreedInfo {
        BreedsDatabase.breed(for: selectedBreedId)
    }

    private var filteredBreeds: [BreedInfo] {
        BreedsDatabase.search(query: breedSearch, species: species, sizeClass: breedSizeFilter, locale: store.locale)
    }

    private var resolvedName: String {
        let trimmed = petName.trimmingCharacters(in: .whitespacesAndNewlines)
        if !trimmed.isEmpty { return trimmed }
        if species == .cat {
            return store.locale == .tr ? "Pamuk" : "Luna"
        }
        return store.locale == .tr ? "Tarçın" : "Milo"
    }

    private var nutritionPreview: NutritionPlan {
        NutritionEngine.calculatePlan(
            species: species,
            weightKg: weightKg,
            ageInWeeks: effectiveAgeWeeks,
            breedId: selectedBreedId,
            neutered: neutered,
            activityLevel: selectedBreed.activityLevel,
            preferredMealsPerDay: dailyMealCount
        )
    }

    private var shockReport: OnboardingShockReport {
        GamificationEngine.generateOnboardingShockReport(
            input: OnboardingQuizInput(
                species: species,
                puppyName: resolvedName,
                breedId: selectedBreedId,
                ageInWeeks: effectiveAgeWeeks,
                weightKg: weightKg,
                accidentsPerWeek: species == .cat ? 0 : 4,
                nightWakeups: species == .cat ? 0 : 1,
                bitingSeverity: .medium,
                householdSize: 2
            )
        )
    }

    public var body: some View {
        ZStack {
            AppTheme.oatmeal.ignoresSafeArea()

            VStack(spacing: 0) {
                topBar

                TabView(selection: $step) {
                    step1SpeciesChoice.tag(1)
                    step2IdentityBreedAgeWeight.tag(2)
                    step3DailyRoutine.tag(3)
                    step4CompanionBlueprint.tag(4)
                }
                .tabViewStyle(.page(indexDisplayMode: .never))
                .animation(.spring(response: 0.4, dampingFraction: 0.85), value: step)

                bottomActionBar
            }
        }
        .sheet(isPresented: $showPaywall) {
            PaywallView(store: store, isFromOnboarding: true) {
                showPaywall = false
                finalizeOnboarding()
            }
        }
    }

    // MARK: - Top Bar & 4-Step Progress

    private var topBar: some View {
        VStack(spacing: 10) {
            HStack {
                if step > 1 {
                    Button {
                        HapticsManager.shared.gentleTap()
                        withAnimation { step -= 1 }
                    } label: {
                        HStack(spacing: 4) {
                            Image(systemName: "chevron.left")
                            Text(store.t("common.back"))
                        }
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(AppTheme.deepPine)
                    }
                } else {
                    HStack(spacing: 6) {
                        Image(systemName: "pawprint.fill")
                            .foregroundStyle(AppTheme.terracotta)
                        Text(store.locale.brandName)
                            .font(.headline.weight(.black))
                            .foregroundStyle(AppTheme.deepPine)
                    }
                }

                Spacer()

                HStack(spacing: 8) {
                    Button {
                        store.toggleLocale()
                    } label: {
                        Text(store.locale == .en ? "🇬🇧 EN / TR" : "🇹🇷 TR / EN")
                            .font(.caption.weight(.bold))
                            .padding(.horizontal, 10)
                            .padding(.vertical, 6)
                            .background(AppTheme.softSage)
                            .foregroundStyle(AppTheme.deepPine)
                            .clipShape(Capsule())
                    }

                    if step == 1 {
                        Button {
                            store.launchDemoDashboard(species: species)
                        } label: {
                            Text(store.locale == .tr ? "Canlı Demo →" : "Live Demo →")
                                .font(.caption.weight(.bold))
                                .padding(.horizontal, 10)
                                .padding(.vertical, 6)
                                .background(AppTheme.deepPine.opacity(0.1))
                                .foregroundStyle(AppTheme.deepPine)
                                .clipShape(Capsule())
                        }
                    }
                }
            }

            // 4-Segment Progress Bar
            HStack(spacing: 6) {
                ForEach(1...4, id: \.self) { idx in
                    Capsule()
                        .fill(idx <= step ? AppTheme.terracotta : AppTheme.softSage)
                        .frame(height: 5)
                }
            }
        }
        .padding(.horizontal, 20)
        .padding(.top, 12)
        .padding(.bottom, 8)
    }

    // MARK: - Step 1: Choose Species (Dog / Cat)

    private var step1SpeciesChoice: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 20) {
                // Editorial Companion Hero Preview
                VStack(spacing: 14) {
                    HStack {
                        PillBadge(store.locale == .tr ? "KEDİ & KÖPEK" : "DOG & CAT HUB", tint: AppTheme.warmAmber, filled: true)
                        Spacer()
                        PillBadge(store.locale == .tr ? "⌚ Apple Watch Hazır" : "⌚ WatchOS Ready", tint: AppTheme.softSage)
                    }

                    HStack(spacing: 16) {
                        ZStack {
                            CompanionProgressRing(
                                progress: 0.88,
                                tint: AppTheme.warmAmber,
                                trackColor: Color.white.opacity(0.18),
                                lineWidth: 9,
                                size: 84
                            )
                            VStack(spacing: 0) {
                                Text(species == .cat ? "🐱" : "🐶").font(.title2)
                                Text("88").font(.system(.headline, design: .rounded).weight(.black)).foregroundStyle(AppTheme.oatmeal)
                            }
                        }

                        VStack(alignment: .leading, spacing: 5) {
                            Text(store.t("onboarding.step1.title"))
                                .font(.headline.weight(.black))
                                .foregroundStyle(AppTheme.oatmeal)
                                .fixedSize(horizontal: false, vertical: true)
                            Text(store.t("onboarding.step1.subtitle"))
                                .font(.caption)
                                .foregroundStyle(AppTheme.oatmeal.opacity(0.88))
                                .fixedSize(horizontal: false, vertical: true)
                        }
                    }
                }
                .padding(18)
                .background(AppTheme.heroGradient(for: species))
                .clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous))
                .shadow(color: AppTheme.deepPine.opacity(0.22), radius: 14, x: 0, y: 6)

                VStack(alignment: .leading, spacing: 6) {
                    Text(store.locale == .tr ? "ADIM 1 / 4" : "STEP 1 OF 4")
                        .font(.caption2.weight(.black))
                        .tracking(1.1)
                        .foregroundStyle(AppTheme.terracotta)
                    Text(store.t("species.title"))
                        .font(.system(size: 26, weight: .black, design: .rounded))
                        .foregroundStyle(AppTheme.deepPine)
                    Text(store.t("species.subtitle"))
                        .font(.subheadline)
                        .foregroundStyle(AppTheme.inkSecondary)
                }
                .frame(maxWidth: .infinity, alignment: .leading)

                // Tactile Dual-Species Cards
                VStack(spacing: 12) {
                    speciesChoiceCard(
                        target: .dog,
                        emoji: "🐶",
                        title: store.t("species.dog"),
                        subtitle: store.t("species.dogDesc"),
                        badge: store.locale == .tr ? "50+ Irk" : "50+ Breeds"
                    )

                    speciesChoiceCard(
                        target: .cat,
                        emoji: "🐱",
                        title: store.t("species.cat"),
                        subtitle: store.t("species.catDesc"),
                        badge: store.locale == .tr ? "26+ Kedi Irkı" : "26+ Breeds"
                    )
                }
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 12)
        }
    }

    private func speciesChoiceCard(
        target: PetSpecies,
        emoji: String,
        title: String,
        subtitle: String,
        badge: String
    ) -> some View {
        let isSelected = species == target
        return Button {
            HapticsManager.shared.gentleTap()
            selectSpecies(target)
        } label: {
            HStack(spacing: 14) {
                Text(emoji)
                    .font(.system(size: 42))
                    .frame(width: 66, height: 66)
                    .background(isSelected ? Color.white.opacity(0.16) : AppTheme.sageMuted)
                    .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))

                VStack(alignment: .leading, spacing: 4) {
                    HStack(spacing: 6) {
                        Text(title)
                            .font(.title3.weight(.black))
                            .foregroundStyle(isSelected ? AppTheme.oatmeal : AppTheme.deepPine)
                        PillBadge(badge, tint: isSelected ? AppTheme.warmAmber : AppTheme.terracotta, filled: isSelected)
                    }
                    Text(subtitle)
                        .font(.caption)
                        .foregroundStyle(isSelected ? AppTheme.oatmeal.opacity(0.86) : AppTheme.inkSecondary)
                        .multilineTextAlignment(.leading)
                }

                Spacer(minLength: 4)

                Image(systemName: isSelected ? "checkmark.circle.fill" : "circle")
                    .font(.title2)
                    .foregroundStyle(isSelected ? AppTheme.warmAmber : AppTheme.border)
            }
            .padding(16)
            .background(isSelected ? AppTheme.speciesAccent(for: target) : Color.white)
            .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 22, style: .continuous)
                    .stroke(isSelected ? AppTheme.warmAmber : AppTheme.border, lineWidth: isSelected ? 2 : 1)
            )
            .shadow(color: AppTheme.deepPine.opacity(isSelected ? 0.16 : 0.05), radius: 10, x: 0, y: 4)
        }
        .buttonStyle(TactileButtonStyle(scale: 0.98))
    }

    private func selectSpecies(_ target: PetSpecies) {
        species = target
        selectedAvatar = target.defaultEmoji
        selectedAccentHex = target == .cat ? "#6D5CAE" : "#E05A3F"
        selectedBreedId = BreedsDatabase.defaultBreedId(for: target)
        breedSearch = ""
        breedSizeFilter = nil
        ageWeeks = target == .cat ? 36 : 20
        weightKg = target == .cat ? 4.2 : 14.0
        dailyWalkGoalMinutes = WalkActivityEngine.recommendedDailyMinutes(breedId: selectedBreedId, species: target, ageInWeeks: ageWeeks)
        dailyMealCount = NutritionEngine.recommendedMealsPerDay(species: target, ageInWeeks: ageWeeks)
    }

    // MARK: - Step 2: Name, Breed (50+ Dogs / 26+ Cats), Age & Weight

    private var step2IdentityBreedAgeWeight: some View {
        let weightStats = AdultHealthEngine.calculateWeightPercentile(
            breedId: selectedBreedId,
            ageInWeeks: effectiveAgeWeeks,
            currentWeightKg: weightKg
        )
        let avatars = species == .cat ? catAvatars : dogAvatars

        return ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: 18) {
                stepHeader(
                    eyebrow: store.locale == .tr ? "ADIM 2 / 4 • \(species.displayName(locale: .tr).uppercased())" : "STEP 2 OF 4 • \(species.displayName(locale: .en).uppercased())",
                    title: store.t("onboarding.step3.title"),
                    subtitle: store.t("onboarding.step4.subtitle")
                )

                // Name + Avatar Row
                VStack(alignment: .leading, spacing: 12) {
                    TextField(store.t("onboarding.step3.namePlaceholder"), text: $petName)
                        .font(.headline)
                        .padding(14)
                        .background(AppTheme.warmPaper)
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(AppTheme.border, lineWidth: 1))

                    HStack(spacing: 8) {
                        ForEach(avatars, id: \.self) { emoji in
                            Button {
                                HapticsManager.shared.gentleTap()
                                selectedAvatar = emoji
                            } label: {
                                Text(emoji)
                                    .font(.title2)
                                    .frame(maxWidth: .infinity)
                                    .frame(height: 46)
                                    .background(selectedAvatar == emoji ? AppTheme.deepPine : AppTheme.warmPaper)
                                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                                    .overlay(
                                        RoundedRectangle(cornerRadius: 12, style: .continuous)
                                            .stroke(selectedAvatar == emoji ? AppTheme.terracotta : AppTheme.border, lineWidth: selectedAvatar == emoji ? 2 : 1)
                                    )
                            }
                            .buttonStyle(TactileButtonStyle())
                        }
                    }
                }
                .editorialCard()

                // Searchable Breed Picker
                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        Text(store.t("onboarding.step4.title"))
                            .font(.subheadline.weight(.black))
                            .foregroundStyle(AppTheme.deepPine)
                        Spacer()
                        PillBadge(selectedBreed.displayName(locale: store.locale), tint: AppTheme.terracotta, filled: true)
                    }

                    HStack(spacing: 8) {
                        Image(systemName: "magnifyingglass")
                            .foregroundStyle(AppTheme.inkSecondary)
                        TextField(store.t("onboarding.step4.searchPlaceholder"), text: $breedSearch)
                            .font(.subheadline)
                        if !breedSearch.isEmpty {
                            Button { breedSearch = "" } label: {
                                Image(systemName: "xmark.circle.fill").foregroundStyle(AppTheme.inkSecondary)
                            }
                        }
                    }
                    .padding(11)
                    .background(AppTheme.warmPaper)
                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(AppTheme.border, lineWidth: 1))

                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(Array(filteredBreeds.prefix(30))) { breed in
                                let active = breed.id == selectedBreedId
                                Button {
                                    HapticsManager.shared.gentleTap()
                                    selectedBreedId = breed.id
                                    let exp = AdultHealthEngine.calculateWeightPercentile(
                                        breedId: breed.id, ageInWeeks: effectiveAgeWeeks, currentWeightKg: weightKg
                                    )
                                    weightKg = MathUtils.roundTo(exp.expectedMidKg, decimals: 1)
                                    dailyWalkGoalMinutes = WalkActivityEngine.recommendedDailyMinutes(
                                        breedId: breed.id, species: species, ageInWeeks: effectiveAgeWeeks
                                    )
                                } label: {
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(breed.displayName(locale: store.locale))
                                            .font(.caption.weight(.black))
                                            .foregroundStyle(active ? AppTheme.oatmeal : AppTheme.deepPine)
                                        Text("\(String(format: "%.0f", breed.adultMinKg))–\(String(format: "%.0f", breed.adultMaxKg)) kg")
                                            .font(.system(size: 10, weight: .semibold))
                                            .foregroundStyle(active ? AppTheme.warmAmber : AppTheme.inkSecondary)
                                    }
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 9)
                                    .background(active ? AppTheme.deepPine : AppTheme.sageMuted)
                                    .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
                                }
                                .buttonStyle(TactileButtonStyle())
                            }
                        }
                    }

                    Text(selectedBreed.tip(locale: store.locale))
                        .font(.caption2)
                        .foregroundStyle(AppTheme.inkSecondary)
                        .padding(9)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(AppTheme.sageMuted)
                        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                }
                .editorialCard()

                // Age & Weight Card
                VStack(alignment: .leading, spacing: 14) {
                    HStack {
                        Text(store.t("onboarding.step5.ageLabel"))
                            .font(.subheadline.weight(.bold))
                            .foregroundStyle(AppTheme.deepPine)
                        Spacer()
                        Picker("", selection: $useBirthDate) {
                            Text(store.locale == .tr ? "Kaydır" : "Slider").tag(false)
                            Text(store.locale == .tr ? "Tarih" : "Date").tag(true)
                        }
                        .pickerStyle(.segmented)
                        .frame(width: 150)
                    }

                    if useBirthDate {
                        DatePicker(
                            store.locale == .tr ? "Doğum Tarihi" : "Birthdate",
                            selection: $birthDate,
                            in: ...Date(),
                            displayedComponents: .date
                        )
                    } else {
                        HStack {
                            Text(ageDisplayString(weeks: ageWeeks))
                                .font(.system(.title3, design: .rounded).weight(.black))
                                .foregroundStyle(AppTheme.terracotta)
                            Spacer()
                            PillBadge(
                                AdultHealthEngine.lifeStage(ageInWeeks: ageWeeks, breedId: selectedBreedId, species: species).label(locale: store.locale),
                                tint: AppTheme.deepPine
                            )
                        }
                        Slider(value: $ageWeeks, in: 8...312, step: 2)
                            .tint(AppTheme.terracotta)
                    }

                    Divider()

                    HStack {
                        Text(store.t("onboarding.step5.weightLabel"))
                            .font(.subheadline.weight(.bold))
                            .foregroundStyle(AppTheme.deepPine)
                        Spacer()
                        Text("\(String(format: "%.1f", weightKg)) kg")
                            .font(.system(.title3, design: .rounded).weight(.black))
                            .foregroundStyle(AppTheme.deepPine)
                    }

                    Slider(value: $weightKg, in: species == .cat ? 0.5...13.0 : 0.8...65.0, step: 0.2)
                        .tint(AppTheme.deepPine)

                    Text(store.t("health.weightExpected", vars: [
                        "min": String(format: "%.1f", weightStats.expectedMinKg),
                        "max": String(format: "%.1f", weightStats.expectedMaxKg)
                    ]))
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(AppTheme.calmGreen)
                }
                .editorialCard()
            }
            .padding(20)
        }
    }

    // MARK: - Step 3: Daily Routine Setup

    private var step3DailyRoutine: some View {
        let isCat = species == .cat
        return ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: 18) {
                stepHeader(
                    eyebrow: store.locale == .tr ? "ADIM 3 / 4" : "STEP 3 OF 4",
                    title: store.t("onboarding.step6.title"),
                    subtitle: store.t("onboarding.step6.subtitle")
                )

                // Daily Walk / Play Goal Card
                VStack(alignment: .leading, spacing: 12) {
                    HStack {
                        Text(isCat ? store.t("play.dailyGoal") : store.t("walk.dailyGoal"))
                            .font(.subheadline.weight(.bold))
                            .foregroundStyle(AppTheme.deepPine)
                        Spacer()
                        Text("\(dailyWalkGoalMinutes) \(store.t("common.minutes"))")
                            .font(.system(.title2, design: .rounded).weight(.black))
                            .foregroundStyle(AppTheme.terracotta)
                    }

                    Slider(
                        value: Binding(get: { Double(dailyWalkGoalMinutes) }, set: { dailyWalkGoalMinutes = Int($0.rounded()) }),
                        in: isCat ? 15...60 : 15...120,
                        step: 5
                    )
                    .tint(AppTheme.terracotta)

                    Text(isCat
                         ? (store.locale == .tr ? "Önerilen: \(selectedBreed.dailyPlaySessions) etkileşimli av-oyun seansı" : "Recommended: \(selectedBreed.dailyPlaySessions) interactive play bursts/day")
                         : (store.locale == .tr ? "Irk & yaşa göre önerilen yürüyüş süresi" : "Breed & age calibrated daily walk target"))
                        .font(.caption2)
                        .foregroundStyle(AppTheme.inkSecondary)
                }
                .editorialCard()

                // Meals & Neutered Card
                VStack(alignment: .leading, spacing: 14) {
                    Stepper(value: $dailyMealCount, in: 1...5) {
                        HStack {
                            Text(store.locale == .tr ? "Günlük Öğün Sayısı" : "Meals per Day")
                                .font(.subheadline.weight(.bold))
                                .foregroundStyle(AppTheme.deepPine)
                            Spacer()
                            Text("\(dailyMealCount)x")
                                .font(.title3.weight(.black))
                                .foregroundStyle(AppTheme.terracotta)
                        }
                    }

                    Divider()

                    Toggle(store.locale == .tr ? "Kısırlaştırılmış" : "Spayed / Neutered", isOn: $neutered)
                        .font(.subheadline.weight(.bold))
                        .tint(AppTheme.deepPine)
                }
                .editorialCard()

                // Quiet Hours Card
                VStack(alignment: .leading, spacing: 12) {
                    Text(store.t("reminders.quietHours"))
                        .font(.subheadline.weight(.bold))
                        .foregroundStyle(AppTheme.deepPine)

                    HStack(spacing: 12) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(store.locale == .tr ? "Sabah Uyanış" : "Morning Wake")
                                .font(.caption2.weight(.bold))
                                .foregroundStyle(AppTheme.inkSecondary)
                            Stepper(MathUtils.formatMinutesToTime(wakeTimeMinutes), value: $wakeTimeMinutes, in: 300...600, step: 30)
                                .font(.subheadline.weight(.black))
                        }
                        .padding(11)
                        .background(AppTheme.sageMuted)
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))

                        VStack(alignment: .leading, spacing: 4) {
                            Text(store.locale == .tr ? "Gece Uyku" : "Bedtime")
                                .font(.caption2.weight(.bold))
                                .foregroundStyle(AppTheme.inkSecondary)
                            Stepper(MathUtils.formatMinutesToTime(bedTimeMinutes), value: $bedTimeMinutes, in: 1200...1410, step: 30)
                                .font(.subheadline.weight(.black))
                        }
                        .padding(11)
                        .background(AppTheme.sageMuted)
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    }
                }
                .editorialCard()
            }
            .padding(20)
        }
    }

    // MARK: - Step 4: Personalized Companion Readiness Blueprint

    private var step4CompanionBlueprint: some View {
        let report = shockReport
        let plan = nutritionPreview
        let isCat = species == .cat

        return ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: 16) {
                PillBadge(store.t("onboarding.shock.badge"), tint: AppTheme.terracotta, filled: true)

                HStack(spacing: 10) {
                    Text(selectedAvatar).font(.system(size: 40))
                    VStack(alignment: .leading, spacing: 2) {
                        Text(store.t("onboarding.shock.title", vars: ["name": resolvedName]))
                            .font(.system(size: 24, weight: .black, design: .rounded))
                            .foregroundStyle(AppTheme.deepPine)
                        Text("\(selectedBreed.displayName(locale: store.locale)) • \(ageDisplayString(weeks: effectiveAgeWeeks)) • \(String(format: "%.1f", weightKg)) kg")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(AppTheme.inkSecondary)
                    }
                }

                // 2x2 Calculated Companion Blueprint Grid
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 12) {
                    blueprintMetricBox(
                        icon: isCat ? "🧶" : "🦮",
                        value: "\(dailyWalkGoalMinutes) \(store.t("common.minutes"))",
                        label: isCat ? store.t("play.dailyGoal") : store.t("walk.dailyGoal"),
                        tint: AppTheme.terracotta
                    )
                    blueprintMetricBox(
                        icon: "🍽️",
                        value: "\(plan.dailyKcal) kcal",
                        label: "\(plan.dryFoodGramsPerDay)g \(store.locale == .tr ? "kuru" : "dry") / \(plan.wetFoodGramsPerDay)g \(store.locale == .tr ? "yaş" : "wet")",
                        tint: AppTheme.deepPine
                    )
                    blueprintMetricBox(
                        icon: "💧",
                        value: "\(plan.dailyWaterMlTarget) ml",
                        label: store.t("health.waterRange"),
                        tint: AppTheme.hydrationBlue
                    )
                    blueprintMetricBox(
                        icon: isCat ? "✨" : "🐾",
                        value: isCat ? (store.locale == .tr ? "2x / gün" : "2x / day") : "\(report.dailyPottyTripsNeeded)x / \(store.locale == .tr ? "gün" : "day")",
                        label: isCat ? store.t("litter.title") : store.t("onboarding.shock.tripsPerDay"),
                        tint: AppTheme.calmGreen
                    )
                }

                // Key Focus Callout
                VStack(alignment: .leading, spacing: 8) {
                    HStack(spacing: 6) {
                        Image(systemName: "sparkles")
                            .foregroundStyle(AppTheme.warmAmber)
                        Text(store.t("onboarding.shock.topTrigger").uppercased())
                            .font(.caption2.weight(.black))
                            .foregroundStyle(AppTheme.oatmeal.opacity(0.85))
                    }
                    Text(store.locale == .tr ? report.topAccidentTriggerTR : report.topAccidentTriggerEN)
                        .font(.headline.weight(.bold))
                        .foregroundStyle(AppTheme.oatmeal)
                }
                .padding(16)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(AppTheme.heroGradient(for: species))
                .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))

                Text(store.locale == .tr ? report.personalizedSummaryTR : report.personalizedSummaryEN)
                    .font(.subheadline)
                    .foregroundStyle(AppTheme.ink)
                    .lineSpacing(4)
                    .editorialCard()
            }
            .padding(20)
        }
    }

    private func blueprintMetricBox(icon: String, value: String, label: String, tint: Color) -> some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(icon).font(.title3)
            Text(value)
                .font(.system(.title3, design: .rounded).weight(.black))
                .foregroundStyle(tint)
                .minimumScaleFactor(0.75)
                .lineLimit(1)
            Text(label)
                .font(.caption2.weight(.semibold))
                .foregroundStyle(AppTheme.inkSecondary)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .editorialCard(padding: 13, cornerRadius: 18)
    }

    // MARK: - Bottom CTA Bar

    private var bottomActionBar: some View {
        VStack(spacing: 10) {
            Button {
                HapticsManager.shared.gentleTap()
                if step < 4 {
                    withAnimation { step += 1 }
                } else {
                    showPaywall = true
                }
            } label: {
                HStack {
                    Text(ctaTitle)
                        .font(.headline.weight(.bold))
                    Image(systemName: step == 4 ? "sparkles" : "arrow.right")
                        .font(.subheadline.weight(.bold))
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 16)
                .background(step == 4 ? AppTheme.terracotta : AppTheme.deepPine)
                .foregroundStyle(AppTheme.oatmeal)
                .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                .shadow(color: AppTheme.deepPine.opacity(0.22), radius: 10, x: 0, y: 5)
            }
            .buttonStyle(TactileButtonStyle())
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 14)
        .background(AppTheme.oatmeal)
    }

    private var ctaTitle: String {
        if step == 1 { return store.t("onboarding.step1.cta") }
        if step == 4 {
            return store.t("onboarding.shock.cta", vars: ["name": resolvedName])
        }
        return store.t("common.continue")
    }

    private func stepHeader(eyebrow: String, title: String, subtitle: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(eyebrow)
                .font(.caption2.weight(.black))
                .tracking(1.1)
                .foregroundStyle(AppTheme.terracotta)
            Text(title)
                .font(.system(size: 25, weight: .black, design: .rounded))
                .foregroundStyle(AppTheme.deepPine)
            Text(subtitle)
                .font(.subheadline)
                .foregroundStyle(AppTheme.inkSecondary)
        }
    }

    private func ageDisplayString(weeks: Double) -> String {
        if weeks < 24 {
            return "\(Int(weeks)) \(store.t("common.weeks"))"
        } else if weeks < 104 {
            let mo = Int((weeks / 4.345).rounded())
            return store.locale == .tr ? "\(mo) ay" : "\(mo) mo"
        } else {
            let yrs = MathUtils.roundTo(weeks / 52.0, decimals: 1)
            return store.locale == .tr ? "\(String(format: "%.1f", yrs)) yaş" : "\(String(format: "%.1f", yrs)) yr"
        }
    }

    private func finalizeOnboarding() {
        store.completeCompanionOnboarding(
            species: species,
            name: resolvedName,
            avatar: selectedAvatar,
            accentHex: selectedAccentHex,
            breedId: selectedBreedId,
            ageInWeeks: effectiveAgeWeeks,
            weightKg: weightKg,
            dailyWalkGoalMinutes: dailyWalkGoalMinutes,
            dailyMealCount: dailyMealCount,
            wakeTimeMinutes: wakeTimeMinutes,
            bedTimeMinutes: bedTimeMinutes,
            neutered: neutered
        )
    }
}
