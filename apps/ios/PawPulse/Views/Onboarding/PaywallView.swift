import StoreKit
import SwiftUI

public struct PaywallView: View {
    @Bindable var store: AppStore
    @State private var purchases = PurchaseManager.shared
    @State private var selectedPlanId: String = PurchaseManager.annualPassProductId

    let isFromOnboarding: Bool
    let onFinish: () -> Void

    public init(store: AppStore, isFromOnboarding: Bool, onFinish: @escaping () -> Void) {
        self.store = store
        self.isFromOnboarding = isFromOnboarding
        self.onFinish = onFinish
    }

    private var annualDisplayPrice: String {
        purchases.product(for: PurchaseManager.annualPassProductId)?.displayPrice ?? store.t("paywall.planAnnual.price")
    }

    private var puppyDisplayPrice: String {
        purchases.product(for: PurchaseManager.puppyPassProductId)?.displayPrice ?? store.t("paywall.planPuppy.price")
    }

    public var body: some View {
        NavigationStack {
            ZStack {
                AppTheme.oatmeal.ignoresSafeArea()

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 18) {
                        // Editorial Hero Banner
                        VStack(spacing: 10) {
                            ZStack {
                                Circle()
                                    .fill(AppTheme.terracotta.opacity(0.16))
                                    .frame(width: 72, height: 72)
                                Image(systemName: "crown.fill")
                                    .font(.system(size: 32))
                                    .foregroundStyle(AppTheme.terracotta)
                            }

                            Text(store.t("paywall.title"))
                                .font(.system(size: 27, weight: .black, design: .rounded))
                                .foregroundStyle(AppTheme.deepPine)
                                .multilineTextAlignment(.center)

                            Text(store.t("paywall.subtitle"))
                                .font(.subheadline)
                                .foregroundStyle(AppTheme.inkSecondary)
                                .multilineTextAlignment(.center)
                        }
                        .padding(.top, 8)

                        // Dog & Cat Companion Pro Features List
                        VStack(alignment: .leading, spacing: 11) {
                            featureRow("paywall.feature1", icon: "sparkles")
                            featureRow("paywall.feature2", icon: "applewatch.radiowaves.left.and.right")
                            featureRow("paywall.feature3", icon: "fork.knife")
                            featureRow("paywall.feature4", icon: "syringe.fill")
                            featureRow("paywall.feature5", icon: "person.3.fill")
                        }
                        .editorialCard()

                        // StoreKit 2 Plan Cards
                        VStack(spacing: 12) {
                            planCard(
                                productId: PurchaseManager.annualPassProductId,
                                badge: store.t("paywall.planAnnual.badge"),
                                title: store.t("paywall.planAnnual.title"),
                                price: annualDisplayPrice,
                                period: store.t("paywall.planAnnual.period")
                            )

                            planCard(
                                productId: PurchaseManager.puppyPassProductId,
                                badge: store.t("paywall.planPuppy.badge"),
                                title: store.t("paywall.planPuppy.title"),
                                price: puppyDisplayPrice,
                                period: store.t("paywall.planPuppy.period")
                            )
                        }

                        if let msg = purchases.statusMessage {
                            Text(msg)
                                .font(.caption.weight(.bold))
                                .foregroundStyle(AppTheme.calmGreen)
                        }

                        // Primary StoreKit 2 CTA
                        Button {
                            Task {
                                let success = await purchases.purchase(productId: selectedPlanId, locale: store.locale)
                                if success {
                                    onFinish()
                                }
                            }
                        } label: {
                            HStack {
                                if purchases.isPurchasing {
                                    ProgressView().tint(.white)
                                } else {
                                    Text(selectedPlanId == PurchaseManager.annualPassProductId
                                         ? store.t("paywall.ctaTrial")
                                         : store.t("paywall.ctaPuppyPass"))
                                        .font(.headline.weight(.bold))
                                }
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 16)
                            .background(AppTheme.terracotta)
                            .foregroundStyle(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                            .shadow(color: AppTheme.terracotta.opacity(0.32), radius: 10, x: 0, y: 5)
                        }
                        .buttonStyle(TactileButtonStyle())
                        .disabled(purchases.isPurchasing)

                        HStack(spacing: 16) {
                            Button(store.t("paywall.continueFree")) {
                                onFinish()
                            }
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(AppTheme.deepPine)

                            Text("•").foregroundStyle(AppTheme.border)

                            Button(store.t("paywall.restore")) {
                                Task { await purchases.restorePurchases(locale: store.locale) }
                            }
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(AppTheme.inkSecondary)
                        }

                        // Sandbox Pro Testing Switch
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(store.locale == .tr ? "Sandbox Pro Test Kilidi" : "Sandbox Pro Testing Toggle")
                                    .font(.caption.weight(.bold))
                                    .foregroundStyle(AppTheme.deepPine)
                                Text(store.locale == .tr ? "Simülatörde tüm Pro özellikleri anında test edin" : "Instantly preview Pro unlock in iOS Simulator")
                                    .font(.caption2)
                                    .foregroundStyle(AppTheme.inkSecondary)
                            }
                            Spacer()
                            Toggle("", isOn: $purchases.sandboxProOverride)
                                .labelsHidden()
                                .tint(AppTheme.deepPine)
                        }
                        .padding(12)
                        .background(AppTheme.sageMuted)
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))

