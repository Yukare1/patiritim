#if canImport(ActivityKit) && os(iOS)
import ActivityKit
#endif
import Foundation
import Observation
import SwiftUI
import WidgetKit

// MARK: - Persistent Multi-Pet Companion State Store (@Observable @MainActor)

private struct PersistedCompanionState: Codable {
    var locale: AppLocale
    var hasCompletedOnboarding: Bool
    var pets: [PetProfile]
    var activePetId: String
    var eventsByPetId: [String: [PetEvent]]
    var weightEntriesByPetId: [String: [WeightEntry]]
    var vaccineLogsByPetId: [String: [VaccineLogEntry]]
    var preventativeDatesByPetId: [String: [String: String]]
    var preventativeEntriesByPetId: [String: [String: PreventativeLogEntry]]
    var customHealthRecordsByPetId: [String: [CustomHealthRecord]]
    var claimedQuestKeysByPetId: [String: [String]]
    var bonusQuestXpByPetId: [String: Int]
    var activeWalkSession: ActiveWalkSession?
    var reminders: ReminderPreferences
    var inviteCode: String
    var joinedPackCode: String?
    var activePartnerCode: String?
    var packMembers: [PackMember]
    var handoffClaim: HandoffClaim?
    var lastQuizAccidentsPerWeek: Int
    var lastQuizNightWakeups: Int
    var lastQuizBiting: BitingSeverity
    var lastQuizHouseholdSize: Int
}

// Legacy v1 state decoder for seamless migration
private struct LegacyPersistedAppStateV1: Codable {
    var locale: AppLocale
    var hasCompletedOnboarding: Bool
    var profile: PetProfile
    var events: [PetEvent]
    var weightEntries: [WeightEntry]
    var vaccineLogs: [VaccineLogEntry]
    var preventativeDates: [String: String]
    var inviteCode: String
    var joinedPackCode: String?
    var activePartnerCode: String?
    var packMembers: [PackMember]
    var handoffClaim: HandoffClaim?
    var notificationsEnabled: Bool
    var lastQuizAccidentsPerWeek: Int
    var lastQuizNightWakeups: Int
    var lastQuizBiting: BitingSeverity
    var lastQuizHouseholdSize: Int
}

@Observable
@MainActor
public final class AppStore {
    public var locale: AppLocale = .en { didSet { persistAndSync() } }
    public var hasCompletedOnboarding: Bool = false { didSet { persistAndSync() } }

    // Multi-Pet Companion State (Dogs & Cats side-by-side)
    public var pets: [PetProfile] = [PetProfile()] { didSet { persistAndSync() } }
    public var activePetId: String = "pet-main" { didSet { persistAndSync() } }

    private var eventsByPetId: [String: [PetEvent]] = [:] { didSet { persistAndSync() } }
    private var weightEntriesByPetId: [String: [WeightEntry]] = [:] { didSet { persistAndSync() } }
    private var vaccineLogsByPetId: [String: [VaccineLogEntry]] = [:] { didSet { persistAndSync() } }
    private var preventativeDatesByPetId: [String: [String: String]] = [:] { didSet { persistAndSync() } }
    private var preventativeEntriesByPetId: [String: [String: PreventativeLogEntry]] = [:] { didSet { persistAndSync() } }
    private var customHealthRecordsByPetId: [String: [CustomHealthRecord]] = [:] { didSet { persistAndSync() } }
    private var claimedQuestKeysByPetId: [String: [String]] = [:] { didSet { persistAndSync() } }
    private var bonusQuestXpByPetId: [String: Int] = [:] { didSet { persistAndSync() } }

    // Active Live Walk / Play Session
    public var activeWalkSession: ActiveWalkSession? = nil { didSet { persistAndSync() } }

    // Smart Reminders Preferences
    public var reminders: ReminderPreferences = ReminderPreferences() {
        didSet {
            persistAndSync()
            if !isHydrating { scheduleNotifications() }
        }
    }

    // Household Pack & Partner State
    public var inviteCode: String = MathUtils.generateInviteCode(seed: 202607) { didSet { persist() } }
    public var joinedPackCode: String? = nil { didSet { persist() } }
    public var activePartnerCode: String? = nil { didSet { persist() } }
    public var packMembers: [PackMember] = [] { didSet { persist() } }
    public var handoffClaim: HandoffClaim? = nil { didSet { persistAndSync() } }

    // Onboarding quiz memory
    public var lastQuizAccidentsPerWeek: Int = 4
    public var lastQuizNightWakeups: Int = 1
    public var lastQuizBiting: BitingSeverity = .medium
    public var lastQuizHouseholdSize: Int = 2

    // Transient UI state
    public var selectedTab: Int = 0
    public var toastMessage: String? = nil
    public var lastLoggedEventId: String? = nil
    public var isLiveActivityActive: Bool = false
    public var liveActivityStatusNote: String? = nil
    public var showPaywallSheet: Bool = false

    private let storageKeyV2 = "pawpulse_companion_state_v2"
    private let legacyStorageKeyV1 = "pawpulse_native_state_v1"
    private let defaults: UserDefaults
    private var isHydrating = false
    private var toastTask: Task<Void, Never>?

    public init() {
        self.defaults = UserDefaults(suiteName: SharedAppGroupStore.appGroupIdentifier) ?? .standard
        loadPersistedState()
        configureWatchConnectivity()
        refreshLiveActivityStatus()
        consumePendingWidgetEvents()
        syncWidgetsAndLiveActivity()
    }

    // MARK: - Active Pet Computed Projections (Seamless Backwards Compatibility)

    public var profile: PetProfile {
        get {
            if let found = pets.first(where: { $0.id == activePetId }) {
                return found
            }
            return pets.first ?? PetProfile()
        }
        set {
            if let idx = pets.firstIndex(where: { $0.id == newValue.id }) {
                pets[idx] = newValue
            } else if let idx = pets.firstIndex(where: { $0.id == activePetId }) {
                pets[idx] = newValue
                activePetId = newValue.id
            } else {
                pets.append(newValue)
                activePetId = newValue.id
            }
        }
    }

    public var events: [PetEvent] {
        get { eventsByPetId[profile.id] ?? [] }
        set { eventsByPetId[profile.id] = newValue }
    }

    public var weightEntries: [WeightEntry] {
        get { weightEntriesByPetId[profile.id] ?? [] }
        set { weightEntriesByPetId[profile.id] = newValue }
    }

    public var vaccineLogs: [VaccineLogEntry] {
        get { vaccineLogsByPetId[profile.id] ?? [] }
        set { vaccineLogsByPetId[profile.id] = newValue }
    }

    public var preventativeDates: [String: String] {
        get { preventativeDatesByPetId[profile.id] ?? [:] }
        set { preventativeDatesByPetId[profile.id] = newValue }
    }

    public var preventativeEntries: [String: PreventativeLogEntry] {
        get { preventativeEntriesByPetId[profile.id] ?? [:] }
        set { preventativeEntriesByPetId[profile.id] = newValue }
    }

    public var customHealthRecords: [CustomHealthRecord] {
        get { customHealthRecordsByPetId[profile.id] ?? [] }
        set { customHealthRecordsByPetId[profile.id] = newValue }
    }

    public var notificationsEnabled: Bool {
        get { reminders.notificationsEnabled }
        set { reminders.notificationsEnabled = newValue }
    }

    public var totalDistinctSpeciesCount: Int {
        Set(pets.map(\.species)).count
    }

    // MARK: - Computed Deterministic Engines

    public var currentBreed: BreedInfo {
        BreedsDatabase.breed(for: profile.breedId)
    }

    public func pottyPrediction(at now: Date = Date()) -> PottyPrediction {
        PottyEngine.predictPottyWindow(profile: profile, events: events, now: now)
    }

    public func napPrediction(at now: Date = Date()) -> NapPrediction {
        NapEngine.predictNapAndLandshark(profile: profile, events: events, now: now)
    }

    public func nutritionSummary(at now: Date = Date()) -> DailyNutritionSummary {
        NutritionEngine.summarizeToday(profile: profile, events: events, now: now)
    }

    public func claimedQuestIdsToday(at now: Date = Date()) -> Set<String> {
        let prefix = "\(MathUtils.toIsoDate(now))|"
        let keys = claimedQuestKeysByPetId[profile.id] ?? []
        return Set(keys.compactMap { $0.hasPrefix(prefix) ? String($0.dropFirst(prefix.count)) : nil })
    }

    public func walkActivitySummary(at now: Date = Date()) -> WalkActivitySummary {
        let nutrition = nutritionSummary(at: now)
        let potty = pottyPrediction(at: now)
        return WalkActivityEngine.summarizeActivity(
            profile: profile,
            events: events,
            nutrition: nutrition,
            potty: potty,
            claimedQuestIdsToday: claimedQuestIdsToday(at: now),
            reminderTimesMinutes: reminders.walkReminderTimesMinutes,
            totalPetSpeciesCount: totalDistinctSpeciesCount,
            now: now
        )
    }

    public func companionStats(at now: Date = Date()) -> CompanionStatsSnapshot {
        let potty = pottyPrediction(at: now)
        let nap = napPrediction(at: now)
        let nutrition = nutritionSummary(at: now)
        let activity = WalkActivityEngine.summarizeActivity(
            profile: profile,
            events: events,
            nutrition: nutrition,
            potty: potty,
            claimedQuestIdsToday: claimedQuestIdsToday(at: now),
            reminderTimesMinutes: reminders.walkReminderTimesMinutes,
            totalPetSpeciesCount: totalDistinctSpeciesCount,
            now: now
        )
        let gamification = gamificationStats(at: now)
        let bonusXp = bonusQuestXpByPetId[profile.id] ?? 0
        return CompanionStatsEngine.computeStats(
            profile: profile,
            events: events,
            potty: potty,
            nap: nap,
            activity: activity,
            nutrition: nutrition,
            gamification: gamification,
            bonusQuestXp: bonusXp,
            nextHealthEvent: nextUpcomingHealthEvent,
            now: now
        )
    }

