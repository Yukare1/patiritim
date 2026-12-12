import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildCarePassport,
  calculateCompanionStats,
  calculateDailyNutrition,
  calculateGamificationStats,
  calculateNutritionSummary,
  calculateWalkGoalProgress,
  calculateWeightPercentile,
  evaluateCompanionBadges,
  generateDailyQuests,
  generateDailySchedule,
  generateInviteCode,
  generateWeeklyReportCard,
  getAgeInWeeks,
  getAllHealthDateEvents,
  getBreedById,
  getEventTypeLabel,
  getLifeStage,
  getNextUpcomingHealthEvent,
  getPreventativeReminders,
  getVaccineSchedule,
  MINUTE_MS,
  predictNapAndLandshark,
  predictPottyWindow,
  resolvePetSpecies,
  toIsoDate,
  type BreedInfo,
  type CarePassportData,
  type CompanionBadge,
  type CompanionStats,
  type CustomHealthEvent,
  type DailyQuest,
  type DailySchedule,
  type EventType,
  type FoodType,
  type GamificationStats,
  type LifeStageInfo,
  type Locale,
  type NapPrediction,
  type NutritionPlan,
  type NutritionSummary,
  type OnboardingQuizInput,
  type PetEvent,
  type PetProfile,
  type PetSpecies,
  type PottyPrediction,
  type PreventativeLogEntry,
  type PreventativeReminder,
  type UpcomingHealthEvent,
  type VaccineItem,
  type VaccineLogEntry,
  type WalkGoalProgress,
  type WeeklyReportCard,
  type WeightEntry,
  type WeightPercentileResult,
} from '@pawpulse/core';
import {
  createDefaultBirthDate,
  createInitialAppState,
  createSeedEventsForPet,
  createSeedVaccinesForPet,
  createSeedWeightsForPuppy,
  loadAppState,
  saveAppState,
  type AppPersistedState,
  type PackFeedItem,
  type ReminderSettings,
} from '../services/storage';
import {
  joinHouseholdPack,
  redeemBreederOrShelterCode,
  syncEventToPackCloud,
} from '../services/packSync';
import { purchasePlan, restorePurchases, type SubscriptionPlanId } from '../services/purchases';
import { triggerHaptic } from '../services/soundEngine';
import { buildWidgetSnapshot, publishWidgetSnapshot } from '../services/widgetBridge';

export interface LogEventOptions {
  actorName?: string;
  notes?: string;
  amountMl?: number;
  durationMinutes?: number;
  distanceKm?: number;
  grams?: number;
  kcal?: number;
  foodType?: FoodType;
  medicationName?: string;
}

export interface AppContextValue {
  hydrated: boolean;
  state: AppPersistedState;
  now: number;
  activePuppy: PetProfile;
  activeSpecies: PetSpecies;
  activeBreed: BreedInfo;
  activeAgeWeeks: number;
  activeEvents: PetEvent[];
  activeVaccineLogs: VaccineLogEntry[];
  activePreventativeLogs: Record<string, string | PreventativeLogEntry>;
  activeCustomHealthEvents: CustomHealthEvent[];
  activeWeights: WeightEntry[];
  companionStats: CompanionStats;
  walkProgress: WalkGoalProgress;
  dailyQuests: DailyQuest[];
  companionBadges: CompanionBadge[];
  nutritionSummary: NutritionSummary;
  pottyPrediction: PottyPrediction;
  napPrediction: NapPrediction;
  dailySchedule: DailySchedule;
  gamification: GamificationStats;
  lifeStage: LifeStageInfo;
  vaccines: VaccineItem[];
  preventatives: PreventativeReminder[];
  allHealthDateEvents: UpcomingHealthEvent[];
  nextUpcomingHealthEvent: UpcomingHealthEvent | null;
  weightPercentile: WeightPercentileResult;
  nutritionPlan: NutritionPlan;
  weeklyReport: WeeklyReportCard;
  carePassport: CarePassportData;
  toastMessage: string | null;
  showPaywallModal: boolean;
  setShowPaywallModal: (open: boolean) => void;
  setLocale: (locale: Locale) => void;
  logEvent: (type: EventType, options?: LogEventOptions) => void;
  deleteEvent: (eventId: string) => void;
  startActivitySession: () => void;
  finishActivitySession: () => void;
  claimHandoff: (memberName?: string) => void;
  releaseHandoff: () => void;
  completeHandoffWithOutcome: (outcome: 'pee_outdoor' | 'accident') => void;
  toggleVaccineCompleted: (vaccineId: string) => void;
  saveVaccineLog: (entry: VaccineLogEntry) => void;
  clearVaccineLog: (vaccineId: string) => void;
  markPreventativeCompleted: (preventativeId: string) => void;
  savePreventativeLog: (entry: PreventativeLogEntry) => void;
  addCustomHealthEvent: (event: Omit<CustomHealthEvent, 'id'>) => void;
  updateCustomHealthEvent: (event: CustomHealthEvent) => void;
  deleteCustomHealthEvent: (eventId: string) => void;
  addWeightEntry: (weightKg: number, notes?: string) => void;
  incrementClickerRep: () => void;
  resetClickerReps: () => void;
  switchPuppy: (puppyId: string) => void;
  addPuppy: (input: {
    species: PetSpecies;
    name: string;
    breedId: string;
    ageInWeeks: number;
    currentWeightKg: number;
    avatarEmoji: string;
    avatarColor: string;
  }) => void;
  updateActivePuppy: (patch: Partial<PetProfile>) => void;
  toggleReminder: (key: keyof ReminderSettings) => void;
  syncToAppleWatch: () => void;
  completeOnboarding: (payload: {
    locale: Locale;
    species: PetSpecies;
    puppyName: string;
    avatarEmoji: string;
    avatarColor: string;
    breedId: string;
    ageInWeeks: number;
    currentWeightKg: number;
    quiz: OnboardingQuizInput;
    selectedPlanId?: SubscriptionPlanId | 'free';
  }) => Promise<void>;
  replayOnboarding: () => void;
  buySubscriptionPlan: (planId: SubscriptionPlanId) => Promise<{ ok: boolean; message: string }>;
  restoreUserPurchases: () => Promise<{ ok: boolean; message: string }>;
  toggleSandboxPro: () => void;
  joinPackByCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  rotateInviteCode: () => void;
  simulatePartnerAction: () => void;
  applyBreederPartnerCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  exportAllDataJson: () => string;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const EVENT_EMOJI: Record<EventType, string> = {
  pee_outdoor: '💧',
  pee_indoor: '⚠️',
  poop_outdoor: '💩',
  poop_indoor: '⚠️',
  poop_soft: '🩺',
  water: '🥣',
  meal: '🍖',
  treat: '🦴',
  nap_start: '💤',
  nap_end: '☀️',
  play_start: '🎾',
  play_end: '🏁',
  play_session: '🪶',
  walk: '🦮',
  walk_start: '🚶',
  walk_end: '🏁',
  litter_clean: '✨',
  litter_visit: '🐾',
  grooming: '🪮',
  medication: '💊',
  accident: '🧻',
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppPersistedState>(() => createInitialAppState());
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showPaywallModal, setShowPaywallModal] = useState(false);

