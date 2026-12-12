import Foundation
import Observation
import WatchConnectivity
import WatchKit
import WidgetKit

// MARK: - Watch App Group Cache (Shared between PawPulseWatch & Watch Complications)

public enum WatchSnapshotCache {
    public static let appGroupIdentifier = "group.com.pawpulse.app"
    private static let snapshotKey = "pawpulse_watch_cached_snapshot_v1"

    private static var defaults: UserDefaults {
        UserDefaults(suiteName: appGroupIdentifier) ?? .standard
    }

    public static func load() -> WatchPetSnapshot? {
        guard let data = defaults.data(forKey: snapshotKey) else { return nil }
        return try? WatchTransferCodec.decoder.decode(WatchPetSnapshot.self, from: data)
    }

    public static func save(_ snapshot: WatchPetSnapshot) {
        if let data = try? WatchTransferCodec.encoder.encode(snapshot) {
            defaults.set(data, forKey: snapshotKey)
        }
    }
}

// MARK: - Bidirectional WatchConnectivity & Standalone Session Manager (watchOS)

@Observable
@MainActor
public final class WatchSessionManager: NSObject {
    public static let shared = WatchSessionManager()

    public var snapshot: WatchPetSnapshot
    public var hasSyncedWithPhone: Bool = false
    public var isPhoneReachable: Bool = false
    public var lastSyncedAt: Date? = nil
    public var toastMessage: String? = nil

    // Local active Walk / Play timer state (works standalone AND syncs with iPhone)
    public var activeSession: WatchWalkSessionSummary? = nil
    public var accumulatedPausedSeconds: TimeInterval = 0
    public var pauseStartedAt: Date? = nil
    public var lastCompletedBanner: String? = nil

    private var session: WCSession?
    private var toastTask: Task<Void, Never>?
    private var completionBannerTask: Task<Void, Never>?

    private override init() {
        if let cached = WatchSnapshotCache.load() {
            self.snapshot = cached
            self.hasSyncedWithPhone = true
            self.lastSyncedAt = cached.updatedAt
            self.activeSession = cached.activeWalk
        } else {
            self.snapshot = .previewDog
        }
        super.init()
        activate()
    }

    // MARK: - Connectivity Lifecycle

    public func activate() {
        guard WCSession.isSupported() else { return }
        let wc = WCSession.default
        wc.delegate = self
        wc.activate()
        self.session = wc
        self.isPhoneReachable = wc.isReachable

        if let incoming = WatchPetSnapshot.fromApplicationContext(wc.receivedApplicationContext) {
            applyIncomingSnapshot(incoming)
        }
    }

    public func requestSync() {
        WKInterfaceDevice.current().play(.click)
        sendCommand(WatchQuickCommand(petId: snapshot.petId, command: .requestSync))
        let isTR = snapshot.isTurkish
        showToast(isTR ? "iPhone ile eşitleniyor…" : "Syncing with iPhone…")
    }

    public func selectPet(_ pet: WatchPetSummary) {
        WKInterfaceDevice.current().play(.click)
        snapshot.petId = pet.id
        snapshot.petName = pet.name
        snapshot.species = pet.species
        snapshot.avatarEmoji = pet.avatarEmoji
        snapshot.breedName = pet.breedName
        snapshot.vitalityScore = pet.vitalityScore
        persistAndReloadComplications()

        sendCommand(WatchQuickCommand(petId: pet.id, command: .selectPet))
        let isTR = snapshot.isTurkish
        showToast(isTR ? "\(pet.avatarEmoji) \(pet.name) seçildi" : "Switched to \(pet.avatarEmoji) \(pet.name)")
    }

    // MARK: - Quick Wrist Logging (Optimistic + WatchConnectivity + Offline Fallback)

