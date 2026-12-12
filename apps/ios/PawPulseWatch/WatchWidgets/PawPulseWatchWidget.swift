import SwiftUI
import WidgetKit

// MARK: - watchOS Smart Stack & Watch Face Complication Provider

public struct PawPulseWatchWidgetEntry: TimelineEntry {
    public let date: Date
    public let snapshot: WatchPetSnapshot
}

private enum WatchWidgetStore {
    private static let appGroupIdentifier = "group.com.pawpulse.app"
    private static let snapshotKey = "pawpulse_watch_cached_snapshot_v1"

    static func loadSnapshot() -> WatchPetSnapshot {
        let defaults = UserDefaults(suiteName: appGroupIdentifier) ?? .standard
        guard let data = defaults.data(forKey: snapshotKey),
              let decoded = try? WatchTransferCodec.decoder.decode(WatchPetSnapshot.self, from: data) else {
            return .previewDog
        }
        return decoded
    }
}

public struct PawPulseWatchTimelineProvider: TimelineProvider {
    public init() {}

    public func placeholder(in context: Context) -> PawPulseWatchWidgetEntry {
        PawPulseWatchWidgetEntry(date: Date(), snapshot: .previewDog)
    }

    public func getSnapshot(in context: Context, completion: @escaping (PawPulseWatchWidgetEntry) -> Void) {
        let snapshot = context.isPreview ? .previewDog : WatchWidgetStore.loadSnapshot()
        completion(PawPulseWatchWidgetEntry(date: Date(), snapshot: snapshot))
    }

    public func getTimeline(in context: Context, completion: @escaping (Timeline<PawPulseWatchWidgetEntry>) -> Void) {
        let snapshot = WatchWidgetStore.loadSnapshot()
        let now = Date()
        let entry = PawPulseWatchWidgetEntry(date: now, snapshot: snapshot)
        let nextUpdate = now.addingTimeInterval(15 * 60)
        completion(Timeline(entries: [entry], policy: .after(nextUpdate)))
    }
}

// MARK: - watchOS Complication & Smart Stack Views

public struct PawPulseWatchWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: PawPulseWatchWidgetEntry

    public var body: some View {
        switch family {
        case .accessoryCircular:
            circularView
        case .accessoryRectangular:
            rectangularSmartStackView
        case .accessoryCorner:
            cornerView
        case .accessoryInline:
            inlineView
        default:
            rectangularSmartStackView
        }
    }

    private var snap: WatchPetSnapshot { entry.snapshot }
    private var isTR: Bool { snap.isTurkish }
    private var isCat: Bool { snap.species == .cat }

    private var circularView: some View {
        Gauge(value: snap.walkGoalProgress, in: 0...1) {
            Text(snap.avatarEmoji)
        } currentValueLabel: {
            Text("\(snap.vitalityScore)")
                .font(.system(.headline, design: .rounded).weight(.black))
                .monospacedDigit()
        }
        .gaugeStyle(.accessoryCircular)
        .tint(Color(red: 0.878, green: 0.353, blue: 0.247))
        .containerBackground(.clear, for: .widget)
    }

    private var rectangularSmartStackView: some View {
        VStack(alignment: .leading, spacing: 3) {
            HStack(spacing: 4) {
                Text("\(snap.avatarEmoji) \(snap.petName)")
                    .font(.system(.caption, design: .rounded).weight(.bold))
                    .lineLimit(1)
                Spacer()
                Text("✨\(snap.vitalityScore)")
                    .font(.system(.caption2, design: .rounded).weight(.bold))
                    .foregroundStyle(Color(red: 0.235, green: 0.678, blue: 0.459))
            }

            if let vacTitle = snap.nextVaccineTitle,
               let dueDays = snap.nextVaccineDueDays,
               dueDays <= 14 {
                let dueLabel = dueDays < 0
                    ? (isTR ? "\(abs(dueDays))g gecikti" : "\(abs(dueDays))d late")
                    : (dueDays == 0 ? (isTR ? "Bugün" : "Today") : (isTR ? "\(dueDays)g" : "\(dueDays)d"))
                Text("💉 \(vacTitle) • \(dueLabel)")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(dueDays <= 0 ? .red : .orange)
                    .lineLimit(1)
            } else {
                Text(snap.nextSuggestedAction)
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }

            HStack(spacing: 5) {
                Image(systemName: isCat ? "sparkles" : "figure.walk")
                    .font(.system(size: 9, weight: .bold))
                    .foregroundStyle(Color(red: 0.878, green: 0.353, blue: 0.247))
                ProgressView(value: snap.walkGoalProgress, total: 1.0)
                    .tint(Color(red: 0.878, green: 0.353, blue: 0.247))
                Text("\(snap.walkMinutesToday)/\(snap.walkGoalMinutes)\(isTR ? "dk" : "m")")
                    .font(.system(size: 10, weight: .bold, design: .rounded))
                    .monospacedDigit()
            }
        }
        .containerBackground(.fill.tertiary, for: .widget)
    }

    private var cornerView: some View {
        Text(snap.avatarEmoji)
            .font(.title3)
            .widgetCurvesContent()
            .widgetLabel {
                Gauge(value: snap.walkGoalProgress, in: 0...1) {
                    Text(snap.petName)
                } currentValueLabel: {
                    Text("\(snap.vitalityScore)")
                } minimumValueLabel: {
                    Text("0")
                } maximumValueLabel: {
                    Text("\(snap.walkGoalMinutes)")
                }
                .tint(Color(red: 0.878, green: 0.353, blue: 0.247))
            }
            .containerBackground(.clear, for: .widget)
    }

    private var inlineView: some View {
        Text("\(snap.avatarEmoji) \(snap.petName) • ✨\(snap.vitalityScore) • \(snap.walkMinutesToday)/\(snap.walkGoalMinutes)\(isTR ? "dk" : "m")")
            .containerBackground(.clear, for: .widget)
    }
}

// MARK: - watchOS Widget Entry Point

@main
public struct PawPulseWatchComplicationWidget: Widget {
    public let kind: String = "PawPulseWatchComplicationWidget"

    public init() {}

    public var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: PawPulseWatchTimelineProvider()) { entry in
            PawPulseWatchWidgetView(entry: entry)
        }
        .configurationDisplayName("PawPulse Companion")
        .description("Live Dog & Cat vitality score, daily walk/play goal ring, and upcoming vaccine alerts.")
        .supportedFamilies([
            .accessoryCircular,
            .accessoryRectangular,
            .accessoryCorner,
            .accessoryInline
        ])
    }
}
