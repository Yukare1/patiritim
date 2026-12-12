import SwiftUI
import UIKit

public struct CarePassportView: View {
    @Bindable var store: AppStore
    @Environment(\.dismiss) private var dismiss
    @State private var copied = false

    public init(store: AppStore) {
        self.store = store
    }

    private var passport: CarePassportData {
        store.carePassport
    }

    private var shareText: String {
        store.locale == .tr ? passport.shareTextTR : passport.shareTextEN
    }

    public var body: some View {
        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 16) {
                        // Passport Summary Card
                        VStack(alignment: .leading, spacing: 12) {
                            HStack {
                                VStack(alignment: .leading, spacing: 3) {
                                    Text("\(store.profile.avatarEmoji) \(passport.puppyName)")
                                        .font(.title2.weight(.black))
                                        .foregroundStyle(AppTheme.oatmeal)
                                    Text("\(passport.species.displayName(locale: store.locale)) • \(store.locale == .tr ? passport.breedNameTR : passport.breedNameEN)")
                                        .font(.caption.weight(.semibold))
                                        .foregroundStyle(AppTheme.softSage)
                                }
                                Spacer()
                                PillBadge(passport.lifeStage.label(locale: store.locale), tint: AppTheme.warmAmber, filled: true)
                            }

                            if let nextEvent = passport.nextHealthEvent {
                                HStack(spacing: 8) {
                                    Image(systemName: nextEvent.symbolName)
                                        .foregroundStyle(AppTheme.warmAmber)
                                    Text("\(nextEvent.title(locale: store.locale)) • \(nextEvent.dueDateIso) (\(nextEvent.countdownText(locale: store.locale)))")
                                        .font(.caption2.weight(.bold))
                                        .foregroundStyle(AppTheme.oatmeal)
                                        .lineLimit(2)
                                }
                                .padding(9)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(Color.white.opacity(0.12))
                                .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
                            }

                            Text(shareText)
                                .font(.system(.caption, design: .monospaced))
                                .foregroundStyle(AppTheme.oatmeal.opacity(0.92))
                                .textSelection(.enabled)
                        }
                        .padding(18)
                        .background(AppTheme.heroGradient(for: passport.species))
                        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))

                        // Recorded & Upcoming Vaccine Dates Summary (#8)
                        if !passport.completedVaccines.isEmpty || !passport.upcomingVaccines.isEmpty {
                            VStack(alignment: .leading, spacing: 10) {
                                Text(store.t("health.vaccinesTitle"))
                                    .font(.headline.weight(.black))
                                    .foregroundStyle(AppTheme.deepPine)

                                ForEach(passport.completedVaccines) { vac in
                                    HStack(alignment: .top, spacing: 8) {
                                        Image(systemName: "checkmark.seal.fill")
                                            .foregroundStyle(AppTheme.calmGreen)
                                        VStack(alignment: .leading, spacing: 2) {
                                            Text(vac.name(locale: store.locale))
                                                .font(.caption.weight(.bold))
                                                .foregroundStyle(AppTheme.deepPine)
                                            Text("\(store.locale == .tr ? "Yapıldı" : "Given"): \(vac.completedDateIso ?? "—") • \(store.locale == .tr ? "Sonraki" : "Next"): \(vac.nextDueDateIso)")
                                                .font(.caption2)
                                                .foregroundStyle(AppTheme.inkSecondary)
                                        }
                                        Spacer()
                                        PillBadge(
                                            store.t("vaccine.status.\(vac.status.rawValue)"),
                                            tint: AppTheme.color(for: vac.status)
                                        )
                                    }
                                }

                                if !passport.completedVaccines.isEmpty && !passport.upcomingVaccines.isEmpty {
                                    Divider()
                                }

                                ForEach(passport.upcomingVaccines) { vac in
                                    let statusTint = AppTheme.color(for: vac.status)
                                    HStack(alignment: .top, spacing: 8) {
                                        Image(systemName: vac.isOverdue ? "exclamationmark.circle.fill" : "calendar.badge.clock")
                                            .foregroundStyle(statusTint)
                                        VStack(alignment: .leading, spacing: 2) {
                                            Text(vac.name(locale: store.locale))
                                                .font(.caption.weight(.bold))
                                                .foregroundStyle(AppTheme.deepPine)
                                            Text("\(store.locale == .tr ? "Tarih" : "Due"): \(vac.nextDueDateIso) • \(vac.countdownLabel(locale: store.locale))")
                                                .font(.caption2.weight(.semibold))
                                                .foregroundStyle(statusTint)
                                        }
                                        Spacer()
                                        PillBadge(
                                            store.t("vaccine.status.\(vac.status.rawValue)"),
                                            tint: statusTint,
                                            filled: vac.isOverdue
                                        )
                                    }
                                }
                            }
                            .editorialCard()
                        }

                        // Editable Sitter / Vet Fields
                        VStack(alignment: .leading, spacing: 12) {
                            Text(store.locale == .tr ? "Klinik & Bakıcı Bilgileri" : "Vet & Sitter Details")
                                .font(.headline.weight(.black))
                                .foregroundStyle(AppTheme.deepPine)

                            passportField(label: store.locale == .tr ? "Veteriner / Klinik" : "Vet / Clinic Name", text: $store.profile.vetName)
                            passportField(label: store.locale == .tr ? "Veteriner Telefon" : "Vet Phone", text: $store.profile.vetPhone)
                            passportField(label: store.locale == .tr ? "Mikroçip No" : "Microchip ID", text: $store.profile.microchipId)
                            passportField(label: store.locale == .tr ? "Mama Markası" : "Food Brand", text: $store.profile.foodBrand)
                            passportField(label: store.locale == .tr ? "Alerjiler / Özel Not" : "Allergies / Special Notes", text: $store.profile.allergies)
                        }
                        .editorialCard()

                        // Copy + Native ShareLink Actions
                        HStack(spacing: 10) {
                            Button {
                                UIPasteboard.general.string = shareText
                                HapticsManager.shared.outdoorCelebration()
                                copied = true
                                Task {
                                    try? await Task.sleep(for: .seconds(2))
                                    copied = false
                                }
                            } label: {
                                Label(copied ? store.t("common.copied") : store.t("common.copy"), systemImage: copied ? "checkmark" : "doc.on.doc")
                                    .font(.subheadline.weight(.bold))
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 14)
                                    .background(AppTheme.deepPine)
                                    .foregroundStyle(AppTheme.oatmeal)
                                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                            }
                            .buttonStyle(TactileButtonStyle())

                            ShareLink(item: shareText) {
                                Label(store.t("common.share"), systemImage: "square.and.arrow.up")
                                    .font(.subheadline.weight(.bold))
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 14)
                                    .background(AppTheme.terracotta)
                                    .foregroundStyle(.white)
                                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                            }
                            .buttonStyle(TactileButtonStyle())
                        }
                    }
                    .padding(16)
                }
            }
            .navigationTitle(store.t("health.passportTitle"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button(store.t("common.done")) { dismiss() }
                        .fontWeight(.bold)
                }
            }
        }
    }

    private func passportField(label: String, text: Binding<String>) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(label)
                .font(.caption2.weight(.bold))
                .foregroundStyle(AppTheme.inkSecondary)
            TextField(label, text: text)
                .font(.subheadline)
                .padding(11)
                .background(AppTheme.warmPaper)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(AppTheme.border, lineWidth: 1))
        }
    }
}
