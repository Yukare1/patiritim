import Foundation

// MARK: - Core Enums & Models (100% On-Device Deterministic Dog & Cat Companion Domain)

public enum AppLocale: String, Codable, CaseIterable, Sendable {
    case en
    case tr

    public var displayName: String {
        switch self {
        case .en: return "English (PawPulse)"
        case .tr: return "Türkçe (PatiRitim)"
        }
    }

    public var shortLabel: String {
        switch self {
        case .en: return "EN"
        case .tr: return "TR"
        }
    }

    public var brandName: String {
        switch self {
        case .en: return "PawPulse"
        case .tr: return "PatiRitim"
        }
    }
}

public extension PetSpecies {
    func displayName(locale: AppLocale) -> String {
        label(isTurkish: locale == .tr)
    }

    func activityTitle(locale: AppLocale) -> String {
        switch self {
        case .dog: return locale == .tr ? "Yürüyüş" : "Walks"
        case .cat: return locale == .tr ? "Oyun & Av" : "Play"
        }
    }

    func pottyOrLitterTitle(locale: AppLocale) -> String {
        switch self {
        case .dog: return locale == .tr ? "Tuvalet" : "Potty"
        case .cat: return locale == .tr ? "Kum Kabı" : "Litter"
        }
    }
}

public enum SizeClass: String, Codable, CaseIterable, Sendable {
    case toy
    case small
    case medium
    case large
    case giant

    public var adultAgeWeeks: Int {
        switch self {
        case .toy: return 40
        case .small: return 46
        case .medium: return 52
        case .large: return 64
        case .giant: return 78
        }
    }
}

public enum PottyDifficulty: String, Codable, Sendable {
    case easy
    case moderate
    case challenging
}

public enum ActivityLevel: String, Codable, CaseIterable, Sendable {
    case low
    case moderate
    case high

    public func label(locale: AppLocale) -> String {
        switch self {
        case .low: return locale == .tr ? "Sakin" : "Calm"
        case .moderate: return locale == .tr ? "Dengeli" : "Moderate"
        case .high: return locale == .tr ? "Enerjik" : "High Energy"
        }
    }
}

public enum BitingSeverity: String, Codable, CaseIterable, Sendable {
    case low
    case medium
    case high
}

public struct GrowthPoint: Codable, Hashable, Identifiable, Sendable {
    public var id: Int { week }
    public let week: Int
    public let minKg: Double
    public let maxKg: Double

    public init(week: Int, minKg: Double, maxKg: Double) {
        self.week = week
        self.minKg = minKg
        self.maxKg = maxKg
    }
}

public struct BreedInfo: Codable, Hashable, Identifiable, Sendable {
    public let id: String
    public let species: PetSpecies
    public let nameEN: String
    public let nameTR: String
    public let aliases: [String]
    public let sizeClass: SizeClass
    public let bladderMultiplier: Double
    public let wakeWindowMultiplier: Double
    public let adultMinKg: Double
    public let adultMaxKg: Double
    public let adultAgeWeeks: Int
    public let growthCurveByWeek: [GrowthPoint]
    public let pottyDifficulty: PottyDifficulty
    public let activityLevel: ActivityLevel
    public let dailyExerciseMinutes: Int
    public let dailyWalkKm: Double
    public let dailyPlaySessions: Int
    public let energyMultiplier: Double
    public let coatCareTraitEN: String
    public let coatCareTraitTR: String
    public let breedTipEN: String
    public let breedTipTR: String

    public func displayName(locale: AppLocale) -> String {
        locale == .tr ? nameTR : nameEN
    }

    public func tip(locale: AppLocale) -> String {
        locale == .tr ? breedTipTR : breedTipEN
    }

    public func coatCareTrait(locale: AppLocale) -> String {
        locale == .tr ? coatCareTraitTR : coatCareTraitEN
    }
}

// MARK: - Nutrition & Feeding Domain

public enum FoodType: String, Codable, CaseIterable, Hashable, Sendable {
    case kibble
    case wetFood = "wet_food"
    case raw
    case homeCooked = "home_cooked"
    case treat

    public var defaultKcalPer100g: Int {
        switch self {
        case .kibble: return 370
        case .wetFood: return 92
        case .raw: return 155
        case .homeCooked: return 140
        case .treat: return 310
        }
    }

    /// Fraction of weight that contributes to hydration (e.g. wet food ~76% water).
    public var moistureFraction: Double {
        switch self {
        case .kibble: return 0.08
        case .wetFood: return 0.76
        case .raw: return 0.68
        case .homeCooked: return 0.65
        case .treat: return 0.10
        }
    }

    public var emoji: String {
        switch self {
        case .kibble: return "🥣"
        case .wetFood: return "🥫"
        case .raw: return "🥩"
        case .homeCooked: return "🍲"
        case .treat: return "🦴"
        }
    }

    public var symbolName: String {
        switch self {
        case .kibble: return "bowl.fill"
        case .wetFood: return "takeoutbag.and.cup.and.straw.fill"
        case .raw: return "flame.fill"
        case .homeCooked: return "frying.pan.fill"
        case .treat: return "star.fill"
        }
    }

    public func displayName(locale: AppLocale) -> String {
        switch self {
        case .kibble: return locale == .tr ? "Kuru Mama" : "Dry Kibble"
        case .wetFood: return locale == .tr ? "Yaş Mama" : "Wet Food"
        case .raw: return locale == .tr ? "Çiğ (BARF)" : "Raw Diet"
        case .homeCooked: return locale == .tr ? "Ev Yapımı" : "Home-Cooked"
        case .treat: return locale == .tr ? "Ödül Maması" : "Treat"
        }
    }
}

public enum MealSlot: String, Codable, CaseIterable, Hashable, Sendable {
    case breakfast
    case lunch
    case dinner
    case snack

    public var emoji: String {
        switch self {
        case .breakfast: return "🌅"
        case .lunch: return "☀️"
        case .dinner: return "🌙"
        case .snack: return "✨"
        }
    }

    public func displayName(locale: AppLocale) -> String {
        switch self {
        case .breakfast: return locale == .tr ? "Sabah Öğünü" : "Breakfast"
        case .lunch: return locale == .tr ? "Öğle Öğünü" : "Lunch"
        case .dinner: return locale == .tr ? "Akşam Öğünü" : "Dinner"
        case .snack: return locale == .tr ? "Ara Öğün" : "Snack"
        }
    }
}

// MARK: - Rich Companion Event Types (Dog & Cat)

public enum PetEventType: String, Codable, CaseIterable, Sendable {
    case peeOutdoor = "pee_outdoor"
    case peeIndoor = "pee_indoor"
    case poopOutdoor = "poop_outdoor"
    case poopIndoor = "poop_indoor"
    case poopSoft = "poop_soft"
    case water = "water"
    case meal = "meal"
    case treat = "treat"
    case napStart = "nap_start"
    case napEnd = "nap_end"
    case playStart = "play_start"
    case playEnd = "play_end"
    case playSession = "play_session"
    case walk = "walk"
    case walkStart = "walk_start"
    case walkEnd = "walk_end"
    case litterClean = "litter_clean"
    case grooming = "grooming"
    case medication = "medication"
    case accident = "accident"

