import { describe, expect, it } from 'vitest';
import {
  buildCarePassport,
  calculateWeightPercentile,
  computeNextBoosterDateIso,
  en,
  getAllHealthDateEvents,
  getCompanionMoodLabel,
  getEventTypeLabel,
  getLifeStage,
  getNextUpcomingHealthEvent,
  getPreventativeReminders,
  getSpeciesLabel,
  getVaccineSchedule,
  t,
  tr,
} from '../src/index.js';
import type {
  CustomHealthEvent,
  PetProfile,
  TranslationKey,
  VaccineLogEntry,
} from '../src/index.js';

const NOW = new Date('2026-06-15T12:00:00Z').getTime();

const CAT_PROFILE: PetProfile = {
  id: 'cat_health',
  name: 'Zeytin',
  species: 'cat',
  breedId: 'maine_coon',
  birthDateIso: '2026-03-01', // ~15 weeks old on 2026-06-15
  currentWeightKg: 2.3,
  vetName: 'PatiVet Klinik',
  vetPhone: '+90 216 555 0909',
};

const ADULT_DOG_PROFILE: PetProfile = {
  id: 'dog_health',
  name: 'Poyraz',
  species: 'dog',
  breedId: 'golden_retriever',
  birthDateIso: '2024-06-01', // ~106 weeks old on 2026-06-15
  currentWeightKg: 30,
};

