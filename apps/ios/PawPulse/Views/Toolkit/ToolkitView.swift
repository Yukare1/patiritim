import SwiftUI

// MARK: - Modular Training & Calming Acoustic Toolkit + 24h Smart Schedule (Dog & Cat)

public struct ToolkitView: View {
    @Bindable var store: AppStore

    public init(store: AppStore) {
        self.store = store
    }

    public var body: some View {
        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 18) {
                        HStack {
                            VStack(alignment: .leading, spacing: 3) {
                                Text(store.t("toolkit.title"))
                                    .font(.system(size: 26, weight: .black, design: .rounded))
                                    .foregroundStyle(AppTheme.deepPine)
                                Text(store.t("toolkit.soundsSection"))
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(AppTheme.inkSecondary)
                            }
                            Spacer()
                            PillBadge("AVAudioEngine", tint: AppTheme.terracotta)
                        }

                        CompanionSoundToolkitSection(store: store)
                        CompanionScheduleSection(store: store)
                        CompanionPlaybookSection(store: store)
                    }
                    .padding(.horizontal, 16)
                    .padding(.top, 10)
                    .padding(.bottom, 90)
                }
            }
            .navigationBarHidden(true)
        }
    }
}

// MARK: - Reusable Sound Toolkit Section (Clicker, Bell, Pink Noise, Heartbeat & 26Hz Cat Purr)

public struct CompanionSoundToolkitSection: View {
    @Bindable var store: AppStore
    @State private var sound = SoundEngine.shared
    @State private var clickerPressed = false
    @State private var bellRipple = false

    private let timerChoices = [15, 30, 60, 0]

    public init(store: AppStore) {
        self.store = store
    }

    public var body: some View {
        VStack(spacing: 14) {
            // 1. Clicker + Doorbell / Feeding Chime
            HStack(spacing: 12) {
                VStack(spacing: 10) {
                    HStack {
                        Text(store.t("toolkit.clicker.title"))
                            .font(.caption.weight(.black))
                            .foregroundStyle(AppTheme.oatmeal)
                        Spacer()
                        if sound.clickerRepsToday > 0 {
                            Button {
                                sound.resetClickerReps()
                            } label: {
                                Image(systemName: "arrow.counterclockwise")
                                    .font(.caption2.weight(.bold))
                                    .foregroundStyle(AppTheme.oatmeal.opacity(0.75))
                            }
                        }
                    }

                    Button {
                        sound.triggerClicker()
                        withAnimation(.spring(response: 0.18, dampingFraction: 0.55)) {
                            clickerPressed = true
                        }
                        Task {
                            try? await Task.sleep(for: .milliseconds(120))
                            withAnimation(.spring(response: 0.25, dampingFraction: 0.7)) {
                                clickerPressed = false
                            }
                        }
                    } label: {
                        ZStack {
                            Circle()
                                .fill(AppTheme.terracotta)
                                .frame(width: 82, height: 82)
                                .shadow(color: Color.black.opacity(0.28), radius: clickerPressed ? 2 : 8, x: 0, y: clickerPressed ? 1 : 4)
                                .scaleEffect(clickerPressed ? 0.91 : 1.0)
                            VStack(spacing: 2) {
                                Image(systemName: "hand.tap.fill")
                                    .font(.title3.weight(.bold))
                                Text("CLICK")
                                    .font(.system(size: 10, weight: .black, design: .rounded))
                            }
                            .foregroundStyle(.white)
                        }
                    }
                    .buttonStyle(.plain)

                    Text(store.t("toolkit.clicker.reps", vars: ["count": "\(sound.clickerRepsToday)"]))
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(AppTheme.warmAmber)
                }
                .padding(14)
                .frame(maxWidth: .infinity)
                .background(AppTheme.deepPine)
                .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))

                VStack(spacing: 10) {
                    HStack {
                        Text(store.t("toolkit.bell.title"))
                            .font(.caption.weight(.black))
                            .foregroundStyle(AppTheme.deepPine)
                            .lineLimit(1)
                        Spacer()
                    }

                    Button {
                        sound.ringPottyBell()
                        withAnimation(.easeOut(duration: 0.35)) {
                            bellRipple.toggle()
                        }
                    } label: {
                        ZStack {
                            Circle()
                                .stroke(AppTheme.warmAmber.opacity(0.35), lineWidth: 5)
                                .frame(width: 88, height: 88)
                                .scaleEffect(bellRipple ? 1.07 : 0.96)
                            Circle()
                                .fill(AppTheme.warmAmber)
                                .frame(width: 76, height: 76)
                            VStack(spacing: 2) {
                                Image(systemName: "bell.and.waves.left.and.right.fill")
                                    .font(.title3)
                                Text(store.locale == .tr ? "ÇAL" : "CHIME")
                                    .font(.system(size: 10, weight: .black, design: .rounded))
                            }
                            .foregroundStyle(AppTheme.deepPine)
                        }
                    }
                    .buttonStyle(TactileButtonStyle())

                    Text(store.profile.species == .cat
                         ? (store.locale == .tr ? "Oyun & öğün öncesi" : "Before play & meals")
                         : (store.locale == .tr ? "Her çıkıştan önce" : "Before walks & exits"))
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(AppTheme.inkSecondary)
                        .lineLimit(1)
                }
                .editorialCard(padding: 14, cornerRadius: 20)
            }