    public var isPee: Bool {
        self == .peeOutdoor || self == .peeIndoor || self == .accident
    }

    public var isPoop: Bool {
        self == .poopOutdoor || self == .poopIndoor || self == .poopSoft
    }

    public var isOutdoorSuccess: Bool {
        self == .peeOutdoor || self == .poopOutdoor
    }

    public var isIndoorAccident: Bool {
        self == .peeIndoor || self == .poopIndoor || self == .accident
    }

    public var isWalkOrPlay: Bool {
        self == .walk || self == .walkEnd || self == .playSession || self == .playEnd
    }

    public var isLitterEvent: Bool {
        self == .litterClean || self == .peeOutdoor || self == .poopOutdoor
    }

    public var isNutritionEvent: Bool {
        self == .meal || self == .water || self == .treat
    }

    public var breaksSleep: Bool {
        self != .napStart && self != .litterClean
    }

    public var symbolName: String {
        switch self {
        case .peeOutdoor: return "drop.fill"
        case .peeIndoor: return "exclamationmark.triangle.fill"
        case .poopOutdoor: return "leaf.fill"
        case .poopIndoor: return "xmark.octagon.fill"
        case .poopSoft: return "waveform.path.ecg"
        case .water: return "drop.circle.fill"
        case .meal: return "fork.knife"
        case .treat: return "star.circle.fill"
        case .napStart: return "moon.zzz.fill"
        case .napEnd: return "sun.max.fill"
        case .playStart: return "tennisball.fill"
        case .playEnd: return "flag.checkered"
        case .playSession: return "sparkles"
        case .walk: return "figure.walk"
        case .walkStart: return "play.circle.fill"
        case .walkEnd: return "figure.walk.circle.fill"
        case .litterClean: return "wand.and.stars"
        case .grooming: return "comb.fill"
        case .medication: return "pills.fill"
        case .accident: return "sparkles"
        }
    }

    public var emoji: String {
        switch self {
        case .peeOutdoor: return "💧"
        case .peeIndoor: return "⚠️"
        case .poopOutdoor: return "💩"
        case .poopIndoor: return "🚨"
        case .poopSoft: return "🩺"
        case .water: return "🥤"
        case .meal: return "🍽️"
        case .treat: return "🦴"
        case .napStart: return "💤"
        case .napEnd: return "☀️"
        case .playStart: return "🎾"
        case .playEnd: return "🏁"
        case .playSession: return "🧶"
        case .walk: return "🦮"
        case .walkStart: return "🐾"
        case .walkEnd: return "🦮"
        case .litterClean: return "✨"
        case .grooming: return "🪮"
        case .medication: return "💊"
        case .accident: return "🧽"
        }
    }

    public func emoji(for species: PetSpecies) -> String {
        if species == .cat {
            switch self {
            case .treat: return "🐟"
            case .playStart, .playSession: return "🧶"
            case .walk, .walkEnd: return "🐈"
            default: return emoji
            }
        }
        return emoji
    }
}

public typealias PuppyEventType = PetEventType

public struct PetEvent: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var puppyId: String
    public var type: PetEventType
    public var timestamp: Date
    public var notes: String?
    public var actorName: String
    public var durationMinutes: Int?

    // Rich companion metadata (optional for full backward compatibility)
    public var distanceKm: Double?
    public var steps: Int?
    public var playBursts: Int?
    public var foodType: FoodType?
    public var mealSlot: MealSlot?
    public var grams: Int?
    public var kcal: Int?
    public var waterMl: Int?

    public var petId: String {
        get { puppyId }
        set { puppyId = newValue }
    }

    public init(
        id: String = UUID().uuidString,
        puppyId: String,
        type: PetEventType,
        timestamp: Date = Date(),
        notes: String? = nil,
        actorName: String = "You",
        durationMinutes: Int? = nil,
        distanceKm: Double? = nil,
        steps: Int? = nil,
        playBursts: Int? = nil,
        foodType: FoodType? = nil,
        mealSlot: MealSlot? = nil,
        grams: Int? = nil,
        kcal: Int? = nil,
        waterMl: Int? = nil
    ) {
        self.id = id
        self.puppyId = puppyId
        self.type = type
        self.timestamp = timestamp
        self.notes = notes
        self.actorName = actorName
        self.durationMinutes = durationMinutes
        self.distanceKm = distanceKm
        self.steps = steps
        self.playBursts = playBursts
        self.foodType = foodType
        self.mealSlot = mealSlot
        self.grams = grams
        self.kcal = kcal
        self.waterMl = waterMl
    }
}

public typealias PuppyEvent = PetEvent

// MARK: - Pet Profile (Dog & Cat, Multi-Pet Ready)

