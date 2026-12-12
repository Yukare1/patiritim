import Foundation
@preconcurrency import UserNotifications

// MARK: - Holistic Local Notification Scheduler (Walk/Play, Meals, Hydration, Potty/Litter, Naps & Vaccine Dates)

@MainActor
public final class NotificationManager {
    public static let shared = NotificationManager()

    private let center = UNUserNotificationCenter.current()
    private let managedPrefix = "pawpulse_"

    private init() {}

    public func requestAuthorization() async -> Bool {
        do {
            return try await center.requestAuthorization(options: [.alert, .sound, .badge])
        } catch {
            return false
        }
    }

    /// Backwards-compatible wrapper
    public func schedulePottyAndNapAlerts(
        profile: PetProfile,
        potty: PottyPrediction,
        nap: NapPrediction,
        locale: AppLocale,
        enabled: Bool
    ) {
        var prefs = ReminderPreferences()
        prefs.notificationsEnabled = enabled
        scheduleCompanionReminders(
            profile: profile,
            potty: potty,
            nap: nap,
            nutrition: NutritionEngine.calculatePlan(profile: profile),
            upcomingHealthEvents: [],
            preferences: prefs,
            locale: locale
        )
    }

    public func scheduleCompanionReminders(
        profile: PetProfile,
        potty: PottyPrediction,
        nap: NapPrediction,
        nutrition: NutritionPlan,
        upcomingHealthEvents: [UpcomingHealthEvent],
        preferences: ReminderPreferences,
        locale: AppLocale
    ) {
        Task { @MainActor [weak self] in
            guard let self else { return }
            let existing = await self.center.pendingNotificationRequests()
            let toRemove = existing
                .map(\.identifier)
                .filter { $0.hasPrefix(self.managedPrefix) }
            if !toRemove.isEmpty {
                self.center.removePendingNotificationRequests(withIdentifiers: toRemove)
            }
            guard preferences.notificationsEnabled else { return }
            self.enqueueCompanionNotifications(
                profile: profile,
                potty: potty,
                nap: nap,
                nutrition: nutrition,
                upcomingHealthEvents: upcomingHealthEvents,
                preferences: preferences,
                locale: locale
            )
        }
    }

    private func enqueueCompanionNotifications(
        profile: PetProfile,
        potty: PottyPrediction,
        nap: NapPrediction,
        nutrition: NutritionPlan,
        upcomingHealthEvents: [UpcomingHealthEvent],
        preferences: ReminderPreferences,
        locale: AppLocale
    ) {

        let now = Date()
        let isTR = locale == .tr
        let isCat = profile.species == .cat

        // 1. Walk / Play Daily Reminders (respecting quiet hours)
        if preferences.walkRemindersEnabled {
            for (index, minuteOfDay) in preferences.walkReminderTimesMinutes.prefix(3).enumerated() {
                guard !isInQuietHours(minuteOfDay: minuteOfDay, prefs: preferences) else { continue }
                let content = UNMutableNotificationContent()
                if isCat {
                    content.title = isTR
                        ? "🧶 \(profile.name): Oyun & Av Zamanı!"
                        : "🧶 \(profile.name): Interactive Play Time!"
                    content.body = isTR
                        ? "15 dakikalık olta/lazer oyunu günlük hedefini kapatır (+60 XP)."
                        : "A 15-minute wand or chase burst closes today's feline play ring (+60 XP)."
                } else {
                    content.title = isTR
                        ? "🦮 \(profile.name): Yürüyüş Zamanı!"
                        : "🦮 \(profile.name): Time for a Walk!"
                    content.body = isTR
                        ? "Günlük \(profile.dailyWalkGoalMinutes) dk yürüyüş hedefine doğru adım atalım!"
                        : "Let's head out toward \(profile.name)'s \(profile.dailyWalkGoalMinutes)m daily walk goal!"
                }
                content.sound = .default
                let comps = DateComponents(hour: minuteOfDay / 60, minute: minuteOfDay % 60)
                let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: true)
                center.add(UNNotificationRequest(identifier: "pawpulse_walk_\(index)", content: content, trigger: trigger))
            }
        }

