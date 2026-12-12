import { getDailyActivityGoal } from './activityEngine.js';
import { getBreedById, resolvePetSpecies } from './breeds.js';
import { getMaxWakeWindowMinutes } from './napEngine.js';
import { calculateDailyNutrition } from './nutritionEngine.js';
import { getBaseDaytimePeeMinutes } from './pottyEngine.js';
import type {
  BreedInfo,
  CarePassportData,
  CustomHealthEvent,
  LifeStage,
  LifeStageInfo,
  PetEvent,
  PetProfile,
  PetSpecies,
  PreventativeLogEntry,
  PreventativeReminder,
  UpcomingHealthEvent,
  VaccineItem,
  VaccineLogEntry,
  VaccineStatus,
  WeightPercentileResult,
} from './types.js';
import {
  addDaysToIso,
  clamp,
  DAY_MS,
  getAgeInWeeks,
  interpolateCurve,
  roundTo,
  toIsoDate,
} from './utils.js';

export { calculateDailyNutrition };

export const NON_MEDICAL_DISCLAIMER_EN =
  'Informational wellness guide only—not veterinary medical advice. Always confirm vaccine timing, dosing, and nutrition with your licensed veterinarian.';

export const NON_MEDICAL_DISCLAIMER_TR =
  'Yalnızca bilgilendirme amaçlı bakım rehberidir—veteriner tıbbi tavsiye yerine geçmez. Aşı takvimi, dozaj ve beslenme planını mutlaka veteriner hekiminizle teyit edin.';

export function getLifeStage(ageInWeeks: number, breedOrId: BreedInfo | string): LifeStageInfo {
  const breed = typeof breedOrId === 'string' ? getBreedById(breedOrId) : breedOrId;
  const species = breed.species;
  const adultAgeWeeks = breed.adultAgeWeeks;
  const seniorAgeWeeks =
    species === 'cat'
      ? 520 // ~10 years
      : breed.sizeClass === 'giant'
        ? 312
        : breed.sizeClass === 'large'
          ? 364
          : 416;

  let stage: LifeStage;
  let labelEN: string;
  let labelTR: string;

  if (species === 'cat') {
    if (ageInWeeks < 16) {
      stage = 'young_puppy';
      labelEN = 'Young Kitten';
      labelTR = 'Minik Yavru Kedi';
    } else if (ageInWeeks < 26) {
      stage = 'older_puppy';
      labelEN = 'Growing Kitten';
      labelTR = 'Büyüyen Yavru Kedi';
    } else if (ageInWeeks < adultAgeWeeks) {
      stage = 'adolescent';
      labelEN = 'Junior Cat';
      labelTR = 'Genç Kedi';
    } else if (ageInWeeks < seniorAgeWeeks) {
      stage = 'adult';
      labelEN = 'Adult Cat';
      labelTR = 'Yetişkin Kedi';
    } else {
      stage = 'senior';
      labelEN = 'Senior Cat';
      labelTR = 'Kıdemli (Yaşlı) Kedi';
    }
  } else if (ageInWeeks < 16) {
    stage = 'young_puppy';
    labelEN = 'Young Puppy';
    labelTR = 'Minik Yavru';
  } else if (ageInWeeks < 26) {
    stage = 'older_puppy';
    labelEN = 'Growing Puppy';
    labelTR = 'Büyüyen Yavru';
  } else if (ageInWeeks < adultAgeWeeks) {
    stage = 'adolescent';
    labelEN = 'Adolescent Teen';
    labelTR = 'Ergen Genç Köpek';
  } else if (ageInWeeks < seniorAgeWeeks) {
    stage = 'adult';
    labelEN = 'Adult Dog';
    labelTR = 'Yetişkin Köpek';
  } else {
    stage = 'senior';
    labelEN = 'Senior Dog';
    labelTR = 'Kıdemli (Yaşlı) Köpek';
  }

  const adultTransitionPercent = Math.round(
    clamp((ageInWeeks / Math.max(1, adultAgeWeeks)) * 100, 0, 100),
  );
  const weeksUntilAdult = Math.max(0, Math.ceil(adultAgeWeeks - ageInWeeks));

  return {
    species,
    stage,
    ageInWeeks,
    adultAgeWeeks,
    adultTransitionPercent,
    weeksUntilAdult,
    labelEN,
    labelTR,
  };
}

interface VaccineTemplate {
  id: string;
  code: string;
  species: PetSpecies;
  nameEN: string;
  nameTR: string;
  category: 'core' | 'lifestyle';
  recommendedWeek: number;
  boosterIntervalDays?: number;
  isRecurring?: boolean;
  notesEN: string;
  notesTR: string;
}

