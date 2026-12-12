import SwiftUI
import UIKit

// MARK: - 9:16 Viral Weekly Companion Report Card with Native 1080x1920 ImageRenderer PNG Export

public struct WeeklyReportCardView: View {
    @Bindable var store: AppStore
    @Environment(\.dismiss) private var dismiss
    @State private var exportedPngURL: URL?

    public init(store: AppStore) {
        self.store = store
    }

    private var report: WeeklyReportCard {
        store.weeklyReportCard()
    }

    public var body: some View {
        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 18) {
                        // Live 9:16 Editorial Story Card
                        ReportCardCanvas(report: report, avatar: store.profile.avatarEmoji, locale: store.locale)
                            .frame(width: 315, height: 560)
                            .clipShape(RoundedRectangle(cornerRadius: 28, style: .continuous))
                            .shadow(color: AppTheme.deepPine.opacity(0.24), radius: 20, x: 0, y: 10)

                        // Native ShareLink PNG Export
                        if let pngURL = exportedPngURL {
                            ShareLink(
                                item: pngURL,
                                preview: SharePreview(
                                    "\(report.puppyName) • \(store.locale.brandName) Report Card",
                                    image: Image(systemName: "pawprint.fill")
                                )
                            ) {
                                HStack(spacing: 8) {
                                    Image(systemName: "square.and.arrow.up")
                                    Text(store.t("report.downloadCta"))
                                        .font(.headline.weight(.bold))
                                }
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 15)
                                .background(AppTheme.terracotta)
                                .foregroundStyle(.white)
                                .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                            }
                            .buttonStyle(TactileButtonStyle())
                        } else {
                            Button {
                                renderPngForSharing()
                            } label: {
                                Label(store.t("report.downloadCta"), systemImage: "photo.badge.arrow.down")
                                    .font(.headline.weight(.bold))
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 15)
                                    .background(AppTheme.deepPine)
                                    .foregroundStyle(AppTheme.oatmeal)
                                    .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                            }
                            .buttonStyle(TactileButtonStyle())
                        }
                    }
                    .padding(20)
                }
            }
            .navigationTitle(store.t("report.title"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button(store.t("common.done")) { dismiss() }
                        .fontWeight(.bold)
                }
            }
            .onAppear {
                renderPngForSharing()
            }
        }
    }

    private func renderPngForSharing() {
        let canvas = ReportCardCanvas(report: report, avatar: store.profile.avatarEmoji, locale: store.locale)
            .frame(width: 360, height: 640)
        let renderer = ImageRenderer(content: canvas)
        renderer.scale = 3.0 // Crisp 1080 x 1920 9:16 Story PNG
        if let uiImage = renderer.uiImage, let data = uiImage.pngData() {
            let url = FileManager.default.temporaryDirectory
                .appendingPathComponent("PawPulse_\(report.puppyName)_CompanionReport.png")
            try? data.write(to: url, options: .atomic)
            exportedPngURL = url
        }
    }
}

private struct ReportCardCanvas: View {
    let report: WeeklyReportCard
    let avatar: String
    let locale: AppLocale

    var body: some View {
        let isCat = report.species == .cat

        ZStack {
            AppTheme.heroGradient(for: report.species)

            VStack(spacing: 15) {
                // Brand Header
                HStack {
                    HStack(spacing: 6) {
                        Image(systemName: "pawprint.fill")
                            .foregroundStyle(AppTheme.warmAmber)
                        Text(locale.brandName.uppercased())
                            .font(.caption.weight(.black))
                            .tracking(1.4)
                            .foregroundStyle(AppTheme.oatmeal)
                    }
                    Spacer()
                    Text("\(report.weekStartIso) → \(report.weekEndIso)")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(AppTheme.oatmeal.opacity(0.75))
                }

                // Avatar + Grade Stamp
                HStack(alignment: .center) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("\(avatar) \(report.puppyName)")
                            .font(.system(size: 25, weight: .black, design: .rounded))
                            .foregroundStyle(AppTheme.oatmeal)
                        Text("\(locale == .tr ? report.breedNameTR : report.breedNameEN) • \(report.species.displayName(locale: locale))")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(AppTheme.softSage)
                    }
                    Spacer()
                    VStack(spacing: 1) {
                        Text(L10n.t("report.grade", locale: locale).uppercased())
                            .font(.system(size: 8, weight: .black))
                            .foregroundStyle(AppTheme.deepPine)
                        Text(report.grade)
                            .font(.system(size: 30, weight: .black, design: .rounded))
                            .foregroundStyle(AppTheme.deepPine)
                    }
                    .frame(width: 64, height: 64)
                    .background(AppTheme.warmAmber)
                    .clipShape(RoundedRectangle(cornerRadius: 17, style: .continuous))
                }

                // Headline
                Text(locale == .tr ? report.headlineTR : report.headlineEN)
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(AppTheme.oatmeal)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(12)
                    .background(Color.white.opacity(0.11))
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))

                // 2x2 Companion Stats Grid (Vitality, Walk/Play Streak, Hydration, Potty/Litter)
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                    statBox(
                        value: "✨ \(report.avgVitalityScore)/100",
                        label: L10n.t("report.vitality", locale: locale),
                        accent: AppTheme.warmAmber
                    )
                    statBox(
                        value: "🔥 \(report.walkStreakDays)\(locale == .tr ? "g" : "d") • \(report.walkMinutesWeek)\(locale == .tr ? "dk" : "m")",
                        label: isCat ? (locale == .tr ? "Oyun Serisi" : "Play Streak") : L10n.t("report.walkMinutes", locale: locale),
                        accent: AppTheme.terracotta
                    )
                    statBox(
                        value: "💧 \(report.hydrationAveragePercent)%",
                        label: L10n.t("stats.hydration", locale: locale),
                        accent: AppTheme.softSky
                    )
                    statBox(
                        value: "\(report.sniperAccuracyPercent)%",
                        label: isCat ? L10n.t("stats.litter", locale: locale) : L10n.t("streak.sniperAccuracy", locale: locale),
                        accent: AppTheme.softSage
                    )
                }

                // Rank Badge Pill
                HStack(spacing: 10) {
                    Text(report.rankBadge.emoji)
                        .font(.title2)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(L10n.t("streak.rankTitle", locale: locale).uppercased())
                            .font(.system(size: 9, weight: .black))
                            .foregroundStyle(AppTheme.softSage)
                        Text(report.rankBadge.name(locale: locale))
                            .font(.headline.weight(.black))
                            .foregroundStyle(AppTheme.oatmeal)
                    }
                    Spacer()
                }
                .padding(12)
                .background(Color.white.opacity(0.09))
                .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))

                Spacer()

                Text(locale == .tr ? report.funFactTR : report.funFactEN)
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(AppTheme.softSage)
                    .multilineTextAlignment(.center)

                Text(locale == .tr ? "PatiRitim • Kedi & Köpek Yaşam Merkezi" : "PawPulse • Dog & Cat Companion Hub")
                    .font(.system(size: 10, weight: .bold))
                    .foregroundStyle(AppTheme.oatmeal.opacity(0.6))
            }
            .padding(22)
        }
    }

    private func statBox(value: String, label: String, accent: Color) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(value)
                .font(.system(.headline, design: .rounded).weight(.black))
                .foregroundStyle(accent)
                .minimumScaleFactor(0.7)
                .lineLimit(1)
            Text(label)
                .font(.system(size: 10, weight: .semibold))
                .foregroundStyle(AppTheme.oatmeal.opacity(0.82))
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(12)
        .background(Color.white.opacity(0.09))
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
    }
}
