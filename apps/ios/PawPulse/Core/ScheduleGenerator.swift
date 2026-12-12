import Foundation

// MARK: - 24-Hour Smart Companion Schedule Generator (Dogs & Cats)

public enum ScheduleGenerator {
    public static func recommendedMealsPerDay(ageInWeeks: Double, species: PetSpecies = .dog) -> Int {
        NutritionEngine.recommendedMealsPerDay(species: species, ageInWeeks: ageInWeeks)
    }

    public static func overnightPottyBreakCount(
        ageInWeeks: Double,
        breedId: String,
        sleepDurationMinutes: Int = 540,
        species: PetSpecies? = nil
    ) -> Int {
        let breed = BreedsDatabase.breed(for: breedId)
        if (species ?? breed.species) == .cat { return 0 }
        let maxOvernightHold = Double(PottyEngine.getBaseOvernightPeeMinutes(ageInWeeks: ageInWeeks)) * breed.bladderMultiplier
        if maxOvernightHold >= Double(sleepDurationMinutes) * 0.92 {
            return 0
        }
        let breaks = Int(ceil(Double(sleepDurationMinutes) / maxOvernightHold)) - 1
        return MathUtils.clamp(breaks, min: 0, max: 3)
    }

    private static func makeBlock(
        index: Int,
        timeMinutes: Int,
        durationMinutes: Int,
        type: ScheduleBlockType,
        titleEN: String,
        titleTR: String,
        detailEN: String,
        detailTR: String,
        priority: SchedulePriority = .normal
    ) -> ScheduleBlock {
        ScheduleBlock(
            id: "blk_\(index)_\(type.rawValue)_\(timeMinutes)",
            timeMinutes: timeMinutes,
            endTimeMinutes: timeMinutes + durationMinutes,
            timeLabel: MathUtils.formatMinutesToTime(timeMinutes, use12Hour: false),
            timeLabel12h: MathUtils.formatMinutesToTime(timeMinutes, use12Hour: true),
            type: type,
            titleEN: titleEN,
            titleTR: titleTR,
            detailEN: detailEN,
            detailTR: detailTR,
            priority: priority
        )
    }

    public static func generateDailySchedule(
        breedId: String,
        ageInWeeks: Double,
        wakeTimeMinutes: Int = 420,
        bedTimeMinutes: Int = 1320,
        species: PetSpecies? = nil,
        dailyWalkGoalMinutes: Int? = nil,
        dailyMealCount: Int? = nil,
        dailyWaterGoalMl: Int? = nil
    ) -> DailySchedule {
        let breed = BreedsDatabase.breed(for: breedId)
        let resolvedSpecies = species ?? breed.species
        if resolvedSpecies == .cat {
            return generateCatSchedule(
                breed: breed,
                ageInWeeks: ageInWeeks,
                wakeTimeMinutes: wakeTimeMinutes,
                bedTimeMinutes: bedTimeMinutes,
                dailyPlayMinutes: dailyWalkGoalMinutes ?? breed.dailyExerciseMinutes,
                dailyMealCount: dailyMealCount ?? recommendedMealsPerDay(ageInWeeks: ageInWeeks, species: .cat),
                dailyWaterGoalMl: dailyWaterGoalMl ?? 220
            )
        }
        return generateDogSchedule(
            breed: breed,
            ageInWeeks: ageInWeeks,
            wakeTimeMinutes: wakeTimeMinutes,
            bedTimeMinutes: bedTimeMinutes,
            dailyWalkMinutes: dailyWalkGoalMinutes ?? WalkActivityEngine.recommendedDailyMinutes(breedId: breed.id, species: .dog, ageInWeeks: ageInWeeks),
            dailyMealCount: dailyMealCount ?? recommendedMealsPerDay(ageInWeeks: ageInWeeks, species: .dog),
            dailyWaterGoalMl: dailyWaterGoalMl ?? 450
        )
    }