const DOG_VACCINE_TEMPLATES: ReadonlyArray<VaccineTemplate> = [
  {
    id: 'dhpp_1',
    code: 'DHPP-1',
    species: 'dog',
    nameEN: 'DHPP (Distemper / Parvo) — Dose 1',
    nameTR: 'Karma Aşı (DHPP) — 1. Doz',
    category: 'core',
    recommendedWeek: 8,
    boosterIntervalDays: 28,
    notesEN: 'Core puppy protection series start (informational schedule; confirm with vet).',
    notesTR: 'Temel yavru koruma serisi başlangıcı (bilgilendirme amaçlıdır; veterinerinizle teyit edin).',
  },
  {
    id: 'dhpp_2',
    code: 'DHPP-2',
    species: 'dog',
    nameEN: 'DHPP (Distemper / Parvo) — Dose 2',
    nameTR: 'Karma Aşı (DHPP) — 2. Doz',
    category: 'core',
    recommendedWeek: 12,
    boosterIntervalDays: 28,
    notesEN: 'Second core booster—avoid high-traffic dog parks until vet clears immunity.',
    notesTR: 'İkinci temel doz—veteriner onayı olmadan kalabalık köpek parklarına gitmeyin.',
  },
  {
    id: 'bordetella_1',
    code: 'BORD',
    species: 'dog',
    nameEN: 'Bordetella (Kennel Cough)',
    nameTR: 'Bronşin (Bordetella / Barınak Öksürüğü)',
    category: 'lifestyle',
    recommendedWeek: 12,
    boosterIntervalDays: 365,
    isRecurring: true,
    notesEN: 'Often required annually for puppy classes, daycare, groomers, and boarding.',
    notesTR: 'Eğitim sınıfları, kuaför ve pansiyonlar için genellikle yıllık olarak gereklidir.',
  },
  {
    id: 'lepto_1',
    code: 'LEPTO-1',
    species: 'dog',
    nameEN: 'Leptospirosis — Dose 1',
    nameTR: 'Leptospiroz — 1. Doz',
    category: 'lifestyle',
    recommendedWeek: 12,
    boosterIntervalDays: 28,
    notesEN: 'Regional/outdoor puddle exposure protection—ask your vet if recommended locally.',
    notesTR: 'Dış mekan ve su birikintisi maruziyetine karşı—bölgeniz için veterinerinize danışın.',
  },
  {
    id: 'canine_flu_1',
    code: 'CIV',
    species: 'dog',
    nameEN: 'Canine Influenza (Dog Flu)',
    nameTR: 'Köpek Gribi (Canine Influenza)',
    category: 'lifestyle',
    recommendedWeek: 14,
    boosterIntervalDays: 365,
    isRecurring: true,
    notesEN: 'Annual lifestyle vaccine for social urban dogs, boarding, or group play.',
    notesTR: 'Sosyal şehir köpekleri ve grup oyunları için isteğe bağlı yıllık yaşam tarzı aşısı.',
  },
  {
    id: 'dhpp_3',
    code: 'DHPP-3',
    species: 'dog',
    nameEN: 'DHPP (Distemper / Parvo) — Dose 3',
    nameTR: 'Karma Aşı (DHPP) — 3. Doz',
    category: 'core',
    recommendedWeek: 16,
    boosterIntervalDays: 365,
    notesEN: 'Final puppy core series dose—ask vet when paws-on-ground walks can begin!',
    notesTR: 'Son yavru karma dozu—dışarıda serbest yürüyüşlere ne zaman başlanacağını hekiminize sorun!',
  },
  {
    id: 'lepto_2',
    code: 'LEPTO-2',
    species: 'dog',
    nameEN: 'Leptospirosis — Dose 2 Booster',
    nameTR: 'Leptospiroz — 2. Doz Pekiştirme',
    category: 'lifestyle',
    recommendedWeek: 16,
    boosterIntervalDays: 365,
    isRecurring: true,
    notesEN: 'Follow-up booster 3–4 weeks after Dose 1, then annual booster if elected.',
    notesTR: 'İlk dozdan 3–4 hafta sonra pekiştirme, ardından yıllık tekrar.',
  },
  {
    id: 'rabies_1',
    code: 'RABIES',
    species: 'dog',
    nameEN: 'Rabies — Initial Puppy Dose',
    nameTR: 'Kuduz Aşısı — İlk Doz',
    category: 'core',
    recommendedWeek: 16,
    boosterIntervalDays: 365,
    notesEN: 'Legally required core vaccine in most regions (12–16 weeks per local law).',
    notesTR: 'Yasal olarak zorunlu temel aşı (yerel yönetmeliğe göre 12–16. haftalarda).',
  },
  {
    id: 'dhpp_adult_booster',
    code: 'DHPP-1Y',
    species: 'dog',
    nameEN: 'DHPP — Annual Adult Booster',
    nameTR: 'Karma Aşı (DHPP) — Yıllık Yetişkin Tekrarı',
    category: 'core',
    recommendedWeek: 64,
    boosterIntervalDays: 365,
    isRecurring: true,
    notesEN: 'Recurring adult maintenance schedule (typically every 1–3 years per vet).',
    notesTR: 'Yetişkin bakım takvimi (veteriner hekim önerisine göre 1–3 yılda bir).',
  },
  {
    id: 'rabies_adult_booster',
    code: 'RABIES-1Y',
    species: 'dog',
    nameEN: 'Rabies — Annual Adult Booster',
    nameTR: 'Kuduz Aşısı — Yıllık Yetişkin Tekrarı',
    category: 'core',
    recommendedWeek: 68,
    boosterIntervalDays: 365,
    isRecurring: true,
    notesEN: 'Annual booster transitioning to 1-year or 3-year adult certificate per local law.',
    notesTR: 'Yıllık kuduz aşısı tekrarı ve güncel aşı karnesi yenilemesi.',
  },
];

