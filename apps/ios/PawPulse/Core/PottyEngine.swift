import Foundation

// MARK: - SweetSpot™ Deterministic Potty (Dog) & Litter Box (Cat) Engine (100% On-Device)

public enum PottyEngine {
    private static let daytimePeeCurve: [(Double, Double)] = [
        (6, 35), (8, 45), (10, 55), (12, 70), (16, 100),
        (20, 140), (26, 195), (36, 255), (52, 330), (78, 390), (104, 420)
    ]

    private static let overnightPeeCurve: [(Double, Double)] = [
        (6, 120), (8, 150), (10, 195), (12, 240), (16, 330),
        (20, 420), (26, 480), (36, 540), (52, 570), (104, 600)
    ]

    private static let poopIntervalCurve: [(Double, Double)] = [
        (8, 210), (12, 240), (16, 270), (20, 330),
        (26, 390), (36, 480), (52, 600), (104, 660)
    ]

    public static let calibrationMinMultiplier = 0.72
    public static let calibrationMaxMultiplier = 1.35
    private static let calibrationMaxSamples = 12
    private static let calibrationEmaAlpha = 0.28

    public static func getBaseDaytimePeeMinutes(ageInWeeks: Double) -> Int {
        Int(MathUtils.interpolateCurve(daytimePeeCurve, x: ageInWeeks).rounded())
    }

    public static func getBaseOvernightPeeMinutes(ageInWeeks: Double) -> Int {
        Int(MathUtils.interpolateCurve(overnightPeeCurve, x: ageInWeeks).rounded())
    }

    public static func getBasePoopIntervalMinutes(ageInWeeks: Double) -> Int {
        Int(MathUtils.interpolateCurve(poopIntervalCurve, x: ageInWeeks).rounded())
    }

    public static func isWithinOvernightWindow(
        date: Date,
        wakeTimeMinutes: Int = 420,
        bedTimeMinutes: Int = 1320
    ) -> Bool {
        let mod = MathUtils.getMinutesOfDay(date)
        if bedTimeMinutes > wakeTimeMinutes {
            return mod >= bedTimeMinutes || mod < wakeTimeMinutes
        }
        return mod >= bedTimeMinutes && mod < wakeTimeMinutes
    }

    public static func isPuppyCurrentlySleeping(sortedEvents: [PetEvent], now: Date) -> Bool {
        var latestNapStart: Date?
        var latestAwakeSignal: Date?

        for ev in sortedEvents where ev.timestamp <= now {
            if ev.type == .napStart {
                if latestNapStart == nil || ev.timestamp > latestNapStart! {
                    latestNapStart = ev.timestamp
                }
            } else if ev.type.breaksSleep {
                if latestAwakeSignal == nil || ev.timestamp > latestAwakeSignal! {
                    latestAwakeSignal = ev.timestamp
                }
            }
        }

        guard let napStart = latestNapStart else { return false }
        if let awake = latestAwakeSignal, awake >= napStart {
            return false
        }
        let elapsedMinutes = now.timeIntervalSince(napStart) / MathUtils.minuteSeconds
        return elapsedMinutes <= 720
    }

