import AppIntents

public struct PawPulseShortcutsProvider: AppShortcutsProvider {
    public static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: LogQuickEventIntent(kind: .toggleWalk),
            phrases: [
                "Start a walk in \(.applicationName)",
                "Start play session in \(.applicationName)",
                "Finish walk in \(.applicationName)"
            ],
            shortTitle: "Start / Finish Walk",
            systemImageName: "figure.walk"
        )
        AppShortcut(
            intent: LogQuickEventIntent(kind: .meal),
            phrases: [
                "Log pet meal in \(.applicationName)",
                "Feed my pet in \(.applicationName)"
            ],
            shortTitle: "Log Meal",
            systemImageName: "fork.knife"
        )
        AppShortcut(
            intent: LogQuickEventIntent(kind: .water),
            phrases: [
                "Log pet water in \(.applicationName)",
                "Add water in \(.applicationName)"
            ],
            shortTitle: "Log Water",
            systemImageName: "drop.fill"
        )
        AppShortcut(
            intent: LogQuickEventIntent(kind: .peeOutdoor),
            phrases: [
                "Log potty in \(.applicationName)",
                "Log outdoor pee in \(.applicationName)",
                "Log litter visit in \(.applicationName)"
            ],
            shortTitle: "Log Potty / Litter",
            systemImageName: "pawprint.fill"
        )
        AppShortcut(
            intent: LogQuickEventIntent(kind: .litterClean),
            phrases: [
                "Scoop litter box in \(.applicationName)",
                "Clean litter in \(.applicationName)"
            ],
            shortTitle: "Scoop Litter Box",
            systemImageName: "sparkles"
        )
        AppShortcut(
            intent: LogQuickEventIntent(kind: .toggleNap),
            phrases: [
                "Toggle pet nap in \(.applicationName)",
                "Pet woke up in \(.applicationName)"
            ],
            shortTitle: "Toggle Nap",
            systemImageName: "moon.zzz.fill"
        )
    }
}