const CAT_VACCINE_TEMPLATES: ReadonlyArray<VaccineTemplate> = [
  {
    id: 'fvrcp_1',
    code: 'FVRCP-1',
    species: 'cat',
    nameEN: 'FVRCP (Feline Core 3-in-1) — Dose 1',
    nameTR: 'Kedi Karma Aşısı (FVRCP) — 1. Doz',
    category: 'core',
    recommendedWeek: 8,
    boosterIntervalDays: 28,
    notesEN: 'Core feline protection against panleukopenia, herpesvirus, and calicivirus.',
    notesTR: 'Panlökopeni, herpesvirüs ve kalisivirüse karşı temel kedi karma koruma başlangıcı.',
  },
  {
    id: 'fvrcp_2',
    code: 'FVRCP-2',
    species: 'cat',
    nameEN: 'FVRCP (Feline Core 3-in-1) — Dose 2',
    nameTR: 'Kedi Karma Aşısı (FVRCP) — 2. Doz',
    category: 'core',
    recommendedWeek: 12,
    boosterIntervalDays: 28,
    notesEN: 'Second core kitten booster 3–4 weeks after Dose 1.',
    notesTR: 'İlk dozdan 3–4 hafta sonra yapılan ikinci yavru karma pekiştirmesi.',
  },
  {
    id: 'felv_1',
    code: 'FeLV-1',
    species: 'cat',
    nameEN: 'FeLV (Feline Leukemia) — Dose 1',
    nameTR: 'Kedi Lösemi Aşısı (FeLV) — 1. Doz',
    category: 'lifestyle',
    recommendedWeek: 12,
    boosterIntervalDays: 28,
    notesEN: 'Recommended for kittens and cats with outdoor or multi-cat exposure (confirm with vet).',
    notesTR: 'Yavru kediler ile çok kedili veya dışarı temaslı kediler için önerilir (veterinerinize danışın).',
  },
  {
    id: 'fvrcp_3',
    code: 'FVRCP-3',
    species: 'cat',
    nameEN: 'FVRCP (Feline Core 3-in-1) — Dose 3',
    nameTR: 'Kedi Karma Aşısı (FVRCP) — 3. Doz',
    category: 'core',
    recommendedWeek: 16,
    boosterIntervalDays: 365,
    notesEN: 'Final primary kitten core dose before transitioning to annual booster.',
    notesTR: 'Yıllık yetişkin tekrarlarına geçmeden önceki son yavru karma dozu.',
  },
  {
    id: 'felv_2',
    code: 'FeLV-2',
    species: 'cat',
    nameEN: 'FeLV (Feline Leukemia) — Dose 2 Booster',
    nameTR: 'Kedi Lösemi Aşısı (FeLV) — 2. Doz Pekiştirme',
    category: 'lifestyle',
    recommendedWeek: 16,
    boosterIntervalDays: 365,
    isRecurring: true,
    notesEN: 'Follow-up booster 3–4 weeks after Dose 1; annual review thereafter.',
    notesTR: 'İlk dozdan 3–4 hafta sonra pekiştirme, sonrasında yıllık değerlendirme.',
  },
  {
    id: 'rabies_cat_1',
    code: 'RABIES',
    species: 'cat',
    nameEN: 'Rabies — Initial Kitten Dose',
    nameTR: 'Kuduz Aşısı — İlk Doz',
    category: 'core',
    recommendedWeek: 16,
    boosterIntervalDays: 365,
    notesEN: 'Core legal protection for indoor and outdoor cats (12–16 weeks per local law).',
    notesTR: 'Ev içi ve dış mekan kedileri için zorunlu temel aşı (12–16. haftalarda).',
  },
  {
    id: 'fvrcp_adult_booster',
    code: 'FVRCP-1Y',
    species: 'cat',
    nameEN: 'FVRCP — Annual Adult Booster',
    nameTR: 'Kedi Karma Aşısı (FVRCP) — Yıllık Tekrar',
    category: 'core',
    recommendedWeek: 64,
    boosterIntervalDays: 365,
    isRecurring: true,
    notesEN: 'Adult feline maintenance booster (typically every 1–3 years per vet).',
    notesTR: 'Yetişkin kedi karma bakımı (veteriner önerisine göre 1–3 yılda bir).',
  },
  {
    id: 'rabies_cat_adult_booster',
    code: 'RABIES-1Y',
    species: 'cat',
    nameEN: 'Rabies — Annual Adult Booster',
    nameTR: 'Kuduz Aşısı — Yıllık Tekrar',
    category: 'core',
    recommendedWeek: 68,
    boosterIntervalDays: 365,
    isRecurring: true,
    notesEN: 'Annual rabies booster to keep your cat\'s vaccination passport current.',
    notesTR: 'Kedi aşı karnesinin güncel kalması için yıllık kuduz tekrarı.',
  },
  {
    id: 'felv_adult_booster',
    code: 'FeLV-1Y',
    species: 'cat',
    nameEN: 'FeLV — Annual Booster',
    nameTR: 'Kedi Lösemi Aşısı (FeLV) — Yıllık Tekrar',
    category: 'lifestyle',
    recommendedWeek: 68,
    boosterIntervalDays: 365,
    isRecurring: true,
    notesEN: 'Annual FeLV booster for at-risk or multi-cat households.',
    notesTR: 'Risk grubundaki veya çok kedili evler için yıllık lösemi pekiştirmesi.',
  },
];

const ALL_VACCINE_TEMPLATES: ReadonlyArray<VaccineTemplate> = [
  ...DOG_VACCINE_TEMPLATES,
  ...CAT_VACCINE_TEMPLATES,
];

/**
 * Auto-computes the next due/booster ISO date (YYYY-MM-DD) for a vaccine
 * given its administered completion date.
 */
export function computeNextBoosterDateIso(
  vaccineId: string,
  completedDateIso: string,
  customIntervalDays?: number,
): string {
  const tpl = ALL_VACCINE_TEMPLATES.find((t) => t.id === vaccineId);
  const intervalDays = Math.max(1, Math.round(customIntervalDays ?? tpl?.boosterIntervalDays ?? 365));
  return addDaysToIso(completedDateIso, intervalDays);
}

/**
 * Generates the full date-tracked Dog or Cat vaccine & custom vaccine schedule,
 * computing exact overdue days, due-soon status (<=14d), administered dates,
 * and auto-computed or user-edited next booster dates.
 */