    public func performQuickLog(_ type: WatchQuickCommandType) {
        let isTR = snapshot.isTurkish
        let isCat = snapshot.species == .cat
        let now = Date()

        var amountMl: Int? = nil
        var grams: Int? = nil
        var kcal: Int? = nil
        var toastText = ""

        switch type {
        case .logPee:
            snapshot.nextPeeAt = now.addingTimeInterval((isCat ? 210 : 65) * 60)
            snapshot.pottyRiskPercent = 10
            snapshot.pottyStateRaw = "calm"
            bumpStat(.pottyOrLitter, toAtLeast: 90, detail: isCat ? (isTR ? "Yeni ziyaret" : "Visited") : (isTR ? "65 dk kaldı" : "65m left"))
            bumpVitality(by: 4)
            toastText = isCat
                ? (isTR ? "🐾 Kum ziyareti eklendi" : "🐾 Litter visit logged")
                : (isTR ? "💧 Dışarıda çiş kaydedildi" : "💧 Outdoor pee logged")

        case .logPoop:
            bumpStat(.pottyOrLitter, toAtLeast: 88, detail: isTR ? "Kaydedildi" : "Logged")
            bumpVitality(by: 4)
            toastText = isCat
                ? (isTR ? "🐾 Kum kaka eklendi" : "🐾 Litter poop logged")
                : (isTR ? "💩 Dışarıda kaka eklendi" : "💩 Outdoor poop logged")

        case .logLitterClean:
            snapshot.pottyRiskPercent = 5
            snapshot.pottyStateRaw = "calm"
            bumpStat(.pottyOrLitter, toAtLeast: 100, detail: isTR ? "Tertemiz" : "Sparkling")
            bumpVitality(by: 6)
            toastText = isTR ? "✨ Kum kabı temizlendi!" : "✨ Litter box scooped!"

        case .logMeal:
            grams = isCat ? 45 : 110
            kcal = isCat ? 160 : 380
            snapshot.mealsToday += 1
            snapshot.kcalToday += kcal ?? 0
            let pct = min(100, Int((Double(snapshot.kcalToday) / Double(max(1, snapshot.kcalGoal)) * 100).rounded()))
            bumpStat(.nutrition, toAtLeast: pct, detail: "\(snapshot.kcalToday) kcal")
            bumpVitality(by: 5)
            toastText = isTR ? "🍽️ Öğün kaydedildi!" : "🍽️ Meal logged!"

        case .logWater:
            amountMl = isCat ? 50 : 100
            snapshot.waterMlToday += amountMl ?? 0
            let pct = min(100, Int((Double(snapshot.waterMlToday) / Double(max(1, snapshot.waterGoalMl)) * 100).rounded()))
            bumpStat(.hydration, toAtLeast: pct, detail: "\(snapshot.waterMlToday) ml")
            bumpVitality(by: 4)
            toastText = isTR ? "💧 +\(amountMl ?? 50) ml su eklendi" : "💧 +\(amountMl ?? 50) ml water logged"

        case .logTreat:
            kcal = isCat ? 15 : 25
            grams = isCat ? 5 : 10
            snapshot.kcalToday += kcal ?? 0
            bumpVitality(by: 2)
            toastText = isTR ? "🦴 Ödül verildi!" : "🦴 Treat logged!"

        case .toggleNap:
            snapshot.isSleeping.toggle()
            if snapshot.isSleeping {
                bumpStat(.rest, toAtLeast: 92, detail: isTR ? "Uyuyor 💤" : "Napping 💤")
                toastText = isTR ? "💤 Uyku başlatıldı" : "💤 Nap started"
            } else {
                if !isCat {
                    snapshot.nextPeeAt = now.addingTimeInterval(5 * 60)
                    snapshot.pottyRiskPercent = 85
                    snapshot.pottyStateRaw = "golden"
                }
                bumpStat(.rest, toAtLeast: 88, detail: isTR ? "Dinlenmiş" : "Refreshed")
                toastText = isTR ? "☀️ Uyandı!" : "☀️ Woke up!"
            }

        default:
            return
        }

        snapshot.updatedAt = now
        persistAndReloadComplications()

        WKInterfaceDevice.current().play(.success)
        let cmd = WatchQuickCommand(
            petId: snapshot.petId,
            command: type,
            timestamp: now,
            actorName: "Apple Watch",
            amountMl: amountMl,
            grams: grams,
            kcal: kcal
        )
        sendCommand(cmd)
        showToast(toastText)
    }

