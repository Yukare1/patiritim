import Foundation

// MARK: - Cross-Target Companion Models (iOS App + WidgetKit + watchOS App)
// Pure Foundation only — compiles cleanly on iOS, watchOS, and Widget Extensions with zero UIKit/ActivityKit dependencies.

public enum PetSpecies: String, Codable, CaseIterable, Hashable, Sendable {
    case dog
    case cat

    public var defaultEmoji: String {
        switch self {
        case .dog: return "🐶"
        case .cat: return "🐱"
        }
    }

    public var symbolName: String {
        switch self {
        case .dog: return "dog.fill"
        case .cat: return "cat.fill"
        }
    }

    public func label(isTurkish: Bool) -> String {
        switch self {
        case .dog: return isTurkish ? "Köpek" : "Dog"
        case .cat: return isTurkish ? "Kedi" : "Cat"
        }
    }
}

public enum WatchStatKind: String, Codable, CaseIterable, Hashable, Sendable {
    case exercise
    case nutrition
    case hydration
    case pottyOrLitter = "potty_or_litter"
    case rest

    public var symbolName: String {
        switch self {
        case .exercise: return "figure.walk"
        case .nutrition: return "fork.knife"
        case .hydration: return "drop.fill"
        case .pottyOrLitter: return "sparkles"
        case .rest: return "moon.zzz.fill"
        }
    }

    public var accentHex: String {
        switch self {
        case .exercise: return "#E05A3F"
        case .nutrition: return "#F2A93B"
        case .hydration: return "#2B8CBE"
        case .pottyOrLitter: return "#2F7D57"
        case .rest: return "#6D5CAE"
        }
    }
}

public struct WatchStatPill: Codable, Identifiable, Hashable, Sendable {
    public var id: String { kind.rawValue }
    public var kind: WatchStatKind
    public var label: String
    public var shortLabel: String
    public var valuePercent: Int
    public var detailText: String
    public var symbolName: String
    public var accentHex: String

    public init(
        kind: WatchStatKind,
        label: String,
        shortLabel: String,
        valuePercent: Int,
        detailText: String,
        symbolName: String? = nil,
        accentHex: String? = nil
    ) {
        self.kind = kind
        self.label = label
        self.shortLabel = shortLabel
        self.valuePercent = max(0, min(100, valuePercent))
        self.detailText = detailText
        self.symbolName = symbolName ?? kind.symbolName
        self.accentHex = accentHex ?? kind.accentHex
    }
}

public struct WatchWalkSessionSummary: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var petId: String
    public var species: PetSpecies
    public var startedAt: Date
    public var endedAt: Date?
    public var durationSeconds: Int
    public var distanceKm: Double
    public var estimatedSteps: Int
    public var playBursts: Int
    public var pottyLoggedCount: Int
    public var waterLoggedCount: Int
    public var isPaused: Bool
    public var isActive: Bool
    public var xpEarned: Int

    public init(
        id: String = UUID().uuidString,
        petId: String,
        species: PetSpecies = .dog,
        startedAt: Date = Date(),
        endedAt: Date? = nil,
        durationSeconds: Int = 0,
        distanceKm: Double = 0,
        estimatedSteps: Int = 0,
        playBursts: Int = 0,
        pottyLoggedCount: Int = 0,
        waterLoggedCount: Int = 0,
        isPaused: Bool = false,
        isActive: Bool = true,
        xpEarned: Int = 0
    ) {
        self.id = id
        self.petId = petId
        self.species = species
        self.startedAt = startedAt
        self.endedAt = endedAt
        self.durationSeconds = max(0, durationSeconds)
        self.distanceKm = max(0, distanceKm)
        self.estimatedSteps = max(0, estimatedSteps)
        self.playBursts = max(0, playBursts)
        self.pottyLoggedCount = max(0, pottyLoggedCount)
        self.waterLoggedCount = max(0, waterLoggedCount)
        self.isPaused = isPaused
        self.isActive = isActive
        self.xpEarned = max(0, xpEarned)
    }

    public var durationMinutes: Int {
        max(0, Int((Double(durationSeconds) / 60.0).rounded()))
    }
}

public enum WatchQuickCommandType: String, Codable, CaseIterable, Hashable, Sendable {
    case logPee = "log_pee"
    case logPoop = "log_poop"
    case logLitterClean = "log_litter_clean"
    case logMeal = "log_meal"
    case logWater = "log_water"
    case logTreat = "log_treat"
    case toggleNap = "toggle_nap"
    case startWalk = "start_walk"
    case pauseWalk = "pause_walk"
    case resumeWalk = "resume_walk"
    case finishWalk = "finish_walk"
    case logPlayBurst = "log_play_burst"
    case selectPet = "select_pet"
    case requestSync = "request_sync"
}