export function getVaccineSchedule(
  birthDateIso: string,
  completedLogs: ReadonlyArray<VaccineLogEntry> = [],
  now: number = Date.now(),
  species: PetSpecies = 'dog',
  customEvents: ReadonlyArray<CustomHealthEvent> = [],
): VaccineItem[] {
  const completedMap = new Map(completedLogs.map((entry) => [entry.vaccineId, entry]));
  const todayIso = toIsoDate(now);
  const todayMs = Date.parse(todayIso);

  const templates = species === 'cat' ? CAT_VACCINE_TEMPLATES : DOG_VACCINE_TEMPLATES;

  const presetItems: VaccineItem[] = templates.map((tpl) => {
    const scheduledDueDateIso = addDaysToIso(birthDateIso, tpl.recommendedWeek * 7);
    const log = completedMap.get(tpl.id);

    let dueDateIso = scheduledDueDateIso;
    let nextDueDateIso: string | undefined = scheduledDueDateIso;
    let status: VaccineStatus;
    let daysUntilDue: number;
    let daysOverdue = 0;

    if (log) {
      const computedNext = tpl.boosterIntervalDays
        ? addDaysToIso(log.completedDateIso, tpl.boosterIntervalDays)
        : undefined;
      nextDueDateIso = log.nextDueDateIso ?? computedNext;

      const trackBoosterCycle = Boolean(tpl.isRecurring || log.nextDueDateIso);
      if (trackBoosterCycle && nextDueDateIso) {
        dueDateIso = nextDueDateIso;
        const nextMs = Date.parse(nextDueDateIso);
        daysUntilDue = Math.round((nextMs - todayMs) / DAY_MS);
        if (daysUntilDue < 0) {
          status = 'overdue';
          daysOverdue = Math.abs(daysUntilDue);
        } else if (daysUntilDue <= 14) {
          status = 'due_soon';
        } else {
          status = 'completed';
        }
      } else {
        status = 'completed';
        daysUntilDue = 0;
        daysOverdue = 0;
      }
    } else {
      const dueMs = Date.parse(scheduledDueDateIso);
      daysUntilDue = Math.round((dueMs - todayMs) / DAY_MS);
      if (daysUntilDue < 0) {
        status = 'overdue';
        daysOverdue = Math.abs(daysUntilDue);
      } else if (daysUntilDue <= 14) {
        status = 'due_soon';
      } else {
        status = 'upcoming';
      }
    }

    return {
      id: tpl.id,
      code: tpl.code,
      species: tpl.species,
      nameEN: tpl.nameEN,
      nameTR: tpl.nameTR,
      category: tpl.category,
      recommendedWeek: tpl.recommendedWeek,
      dueDateIso,
      nextDueDateIso,
      boosterIntervalDays: tpl.boosterIntervalDays,
      isRecurring: tpl.isRecurring,
      status,
      daysUntilDue,
      daysOverdue,
      completedDateIso: log?.completedDateIso,
      clinicName: log?.clinicName,
      logNotes: log?.notes,
      notesEN: tpl.notesEN,
      notesTR: tpl.notesTR,
      isInformationalOnly: true,
    };
  });

  // Merge user-added custom vaccine records for this species
  const customVaccineItems: VaccineItem[] = customEvents
    .filter((ev) => (ev.species ?? species) === species && ev.category === 'vaccine')
    .map((ev) => {
      const dueMs = Date.parse(ev.nextDueDateIso);
      const daysUntilDue = Number.isNaN(dueMs) ? 0 : Math.round((dueMs - todayMs) / DAY_MS);
      let status: VaccineStatus;
      let daysOverdue = 0;
      if (daysUntilDue < 0) {
        status = 'overdue';
        daysOverdue = Math.abs(daysUntilDue);
      } else if (daysUntilDue <= 14) {
        status = 'due_soon';
      } else if (ev.completedDateIso) {
        status = 'completed';
      } else {
        status = 'upcoming';
      }

      return {
        id: ev.id,
        code: ev.code ?? 'CUSTOM',
        species,
        nameEN: ev.nameEN,
        nameTR: ev.nameTR,
        category: 'lifestyle',
        recommendedWeek: 0,
        dueDateIso: ev.nextDueDateIso,
        nextDueDateIso: ev.nextDueDateIso,
        boosterIntervalDays: ev.repeatIntervalDays,
        isRecurring: Boolean(ev.repeatIntervalDays),
        status,
        daysUntilDue,
        daysOverdue,
        completedDateIso: ev.completedDateIso,
        clinicName: ev.clinicName,
        logNotes: ev.notes,
        isCustom: true,
        notesEN: ev.notes ?? 'Custom scheduled vaccine or vet booster.',
        notesTR: ev.notes ?? 'Özel eklenen aşı veya veteriner tekrar tarihi.',
        isInformationalOnly: true,
      };
    });

  return [...presetItems, ...customVaccineItems];
}

/**
 * Generates species-specific ongoing preventative reminders (Internal/External Parasite,
 * Heartworm / Hairball & Dental care) with full date tracking and user-editable next due dates.
 */