    // MARK: - Live Walk / Play Session Tracker

    public var isWalkActive: Bool {
        activeSession?.isActive == true
    }

    public var isWalkPaused: Bool {
        activeSession?.isPaused == true
    }

    public func liveElapsedSeconds(at now: Date = Date()) -> Int {
        guard let session = activeSession else { return 0 }
        let pausedExtra: TimeInterval
        if session.isPaused, let pauseStart = pauseStartedAt {
            pausedExtra = max(0, now.timeIntervalSince(pauseStart))
        } else {
            pausedExtra = 0
        }
        let elapsed = now.timeIntervalSince(session.startedAt) - accumulatedPausedSeconds - pausedExtra
        return max(session.durationSeconds, Int(max(0, elapsed)))
    }

    public func liveEstimatedSteps(at now: Date = Date()) -> Int {
        guard let session = activeSession, session.species == .dog else { return 0 }
        let seconds = liveElapsedSeconds(at: now)
        // Average brisk dog-walk cadence: ~96 steps/min (~1.6 steps/sec)
        return max(session.estimatedSteps, Int((Double(seconds) * 1.6).rounded()))
    }

    public func liveEstimatedDistanceKm(at now: Date = Date()) -> Double {
        guard let session = activeSession, session.species == .dog else { return 0 }
        let seconds = liveElapsedSeconds(at: now)
        // Average dog-walk pace: ~4.2 km/h (~0.001167 km/sec)
        let raw = (Double(seconds) * 0.001167 * 100).rounded() / 100.0
        return max(session.distanceKm, raw)
    }

    public func startWalkOrPlay() {
        let now = Date()
        accumulatedPausedSeconds = 0
        pauseStartedAt = nil

        let newSession = WatchWalkSessionSummary(
            petId: snapshot.petId,
            species: snapshot.species,
            startedAt: now,
            durationSeconds: 0,
            distanceKm: 0,
            estimatedSteps: 0,
            playBursts: snapshot.species == .cat ? 1 : 0,
            pottyLoggedCount: 0,
            waterLoggedCount: 0,
            isPaused: false,
            isActive: true,
            xpEarned: 0
        )
        activeSession = newSession
        snapshot.activeWalk = newSession
        snapshot.updatedAt = now
        persistAndReloadComplications()

        WKInterfaceDevice.current().play(.start)
        sendCommand(WatchQuickCommand(petId: snapshot.petId, command: .startWalk, timestamp: now))
    }

    public func togglePauseWalkOrPlay() {
        guard var current = activeSession else { return }
        let now = Date()

        if current.isPaused {
            if let pauseStart = pauseStartedAt {
                accumulatedPausedSeconds += max(0, now.timeIntervalSince(pauseStart))
            }
            pauseStartedAt = nil
            current.isPaused = false
            activeSession = current
            snapshot.activeWalk = current
            persistAndReloadComplications()
            WKInterfaceDevice.current().play(.start)
            sendCommand(WatchQuickCommand(petId: snapshot.petId, command: .resumeWalk, timestamp: now))
        } else {
            current.durationSeconds = liveElapsedSeconds(at: now)
            current.estimatedSteps = liveEstimatedSteps(at: now)
            current.distanceKm = liveEstimatedDistanceKm(at: now)
            current.isPaused = true
            pauseStartedAt = now
            activeSession = current
            snapshot.activeWalk = current
            persistAndReloadComplications()
            WKInterfaceDevice.current().play(.stop)
            sendCommand(WatchQuickCommand(petId: snapshot.petId, command: .pauseWalk, timestamp: now))
        }
    }

