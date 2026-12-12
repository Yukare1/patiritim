import AppIntents
import SwiftUI
import WidgetKit

// MARK: - Timeline Entry & Provider

public struct PawPulseWidgetEntry: TimelineEntry {
    public let date: Date
    public let snapshot: SharedWidgetSnapshot
}

public struct PawPulseTimelineProvider: TimelineProvider {
    public init() {}

    public func placeholder(in context: Context) -> PawPulseWidgetEntry {
        PawPulseWidgetEntry(date: Date(), snapshot: .previewSample)
    }

    public func getSnapshot(in context: Context, completion: @escaping (PawPulseWidgetEntry) -> Void) {
        let snapshot = context.isPreview ? .previewSample : SharedAppGroupStore.shared.loadSnapshot()
        completion(PawPulseWidgetEntry(date: Date(), snapshot: snapshot))
    }

    public func getTimeline(in context: Context, completion: @escaping (Timeline<PawPulseWidgetEntry>) -> Void) {
        let baseSnapshot = SharedAppGroupStore.shared.loadSnapshot()
        let now = Date()
        var entries: [PawPulseWidgetEntry] = []

        for step in 0..<12 {
            let entryDate = now.addingTimeInterval(Double(step * 5 * 60))
            var projected = baseSnapshot
            if projected.species == .dog && !projected.isWalkActive {
                let remainingMins = Int(ceil(baseSnapshot.nextPeeAt.timeIntervalSince(entryDate) / 60.0))
                if remainingMins <= 0 {
                    projected.state = .codeRed
                    projected.riskPercent = 100
                } else if remainingMins <= 10 {
                    projected.state = .golden
                    projected.riskPercent = max(projected.riskPercent, 82)
                } else if remainingMins <= 25 {
                    projected.state = .warmup
                    projected.riskPercent = max(projected.riskPercent, 58)
                }
            }
            entries.append(PawPulseWidgetEntry(date: entryDate, snapshot: projected))
        }

        let nextRefresh = now.addingTimeInterval(15 * 60)
        completion(Timeline(entries: entries, policy: .after(nextRefresh)))
    }
}

// MARK: - Widget View Router

public struct PawPulseHomeWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: PawPulseWidgetEntry

    public var body: some View {
        switch family {
        case .systemSmall:
            SmallCompanionWidgetView(snapshot: entry.snapshot, now: entry.date)
        case .systemMedium:
            MediumCompanionWidgetView(snapshot: entry.snapshot, now: entry.date)
        case .systemLarge:
            LargeCompanionWidgetView(snapshot: entry.snapshot, now: entry.date)
        case .accessoryCircular:
            LockAccessoryCircularWidgetView(snapshot: entry.snapshot)
        case .accessoryRectangular:
            LockAccessoryRectangularWidgetView(snapshot: entry.snapshot, now: entry.date)
        case .accessoryInline:
            LockAccessoryInlineWidgetView(snapshot: entry.snapshot)
        default:
            SmallCompanionWidgetView(snapshot: entry.snapshot, now: entry.date)
        }
    }
}

// MARK: - Small Home Screen Widget (Vitality + Walk/Play Ring or Live Walk Timer)

private struct SmallCompanionWidgetView: View {
    let snapshot: SharedWidgetSnapshot
    let now: Date

