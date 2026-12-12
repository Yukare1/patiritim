import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addDaysToIso,
  DAY_MS,
  DEFAULT_BREED_ID,
  generateInviteCode,
  HOUR_MS,
  MINUTE_MS,
  toIsoDate,
  type CustomHealthEvent,
  type Locale,
  type OnboardingQuizInput,
  type PetEvent,
  type PetProfile,
  type PetSpecies,
  type PreventativeLogEntry,
  type VaccineLogEntry,
  type WeightEntry,
} from '@pawpulse/core';

export const STORAGE_KEY = '@pawpulse/app_state_v2';

export interface HandoffClaimState {
  puppyId: string;
  claimedBy: string;
  claimedAt: number;
  expiresAt: number;
}

export interface PackFeedItem {
  id: string;
  actorName: string;
  messageEN: string;
  messageTR: string;
  timestamp: number;
  emoji: string;
}

export interface PackState {
  householdName: string;
  inviteCode: string;
  members: Array<{ id: string; name: string; role: 'owner' | 'member' | 'sitter' }>;
  feed: PackFeedItem[];
  isCloudConnected: boolean;
}

export interface ReminderSettings {
  walkPlay: boolean;
  meals: boolean;
  hydration: boolean;
  pottyLitter: boolean;
  vaccines: boolean;
}

export interface AppPersistedState {
  locale: Locale;
  onboardingCompleted: boolean;
  puppies: PetProfile[];
  activePuppyId: string;
  events: PetEvent[];
  vaccineLogsByPuppy: Record<string, VaccineLogEntry[]>;
  preventativeDatesByPuppy: Record<string, Record<string, string | PreventativeLogEntry>>;
  customHealthEventsByPuppy: Record<string, CustomHealthEvent[]>;
  weightsByPuppy: Record<string, WeightEntry[]>;
  clickerRepsToday: number;
  clickerRepsDateIso: string;
  handoffClaim: HandoffClaimState | null;
  pack: PackState;
  reminders: ReminderSettings;
  watchSyncEnabled: boolean;
  lastWatchSyncAt: number | null;
  partnerCode: string | null;
  partnerOrgName: string | null;
  isPro: boolean;
  activePlanId: 'free' | 'pawpulse_puppy_3m_1999' | 'pawpulse_allstages_1y_3999' | 'partner_grant';
  actorName: string;
  onboardingQuiz: OnboardingQuizInput;
}

export function createDefaultBirthDate(ageInWeeks: number, now: number = Date.now()): string {
  const todayIso = toIsoDate(now);
  return addDaysToIso(todayIso, -Math.round(ageInWeeks * 7));
}