    public func dailySchedule() -> DailySchedule {
        ScheduleGenerator.generateDailySchedule(
            breedId: profile.breedId,
            ageInWeeks: profile.ageInWeeks(),
            wakeTimeMinutes: profile.wakeTimeMinutes,
            bedTimeMinutes: profile.bedTimeMinutes,
            species: profile.species,
            dailyWalkGoalMinutes: profile.dailyWalkGoalMinutes,
            dailyMealCount: profile.dailyMealCount,
            dailyWaterGoalMl: profile.dailyWaterGoalMl
        )
    }

    public func gamificationStats(at now: Date = Date()) -> GamificationStats {
        let bonusXp = bonusQuestXpByPetId[profile.id] ?? 0
        return GamificationEngine.calculateStats(events: events, bonusXp: bonusXp, now: now)
    }

    public func weeklyReportCard(at now: Date = Date()) -> WeeklyReportCard {
        GamificationEngine.generateWeeklyReportCard(profile: profile, events: events, now: now)
    }

    public var lifeStageInfo: LifeStageInfo {
        AdultHealthEngine.lifeStage(ageInWeeks: profile.ageInWeeks(), breedId: profile.breedId, species: profile.species)
    }

    public var weightPercentile: WeightPercentileResult {
        AdultHealthEngine.calculateWeightPercentile(
            breedId: profile.breedId,
            ageInWeeks: profile.ageInWeeks(),
            currentWeightKg: profile.currentWeightKg
        )
    }

    public var nutritionPlan: NutritionPlan {
        NutritionEngine.calculatePlan(profile: profile)
    }

    public var vaccines: [VaccineItem] {
        AdultHealthEngine.vaccineSchedule(
            birthDateIso: profile.birthDateIso,
            completedLogs: vaccineLogs,
            species: profile.species,
            customRecords: customHealthRecords
        )
    }

    public var preventatives: [PreventativeReminder] {
        AdultHealthEngine.preventativeReminders(
            birthDateIso: profile.birthDateIso,
            lastCompletedById: preventativeDates,
            entriesById: preventativeEntries,
            species: profile.species
        )
    }

    public var allUpcomingHealthEvents: [UpcomingHealthEvent] {
        AdultHealthEngine.allUpcomingHealthEvents(
            profile: profile,
            vaccineLogs: vaccineLogs,
            preventativeDates: preventativeDates,
            preventativeEntries: preventativeEntries,
            customRecords: customHealthRecords
        )
    }

    public var nextUpcomingHealthEvent: UpcomingHealthEvent? {
        allUpcomingHealthEvents.first
    }

    public var carePassport: CarePassportData {
        AdultHealthEngine.buildCarePassport(
            profile: profile,
            vaccineLogs: vaccineLogs,
            preventativeDates: preventativeDates,
            preventativeEntries: preventativeEntries,
            customRecords: customHealthRecords
        )
    }

    // MARK: - Localization & Multi-Pet Management

    public func t(_ key: String, vars: [String: String] = [:]) -> String {
        L10n.t(key, locale: locale, vars: vars)
    }

    public func toggleLocale() {
        locale = locale == .en ? .tr : .en
        HapticsManager.shared.gentleTap()
        scheduleNotifications()
    }

    public func selectPet(id: String) {
        guard pets.contains(where: { $0.id == id }) else { return }
        activePetId = id
        lastLoggedEventId = nil
        HapticsManager.shared.gentleTap()
        scheduleNotifications()
    }

    @discardableResult
    public func addPet(
        species: PetSpecies,
        name: String,
        avatar: String? = nil,
        accentHex: String = "#E05A3F",
        breedId: String? = nil,
        ageInWeeks: Double = 24,
        weightKg: Double? = nil,
        dailyWalkGoalMinutes: Int? = nil,
        dailyMealCount: Int? = nil,
        wakeTimeMinutes: Int = 420,
        bedTimeMinutes: Int = 1320,
        neutered: Bool = false,
        seedHistory: Bool = true
    ) -> PetProfile {
        let resolvedBreed = BreedsDatabase.breed(for: breedId ?? BreedsDatabase.defaultBreedId(for: species))
        let safeName = name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            ? (species == .cat ? (locale == .tr ? "Pamuk" : "Luna") : (locale == .tr ? "Tarçın" : "Milo"))
            : name.trimmingCharacters(in: .whitespacesAndNewlines)
        let resolvedWeight = weightKg ?? MathUtils.roundTo((resolvedBreed.adultMinKg + resolvedBreed.adultMaxKg) * 0.45, decimals: 1)
        let birthIso = MathUtils.addDaysToIso(MathUtils.toIsoDate(Date()), days: -Int((ageInWeeks * 7).rounded()))
        let recWalkMins = dailyWalkGoalMinutes ?? WalkActivityEngine.recommendedDailyMinutes(
            breedId: resolvedBreed.id, species: species, ageInWeeks: ageInWeeks, activityLevel: resolvedBreed.activityLevel
        )
        let recWalkKm = WalkActivityEngine.recommendedDailyKm(
            breedId: resolvedBreed.id, species: species, ageInWeeks: ageInWeeks, dailyMinutes: recWalkMins
        )
        let recPlaySessions = WalkActivityEngine.recommendedPlaySessions(
            breedId: resolvedBreed.id, species: species, ageInWeeks: ageInWeeks
        )
        let recMeals = dailyMealCount ?? NutritionEngine.recommendedMealsPerDay(species: species, ageInWeeks: ageInWeeks)
        let plan = NutritionEngine.calculatePlan(
            species: species,
            weightKg: resolvedWeight,
            ageInWeeks: ageInWeeks,
            breedId: resolvedBreed.id,
            neutered: neutered,
            activityLevel: resolvedBreed.activityLevel
        )

        let newPet = PetProfile(
            id: "\(species.rawValue)-\(UUID().uuidString.prefix(6))",
            species: species,
            name: safeName,
            breedId: resolvedBreed.id,
            birthDateIso: birthIso,
            currentWeightKg: max(0.4, resolvedWeight),
            neutered: neutered,
            activityLevel: resolvedBreed.activityLevel,
            wakeTimeMinutes: wakeTimeMinutes,
            bedTimeMinutes: bedTimeMinutes,
            avatarEmoji: avatar ?? species.defaultEmoji,
            avatarAccentHex: accentHex,
            dailyWalkGoalMinutes: recWalkMins,
            dailyWalkGoalKm: recWalkKm,
            dailyPlaySessionsGoal: recPlaySessions,
            dailyWaterGoalMl: plan.dailyWaterMlTarget,
            dailyMealCount: recMeals
        )

        isHydrating = true
        pets.append(newPet)
        activePetId = newPet.id
        if seedHistory {
            seedRealisticStarterHistory(for: newPet, ageInWeeks: ageInWeeks, householdSize: lastQuizHouseholdSize)
        } else {
            eventsByPetId[newPet.id] = []
            weightEntriesByPetId[newPet.id] = [
                WeightEntry(dateIso: MathUtils.toIsoDate(Date()), weightKg: newPet.currentWeightKg, ageInWeeks: ageInWeeks)
            ]
            vaccineLogsByPetId[newPet.id] = []
            preventativeDatesByPetId[newPet.id] = [:]
            preventativeEntriesByPetId[newPet.id] = [:]
            customHealthRecordsByPetId[newPet.id] = []
        }
        isHydrating = false
        persistAndSync()
        scheduleNotifications()
        HapticsManager.shared.outdoorCelebration()
        showToast(locale == .tr ? "\(newPet.avatarEmoji) \(newPet.name) eklendi!" : "\(newPet.avatarEmoji) Added \(newPet.name)!")
        return newPet
    }

    public func deletePet(id: String) {
        guard pets.count > 1 else { return }
        isHydrating = true
        pets.removeAll { $0.id == id }
        eventsByPetId.removeValue(forKey: id)
        weightEntriesByPetId.removeValue(forKey: id)
        vaccineLogsByPetId.removeValue(forKey: id)
        preventativeDatesByPetId.removeValue(forKey: id)
        preventativeEntriesByPetId.removeValue(forKey: id)
        customHealthRecordsByPetId.removeValue(forKey: id)
        claimedQuestKeysByPetId.removeValue(forKey: id)
        bonusQuestXpByPetId.removeValue(forKey: id)
        if activeWalkSession?.petId == id {
            activeWalkSession = nil
        }
        if activePetId == id, let first = pets.first {
            activePetId = first.id
        }
        isHydrating = false
        persistAndSync()
        HapticsManager.shared.gentleTap()
    }

    public func updateActivePetGoals(
        walkMinutes: Int? = nil,
        walkKm: Double? = nil,
        playSessions: Int? = nil,
        waterMl: Int? = nil,
        mealCount: Int? = nil
    ) {
        var updated = profile
        if let walkMinutes { updated.dailyWalkGoalMinutes = MathUtils.clamp(walkMinutes, min: 10, max: 180) }
        if let walkKm { updated.dailyWalkGoalKm = MathUtils.clamp(walkKm, min: 0.0, max: 25.0) }
        if let playSessions { updated.dailyPlaySessionsGoal = MathUtils.clamp(playSessions, min: 1, max: 8) }
        if let waterMl { updated.dailyWaterGoalMl = MathUtils.clamp(waterMl, min: 100, max: 4000) }
        if let mealCount { updated.dailyMealCount = MathUtils.clamp(mealCount, min: 1, max: 5) }
        profile = updated
        HapticsManager.shared.gentleTap()
        scheduleNotifications()
    }

