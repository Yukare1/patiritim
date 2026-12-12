import SwiftUI

// MARK: - Tab 0: Companion Hub (Dog & Cat Live RPG Stats, Live Walk/Play Tracker, Daily Quests & Quick Log)

public struct CompanionHubView: View {
    @Bindable var store: AppStore
    @State private var purchases = PurchaseManager.shared
    @State private var watchSync = WatchSyncManager.shared
    @State private var showAddPetSheet = false
    @State private var showPetSwitcherSheet = false

    public init(store: AppStore) {
        self.store = store
    }

    public var body: some View {
        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 16) {
                        // 1. Top Pet Switcher Pill + Apple Watch Sync Badge + Language
                        topCompanionHeader

                        // 2. Actionable Upcoming / Overdue Vaccine Alert Banner (#8)
                        if let upcoming = store.nextUpcomingHealthEvent, upcoming.isOverdue || upcoming.isDueSoon {
                            upcomingHealthBanner(upcoming)
                        }

                        // 3. Hero Companion Stats Card (Avatar, Vitality 0-100, Bond Level & XP, 5 RPG Bars, Smart Coach)
                        heroCompanionStatsCard

                        // 4. Live Walk / Play Session Tracker Card (1-Tap Start + Live Stopwatch + Claim XP)
                        liveWalkOrPlayCard

                        // 5. Daily Quests Card (Gamified Daily Missions + XP Rewards)
                        dailyQuestsCard

                        // 6. Species-Adapted 1-Tap Quick Log Grid
                        quickLoggerGridCard

                        // 7. SweetSpot™ Potty Countdown (Dogs) / Litter Freshness (Cats)
                        SweetSpotGaugeView(store: store)

                        // 8. Dynamic Island Live Activity Control
                        liveActivityControlCard

                        // 9. Rest / Landshark / Zoomies Meter + Nap Toggle
                        restMeterCard

                        // 10. SOS Household Handoff Banner
                        handoffBannerCard

                        // 11. Recent Activity Timeline
                        recentActivityCard
                    }
                    .padding(.horizontal, 16)
                    .padding(.top, 8)
                    .padding(.bottom, 96)
                }
            }
            .navigationBarHidden(true)
            .sheet(isPresented: $showAddPetSheet) {
                AddPetSheetView(store: store)
            }
            .sheet(isPresented: $showPetSwitcherSheet) {
                petSwitcherSheet
            }
        }
    }

    // MARK: - 1. Top Pet Switcher & Apple Watch Header

    private var topCompanionHeader: some View {
        HStack(spacing: 8) {
            // Pet Switcher Pill
            Button {
                HapticsManager.shared.gentleTap()
                showPetSwitcherSheet = true
            } label: {
                HStack(spacing: 9) {
                    ZStack {
                        Circle()
                            .fill(store.profile.species == .cat ? AppTheme.catPlumSoft : AppTheme.softSage)
                            .frame(width: 38, height: 38)
                        Text(store.profile.avatarEmoji)
                            .font(.title3)
                    }

                    VStack(alignment: .leading, spacing: 1) {
                        HStack(spacing: 4) {
                            Text(store.profile.name)
                                .font(.subheadline.weight(.black))
                                .foregroundStyle(AppTheme.deepPine)
                                .lineLimit(1)
                            Image(systemName: "chevron.down")
                                .font(.system(size: 10, weight: .black))
                                .foregroundStyle(AppTheme.inkSecondary)
                        }
                        Text("\(store.profile.species.displayName(locale: store.locale)) • \(store.profile.ageDisplay(locale: store.locale))")
                            .font(.system(size: 10, weight: .semibold))
                            .foregroundStyle(AppTheme.inkSecondary)
                            .lineLimit(1)
                    }
                }
                .padding(.leading, 5)
                .padding(.trailing, 12)
                .padding(.vertical, 5)
                .background(Color.white)
                .clipShape(Capsule())
                .overlay(Capsule().stroke(AppTheme.border, lineWidth: 1))
                .shadow(color: AppTheme.deepPine.opacity(0.05), radius: 6, x: 0, y: 2)
            }
            .buttonStyle(TactileButtonStyle())

            Spacer(minLength: 4)

            // Apple Watch Synced Pill
            Button {
                store.syncToWatchNow(showConfirmationToast: true)
            } label: {
                HStack(spacing: 5) {
                    Image(systemName: "applewatch")
                        .font(.caption.weight(.bold))
                        .foregroundStyle(watchSync.isReachable ? AppTheme.calmGreen : AppTheme.deepPine)
                    Circle()
                        .fill(watchSync.isReachable ? AppTheme.calmGreen : (watchSync.isPaired ? AppTheme.warmAmber : AppTheme.inkSecondary.opacity(0.5)))
                        .frame(width: 6, height: 6)
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 8)
                .background(Color.white)
                .clipShape(Capsule())
                .overlay(Capsule().stroke(AppTheme.border, lineWidth: 1))
            }
            .buttonStyle(TactileButtonStyle())
            .accessibilityLabel(store.t("watch.title"))

            // Language Switch Pill
            Button {
                store.toggleLocale()
            } label: {
                Text(store.locale == .en ? "🇬🇧 EN" : "🇹🇷 TR")
                    .font(.caption2.weight(.black))
                    .padding(.horizontal, 10)
                    .padding(.vertical, 8)
                    .background(Color.white)
                    .foregroundStyle(AppTheme.deepPine)
                    .clipShape(Capsule())
                    .overlay(Capsule().stroke(AppTheme.border, lineWidth: 1))
            }
            .buttonStyle(TactileButtonStyle())
        }
    }

    // MARK: - Pet Switcher Sheet

    private var petSwitcherSheet: some View {
        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 12) {
                        ForEach(store.pets) { pet in
                            let isActive = pet.id == store.activePetId
                            let breed = BreedsDatabase.breed(for: pet.breedId)
                            Button {
                                store.selectPet(id: pet.id)
                                showPetSwitcherSheet = false
                            } label: {
                                HStack(spacing: 12) {
                                    Text(pet.avatarEmoji)
                                        .font(.system(size: 32))
                                        .frame(width: 52, height: 52)
                                        .background(isActive ? Color.white.opacity(0.18) : AppTheme.sageMuted)
                                        .clipShape(Circle())

                                    VStack(alignment: .leading, spacing: 3) {
                                        HStack(spacing: 6) {
                                            Text(pet.name)
                                                .font(.headline.weight(.black))
                                                .foregroundStyle(isActive ? AppTheme.oatmeal : AppTheme.deepPine)
                                            PillBadge(
                                                pet.species.displayName(locale: store.locale),
                                                tint: isActive ? AppTheme.warmAmber : AppTheme.speciesAccent(for: pet.species),
                                                filled: isActive
                                            )
                                        }
                                        Text("\(breed.displayName(locale: store.locale)) • \(pet.ageDisplay(locale: store.locale)) • \(String(format: "%.1f", pet.currentWeightKg)) kg")
                                            .font(.caption)
                                            .foregroundStyle(isActive ? AppTheme.oatmeal.opacity(0.85) : AppTheme.inkSecondary)
                                    }

                                    Spacer()

                                    if isActive {
                                        Image(systemName: "checkmark.circle.fill")
                                            .font(.title3)
                                            .foregroundStyle(AppTheme.warmAmber)
                                    }
                                }
                                .padding(14)
                                .background(isActive ? AppTheme.deepPine : Color.white)
                                .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                                .overlay(
                                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                                        .stroke(isActive ? AppTheme.warmAmber : AppTheme.border, lineWidth: isActive ? 2 : 1)
                                )
                            }
                            .buttonStyle(TactileButtonStyle())
                        }

                        Button {
                            showPetSwitcherSheet = false
                            showAddPetSheet = true
                        } label: {
                            HStack(spacing: 8) {
                                Image(systemName: "plus.circle.fill")
                                Text(store.t("pet.addPet"))
                                    .font(.subheadline.weight(.black))
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(AppTheme.terracotta)
                            .foregroundStyle(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                        }
                        .buttonStyle(TactileButtonStyle())
                        .padding(.top, 4)
                    }
                    .padding(16)
                }
            }
            .navigationTitle(store.t("pet.switcherTitle"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button(store.t("common.done")) { showPetSwitcherSheet = false }
                        .fontWeight(.bold)
                }
            }
        }
        .presentationDetents([.medium, .large])
    }

    // MARK: - 2. Actionable Upcoming / Overdue Vaccine Banner (#8)

    private func upcomingHealthBanner(_ event: UpcomingHealthEvent) -> some View {
        let tint = event.isOverdue ? AppTheme.codeRed : AppTheme.warmAmber
        return Button {
            HapticsManager.shared.gentleTap()
            store.selectedTab = 3 // Jump straight to Health & Vaccine Dates tab
        } label: {
            HStack(spacing: 12) {
                Image(systemName: event.symbolName)
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(.white)
                    .frame(width: 36, height: 36)
                    .background(tint)
                    .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))

                VStack(alignment: .leading, spacing: 2) {
                    Text((event.isOverdue ? store.t("vaccine.overdueBannerTitle") : store.t("vaccine.upcomingBannerTitle")).uppercased())
                        .font(.system(size: 10, weight: .black))
                        .tracking(0.6)
                        .foregroundStyle(tint)

                    Text(event.title(locale: store.locale))
                        .font(.caption.weight(.black))
                        .foregroundStyle(AppTheme.deepPine)
                        .lineLimit(1)

                    Text("\(event.dueDateIso) • \(event.countdownText(locale: store.locale))")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(AppTheme.inkSecondary)
                }

                Spacer()

                Image(systemName: "chevron.right")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(tint)
            }
            .padding(12)
            .background(Color.white)
            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .stroke(tint.opacity(0.45), lineWidth: 1.5)
            )
            .shadow(color: tint.opacity(0.12), radius: 8, x: 0, y: 3)
        }
        .buttonStyle(TactileButtonStyle())
    }

    // MARK: - 3. Hero Companion RPG Stats Card

    private var heroCompanionStatsCard: some View {
        let stats = store.companionStats()
        let vitalityTint = AppTheme.vitalityColor(score: stats.overallVitality)
        let action = stats.nextSuggestedAction

        return VStack(spacing: 16) {
            // Top Profile + Vitality Ring + Bond Level
            HStack(spacing: 14) {
                ZStack {
                    CompanionProgressRing(
                        progress: Double(stats.overallVitality) / 100.0,
                        tint: vitalityTint,
                        trackColor: Color.white.opacity(0.16),
                        lineWidth: 9,
                        size: 86
                    )

                    VStack(spacing: 0) {
                        Text(store.profile.avatarEmoji)
                            .font(.title2)
                        Text("\(stats.overallVitality)")
                            .font(.system(size: 17, weight: .black, design: .rounded))
                            .monospacedDigit()
                            .foregroundStyle(AppTheme.oatmeal)
                    }
                }

                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 6) {
                        Text("\(stats.moodEmoji) \(stats.moodTitle(locale: store.locale))")
                            .font(.subheadline.weight(.black))
                            .foregroundStyle(AppTheme.oatmeal)
                            .lineLimit(1)
                        Spacer(minLength: 2)
                        Button {
                            store.showPaywallSheet = true
                        } label: {
                            PillBadge(
                                purchases.isProUnlocked ? store.t("common.proBadge") : store.t("common.freeBadge"),
                                tint: purchases.isProUnlocked ? AppTheme.warmAmber : Color.white.opacity(0.25),
                                filled: true
                            )
                        }
                    }

                    Text("\(store.currentBreed.displayName(locale: store.locale))")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(AppTheme.softSage)
                        .lineLimit(1)

                    // Bond Level & XP Progress Bar
                    VStack(alignment: .leading, spacing: 4) {
                        HStack {
                            Text("⭐ " + store.t("stats.bondLevel", vars: ["level": "\(stats.bondLevel)"]) + " • " + stats.bondTitle(locale: store.locale))
                                .font(.system(size: 11, weight: .bold))
                                .foregroundStyle(AppTheme.warmAmber)
                                .lineLimit(1)
                                .minimumScaleFactor(0.8)
                            Spacer(minLength: 4)
                            Text("\(stats.xp) XP")
                                .font(.system(size: 10, weight: .black, design: .rounded))
                                .foregroundStyle(AppTheme.oatmeal.opacity(0.85))
                                .fixedSize()
                        }

                        GeometryReader { geo in
                            ZStack(alignment: .leading) {
                                Capsule().fill(Color.white.opacity(0.14)).frame(height: 6)
                                Capsule()
                                    .fill(AppTheme.warmAmber)
                                    .frame(width: max(8, geo.size.width * CGFloat(stats.levelProgressPercent) / 100.0), height: 6)
                            }
                        }
                        .frame(height: 6)
                    }
                }
            }

            // 5 Live RPG Companion Stat Bars
            VStack(spacing: 9) {
                ForEach(stats.statItems) { item in
                    RPGStatBarRow(item: item, locale: store.locale, onDarkBackground: true)
                }
            }
            .padding(12)
            .background(Color.white.opacity(0.08))
            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))

            // Smart Next-Action Coach Banner
            HStack(spacing: 11) {
                Image(systemName: action.symbolName)
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(AppTheme.deepPine)
                    .frame(width: 34, height: 34)
                    .background(AppTheme.warmAmber)
                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))

                VStack(alignment: .leading, spacing: 2) {
                    Text(store.t("stats.nextAction").uppercased())
                        .font(.system(size: 9, weight: .black))
                        .tracking(0.8)
                        .foregroundStyle(AppTheme.warmAmber)
                    Text(action.title(locale: store.locale))
                        .font(.caption.weight(.black))
                        .foregroundStyle(AppTheme.oatmeal)
                        .lineLimit(2)
                    Text(action.subtitle(locale: store.locale))
                        .font(.system(size: 10, weight: .medium))
                        .foregroundStyle(AppTheme.oatmeal.opacity(0.8))
                        .lineLimit(1)
                }

                Spacer(minLength: 4)

                Button {
                    triggerSuggestedAction(action.kind)
                } label: {
                    Text(action.cta(locale: store.locale))
                        .font(.caption2.weight(.black))
                        .padding(.horizontal, 11)
                        .padding(.vertical, 8)
                        .background(AppTheme.terracotta)
                        .foregroundStyle(.white)
                        .clipShape(Capsule())
                }
                .buttonStyle(TactileButtonStyle())
            }
            .padding(11)
            .background(Color.black.opacity(0.22))
            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        }
        .padding(18)
        .background(AppTheme.heroGradient(for: store.profile.species))
        .clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous))
        .shadow(color: AppTheme.deepPine.opacity(0.22), radius: 16, x: 0, y: 8)
    }

    private func triggerSuggestedAction(_ kind: SuggestedActionKind) {
        switch kind {
        case .startWalk, .startPlay:
            if store.activeWalkSession == nil {
                store.startWalkOrPlay()
            } else {
                store.selectedTab = 1
            }
        case .logMeal:
            store.selectedTab = 2
        case .logWater:
            store.logWater()
        case .pottyBreak:
            store.logEvent(.peeOutdoor)
        case .cleanLitter:
            store.logLitterClean()
        case .startNap:
            store.logEvent(.napStart)
        case .vaccineAlert:
            store.selectedTab = 3
        case .celebrate:
            store.selectedTab = 1
        }
    }

    // MARK: - 4. Live Walk / Play Session Card

    private var liveWalkOrPlayCard: some View {
        let isCat = store.profile.species == .cat
        let activity = store.walkActivitySummary()

        return TimelineView(.periodic(from: .now, by: 1.0)) { context in
            if let session = store.activeWalkSession, session.petId == store.profile.id {
                activeSessionCard(session: session, now: context.date, isCat: isCat)
            } else {
                idleWalkOrPlayCard(activity: activity, isCat: isCat)
            }
        }
    }

    private func idleWalkOrPlayCard(activity: WalkActivitySummary, isCat: Bool) -> some View {
        let remainingMins = max(0, activity.dailyGoalMinutes - activity.todayMinutes)
        return VStack(spacing: 12) {
            HStack(spacing: 12) {
                ZStack {
                    CompanionProgressRing(
                        progress: activity.minutesProgress,
                        tint: AppTheme.terracotta,
                        trackColor: AppTheme.softSage,
                        lineWidth: 7,
                        size: 56
                    )
                    Text(isCat ? "🧶" : "🦮")
                        .font(.title3)
                }

                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 6) {
                        Text(isCat ? store.t("play.title") : store.t("walk.title"))
                            .font(.subheadline.weight(.black))
                            .foregroundStyle(AppTheme.deepPine)
                        if activity.walkStreakDays > 0 {
                            PillBadge("🔥 \(store.t("walk.streak", vars: ["days": "\(activity.walkStreakDays)"]))", tint: AppTheme.terracotta)
                        }
                    }

                    Text(remainingMins > 0
                         ? (store.locale == .tr
                            ? "\(activity.todayMinutes)/\(activity.dailyGoalMinutes) dk • \(remainingMins) dk hedef kaldı"
                            : "\(activity.todayMinutes)/\(activity.dailyGoalMinutes) min • \(remainingMins)m left today")
                         : (store.locale == .tr
                            ? "Günlük hedef tamamlandı! (\(activity.todayMinutes) dk) 🎉"
                            : "Daily goal crushed! (\(activity.todayMinutes)m today) 🎉"))
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(AppTheme.inkSecondary)
                }

                Spacer(minLength: 0)
            }

            HStack(spacing: 10) {
                Button {
                    store.startWalkOrPlay()
                } label: {
                    HStack(spacing: 7) {
                        Image(systemName: isCat ? "sparkles" : "figure.walk")
                            .font(.subheadline.weight(.bold))
                        Text(isCat ? store.t("play.start") : store.t("walk.start"))
                            .font(.subheadline.weight(.black))
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 13)
                    .background(AppTheme.terracotta)
                    .foregroundStyle(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
                    .shadow(color: AppTheme.terracotta.opacity(0.26), radius: 8, x: 0, y: 4)
                }
                .buttonStyle(TactileButtonStyle())

                Button {
                    if isCat {
                        store.logQuickPlay(minutes: 15)
                    } else {
                        store.logQuickWalk(minutes: 15)
                    }
                } label: {
                    Text(store.locale == .tr ? "+15 dk" : "+15m")
                        .font(.subheadline.weight(.black))
                        .padding(.horizontal, 16)
                        .padding(.vertical, 13)
                        .background(AppTheme.sageMuted)
                        .foregroundStyle(AppTheme.deepPine)
                        .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
                }
                .buttonStyle(TactileButtonStyle())
            }
        }
        .editorialCard()
    }

    private func activeSessionCard(session: ActiveWalkSession, now: Date, isCat: Bool) -> some View {
        let secs = session.elapsedSeconds(at: now)
        let distKm = session.estimatedDistanceKm(breed: store.currentBreed, at: now)
        let steps = session.estimatedSteps(at: now)

        return VStack(spacing: 14) {
            HStack {
                HStack(spacing: 6) {
                    Circle()
                        .fill(session.isPaused ? AppTheme.warmAmber : AppTheme.terracotta)
                        .frame(width: 9, height: 9)
                    Text(session.isPaused ? store.t("walk.pausedBadge") : store.t("walk.liveBadge"))
                        .font(.caption2.weight(.black))
                        .foregroundStyle(session.isPaused ? AppTheme.warmAmber : AppTheme.terracotta)
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 5)
                .background(Color.white.opacity(0.14))
                .clipShape(Capsule())

                Text(isCat ? store.t("play.title") : store.t("walk.title"))
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AppTheme.oatmeal)

                Spacer()

                Button {
                    store.cancelWalkOrPlay()
                } label: {
                    Text(store.t("walk.cancel"))
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(AppTheme.oatmeal.opacity(0.75))
                }
            }

            // Live Stopwatch & Telemetry
            HStack(alignment: .center, spacing: 14) {
                Text(MathUtils.formatCountdownSeconds(secs))
                    .font(.system(size: 38, weight: .black, design: .rounded))
                    .monospacedDigit()
                    .foregroundStyle(AppTheme.oatmeal)

                Spacer()

                if isCat {
                    VStack(alignment: .trailing, spacing: 2) {
                        Text("\(session.playBursts)")
                            .font(.system(.title3, design: .rounded).weight(.black))
                            .foregroundStyle(AppTheme.warmAmber)
                        Text(store.t("play.bursts"))
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(AppTheme.softSage)
                    }
                } else {
                    HStack(spacing: 14) {
                        VStack(alignment: .trailing, spacing: 2) {
                            Text("\(String(format: "%.2f", distKm)) km")
                                .font(.system(.subheadline, design: .rounded).weight(.black))
                                .foregroundStyle(AppTheme.warmAmber)
                            Text(store.t("walk.distance"))
                                .font(.system(size: 10, weight: .semibold))
                                .foregroundStyle(AppTheme.softSage)
                        }
                        VStack(alignment: .trailing, spacing: 2) {
                            Text("\(steps)")
                                .font(.system(.subheadline, design: .rounded).weight(.black))
                                .foregroundStyle(AppTheme.oatmeal)
                            Text(store.t("walk.steps"))
                                .font(.system(size: 10, weight: .semibold))
                                .foregroundStyle(AppTheme.softSage)
                        }
                    }
                }
            }

            // Quick Mid-Session Buttons
            HStack(spacing: 8) {
                if isCat {
                    midWalkChip(emoji: "🧶", label: store.t("play.logBurst")) {
                        store.logMidWalkPlayBurst()
                    }
                    midWalkChip(emoji: "💧", label: store.t("walk.logWater")) {
                        store.logMidWalkWater()
                    }
                } else {
                    midWalkChip(emoji: "💧", label: "\(store.t("walk.logPotty")) (\(session.pottyCount))") {
                        store.logMidWalkPotty()
                    }
                    midWalkChip(emoji: "🥤", label: "\(store.t("walk.logWater")) (\(session.waterCount))") {
                        store.logMidWalkWater()
                    }
                }
            }

            // Pause/Resume + Finish & Claim XP
            HStack(spacing: 10) {
                Button {
                    if session.isPaused {
                        store.resumeWalkOrPlay()
                    } else {
                        store.pauseWalkOrPlay()
                    }
                } label: {
                    Label(
                        session.isPaused ? store.t("walk.resume") : store.t("walk.pause"),
                        systemImage: session.isPaused ? "play.fill" : "pause.fill"
                    )
                    .font(.caption.weight(.black))
                    .padding(.horizontal, 16)
                    .padding(.vertical, 13)
                    .background(Color.white.opacity(0.16))
                    .foregroundStyle(AppTheme.oatmeal)
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                .buttonStyle(TactileButtonStyle())

                Button {
                    _ = store.finishWalkOrPlay()
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: "checkmark.seal.fill")
                        Text(store.t("walk.finish"))
                            .font(.subheadline.weight(.black))
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 13)
                    .background(AppTheme.terracotta)
                    .foregroundStyle(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                .buttonStyle(TactileButtonStyle())
            }
        }
        .padding(16)
        .background(AppTheme.deepPine)
        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 22, style: .continuous)
                .stroke(AppTheme.warmAmber.opacity(0.65), lineWidth: 1.5)
        )
        .shadow(color: AppTheme.deepPine.opacity(0.24), radius: 14, x: 0, y: 6)
    }

    private func midWalkChip(emoji: String, label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 5) {
                Text(emoji)
                Text(label)
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(AppTheme.oatmeal)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 9)
            .background(Color.white.opacity(0.12))
            .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
        }
        .buttonStyle(TactileButtonStyle())
    }

    // MARK: - 5. Daily Quests Card

    private var dailyQuestsCard: some View {
        let activity = store.walkActivitySummary()
        let doneCount = activity.dailyQuests.filter(\.isCompleted).count

        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(store.t("quests.title"))
                        .font(.headline.weight(.black))
                        .foregroundStyle(AppTheme.deepPine)
                    Text(store.t("quests.subtitle"))
                        .font(.caption2)
                        .foregroundStyle(AppTheme.inkSecondary)
                }
                Spacer()
                PillBadge(
                    store.t("quests.completedCount", vars: ["done": "\(doneCount)", "total": "\(activity.dailyQuests.count)"]),
                    tint: doneCount == activity.dailyQuests.count ? AppTheme.calmGreen : AppTheme.deepPine,
                    filled: doneCount == activity.dailyQuests.count
                )
            }

            VStack(spacing: 10) {
                ForEach(activity.dailyQuests) { quest in
                    VStack(alignment: .leading, spacing: 7) {
                        HStack(spacing: 10) {
                            Text(quest.emoji)
                                .font(.title3)
                                .frame(width: 34, height: 34)
                                .background(quest.isCompleted ? AppTheme.calmGreen.opacity(0.16) : AppTheme.sageMuted)
                                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))

                            VStack(alignment: .leading, spacing: 2) {
                                Text(quest.title(locale: store.locale))
                                    .font(.caption.weight(.black))
                                    .foregroundStyle(AppTheme.deepPine)
                                Text("\(quest.currentValue)/\(quest.targetValue) \(quest.unit(locale: store.locale))")
                                    .font(.system(size: 10, weight: .semibold))
                                    .foregroundStyle(AppTheme.inkSecondary)
                            }

                            Spacer()

                            if quest.isClaimed {
                                PillBadge(store.t("quests.claimed"), tint: AppTheme.calmGreen)
                            } else if quest.isCompleted {
                                Button {
                                    store.claimQuestReward(questId: quest.id)
                                } label: {
                                    Text(store.t("quests.claimCta", vars: ["xp": "\(quest.xpReward)"]))
                                        .font(.caption2.weight(.black))
                                        .padding(.horizontal, 11)
                                        .padding(.vertical, 6)
                                        .background(AppTheme.warmAmber)
                                        .foregroundStyle(AppTheme.deepPine)
                                        .clipShape(Capsule())
                                }
                                .buttonStyle(TactileButtonStyle())
                            } else {
                                PillBadge("+\(quest.xpReward) XP", tint: AppTheme.inkSecondary)
                            }
                        }

                        GeometryReader { geo in
                            ZStack(alignment: .leading) {
                                Capsule().fill(AppTheme.softSage).frame(height: 6)
                                Capsule()
                                    .fill(quest.isCompleted ? AppTheme.calmGreen : AppTheme.terracotta)
                                    .frame(width: max(8, geo.size.width * CGFloat(quest.progressFraction)), height: 6)
                            }
                        }
                        .frame(height: 6)
                    }
                    .padding(11)
                    .background(AppTheme.warmPaper)
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    .overlay(
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .stroke(quest.isCompleted && !quest.isClaimed ? AppTheme.warmAmber : AppTheme.border.opacity(0.5), lineWidth: 1)
                    )
                }
            }
        }
        .editorialCard()
    }

    // MARK: - 6. Species-Adapted 1-Tap Quick Log Grid

    private var quickLoggerGridCard: some View {
        let isCat = store.profile.species == .cat
        let isSleeping = store.napPrediction().isSleeping
        let actions: [(PetEventType, Color)] = isCat
            ? [
                (.playSession, AppTheme.warmAmber),
                (.meal, AppTheme.terracotta),
                (.water, AppTheme.hydrationBlue),
                (.treat, AppTheme.catPlum),
                (.litterClean, AppTheme.calmGreen),
                (.peeOutdoor, AppTheme.deepPine),
                (isSleeping ? .napEnd : .napStart, AppTheme.restIndigo),
                (.grooming, AppTheme.pineLight)
            ]
            : [
                (.walkEnd, AppTheme.calmGreen),
                (.meal, AppTheme.terracotta),
                (.water, AppTheme.hydrationBlue),
                (.treat, AppTheme.warmAmber),
                (.peeOutdoor, AppTheme.deepPine),
                (.poopOutdoor, AppTheme.pineLight),
                (isSleeping ? .napEnd : .napStart, AppTheme.restIndigo),
                (.peeIndoor, AppTheme.codeRed)
            ]

        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(store.t("logger.title"))
                    .font(.headline.weight(.black))
                    .foregroundStyle(AppTheme.deepPine)
                Spacer()
                Text(store.locale == .tr ? "1-Dokunuş + Geri Al" : "1-Tap + Undo")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(AppTheme.inkSecondary)
            }

            LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                ForEach(actions, id: \.0) { eventType, tint in
                    Button {
                        performQuickLog(eventType)
                    } label: {
                        HStack(spacing: 9) {
                            ZStack {
                                RoundedRectangle(cornerRadius: 11, style: .continuous)
                                    .fill(tint.opacity(0.14))
                                    .frame(width: 38, height: 38)
                                Text(eventType.emoji(for: store.profile.species))
                                    .font(.title3)
                            }

                            VStack(alignment: .leading, spacing: 2) {
                                Text(L10n.eventLabel(eventType, locale: store.locale, species: store.profile.species))
                                    .font(.caption.weight(.black))
                                    .foregroundStyle(AppTheme.ink)
                                    .lineLimit(1)
                                    .minimumScaleFactor(0.85)
                                Text(quickLogHint(eventType))
                                    .font(.system(size: 10, weight: .medium))
                                    .foregroundStyle(AppTheme.inkSecondary)
                                    .lineLimit(1)
                            }
                            Spacer(minLength: 0)
                        }
                        .padding(10)
                        .background(AppTheme.warmPaper)
                        .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
                        .overlay(
                            RoundedRectangle(cornerRadius: 15, style: .continuous)
                                .stroke(tint.opacity(0.24), lineWidth: 1)
                        )
                    }
                    .buttonStyle(TactileButtonStyle(scale: 0.95))
                }
            }
        }
        .editorialCard()
    }

    private func performQuickLog(_ type: PetEventType) {
        switch type {
        case .water: store.logWater()
        case .meal: store.logMeal()
        case .treat: store.logTreat()
        case .walkEnd: store.logQuickWalk(minutes: 15)
        case .playSession: store.logQuickPlay(minutes: 15)
        case .litterClean: store.logLitterClean()
        default: store.logEvent(type)
        }
    }

    private func quickLogHint(_ type: PetEventType) -> String {
        let isTR = store.locale == .tr
        let isCat = store.profile.species == .cat
        switch type {
        case .walkEnd: return isTR ? "+15 dk • +30 XP" : "+15m walk • +30 XP"
        case .playSession: return isTR ? "+15 dk oyun • +30 XP" : "+15m hunt • +30 XP"
        case .meal: return isTR ? "Ölçülü öğün kaydet" : "Log measured meal"
        case .water: return isCat ? (isTR ? "+50 ml sıvı" : "+50 ml hydration") : (isTR ? "+100 ml su" : "+100 ml water")
        case .treat: return isTR ? "Ödül kalorisi ekle" : "Log treat kcal"
        case .litterClean: return isTR ? "Tazeliği %100 yap" : "Reset freshness 100%"
        case .peeOutdoor: return isCat ? (isTR ? "Kum ziyareti" : "Litter visit") : (isTR ? "+22 XP • Sayacı sıfırla" : "+22 XP • Reset timer")
        case .poopOutdoor: return isTR ? "+22 XP • Halı korundu" : "+22 XP • Carpet saved"
        case .napStart: return isTR ? "Dinlenme sayacını aç" : "Start rest timer"
        case .napEnd: return isCat ? (isTR ? "Taze uyanış" : "Refreshed wakeup") : (isTR ? "5 dk Altın Pencere!" : "5m Golden Window!")
        case .grooming: return isTR ? "Tüy & tırnak bakımı" : "Brush & coat care"
        case .peeIndoor, .poopIndoor, .accident: return isTR ? "Kalibrasyonu ayarla" : "Recalibrates EMA"
        default: return ""
        }
    }

    // MARK: - 8. Dynamic Island Live Activity Control

    private var liveActivityControlCard: some View {
        let stats = store.companionStats()
        let tint = AppTheme.vitalityColor(score: stats.overallVitality)

        return HStack(spacing: 12) {
            HStack(spacing: 6) {
                Text(store.profile.avatarEmoji)
                    .font(.caption2)
                Circle()
                    .fill(tint)
                    .frame(width: 7, height: 7)
                Text("\(stats.overallVitality)%")
                    .font(.system(.caption2, design: .rounded).weight(.black))
                    .monospacedDigit()
                    .foregroundStyle(AppTheme.oatmeal)
            }
            .padding(.horizontal, 11)
            .padding(.vertical, 8)
            .background(Color.black)
            .clipShape(Capsule())

            VStack(alignment: .leading, spacing: 2) {
                Text(store.locale == .tr ? "Dynamic Island Canlı Takip" : "Dynamic Island Live Activity")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AppTheme.deepPine)
                Text(store.isLiveActivityActive
                     ? (store.locale == .tr ? "Canlılık & yürüyüş kilit ekranında" : "Live vitality & walks on Lock Screen")
                     : (store.locale == .tr ? "Kilit ekranında canlı takip başlat" : "Pin live stats & walk timer to Island"))
                    .font(.caption2)
                    .foregroundStyle(AppTheme.inkSecondary)
                    .lineLimit(1)
            }

            Spacer(minLength: 4)

            Button {
                store.toggleLiveActivity()
            } label: {
                Text(store.isLiveActivityActive
                     ? (store.locale == .tr ? "Aktif ✓" : "Live ✓")
                     : (store.locale == .tr ? "Başlat 🏝️" : "Start 🏝️"))
                    .font(.caption.weight(.black))
                    .padding(.horizontal, 12)
                    .padding(.vertical, 8)
                    .background(store.isLiveActivityActive ? AppTheme.calmGreen : AppTheme.deepPine)
                    .foregroundStyle(AppTheme.oatmeal)
                    .clipShape(Capsule())
            }
            .buttonStyle(TactileButtonStyle())
        }
        .editorialCard(padding: 12, cornerRadius: 20)
    }

    // MARK: - 9. Rest & Landshark / Zoomies Meter

    private var restMeterCard: some View {
        let nap = store.napPrediction()
        let species = store.profile.species
        let tint = AppTheme.color(for: nap.landsharkLevel)
        let progress = nap.isSleeping
            ? min(1.0, Double(nap.sleepMinutes) / Double(max(1, nap.suggestedNapMinutes)))
            : min(1.0, nap.wakeRatio)

        return VStack(alignment: .leading, spacing: 11) {
            HStack {
                HStack(spacing: 8) {
                    Text(nap.isSleeping ? "💤" : nap.landsharkLevel.emoji(for: species))
                        .font(.title2)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(store.t("nap.title"))
                            .font(.subheadline.weight(.black))
                            .foregroundStyle(AppTheme.deepPine)
                        Text(nap.isSleeping
                             ? store.t("nap.sleepingFor", vars: ["sleep": "\(nap.sleepMinutes)", "goal": "\(nap.suggestedNapMinutes)"])
                             : store.t("nap.awakeFor", vars: ["awake": "\(nap.awakeMinutes)", "max": "\(nap.maxWakeWindowMinutes)"]))
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(AppTheme.inkSecondary)
                    }
                }
                Spacer()
                PillBadge(
                    nap.isSleeping
                        ? (store.locale == .tr ? "UYKUDA" : "NAPPING")
                        : L10n.landsharkLabel(nap.landsharkLevel, locale: store.locale, species: species),
                    tint: nap.isSleeping ? AppTheme.calmGreen : tint,
                    filled: nap.landsharkLevel == .fullLandshark
                )
            }

            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(AppTheme.softSage).frame(height: 9)
                    Capsule()
                        .fill(nap.isSleeping ? AppTheme.calmGreen : tint)
                        .frame(width: max(12, geo.size.width * CGFloat(progress)), height: 9)
                }
            }
            .frame(height: 9)

            Text(L10n.landsharkTip(nap.landsharkLevel, locale: store.locale, species: species))
                .font(.caption)
                .foregroundStyle(AppTheme.ink)
                .padding(10)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(AppTheme.sageMuted)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))

            Button {
                store.logEvent(nap.isSleeping ? .napEnd : .napStart)
            } label: {
                HStack {
                    Image(systemName: nap.isSleeping ? "sun.max.fill" : "moon.zzz.fill")
                    Text(nap.isSleeping ? store.t("nap.endButton") : store.t("nap.startButton"))
                        .font(.subheadline.weight(.bold))
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 11)
                .background(nap.isSleeping ? AppTheme.terracotta : AppTheme.deepPine)
                .foregroundStyle(AppTheme.oatmeal)
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .buttonStyle(TactileButtonStyle())
        }
        .editorialCard()
    }

    // MARK: - 10. SOS Household Handoff Banner

    private var handoffBannerCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            if let claim = store.handoffClaim {
                HStack(spacing: 10) {
                    Text("🏃").font(.title2)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(store.t("handoff.claimedBy", vars: [
                            "name": claim.claimedBy,
                            "puppy": store.profile.name
                        ]))
                        .font(.subheadline.weight(.black))
                        .foregroundStyle(AppTheme.oatmeal)
                        Text(claim.claimedAt, style: .relative)
                            .font(.caption2)
                            .foregroundStyle(AppTheme.oatmeal.opacity(0.8))
                    }
                    Spacer()
                    Button(store.t("handoff.release")) {
                        store.releaseHandoff()
                    }
                    .font(.caption2.weight(.bold))
                    .padding(.horizontal, 10)
                    .padding(.vertical, 5)
                    .background(Color.white.opacity(0.18))
                    .foregroundStyle(AppTheme.oatmeal)
                    .clipShape(Capsule())
                }

                HStack(spacing: 10) {
                    Button {
                        store.completeHandoff(outdoorSuccess: true)
                    } label: {
                        Text(store.t("handoff.successOutdoor"))
                            .font(.caption.weight(.black))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 10)
                            .background(AppTheme.calmGreen)
                            .foregroundStyle(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                    }
                    .buttonStyle(TactileButtonStyle())

                    Button {
                        store.completeHandoff(outdoorSuccess: false)
                    } label: {
                        Text(store.t("handoff.oopsAccident"))
                            .font(.caption.weight(.black))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 10)
                            .background(AppTheme.terracotta)
                            .foregroundStyle(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                    }
                    .buttonStyle(TactileButtonStyle())
                }
            } else {
                HStack(spacing: 12) {
                    VStack(alignment: .leading, spacing: 3) {
                        Text(store.t("handoff.title").uppercased())
                            .font(.system(size: 10, weight: .black))
                            .tracking(0.8)
                            .foregroundStyle(AppTheme.terracotta)
                        Text(store.locale == .tr
                             ? "Bakım sırası sizdeyken aileye tek dokunuşla bildirin"
                             : "Claim care turn so family never double-feeds or walks")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(AppTheme.inkSecondary)
                    }

                    Spacer()

                    Button {
                        store.claimHandoff()
                    } label: {
                        Text(store.t("handoff.claimCta"))
                            .font(.caption.weight(.black))
                            .padding(.horizontal, 13)
                            .padding(.vertical, 10)
                            .background(AppTheme.terracotta)
                            .foregroundStyle(.white)
                            .clipShape(Capsule())
                    }
                    .buttonStyle(TactileButtonStyle())
                }
            }
        }
        .padding(14)
        .background(store.handoffClaim != nil ? AppTheme.deepPine : Color.white)
        .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .stroke(store.handoffClaim != nil ? AppTheme.deepPine : AppTheme.terracotta.opacity(0.35), lineWidth: 1.2)
        )
    }

    // MARK: - 11. Recent Activity Feed

    private var recentActivityCard: some View {
        let recent = Array(store.events.sorted { $0.timestamp > $1.timestamp }.prefix(6))

        return VStack(alignment: .leading, spacing: 10) {
            Text(store.locale == .tr ? "Son Aktiviteler" : "Recent Timeline")
                .font(.subheadline.weight(.black))
                .foregroundStyle(AppTheme.deepPine)

            if recent.isEmpty {
                Text(store.locale == .tr ? "İlk kaydı yukarıdaki hızlı butonlarla ekleyin." : "Tap any 1-Tap action above to start tracking.")
                    .font(.caption)
                    .foregroundStyle(AppTheme.inkSecondary)
            } else {
                ForEach(recent) { ev in
                    HStack(spacing: 10) {
                        Text(ev.type.emoji(for: store.profile.species))
                            .font(.title3)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(eventHeadline(ev))
                                .font(.caption.weight(.bold))
                                .foregroundStyle(AppTheme.ink)
                            Text("\(ev.actorName) • \(ev.timestamp.formatted(date: .omitted, time: .shortened))")
                                .font(.caption2)
                                .foregroundStyle(AppTheme.inkSecondary)
                        }
                        Spacer()
                        Button {
                            store.deleteEvent(id: ev.id)
                        } label: {
                            Image(systemName: "trash")
                                .font(.caption2)
                                .foregroundStyle(AppTheme.inkSecondary.opacity(0.6))
                        }
                    }
                    .padding(.vertical, 3)
                }
            }
        }
        .editorialCard()
    }

    private func eventHeadline(_ ev: PetEvent) -> String {
        let base = L10n.eventLabel(ev.type, locale: store.locale, species: store.profile.species)
        if let mins = ev.durationMinutes, ev.type.isWalkOrPlay {
            if let km = ev.distanceKm, km > 0 {
                return "\(base) • \(mins)\(store.t("common.minutes")) (\(String(format: "%.1f", km)) km)"
            }
            return "\(base) • \(mins) \(store.t("common.minutes"))"
        }
        if let ml = ev.waterMl, ev.type == .water {
            return "\(base) • +\(ml) ml"
        }
        if let g = ev.grams, let kcal = ev.kcal, (ev.type == .meal || ev.type == .treat) {
            return "\(base) • \(g)g (\(kcal) kcal)"
        }
        return base
    }
}