    private var isTR: Bool { snapshot.locale.lowercased().hasPrefix("tr") }
    private var isCat: Bool { snapshot.species == .cat }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 4) {
                Text("\(snapshot.puppyAvatar) \(snapshot.puppyName)")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(PawPalette.deepPine)
                    .lineLimit(1)
                Spacer(minLength: 2)
                Text("\(snapshot.moodEmoji)\(snapshot.vitalityScore)")
                    .font(.system(size: 10, weight: .black, design: .rounded))
                    .padding(.horizontal, 5)
                    .padding(.vertical, 2)
                    .background(PawPalette.calmGreen.opacity(0.16))
                    .foregroundStyle(PawPalette.calmGreen)
                    .clipShape(Capsule())
            }

            ZStack {
                // Outer Walk/Play goal ring
                Circle()
                    .stroke(PawPalette.softSage, lineWidth: 7)
                Circle()
                    .trim(
                        from: 0,
                        to: snapshot.isWalkActive ? 1.0 : CGFloat(max(0.06, snapshot.walkProgress))
                    )
                    .stroke(
                        snapshot.isWalkActive ? PawPalette.terracotta : PawPalette.deepPine,
                        style: StrokeStyle(lineWidth: 7, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))

                VStack(spacing: 1) {
                    if snapshot.isWalkActive, let startedAt = snapshot.activeWalkStartedAt {
                        Text(startedAt, style: .timer)
                            .font(.system(.subheadline, design: .rounded).weight(.black))
                            .monospacedDigit()
                            .foregroundStyle(PawPalette.terracotta)
                            .multilineTextAlignment(.center)
                        Text(isCat ? (isTR ? "OYUN" : "PLAY") : (isTR ? "YÜRÜYÜŞ" : "WALK"))
                            .font(.system(size: 8, weight: .black))
                            .foregroundStyle(PawPalette.terracotta)
                    } else if !isCat && snapshot.riskPercent >= 75 {
                        if snapshot.nextPeeAt > now {
                            Text(timerInterval: now...snapshot.nextPeeAt, countsDown: true)
                                .font(.system(.subheadline, design: .rounded).weight(.black))
                                .monospacedDigit()
                                .foregroundStyle(snapshot.state.tintColor)
                                .multilineTextAlignment(.center)
                        } else {
                            Text(isTR ? "ŞİMDİ" : "NOW")
                                .font(.system(.subheadline, design: .rounded).weight(.black))
                                .foregroundStyle(PawPalette.codeRed)
                        }
                        Text(snapshot.state.label(locale: snapshot.locale, species: snapshot.species))
                            .font(.system(size: 8, weight: .bold))
                            .foregroundStyle(snapshot.state.tintColor)
                            .lineLimit(1)
                    } else {
                        Text("\(snapshot.walkMinutesToday)/\(snapshot.walkGoalMinutes)")
                            .font(.system(.subheadline, design: .rounded).weight(.black))
                            .monospacedDigit()
                            .foregroundStyle(PawPalette.ink)
                        Text(
                            isCat
                                ? (isTR ? "dk oyun" : "m play")
                                : (isTR ? "dk yürüyüş" : "m walk")
                        )
                        .font(.system(size: 8.5, weight: .bold))
                        .foregroundStyle(PawPalette.deepPine.opacity(0.8))
                        .lineLimit(1)
                    }
                }
                .padding(.horizontal, 6)
            }
            .frame(maxWidth: .infinity, maxHeight: 74)

            if snapshot.isWalkActive {
                Button(intent: LogQuickEventIntent(kind: .toggleWalk)) {
                    Text(isTR ? "✓ Seansı Bitir" : "✓ Finish Session")
                        .font(.system(size: 10, weight: .bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 5)
                        .background(PawPalette.terracotta)
                        .foregroundStyle(.white)
                        .clipShape(Capsule())
                }
                .buttonStyle(.plain)
            } else {
                Button(intent: LogQuickEventIntent(kind: isCat ? .litterClean : .peeOutdoor)) {
                    Text(
                        isCat
                            ? (isTR ? "✨ Kumu Temizle" : "✨ Scoop Litter")
                            : (isTR ? "✓ Dışarıda Çiş" : "✓ Outdoor Pee")
                    )
                    .font(.system(size: 10, weight: .bold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 5)
                    .background(PawPalette.deepPine)
                    .foregroundStyle(PawPalette.oatmeal)
                    .clipShape(Capsule())
                }
                .buttonStyle(.plain)
            }
        }
        .padding(10)
        .containerBackground(PawPalette.oatmeal, for: .widget)
    }
}