public struct WatchQuickCommand: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var petId: String
    public var command: WatchQuickCommandType
    public var timestamp: Date
    public var actorName: String
    public var amountMl: Int?
    public var grams: Int?
    public var kcal: Int?
    public var durationMinutes: Int?
    public var distanceKm: Double?
    public var steps: Int?
    public var playBursts: Int?
    public var notes: String?
    public var walkSummary: WatchWalkSessionSummary?

    public init(
        id: String = UUID().uuidString,
        petId: String,
        command: WatchQuickCommandType,
        timestamp: Date = Date(),
        actorName: String = "Apple Watch",
        amountMl: Int? = nil,
        grams: Int? = nil,
        kcal: Int? = nil,
        durationMinutes: Int? = nil,
        distanceKm: Double? = nil,
        steps: Int? = nil,
        playBursts: Int? = nil,
        notes: String? = nil,
        walkSummary: WatchWalkSessionSummary? = nil
    ) {
        self.id = id
        self.petId = petId
        self.command = command
        self.timestamp = timestamp
        self.actorName = actorName
        self.amountMl = amountMl
        self.grams = grams
        self.kcal = kcal
        self.durationMinutes = durationMinutes
        self.distanceKm = distanceKm
        self.steps = steps
        self.playBursts = playBursts
        self.notes = notes
        self.walkSummary = walkSummary
    }

    public func toDictionary() -> [String: Any] {
        guard let data = try? WatchTransferCodec.encoder.encode(self) else {
            return [:]
        }
        return [
            WatchConnectivityKeys.commandData: data,
            WatchConnectivityKeys.timestamp: timestamp.timeIntervalSince1970
        ]
    }

    public static func fromDictionary(_ dict: [String: Any]) -> WatchQuickCommand? {
        guard let data = dict[WatchConnectivityKeys.commandData] as? Data else {
            return nil
        }
        return try? WatchTransferCodec.decoder.decode(WatchQuickCommand.self, from: data)
    }
}

public struct WatchPetSummary: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var name: String
    public var species: PetSpecies
    public var avatarEmoji: String
    public var breedName: String
    public var vitalityScore: Int

    public init(
        id: String,
        name: String,
        species: PetSpecies,
        avatarEmoji: String,
        breedName: String,
        vitalityScore: Int
    ) {
        self.id = id
        self.name = name
        self.species = species
        self.avatarEmoji = avatarEmoji
        self.breedName = breedName
        self.vitalityScore = max(0, min(100, vitalityScore))
    }
}

public struct WatchPetSnapshot: Codable, Hashable, Sendable {
    public var petId: String
    public var petName: String
    public var species: PetSpecies
    public var avatarEmoji: String
    public var breedName: String
    public var locale: String

    // Companion Vitality & RPG Level
    public var vitalityScore: Int
    public var moodTitle: String
    public var moodEmoji: String
    public var bondLevel: Int
    public var xp: Int
    public var xpProgressPercent: Int

    // 5 Core RPG Stat Pills
    public var stats: [WatchStatPill]

    // Walk / Play Activity Progress
    public var walkMinutesToday: Int
    public var walkGoalMinutes: Int
    public var walkDistanceKmToday: Double
    public var walkGoalKm: Double
    public var playSessionsToday: Int
    public var playSessionsGoal: Int
    public var walkStreakDays: Int

    // Nutrition & Hydration Progress
    public var kcalToday: Int
    public var kcalGoal: Int
    public var waterMlToday: Int
    public var waterGoalMl: Int
    public var mealsToday: Int
    public var mealsGoal: Int

    // Potty / Litter & Rest Context
    public var nextPeeAt: Date
    public var pottyRiskPercent: Int
    public var pottyStateRaw: String
    public var isSleeping: Bool
    public var cleanStreakDays: Int

    // Smart Next-Action Coach
    public var nextSuggestedAction: String
    public var nextSuggestedSymbol: String

    // Upcoming Vaccine / Preventive Health Alert (Issue #8)
    public var nextVaccineTitle: String?
    public var nextVaccineDueDays: Int?

    // Live Walk / Play Session (nil when idle)
    public var activeWalk: WatchWalkSessionSummary?

    // Multi-Pet Directory
    public var allPets: [WatchPetSummary]

    public var updatedAt: Date

