import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

// MARK: - Dynamic Island & Lock Screen Live Activity

@available(iOS 17.0, *)
public struct PawPulseLiveActivity: Widget {
    public init() {}

    public var body: some WidgetConfiguration {
        ActivityConfiguration(for: PawPulseActivityAttributes.self) { context in
            // Lock Screen / StandBy Banner
            LockScreenLiveActivityView(
                attributes: context.attributes,
                state: context.state
            )
            .activityBackgroundTint(PawPulsePalette.oatmeal)
            .activitySystemActionForegroundColor(PawPulsePalette.forestPine)
        } dynamicIsland: { context in
            DynamicIsland {
                // Expanded Dynamic Island
                DynamicIslandExpandedRegion(.leading) {
                    HStack(spacing: 6) {
                        Text(context.attributes.puppyAvatar)
                            .font(.title2)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(context.attributes.puppyName)
                                .font(.headline)
                                .foregroundStyle(.white)
                                .lineLimit(1)
                            Text(context.state.state.label(locale: context.state.locale))
                                .font(.caption2.weight(.semibold))
                                .foregroundStyle(context.state.state.tintColor)
                        }
                    }
                    .padding(.leading, 4)
                }

                DynamicIslandExpandedRegion(.trailing) {
                    VStack(alignment: .trailing, spacing: 2) {
                        if context.state.nextPeeAt > Date() {
                            Text(timerInterval: Date()...context.state.nextPeeAt, countsDown: true)
                                .font(.system(.title3, design: .rounded).weight(.bold))
                                .monospacedDigit()
                                .foregroundStyle(context.state.state.tintColor)
                        } else {
                            Text(context.state.locale.hasPrefix("tr") ? "ŞİMDİ!" : "NOW!")
                                .font(.system(.title3, design: .rounded).weight(.black))
                                .foregroundStyle(PawPulsePalette.codeRed)
                        }
                        Text("\(context.state.riskPercent)% risk")
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                    }
                    .padding(.trailing, 4)
                }

                DynamicIslandExpandedRegion(.center) {
                    HStack(spacing: 6) {
                        Image(systemName: context.state.isSleeping ? "moon.zzz.fill" : "drop.fill")
                            .font(.caption2)
                            .foregroundStyle(context.state.state.tintColor)
                        Text(context.state.triggerLabel)
                            .font(.caption.weight(.medium))
                            .foregroundStyle(.white.opacity(0.92))
                            .lineLimit(1)
                    }
                }

                DynamicIslandExpandedRegion(.bottom) {
                    HStack(spacing: 8) {
                        Button(intent: LogOutdoorPeeIntent()) {
                            Label(
                                context.state.locale.hasPrefix("tr") ? "Dışarıda Çiş" : "Outdoor Pee",
                                systemImage: "checkmark.circle.fill"
                            )
                            .font(.caption.weight(.bold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 7)
                            .background(PawPulsePalette.forestPine)
                            .foregroundStyle(PawPulsePalette.oatmeal)
                            .clipShape(Capsule())
                        }
                        .buttonStyle(.plain)

                        Button(intent: ClaimPottyWalkIntent()) {
                            Label(
                                context.state.claimedBy != nil
                                    ? (context.state.locale.hasPrefix("tr") ? "Çıkarılıyor 🏃" : "Claimed 🏃")
                                    : (context.state.locale.hasPrefix("tr") ? "Ben Alıyorum" : "I've Got Her"),
                                systemImage: "figure.walk"
                            )
                            .font(.caption.weight(.bold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 7)
                            .background(PawPulsePalette.terracotta)
                            .foregroundStyle(.white)
                            .clipShape(Capsule())
                        }
                        .buttonStyle(.plain)
                    }
                    .padding(.top, 4)
                }
            } compactLeading: {
                HStack(spacing: 4) {
                    Text(context.attributes.puppyAvatar)
                        .font(.caption)
                    Circle()
                        .fill(context.state.state.tintColor)
                        .frame(width: 7, height: 7)
                }
            } compactTrailing: {
                if context.state.nextPeeAt > Date() {
                    Text("\(context.state.minutesRemaining)m 🐾")
                        .font(.system(.caption, design: .rounded).weight(.bold))
                        .monospacedDigit()
                        .foregroundStyle(context.state.state.tintColor)
                } else {
                    Text("NOW 🐾")
                        .font(.system(.caption, design: .rounded).weight(.black))
                        .foregroundStyle(PawPulsePalette.codeRed)
                }
            } minimal: {
                ZStack {
                    Circle()
                        .stroke(context.state.state.tintColor.opacity(0.35), lineWidth: 2)
                    Text("🐾")
                        .font(.caption2)
                }
            }
            .widgetURL(URL(string: "pawpulse://home"))
            .keylineTint(context.state.state.tintColor)
        }
    }
}

// MARK: - Lock Screen Banner Subview

@available(iOS 17.0, *)
private struct LockScreenLiveActivityView: View {
    let attributes: PawPulseActivityAttributes
    let state: PawPulseActivityAttributes.ContentState

