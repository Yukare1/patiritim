import SwiftUI

public struct WatchStatsTabView: View {
    @Bindable var manager: WatchSessionManager
    @State private var showPetPicker = false

    private var snap: WatchPetSnapshot { manager.snapshot }
    private var isTR: Bool { snap.isTurkish }
    private var isCat: Bool { snap.species == .cat }

    public init(manager: WatchSessionManager) {
        self.manager = manager
    }

    public var body: some View {
        ScrollView {
            VStack(spacing: 10) {
                headerRow
                heroRingsCard
                if let title = snap.nextVaccineTitle,
                   let dueDays = snap.nextVaccineDueDays,
                   dueDays <= 14 {
                    vaccineAlertPill(title: title, dueDays: dueDays)
                }
                nextActionBanner
                statsGaugesSection
                syncFooter
            }
            .padding(.horizontal, 6)
            .padding(.bottom, 12)
        }
        .containerBackground(
            LinearGradient(
                colors: [WatchTheme.deepPine.opacity(0.95), WatchTheme.pineNight, .black],
                startPoint: .top,
                endPoint: .bottom
            ),
            for: .tabView
        )
        .sheet(isPresented: $showPetPicker) {
            WatchPetPickerSheet(manager: manager)
        }
    }

    // MARK: - Header

    private var headerRow: some View {
        Button {
            if snap.allPets.count > 1 {
                showPetPicker = true
            } else {
                manager.requestSync()
            }
        } label: {
            HStack(spacing: 6) {
                Text(snap.avatarEmoji)
                    .font(.title3)
                VStack(alignment: .leading, spacing: 1) {
                    HStack(spacing: 4) {
                        Text(snap.petName)
                            .font(.system(.headline, design: .rounded).weight(.bold))
                            .foregroundStyle(WatchTheme.oatmealText)
                            .lineLimit(1)
                        if snap.allPets.count > 1 {
                            Image(systemName: "chevron.down.circle.fill")
                                .font(.caption2)
                                .foregroundStyle(WatchTheme.softSage)
                        }
                    }
                    Text("\(snap.species.label(isTurkish: isTR)) • Lv.\(snap.bondLevel)")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(WatchTheme.softSage)
                        .lineLimit(1)
                }
                Spacer()
                HStack(spacing: 2) {
                    Text("🔥")
                        .font(.caption2)
                    Text("\(snap.walkStreakDays)")
                        .font(.system(.caption2, design: .rounded).weight(.bold))
                        .foregroundStyle(WatchTheme.warmAmber)
                }
                .padding(.horizontal, 6)
                .padding(.vertical, 3)
                .background(WatchTheme.warmAmber.opacity(0.18))
                .clipShape(Capsule())
            }
        }
        .buttonStyle(.plain)
    }

    // MARK: - Concentric Vitality & Activity Rings

