import SwiftUI
import UIKit

// MARK: - Tab 4: Pack, Multi-Pet Manager, Apple Watch Companion & Smart Reminders Hub

public struct PackSettingsView: View {
    @Bindable var store: AppStore
    @State private var purchases = PurchaseManager.shared
    @State private var watchSync = WatchSyncManager.shared

    @State private var joinCodeInput: String = ""
    @State private var joinStatus: String? = nil
    @State private var partnerCodeInput: String = ""
    @State private var partnerStatus: String? = nil
    @State private var copiedInvite: Bool = false
    @State private var showAddPetSheet: Bool = false

    public init(store: AppStore) {
        self.store = store
    }

    public var body: some View {
        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 16) {
                        HStack {
                            VStack(alignment: .leading, spacing: 3) {
                                Text(store.t("pack.title"))
                                    .font(.system(size: 25, weight: .black, design: .rounded))
                                    .foregroundStyle(AppTheme.deepPine)
                                Text(store.t("pack.subtitle"))
                                    .font(.caption)
                                    .foregroundStyle(AppTheme.inkSecondary)
                            }
                            Spacer()
                        }

                        // 1. Apple Watch Companion Status & Sync Card
                        appleWatchCard

                        // 2. Multi-Pet Management (Dogs & Cats)
                        multiPetManagementCard

                        // 3. Smart Reminders Hub (Walks/Play, Meals, Hydration, Potty/Litter, Naps, Vaccine Dates #8)
                        smartRemindersHubCard

                        // 4. 6-Char Household Invite Code Card
                        inviteCodeCard

                        // 5. Pack Members & Recent Care Activity
                        packFeedCard

                        // 6. Breeder / Shelter / Vet Partner Code Card
                        breederCodeCard

                        // 7. Language, StoreKit 2 Pro & Data Preferences
                        preferencesCard
                    }
                    .padding(.horizontal, 16)
                    .padding(.top, 10)
                    .padding(.bottom, 96)
                }
            }
            .navigationBarHidden(true)
            .sheet(isPresented: $showAddPetSheet) {
                AddPetSheetView(store: store)
            }
        }
    }

    // MARK: - 1. Apple Watch Companion Status Card

    private var appleWatchCard: some View {
        let statusTint: Color = watchSync.isReachable
            ? AppTheme.calmGreen
            : (watchSync.isPaired ? AppTheme.warmAmber : AppTheme.softSage)

        return VStack(alignment: .leading, spacing: 13) {
            HStack(spacing: 12) {
                ZStack {
                    RoundedRectangle(cornerRadius: 15, style: .continuous)
                        .fill(Color.white.opacity(0.14))
                        .frame(width: 50, height: 50)
                    Image(systemName: "applewatch.radiowaves.left.and.right")
                        .font(.title2.weight(.bold))
                        .foregroundStyle(AppTheme.warmAmber)
                }

                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 6) {
                        Text(store.t("watch.title"))
                            .font(.headline.weight(.black))
                            .foregroundStyle(AppTheme.oatmeal)
                        PillBadge(
                            watchSync.isReachable
                                ? store.t("watch.reachable")
                                : (watchSync.isPaired ? store.t("watch.paired") : store.t("watch.backgroundReady")),
                            tint: statusTint,
                            filled: watchSync.isReachable
                        )
                    }

                    Text(watchSync.statusSummary(locale: store.locale))
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(AppTheme.softSage)
                }
                Spacer(minLength: 0)
            }

            // Watch Features Overview Pills
            HStack(spacing: 8) {
                watchFeaturePill(icon: "circle.dashed", text: store.locale == .tr ? "Canlı Halkalar" : "Live Rings")
                watchFeaturePill(icon: "stopwatch.fill", text: store.locale == .tr ? "Yürüyüş/Oyun" : "Walk/Play")
                watchFeaturePill(icon: "hand.tap.fill", text: store.locale == .tr ? "1-Dokunuş" : "Quick Log")
            }

            HStack {
                if let lastSync = watchSync.lastSyncedAt {
                    Text("\(store.t("watch.lastSync")): \(lastSync.formatted(date: .omitted, time: .shortened))")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(AppTheme.oatmeal.opacity(0.8))
                } else {
                    Text(store.t("watch.features"))
                        .font(.caption2)
                        .foregroundStyle(AppTheme.oatmeal.opacity(0.8))
                        .lineLimit(1)
                }

                Spacer()

                Button {
                    store.syncToWatchNow(showConfirmationToast: true)
                } label: {
                    Label(store.t("watch.syncNow"), systemImage: "arrow.triangle.2.circlepath")
                        .font(.caption.weight(.black))
                        .padding(.horizontal, 13)
                        .padding(.vertical, 9)
                        .background(AppTheme.warmAmber)
                        .foregroundStyle(AppTheme.deepPine)
                        .clipShape(Capsule())
                }
                .buttonStyle(TactileButtonStyle())
            }
        }
        .padding(16)
        .background(AppTheme.heroGradient(for: store.profile.species))
        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
        .shadow(color: AppTheme.deepPine.opacity(0.18), radius: 12, x: 0, y: 5)
    }

    private func watchFeaturePill(icon: String, text: String) -> some View {
        HStack(spacing: 4) {
            Image(systemName: icon)
                .font(.system(size: 10, weight: .bold))
                .foregroundStyle(AppTheme.warmAmber)
            Text(text)
                .font(.system(size: 10, weight: .bold))
                .foregroundStyle(AppTheme.oatmeal)
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 7)
        .background(Color.white.opacity(0.11))
        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
    }

    // MARK: - 2. Multi-Pet Management Card

    private var multiPetManagementCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(store.t("pet.switcherTitle"))
                        .font(.headline.weight(.black))
                        .foregroundStyle(AppTheme.deepPine)
                    Text(store.locale == .tr ? "Aynı hesapta birden fazla kedi ve köpek yönetin" : "Manage multiple dogs & cats side by side")
                        .font(.caption2)
                        .foregroundStyle(AppTheme.inkSecondary)
                }
                Spacer()
                Button {
                    showAddPetSheet = true
                } label: {
                    Text(store.t("pet.addPetShort"))
                        .font(.caption.weight(.black))
                        .padding(.horizontal, 11)
                        .padding(.vertical, 7)
                        .background(AppTheme.terracotta)
                        .foregroundStyle(.white)
                        .clipShape(Capsule())
                }
                .buttonStyle(TactileButtonStyle())
            }

            VStack(spacing: 8) {
                ForEach(store.pets) { pet in
                    let isActive = pet.id == store.activePetId
                    let breed = BreedsDatabase.breed(for: pet.breedId)
                    HStack(spacing: 11) {
                        Button {
                            store.selectPet(id: pet.id)
                        } label: {
                            HStack(spacing: 10) {
                                Text(pet.avatarEmoji)
                                    .font(.title2)
                                    .frame(width: 42, height: 42)
                                    .background(isActive ? AppTheme.deepPine : AppTheme.sageMuted)
                                    .clipShape(Circle())

                                VStack(alignment: .leading, spacing: 2) {
                                    HStack(spacing: 6) {
                                        Text(pet.name)
                                            .font(.subheadline.weight(.black))
                                            .foregroundStyle(AppTheme.deepPine)
                                        PillBadge(
                                            pet.species.displayName(locale: store.locale),
                                            tint: AppTheme.speciesAccent(for: pet.species)
                                        )
                                        if isActive {
                                            PillBadge(store.t("pet.activeBadge"), tint: AppTheme.calmGreen, filled: true)
                                        }
                                    }
                                    Text("\(breed.displayName(locale: store.locale)) • \(pet.ageDisplay(locale: store.locale)) • \(String(format: "%.1f", pet.currentWeightKg)) kg")
                                        .font(.caption2)
                                        .foregroundStyle(AppTheme.inkSecondary)
                                }
                                Spacer(minLength: 0)
                            }
                        }
                        .buttonStyle(.plain)

                        if store.pets.count > 1 {
                            Button {
                                store.deletePet(id: pet.id)
                            } label: {
                                Image(systemName: "trash")
                                    .font(.caption)
                                    .foregroundStyle(AppTheme.codeRed.opacity(0.75))
                                    .padding(8)
                            }
                        }
                    }
                    .padding(10)
                    .background(isActive ? AppTheme.sageMuted : AppTheme.warmPaper)
                    .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
                    .overlay(
                        RoundedRectangle(cornerRadius: 15, style: .continuous)
                            .stroke(isActive ? AppTheme.deepPine.opacity(0.5) : AppTheme.border.opacity(0.55), lineWidth: 1)
                    )
                }
            }
        }
        .editorialCard()
    }

    // MARK: - 3. Smart Reminders Hub Card

    private var smartRemindersHubCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(store.t("reminders.title"))
                    .font(.headline.weight(.black))
                    .foregroundStyle(AppTheme.deepPine)
                Spacer()
                PillBadge(
                    "\(MathUtils.formatMinutesToTime(store.reminders.quietHoursStartMinutes))–\(MathUtils.formatMinutesToTime(store.reminders.quietHoursEndMinutes))",
                    tint: AppTheme.restIndigo
                )
            }

            Toggle(isOn: $store.notificationsEnabled) {
                Label(store.t("reminders.master"), systemImage: "bell.badge.fill")
                    .font(.subheadline.weight(.black))
                    .foregroundStyle(AppTheme.deepPine)
            }
            .tint(AppTheme.deepPine)

            if store.notificationsEnabled {
                Divider()

                reminderToggleRow(
                    icon: store.profile.species == .cat ? "sparkles" : "figure.walk",
                    title: store.t("reminders.walks"),
                    isOn: Binding(
                        get: { store.reminders.walkRemindersEnabled },
                        set: { val in store.updateReminders { $0.walkRemindersEnabled = val } }
                    )
                )
                reminderToggleRow(
                    icon: "fork.knife",
                    title: store.t("reminders.meals"),
                    isOn: Binding(
                        get: { store.reminders.mealRemindersEnabled },
                        set: { val in store.updateReminders { $0.mealRemindersEnabled = val } }
                    )
                )
                reminderToggleRow(
                    icon: "drop.fill",
                    title: store.t("reminders.hydration"),
                    isOn: Binding(
                        get: { store.reminders.hydrationRemindersEnabled },
                        set: { val in store.updateReminders { $0.hydrationRemindersEnabled = val } }
                    )
                )
                reminderToggleRow(
                    icon: "pawprint.fill",
                    title: store.t("reminders.pottyLitter"),
                    isOn: Binding(
                        get: { store.reminders.pottyOrLitterRemindersEnabled },
                        set: { val in store.updateReminders { $0.pottyOrLitterRemindersEnabled = val } }
                    )
                )
                reminderToggleRow(
                    icon: "moon.zzz.fill",
                    title: store.t("reminders.naps"),
                    isOn: Binding(
                        get: { store.reminders.napRemindersEnabled },
                        set: { val in store.updateReminders { $0.napRemindersEnabled = val } }
                    )
                )
                reminderToggleRow(
                    icon: "syringe.fill",
                    title: store.t("reminders.vaccines"),
                    isOn: Binding(
                        get: { store.reminders.vaccineRemindersEnabled },
                        set: { val in store.updateReminders { $0.vaccineRemindersEnabled = val } }
                    )
                )
            }
        }
        .editorialCard()
    }

    private func reminderToggleRow(icon: String, title: String, isOn: Binding<Bool>) -> some View {
        Toggle(isOn: isOn) {
            Label(title, systemImage: icon)
                .font(.caption.weight(.bold))
                .foregroundStyle(AppTheme.ink)
        }
        .tint(AppTheme.terracotta)
    }

    // MARK: - 4. 6-Char Household Invite Code

    private var inviteCodeCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(store.t("pack.yourCode").uppercased())
                .font(.system(size: 10, weight: .black))
                .tracking(1.0)
                .foregroundStyle(AppTheme.softSage)

            HStack {
                Text(store.inviteCode)
                    .font(.system(size: 30, weight: .black, design: .monospaced))
                    .tracking(4)
                    .foregroundStyle(AppTheme.oatmeal)

                Spacer()

                Button {
                    UIPasteboard.general.string = store.inviteCode
                    HapticsManager.shared.gentleTap()
                    copiedInvite = true
                    Task {
                        try? await Task.sleep(for: .seconds(2))
                        copiedInvite = false
                    }
                } label: {
                    Label(copiedInvite ? store.t("common.copied") : store.t("common.copy"), systemImage: copiedInvite ? "checkmark" : "doc.on.doc")
                        .font(.caption.weight(.black))
                        .padding(.horizontal, 12)
                        .padding(.vertical, 8)
                        .background(AppTheme.warmAmber)
                        .foregroundStyle(AppTheme.deepPine)
                        .clipShape(Capsule())
                }

                Button {
                    store.regenerateInviteCode()
                } label: {
                    Image(systemName: "arrow.triangle.2.circlepath")
                        .font(.subheadline.weight(.bold))
                        .foregroundStyle(AppTheme.oatmeal)
                        .padding(8)
                        .background(Color.white.opacity(0.14))
                        .clipShape(Circle())
                }
            }

            HStack(spacing: 8) {
                TextField(store.t("pack.joinPlaceholder"), text: $joinCodeInput)
                    .textInputAutocapitalization(.characters)
                    .font(.subheadline.weight(.bold))
                    .padding(10)
                    .background(Color.white)
                    .foregroundStyle(AppTheme.ink)
                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))

                Button(store.t("pack.joinCta")) {
                    let ok = store.joinPack(code: joinCodeInput)
                    joinStatus = ok
                        ? (store.locale == .tr ? "Sürü bağlandı ✓" : "Pack linked ✓")
                        : (store.locale == .tr ? "Geçerli 6 haneli kod girin" : "Enter a valid 6-char code")
                    if ok { joinCodeInput = "" }
                }
                .font(.caption.weight(.black))
                .padding(.horizontal, 14)
                .padding(.vertical, 11)
                .background(AppTheme.terracotta)
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            }

            if let status = joinStatus {
                Text(status)
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(AppTheme.warmAmber)
            }
        }
        .padding(16)
        .background(AppTheme.deepPine)
        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
    }

    // MARK: - 5. Pack Members & Care Activity Feed

    private var packFeedCard: some View {
        let recent = Array(store.events.sorted { $0.timestamp > $1.timestamp }.prefix(5))

        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(store.t("pack.feedTitle"))
                    .font(.headline.weight(.black))
                    .foregroundStyle(AppTheme.deepPine)
                Spacer()
                if let joined = store.joinedPackCode {
                    PillBadge("Pack \(joined)", tint: AppTheme.calmGreen)
                }
            }

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 10) {
                    ForEach(store.packMembers) { member in
                        HStack(spacing: 8) {
                            Text(member.emoji)
                            VStack(alignment: .leading, spacing: 1) {
                                Text(member.name)
                                    .font(.caption.weight(.bold))
                                    .foregroundStyle(AppTheme.deepPine)
                                Text(store.locale == .tr ? member.roleTR : member.roleEN)
                                    .font(.system(size: 10))
                                    .foregroundStyle(AppTheme.inkSecondary)
                            }
                        }
                        .padding(.horizontal, 11)
                        .padding(.vertical, 8)
                        .background(AppTheme.sageMuted)
                        .clipShape(Capsule())
                    }
                }
            }

            if let partner = store.packMembers.last, partner.name != "You" && partner.name != "Sen" {
                Button {
                    store.claimHandoff(by: partner.name)
                    store.selectedTab = 0
                } label: {
                    HStack {
                        Image(systemName: "figure.walk")
                        Text(store.locale == .tr
                             ? "\(partner.name) ilgileniyor olarak test et"
                             : "Simulate \(partner.name) claiming care turn")
                            .font(.caption.weight(.bold))
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 9)
                    .background(AppTheme.softSage)
                    .foregroundStyle(AppTheme.deepPine)
                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                }
                .buttonStyle(TactileButtonStyle())
            }

            ForEach(recent) { ev in
                HStack(spacing: 10) {
                    Text(ev.type.emoji(for: store.profile.species))
                    VStack(alignment: .leading, spacing: 1) {
                        Text("\(ev.actorName) • \(L10n.eventLabel(ev.type, locale: store.locale, species: store.profile.species))")
                            .font(.caption.weight(.bold))
                            .foregroundStyle(AppTheme.ink)
                        Text(ev.timestamp.formatted(date: .abbreviated, time: .shortened))
                            .font(.caption2)
                            .foregroundStyle(AppTheme.inkSecondary)
                    }
                    Spacer()
                }
                .padding(.vertical, 2)
            }
        }
        .editorialCard()
    }

    // MARK: - 6. Breeder / Shelter / Vet Partner Code

    private var breederCodeCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text(store.t("settings.breederCode"))
                    .font(.subheadline.weight(.black))
                    .foregroundStyle(AppTheme.deepPine)
                Spacer()
                if let active = store.activePartnerCode {
                    PillBadge("🎁 \(active)", tint: AppTheme.calmGreen, filled: true)
                }
            }

            HStack(spacing: 8) {
                TextField(store.t("settings.breederPlaceholder"), text: $partnerCodeInput)
                    .textInputAutocapitalization(.characters)
                    .font(.subheadline.weight(.bold))
                    .padding(11)
                    .background(AppTheme.warmPaper)
                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(AppTheme.border, lineWidth: 1))

                Button(store.t("settings.applyCode")) {
                    let ok = store.applyPartnerPromoCode(partnerCodeInput)
                    partnerStatus = ok
                        ? (store.locale == .tr ? "30 Gün Pro hediye açıldı! 🎉" : "30 Days Free Pro unlocked! 🎉")
                        : (store.locale == .tr ? "En az 5 karakterlik partner kodu girin (ör. PATI30)" : "Try a partner code like SUNSHINE30 or RESCUE30")
                    if ok { partnerCodeInput = "" }
                }
                .font(.caption.weight(.black))
                .padding(.horizontal, 12)
                .padding(.vertical, 12)
                .background(AppTheme.deepPine)
                .foregroundStyle(AppTheme.oatmeal)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            }

            if let partnerStatus {
                Text(partnerStatus)
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(AppTheme.calmGreen)
            }
        }
        .editorialCard()
    }

    // MARK: - 7. Language, StoreKit 2 & Data Preferences

    private var preferencesCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(store.t("settings.title"))
                .font(.headline.weight(.black))
                .foregroundStyle(AppTheme.deepPine)

            VStack(alignment: .leading, spacing: 6) {
                Text(store.t("settings.language"))
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AppTheme.inkSecondary)
                Picker("", selection: $store.locale) {
                    Text("🇬🇧 English (PawPulse)").tag(AppLocale.en)
                    Text("🇹🇷 Türkçe (PatiRitim)").tag(AppLocale.tr)
                }
                .pickerStyle(.segmented)
            }

            Divider()

            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(store.t("settings.planSandbox"))
                        .font(.subheadline.weight(.bold))
                        .foregroundStyle(AppTheme.deepPine)
                    Text(purchases.isProUnlocked
                         ? (store.locale == .tr ? "Pro özellikler açık (StoreKit 2 / Sandbox)" : "Pro unlocked (StoreKit 2 / Sandbox)")
                         : (store.locale == .tr ? "Ücretsiz Başlangıç modu" : "Free Starter tier"))
                        .font(.caption2)
                        .foregroundStyle(AppTheme.inkSecondary)
                }
                Spacer()
                Toggle("", isOn: $purchases.sandboxProOverride)
                    .labelsHidden()
                    .tint(AppTheme.terracotta)
            }

            Button {
                store.showPaywallSheet = true
            } label: {
                HStack {
                    Image(systemName: "crown.fill")
                    Text(store.locale == .tr ? "PatiRitim Pro Planlarını Gör" : "View PawPulse Pro Plans")
                        .font(.subheadline.weight(.bold))
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 12)
                .background(AppTheme.terracotta)
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .buttonStyle(TactileButtonStyle())

            Divider()

            HStack(spacing: 10) {
                ShareLink(item: store.exportJsonString()) {
                    Label(store.t("settings.exportJson"), systemImage: "square.and.arrow.up")
                        .font(.caption.weight(.bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 11)
                        .background(AppTheme.sageMuted)
                        .foregroundStyle(AppTheme.deepPine)
                        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                }

                Button {
                    store.replayOnboarding()
                } label: {
                    Label(store.t("settings.replayOnboarding"), systemImage: "arrow.counterclockwise")
                        .font(.caption.weight(.bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 11)
                        .background(AppTheme.sageMuted)
                        .foregroundStyle(AppTheme.terracotta)
                        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                }
            }
        }
        .editorialCard()
    }
}