    private var isTurkish: Bool {
        state.locale.lowercased().hasPrefix("tr")
    }

    private var headlineText: String {
        let mins = state.minutesRemaining
        if mins <= 0 {
            return isTurkish ? "Çiş penceresi ŞİMDİ! 🐾" : "Potty window NOW! 🐾"
        }
        return isTurkish
            ? "Çiş penceresine \(mins) dk 🐾"
            : "Potty window in \(mins)m 🐾"
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .center, spacing: 10) {
                ZStack {
                    Circle()
                        .fill(PawPulsePalette.softSage)
                        .frame(width: 40, height: 40)
                    Text(attributes.puppyAvatar)
                        .font(.title3)
                }

                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 6) {
                        Text(headlineText)
                            .font(.system(.subheadline, design: .rounded).weight(.bold))
                            .foregroundStyle(PawPulsePalette.charcoal)
                        Spacer(minLength: 4)
                        Text(state.state.label(locale: state.locale))
                            .font(.caption2.weight(.bold))
                            .padding(.horizontal, 8)
                            .padding(.vertical, 3)
                            .background(state.state.tintColor.opacity(0.16))
                            .foregroundStyle(state.state.tintColor)
                            .clipShape(Capsule())
                    }

                    HStack(spacing: 6) {
                        Text(attributes.puppyName)
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(PawPulsePalette.forestPine)
                        Text("•")
                            .foregroundStyle(.secondary)
                        Text(state.triggerLabel)
                            .font(.caption)
                            .foregroundStyle(PawPulsePalette.charcoal.opacity(0.75))
                            .lineLimit(1)
                    }
                }
            }

            // SweetSpot Progress Bar
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule()
                        .fill(PawPulsePalette.softSage)
                        .frame(height: 7)
                    Capsule()
                        .fill(state.state.tintColor)
                        .frame(width: max(10, geo.size.width * CGFloat(min(100, max(5, state.riskPercent))) / 100.0), height: 7)
                }
            }
            .frame(height: 7)

            // Interactive Quick Actions directly from Lock Screen
            HStack(spacing: 8) {
                Button(intent: LogOutdoorPeeIntent()) {
                    Label(
                        isTurkish ? "Dışarıda Çiş 🎉" : "Outdoor Pee 🎉",
                        systemImage: "checkmark.circle.fill"
                    )
                    .font(.caption.weight(.bold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 7)
                    .background(PawPulsePalette.forestPine)
                    .foregroundStyle(PawPulsePalette.oatmeal)
                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                }
                .buttonStyle(.plain)

                Button(intent: ClaimPottyWalkIntent()) {
                    Label(
                        state.claimedBy != nil
                            ? (isTurkish ? "\(state.claimedBy!) Çıkarıyor" : "\(state.claimedBy!) On It 🏃")
                            : (isTurkish ? "Ben Alıyorum 🏃" : "I've Got Her 🏃"),
                        systemImage: "figure.walk"
                    )
                    .font(.caption.weight(.bold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 7)
                    .background(PawPulsePalette.terracotta)
                    .foregroundStyle(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                }
                .buttonStyle(.plain)
            }
        }
        .padding(14)
    }
}