public struct PetProfile: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var species: PetSpecies
    public var name: String
    public var breedId: String
    public var birthDateIso: String
    public var currentWeightKg: Double
    public var neutered: Bool
    public var activityLevel: ActivityLevel
    public var wakeTimeMinutes: Int
    public var bedTimeMinutes: Int
    public var avatarEmoji: String
    public var avatarAccentHex: String
    public var photoSymbol: String
    public var microchipId: String
    public var vetName: String
    public var vetPhone: String
    public var allergies: String
    public var foodBrand: String
    public var kcalPer100g: Int
    public var breederCode: String

    // Companion Daily Goals
    public var dailyWalkGoalMinutes: Int
    public var dailyWalkGoalKm: Double
    public var dailyPlaySessionsGoal: Int
    public var dailyWaterGoalMl: Int
    public var dailyMealCount: Int
    public var litterBoxCount: Int

    public init(
        id: String = "pet-main",
        species: PetSpecies = .dog,
        name: String = "Milo",
        breedId: String = "golden_retriever",
        birthDateIso: String = MathUtils.addDaysToIso(MathUtils.toIsoDate(Date()), days: -180),
        currentWeightKg: Double = 14.5,
        neutered: Bool = false,
        activityLevel: ActivityLevel = .high,
        wakeTimeMinutes: Int = 420,
        bedTimeMinutes: Int = 1320,
        avatarEmoji: String? = nil,
        avatarAccentHex: String = "#E05A3F",
        photoSymbol: String? = nil,
        microchipId: String = "",
        vetName: String = "",
        vetPhone: String = "",
        allergies: String = "",
        foodBrand: String? = nil,
        kcalPer100g: Int = 370,
        breederCode: String = "",
        dailyWalkGoalMinutes: Int? = nil,
        dailyWalkGoalKm: Double? = nil,
        dailyPlaySessionsGoal: Int? = nil,
        dailyWaterGoalMl: Int? = nil,
        dailyMealCount: Int? = nil,
        litterBoxCount: Int = 1
    ) {
        self.id = id
        self.species = species
        self.name = name
        self.breedId = breedId
        self.birthDateIso = birthDateIso
        self.currentWeightKg = currentWeightKg
        self.neutered = neutered
        self.activityLevel = activityLevel
        self.wakeTimeMinutes = wakeTimeMinutes
        self.bedTimeMinutes = bedTimeMinutes
        self.avatarEmoji = avatarEmoji ?? species.defaultEmoji
        self.avatarAccentHex = avatarAccentHex
        self.photoSymbol = photoSymbol ?? species.symbolName
        self.microchipId = microchipId
        self.vetName = vetName
        self.vetPhone = vetPhone
        self.allergies = allergies
        self.foodBrand = foodBrand ?? (species == .cat ? "Indoor Adult Cat Formula" : "Balanced Dog Kibble")
        self.kcalPer100g = kcalPer100g
        self.breederCode = breederCode
        self.dailyWalkGoalMinutes = dailyWalkGoalMinutes ?? (species == .cat ? 30 : 45)
        self.dailyWalkGoalKm = dailyWalkGoalKm ?? (species == .cat ? 0.0 : 3.0)
        self.dailyPlaySessionsGoal = dailyPlaySessionsGoal ?? (species == .cat ? 3 : 2)
        let defaultWater = Int((max(1.0, currentWeightKg) * (species == .cat ? 50.0 : 55.0)).rounded())
        self.dailyWaterGoalMl = dailyWaterGoalMl ?? max(150, defaultWater)
        self.dailyMealCount = dailyMealCount ?? (species == .cat ? 3 : 2)
        self.litterBoxCount = max(1, litterBoxCount)
    }

    private enum CodingKeys: String, CodingKey {
        case id, species, name, breedId, birthDateIso, currentWeightKg
        case neutered, activityLevel, wakeTimeMinutes, bedTimeMinutes
        case avatarEmoji, avatarAccentHex, photoSymbol
        case microchipId, vetName, vetPhone, allergies, foodBrand, kcalPer100g, breederCode
        case dailyWalkGoalMinutes, dailyWalkGoalKm, dailyPlaySessionsGoal
        case dailyWaterGoalMl, dailyMealCount, litterBoxCount
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(String.self, forKey: .id)
        let decodedSpecies = try c.decodeIfPresent(PetSpecies.self, forKey: .species) ?? .dog
        species = decodedSpecies
        name = try c.decode(String.self, forKey: .name)
        breedId = try c.decode(String.self, forKey: .breedId)
        birthDateIso = try c.decode(String.self, forKey: .birthDateIso)
        currentWeightKg = try c.decode(Double.self, forKey: .currentWeightKg)
        neutered = try c.decodeIfPresent(Bool.self, forKey: .neutered) ?? false
        activityLevel = try c.decodeIfPresent(ActivityLevel.self, forKey: .activityLevel) ?? .moderate
        wakeTimeMinutes = try c.decodeIfPresent(Int.self, forKey: .wakeTimeMinutes) ?? 420
        bedTimeMinutes = try c.decodeIfPresent(Int.self, forKey: .bedTimeMinutes) ?? 1320
        avatarEmoji = try c.decodeIfPresent(String.self, forKey: .avatarEmoji) ?? decodedSpecies.defaultEmoji
        avatarAccentHex = try c.decodeIfPresent(String.self, forKey: .avatarAccentHex) ?? "#E05A3F"
        photoSymbol = try c.decodeIfPresent(String.self, forKey: .photoSymbol) ?? decodedSpecies.symbolName
        microchipId = try c.decodeIfPresent(String.self, forKey: .microchipId) ?? ""
        vetName = try c.decodeIfPresent(String.self, forKey: .vetName) ?? ""
        vetPhone = try c.decodeIfPresent(String.self, forKey: .vetPhone) ?? ""
        allergies = try c.decodeIfPresent(String.self, forKey: .allergies) ?? ""
        foodBrand = try c.decodeIfPresent(String.self, forKey: .foodBrand) ?? ""
        kcalPer100g = try c.decodeIfPresent(Int.self, forKey: .kcalPer100g) ?? 370
        breederCode = try c.decodeIfPresent(String.self, forKey: .breederCode) ?? ""
        dailyWalkGoalMinutes = try c.decodeIfPresent(Int.self, forKey: .dailyWalkGoalMinutes) ?? (decodedSpecies == .cat ? 30 : 45)
        dailyWalkGoalKm = try c.decodeIfPresent(Double.self, forKey: .dailyWalkGoalKm) ?? (decodedSpecies == .cat ? 0.0 : 3.0)
        dailyPlaySessionsGoal = try c.decodeIfPresent(Int.self, forKey: .dailyPlaySessionsGoal) ?? (decodedSpecies == .cat ? 3 : 2)
        let fallbackWater = max(150, Int((max(1.0, currentWeightKg) * (decodedSpecies == .cat ? 50.0 : 55.0)).rounded()))
        dailyWaterGoalMl = try c.decodeIfPresent(Int.self, forKey: .dailyWaterGoalMl) ?? fallbackWater
        dailyMealCount = try c.decodeIfPresent(Int.self, forKey: .dailyMealCount) ?? (decodedSpecies == .cat ? 3 : 2)
        litterBoxCount = try c.decodeIfPresent(Int.self, forKey: .litterBoxCount) ?? 1
    }

    public func ageInWeeks(now: Date = Date()) -> Double {
        MathUtils.getAgeInWeeks(birthDateIso: birthDateIso, now: now)
    }

    public func ageDisplay(locale: AppLocale, now: Date = Date()) -> String {
        let weeks = ageInWeeks(now: now)
        if weeks < 24 {
            let w = Int(weeks.rounded())
            return locale == .tr ? "\(w) hf" : "\(w)w"
        } else if weeks < 104 {
            let months = Int((weeks / 4.345).rounded())
            return locale == .tr ? "\(months) ay" : "\(months)mo"
        } else {
            let years = MathUtils.roundTo(weeks / 52.0, decimals: 1)
            let formatted = years.truncatingRemainder(dividingBy: 1) == 0 ? "\(Int(years))" : String(format: "%.1f", years)
            return locale == .tr ? "\(formatted) yaş" : "\(formatted)y"
        }
    }
}

public typealias PuppyProfile = PetProfile

// MARK: - Smart Reminder Preferences

public struct ReminderPreferences: Codable, Hashable, Sendable {
    public var notificationsEnabled: Bool
    public var walkRemindersEnabled: Bool
    public var walkReminderTimesMinutes: [Int]
    public var mealRemindersEnabled: Bool
    public var mealReminderTimesMinutes: [Int]
    public var hydrationRemindersEnabled: Bool
    public var hydrationCadenceHours: Int
    public var pottyOrLitterRemindersEnabled: Bool
    public var napRemindersEnabled: Bool
    public var vaccineRemindersEnabled: Bool
    public var quietHoursStartMinutes: Int
    public var quietHoursEndMinutes: Int