export function getPreventativeReminders(
  birthDateIso: string,
  lastCompletedById: Readonly<Record<string, string | PreventativeLogEntry>> = {},
  now: number = Date.now(),
  species: PetSpecies = 'dog',
): PreventativeReminder[] {
  const ageInWeeks = getAgeInWeeks(birthDateIso, now);
  const todayIso = toIsoDate(now);
  const todayMs = Date.parse(todayIso);

  const dewormCadenceDays = ageInWeeks < 12 ? 14 : ageInWeeks < 26 ? 30 : 90;

  const dogDefinitions: Array<{
    id: string;
    nameEN: string;
    nameTR: string;
    cadenceDays: number;
    notesEN: string;
    notesTR: string;
  }> = [
    {
      id: 'flea_tick',
      nameEN: 'External Parasite (Flea & Tick)',
      nameTR: 'Dış Parazit (Pire & Kene) Koruması',
      cadenceDays: 30,
      notesEN: 'Monthly chewable or topical protection (confirm brand & weight band with vet).',
      notesTR: 'Aylık damla veya çiğneme tableti (kilo aralığını veterinerinizle doğrulayın).',
    },
    {
      id: 'heartworm',
      nameEN: 'Heartworm Preventative',
      nameTR: 'Kalp Kurdu Koruması',
      cadenceDays: 30,
      notesEN: 'Year-round monthly heartworm protection reminder—never miss a 30-day cycle.',
      notesTR: 'Yıl boyu aylık koruma hatırlatıcısı—30 günlük döngüyü kaçırmayın.',
    },
    {
      id: 'internal_deworming',
      nameEN: 'Internal Parasite / Deworming',
      nameTR: 'İç Parazit Uygulaması',
      cadenceDays: dewormCadenceDays,
      notesEN: 'Cadence shifts from bi-weekly/monthly in puppyhood to quarterly in adulthood.',
      notesTR: 'Yavrulukta sık olan aralık yetişkinlikte genellikle 3 ayda bir rutine geçer.',
    },
    {
      id: 'dental_grooming',
      nameEN: 'Nail Trim & Dental Check',
      nameTR: 'Tırnak Bakımı ve Diş Kontrolü',
      cadenceDays: 30,
      notesEN: 'Monthly paw check, nail trim, ear wipe, and tartar inspection.',
      notesTR: 'Aylık tırnak kesimi, kulak temizliği ve diş taşı kontrolü.',
    },
  ];

  const catDefinitions: Array<{
    id: string;
    nameEN: string;
    nameTR: string;
    cadenceDays: number;
    notesEN: string;
    notesTR: string;
  }> = [
    {
      id: 'flea_tick',
      nameEN: 'External Parasite (Flea, Tick & Mites)',
      nameTR: 'Kedi Dış Parazit (Pire, Kene & Akar)',
      cadenceDays: 30,
      notesEN: 'Monthly cat-safe topical spot-on protection (never use dog permethrin products on cats).',
      notesTR: 'Aylık kediye özel ense damlası (köpek ürünlerini kesinlikle kedilerde kullanmayın).',
    },
    {
      id: 'internal_deworming',
      nameEN: 'Internal Parasite / Deworming',
      nameTR: 'Kedi İç Parazit Uygulaması',
      cadenceDays: dewormCadenceDays,
      notesEN: 'Regular internal parasite cycle—every 2–4 weeks for kittens, quarterly for indoor adults.',
      notesTR: 'Düzenli iç parazit takibi—yavrularda 2–4 haftada bir, ev içi yetişkinlerde 3 ayda bir.',
    },
    {
      id: 'hairball_coat_care',
      nameEN: 'Hairball Malt & Coat Care',
      nameTR: 'Tüy Yumağı Malt & Tüy Bakımı',
      cadenceDays: 14,
      notesEN: 'Regular coat combing and hairball support to keep feline digestion comfortable.',
      notesTR: 'Sindirim konforu için düzenli tarama ve tüy yumağı malt bakım kontrolü.',
    },
    {
      id: 'dental_grooming',
      nameEN: 'Claw Trim & Dental Check',
      nameTR: 'Tırnak Kesimi ve Diş Kontrolü',
      cadenceDays: 30,
      notesEN: 'Monthly claw tip trim, ear check, and gentle gum inspection.',
      notesTR: 'Aylık tırnak ucu bakımı, kulak kontrolü ve diş eti muayenesi.',
    },
  ];

  const definitions = species === 'cat' ? catDefinitions : dogDefinitions;

  return definitions.map((def) => {
    const rawEntry = lastCompletedById[def.id];
    const lastIso = typeof rawEntry === 'string' ? rawEntry : rawEntry?.completedDateIso;
    const explicitNextIso = typeof rawEntry === 'string' ? undefined : rawEntry?.nextDueDateIso;
    const clinicName = typeof rawEntry === 'string' ? undefined : rawEntry?.clinicName;
    const logNotes = typeof rawEntry === 'string' ? undefined : rawEntry?.notes;

    const nextDueIso =
      explicitNextIso ??
      (lastIso ? addDaysToIso(lastIso, def.cadenceDays) : addDaysToIso(todayIso, 3));
    const daysUntilDue = Math.round((Date.parse(nextDueIso) - todayMs) / DAY_MS);
    const daysOverdue = daysUntilDue < 0 ? Math.abs(daysUntilDue) : 0;

    let status: PreventativeReminder['status'] = 'on_track';
    if (daysUntilDue < 0) status = 'overdue';
    else if (daysUntilDue <= 5) status = 'due_soon';

    return {
      id: def.id,
      species,
      nameEN: def.nameEN,
      nameTR: def.nameTR,
      cadenceDays: def.cadenceDays,
      lastCompletedIso: lastIso,
      nextDueIso,
      daysUntilDue,
      daysOverdue,
      status,
      clinicName,
      logNotes,
      notesEN: def.notesEN,
      notesTR: def.notesTR,
      isInformationalOnly: true,
    };
  });
}

/**
 * Returns all upcoming and overdue health date events (vaccines, preventatives,
 * and custom vet checkups/vaccines) sorted by urgency (most overdue / soonest first).
 */