            // 2. Calming Audio Synthesizer (Pink Noise + Heartbeat + 26 Hz Cat Purr)
            VStack(alignment: .leading, spacing: 13) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(store.t("toolkit.soundsSection"))
                            .font(.headline.weight(.black))
                            .foregroundStyle(AppTheme.deepPine)
                        Text(store.profile.species == .cat
                             ? (store.locale == .tr ? "Pembe gürültü + 26 Hz kedi mırlaması + kalp atışı" : "Real-time pink noise + 26 Hz cat purr + heartbeat")
                             : (store.locale == .tr ? "Gerçek zamanlı pembe gürültü + 68 BPM kalp atışı" : "Real-time pink noise + 68 BPM heartbeat + purr"))
                            .font(.caption2)
                            .foregroundStyle(AppTheme.inkSecondary)
                    }
                    Spacer()
                    if sound.isLullabyActive {
                        Button {
                            sound.stopLullaby()
                        } label: {
                            Label(store.locale == .tr ? "Durdur" : "Stop", systemImage: "stop.fill")
                                .font(.caption2.weight(.black))
                                .padding(.horizontal, 10)
                                .padding(.vertical, 6)
                                .background(AppTheme.codeRed)
                                .foregroundStyle(.white)
                                .clipShape(Capsule())
                        }
                    }
                }

                if sound.isLullabyActive {
                    TimelineView(.animation(minimumInterval: 0.12)) { ctx in
                        let phase = ctx.date.timeIntervalSinceReferenceDate
                        HStack(spacing: 5) {
                            ForEach(0..<16, id: \.self) { idx in
                                let h = 8.0 + abs(sin(phase * 3.4 + Double(idx) * 0.55)) * 20.0
                                Capsule()
                                    .fill(idx % 2 == 0 ? AppTheme.deepPine : AppTheme.terracotta)
                                    .frame(width: 5, height: CGFloat(h))
                            }
                            Spacer()
                            if sound.selectedTimerMinutes > 0 && sound.timerSecondsRemaining > 0 {
                                Text(MathUtils.formatCountdownSeconds(sound.timerSecondsRemaining))
                                    .font(.system(.caption, design: .rounded).weight(.black))
                                    .monospacedDigit()
                                    .foregroundStyle(AppTheme.deepPine)
                            } else {
                                Text("∞")
                                    .font(.headline.weight(.black))
                                    .foregroundStyle(AppTheme.deepPine)
                            }
                        }
                        .frame(height: 32)
                        .padding(.horizontal, 12)
                        .background(AppTheme.sageMuted)
                        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                    }
                }

                lullabyChannelRow(
                    icon: "waveform",
                    title: store.t("toolkit.noise.title"),
                    subtitle: store.t("toolkit.noise.subtitle"),
                    isPlaying: sound.isPinkNoisePlaying,
                    volume: $sound.pinkVolume,
                    onToggle: { sound.togglePinkNoise() }
                )

                Divider()

                if store.profile.species == .cat {
                    lullabyChannelRow(
                        icon: "cat.fill",
                        title: store.t("toolkit.purr.title"),
                        subtitle: store.t("toolkit.purr.subtitle"),
                        isPlaying: sound.isPurrPlaying,
                        volume: $sound.purrVolume,
                        onToggle: { sound.togglePurr() }
                    )

                    Divider()

                    lullabyChannelRow(
                        icon: "heart.fill",
                        title: store.t("toolkit.heartbeat.title"),
                        subtitle: store.t("toolkit.heartbeat.subtitle"),
                        isPlaying: sound.isHeartbeatPlaying,
                        volume: $sound.heartbeatVolume,
                        onToggle: { sound.toggleHeartbeat() }
                    )
                } else {
                    lullabyChannelRow(
                        icon: "heart.fill",
                        title: store.t("toolkit.heartbeat.title"),
                        subtitle: store.t("toolkit.heartbeat.subtitle"),
                        isPlaying: sound.isHeartbeatPlaying,
                        volume: $sound.heartbeatVolume,
                        onToggle: { sound.toggleHeartbeat() }
                    )

                    Divider()

                    lullabyChannelRow(
                        icon: "cat.fill",
                        title: store.t("toolkit.purr.title"),
                        subtitle: store.t("toolkit.purr.subtitle"),
                        isPlaying: sound.isPurrPlaying,
                        volume: $sound.purrVolume,
                        onToggle: { sound.togglePurr() }
                    )
                }

                HStack(spacing: 8) {
                    Image(systemName: "timer")
                        .font(.caption.weight(.bold))
                        .foregroundStyle(AppTheme.deepPine)
                    Text(store.locale == .tr ? "Zamanlayıcı:" : "Sleep Timer:")
                        .font(.caption.weight(.bold))
                        .foregroundStyle(AppTheme.deepPine)
                    Spacer()
                    ForEach(timerChoices, id: \.self) { mins in
                        let active = sound.selectedTimerMinutes == mins
                        Button {
                            sound.setTimerMinutes(mins)
                        } label: {
                            Text(mins == 0 ? "∞" : "\(mins)\(store.locale == .tr ? " dk" : "m")")
                                .font(.caption2.weight(.black))
                                .padding(.horizontal, 10)
                                .padding(.vertical, 6)
                                .background(active ? AppTheme.deepPine : AppTheme.sageMuted)
                                .foregroundStyle(active ? AppTheme.oatmeal : AppTheme.deepPine)
                                .clipShape(Capsule())
                        }
                    }
                }
            }
            .editorialCard()
        }
    }

    private func lullabyChannelRow(
        icon: String,
        title: String,
        subtitle: String,
        isPlaying: Bool,
        volume: Binding<Float>,
        onToggle: @escaping () -> Void
    ) -> some View {
        VStack(spacing: 8) {
            HStack(spacing: 10) {
                Image(systemName: icon)
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(isPlaying ? Color.white : AppTheme.deepPine)
                    .frame(width: 34, height: 34)
                    .background(isPlaying ? AppTheme.terracotta : AppTheme.softSage)
                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))

                VStack(alignment: .leading, spacing: 2) {
                    Text(title)
                        .font(.caption.weight(.bold))
                        .foregroundStyle(AppTheme.deepPine)
                    Text(subtitle)
                        .font(.caption2)
                        .foregroundStyle(AppTheme.inkSecondary)
                        .lineLimit(1)
                }

                Spacer()

                Button(action: onToggle) {
                    Text(isPlaying ? store.t("toolkit.playing") : store.t("toolkit.stopped"))
                        .font(.caption2.weight(.black))
                        .padding(.horizontal, 10)
                        .padding(.vertical, 6)
                        .background(isPlaying ? AppTheme.calmGreen : AppTheme.deepPine)
                        .foregroundStyle(AppTheme.oatmeal)
                        .clipShape(Capsule())
                }
                .buttonStyle(TactileButtonStyle())
            }

            if isPlaying {
                HStack(spacing: 8) {
                    Image(systemName: "speaker.fill")
                        .font(.caption2)
                        .foregroundStyle(AppTheme.inkSecondary)
                    Slider(value: volume, in: 0.1...1.0)
                        .tint(AppTheme.terracotta)
                    Image(systemName: "speaker.wave.3.fill")
                        .font(.caption2)
                        .foregroundStyle(AppTheme.inkSecondary)
                }
            }
        }
    }
}

