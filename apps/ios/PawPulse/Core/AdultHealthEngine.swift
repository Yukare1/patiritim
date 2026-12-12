import Foundation

// MARK: - Dual-Species Health, Date-Tracked Vaccines, Preventatives, Growth Curve & Care Passport Engine

public enum AdultHealthEngine {
    public static let nonMedicalDisclaimerEN =
        "Informational wellness guide only—not veterinary medical advice. Always confirm vaccine timing, dosing, and nutrition with your licensed veterinarian."
    public static let nonMedicalDisclaimerTR =
        "Yalnızca bilgilendirme amaçlı bakım rehberidir—veteriner tıbbi tavsiye yerine geçmez. Aşı takvimi, dozaj ve beslenme planını mutlaka veteriner hekiminizle teyit edin."

    public static func lifeStage(
        ageInWeeks: Double,
        breedId: String,
        species: PetSpecies? = nil
    ) -> LifeStageInfo {
        let breed = BreedsDatabase.breed(for: breedId)
        let sp = species ?? breed.species
        let adultWeeks = breed.adultAgeWeeks
        let seniorWeeks: Int
        if sp == .cat {
            seniorWeeks = 364 // 7+ years
        } else {
            seniorWeeks = breed.sizeClass == .giant ? 312 : (breed.sizeClass == .large ? 364 : 416)
        }

        let stage: LifeStage
        let labelEN: String
        let labelTR: String

        if sp == .cat {
            if ageInWeeks < 16 {
                stage = .youngPuppy; labelEN = "Young Kitten"; labelTR = "Minik Yavru Kedi"
            } else if ageInWeeks < 32 {
                stage = .olderPuppy; labelEN = "Growing Kitten"; labelTR = "Büyüyen Yavru Kedi"
            } else if ageInWeeks < Double(adultWeeks) {
                stage = .adolescent; labelEN = "Junior Cat"; labelTR = "Genç Kedi"
            } else if ageInWeeks < Double(seniorWeeks) {
                stage = .adult; labelEN = "Adult Cat"; labelTR = "Yetişkin Kedi"
            } else {
                stage = .senior; labelEN = "Senior Cat"; labelTR = "Kıdemli Kedi"
            }
        } else {
            if ageInWeeks < 16 {
                stage = .youngPuppy; labelEN = "Young Puppy"; labelTR = "Minik Yavru"
            } else if ageInWeeks < 26 {
                stage = .olderPuppy; labelEN = "Growing Puppy"; labelTR = "Büyüyen Yavru"
            } else if ageInWeeks < Double(adultWeeks) {
                stage = .adolescent; labelEN = "Adolescent Teen"; labelTR = "Ergen Genç Köpek"
            } else if ageInWeeks < Double(seniorWeeks) {
                stage = .adult; labelEN = "Adult Dog"; labelTR = "Yetişkin Köpek"
            } else {
                stage = .senior; labelEN = "Senior Dog"; labelTR = "Kıdemli Köpek"
            }
        }

        let transitionPct = Int(MathUtils.clamp((ageInWeeks / Double(max(1, adultWeeks))) * 100.0, min: 0, max: 100).rounded())
        let weeksLeft = max(0, Int(ceil(Double(adultWeeks) - ageInWeeks)))

        return LifeStageInfo(
            stage: stage,
            species: sp,
            ageInWeeks: ageInWeeks,
            adultAgeWeeks: adultWeeks,
            adultTransitionPercent: transitionPct,
            weeksUntilAdult: weeksLeft,
            labelEN: labelEN,
            labelTR: labelTR
        )
    }

    // MARK: - Species-Specific Date-Tracked Vaccine Presets (Dog + Cat)

    private struct VaccineTemplate {
        let id: String
        let code: String
        let nameEN: String
        let nameTR: String
        let isCore: Bool
        let recommendedWeek: Int
        let boosterIntervalDays: Int
        let notesEN: String
        let notesTR: String
    }

