import Foundation

// MARK: - Companion Gamification, Weekly Report Card & Onboarding Blueprint Engine (Dogs & Cats)

public enum GamificationEngine {
    public static let carpetAccidentCostUsd = 45
    public static let carpetAccidentCostTry = 1500

    public static let rankBadges: [RankBadge] = [
        RankBadge(
            id: "puddle_rookie", nameEN: "Paw Rookie", nameTR: "Pati Çaylağı",
            minXp: 0, emoji: "🐾",
            descriptionEN: "Starting your daily rhythm together—every log builds insight.",
            descriptionTR: "Günlük ritminize yeni başladınız—her kayıt yeni bir keşif."
        ),
        RankBadge(
            id: "grass_scout", nameEN: "Rhythm Explorer", nameTR: "Ritim Kaşifi",
            minXp: 150, emoji: "🌱",
            descriptionEN: "Logging meals, hydration, walks & play with steady consistency.",
            descriptionTR: "Öğün, su, yürüyüş ve oyun alışkanlıklarını istikrarla kuruyorsunuz."
        ),
        RankBadge(
            id: "carpet_guardian", nameEN: "Wellness Guardian", nameTR: "Bakım Koruyucusu",
            minXp: 450, emoji: "🛡️",
            descriptionEN: "Keeping stats balanced across walks, meals, water & potty/litter.",
            descriptionTR: "Yürüyüş, beslenme, su ve tuvalet/kum dengesini ustaca koruyorsunuz."
        ),
        RankBadge(
            id: "sweetspot_sniper", nameEN: "Vitality Coach", nameTR: "Canlılık Koçu",
            minXp: 1000, emoji: "🎯",
            descriptionEN: "Hitting daily quests and closing activity rings week after week.",
            descriptionTR: "Günlük görevleri tamamlayıp aktivite halkalarını her hafta kapatıyorsunuz."
        ),
        RankBadge(
            id: "nap_whisperer", nameEN: "Harmony Whisperer", nameTR: "Uyum Fısıldayıcısı",
            minXp: 2000, emoji: "🌙",
            descriptionEN: "Mastered balanced play, restful naps, and calm evening routines.",
            descriptionTR: "Dengeli oyun, huzurlu uyku ve sakin akşam rutinlerinde ustalaştınız."
        ),
        RankBadge(
            id: "pack_alpha", nameEN: "Pack Leader", nameTR: "Sürü Lideri",
            minXp: 3500, emoji: "🏆",
            descriptionEN: "Rock-solid companion care across days, weeks, and family handoffs.",
            descriptionTR: "Aile içi paylaşımda ve günlük bakımda kaya gibi sağlam liderlik."
        ),
        RankBadge(
            id: "golden_bladder_master", nameEN: "Legendary Companion", nameTR: "Efsanevi Pati Dostu",
            minXp: 6000, emoji: "👑",
            descriptionEN: "Peak bond level & lifelong wellness mastery for your best friend!",
            descriptionTR: "Zirve bağ seviyesi ve ömür boyu sağlık takibinde efsanevi ustalık!"
        )
    ]

