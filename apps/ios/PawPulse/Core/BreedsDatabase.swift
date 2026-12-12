import Foundation

// MARK: - 76-Breed Veterinary Dog (50) & Cat (26) Database (100% On-Device)

public enum BreedsDatabase {
    public static let defaultBreedId = "golden_retriever"
    public static let defaultDogBreedId = "golden_retriever"
    public static let defaultCatBreedId = "tekir_dsh"

    public static func defaultBreedId(for species: PetSpecies) -> String {
        species == .cat ? defaultCatBreedId : defaultDogBreedId
    }

    private static let dogGrowthFractions: [SizeClass: [(Int, Double)]] = [
        .toy: [(8, 0.28), (12, 0.44), (16, 0.60), (20, 0.74), (26, 0.87), (36, 0.96), (52, 1.0), (78, 1.0)],
        .small: [(8, 0.24), (12, 0.39), (16, 0.54), (20, 0.68), (26, 0.82), (36, 0.93), (52, 1.0), (78, 1.0)],
        .medium: [(8, 0.20), (12, 0.33), (16, 0.47), (20, 0.60), (26, 0.74), (36, 0.87), (52, 0.98), (78, 1.0)],
        .large: [(8, 0.16), (12, 0.28), (16, 0.41), (20, 0.54), (26, 0.68), (36, 0.82), (52, 0.94), (78, 1.0)],
        .giant: [(8, 0.13), (12, 0.23), (16, 0.35), (20, 0.47), (26, 0.61), (36, 0.76), (52, 0.90), (78, 1.0)]
    ]

    private static let catGrowthFractions: [SizeClass: [(Int, Double)]] = [
        .toy: [(8, 0.22), (12, 0.35), (16, 0.49), (20, 0.62), (26, 0.78), (36, 0.92), (52, 1.0), (78, 1.0)],
        .small: [(8, 0.20), (12, 0.32), (16, 0.46), (20, 0.58), (26, 0.74), (36, 0.89), (52, 1.0), (78, 1.0)],
        .medium: [(8, 0.18), (12, 0.30), (16, 0.43), (20, 0.55), (26, 0.70), (36, 0.86), (52, 0.97), (78, 1.0)],
        .large: [(8, 0.15), (12, 0.25), (16, 0.36), (20, 0.48), (26, 0.62), (36, 0.78), (52, 0.90), (78, 1.0)],
        .giant: [(8, 0.14), (12, 0.23), (16, 0.34), (20, 0.45), (26, 0.58), (36, 0.73), (52, 0.86), (78, 1.0)]
    ]

    private static func buildGrowthCurve(
        species: PetSpecies,
        sizeClass: SizeClass,
        adultMinKg: Double,
        adultMaxKg: Double
    ) -> [GrowthPoint] {
        let table = species == .cat ? catGrowthFractions : dogGrowthFractions
        return (table[sizeClass] ?? []).map { week, fraction in
            GrowthPoint(
                week: week,
                minKg: max(0.3, MathUtils.roundTo(adultMinKg * fraction, decimals: 1)),
                maxKg: max(0.5, MathUtils.roundTo(adultMaxKg * fraction, decimals: 1))
            )
        }
    }

    private static func makeDogBreed(
        id: String,
        nameEN: String,
        nameTR: String,
        aliases: [String],
        sizeClass: SizeClass,
        bladderMultiplier: Double,
        wakeWindowMultiplier: Double,
        adultMinKg: Double,
        adultMaxKg: Double,
        pottyDifficulty: PottyDifficulty,
        activityLevel: ActivityLevel,
        breedTipEN: String,
        breedTipTR: String
    ) -> BreedInfo {
        let exerciseMin: Int
        let walkKm: Double
        let playSessions: Int
        let energyMult: Double
        switch (activityLevel, sizeClass) {
        case (.low, .toy), (.low, .small):
            exerciseMin = 30; walkKm = 1.8; playSessions = 2; energyMult = 0.88
        case (.low, _):
            exerciseMin = 35; walkKm = 2.2; playSessions = 2; energyMult = 0.90
        case (.moderate, .toy), (.moderate, .small):
            exerciseMin = 40; walkKm = 2.6; playSessions = 2; energyMult = 1.0
        case (.moderate, _):
            exerciseMin = 50; walkKm = 3.5; playSessions = 2; energyMult = 1.05
        case (.high, .toy), (.high, .small):
            exerciseMin = 55; walkKm = 3.6; playSessions = 3; energyMult = 1.15
        case (.high, _):
            exerciseMin = 70; walkKm = 5.0; playSessions = 3; energyMult = 1.22
        }

        let coatEN: String
        let coatTR: String
        switch sizeClass {
        case .toy:
            coatEN = "Brush 3x/week & protect paws in cold rain"
            coatTR = "Haftada 3 kez tarama, soğuk ve yağmurda pati koruması"
        case .small:
            coatEN = "Weekly brush, ear wipe & monthly nail trim"
            coatTR = "Haftalık tarama, kulak temizliği ve aylık tırnak bakımı"
        case .medium:
            coatEN = "2x/week coat brush + active paw pad checks"
            coatTR = "Haftada 2 kez tüy bakımı + yürüyüş sonrası pati kontrolü"
        case .large:
            coatEN = "Regular undercoat brushing + joint-friendly surfaces"
            coatTR = "Düzenli alt tüy taraması + eklem dostu yürüyüş zemini"
        case .giant:
            coatEN = "Deep coat brush + slow paced walks after meals"
            coatTR = "Derin tüy bakımı + yemek sonrası sakin ve yavaş yürüyüş"
        }

        return BreedInfo(
            id: id,
            species: .dog,
            nameEN: nameEN,
            nameTR: nameTR,
            aliases: aliases,
            sizeClass: sizeClass,
            bladderMultiplier: bladderMultiplier,
            wakeWindowMultiplier: wakeWindowMultiplier,
            adultMinKg: adultMinKg,
            adultMaxKg: adultMaxKg,
            adultAgeWeeks: sizeClass.adultAgeWeeks,
            growthCurveByWeek: buildGrowthCurve(species: .dog, sizeClass: sizeClass, adultMinKg: adultMinKg, adultMaxKg: adultMaxKg),
            pottyDifficulty: pottyDifficulty,
            activityLevel: activityLevel,
            dailyExerciseMinutes: exerciseMin,
            dailyWalkKm: walkKm,
            dailyPlaySessions: playSessions,
            energyMultiplier: energyMult,
            coatCareTraitEN: coatEN,
            coatCareTraitTR: coatTR,
            breedTipEN: breedTipEN,
            breedTipTR: breedTipTR
        )
    }

    private static func makeCatBreed(
        id: String,
        nameEN: String,
        nameTR: String,
        aliases: [String],
        sizeClass: SizeClass,
        adultMinKg: Double,
        adultMaxKg: Double,
        adultAgeWeeks: Int = 52,
        activityLevel: ActivityLevel,
        dailyPlayMinutes: Int,
        dailyPlaySessions: Int,
        energyMultiplier: Double,
        coatCareTraitEN: String,
        coatCareTraitTR: String,
        breedTipEN: String,
        breedTipTR: String
    ) -> BreedInfo {
        BreedInfo(
            id: id,
            species: .cat,
            nameEN: nameEN,
            nameTR: nameTR,
            aliases: aliases,
            sizeClass: sizeClass,
            bladderMultiplier: 1.0,
            wakeWindowMultiplier: energyMultiplier,
            adultMinKg: adultMinKg,
            adultMaxKg: adultMaxKg,
            adultAgeWeeks: adultAgeWeeks,
            growthCurveByWeek: buildGrowthCurve(species: .cat, sizeClass: sizeClass, adultMinKg: adultMinKg, adultMaxKg: adultMaxKg),
            pottyDifficulty: .easy,
            activityLevel: activityLevel,
            dailyExerciseMinutes: dailyPlayMinutes,
            dailyWalkKm: 0.0,
            dailyPlaySessions: dailyPlaySessions,
            energyMultiplier: energyMultiplier,
            coatCareTraitEN: coatCareTraitEN,
            coatCareTraitTR: coatCareTraitTR,
            breedTipEN: breedTipEN,
            breedTipTR: breedTipTR
        )
    }