describe('Full Vaccine & Preventive Health Date Tracking (Dogs & Cats)', () => {
  it('provides cat-specific FVRCP, FeLV & Rabies vaccine schedules and feline growth curves', () => {
    const lifeStage = getLifeStage(15, 'maine_coon');
    expect(lifeStage.species).toBe('cat');
    expect(lifeStage.labelEN).toBe('Young Kitten');
    expect(lifeStage.labelTR).toBe('Minik Yavru Kedi');

    const adultCatStage = getLifeStage(90, 'maine_coon');
    expect(adultCatStage.stage).toBe('adult');
    expect(adultCatStage.labelEN).toBe('Adult Cat');
    expect(adultCatStage.labelTR).toBe('Yetişkin Kedi');

    const catGrowth = calculateWeightPercentile('maine_coon', 16, 2.8);
    expect(catGrowth.species).toBe('cat');
    expect(catGrowth.status).toBe('healthy_range');
    expect(catGrowth.projectedAdultWeightKg).toBeGreaterThanOrEqual(5);

    const catVaccines = getVaccineSchedule(CAT_PROFILE.birthDateIso, [], NOW, 'cat');
    expect(catVaccines.some((v) => v.id === 'fvrcp_1')).toBe(true);
    expect(catVaccines.some((v) => v.id === 'felv_1')).toBe(true);
    expect(catVaccines.some((v) => v.id === 'rabies_cat_1')).toBe(true);
    expect(catVaccines.every((v) => v.species === 'cat')).toBe(true);
  });

  it('auto-computes booster dates, honors custom user nextDueDate overrides, and tracks clinic/notes', () => {
    expect(computeNextBoosterDateIso('rabies_adult_booster', '2025-06-20')).toBe('2026-06-20');
    expect(computeNextBoosterDateIso('fvrcp_1', '2026-04-26')).toBe('2026-05-24');

    const logs: VaccineLogEntry[] = [
      {
        vaccineId: 'rabies_adult_booster',
        completedDateIso: '2025-06-20', // auto nextDue = 2026-06-20 (+5 days -> due_soon!)
        clinicName: 'Moda Vet',
        notes: 'Batch #R-44',
      },
      {
        vaccineId: 'dhpp_adult_booster',
        completedDateIso: '2025-05-01',
        nextDueDateIso: '2026-06-05', // user edited -> 10 days overdue on 2026-06-15!
        clinicName: 'Moda Vet',
      },
      {
        vaccineId: 'bordetella_1',
        completedDateIso: '2026-03-01',
        nextDueDateIso: '2027-03-01', // far in future -> completed (up to date)
      },
    ];

    const schedule = getVaccineSchedule(ADULT_DOG_PROFILE.birthDateIso, logs, NOW, 'dog');
    const rabies = schedule.find((v) => v.id === 'rabies_adult_booster')!;
    expect(rabies.completedDateIso).toBe('2025-06-20');
    expect(rabies.nextDueDateIso).toBe('2026-06-20');
    expect(rabies.daysUntilDue).toBe(5);
    expect(rabies.status).toBe('due_soon');
    expect(rabies.clinicName).toBe('Moda Vet');
    expect(rabies.logNotes).toBe('Batch #R-44');

    const dhpp = schedule.find((v) => v.id === 'dhpp_adult_booster')!;
    expect(dhpp.dueDateIso).toBe('2026-06-05');
    expect(dhpp.status).toBe('overdue');
    expect(dhpp.daysOverdue).toBe(10);

    const bord = schedule.find((v) => v.id === 'bordetella_1')!;
    expect(bord.status).toBe('completed');
    expect(bord.nextDueDateIso).toBe('2027-03-01');
  });

  it('supports custom vaccines, custom vet checkup dates, and prioritizes nextUpcomingHealthEvent', () => {
    const customEvents: CustomHealthEvent[] = [
      {
        id: 'custom_vax_1',
        species: 'cat',
        code: 'FIP-CHK',
        nameEN: 'Annual Bloodwork & Checkup',
        nameTR: 'Yıllık Kan Tahlili ve Muayene',
        category: 'checkup',
        nextDueDateIso: '2026-06-22', // +7 days -> due_soon & alert worthy
        clinicName: 'PatiVet Klinik',
        notes: 'Fasting 8h before morning appointment',
      },
      {
        id: 'custom_vax_2',
        species: 'cat',
        code: 'CHLAM',
        nameEN: 'Chlamydia Feline Booster',
        nameTR: 'Klamidya Aşı Tekrarı',
        category: 'vaccine',
        completedDateIso: '2025-06-01',
        nextDueDateIso: '2026-06-10', // -5 days -> overdue!
        repeatIntervalDays: 365,
      },
    ];

    const catVaccines = getVaccineSchedule(
      CAT_PROFILE.birthDateIso,
      [
        { vaccineId: 'fvrcp_1', completedDateIso: '2026-04-26' },
        { vaccineId: 'fvrcp_2', completedDateIso: '2026-05-24' },
        { vaccineId: 'felv_1', completedDateIso: '2026-05-24' },
      ],
      NOW,
      'cat',
      customEvents,
    );
    const customVax = catVaccines.find((v) => v.id === 'custom_vax_2')!;
    expect(customVax).toBeDefined();
    expect(customVax.isCustom).toBe(true);
    expect(customVax.status).toBe('overdue');
    expect(customVax.daysOverdue).toBe(5);

    const preventatives = getPreventativeReminders(
      CAT_PROFILE.birthDateIso,
      {
        flea_tick: {
          preventativeId: 'flea_tick',
          completedDateIso: '2026-06-01',
          nextDueDateIso: '2026-07-01',
          clinicName: 'PatiVet Klinik',
        },
        internal_deworming: '2026-06-01',
        hairball_coat_care: '2026-06-10',
        dental_grooming: '2026-06-01',
      },
      NOW,
      'cat',
    );
    expect(preventatives.some((p) => p.id === 'hairball_coat_care')).toBe(true);
    expect(preventatives.find((p) => p.id === 'flea_tick')?.clinicName).toBe('PatiVet Klinik');

    const allEvents = getAllHealthDateEvents(CAT_PROFILE, {
      vaccineLogs: [
        { vaccineId: 'fvrcp_1', completedDateIso: '2026-04-26' },
        { vaccineId: 'fvrcp_2', completedDateIso: '2026-05-24' },
        { vaccineId: 'felv_1', completedDateIso: '2026-05-24' },
      ],
      preventativeLogs: {
        flea_tick: '2026-06-01',
        internal_deworming: '2026-06-01',
        hairball_coat_care: '2026-06-10',
        dental_grooming: '2026-06-01',
      },
      customEvents,
      now: NOW,
    });
    expect(allEvents.some((e) => e.id === 'custom_vax_1')).toBe(true);
    expect(allEvents[0].id).toBe('custom_vax_2'); // Most overdue comes first!

    const nextAlert = getNextUpcomingHealthEvent(CAT_PROFILE, {
      vaccineLogs: [
        { vaccineId: 'fvrcp_1', completedDateIso: '2026-04-26' },
        { vaccineId: 'fvrcp_2', completedDateIso: '2026-05-24' },
        { vaccineId: 'felv_1', completedDateIso: '2026-05-24' },
      ],
      preventativeLogs: {
        flea_tick: '2026-06-01',
        internal_deworming: '2026-06-01',
        hairball_coat_care: '2026-06-10',
        dental_grooming: '2026-06-01',
      },
      customEvents,
      now: NOW,
    });
    expect(nextAlert).not.toBeNull();
    expect(nextAlert?.status).toBe('overdue');
    expect(nextAlert?.isAlertWorthy).toBe(true);
    expect(nextAlert?.daysOverdue).toBe(5);

    const passport = buildCarePassport(
      CAT_PROFILE,
      [],
      [{ vaccineId: 'fvrcp_1', completedDateIso: '2026-04-26', clinicName: 'PatiVet' }],
      NOW,
      { customHealthEvents: customEvents },
    );
    expect(passport.species).toBe('cat');
    expect(passport.nextUpcomingHealthEvent).not.toBeNull();
    expect(passport.shareTextEN).toContain('CAT');
    expect(passport.shareTextEN).toContain('FVRCP-1 (2026-04-26)');
    expect(passport.shareTextTR).toContain('KEDİ');
    expect(passport.shareTextTR).toContain('FVRCP-1 (2026-04-26)');
  });
});

describe('Expanded Bilingual TR / EN Companion i18n Coverage', () => {
  it('maintains 100% EN/TR parity across all companion, stats, walk, nutrition, watch, and vaccine keys', () => {
    const enKeys = Object.keys(en).sort();
    const trKeys = Object.keys(tr).sort();
    expect(enKeys).toEqual(trKeys);
    expect(enKeys.length).toBeGreaterThanOrEqual(240);

    for (const key of enKeys as TranslationKey[]) {
      expect(en[key].trim().length).toBeGreaterThan(0);
      expect(tr[key].trim().length).toBeGreaterThan(0);
    }

    expect(getSpeciesLabel('cat', 'tr')).toBe('Kedi');
    expect(getSpeciesLabel('dog', 'en')).toBe('Dog');
    expect(getCompanionMoodLabel('thriving', 'tr')).toContain('Mutlu');
    expect(getEventTypeLabel('litter_clean', 'tr')).toBe('Kum Temizlendi');
    expect(getEventTypeLabel('walk_start', 'en')).toBe('Start Walk');
    expect(t('tr', 'vaccine.daysOverdue', { days: 5 })).toBe('5 gün gecikti');
    expect(t('en', 'watch.vaccineAlert')).toBe('Upcoming Vaccine Alert');
  });
});