    private static let dogVaccineTemplates: [VaccineTemplate] = [
        VaccineTemplate(id: "dhpp_1", code: "DHPP-1", nameEN: "DHPP (Distemper / Parvo) — Dose 1", nameTR: "Karma Aşı (DHPP) — 1. Doz", isCore: true, recommendedWeek: 8, boosterIntervalDays: 28, notesEN: "Core puppy protection series start (informational schedule; confirm with vet).", notesTR: "Temel yavru koruma serisi başlangıcı (veterinerinizle teyit edin)."),
        VaccineTemplate(id: "dhpp_2", code: "DHPP-2", nameEN: "DHPP (Distemper / Parvo) — Dose 2", nameTR: "Karma Aşı (DHPP) — 2. Doz", isCore: true, recommendedWeek: 12, boosterIntervalDays: 28, notesEN: "Second core booster—avoid high-traffic dog parks until vet clears immunity.", notesTR: "İkinci temel doz—veteriner onayı olmadan kalabalık parklara gitmeyin."),
        VaccineTemplate(id: "bordetella_1", code: "BORD", nameEN: "Bordetella (Kennel Cough)", nameTR: "Bronşin (Bordetella / Barınak Öksürüğü)", isCore: false, recommendedWeek: 12, boosterIntervalDays: 365, notesEN: "Often required for classes, daycare, groomers, and boarding.", notesTR: "Eğitim sınıfları, kuaför ve pansiyonlar için genellikle gereklidir."),
        VaccineTemplate(id: "lepto_1", code: "LEPTO-1", nameEN: "Leptospirosis — Dose 1", nameTR: "Leptospiroz — 1. Doz", isCore: false, recommendedWeek: 12, boosterIntervalDays: 28, notesEN: "Outdoor puddle/wildlife exposure protection—ask your vet locally.", notesTR: "Dış mekan ve su birikintisi maruziyetine karşı veterinerinize danışın."),
        VaccineTemplate(id: "dhpp_3", code: "DHPP-3", nameEN: "DHPP (Distemper / Parvo) — Dose 3", nameTR: "Karma Aşı (DHPP) — 3. Doz", isCore: true, recommendedWeek: 16, boosterIntervalDays: 365, notesEN: "Final puppy core dose—ask vet when paws-on-ground walks can begin!", notesTR: "Son yavru karma dozu—dışarıda serbest yürüyüş iznini hekiminize sorun!"),
        VaccineTemplate(id: "lepto_2", code: "LEPTO-2", nameEN: "Leptospirosis — Dose 2 Booster", nameTR: "Leptospiroz — 2. Doz Pekiştirme", isCore: false, recommendedWeek: 16, boosterIntervalDays: 365, notesEN: "Follow-up booster 3–4 weeks after Dose 1, then annual.", notesTR: "İlk dozdan 3–4 hafta sonra pekiştirme, ardından yıllık tekrar."),
        VaccineTemplate(id: "rabies_1", code: "RABIES", nameEN: "Rabies — Initial Dose", nameTR: "Kuduz Aşısı — İlk Doz", isCore: true, recommendedWeek: 16, boosterIntervalDays: 365, notesEN: "Legally required core vaccine in most regions (12–16 weeks per local law).", notesTR: "Yasal olarak zorunlu temel aşı (yerel yönetmeliğe göre 12–16. haftalarda)."),
        VaccineTemplate(id: "dhpp_adult_booster", code: "DHPP-1Y", nameEN: "DHPP — Annual Adult Booster", nameTR: "Karma Aşı (DHPP) — Yıllık Tekrar", isCore: true, recommendedWeek: 64, boosterIntervalDays: 365, notesEN: "Adult maintenance booster (typically every 1–3 years per vet).", notesTR: "Yetişkin bakım takvimi (veteriner önerisine göre yılda 1 tekrar)."),
        VaccineTemplate(id: "rabies_adult_booster", code: "RABIES-1Y", nameEN: "Rabies — Annual Adult Booster", nameTR: "Kuduz Aşısı — Yıllık Tekrar", isCore: true, recommendedWeek: 68, boosterIntervalDays: 365, notesEN: "Annual booster & updated vaccination certificate per local law.", notesTR: "Yıllık kuduz aşısı tekrarı ve güncel aşı karnesi yenilemesi.")
    ]

