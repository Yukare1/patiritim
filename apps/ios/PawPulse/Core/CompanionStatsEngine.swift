import Foundation

// MARK: - Live RPG Companion Stats, Vitality, Mood & Smart Coach Engine (Dogs & Cats)

public enum CompanionStatsEngine {
    public static func computeStats(
        profile: PetProfile,
        events: [PetEvent],
        potty: PottyPrediction,
        nap: NapPrediction,
        activity: WalkActivitySummary,
        nutrition: DailyNutritionSummary,
        gamification: GamificationStats,
        bonusQuestXp: Int = 0,
        nextHealthEvent: UpcomingHealthEvent? = nil,
        now: Date = Date()
    ) -> CompanionStatsSnapshot {
        let isCat = profile.species == .cat
        let dayProgress = wakingDayProgress(profile: profile, now: now)

        // 1. Exercise / Play (0-100, gently paced by time of day so 8 AM doesn't look empty)
        let rawExercisePct = Double(activity.todayMinutes) / Double(max(1, activity.dailyGoalMinutes))
        let expectedExerciseByNow = max(0.20, dayProgress * 0.90)
        let pacedExercise = min(1.0, rawExercisePct / expectedExerciseByNow)
        let exerciseScore = Int(MathUtils.clamp(
            rawExercisePct >= 1.0 ? 100.0 : (pacedExercise * 88.0 + rawExercisePct * 12.0),
            min: 12.0,
            max: 100.0
        ).rounded())

        // 2. Nutrition (0-100, paced by time of day, gently discourages severe overfeeding)
        let rawKcalRatio = Double(nutrition.kcalConsumedToday) / Double(max(1, nutrition.plan.dailyKcal))
        let expectedKcalByNow = max(0.25, dayProgress * 0.92)
        let nutritionScoreDouble: Double
        if rawKcalRatio > 1.35 {
            nutritionScoreDouble = max(55.0, 100.0 - (rawKcalRatio - 1.35) * 60.0)
        } else if rawKcalRatio >= 0.85 {
            nutritionScoreDouble = min(100.0, 88.0 + (min(1.05, rawKcalRatio) - 0.85) * 60.0)
        } else {
            nutritionScoreDouble = min(95.0, (rawKcalRatio / expectedKcalByNow) * 90.0)
        }
        let nutritionScore = Int(MathUtils.clamp(nutritionScoreDouble, min: 15.0, max: 100.0).rounded())

        // 3. Hydration (0-100, extra weighted for cats!)
        let rawWaterRatio = Double(nutrition.totalHydrationMlToday) / Double(max(1, nutrition.waterMlGoalToday))
        let expectedWaterByNow = max(0.22, dayProgress * 0.90)
        let hydrationScore = Int(MathUtils.clamp(
            rawWaterRatio >= 1.0 ? 100.0 : (min(1.0, rawWaterRatio / expectedWaterByNow) * 86.0 + rawWaterRatio * 14.0),
            min: 15.0,
            max: 100.0
        ).rounded())

        // 4. Potty (Dogs) or Litter Freshness (Cats) (0-100)
        let pottyOrLitterScore: Int
        if isCat {
            let hoursSinceClean = potty.hoursSinceLitterClean ?? 14.0
            let freshness: Double
            if hoursSinceClean <= 8 { freshness = 98.0 }
            else if hoursSinceClean <= 16 { freshness = 90.0 - (hoursSinceClean - 8.0) * 1.5 }
            else if hoursSinceClean <= 24 { freshness = 78.0 - (hoursSinceClean - 16.0) * 3.0 }
            else if hoursSinceClean <= 36 { freshness = 54.0 - (hoursSinceClean - 24.0) * 2.5 }
            else { freshness = 20.0 }
            pottyOrLitterScore = Int(MathUtils.clamp(freshness, min: 15.0, max: 100.0).rounded())
        } else {
            let rawReadiness = 100.0 - Double(potty.riskPercent) * 0.92
            pottyOrLitterScore = Int(MathUtils.clamp(rawReadiness, min: 8.0, max: 98.0).rounded())
        }

        // 5. Rest / Energy Balance (0-100)
        let restScore: Int
        if nap.isSleeping {
            restScore = 96
        } else {
            switch nap.landsharkLevel {
            case .angel:
                restScore = Int(MathUtils.clamp(94.0 - nap.wakeRatio * 14.0, min: 80.0, max: 96.0).rounded())
            case .wiggly:
                restScore = Int(MathUtils.clamp(82.0 - (nap.wakeRatio - 0.6) * 45.0, min: 64.0, max: 82.0).rounded())
            case .nippy:
                restScore = Int(MathUtils.clamp(60.0 - (nap.wakeRatio - 0.85) * 80.0, min: 40.0, max: 60.0).rounded())
            case .fullLandshark:
                restScore = Int(MathUtils.clamp(36.0 - (nap.wakeRatio - 1.05) * 35.0, min: 16.0, max: 36.0).rounded())
            }
        }

        // Weighted Overall Vitality (0-100)
        let weighted: Double
        if isCat {
            weighted = Double(exerciseScore) * 0.22
                + Double(nutritionScore) * 0.22
                + Double(hydrationScore) * 0.24
                + Double(pottyOrLitterScore) * 0.18
                + Double(restScore) * 0.14
        } else {
            weighted = Double(exerciseScore) * 0.26
                + Double(nutritionScore) * 0.22
                + Double(hydrationScore) * 0.18
                + Double(pottyOrLitterScore) * 0.20
                + Double(restScore) * 0.14
        }
        let overallVitality = Int(MathUtils.clamp(weighted, min: 10.0, max: 100.0).rounded())

        // Mood
        let mood = determineMood(
            isSleeping: nap.isSleeping,
            pottyOrLitter: pottyOrLitterScore,
            nutrition: nutritionScore,
            hydration: hydrationScore,
            rest: restScore,
            exercise: exerciseScore,
            vitality: overallVitality
        )

        // Bond Level & RPG XP Progression
        let totalXp = max(0, gamification.xp + bonusQuestXp)
        let (bondLevel, xpInLevel, xpForNext) = computeBondLevel(totalXp: totalXp)
        let levelProgressPct = Int(MathUtils.clamp(Double(xpInLevel) / Double(max(1, xpForNext)) * 100.0, min: 0, max: 100).rounded())
        let (bondEN, bondTR) = bondTitles(for: bondLevel, species: profile.species)

        // Build 5 RPG Stat Items
        let statItems = buildStatItems(
            profile: profile,
            exercise: exerciseScore,
            nutritionScore: nutritionScore,
            hydrationScore: hydrationScore,
            pottyOrLitterScore: pottyOrLitterScore,
            restScore: restScore,
            activity: activity,
            nutrition: nutrition,
            potty: potty,
            nap: nap
        )

        // Smart Priority Coach Action
        let suggested = pickSuggestedAction(
            profile: profile,
            exercise: exerciseScore,
            nutritionScore: nutritionScore,
            hydrationScore: hydrationScore,
            pottyOrLitterScore: pottyOrLitterScore,
            restScore: restScore,
            activity: activity,
            nutrition: nutrition,
            potty: potty,
            nap: nap,
            nextHealthEvent: nextHealthEvent
        )

        return CompanionStatsSnapshot(
            species: profile.species,
            exercise: exerciseScore,
            nutrition: nutritionScore,
            hydration: hydrationScore,
            pottyOrLitter: pottyOrLitterScore,
            rest: restScore,
            overallVitality: overallVitality,
            mood: mood,
            moodTitleEN: mood.title(locale: .en, species: profile.species),
            moodTitleTR: mood.title(locale: .tr, species: profile.species),
            moodEmoji: mood.emoji(for: profile.species),
            bondLevel: bondLevel,
            bondTitleEN: bondEN,
            bondTitleTR: bondTR,
            xp: totalXp,
            xpInCurrentLevel: xpInLevel,
            xpForNextLevel: xpForNext,
            levelProgressPercent: levelProgressPct,
            statItems: statItems,
            nextSuggestedAction: suggested
        )
    }

