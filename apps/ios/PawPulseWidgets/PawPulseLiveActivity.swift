import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

// MARK: - Dynamic Island & Lock Screen Live Activity (Dog & Cat Companion + Live Walk/Play)

public struct PawPulseLiveActivity: Widget {
    public init() {}

    public var body: some WidgetConfiguration {
        ActivityConfiguration(for: PottyActivityAttributes.self) { context in
            LockScreenCompanionActivityBanner(
                attributes: context.attributes,
                state: context.state
            )
            .activityBackgroundTint(PawPalette.oatmeal)
            .activitySystemActionForegroundColor(PawPalette.deepPine)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    HStack(spacing: 6) {
                        Text(context.attributes.puppyAvatar)
                            .font(.title2)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(context.attributes.puppyName)
                                .font(.headline)
                                .foregroundStyle(.white)
                                .lineLimit(1)
                            if context.state.isWalkActive {
                                Text(
                                    context.state.species == .cat
                                        ? (context.state.locale.hasPrefix("tr") ? "CANLI OYUN" : "LIVE PLAY")
                                        : (context.state.locale.hasPrefix("tr") ? "CANLI YÜRÜYÜŞ" : "LIVE WALK")
                                )
                                .font(.caption2.weight(.black))
                                .foregroundStyle(PawPalette.terracotta)
                            } else {
                                Text("\(context.state.moodEmoji) \(context.state.vitalityScore)/100")
                                    .font(.caption2.weight(.bold))
                                    .foregroundStyle(PawPalette.calmGreen)
                            }
                        }
                    }
                    .padding(.leading, 4)
                }

                DynamicIslandExpandedRegion(.trailing) {
                    VStack(alignment: .trailing, spacing: 2) {
                        if context.state.isWalkActive, let startedAt = context.state.activeWalkStartedAt {
                            Text(startedAt, style: .timer)
                                .font(.system(.title3, design: .rounded).weight(.black))
                                .monospacedDigit()
                                .foregroundStyle(PawPalette.terracotta)
                                .multilineTextAlignment(.trailing)
                            Text("\(context.state.walkMinutesToday)/\(context.state.walkGoalMinutes)\(context.state.locale.hasPrefix("tr") ? "dk" : "m")")
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        } else if context.state.species == .dog && context.state.nextPeeAt > Date() {
                            Text(timerInterval: Date()...context.state.nextPeeAt, countsDown: true)
                                .font(.system(.title3, design: .rounded).weight(.bold))
                                .monospacedDigit()
                                .foregroundStyle(context.state.state.tintColor)
                                .multilineTextAlignment(.trailing)
                            Text(context.state.state.label(locale: context.state.locale, species: context.state.species))
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        } else if context.state.species == .dog {
                            Text(context.state.locale.hasPrefix("tr") ? "ŞİMDİ!" : "NOW!")
                                .font(.system(.title3, design: .rounded).weight(.black))
                                .foregroundStyle(PawPalette.codeRed)
                            Text(context.state.state.label(locale: context.state.locale, species: .dog))
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        } else {
                            Text("\(context.state.walkMinutesToday)/\(context.state.walkGoalMinutes)\(context.state.locale.hasPrefix("tr") ? "dk" : "m")")
                                .font(.system(.title3, design: .rounded).weight(.bold))
                                .monospacedDigit()
                                .foregroundStyle(PawPalette.terracotta)
                            Text(context.state.locale.hasPrefix("tr") ? "Oyun Hedefi" : "Play Goal")
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }
                    }
                    .padding(.trailing, 4)
                }

                DynamicIslandExpandedRegion(.center) {
                    VStack(spacing: 5) {
                        HStack(spacing: 8) {
                            Label(
                                "\(context.state.walkMinutesToday)/\(context.state.walkGoalMinutes)\(context.state.locale.hasPrefix("tr") ? "dk" : "m")",
                                systemImage: context.state.species == .cat ? "sparkles" : "figure.walk"
                            )
                            .font(.caption2.weight(.bold))
                            .foregroundStyle(PawPalette.terracotta)

                            Label("\(context.state.nutritionPercent)%", systemImage: "fork.knife")
                                .font(.caption2.weight(.bold))
                                .foregroundStyle(PawPalette.warmAmber)

                            Label("\(context.state.hydrationPercent)%", systemImage: "drop.fill")
                                .font(.caption2.weight(.bold))
                                .foregroundStyle(PawPalette.skyWater)
                        }
                        .padding(.horizontal, 10)
                        .padding(.vertical, 4)
                        .background(.white.opacity(0.12))
                        .clipShape(Capsule())

                        ProgressView(
                            value: context.state.isWalkActive
                                ? max(0.08, context.state.walkProgress)
                                : Double(max(5, context.state.vitalityScore)) / 100.0,
                            total: 1.0
                        )
                        .tint(context.state.isWalkActive ? PawPalette.terracotta : PawPalette.calmGreen)
                    }
                }