    public static let dogBreeds: [BreedInfo] = [
        makeDogBreed(id: "chihuahua", nameEN: "Chihuahua", nameTR: "Chihuahua (Şivava)", aliases: ["chi", "teacup chihuahua", "sivava"], sizeClass: .toy, bladderMultiplier: 0.75, wakeWindowMultiplier: 0.9, adultMinKg: 1.8, adultMaxKg: 3.0, pottyDifficulty: .challenging, activityLevel: .low, breedTipEN: "Tiny bladder plus cold sensitivity means rainy days trigger refusals—use a covered potty spot and high-value treats.", breedTipTR: "Küçük mesanesi ve soğuğa hassasiyeti nedeniyle yağmurlu günlerde dışarı çıkmak istemeyebilir; korunaklı bir alan ve ödül maması kullanın."),
        makeDogBreed(id: "pomeranian", nameEN: "Pomeranian", nameTR: "Pomeranian (Boo)", aliases: ["pom", "boo", "spitz"], sizeClass: .toy, bladderMultiplier: 0.78, wakeWindowMultiplier: 0.92, adultMinKg: 1.9, adultMaxKg: 3.5, pottyDifficulty: .challenging, activityLevel: .moderate, breedTipEN: "Smart but tiny—take them out immediately after excited barking or visitors arrive to prevent happy-pee puddles.", breedTipTR: "Zeki ama çok küçük mesaneli; misafir geldiğinde veya heyecanlı havlama sonrası hemen tuvalete çıkararak heyecan çişini önleyin."),
        makeDogBreed(id: "yorkshire_terrier", nameEN: "Yorkshire Terrier", nameTR: "Yorkshire Terrier (Yorkie)", aliases: ["yorkie", "york"], sizeClass: .toy, bladderMultiplier: 0.78, wakeWindowMultiplier: 0.94, adultMinKg: 2.0, adultMaxKg: 3.5, pottyDifficulty: .challenging, activityLevel: .moderate, breedTipEN: "Yorkies are notorious stealth indoor peers behind sofas. Keep them tethered or in a playpen until empty.", breedTipTR: "Yorkieler koltuk arkasına gizlice çiş yapmaya yatkındır. Tuvaletini yapana kadar gözetim altında veya oyun parkında tutun."),
        makeDogBreed(id: "toy_poodle", nameEN: "Toy Poodle", nameTR: "Toy Poodle (Kaniş)", aliases: ["poodle toy", "kanis", "teacup poodle"], sizeClass: .toy, bladderMultiplier: 0.82, wakeWindowMultiplier: 0.95, adultMinKg: 2.5, adultMaxKg: 4.5, pottyDifficulty: .moderate, activityLevel: .moderate, breedTipEN: "Learns potty bells faster than almost any toy breed—hang a bell at nose height and chime it every exit.", breedTipTR: "Tuvalet zilini neredeyse tüm küçük ırklardan daha hızlı öğrenir; burun hizasına zil asın ve her çıkışta çalın."),
        makeDogBreed(id: "maltese", nameEN: "Maltese", nameTR: "Maltese Terrier", aliases: ["maltiz", "maltese terrier"], sizeClass: .toy, bladderMultiplier: 0.8, wakeWindowMultiplier: 0.9, adultMinKg: 2.5, adultMaxKg: 4.0, pottyDifficulty: .challenging, activityLevel: .low, breedTipEN: "Strict 45-minute outings early on prevent sneaky rug habits; reward the exact second they finish on grass.", breedTipTR: "İlk haftalarda 45 dakikalık sık çıkışlar halı alışkanlığını önler; çime yaptığı an anında ödüllendirin."),
        makeDogBreed(id: "shih_tzu", nameEN: "Shih Tzu", nameTR: "Shih Tzu", aliases: ["shihtzu", "shitzu"], sizeClass: .toy, bladderMultiplier: 0.84, wakeWindowMultiplier: 0.9, adultMinKg: 4.0, adultMaxKg: 7.2, pottyDifficulty: .challenging, activityLevel: .low, breedTipEN: "Stubborn charmers who hate damp grass—keep a dry patio turf patch or towel dry paws right after success.", breedTipTR: "Islak çimden hoşlanmayan inatçı bir ırktır; kuru bir alan seçin ve başarı sonrası patilerini kurulayıp ödüllendirin."),
        makeDogBreed(id: "papillon", nameEN: "Papillon", nameTR: "Papillon", aliases: ["butterfly dog"], sizeClass: .toy, bladderMultiplier: 0.82, wakeWindowMultiplier: 0.96, adultMinKg: 3.0, adultMaxKg: 4.8, pottyDifficulty: .moderate, activityLevel: .high, breedTipEN: "High energy burns through wake windows fast—watch for frantic zoomies as your cue for an enforced crate nap.", breedTipTR: "Yüksek enerjisi nedeniyle uyanıklık penceresi hızla dolar; ani ev içi koşturmalar zorunlu kafes uykusu sinyalidir."),
        makeDogBreed(id: "havanese", nameEN: "Havanese", nameTR: "Havanese", aliases: ["havana"], sizeClass: .toy, bladderMultiplier: 0.84, wakeWindowMultiplier: 0.94, adultMinKg: 3.5, adultMaxKg: 6.0, pottyDifficulty: .moderate, activityLevel: .moderate, breedTipEN: "Velcro companion—walk out onto the grass WITH them instead of standing at the doorway, or they will just wait for you.", breedTipTR: "Size yapışık bir dosttur; kapıda beklemek yerine çime onunla birlikte yürüyün, yoksa tuvalet yerine sizi bekler."),
        makeDogBreed(id: "maltipoo", nameEN: "Maltipoo", nameTR: "Maltipoo", aliases: ["maltese poodle"], sizeClass: .toy, bladderMultiplier: 0.82, wakeWindowMultiplier: 0.94, adultMinKg: 2.7, adultMaxKg: 5.5, pottyDifficulty: .moderate, activityLevel: .moderate, breedTipEN: "Super sensitive to tone—never scold indoor mistakes or they will start hiding when they need to go.", breedTipTR: "Ses tonuna çok duyarlıdır; ev içi kazalarda asla azarlamayın, aksi halde tuvaleti geldiğinde saklanmaya başlar."),
        makeDogBreed(id: "bichon_frise", nameEN: "Bichon Frise", nameTR: "Bichon Frise", aliases: ["bichon"], sizeClass: .toy, bladderMultiplier: 0.84, wakeWindowMultiplier: 0.94, adultMinKg: 4.5, adultMaxKg: 7.5, pottyDifficulty: .challenging, activityLevel: .moderate, breedTipEN: "Crate training is your secret weapon for Bichons—use a snug divider so the sleeping zone stays spotless.", breedTipTR: "Bichonlarda kafes eğitimi en etkili yöntemdir; uyku alanını temiz tutmak için kafes bölücü kullanın."),
        makeDogBreed(id: "french_bulldog", nameEN: "French Bulldog", nameTR: "French Bulldog (Fransız Bulldog)", aliases: ["frenchie", "fransiz bulldog"], sizeClass: .small, bladderMultiplier: 0.9, wakeWindowMultiplier: 0.92, adultMinKg: 8.0, adultMaxKg: 13.0, pottyDifficulty: .challenging, activityLevel: .low, breedTipEN: "Frenchies take a few extra weeks to lock in consistency. Pair crate naps with ultra-short, calm potty outings in warm weather.", breedTipTR: "Frenchielerde tam alışkanlık birkaç hafta daha uzun sürebilir. Kafes uykularını sıcak havalarda kısa ve sakin çıkışlarla birleştirin."),
        makeDogBreed(id: "dachshund", nameEN: "Dachshund", nameTR: "Dachshund (Sosis Köpek)", aliases: ["wiener", "doxie", "sosis", "teckel"], sizeClass: .small, bladderMultiplier: 0.86, wakeWindowMultiplier: 0.95, adultMinKg: 4.5, adultMaxKg: 11.0, pottyDifficulty: .challenging, activityLevel: .moderate, breedTipEN: "Protect their long spine: carry them down stairs for potty dashes and use a puppy raincoat when grass is wet.", breedTipTR: "Uzun omurgasını koruyun: tuvalet koşularında merdivenlerden kucağınızda indirin ve yağmurda yağmurluk kullanın."),
        makeDogBreed(id: "pembroke_corgi", nameEN: "Pembroke Welsh Corgi", nameTR: "Pembroke Welsh Corgi", aliases: ["corgi", "welsh corgi"], sizeClass: .small, bladderMultiplier: 0.94, wakeWindowMultiplier: 1.0, adultMinKg: 10.0, adultMaxKg: 13.5, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "Food-obsessed herding genius! A single kibble jackpot on grass builds rock-solid potty habits, but watch ankle nipping when overtired.", breedTipTR: "Ödül mamasına bayılan zeki bir çoban köpeğidir; çimde küçük bir ödül mucize yaratır. Yorulduğunda bilek ısırmalarına dikkat!"),
        makeDogBreed(id: "cavapoo", nameEN: "Cavapoo", nameTR: "Cavapoo", aliases: ["cavoodle"], sizeClass: .small, bladderMultiplier: 0.9, wakeWindowMultiplier: 0.96, adultMinKg: 5.5, adultMaxKg: 10.5, pottyDifficulty: .easy, activityLevel: .moderate, breedTipEN: "Eager to please and loves routine—stick to identical morning wake and bedtime water cutoff times.", breedTipTR: "Memnun etmeye hevesli ve rutini sever; sabah uyanma ve akşam su kesme saatlerini her gün sabit tutun."),
        makeDogBreed(id: "cavalier_king_charles", nameEN: "Cavalier King Charles Spaniel", nameTR: "Cavalier King Charles Spaniel", aliases: ["cavalier", "ckcs", "king charles"], sizeClass: .small, bladderMultiplier: 0.9, wakeWindowMultiplier: 0.93, adultMinKg: 5.5, adultMaxKg: 8.5, pottyDifficulty: .moderate, activityLevel: .moderate, breedTipEN: "Gets easily distracted sniffing leaves outside—wait an extra 3 minutes after pee #1 for a double-empty.", breedTipTR: "Dışarıda yaprak koklarken dikkati kolay dağılır; ilk çişten sonra tamamen boşalması için 3 dakika daha bekleyin."),
        makeDogBreed(id: "pug", nameEN: "Pug", nameTR: "Pug (Mops)", aliases: ["mops"], sizeClass: .small, bladderMultiplier: 0.9, wakeWindowMultiplier: 0.9, adultMinKg: 6.3, adultMaxKg: 8.5, pottyDifficulty: .challenging, activityLevel: .low, breedTipEN: "Pugs live for snacks—keep training treats tiny (1–2 kcal) so potty rewards do not push weight above breed range.", breedTipTR: "Puglar atıştırmalığa bayılır; kilo kontrolü için tuvalet ödüllerini çok küçük parçalar halinde verin."),
        makeDogBreed(id: "jack_russell", nameEN: "Jack Russell Terrier", nameTR: "Jack Russell Terrier", aliases: ["jrt", "parson russell"], sizeClass: .small, bladderMultiplier: 0.93, wakeWindowMultiplier: 1.05, adultMinKg: 5.5, adultMaxKg: 8.2, pottyDifficulty: .moderate, activityLevel: .high, breedTipEN: "Never runs out of adrenaline on their own—enforced dark-crate naps with pink noise prevent evening Landshark chaos.", breedTipTR: "Kendi kendine asla yorulup uyumaz; pembe gürültü eşliğinde karanlık kafes uykuları akşam ısırma krizlerini bitirir."),
        makeDogBreed(id: "beagle", nameEN: "Beagle", nameTR: "Beagle", aliases: ["beagle hound"], sizeClass: .small, bladderMultiplier: 0.96, wakeWindowMultiplier: 1.0, adultMinKg: 9.0, adultMaxKg: 13.5, pottyDifficulty: .moderate, activityLevel: .high, breedTipEN: "Nose-driven explorers forget to pee while tracking scents! Keep potty trips boring on a short leash until they go, THEN sniff.", breedTipTR: "Koku peşinde koşarken çiş yapmayı unutur! Tuvalet çıkışlarını kısa tasmayla sakin tutun, yaptıktan sonra koklama ödülü verin."),
        makeDogBreed(id: "miniature_schnauzer", nameEN: "Miniature Schnauzer", nameTR: "Minyatür Schnauzer", aliases: ["mini schnauzer", "schnauzer"], sizeClass: .small, bladderMultiplier: 0.94, wakeWindowMultiplier: 0.98, adultMinKg: 5.5, adultMaxKg: 9.0, pottyDifficulty: .easy, activityLevel: .moderate, breedTipEN: "Clever schedule lovers who quickly learn a verbal potty cue like \"go hurry\" within 10 days.", breedTipTR: "Düzeni çok seven zeki bir ırktır; \"çiş yap\" gibi sözlü bir komutu 10 gün içinde hızla kavrar."),
        makeDogBreed(id: "miniature_poodle", nameEN: "Miniature Poodle", nameTR: "Minyatür Poodle (Orta Kaniş)", aliases: ["mini poodle"], sizeClass: .small, bladderMultiplier: 0.95, wakeWindowMultiplier: 0.98, adultMinKg: 5.5, adultMaxKg: 8.5, pottyDifficulty: .easy, activityLevel: .moderate, breedTipEN: "Mental puzzle feeders burn energy safely without triggering wild post-play pee emergencies.", breedTipTR: "Zeka oyuncaklarıyla beslenme enerjisini sakin şekilde atmasını sağlar ve oyun sonrası ani çiş kazalarını azaltır."),
        makeDogBreed(id: "boston_terrier", nameEN: "Boston Terrier", nameTR: "Boston Terrier", aliases: ["boston"], sizeClass: .small, bladderMultiplier: 0.92, wakeWindowMultiplier: 0.96, adultMinKg: 6.5, adultMaxKg: 11.0, pottyDifficulty: .moderate, activityLevel: .moderate, breedTipEN: "Zoomie bursts spike bladder pressure—always pause play at minute 10 for a quick grass check.", breedTipTR: "Ani koşturma atakları mesane basıncını artırır; oyunun 10. dakikasında mutlaka kısa bir tuvalet molası verin."),
        makeDogBreed(id: "mixed_small", nameEN: "Mixed Breed (Small)", nameTR: "Melez (Küçük Irk)", aliases: ["mix small", "mutt small", "shelter small", "barinak kucuk", "melez kucuk"], sizeClass: .small, bladderMultiplier: 0.92, wakeWindowMultiplier: 0.96, adultMinKg: 5.0, adultMaxKg: 11.0, pottyDifficulty: .moderate, activityLevel: .moderate, breedTipEN: "Every rescue mix is unique—log your first 12 trips so SweetSpot auto-calibrates to your pup's real bladder rhythm.", breedTipTR: "Her melez yavru benzersizdir; ilk 12 çıkışı kaydedin ki sistem yavrunuzun gerçek mesane ritmine otomatik kalibre olsun."),
        makeDogBreed(id: "border_collie", nameEN: "Border Collie", nameTR: "Border Collie", aliases: ["collie", "bc"], sizeClass: .medium, bladderMultiplier: 1.04, wakeWindowMultiplier: 1.08, adultMinKg: 14.0, adultMaxKg: 21.0, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "Picks up potty rules in days, but WILL herd ankles if overtired. Enforced quiet naps are non-negotiable.", breedTipTR: "Tuvalet kurallarını günler içinde öğrenir ama yorulduğunda ayak bileklerinizi güder. Zorunlu sessiz uykular şarttır."),
        makeDogBreed(id: "australian_shepherd", nameEN: "Australian Shepherd", nameTR: "Avustralya Çoban Köpeği (Aussie)", aliases: ["aussie", "mini aussie"], sizeClass: .medium, bladderMultiplier: 1.05, wakeWindowMultiplier: 1.06, adultMinKg: 18.0, adultMaxKg: 28.0, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "Classic Velociraptor/Landshark phase at 10–18 weeks! Respect the 1-hour-up, 2-hour-down nap curve religiously.", breedTipTR: "10–18 haftalık dönemde tam bir \"Köpekbalığı\" evresi yaşar! 1 saat uyanık, 2 saat uyku kuralına sıkı sıkıya uyun."),
        makeDogBreed(id: "shiba_inu", nameEN: "Shiba Inu", nameTR: "Shiba Inu", aliases: ["shiba", "doge"], sizeClass: .medium, bladderMultiplier: 1.05, wakeWindowMultiplier: 1.0, adultMinKg: 8.0, adultMaxKg: 11.5, pottyDifficulty: .easy, activityLevel: .moderate, breedTipEN: "Naturally fastidious like cats—they often refuse to soil near their home and prefer walking 1–2 blocks away to go.", breedTipTR: "Kediler kadar temizlik düşkünüdür; evin hemen önünü kirletmek istemeyebilir, birkaç adım uzaklaşmayı tercih eder."),
        makeDogBreed(id: "cocker_spaniel", nameEN: "Cocker Spaniel", nameTR: "Cocker Spaniel", aliases: ["cocker", "english cocker", "american cocker"], sizeClass: .medium, bladderMultiplier: 0.98, wakeWindowMultiplier: 0.98, adultMinKg: 11.0, adultMaxKg: 15.0, pottyDifficulty: .moderate, activityLevel: .moderate, breedTipEN: "Prone to submissive/excitement dribbles during greetings—keep hellos calm and low-key until after a potty trip.", breedTipTR: "Karşılamalarda heyecan damlatmasına yatkındır; tuvalete çıkana kadar eve gelişleri sakin ve düşük enerjili tutun."),
        makeDogBreed(id: "english_bulldog", nameEN: "English Bulldog", nameTR: "İngiliz Bulldog", aliases: ["bulldog", "british bulldog"], sizeClass: .medium, bladderMultiplier: 1.0, wakeWindowMultiplier: 0.88, adultMinKg: 18.0, adultMaxKg: 25.0, pottyDifficulty: .challenging, activityLevel: .low, breedTipEN: "Heavy sleepers who need extra patience walking outside—wake them gently and keep outings cool and shaded.", breedTipTR: "Derin uyurlar ve dışarı çıkarken ekstra sabır isterler; nazikçe uyandırın ve serin gölge alanları tercih edin."),
        makeDogBreed(id: "siberian_husky", nameEN: "Siberian Husky", nameTR: "Sibirya Kurdu (Husky)", aliases: ["husky", "sibirya kurdu"], sizeClass: .medium, bladderMultiplier: 1.06, wakeWindowMultiplier: 1.08, adultMinKg: 16.0, adultMaxKg: 27.0, pottyDifficulty: .moderate, activityLevel: .high, breedTipEN: "Independent and vocal—they may protest crate bedtime for 5 minutes before settling. Use pink noise and never let them out mid-howl.", breedTipTR: "Bağımsız ve seslidir; kafes saatinde birkaç dakika itiraz edebilir. Pembe gürültü açın ve sakinleşmeden kapıyı açmayın."),
        makeDogBreed(id: "samoyed", nameEN: "Samoyed", nameTR: "Samoyed", aliases: ["sammy", "cloud"], sizeClass: .medium, bladderMultiplier: 1.06, wakeWindowMultiplier: 1.04, adultMinKg: 17.0, adultMaxKg: 29.0, pottyDifficulty: .moderate, activityLevel: .high, breedTipEN: "Thick double coats make them drink heavily in warm rooms—log every big water session so SweetSpot pulls the timer forward.", breedTipTR: "Kalın kürkü nedeniyle sıcak odalarda çok su içer; her su içişini kaydedin ki sayaç tuvalet saatini öne çeksin."),
        makeDogBreed(id: "mini_goldendoodle", nameEN: "Mini Goldendoodle", nameTR: "Mini Goldendoodle", aliases: ["mini doodle", "goldendoodle mini"], sizeClass: .medium, bladderMultiplier: 1.0, wakeWindowMultiplier: 1.0, adultMinKg: 11.0, adultMaxKg: 18.0, pottyDifficulty: .easy, activityLevel: .moderate, breedTipEN: "Super quick learners with the potty bell—just watch that they do not ring it purely for backyard fetch!", breedTipTR: "Tuvalet zilini çok hızlı kavrar; ancak bahçede oyun oynamak için zili suistimal etmemesi için tasmayla çıkarın."),
        makeDogBreed(id: "staffordshire_bull", nameEN: "Staffordshire Bull Terrier", nameTR: "Staffordshire Bull Terrier (Staffy)", aliases: ["staffy", "pitbull mix", "amstaff"], sizeClass: .medium, bladderMultiplier: 1.03, wakeWindowMultiplier: 1.02, adultMinKg: 12.0, adultMaxKg: 17.5, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "Strong chewers during teething—swap fingers for a chilled rubber chew immediately when Landshark mode hits.", breedTipTR: "Diş çıkarma döneminde güçlü çiğneyicilerdir; Köpekbalığı modu başladığında eliniz yerine soğutulmuş çiğneme oyuncağı verin."),
        makeDogBreed(id: "vizsla", nameEN: "Vizsla", nameTR: "Vizsla (Macar Puanteri)", aliases: ["hungarian vizsla"], sizeClass: .medium, bladderMultiplier: 1.06, wakeWindowMultiplier: 1.08, adultMinKg: 20.0, adultMaxKg: 28.0, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "Ultra-athletic Velcro pups—keep naps cozy with a blanket in a covered crate so they truly switch off.", breedTipTR: "Çok atletik ve insana bağlıdır; gerçekten dinlenebilmesi için üstü örtülü sıcak bir kafeste uyku rutini kurun."),
        makeDogBreed(id: "mixed_medium", nameEN: "Mixed Breed (Medium)", nameTR: "Melez (Orta Irk)", aliases: ["mix medium", "mutt medium", "shelter medium", "barinak orta", "melez orta"], sizeClass: .medium, bladderMultiplier: 1.02, wakeWindowMultiplier: 1.0, adultMinKg: 12.0, adultMaxKg: 24.0, pottyDifficulty: .moderate, activityLevel: .moderate, breedTipEN: "Great balance of bladder capacity and adaptability—consistency across all family members via Pack Sync speeds training up.", breedTipTR: "Dengeli mesane kapasitesi ve uyumuyla öne çıkar; Aile Senkronizasyonu ile herkes aynı rutini izlerse eğitim hızlanır."),
        makeDogBreed(id: "golden_retriever", nameEN: "Golden Retriever", nameTR: "Golden Retriever", aliases: ["golden", "goldie"], sizeClass: .large, bladderMultiplier: 1.12, wakeWindowMultiplier: 1.02, adultMinKg: 25.0, adultMaxKg: 34.0, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "Mouthy lovebugs who gulp water fast! Always log big water drinks—their 15-minute post-drink potty clock is uncannily accurate.", breedTipTR: "Suyu hızla içen sevgi dolu dostlardır! Her su içişini kaydedin; su sonrası 15 dakikalık tuvalet sayacı neredeyse şaşmaz."),
        makeDogBreed(id: "labrador_retriever", nameEN: "Labrador Retriever", nameTR: "Labrador Retriever", aliases: ["lab", "labrador"], sizeClass: .large, bladderMultiplier: 1.12, wakeWindowMultiplier: 1.04, adultMinKg: 25.0, adultMaxKg: 36.0, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "Food-driven superstars—use part of their measured daily kibble as outdoor potty jackpots and watch weight growth curves closely.", breedTipTR: "Yemeğe odaklı şampiyonlar! Günlük mama hakkından ayırdığınız taneleri dış mekan ödülü yapın ve kilo eğrisini takip edin."),
        makeDogBreed(id: "german_shepherd", nameEN: "German Shepherd", nameTR: "Alman Çoban Köpeği (Alman Kurdu)", aliases: ["gsd", "alman kurdu", "alsatian"], sizeClass: .large, bladderMultiplier: 1.14, wakeWindowMultiplier: 1.06, adultMinKg: 26.0, adultMaxKg: 40.0, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "Famous \"Landshark\" nippers between 8–18 weeks! Overtiredness triggers 80% of frantic biting—enforce structured crate naps.", breedTipTR: "8–18 haftalık dönemde meşhur \"Köpekbalığı\" ısırmaları görülür! Aşırı yorgunluk ısırmaların %80'ini tetikler; düzenli uyku şarttır."),
        makeDogBreed(id: "standard_poodle", nameEN: "Standard Poodle", nameTR: "Standart Poodle (Büyük Kaniş)", aliases: ["poodle", "spoo"], sizeClass: .large, bladderMultiplier: 1.12, wakeWindowMultiplier: 1.02, adultMinKg: 20.0, adultMaxKg: 32.0, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "Fastest potty learners in the large class—pair a crisp clicker mark with outdoor success and they will signal at the door early.", breedTipTR: "Büyük ırklar arasında tuvalet eğitimini en hızlı kapanlardandır; dışarıdaki başarıyı kliker ile işaretleyin."),
        makeDogBreed(id: "goldendoodle", nameEN: "Goldendoodle", nameTR: "Goldendoodle", aliases: ["doodle", "standard goldendoodle"], sizeClass: .large, bladderMultiplier: 1.1, wakeWindowMultiplier: 1.04, adultMinKg: 23.0, adultMaxKg: 34.0, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "High social energy means they forget to empty fully when excited—stand still like a tree for 3 quiet minutes on potty breaks.", breedTipTR: "Heyecanlı yapıları nedeniyle dışarıda tamamen boşalmayı unutabilirler; tuvalet molasında 3 dakika sakin ve sabit bekleyin."),
        makeDogBreed(id: "rottweiler", nameEN: "Rottweiler", nameTR: "Rottweiler", aliases: ["rottie", "rot"], sizeClass: .large, bladderMultiplier: 1.16, wakeWindowMultiplier: 1.0, adultMinKg: 36.0, adultMaxKg: 54.0, pottyDifficulty: .easy, activityLevel: .moderate, breedTipEN: "Steady and calm with strong bladder capacity—keep growth slow and steady inside the breed curve to protect developing hips.", breedTipTR: "Sakin yapısı ve güçlü mesanesiyle rutine hızla uyar; kalça sağlığı için büyümesini ideal ırk eğrisinde tutun."),
        makeDogBreed(id: "boxer", nameEN: "Boxer", nameTR: "Boxer", aliases: ["german boxer"], sizeClass: .large, bladderMultiplier: 1.1, wakeWindowMultiplier: 1.06, adultMinKg: 25.0, adultMaxKg: 34.0, pottyDifficulty: .moderate, activityLevel: .high, breedTipEN: "Bouncy clowns who play hard and crash hard—expect an urgent pee within 10 minutes after every tug session.", breedTipTR: "Enerjik ve oyunbazdır; her çekişme oyunundan sonraki 10 dakika içinde acil çiş ihtiyacı bekleyin."),
        makeDogBreed(id: "doberman", nameEN: "Doberman Pinscher", nameTR: "Doberman", aliases: ["dobie", "dobermann"], sizeClass: .large, bladderMultiplier: 1.14, wakeWindowMultiplier: 1.05, adultMinKg: 30.0, adultMaxKg: 44.0, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "Sleek coats get chilly during 3 AM outings—slip on a quick fleece coat in winter so they focus on going instead of shivering.", breedTipTR: "Kısa tüylü olduğu için gece çıkışlarında üşüyebilir; kışın ince bir kazak giydirirseniz titremeden hemen tuvaletini yapar."),
        makeDogBreed(id: "belgian_malinois", nameEN: "Belgian Malinois", nameTR: "Belçika Malinois", aliases: ["malinois", "maligator"], sizeClass: .large, bladderMultiplier: 1.12, wakeWindowMultiplier: 1.12, adultMinKg: 22.0, adultMaxKg: 34.0, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "Nicknamed \"Maligator\" for a reason! Teach an off-switch early via strict crate nap schedules and pink noise.", breedTipTR: "Yüksek dürtü ve dişleme dönemine sahiptir; kafes uyku rutini ve pembe gürültü ile erken yaşta sakinleşme öğretin."),
        makeDogBreed(id: "weimaraner", nameEN: "Weimaraner", nameTR: "Weimaraner", aliases: ["weim", "gray ghost"], sizeClass: .large, bladderMultiplier: 1.13, wakeWindowMultiplier: 1.06, adultMinKg: 25.0, adultMaxKg: 40.0, pottyDifficulty: .easy, activityLevel: .high, breedTipEN: "Sensitive and deeply bonded—build gradual crate comfort from Day 1 with warm heartbeat sound during naps.", breedTipTR: "Hassas ve sahibine çok düşkündür; ilk günden kalp atışı sesiyle kafeste huzurlu uyku alışkanlığı kazandırın."),
        makeDogBreed(id: "mixed_large", nameEN: "Mixed Breed (Large)", nameTR: "Melez (Büyük Irk)", aliases: ["mix large", "mutt large", "shelter large", "barinak buyuk", "melez buyuk"], sizeClass: .large, bladderMultiplier: 1.12, wakeWindowMultiplier: 1.03, adultMinKg: 24.0, adultMaxKg: 40.0, pottyDifficulty: .easy, activityLevel: .moderate, breedTipEN: "Large mixes gain solid overnight hold by 16–20 weeks—keep water cutoff 90 minutes before bedtime for dry mornings.", breedTipTR: "Büyük melezler 16–20 haftada gece tutma kapasitesini hızla artırır; yatmadan 90 dk önce suyu kaldırmak kuru sabahlar sağlar."),
        makeDogBreed(id: "kangal", nameEN: "Kangal (Anatolian Shepherd)", nameTR: "Kangal Çoban Köpeği", aliases: ["anatolian shepherd", "sivas kangali", "anadolu coban"], sizeClass: .giant, bladderMultiplier: 1.24, wakeWindowMultiplier: 1.02, adultMinKg: 45.0, adultMaxKg: 66.0, pottyDifficulty: .easy, activityLevel: .moderate, breedTipEN: "Calm, independent thinkers who hate soiling their den. Feed large-breed puppy formulas for steady, joint-safe growth.", breedTipTR: "Sakin ve temiz yaradılışlıdır, yuvasını kirletmekten kaçınır. Eklem sağlığı için büyük ırk yavru mamasıyla dengeli büyütün."),
        makeDogBreed(id: "cane_corso", nameEN: "Cane Corso", nameTR: "Cane Corso", aliases: ["italian mastiff", "corso"], sizeClass: .giant, bladderMultiplier: 1.2, wakeWindowMultiplier: 1.0, adultMinKg: 40.0, adultMaxKg: 52.0, pottyDifficulty: .easy, activityLevel: .moderate, breedTipEN: "Fast-growing powerhouse—avoid overfeeding above the breed curve and build calm, confident potty walks early.", breedTipTR: "Hızla büyüyen güçlü bir ırktır; ırk kilo eğrisinin üstüne çıkmamaya özen gösterin ve sakin tuvalet yürüyüşleri oturtun."),
        makeDogBreed(id: "bernese_mountain_dog", nameEN: "Bernese Mountain Dog", nameTR: "Bern Dağ Köpeği (Bernese)", aliases: ["berner", "bmd"], sizeClass: .giant, bladderMultiplier: 1.2, wakeWindowMultiplier: 0.96, adultMinKg: 36.0, adultMaxKg: 52.0, pottyDifficulty: .easy, activityLevel: .moderate, breedTipEN: "Loves cool tiles and sleeps deeply—always carry or guide them straight outside the moment they stretch awake.", breedTipTR: "Serin zeminde derin uykuyu sever; uyanıp gerindiği saniye vakit kaybetmeden dışarı yönlendirin."),
        makeDogBreed(id: "great_dane", nameEN: "Great Dane", nameTR: "Danua (Great Dane)", aliases: ["danua", "dane"], sizeClass: .giant, bladderMultiplier: 1.25, wakeWindowMultiplier: 0.95, adultMinKg: 50.0, adultMaxKg: 78.0, pottyDifficulty: .easy, activityLevel: .low, breedTipEN: "Gentle giants need quiet rest after meals—take a calm, slow leash potty walk 20 minutes after eating, never rough play.", breedTipTR: "Yemek sonrası sert oyundan kaçının; mide sağlığı için yemekten 20 dakika sonra sakin ve yavaş bir tuvalet yürüyüşü yapın."),
        makeDogBreed(id: "saint_bernard", nameEN: "Saint Bernard", nameTR: "Saint Bernard", aliases: ["st bernard"], sizeClass: .giant, bladderMultiplier: 1.22, wakeWindowMultiplier: 0.94, adultMinKg: 55.0, adultMaxKg: 82.0, pottyDifficulty: .moderate, activityLevel: .low, breedTipEN: "Heavy water drinkers after naps—keep a towel by the bowl and log every drink to stay ahead of giant puddles.", breedTipTR: "Uyku sonrası bol su içer; mama kabının yanında havlu bulundurun ve her su içişini kaydederek büyük kazaları önleyin."),
        makeDogBreed(id: "newfoundland", nameEN: "Newfoundland", nameTR: "Newfoundland", aliases: ["newfie"], sizeClass: .giant, bladderMultiplier: 1.22, wakeWindowMultiplier: 0.94, adultMinKg: 48.0, adultMaxKg: 68.0, pottyDifficulty: .easy, activityLevel: .low, breedTipEN: "Mellow water lovers who mature slowly over 18 months—keep sleep cool and track monthly growth percentiles carefully.", breedTipTR: "Suyu seven sakin devlerdir ve 18 ayda olgunlaşırlar; serin uyku alanı sağlayın ve aylık kilo eğrisini düzenli takip edin.")
    ]