    private static func wakingDayProgress(profile: PetProfile, now: Date) -> Double {
        let nowMins = MathUtils.getMinutesOfDay(now)
        let wake = MathUtils.clamp(profile.wakeTimeMinutes, min: 240, max: 660)
        let bed = MathUtils.clamp(profile.bedTimeMinutes, min: 1140, max: 1435)
        let span = max(360, bed - wake)
        let elapsed = nowMins - wake
        return MathUtils.clamp(Double(elapsed) / Double(span), min: 0.15, max: 1.0)
    }

    private static func determineMood(
        isSleeping: Bool,
        pottyOrLitter: Int,
        nutrition: Int,
        hydration: Int,
        rest: Int,
        exercise: Int,
        vitality: Int
    ) -> CompanionMood {
        if isSleeping { return .sleepy }
        if pottyOrLitter <= 28 { return .needsBreak }
        if rest <= 34 { return .restless }
        if nutrition <= 36 { return .hungry }
        if hydration <= 36 { return .thirsty }
        if vitality >= 82 { return .thriving }
        if exercise <= 50 { return .playful }
        if vitality >= 64 { return .happy }
        return .playful
    }

    private static func computeBondLevel(totalXp: Int) -> (level: Int, xpInLevel: Int, xpForNext: Int) {
        var level = 1
        var remaining = max(0, totalXp)
        while level < 50 {
            let needed = 120 + (level - 1) * 45
            if remaining < needed {
                return (level, remaining, needed)
            }
            remaining -= needed
            level += 1
        }
        return (50, 100, 100)
    }