// MARK: - Medium Home Screen Widget (Companion Stats + Walk/Play Ring + 3 Interactive Actions)

private struct MediumCompanionWidgetView: View {
    let snapshot: SharedWidgetSnapshot
    let now: Date

    private var isTR: Bool { snapshot.locale.lowercased().hasPrefix("tr") }
    private var isCat: Bool { snapshot.species == .cat }

    var body: some View {
        HStack(spacing: 12) {
            // Left: Dual Concentric Rings (Walk/Play + Vitality)
            VStack(spacing: 5) {
                ZStack {
                    // Outer Walk/Play ring
                    Circle()
                        .stroke(PawPalette.softSage, lineWidth: 7)
                    Circle()
                        .trim(
                            from: 0,
                            to: snapshot.isWalkActive ? 1.0 : CGFloat(max(0.06, snapshot.walkProgress))
                        )
                        .stroke(
                            PawPalette.terracotta,
                            style: StrokeStyle(lineWidth: 7, lineCap: .round)
                        )
                        .rotationEffect(.degrees(-90))

                    // Inner Vitality ring
                    Circle()
                        .inset(by: 9)
                        .stroke(PawPalette.calmGreen.opacity(0.18), lineWidth: 5)
                    Circle()
                        .inset(by: 9)
                        .trim(from: 0, to: CGFloat(max(6, snapshot.vitalityScore)) / 100.0)
                        .stroke(
                            PawPalette.calmGreen,
                            style: StrokeStyle(lineWidth: 5, lineCap: .round)
                        )
                        .rotationEffect(.degrees(-90))

                    VStack(spacing: 0) {
                        if snapshot.isWalkActive, let startedAt = snapshot.activeWalkStartedAt {
                            Text(startedAt, style: .timer)
                                .font(.system(size: 13, weight: .black, design: .rounded))
                                .monospacedDigit()
                                .foregroundStyle(PawPalette.terracotta)
                                .multilineTextAlignment(.center)
                            Text(isTR ? "CANLI" : "LIVE")
                                .font(.system(size: 7.5, weight: .black))
                                .foregroundStyle(PawPalette.terracotta)
                        } else {
                            Text("\(snapshot.vitalityScore)")
                                .font(.system(size: 20, weight: .black, design: .rounded))
                                .monospacedDigit()
                                .foregroundStyle(PawPalette.ink)
                            Text(snapshot.moodEmoji)
                                .font(.caption2)
                        }
                    }
                    .padding(.horizontal, 4)
                }
                .frame(width: 84, height: 84)

                Text("\(snapshot.puppyAvatar) \(snapshot.puppyName)")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(PawPalette.deepPine)
                    .lineLimit(1)
            }

            // Right: Status Pills + Stat Chips + Interactive Quick Actions
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 4) {
                    if snapshot.isWalkActive {
                        statusChip(
                            text: isCat
                                ? (isTR ? "🧶 Oyun Aktif" : "🧶 Live Play")
                                : (isTR ? "🦮 Yürüyüş Aktif" : "🦮 Live Walk"),
                            tint: PawPalette.terracotta
                        )
                    } else if let vacTitle = snapshot.nextVaccineTitle,
                              let dueDays = snapshot.nextVaccineDueDays,
                              dueDays <= 14 {
                        statusChip(
                            text: dueDays <= 0
                                ? "💉 \(vacTitle)!"
                                : "💉 \(vacTitle) (\(dueDays)\(isTR ? "g" : "d"))",
                            tint: dueDays <= 0 ? PawPalette.codeRed : PawPalette.warmAmber
                        )
                    } else {
                        statusChip(
                            text: snapshot.state.label(locale: snapshot.locale, species: snapshot.species),
                            tint: snapshot.state.tintColor
                        )
                    }

                    Spacer(minLength: 2)

                    Text("🔥\(snapshot.walkStreakDays)\(isTR ? "g" : "d")")
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(PawPalette.terracotta)
                }

                // Compact 3-Stat Row (Walk/Play, Nutrition, Hydration)
                HStack(spacing: 6) {
                    miniMetric(
                        icon: isCat ? "sparkles" : "figure.walk",
                        value: "\(snapshot.walkMinutesToday)/\(snapshot.walkGoalMinutes)\(isTR ? "dk" : "m")",
                        tint: PawPalette.terracotta
                    )
                    miniMetric(
                        icon: "fork.knife",
                        value: "\(snapshot.nutritionPercent)%",
                        tint: PawPalette.warmAmber
                    )
                    miniMetric(
                        icon: "drop.fill",
                        value: "\(snapshot.waterMlToday)ml",
                        tint: PawPalette.skyWater
                    )
                }

                // Smart Next Action or Potty Countdown
                if !isCat && snapshot.nextPeeAt > now && snapshot.riskPercent >= 55 {
                    HStack(spacing: 4) {
                        Text(isTR ? "Tuvalet:" : "Potty in")
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(PawPalette.ink.opacity(0.75))
                        Text(timerInterval: now...snapshot.nextPeeAt, countsDown: true)
                            .font(.caption2.weight(.black))
                            .monospacedDigit()
                            .foregroundStyle(snapshot.state.tintColor)
                    }
                    .lineLimit(1)
                } else {
                    Text(snapshot.nextActionTitle.isEmpty ? snapshot.triggerLabel : snapshot.nextActionTitle)
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(PawPalette.ink.opacity(0.85))
                        .lineLimit(1)
                }

                // 3 Species-Adapted Interactive Buttons
                HStack(spacing: 6) {
                    Button(intent: LogQuickEventIntent(kind: .toggleWalk)) {
                        Text(
                            snapshot.isWalkActive
                                ? (isTR ? "✓ Bitir" : "✓ End")
                                : (isCat ? (isTR ? "🧶 Oyun" : "🧶 Play") : (isTR ? "🦮 Yürü" : "🦮 Walk"))
                        )
                        .font(.caption2.weight(.bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 6)
                        .background(PawPalette.terracotta)
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    }
                    .buttonStyle(.plain)

                    Button(intent: LogQuickEventIntent(kind: .meal)) {
                        Text(isTR ? "🍽️ Öğün" : "🍽️ Meal")
                            .font(.caption2.weight(.bold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 6)
                            .background(PawPalette.softSage)
                            .foregroundStyle(PawPalette.deepPine)
                            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    }
                    .buttonStyle(.plain)

                    Button(intent: LogQuickEventIntent(kind: isCat ? .litterClean : .peeOutdoor)) {
                        Text(
                            isCat
                                ? (isTR ? "✨ Kum" : "✨ Scoop")
                                : (isTR ? "💧 Çiş" : "💧 Pee")
                        )
                        .font(.caption2.weight(.bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 6)
                        .background(PawPalette.deepPine)
                        .foregroundStyle(PawPalette.oatmeal)
                        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    }
                    .buttonStyle(.plain)
                }
            }
        }
        .padding(12)
        .containerBackground(PawPalette.oatmeal, for: .widget)
    }

    private func statusChip(text: String, tint: Color) -> some View {
        Text(text)
            .font(.system(size: 10, weight: .bold))
            .padding(.horizontal, 7)
            .padding(.vertical, 3)
            .background(tint.opacity(0.16))
            .foregroundStyle(tint)
            .clipShape(Capsule())
            .lineLimit(1)
    }

    private func miniMetric(icon: String, value: String, tint: Color) -> some View {
        HStack(spacing: 2) {
            Image(systemName: icon)
                .font(.system(size: 9, weight: .bold))
                .foregroundStyle(tint)
            Text(value)
                .font(.system(size: 10, weight: .bold, design: .rounded))
                .monospacedDigit()
                .foregroundStyle(PawPalette.ink)
                .lineLimit(1)
        }
        .padding(.horizontal, 5)
        .padding(.vertical, 3)
        .background(PawPalette.creamCard)
        .clipShape(RoundedRectangle(cornerRadius: 6, style: .continuous))
    }
}

// MARK: - Large Home Screen Widget (Full Dog & Cat Companion Dashboard)

private struct LargeCompanionWidgetView: View {
    let snapshot: SharedWidgetSnapshot
    let now: Date