export function getAllHealthDateEvents(
  profile: PetProfile,
  options?: {
    vaccineLogs?: ReadonlyArray<VaccineLogEntry>;
    preventativeLogs?: Readonly<Record<string, string | PreventativeLogEntry>>;
    customEvents?: ReadonlyArray<CustomHealthEvent>;
    now?: number;
  },
): UpcomingHealthEvent[] {
  const now = options?.now ?? Date.now();
  const species = resolvePetSpecies(profile);
  const todayIso = toIsoDate(now);
  const todayMs = Date.parse(todayIso);

  const vaccines = getVaccineSchedule(
    profile.birthDateIso,
    options?.vaccineLogs ?? [],
    now,
    species,
    options?.customEvents ?? [],
  );
  const preventatives = getPreventativeReminders(
    profile.birthDateIso,
    options?.preventativeLogs ?? {},
    now,
    species,
  );

  const items: UpcomingHealthEvent[] = [];

  for (const v of vaccines) {
    // Skip completed non-recurring primary doses; keep recurring/custom with future booster dates
    if (v.status === 'completed' && (!v.isRecurring || !v.nextDueDateIso)) {
      continue;
    }
    const status: UpcomingHealthEvent['status'] =
      v.status === 'overdue'
        ? 'overdue'
        : v.status === 'due_soon'
          ? 'due_soon'
          : 'upcoming';

    items.push({
      id: v.id,
      source: v.isCustom ? 'custom' : 'vaccine',
      species,
      code: v.code,
      titleEN: v.nameEN,
      titleTR: v.nameTR,
      dueDateIso: v.dueDateIso,
      daysUntilDue: v.daysUntilDue,
      daysOverdue: v.daysOverdue,
      status,
      completedDateIso: v.completedDateIso,
      clinicName: v.clinicName,
      notes: v.logNotes,
      isAlertWorthy: status === 'overdue' || v.daysUntilDue <= 14,
    });
  }

  for (const p of preventatives) {
    const status: UpcomingHealthEvent['status'] =
      p.status === 'overdue'
        ? 'overdue'
        : p.status === 'due_soon' || p.daysUntilDue <= 14
          ? 'due_soon'
          : 'upcoming';

    items.push({
      id: p.id,
      source: 'preventative',
      species,
      code: p.id.toUpperCase(),
      titleEN: p.nameEN,
      titleTR: p.nameTR,
      dueDateIso: p.nextDueIso,
      daysUntilDue: p.daysUntilDue,
      daysOverdue: p.daysOverdue,
      status,
      completedDateIso: p.lastCompletedIso,
      clinicName: p.clinicName,
      notes: p.logNotes,
      isAlertWorthy: status === 'overdue' || p.daysUntilDue <= 14,
    });
  }

  // Include non-vaccine custom health events (vet checkup, dental, custom parasite, other)
  for (const c of options?.customEvents ?? []) {
    if ((c.species ?? species) !== species || c.category === 'vaccine') continue;
    const dueMs = Date.parse(c.nextDueDateIso);
    const daysUntilDue = Number.isNaN(dueMs) ? 0 : Math.round((dueMs - todayMs) / DAY_MS);
    const daysOverdue = daysUntilDue < 0 ? Math.abs(daysUntilDue) : 0;
    const status: UpcomingHealthEvent['status'] =
      daysUntilDue < 0 ? 'overdue' : daysUntilDue <= 14 ? 'due_soon' : 'upcoming';

    items.push({
      id: c.id,
      source: 'custom',
      species,
      code: c.code ?? c.category.toUpperCase(),
      titleEN: c.nameEN,
      titleTR: c.nameTR,
      dueDateIso: c.nextDueDateIso,
      daysUntilDue,
      daysOverdue,
      status,
      completedDateIso: c.completedDateIso,
      clinicName: c.clinicName,
      notes: c.notes,
      isAlertWorthy: status === 'overdue' || daysUntilDue <= 14,
    });
  }

  items.sort((a, b) => a.daysUntilDue - b.daysUntilDue);
  return items;
}

/**
 * Returns the single most urgent upcoming or overdue vaccine/parasite/vet checkup
 * event for surfacing on Home banners and Apple Watch snapshots.
 */
export function getNextUpcomingHealthEvent(
  profile: PetProfile,
  options?: {
    vaccineLogs?: ReadonlyArray<VaccineLogEntry>;
    preventativeLogs?: Readonly<Record<string, string | PreventativeLogEntry>>;
    customEvents?: ReadonlyArray<CustomHealthEvent>;
    now?: number;
  },
): UpcomingHealthEvent | null {
  const events = getAllHealthDateEvents(profile, options);
  return events[0] ?? null;
}

/**
 * Compares a dog or cat's current weight (kg) against their breed's expected
 * growth curve for that exact week and projects their adult weight.
 */