// MARK: - Reusable 24-Hour Smart Companion Schedule

public struct CompanionScheduleSection: View {
    @Bindable var store: AppStore

    public init(store: AppStore) {
        self.store = store
    }

    public var body: some View {
        let schedule = store.dailySchedule()
        let activeBlock = ScheduleGenerator.currentScheduleBlock(
            schedule: schedule,
            currentMinutesOfDay: MathUtils.getMinutesOfDay(Date())
        )
        let isCat = store.profile.species == .cat

        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(store.t("toolkit.scheduleSection"))
                    .font(.headline.weight(.black))
                    .foregroundStyle(AppTheme.deepPine)
                Spacer()
                PillBadge(
                    "\(schedule.dailyWalkOrPlayMinutes) \(store.t("common.minutes"))",
                    tint: AppTheme.terracotta
                )
            }

            HStack(spacing: 8) {
                schedulePill(icon: "fork.knife", text: "\(schedule.mealsPerDay) \(store.locale == .tr ? "öğün" : "meals")")
                schedulePill(icon: "drop.fill", text: "\(schedule.dailyWaterGoalMl) ml")
                if isCat {
                    schedulePill(icon: "sparkles", text: store.locale == .tr ? "2x kum" : "2x scoop")
                } else {
                    schedulePill(icon: "pawprint.fill", text: "\(schedule.totalPottyTripsPerDay) \(store.locale == .tr ? "çıkış" : "trips")")
                }
            }

