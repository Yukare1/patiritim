import SwiftUI

@main
public struct PawPulseWatchApp: App {
    @State private var manager = WatchSessionManager.shared

    public init() {}

    public var body: some Scene {
        WindowGroup {
            WatchRootView(manager: manager)
        }
    }
}

public struct WatchRootView: View {
    @Bindable var manager: WatchSessionManager
    @State private var selectedTab: Int = 0

    public init(manager: WatchSessionManager) {
        self.manager = manager
    }

    public var body: some View {
        ZStack(alignment: .top) {
            TabView(selection: $selectedTab) {
                WatchStatsTabView(manager: manager)
                    .tag(0)

                WatchWalkTrackerTabView(manager: manager)
                    .tag(1)

                WatchQuickLogTabView(manager: manager)
                    .tag(2)
            }
            .tabViewStyle(.page)

            if let toast = manager.toastMessage {
                Text(toast)
                    .font(.system(size: 11, weight: .bold, design: .rounded))
                    .foregroundStyle(.black)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 5)
                    .background(WatchTheme.oatmealText)
                    .clipShape(Capsule())
                    .shadow(radius: 4)
                    .padding(.top, 2)
                    .transition(.move(edge: .top).combined(with: .opacity))
            }
        }
        .animation(.spring(response: 0.28, dampingFraction: 0.8), value: manager.toastMessage)
        .onChange(of: manager.isWalkActive) { _, isActive in
            if isActive {
                selectedTab = 1
            }
        }
    }
}