    private var isTR: Bool { snapshot.locale.lowercased().hasPrefix("tr") }
    private var isCat: Bool { snapshot.species == .cat }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            // Header
            HStack {
                HStack(spacing: 8) {
                    Text(snapshot.puppyAvatar)
                        .font(.title2)
                        .padding(6)
                        .background(PawPalette.softSage)
                        .clipShape(Circle())
                    VStack(alignment: .leading, spacing: 1) {
                        Text(snapshot.puppyName)
                            .font(.headline.weight(.bold))
                            .foregroundStyle(PawPalette.deepPine)
                        Text("\(snapshot.breedName) • Lv.\(snapshot.bondLevel)")
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(PawPalette.ink.opacity(0.7))
                            .lineLimit(1)
                    }
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 2) {
                    Text("\(snapshot.moodEmoji) \(snapshot.vitalityScore)/100")
                        .font(.system(.subheadline, design: .rounded).weight(.black))
                        .foregroundStyle(PawPalette.calmGreen)
                    Text("🔥 \(snapshot.walkStreakDays)\(isTR ? "g seri" : "d streak")")
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(PawPalette.terracotta)
                }
            }

            // 4 Companion Stat Bars
            VStack(spacing: 7) {
                statBarRow(
                    title: isCat ? (isTR ? "Oyun Hedefi" : "Play Goal") : (isTR ? "Yürüyüş Hedefi" : "Walk Goal"),
                    detail: "\(snapshot.walkMinutesToday)/\(snapshot.walkGoalMinutes) \(isTR ? "dk" : "min")",
                    progress: snapshot.walkProgress,
                    tint: PawPalette.terracotta,
                    icon: isCat ? "sparkles" : "figure.walk"
                )
                statBarRow(
                    title: isTR ? "Beslenme" : "Nutrition",
                    detail: "\(snapshot.kcalToday)/\(snapshot.kcalGoal) kcal",
                    progress: Double(snapshot.nutritionPercent) / 100.0,
                    tint: PawPalette.warmAmber,
                    icon: "fork.knife"
                )
                statBarRow(
                    title: isTR ? "Su Tüketimi" : "Hydration",
                    detail: "\(snapshot.waterMlToday)/\(snapshot.waterGoalMl) ml",
                    progress: Double(snapshot.hydrationPercent) / 100.0,
                    tint: PawPalette.skyWater,
                    icon: "drop.fill"
                )
                statBarRow(
                    title: isCat ? (isTR ? "Kum Kabı" : "Litter Box") : (isTR ? "Tuvalet Ritmi" : "Potty Rhythm"),
                    detail: snapshot.state.label(locale: snapshot.locale, species: snapshot.species),
                    progress: Double(max(5, 100 - snapshot.riskPercent)) / 100.0,
                    tint: snapshot.state.tintColor,
                    icon: isCat ? "sparkles" : "pawprint.fill"
                )
            }
            .padding(10)
            .background(PawPalette.creamCard)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))

            // Vaccine Alert (#8) or Live Walk / Next Action Coach
            if snapshot.isWalkActive, let startedAt = snapshot.activeWalkStartedAt {
                HStack {
                    Label(
                        isCat ? (isTR ? "Canlı Oyun Seansı" : "Live Play Session") : (isTR ? "Canlı Yürüyüş" : "Live Walk"),
                        systemImage: isCat ? "sparkles" : "figure.walk"
                    )
                    .font(.caption.weight(.bold))
                    .foregroundStyle(.white)
                    Spacer()
                    Text(startedAt, style: .timer)
                        .font(.system(.subheadline, design: .rounded).weight(.black))
                        .monospacedDigit()
                        .foregroundStyle(.white)
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 8)
                .background(PawPalette.terracotta)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            } else if let vacTitle = snapshot.nextVaccineTitle,
                      let dueDays = snapshot.nextVaccineDueDays,
                      dueDays <= 14 {
                HStack(spacing: 6) {
                    Image(systemName: "syringe.fill")
                        .foregroundStyle(dueDays <= 0 ? PawPalette.codeRed : PawPalette.warmAmber)
                    Text(
                        dueDays <= 0
                            ? (isTR ? "Aşı gecikti: \(vacTitle)" : "Vaccine due: \(vacTitle)")
                            : (isTR ? "Yaklaşan aşı: \(vacTitle) (\(dueDays) gün)" : "Upcoming vaccine: \(vacTitle) (\(dueDays)d)")
                    )
                    .font(.caption.weight(.bold))
                    .foregroundStyle(PawPalette.ink)
                    .lineLimit(1)
                    Spacer()
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 7)
                .background((dueDays <= 0 ? PawPalette.codeRed : PawPalette.warmAmber).opacity(0.16))
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            } else {
                HStack(spacing: 6) {
                    Image(systemName: "sparkles")
                        .foregroundStyle(PawPalette.deepPine)
                    Text(snapshot.nextActionTitle.isEmpty ? snapshot.triggerLabel : snapshot.nextActionTitle)
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(PawPalette.ink)
                        .lineLimit(1)
                    Spacer()
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 7)
                .background(PawPalette.softSage.opacity(0.65))
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            }

            Spacer(minLength: 0)

            // 4 Interactive Quick Log Buttons
            HStack(spacing: 6) {
                quickPillButton(
                    intent: LogQuickEventIntent(kind: .toggleWalk),
                    label: snapshot.isWalkActive
                        ? (isTR ? "✓ Bitir" : "✓ End")
                        : (isCat ? (isTR ? "🧶 Oyun" : "🧶 Play") : (isTR ? "🦮 Yürü" : "🦮 Walk")),
                    bg: PawPalette.terracotta,
                    fg: .white
                )
                quickPillButton(
                    intent: LogQuickEventIntent(kind: .meal),
                    label: isTR ? "🍽️ Öğün" : "🍽️ Meal",
                    bg: PawPalette.softSage,
                    fg: PawPalette.deepPine
                )
                quickPillButton(
                    intent: LogQuickEventIntent(kind: .water),
                    label: isTR ? "💧 Su" : "💧 Water",
                    bg: PawPalette.skyWater.opacity(0.18),
                    fg: PawPalette.skyWater
                )
                quickPillButton(
                    intent: LogQuickEventIntent(kind: isCat ? .litterClean : .peeOutdoor),
                    label: isCat ? (isTR ? "✨ Kum" : "✨ Scoop") : (isTR ? "🐾 Çiş" : "🐾 Pee"),
                    bg: PawPalette.deepPine,
                    fg: PawPalette.oatmeal
                )
            }
        }
        .padding(14)
        .containerBackground(PawPalette.oatmeal, for: .widget)
    }

    private func statBarRow(title: String, detail: String, progress: Double, tint: Color, icon: String) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            HStack {
                Label(title, systemImage: icon)
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(PawPalette.ink)
                Spacer()
                Text(detail)
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(PawPalette.ink.opacity(0.75))
            }
            ProgressView(value: min(1.0, max(0.05, progress)), total: 1.0)
                .tint(tint)
        }
    }

    private func quickPillButton(intent: LogQuickEventIntent, label: String, bg: Color, fg: Color) -> some View {
        Button(intent: intent) {
            Text(label)
                .font(.caption2.weight(.bold))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 8)
                .background(bg)
                .foregroundStyle(fg)
                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
        }
        .buttonStyle(.plain)
    }
}

