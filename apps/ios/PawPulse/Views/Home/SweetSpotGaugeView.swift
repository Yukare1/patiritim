import SwiftUI

// MARK: - Species-Aware Live SweetSpot™ Potty Countdown (Dogs) & Litter Freshness Gauge (Cats)

public struct SweetSpotGaugeView: View {
    @Bindable var store: AppStore
    @State private var pulseExpanded: Bool = false

    public init(store: AppStore) {
        self.store = store
    }

    public var body: some View {
        TimelineView(.periodic(from: .now, by: 1.0)) { context in
            let now = context.date
            let prediction = store.pottyPrediction(at: now)
            let isCat = store.profile.species == .cat

            if isCat {
                catLitterFreshnessCard(prediction: prediction)
            } else {
                dogPottyCountdownCard(prediction: prediction)
            }
        }
        .onAppear {
            withAnimation(.easeInOut(duration: 1.4).repeatForever(autoreverses: true)) {
                pulseExpanded = true
            }
        }
    }

    // MARK: - Cat Litter Box Freshness Mode

    private func catLitterFreshnessCard(prediction: PottyPrediction) -> some View {
        let stateColor = AppTheme.color(for: prediction.state)
        let freshness = max(5, 100 - prediction.riskPercent)
        let hoursText: String = {
            if let hrs = prediction.hoursSinceLitterClean {
                return store.locale == .tr
                    ? "\(String(format: "%.1f", hrs)) sa önce temizlendi"
                    : "Cleaned \(String(format: "%.1f", hrs))h ago"
            }
            return store.locale == .tr ? "Bugün temizlik bekleniyor" : "Ready for daily scoop"
        }()

        return VStack(spacing: 14) {
            HStack {
                HStack(spacing: 6) {
                    Circle().fill(stateColor).frame(width: 9, height: 9)
                    Text(L10n.pottyStateLabel(prediction.state, locale: store.locale, species: .cat))
                        .font(.caption.weight(.black))
                        .foregroundStyle(stateColor)
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 5)
                .background(stateColor.opacity(0.14))
                .clipShape(Capsule())

                Spacer()

                PillBadge(
                    store.t("litter.visitsToday", vars: ["count": "\(prediction.litterVisitsToday)"]),
                    tint: AppTheme.restIndigo
                )
            }

            HStack(spacing: 16) {
                ZStack {
                    CompanionProgressRing(
                        progress: Double(freshness) / 100.0,
                        tint: stateColor,
                        trackColor: AppTheme.softSage,
                        lineWidth: 11,
                        size: 94
                    )
                    VStack(spacing: 1) {
                        Text("\(freshness)%")
                            .font(.system(.title3, design: .rounded).weight(.black))
                            .foregroundStyle(AppTheme.deepPine)
                        Text(store.locale == .tr ? "Tazelik" : "Fresh")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(AppTheme.inkSecondary)
                    }
                }

                VStack(alignment: .leading, spacing: 6) {
                    Text(store.t("litter.title"))
                        .font(.headline.weight(.black))
                        .foregroundStyle(AppTheme.deepPine)
                    Text(hoursText)
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(AppTheme.inkSecondary)

                    Button {
                        store.logLitterClean()
                    } label: {
                        HStack(spacing: 6) {
                            Image(systemName: "wand.and.stars")
                            Text(store.t("litter.scoopCta"))
                                .font(.caption.weight(.black))
                        }
                        .padding(.horizontal, 14)
                        .padding(.vertical, 9)
                        .background(AppTheme.deepPine)
                        .foregroundStyle(AppTheme.oatmeal)
                        .clipShape(Capsule())
                    }
                    .buttonStyle(TactileButtonStyle())
                }
                Spacer(minLength: 0)
            }
        }
        .editorialCard(padding: 16, cornerRadius: 22)
    }

    // MARK: - Dog SweetSpot™ Potty Countdown Mode