export function calculateWeightPercentile(
  breedId: string,
  ageInWeeks: number,
  currentWeightKg: number,
): WeightPercentileResult {
  const breed = getBreedById(breedId);
  const safeWeeks = clamp(ageInWeeks, 6, 520);
  const safeWeight = Math.max(0.2, currentWeightKg);

  const minPoints = breed.growthCurveByWeek.map((p) => [p.week, p.minKg] as const);
  const maxPoints = breed.growthCurveByWeek.map((p) => [p.week, p.maxKg] as const);

  const expectedMinKg = roundTo(interpolateCurve(minPoints, safeWeeks), 2);
  const expectedMaxKg = roundTo(interpolateCurve(maxPoints, safeWeeks), 2);
  const expectedMidKg = roundTo((expectedMinKg + expectedMaxKg) / 2, 2);

  // Map weight position against expected min..max (min ≈ 10th pct, mid ≈ 50th, max ≈ 90th)
  const bandHalf = Math.max(0.25, (expectedMaxKg - expectedMinKg) / 2);
  const zScore = (safeWeight - expectedMidKg) / bandHalf;
  const rawPercentile = 50 + zScore * 40;
  const percentile = Math.round(clamp(rawPercentile, 1, 99));

  let status: WeightPercentileResult['status'] = 'healthy_range';
  if (safeWeight < expectedMinKg * 0.96) {
    status = 'below_range';
  } else if (safeWeight > expectedMaxKg * 1.04) {
    status = 'above_range';
  }

  const adultMid = (breed.adultWeightRangeKg.min + breed.adultWeightRangeKg.max) / 2;
  const growthRatio = expectedMidKg / Math.max(0.5, adultMid);
  const projectedAdultWeightKg =
    safeWeeks >= breed.adultAgeWeeks
      ? roundTo(safeWeight, 1)
      : roundTo(
          clamp(
            safeWeight / Math.max(0.12, growthRatio),
            breed.adultWeightRangeKg.min * 0.75,
            breed.adultWeightRangeKg.max * 1.35,
          ),
          1,
        );

  return {
    species: breed.species,
    breedId: breed.id,
    ageInWeeks: safeWeeks,
    currentWeightKg: roundTo(safeWeight, 2),
    expectedMinKg,
    expectedMaxKg,
    expectedMidKg,
    percentile,
    status,
    projectedAdultWeightKg,
    curvePoints: [...breed.growthCurveByWeek],
  };
}

/**
 * Builds a complete, shareable bilingual Vet & Sitter Care Passport for Dogs & Cats
 * including full administered & next due vaccine/preventative dates.
 */