    private static let catVaccineTemplates: [VaccineTemplate] = [
        VaccineTemplate(id: "fvrcp_1", code: "FVRCP-1", nameEN: "FVRCP (Feline Core) — Dose 1", nameTR: "Kedi Karma Aşısı (FVRCP) — 1. Doz", isCore: true, recommendedWeek: 8, boosterIntervalDays: 28, notesEN: "Core protection against feline panleukopenia, herpesvirus & calicivirus.", notesTR: "Gençlik hastalığı ve üst solunum virüslerine karşı temel 1. doz."),
        VaccineTemplate(id: "fvrcp_2", code: "FVRCP-2", nameEN: "FVRCP (Feline Core) — Dose 2", nameTR: "Kedi Karma Aşısı (FVRCP) — 2. Doz", isCore: true, recommendedWeek: 12, boosterIntervalDays: 28, notesEN: "Second core kitten booster 3–4 weeks after Dose 1.", notesTR: "İlk dozdan 3–4 hafta sonra yapılan ikinci temel karma dozu."),
        VaccineTemplate(id: "felv_1", code: "FeLV-1", nameEN: "FeLV (Feline Leukemia) — Dose 1", nameTR: "Kedi Lösemi Aşısı (FeLV) — 1. Doz", isCore: false, recommendedWeek: 12, boosterIntervalDays: 28, notesEN: "Recommended for kittens and cats with outdoor or multi-cat exposure.", notesTR: "Yavru kediler ve çoklu kedi/dış mekan teması olan kediler için önerilir."),
        VaccineTemplate(id: "fvrcp_3", code: "FVRCP-3", nameEN: "FVRCP (Feline Core) — Dose 3", nameTR: "Kedi Karma Aşısı (FVRCP) — 3. Doz", isCore: true, recommendedWeek: 16, boosterIntervalDays: 365, notesEN: "Completes initial kitten series—annual booster follows next year.", notesTR: "Yavru karma serisini tamamlar—1 yıl sonra pekiştirme dozu yapılır."),
        VaccineTemplate(id: "felv_2", code: "FeLV-2", nameEN: "FeLV (Feline Leukemia) — Dose 2", nameTR: "Kedi Lösemi Aşısı (FeLV) — 2. Doz", isCore: false, recommendedWeek: 16, boosterIntervalDays: 365, notesEN: "Second FeLV booster 3–4 weeks after Dose 1.", notesTR: "İlk dozdan 3–4 hafta sonra yapılan lösemi pekiştirme dozu."),
        VaccineTemplate(id: "cat_rabies_1", code: "RABIES", nameEN: "Rabies — Initial Feline Dose", nameTR: "Kuduz Aşısı — İlk Doz", isCore: true, recommendedWeek: 16, boosterIntervalDays: 365, notesEN: "Core rabies vaccine required for travel, boarding, and local regulations.", notesTR: "Yasal zorunlu temel aşı; pasaport ve seyahat için gereklidir."),
        VaccineTemplate(id: "fvrcp_adult_booster", code: "FVRCP-1Y", nameEN: "FVRCP — Annual Adult Booster", nameTR: "Kedi Karma (FVRCP) — Yıllık Tekrar", isCore: true, recommendedWeek: 64, boosterIntervalDays: 365, notesEN: "Annual / triennial feline wellness booster—confirm cadence with vet.", notesTR: "Yetişkin kedi yıllık karma tekrarı—sıklığı hekiminizle teyit edin."),
        VaccineTemplate(id: "cat_rabies_adult", code: "RABIES-1Y", nameEN: "Rabies — Annual Feline Booster", nameTR: "Kuduz Aşısı — Yıllık Tekrar", isCore: true, recommendedWeek: 68, boosterIntervalDays: 365, notesEN: "Annual rabies certificate renewal.", notesTR: "Yıllık kuduz aşısı tekrarı ve aşı karnesi güncellemesi.")
    ]

    public static func defaultBoosterIntervalDays(for vaccineId: String, species: PetSpecies) -> Int {
        let list = species == .cat ? catVaccineTemplates : dogVaccineTemplates
        return list.first(where: { $0.id == vaccineId })?.boosterIntervalDays ?? 365
    }