    public func updateReminders(_ transform: (inout ReminderPreferences) -> Void) {
        var copy = reminders
        transform(&copy)
        reminders = copy
    }

    // MARK: - Onboarding (Dog & Cat + Legacy Wrapper)

    public func completeCompanionOnboarding(
        species: PetSpecies,
        name: String,
        avatar: String,
        accentHex: String,
        breedId: String,
        ageInWeeks: Double,
        weightKg: Double,
        dailyWalkGoalMinutes: Int? = nil,
        dailyMealCount: Int? = nil,
        wakeTimeMinutes: Int = 420,
        bedTimeMinutes: Int = 1320,
        neutered: Bool = false,
        accidentsPerWeek: Int = 3,
        nightWakeups: Int = 1,
        biting: BitingSeverity = .medium,
        householdSize: Int = 2
    ) {
        let safeName = name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            ? (species == .cat ? (locale == .tr ? "Pamuk" : "Luna") : (locale == .tr ? "Tarçın" : "Milo"))
            : name.trimmingCharacters(in: .whitespacesAndNewlines)
        let breed = BreedsDatabase.breed(for: breedId)
        let birthIso = MathUtils.addDaysToIso(MathUtils.toIsoDate(Date()), days: -Int((ageInWeeks * 7).rounded()))
        let recWalkMins = dailyWalkGoalMinutes ?? WalkActivityEngine.recommendedDailyMinutes(
            breedId: breed.id, species: species, ageInWeeks: ageInWeeks, activityLevel: breed.activityLevel
        )
        let recWalkKm = WalkActivityEngine.recommendedDailyKm(
            breedId: breed.id, species: species, ageInWeeks: ageInWeeks, dailyMinutes: recWalkMins
        )
        let recPlaySessions = WalkActivityEngine.recommendedPlaySessions(
            breedId: breed.id, species: species, ageInWeeks: ageInWeeks
        )
        let recMeals = dailyMealCount ?? NutritionEngine.recommendedMealsPerDay(species: species, ageInWeeks: ageInWeeks)
        let plan = NutritionEngine.calculatePlan(
            species: species,
            weightKg: weightKg,
            ageInWeeks: ageInWeeks,
            breedId: breed.id,
            neutered: neutered,
            activityLevel: breed.activityLevel
        )

        isHydrating = true
        let primaryPet = PetProfile(
            id: "\(species.rawValue)-\(UUID().uuidString.prefix(6))",
            species: species,
            name: safeName,
            breedId: breed.id,
            birthDateIso: birthIso,
            currentWeightKg: max(0.4, weightKg),
            neutered: neutered,
            activityLevel: breed.activityLevel,
            wakeTimeMinutes: wakeTimeMinutes,
            bedTimeMinutes: bedTimeMinutes,
            avatarEmoji: avatar,
            avatarAccentHex: accentHex,
            dailyWalkGoalMinutes: recWalkMins,
            dailyWalkGoalKm: recWalkKm,
            dailyPlaySessionsGoal: recPlaySessions,
            dailyWaterGoalMl: plan.dailyWaterMlTarget,
            dailyMealCount: recMeals
        )
        pets = [primaryPet]
        activePetId = primaryPet.id
        activeWalkSession = nil
        lastQuizAccidentsPerWeek = accidentsPerWeek
        lastQuizNightWakeups = nightWakeups
        lastQuizBiting = biting
        lastQuizHouseholdSize = householdSize

        // Sync default quiet hours with wake/bed times
        reminders.quietHoursStartMinutes = min(1410, bedTimeMinutes + 30)
        reminders.quietHoursEndMinutes = wakeTimeMinutes

        seedRealisticStarterHistory(for: primaryPet, ageInWeeks: ageInWeeks, householdSize: householdSize)
        hasCompletedOnboarding = true
        isHydrating = false

        persistAndSync()
        HapticsManager.shared.outdoorCelebration()

        Task {
            _ = await NotificationManager.shared.requestAuthorization()
            scheduleNotifications()
        }
    }

    /// Backwards-compatible legacy onboarding entrypoint
    public func completeOnboarding(
        name: String,
        avatar: String,
        accentHex: String,
        breedId: String,
        ageInWeeks: Double,
        weightKg: Double,
        accidentsPerWeek: Int,
        nightWakeups: Int,
        biting: BitingSeverity,
        householdSize: Int
    ) {
        let breed = BreedsDatabase.breed(for: breedId)
        completeCompanionOnboarding(
            species: breed.species,
            name: name,
            avatar: avatar,
            accentHex: accentHex,
            breedId: breed.id,
            ageInWeeks: ageInWeeks,
            weightKg: weightKg,
            accidentsPerWeek: accidentsPerWeek,
            nightWakeups: nightWakeups,
            biting: biting,
            householdSize: householdSize
        )
    }

    public func launchDemoDashboard(species: PetSpecies = .dog) {
        if species == .cat {
            completeCompanionOnboarding(
                species: .cat,
                name: locale == .tr ? "Pamuk" : "Luna",
                avatar: "🐱",
                accentHex: "#6D5CAE",
                breedId: "turkish_van",
                ageInWeeks: 44,
                weightKg: 4.3,
                dailyWalkGoalMinutes: 30,
                dailyMealCount: 3
            )
        } else {
            completeCompanionOnboarding(
                species: .dog,
                name: locale == .tr ? "Tarçın" : "Milo",
                avatar: "🐶",
                accentHex: "#E05A3F",
                breedId: "golden_retriever",
                ageInWeeks: 20,
                weightKg: 15.2,
                dailyWalkGoalMinutes: 45,
                dailyMealCount: 3
            )
        }
    }

    public func replayOnboarding() {
        hasCompletedOnboarding = false
        selectedTab = 0
    }

    // MARK: - Active Live Walk / Play Tracker

    public func startWalkOrPlay() {
        guard activeWalkSession == nil else { return }
        let now = Date()
        activeWalkSession = ActiveWalkSession(
            petId: profile.id,
            species: profile.species,
            startedAt: now,
            accumulatedSeconds: 0,
            lastResumedAt: now,
            isPaused: false
        )
        var list = events
        list.append(PetEvent(
            puppyId: profile.id,
            type: profile.species == .cat ? .playStart : .walkStart,
            timestamp: now,
            actorName: locale == .tr ? "Sen" : "You"
        ))
        events = list
        HapticsManager.shared.outdoorCelebration()
        showToast(profile.species == .cat
            ? (locale == .tr ? "🧶 Canlı oyun seansı başladı!" : "🧶 Live play session started!")
            : (locale == .tr ? "🦮 Canlı yürüyüş başladı!" : "🦮 Live walk started!")
        )
    }

    public func pauseWalkOrPlay() {
        guard var session = activeWalkSession, !session.isPaused else { return }
        session.accumulatedSeconds = session.elapsedSeconds(at: Date())
        session.lastResumedAt = nil
        session.isPaused = true
        activeWalkSession = session
        HapticsManager.shared.gentleTap()
    }

    public func resumeWalkOrPlay() {
        guard var session = activeWalkSession, session.isPaused else { return }
        session.lastResumedAt = Date()
        session.isPaused = false
        activeWalkSession = session
        HapticsManager.shared.gentleTap()
    }

    public func cancelWalkOrPlay() {
        activeWalkSession = nil
        HapticsManager.shared.gentleTap()
    }

    public func logMidWalkPotty() {
        if var session = activeWalkSession {
            session.pottyCount += 1
            activeWalkSession = session
        }
        logEvent(.peeOutdoor)
    }

    public func logMidWalkWater() {
        if var session = activeWalkSession {
            session.waterCount += 1
            activeWalkSession = session
        }
        logWater()
    }

    public func logMidWalkPlayBurst() {
        if var session = activeWalkSession {
            session.playBursts += 1
            activeWalkSession = session
            HapticsManager.shared.gentleTap()
        }
    }

    @discardableResult
    public func finishWalkOrPlay(notes: String? = nil, actorName: String? = nil) -> WatchWalkSessionSummary? {
        guard let session = activeWalkSession else { return nil }
        let now = Date()
        let secs = max(60, session.elapsedSeconds(at: now))
        let mins = max(1, Int((Double(secs) / 60.0).rounded()))
        let breed = currentBreed
        let distKm = WalkActivityEngine.estimateDistanceKm(durationSeconds: secs, breed: breed)
        let steps = WalkActivityEngine.estimateSteps(durationSeconds: secs, species: session.species)
        let xpEarned = 30 + (mins / 5) * 6

        let summary = session.toWatchSummary(breed: breed, at: now, isActive: false, xpEarned: xpEarned)

        let eventType: PetEventType = session.species == .cat ? .playSession : .walkEnd
        let actor = actorName ?? (locale == .tr ? "Sen" : "You")
        let ev = PetEvent(
            puppyId: session.petId,
            type: eventType,
            timestamp: now,
            notes: notes ?? (session.notes.isEmpty ? nil : session.notes),
            actorName: actor,
            durationMinutes: mins,
            distanceKm: session.species == .dog ? distKm : nil,
            steps: session.species == .dog ? steps : nil,
            playBursts: session.species == .cat ? max(1, session.playBursts) : nil
        )

        isHydrating = true
        activeWalkSession = nil
        var list = eventsByPetId[session.petId] ?? []
        list.append(ev)
        eventsByPetId[session.petId] = list
        lastLoggedEventId = ev.id
        isHydrating = false

        persistAndSync()
        scheduleNotifications()
        HapticsManager.shared.outdoorCelebration()

        let msg = session.species == .cat
            ? (locale == .tr ? "🧶 \(mins) dk oyun bitti! +\(xpEarned) XP" : "🧶 \(mins)m play complete! +\(xpEarned) XP")
            : (locale == .tr ? "🦮 \(mins) dk (\(String(format: "%.1f", distKm)) km) bitti! +\(xpEarned) XP" : "🦮 \(mins)m (\(String(format: "%.1f", distKm)) km) walk done! +\(xpEarned) XP")
        showToast(msg)
        return summary
    }

