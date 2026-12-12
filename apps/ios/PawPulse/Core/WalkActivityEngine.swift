import Foundation

// MARK: - Walk / Play Goals, Weekly Charts, Streaks, Daily Quests & Badges Engine

public enum WalkActivityEngine {
    public static func recommendedDailyMinutes(
        breedId: String,
        species: PetSpecies? = nil,
        ageInWeeks: Double,
        activityLevel: ActivityLevel? = nil
    ) -> Int {
        let breed = BreedsDatabase.breed(for: breedId)
        let sp = species ?? breed.species
        let level = activityLevel ?? breed.activityLevel

        let levelMult: Double
        switch level {
        case .low: levelMult = 0.85
        case .moderate: levelMult = 1.0
        case .high: levelMult = 1.18
        }

        if sp == .cat {
            let base = Double(breed.dailyExerciseMinutes) * levelMult
            let ageMult: Double
            if ageInWeeks < 26 { ageMult = 1.15 }        // playful kitten bursts
            else if ageInWeeks < 364 { ageMult = 1.0 }   // adult cat
            else { ageMult = 0.78 }                      // gentle senior cat
            return MathUtils.clamp(Int((base * ageMult).rounded()), min: 15, max: 60)
        } else {
            // Puppy safe structured walk + play formula vs adult breed goal
            if ageInWeeks < 16 {
                return MathUtils.clamp(Int((20.0 * levelMult).rounded()), min: 15, max: 30)
            } else if ageInWeeks < 26 {
                return MathUtils.clamp(Int((30.0 * levelMult).rounded()), min: 25, max: 45)
            } else if ageInWeeks < Double(breed.adultAgeWeeks) {
                return MathUtils.clamp(Int((Double(breed.dailyExerciseMinutes) * 0.85 * levelMult).rounded()), min: 30, max: 75)
            } else if ageInWeeks >= 364 {
                return MathUtils.clamp(Int((Double(breed.dailyExerciseMinutes) * 0.72 * levelMult).rounded()), min: 20, max: 55)
            } else {
                return MathUtils.clamp(Int((Double(breed.dailyExerciseMinutes) * levelMult).rounded()), min: 25, max: 110)
            }
        }
    }

    public static func recommendedDailyKm(
        breedId: String,
        species: PetSpecies? = nil,
        ageInWeeks: Double,
        dailyMinutes: Int? = nil
    ) -> Double {
        let breed = BreedsDatabase.breed(for: breedId)
        let sp = species ?? breed.species
        if sp == .cat { return 0.0 }
        let mins = dailyMinutes ?? recommendedDailyMinutes(breedId: breedId, species: sp, ageInWeeks: ageInWeeks)
        let kmPerMin = walkSpeedKmPerHour(sizeClass: breed.sizeClass) / 60.0
        return MathUtils.roundTo(max(0.8, Double(mins) * kmPerMin), decimals: 1)
    }

    public static func recommendedPlaySessions(breedId: String, species: PetSpecies? = nil, ageInWeeks: Double) -> Int {
        let breed = BreedsDatabase.breed(for: breedId)
        let sp = species ?? breed.species
        if sp == .cat {
            if ageInWeeks < 36 { return min(5, breed.dailyPlaySessions + 1) }
            if ageInWeeks >= 364 { return max(2, breed.dailyPlaySessions - 1) }
            return breed.dailyPlaySessions
        }
        return breed.dailyPlaySessions
    }

    private static func walkSpeedKmPerHour(sizeClass: SizeClass) -> Double {
        switch sizeClass {
        case .toy: return 3.0
        case .small: return 3.6
        case .medium: return 4.3
        case .large: return 4.7
        case .giant: return 4.1
        }
    }

    public static func estimateDistanceKm(durationSeconds: Int, breed: BreedInfo) -> Double {
        guard breed.species == .dog, durationSeconds > 0 else { return 0.0 }
        let hours = Double(durationSeconds) / 3600.0
        return MathUtils.roundTo(hours * walkSpeedKmPerHour(sizeClass: breed.sizeClass), decimals: 2)
    }

    public static func estimateSteps(durationSeconds: Int, species: PetSpecies) -> Int {
        guard durationSeconds > 0 else { return 0 }
        let minutes = Double(durationSeconds) / 60.0
        if species == .cat {
            // Track active pounces / play bursts (approx 2–3 bursts per minute of interactive play)
            return max(1, Int((minutes * 2.5).rounded()))
        }
        return max(1, Int((minutes * 104.0).rounded()))
    }