    public static func vaccineSchedule(
        birthDateIso: String,
        completedLogs: [VaccineLogEntry],
        species: PetSpecies = .dog,
        customRecords: [CustomHealthRecord] = [],
        now: Date = Date()
    ) -> [VaccineItem] {
        let logMap = Dictionary(uniqueKeysWithValues: completedLogs.map { ($0.vaccineId, $0) })
        let todayIso = MathUtils.toIsoDate(now)
        let templates = species == .cat ? catVaccineTemplates : dogVaccineTemplates

        var items: [VaccineItem] = templates.map { tpl in
            let defaultDueIso = MathUtils.addDaysToIso(birthDateIso, days: tpl.recommendedWeek * 7)
            let log = logMap[tpl.id]

            let nextDueIso: String
            if let customNext = log?.nextDueDateIso, !customNext.isEmpty {
                nextDueIso = customNext
            } else if let doneIso = log?.completedDateIso, !doneIso.isEmpty {
                nextDueIso = MathUtils.addDaysToIso(doneIso, days: tpl.boosterIntervalDays)
            } else {
                nextDueIso = defaultDueIso
            }

            let daysUntil = MathUtils.daysBetweenIso(from: todayIso, to: nextDueIso)

            let status: VaccineStatus
            if let doneIso = log?.completedDateIso, !doneIso.isEmpty {
                if daysUntil < 0 {
                    status = .overdue
                } else if daysUntil <= 14 {
                    status = .dueSoon
                } else {
                    status = .completed
                }
            } else {
                if daysUntil < 0 {
                    status = .overdue
                } else if daysUntil <= 14 {
                    status = .dueSoon
                } else {
                    status = .upcoming
                }
            }

            return VaccineItem(
                id: tpl.id,
                code: tpl.code,
                nameEN: tpl.nameEN,
                nameTR: tpl.nameTR,
                isCore: tpl.isCore,
                recommendedWeek: tpl.recommendedWeek,
                boosterIntervalDays: tpl.boosterIntervalDays,
                dueDateIso: defaultDueIso,
                nextDueDateIso: nextDueIso,
                daysUntilDue: daysUntil,
                status: status,
                completedDateIso: log?.completedDateIso,
                clinicName: log?.clinicName,
                userNotes: log?.notes,
                notesEN: tpl.notesEN,
                notesTR: tpl.notesTR,
                isCustom: false,
                category: .vaccine
            )
        }

        // Append user-added custom vaccines / vet checkup records
        for custom in customRecords {
            let daysUntil = MathUtils.daysBetweenIso(from: todayIso, to: custom.nextDueDateIso)
            let status: VaccineStatus
            if let done = custom.completedDateIso, !done.isEmpty {
                if daysUntil < 0 { status = .overdue }
                else if daysUntil <= 14 { status = .dueSoon }
                else { status = .completed }
            } else {
                if daysUntil < 0 { status = .overdue }
                else if daysUntil <= 14 { status = .dueSoon }
                else { status = .upcoming }
            }

            let shortCode: String
            switch custom.category {
            case .vaccine: shortCode = "CUSTOM"
            case .parasite: shortCode = "PARASITE"
            case .vetCheckup: shortCode = "VET"
            case .medication: shortCode = "MED"
            case .other: shortCode = "CARE"
            }

            items.append(VaccineItem(
                id: custom.id,
                code: shortCode,
                nameEN: custom.title,
                nameTR: custom.title,
                isCore: custom.category == .vaccine,
                recommendedWeek: 0,
                boosterIntervalDays: custom.repeatIntervalDays ?? 365,
                dueDateIso: custom.nextDueDateIso,
                nextDueDateIso: custom.nextDueDateIso,
                daysUntilDue: daysUntil,
                status: status,
                completedDateIso: custom.completedDateIso,
                clinicName: custom.clinicName,
                userNotes: custom.notes,
                notesEN: custom.notes ?? custom.category.label(locale: .en),
                notesTR: custom.notes ?? custom.category.label(locale: .tr),
                isCustom: true,
                category: custom.category
            ))
        }

        return items
    }

