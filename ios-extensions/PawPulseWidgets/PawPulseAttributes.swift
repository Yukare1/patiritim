import ActivityKit
import Foundation
import SwiftUI

// MARK: - Editorial Warm Palette (matches apps/mobile theme)

public enum PawPulsePalette {
    public static let oatmeal = Color(red: 0.980, green: 0.965, blue: 0.941)       // #FAF6F0
    public static let forestPine = Color(red: 0.118, green: 0.227, blue: 0.184)    // #1E3A2F
    public static let terracotta = Color(red: 0.878, green: 0.353, blue: 0.247)    // #E05A3F
    public static let warmAmber = Color(red: 0.949, green: 0.663, blue: 0.231)     // #F2A93B
    public static let softSage = Color(red: 0.863, green: 0.906, blue: 0.875)      // #DCE7DF
    public static let charcoal = Color(red: 0.106, green: 0.122, blue: 0.114)      // #1B1F1D
    public static let calmGreen = Color(red: 0.184, green: 0.490, blue: 0.341)     // #2F7D57
    public static let codeRed = Color(red: 0.788, green: 0.204, blue: 0.169)       // #C9342B
}

// MARK: - Domain Enums

public enum PottyUrgencyState: String, Codable, Hashable {
    case calm
    case warmup
    case golden
    case codeRed = "code_red"

    public var tintColor: Color {
        switch self {
        case .calm: return PawPulsePalette.calmGreen
        case .warmup: return PawPulsePalette.warmAmber
        case .golden: return PawPulsePalette.terracotta
        case .codeRed: return PawPulsePalette.codeRed
        }
    }

    public func label(locale: String) -> String {
        let isTurkish = locale.lowercased().hasPrefix("tr")
        switch self {
        case .calm: return isTurkish ? "Rahat" : "Calm"
        case .warmup: return isTurkish ? "Hazırlan" : "Warming Up"
        case .golden: return isTurkish ? "Altın Pencere" : "Golden Window"
        case .codeRed: return isTurkish ? "Acil Çıkış!" : "Code Red!"
        }
    }
}

public enum LandsharkStage: String, Codable, Hashable {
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

    public func label(locale: String) -> String {
        let isTurkish = locale.lowercased().hasPrefix("tr")
        switch self {
        case .angel: return isTurkish ? "Melek Modu" : "Angel"
        case .wiggly: return isTurkish ? "Kıpır Kıpır" : "Wiggly"
        case .nippy: return isTurkish ? "Dişleme Başladı" : "Nippy"
        case .fullLandshark: return isTurkish ? "TAM KÖPEKBALIĞI" : "FULL LANDSHARK"
        }
    }
}

// MARK: - ActivityKit Live Activity Attributes

public struct PawPulseActivityAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        public var nextPeeAt: Date
        public var riskPercent: Int
        public var state: PottyUrgencyState
        public var triggerLabel: String
        public var landsharkStage: LandsharkStage
        public var isSleeping: Bool
        public var claimedBy: String?
        public var cleanStreakDays: Int
        public var locale: String

        public init(
            nextPeeAt: Date,
            riskPercent: Int,
            state: PottyUrgencyState,
            triggerLabel: String,
            landsharkStage: LandsharkStage,
            isSleeping: Bool,
            claimedBy: String? = nil,
            cleanStreakDays: Int = 0,
            locale: String = "en"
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
        }

        public var minutesRemaining: Int {
            max(0, Int(ceil(nextPeeAt.timeIntervalSinceNow / 60.0)))
        }
    }

    public var puppyId: String
    public var puppyName: String
    public var puppyAvatar: String
    public var breedName: String

    public init(puppyId: String, puppyName: String, puppyAvatar: String, breedName: String) {
        self.puppyId = puppyId
        self.puppyName = puppyName
        self.puppyAvatar = puppyAvatar
        self.breedName = breedName
    }
}

// MARK: - Shared App Group Snapshot & Quick-Log Bridge

public struct PendingQuickLogEvent: Codable, Identifiable {
    public var id: String
    public var puppyId: String
    public var type: String // "pee_outdoor", "poop_outdoor", "nap_start", "nap_end", "handoff_claim"
    public var timestamp: Date
    public var actorName: String?