    public init(
        notificationsEnabled: Bool = true,
        walkRemindersEnabled: Bool = true,
        walkReminderTimesMinutes: [Int] = [480, 780, 1080],
        mealRemindersEnabled: Bool = true,
        mealReminderTimesMinutes: [Int] = [465, 1095],
        hydrationRemindersEnabled: Bool = true,
        hydrationCadenceHours: Int = 3,
        pottyOrLitterRemindersEnabled: Bool = true,
        napRemindersEnabled: Bool = true,
        vaccineRemindersEnabled: Bool = true,
        quietHoursStartMinutes: Int = 1350,
        quietHoursEndMinutes: Int = 420
    ) {
        self.notificationsEnabled = notificationsEnabled
        self.walkRemindersEnabled = walkRemindersEnabled
        self.walkReminderTimesMinutes = walkReminderTimesMinutes
        self.mealRemindersEnabled = mealRemindersEnabled
        self.mealReminderTimesMinutes = mealReminderTimesMinutes
        self.hydrationRemindersEnabled = hydrationRemindersEnabled
        self.hydrationCadenceHours = max(2, min(6, hydrationCadenceHours))
        self.pottyOrLitterRemindersEnabled = pottyOrLitterRemindersEnabled
        self.napRemindersEnabled = napRemindersEnabled
        self.vaccineRemindersEnabled = vaccineRemindersEnabled
        self.quietHoursStartMinutes = quietHoursStartMinutes
        self.quietHoursEndMinutes = quietHoursEndMinutes
    }
}

// MARK: - RPG Companion Stats, Mood & Coach Models

public struct CompanionStatItem: Identifiable, Hashable, Sendable {
    public var id: String { kind.rawValue }
    public let kind: WatchStatKind
    public let titleEN: String
    public let titleTR: String
    public let shortTitleEN: String
    public let shortTitleTR: String
    public let score: Int
    public let detailEN: String
    public let detailTR: String
    public let symbolName: String
    public let accentHex: String
    public let statusTagEN: String
    public let statusTagTR: String

    public func title(locale: AppLocale) -> String { locale == .tr ? titleTR : titleEN }
    public func shortTitle(locale: AppLocale) -> String { locale == .tr ? shortTitleTR : shortTitleEN }
    public func detail(locale: AppLocale) -> String { locale == .tr ? detailTR : detailEN }
    public func statusTag(locale: AppLocale) -> String { locale == .tr ? statusTagTR : statusTagEN }
}

public enum CompanionMood: String, Codable, Sendable {
    case thriving
    case happy
    case playful
    case hungry
    case thirsty
    case needsBreak = "needs_break"
    case sleepy
    case restless

    public func emoji(for species: PetSpecies) -> String {
        switch self {
        case .thriving: return species == .cat ? "😸" : "✨"
        case .happy: return species == .cat ? "😺" : "😊"
        case .playful: return species == .cat ? "🧶" : "🎾"
        case .hungry: return "🍽️"
        case .thirsty: return "💧"
        case .needsBreak: return species == .cat ? "✨" : "🚨"
        case .sleepy: return "💤"
        case .restless: return species == .cat ? "⚡" : "🦈"
        }
    }

    public func title(locale: AppLocale, species: PetSpecies) -> String {
        let isTR = locale == .tr
        switch self {
        case .thriving: return isTR ? "Harika Formda" : "Thriving"
        case .happy: return isTR ? "Keyfi Yerinde" : "Happy & Balanced"
        case .playful: return isTR ? (species == .cat ? "Oyun İstiyor" : "Ready for Adventure") : (species == .cat ? "Ready to Hunt" : "Ready for a Walk")
        case .hungry: return isTR ? "Karnı Acıktı" : "Ready for a Meal"
        case .thirsty: return isTR ? "Su Zamanı" : "Needs Hydration"
        case .needsBreak: return isTR ? (species == .cat ? "Kum Tazeleme" : "Tuvalet Zamanı") : (species == .cat ? "Litter Check" : "Potty Break Soon")
        case .sleepy: return isTR ? "Huzurlu Uyku" : "Cozy & Resting"
        case .restless: return isTR ? (species == .cat ? "Enerji Patlaması" : "Aşırı Yorgun") : (species == .cat ? "Zoomies Mode" : "Overtired")
        }
    }
}

public enum SuggestedActionKind: String, Codable, Sendable {
    case startWalk = "start_walk"
    case startPlay = "start_play"
    case logMeal = "log_meal"
    case logWater = "log_water"
    case pottyBreak = "potty_break"
    case cleanLitter = "clean_litter"
    case startNap = "start_nap"
    case vaccineAlert = "vaccine_alert"
    case celebrate
}

public struct SuggestedCompanionAction: Hashable, Sendable {
    public let kind: SuggestedActionKind
    public let titleEN: String
    public let titleTR: String
    public let subtitleEN: String
    public let subtitleTR: String
    public let ctaEN: String
    public let ctaTR: String
    public let symbolName: String
    public let accentHex: String
    public let urgency: Int

    public func title(locale: AppLocale) -> String { locale == .tr ? titleTR : titleEN }
    public func subtitle(locale: AppLocale) -> String { locale == .tr ? subtitleTR : subtitleEN }
    public func cta(locale: AppLocale) -> String { locale == .tr ? ctaTR : ctaEN }
}

public struct CompanionStatsSnapshot: Sendable {
    public let species: PetSpecies
    public let exercise: Int
    public let nutrition: Int
    public let hydration: Int
    public let pottyOrLitter: Int
    public let rest: Int
    public let overallVitality: Int
    public let mood: CompanionMood
    public let moodTitleEN: String
    public let moodTitleTR: String
    public let moodEmoji: String
    public let bondLevel: Int
    public let bondTitleEN: String
    public let bondTitleTR: String
    public let xp: Int
    public let xpInCurrentLevel: Int
    public let xpForNextLevel: Int
    public let levelProgressPercent: Int
    public let statItems: [CompanionStatItem]
    public let nextSuggestedAction: SuggestedCompanionAction

    public func moodTitle(locale: AppLocale) -> String { locale == .tr ? moodTitleTR : moodTitleEN }
    public func bondTitle(locale: AppLocale) -> String { locale == .tr ? bondTitleTR : bondTitleEN }
}

// MARK: - Walk / Play Activity, Quests, Badges & Live Session Models

public struct DailyActivityDay: Identifiable, Hashable, Sendable {
    public var id: String { dateIso }
    public let dateIso: String
    public let weekdayShortEN: String
    public let weekdayShortTR: String
    public let minutes: Int
    public let goalMinutes: Int
    public let distanceKm: Double
    public let sessions: Int
    public let goalMet: Bool

    public func weekdayShort(locale: AppLocale) -> String {
        locale == .tr ? weekdayShortTR : weekdayShortEN
    }
}

public struct DailyQuest: Identifiable, Hashable, Sendable {
    public let id: String
    public let titleEN: String
    public let titleTR: String
    public let detailEN: String
    public let detailTR: String
    public let symbolName: String
    public let emoji: String
    public let currentValue: Int
    public let targetValue: Int
    public let unitEN: String
    public let unitTR: String
    public let xpReward: Int
    public let isCompleted: Bool
    public let isClaimed: Bool