    private func dogPottyCountdownCard(prediction: PottyPrediction) -> some View {
        let stateColor = AppTheme.color(for: prediction.state)
        let triggerText = L10n.triggerLabel(
            prediction.activeTriggerReason,
            locale: store.locale,
            ageMinutes: prediction.triggerAgeMinutes
        )
        let isUrgent = prediction.state == .golden || prediction.state == .codeRed

        return VStack(spacing: 14) {
            HStack {
                HStack(spacing: 6) {
                    Circle().fill(stateColor).frame(width: 9, height: 9)
                    Text(prediction.isSleeping
                         ? store.t("potty.state.sleeping")
                         : L10n.pottyStateLabel(prediction.state, locale: store.locale, species: .dog))
                        .font(.caption.weight(.black))
                        .foregroundStyle(stateColor)
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 5)
                .background(stateColor.opacity(0.14))
                .clipShape(Capsule())

                Spacer()

                if prediction.calibrationSampleCount >= 2 {
                    PillBadge(
                        store.t("potty.calibratedBadge", vars: ["multiplier": String(format: "%.2f", prediction.calibratedMultiplier)]),
                        tint: AppTheme.deepPine
                    )
                } else {
                    PillBadge(
                        store.t("potty.learningBadge", vars: ["count": "\(prediction.calibrationSampleCount)"]),
                        tint: AppTheme.inkSecondary
                    )
                }
            }

            HStack(spacing: 16) {
                ZStack {
                    if isUrgent {
                        Circle()
                            .stroke(stateColor.opacity(pulseExpanded ? 0.04 : 0.25), lineWidth: 10)
                            .frame(width: 124, height: 124)
                            .scaleEffect(pulseExpanded ? 1.07 : 0.98)
                    }

                    CompanionProgressRing(
                        progress: Double(min(100, max(6, prediction.riskPercent))) / 100.0,
                        tint: stateColor,
                        trackColor: AppTheme.softSage,
                        lineWidth: 12,
                        size: 112
                    )

                    VStack(spacing: 2) {
                        if prediction.secondsUntilPee > 0 {
                            Text(MathUtils.formatCountdownSeconds(prediction.secondsUntilPee))
                                .font(.system(size: 22, weight: .black, design: .rounded))
                                .monospacedDigit()
                                .foregroundStyle(AppTheme.deepPine)
                        } else {
                            Text(store.locale == .tr ? "ŞİMDİ!" : "GO NOW!")
                                .font(.system(size: 18, weight: .black, design: .rounded))
                                .foregroundStyle(AppTheme.codeRed)
                        }
                        Text("\(prediction.riskPercent)% risk")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(stateColor)
                    }
                }

                VStack(alignment: .leading, spacing: 8) {
                    Text(store.t("potty.nextPee"))
                        .font(.subheadline.weight(.black))
                        .foregroundStyle(AppTheme.deepPine)

                    HStack(spacing: 6) {
                        Image(systemName: triggerIcon(prediction.activeTriggerReason))
                            .font(.caption.weight(.bold))
                            .foregroundStyle(stateColor)
                        Text(triggerText)
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(AppTheme.ink)
                            .lineLimit(2)
                    }
                    .padding(.horizontal, 10)
                    .padding(.vertical, 7)
                    .background(stateColor.opacity(0.10))
                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))

                    HStack(spacing: 8) {
                        Label(
                            prediction.minutesUntilPoop > 0
                                ? MathUtils.formatDurationMinutes(prediction.minutesUntilPoop, locale: store.locale)
                                : (store.locale == .tr ? "Yakın!" : "Due!"),
                            systemImage: "leaf.fill"
                        )
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(AppTheme.inkSecondary)

                        Text("•").foregroundStyle(AppTheme.border)

                        Label(
                            MathUtils.formatDurationMinutes(prediction.effectiveIntervalMinutes, locale: store.locale),
                            systemImage: "clock.fill"
                        )
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(AppTheme.inkSecondary)
                    }
                }
                Spacer(minLength: 0)
            }
        }
        .editorialCard(padding: 16, cornerRadius: 22)
    }

    private func triggerIcon(_ reason: TriggerReason) -> String {
        switch reason {
        case .wokeFromNap: return "sunrise.fill"
        case .drankWater: return "drop.fill"
        case .ateMeal: return "fork.knife"
        case .finishedPlay: return "tennisball.fill"
        case .overdue: return "exclamationmark.triangle.fill"
        case .overnightMorning: return "moon.stars.fill"
        case .litterFresh: return "sparkles"
        case .litterDue: return "wand.and.stars"
        case .baselineTimer, .none: return "clock.fill"
        }
    }
}