    public init(
        petId: String,
        petName: String,
        species: PetSpecies,
        avatarEmoji: String,
        breedName: String,
        locale: String = "en",
        vitalityScore: Int,
        moodTitle: String,
        moodEmoji: String,
        bondLevel: Int,
        xp: Int,
        xpProgressPercent: Int,
        stats: [WatchStatPill],
        walkMinutesToday: Int,
        walkGoalMinutes: Int,
        walkDistanceKmToday: Double,
        walkGoalKm: Double,
        playSessionsToday: Int,
        playSessionsGoal: Int,
        walkStreakDays: Int,
        kcalToday: Int,
        kcalGoal: Int,
        waterMlToday: Int,
        waterGoalMl: Int,
        mealsToday: Int,
        mealsGoal: Int,
        nextPeeAt: Date,
        pottyRiskPercent: Int,
        pottyStateRaw: String,
        isSleeping: Bool,
        cleanStreakDays: Int,
        nextSuggestedAction: String,
        nextSuggestedSymbol: String = "sparkles",
        nextVaccineTitle: String? = nil,
        nextVaccineDueDays: Int? = nil,
        activeWalk: WatchWalkSessionSummary? = nil,
        allPets: [WatchPetSummary] = [],
        updatedAt: Date = Date()
    ) {
        self.petId = petId
        self.petName = petName
        self.species = species
        self.avatarEmoji = avatarEmoji
        self.breedName = breedName
        self.locale = locale
        self.vitalityScore = max(0, min(100, vitalityScore))
        self.moodTitle = moodTitle
        self.moodEmoji = moodEmoji
        self.bondLevel = max(1, bondLevel)
        self.xp = max(0, xp)
        self.xpProgressPercent = max(0, min(100, xpProgressPercent))
        self.stats = stats
        self.walkMinutesToday = max(0, walkMinutesToday)
        self.walkGoalMinutes = max(1, walkGoalMinutes)
        self.walkDistanceKmToday = max(0, walkDistanceKmToday)
        self.walkGoalKm = max(0, walkGoalKm)
        self.playSessionsToday = max(0, playSessionsToday)
        self.playSessionsGoal = max(1, playSessionsGoal)
        self.walkStreakDays = max(0, walkStreakDays)
        self.kcalToday = max(0, kcalToday)
        self.kcalGoal = max(1, kcalGoal)
        self.waterMlToday = max(0, waterMlToday)
        self.waterGoalMl = max(1, waterGoalMl)
        self.mealsToday = max(0, mealsToday)
        self.mealsGoal = max(1, mealsGoal)
        self.nextPeeAt = nextPeeAt
        self.pottyRiskPercent = max(0, min(100, pottyRiskPercent))
        self.pottyStateRaw = pottyStateRaw
        self.isSleeping = isSleeping
        self.cleanStreakDays = max(0, cleanStreakDays)
        self.nextSuggestedAction = nextSuggestedAction
        self.nextSuggestedSymbol = nextSuggestedSymbol
        self.nextVaccineTitle = nextVaccineTitle
        self.nextVaccineDueDays = nextVaccineDueDays
        self.activeWalk = activeWalk
        self.allPets = allPets
        self.updatedAt = updatedAt
    }

    public var isTurkish: Bool {
        locale.lowercased().hasPrefix("tr")
    }

    public var walkGoalProgress: Double {
        min(1.0, Double(walkMinutesToday) / Double(max(1, walkGoalMinutes)))
    }

    public var hydrationProgress: Double {
        min(1.0, Double(waterMlToday) / Double(max(1, waterGoalMl)))
    }

    public var nutritionProgress: Double {
        min(1.0, Double(kcalToday) / Double(max(1, kcalGoal)))
    }

    public func toApplicationContext() -> [String: Any] {
        guard let data = try? WatchTransferCodec.encoder.encode(self) else {
            return [:]
        }
        return [
            WatchConnectivityKeys.snapshotData: data,
            WatchConnectivityKeys.timestamp: updatedAt.timeIntervalSince1970
        ]
    }

    public static func fromApplicationContext(_ context: [String: Any]) -> WatchPetSnapshot? {
        guard let data = context[WatchConnectivityKeys.snapshotData] as? Data else {
            return nil
        }
        return try? WatchTransferCodec.decoder.decode(WatchPetSnapshot.self, from: data)
    }

