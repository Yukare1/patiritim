import SwiftUI

public struct WatchWalkTrackerTabView: View {
    @Bindable var manager: WatchSessionManager

    private var snap: WatchPetSnapshot { manager.snapshot }
    private var isTR: Bool { snap.isTurkish }
    private var isCat: Bool { snap.species == .cat }

    public init(manager: WatchSessionManager) {
        self.manager = manager
    }

    public var body: some View {
        ScrollView {
            VStack(spacing: 10) {
                if let banner = manager.lastCompletedBanner {
                    completionBanner(banner)
                }

                if manager.isWalkActive {
                    activeSessionView
                } else {
                    idleSessionView
                }
            }
            .padding(.horizontal, 6)
            .padding(.bottom, 12)
        }
        .containerBackground(
            LinearGradient(
                colors: [
                    manager.isWalkActive ? WatchTheme.terracotta.opacity(0.42) : WatchTheme.deepPine.opacity(0.9),
                    WatchTheme.pineNight,
                    .black
                ],
                startPoint: .top,
                endPoint: .bottom
            ),
            for: .tabView
        )
    }

    // MARK: - Idle State (Daily Goal Ring + Big Start Button)

    private var idleSessionView: some View {
        VStack(spacing: 10) {
            HStack {
                Label(
                    isCat
                        ? (isTR ? "Oyun Seansı" : "Play Session")
                        : (isTR ? "Yürüyüş" : "Walk Tracker"),
                    systemImage: isCat ? "sparkles" : "figure.walk"
                )
                .font(.system(.caption, design: .rounded).weight(.bold))
                .foregroundStyle(WatchTheme.oatmealText)
                Spacer()
                Text("🔥 \(snap.walkStreakDays)\(isTR ? "g" : "d")")
                    .font(.system(.caption2, design: .rounded).weight(.bold))
                    .foregroundStyle(WatchTheme.warmAmber)
            }

            // Daily Goal Progress Ring
            ZStack {
                Circle()
                    .stroke(WatchTheme.terracotta.opacity(0.22), lineWidth: 10)
                Circle()
                    .trim(from: 0, to: max(0.05, snap.walkGoalProgress))
                    .stroke(
                        AngularGradient(
                            colors: [WatchTheme.terracotta, WatchTheme.warmAmber],
                            center: .center
                        ),
                        style: StrokeStyle(lineWidth: 10, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))

                VStack(spacing: 1) {
                    Text("\(snap.walkMinutesToday)")
                        .font(.system(size: 26, weight: .black, design: .rounded))
                        .monospacedDigit()
                        .foregroundStyle(WatchTheme.oatmealText)
                    Text("/ \(snap.walkGoalMinutes) \(isTR ? "dk" : "min")")
                        .font(.system(size: 10, weight: .bold, design: .rounded))
                        .foregroundStyle(WatchTheme.softSage)
                    if isCat {
                        Text("\(snap.playSessionsToday)/\(snap.playSessionsGoal) \(isTR ? "seans" : "runs")")
                            .font(.system(size: 9, weight: .semibold))
                            .foregroundStyle(WatchTheme.warmAmber)
                    } else {
                        Text(String(format: "%.1f km", snap.walkDistanceKmToday))
                            .font(.system(size: 9, weight: .semibold))
                            .foregroundStyle(WatchTheme.warmAmber)
                    }
                }
            }
            .frame(width: 102, height: 102)
            .padding(.vertical, 2)

            // Big Start Button
            Button {
                manager.startWalkOrPlay()
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: isCat ? "play.circle.fill" : "figure.walk.circle.fill")
                        .font(.title3)
                    Text(
                        isCat
                            ? (isTR ? "Oyunu Başlat" : "Start Play")
                            : (isTR ? "Yürüyüş Başlat" : "Start Walk")
                    )
                    .font(.system(.headline, design: .rounded).weight(.bold))
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 10)
                .background(WatchTheme.terracotta)
                .foregroundStyle(.white)
                .clipShape(Capsule())
            }
            .buttonStyle(.plain)