    public static func calculateStats(events: [PetEvent], bonusXp: Int = 0, now: Date = Date()) -> GamificationStats {
        let pastEvents = events
            .filter { $0.timestamp <= now }
            .sorted { $0.timestamp < $1.timestamp }

        var totalOutdoor = 0
        var totalAccidents = 0
        var completedNaps = 0
        var walksAndPlayCount = 0
        var walkMinutesTotal = 0
        var mealsLogged = 0
        var waterLogged = 0
        var litterCleaned = 0
        var otherLogs = 0
        var accidentTimestamps: [Date] = []

        for ev in pastEvents {
            if ev.type.isOutdoorSuccess {
                totalOutdoor += 1
            } else if ev.type.isIndoorAccident {
                totalAccidents += 1
                accidentTimestamps.append(ev.timestamp)
            } else if ev.type == .napEnd {
                completedNaps += 1
            } else if ev.type.isWalkOrPlay {
                walksAndPlayCount += 1
                walkMinutesTotal += max(5, ev.durationMinutes ?? 15)
            } else if ev.type == .meal {
                mealsLogged += 1
            } else if ev.type == .water {
                waterLogged += 1
            } else if ev.type == .litterClean {
                litterCleaned += 1
            } else {
                otherLogs += 1
            }
        }

        let totalPotty = totalOutdoor + totalAccidents
        let sniperAccuracy = totalPotty > 0
            ? Int(((Double(totalOutdoor) / Double(totalPotty)) * 100.0).rounded())
            : 100

        var streakHours = 0.0
        if let first = pastEvents.first {
            let anchor = accidentTimestamps.last ?? first.timestamp
            streakHours = max(0, MathUtils.roundTo(now.timeIntervalSince(anchor) / MathUtils.hourSeconds, decimals: 1))
        }
        let streakDays = Int(floor(streakHours / 24.0))

        var longestStreakSec: TimeInterval = 0
        if let first = pastEvents.first {
            var boundaries = [first.timestamp]
            boundaries.append(contentsOf: accidentTimestamps)
            boundaries.append(now)
            for i in 1..<boundaries.count {
                let span = max(0, boundaries[i].timeIntervalSince(boundaries[i - 1]))
                if span > longestStreakSec { longestStreakSec = span }
            }
        }
        let longestStreakDays = max(streakDays, Int(floor(longestStreakSec / MathUtils.daySeconds)))

        let savedUsd = totalOutdoor * carpetAccidentCostUsd
        let savedTry = totalOutdoor * carpetAccidentCostTry

        // Holistic companion XP formula
        let xp = totalOutdoor * 22
            + walksAndPlayCount * 30
            + (walkMinutesTotal / 5) * 4
            + mealsLogged * 10
            + waterLogged * 8
            + litterCleaned * 20
            + completedNaps * 12
            + otherLogs * 5
            + streakDays * 35
            + bonusXp

        let safeXp = max(0, xp)
        let unlocked = rankBadges.filter { safeXp >= $0.minXp }
        let currentRank = unlocked.last ?? rankBadges[0]
        let currentIdx = rankBadges.firstIndex(of: currentRank) ?? 0
        let nextRank = currentIdx < rankBadges.count - 1 ? rankBadges[currentIdx + 1] : nil

        let xpToNext: Int
        let progressPercent: Int
        if let next = nextRank {
            let span = max(1, next.minXp - currentRank.minXp)
            let gained = safeXp - currentRank.minXp
            xpToNext = max(0, next.minXp - safeXp)
            progressPercent = Int(MathUtils.clamp((Double(gained) / Double(span)) * 100.0, min: 0, max: 100).rounded())
        } else {
            xpToNext = 0
            progressPercent = 100
        }

        return GamificationStats(
            cleanCarpetStreakHours: streakHours,
            cleanCarpetStreakDays: streakDays,
            longestStreakDays: longestStreakDays,
            totalOutdoorSuccesses: totalOutdoor,
            totalAccidents: totalAccidents,
            totalPottyEvents: totalPotty,
            sniperAccuracyPercent: sniperAccuracy,
            carpetInsuranceSavedUsd: savedUsd,
            carpetInsuranceSavedTry: savedTry,
            xp: safeXp,
            currentRank: currentRank,
            nextRank: nextRank,
            xpToNextRank: xpToNext,
            rankProgressPercent: progressPercent,
            unlockedBadges: unlocked
        )
    }

    private static func grade(vitality: Int, accuracy: Int, activityPct: Double) -> String {
        let score = Double(vitality) * 0.55 + Double(accuracy) * 0.25 + min(100.0, activityPct * 100.0) * 0.20
        if score >= 92 { return "S" }
        if score >= 85 { return "A+" }
        if score >= 78 { return "A" }
        if score >= 70 { return "B+" }
        if score >= 60 { return "B" }
        return "C"
    }

    private static func detectTopTriggerBeforeAccidents(_ events: [PetEvent]) -> TriggerReason {
        var counts: [TriggerReason: Int] = [
            .wokeFromNap: 0,
            .drankWater: 0,
            .ateMeal: 0,
            .finishedPlay: 0
        ]

        for i in 0..<events.count {
            let ev = events[i]
            guard ev.type.isIndoorAccident else { continue }
            var j = i - 1
            while j >= 0 {
                let prev = events[j]
                let deltaMin = ev.timestamp.timeIntervalSince(prev.timestamp) / MathUtils.minuteSeconds
                if deltaMin > 35 { break }
                switch prev.type {
                case .napEnd: counts[.wokeFromNap, default: 0] += 1
                case .water: counts[.drankWater, default: 0] += 1
                case .meal: counts[.ateMeal, default: 0] += 1
                case .playEnd, .playSession: counts[.finishedPlay, default: 0] += 1
                default: break
                }
                j -= 1
            }
        }

        var best: TriggerReason = .wokeFromNap
        var bestCount = 0
        for (reason, count) in counts where count > bestCount {
            bestCount = count
            best = reason
        }
        return best
    }