    public static func preventativeReminders(
        birthDateIso: String,
        lastCompletedById: [String: String],
        entriesById: [String: PreventativeLogEntry] = [:],
        species: PetSpecies = .dog,
        now: Date = Date()
    ) -> [PreventativeReminder] {
        let ageInWeeks = MathUtils.getAgeInWeeks(birthDateIso: birthDateIso, now: now)
        let todayIso = MathUtils.toIsoDate(now)
        let dewormCadence = ageInWeeks < 12 ? 14 : (ageInWeeks < 26 ? 30 : 90)

        let defs: [(String, String, String, Int, String, String)]
        if species == .cat {
            defs = [
                ("flea_tick", "External Parasite (Flea & Tick)", "Dış Parazit Damlası (Pire & Kene)", 30,
                 "Monthly cat-safe topical spot-on (never use dog permethrin products on cats).",
                 "Aylık kediye özel ense damlası (köpek ürünlerini asla kedilerde kullanmayın)."),
                ("internal_deworming", "Internal Parasite / Deworming", "İç Parazit Uygulaması", dewormCadence,
                 "Kittens need more frequent doses; adult indoor cats typically every 3 months.",
                 "Yavru kedilerde daha sık, yetişkin ev kedilerinde genellikle 3 ayda bir uygulanır."),
                ("dental_grooming", "Nail Trim & Dental Check", "Tırnak Bakımı ve Ağız Kontrolü", 30,
                 "Monthly claw tip trim, ear check, and gum/tartar inspection.",
                 "Aylık tırnak ucu bakımı, kulak kontrolü ve diş eti incelemesi."),
                ("coat_hairball", "Deep Brushing & Hairball Care", "Tüy Bakımı ve Malt Takibi", 14,
                 "Bi-weekly undercoat check & hairball prevention routine.",
                 "İki haftada bir alt tüy kontrolü ve tüy yumağı önleme rutini.")
            ]
        } else {
            defs = [
                ("flea_tick", "External Parasite (Flea & Tick)", "Dış Parazit (Pire & Kene) Koruması", 30,
                 "Monthly chewable or topical protection (confirm weight band with vet).",
                 "Aylık damla veya çiğneme tableti (kilo aralığını veterinerinizle doğrulayın)."),
                ("heartworm", "Heartworm Preventative", "Kalp Kurdu Koruması", 30,
                 "Year-round monthly heartworm protection reminder—never miss a 30-day cycle.",
                 "Yıl boyu aylık koruma hatırlatıcısı—30 günlük döngüyü kaçırmayın."),
                ("internal_deworming", "Internal Parasite / Deworming", "İç Parazit Uygulaması", dewormCadence,
                 "Cadence shifts from bi-weekly/monthly in puppyhood to quarterly in adulthood.",
                 "Yavrulukta sık olan aralık yetişkinlikte genellikle 3 ayda bir rutine geçer."),
                ("dental_grooming", "Nail Trim & Dental Check", "Tırnak Bakımı ve Diş Kontrolü", 30,
                 "Monthly paw check, nail trim, ear wipe, and tartar inspection.",
                 "Aylık tırnak kesimi, kulak temizliği ve diş taşı kontrolü.")
            ]
        }

        return defs.map { def in
            let entry = entriesById[def.0]
            let lastIso = entry?.lastCompletedIso ?? lastCompletedById[def.0]
            let nextDueIso: String
            if let override = entry?.nextDueOverrideIso, !override.isEmpty {
                nextDueIso = override
            } else if let lastIso, !lastIso.isEmpty {
                nextDueIso = MathUtils.addDaysToIso(lastIso, days: def.3)
            } else {
                nextDueIso = MathUtils.addDaysToIso(todayIso, days: 7)
            }

            let daysUntil = MathUtils.daysBetweenIso(from: todayIso, to: nextDueIso)

            let status: PreventativeStatus
            if daysUntil < 0 { status = .overdue }
            else if daysUntil <= 14 { status = .dueSoon }
            else { status = .onTrack }

            return PreventativeReminder(
                id: def.0,
                nameEN: def.1,
                nameTR: def.2,
                cadenceDays: def.3,
                lastCompletedIso: lastIso,
                nextDueIso: nextDueIso,
                daysUntilDue: daysUntil,
                status: status,
                clinicName: entry?.clinicName,
                userNotes: entry?.notes,
                notesEN: def.4,
                notesTR: def.5
            )
        }
    }

    public static func allUpcomingHealthEvents(
        profile: PetProfile,
        vaccineLogs: [VaccineLogEntry],
        preventativeDates: [String: String],
        preventativeEntries: [String: PreventativeLogEntry] = [:],
        customRecords: [CustomHealthRecord] = [],
        now: Date = Date()
    ) -> [UpcomingHealthEvent] {
        let vaccines = vaccineSchedule(
            birthDateIso: profile.birthDateIso,
            completedLogs: vaccineLogs,
            species: profile.species,
            customRecords: customRecords,
            now: now
        )
        let preventatives = preventativeReminders(
            birthDateIso: profile.birthDateIso,
            lastCompletedById: preventativeDates,
            entriesById: preventativeEntries,
            species: profile.species,
            now: now
        )

        var events: [UpcomingHealthEvent] = []

        for v in vaccines {
            // Skip past series doses that were already superseded by a later completed dose if completed & future booster > 0
            // Include every overdue, dueSoon, or upcoming item (and completed ones with future booster date)
            events.append(UpcomingHealthEvent(
                id: "vac_\(v.id)",
                titleEN: v.nameEN,
                titleTR: v.nameTR,
                category: v.category,
                dueDateIso: v.nextDueDateIso,
                daysUntilDue: v.daysUntilDue,
                isOverdue: v.daysUntilDue < 0,
                isDueSoon: v.daysUntilDue <= 14,
                symbolName: v.category.symbolName,
                clinicName: v.clinicName
            ))
        }

        for p in preventatives {
            events.append(UpcomingHealthEvent(
                id: "prev_\(p.id)",
                titleEN: p.nameEN,
                titleTR: p.nameTR,
                category: .parasite,
                dueDateIso: p.nextDueIso,
                daysUntilDue: p.daysUntilDue,
                isOverdue: p.daysUntilDue < 0,
                isDueSoon: p.daysUntilDue <= 14,
                symbolName: HealthRecordCategory.parasite.symbolName,
                clinicName: p.clinicName
            ))
        }

        return events.sorted { a, b in
            if a.daysUntilDue != b.daysUntilDue {
                return a.daysUntilDue < b.daysUntilDue
            }
            return a.titleEN < b.titleEN
        }
    }