// MARK: - Lock Screen Accessory Widgets

private struct LockAccessoryCircularWidgetView: View {
    let snapshot: SharedWidgetSnapshot

    var body: some View {
        Gauge(value: snapshot.walkProgress, in: 0...1) {
            Text(snapshot.puppyAvatar)
        } currentValueLabel: {
            Text("\(snapshot.vitalityScore)")
                .font(.system(.caption, design: .rounded).weight(.black))
                .monospacedDigit()
        }
        .gaugeStyle(.accessoryCircular)
        .containerBackground(.clear, for: .widget)
    }
}

private struct LockAccessoryRectangularWidgetView: View {
    let snapshot: SharedWidgetSnapshot
    let now: Date

    private var isTR: Bool { snapshot.locale.lowercased().hasPrefix("tr") }
    private var isCat: Bool { snapshot.species == .cat }

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack {
                Text("\(snapshot.puppyAvatar) \(snapshot.puppyName)")
                    .font(.caption.weight(.bold))
                    .lineLimit(1)
                Spacer()
                Text("✨\(snapshot.vitalityScore)")
                    .font(.caption2.weight(.bold))
            }
            if snapshot.isWalkActive, let startedAt = snapshot.activeWalkStartedAt {
                HStack(spacing: 4) {
                    Text(isCat ? (isTR ? "Oyun:" : "Play:") : (isTR ? "Yürüyüş:" : "Walk:"))
                        .font(.caption2)
                    Text(startedAt, style: .timer)
                        .font(.caption2.weight(.bold))
                        .monospacedDigit()
                }
            } else {
                Text(
                    isCat
                        ? (isTR ? "Oyun \(snapshot.walkMinutesToday)/\(snapshot.walkGoalMinutes) dk • 💧\(snapshot.waterMlToday)ml"
                                : "Play \(snapshot.walkMinutesToday)/\(snapshot.walkGoalMinutes)m • 💧\(snapshot.waterMlToday)ml")
                        : (isTR ? "Yürüyüş \(snapshot.walkMinutesToday)/\(snapshot.walkGoalMinutes) dk • Çiş \(snapshot.minutesUntilPee)dk"
                                : "Walk \(snapshot.walkMinutesToday)/\(snapshot.walkGoalMinutes)m • Potty \(snapshot.minutesUntilPee)m")
                )
                .font(.caption2)
                .foregroundStyle(.secondary)
                .lineLimit(1)
            }
            ProgressView(value: snapshot.walkProgress, total: 1.0)
        }
        .containerBackground(.clear, for: .widget)
    }
}