  useEffect(() => {
    let active = true;
    void loadAppState().then((loaded) => {
      if (!active) return;
      const todayIso = toIsoDate(Date.now());
      if (loaded.clickerRepsDateIso !== todayIso) {
        loaded.clickerRepsToday = 0;
        loaded.clickerRepsDateIso = todayIso;
      }
      setState(loaded);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void saveAppState(state);
  }, [state, hydrated]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (state.handoffClaim && now > state.handoffClaim.expiresAt) {
      setState((prev) => ({ ...prev, handoffClaim: null }));
    }
  }, [now, state.handoffClaim]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const activePuppy = useMemo<PetProfile>(() => {
    return state.puppies.find((p) => p.id === state.activePuppyId) ?? state.puppies[0];
  }, [state.puppies, state.activePuppyId]);

  const activeSpecies = useMemo(() => resolvePetSpecies(activePuppy), [activePuppy]);
  const activeBreed = useMemo(() => getBreedById(activePuppy.breedId), [activePuppy.breedId]);

  const activeAgeWeeks = useMemo(
    () => activePuppy.ageInWeeks ?? getAgeInWeeks(activePuppy.birthDateIso, now),
    [activePuppy.ageInWeeks, activePuppy.birthDateIso, now],
  );

  const activeEvents = useMemo(
    () =>
      state.events.filter(
        (e) =>
          (!e.petId && !e.puppyId) ||
          e.petId === activePuppy.id ||
          e.puppyId === activePuppy.id,
      ),
    [state.events, activePuppy.id],
  );

  const activeVaccineLogs = useMemo(
    () => state.vaccineLogsByPuppy[activePuppy.id] ?? [],
    [state.vaccineLogsByPuppy, activePuppy.id],
  );

  const activePreventativeLogs = useMemo(
    () => state.preventativeDatesByPuppy[activePuppy.id] ?? {},
    [state.preventativeDatesByPuppy, activePuppy.id],
  );

  const activeCustomHealthEvents = useMemo(
    () => state.customHealthEventsByPuppy[activePuppy.id] ?? [],
    [state.customHealthEventsByPuppy, activePuppy.id],
  );

  const activeWeights = useMemo(
    () => state.weightsByPuppy[activePuppy.id] ?? [],
    [state.weightsByPuppy, activePuppy.id],
  );

  // Live deterministic engines from @pawpulse/core (0 AI API!)
  const companionStats = useMemo(
    () => calculateCompanionStats(activePuppy, activeEvents, now),
    [activePuppy, activeEvents, now],
  );

  const walkProgress = useMemo(
    () => calculateWalkGoalProgress(activePuppy, activeEvents, now),
    [activePuppy, activeEvents, now],
  );

  const dailyQuests = useMemo(
    () => generateDailyQuests(activePuppy, activeEvents, now),
    [activePuppy, activeEvents, now],
  );

  const companionBadges = useMemo(
    () => evaluateCompanionBadges(activePuppy, activeEvents, now),
    [activePuppy, activeEvents, now],
  );

  const nutritionSummary = useMemo(
    () => calculateNutritionSummary(activePuppy, activeEvents, now),
    [activePuppy, activeEvents, now],
  );

  const pottyPrediction = useMemo(
    () => predictPottyWindow(activePuppy, activeEvents, now),
    [activePuppy, activeEvents, now],
  );

  const napPrediction = useMemo(
    () => predictNapAndLandshark(activePuppy, activeEvents, now),
    [activePuppy, activeEvents, now],
  );

  const dailySchedule = useMemo(
    () =>
      generateDailySchedule({
        species: activeSpecies,
        breedId: activePuppy.breedId,
        ageInWeeks: activeAgeWeeks,
        wakeTimeMinutes: activePuppy.wakeTimeMinutes ?? 420,
        bedTimeMinutes: activePuppy.bedTimeMinutes ?? 1320,
        activityLevel: activePuppy.activityLevel,
        weightKg: activePuppy.currentWeightKg,
      }),
    [
      activeSpecies,
      activePuppy.breedId,
      activeAgeWeeks,
      activePuppy.wakeTimeMinutes,
      activePuppy.bedTimeMinutes,
      activePuppy.activityLevel,
      activePuppy.currentWeightKg,
    ],
  );

  const gamification = useMemo(
    () => calculateGamificationStats(activeEvents, now, activePuppy),
    [activeEvents, now, activePuppy],
  );

  const lifeStage = useMemo(
    () => getLifeStage(activeAgeWeeks, activeBreed),
    [activeAgeWeeks, activeBreed],
  );

  const vaccines = useMemo(
    () =>
      getVaccineSchedule(
        activePuppy.birthDateIso,
        activeVaccineLogs,
        now,
        activeSpecies,
        activeCustomHealthEvents,
      ),
    [activePuppy.birthDateIso, activeVaccineLogs, now, activeSpecies, activeCustomHealthEvents],
  );

  const preventatives = useMemo(
    () =>
      getPreventativeReminders(
        activePuppy.birthDateIso,
        activePreventativeLogs,
        now,
        activeSpecies,
      ),
    [activePuppy.birthDateIso, activePreventativeLogs, now, activeSpecies],
  );

  const allHealthDateEvents = useMemo(
    () =>
      getAllHealthDateEvents(activePuppy, {
        vaccineLogs: activeVaccineLogs,
        preventativeLogs: activePreventativeLogs,
        customEvents: activeCustomHealthEvents,
        now,
      }),
    [activePuppy, activeVaccineLogs, activePreventativeLogs, activeCustomHealthEvents, now],
  );

  const nextUpcomingHealthEvent = useMemo(
    () =>
      getNextUpcomingHealthEvent(activePuppy, {
        vaccineLogs: activeVaccineLogs,
        preventativeLogs: activePreventativeLogs,
        customEvents: activeCustomHealthEvents,
        now,
      }),
    [activePuppy, activeVaccineLogs, activePreventativeLogs, activeCustomHealthEvents, now],
  );

  const weightPercentile = useMemo(
    () => calculateWeightPercentile(activePuppy.breedId, activeAgeWeeks, activePuppy.currentWeightKg),
    [activePuppy.breedId, activeAgeWeeks, activePuppy.currentWeightKg],
  );

  const nutritionPlan = useMemo(
    () =>
      calculateDailyNutrition({
        species: activeSpecies,
        weightKg: activePuppy.currentWeightKg,
        ageInWeeks: activeAgeWeeks,
        breedId: activePuppy.breedId,
        neutered: activePuppy.neutered,
        activityLevel: activePuppy.activityLevel,
        kcalPer100g: activePuppy.kcalPer100g,
        wetFoodRatio: activePuppy.wetFoodRatio,
      }),
    [
      activeSpecies,
      activePuppy.currentWeightKg,
      activeAgeWeeks,
      activePuppy.breedId,
      activePuppy.neutered,
      activePuppy.activityLevel,
      activePuppy.kcalPer100g,
      activePuppy.wetFoodRatio,
    ],
  );

  const weeklyReport = useMemo(
    () => generateWeeklyReportCard(activePuppy, activeEvents, now),
    [activePuppy, activeEvents, now],
  );

  const carePassport = useMemo(
    () =>
      buildCarePassport(activePuppy, activeEvents, activeVaccineLogs, now, {
        preventativeLogs: activePreventativeLogs,
        customHealthEvents: activeCustomHealthEvents,
      }),
    [
      activePuppy,
      activeEvents,
      activeVaccineLogs,
      activePreventativeLogs,
      activeCustomHealthEvents,
      now,
    ],
  );

  // Keep Widget & Apple Watch snapshot updated
  useEffect(() => {
    if (!hydrated) return;
    const snapshot = buildWidgetSnapshot({
      puppy: activePuppy,
      potty: pottyPrediction,
      nap: napPrediction,
      stats: gamification,
      companionStats,
      walkProgress,
      nextUpcomingHealth: nextUpcomingHealthEvent,
      claimedBy: state.handoffClaim?.claimedBy ?? null,
      locale: state.locale,
      now,
    });
    void publishWidgetSnapshot(snapshot);
  }, [
    hydrated,
    activePuppy,
    pottyPrediction.state,
    pottyPrediction.nextPeeAt,
    pottyPrediction.riskPercent,
    napPrediction.landsharkLevel,
    napPrediction.isSleeping,
    gamification.cleanCarpetStreakDays,
    companionStats.overallVitality,
    walkProgress.dailyCompletedMinutes,
    nextUpcomingHealthEvent?.id,
    nextUpcomingHealthEvent?.daysUntilDue,
    state.handoffClaim?.claimedBy,
    state.locale,
  ]);

  const setLocale = useCallback((locale: Locale) => {
    setState((prev) => ({ ...prev, locale }));
  }, []);

  const logEvent = useCallback(
    (type: EventType, options?: LogEventOptions) => {
      const ts = Date.now();
      const actor = options?.actorName ?? state.actorName;
      const newEvent: PetEvent = {
        id: `evt-${ts}-${Math.random().toString(36).slice(2, 7)}`,
        petId: activePuppy.id,
        puppyId: activePuppy.id,
        type,
        timestamp: ts,
        actorName: actor,
        notes: options?.notes,
        amountMl: options?.amountMl,
        durationMinutes: options?.durationMinutes,
        distanceKm: options?.distanceKm,
        grams: options?.grams,
        kcal: options?.kcal,
        foodType: options?.foodType,
        medicationName: options?.medicationName,
      };

      const labelEN = getEventTypeLabel(type, 'en');
      const labelTR = getEventTypeLabel(type, 'tr');

      const feedEntry: PackFeedItem = {
        id: `feed-${ts}`,
        actorName: actor,
        messageEN: `Logged ${labelEN} for ${activePuppy.name}`,
        messageTR: `${activePuppy.name} için ${labelTR} kaydetti`,
        timestamp: ts,
        emoji: EVENT_EMOJI[type],
      };

      void triggerHaptic(type === 'accident' || type === 'pee_indoor' ? 'warning' : 'success');

      setState((prev) => ({
        ...prev,
        events: [...prev.events, newEvent],
        handoffClaim:
          type === 'pee_outdoor' ||
          type === 'poop_outdoor' ||
          type === 'accident' ||
          type === 'walk_end' ||
          type === 'litter_clean'
            ? null
            : prev.handoffClaim,
        pack: {
          ...prev.pack,
          feed: [feedEntry, ...prev.pack.feed].slice(0, 30),
        },
      }));

      void syncEventToPackCloud(`local-pack-${state.pack.inviteCode}`, newEvent);

      const label = state.locale === 'tr' ? labelTR : labelEN;
      const hint =
        type === 'nap_end' && activeSpecies === 'dog'
          ? state.locale === 'tr'
            ? ' • 5 dk Altın Pencere aktif!'
            : ' • 5m Golden Window active!'
          : type === 'litter_clean'
            ? state.locale === 'tr'
              ? ' • Kum tazeliği %100!'
              : ' • Litter freshness 100%!'
            : options?.durationMinutes
              ? ` • ${options.durationMinutes}m`
              : options?.amountMl
                ? ` • ${options.amountMl} ml`
                : '';
      showToast(`${EVENT_EMOJI[type]} ${label}${hint}`);
    },
    [
      activePuppy.id,
      activePuppy.name,
      activeSpecies,
      state.actorName,
      state.locale,
      state.pack.inviteCode,
      showToast,
    ],
  );

  const deleteEvent = useCallback((eventId: string) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== eventId),
    }));
  }, []);

  const startActivitySession = useCallback(() => {
    if (activeSpecies === 'cat') {
      logEvent('play_start');
    } else {
      logEvent('walk_start');
    }
  }, [activeSpecies, logEvent]);

  const finishActivitySession = useCallback(() => {
    const elapsedMin = Math.max(5, walkProgress.activeSessionElapsedMinutes || (activeSpecies === 'cat' ? 15 : 20));
    if (activeSpecies === 'cat') {
      logEvent('play_session', { durationMinutes: elapsedMin });
    } else {
      const estKm = Number(((elapsedMin / 60) * 3.5).toFixed(2));
      logEvent('walk_end', { durationMinutes: elapsedMin, distanceKm: estKm });
    }
  }, [activeSpecies, walkProgress.activeSessionElapsedMinutes, logEvent]);

  const claimHandoff = useCallback(
    (memberName?: string) => {
      const ts = Date.now();
      const claimer = memberName ?? state.actorName;
      void triggerHaptic('medium');
      const feedEntry: PackFeedItem = {
        id: `feed-claim-${ts}`,
        actorName: claimer,
        messageEN: `On care duty for ${activePuppy.name} 🏃`,
        messageTR: `${activePuppy.name} bakımını üstlendi 🏃`,
        timestamp: ts,
        emoji: '🏃',
      };
      setState((prev) => ({
        ...prev,
        handoffClaim: {
          puppyId: activePuppy.id,
          claimedBy: claimer,
          claimedAt: ts,
          expiresAt: ts + 15 * MINUTE_MS,
        },
        pack: {
          ...prev.pack,
          feed: [feedEntry, ...prev.pack.feed].slice(0, 30),
        },
      }));
      showToast(
        state.locale === 'tr'
          ? `🏃 Harika! Aileye "${claimer} ilgileniyor" bildirildi.`
          : `🏃 Pack notified: ${claimer} has got ${activePuppy.name}!`,
      );
    },
    [activePuppy.id, activePuppy.name, state.actorName, state.locale, showToast],
  );

  const releaseHandoff = useCallback(() => {
    setState((prev) => ({ ...prev, handoffClaim: null }));
  }, []);

  const completeHandoffWithOutcome = useCallback(
    (outcome: 'pee_outdoor' | 'accident') => {
      logEvent(outcome);
    },
    [logEvent],
  );

  const saveVaccineLog = useCallback(
    (entry: VaccineLogEntry) => {
      void triggerHaptic('success');
      setState((prev) => {
        const current = prev.vaccineLogsByPuppy[activePuppy.id] ?? [];
        const filtered = current.filter((v) => v.vaccineId !== entry.vaccineId);
        return {
          ...prev,
          vaccineLogsByPuppy: {
            ...prev.vaccineLogsByPuppy,
            [activePuppy.id]: [...filtered, entry],
          },
        };
      });
      showToast(
        state.locale === 'tr'
          ? `💉 Aşı tarihi kaydedildi (${entry.completedDateIso})`
          : `💉 Vaccine date saved (${entry.completedDateIso})`,
      );
    },
    [activePuppy.id, state.locale, showToast],
  );

  const clearVaccineLog = useCallback(
    (vaccineId: string) => {
      void triggerHaptic('light');
      setState((prev) => {
        const current = prev.vaccineLogsByPuppy[activePuppy.id] ?? [];
        return {
          ...prev,
          vaccineLogsByPuppy: {
            ...prev.vaccineLogsByPuppy,
            [activePuppy.id]: current.filter((v) => v.vaccineId !== vaccineId),
          },
        };
      });
    },
    [activePuppy.id],
  );

  const toggleVaccineCompleted = useCallback(
    (vaccineId: string) => {
      const todayIso = toIsoDate(Date.now());
      const current = state.vaccineLogsByPuppy[activePuppy.id] ?? [];
      const exists = current.some((v) => v.vaccineId === vaccineId);
      if (exists) {
        clearVaccineLog(vaccineId);
      } else {
        saveVaccineLog({ vaccineId, completedDateIso: todayIso });
      }
    },
    [activePuppy.id, state.vaccineLogsByPuppy, clearVaccineLog, saveVaccineLog],
  );

  const savePreventativeLog = useCallback(
    (entry: PreventativeLogEntry) => {
      void triggerHaptic('success');
      setState((prev) => ({
        ...prev,
        preventativeDatesByPuppy: {
          ...prev.preventativeDatesByPuppy,
          [activePuppy.id]: {
            ...(prev.preventativeDatesByPuppy[activePuppy.id] ?? {}),
            [entry.preventativeId]: entry,
          },
        },
      }));
      showToast(
        state.locale === 'tr'
          ? `🛡️ Koruma tarihi kaydedildi (${entry.completedDateIso})`
          : `🛡️ Preventative date saved (${entry.completedDateIso})`,
      );
    },
    [activePuppy.id, state.locale, showToast],
  );

  const markPreventativeCompleted = useCallback(
    (preventativeId: string) => {
      const todayIso = toIsoDate(Date.now());
      savePreventativeLog({ preventativeId, completedDateIso: todayIso });
    },
    [savePreventativeLog],
  );

  const addCustomHealthEvent = useCallback(
    (input: Omit<CustomHealthEvent, 'id'>) => {
      const newItem: CustomHealthEvent = {
        ...input,
        id: `custom-health-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        species: input.species ?? activeSpecies,
      };
      void triggerHaptic('success');
      setState((prev) => ({
        ...prev,
        customHealthEventsByPuppy: {
          ...prev.customHealthEventsByPuppy,
          [activePuppy.id]: [...(prev.customHealthEventsByPuppy[activePuppy.id] ?? []), newItem],
        },
      }));
      showToast(
        state.locale === 'tr'
          ? `📅 Özel sağlık tarihi eklendi (${newItem.nextDueDateIso})`
          : `📅 Custom health date added (${newItem.nextDueDateIso})`,
      );
    },
    [activePuppy.id, activeSpecies, state.locale, showToast],
  );

  const updateCustomHealthEvent = useCallback(
    (updated: CustomHealthEvent) => {
      void triggerHaptic('success');
      setState((prev) => ({
        ...prev,
        customHealthEventsByPuppy: {
          ...prev.customHealthEventsByPuppy,
          [activePuppy.id]: (prev.customHealthEventsByPuppy[activePuppy.id] ?? []).map((ev) =>
            ev.id === updated.id ? updated : ev,
          ),
        },
      }));
      showToast(
        state.locale === 'tr' ? '✅ Sağlık kaydı güncellendi' : '✅ Health record updated',
      );
    },
    [activePuppy.id, state.locale, showToast],
  );

  const deleteCustomHealthEvent = useCallback(
    (eventId: string) => {
      void triggerHaptic('light');
      setState((prev) => ({
        ...prev,
        customHealthEventsByPuppy: {
          ...prev.customHealthEventsByPuppy,
          [activePuppy.id]: (prev.customHealthEventsByPuppy[activePuppy.id] ?? []).filter(
            (ev) => ev.id !== eventId,
          ),
        },
      }));
    },
    [activePuppy.id],
  );

  const addWeightEntry = useCallback(
    (weightKg: number, notes?: string) => {
      const clean = Number(weightKg.toFixed(2));
      if (!Number.isFinite(clean) || clean <= 0.2 || clean > 120) return;
      const todayIso = toIsoDate(Date.now());
      const entry: WeightEntry = {
        id: `wt-${Date.now()}`,
        dateIso: todayIso,
        weightKg: clean,
        ageInWeeks: Math.round(activeAgeWeeks),
        notes,
      };
      void triggerHaptic('success');
      setState((prev) => ({
        ...prev,
        puppies: prev.puppies.map((p) =>
          p.id === activePuppy.id ? { ...p, currentWeightKg: clean } : p,
        ),
        weightsByPuppy: {
          ...prev.weightsByPuppy,
          [activePuppy.id]: [...(prev.weightsByPuppy[activePuppy.id] ?? []), entry],
        },
      }));
      showToast(
        state.locale === 'tr'
          ? `⚖️ ${clean} kg büyüme eğrisine eklendi!`
          : `⚖️ Logged ${clean} kg on growth curve!`,
      );
    },
    [activeAgeWeeks, activePuppy.id, state.locale, showToast],
  );

  const incrementClickerRep = useCallback(() => {
    const todayIso = toIsoDate(Date.now());
    setState((prev) => ({
      ...prev,
      clickerRepsToday: prev.clickerRepsDateIso === todayIso ? prev.clickerRepsToday + 1 : 1,
      clickerRepsDateIso: todayIso,
    }));
  }, []);

  const resetClickerReps = useCallback(() => {
    setState((prev) => ({
      ...prev,
      clickerRepsToday: 0,
      clickerRepsDateIso: toIsoDate(Date.now()),
    }));
  }, []);

  const switchPuppy = useCallback((puppyId: string) => {
    setState((prev) => ({
      ...prev,
      activePuppyId: puppyId,
      handoffClaim: null,
    }));
  }, []);

  const addPuppy = useCallback(
    (input: {
      species: PetSpecies;
      name: string;
      breedId: string;
      ageInWeeks: number;
      currentWeightKg: number;
      avatarEmoji: string;
      avatarColor: string;
    }) => {
      const ts = Date.now();
      const id = `pet-${ts}`;
      const birthDateIso = createDefaultBirthDate(input.ageInWeeks, ts);
      const newPet: PetProfile = {
        id,
        species: input.species,
        name: input.name.trim() || (input.species === 'cat' ? 'Luna' : 'Buddy'),
        breedId: input.breedId,
        birthDateIso,
        currentWeightKg: input.currentWeightKg,
        activityLevel: 'moderate',
        wakeTimeMinutes: 420,
        bedTimeMinutes: 1320,
        avatarEmoji: input.avatarEmoji,
        avatarColor: input.avatarColor,
        kcalPer100g: input.species === 'cat' ? 385 : 370,
        wetFoodRatio: input.species === 'cat' ? 0.35 : 0,
      };
      setState((prev) => ({
        ...prev,
        puppies: [...prev.puppies, newPet],
        activePuppyId: id,
        events: [...prev.events, ...createSeedEventsForPet(id, input.species, prev.actorName, ts)],
        weightsByPuppy: {
          ...prev.weightsByPuppy,
          [id]: createSeedWeightsForPuppy(id, input.ageInWeeks, input.currentWeightKg, ts),
        },
        vaccineLogsByPuppy: {
          ...prev.vaccineLogsByPuppy,
          [id]: createSeedVaccinesForPet(input.species, birthDateIso, ts),
        },
        customHealthEventsByPuppy: {
          ...prev.customHealthEventsByPuppy,
          [id]: [],
        },
      }));
      showToast(
        state.locale === 'tr'
          ? `🐾 ${newPet.name} sürüye eklendi!`
          : `🐾 ${newPet.name} added to your Pack!`,
      );
    },
    [state.locale, showToast],
  );

  const updateActivePuppy = useCallback(
    (patch: Partial<PetProfile>) => {
      setState((prev) => ({
        ...prev,
        puppies: prev.puppies.map((p) => (p.id === activePuppy.id ? { ...p, ...patch } : p)),
      }));
    },
    [activePuppy.id],
  );

  const toggleReminder = useCallback((key: keyof ReminderSettings) => {
    void triggerHaptic('light');
    setState((prev) => ({
      ...prev,
      reminders: {
        ...prev.reminders,
        [key]: !prev.reminders[key],
      },
    }));
  }, []);

  const syncToAppleWatch = useCallback(() => {
    const ts = Date.now();
    void triggerHaptic('success');
    setState((prev) => ({
      ...prev,
      watchSyncEnabled: true,
      lastWatchSyncAt: ts,
    }));
    showToast(
      state.locale === 'tr'
        ? `⌚ ${activePuppy.name} verileri Apple Watch ile eşitlendi!`
        : `⌚ Synced ${activePuppy.name} snapshot to Apple Watch!`,
    );
  }, [activePuppy.name, state.locale, showToast]);

  const completeOnboarding = useCallback(
    async (payload: {
      locale: Locale;
      species: PetSpecies;
      puppyName: string;
      avatarEmoji: string;
      avatarColor: string;
      breedId: string;
      ageInWeeks: number;
      currentWeightKg: number;
      quiz: OnboardingQuizInput;
      selectedPlanId?: SubscriptionPlanId | 'free';
    }) => {
      const ts = Date.now();
      let unlockedPro = false;
      let planId: AppPersistedState['activePlanId'] = 'free';

      if (payload.selectedPlanId && payload.selectedPlanId !== 'free') {
        const result = await purchasePlan(payload.selectedPlanId);
        if (result.success) {
          unlockedPro = true;
          planId = payload.selectedPlanId;
        }
      }

      const puppyId = state.puppies[0]?.id ?? 'puppy-primary';
      const cleanName =
        payload.puppyName.trim() || (payload.species === 'cat' ? 'Luna' : 'Milo');
      const birthDateIso = createDefaultBirthDate(payload.ageInWeeks, ts);

      const updatedPet: PetProfile = {
        ...(state.puppies[0] ?? { id: puppyId }),
        id: puppyId,
        species: payload.species,
        name: cleanName,
        breedId: payload.breedId,
        birthDateIso,
        ageInWeeks: undefined,
        currentWeightKg: payload.currentWeightKg,
        avatarEmoji: payload.avatarEmoji,
        avatarColor: payload.avatarColor,
        wakeTimeMinutes: 420,
        bedTimeMinutes: 1320,
        activityLevel: 'moderate',
        kcalPer100g: payload.species === 'cat' ? 385 : 375,
        wetFoodRatio: payload.species === 'cat' ? 0.35 : 0,
      };

      setState((prev) => ({
        ...prev,
        locale: payload.locale,
        onboardingCompleted: true,
        puppies: [updatedPet, ...prev.puppies.slice(1)],
        activePuppyId: puppyId,
        events: createSeedEventsForPet(puppyId, payload.species, prev.actorName, ts),
        vaccineLogsByPuppy: {
          ...prev.vaccineLogsByPuppy,
          [puppyId]: createSeedVaccinesForPet(payload.species, birthDateIso, ts),
        },
        weightsByPuppy: {
          ...prev.weightsByPuppy,
          [puppyId]: createSeedWeightsForPuppy(
            puppyId,
            payload.ageInWeeks,
            payload.currentWeightKg,
            ts,
          ),
        },
        pack: {
          ...prev.pack,
          householdName: payload.locale === 'tr' ? `${cleanName} Ailesi` : `${cleanName}'s Pack`,
        },
        isPro: unlockedPro || prev.isPro,
        activePlanId: unlockedPro ? planId : prev.activePlanId,
        onboardingQuiz: payload.quiz,
      }));
    },
    [state.puppies],
  );

  const replayOnboarding = useCallback(() => {
    setState((prev) => ({ ...prev, onboardingCompleted: false }));
  }, []);

  const buySubscriptionPlan = useCallback(
    async (planId: SubscriptionPlanId) => {
      const res = await purchasePlan(planId);
      if (res.success) {
        setState((prev) => ({
          ...prev,
          isPro: true,
          activePlanId: planId,
        }));
        setShowPaywallModal(false);
        showToast(
          state.locale === 'tr' ? '🎉 PatiRitim Pro aktif edildi!' : '🎉 PawPulse Pro unlocked!',
        );
      }
      return { ok: res.success, message: res.message };
    },
    [state.locale, showToast],
  );

  const restoreUserPurchases = useCallback(async () => {
    const res = await restorePurchases(state.isPro);
    showToast(res.message);
    return { ok: res.success, message: res.message };
  }, [state.isPro, showToast]);

  const toggleSandboxPro = useCallback(() => {
    setState((prev) => {
      const nextPro = !prev.isPro;
      return {
        ...prev,
        isPro: nextPro,
        activePlanId: nextPro ? 'pawpulse_allstages_1y_3999' : 'free',
      };
    });
  }, []);

  const joinPackByCode = useCallback(
    async (code: string) => {
      const result = await joinHouseholdPack(code, state.actorName);
      if (!result.ok) {
        return { ok: false, message: result.error ?? 'Invalid code' };
      }
      const ts = Date.now();
      const feedEntry: PackFeedItem = {
        id: `feed-join-${ts}`,
        actorName: state.actorName,
        messageEN: `Joined household pack ${result.inviteCode} (${result.mode === 'supabase' ? 'Cloud Realtime' : 'Local Mode'})`,
        messageTR: `${result.inviteCode} aile sürüsüne katıldı (${result.mode === 'supabase' ? 'Bulut Realtime' : 'Yerel Mod'})`,
        timestamp: ts,
        emoji: '🤝',
      };
      setState((prev) => ({
        ...prev,
        pack: {
          ...prev.pack,
          inviteCode: result.inviteCode,
          householdName: result.householdName,
          isCloudConnected: result.mode === 'supabase',
          feed: [feedEntry, ...prev.pack.feed].slice(0, 30),
        },
      }));
      showToast(
        state.locale === 'tr'
          ? `🤝 ${result.inviteCode} sürüsüne bağlandınız!`
          : `🤝 Joined Pack ${result.inviteCode}!`,
      );
      return { ok: true, message: `Joined ${result.inviteCode}` };
    },
    [state.actorName, state.locale, showToast],
  );

  const rotateInviteCode = useCallback(() => {
    const nextCode = generateInviteCode();
    setState((prev) => ({
      ...prev,
      pack: {
        ...prev.pack,
        inviteCode: nextCode,
      },
    }));
    showToast(
      state.locale === 'tr' ? `🔑 Yeni sürü kodu: ${nextCode}` : `🔑 New Pack code: ${nextCode}`,
    );
  }, [state.locale, showToast]);

  const simulatePartnerAction = useCallback(() => {
    const actions: EventType[] =
      activeSpecies === 'cat'
        ? ['water', 'litter_clean', 'play_session', 'meal']
        : ['water', 'pee_outdoor', 'walk_end', 'meal'];
    const picked = actions[Math.floor(Math.random() * actions.length)];
    logEvent(picked, {
      actorName: state.locale === 'tr' ? 'Eşim' : 'Partner',
      amountMl: picked === 'water' ? (activeSpecies === 'cat' ? 60 : 140) : undefined,
      durationMinutes: picked === 'walk_end' ? 15 : picked === 'play_session' ? 15 : undefined,
      distanceKm: picked === 'walk_end' ? 1.0 : undefined,
      grams: picked === 'meal' ? (activeSpecies === 'cat' ? 85 : 120) : undefined,
      kcal: picked === 'meal' ? (activeSpecies === 'cat' ? 75 : 430) : undefined,
    });
  }, [activeSpecies, logEvent, state.locale]);

  const applyBreederPartnerCode = useCallback(
    async (code: string) => {
      const result = await redeemBreederOrShelterCode(code, `local-pack-${state.pack.inviteCode}`);
      if (!result.ok) {
        return { ok: false, message: result.error ?? 'Invalid partner code' };
      }
      setState((prev) => ({
        ...prev,
        partnerCode: result.code,
        partnerOrgName: result.organizationName,
        isPro: true,
        activePlanId: 'partner_grant',
      }));
      showToast(
        state.locale === 'tr'
          ? `🎁 ${result.organizationName}: ${result.freeDaysGrant} gün ücretsiz Pro açıldı!`
          : `🎁 ${result.organizationName}: ${result.freeDaysGrant} days Pro unlocked!`,
      );
      return { ok: true, message: result.organizationName };
    },
    [state.locale, state.pack.inviteCode, showToast],
  );

  const exportAllDataJson = useCallback(() => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: 'PawPulse / PatiRitim (Dogs & Cats)',
        state,
      },
      null,
      2,
    );
  }, [state]);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      state,
      now,
      activePuppy,
      activeSpecies,
      activeBreed,
      activeAgeWeeks,
      activeEvents,
      activeVaccineLogs,
      activePreventativeLogs,
      activeCustomHealthEvents,
      activeWeights,
      companionStats,
      walkProgress,
      dailyQuests,
      companionBadges,
      nutritionSummary,
      pottyPrediction,
      napPrediction,
      dailySchedule,
      gamification,
      lifeStage,
      vaccines,
      preventatives,
      allHealthDateEvents,
      nextUpcomingHealthEvent,
      weightPercentile,
      nutritionPlan,
      weeklyReport,
      carePassport,
      toastMessage,
      showPaywallModal,
      setShowPaywallModal,
      setLocale,
      logEvent,
      deleteEvent,
      startActivitySession,
      finishActivitySession,
      claimHandoff,
      releaseHandoff,
      completeHandoffWithOutcome,
      toggleVaccineCompleted,
      saveVaccineLog,
      clearVaccineLog,
      markPreventativeCompleted,
      savePreventativeLog,
      addCustomHealthEvent,
      updateCustomHealthEvent,
      deleteCustomHealthEvent,
      addWeightEntry,
      incrementClickerRep,
      resetClickerReps,
      switchPuppy,
      addPuppy,
      updateActivePuppy,
      toggleReminder,
      syncToAppleWatch,
      completeOnboarding,
      replayOnboarding,
      buySubscriptionPlan,
      restoreUserPurchases,
      toggleSandboxPro,
      joinPackByCode,
      rotateInviteCode,
      simulatePartnerAction,
      applyBreederPartnerCode,
      exportAllDataJson,
      showToast,
    }),
    [
      hydrated,
      state,
      now,
      activePuppy,
      activeSpecies,
      activeBreed,
      activeAgeWeeks,
      activeEvents,
      activeVaccineLogs,
      activePreventativeLogs,
      activeCustomHealthEvents,
      activeWeights,
      companionStats,
      walkProgress,
      dailyQuests,
      companionBadges,
      nutritionSummary,
      pottyPrediction,
      napPrediction,
      dailySchedule,
      gamification,
      lifeStage,
      vaccines,
      preventatives,
      allHealthDateEvents,
      nextUpcomingHealthEvent,
      weightPercentile,
      nutritionPlan,
      weeklyReport,
      carePassport,
      toastMessage,
      showPaywallModal,
      setLocale,
      logEvent,
      deleteEvent,
      startActivitySession,
      finishActivitySession,
      claimHandoff,
      releaseHandoff,
      completeHandoffWithOutcome,
      toggleVaccineCompleted,
      saveVaccineLog,
      clearVaccineLog,
      markPreventativeCompleted,
      savePreventativeLog,
      addCustomHealthEvent,
      updateCustomHealthEvent,
      deleteCustomHealthEvent,
      addWeightEntry,
      incrementClickerRep,
      resetClickerReps,
      switchPuppy,
      addPuppy,
      updateActivePuppy,
      toggleReminder,
      syncToAppleWatch,
      completeOnboarding,
      replayOnboarding,
      buySubscriptionPlan,
      restoreUserPurchases,
      toggleSandboxPro,
      joinPackByCode,
      rotateInviteCode,
      simulatePartnerAction,
      applyBreederPartnerCode,
      exportAllDataJson,
      showToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