    public static func summarizeActivity(
        profile: PetProfile,
        events: [PetEvent],
        nutrition: DailyNutritionSummary,
        potty: PottyPrediction,
        claimedQuestIdsToday: Set<String> = [],
        reminderTimesMinutes: [Int] = [480, 780, 1080],
        totalPetSpeciesCount: Int = 1,
        now: Date = Date()
    ) -> WalkActivitySummary {
        let breed = BreedsDatabase.breed(for: profile.breedId)
        let calendar = Calendar.current
        let startOfToday = calendar.startOfDay(for: now)

        let goalMinutes = max(15, profile.dailyWalkGoalMinutes > 0
            ? profile.dailyWalkGoalMinutes
            : recommendedDailyMinutes(breedId: profile.breedId, species: profile.species, ageInWeeks: profile.ageInWeeks(now: now), activityLevel: profile.activityLevel)
        )
        let goalKm = profile.species == .cat
            ? 0.0
            : max(0.8, profile.dailyWalkGoalKm > 0 ? profile.dailyWalkGoalKm : recommendedDailyKm(breedId: profile.breedId, species: .dog, ageInWeeks: profile.ageInWeeks(now: now), dailyMinutes: goalMinutes))
        let goalSessions = max(1, profile.dailyPlaySessionsGoal > 0 ? profile.dailyPlaySessionsGoal : breed.dailyPlaySessions)

        // Group walk/play events by ISO date
        var dayMinutesMap: [String: Int] = [:]
        var dayKmMap: [String: Double] = [:]
        var dayStepsMap: [String: Int] = [:]
        var daySessionsMap: [String: Int] = [:]

        var totalWalkSessionsAllTime = 0
        var totalWalkMinutesAllTime = 0
        var totalWaterEventsAllTime = 0
        var totalMealEventsAllTime = 0
        var totalLitterCleansAllTime = 0
        var totalOutdoorPottyAllTime = 0
        var todayAccidents = 0
        var todayOutdoorPotty = 0
        var todayLitterCleans = 0

        for ev in events where ev.timestamp <= now {
            let dayIso = MathUtils.toIsoDate(ev.timestamp)
            let isToday = ev.timestamp >= startOfToday

            if ev.type.isWalkOrPlay {
                let mins = max(1, ev.durationMinutes ?? (ev.type == .playSession || ev.type == .playEnd ? 10 : 15))
                let km = ev.distanceKm ?? estimateDistanceKm(durationSeconds: mins * 60, breed: breed)
                let steps = ev.steps ?? estimateSteps(durationSeconds: mins * 60, species: profile.species)
                dayMinutesMap[dayIso, default: 0] += mins
                dayKmMap[dayIso, default: 0] += km
                dayStepsMap[dayIso, default: 0] += steps
                daySessionsMap[dayIso, default: 0] += 1
                totalWalkSessionsAllTime += 1
                totalWalkMinutesAllTime += mins
            } else if ev.type == .water {
                totalWaterEventsAllTime += 1
            } else if ev.type == .meal {
                totalMealEventsAllTime += 1
            } else if ev.type == .litterClean {
                totalLitterCleansAllTime += 1
                if isToday { todayLitterCleans += 1 }
            } else if ev.type.isOutdoorSuccess {
                totalOutdoorPottyAllTime += 1
                if isToday { todayOutdoorPotty += 1 }
            } else if ev.type.isIndoorAccident {
                if isToday { todayAccidents += 1 }
            }
        }

        let todayIso = MathUtils.toIsoDate(now)
        let todayMinutes = dayMinutesMap[todayIso] ?? 0
        let todayKm = MathUtils.roundTo(dayKmMap[todayIso] ?? 0.0, decimals: 2)
        let todaySteps = dayStepsMap[todayIso] ?? 0
        let todaySessions = daySessionsMap[todayIso] ?? 0

        // 7-day rolling chart history (oldest -> today)
        let enWeekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        let trWeekdays = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"]
        var weeklyHistory: [DailyActivityDay] = []
        var weeklyTotalMinutes = 0
        var weeklyTotalKm = 0.0

        for offset in stride(from: -6, through: 0, by: 1) {
            let dayDate = calendar.date(byAdding: .day, value: offset, to: startOfToday) ?? now
            let iso = MathUtils.toIsoDate(dayDate)
            let weekdayIdx = max(0, min(6, (calendar.component(.weekday, from: dayDate) - 1)))
            let mins = dayMinutesMap[iso] ?? 0
            let km = MathUtils.roundTo(dayKmMap[iso] ?? 0.0, decimals: 2)
            let sessions = daySessionsMap[iso] ?? 0
            weeklyTotalMinutes += mins
            weeklyTotalKm += km

            weeklyHistory.append(DailyActivityDay(
                dateIso: iso,
                weekdayShortEN: enWeekdays[weekdayIdx],
                weekdayShortTR: trWeekdays[weekdayIdx],
                minutes: mins,
                goalMinutes: goalMinutes,
                distanceKm: km,
                sessions: sessions,
                goalMet: mins >= Int(Double(goalMinutes) * 0.8)
            ))
        }

        // Compute current & longest walk/play streak (days meeting >= 65% of daily goal or >= 15m)
        let streakThreshold = max(10, Int((Double(goalMinutes) * 0.65).rounded()))
        var currentStreak = 0
        var checkOffset = (todayMinutes >= streakThreshold) ? 0 : -1
        for _ in 0..<60 {
            let d = calendar.date(byAdding: .day, value: checkOffset, to: startOfToday) ?? now
            let iso = MathUtils.toIsoDate(d)
            if (dayMinutesMap[iso] ?? 0) >= streakThreshold {
                currentStreak += 1
                checkOffset -= 1
            } else {
                break
            }
        }

        var longestStreak = currentStreak
        var running = 0
        for offset in stride(from: -30, through: 0, by: 1) {
            let d = calendar.date(byAdding: .day, value: offset, to: startOfToday) ?? now
            let iso = MathUtils.toIsoDate(d)
            if (dayMinutesMap[iso] ?? 0) >= streakThreshold {
                running += 1
                if running > longestStreak { longestStreak = running }
            } else {
                running = 0
            }
        }

        // Next scheduled walk/play reminder
        let currentMins = MathUtils.getMinutesOfDay(now)
        let sortedReminders = reminderTimesMinutes.sorted()
        let nextWalkDueAt: Date?
        if let upcomingMin = sortedReminders.first(where: { $0 > currentMins }) {
            nextWalkDueAt = startOfToday.addingTimeInterval(Double(upcomingMin) * 60.0)
        } else if let firstTomorrow = sortedReminders.first {
            nextWalkDueAt = startOfToday.addingTimeInterval(Double(1440 + firstTomorrow) * 60.0)
        } else {
            nextWalkDueAt = nil
        }

        // Dynamic Daily Quests (4 tailored missions)
        let dailyQuests = buildDailyQuests(
            profile: profile,
            todayMinutes: todayMinutes,
            goalMinutes: goalMinutes,
            todaySessions: todaySessions,
            goalSessions: goalSessions,
            nutrition: nutrition,
            todayOutdoorPotty: todayOutdoorPotty,
            todayAccidents: todayAccidents,
            todayLitterCleans: todayLitterCleans,
            claimedIds: claimedQuestIdsToday
        )

        // Unlockable Companion Badges (Dog & Cat tailored)
        let badges = buildCompanionBadges(
            species: profile.species,
            walkStreakDays: currentStreak,
            longestWalkStreakDays: longestStreak,
            totalWalkSessions: totalWalkSessionsAllTime,
            totalWalkMinutes: totalWalkMinutesAllTime,
            totalWaterEvents: totalWaterEventsAllTime,
            totalMealEvents: totalMealEventsAllTime,
            totalLitterCleans: totalLitterCleansAllTime,
            totalOutdoorPotty: totalOutdoorPottyAllTime,
            hydrationProgress: nutrition.waterProgress,
            totalPetSpeciesCount: totalPetSpeciesCount
        )

        return WalkActivitySummary(
            species: profile.species,
            todayMinutes: todayMinutes,
            dailyGoalMinutes: goalMinutes,
            todayDistanceKm: todayKm,
            dailyGoalKm: goalKm,
            todaySteps: todaySteps,
            todaySessions: todaySessions,
            dailySessionsGoal: goalSessions,
            minutesProgress: MathUtils.clamp(Double(todayMinutes) / Double(max(1, goalMinutes)), min: 0, max: 1.5),
            distanceProgress: goalKm > 0 ? MathUtils.clamp(todayKm / goalKm, min: 0, max: 1.5) : 0,
            sessionsProgress: MathUtils.clamp(Double(todaySessions) / Double(max(1, goalSessions)), min: 0, max: 1.5),
            weeklyTotalMinutes: weeklyTotalMinutes,
            weeklyGoalMinutes: goalMinutes * 7,
            weeklyTotalDistanceKm: MathUtils.roundTo(weeklyTotalKm, decimals: 1),
            walkStreakDays: currentStreak,
            longestWalkStreakDays: longestStreak,
            nextWalkDueAt: nextWalkDueAt,
            weeklyHistory: weeklyHistory,
            dailyQuests: dailyQuests,
            badges: badges
        )
    }