    // MARK: - Feline Companion 24h Rhythm (Hunt -> Eat -> Groom -> Catnap -> Fresh Litter)

    private static func generateCatSchedule(
        breed: BreedInfo,
        ageInWeeks: Double,
        wakeTimeMinutes: Int,
        bedTimeMinutes: Int,
        dailyPlayMinutes: Int,
        dailyMealCount: Int,
        dailyWaterGoalMl: Int
    ) -> DailySchedule {
        let safeAge = MathUtils.clamp(ageInWeeks, min: 6.0, max: 520.0)
        let wake = MathUtils.clamp(wakeTimeMinutes, min: 240, max: 660)
        let bed = MathUtils.clamp(bedTimeMinutes, min: 1140, max: 1435)
        let meals = MathUtils.clamp(dailyMealCount, min: 2, max: 4)
        let playPerBurst = max(10, Int((Double(dailyPlayMinutes) / 3.0).rounded()))
        let sleepSpan = 1440 - bed + wake

        var blocks: [ScheduleBlock] = []
        var idx = 0

        blocks.append(makeBlock(
            index: idx, timeMinutes: wake, durationMinutes: playPerBurst, type: .play,
            titleEN: "Morning Hunt & Wand Play",
            titleTR: "Sabah Av & Olta Oyunu",
            detailEN: "Kick off the natural hunt → eat → groom → sleep feline rhythm!",
            detailTR: "Doğal avlan → ye → temizlen → uyu kedi ritmini başlatın!",
            priority: .critical
        )); idx += 1

        blocks.append(makeBlock(
            index: idx, timeMinutes: wake + playPerBurst + 5, durationMinutes: 15, type: .meal,
            titleEN: "Breakfast & Fresh Fountain Water",
            titleTR: "Sabah Öğünü ve Taze Su",
            detailEN: "Measured morning portion + refresh water bowl (target \(dailyWaterGoalMl) ml/day).",
            detailTR: "Ölçülü sabah öğünü + su kabını tazeleyin (hedef \(dailyWaterGoalMl) ml/gün).",
            priority: .critical
        )); idx += 1

        blocks.append(makeBlock(
            index: idx, timeMinutes: wake + 45, durationMinutes: 10, type: .litterClean,
            titleEN: "Morning Litter Box Scoop",
            titleTR: "Sabah Kum Kabı Kontrolü",
            detailEN: "Quick scoop keeps odor zero and checks healthy hydration output.",
            detailTR: "Hızlı temizlik hijyeni korur ve sağlıklı idrar takibi sağlar.",
            priority: .normal
        )); idx += 1

        blocks.append(makeBlock(
            index: idx, timeMinutes: wake + 90, durationMinutes: 150, type: .nap,
            titleEN: "Sunny Morning Catnap",
            titleTR: "Güneşli Sabah Şekerlemesi",
            detailEN: "Peaceful polyphasic rest in a warm window perch or cozy bed.",
            detailTR: "Sıcak pencere kenarında veya huzurlu yatağında derin dinlenme."
        )); idx += 1

        let midday = wake + (bed - wake) / 2
        if meals >= 3 {
            blocks.append(makeBlock(
                index: idx, timeMinutes: midday - 15, durationMinutes: 15, type: .meal,
                titleEN: "Midday Wet Food / Moisture Boost",
                titleTR: "Öğle Yaş Mama / Sıvı Desteği",
                detailEN: "Wet food adds ~75% moisture—amazing for feline kidney wellness!",
                detailTR: "Yaş mama %75 nem desteğiyle kedi böbrek sağlığını korur!"
            )); idx += 1
        }

        blocks.append(makeBlock(
            index: idx, timeMinutes: midday + 30, durationMinutes: playPerBurst, type: .play,
            titleEN: "Afternoon Puzzle & Chase Burst",
            titleTR: "Öğleden Sonra Zeka & Kovalamaca",
            detailEN: "Feather wand, kicker toy, or treat puzzle to engage hunter instincts.",
            detailTR: "Tüylü olta, top veya ödül bulmacasıyla avcılık enerjisini atın."
        )); idx += 1

        blocks.append(makeBlock(
            index: idx, timeMinutes: midday + 90, durationMinutes: 150, type: .nap,
            titleEN: "Afternoon Catnap",
            titleTR: "Öğleden Sonra Şekerlemesi",
            detailEN: "Recharging before twilight crepuscular energy peaks.",
            detailTR: "Alacakaranlık enerjisi yükselmeden önce huzurlu uyku."
        )); idx += 1

        blocks.append(makeBlock(
            index: idx, timeMinutes: bed - 150, durationMinutes: 10, type: .hydration,
            titleEN: "Evening Water Refresh",
            titleTR: "Akşam Taze Su Yenileme",
            detailEN: "Top up fresh cool water away from the food bowl (cats drink more!).",
            detailTR: "Mama kabından biraz uzağa taze serin su koyun (kediler daha çok içer!)."
        )); idx += 1

        blocks.append(makeBlock(
            index: idx, timeMinutes: bed - 95, durationMinutes: playPerBurst + 5, type: .play,
            titleEN: "Twilight Zoomie-Buster Play!",
            titleTR: "Gece Koşturması Önleyici Oyun!",
            detailEN: "Intense 15m play right before dinner prevents 3 AM meowing & sprints.",
            detailTR: "Akşam yemeğinden önce 15 dk tempolu oyun gece 03:00 koşularını bitirir.",
            priority: .critical
        )); idx += 1

        blocks.append(makeBlock(
            index: idx, timeMinutes: bed - 70, durationMinutes: 15, type: .meal,
            titleEN: "Evening Dinner Meal",
            titleTR: "Akşam Öğünü",
            detailEN: "Reward the evening 'hunt' with a satisfying measured dinner.",
            detailTR: "Akşam 'avını' doyurucu ve ölçülü akşam yemeğiyle ödüllendirin.",
            priority: .critical
        )); idx += 1

        blocks.append(makeBlock(
            index: idx, timeMinutes: bed - 20, durationMinutes: 10, type: .litterClean,
            titleEN: "Bedtime Litter Scoop & Groom",
            titleTR: "Gece Öncesi Kum Temizliği & Tarama",
            detailEN: "Spotless tray overnight + 2 minutes of calming brush strokes.",
            detailTR: "Gece için tertemiz kum kabı + 2 dakikalık sakinleştirici tarama."
        )); idx += 1

        blocks.append(makeBlock(
            index: idx, timeMinutes: bed, durationMinutes: sleepSpan, type: .bedtime,
            titleEN: "Calm Night Routine",
            titleTR: "Huzurlu Gece Rutini",
            detailEN: "Full belly + burned play energy = peaceful sleep for the whole home.",
            detailTR: "Tok karın + atılmış oyun enerjisi = tüm ev için huzurlu gece."
        ))

        blocks.sort { $0.timeMinutes < $1.timeMinutes }

        return DailySchedule(
            breedId: breed.id,
            species: .cat,
            ageInWeeks: safeAge,
            wakeTimeMinutes: wake,
            bedTimeMinutes: bed,
            totalPottyTripsPerDay: 2,
            overnightPottyBreaks: 0,
            mealsPerDay: meals,
            waterCutoffMinutes: bed, // Never restrict water for cats!
            totalNapHours: 5.0,
            dailyWalkOrPlayMinutes: dailyPlayMinutes,
            dailyWaterGoalMl: dailyWaterGoalMl,
            blocks: blocks
        )
    }

