import Foundation

// MARK: - Landshark™ (Dog) & Zoomies / Catnap (Cat) Sleep Balance Engine

public enum NapEngine {
    private static let dogMaxWakeWindowCurve: [(Double, Double)] = [
        (6, 40), (8, 45), (10, 55), (12, 60), (16, 75),
        (20, 95), (26, 130), (36, 180), (52, 270), (78, 330)
    ]

    private static let dogSuggestedNapCurve: [(Double, Double)] = [
        (8, 120), (12, 120), (16, 120), (20, 105),
        (26, 90), (36, 75), (52, 60), (78, 45)
    ]

    private static let dogDailySleepHoursCurve: [(Double, Double)] = [
        (8, 19.5), (12, 18.5), (16, 17.5), (20, 16.5),
        (26, 15.0), (36, 14.0), (52, 13.5), (78, 13.0)
    ]

    // Feline polyphasic sleep curves (cats sleep 14-18h/day in multiple catnaps)
    private static let catMaxWakeWindowCurve: [(Double, Double)] = [
        (6, 45), (12, 65), (20, 95), (36, 135), (52, 165), (104, 180)
    ]

    private static let catSuggestedNapCurve: [(Double, Double)] = [
        (8, 95), (16, 85), (36, 75), (52, 65), (104, 60)
    ]

    private static let catDailySleepHoursCurve: [(Double, Double)] = [
        (8, 19.0), (16, 17.5), (36, 16.0), (52, 15.5), (364, 16.5)
    ]

    public static func maxWakeWindowMinutes(ageInWeeks: Double, breed: BreedInfo) -> Int {
        let curve = breed.species == .cat ? catMaxWakeWindowCurve : dogMaxWakeWindowCurve
        let base = MathUtils.interpolateCurve(curve, x: ageInWeeks)
        return max(35, Int((base * breed.wakeWindowMultiplier).rounded()))
    }

    public static func suggestedNapMinutes(ageInWeeks: Double, species: PetSpecies = .dog) -> Int {
        let curve = species == .cat ? catSuggestedNapCurve : dogSuggestedNapCurve
        return Int(MathUtils.interpolateCurve(curve, x: ageInWeeks).rounded())
    }

    public static func dailySleepTargetHours(ageInWeeks: Double, species: PetSpecies = .dog) -> Double {
        let curve = species == .cat ? catDailySleepHoursCurve : dogDailySleepHoursCurve
        return MathUtils.roundTo(MathUtils.interpolateCurve(curve, x: ageInWeeks), decimals: 1)
    }

    public static func predictNapAndLandshark(
        profile: PetProfile,
        events: [PetEvent],
        now: Date = Date()
    ) -> NapPrediction {
        let breed = BreedsDatabase.breed(for: profile.breedId)
        let ageInWeeks = profile.ageInWeeks(now: now)

        let maxWake = maxWakeWindowMinutes(ageInWeeks: ageInWeeks, breed: breed)
        let suggestedNap = suggestedNapMinutes(ageInWeeks: ageInWeeks, species: profile.species)
        let dailyTarget = dailySleepTargetHours(ageInWeeks: ageInWeeks, species: profile.species)

        let pastEvents = events
            .filter { $0.timestamp <= now }
            .sorted { $0.timestamp < $1.timestamp }

        let isSleeping = PottyEngine.isPuppyCurrentlySleeping(sortedEvents: pastEvents, now: now)

        if isSleeping {
            let latestNapStart = pastEvents.last(where: { $0.type == .napStart })?.timestamp ?? now
            let sleepMinutes = max(0, Int((now.timeIntervalSince(latestNapStart) / MathUtils.minuteSeconds).rounded()))
            let suggestedWakeAt = latestNapStart.addingTimeInterval(Double(suggestedNap) * MathUtils.minuteSeconds)

            return NapPrediction(
                awakeMinutes: 0,
                sleepMinutes: sleepMinutes,
                maxWakeWindowMinutes: maxWake,
                minutesUntilNap: suggestedNap,
                wakeRatio: 0,
                landsharkLevel: .angel,
                suggestedNapMinutes: suggestedNap,
                suggestedWakeAt: suggestedWakeAt,
                nextNapAt: nil,
                isSleeping: true,
                dailySleepTargetHours: dailyTarget
            )
        }

        var wokeAt = pastEvents.last(where: { $0.type == .napEnd })?.timestamp
        if wokeAt == nil && !pastEvents.isEmpty {
            let sixHoursAgo = now.addingTimeInterval(-360 * MathUtils.minuteSeconds)
            wokeAt = pastEvents.first(where: { $0.timestamp >= sixHoursAgo })?.timestamp
        }

        let awakeMinutes: Int
        if let wokeAt {
            awakeMinutes = max(0, Int((now.timeIntervalSince(wokeAt) / MathUtils.minuteSeconds).rounded()))
        } else {
            awakeMinutes = 0
        }

        let wakeRatio = MathUtils.roundTo(Double(awakeMinutes) / Double(max(1, maxWake)), decimals: 2)
        let minutesUntilNap = maxWake - awakeMinutes
        let nextNapAt = now.addingTimeInterval(Double(minutesUntilNap) * MathUtils.minuteSeconds)

        let level: LandsharkLevel
        if wakeRatio < 0.6 {
            level = .angel
        } else if wakeRatio < 0.85 {
            level = .wiggly
        } else if wakeRatio < 1.05 {
            level = .nippy
        } else {
            level = .fullLandshark
        }

        return NapPrediction(
            awakeMinutes: awakeMinutes,
            sleepMinutes: 0,
            maxWakeWindowMinutes: maxWake,
            minutesUntilNap: minutesUntilNap,
            wakeRatio: MathUtils.clamp(wakeRatio, min: 0, max: 3),
            landsharkLevel: level,
            suggestedNapMinutes: suggestedNap,
            suggestedWakeAt: nil,
            nextNapAt: nextNapAt,
            isSleeping: false,
            dailySleepTargetHours: dailyTarget
        )
    }
}