    public static let catBreeds: [BreedInfo] = [
        makeCatBreed(
            id: "turkish_van",
            nameEN: "Turkish Van",
            nameTR: "Van Kedisi",
            aliases: ["van kedisi", "van cat", "swimming cat"],
            sizeClass: .large,
            adultMinKg: 4.5, adultMaxKg: 7.5, adultAgeWeeks: 64,
            activityLevel: .high, dailyPlayMinutes: 40, dailyPlaySessions: 3, energyMultiplier: 1.18,
            coatCareTraitEN: "Cashmere-like water-resistant coat; weekly brush",
            coatCareTraitTR: "Suyu seven ipeksi tüy yapısı; haftalık tarama yeterli",
            breedTipEN: "Athletic water lovers! A flowing water fountain doubles their hydration, and high cat trees channel their leaping energy.",
            breedTipTR: "Suyu seven atletik bir dosttur! Akan su pınarı su tüketimini artırır; yüksek tırmanma ağaçları zıplama enerjisini dengeler."
        ),
        makeCatBreed(
            id: "turkish_angora",
            nameEN: "Turkish Angora",
            nameTR: "Ankara Kedisi",
            aliases: ["ankara kedisi", "angora"],
            sizeClass: .small,
            adultMinKg: 3.0, adultMaxKg: 5.0, adultAgeWeeks: 52,
            activityLevel: .high, dailyPlayMinutes: 35, dailyPlaySessions: 3, energyMultiplier: 1.15,
            coatCareTraitEN: "Silky single coat; brush 2x/week to keep tangle-free",
            coatCareTraitTR: "İpeksi tek katmanlı tüy; düğüm olmaması için haftada 2 kez tarayın",
            breedTipEN: "Brilliant, social problem-solvers who love interactive wand chases and puzzle feeders before mealtime.",
            breedTipTR: "Zeki ve sosyaldir; yemek öncesi olta oyunları ve zeka oyuncaklarıyla avcılık içgüdüsünü tatmin etmeye bayılır."
        ),
        makeCatBreed(
            id: "tekir_dsh",
            nameEN: "Domestic Shorthair (Tabby / Tekir)",
            nameTR: "Tekir (Ev Kedisi)",
            aliases: ["tekir", "tabby", "dsh", "domestic shorthair", "ev kedisi", "sokak kedisi"],
            sizeClass: .medium,
            adultMinKg: 3.5, adultMaxKg: 5.8, adultAgeWeeks: 52,
            activityLevel: .moderate, dailyPlayMinutes: 30, dailyPlaySessions: 3, energyMultiplier: 1.02,
            coatCareTraitEN: "Low-maintenance glossy coat; weekly brush reduces hairballs",
            coatCareTraitTR: "Bakımı kolay parlak tüyler; haftalık tarama tüy yumağını azaltır",
            breedTipEN: "Clever, adaptable companions—pair a 10-minute wand hunt right before dinner to prevent 3 AM zoomies!",
            breedTipTR: "Zeki ve uyumlu dostlardır—gece 03:00 koşturmalarını önlemek için akşam yemeğinden hemen önce 10 dk av oyunu oynatın!"
        ),
        makeCatBreed(
            id: "british_shorthair",
            nameEN: "British Shorthair",
            nameTR: "British Shorthair",
            aliases: ["british", "bsh", "britis"],
            sizeClass: .large,
            adultMinKg: 4.5, adultMaxKg: 7.8, adultAgeWeeks: 68,
            activityLevel: .low, dailyPlayMinutes: 25, dailyPlaySessions: 2, energyMultiplier: 0.90,
            coatCareTraitEN: "Plush dense coat; brush 2x/week during shedding seasons",
            coatCareTraitTR: "Peluş yoğun tüyler; tüy döküm dönemlerinde haftada 2–3 kez tarayın",
            breedTipEN: "Laid-back teddy bears prone to indoor weight gain—weigh kibble grams accurately and encourage gentle feather chases.",
            breedTipTR: "Sakin yapıları nedeniyle kilo almaya yatkındırlar—günlük mama gramajını ölçün ve kısa tüy-olta oyunlarıyla hareket ettirin."
        ),
        makeCatBreed(
            id: "scottish_fold",
            nameEN: "Scottish Fold",
            nameTR: "Scottish Fold",
            aliases: ["scottish", "fold", "skotis"],
            sizeClass: .medium,
            adultMinKg: 3.2, adultMaxKg: 6.0, adultAgeWeeks: 52,
            activityLevel: .low, dailyPlayMinutes: 25, dailyPlaySessions: 2, energyMultiplier: 0.90,
            coatCareTraitEN: "Gentle weekly ear checks + soft brush for plush fur",
            coatCareTraitTR: "Haftalık nazik kulak kontrolü ve yumuşak fırça ile tarama",
            breedTipEN: "Keep weight right inside the healthy breed curve to protect joints, and use low-impact floor chasing games.",
            breedTipTR: "Eklem sağlığını korumak için kilosunu ideal ırk bandında tutun ve zıplatmayan, zemin üstü sakin oyunları tercih edin."
        ),
        makeCatBreed(
            id: "maine_coon",
            nameEN: "Maine Coon",
            nameTR: "Maine Coon",
            aliases: ["coon", "gentle giant cat"],
            sizeClass: .giant,
            adultMinKg: 5.5, adultMaxKg: 10.5, adultAgeWeeks: 84,
            activityLevel: .moderate, dailyPlayMinutes: 35, dailyPlaySessions: 3, energyMultiplier: 1.05,
            coatCareTraitEN: "Shaggy semi-long coat; comb 3x/week especially belly & ruff",
            coatCareTraitTR: "Uzun ve gür tüyler; karın ve yele bölgesini haftada 3 kez tarayın",
            breedTipEN: "Slow-maturing gentle giants who keep growing up to 2–3 years! Provide an XL litter box and deep ceramic water bowls.",
            breedTipTR: "2–3 yaşına kadar büyümeye devam eden nazik devlerdir! XL boy kum kabı ve geniş seramik su kapları kullanın."
        ),
        makeCatBreed(
            id: "ragdoll",
            nameEN: "Ragdoll",
            nameTR: "Ragdoll",
            aliases: ["rag", "floppy cat"],
            sizeClass: .large,
            adultMinKg: 4.5, adultMaxKg: 9.0, adultAgeWeeks: 78,
            activityLevel: .low, dailyPlayMinutes: 25, dailyPlaySessions: 2, energyMultiplier: 0.92,
            coatCareTraitEN: "Silky rabbit-like coat; gentle steel comb 2–3x/week",
            coatCareTraitTR: "Tavşan yumuşaklığında uzun tüyler; haftada 2–3 kez nazikçe tarayın",
            breedTipEN: "Docile indoor lap companions—mix wet food into daily meals to boost hydration and keep urinary health glowing.",
            breedTipTR: "Kucak delisi sakin ev kedileridir—idrar yolu sağlığı ve sıvı alımı için öğünlere mutlaka yaş mama ekleyin."
        ),
        makeCatBreed(
            id: "persian",
            nameEN: "Persian",
            nameTR: "İran Kedisi (Persian)",
            aliases: ["iran kedisi", "chinchilla", "pers"],
            sizeClass: .medium,
            adultMinKg: 3.2, adultMaxKg: 5.5, adultAgeWeeks: 52,
            activityLevel: .low, dailyPlayMinutes: 20, dailyPlaySessions: 2, energyMultiplier: 0.86,
            coatCareTraitEN: "Daily gentle comb + daily warm tear-duct wipe",
            coatCareTraitTR: "Günlük nazik tarama ve ılık pamukla göz çevresi temizliği",
            breedTipEN: "Prefers calm routines, flat wide food bowls for whisker comfort, and spotless odor-free litter trays.",
            breedTipTR: "Sakin rutini, bıyık dostu geniş mama tabaklarını ve her gün temizlenen kokusuz kum kaplarını sever."
        ),
        makeCatBreed(
            id: "siamese",
            nameEN: "Siamese",
            nameTR: "Siyam Kedisi",
            aliases: ["siyam", "meezer"],
            sizeClass: .small,
            adultMinKg: 3.0, adultMaxKg: 5.0, adultAgeWeeks: 52,
            activityLevel: .high, dailyPlayMinutes: 40, dailyPlaySessions: 3, energyMultiplier: 1.18,
            coatCareTraitEN: "Sleek fine short coat; quick weekly chamois wipe",
            coatCareTraitTR: "Kısa ve ipeksi tüyler; haftalık yumuşak eldiven taraması yeterli",
            breedTipEN: "Chatty, deeply bonded athletes—clicker training and puzzle toys keep their razor-sharp minds happy!",
            breedTipTR: "Konuşkan ve sahibine çok bağlıdır—kliker eğitimi ve zeka oyuncakları keskin zekasını mutlu tutar!"
        ),
        makeCatBreed(
            id: "bengal",
            nameEN: "Bengal",
            nameTR: "Bengal Kedisi",
            aliases: ["leopard cat", "bengal"],
            sizeClass: .medium,
            adultMinKg: 4.0, adultMaxKg: 7.0, adultAgeWeeks: 60,
            activityLevel: .high, dailyPlayMinutes: 45, dailyPlaySessions: 4, energyMultiplier: 1.26,
            coatCareTraitEN: "Glittery short pelt; minimal shedding, weekly brush",
            coatCareTraitTR: "Parlak kısa kürk; çok az tüy döker, haftalık bakım yeterli",
            breedTipEN: "High-octane mini leopards! Schedule 3–4 intense play bursts or harness adventures daily to burn zoomie fuel.",
            breedTipTR: "Yüksek enerjili minik leoparlar! Günlük 3–4 yoğun av oyunu veya göğüs tasması yürüyüşü harika denge sağlar."
        ),
        makeCatBreed(
            id: "sphynx",
            nameEN: "Sphynx",
            nameTR: "Sfenks Kedisi (Sphynx)",
            aliases: ["sfenks", "hairless cat", "tuysuz kedi"],
            sizeClass: .small,
            adultMinKg: 3.0, adultMaxKg: 5.5, adultAgeWeeks: 52,
            activityLevel: .high, dailyPlayMinutes: 35, dailyPlaySessions: 3, energyMultiplier: 1.20,
            coatCareTraitEN: "Weekly gentle warm bath/wipe + ear wax check",
            coatCareTraitTR: "Haftalık ılık nemli bezle cilt silme ve kulak bakımı",
            breedTipEN: "Higher metabolism keeps their warm skin glowing—offer smaller, more frequent nutrient-dense meals and cozy blankets.",
            breedTipTR: "Vücut ısısını korumak için metabolizması hızlıdır—gün içine yayılmış besleyici öğünler ve sıcak battaniyeler sever."
        ),
        makeCatBreed(
            id: "russian_blue",
            nameEN: "Russian Blue",
            nameTR: "Rus Mavisi (Russian Blue)",
            aliases: ["rus mavisi", "blue cat"],
            sizeClass: .small,
            adultMinKg: 3.2, adultMaxKg: 5.5, adultAgeWeeks: 52,
            activityLevel: .moderate, dailyPlayMinutes: 30, dailyPlaySessions: 3, energyMultiplier: 1.0,
            coatCareTraitEN: "Plush silver-tipped double coat; brush 1–2x/week",
            coatCareTraitTR: "Gümüş ışıltılı kadife kürk; haftada 1–2 kez tarama yeterli",
            breedTipEN: "Loves predictable meal and play times down to the minute—strict daily schedules help shy blues blossom.",
            breedTipTR: "Dakik beslenme ve oyun saatlerine bayılır—düzenli günlük rutin utangaç yapısının hızla güven kazanmasını sağlar."
        ),
        makeCatBreed(
            id: "norwegian_forest",
            nameEN: "Norwegian Forest Cat",
            nameTR: "Norveç Orman Kedisi",
            aliases: ["wegie", "norvec orman"],
            sizeClass: .giant,
            adultMinKg: 4.5, adultMaxKg: 8.5, adultAgeWeeks: 78,
            activityLevel: .moderate, dailyPlayMinutes: 35, dailyPlaySessions: 3, energyMultiplier: 1.06,
            coatCareTraitEN: "Waterproof woolly undercoat; slicker brush 2–3x/week",
            coatCareTraitTR: "Kalın alt kürk; tüy topaklanmasını önlemek için haftada 2–3 kez tarayın",
            breedTipEN: "Natural vertical climbers who adore tall scratching posts, cool window perches, and interactive feather fishing.",
            breedTipTR: "Doğal tırmanıcılardır; yüksek tırmalama kuleleri, serin pencere kenarları ve olta oyunlarına bayılırlar."
        ),
        makeCatBreed(
            id: "abyssinian",
            nameEN: "Abyssinian",
            nameTR: "Habeş Kedisi (Abyssinian)",
            aliases: ["aby", "habes kedisi"],
            sizeClass: .small,
            adultMinKg: 3.0, adultMaxKg: 5.0, adultAgeWeeks: 52,
            activityLevel: .high, dailyPlayMinutes: 40, dailyPlaySessions: 4, energyMultiplier: 1.22,
            coatCareTraitEN: "Ticked short coat; weekly brush & dental care",
            coatCareTraitTR: "Kısa ve parlak tüy yapısı; haftalık fırçalama ve diş bakımı",
            breedTipEN: "Curious parkour athletes! Rotate toys weekly and add fetch or clicker games to challenge their bright brains.",
            breedTipTR: "Meraklı parkur sporcuları! Oyuncakları haftalık değiştirin; getir-götür ve kliker oyunları harika gelir."
        ),
        makeCatBreed(
            id: "bombay",
            nameEN: "Bombay",
            nameTR: "Bombay Kedisi",
            aliases: ["mini panther", "siyah kedi", "black cat"],
            sizeClass: .small,
            adultMinKg: 3.2, adultMaxKg: 5.2, adultAgeWeeks: 52,
            activityLevel: .moderate, dailyPlayMinutes: 30, dailyPlaySessions: 3, energyMultiplier: 1.02,
            coatCareTraitEN: "Patent-leather jet black coat; weekly rubber brush",
            coatCareTraitTR: "Parlak siyah kürk; haftalık kauçuk fırçayla tüy bakımı",
            breedTipEN: "People-loving parlor panthers who thrive on evening cuddles right after a brisk 15-minute feather hunt.",
            breedTipTR: "İnsan canlısı minik panterlerdir; 15 dakikalık tempolu oyun sonrası akşam kucak keyfine bayılırlar."
        ),
        makeCatBreed(
            id: "birman",
            nameEN: "Birman",
            nameTR: "Birman Kedisi",
            aliases: ["sacred cat of burma"],
            sizeClass: .medium,
            adultMinKg: 3.6, adultMaxKg: 6.0, adultAgeWeeks: 56,
            activityLevel: .moderate, dailyPlayMinutes: 25, dailyPlaySessions: 2, energyMultiplier: 0.96,
            coatCareTraitEN: "Silky non-matting semi-long coat; comb 2x/week",
            coatCareTraitTR: "Keçeleşmeyen ipeksi yarı uzun tüyler; haftada 2 kez tarama",
            breedTipEN: "Gentle, affectionate companions who love quiet interactive play and fresh running water fountains.",
            breedTipTR: "Nazik ve sevgi dolu bir ırktır; sakin etkileşimli oyunları ve taze su pınarlarını çok sever."
        ),
        makeCatBreed(
            id: "calico_mixed",
            nameEN: "Calico / Mixed Rescue Cat",
            nameTR: "Sarman / Üç Renkli & Melez Kedi",
            aliases: ["calico", "sarman", "orange tabby", "ginger cat", "rescue cat", "melez kedi", "tortie"],
            sizeClass: .medium,
            adultMinKg: 3.4, adultMaxKg: 5.8, adultAgeWeeks: 52,
            activityLevel: .moderate, dailyPlayMinutes: 30, dailyPlaySessions: 3, energyMultiplier: 1.02,
            coatCareTraitEN: "Weekly brushing + regular claw tip checks",
            coatCareTraitTR: "Haftalık tarama ve düzenli tırnak ucu kontrolü",
            breedTipEN: "Full of personality! Track water ml and wet food daily to support lifelong kidney and urinary wellness.",
            breedTipTR: "Karakter dolu harika dostlar! Ömür boyu böbrek ve idrar sağlığı için günlük su ve yaş mama takibini aksatmayın."
        ),
        makeCatBreed(
            id: "tuxedo_mixed",
            nameEN: "Tuxedo / Domestic Longhair",
            nameTR: "Smokin / Uzun Tüylü Ev Kedisi",
            aliases: ["tuxedo", "smokin", "dlh", "domestic longhair", "uzun tuylu"],
            sizeClass: .medium,
            adultMinKg: 3.6, adultMaxKg: 6.2, adultAgeWeeks: 54,
            activityLevel: .moderate, dailyPlayMinutes: 30, dailyPlaySessions: 3, energyMultiplier: 1.0,
            coatCareTraitEN: "Brush 3x/week + hairball malt paste as advised by vet",
            coatCareTraitTR: "Haftada 3 kez tarama + veteriner önerisiyle tüy yumağı maltı",
            breedTipEN: "Charming, smart companions—keep two litter boxes if multi-cat and scoop daily for peak feline happiness.",
            breedTipTR: "Akıllı ve sevecen dostlardır—çoklu kedi evinde ekstra kum kabı bulundurun ve her gün tazeleyin."
        ),
        makeCatBreed(
            id: "exotic_shorthair",
            nameEN: "Exotic Shorthair",
            nameTR: "Exotic Shorthair",
            aliases: ["exotic", "short persian"],
            sizeClass: .medium,
            adultMinKg: 3.5, adultMaxKg: 6.0, adultAgeWeeks: 52,
            activityLevel: .low, dailyPlayMinutes: 20, dailyPlaySessions: 2, energyMultiplier: 0.88,
            coatCareTraitEN: "Plush teddy coat + daily gentle eye corner wipe",
            coatCareTraitTR: "Yoğun kısa tüyler + günlük nazik göz kenarı temizliği",
            breedTipEN: "Sweet, quiet couch buddies—measure daily calories closely and entice gentle movement with rolling puzzle balls.",
            breedTipTR: "Tatlı ve sakin ev arkadaşları—günlük kaloriyi ölçün ve yuvarlanan ödül toplarıyla nazikçe hareketlendirin."
        ),
        makeCatBreed(
            id: "american_shorthair",
            nameEN: "American Shorthair",
            nameTR: "American Shorthair",
            aliases: ["ash", "silver tabby"],
            sizeClass: .medium,
            adultMinKg: 3.6, adultMaxKg: 6.4, adultAgeWeeks: 54,
            activityLevel: .moderate, dailyPlayMinutes: 30, dailyPlaySessions: 2, energyMultiplier: 0.98,
            coatCareTraitEN: "Dense easy-care short coat; weekly brush",
            coatCareTraitTR: "Bakımı kolay sık kısa tüyler; haftalık fırçalama",
            breedTipEN: "Sturdy, long-lived mousers who thrive on measured meals, fresh water, and classic mouse-chasing play.",
            breedTipTR: "Dayanıklı ve uzun ömürlü dostlardır; ölçülü öğünler, taze su ve klasik fare-olta oyunlarıyla formda kalırlar."
        ),
        makeCatBreed(
            id: "siberian_cat",
            nameEN: "Siberian Cat",
            nameTR: "Sibirya Kedisi",
            aliases: ["siberian", "sibirya kedisi"],
            sizeClass: .large,
            adultMinKg: 4.5, adultMaxKg: 8.5, adultAgeWeeks: 78,
            activityLevel: .moderate, dailyPlayMinutes: 35, dailyPlaySessions: 3, energyMultiplier: 1.08,
            coatCareTraitEN: "Triple forest coat; comb 2–3x/week, daily in spring",
            coatCareTraitTR: "Üç katmanlı kürk; haftada 2–3 kez, baharda günlük tarama",
            breedTipEN: "Agile, dog-like jumpers who love water bowls, puzzle feeders, and interactive fetch games.",
            breedTipTR: "Çevik ve sadık bir ırktır; su kaplarını, zeka oyuncaklarını ve getir-götür oyunlarını çok sever."
        ),
        makeCatBreed(
            id: "devon_rex",
            nameEN: "Devon Rex",
            nameTR: "Devon Rex",
            aliases: ["rex", "pixie cat"],
            sizeClass: .toy,
            adultMinKg: 2.5, adultMaxKg: 4.2, adultAgeWeeks: 48,
            activityLevel: .high, dailyPlayMinutes: 35, dailyPlaySessions: 3, energyMultiplier: 1.18,
            coatCareTraitEN: "Delicate wavy coat; soft cloth wipe & weekly ear clean",
            coatCareTraitTR: "İnce dalgalı tüyler; nazik bakım ve haftalık kulak temizliği",
            breedTipEN: "Warmth-seeking shoulder climbers! Keep calorie-rich meals steady and offer sunny hammocks between play bursts.",
            breedTipTR: "Sıcak sever, omuzda oturmaya bayılır! Besleyici öğünler ve oyun aralarında güneşli hamaklar sunun."
        ),
        makeCatBreed(
            id: "savannah",
            nameEN: "Savannah",
            nameTR: "Savannah Kedisi",
            aliases: ["savannah cat"],
            sizeClass: .large,
            adultMinKg: 5.0, adultMaxKg: 10.0, adultAgeWeeks: 72,
            activityLevel: .high, dailyPlayMinutes: 45, dailyPlaySessions: 4, energyMultiplier: 1.28,
            coatCareTraitEN: "Spotted short coat; minimal grooming required",
            coatCareTraitTR: "Benekli kısa tüyler; minimum tüy bakımı gerektirir",
            breedTipEN: "Tall, athletic adventurers who love leash walks, vertical shelves, and high-intensity wand chases.",
            breedTipTR: "Uzun ve atletik kaşiflerdir; göğüs tasması yürüyüşleri, yüksek raflar ve tempolu oyunlarla mutlu olurlar."
        ),
        makeCatBreed(
            id: "burmese",
            nameEN: "Burmese",
            nameTR: "Burma Kedisi (Burmese)",
            aliases: ["burma kedisi"],
            sizeClass: .small,
            adultMinKg: 3.5, adultMaxKg: 5.5, adultAgeWeeks: 52,
            activityLevel: .moderate, dailyPlayMinutes: 30, dailyPlaySessions: 3, energyMultiplier: 1.04,
            coatCareTraitEN: "Satin short coat; quick weekly shine brush",
            coatCareTraitTR: "Saten parlaklığında kısa kürk; haftalık hızlı tarama",
            breedTipEN: "Playful kitten energy well into adulthood—loves family interaction, fetch, and warm lap naps.",
            breedTipTR: "Yetişkinlikte bile yavru kedi enerjisini korur—aileyle oyun, getir-götür ve sıcak kucak uykularına bayılır."
        ),
        makeCatBreed(
            id: "himalayan",
            nameEN: "Himalayan",
            nameTR: "Himalaya Kedisi",
            aliases: ["himmie", "himalaya"],
            sizeClass: .medium,
            adultMinKg: 3.4, adultMaxKg: 5.8, adultAgeWeeks: 54,
            activityLevel: .low, dailyPlayMinutes: 20, dailyPlaySessions: 2, energyMultiplier: 0.88,
            coatCareTraitEN: "Daily wide-tooth comb + gentle face wipe",
            coatCareTraitTR: "Günlük geniş dişli tarak + nazik yüz ve göz temizliği",
            breedTipEN: "Sweet and serene—keep litter spotless every day so long fur stays clean, and prioritize wet food hydration.",
            breedTipTR: "Sakin ve tatlıdır—uzun tüylerin temiz kalması için kum kabını günlük tazeleyin, yaş mamayla sıvı alımını destekleyin."
        ),
        makeCatBreed(
            id: "chartreux",
            nameEN: "Chartreux",
            nameTR: "Chartreux Kedisi",
            aliases: ["french blue cat"],
            sizeClass: .medium,
            adultMinKg: 3.6, adultMaxKg: 6.5, adultAgeWeeks: 56,
            activityLevel: .moderate, dailyPlayMinutes: 25, dailyPlaySessions: 2, energyMultiplier: 0.96,
            coatCareTraitEN: "Woolly blue-gray coat; weekly comb keeps coat lush",
            coatCareTraitTR: "Yünlü mavi-gri kürk; haftalık tarama parlaklığını korur",
            breedTipEN: "Quiet, smiling companions with quick hunting bursts—short 10-minute prey games keep their nimble legs toned.",
            breedTipTR: "Sessiz ve gülümseyen dostlardır—10 dakikalık kısa av oyunları çevik kas yapısını korur."
        )
    ]

