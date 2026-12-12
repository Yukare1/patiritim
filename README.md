<img src="assets/icon.svg" width="64" height="64" alt="">

# PawPulse / PatiRitim

**All-in-One Dog & Cat Companion Platform** — Live RPG Pet Stats, Gamified Walk/Play Goals & Reminders, RER×MER Nutrition & Hydration Tracking, Full Vaccine & Preventive Date Tracking, Potty/Litter & Sleep Engines, and a Native Apple Watch (`watchOS`) Companion. Bilingual (**EN / TR**) and built on **100% deterministic on-device math** with **$0 cloud AI inference cost**.

---

## Product Pillars

1. **Dual-Species Core Engine (`@pawpulse/core`) — Dogs & Cats:**
   - **76 calibrated breeds**: **50 Dog breeds** (Toy → Giant, incl. Kangal & Mixed Rescue) and **26 Cat breeds** (incl. Turkish Van / Van Kedisi, Turkish Angora / Ankara Kedisi, Domestic Shorthair / Tekir, British Shorthair, Scottish Fold, Maine Coon, Ragdoll, Bengal, Sphynx & Rescue Cat).
   - Multi-pet households can manage both dogs and cats side-by-side with species-adapted stats, schedules, feeding formulas, and reminders.
2. **Live RPG Companion Stats Dashboard (`CompanionStatsEngine`):**
   - Computes real-time **0–100 Vitality** across 5 daily pillars: **Exercise / Play**, **Nutrition**, **Hydration**, **Potty Comfort / Litter Freshness**, and **Rest Balance**, alongside dynamic mood labels, Bond Level progression, and a prioritized **Next Smart Action** coach.
3. **Gamified Walk / Play Goals, Reminders & Daily Quests (`WalkActivityEngine`):**
   - Species-, breed-, and age-calibrated daily & weekly walk (dogs: minutes + km) and interactive hunt/play (cats: minutes + sessions) goals.
   - Live session timer, 7-day history charts, walk/play streaks, dynamic **Daily Quests**, **XP & Levels**, and 12 unlockable Dog & Cat **Companion Badges**.
4. **Species-Aware Nutrition & Hydration Tracking (`NutritionEngine`):**
   - RER (`70 × kg^0.75`) × MER life-stage calorie calculations with dry kibble, wet food, and mixed dry+wet gram portions, 10% daily treat budget tracking, daily water ml targets (including wet-food moisture credit for cats), and live remaining calorie/water tallies.
5. **Full Vaccine & Preventive Health Date Tracking + Care Passport:**
   - Date-tracked species schedules (**Dogs**: DHPP/Karma, Rabies/Kuduz, Bordetella, Lepto, Internal/External Parasites; **Cats**: FVRCP/Kedi Karma, FeLV/Lösemi, Rabies/Kuduz, Internal/External Parasites).
   - Tracks exact **administered date**, auto-computes & allows editing **next due/booster date**, clinic name & notes, plus **custom vaccines / vet checkups**.
   - Surfaces **Overdue** and **Due Soon (≤14 days)** alerts on the Home Companion Hub, Apple Watch, and 1-tap **Vet & Sitter Care Passport**.
6. **SweetSpot™ Potty / Cat Litter & Landshark™ / Catnap Engines:**
   - Dog physiological potty prediction with local **EMA personal calibration** (`0.72×`–`1.35×`), Landshark™ overtiredness meter, Cat litter box freshness decay tracking, 24-hour printable schedules, acoustic toolkit (Clicker, Doorbell/Recall Chime, Pink Noise, Heartbeat), and 9:16 Weekly Report Cards.