    // MARK: - Quick Companion Event Logging (with 1-Tap Undo)

    public func logEvent(
        _ type: PetEventType,
        actorName: String? = nil,
        notes: String? = nil,
        at timestamp: Date = Date()
    ) {
        let actor = actorName ?? (locale == .tr ? "Sen" : "You")
        let defaultWater = type == .water ? NutritionEngine.defaultWaterServingMl(for: profile.species) : nil
        let defaultMealGrams = type == .meal ? NutritionEngine.defaultPortionGrams(for: profile, foodType: .kibble) : nil
        let defaultMealKcal = defaultMealGrams.map { NutritionEngine.estimateKcal(foodType: .kibble, grams: $0, profileKcalPer100g: profile.kcalPer100g) }
        let defaultDuration: Int? = (type == .walk || type == .walkEnd || type == .playSession) ? 15 : nil

        let newEvent = PetEvent(
            puppyId: profile.id,
            type: type,
            timestamp: timestamp,
            notes: notes,
            actorName: actor,
            durationMinutes: defaultDuration,
            distanceKm: (type == .walk || type == .walkEnd) && profile.species == .dog
                ? WalkActivityEngine.estimateDistanceKm(durationSeconds: (defaultDuration ?? 15) * 60, breed: currentBreed)
                : nil,
            foodType: type == .meal ? .kibble : (type == .treat ? .treat : nil),
            mealSlot: type == .meal ? NutritionEngine.suggestedMealSlot(at: timestamp) : nil,
            grams: defaultMealGrams,
            kcal: type == .treat ? (profile.species == .cat ? 15 : 25) : defaultMealKcal,
            waterMl: defaultWater
        )
        appendEventAndNotify(newEvent)
    }

    public func logMeal(
        foodType: FoodType = .kibble,
        mealSlot: MealSlot? = nil,
        grams: Int? = nil,
        kcal: Int? = nil,
        notes: String? = nil,
        actorName: String? = nil
    ) {
        let now = Date()
        let actor = actorName ?? (locale == .tr ? "Sen" : "You")
        let resolvedGrams = max(5, grams ?? NutritionEngine.defaultPortionGrams(for: profile, foodType: foodType))
        let resolvedKcal = max(5, kcal ?? NutritionEngine.estimateKcal(foodType: foodType, grams: resolvedGrams, profileKcalPer100g: profile.kcalPer100g))
        let slot = mealSlot ?? NutritionEngine.suggestedMealSlot(at: now)

        let ev = PetEvent(
            puppyId: profile.id,
            type: foodType == .treat ? .treat : .meal,
            timestamp: now,
            notes: notes,
            actorName: actor,
            foodType: foodType,
            mealSlot: slot,
            grams: resolvedGrams,
            kcal: resolvedKcal
        )
        appendEventAndNotify(ev, customToast: "\(foodType.emoji) \(resolvedGrams)g (\(resolvedKcal) kcal)")
    }

    public func logWater(ml: Int? = nil, actorName: String? = nil) {
        let amount = max(15, ml ?? NutritionEngine.defaultWaterServingMl(for: profile.species))
        let actor = actorName ?? (locale == .tr ? "Sen" : "You")
        let ev = PetEvent(
            puppyId: profile.id,
            type: .water,
            timestamp: Date(),
            actorName: actor,
            waterMl: amount
        )
        appendEventAndNotify(ev, customToast: locale == .tr ? "💧 +\(amount) ml su eklendi" : "💧 +\(amount) ml water logged")
    }

    public func logTreat(kcal: Int? = nil, grams: Int? = nil, notes: String? = nil, actorName: String? = nil) {
        let g = grams ?? (profile.species == .cat ? 5 : 10)
        let cals = kcal ?? (profile.species == .cat ? 15 : 25)
        let actor = actorName ?? (locale == .tr ? "Sen" : "You")
        let ev = PetEvent(
            puppyId: profile.id,
            type: .treat,
            timestamp: Date(),
            notes: notes,
            actorName: actor,
            foodType: .treat,
            mealSlot: .snack,
            grams: g,
            kcal: cals
        )
        appendEventAndNotify(ev, customToast: "\(PetEventType.treat.emoji(for: profile.species)) +\(cals) kcal")
    }

    public func logQuickWalk(minutes: Int = 15, distanceKm: Double? = nil, notes: String? = nil, actorName: String? = nil) {
        let mins = max(1, minutes)
        let dist = distanceKm ?? WalkActivityEngine.estimateDistanceKm(durationSeconds: mins * 60, breed: currentBreed)
        let steps = WalkActivityEngine.estimateSteps(durationSeconds: mins * 60, species: profile.species)
        let actor = actorName ?? (locale == .tr ? "Sen" : "You")
        let ev = PetEvent(
            puppyId: profile.id,
            type: .walkEnd,
            timestamp: Date(),
            notes: notes,
            actorName: actor,
            durationMinutes: mins,
            distanceKm: dist,
            steps: steps
        )
        appendEventAndNotify(ev, customToast: locale == .tr ? "🦮 +\(mins) dk yürüyüş kaydedildi!" : "🦮 +\(mins)m walk logged!")
    }

    public func logQuickPlay(minutes: Int = 15, bursts: Int? = nil, notes: String? = nil, actorName: String? = nil) {
        let mins = max(1, minutes)
        let actor = actorName ?? (locale == .tr ? "Sen" : "You")
        let ev = PetEvent(
            puppyId: profile.id,
            type: .playSession,
            timestamp: Date(),
            notes: notes,
            actorName: actor,
            durationMinutes: mins,
            playBursts: bursts ?? max(1, mins / 3)
        )
        appendEventAndNotify(ev, customToast: locale == .tr ? "🧶 +\(mins) dk oyun kaydedildi!" : "🧶 +\(mins)m play session logged!")
    }

    public func logLitterClean(notes: String? = nil, actorName: String? = nil) {
        let actor = actorName ?? (locale == .tr ? "Sen" : "You")
        let ev = PetEvent(
            puppyId: profile.id,
            type: .litterClean,
            timestamp: Date(),
            notes: notes,
            actorName: actor
        )
        appendEventAndNotify(ev, customToast: locale == .tr ? "✨ Kum kabı temizliği kaydedildi!" : "✨ Litter box scoop logged!")
    }

    public func claimQuestReward(questId: String) {
        let summary = walkActivitySummary()
        guard let quest = summary.dailyQuests.first(where: { $0.id == questId }),
              quest.isCompleted, !quest.isClaimed else { return }
        let key = "\(MathUtils.toIsoDate(Date()))|\(questId)"
        isHydrating = true
        var keys = claimedQuestKeysByPetId[profile.id] ?? []
        if !keys.contains(key) { keys.append(key) }
        claimedQuestKeysByPetId[profile.id] = keys
        bonusQuestXpByPetId[profile.id, default: 0] += quest.xpReward
        isHydrating = false
        persistAndSync()
        HapticsManager.shared.outdoorCelebration()
        showToast("🎉 +\(quest.xpReward) XP • \(quest.title(locale: locale))")
    }

    private func appendEventAndNotify(_ newEvent: PetEvent, customToast: String? = nil) {
        var list = events
        list.append(newEvent)
        events = list
        lastLoggedEventId = newEvent.id

        if newEvent.type.isOutdoorSuccess || newEvent.type.isIndoorAccident {
            handoffClaim = nil
        }

        if newEvent.type.isOutdoorSuccess || newEvent.type.isWalkOrPlay || newEvent.type == .litterClean {
            HapticsManager.shared.outdoorCelebration()
        } else if newEvent.type.isIndoorAccident {
            HapticsManager.shared.softAlert()
        } else {
            HapticsManager.shared.gentleTap()
        }

        let label = customToast ?? "\(newEvent.type.emoji(for: profile.species)) \(L10n.eventLabel(newEvent.type, locale: locale, species: profile.species))"
        showToast(label)
        scheduleNotifications()
    }

    public func undoLastEvent() {
        guard let lastId = lastLoggedEventId else { return }
        var list = events
        guard let idx = list.firstIndex(where: { $0.id == lastId }) else { return }
        list.remove(at: idx)
        events = list
        lastLoggedEventId = nil
        toastMessage = nil
        HapticsManager.shared.gentleTap()
        scheduleNotifications()
    }

    public func deleteEvent(id: String) {
        var list = events
        list.removeAll { $0.id == id }
        events = list
        HapticsManager.shared.gentleTap()
        scheduleNotifications()
    }

    // MARK: - Household Handoff

    public func claimHandoff(by memberName: String? = nil) {
        let name = memberName ?? (locale == .tr ? "Sen" : "You")
        handoffClaim = HandoffClaim(claimedBy: name, claimedAt: Date())
        HapticsManager.shared.gentleTap()
        showToast(t("handoff.claimedBy", vars: ["name": name, "puppy": profile.name]))
    }

    public func releaseHandoff() {
        handoffClaim = nil
        HapticsManager.shared.gentleTap()
    }

    public func completeHandoff(outdoorSuccess: Bool) {
        let actor = handoffClaim?.claimedBy ?? (locale == .tr ? "Sen" : "You")
        handoffClaim = nil
        logEvent(outdoorSuccess ? .peeOutdoor : .accident, actorName: actor)
    }

    // MARK: - Weight, Date-Tracked Vaccines (#8), Preventatives & Custom Vet Records

