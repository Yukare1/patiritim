import SwiftUI

// MARK: - Add Dog or Cat Companion Sheet (Multi-Pet Households)

public struct AddPetSheetView: View {
    @Bindable var store: AppStore
    @Environment(\.dismiss) private var dismiss

    @State private var species: PetSpecies = .cat
    @State private var name: String = ""
    @State private var avatar: String = "🐱"
    @State private var breedId: String = BreedsDatabase.defaultCatBreedId
    @State private var breedSearch: String = ""
    @State private var ageWeeks: Double = 36
    @State private var weightKg: Double = 4.2
    @State private var dailyWalkMinutes: Int = 30
    @State private var dailyMealCount: Int = 3
    @State private var neutered: Bool = true
    @State private var seedHistory: Bool = true

    private var dogAvatars: [String] { ["🐶", "🐕", "🐩", "🦮", "🐕‍🦺", "🦊"] }
    private var catAvatars: [String] { ["🐱", "🐈", "🐈‍⬛", "🦁", "🐯", "🐾"] }

    private var filteredBreeds: [BreedInfo] {
        Array(BreedsDatabase.search(query: breedSearch, species: species, locale: store.locale).prefix(20))
    }

    public init(store: AppStore, initialSpecies: PetSpecies? = nil) {
        self.store = store
        let defaultSp: PetSpecies
        if let initialSpecies {
            defaultSp = initialSpecies
        } else {
            // Smart default: suggest the opposite species to encourage Dog + Cat harmony!
            defaultSp = store.profile.species == .dog ? .cat : .dog
        }
        _species = State(initialValue: defaultSp)
        _avatar = State(initialValue: defaultSp.defaultEmoji)
        _breedId = State(initialValue: BreedsDatabase.defaultBreedId(for: defaultSp))
        _weightKg = State(initialValue: defaultSp == .cat ? 4.2 : 12.0)
        _dailyWalkMinutes = State(initialValue: defaultSp == .cat ? 30 : 45)
        _dailyMealCount = State(initialValue: defaultSp == .cat ? 3 : 2)
    }