    public static func nextUpcomingHealthEvent(
        profile: PetProfile,
        vaccineLogs: [VaccineLogEntry],
        preventativeDates: [String: String],
        preventativeEntries: [String: PreventativeLogEntry] = [:],
        customRecords: [CustomHealthRecord] = [],
        now: Date = Date()
    ) -> UpcomingHealthEvent? {
        let all = allUpcomingHealthEvents(
            profile: profile,
            vaccineLogs: vaccineLogs,
            preventativeDates: preventativeDates,
            preventativeEntries: preventativeEntries,
            customRecords: customRecords,
            now: now
        )
        // Prefer urgent/overdue or within 60 days
        return all.first
    }

    // MARK: - Weight Growth Curve

    public static func calculateWeightPercentile(
        breedId: String,
        ageInWeeks: Double,
        currentWeightKg: Double
    ) -> WeightPercentileResult {
        let breed = BreedsDatabase.breed(for: breedId)
        let safeWeeks = MathUtils.clamp(ageInWeeks, min: 6.0, max: 520.0)
        let safeWeight = max(0.2, currentWeightKg)

        let minPts = breed.growthCurveByWeek.map { (Double($0.week), $0.minKg) }
        let maxPts = breed.growthCurveByWeek.map { (Double($0.week), $0.maxKg) }

        let expectedMin = MathUtils.roundTo(MathUtils.interpolateCurve(minPts, x: safeWeeks), decimals: 2)
        let expectedMax = MathUtils.roundTo(MathUtils.interpolateCurve(maxPts, x: safeWeeks), decimals: 2)
        let expectedMid = MathUtils.roundTo((expectedMin + expectedMax) / 2.0, decimals: 2)

        let bandHalf = max(0.25, (expectedMax - expectedMin) / 2.0)
        let zScore = (safeWeight - expectedMid) / bandHalf
        let percentile = Int(MathUtils.clamp(50.0 + zScore * 40.0, min: 1.0, max: 99.0).rounded())

        let status: WeightRangeStatus
        if safeWeight < expectedMin * 0.96 {
            status = .belowRange
        } else if safeWeight > expectedMax * 1.04 {
            status = .aboveRange
        } else {
            status = .healthyRange
        }

        let adultMid = (breed.adultMinKg + breed.adultMaxKg) / 2.0
        let growthRatio = expectedMid / max(0.5, adultMid)
        let projectedAdult: Double
        if safeWeeks >= Double(breed.adultAgeWeeks) {
            projectedAdult = MathUtils.roundTo(safeWeight, decimals: 1)
        } else {
            projectedAdult = MathUtils.roundTo(
                MathUtils.clamp(
                    safeWeight / max(0.12, growthRatio),
                    min: breed.adultMinKg * 0.75,
                    max: breed.adultMaxKg * 1.35
                ),
                decimals: 1
            )
        }

        return WeightPercentileResult(
            breedId: breed.id,
            ageInWeeks: safeWeeks,
            currentWeightKg: MathUtils.roundTo(safeWeight, decimals: 2),
            expectedMinKg: expectedMin,
            expectedMaxKg: expectedMax,
            expectedMidKg: expectedMid,
            percentile: percentile,
            status: status,
            projectedAdultWeightKg: projectedAdult,
            curvePoints: breed.growthCurveByWeek
        )
    }

    // MARK: - Nutrition Bridge (delegates to NutritionEngine)