    public static func computeCalibratedMultiplier(
        events: [PetEvent],
        breed: BreedInfo,
        ageInWeeks: Double,
        wakeTimeMinutes: Int = 420,
        bedTimeMinutes: Int = 1320
    ) -> CalibrationResult {
        let peeEvents = events
            .filter { $0.type.isPee }
            .sorted { $0.timestamp < $1.timestamp }

        guard peeEvents.count >= 2 else {
            return CalibrationResult(
                calibratedMultiplier: 1.0,
                sampleCount: 0,
                confidencePercent: 58,
                averageObservedMinutes: nil
            )
        }

        let baseDay = Double(getBaseDaytimePeeMinutes(ageInWeeks: ageInWeeks)) * breed.bladderMultiplier
        let baseNight = Double(getBaseOvernightPeeMinutes(ageInWeeks: ageInWeeks)) * breed.bladderMultiplier

        var samples: [(observedMinutes: Double, ratio: Double)] = []
        for i in 1..<peeEvents.count {
            let prev = peeEvents[i - 1]
            let curr = peeEvents[i]
            let diffMinutes = curr.timestamp.timeIntervalSince(prev.timestamp) / MathUtils.minuteSeconds

            if diffMinutes < 8 || diffMinutes > max(720, baseNight * 1.8) {
                continue
            }

            let overnightSpan =
                isWithinOvernightWindow(date: prev.timestamp, wakeTimeMinutes: wakeTimeMinutes, bedTimeMinutes: bedTimeMinutes) ||
                isWithinOvernightWindow(date: curr.timestamp, wakeTimeMinutes: wakeTimeMinutes, bedTimeMinutes: bedTimeMinutes)
            let expected = overnightSpan ? baseNight : baseDay

            let isAccidentPee = curr.type == .peeIndoor || curr.type == .accident
            let effectiveObserved = isAccidentPee ? diffMinutes * 0.85 : diffMinutes

            let rawRatio = effectiveObserved / max(20, expected)
            let clampedRatio = MathUtils.clamp(rawRatio, min: 0.55, max: 1.55)
            samples.append((diffMinutes, clampedRatio))
        }

        let recentSamples = Array(samples.suffix(calibrationMaxSamples))
        guard !recentSamples.isEmpty else {
            return CalibrationResult(
                calibratedMultiplier: 1.0,
                sampleCount: 0,
                confidencePercent: 58,
                averageObservedMinutes: nil
            )
        }

        var ema = 1.0
        var totalObserved = 0.0
        for sample in recentSamples {
            ema = calibrationEmaAlpha * sample.ratio + (1.0 - calibrationEmaAlpha) * ema
            totalObserved += sample.observedMinutes
        }

        let weight = min(1.0, Double(recentSamples.count) / 4.0)
        let blended = 1.0 + (ema - 1.0) * weight
        let calibratedMultiplier = MathUtils.roundTo(
            MathUtils.clamp(blended, min: calibrationMinMultiplier, max: calibrationMaxMultiplier),
            decimals: 2
        )

        let confidence = Int(
            MathUtils.clamp(
                58.0 + (Double(recentSamples.count) / Double(calibrationMaxSamples)) * 38.0,
                min: 58.0,
                max: 96.0
            ).rounded()
        )

        return CalibrationResult(
            calibratedMultiplier: calibratedMultiplier,
            sampleCount: recentSamples.count,
            confidencePercent: confidence,
            averageObservedMinutes: MathUtils.roundTo(totalObserved / Double(recentSamples.count), decimals: 1)
        )
    }

    private static func postWaterWindowMinutes(breed: BreedInfo, ageInWeeks: Double) -> Double {
        if breed.sizeClass == .toy || ageInWeeks <= 12 { return 15 }
        if breed.sizeClass == .small || ageInWeeks <= 16 { return 16 }
        if breed.sizeClass == .medium { return 18 }
        return 20
    }

    private static func postMealPoopWindowMinutes(ageInWeeks: Double) -> Double {
        if ageInWeeks <= 14 { return 15 }
        if ageInWeeks <= 26 { return 20 }
        return 25
    }

    private static func postMealPeeWindowMinutes(breed: BreedInfo, ageInWeeks: Double) -> Double {
        if breed.sizeClass == .toy || ageInWeeks <= 14 { return 18 }
        if breed.sizeClass == .small || ageInWeeks <= 24 { return 20 }
        return 25
    }