    public var body: some View {
        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(alignment: .leading, spacing: 18) {
                        // Species Picker
                        VStack(alignment: .leading, spacing: 10) {
                            Text(store.t("species.title"))
                                .font(.subheadline.weight(.black))
                                .foregroundStyle(AppTheme.deepPine)

                            HStack(spacing: 12) {
                                speciesButton(.dog, emoji: "🐶", title: store.t("species.dog"))
                                speciesButton(.cat, emoji: "🐱", title: store.t("species.cat"))
                            }
                        }

                        // Name & Avatar
                        VStack(alignment: .leading, spacing: 12) {
                            Text(store.t("onboarding.step3.title"))
                                .font(.subheadline.weight(.black))
                                .foregroundStyle(AppTheme.deepPine)

                            TextField(
                                species == .cat
                                    ? (store.locale == .tr ? "Kedi adı (ör. Pamuk, Lokum)" : "Cat name (e.g. Luna, Mochi)")
                                    : (store.locale == .tr ? "Köpek adı (ör. Tarçın, Maya)" : "Dog name (e.g. Milo, Cooper)"),
                                text: $name
                            )
                            .font(.headline)
                            .padding(13)
                            .background(AppTheme.warmPaper)
                            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(AppTheme.border, lineWidth: 1))

                            HStack(spacing: 8) {
                                ForEach(species == .cat ? catAvatars : dogAvatars, id: \.self) { emoji in
                                    Button {
                                        avatar = emoji
                                        HapticsManager.shared.gentleTap()
                                    } label: {
                                        Text(emoji)
                                            .font(.title2)
                                            .frame(maxWidth: .infinity)
                                            .frame(height: 46)
                                            .background(avatar == emoji ? AppTheme.deepPine : AppTheme.warmPaper)
                                            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                                            .overlay(
                                                RoundedRectangle(cornerRadius: 12, style: .continuous)
                                                    .stroke(avatar == emoji ? AppTheme.terracotta : AppTheme.border, lineWidth: avatar == emoji ? 2 : 1)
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
                                PillBadge(
                                    BreedsDatabase.breed(for: breedId).displayName(locale: store.locale),
                                    tint: AppTheme.terracotta
                                )
                            }

                            HStack(spacing: 8) {
                                Image(systemName: "magnifyingglass")
                                    .foregroundStyle(AppTheme.inkSecondary)
                                TextField(store.t("onboarding.step4.searchPlaceholder"), text: $breedSearch)
                                    .font(.subheadline)
                                if !breedSearch.isEmpty {
                                    Button { breedSearch = "" } label: {
                                        Image(systemName: "xmark.circle.fill")
                                            .foregroundStyle(AppTheme.inkSecondary)
                                    }
                                }
                            }
                            .padding(10)
                            .background(AppTheme.warmPaper)
                            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                            .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(AppTheme.border, lineWidth: 1))

                            ScrollView(.horizontal, showsIndicators: false) {
                                HStack(spacing: 8) {
                                    ForEach(filteredBreeds) { breed in
                                        let active = breed.id == breedId
                                        Button {
                                            breedId = breed.id
                                            let exp = AdultHealthEngine.calculateWeightPercentile(
                                                breedId: breed.id, ageInWeeks: ageWeeks, currentWeightKg: weightKg
                                            )
                                            weightKg = MathUtils.roundTo(exp.expectedMidKg, decimals: 1)
                                            dailyWalkMinutes = WalkActivityEngine.recommendedDailyMinutes(
                                                breedId: breed.id, species: species, ageInWeeks: ageWeeks
                                            )
                                            HapticsManager.shared.gentleTap()
                                        } label: {
                                            Text(breed.displayName(locale: store.locale))
                                                .font(.caption.weight(.bold))
                                                .padding(.horizontal, 12)
                                                .padding(.vertical, 8)
                                                .background(active ? AppTheme.deepPine : AppTheme.sageMuted)
                                                .foregroundStyle(active ? AppTheme.oatmeal : AppTheme.deepPine)
                                                .clipShape(Capsule())
                                        }
                                        .buttonStyle(TactileButtonStyle())
                                    }
                                }
                            }
                        }
                        .editorialCard()

                        // Age, Weight & Daily Targets
                        VStack(alignment: .leading, spacing: 14) {
                            HStack {
                                Text(store.t("onboarding.step5.ageLabel"))
                                    .font(.subheadline.weight(.bold))
                                    .foregroundStyle(AppTheme.deepPine)
                                Spacer()
                                Text(ageLabel(weeks: ageWeeks))
                                    .font(.subheadline.weight(.black))
                                    .foregroundStyle(AppTheme.terracotta)
                            }
                            Slider(value: $ageWeeks, in: 8...312, step: 4)
                                .tint(AppTheme.terracotta)

                            HStack {
                                Text(store.t("onboarding.step5.weightLabel"))
                                    .font(.subheadline.weight(.bold))
                                    .foregroundStyle(AppTheme.deepPine)
                                Spacer()
                                Text("\(String(format: "%.1f", weightKg)) kg")
                                    .font(.subheadline.weight(.black))
                                    .foregroundStyle(AppTheme.deepPine)
                            }
                            Slider(value: $weightKg, in: species == .cat ? 0.6...12.0 : 1.0...65.0, step: 0.2)
                                .tint(AppTheme.deepPine)

                            Divider()

                            HStack {
                                Text(species == .cat ? store.t("play.dailyGoal") : store.t("walk.dailyGoal"))
                                    .font(.subheadline.weight(.bold))
                                    .foregroundStyle(AppTheme.deepPine)
                                Spacer()
                                Text("\(dailyWalkMinutes) \(store.t("common.minutes"))")
                                    .font(.subheadline.weight(.black))
                                    .foregroundStyle(AppTheme.calmGreen)
                            }
                            Slider(
                                value: Binding(get: { Double(dailyWalkMinutes) }, set: { dailyWalkMinutes = Int($0.rounded()) }),
                                in: species == .cat ? 15...60 : 15...120,
                                step: 5
                            )
                            .tint(AppTheme.calmGreen)

                            Stepper(value: $dailyMealCount, in: 1...5) {
                                HStack {
                                    Text(store.locale == .tr ? "Günlük Öğün" : "Meals / Day")
                                        .font(.subheadline.weight(.bold))
                                        .foregroundStyle(AppTheme.deepPine)
                                    Spacer()
                                    Text("\(dailyMealCount)x")
                                        .font(.subheadline.weight(.black))
                                        .foregroundStyle(AppTheme.terracotta)
                                }
                            }

                            Toggle(store.locale == .tr ? "Kısırlaştırılmış" : "Spayed / Neutered", isOn: $neutered)
                                .font(.subheadline.weight(.bold))
                                .tint(AppTheme.deepPine)
                        }
                        .editorialCard()

                        // Save CTA
                        Button {
                            let accent = species == .cat ? "#6D5CAE" : "#E05A3F"
                            _ = store.addPet(
                                species: species,
                                name: name,
                                avatar: avatar,
                                accentHex: accent,
                                breedId: breedId,
                                ageInWeeks: ageWeeks,
                                weightKg: weightKg,
                                dailyWalkGoalMinutes: dailyWalkMinutes,
                                dailyMealCount: dailyMealCount,
                                neutered: neutered,
                                seedHistory: seedHistory
                            )
                            dismiss()
                        } label: {
                            HStack(spacing: 8) {
                                Image(systemName: "plus.circle.fill")
                                Text(store.t("pet.addPet"))
                                    .font(.headline.weight(.bold))
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 16)
                            .background(AppTheme.terracotta)
                            .foregroundStyle(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                            .shadow(color: AppTheme.terracotta.opacity(0.28), radius: 10, x: 0, y: 4)
                        }
                        .buttonStyle(TactileButtonStyle())
                    }
                    .padding(16)
                }
            }
            .navigationTitle(store.t("pet.addPet"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button(store.t("common.cancel")) { dismiss() }
                        .foregroundStyle(AppTheme.deepPine)
                }
            }
        }
    }

    private func speciesButton(_ sp: PetSpecies, emoji: String, title: String) -> some View {
        let active = species == sp
        return Button {
            HapticsManager.shared.gentleTap()
            species = sp
            avatar = sp.defaultEmoji
            breedId = BreedsDatabase.defaultBreedId(for: sp)
            breedSearch = ""
            weightKg = sp == .cat ? 4.2 : 12.0
            dailyWalkMinutes = WalkActivityEngine.recommendedDailyMinutes(breedId: breedId, species: sp, ageInWeeks: ageWeeks)
            dailyMealCount = sp == .cat ? 3 : 2
        } label: {
            VStack(spacing: 6) {
                Text(emoji).font(.system(size: 34))
                Text(title)
                    .font(.subheadline.weight(.black))
                    .foregroundStyle(active ? AppTheme.oatmeal : AppTheme.deepPine)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 16)
            .background(active ? AppTheme.speciesAccent(for: sp) : Color.white)
            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .stroke(active ? AppTheme.warmAmber : AppTheme.border, lineWidth: active ? 2 : 1)
            )
        }
        .buttonStyle(TactileButtonStyle())
    }

    private func ageLabel(weeks: Double) -> String {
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
}