export function buildCarePassport(
  profile: PetProfile,
  _events: ReadonlyArray<PetEvent> = [],
  vaccineLogs: ReadonlyArray<VaccineLogEntry> = [],
  now: number = Date.now(),
  options?: {
    preventativeLogs?: Readonly<Record<string, string | PreventativeLogEntry>>;
    customHealthEvents?: ReadonlyArray<CustomHealthEvent>;
  },
): CarePassportData {
  const breed = getBreedById(profile.breedId);
  const species = resolvePetSpecies(profile);
  const ageInWeeks = profile.ageInWeeks ?? getAgeInWeeks(profile.birthDateIso, now);
  const lifeStage = getLifeStage(ageInWeeks, breed);
  const weightResult = calculateWeightPercentile(
    breed.id,
    ageInWeeks,
    profile.currentWeightKg,
  );
  const nutrition = calculateDailyNutrition({
    species,
    weightKg: profile.currentWeightKg,
    ageInWeeks,
    breedId: breed.id,
    neutered: profile.neutered,
    activityLevel: profile.activityLevel,
    kcalPer100g: profile.kcalPer100g,
    wetFoodKcalPer100g: profile.wetFoodKcalPer100g,
    wetFoodRatio: profile.wetFoodRatio,
    dailyWaterGoalMl: profile.dailyWaterGoalMl,
    dailyMealCount: profile.dailyMealCount,
  });
  const activityGoal = getDailyActivityGoal({
    species,
    breedId: breed.id,
    ageInWeeks,
    activityLevel: profile.activityLevel,
    dailyWalkGoalMinutes: profile.dailyWalkGoalMinutes,
    dailyWalkGoalKm: profile.dailyWalkGoalKm,
    dailyPlaySessionsGoal: profile.dailyPlaySessionsGoal,
  });
  const vaccines = getVaccineSchedule(
    profile.birthDateIso,
    vaccineLogs,
    now,
    species,
    options?.customHealthEvents ?? [],
  );
  const completedVaccines = vaccines.filter((v) => Boolean(v.completedDateIso));
  const upcomingVaccines = vaccines
    .filter((v) => v.status !== 'completed')
    .slice(0, 4);
  const preventativeReminders = getPreventativeReminders(
    profile.birthDateIso,
    options?.preventativeLogs ?? {},
    now,
    species,
  );
  const nextUpcomingHealthEvent = getNextUpcomingHealthEvent(profile, {
    vaccineLogs,
    preventativeLogs: options?.preventativeLogs,
    customEvents: options?.customHealthEvents,
    now,
  });

  const pottyCadenceMinutes = Math.round(
    getBaseDaytimePeeMinutes(ageInWeeks) * breed.bladderMultiplier,
  );
  const maxWakeWindowMinutes = getMaxWakeWindowMinutes(ageInWeeks, breed);
  const generatedAtIso = toIsoDate(now);

  const completedSummaryEN =
    completedVaccines.length > 0
      ? completedVaccines
          .map(
            (v) =>
              `${v.code} (${v.completedDateIso}${v.nextDueDateIso && v.isRecurring ? ` → next ${v.nextDueDateIso}` : ''})`,
          )
          .join(', ')
      : 'None logged yet';

  const completedSummaryTR =
    completedVaccines.length > 0
      ? completedVaccines
          .map(
            (v) =>
              `${v.code} (${v.completedDateIso}${v.nextDueDateIso && v.isRecurring ? ` → sonraki ${v.nextDueDateIso}` : ''})`,
          )
          .join(', ')
      : 'Henüz kayıt yok';

  const nextPreventative = preventativeReminders[0];

  const shareTextEN = [
    `🐾 PAWPULSE CARE PASSPORT — ${profile.name.toUpperCase()} (${species === 'cat' ? 'CAT' : 'DOG'})`,
    `Breed: ${breed.nameEN} | Age: ${Math.round(ageInWeeks)}w (${lifeStage.labelEN})`,
    `Weight: ${profile.currentWeightKg} kg (expected ${weightResult.expectedMinKg}–${weightResult.expectedMaxKg} kg)`,
    species === 'cat'
      ? `Litter Care: Scoop 2x/day | Play Goal: ${activityGoal.dailyGoalMinutes} min/day (${activityGoal.dailySessionsGoal} sessions)`
      : `Potty Rhythm: Every ~${pottyCadenceMinutes} min awake | Daily Walk Goal: ${activityGoal.dailyGoalMinutes}m (${activityGoal.dailyGoalKm} km)`,
    species === 'cat'
      ? `Rest Rhythm: ~${maxWakeWindowMinutes} min active play cycles between catnaps`
      : `Nap Rule: Max ${maxWakeWindowMinutes} min awake before crate nap`,
    `Feeding: ${nutrition.dryFoodGramsPerDay}g dry/day (${nutrition.mealsPerDay}x ${nutrition.gramsPerMeal}g, ~${nutrition.dailyKcal} kcal)${species === 'cat' ? ` or mixed ${nutrition.mixedDryGramsPerDay}g dry + ${nutrition.mixedWetGramsPerDay}g wet` : ''}${profile.foodBrand ? ` — ${profile.foodBrand}` : ''}`,
    `Water Target: ${nutrition.dailyWaterTargetMl} ml/day (${nutrition.dailyWaterMlMin}–${nutrition.dailyWaterMlMax} ml)`,
    profile.allergies ? `Allergies/Notes: ${profile.allergies}` : null,
    profile.microchipId ? `Microchip: ${profile.microchipId}` : null,
    profile.vetName || profile.vetPhone
      ? `Vet: ${profile.vetName ?? ''} ${profile.vetPhone ?? ''}`.trim()
      : null,
    `Vaccines Administered: ${completedSummaryEN}`,
    `Next Vaccine Due: ${upcomingVaccines[0] ? `${upcomingVaccines[0].nameEN} (${upcomingVaccines[0].dueDateIso})` : 'Up to date'}`,
    nextPreventative
      ? `Preventatives: ${nextPreventative.nameEN} due ${nextPreventative.nextDueIso}`
      : null,
    `Note: ${NON_MEDICAL_DISCLAIMER_EN}`,
  ]
    .filter(Boolean)
    .join('\n');

  const shareTextTR = [
    `🐾 PATİRİTİM BAKIM PASAPORTU — ${profile.name.toUpperCase()} (${species === 'cat' ? 'KEDİ' : 'KÖPEK'})`,
    `Irk: ${breed.nameTR} | Yaş: ${Math.round(ageInWeeks)} hafta (${lifeStage.labelTR})`,
    `Kilo: ${profile.currentWeightKg} kg (beklenen ${weightResult.expectedMinKg}–${weightResult.expectedMaxKg} kg)`,
    species === 'cat'
      ? `Kum Bakımı: Günde 2 kez temizlik | Oyun Hedefi: Günde ${activityGoal.dailyGoalMinutes} dk (${activityGoal.dailySessionsGoal} seans)`
      : `Tuvalet Ritmi: Uyanıkken ~${pottyCadenceMinutes} dk | Yürüyüş Hedefi: ${activityGoal.dailyGoalMinutes} dk (${activityGoal.dailyGoalKm} km)`,
    species === 'cat'
      ? `Dinlenme Ritmi: Kedi uykuları arası ~${maxWakeWindowMinutes} dk aktif döngü`
      : `Uyku Kuralı: Kafes uykusundan önce maks. ${maxWakeWindowMinutes} dk uyanıklık`,
    `Beslenme: Günde ${nutrition.dryFoodGramsPerDay}g kuru (${nutrition.mealsPerDay} öğün x ${nutrition.gramsPerMeal}g, ~${nutrition.dailyKcal} kcal)${species === 'cat' ? ` veya karma ${nutrition.mixedDryGramsPerDay}g kuru + ${nutrition.mixedWetGramsPerDay}g yaş` : ''}${profile.foodBrand ? ` — ${profile.foodBrand}` : ''}`,
    `Günlük Su: ${nutrition.dailyWaterTargetMl} ml (${nutrition.dailyWaterMlMin}–${nutrition.dailyWaterMlMax} ml)`,
    profile.allergies ? `Alerji/Notlar: ${profile.allergies}` : null,
    profile.microchipId ? `Mikroçip: ${profile.microchipId}` : null,
    profile.vetName || profile.vetPhone
      ? `Veteriner: ${profile.vetName ?? ''} ${profile.vetPhone ?? ''}`.trim()
      : null,
    `Yapılan Aşılar: ${completedSummaryTR}`,
    `Sıradaki Aşı: ${upcomingVaccines[0] ? `${upcomingVaccines[0].nameTR} (${upcomingVaccines[0].dueDateIso})` : 'Tümü güncel'}`,
    nextPreventative
      ? `Parazit/Bakım: ${nextPreventative.nameTR} (${nextPreventative.nextDueIso})`
      : null,
    `Not: ${NON_MEDICAL_DISCLAIMER_TR}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    generatedAtIso,
    species,
    petName: profile.name,
    puppyName: profile.name,
    breedNameEN: breed.nameEN,
    breedNameTR: breed.nameTR,
    ageInWeeks,
    lifeStage,
    currentWeightKg: profile.currentWeightKg,
    weightStatus: weightResult.status,
    microchipId: profile.microchipId,
    vetName: profile.vetName,
    vetPhone: profile.vetPhone,
    allergies: profile.allergies,
    foodBrand: profile.foodBrand,
    nutrition,
    pottyCadenceMinutes,
    maxWakeWindowMinutes,
    dailyActivityGoalMinutes: activityGoal.dailyGoalMinutes,
    completedVaccines,
    upcomingVaccines,
    preventativeReminders,
    nextUpcomingHealthEvent,
    shareTextEN,
    shareTextTR,
  };
}