    public var progressFraction: Double {
        min(1.0, Double(currentValue) / Double(max(1, targetValue)))
    }

    public func title(locale: AppLocale) -> String { locale == .tr ? titleTR : titleEN }
    public func detail(locale: AppLocale) -> String { locale == .tr ? detailTR : detailEN }
    public func unit(locale: AppLocale) -> String { locale == .tr ? unitTR : unitEN }
}

public struct CompanionBadge: Identifiable, Hashable, Sendable {
    public let id: String
    public let nameEN: String
    public let nameTR: String
    public let descriptionEN: String
    public let descriptionTR: String
    public let emoji: String
    public let symbolName: String
    public let speciesFilter: PetSpecies?
    public let isUnlocked: Bool
    public let progressPercent: Int
    public let requirementTextEN: String
    public let requirementTextTR: String

    public func name(locale: AppLocale) -> String { locale == .tr ? nameTR : nameEN }
    public func description(locale: AppLocale) -> String { locale == .tr ? descriptionTR : descriptionEN }
    public func requirementText(locale: AppLocale) -> String { locale == .tr ? requirementTextTR : requirementTextEN }
}

public struct WalkActivitySummary: Sendable {
    public let species: PetSpecies
    public let todayMinutes: Int
    public let dailyGoalMinutes: Int
    public let todayDistanceKm: Double
    public let dailyGoalKm: Double
    public let todaySteps: Int
    public let todaySessions: Int
    public let dailySessionsGoal: Int
    public let minutesProgress: Double
    public let distanceProgress: Double
    public let sessionsProgress: Double
    public let weeklyTotalMinutes: Int
    public let weeklyGoalMinutes: Int
    public let weeklyTotalDistanceKm: Double
    public let walkStreakDays: Int
    public let longestWalkStreakDays: Int
    public let nextWalkDueAt: Date?
    public let weeklyHistory: [DailyActivityDay]
    public let dailyQuests: [DailyQuest]
    public let badges: [CompanionBadge]
}

public struct ActiveWalkSession: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var petId: String
    public var species: PetSpecies
    public var startedAt: Date
    public var accumulatedSeconds: Int
    public var lastResumedAt: Date?
    public var isPaused: Bool
    public var pottyCount: Int
    public var waterCount: Int
    public var playBursts: Int
    public var notes: String

    public init(
        id: String = UUID().uuidString,
        petId: String,
        species: PetSpecies,
        startedAt: Date = Date(),
        accumulatedSeconds: Int = 0,
        lastResumedAt: Date? = Date(),
        isPaused: Bool = false,
        pottyCount: Int = 0,
        waterCount: Int = 0,
        playBursts: Int = 0,
        notes: String = ""
    ) {
        self.id = id
        self.petId = petId
        self.species = species
        self.startedAt = startedAt
        self.accumulatedSeconds = max(0, accumulatedSeconds)
        self.lastResumedAt = lastResumedAt
        self.isPaused = isPaused
        self.pottyCount = max(0, pottyCount)
        self.waterCount = max(0, waterCount)
        self.playBursts = max(0, playBursts)
        self.notes = notes
    }

    public func elapsedSeconds(at now: Date = Date()) -> Int {
        if isPaused {
            return accumulatedSeconds
        }
        let liveDelta = lastResumedAt.map { max(0, Int(now.timeIntervalSince($0))) } ?? 0
        return accumulatedSeconds + liveDelta
    }

    public func elapsedMinutes(at now: Date = Date()) -> Int {
        max(1, Int((Double(elapsedSeconds(at: now)) / 60.0).rounded()))
    }

    public func estimatedDistanceKm(breed: BreedInfo, at now: Date = Date()) -> Double {
        WalkActivityEngine.estimateDistanceKm(durationSeconds: elapsedSeconds(at: now), breed: breed)
    }

    public func estimatedSteps(at now: Date = Date()) -> Int {
        WalkActivityEngine.estimateSteps(durationSeconds: elapsedSeconds(at: now), species: species)
    }

    public func toWatchSummary(breed: BreedInfo, at now: Date = Date(), isActive: Bool = true, xpEarned: Int = 0) -> WatchWalkSessionSummary {
        let secs = elapsedSeconds(at: now)
        return WatchWalkSessionSummary(
            id: id,
            petId: petId,
            species: species,
            startedAt: startedAt,
            endedAt: isActive ? nil : now,
            durationSeconds: secs,
            distanceKm: WalkActivityEngine.estimateDistanceKm(durationSeconds: secs, breed: breed),
            estimatedSteps: WalkActivityEngine.estimateSteps(durationSeconds: secs, species: species),
            playBursts: playBursts,
            pottyLoggedCount: pottyCount,
            waterLoggedCount: waterCount,
            isPaused: isPaused,
            isActive: isActive,
            xpEarned: xpEarned
        )
    }
}

// MARK: - Daily Nutrition & Hydration Summary

public struct DailyNutritionSummary: Sendable {
    public let plan: NutritionPlan
    public let kcalConsumedToday: Int
    public let kcalRemainingToday: Int
    public let kcalProgress: Double
    public let gramsConsumedToday: Int
    public let gramsRemainingToday: Int
    public let dryFoodGramsToday: Int
    public let wetFoodGramsToday: Int
    public let treatKcalToday: Int
    public let treatBudgetKcal: Int
    public let mealsLoggedToday: Int
    public let mealsGoalToday: Int
    public let waterMlConsumedToday: Int
    public let hydrationFromWetFoodMl: Int
    public let totalHydrationMlToday: Int
    public let waterMlGoalToday: Int
    public let waterMlRemainingToday: Int
    public let waterProgress: Double
    public let nextMealDueAt: Date?
    public let todayFeedingEvents: [PetEvent]
}

// MARK: - Potty, Nap & Schedule Models

public enum PottyState: String, Codable, Sendable {
    case calm
    case warmup
    case golden
    case codeRed = "code_red"

    public var widgetState: WidgetPottyState {
        switch self {
        case .calm: return .calm
        case .warmup: return .warmup
        case .golden: return .golden
        case .codeRed: return .codeRed
        }
    }
}

public enum TriggerReason: String, Codable, Sendable {
    case none
    case wokeFromNap = "woke_from_nap"
    case drankWater = "drank_water"
    case ateMeal = "ate_meal"
    case finishedPlay = "finished_play"
    case overnightMorning = "overnight_morning"
    case overdue
    case baselineTimer = "baseline_timer"
    case litterFresh = "litter_fresh"
    case litterDue = "litter_due"
}

public struct CalibrationResult: Sendable {
    public let calibratedMultiplier: Double
    public let sampleCount: Int
    public let confidencePercent: Int
    public let averageObservedMinutes: Double?
}

