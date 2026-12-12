import SwiftUI

// MARK: - Backwards-Compatible Entry Alias to Upgraded CompanionHubView

public struct HomeCommandView: View {
    @Bindable var store: AppStore

    public init(store: AppStore) {
        self.store = store
    }

    public var body: some View {
        CompanionHubView(store: store)
    }
}
