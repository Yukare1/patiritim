import ActivityKit
import AppIntents
import Foundation
import WidgetKit

// MARK: - Interactive Widget & Dynamic Island Quick-Log Intents (iOS 17+)

@available(iOS 17.0, *)
public struct LogOutdoorPeeIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Log Outdoor Pee"
    public static var description = IntentDescription("Logs a successful outdoor pee and resets the SweetSpot potty timer immediately.")

    public init() {}

    public func perform() async throws -> some IntentResult & ProvidesDialog {
        var snapshot = PawPulseSharedStore.shared.loadSnapshot()
        let now = Date()
        let isTurkish = snapshot.locale.lowercased().hasPrefix("tr")

        // Reset immediate countdown conservatively until React Native recalculates full EMA curve on foreground.
        snapshot.nextPeeAt = now.addingTimeInterval(60 * 60)
        snapshot.riskPercent = 8
        snapshot.state = .calm
        snapshot.triggerLabel = isTurkish ? "Az önce dışarıda çiş yaptı 🎉" : "Outdoor pee logged 🎉"
        snapshot.claimedBy = nil
        snapshot.updatedAt = now

        PawPulseSharedStore.shared.saveSnapshot(snapshot)
        PawPulseSharedStore.shared.enqueueQuickLog(
            PendingQuickLogEvent(puppyId: snapshot.puppyId, type: "pee_outdoor", timestamp: now)
        )

        await PawPulseLiveActivityUpdater.syncAll(with: snapshot)
        WidgetCenter.shared.reloadAllTimelines()

        let dialog = isTurkish
            ? "\(snapshot.puppyName) için dışarıda çiş kaydedildi!"
            : "Logged outdoor pee for \(snapshot.puppyName)! SweetSpot timer reset."
        return .result(dialog: IntentDialog(stringLiteral: dialog))
    }
}

@available(iOS 17.0, *)
public struct LogOutdoorPoopIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Log Outdoor Poop"
    public static var description = IntentDescription("Logs an outdoor poop and updates the daily schedule.")

    public init() {}

    public func perform() async throws -> some IntentResult & ProvidesDialog {
        var snapshot = PawPulseSharedStore.shared.loadSnapshot()
        let now = Date()
        let isTurkish = snapshot.locale.lowercased().hasPrefix("tr")

        snapshot.nextPoopAt = now.addingTimeInterval(210 * 60)
        snapshot.triggerLabel = isTurkish ? "Az önce dışarıda kaka yaptı 🎉" : "Outdoor poop logged 🎉"
        snapshot.claimedBy = nil
        snapshot.updatedAt = now

        PawPulseSharedStore.shared.saveSnapshot(snapshot)
        PawPulseSharedStore.shared.enqueueQuickLog(
            PendingQuickLogEvent(puppyId: snapshot.puppyId, type: "poop_outdoor", timestamp: now)
        )

        await PawPulseLiveActivityUpdater.syncAll(with: snapshot)
        WidgetCenter.shared.reloadAllTimelines()

        let dialog = isTurkish
            ? "\(snapshot.puppyName) için dışarıda kaka kaydedildi!"
            : "Logged outdoor poop for \(snapshot.puppyName)!"
        return .result(dialog: IntentDialog(stringLiteral: dialog))
    }
}

@available(iOS 17.0, *)
public struct ClaimPottyWalkIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Claim Potty Walk"
    public static var description = IntentDescription("Notifies your household pack that you are taking the puppy outside right now.")

    @Parameter(title: "Family Member", default: "You")
    public var memberName: String

    public init() {
        self.memberName = "You"
    }

    public init(memberName: String) {
        self.memberName = memberName
    }

    public func perform() async throws -> some IntentResult & ProvidesDialog {
        var snapshot = PawPulseSharedStore.shared.loadSnapshot()
        let now = Date()
        let isTurkish = snapshot.locale.lowercased().hasPrefix("tr")

        snapshot.claimedBy = memberName
        snapshot.triggerLabel = isTurkish
            ? "\(memberName) dışarı çıkarıyor 🏃"
            : "\(memberName) has got this walk 🏃"
        snapshot.updatedAt = now

        PawPulseSharedStore.shared.saveSnapshot(snapshot)
        PawPulseSharedStore.shared.enqueueQuickLog(
            PendingQuickLogEvent(puppyId: snapshot.puppyId, type: "handoff_claim", timestamp: now, actorName: memberName)
        )

        await PawPulseLiveActivityUpdater.syncAll(with: snapshot)
        WidgetCenter.shared.reloadAllTimelines()

        let dialog = isTurkish
            ? "Harika! Aile ekibine bildirildi."
            : "Potty walk claimed! Household notified."
        return .result(dialog: IntentDialog(stringLiteral: dialog))
    }
}