public struct PottyPrediction: Sendable {
    public let nextPeeAt: Date
    public let minutesUntilPee: Int
    public let secondsUntilPee: Int
    public let nextPoopAt: Date
    public let minutesUntilPoop: Int
    public let baselineIntervalMinutes: Int
    public let effectiveIntervalMinutes: Int
    public let riskPercent: Int
    public let state: PottyState
    public let activeTriggerReason: TriggerReason
    public let triggerAgeMinutes: Int?
    public let confidencePercent: Int
    public let calibratedMultiplier: Double
    public let calibrationSampleCount: Int
    public let isOvernightWindow: Bool
    public let isSleeping: Bool
    public let hoursSinceLitterClean: Double?
    public let litterVisitsToday: Int

    public init(
        nextPeeAt: Date,
        minutesUntilPee: Int,
        secondsUntilPee: Int,
        nextPoopAt: Date,
        minutesUntilPoop: Int,
        baselineIntervalMinutes: Int,
        effectiveIntervalMinutes: Int,
        riskPercent: Int,
        state: PottyState,
        activeTriggerReason: TriggerReason,
        triggerAgeMinutes: Int?,
        confidencePercent: Int,
        calibratedMultiplier: Double,
        calibrationSampleCount: Int,
        isOvernightWindow: Bool,
        isSleeping: Bool,
        hoursSinceLitterClean: Double? = nil,
        litterVisitsToday: Int = 0
    ) {
        self.nextPeeAt = nextPeeAt
        self.minutesUntilPee = minutesUntilPee
        self.secondsUntilPee = secondsUntilPee
        self.nextPoopAt = nextPoopAt
        self.minutesUntilPoop = minutesUntilPoop
        self.baselineIntervalMinutes = baselineIntervalMinutes
        self.effectiveIntervalMinutes = effectiveIntervalMinutes
        self.riskPercent = riskPercent
        self.state = state
        self.activeTriggerReason = activeTriggerReason
        self.triggerAgeMinutes = triggerAgeMinutes
        self.confidencePercent = confidencePercent
        self.calibratedMultiplier = calibratedMultiplier
        self.calibrationSampleCount = calibrationSampleCount
        self.isOvernightWindow = isOvernightWindow
        self.isSleeping = isSleeping
        self.hoursSinceLitterClean = hoursSinceLitterClean
        self.litterVisitsToday = litterVisitsToday
    }
}

public enum LandsharkLevel: String, Codable, Sendable {
    case angel
    case wiggly
    case nippy
    case fullLandshark = "full_landshark"

    public var emoji: String {
        switch self {
        case .angel: return "😇"
        case .wiggly: return "🐾"
        case .nippy: return "🐊"
        case .fullLandshark: return "🦈"
        }
    }

    public func emoji(for species: PetSpecies) -> String {
        widgetStage.emoji(for: species)
    }

    public var widgetStage: WidgetLandsharkStage {
        switch self {
        case .angel: return .angel
        case .wiggly: return .wiggly
        case .nippy: return .nippy
        case .fullLandshark: return .fullLandshark
        }
    }
}

public struct NapPrediction: Sendable {
    public let awakeMinutes: Int
    public let sleepMinutes: Int
    public let maxWakeWindowMinutes: Int
    public let minutesUntilNap: Int
    public let wakeRatio: Double
    public let landsharkLevel: LandsharkLevel
    public let suggestedNapMinutes: Int
    public let suggestedWakeAt: Date?
    public let nextNapAt: Date?
    public let isSleeping: Bool
    public let dailySleepTargetHours: Double
}

public enum ScheduleBlockType: String, Codable, Sendable {
    case wake
    case potty
    case litterClean = "litter_clean"
    case meal
    case hydration
    case waterCutoff = "water_cutoff"
    case nap
    case play
    case training
    case walk
    case bedtime
    case overnightPotty = "overnight_potty"

    public var symbolName: String {
        switch self {
        case .wake: return "sunrise.fill"
        case .potty: return "drop.fill"
        case .litterClean: return "sparkles"
        case .meal: return "fork.knife"
        case .hydration: return "drop.circle.fill"
        case .waterCutoff: return "drop.triangle.fill"
        case .nap: return "moon.zzz.fill"
        case .play: return "tennisball.fill"
        case .training: return "bell.badge.fill"
        case .walk: return "figure.walk"
        case .bedtime: return "bed.double.fill"
        case .overnightPotty: return "moon.stars.fill"
        }
    }
}

public enum SchedulePriority: String, Codable, Sendable {
    case critical
    case normal
    case optional
}

public struct ScheduleBlock: Identifiable, Sendable {
    public let id: String
    public let timeMinutes: Int
    public let endTimeMinutes: Int
    public let timeLabel: String
    public let timeLabel12h: String
    public let type: ScheduleBlockType
    public let titleEN: String
    public let titleTR: String
    public let detailEN: String
    public let detailTR: String
    public let priority: SchedulePriority

    public func title(locale: AppLocale) -> String { locale == .tr ? titleTR : titleEN }
    public func detail(locale: AppLocale) -> String { locale == .tr ? detailTR : detailEN }
}

public struct DailySchedule: Sendable {
    public let breedId: String
    public let species: PetSpecies
    public let ageInWeeks: Double
    public let wakeTimeMinutes: Int
    public let bedTimeMinutes: Int
    public let totalPottyTripsPerDay: Int
    public let overnightPottyBreaks: Int
    public let mealsPerDay: Int
    public let waterCutoffMinutes: Int
    public let totalNapHours: Double
    public let dailyWalkOrPlayMinutes: Int
    public let dailyWaterGoalMl: Int
    public let blocks: [ScheduleBlock]
}

// MARK: - Gamification, Report Card & Onboarding Models

public struct RankBadge: Identifiable, Hashable, Sendable {
    public let id: String
    public let nameEN: String
    public let nameTR: String
    public let minXp: Int
    public let emoji: String
    public let descriptionEN: String
    public let descriptionTR: String

    public func name(locale: AppLocale) -> String { locale == .tr ? nameTR : nameEN }
    public func description(locale: AppLocale) -> String { locale == .tr ? descriptionTR : descriptionEN }
}

public struct GamificationStats: Sendable {
    public let cleanCarpetStreakHours: Double
    public let cleanCarpetStreakDays: Int
    public let longestStreakDays: Int
    public let totalOutdoorSuccesses: Int
    public let totalAccidents: Int
    public let totalPottyEvents: Int
    public let sniperAccuracyPercent: Int
    public let carpetInsuranceSavedUsd: Int
    public let carpetInsuranceSavedTry: Int
    public let xp: Int
    public let currentRank: RankBadge
    public let nextRank: RankBadge?
    public let xpToNextRank: Int
    public let rankProgressPercent: Int
    public let unlockedBadges: [RankBadge]
}

public struct WeeklyReportCard: Sendable {
    public let puppyName: String
    public let species: PetSpecies
    public let breedId: String
    public let breedNameEN: String
    public let breedNameTR: String
    public let ageInWeeks: Double
    public let weekStartIso: String
    public let weekEndIso: String
    public let outdoorTrips: Int
    public let accidents: Int
    public let sniperAccuracyPercent: Int
    public let cleanCarpetStreakDays: Int
    public let carpetInsuranceSavedUsd: Int
    public let carpetInsuranceSavedTry: Int
    public let napsCompleted: Int
    public let avgNapMinutes: Int
    public let walkMinutesWeek: Int
    public let walkStreakDays: Int
    public let avgVitalityScore: Int
    public let hydrationAveragePercent: Int
    public let rankBadge: RankBadge
    public let grade: String
    public let headlineEN: String
    public let headlineTR: String
    public let funFactEN: String
    public let funFactTR: String
    public let topTriggerReason: TriggerReason
}

