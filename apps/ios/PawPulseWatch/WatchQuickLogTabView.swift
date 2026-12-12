import SwiftUI

public struct WatchQuickLogTabView: View {
    @Bindable var manager: WatchSessionManager

    private var snap: WatchPetSnapshot { manager.snapshot }
    private var isTR: Bool { snap.isTurkish }
    private var isCat: Bool { snap.species == .cat }

    private let columns = [
        GridItem(.flexible(), spacing: 6),
        GridItem(.flexible(), spacing: 6)
    ]

    public init(manager: WatchSessionManager) {
        self.manager = manager
    }

    public var body: some View {
        ScrollView {
            VStack(spacing: 8) {
                HStack {
                    Text(isTR ? "Hızlı Kayıt" : "Quick Log")
                        .font(.system(.caption, design: .rounded).weight(.bold))
                        .foregroundStyle(WatchTheme.oatmealText)
                    Spacer()
                    Text("\(snap.avatarEmoji) \(snap.petName)")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(WatchTheme.softSage)
                        .lineLimit(1)
                }

                // Live mini summary counters
                HStack(spacing: 6) {
                    miniChip(
                        icon: "fork.knife",
                        text: "\(snap.mealsToday)/\(snap.mealsGoal)",
                        tint: WatchTheme.warmAmber
                    )
                    miniChip(
                        icon: "drop.fill",
                        text: "\(snap.waterMlToday) ml",
                        tint: WatchTheme.skyWater
                    )
                }

                LazyVGrid(columns: columns, spacing: 6) {
                    if isCat {
                        quickButton(
                            title: isTR ? "Kumu Temizle" : "Scoop Litter",
                            subtitle: isTR ? "Tertemiz" : "Fresh",
                            symbol: "sparkles",
                            tint: WatchTheme.calmGreen,
                            command: .logLitterClean
                        )
                        quickButton(
                            title: isTR ? "Kum Ziyareti" : "Litter Visit",
                            subtitle: isTR ? "Tuvalet" : "Potty",
                            symbol: "pawprint.fill",
                            tint: WatchTheme.terracotta,
                            command: .logPee
                        )
                    } else {
                        quickButton(
                            title: isTR ? "Dışarı Çiş" : "Outdoor Pee",
                            subtitle: isTR ? "Temiz" : "Clean",
                            symbol: "drop.fill",
                            tint: WatchTheme.calmGreen,
                            command: .logPee
                        )
                        quickButton(
                            title: isTR ? "Dışarı Kaka" : "Outdoor Poop",
                            subtitle: isTR ? "Kaydet" : "Log",
                            symbol: "leaf.fill",
                            tint: WatchTheme.terracotta,
                            command: .logPoop
                        )
                    }

                    quickButton(
                        title: isTR ? "Öğün" : "Meal",
                        subtitle: isCat ? "+45g" : "+110g",
                        symbol: "fork.knife",
                        tint: WatchTheme.warmAmber,
                        command: .logMeal
                    )

                    quickButton(
                        title: isTR ? "Su" : "Water",
                        subtitle: isCat ? "+50 ml" : "+100 ml",
                        symbol: "drop.circle.fill",
                        tint: WatchTheme.skyWater,
                        command: .logWater
                    )

                    quickButton(
                        title: isTR ? "Ödül" : "Treat",
                        subtitle: isCat ? "+15 kcal" : "+25 kcal",
                        symbol: "star.fill",
                        tint: Color(red: 0.94, green: 0.48, blue: 0.52),
                        command: .logTreat
                    )

                    quickButton(
                        title: snap.isSleeping
                            ? (isTR ? "Uyandı" : "Woke Up")
                            : (isTR ? "Uyku" : "Nap"),
                        subtitle: snap.isSleeping
                            ? (isTR ? "Aktif" : "Awake")
                            : (isTR ? "Dinlen" : "Rest"),
                        symbol: snap.isSleeping ? "sun.max.fill" : "moon.zzz.fill",
                        tint: WatchTheme.twilightPlum,
                        command: .toggleNap
                    )
                }
            }
            .padding(.horizontal, 6)
            .padding(.bottom, 12)
        }
        .containerBackground(
            LinearGradient(
                colors: [WatchTheme.deepPine.opacity(0.9), WatchTheme.pineNight, .black],
                startPoint: .top,
                endPoint: .bottom
            ),
            for: .tabView
        )
    }

    private func miniChip(icon: String, text: String, tint: Color) -> some View {
        HStack(spacing: 4) {
            Image(systemName: icon)
                .font(.system(size: 9, weight: .bold))
                .foregroundStyle(tint)
            Text(text)
                .font(.system(size: 10, weight: .bold, design: .rounded))
                .foregroundStyle(WatchTheme.oatmealText)
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 5)
        .background(WatchTheme.cardSurface)
        .clipShape(Capsule())
    }

    private func quickButton(
        title: String,
        subtitle: String,
        symbol: String,
        tint: Color,
        command: WatchQuickCommandType
    ) -> some View {
        Button {
            manager.performQuickLog(command)
        } label: {
            VStack(spacing: 4) {
                Image(systemName: symbol)
                    .font(.system(size: 18, weight: .bold))
                    .foregroundStyle(tint)
                Text(title)
                    .font(.system(size: 11, weight: .bold, design: .rounded))
                    .foregroundStyle(WatchTheme.oatmealText)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
                Text(subtitle)
                    .font(.system(size: 9, weight: .semibold))
                    .foregroundStyle(WatchTheme.softSage)
                    .lineLimit(1)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 10)
            .padding(.horizontal, 4)
            .background(tint.opacity(0.18))
            .overlay(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .stroke(tint.opacity(0.35), lineWidth: 1)
            )
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        }
        .buttonStyle(.plain)
    }
}
