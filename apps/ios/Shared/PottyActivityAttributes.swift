#if canImport(ActivityKit) && os(iOS)
import ActivityKit
#endif
import Foundation
#if canImport(SwiftUI)
import SwiftUI
#endif

// MARK: - Editorial Warm Palette (Shared between App, Widgets & Watch)

#if canImport(SwiftUI)
public enum PawPalette {
    public static let oatmeal = Color(red: 0.980, green: 0.965, blue: 0.941)       // #FAF6F0
    public static let creamCard = Color(red: 1.000, green: 0.992, blue: 0.976)     // #FFFDF9
    public static let deepPine = Color(red: 0.118, green: 0.227, blue: 0.184)      // #1E3A2F
    public static let terracotta = Color(red: 0.878, green: 0.353, blue: 0.247)    // #E05A3F
    public static let warmAmber = Color(red: 0.949, green: 0.663, blue: 0.231)     // #F2A93B
    public static let softSage = Color(red: 0.863, green: 0.906, blue: 0.875)      // #DCE7DF
    public static let ink = Color(red: 0.106, green: 0.122, blue: 0.114)           // #1B1F1D
    public static let calmGreen = Color(red: 0.184, green: 0.490, blue: 0.341)     // #2F7D57
    public static let codeRed = Color(red: 0.788, green: 0.204, blue: 0.169)       // #C9342B
    public static let skyWater = Color(red: 0.169, green: 0.549, blue: 0.745)      // #2B8CBE
    public static let twilightPlum = Color(red: 0.427, green: 0.361, blue: 0.682)  // #6D5CAE
}
#endif

// MARK: - Shared Domain Enums

public enum WidgetPottyState: String, Codable, Hashable, Sendable {
    case calm
    case warmup
    case golden
    case codeRed = "code_red"

    #if canImport(SwiftUI)
    public var tintColor: Color {
        switch self {
        case .calm: return PawPalette.calmGreen
        case .warmup: return PawPalette.warmAmber
        case .golden: return PawPalette.terracotta
        case .codeRed: return PawPalette.codeRed
        }
    }
    #endif

    public func label(locale: String, species: PetSpecies = .dog) -> String {
        let isTR = locale.lowercased().hasPrefix("tr")
        if species == .cat {
            switch self {
            case .calm: return isTR ? "Kum Tertemiz" : "Litter Fresh"
            case .warmup: return isTR ? "Kontrol Zamanı" : "Check Soon"
            case .golden: return isTR ? "Kumu Tazele" : "Scoop Litter"
            case .codeRed: return isTR ? "KUMU TEMİZLE!" : "CLEAN LITTER!"
            }
        }
        switch self {
        case .calm: return isTR ? "Sakin Aralık" : "Calm Window"
        case .warmup: return isTR ? "Hazırlık" : "Warmup Zone"
        case .golden: return isTR ? "Altın Pencere" : "Golden Window"
        case .codeRed: return isTR ? "ACİL ÇIKIŞ!" : "CODE RED!"
        }
    }
}

public enum WidgetLandsharkStage: String, Codable, Hashable, Sendable {
    case angel
    case wiggly
    case nippy
    case fullLandshark = "full_landshark"

    public var emoji: String {
        switch self {
        case .angel: return "😇"
        case .wiggly: return "🐾"
        case .nippy: return "🐊"
        case .fullLandshark: return "🦈"
        }
    }

    public func emoji(for species: PetSpecies) -> String {
        if species == .cat {
            switch self {
            case .angel: return "😸"
            case .wiggly: return "🐾"
            case .nippy: return "⚡"
            case .fullLandshark: return "🌪️"
            }
        }
        return emoji
    }

    public func label(locale: String, species: PetSpecies = .dog) -> String {
        let isTR = locale.lowercased().hasPrefix("tr")
        if species == .cat {
            switch self {
            case .angel: return isTR ? "Huzurlu Mırlama" : "Purring Angel"
            case .wiggly: return isTR ? "Avcı Modu" : "Playful Stalker"
            case .nippy: return isTR ? "Enerji Patlaması" : "Zoomies Brewing"
            case .fullLandshark: return isTR ? "GECE KOŞTURMASI" : "FULL ZOOMIES"
            }
        }
        switch self {
        case .angel: return isTR ? "Tatlı Melek" : "Sweet Angel"
        case .wiggly: return isTR ? "Kıpır Kıpır" : "Wiggly Pup"
        case .nippy: return isTR ? "Dişleme Uyarısı" : "Nippy Warning"
        case .fullLandshark: return isTR ? "TAM KÖPEKBALIĞI" : "FULL LANDSHARK"
        }
    }
}

