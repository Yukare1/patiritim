import SwiftUI

// MARK: - 5-Tab Dog & Cat Companion Root Navigation

public struct RootView: View {
    @Bindable var store: AppStore
    @Environment(\.scenePhase) private var scenePhase

    public init(store: AppStore) {
        self.store = store
    }

    public var body: some View {
        Group {
            if store.hasCompletedOnboarding {
                mainTabExperience
                    .transition(.opacity.combined(with: .scale(scale: 0.98)))
            } else {
                OnboardingFlowView(store: store)
                    .transition(.opacity)
            }
        }
        .animation(.spring(response: 0.45, dampingFraction: 0.86), value: store.hasCompletedOnboarding)
        .sheet(isPresented: $store.showPaywallSheet) {
            PaywallView(store: store, isFromOnboarding: false) {
                store.showPaywallSheet = false
            }
        }
        .onChange(of: scenePhase) { _, newPhase in
            if newPhase == .active {
                store.consumePendingWidgetEvents()
                store.refreshLiveActivityStatus()
                store.syncWidgetsAndLiveActivity()
            }
        }
        .onOpenURL { url in
            guard url.scheme == "pawpulse" else { return }
            switch url.host?.lowercased() {
            case "activity", "walk", "play": store.selectedTab = 1
            case "nutrition", "food", "water": store.selectedTab = 2
            case "health", "vaccines": store.selectedTab = 3
            case "pack", "watch", "settings": store.selectedTab = 4
            default: store.selectedTab = 0
            }
        }
    }

    private var mainTabExperience: some View {
        ZStack(alignment: .bottom) {
            TabView(selection: $store.selectedTab) {
                CompanionHubView(store: store)
                    .tabItem {
                        Label(store.t("nav.home"), systemImage: "pawprint.fill")
                    }
                    .tag(0)

                ActivityGoalsView(store: store)
                    .tabItem {
                        Label(
                            store.t("nav.activity"),
                            systemImage: store.profile.species == .cat ? "sparkles" : "figure.walk"
                        )
                    }
                    .tag(1)

                NutritionView(store: store)
                    .tabItem {
                        Label(store.t("nav.nutrition"), systemImage: "fork.knife")
                    }
                    .tag(2)

                HealthTabView(store: store)
                    .tabItem {
                        Label(store.t("nav.health"), systemImage: "heart.text.square.fill")
                    }
                    .tag(3)

                PackSettingsView(store: store)
                    .tabItem {
                        Label(store.t("nav.pack"), systemImage: "person.3.fill")
                    }
                    .tag(4)
            }
            .tint(AppTheme.deepPine)

            // Floating Tactile Toast with 1-Tap Undo
            if let message = store.toastMessage {
                HStack(spacing: 12) {
                    Text(message)
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(AppTheme.oatmeal)
                        .lineLimit(2)

                    Spacer(minLength: 4)

                    if store.lastLoggedEventId != nil {
                        Button(store.t("common.undo")) {
                            withAnimation(.spring(response: 0.3, dampingFraction: 0.8)) {
                                store.undoLastEvent()
                            }
                        }
                        .font(.caption.weight(.black))
                        .padding(.horizontal, 10)
                        .padding(.vertical, 5)
                        .background(AppTheme.terracotta)
                        .foregroundStyle(.white)
                        .clipShape(Capsule())
                    }
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 12)
                .background(AppTheme.deepPine)
                .clipShape(Capsule())
                .shadow(color: AppTheme.deepPine.opacity(0.28), radius: 14, x: 0, y: 6)
                .padding(.horizontal, 20)
                .padding(.bottom, 64)
                .transition(.move(edge: .bottom).combined(with: .opacity))
            }
        }
        .animation(.spring(response: 0.35, dampingFraction: 0.8), value: store.toastMessage)
    }
}