            // Instant +15m Quick Log
            Button {
                manager.logQuickPresetSession(minutes: 15)
            } label: {
                Label(
                    isCat
                        ? (isTR ? "+15 dk Hızlı Oyun" : "+15m Quick Play")
                        : (isTR ? "+15 dk Hızlı Yürüyüş" : "+15m Quick Walk"),
                    systemImage: "bolt.fill"
                )
                .font(.system(size: 11, weight: .bold, design: .rounded))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 7)
                .background(WatchTheme.cardSurface)
                .foregroundStyle(WatchTheme.oatmealText)
                .clipShape(Capsule())
            }
            .buttonStyle(.plain)
        }
    }

    // MARK: - Live Active / Paused Session (TimelineView 1Hz Stopwatch)

    private var activeSessionView: some View {
        TimelineView(.periodic(from: .now, by: 1.0)) { context in
            let now = context.date
            let elapsed = manager.liveElapsedSeconds(at: now)
            let steps = manager.liveEstimatedSteps(at: now)
            let distKm = manager.liveEstimatedDistanceKm(at: now)
            let bursts = manager.activeSession?.playBursts ?? 0
            let pottyCount = manager.activeSession?.pottyLoggedCount ?? 0
            let waterCount = manager.activeSession?.waterLoggedCount ?? 0

            VStack(spacing: 8) {
                // Live Status Pill
                HStack(spacing: 5) {
                    Circle()
                        .fill(manager.isWalkPaused ? WatchTheme.warmAmber : WatchTheme.calmGreen)
                        .frame(width: 7, height: 7)
                    Text(
                        manager.isWalkPaused
                            ? (isTR ? "DURAKLATILDI" : "PAUSED")
                            : (isCat
                                ? (isTR ? "CANLI OYUN" : "LIVE PLAY")
                                : (isTR ? "CANLI YÜRÜYÜŞ" : "LIVE WALK"))
                    )
                    .font(.system(size: 10, weight: .black, design: .rounded))
                    .foregroundStyle(manager.isWalkPaused ? WatchTheme.warmAmber : WatchTheme.calmGreen)
                    Spacer()
                    Text(snap.avatarEmoji)
                        .font(.caption)
                }

                // Stopwatch Timer
                Text(WatchTheme.formatTimer(elapsed))
                    .font(.system(size: 32, weight: .black, design: .rounded))
                    .monospacedDigit()
                    .foregroundStyle(WatchTheme.oatmealText)
                    .minimumScaleFactor(0.75)

                // Telemetry Row (Dog: km + steps | Cat: Play Bursts + +Burst tap)
                if isCat {
                    HStack(spacing: 6) {
                        VStack(spacing: 1) {
                            Text("⚡ \(bursts)")
                                .font(.system(.headline, design: .rounded).weight(.black))
                                .foregroundStyle(WatchTheme.warmAmber)
                            Text(isTR ? "Atak" : "Bursts")
                                .font(.system(size: 9, weight: .semibold))
                                .foregroundStyle(WatchTheme.softSage)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 6)
                        .background(WatchTheme.cardSurface)
                        .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))

                        Button {
                            manager.logMidSessionPlayBurst()
                        } label: {
                            VStack(spacing: 1) {
                                Image(systemName: "plus.circle.fill")
                                    .font(.body)
                                Text(isTR ? "+Atak" : "+Burst")
                                    .font(.system(size: 10, weight: .bold))
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 6)
                            .background(WatchTheme.warmAmber.opacity(0.25))
                            .foregroundStyle(WatchTheme.warmAmber)
                            .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
                        }
                        .buttonStyle(.plain)
                    }
                } else {
                    HStack(spacing: 6) {
                        VStack(spacing: 1) {
                            Text(String(format: "%.2f", distKm))
                                .font(.system(.headline, design: .rounded).weight(.black))
                                .monospacedDigit()
                                .foregroundStyle(WatchTheme.warmAmber)
                            Text("km")
                                .font(.system(size: 9, weight: .semibold))
                                .foregroundStyle(WatchTheme.softSage)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 6)
                        .background(WatchTheme.cardSurface)
                        .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))

                        VStack(spacing: 1) {
                            Text("\(steps)")
                                .font(.system(.headline, design: .rounded).weight(.black))
                                .monospacedDigit()
                                .foregroundStyle(WatchTheme.calmGreen)
                            Text(isTR ? "Adım" : "Steps")
                                .font(.system(size: 9, weight: .semibold))
                                .foregroundStyle(WatchTheme.softSage)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 6)
                        .background(WatchTheme.cardSurface)
                        .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
                    }
                }

                // Mid-Session Quick Log Row (Potty/Litter + Water)
                HStack(spacing: 6) {
                    Button {
                        manager.logMidSessionPottyOrLitter()
                    } label: {
                        HStack(spacing: 3) {
                            Image(systemName: isCat ? "sparkles" : "drop.fill")
                                .font(.caption2)
                            Text(
                                isCat
                                    ? (isTR ? "Kum" : "Scoop")
                                    : (isTR ? "Çiş" : "Potty")
                            )
                            .font(.system(size: 10, weight: .bold))
                            if pottyCount > 0 {
                                Text("\(pottyCount)")
                                    .font(.system(size: 9, weight: .black))
                                    .padding(.horizontal, 4)
                                    .background(Color.black.opacity(0.25))
                                    .clipShape(Capsule())
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 7)
                        .background(WatchTheme.calmGreen.opacity(0.28))
                        .foregroundStyle(WatchTheme.softSage)
                        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                    }
                    .buttonStyle(.plain)

                    Button {
                        manager.logMidSessionWater()
                    } label: {
                        HStack(spacing: 3) {
                            Image(systemName: "drop.circle.fill")
                                .font(.caption2)
                            Text(isTR ? "Su" : "Water")
                                .font(.system(size: 10, weight: .bold))
                            if waterCount > 0 {
                                Text("\(waterCount)")
                                    .font(.system(size: 9, weight: .black))
                                    .padding(.horizontal, 4)
                                    .background(Color.black.opacity(0.25))
                                    .clipShape(Capsule())
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 7)
                        .background(WatchTheme.skyWater.opacity(0.28))
                        .foregroundStyle(WatchTheme.skyWater)
                        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                    }
                    .buttonStyle(.plain)
                }

                // Pause / Resume + Finish Controls
                HStack(spacing: 6) {
                    Button {
                        manager.togglePauseWalkOrPlay()
                    } label: {
                        Image(systemName: manager.isWalkPaused ? "play.fill" : "pause.fill")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 9)
                            .background(WatchTheme.warmAmber.opacity(0.26))
                            .foregroundStyle(WatchTheme.warmAmber)
                            .clipShape(Capsule())
                    }
                    .buttonStyle(.plain)

                    Button {
                        manager.finishWalkOrPlay()
                    } label: {
                        HStack(spacing: 4) {
                            Image(systemName: "checkmark")
                                .font(.caption.weight(.black))
                            Text(isTR ? "Bitir" : "Finish")
                                .font(.system(.caption, design: .rounded).weight(.black))
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 9)
                        .background(WatchTheme.calmGreen)
                        .foregroundStyle(.black)
                        .clipShape(Capsule())
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }

    private func completionBanner(_ text: String) -> some View {
        Text(text)
            .font(.system(size: 11, weight: .bold, design: .rounded))
            .foregroundStyle(.black)
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity)
            .padding(.horizontal, 8)
            .padding(.vertical, 7)
            .background(WatchTheme.calmGreen)
            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }
}