    private var heroRingsCard: some View {
        VStack(spacing: 6) {
            ZStack {
                // Outer ring: Walk / Play Daily Goal
                Circle()
                    .stroke(WatchTheme.terracotta.opacity(0.22), lineWidth: 9)
                Circle()
                    .trim(from: 0, to: max(0.05, snap.walkGoalProgress))
                    .stroke(
                        AngularGradient(
                            colors: [WatchTheme.terracotta, WatchTheme.warmAmber],
                            center: .center
                        ),
                        style: StrokeStyle(lineWidth: 9, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))

                // Inner ring: Vitality Score
                Circle()
                    .inset(by: 12)
                    .stroke(WatchTheme.calmGreen.opacity(0.22), lineWidth: 7)
                Circle()
                    .inset(by: 12)
                    .trim(from: 0, to: max(0.05, Double(snap.vitalityScore) / 100.0))
                    .stroke(
                        WatchTheme.calmGreen,
                        style: StrokeStyle(lineWidth: 7, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))

                // Center readout
                VStack(spacing: 0) {
                    Text(snap.moodEmoji)
                        .font(.body)
                    Text("\(snap.vitalityScore)")
                        .font(.system(size: 26, weight: .black, design: .rounded))
                        .monospacedDigit()
                        .foregroundStyle(WatchTheme.oatmealText)
                    Text(isTR ? "CANLILIK" : "VITALITY")
                        .font(.system(size: 8, weight: .bold))
                        .foregroundStyle(WatchTheme.softSage)
                }
            }
            .frame(width: 112, height: 112)
            .padding(.top, 2)

            HStack(spacing: 8) {
                Label(
                    "\(snap.walkMinutesToday)/\(snap.walkGoalMinutes)\(isTR ? "dk" : "m")",
                    systemImage: isCat ? "sparkles" : "figure.walk"
                )
                .font(.system(size: 11, weight: .bold, design: .rounded))
                .foregroundStyle(WatchTheme.terracotta)

                Text("•")
                    .foregroundStyle(.secondary)

                Text(snap.moodTitle)
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(WatchTheme.oatmealText.opacity(0.9))
                    .lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 8)
        .padding(.horizontal, 8)
        .background(WatchTheme.cardSurface)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    // MARK: - Upcoming Vaccine Alert Pill (#8)

    private func vaccineAlertPill(title: String, dueDays: Int) -> some View {
        let isUrgent = dueDays <= 0
        let tint = isUrgent ? WatchTheme.codeRed : WatchTheme.warmAmber

        return HStack(spacing: 6) {
            Image(systemName: "syringe.fill")
                .font(.caption2.weight(.bold))
                .foregroundStyle(tint)
            Text(WatchTheme.vaccineBadgeText(title: title, dueDays: dueDays, isTR: isTR))
                .font(.system(size: 11, weight: .bold, design: .rounded))
                .foregroundStyle(WatchTheme.oatmealText)
                .lineLimit(2)
                .minimumScaleFactor(0.85)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 7)
        .background(tint.opacity(0.22))
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .stroke(tint.opacity(0.55), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }

    // MARK: - Smart Next-Action Coach

    private var nextActionBanner: some View {
        HStack(spacing: 7) {
            Image(systemName: snap.nextSuggestedSymbol)
                .font(.caption.weight(.bold))
                .foregroundStyle(WatchTheme.warmAmber)
                .frame(width: 20)
            Text(snap.nextSuggestedAction)
                .font(.system(size: 11, weight: .semibold))
                .foregroundStyle(WatchTheme.oatmealText)
                .lineLimit(2)
                .fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 7)
        .background(WatchTheme.pineSurface.opacity(0.95))
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }

    // MARK: - Compact 5-Stat Gauges

    private var statsGaugesSection: some View {
        VStack(spacing: 6) {
            ForEach(snap.stats) { stat in
                let tint = WatchTheme.color(for: stat.kind)
                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 5) {
                        Image(systemName: stat.symbolName)
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(tint)
                            .frame(width: 14)
                        Text(stat.shortLabel)
                            .font(.system(size: 11, weight: .bold))
                            .foregroundStyle(WatchTheme.oatmealText)
                            .lineLimit(1)
                        Spacer()
                        Text(stat.detailText)
                            .font(.system(size: 10, weight: .semibold, design: .rounded))
                            .foregroundStyle(WatchTheme.softSage)
                            .lineLimit(1)
                    }

                    GeometryReader { geo in
                        ZStack(alignment: .leading) {
                            Capsule()
                                .fill(Color.white.opacity(0.12))
                            Capsule()
                                .fill(tint)
                                .frame(width: max(6, geo.size.width * CGFloat(stat.valuePercent) / 100.0))
                        }
                    }
                    .frame(height: 5)
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 6)
                .background(WatchTheme.cardSurface)
                .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
            }
        }
    }

    // MARK: - Sync Status Footer

    private var syncFooter: some View {
        Button {
            manager.requestSync()
        } label: {
            HStack(spacing: 5) {
                Circle()
                    .fill(manager.isPhoneReachable ? WatchTheme.calmGreen : WatchTheme.warmAmber)
                    .frame(width: 6, height: 6)
                Text(
                    manager.isPhoneReachable
                        ? (isTR ? "iPhone Bağlı" : "iPhone Live")
                        : (isTR ? "Senkronize Et" : "Tap to Sync")
                )
                .font(.system(size: 10, weight: .semibold))
                .foregroundStyle(WatchTheme.softSage)
                Spacer()
                Image(systemName: "arrow.triangle.2.circlepath")
                    .font(.system(size: 10, weight: .bold))
                    .foregroundStyle(WatchTheme.softSage)
            }
            .padding(.horizontal, 9)
            .padding(.vertical, 6)
            .background(Color.white.opacity(0.06))
            .clipShape(Capsule())
        }
        .buttonStyle(.plain)
    }
}

// MARK: - Multi-Pet Switcher Sheet (Dog & Cat)

private struct WatchPetPickerSheet: View {
    @Bindable var manager: WatchSessionManager
    @Environment(\.dismiss) private var dismiss

    private var isTR: Bool { manager.snapshot.isTurkish }

    var body: some View {
        List {
            ForEach(manager.snapshot.allPets) { pet in
                Button {
                    manager.selectPet(pet)
                    dismiss()
                } label: {
                    HStack(spacing: 8) {
                        Text(pet.avatarEmoji)
                            .font(.title3)
                        VStack(alignment: .leading, spacing: 1) {
                            Text(pet.name)
                                .font(.headline)
                            Text("\(pet.breedName) • ✨\(pet.vitalityScore)")
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                                .lineLimit(1)
                        }
                        Spacer()
                        if pet.id == manager.snapshot.petId {
                            Image(systemName: "checkmark.circle.fill")
                                .foregroundStyle(WatchTheme.calmGreen)
                        }
                    }
                }
            }
        }
        .navigationTitle(isTR ? "Evcil Seç" : "Switch Pet")
    }
}