    public func logWeight(kg: Double, notes: String? = nil) {
        let rounded = MathUtils.roundTo(MathUtils.clamp(kg, min: 0.3, max: 110), decimals: 2)
        var updated = profile
        updated.currentWeightKg = rounded
        let plan = NutritionEngine.calculatePlan(profile: updated)
        updated.dailyWaterGoalMl = plan.dailyWaterMlTarget
        profile = updated

        var list = weightEntries
        list.append(WeightEntry(
            dateIso: MathUtils.toIsoDate(Date()),
            weightKg: rounded,
            ageInWeeks: profile.ageInWeeks(),
            notes: notes
        ))
        weightEntries = list
        HapticsManager.shared.outdoorCelebration()
        showToast(locale == .tr ? "⚖️ \(rounded) kg kaydedildi" : "⚖️ Logged \(rounded) kg")
    }

    /// Full Date-Tracked Vaccine Recorder (#8): saves administered date, auto-computed OR custom next due booster date, clinic & notes.
    public func recordVaccine(
        vaccineId: String,
        completedDate: Date?,
        nextDueDate: Date?,
        clinicName: String? = nil,
        notes: String? = nil
    ) {
        // Check if this is a custom health record first
        if let customIdx = customHealthRecords.firstIndex(where: { $0.id == vaccineId }) {
            var records = customHealthRecords
            var rec = records[customIdx]
            rec.completedDateIso = completedDate.map { MathUtils.toIsoDate($0) }
            if let nextDueDate {
                rec.nextDueDateIso = MathUtils.toIsoDate(nextDueDate)
            } else if let completedDate, let repeatDays = rec.repeatIntervalDays {
                rec.nextDueDateIso = MathUtils.addDaysToIso(MathUtils.toIsoDate(completedDate), days: repeatDays)
            }
            rec.clinicName = clinicName?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty
            rec.notes = notes?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty
            records[customIdx] = rec
            customHealthRecords = records
            scheduleNotifications()
            HapticsManager.shared.outdoorCelebration()
            showToast(locale == .tr ? "💉 Sağlık kaydı güncellendi" : "💉 Health date updated")
            return
        }

        let completedIso = completedDate.map { MathUtils.toIsoDate($0) }
        let boosterDays = AdultHealthEngine.defaultBoosterIntervalDays(for: vaccineId, species: profile.species)
        let nextDueIso: String?
        if let nextDueDate {
            nextDueIso = MathUtils.toIsoDate(nextDueDate)
        } else if let completedIso {
            nextDueIso = MathUtils.addDaysToIso(completedIso, days: boosterDays)
        } else {
            nextDueIso = nil
        }

        let entry = VaccineLogEntry(
            vaccineId: vaccineId,
            completedDateIso: completedIso,
            nextDueDateIso: nextDueIso,
            clinicName: clinicName?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty,
            notes: notes?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty
        )

        var logs = vaccineLogs
        if let idx = logs.firstIndex(where: { $0.vaccineId == vaccineId }) {
            logs[idx] = entry
        } else {
            logs.append(entry)
        }
        vaccineLogs = logs
        scheduleNotifications()
        HapticsManager.shared.outdoorCelebration()
        showToast(locale == .tr ? "💉 Aşı tarihi kaydedildi!" : "💉 Vaccine date saved!")
    }

    public func clearVaccineLog(vaccineId: String) {
        var logs = vaccineLogs
        logs.removeAll { $0.vaccineId == vaccineId }
        vaccineLogs = logs
        scheduleNotifications()
        HapticsManager.shared.gentleTap()
    }

    public func toggleVaccineCompleted(vaccineId: String) {
        if let existing = vaccineLogs.first(where: { $0.vaccineId == vaccineId }), existing.completedDateIso != nil {
            clearVaccineLog(vaccineId: vaccineId)
        } else {
            recordVaccine(vaccineId: vaccineId, completedDate: Date(), nextDueDate: nil)
        }
    }

    public func recordPreventative(
        id: String,
        completedDate: Date?,
        nextDueDate: Date?,
        clinicName: String? = nil,
        notes: String? = nil
    ) {
        let doneIso = completedDate.map { MathUtils.toIsoDate($0) }
        let nextOverrideIso = nextDueDate.map { MathUtils.toIsoDate($0) }

        if let doneIso {
            var dates = preventativeDates
            dates[id] = doneIso
            preventativeDates = dates
        }

        var entries = preventativeEntries
        entries[id] = PreventativeLogEntry(
            preventativeId: id,
            lastCompletedIso: doneIso ?? entries[id]?.lastCompletedIso,
            nextDueOverrideIso: nextOverrideIso,
            clinicName: clinicName?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty,
            notes: notes?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty
        )
        preventativeEntries = entries
        scheduleNotifications()
        HapticsManager.shared.outdoorCelebration()
        showToast(locale == .tr ? "✅ Koruma tarihi güncellendi" : "✅ Preventative date saved")
    }

    public func markPreventativeDone(id: String) {
        recordPreventative(id: id, completedDate: Date(), nextDueDate: nil)
    }

    @discardableResult
    public func addCustomHealthRecord(
        title: String,
        category: HealthRecordCategory = .vaccine,
        completedDate: Date? = nil,
        nextDueDate: Date,
        repeatIntervalDays: Int? = 365,
        clinicName: String? = nil,
        notes: String? = nil
    ) -> CustomHealthRecord {
        let trimmed = title.trimmingCharacters(in: .whitespacesAndNewlines)
        let record = CustomHealthRecord(
            title: trimmed.isEmpty ? category.label(locale: locale) : trimmed,
            category: category,
            completedDateIso: completedDate.map { MathUtils.toIsoDate($0) },
            nextDueDateIso: MathUtils.toIsoDate(nextDueDate),
            repeatIntervalDays: repeatIntervalDays,
            clinicName: clinicName?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty,
            notes: notes?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty
        )
        var list = customHealthRecords
        list.append(record)
        customHealthRecords = list
        scheduleNotifications()
        HapticsManager.shared.outdoorCelebration()
        showToast(locale == .tr ? "🩺 \(record.title) eklendi!" : "🩺 Added \(record.title)!")
        return record
    }

    public func updateCustomHealthRecord(_ record: CustomHealthRecord) {
        var list = customHealthRecords
        if let idx = list.firstIndex(where: { $0.id == record.id }) {
            list[idx] = record
        } else {
            list.append(record)
        }
        customHealthRecords = list
        scheduleNotifications()
        HapticsManager.shared.gentleTap()
    }

    public func deleteCustomHealthRecord(id: String) {
        var list = customHealthRecords
        list.removeAll { $0.id == id }
        customHealthRecords = list
        scheduleNotifications()
        HapticsManager.shared.gentleTap()
    }

    // MARK: - Pack & Partner Promo Codes

    public func regenerateInviteCode() {
        inviteCode = MathUtils.generateInviteCode()
        HapticsManager.shared.gentleTap()
    }

    public func joinPack(code: String) -> Bool {
        let cleaned = code.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
        guard MathUtils.isValidInviteCode(cleaned) else { return false }
        joinedPackCode = cleaned
        HapticsManager.shared.outdoorCelebration()
        showToast(locale == .tr ? "🏡 \(cleaned) sürüsüne bağlandı!" : "🏡 Joined pack \(cleaned)!")
        return true
    }

    public func applyPartnerPromoCode(_ rawCode: String) -> Bool {
        let code = rawCode.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
        guard code.count >= 5 else { return false }
        let knownCodes = ["SUNSHINE30", "PATI30", "RESCUE30", "SHELTER30", "VET30", "BREEDER30", "PAWPULSE30"]
        let accepted = knownCodes.contains(code) || code.hasSuffix("30") || code.count >= 6
        guard accepted else { return false }
        activePartnerCode = code
        var updated = profile
        updated.breederCode = code
        profile = updated
        PurchaseManager.shared.partnerPromoUnlocked = true
        HapticsManager.shared.outdoorCelebration()
        showToast(locale == .tr ? "🎁 \(code) ile 30 Gün Pro açıldı!" : "🎁 30 Days Pro unlocked with \(code)!")
        return true
    }

    // MARK: - Dynamic Island Live Activity Lifecycle

    public func refreshLiveActivityStatus() {
        #if canImport(ActivityKit) && os(iOS)
        isLiveActivityActive = !Activity<PottyActivityAttributes>.activities.isEmpty
        #endif
    }

    public func toggleLiveActivity() {
        #if canImport(ActivityKit) && os(iOS)
        if isLiveActivityActive {
            Task {
                for activity in Activity<PottyActivityAttributes>.activities {
                    await activity.end(nil, dismissalPolicy: .immediate)
                }
                refreshLiveActivityStatus()
                liveActivityStatusNote = locale == .tr ? "Dynamic Island kapatıldı." : "Dynamic Island stopped."
            }
        } else {
            startLiveActivity()
        }
        #endif
    }

    public func startLiveActivity() {
        #if canImport(ActivityKit) && os(iOS)
        let authInfo = ActivityAuthorizationInfo()
        guard authInfo.areActivitiesEnabled else {
            liveActivityStatusNote = locale == .tr
                ? "Canlı Etkinlikler Ayarlar'dan kapalı."
                : "Live Activities disabled in iOS Settings."
            HapticsManager.shared.softAlert()
            return
        }

        let snapshot = buildWidgetSnapshot()
        let attributes = PottyActivityAttributes(
            puppyId: profile.id,
            puppyName: profile.name,
            puppyAvatar: profile.avatarEmoji,
            breedName: currentBreed.displayName(locale: locale),
            species: profile.species
        )
        let content = ActivityContent(
            state: snapshot.activityContentState,
            staleDate: snapshot.nextPeeAt.addingTimeInterval(20 * 60)
        )

        do {
            _ = try Activity.request(attributes: attributes, content: content, pushType: nil)
            isLiveActivityActive = true
            liveActivityStatusNote = locale == .tr
                ? "Dynamic Island canlı aktif! 🏝️"
                : "Dynamic Island is live! 🏝️"
            HapticsManager.shared.outdoorCelebration()
            showToast(liveActivityStatusNote ?? "")
        } catch {
            isLiveActivityActive = false
            liveActivityStatusNote = error.localizedDescription
            HapticsManager.shared.softAlert()
        }
        #endif
    }