public struct OnboardingQuizInput: Sendable {
    public var species: PetSpecies
    public var puppyName: String
    public var breedId: String
    public var ageInWeeks: Double
    public var weightKg: Double
    public var accidentsPerWeek: Int
    public var nightWakeups: Int
    public var bitingSeverity: BitingSeverity
    public var householdSize: Int
    public var now: Date

    public init(
        species: PetSpecies = .dog,
        puppyName: String,
        breedId: String,
        ageInWeeks: Double,
        weightKg: Double = 6.5,
        accidentsPerWeek: Int = 4,
        nightWakeups: Int = 1,
        bitingSeverity: BitingSeverity = .medium,
        householdSize: Int = 2,
        now: Date = Date()
    ) {
        self.species = species
        self.puppyName = puppyName
        self.breedId = breedId
        self.ageInWeeks = ageInWeeks
        self.weightKg = weightKg
        self.accidentsPerWeek = accidentsPerWeek
        self.nightWakeups = nightWakeups
        self.bitingSeverity = bitingSeverity
        self.householdSize = householdSize
        self.now = now
    }
}

public struct OnboardingShockReport: Sendable {
    public let species: PetSpecies
    public let puppyName: String
    public let breedId: String
    public let breedNameEN: String
    public let breedNameTR: String
    public let ageInWeeks: Double
    public let dailyPottyTripsNeeded: Int
    public let weeklyPottyTripsNeeded: Int
    public let estimatedMonthlyCarpetRiskUsd: Int
    public let estimatedMonthlyCarpetRiskTry: Int
    public let topAccidentTrigger: TriggerReason
    public let topAccidentTriggerEN: String
    public let topAccidentTriggerTR: String
    public let projectedPottyTrainedDateIso: String
    public let weeksToReliableControl: Int
    public let weeksSavedWithPawPulse: Int
    public let sleepDeprivationHoursPerWeek: Double
    public let landsharkRiskLevel: LandsharkLevel
    public let dailyWalkGoalMinutes: Int
    public let dailyPlaySessionsGoal: Int
    public let dailyKcalGoal: Int
    public let dailyGramsGoal: Int
    public let dailyWaterGoalMl: Int
    public let personalizedSummaryEN: String
    public let personalizedSummaryTR: String
}

// MARK: - Health, Vaccines (Date-Tracked), Preventatives & Care Passport Models

public enum LifeStage: String, Codable, Sendable {
    case youngPuppy = "young_puppy"
    case olderPuppy = "older_puppy"
    case adolescent
    case adult
    case senior
}

public struct LifeStageInfo: Sendable {
    public let stage: LifeStage
    public let species: PetSpecies
    public let ageInWeeks: Double
    public let adultAgeWeeks: Int
    public let adultTransitionPercent: Int
    public let weeksUntilAdult: Int
    public let labelEN: String
    public let labelTR: String

    public func label(locale: AppLocale) -> String { locale == .tr ? labelTR : labelEN }
}

public enum HealthRecordCategory: String, Codable, CaseIterable, Hashable, Sendable {
    case vaccine
    case parasite
    case vetCheckup = "vet_checkup"
    case medication
    case other

    public var symbolName: String {
        switch self {
        case .vaccine: return "syringe.fill"
        case .parasite: return "shield.lefthalf.filled"
        case .vetCheckup: return "stethoscope"
        case .medication: return "pills.fill"
        case .other: return "cross.case.fill"
        }
    }

    public func label(locale: AppLocale) -> String {
        let isTR = locale == .tr
        switch self {
        case .vaccine: return isTR ? "Aşı" : "Vaccine"
        case .parasite: return isTR ? "Parazit Koruması" : "Parasite Care"
        case .vetCheckup: return isTR ? "Veteriner Kontrolü" : "Vet Checkup"
        case .medication: return isTR ? "İlaç / Tedavi" : "Medication"
        case .other: return isTR ? "Diğer Sağlık" : "Other Health"
        }
    }
}

public enum VaccineStatus: String, Codable, Sendable {
    case completed
    case overdue
    case dueSoon = "due_soon"
    case upcoming
}

public struct VaccineLogEntry: Codable, Hashable, Sendable {
    public var vaccineId: String
    public var completedDateIso: String?
    public var nextDueDateIso: String?
    public var clinicName: String?
    public var notes: String?

    public init(
        vaccineId: String,
        completedDateIso: String?,
        nextDueDateIso: String? = nil,
        clinicName: String? = nil,
        notes: String? = nil
    ) {
        self.vaccineId = vaccineId
        self.completedDateIso = completedDateIso
        self.nextDueDateIso = nextDueDateIso
        self.clinicName = clinicName
        self.notes = notes
    }

    private enum CodingKeys: String, CodingKey {
        case vaccineId, completedDateIso, nextDueDateIso, clinicName, notes
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        vaccineId = try c.decode(String.self, forKey: .vaccineId)
        completedDateIso = try c.decodeIfPresent(String.self, forKey: .completedDateIso)
        nextDueDateIso = try c.decodeIfPresent(String.self, forKey: .nextDueDateIso)
        clinicName = try c.decodeIfPresent(String.self, forKey: .clinicName)
        notes = try c.decodeIfPresent(String.self, forKey: .notes)
    }
}

public struct CustomHealthRecord: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var title: String
    public var category: HealthRecordCategory
    public var completedDateIso: String?
    public var nextDueDateIso: String
    public var repeatIntervalDays: Int?
    public var clinicName: String?
    public var notes: String?

    public init(
        id: String = "custom-\(UUID().uuidString.prefix(8))",
        title: String,
        category: HealthRecordCategory = .vaccine,
        completedDateIso: String? = nil,
        nextDueDateIso: String,
        repeatIntervalDays: Int? = 365,
        clinicName: String? = nil,
        notes: String? = nil
    ) {
        self.id = id
        self.title = title
        self.category = category
        self.completedDateIso = completedDateIso
        self.nextDueDateIso = nextDueDateIso
        self.repeatIntervalDays = repeatIntervalDays
        self.clinicName = clinicName
        self.notes = notes
    }
}

public struct PreventativeLogEntry: Codable, Hashable, Sendable {
    public var preventativeId: String
    public var lastCompletedIso: String?
    public var nextDueOverrideIso: String?
    public var clinicName: String?
    public var notes: String?

    public init(
        preventativeId: String,
        lastCompletedIso: String? = nil,
        nextDueOverrideIso: String? = nil,
        clinicName: String? = nil,
        notes: String? = nil
    ) {
        self.preventativeId = preventativeId
        self.lastCompletedIso = lastCompletedIso
        self.nextDueOverrideIso = nextDueOverrideIso
        self.clinicName = clinicName
        self.notes = notes
    }
}