export function createSeedEventsForPet(
  petId: string,
  species: PetSpecies = 'dog',
  actorName: string = 'You',
  now: number = Date.now(),
): PetEvent[] {
  if (species === 'cat') {
    return [
      {
        id: `${petId}-cat-1`,
        petId,
        puppyId: petId,
        type: 'play_session',
        timestamp: now - 2 * DAY_MS - 3 * HOUR_MS,
        durationMinutes: 20,
        actorName,
      },
      {
        id: `${petId}-cat-2`,
        petId,
        puppyId: petId,
        type: 'litter_clean',
        timestamp: now - 1 * DAY_MS - 2 * HOUR_MS,
        actorName: 'Partner',
      },
      {
        id: `${petId}-cat-3`,
        petId,
        puppyId: petId,
        type: 'play_session',
        timestamp: now - 1 * DAY_MS - 1 * HOUR_MS,
        durationMinutes: 25,
        actorName,
      },
      {
        id: `${petId}-cat-4`,
        petId,
        puppyId: petId,
        type: 'nap_start',
        timestamp: now - 140 * MINUTE_MS,
        actorName,
      },
      {
        id: `${petId}-cat-5`,
        petId,
        puppyId: petId,
        type: 'nap_end',
        timestamp: now - 42 * MINUTE_MS,
        actorName,
      },
      {
        id: `${petId}-cat-6`,
        petId,
        puppyId: petId,
        type: 'litter_clean',
        timestamp: now - 160 * MINUTE_MS,
        actorName,
      },
      {
        id: `${petId}-cat-7`,
        petId,
        puppyId: petId,
        type: 'litter_visit',
        timestamp: now - 48 * MINUTE_MS,
        actorName,
      },
      {
        id: `${petId}-cat-8`,
        petId,
        puppyId: petId,
        type: 'play_session',
        timestamp: now - 35 * MINUTE_MS,
        durationMinutes: 15,
        actorName,
      },
      {
        id: `${petId}-cat-9`,
        petId,
        puppyId: petId,
        type: 'meal',
        timestamp: now - 24 * MINUTE_MS,
        foodType: 'wet',
        grams: 85,
        kcal: 75,
        actorName,
      },
      {
        id: `${petId}-cat-10`,
        petId,
        puppyId: petId,
        type: 'water',
        timestamp: now - 12 * MINUTE_MS,
        amountMl: 70,
        actorName: 'Partner',
      },
    ];
  }

  return [
    {
      id: `${petId}-seed-1`,
      petId,
      puppyId: petId,
      type: 'pee_outdoor',
      timestamp: now - 2 * DAY_MS - 4 * HOUR_MS,
      actorName,
    },
    {
      id: `${petId}-seed-2`,
      petId,
      puppyId: petId,
      type: 'walk_end',
      timestamp: now - 2 * DAY_MS - 2 * HOUR_MS,
      durationMinutes: 30,
      distanceKm: 1.9,
      actorName,
    },
    {
      id: `${petId}-seed-3`,
      petId,
      puppyId: petId,
      type: 'poop_outdoor',
      timestamp: now - 2 * DAY_MS - 1 * HOUR_MS,
      actorName: 'Partner',
    },
    {
      id: `${petId}-seed-4`,
      petId,
      puppyId: petId,
      type: 'pee_outdoor',
      timestamp: now - 1 * DAY_MS - 5 * HOUR_MS,
      actorName,
    },
    {
      id: `${petId}-seed-5`,
      petId,
      puppyId: petId,
      type: 'walk_end',
      timestamp: now - 1 * DAY_MS - 3 * HOUR_MS,
      durationMinutes: 25,
      distanceKm: 1.6,
      actorName: 'Partner',
    },
    {
      id: `${petId}-seed-6`,
      petId,
      puppyId: petId,
      type: 'pee_outdoor',
      timestamp: now - 1 * DAY_MS - 2 * HOUR_MS,
      actorName,
    },
    {
      id: `${petId}-seed-7`,
      petId,
      puppyId: petId,
      type: 'nap_start',
      timestamp: now - 135 * MINUTE_MS,
      actorName: 'Partner',
    },
    {
      id: `${petId}-seed-8`,
      petId,
      puppyId: petId,
      type: 'nap_end',
      timestamp: now - 34 * MINUTE_MS,
      actorName,
    },
    {
      id: `${petId}-seed-9`,
      petId,
      puppyId: petId,
      type: 'walk_end',
      timestamp: now - 85 * MINUTE_MS,
      durationMinutes: 15,
      distanceKm: 0.9,
      actorName,
    },
    {
      id: `${petId}-seed-10`,
      petId,
      puppyId: petId,
      type: 'pee_outdoor',
      timestamp: now - 30 * MINUTE_MS,
      actorName,
    },
    {
      id: `${petId}-seed-11`,
      petId,
      puppyId: petId,
      type: 'meal',
      timestamp: now - 22 * MINUTE_MS,
      foodType: 'kibble',
      grams: 115,
      kcal: 430,
      actorName,
    },
    {
      id: `${petId}-seed-12`,
      petId,
      puppyId: petId,
      type: 'water',
      timestamp: now - 10 * MINUTE_MS,
      actorName: 'Partner',
      amountMl: 145,
    },
  ];
}

/** Backwards-compatible alias */
export function createSeedEventsForPuppy(
  puppyId: string,
  actorName: string = 'You',
  now: number = Date.now(),
): PetEvent[] {
  return createSeedEventsForPet(puppyId, 'dog', actorName, now);
}

export function createSeedWeightsForPuppy(
  puppyId: string,
  ageInWeeks: number,
  currentWeightKg: number,
  now: number = Date.now(),
): WeightEntry[] {
  const todayIso = toIsoDate(now);
  const w1 = Math.max(0.5, Number((currentWeightKg * 0.78).toFixed(2)));
  const w2 = Math.max(0.7, Number((currentWeightKg * 0.9).toFixed(2)));
  const w3 = Number(currentWeightKg.toFixed(2));

  return [
    {
      id: `${puppyId}-wt-1`,
      dateIso: addDaysToIso(todayIso, -21),
      weightKg: w1,
      ageInWeeks: Math.max(6, Math.round(ageInWeeks - 3)),
    },
    {
      id: `${puppyId}-wt-2`,
      dateIso: addDaysToIso(todayIso, -10),
      weightKg: w2,
      ageInWeeks: Math.max(7, Math.round(ageInWeeks - 1.5)),
    },
    {
      id: `${puppyId}-wt-3`,
      dateIso: todayIso,
      weightKg: w3,
      ageInWeeks: Math.round(ageInWeeks),
    },
  ];
}

export function createSeedVaccinesForPet(
  species: PetSpecies,
  birthDateIso: string,
  now: number = Date.now(),
): VaccineLogEntry[] {
  const todayIso = toIsoDate(now);
  if (species === 'cat') {
    return [
      {
        vaccineId: 'fvrcp_1',
        completedDateIso: addDaysToIso(birthDateIso, 8 * 7),
        nextDueDateIso: addDaysToIso(todayIso, 7),
        clinicName: 'Oakwood Vet Care',
      },
    ];
  }
  return [
    {
      vaccineId: 'dhpp_1',
      completedDateIso: addDaysToIso(birthDateIso, 8 * 7),
      clinicName: 'Oakwood Vet Care',
    },
  ];
}