                DynamicIslandExpandedRegion(.bottom) {
                    let isTR = context.state.locale.hasPrefix("tr")
                    let isCat = context.state.species == .cat

                    HStack(spacing: 8) {
                        if context.state.isWalkActive {
                            Button(intent: LogQuickEventIntent(kind: .toggleWalk)) {
                                Label(
                                    isTR ? "Seansı Bitir" : "Finish",
                                    systemImage: "checkmark.circle.fill"
                                )
                                .font(.caption.weight(.bold))
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 7)
                                .background(PawPalette.calmGreen)
                                .foregroundStyle(.white)
                                .clipShape(Capsule())
                            }
                            .buttonStyle(.plain)

                            Button(intent: LogQuickEventIntent(kind: isCat ? .water : .peeOutdoor)) {
                                Label(
                                    isCat ? (isTR ? "+Su" : "+Water") : (isTR ? "Dışarı Çiş" : "Potty"),
                                    systemImage: isCat ? "drop.fill" : "pawprint.fill"
                                )
                                .font(.caption.weight(.bold))
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 7)
                                .background(PawPalette.terracotta)
                                .foregroundStyle(.white)
                                .clipShape(Capsule())
                            }
                            .buttonStyle(.plain)
                        } else {
                            Button(intent: LogQuickEventIntent(kind: isCat ? .litterClean : .peeOutdoor)) {
                                Label(
                                    isCat
                                        ? (isTR ? "Kumu Temizle" : "Scoop Litter")
                                        : (isTR ? "Dışarıda Çiş" : "Outdoor Pee"),
                                    systemImage: isCat ? "sparkles" : "checkmark.circle.fill"
                                )
                                .font(.caption.weight(.bold))
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 7)
                                .background(PawPalette.deepPine)
                                .foregroundStyle(PawPalette.oatmeal)
                                .clipShape(Capsule())
                            }
                            .buttonStyle(.plain)

                            Button(intent: LogQuickEventIntent(kind: .toggleWalk)) {
                                Label(
                                    isCat
                                        ? (isTR ? "Oyun Başlat" : "Start Play")
                                        : (isTR ? "Yürüyüş Başlat" : "Start Walk"),
                                    systemImage: isCat ? "sparkles" : "figure.walk"
                                )
                                .font(.caption.weight(.bold))
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 7)
                                .background(PawPalette.terracotta)
                                .foregroundStyle(.white)
                                .clipShape(Capsule())
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .padding(.top, 2)
                }
            } compactLeading: {
                HStack(spacing: 4) {
                    Text(context.attributes.puppyAvatar)
                        .font(.caption2)
                    Circle()
                        .fill(context.state.isWalkActive ? PawPalette.terracotta : context.state.state.tintColor)
                        .frame(width: 7, height: 7)
                }
            } compactTrailing: {
                if context.state.isWalkActive, let startedAt = context.state.activeWalkStartedAt {
                    Text(startedAt, style: .timer)
                        .font(.system(.caption2, design: .rounded).weight(.bold))
                        .monospacedDigit()
                        .foregroundStyle(PawPalette.terracotta)
                        .frame(maxWidth: 48)
                } else if context.state.species == .dog && context.state.nextPeeAt > Date() {
                    Text(timerInterval: Date()...context.state.nextPeeAt, countsDown: true)
                        .font(.system(.caption2, design: .rounded).weight(.bold))
                        .monospacedDigit()
                        .foregroundStyle(context.state.state.tintColor)
                        .frame(maxWidth: 46)
                } else {
                    Text("✨\(context.state.vitalityScore)")
                        .font(.system(.caption2, design: .rounded).weight(.black))
                        .foregroundStyle(PawPalette.calmGreen)
                }
            } minimal: {
                ZStack {
                    Circle()
                        .stroke(
                            context.state.isWalkActive ? PawPalette.terracotta : context.state.state.tintColor,
                            lineWidth: 2
                        )
                    Image(systemName: context.state.isWalkActive
                          ? (context.state.species == .cat ? "sparkles" : "figure.walk")
                          : "pawprint.fill")
                        .font(.system(size: 10))
                        .foregroundStyle(
                            context.state.isWalkActive ? PawPalette.terracotta : context.state.state.tintColor
                        )
                }
            }
            .widgetURL(URL(string: "pawpulse://home"))
            .keylineTint(context.state.isWalkActive ? PawPalette.terracotta : context.state.state.tintColor)
        }
    }
}

// MARK: - Lock Screen & StandBy Banner

private struct LockScreenCompanionActivityBanner: View {
    let attributes: PottyActivityAttributes
    let state: PottyActivityAttributes.ContentState