    private static func buildDailyQuests(
        profile: PetProfile,
        todayMinutes: Int,
        goalMinutes: Int,
        todaySessions: Int,
        goalSessions: Int,
        nutrition: DailyNutritionSummary,
        todayOutdoorPotty: Int,
        todayAccidents: Int,
        todayLitterCleans: Int,
        claimedIds: Set<String>
    ) -> [DailyQuest] {
        let isCat = profile.species == .cat
        let waterPct = Int(MathUtils.clamp(nutrition.waterProgress * 100.0, min: 0, max: 100).rounded())

        let q1: DailyQuest
        if isCat {
            q1 = DailyQuest(
                id: "quest_activity",
                titleEN: "Interactive Hunt & Play",
                titleTR: "Günlük Av & Oyun Hedefi",
                detailEN: "Complete \(goalMinutes) min of wand, laser, or chase play",
                detailTR: "\(goalMinutes) dk olta, lazer veya kovalamaca oyunu tamamla",
                symbolName: "sparkles",
                emoji: "🧶",
                currentValue: min(goalMinutes, todayMinutes),
                targetValue: goalMinutes,
                unitEN: "min",
                unitTR: "dk",
                xpReward: 60,
                isCompleted: todayMinutes >= goalMinutes,
                isClaimed: claimedIds.contains("quest_activity")
            )
        } else {
            q1 = DailyQuest(
                id: "quest_activity",
                titleEN: "Hit Daily Walk Goal",
                titleTR: "Günlük Yürüyüş Hedefi",
                detailEN: "Log \(goalMinutes) min of walks & outdoor exploration",
                detailTR: "\(goalMinutes) dk yürüyüş ve keşif aktivitesi kaydet",
                symbolName: "figure.walk",
                emoji: "🦮",
                currentValue: min(goalMinutes, todayMinutes),
                targetValue: goalMinutes,
                unitEN: "min",
                unitTR: "dk",
                xpReward: 60,
                isCompleted: todayMinutes >= goalMinutes,
                isClaimed: claimedIds.contains("quest_activity")
            )
        }

        let q2 = DailyQuest(
            id: "quest_hydration",
            titleEN: isCat ? "Feline Hydration Hero" : "Hit Hydration Goal",
            titleTR: isCat ? "Su İçme Şampiyonu" : "Günlük Su Hedefi",
            detailEN: "Reach \(nutrition.waterMlGoalToday) ml via water & moist meals",
            detailTR: "Su ve yaş mama ile \(nutrition.waterMlGoalToday) ml hedefine ulaş",
            symbolName: "drop.fill",
            emoji: "💧",
            currentValue: min(nutrition.waterMlGoalToday, nutrition.totalHydrationMlToday),
            targetValue: nutrition.waterMlGoalToday,
            unitEN: "ml",
            unitTR: "ml",
            xpReward: 40,
            isCompleted: waterPct >= 95,
            isClaimed: claimedIds.contains("quest_hydration")
        )

        let q3 = DailyQuest(
            id: "quest_meals",
            titleEN: "Balanced Daily Meals",
            titleTR: "Dengeli Öğün Takibi",
            detailEN: "Log all \(nutrition.mealsGoalToday) measured meals today",
            detailTR: "Bugünkü \(nutrition.mealsGoalToday) ölçülü öğünü kaydet",
            symbolName: "fork.knife",
            emoji: "🍽️",
            currentValue: min(nutrition.mealsGoalToday, nutrition.mealsLoggedToday),
            targetValue: nutrition.mealsGoalToday,
            unitEN: "meals",
            unitTR: "öğün",
            xpReward: 35,
            isCompleted: nutrition.mealsLoggedToday >= nutrition.mealsGoalToday,
            isClaimed: claimedIds.contains("quest_meals")
        )

        let q4: DailyQuest
        if isCat {
            q4 = DailyQuest(
                id: "quest_care",
                titleEN: "Sparkling Litter Box",
                titleTR: "Tertemiz Kum Kabı",
                detailEN: "Scoop & refresh the litter box at least once today",
                detailTR: "Kum kabını bugün en az 1 kez temizleyip kaydet",
                symbolName: "wand.and.stars",
                emoji: "✨",
                currentValue: min(1, todayLitterCleans),
                targetValue: 1,
                unitEN: "scoop",
                unitTR: "temizlik",
                xpReward: 45,
                isCompleted: todayLitterCleans >= 1,
                isClaimed: claimedIds.contains("quest_care")
            )
        } else {
            let targetWins = max(2, min(4, goalSessions + 1))
            let achieved = todayAccidents == 0 ? todayOutdoorPotty : max(0, todayOutdoorPotty - todayAccidents)
            q4 = DailyQuest(
                id: "quest_care",
                titleEN: "Zero-Accident Potty Streak",
                titleTR: "Kazasız Tuvalet Serisi",
                detailEN: "Log \(targetWins) outdoor potty wins with zero accidents",
                detailTR: "Ev kazası olmadan \(targetWins) dışarı tuvaleti kaydet",
                symbolName: "checkmark.shield.fill",
                emoji: "🛡️",
                currentValue: min(targetWins, achieved),
                targetValue: targetWins,
                unitEN: "wins",
                unitTR: "başarı",
                xpReward: 50,
                isCompleted: todayAccidents == 0 && todayOutdoorPotty >= targetWins,
                isClaimed: claimedIds.contains("quest_care")
            )
        }

        return [q1, q2, q3, q4]
    }

