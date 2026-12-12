# PawPulse iOS WidgetKit, Dynamic Island Live Activity & App Intents Extension

Production-ready SwiftUI extension targets for **PawPulse / PatiRitim** (iOS 17+, Swift 5.9+, **0 external dependencies**, **0 AI API calls**).

## Included Swift Files

| File | Responsibility |
| --- | --- |
| `PawPulseAttributes.swift` | Shared `ActivityAttributes` (`PawPulseActivityAttributes`), Warm Editorial Pet Care color palette, `PawPulseWidgetSnapshot` JSON model, and `PawPulseSharedStore` (`UserDefaults(suiteName: "group.com.pawpulse.app")`) |
| `PawPulseLiveActivity.swift` | `ActivityConfiguration` for Dynamic Island (`.expanded`, `.compactLeading`, `.compactTrailing`, `.minimal`) and Lock Screen / StandBy banner (`"Potty window in 11m 🐾"`) with live ticking timer and interactive quick-log buttons |
| `PawPulseHomeWidget.swift` | `WidgetBundle` (`PawPulseWidgetsBundle`), 5-minute stepped `TimelineProvider`, Home Screen `.systemSmall` + `.systemMedium`, and Lock Screen `.accessoryCircular` + `.accessoryRectangular` + `.accessoryInline` widgets |
| `LogPottyIntent.swift` | iOS 17 `LiveActivityIntent` & `AppShortcutsProvider` (`LogOutdoorPeeIntent`, `LogOutdoorPoopIntent`, `ClaimPottyWalkIntent`, `ToggleNapIntent`) enabling 1-tap logging directly from the Lock Screen, Home Screen, Dynamic Island, and Siri |

## Xcode / EAS Prebuild Integration Steps

1. **Run Expo Prebuild** inside `apps/mobile`:
   ```bash
   npx expo prebuild --platform ios
   ```
2. **Enable App Groups & Live Activities** on the main `PawPulse` iOS target (already declared in `apps/mobile/app.config.ts`):
   - Entitlement: `com.apple.security.application-groups` → `group.com.pawpulse.app`
   - `Info.plist`: `NSSupportsLiveActivities = true`, `NSSupportsLiveActivitiesFrequentUpdates = true`
3. **Add the Widget Extension Target in Xcode** (or via `@bacons/apple-targets` EAS plugin):
   - File → New → Target → **Widget Extension** → Name: `PawPulseWidgets` (check **Include Live Activity** and **Include Configuration App Intent**).
   - Add App Group capability `group.com.pawpulse.app` to the `PawPulseWidgets` target.
   - Replace the generated starter files with the four `.swift` files in this directory.
   - Ensure `PawPulseAttributes.swift` has target membership in BOTH `PawPulse` (main app) and `PawPulseWidgets` (extension) so the native bridge can start/update Live Activities.

## React Native ↔ Swift Bridge JSON Contract

When the Expo app calculates a new prediction from `@pawpulse/core`, write the JSON snapshot to `UserDefaults(suiteName: "group.com.pawpulse.app")` under key `pawpulse_widget_snapshot_v1`:

```json
{
  "puppyId": "puppy-1",
  "puppyName": "Milo",
  "puppyAvatar": "🐶",
  "breedName": "Golden Retriever",
  "nextPeeAt": "2026-12-06T20:25:00Z",
  "nextPoopAt": "2026-12-06T20:55:00Z",
  "riskPercent": 76,
  "state": "golden",
  "triggerLabel": "Drank water 12m ago",
  "landsharkStage": "wiggly",
  "awakeMinutes": 38,
  "maxWakeWindowMinutes": 60,
  "isSleeping": false,
  "cleanStreakDays": 6,
  "carpetSavedUsd": 270,
  "claimedBy": null,
  "locale": "en",
  "updatedAt": "2026-12-06T20:14:00Z"
}
```

When a user taps an interactive widget or Lock Screen button, `LogPottyIntent.swift` updates the snapshot immediately AND appends an event to `pawpulse_pending_quick_logs_v1`. On the next React Native foreground (`AppState` change to `active`), drain `pawpulse_pending_quick_logs_v1`, append those events into local storage / Supabase Pack Sync, and recalculate the exact EMA curve via `@pawpulse/core`.