    public static func generateWeeklyReportCard(
        profile: PetProfile,
        events: [PetEvent],
        now: Date = Date()
    ) -> WeeklyReportCard {
        let breed = BreedsDatabase.breed(for: profile.breedId)
        let ageInWeeks = profile.ageInWeeks(now: now)
        let weekStart = now.addingTimeInterval(-MathUtils.weekSeconds)
        let isCat = profile.species == .cat

        let weekEvents = events
            .filter { $0.timestamp >= weekStart && $0.timestamp <= now }
            .sorted { $0.timestamp < $1.timestamp }

        let allStats = calculateStats(events: events, now: now)
        let weekStats = calculateStats(events: weekEvents, now: now)
        let nutrition = NutritionEngine.summarizeToday(profile: profile, events: events, now: now)
        let potty = PottyEngine.predictPottyWindow(profile: profile, events: events, now: now)
        let nap = NapEngine.predictNapAndLandshark(profile: profile, events: events, now: now)
        let activity = WalkActivityEngine.summarizeActivity(
            profile: profile,
            events: events,
            nutrition: nutrition,
            potty: potty,
            now: now
        )
        let companionStats = CompanionStatsEngine.computeStats(
            profile: profile,
            events: events,
            potty: potty,
            nap: nap,
            activity: activity,
            nutrition: nutrition,
            gamification: allStats,
            now: now
        )

        var napDurations: [Int] = []
        var pendingNapStart: Date?
        for ev in weekEvents {
            if ev.type == .napStart {
                pendingNapStart = ev.timestamp
            } else if ev.type == .napEnd {
                if let dur = ev.durationMinutes, dur > 0 {
                    napDurations.append(dur)
                } else if let start = pendingNapStart {
                    let mins = Int((ev.timestamp.timeIntervalSince(start) / MathUtils.minuteSeconds).rounded())
                    if mins >= 10 && mins <= 360 {
                        napDurations.append(mins)
                    }
                }
                pendingNapStart = nil
            }
        }

        let napsCompleted = napDurations.count
        let avgNapMinutes = napsCompleted > 0
            ? Int((Double(napDurations.reduce(0, +)) / Double(napsCompleted)).rounded())
            : 0

        let weeklyActivityRatio = Double(activity.weeklyTotalMinutes) / Double(max(1, activity.weeklyGoalMinutes))
        let reportGrade = grade(
            vitality: companionStats.overallVitality,
            accuracy: weekStats.sniperAccuracyPercent,
            activityPct: weeklyActivityRatio
        )
        let topTrigger = detectTopTriggerBeforeAccidents(weekEvents)
        let hydrationPct = Int(MathUtils.clamp(nutrition.waterProgress * 100.0, min: 0, max: 100).rounded())

        let headlineEN: String
        let headlineTR: String
        if isCat {
            headlineEN = "\(profile.name) logged \(activity.weeklyTotalMinutes)m of play with \(companionStats.overallVitality)/100 Vitality!"
            headlineTR = "\(profile.name) bu hafta \(activity.weeklyTotalMinutes) dk oyun ve \(companionStats.overallVitality)/100 Canlılık skoruyla parladı!"
        } else if weekStats.totalAccidents == 0 && activity.weeklyTotalMinutes >= 60 {
            headlineEN = "\(profile.name) walked \(activity.weeklyTotalMinutes)m & kept a 100% spotless week!"
            headlineTR = "\(profile.name) bu hafta \(activity.weeklyTotalMinutes) dk yürüdü ve %100 kazasız rekor kırdı!"
        } else {
            headlineEN = "\(profile.name) hit \(companionStats.overallVitality)/100 Vitality & \(activity.walkStreakDays)d walk streak!"
            headlineTR = "\(profile.name) \(companionStats.overallVitality)/100 Canlılık ve \(activity.walkStreakDays) günlük yürüyüş serisine ulaştı!"
        }

        let funFactEN: String
        let funFactTR: String
        if isCat {
            funFactEN = "Hydration score at \(hydrationPct)% with \(activity.walkStreakDays)-day interactive play streak!"
            funFactTR = "Günlük su takibi %\(hydrationPct) ve \(activity.walkStreakDays) günlük kesintisiz oyun serisi!"
        } else {
            let formatter = NumberFormatter()
            formatter.numberStyle = .decimal
            formatter.locale = Locale(identifier: "tr_TR")
            let formattedTry = formatter.string(from: NSNumber(value: weekStats.carpetInsuranceSavedTry)) ?? "\(weekStats.carpetInsuranceSavedTry)"
            funFactEN = "\(String(format: "%.1f", activity.weeklyTotalDistanceKm)) km walked + $\(weekStats.carpetInsuranceSavedUsd) saved in carpet disasters."
            funFactTR = "\(String(format: "%.1f", activity.weeklyTotalDistanceKm)) km yürüyüş + tahmini \(formattedTry) TL halı masrafından tasarruf."
        }

        return WeeklyReportCard(
            puppyName: profile.name,
            species: profile.species,
            breedId: breed.id,
            breedNameEN: breed.nameEN,
            breedNameTR: breed.nameTR,
            ageInWeeks: ageInWeeks,
            weekStartIso: MathUtils.toIsoDate(weekStart),
            weekEndIso: MathUtils.toIsoDate(now),
            outdoorTrips: weekStats.totalOutdoorSuccesses,
            accidents: weekStats.totalAccidents,
            sniperAccuracyPercent: weekStats.sniperAccuracyPercent,
            cleanCarpetStreakDays: allStats.cleanCarpetStreakDays,
            carpetInsuranceSavedUsd: weekStats.carpetInsuranceSavedUsd,
            carpetInsuranceSavedTry: weekStats.carpetInsuranceSavedTry,
            napsCompleted: napsCompleted,
            avgNapMinutes: avgNapMinutes,
            walkMinutesWeek: activity.weeklyTotalMinutes,
            walkStreakDays: activity.walkStreakDays,
            avgVitalityScore: companionStats.overallVitality,
            hydrationAveragePercent: hydrationPct,
            rankBadge: allStats.currentRank,
            grade: reportGrade,
            headlineEN: headlineEN,
            headlineTR: headlineTR,
            funFactEN: funFactEN,
            funFactTR: funFactTR,
            topTriggerReason: topTrigger
        )
    }