    private static func buildCompanionBadges(
        species: PetSpecies,
        walkStreakDays: Int,
        longestWalkStreakDays: Int,
        totalWalkSessions: Int,
        totalWalkMinutes: Int,
        totalWaterEvents: Int,
        totalMealEvents: Int,
        totalLitterCleans: Int,
        totalOutdoorPotty: Int,
        hydrationProgress: Double,
        totalPetSpeciesCount: Int
    ) -> [CompanionBadge] {
        var list: [CompanionBadge] = []

        if species == .dog {
            list.append(CompanionBadge(
                id: "badge_trail_blazer",
                nameEN: "Trail Blazer",
                nameTR: "Yürüyüş Kaşifi",
                descriptionEN: "Complete 5 tracked walks with your dog.",
                descriptionTR: "Köpeğinizle 5 kayıtlı yürüyüş tamamlayın.",
                emoji: "🦮",
                symbolName: "figure.walk",
                speciesFilter: .dog,
                isUnlocked: totalWalkSessions >= 5,
                progressPercent: min(100, Int(Double(totalWalkSessions) / 5.0 * 100.0)),
                requirementTextEN: "\(min(5, totalWalkSessions))/5 walks",
                requirementTextTR: "\(min(5, totalWalkSessions))/5 yürüyüş"
            ))
            list.append(CompanionBadge(
                id: "badge_stride_streak",
                nameEN: "7-Day Stride Streak",
                nameTR: "7 Günlük Pati Serisi",
                descriptionEN: "Hit your daily walk goal 7 days in a row.",
                descriptionTR: "Günlük yürüyüş hedefine 7 gün üst üste ulaşın.",
                emoji: "🔥",
                symbolName: "flame.fill",
                speciesFilter: .dog,
                isUnlocked: longestWalkStreakDays >= 7,
                progressPercent: min(100, Int(Double(longestWalkStreakDays) / 7.0 * 100.0)),
                requirementTextEN: "\(min(7, longestWalkStreakDays))/7 days",
                requirementTextTR: "\(min(7, longestWalkStreakDays))/7 gün"
            ))
            list.append(CompanionBadge(
                id: "badge_spotless_guardian",
                nameEN: "Spotless Guardian",
                nameTR: "Halı Koruyucusu",
                descriptionEN: "Log 10 outdoor potty successes.",
                descriptionTR: "10 dışarı tuvalet başarısı kaydedin.",
                emoji: "🛡️",
                symbolName: "checkmark.seal.fill",
                speciesFilter: .dog,
                isUnlocked: totalOutdoorPotty >= 10,
                progressPercent: min(100, Int(Double(totalOutdoorPotty) / 10.0 * 100.0)),
                requirementTextEN: "\(min(10, totalOutdoorPotty))/10 wins",
                requirementTextTR: "\(min(10, totalOutdoorPotty))/10 başarı"
            ))
        } else {
            list.append(CompanionBadge(
                id: "badge_laser_hunter",
                nameEN: "Apex Feather Hunter",
                nameTR: "Usta Olta Avcısı",
                descriptionEN: "Complete 5 interactive play & hunt sessions.",
                descriptionTR: "5 etkileşimli av ve oyun seansı tamamlayın.",
                emoji: "🧶",
                symbolName: "sparkles",
                speciesFilter: .cat,
                isUnlocked: totalWalkSessions >= 5,
                progressPercent: min(100, Int(Double(totalWalkSessions) / 5.0 * 100.0)),
                requirementTextEN: "\(min(5, totalWalkSessions))/5 sessions",
                requirementTextTR: "\(min(5, totalWalkSessions))/5 seans"
            ))
            list.append(CompanionBadge(
                id: "badge_litter_royalty",
                nameEN: "Litter Box Royalty",
                nameTR: "Temizlik Kraliyeti",
                descriptionEN: "Log 7 fresh litter box scoops.",
                descriptionTR: "7 kez kum kabı temizliği kaydedin.",
                emoji: "👑",
                symbolName: "crown.fill",
                speciesFilter: .cat,
                isUnlocked: totalLitterCleans >= 7,
                progressPercent: min(100, Int(Double(totalLitterCleans) / 7.0 * 100.0)),
                requirementTextEN: "\(min(7, totalLitterCleans))/7 scoops",
                requirementTextTR: "\(min(7, totalLitterCleans))/7 temizlik"
            ))
            list.append(CompanionBadge(
                id: "badge_zoomie_tamer",
                nameEN: "Zoomie Whisperer",
                nameTR: "Gece Koşturması Ustası",
                descriptionEN: "Hit 120+ total active play minutes.",
                descriptionTR: "Toplam 120+ dakika aktif oyun kaydedin.",
                emoji: "⚡",
                symbolName: "bolt.heart.fill",
                speciesFilter: .cat,
                isUnlocked: totalWalkMinutes >= 120,
                progressPercent: min(100, Int(Double(totalWalkMinutes) / 120.0 * 100.0)),
                requirementTextEN: "\(min(120, totalWalkMinutes))/120 min",
                requirementTextTR: "\(min(120, totalWalkMinutes))/120 dk"
            ))
        }

        // Universal Badges (both Dogs & Cats)
        list.append(CompanionBadge(
            id: "badge_hydration_hero",
            nameEN: "Hydration Hero",
            nameTR: "Su Kahramanı",
            descriptionEN: "Hit 100% daily hydration or log 8 water refills.",
            descriptionTR: "Günlük %100 su hedefine ulaşın veya 8 su kaydı girin.",
            emoji: "💧",
            symbolName: "drop.fill",
            speciesFilter: nil,
            isUnlocked: hydrationProgress >= 1.0 || totalWaterEvents >= 8,
            progressPercent: min(100, max(Int(hydrationProgress * 100.0), Int(Double(totalWaterEvents) / 8.0 * 100.0))),
            requirementTextEN: "\(min(8, totalWaterEvents))/8 drinks",
            requirementTextTR: "\(min(8, totalWaterEvents))/8 su"
        ))
        list.append(CompanionBadge(
            id: "badge_gourmet_chef",
            nameEN: "Measured Chef",
            nameTR: "Dengeli Şef",
            descriptionEN: "Track 10 balanced daily meals.",
            descriptionTR: "10 ölçülü öğün kaydedin.",
            emoji: "🍽️",
            symbolName: "fork.knife.circle.fill",
            speciesFilter: nil,
            isUnlocked: totalMealEvents >= 10,
            progressPercent: min(100, Int(Double(totalMealEvents) / 10.0 * 100.0)),
            requirementTextEN: "\(min(10, totalMealEvents))/10 meals",
            requirementTextTR: "\(min(10, totalMealEvents))/10 öğün"
        ))
        list.append(CompanionBadge(
            id: "badge_harmony_pack",
            nameEN: "Dog & Cat Harmony",
            nameTR: "Kedi & Köpek Dostluğu",
            descriptionEN: "Care for both a Dog and a Cat in your household pack!",
            descriptionTR: "Ailenizde hem Kedi hem Köpek profilini birlikte yönetin!",
            emoji: "🏡",
            symbolName: "heart.circle.fill",
            speciesFilter: nil,
            isUnlocked: totalPetSpeciesCount >= 2,
            progressPercent: totalPetSpeciesCount >= 2 ? 100 : 50,
            requirementTextEN: totalPetSpeciesCount >= 2 ? "Unlocked!" : "Add a dog + cat",
            requirementTextTR: totalPetSpeciesCount >= 2 ? "Açıldı!" : "Kedi + köpek ekle"
        ))

        return list
    }
}