// MARK: - ActivityKit Live Activity Attributes (iOS Only)

#if canImport(ActivityKit) && os(iOS)
public struct PottyActivityAttributes: ActivityAttributes, Sendable {
    public struct ContentState: Codable, Hashable, Sendable {
        public var nextPeeAt: Date
        public var riskPercent: Int
        public var state: WidgetPottyState
        public var triggerLabel: String
        public var landsharkStage: WidgetLandsharkStage
        public var isSleeping: Bool
        public var claimedBy: String?
        public var cleanStreakDays: Int
        public var locale: String

        // Holistic Dog & Cat Companion + Live Walk Extensions
        public var species: PetSpecies
        public var vitalityScore: Int
        public var moodEmoji: String
        public var moodLabel: String
        public var walkMinutesToday: Int
        public var walkGoalMinutes: Int
        public var isWalkActive: Bool
        public var activeWalkStartedAt: Date?
        public var activeWalkDistanceKm: Double
        public var hydrationPercent: Int
        public var nutritionPercent: Int
        public var nextActionTitle: String

        public init(
            nextPeeAt: Date,
            riskPercent: Int,
            state: WidgetPottyState,
            triggerLabel: String,
            landsharkStage: WidgetLandsharkStage,
            isSleeping: Bool,
            claimedBy: String? = nil,
            cleanStreakDays: Int = 0,
            locale: String = "en",
            species: PetSpecies = .dog,
            vitalityScore: Int = 85,
            moodEmoji: String = "✨",
            moodLabel: String = "Thriving",
            walkMinutesToday: Int = 0,
            walkGoalMinutes: Int = 45,
            isWalkActive: Bool = false,
            activeWalkStartedAt: Date? = nil,
            activeWalkDistanceKm: Double = 0,
            hydrationPercent: Int = 70,
            nutritionPercent: Int = 75,
            nextActionTitle: String = ""
        ) {
            self.nextPeeAt = nextPeeAt
            self.riskPercent = riskPercent
            self.state = state
            self.triggerLabel = triggerLabel
            self.landsharkStage = landsharkStage
            self.isSleeping = isSleeping
            self.claimedBy = claimedBy
            self.cleanStreakDays = cleanStreakDays
            self.locale = locale
            self.species = species
            self.vitalityScore = max(0, min(100, vitalityScore))
            self.moodEmoji = moodEmoji
            self.moodLabel = moodLabel
            self.walkMinutesToday = max(0, walkMinutesToday)
            self.walkGoalMinutes = max(1, walkGoalMinutes)
            self.isWalkActive = isWalkActive
            self.activeWalkStartedAt = activeWalkStartedAt
            self.activeWalkDistanceKm = max(0, activeWalkDistanceKm)
            self.hydrationPercent = max(0, min(100, hydrationPercent))
            self.nutritionPercent = max(0, min(100, nutritionPercent))
            self.nextActionTitle = nextActionTitle
        }

        public var minutesRemaining: Int {
            max(0, Int(ceil(nextPeeAt.timeIntervalSinceNow / 60.0)))
        }

        public var walkProgress: Double {
            min(1.0, Double(walkMinutesToday) / Double(max(1, walkGoalMinutes)))
        }
    }

    public var puppyId: String
    public var puppyName: String
    public var puppyAvatar: String
    public var breedName: String
    public var species: PetSpecies

    public init(
        puppyId: String,
        puppyName: String,
        puppyAvatar: String,
        breedName: String,
        species: PetSpecies = .dog
    ) {
        self.puppyId = puppyId
        self.puppyName = puppyName
        self.puppyAvatar = puppyAvatar
        self.breedName = breedName
        self.species = species
    }
}
#endif

// MARK: - App Group Shared Snapshot & Quick-Log Queue