    // MARK: - Apple Watch Bidirectional Sync

    private func configureWatchConnectivity() {
        WatchSyncManager.shared.onReceiveCommand = { [weak self] cmd in
            self?.handleWatchCommand(cmd)
        }
        WatchSyncManager.shared.activate()
    }

    public func buildWatchSnapshot(at now: Date = Date()) -> WatchPetSnapshot {
        let potty = pottyPrediction(at: now)
        let nap = napPrediction(at: now)
        let nutrition = nutritionSummary(at: now)
        let activity = walkActivitySummary(at: now)
        let stats = companionStats(at: now)
        let gamification = gamificationStats(at: now)
        let upcomingHealth = nextUpcomingHealthEvent

        let watchPills = stats.statItems.map { item in
            WatchStatPill(
                kind: item.kind,
                label: item.title(locale: locale),
                shortLabel: item.shortTitle(locale: locale),
                valuePercent: item.score,
                detailText: item.detail(locale: locale),
                symbolName: item.symbolName,
                accentHex: item.accentHex
            )
        }

        let petSummaries = pets.map { pet -> WatchPetSummary in
            let b = BreedsDatabase.breed(for: pet.breedId)
            let vit = pet.id == profile.id ? stats.overallVitality : 85
            return WatchPetSummary(
                id: pet.id,
                name: pet.name,
                species: pet.species,
                avatarEmoji: pet.avatarEmoji,
                breedName: b.displayName(locale: locale),
                vitalityScore: vit
            )
        }

        let activeWalkWatch = activeWalkSession?.toWatchSummary(breed: currentBreed, at: now, isActive: true)

        return WatchPetSnapshot(
            petId: profile.id,
            petName: profile.name,
            species: profile.species,
            avatarEmoji: profile.avatarEmoji,
            breedName: currentBreed.displayName(locale: locale),
            locale: locale.rawValue,
            vitalityScore: stats.overallVitality,
            moodTitle: stats.moodTitle(locale: locale),
            moodEmoji: stats.moodEmoji,
            bondLevel: stats.bondLevel,
            xp: stats.xp,
            xpProgressPercent: stats.levelProgressPercent,
            stats: watchPills,
            walkMinutesToday: activity.todayMinutes,
            walkGoalMinutes: activity.dailyGoalMinutes,
            walkDistanceKmToday: activity.todayDistanceKm,
            walkGoalKm: activity.dailyGoalKm,
            playSessionsToday: activity.todaySessions,
            playSessionsGoal: activity.dailySessionsGoal,
            walkStreakDays: activity.walkStreakDays,
            kcalToday: nutrition.kcalConsumedToday,
            kcalGoal: nutrition.plan.dailyKcal,
            waterMlToday: nutrition.totalHydrationMlToday,
            waterGoalMl: nutrition.waterMlGoalToday,
            mealsToday: nutrition.mealsLoggedToday,
            mealsGoal: nutrition.mealsGoalToday,
            nextPeeAt: potty.nextPeeAt,
            pottyRiskPercent: potty.riskPercent,
            pottyStateRaw: potty.state.rawValue,
            isSleeping: nap.isSleeping,
            cleanStreakDays: gamification.cleanCarpetStreakDays,
            nextSuggestedAction: stats.nextSuggestedAction.title(locale: locale),
            nextSuggestedSymbol: stats.nextSuggestedAction.symbolName,
            nextVaccineTitle: upcomingHealth?.title(locale: locale),
            nextVaccineDueDays: upcomingHealth?.daysUntilDue,
            activeWalk: activeWalkWatch,
            allPets: petSummaries,
            updatedAt: now
        )
    }

    public func syncToWatchNow(showConfirmationToast: Bool = false) {
        let snapshot = buildWatchSnapshot()
        WatchSyncManager.shared.pushSnapshot(snapshot)
        if showConfirmationToast {
            HapticsManager.shared.gentleTap()
            showToast(locale == .tr ? "⌚ Apple Watch senkronize edildi!" : "⌚ Synced to Apple Watch!")
        }
    }

    public func handleWatchCommand(_ cmd: WatchQuickCommand) {
        if cmd.command == .selectPet {
            if pets.contains(where: { $0.id == cmd.petId }) {
                selectPet(id: cmd.petId)
            }
            syncToWatchNow()
            return
        }

        if cmd.command == .requestSync {
            syncToWatchNow()
            return
        }

        // Switch to target pet if different and exists
        if !cmd.petId.isEmpty, cmd.petId != profile.id, pets.contains(where: { $0.id == cmd.petId }) {
            isHydrating = true
            activePetId = cmd.petId
            isHydrating = false
        }

        let actor = cmd.actorName.isEmpty ? "Apple Watch" : cmd.actorName

        switch cmd.command {
        case .logPee:
            logEvent(.peeOutdoor, actorName: actor, at: cmd.timestamp)
        case .logPoop:
            logEvent(.poopOutdoor, actorName: actor, at: cmd.timestamp)
        case .logLitterClean:
            logLitterClean(notes: cmd.notes, actorName: actor)
        case .logMeal:
            logMeal(foodType: .kibble, grams: cmd.grams, kcal: cmd.kcal, notes: cmd.notes, actorName: actor)
        case .logWater:
            logWater(ml: cmd.amountMl, actorName: actor)
        case .logTreat:
            logTreat(kcal: cmd.kcal, grams: cmd.grams, notes: cmd.notes, actorName: actor)
        case .toggleNap:
            let sleeping = napPrediction().isSleeping
            logEvent(sleeping ? .napEnd : .napStart, actorName: actor, at: cmd.timestamp)
        case .startWalk:
            startWalkOrPlay()
        case .pauseWalk:
            pauseWalkOrPlay()
        case .resumeWalk:
            resumeWalkOrPlay()
        case .logPlayBurst:
            logMidWalkPlayBurst()
        case .finishWalk:
            if let summary = cmd.walkSummary {
                // Watch tracked a full session independently — record its exact telemetry
                let mins = max(1, summary.durationMinutes)
                let evType: PetEventType = profile.species == .cat ? .playSession : .walkEnd
                let ev = PetEvent(
                    puppyId: profile.id,
                    type: evType,
                    timestamp: summary.endedAt ?? cmd.timestamp,
                    notes: cmd.notes ?? "Apple Watch",
                    actorName: actor,
                    durationMinutes: mins,
                    distanceKm: profile.species == .dog ? summary.distanceKm : nil,
                    steps: profile.species == .dog ? summary.estimatedSteps : nil,
                    playBursts: profile.species == .cat ? max(1, summary.playBursts) : nil
                )
                isHydrating = true
                activeWalkSession = nil
                var list = events
                list.append(ev)
                events = list
                lastLoggedEventId = ev.id
                isHydrating = false
                persistAndSync()
                scheduleNotifications()
                showToast(locale == .tr ? "⌚ Saat yürüyüşü kaydedildi (\(mins) dk)" : "⌚ Watch session synced (\(mins)m)")
            } else if activeWalkSession != nil {
                _ = finishWalkOrPlay(notes: cmd.notes, actorName: actor)
            } else if let mins = cmd.durationMinutes, mins > 0 {
                if profile.species == .cat {
                    logQuickPlay(minutes: mins, bursts: cmd.playBursts, notes: cmd.notes, actorName: actor)
                } else {
                    logQuickWalk(minutes: mins, distanceKm: cmd.distanceKm, notes: cmd.notes, actorName: actor)
                }
            }
        case .selectPet, .requestSync:
            break
        }

        syncToWatchNow()
    }

    // MARK: - App Group Widget & Live Activity Sync

    public func consumePendingWidgetEvents() {
        let pending = SharedAppGroupStore.shared.consumePendingEvents()
        guard !pending.isEmpty else { return }

        isHydrating = true
        for item in pending {
            let targetPetId = pets.contains(where: { $0.id == item.puppyId }) ? item.puppyId : profile.id
            if item.eventType == "handoff_claim" {
                handoffClaim = HandoffClaim(claimedBy: item.actorName ?? "You", claimedAt: item.timestamp)
            } else if let evType = PetEventType(rawValue: item.eventType) {
                var list = eventsByPetId[targetPetId] ?? []
                list.append(PetEvent(
                    id: item.id,
                    puppyId: targetPetId,
                    type: evType,
                    timestamp: item.timestamp,
                    actorName: item.actorName ?? "Widget",
                    durationMinutes: item.durationMinutes,
                    grams: item.grams,
                    waterMl: item.amountMl
                ))
                eventsByPetId[targetPetId] = list
            }
        }
        isHydrating = false
        persistAndSync()
    }

