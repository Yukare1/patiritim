import AppIntents
import SwiftUI
import WidgetKit

// MARK: - Timeline Entry & Provider

public struct PawPulseWidgetEntry: TimelineEntry {
    public let date: Date
    public let snapshot: PawPulseWidgetSnapshot
}

public struct PawPulseTimelineProvider: TimelineProvider {
    public init() {}

    public func placeholder(in context: Context) -> PawPulseWidgetEntry {
        PawPulseWidgetEntry(date: Date(), snapshot: .previewSample)
    }

    public func getSnapshot(in context: Context, completion: @escaping (PawPulseWidgetEntry) -> Void) {
        let snapshot = context.isPreview ? .previewSample : PawPulseSharedStore.shared.loadSnapshot()
        completion(PawPulseWidgetEntry(date: Date(), snapshot: snapshot))
    }

    public func getTimeline(in context: Context, completion: @escaping (Timeline<PawPulseWidgetEntry>) -> Void) {
        let baseSnapshot = PawPulseSharedStore.shared.loadSnapshot()
        let now = Date()
        var entries: [PawPulseWidgetEntry] = []

        // Pre-compute timeline snapshots every 5 minutes for the next hour so urgency color transitions smoothly even in background.
        for step in 0..<12 {
            let entryDate = now.addingTimeInterval(Double(step * 5 * 60))
            var projected = baseSnapshot
            let remainingMins = max(0, Int(ceil(baseSnapshot.nextPeeAt.timeIntervalSince(entryDate) / 60.0)))
            if remainingMins <= 0 {
                projected.state = .codeRed
                projected.riskPercent = 100
            } else if remainingMins <= 12 {
                projected.state = .golden
                projected.riskPercent = max(projected.riskPercent, 82)
            } else if remainingMins <= 25 {
                projected.state = .warmup
                projected.riskPercent = max(projected.riskPercent, 58)
            }
            entries.append(PawPulseWidgetEntry(date: entryDate, snapshot: projected))
        }

        let nextRefresh = now.addingTimeInterval(15 * 60)
        completion(Timeline(entries: entries, policy: .after(nextRefresh)))
    }
}

// MARK: - Home Screen & Lock Screen Widget Views

@available(iOS 17.0, *)
public struct PawPulseHomeWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: PawPulseWidgetEntry

    public var body: some View {
        switch family {
        case .systemSmall:
            SmallSweetSpotView(snapshot: entry.snapshot)
        case .systemMedium:
            MediumCommandView(snapshot: entry.snapshot)
        case .accessoryCircular:
            LockAccessoryCircularView(snapshot: entry.snapshot)
        case .accessoryRectangular:
            LockAccessoryRectangularView(snapshot: entry.snapshot)
        case .accessoryInline:
            LockAccessoryInlineView(snapshot: entry.snapshot)
        default:
            SmallSweetSpotView(snapshot: entry.snapshot)
        }
    }
}

@available(iOS 17.0, *)
private struct SmallSweetSpotView: View {
    let snapshot: PawPulseWidgetSnapshot

    private var isTurkish: Bool {
        snapshot.locale.lowercased().hasPrefix("tr")
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("\(snapshot.puppyAvatar) \(snapshot.puppyName)")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(PawPulsePalette.forestPine)
                    .lineLimit(1)
                Spacer()
                Text("🔥 \(snapshot.cleanStreakDays)d")
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(PawPulsePalette.terracotta)
            }

            Spacer(minLength: 2)

            ZStack {
                Circle()
                    .stroke(PawPulsePalette.softSage, lineWidth: 8)
                Circle()
                    .trim(from: 0, to: CGFloat(min(100, max(5, snapshot.riskPercent))) / 100.0)
                    .stroke(
                        snapshot.state.tintColor,
                        style: StrokeStyle(lineWidth: 8, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))

                VStack(spacing: 1) {
                    if snapshot.nextPeeAt > Date() {
                        Text("\(snapshot.minutesUntilPee)m")
                            .font(.system(.title2, design: .rounded).weight(.black))
                            .foregroundStyle(PawPulsePalette.charcoal)
                    } else {
                        Text(isTurkish ? "ŞİMDİ" : "NOW")
                            .font(.system(.headline, design: .rounded).weight(.black))
                            .foregroundStyle(PawPulsePalette.codeRed)
                    }
                    Text(snapshot.state.label(locale: snapshot.locale))
                        .font(.system(size: 9, weight: .bold))
                        .foregroundStyle(snapshot.state.tintColor)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: 74)

            Text(snapshot.triggerLabel)
                .font(.system(size: 10, weight: .medium))
                .foregroundStyle(PawPulsePalette.charcoal.opacity(0.75))
                .lineLimit(1)
        }
        .padding(12)
        .containerBackground(PawPulsePalette.oatmeal, for: .widget)
    }
}

@available(iOS 17.0, *)
private struct MediumCommandView: View {
    let snapshot: PawPulseWidgetSnapshot

    private var isTurkish: Bool {
        snapshot.locale.lowercased().hasPrefix("tr")
    }