    private var isTR: Bool { state.locale.lowercased().hasPrefix("tr") }
    private var isCat: Bool { state.species == .cat }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 10) {
                ZStack {
                    Circle()
                        .fill(PawPalette.softSage)
                        .frame(width: 40, height: 40)
                    Text(attributes.puppyAvatar)
                        .font(.title3)
                }

                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 6) {
                        Text(attributes.puppyName)
                            .font(.system(.subheadline, design: .rounded).weight(.bold))
                            .foregroundStyle(PawPalette.ink)
                        Text(
                            state.isWalkActive
                                ? (isCat ? (isTR ? "Canlı Oyun" : "Live Play") : (isTR ? "Canlı Yürüyüş" : "Live Walk"))
                                : "\(state.moodEmoji) \(state.vitalityScore)/100"
                        )
                        .font(.caption2.weight(.bold))
                        .padding(.horizontal, 7)
                        .padding(.vertical, 2)
                        .background(
                            (state.isWalkActive ? PawPalette.terracotta : PawPalette.calmGreen).opacity(0.16)
                        )
                        .foregroundStyle(state.isWalkActive ? PawPalette.terracotta : PawPalette.calmGreen)
                        .clipShape(Capsule())

                        Spacer()

                        if state.isWalkActive, let startedAt = state.activeWalkStartedAt {
                            Text(startedAt, style: .timer)
                                .font(.system(.headline, design: .rounded).weight(.black))
                                .monospacedDigit()
                                .foregroundStyle(PawPalette.terracotta)
                        } else if !isCat && state.nextPeeAt > Date() {
                            Text(timerInterval: Date()...state.nextPeeAt, countsDown: true)
                                .font(.system(.headline, design: .rounded).weight(.black))
                                .monospacedDigit()
                                .foregroundStyle(state.state.tintColor)
                        } else {
                            Text("\(state.walkMinutesToday)/\(state.walkGoalMinutes)\(isTR ? "dk" : "m")")
                                .font(.system(.headline, design: .rounded).weight(.black))
                                .monospacedDigit()
                                .foregroundStyle(PawPalette.deepPine)
                        }
                    }

                    Text(state.nextActionTitle.isEmpty ? state.triggerLabel : state.nextActionTitle)
                        .font(.caption)
                        .foregroundStyle(PawPalette.ink.opacity(0.75))
                        .lineLimit(1)
                }
            }

            // Companion Walk/Play & Hydration Progress Row
            HStack(spacing: 10) {
                ProgressView(value: max(0.06, state.walkProgress), total: 1.0)
                    .tint(PawPalette.terracotta)
                Text("\(state.walkMinutesToday)/\(state.walkGoalMinutes)\(isTR ? "dk" : "m")")
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(PawPalette.deepPine)
                Text("💧\(state.hydrationPercent)%")
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(PawPalette.skyWater)
            }

            HStack(spacing: 8) {
                if state.isWalkActive {
                    Button(intent: LogQuickEventIntent(kind: .toggleWalk)) {
                        Label(
                            isTR ? "Seansı Bitir 🎉" : "Finish Session 🎉",
                            systemImage: "checkmark.circle.fill"
                        )
                        .font(.caption.weight(.bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 7)
                        .background(PawPalette.calmGreen)
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                    }
                    .buttonStyle(.plain)

                    Button(intent: LogQuickEventIntent(kind: isCat ? .water : .peeOutdoor)) {
                        Label(
                            isCat ? (isTR ? "Su Ekle 💧" : "Log Water 💧") : (isTR ? "Dışarıda Çiş 🐾" : "Log Potty 🐾"),
                            systemImage: isCat ? "drop.fill" : "pawprint.fill"
                        )
                        .font(.caption.weight(.bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 7)
                        .background(PawPalette.terracotta)
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                    }
                    .buttonStyle(.plain)
                } else {
                    Button(intent: LogQuickEventIntent(kind: isCat ? .litterClean : .peeOutdoor)) {
                        Label(
                            isCat
                                ? (isTR ? "Kumu Temizle ✨" : "Scoop Litter ✨")
                                : (isTR ? "Dışarıda Çiş 🎉" : "Outdoor Pee 🎉"),
                            systemImage: isCat ? "sparkles" : "checkmark.circle.fill"
                        )
                        .font(.caption.weight(.bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 7)
                        .background(PawPalette.deepPine)
                        .foregroundStyle(PawPalette.oatmeal)
                        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                    }
                    .buttonStyle(.plain)

                    Button(intent: LogQuickEventIntent(kind: .toggleWalk)) {
                        Label(
                            isCat
                                ? (isTR ? "Oyun Başlat 🧶" : "Start Play 🧶")
                                : (isTR ? "Yürüyüş Başlat 🦮" : "Start Walk 🦮"),
                            systemImage: isCat ? "sparkles" : "figure.walk"
                        )
                        .font(.caption.weight(.bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 7)
                        .background(PawPalette.terracotta)
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                    }
                    .buttonStyle(.plain)
                }
            }
        }
        .padding(14)
    }
}
