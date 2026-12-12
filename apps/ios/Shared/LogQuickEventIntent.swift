#if os(iOS)
#if canImport(ActivityKit)
import ActivityKit
#endif
import AppIntents
import Foundation
import WidgetKit

// MARK: - Interactive Widget, Siri Shortcuts & Live Activity Quick-Log Intents (iOS 17+)

public enum QuickEventKind: String, AppEnum, Sendable {
    case peeOutdoor = "pee_outdoor"
    case poopOutdoor = "poop_outdoor"
    case litterClean = "litter_clean"
    case meal = "meal"
    case water = "water"
    case treat = "treat"
    case walkQuick = "walk_end"
    case playSession = "play_session"
    case toggleWalk = "toggle_walk"
    case toggleNap = "toggle_nap"
    case claimHandoff = "handoff_claim"

    public static let typeDisplayRepresentation = TypeDisplayRepresentation(name: "Quick Event")

    public static let caseDisplayRepresentations: [QuickEventKind: DisplayRepresentation] = [
        .peeOutdoor: DisplayRepresentation(title: "Potty / Litter Pee"),
        .poopOutdoor: DisplayRepresentation(title: "Potty / Litter Poop"),
        .litterClean: DisplayRepresentation(title: "Scoop Litter Box"),
        .meal: DisplayRepresentation(title: "Log Meal"),
        .water: DisplayRepresentation(title: "Log Water"),
        .treat: DisplayRepresentation(title: "Log Treat"),
        .walkQuick: DisplayRepresentation(title: "Log 15m Walk"),
        .playSession: DisplayRepresentation(title: "Log 15m Play"),
        .toggleWalk: DisplayRepresentation(title: "Start / Finish Walk"),
        .toggleNap: DisplayRepresentation(title: "Toggle Nap"),
        .claimHandoff: DisplayRepresentation(title: "Claim Care Turn")
    ]
}

public struct LogQuickEventIntent: LiveActivityIntent {
    public static let title: LocalizedStringResource = "Log PawPulse Companion Event"
    public static let description = IntentDescription("Logs a walk, play session, meal, water, potty/litter, or nap event and refreshes live companion stats.")

    @Parameter(title: "Event Type")
    public var kind: QuickEventKind

    @Parameter(title: "Family Member", default: "You")
    public var actorName: String

    public init() {
        self.kind = .peeOutdoor
        self.actorName = "You"
    }

    public init(kind: QuickEventKind, actorName: String = "You") {
        self.kind = kind
        self.actorName = actorName
    }

    public func perform() async throws -> some IntentResult & ProvidesDialog {
        var snapshot = SharedAppGroupStore.shared.loadSnapshot()
        let now = Date()
        let isTR = snapshot.locale.lowercased().hasPrefix("tr")
        let isCat = snapshot.species == .cat
        let dialog: String

        switch kind {
        case .peeOutdoor:
            snapshot.nextPeeAt = now.addingTimeInterval((isCat ? 210 : 65) * 60)
            snapshot.riskPercent = 10
            snapshot.state = .calm
            snapshot.triggerLabel = isCat
                ? (isTR ? "Kum ziyareti kaydedildi 🐾" : "Litter visit logged 🐾")
                : (isTR ? "Dışarıda çiş kaydedildi 🎉" : "Outdoor pee logged 🎉")
            snapshot.claimedBy = nil
            if !isCat {
                snapshot.carpetSavedUsd += 45
                snapshot.carpetSavedTry += 1500
            }
            snapshot.vitalityScore = min(100, snapshot.vitalityScore + 4)
            SharedAppGroupStore.shared.enqueueEvent(
                PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: "pee_outdoor", timestamp: now, actorName: actorName)
            )
            dialog = isTR
                ? "\(snapshot.puppyName) için tuvalet kaydedildi!"
                : "Logged potty for \(snapshot.puppyName)!"

        case .poopOutdoor:
            snapshot.nextPoopAt = now.addingTimeInterval((isCat ? 480 : 220) * 60)
            snapshot.triggerLabel = isCat
                ? (isTR ? "Kum kaka kaydı eklendi 🐾" : "Litter poop logged 🐾")
                : (isTR ? "Dışarıda kaka kaydedildi 🎉" : "Outdoor poop logged 🎉")
            snapshot.claimedBy = nil
            if !isCat {
                snapshot.carpetSavedUsd += 45
                snapshot.carpetSavedTry += 1500
            }
            SharedAppGroupStore.shared.enqueueEvent(
                PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: "poop_outdoor", timestamp: now, actorName: actorName)
            )
            dialog = isTR
                ? "\(snapshot.puppyName) için kaka kaydedildi!"
                : "Logged poop for \(snapshot.puppyName)!"