@available(iOS 17.0, *)
public struct ToggleNapIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Toggle Puppy Nap"
    public static var description = IntentDescription("Starts or ends a crate nap. Ending a nap immediately triggers the 5-minute post-nap Golden Window.")

    public init() {}

    public func perform() async throws -> some IntentResult & ProvidesDialog {
        var snapshot = PawPulseSharedStore.shared.loadSnapshot()
        let now = Date()
        let isTurkish = snapshot.locale.lowercased().hasPrefix("tr")

        if snapshot.isSleeping {
            // Woke up from nap -> IMMEDIATE 5-minute Golden Window!
            snapshot.isSleeping = false
            snapshot.awakeMinutes = 0
            snapshot.landsharkStage = .angel
            snapshot.nextPeeAt = now.addingTimeInterval(5 * 60)
            snapshot.riskPercent = 88
            snapshot.state = .golden
            snapshot.triggerLabel = isTurkish ? "Uykudan uyandı — 5 dk Altın Pencere!" : "Just woke up — 5m Golden Window!"
            PawPulseSharedStore.shared.enqueueQuickLog(
                PendingQuickLogEvent(puppyId: snapshot.puppyId, type: "nap_end", timestamp: now)
            )
        } else {
            // Started nap -> stretch bladder window
            snapshot.isSleeping = true
            snapshot.landsharkStage = .angel
            snapshot.nextPeeAt = now.addingTimeInterval(90 * 60)
            snapshot.riskPercent = 12
            snapshot.state = .calm
            snapshot.triggerLabel = isTurkish ? "Şekerleme yapıyor 💤" : "Napping peacefully 💤"
            PawPulseSharedStore.shared.enqueueQuickLog(
                PendingQuickLogEvent(puppyId: snapshot.puppyId, type: "nap_start", timestamp: now)
            )
        }
        snapshot.updatedAt = now

        PawPulseSharedStore.shared.saveSnapshot(snapshot)
        await PawPulseLiveActivityUpdater.syncAll(with: snapshot)
        WidgetCenter.shared.reloadAllTimelines()

        let dialog = snapshot.isSleeping
            ? (isTurkish ? "Şekerleme başlatıldı." : "Nap started for \(snapshot.puppyName).")
            : (isTurkish ? "Uyandı! 5 dk içinde dışarı çıkarın." : "\(snapshot.puppyName) woke up! 5-minute potty window active.")
        return .result(dialog: IntentDialog(stringLiteral: dialog))
    }
}

// MARK: - Live Activity Sync Helper

@available(iOS 17.0, *)
public enum PawPulseLiveActivityUpdater {
    public static func syncAll(with snapshot: PawPulseWidgetSnapshot) async {
        let updatedContent = ActivityContent(
            state: snapshot.activityContentState,
            staleDate: snapshot.nextPeeAt.addingTimeInterval(15 * 60)
        )
        for activity in Activity<PawPulseActivityAttributes>.activities {
            await activity.update(updatedContent)
        }
    }
}

// MARK: - Siri & Shortcuts Provider

@available(iOS 17.0, *)
public struct PawPulseAppShortcuts: AppShortcutsProvider {
    public static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: LogOutdoorPeeIntent(),
            phrases: [
                "Log outdoor pee in \(.applicationName)",
                "Log potty in \(.applicationName)",
                "My puppy peed outside in \(.applicationName)"
            ],
            shortTitle: "Log Outdoor Pee",
            systemImageName: "pawprint.fill"
        )
        AppShortcut(
            intent: ToggleNapIntent(),
            phrases: [
                "Toggle puppy nap in \(.applicationName)",
                "Puppy woke up in \(.applicationName)"
            ],
            shortTitle: "Toggle Nap",
            systemImageName: "moon.zzz.fill"
        )
    }
}