public struct PendingWidgetEvent: Codable, Identifiable, Sendable {
    public var id: String
    public var puppyId: String
    public var eventType: String
    public var timestamp: Date
    public var actorName: String?
    public var amountMl: Int?
    public var grams: Int?
    public var durationMinutes: Int?

    public init(
        id: String = UUID().uuidString,
        puppyId: String,
        eventType: String,
        timestamp: Date = Date(),
        actorName: String? = nil,
        amountMl: Int? = nil,
        grams: Int? = nil,
        durationMinutes: Int? = nil
    ) {
        self.id = id
        self.puppyId = puppyId
        self.eventType = eventType
        self.timestamp = timestamp
        self.actorName = actorName
        self.amountMl = amountMl
        self.grams = grams
        self.durationMinutes = durationMinutes
    }
}

public struct SharedWidgetSnapshot: Codable, Sendable {
    public var puppyId: String
    public var puppyName: String
    public var puppyAvatar: String
    public var breedName: String
    public var species: PetSpecies
    public var nextPeeAt: Date
    public var nextPoopAt: Date
    public var riskPercent: Int
    public var state: WidgetPottyState
    public var triggerLabel: String
    public var landsharkStage: WidgetLandsharkStage
    public var awakeMinutes: Int
    public var maxWakeWindowMinutes: Int
    public var isSleeping: Bool
    public var cleanStreakDays: Int
    public var carpetSavedUsd: Int
    public var carpetSavedTry: Int
    public var claimedBy: String?
    public var locale: String
    public var updatedAt: Date

    // Companion Stats & Activity Extensions
    public var vitalityScore: Int
    public var moodEmoji: String
    public var moodLabel: String
    public var bondLevel: Int
    public var walkMinutesToday: Int
    public var walkGoalMinutes: Int
    public var walkStreakDays: Int
    public var isWalkActive: Bool
    public var activeWalkStartedAt: Date?
    public var activeWalkDistanceKm: Double
    public var hydrationPercent: Int
    public var waterMlToday: Int
    public var waterGoalMl: Int
    public var nutritionPercent: Int
    public var kcalToday: Int
    public var kcalGoal: Int
    public var nextActionTitle: String
    public var nextVaccineTitle: String?
    public var nextVaccineDueDays: Int?

    public init(
        puppyId: String,
        puppyName: String,
        puppyAvatar: String,
        breedName: String,
        species: PetSpecies = .dog,
        nextPeeAt: Date,
        nextPoopAt: Date,
        riskPercent: Int,
        state: WidgetPottyState,
        triggerLabel: String,
        landsharkStage: WidgetLandsharkStage,
        awakeMinutes: Int,
        maxWakeWindowMinutes: Int,
        isSleeping: Bool,
        cleanStreakDays: Int,
        carpetSavedUsd: Int,
        carpetSavedTry: Int,
        claimedBy: String? = nil,
        locale: String = "en",
        updatedAt: Date = Date(),
        vitalityScore: Int = 84,
        moodEmoji: String = "✨",
        moodLabel: String = "Thriving",
        bondLevel: Int = 5,
        walkMinutesToday: Int = 25,
        walkGoalMinutes: Int = 45,
        walkStreakDays: Int = 4,
        isWalkActive: Bool = false,
        activeWalkStartedAt: Date? = nil,
        activeWalkDistanceKm: Double = 0,
        hydrationPercent: Int = 72,
        waterMlToday: Int = 300,
        waterGoalMl: Int = 420,
        nutritionPercent: Int = 78,
        kcalToday: Int = 520,
        kcalGoal: Int = 700,
        nextActionTitle: String = "20m walk left today",
        nextVaccineTitle: String? = nil,
        nextVaccineDueDays: Int? = nil
    ) {
        self.puppyId = puppyId
        self.puppyName = puppyName
        self.puppyAvatar = puppyAvatar
        self.breedName = breedName
        self.species = species
        self.nextPeeAt = nextPeeAt
        self.nextPoopAt = nextPoopAt
        self.riskPercent = riskPercent
        self.state = state
        self.triggerLabel = triggerLabel
        self.landsharkStage = landsharkStage
        self.awakeMinutes = awakeMinutes
        self.maxWakeWindowMinutes = maxWakeWindowMinutes
        self.isSleeping = isSleeping
        self.cleanStreakDays = cleanStreakDays
        self.carpetSavedUsd = carpetSavedUsd
        self.carpetSavedTry = carpetSavedTry
        self.claimedBy = claimedBy
        self.locale = locale
        self.updatedAt = updatedAt
        self.vitalityScore = max(0, min(100, vitalityScore))
        self.moodEmoji = moodEmoji
        self.moodLabel = moodLabel
        self.bondLevel = max(1, bondLevel)
        self.walkMinutesToday = max(0, walkMinutesToday)
        self.walkGoalMinutes = max(1, walkGoalMinutes)
        self.walkStreakDays = max(0, walkStreakDays)
        self.isWalkActive = isWalkActive
        self.activeWalkStartedAt = activeWalkStartedAt
        self.activeWalkDistanceKm = max(0, activeWalkDistanceKm)
        self.hydrationPercent = max(0, min(100, hydrationPercent))
        self.waterMlToday = max(0, waterMlToday)
        self.waterGoalMl = max(1, waterGoalMl)
        self.nutritionPercent = max(0, min(100, nutritionPercent))
        self.kcalToday = max(0, kcalToday)
        self.kcalGoal = max(1, kcalGoal)
        self.nextActionTitle = nextActionTitle
        self.nextVaccineTitle = nextVaccineTitle
        self.nextVaccineDueDays = nextVaccineDueDays
    }