public struct VaccineItem: Identifiable, Hashable, Sendable {
    public let id: String
    public let code: String
    public let nameEN: String
    public let nameTR: String
    public let isCore: Bool
    public let recommendedWeek: Int
    public let boosterIntervalDays: Int
    public let dueDateIso: String
    public let nextDueDateIso: String
    public let daysUntilDue: Int
    public let status: VaccineStatus
    public let completedDateIso: String?
    public let clinicName: String?
    public let userNotes: String?
    public let notesEN: String
    public let notesTR: String
    public let isCustom: Bool
    public let category: HealthRecordCategory

    public var isOverdue: Bool { status == .overdue }
    public var daysOverdue: Int { max(0, -daysUntilDue) }

    public func name(locale: AppLocale) -> String { locale == .tr ? nameTR : nameEN }
    public func notes(locale: AppLocale) -> String { locale == .tr ? notesTR : notesEN }

    public func countdownLabel(locale: AppLocale) -> String {
        let isTR = locale == .tr
        if daysUntilDue < 0 {
            let d = abs(daysUntilDue)
            return isTR ? "\(d) gün gecikti" : "\(d)d overdue"
        } else if daysUntilDue == 0 {
            return isTR ? "Bugün!" : "Due today!"
        } else if daysUntilDue <= 30 {
            return isTR ? "\(daysUntilDue) gün kaldı" : "In \(daysUntilDue)d"
        } else {
            return nextDueDateIso
        }
    }
}

public enum PreventativeStatus: String, Sendable {
    case overdue
    case dueSoon = "due_soon"
    case onTrack = "on_track"
}

public struct PreventativeReminder: Identifiable, Hashable, Sendable {
    public let id: String
    public let nameEN: String
    public let nameTR: String
    public let cadenceDays: Int
    public let lastCompletedIso: String?
    public let nextDueIso: String
    public let daysUntilDue: Int
    public let status: PreventativeStatus
    public let clinicName: String?
    public let userNotes: String?
    public let notesEN: String
    public let notesTR: String

    public func name(locale: AppLocale) -> String { locale == .tr ? nameTR : nameEN }
    public func notes(locale: AppLocale) -> String { locale == .tr ? notesTR : notesEN }

    public func countdownLabel(locale: AppLocale) -> String {
        let isTR = locale == .tr
        if daysUntilDue < 0 {
            return isTR ? "\(abs(daysUntilDue)) gün gecikti" : "\(abs(daysUntilDue))d overdue"
        } else if daysUntilDue == 0 {
            return isTR ? "Bugün!" : "Due today!"
        } else {
            return isTR ? "\(daysUntilDue) gün kaldı" : "In \(daysUntilDue)d"
        }
    }
}

public struct UpcomingHealthEvent: Identifiable, Hashable, Sendable {
    public let id: String
    public let titleEN: String
    public let titleTR: String
    public let category: HealthRecordCategory
    public let dueDateIso: String
    public let daysUntilDue: Int
    public let isOverdue: Bool
    public let isDueSoon: Bool
    public let symbolName: String
    public let clinicName: String?

    public func title(locale: AppLocale) -> String { locale == .tr ? titleTR : titleEN }

    public func countdownText(locale: AppLocale) -> String {
        let isTR = locale == .tr
        if daysUntilDue < 0 {
            return isTR ? "\(abs(daysUntilDue)) gün gecikti" : "\(abs(daysUntilDue))d overdue"
        } else if daysUntilDue == 0 {
            return isTR ? "Bugün!" : "Due today!"
        } else if daysUntilDue == 1 {
            return isTR ? "Yarın" : "Tomorrow"
        } else {
            return isTR ? "\(daysUntilDue) gün kaldı" : "In \(daysUntilDue) days"
        }
    }
}

public struct WeightEntry: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var dateIso: String
    public var weightKg: Double
    public var ageInWeeks: Double
    public var notes: String?

    public init(
        id: String = UUID().uuidString,
        dateIso: String,
        weightKg: Double,
        ageInWeeks: Double,
        notes: String? = nil
    ) {
        self.id = id
        self.dateIso = dateIso
        self.weightKg = weightKg
        self.ageInWeeks = ageInWeeks
        self.notes = notes
    }
}

public enum WeightRangeStatus: String, Sendable {
    case belowRange = "below_range"
    case healthyRange = "healthy_range"
    case aboveRange = "above_range"
}

public struct WeightPercentileResult: Sendable {
    public let breedId: String
    public let ageInWeeks: Double
    public let currentWeightKg: Double
    public let expectedMinKg: Double
    public let expectedMaxKg: Double
    public let expectedMidKg: Double
    public let percentile: Int
    public let status: WeightRangeStatus
    public let projectedAdultWeightKg: Double
    public let curvePoints: [GrowthPoint]
}

public struct NutritionPlan: Sendable {
    public let species: PetSpecies
    public let rerKcal: Int
    public let merFactor: Double
    public let dailyKcal: Int
    public let kcalPer100g: Int
    public let dryFoodGramsPerDay: Int
    public let wetFoodGramsPerDay: Int
    public let treatBudgetKcal: Int
    public let mealsPerDay: Int
    public let gramsPerMeal: Int
    public let cupsPerDayApprox: Double
    public let dailyWaterMlMin: Int
    public let dailyWaterMlMax: Int
    public let dailyWaterMlTarget: Int
    public let lifeStage: LifeStage
}

public struct CarePassportData: Sendable {
    public let generatedAtIso: String
    public let species: PetSpecies
    public let puppyName: String
    public let breedNameEN: String
    public let breedNameTR: String
    public let ageInWeeks: Double
    public let lifeStage: LifeStageInfo
    public let currentWeightKg: Double
    public let weightStatus: WeightRangeStatus
    public let microchipId: String
    public let vetName: String
    public let vetPhone: String
    public let allergies: String
    public let foodBrand: String
    public let nutrition: NutritionPlan
    public let dailyWalkOrPlayMinutes: Int
    public let pottyCadenceMinutes: Int
    public let maxWakeWindowMinutes: Int
    public let completedVaccines: [VaccineItem]
    public let upcomingVaccines: [VaccineItem]
    public let nextHealthEvent: UpcomingHealthEvent?
    public let shareTextEN: String
    public let shareTextTR: String
}

public struct HandoffClaim: Codable, Hashable, Sendable {
    public var claimedBy: String
    public var claimedAt: Date

    public init(claimedBy: String, claimedAt: Date = Date()) {
        self.claimedBy = claimedBy
        self.claimedAt = claimedAt
    }
}

public struct PackMember: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var name: String
    public var roleEN: String
    public var roleTR: String
    public var emoji: String

    public init(id: String = UUID().uuidString, name: String, roleEN: String, roleTR: String, emoji: String) {
        self.id = id
        self.name = name
        self.roleEN = roleEN
        self.roleTR = roleTR
        self.emoji = emoji
    }
}