    // MARK: - Canine Companion 24h Rhythm (Walks + Meals + Hydration + Potty + Naps)

    private static func generateDogSchedule(
        breed: BreedInfo,
        ageInWeeks: Double,
        wakeTimeMinutes: Int,
        bedTimeMinutes: Int,
        dailyWalkMinutes: Int,
        dailyMealCount: Int,
        dailyWaterGoalMl: Int
    ) -> DailySchedule {
        let safeAge = MathUtils.clamp(ageInWeeks, min: 6.0, max: 520.0)
        let wake = MathUtils.clamp(wakeTimeMinutes, min: 240, max: 660)
        let bed = MathUtils.clamp(bedTimeMinutes, min: 1140, max: 1435)

        let maxWake = NapEngine.maxWakeWindowMinutes(ageInWeeks: safeAge, breed: breed)
        let napLength = NapEngine.suggestedNapMinutes(ageInWeeks: safeAge, species: .dog)
        let mealsPerDay = MathUtils.clamp(dailyMealCount, min: 2, max: 4)
        let waterCutoff = safeAge < 36 ? bed - (safeAge < 26 ? 90 : 60) : bed - 45

        let sleepSpan = 1440 - bed + wake
        let overnightBreaks = overnightPottyBreakCount(ageInWeeks: safeAge, breedId: breed.id, sleepDurationMinutes: sleepSpan, species: .dog)

        let mealWindowStart = wake + 20
        let mealWindowEnd = max(mealWindowStart + 180, bed - 180)
        var mealTargets: [Int] = []
        for m in 0..<mealsPerDay {
            let ratio = mealsPerDay == 1 ? 0.0 : Double(m) / Double(mealsPerDay - 1)
            mealTargets.append(Int((Double(mealWindowStart) + ratio * Double(mealWindowEnd - mealWindowStart)).rounded()))
        }

        let walkChunk = max(15, Int((Double(dailyWalkMinutes) / 2.0).rounded()))

        var blocks: [ScheduleBlock] = []
        var idx = 0
        var totalNapMinutes = 0
        var mealCursor = 0
        var walksPlaced = 0
        var waterCutoffPlaced = false

        blocks.append(makeBlock(
            index: idx, timeMinutes: wake, durationMinutes: 10, type: .wake,
            titleEN: "Wake Up & Morning Potty",
            titleTR: "Uyanış ve Sabah Tuvaleti",
            detailEN: "First outing of the day—reward immediately for a bright start!",
            detailTR: "Günün ilk çıkışı—harika bir başlangıç için hemen ödüllendirin!",
            priority: .critical
        ))
        idx += 1

        var cursor = wake + 15
        var cycle = 1

        while cursor < bed - 35 && cycle <= 10 {
            let wakeStart = cursor

            if !waterCutoffPlaced && cursor >= waterCutoff && safeAge < 36 {
                waterCutoffPlaced = true
                blocks.append(makeBlock(
                    index: idx, timeMinutes: waterCutoff, durationMinutes: 5, type: .waterCutoff,
                    titleEN: "Evening Water Cutoff",
                    titleTR: "Akşam Su Kaldırma Zamanı",
                    detailEN: "Lift puppy water bowl before bed to protect dry nights.",
                    detailTR: "Kuru geceler için yatmadan önce su kabını kaldırın.",
                    priority: .critical
                ))
                idx += 1
            }

            if mealCursor < mealTargets.count && mealTargets[mealCursor] <= wakeStart + max(45, maxWake) {
                let mealTime = max(cursor, min(mealTargets[mealCursor], wakeStart + 25))
                let mealNum = mealCursor + 1
                mealCursor += 1

                blocks.append(makeBlock(
                    index: idx, timeMinutes: mealTime, durationMinutes: 15, type: .meal,
                    titleEN: "Meal #\(mealNum) & Fresh Water",
                    titleTR: "\(mealNum). Öğün ve Taze Su",
                    detailEN: "Measured portion + fresh water (daily target: \(dailyWaterGoalMl) ml).",
                    detailTR: "Ölçülü porsiyon + taze su (günlük hedef: \(dailyWaterGoalMl) ml)."
                ))
                idx += 1

                let postMealPotty = mealTime + 18
                blocks.append(makeBlock(
                    index: idx, timeMinutes: postMealPotty, durationMinutes: 10, type: .potty,
                    titleEN: "Post-Meal Potty Break",
                    titleTR: "Yemek Sonrası Tuvalet",
                    detailEN: "High poop & pee probability—wait 5 calm minutes outside.",
                    detailTR: "Kaka ve çiş olasılığı çok yüksek—dışarıda 5 sakin dakika bekleyin.",
                    priority: .critical
                ))
                idx += 1
                cursor = postMealPotty + 12
            }

            let remainingWake = wakeStart + maxWake - cursor
            let activityDuration = MathUtils.clamp(min(remainingWake - 10, max(20, walkChunk)), min: 15, max: 45)
            if cursor + activityDuration < bed - 20 {
                if walksPlaced < 2 && (cycle == 1 || cycle >= 3 || safeAge >= 24) {
                    walksPlaced += 1
                    blocks.append(makeBlock(
                        index: idx, timeMinutes: cursor, durationMinutes: activityDuration, type: .walk,
                        titleEN: walksPlaced == 1 ? "Morning Walk & Sniff Adventure" : "Evening Decompression Walk",
                        titleTR: walksPlaced == 1 ? "Sabah Keşif Yürüyüşü" : "Akşam Rahatlama Yürüyüşü",
                        detailEN: "Target ~\(activityDuration)m toward your \(dailyWalkMinutes)m daily walk goal!",
                        detailTR: "\(dailyWalkMinutes) dk günlük hedefiniz için ~\(activityDuration) dk yürüyüş!",
                        priority: .critical
                    ))
                } else if cycle % 2 == 1 {
                    blocks.append(makeBlock(
                        index: idx, timeMinutes: cursor, durationMinutes: min(20, activityDuration), type: .training,
                        titleEN: "Clicker Training & Hydration Check",
                        titleTR: "Kliker Eğitimi ve Su Kontrolü",
                        detailEN: "3–5 min positive reps + offer a fresh drink of water.",
                        detailTR: "3–5 dk pozitif tekrar + taze su molası."
                    ))
                } else {
                    blocks.append(makeBlock(
                        index: idx, timeMinutes: cursor, durationMinutes: activityDuration, type: .play,
                        titleEN: "Enrichment Play & Snuffle Mat",
                        titleTR: "Zenginleştirme ve Oyun Zamanı",
                        detailEN: "Fetch, tug, or puzzle feeder to build happy mental fatigue.",
                        detailTR: "Getir-götür, çekişme veya zeka oyuncağıyla keyifli enerji atımı."
                    ))
                }
                idx += 1
                cursor += activityDuration
            }

            if cursor < bed - 20 && safeAge < 52 {
                blocks.append(makeBlock(
                    index: idx, timeMinutes: cursor, durationMinutes: 8, type: .potty,
                    titleEN: "Pre-Nap Potty Check",
                    titleTR: "Uyku Öncesi Tuvalet",
                    detailEN: "Empty bladder so your dog sleeps deeply without waking early.",
                    detailTR: "Derin dinlenme için uyku öncesi kısa tuvalet molası."
                ))
                idx += 1
                cursor += 10
            }

            let timeUntilBed = bed - cursor
            if timeUntilBed >= min(napLength, 60) + 45 {
                let actualNap = min(napLength, timeUntilBed - 45)
                blocks.append(makeBlock(
                    index: idx, timeMinutes: cursor, durationMinutes: actualNap, type: .nap,
                    titleEN: safeAge < 30 ? "Enforced Crate Nap #\(cycle)" : "Rest & Recharge Nap #\(cycle)",
                    titleTR: safeAge < 30 ? "\(cycle). Kafes Uykusu" : "\(cycle). Dinlenme Uykusu",
                    detailEN: "Quiet resting spot prevents overtiredness and supports calm mood.",
                    detailTR: "Sessiz dinlenme aşırı yorgunluğu önler ve sakin ruh halini korur."
                ))
                idx += 1
                totalNapMinutes += actualNap
                cursor += actualNap

                if cursor < bed - 15 && safeAge < 40 {
                    blocks.append(makeBlock(
                        index: idx, timeMinutes: cursor, durationMinutes: 8, type: .potty,
                        titleEN: "Post-Nap Golden Potty",
                        titleTR: "Uyku Sonrası Altın Tuvalet",
                        detailEN: "Woke up = 5-minute Golden Window! Straight outside.",
                        detailTR: "Uyandı = 5 dakikalık Altın Pencere! Hemen dışarı.",
                        priority: .critical
                    ))
                    idx += 1
                    cursor += 10
                }
            } else {
                break
            }
            cycle += 1
        }

        blocks.append(makeBlock(
            index: idx, timeMinutes: bed - 12, durationMinutes: 10, type: .potty,
            titleEN: "Last-Call Bedtime Potty",
            titleTR: "Yatmadan Önce Son Tuvalet",
            detailEN: "Calm, slow leash outing before lights out.",
            detailTR: "Uyku öncesi sakin, oyunsiz son çıkış.",
            priority: .critical
        ))
        idx += 1

        blocks.append(makeBlock(
            index: idx, timeMinutes: bed, durationMinutes: sleepSpan, type: .bedtime,
            titleEN: "Bedtime & Overnight Rest",
            titleTR: "Gece Uykusu",
            detailEN: "Cozy sleep zone with optional pink noise or heartbeat lullaby.",
            detailTR: "Pembe gürültü veya kalp atışı sesiyle huzurlu gece uykusu."
        ))
        idx += 1

        if overnightBreaks > 0 {
            let interval = Int((Double(sleepSpan) / Double(overnightBreaks + 1)).rounded())
            for b in 1...overnightBreaks {
                let breakTime = bed + interval * b
                blocks.append(makeBlock(
                    index: idx, timeMinutes: breakTime, durationMinutes: 10, type: .overnightPotty,
                    titleEN: "Overnight Potty Break #\(b)",
                    titleTR: "\(b). Gece Tuvalet Molası",
                    detailEN: "Dim light, whisper voice, straight back to sleep—no play!",
                    detailTR: "Loş ışık, fısıltı sesi, tuvalet sonrası direkt uykuya!",
                    priority: .critical
                ))
                idx += 1
            }
        }

        blocks.sort { $0.timeMinutes < $1.timeMinutes }

        let totalPottyTrips = blocks.filter {
            $0.type == .wake || $0.type == .potty || $0.type == .overnightPotty
        }.count

        return DailySchedule(
            breedId: breed.id,
            species: .dog,
            ageInWeeks: safeAge,
            wakeTimeMinutes: wake,
            bedTimeMinutes: bed,
            totalPottyTripsPerDay: totalPottyTrips,
            overnightPottyBreaks: overnightBreaks,
            mealsPerDay: mealsPerDay,
            waterCutoffMinutes: waterCutoff,
            totalNapHours: MathUtils.roundTo(Double(totalNapMinutes) / 60.0, decimals: 1),
            dailyWalkOrPlayMinutes: dailyWalkMinutes,
            dailyWaterGoalMl: dailyWaterGoalMl,
            blocks: blocks
        )
    }

    public static func currentScheduleBlock(schedule: DailySchedule, currentMinutesOfDay: Int) -> ScheduleBlock? {
        guard !schedule.blocks.isEmpty else { return nil }
        let adjusted = currentMinutesOfDay < schedule.wakeTimeMinutes
            ? currentMinutesOfDay + 1440
            : currentMinutesOfDay

        for block in schedule.blocks.reversed() {
            if adjusted >= block.timeMinutes && adjusted < block.endTimeMinutes {
                return block
            }
        }
        return schedule.blocks.first(where: { $0.timeMinutes >= adjusted }) ?? schedule.blocks.first
    }
}