    public static func predictPottyWindow(
        profile: PetProfile,
        events: [PetEvent],
        now: Date = Date()
    ) -> PottyPrediction {
        let pastEvents = events
            .filter { $0.timestamp <= now }
            .sorted { $0.timestamp < $1.timestamp }

        let isOvernight = isWithinOvernightWindow(date: now, wakeTimeMinutes: profile.wakeTimeMinutes, bedTimeMinutes: profile.bedTimeMinutes)
        let isSleeping = isPuppyCurrentlySleeping(sortedEvents: pastEvents, now: now)

        if profile.species == .cat {
            return predictCatLitterState(
                profile: profile,
                pastEvents: pastEvents,
                isOvernight: isOvernight,
                isSleeping: isSleeping,
                now: now
            )
        }

        let breed = BreedsDatabase.breed(for: profile.breedId)
        let ageInWeeks = profile.ageInWeeks(now: now)
        let wakeTime = profile.wakeTimeMinutes
        let bedTime = profile.bedTimeMinutes

        let calibration = computeCalibratedMultiplier(
            events: pastEvents,
            breed: breed,
            ageInWeeks: ageInWeeks,
            wakeTimeMinutes: wakeTime,
            bedTimeMinutes: bedTime
        )

        let rawBaseMinutes = (isOvernight || isSleeping)
            ? getBaseOvernightPeeMinutes(ageInWeeks: ageInWeeks)
            : getBaseDaytimePeeMinutes(ageInWeeks: ageInWeeks)

        let baselineInterval = Int((Double(rawBaseMinutes) * breed.bladderMultiplier).rounded())
        let effectiveInterval = max(25, Int((Double(baselineInterval) * calibration.calibratedMultiplier).rounded()))

        let lastPeeEvent = pastEvents.last(where: { $0.type.isPee })
        let lastPoopEvent = pastEvents.last(where: { $0.type.isPoop })

        let lastPeeAt = lastPeeEvent?.timestamp ?? now
        let lastPoopAt = lastPoopEvent?.timestamp ?? now

        var nextPeeAt = lastPeeAt.addingTimeInterval(Double(effectiveInterval) * MathUtils.minuteSeconds)
        var activeTrigger: TriggerReason = lastPeeEvent != nil ? .baselineTimer : .none
        var triggerAgeMinutes: Int?

        if !isSleeping {
            struct TriggerCandidate {
                let targetAt: Date
                let reason: TriggerReason
                let eventAt: Date
            }
            var candidates: [TriggerCandidate] = []

            var latestNapEnd: PetEvent?
            var latestWater: PetEvent?
            var latestMeal: PetEvent?
            var latestPlayEnd: PetEvent?

            for ev in pastEvents.reversed() {
                if let lastPee = lastPeeEvent, ev.timestamp <= lastPee.timestamp { break }
                if latestNapEnd == nil && ev.type == .napEnd { latestNapEnd = ev }
                if latestWater == nil && ev.type == .water { latestWater = ev }
                if latestMeal == nil && ev.type == .meal { latestMeal = ev }
                if latestPlayEnd == nil && (ev.type == .playEnd || ev.type == .playSession) { latestPlayEnd = ev }
            }

            if let napEnd = latestNapEnd, now.timeIntervalSince(napEnd.timestamp) <= 45 * MathUtils.minuteSeconds {
                candidates.append(TriggerCandidate(
                    targetAt: napEnd.timestamp.addingTimeInterval(5 * MathUtils.minuteSeconds),
                    reason: .wokeFromNap,
                    eventAt: napEnd.timestamp
                ))
            }
            if let playEnd = latestPlayEnd, now.timeIntervalSince(playEnd.timestamp) <= 45 * MathUtils.minuteSeconds {
                candidates.append(TriggerCandidate(
                    targetAt: playEnd.timestamp.addingTimeInterval(10 * MathUtils.minuteSeconds),
                    reason: .finishedPlay,
                    eventAt: playEnd.timestamp
                ))
            }
            if let water = latestWater, now.timeIntervalSince(water.timestamp) <= 60 * MathUtils.minuteSeconds {
                let mins = postWaterWindowMinutes(breed: breed, ageInWeeks: ageInWeeks)
                candidates.append(TriggerCandidate(
                    targetAt: water.timestamp.addingTimeInterval(mins * MathUtils.minuteSeconds),
                    reason: .drankWater,
                    eventAt: water.timestamp
                ))
            }
            if let meal = latestMeal, now.timeIntervalSince(meal.timestamp) <= 75 * MathUtils.minuteSeconds {
                let mins = postMealPeeWindowMinutes(breed: breed, ageInWeeks: ageInWeeks)
                candidates.append(TriggerCandidate(
                    targetAt: meal.timestamp.addingTimeInterval(mins * MathUtils.minuteSeconds),
                    reason: .ateMeal,
                    eventAt: meal.timestamp
                ))
            }

            for candidate in candidates where candidate.targetAt < nextPeeAt {
                nextPeeAt = candidate.targetAt
                activeTrigger = candidate.reason
                triggerAgeMinutes = max(0, Int((now.timeIntervalSince(candidate.eventAt) / MathUtils.minuteSeconds).rounded()))
            }
        }

        // Poop prediction
        let basePoopInterval = Int(
            (Double(getBasePoopIntervalMinutes(ageInWeeks: ageInWeeks)) * MathUtils.clamp(breed.bladderMultiplier, min: 0.85, max: 1.15)).rounded()
        )
        var nextPoopAt = lastPoopAt.addingTimeInterval(Double(basePoopInterval) * MathUtils.minuteSeconds)

        if !isSleeping {
            var latestMealAfterPoop: PetEvent?
            var latestWakeAfterPoop: PetEvent?
            for ev in pastEvents.reversed() {
                if let lastPoop = lastPoopEvent, ev.timestamp <= lastPoop.timestamp { break }
                if latestMealAfterPoop == nil && ev.type == .meal { latestMealAfterPoop = ev }
                if latestWakeAfterPoop == nil && ev.type == .napEnd { latestWakeAfterPoop = ev }
            }

            if let meal = latestMealAfterPoop, now.timeIntervalSince(meal.timestamp) <= 90 * MathUtils.minuteSeconds {
                let target = meal.timestamp.addingTimeInterval(postMealPoopWindowMinutes(ageInWeeks: ageInWeeks) * MathUtils.minuteSeconds)
                if target < nextPoopAt { nextPoopAt = target }
            }
            if let wake = latestWakeAfterPoop, now.timeIntervalSince(wake.timestamp) <= 45 * MathUtils.minuteSeconds {
                let target = wake.timestamp.addingTimeInterval(15 * MathUtils.minuteSeconds)
                if target < nextPoopAt { nextPoopAt = target }
            }
        }

        let secondsUntilPee = Int(nextPeeAt.timeIntervalSince(now).rounded())
        let minutesUntilPee = Int((nextPeeAt.timeIntervalSince(now) / MathUtils.minuteSeconds).rounded())
        let minutesUntilPoop = Int((nextPoopAt.timeIntervalSince(now) / MathUtils.minuteSeconds).rounded())

        let elapsedSinceAnchor = max(0, now.timeIntervalSince(lastPeeAt) / MathUtils.minuteSeconds)
        let totalSpan = max(5, nextPeeAt.timeIntervalSince(lastPeeAt) / MathUtils.minuteSeconds)
        let progress = MathUtils.clamp(elapsedSinceAnchor / totalSpan, min: 0, max: 1.4)

        var state: PottyState
        var riskPercent: Int

        if minutesUntilPee <= 0 {
            state = .codeRed
            let overduePenalty = min(8.0, Double(abs(minutesUntilPee)) * 0.8)
            riskPercent = Int(MathUtils.clamp(92.0 + overduePenalty, min: 92.0, max: 100.0).rounded())
            if activeTrigger == .baselineTimer || activeTrigger == .none {
                activeTrigger = .overdue
            }
        } else if activeTrigger == .wokeFromNap && minutesUntilPee <= 5 {
            state = .golden
            riskPercent = Int(MathUtils.clamp(82.0 + Double(5 - minutesUntilPee) * 2.0, min: 82.0, max: 91.0).rounded())
        } else if minutesUntilPee <= 10 || progress >= 0.85 {
            state = .golden
            let ratio = MathUtils.clamp(1.0 - Double(minutesUntilPee) / 10.0, min: 0, max: 1)
            riskPercent = Int(MathUtils.clamp(75.0 + ratio * 16.0, min: 75.0, max: 91.0).rounded())
        } else if minutesUntilPee <= 25 || progress >= 0.62 {
            state = .warmup
            let timeSignal = MathUtils.clamp(Double(25 - minutesUntilPee) / 15.0, min: 0, max: 1)
            let progSignal = MathUtils.clamp((progress - 0.62) / 0.23, min: 0, max: 1)
            riskPercent = Int(MathUtils.clamp(42.0 + max(timeSignal, progSignal) * 32.0, min: 42.0, max: 74.0).rounded())
        } else {
            state = .calm
            riskPercent = Int(MathUtils.clamp(8.0 + progress * 52.0, min: 5.0, max: 41.0).rounded())
        }

        if isSleeping && minutesUntilPee > 15 {
            state = .calm
            riskPercent = min(riskPercent, 30)
        }

        let triggerBoost: Int
        switch activeTrigger {
        case .wokeFromNap, .drankWater, .ateMeal, .finishedPlay:
            triggerBoost = 6
        default:
            triggerBoost = 0
        }
        let confidencePercent = min(98, calibration.confidencePercent + triggerBoost)

        return PottyPrediction(
            nextPeeAt: nextPeeAt,
            minutesUntilPee: minutesUntilPee,
            secondsUntilPee: secondsUntilPee,
            nextPoopAt: nextPoopAt,
            minutesUntilPoop: minutesUntilPoop,
            baselineIntervalMinutes: baselineInterval,
            effectiveIntervalMinutes: effectiveInterval,
            riskPercent: riskPercent,
            state: state,
            activeTriggerReason: activeTrigger,
            triggerAgeMinutes: triggerAgeMinutes,
            confidencePercent: confidencePercent,
            calibratedMultiplier: calibration.calibratedMultiplier,
            calibrationSampleCount: calibration.sampleCount,
            isOvernightWindow: isOvernight,
            isSleeping: isSleeping,
            hoursSinceLitterClean: nil,
            litterVisitsToday: 0
        )
    }