export function createInitialAppState(now: number = Date.now()): AppPersistedState {
  const puppyId = 'puppy-primary';
  const defaultAgeWeeks = 12;
  const defaultWeight = 7.4;
  const birthDateIso = createDefaultBirthDate(defaultAgeWeeks, now);
  const todayIso = toIsoDate(now);

  const defaultPuppy: PetProfile = {
    id: puppyId,
    name: 'Milo',
    species: 'dog',
    breedId: DEFAULT_BREED_ID,
    birthDateIso,
    currentWeightKg: defaultWeight,
    sex: 'male',
    neutered: false,
    activityLevel: 'moderate',
    wakeTimeMinutes: 420,
    bedTimeMinutes: 1320,
    avatarEmoji: '🐶',
    avatarColor: '#E05A3F',
    foodBrand: 'Puppy Growth Salmon & Rice',
    kcalPer100g: 375,
  };

  return {
    locale: 'en',
    onboardingCompleted: false,
    puppies: [defaultPuppy],
    activePuppyId: puppyId,
    events: createSeedEventsForPet(puppyId, 'dog', 'You', now),
    vaccineLogsByPuppy: {
      [puppyId]: createSeedVaccinesForPet('dog', birthDateIso, now),
    },
    preventativeDatesByPuppy: {
      [puppyId]: {
        flea_tick: {
          preventativeId: 'flea_tick',
          completedDateIso: addDaysToIso(todayIso, -24),
          nextDueDateIso: addDaysToIso(todayIso, 6),
          clinicName: 'Oakwood Vet Care',
        },
        heartworm: {
          preventativeId: 'heartworm',
          completedDateIso: addDaysToIso(todayIso, -18),
        },
      },
    },
    customHealthEventsByPuppy: {
      [puppyId]: [],
    },
    weightsByPuppy: {
      [puppyId]: createSeedWeightsForPuppy(puppyId, defaultAgeWeeks, defaultWeight, now),
    },
    clickerRepsToday: 12,
    clickerRepsDateIso: todayIso,
    handoffClaim: null,
    pack: {
      householdName: "Milo's Pack",
      inviteCode: generateInviteCode(),
      members: [
        { id: 'member-you', name: 'You', role: 'owner' },
        { id: 'member-partner', name: 'Partner', role: 'member' },
      ],
      feed: [
        {
          id: 'feed-1',
          actorName: 'Partner',
          messageEN: 'Logged Drank Water (145 ml)',
          messageTR: 'Su İçti kaydı ekledi (145 ml)',
          timestamp: now - 10 * MINUTE_MS,
          emoji: '💧',
        },
        {
          id: 'feed-2',
          actorName: 'You',
          messageEN: 'Logged Morning Walk (15m • 0.9 km)',
          messageTR: 'Sabah Yürüyüşü kaydetti (15dk • 0.9 km)',
          timestamp: now - 85 * MINUTE_MS,
          emoji: '🦮',
        },
      ],
      isCloudConnected: false,
    },
    reminders: {
      walkPlay: true,
      meals: true,
      hydration: true,
      pottyLitter: true,
      vaccines: true,
    },
    watchSyncEnabled: true,
    lastWatchSyncAt: now - 3 * MINUTE_MS,
    partnerCode: null,
    partnerOrgName: null,
    isPro: false,
    activePlanId: 'free',
    actorName: 'You',
    onboardingQuiz: {
      species: 'dog',
      puppyName: 'Milo',
      breedId: DEFAULT_BREED_ID,
      ageInWeeks: defaultAgeWeeks,
      accidentsPerWeek: 6,
      nightWakeups: 2,
      bitingSeverity: 'medium',
      householdSize: 2,
    },
  };
}

export async function loadAppState(): Promise<AppPersistedState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialAppState();
    }
    const parsed = JSON.parse(raw) as Partial<AppPersistedState>;
    const base = createInitialAppState();
    return {
      ...base,
      ...parsed,
      puppies: parsed.puppies && parsed.puppies.length > 0 ? parsed.puppies : base.puppies,
      pack: parsed.pack ? { ...base.pack, ...parsed.pack } : base.pack,
      reminders: parsed.reminders ? { ...base.reminders, ...parsed.reminders } : base.reminders,
      customHealthEventsByPuppy:
        parsed.customHealthEventsByPuppy ?? base.customHealthEventsByPuppy,
    };
  } catch {
    return createInitialAppState();
  }
}

export async function saveAppState(state: AppPersistedState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Graceful no-op if storage quota is full in private web browsing
  }
}