    private enum CodingKeys: String, CodingKey {
        case puppyId, puppyName, puppyAvatar, breedName, species
        case nextPeeAt, nextPoopAt, riskPercent, state, triggerLabel
        case landsharkStage, awakeMinutes, maxWakeWindowMinutes, isSleeping
        case cleanStreakDays, carpetSavedUsd, carpetSavedTry, claimedBy, locale, updatedAt
        case vitalityScore, moodEmoji, moodLabel, bondLevel
        case walkMinutesToday, walkGoalMinutes, walkStreakDays
        case isWalkActive, activeWalkStartedAt, activeWalkDistanceKm
        case hydrationPercent, waterMlToday, waterGoalMl
        case nutritionPercent, kcalToday, kcalGoal, nextActionTitle
        case nextVaccineTitle, nextVaccineDueDays
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        puppyId = try c.decode(String.self, forKey: .puppyId)
        puppyName = try c.decode(String.self, forKey: .puppyName)
        puppyAvatar = try c.decode(String.self, forKey: .puppyAvatar)
        breedName = try c.decode(String.self, forKey: .breedName)
        species = try c.decodeIfPresent(PetSpecies.self, forKey: .species) ?? .dog
        nextPeeAt = try c.decode(Date.self, forKey: .nextPeeAt)
        nextPoopAt = try c.decode(Date.self, forKey: .nextPoopAt)
        riskPercent = try c.decode(Int.self, forKey: .riskPercent)
        state = try c.decode(WidgetPottyState.self, forKey: .state)
        triggerLabel = try c.decode(String.self, forKey: .triggerLabel)
        landsharkStage = try c.decode(WidgetLandsharkStage.self, forKey: .landsharkStage)
        awakeMinutes = try c.decode(Int.self, forKey: .awakeMinutes)
        maxWakeWindowMinutes = try c.decode(Int.self, forKey: .maxWakeWindowMinutes)
        isSleeping = try c.decode(Bool.self, forKey: .isSleeping)
        cleanStreakDays = try c.decode(Int.self, forKey: .cleanStreakDays)
        carpetSavedUsd = try c.decode(Int.self, forKey: .carpetSavedUsd)
        carpetSavedTry = try c.decode(Int.self, forKey: .carpetSavedTry)
        claimedBy = try c.decodeIfPresent(String.self, forKey: .claimedBy)
        locale = try c.decodeIfPresent(String.self, forKey: .locale) ?? "en"
        updatedAt = try c.decodeIfPresent(Date.self, forKey: .updatedAt) ?? Date()