    public func buildWidgetSnapshot(at now: Date = Date()) -> SharedWidgetSnapshot {
        let potty = pottyPrediction(at: now)
        let nap = napPrediction(at: now)
        let gamification = gamificationStats(at: now)
        let nutrition = nutritionSummary(at: now)
        let activity = walkActivitySummary(at: now)
        let stats = companionStats(at: now)
        let upcomingHealth = nextUpcomingHealthEvent
        let triggerText = L10n.triggerLabel(potty.activeTriggerReason, locale: locale, ageMinutes: potty.triggerAgeMinutes)

        let activeWalkDist = activeWalkSession?.estimatedDistanceKm(breed: currentBreed, at: now) ?? 0.0

        return SharedWidgetSnapshot(
            puppyId: profile.id,
            puppyName: profile.name,
            puppyAvatar: profile.avatarEmoji,
            breedName: currentBreed.displayName(locale: locale),
            species: profile.species,
            nextPeeAt: potty.nextPeeAt,
            nextPoopAt: potty.nextPoopAt,
            riskPercent: potty.riskPercent,
            state: potty.state.widgetState,
            triggerLabel: triggerText,
            landsharkStage: nap.landsharkLevel.widgetStage,
            awakeMinutes: nap.awakeMinutes,
            maxWakeWindowMinutes: nap.maxWakeWindowMinutes,
            isSleeping: potty.isSleeping,
            cleanStreakDays: gamification.cleanCarpetStreakDays,
            carpetSavedUsd: gamification.carpetInsuranceSavedUsd,
            carpetSavedTry: gamification.carpetInsuranceSavedTry,
            claimedBy: handoffClaim?.claimedBy,
            locale: locale.rawValue,
            updatedAt: now,
            vitalityScore: stats.overallVitality,
            moodEmoji: stats.moodEmoji,
            moodLabel: stats.moodTitle(locale: locale),
            bondLevel: stats.bondLevel,
            walkMinutesToday: activity.todayMinutes,
            walkGoalMinutes: activity.dailyGoalMinutes,
            walkStreakDays: activity.walkStreakDays,
            isWalkActive: activeWalkSession != nil,
            activeWalkStartedAt: activeWalkSession?.startedAt,
            activeWalkDistanceKm: activeWalkDist,
            hydrationPercent: stats.hydration,
            waterMlToday: nutrition.totalHydrationMlToday,
            waterGoalMl: nutrition.waterMlGoalToday,
            nutritionPercent: stats.nutrition,
            kcalToday: nutrition.kcalConsumedToday,
            kcalGoal: nutrition.plan.dailyKcal,
            nextActionTitle: stats.nextSuggestedAction.title(locale: locale),
            nextVaccineTitle: upcomingHealth?.title(locale: locale),
            nextVaccineDueDays: upcomingHealth?.daysUntilDue
        )
    }

    public func syncWidgetsAndLiveActivity() {
        let snapshot = buildWidgetSnapshot()
        SharedAppGroupStore.shared.saveSnapshot(snapshot)
        WidgetCenter.shared.reloadAllTimelines()

        #if canImport(ActivityKit) && os(iOS)
        Task {
            await LiveActivitySyncHelper.updateAll(with: snapshot)
            refreshLiveActivityStatus()
        }
        #endif

        WatchSyncManager.shared.pushSnapshot(buildWatchSnapshot())
    }

    public func scheduleNotifications() {
        let now = Date()
        NotificationManager.shared.scheduleCompanionReminders(
            profile: profile,
            potty: pottyPrediction(at: now),
            nap: napPrediction(at: now),
            nutrition: nutritionPlan,
            upcomingHealthEvents: allUpcomingHealthEvents,
            preferences: reminders,
            locale: locale
        )
    }

    public func exportJsonString() -> String {
        let snapshot = makePersistedState()
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        encoder.dateEncodingStrategy = .iso8601
        guard let data = try? encoder.encode(snapshot),
              let str = String(data: data, encoding: .utf8) else {
            return "{}"
        }
        return str
    }

    private func showToast(_ text: String) {
        toastTask?.cancel()
        toastMessage = text
        toastTask = Task { [weak self] in
            try? await Task.sleep(for: .seconds(3.5))
            if !Task.isCancelled {
                self?.toastMessage = nil
            }
        }
    }

    // MARK: - Realistic Starter History Seeding (Dogs & Cats — Charts, Quests, Nutrition & Vaccine Dates Ready!)

    private func seedRealisticStarterHistory(for pet: PetProfile, ageInWeeks: Double, householdSize: Int) {
        let now = Date()
        let calendar = Calendar.current
        let startOfToday = calendar.startOfDay(for: now)
        let min: TimeInterval = 60
        let partner = locale == .tr ? "Deniz" : "Alex"
        let you = locale == .tr ? "Sen" : "You"
        let breed = BreedsDatabase.breed(for: pet.breedId)
        let plan = NutritionEngine.calculatePlan(profile: pet, now: now)

        var seeded: [PetEvent] = []

        // 6 previous calendar days of walk / play activity anchored cleanly at 11:00 AM local time so each day stays in its exact bucket!
        let pastMinutesPattern = [35, 42, 28, 50, 45, 38]
        for (idx, rawMins) in pastMinutesPattern.enumerated() {
            let daysAgo = 6 - idx
            let scaledMins = pet.species == .cat ? max(15, Int(Double(rawMins) * 0.7)) : rawMins
            let dayStart = calendar.date(byAdding: .day, value: -daysAgo, to: startOfToday) ?? now
            let ts = dayStart.addingTimeInterval(11 * 3600)
            if pet.species == .cat {
                seeded.append(PetEvent(
                    puppyId: pet.id,
                    type: .playSession,
                    timestamp: ts,
                    actorName: idx % 2 == 0 ? you : partner,
                    durationMinutes: scaledMins,
                    playBursts: scaledMins / 3
                ))
                seeded.append(PetEvent(
                    puppyId: pet.id,
                    type: .litterClean,
                    timestamp: ts.addingTimeInterval(2 * 3600),
                    actorName: you
                ))
            } else {
                seeded.append(PetEvent(
                    puppyId: pet.id,
                    type: .walkEnd,
                    timestamp: ts,
                    actorName: idx % 2 == 0 ? you : partner,
                    durationMinutes: scaledMins,
                    distanceKm: WalkActivityEngine.estimateDistanceKm(durationSeconds: scaledMins * 60, breed: breed),
                    steps: WalkActivityEngine.estimateSteps(durationSeconds: scaledMins * 60, species: .dog)
                ))
                seeded.append(PetEvent(
                    puppyId: pet.id,
                    type: .peeOutdoor,
                    timestamp: ts.addingTimeInterval(15 * min),
                    actorName: you
                ))
            }
        }

        // Helper to place today's seeded events strictly inside today's local calendar day even right after midnight!
        let elapsedTodaySec = max(120.0, now.timeIntervalSince(startOfToday))
        func todayTimestamp(fractionFromMidnight: Double, preferredAgoSeconds: TimeInterval) -> Date {
            let preferred = now.addingTimeInterval(-preferredAgoSeconds)
            if preferred >= startOfToday.addingTimeInterval(60) {
                return preferred
            }
            return startOfToday.addingTimeInterval(Swift.max(30.0, Swift.min(elapsedTodaySec - 30.0, elapsedTodaySec * fractionFromMidnight)))
        }

        // Today's realistic events (partially filled rings so user immediately sees live progress + actionable next step)
        let morningGrams = plan.gramsPerMeal
        let morningKcal = NutritionEngine.estimateKcal(foodType: .kibble, grams: morningGrams, profileKcalPer100g: pet.kcalPer100g)

        if pet.species == .cat {
            seeded.append(PetEvent(puppyId: pet.id, type: .litterClean, timestamp: todayTimestamp(fractionFromMidnight: 0.15, preferredAgoSeconds: 5.5 * 3600), actorName: you))
            seeded.append(PetEvent(puppyId: pet.id, type: .playSession, timestamp: todayTimestamp(fractionFromMidnight: 0.30, preferredAgoSeconds: 3.5 * 3600), actorName: you, durationMinutes: 15, playBursts: 6))
            seeded.append(PetEvent(puppyId: pet.id, type: .meal, timestamp: todayTimestamp(fractionFromMidnight: 0.42, preferredAgoSeconds: 3.1 * 3600), actorName: partner, foodType: .wetFood, mealSlot: .breakfast, grams: 85, kcal: 78))
            seeded.append(PetEvent(puppyId: pet.id, type: .water, timestamp: todayTimestamp(fractionFromMidnight: 0.58, preferredAgoSeconds: 2.0 * 3600), actorName: you, waterMl: 60))
            seeded.append(PetEvent(puppyId: pet.id, type: .peeOutdoor, timestamp: todayTimestamp(fractionFromMidnight: 0.72, preferredAgoSeconds: 95 * min), actorName: you))
            seeded.append(PetEvent(puppyId: pet.id, type: .napStart, timestamp: todayTimestamp(fractionFromMidnight: 0.65, preferredAgoSeconds: 140 * min), actorName: you))
            seeded.append(PetEvent(puppyId: pet.id, type: .napEnd, timestamp: todayTimestamp(fractionFromMidnight: 0.85, preferredAgoSeconds: 35 * min), actorName: you, durationMinutes: 105))
        } else {
            seeded.append(PetEvent(puppyId: pet.id, type: .peeOutdoor, timestamp: todayTimestamp(fractionFromMidnight: 0.12, preferredAgoSeconds: 4.0 * 3600), actorName: partner))
            seeded.append(PetEvent(
                puppyId: pet.id,
                type: .walkEnd,
                timestamp: todayTimestamp(fractionFromMidnight: 0.24, preferredAgoSeconds: 3.2 * 3600),
                actorName: you,
                durationMinutes: 20,
                distanceKm: WalkActivityEngine.estimateDistanceKm(durationSeconds: 20 * 60, breed: breed),
                steps: WalkActivityEngine.estimateSteps(durationSeconds: 20 * 60, species: .dog)
            ))
            seeded.append(PetEvent(puppyId: pet.id, type: .meal, timestamp: todayTimestamp(fractionFromMidnight: 0.36, preferredAgoSeconds: 2.8 * 3600), actorName: partner, foodType: .kibble, mealSlot: .breakfast, grams: morningGrams, kcal: morningKcal))
            seeded.append(PetEvent(puppyId: pet.id, type: .water, timestamp: todayTimestamp(fractionFromMidnight: 0.46, preferredAgoSeconds: 2.5 * 3600), actorName: you, waterMl: 140))
            seeded.append(PetEvent(puppyId: pet.id, type: .poopOutdoor, timestamp: todayTimestamp(fractionFromMidnight: 0.54, preferredAgoSeconds: 2.4 * 3600), actorName: you))
            seeded.append(PetEvent(puppyId: pet.id, type: .napStart, timestamp: todayTimestamp(fractionFromMidnight: 0.62, preferredAgoSeconds: 150 * min), actorName: you))
            seeded.append(PetEvent(puppyId: pet.id, type: .napEnd, timestamp: todayTimestamp(fractionFromMidnight: 0.78, preferredAgoSeconds: 38 * min), actorName: you, durationMinutes: 112))
            seeded.append(PetEvent(puppyId: pet.id, type: .peeOutdoor, timestamp: todayTimestamp(fractionFromMidnight: 0.84, preferredAgoSeconds: 32 * min), actorName: you))
            seeded.append(PetEvent(puppyId: pet.id, type: .water, timestamp: todayTimestamp(fractionFromMidnight: 0.92, preferredAgoSeconds: 14 * min), actorName: you, waterMl: 100))
        }

        eventsByPetId[pet.id] = seeded

        // Weight growth history
        let startWeeks = max(8.0, ageInWeeks - 4.0)
        let midWeeks = max(8.0, ageInWeeks - 2.0)
        weightEntriesByPetId[pet.id] = [
            WeightEntry(dateIso: MathUtils.addDaysToIso(MathUtils.toIsoDate(now), days: -28), weightKg: max(0.6, MathUtils.roundTo(pet.currentWeightKg * 0.78, decimals: 1)), ageInWeeks: startWeeks),
            WeightEntry(dateIso: MathUtils.addDaysToIso(MathUtils.toIsoDate(now), days: -14), weightKg: max(0.7, MathUtils.roundTo(pet.currentWeightKg * 0.90, decimals: 1)), ageInWeeks: midWeeks),
            WeightEntry(dateIso: MathUtils.toIsoDate(now), weightKg: pet.currentWeightKg, ageInWeeks: ageInWeeks)
        ]

        // Date-tracked Vaccine Logs (#8) with realistic completed date + upcoming booster within 10 days!
        let todayIso = MathUtils.toIsoDate(now)
        let firstVacId = pet.species == .cat ? "fvrcp_1" : "dhpp_1"
        let secondVacId = pet.species == .cat ? "fvrcp_2" : "dhpp_2"
        if ageInWeeks >= 9 {
            vaccineLogsByPetId[pet.id] = [
                VaccineLogEntry(
                    vaccineId: firstVacId,
                    completedDateIso: MathUtils.addDaysToIso(todayIso, days: -28),
                    nextDueDateIso: MathUtils.addDaysToIso(todayIso, days: 337),
                    clinicName: locale == .tr ? "Pati Veteriner Kliniği" : "PawCare Vet Clinic"
                ),
                VaccineLogEntry(
                    vaccineId: secondVacId,
                    completedDateIso: nil,
                    nextDueDateIso: MathUtils.addDaysToIso(todayIso, days: 8),
                    clinicName: locale == .tr ? "Pati Veteriner Kliniği" : "PawCare Vet Clinic"
                )
            ]
        } else {
            vaccineLogsByPetId[pet.id] = []
        }

        preventativeDatesByPetId[pet.id] = [
            "flea_tick": MathUtils.addDaysToIso(todayIso, days: -21),
            "internal_deworming": MathUtils.addDaysToIso(todayIso, days: -18)
        ]
        preventativeEntriesByPetId[pet.id] = [:]
        customHealthRecordsByPetId[pet.id] = []

        if packMembers.isEmpty {
            packMembers = [
                PackMember(name: you, roleEN: "Pack Owner", roleTR: "Sürü Sahibi", emoji: "🧑‍🌾"),
                PackMember(name: partner, roleEN: "Co-Parent", roleTR: "Eş / Ortak", emoji: "🏃")
            ]
            if householdSize >= 3 {
                packMembers.append(PackMember(name: locale == .tr ? "Mert" : "Sam", roleEN: "Family Helper", roleTR: "Aile Yardımcısı", emoji: "🎒"))
            }
        }
    }