7. **Multi-Platform Delivery:**
   - **Native iOS + watchOS (`apps/ios`)**: Standalone native SwiftUI Xcode project (`PawPulse.xcodeproj`, 4 targets / 2 schemes) featuring:
     - `PawPulse` (iOS SwiftUI Companion App with `Swift Charts`, `AVAudioEngine` incl. 26 Hz soothing cat purr, `CoreHaptics`, `AppIntents`, local `PawPulse.storekit` StoreKit 2 config, and `UNUserNotificationCenter` reminders including 7-day & morning vaccine alerts)
     - `PawPulseWidgetsExtension` (WidgetKit Home/Lock Screen widgets + ActivityKit Dynamic Island Live Activities)
     - `PawPulseWatch` (**Native watchOS Companion App** synced via `WatchConnectivity` — wrist vitality rings, live walk/play tracker, 1-tap quick logging for meals/water/potty/litter, and upcoming vaccine alerts)
     - `PawPulseWatchWidgetsExtension` (watchOS Smart Stack & Watch Face Complications)
   - **Cross-Platform Mobile (`apps/mobile`)**: Expo React Native (iOS, Android & Web) sharing `@pawpulse/core` with full Dog & Cat onboarding, live Companion Stats, Walk/Play timer, Daily Quests, Nutrition/Hydration tracker, Date-Tracked Vaccine & Custom Vet Date editor, Multi-Pet Switcher, and Apple Watch sync panel.
   - **Web Portal (`apps/web`)**: Vite + React + Tailwind landing page with interactive Dog/Cat phone + Apple Watch showcase, **Live Dog & Cat Companion Blueprint Calculator**, **Breeder & Shelter Printable A5 Welcome Card Studio** (real scannable SVG QR codes for Dogs & Cats), **9:16 Pet Report Card Studio** (PNG/SVG export), and App Store legal pages.
   - **Cloud Pack Sync (`supabase/schema.sql`)**: Optional Supabase PostgreSQL + Realtime schema with 6-char household invite codes, live `"I've Got Her!"` handoffs, partner attribution, and Row Level Security (RLS).

---

## Repository Structure

```text
patiritim/
├── package.json                      # Root convenience scripts (no hoisting)
├── packages/
│   └── core/                         # @pawpulse/core — pure TS Dog & Cat engines, 76 breeds, EN+TR i18n, Vitest suite
├── apps/
│   ├── ios/                          # Native SwiftUI iOS + WidgetKit + watchOS (PawPulseWatch) Xcode project
│   ├── mobile/                       # Expo React Native mobile app (iOS / Android / Web)
│   └── web/                          # Vite + React + Tailwind web portal, Blueprint Calculator & Card Studio
├── ios-extensions/
│   └── PawPulseWidgets/              # EAS/Expo SwiftUI WidgetKit + ActivityKit Dynamic Island Live Activity
└── supabase/
    └── schema.sql                    # PostgreSQL schema, RLS policies & Realtime setup
```

---

## Quick Start & Verification

Each JS/TS package manages its own `node_modules` cleanly (no workspace hoisting conflicts between Expo Metro and Vite):

```bash
# 1. Build & test the core Dog & Cat engine
npm run install:core
npm run build:core
npm run test:core

# 2. Run the Web Portal (Vite)
npm run install:web
npm run dev:web

# 3. Run the Cross-Platform Mobile App (Expo)
npm run install:mobile
npm run dev:mobile

# 4. Run full end-to-end JS/TS verification (core build/tests, web typecheck/build, mobile typecheck/export)
npm run verify:all

# 5. Open or build Native iOS + WidgetKit + watchOS Companion (Xcode)
open apps/ios/PawPulse.xcodeproj

# Build iOS App + Widgets for iOS Simulator:
xcodebuild -project apps/ios/PawPulse.xcodeproj -scheme PawPulse \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
  CODE_SIGNING_ALLOWED=NO build

# Build Native Apple Watch Companion App for watchOS Simulator:
xcodebuild -project apps/ios/PawPulse.xcodeproj -scheme PawPulseWatch \
  -sdk watchsimulator -destination 'generic/platform=watchOS Simulator' \
  CODE_SIGNING_ALLOWED=NO build
```

---

## Non-Medical Disclaimer

PawPulse / PatiRitim provides educational daily routines, exercise tracking, and informational wellness guidance for dogs and cats only and is **not** veterinary medical advice. Always consult a licensed veterinarian for vaccine schedules, parasite prevention, nutrition adjustments, or sudden changes in behavior or health.