        case .litterClean:
            snapshot.riskPercent = 5
            snapshot.state = .calm
            snapshot.triggerLabel = isTR ? "Kum kabı tertemiz ✨" : "Litter box sparkling fresh ✨"
            snapshot.vitalityScore = min(100, snapshot.vitalityScore + 6)
            SharedAppGroupStore.shared.enqueueEvent(
                PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: "litter_clean", timestamp: now, actorName: actorName)
            )
            dialog = isTR
                ? "\(snapshot.puppyName) için kum kabı temizliği kaydedildi!"
                : "Litter box scoop logged for \(snapshot.puppyName)!"

        case .meal:
            let mealGrams = isCat ? 45 : 110
            let mealKcal = isCat ? 160 : 380
            snapshot.kcalToday += mealKcal
            snapshot.nutritionPercent = min(100, Int((Double(snapshot.kcalToday) / Double(max(1, snapshot.kcalGoal)) * 100.0).rounded()))
            snapshot.vitalityScore = min(100, snapshot.vitalityScore + 5)
            snapshot.triggerLabel = isTR ? "Öğün kaydedildi 🍽️" : "Meal logged 🍽️"
            SharedAppGroupStore.shared.enqueueEvent(
                PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: "meal", timestamp: now, actorName: actorName, grams: mealGrams)
            )
            dialog = isTR
                ? "\(snapshot.puppyName) için öğün kaydedildi!"
                : "Meal logged for \(snapshot.puppyName)!"

        case .water:
            let serving = isCat ? 50 : 100
            snapshot.waterMlToday += serving
            snapshot.hydrationPercent = min(100, Int((Double(snapshot.waterMlToday) / Double(max(1, snapshot.waterGoalMl)) * 100.0).rounded()))
            snapshot.vitalityScore = min(100, snapshot.vitalityScore + 4)
            if !isCat {
                let waterTarget = now.addingTimeInterval(15 * 60)
                if waterTarget < snapshot.nextPeeAt {
                    snapshot.nextPeeAt = waterTarget
                }
                snapshot.riskPercent = max(snapshot.riskPercent, 64)
                snapshot.state = snapshot.minutesUntilPee <= 10 ? .golden : .warmup
                snapshot.triggerLabel = isTR ? "Su içti (+\(serving) ml)" : "Drank water (+\(serving) ml)"
            } else {
                snapshot.triggerLabel = isTR ? "+\(serving) ml su eklendi 💧" : "+\(serving) ml hydration logged 💧"
            }
            SharedAppGroupStore.shared.enqueueEvent(
                PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: "water", timestamp: now, actorName: actorName, amountMl: serving)
            )
            dialog = isTR
                ? "\(snapshot.puppyName) için +\(serving) ml su kaydedildi."
                : "Logged +\(serving) ml water for \(snapshot.puppyName)."

        case .treat:
            snapshot.kcalToday += 20
            snapshot.triggerLabel = isTR ? "Ödül maması verildi 🦴" : "Treat logged 🦴"
            SharedAppGroupStore.shared.enqueueEvent(
                PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: "treat", timestamp: now, actorName: actorName)
            )
            dialog = isTR
                ? "\(snapshot.puppyName) için ödül kaydedildi!"
                : "Treat logged for \(snapshot.puppyName)!"

        case .walkQuick:
            let mins = 15
            snapshot.walkMinutesToday += mins
            snapshot.vitalityScore = min(100, snapshot.vitalityScore + 8)
            snapshot.triggerLabel = isTR ? "+\(mins) dk yürüyüş tamamlandı 🦮" : "+\(mins)m walk logged 🦮"
            SharedAppGroupStore.shared.enqueueEvent(
                PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: "walk_end", timestamp: now, actorName: actorName, durationMinutes: mins)
            )
            dialog = isTR
                ? "\(snapshot.puppyName) için \(mins) dk yürüyüş kaydedildi!"
                : "Logged \(mins)m walk for \(snapshot.puppyName)!"

        case .playSession:
            let mins = 15
            snapshot.walkMinutesToday += mins
            snapshot.vitalityScore = min(100, snapshot.vitalityScore + 8)
            snapshot.triggerLabel = isTR ? "+\(mins) dk oyun seansı 🧶" : "+\(mins)m play session 🧶"
            SharedAppGroupStore.shared.enqueueEvent(
                PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: "play_session", timestamp: now, actorName: actorName, durationMinutes: mins)
            )
            dialog = isTR
                ? "\(snapshot.puppyName) için \(mins) dk oyun kaydedildi!"
                : "Logged \(mins)m play session for \(snapshot.puppyName)!"

        case .toggleWalk:
            if snapshot.isWalkActive {
                let elapsedMins = max(1, Int((now.timeIntervalSince(snapshot.activeWalkStartedAt ?? now) / 60.0).rounded()))
                snapshot.isWalkActive = false
                snapshot.activeWalkStartedAt = nil
                snapshot.walkMinutesToday += elapsedMins
                snapshot.vitalityScore = min(100, snapshot.vitalityScore + 8)
                let evType = isCat ? "play_session" : "walk_end"
                snapshot.triggerLabel = isCat
                    ? (isTR ? "\(elapsedMins) dk oyun bitti! 🎉" : "\(elapsedMins)m play complete! 🎉")
                    : (isTR ? "\(elapsedMins) dk yürüyüş bitti! 🎉" : "\(elapsedMins)m walk complete! 🎉")
                SharedAppGroupStore.shared.enqueueEvent(
                    PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: evType, timestamp: now, actorName: actorName, durationMinutes: elapsedMins)
                )
                dialog = isTR
                    ? "\(snapshot.puppyName) için \(elapsedMins) dk seans tamamlandı!"
                    : "Finished \(elapsedMins)m session for \(snapshot.puppyName)!"
            } else {
                snapshot.isWalkActive = true
                snapshot.activeWalkStartedAt = now
                snapshot.activeWalkDistanceKm = 0
                snapshot.triggerLabel = isCat
                    ? (isTR ? "Canlı oyun seansı aktif 🧶" : "Live play session active 🧶")
                    : (isTR ? "Canlı yürüyüş aktif 🦮" : "Live walk active 🦮")
                SharedAppGroupStore.shared.enqueueEvent(
                    PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: "walk_start", timestamp: now, actorName: actorName)
                )
                dialog = isTR
                    ? "\(snapshot.puppyName) için canlı seans başlatıldı!"
                    : "Started live session for \(snapshot.puppyName)!"
            }

        case .toggleNap:
            if snapshot.isSleeping {
                snapshot.isSleeping = false
                snapshot.awakeMinutes = 0
                snapshot.landsharkStage = .angel
                if !isCat {
                    snapshot.nextPeeAt = now.addingTimeInterval(5 * 60)
                    snapshot.riskPercent = 86
                    snapshot.state = .golden
                    snapshot.triggerLabel = isTR ? "Uykudan uyandı — 5 dk Altın Pencere!" : "Woke from nap — 5m Golden Window!"
                } else {
                    snapshot.triggerLabel = isTR ? "Şekerlemeden uyandı 😸" : "Woke refreshed from catnap 😸"
                }
                SharedAppGroupStore.shared.enqueueEvent(
                    PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: "nap_end", timestamp: now, actorName: actorName)
                )
                dialog = isTR
                    ? "\(snapshot.puppyName) uyandı!"
                    : "\(snapshot.puppyName) woke up!"
            } else {
                snapshot.isSleeping = true
                snapshot.landsharkStage = .angel
                snapshot.nextPeeAt = now.addingTimeInterval(110 * 60)
                snapshot.riskPercent = 12
                snapshot.state = .calm
                snapshot.triggerLabel = isTR ? "Mışıl mışıl uyuyor 💤" : "Sleeping soundly 💤"
                SharedAppGroupStore.shared.enqueueEvent(
                    PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: "nap_start", timestamp: now, actorName: actorName)
                )
                dialog = isTR
                    ? "\(snapshot.puppyName) için uyku başlatıldı."
                    : "Nap started for \(snapshot.puppyName)."
            }

        case .claimHandoff:
            snapshot.claimedBy = actorName
            snapshot.triggerLabel = isTR
                ? "\(actorName) ilgileniyor 🏃"
                : "\(actorName) has got this turn 🏃"
            SharedAppGroupStore.shared.enqueueEvent(
                PendingWidgetEvent(puppyId: snapshot.puppyId, eventType: "handoff_claim", timestamp: now, actorName: actorName)
            )
            dialog = isTR
                ? "Harika! Aile ekibine bildirildi."
                : "Care turn claimed! Household pack updated."
        }

        snapshot.updatedAt = now
        SharedAppGroupStore.shared.saveSnapshot(snapshot)
        await LiveActivitySyncHelper.updateAll(with: snapshot)
        WidgetCenter.shared.reloadAllTimelines()

        return .result(dialog: IntentDialog(stringLiteral: dialog))
    }
}

public enum LiveActivitySyncHelper {
    public static func updateAll(with snapshot: SharedWidgetSnapshot) async {
        #if canImport(ActivityKit)
        let updatedContent = ActivityContent(
            state: snapshot.activityContentState,
            staleDate: snapshot.nextPeeAt.addingTimeInterval(20 * 60)
        )
        for activity in Activity<PottyActivityAttributes>.activities {
            await activity.update(updatedContent)
        }
        #endif
    }
}
#endif