    public static func calculateDailyNutrition(
        weightKg: Double,
        ageInWeeks: Double,
        breedId: String,
        neutered: Bool = false,
        activityLevel: ActivityLevel? = nil,
        kcalPer100g: Int = 370,
        species: PetSpecies? = nil
    ) -> NutritionPlan {
        NutritionEngine.calculatePlan(
            species: species,
            weightKg: weightKg,
            ageInWeeks: ageInWeeks,
            breedId: breedId,
            neutered: neutered,
            activityLevel: activityLevel,
            kcalPer100g: kcalPer100g
        )
    }

    // MARK: - Vet & Sitter Care Passport (Includes Full Administered & Next Due Vaccine Dates)

    public static func buildCarePassport(
        profile: PetProfile,
        vaccineLogs: [VaccineLogEntry],
        preventativeDates: [String: String] = [:],
        preventativeEntries: [String: PreventativeLogEntry] = [:],
        customRecords: [CustomHealthRecord] = [],
        now: Date = Date()
    ) -> CarePassportData {
        let breed = BreedsDatabase.breed(for: profile.breedId)
        let age = profile.ageInWeeks(now: now)
        let isCat = profile.species == .cat
        let stageInfo = lifeStage(ageInWeeks: age, breedId: breed.id, species: profile.species)
        let weightRes = calculateWeightPercentile(breedId: breed.id, ageInWeeks: age, currentWeightKg: profile.currentWeightKg)
        let nutrition = NutritionEngine.calculatePlan(profile: profile, now: now)
        let vaccines = vaccineSchedule(
            birthDateIso: profile.birthDateIso,
            completedLogs: vaccineLogs,
            species: profile.species,
            customRecords: customRecords,
            now: now
        )
        let completed = vaccines.filter { $0.completedDateIso != nil }
        let upcoming = Array(vaccines.filter { $0.status != .completed }.sorted { $0.daysUntilDue < $1.daysUntilDue }.prefix(5))
        let nextEvent = nextUpcomingHealthEvent(
            profile: profile,
            vaccineLogs: vaccineLogs,
            preventativeDates: preventativeDates,
            preventativeEntries: preventativeEntries,
            customRecords: customRecords,
            now: now
        )

        let pottyCadence = isCat
            ? 240
            : Int((Double(PottyEngine.getBaseDaytimePeeMinutes(ageInWeeks: age)) * breed.bladderMultiplier).rounded())
        let maxWake = NapEngine.maxWakeWindowMinutes(ageInWeeks: age, breed: breed)
        let genIso = MathUtils.toIsoDate(now)
        let ageLabelEN = profile.ageDisplay(locale: .en, now: now)
        let ageLabelTR = profile.ageDisplay(locale: .tr, now: now)
        let walkGoal = profile.dailyWalkGoalMinutes

        var linesEN: [String] = [
            "🐾 PAWPULSE COMPANION CARE PASSPORT — \(profile.name.uppercased()) (\(profile.species.label(isTurkish: false).uppercased()))",
            "Breed: \(breed.nameEN) | Age: \(ageLabelEN) (\(stageInfo.labelEN))",
            "Weight: \(String(format: "%.1f", profile.currentWeightKg)) kg (expected \(weightRes.expectedMinKg)–\(weightRes.expectedMaxKg) kg)",
            isCat
                ? "Daily Play Goal: \(walkGoal)m/day (\(profile.dailyPlaySessionsGoal) interactive sessions) • Scoop litter box daily"
                : "Daily Walk Goal: \(walkGoal)m/day (~\(String(format: "%.1f", profile.dailyWalkGoalKm)) km) • Potty every ~\(pottyCadence)m awake",
            "Feeding: \(nutrition.dryFoodGramsPerDay)g dry/day or \(nutrition.wetFoodGramsPerDay)g wet/day (\(nutrition.mealsPerDay)x/day, ~\(nutrition.dailyKcal) kcal)\(profile.foodBrand.isEmpty ? "" : " — \(profile.foodBrand)")",
            "Hydration Target: \(nutrition.dailyWaterMlTarget) ml/day (\(nutrition.dailyWaterMlMin)–\(nutrition.dailyWaterMlMax) ml)"
        ]
        if !profile.allergies.isEmpty { linesEN.append("Allergies/Notes: \(profile.allergies)") }
        if !profile.microchipId.isEmpty { linesEN.append("Microchip: \(profile.microchipId)") }
        if !profile.vetName.isEmpty || !profile.vetPhone.isEmpty {
            linesEN.append("Vet: \([profile.vetName, profile.vetPhone].filter { !$0.isEmpty }.joined(separator: " • "))")
        }
        if !completed.isEmpty {
            let formatted = completed.map { item in
                let given = item.completedDateIso ?? "—"
                return "\(item.code) (given \(given), next \(item.nextDueDateIso))"
            }.joined(separator: "; ")
            linesEN.append("Vaccines Logged: \(formatted)")
        } else {
            linesEN.append("Vaccines Logged: None logged yet")
        }
        if let nextEvent {
            linesEN.append("Next Health Date: \(nextEvent.titleEN) — \(nextEvent.dueDateIso) (\(nextEvent.countdownText(locale: .en)))")
        }
        linesEN.append("Note: \(nonMedicalDisclaimerEN)")

        var linesTR: [String] = [
            "🐾 PATİRİTİM BAKIM PASAPORTU — \(profile.name.uppercased()) (\(profile.species.label(isTurkish: true).uppercased()))",
            "Irk: \(breed.nameTR) | Yaş: \(ageLabelTR) (\(stageInfo.labelTR))",
            "Kilo: \(String(format: "%.1f", profile.currentWeightKg)) kg (beklenen \(weightRes.expectedMinKg)–\(weightRes.expectedMaxKg) kg)",
            isCat
                ? "Günlük Oyun Hedefi: \(walkGoal) dk/gün (\(profile.dailyPlaySessionsGoal) oyun seansı) • Günlük kum temizliği"
                : "Günlük Yürüyüş Hedefi: \(walkGoal) dk/gün (~\(String(format: "%.1f", profile.dailyWalkGoalKm)) km) • Uyanıkken ~\(pottyCadence) dk tuvalet ritmi",
            "Beslenme: Günde \(nutrition.dryFoodGramsPerDay)g kuru veya \(nutrition.wetFoodGramsPerDay)g yaş mama (\(nutrition.mealsPerDay) öğün, ~\(nutrition.dailyKcal) kcal)\(profile.foodBrand.isEmpty ? "" : " — \(profile.foodBrand)")",
            "Günlük Su Hedefi: \(nutrition.dailyWaterMlTarget) ml/gün (\(nutrition.dailyWaterMlMin)–\(nutrition.dailyWaterMlMax) ml)"
        ]
        if !profile.allergies.isEmpty { linesTR.append("Alerji/Notlar: \(profile.allergies)") }
        if !profile.microchipId.isEmpty { linesTR.append("Mikroçip: \(profile.microchipId)") }
        if !profile.vetName.isEmpty || !profile.vetPhone.isEmpty {
            linesTR.append("Veteriner: \([profile.vetName, profile.vetPhone].filter { !$0.isEmpty }.joined(separator: " • "))")
        }
        if !completed.isEmpty {
            let formatted = completed.map { item in
                let given = item.completedDateIso ?? "—"
                return "\(item.code) (yapıldı: \(given), sonraki: \(item.nextDueDateIso))"
            }.joined(separator: "; ")
            linesTR.append("Kayıtlı Aşılar: \(formatted)")
        } else {
            linesTR.append("Kayıtlı Aşılar: Henüz kayıt yok")
        }
        if let nextEvent {
            linesTR.append("Sıradaki Sağlık Tarihi: \(nextEvent.titleTR) — \(nextEvent.dueDateIso) (\(nextEvent.countdownText(locale: .tr)))")
        }
        linesTR.append("Not: \(nonMedicalDisclaimerTR)")

        return CarePassportData(
            generatedAtIso: genIso,
            species: profile.species,
            puppyName: profile.name,
            breedNameEN: breed.nameEN,
            breedNameTR: breed.nameTR,
            ageInWeeks: age,
            lifeStage: stageInfo,
            currentWeightKg: profile.currentWeightKg,
            weightStatus: weightRes.status,
            microchipId: profile.microchipId,
            vetName: profile.vetName,
            vetPhone: profile.vetPhone,
            allergies: profile.allergies,
            foodBrand: profile.foodBrand,
            nutrition: nutrition,
            dailyWalkOrPlayMinutes: walkGoal,
            pottyCadenceMinutes: pottyCadence,
            maxWakeWindowMinutes: maxWake,
            completedVaccines: completed,
            upcomingVaccines: upcoming,
            nextHealthEvent: nextEvent,
            shareTextEN: linesEN.joined(separator: "\n"),
            shareTextTR: linesTR.joined(separator: "\n")
        )
    }
}