    public func logMidSessionPottyOrLitter() {
        guard var current = activeSession else { return }
        current.pottyLoggedCount += 1
        activeSession = current
        snapshot.activeWalk = current
        performQuickLog(snapshot.species == .cat ? .logLitterClean : .logPee)
    }

    public func logMidSessionWater() {
        guard var current = activeSession else { return }
        current.waterLoggedCount += 1
        activeSession = current
        snapshot.activeWalk = current
        performQuickLog(.logWater)
    }

    public func logMidSessionPlayBurst() {
        guard var current = activeSession else { return }
        let now = Date()
        current.playBursts += 1
        activeSession = current
        snapshot.activeWalk = current
        persistAndReloadComplications()

        WKInterfaceDevice.current().play(.directionUp)
        sendCommand(
            WatchQuickCommand(
                petId: snapshot.petId,
                command: .logPlayBurst,
                timestamp: now,
                playBursts: 1
            )
        )
        let isTR = snapshot.isTurkish
        showToast(isTR ? "⚡ Oyun atağı #\(current.playBursts)" : "⚡ Play burst #\(current.playBursts)")
    }

    public func logQuickPresetSession(minutes: Int = 15) {
        let now = Date()
        let isCat = snapshot.species == .cat
        let isTR = snapshot.isTurkish
        let distKm = isCat ? 0.0 : ((Double(minutes) * 0.07 * 100).rounded() / 100.0)
        let steps = isCat ? 0 : minutes * 96
        let bursts = isCat ? max(3, minutes / 4) : 0
        let xpGain = max(15, minutes * 2)

        let summary = WatchWalkSessionSummary(
            petId: snapshot.petId,
            species: snapshot.species,
            startedAt: now.addingTimeInterval(-Double(minutes * 60)),
            endedAt: now,
            durationSeconds: minutes * 60,
            distanceKm: distKm,
            estimatedSteps: steps,
            playBursts: bursts,
            pottyLoggedCount: 0,
            waterLoggedCount: 0,
            isPaused: false,
            isActive: false,
            xpEarned: xpGain
        )

        applyCompletedSessionOptimistically(summary, now: now)
        WKInterfaceDevice.current().play(.success)

        let cmd = WatchQuickCommand(
            petId: snapshot.petId,
            command: .finishWalk,
            timestamp: now,
            actorName: "Apple Watch",
            durationMinutes: minutes,
            distanceKm: isCat ? nil : distKm,
            steps: isCat ? nil : steps,
            playBursts: isCat ? bursts : nil,
            notes: "Apple Watch Quick \(minutes)m",
            walkSummary: summary
        )
        sendCommand(cmd)

        let banner = isCat
            ? (isTR ? "🎉 +\(minutes) dk oyun • +\(xpGain) XP" : "🎉 +\(minutes)m play • +\(xpGain) XP")
            : (isTR ? "🎉 +\(minutes) dk yürüyüş • +\(xpGain) XP" : "🎉 +\(minutes)m walk • +\(xpGain) XP")
        showCompletionBanner(banner)
    }