            VStack(spacing: 8) {
                ForEach(schedule.blocks) { block in
                    let isActive = activeBlock?.id == block.id
                    HStack(alignment: .top, spacing: 10) {
                        Text(block.timeLabel)
                            .font(.system(.caption, design: .rounded).weight(.black))
                            .monospacedDigit()
                            .foregroundStyle(isActive ? AppTheme.oatmeal : AppTheme.deepPine)
                            .frame(width: 46, alignment: .leading)

                        Image(systemName: block.type.symbolName)
                            .font(.caption.weight(.bold))
                            .foregroundStyle(isActive ? AppTheme.warmAmber : (block.priority == .critical ? AppTheme.terracotta : AppTheme.deepPine))
                            .frame(width: 18)

                        VStack(alignment: .leading, spacing: 2) {
                            Text(block.title(locale: store.locale))
                                .font(.caption.weight(.bold))
                                .foregroundStyle(isActive ? AppTheme.oatmeal : AppTheme.ink)
                            Text(block.detail(locale: store.locale))
                                .font(.caption2)
                                .foregroundStyle(isActive ? AppTheme.oatmeal.opacity(0.85) : AppTheme.inkSecondary)
                        }
                        Spacer(minLength: 0)
                    }
                    .padding(10)
                    .background(isActive ? AppTheme.deepPine : AppTheme.warmPaper)
                    .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
                    .overlay(
                        RoundedRectangle(cornerRadius: 13, style: .continuous)
                            .stroke(isActive ? AppTheme.warmAmber : AppTheme.border.opacity(0.5), lineWidth: isActive ? 1.5 : 1)
                    )
                }
            }
        }
        .editorialCard()
    }

    private func schedulePill(icon: String, text: String) -> some View {
        HStack(spacing: 4) {
            Image(systemName: icon)
                .font(.caption2)
                .foregroundStyle(AppTheme.terracotta)
            Text(text)
                .font(.caption2.weight(.bold))
                .foregroundStyle(AppTheme.deepPine)
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 5)
        .background(AppTheme.sageMuted)
        .clipShape(Capsule())
    }
}

// MARK: - Reusable Quick Care Playbook

public struct CompanionPlaybookSection: View {
    @Bindable var store: AppStore
    @State private var expandedCrisisId: String? = "3am"

    public init(store: AppStore) {
        self.store = store
    }

    public var body: some View {
        let items: [(id: String, icon: String, titleKey: String, bodyKey: String)] = [
            ("3am", "moon.stars.fill", "toolkit.crisis.3am.title", "toolkit.crisis.3am.body"),
            ("biting", "bolt.fill", "toolkit.crisis.biting.title", "toolkit.crisis.biting.body"),
            ("accident", "sparkles", "toolkit.crisis.accident.title", "toolkit.crisis.accident.body")
        ]

        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text(store.t("toolkit.crisisSection"))
                    .font(.headline.weight(.black))
                    .foregroundStyle(AppTheme.deepPine)
                Spacer()
                PillBadge(store.locale == .tr ? "Bakım Rehberi" : "Care Guide", tint: AppTheme.calmGreen)
            }

            ForEach(items, id: \.id) { item in
                let expanded = expandedCrisisId == item.id
                VStack(alignment: .leading, spacing: 8) {
                    Button {
                        withAnimation(.spring(response: 0.3, dampingFraction: 0.8)) {
                            expandedCrisisId = expanded ? nil : item.id
                        }
                    } label: {
                        HStack(spacing: 10) {
                            Image(systemName: item.icon)
                                .foregroundStyle(AppTheme.terracotta)
                            Text(store.t(item.titleKey))
                                .font(.caption.weight(.bold))
                                .foregroundStyle(AppTheme.deepPine)
                            Spacer()
                            Image(systemName: expanded ? "chevron.up" : "chevron.down")
                                .font(.caption.weight(.bold))
                                .foregroundStyle(AppTheme.inkSecondary)
                        }
                    }
                    .buttonStyle(.plain)

                    if expanded {
                        Text(store.t(item.bodyKey))
                            .font(.caption)
                            .foregroundStyle(AppTheme.ink)
                            .lineSpacing(3)
                    }
                }
                .padding(11)
                .background(AppTheme.warmPaper)
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
        }
        .editorialCard()
    }
}