private struct LockAccessoryInlineWidgetView: View {
    let snapshot: SharedWidgetSnapshot

    private var isTR: Bool { snapshot.locale.lowercased().hasPrefix("tr") }

    var body: some View {
        Text("\(snapshot.puppyAvatar) \(snapshot.puppyName) • ✨\(snapshot.vitalityScore) • \(snapshot.walkMinutesToday)/\(snapshot.walkGoalMinutes)\(isTR ? "dk" : "m")")
            .containerBackground(.clear, for: .widget)
    }
}

// MARK: - Widget & Bundle Entry Point

public struct PawPulseHomeWidget: Widget {
    public let kind: String = "PawPulseHomeWidget"

    public init() {}

    public var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: PawPulseTimelineProvider()) { entry in
            PawPulseHomeWidgetView(entry: entry)
        }
        .configurationDisplayName("PawPulse Companion")
        .description("Live Dog & Cat vitality score, daily walk/play ring, nutrition & hydration, and 1-tap logging.")
        .supportedFamilies([
            .systemSmall,
            .systemMedium,
            .systemLarge,
            .accessoryCircular,
            .accessoryRectangular,
            .accessoryInline
        ])
    }
}

@main
public struct PawPulseWidgetsBundle: WidgetBundle {
    public init() {}

    public var body: some Widget {
        PawPulseHomeWidget()
        PawPulseLiveActivity()
    }
}