    public func finishWalkOrPlay() {
        guard let current = activeSession else { return }
        let now = Date()
        let elapsedSeconds = max(60, liveElapsedSeconds(at: now))
        let mins = max(1, Int((Double(elapsedSeconds) / 60.0).rounded()))
        let distKm = current.species == .dog ? liveEstimatedDistanceKm(at: now) : 0.0
        let steps = current.species == .dog ? liveEstimatedSteps(at: now) : 0
        let bursts = current.species == .cat ? max(1, current.playBursts) : 0
        let xpGain = max(15, mins * 2 + current.pottyLoggedCount * 10)

        let finished = WatchWalkSessionSummary(
            id: current.id,
            petId: current.petId,
            species: current.species,
            startedAt: current.startedAt,
            endedAt: now,
            durationSeconds: elapsedSeconds,
            distanceKm: distKm,
            estimatedSteps: steps,
            playBursts: bursts,
            pottyLoggedCount: current.pottyLoggedCount,
            waterLoggedCount: current.waterLoggedCount,
            isPaused: false,
            isActive: false,
            xpEarned: xpGain
        )

        activeSession = nil
        accumulatedPausedSeconds = 0
        pauseStartedAt = nil
        applyCompletedSessionOptimistically(finished, now: now)

        WKInterfaceDevice.current().play(.success)

        let cmd = WatchQuickCommand(
            petId: snapshot.petId,
            command: .finishWalk,
            timestamp: now,
            actorName: "Apple Watch",
            durationMinutes: mins,
            distanceKm: current.species == .dog ? distKm : nil,
            steps: current.species == .dog ? steps : nil,
            playBursts: current.species == .cat ? bursts : nil,
            notes: "Apple Watch",
            walkSummary: finished
        )
        sendCommand(cmd)

        let isTR = snapshot.isTurkish
        let banner: String
        if current.species == .cat {
            banner = isTR
                ? "🎉 \(mins) dk oyun • \(bursts) atak • +\(xpGain) XP"
                : "🎉 \(mins)m play • \(bursts) bursts • +\(xpGain) XP"
        } else {
            let kmStr = String(format: "%.2f", distKm)
            banner = isTR
                ? "🎉 \(mins) dk • \(kmStr) km • +\(xpGain) XP"
                : "🎉 \(mins)m • \(kmStr) km • +\(xpGain) XP"
        }
        showCompletionBanner(banner)
    }

    // MARK: - Internal Helpers

    private func applyCompletedSessionOptimistically(_ summary: WatchWalkSessionSummary, now: Date) {
        let mins = max(1, summary.durationMinutes)
        snapshot.activeWalk = nil
        snapshot.walkMinutesToday += mins
        if summary.species == .dog {
            snapshot.walkDistanceKmToday = ((snapshot.walkDistanceKmToday + summary.distanceKm) * 100).rounded() / 100.0
        } else {
            snapshot.playSessionsToday += 1
        }
        snapshot.xp += summary.xpEarned
        bumpVitality(by: 8)
        let exercisePct = min(100, Int((Double(snapshot.walkMinutesToday) / Double(max(1, snapshot.walkGoalMinutes)) * 100).rounded()))
        let detail = "\(snapshot.walkMinutesToday)/\(snapshot.walkGoalMinutes)\(snapshot.isTurkish ? " dk" : "m")"
        bumpStat(.exercise, toAtLeast: exercisePct, detail: detail)
        snapshot.updatedAt = now
        persistAndReloadComplications()
    }

    private func bumpStat(_ kind: WatchStatKind, toAtLeast newValue: Int, detail: String) {
        if let idx = snapshot.stats.firstIndex(where: { $0.kind == kind }) {
            snapshot.stats[idx].valuePercent = min(100, max(snapshot.stats[idx].valuePercent, newValue))
            snapshot.stats[idx].detailText = detail
        }
    }

    private func bumpVitality(by delta: Int) {
        snapshot.vitalityScore = min(100, max(0, snapshot.vitalityScore + delta))
    }

    private func applyIncomingSnapshot(_ incoming: WatchPetSnapshot) {
        self.snapshot = incoming
        self.hasSyncedWithPhone = true
        self.lastSyncedAt = incoming.updatedAt

        // Synchronize live session state if phone started/ended a walk
        if let phoneWalk = incoming.activeWalk, phoneWalk.isActive {
            if activeSession?.id != phoneWalk.id {
                activeSession = phoneWalk
                accumulatedPausedSeconds = 0
                pauseStartedAt = phoneWalk.isPaused ? Date() : nil
            } else {
                activeSession?.isPaused = phoneWalk.isPaused
            }
        } else if activeSession != nil, incoming.updatedAt > (activeSession?.startedAt ?? .distantPast).addingTimeInterval(3) {
            // Only clear if phone explicitly ended an older session
            activeSession = nil
            accumulatedPausedSeconds = 0
            pauseStartedAt = nil
        }

        persistAndReloadComplications()
    }