    var body: some View {
        HStack(spacing: 14) {
            // Left: SweetSpot Radial Ring
            VStack(spacing: 6) {
                ZStack {
                    Circle()
                        .stroke(PawPulsePalette.softSage, lineWidth: 9)
                    Circle()
                        .trim(from: 0, to: CGFloat(min(100, max(5, snapshot.riskPercent))) / 100.0)
                        .stroke(
                            snapshot.state.tintColor,
                            style: StrokeStyle(lineWidth: 9, lineCap: .round)
                        )
                        .rotationEffect(.degrees(-90))

                    VStack(spacing: 1) {
                        Text(snapshot.minutesUntilPee > 0 ? "\(snapshot.minutesUntilPee)m" : (isTurkish ? "ŞİMDİ" : "NOW"))
                            .font(.system(.title2, design: .rounded).weight(.black))
                            .foregroundStyle(PawPulsePalette.charcoal)
                        Text("SweetSpot")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundStyle(snapshot.state.tintColor)
                    }
                }
                .frame(width: 84, height: 84)

                Text("\(snapshot.puppyAvatar) \(snapshot.puppyName)")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(PawPulsePalette.forestPine)
            }

            // Right: Status + Landshark + iOS 17 Interactive Buttons
            VStack(alignment: .leading, spacing: 7) {
                HStack {
                    Text(snapshot.state.label(locale: snapshot.locale))
                        .font(.caption2.weight(.bold))
                        .padding(.horizontal, 7)
                        .padding(.vertical, 3)
                        .background(snapshot.state.tintColor.opacity(0.16))
                        .foregroundStyle(snapshot.state.tintColor)
                        .clipShape(Capsule())
                    Spacer()
                    Text("\(snapshot.landsharkStage.emoji) \(snapshot.landsharkStage.label(locale: snapshot.locale))")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(PawPulsePalette.charcoal.opacity(0.8))
                        .lineLimit(1)
                }

                Text(snapshot.triggerLabel)
                    .font(.caption.weight(.medium))
                    .foregroundStyle(PawPulsePalette.charcoal)
                    .lineLimit(1)

                Text(
                    isTurkish
                        ? "🔥 \(snapshot.cleanStreakDays) gün temiz halı • $\(snapshot.carpetSavedUsd) tasarruf"
                        : "🔥 \(snapshot.cleanStreakDays)d clean streak • $\(snapshot.carpetSavedUsd) saved"
                )
                .font(.caption2)
                .foregroundStyle(PawPulsePalette.forestPine.opacity(0.8))

                HStack(spacing: 6) {
                    Button(intent: LogOutdoorPeeIntent()) {
                        Text(isTurkish ? "💧 Çiş" : "💧 Pee")
                            .font(.caption2.weight(.bold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 6)
                            .background(PawPulsePalette.forestPine)
                            .foregroundStyle(PawPulsePalette.oatmeal)
                            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    }
                    .buttonStyle(.plain)

                    Button(intent: LogOutdoorPoopIntent()) {
                        Text(isTurkish ? "💩 Kaka" : "💩 Poop")
                            .font(.caption2.weight(.bold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 6)
                            .background(PawPulsePalette.terracotta)
                            .foregroundStyle(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    }
                    .buttonStyle(.plain)

                    Button(intent: ToggleNapIntent()) {
                        Text(snapshot.isSleeping ? (isTurkish ? "☀️ Uyandı" : "☀️ Woke") : (isTurkish ? "💤 Uyku" : "💤 Nap"))
                            .font(.caption2.weight(.bold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 6)
                            .background(PawPulsePalette.softSage)
                            .foregroundStyle(PawPulsePalette.forestPine)
                            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    }
                    .buttonStyle(.plain)
                }
            }
        }
        .padding(14)
        .containerBackground(PawPulsePalette.oatmeal, for: .widget)
    }
}

// MARK: - Lock Screen Accessories

@available(iOS 17.0, *)
private struct LockAccessoryCircularView: View {
    let snapshot: PawPulseWidgetSnapshot

    var body: some View {
        Gauge(value: Double(min(100, max(0, snapshot.riskPercent))), in: 0...100) {
            Text("🐾")
        } currentValueLabel: {
            Text("\(snapshot.minutesUntilPee)m")
                .font(.system(.caption, design: .rounded).weight(.bold))
        }
        .gaugeStyle(.accessoryCircular)
    }
}

@available(iOS 17.0, *)
private struct LockAccessoryRectangularView: View {
    let snapshot: PawPulseWidgetSnapshot

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("Potty window in \(snapshot.minutesUntilPee)m 🐾")
                .font(.caption.weight(.bold))
                .lineLimit(1)
            Text("\(snapshot.puppyName) • \(snapshot.triggerLabel)")
                .font(.caption2)
                .foregroundStyle(.secondary)
                .lineLimit(1)
            ProgressView(value: Double(min(100, max(0, snapshot.riskPercent))), total: 100)
        }
    }
}

@available(iOS 17.0, *)
private struct LockAccessoryInlineView: View {
    let snapshot: PawPulseWidgetSnapshot

    var body: some View {
        Text("🐾 \(snapshot.puppyName): \(snapshot.minutesUntilPee)m potty window")
    }
}

// MARK: - Widget & WidgetBundle Declarations

@available(iOS 17.0, *)
public struct PawPulseHomeWidget: Widget {
    public let kind: String = "PawPulseHomeWidget"

    public init() {}

    public var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: PawPulseTimelineProvider()) { entry in
            PawPulseHomeWidgetView(entry: entry)
        }
        .configurationDisplayName("PawPulse SweetSpot")
        .description("Live puppy potty window countdown, Landshark meter, and 1-tap outdoor potty logging.")
        .supportedFamilies([
            .systemSmall,
            .systemMedium,
            .accessoryCircular,
            .accessoryRectangular,
            .accessoryInline
        ])
    }
}

@available(iOS 17.0, *)
@main
public struct PawPulseWidgetsBundle: WidgetBundle {
    public init() {}

    public var body: some Widget {
        PawPulseHomeWidget()
        PawPulseLiveActivity()
    }
}
