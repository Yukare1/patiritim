import Charts
import SwiftUI

// MARK: - Tab 1: Activity / Walk & Play Gamified Goals, 7-Day Swift Chart, Reminders, Badges & Sound Toolkit

public struct ActivityGoalsView: View {
    @Bindable var store: AppStore
    @State private var showEditGoalsSheet = false
    @State private var showManualLogSheet = false
    @State private var editMinutes: Double = 45
    @State private var editKm: Double = 3.0
    @State private var editSessions: Int = 3
    @State private var manualMinutes: Double = 20

    public init(store: AppStore) {
        self.store = store
    }

    public var body: some View {
        let isCat = store.profile.species == .cat
        let summary = store.walkActivitySummary()
        let stats = store.companionStats()
        let gamification = store.gamificationStats()

        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 16) {
                        // Header
                        HStack {
                            VStack(alignment: .leading, spacing: 3) {
                                Text(isCat ? store.t("play.dailyGoal") : store.t("walk.dailyGoal"))
                                    .font(.system(size: 25, weight: .black, design: .rounded))
                                    .foregroundStyle(AppTheme.deepPine)
                                Text("\(store.profile.avatarEmoji) \(store.profile.name) • \(store.currentBreed.displayName(locale: store.locale))")
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(AppTheme.inkSecondary)
                            }
                            Spacer()
                            Button {
                                editMinutes = Double(store.profile.dailyWalkGoalMinutes)
                                editKm = max(0.8, store.profile.dailyWalkGoalKm)
                                editSessions = store.profile.dailyPlaySessionsGoal
                                showEditGoalsSheet = true
                            } label: {
                                Label(store.t("common.edit"), systemImage: "slider.horizontal.3")
                                    .font(.caption.weight(.black))
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(Color.white)
                                    .foregroundStyle(AppTheme.deepPine)
                                    .clipShape(Capsule())
                                    .overlay(Capsule().stroke(AppTheme.border, lineWidth: 1))
                            }
                            .buttonStyle(TactileButtonStyle())
                        }

                        // 1. Gamified Daily & Weekly Goal Rings Hero
                        goalRingsHeroCard(summary: summary, isCat: isCat)

                        // 2. 7-Day Swift Charts Activity vs Daily Goal
                        weeklyChartCard(summary: summary, isCat: isCat)

                        // 3. Walk / Play Reminder Schedule Card
                        walkReminderScheduleCard(isCat: isCat)

                        // 4. Companion Level, XP Breakdown & Unlockable Badges Showcase
                        badgesAndRankCard(stats: stats, gamification: gamification, badges: summary.badges)

                        // 5. Integrated Acoustic Sound Toolkit (Clicker, Bell, Pink Noise, Heartbeat & Cat Purr)
                        CompanionSoundToolkitSection(store: store)

                        // 6. 24-Hour Smart Companion Schedule
                        CompanionScheduleSection(store: store)

                        // 7. Quick Care Playbook
                        CompanionPlaybookSection(store: store)
                    }
                    .padding(.horizontal, 16)
                    .padding(.top, 10)
                    .padding(.bottom, 96)
                }
            }
            .navigationBarHidden(true)
            .sheet(isPresented: $showEditGoalsSheet) {
                editGoalsSheet(isCat: isCat)
            }
            .sheet(isPresented: $showManualLogSheet) {
                manualLogSheet(isCat: isCat)
            }
        }
    }

    // MARK: - 1. Goal Rings Hero Card

    private func goalRingsHeroCard(summary: WalkActivitySummary, isCat: Bool) -> some View {
        let weeklyPct = Int(min(100, (Double(summary.weeklyTotalMinutes) / Double(max(1, summary.weeklyGoalMinutes))) * 100.0).rounded())

        return VStack(spacing: 16) {
            HStack {
                HStack(spacing: 6) {
                    Text("🔥").font(.headline)
                    Text(store.t("walk.streak", vars: ["days": "\(summary.walkStreakDays)"]))
                        .font(.subheadline.weight(.black))
                        .foregroundStyle(AppTheme.warmAmber)
                }
                .padding(.horizontal, 11)
                .padding(.vertical, 6)
                .background(Color.white.opacity(0.12))
                .clipShape(Capsule())

                Spacer()

                Text("\(store.t("walk.weeklyGoal")): \(summary.weeklyTotalMinutes)/\(summary.weeklyGoalMinutes)\(store.t("common.minutes")) (\(weeklyPct)%)")
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(AppTheme.softSage)
            }

            // Dual Circular Rings
            HStack(spacing: 18) {
                // Primary Ring: Daily Minutes
                VStack(spacing: 8) {
                    ZStack {
                        CompanionProgressRing(
                            progress: summary.minutesProgress,
                            tint: AppTheme.terracotta,
                            trackColor: Color.white.opacity(0.16),
                            lineWidth: 12,
                            size: 118
                        )
                        VStack(spacing: 2) {
                            Text("\(summary.todayMinutes)")
                                .font(.system(size: 30, weight: .black, design: .rounded))
                                .monospacedDigit()
                                .foregroundStyle(AppTheme.oatmeal)
                            Text("/ \(summary.dailyGoalMinutes) \(store.t("common.minutes"))")
                                .font(.caption2.weight(.bold))
                                .foregroundStyle(AppTheme.softSage)
                        }
                    }
                    Text(isCat ? (store.locale == .tr ? "Aktif Oyun" : "Play Minutes") : (store.locale == .tr ? "Yürüyüş Süresi" : "Walk Minutes"))
                        .font(.caption.weight(.bold))
                        .foregroundStyle(AppTheme.oatmeal)
                }
                .frame(maxWidth: .infinity)

                // Secondary Ring: Distance km (Dog) or Sessions (Cat)
                VStack(spacing: 8) {
                    ZStack {
                        CompanionProgressRing(
                            progress: isCat ? summary.sessionsProgress : summary.distanceProgress,
                            tint: AppTheme.warmAmber,
                            trackColor: Color.white.opacity(0.16),
                            lineWidth: 12,
                            size: 118
                        )
                        VStack(spacing: 2) {
                            if isCat {
                                Text("\(summary.todaySessions)")
                                    .font(.system(size: 30, weight: .black, design: .rounded))
                                    .monospacedDigit()
                                    .foregroundStyle(AppTheme.oatmeal)
                                Text("/ \(summary.dailySessionsGoal) \(store.locale == .tr ? "seans" : "sessions")")
                                    .font(.caption2.weight(.bold))
                                    .foregroundStyle(AppTheme.softSage)
                            } else {
                                Text(String(format: "%.1f", summary.todayDistanceKm))
                                    .font(.system(size: 28, weight: .black, design: .rounded))
                                    .monospacedDigit()
                                    .foregroundStyle(AppTheme.oatmeal)
                                Text("/ \(String(format: "%.1f", summary.dailyGoalKm)) km")
                                    .font(.caption2.weight(.bold))
                                    .foregroundStyle(AppTheme.softSage)
                            }
                        }
                    }
                    Text(isCat ? (store.locale == .tr ? "Oyun Seansları" : "Hunt Bursts") : (store.locale == .tr ? "Mesafe & Adım" : "Distance"))
                        .font(.caption.weight(.bold))
                        .foregroundStyle(AppTheme.oatmeal)
                }
                .frame(maxWidth: .infinity)
            }

            // Action Row: Start Live Session + Quick +15m + Custom Log
            HStack(spacing: 10) {
                Button {
                    if store.activeWalkSession == nil {
                        store.startWalkOrPlay()
                    }
                    store.selectedTab = 0
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: store.activeWalkSession != nil ? "stopwatch.fill" : (isCat ? "sparkles" : "figure.walk"))
                        Text(store.activeWalkSession != nil
                             ? (store.locale == .tr ? "Canlı Seansı Gör" : "View Live Session")
                             : (isCat ? store.t("play.start") : store.t("walk.start")))
                            .font(.caption.weight(.black))
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(AppTheme.terracotta)
                    .foregroundStyle(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                .buttonStyle(TactileButtonStyle())

                Button {
                    manualMinutes = isCat ? 15 : 20
                    showManualLogSheet = true
                } label: {
                    Label(store.locale == .tr ? "Süre Ekle" : "Log Time", systemImage: "plus")
                        .font(.caption.weight(.black))
                        .padding(.horizontal, 14)
                        .padding(.vertical, 12)
                        .background(Color.white.opacity(0.16))
                        .foregroundStyle(AppTheme.oatmeal)
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                .buttonStyle(TactileButtonStyle())
            }
        }
        .padding(18)
        .background(AppTheme.heroGradient(for: store.profile.species))
        .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
        .shadow(color: AppTheme.deepPine.opacity(0.20), radius: 14, x: 0, y: 6)
    }

    // MARK: - 2. 7-Day Swift Charts Bar & Goal Rule Chart

    private func weeklyChartCard(summary: WalkActivitySummary, isCat: Bool) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(store.t("walk.weeklyChartTitle"))
                        .font(.headline.weight(.black))
                        .foregroundStyle(AppTheme.deepPine)
                    Text(isCat
                         ? (store.locale == .tr ? "Toplam \(summary.weeklyTotalMinutes) dk oyun • En uzun seri \(summary.longestWalkStreakDays) gün" : "\(summary.weeklyTotalMinutes)m total play • Best streak \(summary.longestWalkStreakDays)d")
                         : (store.locale == .tr ? "Toplam \(summary.weeklyTotalMinutes) dk • \(String(format: "%.1f", summary.weeklyTotalDistanceKm)) km" : "\(summary.weeklyTotalMinutes)m total • \(String(format: "%.1f", summary.weeklyTotalDistanceKm)) km walked"))
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(AppTheme.inkSecondary)
                }
                Spacer()
                PillBadge("\(summary.dailyGoalMinutes)\(store.t("common.minutes"))", tint: AppTheme.calmGreen)
            }

            Chart {
                ForEach(summary.weeklyHistory) { day in
                    BarMark(
                        x: .value("Day", day.weekdayShort(locale: store.locale)),
                        y: .value("Minutes", day.minutes)
                    )
                    .foregroundStyle(day.goalMet ? AppTheme.calmGreen : AppTheme.terracotta.opacity(0.75))
                    .cornerRadius(7)
                }

                RuleMark(y: .value("Goal", summary.dailyGoalMinutes))
                    .foregroundStyle(AppTheme.deepPine)
                    .lineStyle(StrokeStyle(lineWidth: 1.5, dash: [5, 4]))
                    .annotation(position: .top, alignment: .trailing) {
                        Text(store.locale == .tr ? "Hedef" : "Goal")
                            .font(.system(size: 9, weight: .black))
                            .foregroundStyle(AppTheme.deepPine)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(AppTheme.softSage)
                            .clipShape(Capsule())
                    }
            }
            .chartYAxisLabel(store.t("common.minutes"))
            .frame(height: 175)
        }
        .editorialCard()
    }

    // MARK: - 3. Walk / Play Reminder Schedule Card

    private func walkReminderScheduleCard(isCat: Bool) -> some View {
        let slots: [(labelEN: String, labelTR: String, minutes: Int, emoji: String)] = [
            ("Morning", "Sabah", 480, "🌅"),
            ("Midday", "Öğle", 780, "☀️"),
            ("Evening", "Akşam", 1080, "🌇"),
            ("Twilight", "Gece Öncesi", 1230, "🌙")
        ]

        return VStack(alignment: .leading, spacing: 12) {
            Toggle(isOn: Binding(
                get: { store.reminders.walkRemindersEnabled },
                set: { val in store.updateReminders { $0.walkRemindersEnabled = val } }
            )) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(store.t("walk.remindersTitle"))
                        .font(.headline.weight(.black))
                        .foregroundStyle(AppTheme.deepPine)
                    Text(isCat
                         ? (store.locale == .tr ? "Akşam yemeği öncesi oyun bildirimleri gece koşularını önler" : "Pre-dinner play alerts help stop 3 AM cat zoomies")
                         : (store.locale == .tr ? "Sabah, öğle ve akşam yürüyüş hedeflerini hatırlatır" : "Gentle nudges for morning, midday & evening walks"))
                        .font(.caption2)
                        .foregroundStyle(AppTheme.inkSecondary)
                }
            }
            .tint(AppTheme.terracotta)

            if store.reminders.walkRemindersEnabled {
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 8), GridItem(.flexible(), spacing: 8)], spacing: 8) {
                    ForEach(slots, id: \.minutes) { slot in
                        let isActive = store.reminders.walkReminderTimesMinutes.contains(slot.minutes)
                        Button {
                            HapticsManager.shared.gentleTap()
                            store.updateReminders { prefs in
                                if let idx = prefs.walkReminderTimesMinutes.firstIndex(of: slot.minutes) {
                                    if prefs.walkReminderTimesMinutes.count > 1 {
                                        prefs.walkReminderTimesMinutes.remove(at: idx)
                                    }
                                } else {
                                    prefs.walkReminderTimesMinutes.append(slot.minutes)
                                    prefs.walkReminderTimesMinutes.sort()
                                }
                            }
                        } label: {
                            HStack(spacing: 8) {
                                Text(slot.emoji)
                                VStack(alignment: .leading, spacing: 1) {
                                    Text(store.locale == .tr ? slot.labelTR : slot.labelEN)
                                        .font(.caption.weight(.bold))
                                        .foregroundStyle(isActive ? AppTheme.oatmeal : AppTheme.deepPine)
                                    Text(MathUtils.formatMinutesToTime(slot.minutes))
                                        .font(.caption2.weight(.semibold))
                                        .monospacedDigit()
                                        .foregroundStyle(isActive ? AppTheme.warmAmber : AppTheme.inkSecondary)
                                }
                                Spacer()
                                Image(systemName: isActive ? "bell.fill" : "bell.slash")
                                    .font(.caption2)
                                    .foregroundStyle(isActive ? AppTheme.warmAmber : AppTheme.inkSecondary)
                            }
                            .padding(10)
                            .background(isActive ? AppTheme.deepPine : AppTheme.warmPaper)
                            .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
                            .overlay(
                                RoundedRectangle(cornerRadius: 13, style: .continuous)
                                    .stroke(isActive ? AppTheme.deepPine : AppTheme.border, lineWidth: 1)
                            )
                        }
                        .buttonStyle(TactileButtonStyle())
                    }
                }
            }
        }
        .editorialCard()
    }

    // MARK: - 4. Companion Level, XP & Unlockable Badges Showcase

    private func badgesAndRankCard(
        stats: CompanionStatsSnapshot,
        gamification: GamificationStats,
        badges: [CompanionBadge]
    ) -> some View {
        let unlockedCount = badges.filter(\.isUnlocked).count

        return VStack(alignment: .leading, spacing: 14) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(store.t("badges.title"))
                        .font(.headline.weight(.black))
                        .foregroundStyle(AppTheme.deepPine)
                    Text("\(gamification.currentRank.emoji) \(gamification.currentRank.name(locale: store.locale)) • \(stats.xp) XP")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(AppTheme.inkSecondary)
                }
                Spacer()
                PillBadge("\(unlockedCount)/\(badges.count)", tint: AppTheme.warmAmber, filled: true)
            }

            // Rank Progress Bar
            VStack(alignment: .leading, spacing: 5) {
                HStack {
                    Text(store.t("stats.bondLevel", vars: ["level": "\(stats.bondLevel)"]) + " — " + stats.bondTitle(locale: store.locale))
                        .font(.caption.weight(.black))
                        .foregroundStyle(AppTheme.deepPine)
                    Spacer()
                    if let next = gamification.nextRank {
                        Text(store.t("streak.xpToNext", vars: ["xp": "\(gamification.xpToNextRank)", "rank": next.name(locale: store.locale)]))
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(AppTheme.inkSecondary)
                    } else {
                        Text(store.t("streak.maxRank"))
                            .font(.caption2.weight(.bold))
                            .foregroundStyle(AppTheme.terracotta)
                    }
                }
                ProgressView(value: Double(gamification.rankProgressPercent), total: 100)
                    .tint(AppTheme.warmAmber)
            }
            .padding(11)
            .background(AppTheme.sageMuted)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))

            // Unlockable Badges Grid
            LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                ForEach(badges) { badge in
                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text(badge.emoji)
                                .font(.title2)
                                .opacity(badge.isUnlocked ? 1.0 : 0.45)
                            Spacer()
                            PillBadge(
                                badge.isUnlocked ? store.t("badges.unlocked") : "\(badge.progressPercent)%",
                                tint: badge.isUnlocked ? AppTheme.calmGreen : AppTheme.inkSecondary,
                                filled: badge.isUnlocked
                            )
                        }

                        Text(badge.name(locale: store.locale))
                            .font(.caption.weight(.black))
                            .foregroundStyle(AppTheme.deepPine)
                            .lineLimit(1)

                        Text(badge.requirementText(locale: store.locale))
                            .font(.system(size: 10, weight: .semibold))
                            .foregroundStyle(AppTheme.inkSecondary)
                            .lineLimit(1)

                        ProgressView(value: Double(badge.progressPercent), total: 100)
                            .tint(badge.isUnlocked ? AppTheme.calmGreen : AppTheme.terracotta)
                    }
                    .padding(11)
                    .background(badge.isUnlocked ? Color.white : AppTheme.warmPaper)
                    .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
                    .overlay(
                        RoundedRectangle(cornerRadius: 15, style: .continuous)
                            .stroke(badge.isUnlocked ? AppTheme.warmAmber : AppTheme.border.opacity(0.6), lineWidth: badge.isUnlocked ? 1.5 : 1)
                    )
                }
            }
        }
        .editorialCard()
    }

    // MARK: - Sheets

    private func editGoalsSheet(isCat: Bool) -> some View {
        NavigationStack {
            VStack(spacing: 20) {
                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        Text(isCat ? store.t("play.dailyGoal") : store.t("walk.dailyGoal"))
                            .font(.subheadline.weight(.bold))
                            .foregroundStyle(AppTheme.deepPine)
                        Spacer()
                        Text("\(Int(editMinutes)) \(store.t("common.minutes"))")
                            .font(.title3.weight(.black))
                            .foregroundStyle(AppTheme.terracotta)
                    }
                    Slider(value: $editMinutes, in: isCat ? 15...60 : 15...150, step: 5)
                        .tint(AppTheme.terracotta)
                }
                .editorialCard()

                if isCat {
                    Stepper(value: $editSessions, in: 1...6) {
                        HStack {
                            Text(store.locale == .tr ? "Günlük Oyun Seansı" : "Daily Play Sessions")
                                .font(.subheadline.weight(.bold))
                                .foregroundStyle(AppTheme.deepPine)
                            Spacer()
                            Text("\(editSessions)x")
                                .font(.title3.weight(.black))
                                .foregroundStyle(AppTheme.deepPine)
                        }
                    }
                    .editorialCard()
                } else {
                    VStack(alignment: .leading, spacing: 10) {
                        HStack {
                            Text(store.locale == .tr ? "Günlük Mesafe Hedefi" : "Daily Distance Target")
                                .font(.subheadline.weight(.bold))
                                .foregroundStyle(AppTheme.deepPine)
                            Spacer()
                            Text("\(String(format: "%.1f", editKm)) km")
                                .font(.title3.weight(.black))
                                .foregroundStyle(AppTheme.deepPine)
                        }
                        Slider(value: $editKm, in: 0.8...15.0, step: 0.2)
                            .tint(AppTheme.deepPine)
                    }
                    .editorialCard()
                }

                Button {
                    store.updateActivePetGoals(
                        walkMinutes: Int(editMinutes),
                        walkKm: isCat ? 0 : editKm,
                        playSessions: editSessions
                    )
                    showEditGoalsSheet = false
                } label: {
                    Text(store.t("common.save"))
                        .font(.headline.weight(.bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 15)
                        .background(AppTheme.deepPine)
                        .foregroundStyle(AppTheme.oatmeal)
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(TactileButtonStyle())

                Spacer()
            }
            .padding(20)
            .background(AppTheme.oatmeal.ignoresSafeArea())
            .navigationTitle(store.t("pet.editGoals"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button(store.t("common.cancel")) { showEditGoalsSheet = false }
                }
            }
        }
        .presentationDetents([.medium])
    }

    private func manualLogSheet(isCat: Bool) -> some View {
        NavigationStack {
            VStack(spacing: 22) {
                Text("\(Int(manualMinutes)) \(store.t("common.minutes"))")
                    .font(.system(size: 46, weight: .black, design: .rounded))
                    .foregroundStyle(AppTheme.terracotta)

                Slider(value: $manualMinutes, in: 5...120, step: 5)
                    .tint(AppTheme.terracotta)
                    .padding(.horizontal)

                if !isCat {
                    let estKm = WalkActivityEngine.estimateDistanceKm(
                        durationSeconds: Int(manualMinutes) * 60,
                        breed: store.currentBreed
                    )
                    Text(store.locale == .tr ? "Tahmini mesafe: ~\(String(format: "%.1f", estKm)) km" : "Est. distance: ~\(String(format: "%.1f", estKm)) km")
                        .font(.caption.weight(.bold))
                        .foregroundStyle(AppTheme.inkSecondary)
                }

                Button {
                    if isCat {
                        store.logQuickPlay(minutes: Int(manualMinutes))
                    } else {
                        store.logQuickWalk(minutes: Int(manualMinutes))
                    }
                    showManualLogSheet = false
                } label: {
                    Text(store.t("common.save"))
                        .font(.headline.weight(.bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 15)
                        .background(AppTheme.terracotta)
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(TactileButtonStyle())
                .padding(.horizontal)

                Spacer()
            }
            .padding(.top, 26)
            .background(AppTheme.oatmeal.ignoresSafeArea())
            .navigationTitle(isCat ? (store.locale == .tr ? "Oyun Süresi Ekle" : "Log Play Session") : (store.locale == .tr ? "Yürüyüş Süresi Ekle" : "Log Walk"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button(store.t("common.cancel")) { showManualLogSheet = false }
                }
            }
        }
        .presentationDetents([.medium])
    }
}