    // MARK: - Persistence & Migration

    private func makePersistedState() -> PersistedCompanionState {
        PersistedCompanionState(
            locale: locale,
            hasCompletedOnboarding: hasCompletedOnboarding,
            pets: pets,
            activePetId: activePetId,
            eventsByPetId: eventsByPetId,
            weightEntriesByPetId: weightEntriesByPetId,
            vaccineLogsByPetId: vaccineLogsByPetId,
            preventativeDatesByPetId: preventativeDatesByPetId,
            preventativeEntriesByPetId: preventativeEntriesByPetId,
            customHealthRecordsByPetId: customHealthRecordsByPetId,
            claimedQuestKeysByPetId: claimedQuestKeysByPetId,
            bonusQuestXpByPetId: bonusQuestXpByPetId,
            activeWalkSession: activeWalkSession,
            reminders: reminders,
            inviteCode: inviteCode,
            joinedPackCode: joinedPackCode,
            activePartnerCode: activePartnerCode,
            packMembers: packMembers,
            handoffClaim: handoffClaim,
            lastQuizAccidentsPerWeek: lastQuizAccidentsPerWeek,
            lastQuizNightWakeups: lastQuizNightWakeups,
            lastQuizBiting: lastQuizBiting,
            lastQuizHouseholdSize: lastQuizHouseholdSize
        )
    }

    private func persist() {
        guard !isHydrating else { return }
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        if let data = try? encoder.encode(makePersistedState()) {
            defaults.set(data, forKey: storageKeyV2)
        }
    }

    private func persistAndSync() {
        guard !isHydrating else { return }
        persist()
        syncWidgetsAndLiveActivity()
    }

    private func loadPersistedState() {
        isHydrating = true
        defer { isHydrating = false }

        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601

        // 1. Try v2 multi-pet companion state
        if let data = defaults.data(forKey: storageKeyV2),
           let state = try? decoder.decode(PersistedCompanionState.self, from: data),
           !state.pets.isEmpty {
            locale = state.locale
            hasCompletedOnboarding = state.hasCompletedOnboarding
            pets = state.pets
            activePetId = state.pets.contains(where: { $0.id == state.activePetId }) ? state.activePetId : state.pets[0].id
            eventsByPetId = state.eventsByPetId
            weightEntriesByPetId = state.weightEntriesByPetId
            vaccineLogsByPetId = state.vaccineLogsByPetId
            preventativeDatesByPetId = state.preventativeDatesByPetId
            preventativeEntriesByPetId = state.preventativeEntriesByPetId
            customHealthRecordsByPetId = state.customHealthRecordsByPetId
            claimedQuestKeysByPetId = state.claimedQuestKeysByPetId
            bonusQuestXpByPetId = state.bonusQuestXpByPetId
            activeWalkSession = state.activeWalkSession
            reminders = state.reminders
            inviteCode = state.inviteCode
            joinedPackCode = state.joinedPackCode
            activePartnerCode = state.activePartnerCode
            packMembers = state.packMembers
            handoffClaim = state.handoffClaim
            lastQuizAccidentsPerWeek = state.lastQuizAccidentsPerWeek
            lastQuizNightWakeups = state.lastQuizNightWakeups
            lastQuizBiting = state.lastQuizBiting
            lastQuizHouseholdSize = state.lastQuizHouseholdSize
            return
        }

        // 2. Migrate v1 single-puppy state seamlessly if present
        if let legacyData = defaults.data(forKey: legacyStorageKeyV1),
           let legacy = try? decoder.decode(LegacyPersistedAppStateV1.self, from: legacyData) {
            locale = legacy.locale
            hasCompletedOnboarding = legacy.hasCompletedOnboarding
            pets = [legacy.profile]
            activePetId = legacy.profile.id
            eventsByPetId = [legacy.profile.id: legacy.events]
            weightEntriesByPetId = [legacy.profile.id: legacy.weightEntries]
            vaccineLogsByPetId = [legacy.profile.id: legacy.vaccineLogs]
            preventativeDatesByPetId = [legacy.profile.id: legacy.preventativeDates]
            preventativeEntriesByPetId = [legacy.profile.id: [:]]
            customHealthRecordsByPetId = [legacy.profile.id: []]
            reminders = ReminderPreferences(notificationsEnabled: legacy.notificationsEnabled)
            inviteCode = legacy.inviteCode
            joinedPackCode = legacy.joinedPackCode
            activePartnerCode = legacy.activePartnerCode
            packMembers = legacy.packMembers
            handoffClaim = legacy.handoffClaim
            lastQuizAccidentsPerWeek = legacy.lastQuizAccidentsPerWeek
            lastQuizNightWakeups = legacy.lastQuizNightWakeups
            lastQuizBiting = legacy.lastQuizBiting
            lastQuizHouseholdSize = legacy.lastQuizHouseholdSize
            return
        }

        // 3. Fresh install default
        let defaultPet = PetProfile()
        pets = [defaultPet]
        activePetId = defaultPet.id
        packMembers = [
            PackMember(name: "You", roleEN: "Pack Owner", roleTR: "Sürü Sahibi", emoji: "🧑‍🌾"),
            PackMember(name: "Alex", roleEN: "Co-Parent", roleTR: "Eş / Ortak", emoji: "🏃")
        ]
    }
}

private extension String {
    var nilIfEmpty: String? {
        isEmpty ? nil : self
    }
}