    public static func generateOnboardingShockReport(input: OnboardingQuizInput) -> OnboardingShockReport {
        let breed = BreedsDatabase.breed(for: input.breedId)
        let sp = input.species
        let ageInWeeks = MathUtils.clamp(input.ageInWeeks, min: 6.0, max: 520.0)
        let accidentsPerWeek = MathUtils.clamp(input.accidentsPerWeek, min: 0, max: 50)
        let nightWakeups = MathUtils.clamp(input.nightWakeups, min: 0, max: 6)

        let walkGoalMins = WalkActivityEngine.recommendedDailyMinutes(breedId: breed.id, species: sp, ageInWeeks: ageInWeeks)
        let playGoalSessions = WalkActivityEngine.recommendedPlaySessions(breedId: breed.id, species: sp, ageInWeeks: ageInWeeks)
        let nutrition = NutritionEngine.calculatePlan(
            species: sp,
            weightKg: max(0.5, input.weightKg),
            ageInWeeks: ageInWeeks,
            breedId: breed.id
        )

        let dayHold = Double(PottyEngine.getBaseDaytimePeeMinutes(ageInWeeks: ageInWeeks)) * breed.bladderMultiplier
        let daytimeTrips = sp == .cat ? 3 : MathUtils.clamp(Int(ceil(900.0 / max(35.0, dayHold))), min: 3, max: 14)
        let overnightBreaks = sp == .cat ? 0 : max(nightWakeups, ScheduleGenerator.overnightPottyBreakCount(ageInWeeks: ageInWeeks, breedId: breed.id))
        let dailyTrips = daytimeTrips + overnightBreaks
        let weeklyTrips = dailyTrips * 7

        let riskUsd = sp == .cat ? 0 : max(carpetAccidentCostUsd, accidentsPerWeek * 4 * carpetAccidentCostUsd)
        let riskTry = sp == .cat ? 0 : max(carpetAccidentCostTry, accidentsPerWeek * 4 * carpetAccidentCostTry)

        let topTrigger: TriggerReason
        let topEN: String
        let topTR: String
        if sp == .cat {
            topTrigger = .litterDue
            topEN = "Daily hydration (\(nutrition.dailyWaterMlTarget) ml) & evening hunt-before-dinner play"
            topTR = "Günlük su takibi (\(nutrition.dailyWaterMlTarget) ml) ve akşam yemeği öncesi av oyunu"
        } else if ageInWeeks <= 14 {
            topTrigger = .wokeFromNap
            topEN = "First 5 minutes after waking up from a nap"
            topTR = "Uykudan uyandıktan sonraki ilk 5 dakika"
        } else if input.bitingSeverity == .high {
            topTrigger = .finishedPlay
            topEN = "10 minutes after intense zoomies & play"
            topTR = "Hareketli oyun ve koşturmadan 10 dakika sonra"
        } else if breed.sizeClass == .large || breed.sizeClass == .giant {
            topTrigger = .drankWater
            topEN = "15–20 minutes after gulping water"
            topTR = "Su içtikten 15–20 dakika sonra"
        } else {
            topTrigger = .ateMeal
            topEN = "15–20 minutes after meals (gastrocolic reflex)"
            topTR = "Mama yedikten 15–20 dakika sonra"
        }

        let weeksToControl = sp == .cat ? 2 : Int(MathUtils.clamp(ageInWeeks < 20 ? 6.0 : 3.0, min: 2.0, max: 12.0).rounded())
        let weeksSaved = max(2, Int((Double(weeksToControl) * 0.45).rounded()))
        let projectedDate = MathUtils.addDaysToIso(MathUtils.toIsoDate(input.now), days: weeksToControl * 7)
        let sleepDeprivation = MathUtils.roundTo(Double(nightWakeups) * 0.65 * 7.0, decimals: 1)

        let landsharkRisk: LandsharkLevel
        switch input.bitingSeverity {
        case .high: landsharkRisk = .fullLandshark
        case .medium: landsharkRisk = .nippy
        case .low: landsharkRisk = ageInWeeks <= 16 ? .wiggly : .angel
        }

        let safeName = input.puppyName.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            ? (sp == .cat ? "Pamuk" : "Milo")
            : input.puppyName

        let summaryEN: String
        let summaryTR: String
        if sp == .cat {
            summaryEN = "\(safeName) (\(breed.nameEN)) thrives on \(walkGoalMins)m/day of interactive play (\(playGoalSessions) bursts), \(nutrition.dailyKcal) kcal (\(nutrition.dryFoodGramsPerDay)g dry or \(nutrition.wetFoodGramsPerDay)g wet), and \(nutrition.dailyWaterMlTarget) ml daily hydration!"
            summaryTR = "\(safeName) (\(breed.nameTR)) için ideal günlük ritim: \(walkGoalMins) dk etkileşimli oyun (\(playGoalSessions) seans), \(nutrition.dailyKcal) kcal (\(nutrition.dryFoodGramsPerDay)g kuru / \(nutrition.wetFoodGramsPerDay)g yaş mama) ve \(nutrition.dailyWaterMlTarget) ml su hedefi!"
        } else {
            summaryEN = "\(safeName) (\(breed.nameEN)) thrives on \(walkGoalMins)m/day of walks, \(nutrition.dailyKcal) kcal (\(nutrition.dryFoodGramsPerDay)g/day), \(nutrition.dailyWaterMlTarget) ml water, and ~\(dailyTrips) timed potty breaks/day!"
            summaryTR = "\(safeName) (\(breed.nameTR)) için ideal günlük ritim: \(walkGoalMins) dk yürüyüş, \(nutrition.dailyKcal) kcal (\(nutrition.dryFoodGramsPerDay)g/gün), \(nutrition.dailyWaterMlTarget) ml su ve günde ~\(dailyTrips) zamanlı tuvalet çıkışı!"
        }

        return OnboardingShockReport(
            species: sp,
            puppyName: safeName,
            breedId: breed.id,
            breedNameEN: breed.nameEN,
            breedNameTR: breed.nameTR,
            ageInWeeks: ageInWeeks,
            dailyPottyTripsNeeded: dailyTrips,
            weeklyPottyTripsNeeded: weeklyTrips,
            estimatedMonthlyCarpetRiskUsd: riskUsd,
            estimatedMonthlyCarpetRiskTry: riskTry,
            topAccidentTrigger: topTrigger,
            topAccidentTriggerEN: topEN,
            topAccidentTriggerTR: topTR,
            projectedPottyTrainedDateIso: projectedDate,
            weeksToReliableControl: weeksToControl,
            weeksSavedWithPawPulse: weeksSaved,
            sleepDeprivationHoursPerWeek: sleepDeprivation,
            landsharkRiskLevel: landsharkRisk,
            dailyWalkGoalMinutes: walkGoalMins,
            dailyPlaySessionsGoal: playGoalSessions,
            dailyKcalGoal: nutrition.dailyKcal,
            dailyGramsGoal: nutrition.dryFoodGramsPerDay,
            dailyWaterGoalMl: nutrition.dailyWaterMlTarget,
            personalizedSummaryEN: summaryEN,
            personalizedSummaryTR: summaryTR
        )
    }
}