    private static func bondTitles(for level: Int, species: PetSpecies) -> (String, String) {
        if level < 3 {
            return (species == .cat ? "New Cat Friend" : "New Pack Pal", species == .cat ? "Yeni Kedi Dostu" : "Yeni Pati Dostu")
        } else if level < 6 {
            return ("Trusted Companion", "Güvenilir Yol Arkadaşı")
        } else if level < 10 {
            return (species == .cat ? "Purr Whisperer" : "Rhythm Trail Partner", species == .cat ? "Mırlama Fısıldayıcısı" : "Ritim Yürüyüş Ortağı")
        } else if level < 16 {
            return ("Soulmate Guardian", "Ruh Eşi Koruyucu")
        } else {
            return ("Legendary Care Master", "Efsanevi Pati Ustası")
        }
    }

    private static func statusTag(score: Int) -> (String, String) {
        if score >= 82 { return ("Great", "Harika") }
        if score >= 58 { return ("Good", "İyi") }
        if score >= 36 { return ("Needs Care", "İlgilen") }
        return ("Priority", "Öncelikli")
    }

    private static func buildStatItems(
        profile: PetProfile,
        exercise: Int,
        nutritionScore: Int,
        hydrationScore: Int,
        pottyOrLitterScore: Int,
        restScore: Int,
        activity: WalkActivitySummary,
        nutrition: DailyNutritionSummary,
        potty: PottyPrediction,
        nap: NapPrediction
    ) -> [CompanionStatItem] {
        let isCat = profile.species == .cat
        let exTag = statusTag(score: exercise)
        let nuTag = statusTag(score: nutritionScore)
        let hyTag = statusTag(score: hydrationScore)
        let poTag = statusTag(score: pottyOrLitterScore)
        let reTag = statusTag(score: restScore)

        let exerciseItem = CompanionStatItem(
            kind: .exercise,
            titleEN: isCat ? "Play & Hunt" : "Daily Walks",
            titleTR: isCat ? "Oyun & Av" : "Günlük Yürüyüş",
            shortTitleEN: isCat ? "Play" : "Walk",
            shortTitleTR: isCat ? "Oyun" : "Yürüyüş",
            score: exercise,
            detailEN: "\(activity.todayMinutes)/\(activity.dailyGoalMinutes)m",
            detailTR: "\(activity.todayMinutes)/\(activity.dailyGoalMinutes) dk",
            symbolName: isCat ? "sparkles" : "figure.walk",
            accentHex: "#E05A3F",
            statusTagEN: exTag.0,
            statusTagTR: exTag.1
        )

        let nutritionItem = CompanionStatItem(
            kind: .nutrition,
            titleEN: "Nutrition",
            titleTR: "Beslenme",
            shortTitleEN: "Food",
            shortTitleTR: "Mama",
            score: nutritionScore,
            detailEN: "\(nutrition.kcalConsumedToday)/\(nutrition.plan.dailyKcal) kcal",
            detailTR: "\(nutrition.kcalConsumedToday)/\(nutrition.plan.dailyKcal) kcal",
            symbolName: "fork.knife",
            accentHex: "#F2A93B",
            statusTagEN: nuTag.0,
            statusTagTR: nuTag.1
        )

        let hydrationItem = CompanionStatItem(
            kind: .hydration,
            titleEN: "Hydration",
            titleTR: "Su & Sıvı",
            shortTitleEN: "Water",
            shortTitleTR: "Su",
            score: hydrationScore,
            detailEN: "\(nutrition.totalHydrationMlToday)/\(nutrition.waterMlGoalToday) ml",
            detailTR: "\(nutrition.totalHydrationMlToday)/\(nutrition.waterMlGoalToday) ml",
            symbolName: "drop.fill",
            accentHex: "#2B8CBE",
            statusTagEN: hyTag.0,
            statusTagTR: hyTag.1
        )

        let pottyDetailEN: String
        let pottyDetailTR: String
        if isCat {
            if let hrs = potty.hoursSinceLitterClean {
                let h = Int(hrs.rounded())
                pottyDetailEN = h <= 1 ? "Just cleaned" : "\(h)h ago"
                pottyDetailTR = h <= 1 ? "Az önce temiz" : "\(h) sa önce"
            } else {
                pottyDetailEN = "Ready to scoop"
                pottyDetailTR = "Kontrol zamanı"
            }
        } else {
            pottyDetailEN = potty.minutesUntilPee > 0 ? "\(potty.minutesUntilPee)m left" : "Due now!"
            pottyDetailTR = potty.minutesUntilPee > 0 ? "\(potty.minutesUntilPee) dk kaldı" : "Şimdi!"
        }

        let pottyItem = CompanionStatItem(
            kind: .pottyOrLitter,
            titleEN: isCat ? "Litter Box" : "Potty Rhythm",
            titleTR: isCat ? "Kum Kabı" : "Tuvalet Ritmi",
            shortTitleEN: isCat ? "Litter" : "Potty",
            shortTitleTR: isCat ? "Kum" : "Tuvalet",
            score: pottyOrLitterScore,
            detailEN: pottyDetailEN,
            detailTR: pottyDetailTR,
            symbolName: isCat ? "wand.and.stars" : "drop.triangle.fill",
            accentHex: "#2F7D57",
            statusTagEN: poTag.0,
            statusTagTR: poTag.1
        )

        let restDetailEN = nap.isSleeping
            ? "Sleeping \(nap.sleepMinutes)m"
            : nap.landsharkLevel.widgetStage.label(locale: "en", species: profile.species)
        let restDetailTR = nap.isSleeping
            ? "\(nap.sleepMinutes) dk uyuyor"
            : nap.landsharkLevel.widgetStage.label(locale: "tr", species: profile.species)

        let restItem = CompanionStatItem(
            kind: .rest,
            titleEN: "Rest & Mood",
            titleTR: "Uyku & Denge",
            shortTitleEN: "Rest",
            shortTitleTR: "Uyku",
            score: restScore,
            detailEN: restDetailEN,
            detailTR: restDetailTR,
            symbolName: "moon.zzz.fill",
            accentHex: "#6D5CAE",
            statusTagEN: reTag.0,
            statusTagTR: reTag.1
        )

        return [exerciseItem, nutritionItem, hydrationItem, pottyItem, restItem]
    }