        // 2. Mealtime Reminders
        if preferences.mealRemindersEnabled {
            for (index, minuteOfDay) in preferences.mealReminderTimesMinutes.prefix(4).enumerated() {
                guard !isInQuietHours(minuteOfDay: minuteOfDay, prefs: preferences) else { continue }
                let content = UNMutableNotificationContent()
                content.title = isTR
                    ? "🍽️ \(profile.name): Öğün Vakti!"
                    : "🍽️ \(profile.name): Mealtime!"
                content.body = isTR
                    ? "Önerilen porsiyon: ~\(nutrition.gramsPerMeal)g (günlük \(nutrition.dailyKcal) kcal hedefi)."
                    : "Suggested portion: ~\(nutrition.gramsPerMeal)g (daily \(nutrition.dailyKcal) kcal target)."
                content.sound = .default
                let comps = DateComponents(hour: minuteOfDay / 60, minute: minuteOfDay % 60)
                let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: true)
                center.add(UNNotificationRequest(identifier: "pawpulse_meal_\(index)", content: content, trigger: trigger))
            }
        }

        // 3. Hydration Reminders (spaced during waking hours — especially valuable for cats!)
        if preferences.hydrationRemindersEnabled {
            let hydrationSlots = [600, 900, 1170] // 10:00, 15:00, 19:30
            for (index, minuteOfDay) in hydrationSlots.enumerated() {
                guard !isInQuietHours(minuteOfDay: minuteOfDay, prefs: preferences) else { continue }
                let content = UNMutableNotificationContent()
                content.title = isTR
                    ? "💧 \(profile.name): Taze Su Hatırlatması"
                    : "💧 \(profile.name): Fresh Water Check"
                content.body = isCat
                    ? (isTR
                        ? "Kedilerin böbrek sağlığı için taze su veya yaş mama zamanı (hedef \(profile.dailyWaterGoalMl) ml)."
                        : "Refresh the water bowl or offer wet food for feline hydration (goal \(profile.dailyWaterGoalMl) ml).")
                    : (isTR
                        ? "Su kabını tazeleyin—günlük hedef \(profile.dailyWaterGoalMl) ml."
                        : "Top up fresh water—daily target \(profile.dailyWaterGoalMl) ml.")
                content.sound = .default
                let comps = DateComponents(hour: minuteOfDay / 60, minute: minuteOfDay % 60)
                let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: true)
                center.add(UNNotificationRequest(identifier: "pawpulse_hydration_\(index)", content: content, trigger: trigger))
            }
        }

        // 4. Potty (Dog) or Litter Box (Cat) Alerts
        if preferences.pottyOrLitterRemindersEnabled {
            if isCat {
                if potty.nextPeeAt.timeIntervalSince(now) > 60 {
                    let content = UNMutableNotificationContent()
                    content.title = isTR
                        ? "✨ \(profile.name): Kum Kabı Temizliği"
                        : "✨ \(profile.name): Litter Box Refresh"
                    content.body = isTR
                        ? "Kum kabını tazelemek \(profile.name)'in huzurunu ve hijyenini korur."
                        : "Time for a quick scoop to keep \(profile.name)'s litter box sparkling fresh."
                    content.sound = .default
                    let trigger = UNTimeIntervalNotificationTrigger(
                        timeInterval: max(60, potty.nextPeeAt.timeIntervalSince(now)),
                        repeats: false
                    )
                    center.add(UNNotificationRequest(identifier: "pawpulse_litter_refresh", content: content, trigger: trigger))
                }
            } else {
                // Golden Window Alert (5m prior)
                let goldenFire = potty.nextPeeAt.addingTimeInterval(-5 * 60)
                if goldenFire.timeIntervalSince(now) > 15 && !isInQuietHours(date: goldenFire, prefs: preferences) {
                    let content = UNMutableNotificationContent()
                    content.title = isTR
                        ? "🐾 \(profile.name): Altın Tuvalet Penceresi!"
                        : "🐾 \(profile.name): Golden Potty Window!"
                    content.body = isTR
                        ? "5 dakika içinde dışarı çıkma zamanı. Temiz seriyi koruyalım!"
                        : "5 minutes until predicted potty window. Grab the leash now!"
                    content.sound = .default
                    let trigger = UNTimeIntervalNotificationTrigger(
                        timeInterval: max(5, goldenFire.timeIntervalSince(now)),
                        repeats: false
                    )
                    center.add(UNNotificationRequest(identifier: "pawpulse_golden_window", content: content, trigger: trigger))
                }

                // Code Red Alert
                if potty.nextPeeAt.timeIntervalSince(now) > 20 && !isInQuietHours(date: potty.nextPeeAt, prefs: preferences) {
                    let content = UNMutableNotificationContent()
                    content.title = isTR
                        ? "🚨 \(profile.name): ACİL TUVALET ZAMANI!"
                        : "🚨 \(profile.name): CODE RED POTTY TIME!"
                    content.body = isTR
                        ? "SweetSpot™ sayacı doldu—hemen dışarı çıkarın!"
                        : "SweetSpot™ timer reached 0—head outside right now!"
                    content.sound = .default
                    let trigger = UNTimeIntervalNotificationTrigger(
                        timeInterval: max(5, potty.nextPeeAt.timeIntervalSince(now)),
                        repeats: false
                    )
                    center.add(UNNotificationRequest(identifier: "pawpulse_code_red", content: content, trigger: trigger))
                }
            }
        }

        // 5. Nap / Rest Alert
        if preferences.napRemindersEnabled, !nap.isSleeping, let nextNap = nap.nextNapAt,
           nextNap.timeIntervalSince(now) > 30, !isInQuietHours(date: nextNap, prefs: preferences) {
            let content = UNMutableNotificationContent()
            content.title = isCat
                ? (isTR ? "💤 \(profile.name): Şekerleme Zamanı" : "💤 \(profile.name): Cozy Catnap Time")
                : (isTR ? "🦈 \(profile.name): Dinlenme Uykusu Zamanı!" : "🦈 \(profile.name): Calm Nap Time!")
            content.body = isCat
                ? (isTR ? "Kısa bir oyun sonrası sessiz dinlenme gece koşturmalarını önler." : "Quiet rest now keeps energy balanced and happy.")
                : (isTR ? "Uyanıklık sınırı doldu—aşırı yorgunluk başlamadan uykuya geçin." : "Max wake window reached—start a calm nap before overtired biting starts.")
            content.sound = .default
            let trigger = UNTimeIntervalNotificationTrigger(
                timeInterval: max(10, nextNap.timeIntervalSince(now)),
                repeats: false
            )
            center.add(UNNotificationRequest(identifier: "pawpulse_landshark_nap", content: content, trigger: trigger))
        }

        // 6. Vaccine, Parasite & Custom Vet Date Reminders (#8: 7 days prior + morning of due date at 09:00)
        if preferences.vaccineRemindersEnabled {
            scheduleHealthDateReminders(
                profile: profile,
                events: upcomingHealthEvents,
                locale: locale,
                now: now
            )
        }
    }

    private func scheduleHealthDateReminders(
        profile: PetProfile,
        events: [UpcomingHealthEvent],
        locale: AppLocale,
        now: Date
    ) {
        let isTR = locale == .tr
        let calendar = Calendar.current

        // Limit to the next 8 upcoming health dates to stay comfortably within iOS 64-notification cap
        for event in events.prefix(8) {
            guard let dueDateBase = MathUtils.parseIsoDate(event.dueDateIso) else { continue }
            let dueMorning = calendar.date(
                bySettingHour: 9,
                minute: 0,
                second: 0,
                of: dueDateBase
            ) ?? dueDateBase

            // A) 7 days before due date (at 09:00)
            if let sevenDaysPrior = calendar.date(byAdding: .day, value: -7, to: dueMorning),
               sevenDaysPrior > now {
                let content = UNMutableNotificationContent()
                content.title = isTR
                    ? "💉 \(profile.name): 7 Gün Sonra — \(event.titleTR)"
                    : "💉 \(profile.name): Due in 7 Days — \(event.titleEN)"
                content.body = isTR
                    ? "Tarih: \(event.dueDateIso). Veteriner randevunuzu planlamayı unutmayın!"
                    : "Due on \(event.dueDateIso). Great time to confirm your vet appointment!"
                content.sound = .default

                let comps = calendar.dateComponents([.year, .month, .day, .hour, .minute], from: sevenDaysPrior)
                let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
                center.add(UNNotificationRequest(identifier: "pawpulse_health_7d_\(event.id)", content: content, trigger: trigger))
            }

            // B) Morning of due date (at 09:00)
            if dueMorning > now {
                let content = UNMutableNotificationContent()
                content.title = isTR
                    ? "🩺 \(profile.name): Bugün — \(event.titleTR)"
                    : "🩺 \(profile.name): Due Today — \(event.titleEN)"
                content.body = isTR
                    ? "Sağlık takvimi günü geldi! Yapıldıktan sonra Sağlık sekmesinden tarihi kaydedin."
                    : "Scheduled for today! Log the completed date in the Health tab once done."
                content.sound = .default

                let comps = calendar.dateComponents([.year, .month, .day, .hour, .minute], from: dueMorning)
                let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
                center.add(UNNotificationRequest(identifier: "pawpulse_health_due_\(event.id)", content: content, trigger: trigger))
            }
        }
    }

    private func isInQuietHours(date: Date, prefs: ReminderPreferences) -> Bool {
        isInQuietHours(minuteOfDay: MathUtils.getMinutesOfDay(date), prefs: prefs)
    }

    private func isInQuietHours(minuteOfDay: Int, prefs: ReminderPreferences) -> Bool {
        let start = prefs.quietHoursStartMinutes
        let end = prefs.quietHoursEndMinutes
        if start == end { return false }
        if start > end {
            return minuteOfDay >= start || minuteOfDay < end
        }
        return minuteOfDay >= start && minuteOfDay < end
    }
}