    public init(id: String = UUID().uuidString, puppyId: String, type: String, timestamp: Date = Date(), actorName: String? = nil) {
        self.id = id
        self.puppyId = puppyId
        self.type = type
        self.timestamp = timestamp
        self.actorName = actorName
    }
}

public struct PawPulseWidgetSnapshot: Codable {
    public var puppyId: String
    public var puppyName: String
    public var puppyAvatar: String
    public var breedName: String
    public var nextPeeAt: Date
    public var nextPoopAt: Date
    public var riskPercent: Int
    public var state: PottyUrgencyState
    public var triggerLabel: String
    public var landsharkStage: LandsharkStage
    public var awakeMinutes: Int
    public var maxWakeWindowMinutes: Int
    public var isSleeping: Bool
    public var cleanStreakDays: Int
    public var carpetSavedUsd: Int
    public var claimedBy: String?
    public var locale: String
    public var updatedAt: Date

    public static var previewSample: PawPulseWidgetSnapshot {
        PawPulseWidgetSnapshot(
            puppyId: "demo-puppy",
            puppyName: "Milo",
            puppyAvatar: "🐶",
            breedName: "Golden Retriever",
            nextPeeAt: Date().addingTimeInterval(11 * 60),
            nextPoopAt: Date().addingTimeInterval(42 * 60),
            riskPercent: 76,
            state: .golden,
            triggerLabel: "Drank water 12m ago",
            landsharkStage: .wiggly,
            awakeMinutes: 38,
            maxWakeWindowMinutes: 60,
            isSleeping: false,
            cleanStreakDays: 6,
            carpetSavedUsd: 270,
            claimedBy: nil,
            locale: "en",
            updatedAt: Date()
        )
    }

    public var minutesUntilPee: Int {
        max(0, Int(ceil(nextPeeAt.timeIntervalSinceNow / 60.0)))
    }

    public var activityContentState: PawPulseActivityAttributes.ContentState {
        PawPulseActivityAttributes.ContentState(
            nextPeeAt: nextPeeAt,
            riskPercent: riskPercent,
            state: state,
            triggerLabel: triggerLabel,
            landsharkStage: landsharkStage,
            isSleeping: isSleeping,
            claimedBy: claimedBy,
            cleanStreakDays: cleanStreakDays,
            locale: locale
        )
    }
}

public final class PawPulseSharedStore {
    public static let appGroupIdentifier = "group.com.pawpulse.app"
    private static let snapshotKey = "pawpulse_widget_snapshot_v1"
    private static let pendingQueueKey = "pawpulse_pending_quick_logs_v1"

    public static let shared = PawPulseSharedStore()

    private let defaults: UserDefaults
    private let decoder: JSONDecoder
    private let encoder: JSONEncoder

    private init() {
        self.defaults = UserDefaults(suiteName: Self.appGroupIdentifier) ?? .standard
        self.decoder = JSONDecoder()
        self.decoder.dateDecodingStrategy = .iso8601
        self.encoder = JSONEncoder()
        self.encoder.dateEncodingStrategy = .iso8601
    }

    public func loadSnapshot() -> PawPulseWidgetSnapshot {
        guard let data = defaults.data(forKey: Self.snapshotKey),
              let snapshot = try? decoder.decode(PawPulseWidgetSnapshot.self, from: data) else {
            return .previewSample
        }
        return snapshot
    }

    public func saveSnapshot(_ snapshot: PawPulseWidgetSnapshot) {
        if let data = try? encoder.encode(snapshot) {
            defaults.set(data, forKey: Self.snapshotKey)
        }
    }

    public func enqueueQuickLog(_ event: PendingQuickLogEvent) {
        var existing = loadPendingQuickLogs()
        existing.append(event)
        if let data = try? encoder.encode(existing) {
            defaults.set(data, forKey: Self.pendingQueueKey)
        }
    }

    public func loadPendingQuickLogs() -> [PendingQuickLogEvent] {
        guard let data = defaults.data(forKey: Self.pendingQueueKey),
              let events = try? decoder.decode([PendingQuickLogEvent].self, from: data) else {
            return []
        }
        return events
    }

    public func clearPendingQuickLogs() {
        defaults.removeObject(forKey: Self.pendingQueueKey)
    }
}