    public static let allBreeds: [BreedInfo] = dogBreeds + catBreeds

    private static let breedMap: [String: BreedInfo] = Dictionary(
        uniqueKeysWithValues: allBreeds.map { ($0.id, $0) }
    )

    public static func breeds(for species: PetSpecies) -> [BreedInfo] {
        species == .cat ? catBreeds : dogBreeds
    }

    public static func breed(for id: String) -> BreedInfo {
        breedMap[id] ?? breedMap[defaultBreedId] ?? allBreeds[0]
    }

    public static func search(
        query: String,
        species: PetSpecies? = nil,
        sizeClass: SizeClass? = nil,
        locale: AppLocale = .en
    ) -> [BreedInfo] {
        var base = species.map { breeds(for: $0) } ?? allBreeds
        if let sizeClass {
            base = base.filter { $0.sizeClass == sizeClass }
        }
        let q = MathUtils.normalizeText(query)
        guard !q.isEmpty else { return base }
        return base.filter { breed in
            var fields = [breed.id, breed.nameEN, breed.nameTR, breed.sizeClass.rawValue, breed.species.rawValue]
            fields.append(contentsOf: breed.aliases)
            if locale == .tr { fields.append(breed.breedTipTR) }
            return fields.contains { MathUtils.normalizeText($0).contains(q) }
        }
    }
}