        vitalityScore = try c.decodeIfPresent(Int.self, forKey: .vitalityScore) ?? 84
        moodEmoji = try c.decodeIfPresent(String.self, forKey: .moodEmoji) ?? "✨"
        moodLabel = try c.decodeIfPresent(String.self, forKey: .moodLabel) ?? "Thriving"
        bondLevel = try c.decodeIfPresent(Int.self, forKey: .bondLevel) ?? 5
        walkMinutesToday = try c.decodeIfPresent(Int.self, forKey: .walkMinutesToday) ?? 0
        walkGoalMinutes = try c.decodeIfPresent(Int.self, forKey: .walkGoalMinutes) ?? 45
        walkStreakDays = try c.decodeIfPresent(Int.self, forKey: .walkStreakDays) ?? 0
        isWalkActive = try c.decodeIfPresent(Bool.self, forKey: .isWalkActive) ?? false
        activeWalkStartedAt = try c.decodeIfPresent(Date.self, forKey: .activeWalkStartedAt)
        activeWalkDistanceKm = try c.decodeIfPresent(Double.self, forKey: .activeWalkDistanceKm) ?? 0
        hydrationPercent = try c.decodeIfPresent(Int.self, forKey: .hydrationPercent) ?? 70
        waterMlToday = try c.decodeIfPresent(Int.self, forKey: .waterMlToday) ?? 0
        waterGoalMl = try c.decodeIfPresent(Int.self, forKey: .waterGoalMl) ?? 420
        nutritionPercent = try c.decodeIfPresent(Int.self, forKey: .nutritionPercent) ?? 70
        kcalToday = try c.decodeIfPresent(Int.self, forKey: .kcalToday) ?? 0
        kcalGoal = try c.decodeIfPresent(Int.self, forKey: .kcalGoal) ?? 700
        nextActionTitle = try c.decodeIfPresent(String.self, forKey: .nextActionTitle) ?? ""
        nextVaccineTitle = try c.decodeIfPresent(String.self, forKey: .nextVaccineTitle)
        nextVaccineDueDays = try c.decodeIfPresent(Int.self, forKey: .nextVaccineDueDays)
    }

    public static var previewSample: SharedWidgetSnapshot {
        SharedWidgetSnapshot(
            puppyId: "demo-milo",
            puppyName: "Milo",
            puppyAvatar: "🐶",
            breedName: "Golden Retriever",
            species: .dog,
            nextPeeAt: Date().addingTimeInterval(24 * 60),
            nextPoopAt: Date().addingTimeInterval(95 * 60),
            riskPercent: 32,
            state: .calm,
            triggerLabel: "Drank water 12m ago",
            landsharkStage: .wiggly,
            awakeMinutes: 39,
            maxWakeWindowMinutes: 60,
            isSleeping: false,
            cleanStreakDays: 5,
            carpetSavedUsd: 270,
            carpetSavedTry: 9000,
            claimedBy: nil,
            locale: "en",
            updatedAt: Date(),
            vitalityScore: 86,
            moodEmoji: "✨",
            moodLabel: "Thriving",
            bondLevel: 7,
            walkMinutesToday: 30,
            walkGoalMinutes: 45,
            walkStreakDays: 6,
            isWalkActive: false,
            activeWalkStartedAt: nil,
            activeWalkDistanceKm: 0,
            hydrationPercent: 78,
            waterMlToday: 340,
            waterGoalMl: 440,
            nutritionPercent: 82,
            kcalToday: 620,
            kcalGoal: 760,
            nextActionTitle: "15m evening walk left!"
        )
    }

    public static var previewCatSample: SharedWidgetSnapshot {
        SharedWidgetSnapshot(
            puppyId: "demo-pamuk",
            puppyName: "Pamuk",
            puppyAvatar: "🐱",
            breedName: "Van Kedisi",
            species: .cat,
            nextPeeAt: Date().addingTimeInterval(180 * 60),
            nextPoopAt: Date().addingTimeInterval(360 * 60),
            riskPercent: 12,
            state: .calm,
            triggerLabel: "Kum tertemiz ✨",
            landsharkStage: .angel,
            awakeMinutes: 45,
            maxWakeWindowMinutes: 120,
            isSleeping: false,
            cleanStreakDays: 9,
            carpetSavedUsd: 0,
            carpetSavedTry: 0,
            claimedBy: nil,
            locale: "tr",
            updatedAt: Date(),
            vitalityScore: 91,
            moodEmoji: "😸",
            moodLabel: "Keyfi Yerinde",
            bondLevel: 9,
            walkMinutesToday: 20,
            walkGoalMinutes: 30,
            walkStreakDays: 8,
            isWalkActive: false,
            activeWalkStartedAt: nil,
            activeWalkDistanceKm: 0,
            hydrationPercent: 84,
            waterMlToday: 185,
            waterGoalMl: 220,
            nutritionPercent: 88,
            kcalToday: 210,
            kcalGoal: 240,
            nextActionTitle: "10 dk olta oyunu zamanı!"
        )
    }