    private static func pickSuggestedAction(
        profile: PetProfile,
        exercise: Int,
        nutritionScore: Int,
        hydrationScore: Int,
        pottyOrLitterScore: Int,
        restScore: Int,
        activity: WalkActivitySummary,
        nutrition: DailyNutritionSummary,
        potty: PottyPrediction,
        nap: NapPrediction,
        nextHealthEvent: UpcomingHealthEvent?
    ) -> SuggestedCompanionAction {
        let isCat = profile.species == .cat

        // Priority 1: Dog urgent potty window
        if !isCat && !potty.isSleeping && (potty.state == .codeRed || potty.state == .golden) {
            return SuggestedCompanionAction(
                kind: .pottyBreak,
                titleEN: potty.state == .codeRed ? "Potty break needed now!" : "Golden Potty Window (\(max(1, potty.minutesUntilPee))m)",
                titleTR: potty.state == .codeRed ? "Acil tuvalet çıkışı zamanı!" : "Altın Tuvalet Penceresi (\(max(1, potty.minutesUntilPee)) dk)",
                subtitleEN: "Grab the leash to protect your clean streak.",
                subtitleTR: "Temiz seri için hemen tasmayı alıp dışarı çıkın.",
                ctaEN: "Log Potty",
                ctaTR: "Tuvalet Kaydet",
                symbolName: "drop.fill",
                accentHex: "#C9342B",
                urgency: 3
            )
        }

        // Priority 2: Cat overdue litter box refresh
        if isCat && pottyOrLitterScore <= 42 {
            return SuggestedCompanionAction(
                kind: .cleanLitter,
                titleEN: "Refresh \(profile.name)'s litter box",
                titleTR: "\(profile.name) için kum kabını tazele",
                subtitleEN: "A sparkling tray boosts comfort & prevents urinary stress.",
                subtitleTR: "Tertemiz kum kabı kedi huzurunu ve idrar sağlığını korur.",
                ctaEN: "Scooped ✨",
                ctaTR: "Temizlendi ✨",
                symbolName: "wand.and.stars",
                accentHex: "#2F7D57",
                urgency: 3
            )
        }

        // Priority 3: Overdue vaccine / preventative alert
        if let health = nextHealthEvent, health.isOverdue {
            return SuggestedCompanionAction(
                kind: .vaccineAlert,
                titleEN: "\(health.titleEN) is overdue (\(abs(health.daysUntilDue))d)",
                titleTR: "\(health.titleTR) tarihi geçti (\(abs(health.daysUntilDue)) gün)",
                subtitleEN: "Check Health tab to book or log the completed date.",
                subtitleTR: "Sağlık sekmesinden randevu alın veya yapılan tarihi kaydedin.",
                ctaEN: "Open Health",
                ctaTR: "Sağlığı Aç",
                symbolName: health.symbolName,
                accentHex: "#C9342B",
                urgency: 3
            )
        }

        // Priority 4: Walk or Play session deficit
        let minsLeft = max(5, activity.dailyGoalMinutes - activity.todayMinutes)
        if exercise <= min(nutritionScore, hydrationScore) && activity.todayMinutes < activity.dailyGoalMinutes {
            if isCat {
                let burst = min(15, minsLeft)
                return SuggestedCompanionAction(
                    kind: .startPlay,
                    titleEN: "Time for a \(burst)m feather/laser play!",
                    titleTR: "\(burst) dk olta veya lazer oyunu zamanı!",
                    subtitleEN: "\(minsLeft)m left to hit today's feline play goal & earn +60 XP.",
                    subtitleTR: "Günlük oyun hedefine \(minsLeft) dk kaldı (+60 XP).",
                    ctaEN: "Start Play",
                    ctaTR: "Oyunu Başlat",
                    symbolName: "sparkles",
                    accentHex: "#E05A3F",
                    urgency: 2
                )
            } else {
                let walkChunk = min(25, minsLeft)
                return SuggestedCompanionAction(
                    kind: .startWalk,
                    titleEN: "Time for a \(walkChunk)m walk!",
                    titleTR: "\(walkChunk) dk yürüyüş zamanı!",
                    subtitleEN: "\(minsLeft)m left to close \(profile.name)'s daily walk ring.",
                    subtitleTR: "\(profile.name)'in günlük yürüyüş halkası için \(minsLeft) dk kaldı.",
                    ctaEN: "Start Walk",
                    ctaTR: "Yürüyüşe Çık",
                    symbolName: "figure.walk",
                    accentHex: "#E05A3F",
                    urgency: 2
                )
            }
        }

        // Priority 5: Meal needed
        if nutritionScore <= hydrationScore && nutrition.mealsLoggedToday < nutrition.mealsGoalToday {
            let portion = nutrition.plan.gramsPerMeal
            return SuggestedCompanionAction(
                kind: .logMeal,
                titleEN: "Serve next meal (~\(portion)g)",
                titleTR: "Sıradaki öğün zamanı (~\(portion)g)",
                subtitleEN: "\(nutrition.kcalRemainingToday) kcal left today (\(nutrition.mealsLoggedToday)/\(nutrition.mealsGoalToday) meals).",
                subtitleTR: "Bugün \(nutrition.kcalRemainingToday) kcal kaldı (\(nutrition.mealsLoggedToday)/\(nutrition.mealsGoalToday) öğün).",
                ctaEN: "Log Meal",
                ctaTR: "Öğün Kaydet",
                symbolName: "fork.knife",
                accentHex: "#F2A93B",
                urgency: 2
            )
        }

        // Priority 6: Hydration boost
        if hydrationScore < 75 {
            let serving = NutritionEngine.defaultWaterServingMl(for: profile.species)
            return SuggestedCompanionAction(
                kind: .logWater,
                titleEN: isCat ? "Offer fresh water or wet food (+\(serving) ml)" : "Offer fresh water (+\(serving) ml)",
                titleTR: isCat ? "Taze su veya yaş mama sun (+\(serving) ml)" : "Taze su verme zamanı (+\(serving) ml)",
                subtitleEN: "\(nutrition.waterMlRemainingToday) ml remaining toward daily hydration goal.",
                subtitleTR: "Günlük su hedefine \(nutrition.waterMlRemainingToday) ml kaldı.",
                ctaEN: "+\(serving) ml Water",
                ctaTR: "+\(serving) ml Su",
                symbolName: "drop.fill",
                accentHex: "#2B8CBE",
                urgency: 2
            )
        }

        // Priority 7: Rest / Nap needed
        if !nap.isSleeping && restScore <= 45 {
            return SuggestedCompanionAction(
                kind: .startNap,
                titleEN: isCat ? "Cozy catnap break time" : "Calm crate nap before Landshark!",
                titleTR: isCat ? "Huzurlu kedi şekerlemesi zamanı" : "Köpekbalığı öncesi sakin uyku zamanı!",
                subtitleEN: "Awake \(nap.awakeMinutes)m / \(nap.maxWakeWindowMinutes)m ideal wake window.",
                subtitleTR: "\(nap.awakeMinutes) dk uyanık / \(nap.maxWakeWindowMinutes) dk ideal aralık.",
                ctaEN: "Start Nap",
                ctaTR: "Uykuyu Başlat",
                symbolName: "moon.zzz.fill",
                accentHex: "#6D5CAE",
                urgency: 2
            )
        }

        // All stats thriving!
        return SuggestedCompanionAction(
            kind: .celebrate,
            titleEN: "\(profile.name)'s stats are glowing!",
            titleTR: "\(profile.name)'in tüm değerleri harika!",
            subtitleEN: "Daily rhythm on track—reward with a cuddle or quick clicker rep.",
            subtitleTR: "Günlük ritim kusursuz gidiyor—sevgi veya küçük bir ödül zamanı.",
            ctaEN: "Give Treat",
            ctaTR: "Ödül Ver",
            symbolName: "heart.fill",
            accentHex: "#2F7D57",
            urgency: 1
        )
    }
}