    // MARK: - Feline Litter Box Rhythm & Freshness Model

    private static func predictCatLitterState(
        profile: PetProfile,
        pastEvents: [PetEvent],
        isOvernight: Bool,
        isSleeping: Bool,
        now: Date
    ) -> PottyPrediction {
        let startOfDay = Calendar.current.startOfDay(for: now)
        let litterVisitsToday = pastEvents.filter {
            $0.timestamp >= startOfDay && ($0.type.isPee || $0.type.isPoop)
        }.count

        let lastLitterClean = pastEvents.last(where: { $0.type == .litterClean })
        let hoursSinceClean: Double
        if let cleanAt = lastLitterClean?.timestamp {
            hoursSinceClean = max(0, MathUtils.roundTo(now.timeIntervalSince(cleanAt) / MathUtils.hourSeconds, decimals: 1))
        } else {
            hoursSinceClean = 14.0
        }

        // Recommended daily scoop every 24h (faster if 1 box & multiple visits)
        let cleanCadenceHours = profile.litterBoxCount >= 2 ? 24.0 : 20.0
        let cleanAnchor = lastLitterClean?.timestamp ?? now.addingTimeInterval(-14 * MathUtils.hourSeconds)
        let nextCleanAt = cleanAnchor.addingTimeInterval(cleanCadenceHours * MathUtils.hourSeconds)

        let lastPoop = pastEvents.last(where: { $0.type.isPoop })?.timestamp ?? now
        let nextPoopAt = lastPoop.addingTimeInterval(12 * MathUtils.hourSeconds)

        let secondsUntilNext = Int(nextCleanAt.timeIntervalSince(now).rounded())
        let minutesUntilNext = Int((nextCleanAt.timeIntervalSince(now) / MathUtils.minuteSeconds).rounded())
        let minutesUntilPoop = Int((nextPoopAt.timeIntervalSince(now) / MathUtils.minuteSeconds).rounded())

        let state: PottyState
        let riskPercent: Int
        let trigger: TriggerReason

        if hoursSinceClean >= 30 {
            state = .codeRed
            riskPercent = 92
            trigger = .litterDue
        } else if hoursSinceClean >= cleanCadenceHours {
            state = .golden
            riskPercent = 76
            trigger = .litterDue
        } else if hoursSinceClean >= cleanCadenceHours * 0.72 {
            state = .warmup
            riskPercent = 48
            trigger = .litterDue
        } else {
            state = .calm
            riskPercent = Int(MathUtils.clamp((hoursSinceClean / cleanCadenceHours) * 35.0, min: 5.0, max: 35.0).rounded())
            trigger = .litterFresh
        }

        return PottyPrediction(
            nextPeeAt: nextCleanAt,
            minutesUntilPee: minutesUntilNext,
            secondsUntilPee: secondsUntilNext,
            nextPoopAt: nextPoopAt,
            minutesUntilPoop: minutesUntilPoop,
            baselineIntervalMinutes: Int(cleanCadenceHours * 60),
            effectiveIntervalMinutes: Int(cleanCadenceHours * 60),
            riskPercent: riskPercent,
            state: state,
            activeTriggerReason: trigger,
            triggerAgeMinutes: Int((hoursSinceClean * 60).rounded()),
            confidencePercent: 92,
            calibratedMultiplier: 1.0,
            calibrationSampleCount: max(1, litterVisitsToday),
            isOvernightWindow: isOvernight,
            isSleeping: isSleeping,
            hoursSinceLitterClean: hoursSinceClean,
            litterVisitsToday: litterVisitsToday
        )
    }
}