    public var minutesUntilPee: Int {
        max(0, Int(ceil(nextPeeAt.timeIntervalSinceNow / 60.0)))
    }

    public var walkProgress: Double {
        min(1.0, Double(walkMinutesToday) / Double(max(1, walkGoalMinutes)))
    }

    #if canImport(ActivityKit) && os(iOS)
    public var activityContentState: PottyActivityAttributes.ContentState {
        PottyActivityAttributes.ContentState(
            nextPeeAt: nextPeeAt,
            riskPercent: riskPercent,
            state: state,
            triggerLabel: triggerLabel,
            landsharkStage: landsharkStage,
            isSleeping: isSleeping,
            claimedBy: claimedBy,
            cleanStreakDays: cleanStreakDays,
            locale: locale,
            species: species,
            vitalityScore: vitalityScore,
            moodEmoji: moodEmoji,
            moodLabel: moodLabel,
            walkMinutesToday: walkMinutesToday,
            walkGoalMinutes: walkGoalMinutes,
            isWalkActive: isWalkActive,
            activeWalkStartedAt: activeWalkStartedAt,
            activeWalkDistanceKm: activeWalkDistanceKm,
            hydrationPercent: hydrationPercent,
            nutritionPercent: nutritionPercent,
            nextActionTitle: nextActionTitle
        )
    }
    #endif
}

public final class SharedAppGroupStore: @unchecked Sendable {
    public static let appGroupIdentifier = "group.com.pawpulse.app"
    private static let snapshotKey = "pawpulse_widget_snapshot_v1"
    private static let pendingQueueKey = "pawpulse_pending_widget_events_v1"

    public static let shared = SharedAppGroupStore()

    private let lock = NSLock()
    private let defaults: UserDefaults

    private init() {
        self.defaults = UserDefaults(suiteName: Self.appGroupIdentifier) ?? .standard
    }

    private func makeEncoder() -> JSONEncoder {
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        return encoder
    }

    private func makeDecoder() -> JSONDecoder {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        return decoder
    }

    public func loadSnapshot() -> SharedWidgetSnapshot {
        lock.lock()
        defer { lock.unlock() }
        guard let data = defaults.data(forKey: Self.snapshotKey),
              let snapshot = try? makeDecoder().decode(SharedWidgetSnapshot.self, from: data) else {
            return .previewSample
        }
        return snapshot
    }

    public func saveSnapshot(_ snapshot: SharedWidgetSnapshot) {
        lock.lock()
        defer { lock.unlock() }
        if let data = try? makeEncoder().encode(snapshot) {
            defaults.set(data, forKey: Self.snapshotKey)
        }
    }

    public func enqueueEvent(_ event: PendingWidgetEvent) {
        lock.lock()
        defer { lock.unlock() }
        var existing = loadPendingEventsUnlocked()
        existing.append(event)
        if let data = try? makeEncoder().encode(existing) {
            defaults.set(data, forKey: Self.pendingQueueKey)
        }
    }

    public func consumePendingEvents() -> [PendingWidgetEvent] {
        lock.lock()
        defer { lock.unlock() }
        let events = loadPendingEventsUnlocked()
        defaults.removeObject(forKey: Self.pendingQueueKey)
        return events
    }

    private func loadPendingEventsUnlocked() -> [PendingWidgetEvent] {
        guard let data = defaults.data(forKey: Self.pendingQueueKey),
              let events = try? makeDecoder().decode([PendingWidgetEvent].self, from: data) else {
            return []
        }
        return events
    }
}