    private func persistAndReloadComplications() {
        WatchSnapshotCache.save(snapshot)
        WidgetCenter.shared.reloadAllTimelines()
    }

    private func sendCommand(_ command: WatchQuickCommand) {
        let payload = command.toDictionary()
        guard !payload.isEmpty else { return }

        guard let wc = session ?? (WCSession.isSupported() ? WCSession.default : nil) else { return }
        if wc.activationState != .activated {
            wc.delegate = self
            wc.activate()
        }

        if wc.isReachable {
            wc.sendMessage(payload, replyHandler: { _ in }, errorHandler: { [weak wc] _ in
                // Guaranteed offline delivery fallback
                wc?.transferUserInfo(payload)
            })
        } else {
            wc.transferUserInfo(payload)
        }
    }

    private func showToast(_ text: String) {
        toastTask?.cancel()
        toastMessage = text
        toastTask = Task {
            try? await Task.sleep(for: .seconds(2.2))
            if !Task.isCancelled {
                self.toastMessage = nil
            }
        }
    }

    private func showCompletionBanner(_ text: String) {
        completionBannerTask?.cancel()
        lastCompletedBanner = text
        completionBannerTask = Task {
            try? await Task.sleep(for: .seconds(4.5))
            if !Task.isCancelled {
                self.lastCompletedBanner = nil
            }
        }
    }
}

// MARK: - WCSessionDelegate (Swift 6 Strict Concurrency Safe)

extension WatchSessionManager: WCSessionDelegate {
    nonisolated public func session(
        _ session: WCSession,
        activationDidCompleteWith activationState: WCSessionActivationState,
        error: Error?
    ) {
        let reachable = session.isReachable
        let contextData = session.receivedApplicationContext[WatchConnectivityKeys.snapshotData] as? Data
        Task { @MainActor in
            self.isPhoneReachable = reachable
            if let data = contextData,
               let decoded = try? WatchTransferCodec.decoder.decode(WatchPetSnapshot.self, from: data) {
                self.applyIncomingSnapshot(decoded)
            }
        }
    }

    nonisolated public func sessionReachabilityDidChange(_ session: WCSession) {
        let reachable = session.isReachable
        Task { @MainActor in
            self.isPhoneReachable = reachable
        }
    }

    nonisolated public func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
        let data = applicationContext[WatchConnectivityKeys.snapshotData] as? Data
        Task { @MainActor in
            if let data,
               let decoded = try? WatchTransferCodec.decoder.decode(WatchPetSnapshot.self, from: data) {
                self.applyIncomingSnapshot(decoded)
            }
        }
    }

    nonisolated public func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        let data = message[WatchConnectivityKeys.snapshotData] as? Data
        Task { @MainActor in
            if let data,
               let decoded = try? WatchTransferCodec.decoder.decode(WatchPetSnapshot.self, from: data) {
                self.applyIncomingSnapshot(decoded)
            }
        }
    }

    nonisolated public func session(
        _ session: WCSession,
        didReceiveMessage message: [String: Any],
        replyHandler: @escaping ([String: Any]) -> Void
    ) {
        let data = message[WatchConnectivityKeys.snapshotData] as? Data
        Task { @MainActor in
            if let data,
               let decoded = try? WatchTransferCodec.decoder.decode(WatchPetSnapshot.self, from: data) {
                self.applyIncomingSnapshot(decoded)
            }
        }
        replyHandler(["status": "ok"])
    }
}
