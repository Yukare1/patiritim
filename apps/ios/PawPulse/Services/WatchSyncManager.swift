import Foundation
import Observation
#if canImport(WatchConnectivity)
import WatchConnectivity
#endif

// MARK: - Bidirectional Apple Watch Connectivity Manager (iOS <-> watchOS)

@Observable
@MainActor
public final class WatchSyncManager: NSObject {
    public static let shared = WatchSyncManager()

    public var isSupported: Bool = false
    public var isPaired: Bool = false
    public var isWatchAppInstalled: Bool = false
    public var isReachable: Bool = false
    public var lastSyncedAt: Date? = nil
    public var lastReceivedCommandSummary: String? = nil

    public var onReceiveCommand: ((WatchQuickCommand) -> Void)?

    #if canImport(WatchConnectivity)
    private var session: WCSession?
    #endif

    private override init() {
        super.init()
        #if canImport(WatchConnectivity)
        isSupported = WCSession.isSupported()
        #endif
    }

    public func activate() {
        #if canImport(WatchConnectivity)
        guard WCSession.isSupported() else {
            isSupported = false
            return
        }
        isSupported = true
        let wc = WCSession.default
        wc.delegate = self
        wc.activate()
        self.session = wc
        refreshSessionState(wc)
        #endif
    }

    public func statusSummary(locale: AppLocale) -> String {
        let isTR = locale == .tr
        guard isSupported else {
            return isTR ? "Bu cihazda WatchConnectivity desteklenmiyor" : "WatchConnectivity unavailable on this device"
        }
        if isReachable {
            return isTR ? "Apple Watch canlı bağlı ✓" : "Apple Watch live connected ✓"
        }
        if isPaired && isWatchAppInstalled {
            return isTR ? "Eşleşti • Arka plan senkronu hazır" : "Paired • Background sync ready"
        }
        if isPaired {
            return isTR ? "Saat eşleşti • PatiRitim saat uygulaması hazır" : "Watch paired • Install PawPulse on Watch"
        }
        return isTR ? "Apple Watch eşleştirilmedi (Simülatör hazır)" : "No Apple Watch paired (Companion ready)"
    }

    public func pushSnapshot(_ snapshot: WatchPetSnapshot) {
        let context = snapshot.toApplicationContext()
        guard !context.isEmpty else { return }

        #if canImport(WatchConnectivity)
        guard let wc = session ?? (WCSession.isSupported() ? WCSession.default : nil) else { return }
        if wc.activationState != .activated {
            wc.delegate = self
            wc.activate()
            return
        }

        // Always persist latest state into applicationContext (delivered even when Watch wakes later)
        do {
            try wc.updateApplicationContext(context)
            lastSyncedAt = Date()
        } catch {
            // Safe ignore on unpaired simulator
        }

        // When Watch is actively awake & reachable, also send immediate message
        if wc.isReachable {
            wc.sendMessage(context, replyHandler: nil, errorHandler: nil)
            lastSyncedAt = Date()
        }
        refreshSessionState(wc)
        #endif
    }

    #if canImport(WatchConnectivity)
    private func refreshSessionState(_ wc: WCSession) {
        #if os(iOS)
        isPaired = wc.isPaired
        isWatchAppInstalled = wc.isWatchAppInstalled
        #endif
        isReachable = wc.isReachable
    }

    private func handleIncomingPayload(_ payload: [String: Any]) {
        guard let cmd = WatchQuickCommand.fromDictionary(payload) else { return }
        lastReceivedCommandSummary = "\(cmd.command.rawValue) @ \(MathUtils.formatMinutesToTime(MathUtils.getMinutesOfDay(cmd.timestamp)))"
        onReceiveCommand?(cmd)
    }
    #endif
}

#if canImport(WatchConnectivity)
extension WatchSyncManager: WCSessionDelegate {
    nonisolated public func session(
        _ session: WCSession,
        activationDidCompleteWith activationState: WCSessionActivationState,
        error: Error?
    ) {
        Task { @MainActor in
            self.refreshSessionState(session)
        }
    }

    #if os(iOS)
    nonisolated public func sessionDidBecomeInactive(_ session: WCSession) {
        // Required on iOS for multi-watch switching
    }

    nonisolated public func sessionDidDeactivate(_ session: WCSession) {
        session.activate()
    }

    nonisolated public func sessionWatchStateDidChange(_ session: WCSession) {
        Task { @MainActor in
            self.refreshSessionState(session)
        }
    }
    #endif

    nonisolated public func sessionReachabilityDidChange(_ session: WCSession) {
        Task { @MainActor in
            self.refreshSessionState(session)
        }
    }

    nonisolated public func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        // Extract raw Data synchronously before crossing actor boundary
        let commandData = message[WatchConnectivityKeys.commandData] as? Data
        Task { @MainActor in
            if let data = commandData,
               let cmd = try? WatchTransferCodec.decoder.decode(WatchQuickCommand.self, from: data) {
                self.lastReceivedCommandSummary = cmd.command.rawValue
                self.onReceiveCommand?(cmd)
            }
        }
    }

    nonisolated public func session(
        _ session: WCSession,
        didReceiveMessage message: [String: Any],
        replyHandler: @escaping ([String: Any]) -> Void
    ) {
        let commandData = message[WatchConnectivityKeys.commandData] as? Data
        Task { @MainActor in
            if let data = commandData,
               let cmd = try? WatchTransferCodec.decoder.decode(WatchQuickCommand.self, from: data) {
                self.lastReceivedCommandSummary = cmd.command.rawValue
                self.onReceiveCommand?(cmd)
            }
        }
        replyHandler(["status": "ok"])
    }

    nonisolated public func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any] = [:]) {
        let commandData = userInfo[WatchConnectivityKeys.commandData] as? Data
        Task { @MainActor in
            if let data = commandData,
               let cmd = try? WatchTransferCodec.decoder.decode(WatchQuickCommand.self, from: data) {
                self.lastReceivedCommandSummary = cmd.command.rawValue
                self.onReceiveCommand?(cmd)
            }
        }
    }
}
#endif