    public static var previewDog: WatchPetSnapshot {
        WatchPetSnapshot(
            petId: "demo-milo",
            petName: "Milo",
            species: .dog,
            avatarEmoji: "🐶",
            breedName: "Golden Retriever",
            locale: "en",
            vitalityScore: 84,
            moodTitle: "Thriving",
            moodEmoji: "✨",
            bondLevel: 7,
            xp: 890,
            xpProgressPercent: 64,
            stats: [
                WatchStatPill(kind: .exercise, label: "Walk", shortLabel: "Walk", valuePercent: 72, detailText: "32/45m"),
                WatchStatPill(kind: .nutrition, label: "Food", shortLabel: "Food", valuePercent: 85, detailText: "640 kcal"),
                WatchStatPill(kind: .hydration, label: "Water", shortLabel: "Water", valuePercent: 78, detailText: "340 ml"),
                WatchStatPill(kind: .pottyOrLitter, label: "Potty", shortLabel: "Potty", valuePercent: 88, detailText: "38m left"),
                WatchStatPill(kind: .rest, label: "Rest", shortLabel: "Rest", valuePercent: 92, detailText: "Calm")
            ],
            walkMinutesToday: 32,
            walkGoalMinutes: 45,
            walkDistanceKmToday: 2.3,
            walkGoalKm: 3.2,
            playSessionsToday: 2,
            playSessionsGoal: 2,
            walkStreakDays: 6,
            kcalToday: 640,
            kcalGoal: 760,
            waterMlToday: 340,
            waterGoalMl: 440,
            mealsToday: 2,
            mealsGoal: 3,
            nextPeeAt: Date().addingTimeInterval(38 * 60),
            pottyRiskPercent: 18,
            pottyStateRaw: "calm",
            isSleeping: false,
            cleanStreakDays: 5,
            nextSuggestedAction: "13m walk left to hit goal!",
            nextSuggestedSymbol: "figure.walk",
            nextVaccineTitle: "DHPP-2 Booster",
            nextVaccineDueDays: 6,
            activeWalk: nil,
            allPets: [
                WatchPetSummary(id: "demo-milo", name: "Milo", species: .dog, avatarEmoji: "🐶", breedName: "Golden Retriever", vitalityScore: 84),
                WatchPetSummary(id: "demo-pamuk", name: "Pamuk", species: .cat, avatarEmoji: "🐱", breedName: "Turkish Van", vitalityScore: 91)
            ]
        )
    }

    public static var previewCat: WatchPetSnapshot {
        WatchPetSnapshot(
            petId: "demo-pamuk",
            petName: "Pamuk",
            species: .cat,
            avatarEmoji: "🐱",
            breedName: "Van Kedisi",
            locale: "tr",
            vitalityScore: 91,
            moodTitle: "Keyfi Yerinde",
            moodEmoji: "😸",
            bondLevel: 9,
            xp: 1240,
            xpProgressPercent: 78,
            stats: [
                WatchStatPill(kind: .exercise, label: "Oyun", shortLabel: "Oyun", valuePercent: 80, detailText: "24/30 dk"),
                WatchStatPill(kind: .nutrition, label: "Mama", shortLabel: "Mama", valuePercent: 90, detailText: "215 kcal"),
                WatchStatPill(kind: .hydration, label: "Su", shortLabel: "Su", valuePercent: 84, detailText: "185 ml"),
                WatchStatPill(kind: .pottyOrLitter, label: "Kum", shortLabel: "Kum", valuePercent: 95, detailText: "Tertemiz"),
                WatchStatPill(kind: .rest, label: "Uyku", shortLabel: "Uyku", valuePercent: 94, detailText: "Sakin")
            ],
            walkMinutesToday: 24,
            walkGoalMinutes: 30,
            walkDistanceKmToday: 0,
            walkGoalKm: 0,
            playSessionsToday: 2,
            playSessionsGoal: 3,
            walkStreakDays: 9,
            kcalToday: 215,
            kcalGoal: 240,
            waterMlToday: 185,
            waterGoalMl: 220,
            mealsToday: 2,
            mealsGoal: 3,
            nextPeeAt: Date().addingTimeInterval(180 * 60),
            pottyRiskPercent: 10,
            pottyStateRaw: "calm",
            isSleeping: false,
            cleanStreakDays: 12,
            nextSuggestedAction: "Akşam 10 dk lazer/olta oyunu!",
            nextSuggestedSymbol: "sparkles",
            nextVaccineTitle: "Kedi Karma (FVRCP)",
            nextVaccineDueDays: 9,
            activeWalk: nil,
            allPets: [
                WatchPetSummary(id: "demo-pamuk", name: "Pamuk", species: .cat, avatarEmoji: "🐱", breedName: "Van Kedisi", vitalityScore: 91)
            ]
        )
    }
}

public enum WatchConnectivityKeys {
    public static let snapshotData = "pawpulse_watch_snapshot_v1"
    public static let commandData = "pawpulse_watch_command_v1"
    public static let timestamp = "pawpulse_watch_ts_v1"
}

public enum WatchTransferCodec {
    public static var encoder: JSONEncoder {
        let enc = JSONEncoder()
        enc.dateEncodingStrategy = .iso8601
        return enc
    }

    public static var decoder: JSONDecoder {
        let dec = JSONDecoder()
        dec.dateDecodingStrategy = .iso8601
        return dec
    }
}
