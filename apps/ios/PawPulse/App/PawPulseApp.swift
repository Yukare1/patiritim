import SwiftUI

@main
struct PawPulseApp: App {
    @State private var store: AppStore

    init() {
        let appStore = AppStore()
        let env = ProcessInfo.processInfo.environment
        if let rawTab = env["PAWPULSE_INITIAL_TAB"], let tab = Int(rawTab), (0...4).contains(tab) {
            appStore.selectedTab = tab
        }
        _store = State(initialValue: appStore)
    }

    var body: some Scene {
        WindowGroup {
            RootView(store: store)
                .preferredColorScheme(.light)
                .tint(AppTheme.deepPine)
        }
    }
}