                        Text(store.t("paywall.legalNote"))
                            .font(.caption2)
                            .foregroundStyle(AppTheme.inkSecondary)
                            .multilineTextAlignment(.center)
                            .padding(.bottom, 16)
                    }
                    .padding(.horizontal, 20)
                }
            }
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        onFinish()
                    } label: {
                        Image(systemName: "xmark.circle.fill")
                            .font(.title3)
                            .foregroundStyle(AppTheme.inkSecondary)
                    }
                }
            }
        }
    }

    private func featureRow(_ key: String, icon: String) -> some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: icon)
                .font(.subheadline.weight(.bold))
                .foregroundStyle(AppTheme.terracotta)
                .frame(width: 24)
            Text(store.t(key))
                .font(.footnote.weight(.semibold))
                .foregroundStyle(AppTheme.ink)
            Spacer()
        }
    }

    private func planCard(productId: String, badge: String, title: String, price: String, period: String) -> some View {
        let isSelected = selectedPlanId == productId
        return Button {
            HapticsManager.shared.gentleTap()
            selectedPlanId = productId
        } label: {
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Text(badge)
                        .font(.system(size: 10, weight: .black))
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(isSelected ? AppTheme.warmAmber : AppTheme.softSage)
                        .foregroundStyle(AppTheme.deepPine)
                        .clipShape(Capsule())
                    Spacer()
                    Image(systemName: isSelected ? "checkmark.circle.fill" : "circle")
                        .font(.title3)
                        .foregroundStyle(isSelected ? AppTheme.warmAmber : AppTheme.border)
                }

                HStack(alignment: .firstTextBaseline) {
                    Text(title)
                        .font(.headline.weight(.bold))
                        .foregroundStyle(isSelected ? AppTheme.oatmeal : AppTheme.deepPine)
                    Spacer()
                    Text(price)
                        .font(.title2.weight(.black))
                        .foregroundStyle(isSelected ? AppTheme.oatmeal : AppTheme.terracotta)
                }

                Text(period)
                    .font(.caption)
                    .foregroundStyle(isSelected ? AppTheme.oatmeal.opacity(0.85) : AppTheme.inkSecondary)
            }
            .padding(16)
            .background(isSelected ? AppTheme.deepPine : Color.white)
            .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 20, style: .continuous)
                    .stroke(isSelected ? AppTheme.terracotta : AppTheme.border, lineWidth: isSelected ? 2.5 : 1)
            )
        }
        .buttonStyle(TactileButtonStyle(scale: 0.98))
    }
}
